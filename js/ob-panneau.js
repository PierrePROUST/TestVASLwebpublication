// ═══════════════════════════════════════════════════════════════
// OB DU SCÉNARIO — préparer une partie d'après le PDF de sa fiche
// « Depuis un PDF… » (dialogue des boards) : la page de la fiche est lue,
// la grille des boards pré-remplie (schéma, sens, overlays propres au
// scénario), le terrain réglé d'après la date et les SSR de la fiche
// (js/ob-ssr.js : mois, neige, routes, murs, overlays des SSR…), puis
// l'OB est lu en tâche de fond. Après Ok, le panneau
// « OB du scénario » montre, camp par camp, chaque pion reconnu avec sa
// quantité, à glisser sur la carte comme depuis la palette.
// Rien n'est posé tout seul ; rien ne va au log tant que rien n'est posé.
// Un pion ambigu garde ses candidats, un pion illisible montre sa découpe
// et ouvre la palette sur ce qui en a été lu.
// Chaque formation (ses pions sur une rangée, son titre au-dessus) a son
// en-tête : nation, titre, consigne ; « Poser en boîtes » la pose sur la
// carte dans un panneau de notes VASL Tools à son nom.
// Chargé à la demande (chargerModulesOb, js/boards.js), avec ob-image.js,
// ob-pdf.js, ob-ocr.js, ob-lecture.js, ob-carte.js, ob-ssr.js, ob-horscarte.js, ob-reference.js et boards-vasl.js.
// ═══════════════════════════════════════════════════════════════
let _ob = null;   // scénario en cours : {nom, fiche, num, sep, cases, arret, fen, lecture}

// Une lecture en cours est abandonnée (nouveau PDF, Cancel).
function obAbandonner(){
  if(!_ob) return;
  _ob.arret = true;
  obOcr.arreter();
  _obFinChoix();
  obFermerCarteFiche();
  _obFermerDecombres();
  if(_ob.finSens) _ob.finSens(null);
  if(_ob.fen) _ob.fen.remove();
  if(_ob.rappel) _ob.rappel.remove();
  _ob = null;
}

// ── 1. Le PDF, depuis le dialogue des boards ────────────────────
async function obDepuisPdf(fichier){
  if(!fichier || !_bp) return;
  const bp = _bp;
  obAbandonner();
  // Les messages vont à la ligne d'état et, pour rester lisibles quand les
  // boards se chargent, sous la vignette de la fiche.
  const etat = t => {
    if(_bp !== bp) return;
    _bpEtat(t);
    const n = bp.w.querySelector('.bpPdfNote');
    if(n) n.replaceChildren(...t.split(' · ').map(x => Object.assign(document.createElement('div'), {textContent: x})));
  };
  const ligne = bp.w.querySelector('.bpEtat');
  if(ligne) ligne.classList.add('long');
  etat('Lecture du PDF…');
  let pages;
  try { pages = await obPagesDuPdf(fichier, {surPage: (k, n) => { if(n > 1) etat(`Lecture du PDF : page ${k} sur ${n}…`); }}); }
  catch(e){ etat('⚠️ ' + e.message + ' — la grille se remplit à la main.'); return; }
  if(_bp !== bp) return;
  let fiche = pages[0];
  _obVignettePdf(bp, fiche);
  etat('Fiche lue : ' + fichier.name + (pages.length > 1 ? ` (${pages.length} pages)` : ''));
  const ob = _ob = {nom: fichier.name, fiche, pages, num: obCarte.numeroScenario(fichier.name, pages.map(p => p.texte).join('\n')),
                    sep: null, cases: null, arret: false, fen: null, lecture: null, valide: false};
  etat('Chargement du moteur d’OCR… (la première fois, quelques Mo à télécharger)');
  try { await obOcr.demarrer({surProgression: _obProgression}); }
  catch(e){ etat('⚠️ ' + e.message + ' La grille se remplit à la main.'); if(_ob === ob) _ob = null; return; }
  if(_bp !== bp || _ob !== ob) return;
  etat('Contrôle de l’orientation de la fiche…');
  const sensMsgs = await _obOrienter(ob);
  if(_bp !== bp || _ob !== ob) return;
  // Étape 1 : le joueur confirme (ou corrige) le sens de la fiche avant
  // toute lecture.
  etat(sensMsgs.concat('orientation de la fiche à valider…').join(' · '));
  const sensJoueur = await _obValiderOrientation(ob);
  if(_bp !== bp || _ob !== ob || sensJoueur === null) return;
  if(sensJoueur) sensMsgs.push(`${pages.length > 1 ? 'pages' : 'fiche'} tournée${pages.length > 1 ? 's' : ''} à la main (${sensJoueur})`);
  sensMsgs.push('orientation validée');
  // Texte de chaque page (couche texte du PDF, sinon OCR de la page),
  // puis le rôle de chaque page : schéma, texte (date, SSR), OB.
  etat(sensMsgs.concat(pages.length > 1 ? `lecture du texte des ${pages.length} pages…` : 'lecture du texte de la fiche…').join(' · '));
  await Promise.all(pages.map(async p => { p.texteLu = await obSsr.lireTexte(p).catch(() => ''); }));
  if(_bp !== bp || _ob !== ob) return;
  const ds = pages.map(p => obPages.decrire({page: p.page, texte: p.texteLu, cases: obLecture.casesPions(p.gris).length,
    code: p.code || obCodeScenario(String(p.texteLu || '').slice(0, 300))}));
  let roles = obPages.roles(ds);
  if(roles.ambiguites.length){
    etat(sensMsgs.concat('pages du PDF à choisir…').join(' · '));
    roles = await _obChoisirPages(ob, ds, roles);
    if(_bp !== bp || _ob !== ob || !roles) return;
  }
  const pageDe = n => pages.find(p => p.page === n) || pages[0];
  ob.roles = roles;
  fiche = ob.fiche = pageDe(roles.schema);
  ob.pagesOb = roles.ob.map(pageDe);
  if(pages.length > 1){
    const pl = l => l.length ? 'p. ' + l.join(', ') : 'aucune';
    sensMsgs.push(`pages : schéma p. ${roles.schema}, texte ${pl(roles.texte)}, OB ${pl(roles.ob)}`);
  }
  _obVignettePdf(bp, fiche);
  const texteFiche = Promise.resolve(roles.texte.map(n => pageDe(n).texteLu || '').join('\n\n'));
  etat('Lecture du schéma des boards…');
  const g = fiche.gris, cad = obLecture.cadresOb(g, obLecture.casesPions(g));
  let carte = null;
  try { carte = await obCarte.lireSchema(fiche, {limiteY: cad.cadres.length ? cad.cadres[0][1] : null}); }
  catch(e){ if(e && e.message === OB_ARRET) return; }
  if(_bp !== bp || _ob !== ob) return;
  ob.carte = carte;
  const msgs = sensMsgs.concat(await _obPoserCarte(carte));
  if(_bp !== bp || _ob !== ob) return;
  etat(msgs.concat('date et SSR du scénario…').join(' · '));
  const texte = await texteFiche;
  if(_bp !== bp || _ob !== ob) return;
  // Boards de la grille : ils départagent les hexagones mal lus (« 5217 »).
  ob.ssr = obSsr.analyser(texte, {boards: _bpBoardsControles().map(b => /^\d+$/.test(b.name) ? String(+b.name) : b.name)});
  if(!ob.num) ob.num = obCarte.numeroScenario('', texte);
  // Unités qui entrent par un bord : bouts de carte hors carte pour les y
  // poser (board 00, 00a / 00b, ou recadrage étendu).
  ob.texteFiche = texte;
  ob.vertical = !!(carte && carte.vertical);
  msgs.push(...await _obHorsCarte(ob));
  if(_bp !== bp || _ob !== ob) return;
  // L'OB se lit pendant que le joueur valide la carte.
  ob.lecture = _obLireOb(ob);
  ob.prop = await _obProposition(ob);
  if(_bp !== bp || _ob !== ob) return;
  const n = _obNbProp(ob.prop);
  etat(msgs.concat(`carte de la fiche : ${n} modification${n > 1 ? 's' : ''} à valider`, 'OB en cours de lecture, panneau après Ok.').join(' · '));
  _obMajBoutonCarte();
  _obOuvrirCarteFiche();
}

// Orientation : la fiche doit se lire à l'endroit, le code du scénario
// en haut (obOrienterFiche) ; le JPEG du PDF a déjà été remis dans le
// sens de la page (fiche.tourne). Le code lu donne le n° du scénario
// quand le nom du fichier ne le donne pas. → messages
// Chaque page du PDF l'est à son tour ; p.code garde le code lu en haut.
async function _obOrienter(ob){
  const msgs = [], plusieurs = ob.pages.length > 1;
  const NOMS = {'180': 'demi-tour', horaire: 'quart de tour horaire', antihoraire: 'quart de tour antihoraire'};
  for(const fiche of ob.pages){
    const qui = plusieurs ? `page ${fiche.page} : ` : '';
    if(fiche.tourne) msgs.push(`${qui}${plusieurs ? 'redressée' : 'fiche redressée'} comme la page du PDF (${fiche.tourne})`);
    let o = null;
    try { o = await obOrienterFiche(fiche, {arret: () => _ob !== ob}); }
    catch(e){ if(e && e.message === OB_ARRET) return msgs; }
    if(_ob !== ob) return msgs;
    fiche.code = o && o.code || null;
    if(!o || !o.sens) msgs.push(`⚠️ ${qui}orientation non vérifiée : code du scénario non lu en haut de la ${plusieurs ? 'page' : 'fiche'}`);
    else {
      if(o.sens !== '0') msgs.push(`${qui}${plusieurs ? 'tournée' : 'fiche tournée'} (${NOMS[o.sens]}) pour la lire à l’endroit`);
      if(o.code) msgs.push(`${qui}scénario ${o.code.code} en haut de la ${plusieurs ? 'page' : 'fiche'}`);
      else msgs.push(`⚠️ ${qui}code du scénario non lu en haut : orientation d’après le texte, à vérifier`);
    }
    if(o && o.code && !ob.num) ob.num = o.code.prefixe === 'ASL' ? o.code.numero : o.code.prefixe + o.code.numero;
  }
  return msgs;
}

// ── Étape 1 : orientation de la fiche ──────────────────────────
// Les pages du PDF, telles que la lecture les a mises, montrées en grand :
// le joueur tourne d'un quart ou d'un demi-tour celle qui n'est pas à
// l'endroit (titre et code du scénario en haut), puis valide. Tout le
// reste (pages retenues, schéma, date, SSR, OB) se lit ensuite dans ce
// sens. → Promise : libellé des rotations faites à la main ('' : aucune),
// null si la lecture est abandonnée.
const OB_NOMS_TOURS = ['', 'quart de tour horaire', 'demi-tour', 'quart de tour antihoraire'];
function _obValiderOrientation(ob){
  return new Promise(fin => {
    const pages = ob.pages, plusieurs = pages.length > 1;
    const tours = new Map(pages.map(p => [p, 0]));       // quarts de tour horaires
    const voile = document.createElement('div');
    voile.className = 'voile voileRognage';
    const w = document.createElement('div');
    w.className = 'fenetre fenRognage fenObSens' + (plusieurs ? ' osPlusieurs' : '');
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-modal', 'true');
    w.setAttribute('aria-label', 'Orientation de la fiche');
    w.innerHTML = `<div class="ft">Étape 1 : orientation ${plusieurs ? `des ${pages.length} pages` : 'de la fiche'}</div><div class="fc">
        <p class="fnote">${plusieurs ? 'Chaque page doit se lire à l’endroit : titre et code du scénario en haut. Sinon, la tourner, puis valider. Les pages à retenir sont proposées ensuite.'
          : 'La fiche doit se lire à l’endroit : titre et code du scénario en haut. Sinon, la tourner, puis valider.'}</p>
        <div class="osPages"></div>
        <div class="fb"><button type="button" class="prim" data-os="ok" title="Les pages sont à l’endroit : passer à la suite">Valider</button><button type="button" data-os="annuler">Arrêter la lecture</button></div>
      </div>`;
    document.body.append(voile, w);
    const q = x => w.querySelector(`[data-os="${x}"]`);
    const libelle = () => pages.filter(p => tours.get(p)).map(p => (plusieurs ? `page ${p.page} : ` : '') + OB_NOMS_TOURS[tours.get(p)]).join(', ');
    const fermer = r => { w.remove(); voile.remove(); ob.finSens = null; fin(r); };
    ob.finSens = r => { w.remove(); voile.remove(); ob.finSens = null; fin(r); };
    w.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Escape'){ e.preventDefault(); fermer(null); obAbandonner(); } });
    w.addEventListener('pointerdown', e => e.stopPropagation());
    voile.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); });
    _deplacableParTitre(w);
    const cote = plusieurs ? 340 : 440;
    for(const fiche of pages){
      const bloc = document.createElement('div');
      bloc.className = 'osPage';
      const image = document.createElement('div');
      image.className = 'osImage';
      const dessiner = () => {
        const im = fiche.rgba, k = Math.min(1, cote / Math.max(im.w, im.h) * 1.4);
        const src = document.createElement('canvas');
        src.width = im.w; src.height = im.h;
        src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.d), im.w, im.h), 0, 0);
        const cv = document.createElement('canvas');
        cv.width = Math.round(im.w * k); cv.height = Math.round(im.h * k);
        const cx = cv.getContext('2d');
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(src, 0, 0, cv.width, cv.height);
        image.replaceChildren(cv);
      };
      const tourner = (sens, n) => {
        fiche.rgba = _obPivoterRgba(fiche.rgba, sens);
        fiche.gris = obImage.pivoter(fiche.gris, sens);
        tours.set(fiche, (tours.get(fiche) + n) % 4);
        dessiner();
      };
      const bouton = (texte, titre, f) => { const b = Object.assign(document.createElement('button'), {type: 'button', textContent: texte, title: titre}); b.onclick = f; return b; };
      const ctl = document.createElement('div');
      ctl.className = 'osTours';
      if(plusieurs) ctl.append(Object.assign(document.createElement('span'), {className: 'osNum', textContent: `Page ${fiche.page}${fiche.code ? ' · ' + fiche.code.code : ''}`}));
      ctl.append(bouton('↺ ¼ tour', 'Tourner d’un quart de tour vers la gauche', () => tourner('antihoraire', 3)),
                 bouton('⟲ ½ tour', 'Tourner d’un demi-tour', () => tourner('180', 2)),
                 bouton('↻ ¼ tour', 'Tourner d’un quart de tour vers la droite', () => tourner('horaire', 1)));
      bloc.append(image, ctl);
      w.querySelector('.osPages').append(bloc);
      dessiner();
    }
    q('ok').onclick = () => fermer(libelle());
    q('annuler').onclick = () => { fermer(null); obAbandonner(); if(_bp) _bpEtat('Lecture du PDF arrêtée : la grille se remplit à la main.'); };
    setTimeout(() => { if(_profil === 'pc') q('ok').focus(); }, 0);
  });
}

