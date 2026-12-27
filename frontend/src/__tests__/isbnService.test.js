import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  cleanISBN,
  isValidISBN10,
  isValidISBN13,
  parseBarcodeCode,
  extractIssueNumber,
  extractYear,
  searchComicByISBN
} from '../services/isbnService.js';
import {
  formatPrimaryAuthor,
  extractShortFallbackTitle,
  isOneShotType,
  inferMainHero,
  inferComicType,
  inferBrazilPublisher
} from '../utils/comicTaxonomy.js';

vi.mock('../firebase.js', () => ({
  getAuthHeaders: vi.fn(async () => ({}))
}));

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

describe('comicTaxonomy v2.3.0', () => {
  it('formata autor principal removendo inversão, papéis e genéricos', () => {
    expect(formatPrimaryAuthor(['TOLKIEN, J. R. R. (Autor)'])).toBe('J. R. R. Tolkien');
    expect(formatPrimaryAuthor('Eisner, Will (Roteiro)')).toBe('Will Eisner');
    expect(formatPrimaryAuthor(['Vários', 'Jonathan Hickman (Arte)'])).toBe('Jonathan Hickman');
    expect(formatPrimaryAuthor(['Autor Desconhecido', 'Diversos'])).toBe('');
    expect(formatPrimaryAuthor('A'.repeat(60)).length).toBe(45);
  });

  it('extrai título curto de fallback removendo subtítulos e sufixos editoriais', () => {
    expect(extractShortFallbackTitle('O Hobbit em quadrinhos')).toBe('O Hobbit');
    expect(extractShortFallbackTitle('Nova York: A Vida na Grande Cidade')).toBe('Nova York');
    expect(extractShortFallbackTitle('Obra Misteriosa – Edição Definitiva Capa Dura')).toBe('Obra Misteriosa');
    expect(extractShortFallbackTitle('T'.repeat(50)).length).toBe(35);
  });

  it('detecta One-Shot e mantém inferMainHero/inferComicType retrocompatíveis', () => {
    expect(isOneShotType('One-Shot')).toBe(true);
    expect(isOneShotType('one shot')).toBe(true);
    expect(isOneShotType('Mensal')).toBe(false);
    expect(inferMainHero('Batman: Ano Um')).toBe('Batman');
    expect(inferMainHero('Sin City: A Cidade do Pecado')).toBe('Sin City');
    // "Marvel" não pode disparar falso positivo de "marv" (Sin City)
    expect(inferMainHero('Marvel Apresenta')).toBe('');
    expect(inferMainHero('Dr. Manhattan em ação')).toBe('Watchmen');
    expect(inferMainHero('Nova York: A Vida na Grande Cidade')).toBe('Will Eisner');
    expect(inferComicType('Batman Mensal', 'Panini')).toBe('Mensal');
    expect(inferComicType('Obra Sem Número', 'HarperCollins', { isIsbn: true, isPeriodic: false, hasExplicitIssue: false })).toBe('One-Shot');
    expect(inferComicType('Box Watchmen', 'Panini', { isIsbn: true, isPeriodic: false, hasExplicitIssue: false })).toBe('Box');
  });

  it('reconhece novas editoras brasileiras de graphic novels', () => {
    expect(inferBrazilPublisher('HarperCollins Brasil')).toBe('HarperCollins');
    expect(inferBrazilPublisher('Quadrinhos na Cia.')).toBe('Quadrinhos na Cia');
    expect(inferBrazilPublisher('WMF Martins Fontes')).toBe('WMF Martins Fontes');
    expect(inferBrazilPublisher('Companhia das Letras')).toBe('Companhia das Letras');
    expect(inferBrazilPublisher('Editora Veneta')).toBe('Veneta');
    expect(inferBrazilPublisher('L&PM Pocket')).toBe('L&PM');
  });
});

