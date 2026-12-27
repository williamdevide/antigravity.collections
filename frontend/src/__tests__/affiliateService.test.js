import { describe, it, expect } from 'vitest';
import {
  buildAffiliateLinks,
  buildSearchQuery,
  hasActiveAffiliateTags
} from '../services/affiliateService.js';

describe('affiliateService v2.1.0', () => {
  it('prioriza ISBN-13 na busca quando disponível', () => {
    expect(buildSearchQuery({
      title: 'Batman: A Piada Mortal',
      issueNum: 1,
      brazilPublisher: 'Panini',
      isbn: '978-85-426-0292-0'
    })).toBe('9788542602920');
  });

  it('gera links HTTPS limpos sem tags configuradas', () => {
    const links = buildAffiliateLinks({ title: 'Wolverine', issueNum: 1, brazilPublisher: 'Panini' }, {});
    expect(links).toHaveLength(3);
    expect(links.map(l => l.id)).toEqual(['amazon', 'panini', 'shopee']);
    links.forEach(l => {
      expect(l.url.startsWith('https://')).toBe(true);
      expect(l.isAffiliated).toBe(false);
    });
    expect(hasActiveAffiliateTags({})).toBe(false);
  });

  it('injeta corretamente tags de afiliado Amazon, Panini (Awin) e Shopee', () => {
    const env = {
      VITE_AFFILIATE_AMAZON_TAG: 'hqcoll-20',
      VITE_AFFILIATE_PANINI_ID: '123456',
      VITE_AFFILIATE_SHOPEE_ID: 'shop99'
    };
    const links = buildAffiliateLinks({ title: 'Wolverine', issueNum: 5 }, env);
    expect(hasActiveAffiliateTags(env)).toBe(true);
    expect(links.find(l => l.id === 'amazon').url).toContain('tag=hqcoll-20');
    expect(links.find(l => l.id === 'panini').url).toContain('awin1.com/cread.php');
    expect(links.find(l => l.id === 'panini').url).toContain('awinaffid=123456');
    expect(links.find(l => l.id === 'shopee').url).toContain('af_id=shop99');
  });
});
