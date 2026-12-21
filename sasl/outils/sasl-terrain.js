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
  const rivieres = T.A9a.boards.map(S.nomBoardVASL);
  const res = await pg.evaluate(async ([noms, rivieres]) => {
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
      // S4.1a-d : bâtiments (Locations au sol et en étage, sans toit ni
      // cave), décombres, lumberyards, bois/broussailles et leurs liens.
      const BOIS = ['Woods', 'Forest', 'Pine Woods', 'Light Woods', 'Brush'];
      const estBois = t => !!t && BOIS.includes(t.getName());
      const batiments = [], decombres = [], lumberyards = [], bois = [], depressions = [], niveaux = [];
      const liensBat = [], murs = [], liensBois = [], boisBord = {haut: [], bas: [], gauche: [], droite: []};
      const pt = (a, b, k) => ({x: Math.trunc(a.x + (b.x - a.x) * k), y: Math.trunc(a.y + (b.y - a.y) * k)});
      const lire = p => m.onMap(p.x, p.y) ? m.getGridTerrain(p.x, p.y) : null;
      // Le dessin du bois passe le côté d'hex : les points du milieu du
      // côté et un peu de part et d'autre (murs et haies ignorés) sont
      // tous du bois ou des broussailles.
      const traverse = pts => {
        const ts = pts.map(lire).filter(t => t && !t.isHexsideTerrain());
        return ts.length > 0 && ts.every(estBois);
      };
      const W = m.getHexGrid().length;
      for(const col of m.getHexGrid()) for(const h of col){
        if(!h) continue;
        const c = h.centerLocation, t = c.getTerrain(), n = t.getName(), nom = h.getName();
        if(t.isBuilding()){
          let k = 1;
          for(let l = c.getUpLocation(); l; l = l.getUpLocation()) if(!l.getTerrain().isRooftop()) k++;
          batiments.push(k > 1 ? `${nom}:${k}` : nom);
        }
        if(/Rubble/.test(n)) decombres.push(nom);
        if(n === 'Lumberyard') lumberyards.push(nom);
        if(c.getDepressionTerrain()) depressions.push(nom);
        if(h.getBaseLevelofHex()) niveaux.push(`${nom}:${h.getBaseLevelofHex()}`);
        for(let x = 0; x < 6; x++){
          const a = m.getAdjacentHex(h, x), e = h.getHexsideLocation(x).getEdgeCenterPoint(), cA = h.getHexCenter();
          if(!a){
            if(estBois(t) && e && traverse([e, pt(e, cA, 0.15)])){
              const bord = x === 0 ? 'haut' : x === 3 ? 'bas' : x === 1 || x === 2 ? (h.getColumnNumber() === W - 1 ? 'droite' : null)
                : (h.getColumnNumber() === 0 ? 'gauche' : null);
              if(bord && !boisBord[bord].includes(nom)) boisBord[bord].push(nom);
            }
            continue;
          }
          // Chaque lien une fois, depuis l'hex de plus petit indice.
          if(a.getColumnNumber() < h.getColumnNumber() || a.getColumnNumber() === h.getColumnNumber() && a.getRowNumber() < h.getRowNumber()) continue;
          const ta = a.centerLocation.getTerrain(), lien = `${nom}-${a.getName()}`;
          if(t.isBuilding() && ta.isBuilding()){
            const s = h.getHexsideLocation(x).getTerrain();
            if(s && s.isBuilding()) liensBat.push(lien);
            else if(s && s.isRowhouseFactoryWallOrBreach()) murs.push(lien);
          }
          if(estBois(t) && estBois(ta) && e && traverse([e, pt(e, cA, 0.15), pt(e, a.getHexCenter(), 0.15)])) liensBois.push(lien);
        }
        if(estBois(t) && !bois.includes(nom)) bois.push(nom);
      }
      for(const k of Object.keys(boisBord)) boisBord[k] = boisBord[k].join(' ');
      // Missions 17 et 18 (board de rivière seulement) : hexes de rivière
      // (Water au centre, le plus grand groupe) et Locations de bâtiment/décombres/bois (étages
      // compris, sans toit) qui ont une LOS sur au moins un hex de rivière.
      let riviere = null, vueRiviere = null;
      if(rivieres.includes(nom)){
        const eau = [], vue = [];
        for(const col of m.getHexGrid()) for(const h of col)
          if(h && h.centerLocation.getTerrain().getName() === 'Water') eau.push(h);
        // La rivière : le plus grand groupe d'hexes Water voisins (sans les étangs).
        const groupe = new Map();
        for(const h of eau){
          if(groupe.has(h)) continue;
          const g = [h], pile = [h];
          groupe.set(h, g);
          while(pile.length){
            const x = pile.pop();
            for(let k = 0; k < 6; k++){
              const a = m.getAdjacentHex(x, k);
              if(a && eau.includes(a) && !groupe.has(a)){ groupe.set(a, g); g.push(a); pile.push(a); }
            }
          }
        }
        const fleuve = [...new Set(groupe.values())].sort((a, b) => b.length - a.length)[0] || [];
        eau.splice(0, eau.length, ...eau.filter(h => fleuve.includes(h)));
        const cand = new Set([...batiments.map(x => x.split(':')[0]), ...decombres, ...lumberyards, ...bois]);
        for(const col of m.getHexGrid()) for(const h of col){
          if(!h || !cand.has(h.getName())) continue;
          const c = h.getHexCenter(), proches = eau.slice().sort((a, b) =>
            Math.hypot(a.getHexCenter().x - c.x, a.getHexCenter().y - c.y) - Math.hypot(b.getHexCenter().x - c.x, b.getHexCenter().y - c.y));
          let niv = 0;
          for(let l = h.centerLocation; l && !l.getTerrain().isRooftop(); l = l.getUpLocation(), niv++){
            const ok = proches.some(e => {
              const r = new LosResult();
              try { m.LOS(l, false, e.centerLocation, false, r, LOS_SANS_PIONS); } catch(err){ return false; }
              return !r.isBlocked();
            });
            if(ok) vue.push(niv ? `${h.getName()}:${niv}` : h.getName());
            if(!h.centerLocation.getTerrain().isBuilding()) break;
          }
        }
        riviere = eau.map(h => h.getName()).join(' ');
        vueRiviere = vue.join(' ');
      }
      out[nom] = {cours, ponts, grille, cachettes, batiments: batiments.join(' '), decombres: decombres.join(' '),
        lumberyards: lumberyards.join(' '), bois: bois.join(' '), liensBois: liensBois.join(' '), boisBord,
        liensBat: liensBat.join(' '), murs: murs.join(' '), depressions: depressions.join(' '), niveaux: niveaux.join(' ')};
      if(riviere !== null) Object.assign(out[nom], {riviere, vueRiviere});
    }
    return out;
  }, [[...noms].sort(), rivieres]);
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
// S4.1a-d : batiments (hex, ou hex:n s'il a n Locations, étages compris,
// sans toit ni cave), decombres, lumberyards ; bois (bois et broussailles
// au centre), liensBois (hexes voisins dont le dessin du bois passe le
// côté), boisBord (hexes de bois dont le dessin passe le bord du board :
// haut = rangée 0, gauche = colonne A) ; liensBat (deux hexes du même
// bâtiment), murs (séparés par un mur de rowhouse) ; depressions (4.14) ;
// niveaux (hex:niveau de base, s'il n'est pas 0 ; 14.33) ; boards de
// rivière (A9a) : riviere (hexes Water du plus grand groupe), vueRiviere (Locations de
// bâtiment/décombres/bois, hex ou hex:niveau, avec une LOS sur la rivière ;
// Missions 17 et 18).
const SASL_TERRAIN = {
${lignes.join(',\n')}
};
if(typeof module !== 'undefined') module.exports = {SASL_TERRAIN};
`;
  fs.writeFileSync(path.join(__dirname, '../donnees/sasl-terrain.js'), sortie);
  console.log(`${Object.keys(res).length} boards écrits dans sasl/donnees/sasl-terrain.js`);
})();
