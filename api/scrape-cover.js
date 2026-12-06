/**
 * Vercel Serverless Function: /api/scrape-cover
 * Robô híbrido de alta performance para busca e curadoria de capas de HQs:
 * 1. Panini Brasil oficial (panini.com.br) com priorização estrita de título exato
 * 2. Multi-Wiki Fandom internacional com tradução dinâmica via Wikipédia/Wikidata
 * 3. OpenLibrary fallback global
 */

const TITLE_MAP = {
  // DC Comics & Vertigo
  'a brigada dos encapotados': 'The Trenchcoat Brigade',
  'brigada dos encapotados': 'The Trenchcoat Brigade',
  'trenchcoat brigade': 'The Trenchcoat Brigade',
  'os livros da magia': 'The Books of Magic',
  'livros da magia': 'The Books of Magic',
  'patrulha do destino': 'Doom Patrol',
  'monstro do pantano': 'Swamp Thing',
  'monstro do pântano': 'Swamp Thing',
  'homem animal': 'Animal Man',
  'homem-animal': 'Animal Man',
  'esquadrao suicida': 'Suicide Squad',
  'esquadrão suicida': 'Suicide Squad',
  'novos titas': 'Teen Titans',
  'novos titãs': 'Teen Titans',
  'titas': 'Titans',
  'titãs': 'Titans',
  'asa noturna': 'Nightwing',
  'capuz vermelho': 'Red Hood',
  'mulher gato': 'Catwoman',
  'mulher-gato': 'Catwoman',
  'gaviao negro': 'Hawkman',
  'gavião negro': 'Hawkman',
  'mulher gaviao': 'Hawkgirl',
  'mulher gavião': 'Hawkgirl',
  'sociedade da justica': 'Justice Society of America',
  'sociedade da justiça': 'Justice Society of America',
  'legiao dos super-herois': 'Legion of Super-Heroes',
  'legião dos super-heróis': 'Legion of Super-Heroes',
  'aves de rapina': 'Birds of Prey',
  'fabulas': 'Fables',
  'fábulas': 'Fables',
  'hellblazer': 'John Constantine, Hellblazer',
  'sandman': 'The Sandman',
  'lucifer': 'Lucifer',
  'lúcifer': 'Lucifer',
  'preacher': 'Preacher',
  'transmetropolitan': 'Transmetropolitan',
  'y o ultimo homem': 'Y: The Last Man',
  'y o último homem': 'Y: The Last Man',
  'liga da justica': 'Justice League',
  'liga da justiça': 'Justice League',
  'mulher-maravilha': 'Wonder Woman',
  'mulher maravilha': 'Wonder Woman',
  'arqueiro verde': 'Green Arrow',
  'lanterna verde': 'Green Lantern',
  'a piada mortal': 'Batman: The Killing Joke',
  'o cavaleiro das trevas': 'Batman: The Dark Knight Returns',
  'cavaleiro das trevas': 'Batman: The Dark Knight Returns',
  'ano um': 'Batman: Year One',
  'o longo dia das bruxas': 'Batman: The Long Halloween',
  'a morte do superman': 'The Death of Superman',
  'o retorno do superman': 'The Return of Superman',
  'reino do amanha': 'Kingdom Come',
  'reino do amanhã': 'Kingdom Come',
  'ponto de ignicao': 'Flashpoint',
  'ponto de ignição': 'Flashpoint',
  'crise nas infinitas terras': 'Crisis on Infinite Earths',
  'crise infinita': 'Infinite Crisis',
  'crise final': 'Final Crisis',
  'asilo arkham': 'Arkham Asylum',

  // Star Wars & Jeffrey Brown
  'star wars a princesinha de vader': "Vader's Little Princess",
  'starwars a princesinha de vader': "Vader's Little Princess",
  'a princesinha de vader': "Vader's Little Princess",
  'princesinha de vader': "Vader's Little Princess",
  'star wars darth vader e filho': 'Darth Vader and Son',
  'starwars darth vader e filho': 'Darth Vader and Son',
  'darth vader e filho': 'Darth Vader and Son',
  'boa noite darth vader': 'Goodnight Darth Vader',
  'doutora aphra': 'Doctor Aphra',
  'star wars doutora aphra': 'Star Wars: Doctor Aphra',
  'imperio despedacado': 'Shattered Empire',
  'star wars imperio despedacado': 'Star Wars: Shattered Empire',

  // Marvel
  'homem-aranha': 'Spider-Man',
  'homem aranha': 'Spider-Man',
  'o espetacular homem-aranha': 'The Amazing Spider-Man',
  'o espetacular homem aranha': 'The Amazing Spider-Man',
  'vingadores': 'Avengers',
  'os vingadores': 'Avengers',
  'homem de ferro': 'Iron Man',
  'capitao america': 'Captain America',
  'capitão américa': 'Captain America',
  'quarteto fantastico': 'Fantastic Four',
  'quarteto fantástico': 'Fantastic Four',
  'demolidor': 'Daredevil',
  'novissima wolverine': 'All-New Wolverine',
  'novíssima wolverine': 'All-New Wolverine',
  'justiceiro': 'The Punisher',
  'o justiceiro': 'The Punisher',
  'gaviao arqueiro': 'Hawkeye',
  'gavião arqueiro': 'Hawkeye',
  'viuva negra': 'Black Widow',
  'viúva negra': 'Black Widow',
  'feiticeira escarlate': 'Scarlet Witch',
  'pantera negra': 'Black Panther',
  'cavaleiro da lua': 'Moon Knight',
  'motoqueiro fantasma': 'Ghost Rider',
  'guerra civil': 'Civil War',
  'guerras secretas': 'Secret Wars',
  'guerra secreta': 'Secret War',
  'desafio infinito': 'Infinity Gauntlet',
  'guerra infinita': 'Infinity War',
  'cruzada infinita': 'Infinity Crusade',
  'dinastia m': 'House of M',
  'velho logan': 'Old Man Logan',

  // Image & Outros
  'mortos-vivos': 'The Walking Dead',
  'os mortos vivos': 'The Walking Dead',
  'invencivel': 'Invincible',
  'invencível': 'Invincible',
  'tartarugas ninja': 'Teenage Mutant Ninja Turtles',
  'as tartarugas ninja': 'Teenage Mutant Ninja Turtles',
  'tio patinhas': 'Uncle Scrooge',
  'pato donald': 'Donald Duck'
};

