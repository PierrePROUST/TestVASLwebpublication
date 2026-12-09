// ═══════════════════════════════════════════════════════════════
// LA CARTE D'UN SCÉNARIO — le schéma des boards de la fiche (PDF)
// Cases du schéma et lecture de leurs numéros : schema.py du prototype
// (traits longs de max(W,H)/40, aire, rapport des côtés, remplissage ;
// numéro lu dans les 4 rotations, texte épars, confiance > 60).
// Ajouté d'après les instructions (le prototype s'arrêtait là) :
// - les aplats rouges (hexrangées hors jeu) sont effacés avant les traits ;
// - doublons (bord d'une case et de son trou) écartés ;
// - seul le schéma est gardé : au-dessus des cadres d'OB, le groupe de
//   cases jointives qui porte le plus de numéros lus ;
// - numéro non lu : on isole les taches d'encre (chaque amas à part :
//   numéro, nom d'overlay…) et on les relit ;
// - sens : le numéro est au bout gauche d'un board non retourné et se lit
//   en tournant de 90° horaire → lu à 90° = normal, à 270° = retourné.
//   Boards dessinés debout : toute la carte pivote de 90° horaire (nord à
//   droite) et chaque angle perd 90°. Lu à 0° ou 180° : sens incertain.
// - places : centres regroupés en colonnes et rangées ;
// - partie en jeu : les aplats rouges qui couvrent toute la largeur ou
//   toute la hauteur d'une case, depuis un de ses bords, sont les
//   hexrangées ou les coordonnées hors jeu (zoneEnJeu) ; ramenées au
//   board, elles donnent son recadrage (js/ob-panneau.js) ;
// - sens d'après la légende (« Only hexrows A-P on board 8… », texte du
//   PDF ou OCR sous le schéma ; sans « on board N », elle vaut pour tous
//   les boards) : le côté en jeu de la case dit où est la rangée A. Il
//   l'emporte sur le numéro (J36 : numéros droits, au bout GG des boards ;
//   un « 8 » se lit aussi à 180°) ;
// - aplats rouges en jeu : certaines fiches (ASL 137) colorent au
//   contraire la partie jouable. Quand le sens sûr du numéro (lu à 90° ou
//   270°) ne s'accorde avec la légende que si le rouge est en jeu, les
//   zones sont inversées. Sans cet indice, le rouge reste hors jeu ;
// - la légende donne aussi le recadrage exact (hexrangées entières).
// - numéros à suffixe (ASL 301 : « 16a », « 18a », demi-boards couchés) :
//   l'OCR lit aussi les lettres qui suivent un numéro de board VASL
//   (a, b, z : js/donnees/boards-vasl.js, tiré de v5boardVersions.xml) ;
//   un numéro suffixé n'est gardé que si VASL a ce board. Avant, la seule
//   liste de chiffres faisait lire « 16 » pour « 16a » (case vide, ou
//   pire le board 16).
// Rien n'est choisi à la place du joueur : une case non lue reste vide et
// signalée, la grille se corrige à la main.
// ═══════════════════════════════════════════════════════════════
const obCarte = (() => {
const O = obImage;
const lire = (im, psm, liste) => obOcr.lire(im, {psm, liste, donnees: true});

// Boards VASL (js/donnees/boards-vasl.js) ; null si la liste manque : les
// numéros sans suffixe restent lus comme avant.
const BOARDS = (() => {
  let l = typeof BOARDS_VASL !== 'undefined' ? BOARDS_VASL : null;
  if(!l && typeof require === 'function'){ try { l = require('./donnees/boards-vasl.js'); } catch(e){} }
  return l ? new Set(l) : null;
})();
// Lettres qui suivent un numéro de board VASL (« 16a », « 5b », « 10z ») :
// ajoutées à la liste de l'OCR.
const SUFFIXES = BOARDS ? [...new Set([...BOARDS].map(n => (/^\d+([a-z])$/.exec(n) || [])[1]).filter(Boolean))].sort().join('') : '';
const LISTE_NUMEROS = '0123456789' + SUFFIXES;
const RE_NUMERO = new RegExp(`^(\\d{1,2})([${SUFFIXES || 'a'}]?)$`);
// Mot lu → nom de board, ou null. Un suffixe que VASL ne connaît pas pour
// ce numéro (« 3z ») n'est pas un board : la lecture est écartée.
function numeroLu(t){
  const m = RE_NUMERO.exec(t);
  if(!m || (m[2] && !SUFFIXES.includes(m[2]))) return null;
  if(m[2] && !BOARDS.has(nomBoard(t))) return null;
  return t;
}

// Gris de la fiche, aplats rouges éclaircis : un pixel du masque rouge
// prend sa valeur (canal le plus clair) — l'aplat devient blanc, les traits
// noirs tracés par-dessus restent sombres.
function masqueRouge(rgba){
  const t = O.hsv(rgba), m = new Uint8Array(rgba.w * rgba.h);
  for(let i = 0; i < m.length; i++) if((t.H[i] < 12 || t.H[i] > 165) && t.S[i] > 70) m[i] = 1;
  return {m, V: t.V};
}
function grisSansRouge(rgba, g, rouge = masqueRouge(rgba)){
  const d = g.d.slice();
  for(let i = 0; i < d.length; i++) if(rouge.m[i]) d[i] = rouge.V[i];
  return {w: g.w, h: g.h, d};
}
// Variante pour relire un numéro posé dans l'aplat : l'aplat éclairci
// reste plus sombre que le papier, et le seuil d'Otsu, entre papier et
// aplat, y noie un petit numéro (ASL 238 : « 3 » couché dans le rouge).
// Ici un pixel rouge clair devient blanc ; l'encre reste sombre.
function grisRougeBlanc(rgba, g, rouge = masqueRouge(rgba)){
  const d = g.d.slice();
  for(let i = 0; i < d.length; i++) if(rouge.m[i]) d[i] = rouge.V[i] > 140 ? 255 : rouge.V[i];
  return {w: g.w, h: g.h, d};
}

// Partie en jeu d'une case, en fractions de la case sur la page (u de
// gauche à droite, v de haut en bas) : on retire, depuis chaque bord, les
// colonnes (puis les lignes) presque entièrement rouges. Une bande rouge
// qui ne part d'aucun bord (numéro, marque) ne compte pas. → null si la
// case n'a pas d'aplat, ou si presque tout est rouge.
function zoneEnJeu(m, W, [x, y, w, h]){
  const b = 2;   // le trait du cadre
  const x0 = x + b, y0 = y + b, cw = w - 2 * b, ch = h - 2 * b;
  if(cw < 8 || ch < 8) return null;
  const col = new Float32Array(cw), lig = new Float32Array(ch);
  for(let j = 0; j < ch; j++){
    const o = (y0 + j) * W + x0;
    for(let i = 0; i < cw; i++) if(m[o + i]){ col[i]++; lig[j]++; }
  }
  const bornes = (p, n, total) => {
    const plein = k => p[k] >= .6 * total;
    let a = 0, z = n;
    while(a < n && plein(a)) a++;
    while(z > a && plein(z - 1)) z--;
    // Moins d'un pixel ou deux de rouge au bord : le cadre, pas un aplat.
    if(a <= 2) a = 0;
    if(n - z <= 2) z = n;
    return [a / n, z / n];
  };
  const [u0, u1] = bornes(col, cw, ch);
  // Les lignes se comptent sur la partie en jeu dans l'autre sens.
  lig.fill(0);
  const i0 = Math.round(u0 * cw), i1 = Math.round(u1 * cw);
  for(let j = 0; j < ch; j++){
    const o = (y0 + j) * W + x0;
    for(let i = i0; i < i1; i++) if(m[o + i]) lig[j]++;
  }
  const [v0, v1] = bornes(lig, ch, Math.max(1, i1 - i0));
  if(u0 === 0 && u1 === 1 && v0 === 0 && v1 === 1) return null;
  if(u1 - u0 < .1 || v1 - v0 < .1) return null;
  return {u0, u1, v0, v1};
}
// Partie en jeu quand l'aplat rouge est au contraire la partie jouable :
// le complément de la zone, s'il est d'un seul tenant (un seul bord
// coupé). → zone ou null.
function inverserZone(z){
  if(!z) return null;
  const coupes = [z.u0 > 0, z.u1 < 1, z.v0 > 0, z.v1 < 1].filter(Boolean).length;
  if(coupes !== 1) return null;
  if(z.u0 > 0) return {u0: 0, u1: z.u0, v0: 0, v1: 1};
  if(z.u1 < 1) return {u0: z.u1, u1: 1, v0: 0, v1: 1};
  if(z.v0 > 0) return {u0: 0, u1: 1, v0: 0, v1: z.v0};
  return {u0: 0, u1: 1, v0: z.v1, v1: 1};
}
function casesSchema(g){
  const W = g.w, H = g.h, L = Math.floor(Math.max(W, H) / 40);
  const bw = O.binariserOtsu(g, true).img;
  const grid = O.dilater(O.ou(O.ouvrir(bw, L, 1), O.ouvrir(bw, 1, L)), 3, 3);
  const cells = [];
  for(const c of O.contours(O.inverser(grid), 'ccomp')){
    const a = c.w * c.h;
    if(a < W * H / 2000 || a > W * H / 15) continue;
    if(c.aire < 0.85 * a) continue;
    const r = Math.max(c.w, c.h) / Math.min(c.w, c.h);
    if(1.3 < r && r < 4.5) cells.push([c.x, c.y, c.w, c.h]);
  }
  // doublons : une case qui en contient une autre presque aussi grande
  const dedans = (a, b) => b[0] >= a[0] && b[1] >= a[1] && b[0] + b[2] <= a[0] + a[2] && b[1] + b[3] <= a[1] + a[3];
  // cadre qui en englobe d'autres (tour du schéma), ou doublon d'une case
  return cells.filter(a => !cells.some(b => b !== a && dedans(a, b) && b[2] * b[3] >= 0.8 * a[2] * a[3])
    && cells.filter(b => b !== a && dedans(a, b)).length < 2);
}

// Numéro d'une case : schema.py (4 rotations, texte épars, confiance > 60),
// puis la tache d'encre isolée. Chaque lecture garde sa place dans la case
// (centre du mot ramené dans la découpe) : le sens se vérifie ensuite.
const ROTS = [[0, null], [90, 'horaire'], [180, '180'], [270, 'antihoraire']];
// point (X, Y) d'une image tournée (rot) puis agrandie (k) → image de départ (bw × bh)
function versDepart(X, Y, rot, k, bw, bh){
  const x = X / k, y = Y / k;
  if(rot === 'horaire') return [y, bh - 1 - x];
  if(rot === 'antihoraire') return [bw - 1 - y, x];
  if(rot === '180') return [bw - 1 - x, bh - 1 - y];
  return [x, y];
}
// Compte des chiffres autour du mot lu : taches de sa hauteur, contiguës.
// Un trait étroit et plein est un « 1 » (Tesseract le perd : 17 → « 7 »).
// → texte corrigé, ou null si le compte contredit la lecture.
function verifierChiffres(im, m, texte){
  const hm = m.h;
  const y0 = Math.max(0, Math.floor(m.y - .3 * hm)), y1 = Math.min(im.h, Math.ceil(m.y + 1.3 * hm));
  const x0 = Math.max(0, Math.floor(m.x - 1.5 * hm)), x1 = Math.min(im.w, Math.ceil(m.x + m.w + 1.5 * hm));
  const z = O.tranche(im, y0, y1, x0, x1);
  const cc = O.composantes(O.binariserOtsu(z, true).img, 8), cyM = m.y + hm / 2 - y0;
  const cs = [];
  for(let i = 1; i < cc.n; i++){
    const [x, y, w, h, a] = cc.st[i];
    if(h < .55 * hm || h > 1.6 * hm || w > 1.2 * hm || Math.abs(y + h / 2 - cyM) > .4 * hm) continue;
    cs.push({x, w, un: w <= .42 * h && a >= .45 * w * h});
  }
  cs.sort((a, b) => a.x - b.x);
  // chaîne contiguë qui recouvre le mot
  const dedans = c => c.x + c.w >= m.x - x0 && c.x <= m.x + m.w - x0;
  let k = cs.findIndex(dedans);
  if(k < 0) return null;
  let d = k, f = k;
  while(d > 0 && cs[d].x - (cs[d - 1].x + cs[d - 1].w) <= .8 * hm) d--;
  while(f < cs.length - 1 && cs[f + 1].x - (cs[f].x + cs[f].w) <= .8 * hm) f++;
  const ch = cs.slice(d, f + 1);
  // autant de taches que de chiffres : un trait étroit est un « 1 » (1 / 4 / 7)
  // (le suffixe « a » / « b » / « z » est une tache comme un chiffre)
  if(ch.length === texte.length) return numeroLu(ch.map((c, j) => c.un && /\d/.test(texte[j]) ? '1' : texte[j]).join(''));
  const autres = ch.filter(c => !c.un).length;
  if(!texte.includes('1') && ch.length <= 2 && autres === texte.length){
    let j = 0;
    return numeroLu(ch.map(c => c.un ? '1' : texte[j++]).join(''));
  }
  return null;
}
// seuil : confiance minimale (60 pour la lecture de schema.py ; 70 pour la
// tache d'encre isolée, ajoutée au prototype : « 21 » lu « 24 » à 63).
async function lectures(images, psm, seuil = 60){
  const rs = await Promise.all(images.map(({im, psm: p}) => lire(im, p || psm, LISTE_NUMEROS)));
  const out = [];
  rs.forEach((r, k) => {
    const {ang, im, rot, kx, bw, bh, ox, oy} = images[k];
    for(const m of obOcr.mots(r.tsv)){
      const t = m.texte.trim();
      if(!numeroLu(t) || !(m.conf > seuil)) continue;
      const v = verifierChiffres(im, m, t);
      if(!v) continue;
      const [cx, cy] = versDepart(m.x + m.w / 2, m.y + m.h / 2, rot, kx, bw, bh);
      out.push({board: v, lu: t, angle: ang, conf: m.conf, cx: cx + ox, cy: cy + oy});
    }
  });
  return out;
}
// g2 : la case relue sur une autre image (aplat rouge blanchi) quand
// rien n'a été lu sur g.
async function numeroCase(g, cas, g2 = null){
  const r = await _numeroCase(g, cas);
  if(r.candidats.length || !g2) return r;
  const r2 = await _numeroCase(g2, cas);
  return r2.candidats.length ? Object.assign(r2, {mode: r2.mode + ' (aplat blanchi)'}) : r;
}
async function _numeroCase(g, [x, y, w, h]){
  const crop = O.tranche(g, y + 4, y + h - 4, x + 4, x + w - 4);
  const de = (base, k, ox, oy, psm) => ROTS.map(([ang, rot]) => ({ang, rot, kx: k, bw: base.w, bh: base.h, ox, oy, psm,
    im: O.redimensionner(rot ? O.pivoter(base, rot) : base, k, k, k === 2 ? 'lineaire' : 'cubique')}));
  let c = await lectures(de(crop, 2, 0, 0), 11);
  if(c.length) return {mode: 'schema', candidats: c, w: crop.w, h: crop.h};
  // tache d'encre : composantes de la taille d'un chiffre, loin des bords
  const bw = O.binariserOtsu(crop, true).img, cc = O.composantes(bw, 8), cote = Math.min(crop.w, crop.h);
  const k = [];
  for(let i = 1; i < cc.n; i++){
    const [cx, cy, cw, ch, a] = cc.st[i];
    if(Math.max(cw, ch) < .08 * cote || Math.max(cw, ch) > .6 * cote || a < 12) continue;
    if(cx <= 1 || cy <= 1 || cx + cw >= crop.w - 1 || cy + ch >= crop.h - 1) continue;
    k.push(i);
  }
  if(!k.length) return {mode: 'tache', candidats: [], w: crop.w, h: crop.h};
  const grand = Math.max(...k.map(i => Math.max(cc.st[i][2], cc.st[i][3])));
  const garde = k.filter(i => Math.max(cc.st[i][2], cc.st[i][3]) >= .5 * grand);
  // Amas : taches proches (les chiffres d'un nombre). Un numéro et une
  // autre marque de la case (nom d'overlay « OG1 » au bout opposé…) sont
  // deux amas, relus chacun à part ; un amas qui couvre la case ne l'est pas.
  c = [];
  for(const a of _amas(garde.map(i => cc.st[i]))){
    const [x0, y0, x1, y1] = a;
    if((x1 - x0) > .5 * crop.w && (y1 - y0) > .5 * crop.h) continue;
    const tx = Math.max(0, x0 - 3), ty = Math.max(0, y0 - 3);
    const z = O.bordure(O.tranche(crop, ty, y1 + 3, tx, x1 + 3), 10, 10, 10, 10);
    const kz = Math.max(1, Math.min(4, 60 / Math.max(1, Math.min(x1 - x0, y1 - y0))));
    let l = await lectures(de(z, kz, tx - 10, ty - 10, 8), 8, 70);
    if(!l.length) l = await lectures(de(z, kz, tx - 10, ty - 10, 10), 10, 70);
    c.push(...l);
  }
  return {mode: 'tache', candidats: c, w: crop.w, h: crop.h};
}
// Amas de taches [x, y, w, h] : deux taches vont ensemble si l'écart
// entre leurs boîtes est au plus 0,8 fois la plus grande. → [[x0, y0, x1, y1]]
function _amas(st){
  const n = st.length, grp = st.map((_, i) => i);
  const racine = i => grp[i] === i ? i : (grp[i] = racine(grp[i]));
  for(let i = 0; i < n; i++) for(let j = i + 1; j < n; j++){
    const [ax, ay, aw, ah] = st[i], [bx, by, bw, bh] = st[j];
    const tol = .8 * Math.max(aw, ah, bw, bh);
    const dx = Math.max(0, bx - (ax + aw), ax - (bx + bw)), dy = Math.max(0, by - (ay + ah), ay - (by + bh));
    if(dx <= tol && dy <= tol) grp[racine(i)] = racine(j);
  }
  const m = new Map();
  st.forEach(([x, y, w, h], i) => {
    const r = racine(i), b = m.get(r);
    m.set(r, b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + w), Math.max(b[3], y + h)] : [x, y, x + w, y + h]);
  });
  return [...m.values()];
}

