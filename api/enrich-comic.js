/**
 * Vercel Serverless Function: /api/enrich-comic
 * Motor comercial v2.0.0 de metadados e busca por ISBN-13 / ISBN-10 / ISSN-977 para HQs e Mangás BR:
 * 1. BrasilAPI ISBN (agora preservando cover_url + timeout 5s)
 * 2. Google Books API (com suporte a GOOGLE_BOOKS_API_KEY)
 * 3. Mercado Livre Catalog API (MLB1196 — quando MERCADOLIVRE_ACCESS_TOKEN estiver definido)
 * 4. Open Library (regex de ano corrigida — evita "May 15, 2022" -> "1520")
 * 5. Universo HQ WordPress REST API (sem usar data da resenha como ano da HQ)
 * 6. Wikipédia PT-BR estrita (validação de título e tema)
 */

import { applyCorsHeaders, guardApiRequest, sanitizeQueryText } from './_lib/security.js';
import { queryPaniniProducts } from './_lib/paniniGraphql.js';

const ENRICH_CACHE = new Map();
const ENRICH_TTL = 10 * 60 * 1000;

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&#039;/g, "'")
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeStr(s = '') {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function extractYear(raw) {
  const m = String(raw || '').match(/\b(19[3-9]\d|20[0-3]\d)\b/);
  return m ? m[0] : '';
}

function getTitleSignificantWords(title = '') {
  const stopWords = new Set(['the', 'hq', 'revista', 'livro', 'edicao', 'especial', 'volume', 'quadrinhos', 'graphic', 'novel', 'unico', 'de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'e', 'em', 'para', 'com', 'star', 'wars']);
  return normalizeStr(title)
    .split(/[^a-z0-9]+/)
    .filter(w => w.length >= 3 && !stopWords.has(w));
}

function sanitizeAuthors(rawAuthors) {
  if (!Array.isArray(rawAuthors)) return [];
  const seen = new Set();
  const out = [];
  for (const item of rawAuthors) {
    const raw = typeof item === 'string' ? item : (item && typeof item.name === 'string' ? item.name : '');
    const clean = String(raw).replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!clean) continue;
    const key = normalizeStr(clean);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
    if (out.length >= 10) break;
  }
  return out;
}

function parsePageCount(raw) {
  const n = parseInt(raw, 10);
  return (!Number.isNaN(n) && n > 0 && n <= 10000) ? n : null;
}

function formatPrimaryAuthor(authors) {
  if (!Array.isArray(authors) || authors.length === 0) return '';
  const genericRe = /^(varios(\s+autores)?|diversos(\s+autores)?|desconhecido|autor\s+desconhecido|anonimo|sem\s+autor|n\/a|equipe|editorial|editora|redacao|staff)$/i;
  const roleOnlyRe = /\b(tradutor(?:a)?|traducao|revisao|revisor(?:a)?|diagramacao|capa|prefacio|posfacio|org\.?|organizador(?:a)?)\b/i;
  const lowercaseParticles = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'van', 'von']);

  const toProperCase = (str) => {
    const letters = str.replace(/[^a-zA-ZÀ-ÿ]/g, '');
    if (!letters || letters !== letters.toUpperCase()) return str;
    return str
      .toLowerCase()
      .split(/(\s+)/)
      .map((part, idx) => {
        if (/^\s+$/.test(part)) return part;
        if (idx > 0 && lowercaseParticles.has(part)) return part;
        if (/^([a-z]\.)+$/.test(part)) return part.toUpperCase();
        return part.charAt(0).toUpperCase() + part.slice(1);
      })
      .join('');
  };

  for (const raw of authors) {
    if (typeof raw !== 'string') continue;
    let cleaned = raw
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/\b(autor(?:a)?|roteiro|roteirista|texto|desenhos?|arte|ilustrador(?:a)?|ilustracoes|colorista|arte-final|tradutor(?:a)?|traducao|org\.?|organizador(?:a)?)\s*[:\-]\s*/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) continue;
    const norm = normalizeStr(cleaned);
    if (genericRe.test(norm)) continue;
    if (roleOnlyRe.test(norm) && authors.length > 1) continue;

    // Converte "SOBRENOME, NOME" -> "Nome Sobrenome"
    const commaParts = cleaned.split(',').map(p => p.trim()).filter(Boolean);
    if (commaParts.length === 2 && !roleOnlyRe.test(normalizeStr(commaParts[1]))) {
      cleaned = `${commaParts[1]} ${commaParts[0]}`;
    }

    cleaned = toProperCase(cleaned).replace(/\s+/g, ' ').trim();
    if (cleaned.length >= 2 && !genericRe.test(normalizeStr(cleaned))) {
      return cleaned.slice(0, 80);
    }
  }
  return '';
}

function textMatchesTitle(text = '', title = '') {
  const normText = normalizeStr(text);
  const normTitle = normalizeStr(title);
  if (!normTitle) return false;
  if (normText.includes(normTitle)) return true;
  const words = getTitleSignificantWords(title);
  if (words.length === 0) return false;
  const matched = words.filter(w => normText.includes(w));
  if (words.length === 1) return matched.length === 1;
  return matched.length >= Math.min(2, words.length);
}

