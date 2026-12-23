// Gör om en GLB-modell till en kompakt datafil som 3D-läget kan läsa utan server (js/modeller3d.js).
// Geometrin slås ihop per material. Positioner sparas som Int16, normaler som Int8 och index som Uint16.
// Lampor (material med emissive) får en sort så att spelet kan tända och släcka dem.
// Kör: node tools/modell3d.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');
const MODELS = [
  // fit = längd i meter (samma som tools/carsprites.js)
  { id: 'post', file: 'postbil.glb', fit: 4.9 },
  { id: 'lastbil', file: 'lastbil.glb', fit: 7.2, front: 'z' }, // fronten längs +Z, vänster sida +X
  // polisbilen: en grövre förenkling än bilderna, med riktiga texturer (dekaler och regskylt) och rutor
  { id: 'polis', file: 'polisbil_3d.glb', fit: 4.8, tex: true, skin: /^lack_vit$/ },
  // stadsbussen (tools/buss.js): dekalerna är texturer, skylten visar 3 Centrum
  { id: 'buss', file: 'buss.glb', fit: 8.4, tex: true },
  // glassbilen Frostis: fronten längs +Z, texturer på kylskåpet, skylten och regskylten
  { id: 'glassbil', file: 'glassbil.glb', fit: 5.6, front: 'z', tex: true },
  // personbilarnas fem kroppar (tools/fordon/): lacken ('Lack') färgas i spelet (f3WModel 'kropp|#färg', CAR_LACK i carsprites.js),
  // rutorna är genomskinliga (inredningen syns) och föraren (Forare_*) visas bara när bilen kör
  { id: 'kropp_kombi', file: 'kombi.glb', fit: 4.7, ol: true, lack: { Lack: '#2D78C8' } },
  { id: 'kropp_liten', file: 'liten.glb', fit: 3.8, ol: true, lack: { Lack: '#7FB8E0' } },
  { id: 'kropp_sport', file: 'sport.glb', fit: 4.5, ol: true, lack: { Lack: '#F07A12' } },
  { id: 'kropp_coupe', file: 'coupe.glb', fit: 4.5, ol: true, lack: { Lack: '#EEF0F0' } },
  { id: 'kropp_sedan', file: 'sedan.glb', fit: 4.7, ol: true, lack: { Lack: '#8A9098' } },
  { id: 'brandbil', file: 'brandbil.glb', fit: 7.6, tex: true, ol: true },
  // steg 4 (tools/fordon/): fit = modellens hela längd, samma som i carsprites.js
  { id: 'taxi', file: 'taxi.glb', fit: 4.7, tex: true, ol: true },
  { id: 'ambulans', file: 'ambulans.glb', fit: 6.4, tex: true, ol: true },
  { id: 'sopbil', file: 'sopbil.glb', fit: 7.9, tex: true, ol: true },
  { id: 'plog', file: 'plog.glb', fit: 7.9, tex: true, ol: true },
  { id: 'bargning', file: 'bargning.glb', fit: 7.3, tex: true, ol: true },
  { id: 'skolbuss', file: 'skolbuss.glb', fit: 8.8, tex: true, ol: true },
  // matbilen: en modell med alla sju skyltarna (so = sort); posterna nedan byter lack och visar bara sin skylt
  { id: 'matbil', file: 'matbil.glb', fit: 5.8, tex: true, ol: true, lack: { Lack: '#F2A541' } },
  ...Object.entries(require('./fordon/matbil').SORTER).map(([sort, [, col]]) => ({ id: 'matbil_' + sort, base: 'matbil', lack: { Lack: col }, sort })),
];

