// ═══════════════════════════════════════════════════════════════
// PDF D'UN SCÉNARIO — l'image de la fiche, et les bibliothèques
// chargées à la demande (seulement quand un PDF est ouvert)
// Toutes les pages sont lues (obPagesDuPdf) : une fiche tient souvent
// sur deux pages (ASL 300 : SSR et second OB en page 2).
// Page scannée (une image JPEG) : l'image est prise telle quelle dans le
// PDF, sans bibliothèque, comme le fait le prototype (pymupdf,
// extract_image) ; elle est ensuite décodée par le navigateur.
// Mais si du texte est peint sur la page (fiche « hybride » : dessins en
// JPEG, texte du PDF par-dessus), le JPEG seul le perdrait : pdf.js.
// Autre page (image d'un autre format, PDF chiffré, page à vrai texte) :
// elle est rendue par pdf.js à la taille de son image, au moins
// 1700 px de large, et son texte est relevé.
// Les adresses des bibliothèques sont dans OB_BIBLIO ; versions fixées.
// Orientation : le JPEG pris tel quel est souvent couché (scan rangé de
// travers, redressé par la page) ; il est remis dans le sens où la page
// l'affiche (/Rotate et matrice « cm » du flux de la page). Puis, OCR
// démarré, obOrienterFiche vérifie que la fiche se lit à l'endroit : le
// code du scénario (ASL 163, J36, A12, AP5…) doit être en haut ; sinon
// la fiche est tournée d'un quart ou d'un demi-tour jusqu'à l'y trouver.
// ═══════════════════════════════════════════════════════════════
const OB_BIBLIO = {
  pdfjs: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs',
  pdfjsWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs',
  tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js',
  tesseractWorker: 'https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/worker.min.js',
  tesseractCore: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@7.0.0',
  // Données « eng » du prototype (Tesseract 5.3.4 d'Ubuntu, paquet
  // tesseract-ocr-eng 4.1.0 = tessdata_fast 4.1.0, même fichier à l'octet).
  langue: 'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0',
};
const OB_LARGEUR_MIN = 1700;          // rendu pdf.js : largeur minimale

const _obHorsLigne = (quoi, e) => new Error(`${quoi} injoignable : une connexion Internet est nécessaire la première fois`
  + (e && e.message ? ` (${e.message})` : ''));

// ── Bibliothèques ───────────────────────────────────────────────
let _obPdfjs = null, _obTesseract = null;
function obChargerPdfjs(){
  if(!_obPdfjs) _obPdfjs = import(OB_BIBLIO.pdfjs).then(m => {
    // Worker d'un autre domaine : pdf.js le lance lui-même par une
    // adresse blob (_createCDNWrapper), ce qui marche aussi en file://.
    m.GlobalWorkerOptions.workerSrc = OB_BIBLIO.pdfjsWorker;
    return m;
  }).catch(e => { _obPdfjs = null; throw _obHorsLigne('pdf.js', e); });
  return _obPdfjs;
}
function obChargerTesseract(){
  if(typeof Tesseract !== 'undefined') return Promise.resolve(Tesseract);
  if(!_obTesseract) _obTesseract = new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = OB_BIBLIO.tesseract;
    s.onload = () => typeof Tesseract !== 'undefined' ? ok(Tesseract) : ko(new Error('Tesseract absent'));
    s.onerror = () => ko(new Error('chargement refusé'));
    document.head.appendChild(s);
  }).catch(e => { _obTesseract = null; throw _obHorsLigne('Tesseract (OCR)', e); });
  return _obTesseract;
}

// ── Image JPEG d'une page, sans bibliothèque ────────────────────
// Chaque flux d'image (/Subtype /Image) au seul filtre /DCTDecode est un
// JPEG complet (_obJpegObjet) ; pour une page, on garde le plus grand de
// ceux qu'elle nomme. PDF chiffré : les flux le sont aussi, pdf.js rend.

