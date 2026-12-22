/* Liv_Sim 2 – Bygglägets 3D-vy: ett dockskåp snett ovanifrån. Samma datamodell som 2D-ritningen (G.lot och
   G.objs): golv, väggar, dörrar och fönster byggs här, möblerna med Builder3 och DRAW som i förstapersonsvyn.
   Väggar som står mellan kameran och husets mitt sänks (eller göms helt), så man ser in.
   Ett finger snurrar, nyp zoomar, två fingrar flyttar. three.js laddas via f3Load (fp3d.js). */
'use strict';

const B3 = {
  R: null, scene: null, cam: null, root: null, cv: null, dirty: true, raf: 0, walls: [], objs: [], ghost: null, hook: null,
  orb: { th: -.7, ph: .85, d: 16, tx: W / 2, ty: 0, tz: LOT_H / 2 },
  cut: 'auto',          // auto = sänk väggar mot kameran, low = alla låga, up = alla hela
  ptr: new Map(), g0: null
};
const B3_CUT = [['auto', 'Väggar: snitt'], ['low', 'Väggar: låga'], ['up', 'Väggar: hela']];
const B3_WH = WALL_H / TZ, B3_T = .07;

function b3Show(on) {
  const box = $('#bygg'); if (!box) return;
  const c2 = box.querySelector('canvas:not(.b3)');
  if (!on) { if (B3.cv) B3.cv.hidden = true; if (c2) c2.hidden = false; cancelAnimationFrame(B3.raf); B3.raf = 0; return; }
  if (c2) c2.hidden = true;
  if (!F3.ready) {
    if (F3.failed) { toast('3D gick inte att starta på den här enheten.', '⚠️'); BL.view = '2d'; blUi(); return; }
    f3Load(); toast('Laddar 3D …', '🧱');
    const wait = () => { if (!BL.on || BL.view !== '3d') return; if (F3.ready) b3Show(true); else if (F3.failed) b3Show(true); else setTimeout(wait, 150); };
    setTimeout(wait, 150); return;
  }
  if (!B3.cv || !box.contains(B3.cv)) b3Init(box);
  B3.cv.hidden = false; B3.dirty = true; b3Build(); b3Fit(); b3Loop();
}
function b3Init(box) {
  const cv = document.createElement('canvas'); cv.className = 'b3'; box.insertBefore(cv, box.firstChild); B3.cv = cv;
  if (B3.R) { b3Release(); try { B3.R.dispose(); } catch (e) { tyst(e); } }
  B3.R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); B3.R.outputEncoding = THREE.sRGBEncoding;
  B3.R.setClearColor(0xe9ecf3, 1);
  const sc = B3.scene = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0xcfc4b4, .95));
  const sun = new THREE.DirectionalLight(0xfff4e0, .55); sun.position.set(-6, 12, 4); sc.add(sun);
  B3.cam = new THREE.PerspectiveCamera(40, 1, .1, 200);
  B3.root = new THREE.Group(); sc.add(B3.root);
  b3Wire(cv);
  new ResizeObserver(() => { B3.dirty = true; }).observe(cv);
}
// stäng: släpp WebGL-sammanhanget
// delade material, geometrier och texturer (från fp3d) får en dispose-lyssnare av varje renderare, och den håller kvar
// renderaren och hela byggrutan. Innan renderaren släpps skickas dispose till dem: alla renderare släpper sina kopior
// (de laddas upp igen vid nästa användning) och lyssnarna försvinner.
function b3Release() {
  if (!B3.scene) return; const seen = new Set();
  const rel = x => { if (!x || seen.has(x) || (x.userData && x.userData.own)) return; seen.add(x); try { x.dispatchEvent({ type: 'dispose' }); } catch (e) { tyst(e); } };
  B3.scene.traverse(n => { for (const m of n.material ? (Array.isArray(n.material) ? n.material : [n.material]) : []) { rel(m); for (const k of ['map', 'normalMap', 'alphaMap', 'emissiveMap']) rel(m[k]); } rel(n.geometry); });
}
function b3Free() { cancelAnimationFrame(B3.raf); B3.raf = 0; b3Release(); if (B3.root) { b3Clear(); } if (B3.R) { try { B3.R.dispose(); B3.R.forceContextLoss(); } catch (e) { tyst(e); } } B3.R = null; B3.cv = null; B3.scene = null; }
function b3Clear() { const R0 = B3.root; while (R0.children.length) { const n = R0.children.pop(); f3Dispose(n); } B3.walls = []; B3.objs = []; B3.ghost = null; B3.sel = null; }

