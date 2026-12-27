import { describe, it, expect } from 'vitest';
import { isAllowedProxyUrl } from '../../../api/image-proxy.js';
import { parseRejectedUrls, isSafeHttpsUrl } from '../../../api/_lib/security.js';
import { matchIssueNumber, scoreCandidate } from '../../../api/scrape-cover.js';
import { extractPaniniCoverUrl, isPaniniSubscriptionOrBundle } from '../../../api/_lib/paniniGraphql.js';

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
    expect(isAllowedProxyUrl('https://archive.org/download/l_covers_0012/l_covers_0012_87.zip/0012872997-L.jpg')).toBe(true);
    expect(isAllowedProxyUrl('https://ia600100.us.archive.org/view_archive.php?file=0012872997-L.jpg')).toBe(true);
    expect(isAllowedProxyUrl('https://evil.archive.org/fake.jpg')).toBe(false);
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

  it('extrai cloudimage_base_image_full e fallback cloud_image JSON mesmo com placeholder da Panini (ACAPV010)', () => {
    const cloudfrontUrl = 'https://d14d9vp3wdof84.cloudfront.net/image/589816272436/image_test_acapv010/-S897-f.webp';
    const placeholderUrl = 'https://panini.com.br/media/catalog/product/placeholder/default/panini-placeholder.png';

    const item = {
      sku: 'ACAPV010',
      name: 'Capitão América E Os Vingadores 10',
      image: { url: placeholderUrl }
    };
    expect(extractPaniniCoverUrl(item, { cloudimage_base_image_full: cloudfrontUrl })).toBe(cloudfrontUrl);

    const cloudJson = JSON.stringify([
      { image: 'https://d14d9vp3wdof84.cloudfront.net/image/589816272436/image_test_acapv010/', main_image: true, position: 0 }
    ]);
    expect(extractPaniniCoverUrl(item, { cloud_image: cloudJson })).toBe(cloudfrontUrl);
    expect(extractPaniniCoverUrl(item, {})).toBe('');
  });

  it('bloqueia assinaturas (SUB6612) e bundles em isPaniniSubscriptionOrBundle', () => {
    expect(
      isPaniniSubscriptionOrBundle(
        {
          sku: 'SUB6612',
          name: 'Assinatura Capitão América E Os Vingadores - 6 Meses + 10% Desc.'
        },
        { is_subscription: '1' }
      )
    ).toBe(true);

    expect(
      isPaniniSubscriptionOrBundle({
        __typename: 'BundleProduct',
        sku: 'BUNDLE001',
        name: 'Kit Capitão América E Os Vingadores'
      })
    ).toBe(true);

    expect(
      isPaniniSubscriptionOrBundle({
        __typename: 'SimpleProduct',
        sku: 'ACAPV010',
        name: 'Capitão América E Os Vingadores 10',
        is_subscription: '0'
      })
    ).toBe(false);
  });

  it('rejeita assinaturas com 10% Desc. e 6 Meses e casa Capitão América E Os Vingadores 10 em matchIssueNumber', () => {
    expect(
      matchIssueNumber(
        'Assinatura Capitão América E Os Vingadores - 6 Meses + 10% Desc.',
        'Capitão América E Os Vingadores',
        10
      )
    ).toBe(false);

    expect(
      matchIssueNumber(
        'Capitão América E Os Vingadores 10',
        'Capitão América E Os Vingadores',
        10
      )
    ).toBe(true);
  });

  it('prioriza Capitão América E Os Vingadores 10 (exactPaniniNumber) sobre Avante, Vingadores! Vol. 10/28', () => {
    const exactPanini = {
      title: 'Capitão América E Os Vingadores 10',
      coverUrl: 'https://d14d9vp3wdof84.cloudfront.net/image/589816272436/image_test_acapv010/-S300-FWEBP',
      source: 'Panini Brasil (GraphQL Oficial)',
      year: 2025,
      paniniNumber: 10,
      exactPaniniNumber: true
    };
    const wrongCollection = {
      title: 'Avante, Vingadores! (2022) Vol. 10/28',
      coverUrl: 'https://d14d9vp3wdof84.cloudfront.net/image/589816272436/image_test_avante28/-S300-FWEBP',
      source: 'Panini Brasil (GraphQL Oficial)',
      year: 2022,
      paniniNumber: 28,
      exactPaniniNumber: false
    };

    expect(
      scoreCandidate(exactPanini, 'Capitão América E Os Vingadores', 10)
    ).toBeGreaterThan(
      scoreCandidate(wrongCollection, 'Capitão América E Os Vingadores', 10)
    );
  });
});
