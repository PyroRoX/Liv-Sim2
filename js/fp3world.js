'use strict';
// ============================================================================================
// Kvarteret runt huset i 3D för förstapersonsvyn: gator, träd, lyktstolpar och bilar.
// 2D-stadens ritkod "spelas in": medan dess ritfunktioner körs ersätts carDraw, truckDraw,
// vehDraw, tree och lamp tillfälligt med inspelare som sparar position, färg och riktning.
// Sedan byggs riktiga 3D-modeller på samma platser. Allt följer 2D-spelet automatiskt.
// ============================================================================================
const F3W = { key: '', stub: null, static: null, statSet: null, groundMesh: null, trees: [], lamps: null, lampHeads: null, pool: new Map(), tpl: new Map(), houses: new Map() };

function f3WStub() { if (!F3W.stub) { const cv = document.createElement('canvas'); cv.width = cv.height = 2; F3W.stub = cv.getContext('2d'); } return F3W.stub; }
// kör ritfunktioner men spela in anropen av de namngivna globala funktionerna
const F3W_RET = { roof: (x, y, w, d, z, type) => type === 'flat' ? 0 : type === 'steep' ? Math.min(70, d * 11) : Math.min(48, d * 7.5) };
function f3WRecord(prims, names, near) {
  const rec = [], saved = {}, c = f3WStub();
  for (const n of names) if (typeof window[n] === 'function') { saved[n] = window[n]; window[n] = function () { const a = Array.prototype.slice.call(arguments, 1); rec.push([n, ...a]); return F3W_RET[n] ? F3W_RET[n](...a) : undefined; }; }
  try {
    for (const p of prims) {
      if (near && (p.x1 < near[0] || p.x0 > near[2] || p.y1 < near[1] || p.y0 > near[3])) continue;
      try { c.save(); p.draw(c); c.restore(); } catch (e) { try { c.restore(); } catch (e2) { } }
    }
  } finally { for (const n in saved) window[n] = saved[n]; }
  return rec;
}

// konturer även för instansierade modeller
function f3WOlMat() {
  if (F3W.olMat) return F3W.olMat;
  F3W.olMat = new THREE.ShaderMaterial({
    uniforms: { th: { value: .016 }, col: { value: new THREE.Color(OUT).convertSRGBToLinear() } },
    vertexShader: 'uniform float th; void main(){ vec4 p = vec4(position, 1.0); vec3 n = normal;\n#ifdef USE_INSTANCING\n p = instanceMatrix * p; n = mat3(instanceMatrix) * n;\n#endif\n vec4 mv = modelViewMatrix * p; vec3 vn = normalize(mat3(modelViewMatrix) * n); mv.xyz += vn * th; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }',
    side: THREE.BackSide
  });
  return F3W.olMat;
}

// ---- marken: hela gatunätet som en textur ------------------------------------------------------
function f3WGround() {
  const PX = 8, nx = GX1 - GX0, ny = GY1 - GY0, cv = document.createElement('canvas'); cv.width = nx * PX; cv.height = ny * PX; const c = cv.getContext('2d');
  for (let y = GY0; y < GY1; y++) for (let x = GX0; x < GX1; x++) { const col = cellCol(x, y) || grassColor(x, y); c.fillStyle = col; c.fillRect((x - GX0) * PX, (y - GY0) * PX, PX + .5, PX + .5); }
  // mittlinjer och kantsten
  c.strokeStyle = '#f4f1ea'; c.lineWidth = 1.4; c.setLineDash([PX * 1.2, PX * 1.4]);
  for (const r of RX) { const X = (r + 2 - GX0) * PX; c.beginPath(); c.moveTo(X, 0); c.lineTo(X, ny * PX); c.stroke(); }
  for (const r of RY) { const Y = (r + 2 - GY0) * PX; c.beginPath(); c.moveTo(0, Y); c.lineTo(nx * PX, Y); c.stroke(); }
  c.setLineDash([]); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1.5;
  for (const r of RX) for (const X of [r, r + 4]) { c.beginPath(); c.moveTo((X - GX0) * PX, 0); c.lineTo((X - GX0) * PX, ny * PX); c.stroke(); }
  for (const r of RY) for (const Y of [r, r + 4]) { c.beginPath(); c.moveTo(0, (Y - GY0) * PX); c.lineTo(nx * PX, (Y - GY0) * PX); c.stroke(); }
  // övergångsställen vid korsningarna
  c.fillStyle = 'rgba(244,241,234,.85)';
  for (const rx of RX) for (const ry of RY) for (const [ox, oy, vert] of [[rx, ry - .9, 0], [rx, ry + 4.1, 0], [rx - .9, ry, 1], [rx + 4.1, ry, 1]]) for (let i = 0; i < 6; i++) {
    if (vert) c.fillRect((ox - GX0) * PX, (oy + .15 + i * .65 - GY0) * PX, .8 * PX, .35 * PX); else c.fillRect((ox + .15 + i * .65 - GX0) * PX, (oy - GY0) * PX, .35 * PX, .8 * PX);
  }
  const tex = f3Tex(cv); tex.anisotropy = 8;
  const m = new THREE.MeshLambertMaterial({ map: tex }); m.userData.own = 1;
  const g = new THREE.PlaneGeometry(nx, ny); g.rotateX(-Math.PI / 2); g.userData.own = 1;
  const mesh = new THREE.Mesh(g, m); mesh.position.set(GX0 + nx / 2, -.006, GY0 + ny / 2);
  return mesh;
}

