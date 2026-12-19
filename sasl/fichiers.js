// ═══ SASL — FICHIERS DE L'AJOUT ═══
// La liste des fichiers de l'ajout SASL, dans l'ordre de chargement :
// les styles, puis les scripts (données, moteur, panneau). sw.js la lit
// (importScripts) pour les garder hors ligne ; VASLweb.html les charge
// dans le même ordre (sasl/outils/test-sasl.js le vérifie).
const SASL_FICHIERS = [
  'sasl/css/sasl.css',
  'sasl/donnees/sasl-tables.js',
  'sasl/donnees/sasl-terrain.js',
  'sasl/donnees/sasl-ob.js',
  'sasl/donnees/dyo-infanterie.js',
  'sasl/js/sasl-moteur.js',
  'sasl/js/sasl.js'
];
// Dans le service worker : ajoutés à la liste commune des ajouts.
if(typeof importScripts === 'function') self.FICHIERS_AJOUTS = (self.FICHIERS_AJOUTS || []).concat(SASL_FICHIERS);
if(typeof module === 'object' && module.exports) module.exports = SASL_FICHIERS;
