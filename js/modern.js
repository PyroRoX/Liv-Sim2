/* Liv_Sim 2 – modernare känsla: mjuka skuggor, solstrimmor, färgsättning efter tid på dygnet,
   vinjett och miniatyrkänsla, livligare animationer, mjuk zoom, rikare musik och ljud,
   vibration, samt ångra/gör om och "dra för att ställa ut flera" i bygg- och inredningsläget. */
'use strict';

// ---- inställningar ----------------------------------------------------------------------------
const GFX = (() => { const o = { fx: true, tilt: true, haptic: true, anim: true }; try { Object.assign(o, JSON.parse(localStorage.getItem('livsim2-gfx') || '{}')); } catch (e) { } return o; })();
function saveGFX() { try { localStorage.setItem('livsim2-gfx', JSON.stringify(GFX)); } catch (e) { } applyGFX(); }
function applyGFX() { document.body.classList.toggle('gfx-simple', !GFX.fx); document.body.classList.toggle('no-tilt', !GFX.tilt || !GFX.fx); }

const MD = { pop: new Map(), beams: [], puffs: [] };
const mdLerp = (a, b, t) => a + (b - a) * t;
const mdHour = () => (typeof hourOf === 'function' && G ? hourOf() : 12);

// ---- 1. ljus och djup -------------------------------------------------------------------------
// solens styrka (0–1) och riktning; ingen sol när det regnar eller snöar
function sunInfo() {
  const h = mdHour(); if (h < 6.5 || h > 19) return null;
  const k = Math.sin((h - 6.5) / 12.5 * Math.PI);
  const wx = G.weather === 'sol' ? 1 : G.weather === 'moln' ? .45 : (G.weather === 'regn' || G.weather === 'sno') ? 0 : .7;
  if (k * wx < .05) return null;
  const winter = typeof seasonOf === 'function' && seasonOf()[0] === 'vinter';
  // morgon: skuggor åt väster (−x), kväll: åt öster (+x); lägre sol = längre skuggor
  const ang = (h - 12.75) / 6.25, len = (.35 + Math.abs(ang) * .55) * (winter ? 1.35 : 1);
  return { k: k * wx, h, dx: -ang * len, dy: len * .55, len };
}
const TALL = new Set(['tree', 'pine', 'palm', 'lamp', 'grandclock', 'parasol', 'bookshelf', 'wardrobe', 'fridge', 'stove2', 'mirror', 'vitrine', 'telescope', 'arcade', 'shower', 'cattree', 'castle']);
const ROUND = new Set(['tree', 'pine', 'palm', 'plant', 'bush', 'cactus', 'flowers', 'lamp', 'parasol', 'birdbath', 'firepit', 'fountain', 'lavalamp', 'floorvase', 'pouf', 'barstool', 'beanbag', 'grill', 'petbowl', 'punchbag']);
function objShadows(c) {
  const sun = sunInfo();
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || o.hidden || D.draw === 'rug' || D.wall || D.floor) continue;
    if (D.walk && D.draw !== 'parasol') continue;
    const [w, d] = objDims(o), cx = o.x + w / 2, cy = o.y + d / 2, inside = roomAt(cx, cy) > 0;
    const ins = D.draw === 'parasol' ? -.35 : inside ? .02 : .1;
    let ox = 0, oy = 0, a = inside ? .13 : .09;
    if (sun && !inside) { const t = TALL.has(D.draw) ? 1.7 : 1; ox = sun.dx * t; oy = sun.dy * t; a = .05 + .07 * sun.k; }
    if (D.draw === 'parasol') { ox *= .2; oy = Math.abs(oy) * .2 + .1; }
    if (ROUND.has(D.draw)) {
      const t = TALL.has(D.draw) ? .75 : .5, [ex, ey] = iso(cx + ox * t, cy + oy * t, 0), r0 = (D.draw === 'parasol' ? 46 : 17) * Math.max(w, d);
      for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(ex, ey, r0 * (1 + i * .18) + Math.abs(ox) * 10, r0 * (1 + i * .18) * .5, 0, 0, 7); c.fillStyle = `rgba(40,28,60,${a * (i ? .55 : 1)})`; c.fill(); }
      continue;
    }
    for (let i = 0; i < 3; i++) {
      const e = ins - i * .08, x0 = o.x + e, y0 = o.y + e, x1 = o.x + w - e, y1 = o.y + d - e;
      const p = [[x0, y0], [x1, y0], [x1 + ox, y0 + oy], [x1 + ox, y1 + oy], [x0 + ox, y1 + oy], [x0, y1]].map(([x, y]) => iso(x, y, 0));
      // en rundad "klump" av fotavtrycket och dess förskjutning
      c.beginPath(); p.forEach((q, j) => j ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath();
      c.fillStyle = `rgba(40,28,60,${a * (i ? .55 : 1)})`; c.fill();
    }
  }
}
// mjuk mörkning av golvet längs väggarna (ambient occlusion)
function wallAO(c) {
  const S = .34;
  const strip = (x0, y0, x1, y1, fx0, fy0, fx1, fy1) => {
    const a = iso(fx0, fy0), b = iso(fx1, fy1), g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
    g.addColorStop(0, 'rgba(50,35,70,.24)'); g.addColorStop(1, 'rgba(50,35,70,0)');
    c.fillStyle = g; c.beginPath(); [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y], i) => { const q = iso(x, y); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.closePath(); c.fill();
  };
  for (let y = 0; y < LOT_H + 1; y++) for (let x = 0; x < W; x++) {
    const hw = G.lot.hw[y] && G.lot.hw[y][x], vw = G.lot.vw[y] && G.lot.vw[y][x];
    if (hw && roomAt(x + .5, y + .5) > 0) strip(x, y, x + 1, y + S, x + .5, y, x + .5, y + S);
    if (hw && roomAt(x + .5, y - .5) > 0) strip(x, y - S, x + 1, y, x + .5, y, x + .5, y - S);
    if (vw && roomAt(x + .5, y + .5) > 0) strip(x, y, x + S, y + 1, x, y + .5, x + S, y + .5);
    if (vw && roomAt(x - .5, y + .5) > 0) strip(x - S, y, x, y + 1, x, y + .5, x - S, y + .5);
  }
}
// solstrimmor genom fönstren
function sunBeams(c) {
  MD.beams = [];
  const sun = sunInfo(); if (!sun) return;
  const L = 1.5 + sun.len * 1.4, sh = -sun.dx * .9;
  for (let y = 0; y < LOT_H + 1; y++) for (let x = 0; x < W; x++) for (const kind of ['h', 'v']) {
    const w = kind === 'h' ? G.lot.hw[y] && G.lot.hw[y][x] : G.lot.vw[y] && G.lot.vw[y][x];
    if (!w || w[0] !== 3 || wallHeight(kind, x, y) <= 60) continue;
    if (kind === 'h' ? !(roomAt(x + .5, y + .5) > 0) : !(roomAt(x + .5, y + .5) > 0)) continue;
    const P = kind === 'h' ? (u, t) => [x + .2 + .6 * u + sh * t, y + L * t] : (u, t) => [x + L * t, y + .2 + .6 * u + sh * t];
    MD.beams.push(P);
    for (const [u0, u1] of [[0, .46], [.54, 1]]) for (const [t0, t1] of [[0, .47], [.53, 1]]) {
      const pts = [P(u0, t0), P(u1, t0), P(u1, t1), P(u0, t1)].map(([a, b]) => iso(a, b, 0));
      const g = c.createLinearGradient(...iso(...P(.5, t0), 0), ...iso(...P(.5, t1), 0));
      const a0 = .42 * sun.k * (1 - t0 * .7), a1 = .42 * sun.k * (1 - t1 * .95);
      g.addColorStop(0, `rgba(255,238,185,${a0})`); g.addColorStop(1, `rgba(255,238,185,${a1})`);
      c.fillStyle = g; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill();
    }
  }
}
{ const _dr = drawRugs; drawRugs = function (c) { _dr.apply(this, arguments); if (!GFX.fx || !G || !G.lot) return; try { wallAO(c); sunBeams(c); objShadows(c); } catch (e) { tyst(e); } }; }