// Groupes de cases jointives (boîtes qui se touchent, à 1 % de la page près).
function groupes(cases, W){
  const tol = Math.max(4, W * .01), n = cases.length, grp = cases.map((_, i) => i);
  const racine = i => grp[i] === i ? i : (grp[i] = racine(grp[i]));
  const touche = (a, b) => a[0] - tol <= b[0] + b[2] && b[0] - tol <= a[0] + a[2] && a[1] - tol <= b[1] + b[3] && b[1] - tol <= a[1] + a[3];
  for(let i = 0; i < n; i++) for(let j = i + 1; j < n; j++) if(touche(cases[i], cases[j])) grp[racine(i)] = racine(j);
  const m = new Map();
  cases.forEach((c, i) => { const r = racine(i); if(!m.has(r)) m.set(r, []); m.get(r).push(i); });
  return [...m.values()];
}
// Numéros proposés pour une case, toutes lectures confondues (même celles
// que la place ou le sens contredisent), du plus sûr au moins sûr.
// → [{board, nom, conf}]
function propositions(candidats){
  const m = new Map();
  for(const x of candidats || []){
    const k = nomBoard(x.board).replace(/^0(?=\d)/, '');
    if(!m.has(k) || m.get(k).conf < x.conf) m.set(k, {board: k, nom: nomBoard(k), conf: Math.round(x.conf)});
  }
  return [...m.values()].sort((a, b) => b.conf - a.conf);
}
// Valeurs regroupées : indice de groupe pour chaque valeur (écart > seuil).
function rangs(vals, seuil){
  const ordre = vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const out = new Array(vals.length);
  let k = -1, prec = -Infinity;
  for(const [v, i] of ordre){ if(v - prec > seuil) k++; out[i] = k; prec = v; }
  return out;
}
// « 8 » → « 08 » ; un numéro suffixé garde le nom VASL (« 6a », « 16a »).
function nomBoard(n){
  const m = /^0*(\d+)([a-z]*)$/.exec(String(n));
  if(!m) return String(n);
  return m[2] ? m[1] + m[2] : (+m[1] < 10 ? '0' : '') + (+m[1]);
}

