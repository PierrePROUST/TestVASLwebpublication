// Essais de js/sasl-moteur.js sous Node : node outils/test-sasl.js
// Génération d'une mission SASL (v1 : FRIENDLY allemand, ENEMY polonais),
// dés imposés ; résultats attendus lus dans les tables (A7, Mission 2).
const S = require('../js/sasl-moteur.js');
const {SASL_TABLES: T} = require('../js/donnees/sasl-tables.js');
const assert = require('assert');

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('ok', nom); };
const gen = (p, des) => S.genererMission(p, S.desImposes(S.lireDesImposes(des), null));
const etapes = g => g.journal.map(e => e.etape);

essai('bornes de table', () => {
  assert.deepStrictEqual(S.borne('le3'), [-Infinity, 3]);
  assert.deepStrictEqual(S.borne('ge11'), [11, Infinity]);
  assert.deepStrictEqual(S.borne('6-8'), [6, 8]);
  assert.deepStrictEqual(S.borne('4'), [4, 4]);
  assert.throws(() => S.borne('x'));
});

essai('A7 complet : chaque DR de 2 à 12 donne une ligne, sur les deux colonnes', () => {
  for(const col of ['offense', 'defense'])
    for(let v = 2; v <= 12; v++) assert.ok(S.ligne(T.A7[col], v), `${col} ${v}`);
});

essai('A7 Off. DR 5 → Pockets (2) ; paramètres de la Mission 2', () => {
  // DR 2+3 = 5 ; ENEMY SAN 2+2 = 4 → 6 ; FRIENDLY SAN 1+1 = 2 → 4 ; AC dr 5 → 4 ;
  // ENEMY RE dr 3 → 3/4 ; FRIENDLY RE dr 1 → 5/6 ; Boobytrap dr 6 → aucun.
  const g = gen({posture: 'offense'}, '2+3 2+2 1+1 5 3 1 6');
  const r = g.resume;
  assert.strictEqual(r.mission, 2);
  assert.strictEqual(r.nom, 'Pockets');
  assert.strictEqual(r.enemySAN, 6);
  assert.strictEqual(r.friendlySAN, 4);
  assert.strictEqual(r.enemyAC, 4);
  assert.strictEqual(r.enemyRE, '3/4');
  assert.strictEqual(r.friendlyRE, '5/6');
  assert.strictEqual(r.boobytrap, null);
  assert.strictEqual(r.attitude, 'Hold');
  assert.strictEqual(r.elrFRIENDLY, 3);
  assert.strictEqual(r.elrENEMY, 3);
  assert.deepStrictEqual(etapes(g), ['Choix mission (Off.)', 'Partisan possible', 'ENEMY SAN', 'FRIENDLY SAN',
    'ENEMY AC#', 'ENEMY RE Numbers', 'FRIENDLY RE Numbers', 'Boobytrap Level', 'ELR FRIENDLY', 'ELR ENEMY']);
  assert.strictEqual(g.journal[2].cat, 'ENEMY Other');
  assert.strictEqual(g.journal[3].cat, 'Other');
  assert.deepStrictEqual(g.journal.filter(e => e.de !== '—').map(e => [e.etape, e.cat]), [
    ['Choix mission (Off.)', 'Other'], ['ENEMY SAN', 'ENEMY Other'], ['FRIENDLY SAN', 'Other'],
    ['ENEMY AC#', 'ENEMY Other'], ['ENEMY RE Numbers', 'ENEMY Other'], ['FRIENDLY RE Numbers', 'Other'],
    ['Boobytrap Level', 'ENEMY Other']]);
});

essai('Mission 2, bornes : ENEMY SAN DR 2 → 7, DR 9 → 4 ; Boobytrap dr 1 → A, dr 4 → C', () => {
  let r = gen({posture: 'offense'}, '2+3 1+1 3+3 4 5 4 1').resume;
  assert.strictEqual(r.enemySAN, 7); assert.strictEqual(r.friendlySAN, 2); assert.strictEqual(r.enemyAC, 3);
  assert.strictEqual(r.enemyRE, '2/3'); assert.strictEqual(r.friendlyRE, '3/4'); assert.strictEqual(r.boobytrap, 'A');
  r = gen({posture: 'offense'}, '2+3 4+5 2+3 6 2 2 4').resume;
  assert.strictEqual(r.enemySAN, 4); assert.strictEqual(r.friendlySAN, 3);
  assert.strictEqual(r.enemyRE, '4/5'); assert.strictEqual(r.friendlyRE, '4/5'); assert.strictEqual(r.boobytrap, 'C');
});