// färgsättning efter tid på dygnet + vinjett (skärmkoordinater)
const GRADE = [[0, 0, 0, 0, 0], [4.5, 255, 160, 120, 0], [6.5, 255, 165, 105, .2], [8.5, 255, 215, 165, .09], [11, 255, 250, 235, 0], [15.5, 255, 236, 190, .05], [17.5, 255, 165, 100, .2], [19.3, 255, 120, 140, .18], [21, 130, 110, 210, .08], [23, 0, 0, 0, 0], [24, 0, 0, 0, 0]];
function gradeAt(h) { for (let i = 1; i < GRADE.length; i++) if (h <= GRADE[i][0]) { const A = GRADE[i - 1], B = GRADE[i], t = (h - A[0]) / (B[0] - A[0] || 1); return A.map((v, j) => mdLerp(v, B[j], t)).slice(1); } return [0, 0, 0, 0]; }
function screenGrade() {
  const c = R.c; c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  const [r, g, b, a] = gradeAt(mdHour()), wk = G.weather === 'regn' || G.weather === 'sno' ? .4 : 1;
  if (a > .005) {
    const col = `${r | 0},${g | 0},${b | 0}`;
    c.globalCompositeOperation = 'soft-light'; c.fillStyle = `rgba(${col},${Math.min(.6, a * wk * 2.8)})`; c.fillRect(0, 0, R.cw, R.ch);
    // dis från den låga solen uppifrån
    c.globalCompositeOperation = 'screen'; const hz = c.createLinearGradient(0, 0, 0, R.ch * .7);
    hz.addColorStop(0, `rgba(${col},${a * wk * .7})`); hz.addColorStop(1, `rgba(${col},0)`); c.fillStyle = hz; c.fillRect(0, 0, R.cw, R.ch);
  }
  c.globalCompositeOperation = 'source-over';
  const W0 = R.cw, H0 = R.ch, rr = Math.hypot(W0, H0) / 2, vg = c.createRadialGradient(W0 / 2, H0 / 2, rr * .55, W0 / 2, H0 / 2, rr);
  const d = typeof darkness === 'function' ? darkness() : 0;
  vg.addColorStop(0, 'rgba(30,20,50,0)'); vg.addColorStop(1, `rgba(30,20,50,${.2 + d * .25})`);
  c.fillStyle = vg; c.fillRect(0, 0, W0, H0);
  c.restore();
}

