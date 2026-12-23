// ═══ EXTENSIONS DU MODULE — ModuleExtension de VASSAL ═══
// Une extension (.vmdx) est une archive comme le module : son buildFile
// déclare des ExtensionElement, chacun ajoutant ses composants à celui du
// module que désigne son chemin (« Classe:nom/Classe/… », comme
// ComponentPathBuilder) — un onglet de la palette, des boutons de la
// carte. Ses images complètent celles du module. On fond son buildFile
// dans celui du module avant de lire la base : palette, PieceSlot par gpid
// et par chemin (Replace, PlaceMarker) en tiennent compte d'eux-mêmes.
// Les extensions viennent du dépôt de VASLweb (branche VASLweb de
// PierrePROUST/vasl), qui garde les .vmdx que VASL distribue à part.
const VASL_EXTENSIONS_URL =
  'https://raw.githubusercontent.com/PierrePROUST/vasl/VASLweb/extensions/';
// Les extensions de VASLweb ; un ajout (enregistrerAjout, js/interface.js)
// y met les siennes : SASL, « SASL Campaign Roster » (sasl/js/sasl.js).
const EXTENSIONS = ['Hideable Control Markers.vmdx'];
let _extPromesse = null;

// Les extensions lues : [{nom, version, doc, images}], sans celles qui
// manquent (une extension indisponible n'empêche rien d'autre).
function chargerExtensions(){
  if(!_extPromesse) _extPromesse = Promise.all(EXTENSIONS.map(_chargerExtension)).then(l => l.filter(Boolean));
  return _extPromesse;
}

async function _chargerExtension(nom){
  try {
    const r = await fetch(VASL_EXTENSIONS_URL + encodeURIComponent(nom));
    if(!r.ok) throw new Error('HTTP ' + r.status);
    const octets = await r.arrayBuffer();
    const files = await _zipRead(octets);
    const bf = _fichier(files, 'buildFile.xml') || _fichier(files, 'buildFile');
    if(!bf) throw new Error('pas de buildFile');
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(bf), 'application/xml');
    if(doc.getElementsByTagName('parsererror').length) throw new Error('buildFile illisible');
    const images = new Map();
    for(const [n, d] of files) if(/^images\//i.test(n) && d.length) images.set(n.substring(7), d);
    const x = doc.documentElement;
    return {nom: nom.replace(/\.vmdx$/i, ''), version: x.getAttribute('version') || '', taille: octets.byteLength, doc, images};
  } catch(e){
    chatLog(`⚠️ Extension « ${nom} » indisponible : ${e.message}`);
    return null;
  }
}

// Composant désigné par un chemin d'ExtensionElement, depuis la racine du
// module. Un segment « Classe:nom » choisit le premier enfant de cette
// classe qui porte ce nom (entryName, name, mapName…), « Classe » seule
// le premier de la classe.
function _composantDuChemin(racine, chemin){
  let el = racine;
  // Cible vide : le module lui-même (SASL Campaign Roster y ajoute sa carte).
  if(!chemin) return el;
  for(const seg of _splitUnescaped(chemin, '/')){
    const s = seg.replace(/\\(.)/g, '$1');
    const k = s.indexOf(':');
    const classe = k < 0 ? s : s.substring(0, k), nom = k < 0 ? null : s.substring(k + 1);
    el = [...el.children].find(c => c.tagName === classe && (nom === null
      || [c.getAttribute('entryName'), c.getAttribute('name'), c.getAttribute('mapName'),
          c.getAttribute('chartName'), c.getAttribute('configureName')].includes(nom)));
    if(!el) return null;
  }
  return el;
}

// Fond une extension dans le buildFile du module. Les composants ajoutés
// portent le nom de leur extension (attribut vaslwebExtension).
function fusionnerExtension(doc, ext){
  let n = 0;
  for(const ee of ext.doc.documentElement.children){
    if(!ee.tagName.endsWith('.ExtensionElement')) continue;
    const cible = _composantDuChemin(doc.documentElement, ee.getAttribute('target') || '');
    if(!cible){ console.warn('Extension ' + ext.nom + ' : cible introuvable', ee.getAttribute('target')); continue; }
    for(const c of ee.children){
      const copie = doc.importNode(c, true);
      copie.setAttribute('vaslwebExtension', ext.nom);
      cible.appendChild(copie);
      n++;
    }
  }
  return n;
}