describe('searchComicByISBN v2.3.0 (One-Shot, mainHero inteligente e fallback de capa)', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function mockIsbnFetch({ brData = null, apiData = null, olData = null, scrapeData = null, olSearchData = null }) {
    globalThis.fetch = vi.fn(async (url) => {
      const s = String(url);
      if (s.includes('/api/enrich-comic')) {
        return apiData
          ? { ok: true, json: async () => apiData }
          : { ok: false, status: 404 };
      }
      if (s.includes('brasilapi.com.br/api/isbn/v1/')) {
        return brData
          ? { ok: true, json: async () => brData }
          : { ok: false, status: 404 };
      }
      if (s.includes('openlibrary.org/api/books')) {
        return olData
          ? { ok: true, json: async () => olData }
          : { ok: false, status: 404 };
      }
      if (s.includes('/api/scrape-cover')) {
        return scrapeData
          ? { ok: true, json: async () => scrapeData }
          : { ok: false, status: 404 };
      }
      if (s.includes('openlibrary.org/search.json')) {
        return olSearchData
          ? { ok: true, json: async () => olSearchData }
          : { ok: false, status: 404 };
      }
      return { ok: false, status: 404 };
    });
  }

  it('O Hobbit em quadrinhos -> One-Shot encerrada, Terra-Média e fallback de capa Open Library', async () => {
    mockIsbnFetch({
      brData: {
        title: 'O Hobbit em quadrinhos',
        authors: ['J. R. R. Tolkien'],
        publisher: 'HarperCollins',
        page_count: 144,
        year: 2023,
        synopsis: 'A jornada de Bilbo Bolseiro.'
      },
      olSearchData: {
        docs: [
          { title: 'The Hobbit', author_name: ['J. R. R. Tolkien'], cover_i: 123456 }
        ]
      }
    });

    const result = await searchComicByISBN('9788542602920');
    expect(result.found).toBe(true);
    expect(result.type).toBe('One-Shot');
    expect(result.isCompleted).toBe(true);
    expect(result.completedUntil).toBe(1);
    expect(result.mainHero).toBe('Terra-Média');
    expect(result.brazilPublisher).toBe('HarperCollins');
    expect(result.coverUrl).toBe('https://covers.openlibrary.org/b/id/123456-L.jpg');
  });

  it('Decorum (Jonathan Hickman, Mike Huddleston) -> One-Shot encerrada e mainHero autor principal', async () => {
    mockIsbnFetch({
      brData: {
        title: 'Decorum',
        authors: ['Jonathan Hickman', 'Mike Huddleston'],
        publisher: 'Pipoca & Nanquim',
        year: 2024
      },
      apiData: {
        found: true,
        fields: {
          title: 'Decorum',
          mainHero: 'Decorum',
          coverUrl: 'https://example.com/decorum.jpg'
        }
      }
    });

    const result = await searchComicByISBN('9788542602920');
    expect(result.found).toBe(true);
    expect(result.type).toBe('One-Shot');
    expect(result.isCompleted).toBe(true);
    expect(result.completedUntil).toBe(1);
    expect(result.mainHero).toBe('Jonathan Hickman');
    expect(result.authors).toEqual(['Jonathan Hickman', 'Mike Huddleston']);
    expect(result.coverUrl).toBe('https://example.com/decorum.jpg');
  });

  it('Nova York: A Vida na Grande Cidade (Will Eisner) -> One-Shot encerrada e mainHero Will Eisner', async () => {
    mockIsbnFetch({
      brData: {
        title: 'Nova York',
        subtitle: 'A Vida na Grande Cidade',
        authors: ['Will Eisner'],
        publisher: 'Companhia das Letras',
        year: 2021
      },
      scrapeData: {
        found: true,
        coverUrl: 'https://example.com/nova-york.jpg'
      }
    });

    const result = await searchComicByISBN('9788542602920');
    expect(result.found).toBe(true);
    expect(result.type).toBe('One-Shot');
    expect(result.isCompleted).toBe(true);
    expect(result.completedUntil).toBe(1);
    expect(result.mainHero).toBe('Will Eisner');
    expect(result.brazilPublisher).toBe('Companhia das Letras');
    expect(result.coverUrl).toBe('https://example.com/nova-york.jpg');
  });

  it('obra autoral sem autor e sem herói conhecido -> mainHero cai no título curto', async () => {
    mockIsbnFetch({
      brData: {
        title: 'Obra Misteriosa: Um Conto Sem Fim',
        authors: [],
        publisher: 'Veneta',
        year: 2022
      }
    });

    const result = await searchComicByISBN('9788542602920');
    expect(result.found).toBe(true);
    expect(result.mainHero).toBe('Obra Misteriosa');
    expect(result.mainHero.length).toBeGreaterThan(0);
    expect(result.type).toBe('One-Shot');
    expect(result.isCompleted).toBe(true);
  });

  it('séries numeradas via ISBN (Wolverine (2025) Vol. 10, Naruto Gold 05) NÃO viram One-Shot', async () => {
    mockIsbnFetch({
      brData: {
        title: 'Wolverine (2025) Vol. 10',
        publisher: 'Panini',
        year: 2025
      }
    });
    const wolv = await searchComicByISBN('9788542602920');
    expect(wolv.found).toBe(true);
    expect(wolv.hasExplicitIssue).toBe(true);
    expect(wolv.issueNumber).toBe(10);
    expect(wolv.type).not.toBe('One-Shot');
    expect(wolv.isCompleted).toBe(false);
    expect(wolv.completedUntil).toBeNull();

    mockIsbnFetch({
      brData: {
        title: 'Naruto Gold 05',
        publisher: 'Panini Mangás',
        year: 2024
      }
    });
    const naruto = await searchComicByISBN('9788542602920');
    expect(naruto.found).toBe(true);
    expect(naruto.hasExplicitIssue).toBe(true);
    expect(naruto.issueNumber).toBe(5);
    expect(naruto.type).toBe('Mangá');
    expect(naruto.isCompleted).toBe(false);
    expect(naruto.completedUntil).toBeNull();
  });
});
