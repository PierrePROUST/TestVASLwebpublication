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

  // A10a VPO Determination Table (S14.2) : un dr par VPO, colonne du
  // board (numéro A9 sans préfixe c/v/w). « X-Y » : VPO jumeau (14.31,
  // les deux hexes) ; « X/Y » : board de rivière (*), ne garder que celui
  // le plus près de l'EBE (14.13). Boards 52 à 64 : colonnes vides.
  A10a: {source: 'Tables, A10a (Solitaire Tables p. 8)', riviere: ['7', '8', '40'],
    boards: {
      '1': 'G6 K5 L6 U3 X4 BB4',
      '2': 'J4 O5 T1 V8-W7 U7 BB5',
      '3': 'E3 I7 M2 R6 S3 W6',
      '4': 'I5 O6 P1 S2-T3 X1 X8-Y9',
      '5': 'H3 O5 R1 S5 Y8-Z9 EE2',
      '6': 'J8 K2 N4 P9-R9 Y6 CC5',
      '7': 'F2/D7 J1/K9 L2/P10 P2/V9 R1/V9 DD3/Z8',
      '8': 'B1/C9 F3/H9 J2/O8 N2/R9 T1/W6 CC2/AA6',
      '9': 'H4-I6 M4 O5 S6 Y6 EE4',
      '10': 'G8-H6 L3 Q7-R6 W8 Z6 AA5',
      '11': 'G4 I6 O7 Q3-S4 Z1-AA2 DD8',
      '12': 'E9 P3 R6 S5 U5 AA7-CC7',
      '13': 'E6 I8-K6 R1 Q7-T7 Y8-AA9 BB5-CC5',
      '14': 'C1 I9 L5-L7 S9 W6 Y3',
      '15': 'G9 H5 N5 R8 S5 Y6',
      '16': 'C7 L6 O3 T9 Y2 EE2',
      '17': 'C3 I8 P2-P4 S4-S6 W4 Z7-DD6',
      '18': 'D5 K3 R5 R9 X5-Y7 BB7-DD7',
      '19': 'C3 I8 K7 O9 X6 CC4',
      '20': 'C7 H3 O3 P8 U3 Z3',
      '21': 'B2 G7 J4 R4 Z2 EE4',
      '22': 'F4 P8 R7 V2 W8 DD7',
      '23': 'F3 G6-H4 N9-P7 Y7 X3-BB5 CC8',
      '24': 'F6 M4 M6 R4 T6 U4',
      '32': 'C1 C3-C4 F4 N8 S6 W5',
      '33': 'B5 I10 P8 R6 R8-S8 Y1',
      '34': 'G10-H9 P5 Q6 V5 Y1 AA5',
      '35': 'E6 K2 P6 Z2 AA4 CC5',
      '36': 'F5 K6 Q6 V5 Z5 CC4',
      '37': 'E6 K5 O7 R3 X5 FF4',
      '38': 'D7 E6 J8 N2 Y5 BB2',
      '39': 'B7 H1 P5 P9 R3 Y1',
      '40': 'C2/C6 H1/N6 N0/O8 R1/Q8 U1/W4 EE1/CC8',
      '41': 'G8 J2 O8 S5 V6 FF3',
      '42': 'F3 H5 I3 U8 V2 DD4',
      '43': 'B3 M5 N9 O7 P1 EE5',
      '44': 'D3 L5 M3 S7 Y3 BB8',
      '45': 'D5 I5 O4 T6 W2 EE4',
      '46': 'D3 J6 M4 Z5 EE8 FF3',
      '47': 'E3 I5 K8 R2 CC4 EE2',
      '48': 'B4 I2 P4 R5 X2 Z9',
      '49': 'E8 H3 P6 W9 Y3 DD8',
      '50': 'C5 I8 M5 T5 X6 EE5',
      '51': 'B2 H4 P6 T2 Z8 EE2'
    }},
  // A10b VPO Value Table (S14.4), Final dr, à la fin de la mission.
  A10b: {source: 'Tables, A10b', drm: [{si: 'bâtiment de pierre à étages', drm: -1}, {si: 'seul VPO du board', drm: -1},
    {si: 'board à 3 VPO ou plus', drm: 1}],
    lignes: [['le0', 6], ['1', 5], ['2-3', 4], ['4-5', 3], ['6', 2], ['ge7', 1]]},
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

// Ponts de rivière (13.6), mesurés sur les images des boards : hexes (les
// hexes d'eau, de marais ou d'île entre les deux hexes de terre), bouts (ces
// deux hexes de terre), longueur (nombre d'hexes du pont ; drm de A9b :
// −1 par tranche de trois hexes, FRD). option et regle : l'overlay du board
// dans le fichier SSRControls de VASL (« Board 40 Special overlays » ; son
// nom, I1-I4, compte les deux hexes de terre). Les boards 7 et 8 n'ont aucun
// overlay de pont : pions de pont, un par hex. Board 8, rangée I : aucune
// route en I4, le pont ne peut pas porter un Road Network.
const SASL_PONTS_RIVIERE = {
  '40': {
    I: {hexes: 'I2-I3', bouts: ['I1', 'I4'], longueur: 2, option: 'Add I1-I4 Bridge', regle: 'BSO_40_I1-I4Bridge'},
    Q: {hexes: 'Q2-Q3', bouts: ['Q1', 'Q4'], longueur: 2, option: 'Add Q1-Q4 Bridge', regle: 'BSO_40_Q1-Q4Bridge'}
  },
  '07': {
    AA: {hexes: 'AA6-AA8', bouts: ['AA5', 'AA9'], longueur: 3},
    Q: {hexes: 'Q4-Q9', bouts: ['Q3', 'Q10'], longueur: 6},
    I: {hexes: 'I2-I8', bouts: ['I1', 'I9'], longueur: 7}
  },
  '08': {
    Y: {hexes: 'Y2-Y4', bouts: ['Y1', 'Y5'], longueur: 3},
    Q: {hexes: 'Q3-Q8', bouts: ['Q2', 'Q9'], longueur: 6},
    I: {hexes: 'I5-I9', bouts: ['I4', 'I10'], longueur: 5}
  }
};

