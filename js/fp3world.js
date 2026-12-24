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
// för de här sparas också ritytans förskjutning (lyft i höjdled)
const F3W_TF = {};
function f3WRecord(prims, names, near) {
  const rec = [], saved = {}, c = f3WStub();
  for (const n of names) if (typeof window[n] === 'function') { saved[n] = window[n]; window[n] = function () { const a = Array.prototype.slice.call(arguments, 1), r = [n, ...a]; if (F3W_TF[n]) { const m = c.getTransform(); r.tf = [m.a, m.d, m.e, m.f]; } rec.push(r); return F3W_RET[n] ? F3W_RET[n](...a) : undefined; }; }
  try {
    for (const p of prims) {
      if (near && (p.x1 < near[0] || p.x0 > near[2] || p.y1 < near[1] || p.y0 > near[3])) continue;
      try { c.save(); p.draw(c); c.restore(); } catch (e) { try { c.restore(); } catch (e2) { } }
    }
  } finally { for (const n in saved) window[n] = saved[n]; }
  return rec;
}

// konturer även för instansierade modeller. Nära kameran blir konturen tunnare (annars blir en buske precis framför
// kameran ett tjockt svart streck), och står kameran inne i en (buskkrona, trädkrona) ritas inte dess kontur alls
function f3WOlMat() {
  if (F3W.olMat) return F3W.olMat;
  F3W.olMat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { th: { value: .016 }, col: { value: new THREE.Color(OUT).convertSRGBToLinear() } }]),
    vertexShader: 'uniform float th;\n#include <fog_pars_vertex>\nvoid main(){ vec4 p = vec4(position, 1.0); vec3 n = normal;\n#ifdef USE_INSTANCING\n p = instanceMatrix * p; n = mat3(instanceMatrix) * n;\n#endif\n vec4 mvPosition = modelViewMatrix * p; vec3 vn = normalize(mat3(modelViewMatrix) * n); mvPosition.xyz += vn * th * clamp(-mvPosition.z / 2.5, 0.08, 1.0); gl_Position = projectionMatrix * mvPosition;\n#ifdef USE_INSTANCING\n vec3 c = (modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float r = length(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(1.0, 0.0, 0.0));\n if (length(c) < r * 1.15) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);\n#endif\n#include <fog_vertex>\n}',
    fragmentShader: 'uniform vec3 col;\n#include <fog_pars_fragment>\nvoid main(){ gl_FragColor = vec4(col, 1.0);\n#include <fog_fragment>\n}',
    side: THREE.BackSide, fog: true
  });
  return F3W.olMat;
}

