/**
 * Vercel Serverless Function: /api/scrape-cover
 * Motor híbrido comercial v2.0.0 para busca e curadoria de capas de HQs e Mangás:
 * 1. Panini Brasil oficial via Magento 2 GraphQL (POST https://panini.com.br/graphql) — contorna bloqueio HTML Fastly 403
 * 2. Mercado Livre Catalog API (MLB1196 oficial — evita anúncios usados)
 * 3. Conectores comerciais plugáveis via .env: Metron.cloud, Brave Search API, Serper.dev
 * 4. Google Books API (suporta GOOGLE_BOOKS_API_KEY para evitar HTTP 429)
 * 5. Multi-Wiki Fandom (Top 2 universos relevantes) com tradução dinâmica PT-BR ➔ EN
 *
 * Segurança: CORS allowlist, validação de input, rate limiting e JWT opcional/configurável.
 */

import {
  applyCorsHeaders,
  guardApiRequest,
  parseRejectedUrls,
  sanitizeQueryText
} from './_lib/security.js';

const TITLE_MAP = {
  // DC Comics & Vertigo
  'a brigada dos encapotados': 'The Trenchcoat Brigade',
  'brigada dos encapotados': 'The Trenchcoat Brigade',
  'trenchcoat brigade': 'The Trenchcoat Brigade',
  'os livros da magia': 'The Books of Magic',
  'livros da magia': 'The Books of Magic',
  'patrulha do destino': 'Doom Patrol',
  'monstro do pantano': 'Swamp Thing',
  'homem animal': 'Animal Man',
  'homem-animal': 'Animal Man',
  'esquadrao suicida': 'Suicide Squad',
  'novos titas': 'Teen Titans',
  'titas': 'Titans',
  'asa noturna': 'Nightwing',
  'capuz vermelho': 'Red Hood',
  'mulher gato': 'Catwoman',
  'mulher-gato': 'Catwoman',
  'gaviao negro': 'Hawkman',
  'mulher gaviao': 'Hawkgirl',
  'sociedade da justica': 'Justice Society of America',
  'legiao dos super-herois': 'Legion of Super-Heroes',
  'aves de rapina': 'Birds of Prey',
  'fabulas': 'Fables',
  'hellblazer': 'John Constantine, Hellblazer',
  'sandman': 'The Sandman',
  'lucifer': 'Lucifer',
  'preacher': 'Preacher',
  'transmetropolitan': 'Transmetropolitan',
  'y o ultimo homem': 'Y: The Last Man',
  'liga da justica': 'Justice League',
  'mulher-maravilha': 'Wonder Woman',
  'mulher maravilha': 'Wonder Woman',
  'arqueiro verde': 'Green Arrow',
  'lanterna verde': 'Green Lantern',
  'a piada mortal': 'Batman: The Killing Joke',
  'o cavaleiro das trevas': 'Batman: The Dark Knight Returns',
  'cavaleiro das trevas': 'Batman: The Dark Knight Returns',
  'ano um': 'Batman: Year One',
  'o longo dia das bruxas': 'Batman: The Long Halloween',
  'a morte do superman': 'The Death of Superman',
  'o retorno do superman': 'The Return of Superman',
  'reino do amanha': 'Kingdom Come',
  'ponto de ignicao': 'Flashpoint',
  'crise nas infinitas terras': 'Crisis on Infinite Earths',
  'crise infinita': 'Infinite Crisis',
  'crise final': 'Final Crisis',
  'asilo arkham': 'Arkham Asylum',

  // Star Wars
  'star wars a princesinha de vader': "Vader's Little Princess",
  'a princesinha de vader': "Vader's Little Princess",
  'princesinha de vader': "Vader's Little Princess",
  'star wars darth vader e filho': 'Darth Vader and Son',
  'darth vader e filho': 'Darth Vader and Son',
  'boa noite darth vader': 'Goodnight Darth Vader',
  'doutora aphra': 'Doctor Aphra',
  'imperio despedacado': 'Shattered Empire',

  // Marvel
  'homem-aranha': 'Spider-Man',
  'homem aranha': 'Spider-Man',
  'o espetacular homem-aranha': 'The Amazing Spider-Man',
  'vingadores': 'Avengers',
  'os vingadores': 'Avengers',
  'homem de ferro': 'Iron Man',
  'capitao america': 'Captain America',
  'quarteto fantastico': 'Fantastic Four',
  'demolidor': 'Daredevil',
  'novissima wolverine': 'All-New Wolverine',
  'justiceiro': 'The Punisher',
  'gaviao arqueiro': 'Hawkeye',
  'viuva negra': 'Black Widow',
  'feiticeira escarlate': 'Scarlet Witch',
  'pantera negra': 'Black Panther',
  'cavaleiro da lua': 'Moon Knight',
  'motoqueiro fantasma': 'Ghost Rider',
  'guerra civil': 'Civil War',
  'guerras secretas': 'Secret Wars',
  'desafio infinito': 'Infinity Gauntlet',
  'guerra infinita': 'Infinity War',
  'dinastia m': 'House of M',
  'velho logan': 'Old Man Logan',

  // Image, Mangás & Outros
  'mortos-vivos': 'The Walking Dead',
  'invencivel': 'Invincible',
  'tartarugas ninja': 'Teenage Mutant Ninja Turtles',
  'tio patinhas': 'Uncle Scrooge',
  'pato donald': 'Donald Duck',
  'ataque dos titas': 'Attack on Titan',
  'cavaleiros do zodiaco': 'Saint Seiya',
  'diario de uma apotecaria': 'The Apothecary Diaries'
};

