// Essais de js/ob-horscarte.js sous Node : node outils/test-horscarte.js
// Textes : extraits des fiches AP150 (couche texte du PDF, dans le désordre
// où elle vient), J36 et J227 (OCR). Grilles : celles que la lecture du
// schéma donne. Les recadrages attendus d'AP150 sont ceux d'une sauvegarde
// VASL faite à la main pour ce scénario.
const h = require('../js/ob-horscarte.js');
const assert = require('assert');

const STD = {cols: 33, rows: 10, hw: 56.25, hh: 64.5, x0: 0, y0: 32, alt: false, w: 1800, h: 645};
const DEMI = {cols: 17, rows: 20, hw: 56.3125, hh: 64.5, x0: 0, y0: 32, alt: false, w: 901, h: 1290};
const geo = n => /^\d+b$/.test(n) && n !== '00b' ? Object.assign({}, DEMI, {x0: -901}) : /[ab]$/.test(n) ? DEMI : STD;

const AP150 = `Group Björkman M8 along the enter on Turn north edge LMG 1 ART on/between 88 2-2-8 2 4-4-7
of II. Bataillon, Gebirgsjäger-Regiment Enter on Turn 1 along the south edge on/between
2[ELR:4] enter as noted: {SAN: 3} 2, Gebirgsjäger-Division 2A9 and 8GG3: Enter on Turn along the east edge on/between
E dm HMG 3-8 4°-6-8 2-6 4 2 1 Elements B11 2GG4 and 2GG7: 3-8 4-6-8 8 RE 2 Enter on Turn along the east edge on/between
2T10 and 2AA10: 2K10 and 2M10: LMG 2 1st Independent Company set up on/adjacent-to the 2I2-2Q1-2T2-2U2-2Y2 road
Place overlay St3 on 2G5-F5.`;
const J36 = `Elements of Machine Gun Squadron, 2nd Dragoons [ELR: 3] set up east of the river, on/south-of hex grain 8N9—20T0: {SAN: 4}
Elements of 55th Field Company, Royal Engineers [ELR: 3] enter on Turn 1 on/between hexes 20X0—20Z0:
Elements of the 138th Gebirgsjäger Regiment enter on Turn 2 along the north edge, east of the river:
The Germans only score Exit VP by exiting units off the south board edge east of the river.`;
const J227 = `Armed Civilians enter per SSR 3:
Elements of (British) 2nd Battalion, York & Lancaster Regiment [ELR: 3] enter on Turn 2 on one hex along the south edge on/between 68A1 and 68K1 (see SSR 4):
Enter on Turn 3 on one hex along the east edge on/between 68A2 and 68A10:
Gruppe Becker set up within 2 hexes of 68U7: Place overlays as follows: X18 on 79W9-X9; and O5 on 79T10-U10.`;

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('ok', nom); };
const plan = (texte, grille, vertical) => h.planifier(grille, h.lireEntrees(texte), {vertical, geo});
const ajout = (p, col, row) => p.ajouts.find(a => a.col === col && a.row === row);

