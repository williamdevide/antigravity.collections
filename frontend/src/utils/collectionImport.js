/**
 * Utilitários de Importação Segura e Mesclagem Aditiva de Coleção (v2.2.0)
 * - Parser JSON ({ comics: [...] } ou array direto) e CSV RFC-4180 (BOM UTF-8, ',' ou ';', PT-BR/EN)
 * - Mitigação anti-formula injection na leitura (remove apóstrofo inicial antes de = + - @ \t \r)
 * - Limites rígidos: 5 MB por arquivo e 2.000 séries por importação
 * - Mesclagem estritamente aditiva: nunca sobrescreve manualCovers, issueCovers existentes,
 *   coverPrice definido ou estado 'read' -> 'owned'.
 */

import {
  normalizeText,
  inferBrazilPublisher,
  inferComicType,
  inferMainHero,
  inferPublisher
} from './comicTaxonomy.js';

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_SERIES = 2000;
const MAX_ISSUE_NUMBER = 10000;
const MAX_RANGE_SPAN = 500;
const MAX_PRICE_VALUE = 100000;

const STATE_PRIORITY = {
  none: 0,
  wishlist: 1,
  owned: 2,
  read: 3
};

export function normalizeSeriesKey(name = '') {
  return normalizeText(name)
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getUtf8ByteLength(text) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return String(text || '').length;
}

function isSafeCoverUrl(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v) return false;
  return (
    v.startsWith('https://') ||
    v.startsWith('/api/image-proxy?') ||
    /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(v)
  );
}

function stripFormulaGuard(raw) {
  const cleaned = String(raw ?? '').replace(/\0/g, '').trim();
  if (/^'[=+\-@\t\r]/.test(cleaned)) {
    return cleaned.slice(1).trim();
  }
  return cleaned;
}

function truncateStr(val, maxLen) {
  return stripFormulaGuard(val).slice(0, maxLen);
}

function parsePriceValue(raw) {
  if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean') return null;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw < 0 || raw > MAX_PRICE_VALUE) return null;
    return Math.round(raw * 100) / 100;
  }
  let text = stripFormulaGuard(raw).replace(/R\$/gi, '').replace(/\s+/g, '').trim();
  if (!text) return null;
  // Formato PT-BR: "1.234,56" ou "34,90"
  if (text.includes(',') && text.includes('.')) {
    if (text.lastIndexOf(',') > text.lastIndexOf('.')) {
      text = text.replace(/\./g, '').replace(',', '.');
    } else {
      text = text.replace(/,/g, '');
    }
  } else if (text.includes(',')) {
    text = text.replace(',', '.');
  }
  const num = Number(text);
  if (!Number.isFinite(num) || num < 0 || num > MAX_PRICE_VALUE) return null;
  return Math.round(num * 100) / 100;
}

function parseBooleanValue(raw) {
  if (typeof raw === 'boolean') return raw;
  const norm = normalizeText(stripFormulaGuard(raw));
  return ['sim', 'true', '1', 'yes', 's', 'encerrada', 'completa'].includes(norm);
}

function parsePositiveInt(raw, fallback = 1) {
  const num = parseInt(stripFormulaGuard(raw), 10);
  if (Number.isNaN(num) || num < 1 || num > MAX_ISSUE_NUMBER) return fallback;
  return num;
}

function parseIssueList(raw) {
  if (Array.isArray(raw)) {
    const out = new Set();
    for (const item of raw) {
      const n = parseInt(item, 10);
      if (Number.isInteger(n) && n >= 1 && n <= MAX_ISSUE_NUMBER) out.add(n);
    }
    return Array.from(out).sort((a, b) => a - b);
  }

  const text = stripFormulaGuard(raw);
  if (!text) return [];

  const out = new Set();
  const tokens = text.split(/[;,\s]+/).map(t => t.trim()).filter(Boolean).slice(0, 5000);
  for (const token of tokens) {
    if (out.size >= MAX_ISSUE_NUMBER) break;
    const rangeMatch = token.match(/^(\d{1,5})\s*[-–]\s*(\d{1,5})$/);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (start >= 1 && end >= start && end <= MAX_ISSUE_NUMBER && (end - start) <= MAX_RANGE_SPAN) {
        for (let i = start; i <= end && out.size < MAX_ISSUE_NUMBER; i++) out.add(i);
      }
      continue;
    }
    const cleanNum = token.replace(/^#/, '');
    if (/^\d{1,5}$/.test(cleanNum)) {
      const n = parseInt(cleanNum, 10);
      if (n >= 1 && n <= MAX_ISSUE_NUMBER) out.add(n);
    }
  }
  return Array.from(out).sort((a, b) => a - b);
}

