// ═══════════════════════════════════════════════════════════════
// SSR ET DATE D'UN SCÉNARIO — ce que la fiche change à la carte
// Le texte de la fiche (couche texte du PDF, sinon OCR de toute la page)
// est analysé :
// - la date (« NEAR ORSHA, RUSSIA, 12 July 1944: ») donne le mois, posé
//   dans le menu Month des options de base de Terrain SSR. Comme dans
//   VASL, le mois règle seul les vergers (hors saison de novembre à mars)
//   et les céréales (en saison de juin à septembre, champs labourés en
//   avril-mai, absentes d'octobre à mars) ;
// - les SSR (section « SCENARIO SPECIAL RULES » jusqu'à « AFTERMATH »),
//   règle par règle : neige, boue, constructions, routes, ponts, murs et
//   haies, cours d'eau, rizières, collines, OSC (vergers / shellholes /
//   crags), PTO / DTO, transformations « All X are Y », et overlays à
//   poser (« Overlay X6 on 3Y6-Y7 »). Une SSR prime sur la date.
// Chaque effet garde la SSR qui l'a donné, pour le message à l'écran.
// Une SSR qui parle de terrain sans être comprise est signalée « à
// vérifier » : rien n'est inventé.
// Le résultat est appliqué dans le dialogue des boards (js/ob-panneau.js),
// par l'éditeur de Terrain SSR, comme un joueur qui coche puis Apply.
// Fonctions pures (sauf lireTexte, OCR) : testables sous Node.
// ═══════════════════════════════════════════════════════════════
const obSsr = (() => {

// ── Texte ───────────────────────────────────────────────────────
// Texte remis à plat : césures de fin de ligne recollées, tirets et
// apostrophes unifiés, chiffres mal lus dans les mots corrigés.
function normaliser(t){
  return String(t || '')
    .replace(/[‐-―−]/g, '-')
    .replace(/[‘’‛`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/([a-z])-\s*\n\s*([a-z])/g, '$1$2')     // césure
    .replace(/[ \t]+/g, ' ')
    .replace(/\r/g, '');
}
// Forme de comparaison d'une SSR : minuscules, tirets entre lettres et
// barres « walls/hedges » en espaces, une seule ligne.
function plat(t){
  return normaliser(t).toLowerCase()
    .replace(/([a-z])[-\/]([a-z])/g, '$1 $2')
    .replace(/\b0(?=[a-z]{3})/g, 'o')                // « 0rchards »
    .replace(/\s+/g, ' ').trim();
}

// ── Date ────────────────────────────────────────────────────────
const MOIS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
  'september', 'october', 'november', 'december'];
const MOIS_NOMS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];
const ABREGES = {jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12};
// Saisons : mois retenu quand la fiche ne donne que la saison.
const SAISONS = {spring: 4, summer: 7, autumn: 10, fall: 10, winter: 1};
const NUANCE = {early: -1, mid: 0, late: 1};

function _distance(a, b){
  if(Math.abs(a.length - b.length) > 1) return 9;
  const d = Array.from({length: a.length + 1}, (_, i) => [i]);
  for(let j = 1; j <= b.length; j++) d[0][j] = j;
  for(let i = 1; i <= a.length; i++) for(let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Un mot → n° du mois (1-12), ou 0. Tolère une lettre mal lue par l'OCR
// sur les noms de 5 lettres et plus (« Jnne » non, « Septernber » oui).
function moisDuMot(m){
  const w = String(m || '').toLowerCase().replace(/[^a-z]/g, '');
  if(!w) return 0;
  const i = MOIS.indexOf(w);
  if(i >= 0) return i + 1;
  if(ABREGES[w] && /^[A-Za-z]+\.?$/.test(m)) return ABREGES[w];
  // « rn » lu pour « m » (Septernber), « vv » pour « w »
  const v = w.replace(/rn/g, 'm');
  if(w.length >= 5) for(let k = 0; k < 12; k++)
    if(MOIS[k].length >= 5 && (_distance(w, MOIS[k]) <= 1 || _distance(v, MOIS[k]) <= 1)) return k + 1;
  return 0;
}
// Année lue (1930-1955 : de la guerre de Chine à la Corée) ; « l944 »,
// « I944 », « 1 944 » corrigés.
function _annee(tok){
  const t = String(tok || '').replace(/[lI|]/g, '1').replace(/[oO]/g, '0').replace(/[^0-9]/g, '');
  if(t.length !== 4) return 0;
  const a = +t;
  return a >= 1930 && a <= 1955 ? a : 0;
}
function _jour(tok){
  const m = /^(\d{1,2})(?:st|nd|rd|th)?[,.]?$/i.exec(String(tok || '').replace(/[lI]/g, '1').replace(/O/g, '0'));
  return m && +m[1] >= 1 && +m[1] <= 31 ? +m[1] : 0;
}

// Date du scénario : la première du texte (l'en-tête précède les SSR et
// l'Aftermath, qui en citent d'autres). → {jour, mois, annee, texte,
// approx (saison seulement)} ou null.
function lireDate(texte){
  const toks = normaliser(texte).replace(/([0-9])([A-Za-z])/g, '$1 $2').split(/[\s:;()]+/).filter(Boolean);
  for(let i = 0; i < toks.length; i++){
    const tok = toks[i].replace(/[,.]$/, '');
    let annee = _annee(tok);
    // « 1944-45 » (hiver à cheval sur deux années)
    if(!annee){ const m = /^(\d{4})[-\/]\d{2,4}$/.exec(tok); if(m) annee = _annee(m[1]); }
    if(!annee) continue;
    const a = toks[i - 1] || '', b = toks[i - 2] || '', c = toks[i - 3] || '';
    // « 12 June 1944 »
    let mois = moisDuMot(a);
    if(mois){
      const jour = _jour(b);
      return {jour: jour || null, mois, annee, approx: false,
              texte: (jour ? jour + ' ' : '') + MOIS_NOMS[mois - 1] + ' ' + annee};
    }
    // « June 12, 1944 »
    if(_jour(a) && (mois = moisDuMot(b)))
      return {jour: _jour(a), mois, annee, approx: false, texte: `${_jour(a)} ${MOIS_NOMS[mois - 1]} ${annee}`};
    // « Late Summer 1942 »
    const s = a.toLowerCase().replace(/[^a-z]/g, '');
    if(SAISONS[s]){
      const n = NUANCE[b.toLowerCase().replace(/[^a-z]/g, '')] || 0;
      // l'hiver va de décembre à février : « Early Winter » → décembre
      mois = ((SAISONS[s] - 1 + n + 12) % 12) + 1;
      const nom = (n ? b.replace(/[^A-Za-z]/g, '') + ' ' : '') + a.replace(/[^A-Za-z]/g, '');
      return {jour: null, mois, annee, approx: true, texte: `${nom} ${annee}`};
    }
    void c;
  }
  return null;
}

// ── Section des SSR ─────────────────────────────────────────────
const RE_DEBUT = /(?:SCENARIO\s+)?SPECIAL\s+RULES?\s*:?|\bSSRs?\s*:/i;
// → {texte, trouvee}
function sectionSsr(texte){
  const t = normaliser(texte);
  const m = RE_DEBUT.exec(t);
  if(!m) return {texte: t, trouvee: false};
  let s = t.slice(m.index + m[0].length);
  const f = /\bAFTERMATH\b/i.exec(s);
  if(f) s = s.slice(0, f.index);
  return {texte: s, trouvee: true};
}
// SSR numérotées : « 1. EC are… 2. Kindling is NA… ». → [{n, texte}]
// Les numéros doivent se suivre (1, 2, 3…) : « E3.72 » ou « 8.3 » au
// milieu d'une règle ne coupent pas.
function decouper(section){
  const t = section.replace(/\n/g, ' ');
  const re = /(?:^|[\s.)"])(\d{1,2})\s?[.:]\s+(?=[A-Z("'])/g;
  const coupes = [];
  let attendu = 1, m;
  while((m = re.exec(t))){
    const n = +m[1];
    if(n !== attendu) continue;
    coupes.push({n, i: m.index + m[0].length, d: m.index});
    attendu++;
  }
  if(!coupes.length) return t.trim() ? [{n: null, texte: t.trim()}] : [];
  return coupes.map((c, k) => ({n: c.n, texte: t.slice(c.i, k + 1 < coupes.length ? coupes[k + 1].d : t.length).trim()}));
}

// ── Règles ──────────────────────────────────────────────────────
// Un effet : {opt, val, prio} (option de SSRControls et l'entrée à
// choisir ; val true/false pour une case à cocher), {regle} (règle de
// terrain écrite telle quelle) ou {overlay: {nom, board, hex1, hex2}}.
// prio : ordre d'application (les sources d'abord, Month en premier, les
// SSR explicites sur vergers et céréales en dernier : elles priment).
const NEG = /\b(?:na|n\/a|not in effect|does not apply|do not apply|not used)\b/;
const nie = (s, apres) => NEG.test(s.slice(apres, apres + 30).split(/[;,]|\.(?!\d)/)[0]);
const _terr = {woods: 'Woods', wood: 'Woods', brush: 'Brush', grain: 'Grain', marsh: 'Marsh',
  'open ground': 'OpenGround', vineyard: 'Vineyard', vineyards: 'Vineyard', paddy: 'Paddy', paddies: 'Paddy'};
const _osc = {shellhole: 'Shellholes', shellholes: 'Shellholes', crag: 'Crags', crags: 'Crags',
  'cactus patch': 'Cactus Patches', 'cactus patches': 'Cactus Patches', 'olive grove': 'Olive Groves',
  'olive groves': 'Olive Groves', 'palm tree': 'Palm Trees', 'palm trees': 'Palm Trees', orchard: 'Orchards', orchards: 'Orchards'};

// Chaque règle : re (sur la SSR à plat), et effets(m, s) → [effets] ;
// lib : ce qui s'affiche. Une règle dont la négation suit le mot-clé
// (« Mud is NA ») ne compte pas.
const REGLES = [
  // Météo au sol
  {re: /\bdeep snow\b/, lib: 'deep snow', effets: () => [{opt: 'Snow', val: 'Deep Snow', prio: 1}]},
  {re: /\bground snow\b/, lib: 'ground snow', effets: (m, s) => /\bdeep snow\b/.test(s) && !nie(s, s.indexOf('deep snow') + 9) ? [] : [{opt: 'Snow', val: 'Ground Snow', prio: 1}]},
  {re: /\bmud\b(?! ?flat)/, lib: 'mud', effets: () => [{opt: 'Mud', val: true, prio: 2}]},
  // Théâtre
  {re: /\bdense jungle\b/, lib: 'PTO, dense jungle', effets: () => [{opt: 'Terrain', val: 'PTO dense jungle', prio: 1}]},
  {re: /\b(?:pto (?:terrain|rules?)|light jungle|pto \(g)/, lib: 'PTO', effets: (m, s) => /\bdense jungle\b/.test(s) ? [] : [{opt: 'Terrain', val: 'PTO light jungle', prio: 1}]},
  {re: /\b(?:dto|desert) terrain\b|\bdto \(f/, lib: 'DTO', effets: () => [{opt: 'Terrain', val: 'DTO terrain', prio: 1}]},
  {re: /\blight woods\b/, lib: 'light woods', effets: () => [{opt: 'Light Woods', val: true, prio: 2}]},
  {re: /\bpine woods\b/, lib: 'pine woods', effets: () => [{opt: 'Pine Woods', val: true, prio: 2}]},
  {re: /\bbamboo\b/, lib: 'bamboo', effets: () => [{opt: 'Bamboo', val: true, prio: 2}]},
  // Bâtiments
  {re: /\b(?:all )?(?:buildings?|structures?)(?: hexes)? (?:are|is) (?:all |considered |treated as )?(?:of )?(wooden|wood|frame|stone|brick)\b/, lib: 'construction',
   effets: m => [{opt: 'Construction', val: /wood|frame/.test(m[1]) ? 'All Wood' : 'All Stone', prio: 2}]},
  {re: /\bno stairwells?\b|\bstairwells? (?:do not exist|are na|are ignored|does not exist)/, lib: 'pas d’escaliers', effets: () => [{opt: 'No Stairwells', val: true, prio: 2}]},
  {re: /\ball buildings are (?:single story|level 1|one story|1 level)/, lib: 'bâtiments niveau 1', effets: () => [{opt: 'All Buildings are Level 1 (SK)', val: true, prio: 2}]},
  {re: /\browhouses?(?: bars?)? (?:do not exist|are (?:normal |regular )?buildings|are na|are treated as (?:normal |regular )?buildings)/, lib: 'pas de rowhouses',
   effets: () => [{opt: 'Rowhouse Bars', val: 'Become Wood/Stone brown/grey', prio: 2}]},
  // Routes et ponts
  {re: /\ball roads are (paved|dirt)\b|\bpaved roads are (dirt)\b/, lib: 'routes',
   effets: m => [{opt: 'Roads', val: (m[1] || m[2]) === 'paved' ? 'All Paved' : 'All Dirt', prio: 1}]},
  {re: /(?<!woods |brush )\b(?:no roads|roads do not exist|all roads are (?:na|open ground))\b/, lib: 'pas de routes', effets: () => [{opt: 'Roads', val: 'No Roads', prio: 1}]},
  {re: /\bwoods roads? (?:hexes )?(?:are|is) (?:treated as )?paths?\b/, lib: 'woods-roads = sentiers', effets: () => [{opt: 'Woods-Roads', val: 'Paths', prio: 2}]},
  {re: /\bwoods roads? (?:hexes )?(?:do not exist|are (?:woods|na)|is woods|are treated as woods)/, lib: 'pas de woods-roads', effets: () => [{opt: 'Woods-Roads', val: 'Filled in with Woods', prio: 2}]},
  {re: /\bbrush roads? (?:hexes )?(?:are|is) (?:treated as )?paths?\b/, lib: 'brush-roads = sentiers', effets: () => [{opt: 'Brush-Roads', val: 'Paths', prio: 2}]},
  {re: /\bbrush roads? (?:hexes )?(?:do not exist|are (?:brush|na)|is brush)/, lib: 'pas de brush-roads', effets: () => [{opt: 'Brush-Roads', val: 'Filled in with Brush', prio: 2}]},
  {re: /\broads are tracks\b/, lib: 'routes = pistes', effets: () => [{opt: 'Roads to Tracks', val: true, prio: 2}]},
  {re: /\b(?:all )?bridges (?:do not exist|are na|are destroyed|have been destroyed)|\bno bridges\b/, lib: 'pas de ponts', effets: () => [{opt: 'No Bridges', val: true, prio: 2}]},
  {re: /\b(?:all )?bridges are (?:treated as )?fords?\b/, lib: 'ponts = gués', effets: () => [{opt: 'Bridges are Fords', val: true, prio: 2}]},
  {re: /\b(?:sunken|elevated) roads? (?:do not exist|are (?:normal|na)|are treated as normal)|\bno (?:sunken|elevated) roads?\b/, lib: 'pas de routes encaissées', effets: () => [{opt: 'No Sunken/Elevated Roads', val: true, prio: 2}]},
  // Eau
  {re: /\b(?:all )?streams? (?:are|is) (?:considered |treated as )?(dry|flooded|gull(?:y|ies))\b/, lib: 'ruisseaux',
   effets: m => [{opt: 'Streams', val: m[1] === 'dry' ? 'Dry' : m[1] === 'flooded' ? 'Flooded' : 'Changed to Gullies', prio: 2}]},
  {re: /\b(?:all )?rivers? (?:are|is) (?:considered |treated as )?(fordable|flooded|valleys?)\b/, lib: 'rivières',
   effets: m => [{opt: 'Rivers', val: m[1] === 'fordable' ? 'Fordable' : m[1] === 'flooded' ? 'Flooded' : 'Changed to Valleys', prio: 2}]},
  {re: /\bponds? (?:are|is) dry\b/, lib: 'mares à sec', effets: () => [{opt: 'Ponds are dry', val: true, prio: 2}]},
  {re: /\bgull(?:y|ies) (?:are|is) (?:treated as )?streams?\b/, lib: 'ravines = ruisseaux', effets: () => [{opt: 'Gullies are Streams', val: true, prio: 2}]},
  {re: /\b(?:rice )?padd(?:y|ies) (?:are|is) (in season|irrigated)\b/, lib: 'rizières',
   effets: m => [{opt: 'Rice Paddies', val: m[1] === 'irrigated' ? 'Irrigated' : 'In Season', prio: 2}]},
  // Murs et haies (« walls/hedges » devient « walls hedges » à plat)
  {re: /\b(?:all )?(walls?(?: and| or|,)? hedges?|hedges?(?: and| or|,)? walls?|walls?|hedges?) (?:hexsides )?(?:are|is) (?:considered |treated as )?(bocage|hedges?|walls?|cactus(?: hedges?)?|open ground)\b|\b(walls?|hedges?|walls? hedges?) (?:hexsides )?(?:do not exist|are na)\b/, lib: 'murs / haies',
   effets: m => {
     const qui = m[1] || m[3], quoi = m[2] || 'open ground', o = [];
     const vers = /bocage/.test(quoi) ? 'Bocage' : /cactus/.test(quoi) ? 'Cactus Hedge' : /open/.test(quoi) ? 'Open Ground' : null;
     if(/wall/.test(qui) && (vers || /hedge/.test(quoi))) o.push({opt: 'Walls Are:', val: vers || 'Hedges', prio: 2});
     if(/hedge/.test(qui) && (vers || /wall/.test(quoi))) o.push({opt: 'Hedges Are:', val: vers || 'Walls', prio: 2});
     return o;
   }},
  // Relief
  {re: /\bno hills\b|\bhills? (?:do not exist|are level 0|are open ground)|\ball (?:hill|elevation) hexes are level 0\b/, lib: 'pas de collines', effets: () => [{opt: 'Hill Levels', val: 'No Hills', prio: 1}]},
  {re: /\b(?:all )?hills? (?:are|have a) (?:maximum (?:of )?)?level ([1-5])(?: max(?:imum)?)?\b|\bhills? (?:above|higher than) level ([1-5]) (?:are|is) level \2\b/, lib: 'niveau max des collines',
   effets: m => [{opt: 'Hill Levels', val: `Level ${m[1] || m[2]} max`, prio: 1}]},
  {re: /\bno cliffs\b|\bcliffs? (?:do not exist|are na|are treated as normal)/, lib: 'pas de falaises', effets: () => [{opt: 'No Cliffs', val: true, prio: 2}]},
  {re: /\bno valleys?\b|\bvalleys? (?:do not exist|are level 0)|\blevel 1 hexes are level 0\b/, lib: 'pas de vallée', effets: () => [{opt: 'No Valley', val: true, prio: 2}]},
  // Vergers (« Orchards are Out of Season », « … in season », OSC)
  {re: /\borchards?(?: hexes)? (?:are|is) (?:considered |treated as )?(?:to be )?(out of season|in season)\b/, lib: 'vergers',
   effets: m => [{opt: 'Orchards', val: m[1] === 'out of season', prio: 9}]},
  {re: /\borchards?(?: hexes)? (?:are|is) (?:considered |treated as )?(?:to be )?(shellholes?|crags?|cactus patch(?:es)?|olive groves?|palm trees?)\b/, lib: 'vergers (OSC)',
   effets: m => [{opt: 'Orchards Are', val: _osc[m[1]], prio: 2}]},
  {re: /\bshellholes?(?: hexes)? (?:are|is) (?:treated as )?(orchards?|palm trees?|cactus patch(?:es)?)\b/, lib: 'shellholes (OSC)',
   effets: m => [{opt: 'Shellholes Are', val: m[1].startsWith('palm') ? 'PalmTrees' : _osc[m[1]], prio: 2}]},
  {re: /\bcrags?(?: hexes)? (?:are|is) (?:treated as )?(shellholes?|orchards?|palm trees?|cactus patch(?:es)?)\b/, lib: 'crags (OSC)',
   effets: m => [{opt: 'Crags Are', val: _osc[m[1]], prio: 2}]},
  {re: /\borchards? (?:are|is) (?:treated as )?dense palms?\b/, lib: 'vergers = palmeraies', effets: () => [{opt: 'Orchards to Dense Palms', val: true, prio: 2}]},
  // Céréales
  {re: /\b(?:grain|wheat)(?: fields?| hexes)? (?:are|is) (?:considered |treated as )?(?:to be )?(?:in )?(plowed|ploughed)(?: fields?)?\b|\bplowed fields?\b|\bploughed fields?\b/, lib: 'champs labourés',
   effets: () => [{opt: 'Grain', val: 'Plowed Fields', prio: 10}]},
  {re: /\b(?:grain|wheat)(?: fields?| hexes)? (?:are|is) (?:considered |treated as )?(?:to be )?(out of season|in season|open ground)\b|\bno grain\b|\b(?:grain|wheat)(?: fields?| hexes)? (?:does|do) not exist\b/, lib: 'céréales',
   effets: m => [{opt: 'Grain', val: m[1] === 'in season' ? 'In Season' : 'Out of Season', prio: 9}]},
  {re: /\blight grain\b/, lib: 'céréales clairsemées', effets: () => [{opt: 'Light Grain', val: true, prio: 2}]},
  // Transformations « All woods are brush », « Marsh is open ground »
  {re: /\b(?:all )?(woods?|brush|grain|marsh)(?: hexes)? (?:are|is) (?:considered |treated as )?(?:to be )?(woods|brush|grain|marsh|open ground|vineyards?|padd(?:y|ies)|level (?:-1|0|1|2))\b/, lib: 'transformation',
   effets: m => {
     const de = _terr[m[1]], v = m[2];
     if(de === 'Grain' && v === 'open ground') return [];           // céréales, plus haut
     const vers = /^level/.test(v) ? 'Level' + v.slice(6).replace('-', '_') : _terr[v];
     if(!vers || vers === de) return [];
     return [{regle: de + 'To' + vers}];
   }},
];

// Overlays : « Place overlays as follows: X6 on 3Y6-Y7; OG1 on 22N6-N7 »,
// « Overlay Wd2 is placed on 4P2/P3 ». Seulement dans une SSR qui parle
// d'overlay. Hexagone : rangée A-GG (lettre doublée possible), coordonnée.
const RE_OVR = /\b([A-Za-z]{1,4}\d{1,2}[a-z]?)\b\s*(?:is |are )?(?:placed |positioned )?(?:on|at)\s+(?:board\s*)?(\d{1,2})?\s*([A-Za-z]{1,2}\d{1,2})(?:\s*(?:-|\/|and)\s*(?:(\d{1,2})(?=[A-Za-z]))?\s*([A-Za-z]{1,2}\d{1,2}))?\b/g;
function overlays(texte){
  const t = normaliser(texte).replace(/\n/g, ' ');
  if(!/overlay/i.test(t)) return [];
  const out = [];
  for(const m of t.matchAll(RE_OVR)){
    const [, nom, board, h1, board2, h2] = m;
    if(/^(?:SSR|EC|CC|LOS|MG|MMG|HMG|LMG|PRC|TEM|DRM|E\d|A\d|B\d|C\d|D\d|G\d)$/i.test(nom) && !/^[A-Za-z]{1,3}\d/.test(nom)) continue;
    if(/^[A-Z]\d{1,2}$/.test(nom) && /^(?:[A-G])\d{1,2}\.\d/.test(m[0])) continue;   // renvoi de règle « B23.4 »
    const hex = h => h && (/^([a-z])\1?\d{1,2}$/i.test(h) ? h.toUpperCase() : null);
    const x1 = hex(h1), x2 = hex(h2);
    if(!x1) continue;
    out.push({nom, board: board ? String(+board) : null, board2: board2 ? String(+board2) : null, hex1: x1, hex2: x2 || x1, texte: m[0].trim()});
  }
  return out;
}

// Mots qui font d'une SSR une règle de terrain : sans effet reconnu, elle
// est signalée « à vérifier ».
const RE_TERRAIN = /\b(?:orchards?|grain|wheat|woods?|brush|marsh|buildings?|roads?|bridges?|streams?|rivers?|ponds?|walls?|hedges?|bocage|hills?|cliffs?|valleys?|gull(?:y|ies)|padd(?:y|ies)|jungle|snow|mud|overlays?|shellholes?|crags?|rubble|terrain|hexrows?|level \d)\b/;
// Exemples de SSR qui en parlent sans rien changer à l'image de la carte.
const RE_SANS_CARTE = /\b(?:kindling|bore ?sighting|dr(?:m)?s?\b|sniper|eliminated|casualty|cvp|vp\b|victory|set ?up|enter|deploy|hip|hidden|boresight|fortification|foxholes?|trenches|wire|mines?|pillbox|roadblocks?|entrenchment|smoke|ammunition)/;

// → {date, section (trouvée ?), ssr: [{n, texte, effets, libs, verifier}],
//    effets (à plat, triés), overlays, aVerifier}
function analyser(texte){
  const date = lireDate(texte);
  const sec = sectionSsr(texte);
  const ssr = decouper(sec.texte).map(r => {
    const s = plat(r.texte), effets = [], libs = [];
    let niee = false;                  // « Mud is NA » : comprise, sans effet
    for(const R of REGLES){
      let vu = false;
      for(const m of s.matchAll(new RegExp(R.re.source, 'g'))){
        if(nie(s, m.index + m[0].length) && !/do not exist|are na|\bno /.test(m[0])){ niee = true; continue; }
        const e = R.effets(m, s);
        if(!e.length) continue;
        effets.push(...e.map(x => Object.assign(x, {ssr: r.n})));
        vu = true;
      }
      if(vu) libs.push(R.lib);
    }
    const ovr = overlays(r.texte);
    for(const o of ovr) effets.push({overlay: o, ssr: r.n});
    if(ovr.length) libs.push('overlays');
    const terrain = RE_TERRAIN.test(s);
    return {n: r.n, texte: r.texte, effets, libs,
            verifier: !effets.length && !niee && terrain && !(RE_SANS_CARTE.test(s) && !/\b(?:are|is) (?:considered|treated as)\b/.test(s))};
  });
  // Sans section trouvée, seule la date compte : le texte entier (récit,
  // OB) donnerait de faux effets.
  const valides = sec.trouvee ? ssr : [];
  const effets = [];
  if(date) effets.push({opt: 'Month', val: MOIS_NOMS[date.mois - 1], prio: 0, date: true});
  for(const r of valides) effets.push(...r.effets);
  effets.sort((a, b) => (a.prio ?? 5) - (b.prio ?? 5));
  return {date, section: sec.trouvee, ssr: valides, effets,
          overlays: effets.filter(e => e.overlay).map(e => e.overlay),
          aVerifier: valides.filter(r => r.verifier)};
}

// Ce que le mois seul fait au terrain (menus de base de SSRControls).
function effetsDuMois(mois){
  const o = [];
  if(mois >= 11 || mois <= 3) o.push('vergers hors saison');
  if(mois >= 6 && mois <= 9) o.push('céréales en saison');
  else if(mois === 4 || mois === 5) o.push('champs labourés');
  else o.push('céréales hors saison');
  return o;
}

// ── Texte de la fiche ───────────────────────────────────────────
// Couche texte du PDF si elle est assez fournie, sinon OCR de toute la
// page (mode automatique, colonnes comprises), réduite à 2400 px de large.
async function lireTexte(fiche){
  if(fiche.texte && fiche.texte.length > 400) return fiche.texte;
  let g = fiche.gris;
  if(g.w > 2400) g = obImage.redimensionner(g, 2400 / g.w, 2400 / g.w, 'aire');
  return await obOcr.lire(g, {psm: 3});
}

return {analyser, lireDate, sectionSsr, decouper, overlays, effetsDuMois, lireTexte, moisDuMot, plat, MOIS_NOMS};
})();
if(typeof module === 'object' && module.exports) module.exports = obSsr;
