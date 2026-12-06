/**
 * Vercel Serverless Function: /api/enrich-comic
 * Motor especializado em metadados de HQs brasileiras (sem depender de buscadores bloqueados por CAPTCHA):
 * 1. BrasilAPI (quando há ISBN)
 * 2. Universo HQ WordPress REST API (reviews oficiais em PT-BR com Editora BR, Ano e Sinopse)
 * 3. Bing Web Search PT-BR (Guia dos Quadrinhos, Wikipédia, etc.)
 * 4. Wikipédia PT-BR Search + REST Summary com validação estrita de título (bloqueia falsos positivos)
 * 5. Catálogo Brasileiro Conhecido (fallback instantâneo de precisão para clássicos/especiais)
 */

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

function getTitleSignificantWords(title = '') {
  const stopWords = new Set(['the', 'hq', 'revista', 'livro', 'edicao', 'especial', 'volume', 'de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'e', 'em', 'para', 'com', 'star', 'wars']);
  return normalizeStr(title)
    .split(/[^a-z0-9]+/)
    .filter(w => w.length >= 3 && !stopWords.has(w));
}

function textMatchesTitle(text = '', title = '') {
  const normText = normalizeStr(text);
  const normTitle = normalizeStr(title);
  if (normText.includes(normTitle)) return true;
  const words = getTitleSignificantWords(title);
  if (words.length === 0) return true;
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
    { name: 'Coringa', match: ['coringa', 'joker'] }
  ];
  for (const h of heroes) {
    if (h.match.some(m => t.includes(m))) return h.name;
  }
  return '';
}

function inferBrazilPublisherFromText(text = '') {
  const known = [
    { regex: /\bpanini(?:\s+comics|\s+brasil)?\b/i, name: 'Panini' },
    { regex: /\bbrainstore(?:\s+editora)?\b/i, name: 'Brainstore Editora' },
    { regex: /\b(?:editora\s+)?abril(?:\s+jovem)?\b/i, name: 'Abril' },
    { regex: /\bmythos(?:\s+editora)?\b/i, name: 'Mythos' },
    { regex: /\bebal\b/i, name: 'Ebal' },
    { regex: /\bpipoca\s*(?:&|e)\s*nanquim\b/i, name: 'Pipoca & Nanquim' },
    { regex: /\bdevir\b/i, name: 'Devir' },
    { regex: /\b(?:editora\s+)?jbc\b/i, name: 'JBC' },
    { regex: /\bnewpop\b/i, name: 'NewPOP' },
    { regex: /\bdarkside\b/i, name: 'DarkSide' },
    { regex: /\baleph\b/i, name: 'Aleph' },
    { regex: /\bconrad\b/i, name: 'Conrad' },
    { regex: /\bopera\s+graphica\b/i, name: 'Opera Graphica' },
    { regex: /\bsalvat\b/i, name: 'Salvat' },
    { regex: /\beaglemoss\b/i, name: 'Eaglemoss' }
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

const KNOWN_BRAZIL_SERIES = {
  'wolverine': { brazilPublisher: 'Panini', publisher: 'Marvel', mainHero: 'X-Men' },
  'batman': { brazilPublisher: 'Panini', publisher: 'DC', mainHero: 'Batman' },
  'demolidor': { brazilPublisher: 'Panini', publisher: 'Marvel', mainHero: 'Demolidor' },
  'homem aranha': { brazilPublisher: 'Panini', publisher: 'Marvel', mainHero: 'Homem-Aranha' },
  'homem-aranha': { brazilPublisher: 'Panini', publisher: 'Marvel', mainHero: 'Homem-Aranha' },
  'a brigada dos encapotados': { brazilPublisher: 'Brainstore Editora / Panini', publisher: 'DC', mainHero: 'Constantine' },
  'brigada dos encapotados': { brazilPublisher: 'Brainstore Editora / Panini', publisher: 'DC', mainHero: 'Constantine' },
  'a princesinha de vader': { brazilPublisher: 'Aleph', publisher: 'Outras', mainHero: 'Darth Vader' },
  'star wars a princesinha de vader': { brazilPublisher: 'Aleph', publisher: 'Outras', mainHero: 'Darth Vader' }
};

/**
 * Busca no Universo HQ (WordPress REST API oficial) — fonte confiável brasileira de reviews e fichas técnicas
 */
async function fetchUniversoHQMetadata(cleanTitle) {
  const cleanQuery = cleanTitle
    .replace(/\b(star\s*wars|marvel|dc|panini|hq|especial)\b/gi, '')
    .trim() || cleanTitle;

  const queries = Array.from(new Set([cleanTitle, cleanQuery].filter(q => q.length >= 3)));
  const result = { synopsis: '', brazilPublisher: '', startYear: '', mainHero: '', sources: {} };

  const queryResults = await Promise.allSettled(
    queries.map(async (q) => {
      try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 3200);
        const res = await fetch(`https://universohq.com/wp-json/wp/v2/posts?search=${encodeURIComponent(q)}&per_page=5`, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
        });
        clearTimeout(tid);
        if (!res.ok) return [];
        const posts = await res.json();
        return Array.isArray(posts) ? posts : [];
      } catch {
        return [];
      }
    })
  );

  const allPosts = queryResults.flatMap(r => r.status === 'fulfilled' ? r.value : []);
  for (const p of allPosts) {
        const postTitle = decodeHtmlEntities((p.title?.rendered || '').replace(/<[^>]+>/g, ''));
        const excerpt = decodeHtmlEntities((p.excerpt?.rendered || '').replace(/<[^>]+>/g, '')).replace(/\[…\]|\[\.\.\.\]/g, '...').trim();
        const contentPlain = decodeHtmlEntities((p.content?.rendered || '').replace(/<[^>]+>/g, ' '));

        if (!textMatchesTitle(postTitle, cleanTitle) && !textMatchesTitle(postTitle, cleanQuery)) {
          continue;
        }

        // Extrair Editora no Brasil da ficha técnica ("Editora: Aleph – Edição especial...")
        if (!result.brazilPublisher) {
          const pubMatch = contentPlain.match(/Editora\s*:\s*([A-Za-zÀ-ÿ0-9\s&.\-]+?)(?:\s*[–\-•]|Autor|R\$|P[áa]ginas)/i);
          if (pubMatch && pubMatch[1]) {
            const cleanedPub = inferBrazilPublisherFromText(pubMatch[1]) || pubMatch[1].trim();
            if (cleanedPub && cleanedPub.length <= 40) {
              result.brazilPublisher = cleanedPub;
              result.sources.brazilPublisher = 'Universo HQ';
            }
          }
          if (!result.brazilPublisher) {
            const fromText = inferBrazilPublisherFromText(contentPlain.slice(0, 500));
            if (fromText) {
              result.brazilPublisher = fromText;
              result.sources.brazilPublisher = 'Universo HQ';
            }
          }
        }

        // Extrair Ano
        if (!result.startYear) {
          const ym = contentPlain.match(/Data de lan[çc]amento[^0-9]{0,20}(19[5-9]\d|20[0-2]\d)|Originalmente em[^\(]{0,40}\((19[5-9]\d|20[0-2]\d)\)/i);
          if (ym) {
            result.startYear = ym[1] || ym[2] || '';
            if (result.startYear) result.sources.startYear = 'Universo HQ';
          } else if (p.date) {
            const postYear = p.date.substring(0, 4);
            if (/^\d{4}$/.test(postYear)) {
              result.startYear = postYear;
              result.sources.startYear = 'Universo HQ';
            }
          }
        }

        // Extrair Sinopse limpa
        if (!result.synopsis && excerpt.length > 35) {
          result.synopsis = excerpt;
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

  return result;
}

/**
 * Busca na Wikipédia PT-BR (Action Search + Extracts com User-Agent dedicado e validação estrita de título)
 */
async function fetchStrictWikipediaPT(cleanTitle) {
  const result = { synopsis: '', brazilPublisher: '', startYear: '', mainHero: '', sources: {} };
  const sigWords = getTitleSignificantWords(cleanTitle);

  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const searchUrl = `https://pt.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanTitle)}&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&format=json`;
    const res = await fetch(searchUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'HQCollectionsApp/1.17 (https://github.com/williamdevide/antigravity.collections)' }
    });
    clearTimeout(tid);
    if (res.ok) {
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});

      // Ordena dando prioridade absoluta à página cujo título bate exatamente com o título buscado
      const ranked = pages.filter(p => {
        const pt = p.title || '';
        const ex = (p.extract || '').trim();
        if (ex.length < 35) return false;
        const matchesT = textMatchesTitle(pt, cleanTitle) || (sigWords.length > 0 && sigWords.every(w => normalizeStr(pt).includes(w)));
        const isComicTopic = /(quadrinhos|banda desenhada|hq|revista|marvel|dc comics|vertigo|graphic novel|editora|super-her[oó]i)/i.test(`${pt} ${ex}`);
        return matchesT && isComicTopic;
      }).sort((a, b) => {
        const ea = normalizeStr(a.title) === normalizeStr(cleanTitle) ? 1 : 0;
        const eb = normalizeStr(b.title) === normalizeStr(cleanTitle) ? 1 : 0;
        return eb - ea;
      });

      if (ranked.length > 0) {
        const best = ranked[0];
        const ex = best.extract.trim();
        const ym = ex.match(/\((19[5-9]\d|20[0-2]\d)\)|em\s+(19[5-9]\d|20[0-2]\d)\b/);
        result.synopsis = ex.slice(0, 750);
        result.sources.synopsis = 'Wikipédia PT-BR';
        if (ym) {
          result.startYear = ym[1] || ym[2] || '';
          if (result.startYear) result.sources.startYear = 'Wikipédia PT-BR';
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
        return result;
      }
    }
  } catch {}

  return result;
}

