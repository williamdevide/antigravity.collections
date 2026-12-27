import { describe, it, expect } from 'vitest';
import {
  isValidCoverValue,
  sanitizeComicCovers,
  sanitizeComicForFirestore
} from '../firebase.js';

describe('firebase sanitization & retrocompatibilidade v2.0.0', () => {
  it('valida esquemas de capa permitidos', () => {
    expect(isValidCoverValue('https://panini.com.br/media/catalog/product/a/w/awlvr001r_0.jpg')).toBe(true);
    expect(isValidCoverValue('/api/image-proxy?url=https%3A%2F%2Fpanini.com.br%2Fimg.jpg')).toBe(true);
    expect(isValidCoverValue('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
    expect(isValidCoverValue('javascript:alert(1)')).toBe(false);
    expect(isValidCoverValue('http://inseguro.com/capa.jpg')).toBe(false);
  });

  it('remove pendingCovers de edições já fixadas em issueCovers', () => {
    const cleaned = sanitizeComicCovers({
      id: 'c1',
      name: 'Wolverine',
      issueCovers: { 1: 'https://panini.com.br/capa1.jpg' },
      pendingCovers: {
        1: { coverUrl: 'https://outro.com/old.jpg' },
        2: { coverUrl: 'https://panini.com.br/capa2.jpg' }
      }
    });
    expect(cleaned.pendingCovers[1]).toBeUndefined();
    expect(cleaned.pendingCovers[2]).toBeDefined();
  });

  it('sanitiza payload respeitando whitelist e limites das firestore.rules sem perder metadados', () => {
    const longSynopsis = 'A'.repeat(6000);
    const sanitized = sanitizeComicForFirestore({
      id: 'c1',
      name: 'Batman: A Piada Mortal',
      type: 'Encadernado',
      publisher: 'DC',
      brazilPublisher: 'Panini'.repeat(30),
      startYear: '1988-03-01-extra',
      mainHero: 'Batman',
      synopsis: longSynopsis,
      isbn: '9788542602920',
      manualCovers: { 1: true },
      campoProibido: 'deve-ser-removido',
      issueCovers: {
        1: 'https://panini.com.br/capa1.jpg',
        2: 'javascript:alert(1)'
      }
    }, 'user_123');

    expect(sanitized.campoProibido).toBeUndefined();
    expect(sanitized.id).toBeUndefined();
    expect(sanitized.userId).toBe('user_123');
    expect(sanitized.synopsis.length).toBe(5000);
    expect(sanitized.brazilPublisher.length).toBe(100);
    expect(sanitized.startYear.length).toBe(10);
    expect(sanitized.isbn).toBe('9788542602920');
    expect(sanitized.manualCovers).toEqual({ 1: true });
    expect(sanitized.issueCovers[1]).toBe('https://panini.com.br/capa1.jpg');
    expect(sanitized.issueCovers[2]).toBeUndefined();
  });
});
