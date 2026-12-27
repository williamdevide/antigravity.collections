import { doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase.js';

export const SHARE_SCHEMA_VERSION = '2.2.0';
export const MAX_SHARE_SERIES = 300;
export const MAX_WISHLIST_PER_SERIES = 100;
export const MAX_DISPLAY_NAME_LENGTH = 80;
export const SHARE_CODE_REGEX = /^[a-z0-9]{6,24}$/i;

const SHARE_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
const SHARE_CODE_LENGTH = 10;
const STORAGE_PREFIX = 'hq_collections_share_';

/**
 * Gera um código público curto de 10 caracteres [a-z0-9] usando crypto.getRandomValues.
 * Falha explicitamente caso a API Crypto não esteja disponível (evita código previsível).
 */
export function generateShareCode() {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
    throw new Error('Ambiente sem suporte a crypto.getRandomValues para gerar código seguro.');
  }
  const out = [];
  const maxValid = Math.floor(256 / SHARE_ALPHABET.length) * SHARE_ALPHABET.length;
  while (out.length < SHARE_CODE_LENGTH) {
    const buf = new Uint8Array(SHARE_CODE_LENGTH * 2);
    cryptoObj.getRandomValues(buf);
    for (let i = 0; i < buf.length && out.length < SHARE_CODE_LENGTH; i += 1) {
      if (buf[i] < maxValid) {
        out.push(SHARE_ALPHABET[buf[i] % SHARE_ALPHABET.length]);
      }
    }
  }
  return out.join('');
}

export function isValidShareCode(code) {
  if (typeof code !== 'string') return false;
  return SHARE_CODE_REGEX.test(code.trim());
}

function cleanText(value, maxLen = 120) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanDisplayName(value) {
  const cleaned = cleanText(value, MAX_DISPLAY_NAME_LENGTH);
  return cleaned || 'Colecionador';
}

