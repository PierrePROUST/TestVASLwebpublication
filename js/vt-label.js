// ═══ VASL TOOLS — CARTE DE SCÉNARIO POUR QUI N'A PAS L'EXTENSION ═══
// Module indépendant : il ne touche au reste de VASLweb que par « ouvrir »,
// « ecrire », « piece », « sansExtensions » et le champ de la fenêtre d'export.
//
// 1. VASSAL écrit dans chaque .vsav / .vlog les extensions de celui qui
//    l'enregistre : « EXT <nom> <version> » (ModuleExtension.RegCmd). On y lit
//    si l'adversaire a VASL Tools.
// 2. S'il ne l'a pas, les pièces que l'extension dessine (carte de scénario,
//    notes) partent en pions à label : VASSAL dessine sans aide un
//    label qui commence par <html>. Leur trait d'origine voyage dans un
//    Marker à clé (« mark;VASLwebVT »), que VASSAL garde tel quel ; à
//    l'ouverture dans VASLweb, la pièce redevient celle de VASL Tools.
// Les compteurs (vent, EC, boussole, roue…) restent les pions de VASL : le
// label ne dessine que leurs zones de placement, nommées, et les pions y
// gardent leur place. « No LV », que l'extension dessine, n'est pas un pion de
// VASL : il devient le texte de la zone LV, libre pour un vrai pion LV.
const vtLabel = (() => {

const CLE = 'VASLwebVT', MARQUE = 'mark;' + CLE;
const PIECES = /^(scenarioCardEdit|notePanel);/;

// ── 1. Extensions du fichier ─────────────────────────────────────
function extensions(segs){
  return segs.filter(s => s.startsWith('EXT\t')).map(s => {
    const [, nom, version] = s.replace(/\\+$/, '').split('\t');
    return {nom: nom || '', version: version || ''};
  });
}
// Le nom vient de celui du fichier .vmdx, que chacun peut changer
// (« zzVASLTools », « VASL Tools »).
const _estVaslTools = e => /vasl[\s_-]*tools/i.test(e.nom);
const aVaslTools = segs => extensions(segs).some(_estVaslTools);
// Partie neuve : la liste est celle de l'auteur du modèle, pas d'un joueur.
const sansExtensions = texte => texte.split('\x1b').filter(s => !s.startsWith('EXT\t')).join('\x1b');

// ── 2. Pièces : traits et états ──────────────────────────────────
// Le trait de rang i est suivi de i contre-obliques et d'une tabulation.
function _decoder(s){
  const out = []; let debut = 0;
  for(let k = 0; k < s.length; k++){
    if(s[k] !== '\t') continue;
    let b = 0;
    while(k - 1 - b >= debut && s[k - 1 - b] === '\\') b++;
    if(b === out.length){ out.push(s.substring(debut, k - b)); debut = k + 1; }
  }
  out.push(s.substring(debut));
  return out.map((c, i) => i ? c.replace(new RegExp('\\\\{' + i + '}\\t', 'g'), '\t') : c);
}
const _encoder = l => l.map((c, i) => {
  const b = '\\'.repeat(i);
  return c.replace(/\t/g, b + '\t') + (i < l.length - 1 ? b + '\t' : '');
}).join('');

// « +/id/TYPE/ÉTAT » → {id, T, S} ; null pour tout autre segment.
function _lire(seg){
  if(!seg.startsWith('+/')) return null;
  const f = []; let debut = 2;
  for(let i = 2; i < seg.length && f.length < 2; i++) if(seg[i] === '/' && seg[i - 1] !== '\\'){ f.push(seg.substring(debut, i)); debut = i + 1; }
  return f.length < 2 ? null : {id: f[0], T: _decoder(f[1]), S: _decoder(seg.substring(debut))};
}
const _ecrire = p => `+/${p.id}/${_encoder(p.T)}/${_encoder(p.S)}`;

// Pièce de VASL Tools → pion à label. Tout autre segment ressort intact.
// sansLV : segment du « No LV » que la carte emporte.
function versLabel(seg, sansLV = ''){
  if(!seg.startsWith('+/') || !/scenarioCardEdit;|notePanel;/.test(seg)) return seg;
  const p = _lire(seg);
  const k = p ? p.T.findIndex(t => PIECES.test(t)) : -1;
  if(k < 0 || p.S.length !== p.T.length) return seg;
  const d = _dessin(p.T[k].split(';')[0], p.S[k], !!sansLV);
  const donnees = _coder(p.T[k] + '\n' + p.S[k]) + (sansLV ? '|' + _coder(sansLV) : '');
  // Le label part de son coin haut gauche : un texte trop long l'allonge
  // vers le bas sans décaler les cases.
  const label = `label;;;10;;0,0,0;c;${-Math.round(d.h / 2)};c;${-Math.round(d.w / 2)};t;l;$pieceName$;Dialog;0;0;${CLE}Texte;;false`;
  p.T.splice(k, 1, label, MARQUE);
  p.S.splice(k, 1, _pourEtat(d.html), donnees);
  return _ecrire(p);
}
const _coder = t => encodeURIComponent(t).replace(/'/g, '%27');
// Pion à label écrit par versLabel → pièce de VASL Tools.
function piece(seg){
  if(!seg.startsWith('+/') || !seg.includes(MARQUE)) return seg;
  const p = _lire(seg);
  const k = p ? p.T.indexOf(MARQUE) : -1;
  if(k < 1 || p.S.length !== p.T.length || !p.T[k - 1].startsWith('label;')) return seg;
  let trait, etat;
  try { [, trait, etat] = decodeURIComponent(p.S[k].split('|')[0]).match(/^([^\n]*)\n([\s\S]*)$/); } catch(e){ return seg; }
  if(!PIECES.test(trait)) return seg;
  p.T.splice(k - 1, 2, trait);
  p.S.splice(k - 1, 2, etat);
  return _ecrire(p);
}

// Place d'une pièce : [carte, x, y], ou null.
function _place(seg){
  const p = _lire(seg), m = p && p.S[p.S.length - 1].match(/^([^;]*);(-?\d+);(-?\d+)(;|\\*$)/);
  return m && !p.T[0].startsWith('stack') ? [m[1], +m[2], +m[3]] : null;
}
const _estSansLV = s => s.startsWith('+/') && s.includes('noLvMarker;');
// Partie entière : la carte emporte « No LV », qui sort aussi de sa pile (une
// pièce invisible s'empilerait avec le pion LV posé là).
function partieVersLabel(segs){
  const lv = segs.find(_estSansLV), carte = lv && segs.findIndex(s => s.startsWith('+/') && s.includes('scenarioCardEdit;'));
  if(!lv || carte < 0) return segs.map(s => versLabel(s));
  const id = lv.split('/')[1], out = [];
  segs.forEach((s, i) => {
    if(s === lv) return;
    if(/^\+\/[^/]+\/stack\//.test(s) && s.split(';').includes(id)){
      const c = s.split(';').filter(x => x !== id);
      if(c.slice(3).some(x => x && !/^@@/.test(x))) out.push(c.join(';'));
      return;
    }
    out.push(versLabel(s, i === carte ? lv : ''));
  });
  return out;
}
// L'inverse. « No LV » revient, sauf si un pion occupe maintenant la zone LV.
function partieVersVaslTools(segs){
  return segs.flatMap(s => {
    const r = piece(s);
    if(r === s) return [s];
    const p = _lire(s), k = p.T.indexOf(MARQUE), code = p.S[k].replace(/\\+$/, '').split('|')[1];
    if(!code) return [r];
    let lv; try { lv = decodeURIComponent(code); } catch(e){ return [r]; }
    const a = _estSansLV(lv) && _place(lv);
    if(!a || segs.some(x => { const b = x !== s && x.startsWith('+/') && _place(x);
      return b && b[0] === a[0] && Math.abs(b[1] - a[1]) < 34 && Math.abs(b[2] - a[2]) < 34; })) return [r];
    return [r, lv];
  });
}

// « $ » appelle une propriété et « / » sépare les champs de la pièce ; pas de
// tabulation ni de contre-oblique dans l'état.
const _pourEtat = h => h.replace(/[\t\r\n]+/g, ' ').replace(/\\/g, '&#92;').replace(/\$/g, '&#36;').replace(/\//g, '\\/');

// ── 3. Dessin : HTML 3.2 de Swing ────────────────────────────────
// Des tableaux emboîtés, sans bordure CSS, dégradé ni position. En « pt »,
// Swing compte un pixel de carte (un « px » en vaut 1,3).
// Une boîte est {w, h, html} ; elle comprend son filet de 1 px de chaque
// côté : deux cases voisines sont séparées de 2 px, comme sur la carte.
const FILET = '#666666';
const _esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const _table = (w, corps, plus = '') => `<table cellspacing="0" cellpadding="0" border="0" width="${w}"${plus}>${corps}</table>`;
const _td = (w, h, corps, plus = '') => `<td width="${w}" height="${h}"${plus}>${corps}</td>`;
const _txt = (t, taille, coul, gras) => `<span style="font-size:${taille}pt;color:${coul}${gras ? ';font-weight:bold' : ''}">${t}</span>`;

function _case(w, h, fond, corps, plus = ' align="center" valign="middle"'){
  return {w: w + 2, h: h + 2, html: _table(w + 2, `<tr><td width="${w + 2}" height="${h + 2}" bgcolor="${FILET}" align="center" valign="middle">`
    + _table(w, `<tr>${_td(w, h, corps, ` bgcolor="${fond}"${plus}`)}</tr>`) + '</td></tr>')};
}
function _colonne(l){
  const w = Math.max(...l.map(b => b.w));
  return {w, h: l.reduce((t, b) => t + b.h, 0),
          html: _table(w, l.map(b => `<tr>${_td(w, b.h, b.html, ' align="left" valign="top"')}</tr>`).join(''))};
}
function _rangee(l){
  const h = Math.max(...l.map(b => b.h)), w = l.reduce((t, b) => t + b.w, 0);
  return {w, h, html: _table(w, `<tr>${l.map(b => _td(b.w, h, b.html, ' align="left" valign="top"')).join('')}</tr>`)};
}

// Texte tenu dans w × h : la police baisse de max à min, puis on coupe.
// Largeur moyenne d'un caractère : 0,6 fois la police (0,7 en gras).
function _tenir(texte, w, h, max, min, gras){
  const t = String(texte || '').replace(/\s+/g, ' ').trim();
  const place = n => Math.floor(w / (n * (gras ? 0.7 : 0.6))) * Math.max(1, Math.floor(h / (n * 1.25)));
  for(let n = max; n >= min; n--) if(t.length <= place(n) * (h < 2 * n * 1.25 ? 1 : 0.88)) return {t, n, coupe: false};
  return {t: t.substring(0, Math.max(1, Math.floor(place(min) * 0.88) - 1)) + '…', n: min, coupe: true};
}
const _tenu = (texte, w, h, max, min, coul, gras) => { const r = _tenir(texte, w, h, max, min, gras); return _txt(_esc(r.t), r.n, coul, gras); };

function _carte(etat, sansLV){
  const s = _vtCarte(_vtChamps(etat));
  // À trois camps, la carte est toujours horizontale et ses cases ont 80 px.
  const trois = s.joueurs === 3;
  const C = trois ? 80 : 68, L = trois ? 220 : 208;   // case, et largeur d'un camp
  const jeton = (t, w = C, h = C) => _case(w, h, '#FFFFFF', _txt(t, t.length > 20 ? 8 : 12, '#777777', true));
  const barre = (t, w, h) => _case(w, h, '#333333', _tenu(t, w - 6, h, 14, 7, '#FFFFFF'));
  const zoneLV = (w, h) => sansLV ? _case(w || C, h || C, '#FFFFFF', _txt('No LV', 14, '#000000', true)) : jeton('LV', w || C, h || C);
  const nation = x => _vtNation(x.code);
  const camp = (x, hb, hi) => {
    const [nom, fond, css] = nation(x), coul = /#fff\b/i.test(css || '') ? '#FFFFFF' : '#000000';
    const c = (t, w) => _case(w, hi, fond, _tenu(t, w - 4, hi, 14, 7, coul, true));
    const a = Math.floor((L - 2) / 2);
    return [barre((x.nom ? x.nom + ': ' : '') + nom, L, hb), _rangee([c('ELR: ' + x.elr, a), c('SAN: ' + x.san, L - 2 - a)])];
  };
  const titre = (h = 206, l = L) => _case(l, h, '#000000',
    `<div align="center">${_tenu(s.id, L - 12, 34, 27, 10, '#FFAD2D', true)}<br>${_tenu(s.nom, L - 12, 84, 23, 10, '#FFFFFF', true)}<br>`
    + `${_tenu(s.date, L - 12, 16, 12, 8, '#FFFFFF')}<br>${_tenu(s.lieu, L - 12, 32, 12, 8, '#FFFFFF')}</div>`);
  let suite = null;                                  // conditions de victoire qui ne tiennent pas
  const vc = (h, l = L) => {
    const r = _tenir('Victory Conditions: ' + s.vc, l - 10, h - 6, 13, 10);
    if(r.coupe) suite = s.vc;
    return _case(l, h, '#FCF3CF', `<div align="left">${_txt('Victory Conditions:', r.n, '#FF0000', true)} ${_txt(_esc(r.t.substring(20)), r.n, '#000000')}</div>`,
      ' align="left" valign="top" style="padding:3pt"');
  };
  const roue = h => jeton('Phase<br>Wheel', 138, h);

  // Tours, puis « END ». Renforts : un bandeau de la couleur du camp.
  const n = parseFloat(String(s.tours).trim()), total = isNaN(n) ? 6 : n;
  const entiers = Math.min(60, Math.floor(total)), demi = total - Math.floor(total) >= 0.4999;
  const lv = _vtTours(s.toursLV), nuit = _vtTours(s.toursNuit);
  const nvr = /^[0-6]$/.test(String(s.nvr).trim()) ? 'NVR: ' + s.nvr : '';
  const renf = s.j.slice(0, s.joueurs).map(x => ({x, t: new Set(String(x.renforts).split(',').map(t => t.trim()))}));
  const tour = (t, sombre, gris, bandes) => {
    const fond = sombre ? '#000000' : gris ? '#C0C0C0' : '#FFFFFF', coul = sombre ? '#FFFFFF' : '#000000';
    const nombre = _txt(t, t === 'END' ? 20 : 26, coul, true);
    if(!bandes.length) return _case(C, C, fond, nombre);
    const hb = 14, reste = C - hb * bandes.length;
    const bande = b => `<tr>${_td(C, hb, _txt(b.t || '&nbsp;', 8, b.c || '#000000', true), ` bgcolor="${b.f}" align="center" valign="middle"`)}</tr>`;
    return _case(C, C, fond, _table(C, (bandes[0].haut ? bande(bandes[0]) : '')
      + `<tr>${_td(C, reste, _txt(t, bandes.length > 1 ? 20 : 24, coul, true), ' align="center" valign="middle"')}</tr>`
      + bandes.slice(bandes[0].haut ? 1 : 0).map(bande).join('')));
  };
  const tours = [];
  for(let i = 1; i <= entiers; i++){
    const bandes = renf.flatMap((r, q) => r.t.has(String(i)) ? [{f: nation(r.x)[1], t: 'Reinf.', haut: q === 0, c: /#fff\b/i.test(nation(r.x)[2] || '') ? '#FFFFFF' : ''}] : []);
    if(nuit.has(i) && nvr) bandes.push({f: '#000000', t: nvr, c: '#FFFFFF'});
    tours.push(tour(String(i), nuit.has(i), lv.has(i), bandes));
  }
  if(demi) tours.push(tour(String(entiers + 1), nuit.has(entiers), lv.has(entiers), [{f: '#FF4444', t: '&frac12;', c: '#FFFFFF'}]));
  tours.push(tour('END', false, false, []));

  const [j1, j2, j3] = s.j;
  let r;
  if(!trois && s.disposition === 'comphorizontal'){
    r = _colonne([_rangee([titre(144), _colonne([...camp(j1, 23, 46), ...camp(j2, 23, 46)]), vc(144), roue(144),
      _colonne([jeton('Compass', C, 71), jeton('WindDir Wind<br>Gusts ECs<br>Weather LV NQ', C, 71)])]), _rangee(tours.slice(0, 9))]);
    r.h = 216; r.w = 840;
  } else if(!trois && /^(comp)?vertical$/.test(s.disposition)){
    const lignes = [titre(), ...camp(j1, 23, 40), ...camp(j2, 23, 40), vc(68)];
    const liste = s.disposition === 'vertical' ? tours : tours.slice(0, 9);
    if(s.disposition === 'vertical'){
      lignes.push(barre('STATUS', L, 28), _rangee([roue(139), _colonne([jeton('Compass'), zoneLV(C, 69)])]),
        _rangee(['NQ', 'Weather', 'Gusts'].map(t => jeton(t))), _rangee(['ECs', 'Wind Dir', 'Wind'].map(t => jeton(t))), barre('TURN TRACK', L, 28));
    } else lignes.push(_rangee([roue(139), _colonne([jeton('Compass'), jeton('WindDir Wind<br>Gusts ECs<br>Weather LV NQ', C, 69)])]));
    for(let i = 0; i < liste.length; i += 3) lignes.push(_rangee(liste.slice(i, i + 3)));
    r = _colonne(lignes);
  } else {
    const n3 = Math.ceil(tours.length / 3), H = trois ? 248 : 214;
    const rangs = [0, 1, 2].map(q => _rangee(tours.slice(q * n3, q * n3 + n3))).filter(l => l.w);
    const piste = _case(trois ? 27 : 25, H, '#333333', _txt('T<br>U<br>R<br>N<br>&nbsp;<br>T<br>R<br>A<br>C<br>K', trois ? 14 : 12, '#FFFFFF'));
    if(trois){
      // Première rangée plus haute de 4 px ; à droite, les phases de chaque camp.
      const phases = (x, autres) => _colonne([_case(529, 20, nation(x)[1], _tenu(nation(x)[0] + ' Force Turn Record', 500, 20, 10, 8, '#000000', true)),
        _rangee(['RPh', 'PFPh', 'MPh', 'DFPh', 'DFPh', 'AFPh', 'RtPh', 'APh', 'CCPh'].map((t, q) =>
          _case(57, 58, q === 3 || q === 4 ? _clair(nation(autres[q - 3])[1]) : '#FFFFFF', _txt(t, 10, '#333333'))))]);
      r = _rangee([titre(H, 235), _colonne([...camp(j1, 24, 58), ...camp(j2, 20, 58), ...camp(j3, 20, 58)]),
        _colonne([_rangee([vc(166, 244), _colonne([_rangee([jeton('Wind', C, 84), jeton('Gusts', C, 84)]), _rangee([jeton('Weather'), jeton('')])])]),
          _rangee(['Compass', 'Wind Dir', 'ECs', 'LV', 'No<br>Quarter'].map(t => t === 'LV' ? zoneLV() : jeton(t)))]), piste, _colonne(rangs),
        _colonne([phases(j1, [j2, j3]), phases(j2, [j3, j1]), phases(j3, [j1, j2])])]);
    } else r = _rangee([titre(H), _colonne([_rangee([_colonne([...camp(j1, 23, 46), ...camp(j2, 23, 46)]), vc(144), roue(144)]),
      _rangee(['Compass', 'Wind Dir', 'Wind', 'Gusts', 'ECs', 'Weather', 'LV', 'NQ'].map(t => t === 'LV' ? zoneLV() : jeton(t)))]), piste, _colonne(rangs)]);
  }
  // Texte entier sous la carte ; h reste celui de la carte seule, qui place
  // les cases sous leurs compteurs.
  if(suite){
    const h = r.h, w = Math.max(r.w, 210), b = _case(w - 2, 20, '#FCF3CF',
      `<div align="left">${_txt('Victory Conditions:', 11, '#FF0000', true)} ${_txt(_esc(suite), 11, '#000000')}</div>`, ' align="left" valign="top" style="padding:3pt"');
    r = Object.assign(_colonne([r, b]), {h});
  }
  return r;
}

// Couleur à mi-chemin du blanc.
const _clair = f => '#' + [1, 3, 5].map(i => Math.round((parseInt(f.substr(i, 2), 16) + 255) / 2).toString(16).padStart(2, '0')).join('');

// Note : titre sur 24 px dans la couleur de la nation, texte dessous.
function _note(etat){
  const c = _vtChamps(etat), nb = (i, d) => { const v = parseInt(c[i], 10); return v > 0 ? v : d; };
  const coul = (x, d) => /^#[0-9a-f]{6}$/i.test(x || '') ? x : d;
  const w = nb(5, 200), h = nb(6, 200), f = coul(c[2], '#333333');
  const texte = _esc(c[1]).replace(/\n/g, '<br>');
  return {w, h, html: _table(w, `<tr><td bgcolor="${FILET}" width="${w}" height="${h}" align="center" valign="middle">` + _table(w - 4,
    `<tr>${_td(w - 4, 22, '&nbsp;' + _tenu(c[0], w - 16, 22, 13, 8, c[3] === 'ss' ? '#FFFFFF' : '#000000', true), ` bgcolor="${f}" align="left" valign="middle"`)}</tr>`
    + `<tr>${_td(w - 4, h - 26, _txt(texte || '&nbsp;', nb(9, 14), '#000000'), ` bgcolor="${coul(c[8], _clair(f))}" align="left" valign="top" style="padding:4pt"`)}</tr>`) + '</td></tr>')};
}

function _dessin(trait, etat, sansLV){
  const d = trait === 'scenarioCardEdit' ? _carte(etat, sansLV) : _note(etat);
  return {w: d.w, h: d.h, html: `<html><body>${d.html}</body></html>`};
}

// ── 4. Branchement ───────────────────────────────────────────────
// Partie ouverte : son auteur a-t-il VASL Tools ? choix : la réponse du
// joueur dans la fenêtre d'export, qui l'emporte.
let _lu = false, _choix = null;
const avecVaslTools = () => _choix === null ? _lu : _choix;
const _concernee = segs => segs.some(s => s.startsWith('+/') && /scenarioCardEdit;|notePanel;/.test(s));

// Segments du fichier → segments de travail, et ce qu'il faut en dire.
function ouvrir(segs){
  const ext = extensions(segs), out = partieVersVaslTools(segs);
  _lu = ext.some(_estVaslTools); _choix = null;
  let message = null;
  // Carte abîmée par un VASL sans l'extension : elle n'a plus que son rôle.
  const concernee = _concernee(out) || out.some(s => s.startsWith('+/') && /;VASLTablesPiece;/.test(s));
  if(ext.length || concernee)
    message = `🧩 Extensions VASL de celui qui a enregistré la partie : ${ext.map(e => e.nom).join(', ') || 'aucune'} — VASL Tools ${_lu ? 'présent' : 'absent'}`
      + (_lu || !concernee ? '' : ' : la carte de scénario sera exportée en pion à label HTML');
  return {segs: out, message};
}
// Segments de travail → segments du fichier (ou commandes d'un log).
function ecrire(segs, vt = avecVaslTools()){
  if(vt) return segs;
  // Sans la ligne de VASL Tools, que VASSAL réclamerait à l'ouverture.
  return partieVersLabel(segs.filter(s => !(s.startsWith('EXT\t') && aVaslTools([s]))));
}
// Champ de la fenêtre d'export ; vide si la partie n'a rien de VASL Tools.
const champ = segs => !_concernee(segs) ? '' : `
      <label class="coche"><input id="svVaslTools" type="checkbox"${avecVaslTools() ? ' checked' : ''}>
        L'adversaire a l'extension VASL Tools</label>
      <p class="fnote">Décoché : la carte de scénario part en pion à label HTML, visible dans tout VASL.</p>`;
function brancher(fenetre, change){
  const c = fenetre.querySelector('#svVaslTools');
  if(c) c.addEventListener('change', () => { _choix = c.checked; change(); });
}

return {extensions, aVaslTools, sansExtensions, versLabel, piece, ouvrir, ecrire, champ, brancher, avecVaslTools};
})();
