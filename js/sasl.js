// ═══════════════════════════════════════════════════════════════
// SASL — BOUTON ET PANNEAU DE GÉNÉRATION D'UNE MISSION (v1)
// FRIENDLY allemand, ENEMY Allied Minor polonais, 9/39 ou 10/39.
// Le bouton porte le pion Suspect noir de base de VASL (PieceSlot
// « Suspect », gpid 362, MS/SuspB.svg, panneau SASL > Basic du buildFile).
// Le panneau lance la génération (js/sasl-moteur.js) : chaque jet passe
// par les dés de VASLweb (lancerDR / lancerdr, catégories de SASLDice),
// chaque décision est écrite au chat (« * SASL … ») et donc au .vlog.
// Génération locale seulement : pas pendant une partie à distance.
// Étape de livraison 1 : A7 + paramètres de la mission → résumé et journal
// (export texte / CSV, rejeu d'un journal exporté, dés imposés pour les
// essais). Cartes, VPO, S? et OB : étapes suivantes.
// ═══════════════════════════════════════════════════════════════
const ICONE_SASL = {gpid: '362', ico: 'S?'};
let _sasl = {derniere: null, rejeu: null};

Object.assign(ACTIONS, {
  sasl: {lib: 'SASL — Solitaire ASL : générer une mission…', court: 'SASL', ico: 'S?', pion: ICONE_SASL,
         faire: () => basculerSasl(), allume: () => !!document.getElementById('fenSasl')}
});

function basculerSasl(){
  const w = document.getElementById('fenSasl');
  if(w){ w.remove(); rafraichirActions(['sasl']); return; }
  ouvrirSasl();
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
        <details class="saslTest"><summary>Mode test</summary>
          <label>Mission imposée <select class="saslMission"><option value="">— (A7)</option>${missions}</select></label>
          <label>Dés imposés <input type="text" class="saslDes" placeholder="ex. 2+3 2+2 1+1 5 3 1 6" spellcheck="false"></label>
          <div class="saslAide">DR : « a+b », dr : « d », dans l'ordre des jets ; ensuite, dés au hasard.
            Les dés imposés sont écrits au chat comme tels, jamais comme un jet du DiceBot.</div>
        </details>
      </fieldset>
      <div class="saslBoutons">
        <button type="button" class="saslGenerer">Générer la mission</button>
        <button type="button" class="saslVoirJournal">Journal des jets</button>
        <button type="button" class="saslExpTxt">Exporter (texte)</button>
        <button type="button" class="saslExpCsv">Exporter (CSV)</button>
        <button type="button" class="saslRejouer">Rejouer avec ces dés…</button>
        <button type="button" class="saslRecommencer">Recommencer</button>
        <input type="file" class="saslFichier" accept=".txt,.csv,text/plain,text/csv" hidden>
      </div>
      <div class="saslEtat" role="status"></div>
      <div class="saslResume"></div>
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
  dr: cat => [lancerdr(cat).d]
};

// Une ligne du journal au chat : « * SASL #n Étape (règle, table) : … ».
function _saslRapport(e){
  const de = e.de === 'DR' || e.de === 'dr' ? ` ${e.de} ${e.final}` + (e.drm ? ` (drm ${e.drm > 0 ? '+' : ''}${e.drm})` : '') + ' →' : ' :';
  rapport(`SASL #${e.n} ${e.etape} (${e.regle}${e.table && e.table !== '—' ? ', ' + e.table : ''})${de} ${e.resultat}`
    + (e.effet ? ` ; ${e.effet}` : ''));
}