// ── Pages du PDF à retenir (ambiguïté) ─────────────────────────
// Plusieurs scénarios dans le PDF, schéma ou section des SSR sur plusieurs
// pages : chaque page est montrée avec ce qui y a été reconnu, et le
// joueur choisit la page du schéma des boards, les pages du texte (date,
// SSR, entrées) et celles de l'OB. Le choix proposé est celui de
// obPages.roles. → Promise : rôles retenus, null si la lecture est arrêtée.
function _obChoisirPages(ob, ds, propose){
  return new Promise(fin => {
    const pages = ob.pages;
    const choix = {schema: propose.schema, texte: new Set(propose.texte), ob: new Set(propose.ob)};
    const voile = document.createElement('div');
    voile.className = 'voile voileRognage';
    const w = document.createElement('div');
    w.className = 'fenetre fenRognage fenObPages';
    w.setAttribute('role', 'dialog');
    w.setAttribute('aria-modal', 'true');
    w.setAttribute('aria-label', 'Pages du PDF à retenir');
    w.innerHTML = `<div class="ft">Pages du PDF à retenir</div><div class="fc">
        <div class="opAmbig"></div>
        <p class="fnote">Pour chaque page : est-elle la page du schéma des boards, fait-elle partie du texte du scénario (date, SSR, entrées), porte-t-elle un OB à lire ?</p>
        <div class="opPages"></div>
        <div class="opEtat ocAlerte" aria-live="polite"></div>
        <div class="fb"><button type="button" class="prim" data-op="ok">Valider</button><button type="button" data-op="annuler">Arrêter la lecture</button></div>
      </div>`;
    document.body.append(voile, w);
    const q = x => w.querySelector(`[data-op="${x}"]`);
    const el = (tag, props = {}, ...enf) => { const e = Object.assign(document.createElement(tag), props); e.append(...enf); return e; };
    const fermer = r => { w.remove(); voile.remove(); ob.finSens = null; fin(r); };
    ob.finSens = r => fermer(r);
    w.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Escape'){ e.preventDefault(); fermer(null); obAbandonner(); } });
    w.addEventListener('pointerdown', e => e.stopPropagation());
    voile.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); });
    _deplacableParTitre(w);
    w.querySelector('.opAmbig').append(...propose.ambiguites.map(a => el('div', {className: 'ocAlerte', textContent: '⚠️ ' + a.texte})));
    const liste = w.querySelector('.opPages');
    for(const fiche of pages){
      const d = ds.find(x => x.page === fiche.page) || {};
      const im = fiche.rgba, k = Math.min(1, 150 / Math.max(im.w, im.h) * 1.4);
      const src = document.createElement('canvas');
      src.width = im.w; src.height = im.h;
      src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.d), im.w, im.h), 0, 0);
      const cv = el('canvas', {width: Math.round(im.w * k), height: Math.round(im.h * k), className: 'opMini'});
      cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
      const n = fiche.page;
      const radio = el('input', {type: 'radio', name: 'opSchema', checked: choix.schema === n});
      radio.onchange = () => { if(radio.checked) choix.schema = n; };
      const caseTexte = el('input', {type: 'checkbox', checked: choix.texte.has(n)});
      caseTexte.onchange = () => { if(caseTexte.checked) choix.texte.add(n); else choix.texte.delete(n); };
      const caseOb = el('input', {type: 'checkbox', checked: choix.ob.has(n)});
      caseOb.onchange = () => { if(caseOb.checked) choix.ob.add(n); else choix.ob.delete(n); };
      liste.append(el('div', {className: 'opPage'}, cv,
        el('div', {className: 'opInfo'},
          el('div', {className: 'opTitre', textContent: `Page ${n}`}),
          el('div', {className: 'ocDoux', textContent: obPages.resume(d)}),
          el('label', {className: 'coche ocLigne'}, radio, el('span', {textContent: 'Schéma des boards'})),
          el('label', {className: 'coche ocLigne'}, caseTexte, el('span', {textContent: 'Texte : date, SSR, entrées'})),
          el('label', {className: 'coche ocLigne'}, caseOb, el('span', {textContent: 'OB à lire'})))));
    }
    q('ok').onclick = () => {
      const tri = x => [...x].sort((a, b) => a - b);
      if(!choix.texte.size){ w.querySelector('.opEtat').textContent = 'Cocher au moins une page de texte (date, SSR).'; return; }
      fermer(Object.assign({}, propose, {schema: choix.schema, texte: tri(choix.texte), ob: tri(choix.ob), choisi: true}));
    };
    q('annuler').onclick = () => { fermer(null); obAbandonner(); if(_bp) _bpEtat('Lecture du PDF arrêtée : la grille se remplit à la main.'); };
  });
}

// Vignette de la page à côté de la grille (agrandie d'un clic).
function _obVignettePdf(bp, fiche){
  const box = bp.w.querySelector('.bpPdf');
  if(!box) return;
  const k = Math.min(1, 600 / fiche.rgba.w);
  const cv = document.createElement('canvas');
  cv.width = Math.round(fiche.rgba.w * k); cv.height = Math.round(fiche.rgba.h * k);
  const src = document.createElement('canvas');
  src.width = fiche.rgba.w; src.height = fiche.rgba.h;
  src.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(fiche.rgba.d), fiche.rgba.w, fiche.rgba.h), 0, 0);
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  cv.title = 'Fiche du scénario — cliquer pour agrandir ou réduire';
  cv.onclick = () => box.classList.toggle('grand');
  box.replaceChildren(cv, Object.assign(document.createElement('div'), {className: 'bpPdfNote'}));
  box.hidden = false;
}

// Grille : boards lus posés, cases non lues laissées vides et signalées
// (à choisir dans « Carte de la fiche », section 1).
async function _obPoserCarte(carte){
  if(!carte || (!carte.boards.length && !carte.vides.length))
    return ['schéma des boards non lu : la grille se remplit à la main'];
  let connus = null;
  try { connus = new Set((await listeBoards()).map(nomDuLibelle)); } catch(e){}
  if(!_bp) return [];
  const msgs = [], boards = [], vides = carte.vides.slice();
  for(const b of carte.boards){
    if(connus && !connus.has(b.nom)){ b.absent = true; vides.push(b); msgs.push(`board ${b.numero} lu, absent de la liste VASL : à choisir dans « Carte de la fiche »`); continue; }
    if(b.legende) msgs.push(`board ${b.numero} ${b.reversed ? 'retourné' : 'à l’endroit'} d'après la légende (${b.legende})`);
    else if(b.sens === 'incertain') msgs.push(`board ${b.numero} : sens incertain, à vérifier`);
    const r = await _obBoardDeFiche(b.nom, b, carte);
    boards.push(r.nb);
    msgs.push(...r.msgs);
  }
  if(carte.rougeEnJeu) msgs.push('aplats rouges du schéma lus comme la partie en jeu (d’après la légende et le sens des numéros)');
  _bpPoserBoards(boards);
  while(_bp.nx < carte.nx) _bpAjouterColonne();
  while(_bp.ny < carte.ny) _bpAjouterLigne();
  _bpRendre();
  msgs.unshift(`${boards.length} board${boards.length > 1 ? 's' : ''} lu${boards.length > 1 ? 's' : ''} sur la fiche`);
  for(const v of vides) if(!v.numero) msgs.push(`board de la case ${v.col + 1},${v.row + 1} illisible : à choisir dans « Carte de la fiche »`);
  return msgs;
}
// Board nommé nom pour une case du schéma (place : col, row, reversed,
// enJeu, plage) : posé à sa place, retourné ou non, recadré d'après la
// zone en jeu de la case (aplat rouge), ou les hexrangées de la légende,
// qui priment et sont entières. → {nb, msgs}
async function _obBoardDeFiche(nom, place, carte){
  const nb = Object.assign(_boardNeuf(nom), {col: place.col, row: place.row, reversed: !!place.reversed});
  const msgs = [];
  if(!place.enJeu && !place.plage) return {nb, msgs};
  try {
    const g = await chargerGeoBoard(nom);
    let r = place.enJeu ? obCarte.recadrageLu(place.enJeu, g, {vertical: !!(carte && carte.vertical), reversed: nb.reversed}) : null;
    if(place.plage){
      const dernier = (g.cols || 33) - 1;
      r = Object.assign({coord1: '', coord2: ''}, r || {}, {
        row1: place.plage.de > 0 ? hexrow(place.plage.de).toLowerCase() : '',
        row2: place.plage.a !== null && place.plage.a < dernier ? hexrow(place.plage.a).toLowerCase() : '',
        plein: true});
    }
    if(r && cropBoard(nb, r.row1, r.row2, r.coord1, r.coord2, r.plein)){
      const de = (a, z) => (a || z) ? `${(a || '…').toUpperCase()}–${(z || '…').toUpperCase()}` : '';
      msgs.push(`board ${nom} recadré : ` + [de(r.row1, r.row2) && 'hexrangées ' + de(r.row1, r.row2),
        de(r.coord1, r.coord2) && 'coordonnées ' + de(r.coord1, r.coord2)].filter(Boolean).join(', ')
        + ' (Crop boards pour corriger)');
    }
  } catch(e){ msgs.push(`board ${nom} : zone hors jeu non appliquée (${e.message})`); }
  return {nb, msgs};
}

// ── Correction d'un board de la fiche ───────────────────────────
// Cases du schéma, dans l'ordre de la grille : boards lus et cases non
// lues (ou d'un board absent de la liste VASL).
function _obPlacesFiche(ob){
  const c = ob && ob.carte;
  if(!c) return [];
  return c.boards.filter(b => !b.absent).concat(c.vides).sort((a, b) => a.row - b.row || a.col - b.col);
}
// Board choisi (ou corrigé) par le joueur pour une case du schéma : posé
// dans la grille à la place de la case, retourné ou non, recadré d'après
// la fiche. nom vide : la case est vidée. Les bouts de carte hors carte
// sont refaits d'après la nouvelle grille (sauf s'ils ont été retirés), les overlays du scénario
// (SSRControls) recherchés sur les boards posés. → messages
async function _obCorrigerBoard(ob, place, nom, reversed){
  if(!_bp || _ob !== ob) return [];
  const avait = _obRetirerHorsCarte();
  while(_bp.nx <= place.col) _bpAjouterColonne();
  while(_bp.ny <= place.row) _bpAjouterLigne();
  const c = _bp.cases[place.col + _bp.nx * place.row];
  let msgs = [];
  if(nom){
    const r = await _obBoardDeFiche(nom, Object.assign({}, place, {reversed}), ob.carte);
    if(!_bp || _ob !== ob) return [];
    _bpOublierCase(c);
    _bpPoser(c, r.nb);
    msgs = [`case ${place.col + 1},${place.row + 1} : board ${nom}${reversed ? ' retourné' : ''} posé`, ...r.msgs];
  } else {
    _bpOublierCase(c);
    _bpPoser(c, null);
    msgs = [`case ${place.col + 1},${place.row + 1} vidée`];
  }
  _bpRemplirListe(c);
  place.choix = {nom, reversed};
  _bpRendre();
  // Bouts de carte hors carte refaits d'après la nouvelle grille, sauf
  // si le joueur les a retirés (bouton « Retirer hors carte »).
  if(avait || !ob.horsCarteRetire) msgs.push(...await _obHorsCarte(ob));
  if(!_bp || _ob !== ob) return msgs;
  // La proposition suit la grille : overlays du scénario des boards posés,
  // overlays des SSR sans board quand il n'y en a qu'un.
  const p = ob.prop;
  if(p && !p.appliquee && !p.ignoree){
    const n = await _obProposition(ob);
    p.sso = n.sso;
    const noms = _bpBoardsControles().filter(b => !b.horsCarte).map(b => b.name);
    if(noms.length === 1) for(const o of p.overlays) if(!o.board) o.board = noms[0];
    _obMajBoutonCarte();
  }
  return msgs;
}

// ── Disposition des boards (js/ob-disposition.js) ──────────────
// Le joueur corrige la place des boards les uns par rapport aux autres :
// échange de deux places, quart de tour de toute la disposition. Les
// bouts de carte hors carte sont retirés avant, refaits après (sauf s'ils
// ont été retirés à la main) ; les cases du schéma (section 1) suivent
// leur board ; chaque board garde son sens, son recadrage, ses SSR.
// f(col, row, nx, ny) → [col, row] ; quarts : quart de tour fait (±1).
async function _obDeplacerBoards(ob, f, quarts = 0){
  if(!_bp || _ob !== ob) return [];
  const avait = _obRetirerHorsCarte();
  const nx = _bp.nx, ny = _bp.ny, items = [];
  _bp.cases.forEach((c, k) => {
    if(!c || !c.board) return;
    _bpOublierCase(c);
    items.push({b: c.board, terrain: c.terrain, col: k % nx, row: Math.floor(k / nx)});
  });
  // Cases du schéma : elles suivent la place qu'elles désignent.
  for(const pl of _obPlacesFiche(ob)) items.push({pl, col: pl.col, row: pl.row});
  const t = obDisposition.appliquer(items, nx, ny, f);
  for(const x of items) if(x.pl){ x.pl.col = x.col; x.pl.row = x.row; }
  if(ob.carte){ ob.carte.nx = t.nx; ob.carte.ny = t.ny; }
  const boards = items.filter(x => x.b).map(x => Object.assign(x.b, {col: x.col, row: x.row}));
  _bpPoserBoards(boards);
  while(_bp.nx < t.nx) _bpAjouterColonne();
  while(_bp.ny < t.ny) _bpAjouterLigne();
  // Règles SSR de la case (Terrain SSR) : elles suivent leur board.
  for(const x of items) if(x.b && x.terrain){
    const c = _bp.cases[x.col + _bp.nx * x.row];
    if(c) c.terrain = x.terrain;
  }
  if(quarts) ob.quarts = (ob.quarts || 0) + quarts;
  _bpRendre();
  const msgs = [];
  if(avait || !ob.horsCarteRetire) msgs.push(...await _obHorsCarte(ob));
  return msgs;
}
// Places de la grille sans les bouts de carte hors carte : {nx, ny,
// boards: [{b, col, row}]}.
function _obGrilleDisposition(){
  const hc = _bp.horsCarte, dec = hc ? hc.decalage : {col: 0, row: 0};
  const out = {nx: hc ? hc.nx : _bp.nx, ny: hc ? hc.ny : _bp.ny, boards: []};
  _bp.cases.forEach((c, k) => {
    if(!c || !c.board || c.board.horsCarte) return;
    out.boards.push({b: c.board, col: k % _bp.nx - dec.col, row: Math.floor(k / _bp.nx) - dec.row});
  });
  for(const x of out.boards){ out.nx = Math.max(out.nx, x.col + 1); out.ny = Math.max(out.ny, x.row + 1); }
  return out;
}
// Éditeur de la disposition (section 1 de « Carte de la fiche ») : la
// grille en vignettes, plus une colonne et une rangée libres ; un clic
// sur un board puis sur une autre place les échange (une place libre :
// le board s'y déplace). « Pivoter » tourne toute la disposition d'un
// quart de tour. Un avis propose le quart de tour quand les boards sont
// dessinés dans l'autre sens que dans VASL (demi-boards couchés sur la
// fiche, ASL 301).
function _obDisposition(ob, {el, fige, etat, rouvrir}){
  const box = el('div', {className: 'ocDispo'});
  if(!_bp || typeof obDisposition === 'undefined') return box;
  const g = _obGrilleDisposition();
  const NX = g.nx + 1, NY = g.ny + 1;
  let choisi = null;
  const agir = async (f, quarts, quoi) => {
    for(const b of box.querySelectorAll('button')) b.disabled = true;
    etat(quoi + '…');
    try {
      const msgs = [quoi, ...await _obDeplacerBoards(ob, f, quarts)];
      _obNotePdf(msgs);
      rouvrir();
      if(_obFc) _obFc.w.querySelector('.ocEtat').replaceChildren(...msgs.map(t => el('div', {textContent: t})));
    } catch(e){ etat('⚠️ ' + e.message); for(const b of box.querySelectorAll('button')) b.disabled = fige(); }
  };
  const grille = el('div', {className: 'ocDispoGrille'});
  grille.style.gridTemplateColumns = `repeat(${NX}, minmax(3.2em, max-content))`;
  const tuiles = [];
  for(let r = 0; r < NY; r++) for(let c = 0; c < NX; c++){
    const x = g.boards.find(y => y.col === c && y.row === r);
    const t = el('button', {type: 'button', className: 'ocTuile' + (x ? '' : ' ocTuileVide'), disabled: fige(),
      textContent: x ? x.b.name + (x.b.reversed ? ' ↻' : '') : '·',
      title: x ? `Board ${x.b.name}${x.b.reversed ? ' (retourné)' : ''}, colonne ${c + 1}, rangée ${r + 1} — cliquer puis cliquer sa nouvelle place`
               : `Place libre, colonne ${c + 1}, rangée ${r + 1}`});
    t.setAttribute('aria-pressed', 'false');
    t.onclick = () => {
      if(!choisi){
        if(!x) return;
        choisi = {c, r, t};
        t.classList.add('ocTuileChoisie'); t.setAttribute('aria-pressed', 'true');
        etat(`Board ${x.b.name} choisi : cliquer sa nouvelle place (un autre board : échange)`);
        return;
      }
      const a = [choisi.c, choisi.r], b = [c, r];
      choisi.t.classList.remove('ocTuileChoisie'); choisi.t.setAttribute('aria-pressed', 'false');
      choisi = null;
      if(a[0] === b[0] && a[1] === b[1]){ etat(''); return; }
      const nomA = (g.boards.find(y => y.col === a[0] && y.row === a[1]) || {b: {}}).b.name;
      agir((col, row) => obDisposition.echanger(col, row, a, b), 0,
        x ? `boards ${nomA} et ${x.b.name} échangés` : `board ${nomA} déplacé en colonne ${c + 1}, rangée ${r + 1}`);
    };
    tuiles.push(t);
    grille.append(t);
  }
  const pivot = (sens, texte, titre) => el('button', {type: 'button', textContent: texte, title: titre, disabled: fige() || !g.boards.length,
    onclick: () => agir((col, row, nx, ny) => obDisposition.pivoter(col, row, nx, ny, sens), sens,
      `disposition pivotée d’un quart de tour ${sens > 0 ? 'horaire' : 'antihoraire'}`)});
  const gauche = pivot(-1, '↺ Pivoter', 'Pivoter toute la disposition d’un quart de tour antihoraire : ce qui est en haut passe à gauche. Le sens de chaque board se règle avec « retourné ».');
  const droite = pivot(1, '↻ Pivoter', 'Pivoter toute la disposition d’un quart de tour horaire : ce qui est en haut passe à droite. Le sens de chaque board se règle avec « retourné ».');
  const avis = el('div', {className: 'ocAlerte', hidden: true});
  box.append(el('div', {className: 'ocDoux', textContent: 'Disposition : cliquer un board, puis sa nouvelle place (un autre board : les deux s’échangent ; « · » : place libre). ↻ : board retourné.'}),
    grille, el('div', {className: 'ocDispoOutils'}, gauche, droite), avis);
  // Avis : boards de VASL dans l'autre sens que les cases de la fiche.
  if(g.boards.length >= 2 && ob.carte && !fige()) Promise.all(g.boards.map(x => chargerGeoBoard(x.b.name).catch(() => null))).then(geos => {
    if(geos.some(x => !x) || !box.isConnected) return;
    if(!obDisposition.aPivoter({quarts: ob.quarts || 0, vasl: geos})) return;
    const debout = geos[0].h > geos[0].w;
    avis.textContent = debout
      ? 'Ces boards sont debout dans VASL (demi-boards), mais couchés sur le schéma de la fiche : la disposition est sans doute à pivoter d’un quart de tour (↺ ou ↻), puis le sens de chaque board à vérifier.'
      : 'Ces boards sont couchés dans VASL, mais la disposition a été pivotée : la remettre (↺ ou ↻) si la miniature ne ressemble pas au schéma.';
    avis.hidden = false;
  });
  return box;
}

