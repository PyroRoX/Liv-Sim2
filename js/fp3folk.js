/* Liv_Sim 2 – gatulivet i 3D.
 *
 * Folket ute i stan (joggare, barnvagnar, hundar med koppel, cyklister, lekande barn, kvällsflanörer,
 * grannar på trappan …) ritas i 2D med person(), dogDraw(), strollerDraw() och bikeDraw().
 * Förstapersonsvyn (fp3world.js) spelar in de anropen och här blir varje anrop en enkel
 * 3D-figur med samma färger, riktning, storlek och gångrörelse. Figurerna återanvänds bild för bild.
 */
'use strict';
const F3F_NAMES = ['person', 'dogDraw', 'strollerDraw', 'bikeDraw', 'drawBox', 'f3Mark'];
F3W_TF.person = F3W_TF.dogDraw = F3W_TF.strollerDraw = F3W_TF.bikeDraw = 1;
// hund och barnvagn lämnar en punkt för handen; i 3D blir det en markör så att koppel och handtag kan kopplas ihop
F3W_RET.dogDraw = (...a) => { const r = [0, 0]; r.f3 = 'dog'; r.a = a; return r; };
F3W_RET.strollerDraw = (...a) => { const r = [0, 0]; r.f3 = 'vagn'; r.a = a; return r; };
const F3F = { ready: false, P: {}, stat: [] };

function f3FInit() {
  if (F3F.ready) return; F3F.ready = true;
  const G = F3F.g = {};
  G.head = new THREE.SphereGeometry(7.5, 14, 10);
  G.hair = new THREE.SphereGeometry(8.1, 14, 8, 0, Math.PI * 2, 0, Math.PI * .55);
  G.eye = new THREE.SphereGeometry(1.1, 6, 4);
  G.dogHead = new THREE.SphereGeometry(4.6, 10, 8);
  G.wheel = new THREE.TorusGeometry(1, .14, 6, 18);
  G.hood = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true, 0, Math.PI / 2);
  for (const k in G) G[k].userData.own = 0;
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 6), 3));
  F3F.leash = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2233 })); F3F.leash.frustumCulled = false; F3.scene.add(F3F.leash);
}
const f3FMat = col => { const m = new THREE.MeshLambertMaterial({ color: new THREE.Color().setStyle(col).convertSRGBToLinear() }); m.userData.own = 1; m.userData.col = col; return m; };
const f3FSet = (m, col) => { if (m.userData.col !== col) { m.userData.col = col; m.color.setStyle(col).convertSRGBToLinear(); } };
// del med vridpunkt upptill (ben och armar): lådan hänger nedåt från gruppens origo
function f3FLimb(w, h, d, mat) { const g = new THREE.Group(), m = new THREE.Mesh(f3Box(w, h, d), mat); m.position.y = -h / 2; g.add(m); g.userData.len = h; return g; }

