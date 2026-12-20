// ═══════════════════════════════════════════════════════════════
// RUBBLE GENERATION CHECK AU CLIC — SSR TotR4.3 (Twilight of the Reich)
// Bouton 🏚 de la barre d'icônes : le joueur clique (ou touche) un
// hexagone de bâtiment sur la carte ; le bâtiment entier (hexagones reliés
// par le dessin du bâtiment, carte LOS) rejoint la fenêtre « Rubble
// Generation Check (TotR) ». Chaque clic en ajoute un autre, tant que le
// bandeau est là. « Lancer les DR » fait les jets de la SSR TotR4.3 avec
// les dés de l'application (js/ob-decombres.js) :
// - un DR par hexagone, +1 bois ; ≥ 9 : l'hexagone est en décombres ;
// - un hexagone à étages mis en décombres fait un DR de chute (dé coloré
//   +1 par niveau) : 5-6 Debris dans les routes et vergers adjacents,
//   ≥ 7 décombres du côté du dé blanc (1 = nord, puis sens horaire), en
//   chaîne s'ils tombent dans un autre bâtiment.
// Chaque DR : un Flare sur l'hexagone, le jet au chat, au log et en réseau
// (l'adversaire voit les mêmes dés), la ligne du récit au chat.
// « Poser les pions » : Stone Rubble, Wood Rubble, Debris au fond de leur
// hexagone ; des décombres remplacent un Debris. Rien n'est posé sans lui.
// Une fiche de scénario qui demande ce contrôle (js/ob-panneau.js) renvoie
// à ce bouton ; slotPalette sert aussi aux pions de l'OB.
// ═══════════════════════════════════════════════════════════════

const DC_TYPES = {pierre: 'Stone Rubble', bois: 'Wood Rubble', debris: 'Debris'};