const DYNAMIC_TITLE_CACHE = new Map();
const COVER_CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function normalizeText(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function getEnglishTitle(title) {
  if (!title) return '';
  const norm = normalizeText(title).replace(/[:\-]/g, ' ').replace(/\s+/g, ' ');
  if (TITLE_MAP[norm]) return TITLE_MAP[norm];
  if (DYNAMIC_TITLE_CACHE.has(norm)) return DYNAMIC_TITLE_CACHE.get(norm);
  for (const [k, v] of Object.entries(TITLE_MAP)) {
    if (norm.includes(k)) return v;
  }
  return title;
}

async function resolveEnglishTitle(title) {
  if (!title) return '';
  const syncMatch = getEnglishTitle(title);
  if (syncMatch && syncMatch !== title) return syncMatch;

  const norm = normalizeText(title).replace(/[:\-]/g, ' ').replace(/\s+/g, ' ');
  if (DYNAMIC_TITLE_CACHE.has(norm)) return DYNAMIC_TITLE_CACHE.get(norm);

  try {
    const cleanSearch = title
      .replace(/\b(especial|minisserie|minissérie|colecao|coleção|mensal|manga|mangá|encadernado|omnibus|box|hq|livro|edicao|edição|vol(?:ume|\.)?\s*\d+)\b/gi, '')
      .trim();
    const searchUrl = `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanSearch || title)}&format=json`;
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2200);
    const searchResp = await fetch(searchUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HQCollections/2.0 (https://milkfed.dev)' }
    });
    clearTimeout(tid);

    if (searchResp.ok) {
      const searchData = await searchResp.json();
      const topPage = searchData?.query?.search?.[0]?.title;
      if (topPage) {
        const langUrl = `https://pt.wikipedia.org/w/api.php?action=query&prop=langlinks&lllang=en&titles=${encodeURIComponent(topPage)}&format=json`;
        const lController = new AbortController();
        const lTid = setTimeout(() => lController.abort(), 2200);
        const langResp = await fetch(langUrl, {
          signal: lController.signal,
          headers: { 'User-Agent': 'HQCollections/2.0 (https://milkfed.dev)' }
        });
        clearTimeout(lTid);

        if (langResp.ok) {
          const langData = await langResp.json();
          const pageObj = Object.values(langData?.query?.pages || {})[0];
          const engLink = pageObj?.langlinks?.[0]?.['*'];
          if (engLink) {
            const cleanedEng = engLink
              .replace(/\s*\((?:comics|comic\s+book|limited\s+series|character|graphic\s+novel|manga)\)$/i, '')
              .trim();
            DYNAMIC_TITLE_CACHE.set(norm, cleanedEng);
            return cleanedEng;
          }
        }
      }
    }
  } catch {
    // Silencioso: fallback mantém título original
  }

  DYNAMIC_TITLE_CACHE.set(norm, title);
  return title;
}

/**
 * Valida correspondência estrita de HQ e número de edição (inclui Mangás: Vol/Tomo/Livro/Parte).
 */