// ── Sens de l'image dans la page ────────────────────────────────
// Où vont, à l'écran, les axes de l'image : ex (sens des x croissants)
// et ey (des y croissants, vers le bas), chacun [±1, 0] ou [0, ±1].
// Lu dans la page : /Rotate et matrice courante (q, Q, cm) au « Do » qui
// peint l'image (son nom renvoie à son objet ; sinon le plus grand Do).
// null si rien n'est lu (flux illisible…) : l'image reste telle quelle.
// (_obSensDe, dans « Pages du PDF ».)
// ── Texte visible sur la page ? ─────────────────────────────────
// Fiche « hybride » : une image JPEG de la page porte les dessins (photo,
// pions, cadres) et le texte est écrit par-dessus en vrai texte du PDF
// (ex. ASL 137, Italian Brothers). Le JPEG pris seul perd tout ce texte :
// une telle page doit être rendue par pdf.js.
// true : du texte est peint (mode Tr autre que 3 ou 7, invisibles) dans le
// contenu de la page ou dans un formulaire (Form XObject) qu'elle appelle.
// false : aucun texte, ou seulement la couche invisible d'un OCR (scan
// rendu « cherchable ») : le JPEG est alors toute la fiche.
// Flux illisible : true dès que le fichier déclare une police.
// (_obAnalyserPage, dans « Pages du PDF ».)
// Flux d'un objet, décompressé (/FlateDecode seul) ; null sinon.
async function _obFlux(txt, octets, n, g){
  const o = new RegExp(`(?:^|[\\r\\n\\s])${n}\\s+${g}\\s+obj\\b`).exec(txt);
  if(!o) return null;
  const s = /\bstream(\r\n|\n|\r)/g;
  s.lastIndex = o.index;
  const m = s.exec(txt);
  if(!m) return null;
  const dico = txt.substring(o.index, m.index);
  if(/endobj/.test(dico)) return null;
  const debut = m.index + m[0].length;
  let long = +(/\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dico) || [])[1];
  if(!(long > 0) || !/^\s*endstream/.test(txt.substr(debut + long, 30))){
    long = txt.indexOf('endstream', debut) - debut;
    if(long < 0) return null;
  }
  const brut = octets.subarray(debut, debut + long);
  const filtre = (/\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(dico) || [])[1];
  if(!filtre) return txt.substr(debut, long);
  if(filtre.replace(/[\[\]\s]/g, '') !== '/FlateDecode' || typeof DecompressionStream === 'undefined') return null;
  try {
    const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate'));
    return new TextDecoder('latin1').decode(await new Response(flux).arrayBuffer());
  } catch(e){
    return null;
  }
}
// Les « /Nom Do » d'un flux de contenu, avec la matrice courante ;
// .texteVisible : du texte y est peint (mode de rendu Tr ni 3 ni 7).
function _obDos(flux){
  const mul = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
    m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
  let ctm = [1, 0, 0, 1, 0, 0], tr = 0;
  const pile = [], ops = [], dos = [];
  dos.texteVisible = false;
  const re = /\s+|%[^\r\n]*|\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<<|>>|<[0-9A-Fa-f\s]*>|\[|\]|\/[^\s\/\[\]()<>{}%]*|[+-]?(?:\d+\.?\d*|\.\d+)|[A-Za-z'"*0-9]+|./g;
  let t;
  while((t = re.exec(flux))){
    const x = t[0];
    if(/^\s|^%/.test(x)) continue;
    if(/^[+-]?(?:\d|\.\d)/.test(x)){ ops.push(+x); continue; }
    if(x[0] === '/'){ ops.push(x); continue; }
    if(/^[A-Za-z'"*]/.test(x)){
      if(x === 'q') pile.push([ctm, tr]);
      else if(x === 'Q') [ctm, tr] = pile.pop() || [[1, 0, 0, 1, 0, 0], 0];
      else if(x === 'Tr' && typeof ops[ops.length - 1] === 'number') tr = ops[ops.length - 1];
      else if((x === 'Tj' || x === 'TJ' || x === "'" || x === '"') && tr !== 3 && tr !== 7) dos.texteVisible = true;
      else if(x === 'cm' && ops.length >= 6 && ops.slice(-6).every(v => typeof v === 'number')) ctm = mul(ops.slice(-6), ctm);
      else if(x === 'Do' && typeof ops[ops.length - 1] === 'string') dos.push({nom: ops[ops.length - 1].slice(1), m: ctm});
      else if(x === 'BI'){                   // image en ligne : sautée jusqu'à EI
        const ei = flux.indexOf('EI', re.lastIndex);
        if(ei < 0) break;
        re.lastIndex = ei + 2;
      }
      ops.length = 0;
      continue;
    }
    ops.push(null);                          // chaîne, tableau, dictionnaire
  }
  return dos;
}

// JPEG → pixels RVBA, décodés par le navigateur sans conversion de couleur
// (comme cv2.imdecode) ; sens (obSensImage) : remis dans le sens de la page.
async function obDecoderJpeg(jpeg, sens = null){
  const bmp = await createImageBitmap(new Blob([jpeg], {type: 'image/jpeg'}),
    {colorSpaceConversion: 'none', premultiplyAlpha: 'none'});
  return _obPixels(bmp, bmp.width, bmp.height, sens);
}
function _obPixels(source, w0, h0, sens = null){
  const [ex, ey] = sens ? [sens.ex, sens.ey] : [[1, 0], [0, 1]];
  const couche = ex[0] === 0;                    // quart de tour : largeur et hauteur échangées
  const w = couche ? h0 : w0, h = couche ? w0 : h0;
  const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), {width: w, height: h});
  const cx = cv.getContext('2d', {willReadFrequently: true});
  cx.imageSmoothingEnabled = false;
  cx.setTransform(ex[0], ex[1], ey[0], ey[1],
    -(Math.min(0, ex[0] * w0) + Math.min(0, ey[0] * h0)), -(Math.min(0, ex[1] * w0) + Math.min(0, ey[1] * h0)));
  cx.drawImage(source, 0, 0);
  cx.setTransform(1, 0, 0, 1, 0, 0);
  const id = cx.getImageData(0, 0, w, h);
  if(source.close) source.close();
  return {w, h, d: id.data};
}