// ---- bygg scenen från G.lot -------------------------------------------------------------------------------
function b3Build() {
  if (!B3.root || !G) return;
  b3Clear();
  const top = LV, N = levelsN();
  for (let l = 0; l <= Math.min(top, N - 1); l++) {
    const grp = new THREE.Group(); grp.position.y = l * B3_WH; B3.root.add(grp);
    withLv(l, () => b3Level(grp, l, l === top));
  }
  // möblerna på de synliga våningarna
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || o.hidden || (o.lv | 0) > top) continue;
    const B = Builder3(o); try { (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[(o.c || 0) % D.cols.length]); } catch (e) { tyst(e); }
    if (o.lv) B.group.matrix.elements[13] = o.lv * B3_WH;
    B.group.userData.oid = o.id; B3.root.add(B.group); B3.objs.push(B.group);
  }
  b3SelBox();
  B3.dirty = true;
}
// grön ram runt det valda föremålet (pulserar i b3Loop)
function b3SelBox() {
  B3.sel = null; const S = BL.sel; if (!S || (S.k !== 'mob' && S.k !== 'obj')) return;
  const g = B3.objs.find(q => q.userData.oid === S.id); if (!g) return;
  B3.root.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(g); if (bx.isEmpty()) return;
  const sz = bx.getSize(new THREE.Vector3()).addScalar(.12), ct = bx.getCenter(new THREE.Vector3());
  const geo = new THREE.BoxGeometry(sz.x, sz.y, sz.z); geo.userData.own = 1;
  const mat = new THREE.MeshBasicMaterial({ color: 0x2ee6a8, transparent: true, opacity: .35, depthWrite: false, depthTest: false }); mat.userData.own = 1;
  const box = new THREE.Mesh(geo, mat); box.position.copy(ct); box.renderOrder = 6;
  const eg = new THREE.EdgesGeometry(geo); eg.userData.own = 1; const lm = new THREE.LineBasicMaterial({ color: 0x00c98a, depthTest: false }); lm.userData.own = 1;
  box.add(new THREE.LineSegments(eg, lm)); B3.root.add(box); B3.sel = { box, base: ct.clone(), mat };
}
// flytta möbelns 3D-modell (och ramen) medan fingret drar, utan att bygga om scenen
function b3Shift(id, dx, dz) {
  const g = B3.objs.find(q => q.userData.oid === id); if (!g) return;
  if (g.userData.b12 == null) { g.userData.b12 = g.matrix.elements[12]; g.userData.b14 = g.matrix.elements[14]; }
  g.matrix.elements[12] = g.userData.b12 + dx; g.matrix.elements[14] = g.userData.b14 + dz; g.matrixWorldNeedsUpdate = true;
  if (B3.sel) B3.sel.box.position.set(B3.sel.base.x + dx, B3.sel.base.y, B3.sel.base.z + dz);
  B3.dirty = true;
}
function b3Level(grp, lv, cur) {
  // golvet: en textur med rutornas färger (gräs runt huset på bottenvåningen)
  const hole = lv && typeof stairHoles === 'function' ? stairHoles(lv) : new Set(); // trapphål från våningen under
  const PX = 32, cv = document.createElement('canvas'); cv.width = W * PX; cv.height = (LOT_H + 1) * PX; const c = cv.getContext('2d');
  for (let y = 0; y <= LOT_H; y++) for (let x = 0; x < W; x++) {
    const f = y < LOT_H ? G.lot.floor[y][x] : -2;
    if (lv && (f < 0 || hole.has(y * W + x))) continue;
    c.fillStyle = floorCol(x, y) || '#8fcf6a'; c.fillRect(x * PX, y * PX, PX, PX);
    if (f >= 0) { c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; c.strokeRect(x * PX + .5, y * PX + .5, PX - 1, PX - 1); }
  }
  const tex = f3Tex(cv), fm = new THREE.MeshLambertMaterial(lv ? { map: tex, transparent: true, alphaTest: .5, side: THREE.DoubleSide } : { map: tex }); fm.userData.own = 1;
  const fg = new THREE.PlaneGeometry(W, LOT_H + 1); fg.userData.own = 1; fg.rotateX(-Math.PI / 2);
  const fl = new THREE.Mesh(fg, fm); fl.position.set(W / 2, lv ? .02 : 0, (LOT_H + 1) / 2); grp.add(fl);
  if (lv) { // golvets kant syns som en tjock skiva
    const ed = f3Mat('#e8e2d6');
    for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (G.lot.floor[y][x] >= 0 && !hole.has(y * W + x)) { const m = new THREE.Mesh(f3Box(1, .08, 1), ed); m.position.set(x + .5, -.03, y + .5); grp.add(m); }
  }
  // väggar: varje bit är en grupp från golvet och upp, så att den kan sänkas med scale.y
  const ext = EXTERIOR[G.lot.ext % EXTERIOR.length], cream = '#f7f1e6';
  const side = (x, y, w, m) => roomAt(x + .5, y + .5) > 0 ? PAINTS[wallSide(w, m) % PAINTS.length].c : ext;
  for (let y = 0; y <= LOT_H; y++) for (let x = 0; x <= W; x++) for (const k of ['h', 'v']) {
    const w = wallAt(k, x, y); if (!w) continue;
    const cP = side(x, y, w), cM = k === 'h' ? side(x, y - 1, w, 1) : side(x - 1, y, w, 1);
    const g = new THREE.Group(); g.position.set(k === 'h' ? x : x, 0, k === 'h' ? y : y); grp.add(g);
    const piece = (a0, a1, z0, z1, cp = cP, cm = cM, t = B3_T) => {
      const len = a1 - a0, h = z1 - z0, mats = k === 'h' ? [f3Mat(shade(cp, -.05)), f3Mat(shade(cp, -.05)), f3Mat(cream), f3Mat(cream), f3Mat(cp), f3Mat(cm)] : [f3Mat(cp), f3Mat(cm), f3Mat(cream), f3Mat(cream), f3Mat(shade(cp, -.05)), f3Mat(shade(cp, -.05))];
      const m = new THREE.Mesh(k === 'h' ? f3Box(len, h, t * 2) : f3Box(t * 2, h, len), mats);
      m.position.set(k === 'h' ? a0 + len / 2 : 0, z0 + h / 2, k === 'h' ? 0 : a0 + len / 2); g.add(m);
    };
    const H = B3_WH;
    if (w[0] === 2) { piece(0, .15, 0, H); piece(.85, 1, 0, H); piece(.15, .85, H * .78, H); const d = f3Mat('#c98d5a'); const m = new THREE.Mesh(k === 'h' ? f3Box(.7, H * .78, .03) : f3Box(.03, H * .78, .7), d); m.position.set(k === 'h' ? .5 : 0, H * .39, k === 'h' ? 0 : .5); m.material = d; g.add(m); }
    else if (w[0] === 3) { piece(0, .2, 0, H); piece(.8, 1, 0, H); piece(.2, .8, 0, H * .38); piece(.2, .8, H * .75, H); const gl = new THREE.Mesh(k === 'h' ? f3Box(.6, H * .37, .01) : f3Box(.01, H * .37, .6), f3Mat('#bfe0ff', .35)); gl.position.set(k === 'h' ? .5 : 0, H * .565, k === 'h' ? 0 : .5); g.add(gl); }
    else piece(0, 1, 0, H);
    B3.walls.push({ g, k, x, y, lv, cur });
  }
}

