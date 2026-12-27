import { describe, it, expect } from 'vitest';
import { isAllowedProxyUrl } from '../../../api/image-proxy.js';
import { parseRejectedUrls, isSafeHttpsUrl } from '../../../api/_lib/security.js';
import { matchIssueNumber, scoreCandidate } from '../../../api/scrape-cover.js';

describe('segurança de proxy anti-SSRF e ranking do scraper v2.0.0', () => {
  it('bloqueia URLs internas, metadata AWS, HTTP inseguro e domínios fora da allowlist', () => {
    expect(isAllowedProxyUrl('http://127.0.0.1/secret')).toBe(false);
    expect(isAllowedProxyUrl('https://localhost:3000/img.jpg')).toBe(false);
    expect(isAllowedProxyUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    expect(isAllowedProxyUrl('https://192.168.0.1/admin.png')).toBe(false);
    expect(isAllowedProxyUrl('https://evil.example.com/fake.jpg')).toBe(false);
    expect(isAllowedProxyUrl('http://panini.com.br/media/a.jpg')).toBe(false);
  });

  it('permite apenas hosts HTTPS oficiais na allowlist', () => {
    expect(isAllowedProxyUrl('https://panini.com.br/media/catalog/product/a/w/awlvr001r_0.jpg')).toBe(true);
    expect(isAllowedProxyUrl('https://d14d9vp3wdof84.cloudfront.net/capa.webp')).toBe(true);
    expect(isAllowedProxyUrl('https://static.wikia.nocookie.net/marveldatabase/images/a.jpg')).toBe(true);
    expect(isSafeHttpsUrl('https://exemplo.com/capa.jpg')).toBe(true);
    expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false);
  });

  it('preserva vírgulas internas em URLs ao parsear rejected via "|" ou array JSON', () => {
    const withComma = 'https://panini.com.br/media/a.jpg?bg-color=255,255,255';
    const other = 'https://static.wikia.nocookie.net/x.jpg';
    expect(parseRejectedUrls(`${withComma}|${other}`)).toEqual([withComma, other]);
    expect(parseRejectedUrls([withComma, other])).toEqual([withComma, other]);
  });

  it('reconhece padrões Panini, Fandom e Mangás em matchIssueNumber', () => {
    expect(matchIssueNumber('Wolverine (2025) 01', 'Wolverine', 1)).toBe(true);
    expect(matchIssueNumber('Wolverine (2025) Vol. 16', 'Wolverine', 16)).toBe(true);
    expect(matchIssueNumber('Wolverine Vol 8 2', 'Wolverine', 2)).toBe(true);
    expect(matchIssueNumber('Berserk Tomo 3', 'Berserk', 3)).toBe(true);
    expect(matchIssueNumber('Deadpool (2025) 01', 'Wolverine', 1)).toBe(false);
  });

  it('prioriza Panini oficial sobre anúncios usados (Enjoei) e contracapas', () => {
    const official = {
      title: 'Wolverine (2025) 01',
      coverUrl: 'https://panini.com.br/media/catalog/product/a/w/awlvr001r_0.jpg',
      source: 'Panini Brasil (GraphQL Oficial)',
      year: 2025
    };
    const usedListing = {
      title: 'Wolverine 01 Usado Lote',
      coverUrl: 'https://photos.enjoei.com.br/wolverine-01.jpg',
      source: 'Web (enjoei.com.br)',
      year: 2025
    };
    const backCover = {
      title: 'Wolverine Vol 2 1',
      coverUrl: 'https://static.wikia.nocookie.net/marveldatabase/images/8/86/Wolverine_Vol_2_1_Back_Cover.jpg',
      source: 'Marvel Fandom',
      year: 1988
    };

    expect(scoreCandidate(official, 'Wolverine', 1)).toBeGreaterThan(scoreCandidate(usedListing, 'Wolverine', 1));
    expect(scoreCandidate(official, 'Wolverine', 1)).toBeGreaterThan(scoreCandidate(backCover, 'Wolverine', 1));
  });
});