function inferHeroFromText(text = '') {
  const t = normalizeStr(text);
  const heroes = [
    { name: 'Homem-Aranha', match: ['homem-aranha', 'homem aranha', 'spider-man', 'peter parker', 'miles morales'] },
    { name: 'Batman', match: ['batman', 'cavaleiro das trevas', 'bruce wayne', 'gotham'] },
    { name: 'Superman', match: ['superman', 'super-homem', 'clark kent', 'homem de aco'] },
    { name: 'X-Men', match: ['x-men', 'x men', 'mutantes', 'wolverine', 'ciclope', 'magneto', 'xavier'] },
    { name: 'Vingadores', match: ['vingadores', 'avengers', 'capitao america', 'homem de ferro', 'iron man', 'thor', 'hulk'] },
    { name: 'Demolidor', match: ['demolidor', 'daredevil', 'matt murdock'] },
    { name: 'Mulher-Maravilha', match: ['mulher-maravilha', 'mulher maravilha', 'wonder woman'] },
    { name: 'Flash', match: ['flash', 'barry allen', 'wally west'] },
    { name: 'Lanterna Verde', match: ['lanterna verde', 'green lantern', 'hal jordan'] },
    { name: 'Liga da Justiça', match: ['liga da justica', 'justice league'] },
    { name: 'Deadpool', match: ['deadpool', 'wade wilson'] },
    { name: 'Quarteto Fantástico', match: ['quarteto fantastico', 'fantastic four'] },
    { name: 'Sandman', match: ['sandman', 'morfeu', 'neil gaiman'] },
    { name: 'Constantine', match: ['constantine', 'hellblazer', 'brigada dos encapotados', 'trenchcoat brigade'] },
    { name: 'Darth Vader', match: ['darth vader', 'princesinha de vader'] },
    { name: 'Spawn', match: ['spawn', 'al simmons'] },
    { name: 'Coringa', match: ['coringa', 'joker'] },
    { name: 'Turma da Mônica', match: ['turma da monica', 'monica', 'cebolinha', 'cascao', 'magali'] },
    { name: 'Tex', match: ['tex willer', 'zagor', 'dylan dog'] },
    { name: 'Naruto', match: ['naruto', 'boruto', 'sasuke'] },
    { name: 'One Piece', match: ['one piece', 'luffy', 'zoro'] },
    { name: 'Dragon Ball', match: ['dragon ball', 'goku', 'vegeta'] },
    { name: 'Berserk', match: ['berserk', 'guts', 'griffith'] },
    { name: 'Terra-Média', match: ['terra-media', 'terra media', 'middle-earth', 'hobbit', 'senhor dos aneis', 'lord of the rings', 'silmarillion', 'tolkien', 'bilbo', 'frodo', 'gandalf'] },
    { name: 'Will Eisner', match: ['will eisner', 'the spirit', 'um contrato com deus', 'contract with god', 'nova york: a vida na grande cidade', 'new york: the big city'] },
    { name: 'Sin City', match: ['sin city'] },
    { name: 'Watchmen', match: ['watchmen', 'rorschach', 'dr. manhattan', 'dr manhattan'] },
    { name: 'V de Vingança', match: ['v de vinganca', 'v for vendetta'] },
    { name: 'Maus', match: ['maus', 'art spiegelman'] },
    { name: 'Persépolis', match: ['persepolis', 'marjane satrapi'] },
    { name: 'Asterix', match: ['asterix', 'obelix'] },
    { name: 'Tintim', match: ['tintim', 'tintin', 'milu'] },
    { name: 'Mafalda', match: ['mafalda', 'quino'] },
    { name: 'Calvin e Haroldo', match: ['calvin e haroldo', 'calvin and hobbes', 'bill watterson'] },
    { name: 'Conan', match: ['conan', 'cimmeria', 'cimerio'] },
    { name: 'The Walking Dead', match: ['the walking dead', 'mortos-vivos', 'rick grimes'] },
    { name: 'Invencível', match: ['invencivel', 'invincible', 'mark grayson'] },
    { name: 'Juiz Dredd', match: ['juiz dredd', 'judge dredd'] },
    { name: 'Scott Pilgrim', match: ['scott pilgrim'] },
    { name: 'Peanuts', match: ['peanuts', 'snoopy', 'charlie brown'] },
    { name: 'Cavaleiros do Zodíaco', match: ['cavaleiros do zodiaco', 'saint seiya', 'seiya'] },
    { name: 'Fullmetal Alchemist', match: ['fullmetal alchemist', 'edward elric', 'alphonse elric'] },
    { name: 'Death Note', match: ['death note', 'light yagami', 'ryuk'] },
    { name: 'Vagabond', match: ['vagabond', 'miyamoto musashi'] },
    { name: 'Junji Ito', match: ['junji ito', 'uzumaki', 'tomie', 'gyo'] }
  ];
  for (const h of heroes) {
    if (h.match.some(m => {
      if (m.length <= 4) {
        const escaped = m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`).test(t);
      }
      return t.includes(m);
    })) return h.name;
  }
  return '';
}

function inferBrazilPublisherFromText(text = '') {
  const known = [
    { regex: /\bpanini\s+mang[áa]s?\b/i, name: 'Panini Mangás' },
    { regex: /\bpanini(?:\s+comics|\s+brasil)?\b/i, name: 'Panini' },
    { regex: /\b(?:editora\s+)?jbc\b/i, name: 'JBC' },
    { regex: /\bnewpop\b/i, name: 'NewPOP' },
    { regex: /\bpipoca\s*(?:&|e)\s*nanquim\b/i, name: 'Pipoca & Nanquim' },
    { regex: /\bcomix\s*zone\b/i, name: 'Comix Zone' },
    { regex: /\bdarkside\b/i, name: 'DarkSide' },
    { regex: /\bdevir\b/i, name: 'Devir' },
    { regex: /\bconrad\b/i, name: 'Conrad' },
    { regex: /\bmythos(?:\s+editora)?\b/i, name: 'Mythos' },
    { regex: /\b(?:editora\s+)?abril(?:\s+jovem)?\b/i, name: 'Abril' },
    { regex: /\bbrainstore(?:\s+editora)?\b/i, name: 'Brainstore Editora' },
    { regex: /\bebal\b/i, name: 'Ebal' },
    { regex: /\baleph\b/i, name: 'Aleph' },
    { regex: /\bsalvat\b/i, name: 'Salvat' },
    { regex: /\beaglemoss\b/i, name: 'Eaglemoss' },
    { regex: /\bharper\s*collins(?:\s+brasil)?\b/i, name: 'HarperCollins' },
    { regex: /\bquadrinhos\s+na\s+cia\b/i, name: 'Quadrinhos na Cia' },
    { regex: /\bcompanhia\s+das\s+letras\b|\bcia\.?\s+das\s+letras\b/i, name: 'Companhia das Letras' },
    { regex: /\bintr[ií]nseca\b/i, name: 'Intrínseca' },
    { regex: /\b(?:editora\s+)?nemo\b/i, name: 'Nemo' },
    { regex: /\b(?:editora\s+)?veneta\b/i, name: 'Veneta' },
    { regex: /\bzarabatana(?:\s+books)?\b/i, name: 'Zarabatana' },
    { regex: /\bl\s*&\s*pm(?:\s+editores|\s+pocket)?\b/i, name: 'L&PM' },
    { regex: /\bwmf\s+martins\s+fontes\b/i, name: 'WMF Martins Fontes' },
    { regex: /\bmartins\s+fontes\b/i, name: 'Martins Fontes' },
    { regex: /\b(?:editora\s+)?mino\b/i, name: 'Mino' },
    { regex: /\bfigura(?:\s+editora)?\b/i, name: 'Figura' },
    { regex: /\bskript(?:\s+editora)?\b/i, name: 'Skript' },
    { regex: /\b(?:editora\s+)?draco\b/i, name: 'Draco' },
    { regex: /\b(?:editora|grupo)\s+record\b|\brecord\b/i, name: 'Record' },
    { regex: /\b(?:editora\s+)?rocco\b/i, name: 'Rocco' },
    { regex: /\bsuma(?:\s+de\s+letras)?\b/i, name: 'Suma' },
    { regex: /\btodavia\b/i, name: 'Todavia' },
    { regex: /\b(?:editora\s+)?globo(?:\s+livros)?\b/i, name: 'Globo' }
  ];
  for (const k of known) {
    if (k.regex.test(text)) return k.name;
  }
  return '';
}

function inferOriginalPublisherFromText(text = '') {
  const t = normalizeStr(text);
  const hasMarvel = /\b(marvel|stan lee|spider-man|homem-aranha|vingadores|avengers|x-men|wolverine|demolidor|daredevil|deadpool|hulk|thor)\b/.test(t);
  const hasDC = /\b(dc comics|\bdc\b|batman|superman|mulher-maravilha|liga da justica|constantine|brigada dos encapotados|trenchcoat brigade)\b/.test(t);
  if (t.includes('crossover') || (hasMarvel && hasDC)) return 'Crossover';
  if (t.includes('vertigo') || t.includes('sandman') || t.includes('hellblazer') || t.includes('preacher') || t.includes('encapotados')) return 'Vertigo';
  if (hasMarvel) return 'Marvel';
  if (hasDC) return 'DC';
  return '';
}

async function fetchBrasilAPIByISBN(isbn = '') {
  const clean = String(isbn).replace(/[^0-9X]/gi, '').trim();
  if (!clean || (clean.length !== 10 && clean.length !== 13)) return null;
  // ISSN 977 não é indexado na BrasilAPI
  if (clean.startsWith('977')) return null;

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://brasilapi.com.br/api/isbn/v1/${clean}`, { signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return null;
    const data = await res.json();
    const fullTitle = [data.title, data.subtitle].filter(Boolean).join(': ').trim();
    const coverUrl = data.cover_url && String(data.cover_url).startsWith('https://') ? data.cover_url : '';
    const authors = sanitizeAuthors(data.authors);
    const pageCount = parsePageCount(data.page_count);
    return {
      title: fullTitle || '',
      synopsis: (data.synopsis || '').trim().slice(0, 4000),
      brazilPublisher: inferBrazilPublisherFromText(data.publisher || '') || (data.publisher || '').trim().slice(0, 80),
      startYear: data.year ? extractYear(data.year) : '',
      mainHero: inferHeroFromText(`${fullTitle} ${data.synopsis || ''}`),
      authors,
      pageCount,
      coverUrl,
      sources: {
        title: 'BrasilAPI ISBN',
        synopsis: 'BrasilAPI ISBN',
        brazilPublisher: 'BrasilAPI ISBN',
        startYear: 'BrasilAPI ISBN',
        mainHero: 'BrasilAPI ISBN',
        authors: 'BrasilAPI ISBN',
        pageCount: 'BrasilAPI ISBN',
        coverUrl: 'BrasilAPI ISBN'
      }
    };
  } catch {
    return null;
  }
}

async function fetchGoogleBooksByISBN(isbn = '') {
  const clean = String(isbn).replace(/[^0-9X]/gi, '').trim();
  if (!clean || (clean.length !== 10 && clean.length !== 13) || clean.startsWith('977')) return null;

  const apiKey = process.env.GOOGLE_BOOKS_API_KEY || '';
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(clean)}${keyParam}`, {
      signal: controller.signal
    });
    clearTimeout(tid);
    if (!res.ok) return null;
    const data = await res.json();
    const info = data?.items?.[0]?.volumeInfo;
    if (!info) return null;
    const fullTitle = [info.title, info.subtitle].filter(Boolean).join(': ').trim();
    let coverUrl = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
    if (coverUrl) {
      coverUrl = coverUrl.replace(/^http:\/\//i, 'https://').replace('&edge=curl', '');
      if (!coverUrl.startsWith('https://')) coverUrl = '';
    }
    const authors = sanitizeAuthors(info.authors);
    const pageCount = parsePageCount(info.pageCount);

    return {
      title: fullTitle,
      synopsis: (info.description || '').trim().slice(0, 4000),
      brazilPublisher: inferBrazilPublisherFromText(info.publisher || '') || (info.publisher || '').trim().slice(0, 80),
      startYear: extractYear(info.publishedDate),
      mainHero: inferHeroFromText(`${fullTitle} ${info.description || ''}`),
      authors,
      pageCount,
      coverUrl,
      sources: {
        title: 'Google Books',
        synopsis: 'Google Books',
        brazilPublisher: 'Google Books',
        startYear: 'Google Books',
        mainHero: 'Google Books',
        authors: 'Google Books',
        pageCount: 'Google Books',
        coverUrl: 'Google Books'
      }
    };
  } catch {
    return null;
  }
}

async function fetchOpenLibraryByISBN(isbn = '') {
  const clean = String(isbn).replace(/[^0-9X]/gi, '').trim();
  if (!clean || (clean.length !== 10 && clean.length !== 13) || clean.startsWith('977')) return null;

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${encodeURIComponent(clean)}&format=json&jscmd=data`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HQCollections/2.0 (https://milkfed.dev)' }
    });
    clearTimeout(tid);
    if (!res.ok) return null;
    const json = await res.json();
    const book = json[`ISBN:${clean}`];
    if (!book) return null;

    const fullTitle = [book.title, book.subtitle].filter(Boolean).join(': ').trim();
    const pub = book.publishers?.[0]?.name || '';
    const rawDesc = typeof book.excerpts?.[0]?.text === 'string' ? book.excerpts[0].text : '';
    const coverUrl = book.cover?.large || book.cover?.medium || '';
    const authors = sanitizeAuthors(book.authors);
    const pageCount = parsePageCount(book.number_of_pages);

    return {
      title: fullTitle,
      synopsis: rawDesc.trim().slice(0, 4000),
      brazilPublisher: inferBrazilPublisherFromText(pub) || pub.trim().slice(0, 80),
      // Corrige bug antigo: usa regex de ano em vez de remover não-dígitos ("May 15, 2022" -> "2022")
      startYear: extractYear(book.publish_date),
      mainHero: inferHeroFromText(`${fullTitle} ${rawDesc}`),
      authors,
      pageCount,
      coverUrl: coverUrl && coverUrl.startsWith('https://') ? coverUrl : '',
      sources: {
        title: 'Open Library',
        synopsis: 'Open Library',
        brazilPublisher: 'Open Library',
        startYear: 'Open Library',
        mainHero: 'Open Library',
        authors: 'Open Library',
        pageCount: 'Open Library',
        coverUrl: 'Open Library'
      }
    };
  } catch {
    return null;
  }
}

async function fetchMercadoLivreByISBN(isbn = '') {
  const token = process.env.MERCADOLIVRE_ACCESS_TOKEN || '';
  const clean = String(isbn).replace(/[^0-9X]/gi, '').trim();
  if (!token || !clean) return null;

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.mercadolibre.com/products/search?status=active&site_id=MLB&product_identifier=${encodeURIComponent(clean)}`, {
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}` }
    });
    clearTimeout(tid);
    if (!res.ok) return null;
    const data = await res.json();
    const p = data?.results?.[0];
    if (!p) return null;
    const coverUrl = p.pictures?.[0]?.url || '';
    return {
      title: p.name || '',
      synopsis: (p.short_description?.content || '').trim().slice(0, 4000),
      brazilPublisher: inferBrazilPublisherFromText(p.name || ''),
      startYear: extractYear(p.name || ''),
      mainHero: inferHeroFromText(p.name || ''),
      coverUrl: coverUrl.startsWith('https://') ? coverUrl : '',
      sources: {
        title: 'Mercado Livre Catálogo',
        synopsis: 'Mercado Livre Catálogo',
        brazilPublisher: 'Mercado Livre Catálogo',
        startYear: 'Mercado Livre Catálogo',
        mainHero: 'Mercado Livre Catálogo',
        coverUrl: 'Mercado Livre Catálogo'
      }
    };
  } catch {
    return null;
  }
}