// ── Bouts de carte hors carte (js/ob-horscarte.js) ─────────────
// Les unités qui entrent par un bord de la carte s'y posent en attendant
// leur tour : le long de ce bord, une colonne ou une rangée de board vierge
// (00, ou 00a / 00b à côté d'un demi-board) est ajoutée à la grille,
// recadrée pour que les hexagones continuent ceux du board voisin ; si le
// bord est une ligne de recadrage, le recadrage est plutôt étendu de
// quelques hexagones (hors jeu). Un board ajouté porte horsCarte ; un
// board étendu garde son recadrage d'avant (horsCarteAvant). Le bouton
// « Hors carte » du dialogue les retire, ou les remet.
async function _obHorsCarte(ob){
  if(!_bp || typeof obHorsCarte === 'undefined') return [];
  _obRetirerHorsCarte();
  const entrees = ob.entrees = obHorsCarte.lireEntrees(ob.texteFiche || '');
  const nx = _bp.nx, ny = _bp.ny, places = [];
  for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++){
    const c = _bp.cases[i + nx * j];
    if(c && c.board) places.push({col: i, row: j, b: c.board});
  }
  _obMajBoutonHorsCarte();
  if(!places.length || (!entrees.paires.length && !entrees.bords.length)) return [];
  const geos = new Map();
  for(const n of new Set(places.map(x => x.b.name))){
    try { geos.set(n, await chargerGeoBoard(n)); } catch(e){}
  }
  if(!_bp || _ob !== ob) return [];
  const grille = {nx, ny, boards: places.map(x => ({col: x.col, row: x.row, name: x.b.name, reversed: !!x.b.reversed,
                                                    crop: x.b.crop, ref: x.b}))};
  let p;
  try { p = obHorsCarte.planifier(grille, entrees, {vertical: (ob.vertical ? 1 : 0) + (ob.quarts || 0), geo: n => geos.get(n) || null}); }
  catch(e){ return ['⚠️ zones hors carte non calculées : ' + e.message]; }
  if(!p.bords.length) return [];
  // Recadrages étendus
  for(const e of p.etendus){
    const b = e.board.ref;
    b.horsCarteAvant = {crop: b.crop ? Object.assign({}, b.crop) : null, fh: b.fh, cropModifie: b.cropModifie};
    b.crop = e.crop.x === 0 && e.crop.y === 0 && e.crop.w <= 0 && e.crop.h <= 0 ? null : Object.assign({}, e.crop);
    b.fh = false;
    b.cropModifie = true;
  }
  // Boards vierges : la grille est refaite, les boards décalés.
  const boards = places.map(x => Object.assign(x.b, {col: x.col + p.decalage.col, row: x.row + p.decalage.row}));
  for(const a of p.ajouts){
    const nb = Object.assign(_boardNeuf(a.name), {col: a.col, row: a.row, horsCarte: true, cropModifie: true,
                                                  crop: a.crop.x === 0 && a.crop.y === 0 && a.crop.w <= 0 && a.crop.h <= 0 ? null : Object.assign({}, a.crop)});
    boards.push(nb);
  }
  if(p.ajouts.length){
    _bpPoserBoards(boards);
    while(_bp.nx < p.nx) _bpAjouterColonne();
    while(_bp.ny < p.ny) _bpAjouterLigne();
  } else for(const e of p.etendus){
    const c = _bp.cases.find(x => x && x.board === e.board.ref);
    if(c) _bpApercu(c);
  }
  _bp.horsCarte = {decalage: p.decalage, nx, ny};
  _bpRendre();
  _obMajBoutonHorsCarte();
  const NOMS = {gauche: 'à gauche', droite: 'à droite', haut: 'en haut', bas: 'en bas'};
  const msgs = p.bords.map(x => {
    const quoi = x.mode === 'etendre' ? 'recadrage étendu de ' + obHorsCarte.PROFONDEUR + ' hexagones (hors jeu)'
      : 'board ' + [...new Set(p.ajouts.filter(a => _obCoteAjout(a, x.bord, p)).map(a => a.name))].join('/') + ' ajouté';
    return `hors carte ${NOMS[x.bord]} : ${quoi} — entrée « ${x.raisons.slice(0, 2).join(' » ; « ')} »`;
  });
  return msgs.concat(p.avis.map(a => '⚠️ ' + a));
}
// L'ajout a est-il de la bande du bord s (coins compris) ?
function _obCoteAjout(a, s, p){
  return s === 'gauche' ? a.col === 0 && p.decalage.col === 1 : s === 'droite' ? a.col === p.nx - 1
       : s === 'haut' ? a.row === 0 && p.decalage.row === 1 : a.row === p.ny - 1;
}
// Retire ce que _obHorsCarte a ajouté : boards vierges (et leurs colonnes et
// rangées), recadrages étendus. → vrai si quelque chose est retiré.
function _obRetirerHorsCarte(){
  if(!_bp) return false;
  let fait = false;
  for(const c of _bp.cases){
    const b = c && c.board;
    if(b && b.horsCarteAvant){
      Object.assign(b, {crop: b.horsCarteAvant.crop, fh: b.horsCarteAvant.fh, cropModifie: b.horsCarteAvant.cropModifie});
      delete b.horsCarteAvant;
      _bpApercu(c);
      fait = true;
    }
  }
  const hc = _bp.horsCarte;
  if(_bp.cases.some(c => c && c.board && c.board.horsCarte)){
    const nx = _bp.nx, boards = [];
    _bp.cases.forEach((c, k) => {
      if(!c || !c.board || c.board.horsCarte) return;
      const col = k % nx - (hc ? hc.decalage.col : 0), row = Math.floor(k / nx) - (hc ? hc.decalage.row : 0);
      boards.push(Object.assign(c.board, {col, row}));
    });
    _bpPoserBoards(boards);
    if(hc){
      while(_bp.nx < hc.nx) _bpAjouterColonne();
      while(_bp.ny < hc.ny) _bpAjouterLigne();
    }
    fait = true;
  }
  _bp.horsCarte = null;
  if(fait) _bpRendre();
  return fait;
}
// Bouton « Hors carte » du dialogue des boards : visible quand la fiche
// lue fait entrer des unités ; retire les bouts de carte, ou les remet.
function _obMajBoutonHorsCarte(){
  const btn = _bp && _bp.w.querySelector('[data-bp="horscarte"]');
  if(!btn) return;
  const e = _ob && _ob.entrees;
  btn.hidden = !(e && (e.paires.length || e.bords.length));
  const pose = _bp.cases.some(c => c && c.board && (c.board.horsCarte || c.board.horsCarteAvant));
  btn.textContent = pose ? 'Retirer hors carte' : 'Hors carte';
  btn.title = pose ? 'Retirer les bouts de carte ajoutés pour les unités qui entrent par un bord'
                   : 'Ajouter des bouts de carte hors carte (board 00, 00a / 00b ou recadrage étendu) le long des bords où des unités entrent';
}
async function obBasculerHorsCarte(){
  const ob = _ob;
  if(!_bp || !ob) return;
  if(_obRetirerHorsCarte()){ ob.horsCarteRetire = true; _obMajBoutonHorsCarte(); _bpEtat('bouts de carte hors carte retirés'); return; }
  ob.horsCarteRetire = false;
  const msgs = await _obHorsCarte(ob);
  if(_bp) _bpEtat(msgs.length ? msgs.join(' · ') : 'aucune entrée par un bord de la carte trouvée sur la fiche');
}

// ── Carte de la fiche : proposer, faire valider, appliquer ──────
// Date, SSR et overlays lus sur la fiche (js/ob-ssr.js) ne sont pas
// appliqués d'office : ils forment une proposition (ob.prop), montrée dans
// la fenêtre « Carte de la fiche », où le joueur corrige le mois, décoche
// une modification, corrige ou ajoute un overlay, puis valide. Le tout
// passe alors par l'éditeur de Terrain SSR, comme un joueur qui règle le
// dialogue puis Apply :
// 1. le mois (options de base : il règle vergers et céréales), puis les
//    options que nomment les SSR, appliqués à tous les boards ;
// 2. overlays propres au scénario (SSRControls des boards) ;
// 3. overlays que placent les SSR, comme Add overlays.

// Nom de board de la grille d'un numéro lu (« 3 » → « 03 »).
const _obNomBoardLu = (n, noms) => !n ? (noms.length === 1 ? noms[0] : '') : /^\d+$/.test(n) ? obCarte.nomBoard(n) : n;

// → {mois, date, effets: [{e, coche}], sso: [{board, entree, regle, coche}],
//    overlays: [{coche, nom, board, hex1, hex2, ssr, texte, illisible}],
//    aVerifier, ssr, section, lu, appliquee}
async function _obProposition(ob){
  const a = ob.ssr, boards = _bpBoardsControles(), noms = boards.filter(b => !b.horsCarte).map(b => b.name);
  const p = {mois: a && a.date ? a.date.mois : null, date: a ? a.date : null, effets: [], sso: [], overlays: [],
             aVerifier: a ? a.aVerifier : [], ssr: a ? a.ssr : [], section: !!(a && a.section), lu: !!a, appliquee: false,
             modules: a && a.modules ? a.modules : [], rubble: []};
  if(a) for(const e of a.effets){
    if(e.date) continue;
    // Rubble Generation Check : déroulé sur la carte après Ok
    // (js/ob-decombres.js) ; boards nommés comme dans la grille.
    if(e.rubbleCheck){
      const r = e.rubbleCheck;
      p.rubble.push({ssr: e.ssr, portee: Object.assign({}, r, {boards: r.boards.map(n => _obNomBoardLu(n, noms)),
        hexes: r.hexes.map(h => ({board: _obNomBoardLu(h.board, noms), hex: h.hex}))})});
      continue;
    }
    if(e.overlay){
      const o = e.overlay;
      p.overlays.push(o.illisible
        ? {coche: false, nom: o.nom, board: noms.length === 1 ? noms[0] : '', hex1: '', hex2: '', ssr: e.ssr, texte: o.texte, illisible: true}
        : {coche: true, nom: o.nom, board: _obNomBoardLu(o.board, noms), hex1: o.hex1, hex2: o.hex2, ssr: e.ssr, texte: o.texte,
           deuxBoards: !!(o.board2 && o.board2 !== o.board)});
      continue;
    }
    if(e.regle && !_obRegleConnue(e.regle)) continue;
    p.effets.push({e, coche: true});
  }
  // Overlays propres au scénario : l'entrée « NN: Nom » des SSRControls
  // d'un board posé.
  if(ob.num && boards.length){
    try {
      const {ed} = await _teEditeur(boards);
      for(const o of ed.groupe){
        if(o.type !== 'Checkbox' || o.rangBoard === undefined) continue;
        const en = o.entrees.find(n => obCarte.idEntreeSso(n) === ob.num);
        if(en) p.sso.push({board: boards[o.rangBoard].name, entree: en, regle: o.regles.get(en), coche: true});
      }
    } catch(e){}
  }
  return p;
}
// Nombre de modifications retenues.
const _obNbProp = p => (p.mois && p.mois !== 6 ? 1 : 0) + p.effets.filter(x => x.coche).length
  + p.sso.filter(x => x.coche).length + p.overlays.filter(x => x.coche).length;
// La proposition attend encore d'être appliquée (Ok des boards).
function obCarteEnAttente(){
  return !!(_ob && _ob.prop && !_ob.prop.appliquee && !_ob.prop.ignoree && _obNbProp(_ob.prop) > 0);
}

async function _obAppliquerCarte(ob){
  const p = ob.prop, boards = _bpBoardsControles();
  if(!boards.length) return ['aucun board dans la grille'];
  let ed;
  try { ({ed} = await _teEditeur(boards)); } catch(e){ return ['⚠️ terrain du scénario : ' + e.message]; }
  if(!_bp) return [];
  _teReset(ed, true);
  const msgs = _obDateSsr(ed, p, boards.length);
  msgs.push(..._obSso(ed, p.sso, boards));
  if(!_bp) return msgs;
  msgs.push(...await _obOverlaysSsr(p.overlays));
  p.appliquee = true;
  return msgs;
}

// Libellé d'un effet, avec les mots du dialogue Terrain SSR.
const _obLibEffet = e => e.regle ? e.regle
  : e.val === true ? e.opt : e.val === false ? `${e.opt} non` : `${e.opt.replace(/:$/, '')} ${e.val}`;
// L'option nommée de SSRControls (celle du module d'abord) qui offre l'entrée.
function _obOptionSsr(ed, e){
  const ok = o => o.nom === e.opt && (o.type === 'Checkbox' || (o.entrees || []).includes(e.val));
  const tout = [...ed.base, ...ed.groupe];
  return tout.find(o => ok(o) && o.rangBoard === undefined) || tout.find(ok) || null;
}
const _obRegleConnue = r => !!((typeof LOS_SSR !== 'undefined' && LOS_SSR[r])
  || (typeof SSR_LOS_SEULES !== 'undefined' && SSR_LOS_SEULES[r]));

function _obDateSsr(ed, p, nb){
  const msgs = [], parSsr = new Map(), rates = [], regles = [];
  const note = (e, t) => {
    const k = e.ssr == null ? 'SSR' : 'SSR ' + e.ssr;
    if(!parSsr.has(k)) parSsr.set(k, []);
    parSsr.get(k).push(t);
  };
  const effets = p.effets.filter(x => x.coche).map(x => x.e);
  if(p.mois) effets.unshift({opt: 'Month', val: obSsr.MOIS_NOMS[p.mois - 1], prio: 0, date: true});
  for(const e of effets){
    if(e.regle){ regles.push(e.regle); note(e, e.regle); continue; }
    const o = _obOptionSsr(ed, e);
    if(!o){ rates.push(`${e.ssr ? 'SSR ' + e.ssr + ' : ' : ''}${_obLibEffet(e)} absent de Terrain SSR`); continue; }
    if(o.type === 'Checkbox') o.activer(o.texteCase, !!e.val);
    else o.activer(e.val, true);
    if(!e.date) note(e, _obLibEffet(e));
  }
  if(p.mois) msgs.push(`mois ${obSsr.MOIS_NOMS[p.mois - 1]} → ${obSsr.effetsDuMois(p.mois).join(', ')}`);
  const base = ed.base.map(o => o.regle()).join('');
  const groupe = _teReglesOptions(ed) + regles.map(r => r + '\t').join('');
  if(base || groupe){
    try {
      const cases = Array.from({length: nb}, (_, t) => _bpCaseDuRang(t));
      for(const c of cases){
        if(c.board && c.board.horsCarte) continue;         // board vierge hors carte
        c.terrain = c.terrain + '\t' + groupe;
        if(c.board) _bpTerrain(c, base + c.terrain);
      }
      const lu = [...parSsr].map(([k, v]) => `${k} → ${v.join(', ')}`);
      if(lu.length) msgs.push('appliqué à tous les boards : ' + lu.join(' ; '));
    } catch(err){ msgs.push('⚠️ terrain du scénario non appliqué : grille incomplète (case vide avant un board)'); }
  }
  _teReset(ed, false);
  msgs.push(...rates.map(r => '⚠️ ' + r));
  return msgs;
}