export function matchIssueNumber(title, comicOrIssue, maybeIssue) {
  const comicName = maybeIssue !== undefined ? comicOrIssue : '';
  const issueNum = maybeIssue !== undefined ? maybeIssue : comicOrIssue;

  if (!title) return false;
  const num = parseInt(issueNum, 10);
  if (Number.isNaN(num)) return false;

  const normTitle = normalizeText(title);
  const normComic = comicName ? normalizeText(comicName) : '';

  if (normComic) {
    const stopWords = new Set([
      'star', 'wars', 'starwars', 'the', 'hq', 'revista', 'livro', 'edicao',
      'especial', 'volume', 'comic', 'comics', 'marvel', 'dc', 'manga',
      'de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'e', 'em', 'para', 'com'
    ]);
    const comicWords = normComic.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !stopWords.has(w));
    if (comicWords.length > 0) {
      const engMapped = normalizeText(getEnglishTitle(normComic));
      const engWords = engMapped.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !stopWords.has(w));
      const hasMatch = comicWords.some(w => normTitle.includes(w)) || engWords.some(w => normTitle.includes(w));
      if (!hasMatch) return false;
    }
  }

  // Isola anos de 4 dígitos para não confundir (2025) com edição #2025
  const withoutYears = normTitle.replace(/\b(19\d{2}|20[0-3]\d)\b/g, ' ');

  // Intervalo explícito (ex.: "#1-5" ou "vol 1 a 3")
  const rangeMatch = withoutYears.match(/\b0*(\d+)\s*(?:-|a|at[eé])\s*0*(\d+)\b/i);
  if (rangeMatch && !withoutYears.includes(`#${num}`)) {
    const start = parseInt(rangeMatch[1], 10);
    const end = parseInt(rangeMatch[2], 10);
    if (start < end && end - start <= 10 && num >= start && num <= end) {
      // Aceita apenas se for a primeira edição ou não houver número isolado conflitante
      return num === start;
    }
  }

  // Padrão Fandom: "Wolverine Vol 8 2" (volume 8, edição 2)
  const fandomVolMatch = withoutYears.match(/\bvol(?:ume|\.)?\s+(\d+)\s+(\d+)\b/i);
  if (fandomVolMatch) {
    return parseInt(fandomVolMatch[2], 10) === num;
  }

  // Padrão Panini BR e Mangás: "Vol. 16", "Tomo 3", "Livro 2", "Ed. 04", "Nº 5"
  const volMatch = withoutYears.match(/\b(?:vol(?:ume|\.)?|tomo|livro|ed(?:icao|\.)?|n[º°o\.]?)\s*0*(\d+)\b/i);
  if (volMatch && parseInt(volMatch[1], 10) === num) {
    return true;
  }

  // Números avulsos após remover marcadores de volume
  const withoutVol = withoutYears.replace(/\b(?:vol(?:ume|\.)?|tomo|livro|ed(?:icao|\.)?)\s*0*\d+\b/gi, ' ');
  const standaloneNumbers = [...withoutVol.matchAll(/(?:#|\b)0*(\d+)\b/g)].map(m => parseInt(m[1], 10));

  if (standaloneNumbers.length > 0) {
    return standaloneNumbers.includes(num);
  }

  // Graphic novels / volumes únicos sem numeração no título -> aceitos apenas como #01
  if (num === 1 && !volMatch) {
    return true;
  }

  return false;
}

/**
 * Avalia e ordena candidatos de capa com prioridade para fontes oficiais e metadados exatos.
 */
export function scoreCandidate(candidate, cleanTitle, issueNum, prefSeries = null, extraMeta = {}) {
  const normCandidate = normalizeText(candidate.title || '');
  const normComic = normalizeText(cleanTitle || '');
  const engMapped = normalizeText(getEnglishTitle(cleanTitle));
  const urlLower = String(candidate.coverUrl || '').toLowerCase();

  let score =
    (candidate.volume ? candidate.volume * 10000 : candidate.source?.includes('Panini') ? 140000 : 0) +
    (candidate.year || 1990);

  const cleanEng = engMapped.replace(/^(the|a|an|o|a|os|as)\s+/i, '');
  const cleanCand = normCandidate.replace(/^(the|a|an|o|a|os|as)\s+/i, '');

  if (normCandidate === engMapped || normCandidate === normComic) {
    score += 500000;
  } else if (
    cleanCand.includes(cleanEng) ||
    cleanEng.includes(cleanCand) ||
    normCandidate.includes(engMapped) ||
    engMapped.includes(normCandidate)
  ) {
    score += 450000;
  }

  // Correspondência exata do título base (evita spinoffs sobrepondo a série principal)
  const baseTitle = normCandidate
    .replace(/\s*\(\d{4}\).*$/, '')
    .replace(/\s+(?:vol(?:ume|\.)?|tomo|livro)\s*\d+.*$/i, '')
    .replace(/\s+\d+$/, '')
    .trim();
  if (baseTitle === normComic || normCandidate.startsWith(`${normComic} `) || normCandidate.startsWith(`${normComic}(`)) {
    score += 600000;
  }

  // Bônus para número explícito da edição
  const num = parseInt(issueNum, 10);
  const withoutYears = normCandidate.replace(/\b(19\d{2}|20[0-3]\d)\b/g, ' ');
  if (
    new RegExp(`\\b(?:vol(?:ume|\\.)?|tomo|livro)\\s*\\d+\\s+0*${num}\\b`, 'i').test(withoutYears) ||
    new RegExp(`(?:#|\\b)0*${num}\\b`).test(withoutYears)
  ) {
    score += 500000;
  }

  // Bônus para metadados extras enviados pelo frontend (hero, issueTitle, startYear)
  const normHero = normalizeText(extraMeta.hero || '');
  const normIssueTitle = normalizeText(extraMeta.issueTitle || '');
  const targetYear = parseInt(extraMeta.startYear || '', 10);
  if (normHero && normCandidate.includes(normHero)) score += 160000;
  if (normIssueTitle && normIssueTitle.length >= 3 && normCandidate.includes(normIssueTitle)) score += 280000;
  if (!Number.isNaN(targetYear) && targetYear >= 1950 && candidate.year === targetYear) score += 220000;

  // Penalização severa para capas variantes / textless / placeholders / contracapas
  const candPlusUrl = `${normCandidate} ${urlLower}`;
  if (/(variant|exclusive|homage|textless|trailer|portada alternativa|capa variante|placeholder|back_cover|back cover|contracapa|sketch|virgin|wraparound)/i.test(candPlusUrl)) {
    score -= 600000;
  }
  if (/\b(universe|earth|character)\b/i.test(normCandidate)) {
    score -= 300000;
  }

  // Bônus para fontes oficiais e brasileiras
  const trustedDomains = [
    'panini.com.br',
    'd14d9vp3wdof84.cloudfront.net',
    'static.metron.cloud',
    'http2.mlstatic.com',
    'm.media-amazon.com',
    'books.google.com',
    'static.wikia.nocookie.net',
    'covers.openlibrary.org'
  ];
  if (trustedDomains.some(d => urlLower.includes(d))) score += 180000;
  if (candidate.source?.includes('Panini Brasil')) score += 260000;
  if (candidate.source?.includes('Mercado Livre Catálogo')) score += 200000;
  if (candidate.source?.includes('Metron')) score += 190000;

  // Penalização SEVERA para anúncios usados, sebos e marketplaces de terceiros
  if (/(enjoei\.com|olx\.com|mercadolivre\.com\.br\/p\/no|excelsiorcomics|sebo)/i.test(urlLower) ||
      /\b(lote|usado|usada|semi-?novo|raro|colecao com)\b/i.test(normCandidate)) {
    score -= 600000;
  }

  if ((normComic.includes('princesinha') || engMapped.includes('princess')) && normCandidate.includes('princess')) {
    score += 200000;
  }
  if ((normComic.includes('filho') || engMapped.includes('son')) && normCandidate.includes('son')) {
    score += 200000;
  }

  const itemSrc = (candidate.source || '').toLowerCase();
  if (prefSeries?.source && itemSrc.includes(prefSeries.source.toLowerCase())) score += 350000;
  if (prefSeries?.year && candidate.year === prefSeries.year) score += 450000;
  if (prefSeries?.volume && candidate.volume === prefSeries.volume) score += 350000;

  return score;
}

function getRelevantWikis(title, publisher) {
  const normTitle = normalizeText(title);
  const normPub = normalizeText(publisher);
  const wikis = [];

  if (/(star|wars|vader|jedi|sith|yoda|mandalorian|aphra)/.test(normTitle) || normPub.includes('star')) wikis.push('starwars');
  if (/(dc|vertigo)/.test(normPub) || /(batman|superman|coringa|joker|flash|lantern|mulher-maravilha|wonder woman|justica|justice|encapotados|trenchcoat|constantine|hellblazer|sandman|magia)/.test(normTitle)) wikis.push('dc');
  if (normPub.includes('image') || /(spawn|invincible|invencivel|walking dead|saga)/.test(normTitle)) wikis.push('imagecomics');
  if (normPub.includes('dark horse') || /(hellboy|sin city|conan|umbrella)/.test(normTitle)) wikis.push('darkhorse');
  if (/(disney|abril)/.test(normPub) || /(patinhas|donald|mickey|ducktales)/.test(normTitle)) wikis.push('disney');
  if (normPub.includes('marvel') || /(aranha|spider|wolverine|x-men|vingadores|avengers|hulk|thor|ferro|capitao)/.test(normTitle)) wikis.push('marvel');
  if (normPub.includes('crossover')) wikis.push('marvel', 'dc');

  for (const fallback of ['marvel', 'dc', 'starwars', 'imagecomics', 'darkhorse']) {
    if (!wikis.includes(fallback)) wikis.push(fallback);
  }
  return wikis;
}

function getWikiLabel(wiki) {
  const labels = {
    starwars: 'Star Wars Fandom (Wookieepedia)',
    marvel: 'Marvel Fandom',
    dc: 'DC Fandom',
    imagecomics: 'Image Comics Fandom',
    darkhorse: 'Dark Horse Fandom',
    disney: 'Disney Fandom'
  };
  return labels[wiki] || `${wiki.toUpperCase()} Fandom`;
}

function normalizePaniniImageUrl(rawUrl) {
  if (!rawUrl || !rawUrl.startsWith('https://')) return '';
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    // Remove query strings com vírgulas (?optimize=medium&bg-color=255,255,255...) da Panini
    // URL limpa (521x800 JPEG) carrega direto no navegador com referrerPolicy="no-referrer" e Cache-Control 1 ano
    if ((host === 'panini.com.br' || host === 'www.panini.com.br') && parsed.pathname.includes('/media/catalog/product/')) {
      return `${parsed.origin}${parsed.pathname}`;
    }
  } catch {
    return '';
  }
  return rawUrl;
}

function getCachedCoverResult(cacheKey) {
  const entry = COVER_CACHE.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    COVER_CACHE.delete(cacheKey);
    return null;
  }
  return entry.data;
}