// ---- människa (mått i z-enheter för en vuxen; hela figuren skalas). Proportionerna följer de nya figurerna
// (figur.js, en vuxen man: höften 32, axlarna 50, huvudet en ellipsoid med mitten vid 62) ---------------
function f3FPed() {
  const M = { cloth: f3FMat('#e2553f'), sleeve: f3FMat('#c84a36'), pants: f3FMat('#3b3b48'), skin: f3FMat('#f2c6a0'), hair: f3FMat('#3b2a20'), eye: f3Mat('#2a2233'), shoe: f3Mat('#2a2a33') };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const e = { root, body, M, legs: [], arms: [] };
  for (const sd of [-1, 1]) {
    const L = f3FLimb(6, 31, 6.2, M.pants); L.position.set(sd * 3.6, 32.4, 0); body.add(L); e.legs.push(L);
    const sh = new THREE.Mesh(f3Box(6, 2.8, 8.6), M.shoe); sh.position.set(0, -31 + 1.4, 1.5); L.add(sh);
  }
  const torso = new THREE.Mesh(f3Box(16.6, 20.5, 9.6), M.cloth); torso.position.y = 32.4 + 10.25; body.add(torso);
  const neck = new THREE.Mesh(f3Box(3, 4, 3), M.skin); neck.position.y = 54.5; body.add(neck);
  for (const sd of [-1, 1]) {
    const A = f3FLimb(4.6, 17.8, 4.8, M.sleeve); A.position.set(sd * 10.6, 50.5, 0); body.add(A); e.arms.push(A);
    const h = new THREE.Mesh(f3Box(4.2, 4, 4.2), M.skin); h.position.y = -17.8 - 1.8; A.add(h); A.userData.hand = h;
  }
  const head = new THREE.Group(); head.position.y = 62.6; head.scale.set(.68, .93, .78); body.add(head); e.head = head;
  head.add(new THREE.Mesh(F3F.g.head, M.skin));
  const hair = new THREE.Mesh(F3F.g.hair, M.hair); hair.position.set(0, .6, -.9); hair.rotation.x = -.25; head.add(hair);
  for (const sd of [-1, 1]) { const ey = new THREE.Mesh(F3F.g.eye, M.eye); ey.position.set(sd * 2.6, .8, 7); head.add(ey); }
  f3SOutline(root, 1);
  e.blob = new THREE.Mesh(F3.blobGeo, F3.blobMat); F3.scene.add(e.blob); F3.scene.add(root);
  return e;
}
const f3FPedLook = (k, opt) => {
  const jog = !!opt.jog;
  const cloth = opt.cloth || ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6', '#ff7eb6', '#3b3b48', '#2f8f83'][k % 8];
  return { cloth, skin: opt.skin || SKINS[k % 6], hair: opt.hair || HAIRC[(k * 3) % 8], pants: opt.pants || (jog ? '#2e2e36' : ['#3b3b48', '#3b4f8a', '#5c4a3b', '#3b3b48'][k % 4]) };
};
function f3FTake(key, make) { const P = F3F.P[key] || (F3F.P[key] = { list: [], n: 0 }); let e = P.list[P.n++]; if (!e) { e = make(); P.list.push(e); } e.root.visible = true; if (e.blob) e.blob.visible = true; return e; }

// en figur: x, y i rutor, z lyft (z-enheter), riktning, skala och pose
function f3FPose(e, x, y, z, yaw, S, t, k, opt) {
  const L = f3FPedLook(k, opt);
  f3FSet(e.M.cloth, L.cloth); f3FSet(e.M.sleeve, shade(L.cloth, -.08)); f3FSet(e.M.pants, L.pants); f3FSet(e.M.skin, L.skin); f3FSet(e.M.hair, L.hair);
  const R0 = e.root; R0.scale.setScalar(S / 1.9 / TZ); R0.position.set(x, z / TZ, y); R0.rotation.set(0, yaw, 0);
  const walk = !!opt.walk || !!opt.jog, jog = !!opt.jog, ph = t * (jog ? 11 : 8) + k, sw = walk ? Math.sin(ph) : 0;
  let bob = walk ? Math.abs(Math.sin(ph)) * (jog ? 2.6 : 1.2) * 1.2 : 0;
  if (opt.dance) bob = Math.abs(Math.sin(t * 6 + k)) * 5;
  e.body.position.y = bob; e.body.rotation.x = jog ? .18 : opt.wob ? Math.sin(t * 2 + k) * .06 : 0; e.body.rotation.z = opt.wob ? Math.sin(t * 1.6 + k) * .1 : 0;
  // sittande (cykeln): låren framåt, knäna böjs med trampet
  if (opt.ground) { e.body.position.y = bob - 28.4; e.legs.forEach((l, i) => l.rotation.set(-1.5, 0, (i ? 1 : -1) * .08)); }
  else if (opt.sit) e.body.position.y = bob - 7.4, e.legs.forEach((l, i) => { l.rotation.set(-1.25 + Math.sin(t * 8 + i * Math.PI) * .35, 0, 0); });
  else e.legs.forEach((l, i) => { l.rotation.set((i ? 1 : -1) * sw * (jog ? .75 : .45), 0, 0); });
  e.arms.forEach((a, i) => {
    const sd = i ? 1 : -1;
    if (opt.dance) a.rotation.set(Math.PI * .85 + Math.sin(t * 6 + k + sd) * .3, 0, sd * .35);
    else if (opt.sit && !opt.hand) a.rotation.set(-1.15, 0, sd * .05);
    else if (opt.hand && (opt.both || (opt.leash ? i === opt.leash : i === 1))) a.rotation.set(opt.both ? -1.05 : opt.leash != null ? -.55 : -.25, 0, opt.both ? sd * -.08 : sd * (opt.leash != null ? .12 : .55));
    else if (jog) a.rotation.set(-sw * sd * .9 - .5, 0, sd * .08);
    else if (opt.talk && i === 1) a.rotation.set(-.9 - Math.abs(Math.sin(t * 5 + k)) * .6, 0, .25);
    else if (opt.cup && i === 1) a.rotation.set(-1.2, 0, .1);
    else a.rotation.set(-sw * sd * .55, 0, sd * .1);
  });
  e.head.rotation.set(0, opt.talk ? Math.sin(t * .9 + k) * .3 : 0, walk ? Math.sin(ph) * .04 : 0);
  e.blob.position.set(x, .006, y); e.blob.scale.set(.42 * S / 1.9, 1, .42 * S / 1.9);
  e.blob.visible = z < 3;
}

