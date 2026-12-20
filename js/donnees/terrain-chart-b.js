// ═══════════════════════════════════════════════════════════════
// TERRAIN CHART DU CHAPTER B (eASLRB v3.15), lignes 1 à 37 et D10
// Transcrite d'une capture d'écran de l'eASLRB fournie par Pierre
// (20/12/2026), sans rien ajouter. Colonnes du chart : terrain (n° de
// règle B), Sample Hex, LOS, TEM. « ■ » est repris tel quel. Une case
// cachée sur la capture vaut null et porte « masque ».
// Deux marques du chart sur le nom du terrain :
// - rouge : le nom est écrit en rouge ;
// - souligne : le nom est souligné (en tout ou en partie).
// Laquelle des deux désigne le Concealment Terrain est à confirmer
// (sasl/analyses/DOUTES.md, étape 5).
// ═══════════════════════════════════════════════════════════════
const TERRAIN_CHART_B = [
  {regle: '1', nom: 'Open Ground', hex: '1B1', los: '—', tem: 'FFMO: -1*'},
  {regle: '2', nom: 'Shellholes', hex: '2U6', los: '—', tem: '+1 ©*'},
  {regle: '3', nom: 'Road', hex: '1Y10/1Z8', los: '—', tem: 'DOT*'},
  {regle: '4', nom: 'Sunken Road', hex: '14T3', los: 'Depression', tem: 'FFMO: -1*'},
  {regle: '5', nom: 'Elevated Road', hex: '13L5', los: 'Level-One', tem: 'FFMO: -1*'},
  {regle: '6', nom: 'Bridge', hex: '5Y8', los: 'Hindrance', tem: 'FFMO: -1*/+1'},
  {regle: '7', nom: 'Runway', hex: '14M6', los: '—', tem: '-1*'},
  {regle: '8', nom: 'Sewer', hex: '1D5/1E4', los: '—*', tem: '-2/NA'},
  {regle: '9', nom: 'Wall', hex: '2H1/2I1', los: 'Half-Level', tem: '+2/+1 ©'},
  {regle: '9', nom: 'Hedge', hex: '2T1/2U2', los: 'Half-Level', tem: '+1/0 ©'},
  {regle: '9.5', nom: 'Bocage', hex: '2T1/2U2', los: 'Level-One', tem: '+2/+1 ©'},
  {regle: '9.6', nom: 'Hillside Wall/Hedge', hex: '25X4-X5/25U3-U4', los: 'Half-Level', tem: '+2 or +1* © /+1 or 0* ©'},
  {regle: '9.7', nom: 'Cactus Hedge', hex: 'SSR', los: 'Half-Level', tem: '+1/0 ©'},
  {regle: '10', nom: 'Hill', hex: '2E8', los: '1-4 Levels', tem: 'DOT*'},
  {regle: '11', nom: 'Cliff', hex: '2W5/2V4', los: '—', tem: '-2/NA*'},
  {regle: '12', nom: 'Brush', hex: '12AA10', los: 'Hindrance', tem: '0', rouge: true},
  {regle: '12.7', nom: 'Vineyard', hex: 'SSR', los: '■ Hindrance', tem: '0', rouge: true},
  {regle: '13', nom: 'Woods', hex: '1C9', los: 'Level-One', tem: '+1/-1', rouge: true, souligne: true},
  {regle: '14', nom: 'Orchard', hex: '6F5', los: '■ Level-One* or Hindrance**', tem: '0', rouge: true},
  {regle: '14.7', nom: 'Cactus Patch*', hex: 'SSR', los: '■ Half-Level', tem: '+1', rouge: true},
  {regle: '14.8', nom: 'Olive Grove*', hex: 'SSR', los: '■ Level-One** or Hindrance', tem: '+1', rouge: true},
  {regle: '15', nom: 'Grain', hex: '3K9', los: 'Hindrance*', tem: '0', rouge: true},
  // « Marsh » en rouge, « [Mudflat] » en noir.
  {regle: '16', nom: 'Marsh [Mudflat]', hex: '7G2', los: 'Hindrance', tem: '0*', rouge: true},
  {regle: '17', nom: 'Crag', hex: '15X9', los: '■ Hindrance', tem: '+1'},
  {regle: '18', nom: 'Graveyard', hex: '12W4', los: '■ Hindrance', tem: '+1'},
  {regle: '19', nom: 'Gully', hex: '5Y3', los: 'Depression', tem: 'DOT'},
  {regle: '20', nom: 'Stream', hex: '13N6', los: 'Depression', tem: 'DOT'},
  {regle: '21', nom: 'Water Obstacle', hex: '7E2', los: 'Level -1', tem: 'FFMO: -1*'},
  {regle: '22', nom: 'Valley', hex: '24P8', los: 'Level -1', tem: 'DOT'},
  {regle: '23', nom: 'Wooden Building', hex: '1C7', los: '1-3½ Levels', tem: '+2(+1*)', rouge: true, souligne: true},
  {regle: '23', nom: 'Stone Building', hex: '1J2', los: '1-3½ Levels', tem: '+3(+1*)', rouge: true, souligne: true},
  {regle: '24', nom: 'Rubble', hex: 'Counter', los: '■ Half-Level', tem: '+2 or +3*', rouge: true},
  {regle: '25', nom: 'Fire (Blaze)', hex: 'Counter', los: '■ Smoke', tem: 'DOT*'},
  {regle: '26', nom: 'Wire', hex: 'Counter', los: '—', tem: 'DOT'},
  // « [Trench] » souligné, en noir.
  {regle: '27', nom: 'Entrenchment [Trench]', hex: 'Counter', los: '—', tem: '+2/+4 ©', souligne: true},
  {regle: '28', nom: 'Minefield', hex: 'Recorded', los: '—', tem: 'DOT*'},
  {regle: '29', nom: 'Roadblock', hex: 'Counter', los: 'Half-Level', tem: '+2/+1'},
  {regle: '30', nom: 'Pillbox', hex: 'Counter', los: '—', tem: 'LOS*', rouge: true, souligne: true},
  {regle: '32', nom: 'Railroads (GLRR/EmRR/ElRR/SuRR)', hex: 'Overlays', los: '—/Half-Level/Level-One/Depression', tem: 'FFMO: -1*'},
  {regle: '32.5', nom: 'Rail Cars', hex: 'Overlays/Counter', los: 'Level-One/■ Level-One*', tem: '+2', rouge: true},
  {regle: '32.57', nom: 'Wrecked Rail Cars', hex: 'Counter', los: '■ Half-Level', tem: '+2', rouge: true},
  // « Stream- » souligné en noir, « Woods » souligné en rouge.
  {regle: '33', nom: 'Stream-Woods', hex: '47F6', los: 'Level-One [—]', tem: '+1/-1* [FFMO: -1]', rouge: true, souligne: true},
  {regle: '33', nom: 'Stream-Brush', hex: 'StMM11', los: 'Hindrance [—]', tem: '0* [FFMO: -1]', rouge: true},
  {regle: '33', nom: 'Stream-Orchard', hex: 'StLL14', los: 'Level-One* or Hindrance** [—]', tem: null, rouge: true,
   masque: 'TEM : « 0*** » lisible, la suite « [FF… » cachée'},
  // « [Tower Location] » souligné, en noir.
  {regle: '34', nom: 'Tower hex [Tower Location]', hex: 'PB C9', los: 'SSR', tem: null, souligne: true,
   masque: 'TEM : « DO… [0*… » caché en partie'},
  {regle: '35', nom: 'Light Woods', hex: 'SSR', los: 'Level-One* or +2 Hindrance', tem: null, rouge: true, souligne: true,
   masque: 'TEM : « +1/-… » caché en partie'},
  {regle: '36', nom: 'PFZ Vineyard', hex: 'Counter', los: '■ Hindrance', tem: '0', rouge: true},
  {regle: '36', nom: 'PFZ Open Ground', hex: 'Counter', los: '—', tem: 'FFMO: -1*'},
  {regle: '37', nom: 'Debris', hex: 'Counter', los: '■ Hindrance', tem: '+1', rouge: true,
   masque: 'nom en partie caché ; souligné ou non : illisible'},
  {regle: 'D10', nom: 'Wreck', hex: 'Counter', los: '■ Hindrance', tem: '+1 ©'}
];
if(typeof module === 'object' && module.exports) module.exports = TERRAIN_CHART_B;