function setCachedCoverResult(cacheKey, data) {
  if (COVER_CACHE.size > 300) {
    const firstKey = COVER_CACHE.keys().next().value;
    if (firstKey) COVER_CACHE.delete(firstKey);
  }
  COVER_CACHE.set(cacheKey, { timestamp: Date.now(), data });
}

/**
 * 1. Panini Brasil via Magento 2 GraphQL (contorna Fastly HTML 403!)
 */
export async function searchPaniniBrasil(title, issueNum, rejectedUrls = [], returnAll = false, prefSeries = null, extraMeta = {}) {
  const issueStr = String(issueNum || '1').trim();
  const issuePad = issueStr.padStart(2, '0');
  const queryText = extraMeta.issueTitle ? `${title} ${extraMeta.issueTitle}` : `${title} ${issuePad}`;

  const queries = Array.from(new Set([
    `${title} ${issuePad}`,
    extraMeta.startYear ? `${title} (${extraMeta.startYear}) ${issuePad}` : '',
    queryText,
    `${title} ${issueStr}`
  ].filter(Boolean))).slice(0, 2);

  const gqlQuery = `query SearchProducts($s: String!) {
    products(search: $s, pageSize: 12) {
      items {
        name
        sku
        url_key
        image { url }
        small_image { url }
        price_range {
          minimum_price {
            regular_price { value currency }
          }
        }
      }
    }
  }`;

  const fetchGraphQL = async (s) => {
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 3500);
      const res = await fetch('https://panini.com.br/graphql', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Accept-Language': 'pt-BR,pt;q=0.9',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
        },
        body: JSON.stringify({ query: gqlQuery, variables: { s } })
      });
      clearTimeout(tid);
      if (!res.ok) return [];
      const json = await res.json();
      const items = json?.data?.products?.items || [];
      const found = [];

      for (const item of items) {
        const prodTitle = String(item?.name || '').trim();
        const rawImg = String(item?.image?.url || item?.small_image?.url || '').trim();
        if (!prodTitle || !rawImg) continue;
        // Ignora placeholder oficial da Panini
        if (/panini-placeholder/i.test(rawImg)) continue;
        if (!matchIssueNumber(prodTitle, title, issueNum)) continue;

        const cleanImgUrl = normalizePaniniImageUrl(rawImg);
        if (!cleanImgUrl) continue;

        const yearMatch = prodTitle.match(/\b(20[0-3][0-9]|19[5-9][0-9])\b/);
        const parsedYear = yearMatch ? parseInt(yearMatch[1], 10) : 2024;
        const priceVal = item?.price_range?.minimum_price?.regular_price?.value;

        found.push({
          title: prodTitle,
          coverUrl: cleanImgUrl,
          rawUrl: rawImg,
          source: 'Panini Brasil (GraphQL Oficial)',
          year: parsedYear,
          sku: item?.sku || undefined,
          price: typeof priceVal === 'number' ? priceVal : undefined
        });
      }
      return found;
    } catch {
      return [];
    }
  };

  const results = await Promise.allSettled(queries.map(fetchGraphQL));
  const seen = new Set();
  const allFound = [];
  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const item of r.value) {
        if (!rejectedUrls.includes(item.coverUrl) && !rejectedUrls.includes(item.rawUrl) && !seen.has(item.coverUrl)) {
          seen.add(item.coverUrl);
          allFound.push(item);
        }
      }
    }
  }

  allFound.sort((a, b) => scoreCandidate(b, title, issueNum, prefSeries, extraMeta) - scoreCandidate(a, title, issueNum, prefSeries, extraMeta));
  return returnAll ? allFound : (allFound[0] || null);
}