essai('A7 Off. DR 7 puis dr 5 → The Fortress (6), non transcrite', () => {
  const g = gen({posture: 'offense'}, '3+4 5');
  assert.strictEqual(g.resume.mission, 6);
  assert.strictEqual(g.resume.transcrite, false);
  assert.strictEqual(g.journal[0].resultat, '1-3 Pursuit / 4-6 The Fortress');
  assert.strictEqual(g.journal[1].table, 'A7 [4-6]');
  assert.strictEqual(g.journal[1].effet, 'Mission 6');
  assert.ok(g.resume.aSaisir.some(s => /Mission 6/.test(s)));
});

essai('A7 Déf. DR ≤ 3 → Human Wave relancée contre la Pologne, relance gardée au journal', () => {
  const g = gen({posture: 'defense'}, '1+2 4+4');
  assert.strictEqual(g.journal[0].resultat, 'Human Wave (14)');
  assert.ok(g.journal[0].relance);
  assert.match(g.journal[0].effet, /^relance : Human Wave impossible contre la Pologne/);
  assert.strictEqual(g.resume.mission, 9);
});

essai('A7 Déf. : Human Wave gardée contre la Russie', () => {
  const g = gen({posture: 'defense', enemy: 'Russia'}, '1+1');
  assert.strictEqual(g.resume.mission, 14);
});

essai('Posture au hasard : dr 1-3 Offense, 4-6 Defense, journalisé', () => {
  let g = gen({posture: 'hasard'}, '3 2+3 2+2 1+1 5 3 1 6');
  assert.strictEqual(g.resume.posture, 'FRIENDLY on Offense');
  assert.strictEqual(g.journal[0].etape, 'Posture (au hasard)');
  g = gen({posture: 'hasard'}, '4 6+6');
  assert.strictEqual(g.resume.posture, 'FRIENDLY on Defense');
  assert.strictEqual(g.resume.mission, 12);
});

essai('Mission imposée (mode test) : A7 non tiré', () => {
  const g = gen({posture: 'offense', missionImposee: 2}, '2+2 1+1 5 3 1 6');
  assert.strictEqual(g.resume.mission, 2);
  assert.strictEqual(g.journal[0].effet, 'mission imposée : A7 non tiré');
});

essai('ELR : 3 pour German 9/39-12/40 et Allied Minor', () => {
  assert.strictEqual(S.elr('German', '9/39'), 3);
  assert.strictEqual(S.elr('German', '10/39'), 3);
  assert.strictEqual(S.elr('German', '1/41'), null);
  assert.strictEqual(S.elr('Poland', '9/39'), 3);
});

essai('dés imposés : mauvais type ou file épuisée → erreur', () => {
  assert.throws(() => gen({posture: 'offense'}, '5'), /dr donné, DR attendu/);
  assert.throws(() => gen({posture: 'offense'}, '2+3'), /plus de dés imposés/);
  assert.throws(() => S.lireDesImposes('7'), /illisible/);
});

essai('rejeu : export texte et CSV relus → même journal', () => {
  const g = gen({posture: 'hasard'}, '6 1+2 3+3 1+1 3+4 5');
  for(const exp of [S.versTexte(g), S.versCSV(g)]){
    const j = S.lireJournal(exp);
    assert.strictEqual(j.params.posture, 'hasard');
    const g2 = S.genererMission(j.params, S.desImposes(j.des, null));
    assert.deepStrictEqual(S.comparer(g.journal, g2.journal), []);
    assert.deepStrictEqual(S.comparer(j.rangs, g2.journal), []);
    assert.strictEqual(S.comparer(j.rangs.slice(0, -1), g2.journal).length, 1);
  }
});

essai('rejeu : un dé changé → différence signalée', () => {
  const g = gen({posture: 'offense'}, '2+3 2+2 1+1 5 3 1 6');
  const g2 = gen({posture: 'offense'}, '2+3 2+2 1+1 5 3 1 5');
  const d = S.comparer(g.journal, g2.journal);
  assert.strictEqual(d.length, 1);
  assert.strictEqual(d[0].n, 8);
});

