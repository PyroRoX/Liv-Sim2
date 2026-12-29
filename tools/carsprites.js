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
// personbilarna: id → [kropp, lackfärg]. Ordningen är densamma som förut (sparfiler och trafikens färger), sedanerna är nya.
const LACK = {
  kombi_bla: ['kropp_kombi', '#2D78C8'], kombi_rod: ['kropp_kombi', '#C8302A'], liten_ljusbla: ['kropp_liten', '#7FB8E0'], liten_gron: ['kropp_liten', '#3E9E44'],
  sport_orange: ['kropp_sport', '#F07A12'], sport_gul: ['kropp_sport', '#F2C21B'], sport_vit: ['kropp_coupe', '#EEF0F0'], sport_lila: ['kropp_coupe', '#6A2FA0'],
  sedan_gra: ['kropp_sedan', '#8A9098'], sedan_svart: ['kropp_sedan', '#2A2D33'],
};
const CARS = [
  // personbilarnas fem kroppar (tools/fordon/): ritas i lager, och spelet färgar lacken (CAR_LACK nedan)
  { id: 'kropp_kombi', file: 'kombi.glb', fit: 4.7, lamps: true, lager: true, special: true },
  { id: 'kropp_liten', file: 'liten.glb', fit: 3.8, lamps: true, lager: true, special: true },
  { id: 'kropp_sport', file: 'sport.glb', fit: 4.5, lamps: true, lager: true, special: true },
  { id: 'kropp_coupe', file: 'coupe.glb', fit: 4.5, lamps: true, lager: true, special: true },
  { id: 'kropp_sedan', file: 'sedan.glb', fit: 4.7, lamps: true, lager: true, special: true },
  // taxin (tools/fordon/taxi.js): kombin i gult med taklykta och gula skyltar
  { id: 'taxi', file: 'taxi.glb', fit: 4.7, special: true, lamps: true },
  // polisbilen: egen modell (förenklad från originalet med glTF-Transform/meshoptimizer), lampor och blåljus från modellen.
  // skin: lacken vinner över delar strax innanför (förenklingen kan få dem att sticka ut)
  { id: 'polis', file: 'polisbil.glb', fit: 4.8, yaw: 0, special: true, lamps: true, skin: /^lack_vit$/, skinBias: .1 },
  // ambulansen (tools/fordon/ambulans.js): gul med grön-gult rutmönster, blåljus från modellen
  { id: 'ambulans', file: 'ambulans.glb', fit: 6.4, special: true, lamps: true },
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
  // steg 4 (tools/fordon/): sopbil, plogbil, bärgningsbil, skolbussen Skolskjuts och matbilen i sju sorter
  { id: 'sopbil', file: 'sopbil.glb', fit: 7.9, special: true, lamps: true },
  { id: 'plog', file: 'plog.glb', fit: 7.9, special: true, lamps: true },
  { id: 'bargning', file: 'bargning.glb', fit: 7.3, special: true, lamps: true },
  { id: 'skolbuss', file: 'skolbuss.glb', fit: 8.8, special: true, lamps: true },
  // matbilen: samma modell, lacken byts (body) och bara sortens skylt ritas (sort)
  ...Object.entries(require('./fordon/matbil').SORTER).map(([sort, [, col]]) => ({ id: 'matbil_' + sort, file: 'matbil.glb', fit: 5.8, special: true, lamps: true, sort, body: { Lack: lin(col) } })),
];
// lampans sort från materialets namn (bara material som lyser, dvs. har emissive)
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
  return 'drl'; // namnlösa vita lampor fram = varselljus
}
// riktningar: framåt i spelvärlden. Diagonalerna (pp, pn, np, nn) används mitt i en sväng, bara för fordon med diag
const DIRS = { px: [1, 0], nx: [-1, 0], py: [0, 1], ny: [0, -1] }, R2 = Math.SQRT1_2;
const DIAG = { pp: [R2, R2], pn: [R2, -R2], np: [-R2, R2], nn: [-R2, -R2] };
const DIAG_IDS = /^(kropp_|taxi$|polis$|ambulans$|post$|buss$|skolbuss$|sopbil$|plog$|glassbil$)/;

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
      if (opt.sort && /^dekal_sort_/.test(name) && name !== 'dekal_sort_' + opt.sort) continue; // matbilen: bara den här sortens skylt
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
  if (opt.lamps && EGNA.has(file)) delaLampor(tris);
  return tris;
}
// fordonen som byggs i kod (tools/fordon/) har alla lampor av en sort i samma material: dela dem i de lampor som sitter för sig
// (vänster/höger, fram/bak), annars ritas de som en enda lampa mitt emellan
const EGNA = new Set(['kombi.glb', 'liten.glb', 'sport.glb', 'coupe.glb', 'sedan.glb', 'taxi.glb', 'ambulans.glb', 'brandbil.glb', 'sopbil.glb', 'plog.glb', 'bargning.glb', 'skolbuss.glb', 'matbil.glb']);
function delaLampor(tris, lucka = .15) {
  const delar = new Map(); for (const t of tris) if (t.lamp) { if (!delar.has(t.part)) delar.set(t.part, []); delar.get(t.part).push(t); }
  for (const [part, T] of delar) {
    // öar: lådor (min/max) som ligger närmare varandra än lucka meter hör ihop
    let oar = T.map(t => ({ T: [t], a: [0, 1, 2].map(i => Math.min(...t.p.map(q => q[i]))), b: [0, 1, 2].map(i => Math.max(...t.p.map(q => q[i]))) }));
    for (let igen = true; igen;) {
      igen = false;
      for (let i = 0; i < oar.length; i++) for (let j = oar.length - 1; j > i; j--) {
        const A = oar[i], B = oar[j]; if ([0, 1, 2].some(k => A.a[k] - B.b[k] > lucka || B.a[k] - A.b[k] > lucka)) continue;
        A.T.push(...B.T); A.a = A.a.map((v, k) => Math.min(v, B.a[k])); A.b = A.b.map((v, k) => Math.max(v, B.b[k])); oar.splice(j, 1); igen = true;
      }
    }
    oar.forEach((o, i) => { if (i) for (const t of o.T) t.part = part + '_' + i; });
  }
}