// ---- 2. animationer -------------------------------------------------------------------------
// studs när en möbel ställs ut eller flyttas
{ const _add = addObj; addObj = function () { const o = _add.apply(this, arguments); if (UI.mode === 'buy' && o) mdPop(o); return o; }; }
function mdPop(o) { MD.pop.set(o.id, R.time); const [cx, cy] = objCenter(o), [w, d] = objDims(o); MD.puffs.push({ x: cx, y: cy, r: Math.max(w, d), t: R.time }); }
{ const _B = Builder; Builder = function (o) {
  const B = _B(o), t0 = MD.pop.get(o.id);
  if (t0 == null) return B;
  const k = R.time - t0; if (k > .7 || k < 0) { MD.pop.delete(o.id); return B; }
  const [cx, cy] = objCenter(o), [px, py] = iso(cx, cy, 0), e = Math.exp(-k * 7) * Math.cos(k * 20);
  const sy = 1 - .28 * e, sx = 1 + .14 * e, lift = Math.max(0, 1 - k / .18) * 18;
  B.prims.push = function (...ps) { for (const p of ps) { const d = p.draw; p.draw = c => { c.save(); c.translate(px, py - lift); c.scale(sx, sy); c.translate(-px, -py); d(c); c.restore(); }; Array.prototype.push.call(this, p); } return this.length; };
  return B;
}; }
{ const _pb = placeBuy; placeBuy = function () { const mv = UI.buy.move; const r = _pb.apply(this, arguments); if (mv && !mv.hidden && UI.buy.move !== mv) mdPop(mv); return r; }; }

// andning när figurerna står still, mjuk squash-and-stretch när de går och dansar
{ const _ds = drawSim; drawSim = function (c, s, x, y, S) {
  if (!GFX.fx || !s) return _ds.apply(this, arguments);
  const t = R.time + (s.id || 0) * .53, a = s.anim, p = s.pose;
  let sx = 1, sy = 1;
  if (a === 'walk' || p === 'run') { const q = Math.abs(Math.cos(t * (p === 'run' ? 16 : 10))); sy = 1 + (q - .5) * .045; sx = 1 - (q - .5) * .03; }
  else if (a === 'dance' || a === 'jump') { const q = Math.abs(Math.sin(t * (a === 'jump' ? 5 : 6))); sy = 1 + (q - .4) * .07; sx = 1 - (q - .4) * .05; }
  else if (p !== 'lie' && p !== 'bath' && s.stage !== 'bebis') { sy = 1 + Math.sin(t * 2.1) * .012; sx = 1 - Math.sin(t * 2.1) * .006; }
  if (sx === 1 && sy === 1) return _ds.apply(this, arguments);
  c.save(); c.translate(x, y); c.scale(sx, sy); c.translate(-x, -y);
  try { _ds.apply(this, arguments); } finally { c.restore(); }
}; }