// texturer: 3D-läget har inga texturer, så materialet får texturens medelfärg.
// Genomskinliga dekaler (t.ex. loggan) som mest är tomma hoppas över.
function texMean(buf) {
  let p = 8, w, h, ct, idat = [];
  while (p + 8 <= buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.slice(p + 8, p + 8 + len);
    if (type === 'IEND') break;
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error('PNG-format stöds inte'); }
    if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = { 0: 1, 2: 3, 4: 2, 6: 4 }[ct], raw = zlib.inflateSync(Buffer.concat(idat)), st = w * bpp, out = Buffer.alloc(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)], src = y * (st + 1) + 1, o = y * st;
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? out[o + x - bpp] : 0, b = y ? out[o - st + x] : 0, c = x >= bpp && y ? out[o - st + x - bpp] : 0, v = raw[src + x];
      let r = v;
      if (f === 1) r = v + a; else if (f === 2) r = v + b; else if (f === 3) r = v + ((a + b) >> 1);
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); }
      out[o + x] = r & 255;
    }
  }
  // medelfärg (sRGB) och hur stor del av bilden som är täckande
  let r = 0, g = 0, b = 0, n = 0;
  for (let k = 0; k < w * h; k++) { const o = k * bpp, a = bpp === 4 ? out[o + 3] : bpp === 2 ? out[o + 1] : 255; if (a < 128) continue; n++; r += out[o]; g += out[o + (bpp >= 3 ? 1 : 0)]; b += out[o + (bpp >= 3 ? 2 : 0)]; }
  const hx = v => Math.round(v).toString(16).padStart(2, '0');
  return { c: n ? '#' + hx(r / n) + hx(g / n) + hx(b / n) : '#ffffff', cover: n / (w * h) };
}

function lampKind(m) {
  const e = m.emissiveFactor; if (!e || !(e[0] + e[1] + e[2] > 0)) return null;
  const n = (m.name || '').toLowerCase();
  if (/skarm|skärm|screen/.test(n)) return null;  // skärmar lyser men är inga lampor
  if (/skylt|sign/.test(n)) return 'sign';   // destinationsskylt: lyser alltid
  if (/dörr|dorr|door/.test(n)) return 'door'; // dörröppning: syns när bussen står vid en hållplats
  if (/varning|beacon/.test(n)) return 'warn'; // orange varningsljus (sopbil, plogbil, bärgningsbil): blinkar
  if (/blåljus|blaljus|blue/.test(n)) return /_h$/.test(n) ? 'blueR' : 'blueL'; // blåljus: vänster/höger sida blinkar växelvis
  if (/extraljus|flash/.test(n)) return 'flash'; // vita blixtljus i ljusrampen (bara under utryckning)
  if (/framl|head|halvljus|strålkast|stralkast/.test(n)) return 'head';
  if (/helljus|high/.test(n)) return 'high'; // helljus och dimljus är släckta i stan
  if (/dimljus|fog/.test(n)) return 'fog';
  if (/varsel/.test(n)) return 'drl';
  if (/positions/.test(n)) return 'pos';     // positionsljus (parkeringsljus)
  if (/markering|marker/.test(n)) return 'side'; // gula markeringsljus längs sidan
  if (/broms|brake/.test(n)) return 'brake';
  if (/backlj|revers/.test(n)) return 'rev';
  if (/bakl|tail/.test(n)) return 'tail';
  if (/blinkers_v$/.test(n)) return 'bl';
  if (/blinkers_h$/.test(n)) return 'br';
  if (/blink|indic/.test(n)) return 'blink';
  if (/tak|roof/.test(n)) return 'roof';
  return 'drl';
}
const mmul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function trs(nd) {
  if (nd.matrix) return nd.matrix;
  const [x, y, z, w] = nd.rotation || [0, 0, 0, 1], [sx, sy, sz] = nd.scale || [1, 1, 1], [tx, ty, tz] = nd.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
const lin2hex = (c) => '#' + c.slice(0, 3).map(v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055))).toString(16).padStart(2, '0')).join('');

