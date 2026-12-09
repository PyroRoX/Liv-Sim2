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
const CARS = [
  { id: 'kombi_bla', file: 'quaternius_cc0-normal-car-1190.glb' },
  { id: 'kombi_rod', file: 'quaternius_cc0-normal-car-1190.glb', body: { Blue: [0.80, 0.16, 0.12] } },
  { id: 'liten_ljusbla', file: 'quaternius_cc0-normal-car-1191.glb' },
  { id: 'liten_gron', file: 'quaternius_cc0-normal-car-1191.glb', body: { LightBlue: [0.25, 0.62, 0.22] } },
  { id: 'sport_orange', file: 'quaternius_cc0-sports-car-1370.glb' },
  { id: 'sport_gul', file: 'quaternius_cc0-sports-car-1370.glb', body: { Orange: [0.85, 0.62, 0.06], 'DarkOrange.001': [0.72, 0.50, 0.05] } },
  { id: 'sport_vit', file: 'quaternius_cc0-sports-car-1371.glb' },
  { id: 'sport_lila', file: 'quaternius_cc0-sports-car-1371.glb', body: { 'White.001': [0.38, 0.16, 0.62] } },
];
// riktningar: framåt i spelvärlden
const DIRS = { px: [1, 0], nx: [-1, 0], py: [0, 1], ny: [0, -1] };

// ---- GLB ----------------------------------------------------------------------------------------------
function loadGLB(file, body = {}) {
  const b = fs.readFileSync(path.join(__dirname, 'models', file));
  const jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl).toString());
  const binStart = 20 + jl + 8, bin = b.slice(binStart);
  const acc = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], off = (v.byteOffset || 0) + (a.byteOffset || 0);
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[a.componentType];
    const stride = v.byteStride ? v.byteStride / T.BYTES_PER_ELEMENT : n, out = [];
    const arr = new T(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + (stride * (a.count - 1) + n) * T.BYTES_PER_ELEMENT));
    for (let k = 0; k < a.count; k++) out.push(n === 1 ? arr[k * stride] : Array.from(arr.slice(k * stride, k * stride + n)));
    return out;
  };
  const tris = [];
  for (const nd of j.nodes) {
    if (nd.mesh == null) continue;
    const [qx, qy, qz, qw] = nd.rotation || [0, 0, 0, 1], s = nd.scale || [1, 1, 1], t = nd.translation || [0, 0, 0];
    const rot = ([x, y, z]) => { // q * v * q^-1
      const ix = qw * x + qy * z - qz * y, iy = qw * y + qz * x - qx * z, iz = qw * z + qx * y - qy * x, iw = -qx * x - qy * y - qz * z;
      return [ix * qw + iw * -qx + iy * -qz - iz * -qy, iy * qw + iw * -qy + iz * -qx - ix * -qz, iz * qw + iw * -qz + ix * -qy - iy * -qx];
    };
    const tf = (p) => { const r = rot([p[0] * s[0], p[1] * s[1], p[2] * s[2]]); return [r[0] + t[0], r[1] + t[1], r[2] + t[2]]; };
    for (const pr of j.meshes[nd.mesh].primitives) {
      const m = j.materials[pr.material], name = m.name;
      const col = body[name] || (m.pbrMetallicRoughness.baseColorFactor || [.8, .8, .8]).slice(0, 3);
      const P = acc(pr.attributes.POSITION).map(tf), I = pr.indices != null ? acc(pr.indices) : P.map((_, i) => i);
      for (let k = 0; k < I.length; k += 3) tris.push({ p: [P[I[k]], P[I[k + 1]], P[I[k + 2]]], col, mat: name });
    }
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
  const zb = new Float32Array(w * h).fill(-1e9), cb = new Uint8ClampedArray(w * h * 3), id = new Int32Array(w * h).fill(-1);
  W3.forEach((t, ti) => {
    const [a, b, c] = t.w;
    const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * TILE_PER_M], v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * TILE_PER_M];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const nl = Math.hypot(...n) || 1; n = n.map(q => q / nl);
    if (n[0] * VIEW[0] + n[1] * VIEW[1] + n[2] * VIEW[2] < 0) n = n.map(q => -q);
    const lit = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const glowMat = /Headlights|TailLights/.test(t.mat), win = /Windows/.test(t.mat);
    let col = t.col.map(q => q * (glowMat ? 1.15 : .5 + .62 * lit));
    if (win) col = [.14 + .25 * lit, .22 + .3 * lit, .36 + .35 * lit]; // tecknade blåaktiga rutor
    const rgb = col.map(lin2s);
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
      const d = w0 * P[0][2] + w1 * P[1][2] + w2 * P[2][2], k = y * w + x;
      if (d > zb[k]) { zb[k] = d; cb[k * 3] = rgb[0]; cb[k * 3 + 1] = rgb[1]; cb[k * 3 + 2] = rgb[2]; id[k] = ti; }
    }
  });
  // kontur: silhuett (tjock) + djupsprång inuti (tunn)
  const rgba = new Float32Array(w * h * 4);
  const R = Math.round(1.6 * K), Ri = Math.max(1, Math.round(.6 * K));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = y * w + x;
    if (id[k] >= 0) {
      let edge = false;
      for (let dy = -Ri; dy <= Ri && !edge; dy++) for (let dx = -Ri; dx <= Ri; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const kk = yy * w + xx; if (id[kk] >= 0 && zb[kk] - zb[k] > .12) { edge = true; break; }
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
  return { w: W, h: H, data: out, ax: -ox / SS, ay: -oy / SS };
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
for (const car of CARS) { const tris = loadGLB(car.file, car.body); for (const d of Object.keys(DIRS)) sprites.push({ car: car.id, d, ...render(tris, d) }); }
const SHEET_W = 1024; let x = 0, y = 0, rowH = 0;
for (const s of sprites) { if (x + s.w > SHEET_W) { x = 0; y += rowH + 2; rowH = 0; } s.x = x; s.y = y; x += s.w + 2; rowH = Math.max(rowH, s.h); }
const SH = y + rowH, sheet = new Uint8ClampedArray(SHEET_W * SH * 4);
for (const s of sprites) for (let r = 0; r < s.h; r++) sheet.set(s.data.subarray(r * s.w * 4, (r + 1) * s.w * 4), ((s.y + r) * SHEET_W + s.x) * 4);
fs.writeFileSync(path.join(ROOT, 'img', 'cars.png'), png(SHEET_W, SH, sheet));
const meta = {}; for (const s of sprites) (meta[s.car] = meta[s.car] || {})[s.d] = [s.x, s.y, s.w, s.h, +s.ax.toFixed(1), +s.ay.toFixed(1)];
fs.writeFileSync(path.join(ROOT, 'js', 'carsprites.js'),
  `// Genererad av tools/carsprites.js – bilmodeller av Quaternius (CC0). Ändra inte för hand.\n` +
  `const CAR_SPRITE_RES = ${RES};\nconst CAR_SPRITES = ${JSON.stringify(meta)};\n`);
console.log('sheet', SHEET_W, 'x', SH, sprites.length, 'sprites', sprites.map(s => s.w + 'x' + s.h).slice(0, 4).join(' '));