// partiklar ovanpå världen: dammkorn i solen, ånga från koppar och tallrikar, dammpuffar vid utställning
const STEAMY = new Set(['kaffe', 'latte', 'choklad', 'te', 'mocktail_varm']);
function worldParticles(c) {
  const T = R.time;
  // dammkorn som svävar i solstrimmorna
  if (GFX.fx) for (let bi = 0; bi < MD.beams.length; bi++) {
    const P = MD.beams[bi];
    for (let i = 0; i < 7; i++) {
      const u = (hash(bi, i) + Math.sin(T * .2 + i) * .08 + 1) % 1, tt = (hash(i, bi + 9) + T * .02 * (1 + i % 3)) % 1, z = 10 + ((hash(bi + i, 3) * 50 + T * (2 + i % 2)) % 55);
      const [wx, wy] = P(u, tt * .8), [sx, sy] = iso(wx, wy, z), al = Math.sin(tt * Math.PI) * (.35 + .3 * Math.sin(T * 1.7 + i));
      if (al <= 0) continue; c.fillStyle = `rgba(255,248,220,${al})`; c.beginPath(); c.arc(sx, sy, .9 + (i % 3) * .4, 0, 7); c.fill();
    }
  }
  // ånga
  for (const s of G.sims) {
    if (typeof present === 'function' && !present(s)) continue;
    const it = s.cur && s.cur.it; if (!(s.anim === 'eat' || STEAMY.has(it))) continue;
    const S = (STAGES[s.stage] || {}).s || 1, z0 = s.pose === 'sit' ? sitZ(s) : 0, [hx, hy] = iso(s.x + (s.gx || 0), s.y + (s.gy || 0), z0 + 40 * S);
    for (let i = 0; i < 3; i++) {
      const ph = (T * .6 + i / 3) % 1, x = hx + 7 * S + Math.sin(T * 2 + i * 2) * 3 * ph, y = hy - ph * 18;
      c.strokeStyle = `rgba(255,255,255,${(1 - ph) * .55})`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y + 4); c.quadraticCurveTo(x + 3, y, x, y - 4); c.stroke();
    }
  }
  // dammpuffar när möbler landar
  MD.puffs = MD.puffs.filter(p => R.time - p.t < .5);
  for (const p of MD.puffs) {
    const k = (R.time - p.t) / .5, [sx, sy] = iso(p.x, p.y, 0), rx = (20 + p.r * 22) * (.6 + k * .7);
    c.save(); c.globalAlpha = (1 - k) * .55; c.fillStyle = '#fffaf0';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.beginPath(); c.arc(sx + Math.cos(a) * rx, sy + Math.sin(a) * rx * .5 - k * 6, 3 + (1 - k) * 3, 0, 7); c.fill(); }
    c.restore();
  }
}
{ const _ow = R.overlayWorld; R.overlayWorld = function (c) { if (_ow) _ow.apply(this, arguments); try { if (G) worldParticles(c); } catch (e) { tyst(e); } }; }

// mjuk zoom (mushjul och +/−); nypzoom på pekskärm är fortfarande direkt
const ZM = { tz: null, ax: 0, ay: 0, touch: new Set() };
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') ZM.touch.add(e.pointerId); }, true);
addEventListener('pointerup', e => ZM.touch.delete(e.pointerId), true);
addEventListener('pointercancel', e => ZM.touch.delete(e.pointerId), true);
const _zoomAt = zoomAt;
zoomAt = function (f, sx, sy) {
  if (ZM.touch.size >= 2 || (typeof QUIET !== 'undefined' && QUIET)) { ZM.tz = null; return _zoomAt(f, sx, sy); }
  ZM.tz = clamp((ZM.tz ?? R.cam.z) * f, .55, 2.6); ZM.ax = sx; ZM.ay = sy;
};
function zoomTick(rdt) {
  if (ZM.tz == null) return;
  const cur = R.cam.z, k = Math.min(1, rdt * 11), nz = cur + (ZM.tz - cur) * k;
  if (Math.abs(ZM.tz - nz) < .002) { _zoomAt(ZM.tz / cur, ZM.ax, ZM.ay); ZM.tz = null; } else _zoomAt(nz / cur, ZM.ax, ZM.ay);
}