function convert(M) {
  const b = fs.readFileSync(path.join(__dirname, 'models', M.file));
  const jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString()), bin = b.slice(20 + jl + 8);
  const acc = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], off = (v.byteOffset || 0) + (a.byteOffset || 0);
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
    const stride = v.byteStride ? v.byteStride / T.BYTES_PER_ELEMENT : n, out = [];
    const arr = new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + (stride * (a.count - 1) + n) * T.BYTES_PER_ELEMENT));
    for (let k = 0; k < a.count; k++) out.push(n === 1 ? arr[k * stride] : Array.from(arr.slice(k * stride, k * stride + n)));
    return out;
  };
  const imgs = [], imgIdx = {}, imgOf = (ti) => { const src = j.textures[ti].source; if (imgIdx[src] == null) { const v = j.bufferViews[j.images[src].bufferView]; imgIdx[src] = imgs.length; imgs.push('data:' + (j.images[src].mimeType || 'image/png') + ';base64,' + bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength).toString('base64')); } return imgIdx[src]; };
  const texC = {}, texOf = (ti) => { const src = j.textures[ti].source; if (texC[src]) return texC[src]; const v = j.bufferViews[j.images[src].bufferView]; return (texC[src] = texMean(bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength))); };
  // alla trianglar i modellens rum: grupper per material (blinkers delas i vänster och höger)
  const groups = new Map();
  const visit = (ni, W0) => {
    const nd = j.nodes[ni], W = mmul(W0, trs(nd));
    if (nd.mesh != null) for (const pr of j.meshes[nd.mesh].primitives) {
      const m = j.materials[pr.material] || {}, pbr = m.pbrMetallicRoughness || {}, lamp = lampKind(m);
      const TX = pbr.baseColorTexture ? texOf(pbr.baseColorTexture.index) : null;
      if (TX && m.alphaMode === 'BLEND' && TX.cover < .5) continue;
      // genomskinligt (med tex): rutor blir halvgenomskinliga, tunna kupor och lampglas hoppas över så att lamporna syns
      const alpha = (pbr.baseColorFactor || [1, 1, 1, 1])[3] ?? 1, win = M.tex && /glass/i.test(m.name || '') && !/^r_/i.test(m.name || '');
      const kodGlas = M.ol && /^Glas(Ljus)?$/.test(m.name || ''); // fordon byggda i kod: halvgenomskinliga rutor
      if (M.tex && m.alphaMode === 'BLEND' && !win && alpha <= .5) continue;
      const useTex = M.tex && TX && pr.attributes.TEXCOORD_0 != null;
      const tf = ([x, y, z]) => [W[0] * x + W[4] * y + W[8] * z + W[12], W[1] * x + W[5] * y + W[9] * z + W[13], W[2] * x + W[6] * y + W[10] * z + W[14]];
      const tn = ([x, y, z]) => { const v = [W[0] * x + W[4] * y + W[8] * z, W[1] * x + W[5] * y + W[9] * z, W[2] * x + W[6] * y + W[10] * z], l = Math.hypot(...v) || 1; return v.map(q => q / l); };
      const P = acc(pr.attributes.POSITION).map(tf), I0 = pr.indices != null ? acc(pr.indices) : P.map((_, i) => i);
      let N = pr.attributes.NORMAL != null ? acc(pr.attributes.NORMAL).map(tn) : null;
      if (!N) { // saknas normaler: medelvärde av ytornas normaler per hörn
        N = P.map(() => [0, 0, 0]);
        for (let q = 0; q < I0.length; q += 3) { const [a, b2, c] = [P[I0[q]], P[I0[q + 1]], P[I0[q + 2]]], u = [b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [I0[q], I0[q + 1], I0[q + 2]]) for (let e = 0; e < 3; e++) N[i][e] += n[e]; }
        N = N.map(n => { const l = Math.hypot(...n) || 1; return n.map(q => q / l); });
      }
      const UV = useTex ? acc(pr.attributes.TEXCOORD_0) : null;
      let kind = lamp;
      if (lamp === 'blink') { // postbilen: modellens +Z är höger sida; lastbilen (front 'z'): +X är vänster sida
        if (M.front === 'z') { const cx = P.reduce((s, p) => s + p[0], 0) / P.length; kind = cx > 0 ? 'bl' : 'br'; }
        else { const cz = P.reduce((s, p) => s + p[2], 0) / P.length; kind = cz > 0 ? 'br' : 'bl'; }
      }
      const key = pr.material + '|' + (kind || '');
      let G = groups.get(key);
      if (!G) {
        G = { c: TX && !useTex ? TX.c : lin2hex(pbr.baseColorFactor || [1, 1, 1]), e: m.emissiveFactor ? lin2hex(m.emissiveFactor) : null, lamp: kind, P: [], N: [], I: [], U: useTex ? [] : null, name: m.name || '' };
        if (useTex) { G.t = imgOf(pbr.baseColorTexture.index); if (m.alphaMode === 'MASK') G.cut = m.alphaCutoff ?? .5; G.po = 2; } // dekaler ligger utanpå lacken
        if (win) { G.c = '#a9c4dd'; G.a = .8; G.clear = alpha <= .5; }
        if (kodGlas) G.a = .45;
        if (/^Forare/.test(m.name || '')) G.drv = 1;
        { const so = /^dekal_sort_(\w+)$/.exec(m.name || ''); if (so) G.so = so[1]; } // matbilens skylt för en sort
        if (M.skin && M.skin.test(m.name || '')) G.po = 1;
        if (M.lack && M.lack[m.name] && !kind) { G.lk = m.name; G.c = M.lack[m.name]; } // utbytbar lack
        groups.set(key, G);
      }
      const base = G.P.length, I = I0;
      P.forEach((p, i) => { G.P.push(p); G.N.push(N[i]); if (G.U) G.U.push(UV[i]); });
      for (const i of I) G.I.push(base + i);
    }
    for (const c of nd.children || []) visit(c, W);
  };
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const ni of j.scenes[j.scene || 0].nodes) visit(ni, I4);
  // mittpunkt och skala: längsta axeln framåt, hjulen på marken
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const G of groups.values()) for (const p of G.P) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); }
  // klart glas lågt ner är lampglas: de trianglarna tas bort så att lamporna syns (rutorna sitter högre upp)
  for (const G of groups.values()) if (G.clear) { const I = []; for (let q = 0; q < G.I.length; q += 3) { const y = (G.P[G.I[q]][1] + G.P[G.I[q + 1]][1] + G.P[G.I[q + 2]][1]) / 3; if (y - mn[1] >= .55 * (mx[1] - mn[1])) I.push(G.I[q], G.I[q + 1], G.I[q + 2]); } G.I = I; }
  for (const [k2, G] of groups) if (!G.I.length) groups.delete(k2);
  const FZ = M.front === 'z', LA = FZ ? 2 : 0, WA = FZ ? 0 : 2; // längdaxel och breddaxel i modellen
  if (mx[WA] - mn[WA] > mx[LA] - mn[LA]) throw new Error('väntade modellen med fronten längs ' + (FZ ? '+Z' : '+X'));
  const k = M.fit / (mx[LA] - mn[LA]), cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
  // spelets 3D: +z framåt, +x vänster, y upp (meter)
  const toG = FZ ? ([x, y, z]) => [(x - cx) * k, (y - mn[1]) * k, (z - cz) * k] : ([x, y, z]) => [-(z - cz) * k, (y - mn[1]) * k, (x - cx) * k];
  const toGN = FZ ? ([x, y, z]) => [x, y, z] : ([x, y, z]) => [-z, y, x];
  const half = [(mx[WA] - mn[WA]) / 2 * k, (mx[1] - mn[1]) * k, (mx[LA] - mn[LA]) / 2 * k], Q = half.map(h => h / 32767 * 1.0001);
  const WH = hjulDela(groups, toG, half);
  const chunks = [], out = [];
  let off = 0;
  for (const G of groups.values()) {
    if (G.P.length > 65535) throw new Error('för många hörn i en grupp');
    const pos = new Int16Array(G.P.length * 3), nor = new Int8Array(G.N.length * 3 + (G.N.length * 3) % 2), idx = new Uint16Array(G.I);
    G.P.forEach((p, i) => { const g = toG(p); for (let a = 0; a < 3; a++) pos[i * 3 + a] = Math.round(g[a] / Q[a]); });
    G.N.forEach((n, i) => { const g = toGN(n); for (let a = 0; a < 3; a++) nor[i * 3 + a] = Math.round(g[a] * 127); });
    const parts = [pos, nor, idx].map(t => Buffer.from(t.buffer, t.byteOffset, t.byteLength));
    const O = { c: G.c, e: G.e, lamp: G.lamp, n: G.P.length, i: G.I.length, o: off };
    for (const k2 of ['t', 'cut', 'a', 'po', 'lk', 'drv', 'so', 'wh']) if (G[k2] != null) O[k2] = G[k2];
    out.push(O);
    for (const p of parts) { chunks.push(p); off += p.length; }
    if (G.U) { // texturkoordinater (Float32, 4-justerade) direkt efter indexen
      if (off % 4) { chunks.push(Buffer.alloc(4 - off % 4)); off += 4 - off % 4; }
      const uv = new Float32Array(G.U.length * 2); G.U.forEach((u, i) => { uv[i * 2] = u[0]; uv[i * 2 + 1] = u[1]; });
      O.u = off; chunks.push(Buffer.from(uv.buffer)); off += uv.byteLength;
    }
    if (off % 2) { chunks.push(Buffer.alloc(1)); off++; }
  }
  const data = Buffer.concat(chunks);
  console.log(M.id, 'grupper', out.length, 'hörn', out.reduce((s, g) => s + g.n, 0), 'trianglar', out.reduce((s, g) => s + g.i, 0) / 3, 'byte', data.length, 'mått (m)', half.map(h => h.toFixed(2)).join(' '));
  if (WH.length) console.log('  hjul', WH.map(w => w.map(v => v.toFixed(2)).join(',')).join(' | '));
  return { q: Q.map(v => +v.toExponential(6)), g: out, b64: data.toString('base64'), tex: imgs, ol: M.ol, wh: WH };
}

