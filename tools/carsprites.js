// Bygger img/cars.png + js/carsprites.js från GLB-modellerna i tools/models (Quaternius, CC0).
// Varje bil renderas i spelets isovinkel i fyra färdriktningar med z-buffer, platt ljus och tecknad kontur.
// Kör: node tools/carsprites.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..');

// ---- inställningar --------------------------------------------------------------------------------------
const HW = 32, HHt = 16;          // samma som render.js
const TILE_PER_M = 0.72;          // ca 4,2 m lång bil → 3 rutor
const ZPX_PER_M = 40;             // höjd i px per meter (bilen blir ca 50 px hög)
const RES = 2;                    // spritens upplösning (px per spel-px)
const SS = 2;                     // översampling för mjuka kanter
const OUT = [0x3b, 0x2f, 0x4a];
const lin = h => require('./fordon/verktyg').hex2lin(h); // hex → linjär färg (som i GLB)
const CARS = [
  // Familjekombin (tools/fordon/kombi.js): samma kropp, lacken byts
  { id: 'kombi_bla', file: 'kombi.glb', fit: 4.7, lamps: true, body: { Lack: lin('#2D78C8') } },
  { id: 'kombi_rod', file: 'kombi.glb', fit: 4.7, lamps: true, body: { Lack: lin('#C8302A') } },
  { id: 'liten_ljusbla', file: 'quaternius_cc0-normal-car-1191.glb' },
  { id: 'liten_gron', file: 'quaternius_cc0-normal-car-1191.glb', body: { LightBlue: [0.25, 0.62, 0.22] } },
  // lyxsportbilen Blixten och Gula faran (tools/fordon/sport.js): Lack = kaross, Lack2 = ränder, spoiler och kjolar
  { id: 'sport_orange', file: 'sport.glb', fit: 4.5, lamps: true, body: { Lack: lin('#F07A12'), Lack2: lin('#1E2126') } },
  { id: 'sport_gul', file: 'sport.glb', fit: 4.5, lamps: true, body: { Lack: lin('#F2C21B'), Lack2: lin('#1E2126') } },
  { id: 'sport_vit', file: 'quaternius_cc0-sports-car-1371.glb' },
  { id: 'sport_lila', file: 'quaternius_cc0-sports-car-1371.glb', body: { 'White.001': [0.38, 0.16, 0.62] } },
  // skalas om till rätt längd (fit), vänds vid behov (yaw i grader) och kan göras lägre (hk)
  { id: 'taxi', file: 'arunangshubanerjee-taxi-2087.glb', fit: 4.5, yaw: 0, special: true },
  // polisbilen: egen modell (förenklad från originalet med glTF-Transform/meshoptimizer), lampor och blåljus från modellen.
  // skin: lacken vinner över delar strax innanför (förenklingen kan få dem att sticka ut)
  { id: 'polis', file: 'polisbil.glb', fit: 4.8, yaw: 0, special: true, lamps: true, skin: /^lack_vit$/, skinBias: .1 },
  { id: 'ambulans', file: 'waqas-hader-110-ambulance-5477.glb', fit: 4.6, hk: .8, yaw: 180, special: true },
  // postbilen: lamporna (material med emissive) sparas så att spelet kan tända dem rätt
  { id: 'post', file: 'postbil.glb', fit: 4.9, special: true, lamps: true },
  // flyttbilen: lastbil med skåp, skalad till 7,2 m så att den passar bredvid husen
  { id: 'lastbil', file: 'lastbil.glb', fit: 7.2, special: true, lamps: true },
  // stadsbussen: egen modell byggd av tools/buss.js (skylten ovanför framrutan visar linje 3 Centrum)
  { id: 'buss', file: 'buss.glb', fit: 8.4, special: true, lamps: true },
  // glassbilen Frostis (egen modell, strålkastare och bakljus omdöpta till Lampa_Halvljus/Lampa_Bakljus)
  { id: 'glassbil', file: 'glassbil.glb', fit: 5.6, special: true, lamps: true },
  // brandbilen (tools/fordon/brandbil.js): svensk räddningstjänst, 7,6 m
  { id: 'brandbil', file: 'brandbil.glb', fit: 7.6, special: true, lamps: true },
];
// lampans sort från materialets namn (bara material som lyser, dvs. har emissive)
function lampKind(m) {
  const e = m.emissiveFactor; if (!e || !(e[0] + e[1] + e[2] > 0)) return null;
  const n = (m.name || '').toLowerCase();
  if (/skarm|skärm|screen/.test(n)) return null;  // skärmar lyser men är inga lampor
  if (/skylt|sign/.test(n)) return 'sign';   // destinationsskylt: lyser alltid
  if (/dörr|dorr|door/.test(n)) return 'door'; // dörröppning: syns när bussen står vid en hållplats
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
  return 'drl'; // namnlösa vita lampor fram = varselljus
}
// riktningar: framåt i spelvärlden
const DIRS = { px: [1, 0], nx: [-1, 0], py: [0, 1], ny: [0, -1] };