// Overlays des SSR retenus : posés comme par Add overlays. Un hexagone mal
// lu fait échouer l'overlay, signalé.
async function _obOverlaysSsr(liste){
  const msgs = [], poses = [];
  for(const o of liste){
    if(!o.coche) continue;
    const nom = String(o.nom || '').trim(), h1 = String(o.hex1 || '').trim(), h2 = String(o.hex2 || '').trim() || h1;
    const lib = `${nom} (${o.board ? o.board + ' ' : ''}${h1}${h2 !== h1 ? '-' + h2 : ''})`;
    if(!nom || !h1){ msgs.push(`⚠️ overlay ${lib} : nom ou hexagone manquant`); continue; }
    const c = _bp.cases.find(x => x && x.board && x.board.name === o.board);
    if(!c){ msgs.push(`⚠️ overlay ${lib} : board ${o.board || '?'} absent de la grille`); continue; }
    // Les deux hexagones donnent le sens de l'overlay : la fiche peut les
    // citer dans l'autre ordre que VASL, d'où un second essai inversé.
    const essai = async (a, b) => { try { return await ajouterOverlay(c, nom.toLowerCase(), a.toLowerCase(), b.toLowerCase()); } catch(e){ return e.message; } };
    let r = await essai(h1, h2);
    if(!/^Added Overlay/.test(r) && h2 !== h1 && _bp){
      // overlay d'un seul hexagone : le premier cité
      const r2 = /single hex/.test(r) ? await essai(h1, h1) : await essai(h2, h1);
      if(/^Added Overlay/.test(r2)) r = r2;
    }
    if(!_bp) return msgs;
    if(/^Added Overlay/.test(r)) poses.push(lib);
    else msgs.push(`⚠️ overlay ${lib} non posé (${r}) : Add overlays pour corriger`);
  }
  if(poses.length) msgs.unshift('overlays posés : ' + poses.join(', '));
  return msgs;
}

// Overlays propres au scénario retenus : cochés et appliqués à leur board
// comme dans Terrain SSR.
function _obSso(ed, sso, boards){
  const faits = [];
  for(const x of sso){
    if(!x.coche) continue;
    const o = ed.groupe.find(o => o.type === 'Checkbox' && o.rangBoard !== undefined
      && boards[o.rangBoard] && boards[o.rangBoard].name === x.board && o.entrees.includes(x.entree));
    if(!o){ faits.push(`${x.regle} introuvable`); continue; }
    o.activer(x.entree, true);
    try { _teAppliquerAuBoard(ed, o.rangBoard); faits.push(`${x.regle} (${x.entree})`); }
    catch(err){ _teReset(ed, false); faits.push(`${x.regle} non appliqué (grille incomplète)`); }
  }
  return faits.length ? ['overlays du scénario cochés : ' + faits.join(', ')] : [];
}

// ── Miniature de la carte : première étape de la validation ─────
// Les boards de la grille à leur place, image entière (composée avec
// ses SSR et overlays si l'aperçu l'a déjà faite), retournés s'ils le
// sont ; la partie hors jeu d'un board recadré (Crop boards) est voilée de
// rouge à 30 %, les bouts de carte hors carte (board vierge ajouté, partie
// ajoutée d'un recadrage étendu) de gris. Une case vide reste grise. → canvas
const OB_ROUGE_CROP = 'rgba(255, 0, 0, 0.3)';
const OB_GRIS_HORS = 'rgba(40, 40, 40, 0.45)';      // bouts de carte hors carte
async function _obMiniatureCarte(largeur){
  const nx = _bp.nx, ny = _bp.ny, cases = _bp.cases.slice(0, nx * ny);
  const infos = await Promise.all(cases.map(async c => {
    const b = c && c.board;
    if(!b) return null;
    const g = await chargerGeoBoard(b.name);
    let src = b._compPlein || null;
    if(!src){
      try {
        src = new Image();
        const u = await _fetchBoardImage(b.name);
        await new Promise((ok, ko) => { src.onload = ok; src.onerror = ko; src.src = u; });
        // SSR ou overlays : l'image composée, gardée pour l'aperçu.
        if((b.ssrList || []).length || (b.overlays || []).length)
          src = b._compPlein = await composerBoard(Object.assign({}, b, {crop: null, _comp: null, _compPlein: null}), src);
      } catch(e){ src = src && src.complete && src.naturalWidth ? src : null; }
    }
    return {b, g, src, cb: cadreBoard(b, g)};
  }));
  // Colonnes et rangées à la taille du plus grand board qu'elles portent.
  const W = Array(nx).fill(0), H = Array(ny).fill(0);
  infos.forEach((x, i) => { if(!x) return; const col = i % nx, row = Math.floor(i / nx);
    W[col] = Math.max(W[col], x.g.w); H[row] = Math.max(H[row], x.g.h); });
  for(let i = 0; i < nx; i++) if(!W[i]) W[i] = BOARD_W;
  for(let j = 0; j < ny; j++) if(!H[j]) H[j] = BOARD_H;
  const totW = W.reduce((a, v) => a + v, 0), totH = H.reduce((a, v) => a + v, 0);
  const k = largeur / totW, dpr = window.devicePixelRatio || 1;
  const cv = document.createElement('canvas');
  cv.width = Math.round(totW * k * dpr); cv.height = Math.round(totH * k * dpr);
  cv.style.width = Math.round(totW * k) + 'px'; cv.style.height = Math.round(totH * k) + 'px';
  const ctx = cv.getContext('2d');
  ctx.scale(k * dpr, k * dpr);
  ctx.imageSmoothingQuality = 'high';
  infos.forEach((x, i) => {
    const col = i % nx, row = Math.floor(i / nx);
    const X = W.slice(0, col).reduce((a, v) => a + v, 0), Y = H.slice(0, row).reduce((a, v) => a + v, 0);
    if(!x){ ctx.fillStyle = '#888'; ctx.fillRect(X, Y, W[col], H[row]); return; }
    const {b, g, src, cb} = x;
    ctx.save();
    ctx.translate(X, Y);
    if(b.reversed){ ctx.translate(g.w, g.h); ctx.scale(-1, -1); }
    if(src) ctx.drawImage(src, 0, 0, g.w, g.h);
    else { ctx.fillStyle = '#cfc9a8'; ctx.fillRect(0, 0, g.w, g.h); }
    // Hors jeu : tout ce qui sort du cadre gardé, dans le repère du board
    // (retourné avec lui).
    ctx.fillStyle = OB_ROUGE_CROP;
    const {x: cx, y: cy, w: cw, h: ch} = cb;
    if(cy > 0) ctx.fillRect(0, 0, g.w, cy);
    if(cy + ch < g.h) ctx.fillRect(0, cy + ch, g.w, g.h - cy - ch);
    if(cx > 0) ctx.fillRect(0, cy, cx, ch);
    if(cx + cw < g.w) ctx.fillRect(cx + cw, cy, g.w - cx - cw, ch);
    // Hors carte : board vierge ajouté, ou partie ajoutée d'un recadrage
    // étendu (hors du recadrage d'avant).
    ctx.fillStyle = OB_GRIS_HORS;
    if(b.horsCarte) ctx.fillRect(cx, cy, cw, ch);
    else if(b.horsCarteAvant){
      const j = cadreBoard({crop: b.horsCarteAvant.crop}, g);
      if(j.y > cy) ctx.fillRect(cx, cy, cw, j.y - cy);
      if(j.y + j.h < cy + ch) ctx.fillRect(cx, j.y + j.h, cw, cy + ch - j.y - j.h);
      if(j.x > cx) ctx.fillRect(cx, j.y, j.x - cx, j.h);
      if(j.x + j.w < cx + cw) ctx.fillRect(j.x + j.w, j.y, cx + cw - j.x - j.w, j.h);
    }
    ctx.restore();
    // Bord et numéro du board
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2 / k;
    ctx.strokeRect(X, Y, g.w, g.h);
    const t = b.name + (b.reversed ? ' (retourné)' : '');
    ctx.font = `bold ${Math.round(14 / k)}px system-ui, sans-serif`;
    const m = ctx.measureText(t), pad = 3 / k;
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillRect(X + pad, Y + pad, m.width + 2 * pad, 18 / k);
    ctx.fillStyle = '#000'; ctx.textBaseline = 'top';
    ctx.fillText(t, X + 2 * pad, Y + 2 * pad);
  });
  return cv;
}

