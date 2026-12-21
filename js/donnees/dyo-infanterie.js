// ═══════════════════════════════════════════════════════════════
// ACHAT D'INFANTERIE DYO (Chapter H) — données ASL de VASLweb ; l'ajout SASL
// s'en sert pour l'achat de son OB (S15.1)
// Sources, dans le dépôt :
// - docs/regles_achat_infanterie_DYO_H1.md : BPV des MMC (A./G. National
//   Capabilities Chart, eASLRB p. 109), règles H1.1-.29, H1.74 ;
// - analyses/tables_ob_chapitre_H.md : German SW Allotment Chart (H1.83) ;
// - eASLRB Chapter H, H1.8-.82 : LG, qualité des leaders, Leader Exchange.
// Rien d'inventé. Options d'achat (H1.22-.26) : voir regles.options.
// ═══════════════════════════════════════════════════════════════
const DYO_INFANTERIE = {
  // classe : 'E' élite, '1' 1st Line, '2' 2nd Line, 'C' conscript.
  German: {source: 'A./G. National Capabilities Chart (docs/regles_achat_infanterie_DYO_H1.md)',
    squads: [
      {classe: 'E', squad: '8-3-8', bpv: 16, hs: '3-3-8', bpvHS: 6},
      {classe: 'E', squad: '4-6-8', bpv: 13, hs: '2-4-8', bpvHS: 5},
      {classe: 'E', squad: '5-4-8', bpv: 13, hs: '2-3-8', bpvHS: 5},
      {classe: '1', squad: '4-6-7', bpv: 10, hs: '2-4-7', bpvHS: 4},
      {classe: '2', squad: '5-3-7', bpv: 9,  hs: '2-3-7', bpvHS: 3},
      {classe: '2', squad: '4-4-7', bpv: 7,  hs: '2-3-7', bpvHS: 3},
      {classe: 'C', squad: '4-3-6', bpv: 5,  hs: '2-3-6', bpvHS: 2}],
    // H1.8 : Leadership Generation factor du A25 National Capabilities
    // Chart ; l'exemple de H1.8 le confirme (« The German player's LG
    // factor is 4 »).
    lg: 4,
    // H1.83 : nombre d'Équivalent squads pour une SW, par période.
    // FT et DC : nombre d'Équivalent squads d'Assault Engineers pour une SW.
    sw: {source: 'German SW Allotment Chart, H1.83 (analyses/tables_ob_chapitre_H.md)',
      periodes: [
        {de: '1939-01', a: '1942-12', LMG: 6, MMG: 10, HMG: 15, ATR: 6, 'LT. MTR': 6},
        {de: '1943-01', a: '1943-12', LMG: 5, MMG: 9, HMG: 13, ATR: 6, 'LT. MTR': 9, PSK: 12}],
      genie: {FT: 2, DC: 1}}},
  regles: {
    maxParType: 26,           // H1.11
    maxHSParType: 1,          // H1.212
    // H1.22-.26 : Assault Engineers × 2 (élite), Sapper × 1,5 (toute classe,
    // ni HS ni crew), Commando × 1,5 (élite), FRU ; MOL +1 par MMC (tout le
    // camp) ; toutes les multiplications avant les additions.
    options: {ae: {x: 2, elite: true}, sapper: {x: 1.5, squad: true}, commando: {x: 1.5, elite: true}, mol: 1},
    // H1.74 : équivalence. Élite × 4/3 (FRD), conscrit × 2/3 (FRU), ligne × 1.
    // Les HS et les crews ne comptent pas (H1.212).
    equivalence: {E: [4, 3, 'FRD'], '1': [1, 1, ''], '2': [1, 1, ''], C: [2, 3, 'FRU']},
    // H1.8 : leaders = Équivalent squads ÷ LG (A25) ; reste → un 7-0.
    leaders: 'H1.8 : Équivalent squads ÷ LG (A25) ; un reste fractionnaire donne un 7-0',
    // H1.81 : base de 8-0, chaque qualité moins nombreuse que la précédente ;
    // un 10-3 ne vient que du Leader Exchange DR (un 7-0 le remplace).
    echelle: ['8-0', '8-1', '9-1', '9-2', '10-2', '10-3'],
    // Ordre de qualité pour « un meilleur leader » (1.82).
    qualite: ['7-0', '8-0', '8-1', '9-1', '9-2', '10-1', '10-2', '10-3'],
    // H1.82 LEADER EXCHANGE TABLE (hors Finnois et Japonais) : DR → leader ;
    // null : sans effet ; '6+1' : un 8-0 échangé contre un 6+1.
    echange: [[2, '10-3'], [3, '10-2'], [4, '9-2'], [5, '9-1'], [6, '8-1'], [7, '8-1'], [8, '8-0'], [9, '8-0'],
              [10, null], [11, null], [12, '6+1']]}
};
if(typeof module !== 'undefined') module.exports = DYO_INFANTERIE;
