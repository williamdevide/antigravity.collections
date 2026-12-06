/**
 * Serviço de Busca e Normalização por ISBN
 * Consulta BrasilAPI, Google Books API e Open Library para obter metadados de HQs
 */

export function cleanISBN(isbn = '') {
  return String(isbn).replace(/[^0-9X]/gi, '').trim();
}

/**
 * Tenta inferir o Herói ou Grupo Principal a partir do título e descrição
 */
export function inferMainHero(text = '') {
  const t = text.toLowerCase();
  
  const heroesMap = [
    { name: 'Homem-Aranha', match: ['homem-aranha', 'homem aranha', 'spider-man', 'spiderman', 'peter parker', 'miles morales'] },
    { name: 'Batman', match: ['batman', 'cavaleiro das trevas', 'dark knight', 'bruce wayne', 'gotham'] },
    { name: 'Superman', match: ['superman', 'super-homem', 'super homem', 'clark kent', 'homem de aço', 'man of steel'] },
    { name: 'X-Men', match: ['x-men', 'x men', 'mutantes', 'wolverine', 'ciclope', 'magneto', 'xavier'] },
    { name: 'Vingadores', match: ['vingadores', 'avengers', 'capitão américa', 'captain america', 'homem de ferro', 'iron man', 'thor', 'hulk'] },
    { name: 'Demolidor', match: ['demolidor', 'daredevil', 'matt murdock'] },
    { name: 'Mulher-Maravilha', match: ['mulher-maravilha', 'mulher maravilha', 'wonder woman', 'diana prince'] },
    { name: 'Flash', match: ['flash', 'barry allen', 'wally west'] },
    { name: 'Lanterna Verde', match: ['lanterna verde', 'green lantern', 'hal jordan'] },
    { name: 'Liga da Justiça', match: ['liga da justiça', 'justice league'] },
    { name: 'Deadpool', match: ['deadpool', 'wade wilson'] },
    { name: 'Quarteto Fantástico', match: ['quarteto fantástico', 'fantastic four'] },
    { name: 'Sandman', match: ['sandman', 'morfeu', 'neil gaiman'] },
    { name: 'Turma da Mônica', match: ['turma da mônica', 'monica', 'cebolinha', 'cascão', 'magali'] },
    { name: 'Spawn', match: ['spawn', 'al simmons'] },
    { name: 'Coringa', match: ['coringa', 'joker'] }
  ];

  for (const item of heroesMap) {
    if (item.match.some(m => t.includes(m))) {
      return item.name;
    }
  }

  return '';
}

/**
 * Tenta inferir a Editora Original (Crossover / Marvel / DC / Vertigo / Outras)
 */
export function inferPublisher(text = '') {
  const t = text.toLowerCase();
  const hasMarvel = /\b(marvel|stan lee|spider-man|homem-aranha|avengers|vingadores|x-men|wolverine|deadpool|demolidor|daredevil|hulk|thor)\b/.test(t);
  const hasDC = /\b(dc comics|dc\b|batman|superman|mulher-maravilha|wonder woman|liga da justi[çc]a|justice league|flash|gotham|coringa|joker)\b/.test(t);
  const hasOtherUniverse = /\b(spawn|tartarugas ninja|teenage mutant ninja|hellboy|aliens|predador|predator|transformers|sonic)\b/.test(t);

  if (t.includes('crossover') || (hasMarvel && hasDC) || (hasDC && hasOtherUniverse) || (hasMarvel && hasOtherUniverse)) {
    return 'Crossover';
  }
  if (t.includes('vertigo') || t.includes('sandman') || t.includes('hellblazer') || t.includes('preacher')) {
    return 'Vertigo';
  }
  if (hasMarvel) {
    return 'Marvel';
  }
  if (hasDC) {
    return 'DC';
  }
  return 'Outras';
}

/**
 * Tenta extrair o número do fascículo/volume do título
 */
