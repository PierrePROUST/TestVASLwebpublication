// ═══════════════════════════════════════════════════════════════
// SASL — TABLES ET MISSIONS, SAISIES COMME DONNÉES
// Rien n'est dérivé ici : chaque valeur vient du livret SASL, transcrite
// dans les documents de Pierre (instructions_sasl_generation_mission.md,
// 13/12/2026) depuis « SASL complet OCR.pdf » / les images des pages.
// Les doutes de lecture sont dans sasl/analyses/DOUTES.md.
//
// Lignes de table : [clé, valeur]. La clé est une borne du résultat final :
//   « le3 » : 3 ou moins ; « ge11 » : 11 ou plus ; « 6-8 » : de 6 à 8 ;
//   « 4 » : 4 seulement.
// ═══════════════════════════════════════════════════════════════
const SASL_TABLES = {

  // A6 Random Number Tables (dr → nombre).
  A6: {source: 'Tables, A6',
    a: [['le1', 4], ['2-3', 3], ['ge4', 2]],
    b: [['le3', 3], ['4-5', 2], ['ge6', 1]],
    c: [['le2', 3], ['3-4', 2], ['ge5', 1]],
    d: [['le1', 3], ['2-3', 2], ['ge4', 1]],
    e: [['le3', 2], ['ge4', 1]],
    f: [['le1', 3], ['2-5', 2], ['ge6', 1]],
    g: [['le2', 2], ['ge3', 1]],
    h: [['le2', 0], ['3-5', 1], ['ge6', 2]]},

  // A7 Mission Selection (S12.2) : DR sur la colonne de la posture du
  // FRIENDLY. « m » : numéro de mission ; « sous » : un dr séparé, [1-3] /
  // [4-6] ; « relance » : la règle qui fait relancer.
  A7: {source: 'Tables, A7 ; règle S12.2',
    offense: [
      ['le3', {m: 4}],
      ['4', {m: 18}],
      ['5', {m: 2}],
      ['6', {sous: [['1-3', 5], ['4-6', 1]]}],
      ['7', {sous: [['1-3', 15], ['4-6', 6]]}],
      ['8', {sous: [['1-3', 3], ['4-6', 8]]}],
      ['9', {m: 7}],
      ['10', {m: 17}],
      ['ge11', {sous: [['1-3', 20], ['4-6', 16]]}]],
    defense: [
      ['le3', {m: 14, relance: 'humanWave'}],
      ['4', {m: 21}],
      ['5', {m: 19}],
      ['6', {m: 13}],
      ['7', {sous: [['1-3', 18], ['4-6', 8]]}],
      ['8', {m: 9}],
      ['9', {m: 10}],
      ['10', {m: 11}],
      ['ge11', {m: 12}]],
    // * Human Wave : relancer si l'ENEMY n'est ni russe, ni chinois, ni japonais.
    humanWave: {nationalites: ['Russia', 'China', 'Japan']}},

  // Noms des 21 missions, d'après A7.
  MISSIONS: {1: 'Cautious Advance', 2: 'Pockets', 3: 'Recon', 4: 'Bunker Busting', 5: 'Take the Highway',
    6: 'The Fortress', 7: 'Block Party', 8: 'Patrol', 9: 'Enemy Offensive', 10: 'Hold the Line',
    11: 'Tank Attack', 12: 'Besieged', 13: 'The Bridge', 14: 'Human Wave', 15: 'Pursuit',
    16: 'Airlanding', 17: 'River Assault', 18: 'Bridgehead', 19: 'Escape', 20: 'Amphibious Assault',
    21: 'Beach Defense'},

  // ELR (S12.4, Chapter H) : lectures de table, sans dé. Seules les
  // périodes données par Pierre sont saisies ; une autre date n'a pas d'ELR.
  ELR: {source: 'S12.4, Chapter H',
    German: [{de: '9/39', a: '12/40', elr: 3}],
    'Allied Minor': [{de: null, a: null, elr: 3, note: 'Allied Minor non italien'}]},

  // A8 Terrain (S13.21) : sous-table → colonne de A9.
  A8: {source: 'Tables, A8',
    A8a: [['2', 'City'], ['3-5', 'Village'], ['6-7', 'Farmland'], ['8-9', 'Rural'], ['ge10', 'Hills']],
    A8b: [['le5', 'City'], ['ge6', 'Village']],
    A8c: [['le6', 'Farmland'], ['7-9', 'Rural'], ['ge10', 'Hills']],
    A8d: [['le5', 'Village'], ['6-8', 'Rural'], ['ge9', 'Farmland']],
    A8e: [['le4', 'Village'], ['5-7', 'Farmland'], ['8-9', 'Rural'], ['ge10', 'Hills']]},

  // A9 Mapboard (S13.22) : DR dans la colonne de A8 → board. La ligne 1
  // ne sort jamais sur un DR sans drm ; aucun drm n'est donné (Pierre). Un tableau
  // [[« 1-3 », b], [« 4-6 », b]] demande un dr. Préfixes c / v / w : type
  // de board ; seul le numéro sert à charger le board VASL.
  A9: {source: 'Tables, A9',
    City:     {1: 'c1', 2: 'c22', 3: 'c1', 4: 'c45', 5: 'c20', 6: [['1-3', 'c23'], ['4-6', 'c49']], 7: 'c22', 8: 'c21',
               9: 'c51', 10: 'c20', 11: 'c45', 12: 'v23'},
    Village:  {1: 'v46', 2: 'v24', 3: [['1-4', 'v10'], ['5-6', 'v46']], 4: 'v12', 5: 'v48', 6: '17', 7: 'v3', 8: 'v42',
               9: 'v12', 10: 'v41', 11: 'v15', 12: 'v8'},
    Farmland: {1: '19', 2: 'v48', 3: '17', 4: '43', 5: '6', 6: [['1-3', '4'], ['4-6', '44']], 7: '16', 8: '33',
               9: '11', 10: '13', 11: '35', 12: '7'},
    Rural:    {1: '43', 2: '37', 3: '18', 4: '14', 5: '13', 6: 'w32', 7: '19', 8: 'w5', 9: 'w34', 10: '17',
               11: '38', 12: '40'},
    Hills:    {1: '50', 2: '9', 3: 'w47', 4: '50', 5: '18', 6: '11', 7: '2', 8: 'v15', 9: 'w39', 10: '9',
               11: 'w36', 12: 'v8'},
    // Exposants, relus par Pierre sur le scan (13/12/2026). « 1-3 » est
    // gardé tel qu'imprimé (v8¹⁻³, Hills 12).
    exposants: {
      entetes: {City: ['1'], Village: ['1'], Farmland: [], Rural: ['*'], Hills: ['*']},
      cases: {Farmland: {2: ['1'], 12: ['3']}, Village: {10: ['2'], 12: ['3']}, Rural: {12: ['3']},
              Hills: {8: ['1'], 12: ['1-3']}}},
    renvois: {'1': 'voir 4.12',
              '2': 'si la mission se passe en Russie, tous les bâtiments sont en bois et toutes les routes sans revêtement',
              '3': 'voir 13.6 et 14.12',
              '*': 'voir 13.7-.71 pour le PTO Terrain'}},

  // A9e Built-Up Map S? Placement (S4.12), Final dr ; drm -1 sur un board « v ».
  A9e: {source: 'Tables, A9e', drm: [{si: 'board v', drm: -1}],
    lignes: [['le0', 'Ground + 1st Level'], ['1', 'Ground'], ['2', '1st Level'], ['3', 'aucun'],
             ['4', 'chaque niveau [sauf toit et égout]'], ['5', '2nd Level'], ['ge6', 'Ground + 2nd Level']]}
};

