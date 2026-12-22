// ═══════════════════════════════════════════════════════════════
// OB SASL du Chapitre S (compagnie FRIENDLY de la campagne)
// Source : SASL Chapitre S, règles 15.1, 17.74, 17.81-.84, 18.1-.5
// (transcription relue sur le scan, « SASL Chapitre S mis en page.pdf »,
// pages S29-S30). Rien d'inventé : chaque entrée porte sa règle.
// Bornes de ligne : comme sasl-tables.js — 'le0' = ≤ 0, 'ge7' = ≥ 7.
// ═══════════════════════════════════════════════════════════════
const SASL_OB = {

  // 15.1 : hors campagne, le FRIENDLY achète 130 BPV de MMC d'infanterie
  // (méthode DYO du Chapitre H, règles H1.2-.26, H1.28, H1.74-.83).
  // masques : squads que le panneau cache d'abord (peu de sens en 1939,
  // choix de Pierre) ; la case « Tous les squads » les montre.
  achatHorsCampagne: {source: 'S15.1', bpv: 130, masques: ['5-4-8', '5-3-7'],
    regles: ['H1.2-.26', 'H1.28', 'H1.74-.83'],
    note: 'MMC d\'infanterie seulement ; véhicules et Guns FRIENDLY seulement par MSR ou RE'},

  // 18.5 CG COMPANY OBs. « us » : [US# à plein effectif, US# à 70 % (FRD)] (17.9, 18.21).
  // « de »/« a » : mois inclus, au format AAAA-MM. « n » : nombre de pions.
  // Les 1-2-7 / 1-2-6 sont des SW Teams (17.14) ; les HS listés sont des équipes de MG (17.13).
  compagnies: {
    German: [
      {nom: 'GERMAN INFANTRY COMPANY', de: '1939-01', a: '1943-08', us: [55, 38], source: 'S18.5',
       unites: [['Leader', 3], ['4-6-7', 12], ['2-4-7', 2], ['1-2-7', 6], ['HMG', 1], ['MMG', 1], ['LMG', 4], ['50mm MTR', 3], ['ATR', 3]]},
      {nom: 'GERMAN INFANTRY COMPANY', de: '1943-09', a: '1945-12', us: [42, 29], source: 'S18.5',
       unites: [['Leader', 3], ['4-6-7', 9], ['2-4-7', 2], ['1-2-7', 2], ['2-2-8', 2], ['HMG', 1], ['MMG', 1], ['LMG', 4], ['PSK', 2], ['81mm MTR', 2]],
       note: 'Panzerfausts disponibles à partir d\'octobre 1943 (C13.3)'}],
    Russian: [
      {nom: 'RUSSIAN RIFLE COMPANY', de: '1939-01', a: '1941-11', us: [50, 35], source: 'S18.5',
       unites: [['Leader', 2], ['4-4-7', 12], ['2-3-7', 2], ['1-2-7', 4], ['HMG', 1], ['MMG', 1], ['LMG', 4], ['50mm MTR', 2], ['ATR', 2]]},
      {nom: 'RUSSIAN RIFLE COMPANY', de: '1941-12', a: '1942-06', us: [35, 24], source: 'S18.5',
       unites: [['Leader', 2], ['4-4-7', 9], ['2-3-7', 1], ['1-2-7', 2], ['MMG', 1], ['LMG', 4], ['50mm MTR', 1], ['ATR', 1]]},
      {nom: 'RUSSIAN RIFLE COMPANY', de: '1942-07', a: '1942-11', us: [50, 35], source: 'S18.5',
       unites: [['Leader', 2], ['4-4-7', 12], ['2-3-7', 1], ['1-2-7', 5], ['MMG', 1], ['LMG', 4], ['50mm MTR', 3], ['ATR', 2]]},
      {nom: 'RUSSIAN RIFLE COMPANY', de: '1942-12', a: '1945-12', us: [48, 33], source: 'S18.5',
       unites: [['Leader', 2], ['4-4-7', 12], ['2-3-7', 1], ['1-2-7', 4], ['HMG', 1], ['LMG', 4], ['50mm MTR', 2], ['ATR', 2]],
       // Statut Guards : ≥ 60 % des US# des MMC retenus sont elite ET score CG VP positif (17.51).
       guards: {condition: '≥ 60 % des US# des MMC Retained elite et CG VP positif (17.51) ; pour le reste de la CG',
         remplace: {'2-3-7': ['2-4-8', 2], HMG: ['HMG', 2]},
         remplacementMMC: {'4-4-7': '4-5-8', '4-2-6': '4-4-7'}}}],
    US: [
      {nom: 'U.S. RIFLE COMPANY', de: '1942-11', a: '1945-12', us: [48, 33], source: 'S18.5',
       unites: [['Leader', 3], ['6-6-6', 9], ['3-4-6', 3], ['1-2-6', 6], ['50 Cal. HMG', 1], ['MMG', 2], ['M2 60mm MTR', 3], ['BAZ', 3]],
       note: 'Chaque bazooka Retained est échangé d\'office contre le dernier modèle disponible'}]},

  // 17.14 / 17.141 : un SW Team par ATR/Lt MTR/PSK/BAZ de l'OB ; seul tireur sans pénalité de non-qualifié.
  swTeam: {source: 'S17.14, 17.141', pions: ['1-2-7', '1-2-6'], armes: ['ATR', 'Lt MTR', 'PSK', 'BAZ']},

  // 17.81 / 18.3 COMPANY LEADER TYPE : un dr par leader de l'OB de départ, et par leader manquant.
  // Relancer si le leader n'est pas dans le stock de pions.
  leader: {source: 'S17.81, 18.3',
    lignes: [['le0', '9-2'], ['1', '9-1'], ['2-3', '8-1'], ['4-5', '8-0'], ['6', '7-0'], ['ge7', '6+1']],
    drm: {Russian: [{date: '1945', drm: -1}, {date: '1941-1942-09', drm: +1}, {date: '1939-1940', drm: +2}],
          German: [{date: '1939-1942', drm: -1}, {date: '1944-08-1945', drm: +1}],
          US: [{date: 'avant 1943-08', drm: +1}],
          generique: [{si: 'Majority Squad Type de la compagnie elite', drm: -1}, {si: 'Majority Squad Type conscript/green', drm: +1}]},
    // * Russes avant 11/42 sans Commissar Retained : un 8-1 tout juste tiré peut devenir un
    // Commissar 10-0 (un 8-0 : un 9-0) sur un DR Final suivant ≤ 3 ; DRM -1 par squad Conscript Retained.
    commissar: {si: 'Russian avant 1942-11, aucun Commissar Retained', '8-1': '10-0 Commissar', '8-0': '9-0 Commissar',
      reussite: 'DR Final ≤ 3', drm: {'par squad Conscript Retained': -1}}},

  // 17.82 SQUAD REPLACEMENT TABLE : résultat = nombre de squads/HS de remplacement.
  remplacementSquads: {source: 'S17.82',
    lignes: [['le0', 4], ['1', 3], ['2-3', 2], ['4-5', 1], ['ge6', 0]],
    drm: {'par squad entière (au-delà d\'une) manquante à l\'OB plein pour la date de la prochaine mission': -1}},

  // 17.821 LINE COMPANY MMC-TYPE REPLACEMENT : un dr par MMC reçu.
  typeRemplacement: {source: 'S17.821',
    lignes: [['le0', 'Elite'], ['1-4', 'First Line'], ['5', 'Second Line'], ['ge6', 'Conscript/Green']],
    notes: {Elite: 'le type que deviendrait un MMC listé de l\'OB en Battle Hardening',
            'First Line': 'le même type que celui de l\'OB de la compagnie',
            'Second Line': 'Conscript ou Green (selon la nationalité) si pas de Second Line'},
    drm: {commun: [{si: '≥ 50 % des US# du personnel de l\'OB actuel est elite', drm: -1},
                   {si: 'compagnie de type « Elite » (Paratrooper, SS, Guards, Ranger…)', drm: -2}],
          Russian: [{date: '1944-06-1945', drm: -1}, {date: '1939 ou 1942', drm: +1}, {date: '1941', drm: +2}],
          German: [{date: '1939-1941', drm: -2}, {date: '1942', drm: -1}, {date: '1945', drm: +1}],
          US: [{date: '1945', drm: -1}, {date: '1942-1943', drm: +1}]}},

  // 17.83-.84 : SW Team et armes.
  remplacementSWTeam: {source: 'S17.83', reussite: 'dr original ≤ 4', exc: 'pas de remplacement si l\'arme n\'est plus dans l\'OB actuel'},
  remplacementArmes: {source: 'S17.84', reussite: 'dr original ≤ 4 par arme manquante',
    note: 'ATR/MTR/PSK/BAZ remplacé sans SW Team Retained : un SW Team arrive avec'},

  // 17.74 SQUAD SEASONING : résultat = nombre de MMC non elite qui font un Battle Hardening.
  seasoning: {source: 'S17.74',
    lignes: [['le2', 2], ['3-4', 1], ['ge5', 0]],
    drm: [{si: 'FRIENDLY a gagné la dernière mission', drm: -1}, {si: 'par héros éliminé à cette étape', drm: -1},
          {si: 'score CG VP négatif (17.51)', drm: +1}, {si: 'FRIENDLY s\'est retiré à la dernière mission [EXC : RE FRIENDLY 74]', drm: +2}],
    exc: 'un 4-2-6 russe Directly Attached passe toujours 4-4-7, jamais 5-2-7'},

  // 17.73 PROMOTION : dr ≤ 4 (drm = DRM de leadership du leader, inversé) ; rétrogradation sur dr ≥ 4 après un retrait.
  promotion: {source: 'S17.73', reussite: 'dr Final ≤ 4', drm: 'DRM de leadership du leader, signe inversé'},
  retrogradation: {source: 'S17.73', si: 'mission perdue par retrait (12.5) [EXC : RE FRIENDLY 74]', echec: 'dr ≥ 4'},

  // 17.621 blessures : dr ≤ 4, le SMC guérit (≤ 2 en CG hebdomadaire).
  blessures: {source: 'S17.621', gueri: 'dr ≤ 4', gueriHebdo: 'dr ≤ 2'},

  // 17.9 REST & REFIT : compagnie < 70 % (FRD) de ses US# à plein → mission suivante sautée, -1 CG VP par mois sauté.
  restRefit: {source: 'S17.9', seuil: 0.7, perteCGVP: 1},
};
if(typeof module !== 'undefined') module.exports = SASL_OB;
