// Essais de js/ob-disposition.js sous Node : node outils/test-disposition.js
// Correction de la place des boards (fenêtre « Carte de la fiche ») :
// échange, quart de tour, avis quand les boards sont dessinés dans
// l'autre sens que dans VASL (ASL 301 : demi-boards 16a et 18a couchés et
// empilés sur la fiche).
const D = require('../js/ob-disposition.js');
const H = require('../js/ob-horscarte.js');
const assert = require('assert');

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('ok', nom); };
const places = items => items.map(x => `${x.n}@${x.col},${x.row}`).sort().join(' ');
const DEMI = {w: 901, h: 1290}, ENTIER = {w: 2600, h: 645};

essai('ASL 301 : 16a au-dessus de 18a, pivoté antihoraire → 16a à gauche de 18a', () => {
  const it = [{n: '16a', col: 0, row: 0}, {n: '18a', col: 0, row: 1}];
  const t = D.appliquer(it, 1, 2, (c, r, nx, ny) => D.pivoter(c, r, nx, ny, -1));
  assert.deepStrictEqual(t, {nx: 2, ny: 1});
  assert.strictEqual(places(it), '16a@0,0 18a@1,0');
});
essai('pivoté horaire → 16a à droite de 18a', () => {
  const it = [{n: '16a', col: 0, row: 0}, {n: '18a', col: 0, row: 1}];
  const t = D.appliquer(it, 1, 2, (c, r, nx, ny) => D.pivoter(c, r, nx, ny, 1));
  assert.deepStrictEqual(t, {nx: 2, ny: 1});
  assert.strictEqual(places(it), '16a@1,0 18a@0,0');
});
essai('quatre quarts de tour : retour au départ', () => {
  const it = [{n: 'a', col: 0, row: 0}, {n: 'b', col: 1, row: 0}, {n: 'c', col: 1, row: 1}];
  let nx = 2, ny = 2;
  for(let k = 0; k < 4; k++) ({nx, ny} = D.appliquer(it, nx, ny, (c, r, X, Y) => D.pivoter(c, r, X, Y, 1)));
  assert.strictEqual(places(it), 'a@0,0 b@1,0 c@1,1');
  for(let k = 0; k < 2; k++) ({nx, ny} = D.appliquer(it, nx, ny, (c, r, X, Y) => D.pivoter(c, r, X, Y, -1)));
  for(let k = 0; k < 2; k++) ({nx, ny} = D.appliquer(it, nx, ny, (c, r, X, Y) => D.pivoter(c, r, X, Y, 1)));
  assert.strictEqual(places(it), 'a@0,0 b@1,0 c@1,1');
});
essai('échange de deux boards ; la case du schéma suit sa place', () => {
  const it = [{n: '8', col: 0, row: 0}, {n: '20', col: 1, row: 0}, {n: 'case', col: 1, row: 0}];
  const t = D.appliquer(it, 2, 1, (c, r) => D.echanger(c, r, [0, 0], [1, 0]));
  assert.deepStrictEqual(t, {nx: 2, ny: 1});
  assert.strictEqual(places(it), '20@0,0 8@1,0 case@0,0');
});
essai('déplacement vers une place libre : grille ramenée au coin haut gauche', () => {
  // 2 rangées : 16a en haut, 18a en bas ; 18a déplacé à droite de 16a,
  // la rangée du bas se vide.
  const it = [{n: '16a', col: 0, row: 0}, {n: '18a', col: 0, row: 1}];
  let t = D.appliquer(it, 1, 2, (c, r) => D.echanger(c, r, [0, 1], [1, 0]));
  assert.deepStrictEqual(t, {nx: 2, ny: 1});
  assert.strictEqual(places(it), '16a@0,0 18a@1,0');
  // 16a déplacé dans la colonne libre de droite : la colonne de gauche se vide.
  t = D.appliquer(it, 2, 1, (c, r) => D.echanger(c, r, [0, 0], [2, 0]));
  assert.deepStrictEqual(t, {nx: 2, ny: 1});
  assert.strictEqual(places(it), '16a@1,0 18a@0,0');
});
essai('avis : demi-boards couchés sur la fiche → à pivoter, plus après un quart de tour', () => {
  assert.strictEqual(D.aPivoter({quarts: 0, vasl: [DEMI, DEMI]}), true);
  assert.strictEqual(D.aPivoter({quarts: -1, vasl: [DEMI, DEMI]}), false);
  assert.strictEqual(D.aPivoter({quarts: 1, vasl: [DEMI, DEMI]}), false);
  assert.strictEqual(D.aPivoter({quarts: 2, vasl: [DEMI, DEMI]}), true);
});
essai('avis : boards entiers → rien tant que la disposition n’est pas pivotée', () => {
  assert.strictEqual(D.aPivoter({quarts: 0, vasl: [ENTIER, ENTIER]}), false);
  assert.strictEqual(D.aPivoter({quarts: 1, vasl: [ENTIER, ENTIER]}), true);
  assert.strictEqual(D.aPivoter({quarts: 0, vasl: [ENTIER]}), null);
  assert.strictEqual(D.aPivoter({quarts: 0, vasl: [ENTIER, DEMI]}), null);
});
essai('bord nommé (« north edge ») : suit les quarts de tour de la disposition', () => {
  assert.strictEqual(H.bordDuPoint('north', false), 'haut');
  assert.strictEqual(H.bordDuPoint('north', true), 'droite');
  assert.strictEqual(H.bordDuPoint('west', true), 'haut');
  assert.strictEqual(H.bordDuPoint('north', 0), 'haut');
  assert.strictEqual(H.bordDuPoint('north', -1), 'gauche');
  assert.strictEqual(H.bordDuPoint('east', -1), 'haut');
  assert.strictEqual(H.bordDuPoint('north', 2), 'bas');
  assert.strictEqual(H.bordDuPoint('south', 1 + 1), 'haut');
});

console.log(`${n} essais réussis`);
