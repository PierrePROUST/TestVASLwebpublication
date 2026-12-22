// Essais de sasl/js/sasl-moteur.js sous Node : node sasl/outils/test-sasl.js
// Génération d'une mission SASL (v1 : FRIENDLY allemand, ENEMY polonais),
// dés imposés ; résultats attendus lus dans les tables (A7, Mission 2).
const S = require('../js/sasl-moteur.js');
const {SASL_TABLES: T} = require('../donnees/sasl-tables.js');
const assert = require('assert');

let n = 0;
const essai = (nom, f) => { f(); n++; console.log('ok', nom); };
// Dés au hasard reproductibles (générateur de Park-Miller) : après les dés
// imposés, toujours la même suite.
const suiteGraine = graine => {
  let x = graine;
  const d = () => 1 + Math.floor((x = (x * 16807) % 2147483647) / 2147483647 * 6);
  return {DR: () => [d(), d()], dr: () => [d()], chit: (c, r) => r[(x = (x * 16807) % 2147483647) % r.length]};
};
// Météo (E3) : DR 8 en septembre → Clear ; EC (B25.5) : dr 3 + 1 (septembre) → Moderate.
const MET = ' 4+4 3';
// Cours d'eau et ponts des boards 40 (rivière) et 49 : cours d'eau dr 4
// (Shallow), rivière dr 4 (Deep), courant dr 4 (Moderate, vers GG), pont C6
// A9c 5 (détruit) A9d 5, A9a 6 (aucun pont), pont 49 F4 A9c 6 A9d 5.
const EAU = ' 4 4 4 5 5 6 6 5';
const gen = (p, des, secours = suiteGraine(1)) => S.genererMission(p, S.desImposes(S.lireDesImposes(des), secours));
const genStrict = (p, des) => S.genererMission(p, S.desImposes(S.lireDesImposes(des), null));
const etapes = g => g.journal.map(e => e.etape);

// Un résumé fait à la main : un board, nord de
// la mission à droite de l'écran (FBE en haut : rangée 1 du board, comme
// dans les exemples de S4.11), numéro vers le sud (board non retourné).
const {SASL_TERRAIN: TERR} = require('../donnees/sasl-terrain.js');
const J0 = () => ({lignes: [], ajouter(e){ this.lignes.push(e); return e; }});
const R1 = (nom, numero = String(+nom), nordEcran = 'droite', alignement = 'sud') => ({
  boards: [{rang: 1, nom, numero, alignement, alignementTexte: alignement}], configuration: 'A', date: '9/39', aSaisir: [], VPO: [],
  mapboards: {plans: {A: [{ouest: 0, nord: 0}]}, nordEcran: {A: nordEcran}}});