// ---- PNG-läsare (för texturer) --------------------------------------------------------------------------
function readPNG(buf, rawOut) {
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
  if (rawOut) { if (bpp !== 4) throw new Error('väntade RGBA'); return { w, h, raw: new Uint8ClampedArray(out.buffer, out.byteOffset, out.length) }; }
  const s2l = (v) => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const lut = Array.from({ length: 256 }, (_, v) => s2l(v));
  return { w, h, sample(u, v) {
    const x = Math.min(w - 1, Math.max(0, Math.floor((u - Math.floor(u)) * w))), y = Math.min(h - 1, Math.max(0, Math.floor((v - Math.floor(v)) * h))), k = (y * w + x) * bpp;
    const a = bpp === 4 ? out[k + 3] / 255 : bpp === 2 ? out[k + 1] / 255 : 1;
    return bpp >= 3 ? [lut[out[k]], lut[out[k + 1]], lut[out[k + 2]], a] : [lut[out[k]], lut[out[k]], lut[out[k]], a];
  } };
}

// ---- GLB ----------------------------------------------------------------------------------------------
const mmul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function trs(nd) {
  if (nd.matrix) return nd.matrix;
  const [x, y, z, w] = nd.rotation || [0, 0, 0, 1], [sx, sy, sz] = nd.scale || [1, 1, 1], [tx, ty, tz] = nd.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
}
function loadGLB(file, body = {}, opt = {}) {
  const b = fs.readFileSync(path.join(__dirname, 'models', file));
  const jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString());
  const binStart = 20 + jl + 8, bin = b.slice(binStart);
  const view = (bv) => { const v = j.bufferViews[bv]; return bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); };
  const acc = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], off = (v.byteOffset || 0) + (a.byteOffset || 0);
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
    const stride = v.byteStride ? v.byteStride / T.BYTES_PER_ELEMENT : n, out = [];
    const arr = new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + (stride * (a.count - 1) + n) * T.BYTES_PER_ELEMENT));
    for (let k = 0; k < a.count; k++) out.push(n === 1 ? arr[k * stride] : Array.from(arr.slice(k * stride, k * stride + n)));
    return out;
  };
  const texCache = {};
  const tex = (ti) => { if (ti == null) return null; const src = j.textures[ti].source; return texCache[src] || (texCache[src] = readPNG(view(j.images[src].bufferView))); };
  const tris = []; let partN = 0;
  const visit = (ni, M) => {
    const nd = j.nodes[ni], W = mmul(M, trs(nd));
    if (nd.mesh != null) for (const pr of j.meshes[nd.mesh].primitives) {
      const part = ++partN, lamp = opt.lamps ? lampKind(j.materials[pr.material] || {}) : null;
      const m = j.materials[pr.material] || { name: '', pbrMetallicRoughness: {} }, name = m.name, pbr = m.pbrMetallicRoughness || {};
      const col = body[name] || (pbr.baseColorFactor || [1, 1, 1]).slice(0, 3), alpha = (pbr.baseColorFactor || [1, 1, 1, 1])[3] ?? 1;
      // genomskinligt: rutor ritas som tecknade rutor, tunna kupor och lampglas hoppas över så att lamporna syns
      const win = opt.lamps && /glass/i.test(name) && !/^r_/i.test(name);
      if (opt.lamps && m.alphaMode === 'BLEND' && !win && alpha <= .5) continue;
      const cut = m.alphaMode === 'MASK' ? (m.alphaCutoff ?? .5) : -1;
      const zbias = cut >= 0 ? .15 : (opt.skin && opt.skin.test(name) ? opt.skinBias || .03 : 0); // lacken vinner över delar strax innanför (förenklad modell)
      const T = tex(pbr.baseColorTexture && pbr.baseColorTexture.index);
      const tf = ([x, y, z]) => [W[0] * x + W[4] * y + W[8] * z + W[12], W[1] * x + W[5] * y + W[9] * z + W[13], W[2] * x + W[6] * y + W[10] * z + W[14]];
      const P = acc(pr.attributes.POSITION).map(tf), I = pr.indices != null ? acc(pr.indices) : P.map((_, i) => i);
      const UV = T && pr.attributes.TEXCOORD_0 != null ? acc(pr.attributes.TEXCOORD_0) : null;
      for (let k = 0; k < I.length; k += 3) tris.push({ p: [P[I[k]], P[I[k + 1]], P[I[k + 2]]], col, mat: name, part, lamp, win, glassA: win ? alpha : 1, cut, zbias, tex: UV ? T : null, uv: UV ? [UV[I[k]], UV[I[k + 1]], UV[I[k + 2]]] : null });
    }
    for (const c of nd.children || []) visit(c, W);
  };
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const ni of (j.scenes[j.scene || 0] || { nodes: j.nodes.map((_, i) => i) }).nodes) visit(ni, I4);
  if (opt.fit) { // centrera, ställ på marken, längsta axeln framåt (Z), skala till fit meter
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const t of tris) for (const q of t.p) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], q[a]); mx[a] = Math.max(mx[a], q[a]); }
    const swap = mx[0] - mn[0] > mx[2] - mn[2], len = Math.max(mx[0] - mn[0], mx[2] - mn[2]), k = opt.fit / len;
    const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2, yaw = (opt.yaw || 0) * Math.PI / 180, cy = Math.cos(yaw), sy = Math.sin(yaw);
    // klart glas lågt ner är lampglas (strålkastare, baklyktor): hoppas över så att lamporna syns, rutor sitter högre upp
    for (let i = tris.length - 1; i >= 0; i--) { const t = tris[i]; if (t.win && t.glassA <= .5 && (t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3 - mn[1] < .55 * (mx[1] - mn[1])) tris.splice(i, 1); }
    for (const t of tris) t.p = t.p.map(([x, y, z]) => { let X = (x - cx) * k, Z = (z - cz) * k; if (swap) [X, Z] = [-Z, X]; return [X * cy + Z * sy, (y - mn[1]) * k * (opt.hk || 1), -X * sy + Z * cy]; });
    console.log(file, 'storlek', (mx[0] - mn[0]).toFixed(2), (mx[1] - mn[1]).toFixed(2), (mx[2] - mn[2]).toFixed(2), 'skala', k.toFixed(3));
  }
  return tris;
}