function _saslParams(w){
  const q = s => w.querySelector(s);
  return {friendly: 'German', enemy: 'Poland', date: q('.saslDate').value,
          posture: q('input[name=saslPosture]:checked').value,
          missionImposee: q('.saslMission').value ? +q('.saslMission').value : null};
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

function _saslGenerer(w){
  let file = null;
  try { file = saslMoteur.lireDesImposes(w.querySelector('.saslDes').value); }
  catch(e){ _saslEtat(w, 'Dés imposés : ' + e.message); return; }
  const g = _saslLancer(w, _saslParams(w), file);
  if(!g) return;
  _sasl.derniere = g;
  _saslAfficher(w);
  _saslEtat(w, `Mission ${g.resume.mission} (${g.resume.nom}) : ${g.journal.length} lignes au journal.`);
}

// Rejouer un journal exporté : mêmes paramètres, mêmes dés → même mission.
function _saslRejouer(w, texte, nom){
  let j;
  try { j = saslMoteur.lireJournal(texte); }
  catch(e){ _saslEtat(w, e.message); return; }
  const g = _saslLancer(w, j.params, j.des.length ? j.des : null);
  if(!g) return;
  _sasl.derniere = g;
  _saslAfficher(w);
  // Le journal relu, comparé ligne à ligne à celui qui vient d'être refait.
  const d = saslMoteur.comparer(j.rangs, g.journal);
  const ok = !d.length;
  _saslEtat(w, `Rejeu de « ${nom} » : ` + (ok ? 'même mission, même journal.' : 'différences — voir le chat.'));
  rapport(`SASL — rejeu de « ${nom} » : ` + (ok ? 'journal identique' : 'journal différent'));
  for(const x of d.slice(0, 5)) chatLog(`⚠️ SASL rejeu, ligne ${x.n} : ${x.apres}`);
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
  if(!g){ res.innerHTML = '<p class="saslVide">Aucune mission générée.</p>'; jou.innerHTML = ''; return; }
  const r = g.resume;
  const v = x => x === undefined ? '<i>à saisir</i>' : x === null ? 'aucun' : _esc(x);
  const lignes = [
    ['Mission', `${r.mission} — ${_esc(r.nom)}` + (r.transcrite ? ` <span class="saslSrc">(${_esc(r.source)})</span>` : ' <i>(non transcrite)</i>')],
    ['Date', _esc(r.date)],
    ['Posture', _esc(r.posture)]];
  if(r.transcrite){
    lignes.push(
      ['Attitude (ENEMY)', v(r.attitude)],
      ['SAN', `ENEMY ${v(r.enemySAN)} · FRIENDLY ${v(r.friendlySAN)}`],
      ['ENEMY AC#', v(r.enemyAC)],
      ['RE Numbers', `ENEMY ${v(r.enemyRE)} · FRIENDLY ${v(r.friendlyRE)}`],
      ['Boobytrap', v(r.boobytrap)]);
  }
  lignes.push(['ELR', `FRIENDLY ${v(r.elrFRIENDLY)} · ENEMY ${v(r.elrENEMY)}`]);
  if(r.transcrite){
    const mb = r.mapboards;
    lignes.push(
      ['Boards', mb ? `${mb.initialCount} board(s), table ${_esc(mb.table)}, configuration ${mb.configurations.map(_esc).join(' ou ')}`
        + (mb.exc ? ` — ${_esc(mb.exc)}` : '') + ' <i>(tirés à l\'étape suivante)</i>' : v(undefined)],
      ['VPO', r.vpo ? _esc(JSON.stringify(r.vpo)) : 'aucun'],
      ['S?', r.suspects ? `méthode ${_esc(r.suspects.method)}, au moins ${r.suspects.minimum}` : v(undefined)],
      ['Séquence', r.sequence ? _esc(`${r.sequence.suspectsFirst ? 'S? d\'abord ; ' : ''}FRIENDLY ${r.sequence.friendly} ; premier : ${r.sequence.firstMover}`) : v(undefined)],
      ['Fin (12.7)', r.end ? _esc(`au moins ${r.end.minTurns} tours ; ${r.end.check}`) : v(undefined)],
      ['VP', r.vp ? r.vp.map(_esc).join('<br>') : v(undefined)],
      ['MSR', r.msr && r.msr.length ? r.msr.map(_esc).join('<br>') : 'aucune']);
  }
  if(r.aSaisir.length) lignes.push(['À saisir', r.aSaisir.map(_esc).join('<br>')]);
  res.innerHTML = '<table class="saslTable">' + lignes.map(([k, x]) => `<tr><th>${k}</th><td>${x}</td></tr>`).join('') + '</table>';
  const C = saslMoteur.COLONNES;
  jou.innerHTML = '<table class="saslTable saslJ"><thead><tr>' + C.map(c => `<th>${_esc(c)}</th>`).join('') + '</tr></thead><tbody>'
    + g.journal.map(e => `<tr${e.relance ? ' class="relance"' : ''}>` + [e.n, e.etape, e.regle, e.table, e.de, e.cat,
        e.bruts.join('+'), e.drm || 0, e.final === null ? '' : e.final, e.resultat, e.effet].map(x => `<td>${_esc(x)}</td>`).join('') + '</tr>').join('')
    + '</tbody></table>';
}
