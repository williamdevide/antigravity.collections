import { describe, it, expect } from 'vitest';
import {
  MAX_IMPORT_BYTES,
  MAX_IMPORT_SERIES,
  parseCollectionImportFile,
  computeSafeMergePlan
} from '../utils/collectionImport.js';
import { exportUserCollection } from '../firebase.js';

describe('collectionImport v2.2.0', () => {
  it('faz parse de JSON oficial ({ comics: [...] }) e array direto', () => {
    const wrapped = JSON.stringify({
      app: 'HQ Collections',
      version: '2.2.0',
      comics: [
        {
          name: 'Sandman',
          type: 'Encadernado',
          publisher: 'Vertigo',
          ownedNumbers: [1, 2],
          issueStates: { 1: 'read', 2: 'owned', 3: 'wishlist' },
          coverPrice: 49.9
        }
      ]
    });
    const res1 = parseCollectionImportFile(wrapped, 'backup.json');
    expect(res1.format).toBe('json');
    expect(res1.comics).toHaveLength(1);
    expect(res1.comics[0].name).toBe('Sandman');
    expect(res1.comics[0].ownedNumbers).toEqual([1, 2]);
    expect(res1.comics[0].issueStates).toEqual({ 1: 'read', 2: 'owned', 3: 'wishlist' });
    expect(res1.comics[0].coverPrice).toBe(49.9);

    const directArray = JSON.stringify([
      { name: 'Akira', publisher: 'JBC', ownedNumbers: [1] }
    ]);
    const res2 = parseCollectionImportFile(directArray, 'lista.json');
    expect(res2.format).toBe('json');
    expect(res2.comics).toHaveLength(1);
    expect(res2.comics[0].name).toBe('Akira');
  });

  it('executa round-trip real com exportUserCollection(comics, "csv")', () => {
    const source = [
      {
        id: 'c1',
        name: 'Batman: A Piada Mortal',
        type: 'Encadernado',
        publisher: 'DC',
        brazilPublisher: 'Panini',
        mainHero: 'Batman',
        startYear: '1988',
        isbn: '9788542602920',
        startFrom: 1,
        ownedNumbers: [1, 2],
        issueStates: { 1: 'read', 2: 'owned', 3: 'wishlist' },
        isCompleted: true,
        synopsis: 'Um "dia ruim" transforma o destino de Gotham, e de todos.'
      },
      {
        id: 'c2',
        name: 'Wolverine',
        type: 'Mensal',
        publisher: 'Marvel',
        brazilPublisher: 'Panini',
        mainHero: 'X-Men',
        startYear: '2024',
        isbn: '',
        startFrom: 1,
        ownedNumbers: [1, 4],
        issueStates: { 1: 'owned', 4: 'owned' },
        isCompleted: false,
        synopsis: 'Aventuras do mutante.'
      }
    ];

    const exported = exportUserCollection(source, 'csv');
    expect(exported.content.startsWith('\uFEFF')).toBe(true);

    const parsed = parseCollectionImportFile(exported.content, exported.filename);
    expect(parsed.format).toBe('csv');
    expect(parsed.comics).toHaveLength(2);
    expect(parsed.warnings).toHaveLength(0);

    const batman = parsed.comics[0];
    expect(batman.name).toBe('Batman: A Piada Mortal');
    expect(batman.type).toBe('Encadernado');
    expect(batman.publisher).toBe('DC');
    expect(batman.brazilPublisher).toBe('Panini');
    expect(batman.startYear).toBe('1988');
    expect(batman.isbn).toBe('9788542602920');
    expect(batman.isCompleted).toBe(true);
    expect(batman.ownedNumbers).toEqual([1, 2]);
    expect(batman.issueStates).toEqual({ 1: 'read', 2: 'owned', 3: 'wishlist' });
    expect(batman.synopsis).toBe('Um "dia ruim" transforma o destino de Gotham, e de todos.');

    const wolv = parsed.comics[1];
    expect(wolv.name).toBe('Wolverine');
    expect(wolv.ownedNumbers).toEqual([1, 4]);
    expect(wolv.isCompleted).toBe(false);
  });

  it('suporta CSV com delimitador ";", cabeçalhos EN e remove apóstrofo anti-formula injection', () => {
    const csv = [
      'Title;Type;Publisher;coverPrice;Sinopse',
      `"'=SUM(A1)";"Mangá";"JBC";"34,90";"'+Texto com fórmula"`,
      `"-Herói";Encadernado;DC;120.50;"@mencao"`
    ].join('\r\n');

    // Testa remoção explícita de apóstrofo inicial antes de = + - @
    const csvWithGuards = [
      'Title;Type;Publisher;coverPrice;Sinopse',
      `"'=Saga";"Mangá";"JBC";"34,90";"'+Detalhe"`,
      `"'-X-Force";Mensal;Marvel;"45,00";"'@autor"`
    ].join('\r\n');

    const parsed = parseCollectionImportFile(csvWithGuards, 'import.csv');
    expect(parsed.format).toBe('csv');
    expect(parsed.comics).toHaveLength(2);
    expect(parsed.comics[0].name).toBe('=Saga');
    expect(parsed.comics[0].coverPrice).toBe(34.9);
    expect(parsed.comics[0].synopsis).toBe('+Detalhe');
    expect(parsed.comics[1].name).toBe('-X-Force');
    expect(parsed.comics[1].coverPrice).toBe(45);
    expect(parsed.comics[1].synopsis).toBe('@autor');

    const parsedRaw = parseCollectionImportFile(csv, 'raw.csv');
    expect(parsedRaw.comics[1].coverPrice).toBe(120.5);
  });

  it('rejeita payloads > 5 MB, JSON inválido e mais de 2.000 séries', () => {
    const oversized = 'A'.repeat(MAX_IMPORT_BYTES + 10);
    expect(() => parseCollectionImportFile(oversized, 'grande.json')).toThrow(/5 MB/i);

    expect(() => parseCollectionImportFile('{invalido', 'bad.json')).toThrow(/JSON inválido/i);

    const tooMany = Array.from({ length: MAX_IMPORT_SERIES + 1 }, (_, i) => ({
      name: `HQ ${i}`
    }));
    expect(() => parseCollectionImportFile(JSON.stringify({ comics: tooMany }), 'muito.json')).toThrow(/2000/);

    expect(() => parseCollectionImportFile('ColunaA,ColunaB\n1,2', 'sem-nome.csv')).toThrow(/Nome/i);
  });

  it('computeSafeMergePlan é estritamente aditivo e protege capas manuais, preços e estado read', () => {
    const existing = [
      {
        id: 'existing_1',
        name: 'Batman: Ano Um',
        type: 'Encadernado',
        publisher: 'DC',
        brazilPublisher: '',
        mainHero: 'Batman',
        startYear: '',
        isbn: '',
        synopsis: '',
        coverPrice: 59.9,
        position: 7,
        startFrom: 1,
        ownedNumbers: [1, 2],
        issueStates: { 1: 'read', 2: 'owned' },
        issueCovers: { 1: 'https://cdn.example.com/capa-oficial-1.jpg' },
        manualCovers: { 1: true, 2: 'https://cdn.example.com/manual-2.jpg' },
        pendingCovers: { 3: { coverUrl: 'https://cdn.example.com/pending-3.jpg' } },
        rejectedCovers: { 4: ['https://bad.example.com/x.jpg'] },
        searchedIssues: { 1: true },
        issueTitles: { 1: 'Capítulo Um' },
        issuePrices: { 1: 59.9 }
      }
    ];

    const imported = [
      {
        // Deve casar por normalização (case, pontuação, acento)
        name: '  batman  ano um! ',
        type: 'Mensal',
        publisher: 'Panini',
        brazilPublisher: 'Panini',
        startYear: '1987',
        isbn: '9788542600001',
        synopsis: 'Origem definitiva do Cavaleiro das Trevas.',
        coverPrice: 999.99, // NÃO deve sobrescrever 59.9
        ownedNumbers: [1, 2, 3],
        issueStates: {
          1: 'owned', // NÃO deve rebaixar 'read' -> 'owned'
          2: 'wishlist', // NÃO deve rebaixar 'owned' -> 'wishlist'
          3: 'owned',
          4: 'wishlist'
        },
        issueCovers: {
          1: 'https://evil.example.com/overwrite-1.jpg', // NÃO deve sobrescrever capa existente
          2: 'https://evil.example.com/overwrite-2.jpg', // NÃO deve sobrescrever manualCover
          3: 'https://cdn.example.com/nova-capa-3.jpg' // Deve adicionar (slot vazio)
        }
      },
      {
        name: 'Vagabond',
        type: 'Mangá',
        publisher: 'Panini Mangás',
        ownedNumbers: [1],
        issueStates: { 1: 'owned' }
      },
      {
        // Mesmo título novo na mesma importação/pilha deve consolidar em 1 série
        name: 'vagabond',
        type: 'Mangá',
        publisher: 'Panini Mangás',
        ownedNumbers: [2],
        issueStates: { 2: 'owned' }
      }
    ];

    const plan = computeSafeMergePlan(existing, imported);
    expect(plan.mergedSeriesCount).toBe(1);
    expect(plan.newSeriesCount).toBe(1);
    expect(plan.totalIssuesAdded).toBe(4); // #3 owned + #4 wishlist em Batman + #1 e #2 em Vagabond

    const mergedBatman = plan.finalUpsertList.find((c) => c.id === 'existing_1');
    expect(mergedBatman).toBeDefined();
    expect(mergedBatman.position).toBe(7);
    expect(mergedBatman.coverPrice).toBe(59.9);
    expect(mergedBatman.issueStates).toEqual({
      1: 'read',
      2: 'owned',
      3: 'owned',
      4: 'wishlist'
    });
    expect(mergedBatman.ownedNumbers).toEqual([1, 2, 3]);
    expect(mergedBatman.issueCovers[1]).toBe('https://cdn.example.com/capa-oficial-1.jpg');
    expect(mergedBatman.issueCovers[2]).toBeUndefined();
    expect(mergedBatman.issueCovers[3]).toBe('https://cdn.example.com/nova-capa-3.jpg');
    expect(mergedBatman.manualCovers).toEqual({ 1: true, 2: 'https://cdn.example.com/manual-2.jpg' });
    expect(mergedBatman.pendingCovers).toEqual({ 3: { coverUrl: 'https://cdn.example.com/pending-3.jpg' } });
    expect(mergedBatman.rejectedCovers).toEqual({ 4: ['https://bad.example.com/x.jpg'] });
    expect(mergedBatman.searchedIssues).toEqual({ 1: true });
    expect(mergedBatman.issueTitles).toEqual({ 1: 'Capítulo Um' });
    expect(mergedBatman.issuePrices).toEqual({ 1: 59.9 });
    expect(mergedBatman.brazilPublisher).toBe('Panini');
    expect(mergedBatman.startYear).toBe('1987');
    expect(mergedBatman.isbn).toBe('9788542600001');
    expect(mergedBatman.synopsis).toBe('Origem definitiva do Cavaleiro das Trevas.');

    const vagabond = plan.finalUpsertList.find((c) => c.name === 'Vagabond');
    expect(vagabond).toBeDefined();
    expect(vagabond.id).toMatch(/^comic_\d+_0$/);
    expect(vagabond.position).toBe(8);
    expect(vagabond.ownedNumbers).toEqual([1, 2]);
  });

  it('preenche coverPrice quando existing.coverPrice é null ou undefined (mas preserva 0)', () => {
    const planNull = computeSafeMergePlan(
      [{ id: 'a', name: 'Teste Null', coverPrice: null, ownedNumbers: [] }],
      [{ name: 'Teste Null', coverPrice: 29.9, ownedNumbers: [] }]
    );
    expect(planNull.finalUpsertList[0].coverPrice).toBe(29.9);

    const planZero = computeSafeMergePlan(
      [{ id: 'b', name: 'Teste Zero', coverPrice: 0, ownedNumbers: [] }],
      [{ name: 'Teste Zero', coverPrice: 49.9, ownedNumbers: [] }]
    );
    expect(planZero.finalUpsertList[0].coverPrice).toBe(0);
  });
});