// ── Camp de la fiche INFO de VASL (ScenInfo : SAN et pièges Axis /
// Allied) de chaque nationalité de SASL. Seules celles de la v1.
const SASL_CAMPS_VASL = {German: 'Axis', Poland: 'Allied'};

// ── Campaign Game Roster : la carte « SASL Campaign Roster » de
// l'extension VASL du même nom (v4.1). Les noms viennent de son
// buildFile : SetupStack (asAC#…), régions (igAC2…igAC5, piste AC# 5.1 ;
// igRe2-3T…igRe6-7T en haut pour le FRIENDLY, …B en bas pour l'ENEMY,
// piste RE# 2.11 ; FrNat, AlNat1, AlNat2, Enemy), faces du marqueur
// d'Attitude (images EnemyAttitudeHold / EnemyAttitudeAdvance). Son aide
// (SASLCRhelp.txt) : un S? à nationalité dans la case ENEMY sert de
// nationalité à tous les S? sans nationalité propre.
const SASL_ROSTER = {carte: 'SASL Campaign Roster', board: 'Campaign Settings',
  attitude: {pile: 'asEnemyAttitude', images: {Hold: 'EnemyAttitudeHold', Advance: 'EnemyAttitudeAdvance'}},
  ac: {pile: 'asAC#', region: n => 'igAC' + n},
  reFriendly: {pile: 'asFriendlyRE', region: re => 'igRe' + re.replace('/', '-') + 'T'},
  reEnemy: {pile: 'asEnemyRE', region: re => 'igRe' + re.replace('/', '-') + 'B'},
  // Les autres piles de la carte restent à leur place de départ.
  // S? à nationalité de VASL (PieceSlot « Suspect », SuspectNationality).
  suspectNationalite: {Poland: {gpid: '15580', nationalite: 'Allied Minors'}, German: {gpid: '15584', nationalite: 'Germany'}},
  enemy: 'Enemy', friendly: 'FrNat'};