/**
 * Panini Brasil (GraphQL Oficial) — fonte prioritária após busca exata por ISBN.
 */
async function fetchPaniniMetadata(cleanTitle) {
  if (!cleanTitle) return null;

  try {
    const products = await queryPaniniProducts(cleanTitle, { pageSize: 6, timeoutMs: 4500 });
    const matches = products.filter(prod =>
      !prod.isSubOrBundle &&
      (textMatchesTitle(prod.name, cleanTitle) || textMatchesTitle(prod.collection, cleanTitle))
    );
    if (matches.length === 0) return null;

    matches.sort((a, b) => {
      const score = (p) => (
        (p.coverUrl ? 4 : 0) +
        (p.description ? 3 : 0) +
        (p.isbn ? 2 : 0) +
        (p.price ? 1 : 0) +
        (normalizeStr(p.collection) === normalizeStr(cleanTitle) ? 3 : 0)
      );
      return score(b) - score(a);
    });

    const prod = matches[0];
    const combinedText = `${prod.name} ${prod.collection} ${prod.editorial} ${prod.description}`;
    const isManga = /\bmang[áa]s?\b/i.test(`${prod.name} ${prod.collection} ${prod.editorial} ${cleanTitle}`);

    return {
      title: prod.name || '',
      synopsis: (prod.description || '').trim().slice(0, 4000),
      brazilPublisher: isManga ? 'Panini Mangás' : 'Panini',
      publisher: inferOriginalPublisherFromText(`${prod.name} ${prod.editorial} ${prod.description}`),
      startYear: prod.year ? extractYear(prod.year) : '',
      mainHero: inferHeroFromText(combinedText),
      isbn: prod.isbn || '',
      coverPrice: typeof prod.price === 'number' && Number.isFinite(prod.price) && prod.price > 0 ? prod.price : null,
      coverUrl: prod.coverUrl || '',
      sources: {
        title: 'Panini Brasil (Oficial)',
        synopsis: 'Panini Brasil (Oficial)',
        brazilPublisher: 'Panini Brasil (Oficial)',
        publisher: 'Panini Brasil (Oficial)',
        startYear: 'Panini Brasil (Oficial)',
        mainHero: 'Panini Brasil (Oficial)',
        isbn: 'Panini Brasil (Oficial)',
        coverPrice: 'Panini Brasil (Oficial)',
        coverUrl: 'Panini Brasil (Oficial)'
      }
    };
  } catch {
    return null;
  }
}