// ---- rasterisering ------------------------------------------------------------------------------------
const lin2s = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055)));
const VIEW = (() => { const v = [1, 1, 2 * HHt / ZPX_PER_M * TILE_PER_M]; const l = Math.hypot(...v); return v.map(a => a / l); })();
const LIGHT = (() => { const v = [-.45, .35, 1]; const l = Math.hypot(...v); return v.map(a => a / l); })();
const HALF = (() => { const v = LIGHT.map((a, i) => a + VIEW[i]); const l = Math.hypot(...v); return v.map(a => a / l); })(); // glans (Blinn)

function render(tris, dir, opt = {}) {
  const [fx, fy] = DIRS[dir] || DIAG[dir], rx = -fy, ry = fx; // höger-vektor i marken (modellens +X är vänster sida)
  const K = RES * SS;
  // modell: X = vänster, Y = upp, Z = fram → spelvärld (gx, gy, gz i meter)
  const W3 = tris.map(t => ({ ...t, w: t.p.map(([x, y, z]) => [(z * fx - x * rx) * TILE_PER_M, (z * fy - x * ry) * TILE_PER_M, y]) }));
  const scr = (g) => [((g[0] - g[1]) * HW) * K, ((g[0] + g[1]) * HHt - g[2] * ZPX_PER_M) * K, g[0] + g[1] + g[2]]  // djup: växer mot betraktaren;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const t of W3) { t.s = t.w.map(scr); for (const [sx, sy] of t.s) { x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } }
  const pad = 4 * K, ox = Math.floor(x0) - pad, oy = Math.floor(y0) - pad;
  const w = Math.ceil((x1 - ox + pad) / SS) * SS, h = Math.ceil((y1 - oy + pad) / SS) * SS;
  const zb = new Float32Array(w * h).fill(-1e9), zt = new Float32Array(w * h).fill(-1e9), cb = new Uint8ClampedArray(w * h * 3), id = new Int32Array(w * h).fill(-1);
  // lager (personbilarna): höjd, ljus och glans per pixel för lack-, glans- och smutslagret
  const LG = opt.lager, hb = LG ? new Float32Array(w * h) : null, sk = LG ? new Float32Array(w * h) : null, sp = LG ? new Float32Array(w * h) : null;
  const drawTri = (t, ti, B) => {
    const [a, b, c] = t.w;
    const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * TILE_PER_M], v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * TILE_PER_M];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const nl = Math.hypot(...n) || 1; n = n.map(q => q / nl);
    if (n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2] < 0) n = n.map(q => -q);
    const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]), spec = Math.pow(Math.max(0, n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2]), 18);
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
      if (d > B.zb[k]) {
        const tc = T && T.sample(w0 * UV[0][0] + w1 * UV[1][0] + w2 * UV[2][0], w0 * UV[0][1] + w1 * UV[1][1] + w2 * UV[2][1]);
        if (tc && t.cut >= 0 && tc[3] < t.cut) continue; // urklippt (dekaler)
        B.zb[k] = d; B.zt[k] = d0; B.id[k] = ti; const cb = B.cb;
        if (T) { cb[k * 3] = lin2s(tc[0] * t.col[0] * shadeK); cb[k * 3 + 1] = lin2s(tc[1] * t.col[1] * shadeK); cb[k * 3 + 2] = lin2s(tc[2] * t.col[2] * shadeK); }
        else { cb[k * 3] = rgb[0]; cb[k * 3 + 1] = rgb[1]; cb[k * 3 + 2] = rgb[2]; }
        if (B.hb) { B.hb[k] = w0 * t.w[0][2] + w1 * t.w[1][2] + w2 * t.w[2][2]; B.sk[k] = shadeK; B.sp[k] = spec; }
      }
    }
  };
  const glasT = t => LG && /^Glas(Ljus)?$/.test(t.mat), forT = t => LG && /^Forare/.test(t.mat);
  W3.forEach((t, ti) => { if (!glasT(t) && !forT(t)) drawTri(t, ti, { zb, zt, id, cb, hb, sk, sp }); });
  let FB = null, GB = null;
  if (LG) { // med förare (egen buffert) och rutorna för sig (genomskinliga)
    FB = { zb: zb.slice(), zt: zt.slice(), id: id.slice(), cb: cb.slice() };
    W3.forEach((t, ti) => { if (forT(t)) drawTri(t, ti, FB); });
    GB = { zb: new Float32Array(w * h).fill(-1e9), zt: new Float32Array(w * h).fill(-1e9), id: new Int32Array(w * h).fill(-1), cb: new Uint8ClampedArray(w * h * 3) };
    W3.forEach((t, ti) => { if (glasT(t)) drawTri(t, ti, GB); });
  }
  // synliga lampor: medelpunkt för lampans synliga pixlar (efter z-buffern)
  const lampAcc = new Map();
  for (let k = 0; k < w * h; k++) {
    const ti = id[k]; if (ti < 0) continue; const t = W3[ti]; if (!t.lamp) continue;
    let A = lampAcc.get(t.part); if (!A) { A = { kind: t.lamp, n: 0, x: 0, y: 0, side: 0 }; for (const q of t.p) A.side += q[0]; lampAcc.set(t.part, A); }
    A.n++; A.x += k % w; A.y += Math.floor(k / w);
  }
  const lamps = [];
  // en delad lampa (delaLampor) bedöms efter alla sina delar ihop, så att smala bakljus inte försvinner
  const helN = {}, hel = q => String(q).split('_')[0]; for (const [q, A] of lampAcc) helN[hel(q)] = (helN[hel(q)] || 0) + A.n;
  for (const [q, A] of lampAcc) {
    if (helN[hel(q)] < K * K || A.n < K * K / 6) continue; // bara en strimma syns: räknas inte
    let kind = A.kind; if (kind === 'blink') kind = A.side > 0 ? 'bl' : 'br'; // modellens +X är vänster sida
    lamps.push([kind, +(((A.x / A.n + .5) - (-ox)) / SS / RES).toFixed(1), +(((A.y / A.n + .5) - (-oy)) / SS / RES).toFixed(1), +Math.max(1, Math.sqrt(A.n) / SS / RES * .6).toFixed(1)]);
  }
  // kontur: silhuett (tjock) + djupsprång inuti (tunn). Med lager ligger rutorna framför (genomskinliga, inredningen syns)
  // och lacken lämnas tom i baslagret: spelet färgar lacklagret och lägger det under (CAR_LAGER).
  const cov = k => id[k] >= 0 || (GB && GB.id[k] >= 0), zf = k => GB ? Math.max(zt[k], GB.zt[k]) : zt[k];
  const rgba = new Float32Array(w * h * 4), Ln = ['lack', 'glans', 'smuts', 'forare'], L4 = LG ? Object.fromEntries(Ln.map(n => [n, new Float32Array(w * h * 4)])) : null;
  const blend = (A, ka, Bc, kb, t) => [0, 1, 2].map(e => A[ka * 3 + e] * (1 - t) + Bc[kb * 3 + e] * t);
  const hs = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const R = Math.round(1.6 * K), Ri = Math.max(1, Math.round(.6 * K));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (cov(k)) {
      let edge = false;
      for (let dy = -Ri; dy <= Ri && !edge; dy++) for (let dx = -Ri; dx <= Ri; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const kk = yy * w + xx; if (cov(kk) && zf(kk) - zf(k) > .12) { edge = true; break; }
      }
      if (edge) { rgba.set([OUT[0], OUT[1], OUT[2], 255], k * 4); continue; }
      if (!LG) { rgba.set([cb[k * 3], cb[k * 3 + 1], cb[k * 3 + 2], 255], k * 4); continue; }
      const gl = GB.id[k] >= 0 && GB.zb[k] > zb[k]; let c;
      if (gl) { // bakom rutan: lack (insidan av dörrarna) visas som inredning, inte i modellens lackfärg
        const bak = id[k] >= 0 ? (W3[id[k]].mat === 'Lack' ? [62, 65, 72].map(v => v * Math.min(1, sk[k])) : [cb[k * 3], cb[k * 3 + 1], cb[k * 3 + 2]]) : null;
        c = bak ? [0, 1, 2].map(e => bak[e] * .45 + GB.cb[k * 3 + e] * .55) : [GB.cb[k * 3], GB.cb[k * 3 + 1], GB.cb[k * 3 + 2]];
      }
      else {
        const t = W3[id[k]];
        if (t.mat === 'Lack') {
          const g = lin2s(Math.min(1, sk[k])); L4.lack.set([g, g, g, 255], k * 4); c = null;
          const a = Math.min(.75, sp[k] * .5 + Math.max(0, sk[k] - 1) * 1.5); if (a > .02) L4.glans.set([255, 255, 255, a * 255], k * 4);
        } else c = [cb[k * 3], cb[k * 3 + 1], cb[k * 3 + 2]];
        if (/^(Lack|Plast|Svart|Hjulhus|Dack|DackSida|Botten|Falg|FalgMork)$/.test(t.mat) && hb[k] < .7) { // smuts nertill: fläckar och stänk
          let a = Math.min(1, Math.max(0, (.66 - hb[k]) / .36)) * (.3 + .7 * hs(x / 7 | 0, y / 7 | 0));
          if (hb[k] < .95 && hs(x, y) > .965) a = Math.max(a, .7);
          if (a > .03) L4.smuts.set([104, 80, 52, a * 230], k * 4);
        }
      }
      rgba.set(c ? [c[0], c[1], c[2], 255] : [0, 0, 0, 0], k * 4);
      if (FB.id[k] >= 0 && forT(W3[FB.id[k]])) { const g2 = GB.id[k] >= 0 && GB.zb[k] > FB.zb[k], f = g2 ? blend(FB.cb, k, GB.cb, k, .45) : [FB.cb[k * 3], FB.cb[k * 3 + 1], FB.cb[k * 3 + 2]]; L4.forare.set([f[0], f[1], f[2], 255], k * 4); }
    } else {
      let near = false;
      for (let dy = -R; dy <= R && !near; dy++) for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue; const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        if (cov(yy * w + xx)) { near = true; break; }
      }
      if (near) rgba.set([OUT[0], OUT[1], OUT[2], 255], k * 4);
    }
  }
  // nedskalning
  const W = w / SS, H = h / SS;
  const down = (src) => {
    const out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) { const k = ((y * SS + dy) * w + x * SS + dx) * 4, al = src[k + 3]; r += src[k] * al; g += src[k + 1] * al; b += src[k + 2] * al; a += al; }
      const o = (y * W + x) * 4; if (a) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = a / (SS * SS); }
    }
    return out;
  };
  const out = down(rgba), ax = -ox / SS, ay = -oy / SS;
  // lagren beskärs till det som syns (ankaret flyttas med)
  const crop = (d) => {
    let a0 = W, b0 = H, a1 = -1, b1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 2) { a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); }
    if (a1 < 0) return null;
    const cw = a1 - a0 + 1, ch = b1 - b0 + 1, o = new Uint8ClampedArray(cw * ch * 4);
    for (let y = 0; y < ch; y++) o.set(d.subarray(((b0 + y) * W + a0) * 4, ((b0 + y) * W + a0 + cw) * 4), y * cw * 4);
    return { w: cw, h: ch, data: o, ax: ax - a0, ay: ay - b0 };
  };
  // ankare: bilens mittpunkt på marken (spelvärld 0,0,0)
  return { w: W, h: H, data: out, ax, ay, lamps, lager: LG ? Object.fromEntries(Ln.map(n => [n, crop(down(L4[n]))]).filter(e => e[1])) : null };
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
  const n = +((src.match(/const CAR_SHEETS = (\d+)/) || [0, 1])[1]);
  return (OLD = { meta: JSON.parse(m[1]), imgs: Array.from({ length: n }, (_, i) => readPNG(fs.readFileSync(path.join(ROOT, 'img', i ? `cars${i + 1}.png` : 'cars.png')), true)) });
};
for (const car of CARS) {
  if (fs.existsSync(path.join(__dirname, 'models', car.file))) { const tris = loadGLB(car.file, car.body, car); for (const d of Object.keys(DIRS).concat(DIAG_IDS.test(car.id) ? Object.keys(DIAG) : [])) { const r = render(tris, d, car); sprites.push({ car: car.id, d, ...r }); for (const [ln, L] of Object.entries(r.lager || {})) sprites.push({ car: car.id, d, ln, ...L }); } continue; }
  const O = oldSprites(); if (!O.meta[car.id]) { console.warn('saknar både modell och gammal bild för', car.id); continue; }
  console.log(car.id, ': modellfilen saknas, återanvänder befintliga bilder');
  for (const d of Object.keys(DIRS)) {
    const [x0, y0, w, h, ax, ay, si] = O.meta[car.id][d], data = new Uint8ClampedArray(w * h * 4), img = O.imgs[si || 0];
    for (let r = 0; r < h; r++) data.set(img.raw.subarray(((y0 + r) * img.w + x0) * 4, ((y0 + r) * img.w + x0 + w) * 4), r * w * 4);
    sprites.push({ car: car.id, d, w, h, data, ax, ay });
  }
}
// ark om 2048 px bredd, packat efter höjd; nytt ark (cars2.png ...) när ett blir högre än 4096 px
const SHEET_W = 2048, SHEET_MAX = 4096, sheets = [{ h: 0 }]; let x = 0, y = 0, rowH = 0;
for (const s of sprites.slice().sort((a, b) => b.h - a.h)) {
  if (x + s.w > SHEET_W) { x = 0; y += rowH + 2; rowH = 0; }
  if (y + s.h > SHEET_MAX) { sheets.push({ h: 0 }); x = 0; y = 0; rowH = 0; }
  s.x = x; s.y = y; s.sheet = sheets.length - 1; x += s.w + 2; rowH = Math.max(rowH, s.h); sheets[s.sheet].h = Math.max(sheets[s.sheet].h, y + rowH);
}
sheets.forEach((S, si) => {
  const sheet = new Uint8ClampedArray(SHEET_W * S.h * 4);
  for (const s of sprites) if (s.sheet === si) for (let r = 0; r < s.h; r++) sheet.set(s.data.subarray(r * s.w * 4, (r + 1) * s.w * 4), ((s.y + r) * SHEET_W + s.x) * 4);
  fs.writeFileSync(path.join(ROOT, 'img', si ? `cars${si + 1}.png` : 'cars.png'), png(SHEET_W, S.h, sheet));
});
for (let si = sheets.length; si < 6; si++) { const f = path.join(ROOT, 'img', `cars${si + 1}.png`); if (fs.existsSync(f)) fs.unlinkSync(f); }
const rect = s => { const r = [s.x, s.y, s.w, s.h, +s.ax.toFixed(1), +s.ay.toFixed(1)]; if (s.sheet) r.push(s.sheet); return r; };
const meta = {}, lagMeta = {};
for (const s of sprites) if (!s.ln) (meta[s.car] = meta[s.car] || {})[s.d] = rect(s); else ((lagMeta[s.car] = lagMeta[s.car] || {})[s.d] = lagMeta[s.car][s.d] || {})[s.ln] = rect(s);
const lampMeta = {}; for (const s of sprites) if (s.lamps && s.lamps.length) (lampMeta[s.car] = lampMeta[s.car] || {})[s.d] = s.lamps;
if (fs.existsSync(path.join(ROOT, 'js', 'carsprites.js'))) { const m = fs.readFileSync(path.join(ROOT, 'js', 'carsprites.js'), 'utf8').match(/const CAR_LAMPS = (\{.*\});/); if (m) for (const [k, v] of Object.entries(JSON.parse(m[1]))) if (!lampMeta[k] && meta[k]) lampMeta[k] = v; }
fs.writeFileSync(path.join(ROOT, 'js', 'carsprites.js'),
  `// Genererad av tools/carsprites.js – fordonens sprites (källor i tools/models/KALLOR.md). Ändra inte för hand.\n` +
  `const CAR_SPRITE_RES = ${RES};\nconst CAR_SPRITES = ${JSON.stringify(meta)};\n` +
  `const CAR_SHEETS = ${sheets.length};\n` +
  `// personbilarna i lager: lack (gråskala, färgas i spelet), glans, smuts och förare per kropp och riktning\nconst CAR_LAGER = ${JSON.stringify(lagMeta)};\n` +
  `// personbilarnas id → [kropp, lackfärg]\nconst CAR_LACK = ${JSON.stringify(LACK)};\n` +
  `// specialfordon som inte kör i vanliga trafiken av sig själva\nconst CAR_SPECIAL = ${JSON.stringify(CARS.filter(c => c.special).map(c => c.id))};\n` +
  `// synliga lampor per riktning: [sort, dx, dy, radie] i spel-px från bilens mittpunkt på marken\n` +
  `// sort: head, drl, pos, side, tail, brake, rev, bl/br (blinkers vänster/höger), roof, blueL/blueR (blåljus), flash\nconst CAR_LAMPS = ${JSON.stringify(lampMeta)};\n`);
console.log('ark', sheets.map(S => SHEET_W + 'x' + S.h).join(', '), sprites.length, 'sprites', sprites.map(s => s.w + 'x' + s.h).slice(0, 4).join(' '));