// ── Missions (S12, section « MISSION TABLES » de chacune), une par
// numéro. Les 21 missions sont transcrites depuis les images des pages
// (« 03_SASL_Missions.pdf », Missions p.1 à p.21 ; Mission 2 d'abord, les
// autres le 20/12/2026). Champs lus par le moteur :
//   tables : une table par paramètre ; « commun » : table imprimée une
//     seule fois pour les deux camps (« RE Numbers », « Enemy/Friendly
//     SAN »), tirée pour chaque camp (voir DOUTES.md) ;
//   mapboards : table (sous-table de A8 pour tous les boards), ou
//     tablesParBoard (une spécification par board, d'ouest en est :
//     'A8x', {table, drmA9}, {colonne: 'City'} sans A8, {boardDr} board de
//     rivière tiré par un dr) ; drmA8, drmA9, drmA8Ouest (board ouest
//     seul) ; ouestA8b {dr, table} (dr pour tirer le board ouest sur une
//     autre table) ; tableDr (sous-table tirée au dr, la même pour tous) ;
//     choixJoueur (sous-tables au choix : la première par défaut) ;
//     exclureTypes (boards relancés) ; riviere 'sans pont' (13.6 NA) ;
//     pontMission (pont de la MSR, à la place de A9a/A9b) ; moitie (dr
//     de la moitié en jeu) ;
//   mapboards.pasDeFBE (Mission 16 : 4.11 et 14.11 sans objet) ;
//   mapboards.roadNetwork (Missions 5, 8, 13 et 15 : chaque board posé pour qu'un
//     Road Network aille du FBE à l'EBE, 13.231 ; ponts 13.2311),
//     mapboards.pontReseauEst (Mission 15 : un pont du Road Network sur un
//     des deux boards les plus près de l'EBE) ;
//     mapboards.toursReseau (Missions 5 et 15 : longueur ÷ 5 = nombre
//     minimum de tours) ;
//   tableAction : table d'Action DR qui remplace celle de l'Attitude
//     (Mission 12 : Advance, mais A2b) ;
//   vpoTirage {table: 'A6x', boards?: [rangs d'ouest en est], note?} :
//     nombre de VPO par board au dr sur A6x, place sur A10a (S14) ;
//   suspects.maxHorsVPO (S? par Location hors VPO), suspects.note41,
//     method 'riviere' (Missions 17, 18 : board de rivière, max S?,
//     rayonA6 du 4.1d du board sans rivière, reserve à saisir),
//     suspects.boardsA8e (4.1c sur les boards tirés sur A8e seulement) ;
//     suspects.reserveS (Missions 9-13 : réserve hors carte, 4.2 ; facteur
//     et arrondi du US#, drm et drmTour1 du DR d'entrée, bord 'EBE' ou
//     'hasard', autourPont : Letter Chits à N rangées du pont) ;
//     method 'reseau' (Missions 5, 15 : S? le long du Road Network ;
//     intersections : rayon A6f par Intersection ; gris : S? noirs et gris) ;
//   le reste (vpo, suspects.texte, sequence, end.texte, vp, msr) est du
//   texte, montré dans le résumé.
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
    source: 'Missions p.2'},
  1: {id: 1, name: 'Cautious Advance', partisan: true,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['2', 7], ['3-4', 6], ['5-6', 5], ['7-9', 4], ['ge10', 3]]},
      friendlySAN:{die: 'DR', rows: [['le5', 4], ['6-10', 3], ['ge11', 2]]},
      enemyAC:    {die: 'dr', rows: [['1', 2], ['2-5', 3], ['6', 4]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8a', initialCount: 1, activationDuringPlay: true,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}]}, nordEcran: {A: 'gauche'},
      activation: "Au plus deux boards de plus, un à la fois, le long de l'EBE (EXC : MSR 2). Une unité FRIENDLY non brisée à 5 hexes ou moins "
        + "d'un hex entier du board possible : dr ; si le dr final dépasse la portée de l'unité jusqu'au plus proche hex entier, le board est activé {A8a}. "
        + "drm +1 par niveau d'élévation de l'unité au-dessus du niveau 0."},
    vpo: "Sur chaque board posé (l'initial compris) : nombre {A6c} et place {A10a} des VPO ENEMY ; valeur à la fin seulement {A10b}.",
    vpoTirage: {table: 'A6c'},
    suspects: {method: '4.1a+4.1b+4.1c', texte: 'S? selon 4.1, cas a, b et c, au début (avant la pose FRIENDLY hors carte) et à chaque board activé.'},
    sequence: {suspectsFirst: true, friendly: "VPO ENEMY {A10a} et S? d'abord sur le board initial ; FRIENDLY hors carte, entrée par le FBE à partir du tour 1",
      entree: 'FBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'Fin du Game Turn 10, puis de chaque Game Turn suivant : dr ≤ 2, la mission finit.'},
    vp: ['Chaque camp : VP {A10b} pour le Contrôle des VPO', 'ENEMY : Casualty VP gagnés',
         'FRIENDLY : Casualty VP de chaque AFV/Gun ENEMY éliminé, ou Capturé à la fin', 'FRIENDLY : 3 VP par board activé hors board initial'],
    msr: ['DRM +1 à chaque DR de la table A1 ; drm −1 au dé de couleur de chaque DR de la table A11',
          "Au début de chaque Player Turn ENEMY sans VPO sous Contrôle ENEMY (partiel ou total) : dr ≤ 2 sans effet ; 3-4 RE ENEMY (en plus d'un RE dû au Wind Change DR) ; ≥ 5 nouveau board activé {A8a} le long de l'EBE"],
    source: 'Missions p.1'},
  3: {id: 3, name: 'Recon', partisan: true,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 7], ['4-5', 6], ['6-8', 5], ['ge9', 4]]},
      friendlySAN:{die: 'DR', rows: [['le4', 3], ['ge5', 2]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le3', '4/5'], ['ge4', '3/4']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le3', '4/5'], ['ge4', '3/4']]}},
    mapboards: {tablesParBoard: ['A8a', 'A8e'], initialCount: 2, activationDuringPlay: true,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: 'A8a pour le board FRIENDLY (le plus à l\'ouest), A8e pour tous les autres',
      activation: "Boards de plus, un à la fois, le long de l'EBE : activé d'office dès qu'une unité FRIENDLY entre à 3 hexes ou moins d'un hex entier "
        + "du board possible (LOS inutile). Le board le plus à l'ouest est retiré à la fin du tour où il n'a plus d'unité Mobile/Activée ENEMY "
        + "(nouveau FBE) ; véhicules immobiles et armes non possédées perdus sans VP ; Sniper replacé (A14.2) ; aucune limite. "
        + "Noter les VPO d'un board retiré pour leur valeur finale {A10b}."},
    vpo: "Sur chaque board sauf le board FRIENDLY : nombre {A6h} et place {A10a} des VPO ENEMY ; valeur à la fin seulement {A10b}.",
    vpoTirage: {table: 'A6h', boards: [2]},
    suspects: {method: '4.1c', texte: 'S? selon 4.1c sur chaque board tiré sur A8e (seulement).', boardsA8e: true},
    sequence: {suspectsFirst: true, friendly: "VPO ENEMY et S? d'abord ; FRIENDLY posé sur le board le plus à l'ouest, toutes ses unités peuvent être Concealed",
      entree: 'board ouest', firstMover: 'FRIENDLY'},
    end: {texte: "Fin du Game Turn 10, puis de chaque Game Turn pair : dr final ≤ 1, la mission finit ; drm −1 par deux boards activés avec la table A8e."},
    vp: ['Chaque camp : VP {A10b} pour le Contrôle des VPO', 'ENEMY : Casualty VP gagnés',
         'FRIENDLY, pendant la mission : 2 VP par board activé hors initiaux, 2 VP par AFV/Gun ENEMY, 1 VP par Location de Pillbox/Trench/Minefield/fortified-Building (activés)'],
    msr: ['Un RE ENEMY peut survenir même sans unité ENEMY activée',
          "RE# ENEMY : à la fin de chaque Game Turn multiple de 5, dr ; s'il dépasse le plus petit des deux RE# ENEMY, ils augmentent de 1 (EXC : déjà 6/7)",
          "Avant la pose : DR {x7} type des véhicules de transport (« Wagon » = aucun), 6 véhicules (moins si le jeu en a moins) ; DR {x6b} type du véhicule Recon et dr {A6f} leur nombre (même type) ; aucun armor leader ; tous peuvent être refusés"],
    source: 'Missions p.3'},
  4: {id: 4, name: 'Bunker Busting', partisan: false,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 7], ['4-5', 6], ['6-7', 5], ['8-9', 4], ['ge10', 3]]},
      friendlySAN:{die: 'DR', rows: [['le4', 4], ['5-8', 3], ['ge9', 2]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', rows: [['1', '5/6'], ['2-3', '4/5'], ['4-5', '3/4'], ['6', '2/3']]},
      friendlyRE: {die: 'dr', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      boobytrap:  {die: 'dr', rows: [['le2', 'A'], ['3', 'B'], ['4', 'C'], ['ge5', null]]}},
    mapboards: {table: 'A8c', configurations: ['A', 'B'], initialCount: 2, activationDuringPlay: false,
      exc: "config B: numéro vers l'est sur dr<=3", alignementParConfig: {B: 'est'},
      configDr: [['1-3', 'A'], ['4-6', 'B']], configDrConvention: true,
      plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}], B: [{ouest: 0, nord: 0}, {ouest: 0, nord: 1}]},
      nordEcran: {A: 'gauche', B: 'haut'}},
    vpo: 'Chaque fortification (Fortified Building Location comprise, B23.9) activée {A5} pendant la mission est un VPO ; aucun autre.',
    suspects: {method: '4.1a+4.1b', texte: 'S? selon 4.1, cas a et b.'},
    sequence: {suspectsFirst: true, friendly: 'offboard, entrée par le FBE à partir du tour 1', entree: 'FBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'Fin du Game Turn 10, puis de chaque Game Turn suivant : dr ≤ 1, la mission finit ; drm −1 par Game Turn fini après le 10.'},
    vp: ["Chaque camp : VP du Contrôle des VPO = TEM le plus fort de la fortification (Direct Fire) × sa capacité d'empilement normale d'Infantry (ex. : foxhole 1S = 2, Fortified stone building Location = 12, bunker 2+5+7 = 14)",
         'ENEMY : Casualty VP gagnés', 'ENEMY : VP « pre-game » = dr de renfort de la MSR 3, si les renforts sont pris',
         'FRIENDLY : Casualty VP de chaque AFV/Gun ENEMY éliminé, ou Capturé à la fin', 'ENEMY : ½ VP par S? encore sur la carte à la fin'],
    msr: ['DRM +2 à chaque DR de la table A1 ; drm −1 à chaque dr de la table A5 ; drm −1 au dé de couleur de chaque DR des tables A11 et x9',
          'Chaque DR final pair sur la table A1 : fortification activée possible (comme un « F », 5.74) ; dr {A5}',
          "Avant la pose FRIENDLY, renforts au choix, gardés en groupe ou refusés : dr 1 section d'Assault Engineers ; 2 platoon d'Assault Engineers ; 3 {A6e} véhicules d'assaut {x6a}, même type ; 4 {A6f} véhicules d'assaut {x6a}, même type ; 5 comme 2 et 3 ; 6 comme 2 et 4. "
            + "Section : 2 squads elite (FP le plus fort), 1 leader (x3, DRM normaux, relancer jusqu'à un leader), 2 DC et 1 FT ; platoon : 3 squads, 1 leader, 3 DC et 2 FT ; Smoke Exponent 3. Véhicules : DR {x3} d'armor leader permis (5.711)"],
    source: 'Missions p.4'},
  5: {id: 5, name: 'Take the Highway', partisan: true,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 6], ['4-6', 5], ['7-10', 4], ['ge11', 3]]},
      friendlySAN:{die: 'DR', rows: [['le3', 4], ['4-7', 3], ['ge8', 2]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', rows: [['le3', '4/5'], ['ge4', '3/4']]},
      friendlyRE: {die: 'dr', rows: [['1', '5/6'], ['2-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8e', initialCount: 3, activationDuringPlay: false, drmA9: -1, roadNetwork: true, toursReseau: true,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "chaque board posé pour qu'un Road Network (13.231) aille du FBE à l'EBE ; DRM −1 à chaque DR de A9"},
    vpo: null,
    suspects: {method: 'reseau', intersections: true, maxHorsVPO: 1, texte: "Un S? dans chaque Location de bâtiment/bois (EXC : 4.11-.13) dans un rayon {A6f} de chaque hex « Intersection » "
      + "(hex à 3 côtés de route ou plus) du Road Network de chaque board ; un seul S? par Location en cas de chevauchement ; aucun sans Concealment Terrain "
      + "dans le rayon ; un S? dans l'hex Intersection s'il est Concealment Terrain."},
    sequence: {suspectsFirst: true, friendly: 'offboard, entrée par le FBE à partir du tour 1', entree: 'FBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: "Nombre minimum de tours = longueur du plus court Road Network (hexes et demi-hexes de route) ÷ 5 (FRU) ; à la fin de chaque Player Turn à partir de ce tour, dr ≤ 3 : la mission finit."},
    vp: ['ENEMY : Casualty VP gagnés', 'ENEMY, à la fin : 1 VP par unité/S? ENEMY non brisé à 4 hexes ou moins du Road Network',
         "FRIENDLY : ½ VP par hex du Road Network sous Contrôle FRIENDLY, relié au FBE par des hexes du Road Network sous Contrôle FRIENDLY, hors Normal Range et LOS de toute unité ENEMY armée non brisée (portée d'une arme servie comprise ; Ordnance au plus 16 hexes ; un S? a la portée d'un squad First Line ENEMY)"],
    msr: ['drm −1 au dé de couleur de chaque DR de la table A11', 'Un RE ENEMY peut survenir même sans unité ENEMY activée'],
    source: 'Missions p.5'},
  6: {id: 6, name: 'The Fortress', partisan: false,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 7], ['4-5', 6], ['6-8', 5], ['ge9', 4]]},
      friendlySAN:{die: 'DR', rows: [['le3', 4], ['4-6', 3], ['ge7', 2]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['5', '3/4'], ['6', '2/3']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['5', '3/4'], ['6', '2/3']]}},
    mapboards: {tablesParBoard: ['A8b', {colonne: 'City'}], initialCount: 2, activationDuringPlay: false,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "A8b pour le board ouest, colonne City de A9 pour le board est ; puis dr : ≤ 3 seule la moitié nord en jeu, ≥ 4 seule la moitié sud (rangée Q exclue)",
      moitie: [['le3', 'nord'], ['ge4', 'sud']]},
    vpo: "Un seul VPO, le bâtiment « Fortress », sur le board est (celui de la moitié en jeu) : 1 J4 ou BB4 ; 20 H3 ou AA4 ; 21 G7 ou Z6 (ignorer les murs de rowhouse en 21Z6) ; 22 H4 ou W8 ; 23 F3 ou Y7 (tous les ponts intacts, ignorer 13.5) ; 45 I4 ou Y3 ; 49 F8 ou R7 ; 51 O3 ou S3.",
    fortress: {'1': ['J4', 'BB4'], '20': ['H3', 'AA4'], '21': ['G7', 'Z6'], '22': ['H4', 'W8'], '23': ['F3', 'Y7'], '45': ['I4', 'Y3'], '49': ['F8', 'R7'], '51': ['O3', 'S3']},
    suspects: {method: '4.1a+4.1c', texte: 'S? sur les deux boards selon 4.1a et 4.1c (voir 4.12 {A9e} pour un board de 19 Locations de bâtiment/décombres ou plus).'},
    sequence: {suspectsFirst: true, friendly: 'offboard, entrée par le FBE à partir du tour 1', entree: 'FBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'Nombre minimum de tours = S? posés au départ ÷ 5 (FRU) ; à la fin de chaque Player Turn à partir de ce tour, dr ≤ 3 : la mission finit.'},
    vp: ['FRIENDLY gagne seulement si toutes les Locations de la « Fortress » sont sous Contrôle FRIENDLY à la fin'],
    msr: ['DRM +2 à chaque DR de la table A1 ; drm −1 au dé de couleur de chaque DR des tables A11 et x9',
          "DEVASTATED CITY : avant la pose, dr ≥ 4, la ville est dévastée (EXC : en CG, d'office si chaque board de la mission précédente était Built-up, 4.12) : Bombardment (C1.8) pour décombres et feux seulement (C1.822-.823), Fortress exemptée ; pas de S? en étage inaccessible par l'escalier",
          'Toutes les Locations de la « Fortress » sont Fortified ; chaque unité d\'Infantry ENEMY dans la Fortress est Fanatic',
          'Renfort FRIENDLY : 3 squads Combat Engineer et 1 leader {x3, DRM cumulé −2, relancer jusqu\'à un leader}, 3 DC et 1 FT ; Smoke Exponent 3'],
    source: 'Missions p.6'},
  7: {id: 7, name: 'Block Party', partisan: false,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 7], ['4-5', 6], ['6-7', 5], ['8-9', 4], ['ge10', 3]]},
      friendlySAN:{die: 'DR', rows: [['le4', 4], ['5-10', 3], ['ge11', 2]]},
      enemyAC:    {die: 'dr', rows: [['le2', 3], ['ge3', 4]]},
      enemyRE:    {die: 'dr', rows: [['1', '5/6'], ['2-3', '4/5'], ['4-5', '3/4'], ['6', '2/3']]},
      friendlyRE: {die: 'dr', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      boobytrap:  {die: 'dr', rows: [['le2', 'A'], ['3', 'B'], ['4', 'C'], ['ge5', null]]}},
    mapboards: {tablesParBoard: [{colonne: 'City'}], initialCount: 1, activationDuringPlay: false,
      configurations: ['A'], alignementParConfig: {A: 'est'}, plans: {A: [{ouest: 0, nord: 0}]}, nordEcran: {A: 'haut'},
      exc: "pas de A8 : un DR dans la colonne City de A9 ; numéro vers l'est sur dr ≤ 3, sinon vers l'ouest"},
    vpo: null,
    suspects: {method: 'A9e', texte: 'S? placés avec la table A9e.'},
    sequence: {suspectsFirst: true, friendly: 'offboard, entrée par le FBE à partir du tour 1', entree: 'FBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'Fin du Game Turn 8, puis de chaque Game Turn suivant : dr ≤ 2, la mission finit.'},
    vp: ['ENEMY : Casualty VP gagnés', 'ENEMY : VP « pre-game » = nombre de squads reçus par la MSR 3',
         'ENEMY : 3 VP « pre-game » si le FRIENDLY prend les renforts de la MSR 4',
         "FRIENDLY : 3 VP par « City Block » sans unité adverse non-SMC non brisée à la fin (groupe d'hexes sans route, routes de cimetière ignorées, d'au moins 3 Locations de bâtiment, entouré de route/Obstacle d'eau/bord de board)"],
    msr: ['DRM +1 à chaque DR de la table A1 ; drm −1 au dé de couleur de chaque DR des tables A11 et x9',
          'EXC à 9.25 : la Location de bâtiment sous Contrôle FRIENDLY la plus proche est un VPO pour les Move Command ENEMY',
          "Avant la pose FRIENDLY, renforts au choix (gardés en groupe ou refusés) : dr ≤ 3 platoon d'Assault Engineers (3), ≥ 4 section (2). Platoon : 3 squads elite (FP le plus fort), 1 leader (x3, DRM cumulé −2), 3 DC et 2 FT ; section : 2 squads, 1 leader, 2 DC et 1 FT ; Smoke Exponent 3",
          "Le FRIENDLY peut ajouter un module d'OBA ou une section de SPG (EXC : sans SPG Generation chart {x6a}, OBA seulement). OBA : DR sur l'OBA Availability Chart du Chapter H, munitions {x8}, plus un leader 8-0 et une radio. SPG : DR {x6a} pour le type, dr {A6b} pour le nombre (même type). Non refusables une fois tirés",
          'DEVASTATED CITY : avant la pose, dr ≥ 5 (EXC : en CG, d\'office si chaque board de la mission précédente était Built-up, 4.12) : Bombardment (C1.8) pour décombres et feux seulement (C1.822-.823) ; pas de S? en étage inaccessible par l\'escalier',
          'Chaque AFV ENEMY entièrement chenillé activé par la table A1 dans une Location de bâtiment/décombres est Dug In (D9.5-.53) ; sa BMG est Disabled d\'office'],
    source: 'Missions p.7'},
  8: {id: 8, name: 'Patrol', partisan: true,
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', commun: 'Enemy/Friendly SAN', rows: [['le4', 4], ['5-8', 3], ['ge9', 2]]},
      friendlySAN:{die: 'DR', commun: 'Enemy/Friendly SAN', rows: [['le4', 4], ['5-8', 3], ['ge9', 2]]},
      enemyAC:    {die: 'dr', rows: [['le3', 3], ['ge4', 4]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le2', '4/5'], ['3-5', '3/4'], ['6', '2/3']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le2', '4/5'], ['3-5', '3/4'], ['6', '2/3']]}},
    mapboards: {table: 'A8*', tableDr: [['1', 'A8a'], ['2', 'A8b'], ['3', 'A8c'], ['4', 'A8d'], ['5', 'A8e']], tableDrConvention: true,
      initialCount: 2, roadNetwork: true, activationDuringPlay: false,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "sous-table A8 tirée par un dr, la même pour tous les boards ; boards posés pour qu'un seul Road Network (13.231) aille du FBE à l'EBE"},
    vpo: null,
    suspects: {method: 'colonne', texte: "Réserve hors carte de S? = ⅔ (FRU) du US# total (A1.6) de toutes les unités FRIENDLY de l'OB de départ ; entrée en colonne par « impulsions » d'avant-partie (MSR 1 et 2)."},
    sequence: {suspectsFirst: false, friendly: 'en colonne hors carte sur le Road Network (MSR 1-3)', entree: 'colonne', firstMover: 'dr (MSR 2)'},
    end: {texte: 'Fin du Game Turn 8, puis de chaque Game Turn suivant : dr ≤ 1, la mission finit ; drm −1 par Game Turn complet après le 8.'},
    vp: ['Chaque camp : Casualty VP gagnés', 'ENEMY : Exit VP des unités ENEMY sorties par le FBE (9.41)'],
    msr: ["COLUMN SETUP : toutes les unités de départ des deux camps se posent et entrent en colonne (E11.5) sur un hex de route du Road Network de leur bord d'entrée (dr au hasard s'il y en a plusieurs). "
            + "S? hors carte en une colonne, les deux S? de tête ADJACENT à l'hex d'entrée de l'EBE, deux S? par Location, un S? impair en queue ; un véhicule peut ensuite sortir d'un S? de la colonne. "
            + "Unités FRIENDLY hors carte en une colonne (E11.5), la pile de tête ADJACENT à l'hex d'entrée du FBE",
          "COLUMN PRE-GAME MOVEMENT : la pile de tête de chaque colonne avance par « impulsions » alternées vers le bord opposé le long du Road Network, ENEMY d'abord ; le reste suit. "
            + "À un carrefour, la colonne prend la route qui la fait « rencontrer » l'autre (sinon dr). Fin d'une impulsion avec LOS entre colonnes : les piles en LOS sont révélées ; "
            + "chaque pile FRIENDLY perd son concealment (EXC E11.54) ; chaque S? est activé d'office (pas de dr AC {x1}) ; les colonnes sont dissoutes. Positions de départ ; "
            + "Snipers posés ; dr (Δ) pour le camp qui bouge le premier. La colonne « Defender » n'est pas pinned (E11.536)",
          "OFFBOARD UNITS : chaque pile encore hors carte entre sur ou à côté de l'hex de route du bord où elle serait entrée, en renfort à partir du tour 1",
          '(Attitude : voir MSR 3)'],
    source: 'Missions p.8'},
  9: {id: 9, name: 'Enemy Offensive', partisan: false,
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 4], ['4-7', 3], ['ge8', 2]]},
      friendlySAN:{die: 'DR', rows: [['le3', 6], ['4-5', 5], ['6-9', 4], ['ge10', 3]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8e', initialCount: 3, activationDuringPlay: false, drmA9: -1,
      ouestA8b: {dr: 'le2', table: 'A8b'},
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "dr ≤ 2 : le board le plus à l'ouest (seul) est tiré sur A8b ; DRM −1 à chaque DR de A9"},
    vpo: "Avant la pose, un dr {A6e} pour chacun des deux boards les plus à l'ouest : nombre de VPO sous Contrôle FRIENDLY {A10a} ; valeur à la fin seulement {A10b}.",
    vpoTirage: {table: 'A6e', boards: [1, 2]},
    suspects: {method: 'reserve', reserveS: {facteur: 1, drm: 0, drmTour1: 3, bord: 'EBE'}, texte: "Réserve hors carte de S? = US# total (A1.6) de toutes les unités FRIENDLY de l'OB de départ. Au début de chaque RPh ENEMY avec au moins un S? en réserve : DR (DR + 3 au tour 1) = nombre de S? qui entrent pendant la MPh ENEMY le long de l'EBE (4.21)."},
    sequence: {suspectsFirst: false, friendly: "unités et fortifications FRIENDLY posées sur les deux boards les plus à l'ouest ; autant d'unités que voulu hors carte (MSR 2-4)", entree: 'sur carte', firstMover: 'ENEMY'},
    end: {texte: 'Fin du Game Turn 7, puis de chaque Game Turn suivant : dr ≤ 1, la mission finit ; drm −1 par Game Turn complet après le 7.'},
    vp: ['FRIENDLY : 3 VP par Game Turn fini après le 7', 'Chaque camp : VP {A10b} pour le Contrôle des VPO',
         'ENEMY : Casualty VP gagnés et Exit VP des unités ENEMY sorties par le FBE (9.41)'],
    msr: ['drm +1 au dé de couleur de chaque DR des tables A11 et x9',
          'Avant la pose, dr → points de fortification DYO (H1.6) du FRIENDLY : 1 = 120, 2 = 110, 3 = 100, 4 = 90, 5 = 80, 6 = 70 ; toutes les fortifications de H1.6, et les facteurs A-T en Daisy Chain (B28.531, au plus cinq)',
          "Le FRIENDLY peut ajouter une section de Guns : DR {x5, colonne « Outside »} ou {x5a} (au choix) pour le type, dr {A6f} pour le nombre (drm +1 si 110 points de fortification ou plus, −1 si 80 ou moins), même type, un crew d'Infantry par Gun ; non refusables",
          "Au choix, un véhicule de transport par Gun de la MSR 3 : DR {x7}, relancé jusqu'à un véhicule capable de le tracter ; tous du même type",
          'Une fois la pose FRIENDLY finie, nombre {A6c} d\'Artillery Strikes (8.7) de l\'ENEMY à partir de son Player Turn du Game Turn 1',
          'Aucune unité FRIENDLY ne bouge ni n\'avance (EXC : déroute) avant qu\'une unité ENEMY soit activée/Known'],
    source: 'Missions p.9'},
  10: {id: 10, name: 'Hold The Line', partisan: false,
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le4', 4], ['5-7', 3], ['ge8', 2]]},
      friendlySAN:{die: 'DR', rows: [['le3', 6], ['4-5', 5], ['6-8', 4], ['ge9', 3]]},
      enemyAC:    {die: 'dr', rows: [['1', 2], ['2-4', 3], ['ge5', 4]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8e', initialCount: 2, activationDuringPlay: false, drmA9: -1, drmA8Ouest: -2,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "DRM −2 au DR {A8e} du board le plus à l'ouest ; DRM −1 à chaque DR de A9"},
    vpo: null,
    suspects: {method: 'reserve', reserveS: {facteur: 1.5, arrondi: 'FRD', drm: 4, bord: 'EBE'}, texte: "Réserve hors carte de S? = 1½ (FRD) × US# total (A1.6) des unités FRIENDLY de l'OB de départ (sans les unités des MSR 3/4). Au début de chaque RPh ENEMY avec au moins un S? en réserve : DR + 4 = nombre de S? qui entrent pendant la MPh ENEMY le long de l'EBE (4.21)."},
    sequence: {suspectsFirst: false, friendly: "unités et fortifications FRIENDLY posées d'abord sur le board le plus à l'ouest (EXC : 3 MMC ou moins, avec SMC/SW de la même Location, en HIP sur l'un ou l'autre board) ; MSR 2-4", entree: 'sur carte', firstMover: 'ENEMY'},
    end: {texte: "Au début du Player Turn FRIENDLY 6 puis de chacun des suivants : dr de renfort ; dr final ≤ 1, les renforts FRIENDLY (MSR 7) arrivent à la MPh qui suit ; drm −1 par Game Turn complet après le 5. La partie dure encore quatre Game Turns complets (EXC : victoires automatiques)."},
    vp: ["SPECIAL AUTOMATIC VICTORIES : l'ENEMY gagne aussitôt s'il atteint 25 VP ou plus (Exit et Casualty VP ; A26.2-.3) ; le FRIENDLY gagne à la fin si aucune unité ENEMY n'est sortie par le FBE. Sinon, barème ci-dessous et conditions standard (12.6)",
         'FRIENDLY : 3 VP par Game Turn fini après le 6', 'ENEMY : Casualty VP gagnés et Exit VP des unités ENEMY sorties par le FBE (9.41)'],
    msr: ['drm +1 au dé de couleur de chaque DR des tables A11 et x9',
          'Avant la pose, dr → points de fortification DYO (H1.6) du FRIENDLY : 1 = 70, 2 = 60, 3 = 50, 4 = 40, 5 = 30, 6 = 20 ; toutes les fortifications de H1.6, et les facteurs A-T en Daisy Chain (B28.531, au plus six)',
          "Le FRIENDLY peut ajouter un module d'OBA ou une section de Guns, non refusables (hors US# pour les S?). OBA : DR sur l'OBA Availability Chart du Chapter H, munitions {x8}, plus un leader 8-0 et une radio. Guns : DR {x5, colonne « Outside »} ou {x5a} (au choix), dr {A6f} pour le nombre (drm +1 si 60 points de fortification ou plus, −1 si 30 ou moins), même type, un crew d'Infantry par Gun",
          "Au choix, un véhicule de transport par Gun de la MSR 3 : DR {x7}, relancé jusqu'à un véhicule capable de le tracter ; tous du même type",
          'Une fois la pose FRIENDLY finie, nombre {A6h} d\'Artillery Strikes (8.7) de l\'ENEMY à partir de son Player Turn du Game Turn 1',
          "EXC à 9.25 : l'hex du FBE le plus proche est le VPO occupé FRIENDLY le plus proche pour les Move Command ENEMY (seulement)",
          "Renforts FRIENDLY (voir Mission End), en plus des RE, entrés par le FBE à la MPh/APh où ils arrivent, tirés à leur entrée : cinq dr → nombre de squads, un DR {x2} → type de squad ; leaders et SW selon H1.8-.83"],
    source: 'Missions p.10'},
  11: {id: 11, name: 'Tank Attack!', partisan: false,
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 4], ['4-5', 3], ['ge6', 2]]},
      friendlySAN:{die: 'DR', rows: [['2', 6], ['3-4', 5], ['5-7', 4], ['ge8', 3]]},
      enemyAC:    {die: 'dr', rows: [['le3', 3], ['ge4', 4]]},
      enemyRE:    {die: 'dr', rows: [['le3', '5/6'], ['4-5', '4/5'], ['6', '3/4']]},
      friendlyRE: {die: 'dr', rows: [['1', '5/6'], ['2-3', '4/5'], ['ge4', '3/4']]}},
    mapboards: {table: 'A8c', choixJoueur: ['A8c', 'A8d', 'A8e'], initialCount: 3, activationDuringPlay: false, drmA9: -1,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: 'le joueur choisit A8c, A8d ou A8e pour chaque board ; DRM −1 à chaque DR de A9'},
    vpo: null,
    suspects: {method: 'reserve', reserveS: {facteur: 0.5, arrondi: 'FRU', drm: 0, bord: 'EBE'}, texte: "Réserve hors carte de S? = ½ (FRU) du US# total (A1.6) des unités FRIENDLY de l'OB de départ (sans les renforts RE). Au début de chaque RPh ENEMY avec au moins un S? en réserve : DR = nombre de S? qui entrent pendant la MPh ENEMY le long de l'EBE (4.21). Voir MSR 7."},
    sequence: {suspectsFirst: false, friendly: "unités FRIENDLY posées d'abord sur les deux boards les plus à l'ouest ; autant d'unités que voulu hors carte (MSR 2-4)", entree: 'sur carte', firstMover: 'ENEMY'},
    end: {texte: 'Fin du Game Turn 10, puis de chaque Game Turn suivant : dr ≤ 1, la mission finit ; drm −1 par Game Turn fini après le 10.'},
    vp: ['FRIENDLY : 1 VP par Game Turn fini après le 10',
         'FRIENDLY : Casualty VP de chaque AFV ENEMY détruit, et 1 VP par AFV ENEMY Immobilized/Shocked/Abandoned (pas Bogged) à la fin',
         'ENEMY : Casualty VP gagnés et Exit VP des unités ENEMY sorties par le FBE (9.41)'],
    msr: ['drm +1 au dé de couleur de chaque DR des tables A11 et x9',
          'Avant la pose, dr → points de fortification DYO (H1.6) du FRIENDLY : ≤ 2 = 70, 3-4 = 50, ≥ 5 = 30 ; toutes les fortifications de H1.6, et les facteurs A-T en Daisy Chain (B28.531, au plus huit)',
          "Le FRIENDLY peut ajouter une section AT : DR {x5a} pour le type, dr {A6c} pour le nombre (drm +1 avec 70 points de fortification, −1 avec 30), même type, un crew d'Infantry par Gun ; non refusables",
          "Au choix, un véhicule de transport par Gun de la MSR 3 : DR {x7}, relancé jusqu'à un véhicule capable de le tracter ; tous du même type",
          'Une fois la pose FRIENDLY finie, nombre {A6d} d\'Artillery Strikes (8.7) de l\'ENEMY à partir de son Player Turn du Game Turn 1',
          'Aucune unité FRIENDLY ne bouge (EXC : déroute) avant qu\'une unité ENEMY soit activée/Known',
          "Chaque DR final pair sur la table A1 est un résultat « AFV » {x6} ; le résultat imprimé est ignoré. Un véhicule ENEMY envoyé vers un VPO va vers le FBE (et sort s'il peut) ; 9.25 s'applique normalement à l'Infantry ENEMY"],
    source: 'Missions p.11'},
  12: {id: 12, name: 'Besieged', tableAction: 'A2b', partisan: true,
    attitude: 'Advance', attitudeNote: 'imprimé « Advance {A2b} »',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le4', 4], ['5-8', 3], ['ge9', 2]]},
      friendlySAN:{die: 'DR', rows: [['le3', 5], ['4-8', 4], ['ge9', 3]]},
      enemyAC:    {die: 'dr', rows: [['le5', 3], ['6', 4]]},
      enemyRE:    {die: 'dr', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      friendlyRE: {die: 'dr', rows: [['le3', '4/5'], ['ge4', '3/4']]}},
    mapboards: {tablesParBoard: [{colonne: 'Farmland'}, {colonne: 'Village'}, {colonne: 'Farmland'}], initialCount: 3, activationDuringPlay: false, drmA9: -1,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "board du centre : colonne Village de A9 ; les deux autres : colonne Farmland ; DRM −1 à chaque DR de A9 ; après l'alignement, le joueur peut changer le sens nord-sud d'un board ; le nord du schéma est « ? » (le FBE est fixé en jeu, MSR 6)"},
    vpo: "Avant la pose, dr {A6a} : nombre de VPO sous Contrôle FRIENDLY {A10a} sur le board du centre (seul) ; relancer un VPO qui n'est pas entièrement dans la zone de pose FRIENDLY ; valeur doublée, fixée à la fin.",
    vpoTirage: {table: 'A6a', boards: [2], note: 'Mission 12 : relancer {A10a} un VPO qui n\'est pas entièrement dans la zone de pose FRIENDLY (non vérifié)'},
    suspects: {method: 'reserve', reserveS: {facteur: 1, drm: 4, bord: 'hasard'}, texte: "Réserve hors carte de S? = US# total (A1.6) des unités FRIENDLY de l'OB de départ (sans les unités des MSR 3 et 4). Au début de chaque RPh ENEMY avec au moins un S? en réserve : DR + 4 = nombre de S? qui entrent pendant la MPh ENEMY par un bord tiré au hasard (MSR 6)."},
    sequence: {suspectsFirst: false, friendly: "unités et fortifications FRIENDLY d'abord sur le board du centre et dans les hexes des deux autres à 4 hexes ou moins d'un hex entier/demi-hex du centre (EXC : jamais en rangées A-D et DD-GG)", entree: 'sur carte', firstMover: 'ENEMY'},
    end: {texte: 'Fin du Game Turn 8, puis de chaque Game Turn suivant : dr ≤ 1, la mission finit ; drm −1 par Game Turn complet après le 8.'},
    vp: ['FRIENDLY : 3 VP par Game Turn fini après le 8', 'Chaque camp : le double des VP {A10b} pour le Contrôle des VPO', 'ENEMY : Casualty VP gagnés'],
    msr: ['drm +1 au dé de couleur de chaque DR des tables A11 et x9',
          'Avant la pose, dr → points de fortification DYO (H1.6) du FRIENDLY : 1 = 130, 2 = 120, 3 = 110, 4 = 100, 5 = 90, 6 = 80 ; toutes les fortifications de H1.6, et les facteurs A-T en Daisy Chain (B28.531, au plus cinq)',
          "Le FRIENDLY peut ajouter un module d'OBA ou une section de Guns, non refusables (hors US# pour les S?). OBA : DR sur l'OBA Availability Chart du Chapter H, munitions {x8}, plus un leader 8-0 et une radio (ou Field Phone). Guns : DR {x5, colonne « Outside »} ou {x5a} (au choix), dr {A6c} pour le nombre (drm +1 si 120 points de fortification ou plus, −1 si 90 ou moins), même type, un crew d'Infantry par Gun",
          "Au choix, un véhicule de transport par Gun de la MSR 3 : DR {x7}, relancé jusqu'à un véhicule capable de le tracter ; tous du même type",
          "Une fois la pose FRIENDLY finie, nombre {A6e} d'Artillery Strikes (8.7) de l'ENEMY à partir de son Player Turn du Game Turn 1 (EXC à 8.71 : chaque FFE est d'abord posé sur un hex de VPO sous Contrôle FRIENDLY, tiré au hasard au besoin)",
          "Les S? non-RE d'un même tour entrent par le même bord tiré au hasard (nord/est/sud/ouest). Quand ils sont entrés par trois bords, le quatrième devient le FBE ; plus tôt seulement si un RE fait entrer des unités FRIENDLY « par le FBE » (dr parmi les bords pas encore utilisés). Le FBE est alors le bord ouest",
          'Chaque S?/unité activée en Advance Attitude va vers le VPO sous Contrôle FRIENDLY le plus proche',
          "Chaque RE ENEMY d'attaque « de flanc » (ex. RE 36) est relancé tant que le FBE n'est pas fixé (MSR 6)"],
    source: 'Missions p.12'},
  13: {id: 13, name: 'The Bridge', partisan: true,
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le4', 4], ['5-9', 3], ['ge10', 2]]},
      friendlySAN:{die: 'DR', rows: [['le3', 5], ['4-7', 4], ['ge8', 3]]},
      enemyAC:    {die: 'dr', rows: [['1', 2], ['2-4', 3], ['ge5', 4]]},
      enemyRE:    {die: 'dr', rows: [['le3', '5/6'], ['4-5', '4/5'], ['6', '3/4']]},
      friendlyRE: {die: 'dr', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {tablesParBoard: [{boardDr: [['1-2', '7'], ['3-4', '8'], ['5-6', '40']], boardDrConvention: true}, {table: 'A8e', drmA9: -1}],
      initialCount: 2, roadNetwork: true, activationDuringPlay: false,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "board ouest : board de rivière (7, 8 ou 40) tiré par un dr, puis rangée du pont (MSR 2) ; board est : A8e, DRM −1 au DR de A9 ; un Road Network du FBE à l'EBE passant par le pont",
      pontMission: {table: [['le3', {'07': 'Q', '08': 'Q', '40': 'Q'}], ['4-5', {'07': 'AA', '08': 'Y', '40': 'I'}], ['6', {'07': 'I', '08': 'Q', '40': 'Q'}]], type: 'Two-lane stone'}},
    vpo: "La Location de pont la plus à l'ouest est un VPO pour la règle 9.25 ; aucun autre VPO.",
    suspects: {method: 'reserve', reserveS: {facteur: 1, drm: 1, bord: 'EBE', autourPont: 6}, texte: "Réserve hors carte de S? = US# total (A1.6) des unités FRIENDLY de l'OB de départ. Au début de chaque RPh ENEMY avec au moins un S? en réserve : DR + 1 = nombre de S? qui entrent pendant la MPh ENEMY le long de l'EBE (4.21). EXC : seuls les Letter Chits des rangées à six rangées ou moins de celle du pont vont dans la tasse pour toute la mission (pont en Q : K à W)."},
    sequence: {suspectsFirst: false, friendly: "unités et fortifications FRIENDLY d'abord ; au moins 50 % (en US#) de l'OB de départ à l'est de la rivière ; sur le board est, à 5 hexes ou moins d'un hex entier du board ouest", entree: 'sur carte', firstMover: 'FRIENDLY'},
    end: {texte: "La mission finit quand le pont saute, ou quand l'ENEMY contrôle toutes les Locations du pont et/ou que toutes les DC FRIENDLY sont dépensées/éliminées/capturées."},
    vp: ["Si toutes les tentatives de démolition du pont (A23.7) échouent, l'ENEMY gagne",
         "Si la démolition réussit (au moins une Location de pont de plusieurs hexes en décombres, A23.7-.71), le FRIENDLY gagne si l'ENEMY n'a pas 25 Casualty/Exit VP ou plus ; chaque unité/Gun FRIENDLY encore à l'est de la rivière est alors Capturé pour les VP"],
    msr: ['drm +1 au dé de couleur de chaque DR de la table A11, et DRM cumulé −1 sur la table A1 ; chaque résultat « AFV » {A1} est tiré sur x6b sur un dr suivant ≥ 3',
          'Un seul pont de rivière de plusieurs hexes, Two-lane stone d\'office ; rangée selon le dr et le board : ≤ 3 → 7 Q, 8 Q, 40 Q ; 4-5 → 7 AA, 8 Y, 40 I ; 6 → 7 I, 8 Q, 40 Q',
          'Le FRIENDLY a 50 points de fortification DYO (H1.6) ; toutes les fortifications de H1.6, et les facteurs A-T en Daisy Chain (B28.531)',
          "Un RE FRIENDLY survient d'office pendant le premier Player Turn FRIENDLY (le jet normal du tour 1 est NA ; le Wind Change DR se fait quand même) : relancer {x9} jusqu'à un RE qui fait entrer au moins une unité FRIENDLY ; ces unités sont exemptes de PANIC ce tour, entrent par le bord est ; un véhicule a déjà dépensé ½ de ses MP hors carte",
          "Renforts RE FRIENDLY des tours 2 et 3 : par le bord nord et/ou sud à l'est de la rivière (au choix ; un groupe par le même bord), sans retard possible ; après le tour 3, normalement (15.5) ; un Gun en RE est tracté (ou porté, ex. mortier de 81 mm dm)",
          'Les unités RE ENEMY entrent seulement par les bords du board sans rivière',
          "L'équipe de démolition FRIENDLY entre n'importe où par le FBE sur un dr de renfort ≤ numéro du tour : un squad elite (FP le plus fort), un leader 9-1 et deux DC",
          'Une unité d\'Infantry ENEMY en Good Order qui commence son tour dans un hex de Set DC tente d\'office le Set DC Clearance (A23.72)'],
    source: 'Missions p.13'},
  14: {id: 14, name: 'Human Wave', partisan: false,
    note: "À ne jouer qu'avec les Russes/Japonais/Chinois comme ENEMY.",
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', rows: [['2', 5], ['3', 4], ['4-7', 3], ['ge8', 2]]},
      friendlySAN:{die: 'DR', rows: [['2', 6], ['3-4', 5], ['5-8', 4], ['ge9', 3]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8c', initialCount: 3, activationDuringPlay: false, drmA9: -1,
      ouestA8b: {dr: 'le4', table: 'A8b'},
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "dr ≤ 4 : le board le plus à l'ouest (seul) est tiré sur A8b ; DRM −1 à chaque DR de A9"},
    vpo: "Avant la pose, dr {A6b} pour le board le plus à l'ouest (seul) : nombre de VPO sous Contrôle FRIENDLY {A10a} ; valeur à la fin seulement {A10b}.",
    vpoTirage: {table: 'A6b', boards: [1]},
    suspects: {method: 'humanWave', texte: "Au tour 1, une Human Wave ENEMY entre (4.31) par l'EBE. Puis, au début de chaque RPh ENEMY (jusqu'à cinq Human Waves non-RE entrées) : Wave Entry dr ; final ≤ 6, une autre Human Wave entre à la MPh de ce Player Turn par l'EBE ; drm +1 par Human Wave non-RE déjà entrée."},
    sequence: {suspectsFirst: false, friendly: "unités et fortifications FRIENDLY posées sur les deux boards les plus à l'ouest ; autant d'unités que voulu hors carte (MSR 2-4)", entree: 'sur carte', firstMover: 'ENEMY'},
    end: {texte: 'Fin du Game Turn 10, puis de chaque Game Turn suivant : dr ≤ 2, la mission finit.'},
    vp: ['FRIENDLY : 1½ VP par Human Wave non-RE entrée', 'Chaque camp : VP {A10b} pour le Contrôle des VPO',
         "ENEMY : Casualty VP gagnés et Exit VP des unités ENEMY sorties par le FBE (4.323 ; EXC : chaque S? de Human Wave sorti vaut quatre Exit VP)"],
    msr: ['drm +1 au dé de couleur de chaque DR des tables A11 et x9',
          'Avant la pose, dr → points de fortification DYO (H1.6) du FRIENDLY : 1 = 110, 2 = 100, 3 = 90, 4 = 80, 5 = 70, 6 = 60 ; toutes les fortifications de H1.6, et les facteurs A-T en Daisy Chain (B28.531, au plus 5)',
          "DR {x5, colonne « Outside »} pour un type de Gun ; le joueur l'accepte ou non ; s'il l'accepte, dr {A6f} pour le nombre (drm +1 si 100 points de fortification ou plus, −1 si 70 ou moins), même type, un crew d'Infantry par Gun",
          "Au choix, un véhicule de transport par Gun de la MSR 3 : DR {x7}, relancé jusqu'à un véhicule capable de le tracter ; tous du même type",
          "Le FRIENDLY reçoit un module d'OBA dès le début : DR sur l'OBA Availability Chart du Chapter H, munitions {x8} ; il peut ajouter un leader 8-0 et une radio (ou Field Phone)",
          "Une fois la pose FRIENDLY finie, dr ≤ 3 : l'ENEMY reçoit {A6d} Artillery Strikes (8.7) à partir de son Player Turn du Game Turn 1"],
    source: 'Missions p.14'},
  15: {id: 15, name: 'Pursuit', partisan: true,
    attitude: 'Hold', attitudeNote: 'Hold {A2b} et Retreat (MSR 2) : S? noirs en Hold, S? gris en Retreat',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 6], ['4-6', 5], ['7-10', 4], ['ge11', 3]]},
      friendlySAN:{die: 'DR', rows: [['le3', 4], ['4-7', 3], ['ge8', 2]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', rows: [['le3', '4/5'], ['ge4', '3/4']]},
      friendlyRE: {die: 'dr', rows: [['1', '5/6'], ['2-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8c', initialCount: 3, activationDuringPlay: false, drmA9: -1, roadNetwork: true, toursReseau: true, pontReseauEst: true,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "chaque board posé pour qu'un Road Network (13.231) aille du FBE à l'EBE ; DRM −1 à chaque DR de A9 ; un des deux boards les plus proches de l'EBE doit avoir un pont du Road Network, sinon relancer en commençant par le board le plus proche de l'EBE"},
    vpo: null,
    suspects: {method: 'reseau', gris: true,
      note41: "si un pont est sur une route surtout est-ouest hors Road Network, les S? de route vont d'un seul côté, le côté EBE de la partie hors Road Network (errata : « of », pas « or ») : à vérifier à la main",
      texte: "S? noirs : un dans chaque Location de Concealment Terrain adjacente au Road Network ; un dans chaque hex de route à l'ouest du pont du Road Network (ou, si le pont est sur une route surtout est-ouest hors Road Network, du côté EBE de la partie hors Road Network) ; sur les trois boards selon 4.1e. "
      + "S? gris : un dans un hex sur deux du Road Network, de 6 hexes du FBE à 6 hexes de l'EBE."},
    sequence: {suspectsFirst: true, friendly: 'offboard, entrée par le FBE à partir du tour 1', entree: 'FBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: "Nombre minimum de tours = longueur du plus court Road Network (hexes et demi-hexes de route) ÷ 5 (FRU) ; à la fin de chaque Player Turn à partir de ce tour, dr ≤ 3 : la mission finit."},
    vp: ['Chaque camp : Casualty VP gagnés', "ENEMY : 1 VP par S? gris sorti par l'EBE",
         'FRIENDLY : 10 VP par pont du Road Network capturé intact', 'FRIENDLY : 2 VP par pont hors Road Network capturé intact'],
    msr: ['DRM +2 à chaque DR de la table A1 pour les S? noirs ; drm −1 au dé de couleur de chaque DR de la table A11',
          "Les S? noirs sont en Hold Attitude, les S? gris en Retreat Attitude jusqu'à leur activation (puis Hold). RETREAT ATTITUDE, comme Advance sauf : a) mouvement vers l'EBE (flèche nord inversée sur les rosaces 3.322 ; en 9.25, vers l'EBE) ; "
            + "b) à l'activation, l'unité passe en Hold (EXC : véhicules non armés et non blindés, véhicules qui transportent un Gun) ; SW/Guns activés démontés/attelés si possible ; un Gun activé « outside » tractable/portable est activé avec son transport {x7}, relancé jusqu'à un véhicule capable ; "
            + "c) le plus court chemin vers l'EBE, par Road Movement si possible ; d) les unités les plus proches de l'EBE bougent d'abord",
          "Ponts : chaque Location de pont a une Set DC (A23.7). Première phase de tir ENEMY après qu'aucun S? gris ne reste sur la route à l'ouest du pont et qu'aucune unité ENEMY n'est dans la Location du pont : un HS Assault Engineer ENEMY (squad elite au FP le plus fort) est posé en LOS, dans du Concealment Terrain à 3-6 hexes du pont (Location au sol éligible la plus proche, au hasard s'il y en a plusieurs ; sinon hex hors Concealment Terrain le plus proche) ; il fait sauter la Set DC (A23.7) en première action",
          'Un RE ENEMY peut survenir même sans unité ENEMY activée'],
    source: 'Missions p.15'},
  16: {id: 16, name: 'Airlanding', partisan: true,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le4', 6], ['5-6', 5], ['7-10', 4], ['ge11', 3]]},
      friendlySAN:{die: 'DR', rows: [['le3', 4], ['4-9', 3], ['ge10', 2]]},
      enemyAC:    {die: 'dr', rows: [['le4', 3], ['ge5', 4]]},
      enemyRE:    {die: 'dr', rows: [['le3', '5/6'], ['ge4', '4/5']]},
      friendlyRE: {die: 'dr', rows: [['le2', '4/5'], ['ge3', '3/4']]}},
    mapboards: {pasDeFBE: true, table: 'A8d', configurations: ['A', 'B'], initialCount: 2, activationDuringPlay: false, exclureTypes: ['w'],
      exc: "config B: numéro vers l'est sur dr<=3 ; relancer tout board « w » (Woods)", alignementParConfig: {B: 'est'},
      configDr: [['1-3', 'A'], ['4-6', 'B']], configDrConvention: true,
      plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}], B: [{ouest: 0, nord: 0}, {ouest: 0, nord: 1}]},
      nordEcran: {A: 'gauche', B: 'haut'}},
    vpo: 'Nombre {A6c} et place {A10a} des VPO ENEMY de chaque board ; valeur à la fin seulement {A10b}.',
    vpoTirage: {table: 'A6c'},
    suspects: {method: '4.1a+4.1d', texte: 'S? selon 4.1, cas a et d.'},
    sequence: {suspectsFirst: true, friendly: "VPO ENEMY, Drop Points FRIENDLY (s'il y a lieu) et S? sur les deux boards ; les unités FRIENDLY entrent par parachutage (E9) et/ou planeur (E8), au choix (MSR 2), à partir du tour 1",
      entree: 'aérienne', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'Fin du Game Turn 9, puis de chaque Game Turn suivant : dr ≤ 2, la mission finit.'},
    vp: ['Chaque camp : VP {A10b} pour le Contrôle des VPO', 'ENEMY : Casualty VP gagnés',
         'FRIENDLY : Casualty VP de chaque AFV/Gun ENEMY éliminé, ou capturé à la fin'],
    msr: ["Relancer tout RE FRIENDLY qui ajoute des unités FRIENDLY (EXC : appui aérien) ou de l'OBA",
          "Achat selon 15.1 : compter le coût des pions de parachute/planeur. Une compagnie de campagne non parachutiste/aéroportée n'entre que par planeur (allemands, italiens, britanniques, américains seulement ; italiens après 1940 : planeurs allemands). Toutes les règles E8/E9 s'appliquent",
          "Aerial Range (E.5) pour l'activation (3.3 et 5.32). Les unités en planeur peuvent déclencher la Long Range Activation (5.32) bien que cibles véhicules ; la limite d'une Long Range Activation par unité/pile aérienne est NA : tous les S? éligibles sont vérifiés, un seul contrôle par S? et par unité/pile aérienne. "
            + "Hors terrain interdit, une Long Range Activation donne un Light AA Gun sur un dr suivant de 6 (type E7.51 au hasard sur x5 ; sans Light AA Gun, activation normale de 5.32). HMG/Light AA Guns ainsi générés sont posés en mode AA (E7.5)",
          "Les quatre bords sont des EBE ; le bord d'entrée de chaque unité ENEMY arrivant est tiré au dr. Pas de FBE (EXC : pour les RE FRIENDLY 75-76, le bord est est le FBE). Toute direction vers le FBE vise le VPO sous Contrôle FRIENDLY le plus proche (sinon le VPO ENEMY le plus proche)",
          "Le FRIENDLY reçoit 40 BPV de plus pour acheter des renforts, ajoutés aux forces de départ ; les limites de 15.1 (MMC d'Infantry seulement) sont NA pour tous les achats"],
    source: 'Missions p.16'},
  17: {id: 17, name: 'River Assault!', partisan: true,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 7], ['4-6', 6], ['7-9', 5], ['ge10', 4]]},
      friendlySAN:{die: 'DR', rows: [['le4', 3], ['ge5', 2]]},
      enemyAC:    {die: 'dr', rows: [['le4', 3], ['ge5', 4]]},
      enemyRE:    {die: 'dr', rows: [['1', '5/6'], ['2', '4/5'], ['3-4', '3/4'], ['ge5', '2/3']]},
      friendlyRE: {die: 'dr', rows: [['le2', '4/5'], ['3-4', '3/4'], ['ge5', '2/3']]}},
    mapboards: {tablesParBoard: [{boardDr: [['1-2', '7'], ['3-4', '8'], ['5-6', '40']], boardDrConvention: true}, {table: 'A8b', drmA9: -1}],
      initialCount: 2, activationDuringPlay: false, riviere: 'sans pont',
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "board ouest : board de rivière (7, 8 ou 40) tiré par un dr ; S13.6 NA (aucun pont), rivière Deep d'office ; board est : A8b, DRM −1 au DR de A9"},
    vpo: "Nombre {A6a} et place {A10a} des VPO ENEMY de chaque board ; valeur à la fin seulement {A10b}. Aussi, chaque fortification (Fortified Building Location comprise, B23.9) activée ({A5} et MSR 2) sur le board de rivière est un VPO ; aucun autre.",
    vpoTirage: {table: 'A6a', note: 'Mission 17 : chaque fortification activée sur le board de rivière est aussi un VPO'},
    suspects: {method: 'riviere', max: 15, rayonA6: 'a', texte: "Board de rivière (côté EBE de la rivière seulement) : S? selon 4.1, cas a et b, au plus 15, par priorité : LOS sur un hex de rivière ; TEM le plus fort ; le plus près de la rivière. Board sans rivière : selon 4.1d (EXC : {A6a} donne le rayon, un seul jet pour tous les VPO)."},
    sequence: {suspectsFirst: true, friendly: "VPO ENEMY et S? d'abord ; unités FRIENDLY posées ensuite du côté FBE de la rivière (bateaux échoués permis) ; toutes peuvent entrer par le FBE à partir du tour 1", entree: 'rive ouest', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'Après la fin du Game Turn 10, puis de chaque Game Turn suivant : dr final ≤ 1, la mission finit ; drm −1 par Game Turn fini après le 10.'},
    vp: ['Chaque camp : Casualty VP gagnés', 'Chaque camp : VP {A10b} pour le Contrôle des VPO',
         "Chaque camp : VP du Contrôle des Locations de fortification VPO du board de rivière = TEM le plus fort (Direct Fire) × capacité d'empilement normale d'Infantry",
         "ENEMY : 3 VP « pre-game » si le FRIENDLY prend l'OBA de la MSR 5"],
    msr: ['drm −1 à chaque dr de la table A5 ; drm −1 au dé de couleur de chaque DR des tables A11 et x9',
          'Chaque DR final pair sur la table A1 (S? du board de rivière seulement) : fortification activée possible (comme un « F », 5.74) ; dr {A5}',
          "Les RE FRIENDLY n'entrent que par le FBE ou à l'ouest de la rivière ; les RE ENEMY seulement par les bords du board sans rivière",
          'En plus de S13.61, des Assault Boats (E5.11) pour toutes les MMC elite',
          "Le FRIENDLY peut ajouter un module d'OBA (3 VP « pre-game » à l'ENEMY), non refusable : DR sur l'OBA Availability Chart du Chapter H, munitions {x8} ; plus un leader 8-0 et une radio (ou Field Phone)"],
    source: 'Missions p.17'},
  18: {id: 18, name: 'Bridgehead', partisan: true,
    attitude: 'Hold', attitudeNote: 'S? du board de rivière en Hold (MSR 1) ; réserve hors carte en Advance (MSR 2)',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le4', 5], ['5-7', 4], ['8-10', 3], ['ge11', 2]]},
      friendlySAN:{die: 'DR', rows: [['le4', 3], ['ge5', 2]]},
      enemyAC:    {die: 'dr', rows: [['le3', 2], ['ge4', 3]]},
      enemyRE:    {die: 'dr', rows: [['1', '5/6'], ['2', '4/5'], ['3-4', '3/4'], ['ge5', '2/3']]},
      friendlyRE: {die: 'dr', rows: [['le2', '4/5'], ['3-4', '3/4'], ['ge5', '2/3']]}},
    mapboards: {tablesParBoard: [{boardDr: [['1-2', '7'], ['3-4', '8'], ['5-6', '40']], boardDrConvention: true}, {table: 'A8c', drmA9: -1}, {table: 'A8c', drmA9: -1}],
      initialCount: 3, activationDuringPlay: false, riviere: 'sans pont',
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: "board ouest : board de rivière (7, 8 ou 40) tiré par un dr ; S13.6 NA (aucun pont), rivière Deep d'office ; boards est : A8c, DRM −1 au DR de A9"},
    vpo: 'Chaque fortification (Fortified Building Location comprise, B23.9) activée {A5} sur le board de rivière pendant la mission est un VPO ; aucun autre.',
    suspects: {method: 'riviere', max: 15, reserve: "réserve hors carte (MSR 2) = US# total (A1.6) des unités FRIENDLY de l'OB de départ ; au début de la RPh ENEMY du tour 3 puis de chacune des suivantes, avec au moins un S? en réserve : DR + 2 = nombre de S? qui entrent pendant la MPh ENEMY le long de l'EBE (4.21)", texte: "Board de rivière (côté EBE de la rivière seulement) : S? selon 4.1, cas a et b, au plus 15, par priorité : LOS sur un hex de rivière ; TEM le plus fort ; le plus près de la rivière. "
      + "Réserve hors carte (MSR 2) = US# total (A1.6) des unités FRIENDLY de l'OB de départ ; au début de la RPh ENEMY du tour 3 puis de chacune des suivantes, avec au moins un S? en réserve : DR + 2 = nombre de S? qui entrent pendant la MPh ENEMY le long de l'EBE (4.21)."},
    sequence: {suspectsFirst: true, friendly: "S? d'abord ; unités FRIENDLY posées ensuite du côté FBE de la rivière (bateaux échoués permis) ; toutes peuvent entrer par le FBE à partir du tour 1", entree: 'rive ouest', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'Après la fin du Game Turn 10, puis de chaque Game Turn suivant : dr final ≤ 1, la mission finit ; drm −1 par Game Turn fini après le 10.'},
    vp: ['Le FRIENDLY perd d\'office s\'il reste une unité ENEMY dans la tête de pont (MSR 5) à la fin', 'ENEMY : Casualty VP gagnés',
         'FRIENDLY : CVP de chaque AFV ou Gun ENEMY éliminé ou capturé à la fin',
         "Chaque camp : VP du Contrôle des Locations de fortification activées = TEM le plus fort (Direct Fire) × capacité d'empilement normale d'Infantry ; seules comptent les fortifications activées par des S? partis du board de rivière"],
    msr: ['Tous les S? posés sur le board de rivière sont en Hold Attitude. Chaque DR final pair sur la table A1 (S? en Hold seulement) : fortification activée possible (comme un « F », 5.74) ; dr {A5}',
          "Réserve hors carte de S? de l'ENEMY = US# (A1.6) de toutes les unités FRIENDLY de l'OB de départ ; ces S? et les unités qui en sortent sont en Advance Attitude ; drm −1 à leur dr d'activation",
          "Les RE FRIENDLY n'entrent que par le FBE ou à l'ouest de la rivière ; les RE ENEMY seulement par les bords des boards sans rivière",
          'En plus de S13.61, des Assault Boats (E5.11) pour toutes les MMC elite',
          "Avant la pose, le FRIENDLY choisit un hex à l'est de la rivière, hors île et hors Water Obstacle, sur ou entre les rangées G et AA ; toutes les Locations hors île et hors Water Obstacle à 4 hexes ou moins de cet hex et à l'est de la rivière forment la tête de pont, traitée par les unités ENEMY comme des Locations de VPO pour le mouvement seulement"],
    source: 'Missions p.18'},
  19: {id: 19, name: 'Escape!', partisan: true,
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le3', 4], ['4-7', 3], ['ge8', 2]]},
      friendlySAN:{die: 'DR', rows: [['le3', 5], ['4-5', 4], ['6-9', 3], ['ge10', 2]]},
      enemyAC:    {die: 'dr', rows: [['le2', 2], ['ge3', 3]]},
      enemyRE:    {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]},
      friendlyRE: {die: 'dr', commun: 'RE Numbers', rows: [['le2', '5/6'], ['3-4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8e', initialCount: 3, activationDuringPlay: false, drmA9: -1,
      configurations: ['A'], plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}, {ouest: 2, nord: 0}]}, nordEcran: {A: 'gauche'},
      exc: 'DRM −1 à chaque DR de A9'},
    vpo: null,
    suspects: {method: 'reserve', texte: "Réserve hors carte de S? = deux fois le US# total (A1.6) des unités FRIENDLY de l'OB de départ. Au début de chaque RPh ENEMY avec au moins un S? en réserve : DR + 3 (DR + 9 au Game Turn 1) = nombre de S? qui entrent pendant la MPh ENEMY le long des grands côtés des boards (4.22) ; bord nord ou sud de chaque S? tiré au hasard (ex. dr 1-3 nord, 4-6 sud). S? de couleurs différentes pour le nord, le sud et les RE. Voir MSR 2."},
    sequence: {suspectsFirst: false, friendly: 'FRIENDLY hors carte, entrée sur ou entre les rangées I et Y le long de l\'EBE à partir du tour 1', entree: 'EBE', tourEntree: 1, firstMover: 'FRIENDLY'},
    end: {texte: 'La mission finit dès que toutes les unités FRIENDLY non brisées sont sorties par le FBE ; sinon, fin du Game Turn 10 puis de chaque Game Turn suivant : dr ≤ 3, la mission finit.'},
    vp: ['FRIENDLY : 3 VP par Game Turn avant le 10 où toutes les unités FRIENDLY non brisées sont sorties par le FBE', 'FRIENDLY : Casualty VP gagnés',
         'ENEMY : 1 VP par Game Turn fini après le 10',
         "ENEMY : Casualty VP gagnés et Exit VP des unités ENEMY sorties par le FBE (9.41 et MSR 2) ; les unités FRIENDLY encore sur la carte à la fin sont éliminées pour les Casualty VP"],
    msr: ['drm +1 au dé de couleur de chaque DR des tables A11 et x9',
          "Les S? non-RE prennent le bord opposé à leur bord d'entrée comme « FBE » pour le mouvement jusqu'à leur activation ; les unités ENEMY activées prennent le vrai FBE",
          'Un RE ENEMY peut survenir même sans unité ENEMY activée. Les unités ENEMY de RE entrent selon 4.22, par le bord nord ou sud tiré au hasard',
          'Les RE FRIENDLY 74, 75-76 et toutes les attaques de flanc sont NA : relancer. Les unités FRIENDLY de RE entrent normalement par le FBE',
          "S17.31 n'est pas applicable en Campaign Mission (S17.) : toutes ces unités/SW sont éliminées et ne peuvent être gardées pour les missions suivantes",
          '(Attitude : voir MSR 2)'],
    source: 'Missions p.19'},
  20: {id: 20, name: 'Amphibious Assault', partisan: true,
    attitude: 'Hold',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le4', 6], ['5-6', 5], ['7-10', 4], ['ge11', 3]]},
      friendlySAN:{die: 'DR', rows: [['le3', 4], ['4-9', 3], ['ge10', 2]]},
      enemyAC:    {die: 'dr', rows: [['le5', 2], ['6', 3]]},
      enemyRE:    {die: 'dr', rows: [['1-2', '5/6'], ['3-5', '4/5'], ['6', '3/4']]},
      friendlyRE: {die: 'dr', rows: [['le2', '4/5'], ['ge3', '3/4']]}},
    mapboards: {table: 'A8e', configurations: ['A', 'B'], initialCount: 2, activationDuringPlay: false, drmA8: -1,
      exc: "config B: numéro vers l'est sur dr<=3 ; « a −1 DRM applies » : DRM −1 au DR de A8e (lecture de VASLweb) ; Beach overlays selon 13.81", alignementParConfig: {B: 'est'},
      configDr: [['1-3', 'A'], ['4-6', 'B']], configDrConvention: true,
      plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}], B: [{ouest: 0, nord: 0}, {ouest: 0, nord: 1}]},
      nordEcran: {A: 'gauche', B: 'haut'}},
    vpo: 'Nombre {A6a} et place {A10a} des VPO ENEMY de chaque board ; valeur à la fin seulement {A10b}.',
    vpoTirage: {table: 'A6a'},
    suspects: {method: '4.1a+4.1b+4.1c', maxHorsVPO: 1, note41: 'Mission 20 : FBE = bord extérieur des overlays d\'océan (4.11) — S? à 3 hexes ou moins de ce bord à retirer à la main', texte: "S? selon 4.1, cas a, b et c, sur chaque board (au plus un S? par Location hors VPO). Pour S4.11, le FBE est le bord extérieur des overlays d'océan ; des S? peuvent être adjacents aux hexes de plage."},
    sequence: {suspectsFirst: true, friendly: "VPO ENEMY et S? d'abord sur les deux boards ; unités FRIENDLY embarquées dans des hexes OCEAN (MSR 4), à 9 hexes ou plus de la plage", entree: 'océan', firstMover: 'FRIENDLY'},
    end: {texte: 'Fin du Game Turn 13, puis de chaque Game Turn suivant : dr ≤ 2, la mission finit.'},
    vp: ['Chaque camp : VP {A10b} pour le Contrôle des VPO', 'Chaque camp : 1 VP pour le Contrôle de chaque fortification activée pendant la mission',
         'ENEMY : Casualty VP gagnés', 'ENEMY : VP « pre-game » = dr de renfort de la MSR 4, si les renforts sont pris',
         'FRIENDLY : Casualty VP de chaque AFV/Gun ENEMY éliminé/capturé à la fin'],
    msr: ['DRM +1 à chaque DR de la table A1 ; drm −1 à chaque dr de la table A5 ; drm −1 au dé de couleur de chaque DR de la table A11',
          "Le FRIENDLY mène un assaut amphibie (G14.). Relancer tout RE FRIENDLY qui ajoute des unités FRIENDLY (EXC : appui aérien). Toute OBA reçue est de la NOBA (G14.6 ; hors US, britanniques et japonais : table NOBA russe), dirigée par un observateur embarqué",
          "Les LC peuvent déclencher une Long Range Activation (5.32) bien que « vehicular ». À la place des unités de 5.32, hors terrain interdit, un dr suivant de 6 donne un Gun {x5, colonne « Inside »}, peut-être dans une fortification {A5}",
          "Avant la pose FRIENDLY, renforts au choix (gardés en groupe ou refusés) : dr 1 {A6g} AFV {x6} ; 2 platoon d'Assault Engineers ; 3 {A6d} AFV {x6} ; 4 {A6b} AFV {x6} ; 5 comme 2 et 3 ; 6 comme 2 et 4. "
            + "Platoon : 3 squads elite (FP le plus fort), 1 leader (x3, drm normaux, relancer jusqu'à un leader), 3 DC et 2 FT, Smoke Exponent 3. AFV : DR {x3} d'armor leader permis (5.711) ; AFV non amphibies Waterproofed, portés par le plus petit LC FRIENDLY capable (sinon relancer). "
            + "Selon le FRIENDLY, sur un dr suivant : allemand 8/40-42, 1-2 PzIIIH (amphibie, 2 MP) ; russe 39-5/41, 1 T-37 ; 6-12/41, 1 T-40 ; US ETO 6/44-45, 1-3 M4 DD ; US PTO 1-5/44, 1-2 LVT(A)1 ; 6/44-12/44, 1-2 LVT(A)1, 3 LVT(A)4 ; 1945, 1-2 LVT(A)4 ; "
            + "britannique ETO 6/44-45, 1-3 Sherman II DD(a) ; japonais 44-45, 1-3 Type 2 KA-MI ; chinois, 1-2 VCLM1931(b)",
          "Après la pose FRIENDLY, dr → obstacles de plage ENEMY : 1-2 aucun ; 3 Wire (Panji si ENEMY japonais ou chinois, sur un dr suivant de 1-2) possible dans chaque hex de plage adjacent à un hex Hinterland : dr 1-2 par hex ; les trois côtés (deux en configuration B) face au FBE sont Covered ; "
            + "4-5 champs de mines A-P, A-T ou A-B possibles dans chaque hex OCEAN adjacent à une plage et chaque hex de plage adjacent à l'OCEAN : à la première entrée d'un type d'unité (personnel ou véhicule), dr 1-2 ; force au dr (1-2 = 6 A-P / 2 A-T ou A-B ; 3-4 = 8 A-P / 3 ; 5-6 = 12 A-P / 4) ; "
            + "6 tétraèdres possibles dans chaque hex de plage adjacent à l'OCEAN et chaque hex OCEAN à 2 hexes ou moins d'une plage : dr 1-3 par hex ; Wire en plus sur un dr suivant de 1-2"],
    source: 'Missions p.20'},
  21: {id: 21, name: 'Beach Defense', partisan: false,
    attitude: 'Advance',
    tables: {
      enemySAN:   {die: 'DR', rows: [['le6', 4], ['7-9', 3], ['ge10', 2]]},
      friendlySAN:{die: 'DR', rows: [['le4', 5], ['5-8', 4], ['ge9', 3]]},
      enemyAC:    {die: 'dr', rows: [['1', 4], ['ge2', 5]]},
      enemyRE:    {die: 'dr', rows: [['le3', '4/5'], ['ge4', '3/4']]},
      friendlyRE: {die: 'dr', rows: [['le4', '4/5'], ['ge5', '3/4']]}},
    mapboards: {table: 'A8e', configurations: ['A', 'B'], initialCount: 2, activationDuringPlay: false, drmA8: -1,
      exc: "config B: numéro vers l'est sur dr<=3 ; « a −1 DRM applies » : DRM −1 au DR de A8e (lecture de VASLweb) ; Beach overlays selon 13.81", alignementParConfig: {B: 'est'},
      configDr: [['1-3', 'A'], ['4-6', 'B']], configDrConvention: true,
      plans: {A: [{ouest: 0, nord: 0}, {ouest: 1, nord: 0}], B: [{ouest: 0, nord: 0}, {ouest: 0, nord: 1}]},
      nordEcran: {A: 'gauche', B: 'haut'}},
    vpo: null,
    suspects: {method: 'reserve', texte: "Réserve hors carte de S? = deux fois le US# total (A1.6) des unités FRIENDLY de l'OB de départ (sans les unités de la MSR 3). Au début de chaque RPh ENEMY avec au moins un S? en réserve : DR + 4 = nombre de S? qui entrent embarqués sur des Watercraft pendant la MPh ENEMY le long de l'EBE (4.21 ou 4.22) ; voir 13.84."},
    sequence: {suspectsFirst: false, friendly: "unités et fortifications FRIENDLY posées d'abord n'importe où sur le board", entree: 'sur carte', firstMover: 'ENEMY'},
    end: {texte: "Fin du Game Turn 11, puis de chaque Game Turn suivant : dr ≤ 2, la mission finit (EXC : victoires automatiques) ; drm −1 par Game Turn complet après le 12."},
    vp: ["SPECIAL AUTOMATIC VICTORIES : l'ENEMY gagne aussitôt s'il atteint 25 VP ou plus (Exit et Casualty VP ; A26.2-.3) ; le FRIENDLY gagne à la fin si aucune unité ENEMY n'est sortie par le FBE. Sinon, barème ci-dessous et conditions standard (12.6)",
         'ENEMY : Casualty VP gagnés et Exit VP des unités ENEMY sorties par le FBE (9.41)', 'FRIENDLY : 2 VP par Game Turn fini après le 10',
         'FRIENDLY : Casualty VP de chaque AFV/LC/Gun ENEMY éliminé/capturé à la fin'],
    msr: ['DRM −1 à chaque DR de la table A1 ; drm +1 à chaque dr de la table A5 ; drm +1 au dé de couleur de chaque DR des tables A11 et x9',
          'Avant la pose, DR × 10 = points de fortification DYO (H1.6) du FRIENDLY ; toutes les fortifications de H1.6, plus tétraèdres, mines A-B, panjis et facteurs A-T en Daisy Chain (B28.531)',
          'Le FRIENDLY peut ajouter une section de Guns, non refusable : type {x5} (inside, outside, ou {x5a}, au choix), nombre {A6f}',
          "L'ENEMY mène un assaut amphibie (G14.) : ses Watercraft vont à toute vitesse vers l'hex de plage le plus proche de leur hex d'entrée ; échoués, les S? débarquent comme de l'Infantry ; un véhicule activé à bord d'un Watercraft qui ne peut pas le porter devient un Squad",
          "Game Turns 1-3 : les renforts ENEMY de RE entrent embarqués sur des Watercraft {x7b} (ou la capacité suivante suffisante pour la plus grosse unité ENEMY) ; RE ENEMY 54 NA, relancer. À partir du Game Turn 4, relancer tout RE ENEMY qui ajoute des unités ENEMY (EXC : appui aérien, infiltrateurs, parachutage). Toute frappe d'artillerie est de la NOBA (G14.6 ; hors US, britanniques et japonais : table NOBA russe), dirigée par un observateur embarqué"],
    source: 'Missions p.21'}
};

