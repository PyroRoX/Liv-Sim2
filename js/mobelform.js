/* Liv_Sim 2 – möblernas formspråk: mjukare byggklossar och material, samma i 2D (Builder) och 3D (Builder3).
   Byggklossarna har samma namn och argument i båda vyerna. u, v och w, d är i rutor (möbelns egna axlar),
   z och h i höjdenheter (45 per ruta) som i B.box.
     B.rbox(u, v, z, w, d, h, col, opt)     rundad låda. opt: r (hörnradie), bev (rundad överkant), mat, side, top, deco
     B.cushion(u, v, z, w, d, h, col, opt)  kudde med buktning och söm. opt: r, seam, mat
     B.leg(u, v, z, h, r, col, opt)         ben från (u, v, z) uppåt. opt: top (radie upptill), du, dv (foten snett ut), foot, live (rörlig: cachas inte)
     B.rod(u, v, z, len, r, col, opt)       liggande cylinder längs u (opt.ax = 'v' längs v), z = underkant, opt.live
     B.slab(u, v, z, w, d, h, col, opt)     tunn skiva med kantlist. opt: edge (kantens färg), r
     B.drape(u, v, z, w, d, h, col, opt)    tyg med veck: duk/överkast (d > 0) eller gardin längs u (d = 0). opt: folds, amp
     B.leaf(u, v, z, len, ang, col, opt)    blad från (u, v, z) åt vinkeln ang. opt: tilt (uppåt), wid, droop
   Material (MAT) ger mönster, glans och kantlinje: B.rbox(..., col, { mat: 'traLjus' }). Utan col används materialets ton. */
'use strict';

const MAT = {
  traLjus: { n: 'Ljust trä', tone: '#d9a86c', pat: 'tra', pa: .22, gloss: .15 },
  tra: { n: 'Trä', tone: '#b07a4a', pat: 'tra', pa: .22, gloss: .15 },
  traMork: { n: 'Mörkt trä', tone: '#6b3f26', pat: 'tra', pa: .3, gloss: .25 },
  tyg: { n: 'Tyg', tone: '#9aa7b8', pat: 'tyg', pa: .16, gloss: 0, rep: 5, pa3: .35 },
  sammet: { n: 'Sammet', tone: '#7a1f3d', pat: 'sammet', pa: .1, gloss: .05, sheen: 1, rep: 1, pa3: 0 },
  lader: { n: 'Läder', tone: '#7a4a2e', pat: 'lader', pa: .2, gloss: .35, rep: 3 },
  metall: { n: 'Metall', tone: '#b9c0cc', pat: 'borstad', pa: .2, gloss: .6 },
  massing: { n: 'Mässing', tone: '#d4a94a', pat: 'borstad', pa: .14, gloss: .75 },
  marmor: { n: 'Marmor', tone: '#f2efe9', pat: 'marmor', pa: .5, gloss: .5 },
  keramik: { n: 'Keramik', tone: '#f4f1ea', pat: null, pa: 0, gloss: .6 },
  glas: { n: 'Glas', tone: '#bfe8f7', pat: null, pa: 0, gloss: .9, alpha: .55, edge: '#5d8fa8' },
  plast: { n: 'Plast', tone: '#e8e4dc', pat: null, pa: 0, gloss: .3 }
};
const mfM = k => (k && MAT[k]) || null;
const mfCol = (col, m) => col || (m ? m.tone : '#cccccc');

// ---- mönsterrutor (64 × 64, genomskinliga, ritas en gång) ----------------------------------------
const MF_TILE = new Map();
function mfTile(k) {
  let cv = MF_TILE.get(k); if (cv) return cv;
  cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round';
  if (k === 'tra') {        // ådring längs rutans x-led
    for (let i = 0; i < 9; i++) {
      const y0 = i * 7.1 + rnd() * 3; c.beginPath(); c.moveTo(0, y0);
      for (let x = 0; x <= 64; x += 8) c.lineTo(x, y0 + Math.sin(x / 64 * Math.PI * 2 + i) * 1.6);
      c.strokeStyle = i % 3 ? 'rgba(60,30,10,.55)' : 'rgba(255,240,215,.6)'; c.lineWidth = i % 3 ? .9 : 1.4; c.stroke();
    }
    c.fillStyle = 'rgba(60,30,10,.6)'; c.beginPath(); c.ellipse(20 + rnd() * 20, 30, 4, 1.6, 0, 0, 7); c.fill();
  } else if (k === 'tyg') { // vävt: fina rutor
    c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 64; y += 4) for (let x = (y / 4) % 2 * 2; x < 64; x += 4) c.fillRect(x, y, 2, 2);
    c.fillStyle = 'rgba(255,255,255,.4)'; for (let y = 2; y < 64; y += 8) c.fillRect(0, y, 64, .7);
  } else if (k === 'sammet') { // mjuk lugg: ljusa och mörka stråk som går runt
    for (let y = 0; y < 64; y++) { const a = Math.sin(y / 64 * Math.PI * 4); c.fillStyle = a > 0 ? `rgba(255,255,255,${a * .5})` : `rgba(0,0,0,${-a * .3})`; c.fillRect(0, y, 64, 1); }
  } else if (k === 'lader') { // porer och några veck
    c.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 90; i++) c.fillRect(rnd() * 64, rnd() * 64, 1, 1);
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = .8; for (let i = 0; i < 4; i++) { const x = rnd() * 64, y = rnd() * 64; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y + 3, x + 12, y + 1); c.stroke(); }
  } else if (k === 'borstad') { // borstad metall: tunna ljusa streck
    for (let y = 0; y < 64; y += 2) { c.fillStyle = `rgba(255,255,255,${.15 + rnd() * .5})`; c.fillRect(0, y, 64, .6); }
  } else if (k === 'marmor') { // ådror
    for (let i = 0; i < 4; i++) {
      c.beginPath(); let x = rnd() * 64, y = 0; c.moveTo(x, y);
      while (y < 64) { x += (rnd() - .5) * 14; y += 6 + rnd() * 6; c.lineTo(x, y); }
      c.strokeStyle = i ? 'rgba(90,90,110,.6)' : 'rgba(90,90,110,.9)'; c.lineWidth = i ? .7 : 1.2; c.stroke();
    }
  }
  MF_TILE.set(k, cv); return cv;
}
const MF_PAT = new WeakMap();
function mfPat(c, k) {
  let m = MF_PAT.get(c); if (!m) { m = {}; MF_PAT.set(c, m); }
  return m[k] || (m[k] = c.createPattern(mfTile(k), 'repeat'));
}
// detaljnivå i 2D: mönster och sömmar bara när man ser dem
function mfLod2() { return (typeof GFX === 'undefined' || GFX.fx !== false) && R.cam.z >= .7; }