// fiche : {rgba, gris} ; limiteY : haut du premier cadre d'OB (ou null).
// → {cases: [{cas, board, angle, conf, mode}], vertical, boards:
//   [{nom, numero, col, row, reversed, sens, cas}], vides: [{col, row, cas}],
//   nx, ny}
async function lireSchema(fiche, {limiteY = null} = {}){
  const g0 = fiche.gris, rouge = masqueRouge(fiche.rgba), g = grisSansRouge(fiche.rgba, g0, rouge);
  let cand = casesSchema(g);
  if(limiteY !== null) cand = cand.filter(c => c[1] + c[3] <= limiteY);
  const gBlanc = grisRougeBlanc(fiche.rgba, g0, rouge);
  const lus = await Promise.all(cand.map(c => numeroCase(g, c, gBlanc)));
  const cases = cand.map((cas, i) => ({cas, lus: lus[i]}));
  if(!cases.length) return {cases, boards: [], vides: [], nx: 0, ny: 0, vertical: false};
  const vertical = cases.filter(c => c.cas[3] > c.cas[2]).length > cases.length / 2;
  // lecture retenue : sens (angle ramené à la carte) et place du numéro
  // d'accord — bout gauche si normal (90°), bout droit si retourné (270°) ;
  // une lecture qui les contredit est la même lue à l'envers (6 / 9).
  for(const c of cases){
    const {candidats, w, h} = c.lus;
    const ok = candidats.map(x => {
      const a = vertical ? (x.angle + 270) % 360 : x.angle;
      const f = vertical ? 1 - x.cy / h : x.cx / w;
      const sens = a === 90 ? 'normal' : a === 270 ? 'retourné' : 'incertain';
      const accord = sens === 'incertain' || (sens === 'normal' ? f < .5 : f > .5);
      return Object.assign({}, x, {sens, accord});
    }).filter(x => x.accord);
    const sur = ok.filter(x => x.sens !== 'incertain');
    const pool = sur.length ? sur : ok;
    const best = pool.reduce((m, x) => !m || x.conf > m.conf ? x : m, null);
    Object.assign(c, best ? {board: best.board, angle: best.angle, conf: best.conf, sens: best.sens, mode: c.lus.mode} : {board: null});
  }
  // le schéma : le groupe jointif qui a le plus de numéros (puis le plus haut)
  const gs = groupes(cand, g.w).map(ix => ({ix, n: ix.filter(i => cases[i].board).length, y: Math.min(...ix.map(i => cand[i][1]))}));
  gs.sort((a, b) => b.n - a.n || a.y - b.y);
  const sch = gs[0].ix.map(i => cases[i]);
  // centres dans le repère de la carte (pivotée de 90° horaire si debout)
  const pts = sch.map(c => {
    const cx = c.cas[0] + c.cas[2] / 2, cy = c.cas[1] + c.cas[3] / 2;
    return vertical ? [-cy, cx] : [cx, cy];
  });
  const larg = sch.map(c => vertical ? c.cas[3] : c.cas[2]), haut = sch.map(c => vertical ? c.cas[2] : c.cas[3]);
  const med = l => l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)];
  const cols = rangs(pts.map(p => p[0]), med(larg) / 2), rows = rangs(pts.map(p => p[1]), med(haut) / 2);
  const boards = [], vides = [];
  sch.forEach((c, i) => {
    const place = {col: cols[i], row: rows[i], cas: c.cas, enJeu: zoneEnJeu(rouge.m, g.w, c.cas),
                   propositions: propositions(c.lus.candidats)};
    if(!c.board){ vides.push(place); return; }
    boards.push(Object.assign(place, {nom: nomBoard(c.board), numero: c.board, reversed: c.sens === 'retourné', sens: c.sens, angle: c.angle, conf: c.conf, mode: c.mode}));
  });
  // Sens d'après la légende (« Only hexrows A-P on board 8… ») : plus
  // sûr que le numéro, dont la place varie selon les fiches et qui se lit
  // pareil à l'envers (8, 0…). Texte de la page, sinon lecture de la
  // légende sous le schéma. Une légende sans board (« Only hexrows A-P
  // are playable ») vaut pour tous.
  let rougeEnJeu = false;
  if(boards.concat(vides).some(b => b.enJeu)){
    const nomme = ps => ps.has('*') || boards.some(b => ps.has(b.nom));
    let plages = plagesEnJeu(fiche.texte);
    if(!nomme(plages)) plages = plagesEnJeu(await legende(g, sch.map(c => c.cas)));
    const plageDe = b => plages.get(b.nom) || plages.get('*');
    // Rouge en jeu ou hors jeu : le numéro lu dans un sens sûr départage.
    let enJeu = 0, horsJeu = 0;
    for(const b of boards){
      const p = plageDe(b);
      if(!p || !b.enJeu || b.sens === 'incertain') continue;
      const sh = sensParPlage(b.enJeu, p, vertical), si = sensParPlage(inverserZone(b.enJeu), p, vertical);
      if(si === b.sens && sh !== b.sens) enJeu++;
      else if(sh === b.sens && si !== b.sens) horsJeu++;
    }
    rougeEnJeu = enJeu > horsJeu;
    if(rougeEnJeu) for(const b of boards.concat(vides)) b.enJeu = inverserZone(b.enJeu);
    for(const b of boards){
      const p = plageDe(b), s = p && sensParPlage(b.enJeu, p, vertical);
      if(!s) continue;
      b.legende = p.texte + (plages.has(b.nom) ? ` on board ${b.numero}` : '');
      if(s !== b.sens) b.corrige = b.sens;
      b.sens = s; b.reversed = s === 'retourné';
      b.plage = rangeesGardees(p);
    }
    // Case non lue : la légende pour tous les boards (« Only hexrows A-P
    // are playable ») propose son sens et son recadrage, pour le board que
    // le joueur y mettra.
    const tous = plages.get('*');
    if(tous) for(const v of vides){
      const s = sensParPlage(v.enJeu, tous, vertical);
      if(!s) continue;
      Object.assign(v, {legende: tous.texte, sens: s, reversed: s === 'retourné', plage: rangeesGardees(tous)});
    }
  }
  const nx = Math.max(...cols) + 1, ny = Math.max(...rows) + 1;
  return {cases, boards, vides, nx, ny, vertical, rougeEnJeu};
}
// Hexrangées gardées d'après une plage de la légende (indices, A = 0) :
// la plage si elle est en jeu, sinon ce qui reste à côté d'elle.
// dernier : indice de la dernière hexrangée du board (GG = 32).
// → {de, a} (a = null : jusqu'au bout) ou null.
function rangeesGardees(p, dernier = 32){
  if(!p) return null;
  if(!p.hors) return {de: p.de, a: p.a >= dernier ? null : p.a};
  if(p.de === 0) return {de: p.a + 1, a: null};
  if(p.a >= dernier) return {de: 0, a: p.de - 1};
  return null;
}