{ const _r = render; render = function (rdt) { try { zoomTick(rdt || 0); } catch (e) { tyst(e); } _r.apply(this, arguments); try { if (GFX.fx && G) screenGrade(); } catch (e) { tyst(e); } }; }

// ---- 3. ljud --------------------------------------------------------------------------------
// generativ musik som byter stämning efter tid på dygnet (inga ljudfiler)
const MZ = { bus: null, next: 0, step: 0, timer: null, last: 0, mood: null };
const NT = n => 440 * Math.pow(2, (n - 69) / 12);
const MOODS = {
  morgon: { sp: .42, ch: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], sc: [72, 74, 76, 79, 81], mel: .55, bell: .1 },
  dag: { sp: .36, ch: [[53, 57, 60, 64], [60, 64, 67], [55, 59, 62, 65], [57, 60, 64]], sc: [77, 79, 81, 84, 86], mel: .6, bell: .05 },
  kvall: { sp: .5, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]], sc: [69, 72, 74, 76, 79], mel: .45, bell: .08 },
  natt: { sp: .7, ch: [[50, 53, 57, 60, 64], [46, 50, 53, 57], [48, 52, 55, 59], [45, 48, 52, 55]], sc: [74, 76, 77, 81, 84], mel: .25, bell: .2 }
};
function mzMood() { const h = mdHour(); return h >= 5 && h < 10 ? 'morgon' : h >= 10 && h < 17 ? 'dag' : h >= 17 && h < 22 ? 'kvall' : 'natt'; }
function mzBus() {
  const a = ACX; if (MZ.bus) return MZ.bus;
  const g = a.createGain(), d = a.createDelay(1), fb = a.createGain(), lp = a.createBiquadFilter();
  g.gain.value = 1; d.delayTime.value = .31; fb.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 2200;
  g.connect(a.destination); g.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(a.destination);
  return MZ.bus = g;
}
function mzVoice(f, t, dur, vol, type = 'triangle', att = .02, cut = 3000) {
  const a = ACX, o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = cut;
  const v = vol * (AU.vol || 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setTargetAtTime(0, t + Math.max(att, dur * .6), dur * .25);
  o.connect(lp).connect(g).connect(mzBus()); o.start(t); o.stop(t + dur * 1.6 + .1);
}
function mzStep() {
  const a = ACX; if (!a) return;
  const moodK = mzMood(), M = MOODS[moodK];
  while (MZ.next < a.currentTime + .5) {
    const t = Math.max(MZ.next, a.currentTime + .02), st = MZ.step, ch = M.ch[Math.floor(st / 16) % M.ch.length];
    if (st % 16 === 0) for (const n of ch) { mzVoice(NT(n), t, M.sp * 16, .016, 'sine', M.sp * 3, 1400); mzVoice(NT(n) * 1.004, t, M.sp * 16, .01, 'triangle', M.sp * 4, 900); }
    if (st % 8 === 0) mzVoice(NT(ch[0] - 12), t, M.sp * 7, .045, 'sine', .03, 600);
    if (moodK === 'dag' && st % 4 === 2) mzVoice(NT(ch[st % ch.length] + 12), t, M.sp * 1.2, .018, 'triangle', .01, 2000);
    if (Math.random() < M.mel && st % 2 === 0) { const n = M.sc[Math.floor(Math.random() * M.sc.length)]; mzVoice(NT(n), t, M.sp * (Math.random() < .3 ? 3 : 1.6), .03, 'triangle', .015, 2600); }
    if (Math.random() < M.bell * .25) mzVoice(NT(M.sc[Math.floor(Math.random() * M.sc.length)] + 12), t + M.sp * .5, 1.4, .012, 'sine', .005, 6000);
    MZ.step++; MZ.next = t + M.sp;
  }
}
music = function (on) {
  if (typeof musicT !== 'undefined' && musicT) { clearInterval(musicT); musicT = null; }
  if (MZ.timer) { clearInterval(MZ.timer); MZ.timer = null; }
  if (!on || !ac()) return;
  MZ.next = ACX.currentTime + .1; MZ.step = 0;
  MZ.timer = setInterval(() => { if (!AU.music || document.hidden || (typeof QUIET !== 'undefined' && QUIET)) { MZ.next = ACX ? ACX.currentTime + .1 : 0; return; } mzStep(); }, 150);
};

// knaster från brasor och eldstäder som syns på skärmen
let NOISE = null;
function noiseBuf() { if (NOISE) return NOISE; const a = ACX, b = a.createBuffer(1, a.sampleRate * .5, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return NOISE = b; }
function noiseHit(t, dur, vol, f0, f1, q = 1.2) {
  const a = ACX, s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseBuf(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); if (f1) bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (AU.vol || 1), t + Math.min(.01, dur / 3)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(bp).connect(g).connect(ACX.destination); s.start(t, Math.random() * .3); s.stop(t + dur + .05);
}
const FIRE_DRAWS = new Set(['fireplace', 'stove2', 'firepit']);
let fireNext = 0;
setInterval(() => {
  try {
    if (!G || !AU.amb || !AU.sfx || !ACX || ACX.state !== 'running' || document.hidden || (typeof QUIET !== 'undefined' && QUIET) || UI.mode !== 'live') return;
    if (typeof mbFireOn !== 'function') return;
    const fires = G.objs.filter(o => FIRE_DRAWS.has(OBJ[o.t].draw) && !o.hidden && mbFireOn(o) && (() => { const [cx, cy] = objCenter(o), [sx, sy] = worldToScreen(cx, cy, 20); return sx > -50 && sy > -50 && sx < R.cw + 50 && sy < R.ch + 50; })());
    if (!fires.length) return;
    const t = ACX.currentTime; if (t < fireNext) return;
    const v = Math.min(1, .6 + R.cam.z * .25) * .05;
    noiseHit(t, .03 + Math.random() * .06, v * (.5 + Math.random()), 1500 + Math.random() * 3000, 0, 2);
    if (Math.random() < .3) noiseHit(t + .04, .02, v * .6, 3500, 0, 3);
    fireNext = t + .08 + Math.random() * .35;
  } catch (e) { tyst(e); }
}, 90);

// mjukt klick på alla knappar, sus när rutor öppnas, vibration vid viktiga händelser
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('button') || !AU.sfx || !ACX || (typeof QUIET !== 'undefined' && QUIET)) return;
  const t0 = performance.now();
  setTimeout(() => { const lastAny = Math.max(0, ...Object.values(lastSfx)); if (lastAny < t0 - 5) tone(1250, .035, 'sine', .035); }, 0);
}, true);
{ const _m = modal; modal = function () { const was = $('#modal').hidden; const r = _m.apply(this, arguments); if (was && AU.sfx && ACX && !(typeof QUIET !== 'undefined' && QUIET)) noiseHit(ACX.currentTime, .22, .035, 500, 2200, .8); return r; }; }
const HAPT = { place: 12, money: [10, 30, 14], fail: [25, 40, 25], level: [12, 30, 12, 30, 20], wish: [15, 40, 15], sell: 10, build: 18, bell: [30, 60, 30] };
{ const _s = sfx; sfx = function (k) { _s.apply(this, arguments); if (GFX.haptic && HAPT[k] && navigator.vibrate && !(typeof QUIET !== 'undefined' && QUIET) && !document.hidden) { try { navigator.vibrate(HAPT[k]); } catch (e) { } } }; }

