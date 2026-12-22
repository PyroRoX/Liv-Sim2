// Bygger tools/models/buss.glb från bussmodellen i tools/buss3d-modell.js (egen modell).
// Karossen, takkåpan, däcken och backspeglarna blir riktig geometri. Dekalerna (fönster, dörrar, skyltar, text, fälgar)
// ritas till en textur per sida med Playwright (canvas) och läggs som plana skal strax utanför lacken.
// Lamporna blir egna delar med lysande material (namnen ger lampans sort i carsprites.js och modell3d.js).
// Kör: node tools/buss.js   (sedan node tools/carsprites.js och node tools/modell3d.js)
const fs = require('fs'), path = require('path');
const B = require('./buss3d-modell.js');
const { L, HW, YB, YT, E, AXLAR } = B;
const K = 128;                     // texturens upplösning (px per meter)
const RED = '#D7191F';

// ---- geometri ---------------------------------------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const parts = []; // { mat, P: [], N: [], U: [] | null, I: [] }
const mats = {};  // namn → material
function part(mat) { const p = { mat, P: [], N: [], U: null, I: [] }; parts.push(p); return p; }
// konvex polygon (fan) med platt normal; vänds så att den pekar som n
function poly(p, ps, n, uv) {
  const c = cross(sub(ps[1], ps[0]), sub(ps[2], ps[0]));
  if (n && dot(c, n) < 0) { ps = ps.slice().reverse(); if (uv) uv = uv.slice().reverse(); }
  const fn = nrm(n || c), b = p.P.length;
  ps.forEach((q, i) => { p.P.push(q); p.N.push(fn); if (uv) (p.U = p.U || []).push(uv[i]); });
  for (let i = 1; i < ps.length - 1; i++) p.I.push(b, b + i, b + i + 1);
}
const hex2lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); };
function mat(name, hex, o = {}) { if (!mats[name]) mats[name] = { name, col: hex, ...o }; return name; }