function sanitizeIssuePricesMap(rawPrices) {
  const out = {};
  if (!rawPrices || typeof rawPrices !== 'object' || Array.isArray(rawPrices)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(rawPrices)) {
    if (count >= 5000) break;
    if (!/^\d{1,5}$/.test(String(k))) continue;
    const num = parseInt(k, 10);
    if (num < 1 || num > MAX_ISSUE_NUMBER) continue;
    const price = parsePriceValue(v);
    if (price !== null) {
      out[String(num)] = price;
      count += 1;
    }
  }
  return out;
}

function sanitizeIssueCoversMap(rawCovers) {
  const out = {};
  if (!rawCovers || typeof rawCovers !== 'object' || Array.isArray(rawCovers)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(rawCovers)) {
    if (count >= 5000) break;
    if (!/^\d{1,5}$/.test(String(k))) continue;
    const num = parseInt(k, 10);
    if (num < 1 || num > MAX_ISSUE_NUMBER) continue;
    if (typeof v === 'string' && v.length <= 120_000 && isSafeCoverUrl(v)) {
      out[String(num)] = v.trim();
      count += 1;
    }
  }
  return out;
}

function sanitizeIssueStatesMap(rawStates) {
  const out = {};
  if (!rawStates || typeof rawStates !== 'object' || Array.isArray(rawStates)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(rawStates)) {
    if (count >= 5000) break;
    const num = parseInt(k, 10);
    if (!Number.isInteger(num) || num < 1 || num > MAX_ISSUE_NUMBER) continue;
    const state = String(v || '').toLowerCase().trim();
    if (state === 'read' || state === 'owned' || state === 'wishlist') {
      out[String(num)] = state;
      count += 1;
    }
  }
  return out;
}

function detectCsvDelimiter(text) {
  let commaCount = 0;
  let semiCount = 0;
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes) {
      if (ch === '\r' || ch === '\n') break;
      if (ch === ',') commaCount += 1;
      else if (ch === ';') semiCount += 1;
    }
  }
  return semiCount > commaCount ? ';' : ',';
}

/**
 * Parser CSV RFC-4180 completo (aspas dobradas "", quebras de linha em campos citados, ',' ou ';').
 */
function parseCsvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter(r => r.some(cell => String(cell ?? '').trim().length > 0));
}

const HEADER_ALIASES = {
  nome: 'name',
  title: 'name',
  titulo: 'name',
  serie: 'name',
  tipo: 'type',
  type: 'type',
  formato: 'type',
  editora: 'publisher',
  publisher: 'publisher',
  selo: 'publisher',
  'editora br': 'brazilPublisher',
  'editora brasil': 'brazilPublisher',
  brazilpublisher: 'brazilPublisher',
  'brazil publisher': 'brazilPublisher',
  'heroi principal': 'mainHero',
  heroi: 'mainHero',
  mainhero: 'mainHero',
  'main hero': 'mainHero',
  personagem: 'mainHero',
  'ano inicial': 'startYear',
  ano: 'startYear',
  startyear: 'startYear',
  'start year': 'startYear',
  year: 'startYear',
  isbn: 'isbn',
  issn: 'isbn',
  codigo: 'isbn',
  inicio: 'startFrom',
  startfrom: 'startFrom',
  'start from': 'startFrom',
  'edicoes tenho': 'ownedList',
  tenho: 'ownedList',
  owned: 'ownedList',
  ownednumbers: 'ownedList',
  'owned numbers': 'ownedList',
  'edicoes lidas': 'readList',
  lidas: 'readList',
  read: 'readList',
  readnumbers: 'readList',
  'edicoes desejo': 'wishList',
  desejo: 'wishList',
  wishlist: 'wishList',
  quero: 'wishList',
  encerrada: 'isCompleted',
  concluida: 'isCompleted',
  completa: 'isCompleted',
  iscompleted: 'isCompleted',
  completed: 'isCompleted',
  preco: 'coverPrice',
  'preco de capa': 'coverPrice',
  coverprice: 'coverPrice',
  'cover price': 'coverPrice',
  price: 'coverPrice',
  valor: 'coverPrice',
  sinopse: 'synopsis',
  synopsis: 'synopsis',
  descricao: 'synopsis',
  description: 'synopsis'
};