/**
 * 2. Mercado Livre Catalog API (MLB1196 — produtos oficiais de catálogo, evitando anúncios usados)
 */
async function searchMercadoLivreCatalog(title, issueNum, brazilPub = '', rejectedUrls = []) {
  const token = process.env.MERCADOLIVRE_ACCESS_TOKEN || '';
  if (!token) return [];

  const issuePad = String(issueNum || '1').trim().padStart(2, '0');
  const q = `${title} ${issuePad} ${brazilPub}`.trim();
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://api.mercadolibre.com/products/search?status=active&site_id=MLB&q=${encodeURIComponent(q)}&limit=8`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}` }
    });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    const found = [];
    for (const p of (data?.results || [])) {
      const pic = p.pictures?.[0]?.url || '';
      if (!pic || !pic.startsWith('https://')) continue;
      if (rejectedUrls.includes(pic)) continue;
      if (!matchIssueNumber(p.name || '', title, issueNum)) continue;
      found.push({
        title: p.name,
        coverUrl: pic,
        year: 2024,
        source: 'Mercado Livre Catálogo (MLB)'
      });
    }
    return found;
  } catch {
    return [];
  }
}

/**
 * 3. Conector plugável: Brave Search API (100% licenciada — ativada com BRAVE_SEARCH_API_KEY)
 */