// ---- hund ----------------------------------------------------------------------------------------
function f3FDog() {
  const M = { fur: f3FMat('#8a5a3b'), dark: f3FMat('#5c3b26'), eye: f3Mat('#1d1828') };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const e = { root, body, M, legs: [] };
  const tr = new THREE.Mesh(f3Box(7, 6.5, 15), M.fur); tr.position.y = 8.5; body.add(tr);
  for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const L = f3FLimb(2.2, 6, 2.2, M.dark); L.position.set(a * 2.4, 6.5, b * 5.2); body.add(L); e.legs.push(L); }
  const head = new THREE.Group(); head.position.set(0, 13, 8.5); body.add(head); e.head = head;
  head.add(new THREE.Mesh(F3F.g.dogHead, M.fur));
  const snout = new THREE.Mesh(f3Box(3.4, 3, 4), M.fur); snout.position.set(0, -1, 4.6); head.add(snout);
  const nose = new THREE.Mesh(f3Box(1.6, 1.2, 1), M.eye); nose.position.set(0, -.2, 6.7); head.add(nose);
  for (const sd of [-1, 1]) {
    const ear = new THREE.Mesh(f3Box(1.2, 4.6, 3), M.dark); ear.position.set(sd * 4.4, .6, -.4); ear.rotation.z = sd * .2; head.add(ear);
    const ey = new THREE.Mesh(F3F.g.eye, M.eye); ey.scale.setScalar(.8); ey.position.set(sd * 1.8, 1.4, 4); head.add(ey);
  }
  const tail = f3FLimb(1.4, 6, 1.4, M.fur); tail.position.set(0, 11, -7.4); body.add(tail); e.tail = tail;
  f3SOutline(root, 1);
  e.blob = new THREE.Mesh(F3.blobGeo, F3.blobMat); F3.scene.add(e.blob); F3.scene.add(root);
  return e;
}
function f3FDogPose(e, x, y, z, k, t, dx, dy, s, sniff) {
  const col = ['#8a5a3b', '#f2d7a8', '#3b3b48', '#c98d5a'][k % 4];
  f3FSet(e.M.fur, col); f3FSet(e.M.dark, shade(col, -.25));
  const R0 = e.root; R0.scale.setScalar(s / TZ * .85); R0.position.set(x, z / TZ, y); R0.rotation.set(0, Math.atan2(dx || 0, dy || 0), 0);
  const run = sniff ? 0 : 1, ph = t * 12 + k;
  e.body.position.y = run * Math.abs(Math.sin(ph)) * 1.2;
  e.legs.forEach((l, i) => { l.rotation.x = run * Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * .6; });
  e.head.position.y = sniff ? 7 : 13; e.head.rotation.x = sniff ? .6 : 0;
  e.tail.rotation.set(-2.2, 0, Math.sin(t * (sniff ? 20 : 14) + k) * .6);
  e.blob.position.set(x, .006, y); e.blob.scale.set(.3 * s / 1.6, 1, .42 * s / 1.6);
}