// ---- rasterisering ------------------------------------------------------------------------------------
const lin2s = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055)));
const VIEW = (() => { const v = [1, 1, 2 * HHt / ZPX_PER_M * TILE_PER_M]; const l = Math.hypot(...v); return v.map(a => a / l); })();
const LIGHT = (() => { const v = [-.45, .35, 1]; const l = Math.hypot(...v); return v.map(a => a / l); })();

function render(tris, dir) {
  const [fx, fy] = DIRS[dir], rx = -fy, ry = fx; // höger-vektor i marken (modellens +X är vänster sida)
  const K = RES * SS;
  // modell: X = vänster, Y = upp, Z = fram → spelvärld (gx, gy, gz i meter)
  const W3 = tris.map(t => ({ ...t, w: t.p.map(([x, y, z]) => [(z * fx - x * rx) * TILE_PER_M, (z * fy - x * ry) * TILE_PER_M, y]) }));
  const scr = (g) => [((g[0] - g[1]) * HW) * K, ((g[0] + g[1]) * HHt - g[2] * ZPX_PER_M) * K, g[0] + g[1] + g[2]]  // djup: växer mot betraktaren;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const t of W3) { t.s = t.w.map(scr); for (const [sx, sy] of t.s) { x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } }
  const pad = 4 * K, ox = Math.floor(x0) - pad, oy = Math.floor(y0) - pad;
  const w = Math.ceil((x1 - ox + pad) / SS) * SS, h = Math.ceil((y1 - oy + pad) / SS) * SS;
  const zb = new Float32Array(w * h).fill(-1e9), zt = new Float32Array(w * h).fill(-1e9), cb = new Uint8ClampedArray(w * h * 3), id = new Int32Array(w * h).fill(-1);
  W3.forEach((t, ti) => {
    const [a, b, c] = t.w;
    const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * TILE_PER_M], v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * TILE_PER_M];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const nl = Math.hypot(...n) || 1; n = n.map(q => q / nl);
    if (n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2] < 0) n = n.map(q => -q);
    const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const glowMat = /Headlights|TailLights|^light/.test(t.mat), win = t.win || (/^windows?\b/i.test(t.mat) || /^Glas(Ljus)?$/.test(t.mat));
    let col = t.col.map(q => q * (glowMat ? 1.15 : .5 + .62 * lit));
    if (win) col = [.14 + .25 * lit, .22 + .3 * lit, .36 + .35 * lit]; // tecknade blåaktiga rutor
    const rgb = col.map(lin2s), shadeK = glowMat ? 1.15 : .5 + .62 * lit, T = t.tex, UV = t.uv;
    const P = t.s.map(([sx, sy, d]) => [sx - ox, sy - oy, d]);
    const minx = Math.max(0, Math.floor(Math.min(P[0][0], P[1][0], P[2][0]))), maxx = Math.min(w - 1, Math.ceil(Math.max(P[0][0], P[1][0], P[2][0])));
    const miny = Math.max(0, Math.floor(Math.min(P[0][1], P[1][1], P[2][1]))), maxy = Math.min(h - 1, Math.ceil(Math.max(P[0][1], P[1][1], P[2][1])));
    const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
    if (Math.abs(area) < 1e-6) return;
    for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) {
      const px = x + .5, py = y + .5;
      const w0 = ((P[1][0] - px) * (P[2][1] - py) - (P[2][0] - px) * (P[1][1] - py)) / area;
      const w1 = ((P[2][0] - px) * (P[0][1] - py) - (P[0][0] - px) * (P[2][1] - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const d0 = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2], d = d0 + t.zbias, k = y * w + x; // dekaler ligger alltid utanpå karossen (zt = riktigt djup för konturen)
      if (d > zb[k]) {
        const tc = T && T.sample(w0 * UV[0][0] + w1 * UV[1][0] + w2 * UV[2][0], w0 * UV[0][1] + w1 * UV[1][1] + w2 * UV[2][1]);
        if (tc && t.cut >= 0 && tc[3] < t.cut) continue; // urklippt (dekaler)
        zb[k] = d; zt[k] = d0; id[k] = ti;
        if (T) { cb[k * 3] = lin2s(tc[0] * t.col[0] * shadeK); cb[k * 3 + 1] = lin2s(tc[1] * t.col[1] * shadeK); cb[k * 3 + 2] = lin2s(tc[2] * t.col[2] * shadeK); }
        else { cb[k * 3] = rgb[0]; cb[k * 3 + 1] = rgb[1]; cb[k * 3 + 2] = rgb[2]; }
      }
    }
  });
  // synliga lampor: medelpunkt för lampans synliga pixlar (efter z-buffern)
  const lampAcc = new Map();
  for (let k = 0; k < w * h; k++) {
    const ti = id[k]; if (ti < 0) continue; const t = W3[ti]; if (!t.lamp) continue;
    let A = lampAcc.get(t.part); if (!A) { A = { kind: t.lamp, n: 0, x: 0, y: 0, side: 0 }; for (const q of t.p) A.side += q[0]; lampAcc.set(t.part, A); }
    A.n++; A.x += k % w; A.y += Math.floor(k / w);
  }
  const lamps = [];
  for (const A of lampAcc.values()) {
    if (A.n < K * K) continue; // bara en strimma syns: räknas inte
    let kind = A.kind; if (kind === 'blink') kind = A.side > 0 ? 'bl' : 'br'; // modellens +X är vänster sida
    lamps.push([kind, +(((A.x / A.n + .5) - (-ox)) / SS / RES).toFixed(1), +(((A.y / A.n + .5) - (-oy)) / SS / RES).toFixed(1), +Math.max(1, Math.sqrt(A.n) / SS / RES * .6).toFixed(1)]);
  }
  // kontur: silhuett (tjock) + djupsprång inuti (tunn)
  const rgba = new Float32Array(w * h * 4);
  const R = Math.round(1.6 * K), Ri = Math.max(1, Math.round(.6 * K));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (id[k] >= 0) {
      let edge = false;
      for (let dy = -Ri; dy <= Ri && !edge; dy++) for (let dx = -Ri; dx <= Ri; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const kk = yy * w + xx; if (id[kk] >= 0 && zt[kk] - zt[k] > .12) { edge = true; break; }
      }
      const c = edge ? OUT : [cb[k * 3], cb[k * 3 + 1], cb[k * 3 + 2]];
      rgba.set([c[0], c[1], c[2], 255], k * 4);
    } else {
      let near = false;
      for (let dy = -R; dy <= R && !near; dy++) for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue; const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (id[yy * w + xx] >= 0) { near = true; break; }
      }
      if (near) rgba.set([OUT[0], OUT[1], OUT[2], 255], k * 4);
    }
  }
  // nedskalning
  const W = w / SS, H = h / SS, out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) { const k = ((y * SS + dy) * w + x * SS + dx) * 4, al = rgba[k + 3]; r += rgba[k] * al; g += rgba[k + 1] * al; b += rgba[k + 2] * al; a += al; }
    const o = (y * W + x) * 4; if (a) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = a / (SS * SS); }
  }
  // ankare: bilens mittpunkt på marken (spelvärld 0,0,0)
  return { w: W, h: H, data: out, ax: -ox / SS, ay: -oy / SS, lamps };
}