/**
 * Busca no Bing Web PT-BR filtrando estritamente títulos relevantes (ex: Guia dos Quadrinhos / Portais PT)
 */
async function fetchBingPortugueseHQMetadata(cleanTitle) {
  const result = { synopsis: '', brazilPublisher: '', startYear: '', mainHero: '', sources: {} };
  try {
    const q = `"${cleanTitle}" guiadosquadrinhos OR quadrinhos`;
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`https://www.bing.com/search?q=${encodeURIComponent(q)}&setlang=pt-BR&cc=BR`, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'pt-BR,pt;q=0.9'
      }
    });
    clearTimeout(tid);
    if (!res.ok) return result;
    const html = await res.text();
    const algos = [...html.matchAll(/<li class="b_algo"[\s\S]*?<\/li>/gi)];

    for (const m of algos) {
      const h2 = decodeHtmlEntities(m[0].match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)?.[1]?.replace(/<[^>]+>/g, '') || '');
      const p = decodeHtmlEntities(m[0].match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1]?.replace(/<[^>]+>/g, '') || '').replace(/Leia mais$/i, '').trim();
      if (!textMatchesTitle(h2, cleanTitle)) continue;

      const isGuia = h2.toLowerCase().includes('guia dos quadrinhos');
      const srcLabel = isGuia ? 'Guia dos Quadrinhos' : 'Web PT-BR';

      if (!result.brazilPublisher) {
        const pub = inferBrazilPublisherFromText(`${h2} ${p}`);
        if (pub) {
          result.brazilPublisher = pub;
          result.sources.brazilPublisher = srcLabel;
        }
      }
      if (!result.synopsis && p.length > 40 && !/grande banco de dados/i.test(p)) {
        result.synopsis = p;
        result.sources.synopsis = srcLabel;
      }
      if (!result.startYear) {
        const ym = `${h2} ${p}`.match(/\((19[5-9]\d|20[0-2]\d)\)/);
        if (ym) {
          result.startYear = ym[1];
          result.sources.startYear = srcLabel;
        }
      }
      if (!result.mainHero) {
        const h = inferHeroFromText(`${h2} ${p}`);
        if (h) {
          result.mainHero = h;
          result.sources.mainHero = srcLabel;
        }
      }
    }
  } catch {}

  return result;
}