/**
 * Universo HQ (WordPress REST API oficial) — sem usar a data da resenha como ano da HQ.
 */
async function fetchUniversoHQMetadata(cleanTitle) {
  const result = { synopsis: '', brazilPublisher: '', startYear: '', mainHero: '', sources: {} };
  if (!cleanTitle) return result;

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://universohq.com/wp-json/wp/v2/posts?search=${encodeURIComponent(cleanTitle)}&per_page=5`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HQCollections/2.0 (https://milkfed.dev)' }
    });
    clearTimeout(tid);
    if (!res.ok) return result;
    const posts = await res.json();
    if (!Array.isArray(posts)) return result;

    for (const p of posts) {
      const postTitle = decodeHtmlEntities((p.title?.rendered || '').replace(/<[^>]+>/g, ''));
      // Validação estrita do título da matéria (evita misturar matérias de outras HQs)
      if (!textMatchesTitle(postTitle, cleanTitle)) continue;

      const excerpt = decodeHtmlEntities((p.excerpt?.rendered || '').replace(/<[^>]+>/g, ''))
        .replace(/\[…\]|\[\.\.\.\]/g, '...')
        .trim();
      const contentPlain = decodeHtmlEntities((p.content?.rendered || '').replace(/<[^>]+>/g, ' '));

      if (!result.brazilPublisher) {
        const pubMatch = contentPlain.match(/Editora\s*:\s*([A-Za-zÀ-ÿ0-9\s&.\-]+?)(?:\s*[–\-•]|Autor|R\$|P[áa]ginas)/i);
        const extractedPub = pubMatch?.[1] ? (inferBrazilPublisherFromText(pubMatch[1]) || pubMatch[1].trim()) : inferBrazilPublisherFromText(contentPlain.slice(0, 500));
        if (extractedPub && extractedPub.length <= 50) {
          result.brazilPublisher = extractedPub;
          result.sources.brazilPublisher = 'Universo HQ';
        }
      }

      // Extrai apenas ano explicitamente citado na ficha técnica (não usa p.date da resenha!)
      if (!result.startYear) {
        const ym = contentPlain.match(/(?:Data de lan[çc]amento|Publica[çc][ãa]o original|Originalmente em)[^0-9]{0,30}(19[4-9]\d|20[0-3]\d)/i);
        if (ym?.[1]) {
          result.startYear = ym[1];
          result.sources.startYear = 'Universo HQ';
        }
      }

      if (!result.synopsis && excerpt.length > 35 && textMatchesTitle(`${postTitle} ${excerpt}`, cleanTitle)) {
        result.synopsis = excerpt.slice(0, 1200);
        result.sources.synopsis = 'Universo HQ';
      }

      if (!result.mainHero) {
        const h = inferHeroFromText(`${postTitle} ${excerpt}`);
        if (h) {
          result.mainHero = h;
          result.sources.mainHero = 'Universo HQ';
        }
      }
      if (result.synopsis && result.brazilPublisher) break;
    }
  } catch {
    // Fallback silencioso
  }
  return result;
}