// ---- träd och lyktstolpar (instansierade: hundratals för priset av några få) ---------------------
function f3WTrees(list) {
  for (const m of F3W.trees) { F3.scene.remove(m); }
  F3W.trees = [];
  const se = seasonOf()[0], ol = f3WOlMat(), D = new THREE.Object3D(), C = new THREE.Color();
  const leafy = list.filter(t => t.k !== 1), pine = list.filter(t => t.k === 1);
  const inst = (geo, n, colFn, setFn, outline = true) => {
    if (!n) return;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff }); mat.userData.own = 1;
    const m = new THREE.InstancedMesh(geo, mat, n); const o = outline ? new THREE.InstancedMesh(geo, ol, n) : null;
    for (let i = 0; i < n; i++) { setFn(i, D); D.updateMatrix(); m.setMatrixAt(i, D.matrix); if (o) o.setMatrixAt(i, D.matrix); m.setColorAt(i, C.setStyle(colFn(i)).convertSRGBToLinear()); }
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    F3.scene.add(m); F3W.trees.push(m); if (o) { F3.scene.add(o); F3W.trees.push(o); }
  };
  const trunkG = f3SGeo('wtrunk', () => { const g = new THREE.CylinderGeometry(.06, .09, 1, 8); g.translate(0, .5, 0); return g; });
  const ballG = f3SGeo('wball', () => new THREE.IcosahedronGeometry(1, 2));
  const coneG = f3SGeo('wcone', () => { const g = new THREE.ConeGeometry(1, 1, 10); g.translate(0, .5, 0); return g; });
  const leafCol = t => se === 'host' ? ['#d98b3a', '#e2b33a', '#c9562f'][Math.floor(hash(t.x * 3, t.y * 5) * 3)] : se === 'vinter' ? '#e9f1f4' : shade('#5fbf6f', (hash(t.x, t.y) - .5) * .2);
  // lövträd: stam och tre-fyra bollar i en klunga
  inst(trunkG, leafy.length, () => '#8a5a3b', (i, D) => { const t = leafy[i]; D.position.set(t.x, 0, t.y); D.scale.set(t.s, 30 * t.s / TZ, t.s); D.rotation.set(0, 0, 0); });
  const puffs = [[0, 34, 0, .42], [-.24, 29, .1, .3], [.24, 29, -.08, .3], [.05, 44, -.05, .28]];
  puffs.forEach(([dx, z, dz, r], k) => inst(ballG, leafy.length, i => shade(leafCol(leafy[i]), k === 3 ? .1 : k === 1 ? -.06 : 0), (i, D) => { const t = leafy[i], a = hash(t.x, t.y) * 6.3, ca = Math.cos(a), sa = Math.sin(a); D.position.set(t.x + (dx * ca - dz * sa) * t.s, z * t.s / TZ, t.y + (dx * sa + dz * ca) * t.s); D.scale.setScalar(r * t.s); D.rotation.set(a, a, 0); }));
  // granar: stam och tre koner
  inst(trunkG, pine.length, () => '#8a5a3b', (i, D) => { const t = pine[i]; D.position.set(t.x, 0, t.y); D.scale.set(t.s * .8, 12 * t.s / TZ, t.s * .8); D.rotation.set(0, 0, 0); });
  for (let k = 0; k < 3; k++) inst(coneG, pine.length, () => se === 'vinter' && k === 2 ? '#e9f1f4' : shade('#2f8f63', k * .05), (i, D) => { const t = pine[i], r = (17 - k * 4.5) / 32 * t.s; D.position.set(t.x, (10 + k * 13) * t.s / TZ, t.y); D.scale.set(r, 26 * t.s / TZ, r); D.rotation.set(0, 0, 0); });
}
function f3WLamps(list) {
  for (const m of [F3W.lamps, F3W.lampHeads, F3W.lampOl]) if (m) F3.scene.remove(m);
  F3W.lamps = F3W.lampHeads = F3W.lampOl = null; if (!list.length) return;
  const D = new THREE.Object3D(), n = list.length;
  const poleG = f3SGeo('wpole', () => { const g = new THREE.CylinderGeometry(.035, .05, 1, 8); g.translate(0, .5, 0); return g; });
  const pm = new THREE.MeshLambertMaterial({ color: new THREE.Color('#3b3b48').convertSRGBToLinear() }); pm.userData.own = 1;
  const hm = new THREE.MeshBasicMaterial({ color: 0xf4f1ea }); hm.userData.own = 1; F3W.lampMat = hm;
  const poles = new THREE.InstancedMesh(poleG, pm, n), ol = new THREE.InstancedMesh(poleG, f3WOlMat(), n), heads = new THREE.InstancedMesh(f3SGeo('wlh', () => new THREE.SphereGeometry(1, 12, 8)), hm, n);
  list.forEach((l, i) => {
    D.position.set(l.x, 0, l.y); D.scale.set(1, 56 / TZ, 1); D.updateMatrix(); poles.setMatrixAt(i, D.matrix); ol.setMatrixAt(i, D.matrix);
    D.position.set(l.x, 58 / TZ, l.y); D.scale.setScalar(.12); D.updateMatrix(); heads.setMatrixAt(i, D.matrix);
  });
  for (const m of [poles, ol, heads]) F3.scene.add(m);
  F3W.lamps = poles; F3W.lampOl = ol; F3W.lampHeads = heads;
}

// ---- hus och andra lådor från 2D-stan (en enda sammanslagen geometri med färg per hörn) ------------
function f3WBoxes(list, roofs = []) {
  if (F3W.boxes) { F3.scene.remove(F3W.boxes); f3Dispose(F3W.boxes); F3W.boxes = null; }
  const pos = [], col = [], C = new THREE.Color(), base = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), bp = base.attributes.position, bn = base.attributes.normal;
  let n = 0;
  for (const r of list) {
    let [, x0, y0, z0, x1, y1, z1, c0, opt] = r; if (!(x1 > x0 && y1 > y0 && z1 > z0) || typeof c0 !== 'string') continue;
    if (x0 > -1.2 && x1 < W + 1.2 && y0 > -1.2 && y1 < H + .5) continue;       // inget inne på den egna tomten
    if ((x1 - x0) * (y1 - y0) < .02 && z1 - z0 < 30) continue;
    const top = opt && opt.top, alpha = opt && opt.alpha;
    if (alpha && alpha < .5) continue;
    for (let i = 0; i < bp.count; i++) {
      const nx = bn.getX(i), ny = bn.getY(i), nz = bn.getZ(i), up = ny > .5;
      pos.push(x0 + (bp.getX(i) + .5) * (x1 - x0), (z0 + (bp.getY(i) + .5) * (z1 - z0)) / TZ, y0 + (bp.getZ(i) + .5) * (y1 - y0));
      C.setStyle(f3Col(up && top ? top : c0).c);
      C.convertSRGBToLinear(); const k = up ? 1 : ny < -.5 ? .6 : nx !== 0 ? .82 : .92; col.push(C.r * k, C.g * k, C.b * k);
    }
    n++;
  }
  // tak: sadeltak, valmat tak, brant tak och platt tak
  const tri = (a, b, cc, colr) => { C.setStyle(colr).convertSRGBToLinear(); for (const p of [a, b, cc]) { pos.push(p[0], p[2] / TZ, p[1]); col.push(C.r, C.g, C.b); } };
  const quad = (a, b, cc, d, colr) => { tri(a, b, cc, colr); tri(a, cc, d, colr); };
  for (const [, x, y, w, d, z, type, rc] of roofs) {
    if (!(w > 0 && d > 0) || typeof rc !== 'string') continue;
    const o = .25, rise = F3W_RET.roof(x, y, w, d, z, type), mid = y + d / 2, s1 = shade(rc, -.02), s2 = shade(rc, -.25), s3 = shade(rc, -.12);
    if (type === 'flat') { const x0 = x - .1, x1 = x + w + .1, y0 = y - .1, y1 = y + d + .1, z1 = z + 6; quad([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], shade(rc, -.1)); for (const [a, b] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z1], [a[0], a[1], z1], s2); n++; continue; }
    const xa = x - o, xb = x + w + o, ya = y - o, yb = y + d + o, zr = z + rise;
    if (type === 'hip') {
      const r0 = x + d / 2, r1 = x + w - d / 2;
      quad([xa, yb, z], [xb, yb, z], [r1, mid, zr], [r0, mid, zr], s1); quad([xb, ya, z], [xa, ya, z], [r0, mid, zr], [r1, mid, zr], s3);
      tri([xb, yb, z], [xb, ya, z], [r1, mid, zr], s2); tri([xa, ya, z], [xa, yb, z], [r0, mid, zr], s2);
    } else {
      quad([xa, yb, z], [xb, yb, z], [xb, mid, zr], [xa, mid, zr], s1); quad([xb, ya, z], [xa, ya, z], [xa, mid, zr], [xb, mid, zr], s3);
      tri([xb, yb, z], [xb, ya, z], [xb, mid, zr], s2); tri([xa, ya, z], [xa, yb, z], [xa, mid, zr], s2);
    }
    n++;
  }
  if (!n) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.userData.own = 1;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.userData.own = 1;
  F3W.boxes = new THREE.Mesh(g, m); F3.scene.add(F3W.boxes);
}

