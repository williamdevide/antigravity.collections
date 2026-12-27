import { describe, it, expect } from 'vitest';
import {
  cleanISBN,
  isValidISBN10,
  isValidISBN13,
  parseBarcodeCode,
  extractIssueNumber,
  extractYear
} from '../services/isbnService.js';

describe('isbnService v2.0.0', () => {
  it('valida ISBN-13 com prefixo 978 e rejeita checksum inválido', () => {
    expect(isValidISBN13('9788542602920')).toBe(true);
    expect(isValidISBN13('9788542602921')).toBe(false);
    const parsed = parseBarcodeCode('978-85-426-0292-0');
    expect(parsed.valid).toBe(true);
    expect(parsed.codeType).toBe('ISBN-13');
    expect(parsed.baseCode).toBe('9788542602920');
  });

  it('valida ISBN-10 incluindo dígito verificador X', () => {
    expect(isValidISBN10('080442957X')).toBe(true);
    expect(isValidISBN10('0804429579')).toBe(false);
    expect(cleanISBN('0-8044-2957-x')).toBe('080442957X');
  });

  it('reconhece ISSN-977 de revistas/gibis BR com add-on de 2 e 5 dígitos', () => {
    const r13 = parseBarcodeCode('9770104001001');
    expect(r13.valid).toBe(true);
    expect(r13.codeType).toBe('ISSN-977');
    expect(r13.isPeriodic).toBe(true);
    expect(r13.issueFromAddon).toBeNull();

    const r15 = parseBarcodeCode('977010400100116');
    expect(r15.valid).toBe(true);
    expect(r15.baseCode).toBe('9770104001001');
    expect(r15.issueFromAddon).toBe(16);

    const r18 = parseBarcodeCode('977010400100100042');
    expect(r18.valid).toBe(true);
    expect(r18.issueFromAddon).toBe(42);
  });

  it('rejeita EAN-13 comercial 789 com mensagem clara', () => {
    const r = parseBarcodeCode('7891234567895');
    expect(r.valid).toBe(false);
    expect(r.codeType).toBe('EAN-789');
  });

  it('preserva subtítulos de Graphic Novels sem truncar após ":"', () => {
    expect(extractIssueNumber('Batman: A Piada Mortal')).toEqual({
      baseTitle: 'Batman: A Piada Mortal',
      issueNumber: 1,
      hasExplicitIssue: false
    });
  });

  it('extrai número de edição de mensais, mangás e volumes', () => {
    expect(extractIssueNumber('Wolverine (2025) Vol. 16')).toEqual({
      baseTitle: 'Wolverine',
      issueNumber: 16,
      hasExplicitIssue: true
    });
    expect(extractIssueNumber('Berserk - Tomo 3').issueNumber).toBe(3);
    expect(extractIssueNumber('Naruto Gold 05')).toEqual({
      baseTitle: 'Naruto Gold',
      issueNumber: 5,
      hasExplicitIssue: true
    });
    expect(extractIssueNumber('Saga Livro 2').issueNumber).toBe(2);
  });

  it('corrige extração de ano da Open Library ("May 15, 2022" -> "2022")', () => {
    expect(extractYear('May 15, 2022')).toBe('2022');
    expect(extractYear('Publicado em 1988')).toBe('1988');
    expect(extractYear('sem data')).toBe('');
  });
});
