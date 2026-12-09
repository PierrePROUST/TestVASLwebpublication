// Essais du Rubble Generation Check (SSR TotR4.3) sous Node :
// node outils/test-decombres.js
// - lecture de la SSR et de sa portée (js/ob-ssr.js), ASL 300 compris ;
// - déroulé (js/ob-decombres.js) sur une carte factice qui reproduit
//   l'exemple de la feuille « TotR SSR » (Revised June 2026) : bâtiment
//   16aE5 (E5, E6, E7, deux niveaux), D6 bâtiment voisin, routes et
//   vergers autour ; dés de l'exemple.
const obSsr = require('../js/ob-ssr.js');
const D = require('../js/ob-decombres.js');
const assert = require('assert');

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('ok', nom); };

// ── Carte factice : l'API de LosMap / LosHex dont se sert ob-decombres.js.
const L = 'ABCDEFGHIJ';
const T = nom => ({getName: () => nom, isBuilding: () => /Building/.test(nom),
  getLOSCategory: () => /Building/.test(nom) ? 'BUILDING' : /Road/.test(nom) ? 'ROAD' : 'OPEN', isRoad: () => /Road/.test(nom)});
function carte(defs, batiments, board = '16'){
  const W = 8, H = 10, grid = [];
  const m = {boards: [{name: board}], getHexGrid: () => grid};
  m.getAdjacentHex = (h, s) => {
    const c = h.getColumnNumber(), r = h.getRowNumber(), pair = c % 2 === 0;
    const d = [[0, -1], pair ? [1, -1] : [1, 0], pair ? [1, 0] : [1, 1], [0, 1], pair ? [-1, 0] : [-1, 1], pair ? [-1, -1] : [-1, 0]][s];
    return (grid[c + d[0]] || [])[r + d[1]] || null;
  };
  for(let c = 0; c < W; c++){
    grid[c] = [];
    for(let r = 0; r < H; r++){
      const nom = L[c] + r, d = defs[nom] || {t: 'Open Ground'};
      const centre = {getTerrain: () => T(d.t), getUpLocation: () => null};
      let prev = centre;
      for(let k = 1; k <= (d.niv || 0); k++){ const l = {getTerrain: () => T(d.t), getUpLocation: () => null}; prev.getUpLocation = () => l; prev = l; }
      if(d.niv !== undefined){ const toit = {getTerrain: () => T('Rooftop'), getUpLocation: () => null}; prev.getUpLocation = () => toit; }
      const h = {board, getName: () => nom, getColumnNumber: () => c, getRowNumber: () => r, getCenterLocation: () => centre,
        getHexsideLocation: s => {
          const a = m.getAdjacentHex(h, s), meme = a && batiments.some(g => g.includes(nom) && g.includes(a.getName()));
          return {getTerrain: () => T(meme ? d.t : 'Open Ground')};
        }};
      grid[c][r] = h;
    }
  }
  return m;
}
const B = 'Stone Building, 2 Level';
const exemple = () => carte({E5: {t: B, niv: 2}, E6: {t: B, niv: 2}, E7: {t: B, niv: 2}, D6: {t: B, niv: 2},
  C2: {t: 'Wooden Building', niv: 0}, G8: {t: 'Wooden Building, 1 Level', niv: 1}, G9: {t: 'Wooden Building, 1 Level', niv: 1},
  D4: {t: 'Dirt Road'}, E4: {t: 'Dirt Road'}, F4: {t: 'Dirt Road'}, D5: {t: 'Orchard'}, F5: {t: 'Orchard'}},
  [['E5', 'E6', 'E7'], ['G8', 'G9']]);
const des = liste => { const l = liste.slice(); return () => { const [c, b] = l.shift(); return {c, b}; }; };