// ── Texte d'une page pdf.js dans l'ordre de lecture ─────────────
// pdf.js rend les morceaux de texte dans l'ordre du flux du PDF, qui
// n'est pas celui de la lecture : sur une fiche à deux colonnes (ex.
// ASL 137), les SSR 3 à 5 venaient après l'AFTERMATH de la colonne de
// droite, et la lecture des SSR s'arrêtait à l'AFTERMATH. Découpe XY :
// la page est coupée récursivement le long du plus grand couloir vide,
// vertical d'abord (colonnes), sinon horizontal (bandes). Dans un bloc
// sans couloir, ordre du flux, avec un retour à la ligne quand la ligne
// change. items : getTextContent().items. Fonction pure.
function obOrdreLecture(items){
  const bx = [];
  (items || []).forEach((t, i) => {
    const s = String(t && t.str || '');
    if(!s.trim() || !t.transform) return;
    const [a, b, c, d, e, f] = t.transform;
    const h = Math.abs(t.height) || Math.hypot(c, d) || Math.hypot(a, b) || 1;
    const w = Math.abs(t.width) || 0;
    bx.push({s, i, x0: e, x1: e + w, y0: f - 0.2 * h, y1: f + 0.8 * h, h, eol: !!t.hasEOL});
  });
  if(!bx.length) return '';
  const hs = bx.map(b => b.h).sort((p, q) => p - q), hm = hs[hs.length >> 1];
  const TV = 0.75 * hm, TH = 0.25 * hm;
  // plus grand vide le long d'un axe : {coupe, ecart} ou null
  const vide = (L, lo, hi, seuil) => {
    const t = L.slice().sort((p, q) => lo(p) - lo(q));
    let fin = hi(t[0]), best = null;
    for(let k = 1; k < t.length; k++){
      const ec = lo(t[k]) - fin;
      if(ec >= seuil && (!best || ec > best.ecart)) best = {coupe: (fin + lo(t[k])) / 2, ecart: ec};
      fin = Math.max(fin, hi(t[k]));
    }
    return best;
  };
  const blocs = [];
  const couper = L => {
    if(L.length > 1){
      const v = vide(L, b => b.x0, b => b.x1, TV);
      if(v){ couper(L.filter(b => b.x0 < v.coupe)); couper(L.filter(b => b.x0 >= v.coupe)); return; }
      const h = vide(L, b => -b.y1, b => -b.y0, TH);
      if(h){ couper(L.filter(b => -b.y1 < h.coupe)); couper(L.filter(b => -b.y1 >= h.coupe)); return; }
    }
    blocs.push(L.sort((p, q) => p.i - q.i));
  };
  couper(bx);
  // dans un bloc : ordre du PDF, retour à la ligne quand la ligne change
  return blocs.map(B => {
    let s = '';
    B.forEach((b, k) => {
      const p = B[k - 1];
      if(p) s += Math.abs(b.y0 - p.y0) > 0.5 * Math.min(b.h, p.h) ? '\n' : ' ';
      s += b.s;
    });
    return s;
  }).join('\n').replace(/[ \t]+/g, ' ').trim();
}
// ── Pages du PDF ────────────────────────────────────────────────
// Une fiche tient souvent sur plusieurs pages (ASL 300 : schéma, OB
// allemand et VC en page 1 ; OB russe et SSR en page 2). Chaque page est
// lue : son image (le JPEG qu'elle peint, sinon un rendu pdf.js), son
// sens (/Rotate, matrice du « Do ») et son texte.
// L'arbre des pages se lit dans le fichier, objets rangés dans des flux
// d'objets (PDF 1.5, /ObjStm) compris : les ressources d'une page y sont
// souvent. Sans arbre lisible, pdf.js rend chaque page.