// ---- geometri i rutor ----------------------------------------------------------------------------
// rundad rektangel (u, v, w, d, r) som punkter moturs, alltid lika många punkter för samma seg
function mfRound(u, v, w, d, r, seg = 3) {
  r = Math.max(0, Math.min(r, w / 2 - .001, d / 2 - .001));
  const out = [], cs = [[u + w - r, v + d - r, 0], [u + r, v + d - r, 1], [u + r, v + r, 2], [u + w - r, v + r, 3]];
  for (const [cx, cy, q] of cs) for (let i = 0; i <= seg; i++) { const a = (q + i / seg) * Math.PI / 2; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}

// ---- 2D ------------------------------------------------------------------------------------------
function mfFill(c, pts, fill, stroke, lw) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); } }
// mönster på en yta: ax och ay är skärmvektorerna för en ruta i mönstrets x- och y-led, org dess hörn
function mfPatFill(c, pts, k, a, ax, ay, org) {
  const p = mfPat(c, k); if (!p) return;
  try { p.setTransform(new DOMMatrix([ax[0] / 64, ax[1] / 64, ay[0] / 64, ay[1] / 64, org[0], org[1]])); } catch (e) { return; }
  c.save(); c.globalAlpha = a; mfFill(c, pts, p); c.restore();
}
// prisma med rundad överkant: yttre kontur (lokala punkter) från z0, rundningen upp till den inre konturen vid z1
function mfPrism2(c, o, outL, inL, z0, z1, bev, col, opt) {
  const m = opt.m, side = opt.side || col, top = opt.top || shade(col, .12), n = outL.length;
  const Wo = outL.map(([a, b]) => tf(o, a, b)), Wi = inL.map(([a, b]) => tf(o, a, b));
  let cx = 0, cy = 0; for (const p of Wo) { cx += p[0]; cy += p[1]; } cx /= n; cy /= n;
  const zt = z1 - bev, vis = [], amt = [];
  for (let i = 0; i < n; i++) {
    const a = Wo[i], b = Wo[(i + 1) % n]; let nx = b[1] - a[1], ny = a[0] - b[0];
    if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
    const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    vis.push(nx + ny > 1e-4); const px = Math.max(0, nx), py = Math.max(0, ny);
    amt.push(-.06 - .14 * (px / ((px + py) || 1)));
  }
  const I = (p, z) => iso(p[0], p[1], z), lod = mfLod2(), alpha = m && m.alpha;
  if (alpha != null) { c.save(); c.globalAlpha = alpha; }
  for (let i = 0; i < n; i++) {
    if (!vis[i]) continue; const j = (i + 1) % n;
    const q = [I(Wo[i], z0), I(Wo[j], z0), I(Wo[j], zt), I(Wo[i], zt)], f = shade(side, amt[i]);
    mfFill(c, q, f, f, .7);
    if (lod && m && m.pat && opt.pat !== false && Math.hypot(Wo[j][0] - Wo[i][0], Wo[j][1] - Wo[i][1]) > .12) {
      const e0 = I(Wo[i], z1), e1 = I(Wo[j], z1), L = Math.hypot(Wo[j][0] - Wo[i][0], Wo[j][1] - Wo[i][1]) || 1;
      mfPatFill(c, q, m.pat, m.pa, [(e1[0] - e0[0]) / L, (e1[1] - e0[1]) / L], [0, 45], e0);
    }
    if (bev > 0) { const f2 = shade(side, amt[i] + .14); mfFill(c, [I(Wo[i], zt), I(Wo[j], zt), I(Wi[j], z1), I(Wi[i], z1)], f2, f2, .7); }
  }
  // ovansidan
  const T = Wi.map(p => I(p, z1));
  mfFill(c, T, top);
  if (lod && m && m.pat && opt.pat !== false) {
    const o0 = opt.P(0, 0, z1), ou = opt.P(1, 0, z1), ov = opt.P(0, 1, z1);
    mfPatFill(c, T, m.pat, m.pa, [ou[0] - o0[0], ou[1] - o0[1]], [ov[0] - o0[0], ov[1] - o0[1]], o0);
  }
  if (m && m.sheen && lod) { const [sx, sy] = I([cx, cy], z1), g = c.createRadialGradient(sx, sy, 0, sx, sy, 30); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.save(); c.fillStyle = g; mfFill(c, T, g); c.restore(); }
  // glans: en ljus strimma längs framkanten upptill
  if (m && m.gloss >= .4 && lod) {
    c.save(); c.strokeStyle = `rgba(255,255,255,${m.gloss * .55})`; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i < n; i++) if (vis[i]) { const a = I(Wi[i], z1 + .2), b = I(Wi[(i + 1) % n], z1 + .2); c.moveTo(a[0], a[1] - 1.2); c.lineTo(b[0], b[1] - 1.2); }
    c.stroke(); c.restore();
  }
  // konturen: siluetten mörk, framkanten upptill mjuk
  const edge = (m && m.edge) || OUT;
  let i0 = vis.findIndex((v, i) => v && !vis[(i - 1 + n) % n]); if (i0 < 0) i0 = 0;
  c.beginPath(); let p = I(Wi[i0], z1); c.moveTo(p[0], p[1]); p = I(Wo[i0], zt); c.lineTo(p[0], p[1]); p = I(Wo[i0], z0); c.lineTo(p[0], p[1]);
  let k = i0; while (vis[k % n] && k < i0 + n) { k++; p = I(Wo[k % n], z0); c.lineTo(p[0], p[1]); }
  p = I(Wo[k % n], zt); c.lineTo(p[0], p[1]); p = I(Wi[k % n], z1); c.lineTo(p[0], p[1]);
  c.strokeStyle = edge; c.lineWidth = 1.3; c.stroke();
  c.beginPath(); for (let i = 0; i < n; i++) if (!vis[i]) { const a = T[i], b = T[(i + 1) % n]; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke();
  c.beginPath(); for (let i = 0; i < n; i++) if (vis[i]) { const a = T[i], b = T[(i + 1) % n]; c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  c.strokeStyle = 'rgba(59,47,74,.35)'; c.lineWidth = .9; c.stroke();
  if (alpha != null) c.restore();
  return { vis, T, Wi };
}
function mfDeco2(c, o, P, deco) {
  for (const d of deco || []) {
    if (!d || (d.f && !faceVis(o, d.f))) continue;
    if (d.fn) { d.fn(c, P); continue; }
    c.save(); if (d.a != null) c.globalAlpha = d.a; poly(c, d.pts.map(p => P(...p)), d.c, d.s === 0 ? null : (d.s || OUT), d.lw || 1); c.restore();
  }
}
function mfWBox(o, u, v, w, d) { const [ax, ay] = tf(o, u, v), [bx, by] = tf(o, u + w, v + d); return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)]; }

