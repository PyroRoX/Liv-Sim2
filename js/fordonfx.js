/* Liv Sim 2 – fordonens rörelser och effekter (fordon steg 5).
   - Mjuka svängar: i korsningen vrids fordonet gradvis (vehTurn). I 2D används diagonala bilder mitt i svängen
     (vehTurnKey → car.dk, spriteken pp/pn/np/nn), i 3D vrids modellen steglöst.
   - 3D: hjulen snurrar efter sträckan och framhjulen styr i svängen, karossen kränger utåt i svängen och nigar vid inbromsning.
   - Partiklar i 2D och 3D: avgaser (mer i kyla, inte från elbussen), vattenstänk från hjulen i regn, snörök i snö,
     och plogbilen kastar snö åt höger. Partiklarna hör till sitt fordon (car._fx) och försvinner med det. */
const VEH_SV = .9;                                        // halva svängen i rutor, före och efter bytet av körbana
const vehLaneVec = L => L.v ? [0, L.dir] : [L.dir, 0];
function vehTurnOf(a, b, f) {
  const x = a[0] * (1 - f) + b[0] * f, y = a[1] * (1 - f) + b[1] * f, l = Math.hypot(x, y) || 1, cr = a[0] * b[1] - a[1] * b[0];
  // styr: + vänster i modellen (yaw ökar), cr > 0 är en högersväng
  return { dir: [x / l, y / l], f, steer: -Math.sign(cr) * Math.sin(Math.PI * f) };
}
// var i svängen fordonet är: null på raksträcka, annars { dir (riktning i marken), f (0–1), steer (−1–1) }
function vehTurn(car) {
  if (!car || !car.L) return null;
  const L = car.L;
  if (car.tw) { const d = Math.abs(car.p - car.tw.p0); if (car.tw.L === L && d < VEH_SV) return vehTurnOf(car.tw.from, vehLaneVec(L), .5 + .5 * d / VEH_SV); car.tw = null; }
  if (!car.turn) return null;
  const s = car.p * L.dir;
  for (const X of L.xs) {
    const nl = car.turn[X.id]; if (!nl) continue;
    const dist = nl.c * L.dir - s; if (dist >= 0 && dist < VEH_SV && s + car.hl > X.stopS) return vehTurnOf(vehLaneVec(L), vehLaneVec(nl), .5 - .5 * dist / VEH_SV);
  }
  return null;
}
// diagonal sprite (pp, pn, np, nn) mitt i svängen, annars null (bilden för körbanan)
function vehTurnKey(car) {
  const T = vehTurn(car); if (!T || T.f < .25 || T.f > .75) return null;
  return (T.dir[0] > 0 ? 'p' : 'n') + (T.dir[1] > 0 ? 'p' : 'n');
}

// ---- 3D: hjul, styrning, krängning och nigning ----------------------------------------------------------------
function f3VehAnim(m, x, y, dir, car, T) {
  const U = m.userData, now = R.time, dt = U.t0 != null ? Math.min(.2, Math.max(0, now - U.t0)) : 0; U.t0 = now;
  const lp = U.lp, d = lp ? Math.hypot(x - lp[0], y - lp[1]) : 0; U.lp = [x, y];
  const mv = d < 1.5 ? d : 0, fwd = mv > 1e-4 ? (Math.sign((x - lp[0]) * dir[0] + (y - lp[1]) * dir[1]) || 1) : 1; // ett större hopp är en annan bil i samma mall
  const ease = k => Math.min(1, dt * k);
  U.st = (U.st || 0) + ((T ? T.steer * .45 : 0) - (U.st || 0)) * ease(8);
  if (U.nHjul) {
    U.spin = (U.spin || 0) + fwd * mv / .72;            // rutor → meter
    if (!U.hj) { U.hj = []; for (let k = 0; k < U.nHjul; k++) { const S = m.getObjectByName('hjulS' + k), Rr = m.getObjectByName('hjulR' + k); if (S && Rr) U.hj.push([S, Rr]); } }
    for (const [S, Rr] of U.hj) { Rr.rotation.x = U.spin / Rr.userData.r; S.rotation.y = S.userData.styr ? U.st : 0; }
  }
  // krängning utåt i svängen (mer i fart) och nigning vid inbromsning
  const v = car && car.v != null ? car.v : mv / Math.max(dt, 1e-3) * .1, acc = car && car.v != null && U.pv != null && dt > 0 ? (car.v - U.pv) / dt : 0; U.pv = car && car.v;
  U.roll = (U.roll || 0) + (U.st * .09 * Math.min(1, v / 2.2) - (U.roll || 0)) * ease(5);
  U.pit = (U.pit || 0) + (Math.max(-.025, Math.min(.04, -acc * .012)) - (U.pit || 0)) * ease(6);
  m.rotation.x = U.pit; m.rotation.z = U.roll;
}