const desSuite = (...v) => { const f = v.slice(); return {dr: () => [f.length ? f.shift() : 1], DR: () => [1, 1]}; };
const desFixe = x => ({dr: () => [x], DR: () => [x, x]});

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
  assert.deepStrictEqual(etapes(g).slice(0, 10), ['Choix mission (Off.)', 'Partisan possible', 'ENEMY SAN', 'FRIENDLY SAN',
    'ENEMY AC#', 'ENEMY RE Numbers', 'FRIENDLY RE Numbers', 'Boobytrap Level', 'ELR FRIENDLY', 'ELR ENEMY']);
  assert.strictEqual(g.journal[2].cat, 'ENEMY Other');
  assert.strictEqual(g.journal[3].cat, 'Other');
  assert.deepStrictEqual(g.journal.filter(e => e.de !== '—').slice(0, 7).map(e => [e.etape, e.cat]), [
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

essai('A7 Off. DR 7 puis dr 5 → The Fortress (6), transcrite', () => {
  const g = gen({posture: 'offense'}, '3+4 5');
  assert.strictEqual(g.resume.mission, 6);
  assert.strictEqual(g.resume.transcrite, true);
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
  assert.throws(() => genStrict({posture: 'offense'}, '5'), /dr donné, DR attendu/);
  assert.throws(() => genStrict({posture: 'offense'}, '2+3'), /plus de dés imposés/);
  assert.throws(() => S.lireDesImposes('7'), /illisible/);
});

essai('rejeu : export texte et CSV relus → même journal', () => {
  const g = gen({posture: 'hasard', missionImposee: 2}, '1 2+2 1+1 5 3 1 6' + MET + ' 2 4+5 6+6 2 3+3 1+1 5');
  assert.strictEqual(g.resume.boards.length, 2);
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
  const des = {DR: () => [d6(), d6()], dr: () => [d6()], chit: (c, r) => r[Math.floor(Math.random() * r.length)]};
  for(let i = 0; i < 200; i++){
    const g = S.genererMission({posture: i % 3 ? (i % 3 === 1 ? 'offense' : 'defense') : 'hasard'}, des);
    assert.ok(g.resume.mission >= 1 && g.resume.mission <= 21);
    assert.notStrictEqual(g.resume.mission, 14);
  }
});

essai('suivi : chaque ligne émise avant le jet suivant', () => {
  const ordre = [];
  const file = S.desImposes(S.lireDesImposes('3+4 5'), suiteGraine(5), (t, c, v) => ordre.push('jet ' + v.join(',')));
  const g = S.genererMission({posture: 'offense'}, file, e => ordre.push('ligne ' + e.n));
  assert.deepStrictEqual(ordre.slice(0, 4), ['jet 3,4', 'ligne 1', 'jet 5', 'ligne 2']);
  assert.strictEqual(ordre.filter(x => x.startsWith('ligne')).length, g.journal.length);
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

const M2 = '2+3 2+2 1+1 5 3 1 6' + MET;   // A7 → Mission 2, ses paramètres, météo et EC
essai('Boards : config dr 2 → A (convention VASLweb) ; A8a DR 9 → Rural, A9 12 → 40 ; dr 2 → nord ; City 6 [4-6] → 49 ; dr 6 → sud', () => {
  const g = gen({posture: 'offense'}, M2 + ' 2 4+5 6+6 2 1+1 3+3 5 6');
  const conf = g.journal.find(e => e.etape === 'Configuration des boards');
  assert.strictEqual(conf.resultat, 'configuration A');
  assert.match(conf.effet, /^convention VASLweb : 1-3 A \/ 4-6 B/);
  assert.strictEqual(g.resume.configuration, 'A');
  const b = g.resume.boards;
  assert.deepStrictEqual(b.map(x => [x.colonne, x.numero, x.nom, x.alignement]),
    [['Rural', '40', '40', 'nord'], ['City', 'c49', '49', 'sud']]);
  assert.strictEqual(g.journal.find(e => e.etape === 'Board 2 numéro (sous-dr)').table, 'A9 City [4-6]');
  assert.ok(!g.resume.aSaisir.some(x => /configuration/.test(x)));
});
essai('Boards : config B (dr 5) ; dr ≤ 3 → est, dr > 3 → ouest', () => {
  const g = gen({posture: 'offense'}, M2 + ' 5 4+5 6+6 1 4+5 1+1 4');
  assert.strictEqual(g.resume.configuration, 'B');
  assert.deepStrictEqual(g.resume.boards.map(x => x.alignement), ['est', 'ouest']);
  assert.strictEqual(g.journal.find(e => e.etape === 'Board 2 alignement').resultat, "numéro vers l'ouest");
});
essai('Boards : 13.22 / 13.3, board déjà en jeu → relance A9 dans la même colonne', () => {
  // Board 1 : Rural, 40. Board 2 : Rural (4+5), 40 (6+6) → relance ; 1+1 = 2 → 37.
  const g = gen({posture: 'offense'}, M2 + ' 1 4+5 6+6 5 4+5 6+6 1+1 5');
  assert.deepStrictEqual(g.resume.boards.map(x => x.nom), ['40', '37']);
  const r = g.journal.filter(e => e.relance);
  assert.strictEqual(r.length, 1);
  assert.match(r[0].effet, /déjà en jeu/);
  // Pas de nouveau jet A8 après la relance.
  assert.strictEqual(g.journal.filter(e => e.etape === 'Board 2 colonne').length, 1);
});
essai('Boards : 13.22, board absent de VASL → relance', () => {
  const dispo = require('../../js/donnees/boards-vasl.js').filter(x => x !== '40');
  const g = S.genererMission({posture: 'offense', boardsVASL: dispo},
    S.desImposes(S.lireDesImposes(M2 + ' 1 4+5 6+6 1+1 5 4+5 1+2 5'), {DR: () => [3, 4], dr: () => [3], chit: (c, r) => r[0]}));
  assert.deepStrictEqual(g.resume.boards.map(x => x.nom), ['37', '18']);
  assert.match(g.journal.find(e => e.relance && /absent/.test(e.effet)).effet, /board 40 absent de VASL/);
});
essai('Boards : mission sans tirage de configuration transcrit → « à saisir », alignement selon la configuration', () => {
  const {SASL_MISSIONS: MI} = require('../donnees/sasl-tables.js');
  const mb = MI[2].mapboards, avant = mb.configDr;
  mb.configDr = null;
  try {
    const g = gen({posture: 'offense'}, M2 + ' 4+5 6+6 2 1+1 3+3 5 6');
    assert.strictEqual(g.journal.find(e => e.etape === 'Configuration des boards').effet, 'à saisir');
    assert.strictEqual(g.resume.boards[0].alignement, null);
    assert.strictEqual(g.journal.find(e => e.etape === 'Board 1 alignement').resultat,
      "numéro vers le nord, sauf configuration B : numéro vers l'est");
    assert.strictEqual(g.journal.find(e => e.etape === 'Board 2 alignement').resultat,
      "numéro vers le sud, sauf configuration B : numéro vers l'ouest");
    const bs = S.boardsPourBoardSwapper(g.resume);
    assert.deepStrictEqual(bs.boards.map(b => [b.col, b.row, b.reversed]), [[0, 0, false], [1, 0, false]]);
    assert.match(bs.avis[0], /non transcrite/);
  } finally { mb.configDr = avant; }
});
essai('A9 : chaque case donne un board connu de VASL', () => {
  const dispo = require('../../js/donnees/boards-vasl.js');
  for(const [col, cases] of Object.entries(T.A9)){
    if(['exposants', 'renvois', 'source'].includes(col)) continue;
    for(const c of Object.values(cases))
      for(const x of Array.isArray(c) ? c.map(y => y[1]) : [c]) assert.ok(dispo.includes(S.nomBoardVASL(x)), `${col} ${x}`);
  }
});
essai('Repère : nord à gauche (A) → FBE en bas, est en haut ; nord en haut (B) → FBE à gauche, est à droite', () => {
  assert.strictEqual(S.ecranDe('ouest', 'gauche'), 'bas');
  assert.strictEqual(S.ecranDe('est', 'gauche'), 'haut');
  assert.strictEqual(S.ecranDe('sud', 'gauche'), 'droite');
  assert.strictEqual(S.ecranDe('ouest', 'haut'), 'gauche');
  assert.strictEqual(S.ecranDe('est', 'haut'), 'droite');
});
essai('BoardSwapper, config A : boards empilés, l\'ouest (1er) en bas ; nord → normal, sud → retourné ; FBE = bas', () => {
  const g = gen({posture: 'offense'}, M2 + ' 2 4+5 6+6 2 1+1 3+3 5 6');
  const bs = S.boardsPourBoardSwapper(g.resume);
  assert.deepStrictEqual(bs.boards, [{nom: '40', reversed: false, col: 0, row: 1}, {nom: '49', reversed: true, col: 0, row: 0}]);
  assert.strictEqual(bs.fbe, 'bas');
  assert.match(bs.avis[0], /configuration A : nord à gauche, FBE = bas/);
});
essai('BoardSwapper, config B : boards empilés, le nord (1er) en haut ; est → retourné, ouest → normal ; FBE = gauche', () => {
  const g = gen({posture: 'offense'}, M2 + ' 5 4+5 6+6 1 4+5 1+1 4');
  const bs = S.boardsPourBoardSwapper(g.resume);
  assert.deepStrictEqual(bs.boards, [{nom: '40', reversed: true, col: 0, row: 0}, {nom: '37', reversed: false, col: 0, row: 1}]);
  assert.strictEqual(bs.fbe, 'gauche');
  assert.strictEqual(S.boardsPourBoardSwapper({}), null);
});
essai('Journal : version du générateur en tête ; un journal sans version est de la version 1', () => {
  const g = gen({posture: 'offense'}, M2 + ' 2 4+5 6+6 2 1+1 3+3 5 6');
  const t = S.versTexte(g);
  assert.match(t.split('\n')[0], new RegExp('^# SASL v1 ; generateur=' + S.GENERATEUR + ' ; '));
  assert.strictEqual(S.lireJournal(t).generateur, S.GENERATEUR);
  assert.strictEqual(S.lireJournal(t.replace(/generateur=\d+ ; /, '')).generateur, 1);
});

// ── Étape 3 : cours d'eau et ponts (13.4-13.6).
const B40_49 = M2 + ' 2 4+5 6+6 2 1+1 3+3 5 6';     // config A : 40 (Rural), 49 (City c49)
essai('Terrain : données lues dans VASL (bd40 : cours d\'eau C6…F9, pont d\'un hex C6 sur Shallow Stream)', () => {
  const {SASL_TERRAIN: TR} = require('../donnees/sasl-terrain.js');
  assert.deepStrictEqual(TR['40'].cours, ['C6', 'D6', 'D7', 'E8', 'E9', 'F9']);
  assert.deepStrictEqual(TR['40'].ponts, [{hex: 'C6', terrain: 'Single Hex Stone Bridge', sur: 'Shallow Stream'}]);
  assert.strictEqual(TR['49'].ponts[0].sur, 'Gully');
  // Chaque board de A9 et A9a est relevé.
  for(const [col, cases] of Object.entries(T.A9)){
    if(['exposants', 'renvois', 'source'].includes(col)) continue;
    for(const c of Object.values(cases))
      for(const x of Array.isArray(c) ? c.map(y => y[1]) : [c]) assert.ok(TR[S.nomBoardVASL(x)], x);
  }
});
essai('13.4-13.6 : cours d\'eau et rivière de bd40, pont d\'un hex (A9c, A9d drm board c), ponts I et Q (2 hexes, drm 0)', () => {
  // Cours d'eau dr 4, rivière dr 5, courant dr 3 ; C6 : A9c 3, A9d 5 ; A9a 1 (I et Q), A9b 1 et 4 ; 49 F4 : A9c 1, A9d 3 − 2.
  const g = gen({posture: 'offense'}, B40_49 + ' 4 5 3 3 5 1 1 4 1 3');
  const [e40, e49] = g.resume.eau;
  assert.deepStrictEqual(e40.ponts, [{hex: 'C6', sur: 'Shallow Stream', intact: true, type: 'One-lane wooden'}]);
  assert.strictEqual(e40.profondeur, 'Shallow');
  assert.strictEqual(e40.riviere.profondeur, 'Deep');
  assert.deepStrictEqual(e40.riviere.courant, {force: 'Moderate', vers: 'A'});   // dr 3 impair : inversé
  assert.deepStrictEqual(e40.riviere.ponts.map(p => [p.rangee, p.hexes, p.longueur, p.type]),
    [['I', 'I2-I3', 2, 'Two-lane stone'], ['Q', 'Q2-Q3', 2, 'One-lane wooden']]);
  const b = g.journal.find(e => e.etape === 'Board 40 pont rangée I');
  assert.strictEqual(b.drm, 0);
  assert.match(b.effet, /14\.12 sans objet/);
  const d49 = g.journal.find(e => e.etape === 'Pont 49 F4 type');
  assert.deepStrictEqual([d49.drm, d49.final, d49.resultat], [-2, 1, 'Two-lane stone']);
  // Mission sans Road Network : 13.2311 jamais cité.
  assert.ok(!g.journal.some(x => /13\.2311/.test(x.effet + x.regle)) && !g.resume.aSaisir.some(x => /13\.2311/.test(x)));
  assert.strictEqual(e49.riviere, null);
  const bs = S.boardsPourBoardSwapper(g.resume);
  assert.deepStrictEqual(bs.options.map(o => o.option), ['Add I1-I4 Bridge', 'Add Q1-Q4 Bridge']);
  assert.ok(bs.avis.some(a => /board 49 F4 : pont d'un hex intact, Two-lane stone/.test(a)));
  // One Lane sur les ponts à une voie, sans pion de pont (overlay VASL).
  const pi = S.pionsTerrain(g.resume);
  assert.deepStrictEqual(pi.filter(x => x.gpid === '103').map(x => x.hex), ['C6', 'Q2']);
  assert.ok(!pi.some(x => ['154', '156', '202', '158'].includes(x.gpid)));
});
essai('13.5 : A9d toujours lancé, pont détruit compris ; décombres ou Dstr Bridge ; A9a ≥ 5 : aucun pont de rivière', () => {
  const g = gen({posture: 'offense'}, B40_49 + EAU);
  assert.deepStrictEqual(g.resume.eau[0].ponts, [{hex: 'C6', sur: 'Shallow Stream', intact: false, type: 'One-lane wooden'}]);
  assert.match(g.journal.find(e => e.etape === 'Pont 40 C6 type').effet, /décombres de bois/);
  assert.deepStrictEqual(g.resume.eau[0].riviere.ponts, []);
  assert.ok(S.boardsPourBoardSwapper(g.resume).avis.includes('board 40 : aucun pont de rivière (13.6)'));
  // Cours d'eau Shallow : décombres ; ravin (49 F4, 5 − 2 = 3 : pierre) : décombres de pierre.
  const ruines = x => S.pionsTerrain(x.resume).filter(y => ['202', '158'].includes(y.gpid)).map(y => [y.board + y.hex, y.gpid, y.images && y.images[0]]);
  assert.deepStrictEqual(ruines(g), [['40C6', '202', 'Rubble_brown'], ['49F4', '202', 'Rubble_gray']]);
  // Cours d'eau dr 2 → Deep : le pont détruit est un pion Dstr Bridge.
  assert.deepStrictEqual(ruines(gen({posture: 'offense'}, B40_49 + ' 2 4 4 5 5 6 6 5'))[0], ['40C6', '158', undefined]);
});
essai('13.6 : bd8 (Village 12 → v8), A9a 2 → rangée Y : 3 hexes, drm −1, un pion par hex', () => {
  // 08 : rivière 4, courant 4, A9a 2, A9b 6 − 1.
  const g = gen({posture: 'offense'}, M2 + ' 2 1+2 6+6 2 4+5 6+6 2 4 4 2 6');
  assert.deepStrictEqual(g.resume.boards.map(b => b.nom), ['08', '40']);
  const p = g.resume.eau[0].riviere.ponts[0];
  assert.deepStrictEqual([p.rangee, p.hexes, p.longueur, p.type, p.vasl], ['Y', 'Y2-Y4', 3, 'Vehicular Pontoon', null]);
  assert.strictEqual(g.journal.find(e => e.etape === 'Board 08 pont rangée Y').drm, -1);
  assert.ok(S.boardsPourBoardSwapper(g.resume).avis.some(a => /pont de rivière Y2-Y4, Vehicular Pontoon .* un pion par hex/.test(a)));
  assert.deepStrictEqual(S.pionsTerrain(g.resume).filter(x => x.gpid === '157').map(x => x.board + x.hex), ['08Y2', '08Y3', '08Y4']);
});
essai('Ponts de rivière : longueurs de la fiche du 21/12/2026, bouts sur la terre', () => {
  const {SASL_PONTS_RIVIERE: PR} = require('../donnees/sasl-tables.js');
  const {SASL_TERRAIN: TR} = require('../donnees/sasl-terrain.js');
  assert.deepStrictEqual(Object.entries(PR).flatMap(([b, x]) => Object.values(x).map(p => [b, p.hexes, p.longueur, -Math.floor(p.longueur / 3) || 0]))
    .sort((x, y) => String(x).localeCompare(y)),
  [['07', 'AA6-AA8', 3, -1], ['07', 'I2-I8', 7, -2], ['07', 'Q4-Q9', 6, -2], ['08', 'I5-I9', 5, -1], ['08', 'Q3-Q8', 6, -2], ['08', 'Y2-Y4', 3, -1],
    ['40', 'I2-I3', 2, 0], ['40', 'Q2-Q3', 2, 0]]);
  for(const [b, x] of Object.entries(PR)) for(const p of Object.values(x)){
    const h = S._essais._hexesPont(p.hexes), eau = TR[b].riviere.split(' ');
    assert.strictEqual(h.length, p.longueur);
    assert.ok(eau.includes(h[0]) && eau.includes(h[h.length - 1]) && !p.bouts.some(y => eau.includes(y)), b + p.hexes);
  }
});
essai('13.4 : bornes de la profondeur et du courant, drm d\'EC', () => {
  const run = (x, ecDrm) => {
    const R = {boards: [{nom: '40', numero: '40'}], mapboards: {}, meteo: {ec: 'EC', ecDrm}, aSaisir: []};
    S._essais.tirerEau({dr: () => [x], DR: () => [1, 1]}, J0(), R, TERR);
    const E = R.eau[0];
    return [E.profondeur, E.riviere.profondeur, E.riviere.courant.force];
  };
  assert.deepStrictEqual(run(1, 0), ['Flooded', 'Flooded', 'Heavy']);
  assert.deepStrictEqual(run(3, 0), ['Deep', 'Deep', 'Moderate']);
  assert.deepStrictEqual(run(5, 0), ['Shallow', 'Deep', 'Moderate']);
  assert.deepStrictEqual(run(6, 0), ['Dry', 'Fordable', 'Slow']);
  assert.deepStrictEqual(run(4, -3), ['Flooded', 'Flooded', 'Heavy']);
});

// ── Étape 4 : OB FRIENDLY (compagnie S18.5 au lieu de l'achat S15.1).
essai('dansPeriode : formes de sasl-ob.js', () => {
  assert.ok(S.dansPeriode('1939-1942', '9/39'));
  assert.ok(!S.dansPeriode('1944-08-1945', '7/44') && S.dansPeriode('1944-08-1945', '8/44'));
  assert.ok(S.dansPeriode('1941-1942-09', '9/42') && !S.dansPeriode('1941-1942-09', '10/42'));
  assert.ok(S.dansPeriode('avant 1943-08', '7/43') && !S.dansPeriode('avant 1943-08', '8/43'));
  assert.ok(S.dansPeriode('1939 ou 1942', '5/42') && !S.dansPeriode('1939 ou 1942', '5/41'));
  assert.ok(S.dansPeriode('1945', '1/45') && !S.dansPeriode('1945', '12/44'));
});
essai('OB : German Infantry Company 1939 ; 3 leaders sur 17.81 avec drm −1 (German 1939-1942)', () => {
  const g = gen({posture: 'offense'}, B40_49 + EAU + ' 1 4 6');
  const ob = g.resume.ob;
  assert.strictEqual(ob.nom, 'GERMAN INFANTRY COMPANY');
  assert.deepStrictEqual(ob.leaders, ['9-2', '8-1', '8-0']);      // dr 1-1=0, 4-1=3, 6-1=5
  assert.deepStrictEqual(ob.unites.map(u => `${u.n}×${u.unite}`),
    ['12×4-6-7', '2×2-4-7', '6×1-2-7', '1×HMG', '1×MMG', '4×LMG', '3×50mm MTR', '3×ATR']);
  const l1 = g.journal.find(e => e.etape === 'Leader 1');
  assert.deepStrictEqual([l1.drm, l1.cat, l1.final, l1.effet], [-1, 'Other', 0, '']);
  assert.match(g.journal.find(e => e.etape === 'OB FRIENDLY').effet, /S15\.1/);
  assert.match(g.journal.find(e => e.etape === 'OB FRIENDLY SW Teams').resultat, /^6 SW Team/);
});
essai('OB : leader absent de VASL → pas de relance (18.3 : stock physique), signalé à la pose', () => {
  const ref = require('../../js/donnees/ob-reference.js');
  const sauve = ref.leaders.GERMAN['9-2'];
  delete ref.leaders.GERMAN['9-2'];
  try {
    const g = gen({posture: 'offense'}, B40_49 + EAU + ' 1 4 6');
    assert.deepStrictEqual(g.resume.ob.leaders, ['9-2', '8-1', '8-0']);
    assert.ok(!g.journal.some(e => e.relance && /Leader/.test(e.etape)));
    assert.deepStrictEqual(S.piecesOB(g.resume.ob).manque, ['leader 9-2']);
  } finally { ref.leaders.GERMAN['9-2'] = sauve; }
});
essai('OB → pions VASL (ob-reference.js : buildFile de VASL)', () => {
  const g = gen({posture: 'offense'}, B40_49 + EAU + ' 1 4 6');
  const {piles, manque} = S.piecesOB(g.resume.ob);
  assert.deepStrictEqual(manque, []);
  const p = Object.fromEntries(piles.map(x => [x.libelle, [x.n, x.gpid, x.image]]));
  assert.deepStrictEqual(p['4-6-7'], [12, '2363', 'ge467S']);
  assert.deepStrictEqual(p['2-4-7'][2], 'ge247H');
  assert.deepStrictEqual(p['1-2-7'][2], 'ge127C');
  assert.deepStrictEqual(p['50mm MTR'], [3, '2465', 'geMTR']);
  assert.deepStrictEqual(p['ATR'], [3, '2468', 'geATR']);
  assert.deepStrictEqual(p['leader 9-2'], [1, '2431', 'geL92']);
  assert.deepStrictEqual(piles.filter(x => x.sw).map(x => x.libelle), ['HMG', 'MMG', 'LMG', '50mm MTR', 'ATR']);
});
essai('Journal : générateur 14 (réponses aux doutes du 21/12/2026)', () => assert.strictEqual(S.GENERATEUR, 14));

// ── S15.1 : achat de 130 BPV (Chapter H).
essai('Achat : BPV (National Capabilities Chart) et limites H1.11 / H1.212', () => {
  assert.strictEqual(S.coutAchat('German', [{unite: '4-6-7', n: 13}]).total, 130);
  assert.deepStrictEqual(S.coutAchat('German', [{unite: '4-6-8', n: 2}, {unite: '2-3-6', n: 1}]).total, 28);
  assert.match(S.coutAchat('German', [{unite: '2-4-7', n: 2}]).erreurs[0], /H1\.212/);
  assert.match(S.coutAchat('German', [{unite: '4-3-6', n: 27}]).erreurs[0], /H1\.11/);
  assert.match(S.coutAchat('German', [{unite: '6-5-8', n: 1}]).erreurs[0], /pas un MMC/);
});
essai('Équivalent squads (H1.74) : élite × 4/3 FRD, conscrit × 2/3 FRU, HS non comptés', () => {
  const eq = a => S.equivalentSquads(S.coutAchat('German', a).lignes);
  assert.strictEqual(eq([{unite: '4-6-8', n: 3}]), 4);
  assert.strictEqual(eq([{unite: '4-6-8', n: 2}]), 2);          // 8/3 = 2,67 → 2
  assert.strictEqual(eq([{unite: '4-3-6', n: 2}]), 2);          // 4/3 = 1,33 → 2
  assert.strictEqual(eq([{unite: '4-6-7', n: 5}, {unite: '2-4-7', n: 1}]), 5);
});
const ACHAT = [{unite: '4-6-7', n: 10}, {unite: '4-6-8', n: 1}, {unite: '2-4-7', n: 1}];
// Leader Exchange DR (H1.82) : 10 → sans effet.
const XCH = ' 5+5';
essai('Achat 9/39 : 117 BPV, 11 Équivalent squads, SW H1.83 (1939-42), leaders H1.8-.82, US# A1.6', () => {
  const g = gen({posture: 'offense', ob: {mode: 'achat', achat: ACHAT}}, B40_49 + EAU + XCH);
  const ob = g.resume.ob;
  assert.deepStrictEqual([ob.mode, ob.depense, ob.equivalent], ['achat', 117, 11]);
  assert.deepStrictEqual(ob.unites.map(u => `${u.n}×${u.unite}`),
    ['10×4-6-7', '1×4-6-8', '1×2-4-7', '1×LMG', '1×MMG', '1×ATR', '1×50mm MTR']);
  // 11 ÷ LG 4 = 2, reste → un 7-0 ; 2 × 8-0, puis un 8-0 contre un 8-1 (H1.81).
  assert.deepStrictEqual(ob.leaders, ['8-1', '8-0', '7-0']);
  assert.strictEqual(ob.us, 10 * 3 + 3 + 2 + 3);
  assert.ok(!g.resume.aSaisir.some(x => /H1\.8/.test(x)));
  assert.deepStrictEqual(g.journal.filter(e => e.etape === 'Leader Exchange').map(e => [e.final, e.effet]), [[10, 'sans effet']]);
  const {manque} = S.piecesOB(ob);
  assert.deepStrictEqual(manque, []);
});
essai('H1.81 : répartition des leaders (exemple de H1.81 : 10 leaders)', () => {
  const E = ['8-0', '8-1', '9-1', '9-2', '10-2', '10-3'], c = n => {
    const m = {}; for(const q of S.repartitionLeaders(n, E).leaders) m[q] = (m[q] || 0) + 1; return m; };
  assert.deepStrictEqual(c(10), {'8-0': 3, '8-1': 3, '9-1': 2, '9-2': 1, '10-2': 1});
  assert.deepStrictEqual(c(0), {});
  assert.deepStrictEqual(c(2), {'8-0': 1, '8-1': 1});          // 8-0 × 2 → un 8-0 contre un 8-1
  assert.deepStrictEqual(c(3), {'8-0': 1, '8-1': 1, '9-1': 1});
  assert.deepStrictEqual(c(15), {'8-0': 5, '8-1': 4, '9-1': 3, '9-2': 2, '10-2': 1});  // 10-2 déjà là : pas d'échange
  assert.ok(S.repartitionLeaders(21, E).leaders.includes('7-0'));                     // jamais de 10-3 (1.81)
});
essai('H1.82 : Leader Exchange DR 2 → 10-3 ; DR 12 → un 8-0 devient un 6+1', () => {
  const des = x => B40_49 + EAU + x;
  const a = gen({posture: 'offense', ob: {mode: 'achat', achat: [{unite: '4-6-7', n: 12}]}}, des(' 1+1'));
  // 12 ÷ 4 = 3 : 8-0, 8-1, 9-1 ; DR 2 → le 9-1 devient un 10-3.
  assert.deepStrictEqual(a.resume.ob.leaders, ['10-3', '8-1', '8-0']);
  const b = gen({posture: 'offense', ob: {mode: 'achat', achat: [{unite: '4-6-7', n: 12}]}}, des(' 6+6'));
  assert.deepStrictEqual(b.resume.ob.leaders, ['9-1', '8-1', '6+1']);
  assert.strictEqual(b.resume.ob.us, 36 + 3);
});
essai('Achat : plus de 130 BPV → refusé', () => {
  assert.throws(() => gen({posture: 'offense', ob: {mode: 'achat', achat: [{unite: '8-3-8', n: 9}]}}, B40_49 + EAU), /144 BPV dépensés > 130/);
});
essai('Achat : l\'en-tête du journal garde l\'achat ; le rejeu refait le même OB', () => {
  const g = gen({posture: 'offense', ob: {mode: 'achat', achat: ACHAT}}, B40_49 + EAU + XCH);
  const t = S.versTexte(g);
  assert.match(t.split('\n')[0], / ; ob=achat:4-6-7\*10,4-6-8\*1,2-4-7\*1$/);
  const j = S.lireJournal(t);
  assert.deepStrictEqual(j.params.ob, {mode: 'achat', achat: ACHAT});
  const g2 = S.genererMission(j.params, S.desImposes(j.des, null));
  assert.deepStrictEqual(S.comparer(j.rangs, g2.journal), []);
});


// ── S? : placement 4.1e (Mission 2).
// Le placement de quelques chits, sans jets : R (un résumé), [[hex, rayon]…].
const chits41e = (R, liste, des = desFixe(1)) => {
  const J = J0(), g = S._essais._geoSuspects(R), K = S._essais._contexte41({}, des, J, R, g), P = new Map();
  const n = liste.map(([hex, rayon]) => S._essais._poser41e(K, g, {board: R.boards[0].nom, hex, rayon}, P));
  return {n, J, S: [...P.values()], locs: [...P.values()].map(L => L.hex + (L.niveau ? '/' + L.niveau : '')).sort()};
};
const R33 = (nordEcran, date) => Object.assign(R1('33', '33', nordEcran, nordEcran === 'gauche' ? 'nord' : 'sud'), {date});
essai('S4.1e : exemple imprimé du board 33 (FBE côté rangée 1, Q6 rayon 1, S8 rayon 2), étages, OG derrière un mur, un S? par Location', () => {
  // La liste de la fiche du 21/12/2026 a 11 S? ; Q8, gardé par Pierre le 22/12/2026 (mur entre Q7 et Q8, sur
  // le dessin et dans les données LOS) s'y ajoute par la règle elle-même.
  const oct = chits41e(R33('droite', '10/39'), [['Q6', 1], ['S8', 2]]);
  const fiche = ['P5', 'P6', 'Q7', 'R6', 'R6/1', 'R7', 'R7/1', 'R8', 'S8', 'U8', 'U9'];
  assert.deepStrictEqual(oct.locs, [...fiche, 'Q8'].sort());
  assert.ok(oct.S.every(L => L.n === 1));
  // En septembre, le Grain de T6 et U7 (au moins la moitié de l'hex) en plus.
  assert.deepStrictEqual(chits41e(R33('droite', '9/39'), [['Q6', 1], ['S8', 2]]).locs, [...fiche, 'Q8', 'T6', 'U7'].sort());
});
essai('S4.1e : board 33, FBE côté rangée 10 : rien en P8, R8, S8, U8, U9 ; un S? en U7', () => {
  const {locs} = chits41e(R33('gauche', '10/39'), [['Q6', 1], ['S8', 2]]);
  for(const h of ['P8', 'R8', 'S8', 'U8', 'U9']) assert.ok(!locs.includes(h), h);
  assert.ok(locs.includes('U7'));
});
essai('S4.1e : board retourné, mêmes murs vus de l\'autre côté ; petit côté : l\'un ou l\'autre des deux chemins', () => {
  const locs = (nordEcran, al) => chits41e(Object.assign(R1('33', '33', nordEcran, al), {date: '10/39'}), [['Q6', 1], ['S8', 2]]).locs;
  assert.deepStrictEqual(locs('gauche', 'sud'), locs('droite', 'sud'));   // FBE du côté de la rangée 1 dans les deux cas
  assert.deepStrictEqual(locs('droite', 'nord'), locs('gauche', 'nord'));
  // FBE à gauche (colonne A) : Q7 (mur 4, 5), U8 (haie 4) ; pas U9 (haies 0 et 1).
  const g = locs('haut', 'ouest');
  assert.ok(g.includes('Q7') && g.includes('U8') && !g.includes('U9'));
});
essai('S4.1e, NOTE : un chit de deux S? ou moins est retiré avec ses S?, un autre chit et un autre dr le remplacent', () => {
  // A6d dr 4 → 1 chit : A, dr 1 → A3, rayon dr 1 → 3 (trop près du FBE ou vide) ; puis Q, dr 4 → Q6.
  const R = R33('droite', '10/39'), J = J0(), file = S.desImposes(S.lireDesImposes('4 A 6 6 Q 4'), suiteGraine(3));
  S._essais.tirerSuspects({id: 2, suspects: {method: '4.1e', minimum: 0}}, file, J, R);
  const chit = J.lignes.filter(e => e.de === 'chit').map(e => [e.etape, e.resultat]);
  assert.deepStrictEqual(chit, [['Board 33 S? : chit 1', 'A'], ['Board 33 S? : chit à la place de A', 'Q']]);
  const poses = J.lignes.filter(e => /, rayon \d$/.test(e.etape));
  assert.deepStrictEqual(poses.map(e => !!e.relance), [true, false]);
  assert.match(poses[0].effet, /deux S\? ou moins : retirés/);
  // Un seul jet de rayon : il est gardé (convention).
  assert.strictEqual(J.lignes.filter(e => /: rayon \(/.test(e.etape)).length, 1);
  assert.deepStrictEqual(R.placementsS.map(P => P.hex), ['Q6']);
  assert.ok(R.S.length >= 3 && R.S.every(L => L.n === 1));
});
essai('S4.1e : 4.12 sur un board bâti (A9e par hex) et 4.13 sur un board « w »', () => {
  const b = R1("49", "c49");
  const x = chits41e(b, [['P5', 4]], desFixe(2));
  const a9e = x.J.lignes.filter(e => e.regle === '4.12' && e.de === 'dr');
  assert.ok(a9e.length > 5 && new Set(a9e.map(e => e.etape)).size === a9e.length);
  const w = chits41e(R1('32', 'w32'), [['P5', 4]], desFixe(2));   // dr pair : aucun S? dans les bois
  assert.ok(w.J.lignes.some(e => e.regle === '4.13') && !w.S.some(L => L.terrain === 'Woods'));
  assert.ok(chits41e(R1('32', 'w32'), [['P5', 4]], desFixe(1)).S.some(L => L.terrain === 'Woods'));
});
essai('S4.1e : au moins 15 S?, sinon tout refaire ; un par Location ; rejeu du journal identique', () => {
  let refait = 0;
  for(let k = 1; k <= 30; k++){
    const g = gen({posture: 'offense', missionImposee: 2}, '', suiteGraine(k)), R = g.resume, geo = S._essais._geo(R);
    assert.ok(R.totalS >= 15 && R.S.every(L => L.n === 1), `graine ${k}`);
    assert.ok(R.S.every(L => geo.distFBE(geo.globale(L.board, L.hex)) > 3));
    refait += g.journal.filter(e => e.etape === 'S? : total' && e.relance).length;
    for(const exp of [S.versTexte(g), S.versCSV(g)]){
      const j = S.lireJournal(exp), g2 = S.genererMission(j.params, S.desImposes(j.des, null));
      assert.deepStrictEqual(g2.resume.S, R.S);
      assert.deepStrictEqual(S.comparer(j.rangs, g2.journal), []);
    }
  }
  assert.ok(refait > 0, 'au moins un placement refait sur les 30');
});
essai('S? : Concealment Terrain = les terrains en rouge du chart B et Lumberyard ; terrain des boards lu dans VASL', () => {
  const {SASL_CONCEALMENT: C} = require('../donnees/sasl-tables.js');
  const B = require('../../js/donnees/terrain-chart-b.js');
  for(const n of [...Object.values(C.lignes), ...Object.values(C.vasl)]) assert.ok(B.find(x => x.nom === n && x.rouge), n);
  for(const [b, x] of Object.entries(TERR)){
    assert.deepStrictEqual(x.grille, {config: 'HalfHexWidthLeftHexFullHeight', largeur: 33, hauteurs: [10, 11]}, b);
    for(const k of Object.keys(x.cachettes)) assert.ok(Object.values(C.lignes).includes(k), `${b} ${k}`);
  }
  assert.ok(Object.values(TERR['40'].cachettes).some(h => h.split(' ').includes('N7')));
  assert.ok(TERR['51'].cachettes['Wooden Building'].split(' ').includes('W3'), 'Lumberyard (B23.211)');
  // Le Grain de la moitié d'un hex ; le verger compte en toute saison.
  for(const h of ['T6', 'U7']) assert.ok(TERR['33'].cachettes.Grain.split(' ').includes(h), h);
  assert.deepStrictEqual(C.saison, {Grain: 'G'});
});
essai('Étages fantômes : une maison d\'un hex sans escalier n\'a que son sol (fiche du 21/12/2026)', () => {
  const F = {10: 'Q7 R7 BB1 BB3', 11: 'I6 DD8', 14: 'P1 Y3', 15: 'D9 E6 M9', 24: 'S8 Z9', 33: 'R8', 41: 'S4 Z3', 42: 'B6 F3 H8 J5 X2 Y6 DD6', 43: 'P1',
    45: 'B7 B8 C9 EE8', 46: 'M4 S4 BB1 BB7 EE6', 51: 'B4 E10 K9 K10 CC10 DD7 FF7'};
  for(const [b, x] of Object.entries(TERR)){
    assert.deepStrictEqual((x.fantomes || '').split(' ').filter(Boolean).sort(), (F[b] || '').split(' ').filter(Boolean).sort(), b);
    for(const h of (F[b] || '').split(' ').filter(Boolean)) assert.ok(x.batiments.split(' ').includes(h), b + h);
  }
});
essai('S? 4.1e : un chit déjà tiré sur le board est refusé', () => {
  assert.throws(() => gen({posture: 'offense'}, B40_49 + EAU + ' 1 4 6 3 Q Q'), /Letter Chit Q : déjà tiré/);
});
essai('S? 4.1e : lettres A à GG (pion Letter Chit VASL), jeton illisible refusé', () => {
  assert.strictEqual(S.LETTRES.length, 33);
  assert.deepStrictEqual(S.lireDesImposes('Q 3 GG').map(x => x.type), ['chit', 'dr', 'chit']);
  assert.throws(() => S.lireDesImposes('HH'), /Letter Chit illisible/);
});

// ── Boards bâtis (exposant ¹ de A9) et Factory (13.26).
essai('4.12 : boards bâtis = les boards « c » et « v » de A9 (liste de la fiche, le 17 non compris)', () => {
  const nums = Object.entries(T.A9).filter(([c]) => !['exposants', 'renvois', 'source'].includes(c))
    .flatMap(([, v]) => Object.values(v).flatMap(x => Array.isArray(x) ? x.map(y => y[1]) : [x]));
  const batis = [...new Set(nums.map(x => ({numero: x, nom: S.nomBoardVASL(x)})).filter(S._essais._estBati).map(b => +b.nom))].sort((a, b) => a - b);
  assert.deepStrictEqual(batis, [1, 3, 8, 10, 12, 15, 20, 21, 22, 23, 24, 41, 42, 45, 46, 48, 49, 51]);
  // Board 8 tiré comme board de rivière, sans préfixe : « v ».
  assert.strictEqual(S._essais._typeDe({numero: '8', nom: '08'}), 'v');
  assert.strictEqual(S._essais._typeDe({numero: '7', nom: '07'}), null);
});
essai('13.26 : Factory, bâtiments de 7 hexes ou plus des boards « c », dr ≤ 3 ; aucun étage', () => {
  const F = (numero, x) => { const R = {boards: [{numero, nom: S.nomBoardVASL(numero)}]}, J = J0(); S._essais.tirerFactories(desFixe(x), J, R); return [R, J]; };
  const noms = n => F(n, 3)[0].factories.map(f => `${f.hexes[0]}…${f.hexes[f.hexes.length - 1]} ${f.hexes.length}`);
  assert.deepStrictEqual([noms('c1'), noms('c20'), noms('c45'), noms('c23'), noms('v23'), noms('c21')],
    [['W4…Y5 9'], ['B6…E7 11'], ['I4…L2 9', 'O4…R5 7'], ['X6…Z7 7'], [], []]);
  const [R, J] = F('c1', 4);
  assert.deepStrictEqual([R.factories, J.lignes.length], [[], 1]);
  // Une Factory ne reçoit qu'un S? au sol par hex (4.1a).
  const niveaux = x => {
    const Q = R1('45', 'c45'), JJ = J0();
    S._essais.tirerFactories(desFixe(x), JJ, Q);
    S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a'}}, desFixe(4), JJ, Q);   // A9e dr 4 : chaque niveau
    return Q.S.filter(L => ['O4', 'P4', 'Q5', 'R5'].includes(L.hex)).map(L => L.niveau);
  };
  assert.deepStrictEqual(niveaux(3), [0, 0, 0, 0]);
  assert.ok(niveaux(4).some(n => n > 0));
});

// ── Météo (E3), EC (B25.5), vent (B25.63-.64), Fog : tables de l'eASLRB.
const meteo = (date, des) => {
  const R = {aSaisir: []}, J = J0();
  S._essais.tirerMeteo({date}, S.desImposes(S.lireDesImposes(des), null), J, R);
  return {resume: R, journal: J.lignes};
};
const ligneJ = (g, etape) => g.journal.find(x => x.etape === etape);
essai('Ordre : paramètres, météo, EC, boards, eau et ponts, VPO, OB, S?, vent ; S12.3 ne reste plus à saisir', () => {
  const g = gen({posture: 'offense', missionImposee: 1}, '', suiteGraine(4)), et = etapes(g), i = re => et.findIndex(e => re.test(e));
  const ordre = [/^Boobytrap Level/, /^Météo/, /^EC$/, /^Board 1 colonne/, /^Pont |cours d'eau|rivière/, /nombre de VPO/, /^OB FRIENDLY/, /S\? \(4\.1a\)/, /^Force du vent/].map(i).filter(x => x >= 0);
  assert.ok(ordre.length >= 8);
  assert.deepStrictEqual(ordre, ordre.slice().sort((a, b) => a - b));
  assert.ok(!g.resume.aSaisir.some(x => /S12\.3/.test(x)));
});
essai('Météo : E3 (DR, colonne de la saison) puis EC (dr + drm du mois)', () => {
  const g = meteo('9/39', MET);
  assert.deepStrictEqual(g.resume.meteo, {meteo: 'Clear', brume: null, ec: 'Moderate', ecDrm: 0, ecActif: true});
  assert.strictEqual(ligneJ(g, 'Météo').table, 'E3 [9-11]');
  assert.strictEqual(ligneJ(g, 'EC').drm, 1);
});
essai('Météo : Fog/Mist → dr E3.3 (6 = Fog), EC Moist sans jet ; niveau et densité du Fog après le vent', () => {
  const g = meteo('9/39', '1+1 6');
  assert.deepStrictEqual(g.resume.meteo, {meteo: 'Fog/Mist', brume: 'Fog', ec: 'Moist', ecDrm: -1, ecActif: true});
  assert.ok(!['DR', 'dr'].includes(ligneJ(g, 'EC').de));
  // Vent dr 2 (No Wind) ; niveau dr 3 ; densité dr 1 → +1.
  const J = J0();
  S._essais.tirerVent(S.desImposes(S.lireDesImposes('2 3 1'), null), J, g.resume);
  assert.deepStrictEqual(J.lignes.map(e => e.etape), ['Force du vent', 'Fog : niveau', 'Fog : densité']);
  assert.deepStrictEqual([g.resume.meteo.fogNiveau, g.resume.meteo.fogDensite], ['Level 1 and lower', 1]);
  // Mist : ni niveau ni densité.
  const m = meteo('9/39', '1+1 2').resume;
  S._essais.tirerVent(S.desImposes(S.lireDesImposes('2'), null), J0(), m);
  assert.strictEqual(m.meteo.fogNiveau, undefined);
});
essai('Météo : Snow* hors mars et novembre → Overcast ; Gusty → rafales (E3.4)', () => {
  assert.strictEqual(meteo('9/39', '6+6 3').resume.meteo.meteo, 'Overcast');
  assert.match(ligneJ(meteo('9/39', '1+2 3'), 'Météo').effet, /rafales sur DR ≥ 10/);
});
essai('Météo Mud (E3.6) : EC Mud sans jet, règles actives', () => {
  const A = require('../../js/donnees/asl-tables.js');
  let vus = 0;
  for(let col = 0; col < A.E3.saisons.length; col++) for(let v = 2; v <= 12; v++) if(/Mud/.test(A.E3[v][col])){
    const mm = +A.E3.saisons[col].split('-')[0], a = Math.min(6, v - 1);
    const {meteo: M} = meteo(`${mm}/40`, `${a}+${v - a}`).resume;   // aucun dr de plus : la file est vide
    assert.deepStrictEqual([M.ec, M.ecDrm, M.ecActif], ['Mud', -3, true]);
    vus++;
  }
  assert.ok(vus > 0);
});
essai('Météo Snow (E3.7) : Snow Chart, drm du mois, EC sans jet ; Extreme Winter → un autre dr (E3.74)', () => {
  const A = require('../../js/donnees/asl-tables.js'), col = A.E3.saisons.findIndex(s => s.startsWith('12'));
  const v = [...Array(11).keys()].map(x => x + 2).find(x => A.E3[x][col] === 'Snow'), a = Math.min(6, v - 1), DR = `${a}+${v - a} `;
  const ec = des => { const M = meteo('1/40', DR + des).resume.meteo; return [M.neige, M.extreme, M.ec]; };
  assert.deepStrictEqual(ec('1'), ['Ground Snow', false, 'Wet']);              // 1 + 1 (déc.-fév.)
  assert.deepStrictEqual(ec('3'), ['Deep Snow', false, 'Snow']);
  assert.deepStrictEqual(ec('6 1'), ['Ground Snow', true, 'Snow']);            // 7 : Extreme Winter, puis 2
  // Mars : drm −1 ; dr 1 → 0 → Falling Snow → Moist.
  const cm = A.E3.saisons.findIndex(s => s.startsWith('3')), vm = [...Array(11).keys()].map(x => x + 2).find(x => /^Snow/.test(A.E3[x][cm]));
  const am = Math.min(6, vm - 1), M = meteo('3/40', `${am}+${vm - am} 1`).resume.meteo;
  assert.deepStrictEqual([M.neige, M.ec], ['Falling Snow', 'Moist']);
});
essai('EC : Mud sans météo Mud → règles non actives, seul le DRM EC (la météo l\'emporte)', () => {
  const g = meteo('10/39', '3+4 1');
  assert.deepStrictEqual([g.resume.meteo.meteo, g.resume.meteo.ec, g.resume.meteo.ecActif], ['Clear', 'Mud', false]);
  assert.match(ligneJ(g, 'EC').effet, /règles Mud non actives/);
});
essai('Vent : Mild Breeze → direction (B25.64) ; pion Wind Dir à la pose des pions de terrain', () => {
  const R = R1('04'), J = J0();
  S._essais.tirerVent(S.desImposes(S.lireDesImposes('4 3'), null), J, R);
  assert.deepStrictEqual(R.vent, {force: 'Mild Breeze', direction: 3});
  assert.deepStrictEqual(S.pionsTerrain(R).map(x => [x.gpid, x.images[0]]), [['285', 'Wind3']]);
  // Le seul board retourné : la direction 3 à l'écran est la 6.
  assert.strictEqual(S.pionsTerrain(Object.assign(R1('04', '4', 'gauche', 'sud'), {vent: R.vent}))[0].images[0], 'Wind6');
  S._essais.tirerVent(S.desImposes(S.lireDesImposes('2'), null), J, R);
  assert.deepStrictEqual([R.vent, S.pionsTerrain(R)], [{force: 'No Wind', direction: null}, []]);
});
essai('E3 : DR 2 en déc.-fév. = Clear & Gusty (texte de E3, pas le résumé de l\'annexe 7)', () => {
  const A = require('../../js/donnees/asl-tables.js');
  assert.strictEqual(A.E3[2][3], 'Clear & Gusty');
  assert.strictEqual(A.B25_5.drmMois[9], 1);
  assert.strictEqual(A.B25_5.drmMois[10], 0);
});

// ── Ajout indépendant de VASLweb.
essai('Ajout : VASLweb.html charge les fichiers de sasl/fichiers.js, dans l\'ordre, et pdftovasl.html aucun', () => {
  const fs = require('fs'), path = require('path');
  const lire = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const sasl = h => [...h.matchAll(/(?:src|href)="(sasl\/[^"?]+)/g)].map(m => m[1]);
  assert.deepStrictEqual(sasl(lire('VASLweb.html')), require('../fichiers.js'));
  assert.deepStrictEqual(sasl(lire('pdftovasl.html')), []);
  for(const f of require('../fichiers.js')) assert.ok(fs.existsSync(path.join(__dirname, '../..', f)), f);
});
essai('Ajout : le cœur de VASLweb (js/, css/) ne nomme pas SASL', () => {
  const fs = require('fs'), path = require('path');
  const racine = path.join(__dirname, '../..');
  for(const d of ['js', 'css']) for(const f of fs.readdirSync(path.join(racine, d)).filter(f => /\.(js|css)$/.test(f))){
    const t = fs.readFileSync(path.join(racine, d, f), 'utf8');
    assert.ok(!/\bsasl\b|basculerSasl|SASL_|saslMoteur|'sasl'/.test(t.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), `${d}/${f}`);
  }
});

// ── Les 21 missions (Missions p.1 à p.21).
const {SASL_MISSIONS: MIS} = require('../donnees/sasl-tables.js');
essai('Missions : les 21 sont transcrites, chaque table couvre tous les jets', () => {
  assert.deepStrictEqual(Object.keys(MIS).map(Number), Array.from({length: 21}, (_, i) => i + 1));
  for(const [m, mi] of Object.entries(MIS)){
    assert.strictEqual(mi.id, +m);
    const nom = x => x.toLowerCase().replace(/[^a-z ]/g, '');
    assert.strictEqual(nom(mi.name), nom(T.MISSIONS[m]), `nom ${m}`);
    assert.strictEqual(mi.source, `Missions p.${m}`);
    assert.ok(['Hold', 'Advance'].includes(mi.attitude), `attitude ${m}`);
    for(const [cle, t] of Object.entries(mi.tables)){
      const [a, b] = t.die === 'DR' ? [2, 12] : [1, 6];
      for(let v = a; v <= b; v++) assert.ok(S.ligne(t.rows, v), `Mission ${m} ${cle} : ${t.die} ${v}`);
    }
    for(const cle of ['enemySAN', 'friendlySAN', 'enemyAC', 'enemyRE', 'friendlyRE'])
      assert.ok(mi.tables[cle], `Mission ${m} : ${cle}`);
    const mb = mi.mapboards;
    const specs = mb.tablesParBoard || [mb.table];
    assert.strictEqual(specs.length === 1 && !mb.tablesParBoard ? 1 : specs.length, mb.tablesParBoard ? mb.initialCount : 1);
    for(const c of mb.configurations) assert.strictEqual(mb.plans[c].length, mb.initialCount, `plan ${m} ${c}`);
  }
});
essai('Missions : chacune se génère jusqu\'au bout (dés au hasard reproductibles, Offense)', () => {
  for(const m of Object.keys(MIS)){
    const g = gen({posture: 'offense', missionImposee: +m}, '', suiteGraine(7919 * +m));
    assert.strictEqual(g.resume.transcrite, true);
    assert.strictEqual(g.resume.boards.length, MIS[m].mapboards.initialCount, `Mission ${m}`);
    assert.ok(S.boardsPourBoardSwapper(g.resume).boards.length, `Mission ${m}`);
  }
});
essai('Missions : RE Numbers imprimée une fois → un dr par camp sur la même table', () => {
  // Mission 1 : SAN DR 2+2, 3+3 ; AC dr 2 ; RE dr 1 (ENEMY) puis dr 5 (FRIENDLY).
  const r = gen({posture: 'offense', missionImposee: 1}, '2+2 3+3 2 1 5').resume;
  assert.strictEqual(r.enemySAN, 6); assert.strictEqual(r.friendlySAN, 3); assert.strictEqual(r.enemyAC, 3);
  assert.strictEqual(r.enemyRE, '5/6'); assert.strictEqual(r.friendlyRE, '3/4');
  assert.strictEqual(r.boobytrap, null);  // pas de table : pas de piège
});
essai('Mission 6 : A8b à l\'ouest, colonne City à l\'est, moitié en jeu, Fortress', () => {
  // Paramètres (4 jets), puis A8b DR 3+3 → Village, A9 DR 2+2 → v12, dr 1 ;
  // City sans A8 : A9 DR 4+4 → c21, dr 2 ; moitié dr 5 → sud.
  const g = gen({posture: 'offense', missionImposee: 6}, '2+2 2+2 1 1 1' + MET + ' 3+3 2+2 1 4+4 2 5');
  const R = g.resume;
  assert.deepStrictEqual(R.boards.map(b => [b.colonne, b.nom]), [['Village', '12'], ['City', '21']]);
  assert.strictEqual(g.journal.find(e => e.etape === 'Board 1 colonne').table, 'A8b [≥6]');
  assert.strictEqual(g.journal.find(e => e.etape === 'Board 2 colonne').effet, 'colonne City de A9 imposée, sans A8');
  assert.strictEqual(R.moitie, 'sud');
  assert.deepStrictEqual(R.fortress, {board: '21', hexes: ['G7', 'Z6']});
  // VPO : la Fortress de la moitié sud, tout le bâtiment (14.32, rowhouses comprises).
  assert.strictEqual(R.VPO.length, 1);
  assert.ok(R.VPO[0].fortress && R.VPO[0].locations.some(L => L.hex === R.VPO[0].resultat));
  assert.ok(R.S.length && R.S.every(L => L.n <= 2));
});
essai('Mission 5 : DRM −1 à chaque DR de A9, trois boards en rangée', () => {
  const g = gen({posture: 'offense', missionImposee: 5}, '');
  const a9 = g.journal.filter(e => /^Board \d numéro$/.test(e.etape));
  assert.ok(a9.length >= 3 && a9.every(e => e.drm === -1 && e.final === e.bruts[0] + e.bruts[1] - 1));
  const bs = S.boardsPourBoardSwapper(g.resume);
  // Nord à gauche : l'ouest (FBE) en bas, le 1er board sur la rangée du bas.
  assert.deepStrictEqual(bs.boards.map(b => [b.col, b.row]), [[0, 2], [0, 1], [0, 0]]);
});
essai('Mission 7 : un board City, numéro vers l\'est sur dr ≤ 3', () => {
  const g = gen({posture: 'offense', missionImposee: 7}, '2+2 2+2 1 1 1 1' + MET + ' 4+4 2');
  assert.strictEqual(g.resume.boards[0].nom, '21');
  assert.strictEqual(g.resume.boards[0].alignement, 'est');
  assert.deepStrictEqual(S.boardsPourBoardSwapper(g.resume).boards.map(b => b.reversed), [true]);
});
essai('Mission 8 : sous-table de A8 tirée au dr (6 relancé), la même pour les deux boards', () => {
  const g = gen({posture: 'offense', missionImposee: 8}, '2+2 2+2 1 1 1' + MET + ' 6 3');
  const t = g.journal.filter(e => e.etape === 'Sous-table A8');
  assert.deepStrictEqual(t.map(e => [e.final, !!e.relance]), [[6, true], [3, false]]);
  assert.ok(g.journal.filter(e => /^Board \d colonne$/.test(e.etape)).every(e => /^A8c /.test(e.table)));
});
essai('Mission 9 : dr ≤ 2 → board ouest sur A8b', () => {
  const g = gen({posture: 'offense', missionImposee: 9}, '2+2 2+2 1 1 1' + MET + ' 2');
  assert.match(g.journal.find(e => e.etape === 'Board 1 colonne').table, /^A8b /);
  assert.match(g.journal.find(e => e.etape === 'Board 2 colonne').table, /^A8e /);
});
essai('Mission 13 : board de rivière au dr, pont de la MSR 2 (rangée et type), A8e −1 à l\'est', () => {
  // Paramètres (5 jets), dr 6 → board 40, alignement dr 1, puis board est.
  const g = gen({posture: 'offense', missionImposee: 13}, '2+2 2+2 1 1 1' + MET + ' 6 1');
  assert.strictEqual(g.resume.boards[0].nom, '40');
  const E = g.resume.eau.find(x => x.board === '40');
  assert.strictEqual(E.riviere.ponts.length, 1);
  assert.strictEqual(E.riviere.ponts[0].type, 'Two-lane stone');
  assert.ok(['I', 'Q'].includes(E.riviere.ponts[0].rangee));
  assert.ok(!g.journal.some(e => /^A9a/.test(e.table)));
  assert.strictEqual(g.journal.find(e => e.etape === 'Board 2 numéro').drm, -1);
});
essai('Missions 17 et 18 : rivière sans pont (13.6 NA)', () => {
  for(const m of [17, 18]){
    const g = gen({posture: 'offense', missionImposee: m}, '2+2 2+2 1 1 1' + MET + ' 3');
    assert.strictEqual(g.resume.boards[0].nom, '08');
    assert.deepStrictEqual(g.resume.eau.find(x => x.board === '08').riviere.ponts, []);
    assert.strictEqual(g.journal.find(e => e.etape === 'Board 08 ponts de rivière').resultat, 'aucun pont');
  }
});
essai('Mission 16 : un board « w » est relancé', () => {
  // Configuration dr 1 (A), A8d DR 7 → Rural, A9 DR 6 → w32 relancé, DR 2 → 37.
  const g = gen({posture: 'offense', missionImposee: 16}, '2+2 2+2 1 1 1' + MET + ' 1 3+4 3+3 1+1');
  const e = g.journal.find(x => x.relance && /exclu/.test(x.effet));
  assert.ok(e, 'relance « w »');
  assert.strictEqual(g.resume.boards[0].nom, '37');
});
essai('Mission 11 : sous-table de A8 choisie par board, gardée au journal et rejouée', () => {
  const p = {posture: 'offense', missionImposee: 11, choixA8: ['A8e', 'A8d', 'A8c']};
  const g = gen(p, '');
  const cols = g.journal.filter(e => /^Board \d colonne$/.test(e.etape)).map(e => e.table.split(' ')[0]);
  assert.deepStrictEqual(cols, ['A8e', 'A8d', 'A8c']);
  assert.strictEqual(g.journal.find(e => e.etape === 'Sous-table A8').effet, 'choix du joueur (A8c/A8d/A8e)');
  assert.ok(!g.resume.aSaisir.some(x => /au choix du joueur/.test(x)));
  const lu = S.lireJournal(S.versTexte(g));
  assert.deepStrictEqual(lu.params.choixA8, ['A8e', 'A8d', 'A8c']);
  // Sans choix : A8c partout, signalé.
  const d = gen({posture: 'offense', missionImposee: 11}, '');
  assert.ok(d.journal.filter(e => /^Board \d colonne$/.test(e.etape)).every(e => /^A8c /.test(e.table)));
  assert.ok(d.resume.aSaisir.some(x => /A8c prise par défaut/.test(x)));
  assert.throws(() => gen({posture: 'offense', missionImposee: 11, choixA8: ['A8a', 'A8c', 'A8c']}, ''), /hors du choix/);
});
essai('Missions sans placement automatisé : texte de la mission dans « à saisir »', () => {
  const g = gen({posture: 'offense', missionImposee: 19}, '');
  assert.ok(g.resume.aSaisir.some(x => /^S\? : placement non automatisé \(reserve\) — Réserve hors carte/.test(x)));
});
// ── S14 (VPO) et S4.1a-d sur un résumé fait à la main (R1).
essai('A10a : 44 boards, six résultats chacun, hexes du board', () => {
  const B = T.A10a.boards;
  assert.strictEqual(Object.keys(B).length, 44);
  assert.strictEqual(B['2'].split(' ')[3], 'V8-W7');
  assert.strictEqual(B['7'].split(' ')[3], 'P2/V9');
  assert.strictEqual(B['51'], 'B2 H4 P6 T2 Z8 EE2');
  for(const [b, v] of Object.entries(B)){
    const g = TERR[b.padStart(2, '0')].grille, hexes = v.split(' ');
    assert.strictEqual(hexes.length, 6, b);
    for(const h of hexes.flatMap(x => x.split(/[-\/]/))){
      const m = /^([A-Z]+)(\d+)$/.exec(h), c = m[1].length === 1 ? m[1].charCodeAt(0) - 65 : 26 + m[1].charCodeAt(0) - 65;
      const max = g.hauteurs[c % 2] - (c % 2 === 0 ? 0 : 1);
      assert.ok(c < g.largeur && +m[2] >= (c % 2 === 0 ? 1 : 0) && +m[2] <= max, `${b}${h}`);
    }
  }
});
essai('Terrain : bâtiments à étages, bois reliés, niveaux', () => {
  assert.ok(TERR['21'].batiments.split(' ').includes('B2:3'));       // Wooden Building, 2 Level : sol + 2
  assert.ok(TERR['04'].liensBois.split(' ').includes('G1-H0'));
  assert.ok(TERR['02'].niveaux.split(' ').includes('O5:3'));
  assert.ok(TERR['51'].lumberyards.split(' ').includes('W3'));
});
essai('S4.11 : exemple du board 4 (FBE de A1 à GG1)', () => {
  const R = R1('04'), J = J0();
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a+4.1b'}}, desFixe(2), J, R);
  assert.strictEqual(S._essais._geo(R).lay.fbe, 'haut');
  const bat = R.S.filter(L => L.terrain === 'bâtiment').map(L => L.hex);
  for(const h of ['P1', 'S2', 'X1']) assert.ok(!bat.includes(h), h);
  assert.ok(bat.includes('T3'));
  assert.ok(R.S.every(L => L.n === 1));
});
essai('S4.1a : chaque Location de bâtiment, étages compris', () => {
  const R = R1('04'), J = J0();
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a+4.1b'}}, desFixe(2), J, R);
  // O6 : Wooden Building, 1 Level → sol et niveau 1.
  assert.deepStrictEqual(R.S.filter(L => L.hex === 'O6').map(L => L.niveau), [0, 1]);
  assert.ok(R.aSaisir.some(x => /^S\? en étage .*04O6 \(niveau 1\)/.test(x)));
});
essai('S4.1b : parité du dr, groupes d\'au moins trois bois reliés', () => {
  const R = R1('04'), J = J0();
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a+4.1b'}}, desFixe(2), J, R);
  const bois = R.S.filter(L => !['bâtiment', 'décombres', 'lumberyard'].includes(L.terrain)).map(L => L.hex);
  assert.ok(bois.length && bois.every(h => +/\d+$/.exec(h)[0] % 2 === 0));   // dr 2 : pair (0 compris)
  assert.ok(bois.includes('H4') === false);   // H4 n'est pas du bois sur le board 4
  assert.ok(!bois.includes('A4'));   // bois isolé
  assert.ok(bois.includes('H6') || bois.includes('I6'));   // groupe H5-H6-I5-I6
  const J2 = J0(), R2 = R1('04');
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a+4.1b'}}, desFixe(1), J2, R2);
  assert.ok(R2.S.filter(L => L.terrain === 'Woods').every(L => +/\d+$/.exec(L.hex)[0] % 2 === 1));
});
essai('S14.33 : exemple du board 2 (O5 → N5, O5, P5) ; VPO jumeau (14.31)', () => {
  const R = R1('02'), J = J0();
  // A6e dr 1 → 2 VPO ; A10a dr 2 → O5 ; dr 4 → V8-W7.
  S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(1, 2, 4), J, R);
  assert.deepStrictEqual(R.VPO.map(V => [V.resultat, V.locations.map(L => L.hex).join(' ')]),
    [['O5', 'N5 O5 P5'], ['V8-W7', 'V8 W7']]);
});
essai('S14.2, 14.11 : VPO relancé s\'il est déjà tiré ou trop près du FBE', () => {
  const R = R1('04'), J = J0();
  // A6c dr 1 → 3 VPO ; A10a dr 3 → P1 (à 1 hex du FBE) ; dr 5 → X1 (idem) ;
  // dr 4 → S2-T3 (S2 trop près) ; dr 2 → O6 ; dr 2 → O6 (déjà tiré) ; dr 6 → X8-Y9 ; dr 1 → I5.
  S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6c'}}, desSuite(1, 3, 5, 4, 2, 2, 6, 1), J, R);
  assert.deepStrictEqual(R.VPO.map(V => V.resultat), ['O6', 'X8-Y9', 'I5']);
  const rel = J.lignes.filter(e => e.relance).map(e => e.effet);
  assert.strictEqual(rel.length, 4);
  assert.match(rel[0], /04P1 à 3 hexes ou moins du FBE \(14\.11\)/);
  assert.match(rel[3], /déjà tiré \(14\.2\)/);
  // O6 : bâtiment de deux hexes (O6-P6), sol et niveau 1 (14.32).
  assert.deepStrictEqual(R.VPO[0].locations.map(L => L.hex + L.niveau), ['O60', 'O61', 'P60', 'P61']);
});
essai('S14.13 : exemple du board 7 (P2/V9 → P2, le plus près de l\'EBE)', () => {
  // Numéro vers le nord, nord de la mission à gauche : FBE en bas, EBE en haut.
  const R = R1('07', '7', 'gauche', 'nord'), J = J0();
  S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(6, 4), J, R);
  assert.deepStrictEqual(R.VPO.map(V => V.locations.map(L => L.hex).join(' ')), ['P2']);
  assert.match(J.lignes.find(e => e.resultat === 'P2/V9').effet, /^14\.13 : P2, le plus près de l'EBE/);
});
essai('S4.1c-d : S? sur les VPO et le Concealment Terrain à 1 ou 2 hexes', () => {
  const run = m => {
    const R = R1('04'), J = J0();
    S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(6, 2), J, R);   // 1 VPO : O6
    S._essais.tirerSuspects({id: 0, suspects: {method: m}}, desFixe(1), J, R);
    return R;
  };
  const c = run('4.1c'), d = run('4.1a+4.1d');
  assert.ok(['O6', 'P6'].every(h => c.S.some(L => L.hex === h && L.vpo)));
  const L = geo => R => R.S.filter(x => !x.vpo).map(x => x.hex);
  const g = S._essais._geo(c), o6 = g.globale('04', 'O6'), p6 = g.globale('04', 'P6');
  const dist = h => Math.min(g.portee(g.globale('04', h), o6), g.portee(g.globale('04', h), p6));
  assert.ok(L()(c).length && L()(c).every(h => dist(h) === 1));
  assert.ok(L()(d).some(h => dist(h) === 2));
  // 4.1a+4.1d : un bâtiment du VPO reçoit deux S? (au plus deux par Location).
  assert.ok(d.S.find(x => x.hex === 'O6' && x.niveau === 0).n === 2);
});
essai('S4.1 : au plus un S? par Location hors VPO (Mission 20)', () => {
  const R = R1('04'), J = J0();
  S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(6, 2), J, R);
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a+4.1b+4.1c', maxHorsVPO: 1}}, desFixe(1), J, R);
  assert.ok(R.S.every(L => L.vpo ? L.n <= 2 : L.n === 1));
  assert.ok(R.S.some(L => L.vpo && L.n === 2));
});
essai('S4.12 : board bâti, A9e par hex (drm −1 sur un board « v »), VPO relancé', () => {
  const R = R1('21', 'v21'), J = J0();
  // dr 3 → Final 2 (drm −1) → 1st Level : un S? au niveau 1 seulement.
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a'}}, desFixe(3), J, R);
  assert.match(J.lignes.find(e => /bâti \?/.test(e.etape)).effet, /^table A9e .*board « v »/);
  const a9e = J.lignes.filter(e => e.regle === '4.12' && e.de === 'dr');
  assert.ok(a9e.length > 19 && a9e.every(e => e.drm === -1 && e.final === 2));
  assert.ok(R.S.length && R.S.every(L => L.niveau === 1));
  // dr 4 → Final 3 : aucune Location ; pour un VPO, relance jusqu'à un S?.
  const Rv = R1('21', 'v21'), Jv = J0();
  S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(6, 2), Jv, Rv);   // G7
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1c'}}, desSuite(4, 4, 6), Jv, Rv);
  assert.ok(Jv.lignes.some(e => e.relance && /relance \(VPO\)/.test(e.effet)));
  assert.ok(Rv.S.some(L => L.vpo));
});
essai('S4.13 : board « w », S? dans les bois sur un dr impair seulement', () => {
  const R = R1('32', 'w32'), J = J0();
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a+4.1b'}}, desSuite(1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2), J, R);
  const t13 = J.lignes.filter(e => e.regle === '4.13');
  assert.ok(t13.length && t13.every(e => (e.final % 2 === 1) === (e.effet === 'S? posé')));
  for(const e of t13.filter(e => e.effet === 'pas de S?')) assert.ok(!R.S.some(L => `Board 32 S? : ${L.hex} (bois)` === e.etape));
});
essai('Mission 16 : pas de FBE, ni 4.11 ni 14.11', () => {
  const R = R1('04'), J = J0();
  R.mapboards.pasDeFBE = true;
  S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(6, 3), J, R);   // P1, à 1 hex du bord
  assert.deepStrictEqual(R.VPO.map(V => V.resultat), ['P1']);
  S._essais.tirerSuspects({id: 0, suspects: {method: '4.1a+4.1d'}}, desFixe(1), J, R);
  assert.ok(['P1', 'S2', 'X1'].every(h => R.S.some(L => L.hex === h)));
});
essai('Terrain : rivière (sans les étangs) et LOS sur la rivière des boards 7, 8 et 40', () => {
  for(const b of ['07', '08', '40']) assert.ok(TERR[b].riviere.split(' ').length > 60 && TERR[b].vueRiviere.length, b);
  const r40 = TERR['40'].riviere.split(' ');
  assert.ok(!r40.includes('G10') && !r40.includes('W10') && r40.includes('A4'));
  assert.ok(!('riviere' in TERR['04']));
});
// Missions 17 et 18 : board de rivière à l'ouest, nord de la mission à
// gauche de l'écran (FBE en bas, EBE en haut), board 1 non retourné.
const Rriv = (autres, mis) => ({boards: [{rang: 1, nom: '07', numero: '7', colonne: 'rivière', alignement: 'nord'},
  ...autres.map((nom, i) => ({rang: i + 2, nom, numero: String(+nom), colonne: 'Rural', alignement: 'nord'}))],
  configuration: 'A', date: '9/39', aSaisir: [], VPO: [], mapboards: S_MIS[mis].mapboards});
const S_MIS = require('../donnees/sasl-tables.js').SASL_MISSIONS;
essai('Mission 18 : board de rivière, rive EBE, au plus 15 S? par priorité', () => {
  const R = Rriv(['04', '19'], 18), J = J0();
  S._essais.tirerSuspects(S_MIS[18], suiteGraine(2), J, R);
  const rive = J.lignes.find(e => /rive EBE/.test(e.etape));
  assert.match(rive.effet, /^reliés au bord haut du board/);
  const eau = TERR['07'].riviere.split(' ');
  assert.strictEqual(R.totalS, 15);
  assert.ok(R.S.every(L => L.board === '07' && L.n === 1 && !eau.includes(L.hex)));
  // Rien à l'ouest de la rivière : la rive EBE est autour des rangées 0-2.
  assert.ok(R.S.every(L => +/\d+$/.exec(L.hex)[0] <= 3));
  // Priorité : toute Location gardée vaut au moins chaque Location écartée.
  const pr = J.lignes.find(e => /priorité/.test(e.etape));
  assert.match(pr.resultat, /^15 S\? gardés sur \d+$/);
  const crit = [...pr.effet.split(' — ')[0].matchAll(/\[(LOS|sans LOS), TEM \+(\d), (\d+) hex\]/g)].map(m => [m[1] === 'LOS' ? 1 : 0, +m[2], -m[3]]);
  for(let i = 1; i < crit.length; i++) assert.ok(String(crit[i - 1]) === String(crit[i]) || crit[i - 1] >= crit[i] || crit[i - 1][0] > crit[i][0]
    || crit[i - 1][0] === crit[i][0] && (crit[i - 1][1] > crit[i][1] || crit[i - 1][1] === crit[i][1] && crit[i - 1][2] >= crit[i][2]), String(crit));
  assert.ok(R.aSaisir.some(x => /^S\? \(Mission 18\) : réserve hors carte \(MSR 2\)/.test(x)));
});
essai('Mission 17 : board de rivière, puis 4.1d au rayon {A6a} sur le board sans rivière', () => {
  const R = Rriv(['04'], 17), J = J0();
  // A6a dr 6 → 2 VPO par board ; board 7 : dr 6 DD3/Z8, dr 5 R1/V9 ; board 4 : dr 2 O6, puis d'autres.
  S._essais.tirerVPO(S_MIS[17], desSuite(6, 6, 5, 6, 2, 4), J, R);
  assert.deepStrictEqual(R.VPO.slice(0, 2).map(V => V.board + V.locations.map(L => L.hex)[0]), ['07DD3', '07R1']);
  assert.ok(R.VPO.some(V => V.board === '04' && V.resultat === 'O6'));
  // dr 1 : A6a → rayon 4.
  S._essais.tirerSuspects(S_MIS[17], desFixe(1), J, R);
  assert.match(J.lignes.find(e => e.etape === 'S? : rayon de 4.1d').resultat, /^rayon 4$/);
  const sur07 = R.S.filter(L => L.board === '07'), sur04 = R.S.filter(L => L.board === '04');
  assert.ok(sur07.length <= 15 && sur07.length > 0);
  assert.ok(sur04.some(L => L.vpo && L.hex === 'O6'));
  const g = S._essais._geo(R), o6 = g.globale('04', 'O6');
  assert.ok(sur04.some(L => !L.vpo && g.portee(g.globale('04', L.hex), o6) >= 3));
  assert.ok(!R.aSaisir.some(x => /non automatisé/.test(x)));
});

// ── Road Network (13.231), Missions 5 et 15.
const {SASL_MISSIONS: MIS5} = require('../donnees/sasl-tables.js');
const resumeBoards = (m, bs) => ({mapboards: MIS5[m].mapboards, configuration: 'A',
  boards: bs.map(([nom, al]) => ({nom, numero: nom, alignement: al, alignementTexte: al}))});
const journalEssai = () => ({lignes: [], ajouter(e){ this.lignes.push(e); return e; }});
essai('Terrain : routes de bd04 (côtés traversés, sorties, pas de faux carrefour le long d\'un côté)', () => {
  const {SASL_TERRAIN: TR} = require('../donnees/sasl-terrain.js');
  const t = TR['04'], routes = t.routes.split(' ');
  assert.deepStrictEqual(t.routeBord, {haut: 'I1 Q1 Y1', bas: 'I10 Q10 Y10', gauche: 'A5 A6', droite: 'GG5 GG6'});
  for(const l of ['R2-S3', 'Q2-R2', 'X3-Y3', 'Y2-Y3', 'Y3-Z2', 'A6-B5', 'FF5-GG5']) assert.ok(routes.includes(l), l);
  assert.ok(!routes.includes('A5-A6') && !routes.includes('GG5-GG6'));
  // Y3 : T de routes ; FF5 : deux routes qui se rejoignent avant le bord.
  assert.deepStrictEqual(t.carrefours.split(' '), ['Y3', 'FF5']);
  // bd39 : la route de I1 s'arrête au bord, aucune route ne va du haut au bas.
  assert.ok(!TR['39'].routes.split(' ').some(l => l.split('-').includes('I1')));
});
essai('13.231 : Road Network d\'un board (bd04), branches de même longueur, sens du board', () => {
  const r = S._essais._reseauRoutier(resumeBoards(5, [['04', 'nord']]));
  assert.ok(r.ok);
  // Le plus court : Q1…Q10 ? non, la route de Q s'arrête ; Y10 → Y1 par la boucle de FF5.
  const hexes = r.noeuds.map(n => n.locs[0].hex);
  assert.ok(hexes.includes('FF5') && hexes.includes('Y1') && hexes.includes('Y10'));
  assert.strictEqual(r.longueur, Math.max(...r.noeuds.map(n => n.d1)) + 1);
  // Board retourné : le même Road Network.
  assert.strictEqual(S._essais._reseauRoutier(resumeBoards(5, [['04', 'sud']])).longueur, r.longueur);
  // bd39 : aucun, dans les deux sens.
  for(const al of ['nord', 'sud']) assert.strictEqual(S._essais._reseauRoutier(resumeBoards(5, [['39', al]])).ok, false);
});
essai('13.2311 : bd40, pont de rivière d\'office dans une rangée de A9a (Q2-Q3, ou I2-I3 seul)', () => {
  const r = S._essais._reseauRoutier(resumeBoards(5, [['40', 'nord']]));
  assert.deepStrictEqual(r.ponts, [{board: '40', hexes: ['Q2', 'Q3'], riviere: true, col: 'Q'}]);
  const rI = S._essais._reseauRoutier(resumeBoards(5, [['40', 'nord']]), {'40': ['I']});
  assert.deepStrictEqual(rI.ponts.map(p => p.hexes.join(' ')), ['I2 I3']);
  assert.ok(rI.longueur > r.longueur);
});
essai('13.2311 : tirerEau, pont d\'un hex du Road Network intact sans A9c, pont de rivière sans A9a', () => {
  const R = resumeBoards(5, [['40', 'nord']]);
  Object.assign(R, {aSaisir: [], vpo: null, reseau: {colonnes: {'40': ['Q']},
    ponts: [{board: '40', hexes: ['C6'], riviere: false}, {board: '40', hexes: ['Q2', 'Q3'], riviere: true, col: 'Q'}]}});
  const J = journalEssai();
  // Cours d'eau, rivière, courant : dr 4 ; A9d dr 1 → Two-lane stone ; A9b dr 2 (2 hexes, sans drm) → Two-lane wooden.
  S._essais.tirerEau(S.desImposes(S.lireDesImposes('4 4 4 1 2'), null), J, R, require('../donnees/sasl-terrain.js').SASL_TERRAIN);
  assert.deepStrictEqual(R.eau[0].ponts, [{hex: 'C6', sur: 'Shallow Stream', intact: true, reseau: true, type: 'Two-lane stone'}]);
  assert.deepStrictEqual(R.eau[0].riviere.ponts.map(p => [p.rangee, p.type, p.hexes]), [['Q', 'Two-lane wooden', 'Q2-Q3']]);
  assert.ok(J.lignes.some(e => e.regle === '13.2311' && /sans A9a/.test(e.effet)));
  assert.ok(!J.lignes.some(e => /A9a|A9c/.test(e.table)));
});
essai('13.231 : Mission 5, board sans Road Network écarté, alignement inversé', () => {
  // Board 1 : A8e DR 10 → Hills, A9 DR 10 − 1 → w39, dr 1 (nord) : aucun
  // Road Network, ni en sens inverse → écarté ; A8e DR 6 → Farmland, A9
  // DR 5 − 1 → 43, dr 1. Board 2 (dés au hasard, graine 11) : v24, dr 6 → inversé.
  const g = gen({posture: 'offense', missionImposee: 5}, '2+2 3+3 2 1 5' + MET + ' 5+5 5+5 1 3+3 2+3 1', suiteGraine(11));
  const rn = g.journal.filter(e => /Road Network$/.test(e.etape));
  assert.match(rn[0].effet, /board 39 écarté/);
  assert.strictEqual(rn[0].relance, true);
  assert.match(rn[2].effet, /alignement inversé, numéro vers le nord/);
  const R = g.resume;
  assert.deepStrictEqual(R.boards.slice(0, 2).map(b => [b.nom, b.alignement]), [['43', 'nord'], ['24', 'nord']]);
  assert.match(R.boards[1].alignementTexte, /inversé, 13\.231/);
  assert.ok(R.reseau.longueur > 30 && R.reseau.tours === Math.ceil(R.reseau.longueur / 5));
  assert.ok(g.journal.some(e => e.etape === 'Road Network' && /÷ 5/.test(e.effet)));
});
essai('Mission 5 : S? autour des Intersections du Road Network (A6f), un par Location', () => {
  for(const graine of [1, 2, 3, 4, 5]){
    const g = gen({posture: 'offense', missionImposee: 5}, '', suiteGraine(graine));
    const R = g.resume, geo = S._essais._geo(R);
    assert.ok(!R.aSaisir.some(x => /non automatisé/.test(x)));
    assert.ok(R.S.every(L => L.n === 1));
    const rayons = g.journal.filter(e => /^Intersection .* : rayon$/.test(e.etape));
    assert.strictEqual(rayons.length, R.reseau.carrefours.length);
    // Chaque S? : un bâtiment ou un bois à portée d'une Intersection, ou l'Intersection elle-même.
    const X = rayons.map(e => { const [, b, h] = /^Intersection (\d+)([A-Z]+\d+)/.exec(e.etape); return {p: geo.globale(b, h), r: +/\d+/.exec(e.resultat)[0]}; });
    for(const L of R.S){
      const p = geo.globale(L.board, L.hex);
      assert.ok(X.some(x => geo.portee(x.p, p) <= x.r) || R.reseau.carrefours.includes(L.board + L.hex), `${graine} ${L.board}${L.hex}`);
      assert.ok(geo.distFBE(p) > 3);
    }
  }
});
essai('Mission 15 : pont du Road Network près de l\'EBE, S? noirs et gris', () => {
  for(const graine of [1, 2, 3, 4, 5]){
    const g = gen({posture: 'offense', missionImposee: 15}, '', suiteGraine(graine));
    const R = g.resume, geo = S._essais._geo(R), est = R.boards.slice(1).map(b => b.nom);
    assert.ok(R.reseau.ponts.some(p => est.includes(p.board)), `graine ${graine}`);
    // Ponts d'un hex du Road Network : intacts sans A9c.
    for(const E of R.eau) for(const P of E.ponts.filter(x => x.reseau)) assert.strictEqual(P.intact, true);
    const gris = R.S.filter(L => L.gris);
    assert.ok(gris.length > 0);
    const rang = new Map(R.reseau.hexes.map((h, i) => [h, i]));
    for(const L of gris){
      assert.ok(rang.has(L.board + L.hex));
      const p = geo.globale(L.board, L.hex);
      assert.ok(geo.distFBE(p) >= 6 && geo.distEBE(p) >= 6);
    }
    // Les S? de route noirs sont sur le Road Network, à l'ouest d'un pont.
    for(const L of R.S.filter(x => !x.gris && x.terrain === 'route')) assert.ok(rang.has(L.board + L.hex));
    assert.ok(R.S.filter(x => !x.gris).every(L => L.n <= 2));
    assert.ok(g.journal.some(e => /Letter Chits/.test(e.etape)));
    assert.ok(R.aSaisir.some(x => /S\? gris/.test(x)));
    assert.ok(!R.aSaisir.some(x => /non automatisé/.test(x)));
  }
});
essai('Mission 15 : sans pont du Road Network près de l\'EBE, relance du board le plus à l\'est', () => {
  const g = gen({posture: 'offense', missionImposee: 15}, '', suiteGraine(1));
  const p = g.journal.filter(e => e.etape === 'Pont du Road Network');
  assert.ok(p.length > 1 && p[0].relance);
  assert.match(p[0].effet, /le board 3 est retiré/);
  assert.match(p[1].effet, /le board 2 est retiré|sur un des deux boards/);
  assert.ok(!p[p.length - 1].relance);
});
// ── Missions 9 à 13 : réserve hors carte de S? (4.2).
essai('Missions 9-13 : taille de la réserve (US# de la compagnie S18.5 ou de l\'achat × facteur), US# saisi à la main', () => {
  const attendu = {9: 55, 10: 82, 11: 28, 12: 55, 13: 55};  // US# 55 ; 10 : × 1,5 FRD ; 11 : × ½ FRU
  for(const [m, t] of Object.entries(attendu)){
    const g = gen({posture: 'offense', missionImposee: +m, ob: {mode: 'compagnie'}}, '', suiteGraine(+m));
    assert.strictEqual(g.resume.reserveS.total, t, `Mission ${m}`);
    assert.strictEqual(g.resume.reserveS.restant, t);
    assert.ok(!g.resume.aSaisir.some(x => /non automatisé/.test(x)), `Mission ${m}`);
  }
  const a = gen({posture: 'offense', missionImposee: 10, ob: {mode: 'achat', achat: [{unite: '4-6-7', n: 10}]}}, '', suiteGraine(3));
  // 10 × 4-6-7 : 10 ÷ 4 = 2 leaders + un 7-0 ; US# 30 + 3 = 33 ; × 1,5 FRD = 49.
  assert.deepStrictEqual([a.resume.ob.us, a.resume.reserveS.total], [33, 49]);
  assert.ok(!a.resume.aSaisir.some(x => /réserve hors carte = US# total/.test(x)));
  S.saisirUSReserve(a, 25);
  assert.deepStrictEqual([a.resume.reserveS.total, a.resume.reserveS.restant], [37, 37]);  // 25 × 1,5 FRD
  assert.ok(!a.resume.aSaisir.some(x => /réserve hors carte = US# total/.test(x)));
  assert.throws(() => S.saisirUSReserve(a, 0), /US# invalide/);
});
essai('Mission 9 : entrée par l\'EBE (4.21), DR + 3 au tour 1, Letter Chits remis dans la tasse', () => {
  const g = gen({posture: 'offense', missionImposee: 9, ob: {mode: 'compagnie'}}, '', suiteGraine(1));
  const R = g.resume, est = R.boards[R.boards.length - 1], geo = S._essais._geo(R), ebe = geo.ebe;
  const n0 = g.journal.length;
  // Tour 1 : DR 1+2 + 3 = 6 S? ; chits G, G, A, GG, Q, B.
  const r = S.entreeS(g, 1, S.desImposes(S.lireDesImposes('1+2 G G A GG Q B'), null));
  assert.strictEqual(r.n, 6);
  assert.strictEqual(R.reserveS.restant, 49);
  assert.ok(r.entrees.every(e => e.board === est.nom && e.ecran === ebe));
  // Le côté local du board tourné vers l'EBE : rangée 1 (0 pour une colonne impaire) ou 10.
  const cote = ['haut', 'bas'].find(c => geo.ecranLocal(est.nom, c) === ebe);
  assert.deepStrictEqual(r.entrees.map(e => e.hex), cote === 'haut' ? ['G1', 'G1', 'A1', 'GG1', 'Q1', 'B0'] : ['G10', 'G10', 'A10', 'GG10', 'Q10', 'B10']);
  const l = g.journal[n0];
  assert.deepStrictEqual([l.n, l.etape, l.drm, l.final, l.resultat], [n0 + 1, 'Tour 1 : S? de la réserve', 3, 6, '6 S?']);
  // Tour 2 : DR sans drm ; au plus ce qui reste.
  R.reserveS.restant = 2;
  assert.strictEqual(S.entreeS(g, 2, S.desImposes(S.lireDesImposes('6+6 C D'), null)).n, 2);
  assert.strictEqual(S.entreeS(g, 3, S.desImposes([], null)).n, 0);
  assert.strictEqual(g.journal[g.journal.length - 1].resultat, 'réserve vide');
});
essai('Mission 13 : Letter Chits des rangées à 6 rangées ou moins du pont', () => {
  for(const graine of [1, 2, 3]){
    const g = gen({posture: 'offense', missionImposee: 13, ob: {mode: 'compagnie'}}, '', suiteGraine(graine));
    const R = g.resume, rv = R.reserveS, P = R.eau[0].riviere.ponts[0], geo = S._essais._geo(R);
    assert.strictEqual(rv.lettres.length, 13);
    const c = geo.globale(R.boards[0].nom, P.rangee + '1')[0];
    for(const x of rv.lettres) assert.ok(Math.abs(geo.globale(R.boards[1].nom, x + '1')[0] - c) <= 6);
    assert.throws(() => S.entreeS(g, 1, S.desImposes(S.lireDesImposes('1+1 ' + (rv.lettres.includes('A') ? 'GG' : 'A')), null)), /hors de la tasse/);
  }
});
essai('Mission 12 : bord au hasard par tour (MSR 6), 4.22 sur la largeur des boards, FBE fixé au 3e bord', () => {
  const g = gen({posture: 'offense', missionImposee: 12, ob: {mode: 'compagnie'}}, '', suiteGraine(5));
  const R = g.resume, geo = S._essais._geo(R);
  // Tour 1 : DR 1+1 + 4 = 6 S? ; dr 5 relancé, dr 1 → nord ; 4.22 : six DR.
  const r = S.entreeS(g, 1, S.desImposes(S.lireDesImposes('1+1 5 1 1+1 2+6 3+3 4+1 5+2 6+6'), null));
  assert.strictEqual(r.n, 6);
  assert.ok(r.entrees.every(e => e.bord === 'nord' && e.ecran === S.ecranDe('nord', geo.nordEcran)));
  // Dé coloré 1-2 : board 1 ; 3-4 : board 2 ; 5-6 : board 3. Dé blanc + 2 : numéro, en colonne A ou GG.
  assert.deepStrictEqual(r.entrees.map(e => e.board), [0, 0, 1, 1, 2, 2].map(i => R.boards[i].nom));
  assert.deepStrictEqual(r.entrees.map(e => /\d+$/.exec(e.hex)[0]), ['3', '8', '5', '3', '4', '8']);
  assert.ok(r.entrees.every(e => /^(A|GG)\d/.test(e.hex)));
  assert.ok(g.journal.some(e => e.etape === 'Tour 1 : bord d\'entrée' && e.relance));
  // Tours 2 et 3 : est puis sud → le FBE est l'ouest, exclu ensuite.
  S.entreeS(g, 2, S.desImposes(S.lireDesImposes('1+1 2 A B C D E F'), null));
  S.entreeS(g, 3, S.desImposes(S.lireDesImposes('1+1 3' + ' 1+1'.repeat(3) + ' 1+2'.repeat(3)), null));
  assert.strictEqual(R.reserveS.fbe, 'ouest');
  assert.ok(R.aSaisir.some(x => /FBE fixé au bord ouest/.test(x)));
  S.entreeS(g, 4, S.desImposes(S.lireDesImposes('1+1 4 2 A B C D E F'), null));
  const l = g.journal.filter(e => e.etape === 'Tour 4 : bord d\'entrée');
  assert.deepStrictEqual(l.map(e => [e.resultat, !!e.relance]), [['ouest', true], ['est', false]]);
});
essai('Réserve de S? : journal exporté, relu et rejoué (US# saisi, entrées des tours 1 et 2)', () => {
  const g = gen({posture: 'offense', missionImposee: 11, ob: {mode: 'achat', achat: [{unite: '4-6-7', n: 10}]}}, '', suiteGraine(8));
  S.saisirUSReserve(g, 21);
  S.entreeS(g, 1, suiteGraine(99));
  S.entreeS(g, 2, suiteGraine(98));
  const j = S.lireJournal(S.versTexte(g));
  assert.deepStrictEqual(S.actionsEnJeu(j.rangs), [{us: 21}, {tour: 1}, {tour: 2}]);
  const h = S.genererMission(j.params, S.desImposes(j.des, null));
  const pris = h.journal.filter(e => ['DR', 'dr', 'chit'].includes(e.de)).length;
  const reste = S.desImposes(j.des.slice(pris), null);
  for(const x of S.actionsEnJeu(j.rangs)) x.us ? S.saisirUSReserve(h, x.us) : S.entreeS(h, x.tour, reste);
  assert.deepStrictEqual(S.comparer(j.rangs, h.journal), []);
  assert.deepStrictEqual(h.resume.reserveS.entrees, g.resume.reserveS.entrees);
});
essai('Missions 4.1a-d, 17, 18, 5, 15 : S? placés, pas de « placement non automatisé »', () => {
  for(const m of [1, 3, 4, 5, 6, 7, 15, 16, 17, 18, 20]){
    const g = gen({posture: 'offense', missionImposee: m}, '', suiteGraine(m));
    assert.ok(!g.resume.aSaisir.some(x => /non automatisé/.test(x)), `Mission ${m}`);
    assert.ok(Array.isArray(g.resume.S), `Mission ${m}`);
    if([1, 3, 16, 20].includes(m)) assert.ok(g.journal.some(e => /nombre de VPO/.test(e.etape)), `Mission ${m}`);
  }
});

// ── Réponses aux doutes (21/12/2026), générateur 14.
essai('Missions 8 et 13 : un Road Network du FBE à l\'EBE ; ÷ 5 tours pour les Missions 5 et 15 seulement', () => {
  for(const m of [8, 13]) for(let k = 1; k <= 12; k++){
    const g = gen({posture: 'offense', missionImposee: m}, '', suiteGraine(100 * m + k)), R = g.resume;
    assert.ok(R.reseau && R.reseau.longueur > 15, `Mission ${m}, graine ${k}`);
    assert.strictEqual(R.reseau.tours, null);
    assert.ok(!g.journal.some(e => /÷ 5/.test(e.effet)));
    if(m === 8) continue;
    // Mission 13 : le Road Network passe par le pont de la MSR 2.
    const P = R.eau[0].riviere.ponts;
    assert.strictEqual(P.length, 1);
    assert.ok(R.reseau.ponts.some(p => p.riviere && p.board === R.boards[0].nom && p.col === P[0].rangee));
    assert.strictEqual(P[0].type, 'Two-lane stone');
  }
});
essai('13.61 : Missions 17 et 18, small rafts d\'office, Assault Boats pour un Allemand sur dr ≤ 3 ; rivière Deep d\'office', () => {
  const run = (x, friendly) => { const R = {aSaisir: []}, J = J0(); S._essais.tirerBateaux({friendly}, MIS[17], desFixe(x), J, R); return [R.bateaux, J.lignes[0].de]; };
  assert.deepStrictEqual([run(3, 'German')[0], run(4, 'German')[0], run(1, 'Russia')], ['Assault Boats', 'Small Rafts', ['Small Rafts', undefined]]);
  for(const m of [17, 18]){
    const g = gen({posture: 'offense', missionImposee: m}, '', suiteGraine(m)), E = g.resume.eau.find(x => x.riviere);
    assert.strictEqual(E.riviere.profondeur, 'Deep');
    assert.ok(E.riviere.courant.force && g.resume.bateaux);
    assert.ok(!g.journal.some(e => /rivière$/.test(e.etape) && e.de === 'dr'));
  }
  assert.strictEqual(gen({posture: 'offense', missionImposee: 1}, '').resume.bateaux, undefined);
});
essai('14.12 : VPO de pont = hexes du pont et un hex de terre à chaque bout ; S? 4.1c depuis la terre, 4.1d depuis tout le pont', () => {
  const run = methode => {
    const R = R1('08', '8', 'gauche', 'nord'), J = J0();
    R.eau = [{board: '08', cours: [], ponts: [], riviere: {ponts: [{rangee: 'Y', type: 'Foot bridge', hexes: 'Y2-Y4', bouts: ['Y1', 'Y5'], longueur: 3, vasl: null}]}}];
    S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(6), J, R);   // 1 VPO
    S._essais.tirerSuspects({id: 0, suspects: {method: methode}}, desFixe(1), J, R);
    return R;
  };
  const c = run('4.1c'), d = run('4.1a+4.1d'), g = S._essais._geo(c);
  assert.deepStrictEqual(c.VPO.map(V => V.locations.map(L => L.hex)), [['Y1', 'Y2', 'Y3', 'Y4', 'Y5']]);
  assert.deepStrictEqual(c.S.filter(L => L.vpo).map(L => [L.hex, L.terrain]).filter(x => x[1] === 'pont').map(x => x[0]), ['Y2', 'Y3', 'Y4']);
  const dist = (h, hs) => Math.min(...hs.map(x => g.portee(g.globale('08', h), g.globale('08', x))));
  assert.ok(c.S.filter(L => !L.vpo).every(L => dist(L.hex, ['Y1', 'Y5']) === 1));
  assert.ok(d.S.some(L => !L.vpo && L.terrain !== 'bâtiment' && dist(L.hex, ['Y2', 'Y3', 'Y4']) <= 2));
});
essai('4.1c : un autre bâtiment ADJACENT au VPO ne reçoit de S? qu\'au sol ; 4.1d garde les étages', () => {
  let etages = 0;
  for(const b of ['01', '20', '21', '22', '45', '49']) for(let i = 1; i <= 6; i++) for(const m of ['4.1c', '4.1a+4.1d']){
    const R = R1(b, String(+b)), J = J0();   // A9e dr 4 : toutes les Locations
    R.mapboards.pasDeFBE = true;
    S._essais.tirerVPO({id: 0, vpoTirage: {table: 'A6e'}}, desSuite(6, i, i % 6 + 1), J, R);
    S._essais.tirerSuspects({id: 0, suspects: {method: m}}, desFixe(4), J, R);
    if(m === '4.1c') assert.ok(R.S.every(L => L.vpo || L.niveau === 0), `${b} ${i}`);
    else etages += R.S.filter(L => !L.vpo && L.niveau > 0 && L.n === 2).length;
  }
  assert.ok(etages > 0);
});
essai('H1.22-.26 : Assault Engineers, Sapper, Commando, MOL (exemples imprimés : 48 et 73), FT et DC', () => {
  const c = (o, mol) => S.coutAchat('German', [Object.assign({unite: '8-3-8', n: 1}, o)], mol);
  assert.deepStrictEqual([c({}).total, c({ae: true}).total, c({ae: true, sapper: true}).total, c({ae: true, sapper: true, commando: true}, true).total], [16, 32, 48, 73]);
  assert.strictEqual(S.coutAchat('German', [{unite: '5-3-7', n: 1, sapper: true}]).total, 14);           // 9 × 1,5 FRU
  assert.match(S.coutAchat('German', [{unite: '4-6-7', n: 1, ae: true}]).erreurs[0], /réservé aux MMC d'élite/);
  assert.match(S.coutAchat('German', [{unite: '2-4-7', n: 1, sapper: true}]).erreurs[0], /NA pour un HS/);
  // 3 × 8-3-8 AE (96) et 3 × 4-6-7 (30), MOL (6) = 132 > 130 ; sans MOL : 126.
  const achat = [{unite: '8-3-8', n: 3, ae: true}, {unite: '4-6-7', n: 3}];
  assert.throws(() => gen({posture: 'offense', ob: {mode: 'achat', achat, mol: true}}, ''), /132 BPV dépensés > 130/);
  const g = gen({posture: 'offense', ob: {mode: 'achat', achat, echange: false}}, ''), u = Object.fromEntries(g.resume.ob.unites.map(x => [x.unite, x.n]));
  // 3 squads AE = 4 Équivalents : 2 FT (1 pour 2), 4 DC (1 pour 1).
  assert.deepStrictEqual([u.FT, u.DC, g.resume.ob.depense], [2, 4, 126]);
  assert.strictEqual(g.resume.ob.unites[0].options, 'Assault Engineers');
  assert.deepStrictEqual(S.piecesOB(g.resume.ob).manque, []);
  // Leader Exchange refusé : aucun DR ; en-tête relu, rejeu identique.
  assert.ok(!g.journal.some(e => e.etape === 'Leader Exchange' && e.de === 'DR'));
  const t = S.versTexte(g), j = S.lireJournal(t);
  assert.match(t.split('\n')[0], /ob=achat:8-3-8\+AE\*3,4-6-7\*3 ; echange=non$/);
  assert.deepStrictEqual(j.params.ob, {mode: 'achat', achat, echange: false});
  assert.deepStrictEqual(S.comparer(j.rangs, S.genererMission(j.params, S.desImposes(j.des, null)).journal), []);
});
essai('Égalité à la 15e place : Random dr, le plus haut gardé, ex æquo relancés', () => {
  const x = (hex, tem) => ({L: {board: '07', hex, niveau: 0}, los: true, tem, dist: 1});
  const run = (max, des) => {
    const infos = [x('A1', 2), x('B1', 1), x('C1', 1), x('D1', 1), x('E1', 0)], J = J0();
    S._essais._departager(infos, max, desSuite(...des), J, {id: 18});
    return [infos.slice(0, max).map(i => i.L.hex).sort().join(' '), J.lignes.length];
  };
  assert.deepStrictEqual(run(2, [2, 5, 3]), ['A1 C1', 3]);
  assert.deepStrictEqual(run(2, [5, 5, 3, 1, 6]), ['A1 C1', 5]);      // B1 et C1 à 5 : relancés
  assert.deepStrictEqual(run(3, [6, 2, 2, 1, 4]), ['A1 B1 D1', 5]);   // B1 gardé ; C1 et D1 relancés
  assert.deepStrictEqual(run(1, []), ['A1', 0]);
  assert.deepStrictEqual(run(4, []), ['A1 B1 C1 D1', 0]);
});
essai('4.21 : relance au 4e S? du tour devant le même hex (3.11) et devant un Water Obstacle (3.323)', () => {
  const g = gen({posture: 'offense', missionImposee: 9, ob: {mode: 'compagnie'}}, '', suiteGraine(1)), R = g.resume, n0 = g.journal.length;
  // DR 1+1 + 3 = 5 S? ; G quatre fois (la 4e relancée), puis A et B.
  const r = S.entreeS(g, 1, S.desImposes(S.lireDesImposes('1+1 G G G G A B'), null));
  assert.deepStrictEqual(r.entrees.map(e => e.hex.replace(/\d+$/, '')), ['G', 'G', 'G', 'A', 'B']);
  const rel = g.journal.slice(n0).filter(e => e.relance);
  assert.strictEqual(rel.length, 1);
  assert.match(rel[0].effet, /déjà trois S\? .*\(3\.11\)/);
  assert.strictEqual(R.aSaisir.filter(x => /3\.323/.test(x)).length, 1);
  // Un hex d'entrée dans l'eau.
  const eaux = S._essais._indexTerrain(r.entrees[0].board).eaux, hexC = r.entrees[0].hex.replace(/^G/, 'I');
  eaux.add(hexC);
  try {
    const q = S.entreeS(g, 2, S.desImposes(S.lireDesImposes('1+1 I A C'), null));
    assert.deepStrictEqual(q.entrees.map(e => e.hex.replace(/\d+$/, '')), ['A', 'C']);
    assert.ok(g.journal.some(e => e.relance && /Water Obstacle \(3\.323\)/.test(e.effet)));
  } finally { eaux.delete(hexC); }
});
essai('Mission 12 : table d\'Action A2b, Attitude Advance gardée', () => {
  const R = gen({posture: 'offense', missionImposee: 12}, '').resume;
  assert.deepStrictEqual([R.attitude, R.tableAction], ['Advance', 'A2b']);
  assert.strictEqual(gen({posture: 'offense', missionImposee: 3}, '').resume.tableAction, undefined);
});
essai('Pions de terrain : Current (sens de l\'écran, force), ponts tournés comme la route', () => {
  const R = al => Object.assign(R1('40', '40', 'gauche', al), {eau: [{board: '40', cours: [], profondeur: 'Deep',
    ponts: [{hex: 'C6', sur: 'Shallow Stream', intact: false, type: 'One-lane stone'}], riviere: {ponts: [], profondeur: 'Deep', courant: {force: 'Heavy', vers: 'GG'}}}]});
  const p = al => S.pionsTerrain(R(al));
  assert.deepStrictEqual(p('nord').map(x => [x.gpid, (x.images || []).join(' ')]), [['158', ''], ['292', 'CurrentRight CurrentHeavy']]);
  assert.deepStrictEqual(p('sud')[1].images, ['CurrentLeft', 'CurrentHeavy']);
  // Board 22, K2 : le sens suit le lien de route du premier voisin.
  for(const b of ['22', '36', '40']) for(const x of TERR[b].ponts) assert.ok([0, 1, 2].includes(S._essais._sensRoute(b, x.hex)));
});
essai('Toutes les missions, 20 graines : génération, boards, pions de terrain, journal rejoué à l\'identique', () => {
  for(const m of Object.keys(MIS)) for(let k = 1; k <= 20; k++){
    const g = gen({posture: 'offense', missionImposee: +m}, '', suiteGraine(1000 * m + k));
    S.boardsPourBoardSwapper(g.resume);
    for(const x of S.pionsTerrain(g.resume)) assert.ok(x.gpid && x.board && x.hex, `Mission ${m}`);
    const j = S.lireJournal(S.versTexte(g));
    assert.deepStrictEqual(S.comparer(j.rangs, S.genererMission(j.params, S.desImposes(j.des, null)).journal), [], `Mission ${m}, graine ${k}`);
  }
});
console.log(`${n} essais réussis`);