// ── Ponts et cours d'eau (S13.4-13.6, 14.12), transcrits par Pierre
// (13/12/2026) pour l'étape suivante : pas encore utilisés.
//   13.4 : profondeur et courant selon B20.4 et B21.121-.122 ; direction
//          du courant au hasard.
//   13.5 : pont d'un hex : A9c puis A9d (13.2311 : un pont du Road Network
//          est automatiquement intact).
//   13.6 : board de rivière (7, 8, 40) : A9a puis A9b.
//   14.12 : un pont intact de plusieurs hexes devient le premier VPO du board.
Object.assign(SASL_TABLES, {
  A9a: {source: 'Tables, A9a (13.6)', boards: ['7', '8', '40'],
    lignes: [['1', 'I/Y/AA* et Q'], ['2', 'I/Y/AA*'], ['3', 'I'], ['4', 'Q'], ['ge5', 'pas de pont']],
    etoile: {'40': 'I', '8': 'Y', '7': 'AA'}},
  A9b: {source: 'Tables, A9b (13.6)', drm: [{si: 'par tranche de trois hexes de longueur du pont (FRD)', drm: -1}],
    lignes: [['le1', 'Two-lane stone'], ['2', 'Two-lane wooden'], ['3', 'One-lane stone'], ['4', 'One-lane wooden'],
             ['5', 'Vehicular Pontoon'], ['6', 'Foot bridge']]},
  A9c: {source: 'Tables, A9c (13.5)', lignes: [['le4', 'intact'], ['ge5', 'détruit (rubble au niveau Depression)']]},
  A9d: {source: 'Tables, A9d (13.5)', drm: [{si: 'board v', drm: -1}, {si: 'board c', drm: -2}],
    lignes: [['le2', 'Two-lane stone'], ['3', 'One-lane stone'], ['4', 'Two-lane wooden'], ['ge5', 'One-lane wooden']]}
});

// Ponts de rivière (13.6) que VASL sait dessiner : options du fichier
// SSRControls de l'archive du board (« Board 40 Special overlays »).
// La longueur est celle que nomme l'overlay (I1-I4 : 4 hexes). Les
// boards 7 et 8 n'ont aucun overlay de pont dans VASL : rien ici.
const SASL_PONTS_RIVIERE = {
  '40': {
    I: {hexes: 'I1-I4', longueur: 4, option: 'Add I1-I4 Bridge', regle: 'BSO_40_I1-I4Bridge'},
    Q: {hexes: 'Q1-Q4', longueur: 4, option: 'Add Q1-Q4 Bridge', regle: 'BSO_40_Q1-Q4Bridge'}
  }
};