async function fetchStrictWikipediaPT(cleanTitle) {
  const result = { synopsis: '', brazilPublisher: '', startYear: '', mainHero: '', sources: {} };
  if (!cleanTitle) return result;
  const sigWords = getTitleSignificantWords(cleanTitle);

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3200);
    const searchUrl = `https://pt.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanTitle)}&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&format=json`;
    const res = await fetch(searchUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HQCollections/2.0 (https://milkfed.dev)' }
    });
    clearTimeout(tid);
    if (!res.ok) return result;

    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    const ranked = pages.filter(p => {
      const pt = p.title || '';
      const ex = (p.extract || '').trim();
      if (ex.length < 35) return false;
      const matchesT = textMatchesTitle(pt, cleanTitle) || (sigWords.length > 0 && sigWords.every(w => normalizeStr(pt).includes(w)));
      const isComicTopic = /(quadrinhos|banda desenhada|hq|revista|mang[áa]|marvel|dc comics|vertigo|graphic novel|editora|super-her[oó]i)/i.test(`${pt} ${ex}`);
      return matchesT && isComicTopic;
    }).sort((a, b) => {
      const ea = normalizeStr(a.title) === normalizeStr(cleanTitle) ? 1 : 0;
      const eb = normalizeStr(b.title) === normalizeStr(cleanTitle) ? 1 : 0;
      return eb - ea;
    });

    if (ranked.length > 0) {
      const best = ranked[0];
      const ex = best.extract.trim();
      result.synopsis = ex.slice(0, 750);
      result.sources.synopsis = 'Wikipédia PT-BR (CC BY-SA)';
      const ym = extractYear(ex);
      if (ym) {
        result.startYear = ym;
        result.sources.startYear = 'Wikipédia PT-BR';
      }
      const pub = inferBrazilPublisherFromText(ex);
      if (pub) {
        result.brazilPublisher = pub;
        result.sources.brazilPublisher = 'Wikipédia PT-BR';
      }
      const hero = inferHeroFromText(`${best.title} ${ex}`);
      if (hero) {
        result.mainHero = hero;
        result.sources.mainHero = 'Wikipédia PT-BR';
      }
    }
  } catch {
    // Fallback silencioso
  }
  return result;
}