// ---- partiklar ---------------------------------------------------------------------------------------------------
// en partikel: { x, y, z (px över marken), vx, vy, vz, t (ålder s), L (livslängd s), k: 'avgas' | 'stank' | 'sno', r }
const VFX = { last: -1, n: 0, MAX: 320, cars: new Set() };
const VFX_EL = { buss: 1 };                               // elbussen har inga avgaser
function vfxCold() { const se = seasonOf()[0]; return se === 'vinter' ? 1 : se === 'host' || se === 'var' ? .5 : 0; }
function vfxSnowy() { return G.weather === 'sno' || (seasonOf()[0] === 'vinter' && G.weather !== 'regn'); }
function vfxAdd(car, p) { if (VFX.n >= VFX.MAX) return; (car._fx || (car._fx = [])).push(p); VFX.n++; VFX.cars.add(car); }
// ett fordon: läge, riktning (fx, fy), halva längden, fart (rutor/s), sort och dt. Skapar nya partiklar.
function vfxEmit(car, x, y, fx, fy, hl, v, kind, dt) {
  if (dt <= 0) return;
  const rx = -fy, ry = fx, cold = vfxCold();
  // avgaser: bakom, till höger nere; mer vid start och tomgång, och i kyla
  if (!VFX_EL[kind] && Math.random() < dt * (v < .4 ? 2.2 : 1.3) * (.35 + cold)) {
    const bx = x - fx * (hl - .05) - rx * .35, by = y - fy * (hl - .05) - ry * .35;
    vfxAdd(car, { x: bx, y: by, z: 6, vx: -fx * (.3 + Math.random() * .3), vy: -fy * (.3 + Math.random() * .3), vz: 10 + Math.random() * 6, t: 0, L: 1 + cold * .8, k: 'avgas', r: 2 });
  }
  if (v < .8) return;
  const wet = G.weather === 'regn', snow = vfxSnowy();
  if (!wet && !snow) return;
  const rate = dt * v * (wet ? 7 : G.weather === 'sno' ? 6 : 2.5);
  for (const sd of [-1, 1]) for (const ax of [-.62, .62]) {
    if (Math.random() > rate * .25) continue;
    const wx = x + fx * hl * ax + rx * sd * .62, wy = y + fy * hl * ax + ry * sd * .62, out = sd * (.4 + Math.random() * .6);
    vfxAdd(car, { x: wx, y: wy, z: 3, vx: -fx * v * .35 + rx * out, vy: -fy * v * .35 + ry * out, vz: 14 + Math.random() * 18, t: 0, L: wet ? .45 : .8, k: wet ? 'stank' : 'sno', r: wet ? 1.8 : 2.4 });
  }
  // plogbilen kastar upp snö åt höger från bladet
  if (kind === 'plog' && snow) for (let i = 0; i < Math.ceil(dt * 40 * Math.min(1, v / 2)); i++) {
    const s0 = (Math.random() - .3) * .9, bx = x + fx * (hl - .1) + rx * s0, by = y + fy * (hl - .1) + ry * s0, out = 1.2 + Math.random() * 1.8; // (rx, ry) = höger
    vfxAdd(car, { x: bx, y: by, z: 8, vx: fx * v * .3 + rx * out, vy: fy * v * .3 + ry * out, vz: 30 + Math.random() * 30, t: 0, L: .9, k: 'sno', r: 3 });
  }
}
// flyttar alla partiklar ett steg (en gång per bild)
function vfxStep() {
  const now = R.time, dt = VFX.last < 0 ? 0 : Math.min(.1, Math.max(0, now - VFX.last)); VFX.last = now;
  if (!dt) return 0;
  VFX.n = 0;
  for (const car of VFX.cars) {
    const A = car._fx; if (!A || !A.length) { VFX.cars.delete(car); continue; }
    let j = 0;
    for (const p of A) {
      p.t += dt; if (p.t >= p.L) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt);
      if (p.k === 'avgas') { p.vz *= 1 - dt * .8; p.vx *= 1 - dt; p.vy *= 1 - dt; } else p.vz -= 90 * dt;
      A[j++] = p;
    }
    A.length = j; VFX.n += j;
  }
  return dt;
}
// ritar ett fordons partiklar i 2D: bak = de som ligger bakom fordonet (ritas före), annars de framför
function vfxDraw2D(c, car, x, y, bak) {
  const A = car._fx; if (!A || !A.length) return;
  for (const p of A) {
    if ((p.x + p.y < x + y) !== bak) continue;
    const u = p.t / p.L, [sx, sy] = iso(p.x, p.y, p.z);
    c.beginPath();
    if (p.k === 'avgas') { c.globalAlpha = .28 * (1 - u); c.fillStyle = '#d9dce2'; c.arc(sx, sy, p.r + u * 6, 0, 7); }
    else if (p.k === 'stank') { c.globalAlpha = .8 * (1 - u); c.fillStyle = '#eef8fc'; c.arc(sx, sy, p.r + u * 1.5, 0, 7); }
    else { c.globalAlpha = .75 * (1 - u * u); c.fillStyle = '#f7f9fb'; c.arc(sx, sy, p.r + u * 2, 0, 7); }
    c.fill();
  }
  c.globalAlpha = 1;
}
// fordonen i stan (trafik.js): partiklar för varje fordon som syns (i 3D: nära figuren)
function vfxTraffic() {
  const dt = vfxStep(); if (!dt || typeof TR === 'undefined' || !(typeof gameRate !== 'function' || gameRate() > 0)) return; // pausat: inga nya partiklar
  const fp = typeof GFX !== 'undefined' && GFX.fp, me = fp && typeof simById === 'function' ? simById(G.sel) : null;
  for (const car of TR.cars) {
    const L = car.L, x = L.v ? L.c : car.p, y = L.v ? car.p : L.c;
    if (fp ? !me || Math.abs(x - me.x) > 30 || Math.abs(y - me.y) > 30 : typeof trOff === 'function' && trOff(x, y, 160)) continue;
    const T = vehTurn(car), [fx, fy] = T ? T.dir : vehLaneVec(L);
    vfxEmit(car, x, y, fx, fy, car.hl, car.v || 0, car.kind === 'car' ? 'car' : car.kind, dt);
  }
  // hemgatan (CARS): farten räknas från förflyttningen
  if (typeof CARS !== 'undefined') for (const car of CARS) {
    const v = car._px != null ? Math.abs(car.x - car._px) / dt : 0; car._px = car.x;
    if (v > 20) continue;
    vfxEmit(car, car.x, 16, 1, 0, car.kind === 'bus' ? 3.15 : 1.7, v, car.kind === 'bus' ? 'skolbuss' : car.c, dt);
  }
}