export function extractIssueNumber(text = '') {
  if (!text) return 1;
  
  // Padrões como: #5, Vol. 3, Volume 3, Edição 12, Nº 4, N° 4
  const patterns = [
    /(?:vol(?:ume)?\.?|v\.)\s*(\d+)/i,
    /#\s*(\d+)/,
    /(?:edição|edicao|ed\.)\s*(\d+)/i,
    /(?:n[º°o]\.?)\s*(\d+)/i,
    /(?:fascículo|parte)\s*(\d+)/i
  ];

  for (const regex of patterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      const num = parseInt(match[1], 10);
      if (!isNaN(num) && num > 0) return num;
    }
  }

  return 1;
}

/**
 * Consulta APIs públicas de livros/HQs com o ISBN
 */
export async function searchComicByISBN(rawIsbn) {
  const clean = cleanISBN(rawIsbn);
  if (!clean || (clean.length !== 10 && clean.length !== 13)) {
    throw new Error('Informe um ISBN válido com 10 ou 13 dígitos.');
  }

  let result = null;

  // 1. Tentar BrasilAPI (ótimo para lançamentos nacionais da Panini, Abril, etc.)
  try {
    const res = await fetch(`https://brasilapi.com.br/api/isbn/v1/${clean}`, {
      headers: { 'Accept': 'application/json' }
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.title) {
        result = {
          title: data.title,
          subtitle: data.subtitle || '',
          publisherBrazil: data.publisher || '',
          year: data.year ? String(data.year) : '',
          synopsis: data.synopsis || '',
          authors: data.authors || [],
          coverUrl: null
        };
      }
    }
  } catch (err) {
    console.warn('Erro ao consultar BrasilAPI:', err.message);
  }

  // 2. Tentar Google Books API (caso BrasilAPI falhe ou para obter capa e dados adicionais)
  try {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=isbn:${clean}`);
    if (res.ok) {
      const data = await res.json();
      if (data.totalItems > 0 && data.items?.[0]?.volumeInfo) {
        const info = data.items[0].volumeInfo;
        const gYear = info.publishedDate ? info.publishedDate.substring(0, 4) : '';
        const gCover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;

        if (!result) {
          result = {
            title: info.title || '',
            subtitle: info.subtitle || '',
            publisherBrazil: info.publisher || '',
            year: gYear,
            synopsis: info.description || '',
            authors: info.authors || [],
            coverUrl: gCover ? gCover.replace('http://', 'https://') : null
          };
        } else {
          // Enriquece com capa, ano e sinopse caso BrasilAPI não tenha retornado
          if (!result.coverUrl && gCover) {
            result.coverUrl = gCover.replace('http://', 'https://');
          }
          if (!result.year && gYear) {
            result.year = gYear;
          }
          if ((!result.synopsis || result.synopsis.trim().length < 15) && info.description) {
            result.synopsis = info.description.replace(/<[^>]*>/g, '').trim();
          }
          if (!result.publisherBrazil && info.publisher) {
            result.publisherBrazil = info.publisher;
          }
        }
      }
    }
  } catch (err) {
    console.warn('Erro ao consultar Google Books API:', err.message);
  }

  // 3. Tentar Open Library API se não encontrou nada OU para complementar sinopse/capa ainda vazias
  if (!result || !result.synopsis || !result.coverUrl) {
    try {
      const res = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${clean}&format=json&jscmd=data`);
      if (res.ok) {
        const data = await res.json();
        const book = data[`ISBN:${clean}`];
        if (book && book.title) {
          const olSynopsis = typeof book.notes === 'string'
            ? book.notes
            : (book.excerpts?.[0]?.text || '');
          const olCover = book.cover?.large || book.cover?.medium || null;
          if (!result) {
            result = {
              title: book.title,
              subtitle: book.subtitle || '',
              publisherBrazil: book.publishers?.[0]?.name || '',
              year: book.publish_date ? book.publish_date.replace(/[^0-9]/g, '').substring(0, 4) : '',
              synopsis: olSynopsis,
              authors: (book.authors || []).map(a => a.name),
              coverUrl: olCover
            };
          } else {
            if (!result.synopsis && olSynopsis) result.synopsis = olSynopsis;
            if (!result.coverUrl && olCover) result.coverUrl = olCover;
          }
        }
      }
    } catch (err) {
      console.warn('Erro ao consultar Open Library:', err.message);
    }
  }

  if (!result || !result.title) {
    throw new Error(`Nenhuma HQ encontrada para o ISBN ${clean}. Verifique o número ou preencha manualmente.`);
  }

  // Normalização final dos dados
  const fullText = `${result.title} ${result.subtitle} ${result.synopsis} ${(result.authors || []).join(' ')}`;
  const mainHero = inferMainHero(fullText);
  const publisher = inferPublisher(fullText);
  const issueNum = extractIssueNumber(`${result.title} ${result.subtitle}`);

  // Se o título incluir subtítulo ou volume, limpa o nome principal da HQ
  let cleanName = result.title;
  // Ex: "Batman - Volume 3: Morte da Família" -> "Batman" ou título amigável
  if (cleanName.includes(':')) {
    const parts = cleanName.split(':');
    cleanName = parts[0].trim();
  } else if (cleanName.includes(' - ')) {
    const parts = cleanName.split(' - ');
    cleanName = parts[0].trim();
  }

  return {
    isbn: clean,
    name: cleanName || result.title,
    fullTitle: result.title,
    subtitle: result.subtitle,
    publisher: publisher,
    brazilPublisher: result.publisherBrazil || '',
    startYear: result.year || '',
    mainHero: mainHero || '',
    issueNum: issueNum,
    coverUrl: result.coverUrl,
    synopsis: result.synopsis
  };
}

