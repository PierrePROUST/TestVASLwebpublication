// ═══════════════════════════════════════════════════════════════
// RUBBLE GENERATION CHECK — SSR TotR4.3 (Twilight of the Reich)
// Une fiche (ASL 300 : « Prior to setup, make a Rubble Generation Check
// (SSR TotR4.3) for all multi-hex buildings on board 71 ») demande, avant
// la mise en place, un DR par hexagone des bâtiments visés :
// - DR final = 2d6, +1 si le bâtiment est en bois ; ≥ 9 : l'hexagone est
//   en décombres (B24.1), du rez-de-chaussée vers le haut ;
// - un hexagone à étage(s) mis en décombres, par ce contrôle ou par une
//   chute, fait aussitôt un DR « Falling Rubble » : dé coloré +1 par
//   niveau non-Rooftop au-dessus du sol ; ≤ 4 rien, 5-6 Falling Debris
//   (B37.5 : Debris dans toutes les routes et tous les vergers adjacents),
//   ≥ 7 Falling Rubble (B24.12) : le dé blanc donne le côté (1 nord, puis
//   sens horaire, nord de la carte affichée, même board retourné) ; tombé dans un
//   bâtiment, il le met en décombres (et la chute se poursuit s'il a des
//   étages), ailleurs il y fait un hexagone de décombres du matériau du
//   bâtiment d'où ils tombent, qui remplace un Debris. Un hexagone Wide
//   City Boulevard reçoit un Debris normal.
// Les bâtiments viennent de la carte LOS (js/los-moteur.js) : hexagones
// de bâtiment reliés par le dessin du bâtiment sur leur côté commun.
// Le joueur coche ce qui est lancé ; rien n'est posé sans lui
// (js/ob-panneau.js : fenêtre « Rubble Generation Check »).
// Fonctions pures (la carte et les dés sont donnés) : testables sous Node.
// ═══════════════════════════════════════════════════════════════
const obDecombres = (() => {

// Paramètres par module (feuille « TotR SSR », Revised June 2026). Une
// autre version, ou un autre module à la même procédure, s'ajoute ici.
const MODULES = {
  TotR: {nom: 'Twilight of the Reich', regle: 'SSR TotR4.3', seuil: 9, drmBois: 1,
         chuteDebris: 5, chuteRubble: 7, drmNiveau: 1},
};
// Pions VASL (relevés dans une partie VASL 6.7.5) : gpid de la palette et
// image de la couche à montrer.
const PIONS = {
  pierre: {gpid: '4134', image: 'RubbleStone', nom: 'Stone Rubble'},
  bois:   {gpid: '4133', image: 'RubbleWood', nom: 'Wood Rubble'},
  debris: {gpid: '15594', image: 'Debris', nom: 'Debris'},
};
// Dé blanc → côté de la carte LOS (0 nord, 1 nord-est… 5 nord-ouest).
const COTE_DU_DE = d => (d - 1) % 6;
const NOMS_COTES = ['nord', 'nord-est', 'sud-est', 'sud', 'sud-ouest', 'nord-ouest'];

const cle = h => (h.board || '') + h.getName();
const nomHex = h => (h.board || '') + h.getName();

// Hexagone de bâtiment : {bois, niveaux, terrain} ou null. Niveaux : les
// lieux au-dessus du sol, toit exclu (B23.8 : le Rooftop n'est pas un
// niveau du bâtiment). Une place de marché (Marketplace) n'en est pas un.
function infoHex(h){
  const c = h && h.getCenterLocation(), t = c && c.getTerrain();
  if(!t || !t.isBuilding() || t.getLOSCategory() === 'MARKETPLACE') return null;
  let n = 0;
  for(let l = c.getUpLocation(); l; l = l.getUpLocation()){
    const lt = l.getTerrain();
    if(lt && lt.getName() === 'Rooftop') break;
    n++;
  }
  return {bois: /wood/i.test(t.getName()), niveaux: n, terrain: t.getName()};
}
// Route ou verger (cible d'un Falling Debris, B37.5) : terrain du centre.
function routeOuVerger(h){
  const t = h && h.getCenterLocation().getTerrain();
  if(!t) return false;
  return (typeof t.isRoad === 'function' && t.isRoad()) || /road|orchard/i.test(t.getName());
}
function _cote(m, a, b){
  for(let s = 0; s < 6; s++) if(m.getAdjacentHex(a, s) === b) return s;
  return -1;
}
// Deux hexagones voisins du même bâtiment : bâtiment des deux côtés, et le
// côté qui les sépare en est aussi (comme _batimentRelie de js/mf.js).
function relies(m, a, b){
  const s = _cote(m, a, b);
  if(s < 0 || !infoHex(a) || !infoHex(b)) return false;
  const ta = a.getHexsideLocation(s), tb = b.getHexsideLocation((s + 3) % 6);
  const t1 = ta && ta.getTerrain(), t2 = tb && tb.getTerrain();
  return !!((t1 && t1.isBuilding()) || (t2 && t2.isBuilding()));
}

// Un board « hors carte » (bout de carte ajouté pour les entrées) n'est
// pas en jeu.
function _horsJeu(m, h){
  const b = (m.boards || []).find(x => x.name === h.board);
  return !!(b && b.horsCarte);
}
const _ordreHex = (a, b) => String(a.board).localeCompare(String(b.board), undefined, {numeric: true})
  || a.getColumnNumber() - b.getColumnNumber() || a.getRowNumber() - b.getRowNumber();

// Bâtiments de la carte visés par la portée lue sur la fiche
// (obSsr.lireRubbleCheck). → [{id, hexes: [{h, cle, nom, bois, niveaux}],
// bois, multi, coche, nom}] dans l'ordre des boards puis des colonnes.
// Les bâtiments d'un seul hexagone des boards visés sont rendus aussi, non
// cochés quand la fiche ne parle que de « multi-hex buildings » : le
// joueur tranche (rowhouses, bâtiments coupés par le bord du board…).
function batiments(m, portee){
  const p = portee || {};
  const vise = new Set((p.hexes || []).map(x => String(x.board || '').toLowerCase() + x.hex.toUpperCase()));
  const boards = (p.boards || []).map(String);
  const tous = [];
  for(const col of m.getHexGrid()) for(const h of col) if(infoHex(h) && h.board && !_horsJeu(m, h)) tous.push(h);
  const groupe = new Map();
  const out = [];
  for(const h of tous){
    if(groupe.has(h)) continue;
    const g = [h];
    groupe.set(h, g);
    for(let i = 0; i < g.length; i++)
      for(let s = 0; s < 6; s++){
        const a = m.getAdjacentHex(g[i], s);
        if(!a || groupe.has(a) || !a.board || _horsJeu(m, a) || !relies(m, g[i], a)) continue;
        groupe.set(a, g); g.push(a);
      }
    g.sort(_ordreHex);
    const surBoard = !boards.length || g.some(x => boards.includes(String(x.board)));
    const nomme = g.some(x => vise.has(String(x.board).toLowerCase() + x.getName().toUpperCase()));
    if(vise.size ? !nomme : !surBoard) continue;
    const hexes = g.map(x => Object.assign({h: x, cle: cle(x), nom: nomHex(x)}, infoHex(x)));
    const multi = g.length > 1;
    out.push({hexes, multi, bois: hexes.every(x => x.bois), mixte: hexes.some(x => x.bois) && !hexes.every(x => x.bois),
              coche: vise.size ? true : p.multi ? multi : true,
              nom: hexes.map(x => x.nom).join(', '), board: g[0].board, texte: texteHexes(g, g[0].board), erreurs: [], inconnus: [],
              boisSaisi: hexes.every(x => x.bois), niveauxSaisis: Math.max(...hexes.map(x => x.niveaux))});
  }
  out.sort((a, b) => _ordreHex(a.hexes[0].h, b.hexes[0].h));
  out.forEach((b, i) => { b.id = i + 1; });
  return out;
}

// ── Saisie du joueur ─────────────────────────────────────────────
// La détection (carte LOS) ou la lecture de la fiche peut se tromper :
// bâtiment non reconnu, hexagone manquant, mauvais board. Le joueur
// corrige la liste : un bâtiment = ses hexagones, « H6 H7 H8 » sur le
// board du bâtiment, ou « 12aH6 » avec le board.
const _memeBoard = (a, b) => String(a).toLowerCase() === String(b).toLowerCase()
  || (/^\d+$/.test(a) && /^\d+$/.test(b) && +a === +b);
const nomsBoards = m => (m.boards || []).filter(b => !b.horsCarte).map(b => b.name);
// Hexagone de la carte LOS par board et nom (« H6 »), ou null.
function trouverHex(m, board, nom){
  const n = String(nom).toUpperCase();
  for(const col of m.getHexGrid()) for(const h of col)
    if(h && h.board && _memeBoard(h.board, board) && String(h.getName()).toUpperCase() === n && !_horsJeu(m, h)) return h;
  return null;
}
// Texte d'hexagones → {hexes: [h], erreurs: ['H66 : …']}, sans doublon.
// « 12aH6 » : le board devant le nom ; « H6 » : sur boardDefaut.
function lireHexes(m, texte, boardDefaut){
  const boards = nomsBoards(m);
  const hexes = [], erreurs = [];
  for(const brut of String(texte || '').split(/[\s,;]+/).filter(Boolean)){
    const t = /^(.*?)([a-z])(\2?)(\d{1,2})$/i.exec(brut);
    if(!t){ erreurs.push(`${brut} : nom d’hexagone illisible`); continue; }
    const nom = (t[2] + t[3]).toUpperCase() + t[4];
    let board = boardDefaut;
    if(t[1]){
      board = boards.find(b => _memeBoard(b, t[1].replace(/[-_:]$/, '')));
      if(!board){ erreurs.push(`${brut} : board ${t[1]} absent de la carte`); continue; }
    }
    if(!board){ erreurs.push(`${brut} : board à préciser (ex. ${boards[0] || '12a'}${nom})`); continue; }
    const h = trouverHex(m, board, nom);
    if(!h){ erreurs.push(`${brut} : absent du board ${board}`); continue; }
    if(!hexes.includes(h)) hexes.push(h);
  }
  return {hexes, erreurs};
}
// Hexagones d'un bâtiment en texte : sans le board quand c'est le sien.
const texteHexes = (hexes, board) => hexes.map(x => { const h = x.h || x; return _memeBoard(h.board, board) ? h.getName() : nomHex(h); }).join(' ');

// Bâtiment saisi (ou corrigé) par le joueur. Un hexagone que la carte LOS
// ne voit pas comme un bâtiment est compté comme le joueur le dit :
// matériau et niveaux du bâtiment (repli : ceux des hexagones reconnus).
// → même forme que batiments(), plus board, texte, erreurs, inconnus.
function batimentSaisi(m, texte, board, {bois = null, niveaux = null, coche = true} = {}){
  const {hexes: hs, erreurs} = lireHexes(m, texte, board);
  hs.sort(_ordreHex);
  const infos = hs.map(infoHex), connus = infos.filter(Boolean);
  const boisDefaut = bois != null ? bois : connus.length ? connus.every(x => x.bois) : false;
  const nivDefaut = niveaux != null ? niveaux : connus.length ? Math.max(...connus.map(x => x.niveaux)) : 0;
  const hexes = hs.map((h, i) => Object.assign({h, cle: cle(h), nom: nomHex(h)},
    infos[i] || {bois: boisDefaut, niveaux: nivDefaut, terrain: 'non reconnu par la carte LOS', saisi: true}));
  const b0 = hs.length ? hs[0].board : board;
  return {hexes, multi: hexes.length > 1, bois: hexes.length > 0 && hexes.every(x => x.bois),
          mixte: hexes.some(x => x.bois) && !hexes.every(x => x.bois), coche: coche && hexes.length > 0,
          nom: hexes.map(x => x.nom).join(', '), board: b0, texte: texteHexes(hs, b0), erreurs,
          inconnus: hexes.filter(x => x.saisi).map(x => x.nom), boisSaisi: boisDefaut, niveauxSaisis: nivDefaut};
}
// Hexagones déclarés bâtiments par le joueur : cle → info (pour les
// chutes qui y tombent).
function infosSaisies(liste){
  const out = new Map();
  for(const b of liste) for(const x of b.hexes) if(x.saisi) out.set(x.cle, {bois: x.bois, niveaux: x.niveaux, terrain: x.terrain});
  return out;
}

// Déroule le contrôle sur les bâtiments cochés. lancer(cat, h) → {c, b} :
// dé coloré, dé blanc de l'hexagone h testé (dés tirés par js/ob-panneau.js,
// ou des dés imposés pour les essais). dejaPose(cle) → 'pierre' | 'bois' | 'debris'
// | null : pions déjà sur la carte.
// → {etapes: [{nom, texte, niveau, h, jet}], poses: [{h, cle, nom, type}], drs}
//   etapes : le récit, ligne par ligne (niveau 1 : une chute) ; h :
//   l'hexagone testé, jet : {cat, c, b} du DR de la ligne (null sans DR) ;
//   poses : l'état final, un pion par hexagone (pierre, bois, debris).
function derouler(m, liste, lancer, {module = 'TotR', dejaPose = () => null, saisis = null} = {}){
  const P = MODULES[module] || MODULES.TotR;
  const declares = saisis || infosSaisies(liste);
  const infoDe = h => infoHex(h) || declares.get(cle(h)) || null;
  const etat = new Map();              // cle → {h, type}
  const etapes = [];
  let drs = 0;
  const type = k => (etat.get(k) || {}).type || dejaPose(k) || null;
  const enDecombres = k => /^(pierre|bois)$/.test(type(k) || '');
  // Chaque DR est suivi d'une ligne du récit, qui le porte.
  let jet = null;
  const tirer = (cat, h) => { const r = lancer(cat, h); drs++; jet = {cat, c: r.c, b: r.b}; return r; };
  const dire = (h, texte, niveau = 0) => { etapes.push({nom: h ? nomHex(h) : '', texte, niveau, h, jet}); jet = null; };

  // Hexagone de bâtiment mis en décombres ; chute s'il a des étages.
  function decombres(h, info, niveau){
    etat.set(cle(h), {h, type: info.bois ? 'bois' : 'pierre'});
    if(info.niveaux > 0) chute(h, info, niveau);
  }
  function chute(h, info, niveau){
    const r = tirer('Falling Rubble', h);
    const f = r.c + P.drmNiveau * info.niveaux;
    const calc = `dr coloré ${r.c} + ${info.niveaux} (niveau${info.niveaux > 1 ? 'x' : ''}) = ${f}`;
    if(f < P.chuteDebris){ dire(h, `chute : ${calc} → aucun effet`, niveau + 1); return; }
    if(f < P.chuteRubble){
      const cibles = [];
      for(let s = 0; s < 6; s++){
        const a = m.getAdjacentHex(h, s);
        if(!a || !a.board || _horsJeu(m, a) || !routeOuVerger(a) || infoDe(a)) continue;
        const k = cle(a);
        if(enDecombres(k)) continue;
        if(type(k) !== 'debris') etat.set(k, {h: a, type: 'debris'});
        cibles.push(nomHex(a));
      }
      dire(h, `chute : ${calc} → Falling Debris (B37.5) : ${cibles.length ? 'Debris en ' + cibles.join(', ') : 'aucune route ni aucun verger adjacent'}`, niveau + 1);
      return;
    }
    const s = COTE_DU_DE(r.b), a = m.getAdjacentHex(h, s);
    const vers = `dé blanc ${r.b} : vers le ${NOMS_COTES[s]}`;
    if(!a || !a.board || _horsJeu(m, a)){ dire(h, `chute : ${calc} → Falling Rubble (B24.12), ${vers}, hors de la carte : sans effet`, niveau + 1); return; }
    const k = cle(a), ia = infoDe(a);
    if(enDecombres(k)){ dire(h, `chute : ${calc} → Falling Rubble, ${vers} : ${nomHex(a)}, déjà en décombres`, niveau + 1); return; }
    if(ia){
      dire(h, `chute : ${calc} → Falling Rubble, ${vers} : le bâtiment ${nomHex(a)} passe en décombres`, niveau + 1);
      decombres(a, ia, niveau + 1);
      return;
    }
    const remplace = type(k) === 'debris' ? ' (remplace le Debris)' : '';
    etat.set(k, {h: a, type: info.bois ? 'bois' : 'pierre'});
    dire(h, `chute : ${calc} → Falling Rubble, ${vers} : décombres en ${nomHex(a)}${remplace}`, niveau + 1);
  }

  for(const b of liste){
    if(!b.coche || b.fait) continue;
    for(const x of b.hexes){
      const k = cle(x.h);
      if(enDecombres(k)){ dire(x.h, 'déjà en décombres : pas de DR'); continue; }
      const r = tirer('Rubble Generation', x.h);
      const f = r.c + r.b + (x.bois ? P.drmBois : 0);
      const calc = `DR ${r.c}+${r.b}${x.bois ? ' +' + P.drmBois + ' (bois)' : ''} = ${f}`;
      if(f < P.seuil){ dire(x.h, `${calc} → aucun effet`); continue; }
      dire(x.h, `${calc} → en décombres (${x.bois ? 'bois' : 'pierre'})${x.niveaux ? ', ' + x.niveaux + ' niveau' + (x.niveaux > 1 ? 'x' : '') + ' au-dessus du sol' : ''}`);
      decombres(x.h, x, 0);
    }
  }
  // Pions à poser : ce qui a changé, pas ce qui était déjà sur la carte.
  const poses = [...etat].filter(([k, v]) => dejaPose(k) !== v.type)
    .map(([k, v]) => ({h: v.h, cle: k, nom: nomHex(v.h), type: v.type, remplace: dejaPose(k) === 'debris' && v.type !== 'debris'}))
    .sort((a, b) => _ordreHex(a.h, b.h));
  return {etapes, poses, drs};
}

// Jets qui comptent, affichés avant les DR (DRM déjà comptés) :
// DR des dés pour les décombres, dr du dé coloré pour la chute.
// → {dr: 9, debris: [4, 5] | null, rubble: 6 | null} ; debris ou rubble
// null : impossible (aucun étage, ou dé insuffisant).
function seuils(bois, niveaux, module = 'TotR'){
  const P = MODULES[module] || MODULES.TotR, k = P.drmNiveau * niveaux;
  const dr = P.seuil - (bois ? P.drmBois : 0);
  if(!niveaux) return {dr, debris: null, rubble: null};
  const d0 = Math.max(1, P.chuteDebris - k), d1 = P.chuteRubble - 1 - k, r = Math.max(1, P.chuteRubble - k);
  return {dr, debris: d1 >= d0 && d1 >= 1 ? [d0, Math.min(6, d1)] : null, rubble: r <= 6 ? r : null};
}
// Texte : « décombres sur DR ≥ 9 ; chute : dr coloré 4-5 Debris, 6 Rubble ».
function texteSeuils(bois, niveaux, module = 'TotR'){
  const s = seuils(bois, niveaux, module);
  const val = (a, b) => a === b ? String(a) : b === 6 ? `≥ ${a}` : `${a}-${b}`;
  let t = `décombres sur DR ≥ ${s.dr}`;
  if(niveaux){
    const c = [];
    if(s.debris) c.push(`${val(s.debris[0], s.debris[1])} Debris`);
    if(s.rubble) c.push(`${val(s.rubble, 6)} Rubble`);
    t += ` ; chute : dr coloré ${c.join(', ')}`;
  }
  return t;
}

return {MODULES, PIONS, infoHex, routeOuVerger, relies, batiments, derouler,
        trouverHex, lireHexes, texteHexes, batimentSaisi, infosSaisies, seuils, texteSeuils, COTE_DU_DE, NOMS_COTES};
})();
if(typeof module === 'object' && module.exports) module.exports = obDecombres;
