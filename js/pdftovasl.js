// ═══════════════════════════════════════════════════════════════
// PDFTOVASL — le PDF de la fiche d'un scénario devient une partie VASL
// pdftovasl.html : le code de VASLweb, plus ce parcours guidé.
// 1. Le joueur choisit le PDF (bouton, ou « Ouvrir avec pdftovasl » une
//    fois l'application installée).
// 2. Nouvelle partie (modèle VASL), puis la lecture du PDF de VASLweb
//    (js/ob-panneau.js) : orientation, pages, carte de la fiche (boards,
//    SSR, overlays) à valider, Ok.
// 3. L'OB lu : le joueur corrige ce qui doit l'être, puis « Créer le
//    .vsav » : ce qui reste de l'OB va en piles hors carte (l'Axe à droite
//    des boards, les Alliés à gauche) et le .vsav s'enregistre au nom du
//    scénario (« ASL 300 Nor Will Deep Hell Receive Them.vsav »).
// 4. Le joueur ouvre le fichier : VASSAL démarre avec VASL.
// Pas de Rubble Generation Check ici : il se fait dans VASL, avec
// l'extension « Rubble Generation » (extension-vasl/).
// Une page web ne peut pas lancer VASSAL elle-même : le fichier
// enregistré s'ouvre d'un clic (barre des téléchargements, ou double-clic
// quand .vsav est associé à VASSAL).
// ═══════════════════════════════════════════════════════════════

// Pas de bouton « Rubble Generation » dans pdftovasl.
for(const liste of [DISPOSITIONS.pc.barre, RAIL_TACTILE]){
  const i = liste.indexOf('decombres');
  if(i >= 0) liste.splice(i, 1);
}
// Pas de SASL non plus : ni le bouton, ni le séparateur qui le précède à
// côté des dés, ni sa place dans la colonne tactile.
{
  const d = DISPOSITIONS.pc.barreDes, i = d.indexOf('sasl');
  if(i >= 0) d.splice(i - 1, 2);
  ACTIONS.sasl.visible = () => false;
}
// Personne ne joue ici : pas de boîte d'identification à la nouvelle
// partie, seulement la connexion silencieuse aux identifiants mémorisés.
identifierJoueur = function(){
  const m = identifiantsMemorises();
  if(!m || verifierIdentifiants(m.nom, m.mdp).erreur) return false;
  return !connecterIdentifiants(m.nom, m.mdp).erreur;
};
// Le PDF, plutôt qu'un .vsav, dans « Ouvrir » et au premier plan.
ACTIONS.pdftovasl = {lib: 'Choisir le PDF d’un scénario', court: 'PDF', ico: '📄', faire: () => pdftovaslChoisir()};
for(const liste of [DISPOSITIONS.pc.barre, RAIL_TACTILE]) liste.unshift('pdftovasl');

// L'extension VASL, servie avec l'application (extension-vasl/README.md).
const PDFTOVASL_EXTENSION = 'extension-vasl/dist/VASLweb-RubbleGeneration.vmdx';

function _ptvFenetre(titre, corps, brancher){
  const ancien = document.getElementById('fenPdftovasl');
  if(ancien) ancien.remove();
  const w = document.createElement('div');
  w.id = 'fenPdftovasl';
  w.className = 'fenetre fenPdftovasl';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', titre);
  w.innerHTML = `<div class="ft">${_esc(titre)}</div><div class="fc">${corps}</div>`;
  w.addEventListener('pointerdown', e => e.stopPropagation());
  w.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Escape') w.remove(); });
  document.body.appendChild(w);
  if(brancher) brancher(w);
  return w;
}

// Accueil : ce que fait l'application, et le choix du PDF.
function pdftovaslAccueil(){
  _ptvFenetre('pdftovasl : un scénario ASL en partie VASL', `
    <p>Le PDF de la fiche d’un scénario devient une partie VASL (<b>.vsav</b>).</p>
    <ol class="ptvEtapes">
      <li>Choisir le PDF de la fiche.</li>
      <li>Valider l’orientation, puis la carte de la fiche (boards, SSR, overlays), et Ok.</li>
      <li>Vérifier l’OB lu, puis <b>« Créer le .vsav »</b> : les pions vont en piles hors carte
        (l’Axe à droite des boards, les Alliés à gauche), le fichier prend le numéro et le nom du scénario.</li>
      <li>Ouvrir le fichier : VASSAL démarre avec VASL.</li>
    </ol>
    <div class="fb"><button type="button" class="prim" data-ptv="pdf">Choisir le PDF…</button><button type="button" data-ptv="fermer">Fermer</button></div>
    <p class="fnote">Un Rubble Generation Check demandé par la fiche se fait ensuite dans VASL, avec
      l’<a href="${PDFTOVASL_EXTENSION}" download>extension « Rubble Generation »</a>.
      Le PDF reste sur cet appareil : seuls les outils de lecture (pdf.js, OCR) sont téléchargés, la première fois.</p>`, w => {
    w.querySelector('[data-ptv="pdf"]').onclick = () => pdftovaslChoisir();
    w.querySelector('[data-ptv="fermer"]').onclick = () => w.remove();
    w.querySelector('[data-ptv="pdf"]').focus();
  });
}