const DYNAMIC_TITLE_CACHE = new Map();

function getEnglishTitle(title) {
  if (!title) return '';
  const norm = title.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[:\-]/g, ' ').replace(/\s+/g, ' ');
  if (TITLE_MAP[norm]) return TITLE_MAP[norm];
  if (DYNAMIC_TITLE_CACHE.has(norm)) return DYNAMIC_TITLE_CACHE.get(norm);
  for (const [k, v] of Object.entries(TITLE_MAP)) {
    if (norm.includes(k)) return v;
  }
  return title;
}

async function resolveEnglishTitle(title) {
  if (!title) return '';
  const syncMatch = getEnglishTitle(title);
  if (syncMatch && syncMatch !== title) {
    return syncMatch;
  }

  const norm = title.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[:\-]/g, ' ').replace(/\s+/g, ' ');
  if (DYNAMIC_TITLE_CACHE.has(norm)) {
    return DYNAMIC_TITLE_CACHE.get(norm);
  }

  try {
    const cleanSearch = title.replace(/\b(especial|minisserie|minissérie|colecao|coleção|mensal|hq|livro|edicao|edição|vol(?:ume|\.)?\s*\d+)\b/gi, '').trim();
    const searchUrl = `https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanSearch || title)}&format=json`;
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2500);
    const searchResp = await fetch(searchUrl, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    clearTimeout(tid);

    if (searchResp.ok) {
      const searchData = await searchResp.json();
      const topPage = searchData?.query?.search?.[0]?.title;
      if (topPage) {
        const langUrl = `https://pt.wikipedia.org/w/api.php?action=query&prop=langlinks&lllang=en&titles=${encodeURIComponent(topPage)}&format=json`;
        const lController = new AbortController();
        const lTid = setTimeout(() => lController.abort(), 2500);
        const langResp = await fetch(langUrl, { signal: lController.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
        clearTimeout(lTid);

        if (langResp.ok) {
          const langData = await langResp.json();
          const pages = langData?.query?.pages || {};
          const pageObj = Object.values(pages)[0];
          const engLink = pageObj?.langlinks?.[0]?.['*'];
          if (engLink) {
            const cleanedEng = engLink.replace(/\s*\((?:comics|comic\s+book|limited\s+series|character|graphic\s+novel)\)$/i, '').trim();
            DYNAMIC_TITLE_CACHE.set(norm, cleanedEng);
            return cleanedEng;
          }
        }
      }
    }
  } catch {}

  DYNAMIC_TITLE_CACHE.set(norm, title);
  return title;
}

function matchIssueNumber(title, comicOrIssue, maybeIssue) {
  const comicName = maybeIssue !== undefined ? comicOrIssue : '';
  const issueNum = maybeIssue !== undefined ? maybeIssue : comicOrIssue;

  if (!title) return false;
  const num = parseInt(issueNum, 10);
  if (isNaN(num)) return false;

  const normTitle = title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const normComic = comicName ? comicName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';

  if (normComic) {
    const stopWords = new Set(['star', 'wars', 'starwars', 'the', 'hq', 'revista', 'livro', 'edicao', 'especial', 'volume', 'comic', 'comics', 'marvel', 'dc', 'de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'e', 'em', 'para', 'com']);
    const comicWords = normComic.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !stopWords.has(w));
    if (comicWords.length > 0) {
      const engMapped = getEnglishTitle(normComic).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const engWords = engMapped.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !stopWords.has(w));
      const hasMatch = comicWords.some(w => normTitle.includes(w)) || engWords.some(w => normTitle.includes(w));
      if (!hasMatch) {
        return false;
      }
    }
  }

  const withoutYears = normTitle.replace(/\b(19\d{2}|20[0-3]\d)\b/g, ' ');

  const fandomVolMatch = withoutYears.match(/\bvol(?:ume|\.)?\s+(\d+)\s+(\d+)\b/i);
  if (fandomVolMatch) {
    const pageIssue = parseInt(fandomVolMatch[2], 10);
    return pageIssue === num;
  }

  const volMatch = withoutYears.match(/\bvol(?:ume|\.)?\s*(\d+)\b/i);
  if (volMatch && parseInt(volMatch[1], 10) === num) {
    return true;
  }

  const withoutVol = withoutYears.replace(/\bvol(?:ume|\.)?\s*\d+\b/gi, ' ');
  const standaloneNumbers = [...withoutVol.matchAll(/\b0*(\d+)\b/g)].map(m => parseInt(m[1], 10));

  if (standaloneNumbers.length > 0) {
    return standaloneNumbers.includes(num);
  }

  if (num === 1 && standaloneNumbers.length === 0 && !volMatch) {
    return true;
  }

  return false;
}

function scoreCandidate(candidate, cleanTitle, issueNum, prefSeries) {
  const normCandidate = (candidate.title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const normComic = (cleanTitle || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const engMapped = getEnglishTitle(cleanTitle).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  let score = (candidate.volume ? candidate.volume * 10000 : (candidate.source?.includes('Panini') ? 120000 : 0)) + (candidate.year || 1990);

  const cleanEng = engMapped.replace(/^(the|a|an|o|a|os|as)\s+/i, '');
  const cleanCand = normCandidate.replace(/^(the|a|an|o|a|os|as)\s+/i, '');

  if (normCandidate === engMapped || normCandidate === normComic) {
    score += 500000;
  } else if (cleanCand.includes(cleanEng) || cleanEng.includes(cleanCand) || normCandidate.includes(engMapped) || engMapped.includes(normCandidate)) {
    score += 450000;
  }

  // Bônus massivo para correspondência exata do título base (evita spinoffs como Novíssima Wolverine para Wolverine)
  const normS = cleanTitle.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const baseTitle = normCandidate.replace(/\s*\(\d{4}\).*$/, '').replace(/\s+vol(?:ume|\.)?\s*\d+.*$/i, '').trim();
  if (baseTitle === normS || normCandidate.startsWith(normS + ' ') || normCandidate.startsWith(normS + '(')) {
    score += 600000;
  }

  // Bônus prioritário para candidato com número de edição explícito correspondente à edição pesquisada
  const num = parseInt(issueNum, 10);
  const withoutYears = normCandidate.replace(/\b(19\d{2}|20[0-3]\d)\b/g, ' ');
  const hasExplicitVolIssue = withoutYears.match(new RegExp(`\\bvol(?:ume|\\.)?\\s*\\d+\\s+0*${num}\\b`, 'i'));
  const hasExplicitNumber = withoutYears.match(new RegExp(`\\b0*${num}\\b`));
  if (hasExplicitVolIssue || hasExplicitNumber) {
    score += 500000;
  }

  // Penalização rigorosa para capas variantes de revendedores, páginas de equipes/universos e URLs variantes
  const urlLower = (candidate.coverUrl || '').toLowerCase();
  const candPlusUrl = `${normCandidate} ${urlLower}`;
  if (candPlusUrl.includes('variant') || candPlusUrl.includes('exclusive') || candPlusUrl.includes('homage') || candPlusUrl.includes('textless') || candPlusUrl.includes('trailer') || candPlusUrl.includes('portada alternativa') || candPlusUrl.includes('capa variante')) {
    score -= 450000;
  }
  if (normCandidate.includes('universe') || normCandidate.includes('earth') || normCandidate.includes('character')) {
    score -= 300000;
  }

  // Bônus / penalidade de domínio confiável para capas brasileiras e oficiais
  const trustedDomains = [
    'd14d9vp3wdof84.cloudfront.net',
    'panini.com.br',
    'comix.com.br',
    'rika.vtexassets.com',
    'guiadosquadrinhos.com',
    'universohq.com',
    'maniadegibi.com',
    'm.media-amazon.com',
    'static.wikia.nocookie.net',
    'books.google.com'
  ];
  if (trustedDomains.some(d => urlLower.includes(d))) {
    score += 150000;
  }
  // Prioridade adicional para capas brasileiras em PT-BR quando buscando edições nacionais
  if (
    urlLower.includes('panini.com.br') ||
    urlLower.includes('d14d9vp3wdof84.cloudfront.net') ||
    urlLower.includes('guiadosquadrinhos.com') ||
    urlLower.includes('universohq.com') ||
    urlLower.includes('comix.com.br') ||
    urlLower.includes('rika.vtexassets.com') ||
    urlLower.includes('maniadegibi.com') ||
    normCandidate.includes('panini')
  ) {
    score += 180000;
  }
  if (
    urlLower.includes('olx.com.br') ||
    urlLower.includes('enjoei.com.br') ||
    normCandidate.includes('lote') ||
    normCandidate.includes('usado') ||
    normCandidate.includes('raro') ||
    normCandidate.includes('colecao com ')
  ) {
    score -= 80000;
  }

  if ((normComic.includes('princesinha') || engMapped.includes('princess')) && normCandidate.includes('princess')) {
    score += 200000;
  }
  if ((normComic.includes('filho') || engMapped.includes('son')) && normCandidate.includes('son')) {
    score += 200000;
  }

  const itemSrc = (candidate.source || '').toLowerCase();
  if (prefSeries?.source && itemSrc.includes(prefSeries.source.toLowerCase())) score += 350000;
  if (prefSeries?.year && candidate.year === prefSeries.year) score += 450000;
  if (prefSeries?.volume && candidate.volume === prefSeries.volume) score += 350000;

  return score;
}

function getRelevantWikis(title, publisher) {
  const normTitle = (title || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const normPub = (publisher || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const wikis = [];

  if (normTitle.includes('star') || normTitle.includes('wars') || normTitle.includes('vader') || 
      normTitle.includes('jedi') || normTitle.includes('sith') || normTitle.includes('yoda') || 
      normTitle.includes('mandalorian') || normTitle.includes('aphra') || normPub.includes('star')) {
    wikis.push('starwars');
  }

  if (normPub.includes('dc') || normPub.includes('vertigo') || normTitle.includes('batman') || 
      normTitle.includes('superman') || normTitle.includes('coringa') || normTitle.includes('joker') || 
      normTitle.includes('flash') || normTitle.includes('lantern') || normTitle.includes('mulher-maravilha') || 
      normTitle.includes('wonder woman') || normTitle.includes('justica') || normTitle.includes('justice') ||
      normTitle.includes('encapotados') || normTitle.includes('trenchcoat') || normTitle.includes('constantine') ||
      normTitle.includes('hellblazer') || normTitle.includes('sandman') || normTitle.includes('magia')) {
    wikis.push('dc');
  }

  if (normPub.includes('image') || normTitle.includes('spawn') || normTitle.includes('invincible') || 
      normTitle.includes('invencivel') || normTitle.includes('walking dead') || normTitle.includes('saga')) {
    wikis.push('imagecomics');
  }

  if (normPub.includes('dark horse') || normTitle.includes('hellboy') || normTitle.includes('sin city') || 
      normTitle.includes('conan') || normTitle.includes('umbrella')) {
    wikis.push('darkhorse');
  }

  if (normPub.includes('disney') || normPub.includes('abril') || normTitle.includes('patinhas') || 
      normTitle.includes('donald') || normTitle.includes('mickey') || normTitle.includes('ducktales')) {
    wikis.push('disney');
  }

  if (normPub.includes('marvel') || normTitle.includes('aranha') || normTitle.includes('spider') || 
      normTitle.includes('wolverine') || normTitle.includes('x-men') || normTitle.includes('vingadores') || 
      normTitle.includes('avengers') || normTitle.includes('hulk') || normTitle.includes('thor') || 
      normTitle.includes('ferro') || normTitle.includes('capitao')) {
    wikis.push('marvel');
  }

  if (normPub.includes('crossover')) {
    wikis.push('marvel', 'dc');
  }

  if (normPub.includes('dc') || normPub.includes('vertigo')) {
    if (!wikis.includes('dc')) wikis.unshift('dc');
    else {
      const idx = wikis.indexOf('dc');
      if (idx > 0) {
        wikis.splice(idx, 1);
        wikis.unshift('dc');
      }
    }
  }

  if (!wikis.includes('starwars')) wikis.push('starwars');
  if (!wikis.includes('marvel')) wikis.push('marvel');
  if (!wikis.includes('dc')) wikis.push('dc');
  if (!wikis.includes('imagecomics')) wikis.push('imagecomics');
  if (!wikis.includes('darkhorse')) wikis.push('darkhorse');

  return wikis;
}

function getWikiLabel(wiki) {
  switch (wiki) {
    case 'starwars': return 'Star Wars Fandom (Wookieepedia)';
    case 'marvel': return 'Marvel Fandom';
    case 'dc': return 'DC Fandom';
    case 'imagecomics': return 'Image Comics Fandom';
    case 'darkhorse': return 'Dark Horse Fandom';
    case 'disney': return 'Disney Fandom';
    default: return `${wiki.toUpperCase()} Fandom`;
  }
}

// Cache em memória de sessão para respostas instantâneas
const COVER_CACHE = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function getCachedCoverResult(cacheKey) {
  const entry = COVER_CACHE.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    COVER_CACHE.delete(cacheKey);
    return null;
  }
  return entry.data;
}

function setCachedCoverResult(cacheKey, data) {
  if (COVER_CACHE.size > 300) {
    const firstKey = COVER_CACHE.keys().next().value;
    if (firstKey) COVER_CACHE.delete(firstKey);
  }
  COVER_CACHE.set(cacheKey, { timestamp: Date.now(), data });
}

/**
 * Busca Direta e Paralela no site da Panini Brasil (panini.com.br) com timeout curto (2.2s)
 */
export async function searchPaniniBrasil(title, issueNum, rejectedUrls = [], returnAll = false, prefSeries = null) {
  const issueStr = String(issueNum || '1').trim();
  const issuePad = issueStr.padStart(2, '0');

  const queries = Array.from(new Set([
    `${title} ${issuePad}`,
    `${title} ${issueStr}`
  ]));

  const allFound = [];
  const seenUrls = new Set();

  const fetchQuery = async (q) => {
    try {
      const url = `https://panini.com.br/catalogsearch/result/?q=${encodeURIComponent(q)}`;
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 2200);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
        }
      });
      clearTimeout(tid);
      if (!res.ok) return [];
      const html = await res.text();
      if (!html) return [];

      const items = [...html.matchAll(/<li[^>]*class=["'][^"']*product-item[^"']*["'][^>]*>([\s\S]*?)<\/li>/gi)];
      const found = [];
      for (const item of items) {
        const content = item[1];
        const titleMatch = content.match(/class=["'][^"']*product-item-link[^"']*["'][^>]*>\s*([\s\S]*?)\s*<\/a>/i);
        const prodTitle = titleMatch ? titleMatch[1].trim().replace(/\s+/g, ' ') : '';
        const imgMatch = content.match(/<img[^>]*class=["'][^"']*product-image-photo[^"']*["'][^>]*src=["']([^"']+)["']/i) ||
                         content.match(/<img[^>]*src=["']([^"']+)["']/i);
        let imgUrl = imgMatch ? imgMatch[1] : '';

        if (imgUrl && prodTitle) {
          if (!matchIssueNumber(prodTitle, title, issueNum)) continue;
          imgUrl = imgUrl.replace(/&amp;/g, '&');
          if (imgUrl.includes('-S170-')) imgUrl = imgUrl.replace('-S170-', '-S300-');
          if (imgUrl.includes('/media/catalog/product/')) imgUrl = imgUrl.split('?')[0];

          const yearMatch = prodTitle.match(/\b(20[0-2][0-9]|19[5-9][0-9])\b/);
          const parsedYear = yearMatch ? parseInt(yearMatch[1], 10) : 2020;

          found.push({
            title: prodTitle,
            coverUrl: imgUrl,
            source: 'Panini Brasil (panini.com.br)',
            year: parsedYear
          });
        }
      }
      return found;
    } catch {
      return [];
    }
  };

  const results = await Promise.allSettled(queries.map(fetchQuery));
  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const item of r.value) {
        if (!rejectedUrls.includes(item.coverUrl) && !seenUrls.has(item.coverUrl)) {
          seenUrls.add(item.coverUrl);
          allFound.push(item);
        }
      }
    }
  }

  if (allFound.length > 0) {
    allFound.sort((a, b) => scoreCandidate(b, title, issueNum, prefSeries) - scoreCandidate(a, title, issueNum, prefSeries));
    return returnAll ? allFound : allFound[0];
  }

  return returnAll ? [] : null;
}

/**
 * Busca Rápida no Bing Imagens (Filtro Retrato) para encontrar capas oficiais brasileiras e internacionais em ~500ms
 */
export async function searchBingImagesCovers(title, issueNum, publisher = '', brazilPublisher = '', rejectedUrls = [], prefSeries = null, returnAll = true) {
  const cleanTitle = String(title || '').trim();
  const issueStr = String(issueNum || '1').trim();
  const issuePad = issueStr.padStart(2, '0');
  const num = parseInt(issueStr, 10);

  const pubHint = brazilPublisher
    ? brazilPublisher
    : (['marvel', 'dc', 'vertigo'].includes((publisher || '').toLowerCase()) ? 'panini' : '');

  const queries = [];
  if (num === 1) {
    queries.push(`capa hq "${cleanTitle}" "${issuePad}" ${pubHint}`.trim());
    queries.push(`capa hq "${cleanTitle}" ${pubHint}`.trim());
  } else {
    queries.push(`capa hq "${cleanTitle}" "${issuePad}" ${pubHint}`.trim());
    queries.push(`"${cleanTitle}" #${issueStr} comic cover ${publisher === 'Crossover' ? '' : publisher}`.trim());
  }

  const uniqueQueries = Array.from(new Set(queries)).slice(0, 2);
  const allFound = [];
  const seenUrls = new Set();

  const fetchBing = async (q) => {
    try {
      const url = `https://www.bing.com/images/search?q=${encodeURIComponent(q)}&qft=+filterui:aspect-tall&form=HDRSC2`;
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
        }
      });
      clearTimeout(tid);
      if (!res.ok) return [];
      const html = await res.text();
      if (!html) return [];

      const blocks = [...html.matchAll(/m="{([^"]+?)}"/g)].map(m => {
        try {
          const decoded = m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
          return JSON.parse('{' + decoded + '}');
        } catch {
          return null;
        }
      }).filter(Boolean);

      const candidates = [];
      for (const b of blocks.slice(0, 20)) {
        const imgUrl = (b.murl || '').trim();
        const rawTitle = (b.t || '').trim();
        if (!imgUrl || !imgUrl.startsWith('http')) continue;
        if (imgUrl.endsWith('.svg') || imgUrl.includes('favicon') || imgUrl.includes('logo')) continue;

        const checkTitle = rawTitle || `${cleanTitle} ${issuePad}`;
        if (!matchIssueNumber(checkTitle, cleanTitle, issueNum)) {
          // Fallback: aceitar se URL contiver o nome e o número da edição explicitamente
          const normUrl = imgUrl.toLowerCase();
          const hasNumInUrl = new RegExp(`(?:^|[^0-9])0*${num}(?:[^0-9]|$)`).test(normUrl);
          if (!hasNumInUrl || !rawTitle.toLowerCase().includes(cleanTitle.toLowerCase().split(' ')[0])) {
            continue;
          }
        }

        const yearMatch = (rawTitle + ' ' + imgUrl).match(/\b(20[0-2][0-9]|19[5-9][0-9])\b/);
        const yr = yearMatch ? parseInt(yearMatch[1], 10) : 2022;

        let sourceHost = 'Web Imagens';
        try {
          const host = new URL(b.purl || imgUrl).hostname.replace(/^www\./, '');
          sourceHost = `Web (${host})`;
        } catch {}

        candidates.push({
          title: rawTitle || `${cleanTitle} #${issuePad}`,
          coverUrl: imgUrl,
          year: yr,
          source: sourceHost
        });
      }
      return candidates;
    } catch {
      return [];
    }
  };

  const results = await Promise.allSettled(uniqueQueries.map(fetchBing));
  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const item of r.value) {
        if (!rejectedUrls.includes(item.coverUrl) && !seenUrls.has(item.coverUrl)) {
          seenUrls.add(item.coverUrl);
          allFound.push(item);
        }
      }
    }
  }

  if (allFound.length > 0) {
    allFound.sort((a, b) => scoreCandidate(b, cleanTitle, issueNum, prefSeries) - scoreCandidate(a, cleanTitle, issueNum, prefSeries));
    return returnAll ? allFound : allFound[0];
  }
  return returnAll ? [] : null;
}