// ---- 5. byggläget: ångra / gör om och dra för att ställa ut flera ------------------------------
const UNDO = { st: [], re: [], s0: null, busy: false };
function bstate() {
  const mv = UI.buy && UI.buy.move;
  const objs = G.objs.map(o => { const { hidden, ...r } = o; return o === mv && UI.buy.orig ? { ...r, ...UI.buy.orig } : r; });
  return JSON.stringify({ objs, lot: G.lot, money: G.money, inv: G.inv || [], orig: UI.build.orig || null });
}
function undoBegin() { if (!G || UNDO.busy || UNDO.s0 || (UI.mode !== 'buy' && UI.mode !== 'build')) return; UNDO.s0 = bstate(); }
function undoCommit() {
  if (!UNDO.s0 || UNDO.busy) return; const s0 = UNDO.s0; UNDO.s0 = null;
  if (bstate() === s0) return;
  UNDO.st.push(s0); if (UNDO.st.length > 40) UNDO.st.shift(); UNDO.re = []; undoBar();
}
function bRestore(js) {
  const S = JSON.parse(js);
  if (UI.buy.move) dropMove();
  const by = new Map(G.objs.map(o => [o.id, o])), keep = new Set();
  const next = S.objs.map(so => { const o = by.get(so.id); keep.add(so.id); if (o) { for (const k of Object.keys(o)) if (!(k in so) && k !== 'hidden') delete o[k]; Object.assign(o, so); o.hidden = false; return o; } return so; });
  for (const s of G.sims) if (s.cur && s.cur.obj != null && !keep.has(s.cur.obj)) { try { cancelCur(s); } catch (e) { tyst(e); } }
  G.objs = next; G.lot = S.lot; G.money = S.money; G.inv = S.inv; UI.build.orig = S.orig;
  UI.buy.item = null; UI.buy.at = null; R.ghost = null; R.ghostId = null;
  worldDirty = true; rebuildWorld();
  if (UI.mode === 'buy') { buildCatalog(); buyToolbar(); } else if (UI.mode === 'build') { buildTools(); if (typeof planBar === 'function') planBar(); }
  if (typeof hud === 'function') try { hud(); } catch (e) { tyst(e); }
}
function undoStep(back) {
  const from = back ? UNDO.st : UNDO.re, to = back ? UNDO.re : UNDO.st; if (!from.length) return;
  UNDO.s0 = null; UNDO.busy = true; try { to.push(bstate()); bRestore(from.pop()); sfx('click'); toast(back ? 'Ångrade.' : 'Gjorde om.', back ? '↶' : '↷'); } finally { UNDO.busy = false; }
  undoBar();
}
function undoBar() {
  let b = $('#undobar');
  if (!b) { document.body.insertAdjacentHTML('beforeend', '<div id="undobar"><button id="u-back" title="Ångra (Ctrl+Z)">↶</button><button id="u-fwd" title="Gör om (Ctrl+Shift+Z)">↷</button></div>'); b = $('#undobar'); $('#u-back').onclick = () => undoStep(true); $('#u-fwd').onclick = () => undoStep(false); }
  b.hidden = !(G && (UI.mode === 'buy' || UI.mode === 'build'));
  $('#u-back').disabled = !UNDO.st.length; $('#u-fwd').disabled = !UNDO.re.length;
}
{ const _sm = setMode; setMode = function () { const before = UI.mode; const r = _sm.apply(this, arguments); if ((UI.mode === 'live') || (before !== UI.mode && !['buy', 'build'].includes(before))) { UNDO.st = []; UNDO.re = []; } undoBar(); return r; }; }
// varje användaråtgärd (tryck på kartan eller knappar) jämförs före/efter
addEventListener('pointerdown', e => { if (!e.target.closest || e.target.closest('#undobar')) return; undoBegin(); }, true);
addEventListener('pointerup', () => setTimeout(undoCommit, 0), true);
addEventListener('pointercancel', () => setTimeout(undoCommit, 0), true);
addEventListener('keydown', e => {
  if (!G || e.target.matches('input,textarea')) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z' || e.key === 'y')) {
    if (UI.mode !== 'buy' && UI.mode !== 'build') return;
    e.preventDefault(); e.stopImmediatePropagation(); undoStep(!(e.shiftKey || e.key === 'y')); return;
  }
  if ((UI.mode === 'buy' || UI.mode === 'build') && !['Control', 'Shift', 'Meta', 'Alt'].includes(e.key) && !e.ctrlKey && !e.metaKey) undoBegin();
}, true);
addEventListener('keyup', () => setTimeout(undoCommit, 0), true);