// ---- barnvagn ------------------------------------------------------------------------------------
function f3FVagn() {
  const M = { body: f3FMat('#3fa7d6'), hood: f3FMat('#3589b0'), top: f3Mat('#f4f1ea'), dark: f3Mat('#2a2a33') };
  const root = new THREE.Group(), e = { root, M };
  // mått i rutor på längden (lokalt +z framåt) och z-enheter/TZ på höjden (för sc = 1)
  const L = .2, W = .13, z0 = 3.2 / TZ, z1 = 8.5 / TZ;
  const box = new THREE.Mesh(f3Box(W * 2, z1 - z0, L * 2), M.body); box.position.y = (z0 + z1) / 2; root.add(box);
  const top = new THREE.Mesh(f3Box(W * 2 - .02, .004, L * 2 - .02), M.top); top.position.y = z1 + .002; top.userData.noOl = true; root.add(top);
  M.hood.side = THREE.DoubleSide; const hood = new THREE.Mesh(F3F.g.hood, M.hood); hood.rotation.z = Math.PI / 2; hood.scale.set(5.5 / TZ, W * 2 + .02, L * 1.1); hood.position.set(0, z1, -L); root.add(hood);
  for (const a of [-L * .8, L * .8]) for (const w of [-W, W]) { const wh = new THREE.Mesh(F3F.g.wheel, M.dark); wh.scale.setScalar(1.3 / TZ); wh.rotation.y = Math.PI / 2; wh.position.set(w, 1.3 / TZ, a); root.add(wh); }
  const hd = new THREE.Mesh(f3Box(.012, .012, .2), M.dark); hd.position.set(0, z1 + 2 / TZ, -L - .07); hd.rotation.x = Math.atan2(4 / TZ, .14); root.add(hd);
  const bar = new THREE.Mesh(f3Box(W * 2, .014, .014), M.dark); bar.position.set(0, z1 + 4 / TZ, -L - .14); root.add(bar);
  f3SOutline(root, 1); F3.scene.add(root);
  return e;
}

// ---- cykel med cyklist ---------------------------------------------------------------------------
function f3FBike() {
  const M = { frame: f3FMat('#e2553f'), dark: f3Mat('#2a2a33'), metal: f3Mat('#9a9aa6') };
  const root = new THREE.Group(), e = { root, M };
  const WB = .3, R0 = 9 / TZ;
  for (const a of [-WB, WB]) { const wh = new THREE.Mesh(F3F.g.wheel, M.dark); wh.scale.setScalar(R0); wh.rotation.y = Math.PI / 2; wh.position.set(0, R0, a); root.add(wh); }
  const bar = (a0, z0, a1, z1, mat, w = .022) => { const len = Math.hypot(a1 - a0, z1 - z0), m = new THREE.Mesh(f3Box(w, w, len), mat); m.position.set(0, (z0 + z1) / 2, (a0 + a1) / 2); m.rotation.x = -Math.atan2(z1 - z0, a1 - a0); root.add(m); };
  const BB = [-.02, 9 / TZ], seat = [-.12, 24 / TZ], head = [.2, 26 / TZ];
  bar(-WB, R0, BB[0], BB[1], M.frame); bar(BB[0], BB[1], seat[0], seat[1], M.frame); bar(seat[0], seat[1] - 2 / TZ, head[0], head[1] - 2 / TZ, M.frame);
  bar(BB[0], BB[1], head[0], head[1] - 3 / TZ, M.frame); bar(head[0], head[1], WB, R0, M.metal, .016); bar(-WB, R0, seat[0], seat[1] - 2 / TZ, M.frame, .016);
  const sd = new THREE.Mesh(f3Box(.06, .02, .12), M.dark); sd.position.set(0, seat[1] + .01, seat[0]); root.add(sd);
  const hb = new THREE.Mesh(f3Box(.22, .02, .02), M.dark); hb.position.set(0, head[1] + .01, head[0]); root.add(hb);
  f3SOutline(root, 1);
  e.blob = new THREE.Mesh(F3.blobGeo, F3.blobMat); F3.scene.add(e.blob); F3.scene.add(root);
  return e;
}