// kaross och takkåpa
const kaross = part(mat('lack_rod', RED)), botten = part(mat('botten', '#3A0608'));
for (const f of B.KROPP) poly(f.color === '#3A0608' ? botten : kaross, f.ps, f.n);
const tak = part('lack_rod');
for (const f of B.TAKKÅPA) poly(tak, f.ps, f.n);
// däck: slitbana och insida (utsidan med fälgen ritas i sidans textur), plus ett mörkt lock bakom fälgen
for (const x of AXLAR) for (const s of [1, -1]) {
  const d = part(mat('dack', '#1B1E21'));
  for (const f of B.däck(x, s, 0.32)) poly(d, f.ps, f.n);
  const ring = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; ring.push([x + .5 * Math.cos(a), .5 + .5 * Math.sin(a), s * HW]); }
  poly(d, ring, [0, 0, s]);
}
// backspeglar: arm (tunna lådor längs linjen) och spegelhus
function box(p, c, sz) { for (const f of B.box(c, sz, '')) poly(p, f.ps, f.n); }
for (const s of [1, -1]) {
  const sp = part(mat('spegel', '#14191E'));
  const arm = [[L - 0.1, 2.98, s * 1.1], [L + 0.18, 3.12, s * 1.22], [L + 0.42, 3.05, s * 1.36], [L + 0.46, 2.88, s * 1.4]];
  for (let i = 0; i < arm.length - 1; i++) {
    const a = arm[i], b = arm[i + 1], d = sub(b, a), l = Math.hypot(...d), t = nrm(d);
    // låda längs segmentet: bygg i lokala axlar
    const u = nrm(cross(t, Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = cross(t, u), r = .025;
    const P = (i0, j, k) => [0, 1, 2].map(e => a[e] + t[e] * l * i0 + u[e] * r * j + v[e] * r * k);
    const q = [[P(0, -1, -1), P(1, -1, -1), P(1, 1, -1), P(0, 1, -1)], [P(0, -1, 1), P(1, -1, 1), P(1, 1, 1), P(0, 1, 1)],
      [P(0, -1, -1), P(1, -1, -1), P(1, -1, 1), P(0, -1, 1)], [P(0, 1, -1), P(1, 1, -1), P(1, 1, 1), P(0, 1, 1)]];
    const m = [0, 1, 2].map(e => (a[e] + b[e]) / 2);
    for (const ps of q) { const c = ps.reduce((s2, z) => [s2[0] + z[0] / 4, s2[1] + z[1] / 4, s2[2] + z[2] / 4], [0, 0, 0]); poly(sp, ps, sub(c, m)); }
  }
  box(sp, [L + 0.46, 2.6, s * 1.42], [0.09, 0.46, 0.24]);
}

// ---- dekaler per sida (textur) -----------------------------------------------------------------------------
// ytans rektangel i lokala (a,b): sidorna slutar där taket börjar runda av sig; under karossen syns bara hjulen
const capF = B.profil(L, HW - 0.08, YB, YT - 0.06, 0.4, 0.04).map(([, y, z]) => [-z, y]);
const capB = B.profil(0, HW - 0.06, YB, YT - 0.05, 0.42, 0.04).map(([, y, z]) => [z, y]);
const sideBase = [[0.14, YB], [L - 0.16, YB], [L - 0.16, YT - 0.36], [0.14, YT - 0.36]];
const YTOR = {
  'side+': { r: [0.14, L - 0.16, 0, YT - 0.36], base: sideBase, map: (a, b) => [a, b, HW + E], n: [0, 0, 1], hjul: true },
  'side-': { r: [0.14, L - 0.16, 0, YT - 0.36], base: sideBase, map: (a, b) => [a, b, -HW - E], n: [0, 0, -1], hjul: true, spegelText: true },
  front: { r: [-1.2, 1.2, YB, YT - 0.06], base: capF, map: (a, b) => [L + E, b, -a], n: [1, 0, 0] },
  back: { r: [-1.22, 1.22, YB, YT - 0.05], base: capB, map: (a, b) => [-E, b, a], n: [-1, 0, 0] },
};
const GRUPPER = ['kaross-dekor', 'fönster', 'dörrar', 'ljus', 'text'];
// destinationsskyltens och linjenumrets text (orange i gruppen ljus) blir hål i dekalen, med en lampa bakom
for (const d of B.DEKALER) if (d.text && d.grupp === 'ljus' && /^#ff9a1f$/i.test(d.fill)) d.lys = true;
const jobb = Object.entries(YTOR).map(([namn, Y]) => ({
  namn, r: Y.r, base: Y.base, hjul: Y.hjul ? AXLAR : null, spegelText: !!Y.spegelText, K, RED,
  dek: GRUPPER.flatMap(g => B.DEKALER.filter(d => d.yta === namn && d.grupp === g)),
}));

// ritas i en webbläsare (canvas), en PNG per sida
function rita(J) {
  const [a0, a1, b0, b1] = J.r, K = J.K, cv = document.createElement('canvas');
  cv.width = Math.round((a1 - a0) * K); cv.height = Math.round((b1 - b0) * K);
  const c = cv.getContext('2d'), X = a => (a - a0) * K, Y = b => (b1 - b) * K;
  const path = ps => { c.beginPath(); ps.forEach(([a, b], i) => i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b))); c.closePath(); };
  path(J.base); c.fillStyle = J.RED; c.fill();
  c.save(); path(J.base); c.clip();
  const circ = (a, b, r, n) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [a + r * Math.cos(t), b + r * Math.sin(t)]; });
  let clipped = true;
  for (const d of J.dek) {
    if (clipped && d.grupp !== 'kaross-dekor') { c.restore(); clipped = false; } // karossdekoren hålls innanför lacken
    c.globalAlpha = d.op || 1;
    if (d.text) {
      c.save(); c.translate(X(d.a), Y(d.b)); if (J.spegelText) c.scale(-1, 1);
      c.font = `bold ${d.size * K}px ${d.mono ? "'DejaVu Sans Mono'" : "'DejaVu Sans'"}`;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = d.fill; if (d.lys) c.globalCompositeOperation = 'destination-out'; // skylttext: hål, lampan bakom lyser igenom
      c.fillText(d.text, 0, 0); c.restore();
    } else { path(d.poly); c.fillStyle = d.fill; c.fill(); }
  }
  if (clipped) c.restore();
  c.globalAlpha = 1;
  // hål där lamporna sitter, så att lampdelarna (strax utanför) syns och kan tändas
  c.globalCompositeOperation = 'destination-out';
  for (const ps of J.hål) { path(ps); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  for (const x of J.hjul || []) { // fälgarna (som i buss-3d.html)
    const fill = (ps, f, st, w) => { path(ps); if (f) { c.fillStyle = f; c.fill(); } if (st) { c.strokeStyle = st; c.lineWidth = w * K / 30; c.stroke(); } };
    fill(circ(x, .5, .5, 40), '#1B1E21');
    fill(circ(x, .5, .46, 40), null, '#2C3136', .8);
    fill(circ(x, .5, .3, 32), '#C3CAD1', '#5E666E', .5);
    fill(circ(x, .5, .25, 32), '#A9B1B9');
    for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; fill(circ(x + .17 * Math.cos(t), .5 + .17 * Math.sin(t), .028, 10), '#5E666E'); }
    fill(circ(x, .5, .09, 16), '#8E979F', '#5E666E', .4);
  }
  return cv.toDataURL('image/png');
}