// ---- grannarnas hus: riktiga väggar med fönster, rum och möbler ---------------------------------------
// enkel byggare för lådor med färg per sida (allt i ett hus blir en enda geometri)
function f3WSolid() {
  const pos = [], nor = [], col = [], C = new THREE.Color();
  const face = (p, n, c) => { C.setStyle(c).convertSRGBToLinear(); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0], p[i][2] / TZ, p[i][1]); nor.push(n[0], n[2], n[1]); col.push(C.r, C.g, C.b); } };
  return {
    face,
    // colFn(nx, ny, nz) -> färg; nz = uppåt
    box(x0, y0, z0, x1, y1, z1, colFn) {
      if (!(x1 > x0 && y1 > y0 && z1 > z0)) return;
      const cf = typeof colFn === 'function' ? colFn : () => colFn;
      face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], cf(0, 1, 0));
      face([[x1, y0, z0], [x0, y0, z0], [x0, y0, z1], [x1, y0, z1]], [0, -1, 0], cf(0, -1, 0));
      face([[x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x1, y1, z1]], [1, 0, 0], cf(1, 0, 0));
      face([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0], cf(-1, 0, 0));
      face([[x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]], [0, 0, 1], cf(0, 0, 1));
      face([[x0, y1, z0], [x0, y0, z0], [x1, y0, z0], [x1, y1, z0]], [0, 0, -1], cf(0, 0, -1));
    },
    mesh(mat) {
      if (!pos.length) return null;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.userData.own = 1;
      return new THREE.Mesh(g, mat);
    }
  };
}
// slå ihop alla delar i en möbelgrupp per material (hundratals delar blir ett fåtal)
function f3WMerge(src, out) {
  src.updateMatrixWorld(true);
  const buckets = new Map(), lines = [], nm = new THREE.Matrix3(), v = new THREE.Vector3();
  const sprites = [];
  src.traverse(n => {
    if (n.isSprite) { sprites.push(n); return; }
    if (n.isLineSegments) { const p = n.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld); lines.push(v.x, v.y, v.z); } return; }
    if (!n.isMesh) return;
    const g0 = n.geometry, g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    nm.getNormalMatrix(n.matrixWorld);
    const mats = Array.isArray(n.material) ? n.material : [n.material];
    const groups = g.groups.length ? g.groups : [{ start: 0, count: P.count, materialIndex: 0 }];
    for (const gr of groups) {
      const m = mats[gr.materialIndex] || mats[0]; let b = buckets.get(m); if (!b) { b = { p: [], n: [], u: [] }; buckets.set(m, b); }
      for (let i = gr.start; i < Math.min(P.count, gr.start + gr.count); i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(n.matrixWorld); b.p.push(v.x, v.y, v.z);
        if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); b.n.push(v.x, v.y, v.z); } else b.n.push(0, 1, 0);
        if (U) b.u.push(U.getX(i), U.getY(i)); else b.u.push(0, 0);
      }
    }
    if (g !== g0) g.dispose();
    if (g0.userData.own) g0.dispose();
  });
  for (const [m, b] of buckets) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.userData.own = 1;
    out.add(new THREE.Mesh(g, m));
  }
  if (lines.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.userData.own = 1; out.add(new THREE.LineSegments(g, F3.lineMat)); }
  for (const sp of sprites) { sp.getWorldPosition(v); sp.parent.remove(sp); sp.position.copy(v); out.add(sp); }
}
// en vägg längs x (axis 'x', vid y = c) eller längs y (axis 'y', vid x = c) med hål för fönster och dörrar
function f3WWall(S, axis, c, t, a0, a1, z0, z1, holes, out, colOut, colIn, trim) {
  const piece = (b0, b1, zz0, zz1) => {
    if (b1 - b0 < .005 || zz1 - zz0 < .5) return;
    const cf = (nx, ny, nz) => { const n = axis === 'x' ? ny : nx; return n !== 0 ? (n === out ? colOut : colIn) : trim; };
    if (axis === 'x') S.box(b0, c - t / 2, zz0, b1, c + t / 2, zz1, cf); else S.box(c - t / 2, b0, zz0, c + t / 2, b1, zz1, cf);
  };
  const cols = new Map(); for (const h of holes) { const k = h[0].toFixed(3) + '|' + h[1].toFixed(3); if (!cols.has(k)) cols.set(k, { b0: h[0], b1: h[1], z: [] }); cols.get(k).z.push([h[2], h[3]]); }
  const list = [...cols.values()].sort((p, q) => p.b0 - q.b0);
  let p = a0;
  for (const col of list) {
    piece(p, col.b0, z0, z1);
    let zc = z0; for (const [h0, h1] of col.z.sort((a, b) => a[0] - b[0])) { piece(col.b0, col.b1, zc, h0); zc = h1; }
    piece(col.b0, col.b1, zc, z1); p = col.b1;
  }
  piece(p, a1, z0, z1);
}
const F3W_TIER = { sofa: ['soffa', 'soffa2', 'soffa3'], tv: ['tv', 'tv2', 'tv3'], bed2: ['sang2', 'sang2b', 'sang2c'], bed1: ['sang1', 'sang1b'], fridge: ['kyl', 'kyl2'], stove: ['spis', 'spis2', 'spis3'], counter: ['bank', 'bank2'], chair: ['stol', 'stol', 'stol2'], arm: ['fatolj', 'fatolj2'], shelf: ['bokhylla', 'bokhylla2'], ward: ['garderob', 'garderob2'], night: ['nattduksbord', 'nattduksbord2'], lamp: ['golvlampa', 'golvlampa2', 'golvlampa3'], toilet: ['toa', 'toa2'], basin: ['handfat', 'handfat2'], shower: ['dusch', 'dusch2'], table: ['matbord'], ctable: ['soffbord', 'soffbord2'], sink: ['diskho'], plant: ['vaxt'], toys: ['leksaker'], desk: ['dator', 'dator2'], crib: ['spjals', 'spjals2'] };
function f3WHouse(h, q) {
  const { S, f, hx: x, hy: y, hw: w, hd: d, H1, floors } = q, seed = S.seed, grp = new THREE.Group();
  const so = f3WSolid(), gl = f3WSolid(), bulbs = [];
  const T = .14, inner = PAINTS.filter(p => !p.s && p.c !== '#4a4f7a'), paint = k => inner[(seed + k * 3) % inner.length].c;
  const wall = S.wall, trim = shade(wall, -.22), white = '#f4f1ea', ceilZ = floors === 2 ? 66 : H1, fz = [7, 69];
  const doorCol = ['#3fa7d6', '#e2553f', '#2f8f83', '#6b3f26', '#f2a541'][seed % 5];
  const shut = S.roofType === 'hip' || seed % 3 === 1 ? shade(S.roof, .05) : null;
  // grund och golv i rummen
  so.box(x - .1, y - .1, 0, x + w + .1, y + d + .1, 7, (nx, ny, nz) => nz > 0 ? '#cfc6b8' : '#b9b2a6');
  const sx = w / 2 + 1.3, mid = d / 2;
  const wood = ['#e9c08a', '#a8703f', '#c99a6a'][seed % 3], tile = ['#f6eddc', '#c9efe1', '#e8e4dc'][(seed >> 1) % 3];
  const rooms = fl => [
    { u0: 0, v0: 0, u1: sx, v1: d, floor: fl ? wood : wood, paint: paint(fl * 3) },
    { u0: sx, v0: 0, u1: w, v1: mid, floor: fl ? tile : wood, paint: paint(fl * 3 + 1) },
    { u0: sx, v0: mid, u1: w, v1: d, floor: fl ? wood : tile, paint: paint(fl * 3 + 2) }
  ];
  for (let fl = 0; fl < floors; fl++) {
    const zf = fz[fl] + .3;
    for (const r of rooms(fl)) so.face([[x + r.u0, y + r.v1, zf], [x + r.u1, y + r.v1, zf], [x + r.u1, y + r.v0, zf], [x + r.u0, y + r.v0, zf]], [0, 0, 1], r.floor);
    // matta i vardagsrummet
    const rc = ['#e2553f', '#5b6cff', '#f2a541', '#2f8f83', '#a05bd6'][(seed + fl) % 5], rz = zf + .3;
    so.face([[x + .9, y + mid + 1.1, rz], [x + sx - 1.4, y + mid + 1.1, rz], [x + sx - 1.4, y + mid - 1.1, rz], [x + .9, y + mid - 1.1, rz]], [0, 0, 1], rc);
    // tak i rummet och lampa
    const cz = fl === 0 ? ceilZ : H1;
    so.face([[x, y, cz], [x + w, y, cz], [x + w, y + d, cz], [x, y + d, cz]], [0, 0, -1], '#fbf6ec');
    for (const r of rooms(fl)) bulbs.push([x + (r.u0 + r.u1) / 2, y + (r.v0 + r.v1) / 2, cz - 12]);
  }
  if (floors === 2) so.box(x + T, y + T, 66, x + w - T, y + d - T, 69, (nx, ny, nz) => nz < 0 ? '#fbf6ec' : wood);
  // ytterväggar med fönster (samma placering som i 2D) och dörr
  const front = [], back = [], left = [], right = [], wins = [];
  for (let fl = 0; fl < floors; fl++) {
    const zb = 7 + fl * 62;
    for (let wx = x + .6; wx + .9 <= x + w - .4; wx += 1.55) {
      back.push([wx, wx + .9, zb + 20, zb + 46]); wins.push(['x', y + T / 2, wx, wx + .9, zb + 20, zb + 46, -1, fl]);
      if (fl === 0 && Math.abs(wx + .45 - q.door) < (f > 0 ? 1.1 : 1.6)) continue;
      front.push([wx, wx + .9, zb + 20, zb + 46]); wins.push(['x', y + d - T / 2, wx, wx + .9, zb + 20, zb + 46, 1, fl]);
    }
    for (let wy = y + .7; wy + .9 <= y + d - .3; wy += 1.8) {
      for (const [arr, cx, o] of [[left, x + T / 2, -1], [right, x + w - T / 2, 1]]) { arr.push([wy, wy + .9, zb + 20, zb + 46]); wins.push(['y', cx, wy, wy + .9, zb + 20, zb + 46, o, fl]); }
    }
  }
  const dw = f > 0 ? .4 : 1.05, dz = f > 0 ? 59 : 63;
  front.push([q.door - dw, q.door + dw, 7, dz]);
  f3WWall(so, 'x', y + d - T / 2, T, x, x + w, 7, H1, front, 1, wall, paint(2), white);
  f3WWall(so, 'x', y + T / 2, T, x, x + w, 7, H1, back, -1, wall, paint(0), white);
  f3WWall(so, 'y', x + T / 2, T, y + T, y + d - T, 7, H1, left, -1, wall, paint(0), white);
  f3WWall(so, 'y', x + w - T / 2, T, y + T, y + d - T, 7, H1, right, 1, wall, paint(1), white);
  // våningsband och takfot
  for (let fl = 1; fl < floors; fl++) { const z = 7 + fl * 62; so.box(x - .03, y - .03, z - 2, x + w + .03, y + d + .03, z + 2, trim); }
  so.box(x - .04, y - .04, H1 - 3, x + w + .04, y + d + .04, H1, white);
  // fönster: glas, karm, spröjs, fönsterbleck, luckor och blomlådor
  const box = S.flowers || S.roses ? (S.roses ? ['#e2553f', '#c0392b'] : ['#f6d04d', '#ff7eb6', '#fff']) : null;
  for (const [ax, c, a0, a1, z0, z1, o, fl] of wins) {
    const B = (b0, b1, cc0, cc1, zz0, zz1, col) => ax === 'x' ? so.box(b0, cc0, zz0, b1, cc1, zz1, col) : so.box(cc0, b0, zz0, cc1, b1, zz1, col);
    const P = (b0, b1, cc, zz0, zz1) => ax === 'x' ? gl.face([[b0, cc, zz0], [b1, cc, zz0], [b1, cc, zz1], [b0, cc, zz1]], [0, o, 0], '#ffffff') : gl.face([[cc, b0, zz0], [cc, b1, zz0], [cc, b1, zz1], [cc, b0, zz1]], [o, 0, 0], '#ffffff');
    P(a0, a1, c, z0, z1);
    const m = (a0 + a1) / 2, fr = .035;
    B(a0 - .04, a1 + .04, c + (o > 0 ? 0 : -.06), c + (o > 0 ? .06 : 0), z0 - 2, z0, white);               // bleck
    B(a0, a1, c - fr, c + fr, z1 - 1.2, z1, white); B(a0, a0 + .04, c - fr, c + fr, z0, z1, white); B(a1 - .04, a1, c - fr, c + fr, z0, z1, white);
    B(m - .02, m + .02, c - fr, c + fr, z0, z1, white); B(a0, a1, c - fr, c + fr, (z0 + z1) / 2 - .7, (z0 + z1) / 2 + .7, white);
    const oc0 = o > 0 ? c + T / 2 : c - T / 2 - .03, oc1 = oc0 + .03;
    if (shut && ax === 'x') { B(a0 - .32, a0 - .04, oc0, oc1, z0, z1, shut); B(a1 + .04, a1 + .32, oc0, oc1, z0, z1, shut); }
    if (box && fl === 0 && ax === 'x' && o > 0) { B(a0, a1, c + T / 2, c + T / 2 + .2, z0 - 7, z0 - 1, '#8a5a3b'); for (let i = 0; i < 4; i++) { const bx = a0 + .12 + i * .22; B(bx, bx + .12, c + T / 2 + .04, c + T / 2 + .16, z0 - 1, z0 + 3, box[i % box.length]); } }
  }
  // ytterdörr eller altandörr
  const yd = y + d - T / 2;
  if (f > 0) {
    so.box(q.door - dw, yd - .02, 7, q.door + dw, yd + .02, dz - 1, doorCol);
    so.box(q.door + .2, yd + .02, 30, q.door + .26, yd + .06, 32, '#e8b931');
    gl.face([[q.door - .12, yd + .025, 40], [q.door + .12, yd + .025, 40], [q.door + .12, yd + .025, 52], [q.door - .12, yd + .025, 52]], [0, 1, 0], '#ffffff');
  } else {
    gl.face([[q.door - dw, yd, 7], [q.door + dw, yd, 7], [q.door + dw, yd, dz], [q.door - dw, yd, dz]], [0, 1, 0], '#ffffff');
    so.box(q.door - .03, yd - .03, 7, q.door + .03, yd + .03, dz, white); so.box(q.door - dw, yd - .03, dz - 1.5, q.door + dw, yd + .03, dz, white);
  }
  // mellanväggar med dörröppningar på varje våning
  for (let fl = 0; fl < floors; fl++) {
    const z0 = fz[fl], z1 = fl === 0 ? ceilZ : H1, top = z0 + 56, c1 = paint(fl * 3), c2 = paint(fl * 3 + 1), c3 = paint(fl * 3 + 2);
    const hz = [[mid - 1.65, mid - .75, z0, top], [mid + 1.2, mid + 2.1, z0, top]];
    f3WWall(so, 'y', x + sx, .1, y + T, y + mid, z0, z1, [[y + hz[0][0], y + hz[0][1], z0, top]], -1, c1, c2, white);
    f3WWall(so, 'y', x + sx, .1, y + mid, y + d - T, z0, z1, [[y + hz[1][0], y + hz[1][1], z0, top]], -1, c1, c3, white);
    f3WWall(so, 'x', y + mid, .1, x + sx + .05, x + w - T, z0, z1, [], -1, c2, c3, white);
  }
  const mS = new THREE.MeshLambertMaterial({ vertexColors: true }); mS.userData.own = 1;
  grp.add(so.mesh(mS));
  const mG = new THREE.MeshLambertMaterial({ color: 0xbfe0ff, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }); mG.userData.own = 1;
  const glass = gl.mesh(mG); if (glass) { glass.renderOrder = 3; grp.add(glass); }
  // lampor i taket (lyser i fönstren när familjen är vaken på kvällen)
  const bm = new THREE.MeshBasicMaterial({ color: 0xd8d2c4 }); bm.userData.own = 1;
  const bg = f3SGeo('wbulb', () => new THREE.SphereGeometry(.07, 10, 8));
  for (const [bx, by, bz] of bulbs) { const b = new THREE.Mesh(bg, bm); b.position.set(bx, bz / TZ, by); grp.add(b); const sh = new THREE.Mesh(f3SGeo('wshade', () => new THREE.CylinderGeometry(.07, .2, .14, 16, 1, true)), f3Mat('#f4f1ea')); sh.position.set(bx, bz / TZ + .03, by); grp.add(sh); }
  // möbler
  const furn = new THREE.Group(), kids = h.members.some(n => ['barn', 'tonaring'].includes(n.stage)), baby = h.members.some(n => n.stage === 'bebis');
  const tier = S.pool ? 2 : S.big ? 1 : 0;
  let k = 0;
  const F = (kind, u, v, r, fl = 0) => {
    const arr = F3W_TIER[kind], t = arr[Math.min(tier, arr.length - 1)], D = OBJ[t]; if (!D || typeof DRAW === 'undefined') return;
    const o = { id: -1, t, x: x + u, y: y + v, r, c: (seed + (k++) * 7) % D.cols.length, on: false };
    const B = Builder3(o); try { (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[o.c]); } catch (e) { }
    B.group.matrix.premultiply(new THREE.Matrix4().makeTranslation(0, fz[fl] / TZ, 0)); furn.add(B.group);
  };
  const bw = w - T - sx;
  // vardagsrum
  F('lamp', .2, .2, 0); F('sofa', .18, mid - 1, 1); F('ctable', 1.55, mid - .5, 0); F('tv', sx - 1.12, mid - .5, 3);
  F('arm', 1.6, .2, 0); F('shelf', sx - 1.12, .2, 3); F(kids ? 'toys' : 'plant', sx - 2.2, .2, 0);
  // sovrum
  F('bed2', w - T - 2.02, .17, 0); if (bw >= 3.2) F('night', w - T - 3.04, .17, 0);
  if (d >= 7) F('ward', sx + .1, mid - 1.1, 1);
  if (baby && floors === 1 && d >= 7) F('crib', w - T - 1.02, mid - 1.1, 0);
  // kök
  F('fridge', sx + .1, mid + .1, 0); F('stove', sx + 1.1, mid + .1, 0); if (bw >= 3.2) F('counter', sx + 2.1, mid + .1, 0);
  F('sink', w - T - 1.02, mid + 1.14, 3); if (d >= 7) F('counter', w - T - 1.02, mid + 2.14, 3);
  // matplats i vardagsrummet vid fönstret
  F('table', 1.45, d - T - 1.12, 0); F('chair', .45, d - T - 1.12, 1); if (sx - 1.12 > 3.4) F('chair', 2.45, d - T - 1.12, 3);
  // övervåning: barnrum eller arbetsrum, badrum och ett sovrum till
  if (floors === 2) {
    if (kids) { F('bed1', .25, .17, 0, 1); F('bed1', 1.55, .17, 0, 1); F('toys', .25, d - 1.25, 0, 1); } else { F('shelf', .2, .2, 0, 1); F('shelf', 1.2, .2, 0, 1); F('arm', .3, mid - .5, 1, 1); }
    F('desk', sx - 1.12, .2, 0, 1); F('lamp', sx - 1.15, d - 1.2, 0, 1);
    F('basin', sx + .12, .17, 0, 1); F('toilet', sx + 1.12, .17, 0, 1); if (bw >= 3.2) F('shower', sx + 2.12, .17, 0, 1);
    F(baby ? 'crib' : 'bed1', w - T - 1.05, d - T - 2.05, 2, 1); F('plant', sx + .12, d - T - 1.1, 0, 1);
  }
  f3WMerge(furn, grp);
  grp.userData = { glass: mG, bulb: bm, seed };
  return grp;
}

