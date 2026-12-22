// ═══════════════════════════════════════════════════════════════
// SASL — BOUTON ET PANNEAU DE GÉNÉRATION D'UNE MISSION (v1)
// FRIENDLY allemand, ENEMY Allied Minor polonais, 9/39 ou 10/39.
// Le bouton porte le pion Suspect noir de base de VASL (PieceSlot
// « Suspect », gpid 362, MS/SuspB.svg, panneau SASL > Basic du buildFile).
// Le panneau lance la génération (sasl/js/sasl-moteur.js) : chaque jet passe
// par les dés de VASLweb (lancerDR / lancerdr, catégories de SASLDice),
// chaque décision est écrite au chat (« * SASL … ») et donc au .vlog.
// Génération locale seulement : pas pendant une partie à distance.
// Étape de livraison 1 : A7 + paramètres de la mission → résumé et journal
// (export texte / CSV, rejeu d'un journal exporté, dés imposés pour les
// essais). Cartes, VPO, S? et OB : étapes suivantes.
// ═══════════════════════════════════════════════════════════════
const ICONE_SASL = {gpid: '362', ico: 'S?'};
let _sasl = {derniere: null, rejeu: null};

// SASL est un ajout de VASLweb (enregistrerAjout, js/interface.js) : son
// bouton à côté des dés et dans la colonne tactile, et son extension VASL.
// SASL Campaign Roster (v4.1, Gordon Molek) : la fenêtre « SASL Campaign
// Roster » (pistes AC# et RE#, Attitude, nationalités) et l'onglet « SASL
// Charts » des tables QRDC. L'ancienne extension SASLDice n'est pas lue :
// VASL 6.7.2 beta 2 et suivants ont ses boutons
// (VASL.build.module.SASLDice), et l'aide du Roster demande de la retirer.
enregistrerAjout({
  nom: 'SASL',
  actions: {
    sasl: {lib: 'SASL — Solitaire ASL : générer une mission…', court: 'SASL', ico: 'S?', pion: ICONE_SASL,
           faire: () => basculerSasl(), allume: () => !!document.getElementById('fenSasl')}
  },
  barreDes: ['sasl'],
  rail: ['sasl'],
  extensions: ['SASL Campaign Roster.vmdx']
});

// Boutons de dés SASL de VASL (VASL.build.module.SASLDice, VASL 6.7.2
// beta 2 et suivants ; ils remplacent l'ancienne extension SASLDice, dont
// les catégories étaient EP, AC, E RE, F RE). Catégorie = dernier argument
// de CreateChatterDiceButton ; vert pour le FRIENDLY, gris pour l'ENEMY.
const SASL_DES = [
  {lib: 'CMD', titre: 'FRIENDLY CMD DR', type: 'DR', cat: 'CMD', camp: 'f'},
  {lib: 'RE', titre: 'FRIENDLY RE DR', type: 'DR', cat: 'RE', camp: 'f'},
  {lib: 'DR', titre: 'ENEMY DR', type: 'DR', cat: 'ENEMY Other', camp: 'e'},
  {lib: 'IFT', titre: 'ENEMY IFT attack DR', type: 'DR', cat: 'ENEMY IFT', camp: 'e'},
  {lib: 'TH', titre: 'ENEMY To Hit DR', type: 'DR', cat: 'ENEMY TH', camp: 'e'},
  {lib: 'TK', titre: 'ENEMY To Kill DR', type: 'DR', cat: 'ENEMY TK', camp: 'e'},
  {lib: 'MC', titre: 'ENEMY Morale Check DR', type: 'DR', cat: 'ENEMY MC', camp: 'e'},
  {lib: 'TC', titre: 'ENEMY Task Check DR', type: 'DR', cat: 'ENEMY TC', camp: 'e'},
  {lib: 'Rally', titre: 'ENEMY Rally DR', type: 'DR', cat: 'ENEMY Rally', camp: 'e'},
  {lib: 'CC', titre: 'ENEMY Close Combat DR', type: 'DR', cat: 'ENEMY CC', camp: 'e'},
  {lib: 'dr', titre: 'ENEMY dr', type: 'dr', cat: 'ENEMY Other', camp: 'e'},
  {lib: 'SA', titre: 'ENEMY Sniper Activation dr', type: 'dr', cat: 'ENEMY SA', camp: 'e'},
  {lib: 'RS', titre: 'ENEMY Random Selection dr', type: 'dr', cat: 'ENEMY RS', camp: 'e'},
  {lib: 'AC', titre: 'ENEMY AC dr', type: 'dr', cat: 'ENEMY AC', camp: 'e'},
  {lib: 'ACT', titre: 'ENEMY Action DR', type: 'DR', cat: 'ENEMY Action', camp: 'e'},
  {lib: 'RE', titre: 'ENEMY RE DR', type: 'DR', cat: 'ENEMY RE', camp: 'e'}
];

function basculerSasl(){
  const w = document.getElementById('fenSasl');
  if(w){ w.remove(); rafraichirActions(['sasl']); return; }
  ouvrirSasl();
}

// Table d'achat (S15.1) : par type de squad, un nombre sans option et un
// nombre avec options. Les squads peu courants en 1939 sont masqués ; le HS
// commun à deux types est sur la ligne du type proposé.
const _SASL_OPTIONS = [['ae', 'AE', 'Assault Engineers (H1.22)'], ['sapper', 'Sap', 'Sappers (H1.23)'], ['commando', 'Cdo', 'Commandos (H1.24)']];
function _saslAchatTable(){
  const D = DYO_INFANTERIE.German.squads, G = DYO_INFANTERIE.regles, masques = SASL_OB.achatHorsCampagne.masques;
  const nb = (x, quoi, max, plus) => `<input type="number" min="0" max="${max}" value="0" data-unite="${x}"${plus || ''} aria-label="Nombre de ${quoi}">`;
  const porteHS = x => D.find(y => y.hs === x.hs && !masques.includes(y.squad)) || D.find(y => y.hs === x.hs);
  return '<table class="saslTable saslAchat"><thead><tr><th>Classe</th><th>Squad</th><th>BPV</th><th>Nb</th><th>Nb avec options</th>'
    + '<th>HS</th><th>BPV</th><th>Nb (≤ 1)</th></tr></thead><tbody>'
    + D.map(x => `<tr${masques.includes(x.squad) ? ' class="saslMasque" hidden' : ''}><td>${x.classe}</td><td>${x.squad}</td><td>${x.bpv}</td>`
      + `<td>${nb(x.squad, x.squad, G.maxParType)}</td>`
      + `<td class="saslOptions">${nb(x.squad, x.squad + ' avec options', G.maxParType, ' data-options="1"')} `
      + _SASL_OPTIONS.filter(([k]) => !G.options[k].elite || x.classe === 'E')
        .map(([k, c, nom]) => `<label title="${nom}, BPV × ${G.options[k].x}"><input type="checkbox" data-option="${k}">${c}</label>`).join(' ') + '</td>'
      + `<td>${x.hs}</td><td>${x.bpvHS}</td>`
      + (porteHS(x) === x ? `<td>${nb(x.hs, 'HS ' + x.hs, G.maxHSParType)}</td>` : `<td class="saslVide">(ligne ${porteHS(x).squad})</td>`)
      + '</tr>').join('') + '</tbody></table>';
}

