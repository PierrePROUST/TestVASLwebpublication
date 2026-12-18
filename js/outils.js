// ═══ OUTILS COMMUNS ═══
// Déclarations appelées au chargement par un fichier qui précède
// celui de leur section (pas de hissage d'un script à l'autre).
// Leur place d'origine porte un renvoi « … : js/outils.js ».

// Erreurs JavaScript écrites au chat (❌), pour les voir sur un iPad sans
// console : message, fichier et ligne. Chacune une fois, dix au plus.
const _erreursVues = new Set();
function _signalerErreur(msg, src, ligne){
  const f = String(src || '').split('/').pop().replace(/\?.*$/, '');
  const t = '❌ Erreur JS : ' + msg + (f ? ` (${f}${ligne ? ':' + ligne : ''})` : '');
  if(_erreursVues.has(t) || _erreursVues.size >= 10) return;
  _erreursVues.add(t);
  const ecrire = () => { try { chatLog(t); } catch(e){ setTimeout(ecrire, 1000); } };
  ecrire();
}
// « ResizeObserver loop … » n'est qu'un avertissement du navigateur
// (notifications reportées à l'image suivante), sans effet : on le tait.
window.addEventListener('error', e => {
  if(/^ResizeObserver loop/.test(e.message || '')) return;
  if(e.message) _signalerErreur(e.message, e.filename, e.lineno);
});
window.addEventListener('unhandledrejection', e => {
  const r = e.reason;
  const pile = r && r.stack ? String(r.stack).split('\n').find(l => /\.js/.test(l)) : '';
  const m = pile && pile.match(/([^/\s(]+\.js)[^:]*:(\d+)/);
  _signalerErreur((r && r.message) || String(r), m ? m[1] : '', m ? m[2] : '');
});

// (_lireLocal n'est pas encore défini à ce point du script.)
function _lirePref(c){ try { return localStorage.getItem(c); } catch(e){ return null; } }

function _touche(code, mods){
  const c = (mods & (2 | 128)) ? 1 : 0, sh = (mods & (1 | 64)) ? 1 : 0;
  const a = (mods & (8 | 512)) ? 1 : 0, m = (mods & (4 | 256)) ? 1 : 0;
  return code + ':' + c + sh + a + m;
}