// ── Missions (S12, section « MISSION TABLES » de chacune), une par
// numéro. Seule la Mission 2 est transcrite (depuis l'image de la page,
// Missions p.2) ; les autres restent à saisir dans le même format.
const SASL_MISSIONS = {
  2: {id: 2, name: 'Pockets', partisan: true,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le2', 7], ['3-4', 6], ['5-8', 5], ['ge9', 4]]},
      friendlySAN:{die: 'DR', rows: [['2', 4], ['3-5', 3], ['ge6', 2]]},
      enemyAC:    {die: 'dr', rows: [['le4', 3], ['ge5', 4]]},
      enemyRE:    {die: 'dr', rows: [['1', '5/6'], ['2', '4/5'], ['3-4', '3/4'], ['ge5', '2/3']]},
      friendlyRE: {die: 'dr', rows: [['1', '5/6'], ['2-3', '4/5'], ['ge4', '3/4']]},
      boobytrap:  {die: 'dr', rows: [['1', 'A'], ['2-3', 'B'], ['4', 'C'], ['ge5', null]]}},
    mapboards: {table: 'A8a', configurations: ['A', 'B'], initialCount: 2, activationDuringPlay: false,
      exc: "config B: numéro vers l'est sur dr<=3",
      // 13.23 : sur dr <= 3, le numéro va vers le nord, sauf exception de
      // la mission (configuration B : vers l'est).
      alignementParConfig: {B: 'est'},
      // « First, make a Random dr to determine one of the two Mapboard
      // Configurations » : le livret ne dit pas quel dr donne A ou B.
      // Convention de VASLweb (décision de Pierre, 13/12/2026), dite au journal.
      configDr: [['1-3', 'A'], ['4-6', 'B']], configDrConvention: true,
      // Schémas de la mission (nord en haut) : A, deux boards debout (grand
      // côté nord-sud) côte à côte d'ouest en est ; B, deux boards couchés
      // l'un au-dessus de l'autre, nord-sud. Le livret ne dit pas quel board
      // va où : ordre du tirage, le 1er à l'ouest (A) ou au nord (B).
      // « plan » : place de chaque board dans le repère de la mission.
      plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}], B: [{ouest: 0, nord: 0}, {ouest: 0, nord: 1}]},
      // Où est le nord de la mission sur l'écran VASL (boards en paysage) :
      // A, à gauche (le FBE, bord ouest, est en bas, comme dans les
      // exemples du Chapitre S) ; B, en haut (sinon les boards seraient
      // debout, ce que VASL ne fait pas), FBE à gauche.
      nordEcran: {A: 'gauche', B: 'haut'}},
    vpo: null,
    suspects: {method: '4.1e', minimum: 15, onFail: 'redo_all'},
    sequence: {suspectsFirst: true, friendly: 'offboard, entrée par le FBE à partir du tour 1', entree: 'FBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {minTurns: 'ceil(S?_initiaux/3)', check: 'dr<=2 à la fin de chaque Player Turn à partir de ce tour'},
    vp: ['Casualty VP pour chaque camp', 'ENEMY : 2 VP par S? encore sur la carte en fin de mission',
         'ENEMY : Casualty VP de chaque unité ou Gun ENEMY sur la carte (Gun possédé, véhicule non choqué et armé)'],
    msr: ['Un RE ENEMY peut survenir même sans unité ENEMY activée'],
    source: 'Missions p.2'}
};

// ── Concealment Terrain (S4.1e) : les terrains écrits en rouge dans le
// Terrain Chart du Chapter B (js/donnees/terrain-chart-b.js) — décision de
// Pierre, 20/12/2026. Ligne du chart de mouvement de VASLweb (_LIGNE_TEC,
// js/mf.js : terrain VASL → ligne) → nom de la ligne rouge du chart B.
// Sur la carte, seul compte le terrain du centre de l'hex (données LOS de
// VASL). Les terrains rouges qui sont des pions (Pillbox, Rail Cars,
// Wrecked Rail Cars, PFZ Vineyard) ne sont pas dans les données des boards.
// Mudflats (VASL) va sur la ligne « Marsh [Mudflat] », mais seul « Marsh »
// est en rouge : exclu. Grain : seulement en saison (saison ci-dessous).
const SASL_CONCEALMENT = {
  source: 'Terrain Chart B (eASLRB v3.15), noms en rouge ; décision de Pierre du 20/12/2026',
  lignes: {
    'ETO:Brush (½)': 'Brush',
    'ETO:Vineyard': 'Vineyard',
    'ETO:Woods': 'Woods',
    'ETO:Woods-Pine': 'Woods',
    'ETO:Woods-Light': 'Light Woods',
    'ETO:Orchard': 'Orchard',
    'ETO:Cactus Patch*': 'Cactus Patch*',
    'ETO:Olive Grove*': 'Olive Grove*',
    'ETO:Grain (½)': 'Grain',
    'ETO:Marsh [Mudflat] (½)': 'Marsh [Mudflat]',
    'ETO:Building-Wooden': 'Wooden Building',
    'ETO:Building-Stone': 'Stone Building',
    'ETO:Rubble': 'Rubble',
    'ETO:Debris': 'Debris'
  },
  exclusVASL: ['Mudflats'],
  // Concealment Terrain seulement en saison (Pierre, 20/12/2026) : la
  // lettre du terrain de saison du mois (B25.5, Scenario Aid Card :
  // ASL_TABLES.B25_5.saison, « G » = Grain, de juin à septembre).
  // Le verger compte en toute saison (Pierre).
  saison: {Grain: 'G'}
};

if(typeof module === 'object' && module.exports) module.exports = {SASL_TABLES, SASL_MISSIONS, SASL_ROSTER, SASL_CAMPS_VASL, SASL_PONTS_RIVIERE, SASL_CONCEALMENT};