// färdigritade delar: varje del ritas en gång per zoom och möbelläge och läggs sedan ut som en bild
const MF_C = new Map();   // skala -> Map(nyckel -> { cv, ox, oy })
let MF_CACHE = true;
// vattnet sjunker hela tiden: bara torr eller inte (under 25) syns på växten
// smutsen och klockslagen syns inte på själva möbeln (dammet ritas ovanpå, hemmet.js): annars ritas hela möbeln om varje gång någon använder den
const MF_EJ = new Set(['id', 'x', 'y', 'lv', 'dirt', 'shine', 'brokeAt']);
function mfOKey(o) { let k = ''; for (const f in o) if (!MF_EJ.has(f)) { const v = o[f]; if (v != null && typeof v !== 'object' && typeof v !== 'function') k += f + ':' + (f === 'water' ? v < 25 : v) + ','; } return k; }
const MF_PX = { n: 0, max: 8e6 };   // bildpunkter i alla färdiga bilder (4 byte styck)
function mfFree(e) { if (!e) return; MF_PX.n -= e.cv.width * e.cv.height; e.cv.width = 0; e.cv.height = 0; }   // nollställd duk frigörs direkt (Safari)
function mfDrop(sk) { const M = MF_C.get(sk); if (!M) return; for (const e of M.values()) mfFree(e); MF_C.delete(sk); }
const MF_TID = { on: false, t: 0, ms: 5, zoom: false, z: 0, vid: 0 };   // on: bara i spelslingan (main.js), t: tid för nya bilder i bildrutan, zoom: kameran zoomar just nu
function mfBildruta(nu) { const z = R.cam.z * R.dpr; if (Math.abs(z - MF_TID.z) > 1e-6) { MF_TID.z = z; MF_TID.vid = nu; } MF_TID.zoom = nu - MF_TID.vid < 160; MF_TID.t = 0; MF_TID.on = true; }
function mfSkala(c, T, e, ax, ay) { const q = T.a / e.s; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(e.cv, T.a * (ax + e.ox) + T.e - q, T.d * (ay + e.oy) + T.f - q, e.cv.width * q, e.cv.height * q); c.setTransform(T.a, T.b, T.c, T.d, T.e, T.f); }
function mfCached(c, key, x0, y0, x1, y1, ax, ay, f) {
  const T = c.getTransform();
  if (!MF_CACHE || T.b || T.c || Math.abs(T.a - T.d) > 1e-6 || T.a < .15) { f(c); return; }
  let sk = T.a.toFixed(4), M = MF_C.get(sk), e = M && M.get(key), s = T.a; const tid = MF_TID.on && c === R.c;
  // medan man zoomar, eller när bildrutans tid för nya bilder är slut: låna bilden från en annan zoomnivå
  if (!e && tid && (MF_TID.zoom || MF_TID.t > MF_TID.ms)) {
    const k2 = key.endsWith('|L') ? key.slice(0, -2) : key + '|L';
    for (const M2 of [...MF_C.values()].reverse()) { const e2 = M2 !== M && (M2.get(key) || M2.get(k2)); if (e2) { mfSkala(c, T, e2, ax, ay); return; } }
    if (MF_TID.zoom && MF_C.size) { sk = [...MF_C.keys()].pop(); M = MF_C.get(sk); s = M.s; e = M.get(key); }   // saknas överallt: rita i den senaste nivån i stället för en ny per bildruta
  }
  if (!M) { M = new Map(); M.s = s; MF_C.set(sk, M); if (MF_C.size > 3) mfDrop(MF_C.keys().next().value); }
  if (!e) {
    const t0 = tid ? performance.now() : 0, w = Math.ceil((x1 - x0) * s) + 2, h = Math.ceil((y1 - y0) * s) + 2;
    if (w * h > 2e6 || w < 1 || h < 1) { f(c); return; }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    g.setTransform(s, 0, 0, s, -x0 * s + 1, -y0 * s + 1); g.lineJoin = 'round'; g.lineCap = 'round';
    try { f(g); } catch (er) { tyst(er); }
    e = { cv, s, ox: x0 - ax, oy: y0 - ay }; M.set(key, e); if (tid) MF_TID.t += performance.now() - t0; MF_PX.n += w * h;
    if (M.size > 2500) { const k0 = M.keys().next().value, e0 = M.get(k0); M.delete(k0); mfFree(e0); }
    // tak på minnet (ca 32 MB): släpp först andra zoomnivåer, sedan de äldsta bilderna (de ritas om vid behov, likadana)
    while (MF_PX.n > MF_PX.max && MF_C.size > 1 && MF_C.keys().next().value !== sk) mfDrop(MF_C.keys().next().value);
    while (MF_PX.n > MF_PX.max && M.size > 1) { const k0 = M.keys().next().value, e0 = M.get(k0); M.delete(k0); mfFree(e0); }
  }
  if (e.s !== T.a && Math.abs(e.s - T.a) > 1e-4) { mfSkala(c, T, e, ax, ay); return; }
  c.setTransform(1, 0, 0, 1, 0, 0);   // bara transformen ändras: sätt tillbaka den i stället för save/restore (som kopierar hela läget)
  c.drawImage(e.cv, Math.round(T.a * (ax + e.ox) + T.e - 1), Math.round(T.d * (ay + e.oy) + T.f - 1)); c.setTransform(T.a, T.b, T.c, T.d, T.e, T.f);   // sex tal är 3–4× snabbare än att ge matrisen
}