essai('ASL 300 : SSR 2 lue, plus jamais ignorée', () => {
  const a = obSsr.analyser(`DRÁVASZABOLCS, HUNGARY, 14 March 1945: As part of…
SPECIAL RULES:
1. See TotR SSR. EC are Wet, with no wind at start. Place overlays as follows: O5 on 70F8-G9; X25 on 70F10-G10; and Wd12 on 70J8-K8. All roads are dirt.
2. Prior to setup, make a Rubble Generation Check (SSR TotR4.3) for all multi-hex buildings on board 71.
3. The German player may designate ≤ 2 Fortified Building Locations (B23.9).
AFTERMATH: After the Bulgarian…`, {boards: ['70', '71']});
  assert.deepStrictEqual(a.modules, ['TotR']);
  assert.strictEqual(a.rubble.length, 1);
  assert.strictEqual(a.rubble[0].ssr, 2);
  const r = a.rubble[0].rubbleCheck;
  assert.deepStrictEqual([r.module, r.multi, r.boards, r.hexes], ['TotR', true, ['71'], []]);
  assert.strictEqual(a.overlays.length, 3);
  assert.ok(a.ssr[1].libs.includes('Rubble Generation Check'));
});
essai('portées : un bâtiment, une liste, plusieurs boards', () => {
  assert.deepStrictEqual(obSsr.lireRubbleCheck('a Rubble Generation Check (SSR TotR4.3) for building 16aE5. Prior to setup').hexes, [{board: '16a', hex: 'E5'}]);
  assert.deepStrictEqual(obSsr.lireRubbleCheck('Rubble Generation Check for buildings 71E2, 71G5 and 71I3.').hexes.map(h => h.board + h.hex), ['71E2', '71G5', '71I3']);
  assert.deepStrictEqual(obSsr.lireRubbleCheck('Make a Rubble Generation Check for all buildings on boards 70 and 71.').boards, ['70', '71']);
  assert.strictEqual(obSsr.lireRubbleCheck('Rubble is in effect.'), null);
});
essai('bâtiments : multi-hex cochés, un seul hexagone proposé décoché', () => {
  const l = D.batiments(exemple(), {multi: true, boards: ['16']});
  assert.deepStrictEqual(l.map(b => [b.nom, b.coche]), [['16C2', false], ['16D6', false], ['16E5, 16E6, 16E7', true], ['16G8, 16G9', true]]);
  const bois = l.find(b => b.nom === '16G8, 16G9');
  assert.ok(bois.bois);
  assert.deepStrictEqual(bois.hexes.map(x => x.niveaux), [1, 1]);
  assert.strictEqual(l[0].hexes[0].niveaux, 0);                 // plain-pied : pas de toit compté
  assert.deepStrictEqual(D.batiments(exemple(), {boards: ['70']}), []);
});
essai('exemple de la feuille TotR : Debris, chute en chaîne, Debris remplacé', () => {
  const m = exemple(), l = D.batiments(m, {hexes: [{board: '16', hex: 'E5'}]});
  assert.deepStrictEqual(l.map(b => b.nom), ['16E5, 16E6, 16E7']);
  // E5 : 11 ; chute 4+2 = 6 ; E6 : 6 ; E7 : 9 ; chute 5+2 = 7, blanc 6 → D6 ;
  // D6 : chute 6+2 = 8, blanc 1 → D5.
  const r = D.derouler(m, l, des([[5, 6], [4, 1], [3, 3], [4, 5], [5, 6], [6, 1]]));
  assert.strictEqual(r.drs, 6);
  const poses = Object.fromEntries(r.poses.map(p => [p.nom, p.type]));
  assert.deepStrictEqual(poses, {'16D4': 'debris', '16E4': 'debris', '16F4': 'debris', '16F5': 'debris',
    '16D5': 'pierre', '16D6': 'pierre', '16E5': 'pierre', '16E7': 'pierre'});
  assert.ok(r.etapes.some(e => /remplace le Debris/.test(e.texte)));
  // Une ligne par DR, qui porte l'hexagone testé (Flare) et ses dés.
  const jets = r.etapes.filter(e => e.jet);
  assert.strictEqual(jets.length, r.drs);
  assert.deepStrictEqual(jets.map(e => [e.jet.cat === 'Falling Rubble' ? 'chute' : 'DR', e.h.getName(), e.jet.c, e.jet.b]),
    [['DR', 'E5', 5, 6], ['chute', 'E5', 4, 1], ['DR', 'E6', 3, 3], ['DR', 'E7', 4, 5], ['chute', 'E7', 5, 6], ['chute', 'D6', 6, 1]]);
});
essai('bois : +1 au DR, une chute sans effet', () => {
  const m = exemple(), l = D.batiments(m, {hexes: [{board: '16', hex: 'G8'}]});
  // G8 : 4+4 +1 = 9 → décombres, chute 3+1 = 4 → rien ; G9 : 4+3 +1 = 8 → rien
  const r = D.derouler(m, l, des([[4, 4], [3, 2], [4, 3]]));
  assert.deepStrictEqual(r.poses.map(p => p.nom + '=' + p.type), ['16G8=bois']);
  assert.strictEqual(r.drs, 3);
});
essai('pions déjà posés : pas de DR, rien à reposer', () => {
  const m = exemple(), l = D.batiments(m, {hexes: [{board: '16', hex: 'E5'}]});
  const r = D.derouler(m, l, des([[1, 1], [1, 1]]), {dejaPose: k => k === '16E5' ? 'pierre' : null});
  assert.strictEqual(r.drs, 2);
  assert.deepStrictEqual(r.poses, []);
  assert.deepStrictEqual(r.etapes.map(e => !!e.jet), [false, true, true]);   // pas de DR, pas de Flare
});
essai('jets affichés : DR des décombres, dr coloré de la chute', () => {
  assert.strictEqual(D.texteSeuils(false, 0), 'décombres sur DR ≥ 9');
  assert.strictEqual(D.texteSeuils(true, 0), 'décombres sur DR ≥ 8');
  assert.strictEqual(D.texteSeuils(false, 1), 'décombres sur DR ≥ 9 ; chute : dr coloré 4-5 Debris, 6 Rubble');
  assert.strictEqual(D.texteSeuils(false, 2), 'décombres sur DR ≥ 9 ; chute : dr coloré 3-4 Debris, ≥ 5 Rubble');
  assert.strictEqual(D.texteSeuils(true, 5), 'décombres sur DR ≥ 8 ; chute : dr coloré 1 Debris, ≥ 2 Rubble');
  assert.deepStrictEqual(D.seuils(false, 4), {dr: 9, debris: [1, 2], rubble: 3});
});
essai('saisie : hexagones avec ou sans board, erreurs signalées', () => {
  const m = exemple();
  const r = D.lireHexes(m, 'E5, 16E6 e7 E5 Z9 99E5 E66 ?', '16');
  assert.deepStrictEqual(r.hexes.map(h => h.getName()), ['E5', 'E6', 'E7']);
  assert.strictEqual(r.erreurs.length, 4);
  assert.deepStrictEqual(D.lireHexes(m, 'E5', '').erreurs.length, 1);   // board à préciser
  const l = D.batiments(m, {hexes: [{board: '16', hex: 'E5'}]});
  assert.deepStrictEqual([l[0].board, l[0].texte], ['16', 'E5 E6 E7']);
});
essai('saisie : bâtiment non reconnu par la carte LOS, compté comme dit', () => {
  const m = exemple();
  // H2 H3 : terrain nu sur la carte LOS, déclaré bâtiment en bois à 1 niveau.
  const b = D.batimentSaisi(m, 'H3 H2', '16', {bois: true, niveaux: 1});
  assert.deepStrictEqual([b.nom, b.texte, b.coche, b.bois, b.multi], ['16H2, 16H3', 'H2 H3', true, true, true]);
  assert.deepStrictEqual(b.inconnus, ['16H2', '16H3']);
  // H2 : 5+3 +1 = 9 → bois ; chute 6+1 = 7, blanc 4 (sud) → H3, bâtiment
  // déclaré : en décombres ; chute 1+1 → rien.
  const r = D.derouler(m, [b], des([[5, 3], [6, 4], [1, 1]]));
  assert.deepStrictEqual(r.poses.map(p => p.nom + '=' + p.type), ['16H2=bois', '16H3=bois']);
  assert.strictEqual(r.drs, 3);
  // Bâtiment reconnu plus un hexagone oublié : matériau des reconnus.
  const c = D.batimentSaisi(m, 'E5 E6 E7 E8', '16');
  assert.deepStrictEqual([c.inconnus, c.bois, c.hexes[3].niveaux], [['16E8'], false, 2]);
  // Bâtiment déjà contrôlé : pas relancé.
  c.fait = true;
  assert.strictEqual(D.derouler(m, [c], des([])).drs, 0);
});
console.log(`${n} essais réussis`);