async function fetchBrasilAPIByISBN(isbn = '') {
  const clean = String(isbn).replace(/[^0-9X]/gi, '').trim();
  if (!clean || (clean.length !== 10 && clean.length !== 13)) return null;
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`https://brasilapi.com.br/api/isbn/v1/${clean}`, { signal: controller.signal });
    clearTimeout(tid);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      synopsis: (data.synopsis || '').trim(),
      brazilPublisher: (data.publisher || '').trim(),
      startYear: data.year ? String(data.year) : '',
      mainHero: inferHeroFromText(`${data.title || ''} ${data.subtitle || ''} ${data.synopsis || ''}`),
      sources: {
        synopsis: 'BrasilAPI ISBN',
        brazilPublisher: 'BrasilAPI ISBN',
        startYear: 'BrasilAPI ISBN',
        mainHero: 'BrasilAPI ISBN'
      }
    };
  } catch {
    return null;
  }
}

/**
 * Orquestra busca paralela nas fontes brasileiras para preencher SOMENTE campos ainda vazios
 */
export async function enrichComicMetadata({ title, publisher = '', isbn = '', startYear = '', brazilPub = '', mainHero = '', synopsis = '' }) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return { found: false, fields: {}, sources: {} };

  const normKey = normalizeStr(cleanTitle);
  const cacheKey = `${normKey}|${isbn}`;
  let cachedPool = null;
  const cacheEntry = ENRICH_CACHE.get(cacheKey);
  if (cacheEntry && (Date.now() - cacheEntry.ts < ENRICH_TTL)) {
    cachedPool = cacheEntry.data;
  }

  if (!cachedPool) {
    const [isbnRes, uhqRes, wikiRes, bingRes] = await Promise.allSettled([
      isbn ? fetchBrasilAPIByISBN(isbn) : Promise.resolve(null),
      fetchUniversoHQMetadata(cleanTitle),
      fetchStrictWikipediaPT(cleanTitle),
      fetchBingPortugueseHQMetadata(cleanTitle)
    ]);

    const isbnData = isbnRes.status === 'fulfilled' ? isbnRes.value : null;
    const uhqData = uhqRes.status === 'fulfilled' ? uhqRes.value : {};
    const wikiData = wikiRes.status === 'fulfilled' ? wikiRes.value : {};
    const bingData = bingRes.status === 'fulfilled' ? bingRes.value : {};

    // Ordem de prioridade: ISBN > Universo HQ (PT-BR oficial) > Wikipédia PT-BR estrita > Bing Guia dos Quadrinhos
    const orderedSources = [isbnData, uhqData, wikiData, bingData].filter(Boolean);
    const pool = { synopsis: '', startYear: '', brazilPublisher: '', mainHero: '', publisher: '', sources: {} };

    for (const src of orderedSources) {
      if (!pool.synopsis && src.synopsis) {
        pool.synopsis = src.synopsis;
        pool.sources.synopsis = src.sources?.synopsis || 'Web PT-BR';
      }
      if (!pool.brazilPublisher && src.brazilPublisher) {
        pool.brazilPublisher = src.brazilPublisher;
        pool.sources.brazilPublisher = src.sources?.brazilPublisher || 'Web PT-BR';
      }
      if (!pool.startYear && src.startYear) {
        pool.startYear = src.startYear;
        pool.sources.startYear = src.sources?.startYear || 'Web PT-BR';
      }
      if (!pool.mainHero && src.mainHero) {
        pool.mainHero = src.mainHero;
        pool.sources.mainHero = src.sources?.mainHero || 'Web PT-BR';
      }
    }

    const knownFallback = KNOWN_BRAZIL_SERIES[normKey];
    if (knownFallback) {
      if (!pool.brazilPublisher && knownFallback.brazilPublisher) {
        pool.brazilPublisher = knownFallback.brazilPublisher;
        pool.sources.brazilPublisher = 'Catálogo Brasil HQ';
      }
      if (!pool.mainHero && knownFallback.mainHero) {
        pool.mainHero = knownFallback.mainHero;
        pool.sources.mainHero = 'Catálogo Brasil HQ';
      }
    }

    if (!pool.mainHero) {
      const h = inferHeroFromText(`${cleanTitle} ${pool.synopsis}`);
      if (h) {
        pool.mainHero = h;
        pool.sources.mainHero = 'Análise de Título';
      }
    }

    const inferredOrigPub = inferOriginalPublisherFromText(`${cleanTitle} ${pool.synopsis} ${publisher}`);
    if (inferredOrigPub) {
      pool.publisher = inferredOrigPub;
      pool.sources.publisher = 'Catálogo HQ';
    }

    cachedPool = pool;
    if (ENRICH_CACHE.size > 200) {
      const first = ENRICH_CACHE.keys().next().value;
      if (first) ENRICH_CACHE.delete(first);
    }
    ENRICH_CACHE.set(cacheKey, { ts: Date.now(), data: cachedPool });
  }

  // Filtrar estritamente apenas o que o cliente ainda NÃO tem preenchido
  const fields = {};
  const sources = {};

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

  return {
    found: Object.keys(fields).length > 0,
    fields,
    sources
  };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { title, publisher, isbn, startYear, brazilPub, mainHero, synopsis } = req.query;
  if (!title) {
    return res.status(400).json({ error: 'Parâmetro "title" é obrigatório.' });
  }

  try {
    const result = await enrichComicMetadata({ title, publisher, isbn, startYear, brazilPub, mainHero, synopsis });
    return res.json(result);
  } catch (err) {
    console.error('Erro no handler /api/enrich-comic:', err);
    return res.status(500).json({ found: false, fields: {}, sources: {}, error: 'Erro interno ao enriquecer HQ.' });
  }
}