function ouvrirSasl(){
  const w = document.createElement('div');
  w.id = 'fenSasl';
  w.className = 'fenQRDC fenSasl';
  w.setAttribute('role', 'dialog');
  w.setAttribute('aria-label', 'SASL');
  const dates = saslMoteur.DATES_V1.map(d => `<option>${d}</option>`).join('');
  const missions = Object.keys(SASL_MISSIONS).map(m =>
    `<option value="${m}">${m} — ${_esc(SASL_TABLES.MISSIONS[m])}</option>`).join('');
  w.innerHTML = `<div class="qTitre"><span>SASL — génération d'une mission (v1)</span>`
    + `<button type="button" class="qFermer" title="Fermer" aria-label="Fermer">✕</button></div>`
    + `<div class="qCorps">
      <fieldset class="saslParams"><legend>Paramètres</legend>
        <div>FRIENDLY : <b>German</b> · ENEMY : <b>Allied Minor / Poland</b></div>
        <label>Date <select class="saslDate">${dates}</select></label>
        <span class="saslPosture">
          <label><input type="radio" name="saslPosture" value="offense" checked> FRIENDLY on Offense</label>
          <label><input type="radio" name="saslPosture" value="defense"> on Defense</label>
          <label><input type="radio" name="saslPosture" value="hasard"> Au hasard</label>
        </span>
        <details class="saslOBChoix" open><summary>OB FRIENDLY</summary>
          <span class="saslOBMode">
            <label><input type="radio" name="saslOB" value="achat" checked> Achat de ${SASL_OB.achatHorsCampagne.bpv} BPV (S15.1)</label>
            <label><input type="radio" name="saslOB" value="compagnie"> Compagnie (S18.5)</label>
          </span>
          <div class="saslAchatChoix">
            ${_saslAchatTable()}
            <label><input type="checkbox" class="saslTous"> Tous les squads (aussi ${SASL_OB.achatHorsCampagne.masques.map(_esc).join(' et ')})</label>
            <label><input type="checkbox" class="saslMol"> MOL pour tous les MMC (+${DYO_INFANTERIE.regles.options.mol} BPV chacun, H1.26)</label>
            <label><input type="checkbox" class="saslEchange" checked> Leader Exchange (H1.82), facultatif</label>
          </div>
          <div class="saslAchatTotal" role="status"></div>
          <div class="saslAide">BPV : A./G. National Capabilities Chart. « Nb avec options » : les squads qui sont Assault Engineers (×2, élite),
            Sappers (×1.5) ou Commandos (×1.5, élite), H1.22-.24. Assault Engineers : FT et DC en plus (H1.83).
            Les SW (H1.83) et le nombre de leaders (H1.8) se calculent à la génération.</div>
        </details>
        ${_saslChoixA8Html()}
        <details class="saslTest"><summary>Mode test</summary>
          <label>Mission imposée <select class="saslMission"><option value="">— (A7)</option>${missions}</select></label>
          <label>Dés imposés <input type="text" class="saslDes" placeholder="ex. 2+3 2+2 1+1 5 3 1 6" spellcheck="false"></label>
          <div class="saslAide">DR : « a+b », dr : « d », Letter Chit : sa lettre (« Q », « GG »), dans l'ordre des jets ; ensuite, dés au hasard.
            Les dés imposés sont écrits au chat comme tels, jamais comme un jet du DiceBot.</div>
        </details>
      </fieldset>
      <div class="saslDesSasl" role="toolbar" aria-label="Dés SASL"></div>
      <div class="saslBoutons">
        <button type="button" class="saslGenerer">Générer la mission</button>
        <button type="button" class="saslVoirJournal">Journal des jets</button>
        <button type="button" class="saslExpTxt">Exporter (texte)</button>
        <button type="button" class="saslExpCsv">Exporter (CSV)</button>
        <button type="button" class="saslBoards" title="Ouvre le dialogue des boards (BoardSwapper) avec les boards tirés">Poser les boards…</button>
        <button type="button" class="saslOB" title="Pose les pions de l'OB FRIENDLY en piles hors carte, le long du FBE">Poser l'OB</button>
        <button type="button" class="saslS" title="Pose les S? (pion Suspect de VASL) dans leurs Locations, sur les boards posés">Poser les S?</button>
        <button type="button" class="saslTerrain" title="Pose les pions de terrain (décombres, ponts, One Lane, Current, Wind Dir) sur les boards posés">Poser les pions de terrain</button>
        <button type="button" class="saslRejouer">Rejouer avec ces dés…</button>
        <button type="button" class="saslRecommencer">Recommencer</button>
        <input type="file" class="saslFichier" accept=".txt,.csv,text/plain,text/csv" hidden>
      </div>
      <div class="saslEtat" role="status"></div>
      <div class="saslResume"></div>
      <div class="saslReserve" hidden></div>
      <div class="saslRoster" hidden></div>
      <div class="saslJournal" hidden></div>
    </div>`;
  document.body.appendChild(w);
  const q = s => w.querySelector(s);
  q('.qFermer').addEventListener('click', basculerSasl);
  _saslDeplacable(w);
  q('.saslGenerer').addEventListener('click', () => _saslGenerer(w));
  q('.saslVoirJournal').addEventListener('click', () => { q('.saslJournal').hidden = !q('.saslJournal').hidden; });
  q('.saslExpTxt').addEventListener('click', () => _saslExporter('txt'));
  q('.saslExpCsv').addEventListener('click', () => _saslExporter('csv'));
  q('.saslRejouer').addEventListener('click', () => q('.saslFichier').click());
  q('.saslBoards').addEventListener('click', () => _saslPoserBoards(w));
  q('.saslOB').addEventListener('click', () => _saslPoserOB(w));
  q('.saslS').addEventListener('click', () => _saslPoserS(w));
  q('.saslTerrain').addEventListener('click', () => _saslPoserTerrain(w));
  q('.saslFichier').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if(f) _saslRejouer(w, await f.text(), f.name);
  });
  q('.saslRecommencer').addEventListener('click', () => {
    _sasl.derniere = null;
    _saslAfficher(w);
    _saslEtat(w, 'Journal et résumé effacés.');
  });
  const barre = q('.saslDesSasl');
  SASL_DES.forEach((d, i) => {
    if(i === 2){ const t = document.createElement('span'); t.className = 'sep'; barre.appendChild(t); }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'saslDe ' + d.camp;
    b.textContent = d.lib;
    b.title = d.titre;
    b.addEventListener('click', () => d.type === 'DR' ? lancerDR(d.cat) : lancerdr(d.cat));
    barre.appendChild(b);
  });
  q('.saslTous').addEventListener('change', e => {
    for(const l of w.querySelectorAll('.saslMasque')) l.hidden = !e.target.checked;
    _saslAchatTotal(w);
  });
  for(const el of w.querySelectorAll('.saslAchatChoix input:not(.saslTous), input[name=saslOB]')) el.addEventListener('input', () => _saslAchatTotal(w));
  _saslAchatTotal(w);
  _saslAfficher(w);
  rafraichirActions(['sasl']);
}

// Fenêtre déplacée par sa barre de titre (Pointer Events + setPointerCapture).
function _saslDeplacable(w){
  const t = w.querySelector('.qTitre');
  t.addEventListener('pointerdown', e => {
    if(e.button > 0 || e.target.closest('button')) return;
    e.preventDefault();
    const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top, id = e.pointerId;
    try { t.setPointerCapture(id); } catch(err){}
    const bouge = ev => {
      if(ev.pointerId !== id) return;
      w.style.left = Math.max(0, Math.min(innerWidth - 60, ev.clientX - dx)) + 'px';
      w.style.top = Math.max(0, Math.min(innerHeight - 30, ev.clientY - dy)) + 'px';
    };
    const fin = ev => {
      if(ev.pointerId !== id) return;
      t.removeEventListener('pointermove', bouge); t.removeEventListener('pointerup', fin); t.removeEventListener('pointercancel', fin);
    };
    t.addEventListener('pointermove', bouge); t.addEventListener('pointerup', fin); t.addEventListener('pointercancel', fin);
  });
}

