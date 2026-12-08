// ═══════════════════════════════════════════════════════════════
// PAGES D'UN PDF DE SCÉNARIO — à quoi sert chaque page
// Une fiche tient souvent sur plusieurs pages : ASL 300, page 1 schéma
// des boards, VC et OB allemand ; page 2 (« ASL SCENARIO 300
// (continued) ») OB russe et bulgare, SSR et Aftermath. Un PDF peut aussi
// réunir plusieurs scénarios, ou ajouter des pages de règles.
// Chaque page est décrite (code du scénario lu en haut, schéma des
// boards, section des SSR, cases de pions) ; les rôles sont proposés :
// - le scénario : les pages de son code, et celles sans code qui les
//   suivent ; plusieurs codes → ambiguïté, le premier est proposé ;
// - le schéma des boards : la page qui a « BOARD CONFIGURATION » (sinon
//   la première page retenue) ;
// - le texte (date, SSR, entrées) : toutes les pages retenues, dans
//   l'ordre ;
// - l'OB : les pages retenues qui ont des cases de pions.
// Deux pages candidates au même rôle unique (schéma, début des SSR) sont
// une ambiguïté : le joueur choisit (js/ob-panneau.js, « Pages du PDF »).
// Fonctions pures : testables sous Node.
// ═══════════════════════════════════════════════════════════════
const obPages = (() => {

const OB_MIN_CASES = 3;                 // en dessous : pas un OB (pions d'exemple…)
const RE_SCHEMA = /\bBOARD\s+CONFIG/i;
// titre en capitales (« SPECIAL RULES: », deux-points parfois perdu à l'OCR)
const RE_SSR = /\bSPECIAL\s+RULES?\b|\bSSRs?\s*:/;

// Description d'une page. p : {page, code ({code, sur} ou null), texte,
// cases (nombre de cases de pions)}. → {page, code, schema, ssr, ob, vide}
function decrire(p){
  const t = String(p.texte || '');
  const cases = p.cases || 0;
  const code = p.code && p.code.sur ? p.code.code : null;
  const d = {page: p.page, code, schema: RE_SCHEMA.test(t), ssr: RE_SSR.test(t), ob: cases >= OB_MIN_CASES, cases};
  d.vide = !d.code && !d.schema && !d.ssr && !d.ob;
  return d;
}

// Résumé d'une page pour le joueur : « ASL 300 · schéma des boards · SSR ·
// 18 cases de pions ».
function resume(d){
  const r = [];
  if(d.code) r.push(d.code);
  if(d.schema) r.push('schéma des boards');
  if(d.ssr) r.push('SSR');
  if(d.ob) r.push(`${d.cases} cases de pions`);
  return r.length ? r.join(' · ') : 'rien de reconnu';
}

// Rôles proposés. ds : decrire() de chaque page, dans l'ordre.
// → {scenarios: [{code, pages}], retenues, schema, texte, ob, ambiguites:
//    [{type, texte}]} ; pages : numéros (1…).
function roles(ds){
  const scenarios = [];
  for(const d of ds){
    const prec = scenarios[scenarios.length - 1];
    if(d.code){
      const s = scenarios.find(x => x.code === d.code);
      if(s){ s.pages.push(d.page); continue; }
      // pages sans code déjà rangées seules : elles ouvrent ce scénario
      if(prec && !prec.code){ prec.code = d.code; prec.pages.push(d.page); continue; }
      scenarios.push({code: d.code, pages: [d.page]});
    } else if(prec) prec.pages.push(d.page);
    else scenarios.push({code: null, pages: [d.page]});
  }
  const ambiguites = [];
  if(scenarios.length > 1)
    ambiguites.push({type: 'scenarios', texte: `Plusieurs scénarios dans le PDF : ${scenarios.map(s => `${s.code || 'sans code'} (page${s.pages.length > 1 ? 's' : ''} ${s.pages.join(', ')})`).join(' ; ')}. Le premier est proposé.`});
  const retenues = scenarios[0] ? scenarios[0].pages.slice() : ds.map(d => d.page);
  const R = ds.filter(d => retenues.includes(d.page));
  const sch = R.filter(d => d.schema);
  if(sch.length > 1) ambiguites.push({type: 'schema', texte: `Schéma des boards sur plusieurs pages (${sch.map(d => d.page).join(', ')}) : la page ${sch[0].page} est proposée.`});
  const schema = (sch[0] || R[0] || ds[0]).page;
  const ssr = R.filter(d => d.ssr);
  if(ssr.length > 1) ambiguites.push({type: 'ssr', texte: `Section des SSR sur plusieurs pages (${ssr.map(d => d.page).join(', ')}) : choisir les pages du texte du scénario.`});
  const ob = R.filter(d => d.ob).map(d => d.page);
  return {scenarios, retenues, schema, texte: retenues.slice(), ob: ob.length ? ob : [schema], ambiguites};
}

return {decrire, resume, roles, OB_MIN_CASES};
})();
if(typeof module === 'object' && module.exports) module.exports = obPages;