function stripCurrencyMentions(text) {
  return String(text ?? '')
    .replace(/R\$\s*[\d.,]+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isSafePublicCoverUrl(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || v.length > 1000) return false;
  if (/^data:/i.test(v)) return false;
  return v.startsWith('https://') || v.startsWith('/api/image-proxy?');
}

function pickPublicCoverUrl(comic) {
  const covers = comic?.issueCovers;
  if (!covers || typeof covers !== 'object' || Array.isArray(covers)) return '';
  const manualCovers = comic?.manualCovers && typeof comic.manualCovers === 'object' ? comic.manualCovers : {};

  // Prioriza capa da edição #1 se não for manual e for URL pública segura
  if (!manualCovers['1'] && isSafePublicCoverUrl(covers['1'])) {
    return covers['1'].trim();
  }

  const keys = Object.keys(covers).sort((a, b) => {
    const na = Number(a);
    const nb = Number(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    return String(a).localeCompare(String(b));
  });

  for (const key of keys) {
    if (manualCovers[key]) continue;
    const candidate = covers[key];
    if (isSafePublicCoverUrl(candidate)) {
      return candidate.trim();
    }
  }
  return '';
}

function extractComicSets(comic) {
  const states = comic?.issueStates && typeof comic.issueStates === 'object' ? comic.issueStates : {};
  const ownedSet = new Set(
    (Array.isArray(comic?.ownedNumbers) ? comic.ownedNumbers : [])
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0)
  );
  const readSet = new Set();
  const wishSet = new Set();

  for (const [key, state] of Object.entries(states)) {
    const num = Number(key);
    if (!Number.isFinite(num) || num <= 0) continue;
    if (state === 'owned') {
      ownedSet.add(num);
    } else if (state === 'read') {
      ownedSet.add(num);
      readSet.add(num);
    } else if (state === 'wishlist') {
      wishSet.add(num);
    }
  }

  return {
    ownedCount: ownedSet.size,
    readCount: readSet.size,
    wishlistNumbers: Array.from(wishSet).sort((a, b) => a - b)
  };
}

/**
 * Monta um payload público estritamente sanitizado (LGPD):
 * ZERO coverPrice, issuePrices, email, uid, ownerId, manualCovers ou data:image/.
 */
export function buildPublicSharePayload(comics = [], options = {}) {
  const safeComics = Array.isArray(comics) ? comics : [];
  const mode = options?.mode === 'collection' ? 'collection' : 'wishlist';
  const displayName = cleanDisplayName(options?.displayName);

  const items = [];
  let totalOwnedAll = 0;
  let totalReadAll = 0;
  let totalWishlistAll = 0;

  for (const comic of safeComics) {
    if (!comic || typeof comic !== 'object') continue;

    const { ownedCount, readCount, wishlistNumbers } = extractComicSets(comic);
    totalOwnedAll += ownedCount;
    totalReadAll += readCount;
    totalWishlistAll += wishlistNumbers.length;

    const limitedWishlist = wishlistNumbers.slice(0, MAX_WISHLIST_PER_SERIES);
    const coverUrl = pickPublicCoverUrl(comic);

    if (mode === 'wishlist') {
      if (limitedWishlist.length === 0) continue;
      if (items.length >= MAX_SHARE_SERIES) continue;
      items.push({
        name: cleanText(comic.name || 'HQ Sem Título', 200),
        publisher: cleanText(comic.publisher || 'Outras', 100),
        brazilPublisher: cleanText(comic.brazilPublisher || '', 100),
        type: cleanText(comic.type || 'Mensal', 100),
        mainHero: cleanText(comic.mainHero || '', 100),
        wishlistNumbers: limitedWishlist,
        coverUrl
      });
    } else {
      if (items.length >= MAX_SHARE_SERIES) continue;
      items.push({
        name: cleanText(comic.name || 'HQ Sem Título', 200),
        publisher: cleanText(comic.publisher || 'Outras', 100),
        brazilPublisher: cleanText(comic.brazilPublisher || '', 100),
        type: cleanText(comic.type || 'Mensal', 100),
        mainHero: cleanText(comic.mainHero || '', 100),
        ownedCount,
        readCount,
        wishlistNumbers: limitedWishlist,
        coverUrl
      });
    }
  }

  const readPct = totalOwnedAll > 0 ? Math.round((totalReadAll / totalOwnedAll) * 100) : 0;

  const stats = mode === 'wishlist'
    ? {
        totalSeries: items.length,
        totalOwned: 0,
        totalRead: 0,
        readPct: 0,
        totalWishlist: totalWishlistAll
      }
    : {
        totalSeries: safeComics.length,
        totalOwned: totalOwnedAll,
        totalRead: totalReadAll,
        readPct,
        totalWishlist: totalWishlistAll
      };

  return {
    mode,
    displayName,
    items,
    stats,
    updatedAt: new Date().toISOString(),
    version: SHARE_SCHEMA_VERSION
  };
}

function getStorageKey(userId) {
  return `${STORAGE_PREFIX}${userId}`;
}

export function getSavedShareMeta(userId) {
  if (!userId || userId === 'guest') return null;
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !isValidShareCode(parsed.shareId)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveShareMeta(userId, meta) {
  if (!userId || userId === 'guest' || !meta) return;
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(getStorageKey(userId), JSON.stringify(meta));
  } catch {
    // Ignora erros de quota/storage privado
  }
}

export function clearShareMeta(userId) {
  if (!userId || userId === 'guest') return;
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(getStorageKey(userId));
  } catch {
    // Ignora erros de storage privado
  }
}