const _saslEtat = (w, s) => { w.querySelector('.saslEtat').textContent = s; };

// Les dés de VASLweb : un jet du DiceBot, au chat et au log.
const _saslDesVASL = {
  DR: cat => { const r = lancerDR(cat); return [r.c, r.b]; },
  dr: cat => [lancerdr(cat).d],
  // Letter Chit (pion VASL 359 : niveaux A à GG) tiré au hasard parmi les
  // lettres non encore tirées sur le board (S4.1e, sans remise).
  chit: (cat, restantes) => restantes[Math.floor(Math.random() * restantes.length)]
};

// Une ligne du journal au chat : « * SASL #n Étape (règle, table) : … ».
function _saslRapport(e){
  const de = e.de === 'DR' || e.de === 'dr' ? ` ${e.de} ${e.final}` + (e.drm ? ` (drm ${e.drm > 0 ? '+' : ''}${e.drm})` : '') + ' →' : ' :';
  rapport(`SASL #${e.n} ${e.etape} (${e.regle}${e.table && e.table !== '—' ? ', ' + e.table : ''})${de} ${e.resultat}`
    + (e.effet ? ` ; ${e.effet}` : ''));
}

// L'OB choisi dans le panneau : achat S15.1 (les nombres saisis) ou
// compagnie S18.5.
function _saslOBParams(w){
  const mode = w.querySelector('input[name=saslOB]:checked').value;
  if(mode !== 'achat') return {mode};
  // Une ligne masquée ne compte pas.
  const achat = [...w.querySelectorAll('.saslAchat input[data-unite]')].filter(i => !i.closest('tr').hidden).map(i => {
    const x = {unite: i.dataset.unite, n: Math.max(0, Math.floor(+i.value || 0))};
    if(i.dataset.options) for(const o of i.closest('td').querySelectorAll('[data-option]:checked')) x[o.dataset.option] = true;
    return x;
  }).filter(x => x.n > 0);
  const ob = {mode, achat};
  if(w.querySelector('.saslMol').checked) ob.mol = true;
  if(!w.querySelector('.saslEchange').checked) ob.echange = false;
  return ob;
}
function _saslAchatTotal(w){
  const ob = _saslOBParams(w), t = w.querySelector('.saslAchatTotal');
  w.querySelector('.saslAchatChoix').hidden = ob.mode !== 'achat';
  if(ob.mode !== 'achat'){ t.textContent = 'Compagnie de S18.5 à la date de la mission.'; t.className = 'saslAchatTotal'; return; }
  const c = saslMoteur.coutAchat('German', ob.achat, !!ob.mol), max = SASL_OB.achatHorsCampagne.bpv;
  const eq = saslMoteur.equivalentSquads(c.lignes);
  const err = c.erreurs.concat(c.total > max ? [`plus de ${max} BPV`] : []);
  t.textContent = `${c.total} / ${max} BPV · ${eq} Équivalent squads` + (err.length ? ' — ' + err.join(' ; ') : '');
  t.className = 'saslAchatTotal' + (err.length ? ' erreur' : '');
}

function _saslParams(w){
  const q = s => w.querySelector(s);
  return {friendly: 'German', enemy: 'Poland', date: q('.saslDate').value,
          posture: q('input[name=saslPosture]:checked').value,
          missionImposee: q('.saslMission').value ? +q('.saslMission').value : null,
          choixA8: [...w.querySelectorAll('.saslChoixA8 select')].map(x => x.value),
          ob: _saslOBParams(w)};
}

// Sous-tables de A8 laissées au choix du joueur (Mission 11 : A8c, A8d ou
// A8e pour chaque board) : un choix par board, d'ouest en est. Il ne sert
// que si A7 (ou le mode test) donne cette mission.
function _saslChoixA8Html(){
  const ms = Object.values(SASL_MISSIONS).filter(m => m.mapboards && m.mapboards.choixJoueur);
  if(!ms.length) return '';
  const rang = (i, n) => n === 1 ? 'board' : i === 0 ? 'board ouest' : i === n - 1 ? 'board est' : n === 3 ? 'board du centre' : `board ${i + 1}`;
  return '<details class="saslChoixA8"><summary>Boards au choix du joueur</summary>' + ms.map(m => {
    const mb = m.mapboards;
    return `<div>Mission ${m.id} (${_esc(m.name)}), sous-table de A8 : `
      + Array.from({length: mb.initialCount}, (_, i) => `<label>${rang(i, mb.initialCount)} <select data-mission="${m.id}" aria-label="Mission ${m.id}, ${rang(i, mb.initialCount)}">`
        + mb.choixJoueur.map(t => `<option>${t}</option>`).join('') + '</select></label>').join(' ')
      + '</div>';
  }).join('') + '<div class="saslAide">A8c : Farmland, Rural ou Hills ; A8d : Village, Rural ou Farmland ; A8e : Village, Farmland, Rural ou Hills.</div></details>';
}

// La génération elle-même : dés de VASLweb, ou imposés (mode test, rejeu).
function _saslLancer(w, p, file){
  if(_net){
    chatLog('⚠️ SASL : la génération se fait en local seulement, pas pendant une partie à distance.');
    _saslEtat(w, 'Refusé : partie à distance en cours.');
    return null;
  }
  _nouvelleAction();
  rapport(`SASL — génération de mission v1 : FRIENDLY ${p.friendly}, ENEMY Allied Minor (${p.enemy}), ${p.date}`
    + (p.missionImposee ? `, mission ${p.missionImposee} imposée (mode test)` : ''));
  const surImpose = (type, cat, v) => rapport(`SASL — dés imposés (mode test) : (${cat} ${type}) ${v.join(',')}`);
  const des = file && file.length ? saslMoteur.desImposes(file, _saslDesVASL, surImpose) : _saslDesVASL;
  try {
    return saslMoteur.genererMission(p, des, _saslRapport);
  } catch(e){
    chatLog('❌ SASL : ' + e.message);
    _saslEtat(w, 'Erreur : ' + e.message);
    return null;
  }
}

// Les pions VASL de l'OB (js/donnees/ob-reference.js) et la bande hors
// carte (js/ob-horscarte.js) viennent des modules de « Depuis un PDF… »,
// chargés à la demande.
async function _saslModules(w){
  try { await chargerModulesOb(); return true; }
  catch(e){ _saslEtat(w, 'Modules de l\'OB non chargés : ' + e.message); return false; }
}

async function _saslGenerer(w){
  if(!await _saslModules(w)) return;
  let file = null;
  try { file = saslMoteur.lireDesImposes(w.querySelector('.saslDes').value); }
  catch(e){ _saslEtat(w, 'Dés imposés : ' + e.message); return; }
  const g = _saslLancer(w, _saslParams(w), file);
  if(!g) return;
  _sasl.derniere = g;
  _saslFicheInfo(g);
  _saslAfficher(w);
  _saslEtat(w, `Mission ${g.resume.mission} (${g.resume.nom}) : ${g.journal.length} lignes au journal.`);
}