// Index des objets : n° → {gen, dico} (texte du dictionnaire, jusqu'au
// flux ou à endobj). Une mise à jour incrémentale (même n° plus loin)
// l'emporte ; un objet d'un flux d'objets ne remplace pas un objet du fichier.
async function _obIndexPdf(octets){
  const txt = new TextDecoder('latin1').decode(octets);
  const objs = new Map();
  const re = /(?:^|[\r\n\s])(\d+)\s+(\d+)\s+obj\b/g;
  let m;
  while((m = re.exec(txt))){
    const deb = m.index + m[0].length;
    const fin = txt.indexOf('endobj', deb), st = txt.indexOf('stream', deb);
    const f = st >= 0 && (fin < 0 || st < fin) ? st : fin;
    objs.set(+m[1], {gen: +m[2], dico: txt.substring(deb, f < 0 ? deb + 4000 : f)});
  }
  for(const [n, o] of [...objs]){
    if(!/\/Type\s*\/ObjStm\b/.test(o.dico)) continue;
    const f = await _obFlux(txt, octets, n, o.gen);
    if(f === null) continue;
    const N = +(/\/N\s+(\d+)/.exec(o.dico) || [])[1], first = +(/\/First\s+(\d+)/.exec(o.dico) || [])[1];
    if(!(N > 0) || !(first > 0)) continue;
    const tete = f.substring(0, first).trim().split(/\s+/).map(Number);
    for(let k = 0; k < N; k++){
      const num = tete[2 * k], off = tete[2 * k + 1];
      if(!Number.isFinite(num) || !Number.isFinite(off) || objs.has(num)) continue;
      const fin = k + 1 < N && Number.isFinite(tete[2 * k + 3]) ? tete[2 * k + 3] : f.length - first;
      objs.set(num, {gen: 0, dico: f.substring(first + off, first + fin), interne: true});
    }
  }
  return {txt, octets, objs};
}
// Valeur de la clé /cle d'un dictionnaire, en texte : dictionnaire « << >> »
// (équilibré), tableau, ou objet référencé (son dictionnaire) ; null sinon.
function _obValeur(idx, dico, cle){
  const m = new RegExp('/' + cle + '(?![A-Za-z0-9])\\s*').exec(dico || '');
  if(!m) return null;
  let i = m.index + m[0].length;
  if(dico.startsWith('<<', i)){
    let n = 0, j = i;
    for(; j < dico.length - 1; j++){
      if(dico[j] === '<' && dico[j + 1] === '<'){ n++; j++; }
      else if(dico[j] === '>' && dico[j + 1] === '>'){ n--; j++; if(!n) break; }
    }
    return dico.substring(i, j + 1);
  }
  if(dico[i] === '['){ const f = dico.indexOf(']', i); return f < 0 ? null : dico.substring(i, f + 1); }
  const r = /^(\d+)\s+\d+\s+R/.exec(dico.substring(i, i + 30));
  if(r){ const o = idx.objs.get(+r[1]); return o ? o.dico : null; }
  return null;
}
// Pages dans l'ordre de l'arbre (/Kids), /Rotate et /Resources hérités.
// → [{num, dico, rot, res}] ; sans catalogue, les /Type /Page du fichier.
function _obArbrePages(idx){
  const out = [], vus = new Set();
  const visiter = (n, h) => {
    if(vus.has(n) || out.length >= 500) return;
    vus.add(n);
    const o = idx.objs.get(n);
    if(!o) return;
    const d = o.dico;
    const r = /\/Rotate\s+(-?\d+)/.exec(d);
    const herite = {rot: r ? +r[1] : h.rot, res: _obValeur(idx, d, 'Resources') || h.res};
    if(/\/Type\s*\/Pages\b/.test(d)){
      const kids = _obValeur(idx, d, 'Kids') || '';
      for(const k of kids.matchAll(/(\d+)\s+\d+\s+R/g)) visiter(+k[1], herite);
    } else if(/\/Type\s*\/Page\b(?!s)/.test(d)){
      out.push({num: n, dico: d, rot: ((herite.rot % 360) + 360) % 360, res: herite.res || ''});
    }
  };
  const cat = [...idx.objs.values()].find(o => /\/Type\s*\/Catalog\b/.test(o.dico));
  const racine = cat && /\/Pages\s+(\d+)\s+\d+\s+R/.exec(cat.dico);
  if(racine) visiter(+racine[1], {rot: 0, res: ''});
  if(!out.length)
    for(const [n, o] of idx.objs) if(/\/Type\s*\/Page\b(?!s)/.test(o.dico)) visiter(n, {rot: 0, res: ''});
  return out;
}
// Images et formulaires nommés dans les ressources : nom → n° d'objet.
function _obXObjets(idx, res){
  const x = _obValeur(idx, res || '', 'XObject') || '';
  const out = new Map();
  for(const m of x.matchAll(/\/([^\s\/<>\[\]()]+)\s+(\d+)\s+\d+\s+R/g)) out.set(m[1], +m[2]);
  return out;
}
// JPEG complet d'un objet image (/DCTDecode seul) : {jpeg, largeur,
// hauteur, objet} ou null.
function _obJpegObjet(idx, n){
  const {txt, octets} = idx;
  const o = new RegExp(`(?:^|[\\r\\n\\s])${n}\\s+\\d+\\s+obj\\b`).exec(txt);
  if(!o) return null;
  const s = /\bstream(\r\n|\n|\r)/g;
  s.lastIndex = o.index;
  const m = s.exec(txt);
  if(!m) return null;
  const dico = txt.substring(o.index, m.index);
  if(/endobj/.test(dico) || !/\/Subtype\s*\/Image\b/.test(dico)) return null;
  const filtre = dico.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/);
  if(!filtre || filtre[1].replace(/[\[\]\s]/g, '') !== '/DCTDecode') return null;
  const larg = +(dico.match(/\/Width\s+(\d+)/) || [])[1], haut = +(dico.match(/\/Height\s+(\d+)/) || [])[1];
  if(!larg || !haut) return null;
  const debut = m.index + m[0].length;
  let long = NaN;
  const l = dico.match(/\/Length\s+(\d+)(?:\s+(\d+)\s+R)?/);
  if(l && l[2] === undefined) long = +l[1];
  else if(l){ const ref = idx.objs.get(+l[1]); if(ref) long = +(/^\s*(\d+)/.exec(ref.dico) || [])[1]; }
  let fin = debut + long;
  if(!(long > 0) || !/^\s*endstream/.test(txt.substr(fin, 30))){
    fin = txt.indexOf('endstream', debut);
    if(fin < 0) return null;
    while(fin > debut && /[\r\n]/.test(txt[fin - 1])) fin--;
  }
  const jpeg = octets.subarray(debut, fin);
  if(jpeg[0] !== 0xFF || jpeg[1] !== 0xD8) return null;
  return {jpeg, largeur: larg, hauteur: haut, objet: n};
}
// Flux du contenu d'une page, mis bout à bout ; null si illisible.
async function _obContenuDe(idx, page){
  const c = /\/Contents\s*(\[[^\]]*\]|\d+\s+\d+\s+R)/.exec(page.dico);
  if(!c) return null;
  let flux = '';
  for(const r of c[1].matchAll(/(\d+)\s+(\d+)\s+R/g)){
    const o = idx.objs.get(+r[1]);
    // un tableau de flux peut être lui-même référencé
    if(o && /^\s*\[/.test(o.dico) && !c[1].startsWith('[')){
      for(const r2 of o.dico.matchAll(/(\d+)\s+(\d+)\s+R/g)){
        const f = await _obFlux(idx.txt, idx.octets, +r2[1], +r2[2]);
        if(f === null) return null;
        flux += f + '\n';
      }
      continue;
    }
    const f = await _obFlux(idx.txt, idx.octets, +r[1], +r[2]);
    if(f === null) return null;
    flux += f + '\n';
  }
  return flux;
}
// Page « scannée » : la plus grande image JPEG qu'elle peint, son sens à
// l'écran, et s'il y a du texte visible par-dessus (fiche hybride : la page
// est alors rendue par pdf.js). → {j, sens, texteVisible, nbImages}
async function _obAnalyserPage(idx, page, polices){
  const xo = _obXObjets(idx, page.res);
  const imgs = [];
  for(const [nom, n] of xo){ const j = _obJpegObjet(idx, n); if(j) imgs.push(Object.assign(j, {nom})); }
  imgs.sort((a, b) => b.largeur * b.hauteur - a.largeur * a.hauteur);
  const j = imgs[0] || null;
  const flux = await _obContenuDe(idx, page);
  // texte peint : dans le contenu ou un formulaire qu'il appelle
  let texteVisible = polices && flux === null;
  if(polices && flux !== null){
    const vus = new Set();
    const examiner = async (f, xobj, profondeur) => {
      const dos = _obDos(f);
      if(dos.texteVisible) return true;
      if(profondeur >= 4) return false;
      for(const {nom} of dos){
        const n = xobj.get(nom);
        if(n === undefined || vus.has(n)) continue;
        vus.add(n);
        const o = idx.objs.get(n);
        if(!o || !/\/Subtype\s*\/Form\b/.test(o.dico)) continue;
        const ff = await _obFlux(idx.txt, idx.octets, n, o.gen);
        const sous = _obXObjets(idx, _obValeur(idx, o.dico, 'Resources') || '');
        if(ff === null || await examiner(ff, sous.size ? sous : xobj, profondeur + 1)) return true;
      }
      return false;
    };
    texteVisible = await examiner(flux, xo, 0);
  }
  let sens = null;
  if(j && flux !== null){
    const dos = _obDos(flux);
    const aire = m => Math.abs(m[0] * m[3] - m[1] * m[2]);
    const d = dos.find(x => x.nom === j.nom) || dos.slice().sort((a, b) => aire(b.m) - aire(a.m))[0];
    if(d) sens = _obSensDe(d.m, page.rot);
  }
  return {j, sens, texteVisible, nbImages: imgs.length};
}
// Matrice du « Do » et /Rotate → {ex, ey, rotate}.
function _obSensDe(mat, rot){
  const [a, b, cc, dd] = mat;
  const ecran = ([x, y]) => {
    let v = [x, -y];
    for(let k = 0; k < rot / 90; k++) v = [-v[1], v[0]];
    return Math.abs(v[0]) >= Math.abs(v[1]) ? [Math.sign(v[0]), 0] : [0, Math.sign(v[1])];
  };
  const ex = ecran([a, b]), ey = ecran([-cc, -dd]);
  if(!(ex[0] || ex[1]) || !(ey[0] || ey[1]) || (ex[0] && ey[0]) || (ex[1] && ey[1])) return null;
  return {ex, ey, rotate: rot};
}
// Une page rendue par pdf.js (doc ouvert) : {pixels, texte, largeurImage}.
async function _obRendrePage(pdfjs, doc, n){
  const page = await doc.getPage(n);
  const v1 = page.getViewport({scale: 1});
  let largeurImage = 0;
  try {
    const ops = await page.getOperatorList();
    for(let i = 0; i < ops.fnArray.length; i++){
      if(ops.fnArray[i] !== pdfjs.OPS.paintImageXObject) continue;
      const [nom, larg] = ops.argsArray[i];
      let l = typeof larg === 'number' ? larg : 0;
      if(!l){
        const img = page.objs.has(nom) ? page.objs.get(nom) : (page.commonObjs.has(nom) ? page.commonObjs.get(nom) : null);
        l = img && img.width || 0;
      }
      if(l > largeurImage) largeurImage = l;
    }
  } catch(e){}
  const echelle = Math.max(largeurImage, OB_LARGEUR_MIN) / v1.width;
  const vp = page.getViewport({scale: echelle});
  const w = Math.round(vp.width), h = Math.round(vp.height);
  const cv = Object.assign(document.createElement('canvas'), {width: w, height: h});
  const cx = cv.getContext('2d', {willReadFrequently: true});
  cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h);
  await page.render({canvasContext: cx, viewport: vp}).promise;
  let texte = '';
  try { texte = obOrdreLecture((await page.getTextContent()).items); } catch(e){}
  const pixels = {w, h, d: cx.getImageData(0, 0, w, h).data};
  page.cleanup();
  return {pixels, texte, largeurImage};
}
// Toutes les pages du PDF, chacune une fiche : {rgba, gris, source,
// nbImages, texte, tourne, page (1…), nbPages, ms}. fichier : File / Blob /
// ArrayBuffer / Uint8Array. surPage(k, n) : progression.
const OB_PAGES_MAX = 40;
async function obPagesDuPdf(fichier, {surPage = null} = {}){
  const t0 = performance.now();
  const octets = fichier instanceof Uint8Array ? fichier
    : new Uint8Array(fichier instanceof ArrayBuffer ? fichier : await fichier.arrayBuffer());
  if(new TextDecoder('latin1').decode(octets.subarray(0, 1024)).indexOf('%PDF') < 0)
    throw new Error('Ce fichier n’est pas un PDF');
  let idx = null, arbre = [];
  try {
    idx = await _obIndexPdf(octets);
    if(!/\/Encrypt\s/.test(idx.txt)) arbre = _obArbrePages(idx);
  } catch(e){ arbre = []; }
  const polices = !!idx && /\/(?:Type\s*\/Font|FontFile[23]?)\b/.test(idx.txt);
  let pdfjs = null, doc = null;
  const ouvrir = async () => {
    if(doc) return;
    pdfjs = await obChargerPdfjs();
    try { doc = await pdfjs.getDocument({data: octets.slice(), isEvalSupported: false}).promise; }
    catch(e){ throw new Error('PDF illisible' + (e && e.message ? ` (${e.message})` : '')); }
  };
  let nb = arbre.length;
  if(!nb){ await ouvrir(); nb = doc.numPages; }
  nb = Math.min(nb, OB_PAGES_MAX);
  const pages = [];
  try {
    for(let k = 0; k < nb; k++){
      if(surPage) surPage(k + 1, nb);
      const t1 = performance.now();
      let rgba = null, source = '', nbImages = 0, texte = '', tourne = null;
      const p = arbre[k];
      if(p){
        let a = null;
        try { a = await _obAnalyserPage(idx, p, polices); } catch(e){}
        if(a && a.j && !a.texteVisible){
          try { rgba = await obDecoderJpeg(a.j.jpeg, a.sens); source = 'jpeg'; nbImages = a.nbImages; tourne = _obNomSens(a.sens); }
          catch(e){ rgba = null; }
        }
      }
      if(!rgba){
        await ouvrir();
        if(k + 1 > doc.numPages) break;
        const r = await _obRendrePage(pdfjs, doc, k + 1);
        rgba = r.pixels; source = 'pdf.js'; texte = r.texte;
      }
      pages.push({rgba, gris: obImage.gris(rgba), source, nbImages, texte, tourne, page: k + 1, ms: Math.round(performance.now() - t1)});
    }
  } finally { if(doc) doc.destroy(); }
  if(!pages.length) throw new Error('aucune page lisible dans le PDF');
  const total = arbre.length || nb;
  for(const p of pages) p.nbPages = total;
  pages.ms = Math.round(performance.now() - t0);
  return pages;
}
// ── Image de la fiche ───────────────────────────────────────────
// Première page (obPagesDuPdf), les autres en .pages (outils/test-ob.html).
async function obImageDuPdf(fichier){
  const pages = await obPagesDuPdf(fichier);
  return Object.assign(pages[0], {pages, ms: pages.ms});
}
// Sens → libellé (null : image prise telle quelle)
function _obNomSens(sens){
  if(!sens) return null;
  const k = sens.ex.join() + ';' + sens.ey.join();
  const noms = {'1,0;0,1': null, '0,1;-1,0': 'quart de tour horaire', '0,-1;1,0': 'quart de tour antihoraire',
    '-1,0;0,-1': 'demi-tour'};
  return k in noms ? noms[k] : 'image retournée en miroir';
}