// ---- varje bild: gör figurer av de inspelade anropen ---------------------------------------------
function f3Folk(rec, px, py) {
  if (typeof THREE === 'undefined' || !F3.scene) return;
  f3FInit();
  for (const k in F3F.P) F3F.P[k].n = 0;
  F3F.ln = 0;
  // lyft i höjdled ur ritytans förskjutning: (marken på skärmen) − (där den hamnade)
  const lift = r => { if (!r.tf || Math.abs(r.tf[0] - 1) > .01) return 0; const gy = iso(r[1], r[2], 0)[1]; return Math.max(0, gy * (1 - r.tf[1]) - r.tf[3]); };
  const near = (x, y) => Math.abs(x - px) < 34 && Math.abs(y - py) < 34;
  const dogs = [], leash = [];
  for (const r of rec) {
    if (r[0] === 'dogDraw') {
      const [, x, y, k, t, dx, dy, s = 1, sniff = 0] = r; if (!near(x, y)) continue;
      const e = f3FTake('dogs', f3FDog); f3FDogPose(e, x, y, lift(r), k | 0, t || R.time, dx, dy, s, sniff); dogs.push(e);
    } else if (r[0] === 'strollerDraw') {
      const [, x, y, dx, dy, col, sc = 1.9] = r; if (!near(x, y)) continue;
      const e = f3FTake('vagns', f3FVagn); f3FSet(e.M.body, col || '#3fa7d6'); f3FSet(e.M.hood, shade(col || '#3fa7d6', -.18));
      e.root.scale.set(1, sc, 1); e.root.position.set(x, lift(r) / TZ, y); e.root.rotation.set(0, Math.atan2(dx || 0, dy || 0), 0);
    } else if (r[0] === 'bikeDraw') {
      const [, x, y, v, d, k, t, n] = r; if (!near(x, y)) continue;
      const kid = n && n.stage === 'barn', S = kid ? .72 : 1, ax = v ? 0 : d, ay = v ? d : 0, yaw = Math.atan2(ax, ay);
      const e = f3FTake('bikes', f3FBike); f3FSet(e.M.frame, ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d04d', '#a05bd6', '#3b3b48'][k % 6]);
      e.root.scale.setScalar(S); e.root.position.set(x, 0, y); e.root.rotation.set(0, yaw, 0);
      e.blob.position.set(x, .006, y); e.blob.scale.set(.2 * S, 1, .8 * S);
      const look = n ? lookCol(n) : {}, p = f3FTake('peds', f3FPed);
      // sadeln ligger lite bakom mitten: flytta föraren dit och sänk så att höften hamnar på sadeln
      const S2 = 1.9 * S, bx = x - ax * .1 * S, by = y - ay * .1 * S;
      f3FPose(p, bx, by, 1 - S, yaw, S2, (t || R.time), k + 3, { ...look, cloth: look.cloth || ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6', '#ff7eb6', '#3b3b48', '#2f8f83'][(k + 3) % 8], pants: '#3b3b48', sit: 1 });
      p.body.rotation.x = .3; p.blob.visible = false;
    }
  }
  for (const r of rec) {
    if (r[0] !== 'person') continue;
    const [, x, y, k = 0, t = R.time, opt0 = {}] = r; if (!near(x, y)) continue;
    const opt = { ...opt0 }, S = opt.s || 1, z = lift(r);
    // koppel: handen pekar ut mot hunden närmast
    let dog = null;
    if (opt.hand && !opt.both) { let best = 1.3; for (const d of dogs) { const dd = Math.hypot(d.root.position.x - x, d.root.position.z - y); if (dd < best) { best = dd; dog = d; } } }
    const d = opt.dir, yaw = d ? Math.atan2(d[0], d[1]) : dog ? Math.atan2(dog.root.position.x - x, dog.root.position.z - y) : Math.atan2(px - x, py - y) * .35 + (k % 5 - 2) * .5;
    if (dog) { const lx = Math.cos(yaw), lz = -Math.sin(yaw), side = (dog.root.position.x - x) * lx + (dog.root.position.z - y) * lz; opt.leash = side > 0 ? 0 : 1; }
    const e = f3FTake('peds', f3FPed);
    if (r.tf && r.tf[1] < .9) opt.sit = opt.ground = 1;
    f3FPose(e, x, y, z, yaw, S, t, k, opt);
    if (dog) leash.push([e, opt.leash, dog]);
  }
  // koppel som tunna linjer från handen till halsbandet
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const [e, i, dog] of leash) {
    e.root.updateMatrixWorld(true); dog.root.updateMatrixWorld(true);
    e.arms[i].userData.hand.getWorldPosition(v); dog.head.getWorldPosition(w); w.y -= .05; f3FLine(v, w);
  }
  // lådor och saker (pulkor, korgar, stolpar, backen, filtar, högar, drakar …)
  for (const r of rec) {
    if (r[0] === 'drawBox') { const [, x0, y0, z0, x1, y1, z1, col, o] = r; if (o && o.f3 && near((x0 + x1) / 2, (y0 + y1) / 2)) f3FBoxAt(x0, y0, z0, x1, y1, z1, col, o); }
    else if (r[0] === 'f3Mark' && near(r[2], r[3])) try { f3FMark(r.slice(1), px, py); } catch (er) { console.warn('f3FMark', r[1], er); }
  }
  const pos = F3F.leash.geometry.attributes.position; pos.needsUpdate = true; F3F.leash.geometry.setDrawRange(0, F3F.ln * 2); F3F.leash.visible = F3F.ln > 0;
  // göm de figurer som inte användes den här bilden
  for (const k in F3F.P) { const P = F3F.P[k]; for (let i = P.n; i < P.list.length; i++) { const e = P.list[i]; e.root.visible = false; if (e.blob) e.blob.visible = false; } }
}

// ---- linjer, lådor och saker ---------------------------------------------------------------------
function f3FLine(a, b) {
  if (F3F.ln >= 160) return; const pos = F3F.leash.geometry.attributes.position, i = F3F.ln++ * 2;
  pos.setXYZ(i, a.x, a.y, a.z); pos.setXYZ(i + 1, b.x, b.y, b.z);
}
const f3FV = (x, y, z) => new THREE.Vector3(x, z / TZ, y);
// en låda (drawBox) med samma färg och ljusare ovansida; enhetslådan har origo i botten
function f3FBox() {
  const M = { side: f3FMat('#cccccc'), top: f3FMat('#dddddd') };
  if (!F3F.g.ubox) { F3F.g.ubox = new THREE.BoxGeometry(1, 1, 1); F3F.g.ubox.translate(0, .5, 0); }
  const root = new THREE.Mesh(F3F.g.ubox, [M.side, M.side, M.top, M.side, M.side, M.side]); root.userData.noOl = true;
  F3.scene.add(root); return { root, M };
}
function f3FBoxAt(x0, y0, z0, x1, y1, z1, col, o = {}) {
  if (!col || o.alpha === 0) return;
  const e = f3FTake('box', f3FBox); f3FSet(e.M.side, f3Col(col).c); f3FSet(e.M.top, f3Col(o.top || col).c);
  e.root.scale.set(Math.max(.01, Math.abs(x1 - x0)), Math.max(.004, (z1 - z0) / TZ), Math.max(.01, Math.abs(y1 - y0)));
  e.root.position.set((x0 + x1) / 2, z0 / TZ, (y0 + y1) / 2);
}
// halvklot (backe, högar, grillens skål)
function f3FDome() { if (!F3F.g.dome) F3F.g.dome = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2); const M = { m: f3FMat('#ffffff') }, root = new THREE.Mesh(F3F.g.dome, M.m); F3.scene.add(root); return { root, M }; }
function f3FBall() { const M = { m: f3FMat('#ffffff') }, root = new THREE.Mesh(F3F.g.head, M.m); F3.scene.add(root); return { root, M }; }
function f3FFlat() { if (!F3F.g.flat) { F3F.g.flat = new THREE.PlaneGeometry(1, 1); F3F.g.flat.rotateX(-Math.PI / 2); } const M = { m: f3FMat('#e2553f') }; M.m.side = THREE.DoubleSide; const root = new THREE.Mesh(F3F.g.flat, M.m); F3.scene.add(root); return { root, M }; }
function f3FKite() {
  const sh = new THREE.Shape(); sh.moveTo(0, .14); sh.lineTo(.1, .02); sh.lineTo(0, -.13); sh.lineTo(-.1, .02); sh.closePath();
  const M = { m: f3FMat('#e2553f') }; M.m.side = THREE.DoubleSide; const root = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.m); root.scale.setScalar(2.2); F3.scene.add(root); return { root, M };
}
const f3FPut = (kind, make, col, x, y, z, sx, sy, sz) => { const e = f3FTake(kind, make); f3FSet(e.M.m, col); e.root.position.set(x, z / TZ, y); e.root.scale.set(sx, sy, sz); e.root.rotation.set(0, 0, 0); return e; };
// markeringar från 2D-ritningen: f3Mark(c, sort, x, y, …)
function f3FMark(a, px, py) {
  const [k, x, y] = a;
  if (k === 'backe') { const [, , , r, H] = a; f3FPut('dome', f3FDome, '#f4f8fc', x, y, 0, r, H / TZ, r); }
  else if (k === 'hog') { const [, , , rx, ry, h, col] = a; f3FPut('dome', f3FDome, col, x, y, 0, rx, h / TZ, ry); }
  else if (k === 'filt') { const [, , , w, d, col] = a; f3FPut('flat', f3FFlat, col, x, y, .6, w, 1, d); }
  else if (k === 'boll') { f3FPut('ball', f3FBall, '#ffffff', x, y, a[3], .018, .018, .018); }
  else if (k === 'snogubbe') { for (const [z, r] of [[8, 9], [22, 7], [33, 5]]) f3FPut('ball', f3FBall, '#fbfdff', x, y, z, r * 1.3 / TZ / 7.5, r * 1.3 / TZ / 7.5, r * 1.3 / TZ / 7.5); const e = f3FPut('ball', f3FBall, '#f2a541', x, y + .12, 33, .012, .012, .03); }
  else if (k === 'grill') { const e = f3FPut('dome', f3FDome, '#2a2a33', x, y, 14, .2, .12, .2); e.root.rotation.x = Math.PI; }
  else if (k === 'drake') {
    const [, , , z, hx, hy, hz, col] = a, e = f3FTake('kite', f3FKite); f3FSet(e.M.m, col || '#e2553f');
    e.root.position.set(x, z / TZ, y); e.root.lookAt(px, z / TZ - 1, py); e.root.rotateZ(Math.sin(R.time * 1.3) * .2);
    f3FLine(f3FV(hx, hy, hz), f3FV(x, y, z - 10));
    let p0 = f3FV(x, y, z - 12); for (let i = 1; i <= 6; i++) { const p1 = f3FV(x + Math.sin(R.time * 3 + i * .8) * .08, y, z - 12 - i * 9); f3FLine(p0, p1); p0 = p1; }
  }
  else if (k === 'lina') {
    const [, , , x1, z, cols] = a; f3FLine(f3FV(x, y, z), f3FV(x1, y, z));
    cols.forEach((col, i) => { const e = f3FPut('flat', f3FFlat, col, x + .3 + i * .3, y, z - 7, .18, 1, 14 / TZ); e.root.rotation.set(Math.PI / 2 + Math.sin(R.time * 2.5 + i) * .15, 0, 0); });
  }
  else if (k === 'pol') { const e = f3FTake('pol', f3FPol); e.root.position.set(x, .008, y); e.root.scale.set(a[3] * 2, 1, a[4] * 2); }
  else if (k === 'studsmatta') { const e = f3FTake('tramp', f3FTramp); f3FSet(e.M.m, a[3] || '#3fa7d6'); e.root.position.set(x, 0, y); }
  else if (k === 'ligger') {
    const [, , , look, yaw] = a, e = f3FTake('peds', f3FPed);
    f3FPose(e, x, y, 0, 0, 1.9, R.time, 0, { ...look });
    e.root.rotation.order = 'YXZ'; e.root.rotation.set(-Math.PI / 2, yaw, 0);
    const L = 30 / TZ; e.root.position.set(x + Math.sin(yaw) * L, 4 / TZ, y + Math.cos(yaw) * L); e.blob.visible = false;
  }
}
// studsmatta: svart duk i en färgad ring på sex ben
function f3FTramp() {
  const M = { m: f3FMat('#3fa7d6') }, root = new THREE.Group();
  if (!F3F.g.trampD) { F3F.g.trampD = new THREE.CylinderGeometry(.95, .95, .02, 28); F3F.g.trampR = new THREE.TorusGeometry(1, .05, 6, 28); }
  const duk = new THREE.Mesh(F3F.g.trampD, f3Mat('#2a2a33')); duk.position.y = 10 / TZ; root.add(duk);
  const rim = new THREE.Mesh(F3F.g.trampR, M.m); rim.rotation.x = Math.PI / 2; rim.position.y = 10 / TZ; root.add(rim);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, leg = new THREE.Mesh(f3Box(.04, 10 / TZ, .04), f3Mat('#9a9aa6')); leg.position.set(Math.cos(a) * .95, 5 / TZ, Math.sin(a) * .95); root.add(leg); }
  F3.scene.add(root); return { root, M };
}
// vattenpöl: blank blå skiva på marken
function f3FPol() {
  if (!F3F.g.pol) { F3F.g.pol = new THREE.CircleGeometry(.5, 20); F3F.g.pol.rotateX(-Math.PI / 2); }
  if (!F3F.polMat) F3F.polMat = new THREE.MeshPhongMaterial({ color: new THREE.Color('#8fb6d9').convertSRGBToLinear(), shininess: 90, specular: 0xffffff, transparent: true, opacity: .8, depthWrite: false });
  const root = new THREE.Mesh(F3F.g.pol, F3F.polMat); F3.scene.add(root); return { root, M: {} };
}
