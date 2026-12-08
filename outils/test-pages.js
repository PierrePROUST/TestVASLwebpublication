// Essais de js/ob-pages.js sous Node : node outils/test-pages.js
// Rôles des pages d'un PDF de scénario : ASL 300 (deux pages), un PDF qui
// réunit deux scénarios, un schéma sur deux pages, une page de règles.
const P = require('../js/ob-pages.js');
const assert = require('assert');

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('ok', nom); };
const code = c => ({code: c, sur: true});

// Textes abrégés de la fiche d'ASL 300 (OCR des deux pages).
const ASL300_P1 = `NOR WILL DEEP HELL RECEIVE THEM ASL SCENARIO 300 DRÁVASZABOLCS, HUNGARY, 14 March 1945:
BOARD CONFIGURATION: (Only hexrows A-P are playable) VICTORY CONDITIONS: … After the Rubble Generation Check (see SSR 2)
TURN RECORD CHART GERMAN Sets Up First Elements of Infanterie-Division 297 [ELR: 2] set up on board 70`;
const ASL300_P2 = `NOR WILL DEEP HELL RECEIVE THEM ASL SCENARIO 300 (continued) Elements of (Russian) 122nd Rifle Division
SPECIAL RULES: 1. See TotR SSR. EC are Wet… 2. Prior to setup, make a Rubble Generation Check (SSR TotR4.3)…
AFTERMATH: After the Bulgarian 3rd Infantry Division failed…`;

essai('ASL 300 : schéma p. 1, texte et OB sur les deux pages, sans ambiguïté', () => {
  const ds = [P.decrire({page: 1, code: code('ASL 300'), texte: ASL300_P1, cases: 14}),
              P.decrire({page: 2, code: code('ASL 300'), texte: ASL300_P2, cases: 16})];
  assert.deepStrictEqual(ds.map(d => [d.schema, d.ssr, d.ob]), [[true, false, true], [false, true, true]]);
  const r = P.roles(ds);
  assert.deepStrictEqual([r.schema, r.texte, r.ob, r.ambiguites], [1, [1, 2], [1, 2], []]);
  assert.strictEqual(P.resume(ds[1]), 'ASL 300 · SSR · 16 cases de pions');
});
essai('« see SSR 2 » ne fait pas une section des SSR', () => {
  assert.strictEqual(P.decrire({page: 1, texte: ASL300_P1}).ssr, false);
});
essai('page de suite sans code lu : rattachée au scénario précédent', () => {
  const r = P.roles([P.decrire({page: 1, code: code('J 36'), texte: 'BOARD CONFIGURATION', cases: 10}),
                     P.decrire({page: 2, code: null, texte: 'SPECIAL RULES: 1. EC are moist', cases: 8})]);
  assert.deepStrictEqual([r.retenues, r.ambiguites.length], [[1, 2], 0]);
});
essai('deux scénarios dans le PDF : ambiguïté, le premier proposé', () => {
  const r = P.roles([P.decrire({page: 1, code: code('ASL 300'), texte: ASL300_P1, cases: 14}),
                     P.decrire({page: 2, code: code('ASL 300'), texte: ASL300_P2, cases: 16}),
                     P.decrire({page: 3, code: code('ASL 301'), texte: 'BOARD CONFIGURATION … SPECIAL RULES:', cases: 20})]);
  assert.deepStrictEqual(r.scenarios.map(s => [s.code, s.pages]), [['ASL 300', [1, 2]], ['ASL 301', [3]]]);
  assert.deepStrictEqual([r.retenues, r.schema, r.ob], [[1, 2], 1, [1, 2]]);
  assert.deepStrictEqual(r.ambiguites.map(a => a.type), ['scenarios']);
});
essai('schéma et SSR sur deux pages : ambiguïtés', () => {
  const r = P.roles([P.decrire({page: 1, code: code('A 12'), texte: 'BOARD CONFIGURATION SPECIAL RULES:', cases: 9}),
                     P.decrire({page: 2, code: code('A 12'), texte: 'BOARD CONFIGURATION SPECIAL RULES:', cases: 9})]);
  assert.deepStrictEqual(r.ambiguites.map(a => a.type), ['schema', 'ssr']);
  assert.strictEqual(r.schema, 1);
});
essai('page de règles sans OB : texte oui, OB non ; aucun OB → page du schéma', () => {
  const r = P.roles([P.decrire({page: 1, code: code('AP 5'), texte: 'BOARD CONFIGURATION', cases: 0}),
                     P.decrire({page: 2, texte: 'SPECIAL RULES: …', cases: 1})]);
  assert.deepStrictEqual([r.texte, r.ob], [[1, 2], [1]]);
});
essai('codes lus seulement à moitié (une lettre) : ignorés', () => {
  const r = P.roles([P.decrire({page: 1, code: {code: 'A 4', sur: false}, texte: 'x', cases: 5}),
                     P.decrire({page: 2, code: code('ASL 12'), texte: 'y', cases: 5})]);
  assert.deepStrictEqual([r.scenarios.length, r.retenues], [1, [1, 2]]);
});
console.log(`${n} essais réussis`);