function mfAdd2(B, o) {
  const P = B.P, okey = o.t + '|' + mfOKey(o) + (OBJ[o.t] && OBJ[o.t].sz ? seasonOf()[0] : ''); let pi = 0;   // sz: ser olika ut per årstid
  const push = (x0, y0, x1, y1, z0, z1, draw, live) => {
    const k = okey + '|' + (pi++);
    B.prims.push({ x0, y0, x1, y1, z0, z1, ref: { k: 'obj', id: o.id }, mf: !live, draw: live ? draw : c => {
      const sx0 = iso(x0, y1, 0)[0] - 10, sx1 = iso(x1, y0, 0)[0] + 10, sy0 = (x0 + y0) * HHt - z1 - ZOFF - 12, sy1 = (x1 + y1) * HHt - z0 - ZOFF + 10;
      const [ox, oy] = tf(o, 0, 0), [ax, ay] = iso(ox, oy, 0);
      mfCached(c, k + (mfLod2() ? '' : '|L'), sx0, sy0, sx1, sy1, ax, ay, draw);
    } });
  };
  B.rbox = function (u, v, z, w, d, h, col, opt = {}) {
    const m = mfM(opt.mat); col = mfCol(col, m);
    const r = opt.r ?? .08, bev = Math.min(opt.bev ?? Math.min(h * .25, 3), h * .6), ins = Math.min(opt.ins ?? bev / 30, w / 3, d / 3);
    // hörnen räknas först när delen ritas (en färdig bild ritas inte om), inte varje gång möbeln byggs
    let outL, inL;
    const [x0, y0, x1, y1] = mfWBox(o, u, v, w, d);
    push(x0, y0, x1, y1, z, z + h, c => { if (!outL) { outL = mfRound(u, v, w, d, r); inL = mfRound(u + ins, v + ins, w - 2 * ins, d - 2 * ins, Math.max(0, r - ins)); } mfPrism2(c, o, outL, inL, z, z + h, bev, col, { ...opt, m, P }); if (opt.deco) mfDeco2(c, o, P, opt.deco); }, opt.live);
  };
  B.slab = function (u, v, z, w, d, h, col, opt = {}) {
    B.rbox(u, v, z, w, d, h, col, { r: opt.r ?? .03, bev: Math.min(1.2, h * .4), side: opt.edge || shade(mfCol(col, mfM(opt.mat)), -.12), ...opt });
  };
  B.cushion = function (u, v, z, w, d, h, col, opt = {}) {
    const m = mfM(opt.mat || 'tyg'); col = mfCol(col, m);
    const r = opt.r ?? Math.min(.2, Math.min(w, d) * .3), bev = Math.min(h * .55, 7), ins = Math.min(.09, w / 4, d / 4);
    let outL, inL, sL;
    const [x0, y0, x1, y1] = mfWBox(o, u, v, w, d);
    push(x0, y0, x1, y1, z, z + h, c => {
      if (!outL) { outL = mfRound(u, v, w, d, r); inL = mfRound(u + ins, v + ins, w - 2 * ins, d - 2 * ins, Math.max(.02, r - ins)); sL = mfRound(u + ins * .45, v + ins * .45, w - ins * .9, d - ins * .9, Math.max(.02, r - ins * .45)); }
      const R2 = mfPrism2(c, o, outL, inL, z, z + h, bev, col, { ...opt, m, P });
      if (!mfLod2()) return;
      // buktning: mjuk ljus fläck mitt på
      const [mx, my] = tf(o, u + w / 2, v + d / 2), [sx, sy] = iso(mx, my, z + h), rr = Math.max(8, Math.min(w, d) * 30);
      const g = c.createRadialGradient(sx, sy - 1, 0, sx, sy, rr); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      mfFill(c, R2.T, g);
      // söm runt kanten
      if (opt.seam !== false) { c.save(); c.setLineDash([2.2, 2]); c.strokeStyle = shade(col, -.35); c.lineWidth = .8; c.globalAlpha = .75; const S = sL.map(([a, b]) => P(a, b, z + h - bev * .55)); mfFill(c, S, null, shade(col, -.35), .8); c.restore(); }
    });
  };
  // B.orb: samma kula som B.ball men cachad (B.ball cachas inte, för sådant som rör sig)
  B.orb = function (u, v, z, r, col, opt = {}) { B.ball(u, v, z, r, col, opt); const p = B.prims.pop(); push(p.x0, p.y0, p.x1, p.y1, p.z0, p.z1, p.draw, opt.live); };
  B.leg = function (u, v, z, h, r, col, opt = {}) {
    const m = mfM(opt.mat); col = mfCol(col, m);
    const rt = opt.top ?? r, du = opt.du || 0, dv = opt.dv || 0;
    const [x0, y0, x1, y1] = mfWBox(o, Math.min(u, u + du) - r, Math.min(v, v + dv) - r, Math.abs(du) + 2 * r, Math.abs(dv) + 2 * r);
    push(x0, y0, x1, y1, z, z + h, c => {
      const T = P(u, v, z + h), F = P(u + du, v + dv, z), a = rt * 40, b = r * 40;
      const g = c.createLinearGradient(Math.min(T[0], F[0]) - a, 0, Math.max(T[0], F[0]) + a, 0); g.addColorStop(0, shade(col, .1)); g.addColorStop(.45, col); g.addColorStop(1, shade(col, -.3));
      mfFill(c, [[T[0] - a, T[1]], [T[0] + a, T[1]], [F[0] + b, F[1]], [F[0] - b, F[1]]], g, (m && m.edge) || OUT, 1);
      c.beginPath(); c.ellipse(F[0], F[1], b, b * .5, 0, 0, Math.PI); c.fillStyle = opt.foot || shade(col, -.25); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    }, opt.live);
  };
  B.rod = function (u, v, z, len, r, col, opt = {}) {
    const m = mfM(opt.mat); col = mfCol(col, m);
    const alongV = opt.ax === 'v', [x0, y0, x1, y1] = mfWBox(o, alongV ? u - r : u, alongV ? v : v - r, alongV ? 2 * r : len, alongV ? len : 2 * r);
    push(x0, y0, x1, y1, z, z + r * 90, c => {
      const zc = z + r * 45, A = P(u, v, zc), Bp = alongV ? P(u, v + len, zc) : P(u + len, v, zc), R0 = r * 45;
      c.save(); c.lineCap = 'butt';
      c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(Bp[0], Bp[1]); c.strokeStyle = (m && m.edge) || OUT; c.lineWidth = R0 * 2 + 2.4; c.stroke();
      c.strokeStyle = shade(col, -.12); c.lineWidth = R0 * 2; c.stroke();
      c.beginPath(); c.moveTo(A[0], A[1] - R0 * .45); c.lineTo(Bp[0], Bp[1] - R0 * .45); c.strokeStyle = shade(col, .3); c.lineWidth = Math.max(.8, R0 * .55); c.stroke();
      c.restore();
      // synliga änden
      const [ex, ey] = (A[1] > Bp[1] ? A : Bp);
      c.beginPath(); c.ellipse(ex, ey, R0 * .62, R0, alongV ? -.5 : .5, 0, 7); c.fillStyle = shade(col, .08); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    }, opt.live);
  };
  B.drape = function (u, v, z, w, d, h, col, opt = {}) {
    const m = mfM(opt.mat || 'tyg'); col = mfCol(col, m);
    const folds = opt.folds ?? Math.max(2, Math.round((w + d) * 3)), amp = opt.amp ?? .035, curtain = d < .02;
    const [x0, y0, x1, y1] = mfWBox(o, u - amp, v - amp, w + 2 * amp, Math.max(d, .02) + 2 * amp);
    push(x0, y0, x1, y1, z, z + h, c => {
      const z1 = z + h, edges = curtain ? [[[u, v], [u + w, v], [0, 1]]] : [[[u, v + d], [u + w, v + d], [0, 1]], [[u + w, v + d], [u + w, v], [1, 0]], [[u + w, v], [u, v], [0, -1]], [[u, v], [u, v + d], [-1, 0]]];
      for (const [a, b, [nu, nv]] of edges) {
        const [wx, wy] = tfDir(o, nu, nv);
        if (!curtain && wx + wy <= 1e-4) continue;
        const front = curtain || true, amt = curtain ? -.04 : (-.06 - .14 * (Math.max(0, wx) / ((Math.max(0, wx) + Math.max(0, wy)) || 1)));
        const N = Math.round(Math.max(6, folds * 4 * (Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(w, d || w)))), top = [], bot = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N, s = Math.sin(t * Math.PI * 2 * Math.max(1, Math.round(folds * Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(w, .01))));
          const pu = a[0] + (b[0] - a[0]) * t, pv = a[1] + (b[1] - a[1]) * t;
          top.push(P(pu, pv, z1)); bot.push(P(pu + nu * amp * (s + 1) * .5, pv + nv * amp * (s + 1) * .5, z + (s + 1) * 1.2));
        }
        const base = shade(col, amt);
        mfFill(c, [...top, ...bot.slice().reverse()], base, base, .6);
        // veck: mörka och ljusa ränder
        if (front && mfLod2()) for (let i = 0; i < N; i++) {
          const t = (i + .5) / N, s = Math.sin(t * Math.PI * 2 * Math.max(1, Math.round(folds * Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(w, .01))));
          if (Math.abs(s) < .5) continue;
          c.save(); c.globalAlpha = .22; mfFill(c, [top[i], top[i + 1], bot[i + 1], bot[i]], s > 0 ? '#ffffff' : '#000000'); c.restore();
        }
        c.beginPath(); c.moveTo(top[0][0], top[0][1]); c.lineTo(bot[0][0], bot[0][1]); for (const p of bot) c.lineTo(p[0], p[1]); c.lineTo(top[N][0], top[N][1]);
        c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
      }
      if (!curtain && !opt.noTop) {
        const T = [[u, v], [u + w, v], [u + w, v + d], [u, v + d]].map(([a, b]) => P(a, b, z1));
        mfFill(c, T, shade(col, .12), OUT, 1.1);
        if (mfLod2() && m.pat) { const o0 = P(0, 0, z1), ou = P(1, 0, z1), ov = P(0, 1, z1); mfPatFill(c, T, m.pat, m.pa, [ou[0] - o0[0], ou[1] - o0[1]], [ov[0] - o0[0], ov[1] - o0[1]], o0); }
      } else if (curtain) { const a = P(u, v, z1), b = P(u + w, v, z1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); }
    });
  };
  B.leaf = function (u, v, z, len, ang, col, opt = {}) {
    const tilt = opt.tilt ?? .5, wid = opt.wid ?? .32, droop = opt.droop ?? .25;
    const du = Math.cos(ang) * Math.cos(tilt) * len, dv = Math.sin(ang) * Math.cos(tilt) * len, dz = (Math.sin(tilt) - droop) * len * 45;
    const [x0, y0, x1, y1] = mfWBox(o, Math.min(u, u + du), Math.min(v, v + dv), Math.abs(du) + .02, Math.abs(dv) + .02);
    push(x0, y0, x1, y1, z, z + Math.max(0, Math.sin(tilt) * len * 45) + 1, c => {
      const A = P(u, v, z), M = P(u + du * .5, v + dv * .5, z + (Math.sin(tilt) * len * 45) * .75), T = P(u + du, v + dv, z + dz);
      let px = -(T[1] - A[1]), py = T[0] - A[0]; const L = Math.hypot(px, py) || 1, ww = wid * len * 40; px = px / L * ww; py = py / L * ww * .75;
      c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(M[0] + px, M[1] + py, T[0], T[1]); c.quadraticCurveTo(M[0] - px, M[1] - py, A[0], A[1]); c.closePath();
      c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = .9; c.stroke();
      c.save(); c.clip(); c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(M[0] + px, M[1] + py, T[0], T[1]); c.quadraticCurveTo(M[0], M[1], A[0], A[1]); c.fillStyle = shade(col, .15); c.fill(); c.restore();
      c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(M[0], M[1], T[0], T[1]); c.strokeStyle = shade(col, -.35); c.lineWidth = .7; c.stroke();
    });
  };
  return B;
}