// Rejouer un journal exporté : mêmes paramètres, mêmes dés → même mission.
async function _saslRejouer(w, texte, nom){
  if(!await _saslModules(w)) return;
  let j;
  try { j = saslMoteur.lireJournal(texte); }
  catch(e){ _saslEtat(w, e.message); return; }
  // Journal d'un générateur plus ancien : ses dés ne suivent plus le même
  // ordre (ex. : dr de configuration ajouté en version 2) ; on le dit au
  // lieu de signaler des différences.
  const ancien = j.generateur < saslMoteur.GENERATEUR;
  const avis = `journal d'une version antérieure (générateur ${j.generateur}, actuel ${saslMoteur.GENERATEUR})`;
  if(ancien) rapport(`SASL — rejeu de « ${nom} » : ${avis} ; les dés relus peuvent ne plus tomber aux mêmes étapes.`);
  const g = _saslLancer(w, j.params, j.des.length ? j.des : null);
  if(!g){ if(ancien) _saslEtat(w, `Rejeu de « ${nom} » : ${avis}, rejeu impossible.`); return; }
  // Ce qui a été joué en partie (US# saisi, entrées de S?) : rejoué avec
  // les dés qui restent après la génération.
  const actions = saslMoteur.actionsEnJeu(j.rangs);
  if(actions.length && !ancien){
    const pris = g.journal.filter(e => ['DR', 'dr', 'chit'].includes(e.de)).length;
    const reste = saslMoteur.desImposes(j.des.slice(pris), null);
    try {
      for(const x of actions) x.us ? saslMoteur.saisirUSReserve(g, x.us, _saslRapport) : saslMoteur.entreeS(g, x.tour, reste, _saslRapport);
    } catch(e){ chatLog('❌ SASL rejeu : ' + e.message); }
  }
  _sasl.derniere = g;
  _saslFicheInfo(g);
  _saslAfficher(w);
  if(ancien){ _saslEtat(w, `Rejeu de « ${nom} » : ${avis}.`); return; }
  // Le journal relu, comparé ligne à ligne à celui qui vient d'être refait.
  const d = saslMoteur.comparer(j.rangs, g.journal);
  const ok = !d.length;
  _saslEtat(w, `Rejeu de « ${nom} » : ` + (ok ? 'même mission, même journal.' : 'différences — voir le chat.'));
  rapport(`SASL — rejeu de « ${nom} » : ` + (ok ? 'journal identique' : 'journal différent'));
  for(const x of d.slice(0, 5)) chatLog(`⚠️ SASL rejeu, ligne ${x.n} : ${x.apres}`);
}

// SAN et pièges de la mission dans la fiche INFO de VASL (comme une
// saisie dans « SAN et pièges » : SetInfo au log et au réseau). Les
// annonces SAN et Booby Trap du chat suivent alors la mission.
function _saslFicheInfo(g){
  let fi;
  try { fi = saslMoteur.ficheInfo(g.resume); }
  catch(e){ chatLog('⚠️ SASL, fiche INFO : ' + e.message); return; }
  if(!fi) return;
  _avantAction();
  _infoFixer(INFO_SAN_AXIS, String(fi.sanAxis));
  _infoFixer(INFO_SAN_ALLIED, String(fi.sanAllied));
  _infoFixer(INFO_BB_AXIS, fi.bbAxis);
  _infoFixer(INFO_BB_ALLIED, fi.bbAllied);
  _infoModifiee = true;
  _logCmd('INFO\t' + _infoEtat);
  majChampsInfo();
  rapport(`SASL — fiche INFO : SAN Axis ${fi.sanAxis} · Allied ${fi.sanAllied} — pièges Axis ${fi.bbAxis} · Allied ${fi.bbAllied}`
    + ` (FRIENDLY ${g.resume.friendly}, ENEMY ${g.resume.enemy})`);
}

// ── Étape 3 : les boards tirés vont dans le dialogue des boards de
// VASLweb (BoardSwapper de VASL, js/boards.js), pré-rempli comme le fait
// « Depuis un PDF… » : le joueur vérifie, règle le sens, puis Ok. Sans
// partie ouverte, c'est une nouvelle partie (modèle VASL) ; sinon, la
// partie en cours change de boards.
async function _saslPoserBoards(w){
  const g = _sasl.derniere;
  const bs = g && saslMoteur.boardsPourBoardSwapper(g.resume);
  if(!bs) return;
  if(_net){ chatLog('⚠️ SASL : la génération se fait en local seulement, pas pendant une partie à distance.'); return; }
  if(_bp){ chatLog('⚠️ SASL : le dialogue des boards est déjà ouvert.'); return; }
  if(!_source) await nouvellePartie(); else ouvrirChoixBoards();
  if(!_bp) return;
  _bpPoserBoards(bs.boards.map(b => Object.assign(_boardNeuf(b.nom), {reversed: b.reversed, col: b.col, row: b.row})));
  _bpRendre();
  // Entrée par le FBE (SEQUENCE de la mission) : une bande de board vierge
  // le long du FBE, comme « Depuis un PDF… » pour les unités qui entrent.
  if(g.resume.sequence && g.resume.sequence.entree === 'FBE' && bs.fbe){
    try { bs.avis.push(...await _saslBandeFBE(bs.fbe, g.resume.mapboards.nordEcran[g.resume.configuration])); }
    catch(e){ bs.avis.push('⚠️ bande hors carte non ajoutée : ' + e.message); }
  }
  // Ponts de rivière que VASL dessine : l'option du board dans Terrain
  // SSR, cochée comme le fait « Depuis un PDF… » pour un overlay de scénario.
  if(bs.options.length){
    try {
      const boards = _bpBoardsControles();
      const {ed} = await _teEditeur(boards);
      for(const x of bs.options){
        const o = ed.groupe.find(o => o.type === 'Checkbox' && o.rangBoard !== undefined
          && boards[o.rangBoard] && boards[o.rangBoard].name === x.board && o.entrees.includes(x.option));
        if(!o){ bs.avis.push(`⚠️ option « ${x.option} » du board ${x.board} introuvable dans Terrain SSR`); continue; }
        o.activer(x.option, true);
        _teAppliquerAuBoard(ed, o.rangBoard);
      }
    } catch(e){ bs.avis.push('⚠️ ponts de rivière non cochés : ' + e.message); }
  }
  // La ligne d'état du dialogue change au chargement des aperçus : l'avis
  // reste aussi au journal et dans le panneau.
  _bpEtat(`SASL, mission ${g.resume.mission} : ` + bs.avis.join(' ; '));
  rapport(`SASL — boards de la mission ${g.resume.mission} dans le dialogue des boards : ${bs.boards.map(b => b.nom).join(', ')}`);
  for(const a of bs.avis) chatLog('🗺️ SASL : ' + a);
  _saslEtat(w, 'Dialogue des boards ouvert. ' + bs.avis.join(' ; ') + '.');
}