// ── La fenêtre « Carte de la fiche » ────────────────────────────
// Mois (lu, modifiable), modifications des SSR (à cocher), overlays du
// scénario, overlays des SSR (nom, board, hexagones modifiables, ajout
// possible), SSR à vérifier, texte des SSR lu. « Valider » pose le tout ;
// « Plus tard » ferme (le bouton sous la vignette la rouvre).
let _obFc = null;
function obFermerCarteFiche(){
  if(!_obFc) return;
  _obFc.w.remove(); _obFc.voile.remove();
  _obFc = null;
}
function _obOuvrirCarteFiche(){
  const ob = _ob;
  if(!ob || !ob.prop || !_bp || _obFc) return;
  const p = ob.prop, noms = _bpBoardsControles().filter(b => !b.horsCarte).map(b => b.name);
  const voile = document.createElement('div');
  voile.className = 'voile voileRognage';
  const w = document.createElement('div');
  w.className = 'fenetre fenRognage fenObCarte';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-modal', 'true');
  w.setAttribute('aria-label', 'Carte de la fiche');
  w.innerHTML = `<div class="ft">Étape 2 : carte de la fiche à valider</div><div class="fc">
      <p class="fnote">Carte lue sur la fiche : boards, date, SSR, overlays. Vérifier la miniature, corriger ce que l’OCR a mal lu, décocher ce qui ne s’applique pas, puis « Valider ».</p>
      <div class="ocSections"></div>
      <div class="ocEtat" aria-live="polite"></div>
      <div class="fb"><button type="button" class="prim" data-oc="appliquer" title="Appliquer à la carte ce qui est coché">Valider</button><button type="button" data-oc="ignorer">Ne rien appliquer</button><button type="button" data-oc="plus-tard">Plus tard</button></div>
    </div>`;
  document.body.append(voile, w);
  _obFc = {w, voile};
  w.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Escape'){ e.preventDefault(); obFermerCarteFiche(); } });
  w.addEventListener('pointerdown', e => e.stopPropagation());
  voile.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); });
  _deplacableParTitre(w);
  const q = s => w.querySelector(`[data-oc="${s}"]`);
  const etat = t => { w.querySelector('.ocEtat').replaceChildren(...String(t).split(' · ').map(x => Object.assign(document.createElement('div'), {textContent: x}))); };
  const secs = w.querySelector('.ocSections');
  const el = (tag, props = {}, ...enf) => { const e = Object.assign(document.createElement(tag), props); e.append(...enf); return e; };
  const section = (titre, ...enf) => secs.appendChild(el('section', {className: 'ocSection'}, el('h4', {textContent: titre}), ...enf));
  const fige = () => p.appliquee || p.ignoree;
  const coche = (x, texte, titre = '') => {
    const c = el('input', {type: 'checkbox', checked: x.coche, disabled: fige()});
    c.onchange = () => { x.coche = c.checked; };
    return el('label', {className: 'coche ocLigne', title: titre}, c, el('span', {textContent: texte}));
  };

  // 1. Boards : miniature de la carte, à comparer au schéma de la fiche
  const mini = el('div', {className: 'ocMini', textContent: 'Miniature de la carte…'});
  const actualiser = el('button', {type: 'button', textContent: 'Actualiser', title: 'Redessiner après une correction de la grille (boards, flip, Crop boards)'});
  const dessinerMini = async () => {
    mini.textContent = 'Miniature de la carte…';
    try {
      const cv = await _obMiniatureCarte(Math.max(200, Math.min(520, (w.clientWidth || 540) - 40)));
      if(_obFc && _obFc.w === w) mini.replaceChildren(cv);
    } catch(e){ mini.textContent = '⚠️ miniature impossible : ' + e.message; }
  };
  actualiser.onclick = dessinerMini;
  const rouvrir = () => { obFermerCarteFiche(); _obOuvrirCarteFiche(); };
  section('1. Boards et zone en jeu', mini,
    el('div', {className: 'ocDoux', textContent: 'À comparer au schéma de la fiche : numéros, place, sens des boards. En rouge transparent : la partie hors jeu (Crop boards). Une place fausse se corrige dans la disposition ; un board mal lu ou illisible se choisit ci-dessous ; le reste se corrige dans la grille, puis « Actualiser ».'}),
    actualiser, _obDisposition(ob, {el, fige, etat, rouvrir}), _obChoixBoards(ob, {el, fige, etat, rouvrir}));
  w._dessinerMini = dessinerMini;

  // Date
  const mois = el('select', {disabled: fige()});
  mois.setAttribute('aria-label', 'Mois du scénario');
  mois.add(new Option('— non réglé (June, défaut de VASL) —', ''));
  obSsr.MOIS_NOMS.forEach((m, k) => mois.add(new Option(m, String(k + 1), false, p.mois === k + 1)));
  const effMois = el('div', {className: 'ocDoux'});
  const majMois = () => { effMois.textContent = p.mois ? '→ ' + obSsr.effetsDuMois(p.mois).join(', ') : '→ céréales en saison, vergers en saison'; };
  mois.onchange = () => { p.mois = mois.value ? +mois.value : null; majMois(); };
  majMois();
  section('2. Date du scénario',
    el('div', {className: p.date ? 'ocDoux' : 'ocAlerte', textContent: p.date ? `Lue : ${p.date.texte}${p.date.approx ? ' (saison)' : ''}` : (p.lu ? 'Date non lue sur la fiche' : 'Texte de la fiche non lu')}),
    el('label', {className: 'ocLigne'}, el('span', {textContent: 'Mois '}), mois), effMois);

  // Modifications de terrain des SSR
  if(p.effets.length) section('3. Terrain (SSR)', ...p.effets.map(x => {
    const r = p.ssr.find(s => s.n === x.e.ssr);
    return coche(x, `${x.e.ssr ? 'SSR ' + x.e.ssr + ' : ' : ''}${_obLibEffet(x.e)}`, r ? r.texte : '');
  }));
  else section('3. Terrain (SSR)', el('div', {className: p.section ? 'ocDoux' : 'ocAlerte',
    textContent: p.section ? 'Aucune modification de terrain reconnue dans les SSR.' : 'Section des SSR non trouvée sur la fiche : à régler dans Terrain SSR.'}));

  // Overlays du scénario (SSRControls des boards)
  if(p.sso.length) section('4. Overlays du scénario (VASL)', ...p.sso.map(x => coche(x, `${x.regle} (${x.entree}) sur le board ${x.board}`)));

  // Overlays des SSR
  const liste = el('div', {className: 'ocOverlays'});
  const ligneOvr = o => {
    const c = el('input', {type: 'checkbox', checked: o.coche, disabled: fige()});
    c.onchange = () => { o.coche = c.checked; };
    const champ = (k, ph, lg) => { const i = el('input', {value: o[k] || '', placeholder: ph, disabled: fige(), autocomplete: 'off', spellcheck: false});
      i.style.width = lg; i.setAttribute('aria-label', ph); i.oninput = () => { o[k] = i.value.trim(); if(i.value.trim()) { o.coche = true; c.checked = true; } }; return i; };
    const b = el('select', {disabled: fige()});
    b.setAttribute('aria-label', 'Board');
    b.add(new Option('board ?', ''));
    for(const n of noms) b.add(new Option(n, n, false, n === o.board));
    if(o.board && !noms.includes(o.board)) b.add(new Option(o.board + ' (absent)', o.board, false, true));
    b.onchange = () => { o.board = b.value; };
    const lig = el('div', {className: 'ocOvr' + (o.illisible ? ' ocIllisible' : ''), title: o.texte ? `${o.ssr ? 'SSR ' + o.ssr + ' : ' : ''}« ${o.texte} »` : 'Overlay ajouté à la main'},
      c, champ('nom', 'overlay', '5.5em'), b, champ('hex1', 'hex 1', '4em'), champ('hex2', 'hex 2', '4em'));
    if(o.illisible) lig.append(el('span', {className: 'ocAlerte', textContent: `lu « ${o.texte} »`}));
    else if(o.deuxBoards) lig.append(el('span', {className: 'ocAlerte', textContent: 'sur deux boards'}));
    return lig;
  };
  liste.append(...p.overlays.map(ligneOvr));
  const ajout = el('button', {type: 'button', textContent: '+ Overlay', disabled: fige(), title: 'Ajouter un overlay que la lecture a manqué'});
  ajout.onclick = () => { const o = {coche: true, nom: '', board: noms.length === 1 ? noms[0] : '', hex1: '', hex2: ''}; p.overlays.push(o); liste.append(ligneOvr(o)); };
  section('5. Overlays des SSR', ...(p.overlays.length ? [] : [el('div', {className: 'ocDoux', textContent: 'Aucun overlay cité par les SSR.'})]), liste, ajout);

  // SSR de module (« See TotR SSR ») et Rubble Generation Check
  if(p.modules.length || p.rubble.length){
    const lignes = [];
    for(const m of p.modules) lignes.push(el('div', {className: 'ocDoux', textContent: m === 'TotR'
      ? 'SSR TotR (Twilight of the Reich) en vigueur : règles de jeu et de mise en place à appliquer par les joueurs ; achats WFP (TotR3) non traités ici.'
      : `SSR ${m} en vigueur : à appliquer par les joueurs.`}));
    for(const r of p.rubble) lignes.push(el('div', {textContent: `${r.ssr ? 'SSR ' + r.ssr + ' : ' : ''}${_obLibPortee(r.portee)} — proposé après Ok, sur la carte en place (fenêtre « Rubble Generation Check »), avant la mise en place.`}));
    section('6. SSR de module', ...lignes);
  }

  // À vérifier, texte lu
  if(p.aVerifier.length) section('À vérifier à la main', ...p.aVerifier.map(r =>
    el('div', {className: 'ocAlerte', textContent: `${r.n ? 'SSR ' + r.n : 'SSR'} : ${r.texte}`})));
  if(p.ssr.length) secs.appendChild(el('details', {className: 'ocTexte'}, el('summary', {textContent: 'Texte des SSR lu sur la fiche'}),
    ...p.ssr.map(r => el('p', {textContent: `${r.n ? r.n + '. ' : ''}${r.texte}`}))));

  if(p.appliquee) etat('Déjà appliqué : corriger dans Terrain SSR et Add overlays.');
  else if(p.ignoree) etat('Rien n’a été appliqué.');
  q('appliquer').disabled = q('ignorer').disabled = fige();
  q('plus-tard').onclick = () => obFermerCarteFiche();
  q('ignorer').onclick = () => { p.ignoree = true; obFermerCarteFiche(); _obMajBoutonCarte(); _obNotePdf(['modifications de la carte de la fiche écartées']); };
  q('appliquer').onclick = async () => {
    q('appliquer').disabled = q('ignorer').disabled = true;
    etat('Application…');
    const msgs = await _obAppliquerCarte(ob);
    if(_obFc && _obFc.w === w){
      etat(msgs.join(' · ') || 'Rien à appliquer.');
      dessinerMini();
      for(const x of w.querySelectorAll('input, select')) x.disabled = true;
      ajout.disabled = true;
      q('plus-tard').textContent = 'Fermer';
    }
    _obMajBoutonCarte();
    _obNotePdf(msgs.length ? msgs : ['carte de la fiche : rien à appliquer']);
  };
  setTimeout(() => { if(_profil === 'pc') q('appliquer').focus(); dessinerMini(); }, 0);
}
// Cases du schéma de la fiche, une ligne chacune : la découpe de la case,
// ce qui y a été lu, et le board à y mettre — numéros lus proposés
// (boutons), ou tout board de la liste VASL (champ et liste) — avec son
// sens. Une case illisible est signalée et attend un choix ; « Poser »
// met le board dans la grille (_obCorrigerBoard) et redessine la fenêtre.
function _obChoixBoards(ob, {el, fige, etat, rouvrir}){
  const places = _obPlacesFiche(ob), box = el('div', {className: 'ocBoards'});
  if(!places.length) return box;
  const fiche = ob.fiche;
  const nomsVasl = (_bp && _bp.liste || []).map(nomDuLibelle);
  const dl = el('datalist', {id: 'ocBoardsVasl'});
  for(const n of [...new Set(nomsVasl)]) dl.append(el('option', {value: n}));
  box.append(dl);
  const normaliser = t => { t = String(t || '').trim(); return /^\d{1,2}$/.test(t) ? obCarte.nomBoard(t) : t; };
  for(const pl of places){
    // board dans la grille à la place de la case (hors carte retiré)
    const dec = _bp && _bp.horsCarte ? _bp.horsCarte.decalage : {col: 0, row: 0};
    const cg = _bp && _bp.cases[pl.col + dec.col + (_bp.nx) * (pl.row + dec.row)];
    const dansGrille = cg && cg.board && !cg.board.horsCarte ? cg.board : null;
    const illisible = !pl.numero, absent = !!pl.absent;
    const lig = el('div', {className: 'ocBoard' + (illisible || absent ? ' ocIllisible' : '')});
    // Découpe de la case sur la fiche
    const [x, y, w, h] = pl.cas, k = Math.min(1, 150 / w, 60 / h) * 1.5;
    const src = document.createElement('canvas');
    src.width = w; src.height = h;
    const d = new Uint8ClampedArray(w * h * 4);
    for(let j = 0; j < h; j++) d.set(fiche.rgba.d.subarray(((y + j) * fiche.rgba.w + x) * 4, ((y + j) * fiche.rgba.w + x + w) * 4), j * w * 4);
    src.getContext('2d').putImageData(new ImageData(d, w, h), 0, 0);
    const cv = el('canvas', {className: 'ocDecoupe', width: Math.round(w * k), height: Math.round(h * k), title: 'Case du schéma de la fiche'});
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    // Ce qui a été lu
    const lu = illisible ? 'numéro illisible'
      : `lu « ${pl.numero} »${pl.conf ? ` (${Math.round(pl.conf)} %)` : ''}${absent ? ', absent de la liste VASL' : ''}`;
    const sens = pl.legende ? `${pl.reversed ? 'retourné' : 'à l’endroit'} d’après la légende (${pl.legende})`
      : pl.sens === 'incertain' ? 'sens incertain' : pl.sens ? (pl.reversed ? 'retourné' : 'à l’endroit') : '';
    const info = el('div', {className: 'ocBoardInfo'},
      el('div', {textContent: `Case ${pl.col + 1},${pl.row + 1} : ${lu}`, className: illisible || absent ? 'ocAlerte' : ''}),
      sens ? el('div', {className: 'ocDoux', textContent: sens}) : '',
      el('div', {className: 'ocDoux', textContent: dansGrille ? `Dans la grille : ${dansGrille.name}${dansGrille.reversed ? ' (retourné)' : ''}` : 'Dans la grille : case vide'}));
    // Choix
    const champ = el('input', {value: dansGrille ? dansGrille.name : (pl.propositions && pl.propositions[0] ? pl.propositions[0].nom : ''),
      placeholder: 'board', disabled: fige(), autocomplete: 'off', spellcheck: false});
    champ.setAttribute('list', 'ocBoardsVasl');
    champ.setAttribute('aria-label', `Board de la case ${pl.col + 1},${pl.row + 1}`);
    champ.style.width = '5em';
    const ret = el('input', {type: 'checkbox', checked: dansGrille ? !!dansGrille.reversed : !!pl.reversed, disabled: fige()});
    const poser = el('button', {type: 'button', textContent: dansGrille ? 'Corriger' : 'Poser', disabled: fige(),
      title: 'Mettre ce board dans la grille, à la place de la case, recadré d’après la fiche'});
    const props = (pl.propositions || []).filter(x => !dansGrille || x.nom !== dansGrille.name).map(x =>
      el('button', {type: 'button', className: 'ocPropo', textContent: x.nom, disabled: fige(),
        title: `Lu « ${x.board} » à ${x.conf} %`, onclick: () => { champ.value = x.nom; champ.focus(); }}));
    poser.onclick = async () => {
      const nom = normaliser(champ.value);
      if(nom && nomsVasl.length && !nomsVasl.includes(nom)){ etat(`⚠️ board « ${nom} » absent de la liste VASL`); champ.focus(); return; }
      poser.disabled = true;
      etat(nom ? `Board ${nom} en cours de pose…` : 'Case vidée…');
      try {
        const msgs = await _obCorrigerBoard(ob, pl, nom, ret.checked);
        _obNotePdf(msgs);
        rouvrir();
        if(_obFc) _obFc.w.querySelector('.ocEtat').replaceChildren(...msgs.map(t => el('div', {textContent: t})));
      } catch(e){ etat('⚠️ ' + e.message); poser.disabled = false; }
    };
    champ.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); poser.click(); } });
    const choix = el('div', {className: 'ocBoardChoix'},
      ...(props.length ? [el('span', {className: 'ocDoux', textContent: 'Proposé : '}), ...props] : []),
      champ, el('label', {className: 'coche'}, ret, el('span', {textContent: 'retourné'})), poser);
    lig.append(cv, info, choix);
    box.append(lig);
  }
  return box;
}
// Messages ajoutés sous la vignette de la fiche.
function _obNotePdf(msgs){
  const n = _bp && _bp.w.querySelector('.bpPdfNote');
  if(n) n.append(...msgs.map(x => Object.assign(document.createElement('div'), {textContent: x})));
}
// Bouton sous la vignette : rouvre la fenêtre, dit si elle attend.
function _obMajBoutonCarte(){
  const box = _bp && _bp.w.querySelector('.bpPdf');
  if(!box || !_ob || !_ob.prop) return;
  let b = box.querySelector('.bpPdfCarte');
  if(!b){
    b = Object.assign(document.createElement('button'), {type: 'button', className: 'bpPdfCarte'});
    b.onclick = () => _obOuvrirCarteFiche();
    box.insertBefore(b, box.querySelector('.bpPdfNote'));
  }
  const p = _ob.prop;
  b.textContent = p.appliquee ? 'Carte de la fiche ✓' : p.ignoree ? 'Carte de la fiche (écartée)' : `Carte de la fiche : ${_obNbProp(p)} à valider…`;
  b.classList.toggle('prim', !p.appliquee && !p.ignoree);
}

// ── 2. L'OB, lu en tâche de fond ────────────────────────────────
// Chaque page retenue pour l'OB (ob.pagesOb) l'une après l'autre ; ses
// cases gardent leur page (c.fiche, c.page), pour la découpe et la relecture.
async function _obLireOb(ob){
  const pages = ob.pagesOb && ob.pagesOb.length ? ob.pagesOb : [ob.fiche];
  ob.cases = []; ob.sg = [];
  try {
    for(const page of pages){
      if(ob.arret || _ob !== ob) break;
      // Une page autre que celle du schéma est une page de suite : son OB
      // commence en haut, sous le titre.
      await obLecture.lireFiche(page, {
        arret: () => ob.arret, suite: page !== ob.fiche,
        surSeparation: sep => {
          if(_ob !== ob) return;
          for(const c of sep.cases){ c.fiche = page; c.page = page.page; }
          ob.sep = ob.sep || sep;
          ob.cases = ob.cases.concat(sep.cases);
          if(ob.fen) _obRendre();
        },
        avantLecture: (cases, cadres) => _obSousGroupes(ob, cases, cadres, page),
        surCase: c => { if(_ob === ob && ob.fen) _obRendreCase(c); _obMajEtat(); },
      });
    }
  } catch(e){
    if(!(e && e.message === OB_ARRET) && _ob === ob) ob.erreur = e.message || String(e);
  }
  if(_ob === ob){ ob.fini = true; _obMajEtat(); }
}
function _obProgression(){ _obMajEtat(); }

// Sous-groupes (une formation : ses pions sur une rangée, son titre
// au-dessus) : titres lus avant les pions, pour que la nation nommée dans
// l'en-tête du cadre (« (Romanian) 14th Infantry Division ») serve à les lire.
async function _obSousGroupes(ob, cases, cadres, page = ob.fiche){
  const sg = obLecture.sousGroupes(cases);
  for(const s of sg){
    s.nat = s.cases[0].nat;
    for(const c of s.cases) c.sg = s;
  }
  ob.sg = (ob.sg || []).concat(sg);
  if(ob.fen) _obRendre();
  try {
    await obLecture.lireTitres(page, sg, cadres, {arret: () => ob.arret,
      surTitre: x => { if(_ob === ob) _obRendreSg(x); }});
  } catch(e){ if(e && e.message === OB_ARRET) throw e; }
  obLecture.nationsDesTitres(sg);
  for(const s of sg){
    for(const c of s.cases) c.nat = s.nat;
    if(!s.vt) s.vt = _obVt(s.nat);
    if(_ob === ob) _obRendreSg(s);
  }
}
// Code de nation de VASL Tools (VT_NATIONS) d'une nation de l'OB.
const OB_VT = Object.freeze({GERMAN: 'germans', ITALIAN: 'italian', Eritrean: 'eritrean', FINNISH: 'finland',
  'AXIS MINOR': 'axminor', Hungarian: 'hungary', JAPANESE: 'japanese', 'ALLIED MINOR': 'alminor', Ethiopian: 'ethiopians',
  Polish: 'poland', RUSSIAN: 'russian', AMERICAN: 'americans', Army: 'americans', 'Early (P.A.)': 'philippines',
  'U.S.M.C.': 'usmc', BRITISH: 'british', FRENCH: 'french', 'FREE FRENCH': 'free-french', 'VICHY FRENCH': 'french-vichy',
  CHINESE: 'chinagmd', 'G.M.D.': 'chinagmd', Red: 'commchina', PARTISAN: 'partisans'});
const _obVt = nat => OB_VT[nat] || '';

// Boards : Ok ouvre le panneau, Cancel abandonne la lecture.
function obFermetureBoards(valide){
  obFermerCarteFiche();
  if(_ob && !valide && !_ob.fen) obAbandonner();
}
function obApresBoards(){
  if(!_ob || _ob.fen) return;
  if(_ob.prop && _ob.prop.rubble.length && !_ob.decombres) _obOuvrirDecombres(() => ouvrirPanneauOb());
  else ouvrirPanneauOb();
}

// ── 3. Le panneau « OB du scénario » ────────────────────────────
async function ouvrirPanneauOb(){
  const ob = _ob;
  if(!ob) return;
  if(ob.fen){ ob.fen.hidden = false; if(ob.rappel) ob.rappel.hidden = true; return; }
  const w = document.createElement('div');
  w.className = 'fenetre fenOb';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'OB du scénario');
  w.innerHTML = `<div class="ft">Étape 3 : OB du scénario<span class="obBoutons"><button type="button" class="obFermer" data-ob="reduire" aria-label="Réduire" title="Réduire (le panneau se rouvre par le bouton « OB du scénario »)">–</button><button type="button" class="obFermer" data-ob="quitter" aria-label="Fermer" title="Fermer l’OB du scénario">×</button></span></div>
    <div class="fc"><div class="obEtat"><progress value="0" max="1"></progress><span></span>
      <button type="button" data-ob="arreter">Arrêter</button>
      <button type="button" class="prim" data-ob="valider" hidden title="L’OB est en place : terminer (les pions posés restent sur la carte)">Valider</button>
      <button type="button" data-ob="decombres" hidden title="Rubble Generation Check (SSR TotR4.3) demandé par la fiche, avant la mise en place">Décombres…</button>
      <button type="button" data-ob="boites" hidden title="Poser chaque formation sur la carte, dans un panneau de notes VASL Tools à son nom et aux couleurs de sa nation">Poser en boîtes</button></div>
      <div class="obCorps"></div>
      <p class="fnote">Glisser un pion vers la carte, ou cliquer pour le poser au centre ; au doigt, toucher puis toucher la carte.
      Le compteur baisse à chaque pose. Rien n'est posé tout seul.</p></div>`;
  document.body.appendChild(w);
  ob.fen = w;
  w.addEventListener('pointerdown', e => e.stopPropagation());
  w.addEventListener('keydown', e => e.stopPropagation());
  _deplacableParTitre(w);
  // Les boutons de la barre de titre ne la déplacent pas (sinon la capture
  // du pointeur par le titre avale leur clic).
  for(const b of w.querySelectorAll('.ft button')) b.addEventListener('pointerdown', e => e.stopPropagation());
  w.querySelector('[data-ob="reduire"]').onclick = () => _obReduire();
  w.querySelector('[data-ob="quitter"]').onclick = () => _obQuitter();
  // Échap : comme les autres fenêtres
  w.addEventListener('keydown', e => { if(e.key === 'Escape'){ e.preventDefault(); _obQuitter(); } });
  w.querySelector('[data-ob="boites"]').onclick = () => _obPoserBoites(ob.sg || []);
  w.querySelector('[data-ob="valider"]').onclick = () => _obValider();
  const bd = w.querySelector('[data-ob="decombres"]');
  bd.hidden = !(ob.prop && ob.prop.rubble.length);
  bd.onclick = () => _obOuvrirDecombres();
  w.querySelector('[data-ob="arreter"]').onclick = () => { ob.arret = true; obOcr.arreter(); _obMajEtat(); };
  try { await chargerBDD(); } catch(e){}
  if(_ob !== ob) return;
  _obRendre();
  _obMajEtat();
}
// Fermer : la lecture s'arrête, le panneau disparaît. Les pions déjà posés
// restent sur la carte ; une confirmation évite de perdre l'OB par mégarde.
function _obQuitter(){
  const ob = _ob;
  if(!ob) return;
  if(!confirm('Fermer l’OB du scénario ? Les pions déjà posés restent sur la carte ; pour le retrouver, il faudra relire le PDF.')) return;
  obAbandonner();
}
// Valider (dernière étape) : l'OB est en place, le panneau se ferme. Les
// pions posés restent ; s'il en reste à poser, le joueur confirme.
function _obValider(){
  const ob = _ob;
  if(!ob) return;
  const reste = (ob.cases || []).reduce((t, c) => t + (typeof c.reste === 'number' && c.reste > 0 ? c.reste : 0), 0);
  if(reste && !confirm(`Valider l’OB du scénario ? ${reste} pion(s) restent à poser ; pour les retrouver, il faudra relire le PDF.`)) return;
  obAbandonner();
}
// Réduit : un bouton flottant le rouvre (en tactile, la carte reste libre).
function _obReduire(){
  const ob = _ob;
  if(!ob || !ob.fen) return;
  ob.fen.hidden = true;
  if(!ob.rappel){
    ob.rappel = document.createElement('button');
    ob.rappel.type = 'button';
    ob.rappel.className = 'obRappel';
    ob.rappel.textContent = '♟ OB du scénario';
    ob.rappel.onclick = () => ouvrirPanneauOb();
    document.body.appendChild(ob.rappel);
  }
  ob.rappel.hidden = false;
}
function _obMajEtat(){
  const ob = _ob;
  if(!ob || !ob.fen) return;
  const p = obOcr.progression(), lues = (ob.cases || []).filter(c => c.verdict).length, n = (ob.cases || []).length;
  const pr = ob.fen.querySelector('.obEtat progress'), t = ob.fen.querySelector('.obEtat span');
  const fini = ob.fini || ob.arret;
  pr.hidden = fini;
  pr.max = Math.max(1, p.total); pr.value = p.faits;
  t.textContent = ob.erreur ? '⚠️ ' + ob.erreur
    : ob.arret && !ob.fini ? `Lecture arrêtée : ${lues} case(s) sur ${n} lue(s).`
    : fini ? `${ob.nom} : ${n} case(s) lue(s).`
    : `Lecture de l’OB… ${lues} / ${n || '?'} case(s)`;
  ob.fen.querySelector('[data-ob="arreter"]').hidden = fini;
  ob.fen.querySelector('[data-ob="boites"]').hidden = !fini || !(ob.sg && ob.sg.length);
  ob.fen.querySelector('[data-ob="valider"]').hidden = !fini;
}