function mapHeaderToField(rawHeader) {
  const key = normalizeSeriesKey(stripFormulaGuard(rawHeader));
  return Object.hasOwn(HEADER_ALIASES, key) ? HEADER_ALIASES[key] : null;
}

function normalizeImportedComic(raw, fallbackIndex, warnings) {
  if (!raw || typeof raw !== 'object') {
    warnings.push(`Linha/item #${fallbackIndex + 1} ignorado (formato inválido).`);
    return null;
  }

  const name = truncateStr(raw.name || raw.title || '', 200);
  if (!name) {
    warnings.push(`Linha/item #${fallbackIndex + 1} ignorado (sem nome/título).`);
    return null;
  }

  const synopsis = truncateStr(raw.synopsis || raw.description || '', 5000);
  const rawBrazilPub = truncateStr(raw.brazilPublisher || '', 100);
  const brazilPublisher = rawBrazilPub ? truncateStr(inferBrazilPublisher(rawBrazilPub), 100) : '';
  const rawPub = truncateStr(raw.publisher || '', 100);
  const publisher = rawPub || inferPublisher(brazilPublisher, name, synopsis);
  const rawType = truncateStr(raw.type || '', 100);
  const type = rawType || inferComicType(name, publisher);
  const rawHero = truncateStr(raw.mainHero || '', 100);
  const mainHero = rawHero || inferMainHero(`${name} ${synopsis}`);
  const startYear = truncateStr(raw.startYear || '', 10);
  const isbn = truncateStr(raw.isbn || '', 30);
  const startFrom = parsePositiveInt(raw.startFrom, 1);
  const coverPrice = parsePriceValue(raw.coverPrice);
  const isCompleted = parseBooleanValue(raw.isCompleted);
  const rawCompletedUntil = parseInt(stripFormulaGuard(raw.completedUntil), 10);
  const completedUntil = (Number.isInteger(rawCompletedUntil) && rawCompletedUntil >= 1 && rawCompletedUntil <= MAX_ISSUE_NUMBER)
    ? rawCompletedUntil
    : null;

  const issueStates = sanitizeIssueStatesMap(raw.issueStates);
  const ownedSet = new Set(parseIssueList(raw.ownedNumbers));

  for (const [k, s] of Object.entries(issueStates)) {
    if (s === 'owned' || s === 'read') {
      ownedSet.add(parseInt(k, 10));
    }
  }
  for (const n of ownedSet) {
    if (!issueStates[String(n)]) {
      issueStates[String(n)] = 'owned';
    }
  }

  return {
    name,
    type,
    publisher,
    brazilPublisher,
    mainHero,
    startYear,
    isbn,
    startFrom,
    isCompleted,
    completedUntil,
    synopsis,
    coverPrice,
    ownedNumbers: Array.from(ownedSet).sort((a, b) => a - b),
    issueStates,
    issueCovers: sanitizeIssueCoversMap(raw.issueCovers),
    issuePrices: sanitizeIssuePricesMap(raw.issuePrices)
  };
}

/**
 * Faz o parse e sanitização de arquivos JSON ou CSV de importação.
 */