async function searchBraveImages(title, issueNum, brazilPub = '', rejectedUrls = []) {
  const apiKey = process.env.BRAVE_SEARCH_API_KEY || '';
  if (!apiKey) return [];

  const issuePad = String(issueNum || '1').trim().padStart(2, '0');
  const q = `capa hq ${title} ${issuePad} ${brazilPub}`.trim();
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://api.search.brave.com/res/v1/images/search?q=${encodeURIComponent(q)}&country=br&search_lang=pt-br&count=10`, {
      signal: controller.signal,
      headers: { 'X-Subscription-Token': apiKey, Accept: 'application/json' }
    });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    const found = [];
    for (const item of (data?.results || [])) {
      const url = item?.properties?.url || item?.thumbnail?.src || '';
      const t = item?.title || '';
      if (!url || !url.startsWith('https://')) continue;
      if (rejectedUrls.includes(url)) continue;
      if (!matchIssueNumber(t, title, issueNum)) continue;
      const yearMatch = t.match(/\b(20[0-3][0-9]|19[5-9][0-9])\b/);
      found.push({
        title: t,
        coverUrl: url,
        year: yearMatch ? parseInt(yearMatch[1], 10) : 2022,
        source: 'Brave Search (Licenciado)'
      });
    }
    return found;
  } catch {
    return [];
  }
}

/**
 * 4. Conector plugável: Serper.dev (Google Images BR — ativado com SERPER_API_KEY)
 */
async function searchSerperImages(title, issueNum, brazilPub = '', rejectedUrls = []) {
  const apiKey = process.env.SERPER_API_KEY || '';
  if (!apiKey) return [];

  const issuePad = String(issueNum || '1').trim().padStart(2, '0');
  const q = `capa hq "${title}" ${issuePad} ${brazilPub}`.trim();
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('https://google.serper.dev/images', {
      method: 'POST',
      signal: controller.signal,
      headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ q, gl: 'br', hl: 'pt-br', num: 10 })
    });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    const found = [];
    for (const item of (data?.images || [])) {
      const url = item?.imageUrl || '';
      const t = item?.title || '';
      if (!url || !url.startsWith('https://')) continue;
      if (rejectedUrls.includes(url)) continue;
      if (!matchIssueNumber(t, title, issueNum)) continue;
      const yearMatch = t.match(/\b(20[0-3][0-9]|19[5-9][0-9])\b/);
      found.push({
        title: t,
        coverUrl: url,
        year: yearMatch ? parseInt(yearMatch[1], 10) : 2022,
        source: 'Google Images (Serper BR)'
      });
    }
    return found;
  } catch {
    return [];
  }
}

/**
 * 5. Conector plugável: Metron.cloud (Comics EUA — uso comercial permitido com atribuição)
 */
async function searchMetronCovers(title, issueNum, rejectedUrls = []) {
  const user = process.env.METRON_USERNAME || '';
  const pass = process.env.METRON_PASSWORD || '';
  if (!user || !pass) return [];

  const engTitle = await resolveEnglishTitle(title);
  const auth = Buffer.from(`${user}:${pass}`).toString('base64');
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://metron.cloud/api/issue/?series_name=${encodeURIComponent(engTitle)}&number=${encodeURIComponent(issueNum)}`, {
      signal: controller.signal,
      headers: {
        Authorization: `Basic ${auth}`,
        'User-Agent': 'HQCollections/2.0 (https://milkfed.dev)'
      }
    });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    const found = [];
    for (const item of (data?.results || [])) {
      const url = item?.image || '';
      if (!url || !url.startsWith('https://')) continue;
      if (rejectedUrls.includes(url)) continue;
      const yr = item?.cover_date ? parseInt(String(item.cover_date).slice(0, 4), 10) : 2020;
      found.push({
        title: item?.issue || `${engTitle} #${issueNum}`,
        coverUrl: url,
        year: Number.isNaN(yr) ? 2020 : yr,
        source: 'Metron.cloud'
      });
    }
    return found;
  } catch {
    return [];
  }
}

/**
 * 6. Google Books API (usa GOOGLE_BOOKS_API_KEY quando disponível para evitar HTTP 429)
 */