// ---- fordon -------------------------------------------------------------------------------------
const F3W_SUFFIX = { gron: '#5fbf6f', ljusbla: '#8fc8f0', rod: '#e2553f', bla: '#3fa7d6', vit: '#f4f1ea', lila: '#a05bd6', orange: '#f2a541', gul: '#f6d02a' };
function f3WCarSpec(col) {
  if (col === 'taxi') return { shape: 'kombi', c: '#f6c02a', taxi: 1 };
  if (col === 'polis') return { shape: 'kombi', c: '#3b3b48', police: 1 };
  if (col === 'ambulans') return { shape: 'van', c: '#f4f1ea', amb: 1 };
  let m = typeof col === 'string' && col.includes('_') ? col : (typeof CAR_COLMAP !== 'undefined' && CAR_COLMAP[col]) || null;
  if (m) { const [shape, suf] = m.split('_'); return { shape, c: F3W_SUFFIX[suf] || (col.startsWith('#') ? col : '#3fa7d6') }; }
  return { shape: 'kombi', c: typeof col === 'string' && col.startsWith('#') ? col : '#3fa7d6' };
}
const F3W_VEH = {
  buss: { c: '#f6c02a', L: 2.8, h: 64, win: '#bfe0ff', stripe: '#3b3b48' }, skolbuss: { c: '#f6c02a', L: 2.6, h: 62, win: '#bfe0ff', stripe: '#2b1d16', sign: 1 },
  sopbil: { c: '#5fbf6f', L: 2.4, h: 60, cab: '#f4f1ea' }, post: { c: '#f2a541', L: 1.8, h: 48, cab: '#f2a541', stripe: '#3fa7d6' }, plog: { c: '#f2a541', L: 2.4, h: 52, cab: '#f2a541', plow: 1 },
  brand: { c: '#d8352a', L: 2.3, h: 70, cab: '#d8352a', ladder: 1, stripe: '#f6d04d' }, glass: { c: '#fdf8f2', L: 1.9, h: 72, cab: '#fdf8f2', stripe: '#ff7eb6', cone: 1 },
  mat: { c: '#f2a541', L: 1.9, h: 70, cab: '#f2a541', stripe: '#fff' }, bargning: { c: '#f6c02a', L: 2.2, h: 42, cab: '#f6c02a', tow: 1 }
};
function f3WWheel(g, x, z, r) {
  const geo = f3SGeo('wwheel', () => { const q = new THREE.CylinderGeometry(1, 1, .5, 16); q.rotateZ(Math.PI / 2); return q; });
  const w = f3SMesh(geo, f3Mat('#2a2a33'), x, r, z, r, r, r); g.add(w);
  const hub = f3SMesh(geo, f3Mat('#b9c0cc'), x + Math.sign(x) * .02, r, z, r * .45, r * .45, r * 1.05); hub.userData.noOl = true; g.add(hub);
}
function f3WGlow(col) { const k = 'glow' + col; let m = F3.mats.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).convertSRGBToLinear() }); F3.mats.set(k, m); } return m; }
// personbil: kaross, kupé med rutor, hjul och lyktor (lokalt: +z framåt, mått i rutor)
function f3WCar(col) {
  const S = f3WCarSpec(col), g = new THREE.Group(), Z = v => v / TZ, M = c => f3Mat(c);
  const sh = { liten: { L: 1.25, w: .6, b0: 7, b1: 27, k0: -.6, k1: .45, kt: 48 }, kombi: { L: 1.5, w: .62, b0: 7, b1: 27, k0: -.85, k1: .35, kt: 46 }, sport: { L: 1.55, w: .64, b0: 6, b1: 21, k0: -.45, k1: .25, kt: 36 }, van: { L: 1.7, w: .66, b0: 7, b1: 30, k0: -1, k1: .5, kt: 64 } }[S.shape] || { L: 1.5, w: .62, b0: 7, b1: 27, k0: -.85, k1: .35, kt: 46 };
  const { L, w } = sh, body = S.c;
  const box = (x, y0, y1, z0, z1, ww, mat) => { const m = new THREE.Mesh(f3Box(ww * 2, Z(y1 - y0), z1 - z0), mat); m.position.set(x, Z((y0 + y1) / 2), (z0 + z1) / 2); g.add(m); return m; };
  box(0, sh.b0, sh.b1, -L, L, w, M(body));
  // kupé: rutor runt om, tak i bilens färg
  const glass = M('#7fb0d8'), roof = M(shade(body, .08));
  const cab = new THREE.Mesh(f3Box((w - .06) * 2, Z(sh.kt - sh.b1), (sh.k1 - sh.k0) * L), [glass, glass, roof, roof, glass, glass]);
  cab.position.set(0, Z((sh.b1 + sh.kt) / 2), (sh.k0 + sh.k1) / 2 * L); g.add(cab);
  // dörrstolpar
  for (const sd of [-1, 1]) { const pl = new THREE.Mesh(f3Box(.04, Z(sh.kt - sh.b1), .08), roof); pl.position.set(sd * (w - .05), cab.position.y, cab.position.z + (S.shape === 'kombi' || S.shape === 'van' ? -.1 : 0)); pl.userData.noOl = true; g.add(pl); }
  if (S.shape === 'sport') { const sp = new THREE.Mesh(f3Box(w * 1.9, .03, .2), M('#3b3b48')); sp.position.set(0, Z(sh.b1 + 6), -L + .1); g.add(sp); for (const sd of [-.5, .5]) { const st = new THREE.Mesh(f3Box(.04, Z(6), .04), M('#3b3b48')); st.position.set(sd * w, Z(sh.b1 + 3), -L + .1); g.add(st); } }
  // stötfångare, lyktor och nummerplåt
  box(0, sh.b0, sh.b0 + 5, L - .02, L + .06, w + .02, M('#3b3b48')); box(0, sh.b0, sh.b0 + 5, -L - .06, -L + .02, w + .02, M('#3b3b48'));
  for (const sd of [-1, 1]) {
    const hl = new THREE.Mesh(f3Box(.18, Z(5), .04), f3WGlow('#fff6c4')); hl.position.set(sd * w * .62, Z(sh.b1 - 7), L + .01); hl.userData.noOl = true; hl.userData.head = 1; g.add(hl);
    const tl = new THREE.Mesh(f3Box(.16, Z(5), .04), f3WGlow('#e2553f')); tl.position.set(sd * w * .62, Z(sh.b1 - 7), -L - .01); tl.userData.noOl = true; g.add(tl);
  }
  const plate = new THREE.Mesh(f3Box(.3, Z(4), .03), M('#ffffff')); plate.position.set(0, Z(sh.b0 + 8), -L - .02); plate.userData.noOl = true; g.add(plate);
  for (const sd of [-1, 1]) for (const zz of [L * .62, -L * .62]) f3WWheel(g, sd * (w - .05), zz, Z(8));
  if (S.taxi) { const sg = new THREE.Mesh(f3Box(.4, Z(6), .18), M('#ffffff')); sg.position.set(0, Z(sh.kt + 3), cab.position.z); g.add(sg); const t2 = new THREE.Mesh(f3Box(.42, Z(1.6), .2), M('#3b3b48')); t2.position.set(0, Z(sh.kt + 3), cab.position.z); t2.userData.noOl = true; g.add(t2); }
  if (S.police) { for (const sd of [-1, 1]) { const d = new THREE.Mesh(f3Box(.02, Z(10), L * .9), M('#f4f1ea')); d.position.set(sd * (w + .01), Z(sh.b0 + 9), .1); d.userData.noOl = true; g.add(d); } f3WSiren(g, Z(sh.kt), cab.position.z); }
  if (S.amb) { for (const sd of [-1, 1]) { const d = new THREE.Mesh(f3Box(.02, Z(4), L * 1.9), M('#e2553f')); d.position.set(sd * (w + .01), Z(sh.b1 - 2), 0); d.userData.noOl = true; g.add(d); } f3WSiren(g, Z(sh.kt), cab.position.z); }
  f3SOutline(g, 1);
  return g;
}
function f3WSiren(g, y, z) { const bar = new THREE.Group(); bar.name = 'siren'; bar.position.set(0, y + .03, z); g.add(bar); for (const [sd, c] of [[-1, '#3fa7d6'], [1, '#e2553f']]) { const m = new THREE.Mesh(f3Box(.2, .07, .14), f3WGlow(c)); m.position.x = sd * .11; m.userData.siren = sd; bar.add(m); } }
// lastbilar, bussar och arbetsfordon: hytt framtill och skåp/flak bakom
function f3WTruck(kind) {
  const V = F3W_VEH[kind] || F3W_VEH.sopbil, g = new THREE.Group(), Z = v => v / TZ, M = c => f3Mat(c), L = V.L, w = .7;
  const bus = kind === 'buss' || kind === 'skolbuss';
  const bx = (x, y0, y1, z0, z1, ww, mat) => { const m = new THREE.Mesh(f3Box(ww * 2, Z(y1 - y0), z1 - z0), mat); m.position.set(x, Z((y0 + y1) / 2), (z0 + z1) / 2); g.add(m); return m; };
  if (bus) {
    bx(0, 7, V.h, -L, L, w, M(V.c));
    const glass = M('#a9d4f5');
    for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(f3Box(.02, Z(18), L * .28), glass); m.position.set(sd * (w + .01), Z(V.h - 22), -L + .45 + i * L * .36); m.userData.noOl = true; g.add(m); }
    const ws = new THREE.Mesh(f3Box(w * 1.8, Z(22), .02), glass); ws.position.set(0, Z(V.h - 20), L + .01); ws.userData.noOl = true; g.add(ws);
    if (V.stripe) for (const sd of [-1, 1]) { const st = new THREE.Mesh(f3Box(.02, Z(3), L * 2), M(V.stripe)); st.position.set(sd * (w + .015), Z(24), 0); st.userData.noOl = true; g.add(st); }
    if (V.sign) { const sg = new THREE.Mesh(f3Box(.7, Z(7), .04), M('#2b1d16')); sg.position.set(0, Z(V.h + 3), L - .2); g.add(sg); }
  } else {
    const cab = .95, cabC = V.cab || V.c;
    bx(0, 7, 42, L - cab, L, w, M(cabC));
    const ws = new THREE.Mesh(f3Box(w * 1.7, Z(13), .02), M('#a9d4f5')); ws.position.set(0, Z(33), L + .01); ws.userData.noOl = true; g.add(ws);
    for (const sd of [-1, 1]) { const sw = new THREE.Mesh(f3Box(.02, Z(12), cab * .6), M('#a9d4f5')); sw.position.set(sd * (w + .01), Z(33), L - cab * .45); sw.userData.noOl = true; g.add(sw); }
    if (V.tow) { bx(0, 7, 18, -L, L - cab, w, M('#3b3b48')); const arm = new THREE.Mesh(f3Box(.12, .12, 1.3), M('#3b3b48')); arm.position.set(0, Z(32), -L * .45); arm.rotation.x = .55; g.add(arm); }
    else {
      bx(0, 7, V.h, -L, L - cab - .04, w + .02, M(V.c));
      if (V.stripe) for (const sd of [-1, 1]) { const st = new THREE.Mesh(f3Box(.02, Z(6), (2 * L - cab) * .9), M(V.stripe)); st.position.set(sd * (w + .03), Z(V.h * .55), -cab / 2); st.userData.noOl = true; g.add(st); }
      if (V.ladder) { for (const sd of [-1, 1]) { const r = new THREE.Mesh(f3Box(.04, .04, 2 * L * .9), M('#c9ced6')); r.position.set(sd * .22, Z(V.h + 4), -cab / 2); g.add(r); } for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(f3Box(.44, .03, .03), M('#c9ced6')); r.position.set(0, Z(V.h + 4), -L + .2 + i * (2 * L - cab - .4) / 7); r.userData.noOl = true; g.add(r); } f3WSiren(g, Z(42), L - cab / 2); }
      if (V.cone) { const cone = new THREE.Mesh(f3HCone(.16, .32), M('#e9c08a')); cone.position.set(0, Z(V.h), -L * .3); cone.rotation.x = Math.PI; cone.position.y += .32; g.add(cone); const sc = new THREE.Mesh(f3SBall(), M('#ff7eb6')); sc.position.set(0, Z(V.h) + .36, -L * .3); sc.scale.setScalar(.15); g.add(sc); }
      if (kind === 'mat' || kind === 'glass') { const win = new THREE.Mesh(f3Box(.02, Z(16), L * .8), M('#2b1d16')); win.position.set(w + .03, Z(V.h * .6), -L * .25); win.userData.noOl = true; g.add(win); }
    }
    if (V.plow) { const pl = new THREE.Mesh(f3Box(w * 2.6, Z(16), .1), M('#c9ced6')); pl.position.set(0, Z(12), L + .3); pl.rotation.y = .25; g.add(pl); }
  }
  for (const sd of [-1, 1]) for (const zz of [L * .65, -L * .65]) f3WWheel(g, sd * (w - .05), zz, Z(9));
  for (const sd of [-1, 1]) { const hl = new THREE.Mesh(f3Box(.16, Z(5), .04), f3WGlow('#fff6c4')); hl.position.set(sd * w * .7, Z(14), L + .01); hl.userData.noOl = true; hl.userData.head = 1; g.add(hl); }
  f3SOutline(g, 1);
  return g;
}
function f3WVehicle(key) {
  let t = F3W.tpl.get(key); if (!t) { t = key.startsWith('T:') ? f3WTruck(key.slice(2)) : f3WCar(key.slice(2)); F3W.tpl.set(key, t); }
  const arr = F3W.pool.get(key) || []; F3W.pool.set(key, arr);
  let m = arr.find(x => !x.userData.used); if (!m) { m = t.clone(); arr.push(m); F3.scene.add(m); }
  m.userData.used = true; m.visible = true; return m;
}