export function parseCollectionImportFile(rawText, filename = '') {
  if (typeof rawText !== 'string') {
    throw new Error('Conteúdo de arquivo inválido.');
  }

  const byteSize = getUtf8ByteLength(rawText);
  if (byteSize > MAX_IMPORT_BYTES) {
    throw new Error('O arquivo excede o limite máximo permitido de 5 MB.');
  }

  const withoutBom = rawText.replace(/^\uFEFF/, '');
  const trimmed = withoutBom.trim();
  if (!trimmed) {
    throw new Error('O arquivo selecionado está vazio.');
  }

  const warnings = [];
  const lowerName = String(filename || '').toLowerCase();
  const isJson = lowerName.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[');

  if (isJson) {
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('JSON inválido. Verifique se o arquivo não está corrompido.');
    }

    let rawList = null;
    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.comics)) {
      rawList = parsed.comics;
    } else {
      throw new Error('Formato JSON não reconhecido. Use um backup do HQ Collections ({ comics: [...] }) ou uma lista de séries.');
    }

    if (rawList.length > MAX_IMPORT_SERIES) {
      throw new Error(`Limite excedido: o arquivo contém ${rawList.length} séries (máximo permitido: ${MAX_IMPORT_SERIES}).`);
    }

    const comics = [];
    rawList.forEach((item, idx) => {
      const normalized = normalizeImportedComic(item, idx, warnings);
      if (normalized) comics.push(normalized);
    });

    return { format: 'json', comics, warnings };
  }

  // Modo CSV (RFC-4180)
  const delimiter = detectCsvDelimiter(withoutBom);
  const rows = parseCsvRows(withoutBom, delimiter);
  if (rows.length === 0) {
    throw new Error('Nenhuma linha válida encontrada no CSV.');
  }

  const headers = rows[0].map(mapHeaderToField);
  if (!headers.includes('name')) {
    throw new Error('Cabeçalho CSV inválido: coluna "Nome" ou "Title" não encontrada.');
  }

  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_IMPORT_SERIES) {
    throw new Error(`Limite excedido: o CSV contém ${dataRows.length} séries (máximo permitido: ${MAX_IMPORT_SERIES}).`);
  }

  const comics = [];
  dataRows.forEach((cells, idx) => {
    const record = {};
    headers.forEach((field, colIdx) => {
      if (!field) return;
      record[field] = cells[colIdx] ?? '';
    });

    const ownedNums = parseIssueList(record.ownedList);
    const readNums = parseIssueList(record.readList);
    const wishNums = parseIssueList(record.wishList);

    const issueStates = {};
    for (const n of wishNums) issueStates[String(n)] = 'wishlist';
    for (const n of ownedNums) issueStates[String(n)] = 'owned';
    for (const n of readNums) issueStates[String(n)] = 'read';

    const mergedOwned = Array.from(new Set([...ownedNums, ...readNums])).sort((a, b) => a - b);

    const normalized = normalizeImportedComic(
      {
        name: record.name,
        type: record.type,
        publisher: record.publisher,
        brazilPublisher: record.brazilPublisher,
        mainHero: record.mainHero,
        startYear: record.startYear,
        isbn: record.isbn,
        startFrom: record.startFrom,
        isCompleted: record.isCompleted,
        coverPrice: record.coverPrice,
        synopsis: record.synopsis,
        ownedNumbers: mergedOwned,
        issueStates
      },
      idx,
      warnings
    );

    if (normalized) comics.push(normalized);
  });

  return { format: 'csv', comics, warnings };
}