// ---- 3D ------------------------------------------------------------------------------------------
function mfMat3(col, m, alpha) {
  const a = alpha ?? (m && m.alpha) ?? 1, k = 'mf|' + col + '|' + (m ? m.n : '') + '|' + a;
  let mt = F3.mats.get(k); if (mt) return mt;
  const { c } = f3Col(col), gl = m ? m.gloss : 0;
  let map = null;
  if (m && m.pat) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.globalAlpha = Math.min(1, m.pa * (m.pa3 ?? 1.3)); if (x.globalAlpha > 0) x.drawImage(mfTile(m.pat), 0, 0, 128, 128);
    map = f3Tex(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; if (m.rep) map.repeat.set(m.rep, m.rep);
  }
  const P0 = { color: map ? 0xffffff : new THREE.Color().setStyle(c).convertSRGBToLinear(), map, side: THREE.DoubleSide, transparent: a < 1, opacity: a, depthWrite: a >= .95 };
  // glans (Phong) bara på glas: den kostar mycket i 3D, resten är matt (Lambert) med mönster
  mt = gl >= .85 ? new THREE.MeshPhongMaterial({ ...P0, shininess: 12 + gl * 70, specular: new THREE.Color(gl * .28, gl * .28, gl * .26) }) : new THREE.MeshLambertMaterial(P0);
  F3.mats.set(k, mt); return mt;
}
function mfShape3(w, d, r) {
  const s = new THREE.Shape(), x0 = -w / 2, y0 = -d / 2; r = Math.max(0, Math.min(r, w / 2 - .001, d / 2 - .001));
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); if (r) s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + d - r); if (r) s.quadraticCurveTo(x0 + w, y0 + d, x0 + w - r, y0 + d);
  s.lineTo(x0 + r, y0 + d); if (r) s.quadraticCurveTo(x0, y0 + d, x0, y0 + d - r);
  s.lineTo(x0, y0 + r); if (r) s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}
