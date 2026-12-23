// Essais de js/vt-reparation.js sous Node : node outils/test-vt-reparation.js
// Segments relevés dans une partie faite avec VASL Tools 0.9961, puis
// réenregistrée par un VASL sans l'extension (compteurs abrégés).
const R = require('../js/vt-reparation.js');
const assert = require('assert');

const carte = (trait, etat) => `+/1/immob;g;N;R;\t${trait}\\\tpiece;;;;Scenario Info Card/\t${etat}\\\tMain Map;2334;885;VASLTablesPiece;2;UniqueID;1;ScaleWithBoardZoom;true\\`;
const jeton = (id, role, trait, x, y) => `+/${id}/${trait}\tmark;Hindrance\\\tpiece;;;${role}.svg;${role}/|0\t\\\tMain Map;${x};${y};29${id};3;VASLTablesRole;${role};ScaleWithBoardZoom;true\\`;
const partie = (c, l, tr) => ['begin_save', c, jeton(2, 'Compass', tr || l, 2404, 881), jeton(3, 'EC', tr || 'settingSync;ec', 2264, 1098),
  '+/4/mark;\tpiece;;;ge/ge247;2-4-7/\tMain Map;500;500;12;1;UniqueID;4\\',
  'GlobalProperty\t;TurnMarkerLayerLevel1;14;Module', 'GlobalProperty\t;TurnMarkerLayerLevel2;26;Module', 'end_save'];

const saine = partie(carte('scenarioCardEdit;', 'ASL 1;Fighting Withdrawal;August 21, 1941;Viipuri, Finland;7.5;2,3;5-6;germans;Pierre;3;4;russian;Adversaire;2;5;VC;;;Verdana;;vertical;-1'), 'settingSync;compass');
assert.strictEqual(R.reparer(saine).segs, saine, 'une partie saine ne change pas');

const r = R.reparer(partie(carte('mark;', 'ASL 1;Fighting Withdrawal;August 21'), 'mark;', 'mark;'));
assert.strictEqual(r.pieces, 3);
assert.strictEqual(r.incomplete, true);
assert.strictEqual(r.segs[1], carte('scenarioCardEdit;', 'ASL 1;Fighting Withdrawal;August 21;;8;;;germans;;-;-;russian;;-;-;;;;Verdana;;vertical'));
assert.strictEqual(r.segs[2], saine[2]);
assert.strictEqual(r.segs[3], saine[3]);
assert.strictEqual(r.segs[4], saine[4], 'un pion ordinaire ne change pas');
assert.strictEqual(R.reparer(r.segs).segs, r.segs, 'réparée une fois pour toutes');

assert.deepStrictEqual(R.types(['mark;', 'mark;\\', 'piece;;;;No LV'], 'LV'), ['settingSync;lv', 'noLvMarker;\\', 'piece;;;;No LV']);
assert.deepStrictEqual(R.place({x: -259, y: 73}, {x: 21, y: 73}), {disposition: 'horizontal', tours: 8});
assert.deepStrictEqual(R.place({x: 385, y: -72}, null), {disposition: 'comphorizontal', tours: 0});
assert.deepStrictEqual(R.place({x: 70, y: 66}, null), {disposition: 'compvertical', tours: 8});
console.log('vt-reparation : essais réussis');