async function fetchOpenLibraryCoverFallback(isbnLookupCode = '', effectiveTitle = '', primaryAuthor = '') {
  const cleanTitle = String(effectiveTitle || '').trim();
  const shortTitle = cleanTitle
    .split(':')[0]
    .replace(/\b(em\s+quadrinhos|graphic\s+novel)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  const checkIsbnHead = async () => {
    if (!isbnLookupCode) return '';
    const url = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbnLookupCode)}-L.jpg?default=false`;
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 3200);
      const res = await fetch(url, {
        method: 'HEAD',
        signal: controller.signal,
        headers: { 'User-Agent': 'HQCollections/2.3 (https://milkfed.dev)' }
      });
      clearTimeout(tid);
      return res.status === 200 ? url : '';
    } catch {
      return '';
    }
  };

  const searchByQuery = async (q) => {
    if (!q) return '';
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 3200);
      const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=5`, {
        signal: controller.signal,
        headers: { 'User-Agent': 'HQCollections/2.3 (https://milkfed.dev)' }
      });
      clearTimeout(tid);
      if (!res.ok) return '';
      const data = await res.json();
      for (const doc of (data?.docs || [])) {
        const coverId = String(doc?.cover_i ?? '').trim();
        if (!/^\d+$/.test(coverId) || !doc?.title) continue;
        const matches = textMatchesTitle(doc.title, cleanTitle) || (shortTitle && textMatchesTitle(doc.title, shortTitle));
        if (!matches) continue;
        return `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`;
      }
      return '';
    } catch {
      return '';
    }
  };

  const searchQueries = Array.from(new Set([
    cleanTitle ? (primaryAuthor ? `${cleanTitle} ${primaryAuthor}` : cleanTitle) : '',
    shortTitle ? (primaryAuthor ? `${shortTitle} ${primaryAuthor}` : shortTitle) : ''
  ].filter(Boolean)));

  const [headRes, ...searchResList] = await Promise.allSettled([
    checkIsbnHead(),
    ...searchQueries.map(searchByQuery)
  ]);

  if (headRes.status === 'fulfilled' && headRes.value) {
    return { coverUrl: headRes.value, source: 'Open Library (ISBN)' };
  }
  for (const sr of searchResList) {
    if (sr.status === 'fulfilled' && sr.value) {
      return { coverUrl: sr.value, source: 'Open Library' };
    }
  }
  return null;
}

