// Provscenerna för rörelserna: körs inne i spelet (en iframe i tools/rorelseprov.html, eller testet
// tools/test/rorelser.js). Varje scen finns två gånger: med den gamla ritningen och med den nya.
'use strict';
// var: syns som W.PROV från provsidan
var PROV = { id: 7000, sc3: null, gam3: new Map(), m: null, ny: [], gam: [], mobler: [], T: 0, t0: 0, alder: 'vuxen', dir: [1, 0] };
const PROV_FART = { barn: 2.1, aldre: 1.8 };
PROV.RORELSER = {
  sta: 'Stå och vänta', ga: 'Gå', sitta: 'Sätta sig och resa sig', kram: 'Kramas', kyss: 'Kyssas', laga: 'Laga mat', prata: 'Prata'
};
PROV.ALDRAR = { barn: 'Barn', tonaring: 'Tonåring', ung: 'Ung vuxen', vuxen: 'Vuxen', aldre: 'Äldre', 'vuxen+barn': 'Vuxen och barn' };
PROV.DIRS = [['Fram höger', [1, 0]], ['Fram vänster', [0, 1]], ['Bak höger', [0, -1]], ['Bak vänster', [-1, 0]]];
// figurernas utseende slumpas en gång per ålder och kön (samma för gammal och ny)
PROV.looks = {};
function provFig(stage, sex, nr) {
  const k = stage + sex + nr; if (!PROV.looks[k]) PROV.looks[k] = newSimDraft(sex, stage);
  const d = PROV.looks[k], id = ++PROV.id;
  return { ...d, id, name: 'Prov', stage, sex, g: sex === 'f' ? 'k' : 'm', look: { ...d.look }, dir: [1, 0], pose: 'stand', anim: null, x: 0, y: 0, gx: 0, gy: 0, path: null, emo: 'glad', _ror: 1, carry: null, bub: null, crying: false, sleepUntil: 0, cur: null };
}
// ---- scenerna: vilka figurer och möbler, och vad som händer vid tiden T (sekunder in i slingan) ----
PROV.SCENER = {
  sta: { P: 8, figs: 1, upd(T, [a]) { a.x = 0; a.y = 0; } },
  ga: {
    figs: 1,
    get P() { return 3.2 / (PROV_FART[PROV.st0] || 2.5) + 1.3; },
    upd(T, [a], d) {
      const v = PROV_FART[a.stage] || 2.5, tw = 3.2 / v, k = Math.min(T, tw) * v - 1.6;
      a.x = d[0] * k; a.y = d[1] * k; const gar = T < tw;
      a.anim = gar ? 'walk' : null; a.path = gar ? [[d[0] * 1.6, d[1] * 1.6]] : null;
    }
  },
  sitta: {
    P: 6.5, figs: 1, mobler: [{ k: 'stol', x: 0, y: 0 }],
    upd(T, [a], d) {
      const sit = T > 1.2 && T < 4.6;
      a.pose = sit ? 'sit' : 'stand'; a.x = sit ? 0 : d[0] * .45; a.y = sit ? 0 : d[1] * .45; a.seatZ = 20;
    }
  },
  kram: { P: 6, figs: 2, upd(T, f, d) { provPar(T, f, d, 'hug'); } },
  kyss: { P: 6, figs: 2, upd(T, f, d) { provPar(T, f, d, 'kiss'); } },
  laga: {
    P: 7, figs: 1, mobler: [{ k: 'spis', f: .62 }],
    upd(T, [a]) { a.x = 0; a.y = 0; a.anim = T > .8 && T < 6 ? 'cook' : null; }
  },
  prata: {
    P: 8, figs: 2,
    upd(T, [a, b], d) { a.x = 0; a.y = 0; b.x = d[0] * 1.05; b.y = d[1] * 1.05; b.dir = [-d[0], -d[1]]; a.anim = T > .4 && T < 3.8 ? 'talk' : null; b.anim = T > 4.1 && T < 7.6 ? 'talk' : null; }
  }
};
// två som kramas eller kysser varandra: går fram, gör det och släpper
function provPar(T, [a, b], d, an) {
  a.x = 0; a.y = 0; b.x = d[0]; b.y = d[1]; b.dir = [-d[0], -d[1]]; a.dir = [d[0], d[1]];
  const on = T > 1 && T < 4.4;
  if (on && a.anim !== an) {
    // samma avstånd som gesture() i garderob.js (den nya räknar fram det, den gamla hade 0,34)
    const close = a._gam ? .34 : rorNara(an, a, b, 1);
    a.gx = d[0] * close; a.gy = d[1] * close; b.gx = -d[0] * close; b.gy = -d[1] * close;
    a.anim = b.anim = an; if (!a._gam) rorPar(a, b);
  }
  if (!on && a.anim) { a.anim = b.anim = null; a.gx = a.gy = b.gx = b.gy = 0; }
}
// ---- bygg en scen ---------------------------------------------------------------------------------
function provSatt(m, alder, dir) {
  PROV.m = m; PROV.alder = alder; PROV.dir = dir; PROV.t0 = PROV.T;
  const [s0, s1] = alder === 'vuxen+barn' ? ['vuxen', 'barn'] : [alder, alder]; PROV.st0 = s0;
  const S = PROV.SCENER[m];
  for (const L of [PROV.ny, PROV.gam]) for (const f of L) { const e = typeof F3 !== 'undefined' && F3.sims && F3.sims.get(f.id); if (e && PROV.sc3) { PROV.sc3.remove(e.root); PROV.sc3.remove(e.blob); F3.sims.delete(f.id); } }
  for (const e of PROV.gam3.values()) if (PROV.sc3) PROV.sc3.remove(e.root);
  PROV.gam3.clear();
  const mk = gam => { const L = []; for (let i = 0; i < S.figs; i++) { const f = provFig(i ? s1 : s0, i ? 'f' : 'm', i); f.dir = [dir[0], dir[1]]; f._gam = gam; L.push(f); } return L; };
  PROV.ny = mk(false); PROV.gam = mk(true);
  PROV.mobler = (S.mobler || []).map(o => ({ ...o, x: o.f ? dir[0] * o.f : o.x, y: o.f ? dir[1] * o.f : o.y }));
  if (PROV.sc3) provMobler3D();
  provSteg(0);
}
function provSteg(dt) {
  PROV.T += dt; R.time = PROV.T;
  const S = PROV.SCENER[PROV.m], T = (PROV.T - PROV.t0) % S.P;
  for (const L of [PROV.ny, PROV.gam]) S.upd(T, L, PROV.dir);
}
// ---- 2D -------------------------------------------------------------------------------------------
function provRita2D(c, w, h, ny, zoom = 2) {
  R.time = PROV.T;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#efeae2'; c.fillRect(0, 0, w, h);
  // följ (testets översikt): kameran följer den första figuren
  const F = PROV.folj && (ny ? PROV.ny : PROV.gam)[0], fx = F ? F.x : 0, fy = F ? F.y : 0;
  c.translate(w / 2, h * .74); c.scale(zoom, zoom); const [ox, oy] = iso(fx, fy, 0); c.translate(-ox, -oy);
  c.lineJoin = c.lineCap = 'round';
  // golvrutor
  c.strokeStyle = 'rgba(120,100,80,.18)'; c.lineWidth = 1 / zoom;
  for (let i = -3; i <= 3; i++) { c.beginPath(); let p = iso(i - .5, -3.5); c.moveTo(p[0], p[1]); p = iso(i - .5, 3.5); c.lineTo(p[0], p[1]); p = iso(-3.5, i - .5); c.moveTo(p[0], p[1]); p = iso(3.5, i - .5); c.lineTo(p[0], p[1]); c.stroke(); }
  const list = [];
  for (const o of PROV.mobler) list.push({ d: o.x + o.y - .3, f: () => provMobel2D(c, o) });
  for (const f of ny ? PROV.ny : PROV.gam) list.push({ d: f.x + (f.gx || 0) + f.y + (f.gy || 0), f: () => {
    const sit = f.pose === 'sit', z0 = sit ? 20 : 0, S = STAGES[f.stage].s;
    if (ny) { const J = rorPose(f, z0, true), [x, y] = iso(J.wx, J.wy, J.wz); ROR.z = z0; ROR.real = true; drawSim(c, f, x, y, S); }
    else { const [x, y] = iso(f.x + (f.gx || 0), f.y + (f.gy || 0), z0); drawSimGammal(c, f, x, y, S); }
  } });
  list.sort((a, b) => a.d - b.d).forEach(e => e.f());
  c.restore();
}
function provMobel2D(c, o) {
  if (o.k === 'stol') { drawBox(c, o.x - .22, o.y - .22, 0, o.x + .22, o.y + .22, 19, '#b9895a'); }
  if (o.k === 'spis') { drawBox(c, o.x - .28, o.y - .28, 0, o.x + .28, o.y + .28, 26, '#e9e6e0'); const [x, y] = iso(o.x, o.y, 26); c.fillStyle = '#3b3b48'; c.beginPath(); c.ellipse(x, y, 9, 4.5, 0, 0, 7); c.fill(); c.fillStyle = '#9aa3b2'; c.beginPath(); c.ellipse(x, y - 4, 7, 3.5, 0, 0, 7); c.fill(); c.fillRect(x - 7, y - 4, 14, 4); }
}
// ---- 3D -------------------------------------------------------------------------------------------
function provInit3D() {
  if (PROV.sc3 || !F3.ready) return !!PROV.sc3;
  const sc = PROV.sc3 = new THREE.Scene(); sc.background = new THREE.Color('#efeae2');
  sc.add(new THREE.HemisphereLight(0xffffff, 0xcfc4b4, .9)); const sun = new THREE.DirectionalLight(0xfff4e0, .55); sun.position.set(-6, 10, 4); sc.add(sun);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshLambertMaterial({ color: 0xe0d6c8 })); g.rotation.x = -Math.PI / 2; sc.add(g);
  const grid = new THREE.GridHelper(7, 7, 0xb8a890, 0xc8baa4); grid.position.y = .002; sc.add(grid);
  PROV.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50);
  PROV.mob3 = new THREE.Group(); sc.add(PROV.mob3);
  provMobler3D(); return true;
}
function provMobler3D() {
  const G3 = PROV.mob3; while (G3.children.length) G3.remove(G3.children[0]);
  for (const o of PROV.mobler) {
    if (o.k === 'stol') { const m = new THREE.Mesh(new THREE.BoxGeometry(.44, 19 / TZ, .44), f3Mat('#b9895a')); m.position.set(o.x, 9.5 / TZ, o.y); G3.add(m); }
    if (o.k === 'spis') { const m = new THREE.Mesh(new THREE.BoxGeometry(.56, 26 / TZ, .56), f3Mat('#e9e6e0')); m.position.set(o.x, 13 / TZ, o.y); G3.add(m); const p = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, .12, 16), f3Mat('#9aa3b2')); p.position.set(o.x, 26 / TZ + .06, o.y); G3.add(p); }
  }
}
function provRita3D(w, h, ny, zoom = 2) {
  if (!provInit3D()) return null;
  R.time = PROV.T;
  const sc = PROV.sc3, keep = F3.scene; F3.scene = sc;
  const alla = [...PROV.ny, ...PROV.gam];
  for (const f of alla) { const e = F3.sims.get(f.id); if (e) e.root.visible = e.blob.visible = false; }
  for (const e of PROV.gam3.values()) e.root.visible = false;
  for (const f of ny ? PROV.ny : PROV.gam) {
    if (ny) f3Sim(f, 0, 0);
    else f3SimGammal(f, sc, PROV.gam3, f.pose === 'sit' ? 20 : 0).root.visible = true;
  }
  F3.scene = keep;
  // ortografisk kamera snett ovanifrån, som 2D-vyn (32 bildpunkter per ruta åt sidan)
  const k = 45.25 * zoom, cam = PROV.cam;
  cam.left = -w / 2 / k; cam.right = w / 2 / k; cam.top = h * .74 / k; cam.bottom = -h * .26 / k; cam.updateProjectionMatrix();
  const F = PROV.folj && (ny ? PROV.ny : PROV.gam)[0], fx = F ? F.x : 0, fy = F ? F.y : 0;
  cam.position.set(fx + 10, 10 * .816, fy + 10); cam.lookAt(fx, 0, fy);   // origo vid fötterna, som i 2D
  F3.R.setPixelRatio(1); F3.R.setSize(w, h, false); F3.R.render(sc, cam);
  return F3.cv;
}
// F3 och R är const i spelet och syns inte som W.F3 från provsidan
function provKlar3D() { return typeof F3 !== 'undefined' && !!F3.ready; }