const OB_NOMS_NAT = Object.freeze({Army: 'AMERICAN (Army)', 'U.S.M.C.': 'AMERICAN (U.S.M.C.)',
  'Early (P.A.)': 'AMERICAN (Early P.A.)', 'G.M.D.': 'CHINESE (G.M.D.)', Red: 'CHINESE (Red)',
  Eritrean: 'ITALIAN (Eritrean)', Hungarian: 'AXIS MINOR (Hungarian)', Polish: 'ALLIED MINOR (Polish)',
  Ethiopian: 'ALLIED MINOR (Ethiopian)', 'FREE FRENCH': 'FREE FRENCH (pions French)',
  'VICHY FRENCH': 'VICHY FRENCH (pions French)'});
const _obNomNat = n => n === '?' ? '? (à choisir)' : (OB_NOMS_NAT[n] || n);

// Nations proposées, par camp. Free French et Vichy n'ont pas d'entrée dans
// la National Capabilities Chart : ils se lisent avec les pions French
// (obLecture.natDonnees) mais gardent leur nom et leur boîte VASL Tools.
// Une nation des données absente des deux camps va dans « Autres ».
const OB_CAMPS = Object.freeze([
  ['Axe', ['GERMAN', 'ITALIAN', 'Eritrean', 'JAPANESE', 'FINNISH', 'AXIS MINOR', 'Hungarian', 'VICHY FRENCH']],
  ['Alliés', ['AMERICAN', 'Army', 'Early (P.A.)', 'U.S.M.C.', 'BRITISH', 'RUSSIAN', 'FRENCH', 'FREE FRENCH',
    'CHINESE', 'G.M.D.', 'Red', 'ALLIED MINOR', 'Polish', 'Ethiopian', 'PARTISAN']],
]);
function obNationsParCamp(){
  const connues = n => !!OB_REF.chart[obLecture.natDonnees(n)];
  const camps = OB_CAMPS.map(([camp, ns]) => [camp, ns.filter(connues)]);
  const rangees = new Set(camps.flatMap(([, ns]) => ns));
  const autres = Object.keys(OB_REF.chart).filter(n => !rangees.has(n));
  if(autres.length) camps.push(['Autres', autres]);
  return camps;
}
const obCampDe = nat => (obNationsParCamp().find(([, ns]) => ns.includes(nat)) || [null])[0];
// Liste déroulante des nations : « ? », puis un groupe par camp.
function _obOptionsNation(sel, courant){
  sel.add(new Option(_obNomNat('?'), '?', false, courant === '?' || !courant));
  for(const [camp, ns] of obNationsParCamp()){
    const g = document.createElement('optgroup');
    g.label = camp;
    for(const n of ns) g.appendChild(new Option(_obNomNat(n), n, false, n === courant));
    sel.appendChild(g);
  }
}

// Groupes : un par cadre d'OB (nation lue, ou à choisir), dans l'ordre.
function _obRendre(){
  const ob = _ob;
  if(!ob || !ob.fen) return;
  const corps = ob.fen.querySelector('.obCorps');
  if(!ob.sep){ corps.textContent = 'Séparation des OB…'; return; }
  corps.replaceChildren();
  const groupes = new Map();
  // pages dans l'ordre ; une case pas encore rangée dans une formation suit
  const ordre = ob.sg ? ob.sg.flatMap(x => x.cases).concat((ob.cases || []).filter(c => !c.sg)) : ob.cases;
  for(const c of ordre){
    const k = (c.page || 0) + '|' + String(c.nat) + '|' + c.groupe;
    if(!groupes.has(k)) groupes.set(k, {nat: c.nat, groupe: c.groupe, cases: []});
    groupes.get(k).cases.push(c);
  }
  for(const gr of groupes.values()){
    // Un cadre où rien n'est reconnu (piste des tours, règles…) est replié.
    const boite = document.createElement('details');
    boite.className = 'obGroupe';
    boite.open = true;
    gr.boite = boite;
    const titre = document.createElement('summary');
    titre.className = 'obTitre';
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Nation de cet OB');
    _obOptionsNation(sel, gr.nat);
    const camp = document.createElement('span');
    camp.className = 'obCamp';
    const majCamp = () => { const k = obCampDe(sel.value); camp.textContent = k || ''; camp.dataset.camp = {Axe: 'axe', 'Alliés': 'allies'}[k] || (k ? 'autres' : ''); };
    majCamp();
    sel.onchange = () => { majCamp(); _obChangerNation(gr, sel.value); };
    titre.append(sel, camp);
    const liste = document.createElement('div');
    liste.className = 'obListe';
    boite.append(titre, liste);
    corps.appendChild(boite);
    for(const c of gr.cases){
      if(c.sg && c.sg.cases[0] === c){
        c.sg.el = document.createElement('div');
        c.sg.el.className = 'obSg';
        liste.appendChild(c.sg.el);
        _obRendreSg(c.sg);
      }
      c.el = document.createElement('div');
      c.el.className = 'obCase';
      c.gr = gr;
      liste.appendChild(c.el);
      _obRendreCase(c);
    }
    _obReplier(gr);
  }
}
function _obReplier(gr){
  if(!gr.boite) return;
  const lues = gr.cases.filter(c => c.verdict), vues = lues.filter(c => c.el && !c.el.classList.contains('illisible'));
  const rien = lues.length === gr.cases.length && !vues.length;
  gr.boite.open = !rien;
  gr.boite.classList.toggle('vide', rien);
  gr.boite.title = rien ? `${gr.cases.length} case(s), aucun pion reconnu` : '';
}

// Nation choisie par le joueur : les cases de ce cadre sont relues.
async function _obChangerNation(gr, nat){
  const ob = _ob;
  for(const c of gr.cases){ c.nat = nat; c.verdict = null; c.pion = null; c.reste = undefined; _obRendreCase(c); }
  for(const x of new Set(gr.cases.map(c => c.sg).filter(Boolean)))
    if(x.cases.every(c => c.nat === nat)){ x.nat = nat; x.vt = _obVt(nat); _obRendreSg(x); }
  _obMajEtat();
  try { await obOcr.demarrer({surProgression: _obProgression}); } catch(e){ return; }
  ob.arret = false; ob.fini = false;
  await Promise.all(gr.cases.map(async c => {
    const f = c.fiche || ob.fiche;
    try { Object.assign(c, await obLecture.lireCase({g: f.gris, rgba: f.rgba}, c.cas, nat)); }
    catch(e){ c.verdict = 'erreur de lecture'; c.pion = {genre: 'inconnu'}; }
    if(_ob === ob) { _obRendreCase(c); _obMajEtat(); }
  }));
  if(_ob === ob){ ob.fini = true; _obMajEtat(); }
}

// Découpe du scan (la case et ses chiffres rouges dessous).
function _obDecoupe(c){
  const f = (c.fiche || _ob.fiche).rgba, [x, y, w, h] = c.cas;
  const z = obImage.trancheCouleur(f, y, y + Math.round(h * 1.5), x, x + w);
  const cv = document.createElement('canvas');
  cv.width = z.w; cv.height = z.h;
  cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(z.d), z.w, z.h), 0, 0);
  cv.className = 'obScan';
  cv.title = 'Case lue sur la fiche' + (c.page && _ob.pages && _ob.pages.length > 1 ? `, page ${c.page}` : '');
  return cv;
}

