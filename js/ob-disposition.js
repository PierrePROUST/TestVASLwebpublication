// ═══════════════════════════════════════════════════════════════
// DISPOSITION DES BOARDS — correction de la place des boards les uns par
// rapport aux autres (fenêtre « Carte de la fiche », js/ob-panneau.js).
// Le schéma d'une fiche peut être lu dans le mauvais sens : demi-boards
// (16a, 18a… : debout dans VASL, 901 × 1290 px) dessinés couchés et
// empilés (ASL 301 : 16a au-dessus de 18a, numéros écrits debout), cases
// mal rangées en colonnes et rangées. Le joueur corrige alors la
// disposition : échanger deux places, pivoter toute la disposition d'un
// quart de tour. Seules les places changent : le sens de chaque board
// (« retourné ») et son recadrage restent ceux de la grille.
// Fonctions pures : des places {col, row} et une grille nx × ny.
// ═══════════════════════════════════════════════════════════════
const obDisposition = (() => {

// Place (col, row) d'une grille nx × ny après un quart de tour horaire
// (sens > 0) ou antihoraire (sens < 0) de toute la disposition.
// Horaire : ce qui était en haut passe à droite ; antihoraire : à gauche.
function pivoter(col, row, nx, ny, sens){
  return sens > 0 ? [ny - 1 - row, col] : [row, nx - 1 - col];
}
// Place après l'échange des places a et b ([col, row]) ; les autres ne
// bougent pas.
function echanger(col, row, a, b){
  if(col === a[0] && row === a[1]) return [b[0], b[1]];
  if(col === b[0] && row === b[1]) return [a[0], a[1]];
  return [col, row];
}
// Applique f(col, row, nx, ny) → [col, row] à chaque élément de items
// ({col, row}, modifiés sur place), puis ramène la disposition contre le
// coin haut gauche : les colonnes et rangées vides du bord gauche et du
// haut sont retirées (celles du bas et de la droite tombent d'elles-mêmes,
// la grille étant refaite à la taille des places). → {nx, ny}
function appliquer(items, nx, ny, f){
  for(const x of items) [x.col, x.row] = f(x.col, x.row, nx, ny);
  if(!items.length) return {nx: 1, ny: 1};
  const c0 = Math.min(...items.map(x => x.col)), r0 = Math.min(...items.map(x => x.row));
  for(const x of items){ x.col -= c0; x.row -= r0; }
  return {nx: Math.max(...items.map(x => x.col)) + 1, ny: Math.max(...items.map(x => x.row)) + 1};
}
// Les boards sont-ils dessinés dans l'autre sens que dans VASL ? Le
// schéma se lit en supposant des boards entiers, couchés dans VASL : des
// cases debout (vertical) sont lues pivotées d'un quart de tour, des cases
// couchées telles quelles ; après cette lecture, chaque case est donc
// couchée. Le joueur a pu pivoter encore la disposition de quarts quarts
// de tour : les cases sont alors debout si quarts est impair. Elles
// doivent avoir le sens des boards de VASL (board entier couché,
// demi-board debout). vasl : [{w, h}] des boards posés (au moins deux,
// tous dans le même sens). → vrai (disposition à pivoter d'un quart de
// tour), faux, ou null (rien à dire).
function aPivoter({quarts = 0, vasl}){
  if(!vasl || vasl.length < 2) return null;
  const debout = vasl.map(g => g.h > g.w);
  if(debout.some(d => d !== debout[0])) return null;
  return debout[0] !== (Math.abs(quarts) % 2 === 1);
}

return {pivoter, echanger, appliquer, aPivoter};
})();
if(typeof module === 'object' && module.exports) module.exports = obDisposition;