// rundad låda som geometri (sparas och återanvänds): botten vid y = 0
function mfRGeo(w, d, hz, r, bevT, ins, segs) {
  const k = `mfr${w.toFixed(3)}|${d.toFixed(3)}|${hz.toFixed(3)}|${r.toFixed(3)}|${bevT.toFixed(3)}|${ins.toFixed(3)}|${segs}`;
  let g = F3.geo.get(k); if (g) return g;
  bevT = Math.min(bevT, hz / 2 - .001); ins = Math.min(ins, w / 2 - .002, d / 2 - .002);
  const bev = bevT > .002 && ins > .002, depth = Math.max(.002, hz - (bev ? 2 * bevT : 0));
  g = new THREE.ExtrudeGeometry(mfShape3(w - (bev ? 2 * ins : 0), d - (bev ? 2 * ins : 0), Math.max(0, r - (bev ? ins : 0))),
    { depth, bevelEnabled: bev, bevelThickness: bevT, bevelSize: ins, bevelSegments: segs, curveSegments: 4 });
  g.rotateX(-Math.PI / 2); g.translate(0, bev ? bevT : 0, 0); g.computeVertexNormals();
  F3.geo.set(k, g); return g;
}
// dekor (luckor, handtag, sömmar) på en rundad låda: en genomskinlig låda utanpå med målade sidor
function mfDecal3(grp, decos, u, v, z, w, d, h) {
  const faces = ['right', 'left', 'top', 'bottom', 'front', 'back'], mats = [];
  let any = false;
  for (const name of faces) {
    const list = decos.filter(x => x && (x.f || 'front') === name);
    if (!list.length) { mats.push(MF_NONE()); continue; }
    any = true;
    const z1 = z + h, wpx = (name === 'left' || name === 'right') ? d * TZ : w * TZ, hpx = name === 'top' ? d * TZ : h;
    const cw = Math.min(1024, Math.max(8, Math.ceil(wpx * S3F))), ch = Math.min(1024, Math.max(8, Math.ceil(hpx * S3F)));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const c = cv.getContext('2d');
    c.setTransform(cw / Math.max(wpx, .01), 0, 0, ch / Math.max(hpx, .01), 0, 0); c.lineJoin = 'round'; c.lineCap = 'round';
    const P = name === 'front' ? (uu, vv, zz) => [(uu - u) * TZ, z1 - zz] : name === 'back' ? (uu, vv, zz) => [(u + w - uu) * TZ, z1 - zz]
      : name === 'right' ? (uu, vv, zz) => [(v + d - vv) * TZ, z1 - zz] : name === 'left' ? (uu, vv, zz) => [(vv - v) * TZ, z1 - zz] : (uu, vv, zz) => [(uu - u) * TZ, (vv - v) * TZ];
    for (const dd of list) { try { if (dd.fn) { dd.fn(c, P); continue; } c.save(); if (dd.a != null) c.globalAlpha = dd.a; poly(c, dd.pts.map(p => P(...p)), dd.c, dd.s === 0 ? null : (dd.s || OUT), dd.lw || 1); c.restore(); } catch (e) { tyst(e); } }
    const m = new THREE.MeshLambertMaterial({ map: f3Tex(cv), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }); m.userData.own = 1; mats.push(m);
  }
  if (!any) return;
  const hz = h / TZ, ms = new THREE.Mesh(f3Box(w + .004, hz + .004, d + .004), mats); ms.position.set(u + w / 2, z / TZ + hz / 2, v + d / 2); ms.renderOrder = 1; grp.add(ms);
}
let MF_NONE_M = null;
const MF_NONE = () => MF_NONE_M || (MF_NONE_M = new THREE.MeshBasicMaterial({ visible: false }));
function mfLine3(grp, pts, col) {
  const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(...p))); g.userData.own = 1;
  const l = new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color: new THREE.Color().setStyle(col).convertSRGBToLinear(), transparent: true, opacity: .7 })); l.material.userData.own = 1; grp.add(l);
}
function mfDrapeGeo(w, d, hz, folds, amp) {
  const k = `mfd${w.toFixed(3)}|${d.toFixed(3)}|${hz.toFixed(3)}|${folds}|${amp.toFixed(3)}`;
  let g = F3.geo.get(k); if (g) return g;
  const curtain = d < .02, path = curtain ? [[0, 0], [w, 0]] : [[0, d], [w, d], [w, 0], [0, 0], [0, d]], pos = [], idx = [];
  const norm = curtain ? [[0, 1]] : [[0, 1], [1, 0], [0, -1], [-1, 0]];
  let col = 0;
  for (let e = 0; e < path.length - 1; e++) {
    const [a, b] = [path[e], path[e + 1]], [nu, nv] = norm[e], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nf = Math.max(1, Math.round(folds * L / Math.max(w, .01))), N = Math.max(6, nf * 6);
    for (let i = 0; i <= N; i++) {
      const t = i / N, s = (Math.sin(t * Math.PI * 2 * nf) + 1) * .5, pu = a[0] + (b[0] - a[0]) * t, pv = a[1] + (b[1] - a[1]) * t;
      pos.push(pu, hz, pv, pu + nu * amp * s * .4, hz * .5, pv + nv * amp * s * .4, pu + nu * amp * s, s * .03, pv + nv * amp * s);
      if (i) { const p0 = (col - 1) * 3, p1 = col * 3; for (let r = 0; r < 2; r++) idx.push(p0 + r, p1 + r, p0 + r + 1, p1 + r, p1 + r + 1, p0 + r + 1); }
      col++;
    }
    col = pos.length / 9;
  }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  F3.geo.set(k, g); return g;
}
function mfLeafGeo(len, wid, droop) {
  const k = `mfl${len.toFixed(3)}|${wid.toFixed(2)}|${droop.toFixed(2)}`;
  let g = F3.geo.get(k); if (g) return g;
  const s = new THREE.Shape(), ww = wid * len * .5;
  s.moveTo(0, 0); s.quadraticCurveTo(len * .5, ww * 2, len, 0); s.quadraticCurveTo(len * .5, -ww * 2, 0, 0);
  g = new THREE.ShapeGeometry(s, 6); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -droop * len * (x / len) ** 2 + Math.abs(y) * .35); }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  F3.geo.set(k, g); return g;
}