// Composants de la carte de jeu qu'apportent les extensions : couches de
// pièces (LayeredPieceCollection et ses LayerControl), ombres de carte
// (MapShader, HCAMapShader), boutons de sélection (GlobalKeyCommandSelect,
// MassKeyCommandSelect) et leurs menus (ToolbarMenu), bouton des
// marqueurs à poser (DCMenus). HCRefresher (« Update All » : mise à jour
// des marqueurs posés avec une version antérieure de l'extension) n'est
// pas repris — VASLweb ne pose que ceux de la version courante.
function lireComposantsCarte(mod){
  const cartes = [...mod.children].filter(m => /\.(ASLMap|Map)$/.test(m.tagName));
  const carte = cartes.find(m => m.getAttribute('mapName') === 'Main Map') || cartes[0];
  const out = {calques: null, ombreurs: new Map(), outilsCarte: null};
  if(!carte) return out;
  const at = (e, n) => e.getAttribute(n) || '';
  const lpc = [...carte.children].find(c => c.tagName.endsWith('.LayeredPieceCollection'));
  if(lpc) out.calques = {
    prop: at(lpc, 'property') || 'Layer',
    ordre: at(lpc, 'layerOrder').split(',').map(x => x.trim()).filter(Boolean),
    controles: [...lpc.children].filter(c => /LayerControl/.test(c.tagName)).map(c => ({
      commande: at(c, 'command'), couches: at(c, 'layers').split(',').map(x => x.trim()).filter(Boolean),
      saut: at(c, 'skip') === 'true', bulle: at(c, 'tooltip') || at(c, 'description'), icone: at(c, 'icon')}))
  };
  const elements = new Map(), menus = [];
  let poser = null;
  for(const c of carte.children){
    const t = c.tagName.split('.').pop();
    if(/MapShader$/.test(t)){
      if(at(c, 'alwaysOn') !== 'true' && at(c, 'startsOn') !== 'true') continue;
      out.ombreurs.set(at(c, 'name'), {type: at(c, 'type') || 'Background', couleur: _couleurJava(at(c, 'color')),
        opacite: (parseInt(at(c, 'opacity'), 10) || 0) / 100, centresHors: t === 'HCAMapShader'});
    } else if(/^(GlobalKeyCommandSelect|MassKeyCommandSelect)$/.test(t)){
      // Cible (GlobalCommandTarget) : …|propriété rapide|nom|valeur|comparaison.
      const f = at(c, 'target').split('|');
      const rapide = f[10] === 'true';
      elements.set(at(c, 'buttonText'), {genre: 'sel', nom: at(c, 'buttonText'), icone: at(c, 'icon'), bulle: at(c, 'tooltip'),
        prop: rapide ? f[11] || '' : '', valeur: rapide ? f[12] || '' : '', mode: rapide ? f[13] || 'EQUALS' : '',
        filtre: at(c, 'filter') || at(c, 'propertyFilter')});
    } else if(/^ToolbarMenu/.test(t)){
      const e = {genre: 'menu', nom: at(c, 'text'), icone: at(c, 'icon'), bulle: at(c, 'tooltip') || at(c, 'description'),
                 items: at(c, 'menuItems').split(',').map(x => x.trim()).filter(Boolean)};
      if(e.nom) elements.set(e.nom, e);
      if(t === 'ToolbarMenu') menus.push(e);
    } else if(t === 'DCMenus') poser = {icone: at(c, 'icon'), bulle: at(c, 'tooltip')};
  }
  out.outilsCarte = {elements, menus, poser};
  return out;
}

// Image d'une extension (le module n'en a pas de ce nom), en URL de Blob.
async function _imageExtension(path){
  let exts;
  try { exts = await chargerExtensions(); } catch(e){ return null; }
  for(const x of exts){
    const nom = _nomImageExtension(path, x.images);
    if(nom) return _urlImageExtension(nom, x.images.get(nom));
  }
  return null;
}
// Le module nomme ses images avec ou sans extension, parfois sous un autre format.
function _nomImageExtension(path, images){
  const base = path.replace(/\.(svg|gif|png|jpe?g)$/i, '');
  return [path, base + '.png', base + '.gif', base + '.svg', base + '.jpg'].find(e => images.has(e)) || null;
}
function _urlImageExtension(nom, octets){
  const ext = nom.split('.').pop().toLowerCase();
  const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'gif' ? 'image/gif' : ext === 'png' ? 'image/png' : 'image/jpeg';
  return URL.createObjectURL(new Blob([octets], {type: mime}));
}

