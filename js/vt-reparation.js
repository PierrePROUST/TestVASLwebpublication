// ═══ VASL TOOLS — PIÈCES REMISES EN ÉTAT ═══
// VASSAL sans l'extension VASL Tools change ses traits en Marker sans clé
// (« mark; ») et ne garde de leur état que ce qui précède la première
// virgule. Réenregistrée ainsi, la partie n'a plus sa carte de scénario, même
// dans un VASL qui a l'extension. À l'ouverture, on remet les traits d'après
// le rôle (VASLTablesRole) et le nom de la pièce : VASLweb redessine la carte,
// et le fichier exporté la rend à VASL.
const vtReparation = (() => {

// Pièces dessinées par l'extension : nom du BasicPiece → trait.
const PAR_NOM = {
  'Scenario Info Card': 'scenarioCardEdit;', 'Note Panel': 'notePanel;', 'VP Tracker': 'vpTracker;',
  'Annotation': 'annotationCard;', 'Annotation Arrow': 'annotationArrow;', 'No LV': 'noLvMarker;',
  'Image Block': 'imageBlock;', 'Line': 'lineDrawing;', 'Box': 'boxDrawing;', 'Circle': 'circleDrawing;',
  'Hexagon': 'hexDrawing;', 'Hexagon (Side)': 'hexSideDrawing;', 'Triangle': 'triangleDrawing;',
  'Perimeter': 'perimeterDrawing;', 'Scenario Notes Store': 'scenarioNotesStore;', 'Dice Stats Store': 'diceStatsStore;'
};
// Compteurs de VASL posés dans la carte : rôle → trait qui les y relie.
const PAR_ROLE = {
  EC: 'settingSync;ec', WindForce: 'settingSync;windForce', Gusts: 'settingSync;gusts', Weather: 'settingSync;weather',
  LV: 'settingSync;lv', Compass: 'settingSync;compass', WindDir: 'settingSync;windDir', NoQuarter: 'settingSync;nq',
  Turn: 'settingSync;turn', ForceTurnP1: 'settingSync;forceTurn', ForceTurnP2: 'settingSync;forceTurn',
  ForceTurnP3: 'settingSync;forceTurn', SniperP1: 'settingSync;sniperP1', SniperP2: 'settingSync;sniperP2',
  SniperP3: 'settingSync;sniperP3', PhaseWheel: 'phaseWheelTurnTrackLink;'
};
// Niveau de la roue des phases (TurnMarkerLayerLevel1 et 2, moins un) →
// nation. 32 et 33 (« Spy ») sont les valeurs d'une partie neuve.
const ROUE = ['americans', 'usmc', 'belgium', 'british', 'bulgaria', 'chinagmd', 'croatia', 'denmark', 'netherlands',
  'finland', 'french', 'free-french', 'french-vichy', 'germans', '', '', 'greece', 'hungary', '', 'italian', 'japanese',
  '', 'norway', 'poland', 'romania', 'russian', 'slovakia', 'ss', 'swedes', '', 'yugoslavia', 'partisans', '', '', '',
  'thailand', 'ethiopians'];
// Champs de la carte quand le fichier ne les a plus. « - » : non renseigné,
// comme VASL Tools.
const TOURS = 4, NATION1 = 7, NATION2 = 11, DISPOSITION = 20;
const DEFAUTS = ['', '', '', '', '6', '', '', 'germans', '', '-', '-', 'americans', '', '-', '-', '', '', '', 'Verdana', '', 'horizontal'];

const cherche = (table, cle) => Object.prototype.hasOwnProperty.call(table, cle) ? table[cle] : null;

// Découpe au séparateur non échappé, contre-obliques gardées.
function coupe(s, sep){
  const out = []; let debut = 0;
  for(let i = 0; i < s.length; i++) if(s[i] === sep && s[i - 1] !== '\\'){ out.push(s.substring(debut, i)); debut = i + 1; }
  out.push(s.substring(debut));
  return out;
}

// Traits remis, de l'extérieur vers le BasicPiece ; null si rien n'est perdu.
// Le trait de la pièce elle-même est sur le BasicPiece, le lien avec la carte
// tout à l'extérieur (« No LV » a les deux). Un champ garde ses
// contre-obliques finales : ce sont les marques d'imbrication.
function types(typ, role){
  const perdus = typ.flatMap((t, i) => i < typ.length - 1 && /^mark;\\*$/.test(t) ? [i] : []);
  if(!perdus.length) return null;
  const nom = (typ[typ.length - 1].match(/^piece;;;;([^;]*)/) || [])[1] || '';
  const propre = cherche(PAR_NOM, nom), lien = cherche(PAR_ROLE, role);
  if(!propre && !lien) return null;
  // Trait propre déjà là (rendu par js/vt-label.js) : seul le lien manque.
  const perdu = propre && !typ.some(t => t.startsWith(propre));
  if(!perdu && !lien) return null;
  const out = typ.slice(), mettre = (i, t) => { out[i] = t + typ[i].substring(5); };
  if(perdu) mettre(perdus.pop(), propre);
  if(lien && perdus[0] === 0) mettre(0, lien);
  return out;
}

// La carte est posée par son centre, qui recule de 35 px par rangée (ou
// colonne) de tours : l'écart entre la boussole et ce centre dit la
// disposition et le nombre de rangées. ec : écart du compteur EC, null dans
// les dispositions compactes.
function place(b, ec){
  const tours = r => { const n = Math.round(r); return Math.abs(r - n) > 0.35 || n < 1 || n > 10 ? 0 : 3 * n - 1; };
  if(ec && Math.abs(ec.y - b.y) <= 20) return {disposition: 'horizontal', tours: tours((-153.5 - b.x) / 35)};
  if(ec) return {disposition: 'vertical', tours: tours((100.5 - b.y) / 35)};
  if(b.x > 200) return {disposition: 'comphorizontal', tours: 0};
  return {disposition: 'compvertical', tours: tours((171.5 - b.y) / 35)};
}

// État de la carte complété, ou null s'il l'était. Les champs qui restent ne
// changent pas.
function etatCarte(etat, pl, n1, n2){
  const [, corps, fin] = etat.match(/^([\s\S]*?)(\\*)$/);
  const c = coupe(corps, ';');
  if(c.length > DISPOSITION) return null;
  for(let i = c.length; i <= DISPOSITION; i++){
    c.push(i === TOURS && pl && pl.tours ? String(pl.tours) : i === DISPOSITION && pl ? pl.disposition
      : i === NATION1 && n1 ? n1 : i === NATION2 && n2 ? n2 : DEFAUTS[i]);
  }
  return c.join(';') + fin;
}

// Segments d'une partie → {segs, pieces, incomplete} : segs est le tableau reçu
// si rien n'est à refaire.
function reparer(segs){
  const lues = [], casses = [], niveaux = {};
  segs.forEach((seg, i) => {
    const g = seg.match(/^GlobalProperty\t;TurnMarkerLayerLevel([12]);(\d+);/);
    if(g){ niveaux[g[1]] = ROUE[g[2] - 1] || ''; return; }
    if(!seg.startsWith('+/') || !/VASLTables/.test(seg)) return;
    const f = coupe(seg, '/');
    if(f.length < 4) return;
    const etat = f.slice(3).join('/').split('\t');
    const bp = etat[etat.length - 1].match(/^([^;]*);(-?\d+);(-?\d+);/);
    if(!bp) return;
    const p = {i, f, etat, carte: bp[1], x: +bp[2], y: +bp[3], role: (seg.match(/VASLTablesRole;([^;\\]+)/) || [])[1] || ''};
    lues.push(p);
    p.types = types(f[2].split('\t'), p.role);
    if(p.types) casses.push(p);
  });
  if(!casses.length) return {segs, pieces: 0, incomplete: false};
  const ecart = (p, role) => {
    let mieux = null, min = 1200;
    for(const q of lues){
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if(q.role === role && q.carte === p.carte && d < min){ min = d; mieux = {x: q.x - p.x, y: q.y - p.y}; }
    }
    return mieux;
  };
  const out = segs.slice();
  let incomplete = false;
  for(const p of casses){
    const k = p.types.findIndex(t => t.startsWith('scenarioCardEdit;'));
    if(k >= 0){
      const b = ecart(p, 'Compass');
      const e = etatCarte(p.etat[k], b && place(b, ecart(p, 'EC')), niveaux[1], niveaux[2]);
      if(e !== null){ p.etat[k] = e; incomplete = true; }
    }
    out[p.i] = [p.f[0], p.f[1], p.types.join('\t'), p.etat.join('\t')].join('/');
  }
  return {segs: out, pieces: casses.length, incomplete};
}

return {reparer, types, place, etatCarte};
})();
if(typeof module === 'object' && module.exports) module.exports = vtReparation;