function mfAdd3(B, o) {
  const grp = B.group, add = (geo, mat, x, y, zz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, zz); grp.add(m); return m; };
  B.orb = B.ball;
  B.rbox = function (u, v, z, w, d, h, col, opt = {}) {
    const m = mfM(opt.mat); col = mfCol(col, m);
    const r = opt.r ?? .08, bev = Math.min(opt.bev ?? Math.min(h * .25, 3), h * .6), ins = Math.min(opt.ins ?? bev / 30, w / 3, d / 3), hz = Math.max(h / TZ, .004);
    const g = mfRGeo(w, d, hz, r, bev / TZ, ins, opt.segs || 2), side = mfMat3(opt.side || col, m), top = opt.top ? mfMat3(opt.top, m) : mfMat3(col, m);
    add(g, [top, side], u + w / 2, z / TZ, v + d / 2);
    if (opt.deco && opt.deco.length) mfDecal3(grp, opt.deco, u, v, z, w, d, h);
  };
  B.slab = function (u, v, z, w, d, h, col, opt = {}) {
    B.rbox(u, v, z, w, d, h, col, { r: opt.r ?? .03, bev: Math.min(1.2, h * .4), side: opt.edge || shade(mfCol(col, mfM(opt.mat)), -.12), ...opt });
  };
  B.cushion = function (u, v, z, w, d, h, col, opt = {}) {
    const m = mfM(opt.mat || 'tyg'); col = mfCol(col, m);
    const r = opt.r ?? Math.min(.2, Math.min(w, d) * .3), hz = Math.max(h / TZ, .01), bevT = Math.min(hz * .45, 7 / TZ), ins = Math.min(.09, w / 4, d / 4);
    add(mfRGeo(w, d, hz, r, bevT, ins, 3), mfMat3(col, m), u + w / 2, z / TZ, v + d / 2);
    if (opt.seam !== false) {
      const sL = mfRound(u + ins * .45, v + ins * .45, w - ins * .9, d - ins * .9, Math.max(.02, r - ins * .45));
      mfLine3(grp, sL.map(([a, b]) => [a, (z + h) / TZ - bevT * .55, b]), shade(col, -.35));
    }
    if (opt.deco && opt.deco.length) mfDecal3(grp, opt.deco, u, v, z, w, d, h);
  };
  B.leg = function (u, v, z, h, r, col, opt = {}) {
    const m = mfM(opt.mat); col = mfCol(col, m);
    const rt = opt.top ?? r, du = opt.du || 0, dv = opt.dv || 0, hz = h / TZ, L = Math.hypot(du, dv, hz) || .01;
    const k = `mfleg${rt.toFixed(3)}|${r.toFixed(3)}|${L.toFixed(3)}`;
    let g = F3.geo.get(k); if (!g) { g = new THREE.CylinderGeometry(Math.max(rt, .003), Math.max(r, .003), L, 10); F3.geo.set(k, g); }
    const ms = add(g, mfMat3(col, m), u + du / 2, z / TZ + hz / 2, v + dv / 2);
    ms.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-du, hz, -dv).normalize());
    if (opt.foot) { const kf = `mffoot${r.toFixed(3)}`; let gf = F3.geo.get(kf); if (!gf) { gf = new THREE.CylinderGeometry(r * 1.15, r * 1.15, .02, 10); F3.geo.set(kf, gf); } add(gf, mfMat3(opt.foot, MAT.massing), u + du, z / TZ + .01, v + dv); }
  };
  B.rod = function (u, v, z, len, r, col, opt = {}) {
    const m = mfM(opt.mat); col = mfCol(col, m);
    const k = `mfrod${r.toFixed(3)}|${len.toFixed(3)}`;
    let g = F3.geo.get(k); if (!g) { g = new THREE.CylinderGeometry(r, r, len, 12); F3.geo.set(k, g); }
    const alongV = opt.ax === 'v', ms = add(g, mfMat3(col, m), alongV ? u : u + len / 2, z / TZ + r, alongV ? v + len / 2 : v);
    if (alongV) ms.rotation.x = Math.PI / 2; else ms.rotation.z = Math.PI / 2;
  };
  B.drape = function (u, v, z, w, d, h, col, opt = {}) {
    const m = mfM(opt.mat || 'tyg'); col = mfCol(col, m);
    const folds = opt.folds ?? Math.max(2, Math.round((w + d) * 3)), amp = opt.amp ?? .035, hz = h / TZ, mat = mfMat3(col, m);
    add(mfDrapeGeo(w, d, hz, folds, amp), mat, u, z / TZ, v);
    if (d >= .02 && !opt.noTop) { const k = `mfpl${w.toFixed(3)}|${d.toFixed(3)}`; let g = F3.geo.get(k); if (!g) { g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); F3.geo.set(k, g); } add(g, mat, u + w / 2, z / TZ + hz, v + d / 2); }
  };
  B.leaf = function (u, v, z, len, ang, col, opt = {}) {
    const tilt = opt.tilt ?? .5, wid = opt.wid ?? .32, droop = opt.droop ?? .25;
    const ms = add(mfLeafGeo(len, wid, droop), mfMat3(col, null), u, z / TZ, v);
    ms.rotation.order = 'YZX'; ms.rotation.set(0, -ang, tilt);
  };
  return B;
}