function mergeIntoTargetSeries(target, incoming) {
  const nextStates = { ...(target.issueStates || {}) };
  const ownedSet = new Set(parseIssueList(target.ownedNumbers));
  for (const [k, s] of Object.entries(nextStates)) {
    if (s === 'owned' || s === 'read') {
      const n = parseInt(k, 10);
      if (Number.isInteger(n) && n >= 1 && n <= MAX_ISSUE_NUMBER) ownedSet.add(n);
    }
  }

  let addedIssues = 0;

  const incomingStates = sanitizeIssueStatesMap(incoming.issueStates);
  const incomingOwned = parseIssueList(incoming.ownedNumbers);
  for (const n of incomingOwned) {
    if (!incomingStates[String(n)]) incomingStates[String(n)] = 'owned';
  }

  for (const [numKey, incomingState] of Object.entries(incomingStates)) {
    const num = parseInt(numKey, 10);
    const currentState = nextStates[numKey] || (ownedSet.has(num) ? 'owned' : 'none');
    const currentPrio = STATE_PRIORITY[currentState] || 0;
    const incomingPrio = STATE_PRIORITY[incomingState] || 0;

    if (currentPrio === 0 && incomingPrio > 0) {
      addedIssues += 1;
    }

    if (incomingPrio > currentPrio) {
      nextStates[numKey] = incomingState;
    }

    if (incomingState === 'owned' || incomingState === 'read') {
      ownedSet.add(num);
    }
  }

  // Preenche apenas campos vazios (nunca sobrescreve dados existentes)
  const filledFields = [];
  const next = { ...target };

  const fillIfEmpty = (field, value, fallbackValue = '') => {
    const currentVal = String(next[field] ?? fallbackValue ?? '').trim();
    const candidate = String(value ?? '').trim();
    if (!currentVal && candidate) {
      next[field] = candidate;
      filledFields.push(field);
    }
  };

  const hasSynopsis = Boolean(String(next.synopsis || next.description || '').trim());
  if (!hasSynopsis && String(incoming.synopsis || '').trim()) {
    next.synopsis = truncateStr(incoming.synopsis, 5000);
    filledFields.push('synopsis');
  }
  fillIfEmpty('isbn', truncateStr(incoming.isbn || '', 30));
  fillIfEmpty('startYear', truncateStr(incoming.startYear || '', 10));
  fillIfEmpty('brazilPublisher', truncateStr(incoming.brazilPublisher || '', 100));
  fillIfEmpty('mainHero', truncateStr(incoming.mainHero || '', 100));

  const incomingPrice = parsePriceValue(incoming.coverPrice);
  if ((next.coverPrice === null || next.coverPrice === undefined) && incomingPrice !== null) {
    next.coverPrice = incomingPrice;
    filledFields.push('coverPrice');
  }

  // Capas: adiciona apenas onde não há capa nem manualCover existente
  const existingManualCovers = { ...(target.manualCovers || {}) };
  const nextCovers = { ...(target.issueCovers || {}) };
  let addedCovers = 0;
  const incomingCovers = sanitizeIssueCoversMap(incoming.issueCovers);
  for (const [k, url] of Object.entries(incomingCovers)) {
    if (!nextCovers[k] && !existingManualCovers[k]) {
      nextCovers[k] = url;
      addedCovers += 1;
    }
  }

  // Preserva integralmente id, position, manualCovers, pendingCovers, rejectedCovers, searchedIssues, issueTitles, issuePrices
  next.ownedNumbers = Array.from(ownedSet).sort((a, b) => a - b);
  next.issueStates = nextStates;
  next.issueCovers = nextCovers;
  next.manualCovers = existingManualCovers;
  next.pendingCovers = { ...(target.pendingCovers || {}) };
  next.rejectedCovers = { ...(target.rejectedCovers || {}) };
  next.searchedIssues = { ...(target.searchedIssues || {}) };
  next.issueTitles = { ...(target.issueTitles || {}) };
  next.issuePrices = { ...(target.issuePrices || {}) };
  next.updatedAt = new Date().toISOString();

  return { merged: next, addedIssues, filledFields, addedCovers };
}

/**
 * Gera um plano de mesclagem estritamente aditivo para importação em lote.
 */
