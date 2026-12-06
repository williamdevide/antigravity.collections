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
 * Busca sinopse e resumo introdutório na Wikipédia PT-BR (REST Summary primeiro, Action API como fallback)
 */
async function fetchWikipediaSummaryPT(cleanTitle) {
  // 1. Tentar REST API Summary (leve e com menor chance de rate limit 429)
  const slugVariants = [
    cleanTitle,
    `${cleanTitle} (quadrinhos)`,
    `${cleanTitle} (banda desenhada)`
  ];

  for (const slug of slugVariants) {
    try {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 2500);
      const restUrl = `https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug.replace(/\s+/g, '_'))}`;
      const res = await fetch(restUrl, { signal: controller.signal });
      clearTimeout(tid);
      if (res.ok) {
        const data = await res.json();
        const extract = (data?.extract || '').trim();
        const type = (data?.type || '').toLowerCase();
        if (type !== 'disambiguation' && extract.length > 30) {
          return extract.slice(0, 750);
        }
      }
    } catch {}
  }

  // 2. Fallback Action API Search + Extracts
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 3000);
    const searchUrl = `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanTitle + ' quadrinhos')}&format=json&origin=*`;
    const searchRes = await fetch(searchUrl, { signal: controller.signal });
    clearTimeout(tid);
    if (!searchRes.ok) return '';

    const searchData = await searchRes.json();
    const pageTitle = searchData?.query?.search?.[0]?.title;
    if (!pageTitle) return '';

    const c3 = new AbortController();
    const t3 = setTimeout(() => c3.abort(), 3000);
    const extractUrl = `https://pt.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&titles=${encodeURIComponent(pageTitle)}&format=json&origin=*`;
    const exRes = await fetch(extractUrl, { signal: c3.signal });
    clearTimeout(t3);
    if (!exRes.ok) return '';

    const exData = await exRes.json();
    const pageObj = Object.values(exData?.query?.pages || {})[0];
    const extract = (pageObj?.extract || '').trim();
    return extract.length > 30 ? extract.slice(0, 750) : '';
  } catch {
    return '';
  }
}

/**
 * Busca online informações complementares de uma HQ (Ano, Editora, Herói e Sinopse) a partir do título.
 * Preenche ESTRITAMENTE apenas os campos que ainda estejam vazios em existingData.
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
    filledFields: []
  };

  // Se já tiver todos os campos principais preenchidos, não precisa buscar
  if (enriched.startYear && enriched.brazilPublisher && enriched.mainHero && enriched.synopsis) {
    return enriched;
  }

  // Consultas paralelas (Google Books + Wikipédia PT-BR + Open Library) para resposta rápida
  const googleBooksTask = (async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const query = `${cleanTitle} quadrinhos OR comic`;
      let res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5`, {
        signal: controller.signal
      });
      clearTimeout(timeout);

      let data = res.ok ? await res.json() : null;
      if (!data || !data.totalItems) {
        const c2 = new AbortController();
        const t2 = setTimeout(() => c2.abort(), 3000);
        const r2 = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(cleanTitle)}&maxResults=5`, {
          signal: c2.signal
        });
        clearTimeout(t2);
        if (r2.ok) data = await r2.json();
      }
      return Array.isArray(data?.items) ? data.items : [];
    } catch {
      return [];
    }
  })();

  const openLibraryTask = (async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const olRes = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(cleanTitle)}&limit=5`, {
        signal: controller.signal
      });
      clearTimeout(timeout);
      if (!olRes.ok) return [];
      const olData = await olRes.json();
      return Array.isArray(olData?.docs) ? olData.docs : [];
    } catch {
      return [];
    }
  })();

  const wikiTask = !enriched.synopsis ? fetchWikipediaSummaryPT(cleanTitle) : Promise.resolve('');

  const [gbRes, olRes, wikiRes] = await Promise.allSettled([googleBooksTask, openLibraryTask, wikiTask]);
  const gbItems = gbRes.status === 'fulfilled' ? gbRes.value : [];
  const olDocs = olRes.status === 'fulfilled' ? olRes.value : [];
  const wikiSynopsis = wikiRes.status === 'fulfilled' ? wikiRes.value : '';

  // 1. Aplicar achados do Google Books apenas onde está vazio
  for (const item of gbItems) {
    const info = item.volumeInfo || {};
    const itemTitle = info.title || '';
    const itemDesc = info.description || '';
    const fullText = `${itemTitle} ${info.subtitle || ''} ${itemDesc} ${(info.authors || []).join(' ')} ${info.publisher || ''}`;

    if (!enriched.synopsis && itemDesc && itemDesc.length > 20) {
      enriched.synopsis = itemDesc.replace(/<[^>]*>/g, '').trim();
      enriched.filledFields.push('synopsis');
    }
    if (!enriched.startYear && info.publishedDate) {
      const y = info.publishedDate.substring(0, 4);
      if (/^\d{4}$/.test(y)) {
        enriched.startYear = y;
        enriched.filledFields.push('startYear');
      }
    }
    if (!enriched.brazilPublisher && info.publisher) {
      enriched.brazilPublisher = info.publisher.trim();
      enriched.filledFields.push('brazilPublisher');
    }
    if (!enriched.mainHero) {
      const hero = inferMainHero(fullText);
      if (hero) {
        enriched.mainHero = hero;
        enriched.filledFields.push('mainHero');
      }
    }
    if (!enriched.publisher || enriched.publisher === 'Outras') {
      const pub = inferPublisher(fullText);
      if (pub && pub !== 'Outras') {
        enriched.publisher = pub;
        enriched.filledFields.push('publisher');
      }
    }
    if (!enriched.coverUrl && (info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail)) {
      const gCover = info.imageLinks.thumbnail || info.imageLinks.smallThumbnail;
      enriched.coverUrl = gCover.replace('http://', 'https://');
    }
  }

  // 2. Complementar com Open Library onde ainda estiver vazio
  if (olDocs.length > 0) {
    const doc = olDocs[0];
    if (!enriched.startYear && doc.first_publish_year) {
      enriched.startYear = String(doc.first_publish_year);
      enriched.filledFields.push('startYear');
    }
    if (!enriched.brazilPublisher && doc.publisher && doc.publisher.length > 0) {
      enriched.brazilPublisher = doc.publisher[0];
      enriched.filledFields.push('brazilPublisher');
    }
    if (!enriched.mainHero) {
      const textToInfer = `${doc.title || ''} ${(doc.subject || []).join(' ')} ${(doc.author_name || []).join(' ')}`;
      const hero = inferMainHero(textToInfer);
      if (hero) {
        enriched.mainHero = hero;
        enriched.filledFields.push('mainHero');
      }
    }
  }

  // 3. Se ainda faltar sinopse, usar resumo da Wikipédia PT-BR
  if (!enriched.synopsis && wikiSynopsis) {
    enriched.synopsis = wikiSynopsis;
    enriched.filledFields.push('synopsis');
  }

  // 4. Último fallback para Herói usando apenas o título
  if (!enriched.mainHero) {
    const heroFromTitle = inferMainHero(cleanTitle);
    if (heroFromTitle) {
      enriched.mainHero = heroFromTitle;
      enriched.filledFields.push('mainHero');
    }
  }

  if (!enriched.publisher) {
    enriched.publisher = inferPublisher(cleanTitle);
  }

  enriched.filledFields = Array.from(new Set(enriched.filledFields));
  return enriched;
}