export async function enrichComicMetadata({ title = '', publisher = '', isbn = '', startYear = '', brazilPub = '', mainHero = '', synopsis = '', coverPrice = '' }) {
  const cleanTitle = sanitizeQueryText(title, 150);
  const cleanIsbn = String(isbn || '').replace(/[^0-9X]/gi, '').trim().slice(0, 18);

  if (!cleanTitle && !cleanIsbn) {
    return { found: false, fields: {}, sources: {} };
  }

  const cacheKey = `${normalizeStr(cleanTitle)}|${cleanIsbn}`;
  let cachedPool = null;
  const cacheEntry = ENRICH_CACHE.get(cacheKey);
  if (cacheEntry && (Date.now() - cacheEntry.ts < ENRICH_TTL)) {
    cachedPool = cacheEntry.data;
  }

  if (!cachedPool) {
    const isbnLookupCode = cleanIsbn.length >= 10 ? cleanIsbn.slice(0, 13) : '';
    const [brRes, gbRes, olRes, mlRes, paniniRes, uhqRes, wikiRes] = await Promise.allSettled([
      isbnLookupCode ? fetchBrasilAPIByISBN(isbnLookupCode) : Promise.resolve(null),
      isbnLookupCode ? fetchGoogleBooksByISBN(isbnLookupCode) : Promise.resolve(null),
      isbnLookupCode ? fetchOpenLibraryByISBN(isbnLookupCode) : Promise.resolve(null),
      isbnLookupCode ? fetchMercadoLivreByISBN(isbnLookupCode) : Promise.resolve(null),
      cleanTitle ? fetchPaniniMetadata(cleanTitle) : Promise.resolve(null),
      cleanTitle ? fetchUniversoHQMetadata(cleanTitle) : Promise.resolve(null),
      cleanTitle ? fetchStrictWikipediaPT(cleanTitle) : Promise.resolve(null)
    ]);

    const orderedSources = [brRes, mlRes, gbRes, olRes, paniniRes, uhqRes, wikiRes]
      .map(r => (r.status === 'fulfilled' ? r.value : null))
      .filter(Boolean);

    const pool = { title: '', synopsis: '', startYear: '', brazilPublisher: '', mainHero: '', publisher: '', isbn: '', authors: [], pageCount: null, coverPrice: null, coverUrl: '', sources: {} };

    for (const src of orderedSources) {
      if (!pool.title && src.title) { pool.title = src.title; pool.sources.title = src.sources?.title || 'API'; }
      if (!pool.synopsis && src.synopsis) { pool.synopsis = src.synopsis; pool.sources.synopsis = src.sources?.synopsis || 'API'; }
      if (!pool.brazilPublisher && src.brazilPublisher) { pool.brazilPublisher = src.brazilPublisher; pool.sources.brazilPublisher = src.sources?.brazilPublisher || 'API'; }
      if (!pool.startYear && src.startYear) { pool.startYear = src.startYear; pool.sources.startYear = src.sources?.startYear || 'API'; }
      if (!pool.mainHero && src.mainHero) { pool.mainHero = src.mainHero; pool.sources.mainHero = src.sources?.mainHero || 'API'; }
      if (!pool.publisher && src.publisher) { pool.publisher = src.publisher; pool.sources.publisher = src.sources?.publisher || 'API'; }
      if (!pool.isbn && src.isbn) { pool.isbn = src.isbn; pool.sources.isbn = src.sources?.isbn || 'API'; }
      if (pool.authors.length === 0 && Array.isArray(src.authors) && src.authors.length > 0) {
        pool.authors = src.authors;
        pool.sources.authors = src.sources?.authors || 'API';
      }
      if (pool.pageCount === null && typeof src.pageCount === 'number' && src.pageCount > 0) {
        pool.pageCount = src.pageCount;
        pool.sources.pageCount = src.sources?.pageCount || 'API';
      }
      if (pool.coverPrice === null && typeof src.coverPrice === 'number' && src.coverPrice > 0) {
        pool.coverPrice = src.coverPrice;
        pool.sources.coverPrice = src.sources?.coverPrice || 'API';
      }
      if (!pool.coverUrl && src.coverUrl) { pool.coverUrl = src.coverUrl; pool.sources.coverUrl = src.sources?.coverUrl || 'API'; }
    }

    const effectiveTitle = cleanTitle || pool.title;
    const primaryAuthor = formatPrimaryAuthor(pool.authors);
    if (!pool.mainHero && effectiveTitle) {
      const h = inferHeroFromText(`${effectiveTitle} ${pool.synopsis}`);
      if (h) {
        pool.mainHero = h;
        pool.sources.mainHero = 'Análise de Título';
      }
    }
    if (!pool.mainHero && primaryAuthor) {
      pool.mainHero = primaryAuthor;
      pool.sources.mainHero = 'Autor Principal';
    }
    if (!pool.publisher) {
      const inferredOrigPub = inferOriginalPublisherFromText(`${effectiveTitle} ${pool.synopsis} ${publisher}`);
      if (inferredOrigPub) {
        pool.publisher = inferredOrigPub;
        pool.sources.publisher = 'Catálogo HQ';
      }
    }
    if (!pool.coverUrl && effectiveTitle) {
      const olCover = await fetchOpenLibraryCoverFallback(isbnLookupCode, effectiveTitle, primaryAuthor);
      if (olCover?.coverUrl) {
        pool.coverUrl = olCover.coverUrl;
        pool.sources.coverUrl = olCover.source;
      }
    }

    cachedPool = pool;
    if (ENRICH_CACHE.size > 200) {
      const first = ENRICH_CACHE.keys().next().value;
      if (first) ENRICH_CACHE.delete(first);
    }
    ENRICH_CACHE.set(cacheKey, { ts: Date.now(), data: cachedPool });
  }

  const fields = {};
  const sources = {};

  if (!cleanTitle && cachedPool.title) {
    fields.title = cachedPool.title;
    sources.title = cachedPool.sources.title;
  }
  if (!String(synopsis).trim() && cachedPool.synopsis) {
    fields.synopsis = cachedPool.synopsis;
    sources.synopsis = cachedPool.sources.synopsis;
  }
  if (!String(startYear).trim() && cachedPool.startYear) {
    fields.startYear = cachedPool.startYear;
    sources.startYear = cachedPool.sources.startYear;
  }
  if (!String(brazilPub).trim() && cachedPool.brazilPublisher) {
    fields.brazilPublisher = cachedPool.brazilPublisher;
    sources.brazilPublisher = cachedPool.sources.brazilPublisher;
  }
  if (!String(mainHero).trim() && cachedPool.mainHero) {
    fields.mainHero = cachedPool.mainHero;
    sources.mainHero = cachedPool.sources.mainHero;
  }
  if ((!publisher || publisher === 'Outras') && cachedPool.publisher) {
    fields.publisher = cachedPool.publisher;
    sources.publisher = cachedPool.sources.publisher;
  }
  if (!cleanIsbn && cachedPool.isbn) {
    fields.isbn = cachedPool.isbn;
    sources.isbn = cachedPool.sources.isbn;
  }
  if (Array.isArray(cachedPool.authors) && cachedPool.authors.length > 0) {
    fields.authors = cachedPool.authors;
    sources.authors = cachedPool.sources.authors;
  }
  if (typeof cachedPool.pageCount === 'number' && cachedPool.pageCount > 0) {
    fields.pageCount = cachedPool.pageCount;
    sources.pageCount = cachedPool.sources.pageCount;
  }
  if (!String(coverPrice ?? '').trim() && typeof cachedPool.coverPrice === 'number' && cachedPool.coverPrice > 0) {
    fields.coverPrice = cachedPool.coverPrice;
    sources.coverPrice = cachedPool.sources.coverPrice;
  }
  if (cachedPool.coverUrl) {
    fields.coverUrl = cachedPool.coverUrl;
    sources.coverUrl = cachedPool.sources.coverUrl;
  }

  return {
    found: Object.keys(fields).length > 0,
    fields,
    sources
  };
}

export default async function handler(req, res) {
  applyCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const guard = await guardApiRequest(req, res, { maxAuth: 90, maxAnon: 25, windowMs: 60_000 });
  if (!guard.ok) return;

  const params = req.method === 'POST' && req.body && typeof req.body === 'object'
    ? { ...req.query, ...req.body }
    : (req.query || {});

  const { title, publisher, isbn, startYear, brazilPub, mainHero, synopsis, coverPrice } = params;
  if (!title && !isbn) {
    return res.status(400).json({ error: 'Informe ao menos "title" ou "isbn".' });
  }

  try {
    const result = await enrichComicMetadata({ title, publisher, isbn, startYear, brazilPub, mainHero, synopsis, coverPrice });
    return res.json(result);
  } catch (err) {
    console.error('[api/enrich-comic] Erro interno:', err?.message || err);
    return res.status(500).json({ found: false, fields: {}, sources: {}, error: 'Erro interno ao enriquecer HQ.' });
  }
}
