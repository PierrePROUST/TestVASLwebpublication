// ═══════════════════════════════════════════════════════════════
// TABLES ASL (eASLRB v3.15) — données pour VASLweb
// Source : eASLRB v3.15, Appendix 7 « Summary of Charts & Tables »
// (PDF p. 692-716), texte extrait, document du projet
// eASLRB/eASLRB_692_Appendix_7_Summary_of_Charts_Tables.md.
// Règle : rien d'inventé. Chaque table porte sa source (règle + page PDF).
// Une valeur dont la lecture n'est pas sûre porte « verifier: '…' ».
// L'IFT (A7) n'est pas ici : elle est déjà dans js/ift.js (IFT_COLS, IFT_TABLE).
// Bornes de ligne : comme sasl-tables.js — 'le3' = ≤ 3, 'ge11' = ≥ 11, '4-5'.
// ═══════════════════════════════════════════════════════════════
const ASL_TABLES = {

  // ── C3 TO HIT TABLE (p. 700). Couples [noir, rouge] : TH# du pion
  // noir (Gun « normal ») et rouge (Gun capturé/non qualifié, C5.8).
  C3: {source: 'C3, p. 700',
    portees: ['0-6', '7-12', '13-18', '19-24', '25-30', '31-36', '37-42', '43-48', '49-54', 'gt54'],
    Vehicle:  [[10, 10], [9, 8], [8, 7], [7, 6], [6, 5], [6, 4], [5, 3], [4, 2], [3, 1], [2, 0]],
    Infantry: [[8, 8], [7, 6], [6, 5], [5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [0, -1], [-1, -2]],
    // Area (Mortar, SMOKE) : une seule valeur par portée.
    Area:     [7, 7, 8, 8, 7, 7, 6, 6, 5, 5]},

  // ── C4 GUN & AMMO BASIC TO HIT NUMBER MODIFICATIONS (p. 700), mêmes portées que C3.
  C4: {source: 'C4, p. 700',
    'etoile':     [0, 0, -1, -1, -1, -1, -1, -1, -1, -1],   // « * » Weapon
    L:            [0, 0, +1, +1, +1, +1, +1, +1, +1, +1],
    LL:           [0, 0, +1, +1, +2, +2, +2, +2, +2, +2],
    'APDS/APCR':  [0, 0, -1, -1, -2, -2, -3, -3, -4, -4],
    SMOKE:        [+2, +2, 0, 0, 0, 0, 0, 0, 0, 0],
    'le57mm':     [0, 0, -1, -1, -2, -2, -3, -3, -4, -4],
    'le40mm':     [0, 0, -1, -1, -1, -1, -1, -1, -1, -1]},

  // ── C7 TO KILL : Case D, changement du TK# selon la portée (p. 701 ; p. 716 identique).
  C7_CaseD: {source: 'C7.31-.32, p. 701 et 716',
    AP: {portees: ['0-1', '2', '3-6', '7-12', '13-18', '19-24', '25-30', '31-36', '37-42', '43-48', '49-54', '55-60', '61-66', '67-72', '73-78', 'ge79'],
      'le25mm':   [+2, +1, +1, 0, 0, -1, -2, -3, -4, -5, 'NA', 'NA', 'NA', 'NA', 'NA', 'NA'],
      '37-57mm':  [+1, +1, 0, 0, 0, -1, -2, -2, -3, -4, -4, -5, 'NA', 'NA', 'NA', 'NA'],
      'ge65mm':   [+1, 0, 0, 0, 0, -1, -1, -2, -2, -3, -3, -4, -4, -5, -5, 'NA']},
    APCR_APDS: {portees: ['0-1', '2', '3-6', '7-12', '13-18', '19-24', '25-30', '31-36', '37-42', '43-48', 'ge49'],
      'APCR le57mm': [+3, +2, +1, 0, -2, -4, -6, 'NA', 'NA', 'NA', 'NA'],
      'APCR ge75mm': [+3, +2, +1, 0, -1, -3, -4, -5, -6, -7, 'NA'],
      'APDS':        [+1, 0, 0, 0, 0, 0, -1, -2, -3, -4, 'NA']},
    HEAT: 'NA'},

  // TK# final contre cible non blindée, munition AP (C7.31 ; double si Critical Hit).
  C7_31_NonBlinde: {source: 'C7.31, p. 701',
    'IFE/MG-15mm': 'ligne ★Vehicle de l\'IFT', 'ATR-28mm': 7, '37-57mm': 8, '65-84mm': 9, '85-95mm': 10, '100+mm': 11},
  // HEAT contre non blindé : 11 (22 si Critical Hit) ; portée du PF (C7.33).
  C7_33: {source: 'C7.33, p. 701', nonBlinde: 11, nonBlindeCH: 22,
    porteePF: [{de: '8/43', portee: 1}, {de: '6/44', portee: 2}, {de: '1945', portee: 3, note: 'Allemands seulement'}],
    porteePFFinnois: 1, porteePFk: 1},
  // C7.34 HE & FLAME (pas les mortiers) : TK# de base contre blindé.
  C7_34: {source: 'C7.34, p. 701',
    blinde: {'20+': 3, '30+': 4, '40+': 5, '50+': 6, '70+': 7, '80+': 8, '100+': 10, '120+': 12, '150+': 16, DC: 16},
    nonBlindeFinal: {'20+': 6, '30+': 8, '40+': 9, '50+': 10, '70+': 12, '80+': 14, '100+': 16, '120+': 18, '150+': 20},
    verifier: 'FT 8, MOL 6, MOL-P 6 (exposants 2-4) et la valeur 9 de la ligne non blindée : colonnes à relire sur le PDF'},
  C7_35: {source: 'C7.35', dud: 'Tout DR TK original de 12 = sans effet'},

  // Tables dont la répartition des calibres par colonne ne se lit pas dans le
  // texte extrait (lignes empilées) : à saisir depuis le PDF, page 701/716.
  aSaisir: ['C7.31 AP To Kill (calibre → TK# de base)', 'C7.32 APCR/APDS (calibre → TK#)', 'C7.33 HEAT (arme → TK#)', 'C7.11 Aerial AF'],

  // ── A11.11 CLOSE COMBAT TABLE (p. 692). Kill Number = DR ≤ ; rouge (2e) : Hand-to-Hand seulement.
  A11_11: {source: 'A11.11, p. 692',
    rapports: ['lt1-8', '1-8', '1-6', '1-4', '1-2', '1-1', '3-2', '2-1', '3-1', '4-1', '6-1', '8-1', '10-1', 'gt10-1'],
    kill:     [[0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 8], [7, 9], [8, 10], [9, 11], [10, 12], [11, 13], [12, 14], [13, 15]]},

  // ── A14.3 SNIPER ATTACK (p. 694).
  A14_3: {source: 'A14.3, p. 694',
    1: 'Élimine SMC, pile de leurres, ou Sniper (14.4) ; Stun et Recall d\'un équipage CE ; casse un MMC (ou le réduit s\'il ne casse pas) ; casse l\'équipage inhérent d\'un véhicule non blindé/AFV partiellement blindé ; immobilise un véhicule non blindé (14.33)',
    2: 'Élimine une pile de leurres ; blesse un SMC ; Stun d\'un équipage CE ; pin (MMC non immunisé, équipage inhérent de véhicule non blindé/AFV partiellement blindé, ou Sniper ; 14.31)',
    ge3: 'Sans effet',
    A14_4_drm: {'Leadership, Hero': -1, 'par HS': -1}},

  // ── A15.1 HEAT OF BATTLE (p. 694).
  A15_1: {source: 'A15.1, p. 694',
    lignes: [['le6', 'Hero Creation'], ['5-8', 'Battle Hardening'], ['9-11', 'Berserk'], ['ge12', 'Surrender']],
    verifier: 'le texte donne « ≤6 » puis « 5-8 » : bornes à relire sur le PDF',
    drm: [[-1, 'Elite, British, Finnish (each)'], [+1, 'Broken, Inexperienced (each)'], [+1, 'French, Partisan'],
          [+2, 'Russian, Allied Minor'], [+3, 'Axis Minor, Italian'], [+4, 'Japanese']]},

  // ── A16 BATTLEFIELD INTEGRITY (p. 694).
  A16: {source: 'A16, p. 694', perteELR: 'DR Final d\'Integrity Check ≥ 12',
    drm: [[+1, 'Per Integrity Base Loss'], [+1, 'Enemy Unopposed Armor or Air Support'], [+1, 'Side has no Good Order leader'],
          ['+x', 'Leadership modifier of best Good Order leader'], [-1, 'Friendly Unopposed Armor or Air Support']],
    regain: 'DR ≤ 2 ; seuls les DRM négatifs s\'appliquent'},

  // ── A18.2 LEADER CREATION (p. 694).
  A18_2: {source: 'A18.2, p. 694',
    lignes: [['le1', '8-1'], ['2-3', '8-0'], ['4-5', '7-0'], ['6', '6+1'], ['ge7', null]],
    drm: [[-1, 'U.S., British, German'], [-1, 'vs AFV, or per odds column < 1-1'], [-1, 'Base unit had Morale Level ≥8'],
          [+1, 'Base unit had Morale Level ≤6'], [+1, 'Base unit was broken'], [+1, 'Russian, Italian, G.M.D.']]},

  // ── ELR CHART (Chapter H, p. 711). « n » : notes de bas de table.
  ELR: {source: 'ELR Chart, p. 711',
    periodes: ['-1938', '1/39-8/39', '9/39-12/40', '1/41-6/41', '7/41-12/41', '1/42-6/42', '7/42-12/42', '1/43-6/43', '7/43-12/43', '1/44-6/44', '7/44-12/44', '1945'],
    German:   [null, null, 3, 3, 4, 4, 4, 4, 4, 3, 3, 2],
    Russian:  [null, null, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4],
    American: [null, null, null, 2, 2, 2, 3, 3, 4, 3, 4, 4],
    British:  [null, null, 3, 3, 3, 3, 4, 4, 4, 4, 4, 3],
    Italian:  [null, null, 1, 1, 2, 2, 2, 1, 0, 1, 1, 1],
    Japanese: [3, 3, 3, 4, 4, 4, 4, 4, 4, {v: 4, n: 1}, {v: 4, n: 1}, {v: 4, n: 2}],
    GMD:      [{v: 2, n: 3}, {v: 1, n: 3}, {v: 1, n: 3}, {v: 1, n: 3}, {v: 1, n: 3}, {v: 1, n: 3}, {v: 1, n: 3}, {v: 1, n: 3}, {v: 1, n: 3}, 2, {v: 2, n: 4}, {v: 2, n: 4}],
    French:   [null, null, {v: 2, n: 5}, 3, 3, 2, 2, 3, 3, 3, 3, 3],
    notes: {1: '« 3 » vs Chinese', 2: '« 3 » vs British/Chinese ; « 2 » vs Russians',
            3: '+1 si la Majority Squad Type G.M.D. (E.4) est Elite',
            4: '+1 si Majority Squad Type G.M.D. Elite et/ou +1 en Birmanie',
            5: '+2 si le scénario se passe en Norvège'},
    regles: ['British : tout le Commonwealth, la France libre et les forces des pays conquis sous soutien britannique',
             'G.M.D. : NA aux Chinois rouges', 'French : la France libre utilise le # British',
             'Axis Minors : toujours deux de moins que les Allemands [EXC : Finnois, page H187]',
             'Allied Minors non italiens : toujours 3']},

  // ── H1.43 ARMOR LEADER DRM (p. 711).
  H1_43: {source: 'H1.43, p. 711', annees: ['-38', '39', '40', '41', '42', '43', '44', '45'],
    German: [null, +2, +1, 0, -1, -1, -1, 0], Russian: [null, +3, +3, +2, +1, 0, 0, -1],
    British: [null, null, +2, +1, 0, -1, -1, -1], US: [null, null, null, +3, +3, +1, -1, -1],
    Italian: [null, +3, +3, +2, +1, +1, 0, 0], 'French/Vichy': [null, null, +2, +2, +2, null, null, null],
    'Allied Minor': [null, +3, +3, +3, null, null, null, null], 'Axis Minor': [null, null, null, +2, +1, +1, 0, 0],
    Japanese: [+2, +2, +2, +2, +1, +1, 0, 0], GMD: [+3, +3, +3, +3, +3, +3, +2, +1],
    notes: ['Allied Minors après 41 et France libre : DRM British', 'Chinois rouges : NA', 'G.M.D. 1944 : -1 en Birmanie']},

  // ── OBA AVAILABILITY (Chapter H, p. 710). [module, BPV] par DR et par année.
  // M : Battalion mortar OBA (C1.22) ; R : Rocket OBA (C1.9) ; ir : peut tirer IR (E1.93) ;
  // op : OP tank possible (1.46).
  OBA_German: {source: 'German OBA Availability Chart, p. 710', annees: ['39-40', '41', '42', '43', '44-45'],
    2:  [['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['120+', 126], ['200+R', 95], ['80+M', 92, 'ir']],
    3:  [['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['120+', 126], ['80+M', 92, 'ir']],
    4:  [['150+', 158], ['150+', 158], ['150+', 158], ['150+', 158, 'op'], ['200+R', 95, 'ir op']],
    5:  [['150+', 158], ['150+', 158], ['150+', 158], ['150+', 158, 'op'], ['120+', 126]],
    6:  [['100+', 106, 'ir'], ['100+', 106, 'ir'], ['100+', 106, 'ir'], ['100+', 106, 'ir op'], ['150+', 158, 'op']],
    7:  [['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['100+', 106, 'ir op']],
    8:  [['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['80+M', 92, 'ir'], ['80+M', 92, 'ir']],
    9:  [['100+', 106, 'ir'], ['100+', 106, 'ir'], ['100+', 106, 'ir'], ['100+', 106, 'ir op'], ['150+R', 79]],
    10: [['70+', 63], ['70+', 63], ['70+', 63], ['150+R', 79], ['70+', 63]],
    11: [['70+', 63], ['70+', 63], ['150+R', 79], ['70+', 63], ['80+M', 92, 'ir']],
    12: [['70+', 63], ['150+R', 79], ['70+', 63], ['70+', 63], ['70+', 63]],
    maxBPV: [158, 158, 158, 158, 158],
    verifier: '« 200+R 95* » (44-45, DR 4) : l\'astérisque IR sur une roquette est à relire'},
  OBA_Russian: {source: 'Russian OBA Availability Chart, p. 710', annees: ['39-40', '41', '42', '43', '44-45'],
    2:  [['120+', 59], ['100+', 49], ['150+', 82], ['100+', 65], ['150+', 105]],
    3:  [['100+', 49], ['150+', 74], ['80+M', 48, 'ir'], ['150+', 98], ['150+', 105]],
    4:  [['150+', 74], ['70+', 29], ['200+R', 74], ['200+R', 88], ['200+R', 95]],
    5:  [['70+', 29], ['70+', 29], ['80+M', 48, 'ir'], ['80+M', 57, 'ir'], ['80+M', 62, 'ir']],
    6:  [['120+', 59], ['120+', 59], ['120+', 66], ['120+', 78], ['120+', 84]],
    7:  [['80+M', 43, 'ir'], ['80+M', 43, 'ir'], ['80+M', 48, 'ir'], ['80+M', 57, 'ir'], ['80+M', 62, 'ir']],
    8:  [['80+M', 43, 'ir'], ['80+M', 43, 'ir'], ['70+', 33], ['70+', 39], ['70+', 42]],
    9:  [['80+M', 43, 'ir'], ['80+M', 43, 'ir'], ['120+R', 49], ['120+R', 59], ['120+R', 63]],
    10: [['70+', 29], ['80+R', 29], ['80+R', 33], ['80+R', 39], ['80+R', 42]],
    11: [['70+', 29], ['120+R', 44], ['70+', 33], ['80+M', 57, 'ir'], ['80+M', 62, 'ir']],
    12: [['100+', 49], ['70+', 29], ['100+', 55], ['70+', 39], ['70+', 42]],
    maxBPV: [74, 74, 82, 98, 105]},

  // ── H1.82 LEADER EXCHANGE (p. 710). * : remplace un 8-0 (ou un autre leader s'il n'y a pas de 8-0) ;
  // ** : remplace un 9-0 (idem).
  H1_82: {source: 'H1.82, p. 710', DR: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    Standard: ['10-3', '10-2', '9-2', '9-1', '8-1', '8-1', '8-0', '8-0', null, null, '6+1*'],
    Finnish:  ['10-1', '10-0', '9-1', '9-0', '8-0', '8-0', null, null, null, null, '8+1*'],
    Japanese: ['10-2', '10-2', '10-1', '10-1', '10-0', '9-1', '9-1', '9-1', '9-0', null, '8+1**']},

  // ── B25.5 ENVIRONMENTAL CONDITIONS (p. 699) et drm du mois (Scenario Aid Card, p. 713).
  B25_5: {source: 'B25.5, p. 699 ; ASL Scenario Aid Card, p. 713',
    lignes: [['le0', 'Snow', -3], ['1', 'Mud', -3], ['2', 'Wet', -2], ['3', 'Moist', -1], ['4', 'Moderate', 0], ['5', 'Dry', +1], ['ge6', 'Very Dry', +2]],
    drmMois: {1: -3, 2: -3, 3: -2, 4: -1, 5: 0, 6: +1, 7: +2, 8: +2, 9: +1, 10: 0, 11: -1, 12: -2},
    // Terrain de saison (Aid Card) : Ø orchard = Hindrance 1 niveau ; P Plowed Fields ; G Grain ; O orchard = obstacle niveau 1.
    saison: {1: 'Ø', 2: 'Ø', 3: 'Ø', 4: 'P O', 5: 'P O', 6: 'G O', 7: 'G O', 8: 'G O', 9: 'G O', 10: 'O', 11: 'Ø', 12: 'Ø'}},

  // ── B25.63 WIND FORCE et B25.65 WIND CHANGE (p. 699).
  B25_63: {source: 'B25.63, p. 699', lignes: [['1-3', 'No Wind'], ['4-5', 'Mild Breeze'], ['6', 'Heavy Winds']]},
  // B25.64 : un dr donne la direction vers laquelle souffle le vent (B.8,
  // hex grain), si Mild Breeze ou Heavy Winds ; on pose le pion Wind Direction.
  B25_64: {source: 'B25.64 (fiche de Pierre, 20/12/2026)', si: ['Mild Breeze', 'Heavy Winds'], de: 'dr'},
  B25_65: {source: 'B25.65, p. 699', declencheur: 'Wind Change DR : 2 = changement ; 12 = Gusts',
    lignes: [['1', 'Direction 1 CW'], ['2', 'Direction 2 CW'], ['3', 'Direction 1 CCW'], ['4', 'Direction 2 CCW'], ['5', 'Force Increases 1'], ['6', 'Force Decreases 1']],
    note: 'Changement de direction NA sauf Mild Breeze ou Heavy Winds ; une force sous No Wind ou au-dessus de Heavy Winds devient Mild Breeze'},
  // Résumé du Wind Change DR (Aid Card, p. 713).
  WindChangeDR: {source: 'Scenario Aid Card, p. 713',
    2: 'Wind Change (B25.65)', 3: 'Hostile-Country Attacker Information (E2.4)', le3: 'Rain/Falling Snow Stops (E3.51, .71)',
    4: 'Friendly-Country Attacker Information (E2.4)', ge10: 'Gusts si Gusty (E3.4) ; Rain/Falling Snow commence ou augmente (E3.51, .71)',
    12: 'Gusts ; Burning Building(s) Collapse (B25.66)', cdr6: 'NVR Change'},

  // ── B25 KINDLING (p. 699) et B25.6 SPREADING FIRE.
  Kindling: {source: 'B25.11, p. 699', 'Wooden Building/Rubble': 7, 'Stone Building/Rubble': 8, 'Brush, Woods, Vineyards': 9, Grain: 10, 'Orchards, Olive Groves': 11, 'Cactus Patch': 12,
    drm: {'Fortified Bldg': -1, Leadership: '-x', 'EC DRM': 'NA (Wooden/Stone)'}},
  B25_6: {source: 'B25.6, p. 699',
    spread: [['ge10', 'Cactus Patch'], ['ge9', 'Stone Building/Rubble, Orchard, Olive Groves'], ['ge8', 'Wooden Building/Rubble, Woods Road'], ['ge7', 'Woods'], ['ge6', 'Grain, Brush, Vineyards']],
    drm: [[+1, 'to higher elevation'], [-1, 'to lower elevation'], [-2, 'not directly attached'], [-1, 'to Fortified Building'], ['+x', 'EC DRM'], ['+y', 'Wind Direction if Mild']]},

  // ── E3 DYO TEMPERATE WEATHER CHART (p. 705). Colonnes : mars-mai, juin-août, sept-nov, déc-fév.
  E3: {source: 'E3 DYO Temperate Weather Chart, p. 705', saisons: ['3-5', '6-8', '9-11', '12-2'],
    // DR 2, déc.-fév. : « Clear & Gusty » dans le texte de E3, « Gusty » dans
    // le résumé de l'annexe 7 ; on retient E3 (Pierre, 20/12/2026).
    2:  ['Mud', 'Overcast', 'Fog/Mist', 'Clear & Gusty'],
    3:  ['Mud', 'Clear & Gusty', 'Clear & Gusty', 'Overcast'],
    4:  ['Clear & Gusty', 'Fog/Mist', 'Mud', 'Mud & Overcast'],
    5:  ['Overcast', 'Overcast', 'Overcast', 'Clear & Gusty'],
    6:  ['Clear', 'Clear', 'Clear', 'Snow'],
    7:  ['Clear & Gusty', 'Clear', 'Clear', 'Clear'],
    8:  ['Clear', 'Clear', 'Clear', 'Clear & Gusty'],
    9:  ['Fog/Mist', 'Clear', 'Clear & Gusty', 'Snow'],
    10: ['Mud', 'Clear & Gusty', 'Mud', 'Snow'],
    11: ['Mud & Overcast', 'Mud', 'Mud & Overcast', 'Snow'],
    12: ['Snow*', 'Mud & Overcast', 'Snow*', 'Snow'],
    note: '* Mars et novembre seulement ; sinon Overcast',
    relu: 'cases relues par Pierre sur E3 (fiche du 20/12/2026)'},
  // Fog/Mist (E3.3) : dr 1-5 Mist, 6 Fog ; EC Moist d'office, sans jet.
  E3_3: {source: 'E3.3 (fiche de Pierre, 20/12/2026)', lignes: [['1-5', 'Mist'], ['6', 'Fog']], ec: 'Moist'},
  E3_7: {source: 'E3.7 DYO Snow Chart, p. 705',
    lignes: [['0-1', 'Falling Snow'], ['2', 'Ground Snow'], ['3', 'Ground Snow & Falling Snow'], ['4', 'Deep Snow'], ['5', 'Deep Snow & Falling Snow'], ['6', 'Deep Snow & Drifts'], ['7', 'Extreme Winter (autre dr ; E3.74)']],
    drm: {'Dec-Feb': +1, 'Mar, Nov': -1}},
  E3_31: {source: 'E3.31 Fog Level, p. 705',
    lignes: [['1', 'Level -1 and lower'], ['2', 'Level 0 and lower'], ['3', 'Level 1 and lower'], ['4', 'Level 2 and lower'], ['5', 'Level 3 and lower'], ['6', 'Level 4 and lower']]},
  E3_311: {source: 'E3.311 Fog Density, p. 705', lignes: [['1', +1], ['2-3', +2], ['4-6', +3]]},

  // ── A12.152 SEARCHING et A12.122 CONCEALMENT drm (p. 693).
  A12_152: {source: 'A12.152, p. 693', resultat: 'dr = nombre d\'hexagones qui ne peuvent PAS être fouillés',
    drm: [[-1, 'Per Stealthy Searching unit'], [-1, 'Per HS equivalent > one HS Searching'], ['+x', 'Leadership factor of best participating leader'],
          [+1, 'Per Lax or CX Searching unit (per each condition)'], [+2, 'vs Japanese [EXC: vs building/rubble only] (G1.63)']],
    casualties: 'A12.154 : dr ≤ 1 = résultat K de l\'IFT'},
  A12_122: {source: 'A12.122, p. 693', reussite: 'dr Final ≤ 5',
    drm: [['+X', 'US# de l\'unité ou de son Gun/cheval'], ['+Z', 'Leadership du meilleur leader dans la Location (sauf s\'il est seul)'], [+1, 'Lax'],
          ['-Y', 'TEM et Hindrance DRM de l\'hex occupé (TEM de côté d\'hex NA)'], [-1, 'Stealthy'], [-2, 'Japanese (G1.63)']]},

  // ── B24.11 RUBBLE et B24.7 CLEARANCE (p. 699).
  B24_11: {source: 'B24.11, p. 699', rubble: 'HE ≥ 70mm avec KIA original : dr ≤ # KIA original = Rubble ; drm +1 bâtiment de pierre',
    effondrement: 'Niveaux inférieurs : 2e dr Final ≥ 6 ; drm +1 par niveau (non toit) au-dessus du rubble',
    chute: 'Falling Rubble (B24.12) : dr coloré Final ≥ 7 = Spread, dr blanc = direction ; drm coloré +1 par niveau au-dessus du sol'},
  B24_7: {source: 'B24.7, p. 699', reussite: 'DR Final ≤ 2',
    drm: [[-1, 'Clearance attempt by Squad'], [-1, 'Per extra HS/Crew (-2 per extra squad) or Hero*'], ['+y', 'leadership DRM of one leader (unless alone)'],
          [-2, 'Per Sapper Squad* (-1 per Sapper HS)'], [-5, 'Per bulldozer@'], ['+x', 'Labor Status DRM'], ['+z', 'EC DRM (B25.5)†']],
    notes: {'*': 'vs Mine/Set DC/Wire seulement', '@': 'vs Rubble/Flame/Roadblock', '†': 'Flame seulement'}},

  // ── A22.6 MOLOTOV CHECK (p. 696).
  A22_6: {source: 'A22.6, p. 696', reussite: 'dr ≤ 3', drm: {'HS/Crew': +1, SMC: +2, CX: +1, 'vs non-AFV': +1}},

  // ── D8.3 BOG REMOVAL (p. 703) et D2.5 ESB.
  D8_3: {source: 'D8.3, p. 703', lignes: [['1-4', 'Freed'], ['5', 'Mired'], ['6-7', 'Immobilized']], drm: {Mired: +1, 'CE AFV Assistance': -1}},
  D2_5: {source: 'D2.5, p. 703', breakdown: 'DR + gain MP + DRM ESB ≥ 12 ; gain ≤ 1/4 MP (FRD)',
    drmNation: {0: 'U.S. (a), Czech. (t)', 1: 'Russian (r), all Chinese', 2: 'British (b), German (g)', 3: 'French (f), Italian (i), autres'}},

  // ── A26.2 VICTORY POINTS (p. 694), résumé.
  A26_2: {source: 'A26.2-.23, p. 694',
    Squad: 2, Crew: 2, HalfSquad: 1, Leader: '1 + 1 par modificateur de leadership négatif', Gun: 2, Airplane: 2,
    Vehicle: '1 + 1 MA fonctionnelle + 1 par multiple de 5 AF (FRU) de l\'AF le plus fort + PRC'},
};
if(typeof module !== 'undefined') module.exports = ASL_TABLES;