// ---- väggsnitt: sänk väggarna mellan kameran och husets mitt ---------------------------------------------
function b3Cut() {
  const O = B3.orb, cx = Math.sin(O.th), cz = Math.cos(O.th);   // kamerans riktning från mitten (vågrätt)
  for (const w of B3.walls) {
    let low = !w.cur;
    if (w.cur) {
      if (B3.walk || B3.roofOn) low = false;   // Gå runt och takvisning: hela väggar
      else if (B3.cut === 'low') low = true;
      else if (B3.cut === 'auto') {
        const mx = w.k === 'h' ? w.x + .5 : w.x, mz = w.k === 'h' ? w.y : w.y + .5;
        // väggen står på kamerans sida om mitten och vänder sig ungefär mot kameran
        const dx = mx - O.tx, dz = mz - O.tz, face = w.k === 'h' ? Math.abs(cz) : Math.abs(cx);
        low = dx * cx + dz * cz > -.3 && face > .3;
      }
    } else low = true;
    w.g.scale.y = (low ? .2 : 1) * (w.grow ?? 1);   // grow: nya väggar växer upp (byggytor.js)
  }
}

// ---- kamera och rendering ---------------------------------------------------------------------------------
function b3Fit() {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (G.lot.floor[y][x] >= 0) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  if (x0 > x1) { x0 = 0; y0 = 0; x1 = W; y1 = LOT_H; }
  const O = B3.orb; O.tx = (x0 + x1) / 2; O.tz = (y0 + y1) / 2; O.ty = LV * B3_WH; const a = B3.cv && B3.cv.clientHeight ? B3.cv.clientWidth / B3.cv.clientHeight : 1; O.d = clamp(((x1 - x0 + y1 - y0) * .72 + 1) / (2 * Math.tan(20 * Math.PI / 180) * Math.min(1, a)), 6, 60); O.th = -.7; O.ph = .85; B3.dirty = true;
}
function b3Loop() {
  cancelAnimationFrame(B3.raf);
  const tick = () => {
    if (!BL.on || BL.view !== '3d' || !B3.R) { B3.raf = 0; return; }
    B3.raf = requestAnimationFrame(tick);
    if (B3.sel) { B3.sel.mat.opacity = .32 + .18 * Math.sin(performance.now() / 220); B3.dirty = true; }
    if (B3.walk && typeof b3WalkStep === 'function') b3WalkStep();   // Gå runt (bygggarunt.js)
    if (!B3.dirty) return; B3.dirty = false;
    const cv = B3.cv, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    B3.R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); B3.R.setSize(w, h, false);
    const O = B3.orb, cam = B3.cam; cam.aspect = w / h; cam.updateProjectionMatrix();
    // målet lite uppåt på skärmen, så att huset inte hamnar under verktygen
    cam.position.set(O.tx + Math.sin(O.th) * Math.cos(O.ph) * O.d, O.ty + Math.sin(O.ph) * O.d, O.tz + Math.cos(O.th) * Math.cos(O.ph) * O.d);
    cam.lookAt(O.tx, O.ty, O.tz); cam.setViewOffset(w, h, 0, h * .12, w, h);
    b3Cut(); B3.R.render(B3.scene, cam);
  };
  B3.raf = requestAnimationFrame(tick);
}
function b3Wire(cv) {
  const P = B3.ptr;
  cv.style.touchAction = 'none';
  cv.addEventListener('wheel', e => { e.preventDefault(); B3.orb.d = clamp(B3.orb.d * (e.deltaY > 0 ? 1.12 : 1 / 1.12), 3, 70); B3.dirty = true; }, { passive: false });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]);
    const pts = [...P.values()];
    B3.tap = pts.length === 1 ? { x: e.clientX, y: e.clientY } : null;
    if (pts.length === 1 && e.button === 0 && typeof bmDown3 === 'function') { const h = bmDown3(e); if (h) { B3.hook = { ...h, x: e.clientX, y: e.clientY, moved: false }; B3.g0 = null; return; } }
    if (B3.hook) { b3Ghost(null); B3.hook = null; }
    B3.g0 = { orb: { ...B3.orb }, pts: pts.map(p => p.slice()), btn: e.button };
  });
  cv.addEventListener('pointermove', e => {
    const H = B3.hook; if (H && P.has(e.pointerId)) { if (!H.moved && Math.hypot(e.clientX - H.x, e.clientY - H.y) < 7) return; if (!H.moved) blBusy(true); H.moved = true; H.move(e); B3.dirty = true; return; }
    if (!P.has(e.pointerId) || !B3.g0) return; P.set(e.pointerId, [e.clientX, e.clientY]);
    const g = B3.g0, O = B3.orb, pts = [...P.values()];
    if (pts.length === 1 && g.pts.length === 1) {
      const dx = pts[0][0] - g.pts[0][0], dy = pts[0][1] - g.pts[0][1];
      if (g.btn === 2 || g.btn === 1) b3Pan(g, dx, dy);
      else { O.th = g.orb.th - dx * .008; O.ph = B3.walk ? clamp(g.orb.ph + dy * .004, -.7, .9) : clamp(g.orb.ph + dy * .006, .2, 1.45); }
    } else if (pts.length >= 2 && g.pts.length >= 2) {
      const d0 = Math.hypot(g.pts[0][0] - g.pts[1][0], g.pts[0][1] - g.pts[1][1]) || 1, d1 = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) || 1;
      O.d = clamp(g.orb.d * d0 / d1, 3, 70);
      const m0 = [(g.pts[0][0] + g.pts[1][0]) / 2, (g.pts[0][1] + g.pts[1][1]) / 2], m1 = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2];
      b3Pan({ ...g, orb: { ...g.orb, d: O.d } }, m1[0] - m0[0], m1[1] - m0[1]);
    }
    B3.dirty = true;
  });
  const up = e => { const H = B3.hook; if (H) { blBusy(false); B3.hook = null; P.delete(e.pointerId); if (e.type !== 'pointercancel') H.end(e, H.moved); else b3Ghost(null); B3.dirty = true; return; }
    const tp = B3.tap; B3.tap = null;
    if (tp && e.type === 'pointerup' && P.size === 1 && Math.hypot(e.clientX - tp.x, e.clientY - tp.y) < 7 && (BL.tab === 'mobler' || BL.tab === 'bygg') && typeof bmTap3 === 'function') { P.delete(e.pointerId); B3.g0 = null; bmTap3(e); return; }
    P.delete(e.pointerId); const pts = [...P.values()]; B3.g0 = pts.length ? { orb: { ...B3.orb }, pts: pts.map(p => p.slice()), btn: 0 } : null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
// stråle från fingret: punkten på våningens golv (rutor) och möbeln som träffas
function b3Ray(e) {
  if (!B3.cam || !B3.cv) return null;
  const r = B3.cv.getBoundingClientRect(), nd = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); B3.cam.updateMatrixWorld(); rc.setFromCamera(nd, B3.cam);
  B3.root.updateMatrixWorld(true);
  let oid = null; const hit = rc.intersectObjects(B3.objs, true)[0];
  if (hit) { let n = hit.object; while (n && n.userData.oid == null) n = n.parent; if (n) oid = n.userData.oid; }
  const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -viewLv() * B3_WH), p = new THREE.Vector3();
  if (!rc.ray.intersectPlane(pl, p)) return oid != null ? { w: [0, 0], oid } : null;
  return { w: [p.x, p.z], oid };
}
// grön/röd ruta under en möbel som flyttas eller ställs ut
function b3Ghost(g) {
  if (B3.ghost) { B3.root.remove(B3.ghost); B3.ghost.geometry.dispose(); B3.ghost.material.dispose(); B3.ghost = null; }
  if (!g) { B3.dirty = true; return; }
  const D = OBJ[g.t], [w, d] = g.r & 1 ? [D.d, D.w] : [D.w, D.d];
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, .06, d), new THREE.MeshBasicMaterial({ color: !g.ok ? 0xe2553f : g.use === false ? 0xf2b43f : 0x5fbf6f, transparent: true, opacity: .55, depthWrite: false }));
  m.position.set(g.x + w / 2, viewLv() * B3_WH + .05, g.y + d / 2); m.renderOrder = 5; B3.root.add(m); B3.ghost = m; B3.dirty = true;
}
// panorera: flytta målet i markplanet, lika mycket som fingrarna rört sig
function b3Pan(g, dx, dy) {
  const O = B3.orb, k = g.orb.d * .0016, c = Math.cos(O.th), s = Math.sin(O.th), ky = k / Math.max(.35, Math.sin(O.ph));
  O.tx = clamp(g.orb.tx - dx * k * c - dy * ky * s, -2, W + 2);
  O.tz = clamp(g.orb.tz + dx * k * s - dy * ky * c, -2, LOT_H + 3);
}

// ---- kopplingar till byggläget ------------------------------------------------------------------------------
{ const _a = blAfter; blAfter = function () { const r = _a.apply(this, arguments); if (BL.view === '3d' && B3.root) { B3.orb.ty = viewLv() * B3_WH; b3Build(); } return r; }; }
{ const _c = blClose; blClose = function () { const r = _c.apply(this, arguments); if (!BL.on) { b3Free(); } return r; }; }
{ const _o = blOpen; blOpen = function () { const r = _o.apply(this, arguments); if (BL.on && BL.view === '3d') b3Show(true); return r; }; }
for (const n of ['b3Build', 'b3Fit']) { const f = window[n]; window[n] = function () { const a = arguments, t = this; return G && G.lot ? withLv(viewLv(), () => f.apply(t, a)) : f.apply(t, a); }; }