export function computeSafeMergePlan(existingComics = [], importedComics = []) {
  const warnings = [];
  const existingList = Array.isArray(existingComics) ? existingComics : [];
  const importedList = Array.isArray(importedComics) ? importedComics : [];

  const existingByKey = new Map();
  let maxPosition = -1;
  for (const comic of existingList) {
    if (!comic || !comic.name) continue;
    const key = normalizeSeriesKey(comic.name);
    if (key && !existingByKey.has(key)) {
      existingByKey.set(key, comic);
    }
    if (typeof comic.position === 'number' && comic.position > maxPosition) {
      maxPosition = comic.position;
    }
  }

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const resultMap = new Map();
  const previewMap = new Map();

  let newSeriesCount = 0;
  let mergedSeriesCount = 0;
  let totalIssuesAdded = 0;
  let nextPosition = maxPosition + 1;

  importedList.forEach((rawItem, idx) => {
    const clean = normalizeImportedComic(rawItem, idx, warnings);
    if (!clean) return;
    const key = normalizeSeriesKey(clean.name);
    if (!key) {
      warnings.push(`Série "${clean.name}" ignorada (nome inválido após normalização).`);
      return;
    }

    if (resultMap.has(key)) {
      const prev = resultMap.get(key);
      const { merged, addedIssues, filledFields, addedCovers } = mergeIntoTargetSeries(prev, clean);
      resultMap.set(key, merged);
      totalIssuesAdded += addedIssues;

      const preview = previewMap.get(key);
      if (preview) {
        preview.addedIssues += addedIssues;
        preview.addedCovers += addedCovers;
        preview.filledFields = Array.from(new Set([...preview.filledFields, ...filledFields]));
      }
      return;
    }

    if (existingByKey.has(key)) {
      const base = existingByKey.get(key);
      const { merged, addedIssues, filledFields, addedCovers } = mergeIntoTargetSeries(base, clean);
      resultMap.set(key, merged);
      mergedSeriesCount += 1;
      totalIssuesAdded += addedIssues;
      previewMap.set(key, {
        id: merged.id,
        name: merged.name,
        publisher: merged.publisher,
        type: merged.type,
        action: 'merged',
        addedIssues,
        filledFields,
        addedCovers
      });
      return;
    }

    const newId = `comic_${now}_${newSeriesCount}`;
    const issueCount = new Set([
      ...clean.ownedNumbers,
      ...Object.keys(clean.issueStates).map(n => parseInt(n, 10)).filter(n => !Number.isNaN(n))
    ]).size;

    const isCompleted = Boolean(clean.isCompleted);
    const normalizedType = String(clean.type || '').toLowerCase();
    const isOneShotType = normalizedType === 'one-shot' || normalizedType === 'one shot';
    const resolvedCompletedUntil = isCompleted
      ? (clean.completedUntil || (isOneShotType ? 1 : (clean.ownedNumbers.length > 0 ? Math.max(...clean.ownedNumbers) : 1)))
      : null;

    const newComic = {
      id: newId,
      name: clean.name,
      type: clean.type || 'Mensal',
      publisher: clean.publisher || 'Outras',
      startFrom: clean.startFrom || 1,
      showHiddenChunks: false,
      ownedNumbers: clean.ownedNumbers,
      issueStates: clean.issueStates,
      issueCovers: clean.issueCovers,
      pendingCovers: {},
      rejectedCovers: {},
      searchedIssues: {},
      issueTitles: {},
      manualCovers: {},
      position: nextPosition,
      isCompleted,
      completedUntil: resolvedCompletedUntil,
      highestOpenedChunk: 10,
      expandedChunks: [],
      startYear: clean.startYear || '',
      brazilPublisher: clean.brazilPublisher || '',
      mainHero: clean.mainHero || '',
      synopsis: clean.synopsis || '',
      isbn: clean.isbn || '',
      coverPrice: clean.coverPrice ?? null,
      issuePrices: clean.issuePrices || {},
      preferredSeries: null,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    nextPosition += 1;
    newSeriesCount += 1;
    totalIssuesAdded += issueCount;
    resultMap.set(key, newComic);
    previewMap.set(key, {
      id: newId,
      name: newComic.name,
      publisher: newComic.publisher,
      type: newComic.type,
      action: 'new',
      addedIssues: issueCount,
      filledFields: [],
      addedCovers: Object.keys(newComic.issueCovers).length
    });
  });

  return {
    newSeriesCount,
    mergedSeriesCount,
    totalIssuesAdded,
    finalUpsertList: Array.from(resultMap.values()),
    previewItems: Array.from(previewMap.values()),
    warnings
  };
}
