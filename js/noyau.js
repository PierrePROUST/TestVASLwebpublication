// ═══════════════════════════════════════════════════════════════
// VASL — CARTE ET PIONS
// Repris de baseVaslWeb : lecture du .vsav, disposition des boards
// d'après ASLBoardPicker, images tirées du dépôt GitHub de VASL,
// recadrage, retournement, zoom et repeint des SSR de terrain ; puis
// les pions : import, palette du module, export .vsav et .vlog.
// ═══════════════════════════════════════════════════════════════
const SC = 1.6;                       // échelle d'affichage, comme l'original
const BOARD_MARGIN = 400;             // marge de carte VASSAL

// ── Version du module VASL : la bêta (branche develop du dépôt, d'où sont
// faites les bêtas) ou la dernière version stable (son tag, « v6.7.4 »).
// Préférence du poste (Préférences ▸ Général), lue une fois au chargement :
// en changer recharge la page. Seul le module (dist/ : buildFile, images,
// métadonnées) suit ce choix. Les boards et les overlays viennent toujours
// de develop, comme dans VASL : le buildFile de la version stable y prend
// aussi les siens (boardRepositoryURL, overlayRepositoryURL).
const VASL_DEPOT = 'https://raw.githubusercontent.com/vasl-developers/vasl/';
const VASL_TAGS_URL = 'https://api.github.com/repos/vasl-developers/vasl/tags?per_page=100';
const CLE_VASL_BASE = 'aslweb.vaslBase', CLE_VASL_STABLE = 'aslweb.vaslStable';
const VASL_STABLE_CONNUE = 'v6.7.4';   // sert tant que la liste des tags n'a pas été lue
// Un tag stable est « vX.Y.Z » seul (« v6.7.5-beta2 » n'en est pas un).
const _numVASL = t => { const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(t || ''); return m ? m[1] * 1e6 + m[2] * 1e3 + +m[3] : 0; };
const _plusRecenteStable = tags => tags.reduce((a, b) => _numVASL(b) > _numVASL(a) ? b : a, VASL_STABLE_CONNUE);
const vaslStable = () => _plusRecenteStable([_lirePref(CLE_VASL_STABLE)]);
const VASL_EN_STABLE = _lirePref(CLE_VASL_BASE) === 'stable';
const VASL_REF = VASL_EN_STABLE ? vaslStable() : 'develop';
// L'autre base : une image absente de la base choisie y est cherchée.
const VASL_REF_SECOURS = VASL_EN_STABLE ? 'develop' : vaslStable();

// Cherche la dernière version stable et la retient pour le prochain
// chargement ; rend son tag. Hors ligne ou API indisponible, rend celle
// déjà connue. Le tag n'est retenu que si son module se télécharge.
async function chercherVaslStable(){
  const connue = vaslStable();
  const lire = async url => {
    const c = new AbortController(), fin = setTimeout(() => c.abort(), 6000);
    try {
      const r = await fetch(url, {signal: c.signal});
      if(!r.ok) throw new Error('HTTP ' + r.status);
      return await r.text();
    } finally { clearTimeout(fin); }
  };
  try {
    const tag = _plusRecenteStable([connue, ...JSON.parse(await lire(VASL_TAGS_URL)).map(t => t.name)]);
    if(tag === connue) return connue;
    await lire(VASL_DEPOT + tag + '/dist/moduledata');
    localStorage.setItem(CLE_VASL_STABLE, tag);
    return tag;
  } catch(e){ return connue; }
}

const VASL_BOARDS_URL = VASL_DEPOT + 'develop/boards/bdFiles/';
const VASL_DIST_URL = VASL_DEPOT + VASL_REF + '/dist/';   // CounterMetadata.xml (pions et ligne de vue)
const VASL_BOARDDATA_URL = VASL_DIST_URL + 'boardData/';  // métadonnées et motifs partagés
const BOARD_W = 1800, BOARD_H = 645;  // board géomorphique standard
const HEX_COLS = 33, HEX_ROWS = 10;

let zoom = 1, _mapW = 0, _mapH = 0;
// Rotation de l'affichage de la carte, en degrés (0, 90, 180, 270), dans le
// sens horaire. Elle ne touche que la vue de ce joueur : les positions
// des pions, l'état de la partie et ce que voit l'adversaire n'en dépendent pas.
let _rotVue = [90, 180, 270].includes(+_lirePref('aslweb.rotation')) ? +_lirePref('aslweb.rotation') : 0;

// ── Journal
// Lignes de la page elle-même : « sys », et « alerte » pour un
// avertissement, une erreur ou un refus, que les filtres ne cachent jamais.
function chatLog(msg){
  const d = document.createElement('div');
  d.className = /^(⚠️|❌|🔒)/u.test(msg) ? 'sys alerte' : 'sys';
  d.textContent = msg;
  ajouterLigne(d);
}

// Une ligne au journal. Il ne redescend que si l'on était déjà en bas (à
// 40 px près) ; sinon, la lecture n'est pas interrompue et une pastille
// « ↓ n nouveaux » y ramène.
let _nouveauxChat = 0;
const _apresLigne = [];           // fonctions appelées pour chaque ligne ajoutée
function ajouterLigne(el){
  const j = document.getElementById('journal');
  const enBas = j.scrollHeight - j.scrollTop - j.clientHeight < 40;
  j.appendChild(el);
  if(enBas) j.scrollTop = j.scrollHeight;
  else if(el.offsetHeight){
    _nouveauxChat++;
    _majNouveauxChat();
  }
  for(const f of _apresLigne) f(el);
}
function _majNouveauxChat(){
  let b = document.getElementById('nouveauxChat');
  if(!_nouveauxChat){ if(b) b.hidden = true; return; }
  if(!b){
    b = document.createElement('button');
    b.type = 'button'; b.id = 'nouveauxChat'; b.className = 'nouveauxChat';
    b.addEventListener('pointerdown', e => e.preventDefault());
    b.addEventListener('click', () => { const j = document.getElementById('journal'); j.scrollTop = j.scrollHeight; _nouveauxChat = 0; _majNouveauxChat(); });
    document.getElementById('bas').appendChild(b);
  }
  b.hidden = false;
  b.textContent = `↓ ${_nouveauxChat} nouveau${_nouveauxChat > 1 ? 'x' : ''}`;
  const j = document.getElementById('journal');
  b.style.bottom = (document.getElementById('bas').getBoundingClientRect().bottom - j.getBoundingClientRect().bottom + 8) + 'px';
}