export function buildShareUrl(shareId) {
  const safeId = encodeURIComponent(String(shareId || '').trim());
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/?share=${safeId}`;
  }
  return `/?share=${safeId}`;
}

/**
 * Publica ou atualiza o link público sanitizado no Firestore (/public_shares/{shareId}).
 */
export async function publishPublicShare(userId, comics = [], options = {}) {
  if (!db) {
    throw new Error('Serviço de nuvem indisponível no momento. Tente novamente em instantes.');
  }
  if (!userId || userId === 'guest') {
    throw new Error('Faça login para gerar um link público online.');
  }

  const existing = getSavedShareMeta(userId);
  const shareId = existing && isValidShareCode(existing.shareId)
    ? existing.shareId.trim()
    : generateShareCode();

  const payload = buildPublicSharePayload(comics, options);
  const url = buildShareUrl(shareId);

  await setDoc(doc(db, 'public_shares', shareId), {
    ...payload,
    shareId,
    ownerUid: userId
  });

  saveShareMeta(userId, {
    shareId,
    url,
    mode: payload.mode,
    displayName: payload.displayName,
    updatedAt: payload.updatedAt,
    itemCount: payload.items.length
  });

  return { shareId, url, payload };
}

/**
 * Revoga e exclui imediatamente o link público no Firestore e remove os metadados locais.
 */
export async function revokePublicShare(userId, shareId) {
  const fallbackId = getSavedShareMeta(userId)?.shareId || '';
  const targetId = String(shareId || fallbackId).trim();

  if (db && userId && userId !== 'guest' && isValidShareCode(targetId)) {
    await deleteDoc(doc(db, 'public_shares', targetId));
  }

  clearShareMeta(userId);
  return true;
}

/**
 * Carrega uma vitrine pública read-only (sem exigir autenticação).
 * Retorna null se o código for inválido ou o documento não existir.
 */
export async function loadPublicShare(shareId) {
  const normalized = typeof shareId === 'string' ? shareId.trim() : '';
  if (!isValidShareCode(normalized)) return null;
  if (!db) return null;

  const snap = await getDoc(doc(db, 'public_shares', normalized));
  if (!snap.exists()) return null;

  const data = snap.data() || {};
  const mode = data.mode === 'collection' ? 'collection' : 'wishlist';
  const rawItems = Array.isArray(data.items) ? data.items.slice(0, MAX_SHARE_SERIES) : [];

  // Defesa em profundidade: remove quaisquer campos sensíveis na leitura pública
  const safeItems = rawItems
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const safeWish = Array.isArray(item.wishlistNumbers)
        ? item.wishlistNumbers.map(Number).filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b).slice(0, MAX_WISHLIST_PER_SERIES)
        : [];
      const base = {
        name: cleanText(item.name || 'HQ Sem Título', 200),
        publisher: cleanText(item.publisher || 'Outras', 100),
        brazilPublisher: cleanText(item.brazilPublisher || '', 100),
        type: cleanText(item.type || 'Mensal', 100),
        mainHero: cleanText(item.mainHero || '', 100),
        wishlistNumbers: safeWish,
        coverUrl: isSafePublicCoverUrl(item.coverUrl) ? item.coverUrl.trim() : ''
      };
      if (mode === 'collection') {
        base.ownedCount = Number.isFinite(Number(item.ownedCount)) ? Math.max(0, Number(item.ownedCount)) : 0;
        base.readCount = Number.isFinite(Number(item.readCount)) ? Math.max(0, Number(item.readCount)) : 0;
      }
      return base;
    });

  const rawStats = data.stats && typeof data.stats === 'object' ? data.stats : {};
  return {
    shareId: normalized,
    mode,
    displayName: cleanDisplayName(data.displayName),
    items: safeItems,
    stats: {
      totalSeries: Number(rawStats.totalSeries) || safeItems.length,
      totalOwned: mode === 'collection' ? (Number(rawStats.totalOwned) || 0) : 0,
      totalRead: mode === 'collection' ? (Number(rawStats.totalRead) || 0) : 0,
      readPct: mode === 'collection' ? (Number(rawStats.readPct) || 0) : 0,
      totalWishlist: Number(rawStats.totalWishlist) || safeItems.reduce((acc, it) => acc + it.wishlistNumbers.length, 0)
    },
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : '',
    version: typeof data.version === 'string' ? data.version : SHARE_SCHEMA_VERSION
  };
}

/**
 * Monta texto formatado em PT-BR para compartilhamento via WhatsApp (sem valores em R$).
 */
export function buildWhatsAppShareText(payload, shareUrl = '') {
  const safePayload = payload && typeof payload === 'object' ? payload : buildPublicSharePayload([]);
  const mode = safePayload.mode === 'collection' ? 'collection' : 'wishlist';
  const name = stripCurrencyMentions(cleanDisplayName(safePayload.displayName));
  const stats = safePayload.stats || {};
  const items = Array.isArray(safePayload.items) ? safePayload.items : [];
  const lines = [];

  if (mode === 'wishlist') {
    lines.push(`📚 Lista de Desejos de HQs — ${name}`);
    lines.push(`${stats.totalWishlist || 0} edições em ${stats.totalSeries || items.length} série(s) que estou procurando:`);
    lines.push('');

    const preview = items.slice(0, 10);
    for (const item of preview) {
      const nums = (item.wishlistNumbers || []).slice(0, 8).map((n) => `#${String(n).padStart(2, '0')}`).join(', ');
      const extra = (item.wishlistNumbers || []).length > 8 ? ` (+${item.wishlistNumbers.length - 8})` : '';
      const pub = item.brazilPublisher || item.publisher || '';
      lines.push(`• ${stripCurrencyMentions(item.name)}${pub ? ` (${stripCurrencyMentions(pub)})` : ''}: ${nums}${extra}`);
    }
    if (items.length > preview.length) {
      lines.push(`• ... e mais ${items.length - preview.length} série(s) na lista completa.`);
    }
  } else {
    lines.push(`📚 Estante de HQs — ${name}`);
    lines.push(`${stats.totalSeries || items.length} séries • ${stats.totalOwned || 0} edições • ${stats.readPct || 0}% lidas`);
    if ((stats.totalWishlist || 0) > 0) {
      lines.push(`Wishlist ativa: ${stats.totalWishlist} edição(ões) desejada(s).`);
    }
    const pubCounts = new Map();
    for (const item of items) {
      const pub = stripCurrencyMentions(item.publisher || 'Outras');
      pubCounts.set(pub, (pubCounts.get(pub) || 0) + (item.ownedCount || 0));
    }
    const topPubs = Array.from(pubCounts.entries())
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    if (topPubs.length > 0) {
      lines.push('');
      lines.push('Top editoras:');
      for (const [pub, count] of topPubs) {
        lines.push(`• ${pub}: ${count} edições`);
      }
    }
  }

  if (shareUrl) {
    lines.push('');
    lines.push(`Veja a lista completa: ${shareUrl}`);
  }
  lines.push('');
  lines.push('Organizado com HQ Collections (sem exibir valores privados).');

  return lines.join('\n').replace(/R\$\s*[\d.,]*/gi, '').trim();
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(ctx, text, maxWidth) {
  const clean = stripCurrencyMentions(String(text ?? ''));
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let truncated = clean;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
}