// håll Shift och dra med musen för att ställa ut samma möbel i rad (staket, häckar, stolar …)
const PAINT = { on: false, last: null };
function paintOne(wx, wy) {
  updateGhost(wx, wy); const g = R.ghostInfo; if (!g || !g.ok) return;
  const key = g.x + ',' + g.y; if (PAINT.last === key) return;
  const n = G.objs.length; placeBuy(); if (G.objs.length > n) PAINT.last = key;
}
function paintAt(e) {
  const r = document.getElementById('cv').getBoundingClientRect(), [wx, wy] = screenToWorld(e.clientX - r.left, e.clientY - r.top);
  // snabba musrörelser slås ihop av webbläsaren: fyll i punkterna emellan så ingen ruta hoppas över
  const p0 = PAINT.pt || [wx, wy], n = Math.max(1, Math.ceil(Math.hypot(wx - p0[0], wy - p0[1]) / .25));
  for (let i = 1; i <= n; i++) paintOne(p0[0] + (wx - p0[0]) * i / n, p0[1] + (wy - p0[1]) * i / n);
  PAINT.pt = [wx, wy];
}
function hookPaint() {
  const cv = document.getElementById('cv'); if (!cv || cv._paint) return; cv._paint = 1;
  cv.addEventListener('pointerdown', e => { if (!G || UI.mode !== 'buy' || !UI.buy.item || UI.buy.move || !e.shiftKey || e.pointerType !== 'mouse') return; e.stopImmediatePropagation(); e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) { tyst(er); } PAINT.on = true; PAINT.last = null; PAINT.pt = null; paintAt(e); }, true);
  cv.addEventListener('pointermove', e => { if (!PAINT.on) return; e.stopImmediatePropagation(); paintAt(e); }, true);
  const end = e => { if (!PAINT.on) return; if (e.type === 'pointerup') paintAt(e); PAINT.on = false; e.stopImmediatePropagation(); };
  cv.addEventListener('pointerup', end, true); cv.addEventListener('pointercancel', end, true);
}
// "Ställ ut flera": möbeln är kvar vald efter utställning (även på pekskärm)
const MULTI = { on: false };
{ const _pb2 = placeBuy; placeBuy = function () {
  const it = UI.buy.item, wasMove = !!UI.buy.move, n = G.objs.length;
  const r = _pb2.apply(this, arguments);
  if (MULTI.on && it && !wasMove && G.objs.length > n && !UI.buy.item) { UI.buy.item = it; buildCatalog(); buyToolbar(); }
  return r;
}; }
{ const _bt = buyToolbar; buyToolbar = function () {
  _bt.apply(this, arguments);
  const tb = $('#tbar'); if (!tb || UI.mode !== 'buy' || !UI.buy.item || UI.buy.move || $('#t-multi')) return;
  const x = $('#t-x'); if (!x) return;
  x.insertAdjacentHTML('beforebegin', rb('t-multi', '📌', 'Flera', MULTI.on ? 'on' : '')); $('#t-multi').title = 'Möbeln är kvar vald så att du kan ställa ut flera. På dator: håll Shift och dra.';
  $('#t-multi').onclick = () => { MULTI.on = !MULTI.on; $('#t-multi').classList.toggle('on', MULTI.on); sfx('click'); };
}; }

