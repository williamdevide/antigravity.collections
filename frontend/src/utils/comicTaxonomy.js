/**
 * Taxonomia centralizada e retrocompatível para HQs, Mangás, Encadernados e Editoras BR.
 * Preserva integralmente todos os tipos e editoras legados (Mensal, Especial, Minissérie, Coleção,
 * Marvel, DC, Vertigo, Crossover, Outras) e adiciona o catálogo brasileiro completo.
 */

export const COMIC_TYPES = [
  'Mensal',
  'Especial',
  'Minissérie',
  'Coleção',
  'Mangá',
  'Encadernado',
  'Omnibus',
  'Box',
  'One-Shot'
];

export const PUBLISHERS = [
  'Marvel',
  'DC',
  'Vertigo',
  'Crossover',
  'Panini',
  'Panini Mangás',
  'JBC',
  'NewPOP',
  'Mythos',
  'Pipoca & Nanquim',
  'DarkSide',
  'Comix Zone',
  'Devir',
  'Conrad',
  'Abril',
  'Image',
  'Dark Horse',
  'MSP',
  'Outras'
];

export function normalizeText(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const HERO_PATTERNS = [
  { name: 'Homem-Aranha', match: ['homem-aranha', 'homem aranha', 'spider-man', 'spiderman', 'peter parker', 'miles morales', 'aranha'] },
  { name: 'Batman', match: ['batman', 'cavaleiro das trevas', 'bruce wayne', 'gotham', 'arkham', 'batgirl', 'asa noturna', 'nightwing'] },
  { name: 'Superman', match: ['superman', 'super-homem', 'clark kent', 'homem de aco', 'krypton'] },
  { name: 'X-Men', match: ['x-men', 'x men', 'mutantes', 'wolverine', 'logan', 'ciclope', 'magneto', 'xavier', 'tempestade'] },
  { name: 'Vingadores', match: ['vingadores', 'avengers', 'capitao america', 'homem de ferro', 'iron man', 'thor', 'hulk', 'viuva negra'] },
  { name: 'Demolidor', match: ['demolidor', 'daredevil', 'matt murdock'] },
  { name: 'Mulher-Maravilha', match: ['mulher-maravilha', 'mulher maravilha', 'wonder woman', 'diana prince'] },
  { name: 'Flash', match: ['flash', 'barry allen', 'wally west'] },
  { name: 'Lanterna Verde', match: ['lanterna verde', 'green lantern', 'hal jordan'] },
  { name: 'Liga da Justiça', match: ['liga da justica', 'justice league'] },
  { name: 'Deadpool', match: ['deadpool', 'wade wilson'] },
  { name: 'Quarteto Fantástico', match: ['quarteto fantastico', 'fantastic four'] },
  { name: 'Justiceiro', match: ['justiceiro', 'punisher', 'frank castle'] },
  { name: 'Sandman', match: ['sandman', 'morfeu', 'neil gaiman'] },
  { name: 'Constantine', match: ['constantine', 'hellblazer', 'brigada dos encapotados', 'trenchcoat brigade'] },
  { name: 'Darth Vader', match: ['darth vader', 'princesinha de vader', 'star wars'] },
  { name: 'Spawn', match: ['spawn', 'al simmons'] },
  { name: 'Coringa', match: ['coringa', 'joker'] },
  { name: 'Hellboy', match: ['hellboy', 'mike mignola'] },
  { name: 'Turma da Mônica', match: ['turma da monica', 'monica', 'cebolinha', 'cascao', 'magali', 'chico bento'] },
  { name: 'Tex', match: ['tex willer', 'tex ', 'zagor', 'dylan dog', 'martin mystere'] },
  { name: 'Terra-Média', match: ['hobbit', 'bilbo', 'senhor dos aneis', 'lord of the rings', 'tolkien', 'gandalf', 'silmarillion'] },
  { name: 'Will Eisner', match: ['will eisner', 'the spirit', 'nova york a vida na grande cidade', 'um contrato com deus', 'avenida dropsie'] },
  { name: 'Sin City', match: ['sin city', 'marv', 'hartigan'], wordBoundary: ['marv'] },
  { name: 'Watchmen', match: ['watchmen', 'rorschach', 'dr manhattan'] },
  { name: 'V de Vingança', match: ['v de vinganca', 'v for vendetta'] },
  { name: 'Maus', match: ['maus', 'art spiegelman'], wordBoundary: ['maus'] },
  { name: 'Persépolis', match: ['persepolis', 'marjane satrapi'] },
  { name: 'Asterix', match: ['asterix', 'obelix'] },
  { name: 'Tintim', match: ['tintim', 'tintin'] },
  { name: 'Mafalda', match: ['mafalda'] },
  { name: 'Calvin e Haroldo', match: ['calvin', 'haroldo'] },
  { name: 'Conan', match: ['conan'], wordBoundary: ['conan'] },
  { name: 'The Walking Dead', match: ['walking dead', 'mortos-vivos', 'rick grimes'] },
  { name: 'Invencível', match: ['invencivel', 'invincible'] },
  { name: 'Juiz Dredd', match: ['juiz dredd', 'judge dredd'] },
  { name: 'Scott Pilgrim', match: ['scott pilgrim'] },
  { name: 'Garfield', match: ['garfield'] },
  { name: 'Peanuts', match: ['snoopy', 'peanuts', 'charlie brown'] },
  { name: 'Cavaleiros do Zodíaco', match: ['cavaleiros do zodiaco', 'saint seiya'] },
  { name: 'Fullmetal Alchemist', match: ['fullmetal', 'edward elric'] },
  { name: 'Death Note', match: ['death note', 'light yagami'] },
  { name: 'Vagabond', match: ['vagabond', 'musashi'] },
  { name: 'Junji Ito', match: ['junji ito', 'uzumaki', 'tomie'] },
  { name: 'Naruto', match: ['naruto', 'boruto', 'sasuke'] },
  { name: 'One Piece', match: ['one piece', 'luffy', 'zoro'] },
  { name: 'Dragon Ball', match: ['dragon ball', 'goku', 'vegeta'] },
  { name: 'Berserk', match: ['berserk', 'guts', 'griffith'] },
  { name: 'Attack on Titan', match: ['attack on titan', 'shingeki', 'ataque dos titas'] },
  { name: 'Demon Slayer', match: ['demon slayer', 'kimetsu', 'tanjiro'] },
  { name: 'Chainsaw Man', match: ['chainsaw man', 'denji'] },
  { name: 'Jujutsu Kaisen', match: ['jujutsu kaisen', 'gojo', 'itadori'] },
  { name: 'Akira', match: ['akira', 'kaneda'] }
];

const GENERIC_AUTHOR_NAMES = new Set([
  'varios',
  'varios autores',
  'diversos',
  'diversos autores',
  'editora',
  'autor desconhecido',
  'desconhecido',
  'anonimo',
  'sem autor',
  'equipe',
  'coletivo',
  'n/a',
  'na',
  'staff'
]);

const AUTHOR_SUFFIX_TOKENS = new Set(['jr', 'jr.', 'sr', 'sr.', 'filho', 'neto', 'sobrinho', 'ii', 'iii', 'iv']);
const LOWERCASE_NAME_PARTICLES = new Set(['da', 'de', 'do', 'das', 'dos', 'e', 'van', 'von', 'la', 'le']);

function toTitleCaseIfUpper(name = '') {
  const letters = name.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  if (!letters || letters !== letters.toUpperCase()) return name;
  return name
    .toLowerCase()
    .split(/(\s+)/)
    .map((part, idx) => {
      if (!part.trim()) return part;
      if (/^[a-z]\.$/.test(part)) return part.toUpperCase();
      if (idx > 0 && LOWERCASE_NAME_PARTICLES.has(part)) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join('');
}

function cleanSingleAuthorName(raw = '') {
  let s = typeof raw === 'object' && raw !== null ? String(raw.name || '') : String(raw || '');
  s = s
    .replace(/[\(\[]\s*(?:autor(?:a)?|ilustrador(?:a)?|tradutor(?:a)?|roteir(?:o|ista)|arte|desenhos?|cores?|letras?|organizador(?:a)?|editor(?:a)?|pref[áa]cio|posf[áa]cio|capa)\s*[\)\]]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!s) return '';

  // Converte "SOBRENOME, NOME" em "Nome Sobrenome" (evitando sufixos como "Jr." ou "Filho")
  const commaParts = s.split(',');
  if (commaParts.length === 2) {
    const first = commaParts[0].trim();
    const second = commaParts[1].trim();
    const normSecond = normalizeText(second);
    if (first && second && !AUTHOR_SUFFIX_TOKENS.has(normSecond)) {
      s = `${second} ${first}`;
    }
  }

  s = toTitleCaseIfUpper(s.replace(/\s+/g, ' ').trim());
  const norm = normalizeText(s);
  if (!norm || norm.length < 2 || GENERIC_AUTHOR_NAMES.has(norm)) return '';
  return s;
}

/**
 * Formata o autor principal (aceita array ou string), limpa inversão "SOBRENOME, NOME"
 * e papéis editoriais, ignora nomes genéricos e trunca em 45 caracteres.
 */
export function formatPrimaryAuthor(authors) {
  if (!authors) return '';
  let items = [];
  if (Array.isArray(authors)) {
    items = authors;
  } else {
    const rawStr = String(authors).trim();
    if (!rawStr) return '';
    items = rawStr.split(/\s*[;/|]\s*/);
  }

  for (const item of items) {
    const cleaned = cleanSingleAuthorName(item);
    if (cleaned) return cleaned.slice(0, 45).trim();
  }
  return '';
}

/**
 * Extrai um título curto de fallback para mainHero (antes de subtítulos e sem sufixos editoriais),
 * truncado em 35 caracteres.
 */
export function extractShortFallbackTitle(title = '') {
  const original = String(title || '').slice(0, 250).replace(/\s+/g, ' ').trim();
  if (!original) return '';

  const beforeSub = original.split(/\s*[:–—]\s*|\s+-\s+/)[0].trim();
  let cleaned = beforeSub || original;

  const suffixRegex = /\s+(?:em\s+quadrinhos|graphic\s+novel|edi[çc][ãa]o\s+definitiva|volume\s+[úu]nico|capa\s+dura)\s*$/i;
  let prev;
  do {
    prev = cleaned;
    cleaned = cleaned.replace(suffixRegex, '').replace(/[\s:–—,\-•]+$/g, '').trim();
  } while (cleaned !== prev && cleaned.length > 0);

  const result = (cleaned || beforeSub || original).slice(0, 35).trim();
  return result;
}

export function isOneShotType(type = '') {
  const norm = normalizeText(type);
  return norm === 'one-shot' || norm === 'one shot';
}

function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function inferMainHero(text = '', options = {}) {
  const norm = normalizeText(text);
  if (norm) {
    const normFlat = norm.replace(/[:;,.!?()\[\]{}"'«»“”–—]+/g, ' ').replace(/\s+/g, ' ').trim();
    for (const h of HERO_PATTERNS) {
      const boundarySet = h.wordBoundary ? new Set(h.wordBoundary) : null;
      const matched = h.match.some((m) => {
        if (boundarySet?.has(m)) {
          return new RegExp(`\\b${escapeRegex(m)}\\b`).test(normFlat);
        }
        return norm.includes(m) || (m.includes(' ') && normFlat.includes(m));
      });
      if (matched) return h.name;
    }
  }

  if (options?.authors) {
    const primaryAuthor = formatPrimaryAuthor(options.authors);
    if (primaryAuthor) return primaryAuthor;
  }

  if (options?.fallbackTitle) {
    const shortTitle = extractShortFallbackTitle(options.fallbackTitle);
    if (shortTitle) return shortTitle;
  }

  return '';
}

const BRAZIL_PUBLISHER_PATTERNS = [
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
  { regex: /\bmauricio\s+de\s+sousa|\bmsp\b/i, name: 'MSP' },
  { regex: /\bharper\s*collins\b/i, name: 'HarperCollins' },
  { regex: /\bquadrinhos\s+na\s+cia\.?\b/i, name: 'Quadrinhos na Cia' },
  { regex: /\bcompanhia\s+das\s+letras\b/i, name: 'Companhia das Letras' },
  { regex: /\bintr[ií]nseca\b/i, name: 'Intrínseca' },
  { regex: /\b(?:editora\s+)?nemo\b/i, name: 'Nemo' },
  { regex: /\b(?:editora\s+)?veneta\b/i, name: 'Veneta' },
  { regex: /\bzarabatana(?:\s+books)?\b/i, name: 'Zarabatana' },
  { regex: /\bl\s*&\s*pm(?:\s+editores|\s+pocket)?\b/i, name: 'L&PM' },
  { regex: /\bwmf\s+martins\s+fontes\b/i, name: 'WMF Martins Fontes' },
  { regex: /\bmartins\s+fontes\b/i, name: 'Martins Fontes' },
  { regex: /\b(?:editora\s+)?mino\b/i, name: 'Mino' },
  { regex: /\b(?:editora\s+)?figura\b/i, name: 'Figura' },
  { regex: /\bskript(?:\s+editora)?\b/i, name: 'Skript' },
  { regex: /\b(?:editora\s+)?draco\b/i, name: 'Draco' },
  { regex: /\b(?:editora\s+)?record\b/i, name: 'Record' },
  { regex: /\b(?:editora\s+)?rocco\b/i, name: 'Rocco' },
  { regex: /\bsuma(?:\s+de\s+letras)?\b/i, name: 'Suma' },
  { regex: /\b(?:editora\s+)?todavia\b/i, name: 'Todavia' },
  { regex: /\b(?:editora\s+)?globo\b/i, name: 'Globo' },
  { regex: /\baleph\b/i, name: 'Aleph' },
  { regex: /\bbrainstore\b/i, name: 'Brainstore' },
  { regex: /\bsalvat\b/i, name: 'Salvat' },
  { regex: /\beaglemoss\b/i, name: 'Eaglemoss' },
  { regex: /\bebal\b/i, name: 'Ebal' }
];

export function inferBrazilPublisher(rawText = '') {
  const text = String(rawText || '').trim();
  if (!text) return '';
  for (const p of BRAZIL_PUBLISHER_PATTERNS) {
    if (p.regex.test(text)) return p.name;
  }
  return text.slice(0, 80);
}

/**
 * Infere a editora/selo principal do catálogo com base no título, sinopse e editora BR.
 */
export function inferPublisher(rawPublisher = '', title = '', synopsis = '') {
  const combined = normalizeText(`${rawPublisher} ${title} ${synopsis}`);
  const hasMarvel = /\b(marvel|homem-aranha|spider-man|vingadores|avengers|x-men|wolverine|demolidor|daredevil|deadpool|quarteto fantastico|hulk|thor)\b/.test(combined);
  const hasDC = /\b(dc comics|\bdc\b|batman|superman|mulher-maravilha|wonder woman|liga da justica|justice league|flash|lanterna verde|coringa)\b/.test(combined);

  if (combined.includes('crossover') || (hasMarvel && hasDC)) return 'Crossover';
  if (/\b(vertigo|sandman|hellblazer|constantine|preacher|transmetropolitan|encapotados|livros da magia)\b/.test(combined)) return 'Vertigo';
  if (hasMarvel) return 'Marvel';
  if (hasDC) return 'DC';

  const exactPubs = [
    ['panini mangas', 'Panini Mangás'],
    ['jbc', 'JBC'],
    ['newpop', 'NewPOP'],
    ['pipoca & nanquim', 'Pipoca & Nanquim'],
    ['pipoca e nanquim', 'Pipoca & Nanquim'],
    ['comix zone', 'Comix Zone'],
    ['darkside', 'DarkSide'],
    ['devir', 'Devir'],
    ['conrad', 'Conrad'],
    ['mythos', 'Mythos'],
    ['abril', 'Abril'],
    ['dark horse', 'Dark Horse'],
    ['image comics', 'Image'],
    ['image', 'Image'],
    ['mauricio de sousa', 'MSP'],
    ['turma da monica', 'MSP'],
    ['panini', 'Panini']
  ];
  for (const [needle, label] of exactPubs) {
    if (combined.includes(needle)) return label;
  }
  return 'Outras';
}

export function inferComicType(title = '', publisher = '', options = {}) {
  const t = normalizeText(`${title} ${publisher}`);
  if (/\bbox\b/.test(t)) return 'Box';
  if (/\bomnibus\b/.test(t)) return 'Omnibus';
  if (/\b(manga|jbc|newpop|panini mangas|shonen|seinen|shojo|tomo)\b/.test(t)) return 'Mangá';
  if (/\bminisserie\b/.test(t)) return 'Minissérie';
  if (/\bcolecao\b/.test(t)) return 'Coleção';

  if (options?.isIsbn === true && !options?.isPeriodic && !options?.hasExplicitIssue) {
    return 'One-Shot';
  }

  if (/\b(encadernado|edicao definitiva|edicao absoluta|capa dura|hardcover|integral|deluxe)\b/.test(t)) return 'Encadernado';
  if (/\b(one-shot|one shot|volume unico|graphic novel)\b/.test(t)) return 'One-Shot';
  if (/\bespecial\b/.test(t)) return 'Especial';
  return 'Mensal';
}

export function getPublisherBadgeClass(publisher = '') {
  const map = {
    'Marvel': 'bg-red-600/90 text-white',
    'DC': 'bg-blue-600/90 text-white',
    'Vertigo': 'bg-emerald-700/90 text-white',
    'Crossover': 'bg-gradient-to-r from-red-600 via-amber-500 to-blue-600 text-white',
    'Panini': 'bg-amber-600/90 text-white',
    'Panini Mangás': 'bg-orange-600/90 text-white',
    'JBC': 'bg-sky-700/90 text-white',
    'NewPOP': 'bg-rose-600/90 text-white',
    'Mythos': 'bg-stone-700/90 text-white',
    'Pipoca & Nanquim': 'bg-zinc-800 text-amber-200 border border-amber-500/40',
    'DarkSide': 'bg-neutral-900 text-red-400 border border-red-500/40',
    'Comix Zone': 'bg-teal-700/90 text-white',
    'Devir': 'bg-indigo-700/90 text-white',
    'Conrad': 'bg-cyan-800/90 text-white',
    'Abril': 'bg-yellow-600/90 text-neutral-950',
    'Image': 'bg-slate-700 text-white',
    'Dark Horse': 'bg-slate-800 text-white border border-slate-500/40',
    'MSP': 'bg-pink-600/90 text-white',
    'Outras': 'bg-slate-600 text-white'
  };
  return map[publisher] || 'bg-slate-600 text-white';
}