// ---- varje bild ------------------------------------------------------------------------------------
function f3World(px, py) {
  if (typeof cityFresh !== 'function' || typeof neighborPrims !== 'function') return;
  cityFresh();
  // stadens fasta delar: mark, träd och lyktor (görs om när stan eller årstiden ändras)
  const key = cityC.key + '|' + seasonOf()[0];
  const tmp = []; try { neighborPrims(tmp); } catch (e) { }
  if (F3W.key !== key || F3W.static !== cityC.prims) {
    F3W.key = key; F3W.static = cityC.prims; F3W.statSet = new Set(cityC.prims || []);
    if (F3W.groundMesh) { F3.scene.remove(F3W.groundMesh); f3Dispose(F3W.groundMesh); }
    F3W.groundMesh = f3WGround(); F3.scene.add(F3W.groundMesh);
    const rec = f3WRecord(cityC.prims || [], ['tree', 'lamp', 'carDraw', 'drawBox', 'roof']);
    // grannhusen byggs i 3D med väggar, fönster och möbler: ta bort deras husklossar från 2D-lådorna
    for (const e of F3W.houses.values()) if (e.g) { F3.scene.remove(e.g); f3Dispose(e.g); }
    F3W.houses = new Map(); const hb = [];
    try { for (const h of households()) { const q = homeGeo(h); F3W.houses.set(h.sur, { h, q, g: null, cx: q.hx + q.hw / 2, cy: q.hy + q.hd / 2 }); hb.push(q); } } catch (e) { }
    const isHouse = r => hb.some(q => (r[1] === q.hx && r[2] === q.hy && r[3] === 7) || (r[1] === q.hx - .1 && r[2] === q.hy - .1 && r[3] === 0 && r[6] === 7));
    f3WBoxes(rec.filter(r => r[0] === 'drawBox' && !isHouse(r)), rec.filter(r => r[0] === 'roof'));
    f3WTrees(rec.filter(r => r[0] === 'tree').map(r => ({ x: r[1], y: r[2], s: r[3] ?? 1, k: r[4] || 0 })));
    f3WLamps(rec.filter(r => r[0] === 'lamp').map(r => ({ x: r[1], y: r[2] })));
    F3W.parked = rec.filter(r => r[0] === 'carDraw');
  }
  // grannhusen: bygg ett hus per bild när man kommer nära, och tänd fönstren på kvällen
  let built = false; const night = typeof glow === 'function' ? glow() : darkness() > .25;
  for (const e of F3W.houses.values()) {
    const dist = Math.hypot(e.cx - px, e.cy - py);
    if (!e.g && !built && dist < 38) { built = true; try { e.g = f3WHouse(e.h, e.q); F3.scene.add(e.g); } catch (er) { console.warn('f3WHouse', er); e.g = new THREE.Group(); } }
    if (!e.g) continue;
    e.g.visible = dist < 46;
    const U = e.g.userData; if (!U.glass) continue;
    const lit = !night || (typeof famLit === 'function' ? famLit(U.seed) : true), st = !night ? 0 : lit ? 1 : 2;
    if (U.st !== st) { U.st = st; U.glass.color.set(st === 1 ? 0xffd98a : st === 2 ? 0x3a4468 : 0xbfe0ff).convertSRGBToLinear(); U.glass.opacity = st === 0 ? .3 : st === 1 ? .55 : .6; U.bulb.color.set(st === 1 ? 0xfff0b8 : 0xd8d2c4); }
  }
  // lyktorna lyser när det är mörkt
  if (F3W.lampMat) F3W.lampMat.color.set(darkness() > .2 ? 0xffe9a8 : 0xf4f1ea);
  // fordon: trafiken i stan, bilar framför huset och familjens bil
  const near = [px - 40, py - 40, px + 40, py + 40], dyn = tmp.filter(p => !F3W.statSet.has(p));
  try { carPrims(dyn); } catch (e) { }
  const rec = f3WRecord(dyn, ['carDraw', 'truckDraw', 'vehDraw'], near).concat(F3W.parked || []);
  for (const car of (typeof CARS !== 'undefined' ? CARS : [])) if (car.kind === 'bus') rec.push(['vehDraw', car.x, 16, false, 1, 'skolbuss']);
  for (const arr of F3W.pool.values()) for (const m of arr) { m.userData.used = false; m.visible = false; }
  for (const r of rec) {
    let key, x = r[1], y = r[2], dir;
    if (r[0] === 'carDraw') { key = 'C:' + r[4]; const f = r[5] ? -1 : 1; dir = r[3] ? [0, f] : [f, 0]; }
    else if (r[0] === 'truckDraw') { key = 'T:' + r[3]; dir = [r[4] ? -1 : 1, 0]; }
    else { key = 'T:' + r[5]; const d = r[4] < 0 ? -1 : 1; dir = r[3] ? [0, d] : [d, 0]; }
    if (Math.abs(x - px) > 40 || Math.abs(y - py) > 40) continue;
    const m = f3WVehicle(key); m.position.set(x, 0, y); m.rotation.set(0, Math.atan2(dir[0], dir[1]), 0);
    const sb = m.userData.hasSiren === false ? null : m.getObjectByName('siren'); m.userData.hasSiren = !!sb; if (sb) sb.children.forEach(ch => { ch.visible = (Math.floor(R.time * 4) % 2 === 0) === (ch.userData.siren > 0); });
  }
}