// ---- lampor (egna delar, lyser i spelet) -------------------------------------------------------------------
const rekt = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
const LAMPOR = [];
const lampa = (yta, namn, hex, em, ps) => LAMPOR.push({ yta, mat: mat(namn, hex, { em }), ps });
for (const s of [1, -1]) { // fram: s = 1 är vänster sida (a = -z)
  const vh = s > 0 ? 'v' : 'h';
  lampa('front', 'Lampa_Halvljus', '#E8EEF2', [1, .95, .8], rekt(s > 0 ? 0.6 : -1.06, s > 0 ? 1.06 : -0.6, 0.73, 0.8));
  const led = []; for (let k = 0; k < 3; k++) led.push(B.cirkel(s * (0.7 + k * 0.13), 0.65, 0.035, 10));
  for (const ps of led) lampa('front', 'Lampa_Varselljus', '#F6F7F2', [1, 1, 1], ps);
  lampa('front', 'Lampa_Blinkers_' + vh, '#D9820F', [1, .55, 0], rekt(s > 0 ? 1.08 : -1.16, s > 0 ? 1.16 : -1.08, 0.72, 0.81));
}
for (const s of [1, -1]) { // bak: a = z, så s = 1 är höger sida
  const a0 = s > 0 ? 0.98 : -1.12, a1 = s > 0 ? 1.12 : -0.98;
  lampa('back', 'Lampa_Blinkers_' + (s > 0 ? 'h' : 'v'), '#D9820F', [1, .55, 0], rekt(a0, a1, 0.6, 0.8));
  lampa('back', 'Lampa_Bromsljus', '#B3060C', [1, 0, 0], rekt(a0, a1, 0.84, 1.24));
  lampa('back', 'Lampa_Bakljus', '#B3060C', [1, .05, .02], rekt(a0, a1, 1.28, 1.9));
}

// destinationsskylten och linjenumret: lampor bakom dekalen (bak: true), syns genom texten. Delade i bitar så att
// 2D-spritens lamppunkter blir en rad i stället för en stor prick.
const seg = (a0, a1, b0, b1, n) => Array.from({ length: n }, (_, i) => rekt(a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n, b0, b1));
const skylt = (yta, ps) => LAMPOR.push({ yta, mat: mat('Lampa_Skylt', '#FF9A1F', { em: [1, .42, .05] }), ps, bak: true });
for (const ps of seg(-0.95, 0.95, 2.72, 2.98, 5)) skylt('front', ps);
for (const ps of seg(-0.85, -0.35, 2.55, 2.78, 2)) skylt('back', ps);
// dörrarna på högersidan: mörk öppning när bussen står vid en hållplats (lampsorten door), annars samma färg som dörrbladen
for (const [x0, x1] of [[3.15, 4.3], [L - 1.38, L - 0.24]]) for (const col of seg(x0 + .05, x1 - .05, 0, 1, 4)) for (const ps of seg(YB + 0.1, 2.78, col[0][0], col[1][0], 9)) LAMPOR.push({ yta: 'side+', mat: mat('Lampa_Dorr', '#1D2830', { em: [.004, .005, .006] }), ps: ps.map(([b, a]) => [a, b]) }); // ett rutnät av små bitar, så att 2D-spritens lamppunkter fyller dörren

