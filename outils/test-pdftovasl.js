// Essais de pdftovasl sous Node : node outils/test-pdftovasl.js
// - titre du scénario lu dans l'en-tête de la fiche (js/ob-ssr.js), nom du
//   .vsav ;
// - place des piles de l'OB hors carte (js/ob-horscarte.js) ;
// - pdftovasl.html charge les mêmes scripts que VASLweb.html, sans les
//   ajouts (sasl/), plus
//   js/pdftovasl.js.
const fs = require('fs');
const path = require('path');
const obSsr = require('../js/ob-ssr.js');
const obHorsCarte = require('../js/ob-horscarte.js');
const assert = require('assert');

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('ok', nom); };
const code = (prefixe, numero) => ({prefixe, numero});

essai('titre : avant le code, lieu et date ôtés (ASL 300, couche texte)', () => {
  const t = obSsr.lireTitre(`NOR WILL DEEP HELL RECEIVE THEM ASL SCENARIO 300 DRÁVASZABOLCS, HUNGARY, 14 March 1945:
BOARD CONFIGURATION: (Only hexrows A-P are playable)`, code('ASL', '300'));
  assert.strictEqual(t, 'Nor Will Deep Hell Receive Them');
  assert.strictEqual(obSsr.nomFichierScenario(code('ASL', '300'), t), 'ASL 300 Nor Will Deep Hell Receive Them');
});
essai('titre : après le code, sur sa ligne ; « NEAR » est du lieu', () => {
  const t = obSsr.lireTitre('ASL 163\nTHE BORDER IS CLOSED\nNEAR ORSHA, RUSSIA, 12 July 1944: The Germans…', code('ASL', '163'));
  assert.strictEqual(t, 'The Border Is Closed');
});
essai('titre : code collé (J36), chiffres du titre gardés, « ST. VITH » est du lieu', () => {
  const t = obSsr.lireTitre('J36 HILL 621 ST. VITH, BELGIUM, Late December 1944:', code('J', '36'));
  assert.strictEqual(t, 'Hill 621');
  assert.strictEqual(obSsr.nomFichierScenario(code('J', '36'), t), 'J36 Hill 621');
});
essai('titre : ligne de crédits ignorée, petits mots en minuscules', () => {
  const t = obSsr.lireTitre('Scenario designed by someone\nBATTLE OF THE BULGE\nAP 5\nOUTSIDE BASTOGNE, BELGIUM, 20 December 1944', code('AP', '5'));
  assert.strictEqual(t, 'Battle of the Bulge');
  assert.strictEqual(obSsr.nomFichierScenario(code('AP', '5'), t), 'AP5 Battle of the Bulge');
});
essai('nom : sans titre ni code, le nom du PDF', () => {
  assert.strictEqual(obSsr.lireTitre('random text, no date', null), null);
  assert.strictEqual(obSsr.nomFichierScenario(null, null, 'ma fiche.pdf'), 'ma fiche');
  assert.strictEqual(obSsr.nomFichierScenario(code('ASL', '12'), null, 'x.pdf'), 'ASL 12');
});

essai('piles : Axe à droite, Alliés à gauche, rangées de 5, dans la marge de 400', () => {
  const emprise = {gauche: 400, droite: 2400, haut: 400};
  const piles = [...Array(7)].map(() => ({camp: 'Axe', n: 1})).concat([{camp: 'Alliés', n: 3}, {camp: 'Alliés', n: 1}, {camp: 'Autres', n: 1}]);
  const p = obHorsCarte.placesPiles(emprise, piles);
  assert.deepStrictEqual(p.slice(0, 7).map(x => x.x), [2480, 2550, 2620, 2690, 2760, 2480, 2550]);
  assert.ok(p.slice(0, 7).every(x => x.x > 2400 && x.x < 2800), 'Axe dans la marge de droite');
  assert.ok(p[5].y > p[0].y, '6e pile : rangée suivante');
  assert.deepStrictEqual(p.slice(7).map(x => x.x), [320, 250, 320]);
  assert.ok(p.slice(7).every(x => x.x > 0 && x.x < 400), 'Alliés dans la marge de gauche');
  assert.strictEqual(p[7].y, 435 + 8, 'une pile de 3 monte de 8 px : elle descend d\'autant');
  assert.ok(p[9].y > p[8].y, 'une nation sans camp : rangée à part');
});

essai('pdftovasl.html : les scripts de VASLweb.html sans les ajouts, plus js/pdftovasl.js', () => {
  const scripts = f => [...fs.readFileSync(path.join(__dirname, '..', f), 'utf8').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  const ajout = s => s.startsWith('sasl/');
  assert.ok(scripts('VASLweb.html').some(ajout));
  assert.deepStrictEqual(scripts('pdftovasl.html'), scripts('VASLweb.html').filter(s => !ajout(s)).concat('js/pdftovasl.js'));
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  for(const f of ['pdftovasl.html', 'pdftovasl.webmanifest', 'js/pdftovasl.js']) assert.ok(sw.includes(`'./${f}`), `${f} dans sw.js`);
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'pdftovasl.webmanifest'), 'utf8'));
  assert.strictEqual(m.start_url, './pdftovasl.html');
  assert.notStrictEqual(m.id, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.webmanifest'), 'utf8')).id);
});
console.log(`${n} essais réussis`);