// ── Concealment Terrain (S4.1e) : les terrains écrits en rouge dans le
// Terrain Chart du Chapter B (js/donnees/terrain-chart-b.js) — décision de
// Pierre, 20/12/2026. Ligne du chart de mouvement de VASLweb (_LIGNE_TEC,
// js/mf.js : terrain VASL → ligne) → nom de la ligne rouge du chart B.
// Sur la carte compte le terrain du centre de l'hex, ou celui qui couvre au
// moins la moitié de l'hex (données LOS de VASL ; convention du 21/12/2026).
// Les terrains rouges qui sont des pions (Pillbox, Rail Cars, Wrecked Rail
// Cars, PFZ Vineyard) ne sont pas dans les données des boards.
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
  // Terrains VASL hors de la table de mouvement : Lumberyard, bâtiment de
  // bois (B23.211 ; boards 49 et 51).
  vasl: {Lumberyard: 'Wooden Building'},
  // Concealment Terrain seulement en saison (Pierre, 20/12/2026) : la
  // lettre du terrain de saison du mois (B25.5, Scenario Aid Card :
  // ASL_TABLES.B25_5.saison, « G » = Grain, de juin à septembre).
  // Le verger compte en toute saison (Pierre).
  saison: {Grain: 'G'}
};

if(typeof module === 'object' && module.exports) module.exports = {SASL_TABLES, SASL_MISSIONS, SASL_ROSTER, SASL_CAMPS_VASL, SASL_PONTS_RIVIERE, SASL_CONCEALMENT};