// ---- PNG -----------------------------------------------------------------------------------------------
function png(w, h, data) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(type), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(data.buffer, data.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- spriteark -----------------------------------------------------------------------------------------
const sprites = [];
// Modeller vars licens inte tillåter att filen delas (t.ex. Pixabay) finns inte i projektet.
// Saknas en modellfil återanvänds bilens färdiga bilder från nuvarande img/cars.png.
let OLD = null;
const oldSprites = () => {
  if (OLD) return OLD;
  const src = fs.readFileSync(path.join(ROOT, 'js', 'carsprites.js'), 'utf8'), m = src.match(/const CAR_SPRITES = (\{.*\});/);
  return (OLD = { meta: JSON.parse(m[1]), img: readPNG(fs.readFileSync(path.join(ROOT, 'img', 'cars.png')), true) });
};
for (const car of CARS) {
  if (fs.existsSync(path.join(__dirname, 'models', car.file))) { const tris = loadGLB(car.file, car.body, car); for (const d of Object.keys(DIRS)) sprites.push({ car: car.id, d, ...render(tris, d) }); continue; }
  const O = oldSprites(); if (!O.meta[car.id]) { console.warn('saknar både modell och gammal bild för', car.id); continue; }
  console.log(car.id, ': modellfilen saknas, återanvänder befintliga bilder');
  for (const d of Object.keys(DIRS)) {
    const [x0, y0, w, h, ax, ay] = O.meta[car.id][d], data = new Uint8ClampedArray(w * h * 4);
    for (let r = 0; r < h; r++) data.set(O.img.raw.subarray(((y0 + r) * O.img.w + x0) * 4, ((y0 + r) * O.img.w + x0 + w) * 4), r * w * 4);
    sprites.push({ car: car.id, d, w, h, data, ax, ay });
  }
}
// 2048 brett och packat efter höjd, så att ingen sida blir större än 4096 px
const SHEET_W = 2048; let x = 0, y = 0, rowH = 0;
for (const s of sprites.slice().sort((a, b) => b.h - a.h)) { if (x + s.w > SHEET_W) { x = 0; y += rowH + 2; rowH = 0; } s.x = x; s.y = y; x += s.w + 2; rowH = Math.max(rowH, s.h); }
const SH = y + rowH, sheet = new Uint8ClampedArray(SHEET_W * SH * 4);
for (const s of sprites) for (let r = 0; r < s.h; r++) sheet.set(s.data.subarray(r * s.w * 4, (r + 1) * s.w * 4), ((s.y + r) * SHEET_W + s.x) * 4);
fs.writeFileSync(path.join(ROOT, 'img', 'cars.png'), png(SHEET_W, SH, sheet));
const meta = {}; for (const s of sprites) (meta[s.car] = meta[s.car] || {})[s.d] = [s.x, s.y, s.w, s.h, +s.ax.toFixed(1), +s.ay.toFixed(1)];
const lampMeta = {}; for (const s of sprites) if (s.lamps && s.lamps.length) (lampMeta[s.car] = lampMeta[s.car] || {})[s.d] = s.lamps;
if (fs.existsSync(path.join(ROOT, 'js', 'carsprites.js'))) { const m = fs.readFileSync(path.join(ROOT, 'js', 'carsprites.js'), 'utf8').match(/const CAR_LAMPS = (\{.*\});/); if (m) for (const [k, v] of Object.entries(JSON.parse(m[1]))) if (!lampMeta[k]) lampMeta[k] = v; }
fs.writeFileSync(path.join(ROOT, 'js', 'carsprites.js'),
  `// Genererad av tools/carsprites.js – fordonens sprites (källor i tools/models/KALLOR.md). Ändra inte för hand.\n` +
  `const CAR_SPRITE_RES = ${RES};\nconst CAR_SPRITES = ${JSON.stringify(meta)};\n` +
  `// specialfordon som inte kör i vanliga trafiken av sig själva\nconst CAR_SPECIAL = ${JSON.stringify(CARS.filter(c => c.special).map(c => c.id))};\n` +
  `// synliga lampor per riktning: [sort, dx, dy, radie] i spel-px från bilens mittpunkt på marken\n` +
  `// sort: head, drl, pos, side, tail, brake, rev, bl/br (blinkers vänster/höger), roof, blueL/blueR (blåljus), flash\nconst CAR_LAMPS = ${JSON.stringify(lampMeta)};\n`);
console.log('sheet', SHEET_W, 'x', SH, sprites.length, 'sprites', sprites.map(s => s.w + 'x' + s.h).slice(0, 4).join(' '));
