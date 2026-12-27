/**
 * Serviço de Links de Afiliado Contextuais (Amazon BR, Panini BR via Awin e Shopee BR).
 * Enquanto as tags não estiverem configuradas no .env, gera links limpos de busca nas lojas.
 * Sempre utiliza URLs HTTPS seguras e transparência LGPD.
 */

export function getAffiliateTags(envOverride = null) {
  const env = envOverride || import.meta.env || {};
  return {
    amazonTag: String(env.VITE_AFFILIATE_AMAZON_TAG || '').trim(),
    paniniAwinId: String(env.VITE_AFFILIATE_PANINI_ID || '').trim(),
    shopeeId: String(env.VITE_AFFILIATE_SHOPEE_ID || '').trim()
  };
}

export function hasActiveAffiliateTags(envOverride = null) {
  const { amazonTag, paniniAwinId, shopeeId } = getAffiliateTags(envOverride);
  return Boolean(amazonTag || paniniAwinId || shopeeId);
}

/**
 * Monta consulta amigável para encontrar a edição exata nas lojas brasileiras.
 */
export function buildSearchQuery({ title = '', issueNum = null, brazilPublisher = '', isbn = '' }) {
  const cleanIsbn = String(isbn || '').replace(/[^0-9X]/gi, '').trim();
  if (cleanIsbn.length === 13 && (cleanIsbn.startsWith('978') || cleanIsbn.startsWith('979'))) {
    return cleanIsbn;
  }
  const numStr = issueNum ? String(issueNum).padStart(2, '0') : '';
  return [String(title || '').trim(), numStr, String(brazilPublisher || '').trim(), 'hq']
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildAffiliateLinks({ title = '', issueNum = null, brazilPublisher = '', isbn = '' }, envOverride = null) {
  const { amazonTag, paniniAwinId, shopeeId } = getAffiliateTags(envOverride);
  const query = buildSearchQuery({ title, issueNum, brazilPublisher, isbn });
  const paniniQuery = [String(title || '').trim(), issueNum ? String(issueNum).padStart(2, '0') : '']
    .filter(Boolean)
    .join(' ')
    .trim();

  // 1. Amazon Brasil
  const amazonParams = new URLSearchParams({ k: query || title });
  if (amazonTag) amazonParams.set('tag', amazonTag);
  const amazonUrl = `https://www.amazon.com.br/s?${amazonParams.toString()}`;

  // 2. Loja Panini Brasil (deep-link Awin quando VITE_AFFILIATE_PANINI_ID estiver preenchida)
  const rawPaniniUrl = `https://panini.com.br/catalogsearch/result/?q=${encodeURIComponent(paniniQuery || title)}`;
  const paniniUrl = paniniAwinId
    ? `https://www.awin1.com/cread.php?awinmid=23377&awinaffid=${encodeURIComponent(paniniAwinId)}&ued=${encodeURIComponent(rawPaniniUrl)}`
    : rawPaniniUrl;

  // 3. Shopee Brasil
  const shopeeParams = new URLSearchParams({ keyword: query || title });
  if (shopeeId) shopeeParams.set('af_id', shopeeId);
  const shopeeUrl = `https://shopee.com.br/search?${shopeeParams.toString()}`;

  return [
    {
      id: 'amazon',
      name: 'Amazon BR',
      badge: 'Entrega Prime',
      url: amazonUrl,
      isAffiliated: Boolean(amazonTag)
    },
    {
      id: 'panini',
      name: 'Panini BR',
      badge: 'Loja Oficial',
      url: paniniUrl,
      isAffiliated: Boolean(paniniAwinId)
    },
    {
      id: 'shopee',
      name: 'Shopee',
      badge: 'Ofertas / Kits',
      url: shopeeUrl,
      isAffiliated: Boolean(shopeeId)
    }
  ];
}