// Hexrangées en jeu nommées par la fiche : « hexrows A-P on board 8 »
// (« B » lu pour 8, « O » pour 0… dans les PDF passés à l'OCR) ; sans
// board (« Only hexrows A-P are playable »), la plage vaut pour tous :
// clé « * ». Le tiret peut venir comme « · » du texte d'un PDF scanné.
// → Map(nom du board ou « * » → {de, a, hors, texte}), indices de
// colonnes (A = 0).
function plagesEnJeu(texte){
  const out = new Map();
  if(!texte) return out;
  const col = l => { const u = l.toUpperCase(); return (u.charCodeAt(0) - 65) + 26 * (u.length - 1); };
  const chiffre = n => n.replace(/[Bb]/g, '8').replace(/[OoQD]/g, '0').replace(/[Il|]/g, '1').replace(/[Ss]/g, '5');
  // « hexrows A-P on board 8 and R-GG on board 20 » : chaque plage qui
  // suit « hexrows », jusqu'à la fin de la phrase.
  const tiret = '\\s*(?:[-–—‐‑·•~]|to|thru|through)\\s*';
  const plage = new RegExp(`([A-Z])(\\1?)${tiret}([A-Z])(\\3?)\\s+(?:on|of)\\s+boards?\\s+([0-9BOQDSIl|]{1,3})([abz]?)(?![0-9A-Za-z])`, 'gi');
  const seule = new RegExp(`^\\s*([A-Z])(\\1?)${tiret}([A-Z])(\\3?)(?![A-Za-z0-9])`, 'i');
  const t = String(texte).replace(/\s+/g, ' ');
  for(const h of t.matchAll(/hex\s*-?\s*rows?\s/gi)){
    const suite = t.slice(h.index + h[0].length, h.index + h[0].length + 160).split(/[;()]|\.\s+[A-Z][a-z]/)[0];
    // « … are not playable », « … are NA » : les hexrangées nommées sont
    // hors jeu.
    const hors = /\b(?:not|NA|N\/A)\b|inaccessible|off[- ]?board/i.test(suite);
    let nomme = false;
    for(const m of suite.matchAll(plage)){
      const n = chiffre(m[5]);
      if(!/^\d+$/.test(n)) continue;
      const de = col(m[1] + m[2]), a = col(m[3] + m[4]);
      if(a <= de) continue;
      out.set(nomBoard(n + m[6].toLowerCase()), {de, a, hors, texte: `hexrows ${(m[1] + m[2]).toUpperCase()}-${(m[3] + m[4]).toUpperCase()}`});
      nomme = true;
    }
    // « Only hexrows A-P are playable » : pas de board nommé.
    const m = !nomme && seule.exec(suite);
    if(m && !out.has('*')){
      const de = col(m[1] + m[2]), a = col(m[3] + m[4]);
      if(a > de) out.set('*', {de, a, hors, texte: `hexrows ${(m[1] + m[2]).toUpperCase()}-${(m[3] + m[4]).toUpperCase()}`});
    }
  }
  return out;
}
// Texte sous le schéma (la légende), lu par l'OCR.
async function legende(g, cases){
  const x0 = Math.min(...cases.map(c => c[0])), x1 = Math.max(...cases.map(c => c[0] + c[2]));
  const y0 = Math.max(...cases.map(c => c[1] + c[3])), haut = y0 - Math.min(...cases.map(c => c[1]));
  const w = x1 - x0;
  const a = Math.max(0, Math.round(x0 - w)), z = Math.min(g.w, Math.round(x1 + w));
  const b = Math.min(g.h, Math.round(y0 + 3)), e = Math.min(g.h, Math.round(y0 + Math.max(40, .5 * haut)));
  if(e - b < 10 || z - a < 10) return '';
  try {
    const im = O.redimensionner(O.tranche(g, b, e, a, z), 2, 2, 'cubique');
    return await obOcr.lire(im, {psm: 6});
  } catch(err){ if(err && err.message === OB_ARRET) throw err; return ''; }
}
// Sens d'un board d'après le côté de sa case qui est en jeu (repère de la
// carte) et les hexrangées nommées : A-P en jeu à droite → retourné,
// R-GG en jeu à droite → normal. → 'normal', 'retourné' ou null.
// Plage dite hors jeu : le côté en jeu est l'autre. La largeur en jeu doit
// aller avec la plage (board de 33 colonnes, à un quart près).
function sensParPlage(z, p, vertical){
  if(!z) return null;
  const [fx0, fx1] = vertical ? [1 - z.v1, 1 - z.v0] : [z.u0, z.u1];
  const gauche = fx0 <= .02 && fx1 < .98, droite = fx0 > .02 && fx1 >= .98;
  if(gauche === droite) return null;
  const f = (p.a - p.de + 1) / 33;
  if(Math.abs((p.hors ? 1 - f : f) - (fx1 - fx0)) > .25) return null;
  const nommeeA = p.de === 0, nommeeFin = p.a >= 32;
  if(nommeeA === nommeeFin) return null;
  const coteA = p.hors ? !nommeeA : nommeeA;
  return coteA === gauche ? 'normal' : 'retourné';
}

