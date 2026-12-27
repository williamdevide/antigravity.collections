import { describe, it, expect } from 'vitest';
import {
  generateShareCode,
  buildPublicSharePayload,
  buildWhatsAppShareText,
  loadPublicShare,
  isSafePublicCoverUrl,
  MAX_SHARE_SERIES,
  MAX_WISHLIST_PER_SERIES
} from '../services/shareService.js';

const FORBIDDEN_KEYS = ['coverPrice', 'issuePrices', 'email', 'uid', 'ownerId', 'manualCovers'];

function collectKeysDeep(obj, out = new Set()) {
  if (!obj || typeof obj !== 'object') return out;
  if (Array.isArray(obj)) {
    obj.forEach((item) => collectKeysDeep(item, out));
    return out;
  }
  Object.entries(obj).forEach(([k, v]) => {
    out.add(k);
    collectKeysDeep(v, out);
  });
  return out;
}

describe('shareService v2.2.0 (LGPD & Public Share)', () => {
  it('generateShareCode gera 10 caracteres alfanuméricos [a-z0-9]', () => {
    for (let i = 0; i < 20; i += 1) {
      const code = generateShareCode();
      expect(code).toMatch(/^[a-z0-9]{10}$/);
    }
  });

  it('nunca expõe coverPrice, issuePrices, email, uid, ownerId, manualCovers ou data:image/', () => {
    const sensitiveComics = [
      {
        id: 'c1',
        name: 'Batman',
        publisher: 'DC',
        brazilPublisher: 'Panini',
        type: 'Mensal',
        mainHero: 'Batman',
        coverPrice: 49.9,
        issuePrices: { 1: 120, 2: 59.9 },
        email: 'secreto@exemplo.com',
        uid: 'uid-privado-123',
        ownerId: 'owner-privado-456',
        ownedNumbers: [1, 2],
        issueStates: { 1: 'read', 2: 'owned', 3: 'wishlist', 4: 'wishlist' },
        manualCovers: { 1: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==' },
        issueCovers: {
          1: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
          2: 'https://cdn.exemplo.com/batman-2.jpg'
        }
      },
      {
        id: 'c2',
        name: 'Sandman',
        publisher: 'Vertigo',
        brazilPublisher: 'Panini',
        type: 'Encadernado',
        coverPrice: 99.9,
        email: 'outro@exemplo.com',
        ownedNumbers: [1],
        issueStates: { 1: 'owned' },
        issueCovers: { 1: 'data:image/webp;base64,UklGRh4AAABXRUJQ' }
      }
    ];

    for (const mode of ['wishlist', 'collection']) {
      const payload = buildPublicSharePayload(sensitiveComics, {
        mode,
        displayName: '  William Colecionador  '
      });

      const keys = collectKeysDeep(payload);
      FORBIDDEN_KEYS.forEach((forbidden) => {
        expect(keys.has(forbidden)).toBe(false);
      });

      const serialized = JSON.stringify(payload);
      expect(serialized).not.toContain('data:image/');
      expect(serialized).not.toContain('secreto@exemplo.com');
      expect(serialized).not.toContain('uid-privado-123');
      expect(serialized).not.toContain('owner-privado-456');
      expect(serialized).not.toContain('49.9');
      expect(serialized).not.toContain('120');
      expect(payload.version).toBe('2.2.0');
      expect(payload.displayName).toBe('William Colecionador');
    }
  });

  it('separa corretamente os modos wishlist e collection (incluindo ordenação e filtro de capas)', () => {
    const comics = [
      {
        id: 's1',
        name: 'X-Men',
        publisher: 'Marvel',
        brazilPublisher: 'Panini',
        ownedNumbers: [1, 2],
        issueStates: { 1: 'read', 2: 'owned', 10: 'wishlist', 3: 'wishlist' },
        manualCovers: { 1: 'https://manual.privado/1.jpg' },
        issueCovers: {
          1: 'https://manual.privado/1.jpg',
          2: '/api/image-proxy?url=https%3A%2F%2Fimg.exemplo.com%2Fxmen2.jpg'
        }
      },
      {
        id: 's2',
        name: 'Spawn',
        publisher: 'Image',
        ownedNumbers: [1],
        issueStates: { 1: 'owned' },
        issueCovers: { 1: 'https://img.exemplo.com/spawn1.jpg' }
      }
    ];

    const wish = buildPublicSharePayload(comics, { mode: 'wishlist' });
    expect(wish.mode).toBe('wishlist');
    expect(wish.items).toHaveLength(1);
    expect(wish.items[0].name).toBe('X-Men');
    expect(wish.items[0].wishlistNumbers).toEqual([3, 10]);
    expect(wish.items[0].coverUrl).toBe('/api/image-proxy?url=https%3A%2F%2Fimg.exemplo.com%2Fxmen2.jpg');
    expect(wish.items[0].ownedCount).toBeUndefined();
    expect(wish.stats.totalWishlist).toBe(2);
    expect(wish.stats.totalOwned).toBe(0);

    const col = buildPublicSharePayload(comics, { mode: 'collection' });
    expect(col.mode).toBe('collection');
    expect(col.items).toHaveLength(2);
    expect(col.stats).toEqual({
      totalSeries: 2,
      totalOwned: 3,
      totalRead: 1,
      readPct: 33,
      totalWishlist: 2
    });
    expect(col.items[0].ownedCount).toBe(2);
    expect(col.items[0].readCount).toBe(1);
    expect(col.items[1].coverUrl).toBe('https://img.exemplo.com/spawn1.jpg');
    expect(isSafePublicCoverUrl('data:image/png;base64,abc')).toBe(false);
    expect(isSafePublicCoverUrl('http://inseguro.com/a.jpg')).toBe(false);
  });

  it('limita o payload a 300 séries e 100 edições wishlist por série', () => {
    const manyWishlist = {};
    for (let i = 1; i <= 140; i += 1) {
      manyWishlist[i] = 'wishlist';
    }
    const bigCollection = Array.from({ length: 350 }, (_, idx) => ({
      id: `c-${idx}`,
      name: `Série ${idx}`,
      publisher: 'Marvel',
      ownedNumbers: [1],
      issueStates: idx === 0 ? manyWishlist : { 1: 'wishlist' }
    }));

    const col = buildPublicSharePayload(bigCollection, { mode: 'collection' });
    expect(col.items).toHaveLength(MAX_SHARE_SERIES);
    expect(col.items[0].wishlistNumbers).toHaveLength(MAX_WISHLIST_PER_SERIES);

    const wish = buildPublicSharePayload(bigCollection, { mode: 'wishlist' });
    expect(wish.items).toHaveLength(MAX_SHARE_SERIES);
  });

  it('buildWhatsAppShareText gera texto PT-BR legível e sem nenhum valor em R$', () => {
    const wishPayload = buildPublicSharePayload([
      {
        id: 'w1',
        name: 'Wolverine R$ 50,00',
        publisher: 'Marvel',
        brazilPublisher: 'Panini',
        coverPrice: 45,
        issueStates: { 1: 'wishlist', 5: 'wishlist' }
      }
    ], { mode: 'wishlist', displayName: 'William' });

    const text = buildWhatsAppShareText(wishPayload, 'https://hq.app/?share=abc123def4');
    expect(text).toContain('Lista de Desejos');
    expect(text).toContain('William');
    expect(text).toContain('#01, #05');
    expect(text).toContain('https://hq.app/?share=abc123def4');
    expect(text).not.toMatch(/R\$/i);
    expect(text).not.toContain('45');

    const colPayload = buildPublicSharePayload([
      {
        id: 'c1',
        name: 'Demolidor',
        publisher: 'Marvel',
        coverPrice: 39.9,
        ownedNumbers: [1, 2],
        issueStates: { 1: 'read', 2: 'owned' }
      }
    ], { mode: 'collection', displayName: 'Ana' });
    const colText = buildWhatsAppShareText(colPayload);
    expect(colText).toContain('Estante de HQs');
    expect(colText).toContain('Ana');
    expect(colText).toContain('Marvel: 2 edições');
    expect(colText).not.toMatch(/R\$/i);
  });

  it('loadPublicShare retorna null para códigos inválidos sem consultar Firestore', async () => {
    expect(await loadPublicShare('')).toBeNull();
    expect(await loadPublicShare('abc')).toBeNull();
    expect(await loadPublicShare('../../../etc/passwd')).toBeNull();
    expect(await loadPublicShare('a'.repeat(30))).toBeNull();
    expect(await loadPublicShare(null)).toBeNull();
  });
});