// ---- in i byggarna -------------------------------------------------------------------------------
{ const _B = Builder; Builder = function (o) { return mfAdd2(_B(o), o); }; }
// slår ihop en färdig möbels delar som har samma material till ett nät: färre ritanrop i 3D-vyn.
// Används bara på möbler som inte rör sig (de rörliga byggs om flera gånger i sekunden).
function mfMerge3(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), sigs = new Map(), meshes = [];
  g.traverse(m => {
    if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.visible || m.morphTargetInfluences || m.renderOrder) return;
    const ge = m.geometry; if (!ge || !ge.attributes.position) return;
    meshes.push(m);
  });
  if (meshes.length < 2) return;
  for (const m of meshes) {
    const ge = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); ge.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const sig = Object.keys(ge.attributes).sort().join(','), n = ge.attributes.position.count, mats = Array.isArray(m.material) ? m.material : [m.material];
    const S = sigs.get(sig) || sigs.set(sig, { mats: new Map(), meshes: [] }).get(sig); S.meshes.push(m);
    const add = (mat, start, count) => { if (!mat || count <= 0) return; (S.mats.get(mat) || S.mats.set(mat, []).get(mat)).push([ge, start, count]); };
    if (Array.isArray(m.material) && ge.groups.length) for (const gr of ge.groups) add(mats[gr.materialIndex], gr.start, Math.min(gr.count, n - gr.start));
    else add(mats[0], 0, n);
  }
  for (const [sig, S] of sigs) {
    if (S.meshes.length < 2) continue;
    const names = sig.split(','), out = new THREE.BufferGeometry(), matList = [];
    let total = 0; for (const rs of S.mats.values()) for (const r of rs) total += r[2];
    const arrs = {}, sizes = {};
    for (const nm of names) { const a0 = S.mats.values().next().value[0][0].attributes[nm]; sizes[nm] = a0.itemSize; arrs[nm] = new Float32Array(total * a0.itemSize); }
    let v = 0;
    for (const [mat, rs] of S.mats) {
      const st = v;
      for (const [ge, start, count] of rs) for (const nm of names) { const a = ge.attributes[nm], k = sizes[nm], src = a.array; arrs[nm].set(src.subarray(start * k, (start + count) * k), (v) * k); }
      for (const [, , count] of rs) v += count;
      out.addGroup(st, v - st, matList.length); matList.push(mat);
    }
    for (const nm of names) out.setAttribute(nm, new THREE.BufferAttribute(arrs[nm], sizes[nm]));
    out.computeBoundingSphere(); out.userData.own = true;
    const mesh = new THREE.Mesh(out, matList.length === 1 ? matList[0] : matList); mesh.matrixAutoUpdate = false;
    if (matList.length === 1) out.clearGroups();
    for (const m of S.meshes) { m.parent.remove(m); if (m.geometry.userData.own) m.geometry.dispose(); }
    g.add(mesh);
  }
}

if (typeof Builder3 === 'function') { const _B3 = Builder3; Builder3 = function (o) { return mfAdd3(_B3(o), o); }; }