// hjulen: trianglar i däck- och fälgmaterialen delas upp per hjul (sida och axel), så att spelet kan snurra och styra dem.
// Varje hjul får [x, y, z, radie, styr] i spelets meter (x vänster, y upp, z fram); styr = 1 för framaxeln.
// Ett kluster som inte ser ut som ett hjul (inte runt eller inte vid marken) lämnas orört.
const HJUL_MAT = /^(dack|dacksida|dack_sida|dack_monster|falg|falgmork|nav|tire|tire_mat3|brakes1)$/i;
function hjulDela(groups, toG, half) {
  const tris = [];
  for (const [key, G] of groups) {
    if (!HJUL_MAT.test(G.name) || G.lamp) continue;
    for (let q = 0; q < G.I.length; q += 3) { const c = [0, 1, 2].map(e => (toG(G.P[G.I[q]])[e] + toG(G.P[G.I[q + 1]])[e] + toG(G.P[G.I[q + 2]])[e]) / 3); tris.push({ G, key, q, c }); }
  }
  if (!tris.length) return [];
  // kluster: sida (tecken på x) och sträckor längs z med glapp > 0,1 m
  const cl = [];
  for (const sd of [-1, 1]) {
    const T = tris.filter(t => Math.sign(t.c[0] || 1) === sd).sort((a, b) => a.c[2] - b.c[2]);
    let cur = null; for (const t of T) { if (!cur || t.c[2] - cur.zl > .1) { cur = { T: [], zl: t.c[2] }; cl.push(cur); } cur.T.push(t); cur.zl = t.c[2]; }
  }
  const WH = [], tag = new Map();
  for (const C of cl) {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const t of C.T) for (let e = 0; e < 3; e++) for (const i of [0, 1, 2]) { const v = toG(t.G.P[t.G.I[t.q + i]])[e]; mn[e] = Math.min(mn[e], v); mx[e] = Math.max(mx[e], v); }
    const ye = mx[1] - mn[1], ze = mx[2] - mn[2];
    if (ye < .3 || Math.abs(ye - ze) > .3 * ye || mn[1] > .2 || mx[0] - mn[0] > ye) continue; // inte ett hjul
    WH.push([(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2, ye / 2, 0]);
    for (const t of C.T) (tag.get(t.G) || tag.set(t.G, new Map()).get(t.G)).set(t.q, WH.length - 1);
  }
  // framaxeln styr: hjulen längst fram (mer än en fjärdedel av halva längden framför mitten)
  const zf = Math.max(...WH.map(w => w[2]));
  for (const w of WH) if (w[2] > half[2] * .25 && zf - w[2] < .3) w[4] = 1;
  // dela grupperna: varje hjuls trianglar blir en egen grupp med wh = hjulets nummer
  for (const [key, G] of [...groups]) {
    const parts = new Map();
    const TG = tag.get(G); if (!TG) continue;
    for (let q = 0; q < G.I.length; q += 3) { const w = TG.get(q); if (w == null) continue; (parts.get(w) || parts.set(w, []).get(w)).push(q); }
    if (!parts.size) continue;
    const rest = [];
    const keep = new Set([...parts.values()].flat());
    for (let q = 0; q < G.I.length; q += 3) if (!keep.has(q)) rest.push(G.I[q], G.I[q + 1], G.I[q + 2]);
    for (const [w, qs] of parts) {
      const map = new Map(), H = { ...G, P: [], N: [], I: [], U: G.U ? [] : null, wh: w };
      for (const q of qs) for (const i of [G.I[q], G.I[q + 1], G.I[q + 2]]) { if (!map.has(i)) { map.set(i, H.P.length); H.P.push(G.P[i]); H.N.push(G.N[i]); if (H.U) H.U.push(G.U[i]); } H.I.push(map.get(i)); }
      groups.set(key + '|w' + w, H);
    }
    if (rest.length) G.I = rest; else groups.delete(key);
  }
  return WH.map(w => w.map(v => +v.toFixed(3)));
}