// Recadrage d'un board d'après sa partie en jeu sur la fiche : fractions
// de la case ramenées au repère de la carte (pivotée de 90° horaire si les
// boards sont debout), puis à l'image du board (miroir s'il est retourné),
// puis aux hexrangées et coordonnées de « Crop boards ». Une borne tombée
// sur un centre d'hexagone coupe au milieu de la rangée ; entre deux
// centres, à la rangée entière (« nearest full hex row »).
// g : géométrie du board (geoBoard). → {row1, row2, coord1, coord2, plein}
// ou null.
function recadrageLu(z, g, {vertical = false, reversed = false} = {}){
  if(!z) return null;
  let [fx0, fx1, fy0, fy1] = vertical ? [1 - z.v1, 1 - z.v0, z.u0, z.u1] : [z.u0, z.u1, z.v0, z.v1];
  if(reversed) [fx0, fx1, fy0, fy1] = [1 - fx1, 1 - fx0, 1 - fy1, 1 - fy0];
  const hw = g.hw, hh = g.hh, dernier = (g.cols || 33) - 1, rangs = g.rows || 10;
  const lettre = i => hexrow(Math.max(0, Math.min(dernier, i))).toLowerCase();
  const votes = [];
  let row1 = '', row2 = '', coord1 = '', coord2 = '';
  if(fx0 > .005){
    const f = (fx0 * g.w - g.x0) / hw, milieu = Math.abs(f - Math.round(f)) <= .25;
    const i = milieu ? Math.round(f) : Math.ceil(f);
    if(i > 0){ row1 = lettre(i); votes.push(milieu); }
  }
  if(fx1 < .995){
    const f = (fx1 * g.w - g.x0) / hw, milieu = Math.abs(f - Math.round(f)) <= .25;
    const i = milieu ? Math.round(f) : Math.floor(f);
    if(i < dernier){ row2 = lettre(i); votes.push(milieu); }
  }
  if(fy0 > .005){
    const c = Math.round((fy0 * g.h - g.y0 + hh / 2) / hh + 1);
    if(c > 1) coord1 = String(Math.min(rangs, c));
  }
  if(fy1 < .995){
    const c = Math.round((fy1 * g.h - g.y0 - hh / 2) / hh + 1);
    if(c < rangs) coord2 = String(Math.max(1, c));
  }
  if(!row1 && !row2 && !coord1 && !coord2) return null;
  return {row1, row2, coord1, coord2, plein: votes.length > 0 && votes.every(v => !v)};
}