async function searchGoogleBooksCovers(title, issueNum, rejectedUrls = []) {
  const cleanTitle = String(title || '').trim();
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY || '';
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(`${cleanTitle} quadrinhos`)}&maxResults=8&langRestrict=pt${keyParam}`,
      { signal: controller.signal }
    );
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    const found = [];
    for (const item of (data?.items || [])) {
      const info = item.volumeInfo || {};
      let cover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
      if (!cover) continue;
      cover = cover.replace('http://', 'https://').replace('&edge=curl', '');
      if (rejectedUrls.includes(cover)) continue;
      if (!matchIssueNumber(info.title || cleanTitle, cleanTitle, issueNum)) continue;
      const yearMatch = String(info.publishedDate || '').match(/\b(19|20)\d{2}\b/);
      const yr = yearMatch ? parseInt(yearMatch[0], 10) : 2018;
      found.push({
        title: info.title || cleanTitle,
        coverUrl: cover,
        year: yr,
        source: 'Google Books'
      });
    }
    return found;
  } catch {
    return [];
  }
}

/**
 * 7. Multi-Wiki Fandom (limitado às 2 wikis mais relevantes)
 */
async function searchFandom(title, issueNum, publisher, rejectedUrls = [], prefSeries = null, extraMeta = {}) {
  const cleanTitle = String(title).trim();
  const engTitle = await resolveEnglishTitle(cleanTitle);
  const issueStr = String(issueNum);
  const wikis = getRelevantWikis(cleanTitle, publisher).slice(0, 2);

  const titleVariants = Array.from(new Set(
    [engTitle, cleanTitle].flatMap(t => {
      if (!t) return [];
      const noArt = t.replace(/^(the|a|an|o|a|os|as)\s+/i, '').trim();
      return noArt && noArt !== t ? [t, noArt] : [t];
    })
  ));

  const queryWiki = async (wiki) => {
    const wikiLabel = getWikiLabel(wiki);
    const directTitles = [];
    for (const tv of titleVariants) {
      for (let v = 8; v >= 1; v--) {
        directTitles.push(`${tv.replace(/\s+/g, '_')}_Vol_${v}_${issueStr}`);
      }
      if (issueStr === '1') directTitles.push(tv.replace(/\s+/g, '_'));
    }

    const fetchDirect = async () => {
      try {
        const titlesUrl = `https://${wiki}.fandom.com/api.php?action=query&format=json&titles=${encodeURIComponent(directTitles.slice(0, 45).join('|'))}&prop=pageimages|info&piprop=original|thumbnail&pithumbsize=600&origin=*`;
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 2400);
        const resp = await fetch(titlesUrl, { signal: controller.signal });
        clearTimeout(tid);
        if (!resp.ok) return [];
        const data = await resp.json();
        const list = [];
        for (const p of Object.values(data?.query?.pages || {}).filter(x => !x.missing)) {
          const url = p.original?.source || p.thumbnail?.source;
          if (!url || !matchIssueNumber(p.title, cleanTitle, issueNum)) continue;
          const volMatch = p.title.match(/\bVol(?:ume|\.)?\s*(\d+)\b/i);
          const vol = volMatch ? parseInt(volMatch[1], 10) : 1;
          const cbYearMatch = url.match(/[?&]cb=(20[0-3][0-9]|19[5-9][0-9])/);
          const yr = cbYearMatch ? parseInt(cbYearMatch[1], 10) : 2020;
          list.push({ title: p.title, coverUrl: url, year: yr, volume: vol, source: wikiLabel });
        }
        return list;
      } catch {
        return [];
      }
    };

    const mainVariant = titleVariants[0] || cleanTitle;
    const searchQuery = issueStr === '1' ? mainVariant : `${mainVariant} ${issueStr}`;
    const fetchSearch = async () => {
      try {
        const fandomUrl = `https://${wiki}.fandom.com/api.php?action=query&format=json&generator=search&gsrsearch=${encodeURIComponent(searchQuery)}&gsrlimit=10&prop=pageimages|extracts|info&piprop=original|thumbnail&pithumbsize=600&origin=*`;
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 2400);
        const fResp = await fetch(fandomUrl, { signal: controller.signal });
        clearTimeout(tid);
        if (!fResp.ok) return [];
        const fData = await fResp.json();
        const list = [];
        for (const p of Object.values(fData?.query?.pages || {})) {
          const url = p.original?.source || p.thumbnail?.source;
          if (!url || !matchIssueNumber(p.title, cleanTitle, issueNum)) continue;
          const volMatch = p.title.match(/\bVol(?:ume|\.)?\s*(\d+)\b/i);
          const vol = volMatch ? parseInt(volMatch[1], 10) : 1;
          const cbYearMatch = url.match(/[?&]cb=(20[0-3][0-9]|19[5-9][0-9])/);
          const textYearMatch = `${p.title} ${p.extract || ''}`.match(/\b(20[0-3][0-9]|19[5-9][0-9])\b/);
          const yr = cbYearMatch ? parseInt(cbYearMatch[1], 10) : (textYearMatch ? parseInt(textYearMatch[1], 10) : 2015);
          list.push({ title: p.title, coverUrl: url, year: yr, volume: vol, source: wikiLabel });
        }
        return list;
      } catch {
        return [];
      }
    };

    const [dRes, sRes] = await Promise.allSettled([fetchDirect(), fetchSearch()]);
    const seen = new Set();
    const out = [];
    for (const r of [dRes, sRes]) {
      if (r.status === 'fulfilled') {
        for (const item of r.value) {
          if (!seen.has(item.coverUrl)) {
            seen.add(item.coverUrl);
            out.push(item);
          }
        }
      }
    }
    return out;
  };

  const wikiResults = await Promise.allSettled(wikis.map(queryWiki));
  const seen = new Set();
  const all = [];
  for (const wr of wikiResults) {
    if (wr.status === 'fulfilled') {
      for (const item of wr.value) {
        if (!rejectedUrls.includes(item.coverUrl) && !seen.has(item.coverUrl)) {
          seen.add(item.coverUrl);
          all.push(item);
        }
      }
    }
  }
  all.sort((a, b) => scoreCandidate(b, cleanTitle, issueNum, prefSeries, extraMeta) - scoreCandidate(a, cleanTitle, issueNum, prefSeries, extraMeta));
  return all;
}

