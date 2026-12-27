/**
 * Cliente compartilhado Magento 2 GraphQL da Panini Brasil.
 * Resolve capas oficiais em alta resolução via Cloudimage/CloudFront mesmo quando
 * image.url retorna panini-placeholder.png, e filtra assinaturas, kits e bundles.
 */

const PANINI_GRAPHQL_URL = 'https://panini.com.br/graphql';
const PANINI_PLACEHOLDER_RE = /panini-placeholder/i;
const SUB_OR_BUNDLE_SKU_RE = /^(SUB|BUNDLE)/i;
const SUB_OR_BUNDLE_TITLE_RE = /^(assinatura\s+|kit\s+|comece por aqui|combo\s+|pacote\s+)/i;

function normalizeForCheck(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function stripHtml(raw = '') {
  return String(raw || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

function parsePositiveInt(raw) {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) return null;
  const n = parseInt(str, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function parseYear(raw) {
  const m = String(raw || '').match(/\b(19[5-9]\d|20[0-3]\d)\b/);
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Converte custom_attributesV2.items em mapa code -> value
 * (ou selected_options.map(o => o.label).join(', ') quando value estiver ausente/vazio).
 */
export function parsePaniniCustomAttributes(attrItems) {
  const map = {};
  if (!Array.isArray(attrItems)) return map;

  for (const entry of attrItems) {
    const code = entry?.code ? String(entry.code).trim() : '';
    if (!code) continue;

    const rawVal = entry?.value;
    if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
      map[code] = String(rawVal);
      continue;
    }

    if (Array.isArray(entry?.selected_options) && entry.selected_options.length > 0) {
      const joined = entry.selected_options
        .map(o => (o?.label !== undefined && o?.label !== null ? String(o.label).trim() : ''))
        .filter(Boolean)
        .join(', ');
      if (joined) {
        map[code] = joined;
      }
    }
  }

  return map;
}

/**
 * Remove query strings com vírgula em URLs panini.com.br/media/catalog/product/...,
 * bloqueia panini-placeholder e exige HTTPS.
 */
export function normalizePaniniImageUrl(rawUrl) {
  const candidate = String(rawUrl || '').trim();
  if (!candidate || !candidate.startsWith('https://')) return '';
  if (PANINI_PLACEHOLDER_RE.test(candidate)) return '';

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    if (
      (host === 'panini.com.br' || host === 'www.panini.com.br') &&
      parsed.pathname.includes('/media/catalog/product/')
    ) {
      return `${parsed.origin}${parsed.pathname}`;
    }
  } catch {
    return '';
  }

  return candidate;
}

/**
 * Extrai a melhor URL de capa de um produto Panini seguindo a hierarquia:
 * 1) attrs.cloudimage_base_image_full
 * 2) attrs.cloud_image (JSON -> main_image === true ou [0]; se termina em '/', concatena '-S897-f.webp')
 * 3) item.media_gallery (primeiro item !disabled válido sem placeholder)
 * 4) item.image?.url ou item.small_image?.url
 */
export function extractPaniniCoverUrl(item, attrs = {}) {
  const safeAttrs = attrs && typeof attrs === 'object' ? attrs : {};

  // 1) cloudimage_base_image_full
  const fullCloud = String(safeAttrs.cloudimage_base_image_full || '').trim();
  if (fullCloud.startsWith('https://') && !PANINI_PLACEHOLDER_RE.test(fullCloud)) {
    const normalized = normalizePaniniImageUrl(fullCloud);
    if (normalized) return normalized;
  }

  // 2) cloud_image JSON array
  if (safeAttrs.cloud_image) {
    try {
      const parsed = typeof safeAttrs.cloud_image === 'string'
        ? JSON.parse(safeAttrs.cloud_image)
        : safeAttrs.cloud_image;
      if (Array.isArray(parsed) && parsed.length > 0) {
        const chosen = parsed.find(entry => entry?.main_image === true) || parsed[0];
        const rawEntryUrl = String(chosen?.image || chosen?.url || '').trim();
        if (rawEntryUrl.startsWith('https://') && !PANINI_PLACEHOLDER_RE.test(rawEntryUrl)) {
          const finalUrl = rawEntryUrl.endsWith('/') ? `${rawEntryUrl}-S897-f.webp` : rawEntryUrl;
          const normalized = normalizePaniniImageUrl(finalUrl);
          if (normalized) return normalized;
        }
      }
    } catch {
      // JSON inválido: prossegue para fallbacks
    }
  }

  // 3) media_gallery (primeiro item !disabled válido)
  if (Array.isArray(item?.media_gallery)) {
    for (const media of item.media_gallery) {
      if (media?.disabled) continue;
      const normalized = normalizePaniniImageUrl(media?.url);
      if (normalized) return normalized;
    }
  }

  // 4) image.url ou small_image.url
  const fallbackImg = normalizePaniniImageUrl(item?.image?.url) || normalizePaniniImageUrl(item?.small_image?.url);
  return fallbackImg || '';
}

/**
 * Identifica assinaturas recorrentes, kits, pacotes, combos e bundles da Panini.
 */
export function isPaniniSubscriptionOrBundle(item, attrs = {}) {
  const safeAttrs = attrs && typeof attrs === 'object' ? attrs : {};

  if (String(safeAttrs.is_subscription || '') === '1') return true;
  if (String(safeAttrs.is_recurring_subscription || '') === '1') return true;
  if (String(safeAttrs.erp_product_type || '').trim().toLowerCase() === 'kit') return true;
  if (item?.__typename === 'BundleProduct') return true;
  if (SUB_OR_BUNDLE_SKU_RE.test(String(item?.sku || '').trim())) return true;

  const normTitle = normalizeForCheck(item?.name || safeAttrs.name || '');
  if (normTitle && SUB_OR_BUNDLE_TITLE_RE.test(normTitle)) return true;

  return false;
}

const PANINI_PRODUCTS_QUERY = `query SearchProducts($s: String!, $pageSize: Int!) {
  products(search: $s, pageSize: $pageSize) {
    items {
      __typename
      name
      sku
      url_key
      image { url }
      small_image { url }
      media_gallery { url disabled position }
      price_range {
        minimum_price {
          regular_price { value }
        }
      }
      custom_attributesV2 {
        items {
          code
          ... on AttributeValue { value }
          ... on AttributeSelectedOptions { selected_options { label } }
        }
      }
    }
  }
}`;

/**
 * Consulta produtos na API Magento 2 GraphQL da Panini Brasil e retorna lista normalizada.
 */
export async function queryPaniniProducts(search, { pageSize = 12, timeoutMs = 5500 } = {}) {
  const term = String(search || '').trim();
  if (!term) return [];

  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(PANINI_GRAPHQL_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Language': 'pt-BR,pt;q=0.9',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
      },
      body: JSON.stringify({
        query: PANINI_PRODUCTS_QUERY,
        variables: { s: term, pageSize }
      })
    });
    if (!res.ok) return [];

    const json = await res.json();
    const items = json?.data?.products?.items;
    if (!Array.isArray(items)) return [];

    return items.map(item => {
      const attrs = parsePaniniCustomAttributes(item?.custom_attributesV2?.items);
      const name = String(item?.name || attrs.name || '').trim();
      const coverUrl = extractPaniniCoverUrl(item, attrs);
      const rawUrl = String(
        attrs.cloudimage_base_image_full ||
        item?.image?.url ||
        item?.small_image?.url ||
        ''
      ).trim();

      const rangePrice = item?.price_range?.minimum_price?.regular_price?.value;
      const attrPrice = attrs.price !== undefined ? parseFloat(attrs.price) : NaN;
      const price = typeof rangePrice === 'number' && Number.isFinite(rangePrice) && rangePrice > 0
        ? rangePrice
        : (Number.isFinite(attrPrice) && attrPrice > 0 ? Number(attrPrice.toFixed(2)) : null);

      const year = parseYear(attrs.year) || parseYear(attrs.release_date) || parseYear(name);
      const isbn = String(attrs.isbn || '').replace(/[^0-9X]/gi, '').trim();
      const description = stripHtml(attrs.description || attrs.short_description || '');

      return {
        name,
        sku: String(item?.sku || '').trim(),
        urlKey: String(item?.url_key || attrs.url_key || '').trim(),
        coverUrl,
        rawUrl,
        isSubOrBundle: isPaniniSubscriptionOrBundle(item, attrs),
        issueNumber: parsePositiveInt(attrs.number),
        year,
        isbn,
        price,
        collection: String(attrs.collection || '').trim(),
        collectionCode: String(attrs.collection_code || '').trim(),
        description,
        editorial: String(attrs.editorial || attrs.manufacturer || '').trim()
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(tid);
  }
}