// Le choix du fichier, dans le geste du clic.
function pdftovaslChoisir(){
  const i = document.createElement('input');
  i.type = 'file';
  i.accept = typeof ACCEPT_ANDROID === 'string' ? 'application/pdf' : 'application/pdf,.pdf';
  i.onchange = () => { const f = i.files && i.files[0]; if(f) pdftovaslDemarrer(f); };
  i.click();
}

// Nouvelle partie, puis la lecture du PDF dans le dialogue des boards.
async function pdftovaslDemarrer(fichier){
  if(!/\.pdf$/i.test(fichier.name || '') && fichier.type !== 'application/pdf'){
    chatLog(`⚠️ ${fichier.name} : pas un PDF`);
    return;
  }
  const w = document.getElementById('fenPdftovasl');
  if(w) w.remove();
  if(typeof obAbandonner === 'function') obAbandonner();
  if(typeof _bp !== 'undefined' && _bp) fermerChoixBoards();
  await nouvellePartie();
  if(typeof _bp === 'undefined' || !_bp){ chatLog('Nouvelle partie non ouverte : choisir le PDF à nouveau (📄).'); return; }
  _bpEtat('Chargement de la lecture des PDF…');
  try {
    await chargerModulesOb();
    await obDepuisPdf(fichier);
  } catch(e){
    _bpEtat('⚠️ ' + (e && e.message ? e.message : e));
  }
}

// Fin (appelé par js/ob-panneau.js quand le .vsav est enregistré).
function pdftovaslFini(nom, {poses = 0, nonLues = 0, rubble = []} = {}){
  if(typeof obAbandonner === 'function') obAbandonner();
  _ptvFenetre('Partie prête', `
    <p><b>${_esc(nom)}</b> est enregistré${poses ? ` (OB : ${poses} pion(s) en piles hors carte, l’Axe à droite des boards, les Alliés à gauche)` : ''}.</p>
    ${nonLues ? `<p class="ocAlerte">${nonLues} ligne(s) de l’OB non reconnue(s) n’y sont pas : les prendre dans la palette de VASL.</p>` : ''}
    <p><b>Ouvrir le fichier</b> (barre des téléchargements, ou double-clic dans le dossier) : VASSAL démarre avec VASL.
      Si VASSAL ne s’ouvre pas, dans VASSAL : <i>File › Open Game…</i>, puis ce fichier.</p>
    ${rubble.length ? `<p class="ocAlerte">🏚 ${rubble.map(_esc).join(' ; ')} : à faire dans VASL avant la mise en place, avec
      l’<a href="${PDFTOVASL_EXTENSION}" download>extension « Rubble Generation »</a>.</p>` : ''}
    <div class="fb"><button type="button" class="prim" data-ptv="pdf">Autre PDF…</button><button type="button" data-ptv="vsav">Enregistrer à nouveau</button><button type="button" data-ptv="fermer">Fermer</button></div>`, w => {
    w.querySelector('[data-ptv="pdf"]').onclick = () => pdftovaslChoisir();
    w.querySelector('[data-ptv="vsav"]').onclick = () => { w.remove(); ecrireVsav(); };
    w.querySelector('[data-ptv="fermer"]').onclick = () => w.remove();
  });
}

window.addEventListener('load', () => {
  // Installée : « Ouvrir avec pdftovasl » sur un PDF.
  let lance = false;
  if('launchQueue' in window)
    window.launchQueue.setConsumer(async p => {
      if(!p.files || !p.files.length) return;
      lance = true;
      pdftovaslDemarrer(await p.files[0].getFile());
    });
  // Un PDF déposé sur la page.
  document.addEventListener('drop', e => {
    const f = e.dataTransfer && [...e.dataTransfer.files].find(x => /\.pdf$/i.test(x.name));
    if(!f) return;
    e.preventDefault(); e.stopImmediatePropagation();
    pdftovaslDemarrer(f);
  }, true);
  setTimeout(() => { if(!lance && !_source) pdftovaslAccueil(); }, 0);
});
