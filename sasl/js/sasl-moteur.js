// ═══════════════════════════════════════════════════════════════
// SASL — MOTEUR DE GÉNÉRATION D'UNE MISSION (v1 : FRIENDLY allemand,
// ENEMY Allied Minor polonais, 9/39 ou 10/39)
// Fonctions pures : des paramètres et une source de dés donnent un
// journal (une ligne par jet ou par lecture de table) et un résumé.
// Aucune règle n'est inventée : les tables viennent de
// sasl/donnees/sasl-tables.js ; ce qui n'y est pas est signalé « à saisir ».
//
// Source de dés : {DR(cat) → [a, b], dr(cat) → [d]}. Les catégories sont
// celles de VASL.build.module.SASLDice / ASLDiceBot : « Other » pour un
// jet de génération du joueur, « ENEMY Other » pour un jet sur une table
// ENEMY (voir sasl/analyses/DOUTES.md).
// Étape v1 (ordre de livraison §6.1) : A7 + paramètres de la mission →
// résumé. Cartes, VPO, S? et OB viendront ensuite.
// ═══════════════════════════════════════════════════════════════
const saslMoteur = (() => {
const _T = typeof SASL_TABLES !== 'undefined' ? SASL_TABLES : require('../donnees/sasl-tables.js').SASL_TABLES;
const _ROSTER = typeof SASL_ROSTER !== 'undefined' ? SASL_ROSTER : require('../donnees/sasl-tables.js').SASL_ROSTER;
const _CAMPS = typeof SASL_CAMPS_VASL !== 'undefined' ? SASL_CAMPS_VASL : require('../donnees/sasl-tables.js').SASL_CAMPS_VASL;
// Boards de VASL (boards/v5boardVersions.xml, js/donnees/boards-vasl.js).
const _BOARDS = () => typeof BOARDS_VASL !== 'undefined' ? BOARDS_VASL : require('../../js/donnees/boards-vasl.js');
const _M = typeof SASL_MISSIONS !== 'undefined' ? SASL_MISSIONS : require('../donnees/sasl-tables.js').SASL_MISSIONS;
const _T_CONC = () => typeof SASL_CONCEALMENT !== 'undefined' ? SASL_CONCEALMENT : require('../donnees/sasl-tables.js').SASL_CONCEALMENT;
const _PR = typeof SASL_PONTS_RIVIERE !== 'undefined' ? SASL_PONTS_RIVIERE : require('../donnees/sasl-tables.js').SASL_PONTS_RIVIERE;
// Cours d'eau et ponts d'un hex des boards, lus dans les données LOS de
// VASL (sasl/donnees/sasl-terrain.js, généré par sasl/outils/sasl-terrain.js).
// OB SASL du Chapitre S (sasl/donnees/sasl-ob.js) ; pions VASL de l'OB
// (js/donnees/ob-reference.js, chargé avec les modules de « Depuis un PDF… »).
const _OB = typeof SASL_OB !== 'undefined' ? SASL_OB : require('../donnees/sasl-ob.js');
const _OBREF = () => typeof OB_REF !== 'undefined' ? OB_REF
  : typeof require === 'function' ? require('../../js/donnees/ob-reference.js') : null;
// BPV des MMC et allotissement des SW du Chapter H (js/donnees/dyo-infanterie.js, données ASL de VASLweb).
const _DYO = typeof DYO_INFANTERIE !== 'undefined' ? DYO_INFANTERIE : require('../../js/donnees/dyo-infanterie.js');
// Tables ASL (js/donnees/asl-tables.js) : terrain de saison du mois (B25.5).
const _ASL = () => typeof ASL_TABLES !== 'undefined' ? ASL_TABLES : require('../../js/donnees/asl-tables.js');
// Grille et portée de VASL (js/los-moteur.js).
const _LOSMAP = () => typeof LosMap !== 'undefined' ? LosMap : require('../../js/los-moteur.js').LosMap;
const _TERRAIN = () => typeof SASL_TERRAIN !== 'undefined' ? SASL_TERRAIN : require('../donnees/sasl-terrain.js').SASL_TERRAIN;

// « le3 », « ge11 », « 6-8 », « 4 » → [min, max].
function borne(cle){
  let m;
  if((m = /^le(-?\d+)$/.exec(cle))) return [-Infinity, +m[1]];
  if((m = /^ge(-?\d+)$/.exec(cle))) return [+m[1], Infinity];
  if((m = /^(-?\d+)-(-?\d+)$/.exec(cle))) return [+m[1], +m[2]];
  if(/^-?\d+$/.test(cle)) return [+cle, +cle];
  throw new Error('borne de table illisible : ' + cle);
}
// La ligne d'une table [[clé, valeur]…] qui contient v ; null si aucune.
function ligne(rows, v){
  for(const [k, x] of rows){ const [a, b] = borne(k); if(v >= a && v <= b) return {cle: k, valeur: x}; }
  return null;
}

// « 9/39 » → 1939 * 12 + 9 (mois comparables).
function mois(d){
  const m = /^(\d{1,2})\/(\d{2})$/.exec(d || '');
  return m ? (1900 + +m[2]) * 12 + +m[1] : null;
}

const POSTURES = {offense: 'FRIENDLY on Offense', defense: 'FRIENDLY on Defense'};
const NATIONALITES = {German: 'German', Poland: 'Allied Minor'};  // nationalité → ligne ELR
const DATES_V1 = ['9/39', '10/39'];

// ── Le journal : une entrée par jet ou par lecture.
// suivi(e) : appelé pour chaque ligne une fois complète, juste avant le
// jet suivant (le chat alterne ainsi jet et décision).
function _journal(suivi, lignes = []){
  let emises = lignes.length;
  return {
    lignes,
    vider(){ while(emises < lignes.length){ const e = lignes[emises++]; if(suivi) suivi(e); } },
    ajouter(e){
      const x = Object.assign({n: lignes.length + 1, etape: '', regle: '', table: '', de: '—', cat: '',
                               bruts: [], drm: 0, drmOrigine: '', final: null, resultat: '', effet: ''}, e);
      lignes.push(x);
      return x;
    }
  };
}

// Un jet : DR (2 dés) ou dr (1 dé), drm compris.
function _jet(des, type, cat, drm = 0){
  const b = type === 'DR' ? des.DR(cat) : des.dr(cat);
  const v = b.map(Number);
  if(v.length !== (type === 'DR' ? 2 : 1) || v.some(x => !(x >= 1 && x <= 6) || x !== Math.floor(x)))
    throw new Error(`dés invalides pour un ${type} : ${b.join(',')}`);
  return {bruts: v, final: v.reduce((s, x) => s + x, 0) + drm};
}
const _plage = (cle) => cle.replace(/^le(-?\d+)$/, '≤$1').replace(/^ge(-?\d+)$/, '≥$1');

// ── Étape 1 : choix de la mission (S12.2, A7).
function choisirMission(p, des, J){
  const col = _T.A7[p.posture];
  const nomCol = p.posture === 'offense' ? 'A7 Off.' : 'A7 Déf.';
  for(let essai = 0; essai < 50; essai++){
    const j = _jet(des, 'DR', 'Other');
    const l = ligne(col, j.final);
    const e = J.ajouter({etape: `Choix mission (${p.posture === 'offense' ? 'Off.' : 'Déf.'})`, regle: '12.2',
      table: nomCol, de: 'DR', cat: 'Other', bruts: j.bruts, final: j.final});
    if(l.valeur.sous){
      e.resultat = l.valeur.sous.map(([k, m]) => `${k} ${_T.MISSIONS[m]}`).join(' / ');
      e.effet = '→ jet suivant';
      const s = _jet(des, 'dr', 'Other');
      const ls = ligne(l.valeur.sous, s.final);
      const m = ls.valeur;
      J.ajouter({etape: 'Choix mission (sous-dr)', regle: '12.2', table: `A7 [${ls.cle}]`, de: 'dr', cat: 'Other',
        bruts: s.bruts, final: s.final, resultat: `${_T.MISSIONS[m]} (${m})`, effet: `Mission ${m}`});
      return m;
    }
    const m = l.valeur.m;
    e.resultat = `${_T.MISSIONS[m]} (${m})`;
    if(l.valeur.relance === 'humanWave' && !_T.A7.humanWave.nationalites.includes(p.enemy)){
      e.effet = `relance : Human Wave impossible contre ${p.enemy === 'Poland' ? 'la Pologne' : p.enemy} (ENEMY ni russe, ni chinois, ni japonais)`;
      e.relance = true;
      continue;
    }
    e.effet = `Mission ${m}`;
    return m;
  }
  throw new Error('A7 : trop de relances');
}

// ── Étape 2 : paramètres de la mission (S12.3, 12.4, tables de la mission).
const PARAMS = [
  ['enemySAN', 'ENEMY SAN', 'ENEMY Other', v => `SAN ${v}`],
  ['friendlySAN', 'FRIENDLY SAN', 'Other', v => `SAN ${v}`],
  ['enemyAC', 'ENEMY AC#', 'ENEMY Other', v => `AC# ${v}`],
  ['enemyRE', 'ENEMY RE Numbers', 'ENEMY Other', v => `RE ${v}`],
  ['friendlyRE', 'FRIENDLY RE Numbers', 'Other', v => `RE ${v}`],
  // Capacité du camp ENEMY : les RE « Boobytrap! » frappent une unité
  // FRIENDLY (décision de Pierre, 13/12/2026, d'après les RE et B28.9).
  ['boobytrap', 'Boobytrap Level', 'ENEMY Other', v => v === null ? 'aucun' : `Level ${v}`]
];

function parametresMission(mis, p, des, J, R){
  for(const [cle, nom, cat, txt] of PARAMS){
    const t = mis.tables && mis.tables[cle];
    if(!t){
      // Pas de table Boobytrap Level dans la mission : pas de piège.
      const bt = cle === 'boobytrap';
      J.ajouter({etape: nom, regle: '12.32', table: `Mission ${mis.id}`, resultat: bt ? 'aucun' : 'table absente de la mission',
        effet: bt ? 'pas de table Boobytrap Level dans la mission' : 'à vérifier'});
      R[cle] = bt ? null : undefined;
      continue;
    }
    const j = _jet(des, t.die, cat);
    const l = ligne(t.rows, j.final);
    if(!l) throw new Error(`Mission ${mis.id}, ${nom} : aucune ligne pour ${j.final}`);
    R[cle] = l.valeur;
    J.ajouter({etape: nom, regle: '12.32', table: `Mission ${mis.id} [${_plage(l.cle)}]`, de: t.die, cat,
      bruts: j.bruts, final: j.final, resultat: txt(l.valeur)});
  }
}

// ELR (12.4) : lecture de table, sans dé.
function elr(nat, date){
  const lig = _T.ELR[NATIONALITES[nat] || nat];
  if(!lig) return null;
  const d = mois(date);
  for(const x of lig)
    if((!x.de || d >= mois(x.de)) && (!x.a || d <= mois(x.a))) return x.elr;
  return null;
}

// ── La génération entière (étapes v1).
//   p : {friendly: 'German', enemy: 'Poland', date: '9/39', posture: 'offense' | 'defense' | 'hasard',
//        missionImposee: n | null (mode test : saute A7)}
function genererMission(p, desSource, suivi){
  p = Object.assign({friendly: 'German', enemy: 'Poland', date: '9/39', posture: 'hasard', missionImposee: null}, p);
  if(!DATES_V1.includes(p.date)) throw new Error('date hors v1 : ' + p.date);
  if(!['offense', 'defense', 'hasard'].includes(p.posture)) throw new Error('posture inconnue : ' + p.posture);
  const J = _journal(suivi);
  const des = {DR: c => (J.vider(), desSource.DR(c)), dr: c => (J.vider(), desSource.dr(c)),
               chit: (c, restantes) => {
                 J.vider();
                 if(!desSource.chit) throw new Error('aucune source pour tirer un Letter Chit');
                 return desSource.chit(c, restantes);
               }};
  try { return _generer(p, des, J); } finally { J.vider(); }
}
function _generer(p, des, J){
  const R = {friendly: p.friendly, enemy: p.enemy, date: p.date, aSaisir: []};
  p.postureDemandee = p.posture;
  let posture = p.posture;
  if(posture === 'hasard'){
    // Tirage au sort du joueur, hors règle : dr 1-3 Offense, 4-6 Defense.
    const j = _jet(des, 'dr', 'Other');
    posture = j.final <= 3 ? 'offense' : 'defense';
    J.ajouter({etape: 'Posture (au hasard)', regle: '12.2, choix du joueur', table: 'dr 1-3 Off. / 4-6 Déf.',
      de: 'dr', cat: 'Other', bruts: j.bruts, final: j.final, resultat: POSTURES[posture]});
  }
  p.posture = posture;
  R.posture = POSTURES[posture];

  let m;
  if(p.missionImposee){
    m = +p.missionImposee;
    J.ajouter({etape: 'Choix mission', regle: '12.2', table: 'mode test', resultat: `${_T.MISSIONS[m]} (${m})`,
      effet: 'mission imposée : A7 non tiré'});
  } else m = choisirMission(p, des, J);
  R.mission = m;
  R.nom = _T.MISSIONS[m];

  // 12.21 Partisan possible : FRIENDLY allemand et 1942-44 seulement.
  const an = Math.floor(mois(p.date) / 12);
  const partisanPossible = p.friendly === 'German' && an >= 1942 && an <= 1944;
  if(!partisanPossible)
    J.ajouter({etape: 'Partisan possible', regle: '12.21', table: '—', resultat: 'sans objet',
      effet: `FRIENDLY ${p.friendly} en ${p.date} : aucun jet`});

  const mis = _M[m];
  R.transcrite = !!mis;
  if(!mis){
    J.ajouter({etape: 'Paramètres de la mission', regle: '12.3', table: `Mission ${m}`,
      resultat: 'mission non transcrite', effet: 'à saisir depuis le livret (sasl/donnees/sasl-tables.js)'});
    R.aSaisir.push(`Mission ${m} (${R.nom}) : section MISSION TABLES non transcrite`);
  } else {
    R.attitude = mis.attitude; R.attitudeNote = mis.attitudeNote; R.note = mis.note;
    parametresMission(mis, p, des, J, R);
    R.mapboards = mis.mapboards; R.vpo = mis.vpo; R.suspects = mis.suspects; R.sequence = mis.sequence;
    R.end = mis.end; R.vp = mis.vp; R.msr = mis.msr; R.source = mis.source;
  }
  // ELR : lectures de table.
  for(const [camp, nat] of [['FRIENDLY', p.friendly], ['ENEMY', p.enemy]]){
    const v = elr(nat, p.date);
    R['elr' + camp] = v;
    J.ajouter({etape: `ELR ${camp}`, regle: '12.4', table: `Chapter H (${NATIONALITES[nat] || nat})`,
      resultat: v === null ? 'non saisi' : `ELR ${v}`, effet: v === null ? 'à saisir' : ''});
  }
  // Étape 3 : les boards (S13, A8, A9).
  if(mis && mis.mapboards){
    tirerBoards(mis, des, J, R, p.boardsVASL || _BOARDS(), p.choixA8);
    tirerEau(des, J, R, p.terrainBoards || _TERRAIN());
    // VPO (S14.1 : à la pose de chaque board).
    tirerVPO(mis, des, J, R);
  }
  // Météo (E3) puis EC (B25.5), avant la pose et les achats.
  if(mis) tirerMeteo(p, des, J, R);
  // OB FRIENDLY (S15.1 → compagnie S18.5, choix de Pierre).
  if(mis) obFriendly(p, des, J, R);
  // S? (S4.1), après l'OB (S15.1).
  if(mis && mis.suspects && R.boards) tirerSuspects(mis, des, J, R);
  // Vent (B25.63, B25.64), après la pose.
  if(mis) tirerVent(des, J, R);
  if(mis) R.aSaisir.push('S12.3 (ce que SASL ajoute à la météo, à l\'EC et au vent : ordre, DRM ou valeurs de la mission) : '
    + 'non transcrit — tables de l\'eASLRB seules');
  return {params: p, journal: J.lignes, resume: R};
}

// ── Météo, EC, vent : tables de l'eASLRB (js/donnees/asl-tables.js), en
// attendant S12.3 (fiche de Pierre du 20/12/2026).
// 1. Météo (E3, DR), une fois, avant la pose et les achats ; colonne de la
//    saison du mois ; « Snow* » : mars et novembre seulement, sinon Overcast.
//    Fog/Mist : dr E3.3 (Mist ou Fog), et EC Moist d'office, sans jet.
// 2. EC (B25.5, dr + drm du mois). La météo l'emporte : un EC Snow ou Mud
//    sans la météo correspondante n'active pas ces règles ; seul le DRM EC
//    s'applique.
// 3. Vent après la pose : force (B25.63, dr), puis direction (B25.64, dr)
//    si Mild Breeze ou Heavy Winds.
function tirerMeteo(p, des, J, R){
  const A = _ASL(), m = mois(p.date) % 12 || 12;
  const col = A.E3.saisons.findIndex(s => {
    const [a, b] = s.split('-').map(Number);
    return a <= b ? m >= a && m <= b : m >= a || m <= b;
  });
  const jm = _jet(des, 'DR', 'Other');
  let meteo = A.E3[jm.final][col], effet = '';
  if(meteo === 'Snow*'){
    meteo = m === 3 || m === 11 ? 'Snow' : 'Overcast';
    effet = 'Snow* : mars et novembre seulement, sinon Overcast';
  }
  if(/Gusty/.test(meteo)) effet = 'rafales sur DR ≥ 10 (E3.4)';
  J.ajouter({etape: 'Météo', regle: 'E3', table: `E3 [${A.E3.saisons[col]}]`, de: 'DR', cat: 'Other',
    bruts: jm.bruts, final: jm.final, resultat: meteo, effet});
  R.meteo = {meteo, brume: null};
  if(meteo === 'Fog/Mist'){
    const jf = _jet(des, 'dr', 'Other');
    const lf = ligne(A.E3_3.lignes, jf.final);
    R.meteo.brume = lf.valeur;
    J.ajouter({etape: 'Fog/Mist', regle: 'E3.3', table: `E3.3 [${_plage(lf.cle)}]`, de: 'dr', cat: 'Other',
      bruts: jf.bruts, final: jf.final, resultat: lf.valeur, effet: `EC ${A.E3_3.ec} d'office`});
    const e = A.B25_5.lignes.find(x => x[1] === A.E3_3.ec);
    R.meteo.ec = e[1]; R.meteo.ecDrm = e[2];
    J.ajouter({etape: 'EC', regle: 'B25.5, E3.3', table: '—', resultat: `${e[1]} (EC DRM ${_signe(e[2])})`, effet: 'Fog/Mist : sans jet'});
    if(lf.valeur === 'Fog') R.aSaisir.push('Fog : niveau (E3.31) et densité (E3.311) non tirés, en attendant S12.3');
    return;
  }
  if(meteo === 'Snow') R.aSaisir.push('Météo Snow : DYO Snow Chart (E3.7) non tiré, en attendant S12.3');
  const drm = A.B25_5.drmMois[m] || 0;
  const je = _jet(des, 'dr', 'Other', drm);
  const le = ligne(A.B25_5.lignes.map(([k, ec, d]) => [k, [ec, d]]), je.final);
  const [ec, ecDrm] = le.valeur;
  R.meteo.ec = ec; R.meteo.ecDrm = ecDrm;
  const inactif = ec === 'Snow' && !/Snow/.test(meteo) || ec === 'Mud' && !/Mud/.test(meteo);
  J.ajouter({etape: 'EC', regle: 'B25.5', table: `B25.5 [${_plage(le.cle)}]`, de: 'dr', cat: 'Other',
    bruts: je.bruts, drm, drmOrigine: 'mois (Scenario Aid Card)', final: je.final, resultat: `${ec} (EC DRM ${_signe(ecDrm)})`,
    effet: inactif ? `météo ${meteo} : règles ${ec} non actives, seul le DRM EC s'applique` : ''});
  R.meteo.ecActif = !inactif;
}
function tirerVent(des, J, R){
  const A = _ASL();
  const jf = _jet(des, 'dr', 'Other');
  const lf = ligne(A.B25_63.lignes, jf.final);
  R.vent = {force: lf.valeur, direction: null};
  J.ajouter({etape: 'Force du vent', regle: 'B25.63', table: `B25.63 [${_plage(lf.cle)}]`, de: 'dr', cat: 'Other',
    bruts: jf.bruts, final: jf.final, resultat: lf.valeur});
  if(!A.B25_64.si.includes(lf.valeur)) return;
  const jd = _jet(des, 'dr', 'Other');
  R.vent.direction = jd.final;
  J.ajouter({etape: 'Direction du vent', regle: 'B25.64', table: 'dr → direction (B.8)', de: 'dr', cat: 'Other',
    bruts: jd.bruts, final: jd.final, resultat: `vers la direction ${jd.final} (B.8)`, effet: 'pion Wind Direction à poser'});
  R.aSaisir.push(`Vent : pion Wind Direction à poser, soufflant vers la direction ${jd.final} (B.8)`);
}
const _signe = n => (n > 0 ? '+' : '') + n;

// ── Cours d'eau et ponts des boards tirés (13.4, 13.5, 13.6, 14.12).
// Pour chaque board, dans l'ordre du tirage : 13.4 (lecture), 13.5 (un
// A9c puis, si intact, un A9d par pont d'un hex), 13.6 (A9a puis un A9b
// par pont de rivière). Les hexes viennent des données LOS de VASL.
const _typeBoard = numero => (/^([cvw])/.exec(String(numero)) || [])[1] || null;
function tirerEau(des, J, R, terrain){
  R.eau = [];
  const reseau = R.reseau || null;
  const riv = _T.A9a.boards.map(nomBoardVASL);
  for(const b of R.boards){
    const t = terrain[b.nom];
    const E = {board: b.nom, cours: [], ponts: [], riviere: null};
    R.eau.push(E);
    if(!t){
      J.ajouter({etape: `Board ${b.nom} cours d'eau et ponts`, regle: '13.4-13.6', table: '—',
        resultat: 'terrain du board non lu', effet: 'à saisir (sasl/outils/sasl-terrain.js)'});
      R.aSaisir.push(`Board ${b.nom} : cours d'eau et ponts (13.4-13.6) à relever sur le board`);
      continue;
    }
    // 13.4 : profondeur (B20.4) et courant (B21.121-.122), direction au
    // hasard. Ni ces règles ni la façon de tirer la direction ne sont
    // transcrites : à saisir.
    const estRiv = riv.includes(b.nom);
    if(t.cours.length || estRiv){
      E.cours = t.cours.slice();
      const quoi = [t.cours.length ? `cours d'eau ${t.cours[0]}…${t.cours[t.cours.length - 1]} (${t.cours.length} hexes)` : '',
                    estRiv ? 'rivière (13.6)' : ''].filter(Boolean).join(', ');
      J.ajouter({etape: `Board ${b.nom} cours d'eau`, regle: '13.4', table: 'données LOS de VASL', resultat: quoi,
        effet: 'profondeur et courant (B20.4, B21.121-.122), direction du courant au hasard : à saisir'});
      R.aSaisir.push(`Board ${b.nom} : profondeur et courant de ${quoi} (13.4 : B20.4, B21.121-.122 ; direction au hasard)`);
    }
    // 13.5 : ponts d'un hex.
    const tb = _typeBoard(b.numero);
    const drmD = tb === 'v' ? -1 : tb === 'c' ? -2 : 0;
    for(const pt of t.ponts){
      const P = {hex: pt.hex, sur: pt.sur};
      E.ponts.push(P);
      // 13.2311 : un pont d'un hex du Road Network est intact d'office.
      if(reseau && reseau.ponts.some(x => !x.riviere && x.board === b.nom && x.hexes[0] === pt.hex)){
        P.intact = true; P.reseau = true;
        J.ajouter({etape: `Pont ${b.nom} ${pt.hex}`, regle: '13.2311', table: '—', resultat: 'intact',
          effet: `pont d'un hex sur ${pt.sur || '?'}, sur le Road Network : intact d'office, sans A9c`});
      } else {
        const jc = _jet(des, 'dr', 'Other');
        const lc = ligne(_T.A9c.lignes, jc.final);
        P.intact = lc.cle === 'le4';
        J.ajouter({etape: `Pont ${b.nom} ${pt.hex}`, regle: '13.5', table: `A9c [${_plage(lc.cle)}]`, de: 'dr', cat: 'Other',
          bruts: jc.bruts, final: jc.final, resultat: lc.valeur,
          effet: `pont d'un hex sur ${pt.sur || '?'}` + (reseau ? ' (hors Road Network)' : ` ; s'il est sur le Road Network : intact d'office (13.2311)`)});
      }
      if(!P.intact) continue;
      const jd = _jet(des, 'dr', 'Other', drmD);
      const ld = ligne(_T.A9d.lignes, jd.final);
      P.type = ld.valeur;
      J.ajouter({etape: `Pont ${b.nom} ${pt.hex} type`, regle: '13.5', table: `A9d [${_plage(ld.cle)}]`, de: 'dr', cat: 'Other',
        bruts: jd.bruts, drm: drmD, drmOrigine: drmD ? `board ${tb}` : '', final: jd.final, resultat: ld.valeur});
    }
    if(t.ponts.length && !reseau && (R.mapboards || {}).roadNetwork) R.aSaisir.push(`Board ${b.nom} : ponts d'un hex sur le Road Network intacts d'office (13.2311), à vérifier`);
    // 13.6 : board de rivière.
    if(!estRiv) continue;
    const mbR = R.mapboards || {};
    if(mbR.riviere === 'sans pont'){
      E.riviere = {ponts: []};
      J.ajouter({etape: `Board ${b.nom} ponts de rivière`, regle: '13.6 (mission)', table: '—', resultat: 'aucun pont',
        effet: `Mission ${R.mission} : S13.6 NA, rivière Deep d'office`});
      continue;
    }
    if(mbR.pontMission){
      // Mission 13, MSR 2 : un seul pont de plusieurs hexes, de type imposé,
      // dans la rangée que donne un dr selon le board.
      const pm = mbR.pontMission;
      const j = _jet(des, 'dr', 'Other');
      const l = ligne(pm.table, j.final);
      const r = l.valeur[b.nom];
      const vasl = (_PR[b.nom] || {})[r] || null;
      E.riviere = {ponts: [{rangee: r, type: pm.type, vasl}]};
      J.ajouter({etape: `Board ${b.nom} pont de rivière`, regle: 'MSR 2 (mission)', table: `Mission ${R.mission} [${_plage(l.cle)}]`, de: 'dr', cat: 'Other',
        bruts: j.bruts, final: j.final, resultat: `rangée ${r}, ${pm.type}` + (vasl ? ` ${vasl.hexes}` : ''),
        effet: vasl ? 'A9a/A9b remplacés par la MSR 2' : `aucun overlay VASL de pont en rangée ${r} : à poser à la main`});
      if(!vasl) R.aSaisir.push(`Board ${b.nom} : pont de rivière rangée ${r} (${pm.type}, MSR 2) à poser à la main`);
      continue;
    }
    let rangees;
    E.riviere = {ponts: []};
    if(reseau && reseau.colonnes[b.nom]){
      // 13.2311 : le pont de rivière du Road Network existe d'office, sans A9a.
      rangees = reseau.colonnes[b.nom];
      J.ajouter({etape: `Board ${b.nom} ponts de rivière`, regle: '13.2311', table: '—', resultat: 'rangée ' + rangees.join(' et '),
        effet: "pont de plusieurs hexes d'office le long du Road Network, sans A9a"});
    } else {
      const ja = _jet(des, 'dr', 'Other');
      const la = ligne(_T.A9a.lignes, ja.final);
      rangees = la.cle === 'ge5' ? [] : la.valeur.split(' et ').map(x => x.endsWith('*') ? _T.A9a.etoile[String(+b.nom)] : x);
      J.ajouter({etape: `Board ${b.nom} ponts de rivière`, regle: '13.6', table: `A9a [${_plage(la.cle)}]`, de: 'dr', cat: 'Other',
        bruts: ja.bruts, final: ja.final, resultat: rangees.length ? 'rangée ' + rangees.join(' et ') : la.valeur});
    }
    for(const r of rangees){
      const vasl = (_PR[b.nom] || {})[r] || null;
      // Sans overlay VASL, la longueur du pont du Road Network : hexes de
      // rivière de la rangée et une rive de chaque côté (estimation).
      const pr = !vasl && reseau ? reseau.ponts.find(x => x.riviere && x.board === b.nom && x.col === r) : null;
      const lg = vasl ? vasl.longueur : pr ? pr.hexes.length : null;
      const drm = lg ? -Math.floor(lg / 3) : 0;
      const jb = _jet(des, 'dr', 'Other', drm);
      const lb = ligne(_T.A9b.lignes, jb.final);
      const P = {rangee: r, type: lb.valeur, vasl};
      E.riviere.ponts.push(P);
      const effets = [];
      if(pr){
        effets.push(`aucun overlay VASL : longueur estimée ${pr.hexes[0]}-${pr.hexes[pr.hexes.length - 1]} ; pont à poser à la main`);
        R.aSaisir.push(`Board ${b.nom} : pont de rivière du Road Network ${pr.hexes[0]}-${pr.hexes[pr.hexes.length - 1]} (${lb.valeur}, longueur estimée) à poser à la main`);
      } else if(!vasl){
        effets.push(`aucun overlay VASL de pont en rangée ${r} : longueur inconnue, drm de longueur non appliqué ; pont à poser à la main`);
        R.aSaisir.push(`Board ${b.nom} : pont de rivière rangée ${r} (${lb.valeur}, sans drm de longueur) à poser à la main`);
      }
      // 14.12 : un pont intact de plusieurs hexes = premier VPO du board.
      if(lg && lg > 1) effets.push(R.vpo ? 'premier VPO du board (14.12)' : '14.12 sans objet : mission sans VPO');
      J.ajouter({etape: `Board ${b.nom} pont rangée ${r}`, regle: '13.6', table: `A9b [${_plage(lb.cle)}]`, de: 'dr', cat: 'Other',
        bruts: jb.bruts, drm, drmOrigine: drm ? `${lg} hexes (${vasl ? vasl.hexes : 'estimés'}), FRD` : '', final: jb.final,
        resultat: lb.valeur + (vasl ? ` ${vasl.hexes}` : ''), effet: effets.join(' ; ')});
    }
  }
}

// ── OB FRIENDLY. S15.1 demande un achat de 130 BPV (Chapter H) ; les BPV
// ne sont pas saisis : sur décision de Pierre, la compagnie S18.5 de la
// nationalité et de la date tient lieu d'OB, leaders tirés sur 17.81/18.3.
// « AAAA-MM » → mois comparable à mois('M/AA').
const _moisISO = t => { const m = /^(\d{4})-(\d{2})$/.exec(t); return m ? +m[1] * 12 + +m[2] : null; };
// Période d'un drm de sasl-ob.js : « 1939-1942 », « 1944-08-1945 »,
// « 1941-1942-09 », « 1945 », « avant 1943-08 », « 1939 ou 1942 ».
function dansPeriode(spec, date){
  const d = mois(date);
  let m;
  if((m = /^avant (\d{4})-(\d{2})$/.exec(spec))) return d < +m[1] * 12 + +m[2];
  if((m = /^(\d{4}) ou (\d{4})$/.exec(spec))) return [+m[1], +m[2]].includes(Math.floor((d - 1) / 12));
  const t = spec.split('-');
  let de, a;
  if(t.length === 1){ de = [t[0], 1]; a = [t[0], 12]; }
  else if(t.length === 2 && t[1].length === 4){ de = [t[0], 1]; a = [t[1], 12]; }
  else if(t.length === 2){ de = a = [t[0], t[1]]; }
  else if(t.length === 3 && t[1].length === 2){ de = [t[0], t[1]]; a = [t[2], 12]; }
  else if(t.length === 3){ de = [t[0], 1]; a = [t[1], t[2]]; }
  else if(t.length === 4){ de = [t[0], t[1]]; a = [t[2], t[3]]; }
  else throw new Error('période illisible : ' + spec);
  return d >= +de[0] * 12 + +de[1] && d <= +a[0] * 12 + +a[1];
}
// Squads « 1st Line » de chaque nationalité (aucun drm de Majority Squad
// Type, 17.81) : seulement ceux des compagnies de S18.5 utilisées en v1.
const _PREMIERE_LIGNE = {German: ['4-6-7']};
// p.ob : {mode: 'achat', achat: [{unite, n}]} (S15.1, défaut de VASLweb
// quand le joueur a fait un achat) ou {mode: 'compagnie'} (S18.5). Sans
// p.ob : la compagnie, comme les journaux de la version 4.
function obFriendly(p, des, J, R){
  if(p.ob && p.ob.mode === 'achat') return achatOB(p, des, J, R);
  const nat = p.friendly, d = mois(p.date);
  const c = (_OB.compagnies[nat] || []).find(x => d >= _moisISO(x.de) && d <= _moisISO(x.a));
  if(!c){
    J.ajouter({etape: 'OB FRIENDLY', regle: 'S15.1', table: '—', resultat: 'aucune compagnie S18.5 à cette date',
      effet: 'à saisir (achat de 130 BPV, Chapter H)'});
    R.aSaisir.push(`OB FRIENDLY ${nat} : achat de ${_OB.achatHorsCampagne.bpv} BPV (S15.1) — BPV du Chapter H non saisis`);
    return;
  }
  R.ob = {nationalite: nat, nom: c.nom, source: c.source, de: c.de, a: c.a, us: c.us ? c.us[0] : null, unites: [], leaders: []};
  J.ajouter({etape: 'OB FRIENDLY', regle: 'S18.5 (au lieu de S15.1)', table: `${c.nom} ${c.de}…${c.a}`,
    resultat: c.unites.map(([u, n]) => `${n} × ${u}`).join(', '),
    effet: `choix de Pierre : la compagnie S18.5 remplace l'achat de ${_OB.achatHorsCampagne.bpv} BPV (S15.1), faute des BPV du Chapter H`});
  // Leaders : un dr par leader de l'OB (17.81, 18.3). La relance de 18.3
  // (« leader absent du stock de pions ») vaut pour les pions physiques :
  // sans objet dans VASL (décision de Pierre). Un pion que VASL n'aurait
  // pas est signalé à la pose (piecesOB → manque).
  const L = _OB.leader;
  const drms = (L.drm[nat] || []).filter(x => dansPeriode(x.date, p.date));
  const majo = c.unites.filter(([u]) => /^\d-\d-\d$/.test(u)).sort((x, y) => y[1] - x[1])[0];
  const premiere = majo && (_PREMIERE_LIGNE[nat] || []).includes(majo[0]);
  const drm = drms.reduce((t, x) => t + x.drm, 0);
  const orig = drms.map(x => `${nat} ${x.date}`).concat(premiere ? [] : ['Majority Squad Type à vérifier']).join(', ');
  const nL = (c.unites.find(([u]) => u === 'Leader') || [0, 0])[1];
  for(let i = 1; i <= nL; i++){
    const j = _jet(des, 'dr', 'Other', drm);
    const l = ligne(L.lignes, j.final);
    J.ajouter({etape: `Leader ${i}`, regle: 'S17.81, 18.3', table: `Company Leader Type [${_plage(l.cle)}]`,
      de: 'dr', cat: 'Other', bruts: j.bruts, drm, drmOrigine: orig, final: j.final, resultat: l.valeur,
      effet: premiere ? '' : `Majority Squad Type (${majo ? majo[0] : '?'}) : drm non déterminé`});
    R.ob.leaders.push(l.valeur);
  }
  for(const [u, n] of c.unites) if(u !== 'Leader') R.ob.unites.push({unite: u, n});
  const sw = _OB.swTeam;
  const teams = R.ob.unites.filter(x => sw.pions.includes(x.unite)).reduce((t, x) => t + x.n, 0);
  if(teams) J.ajouter({etape: 'OB FRIENDLY SW Teams', regle: 'S17.14, 17.141', table: '—',
    resultat: `${teams} SW Team(s) (${sw.pions.join(' / ')})`, effet: `servants des ${sw.armes.join(', ')} de l'OB`});
}
// ── S15.1 : achat de 130 BPV de MMC d'infanterie (Chapter H, DYO).
// Coût (H1.211) : BPV × nombre, sans option (ni AE, Sapper, Commando, MOL).
// Équivalent squads (H1.74), SW (H1.83, FRD : exemple de H1.83), nombre
// de leaders (H1.8-.82) et US# (A1.6).
function coutAchat(nat, achat){
  const D = _DYO[nat];
  if(!D) throw new Error(`pas de BPV d'infanterie pour ${nat}`);
  const lignes = [], erreurs = [];
  let total = 0;
  const parUnite = new Map();
  for(const {unite, n} of achat || []){
    if(!(n > 0)) continue;
    parUnite.set(unite, (parUnite.get(unite) || 0) + n);
  }
  for(const [unite, n] of parUnite){
    const sq = D.squads.find(x => x.squad === unite), hs = D.squads.find(x => x.hs === unite);
    if(!sq && !hs){ erreurs.push(`${unite} : pas un MMC ${nat} de la table`); continue; }
    const bpv = sq ? sq.bpv : hs.bpvHS, classe = (sq || hs).classe;
    if(sq && n > _DYO.regles.maxParType) erreurs.push(`${unite} : ${n} > ${_DYO.regles.maxParType} (H1.11)`);
    if(!sq && n > _DYO.regles.maxHSParType) erreurs.push(`${unite} : au plus ${_DYO.regles.maxHSParType} HS par type (H1.212)`);
    lignes.push({unite, n, bpv, classe, hs: !sq, cout: bpv * n});
    total += bpv * n;
  }
  return {lignes, total, erreurs};
}
function equivalentSquads(lignes){
  const E = _DYO.regles.equivalence, parClasse = {};
  for(const l of lignes) if(!l.hs) parClasse[l.classe] = (parClasse[l.classe] || 0) + l.n;
  let eq = 0;
  for(const [c, n] of Object.entries(parClasse)){
    const [num, den, arr] = E[c];
    const v = n * num / den;
    eq += arr === 'FRD' ? Math.floor(v) : arr === 'FRU' ? Math.ceil(v) : v;
  }
  return eq;
}
function achatOB(p, des, J, R){
  const nat = p.friendly, max = _OB.achatHorsCampagne.bpv;
  const c = coutAchat(nat, p.ob.achat);
  if(!c.lignes.length){
    J.ajouter({etape: 'OB FRIENDLY', regle: 'S15.1', table: '—', resultat: 'aucun achat', effet: 'à saisir'});
    R.aSaisir.push(`OB FRIENDLY : achat de ${max} BPV de MMC d'infanterie (S15.1) à faire dans le panneau`);
    return;
  }
  if(c.total > max) c.erreurs.push(`${c.total} BPV dépensés > ${max} (S15.1)`);
  if(c.erreurs.length) throw new Error('achat de l\'OB : ' + c.erreurs.join(' ; '));
  const eq = equivalentSquads(c.lignes);
  R.ob = {mode: 'achat', nationalite: nat, nom: `Achat DYO (${max} BPV)`, source: 'S15.1, H1.2-.29',
          depense: c.total, bpv: max, equivalent: eq, unites: c.lignes.map(l => ({unite: l.unite, n: l.n})), leaders: []};
  J.ajouter({etape: 'OB FRIENDLY', regle: 'S15.1, H1.2-.211', table: 'National Capabilities Chart (BPV)',
    resultat: c.lignes.map(l => `${l.n} × ${l.unite} (${l.bpv})`).join(', '),
    effet: `${c.total} BPV sur ${max}` + (c.total < max ? ` ; ${max - c.total} non dépensés` : '')});
  J.ajouter({etape: 'OB FRIENDLY Équivalent squads', regle: 'H1.74', table: 'élite × 4/3 FRD, ligne × 1, conscrit × 2/3 FRU',
    resultat: String(eq), effet: 'HS non comptés (H1.212)'});
  // H1.83 : une SW par tranche complète d'Équivalent squads de la période.
  const d = mois(p.date);
  const per = ((_DYO[nat].sw || {}).periodes || []).find(x => d >= _moisISO(x.de) && d <= _moisISO(x.a));
  if(!per){
    J.ajouter({etape: 'OB FRIENDLY SW', regle: 'H1.83', table: '—', resultat: 'période non transcrite', effet: 'à saisir'});
    R.aSaisir.push(`OB FRIENDLY : SW (H1.83) pour ${p.date} non transcrites`);
  } else {
    const sw = [];
    for(const [arme, k] of Object.entries(per)) if(!['de', 'a'].includes(arme) && k){
      const n = Math.floor(eq / k);
      if(n) sw.push({unite: arme === 'LT. MTR' ? '50mm MTR' : arme, n, k});
    }
    for(const x of sw) R.ob.unites.push({unite: x.unite, n: x.n});
    J.ajouter({etape: 'OB FRIENDLY SW', regle: 'H1.83', table: `German SW Allotment ${per.de.slice(0, 4)}-${per.a.slice(0, 4)}`,
      resultat: sw.length ? sw.map(x => `${x.n} × ${x.unite} (1 pour ${x.k})`).join(', ') : 'aucune',
      effet: `${eq} Équivalent squads, FRD ; FT/DC selon les Assault Engineers (aucun)`});
  }
  leadersAchat(nat, eq, des, J, R);
  // A1.6 : US# = silhouettes (squad 3, HS 2, SMC 1) ; les SW n'en ont pas.
  const parts = c.lignes.map(l => ({n: l.n, us: l.hs ? 2 : 3, unite: l.unite}));
  const nl = R.ob.leaders.length;
  R.ob.us = parts.reduce((t, x) => t + x.n * x.us, 0) + nl;
  J.ajouter({etape: 'OB FRIENDLY US#', regle: 'A1.6', table: 'squad 3, HS 2, SMC 1',
    resultat: String(R.ob.us), effet: parts.map(x => `${x.n} × ${x.unite} × ${x.us}`).concat(nl ? [`${nl} leader(s) × 1`] : []).join(' + ')});
}
// H1.8 : Équivalent squads ÷ LG → leaders, un reste fractionnaire → un 7-0.
// H1.81 : répartition en escalier sur l'échelle (8-0 > 8-1 > 9-1 ...) ; le
// plus grand nombre de qualités possible, le surplus aux qualités basses
// (ainsi l'exemple de H1.81 : 10 → 4 × 8-0, 3 × 8-1, 2 × 9-1, 1 × 9-2) ;
// puis un 8-0 contre la qualité suivante absente, sauf si l'OB a déjà le
// 10-2. Le 10-3 ne vient que de 1.82 : la marche du 10-3 donne des 7-0.
function repartitionLeaders(n, echelle){
  let k = 0;
  while(k < echelle.length && (k + 1) * (k + 2) / 2 <= n) k++;
  const c = echelle.slice(0, k).map((_, i) => k - i);
  let r = n - k * (k + 1) / 2;
  for(let i = 0; r > 0; i = (i + 1) % k, r--) c[i]++;
  let troc = null;
  if(k && k < echelle.length - 1){
    c[0]--;
    c.push(1);
    troc = echelle[k];
  }
  const out = [];
  echelle.forEach((q, i) => { for(let j = 0; j < (c[i] || 0); j++) out.push(q === '10-3' ? '7-0' : q); });
  return {leaders: out, troc, marches: k};
}
function leadersAchat(nat, eq, des, J, R){
  const D = _DYO[nat], Rg = _DYO.regles;
  if(!D.lg){
    J.ajouter({etape: 'OB FRIENDLY leaders', regle: 'H1.8', table: '—', resultat: `${eq} Équivalent squads ÷ LG`, effet: 'à saisir : LG non transcrit'});
    R.aSaisir.push(`OB FRIENDLY : leaders (H1.8 : ${eq} Équivalent squads ÷ LG de A25, reste → un 7-0) — LG à saisir`);
    return;
  }
  const n = Math.floor(eq / D.lg), reste = eq % D.lg !== 0;
  const rep = repartitionLeaders(n, Rg.echelle);
  const L = rep.leaders.slice();
  if(reste) L.push('7-0');
  J.ajouter({etape: 'OB FRIENDLY leaders', regle: 'H1.8', table: `LG ${D.lg} (A25 National Capabilities Chart)`,
    resultat: `${eq} ÷ ${D.lg} = ${n}${reste ? ' + un 7-0 (reste)' : ''}`, effet: `${L.length} leader(s)`});
  const rang = q => Rg.qualite.indexOf(q);
  const meilleur = () => L.filter(q => rang(q) >= 0).sort((a, b) => rang(b) - rang(a))[0];
  const compte = a => Object.entries(a.reduce((m, q) => (m[q] = (m[q] || 0) + 1, m), {})).map(([q, k]) => `${k} × ${q}`).join(', ');
  J.ajouter({etape: 'OB FRIENDLY qualité des leaders', regle: 'H1.81', table: Rg.echelle.slice(0, -1).join(' > ') + ' (en nombre)',
    resultat: L.length ? compte(L) : 'aucun', effet: rep.troc ? `un 8-0 échangé contre un ${rep.troc} (qualité suivante absente)`
      : rep.marches >= Rg.echelle.length - 1 ? 'déjà un 10-2 : pas d\'échange' : ''});
  if(L.length){
    // H1.82 : un DR pour le meilleur leader ; 12 : un 8-0 (sinon le plus
    // faible, choix du joueur fixé ici) devient un 6+1.
    const j = _jet(des, 'DR', 'Other', 0), v = ligne(Rg.echange.map(([d, q]) => [String(d), q]), j.final);
    const avant = meilleur();
    let effet = 'sans effet';
    if(v.valeur === '6+1'){
      const i = L.includes('8-0') ? L.lastIndexOf('8-0') : L.map(rang).indexOf(Math.min(...L.map(rang)));
      effet = `un ${L[i]} échangé contre un 6+1`;
      L[i] = '6+1';
    } else if(v.valeur && rang(v.valeur) > rang(avant)){
      L[L.indexOf(avant)] = v.valeur;
      effet = `le ${avant} échangé contre un ${v.valeur}`;
    }
    J.ajouter({etape: 'Leader Exchange', regle: 'H1.82', table: 'Leader Exchange Table', de: 'DR', cat: 'Other', bruts: j.bruts, drm: 0,
      final: j.final, resultat: v.valeur || '—', effet});
  }
  L.sort((a, b) => rang(b) - rang(a));
  R.ob.leaders = L;
}

// ── S? : placement S4.1. 4.1e (Mission 2) : par board, dr sur A6d →
// nombre de Letter Chits ; les chits tirés sans remise (lettres A à GG,
// comme le pion Letter Chit de VASL, gpid 359) ; pour chaque chit,
// dr + 2 → numéro de coordonnée (« placement hex ») puis dr sur A6f →
// rayon. 4.1a-d : voir _suspects41.
const LETTRES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T',
                 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'BB', 'CC', 'DD', 'EE', 'FF', 'GG'];
const CAT_S = 'Other';
// Méthode de la mission → cas de S4.1 (« A9e », Mission 7 : 4.1a, la
// table A9e pour chaque bâtiment, 4.12, quel que soit le board).
const _CAS_41 = {'4.1a': ['a'], '4.1a+4.1b+4.1c': ['a', 'b', 'c'], '4.1c': ['c'], '4.1a+4.1b': ['a', 'b'], '4.1a+4.1c': ['a', 'c'],
  '4.1a+4.1d': ['a', 'd'], 'A9e': ['a']};
function tirerSuspects(mis, des, J, R){
  const su = mis.suspects;
  R.placementsS = [];
  if(su.method === '4.1e') return _suspects41e(su, des, J, R);
  if(_CAS_41[su.method]) return _suspects41(mis, su, _CAS_41[su.method], des, J, R);
  if(su.method === 'riviere') return _suspectsRiviere(mis, su, des, J, R);
  if(su.method === 'reseau') return _suspectsReseau(mis, su, des, J, R);
  if(su.method === 'reserve' && su.reserveS) return _suspectsReserve(mis, su, des, J, R);
  J.ajouter({etape: 'S? placement', regle: `S4.1 (${su.method})`, table: '—', resultat: 'placement non automatisé', effet: 'à faire à la main'});
  R.aSaisir.push(`S? : placement non automatisé (${su.method}) — ${su.texte || 'voir la mission'}`);
}
function _suspects41e(su, des, J, R){
  const geo = _geoSuspects(R);
  for(const [t, oui] of Object.entries(geo.saison || {}))
    J.ajouter({etape: `S? : ${t}`, regle: 'S4.1e, B25.5', table: 'terrain de saison du mois (Scenario Aid Card)', resultat: oui ? 'en saison' : 'hors saison',
      effet: oui ? 'Concealment Terrain' : 'pas de S? (Concealment Terrain en saison seulement)'});
  for(let essai = 1; ; essai++){
    const placements = _tirage41e(des, J, R);
    R.placementsS = placements;
    if(!geo.lieux){
      R.aSaisir.push(`S? (4.1e) : ${geo.manque} — un S? par Location éligible de Concealment Terrain dans le rayon de chaque `
        + `placement hex (4.11 ; au plus 2 S? par Location), au moins ${su.minimum}, à placer à la main`);
      return;
    }
    const pose = _poserSuspects(geo, placements, J);
    const total = pose.reduce((t, x) => t + x.n, 0);
    const ok = total >= su.minimum;
    J.ajouter({etape: 'S? : total', regle: 'S4.1e', table: '—', resultat: `${total} S? en ${pose.length} Location(s)`,
      effet: ok ? `au moins ${su.minimum} : placement retenu` : `moins de ${su.minimum} : tout le placement est refait (${su.onFail})`,
      relance: !ok});
    if(ok){ R.S = pose; R.totalS = total; break; }
    if(essai >= _ESSAIS_S) throw new Error(`S? (4.1e) : moins de ${su.minimum} S? après ${essai} placements`);
  }
  R.aSaisir.push('S? (4.1e) : non appliqués — Location OG comptée si une ligne depuis le FBE traverse un mur ou une haie ; '
    + 'étages des bâtiments (seule la Location au sol compte) ; NOTE 4.1e (même chit)');
  for(const b of R.boards){
    const t = _typeBoard(b.numero);
    if(t === 'c' || t === 'v') R.aSaisir.push(`S? : board ${b.nom} bâti (${t}) — 4.12 (A9e) non appliqué`);
    if(t === 'w') R.aSaisir.push(`S? : board ${b.nom} boisé — 4.13 non appliqué`);
  }
}
// « Tout refaire » (4.1e, Mission 2) : borne du nombre de placements,
// pour qu'une carte trop pauvre en Concealment Terrain ne tourne pas sans fin.
const _ESSAIS_S = 100;

// Par board : dr A6d → nombre de Letter Chits ; chits tirés sans remise
// (A à GG) ; par chit, dr + 2 → coordonnée, dr A6f → rayon.
function _tirage41e(des, J, R){
  const placements = [];
  for(const b of R.boards){
    const ja = _jet(des, 'dr', CAT_S);
    const la = ligne(_T.A6.d, ja.final);
    J.ajouter({etape: `Board ${b.nom} S? : Letter Chits`, regle: 'S4.1e', table: `A6d [${_plage(la.cle)}]`, de: 'dr', cat: CAT_S,
      bruts: ja.bruts, final: ja.final, resultat: `${la.valeur} Letter Chit(s)`});
    const restantes = LETTRES.slice(), chits = [];
    for(let i = 1; i <= la.valeur; i++){
      const l = des.chit(CAT_S, restantes.slice());
      if(!restantes.includes(l)) throw new Error(`Letter Chit ${l} : déjà tiré ou inconnu`);
      restantes.splice(restantes.indexOf(l), 1);
      chits.push(l);
      J.ajouter({etape: `Board ${b.nom} S? : chit ${i}`, regle: 'S4.1e', table: 'Letter Chits A-GG, sans remise', de: 'chit', cat: CAT_S,
        bruts: [l], resultat: l});
    }
    for(const l of chits){
      const jc = _jet(des, 'dr', CAT_S, 2);
      const hex = `${l}${jc.final}`;
      J.ajouter({etape: `Board ${b.nom} S? : coordonnée (${l})`, regle: 'S4.1e', table: 'dr + 2', de: 'dr', cat: CAT_S,
        bruts: jc.bruts, drm: 2, drmOrigine: '4.1e', final: jc.final, resultat: `placement hex ${b.nom}${hex}`});
      const jr = _jet(des, 'dr', CAT_S);
      const lr = ligne(_T.A6.f, jr.final);
      placements.push({board: b.nom, hex, rayon: lr.valeur});
      J.ajouter({etape: `Board ${b.nom} S? : rayon (${hex})`, regle: 'S4.1e', table: `A6f [${_plage(lr.cle)}]`, de: 'dr', cat: CAT_S,
        bruts: jr.bruts, final: jr.final, resultat: `rayon ${lr.valeur}`});
    }
  }
  return placements;
}

// ── Géométrie des S? et des VPO : la grille de VASL
// (sasl/donnees/sasl-terrain.js) mise à la place de chaque board dans la
// disposition de la mission (_boardsGrille : colonne et rangée à l'écran,
// board retourné ou non). Les boards sont en paysage : la colonne globale
// suit les lettres, la rangée globale les numéros. Deux boards voisins
// partagent leur rangée de demi-hexes (B10 de l'un = B0 de l'autre) ou
// leur colonne (GG = A) ; un board retourné (180°) inverse colonnes et
// rangées. La portée est celle de VASL (LosMap.range).
function _colRang(nom){
  const m = /^([A-Z])(\1*)(\d+)$/.exec(nom);
  if(!m) throw new Error('hex illisible : ' + nom);
  const col = m[1].charCodeAt(0) - 65 + 26 * m[2].length;
  return [col, +m[3] - (col % 2 === 0 ? 1 : 0)];
}
const _nomHex = (c, r) => LETTRES[c] + (r + (c % 2 === 0 ? 1 : 0));
const _hexGrille = (c, r) => ({getColumnNumber: () => c, getRowNumber: () => r});
const _OPP_ECRAN = {haut: 'bas', bas: 'haut', gauche: 'droite', droite: 'gauche'};
function _geo(R){
  if(R._geo) return R._geo;
  const TR = _TERRAIN();
  const sans = R.boards.filter(b => !TR[b.nom] || !TR[b.nom].grille).map(b => b.nom);
  if(sans.length) return {manque: `terrain des boards ${sans.join(', ')} non lu (sasl/outils/sasl-terrain.js)`};
  const lay = _boardsGrille(R);
  if(!lay.fbe) return {manque: 'disposition des boards non transcrite'};
  const g0 = TR[R.boards[0].nom].grille;
  if(R.boards.some(b => JSON.stringify(TR[b.nom].grille) !== JSON.stringify(g0)))
    return {manque: 'grilles de boards différentes'};
  const W = g0.largeur, H = g0.hauteurs, pasC = W - 1, pasR = Math.min(...H);
  // Colonne et rangée globales (décalées de 2 colonnes : la colonne
  // hors carte à gauche du FBE garde sa parité).
  const place = {};
  lay.boards.forEach(b => { place[b.nom] = b; });
  const locale = (board, nom) => {
    const [c, r] = _colRang(nom), b = place[board];
    return [b.reversed ? W - 1 - c : c, b.reversed ? H[c % 2] - 1 - r : r];
  };
  const globale = (board, nom) => {
    const [c2, r2] = locale(board, nom), b = place[board];
    return [2 + b.col * pasC + c2, b.row * pasR + r2];
  };
  // Hexes hors carte entiers le long d'un bord de la carte (4.11, 14.11 ;
  // EBE : 14.13) : la colonne ou la rangée juste au-delà des boards qui
  // le touchent.
  const maxCol = Math.max(...lay.boards.map(b => b.col)), maxRow = Math.max(...lay.boards.map(b => b.row));
  const auBord = (board, cote) => {
    const b = place[board];
    return cote === 'haut' ? b.row === 0 : cote === 'bas' ? b.row === maxRow : cote === 'gauche' ? b.col === 0 : b.col === maxCol;
  };
  const horsCarte = cote => {
    const hc = [];
    for(const b of lay.boards){
      if(!auBord(b.nom, cote)) continue;
      const c0 = 2 + b.col * pasC, r0 = b.row * pasR;
      if(cote === 'haut' || cote === 'bas')
        for(let c = c0; c < c0 + W; c++) hc.push([c, cote === 'haut' ? r0 - 1 : r0 + H[c % 2]]);
      else {
        const c = cote === 'gauche' ? c0 - 1 : c0 + W;
        for(let r = r0; r < r0 + H[c % 2]; r++) hc.push([c, r]);
      }
    }
    return hc;
  };
  const LM = _LOSMAP(), portee = (a, b) => LM.range(_hexGrille(...a), _hexGrille(...b), g0.config);
  // Mission sans FBE (16) : ni 4.11 ni 14.11.
  const hcFBE = R.mapboards && R.mapboards.pasDeFBE ? [] : horsCarte(lay.fbe), ebe = _OPP_ECRAN[lay.fbe], hcEBE = horsCarte(ebe);
  const dist = (p, hc) => hc.length ? Math.min(...hc.map(h => portee(p, h))) : Infinity;
  // Bord local d'un board (haut = rangée 0, gauche = colonne A) → bord de l'écran.
  const ecranLocal = (board, bord) => place[board].reversed ? _OPP_ECRAN[bord] : bord;
  // Moitié de la carte en jeu (Mission 6) : rangée Q exclue ; nord de la
  // mission à gauche ou à droite de l'écran (colonnes A-P ou R-GG).
  const mb = R.mapboards || {}, nordEcran = mb.nordEcran && R.configuration !== undefined ? mb.nordEcran[R.configuration] : null;
  const enJeu = (board, hex) => {
    if(!R.moitie || !['gauche', 'droite'].includes(nordEcran)) return true;
    const c2 = locale(board, hex)[0];
    if(c2 === 16) return false;
    return (c2 < 16) === ((R.moitie === 'nord') === (nordEcran === 'gauche'));
  };
  // Tous les hexes d'un board, avec leur nom.
  const hexes = [];
  for(let c = 0; c < W; c++) for(let r = 0; r < H[c % 2]; r++) hexes.push(_nomHex(c, r));
  // Caché dans le résumé (non énumérable : ni copié ni exporté).
  const geo = {TR, lay, place, globale, portee, distFBE: p => dist(p, hcFBE), distEBE: p => dist(p, hcEBE),
    ebe, auBord, ecranLocal, enJeu, hexes, locale, nordEcran, moitieNonGeree: !!R.moitie && !['gauche', 'droite'].includes(nordEcran)};
  Object.defineProperty(R, '_geo', {value: geo, enumerable: false, configurable: true});
  return geo;
}
// 4.1e : le Concealment Terrain (en saison, B25.5) de tous les boards.
function _geoSuspects(R){
  const g = _geo(R);
  if(g.manque) return g;
  const saison = _saison(R);
  const lieux = new Map();
  for(const b of R.boards) for(const [terrain, hexes] of Object.entries(g.TR[b.nom].cachettes || {})){
    if(saison[terrain] === false) continue;
    for(const hex of hexes.split(' ')){
      const p = g.globale(b.nom, hex), cle = p.join(',');
      if(lieux.has(cle)) continue;
      lieux.set(cle, {board: b.nom, hex, terrain, p, fbe: g.distFBE(p)});
    }
  }
  return {...g, lieux, saison};
}
// Terrain de saison (B25.5) : Grain compte seulement en saison.
function _saison(R){
  const C = _T_CONC(), codes = (_ASL().B25_5.saison[mois(R.date) % 12 || 12] || '').split(' ');
  const saison = {};
  for(const [t, code] of Object.entries(C.saison || {})) saison[t] = codes.includes(code);
  return saison;
}
// Un S? par Location éligible dans le rayon de chaque placement hex, au
// plus 2 par Location ; rien à 3 hexes ou moins d'un hex hors carte entier
// le long du FBE (4.11). → [{board, hex, terrain, n}]
function _poserSuspects(geo, placements, J){
  const n = new Map();
  for(const P of placements){
    const c = geo.globale(P.board, P.hex), pris = [];
    for(const [cle, L] of geo.lieux){
      if(geo.portee(c, L.p) > P.rayon || L.fbe <= 3) continue;
      if((n.get(cle) || 0) >= 2) continue;
      n.set(cle, (n.get(cle) || 0) + 1);
      pris.push(`${L.board}${L.hex}`);
    }
    J.ajouter({etape: `Board ${P.board} S? : ${P.hex}, rayon ${P.rayon}`, regle: 'S4.1e, 4.11', table: '—',
      resultat: `${pris.length} S?`, effet: pris.join(' ')});
  }
  return [...n].map(([cle, k]) => ({...geo.lieux.get(cle), n: k}))
    .map(({board, hex, terrain, n}) => ({board, hex, terrain, n, niveau: 0}));
}

// ── Terrain d'un board pour S4.1a-d et 14 (sasl-terrain.js, lu une fois).
const _idxTerrain = new Map();
function _indexTerrain(nom){
  if(_idxTerrain.has(nom)) return _idxTerrain.get(nom);
  const t = _TERRAIN()[nom] || {};
  const liste = s => (s || '').split(' ').filter(Boolean);
  const paires = s => liste(s).map(x => { const [h, n] = x.split(':'); return [h, +(n || 1)]; });
  const liens = s => liste(s).map(x => x.split('-'));
  const C = t.cachettes || {};
  const I = {
    bat: new Map(paires(t.batiments)), dec: new Set(liste(t.decombres)), lum: new Set(liste(t.lumberyards)),
    bois: liste(t.bois), liensBois: liens(t.liensBois), liensBat: liens(t.liensBat), murs: liens(t.murs),
    niveaux: new Map(liste(t.niveaux).map(x => { const [h, n] = x.split(':'); return [h, +n]; })),
    dep: new Set(liste(t.depressions)),
    boisBord: Object.fromEntries(Object.entries(t.boisBord || {}).map(([k, v]) => [k, new Set(liste(v))])),
    // 4.13 : « woods whole/half hex » (bois, bois de pins, bois clair ; pas les broussailles).
    woods: new Set([...liste(C.Woods), ...liste(C['Light Woods'])]),
    cachettes: C, connu: !!t.batiments || t.batiments === ''
  };
  // Bâtiments (14.32 : un bâtiment de rowhouses est un seul bâtiment) ;
  // pour 4.12, chaque hex de rowhouse est un bâtiment à part.
  I.batVPO = _composantes([...I.bat.keys()], [...I.liensBat, ...I.murs]);
  I.bat412 = _composantes([...I.bat.keys()], I.liensBat);
  _idxTerrain.set(nom, I);
  return I;
}
// Composantes connexes : nœud → liste des nœuds de sa composante.
function _composantes(noeuds, liens){
  const par = new Map(noeuds.map(n => [n, n]));
  const f = x => { while(par.get(x) !== x){ par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  for(const [a, b] of liens) if(par.has(a) && par.has(b)) par.set(f(a), f(b));
  const g = new Map(), de = new Map();
  for(const n of noeuds){ const r = f(n); if(!g.has(r)) g.set(r, []); g.get(r).push(n); }
  for(const l of g.values()) for(const n of l) de.set(n, l);
  return de;
}
// ── Road Network (13.231, Missions 5 et 15) : le ou les plus courts
// chemins d'hexes de route contigus du FBE à l'EBE ; les branches de même
// longueur en font toutes partie. Graphe : les côtés d'hex traversés par
// une route (sasl-terrain.js : routes), les sorties de route au bord d'un
// board (routeBord) reliées à celles du board voisin d'en face, et, sur un
// board de rivière (7, 8, 40), un pont possible dans chaque rangée de A9a
// (I, Q et celle de l'étoile) : les hexes de rivière de la rangée et une
// rive de chaque côté (13.2311 : le pont existe d'office le long du
// Road Network). colonnes : {board: [rangées]} pour n'en garder que certaines.
// → {ok, longueur, noeuds, cles, traversees, ponts, carrefours} ou {manque}.
const _colsPontRiviere = nom => {
  const e = _T.A9a.etoile[String(+nom)];
  return e ? [...new Set(['I', e, 'Q'])] : [];
};
function _reseauRoutier(R, colonnes = {}){
  const geo = _geo(R);
  if(geo.manque) return {manque: geo.manque};
  const N = new Map();
  const noeud = (board, hex) => {
    const p = geo.globale(board, hex), k = p.join(',');
    let n = N.get(k);
    if(!n){ n = {cle: k, p, locs: [], voisins: new Set()}; N.set(k, n); }
    if(!n.locs.some(l => l.board === board && l.hex === hex)) n.locs.push({board, hex});
    return n;
  };
  const lier = (a, b) => { if(a !== b){ a.voisins.add(b.cle); b.voisins.add(a.cle); } };
  const sorties = [], traversees = [], riv = _T.A9a.boards.map(nomBoardVASL);
  for(const b of R.boards){
    const T = geo.TR[b.nom];
    if(typeof T.routes !== 'string') return {manque: `routes du board ${b.nom} non lues (sasl/outils/sasl-terrain.js)`};
    for(const l of T.routes.split(' ').filter(Boolean)){ const [x, y] = l.split('-'); lier(noeud(b.nom, x), noeud(b.nom, y)); }
    for(const [bord, s] of Object.entries(T.routeBord || {}))
      for(const hex of s.split(' ').filter(Boolean)) sorties.push({board: b.nom, hex, n: noeud(b.nom, hex), ecran: geo.ecranLocal(b.nom, bord)});
    if(!riv.includes(b.nom) || !T.riviere) continue;
    const eau = new Set(T.riviere.split(' '));
    for(const col of colonnes[b.nom] || _colsPontRiviere(b.nom)){
      const c = _colRang(col + '1')[0];
      const hs = geo.hexes.filter(h => _colRang(h)[0] === c).sort((x, y) => _colRang(x)[1] - _colRang(y)[1]);
      const idx = hs.map((h, i) => eau.has(h) ? i : -1).filter(i => i >= 0);
      if(!idx.length) continue;
      const pont = hs.slice(Math.max(0, idx[0] - 1), Math.min(hs.length - 1, idx[idx.length - 1] + 1) + 1);
      for(let i = 0; i + 1 < pont.length; i++) lier(noeud(b.nom, pont[i]), noeud(b.nom, pont[i + 1]));
      traversees.push({board: b.nom, col, hexes: pont, eau: pont.filter(h => eau.has(h))});
    }
  }
  // Sorties face à face de deux boards voisins.
  for(const s of sorties) for(const t of sorties)
    if(s.board !== t.board && t.ecran === _OPP_ECRAN[s.ecran] && geo.portee(s.n.p, t.n.p) <= 1) lier(s.n, t.n);
  const fbe = sorties.filter(s => s.ecran === geo.lay.fbe && geo.auBord(s.board, geo.lay.fbe));
  const ebe = sorties.filter(s => s.ecran === geo.ebe && geo.auBord(s.board, geo.ebe));
  const bfs = depart => {
    const d = new Map(depart.map(s => [s.n.cle, 0])), file = [...d.keys()];
    for(let i = 0; i < file.length; i++)
      for(const v of N.get(file[i]).voisins) if(!d.has(v)){ d.set(v, d.get(file[i]) + 1); file.push(v); }
    return d;
  };
  const d1 = bfs(fbe), d2 = bfs(ebe);
  let L = Infinity;
  for(const [k, x] of d1) if(d2.has(k)) L = Math.min(L, x + d2.get(k));
  if(L === Infinity) return {ok: false, fbe: fbe.length, ebe: ebe.length};
  const noeuds = [...N.values()].filter(n => d1.has(n.cle) && d2.has(n.cle) && d1.get(n.cle) + d2.get(n.cle) === L)
    .map(n => Object.assign(n, {d1: d1.get(n.cle), d2: d2.get(n.cle)}));
  const cles = new Set(noeuds.map(n => n.cle));
  const sur = (board, hex) => cles.has(geo.globale(board, hex).join(','));
  const ponts = [];
  for(const b of R.boards) for(const pt of geo.TR[b.nom].ponts || [])
    if(sur(b.nom, pt.hex)) ponts.push({board: b.nom, hexes: [pt.hex], riviere: false});
  const tr = traversees.filter(t => t.eau.some(h => sur(t.board, h)));
  for(const t of tr) ponts.push({board: t.board, hexes: t.hexes, riviere: true, col: t.col});
  const carrefours = noeuds.filter(n => n.locs.some(l => (geo.TR[l.board].carrefours || '').split(' ').includes(l.hex)));
  return {ok: true, longueur: L + 1, noeuds, cles, traversees: tr, ponts, carrefours, geo};
}
// Les boards en cours de pose (13.231) : un résumé réduit pour _geo.
const _resumePartiel = (R, boards) => ({mapboards: R.mapboards, configuration: R.configuration, boards});
const _texteReseau = r => r.ok ? `Road Network de ${r.longueur} hexes` : 'aucun Road Network';
const _NIVEAUX_A9E = [[0, 1], [0], [1], [], 'tous', [2], [0, 2]];
const _NOM_NIV = n => n === 0 ? 'sol' : `niveau ${n}`;
const _locTexte = L => `${L.board}${L.hex}` + (L.niveau ? ` (${_NOM_NIV(L.niveau)})` : '');

// ── VPO (S14) : un dr {A10a} par VPO, dans la colonne du board ; chaque
// VPO différent (14.2) ; relancé si une de ses Locations est à 3 hexes ou
// moins d'un hex hors carte entier le long du FBE (14.11) ; « X/Y » : celui
// le plus près de l'EBE (14.13) ; un pont intact de plusieurs hexes est
// d'office le premier VPO (14.12). Locations du VPO : tout le bâtiment
// (14.32, étages compris, sans toit ni cave), les deux hexes d'un VPO
// jumeau (14.31), le sommet de colline et ses hexes adjacents du même
// niveau (14.33).
function tirerVPO(mis, des, J, R){
  const vt = mis.vpoTirage;
  R.VPO = [];
  if(mis.fortress) return _vpoFortress(mis, J, R);
  if(!vt || !R.boards) return;
  const geo = _geo(R);
  if(geo.manque) R.aSaisir.push(`VPO : ${geo.manque} — 14.11 et 14.13 non vérifiés, Locations des VPO à marquer à la main`);
  for(const b of R.boards){
    if(vt.boards && !vt.boards.includes(b.rang)) continue;
    const jn = _jet(des, 'dr', 'Other');
    const ln = ligne(_T.A6[vt.table.slice(2)], jn.final);
    J.ajouter({etape: `Board ${b.nom} : nombre de VPO`, regle: '14.1 (mission)', table: `${vt.table} [${_plage(ln.cle)}]`, de: 'dr', cat: 'Other',
      bruts: jn.bruts, final: jn.final, resultat: `${ln.valeur} VPO`});
    let reste = ln.valeur;
    // 14.12 : pont de rivière intact de plusieurs hexes.
    const E = (R.eau || []).find(e => e.board === b.nom);
    for(const P of (E && E.riviere ? E.riviere.ponts : [])){
      if(!reste || !P.vasl || !(P.vasl.longueur > 1)) continue;
      reste--;
      R.VPO.push({board: b.nom, resultat: `pont ${P.vasl.hexes}`, pont: true, locations: []});
      J.ajouter({etape: `Board ${b.nom} VPO : pont`, regle: '14.12', table: '—', resultat: `pont ${P.vasl.hexes}`,
        effet: 'premier VPO du board (sans dr) ; Locations du pont et des deux hexes de terre adjacents'});
      R.aSaisir.push(`VPO pont ${b.nom} ${P.vasl.hexes} (14.12) : Locations à marquer ; S? (4.1c-d) autour du pont à placer à la main`);
    }
    const col = (_T.A10a.boards || {})[String(+b.nom)];
    if(reste && !col){
      R.aSaisir.push(`VPO : board ${b.nom} absent de A10a — ${reste} VPO à désigner à la main`);
      continue;
    }
    const lignes = col ? col.split(' ') : [], vus = new Set();
    // Borne des relances (dés imposés qui redonnent toujours le même résultat).
    for(let essai = 0; reste > 0; essai++){
      if(vus.size >= 6 || vus.size >= lignes.length || essai >= 100){
        J.ajouter({etape: `Board ${b.nom} VPO`, regle: '14.2', table: 'A10a', resultat: 'aucun résultat possible', effet: `${reste} VPO manquant(s)`});
        R.aSaisir.push(`VPO : board ${b.nom}, ${reste} VPO introuvable(s) sur A10a (14.11, 14.2) — à désigner à la main`);
        break;
      }
      const j = _jet(des, 'dr', 'Other');
      const res = lignes[j.final - 1];
      const e = J.ajouter({etape: `Board ${b.nom} VPO`, regle: '14.2', table: `A10a, board ${+b.nom}`, de: 'dr', cat: 'Other',
        bruts: j.bruts, final: j.final, resultat: res});
      if(R.VPO.some(v => v.board === b.nom && v.resultat === res)){
        e.effet = 'relance : déjà tiré (14.2)'; e.relance = true; vus.add(res); continue;
      }
      vus.add(res);
      const V = _vpoLocations(b.nom, res, geo);
      if(V.note) e.effet = V.note;
      if(V.fbe){ e.effet = (e.effet ? e.effet + ' ; ' : '') + `relance : ${V.fbe} à 3 hexes ou moins du FBE (14.11)`; e.relance = true; continue; }
      e.effet = (e.effet ? e.effet + ' ; ' : '') + `VPO : ${V.locations.map(_locTexte).join(' ') || res}`;
      R.VPO.push({board: b.nom, resultat: res, locations: V.locations});
      reste--;
    }
  }
  if(vt.note) R.aSaisir.push(`VPO : ${vt.note}`);
}
function _vpoLocations(board, res, geo){
  const I = _indexTerrain(board), out = {locations: []};
  let hexes = res.split('-');
  if(res.includes('/')){
    const [a, c] = res.split('/');
    if(geo.manque){ hexes = [a]; out.note = `14.13 : ${a} pris (EBE non calculé)`; }
    else {
      const da = geo.distEBE(geo.globale(board, a)), dc = geo.distEBE(geo.globale(board, c));
      hexes = [dc < da ? c : a];
      out.note = `14.13 : ${hexes[0]}, le plus près de l'EBE (${a} à ${da}, ${c} à ${dc})`;
    }
  }
  const vus = new Set(), add = (hex, niveau) => {
    const k = hex + '|' + niveau;
    if(!vus.has(k)){ vus.add(k); out.locations.push({board, hex, niveau, vpo: true}); }
  };
  for(const h of hexes){
    if(I.bat.has(h)){
      for(const x of I.batVPO.get(h)) for(let n = 0; n < I.bat.get(x); n++) add(x, n);
    } else if((I.niveaux.get(h) || 0) > 0 && !geo.manque){
      // 14.33 : sommet de colline, hexes adjacents du même niveau.
      const nv = I.niveaux.get(h), p = geo.globale(board, h);
      add(h, 0);
      for(const x of geo.hexes)
        if(x !== h && (I.niveaux.get(x) || 0) === nv && !I.bat.has(x) && geo.portee(p, geo.globale(board, x)) === 1) add(x, 0);
    } else add(h, 0);
  }
  out.locations.sort((a, b) => _colRang(a.hex)[0] - _colRang(b.hex)[0] || _colRang(a.hex)[1] - _colRang(b.hex)[1] || a.niveau - b.niveau);
  if(!geo.manque){
    const pres = out.locations.find(L => geo.distFBE(geo.globale(board, L.hex)) <= 3);
    if(pres) out.fbe = board + pres.hex;
  }
  return out;
}
// Mission 6 : le VPO est la « Fortress » de la moitié en jeu.
function _vpoFortress(mis, J, R){
  if(!R.fortress) return;
  const geo = _geo(R), b = R.fortress.board;
  let hex = null;
  if(!geo.manque && !geo.moitieNonGeree) hex = R.fortress.hexes.find(h => geo.enJeu(b, h)) || null;
  if(!hex){ R.aSaisir.push('VPO : Fortress de la moitié en jeu à choisir à la main'); return; }
  const V = _vpoLocations(b, hex, geo);
  R.VPO.push({board: b, resultat: hex, locations: V.locations, fortress: true});
  J.ajouter({etape: 'VPO : Fortress', regle: '14.32 (mission)', table: `Mission ${mis.id}`, resultat: `${b}${hex}`,
    effet: `dans la moitié ${R.moitie} ; Locations : ${V.locations.map(_locTexte).join(' ')}`});
}

// ── S? 4.1a-d (+ 4.11-4.14). Au plus deux S? par Location (au plus un
// hors VPO si la mission le dit, Mission 20) ; jamais à 3 hexes ou moins
// d'un hex hors carte entier le long du FBE (4.11) ; seulement dans la
// moitié en jeu (Mission 6).
// (a) chaque Location de bâtiment (étages compris, sans toit ni cave), de
//     décombres, de lumberyard ;
// (b) un dr pair/impair par board ; chaque Location de bois/broussailles
//     de coordonnée de cette parité (0 pair), dans un groupe d'au moins
//     trois Locations de bois/broussailles reliées (le dessin passe le côté
//     d'hex), ou dont le dessin passe l'EBE si des boards peuvent y être
//     activés ;
// (c) chaque Location de VPO (quel que soit le terrain) et chaque Location
//     de Concealment Terrain ADJACENTE ; (d) idem, à 2 hexes ou moins.
// 4.12 : board de 19 bâtiments/Locations de décombres ou plus, un dr {A9e}
// par hex de bâtiment/décombres (drm −1 sur un board « v ») ; relancé
// pour un VPO jusqu'à au moins un S?. 4.13 : board « w », un dr par
// Location de bois, S? sur un dr impair seulement. 4.14 : S? d'une
// dépression en Crest (à faire à la main).
// opts (Missions 17 et 18) : boards (les boards traités), filtre(b, hex)
// (les hexes permis, avant tout jet), rayon (de 4.1d), S (Locations déjà
// posées), retour (rendre les Locations sans finir le placement).
function _suspects41(mis, su, cas, des, J, R, opts = {}){
  const geo = _geo(R);
  if(geo.manque){
    J.ajouter({etape: 'S? placement', regle: `S4.1 (${su.method})`, table: '—', resultat: 'non placés', effet: geo.manque});
    R.aSaisir.push(`S? (${su.method}) : ${geo.manque} — à placer à la main (${su.texte})`);
    return;
  }
  const boards = opts.boards || R.boards.filter(b => !su.boardsA8e || b.table === 'A8e');
  const S = opts.S || new Map(), a9e = new Map(), t413 = new Map(), batiBoard = {};
  const cle = (board, hex, niveau) => geo.globale(board, hex).join(',') + '|' + niveau;
  // 4.12 : board bâti ? (bâtiments, chaque hex de rowhouse à part, et
  // Locations de décombres ; Mission 7 : toujours.)
  const bati = b => {
    if(b.nom in batiBoard) return batiBoard[b.nom];
    const I = _indexTerrain(b.nom);
    const n = new Set([...I.bat412.values()]).size + I.dec.size;
    const oui = su.method === 'A9e' || n >= 19;
    J.ajouter({etape: `Board ${b.nom} : bâti ?`, regle: '4.12', table: '—', resultat: `${n} bâtiments/Locations de décombres`,
      effet: oui ? `table A9e pour chaque hex de bâtiment/décombres${su.method === 'A9e' ? ' (Mission ' + mis.id + ')' : ''}` : 'moins de 19 : pas de A9e'});
    return batiBoard[b.nom] = oui;
  };
  // Niveaux d'un hex de bâtiment/décombres qui reçoivent un S?.
  const niveauxBati = (b, hex, vpo) => {
    const I = _indexTerrain(b.nom), n = I.bat.get(hex) || 1;
    const tous = [...Array(n).keys()];
    if(!bati(b)) return tous;
    const k = geo.globale(b.nom, hex).join(',');
    let niv = a9e.get(k);
    for(let essai = 0; niv === undefined || vpo && !niv.length; essai++){
      if(essai >= 50) throw new Error(`A9e : ${b.nom}${hex}, trop de relances`);
      const drm = _typeBoard(b.numero) === 'v' ? -1 : 0;
      const j = _jet(des, 'dr', CAT_S, drm);
      const l = ligne(_T.A9e.lignes, j.final);
      const r = _NIVEAUX_A9E[_T.A9e.lignes.indexOf(_T.A9e.lignes.find(x => x[0] === l.cle))];
      niv = (r === 'tous' ? tous : r).filter(x => x < n);
      const vide = !niv.length;
      J.ajouter({etape: `Board ${b.nom} S? : ${hex}`, regle: '4.12', table: `A9e [${_plage(l.cle)}]`, de: 'dr', cat: CAT_S,
        bruts: j.bruts, drm, drmOrigine: drm ? 'board v' : '', final: j.final, resultat: l.valeur,
        effet: vide ? (vpo ? 'aucune Location : relance (VPO)' : 'aucune Location de ce bâtiment : pas de S?') : niv.map(_NOM_NIV).join(', '),
        relance: vide && vpo});
      a9e.set(k, niv);
    }
    return niv;
  };
  // 4.13 : un dr par Location de bois d'un board « w ».
  const ok413 = (b, hex) => {
    if(_typeBoard(b.numero) !== 'w' || !_indexTerrain(b.nom).woods.has(hex)) return true;
    const k = cle(b.nom, hex, 0);
    if(!t413.has(k)){
      const j = _jet(des, 'dr', CAT_S);
      t413.set(k, j.final % 2 === 1);
      J.ajouter({etape: `Board ${b.nom} S? : ${hex} (bois)`, regle: '4.13', table: 'dr impair', de: 'dr', cat: CAT_S,
        bruts: j.bruts, final: j.final, resultat: j.final % 2 ? 'impair' : 'pair', effet: j.final % 2 ? 'S? posé' : 'pas de S?'});
    }
    return t413.get(k);
  };
  const vpoCles = new Set();
  for(const V of R.VPO || []) for(const L of V.locations) vpoCles.add(cle(L.board, L.hex, L.niveau));
  // Pose d'un S? ; faux si la Location n'en reçoit pas (4.11, moitié, maximum).
  const poser = (b, hex, niveau, terrain, vpo) => {
    if(!geo.enJeu(b.nom, hex)) return false;
    const p = geo.globale(b.nom, hex);
    if(geo.distFBE(p) <= 3) return false;
    const k = cle(b.nom, hex, niveau);
    const L = S.get(k) || {board: b.nom, hex, niveau, terrain, n: 0, vpo: vpoCles.has(k)};
    const max = su.maxHorsVPO && !L.vpo ? su.maxHorsVPO : 2;
    if(L.n >= max) return false;
    L.n++; S.set(k, L);
    return true;
  };
  const terrainDe = (I, hex) => I.bat.has(hex) ? 'bâtiment' : I.dec.has(hex) ? 'décombres' : I.lum.has(hex) ? 'lumberyard'
    : Object.keys(I.cachettes).find(t => I.cachettes[t].split(' ').includes(hex)) || 'autre';
  const journal = (b, c, regle, pris) => J.ajouter({etape: `Board ${b.nom} S? (4.1${c})`, regle, table: '—',
    resultat: `${pris.length} S?`, effet: pris.map(_locTexte).join(' ')});

  for(const c of cas){
    if(c === 'a') for(const b of boards){
      const I = _indexTerrain(b.nom), pris = [];
      for(const hex of [...I.bat.keys(), ...I.dec, ...I.lum]){
        if(opts.filtre && !opts.filtre(b, hex)) continue;
        const niv = I.lum.has(hex) && !I.bat.has(hex) && !I.dec.has(hex) ? [0] : niveauxBati(b, hex, false);
        for(const n of niv) if(poser(b, hex, n, terrainDe(I, hex), false)) pris.push({board: b.nom, hex, niveau: n});
      }
      journal(b, 'a', 'S4.1a, 4.11-4.12', pris);
    }
    if(c === 'b'){
      // Groupes de bois/broussailles reliés, sur toute la carte (un
      // demi-hex partagé par deux boards est un seul hex).
      const noeuds = [], liens = [];
      for(const b of R.boards){
        const I = _indexTerrain(b.nom), g = h => geo.globale(b.nom, h).join(',');
        noeuds.push(...I.bois.map(g));
        liens.push(...I.liensBois.map(([x, y]) => [g(x), g(y)]));
      }
      const comp = _composantes([...new Set(noeuds)], liens);
      const activables = !!(R.mapboards && R.mapboards.activationDuringPlay);
      for(const b of boards){
        const I = _indexTerrain(b.nom), pris = [];
        const j = _jet(des, 'dr', CAT_S);
        const pair = j.final % 2 === 0;
        J.ajouter({etape: `Board ${b.nom} S? : coordonnées des bois`, regle: 'S4.1b', table: 'dr pair/impair', de: 'dr', cat: CAT_S,
          bruts: j.bruts, final: j.final, resultat: pair ? 'paires (0 compris)' : 'impaires'});
        for(const hex of I.bois){
          if((+/\d+$/.exec(hex)[0] % 2 === 0) !== pair) continue;
          const groupe = comp.get(geo.globale(b.nom, hex).join(',')).length;
          const ebe = activables && geo.auBord(b.nom, geo.ebe)
            && Object.entries(I.boisBord).some(([bord, s]) => s.has(hex) && geo.ecranLocal(b.nom, bord) === geo.ebe);
          if(groupe < 3 && !ebe) continue;
          if(opts.filtre && !opts.filtre(b, hex)) continue;
          if(!ok413(b, hex)) continue;
          if(poser(b, hex, 0, terrainDe(I, hex), false)) pris.push({board: b.nom, hex, niveau: 0});
        }
        journal(b, 'b', 'S4.1b, 4.11, 4.13', pris);
      }
    }
    if(c === 'c' || c === 'd'){
      const rayon = opts.rayon || (c === 'c' ? 1 : 2), saison = _saison(R);
      const vpos = (R.VPO || []).filter(V => boards.some(b => b.nom === V.board));
      if(!vpos.length){
        J.ajouter({etape: `S? (4.1${c})`, regle: `S4.1${c}`, table: '—', resultat: 'aucun VPO', effet: 'pas de S? de ce cas'});
        continue;
      }
      for(const V of vpos){
        const b = R.boards.find(x => x.nom === V.board), I = _indexTerrain(b.nom), pris = [];
        if(V.pont){ journal(b, c, `S4.1${c} (pont : à la main)`, pris); continue; }
        // Les Locations du VPO, quel que soit le terrain (4.12 pour un bâtiment).
        const hexesV = [...new Set(V.locations.map(L => L.hex))];
        for(const hex of hexesV){
          const nivV = V.locations.filter(L => L.hex === hex).map(L => L.niveau);
          const niv = I.bat.has(hex) || I.dec.has(hex) ? niveauxBati(b, hex, true).filter(n => nivV.includes(n)) : nivV;
          for(const n of niv) if(poser(b, hex, n, terrainDe(I, hex), true)) pris.push({board: b.nom, hex, niveau: n});
        }
        // Le Concealment Terrain à portée (tous les boards, en saison).
        const pts = hexesV.map(h => geo.globale(b.nom, h));
        const vus = new Set(pts.map(p => p.join(',')));
        for(const b2 of boards){
          const I2 = _indexTerrain(b2.nom);
          for(const [terrain, liste] of Object.entries(I2.cachettes)){
            if(saison[terrain] === false) continue;
            for(const hex of liste.split(' ')){
              const p = geo.globale(b2.nom, hex), k = p.join(',');
              if(vus.has(k) || !pts.some(q => geo.portee(p, q) <= rayon)) continue;
              vus.add(k);
              if(!ok413(b2, hex)) continue;
              const niv = I2.bat.has(hex) || I2.dec.has(hex) ? niveauxBati(b2, hex, false) : [0];
              for(const n of niv) if(poser(b2, hex, n, terrain, false)) pris.push({board: b2.nom, hex, niveau: n});
            }
          }
        }
        J.ajouter({etape: `VPO ${V.board}${V.resultat} : S? (4.1${c}${opts.rayon ? ', rayon ' + rayon : ''})`, regle: `S4.1${c}, 4.11-4.13`, table: '—',
          resultat: `${pris.length} S?`, effet: pris.map(_locTexte).join(' ')});
      }
    }
    // Listes d'hexes données par la mission (Missions 5 et 15) : bâtiments
    // et décombres avec 4.12, bois avec 4.13, le reste au sol.
    if(c === 'l') for(const G of opts.groupes){
      const pris = [];
      for(const {board, hex, terrain} of G.items){
        const b = R.boards.find(x => x.nom === board), I = _indexTerrain(board);
        if(!ok413(b, hex)) continue;
        const niv = !terrain && (I.bat.has(hex) || I.dec.has(hex)) ? niveauxBati(b, hex, false) : [0];
        for(const n of niv) if(poser(b, hex, n, terrain || terrainDe(I, hex), false)) pris.push({board, hex, niveau: n});
      }
      J.ajouter({etape: G.etape, regle: G.regle, table: '—', resultat: `${pris.length} S?`, effet: pris.map(_locTexte).join(' ')});
    }
  }
  if(opts.retour) return [...S.values()].sort(_ordreLoc);
  _finirS(R, [...S.values()], su, J);
}
const _ordreLoc = (x, y) => x.board.localeCompare(y.board)
  || _colRang(x.hex)[0] - _colRang(y.hex)[0] || _colRang(x.hex)[1] - _colRang(y.hex)[1] || x.niveau - y.niveau;
// ── Missions 17 et 18 : le board de rivière (board 1, tiré au dr). Sur la
// rive EBE seulement (les hexes hors rivière reliés, sans passer la
// rivière, au bord du board tourné vers l'est), les Locations de 4.1a et
// 4.1b (avec 4.11-4.13) ; au plus su.max S?, un par Location, par priorité :
// LOS sur un hex de rivière ; TEM le plus fort ; le plus près de la
// rivière ; à égalité, l'ordre des hexes (convention). Mission 17, board
// sans rivière : 4.1d, rayon {A6a} (un seul jet pour tous les VPO).
// TEM (Direct Fire, chart B) : bâtiment de pierre +3, de bois +2,
// décombres +2, bois +1, le reste 0.
function _temLoc(I, L){
  const dans = t => (I.cachettes[t] || '').split(' ').includes(L.hex);
  if(dans('Stone Building')) return 3;
  if(dans('Wooden Building') || I.bat.has(L.hex) || I.dec.has(L.hex) || I.lum.has(L.hex)) return 2;
  if(dans('Woods') || dans('Light Woods')) return 1;
  return 0;
}
function _suspectsRiviere(mis, su, des, J, R){
  const geo = _geo(R);
  const riv = R.boards.find(b => b.colonne === 'rivière');
  const Tr = riv && !geo.manque ? geo.TR[riv.nom] : null;
  if(!Tr || !Tr.riviere){
    const pourquoi = geo.manque || 'board de rivière ou hexes de rivière inconnus';
    J.ajouter({etape: 'S? placement', regle: `S4.1 (Mission ${mis.id})`, table: '—', resultat: 'non placés', effet: pourquoi});
    R.aSaisir.push(`S? (Mission ${mis.id}) : ${pourquoi} — à placer à la main (${su.texte})`);
    return;
  }
  const I = _indexTerrain(riv.nom), eau = new Set(Tr.riviere.split(' '));
  // Rive EBE.
  const est = ecranDe('est', geo.nordEcran), W = Tr.grille.largeur, H = Tr.grille.hauteurs;
  const auBordEst = hex => {
    const [c2, r2] = geo.locale(riv.nom, hex), c = _colRang(hex)[0];
    return est === 'haut' ? r2 === 0 : est === 'bas' ? r2 === H[c % 2] - 1 : est === 'gauche' ? c2 === 0 : c2 === W - 1;
  };
  const terre = geo.hexes.filter(h => !eau.has(h));
  const pos = new Map(terre.map(h => [geo.globale(riv.nom, h).join(','), h]));
  const pile = terre.filter(auBordEst), rive = new Set(pile);
  while(pile.length){
    const [c, r] = geo.globale(riv.nom, pile.pop());
    for(const dc of [-1, 0, 1]) for(const dr of [-1, 0, 1]){
      const q = [c + dc, r + dr], x = pos.get(q.join(','));
      if(x && !rive.has(x) && geo.portee([c, r], q) === 1){ rive.add(x); pile.push(x); }
    }
  }
  J.ajouter({etape: `Board ${riv.nom} : rive EBE`, regle: `S4.1 (Mission ${mis.id})`, table: '—',
    resultat: `${rive.size} hexes hors rivière`, effet: `reliés au bord ${est} du board sans passer la rivière (${eau.size} hexes de rivière)`});
  // Candidates : 4.1a et 4.1b sur la rive EBE.
  const cands = _suspects41(mis, su, ['a', 'b'], des, J, R, {boards: [riv], filtre: (b, hex) => rive.has(hex), retour: true});
  const vue = new Set((Tr.vueRiviere || '').split(' ').filter(Boolean));
  const eauG = [...eau].map(h => geo.globale(riv.nom, h));
  const infos = cands.map(L => ({L, los: vue.has(L.niveau ? `${L.hex}:${L.niveau}` : L.hex), tem: _temLoc(I, L),
    dist: Math.min(...eauG.map(q => geo.portee(geo.globale(L.board, L.hex), q)))}));
  infos.sort((a, b) => (b.los - a.los) || (b.tem - a.tem) || (a.dist - b.dist));
  const gardes = infos.slice(0, su.max), ecartes = infos.slice(su.max);
  const crit = x => `${_locTexte(x.L)} [${x.los ? 'LOS' : 'sans LOS'}, TEM +${x.tem}, ${x.dist} hex]`;
  J.ajouter({etape: `Board ${riv.nom} S? : priorité`, regle: `Mission ${mis.id}`, table: 'LOS rivière, TEM, distance', resultat: `${gardes.length} S? gardés sur ${infos.length}`,
    effet: gardes.map(crit).join(' ; ') + (ecartes.length ? ` — écartés : ${ecartes.map(x => _locTexte(x.L)).join(' ')}` : '')});
  const egalite = ecartes.length && gardes.length
    && ['los', 'tem', 'dist'].every(k => ecartes[0][k] === gardes[gardes.length - 1][k]);
  if(egalite) R.aSaisir.push(`S? (Mission ${mis.id}) : égalité de priorité à la ${su.max}e place, départagée par l'ordre des hexes (convention) — ${crit(gardes[gardes.length - 1])} contre ${crit(ecartes[0])}`);
  const S = new Map();
  for(const x of gardes){ x.L.n = 1; S.set(geo.globale(x.L.board, x.L.hex).join(',') + '|' + x.L.niveau, x.L); }
  // Mission 17 : le board sans rivière, 4.1d au rayon {A6a}.
  if(su.rayonA6){
    const j = _jet(des, 'dr', CAT_S), l = ligne(_T.A6[su.rayonA6], j.final);
    J.ajouter({etape: 'S? : rayon de 4.1d', regle: `Mission ${mis.id}`, table: `A6${su.rayonA6} [${_plage(l.cle)}]`, de: 'dr', cat: CAT_S,
      bruts: j.bruts, final: j.final, resultat: `rayon ${l.valeur}`, effet: 'un seul jet pour tous les VPO du board sans rivière'});
    _suspects41(mis, su, ['d'], des, J, R, {boards: R.boards.filter(b => b !== riv), rayon: l.valeur, S, retour: true});
  }
  _finirS(R, [...S.values()], su, J);
  if(su.reserve) R.aSaisir.push(`S? (Mission ${mis.id}) : ${su.reserve}`);
}
// ── Missions 5 et 15 : les S? le long du Road Network (R.reseau, 13.231).
// Mission 5 (su.intersections) : par hex Intersection du Road Network
// (3 côtés de route ou plus), un rayon {A6f} ; un S? dans chaque Location
// de bâtiment/bois à portée (4.11-4.13), un seul par Location ; dans l'hex
// Intersection lui-même s'il est Concealment Terrain, quel que soit le rayon.
// Mission 15 (su.gris) : S? noirs dans chaque Location de Concealment
// Terrain adjacente au Road Network, dans chaque hex de route à l'ouest d'un
// pont du Road Network (en remontant le Road Network jusqu'au bord du
// board), et selon 4.1e sur les trois boards ; S? gris dans un hex du Road
// Network sur deux, de 6 hexes du FBE à 6 hexes de l'EBE.
function _suspectsReseau(mis, su, des, J, R){
  const r = R.reseau ? _reseauRoutier(R, R.reseau.colonnes) : null;
  if(!r || !r.ok){
    const pourquoi = r && r.manque || 'Road Network non déterminé (13.231)';
    J.ajouter({etape: 'S? placement', regle: `S4.1 (Mission ${mis.id})`, table: '—', resultat: 'non placés', effet: pourquoi});
    R.aSaisir.push(`S? (Mission ${mis.id}) : ${pourquoi} — à placer à la main (${su.texte})`);
    return;
  }
  const geo = r.geo, saison = _saison(R), groupes = [];
  const ct = (I, hex) => (Object.entries(I.cachettes).find(([t, h]) => saison[t] !== false && h.split(' ').includes(hex)) || [])[0];
  // Bâtiments et décombres : toutes leurs Locations (terrain non donné, 4.12).
  const item = (I, board, hex, t) => ({board, hex, terrain: I.bat.has(hex) || I.dec.has(hex) ? undefined : t});
  if(su.intersections){
    if(!r.carrefours.length) J.ajouter({etape: 'S? : Intersections', regle: `Mission ${mis.id}`, table: '—', resultat: 'aucune', effet: 'aucun hex du Road Network à 3 côtés de route ou plus : pas de S?'});
    for(const X of r.carrefours){
      const {board, hex} = X.locs[0];
      const j = _jet(des, 'dr', CAT_S), l = ligne(_T.A6.f, j.final);
      J.ajouter({etape: `Intersection ${board}${hex} : rayon`, regle: `Mission ${mis.id}`, table: `A6f [${_plage(l.cle)}]`, de: 'dr', cat: CAT_S,
        bruts: j.bruts, final: j.final, resultat: `rayon ${l.valeur}`});
      const items = [];
      for(const b of R.boards){
        const I = _indexTerrain(b.nom);
        for(const h of new Set([...I.bat.keys(), ...I.woods]))
          if(geo.portee(geo.globale(b.nom, h), X.p) <= l.valeur) items.push(item(I, b.nom, h));
      }
      const I0 = _indexTerrain(board), t0 = ct(I0, hex);
      if(t0 && !items.some(x => x.board === board && x.hex === hex)) items.push(item(I0, board, hex, t0));
      groupes.push({etape: `Intersection ${board}${hex} : S? (rayon ${l.valeur}${t0 ? ', hex en Concealment Terrain' : ''})`,
        regle: `Mission ${mis.id}, 4.11-4.13`, items});
    }
  }
  const gris = [];
  if(su.gris){
    const items = [];
    for(const b of R.boards){
      const I = _indexTerrain(b.nom);
      for(const [t, liste] of Object.entries(I.cachettes)){
        if(saison[t] === false) continue;
        for(const h of liste.split(' ')){
          const p = geo.globale(b.nom, h);
          if(items.some(x => x.board === b.nom && x.hex === h) || !r.noeuds.some(n => geo.portee(n.p, p) <= 1)) continue;
          items.push(item(I, b.nom, h, t));
        }
      }
    }
    groupes.push({etape: 'S? noirs : Concealment Terrain adjacent au Road Network', regle: `Mission ${mis.id}, 4.11-4.13`, items});
    // Hexes de route à l'ouest de chaque pont du Road Network : en remontant
    // le Road Network (d1 décroissant) sur le board du pont.
    const parCle = new Map(r.noeuds.map(n => [n.cle, n]));
    for(const P of r.ponts){
      const cP = new Set(P.hexes.map(h => geo.globale(P.board, h).join(',')));
      let front = r.noeuds.filter(n => cP.has(n.cle));
      const d0 = Math.min(...front.map(n => n.d1));
      front = front.filter(n => n.d1 === d0);
      const vus = new Set(), items2 = [];
      while(front.length){
        const suiv = [];
        for(const n of front) for(const v of n.voisins){
          const m = parCle.get(v);
          if(!m || vus.has(v) || cP.has(v) || m.d1 !== n.d1 - 1) continue;
          const l = m.locs.find(x => x.board === P.board);
          if(!l) continue;
          vus.add(v); suiv.push(m); items2.push({board: l.board, hex: l.hex, terrain: 'route'});
        }
        front = suiv;
      }
      const nomP = P.riviere ? `${P.board}${P.hexes[0]}-${P.hexes[P.hexes.length - 1]}` : P.board + P.hexes[0];
      groupes.push({etape: `S? noirs : route à l'ouest du pont ${nomP}`, regle: `Mission ${mis.id}`, items: items2});
    }
    if(!r.ponts.length) J.ajouter({etape: 'S? noirs : pont du Road Network', regle: `Mission ${mis.id}`, table: '—', resultat: 'aucun pont', effet: 'pas de S? de route à l\'ouest d\'un pont'});
    // S? gris.
    const elig = r.noeuds.filter(n => geo.distFBE(n.p) >= 6 && geo.distEBE(n.p) >= 6);
    const d0 = Math.min(...elig.map(n => n.d1));
    for(const n of elig.filter(x => (x.d1 - d0) % 2 === 0).sort((a, b) => a.d1 - b.d1)){
      const {board, hex} = n.locs[0];
      gris.push({board, hex, niveau: 0, terrain: 'route', n: 1, gris: true});
    }
    J.ajouter({etape: 'S? gris', regle: `Mission ${mis.id}`, table: '—', resultat: `${gris.length} S?`,
      effet: 'un hex du Road Network sur deux, de 6 hexes du FBE à 6 hexes de l\'EBE : ' + gris.map(_locTexte).join(' ')});
  }
  const S = new Map();
  _suspects41(mis, su, ['l'], des, J, R, {groupes, S, retour: true});
  if(su.gris){
    // 4.1e sur les trois boards (sans minimum), au plus 2 S? par Location.
    const placements = _tirage41e(des, J, R);
    R.placementsS = placements;
    const g = _geoSuspects(R);
    for(const L of _poserSuspects(g, placements, J)){
      const k = geo.globale(L.board, L.hex).join(',') + '|0', x = S.get(k);
      if(x) x.n = Math.min(2, x.n + L.n); else S.set(k, {...L, vpo: false});
    }
  }
  _finirS(R, [...S.values(), ...gris], su, J);
  if(gris.length) R.aSaisir.push(`S? gris (Mission ${mis.id}, Retreat Attitude, MSR 2) : posés avec le pion S? de base — à distinguer des noirs à la main : ${gris.map(_locTexte).join(' ')}`);
}
// ── Missions 9 à 13 : réserve hors carte de S? (4.2). À la génération :
// la taille de la réserve (US# de l'OB de départ × facteur de la mission ;
// compagnie S18.5 : son US# à plein effectif ; achat S15.1 : US# à saisir)
// et le bord d'entrée. En jeu, au début de chaque RPh ENEMY : entreeS.
const _LETTRES_BORD = LETTRES.slice(0, 33);
function _suspectsReserve(mis, su, des, J, R){
  const rv = su.reserveS;
  const us = R.ob && R.ob.us ? R.ob.us : null;
  const arrondi = rv.arrondi === 'FRU' ? Math.ceil : Math.floor;
  const total = us === null ? null : arrondi(us * rv.facteur);
  R.reserveS = {facteur: rv.facteur, arrondi: rv.arrondi || null, us, total, restant: total, drm: rv.drm || 0,
    drmTour1: rv.drmTour1 === undefined ? null : rv.drmTour1, bord: rv.bord, lettres: null, bordsUtilises: [], fbe: null, entrees: []};
  const fac = rv.facteur === 1 ? '' : ` × ${rv.facteur}${rv.arrondi ? ` (${rv.arrondi})` : ''}`;
  J.ajouter({etape: 'S? : réserve hors carte', regle: `4.2 (Mission ${mis.id})`, table: '—',
    resultat: total === null ? 'US# à saisir' : `${total} S?`,
    effet: (us === null ? `US# total de l'OB FRIENDLY de départ inconnu (achat S15.1)${fac}` : `US# ${us} (${R.ob.nom}, S18.5)${fac}`)
      + ` ; à chaque RPh ENEMY : DR${R.reserveS.drm ? ' + ' + R.reserveS.drm : ''}`
      + (R.reserveS.drmTour1 !== null ? ` (DR + ${R.reserveS.drmTour1} au tour 1)` : '') + ' S?'});
  if(us === null) R.aSaisir.push(`S? (Mission ${mis.id}) : réserve hors carte = US# total (A1.6) de l'OB FRIENDLY de départ${fac} — à saisir dans le panneau avant la première entrée`);
  // Mission 13 : Letter Chits des rangées à N rangées ou moins de celle du pont.
  if(rv.autourPont){
    const geo = _geo(R), P = (R.eau || []).flatMap(E => (E.riviere ? E.riviere.ponts : []).map(p => ({board: E.board, rangee: p.rangee})))[0];
    const est = _bordEntree(R, geo, 'est');
    if(geo.manque || !P || !est){
      R.aSaisir.push(`S? (Mission ${mis.id}) : Letter Chits des rangées à ${rv.autourPont} rangées ou moins de celle du pont — à trier à la main`);
    } else {
      const c = geo.globale(P.board, P.rangee + '1')[0];
      R.reserveS.lettres = _LETTRES_BORD.filter(l => Math.abs(geo.globale(est.board, l + '1')[0] - c) <= rv.autourPont);
      J.ajouter({etape: 'S? : Letter Chits de la tasse', regle: `Mission ${mis.id}`, table: '—', resultat: R.reserveS.lettres.join(' '),
        effet: `rangées à ${rv.autourPont} rangées ou moins de celle du pont (${P.board} rangée ${P.rangee}), pour toute la mission`});
    }
  }
}
// Bord d'entrée (direction de la mission) → le board qui le longe et son
// côté local ; null s'il y en a plusieurs (bord de la largeur des boards).
function _bordEntree(R, geo, dir){
  if(geo.manque) return null;
  const ecran = ecranDe(dir, geo.nordEcran);
  const bs = R.boards.filter(b => geo.auBord(b.nom, ecran));
  const cote = b => ['haut', 'bas', 'gauche', 'droite'].find(c => geo.ecranLocal(b.nom, c) === ecran);
  const long = bs.length === 1 && ['haut', 'bas'].includes(cote(bs[0]));
  return {ecran, long, boards: bs.map(b => ({board: b.nom, cote: cote(b)})), board: bs.length === 1 ? bs[0].nom : null};
}
// L'hex du bord pour une rangée (4.21 : lettre, côté long) ou un numéro
// (4.22 : côté court, colonne A ou GG).
const _hexBord = (cote, x) => cote === 'haut' ? x + (_colRang(x + '1')[0] % 2 ? '0' : '1')
  : cote === 'bas' ? x + '10' : (cote === 'gauche' ? 'A' : 'GG') + x;
const _DIRS = ['nord', 'est', 'sud', 'ouest'];
// Entrée des S? de la réserve au début de la RPh ENEMY du tour donné :
// DR (+ drm de la mission) S?, au plus ce qui reste ; un bord (EBE, ou
// Mission 12 : un bord au hasard pour tout le tour, dr 1 nord, 2 est,
// 3 sud, 4 ouest, 5-6 relancé, convention VASLweb ; le FBE, une fois
// fixé, exclu) ; chaque S? : 4.21 (Letter Chit remis dans la tasse) sur
// un bord long, 4.22 (DR : dé coloré → board, dé blanc + 2 → numéro) sur
// un bord court. Ajoute ses lignes à g.journal ; → {n, entrees}.
function entreeS(g, tour, desSource, suivi){
  const R = g.resume, rv = R.reserveS;
  if(!rv) throw new Error('mission sans réserve de S? (4.2)');
  if(!(tour >= 1)) throw new Error('tour invalide : ' + tour);
  const J = _journal(suivi, g.journal);
  const des = {DR: c => (J.vider(), desSource.DR(c)), dr: c => (J.vider(), desSource.dr(c)),
               chit: (c, r) => { J.vider(); if(!desSource.chit) throw new Error('aucune source pour tirer un Letter Chit'); return desSource.chit(c, r); }};
  try {
    const regle = `4.2 (Mission ${R.mission})`;
    if(rv.restant === 0){
      J.ajouter({etape: `Tour ${tour} : S? de la réserve`, regle, table: '—', resultat: 'réserve vide', effet: 'aucun S? n\'entre'});
      return {n: 0, entrees: []};
    }
    const drm = tour === 1 && rv.drmTour1 !== null ? rv.drmTour1 : rv.drm;
    const j = _jet(des, 'DR', CAT_S, drm);
    const n = rv.restant === null ? j.final : Math.min(j.final, rv.restant);
    if(rv.restant !== null) rv.restant -= n;
    J.ajouter({etape: `Tour ${tour} : S? de la réserve`, regle, table: drm ? `DR + ${drm}` : 'DR', de: 'DR', cat: CAT_S,
      bruts: j.bruts, drm, drmOrigine: drm ? `Mission ${R.mission}${tour === 1 && rv.drmTour1 !== null ? ', tour 1' : ''}` : '', final: j.final,
      resultat: `${n} S?`, effet: rv.restant === null ? 'réserve non comptée (US# à saisir)' : `${rv.restant} S? restent en réserve`});
    const geo = _geo(R);
    if(geo.manque){ R.aSaisir.push(`Tour ${tour} : ${n} S? de la réserve à faire entrer à la main (${geo.manque})`); return {n, entrees: []}; }
    // Le bord du tour.
    let dir = 'est';
    if(rv.bord === 'hasard'){
      for(let essai = 0; ; essai++){
        if(essai >= 50) throw new Error('bord d\'entrée : trop de relances');
        const jb = _jet(des, 'dr', CAT_S), d = _DIRS[jb.final - 1];
        const ok = !!d && d !== rv.fbe;
        J.ajouter({etape: `Tour ${tour} : bord d'entrée`, regle: `MSR 6 (Mission ${R.mission})`, table: 'dr 1 nord, 2 est, 3 sud, 4 ouest',
          de: 'dr', cat: CAT_S, bruts: jb.bruts, final: jb.final, resultat: d || 'aucun',
          effet: ok ? `tous les S? du tour (convention VASLweb : 5-6 relancé)` : d ? `${d} = FBE : relance` : 'relance (convention VASLweb)', relance: !ok});
        if(ok){ dir = d; break; }
      }
      if(!rv.bordsUtilises.includes(dir)) rv.bordsUtilises.push(dir);
      if(!rv.fbe && rv.bordsUtilises.length === 3){
        rv.fbe = _DIRS.find(x => !rv.bordsUtilises.includes(x));
        J.ajouter({etape: 'FBE fixé', regle: `MSR 6 (Mission ${R.mission})`, table: '—', resultat: `FBE = bord ${rv.fbe}`,
          effet: 'S? entrés par trois bords : le quatrième est le FBE (devient le bord ouest)'});
        R.aSaisir.push(`Mission ${R.mission} : FBE fixé au bord ${rv.fbe} (MSR 6) au tour ${tour}`);
      }
    }
    const B = _bordEntree(R, geo, dir), entrees = [];
    for(let i = 1; i <= n; i++){
      let board, hex;
      if(B.long){
        const lettres = rv.lettres || _LETTRES_BORD;
        const l = des.chit(CAT_S, lettres.slice());
        if(!lettres.includes(l)) throw new Error(`Letter Chit ${l} : hors de la tasse`);
        board = B.board; hex = _hexBord(B.boards[0].cote, l);
        J.ajouter({etape: `Tour ${tour} : S? ${i}`, regle: '4.21', table: `Letter Chits ${lettres[0]}-${lettres[lettres.length - 1]}, remis dans la tasse`,
          de: 'chit', cat: CAT_S, bruts: [l], resultat: `${board}${hex}`, effet: `juste hors carte au bord ${dir}, face à la rangée ${l}`});
      } else {
        const k = B.boards.length, jj = _jet(des, 'DR', CAT_S);
        const [colore, blanc] = jj.bruts, b = B.boards[Math.min(k - 1, Math.floor((colore - 1) * k / 6))];
        board = b.board; hex = _hexBord(b.cote, blanc + 2);
        J.ajouter({etape: `Tour ${tour} : S? ${i}`, regle: '4.22', table: `dé coloré → board (${k} boards, parts égales), dé blanc + 2 → numéro`,
          de: 'DR', cat: CAT_S, bruts: jj.bruts, final: jj.final, resultat: `${board}${hex}`, effet: `juste hors carte au bord ${dir}`});
      }
      const E = {tour, board, hex, bord: dir, ecran: B.ecran};
      entrees.push(E); rv.entrees.push(E);
    }
    return {n, entrees};
  } finally { J.vider(); }
}
// Achat S15.1 : le US# total de l'OB de départ, saisi par le joueur
// (A1.6 non transcrit) → la taille de la réserve, moins les S? déjà entrés.
function saisirUSReserve(g, us, suivi){
  const rv = g.resume.reserveS;
  if(!rv) throw new Error('mission sans réserve de S? (4.2)');
  if(!(Number.isInteger(us) && us > 0)) throw new Error('US# invalide : ' + us);
  const J = _journal(suivi, g.journal);
  rv.us = us;
  rv.total = (rv.arrondi === 'FRU' ? Math.ceil : Math.floor)(us * rv.facteur);
  rv.restant = Math.max(0, rv.total - rv.entrees.length);
  J.ajouter({etape: 'S? : US# saisi', regle: `4.2 (Mission ${g.resume.mission})`, table: '—', resultat: `US# ${us} → ${rv.total} S?`,
    effet: `saisi par le joueur (OB acheté, S15.1) ; ${rv.restant} S? restent en réserve`});
  J.vider();
  g.resume.aSaisir = g.resume.aSaisir.filter(x => !/réserve hors carte = US# total/.test(x));
}
// Ce qui a été joué après la génération, dans l'ordre, d'après les lignes
// d'un journal relu : {us} (US# saisi) ou {tour} (entrée des S?).
const actionsEnJeu = rangs => rangs.map(r => {
  const c = r.split(' | ');
  let m = /^Tour (\d+) : S\? de la réserve$/.exec(c[1] || '');
  if(m) return {tour: +m[1]};
  m = c[1] === 'S? : US# saisi' && /^US# (\d+)/.exec(c[9] || '');
  return m ? {us: +m[1]} : null;
}).filter(Boolean);
// Fin du placement : la liste des S?, le total, ce qui reste à la main.
function _finirS(R, locations, su, J){
  const liste = locations.slice().sort(_ordreLoc);
  R.S = liste.map(({board, hex, niveau, terrain, n, vpo, gris}) => Object.assign({board, hex, niveau, terrain, n, vpo}, gris ? {gris} : {}));
  R.totalS = liste.reduce((t, L) => t + L.n, 0);
  J.ajouter({etape: 'S? : total', regle: `S4.1 (${su.method})`, table: '—', resultat: `${R.totalS} S? en ${liste.length} Location(s)`});
  const etages = liste.filter(L => L.niveau > 0);
  if(etages.length) R.aSaisir.push(`S? en étage (pions posés dans l'hex, niveau à marquer) : ${etages.map(_locTexte).join(' ')}`);
  const crest = liste.filter(L => L.terrain !== 'route' && _indexTerrain(L.board).dep.has(L.hex));
  if(crest.length) R.aSaisir.push(`S? en dépression, en Crest (4.14, B20.9 ; côtés vers le FBE à choisir) : ${crest.map(_locTexte).join(' ')}`);
  if(su.note41) R.aSaisir.push(`S? : ${su.note41}`);
}

// Nom de nationalité dans ob-reference.js (OB_REF.vasl, OB_REF.leaders ; OB_REF.sw).
const _NAT_REF = {German: 'GERMAN'};
const _NAT_SW = {German: 'German'};

// Pions VASL de l'OB : [{libelle, n, gpid, image, sw}], d'après OB_REF (noms
// et images du buildFile de VASL). Une unité sans pion trouvé va dans
// « manque ».
function piecesOB(ob, ref = _OBREF()){
  const out = [], manque = [];
  if(!ob) return {piles: out, manque};
  if(!ref) return {piles: out, manque: ['ob-reference.js non chargé']};
  const nat = _NAT_REF[ob.nationalite], natSw = _NAT_SW[ob.nationalite];
  const premier = o => { const im = o && Object.keys(o)[0]; return im ? {gpid: o[im][0][0], image: im} : null; };
  const compte = new Map();
  for(const t of ob.leaders) compte.set(t, (compte.get(t) || 0) + 1);
  for(const [t, n] of compte){
    const x = premier(((ref.leaders || {})[nat] || {})[t]);
    if(x) out.push(Object.assign({libelle: `leader ${t}`, n}, x)); else manque.push(`leader ${t}`);
  }
  const sw = (ref.sw || {})[natSw] || [];
  for(const {unite, n} of ob.unites){
    let x = null;
    if(/^\d-\d-\d$/.test(unite)){
      const v = (ref.vasl || {})[nat] || {};
      x = premier(v[`${unite} S`]) || premier(v[`${unite} H`]) || premier(v[`${unite} C`]);
    } else {
      // SW : par nom VASL ; « 50mm MTR » → le MTR de 50 mm de VASL (« 50* MTR »).
      const m = /^(\d+)mm MTR$/.exec(unite);
      const s = m ? sw.find(y => y.type === 'MTR' && String(y.valeurs).startsWith(m[1] + ' ')) : sw.find(y => y.nom === unite);
      if(s) x = {gpid: s.gpid, image: s.image, sw: true};
    }
    if(x) out.push(Object.assign({libelle: unite, n}, x)); else manque.push(unite);
  }
  return {piles: out, manque};
}

// ── Étape 3 : boards de la mission (S13, A8, A9).
// Numéro de A9 → nom du board VASL : sans le préfixe de type (c City,
// v Village, w Woods), sur deux chiffres comme VASL (« 6 » → « 06 »).
function nomBoardVASL(numero){
  const n = String(numero).replace(/^[cvw]/, '');
  return /^\d$/.test(n) ? '0' + n : n;
}
const _ALIGN = {nord: 'numéro vers le nord', sud: 'numéro vers le sud', est: 'numéro vers l\'est', ouest: 'numéro vers l\'ouest'};
const _OPPOSE = {nord: 'sud', sud: 'nord', est: 'ouest', ouest: 'est'};

// Le tirage du board i (1…n, d'ouest en est) : sous-table de A8, colonne
// de A9 imposée ou board de rivière au dr, et leurs drm.
function _specBoard(mb, i, ctx){
  let s = mb.tablesParBoard ? mb.tablesParBoard[i - 1] : ctx.parBoard ? ctx.parBoard[i - 1] : ctx.table;
  s = Object.assign({}, typeof s === 'string' ? {table: s} : s);
  if(s.table && i === 1 && ctx.ouest) s.table = ctx.ouest;
  if(s.drmA9 === undefined) s.drmA9 = mb.drmA9 || 0;
  s.drmA8 = (s.drmA8 || mb.drmA8 || 0) + (i === 1 && mb.drmA8Ouest ? mb.drmA8Ouest : 0);
  return s;
}
// choixA8 : sous-tables de A8 choisies par le joueur, une par board d'ouest
// en est, pour une mission qui les laisse au choix (Mission 11) ; sans
// choix, la première de la liste.
function tirerBoards(mis, des, J, R, dispo, choixA8){
  const mb = mis.mapboards;
  R.boards = [];
  // 1. Configuration, quand la mission en propose plusieurs.
  R.configuration = mb.configurations && mb.configurations.length === 1 ? mb.configurations[0] : undefined;
  if(mb.configurations && mb.configurations.length > 1){
    if(mb.configDr){
      const j = _jet(des, 'dr', 'Other');
      const l = ligne(mb.configDr, j.final);
      R.configuration = l.valeur;
      J.ajouter({etape: 'Configuration des boards', regle: 'S13 (mission)', table: `Mission ${mis.id} [${l.cle}]`,
        de: 'dr', cat: 'Other', bruts: j.bruts, final: j.final, resultat: `configuration ${l.valeur}`,
        effet: mb.configDrConvention ? `convention VASLweb : ${mb.configDr.map(([k, c]) => `${k} ${c}`).join(' / ')} (le livret ne le dit pas)` : ''});
    } else {
      J.ajouter({etape: 'Configuration des boards', regle: 'S13 (mission)', table: `Mission ${mis.id}`,
        resultat: `${mb.configurations.join(' ou ')} : tirage non transcrit`, effet: 'à saisir'});
      R.aSaisir.push(`Mission ${mis.id} : dr de la configuration (${mb.configurations.join('/')}) et place des boards`);
    }
  }
  // Sous-table de A8 commune à tous les boards : tirée au dr (Mission 8)
  // ou au choix du joueur (Mission 11 : la première par défaut).
  const ctx = {table: mb.table};
  if(mb.tableDr){
    const conv = mb.tableDrConvention ? `convention VASLweb : ${mb.tableDr.map(([k, t]) => `${k} ${t}`).join(' / ')}, sinon relancé (le livret ne le dit pas)` : '';
    for(let essai = 0; !ctx.tableTiree; essai++){
      if(essai >= 50) throw new Error(`Mission ${mis.id} : sous-table de A8, trop de relances`);
      const j = _jet(des, 'dr', 'Other');
      const l = ligne(mb.tableDr, j.final);
      const e = J.ajouter({etape: 'Sous-table A8', regle: 'S13 (mission)', table: `Mission ${mis.id}` + (l ? ` [${_plage(l.cle)}]` : ''), de: 'dr', cat: 'Other',
        bruts: j.bruts, final: j.final, resultat: l ? `${l.valeur} pour tous les boards` : 'aucune', effet: conv});
      if(!l){ e.effet = 'relance ; ' + conv; e.relance = true; continue; }
      ctx.table = ctx.tableTiree = l.valeur;
    }
  }
  if(mb.choixJoueur){
    const liste = mb.choixJoueur.join('/');
    const choisi = Array.isArray(choixA8) && choixA8.length > 0;
    ctx.parBoard = [];
    for(let i = 1; i <= mb.initialCount; i++){
      const t = choisi ? choixA8[i - 1] : mb.choixJoueur[0];
      if(!mb.choixJoueur.includes(t)) throw new Error(`Mission ${mis.id}, board ${i} : sous-table « ${t} » hors du choix (${liste})`);
      ctx.parBoard.push(t);
    }
    J.ajouter({etape: 'Sous-table A8', regle: 'S13 (mission)', table: `Mission ${mis.id}`,
      resultat: ctx.parBoard.map((t, i) => `board ${i + 1} : ${t}`).join(', '),
      effet: choisi ? `choix du joueur (${liste})` : `au choix du joueur (${liste}) : aucun choix, ${mb.choixJoueur[0]} par défaut`});
    if(!choisi) R.aSaisir.push(`Mission ${mis.id} : sous-table de A8 au choix du joueur (${liste}) pour chaque board — ${mb.choixJoueur[0]} prise par défaut`);
  }
  // Board ouest tiré sur une autre table sur un dr (Missions 9 et 14).
  if(mb.ouestA8b){
    const j = _jet(des, 'dr', 'Other');
    const oui = !!ligne([[mb.ouestA8b.dr, true]], j.final);
    if(oui) ctx.ouest = mb.ouestA8b.table;
    J.ajouter({etape: 'Board ouest : table', regle: 'S13 (mission)', table: `Mission ${mis.id} [${_plage(mb.ouestA8b.dr)}]`, de: 'dr', cat: 'Other',
      bruts: j.bruts, final: j.final, resultat: oui ? mb.ouestA8b.table : (mb.table || ctx.table),
      effet: `board le plus à l'ouest sur ${mb.ouestA8b.table} si dr ${_plage(mb.ouestA8b.dr)}`});
  }
  const exclus = mb.exclureTypes || [];
  // Un board à la place i (1 = ouest) : colonne, numéro, alignement.
  const tirerUn = i => {
    const sp = _specBoard(mb, i, ctx);
    let col = null, b = null;
    if(sp.boardDr){
      // Board de rivière tiré au dr (Missions 13, 17, 18).
      const j = _jet(des, 'dr', 'Other');
      const l = ligne(sp.boardDr, j.final);
      const nom = nomBoardVASL(l.valeur);
      J.ajouter({etape: `Board ${i} (rivière)`, regle: 'S13 (mission)', table: `Mission ${mis.id} [${_plage(l.cle)}]`, de: 'dr', cat: 'Other',
        bruts: j.bruts, final: j.final, resultat: `board ${nom}`,
        effet: sp.boardDrConvention ? `convention VASLweb : ${sp.boardDr.map(([k, x]) => `${k} ${x}`).join(' / ')} (le livret dit « 7, 8 ou 40 » sans chiffrer le dr)` : ''});
      if(!dispo.includes(nom)) throw new Error(`board ${nom} absent de VASL`);
      b = {rang: i, colonne: 'rivière', numero: l.valeur, nom};
    } else if(sp.colonne){
      col = sp.colonne;
      J.ajouter({etape: `Board ${i} colonne`, regle: 'S13 (mission)', table: `Mission ${mis.id}`, resultat: col, effet: `colonne ${col} de A9 imposée, sans A8`});
    } else {
      // 2. A8 : la colonne de terrain.
      const sousA8 = _T.A8[sp.table];
      if(!sousA8) throw new Error(`table ${sp.table} absente`);
      const j8 = _jet(des, 'DR', 'Other', sp.drmA8);
      const l8 = ligne(sousA8, j8.final);
      if(!l8) throw new Error(`${sp.table} : aucune ligne pour ${j8.final}`);
      col = l8.valeur;
      J.ajouter({etape: `Board ${i} colonne`, regle: '13.21', table: `${sp.table} [${_plage(l8.cle)}]`, de: 'DR', cat: 'Other',
        bruts: j8.bruts, drm: sp.drmA8, drmOrigine: sp.drmA8 ? `Mission ${mis.id}` : '', final: j8.final, resultat: col});
    }
    // 3. A9 : le board ; 13.22, relancé s'il manque à VASL ou s'il est déjà en jeu
    // (et, selon la mission, s'il est d'un type exclu).
    for(let essai = 0; essai < 50 && !b; essai++){
      const j9 = _jet(des, 'DR', 'Other', sp.drmA9);
      let cell = _T.A9[col][Math.min(12, Math.max(1, j9.final))];
      const e = J.ajouter({etape: `Board ${i} numéro`, regle: '13.22', table: `A9 ${col}`, de: 'DR', cat: 'Other',
        bruts: j9.bruts, drm: sp.drmA9, drmOrigine: sp.drmA9 ? `Mission ${mis.id}` : '', final: j9.final});
      if(Array.isArray(cell)){
        e.resultat = cell.map(([k, x]) => `${k} ${x}`).join(' / ');
        e.effet = '→ jet suivant';
        const s = _jet(des, 'dr', 'Other');
        const ls = ligne(cell, s.final);
        cell = ls.valeur;
        J.ajouter({etape: `Board ${i} numéro (sous-dr)`, regle: '13.22', table: `A9 ${col} [${ls.cle}]`, de: 'dr', cat: 'Other',
          bruts: s.bruts, final: s.final, resultat: cell});
      } else e.resultat = cell;
      const nom = nomBoardVASL(cell);
      const fin = J.lignes[J.lignes.length - 1];
      if(exclus.includes(_typeBoard(cell))){ fin.effet = `relance : board « ${_typeBoard(cell)} » exclu (Mission ${mis.id})`; fin.relance = true; continue; }
      if(!dispo.includes(nom)){ fin.effet = `relance : board ${nom} absent de VASL (13.22)`; fin.relance = true; continue; }
      if(R.boards.some((x, k) => k !== i - 1 && x.nom === nom)){ fin.effet = `relance : board ${nom} déjà en jeu (13.22, 13.3)`; fin.relance = true; continue; }
      fin.effet = `board ${nom}`;
      b = {rang: i, colonne: col, numero: cell, nom, table: sp.colonne ? null : sp.table};
    }
    if(!b) throw new Error(`Board ${i} : trop de relances (13.22)`);
    // 4. 13.23 Alignement : dr <= 3, le numéro va vers le nord (ou la
    // direction que donne la mission pour sa configuration).
    const ja = _jet(des, 'dr', 'Other');
    // dr > 3 : l'alignement inverse (sud ; ouest quand la mission met
    // l'est sur dr <= 3).
    const exc = mb.alignementParConfig || {};
    const sens = d => ja.final <= 3 ? d : _OPPOSE[d];
    let res;
    if(R.configuration !== undefined || !Object.keys(exc).length){
      b.alignement = sens(exc[R.configuration] || 'nord');
      res = _ALIGN[b.alignement];
    } else {
      b.alignement = null;
      res = `${_ALIGN[sens('nord')]}, sauf configuration ${Object.entries(exc).map(([c, d]) => `${c} : ${_ALIGN[sens(d)]}`).join(', ')}`;
    }
    J.ajouter({etape: `Board ${i} alignement`, regle: '13.23', table: '—', de: 'dr', cat: 'Other',
      bruts: ja.bruts, final: ja.final, resultat: res, effet: b.alignement === null ? 'selon la configuration' : ''});
    b.alignementTexte = res;
    return b;
  };
  // 13.231 : un Road Network du FBE à l'EBE (celui des boards déjà posés) ;
  // sinon l'alignement inverse ; sinon le board est écarté et un autre tiré.
  const placer = i => {
    for(let essai = 1; ; essai++){
      if(essai > 50) throw new Error(`Board ${i} : aucun Road Network après ${essai - 1} boards (13.231)`);
      const b = tirerUn(i);
      if(!mb.roadNetwork) return b;
      const nb = Math.max(R.boards.length, i);
      const avec = al => {
        const bs = R.boards.slice(0, nb);
        bs[i - 1] = Object.assign({}, b, {alignement: al});
        return _reseauRoutier(_resumePartiel(R, bs));
      };
      let r = avec(b.alignement);
      if(r.manque){
        J.ajouter({etape: `Board ${i} Road Network`, regle: '13.231', table: '—', resultat: 'non vérifié', effet: r.manque});
        R.aSaisir.push(`Board ${b.nom} : Road Network (13.231) à vérifier à la main — ${r.manque}`);
        return b;
      }
      if(r.ok){
        J.ajouter({etape: `Board ${i} Road Network`, regle: '13.231', table: '—', resultat: _texteReseau(r), effet: `boards ${nb > 1 ? '1-' + nb : '1'}, du FBE à l'EBE`});
        return b;
      }
      const inv = _OPPOSE[b.alignement];
      r = avec(inv);
      if(r.ok){
        b.alignement = inv;
        b.alignementTexte = _ALIGN[inv] + ' (inversé, 13.231)';
        J.ajouter({etape: `Board ${i} Road Network`, regle: '13.231', table: '—', resultat: _texteReseau(r),
          effet: `aucun dans l'alignement tiré : alignement inversé, ${_ALIGN[inv]}`});
        return b;
      }
      J.ajouter({etape: `Board ${i} Road Network`, regle: '13.231', table: '—', resultat: 'aucun Road Network',
        effet: `board ${b.nom} écarté (dans les deux sens) : un autre board est tiré`, relance: true});
    }
  };
  for(let i = 1; i <= mb.initialCount; i++) R.boards.push(placer(i));
  if(mb.roadNetwork) _reseauFinal(mis, mb, des, J, R, placer);
  // Moitié de la carte en jeu (Mission 6), après l'alignement.
  if(mb.moitie){
    const j = _jet(des, 'dr', 'Other');
    const l = ligne(mb.moitie, j.final);
    R.moitie = l.valeur;
    J.ajouter({etape: 'Moitié en jeu', regle: 'S13 (mission)', table: `Mission ${mis.id} [${_plage(l.cle)}]`, de: 'dr', cat: 'Other',
      bruts: j.bruts, final: j.final, resultat: `moitié ${l.valeur}`, effet: 'rangée Q exclue'});
    R.aSaisir.push(`Mission ${mis.id} : seule la moitié ${l.valeur} de la carte est en jeu (rangée Q exclue) — à marquer à la main`);
  }
  // « Fortress » (Mission 6) : le VPO du board le plus à l'est.
  if(mis.fortress){
    const est = R.boards[R.boards.length - 1];
    const f = mis.fortress[String(+est.nom)];
    R.fortress = f ? {board: est.nom, hexes: f} : null;
    J.ajouter({etape: 'Fortress', regle: '14 (mission)', table: `Mission ${mis.id}`, resultat: f ? `board ${est.nom} : ${f.join(' ou ')}` : `board ${est.nom} absent du tableau`,
      effet: f ? 'celui de la moitié en jeu' : 'à saisir'});
    R.aSaisir.push(f ? `Mission ${mis.id} : Fortress en ${est.nom}${f[0]} ou ${est.nom}${f[1]} — celui de la moitié en jeu`
      : `Mission ${mis.id} : board ${est.nom} absent du tableau des Fortress`);
  }
}

// Après la pose des boards d'une mission à Road Network : Mission 15, un
// pont du Road Network sur un des deux boards les plus près de l'EBE
// (sinon relancer, en commençant par le board le plus près de l'EBE :
// convention VASLweb, on alterne ensuite les deux boards) ; pont de
// rivière d'office le long du Road Network (13.2311), A9a si plusieurs
// rangées conviennent ; le Road Network retenu dans R.reseau.
function _reseauFinal(mis, mb, des, J, R, placer){
  const calc = (col = {}) => _reseauRoutier(_resumePartiel(R, R.boards.slice()), col);
  let r = calc();
  if(r.manque) return;
  const n = R.boards.length;
  if(mb.pontReseauEst){
    const proches = () => R.boards.slice(Math.max(0, n - 2)).map(b => b.nom);
    for(let essai = 0; ; essai++){
      const ponts = r.ok ? r.ponts.filter(p => proches().includes(p.board)) : [];
      const ok = ponts.length > 0;
      J.ajouter({etape: 'Pont du Road Network', regle: `S13 (Mission ${mis.id})`, table: '—',
        resultat: ok ? ponts.map(p => p.board + (p.riviere ? ` rangée ${p.col} (rivière)` : p.hexes[0])).join(', ') : 'aucun',
        effet: ok ? `sur un des deux boards les plus près de l'EBE (${proches().join(', ')})`
          : `aucun sur ${proches().join(', ')} : le board ${essai % 2 === 0 || n < 2 ? n : n - 1} est retiré`, relance: !ok});
      if(ok) break;
      if(essai >= 100) throw new Error(`Mission ${mis.id} : aucun pont du Road Network après ${essai} relances`);
      const k = essai % 2 === 0 || n < 2 ? n : n - 1;
      R.boards[k - 1] = placer(k);
      r = calc();
    }
  }
  if(!r.ok) return;
  // Pont de rivière d'office : une rangée par board de rivière traversé.
  const colonnes = {};
  for(const nom of [...new Set(r.traversees.map(t => t.board))]){
    const cols = r.traversees.filter(t => t.board === nom).map(t => t.col);
    if(cols.length === 1){ colonnes[nom] = cols; continue; }
    for(let essai = 0; !colonnes[nom]; essai++){
      if(essai >= 50) throw new Error(`Board ${nom} : A9a, trop de relances (13.2311)`);
      const j = _jet(des, 'dr', 'Other'), l = ligne(_T.A9a.lignes, j.final);
      const tirees = l.cle === 'ge5' ? [] : l.valeur.split(' et ').map(x => x.endsWith('*') ? _T.A9a.etoile[String(+nom)] : x);
      const gardees = tirees.filter(c => cols.includes(c));
      J.ajouter({etape: `Board ${nom} pont du Road Network`, regle: '13.2311', table: `A9a [${_plage(l.cle)}]`, de: 'dr', cat: 'Other',
        bruts: j.bruts, final: j.final, resultat: tirees.length ? 'rangée ' + tirees.join(' et ') : l.valeur,
        effet: gardees.length ? `rangées possibles ${cols.join(', ')} : pont en ${gardees.join(' et ')}` : `aucune des rangées ${cols.join(', ')} : relance`,
        relance: !gardees.length});
      if(gardees.length) colonnes[nom] = gardees;
    }
  }
  if(Object.keys(colonnes).length) r = calc(colonnes);
  const loc = x => x.locs[0].board + x.locs[0].hex;
  R.reseau = {longueur: r.longueur, tours: Math.ceil(r.longueur / 5), colonnes,
    hexes: r.noeuds.slice().sort((a, b) => a.d1 - b.d1).map(loc),
    carrefours: r.carrefours.map(loc),
    ponts: r.ponts.map(p => ({board: p.board, hexes: p.hexes, riviere: p.riviere, col: p.col}))};
  J.ajouter({etape: 'Road Network', regle: '13.231', table: '—', resultat: _texteReseau(r),
    effet: `${R.reseau.hexes.length} hexes (branches de même longueur comprises) ; nombre minimum de tours ${r.longueur} ÷ 5 = ${R.reseau.tours} (FRU)`
      + (R.reseau.ponts.length ? ` ; ponts : ${R.reseau.ponts.map(p => p.board + (p.riviere ? ` rangée ${p.col} (${p.hexes[0]}-${p.hexes[p.hexes.length - 1]})` : p.hexes[0])).join(', ')}` : '')});
}
// Les boards tirés, prêts pour le BoardSwapper (js/boards.js).
// Repère : le nord de la mission est d'un côté de l'écran (nordEcran de
// la mission pour sa configuration) ; le FBE est toujours le bord ouest
// (glossaire SASL). Dans VASL, les boards sont en paysage et le numéro est
// imprimé sur le petit côté gauche : un numéro à gauche de l'écran = sens
// normal, à droite = board retourné (flip, 180°) ; en haut ou en bas,
// impossible dans VASL.
const _ECRAN = ['haut', 'droite', 'bas', 'gauche'];
const _BOUSSOLE = ['nord', 'est', 'sud', 'ouest'];
function ecranDe(direction, nordEcran){
  const k = _ECRAN.indexOf(nordEcran);
  return _ECRAN[(k + _BOUSSOLE.indexOf(direction)) % 4];
}
function boardsPourBoardSwapper(R){
  if(!R.boards || !R.boards.length) return null;
  const r = _boardsGrille(R);
  _avisEau(R, r);
  return r;
}
// Ponts et cours d'eau tirés : options Terrain SSR de VASL à cocher
// (overlay de pont de rivière), et avis pour ce qui se pose à la main.
function _avisEau(R, r){
  r.options = [];
  for(const E of R.eau || []){
    for(const P of E.ponts)
      r.avis.push(`board ${E.board} ${P.hex} : pont d'un hex ${P.intact ? 'intact, ' + P.type : 'détruit (décombres au niveau Depression)'} (13.5)`);
    for(const P of (E.riviere ? E.riviere.ponts : [])){
      if(P.vasl){
        r.options.push({board: E.board, option: P.vasl.option, regle: P.vasl.regle});
        r.avis.push(`board ${E.board} : pont de rivière ${P.vasl.hexes}, ${P.type} (13.6) — overlay VASL « ${P.vasl.option} »`);
      } else r.avis.push(`board ${E.board} : pont de rivière rangée ${P.rangee}, ${P.type} (13.6) — aucun overlay VASL, à poser à la main`);
    }
    if(E.riviere && !E.riviere.ponts.length) r.avis.push(`board ${E.board} : aucun pont de rivière (13.6)`);
  }
}
function _boardsGrille(R){
  const mb = R.mapboards || {};
  const c = R.configuration;
  const plan = mb.plans && c !== undefined ? mb.plans[c] : null;
  const nordEcran = mb.nordEcran && c !== undefined ? mb.nordEcran[c] : null;
  const avis = [];
  if(!plan || !nordEcran){
    avis.push(`disposition ${c !== undefined ? 'de la configuration ' + c + ' ' : ''}non transcrite : boards posés en rangée, dans l'ordre du tirage`);
    const boards = R.boards.map((b, i) => ({nom: b.nom, reversed: false, col: i, row: 0}));
    for(const b of R.boards) avis.push(`board ${b.nom} : ${b.alignementTexte} (13.23) — sens à régler dans la grille`);
    return {boards, avis};
  }
  // Place à l'écran de chaque board : ses pas vers l'est et vers le sud
  // dans le repère de la mission, tournés comme le nord à l'écran.
  const pas = {haut: [0, -1], droite: [1, 0], bas: [0, 1], gauche: [-1, 0]};
  const est = pas[ecranDe('est', nordEcran)], sud = pas[ecranDe('sud', nordEcran)];
  const places = R.boards.map((b, i) => {
    const p = plan[i] || {ouest: i, nord: 0};
    return [p.ouest * est[0] + p.nord * sud[0], p.ouest * est[1] + p.nord * sud[1]];
  });
  const x0 = Math.min(...places.map(p => p[0])), y0 = Math.min(...places.map(p => p[1]));
  const fbe = ecranDe('ouest', nordEcran);
  avis.push(`configuration ${c} : nord ${{haut: 'en haut', bas: 'en bas', gauche: 'à gauche', droite: 'à droite'}[nordEcran]}, FBE = ${fbe}`);
  const boards = R.boards.map((b, i) => {
    const ecran = b.alignement ? ecranDe(b.alignement, nordEcran) : null;
    if(ecran === 'haut' || ecran === 'bas') throw new Error(`board ${b.nom} : numéro ${ecran === 'haut' ? 'en haut' : 'en bas'} de l'écran, impossible dans VASL`);
    const reversed = ecran === 'droite';
    avis.push(`board ${b.nom} : ${b.alignementTexte} → numéro ${ecran === 'droite' ? 'à droite (retourné)' : 'à gauche'}`);
    return {nom: b.nom, reversed, col: places[i][0] - x0, row: places[i][1] - y0};
  });
  return {boards, avis, fbe};
}

// ── La fiche INFO de VASL (ScenInfo : SAN et pièges, Axis / Allied)
// d'après le résumé. Le camp VASL de chacun se déduit de sa nationalité
// (SASL_CAMPS_VASL), jamais « FRIENDLY = Axis » : SAN FRIENDLY et SAN
// ENEMY dans leur camp, Boobytrap Level dans celui de l'ENEMY, « ? »
// (aucun piège) dans l'autre. null : rien à reporter (mission non
// transcrite) ; erreur si un camp manque ou si les deux sont du même camp.
function ficheInfo(R){
  if(!R.transcrite) return null;
  const f = _CAMPS[R.friendly], e = _CAMPS[R.enemy];
  if(!f || !e) throw new Error(`camp VASL inconnu pour ${!f ? R.friendly : R.enemy}`);
  if(f === e) throw new Error(`FRIENDLY ${R.friendly} et ENEMY ${R.enemy} du même camp VASL (${f})`);
  const fi = {};
  fi['san' + f] = R.friendlySAN;
  fi['san' + e] = R.enemySAN;
  fi['bb' + e] = R.boobytrap === null || R.boobytrap === undefined ? '?' : R.boobytrap;
  fi['bb' + f] = '?';
  return fi;
}

// ── Le Campaign Game Roster rempli d'après le résumé : où va chaque
// pion de la carte « SASL Campaign Roster ». {pile} : une pile de départ
// de la carte (SetupStack), déplacée dans {region} si elle est donnée ;
// {gpid} : un pion de la palette posé dans {region} ; {image} : la face
// à montrer. manque : ce qui reste à poser par le joueur.
function placementsRoster(R){
  const out = [], manque = [];
  if(R.attitude) out.push({pile: _ROSTER.attitude.pile, image: _ROSTER.attitude.images[R.attitude], quoi: `Attitude ${R.attitude}`});
  if(R.enemyAC !== undefined) out.push({pile: _ROSTER.ac.pile, region: _ROSTER.ac.region(R.enemyAC), quoi: `AC# ${R.enemyAC}`});
  if(R.friendlyRE) out.push({pile: _ROSTER.reFriendly.pile, region: _ROSTER.reFriendly.region(R.friendlyRE), quoi: `FRIENDLY RE# ${R.friendlyRE}`});
  if(R.enemyRE) out.push({pile: _ROSTER.reEnemy.pile, region: _ROSTER.reEnemy.region(R.enemyRE), quoi: `ENEMY RE# ${R.enemyRE}`});
  const s = _ROSTER.suspectNationalite[R.enemy];
  if(s) out.push({gpid: s.gpid, region: _ROSTER.enemy, quoi: `S? ${s.nationalite} (nationalité ENEMY)`});
  else manque.push(`S? de nationalité ${R.enemy} dans la case ENEMY`);
  manque.push(`un pion ${R.friendly} (SMC ou MMC) dans la case FRIENDLY (${_ROSTER.friendly}), pour l'activation (S2.7)`);
  if(!R.transcrite) manque.push('Attitude, AC# et RE# : mission non transcrite');
  return {carte: _ROSTER.carte, board: _ROSTER.board, placements: out, manque};
}

// ── Journal : export texte et CSV, et relecture des dés pour le rejeu.
const COLONNES = ['#', 'Étape', 'Règle', 'Table', 'Dé', 'Cat.', 'Dés bruts', 'drm', 'Final', 'Résultat', 'Effet'];
const _cellules = e => [e.n, e.etape, e.regle, e.table, e.de, e.cat, e.bruts.join('+'),
  e.drm ? (e.drm > 0 ? '+' : '') + e.drm + (e.drmOrigine ? ' (' + e.drmOrigine + ')' : '') : '0',
  e.final === null ? '' : e.final, e.resultat, e.effet];
// Version du générateur : à augmenter quand les jets changent (tables,
// ordre, étapes). 1 : A7 et paramètres ; 2 : + configuration, boards et
// alignement (étape 2). Un journal sans « generateur= » est de la version 1.
const GENERATEUR = 13;  // 3 : ponts et cours d'eau (13.4-13.6) ; 4 : OB FRIENDLY ; 5 : S? 4.1e (A6d, chits, A6f) ; 6 : S? posés, total ≥ 15 ou tout refaire ; 7 : météo, EC, vent ; 8 : les 21 missions ; 9 : VPO (S14, A10a) et S? 4.1a-d ; 10 : S? des Missions 17 et 18 ; 11 : Road Network (13.231), S? des Missions 5 et 15 ; 12 : réserve de S? des Missions 9 à 13 (4.2) ; 13 : leaders de l'achat (H1.8-.82, Leader Exchange DR) et US# (A1.6)
const _entete = p => `# SASL v1 ; generateur=${GENERATEUR} ; friendly=${p.friendly} ; enemy=${p.enemy} ; date=${p.date} ; posture=${p.postureDemandee || p.posture}`
  + (p.missionImposee ? ` ; mission=${p.missionImposee}` : '')
  + (p.choixA8 && p.choixA8.length ? ` ; choixA8=${p.choixA8.join(',')}` : '')
  + (p.ob ? ` ; ob=${p.ob.mode}${p.ob.mode === 'achat' ? ':' + (p.ob.achat || []).filter(x => x.n > 0).map(x => `${x.unite}*${x.n}`).join(',') : ''}` : '');

function versTexte(g){
  return [_entete(g.params), COLONNES.join(' | '), ...g.journal.map(e => _cellules(e).join(' | '))].join('\n') + '\n';
}
function versCSV(g){
  const q = v => { const s = String(v); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [_entete(g.params), COLONNES.map(q).join(';'), ...g.journal.map(e => _cellules(e).map(q).join(';'))].join('\n') + '\n';
}

// Relit un journal exporté (texte ou CSV) : les paramètres et la suite
// des dés, dans l'ordre.
function lireJournal(texte){
  const lignes = texte.replace(/\r/g, '').split('\n').filter(l => l.trim());
  const tete = lignes.find(l => l.startsWith('# SASL'));
  if(!tete) throw new Error('journal SASL illisible : en-tête « # SASL » absent');
  const params = {};
  for(const morceau of tete.replace(/^# SASL v\d+\s*;?/, '').split(';')){
    const m = /^\s*(\w+)=(.*?)\s*$/.exec(morceau);
    if(m) params[m[1]] = m[2];
  }
  const p = {friendly: params.friendly, enemy: params.enemy, date: params.date, posture: params.posture,
             missionImposee: params.mission ? +params.mission : null};
  if(params.choixA8) p.choixA8 = params.choixA8.split(',').filter(Boolean);
  if(params.ob){
    const [mode, liste] = params.ob.split(':');
    p.ob = {mode};
    if(mode === 'achat') p.ob.achat = (liste || '').split(',').filter(Boolean).map(x => { const [unite, n] = x.split('*'); return {unite, n: +n}; });
  }
  const generateur = params.generateur ? +params.generateur : 1;
  const sep = lignes.some(l => l.startsWith('#;') || l.startsWith('"#";')) ? ';' : '|';
  const des = [], rangs = [];
  for(const l of lignes){
    if(l.startsWith('#')) continue;
    const c = sep === '|' ? l.split(' | ') : _csv(l);
    if(!/^\d+$/.test(String(c[0]).trim())) continue;
    rangs.push(c.map(x => String(x).trim()).join(' | '));
    const de = String(c[4]).trim(), bruts = String(c[6]).trim();
    if(de === 'chit'){ des.push({type: 'chit', valeurs: [bruts]}); continue; }
    if(de !== 'DR' && de !== 'dr') continue;
    des.push({type: de, valeurs: bruts.split('+').map(Number)});
  }
  return {params: p, des, rangs, generateur};
}
function _csv(l){
  const r = []; let cur = '', q = false;
  for(let i = 0; i < l.length; i++){
    const ch = l[i];
    if(q){ if(ch === '"' && l[i + 1] === '"'){ cur += '"'; i++; } else if(ch === '"') q = false; else cur += ch; }
    else if(ch === '"') q = true;
    else if(ch === ';'){ r.push(cur); cur = ''; }
    else cur += ch;
  }
  r.push(cur);
  return r;
}

// Source de dés imposés : une file (« 3+4 5 2,2 » ou la liste d'un
// journal) ; ensuite, la source de secours (null : erreur).
function lireDesImposes(s){
  return (s || '').split(/[\s;]+/).filter(Boolean).map(t => {
    if(/^[A-Z]{1,2}$/.test(t)){
      if(!LETTRES.includes(t)) throw new Error('Letter Chit illisible : ' + t);
      return {type: 'chit', valeurs: [t]};
    }
    const v = t.split(/[+,]/).map(Number);
    if(v.some(x => !(x >= 1 && x <= 6))) throw new Error('dé imposé illisible : ' + t);
    if(v.length > 2) throw new Error('dé imposé illisible : ' + t);
    return {type: v.length === 2 ? 'DR' : 'dr', valeurs: v};
  });
}
function desImposes(file, secours, surImpose){
  let i = 0;
  const tirer = (type, cat) => {
    if(i < file.length){
      const x = file[i++];
      if(x.type !== type) throw new Error(`dé imposé n° ${i} : ${x.type} donné, ${type} attendu (${cat})`);
      if(surImpose) surImpose(type, cat, x.valeurs);
      return x.valeurs.slice();
    }
    if(!secours) throw new Error(`plus de dés imposés : ${type} attendu (${cat})`);
    return secours[type](cat);
  };
  const chit = (cat, restantes) => {
    if(i < file.length){
      const x = file[i++];
      if(x.type !== 'chit') throw new Error(`dé imposé n° ${i} : ${x.type} donné, Letter Chit attendu (${cat})`);
      if(surImpose) surImpose('chit', cat, x.valeurs);
      return x.valeurs[0];
    }
    if(!secours || !secours.chit) throw new Error(`plus de dés imposés : Letter Chit attendu (${cat})`);
    return secours.chit(cat, restantes);
  };
  return {DR: cat => tirer('DR', cat), dr: cat => tirer('dr', cat), chit, utilises: () => i};
}

// Compare deux journaux, ligne par ligne (rejeu = non-régression). Un
// journal est une liste d'entrées, ou les lignes relues d'un export
// (lireJournal(...).rangs).
const _rang = e => typeof e === 'string' ? e : _cellules(e).map(x => String(x).trim()).join(' | ');
function comparer(a, b){
  const diffs = [];
  const n = Math.max(a.length, b.length);
  for(let i = 0; i < n; i++){
    const x = a[i] ? _rang(a[i]) : '(absent)', y = b[i] ? _rang(b[i]) : '(absent)';
    if(x !== y) diffs.push({n: i + 1, avant: x, apres: y});
  }
  return diffs;
}

// Pour les essais : S14 et S4.1a-d sur un résumé fait à la main.
const _essais = {_bordEntree, tirerVPO, tirerSuspects, _geo, _reseauRoutier, tirerBoards, tirerEau};
return {_essais, repartitionLeaders, entreeS, saisirUSReserve, actionsEnJeu, borne, ligne, mois, elr, dansPeriode, piecesOB, coutAchat, equivalentSquads, LETTRES, choisirMission, genererMission, placementsRoster, ficheInfo, nomBoardVASL, boardsPourBoardSwapper, versTexte, versCSV, lireJournal,
        lireDesImposes, desImposes, comparer, GENERATEUR, ecranDe, COLONNES, POSTURES, DATES_V1};
})();
if(typeof module === 'object' && module.exports) module.exports = saslMoteur;
