/**
 * Serviço de Consulta e Parsing de ISBN-10, ISBN-13 e ISSN-977 (Revistas/Gibis de Banca BR)
 * - Valida checksums reais de ISBN-10 e ISBN-13
 * - Reconhece códigos ISSN-977 com add-on de 2 ou 5 dígitos (extraindo número da edição!)
 * - Executa consultas paralelas com AbortController (timeout 6s)
 * - Preserva subtítulos de Graphic Novels ("Batman: A Piada Mortal") evitando colisão com mensais
 * - Corrige extração de ano da Open Library ("May 15, 2022" -> "2022", nunca "1520")
 */

import { inferBrazilPublisher, inferComicType, inferMainHero, inferPublisher } from '../utils/comicTaxonomy.js';
import { getAuthHeaders } from '../firebase.js';

export function cleanISBN(raw) {
  return String(raw || '').replace(/[^0-9X]/gi, '').toUpperCase().trim();
}

export function isValidISBN10(code) {
  if (!/^\d{9}[\dX]$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const val = code[i] === 'X' ? 10 : parseInt(code[i], 10);
    sum += val * (10 - i);
  }
  return sum % 11 === 0;
}

export function isValidISBN13(code) {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(code[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  const check = (10 - (sum % 10)) % 10;
  return check === parseInt(code[12], 10);
}

/**
 * Analisa código digitado ou lido pelo scanner de código de barras.
 * Suporta: ISBN-10, ISBN-13 (978/979) e ISSN-977 (13 dígitos + add-on opcional de 2 ou 5 dígitos).
 */
export function parseBarcodeCode(raw) {
  const cleaned = cleanISBN(raw);
  if (!cleaned) {
    return { valid: false, codeType: 'empty', error: 'Digite ou escaneie um código ISBN/ISSN válido.' };
  }

  // Revistas e gibis mensais de banca no Brasil usam EAN-13 com prefixo 977 (+ add-on 2 ou 5 dígitos)
  if (cleaned.startsWith('977') && (cleaned.length === 13 || cleaned.length === 15 || cleaned.length === 18)) {
    const baseCode = cleaned.slice(0, 13);
    let issueFromAddon = null;
    if (cleaned.length === 15) {
      const addon = parseInt(cleaned.slice(13, 15), 10);
      if (!Number.isNaN(addon) && addon > 0) issueFromAddon = addon;
    } else if (cleaned.length === 18) {
      // Add-on de 5 dígitos em revistas costuma carregar o número da edição nos últimos 2 ou 3 dígitos
      const tail2 = parseInt(cleaned.slice(16, 18), 10);
      if (!Number.isNaN(tail2) && tail2 > 0) issueFromAddon = tail2;
    }
    return {
      valid: true,
      codeType: 'ISSN-977',
      baseCode,
      rawCode: cleaned,
      issueFromAddon,
      isPeriodic: true
    };
  }

  if (cleaned.length === 13 && (cleaned.startsWith('978') || cleaned.startsWith('979'))) {
    if (!isValidISBN13(cleaned)) {
      return { valid: false, codeType: 'ISBN-13', error: 'Dígito verificador do ISBN-13 inválido. Confira os números digitados.' };
    }
    return { valid: true, codeType: 'ISBN-13', baseCode: cleaned, rawCode: cleaned, issueFromAddon: null, isPeriodic: false };
  }

  if (cleaned.length === 10) {
    if (!isValidISBN10(cleaned)) {
      return { valid: false, codeType: 'ISBN-10', error: 'Dígito verificador do ISBN-10 inválido. Confira os números digitados.' };
    }
    return { valid: true, codeType: 'ISBN-10', baseCode: cleaned, rawCode: cleaned, issueFromAddon: null, isPeriodic: false };
  }

  if (cleaned.length === 13 && cleaned.startsWith('789')) {
    return {
      valid: false,
      codeType: 'EAN-789',
      error: 'Este código (789...) é um código comercial de banca/varejo, não um ISBN de livro/HQ. Cadastre pelo título da HQ.'
    };
  }

  return {
    valid: false,
    codeType: 'unknown',
    error: 'Código inválido. Use um ISBN-10, ISBN-13 (978/979) ou ISSN-977 de revista/gibi.'
  };
}

export function extractYear(raw) {
  const m = String(raw || '').match(/\b(19[3-9]\d|20[0-3]\d)\b/);
  return m ? m[0] : '';
}

/**
 * Extrai o número da edição preservando subtítulos de encadernados/graphic novels.
 * Ex.:
 *  - "Wolverine (2025) Vol. 16" -> { baseTitle: "Wolverine", issueNumber: 16 }
 *  - "Batman: A Piada Mortal"   -> { baseTitle: "Batman: A Piada Mortal", issueNumber: 1 }
 *  - "Naruto Gold 05"           -> { baseTitle: "Naruto Gold", issueNumber: 5 }
 *  - "Berserk - Tomo 3"         -> { baseTitle: "Berserk", issueNumber: 3 }
 */
export function extractIssueNumber(rawTitle = '') {
  const original = String(rawTitle || '').trim();
  if (!original) return { baseTitle: '', issueNumber: 1, hasExplicitIssue: false };

  // Remove ano entre parênteses como "(2025)" apenas para análise de número
  const withoutYears = original.replace(/\(\s*(?:19|20)\d{2}\s*\)/g, '').replace(/\s+/g, ' ').trim();

  const patterns = [
    /^(.*?)\s*[-–—:,]?\s*(?:#|n[º°o\.]?\s*|ed(?:i[çc][ãa]o|\.)?\s*|vol(?:ume|\.)?\s*|tomo\s+|livro\s+|parte\s+)0*(\d{1,4})(?:\b|$)/i,
    /^(.*?)\s+0*(\d{1,3})$/
  ];

  for (const regex of patterns) {
    const m = withoutYears.match(regex);
    if (m && m[1] && m[2]) {
      const candidateTitle = m[1].replace(/[-–—:,]+$/, '').trim();
      const candidateNum = parseInt(m[2], 10);
      if (candidateTitle.length >= 2 && !Number.isNaN(candidateNum) && candidateNum >= 1 && candidateNum <= 9999) {
        return { baseTitle: candidateTitle, issueNumber: candidateNum, hasExplicitIssue: true };
      }
    }
  }

  return { baseTitle: original, issueNumber: 1, hasExplicitIssue: false };
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    clearTimeout(tid);
    return null;
  }
}

/**
 * Busca completa e paralela de metadados por código de barras (ISBN-10, ISBN-13 ou ISSN-977).
 */
export async function searchComicByISBN(rawCode) {
  const parsed = parseBarcodeCode(rawCode);
  if (!parsed.valid) {
    return { found: false, codeType: parsed.codeType, error: parsed.error };
  }

  // Revistas periódicas brasileiras (ISSN-977): não existem em APIs de livros (CBL/Google Books/OpenLibrary)
  if (parsed.isPeriodic) {
    return {
      found: false,
      codeType: 'ISSN-977',
      isPeriodic: true,
      isbn: parsed.baseCode,
      issueNumber: parsed.issueFromAddon || 1,
      error: parsed.issueFromAddon
        ? `Código ISSN-977 de revista/gibi mensal detectado (possível edição #${String(parsed.issueFromAddon).padStart(2, '0')}). Bases de livros não indexam revistas de banca — informe o título para buscar a capa automaticamente!`
        : 'Código ISSN-977 de revista/gibi mensal detectado. Bases de livros (BrasilAPI/Google Books) não indexam gibis de banca — informe o título abaixo para buscar a capa.'
    };
  }

  const code = parsed.baseCode;
  const authHeaders = await getAuthHeaders().catch(() => ({}));

  // 1. Consulta em paralelo: /api/enrich-comic (usa GOOGLE_BOOKS_API_KEY + Mercado Livre + BrasilAPI + OpenLibrary)
  //    + fallback direto no cliente para BrasilAPI e OpenLibrary caso /api esteja indisponível.
  const [apiRes, brDirectRes, olDirectRes] = await Promise.allSettled([
    fetchJsonWithTimeout(`/api/enrich-comic?isbn=${encodeURIComponent(code)}`, { headers: authHeaders }, 6500),
    fetchJsonWithTimeout(`https://brasilapi.com.br/api/isbn/v1/${encodeURIComponent(code)}`, {}, 5000),
    fetchJsonWithTimeout(`https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(code)}&format=json&jscmd=data`, {}, 5000)
  ]);

  let title = '';
  let synopsis = '';
  let startYear = '';
  let rawBrazilPub = '';
  let coverUrl = '';
  let source = '';

  const apiData = apiRes.status === 'fulfilled' ? apiRes.value : null;
  if (apiData?.found && apiData.fields) {
    title = apiData.fields.title || '';
    synopsis = apiData.fields.synopsis || '';
    startYear = apiData.fields.startYear || '';
    rawBrazilPub = apiData.fields.brazilPublisher || '';
    coverUrl = apiData.fields.coverUrl || '';
    source = apiData.sources?.title || apiData.sources?.synopsis || 'Catálogo API';
  }

  const brData = brDirectRes.status === 'fulfilled' ? brDirectRes.value : null;
  if (brData) {
    if (!title) title = [brData.title, brData.subtitle].filter(Boolean).join(': ').trim();
    if (!synopsis && brData.synopsis) synopsis = String(brData.synopsis).trim();
    if (!startYear && brData.year) startYear = extractYear(brData.year);
    if (!rawBrazilPub && brData.publisher) rawBrazilPub = String(brData.publisher).trim();
    if (!coverUrl && brData.cover_url && String(brData.cover_url).startsWith('https://')) {
      coverUrl = brData.cover_url;
    }
    if (!source) source = 'BrasilAPI (CBL)';
  }

  const olRaw = olDirectRes.status === 'fulfilled' ? olDirectRes.value : null;
  const olBook = olRaw?.[`ISBN:${code}`];
  if (olBook) {
    if (!title) title = [olBook.title, olBook.subtitle].filter(Boolean).join(': ').trim();
    if (!synopsis && olBook.excerpts?.[0]?.text) synopsis = String(olBook.excerpts[0].text).trim();
    if (!startYear && olBook.publish_date) startYear = extractYear(olBook.publish_date);
    if (!rawBrazilPub && olBook.publishers?.[0]?.name) rawBrazilPub = olBook.publishers[0].name;
    if (!coverUrl) {
      const olCover = olBook.cover?.large || olBook.cover?.medium || '';
      if (olCover && olCover.startsWith('https://')) coverUrl = olCover;
    }
    if (!source) source = 'Open Library';
  }

  if (!title) {
    return {
      found: false,
      codeType: parsed.codeType,
      isbn: code,
      error: 'ISBN não encontrado nas bases BrasilAPI, Google Books e Open Library. Você pode cadastrar pelo título manualmente.'
    };
  }

  const { baseTitle, issueNumber } = extractIssueNumber(title);
  const brazilPublisher = inferBrazilPublisher(rawBrazilPub);
  const publisher = inferPublisher(brazilPublisher || rawBrazilPub, title, synopsis);
  const mainHero = inferMainHero(`${title} ${synopsis}`);
  const type = inferComicType(title, publisher);

  return {
    found: true,
    codeType: parsed.codeType,
    isbn: code,
    title: baseTitle || title,
    fullTitle: title,
    issueNumber,
    startYear,
    brazilPublisher,
    publisher,
    mainHero,
    synopsis: synopsis.slice(0, 4500),
    coverUrl: coverUrl && coverUrl.startsWith('https://') ? coverUrl : '',
    type,
    source: source || 'ISBN Lookup'
  };
}

/**
 * Busca rápida de metadados online pelo título (usada no cadastro rápido e Completar Faltantes).
 */
export async function fetchComicMetadataOnline(title, publisher = '', options = {}) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return { found: false, fields: {}, sources: {} };

  const authHeaders = await getAuthHeaders().catch(() => ({}));
  const params = new URLSearchParams({
    title: cleanTitle,
    publisher: publisher || '',
    isbn: options.isbn || '',
    startYear: options.startYear || '',
    brazilPub: options.brazilPublisher || '',
    mainHero: options.mainHero || '',
    synopsis: options.synopsis || ''
  });

  const data = await fetchJsonWithTimeout(`/api/enrich-comic?${params.toString()}`, { headers: authHeaders }, 7000);
  if (data?.found) {
    return data;
  }
  return { found: false, fields: {}, sources: {} };
}