// Bande hors carte le long du FBE : obHorsCarte.planifier, avec un bord
// d'entrée « west » tourné comme le nord de la mission à l'écran.
async function _saslBandeFBE(fbe, nordEcran){
  if(!await chargerModulesOb().then(() => true, () => false) || typeof obHorsCarte === 'undefined') return ['⚠️ bande hors carte : module absent'];
  const nx = _bp.nx, ny = _bp.ny, places = [];
  for(let j = 0; j < ny; j++) for(let i = 0; i < nx; i++){
    const c = _bp.cases[i + nx * j];
    if(c && c.board) places.push({col: i, row: j, b: c.board});
  }
  const geos = new Map();
  for(const n of new Set(places.map(x => x.b.name))) try { geos.set(n, await chargerGeoBoard(n)); } catch(e){}
  const grille = {nx, ny, boards: places.map(x => ({col: x.col, row: x.row, name: x.b.name, reversed: !!x.b.reversed, crop: x.b.crop, ref: x.b}))};
  const quarts = ['haut', 'droite', 'bas', 'gauche'].indexOf(nordEcran);
  const p = obHorsCarte.planifier(grille, {paires: [], bords: [{dir: 'west', texte: 'SASL : entrée par le FBE'}]},
                                  {vertical: quarts, geo: n => geos.get(n) || null});
  if(!p.bords.length) return [];
  if(p.bords[0].bord !== fbe) throw new Error(`bord calculé ${p.bords[0].bord}, FBE ${fbe}`);
  const boards = places.map(x => Object.assign(x.b, {col: x.col + p.decalage.col, row: x.row + p.decalage.row}));
  for(const a of p.ajouts)
    boards.push(Object.assign(_boardNeuf(a.name), {col: a.col, row: a.row, horsCarte: true, cropModifie: true,
      crop: a.crop.x === 0 && a.crop.y === 0 && a.crop.w <= 0 && a.crop.h <= 0 ? null : Object.assign({}, a.crop)}));
  _bpPoserBoards(boards);
  while(_bp.nx < p.nx) _bpAjouterColonne();
  while(_bp.ny < p.ny) _bpAjouterLigne();
  _bpRendre();
  return [`hors carte ${fbe === 'bas' ? 'en bas' : 'à gauche'} (FBE) : board ${[...new Set(p.ajouts.map(a => a.name))].join('/')} ajouté, `
    + `${obHorsCarte.PROFONDEUR} hexagones pour l'entrée de l'OB`].concat(p.avis.map(a => '⚠️ ' + a));
}

// Pions de l'OB FRIENDLY en piles hors carte, le long du FBE : dans la
// bande de board vierge si elle est là, sinon dans la marge de la carte.
async function _saslPoserOB(w){
  const g = _sasl.derniere;
  if(!g || !g.resume.ob) return;
  if(_net){ chatLog('⚠️ SASL : pas pendant une partie à distance.'); return; }
  if(!_source || !_empriseBoards){ _saslEtat(w, 'Poser d\'abord les boards (« Poser les boards… », puis Ok).'); return; }
  if(!await _saslModules(w)) return;
  const {piles, manque} = saslMoteur.piecesOB(g.resume.ob);
  const bs = saslMoteur.boardsPourBoardSwapper(g.resume);
  const fbe = (bs && bs.fbe) || 'gauche';
  const a = _empriseBoards, gauche = a.x / SC, haut = a.y / SC, droite = (a.x + a.w) / SC, bas = (a.y + a.h) / SC;
  const bande = (_losBoards || []).some(b => obHorsCarte.estVierge(b.name));
  const P = obHorsCarte.OB_PILES, prof = obHorsCarte.PROFONDEUR;
  // Une pile par type de pion ; toutes les SW ensemble, dans une pile à
  // part (choix de Pierre), après les autres.
  const groupes = piles.filter(x => !x.sw).map(x => [x]);
  if(piles.some(x => x.sw)) groupes.push(piles.filter(x => x.sw));
  let poses = 0;
  groupes.forEach((g, i) => {
    const n = g.reduce((t, x) => t + x.n, 0);
    const monte = Math.min(n - 1, 12) * P.rangee;
    const px = fbe === 'bas' ? gauche + P.pas * (i + 0.5) : (bande ? gauche + prof * 56.25 / 2 : gauche - P.ecart - P.pas / 2);
    const py = fbe === 'bas' ? (bande ? bas - prof * 64.5 / 2 : bas + P.ecart + P.pas / 2) + monte : haut + P.pas * (i + 0.5) + monte;
    for(const x of g){
      const slot = slotPalette(x.gpid, x.image);
      const def = slot && developperDefinition(slot.cmd);
      if(!def){ manque.push(x.libelle); continue; }
      for(let j = 0; j < x.n; j++){
        const p = poserTraits(def.T, def.S, Math.round(px), Math.round(py), null, 0);
        executerTouche(p, TOUCHE_MOUVEMENT);
        poses++;
      }
    }
  });
  const ou = `${bande ? 'dans la bande hors carte' : 'dans la marge'} ${fbe === 'bas' ? 'en bas' : 'à gauche'} (FBE)`;
  rapport(`SASL — OB FRIENDLY ${g.resume.ob.nom} : ${poses} pion(s) en ${groupes.length} piles ${ou}, les SW dans une pile à part`);
  if(manque.length) chatLog('⚠️ SASL : pions VASL introuvables pour ' + manque.join(', '));
  _saslEtat(w, `OB posé : ${poses} pions ${ou}.` + (manque.length ? ' Manque : ' + manque.join(', ') : ''));
}

// Les S? de la mission (4.1) : n pions Suspect de base (gpid 362) dans
// chaque Location, au centre de son hex sur la carte LOS des boards posés
// (une Location en étage : pion dans l'hex, niveau à marquer à la main).
async function _saslPoserS(w){
  const g = _sasl.derniere;
  if(!g || !g.resume.S) return;
  if(_net){ chatLog('⚠️ SASL : pas pendant une partie à distance.'); return; }
  const noms = g.resume.boards.map(b => b.nom);
  if(!_source || !_losBoards || noms.some(n => !_losBoards.some(b => b.name === n))){
    _saslEtat(w, 'Poser d\'abord les boards de la mission (« Poser les boards… », puis Ok).'); return;
  }
  try { await chargerBDD(); } catch(e){}
  const slot = slotPalette(ICONE_SASL.gpid);
  const def = slot && developperDefinition(slot.cmd);
  if(!def){ _saslEtat(w, 'Pion Suspect (gpid 362) introuvable dans la palette.'); return; }
  const {map: m} = await carteLOS();
  if(!m){ _saslEtat(w, 'Carte LOS indisponible : les S? ne peuvent pas être posés.'); return; }
  let poses = 0;
  const absents = [];
  for(const L of g.resume.S){
    const h = _hexParNomLOS(m, L.board + L.hex);
    if(!h){ absents.push(L.board + L.hex); continue; }
    const c = centreHexLOS(h), pos = positionDepot(c.x, c.y);
    for(let i = 0; i < L.n; i++){
      executerTouche(poserTraits(def.T, def.S, pos.x, pos.y, null, 0), TOUCHE_MOUVEMENT);
      poses++;
    }
  }
  rapport(`SASL — S? (4.1) : ${poses} S? posés en ${g.resume.S.length - absents.length} Locations`);
  if(absents.length) chatLog('⚠️ SASL : hexes introuvables sur la carte : ' + absents.join(', '));
  _saslEtat(w, `${poses} S? posés.` + (absents.length ? ' Introuvables : ' + absents.join(', ') : ''));
}