// ---- marken: hela gatunätet som en textur ------------------------------------------------------
function f3WGround() {
  const PX = 8, nx = GX1 - GX0, ny = GY1 - GY0, cv = document.createElement('canvas'); cv.width = nx * PX; cv.height = ny * PX; const c = cv.getContext('2d');
  for (let y = GY0; y < GY1; y++) for (let x = GX0; x < GX1; x++) { const col = cellCol(x, y) || grassColor(x, y); c.fillStyle = col; c.fillRect((x - GX0) * PX, (y - GY0) * PX, PX + .5, PX + .5); }
  // mittlinjer och kantsten
  c.strokeStyle = '#f4f1ea'; c.lineWidth = 1.4; c.setLineDash([PX * 1.2, PX * 1.4]);
  // gatunätet är slutet: de lodräta gatorna går mellan Norra och Södra gatan, de vågräta mellan ringvägarna
  const yN = (RY_MIN + 4 - GY0) * PX, yS = (RY_MAX - GY0) * PX, xW = (RX_MIN + 4 - GX0) * PX, xE = (RX_MAX - GX0) * PX;
  for (const r of RX) { const X = (r + 2 - GX0) * PX; c.beginPath(); c.moveTo(X, yN); c.lineTo(X, yS); c.stroke(); }
  for (const r of RY) { const Y = (r + 2 - GY0) * PX; c.beginPath(); c.moveTo(xW, Y); c.lineTo(xE, Y); c.stroke(); }
  c.setLineDash([]); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1.5;
  for (const r of RX) for (const X of [r, r + 4]) { c.beginPath(); c.moveTo((X - GX0) * PX, yN); c.lineTo((X - GX0) * PX, yS); c.stroke(); }
  for (const r of RY) for (const Y of [r, r + 4]) { c.beginPath(); c.moveTo(xW, (Y - GY0) * PX); c.lineTo(xE, (Y - GY0) * PX); c.stroke(); }
  // övergångsställen vid korsningarna (inte där gatan slutar i en T-korsning)
  c.fillStyle = 'rgba(244,241,234,.85)';
  for (const rx of RX) for (const ry of RY) for (const [ox, oy, vert, no] of [[rx, ry - .9, 0, ry === RY_MIN], [rx, ry + 4.1, 0, ry === RY_MAX], [rx - .9, ry, 1, rx === RX_MIN], [rx + 4.1, ry, 1, rx === RX_MAX]]) for (let i = 0; i < 6; i++) {
    if (no) break;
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
  const face = (p, n, c) => { if (c == null) return; C.setStyle(c).convertSRGBToLinear(); for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[i][0], p[i][2] / TZ, p[i][1]); nor.push(n[0], n[2], n[1]); col.push(C.r, C.g, C.b); } };
  return {
    face,
    // colFn(nx, ny, nz) -> färg (null = ingen sida där); nz = uppåt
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
// tak: sadeltak, valmat tak, brant tak och platt tak
function f3WRoof(so, x, y, w, d, z, type, rc) {
  const o = .25, rise = F3W_RET.roof(x, y, w, d, z, type), mid = y + d / 2, s1 = shade(rc, -.02), s2 = shade(rc, -.25), s3 = shade(rc, -.12);
  const tri = (a, b, c, col) => so.face([a, b, c, c], [0, 0, 1], col), quad = (a, b, c, e, col) => so.face([a, b, c, e], [0, 0, 1], col);
  if (type === 'flat' || !type) { so.box(x - .1, y - .1, z, x + w + .1, y + d + .1, z + 6, (nx, ny, nz) => nz > 0 ? shade(rc, -.1) : s2); return; }
  const xa = x - o, xb = x + w + o, ya = y - o, yb = y + d + o, zr = z + rise;
  if (type === 'hip') {
    const r0 = x + d / 2, r1 = x + w - d / 2;
    quad([xa, yb, z], [xb, yb, z], [r1, mid, zr], [r0, mid, zr], s1); quad([xb, ya, z], [xa, ya, z], [r0, mid, zr], [r1, mid, zr], s3);
    tri([xb, yb, z], [xb, ya, z], [r1, mid, zr], s2); tri([xa, ya, z], [xa, yb, z], [r0, mid, zr], s2);
  } else {
    quad([xa, yb, z], [xb, yb, z], [xb, mid, zr], [xa, mid, zr], s1); quad([xb, ya, z], [xa, ya, z], [xa, mid, zr], [xb, mid, zr], s3);
    tri([xb, yb, z], [xb, ya, z], [xb, mid, zr], s2); tri([xa, ya, z], [xa, yb, z], [xa, mid, zr], s2);
  }
}
// en byggnad ur byggnadssystemet (byggnader.js): samma rum, väggar och möbler som i 2D
// utomhus: markytor och föremål utan snabb ritning (träd och lyktor kommer redan som instanser)
function f3WYard(B, grp) {
  if (B.ground && B.ground.length) {
    const so = f3WSolid();
    B.ground.forEach(([u0, v0, u1, v1, kind], i) => { const z = .25 + i * .04, col = (BLD_GROUND[kind] || BLD_GROUND.grus)[0]; so.face([[B.x + u0, B.y + v1, z], [B.x + u1, B.y + v1, z], [B.x + u1, B.y + v0, z], [B.x + u0, B.y + v0, z]], [0, 0, 1], col); });
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.userData.own = 1; const mesh = so.mesh(m); if (mesh) grp.add(mesh);
  }
  const yard = new THREE.Group();
  for (const o of B.oy || []) {
    const D = OBJ[o.t]; if (!D || D.fast || typeof DRAW === 'undefined') continue;
    const Bd = Builder3(o); try { (DRAW[D.draw] || DRAW.counter)(Bd, o, D, D.cols[o.c % D.cols.length]); } catch (e) { tyst(e); }
    yard.add(Bd.group);
  }
  f3WMerge(yard, grp);
}
function f3WBuilding(B) {
  if (B.walls === false) { const g = new THREE.Group(); f3WYard(B, g); return g; }
  const grp = new THREE.Group(), so = f3WSolid(), gl = f3WSolid(), H = B.H, top = H * B.floors, white = '#f4f1ea', T = .14;
  const roomAt = (u, v, fl) => bldRoom(B, u, v, fl), pcs = bldShape(B).pieces, perFl = B.rooms.some(r => r.fl != null);
  // golv och tak i varje rum på varje våning
  for (let fl = 0; fl < B.floors; fl++) {
    B.rooms.forEach((r0, i) => { if (r0.fl != null && r0.fl !== fl) return; const zf = fl * H + .3 + i * .06; for (const r of fl ? bldMinus([r0], B.voids || []) : [r0]) so.face([[B.x + r.u0, B.y + r.v1, zf], [B.x + r.u1, B.y + r.v1, zf], [B.x + r.u1, B.y + r.v0, zf], [B.x + r.u0, B.y + r.v0, zf]], [0, 0, 1], r.floor); });
    if (fl > 0) for (const pc of bldMinus(pcs, B.voids || [])) so.box(B.x + pc.u0 + T, B.y + pc.v0 + T, fl * H - 3, B.x + pc.u1 - T, B.y + pc.v1 - T, fl * H, (nx, ny, nz) => nz < 0 ? '#fbf6ec' : B.rooms[0].floor);   // hål där trapporna går
  }
  for (const pc of pcs) {     // innertak och grund för varje del av huset
    const X0 = B.x + pc.u0, Y0 = B.y + pc.v0, X1 = B.x + pc.u1, Y1 = B.y + pc.v1;
    so.face([[X0, Y0, top], [X1, Y0, top], [X1, Y1, top], [X0, Y1, top]], [0, 0, -1], '#fbf6ec');
    so.box(X0 - .06, Y0 - .06, -2, X1 + .06, Y1 + .06, .25, '#b9b2a6');
  }
  // väggar, delade där rummen byter färg
  const splitRun = (wl, fn) => {
    const cuts = new Set([wl.a0, wl.a1]);
    for (const r of B.rooms) for (const e of wl.ax === 'x' ? [B.x + r.u0, B.x + r.u1] : [B.y + r.v0, B.y + r.v1]) if (e > wl.a0 + .01 && e < wl.a1 - .01) cuts.add(e);
    const cs = [...cuts].sort((a, b) => a - b);
    for (let i = 0; i < cs.length - 1; i++) { const a0 = cs[i], a1 = cs[i + 1], m = (a0 + a1) / 2; fn(a0, a1, wl.holes.filter(h => h[0] < a1 && h[1] > a0).map(h => [Math.max(h[0], a0), Math.min(h[1], a1), h[2], h[3], h[4]]), m); }
  };
  const S = B.house && B.house.S, shut = S && (S.roofType === 'hip' || S.seed % 3 === 1) ? shade(S.roof, .05) : null;
  const fbox = S && (S.flowers || S.roses) ? (S.roses ? ['#e2553f', '#c0392b'] : ['#f6d04d', '#ff7eb6', '#fff']) : null;
  for (const wl of bldWalls(B)) {
    if (wl.ext) {
      const out = wl.side === 'n' || wl.side === 'w' ? -1 : 1, c = wl.c - out * T / 2;
      splitRun(wl, (a0, a1, holes, m) => {
        const inPt = wl.ax === 'x' ? [m - B.x, c - B.y - out * .1] : [c - B.x - out * .1, m - B.y];
        if (!perFl) { f3WWall(so, wl.ax, c, T, a0, a1, 0, top, holes, out, B.ext, roomAt(...inPt).paint, white); return; }
        // rum med egen tapet på varje våning: en bit vägg per våning
        for (let fl = 0; fl < B.floors; fl++) f3WWall(so, wl.ax, c, T, a0, a1, fl * H, (fl + 1) * H, holes.filter(h => h[2] >= fl * H - 1 && h[2] < (fl + 1) * H - 1), out, B.ext, roomAt(...inPt, fl).paint, white);
      });
      // fönster och dörrar
      for (const [a0, a1, z0, z1, kind] of wl.holes) {
        const Bx = (b0, b1, cc0, cc1, zz0, zz1, col) => wl.ax === 'x' ? so.box(b0, cc0, zz0, b1, cc1, zz1, col) : so.box(cc0, b0, zz0, cc1, b1, zz1, col);
        const P = (b0, b1, cc, zz0, zz1) => wl.ax === 'x' ? gl.face([[b0, cc, zz0], [b1, cc, zz0], [b1, cc, zz1], [b0, cc, zz1]], [0, out, 0], '#ffffff') : gl.face([[cc, b0, zz0], [cc, b1, zz0], [cc, b1, zz1], [cc, b0, zz1]], [out, 0, 0], '#ffffff');
        const fr = .035, mm = (a0 + a1) / 2;
        if (kind === 'port') {
          Bx(a0, a1, c - .02, c + .02, z0, z1, '#e8e4dc');
          for (let z = z0 + 6; z < z1; z += 6) Bx(a0 + .02, a1 - .02, c + out * .02, c + out * .035, z - .4, z + .4, '#b9b2a6');
          Bx(a0 - .05, a1 + .05, c - fr, c + fr, z1, z1 + 2, white); Bx(a0 - .05, a0, c - fr, c + fr, z0, z1, white); Bx(a1, a1 + .05, c - fr, c + fr, z0, z1, white);
          continue;
        }
        if (kind === 'door') {
          const lc = S ? ['#3fa7d6', '#e2553f', '#2f8f83', '#6b3f26', '#f2a541'][S.seed % 5] : B.dcol || '#c98d5a';
          Bx(a0, a1, c - .02, c + .02, z0, z1 - 1, a1 - a0 > 2 ? '#c9ced6' : lc);
          if (a1 - a0 < 2) Bx(a1 - .2, a1 - .14, c + out * .02, c + out * .06, 30, 32, '#e8b931');
          continue;
        }
        P(a0, a1, c, z0, z1);
        Bx(a0, a1, c - fr, c + fr, z1 - 1.2, z1, white); Bx(a0, a0 + .04, c - fr, c + fr, z0, z1, white); Bx(a1 - .04, a1, c - fr, c + fr, z0, z1, white);
        if (kind === 'glass') { Bx(mm - .02, mm + .02, c - fr, c + fr, z0, z1, white); continue; }
        Bx(a0 - .04, a1 + .04, c + (out > 0 ? 0 : -.06), c + (out > 0 ? .06 : 0), z0 - 2, z0, white);
        if (a1 - a0 < 1.3) Bx(mm - .02, mm + .02, c - fr, c + fr, z0, z1, white);
        Bx(a0, a1, c - fr, c + fr, (z0 + z1) / 2 - .7, (z0 + z1) / 2 + .7, white);
        const oc0 = out > 0 ? c + T / 2 : c - T / 2 - .03, oc1 = oc0 + .03;
        if (shut && wl.ax === 'x') { Bx(a0 - .32, a0 - .04, oc0, oc1, z0, z1, shut); Bx(a1 + .04, a1 + .32, oc0, oc1, z0, z1, shut); }
        if (fbox && z0 < H && wl.side === 's') { Bx(a0, a1, c + T / 2, c + T / 2 + .2, z0 - 7, z0 - 1, '#8a5a3b'); for (let i = 0; i < 4; i++) { const bx = a0 + .12 + i * .22; Bx(bx, bx + .12, c + T / 2 + .04, c + T / 2 + .16, z0 - 1, z0 + 3, fbox[i % fbox.length]); } }
      }
    } else {
      const z0 = wl.fl * H, z1 = z0 + H;
      splitRun(wl, (a0, a1, holes, m) => {
        const pm = wl.ax === 'x' ? [m - B.x, wl.c - B.y - .05] : [wl.c - B.x - .05, m - B.y], pp = wl.ax === 'x' ? [m - B.x, wl.c - B.y + .05] : [wl.c - B.x + .05, m - B.y];
        f3WWall(so, wl.ax, wl.c, .1, a0, a1, z0, z1, holes, -1, roomAt(...pm, wl.fl).paint, roomAt(...pp, wl.fl).paint, white);
      });
    }
  }
  for (let fl = 1; fl < B.floors; fl++) for (const pc of pcs) so.box(B.x + pc.u0 - .03, B.y + pc.v0 - .03, fl * H - 2, B.x + pc.u1 + .03, B.y + pc.v1 + .03, fl * H + 2, (nx, ny, nz) => nz ? null : shade(B.ext, -.22));   // bara listen på fasaden, inget lock över golvet
  for (const pc of pcs) so.box(B.x + pc.u0 - .04, B.y + pc.v0 - .04, top - 3, B.x + pc.u1 + .04, B.y + pc.v1 + .04, top, white);
  // tak och skorsten
  if (B.roof && pcs.length > 1) for (const pc of pcs) f3WRoof(so, B.x + pc.u0, B.y + pc.v0, pc.u1 - pc.u0, pc.v1 - pc.v0, top, B.roof[0], B.roof[1]);
  else if (B.roof) { f3WRoof(so, B.x, B.y, B.w, B.d, top, B.roof[0], B.roof[1]); if (S && B.roof[0] !== 'flat') so.box(B.x + B.w * .72, B.y + B.d * .2, top, B.x + B.w * .72 + .6, B.y + B.d * .2 + .6, top + 62, (nx, ny, nz) => nz > 0 ? '#3b3b48' : '#9a5a45'); }
  // tak över ytterdörren på villorna
  const dr = B.doors.find(q => q.side === 's');
  if (S && dr && !dr.glass) { const dx = B.x + dr.at, yd = B.y + B.d; so.box(dx - .9, yd, 0, dx + .9, yd + .7, 7, '#cfc6b8'); so.box(dx - .95, yd, 62, dx + .95, yd + .9, 66, roofCol(S.roof)); for (const px of [dx - .85, dx + .75]) so.box(px, yd + .75, 7, px + .1, yd + .85, 62, white); }
  const mS = new THREE.MeshLambertMaterial({ vertexColors: true }); mS.userData.own = 1; grp.add(so.mesh(mS));
  const mG = new THREE.MeshLambertMaterial({ color: 0xbfe0ff, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }); mG.userData.own = 1;
  const glass = gl.mesh(mG); if (glass) { glass.renderOrder = 3; grp.add(glass); }
  // skylt ovanför entrén
  if (B.sign && dr) {
    const [txt, fg, bg] = B.sign, cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, 512, 96); c.strokeStyle = OUT; c.lineWidth = 6; c.strokeRect(3, 3, 506, 90); c.fillStyle = fg; c.font = '800 50px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 256, 52, 490);
    const m = new THREE.MeshBasicMaterial({ map: f3Tex(cv) }); m.userData.own = 1; const g = new THREE.PlaneGeometry(2.6, .48); g.userData.own = 1;
    const sg = new THREE.Mesh(g, m); sg.position.set(B.x + Math.min(Math.max(dr.at, 1.4), B.w - 1.4), (top - 10) / TZ, B.y + B.d + .02); grp.add(sg);
  }
  // taklampor
  const bm = new THREE.MeshBasicMaterial({ color: 0xd8d2c4 }); bm.userData.own = 1;
  const bg = f3SGeo('wbulb', () => new THREE.SphereGeometry(.07, 10, 8)), shg = f3SGeo('wshade', () => new THREE.CylinderGeometry(.07, .2, .14, 16, 1, true));
  for (let fl = 0; fl < B.floors; fl++) for (const r of B.rooms) {
    if ((r.u1 - r.u0) * (r.v1 - r.v0) < 3 || (r.fl != null && r.fl !== fl)) continue;
    const bx = B.x + (r.u0 + r.u1) / 2, by = B.y + (r.v0 + r.v1) / 2, bz = ((fl + 1) * H - 12) / TZ;
    const b = new THREE.Mesh(bg, bm); b.position.set(bx, bz, by); grp.add(b); if (r.bare) continue;   // lampa utan kupa
    const sh = new THREE.Mesh(shg, f3Mat('#f4f1ea')); sh.position.set(bx, bz + .03, by); grp.add(sh);
  }
  // möblerna (riktiga föremål ur katalogen)
  // hus med våningsväljare (B.flNames): möblerna i en grupp per våning, så att bara våningen man är på ritas (se f3World)
  const perFloor = !!(B.oN && B.flNames), flG = [];
  let furn = new THREE.Group();
  (B.oN ? B.oN.map((L, f) => [L, f * H]) : [[B.o1, 0], [B.floors > 1 ? B.o2 : [], H]]).forEach(([list, zb], f) => {
    for (const o of list) {
      const D = OBJ[o.t]; if (!D || D.draw === 'rug' || typeof DRAW === 'undefined') continue;
      const Bd = Builder3(o); try { (DRAW[D.draw] || DRAW.counter)(Bd, o, D, D.cols[o.c % D.cols.length]); } catch (e) { tyst(e); }
      Bd.group.matrix.premultiply(new THREE.Matrix4().makeTranslation(0, zb / TZ, 0)); furn.add(Bd.group);
    }
    if (perFloor) { const g = new THREE.Group(); f3WMerge(furn, g); grp.add(g); flG.push(g); furn = new THREE.Group(); }
  });
  if (!perFloor) f3WMerge(furn, grp);
  f3WYard(B, grp);
  grp.userData = { glass: mG, bulb: bm, lit: B.lit, flG: perFloor ? flG : null, H, box: [B.x, B.y, B.x + B.w, B.y + B.d] };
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
// ---- egna modeller (js/modeller3d.js, från tools/modell3d.js): postbilen med lampor som tänds rätt ----
const F3W_LAMP_ON = { warn: '#ffa21a', sign: '#ffa52a', door: '#0b0e12', head: '#fffdf0', drl: '#f6fbff', pos: '#fffdf0', side: '#ffb030', blueL: '#4d9bff', blueR: '#4d9bff', flash: '#ffffff', tail: '#d0281f', brake: '#ff5a48', bl: '#ffc040', br: '#ffc040', roof: '#ffd060', rev: '#ffffff' };
// hjulets grupper: nav (läge och skala) → styr (runt y) → snurr (runt axeln x). Namnen hjulS<n>/hjulR<n> hittas efter kloning.
function f3WHjul(g, WH, k, sc) {
  let s = g.getObjectByName('hjulR' + k); if (s) return s;
  const W = WH[k], nav = new THREE.Group(), st = new THREE.Group(); s = new THREE.Group();
  nav.position.set(W[0] * sc[0], W[1] * sc[1], W[2] * sc[2]); nav.scale.set(sc[0], sc[1], sc[2]);
  st.name = 'hjulS' + k; st.userData.styr = W[4]; s.name = 'hjulR' + k; s.userData.r = W[3];
  nav.add(st); st.add(s); g.add(nav); g.userData.nHjul = (g.userData.nHjul || 0) + 1; return s;
}
function f3WModel(id) {
  const [mid, lackCol] = id.split('|'); // 'kropp_kombi|#c8302a': personbilens kropp i valfri lackfärg
  let M = typeof MODELS3D !== 'undefined' && MODELS3D[mid]; if (!M) return null;
  if (lackCol) M = { ...M, g: M.g.map(G => G.lk ? { ...G, c: lackCol } : G) };
  if (M.base) { const B = MODELS3D[M.base], so = M.sort; if (!B) return null; M = { ...B, g: B.g.filter(G => !G.so || G.so === so).map(G => G.lk && M.lack[G.lk] ? { ...G, c: M.lack[G.lk] } : G) }; } // samma kropp, annan lack (matbilen: bara sortens skylt)
  const raw = atob(M.b64), buf = new ArrayBuffer(raw.length), u8 = new Uint8Array(buf);
  for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i);
  // meter → spelets mått: i marken 0,72 rutor per meter (som bilderna i 2D), på höjden 40 px per meter
  const sc = [.72, 40 / TZ, .72], g = new THREE.Group(), dorrP = [];
  for (const G of M.g) {
    const pos = new Int16Array(buf, G.o, G.n * 3), nOff = G.o + G.n * 6, nor = new Int8Array(buf, nOff, G.n * 3);
    const iOff = nOff + G.n * 3 + (G.n * 3) % 2, idx = new Uint16Array(buf, iOff, G.i);
    const P = new Float32Array(G.n * 3), N = new Float32Array(G.n * 3);
    const W = G.wh != null && M.wh && M.wh[G.wh]; // hjul: i meter kring navet (snurrar och styr i en egen grupp, se f3WHjul)
    for (let i = 0; i < G.n * 3; i++) { P[i] = W ? pos[i] * M.q[i % 3] - W[i % 3] : pos[i] * M.q[i % 3] * sc[i % 3]; N[i] = nor[i] / 127; }
    if (G.lamp === 'door') dorrP.push(P);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    if (G.u != null) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf.slice(G.u, G.u + G.n * 8)), 2));
    let mat;
    if (G.t != null && M.tex) { // textur (dekaler, regskylt): urklippt och utanpå lacken
      const tx = new THREE.TextureLoader().load(M.tex[G.t]); tx.encoding = THREE.sRGBEncoding; tx.flipY = false; tx.anisotropy = 4;
      mat = new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide, alphaTest: G.cut || 0, transparent: false });
    }
    else if (G.a != null) mat = f3Mat(G.c, G.a); // rutor
    else if (G.lamp) { const off = G.lamp === 'door' || typeof shade !== 'function' ? G.c : shade(G.c, -.4); mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(off).convertSRGBToLinear() }); mat.userData = { off, on: F3W_LAMP_ON[G.lamp] || G.e }; } // släckt lampa: mörkare glas
    else if (G.lk && M.ol) { mat = new THREE.MeshPhongMaterial({ color: new THREE.Color(G.c).convertSRGBToLinear(), shininess: 60, specular: 0x3a3a3a, side: THREE.DoubleSide }); mat.userData = { lack: G.c, own: 1 }; } // lack med glans
    else mat = f3Mat(G.c);
    if (G.po) { mat = mat.userData.own || G.t != null ? mat : mat.clone(); mat.polygonOffset = true; mat.polygonOffsetFactor = -G.po; mat.polygonOffsetUnits = -G.po * 2; } // lack och dekaler vinner över delar strax innanför
    const m = new THREE.Mesh(geo, mat); if (W) { f3WHjul(g, M.wh, G.wh, sc).add(m); m.userData.hjul = 1; } if (G.drv) m.userData.drv = 1; if (G.lk && M.ol) m.userData.lack = 1; if (G.lamp) { m.userData.lamp = G.lamp; m.userData.noOl = true; } if (G.t != null || G.a != null || M.tex && !M.ol) m.userData.noOl = true; if (!W) g.add(m); // modeller med texturer (förenklade): ingen konturskal, den lyser igenom
  }
  if (dorrP.length) f3WDorrar(g, dorrP, sc);
  f3SOutline(g, 1);
  g.userData.model = id;
  return g;
}
// bussdörrar: dörröppningarna (lampsorten door) delas i dörrar längs bussen, och varje dörr får två dörrblad
// med gångjärn i ytterkanterna. Stängd: bladen är dolda (öppningen har bladens färg). Öppen: öppningen blir mörk och bladen svänger ut (f3WDorrAnim).
function f3WDorrar(g, list, sc) {
  const pts = []; for (const P of list) for (let i = 0; i < P.length; i += 3) pts.push([P[i], P[i + 1], P[i + 2]]);
  pts.sort((a, b) => a[2] - b[2]);
  const dorrar = []; let cur = null;
  for (const p of pts) { if (!cur || p[2] - cur.z1 > .25 * sc[2]) { cur = { z0: p[2], z1: p[2], y0: p[1], y1: p[1], x: 0, n: 0 }; dorrar.push(cur); } cur.z1 = p[2]; cur.y0 = Math.min(cur.y0, p[1]); cur.y1 = Math.max(cur.y1, p[1]); cur.x += p[0]; cur.n++; }
  const mat = f3Mat('#1D2830'), glas = f3Mat('#5d7488', .55);
  dorrar.forEach((D, k) => {
    const x = D.x / D.n, ut = Math.sign(x) || 1, w = (D.z1 - D.z0) / 2, h = D.y1 - D.y0, t = .035 * sc[0];
    for (const [z, dir] of [[D.z0, 1], [D.z1, -1]]) {
      const pv = new THREE.Group(); pv.position.set(x + ut * t, D.y0, z); pv.name = 'dorr' + k + (dir > 0 ? 'a' : 'b'); pv.userData.dorr = dir * ut; pv.visible = false;
      const blad = new THREE.Mesh(new THREE.BoxGeometry(t, h, w - .01), mat); blad.position.set(0, h / 2, dir * w / 2); pv.add(blad);
      const ruta = new THREE.Mesh(new THREE.BoxGeometry(t * 1.4, h * .55, (w - .01) * .7), glas); ruta.position.set(0, h * .62, dir * w / 2); ruta.userData.noOl = true; pv.add(ruta);
      g.add(pv);
    }
  });
}
// dörrbladen svänger mjukt ut när dörren öppnas och in igen när den stängs (ca en halv sekund)
function f3WDorrAnim(m, open) {
  const U = m.userData;
  if (!U.dorrar) { U.dorrar = []; m.traverse(n => { if (n.userData.dorr) U.dorrar.push(n); }); }
  if (!U.dorrar.length) return;
  const now = R.time, dt = U.dt0 != null ? Math.min(.2, Math.max(0, now - U.dt0)) : 1; U.dt0 = now;
  const mal = open ? 1 : 0; U.dv = U.dv == null ? mal : U.dv + Math.max(-dt * 2.2, Math.min(dt * 2.2, mal - U.dv));
  for (const n of U.dorrar) { n.visible = U.dv > .02; n.rotation.y = n.userData.dorr * U.dv * 1.35; }
}
// personbil: föraren syns bara när bilen kör, och smutsen gör lacken mattare och brunare (familjens bil)
function f3WPersonbil(m, o) {
  const U = m.userData, park = o.park ? 1 : 0, dirt = Math.round(Math.max(0, Math.min(1, o.dirt ?? .12)) * 10) / 10;
  if (U.pb === park + '|' + dirt) return; U.pb = park + '|' + dirt;
  m.traverse(n => {
    if (n.userData.drv) n.visible = !park;
    if (n.userData.lack && n.material.userData.lack) { n.material.color.set(n.material.userData.lack).convertSRGBToLinear().lerp(new THREE.Color('#6b5236').convertSRGBToLinear(), dirt * .45); n.material.shininess = 60 - dirt * 50; n.material.specular.setScalar(.23 * (1 - dirt * .9)); }
  });
}
// lampor på en modell: samma regler som i 2D (vehLampState i city.js)
function f3WLamps3(m, car) {
  const st = car && car.av ? { av: 1 } : typeof vehLampState === 'function' ? vehLampState(car) : {}, U = m.userData; // av: parkerad, allt släckt
  f3WDorrAnim(m, !!st.door);
  const k = (st.brake ? 1 : 0) + (st.bl ? 2 : 0) + (st.br ? 4 : 0) + (st.park ? 8 : 0) + (st.bL ? 16 : 0) + (st.bR ? 32 : 0) + (st.fl ? 64 : 0) + (st.door ? 128 : 0) + (st.av ? 256 : 0) + (st.wn ? 512 : 0); if (U.lk === k) return; U.lk = k;
  for (const n of U.lamps || (U.lamps = (() => { const a = []; m.traverse(x => { if (x.userData.lamp) a.push(x); }); return a; })())) {
    const L = n.userData.lamp, on = st.av ? false : typeof vehLampOn === 'function' ? vehLampOn(L, st) : L === 'head' || L === 'tail';
    const col = on ? (L === 'tail' && st.brake ? F3W_LAMP_ON.brake : n.material.userData.on) : n.material.userData.off;
    n.material.color.set(col).convertSRGBToLinear();
  }
}
function f3WVehicle(key) {
  let t = F3W.tpl.get(key); if (!t) { t = key.startsWith('M:') ? f3WModel(key.slice(2)) : key.startsWith('T:') ? f3WTruck(key.slice(2)) : f3WCar(key.slice(2)); F3W.tpl.set(key, t); }
  const arr = F3W.pool.get(key) || []; F3W.pool.set(key, arr);
  let m = arr.find(x => !x.userData.used);
  if (!m) { m = t.clone(); m.traverse(n => { if (n.userData.lamp || n.userData.lack) { const om = n.material; n.material = om.clone(); n.material.userData = om.userData; } }); arr.push(m); F3.scene.add(m); }
  m.userData.used = true; m.visible = true; return m;
}

