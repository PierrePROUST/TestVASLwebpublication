// Génère sasl/donnees/sasl-terrain.js : pour chaque board que la table A9 de
// SASL peut tirer, les cours d'eau (13.4) et les ponts d'un hex (13.5),
// lus dans les données LOS de VASL (LOSData de l'archive du board,
// terrainTypes de SharedBoardMetadata.xml) par le moteur LOS de VASLweb,
// qui est le portage de celui de VASL.
//
// Usage : servir le dépôt (python3 -m http.server 8765), puis
//   node sasl/outils/sasl-terrain.js [http://localhost:8765]
// Le navigateur (Playwright) charge VASLweb.html et lit chaque board.
const fs = require('fs'), path = require('path');
const {chromium} = require('playwright');
const {SASL_TABLES: T} = require('../donnees/sasl-tables.js');
const S = require('../js/sasl-moteur.js');

const base = process.argv[2] || 'http://localhost:8765';
const noms = new Set();
for(const [col, cases] of Object.entries(T.A9)){
  if(['exposants', 'renvois', 'source'].includes(col)) continue;
  for(const c of Object.values(cases))
    for(const x of Array.isArray(c) ? c.map(y => y[1]) : [c]) noms.add(S.nomBoardVASL(x));
}
for(const b of T.A9a.boards) noms.add(S.nomBoardVASL(b));

(async () => {
  const nav = await chromium.launch();
  const pg = await nav.newPage();
  await pg.goto(base + '/VASLweb.html');
  await pg.waitForFunction(() => typeof construireCarteLOS === 'function');
  const res = await pg.evaluate(async noms => {
    const out = {};
    const xml = await textePartage();
    for(const nom of noms){
      await chargerGeoBoard(nom);
      const m = await construireCarteLOS([{name: nom, px: 0, py: 0, zoom: 1, reversed: false, crop: null}], xml, _archive);
      const cours = [], ponts = [], cachettes = {};
      const H = m.getHexGrid().map(c => c.length);
      const grille = {config: m.getMapConfiguration(), largeur: H.length, hauteurs: [H[0], H[1]]};
      if(H.some((h, i) => h !== H[i % 2])) throw new Error(`board ${nom} : colonnes irrégulières ${H}`);
      const C = SASL_CONCEALMENT;
      for(const col of m.getHexGrid()) for(const h of col){
        if(!h) continue;
        const t = h.centerLocation.getTerrain();
        const ligne = t && !C.exclusVASL.includes(t.getName()) ? C.lignes[_ligneTerrain(t)] : null;
        if(ligne) (cachettes[ligne] = cachettes[ligne] || []).push(h.getName());
        const dep = h.centerLocation.getDepressionTerrain();
        if(dep && /Stream/.test(dep.getName())) cours.push(h.getName());
        if(h.hasBridge()){
          const sous = h.getDepressionTerrainHex();
          ponts.push({hex: h.getName(), terrain: h.getBridge().terrain.getName(), sur: sous ? sous.getName() : null});
        }
      }
      for(const k of Object.keys(cachettes)) cachettes[k] = cachettes[k].join(' ');
      out[nom] = {cours, ponts, grille, cachettes};
    }
    return out;
  }, [...noms].sort());
  await nav.close();
  const lignes = Object.entries(res).map(([n, x]) => `  '${n}': ${JSON.stringify(x)}`);
  const sortie = `// GÉNÉRÉ par sasl/outils/sasl-terrain.js — ne pas modifier à la main.
// Boards de A9 et A9a : hexes de cours d'eau (terrain de dépression
// « … Stream » au centre de l'hex) et ponts d'un hex (terrain BRIDGE), lus
// dans les données LOS de VASL (LOSData de chaque board, terrainTypes de
// SharedBoardMetadata.xml).
// grille : configuration de la grille de VASL, nombre de colonnes, nombre
// d'hexes des colonnes paires (A, C…) et impaires (B, D…).
// cachettes : hexes dont le terrain du centre est du Concealment Terrain
// (SASL_CONCEALMENT, sasl/donnees/sasl-tables.js), par ligne du chart B.
const SASL_TERRAIN = {
${lignes.join(',\n')}
};
if(typeof module !== 'undefined') module.exports = {SASL_TERRAIN};
`;
  fs.writeFileSync(path.join(__dirname, '../donnees/sasl-terrain.js'), sortie);
  console.log(`${Object.keys(res).length} boards écrits dans sasl/donnees/sasl-terrain.js`);
})();