// ── Orientation de la fiche : le code du scénario en haut ───────
// Code : ASL, J, A, AP… suivi d'un nombre (« ASL SCENARIO 163 », « J36 »,
// « AP 12 ») ; préfixes ci-dessous (les plus longs d'abord), ou tout
// « SCENARIO » suivi d'un code.
const OB_PREFIXES = ['ASL', 'AP', 'J', 'A'];
const OB_BANDE_HAUT = .14;            // part de la hauteur lue en haut de la fiche
function obCodeScenario(texte){
  const t = String(texte || '').toUpperCase().replace(/[‐-―]/g, '-');
  const p = OB_PREFIXES.join('|');
  // Chiffres du code : le 1 est souvent lu I ou | (« AP1 » → « API »),
  // le 0 lu O ; il faut au moins un vrai chiffre ou un préfixe long.
  const m = new RegExp(`\\b(${p})\\s*(?:SCENARIO\\s*)?[-#:]?\\s*0*(\\d{1,3}|(?<=(?:AP|ASL)\\s*)[I|]\\d{0,2}|(?<=(?:AP|ASL)\\s*)\\d[IO|]\\d?)\\b`).exec(t)
    || /\bSCENARIO\s*[-#:]?\s*([A-Z]{1,3})?\s*-?\s*0*(\d{1,3})\b/.exec(t);
  if(!m) return null;
  m[2] = m[2].replace(/[I|]/g, '1').replace(/O/g, '0');
  const prefixe = m[1] || 'ASL';
  // sûr : « ASL », « SCENARIO » ou préfixe de plusieurs lettres ; une
  // lettre seule suivie d'un nombre peut naître d'un texte mal lu
  const sur = /SCENARIO/.test(m[0]) || prefixe.length > 1;
  return {prefixe, numero: m[2], code: prefixe + ' ' + m[2], sur};
}
// Image RVBA tournée ('horaire', 'antihoraire', '180'), comme obImage.pivoter.
function _obPivoterRgba(im, sens){
  // un pixel = 4 octets, lus d'un coup sur 32 bits
  const s = new Uint32Array(im.d.buffer, im.d.byteOffset, im.w * im.h);
  const {w, h} = im, d = new Uint32Array(w * h);
  if(sens === '180'){
    for(let i = 0, n = w * h; i < n; i++) d[i] = s[n - 1 - i];
    return {w, h, d: new Uint8ClampedArray(d.buffer)};
  }
  for(let y = 0; y < w; y++) for(let x = 0; x < h; x++)
    d[y * h + x] = sens === 'horaire' ? s[(h - 1 - x) * w + y] : s[x * w + (w - 1 - y)];
  return {w: h, h: w, d: new Uint8ClampedArray(d.buffer)};
}
// Lit le haut de la fiche dans les quatre sens (OCR, obOcr démarré) et la
// tourne dans celui où le code du scénario est en haut. Un code sûr à
// l'endroit suffit ; sinon les quatre sens sont lus : code sûr, puis code
// d'une lettre, puis haut qui se lit le mieux (mots sûrs) s'il se détache
// nettement. Modifie fiche (rgba, gris) ; → {sens, code, sur}
// sens : '0' (déjà à l'endroit), 'horaire', 'antihoraire', '180' ou null
// (orientation non reconnue, fiche laissée telle quelle) ; code :
// obCodeScenario ou null ; sur : vrai si un code sûr a été lu.
async function obOrienterFiche(fiche, {arret = () => false} = {}){
  const SENS = ['0', '180', 'horaire', 'antihoraire'];
  const lire = async sens => {
    const g = sens === '0' ? fiche.gris : obImage.pivoter(fiche.gris, sens);
    let b = obImage.tranche(g, 0, Math.round(g.h * OB_BANDE_HAUT), 0, g.w);
    if(b.w > 2000) b = obImage.redimensionner(b, 2000 / b.w, 2000 / b.w, 'aire');
    const r = await obOcr.lire(b, {psm: 11, donnees: true});
    const mots = obOcr.mots(r.tsv).filter(m => m.conf >= 80 && /[A-Za-z]{3,}/.test(m.texte)).length;
    const code = obCodeScenario(r.texte);
    // Un code d'une lettre (« A 4 ») naît aussi d'un texte à l'envers mal
    // lu : il ne fait que départager des lectures de mots proches.
    return {sens, code, mots, note: (code ? (code.sur ? 1000 : 5) : 0) + mots};
  };
  const lus = [await lire('0')];
  if(!(lus[0].code && lus[0].code.sur)){
    if(arret()) throw new Error(OB_ARRET);
    lus.push(...await Promise.all(SENS.slice(1).map(lire)));
  }
  const t = lus.slice().sort((a, b) => b.note - a.note);
  let choix = t[0];
  if(!choix.code && !(choix.mots >= 3 && choix.mots >= 2 * ((t[1] && t[1].mots) || 0))) choix = null;
  if(!choix) return {sens: null, code: null, sur: false};
  if(choix.sens !== '0'){
    fiche.rgba = _obPivoterRgba(fiche.rgba, choix.sens);
    fiche.gris = obImage.pivoter(fiche.gris, choix.sens);
  }
  return {sens: choix.sens, code: choix.code, sur: !!(choix.code && choix.code.sur)};
}
