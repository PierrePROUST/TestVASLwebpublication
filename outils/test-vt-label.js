// Essais de js/vt-label.js sous Node : node outils/test-vt-label.js
// Le module lit l'état de la carte par les fonctions de js/pieces.js.
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert');
const lire = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
const src = lire('pieces.js');
const morceau = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i >= 0 && j > i, a); return src.slice(i, j); };
const c = vm.createContext({});
vm.runInContext(morceau('const VT_NATIONS', '// Traits propres') + morceau('function _vtChamps', '// Pièce de l')
  + morceau('function _vtTours', '// Feuille de style de la carte') + lire('vt-label.js') + ';globalThis.V = vtLabel', c);
const V = c.V, R = require('../js/vt-reparation.js');

const etat = d => `ASL 1;Fight & <Withdrawal>;August 21, 1941;Viipuri;7.5;2,3;5-6;germans;Pierre;3;4;russian;Adversaire;2;5;Finns win\\; 100% des $x$ 8\\/10 l'usine;2,4;3;Verdana;;${d};-1`;
const carte = d => `+/1/immob;g;N;R;\tscenarioCardEdit;\\\tpiece;;;;Scenario Info Card/\t${etat(d)}\\\tMain Map;2334;885;VASLTablesPiece;2;UniqueID;1;ScaleWithBoardZoom;true\\`;
const nolv = '+/2/settingSync;lv\tnoLvMarker;\\\tpiece;;;;No LV/|0\t\\\tMain Map;2404;952;VASLTablesPiece;3;UniqueID;2;VASLTablesRole;LV;ScaleWithBoardZoom;true\\';
const note = '+/3/button;57401,0,VaslTables.NoteClick\tnotePanel;\\\tpiece;;;;Note Panel/\tOB;ligne 1\nligne 2;#91CDF5;germans;7;250;140;;;14\\\tMain Map;1;2;VASLTablesPiece;2;VASLTablesRole;NotePanelGeneral\\';
const pion = '+/4/mark;\tpiece;;;ge\\/ge247;2-4-7/\tMain Map;500;500;12;1;UniqueID;4\\';

// Liste des extensions.
assert.deepStrictEqual(JSON.parse(JSON.stringify(V.extensions(['x', 'EXT\tVASLTools\t0.9961', 'EXT\tVASL Overlays\t2.12']))),
  [{nom: 'VASLTools', version: '0.9961'}, {nom: 'VASL Overlays', version: '2.12'}]);
assert(V.aVaslTools(['EXT\tzz VASL Tools\t1']) && !V.aVaslTools(['EXT\tVASL Overlays\t2.12']));
assert.strictEqual(V.sansExtensions('a\x1bEXT\tVASLTools\t1\x1bb'), 'a\x1bb');

// Aller-retour à l'octet près, dans les quatre dispositions.
for(const s of [...['horizontal', 'vertical', 'comphorizontal', 'compvertical'].map(carte), nolv, note]){
  const l = V.versLabel(s);
  assert(!/scenarioCardEdit;|notePanel;|noLvMarker;/.test(l) && l.includes('label;') && l.includes('<html>'));
  const html = l.slice(l.indexOf('<html>'), l.indexOf('<\\/html>'));
  assert(!/\$|\t|[^\\]\//.test(html), 'ni propriété, ni tabulation, ni « / » nu');
  assert.strictEqual(V.piece(l), s);
}
assert.strictEqual(V.versLabel(pion), pion);
assert.strictEqual(V.piece(pion), pion);

// Relu et réenregistré par un VASL sans l'extension : « No LV » y perd son
// lien, que la réparation remet.
const perdu = V.versLabel(nolv).replace('settingSync;lv', 'mark;');
assert.strictEqual(R.reparer([V.piece(perdu)]).segs[0], nolv);

// Choix d'après le fichier.
let o = V.ouvrir(['EXT\tVASLTools\t0.9961', carte('vertical')]);
assert(V.avecVaslTools() && /présent/.test(o.message));
assert.strictEqual(V.ecrire(o.segs), o.segs);
assert.strictEqual(V.ecrire(o.segs, false).length, 1, 'la ligne de VASL Tools part avec la carte');
o = V.ouvrir([V.versLabel(carte('vertical')), pion]);
assert(!V.avecVaslTools() && /absent/.test(o.message));
assert.strictEqual(o.segs[0], carte('vertical'));
assert(V.ecrire(o.segs)[0].includes('label;'));
assert.strictEqual(V.ouvrir([pion]).message, null, 'rien à dire sans extension ni carte');
console.log('vt-label : essais réussis');