export default async function handler(req, res) {
  applyCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const guard = await guardApiRequest(req, res, { maxAuth: 120, maxAnon: 30, windowMs: 60_000 });
  if (!guard.ok) return;

  const params = req.method === 'POST' && req.body && typeof req.body === 'object'
    ? { ...req.query, ...req.body }
    : (req.query || {});

  const title = sanitizeQueryText(params.title, 150);
  const issueNum = parseInt(params.issue, 10);
  const publisher = sanitizeQueryText(params.publisher, 80);
  const brazilPub = sanitizeQueryText(params.brazilPub, 80);
  const hero = sanitizeQueryText(params.hero, 80);
  const issueTitle = sanitizeQueryText(params.issueTitle, 120);
  const startYear = sanitizeQueryText(params.startYear, 10);
  const prefSource = sanitizeQueryText(params.prefSource, 80);
  const prefYear = params.prefYear ? parseInt(params.prefYear, 10) : null;
  const prefVol = params.prefVol ? parseInt(params.prefVol, 10) : null;
  const returnAll = params.all === 'true' || params.all === '1' || params.all === true;

  if (!title || Number.isNaN(issueNum) || issueNum < 1 || issueNum > 9999) {
    return res.status(400).json({ error: 'Parâmetros "title" e "issue" (1..9999) são obrigatórios.' });
  }

  const rejectedUrls = parseRejectedUrls(params.rejected);
  const prefSeries = (prefYear || prefVol || prefSource) ? {
    year: prefYear && !Number.isNaN(prefYear) ? prefYear : null,
    volume: prefVol && !Number.isNaN(prefVol) ? prefVol : null,
    source: prefSource || null
  } : null;
  const extraMeta = { hero, issueTitle, startYear };

  const cacheKey = `${title.toLowerCase()}|${issueNum}|${publisher}|${brazilPub}|${hero}|${issueTitle}|${startYear}|${returnAll}`;
  const cached = rejectedUrls.length === 0 ? getCachedCoverResult(cacheKey) : null;
  if (cached) {
    return res.json(cached);
  }

  try {
    const tasks = [
      searchPaniniBrasil(title, issueNum, rejectedUrls, true, prefSeries, extraMeta),
      searchMercadoLivreCatalog(title, issueNum, brazilPub, rejectedUrls),
      searchMetronCovers(title, issueNum, rejectedUrls),
      searchBraveImages(title, issueNum, brazilPub, rejectedUrls),
      searchSerperImages(title, issueNum, brazilPub, rejectedUrls),
      searchFandom(title, issueNum, publisher, rejectedUrls, prefSeries, extraMeta),
      searchGoogleBooksCovers(title, issueNum, rejectedUrls)
    ];

    const settled = await Promise.allSettled(tasks);
    const rawList = settled.flatMap(r => (r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : []));

    const seenUrls = new Set();
    const combined = [];
    for (const item of rawList) {
      if (item?.coverUrl && !seenUrls.has(item.coverUrl) && !rejectedUrls.includes(item.coverUrl)) {
        seenUrls.add(item.coverUrl);
        combined.push(item);
      }
    }

    combined.sort((a, b) => scoreCandidate(b, title, issueNum, prefSeries, extraMeta) - scoreCandidate(a, title, issueNum, prefSeries, extraMeta));

    if (combined.length > 0) {
      const payload = {
        found: true,
        coverUrl: combined[0].coverUrl,
        source: combined[0].source,
        year: combined[0].year,
        title: combined[0].title,
        candidates: returnAll ? combined : combined.slice(0, 8)
      };
      if (rejectedUrls.length === 0) {
        setCachedCoverResult(cacheKey, payload);
      }
      return res.json(payload);
    }

    return res.json({ found: false, message: 'Nenhuma capa encontrada para esta edição.', candidates: [] });
  } catch (err) {
    console.error('[api/scrape-cover] Erro interno:', err?.message || err);
    return res.status(500).json({ error: 'Erro interno ao buscar capa.' });
  }
}