/**
 * Busca rápida no Google Books (ótimo para encadernados, livros e edições nacionais)
 */
async function searchGoogleBooksCovers(title, issueNum, rejectedUrls = [], prefSeries = null) {
  const cleanTitle = String(title || '').trim();
  try {
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(cleanTitle + ' quadrinhos')}&maxResults=6`, {
      signal: controller.signal
    });
    clearTimeout(tid);
    if (!res.ok) return [];
    const data = await res.json();
    const found = [];
    for (const item of (data?.items || [])) {
      const info = item.volumeInfo || {};
      let cover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
      if (!cover) continue;
      cover = cover.replace('http://', 'https://');
      if (rejectedUrls.includes(cover)) continue;
      if (!matchIssueNumber(info.title || cleanTitle, cleanTitle, issueNum)) continue;
      const yr = info.publishedDate ? parseInt(info.publishedDate.substring(0, 4), 10) : 2018;
      found.push({
        title: info.title || cleanTitle,
        coverUrl: cover,
        year: isNaN(yr) ? 2018 : yr,
        source: 'Google Books'
      });
    }
    return found;
  } catch {
    return [];
  }
}

/**
 * Busca Paralela no Fandom MediaWiki (limitado às 2 wikis mais relevantes)
 */
async function searchFandom(title, issueNum, publisher, rejectedUrls = [], returnAll = false, prefSeries = null) {
  const cleanTitle = String(title).trim();
  const engTitle = await resolveEnglishTitle(cleanTitle);
  const issueStr = String(issueNum);
  const wikis = getRelevantWikis(cleanTitle, publisher).slice(0, 2);

  const titleVariants = Array.from(new Set(
    [engTitle, cleanTitle].flatMap(t => {
      if (!t) return [];
      const noArt = t.replace(/^(the|a|an|o|a|os|as)\s+/i, '').trim();
      return noArt && noArt !== t ? [t, noArt] : [t];
    })
  ));

  const queryWiki = async (wiki) => {
    const wikiLabel = getWikiLabel(wiki);
    const found = [];
    const seenLocal = new Set();

    const directTitles = [];
    for (const tv of titleVariants) {
      for (let v = 8; v >= 1; v--) {
        directTitles.push(`${tv.replace(/\s+/g, '_')}_Vol_${v}_${issueStr}`);
      }
      if (issueStr === '1') directTitles.push(tv.replace(/\s+/g, '_'));
    }

    const directReq = (async () => {
      try {
        const titlesUrl = `https://${wiki}.fandom.com/api.php?action=query&format=json&titles=${encodeURIComponent(directTitles.slice(0, 45).join('|'))}&prop=pageimages|info&piprop=original|thumbnail&pithumbsize=600&origin=*`;
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 2200);
        const resp = await fetch(titlesUrl, { signal: controller.signal });
        clearTimeout(tid);
        if (!resp.ok) return [];
        const data = await resp.json();
        const list = [];
        for (const p of Object.values(data?.query?.pages || {}).filter(x => !x.missing)) {
          const url = p.original?.source || p.thumbnail?.source;
          if (!url || !matchIssueNumber(p.title, cleanTitle, issueNum)) continue;
          const volMatch = p.title.match(/\bVol(?:ume|\.)?\s*(\d+)\b/i);
          const vol = volMatch ? parseInt(volMatch[1], 10) : 1;
          const cbYearMatch = url.match(/[?&]cb=(20[0-2][0-9]|19[5-9][0-9])/);
          const yr = cbYearMatch ? parseInt(cbYearMatch[1], 10) : 2020;
          list.push({ title: p.title, coverUrl: url, year: yr, volume: vol, source: wikiLabel });
        }
        return list;
      } catch {
        return [];
      }
    })();

    const mainVariant = titleVariants[0] || cleanTitle;
    const searchQuery = issueStr === '1' ? mainVariant : `${mainVariant} ${issueStr}`;
    const searchReq = (async () => {
      try {
        const fandomUrl = `https://${wiki}.fandom.com/api.php?action=query&format=json&generator=search&gsrsearch=${encodeURIComponent(searchQuery)}&gsrlimit=10&prop=pageimages|extracts|info&piprop=original|thumbnail&pithumbsize=600&origin=*`;
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 2200);
        const fResp = await fetch(fandomUrl, { signal: controller.signal });
        clearTimeout(tid);
        if (!fResp.ok) return [];
        const fData = await fResp.json();
        const list = [];
        for (const p of Object.values(fData?.query?.pages || {})) {
          const url = p.original?.source || p.thumbnail?.source;
          if (!url || !matchIssueNumber(p.title, cleanTitle, issueNum)) continue;
          const volMatch = p.title.match(/\bVol(?:ume|\.)?\s*(\d+)\b/i);
          const vol = volMatch ? parseInt(volMatch[1], 10) : 1;
          const cbYearMatch = url.match(/[?&]cb=(20[0-2][0-9]|19[5-9][0-9])/);
          const textYearMatch = (p.title + ' ' + (p.extract || '')).match(/\b(20[0-2][0-9]|19[5-9][0-9])\b/);
          const yr = cbYearMatch ? parseInt(cbYearMatch[1], 10) : (textYearMatch ? parseInt(textYearMatch[1], 10) : 2015);
          list.push({ title: p.title, coverUrl: url, year: yr, volume: vol, source: wikiLabel });
        }
        return list;
      } catch {
        return [];
      }
    })();

    const [dRes, sRes] = await Promise.allSettled([directReq, searchReq]);
    for (const r of [dRes, sRes]) {
      if (r.status === 'fulfilled') {
        for (const item of r.value) {
          if (!seenLocal.has(item.coverUrl)) {
            seenLocal.add(item.coverUrl);
            found.push(item);
          }
        }
      }
    }
    return found;
  };

  const wikiResults = await Promise.allSettled(wikis.map(queryWiki));
  const allCandidates = [];
  const seenUrls = new Set();

  for (const wr of wikiResults) {
    if (wr.status === 'fulfilled') {
      for (const item of wr.value) {
        if (!rejectedUrls.includes(item.coverUrl) && !seenUrls.has(item.coverUrl)) {
          seenUrls.add(item.coverUrl);
          allCandidates.push(item);
        }
      }
    }
  }

  if (allCandidates.length > 0) {
    allCandidates.sort((a, b) => scoreCandidate(b, cleanTitle, issueNum, prefSeries) - scoreCandidate(a, cleanTitle, issueNum, prefSeries));
    return returnAll ? allCandidates : allCandidates[0];
  }

  return returnAll ? [] : null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { title, issue, publisher, rejected, prefYear, prefVol, prefSource, all, brazilPub } = req.query;

  if (!title || !issue) {
    return res.status(400).json({ error: 'Parâmetros "title" e "issue" são obrigatórios.' });
  }

  const returnAll = all === 'true' || all === '1';
  const rejectedUrls = rejected ? String(rejected).split(',').filter(Boolean) : [];
  const prefSeries = (prefYear || prefVol || prefSource) ? {
    year: prefYear ? parseInt(prefYear, 10) : null,
    volume: prefVol ? parseInt(prefVol, 10) : null,
    source: prefSource || null
  } : null;

  const cacheKey = `${String(title).trim().toLowerCase()}|${issue}|${publisher || ''}|${brazilPub || ''}|${returnAll}`;
  const cached = rejectedUrls.length === 0 ? getCachedCoverResult(cacheKey) : null;
  if (cached) {
    return res.json(cached);
  }

  try {
    // Dispara TODAS as fontes em paralelo para latência total de ~1s a 2.5s
    const [paniniRes, bingRes, fandomRes, gbRes] = await Promise.allSettled([
      searchPaniniBrasil(title, issue, rejectedUrls, true, prefSeries),
      searchBingImagesCovers(title, issue, publisher, brazilPub, rejectedUrls, prefSeries, true),
      searchFandom(title, issue, publisher, rejectedUrls, true, prefSeries),
      searchGoogleBooksCovers(title, issue, rejectedUrls, prefSeries)
    ]);

    const rawList = [
      ...(paniniRes.status === 'fulfilled' && Array.isArray(paniniRes.value) ? paniniRes.value : []),
      ...(bingRes.status === 'fulfilled' && Array.isArray(bingRes.value) ? bingRes.value : []),
      ...(fandomRes.status === 'fulfilled' && Array.isArray(fandomRes.value) ? fandomRes.value : []),
      ...(gbRes.status === 'fulfilled' && Array.isArray(gbRes.value) ? gbRes.value : [])
    ];

    const seenUrls = new Set();
    const combined = [];
    for (const item of rawList) {
      if (item && item.coverUrl && !seenUrls.has(item.coverUrl) && !rejectedUrls.includes(item.coverUrl)) {
        seenUrls.add(item.coverUrl);
        combined.push(item);
      }
    }

    combined.sort((a, b) => scoreCandidate(b, title, issue, prefSeries) - scoreCandidate(a, title, issue, prefSeries));

    if (combined.length > 0) {
      const payload = {
        found: true,
        coverUrl: combined[0].coverUrl,
        source: combined[0].source,
        year: combined[0].year,
        title: combined[0].title,
        candidates: returnAll ? combined : combined.slice(0, 5)
      };
      if (rejectedUrls.length === 0) {
        setCachedCoverResult(cacheKey, payload);
      }
      return res.json(payload);
    }

    return res.json({ found: false, message: 'Nenhuma capa encontrada.' });
  } catch (err) {
    console.error('Erro no handler /api/scrape-cover:', err);
    return res.status(500).json({ error: 'Erro interno ao buscar capa.' });
  }
}