/**
 * Busca sinopse e resumo introdutório estrito na Wikipédia PT-BR (fallback offline apenas)
 */
async function fetchWikipediaSummaryPT(cleanTitle) {
  const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const stopWords = new Set(['the', 'hq', 'revista', 'livro', 'de', 'da', 'do', 'a', 'o', 'e', 'em']);
  const sigWords = norm(cleanTitle).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !stopWords.has(w));

  const variants = [
    { slug: `${cleanTitle} (quadrinhos)`, strict: false },
    { slug: `${cleanTitle} (banda desenhada)`, strict: false },
    { slug: cleanTitle, strict: true }
  ];

  for (const v of variants) {
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 2500);
      const restUrl = `https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(v.slug.replace(/\s+/g, '_'))}`;
      const res = await fetch(restUrl, { signal: controller.signal });
      clearTimeout(tid);
      if (!res.ok) continue;
      const data = await res.json();
      if ((data?.type || '').toLowerCase() === 'disambiguation') continue;
      const pageTitle = norm(data?.title || '');
      const extract = (data?.extract || '').trim();
      if (extract.length < 35) continue;

      if (v.strict && sigWords.length > 0 && !sigWords.some(w => pageTitle.includes(w))) {
        continue;
      }
      if (v.strict && !/(quadrinhos|banda desenhada|hq|revista|marvel|dc comics|graphic novel|editora)/i.test(extract)) {
        continue;
      }
      return extract.slice(0, 750);
    } catch {}
  }
  return '';
}

/**
 * Busca online informações complementares de uma HQ (Sinopse, Ano, Editora BR, Herói) a partir do título.
 * Prioriza o endpoint serverless /api/enrich-comic (Guia dos Quadrinhos + Web PT-BR + Wikipédia + BrasilAPI)
 * e preenche ESTRITAMENTE apenas os campos que ainda estejam vazios em existingData.
 */