// ---- inställningar i menyn ----------------------------------------------------------------------
{ const _mm = mainMenu; mainMenu = function () {
  _mm.apply(this, arguments);
  const at = $('#s-upd') && $('#s-upd').parentElement; if (!at) return;
  at.insertAdjacentHTML('beforebegin', `
    <div><span>Grafik</span><button id="s-gfx" class="tog ${GFX.fx ? 'on' : ''}">${GFX.fx ? 'Snygg (skuggor och ljus)' : 'Enkel (snabbare)'}</button></div>
    <div><span>Miniatyrkänsla</span><button id="s-tilt" class="tog ${GFX.tilt ? 'on' : ''}">${GFX.tilt ? 'På' : 'Av'}</button></div>
    <div><span>Byggeffekter i 3D</span><button id="s-anim" class="tog ${GFX.anim ? 'on' : ''}">${GFX.anim ? 'På' : 'Av (snabbare)'}</button></div>
    <div><span>Bakgrundsljud</span><button id="s-amb" class="tog ${AU.amb ? 'on' : ''}">${AU.amb ? 'På' : 'Av'}</button></div>
    ${navigator.vibrate ? `<div><span>Vibration</span><button id="s-hap" class="tog ${GFX.haptic ? 'on' : ''}">${GFX.haptic ? 'På' : 'Av'}</button></div>` : ''}`);
  $('#s-gfx').onclick = () => { GFX.fx = !GFX.fx; saveGFX(); mainMenu(); };
  $('#s-tilt').onclick = () => { GFX.tilt = !GFX.tilt; saveGFX(); mainMenu(); };
  $('#s-anim').onclick = () => { GFX.anim = !GFX.anim; saveGFX(); mainMenu(); };
  $('#s-amb').onclick = () => { AU.amb = !AU.amb; saveAU(); mainMenu(); };
  const hp = $('#s-hap'); if (hp) hp.onclick = () => { GFX.haptic = !GFX.haptic; saveGFX(); if (GFX.haptic) try { navigator.vibrate(15); } catch (e) { } mainMenu(); };
}; }

// miniatyrkänsla: suddiga kanter upptill och nedtill (görs av webbläsaren, kostar nästan inget)
function mdInit() {
  if (!$('#tilt')) document.getElementById('cv').insertAdjacentHTML('afterend', '<div id="tilt" aria-hidden="true"><i class="tt"></i><i class="tb"></i></div>');
  applyGFX(); hookPaint(); undoBar();
}
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', mdInit); else mdInit();