const res = {};
for (const M of MODELS) if (!M.base) res[M.id] = convert(M);
let js = '// Genererad av tools/modell3d.js – egna 3D-modeller av fordonen. Ändra inte för hand.\n' +
  '// Per modell: q = skala för Int16-positionerna (meter), g = grupper per material: c = färg, e = lysfärg, lamp = lampans sort,\n' +
  '// t = textur (index i tex), u = var texturkoordinaterna börjar (Float32), cut = urklipp, a = genomskinlighet, po = ligger utanpå (1 lack, 2 dekal),\n' +
  '// wh = hjulets nummer (modellens wh: [x, y, z, radie, styr] i meter, snurrar och styr i spelet),\n' +
  '// lk = utbytbar lack (base/lack-poster byter dess färg), drv = föraren, so = matbilens sort (base-poster med sort visar bara sin), ol = konturskal även med texturer,\n' +
  '// n = antal hörn, i = antal index, o = var gruppen börjar i b64 (positioner Int16, normaler Int8, index Uint16).\n' +
  'const MODELS3D = {\n';
for (const id in res) js += `  ${id}: { q: ${JSON.stringify(res[id].q)}, g: ${JSON.stringify(res[id].g)},${res[id].ol ? ' ol: 1,' : ''}${res[id].wh.length ? ` wh: ${JSON.stringify(res[id].wh)},` : ''}${res[id].tex.length ? `\n    tex: ${JSON.stringify(res[id].tex)},` : ''}\n    b64: '${res[id].b64}' },\n`;
// samma kropp i en annan färg: base = modellen vars geometri används, lack = nya färger för grupperna med lk
for (const M of MODELS) if (M.base) js += `  ${M.id}: { base: '${M.base}', lack: ${JSON.stringify(M.lack)}${M.sort ? `, sort: '${M.sort}'` : ''} },\n`;
js += '};\n';
fs.writeFileSync(path.join(ROOT, 'js', 'modeller3d.js'), js);
console.log('js/modeller3d.js', (js.length / 1024).toFixed(0), 'kB');
