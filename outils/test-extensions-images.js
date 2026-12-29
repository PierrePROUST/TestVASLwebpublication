// Essais de la lecture à la demande des images d'extensions (js/extensions.js)
// sous Node : node outils/test-extensions-images.js
// Le dépôt de VASL est simulé : petites archives .vmdx faites ici, servies
// par morceaux ; chaque demande est comptée.
const vm = require('vm'), fs = require('fs'), path = require('path'), zlib = require('zlib'), assert = require('assert');
const lire = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

function zip(fichiers){
  const corps = [], table = []; let pos = 0;
  for(const [nom, texte, methode] of fichiers){
    const n = Buffer.from(nom), brut = Buffer.from(texte), d = methode ? zlib.deflateRawSync(brut) : brut;
    const l = Buffer.alloc(30), c = Buffer.alloc(46), crc = zlib.crc32(brut);
    l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(methode, 8); l.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(methode, 10); c.writeUInt32LE(crc, 16);
    c.writeUInt32LE(d.length, 20); c.writeUInt32LE(brut.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(pos, 42);
    corps.push(l, n, d); table.push(c, n); pos += 30 + n.length + d.length;
  }
  const t = Buffer.concat(table), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(fichiers.length, 10); e.writeUInt32LE(t.length, 12); e.writeUInt32LE(pos, 16);
  return Buffer.concat([...corps, t, e]);
}

function monde(){
  const depot = {
    'BFP': zip([['buildFile.xml', '<x/>', 8], ['images/PiF/po/sq.gif', 'bfp', 8]]),
    'HoB Special Forces': zip([['images/geH.gif', 'hob', 8]]),
    'LCP WaR': zip([['images/ru527.gif', 'war', 8]]),
    'Festung Budapest': zip([['images/al6+1.gif', 'fb', 0]]),
    'DYO Campaign': zip([['images/dyo/a.svg', '<svg width="20" height="30"><g/></svg>', 8]]),
  };
  const m = {depot, demandes: [], adresses: [], pannes: new Set(), cache: new Map(), journal: []};
  const c = vm.createContext({console, TextDecoder, TextEncoder, URL: {createObjectURL: b => b}, encodeURIComponent, setTimeout: () => 0,
    Blob: class { constructor(p){ this.octets = p[0]; } }, Response: class { constructor(o){ this.o = o; } async arrayBuffer(){ return new Uint8Array(this.o).buffer; } },
    VASL_DEPOT: 'https://depot/', CACHE_BOARDS_VASL: 'c', chatLog: t => m.journal.push(t),
    caches: {open: async () => ({put: async (k, r) => { m.cache.set(k, r); }, match: async k => m.cache.get(k)})},
    _inflateRaw: async o => new Uint8Array(zlib.inflateRawSync(o)), _crc32: o => zlib.crc32(o) >>> 0,
    _preparerSvg: s => 'prêt ' + s,
    fetch: async (url, o = {}) => {
      const nom = decodeURIComponent(url.split('/').pop()).replace('.vmdx', ''), a = m.depot[nom];
      m.adresses.push(url);
      m.demandes.push((o.method || (o.headers ? 'Range' : 'GET')) + ' ' + nom);
      if(m.pannes.has(nom)) throw new Error('réseau');
      if(!a) return {ok: false, status: 404, headers: new Map()};
      if(o.method === 'HEAD') return {ok: true, status: 200, headers: new Map([['Content-Length', a.length]])};
      const r = /bytes=(\d+)-(\d+)/.exec(o.headers.Range);
      return {ok: true, status: 206, arrayBuffer: async () => new Uint8Array(a.subarray(+r[1], +r[2] + 1)).buffer};
    }});
  vm.runInContext(lire('extensions.js') + ';globalThis.image = _imageExtensionPions; globalThis.annoncer = annoncerExtensions; globalThis.charger = chargerExtensions;', c);
  m.image = async (p, e) => { const b = await c.image(p, e); return b && (typeof b.octets === 'string' ? b.octets : Buffer.from(b.octets).toString()); };
  m.annoncer = (...l) => c.annoncer(l.map(nom => ({nom})));
  m.charger = () => c.charger();
  m.faites = () => m.demandes.splice(0);
  return m;
}

(async () => {
  let m = monde();
  // Rien n'est demandé tant qu'aucune table n'est utile.
  assert.strictEqual(await m.image('al6+1.gif', 'ouvertes'), null);
  assert.strictEqual(await m.image('al6+1.gif', 'annoncees'), null);
  assert.deepStrictEqual(m.faites(), []);

  // Extension annoncée (nom de fichier un peu changé) : elle seule est lue,
  // une fois ; l'image suivante ne coûte plus rien.
  m.annoncer('VASLTools', 'FestungBudapest_v1.3');
  assert.strictEqual(await m.image('al6+1.gif', 'annoncees'), 'fb');
  assert.deepStrictEqual(m.faites(), ['HEAD Festung Budapest', 'Range Festung Budapest', 'Range Festung Budapest']);
  assert.strictEqual(await m.image('al6+1', 'ouvertes'), 'fb');
  assert.deepStrictEqual(m.faites(), []);
  assert.strictEqual(m.journal.length, 1);

  // Le chemin désigne BFP ; l'image de HoB dont se sert LCP WaR se trouve
  // dans HoB même si seule LCP WaR est annoncée.
  m = monde(); m.annoncer();
  assert.strictEqual(await m.image('PiF/po/sq.gif'), 'bfp');
  assert(m.faites().every(d => d.endsWith(' BFP')));
  m.annoncer('LCP WaR');
  assert.strictEqual(await m.image('geH.gif'), 'hob');
  assert.strictEqual(m.faites()[0], 'HEAD LCP WaR');

  // SVG remis en état ; image nulle part (et archives retirées du dépôt) :
  // absente, sans panne ; les tables ne sont pas relues.
  assert.strictEqual(await m.image('dyo/a.svg'), 'prêt <svg width="20" height="30"><g/></svg>');
  assert.strictEqual(await m.image('nulle.gif'), null);
  m.faites();
  assert.strictEqual(await m.image('nulle2.gif'), null);
  assert.deepStrictEqual(m.faites(), []);

  // Une extension en panne n'empêche pas de trouver dans les autres, mais
  // l'image introuvable est alors à redemander.
  m = monde(); m.pannes.add('LCP WaR');
  assert.strictEqual(await m.image('geH.gif'), 'hob');
  await assert.rejects(m.image('ru527.gif'), e => e.passager === true);

  // Hors ligne : table et images gardées. Archive refaite : image relue.
  const avant = monde(); await avant.image('geH.gif');
  m = monde(); m.cache = avant.cache; for(const n of Object.keys(m.depot)) m.pannes.add(n);
  m.annoncer('HoB Special Forces');
  assert.strictEqual(await m.image('geH.gif', 'annoncees'), 'hob');
  m = monde(); m.cache = avant.cache; m.depot['HoB Special Forces'] = zip([['images/geH.gif', 'HOB', 8]]);
  assert.strictEqual(await m.image('geH.gif'), 'HOB');

  // Archive changée entre la table et l'image : panne passagère, puis table relue.
  m = monde(); await m.image('nulle.gif');
  m.depot['HoB Special Forces'] = zip([['images/autre.gif', 'zz', 8], ['images/geH.gif', 'neuf', 8]]);
  await assert.rejects(m.image('geH.gif'), e => e.passager === true);
  assert.strictEqual(await m.image('geH.gif'), 'neuf');
  // Extensions du module (Hideable Control Markers) : toujours lues dans le
  // dépôt de VASLweb, archive entière.
  m = monde(); await m.charger();
  assert.deepStrictEqual(m.adresses, ['https://raw.githubusercontent.com/PierrePROUST/vasl/VASLweb/extensions/Hideable%20Control%20Markers.vmdx']);
  console.log('Images des extensions : essais réussis');
})().catch(e => { console.error(e); process.exit(1); });