/**
 * Renderiza um card PNG vertical 1080x1350 no tema Milkfed Dark + laranja (#FF6B00),
 * pronto para Instagram Stories / WhatsApp Status, SEM nenhum valor em R$.
 */
export function renderCollectionShareCardPng(comics = [], { mode = 'collection', displayName = 'Colecionador' } = {}) {
  if (typeof document === 'undefined') {
    throw new Error('Geração de imagem disponível apenas no navegador.');
  }

  const normalizedMode = mode === 'wishlist' ? 'wishlist' : 'collection';
  const payload = buildPublicSharePayload(comics, { mode: normalizedMode, displayName });
  const safeComics = Array.isArray(comics) ? comics : [];

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível inicializar o canvas 2D.');
  }

  // Fundo Milkfed Dark com gradiente sutil
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0B1120');
  bg.addColorStop(0.55, '#0F172A');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Detalhe geométrico sutil laranja no topo direito
  const glow = ctx.createRadialGradient(930, 120, 40, 930, 120, 420);
  glow.addColorStop(0, 'rgba(255, 107, 0, 0.22)');
  glow.addColorStop(1, 'rgba(255, 107, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Moldura externa sutil
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 36);
  ctx.strokeStyle = 'rgba(255, 107, 0, 0.28)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Header brand badge
  drawRoundedRect(ctx, 76, 84, 88, 88, 22);
  ctx.fillStyle = '#FF6B00';
  ctx.fill();
  ctx.fillStyle = '#0B1120';
  ctx.font = '900 40px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HQ', 120, 130);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#F0F4F8';
  ctx.font = '800 36px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText('HQ Collections', 186, 92);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 22px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText('Acervo em quadrinhos • Sem valores privados', 186, 138);

  // Pill de modo
  const pillLabel = normalizedMode === 'wishlist' ? 'WISHLIST' : 'ESTANTE';
  drawRoundedRect(ctx, 822, 98, 182, 54, 27);
  ctx.fillStyle = 'rgba(255, 107, 0, 0.16)';
  ctx.fill();
  ctx.strokeStyle = '#FF6B00';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FF8533';
  ctx.font = '800 22px Inter, system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillLabel, 913, 126);

  // Nome do colecionador
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 22px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(normalizedMode === 'wishlist' ? 'LISTA DE DESEJOS DE' : 'COLEÇÃO DE', 76, 232);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 58px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(fitText(ctx, payload.displayName, width - 152), 76, 268);

  // Linha divisória laranja
  ctx.fillStyle = '#FF6B00';
  drawRoundedRect(ctx, 76, 356, 140, 8, 4);
  ctx.fill();

  // KPIs reais
  const uniquePubs = new Set(payload.items.map((it) => it.publisher || 'Outras')).size;
  const kpis = normalizedMode === 'wishlist'
    ? [
        { label: 'SÉRIES', value: String(payload.stats.totalSeries) },
        { label: 'DESEJADAS', value: String(payload.stats.totalWishlist) },
        { label: 'EDITORAS', value: String(uniquePubs) }
      ]
    : [
        { label: 'SÉRIES', value: String(payload.stats.totalSeries) },
        { label: 'EDIÇÕES', value: String(payload.stats.totalOwned) },
        { label: 'LIDAS', value: `${payload.stats.readPct}%` }
      ];

  const cardW = 286;
  const cardGap = 35;
  kpis.forEach((kpi, idx) => {
    const cx = 76 + idx * (cardW + cardGap);
    const cy = 408;
    drawRoundedRect(ctx, cx, cy, cardW, 186, 26);
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.strokeStyle = '#2E3445';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '700 22px Inter, system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(kpi.label, cx + cardW / 2, cy + 44);

    ctx.fillStyle = idx === 2 ? '#FF6B00' : '#F8FAFC';
    ctx.font = '900 66px "JetBrains Mono", Consolas, monospace';
    ctx.fillText(kpi.value, cx + cardW / 2, cy + 88);
  });

  // Painel principal: Top 5 editoras ou Top itens da wishlist
  drawRoundedRect(ctx, 76, 640, width - 152, 540, 28);
  ctx.fillStyle = '#111827';
  ctx.fill();
  ctx.strokeStyle = '#2E3445';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#F0F4F8';
  ctx.font = '800 30px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText(
    normalizedMode === 'wishlist' ? 'Próximas edições desejadas' : 'Top 5 editoras da estante',
    116,
    684
  );

  if (normalizedMode === 'wishlist') {
    const topWish = payload.items.slice(0, 6);
    if (topWish.length === 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 26px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText('Nenhuma edição marcada na wishlist ainda.', 116, 770);
    } else {
      topWish.forEach((item, idx) => {
        const y = 748 + idx * 66;
        drawRoundedRect(ctx, 116, y, width - 232, 54, 14);
        ctx.fillStyle = '#1E222D';
        ctx.fill();

        const title = fitText(ctx, `${item.name} (${item.brazilPublisher || item.publisher})`, 520);
        ctx.fillStyle = '#F0F4F8';
        ctx.font = '700 23px Inter, system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 138, y + 27);

        const nums = item.wishlistNumbers.slice(0, 4).map((n) => `#${String(n).padStart(2, '0')}`).join(' ');
        const suffix = item.wishlistNumbers.length > 4 ? ` +${item.wishlistNumbers.length - 4}` : '';
        ctx.fillStyle = '#FF8533';
        ctx.font = '700 22px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(fitText(ctx, `${nums}${suffix}`, 290), width - 138, y + 27);
      });
    }
  } else {
    const pubMap = new Map();
    for (const comic of safeComics) {
      if (!comic || typeof comic !== 'object') continue;
      const pub = cleanText(comic.publisher || 'Outras', 60);
      const { ownedCount } = extractComicSets(comic);
      pubMap.set(pub, (pubMap.get(pub) || 0) + ownedCount);
    }
    const topPubs = Array.from(pubMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    if (topPubs.length === 0) {
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 26px Inter, system-ui, -apple-system, sans-serif';
      ctx.fillText('Comece cadastrando suas primeiras séries no app.', 116, 770);
    } else {
      const maxCount = Math.max(1, ...topPubs.map((p) => p.count));
      const barMaxW = width - 232;
      topPubs.forEach((pub, idx) => {
        const y = 758 + idx * 80;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#F0F4F8';
        ctx.font = '700 26px Inter, system-ui, -apple-system, sans-serif';
        ctx.fillText(fitText(ctx, pub.name, 560), 116, y);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#FF8533';
        ctx.font = '800 26px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`${pub.count} ed.`, width - 116, y);

        // Trilho
        drawRoundedRect(ctx, 116, y + 40, barMaxW, 18, 9);
        ctx.fillStyle = '#1E222D';
        ctx.fill();

        // Barra laranja
        const ratio = Math.max(0.05, pub.count / maxCount);
        drawRoundedRect(ctx, 116, y + 40, Math.round(barMaxW * ratio), 18, 9);
        const barGrad = ctx.createLinearGradient(116, 0, 116 + barMaxW, 0);
        barGrad.addColorStop(0, '#FF6B00');
        barGrad.addColorStop(1, '#FFE600');
        ctx.fillStyle = barGrad;
        ctx.fill();
      });
    }
  }

  // Rodapé institucional
  const dateLabel = new Date().toLocaleDateString('pt-BR');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 22px Inter, system-ui, -apple-system, sans-serif';
  ctx.fillText('HQ Collections • Milkfed Devs && Reqs Lords', 76, 1248);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7C8CA1';
  ctx.font = '600 22px "JetBrains Mono", Consolas, monospace';
  ctx.fillText(dateLabel, width - 76, 1248);

  return canvas.toDataURL('image/png');
}