// Case de palette du pion : définition développée, couche de l'image
// voulue au premier plan (niveau du trait emb2 = rang de l'image), comme
// le joueur qui ferait défiler les couches de la case de la palette.
function _obSlot(gpid, image){
  const x = _bdd && _bdd.parGpid.get(String(gpid));
  if(!x) return null;
  const def = developperDefinition(x.cmd);
  if(!def) return null;
  const S = def.S.slice();
  let nom = x.n;
  if(image){
    for(const l of _parseLayers({typ: def.T, eta: S})){
      const k = l.images.findIndex(s => s.replace(/^.*\//, '').replace(/\.(svg|gif|png)$/i, '') === image);
      if(k < 0) continue;
      const v = String(S[l.i] || '');
      S[l.i] = /^-?\d+/.test(v) ? v.replace(/^-?\d+/, String(k + 1)) : String(k + 1);
      break;
    }
  }
  return {n: nom, g: x.g, cmd: '+/null/' + encoderTraits(def.T) + '/' + encoderTraits(S)};
}
// Candidats VASL d'un pion lu : [{gpid, image, libelle}]
function _obCandidats(c){
  const p = c.pion || {}, out = [], vu = new Set();
  const aj = (gpid, image, libelle) => {
    const k = gpid + '|' + image;
    if(!gpid || vu.has(k)) return;
    vu.add(k); out.push({gpid, image, libelle});
  };
  // Pion pris dans la palette par le joueur : c'est lui, et lui seul.
  if(p.choisi && p.choisi.slot) return [{gpid: p.choisi.gpid, image: null, libelle: p.choisi.libelle, slot: p.choisi.slot}];
  if(['squad', 'HS', 'crew'].includes(p.genre) && p.image) aj(p.cases && p.cases[0] && p.cases[0][0], p.image, `${p.genre} ${p.valeur}`);
  if(p.genre === 'leader'){
    const l = ((OB_REF.leaders || {})[obLecture.natDonnees(c.nat)] || {})[p.valeur];
    if(l){ const im = Object.keys(l)[0]; aj(l[im][0][0], im, `leader ${p.valeur}`); }
  }
  if(p.ref) aj(p.ref.gpid, p.ref.image, _obLibelle(p.genre, p.ref));
  if(p.choisi) aj(p.choisi.gpid, p.choisi.image, _obLibelle(p.genre, p.choisi));
  if(!p.ref && !p.choisi && p.candidats) for(const r of p.candidats) if(r && r.gpid) aj(r.gpid, r.image, _obLibelle(p.genre, r));
  return out;
}
function _obLibelle(genre, r){
  if(genre === 'sw') return `${r.type || ''} ${r.valeurs || ''}`.trim();
  if(genre === 'canon') return `${r.type || ''} ${r.calibre || ''} ${r.nom_vt || r.nom || ''}`.trim();
  if(genre === 'vehicule') return `${r.nom_vt || r.nom || ''} ${r.calibre || ''}`.trim();
  return r.nom || '';
}
const _obQte = c => c.q === null || c.q === undefined ? null : c.q;

function _obRendreCase(c){
  if(!c.el) return;
  const el = c.el;
  el.replaceChildren();
  el.className = 'obCase';
  const p = c.pion;
  if(!c.verdict){
    el.classList.add('attente');
    el.append(_obDecoupe(c), Object.assign(document.createElement('span'), {className: 'obTexte', textContent: _ob && _ob.arret ? 'non lu (arrêté)' : 'lecture…'}));
    return;
  }
  const cands = _obCandidats(c);
  const ambigu = !!(p && (p.ambigu || (p.candidats && !p.ref && !p.choisi && cands.length > 1)));
  const identifie = cands.length === 1 && !ambigu;
  if(c.reste === undefined) c.reste = _obQte(c);
  const texte = document.createElement('span');
  texte.className = 'obTexte';
  texte.textContent = identifie ? cands[0].libelle + (p.probable ? ' (probable)' : '') : _obResume(c);
  texte.title = c.verdict + (c.qlu ? `  — quantité lue « ${c.qlu} »` : '');
  const qte = _obChampQte(c);
  if(identifie){
    el.classList.add('identifie');
    if(c.reste === 0) el.classList.add('epuise');
    el.append(_obVignette(c, cands[0]), texte, qte, _obBoutonChanger(c, 'Changer…',
      'Pion mal reconnu ? En choisir un autre dans la palette pour cette ligne'));
  } else if(ambigu && cands.length){
    el.classList.add('ambigu');
    const choix = document.createElement('div');
    choix.className = 'obChoix';
    for(const k of cands){
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'obCand'; b.title = 'Choisir : ' + k.libelle;
      const mini = document.createElement('div'); mini.className = 'mini';
      const lib = Object.assign(document.createElement('span'), {textContent: k.libelle});
      b.append(mini, lib);
      const x = _obSlot(k.gpid, k.image);
      if(x) composerVignette(mini, lireSlot(x), 42);
      b.onclick = () => { c.pion = Object.assign({}, p, {choisi: Object.assign({}, k, {nom: k.libelle}), ambigu: false, candidats: null}); _obRendreCase(c); };
      choix.appendChild(b);
    }
    choix.appendChild(_obBoutonChanger(c, 'Autre…', 'Aucun de ces pions : en choisir un dans la palette'));
    el.append(_obDecoupe(c), texte, qte, choix);
  } else {
    el.classList.add('illisible');
    el.append(_obDecoupe(c), texte, qte, _obBoutonChanger(c, 'Palette…', 'Ouvrir la palette, recherche pré-remplie avec ce qui a été lu'));
  }
  if(c.gr) _obReplier(c.gr);
}
// Bouton qui ouvre la palette en mode choix pour la ligne : chaque ligne de
// l'OB en a un, pour corriger une erreur de lecture (le pion choisi
// remplace celui lu, le compteur reste).
function _obBoutonChanger(c, texte, titre){
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'obChanger';
  b.textContent = _obChoix === c ? 'Choix en cours…' : texte;
  b.title = titre;
  b.onclick = () => _obChoisirDansPalette(c);
  if(_obChoix === c && c.el) c.el.classList.add('enChoix');
  return b;
}
// Nombre de pions restant à poser, saisi ou corrigé à la main quand la
// lecture du PDF s'est trompée ou n'a rien donné (vide : quantité inconnue,
// la lecture douteuse est rappelée en grisé).
function _obChampQte(c){
  const lab = document.createElement('label');
  lab.className = 'obQte';
  const nb = document.createElement('input');
  nb.type = 'number'; nb.min = '0'; nb.max = '99'; nb.step = '1';
  nb.inputMode = 'numeric';
  nb.value = typeof c.reste === 'number' ? String(c.reste) : '';
  nb.placeholder = c.qlu ? c.qlu + ' ?' : '?';
  nb.title = 'Nombre de pions restant à poser' + (c.qlu ? ` (lu « ${c.qlu} »)` : '') + ' — à corriger si besoin';
  nb.setAttribute('aria-label', 'Nombre de pions');
  if(typeof c.reste !== 'number') lab.classList.add('douteux');
  nb.addEventListener('pointerdown', e => e.stopPropagation());
  nb.onchange = () => {
    const v = nb.value.trim() === '' ? NaN : Math.max(0, Math.min(99, Math.round(Number(nb.value))));
    if(Number.isNaN(v)){ c.reste = c.q = null; }
    else { c.reste = c.q = v; }
    _obRendreCase(c);
  };
  lab.append('×', nb);
  return lab;
}
// Pion VASL retenu pour une case, ou null (non lu, ambigu, illisible).
function _obRetenu(c){
  if(!c.verdict) return null;
  const p = c.pion, cands = _obCandidats(c);
  const ambigu = !!(p && (p.ambigu || (p.candidats && !p.ref && !p.choisi && cands.length > 1)));
  return cands.length === 1 && !ambigu ? cands[0] : null;
}

// En-tête d'un sous-groupe : nation, titre (modifiable), consigne, bouton
// pour le poser en boîte.
function _obRendreSg(x){
  if(!x.el) return;
  const nat = document.createElement('select');
  nat.setAttribute('aria-label', 'Nation de cette formation');
  _obOptionsNation(nat, x.nat);
  nat.onchange = () => { x.nationLue = null; _obChangerNation({cases: x.cases}, nat.value); };
  const titre = document.createElement('input');
  titre.type = 'text';
  titre.className = 'obSgTitre';
  titre.value = x.titre || '';
  titre.placeholder = x.titre === undefined && !(_ob && _ob.fini) ? 'lecture du titre…' : 'titre de la formation';
  titre.setAttribute('aria-label', 'Titre de la formation');
  titre.oninput = () => { x.titre = titre.value; };
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Boîte';
  b.title = 'Poser cette formation sur la carte, dans un panneau de notes VASL Tools à son nom';
  b.onclick = () => _obPoserBoites([x]);
  const ligne = document.createElement('div');
  ligne.className = 'obSgLigne';
  ligne.append(nat, titre, b);
  const consigne = Object.assign(document.createElement('div'), {className: 'obSgConsigne', textContent: x.consigne || ''});
  consigne.contentEditable = 'plaintext-only';
  consigne.title = 'Consigne de la formation (texte de la boîte) — modifiable';
  consigne.oninput = () => { x.consigne = consigne.textContent; };
  x.el.replaceChildren(ligne, consigne);
}

function _obResume(c){
  const p = c.pion || {};
  if(p.genre === 'leurre') return '? (leurre)';
  if(p.genre === 'fortification') return 'fortification (non traitée)';
  if(p.ambigu || (p.candidats && p.candidats.length > 1)) return 'ambigu, au choix :';
  return c.verdict.replace(/\s*\{.*\}\s*$/, '').replace(/ → .*$/, '');
}
function _obRecherche(c){
  const p = c.pion || {};
  if(p.choisi && p.choisi.libelle) return p.choisi.libelle;
  if(p.lu && Array.isArray(p.lu) && p.lu[0]) return String(p.lu[0]);
  if(p.lu && p.lu.typ && p.lu.typ.length) return p.lu.typ[0];
  const m = /(\d{1,2}-\d{1,2}(?:-\d)?)/.exec(c.verdict || '');
  return m ? m[1] : '';
}
// Palette ouverte, recherche pré-remplie.
function _obChercher(texte){
  const r = document.getElementById('palRech');
  if(r){ r.value = texte || ''; r.dispatchEvent(new Event('input')); }
  if(typeof montrerOnglet === 'function') montrerOnglet('palette');
  if(_telLike()) _obReduire();
}

// « Palette… » d'une ligne non reconnue : la palette s'ouvre en mode choix,
// le pion cliqué (ou touché) devient celui de la ligne, avec sa vignette et
// son compteur, comme un pion reconnu. Un bandeau en haut de la palette
// rappelle la ligne en attente et permet d'annuler.
let _obChoix = null;   // case de l'OB qui attend son pion
function _obChoisirDansPalette(c){
  const avant = _obChoix;
  _obChoix = c;
  if(avant && avant !== c) _obRendreCase(avant);
  _palChoix = x => _obPrendre(c, x);
  _obBandeau(c);
  _obRendreCase(c);
  _obChercher(_obRecherche(c));
}
function _obPrendre(c, x){
  const ob = _ob;
  _obFinChoix();
  if(!ob || !c.el) return;
  const slot = {n: x.n, g: x.g, cmd: x.cmd};
  c.pion = Object.assign({}, c.pion, {choisi: {gpid: x.g, libelle: x.n, nom: x.n, slot}, ambigu: false, candidats: null});
  _obRendreCase(c);
  ouvrirPanneauOb();
  if(_telLike()) vueMobile('carte');
  c.el.scrollIntoView({block: 'nearest'});
}
function _obFinChoix(){
  const c = _obChoix;
  _obChoix = null;
  _palChoix = null;
  const b = document.getElementById('palChoixOb');
  if(b) b.remove();
  if(c) _obRendreCase(c);
}
function _obBandeau(c){
  let b = document.getElementById('palChoixOb');
  if(!b){
    b = document.createElement('div');
    b.id = 'palChoixOb';
    b.className = 'palChoixOb';
    const r = document.getElementById('palRech');
    r.parentNode.insertBefore(b, r);
  }
  const t = Object.assign(document.createElement('span'), {textContent: 'OB du scénario : cliquer (ou toucher) le pion de la ligne « ' + _obResume(c) + ' »'});
  const a = Object.assign(document.createElement('button'), {type: 'button', textContent: 'Annuler'});
  a.onclick = () => { _obFinChoix(); if(_telLike()) ouvrirPanneauOb(); };
  b.replaceChildren(_obDecoupe(c), t, a);
}

// Vignette d'un pion reconnu : glisser, cliquer, toucher-toucher, comme la
// palette (remplirGrille) ; chaque pose fait baisser le compteur.
function _obVignette(c, k){
  const d = document.createElement('div');
  d.className = 'vig';
  const x0 = k.slot || _obSlot(k.gpid, k.image);
  if(!x0){
    d.textContent = '?';
    d.title = `gpid ${k.gpid} absent de la palette chargée`;
    return d;
  }
  const x = Object.assign({}, x0, {apresPose: () => {
    if(typeof c.reste === 'number' && c.reste > 0) c.reste--;
    _obRendreCase(c);
  }});
  d.title = `${k.libelle} (gpid ${k.gpid}) — glisser vers la carte, ou cliquer pour poser au centre ; au doigt, toucher puis toucher la carte`;
  d.setAttribute('aria-label', k.libelle);
  const mini = document.createElement('div');
  mini.className = 'mini';
  d.appendChild(mini);
  composerVignette(mini, lireSlot(x), 42);
  d.addEventListener('pointerdown', e => glisser(e, (mini.querySelector('img') || {}).src, 48 * SC * zoom, (cx, cy) => {
    const pt = clientVersCarte(cx, cy);
    if(pt) poserDepuisPalette(x, pt.x, pt.y);
    else chatLog('Lâché hors de la carte : rien posé');
  }, ev => {
    if(ev && ev.pointerType && ev.pointerType !== 'mouse'){ armerPose(x); _obReduire(); }
    else _poserAuCentre(x);
  }, {appuiLong: 300}));
  return d;
}

// ── Rubble Generation Check (SSR TotR4.3, js/ob-decombres.js) ────
// Après Ok des boards, avant la mise en place : la carte LOS donne les
// bâtiments visés par la SSR (cochés), une proposition que le joueur
// corrige : chaque bâtiment est une ligne de ses hexagones (« H6 H7 H8 »),
// modifiable ; un bâtiment oublié s'ajoute, un hexagone que la carte LOS
// ne voit pas en bâtiment est compté avec le matériau et les niveaux
// donnés. Après les DR, « Corriger la liste » ajoute ce qui manquait sans
// relancer ce qui est fait ; « Lancer les DR »
// lance chaque DR avec les dés de l'application (au chat, au log et en
// réseau : l'adversaire voit les mêmes jets), un Flare sur l'hexagone
// testé à chaque DR, enchaîne les chutes de décombres, puis propose les
// pions (Stone Rubble, Wood Rubble, Debris) ;
// « Poser les pions » les pose au fond de leur hexagone.
const _obLibPortee = r => {
  const ou = r.hexes.length ? `du bâtiment ${r.hexes.map(h => (h.board || '') + h.hex).join(', ')}`
    : `de tous les bâtiments${r.multi ? ' de plusieurs hexagones' : ''}${r.boards.length ? ` du board ${r.boards.join(', ')}` : ''}`;
  return `Rubble Generation Check (${(obDecombres.MODULES[r.module] || {}).regle || 'SSR ' + r.module}) ${ou}`;
};
const OB_DC_TYPES = {pierre: 'Stone Rubble', bois: 'Wood Rubble', debris: 'Debris'};
let _obDc = null;    // {w, suite}
function _obFermerDecombres(continuer){
  if(!_obDc) return;
  const suite = _obDc.suite;
  _obDc.w.remove();
  _obDc = null;
  if(continuer && suite) suite();
}
// Pions de décombres déjà sur la carte : cle d'hexagone → type.
function _obDecombresPoses(m){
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
const _obCentreHex = h => { const c = h.getHexCenter(), z = _losZoom(); return {x: c.x * z + BOARD_MARGIN, y: c.y * z + BOARD_MARGIN}; };

async function _obOuvrirDecombres(suite){
  const ob = _ob;
  if(!ob || !ob.prop || !ob.prop.rubble.length) return;
  if(_obDc){ _obDc.w.hidden = false; if(suite) _obDc.suite = suite; return; }
  const d = ob.decombres || (ob.decombres = {groupes: null, resultat: null, ajout: false});
  const w = document.createElement('div');
  w.className = 'fenetre fenOb fenObDc';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'Rubble Generation Check');
  w.innerHTML = `<div class="ft">Rubble Generation Check<span class="obBoutons"><button type="button" class="obFermer" data-dc="fermer" aria-label="Fermer" title="Fermer (le bouton « Décombres… » du panneau de l’OB la rouvre)">×</button></span></div>
    <div class="fc"><div class="obEtat"><span>Carte LOS…</span></div><div class="obCorps dcCorps"></div>
      <div class="fb"><button type="button" data-dc="corriger" hidden title="Bâtiment oublié ou mal reconnu : le saisir et le contrôler à son tour (les DR déjà faits restent)">Corriger la liste</button><button type="button" data-dc="retour" hidden title="Revenir au résultat sans rien lancer de plus">Voir le résultat</button><button type="button" class="prim" data-dc="lancer" hidden>Lancer les DR</button><button type="button" class="prim" data-dc="poser" hidden>Poser les pions</button><button type="button" data-dc="suite">Plus tard</button></div></div>`;
  document.body.appendChild(w);
  _obDc = {w, suite};
  w.addEventListener('pointerdown', e => e.stopPropagation());
  w.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Escape'){ e.preventDefault(); _obFermerDecombres(true); } });
  _deplacableParTitre(w);
  for(const b of w.querySelectorAll('.ft button')) b.addEventListener('pointerdown', e => e.stopPropagation());
  const q = s => w.querySelector(`[data-dc="${s}"]`);
  const el = (tag, props = {}, ...enf) => { const e = Object.assign(document.createElement(tag), props); e.append(...enf); return e; };
  const etat = t => { w.querySelector('.obEtat span').textContent = t; };
  const corps = w.querySelector('.dcCorps');
  q('fermer').onclick = q('suite').onclick = () => _obFermerDecombres(true);

  const {map: m, complet} = await carteLOS();
  if(_obDc === null || _obDc.w !== w) return;
  if(!m || !complet){
    etat('⚠️ Données LOS de la carte indisponibles : le contrôle est à faire à la main.');
    corps.append(...ob.prop.rubble.map(r => el('p', {textContent: `${r.ssr ? 'SSR ' + r.ssr + ' : ' : ''}${_obLibPortee(r.portee)}.`})),
      el('p', {className: 'fnote', textContent: 'Pions : Stone Rubble (bâtiment en pierre), Wood Rubble (en bois), Debris (routes et vergers adjacents).'}));
    return;
  }
  if(!d.groupes) d.groupes = ob.prop.rubble.map(r => ({r, liste: obDecombres.batiments(m, r.portee)}));
  const boardsJeu = (m.boards || []).filter(b => !b.horsCarte).map(b => b.name);
  const tousBat = () => d.groupes.flatMap(g => g.liste);
  const aLancer = () => tousBat().filter(b => b.coche && !b.fait && b.hexes.length);
  // Bâtiment refait d'après la saisie (hexagones, board, matériau et
  // niveaux des hexagones que la carte LOS ne voit pas en bâtiment).
  const resaisir = (g, b, texte, board, extra = {}) => {
    const n = obDecombres.batimentSaisi(m, texte, board, Object.assign(
      {bois: b.inconnus && b.inconnus.length ? b.boisSaisi : null, niveaux: b.inconnus && b.inconnus.length ? b.niveauxSaisis : null}, extra));
    n.coche = b.nouveau && !b.hexes.length ? n.hexes.length > 0 : b.coche && n.hexes.length > 0;
    n.corrige = true;
    g.liste[g.liste.indexOf(b)] = n;
    return n;
  };

  const rendre = (focus) => {
    corps.replaceChildren();
    const res = d.resultat, edition = !res || d.ajout, fige = !!d.enCours;
    // Un hexagone dans deux bâtiments cochés : signalé.
    const vus = new Map();
    for(const b of tousBat()) if(b.coche) for(const x of b.hexes) vus.set(x.cle, (vus.get(x.cle) || 0) + 1);
    let nbHex = 0, aFocus = null;
    for(const g of d.groupes){
      const {r, liste} = g, mod = r.portee.module;
      corps.append(el('h4', {textContent: `${r.ssr ? 'SSR ' + r.ssr + ' : ' : ''}${_obLibPortee(r.portee)}`}));
      if(!liste.length && !edition){ corps.append(el('div', {className: 'ocAlerte', textContent: 'Aucun bâtiment trouvé sur la carte pour cette SSR.'})); continue; }
      if(!liste.length) corps.append(el('div', {className: 'ocAlerte', textContent: 'Aucun bâtiment trouvé sur la carte pour cette SSR : les ajouter ci-dessous.'}));
      // Après les DR, seuls les bâtiments contrôlés restent (sauf en
      // correction) : le résultat suit sans défiler.
      const montres = edition ? liste : liste.filter(b => b.fait);
      if(!edition && montres.length < liste.length)
        corps.append(el('div', {className: 'ocDoux', textContent: `${liste.length - montres.length} bâtiment(s) non contrôlé(s).`}));
      for(const b of montres){
        const verrou = fige || b.fait;
        const c = el('input', {type: 'checkbox', checked: b.coche, disabled: verrou || !b.hexes.length, title: 'Contrôler ce bâtiment'});
        c.onchange = () => { b.coche = c.checked; rendre(); };
        const ligne = el('div', {className: 'coche ocLigne dcBat' + (b.multi || b.nouveau ? '' : ' dcSeul')}, c);
        if(verrou){
          ligne.append(el('span', {className: 'dcHexes', textContent: `${b.board ? b.board + ' : ' : ''}${b.texte}${b.fait ? ' ✓ contrôlé' : ''}`}));
        } else {
          const sb = el('select', {title: 'Board des hexagones écrits sans board'}, ...boardsJeu.map(n => el('option', {value: n, textContent: n, selected: String(n) === String(b.board)})));
          const ti = el('input', {type: 'text', className: 'dcSaisie', value: b.texte || '', placeholder: 'ex. H6 H7 H8',
            title: 'Tous les hexagones du bâtiment, séparés par des espaces (« 12aH6 » pour un autre board). Entrée pour valider.'});
          const appliquer = () => { if(ti.value.trim() === (b.texte || '') && sb.value === String(b.board)) return; resaisir(g, b, ti.value, sb.value); rendre(); };
          ti.onchange = appliquer;
          ti.onkeydown = e => { if(e.key === 'Enter'){ e.preventDefault(); appliquer(); } };
          sb.onchange = appliquer;
          const x = el('button', {type: 'button', className: 'dcSuppr', textContent: '×', title: 'Retirer ce bâtiment de la liste'});
          x.onclick = () => { liste.splice(liste.indexOf(b), 1); rendre(); };
          ligne.append(sb, ti, x);
          if(focus === b) aFocus = ti;
        }
        corps.append(ligne);
        if(b.hexes.length){
          const niv = Math.max(...b.hexes.map(x => x.niveaux));
          const mat = b.mixte ? 'pierre et bois' : b.bois ? 'bois' : 'pierre';
          const jets = b.mixte ? `pierre : ${obDecombres.texteSeuils(false, niv, mod)} · bois : ${obDecombres.texteSeuils(true, niv, mod)}`
            : obDecombres.texteSeuils(b.bois, niv, mod);
          corps.append(el('div', {className: 'dcInfo', title: b.hexes.map(x => `${x.nom} : ${x.terrain}`).join('\n'),
            textContent: `${b.hexes.length} hexagone(s), ${mat}, ${niv ? niv + ' niveau' + (niv > 1 ? 'x' : '') + ' au-dessus du sol' : 'de plain-pied'}${b.multi ? '' : ' (un seul hexagone)'} · ${jets}`}));
        }
        // Hexagones que la carte LOS ne voit pas en bâtiment : le joueur
        // dit ce qu'ils sont.
        if(b.inconnus && b.inconnus.length){
          const info = el('div', {className: 'dcInfo ocAlerte'}, el('span', {textContent: `${b.inconnus.join(', ')} : pas un bâtiment pour la carte LOS — compté en `}));
          if(verrou) info.append(`${b.boisSaisi ? 'bois' : 'pierre'}, ${b.niveauxSaisis} niveau(x) au-dessus du sol`);
          else {
            const sm = el('select', {}, el('option', {value: 'pierre', textContent: 'pierre', selected: !b.boisSaisi}), el('option', {value: 'bois', textContent: 'bois', selected: !!b.boisSaisi}));
            const sn = el('input', {type: 'number', min: 0, max: 5, value: b.niveauxSaisis, className: 'dcNiv'});
            const maj = () => { resaisir(g, b, b.texte, b.board, {bois: sm.value === 'bois', niveaux: Math.max(0, Math.min(5, +sn.value || 0))}); rendre(); };
            sm.onchange = sn.onchange = maj;
            info.append(sm, ', ', sn, ' niveau(x) au-dessus du sol');
          }
          corps.append(info);
        }
        if(!b.fait) for(const e of b.erreurs || []) corps.append(el('div', {className: 'dcInfo ocAlerte', textContent: `⚠️ ${e} (ignoré)`}));
        const doubles = b.coche ? b.hexes.filter(x => vus.get(x.cle) > 1).map(x => x.nom) : [];
        if(doubles.length) corps.append(el('div', {className: 'dcInfo ocAlerte', textContent: `⚠️ ${doubles.join(', ')} : aussi dans un autre bâtiment coché (un seul DR par hexagone).`}));
        if(b.coche && !b.fait) nbHex += b.hexes.length;
      }
      if(edition && !fige){
        const plus = el('button', {type: 'button', className: 'dcPlus', textContent: '+ Ajouter un bâtiment',
          title: 'Bâtiment oublié ou mal lu : saisir tous ses hexagones (ex. carte 12a, bâtiment H6 : H6 H7 H8)'});
        plus.onclick = () => {
          const board = (r.portee.hexes[0] || {}).board || r.portee.boards[0] || (liste[liste.length - 1] || {}).board || boardsJeu[0] || '';
          const n = {hexes: [], texte: '', board: boardsJeu.find(x => String(x).toLowerCase() === String(board).toLowerCase()) || boardsJeu[0] || '',
                     coche: false, erreurs: [], inconnus: [], nom: '', nouveau: true, multi: true};
          liste.push(n);
          rendre(n);
        };
        corps.append(plus);
      }
    }
    if(aFocus) aFocus.focus();
    q('retour').hidden = !(res && d.ajout) || fige;
    q('corriger').hidden = !res || d.ajout || fige;
    if(edition){
      corps.append(el('p', {className: 'fnote', textContent: 'Proposition tirée de la carte et de la fiche : la corriger avant de lancer. Chaque ligne est un bâtiment, avec tous ses hexagones (ex. board 12a, bâtiment H6 : « H6 H7 H8 »). Un DR par hexagone coché : Final DR ≥ 9 (+1 bois) → décombres ; un hexagone à étages fait aussitôt un DR de chute (dé coloré +1 par niveau : 5-6 Debris dans les routes et vergers adjacents, ≥ 7 décombres qui tombent du côté du dé blanc, 1 = nord). Les bâtiments d’un seul hexagone sont décochés quand la fiche ne vise que les bâtiments de plusieurs hexagones.'}));
      if(!fige) etat(`${nbHex} hexagone(s) à contrôler${res ? ' en plus' : ', avant toute mise en place'}.`);
      q('lancer').hidden = false;
      q('lancer').disabled = !nbHex || fige;
      q('poser').hidden = true;
      q('suite').textContent = 'Plus tard';
      return;
    }
    // Résultat : le récit, puis les pions proposés.
    q('lancer').hidden = true;
    corps.append(el('h4', {textContent: `Résultat (${res.drs} DR)`}),
      el('ol', {className: 'dcRecit'}, ...res.etapes.map(e => el('li', {className: e.niveau ? 'dcChute' : '', textContent: `${e.nom} : ${e.texte}`}))));
    const restent = res.poses.filter(p => !p.posee);
    if(!res.poses.length){
      corps.append(el('div', {className: 'ocDoux', textContent: 'Aucun hexagone en décombres : rien à poser.'}));
      etat('Contrôle fait. Un bâtiment oublié ? « Corriger la liste ».');
      q('poser').hidden = true;
      q('suite').textContent = 'Continuer';
      return;
    }
    corps.append(el('h4', {textContent: 'Pions à poser'}), ...res.poses.map(p => {
      const c = el('input', {type: 'checkbox', checked: p.coche !== false, disabled: !!p.posee});
      c.onchange = () => { p.coche = c.checked; };
      return el('label', {className: 'coche ocLigne'}, c, el('span', {textContent: `${p.nom} : ${OB_DC_TYPES[p.type]}${p.remplace ? ' (remplace le Debris)' : ''}${p.posee ? ' ✓ posé' : ''}`}));
    }));
    q('poser').hidden = !restent.length;
    q('poser').disabled = false;
    etat(!restent.length ? 'Pions posés. Ensuite : ce que la fiche fait après le contrôle (condition de victoire notée en secret, achats WFP…), puis la mise en place.'
      : 'Vérifier, puis « Poser les pions » (au fond de leur hexagone). Un bâtiment oublié ? « Corriger la liste ».');
    q('suite').textContent = restent.length ? 'Plus tard' : 'Continuer';
  };
  q('corriger').onclick = () => { d.ajout = true; rendre(); };
  q('retour').onclick = () => {
    // Ce qui n'a pas été lancé redevient tel qu'avant la correction.
    for(const g of d.groupes) g.liste = g.liste.filter(b => b.fait || !b.nouveau || b.hexes.length);
    d.ajout = false; rendre();
  };

  // Les dés sont tirés d'abord (le déroulé en dépend : chutes en chaîne),
  // puis montrés pas à pas : pour chaque DR, un Flare sur l'hexagone
  // testé, le jet au chat, la ligne du récit, et le temps du Flare.
  // Après une correction, seuls les bâtiments pas encore contrôlés sont
  // lancés ; le résultat s'ajoute au précédent.
  q('lancer').onclick = async () => {
    if(d.enCours || (d.resultat && !d.ajout)) return;
    const coches = aLancer();
    if(!coches.length) return;
    const deja = _obDecombresPoses(m);
    const avant = new Map((d.resultat ? d.resultat.poses : []).map(p => [p.cle, p]));
    const saisis = obDecombres.infosSaisies(tousBat());
    d.enCours = true;
    rendre();
    const etapes = [], poses = new Map();
    let drs = 0;
    for(const g of d.groupes){
      const r = obDecombres.derouler(m, g.liste, () => ({c: _d6(), b: _d6()}),
        {module: g.r.portee.module, saisis, dejaPose: k => (poses.get(k) || avant.get(k) || {}).type || deja.get(k) || null});
      etapes.push(...r.etapes); drs += r.drs;
      for(const p of r.poses) poses.set(p.cle, p);
    }
    for(const b of coches) b.fait = true;
    const corrige = coches.filter(b => b.corrige || b.nouveau);
    rapport(`Rubble Generation Check (${(obDecombres.MODULES[d.groupes[0].r.portee.module] || {}).regle || 'TotR4.3'})${d.resultat ? ', bâtiments ajoutés' : ''} : ${coches.reduce((t, b) => t + b.hexes.length, 0)} hexagone(s), bâtiments ${coches.map(b => b.nom).join(' ; ')}${corrige.length ? ` (saisis ou corrigés à la main : ${corrige.map(b => b.nom).join(' ; ')})` : ''}`);
    const pause = Math.round(1000 / FLARE_PAR_SECONDE) * FLARE_PULSATIONS + 100;
    let n = 0;
    for(const e of etapes){
      if(e.jet){
        n++;
        if(_obDc && _obDc.w === w) etat(`DR ${n}/${drs} : ${e.nom}${e.niveau ? ' (chute)' : ''}…`);
        if(e.h){ const c = _obCentreHex(e.h); lancerFlare(c.x, c.y); }
        publierDR(e.jet.cat, e.jet.c, e.jet.b);
      }
      rapport(`${'  '.repeat(e.niveau)}${e.nom} : ${e.texte}`);
      if(e.jet) await new Promise(f => setTimeout(f, pause));
    }
    for(const [k, p] of poses) avant.set(k, p);
    const prec = d.resultat || {etapes: [], drs: 0};
    d.resultat = {etapes: prec.etapes.concat(etapes), drs: prec.drs + drs, poses: [...avant.values()]};
    d.enCours = false;
    d.ajout = false;
    if(_obDc && _obDc.w === w) rendre();
  };

  q('poser').onclick = async () => {
    if(!d.resultat || !d.resultat.poses.some(p => !p.posee)) return;
    q('poser').disabled = true;
    try { await chargerBDD(); } catch(e){}
    if(_obDc === null || _obDc.w !== w) return;
    const slots = {};
    for(const [t, x] of Object.entries(obDecombres.PIONS)) slots[t] = _obSlot(x.gpid, x.image);
    const manque = Object.entries(slots).filter(([t, x]) => !x && d.resultat.poses.some(p => p.type === t && !p.posee && p.coche !== false)).map(([t]) => OB_DC_TYPES[t]);
    if(manque.length){ etat(`⚠️ ${manque.join(', ')} absent(s) de la palette chargée : rien posé.`); q('poser').disabled = false; return; }
    const faits = [];
    for(const p of d.resultat.poses){
      if(p.coche === false || p.posee) continue;
      const def = developperDefinition(slots[p.type].cmd);
      if(!def) continue;
      const c = _obCentreHex(p.h), pos = positionDepot(c.x, c.y);
      // Des décombres remplacent le Debris de l'hexagone.
      if(p.type !== 'debris')
        for(const x of pile(cle({x: pos.x, y: pos.y}))) if(/^Debris/i.test(lirePiece(x).nomBase || x.nom || '')) retirer(x, true);
      const pion = poserTraits(def.T, def.S, pos.x, pos.y, null, 1);
      executerTouche(pion, TOUCHE_MOUVEMENT);
      p.posee = true;
      faits.push(`${OB_DC_TYPES[p.type]} ${p.nom}`);
    }
    if(faits.length) rapport(`Rubble Generation Check : ${faits.join(', ')}`);
    rendre();
  };
  rendre();
}

// ── 4. Les boîtes : un panneau de notes VASL Tools par formation ──
// Le panneau (« Note Panel » de l'extension VASL Tools, tel que VASL
// l'écrit) porte le titre de la formation, aux couleurs de sa nation, et
// sa consigne ; chaque pion retenu y est posé, une pile par ligne de l'OB,
// autant d'exemplaires qu'il en reste à poser. Les boîtes se rangent à
// droite des boards, en colonne, après ce qui s'y trouve déjà.
const OB_BOITE = {case: 64, marge: 8, entete: 24, ligne: 17, colonnes: 9, largeurMin: 400};
const OB_NOTE_BOUTON = 'button;57401,0,VaslTables.NoteClick;-100;-100;200;200;Edit Note Panel (double-click);false;true;1;4;-100;-100;100;-100;100;100;-100;100';
// Texte d'un champ : ni « ; » (séparateur de l'état), ni « \ », ni saut de ligne.
const _obSeq = t => String(t == null ? '' : t).replace(/[\\\t\r\n]+/g, ' ').replace(/;/g, ',');

function _obPoserBoites(liste){
  if(typeof _source === 'undefined' || !_source){ chatLog('⚠️ Ouvrir d\'abord une partie : les boîtes doivent rejoindre une carte VASL.'); return; }
  const a = typeof _empriseBoards !== 'undefined' && _empriseBoards ? _empriseBoards : {x: 0, y: 0, w: _mapW, h: 0};
  let droite = a.x + a.w;
  // après les boîtes et pièces déjà à droite des boards
  for(const q of vivants()) if(q.x * SC > a.x + a.w) droite = Math.max(droite, q.x * SC + (q.larg || q.sz || 0) / 2);
  const x0 = Math.round(droite / SC) + 60;
  let y = Math.round(a.y / SC), poses = 0, boites = 0;
  const oubliees = [];
  for(const s of liste){
    const lignes = [];
    for(const c of s.cases){
      const k = _obRetenu(c);
      const n = typeof c.reste === 'number' ? c.reste : 1;
      if(!k){ oubliees.push(c); continue; }
      const x = k.slot || _obSlot(k.gpid, k.image);
      if(x && n > 0) lignes.push({c, x, n});
    }
    if(!lignes.length) continue;
    // Une pile de VASL décale chaque pion de 2 px à droite et 4 px vers
    // le haut : sa case s'élargit et sa rangée s'élève d'autant.
    const B = OB_BOITE, largeurMax = B.colonnes * B.case;
    const rangs = [];
    for(const l of lignes){
      l.w = B.case + (l.n - 1) * 2; l.h = B.case + (l.n - 1) * 4;
      let r = rangs[rangs.length - 1];
      if(!r || r.w + l.w > largeurMax){ r = {w: 0, h: 0, l: []}; rangs.push(r); }
      l.dx = r.w; r.w += l.w; r.h = Math.max(r.h, l.h); r.l.push(l);
    }
    const W = Math.max(B.largeurMin, 2 * B.marge + Math.max(...rangs.map(r => r.w)));
    const vt = VT_NATIONS[s.vt] ? s.vt : '';
    const [nomNat, couleur] = vt ? VT_NATIONS[vt] : [s.nationLue || '', '#f8c437'];
    const titre = [s.nationLue || nomNat, s.titre].filter(Boolean).join(' - ') || 'OB du scenario';
    const consigne = (s.consigne || '').trim();
    const nbl = consigne ? Math.ceil(consigne.length * 7.2 / (W - 12)) : 0;
    const hTexte = nbl ? 12 + nbl * B.ligne : 4;
    const H = B.entete + hTexte + rangs.reduce((t, r) => t + r.h, 0) + B.marge;
    const cx = x0 + Math.round(W / 2), cy = y + Math.round(H / 2);
    const etat = [titre, consigne, couleur, vt, Date.now() + '-' + boites, W, H, '', '', 14].map(_obSeq).join(';');
    poserTraits([OB_NOTE_BOUTON, 'notePanel;', 'piece;;;;Note Panel'],
      ['', etat, 'null;0;0;VASLTablesPiece;2;VASLTablesRole;NotePanelGeneral;ScaleWithBoardZoom;true'], cx, cy, null, 0);
    boites++;
    let haut = y + B.entete + hTexte;
    for(const r of rangs){ for(const l of r.l) l.py = haut + r.h - B.case / 2; haut += r.h; }
    lignes.forEach(l => {
      const px = x0 + B.marge + B.case / 2 + l.dx, py = l.py;
      const def = developperDefinition(l.x.cmd);
      if(!def) return;
      for(let j = 0; j < l.n; j++){
        const p = poserTraits(def.T, def.S, px, py, null, 0);
        executerTouche(p, TOUCHE_MOUVEMENT);
        poses++;
        if(typeof l.c.reste === 'number' && l.c.reste > 0) l.c.reste--;
      }
      _obRendreCase(l.c);
    });
    rapport(`${titre} : ${lignes.reduce((t, l) => t + l.n, 0)} pion(s) posé(s) dans leur boîte`);
    y += H + 30;
  }
  if(!boites) chatLog('OB du scénario : aucun pion reconnu à poser');
  else if(oubliees.length) chatLog(`OB du scénario : ${oubliees.length} ligne(s) non reconnue(s) restent à choisir dans le panneau (« Palette… »)`);
}