// ---- varje bild ------------------------------------------------------------------------------------
function f3World(px, py) {
  if (typeof cityFresh !== 'function' || typeof neighborPrims !== 'function') return;
  cityFresh();
  // stadens fasta delar: mark, träd och lyktor (görs om när stan eller årstiden ändras)
  const key = cityC.key + '|' + seasonOf()[0];
  const tmp = []; try { neighborPrims(tmp); } catch (e) { tyst(e); }
  if (F3W.key !== key || F3W.static !== cityC.prims) {
    F3W.key = key; F3W.static = cityC.prims; F3W.statSet = new Set(cityC.prims || []);
    if (F3W.groundMesh) { F3.scene.remove(F3W.groundMesh); f3Dispose(F3W.groundMesh); }
    F3W.groundMesh = f3WGround(); F3.scene.add(F3W.groundMesh);
    const rec = f3WRecord((cityC.prims || []).filter(p => !p.bld), ['tree', 'lamp', 'carDraw', 'drawBox', 'roof']);
    f3WBoxes(rec.filter(r => r[0] === 'drawBox'), rec.filter(r => r[0] === 'roof'));
    f3WTrees(rec.filter(r => r[0] === 'tree').map(r => ({ x: r[1], y: r[2], s: r[3] ?? 1, k: r[4] || 0 })));
    f3WLamps(rec.filter(r => r[0] === 'lamp').map(r => ({ x: r[1], y: r[2] })));
    F3W.parked = rec.filter(r => r[0] === 'carDraw');
  }
  // byggnaderna (byggnader.js): bygg en per bild när man kommer nära, och tänd fönstren på kvällen
  if (typeof bldAll === 'function') {
    const Bs = bldAll();
    if (F3W.bver !== BLD.ver) { for (const e of F3W.houses.values()) if (e.g) { F3.scene.remove(e.g); f3Dispose(e.g); } F3W.houses = new Map(); F3W.bver = BLD.ver; for (const B of Bs) F3W.houses.set(B.id, { B, g: null, cx: B.x + B.w / 2, cy: B.y + B.d / 2, r: Math.hypot(B.w, B.d) / 2 }); }
    let built = false; const night = typeof glow === 'function' ? glow() : darkness() > .25;
    for (const e of F3W.houses.values()) {
      const dist = Math.hypot(e.cx - px, e.cy - py) - e.r;
      if (!e.g && !built && dist < 34) { built = true; try { e.g = f3WBuilding(e.B); F3.scene.add(e.g); } catch (er) { console.warn('f3WBuilding', e.B.id, er); e.g = new THREE.Group(); } }
      if (!e.g) continue;
      e.g.visible = dist < 42;
      const U = e.g.userData;
      if (U.flG) {   // inne i huset: bara våningen man står på. Utanför: alla (de syns genom fönstren)
        const [x0, y0, x1, y1] = U.box, ins = px > x0 && px < x1 && py > y0 && py < y1;
        const f = ins ? clamp(Math.floor(F3.cam.position.y * TZ / U.H), 0, U.flG.length - 1) : -1;
        U.flG.forEach((g, k) => { g.visible = f < 0 || k === f; });
      }
      if (!U.glass) continue;
      const lit = !night || (U.lit ? U.lit() : true), st = !night ? 0 : lit ? 1 : 2;
      if (U.st !== st) { U.st = st; U.glass.color.set(st === 1 ? 0xffd98a : st === 2 ? 0x3a4468 : 0xbfe0ff).convertSRGBToLinear(); U.glass.opacity = st === 0 ? .3 : st === 1 ? .55 : .6; U.bulb.color.set(st === 1 ? 0xfff0b8 : 0xd8d2c4); }
    }
  }
  // lyktorna lyser när det är mörkt
  if (F3W.lampMat) F3W.lampMat.color.set(darkness() > .2 ? 0xffe9a8 : 0xf4f1ea);
  // fordon: trafiken i stan, bilar framför huset och familjens bil
  const near = [px - 40, py - 40, px + 40, py + 40], dyn = tmp.filter(p => !F3W.statSet.has(p));
  try { carPrims(dyn); } catch (e) { tyst(e); }
  const all = f3WRecord(dyn, ['carDraw', 'truckDraw', 'vehDraw'].concat(typeof F3F_NAMES !== 'undefined' ? F3F_NAMES : []), near);
  const rec = all.filter(r => r[0] === 'carDraw' || r[0] === 'truckDraw' || r[0] === 'vehDraw').concat(F3W.parked || []);
  if (typeof f3Folk === 'function') try { f3Folk(all, px, py); } catch (e) { console.warn('f3Folk', e); }
  for (const car of (typeof CARS !== 'undefined' ? CARS : [])) if (car.kind === 'bus') rec.push(['vehDraw', car.x, 16, false, 1, 'skolbuss']);
  for (const arr of F3W.pool.values()) for (const m of arr) { m.userData.used = false; m.visible = false; }
  for (const r of rec) {
    let key, x = r[1], y = r[2], dir;
    if (r[0] === 'carDraw') { const LB = typeof carLackFor === 'function' && typeof MODELS3D !== 'undefined' ? carLackFor(r[4]) : null; key = LB && MODELS3D[LB.kropp] ? 'M:' + LB.kropp + '|' + LB.lack : (typeof MODELS3D !== 'undefined' && MODELS3D[r[4]] ? 'M:' : 'C:') + r[4]; const f = r[5] ? -1 : 1; dir = r[3] ? [0, f] : [f, 0]; }
    else if (r[0] === 'truckDraw') { { const mid = r[3] === 'mat' && typeof matSort === 'function' ? matSort(r[6] && r[6].food) : { glass: 'glassbil', brand: 'brandbil', bargning: 'bargning' }[r[3]]; key = mid && typeof MODELS3D !== 'undefined' && MODELS3D[mid] ? 'M:' + mid : 'T:' + r[3]; } dir = [r[4] ? -1 : 1, 0]; }
    else { key = (typeof MODELS3D !== 'undefined' && MODELS3D[r[5]] ? 'M:' : 'T:') + r[5]; const d = r[4] < 0 ? -1 : 1; dir = r[3] ? [0, d] : [d, 0]; }
    if (Math.abs(x - px) > 40 || Math.abs(y - py) > 40) continue;
    // fordon i trafiken: mjuk sväng (vehTurn), hjul som snurrar och styr, krängning och avgaser (fordonfx.js)
    const tc = r[0] === 'carDraw' ? r[7] && r[7].car : r[0] === 'vehDraw' && r[6] && r[6].L ? r[6] : null, T = tc && typeof vehTurn === 'function' ? vehTurn(tc) : null;
    if (T) dir = T.dir;
    const m = f3WVehicle(key); m.position.set(x, 0, y); m.rotation.order = 'YXZ'; m.rotation.set(0, Math.atan2(dir[0], dir[1]), 0);
    if (typeof f3VehAnim === 'function') f3VehAnim(m, x, y, dir, tc, T, key);
    if (r[0] === 'carDraw' && key.includes('|')) f3WPersonbil(m, r[7] || {});
    if (key.startsWith('M:')) f3WLamps3(m, r[0] === 'carDraw' ? (r[7] && r[7].park ? { av: 1 } : tc ? (r[4] === 'polis' || r[4] === 'ambulans' ? Object.assign({}, tc, { pol: 1, siren: r[6] }) : tc) : { siren: r[6], pol: 1 }) : r[0] === 'truckDraw' ? (r[3] === 'brand' ? { siren: r[5], pol: 1 } : r[3] === 'mat' ? { av: 1 } : {}) : r[6]);
    // bärgningsbilen: den bärgade bilen står på flaket
    if (r[0] === 'truckDraw' && r[3] === 'bargning' && r[6] && r[6].carry) {
      const LB = typeof carLackFor === 'function' ? carLackFor(r[6].carry) : null, ck = LB && MODELS3D[LB.kropp] ? 'M:' + LB.kropp + '|' + LB.lack : 'C:' + r[6].carry, cm = f3WVehicle(ck);
      cm.position.set(x - .7 * dir[0], 1.2 * .9 * 40 / TZ, y - .7 * dir[1]); cm.rotation.set(0, Math.atan2(dir[0], dir[1]), 0); if (ck.includes('|')) f3WPersonbil(cm, { park: 1, dirt: .5 }); if (ck.startsWith('M:')) f3WLamps3(cm, { av: 1 });
    }
    const sb = m.userData.hasSiren === false ? null : m.getObjectByName('siren'); m.userData.hasSiren = !!sb; if (sb) sb.children.forEach(ch => { ch.visible = (Math.floor(R.time * 4) % 2 === 0) === (ch.userData.siren > 0); });
  }
}