// Numéro du scénario : nom du fichier (« ASL019… » → « 19 »), sinon le
// texte de la page (« ASL SCENARIO 19 »).
function numeroScenario(nomFichier, texte = ''){
  const m = /(?:^|[^A-Z0-9])ASL[\s_-]*0*(\d{1,3})(?!\d)/i.exec(nomFichier || '')
    || /ASL\s+SCENARIO\s+0*(\d{1,3})\b/i.exec(texte || '');
  return m ? m[1] : null;
}
// Entrée d'un SSRControls → n° du scénario : « 19: Backs To The Sea »,
// « 137 - Italian Brothers », « Scenario 137 - Italian Brothers »,
// « Scenario 245 (J90) - … » (bd17 et bd06 de VASL nomment ainsi l'overlay
// de vignes d'Italian Brothers). Zéros de tête ôtés, comme numeroScenario.
const idEntreeSso = nom => {
  const m = /^\s*(?:Scenario\s+)?([A-Za-z]*\d+[A-Za-z]?)\s*(?::|-|\()/i.exec(nom || '');
  return m ? m[1].replace(/^0+(?=\d)/, '') : null;
};

return {lireSchema, recadrageLu, rangeesGardees, numeroScenario, idEntreeSso, nomBoard, _interne: {numeroLu, grisRougeBlanc, propositions, plagesEnJeu, sensParPlage, inverserZone, rangeesGardees, casesSchema, numeroCase, grisSansRouge, masqueRouge, zoneEnJeu}};
})();
if(typeof module === 'object' && module.exports) module.exports = obCarte;