export async function fetchComicMetadataOnline(title = '', existingData = {}) {
  const cleanTitle = String(title).trim();
  if (!cleanTitle) return null;

  const initialSynopsis = (existingData.synopsis || existingData.description || '').trim();
  const enriched = {
    startYear: (existingData.startYear || '').trim(),
    brazilPublisher: (existingData.brazilPublisher || '').trim(),
    publisher: existingData.publisher || '',
    mainHero: (existingData.mainHero || '').trim(),
    synopsis: initialSynopsis,
    coverUrl: existingData.coverUrl || null,
    filledFields: [],
    sources: {}
  };

  // Se já tiver todos os campos principais preenchidos, não precisa buscar
  if (enriched.startYear && enriched.brazilPublisher && enriched.mainHero && enriched.synopsis) {
    return enriched;
  }

  // 1. Tentar endpoint brasileiro /api/enrich-comic
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 6500);
    const url = `/api/enrich-comic?title=${encodeURIComponent(cleanTitle)}&publisher=${encodeURIComponent(enriched.publisher)}&isbn=${encodeURIComponent(existingData.isbn || '')}&startYear=${encodeURIComponent(enriched.startYear)}&brazilPub=${encodeURIComponent(enriched.brazilPublisher)}&mainHero=${encodeURIComponent(enriched.mainHero)}&synopsis=${encodeURIComponent(enriched.synopsis)}`;
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(tid);

    if (resp.ok) {
      const data = await resp.json();
      if (data && data.fields) {
        const f = data.fields;
        const s = data.sources || {};
        if (!enriched.synopsis && f.synopsis) {
          enriched.synopsis = f.synopsis;
          enriched.filledFields.push('synopsis');
          enriched.sources.synopsis = s.synopsis || 'Web PT-BR';
        }
        if (!enriched.startYear && f.startYear) {
          enriched.startYear = f.startYear;
          enriched.filledFields.push('startYear');
          enriched.sources.startYear = s.startYear || 'Web PT-BR';
        }
        if (!enriched.brazilPublisher && f.brazilPublisher) {
          enriched.brazilPublisher = f.brazilPublisher;
          enriched.filledFields.push('brazilPublisher');
          enriched.sources.brazilPublisher = s.brazilPublisher || 'Web PT-BR';
        }
        if (!enriched.mainHero && f.mainHero) {
          enriched.mainHero = f.mainHero;
          enriched.filledFields.push('mainHero');
          enriched.sources.mainHero = s.mainHero || 'Web PT-BR';
        }
        if ((!enriched.publisher || enriched.publisher === 'Outras') && f.publisher) {
          enriched.publisher = f.publisher;
          enriched.filledFields.push('publisher');
          enriched.sources.publisher = s.publisher || 'Catálogo HQ';
        }
        enriched.filledFields = Array.from(new Set(enriched.filledFields));
        return enriched;
      }
    }
  } catch {
    // Segue para fallback local no cliente
  }

  // 2. Fallback estrito no cliente caso o endpoint serverless não esteja disponível
  const wikiSynopsis = !enriched.synopsis ? await fetchWikipediaSummaryPT(cleanTitle) : '';
  if (!enriched.synopsis && wikiSynopsis) {
    enriched.synopsis = wikiSynopsis;
    enriched.filledFields.push('synopsis');
    enriched.sources.synopsis = 'Wikipédia PT-BR';
  }

  if (!enriched.mainHero) {
    const heroFromTitle = inferMainHero(`${cleanTitle} ${wikiSynopsis}`);
    if (heroFromTitle) {
      enriched.mainHero = heroFromTitle;
      enriched.filledFields.push('mainHero');
      enriched.sources.mainHero = 'Análise Local';
    }
  }

  if (!enriched.publisher || enriched.publisher === 'Outras') {
    const pub = inferPublisher(`${cleanTitle} ${wikiSynopsis}`);
    if (pub && pub !== 'Outras') {
      enriched.publisher = pub;
      enriched.filledFields.push('publisher');
      enriched.sources.publisher = 'Análise Local';
    }
  }

  enriched.filledFields = Array.from(new Set(enriched.filledFields));
  return enriched;
}