// Case de palette du pion : définition développée, couche de l'image
// voulue au premier plan (niveau du trait emb2 = rang de l'image), comme
// le joueur qui ferait défiler les couches de la case de la palette.
function slotPalette(gpid, image){
  const x = _bdd && _bdd.parGpid.get(String(gpid));
  if(!x) return null;
  const def = developperDefinition(x.cmd);
  if(!def) return null;
  const S = def.S.slice();
  if(image){
    for(const l of _parseLayers({typ: def.T, eta: S})){
      const k = l.images.findIndex(s => s.replace(/^.*\//, '').replace(/\.(svg|gif|png)$/i, '') === image);
      if(k < 0) continue;
      const v = String(S[l.i] || '');
      const avant = Math.abs(parseInt(v, 10)) || 1;
      S[l.i] = /^-?\d+/.test(v) ? v.replace(/^-?\d+/, String(k + 1)) : String(k + 1);
      alignerCouchesLiees(def.T, S, l.i, avant);
      break;
    }
  }
  return {n: x.n, g: x.g, cmd: '+/null/' + encoderTraits(def.T) + '/' + encoderTraits(S)};
}

// Pions de décombres déjà sur la carte : cle d'hexagone (board + nom) → type.
function decombresPoses(m){
  const out = new Map();
  for(const q of vivants()){
    const n = lirePiece(q).nomBase || q.nom || '';
    const t = /Wood(en)? Rubble/i.test(n) ? 'bois' : /Rubble/i.test(n) ? 'pierre' : /^Debris/i.test(n) ? 'debris' : null;
    if(!t) continue;
    const h = _hexDe(m, q.x, q.y);
    if(h) out.set((h.board || '') + h.getName(), t);
  }
  return out;
}
// Centre d'un hexagone de la carte LOS, en coordonnées de la carte.
const centreHexLOS = h => { const c = h.getHexCenter(), z = _losZoom(); return {x: c.x * z + BOARD_MARGIN, y: c.y * z + BOARD_MARGIN}; };

// Pose les pions des décombres (poses de obDecombres.derouler, coche !==
// false, pas encore posés), au fond de leur hexagone. → {faits, manque}
// manque : types absents de la palette chargée (rien n'est posé alors).
async function poserPionsDecombres(poses){
  try { await chargerBDD(); } catch(e){}
  const slots = {};
  for(const [t, x] of Object.entries(obDecombres.PIONS)) slots[t] = slotPalette(x.gpid, x.image);
  const manque = Object.entries(slots).filter(([t, x]) => !x && poses.some(p => p.type === t && !p.posee && p.coche !== false)).map(([t]) => DC_TYPES[t]);
  if(manque.length) return {faits: [], manque};
  const faits = [];
  for(const p of poses){
    if(p.coche === false || p.posee) continue;
    const def = developperDefinition(slots[p.type].cmd);
    if(!def) continue;
    const c = centreHexLOS(p.h), pos = positionDepot(c.x, c.y);
    // Des décombres remplacent le Debris de l'hexagone.
    if(p.type !== 'debris')
      for(const x of pile(cle({x: pos.x, y: pos.y}))) if(/^Debris/i.test(lirePiece(x).nomBase || x.nom || '')) retirer(x, true);
    const pion = poserTraits(def.T, def.S, pos.x, pos.y, null, 1);
    executerTouche(pion, TOUCHE_MOUVEMENT);
    p.posee = true;
    faits.push(`${DC_TYPES[p.type]} ${p.nom}`);
  }
  return {faits, manque: []};
}

// Montre pas à pas des étapes déjà tirées : pour chaque DR, un Flare sur
// l'hexagone testé, le jet au chat, puis la ligne du récit.
async function montrerEtapesDecombres(etapes, drs, etat){
  const pause = Math.round(1000 / FLARE_PAR_SECONDE) * FLARE_PULSATIONS + 100;
  let n = 0;
  for(const e of etapes){
    if(e.jet){
      n++;
      if(etat) etat(`DR ${n}/${drs} : ${e.nom}${e.niveau ? ' (chute)' : ''}…`);
      if(e.h){ const c = centreHexLOS(e.h); lancerFlare(c.x, c.y); }
      publierDR(e.jet.cat, e.jet.c, e.jet.b);
    }
    rapport(`${'  '.repeat(e.niveau)}${e.nom} : ${e.texte}`);
    if(e.jet) await new Promise(f => setTimeout(f, pause));
  }
}

// ── Le bouton, le mode clic et la fenêtre ─────────────────────────
// _dcc : {w, boards, liste: [bâtiment], poses: Map cle → pose, etapes, drs, enCours}
let _dcc = null;

function armerDecombresClic(){
  if(!_source || !_losBoards){ chatLog('ℹ️ Ouvrir une partie avant le Rubble Generation Check'); return; }
  if(_modeCarte && _modeCarte.decombres){ annulerModeCarte(); return; }
  if(_filArme) desarmerFil();
  armerModeCarte({texte: '🏚 Rubble Generation Check (SSR TotR4.3) — cliquez un hexagone de bâtiment',
    decombres: true, multiple: true, toucher: c => _dccChoisir(c)});
  if(_telLike()) vueMobile('carte');
  carteLOS();
  _dccOuvrir();
}

function fermerDecombresClic(){
  if(_modeCarte && _modeCarte.decombres) annulerModeCarte();
  if(!_dcc) return;
  _dcc.w.remove();
  _dcc = null;
}

async function _dccChoisir(c){
  if(!c) return;
  const d = _dccOuvrir();
  const {map: m, complet} = await carteLOS();
  if(_dcc !== d) return;
  if(!m || !complet){ d.etat('⚠️ Données LOS de la carte indisponibles : bâtiments introuvables, contrôle à faire à la main.'); return; }
  const h = _hexDe(m, c.x, c.y);
  if(!h || !h.board){ d.etat('Hors des boards : cliquez un hexagone de bâtiment.'); return; }
  const nom = h.board + h.getName();
  const info = obDecombres.infoHex(h);
  if(!info){
    const t = h.getCenterLocation() && h.getCenterLocation().getTerrain();
    d.etat(`${nom} : ${t ? t.getName() : 'terrain inconnu'}, pas un bâtiment pour la carte LOS.`);
    return;
  }
  const k = nom;
  const deja = d.liste.find(b => b.hexes.some(x => x.cle === k));
  const ch = centreHexLOS(h);
  if(deja){ d.etat(`${nom} : bâtiment déjà dans la liste (${deja.nom}).`); return; }
  const [b] = obDecombres.batiments(m, {hexes: [{board: h.board, hex: h.getName()}], boards: [], multi: false});
  if(!b){ d.etat(`${nom} : bâtiment introuvable.`); return; }
  b.coche = true;
  d.liste.push(b);
  lancerFlare(ch.x, ch.y);
  d.rendre();
}

function _dccOuvrir(){
  if(_dcc && _dcc.boards === _losBoards){ _dcc.w.hidden = false; return _dcc; }
  if(_dcc){ _dcc.w.remove(); _dcc = null; }
  const w = document.createElement('div');
  w.className = 'fenetre fenOb fenObDc fenDcClic';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Rubble Generation Check (TotR)');
  w.innerHTML = `<div class="ft">Rubble Generation Check (TotR)<span class="obBoutons"><button type="button" class="obFermer" data-dc="fermer" aria-label="Fermer" title="Fermer">×</button></span></div>
    <div class="fc"><div class="obEtat"><span></span></div><div class="obCorps dcCorps"></div>
      <div class="fb"><button type="button" data-dc="vider" title="Retirer de la liste les bâtiments pas encore contrôlés">Vider</button><button type="button" data-dc="cliquer" title="Cliquer d’autres bâtiments sur la carte">🏚 Cliquer</button><button type="button" class="prim" data-dc="lancer">Lancer les DR</button><button type="button" class="prim" data-dc="poser" hidden>Poser les pions</button><button type="button" data-dc="fin">Fermer</button></div></div>`;
  document.body.appendChild(w);
  const d = _dcc = {w, boards: _losBoards, liste: [], poses: new Map(), etapes: [], drs: 0, enCours: false};
  w.addEventListener('pointerdown', e => e.stopPropagation());
  w.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Escape'){ e.preventDefault(); fermerDecombresClic(); } });
  _deplacableParTitre(w);
  for(const b of w.querySelectorAll('.ft button')) b.addEventListener('pointerdown', e => e.stopPropagation());
  const q = s => w.querySelector(`[data-dc="${s}"]`);
  const el = (tag, props = {}, ...enf) => { const e = Object.assign(document.createElement(tag), props); e.append(...enf); return e; };
  const corps = w.querySelector('.dcCorps');
  d.etat = t => { w.querySelector('.obEtat span').textContent = t; };
  q('fermer').onclick = q('fin').onclick = () => fermerDecombresClic();
  q('cliquer').onclick = () => { if(!(_modeCarte && _modeCarte.decombres)) armerDecombresClic(); };
  q('vider').onclick = () => { d.liste = d.liste.filter(b => b.fait); d.rendre(); };

  d.rendre = () => {
    corps.replaceChildren();
    const aLancer = d.liste.filter(b => b.coche && !b.fait);
    if(!d.liste.length)
      corps.append(el('p', {className: 'ocDoux', textContent: 'Cliquez un hexagone de bâtiment sur la carte : tout le bâtiment est ajouté. Un autre clic ajoute un autre bâtiment.'}));
    for(const b of d.liste){
      const c = el('input', {type: 'checkbox', checked: b.coche, disabled: !!b.fait || d.enCours, title: 'Contrôler ce bâtiment'});
      c.onchange = () => { b.coche = c.checked; d.rendre(); };
      const ligne = el('div', {className: 'coche ocLigne dcBat'}, c,
        el('span', {className: 'dcHexes', textContent: `${b.board} : ${b.texte}${b.fait ? ' ✓ contrôlé' : ''}`}));
      if(!b.fait && !d.enCours){
        const x = el('button', {type: 'button', className: 'dcSuppr', textContent: '×', title: 'Retirer ce bâtiment de la liste'});
        x.onclick = () => { d.liste.splice(d.liste.indexOf(b), 1); d.rendre(); };
        ligne.append(x);
      }
      corps.append(ligne);
      const niv = Math.max(...b.hexes.map(x => x.niveaux));
      const mat = b.mixte ? 'pierre et bois' : b.bois ? 'bois' : 'pierre';
      const jets = b.mixte ? `pierre : ${obDecombres.texteSeuils(false, niv)} · bois : ${obDecombres.texteSeuils(true, niv)}`
        : obDecombres.texteSeuils(b.bois, niv);
      corps.append(el('div', {className: 'dcInfo', title: b.hexes.map(x => `${x.nom} : ${x.terrain}`).join('\n'),
        textContent: `${b.hexes.length} hexagone(s), ${mat}, ${niv ? niv + ' niveau' + (niv > 1 ? 'x' : '') + ' au-dessus du sol' : 'de plain-pied'} · ${jets}`}));
    }
    if(d.etapes.length)
      corps.append(el('h4', {textContent: `Résultat (${d.drs} DR)`}),
        el('ol', {className: 'dcRecit'}, ...d.etapes.map(e => el('li', {className: e.niveau ? 'dcChute' : '', textContent: `${e.nom} : ${e.texte}`}))));
    const poses = [...d.poses.values()];
    if(poses.length)
      corps.append(el('h4', {textContent: 'Pions à poser'}), ...poses.map(p => {
        const c = el('input', {type: 'checkbox', checked: p.coche !== false, disabled: !!p.posee});
        c.onchange = () => { p.coche = c.checked; };
        return el('label', {className: 'coche ocLigne'}, c, el('span', {textContent: `${p.nom} : ${DC_TYPES[p.type]}${p.remplace ? ' (remplace le Debris)' : ''}${p.posee ? ' ✓ posé' : ''}`}));
      }));
    else if(d.etapes.length) corps.append(el('div', {className: 'ocDoux', textContent: 'Aucun hexagone en décombres : rien à poser.'}));
    const restent = poses.filter(p => !p.posee);
    q('lancer').disabled = !aLancer.length || d.enCours;
    q('vider').disabled = !d.liste.some(b => !b.fait) || d.enCours;
    q('poser').hidden = !restent.length;
    q('poser').disabled = d.enCours;
    if(!d.enCours)
      d.etat(aLancer.length ? `${aLancer.reduce((t, b) => t + b.hexes.length, 0)} hexagone(s) à contrôler : « Lancer les DR ».`
        : restent.length ? 'Vérifier, puis « Poser les pions » (au fond de leur hexagone).'
        : 'Cliquez un hexagone de bâtiment sur la carte.');
  };

  // Les dés sont tirés d'abord (les chutes en chaîne en dépendent), puis
  // montrés pas à pas.
  q('lancer').onclick = async () => {
    const coches = d.liste.filter(b => b.coche && !b.fait);
    if(d.enCours || !coches.length) return;
    const {map: m} = await carteLOS();
    if(!m || _dcc !== d) return;
    const deja = decombresPoses(m);
    const r = obDecombres.derouler(m, coches, () => ({c: _d6(), b: _d6()}),
      {dejaPose: k => (d.poses.get(k) || {}).type || deja.get(k) || null});
    for(const b of coches) b.fait = true;
    d.enCours = true;
    d.rendre();
    rapport(`Rubble Generation Check (SSR TotR4.3) : ${coches.reduce((t, b) => t + b.hexes.length, 0)} hexagone(s), bâtiment(s) ${coches.map(b => b.nom).join(' ; ')}`);
    await montrerEtapesDecombres(r.etapes, r.drs, t => { if(_dcc === d) d.etat(t); });
    for(const p of r.poses){
      // Un pion déjà proposé, pas encore posé, est remplacé (Debris → décombres).
      const avant = d.poses.get(p.cle);
      if(avant && avant.posee && avant.type === p.type) continue;
      d.poses.set(p.cle, p);
    }
    d.etapes.push(...r.etapes);
    d.drs += r.drs;
    d.enCours = false;
    if(_dcc === d) d.rendre();
  };

  q('poser').onclick = async () => {
    const poses = [...d.poses.values()];
    if(d.enCours || !poses.some(p => !p.posee)) return;
    q('poser').disabled = true;
    const {faits, manque} = await poserPionsDecombres(poses);
    if(_dcc !== d) return;
    if(manque.length){ d.etat(`⚠️ ${manque.join(', ')} absent(s) de la palette chargée : rien posé.`); q('poser').disabled = false; return; }
    if(faits.length) rapport(`Rubble Generation Check : ${faits.join(', ')}`);
    d.rendre();
  };
  d.rendre();
  return d;
}

Object.assign(ACTIONS, {
  // Icône : le pion Stone Rubble de la palette (gpid 4134), sur le vert
  // de l'Open Ground des boards (css : .actRubble).
  decombres: {lib: 'Rubble Generation Check (SSR TotR4.3) — cliquer un bâtiment', court: 'Rubble', ico: '🏚', classe: 'actRubble',
              pion: {gpid: obDecombres.PIONS.pierre.gpid, image: obDecombres.PIONS.pierre.image, ico: '🏚'},
              faire: () => armerDecombresClic(), actif: () => !!_source}
});