// ---- krokar ----------------------------------------------------------------------------------------------------------
{
  // stan: partiklarna flyttas och skapas varje bild, och ritas med sitt fordon (före och efter bilden av fordonet)
  const _tp = trafficPrims;
  trafficPrims = function (list) {
    try { vfxTraffic(); } catch (e) { console.warn(e); }
    const n0 = list.length; _tp.apply(this, arguments);
    for (let i = n0; i < list.length; i++) vfxWrap(list[i], TR.cars[i - n0], p => { const L = p.L; return L.v ? [L.c, p.p] : [p.p, L.c]; });
  };
  // hemgatan
  if (typeof carPrims === 'function') {
    const _cp = carPrims;
    carPrims = function (list) { const n0 = list.length; _cp.apply(this, arguments); for (let i = 0; i < CARS.length; i++) vfxWrap(list[n0 + i], CARS[i], c => [c.x, 16]); };
  }
}
function vfxWrap(p, car, at) {
  if (!p || !car || !p.draw || p._vfx) return; const d0 = p.draw; p._vfx = 1;
  p.draw = c => { const A = car._fx; if (!A || !A.length) return d0(c); const [x, y] = at(car); vfxDraw2D(c, car, x, y, true); d0(c); vfxDraw2D(c, car, x, y, false); };
}
// 3D: partiklarna som små kulor (en instansierad modell per sort), krympta när de bleknar
const VFX3 = { m: null };
function f3VehFx() {
  if (typeof THREE === 'undefined' || !F3.scene) return;
  if (!VFX3.m) {
    VFX3.m = {}; const geo = new THREE.IcosahedronGeometry(1, 0);
    for (const [k, col, op] of [['avgas', '#dfe2e8', .35], ['stank', '#d8ecf6', .55], ['sno', '#f7f9fb', .85]]) {
      const im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(col).convertSRGBToLinear(), transparent: true, opacity: op, depthWrite: false }), 260);
      im.count = 0; im.frustumCulled = false; im.userData.noOl = true; F3.scene.add(im); VFX3.m[k] = im;
    }
    VFX3.o = new THREE.Object3D();
  }
  const n = { avgas: 0, stank: 0, sno: 0 }, O = VFX3.o;
  for (const car of VFX.cars) for (const p of car._fx || []) {
    const im = VFX3.m[p.k]; if (!im || n[p.k] >= 260) continue;
    const u = p.t / p.L, r = (p.k === 'avgas' ? (p.r + u * 6) * (1 - u * .6) : p.r * (1 - u * .7)) / TZ;
    O.position.set(p.x, p.z / TZ, p.y); O.scale.setScalar(r); O.updateMatrix(); im.setMatrixAt(n[p.k]++, O.matrix);
  }
  for (const k in VFX3.m) { VFX3.m[k].count = n[k]; VFX3.m[k].instanceMatrix.needsUpdate = true; }
}
if (typeof f3World === 'function') { const _fw = f3World; f3World = function () { _fw.apply(this, arguments); try { f3VehFx(); } catch (e) { console.warn(e); } }; }