// Les pions de terrain de la mission (saslMoteur.pionsTerrain) : décombres,
// ponts de rivière sans overlay, One Lane, Current ; Wind Dir au-dessus du
// coin haut gauche de la carte.
function _saslDefTerrain(x){
  const slot = slotPalette(x.gpid), def = slot && developperDefinition(slot.cmd);
  if(!def) return null;
  const S = def.S.slice();
  for(const image of x.images || []){
    let ok = false;
    for(const l of _parseLayers({typ: def.T, eta: S})){
      const k = l.images.findIndex(s => s.replace(/^.*\//, '').replace(/\.(svg|gif|png)$/i, '') === image);
      if(k < 0) continue;
      const v = String(S[l.i] || ''), avant = Math.abs(parseInt(v, 10)) || 1;
      S[l.i] = /^-?\d+/.test(v) ? v.replace(/^-?\d+/, String(k + 1)) : String(k + 1);
      alignerCouchesLiees(def.T, S, l.i, avant);
      ok = true;
      break;
    }
    if(!ok) return null;
  }
  if(x.sens){
    const i = def.T.findIndex(s => /^rotate;6;/.test(s));
    if(i < 0) return null;
    S[i] = String(x.sens);
  }
  return {T: def.T, S};
}
async function _saslPoserTerrain(w){
  const g = _sasl.derniere, pions = g ? saslMoteur.pionsTerrain(g.resume) : [];
  if(!pions.length) return;
  if(_net){ chatLog('⚠️ SASL : pas pendant une partie à distance.'); return; }
  if(!_source || !_empriseBoards || !_losBoards || g.resume.boards.some(b => !_losBoards.some(x => x.name === b.nom))){
    _saslEtat(w, 'Poser d\'abord les boards de la mission (« Poser les boards… », puis Ok).'); return;
  }
  try { await chargerBDD(); } catch(e){}
  const {map: m} = await carteLOS();
  if(!m){ _saslEtat(w, 'Carte LOS indisponible : les pions de terrain ne peuvent pas être posés.'); return; }
  const manque = [], poses = [];
  for(const x of pions){
    const def = _saslDefTerrain(x), h = x.marge ? null : _hexParNomLOS(m, x.board + x.hex);
    if(!def || (!x.marge && !h)){ manque.push(`${x.quoi} (${x.board}${x.hex})`); continue; }
    let pos;
    if(x.marge) pos = {x: Math.round(_empriseBoards.x / SC + 40), y: Math.round(_empriseBoards.y / SC - 90)};
    else { const c = centreHexLOS(h); pos = positionDepot(c.x, c.y); }
    executerTouche(poserTraits(def.T, def.S, pos.x, pos.y, null, 0), TOUCHE_MOUVEMENT);
    poses.push(x.marge ? x.quoi : `${x.quoi} ${x.board}${x.hex}`);
  }
  rapport(`SASL — pions de terrain : ${poses.join(' ; ')}`);
  if(manque.length) chatLog('⚠️ SASL : pions de terrain non posés : ' + manque.join(', '));
  _saslEtat(w, `${poses.length} pions de terrain posés.` + (manque.length ? ' Non posés : ' + manque.join(', ') : ''));
}

// ── Réserve hors carte de S? (4.2, Missions 9 à 13) : au début de chaque
// RPh ENEMY, « Entrée des S? » tire le nombre (DR + drm de la mission) et
// l'hex de chaque S? (4.21 ou 4.22), écrit le tout au journal, puis pose
// les pions Suspect juste hors carte, une demi-rangée d'hex au-delà du bord.
function _saslReserveHtml(boite, g){
  const rv = g && g.resume.reserveS;
  boite.hidden = !rv;
  if(!rv) return;
  const tours = rv.entrees.map(e => e.tour), suivant = tours.length ? Math.max(...tours) + 1 : 1;
  boite.innerHTML = `<fieldset><legend>Réserve de S? hors carte (4.2)</legend>`
    + `<div>${rv.total === null ? '<b>US# à saisir</b>' : `<b>${rv.restant}</b> S? en réserve sur ${rv.total}`}`
    + ` · à chaque RPh ENEMY : DR${rv.drm ? ' + ' + rv.drm : ''}${rv.drmTour1 !== null ? ` (DR + ${rv.drmTour1} au tour 1)` : ''}`
    + ` · ${rv.bord === 'hasard' ? 'bord tiré au hasard (MSR 6)' + (rv.fbe ? `, FBE ${rv.fbe}` : '') : 'par l\'EBE'}`
    + (rv.lettres ? ` · Letter Chits ${rv.lettres[0]}-${rv.lettres[rv.lettres.length - 1]}` : '') + '</div>'
    + (rv.total === null ? `<label>US# total de l'OB de départ <input type="number" min="1" class="saslUS" style="width:5em"></label> <button type="button" class="saslUSOk">Valider</button> ` : '')
    + `<label>Tour <input type="number" min="1" value="${suivant}" class="saslTour" style="width:4em"></label> `
    + `<button type="button" class="saslEntree"${rv.restant === 0 ? ' disabled' : ''} title="Tire les S? qui entrent (DR, Letter Chits) et les pose juste hors carte">Entrée des S? (RPh ENEMY)</button>`
    + (rv.entrees.length ? '<div class="saslAide">' + [...new Set(tours)].map(t => `tour ${t} : `
        + rv.entrees.filter(e => e.tour === t).map(e => _esc(e.board + e.hex)).join(' ')).join('<br>') + '</div>' : '')
    + '</fieldset>';
  const w = boite.closest('#fenSasl');
  const us = boite.querySelector('.saslUSOk');
  if(us) us.addEventListener('click', () => {
    const v = Math.floor(+boite.querySelector('.saslUS').value);
    try { saslMoteur.saisirUSReserve(g, v, _saslRapport); } catch(e){ _saslEtat(w, e.message); return; }
    _saslAfficher(w);
    _saslEtat(w, `Réserve : ${g.resume.reserveS.total} S?.`);
  });
  boite.querySelector('.saslEntree').addEventListener('click', () => _saslEntreeS(w, Math.floor(+boite.querySelector('.saslTour').value)));
}
async function _saslEntreeS(w, tour){
  const g = _sasl.derniere;
  if(!g || !g.resume.reserveS) return;
  if(_net){ chatLog('⚠️ SASL : pas pendant une partie à distance.'); return; }
  let r;
  try { r = saslMoteur.entreeS(g, tour, _saslDesVASL, _saslRapport); }
  catch(e){ _saslEtat(w, 'Erreur : ' + e.message); return; }
  _saslAfficher(w);
  if(!r.n){ _saslEtat(w, `Tour ${tour} : aucun S? n'entre.`); return; }
  const noms = g.resume.boards.map(b => b.nom);
  const sur = _source && _losBoards && noms.every(n => _losBoards.some(b => b.name === n)) && _empriseBoards;
  const slot = sur && slotPalette(ICONE_SASL.gpid), def = slot && developperDefinition(slot.cmd);
  const {map: m} = sur && def ? await carteLOS() : {};
  if(!m){
    _saslEtat(w, `Tour ${tour} : ${r.n} S? — ${r.entrees.map(e => e.board + e.hex).join(' ')} (boards non posés : pions à poser à la main).`);
    return;
  }
  const a = _empriseBoards, gauche = a.x / SC, haut = a.y / SC, droite = (a.x + a.w) / SC, bas = (a.y + a.h) / SC;
  const absents = [];
  let poses = 0;
  for(const E of r.entrees){
    const h = _hexParNomLOS(m, E.board + E.hex);
    if(!h){ absents.push(E.board + E.hex); continue; }
    const c = centreHexLOS(h);
    const x = E.ecran === 'gauche' ? gauche - 28 : E.ecran === 'droite' ? droite + 28 : c.x;
    const y = E.ecran === 'haut' ? haut - 32 : E.ecran === 'bas' ? bas + 32 : c.y;
    executerTouche(poserTraits(def.T, def.S, Math.round(x), Math.round(y), null, 0), TOUCHE_MOUVEMENT);
    poses++;
  }
  rapport(`SASL — tour ${tour} : ${poses} S? de la réserve posés hors carte (4.2)`);
  if(absents.length) chatLog('⚠️ SASL : hexes introuvables sur la carte : ' + absents.join(', '));
  _saslEtat(w, `Tour ${tour} : ${poses} S? posés hors carte.` + (absents.length ? ' Introuvables : ' + absents.join(', ') : ''));
}

function _saslExporter(fmt){
  const g = _sasl.derniere;
  if(!g){ chatLog('⚠️ SASL : aucun journal à exporter.'); return; }
  const texte = fmt === 'csv' ? saslMoteur.versCSV(g) : saslMoteur.versTexte(g);
  const nom = `SASL_mission${g.resume.mission}_${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.${fmt}`;
  _telechargerBlob(new Blob([fmt === 'csv' ? '﻿' + texte : texte], {type: fmt === 'csv' ? 'text/csv' : 'text/plain'}), nom);
}

// ── Résumé (étape 7 réduite à v1) et journal, dans le panneau.
function _saslAfficher(w){
  const g = _sasl.derniere;
  const res = w.querySelector('.saslResume'), jou = w.querySelector('.saslJournal');
  for(const b of w.querySelectorAll('.saslExpTxt, .saslExpCsv')) b.disabled = !g;
  w.querySelector('.saslBoards').disabled = !(g && g.resume.boards && g.resume.boards.length);
  w.querySelector('.saslOB').disabled = !(g && g.resume.ob);
  w.querySelector('.saslS').disabled = !(g && g.resume.S && g.resume.S.length);
  w.querySelector('.saslTerrain').disabled = !(g && saslMoteur.pionsTerrain(g.resume).length);
  if(!g){
    res.innerHTML = '<p class="saslVide">Aucune mission générée.</p>'; jou.innerHTML = '';
    w.querySelector('.saslRoster').hidden = true;
    w.querySelector('.saslReserve').hidden = true;
    return;
  }
  const r = g.resume;
  const v = x => x === undefined ? '<i>à saisir</i>' : x === null ? 'aucun' : _esc(x);
  const lignes = [
    ['Mission', `${r.mission} — ${_esc(r.nom)}` + (r.transcrite ? ` <span class="saslSrc">(${_esc(r.source)})</span>` : ' <i>(non transcrite)</i>')],
    ['Date', _esc(r.date)],
    ['Posture', _esc(r.posture)]];
  if(r.transcrite){
    lignes.push(
      ['Attitude (ENEMY)', v(r.attitude) + (r.attitudeNote ? ` <i>(${_esc(r.attitudeNote)})</i>` : '')
        + (r.tableAction ? `<br>Action DR sur la table <b>${_esc(r.tableAction)}</b>` : '') + (r.note ? `<br><b>${_esc(r.note)}</b>` : '')],
      ['SAN', `ENEMY ${v(r.enemySAN)} · FRIENDLY ${v(r.friendlySAN)}`],
      ['ENEMY AC#', v(r.enemyAC)],
      ['RE Numbers', `ENEMY ${v(r.enemyRE)} · FRIENDLY ${v(r.friendlyRE)}`],
      ['Boobytrap', v(r.boobytrap)]);
  }
  lignes.push(['ELR', `FRIENDLY ${v(r.elrFRIENDLY)} · ENEMY ${v(r.elrENEMY)}`]);
  if(r.transcrite){
    const mb = r.mapboards;
    lignes.push(
      ['Boards', !mb ? v(undefined) : (mb.table ? `table ${_esc(mb.table)}, ` : '') + (mb.exc ? `<i>${_esc(mb.exc)}</i><br>` : '') + 'configuration '
        + (r.configuration !== undefined ? _esc(r.configuration) : mb.configurations.map(_esc).join(' ou ') + ' <i>(tirage à saisir)</i>')
        + (mb.activation ? `<br>activation : ${_esc(mb.activation)}` : '')
        + (r.boards || []).map(b => `<br><b>${_esc(b.nom)}</b> (${_esc(b.colonne)}, A9 ${_esc(b.numero)}) — ${_esc(b.alignementTexte)}`).join('')],
      ['Cours d\'eau et ponts', !r.eau ? v(undefined) : r.eau.map(E => {
        const t = [];
        if(E.cours.length) t.push(`cours d'eau ${_esc(E.cours.join(' '))} ${E.profondeur ? ' (' + _esc(E.profondeur) + ', 13.4)' : ''}`);
        for(const P of E.ponts) t.push(`pont ${_esc(P.hex)} : ${P.intact ? 'intact, ' + _esc(P.type) : 'détruit' + (P.type ? ' (' + _esc(P.type) + ')' : '')}${P.reseau ? ' (Road Network, 13.2311)' : ''}`);
        if(E.riviere){
          const c = E.riviere.courant;
          t.push('rivière' + (E.riviere.profondeur ? ' ' + _esc(E.riviere.profondeur) : '') + (c ? `, courant ${_esc(c.force)} vers ${_esc(c.vers)}` : '')
            + (E.riviere.ponts.length ? '' : ', aucun pont'));
          for(const P of E.riviere.ponts) t.push(`pont ${_esc(P.hexes)} : ${_esc(P.type)}` + (P.vasl ? ' <i>(dessiné par VASL)</i>' : ''));
        }
        return `<b>${_esc(E.board)}</b> — ` + (t.length ? t.join(' ; ') : 'ni cours d\'eau ni pont');
      }).join('<br>') + (r.bateaux ? `<br>Bateaux (13.61) : ${_esc(r.bateaux)}` : '')],
      ...(r.factories && r.factories.length ? [['Factory (13.26)', r.factories.map(F => `<b>${_esc(F.board)}</b> ${_esc(F.hexes.join(' '))}`).join('<br>')]] : []),
      ['OB FRIENDLY', !r.ob ? v(undefined) : `${_esc(r.ob.nom)} <i>(${_esc(r.ob.source)}`
        + (r.ob.mode === 'achat' ? `) : ${r.ob.depense} BPV, ${r.ob.equivalent} Équivalent squads, US# ${r.ob.us === null || r.ob.us === undefined ? '?' : r.ob.us}</i><br>leaders `
              + (r.ob.leaders.length ? r.ob.leaders.map(_esc).join(', ') + ' <i>(H1.8-.82)</i>' : '<i>aucun (H1.8)</i>')
                                 : `, au lieu de l'achat S15.1)</i><br>leaders ${r.ob.leaders.map(_esc).join(', ')}`)
        + '<br>' + r.ob.unites.map(u => `${u.n} × ${_esc(u.unite)}` + (u.options ? ` (${_esc(u.options)})` : '')).join(', ') + (r.ob.mol ? '<br>MOL pour tous les MMC (H1.26)' : '')],
      ['Météo et EC', !r.meteo ? v(undefined) : _esc(r.meteo.meteo + (r.meteo.brume ? ` (${r.meteo.brume})` : ''))
        + ` ; EC ${_esc(r.meteo.ec)} (DRM ${r.meteo.ecDrm > 0 ? '+' : ''}${r.meteo.ecDrm})`
        + (r.meteo.ecActif === false ? ' <i>— règles non actives, seul le DRM</i>' : '')
        + (r.meteo.neige ? `<br>Neige : ${_esc(r.meteo.neige)}` : '') + (r.meteo.extreme ? ' ; <b>Extreme Winter</b> (E3.74)' : '')
        + (r.meteo.fogNiveau ? `<br>Fog : ${_esc(r.meteo.fogNiveau)}, densité ${_esc(r.meteo.fogDensite)}` : '')],
      ['Vent', !r.vent ? v(undefined) : _esc(r.vent.force) + (r.vent.direction ? `, vers la direction ${r.vent.direction} (B.8)` : '')],
      ...(r.reseau ? [['Road Network', `<b>${r.reseau.longueur} hexes</b> (13.231) ${r.reseau.tours ? ` → au moins <b>${r.reseau.tours} tours</b> (÷ 5, FRU)` : ''}<br>`
        + _esc(r.reseau.hexes.join(' '))
        + (r.reseau.carrefours.length ? `<br>Intersections : ${_esc(r.reseau.carrefours.join(' '))}` : '')
        + (r.reseau.ponts.length ? `<br>Ponts : ${_esc(r.reseau.ponts.map(p => p.board + (p.riviere ? `${p.hexes[0]}-${p.hexes[p.hexes.length - 1]} (rivière)` : p.hexes[0])).join(', '))}` : '')]] : []),
      ['VPO', (r.vpo ? _esc(r.vpo) : 'aucun')
        + (r.VPO && r.VPO.length ? '<br>' + r.VPO.map(V => `<b>${_esc(V.board + V.resultat)}</b>`
          + (V.locations.length ? ' : ' + _esc(V.locations.map(L => L.board + L.hex + (L.niveau ? ' niv. ' + L.niveau : '')).join(' ')) : '')).join('<br>') : '')],
      ['S?', !r.suspects ? v(undefined) : `méthode ${_esc(r.suspects.method)}`
        + (r.suspects.minimum ? `, au moins ${r.suspects.minimum}` : '')
        + (r.suspects.texte ? `<br>${_esc(r.suspects.texte)}` : '')
        + (r.placementsS && r.placementsS.length
          ? '<br>' + r.placementsS.map(P => `placement hex <b>${_esc(P.board + P.hex)}</b>, rayon ${P.rayon}`).join('<br>')
            + (r.S ? '' : '<br><i>un S? par Location de Concealment Terrain éligible dans le rayon : à placer à la main</i>')
          : '')
        + (r.S ? `<br><b>${r.totalS} S?</b> : ` + r.S.map(L => _esc(L.board + L.hex) + (L.niveau ? ` niv. ${L.niveau}` : '')
          + (L.n > 1 ? ' ×' + L.n : '') + (L.gris ? ' <i>(gris)</i>' : '')).join(' ') : '')],
      ['Séquence', r.sequence ? _esc(`${r.sequence.suspectsFirst ? 'S? d\'abord ; ' : ''}FRIENDLY ${r.sequence.friendly} ; premier : ${r.sequence.firstMover}`) : v(undefined)],
      ['Fin (12.7)', !r.end ? v(undefined) : _esc(r.end.texte || `au moins ${r.end.minTurns} tours ; ${r.end.check}`)],
      ['VP', r.vp ? r.vp.map(_esc).join('<br>') : v(undefined)],
      ['MSR', r.msr && r.msr.length ? r.msr.map(_esc).join('<br>') : 'aucune']);
  }
  const ro = saslMoteur.placementsRoster(r);
  if(ro.manque.length) lignes.push(['Roster : à poser', ro.manque.map(_esc).join('<br>')]);
  if(r.aSaisir.length) lignes.push(['À saisir', r.aSaisir.map(_esc).join('<br>')]);
  res.innerHTML = '<table class="saslTable">' + lignes.map(([k, x]) => `<tr><th>${k}</th><td>${x}</td></tr>`).join('') + '</table>';
  _saslRoster(w.querySelector('.saslRoster'), ro);
  _saslReserveHtml(w.querySelector('.saslReserve'), g);
  const C = saslMoteur.COLONNES;
  jou.innerHTML = '<table class="saslTable saslJ"><thead><tr>' + C.map(c => `<th>${_esc(c)}</th>`).join('') + '</tr></thead><tbody>'
    + g.journal.map(e => `<tr${e.relance ? ' class="relance"' : ''}>` + [e.n, e.etape, e.regle, e.table, e.de, e.cat,
        e.bruts.join('+'), e.drm || 0, e.final === null ? '' : e.final, e.resultat, e.effet].map(x => `<td>${_esc(x)}</td>`).join('') + '</tr>').join('')
    + '</tbody></table>';
}

// ── Le Campaign Game Roster : la carte « SASL Campaign Roster » de
// l'extension VASL du même nom, board « Campaign Settings », lue dans la
// base (_bdd.annexes : image, régions, piles de départ). Chaque pion y
// est la vignette de son PieceSlot, à sa place : la pile de départ, ou
// la région que donne la mission. Affichage seulement : rien n'est
// encore écrit dans le .vsav (voir sasl/analyses/DOUTES.md).
async function _saslRoster(boite, ro){
  boite.hidden = false;
  boite.replaceChildren();
  let bdd;
  try { bdd = await chargerBDD(); } catch(e){ bdd = null; }
  const carte = bdd && bdd.annexes && bdd.annexes.get(ro.carte);
  const board = carte && carte.boards.find(b => b.nom === ro.board);
  if(!board){
    boite.innerHTML = `<p class="saslVide">Roster indisponible : extension « ${_esc(ro.carte)} » non lue.</p>`;
    return;
  }
  const titre = document.createElement('div');
  titre.className = 'saslRosterTitre';
  titre.textContent = `${ro.carte} — ${ro.board}`;
  const cadre = document.createElement('div');
  cadre.className = 'saslRosterCadre';
  const plan = document.createElement('div');
  plan.className = 'saslRosterPlan';
  const img = document.createElement('img');
  img.alt = ro.board;
  plan.appendChild(img);
  cadre.appendChild(plan);
  boite.append(titre, cadre);
  const url = await _imageExtension(board.image);
  if(url) img.src = url;
  await new Promise(r => { if(img.complete && img.naturalWidth) r(); else { img.onload = r; img.onerror = r; } });
  const W = img.naturalWidth || 800, H = img.naturalHeight || 485;
  plan.style.width = W + 'px'; plan.style.height = H + 'px';
  // Les pions : ceux des piles de départ, déplacés ou non, puis ceux de
  // la palette.
  const poser = (spec, x, y, titreP) => {
    const p = iconePion(spec);
    p.classList.add('saslRosterPion');
    p.style.left = x + 'px'; p.style.top = y + 'px';
    p.title = titreP;
    plan.appendChild(p);
  };
  const lieu = (region, pile) => {
    const rg = region ? carte.regions.get(region) : null;
    if(rg && rg.board === board.nom) return rg;
    if(pile){ const rp = pile.lieu && carte.regions.get(pile.lieu); return pile.grille && rp ? rp : {x: pile.x, y: pile.y}; }
    return null;
  };
  const absents = [];
  for(const pile of carte.piles){
    if(!pile.gpid) continue;
    const pl = ro.placements.find(x => x.pile === pile.nom);
    if(pl && pl.region && !carte.regions.has(pl.region)) absents.push(pl.region);
    const o = lieu(pl && pl.region, pile);
    poser({gpid: pile.gpid, image: pl && pl.image, ico: ''}, o.x, o.y, pl ? pl.quoi : pile.pion);
  }
  for(const pl of ro.placements.filter(x => x.gpid)){
    const o = lieu(pl.region, null);
    if(!o){ absents.push(pl.region); continue; }
    poser({gpid: pl.gpid, ico: ''}, o.x, o.y, pl.quoi);
  }
  if(absents.length){
    const a = document.createElement('p');
    a.className = 'saslVide';
    a.textContent = '⚠️ Régions absentes du roster : ' + absents.join(', ');
    boite.appendChild(a);
  }
  // Le plan garde ses pixels VASL ; il est réduit à la largeur du panneau.
  const ajuster = () => {
    const k = Math.min(1, cadre.clientWidth / W) || 1;
    plan.style.transform = `scale(${k})`;
    cadre.style.height = Math.round(H * k) + 'px';
  };
  ajuster();
  if(typeof ResizeObserver === 'function') new ResizeObserver(ajuster).observe(cadre);
}
