// ═══════════════════════════════════════════════════════════════
// BOUTS DE CARTE HORS CARTE — où poser les unités qui entrent
// Quand la fiche d'un scénario fait entrer des unités par un bord de la
// carte, VASL n'a aucune zone où les poser en attendant leur tour : les
// joueurs ajoutent, le long de ce bord, un morceau de board vierge (00,
// ou 00a / 00b à côté des demi-boards « 12a », « 12b »…), ou bien, si le
// bord est une ligne de recadrage, ils gardent quelques rangées de plus du
// board recadré. Ce module fait la même chose sur la grille des boards.
// 1. Lecture de la fiche (lireEntrees) :
//    - paires d'hexagones « on/between 2K10 and 2M10 », « 20X0—20Z0 » :
//      leur place sur la carte dit à elle seule le bord d'entrée, quel que
//      soit le sens de la fiche ;
//    - bords nommés après « enter » (« Enter on Turn 2 along the north
//      edge ») : le nord est en haut, ou à droite quand les boards sont
//      dessinés debout sur la fiche (la carte pivote alors de 90° horaire).
//    Les sorties (« exit off the south edge ») ne comptent pas.
// 2. Plan (planifier) : pour chaque bord d'entrée,
//    - tous les boards de ce bord y sont recadrés (et l'image continue) :
//      leur recadrage est étendu de PROFONDEUR hexagones (hors jeu) ;
//    - sinon, une colonne ou une rangée de board vierge est ajoutée, coins
//      compris, recadrée pour que la grille d'hexagones continue celle du
//      board voisin : même parité de colonne, même décalage vertical. À
//      côté d'un demi-board (17 × 20 hexagones, 901 × 1290 px), le board
//      vierge est 00a ou 00b, de même taille.
// Rien ici ne touche au dialogue : js/ob-panneau.js applique le plan.
// Fonctions pures, testables sous Node.
// ═══════════════════════════════════════════════════════════════
const obHorsCarte = (() => {

const PROFONDEUR = 3;             // hexagones de transit hors carte
// Géométrie des boards vierges, quand leur archive n'est pas chargée.
const VIERGES = {
  '00':  {cols: 33, rows: 10, hw: 56.25,   hh: 64.5, x0: 0, y0: 32, alt: false, w: 1800, h: 645},
  '00a': {cols: 17, rows: 20, hw: 56.3125, hh: 64.5, x0: 0, y0: 32, alt: false, w: 901,  h: 1290},
  '00b': {cols: 17, rows: 20, hw: 56.3125, hh: 64.5, x0: 0, y0: 32, alt: false, w: 901,  h: 1290},
};
const estVierge = nom => /^00[ab]?$/i.test(nom || '');
// Demi-board : « 12a », « 1b »…, ou plus haut que large.
const estDemi = (nom, g) => /^\d+[ab]$/i.test(nom || '') || (!!g && g.h > g.w);

// ── 1. Lecture de la fiche ──────────────────────────────────────
function _plat(t){
  return String(t || '')
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ');
}
// Une référence d'hexagone : board (« 2 », « 68 », « 12a »), colonne
// (A…GG), rangée. Sans board, celui de l'hexagone précédent.
const HEX = '(\\d{1,2}[ab]?)?([A-Z]{1,2})(\\d{1,2})';
const RE_PAIRE = new RegExp(`(?<![\\w/])${HEX}\\s*(?:and|to|-|/)\\s*${HEX}(?![\\w])`, 'g');
const RE_ENTREE = /\b(?:enter|enters|entering|enter(?:s)? on)\b(?!\s+as\s+noted)/gi;
const RE_COUPE = /\b(?:enter|enters|entering|exit|exits|exiting|set\s*s?\s*up)\b/gi;
const RE_BORD = /\b(north|south|east|west)(?:ern)?\s*(?:(?:board|map)\s+)?edge\b/i;

// Board d'une référence lue : « 2 » → « 02 », « 12A » → « 12a ».
function nomBoard(n){
  if(!n) return null;
  const m = /^(\d+)([ab]?)$/i.exec(n);
  if(!m) return n;
  return (+m[1] < 10 && !m[2] ? '0' : '') + (+m[1]) + m[2].toLowerCase();
}

// → {paires: [{h1: {board, hex}, h2, texte}], bords: [{dir, texte}]}
function lireEntrees(texte){
  const t = _plat(texte);
  const paires = [], bords = [];
  for(const m of t.matchAll(RE_PAIRE)){
    const [tout, b1, c1, r1, b2, c2, r2] = m;
    if(!b1) continue;                                  // pas de board : « A9-B9 »
    const avant = t.slice(Math.max(0, m.index - 60), m.index);
    // Overlay (« St3 on 2G5-F5 »), fil de grain, sortie : pas une entrée.
    if(/\b(?:overlay\w*|grain|road|exit\w*|off)\b[^.:;]*$/i.test(avant)) continue;
    if(/(?:^|[^/])\bon\s*$/i.test(avant) && !/between\s*$/i.test(avant)) continue;
    paires.push({h1: {board: nomBoard(b1), hex: c1 + r1}, h2: {board: nomBoard(b2 || b1), hex: c2 + r2},
                 texte: tout.trim()});
  }
  const coupes = [...t.matchAll(RE_COUPE)].map(m => m.index);
  for(const m of t.matchAll(RE_ENTREE)){
    const fin = Math.min(m.index + 250, ...coupes.filter(i => i > m.index), t.length);
    const f = t.slice(m.index, fin);
    const d = RE_BORD.exec(f);
    if(d) bords.push({dir: d[1].toLowerCase(), texte: t.slice(m.index, Math.min(fin, m.index + d.index + d[0].length)).trim()});
  }
  return {paires, bords};
}

// ── Géométrie ───────────────────────────────────────────────────
// Colonne d'un nom (A = 0 … Z = 25, AA = 26…).
function colonne(lettres){
  const s = lettres.toUpperCase();
  return s.charCodeAt(0) - 65 + 26 * (s.length - 1);
}
// Centre d'un hexagone dans l'image du board (centreHex, js/carte.js).
function centre(g, col, rang){
  const y = col % 2 === 0 ? Math.trunc(g.hh * (rang - 1) + .5)
          : g.alt         ? Math.trunc(g.hh * (rang - 1.5) + .5)
          :                 Math.trunc(g.hh * (rang - .5) + .5);
  return {x: Math.trunc(g.hw * col + .5) + g.x0, y: y + g.y0};
}
// Partie visible d'un board (cadreBoard, js/carte.js).
function cadre(b, g){
  const c = b.crop;
  const x = c ? c.x || 0 : 0, y = c ? c.y || 0 : 0;
  return {x, y, w: c && c.w > 0 ? c.w : Math.max(1, g.w - x), h: c && c.h > 0 ? c.h : Math.max(1, g.h - y)};
}
// Place des boards : colonnes et rangées à la taille du plus grand qu'elles
// portent (BoardPicker de VASSAL), chaque board en haut à gauche de sa case.
function disposer(boards, nx, ny, geo){
  const W = Array(nx).fill(0), H = Array(ny).fill(0);
  for(const b of boards){
    const c = cadre(b, geo(b.name));
    W[b.col] = Math.max(W[b.col], c.w); H[b.row] = Math.max(H[b.row], c.h);
  }
  for(let i = 0; i < nx; i++) if(!W[i]) W[i] = VIERGES['00'].w;
  for(let j = 0; j < ny; j++) if(!H[j]) H[j] = VIERGES['00'].h;
  const X = [0], Y = [0];
  for(let i = 0; i < nx; i++) X.push(X[i] + W[i]);
  for(let j = 0; j < ny; j++) Y.push(Y[j] + H[j]);
  return {W, H, X, Y, larg: X[nx], haut: Y[ny]};
}
// Image du board → carte (recadré, puis retourné dans sa case).
function versCarte(b, g, lay, p){
  const c = cadre(b, g), ox = lay.X[b.col], oy = lay.Y[b.row];
  return b.reversed ? {x: ox + c.x + c.w - p.x, y: oy + c.y + c.h - p.y}
                    : {x: ox + p.x - c.x, y: oy + p.y - c.y};
}
// Colonnes d'hexagones visibles d'un board : {i, x} (x sur la carte), et
// centres de la colonne (y sur la carte, triés).
function colonnesVisibles(b, g, lay){
  const c = cadre(b, g), ox = lay.X[b.col], out = [];
  for(let i = 0; i < 80; i++){
    const p = centre(g, i, 1);
    if(p.x < c.x - g.hw / 2 - 1 || p.x > c.x + c.w + g.hw / 2 + 1) continue;
    const x = versCarte(b, g, lay, p).x;
    if(x < ox - 1 || x > ox + c.w + 1) continue;
    out.push({i, x});
  }
  return out;
}
// Décalage vertical (modulo hh) des centres de la colonne i du board, sur
// la carte, par rapport à y = ref.
function phase(b, g, lay, i, ref){
  const y = versCarte(b, g, lay, centre(g, i, 1)).y;
  return (((y - ref) % g.hh) + g.hh) % g.hh;
}
const _mod = (v, m) => ((v % m) + m) % m;
// Proche de 0 modulo m (à une demi-unité près) : 0.
const _modOk = (v, m) => { const r = _mod(v, m); return r > m - .75 ? 0 : r; };

// Bords de la carte où tombe un hexagone : 'gauche', 'droite', 'haut', 'bas'.
function bordsDeHex(boards, lay, geo, ref){
  const out = new Set();
  for(const b of boards){
    if(b.name !== ref.board) continue;
    const g = geo(b.name), m = /^([A-Z]{1,2})(\d{1,2})$/.exec(ref.hex);
    if(!m) continue;
    const col = colonne(m[1]), rang = +m[2];
    const p = versCarte(b, g, lay, centre(g, col, rang));
    const c = cadre(b, g), ox = lay.X[b.col], oy = lay.Y[b.row];
    // L'hexagone doit être sur le board (dans sa partie gardée).
    if(p.x < ox - g.hw / 2 || p.x > ox + c.w + g.hw / 2 || p.y < oy - g.hh / 2 || p.y > oy + c.h + g.hh / 2) continue;
    const sx = .75 * g.hw, sy = .75 * g.hh;
    if(p.x <= sx) out.add('gauche');
    if(lay.larg - p.x <= sx) out.add('droite');
    if(p.y <= sy) out.add('haut');
    if(lay.haut - p.y <= sy) out.add('bas');
  }
  return out;
}

// Bord de la carte d'un point cardinal de la fiche. vertical : vrai
// (boards debout sur la fiche : la carte pivote d'un quart de tour
// horaire, le nord à droite), ou le nombre de quarts de tour horaires
// entre la fiche et la carte (négatif : antihoraires ; disposition
// pivotée par le joueur, js/ob-disposition.js).
const BORDS = ['haut', 'droite', 'bas', 'gauche'];
function bordDuPoint(dir, vertical){
  const q = typeof vertical === 'number' ? vertical : vertical ? 1 : 0;
  const k = {north: 0, east: 1, south: 2, west: 3}[dir];
  return k === undefined ? undefined : BORDS[(((k + q) % 4) + 4) % 4];
}

// ── 2. Plan ─────────────────────────────────────────────────────
// grille : {nx, ny, boards: [{col, row, name, reversed, crop}]}
// entrees : lireEntrees(texte) ; vertical : boards debout sur la fiche
// (ou quarts de tour horaires de la fiche à la carte, voir bordDuPoint) ;
// geo(nom) : géométrie d'un board (chargerGeoBoard), VIERGES par défaut.
// → {bords: [{bord, mode: 'etendre' | 'vierge', raisons: [texte]}],
//    etendus: [{board, crop, jeu}], ajouts: [{col, row, name, crop}],
//    decalage: {col, row}, nx, ny, avis: [texte]}
// Les colonnes et rangées des boards de la grille sont à décaler de
// « decalage » (colonne ou rangée ajoutée à gauche ou en haut) ; les
// ajouts sont déjà dans les nouvelles coordonnées.
function planifier(grille, entrees, {vertical = false, geo = () => null, profondeur = PROFONDEUR} = {}){
  const G = nom => geo(nom) || VIERGES[nom] || VIERGES['00'];
  const boards = grille.boards.filter(b => b && b.name && !b.horsCarte);
  const out = {bords: [], etendus: [], ajouts: [], decalage: {col: 0, row: 0}, nx: grille.nx, ny: grille.ny, avis: []};
  if(!boards.length) return out;
  let lay = disposer(boards, grille.nx, grille.ny, G);
  // Bords d'entrée et ce qui les désigne.
  const raisons = new Map();
  const noter = (bord, t) => { if(!raisons.has(bord)) raisons.set(bord, []); if(!raisons.get(bord).includes(t)) raisons.get(bord).push(t); };
  for(const p of entrees.paires){
    const s1 = bordsDeHex(boards, lay, G, p.h1), s2 = bordsDeHex(boards, lay, G, p.h2);
    for(const s of s1) if(s2.has(s)) noter(s, p.texte);
  }
  for(const d of entrees.bords) noter(bordDuPoint(d.dir, vertical), d.texte);
  if(!raisons.size) return out;
  const ORDRE = ['gauche', 'droite', 'haut', 'bas'];
  const cotes = ORDRE.filter(s => raisons.has(s));
  const surBord = s => boards.filter(b => s === 'gauche' ? b.col === 0 : s === 'droite' ? b.col === grille.nx - 1
                                       : s === 'haut' ? b.row === 0 : b.row === grille.ny - 1);
  // a) Bords recadrés : le recadrage est étendu.
  // Un board recadré de deux côtés d'entrée est étendu des deux.
  const vierges = [], crops = new Map();
  for(const s of cotes){
    const liste = surBord(s);
    const ext = liste.map(b => _extension(Object.assign({}, b, {crop: crops.get(b) || b.crop}), G(b.name), s, profondeur));
    if(liste.length && ext.every(Boolean)){
      liste.forEach((b, k) => crops.set(b, ext[k]));
      out.bords.push({bord: s, mode: 'etendre', raisons: raisons.get(s)});
    } else vierges.push(s);
  }
  for(const [b, crop] of crops) out.etendus.push({board: b, crop, jeu: b.crop ? Object.assign({}, b.crop) : null});
  if(out.etendus.length){
    const tmp = boards.map(b => { const e = out.etendus.find(x => x.board === b); return e ? Object.assign({}, b, {crop: e.crop}) : b; });
    boards.splice(0, boards.length, ...tmp);
    lay = disposer(boards, grille.nx, grille.ny, G);
  }
  if(!vierges.length) return out;
  // b) Board vierge le long des autres bords.
  const V = new Set(vierges);
  const dc = V.has('gauche') ? 1 : 0, dr = V.has('haut') ? 1 : 0;
  out.decalage = {col: dc, row: dr};
  out.nx = grille.nx + dc + (V.has('droite') ? 1 : 0);
  out.ny = grille.ny + dr + (V.has('bas') ? 1 : 0);
  const avis = new Set();
  const bandesV = {};                     // côté → rangée → {name, crop}
  for(const s of ['gauche', 'droite']){
    if(!V.has(s)) continue;
    bandesV[s] = [];
    for(let r = 0; r < grille.ny; r++){
      const voisin = boards.filter(b => b.row === r).sort((a, b) => s === 'gauche' ? a.col - b.col : b.col - a.col)[0];
      const bande = _bandeVerticale(voisin, s, r, lay, G, profondeur, avis);
      bandesV[s][r] = bande;
      out.ajouts.push({col: s === 'gauche' ? 0 : grille.nx + dc, row: r + dr, name: bande.name, crop: bande.crop});
    }
    out.bords.push({bord: s, mode: 'vierge', raisons: raisons.get(s)});
  }
  for(const s of ['haut', 'bas']){
    if(!V.has(s)) continue;
    const Hb = Math.trunc(profondeur * VIERGES['00'].hh);
    for(let c = 0; c < grille.nx; c++){
      const voisin = boards.filter(b => b.col === c).sort((a, b) => s === 'haut' ? a.row - b.row : b.row - a.row)[0];
      const bande = _bandeHorizontale(voisin, s, c, lay, G, Hb, avis);
      out.ajouts.push({col: c + dc, row: s === 'haut' ? 0 : grille.ny + dr, name: bande.name, crop: bande.crop});
    }
    // Coins : la bande verticale continuée vers le haut ou le bas.
    for(const v of ['gauche', 'droite']){
      if(!V.has(v)) continue;
      const r = s === 'haut' ? 0 : grille.ny - 1, b = bandesV[v][r], g = G(b.name);
      const hb = b.crop.h > 0 ? b.crop.h : g.h - b.crop.y;
      let y;
      if(s === 'bas') y = _modOk(b.crop.y + hb, g.hh);
      else {
        const base = _mod(b.crop.y - Hb, g.hh);
        y = base + Math.floor((g.h - Hb - base) / g.hh) * g.hh;
      }
      out.ajouts.push({col: v === 'gauche' ? 0 : grille.nx + dc, row: s === 'haut' ? 0 : grille.ny + dr,
                       name: b.name, crop: {x: b.crop.x, y: Math.max(0, Math.round(y)), w: b.crop.w, h: Hb}});
    }
    out.bords.push({bord: s, mode: 'vierge', raisons: raisons.get(s)});
  }
  out.bords.sort((a, b) => ORDRE.indexOf(a.bord) - ORDRE.indexOf(b.bord));
  out.avis = [...avis];
  return out;
}

// Recadrage étendu de « profondeur » hexagones vers le bord s de la carte,
// ou null si le board n'y est pas recadré (ou presque pas d'image au-delà).
function _extension(b, g, s, profondeur){
  if(!b.crop) return null;
  const c = cadre(b, g);
  // Bord de l'image qui fait face au bord s de la carte.
  const face = b.reversed ? {gauche: 'droite', droite: 'gauche', haut: 'bas', bas: 'haut'}[s] : s;
  const horiz = face === 'gauche' || face === 'droite';
  const dispo = face === 'gauche' ? c.x : face === 'droite' ? g.w - c.x - c.w : face === 'haut' ? c.y : g.h - c.y - c.h;
  const pas = horiz ? g.hw : g.hh;
  if(dispo < pas * .9) return null;
  const e = Math.min(dispo, Math.round(profondeur * pas));
  const r = {x: c.x, y: c.y, w: c.w, h: c.h};
  if(face === 'gauche'){ r.x -= e; r.w += e; }
  else if(face === 'droite') r.w += e;
  else if(face === 'haut'){ r.y -= e; r.h += e; }
  else r.h += e;
  r.x = Math.max(0, Math.round(r.x)); r.y = Math.max(0, Math.round(r.y));
  if(r.x + r.w >= g.w - .5) r.w = -1;
  if(r.y + r.h >= g.h - .5) r.h = -1;
  return r;
}

// Board vierge à côté d'un board : 00, ou 00a / 00b pour un demi-board
// (ou une rangée / colonne trop grande pour 00).
function _vierge(voisin, gv, s, taille){
  if(!voisin || !estDemi(voisin.name, gv)) return taille > VIERGES['00'][s === 'haut' || s === 'bas' ? 'w' : 'h'] + .5 ? '00a' : '00';
  const lettre = (/([ab])$/i.exec(voisin.name) || [, 'a'])[1].toLowerCase();
  if(s === 'haut' || s === 'bas') return '00' + lettre;
  // À gauche d'un « a », à droite d'un « b » (à l'endroit) : la suite des
  // colonnes est sur l'autre demi-board.
  return '00' + (lettre === 'a' ? 'b' : 'a');
}

// Bande à gauche ou à droite de la rangée r : colonnes de même parité que
// celles du voisin, centres au même décalage vertical.
function _bandeVerticale(voisin, s, r, lay, G, profondeur, avis){
  const rowH = lay.H[r];
  const gv = voisin ? G(voisin.name) : null;
  const name = _vierge(voisin, gv, s, rowH), g0 = G(name);
  const W0 = Math.round(profondeur * g0.hw + g0.hw / 2);
  if(!voisin) return {name, crop: {x: s === 'gauche' ? g0.w - W0 : 0, y: 0, w: W0, h: rowH < g0.h ? rowH : -1}};
  if(Math.abs(gv.hw - g0.hw) > .5 || Math.abs(gv.hh - g0.hh) > .5)
    avis.add(`hexagones du board ${voisin.name} d'une autre taille que ceux de ${name} : grille non raccordée`);
  const cols = colonnesVisibles(voisin, gv, lay);
  const bordX = s === 'gauche' ? lay.X[0] : lay.larg;
  // Colonne du voisin la plus proche du bord, et sa distance au bord.
  const k = cols.reduce((a, c) => !a || Math.abs(c.x - bordX) < Math.abs(a.x - bordX) ? c : a, null);
  const m = Math.abs(k.x - bordX), par = _mod(k.i, 2);
  const n0 = g0.cols - 1 + Math.round(-g0.x0 / g0.hw);  // dernière colonne du vierge
  const W = profondeur * g0.hw + g0.hw / 2 - m;
  let x, w, jRef;
  if(s === 'gauche'){
    // La colonne jRef du vierge tombe sur la colonne k.i du voisin
    // (demi-hexagones de part et d'autre du bord, ou colonne entière du
    // voisin) ; la bande s'étend vers la gauche.
    jRef = n0 - _mod(n0 - par, 2);
    while(jRef > 1 && centre(g0, jRef, 1).x - m > g0.w + .5) jRef -= 2;
    const R = centre(g0, jRef, 1).x - m;
    x = Math.max(0, Math.round(R - W));
    w = Math.round(R) - x;
  } else {
    jRef = par;
    x = Math.round(centre(g0, jRef, 1).x + m);
    w = Math.min(Math.round(W), g0.w - x);
  }
  // Décalage vertical : la colonne jRef du vierge prolonge la colonne k.i.
  const phv = phase(voisin, gv, lay, k.i, lay.Y[r]);
  const p0 = _mod(centre(g0, jRef, 1).y, g0.hh);
  let y = _modOk(p0 - phv, g0.hh);
  if(y + rowH > g0.h + .5){ y = 0; avis.add(`rangée ${r + 1} plus haute que le board ${name}`); }
  return {name, crop: {x, y: Math.round(y), w, h: Math.round(y) === 0 && rowH >= g0.h - .5 ? -1 : rowH}};
}

// Bande au-dessus ou au-dessous de la colonne c, haute de Hb.
function _bandeHorizontale(voisin, s, c, lay, G, Hb, avis){
  const colW = lay.W[c];
  const gv = voisin ? G(voisin.name) : null;
  const name = _vierge(voisin, gv, s, colW), g0 = G(name);
  if(!voisin) return {name, crop: {x: 0, y: s === 'haut' ? g0.h - Hb : 0, w: colW < g0.w ? colW : -1, h: Hb}};
  if(Math.abs(gv.hw - g0.hw) > .5 || Math.abs(gv.hh - g0.hh) > .5)
    avis.add(`hexagones du board ${voisin.name} d'une autre taille que ceux de ${name} : grille non raccordée`);
  const cols = colonnesVisibles(voisin, gv, lay);
  const gauche = lay.X[c];
  const k = cols.reduce((a, x) => !a || x.x < a.x ? x : a, null);
  const m = k.x - gauche, par = _mod(k.i, 2);
  // Colonne du vierge de même parité, au même x.
  let j = par;
  while(centre(g0, j, 1).x - m < -.5) j += 2;
  const L = centre(g0, j, 1).x - m;
  const x = Math.max(0, Math.round(L));
  const w = Math.min(colW, g0.w - x);
  if(w < colW - .5) avis.add(`colonne ${c + 1} plus large que le board ${name}`);
  // Vertical : centres de la colonne j du vierge alignés sur ceux de k.i.
  const bordY = s === 'haut' ? 0 : lay.haut;
  const phv = phase(voisin, gv, lay, k.i, bordY);
  const p0 = _mod(centre(g0, j, 1).y, g0.hh);
  let y;
  if(s === 'bas') y = _modOk(p0 - phv, g0.hh);
  else {
    // La bande finit au bord : y + Hb ≡ p0 - phv ; on prend le bas du vierge.
    const base = _mod(p0 - phv - Hb, g0.hh);
    y = base + Math.floor((g0.h - Hb - base) / g0.hh) * g0.hh;
    if(y < 0) y = base;
  }
  return {name, crop: {x, y: Math.round(y), w: x + w >= g0.w - .5 ? -1 : w, h: Hb}};
}

// ── Piles de l'OB hors carte (pdftovasl, « Poser en piles ») ──────
// Une pile par ligne de l'OB, dans la marge de la carte VASL : l'Axe à
// droite des boards, les Alliés et les nations sans camp à gauche, en
// rangées de 5 piles depuis le haut des boards. → place de chaque pile
// {camp, x, y} (coordonnées de la carte VASSAL), d'après l'emprise des
// boards {gauche, droite, haut} et les piles [{camp, n}] dans l'ordre.
const OB_PILES = {pas: 70, colonnes: 5, ecart: 45, rangee: 4};
function placesPiles(emprise, piles, P = OB_PILES){
  const blocs = {droite: {x0: emprise.droite + P.ecart + P.pas / 2, sens: 1}, gauche: {x0: emprise.gauche - P.ecart - P.pas / 2, sens: -1}};
  const etat = {droite: {i: 0, y: emprise.haut + P.pas / 2, h: 0}, gauche: {i: 0, y: emprise.haut + P.pas / 2, h: 0}};
  let campPrec = {};
  return piles.map(p => {
    const cote = p.camp === 'Axe' ? 'droite' : 'gauche', e = etat[cote], b = blocs[cote];
    // Nouveau camp du même côté (une nation sans camp après les Alliés) : nouvelle rangée.
    if(campPrec[cote] !== undefined && campPrec[cote] !== p.camp && e.i % P.colonnes){ e.y += e.h + P.pas / 2; e.i = 0; e.h = 0; }
    campPrec[cote] = p.camp;
    if(e.i && e.i % P.colonnes === 0){ e.y += e.h; e.h = 0; }
    // Une pile VASL monte de 4 px par pion : la rangée s'abaisse d'autant.
    const monte = Math.min(p.n - 1, 12) * P.rangee;
    const x = Math.round(b.x0 + b.sens * (e.i % P.colonnes) * P.pas), y = Math.round(e.y + monte);
    e.h = Math.max(e.h, P.pas + monte);
    e.i++;
    return {camp: p.camp, x, y};
  });
}


return {placesPiles, OB_PILES, lireEntrees, planifier, bordsDeHex, bordDuPoint, disposer, colonnesVisibles, nomBoard, estVierge, estDemi,
        VIERGES, PROFONDEUR};
})();
if(typeof module === 'object' && module.exports) module.exports = obHorsCarte;