(async () => {
  const { chromium } = require('playwright');
  const br = await chromium.launch(), pg = await br.newPage();
  const png = [];
  for (const J of jobb) J.hål = LAMPOR.filter(l => l.yta === J.namn && !l.bak).map(l => l.ps);
  for (const J of jobb) png.push(Buffer.from((await pg.evaluate(rita, J)).split(',')[1], 'base64'));
  await br.close();
  // dekalskal: en plan rektangel per sida med texturen
  jobb.forEach((J, i) => {
    const Y = YTOR[J.namn], [a0, a1, b0, b1] = J.r, p = part(mat('dekal_' + J.namn.replace('+', 'h').replace('-', 'v'), '#FFFFFF', { tex: i }));
    const q = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
    poly(p, q.map(([a, b]) => Y.map(a, b)), Y.n, q.map(([a, b]) => [(a - a0) / (a1 - a0), (b1 - b) / (b1 - b0)]));
  });
  // lamporna en bit utanför dekalerna; varje lampa är en egen del
  for (const l of LAMPOR) {
    const Y = YTOR[l.yta], o = Y.n.map(v => v * (l.bak ? -E : E)); // bak: strax innanför dekalen
    poly(part(l.mat), l.ps.map(([a, b]) => { const q = Y.map(a, b); return [q[0] + o[0], q[1] + o[1], q[2] + o[2]]; }), Y.n);
  }
  writeGLB(path.join(__dirname, 'models', 'buss.glb'), png);
})();

// ---- GLB-skrivare -----------------------------------------------------------------------------------------
function writeGLB(file, png) {
  const chunks = [], views = [], accs = [];
  let off = 0;
  const addView = (buf, target) => { const pad = (4 - buf.length % 4) % 4; views.push({ buffer: 0, byteOffset: off, byteLength: buf.length, ...(target ? { target } : {}) }); chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; return views.length - 1; };
  const addAcc = (arr, type, ct, target, mm) => {
    const bv = addView(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), target);
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[type], a = { bufferView: bv, componentType: ct, count: arr.length / n, type };
    if (mm) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < arr.length; i += 3) for (let e = 0; e < 3; e++) { mn[e] = Math.min(mn[e], arr[i + e]); mx[e] = Math.max(mx[e], arr[i + e]); } a.min = mn; a.max = mx; }
    accs.push(a); return accs.length - 1;
  };
  const images = png.map(b => ({ bufferView: addView(b), mimeType: 'image/png' }));
  const names = Object.keys(mats), materials = names.map(n => {
    const m = mats[n], o = { name: n, pbrMetallicRoughness: { baseColorFactor: [...hex2lin(m.col), 1], metallicFactor: 0, roughnessFactor: .8 } };
    if (m.em) o.emissiveFactor = m.em;
    if (m.tex != null) { o.pbrMetallicRoughness.baseColorTexture = { index: m.tex }; o.alphaMode = 'MASK'; o.alphaCutoff = .5; }
    return o;
  });
  const meshes = [], nodes = [];
  for (const p of parts) {
    const attributes = { POSITION: addAcc(new Float32Array(p.P.flat()), 'VEC3', 5126, 34962, true), NORMAL: addAcc(new Float32Array(p.N.flat()), 'VEC3', 5126, 34962) };
    if (p.U) attributes.TEXCOORD_0 = addAcc(new Float32Array(p.U.flat()), 'VEC2', 5126, 34962);
    const indices = addAcc(new Uint16Array(p.I), 'SCALAR', 5123, 34963);
    meshes.push({ name: p.mat, primitives: [{ attributes, indices, material: names.indexOf(p.mat) }] });
    nodes.push({ mesh: meshes.length - 1, name: p.mat });
  }
  const bin = Buffer.concat(chunks);
  const json = {
    asset: { version: '2.0', generator: 'Liv_Sim tools/buss.js' }, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, materials,
    textures: png.map((_, i) => ({ source: i, sampler: 0 })), samplers: [{ magFilter: 9729, minFilter: 9987 }], images,
    accessors: accs, bufferViews: views, buffers: [{ byteLength: bin.length }],
  };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const h1 = Buffer.alloc(8); h1.writeUInt32LE(js.length, 0); h1.writeUInt32LE(0x4E4F534A, 4);
  const h2 = Buffer.alloc(8); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004E4942, 4);
  fs.writeFileSync(file, Buffer.concat([head, h1, js, h2, bin]));
  console.log('skrev', path.relative(path.join(__dirname, '..'), file), (fs.statSync(file).size / 1024).toFixed(0) + ' kB', parts.length, 'delar', png.map(b => b.length));
}