// ── Extensions de pions (BFP…) : dans une partie, leurs pions portent leur
// définition ; il n'y manque que les images (« PiF/po/inf/SQ-457-1.gif » :
// Poland in Flames, de BFP). Le chemin de l'image dit de quelle extension elle
// vient. GitHub n'a ces images que dans l'archive (BFP : 20 Mo) : on en lit la
// table, puis les seules images des pions affichés, par morceaux (en-tête
// Range). La palette ne change pas.
const EXTENSIONS_IMAGES = [
  ['BFP', /^(PiF|BnJ|OtO2|CoS|OS|CtR|OC|ItR2|Terrain|ON|po)\//],
  ['CustomUnit', /^cu\//],
  ['Inor', /^(fr-|ge-[lm]mg|sunken)/],
  ['Nationality Smoke', /^75[A-Z]{2}\b/],
];
const _extImages = new Map();     // nom → Promise<{images, lire(nom)} | null>

// Morceau [debut, fin[ d'un fichier de GitHub.
async function _lireMorceau(url, debut, fin){
  const r = await fetch(url, {headers: {Range: `bytes=${debut}-${fin - 1}`}});
  if(r.status !== 206){ if(r.body) r.body.cancel(); throw new Error('HTTP ' + r.status); }
  const o = new Uint8Array(await r.arrayBuffer());
  if(o.length !== fin - debut) throw new Error('morceau incomplet');
  return o;
}

// Table d'une archive ZIP lue à distance : {taille, images: nom → [debut, fin]},
// où le morceau d'un fichier va de son en-tête à celui du suivant.
async function _tableArchive(url){
  const h = await fetch(url, {method: 'HEAD'});
  const taille = h.ok ? +h.headers.get('Content-Length') : 0;
  if(!taille) throw new Error('taille inconnue');
  let base = Math.max(0, taille - 131072), o = await _lireMorceau(url, base, taille), e = o.length - 22;
  const u32 = i => new DataView(o.buffer).getUint32(i, true), u16 = i => new DataView(o.buffer).getUint16(i, true);
  while(e >= 0 && u32(e) !== 0x06054b50) e--;
  if(e < 0) throw new Error('table introuvable');
  const n = u16(e + 10), debutTable = u32(e + 16);
  if(debutTable < base) o = await _lireMorceau(url, base = debutTable, taille);
  const entrees = [];
  for(let i = 0, c = debutTable - base; i < n; i++){
    if(u32(c) !== 0x02014b50) throw new Error('table illisible');
    const l = u16(c + 28);
    entrees.push([new TextDecoder().decode(o.subarray(c + 46, c + 46 + l)), u32(c + 42), u32(c + 20)]);
    c += 46 + l + u16(c + 30) + u16(c + 32);
  }
  entrees.sort((a, b) => a[1] - b[1]);
  const images = {};
  entrees.forEach(([nom, debut, comprime], i) => {
    if(/^images\/./i.test(nom) && comprime)
      images[nom.substring(7)] = [debut, i + 1 < n ? entrees[i + 1][1] : debutTable, comprime];
  });
  return {taille, images};
}

// Table et images lues sont gardées avec les ressources VASL : elles servent
// hors ligne, et une image n'est demandée qu'une fois.
async function _cacheExt(cle, octets){
  try {
    const c = await caches.open(CACHE_BOARDS_VASL);
    if(octets) return void await c.put(cle, new Response(octets));
    const r = await c.match(cle);
    return r ? new Uint8Array(await r.arrayBuffer()) : null;
  } catch(e){ return null; }
}

async function _ouvrirExtensionImages(nom){
  const url = VASL_EXTENSIONS_URL + encodeURIComponent(nom + '.vmdx');
  let table;
  try {
    table = await _tableArchive(url);
    _cacheExt(url + '?table', new TextEncoder().encode(JSON.stringify(table)));
  } catch(e){
    const g = await _cacheExt(url + '?table');
    if(!g){
      // Navigateur ou réseau qui refuse les morceaux : l'archive entière.
      const x = await _chargerExtension(nom + '.vmdx');
      return x && {images: x.images, lire: async n => x.images.get(n)};
    }
    table = JSON.parse(new TextDecoder().decode(g));
  }
  const images = new Map(Object.entries(table.images));
  return {images, lire: async n => {
    const [debut, fin, comprime] = images.get(n), cle = `${url}?v=${table.taille}&o=${debut}`;
    const garde = await _cacheExt(cle);
    if(garde) return garde;
    const o = await _lireMorceau(url, debut, fin), dv = new DataView(o.buffer);
    if(dv.getUint32(0, true) !== 0x04034b50) throw new Error('image illisible');
    const d = 30 + dv.getUint16(26, true) + dv.getUint16(28, true), brut = o.slice(d, d + comprime);
    const image = dv.getUint16(8, true) === 8 ? await _inflateRaw(brut) : brut;
    _cacheExt(cle, image);
    return image;
  }};
}

function _extensionImages(nom){
  if(!_extImages.has(nom))
    _extImages.set(nom, _ouvrirExtensionImages(nom).then(x => {
      if(x) chatLog(`🧩 Pions de l'extension « ${nom} » : images lues dans le dépôt GitHub`);
      // Échec : redemandée au prochain essai, pas à chaque pion.
      else setTimeout(() => _extImages.delete(nom), 10000);
      return x;
    }));
  return _extImages.get(nom);
}
async function _imageExtensionPions(path){
  for(const [nom, chemins] of EXTENSIONS_IMAGES){
    if(!chemins.test(path)) continue;
    // Panne : l'image n'est pas absente, elle sera redemandée.
    const panne = () => Object.assign(new Error('extension indisponible'), {passager: true});
    const x = await _extensionImages(nom);
    if(!x) throw panne();
    const n = _nomImageExtension(path, x.images);
    if(!n) continue;
    let octets;
    try { octets = await x.lire(n); } catch(e){ throw panne(); }
    return _urlImageExtension(n, octets);
  }
  return null;
}
