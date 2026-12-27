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

export function inferMainHero(text = '') {
  const norm = normalizeText(text);
  if (!norm) return '';
  for (const h of HERO_PATTERNS) {
    if (h.match.some(m => norm.includes(m))) return h.name;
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

export function inferComicType(title = '', publisher = '') {
  const t = normalizeText(`${title} ${publisher}`);
  if (/\bbox\b/.test(t)) return 'Box';
  if (/\bomnibus\b/.test(t)) return 'Omnibus';
  if (/\b(manga|jbc|newpop|panini mangas|shonen|seinen|shojo|tomo)\b/.test(t)) return 'Mangá';
  if (/\b(encadernado|edicao definitiva|edicao absoluta|capa dura|hardcover|integral|deluxe)\b/.test(t)) return 'Encadernado';
  if (/\b(one-shot|one shot|volume unico|graphic novel)\b/.test(t)) return 'One-Shot';
  if (/\bminisserie\b/.test(t)) return 'Minissérie';
  if (/\bespecial\b/.test(t)) return 'Especial';
  if (/\bcolecao\b/.test(t)) return 'Coleção';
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