essai('lecture AP150', () => {
  const e = h.lireEntrees(AP150);
  assert.deepStrictEqual(e.bords.map(b => b.dir).sort(), ['east', 'east', 'north', 'south']);
  assert.ok(e.paires.some(p => p.texte === '2A9 and 8GG3'));
  assert.ok(!e.paires.some(p => p.texte === '2G5-F5'));          // overlay
});
essai('lecture J36 : ni fil de grain ni sortie', () => {
  const e = h.lireEntrees(J36);
  assert.deepStrictEqual(e.paires.map(p => p.texte), ['20X0-20Z0']);
  assert.deepStrictEqual(e.bords.map(b => b.dir), ['north']);
});
essai('AP150 : 00 sur trois côtés, comme la sauvegarde VASL', () => {
  const p = plan(AP150, {nx: 1, ny: 2, boards: [{col: 0, row: 0, name: '08', reversed: true, crop: {x: 0, y: 0, w: -1, h: 387}},
                                                {col: 0, row: 1, name: '02'}]}, true);
  assert.deepStrictEqual(p.bords.map(b => b.bord + ':' + b.mode), ['gauche:vierge', 'droite:vierge', 'bas:vierge']);
  assert.deepStrictEqual([p.nx, p.ny], [3, 3]);
  assert.deepStrictEqual(p.decalage, {col: 1, row: 0});
  assert.deepStrictEqual(ajout(p, 0, 1).crop, {x: 1603, y: 0, w: 197, h: -1});
  assert.deepStrictEqual(ajout(p, 1, 2).crop, {x: 0, y: 0, w: -1, h: 193});
  assert.deepStrictEqual(ajout(p, 0, 2).crop, {x: 1603, y: 0, w: 197, h: 193});
  assert.strictEqual(ajout(p, 0, 0).crop.h, 387);
  assert.strictEqual(ajout(p, 0, 0).crop.y % 64.5 < 1, true);    // rangées alignées
  assert.strictEqual(p.ajouts.length, 7);                       // 3 × 3 moins les 2 boards
});
essai('J36 : recadrage étendu au nord, 00 à l’est', () => {
  const p = plan(J36, {nx: 1, ny: 2, boards: [{col: 0, row: 0, name: '08', crop: {x: 0, y: 0, w: 872, h: -1}},
                                              {col: 0, row: 1, name: '20', reversed: true, crop: {x: 928, y: 0, w: -1, h: -1}}]}, true);
  assert.deepStrictEqual(p.bords.map(b => b.bord + ':' + b.mode), ['droite:etendre', 'bas:vierge']);
  assert.deepStrictEqual(p.etendus.map(e => e.crop), [{x: 0, y: 0, w: 1041, h: -1}, {x: 759, y: 0, w: -1, h: -1}]);
  assert.deepStrictEqual(p.ajouts, [{col: 0, row: 2, name: '00', crop: {x: 0, y: 0, w: 1041, h: 193}}]);
});
essai('ligne de recadrage : étendue si l’image continue, sinon board 00', () => {
  const g = {nx: 1, ny: 2, boards: [{col: 0, row: 0, name: '08', crop: {x: 0, y: 0, w: 872, h: -1}},
                                    {col: 0, row: 1, name: '20', reversed: true, crop: {x: 928, y: 0, w: -1, h: -1}}]};
  const p = h.planifier(g, {paires: [], bords: [{dir: 'north', texte: ''}]}, {vertical: true, geo, profondeur: 3});
  // image du board 8 entière à droite : rien à étendre → board 00
  const g2 = {nx: 1, ny: 2, boards: [{col: 0, row: 0, name: '08', crop: {x: 0, y: 0, w: 1780, h: -1}},
                                     {col: 0, row: 1, name: '20', reversed: true, crop: {x: 20, y: 0, w: -1, h: -1}}]};
  const p2 = h.planifier(g2, {paires: [], bords: [{dir: 'north', texte: ''}]}, {vertical: true, geo});
  assert.strictEqual(p.bords[0].mode, 'etendre');
  assert.strictEqual(p2.bords[0].mode, 'vierge');
});
essai('J227 : 00 au sud et à l’est', () => {
  const p = plan(J227, {nx: 1, ny: 2, boards: [{col: 0, row: 0, name: '79'}, {col: 0, row: 1, name: '68', reversed: true}]}, false);
  assert.deepStrictEqual(p.bords.map(b => b.bord), ['droite', 'bas']);
  assert.deepStrictEqual(p.ajouts.map(a => [a.col, a.row, a.name, a.crop.x, a.crop.w, a.crop.h]),
    [[1, 0, '00', 0, 197, -1], [1, 1, '00', 0, 197, -1], [0, 2, '00', 0, -1, 193], [1, 2, '00', 0, 197, 193]]);
});
essai('demi-boards : 00a / 00b de leur taille', () => {
  const t = 'Enter on Turn 1 along the west edge. Enter on Turn 3 along the south edge on/between 12aA20 and 12aH20. Enter on Turn 2 along the north edge.';
  const p = plan(t, {nx: 2, ny: 1, boards: [{col: 0, row: 0, name: '12a'}, {col: 1, row: 0, name: '12b'}]}, false);
  assert.deepStrictEqual(p.bords.map(b => b.bord), ['gauche', 'haut', 'bas']);
  assert.deepStrictEqual(ajout(p, 0, 1), {col: 0, row: 1, name: '00b', crop: {x: 704, y: 0, w: 197, h: -1}});
  assert.deepStrictEqual(ajout(p, 1, 0), {col: 1, row: 0, name: '00a', crop: {x: 0, y: 1097, w: -1, h: 193}});
  assert.deepStrictEqual(ajout(p, 2, 2), {col: 2, row: 2, name: '00b', crop: {x: 0, y: 0, w: -1, h: 193}});
});
essai('board recadré de deux côtés d’entrée : étendu des deux', () => {
  const p = plan('Enter on Turn 1 along the north edge. Enter on Turn 2 along the east edge.',
                 {nx: 1, ny: 1, boards: [{col: 0, row: 0, name: '02', crop: {x: 0, y: 129, w: 1012, h: -1}}]}, false);
  assert.deepStrictEqual(p.etendus.map(e => e.crop), [{x: 0, y: 0, w: 1181, h: -1}]);
});
essai('sans entrée par un bord : rien', () => {
  const p = plan('Germans set up within 2 hexes of 68U7. Vehicles may not enter woods.', {nx: 1, ny: 1, boards: [{col: 0, row: 0, name: '68'}]}, false);
  assert.strictEqual(p.bords.length, 0);
  assert.strictEqual(p.ajouts.length, 0);
});
console.log(n + ' essais réussis');