essai('dés au hasard : 200 générations sans erreur', () => {
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  const des = {DR: () => [d6(), d6()], dr: () => [d6()]};
  for(let i = 0; i < 200; i++){
    const g = S.genererMission({posture: i % 3 ? (i % 3 === 1 ? 'offense' : 'defense') : 'hasard'}, des);
    assert.ok(g.resume.mission >= 1 && g.resume.mission <= 21);
    assert.notStrictEqual(g.resume.mission, 14);
  }
});

essai('suivi : chaque ligne émise avant le jet suivant', () => {
  const ordre = [];
  const file = S.desImposes(S.lireDesImposes('3+4 5'), null, (t, c, v) => ordre.push('jet ' + v.join(',')));
  S.genererMission({posture: 'offense'}, file, e => ordre.push('ligne ' + e.n));
  assert.deepStrictEqual(ordre.slice(0, 4), ['jet 3,4', 'ligne 1', 'jet 5', 'ligne 2']);
  assert.strictEqual(ordre.filter(x => x.startsWith('ligne')).length, 6);
});

essai('Campaign Game Roster : Attitude, AC#, RE# des deux camps, S? Allied Minors en case ENEMY', () => {
  const g = gen({posture: 'offense'}, '2+3 2+2 1+1 5 3 1 6');
  const r = S.placementsRoster(g.resume);
  assert.strictEqual(r.carte, 'SASL Campaign Roster');
  const par = Object.fromEntries(r.placements.map(x => [x.pile || x.gpid, x]));
  assert.strictEqual(par.asEnemyAttitude.image, 'EnemyAttitudeHold');
  assert.strictEqual(par['asAC#'].region, 'igAC4');
  assert.strictEqual(par.asFriendlyRE.region, 'igRe5-6T');
  assert.strictEqual(par.asEnemyRE.region, 'igRe3-4B');
  assert.strictEqual(par['15580'].region, 'Enemy');
  assert.ok(r.manque.some(m => /FrNat/.test(m)));
});
essai('Roster : toutes les régions de la Mission 2 existent dans l\'extension', () => {
  const fs = require('fs'), path = require('path');
  const bf = path.join(__dirname, 'sasl-roster-regions.txt');
  const noms = fs.readFileSync(bf, 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  for(const ac of [3, 4]) assert.ok(noms.includes('igAC' + ac));
  for(const re of ['5/6', '4/5', '3/4', '2/3']){
    assert.ok(noms.includes('igRe' + re.replace('/', '-') + 'T'), re);
    assert.ok(noms.includes('igRe' + re.replace('/', '-') + 'B'), re);
  }
  assert.ok(noms.includes('Enemy') && noms.includes('FrNat'));
});

essai('fiche INFO : SAN FRIENDLY allemand en Axis, SAN et pièges ENEMY polonais en Allied', () => {
  let fi = S.ficheInfo(gen({posture: 'offense'}, '2+3 1+1 3+3 4 5 4 1').resume);
  assert.deepStrictEqual(fi, {sanAxis: 2, sanAllied: 7, bbAllied: 'A', bbAxis: '?'});
  fi = S.ficheInfo(gen({posture: 'offense'}, '2+3 2+2 1+1 5 3 1 6').resume);
  assert.deepStrictEqual(fi, {sanAxis: 4, sanAllied: 6, bbAllied: '?', bbAxis: '?'});
});
essai('fiche INFO : le camp vient de la nationalité, pas du rôle (joueur polonais)', () => {
  const R = gen({posture: 'offense'}, '2+3 1+1 3+3 4 5 4 1').resume;
  const inverse = {...R, friendly: 'Poland', enemy: 'German'};
  assert.deepStrictEqual(S.ficheInfo(inverse), {sanAllied: 2, sanAxis: 7, bbAxis: 'A', bbAllied: '?'});
  assert.throws(() => S.ficheInfo({...R, enemy: 'Bulgaria'}), /camp VASL inconnu/);
  assert.throws(() => S.ficheInfo({...R, enemy: 'German'}), /même camp/);
  assert.strictEqual(S.ficheInfo({...R, transcrite: false}), null);
});
essai('A9 : v23 en City 12 ; exposants et renvois saisis', () => {
  assert.strictEqual(T.A9.City[12], 'v23');
  assert.deepStrictEqual(T.A9.exposants.cases.Hills[12], ['1-3']);
  for(const col of Object.values(T.A9.exposants.cases))
    for(const l of Object.values(col)) for(const x of l) for(const k of x.split('-')) assert.ok(T.A9.renvois[k], x);
});

console.log(`${n} essais réussis`);
