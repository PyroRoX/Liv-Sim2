// Gör om en GLB-modell till en kompakt datafil som 3D-läget kan läsa utan server (js/modeller3d.js).
// Geometrin slås ihop per material. Positioner sparas som Int16, normaler som Int8 och index som Uint16.
// Lampor (material med emissive) får en sort så att spelet kan tända och släcka dem.
// Kör: node tools/modell3d.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const MODELS = [
  // fit = längd i meter (samma som tools/carsprites.js)
  { id: 'post', file: 'postbil.glb', fit: 4.9 },
];

function lampKind(m) {
  const e = m.emissiveFactor; if (!e || !(e[0] + e[1] + e[2] > 0)) return null;
  const n = (m.name || '').toLowerCase();
  if (/framl|head/.test(n)) return 'head';
  if (/broms|brake/.test(n)) return 'brake';
  if (/backlj|revers/.test(n)) return 'rev';
  if (/bakl|tail/.test(n)) return 'tail';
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
  // alla trianglar i modellens rum: grupper per material (blinkers delas i vänster och höger)
  const groups = new Map();
  const visit = (ni, W0) => {
    const nd = j.nodes[ni], W = mmul(W0, trs(nd));
    if (nd.mesh != null) for (const pr of j.meshes[nd.mesh].primitives) {
      const m = j.materials[pr.material] || {}, pbr = m.pbrMetallicRoughness || {}, lamp = lampKind(m);
      const tf = ([x, y, z]) => [W[0] * x + W[4] * y + W[8] * z + W[12], W[1] * x + W[5] * y + W[9] * z + W[13], W[2] * x + W[6] * y + W[10] * z + W[14]];
      const tn = ([x, y, z]) => { const v = [W[0] * x + W[4] * y + W[8] * z, W[1] * x + W[5] * y + W[9] * z, W[2] * x + W[6] * y + W[10] * z], l = Math.hypot(...v) || 1; return v.map(q => q / l); };
      const P = acc(pr.attributes.POSITION).map(tf), N = pr.attributes.NORMAL != null ? acc(pr.attributes.NORMAL).map(tn) : null;
      let kind = lamp;
      if (lamp === 'blink') { const cz = P.reduce((s, p) => s + p[2], 0) / P.length; kind = cz > 0 ? 'br' : 'bl'; } // modellens +Z är höger sida
      const key = pr.material + '|' + (kind || '');
      let G = groups.get(key);
      if (!G) { G = { c: lin2hex(pbr.baseColorFactor || [1, 1, 1]), e: m.emissiveFactor ? lin2hex(m.emissiveFactor) : null, lamp: kind, P: [], N: [], I: [] }; groups.set(key, G); }
      const base = G.P.length, I = pr.indices != null ? acc(pr.indices) : P.map((_, i) => i);
      P.forEach((p, i) => { G.P.push(p); G.N.push(N ? N[i] : [0, 1, 0]); });
      for (const i of I) G.I.push(base + i);
    }
    for (const c of nd.children || []) visit(c, W);
  };
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const ni of j.scenes[j.scene || 0].nodes) visit(ni, I4);
  // mittpunkt och skala: längsta axeln framåt, hjulen på marken
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const G of groups.values()) for (const p of G.P) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); }
  if (mx[2] - mn[2] > mx[0] - mn[0]) throw new Error('väntade modellen med fronten längs +X');
  const k = M.fit / (mx[0] - mn[0]), cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
  // spelets 3D: +z framåt, +x vänster, y upp (meter)
  const toG = ([x, y, z]) => [-(z - cz) * k, (y - mn[1]) * k, (x - cx) * k], toGN = ([x, y, z]) => [-z, y, x];
  const half = [(mx[2] - mn[2]) / 2 * k, (mx[1] - mn[1]) * k, (mx[0] - mn[0]) / 2 * k], Q = half.map(h => h / 32767 * 1.0001);
  const chunks = [], out = [];
  let off = 0;
  for (const G of groups.values()) {
    if (G.P.length > 65535) throw new Error('för många hörn i en grupp');
    const pos = new Int16Array(G.P.length * 3), nor = new Int8Array(G.N.length * 3 + (G.N.length * 3) % 2), idx = new Uint16Array(G.I);
    G.P.forEach((p, i) => { const g = toG(p); for (let a = 0; a < 3; a++) pos[i * 3 + a] = Math.round(g[a] / Q[a]); });
    G.N.forEach((n, i) => { const g = toGN(n); for (let a = 0; a < 3; a++) nor[i * 3 + a] = Math.round(g[a] * 127); });
    const parts = [pos, nor, idx].map(t => Buffer.from(t.buffer, t.byteOffset, t.byteLength));
    out.push({ c: G.c, e: G.e, lamp: G.lamp, n: G.P.length, i: G.I.length, o: off });
    for (const p of parts) { chunks.push(p); off += p.length; }
    if (off % 2) { chunks.push(Buffer.alloc(1)); off++; }
  }
  const data = Buffer.concat(chunks);
  console.log(M.id, 'grupper', out.length, 'hörn', out.reduce((s, g) => s + g.n, 0), 'trianglar', out.reduce((s, g) => s + g.i, 0) / 3, 'byte', data.length, 'mått (m)', half.map(h => h.toFixed(2)).join(' '));
  return { q: Q.map(v => +v.toExponential(6)), g: out, b64: data.toString('base64') };
}

const res = {};
for (const M of MODELS) res[M.id] = convert(M);
let js = '// Genererad av tools/modell3d.js – egna 3D-modeller (postbilen). Ändra inte för hand.\n' +
  '// Per modell: q = skala för Int16-positionerna (meter), g = grupper per material: c = färg, e = lysfärg, lamp = lampans sort,\n' +
  '// n = antal hörn, i = antal index, o = var gruppen börjar i b64 (positioner Int16, normaler Int8, index Uint16).\n' +
  'const MODELS3D = {\n';
for (const id in res) js += `  ${id}: { q: ${JSON.stringify(res[id].q)}, g: ${JSON.stringify(res[id].g)},\n    b64: '${res[id].b64}' },\n`;
js += '};\n';
fs.writeFileSync(path.join(ROOT, 'js', 'modeller3d.js'), js);
console.log('js/modeller3d.js', (js.length / 1024).toFixed(0), 'kB');
