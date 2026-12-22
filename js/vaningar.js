/* Liv_Sim 2 – våningar och hissar i familjens hus.
   Grunden (withLv, en OCC/ROOM per våning, o.lv och s.lv) finns i world.js. Här finns hissen,
   hur figurerna åker mellan våningarna, våningsväljaren och hur övervåningarna ritas och byggs. */
'use strict';

// ---- hissar ------------------------------------------------------------------------------------
CAT.push(['hus', 'Våningar', '🛗']);
Object.assign(OBJ, {
  hiss: { n: 'Hiss Uppåt', cat: 'hus', pr: 2400, w: 1, d: 1, b: 0, draw: 'lift', lift: 1, cols: ['#b9c0cc', '#f4f1ea', '#3b3b48', '#c98d5a'], use: STAND_FRONT,
    d2: 'Går genom alla våningar. Ställ den där det finns golv på varje våning du vill stanna på. Tryck på hissen för att åka.' },
  hiss2: { n: 'Glashiss Utsikten', cat: 'hus', lv: 3, pr: 6800, w: 1, d: 1, b: 3, draw: 'lift', lift: 1, glass: 1, cols: ['#e8b931', '#b9c0cc', '#2e2e36'], use: STAND_FRONT,
    d2: 'Panoramahiss i glas med mässingskarm. Går genom alla våningar.' },
  trappa: { n: 'Trappa Furu', cat: 'hus', pr: 900, w: 1, d: 3, b: 0, draw: 'stairs', stair: 1, cols: ['#d9b27c', '#a8784a', '#f4f1ea', '#5c5c66'], use: [{ a: [.5, 3.5], p: [.5, 3.5], f: [0, -1], pose: 'stand' }],
    d2: 'Går upp en våning. Ställ den så att toppen (bakre änden) landar på golv på våningen ovanför. Billigare än hiss, men tar en våning i taget.' },
  trappa2: { n: 'Trappa Ek & Stål', cat: 'hus', lv: 3, pr: 2600, w: 1, d: 3, b: 2, draw: 'stairs', stair: 1, steel: 1, cols: ['#8a5a3b', '#2e2e36', '#f4f1ea'], use: [{ a: [.5, 3.5], p: [.5, 3.5], f: [0, -1], pose: 'stand' }],
    d2: 'Svävande ekplan på en stålbalk med räcke. Går upp en våning.' },
  spiraltrappa: { n: 'Spiraltrappa Smide', cat: 'hus', lv: 2, pr: 1900, w: 2, d: 2, b: 2, draw: 'spiral', stair: 1, cols: ['#2e2e36', '#8a5a3b', '#f4f1ea'],
    use: [{ a: [.25, 2.5], p: [.25, 2.5], f: [0, -1], pose: 'stand' }], top: [-.5, 1.25], ride: 2.2,
    via: [[.25, 1.75], [.75, 1.75], [1.25, 1.75], [1.75, 1.75], [1.75, 1.25], [1.75, .75], [1.75, .25], [1.25, .25], [.75, .25], [.25, .25], [.25, .75], [.25, 1.25]],
    d2: 'Smidd spiraltrappa som tar liten plats (2×2 rutor). Man går på framifrån till vänster och kommer upp åt vänster.' }
});
Object.assign(DRAW, {
  lift(B, o, D, col) {
    const h = WALL_H - 2, dark = '#2e3440', lit = G && G.sims.some(s => s.ride && s.ride.o === o.id);
    if (D.glass) {
      B.box(.04, .04, 0, .92, .92, 4, col);
      B.box(.08, .08, 4, .84, .84, h - 10, GLASS, [B.rect('front', .5, .92, .5, .92, 6, h - 8, col, { lw: 1.4 }), B.rect('right', .92, .1, .92, .9, 30, 31, col)], { top: GLASS });
      B.box(.04, .04, h - 6, .92, .92, 6, col, [{ f: 'front', pts: [[.42, .96, h - 4], [.58, .96, h - 4], [.58, .96, h - 1], [.42, .96, h - 1]], c: lit ? '#ffd166' : '#5a6488' }]);
      return;
    }
    B.box(.02, .06, 0, .96, .88, h, col, [
      B.rect('front', .14, .94, .86, .94, 2, 62, METAL), B.rect('front', .5, .94, .5, .94, 2, 62, dark, { lw: 1.2 }),
      B.rect('front', .1, .94, .9, .94, 64, 68, shade(col, -.15)),
      { f: 'front', pts: [[.42, .94, 70], [.58, .94, 70], [.58, .94, 75], [.42, .94, 75]], c: lit ? '#ffd166' : dark },
      { f: 'right', pts: [[.94, .3, 34], [.94, .38, 34], [.94, .38, 44], [.94, .3, 44]], c: '#f4f1ea' }
    ]);
  },
  // trappa: stegen stiger mot trappans bakre ände (v = 0) och slutar i golvhöjd på våningen ovanför
  stairs(B, o, D, col) {
    const n = 8, sd = 3 / n, rise = WALL_H / n;
    for (let k = 0; k < n; k++) {
      const v = 3 - (k + 1) * sd, z1 = (k + 1) * rise;
      if (D.steel) { B.box(.06, v, z1 - 5, .88, sd, 5, col, [], { top: shade(col, .15) }); B.box(.44, v, 0, .12, sd, z1 - 5, '#2e2e36'); }
      else B.box(.04, v, 0, .92, sd, z1, shade(col, -.12), [B.rect('front', .04, v + sd, .96, v + sd, z1 - rise + 1, z1 - 1, shade(col, -.25))], { top: col });
    }
    if (D.steel) B.box(.9, 0, WALL_H, .05, 3, 2, '#2e2e36');
  },
  // spiraltrappa: tolv steg runt en mittstolpe, varvet börjar framme till vänster
  spiral(B, o, D, col) {
    const n = D.via.length, tread = D.cols[1];
    B.box(.9, .9, 0, .2, .2, WALL_H + 30, col);
    D.via.forEach(([u, v], k) => { const z1 = (k + 1) * WALL_H / n; B.box(u - .25, v - .25, z1 - 4, .5, .5, 4, tread, [], { top: shade(tread, .12) }); B.box(u - .05, v - .05, 0, .1, .1, z1 - 4, col); });
    B.box(.02, .02, WALL_H + 28, 1.96, .04, 2, col); B.box(1.94, .02, WALL_H + 28, .04, 1.96, 2, col);
  }
});

// vilken våning figuren står på (bebisar i spjälsängen följer sängen)
function simLv(s) {
  if (s && s.stage === 'bebis') { const crib = G.objs.find(o => o.baby === s.id); if (crib) return objLv(crib); }
  return (s && s.lv) | 0;
}

// ---- vägsökning mellan våningar ------------------------------------------------------------------
// vilken våning målrutorna ligger på: rutor från föremål har .lv, annars den egna våningen om det går
function goalLv(s, goals, ex) {
  if (ex != null) return ex | 0;
  for (const g of goals) if (g && g.lv != null) return g.lv | 0;
  if (worldDirty) rebuildWorld();
  const sl = s.lv | 0, ok = l => goals.some(g => g && walkOnLv(l, g[0], g[1]));
  if (ok(sl)) return sl;
  for (let l = 0; l < levelsN(); l++) if (ok(l)) return l;
  return sl;
}
// väg till målet, med hiss eller trappa om målet är på en annan våning. Åkningen är en punkt { lift: våning, o: id }
function routeLv(x, y, sl, gl, goals, opt, depth, used) {
  if (sl === gl) return withLv(sl, () => findPath(x, y, goals, opt));
  if (depth <= 0) return null;
  let best = null;
  for (const e of transports()) {
    if (used.includes(e.id)) continue;
    const st = tStops(e); if (!st.includes(sl)) continue;
    for (const m of st) {
      if (m === sl || (m !== gl && depth < 2) || Math.abs(gl - m) >= Math.abs(gl - sl)) continue;
      const d0 = tDoor(e, sl), d1 = tDoor(e, m);
      const p1 = withLv(sl, () => findPath(x, y, [d0])); if (!p1) continue;
      const p2 = routeLv(d1[0] + .5, d1[1] + .5, m, gl, goals, opt, depth - 1, [...used, e.id]); if (!p2) continue;
      const n = p1.length + p2.length + Math.abs(m - sl) * 2 + (OBJ[e.t].stair ? 3 : 0);
      if (!best || n < best.n) best = { n, path: [...p1, { lift: m, o: e.id }, ...p2.slice(1)] };
    }
  }
  return best ? best.path : null;
}
function pathAnyLv(s, goals, ex, opt) {
  if (worldDirty) rebuildWorld();
  const sl = s.lv | 0; let gl = goalLv(s, goals, ex); if (gl >= levelsN()) gl = 0;
  return routeLv(s.x, s.y, sl, gl, goals, opt, MAX_LV - 1, []);
}
// trappan: banan från dörren nere/uppe, via trappans steg (spiraltrappor går runt), till andra änden
function stairRide(q, e, from, to, T) {
  const D = OBJ[e.t], a = tDoor(e, from), b = tDoor(e, to), up = to > from;
  const via = (D.via || []).map(([u, v]) => tf(e, u, v)); if (!up) via.reverse();
  const pts = [[a[0] + .5, a[1] + .5], ...via, [b[0] + .5, b[1] + .5]];
  q.ride = { to, from, o: e.id, stair: 1, t0: G.t, until: G.t + (D.ride || T), pts };
  if (up) q.lv = to; // på väg upp hör man till övervåningen (under golvhöjd tills man är uppe)
  q.rideZ = up ? -WALL_H : 0; q.anim = 'walk';
}
function polyAt(pts, f) {
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let d = f * L;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l || i === pts.length - 1) { const t = l ? Math.min(1, d / l) : 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, b[0] - a[0], b[1] - a[1]]; } d -= l; }
  return [...pts[pts.length - 1], 1, 0];
}
// ett steg i trappan; sant när man är framme
function stairStep(q) {
  const r = q.ride, f = Math.max(0, Math.min(1, (G.t - r.t0) / (r.until - r.t0)));
  if (!r.pts) { r.pts = [[r.ax, r.ay], [r.bx, r.by]]; }
  const [x, y, dx, dy] = polyAt(r.pts, f); q.x = x; q.y = y; if (dx || dy) q.dir = [dx, dy];
  q.rideZ = r.to > r.from ? (f - 1) * WALL_H : -f * WALL_H; q.anim = 'walk';
  if (!objById(r.o)) r.until = G.t; // trappan såldes mitt i: hoppa fram
}
function stairEnd(q, r) { const e = r.pts[r.pts.length - 1]; q.x = e[0]; q.y = e[1]; }
function startRide(s, m) {
  const e = objById(m.o), from = s.lv | 0;
  if (e && OBJ[e.t].stair) { stairRide(s, e, from, m.lift, 1.6); s.pose = 'stand'; return; }
  s.ride = { to: m.lift, from, o: m.o, until: G.t + .8 + .5 * Math.abs(m.lift - from) };
  s.anim = null; if (e) { const [cx, cy] = objCenter(e); s.dir = [cx - s.x, cy - s.y]; }
  bubble(s, m.lift > from ? '🛗⬆️' : '🛗⬇️', 1.5);
  if (typeof sfx === 'function' && s.id === G.sel) sfx('click');
}
// varje figur uppdateras på sin egen våning
function tickSimLv(s, dt) {
  if (s.state === 'away' || (s.lv | 0) >= levelsN()) { s.lv = 0; s.ride = null; s.rideZ = 0; }
  if (s.ride) {
    const r = s.ride;
    if (r.stair) stairStep(s);
    if (G.t < r.until) { if (s.stage !== 'bebis' && s.role !== 'walker') decaySim(s, dt); return; }
    s.lv = r.to; s.ride = null; s.rideZ = 0;
    if (r.stair) stairEnd(s, r);
  }
  withLv(simLv(s), () => tickSim(s, dt));
}
// ---- husdjur: går också i trappor och åker hiss ---------------------------------------------------
// samma vägsökning som figurerna; djuret följer med upp när det följer någon
if (typeof petGo === 'function') petGo = function (p, goals, opt) {
  if (worldDirty) rebuildWorld();
  let ex = null; if (p.act && (p.act.k === 'follow' || p.act.k === 'beg')) { const s = simById(p.act.who); if (s) ex = simLv(s); }
  let gl = goalLv(p, goals, ex); if (gl >= levelsN()) gl = 0;
  const path = routeLv(p.x, p.y, (p.lv | 0) < levelsN() ? p.lv | 0 : 0, gl, goals, opt, MAX_LV - 1, []); if (!path) return false;
  p.path = path.slice(1).map(q => q.lift != null ? q : [q[0] + .4 + Math.random() * .2, q[1] + .4 + Math.random() * .2]); p.z = 0;
  return true;
};
if (typeof petMove === 'function') { const _pm = petMove; petMove = function (p, dt) {
  if (p.ride) return;
  if (p.path && p.path.length && p.path[0].lift != null) { petRide(p, p.path.shift()); return; }
  const i = p.path ? p.path.findIndex(q => q.lift != null) : -1;
  if (i < 0) return _pm.apply(this, arguments);
  const rest = p.path.slice(i); p.path = p.path.slice(0, i); _pm.apply(this, arguments); p.path = p.path.concat(rest); p.anim = 'walk';
}; }
function petRide(p, m) {
  const e = objById(m.o), from = p.lv | 0; if (!e) { p.path = null; return; }
  if (OBJ[e.t].stair) stairRide(p, e, from, m.lift, 1.1);
  else p.ride = { to: m.lift, from, o: m.o, until: G.t + .8 + .5 * Math.abs(m.lift - from) };
}
if (typeof tickPet === 'function') { const _tpt = tickPet; tickPet = function (p, dt) {
  if (p.state !== 'here' || (p.lv | 0) >= levelsN()) { p.lv = 0; p.ride = null; p.rideZ = 0; }
  if (p.ride) {
    const r = p.ride;
    if (r.stair) stairStep(p);
    if (G.t < r.until) return;
    p.lv = r.to; p.ride = null; p.rideZ = 0; if (r.stair) stairEnd(p, r);
  }
  const a = arguments, t = this; return withLv(p.lv | 0, () => _tpt.apply(t, a));
}; }

// ---- våningsväljare --------------------------------------------------------------------------------
R.lv = 0;
const viewLv = () => (G && G.lot && R.lv < levelsN()) ? R.lv : (R.lv = 0);
// hur högt våningen man tittar på ritas (bildpunkter)
const viewZ = () => (G && G.lot && !(typeof FPV !== 'undefined' && FPV.on) && !roofOn()) ? viewLv() * WALL_H : 0;
// byt våning och flytta kameran lika mycket, så att huset står still på skärmen
function lvSet(l) { const d = l - (R.lv | 0); R.lv = l; if (!d) return; R.cam.y -= d * WALL_H; if (R.camT) R.camT.y -= d * WALL_H; }
function setViewLv(l, quiet) {
  if (!G) return;
  if (l < 0) return;
  if (l >= levelsN()) {
    if (UI.mode !== 'build' && UI.mode !== 'buy') return;
    if (!addLevel()) { toast(`Högst ${MAX_LV} våningar.`, '🏢'); return; }
    if (!quiet) toast(`Våning ${l + 1}: bygg golv ovanpå golvet under, och ställ en hiss eller trappa där du vill kunna gå upp.`, '🏗️');
  }
  const down = l < R.lv; lvSet(l); if (down && !UI.build.orig) trimLevels();
  if (UI.buy) { R.ghost = null; R.ghostInfo = null; }
  worldDirty = true; lvBar();
}
function lvBar() {
  let el = document.getElementById('lvbar');
  if (!el) {
    el = document.createElement('div'); el.id = 'lvbar';
    el.innerHTML = '<button id="lv-up" title="Våningen ovanför">▲</button><b id="lv-n"></b><button id="lv-dn" title="Våningen under">▼</button>';
    document.body.appendChild(el);
    el.querySelector('#lv-up').onclick = () => { setViewLv(viewLv() + 1); sfx('click'); };
    el.querySelector('#lv-dn').onclick = () => { setViewLv(viewLv() - 1); sfx('click'); };
  }
  const n = G && G.lot ? levelsN() : 1, v = G && G.lot ? viewLv() : 0, edit = UI.mode === 'build' || UI.mode === 'buy';
  const show = !!G && G.lot && (n > 1 || edit) && !(typeof FPV !== 'undefined' && FPV.on);
  el.hidden = !show; if (!show) return;
  el.querySelector('#lv-n').textContent = v === 0 ? 'Botten' : `Vån ${v + 1}`;
  el.querySelector('#lv-up').disabled = v >= n - 1 && !(edit && n < MAX_LV);
  el.querySelector('#lv-dn').disabled = v <= 0;
}
{ const _sm = setMode; setMode = function () { const r = _sm.apply(this, arguments); if (UI.mode === 'live' && !UI.build.orig) { const n = trimLevels(); if (n && R.lv >= levelsN()) lvSet(levelsN() - 1); } lvBar(); return r; }; }
// välj en figur: visa våningen hen är på (kameran centreras på den upphöjda våningen)
{ const _sel = selectSim; selectSim = function (id) {
  const s = simById(id), live = s && present(s) && UI.mode === 'live' && !(typeof FPV !== 'undefined' && FPV.on);
  if (live) { lvSet(simLv(s)); lvBar(); }
  const z = ZOFF; ZOFF = live ? simLv(s) * WALL_H : 0;
  try { return _sel.apply(this, arguments); } finally { ZOFF = z; }
}; }

// ---- ritning ------------------------------------------------------------------------------------------
// Bottenvåningen ritas som vanligt (med låga väggar). Varje våning ovanför ritas sedan WALL_H högre upp,
// med golvbjälklaget, väggar, möbler och figurer, och våningarna under tonas ned.
function dimLot(c) {
  const h = 30;
  poly(c, [iso(0, 0, h), iso(W, 0, h), iso(W, 0, 0), iso(W, LOT_H, 0), iso(0, LOT_H, 0), iso(0, LOT_H, h)], 'rgba(29,36,51,.42)', null);
}
// golvet på en övervåning, med kant så att det syns att det är ett bjälklag, och hål där trappor går upp
function stairHoles(l) {
  const hole = new Set();
  for (const o of G.objs) if (OBJ[o.t] && OBJ[o.t].stair && !o.hidden && objLv(o) === l - 1) for (const [x, y] of objTiles(o)) hole.add(y * W + x);
  return hole;
}
function slab(c, l) {
  const F = G.lot.floor, hole = stairHoles(l), T = 10;
  const has = (x, y) => x >= 0 && y >= 0 && x < W && y < LOT_H && F[y][x] >= 0 && !hole.has(y * W + x);
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) {
    if (!has(x, y)) continue;
    if (!has(x, y + 1) && !hole.has((y + 1) * W + x)) poly(c, [iso(x, y + 1), iso(x + 1, y + 1), iso(x + 1, y + 1, -T), iso(x, y + 1, -T)], '#9a8f84', OUT, .8);
    if (!has(x + 1, y) && !hole.has(y * W + x + 1)) poly(c, [iso(x + 1, y), iso(x + 1, y + 1), iso(x + 1, y + 1, -T), iso(x + 1, y, -T)], '#857a70', OUT, .8);
    drawTile(c, x, y);
  }
  // hålets kanter
  for (const k of hole) {
    const x = k % W, y = (k / W) | 0;
    if (has(x, y - 1)) poly(c, [iso(x, y), iso(x + 1, y), iso(x + 1, y, -T), iso(x, y, -T)], '#6f655c', OUT, .8);
    if (has(x - 1, y)) poly(c, [iso(x, y), iso(x, y + 1), iso(x, y + 1, -T), iso(x, y, -T)], '#5f564e', OUT, .8);
  }
}
function selRing(c, s) {
  const [sx, sy] = iso(s.x, s.y), p = 1 + Math.sin(R.time * 4) * .06;
  c.beginPath(); c.ellipse(sx, sy, 17 * p, 8.5 * p, 0, 0, 7); c.fillStyle = moodColor(s.mood) + '66'; c.fill(); c.strokeStyle = moodColor(s.mood); c.lineWidth = 2.5; c.stroke();
}
function objPrimsLv(o, D, list, below) {
  const B = Builder(o); (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[(o.c || 0) % D.cols.length]);
  if (R.ghostId === o.id) B.prims.forEach(p => { const d = p.draw; p.draw = cc => { cc.save(); cc.globalAlpha = .45; d(cc); cc.restore(); }; });
  // trappan från våningen under: ritas i sin egen höjd men sorteras ihop med den här våningen
  if (below) B.prims.forEach(p => { p.z0 -= WALL_H; p.z1 -= WALL_H; const d = p.draw; p.draw = cc => { const z = ZOFF; ZOFF = z - WALL_H; try { d(cc); } finally { ZOFF = z; } }; });
  list.push(...B.prims);
}
function upperPass(c, V, keep) {
  const sel = selSim();
  try {
    for (let l = 1; l <= V; l++) {
      ZOFF = (l - 1) * WALL_H; dimLot(c);
      ZOFF = l * WALL_H;
      withLv(l, () => {
        R.wallMode = l < V ? 'ned' : keep.wm;
        slab(c, l);
        drawRugs(c);
        if (l === V) {
          if (sel && present(sel) && UI.mode === 'live' && !sel.ride && simLv(sel) === l) selRing(c, sel);
          if (keep.of) keep.of(c);
        }
        const list = [];
        wallPrims(list); railPrims(list, l);
        for (const o of G.objs) {
          const D = OBJ[o.t]; if (!D || D.draw === 'rug' || o.hidden) continue;
          const own = D.stair ? objLv(o) === l : onLv(o, l), below = !!D.stair && objLv(o) === l - 1;
          if (own || below) objPrimsLv(o, D, list, below);
        }
        if (l === V && keep.ghost) list.push(...keep.ghost);
        for (const s of G.sims) simPrim(s, list);
        if (typeof petPrims === 'function') petPrims(list);
        foodPrims(list);
        const sorted = sortPrims(list);
        for (const p of sorted) p.draw(c);
        if (l === V) { R.drawn = sorted; if (keep.ow) keep.ow(c); }
      });
    }
  } finally { ZOFF = 0; R.wallMode = 'ned'; }
}
// takläget (🏘️): familjens hus ritas stängt med tak, som grannarnas hus, och inget inne syns
function homeRoofB() {
  const key = (R.roomVer || 0) + '/' + levelsN() + '/' + G.lot.ext + '/' + (G.lot.roof || ROOF_DEF).join();
  if (R.roofB && R.roofB.key === key) return R.roofB.B;
  let B = null;
  try {
    const def = bldFromLot();
    if (def.w) B = bldMake({ ...def, x: def.lotX, y: def.lotY, id: 'hem', ref: { k: 'deco' }, seed: 7, roof: G.lot.roof || ROOF_DEF, objs: [], objs2: [], yard: [] });
  } catch (e) { console.warn('tak', e); }
  R.roofB = { key, B }; return B;
}
function roofFilter(list) {
  const B = homeRoofB(); if (!B) return list;
  const inside = p => { const x = Math.floor((p.x0 + p.x1) / 2), y = Math.floor((p.y0 + p.y1) / 2); return inLot(x, y) && ROOM[y][x] > 0; };
  const out = list.filter(p => !(p.ref && p.ref.k === 'wall') && !((p.sim || p.pet || (p.ref && (p.ref.k === 'obj' || p.ref.k === 'food'))) && inside(p)));
  const add = []; bldClosed(B, add);
  // skorsten på sadeltaken, ritad efter huset (samma plats och höjd som i 3D: byRoofChim i byggytor.js)
  const rf = G.lot.roof || ROOF_DEF, hp = add.find(p => p.bld);
  if (rf[0] !== 'flat' && hp) { const d0 = hp.draw, Ht = (B.H || WALL_H) * (B.floors || 1), x = B.x + B.w * .72, y = B.y + B.d * .2; hp.z1 = Math.max(hp.z1, Ht + 62); hp.draw = c => { d0(c); drawBox(c, x, y, Ht, x + .6, y + .6, Ht + 62, '#9a5a45', { top: '#3b3b48' }); }; }
  for (const p of add) { const b = screenBox(p); const z = R.cam.z, vx0 = R.cam.x - R.cw / 2 / z - 80, vx1 = R.cam.x + R.cw / 2 / z + 80; if (!(b[2] < vx0 || b[0] > vx1)) out.push(p); }
  return out;
}
const roofOn = () => R.wallMode === 'tak' && UI.mode === 'live' && !(typeof FPV !== 'undefined' && FPV.on);
{ const _r = render; render = function (rdt) {
  if (!G || !G.lot) return _r.apply(this, arguments);
  // förstapersonsvyn: väggar och rum gäller våningen figuren står på
  if (typeof FPV !== 'undefined' && FPV.on) { const s0 = selSim(), a0 = arguments, t0 = this; return withLv(s0 ? simLv(s0) : 0, () => _r.apply(t0, a0)); }
  // följ vald figur när den åker hiss eller går i trappan
  const s = selSim();
  if (s && UI.mode === 'live' && present(s) && !s.ride) { const l = simLv(s), F = R.lvFollow; if (F && F.id === s.id && F.lv !== l && R.lv === F.lv) lvSet(l); R.lvFollow = { id: s.id, lv: l }; }
  const V = viewLv(), args = arguments, self = this;
  if (R.lvShown !== V + '/' + levelsN() + '/' + UI.mode) { R.lvShown = V + '/' + levelsN() + '/' + UI.mode; lvBar(); }
  if (!V || roofOn()) {
    if (!roofOn()) return withLv(0, () => _r.apply(self, args));
    const sp = sortPrims; sortPrims = function (list) { sortPrims = sp; return sp(roofFilter(list)); };
    try { return withLv(0, () => _r.apply(self, args)); } finally { sortPrims = sp; }
  }
  // övervåning: bottenvåningen som vanligt men med låga väggar, sedan våningarna ovanför upphöjda
  const keep = { wm: R.wallMode, of: R.overlayFloor, ow: R.overlayWorld, ghost: R.ghost };
  R.wallMode = 'ned'; R.overlayFloor = null; R.overlayWorld = null; R.ghost = null; R.lvShow = V;
  R.afterPrims = c => upperPass(c, V, keep);
  try { return withLv(0, () => _r.apply(self, args)); }
  finally { R.wallMode = keep.wm; R.overlayFloor = keep.of; R.overlayWorld = keep.ow; R.ghost = keep.ghost; R.lvShow = 0; R.afterPrims = null; ZOFF = 0; }
}; }
// tryck på skärmen träffar den upphöjda våningen
{ const _sw = screenToWorld; screenToWorld = function (sx, sy) { return _sw.call(this, sx, sy + viewZ() * R.cam.z); }; }
{ const _ht = hitTest; hitTest = function () { const z = ZOFF; ZOFF = viewZ(); try { return _ht.apply(this, arguments); } finally { ZOFF = z; } }; }

// ---- tryck och byggverktyg gäller våningen man tittar på ----------------------------------------
for (const k of ['tapAt', 'updateGhost', 'placeBuy', 'rotateBuy', 'pickUp', 'sellMoving', 'buildTap', 'buildDrag', 'ensureGhostVisible', 'buyToolbar', 'planAccept', 'tplGhost', 'tplPlace']) {
  const f = window[k]; if (typeof f !== 'function') continue;
  window[k] = function () {
    const a = arguments, t = this; if (!G || !G.lot) return f.apply(t, a);
    const z = ZOFF; ZOFF = viewZ();
    try { return withLv(viewLv(), () => f.apply(t, a)); } finally { ZOFF = z; }
  };
}
// bygglägets plan sparar och jämför alla våningar
{ const _ps = planStart; planStart = function () { return withLv(0, () => _ps.apply(this, arguments)); }; }
{ const _pc = planCancel; planCancel = function () { const r = withLv(0, () => _pc.apply(this, arguments)); if (R.lv >= levelsN()) lvSet(levelsN() - 1); lvBar(); return r; }; }
planCost = function () {
  const O = UI.build.orig; let cost = 0, refund = 0, n = 0;
  if (!O) return { cost, refund, net: 0, n };
  const extra = k => k === 2 ? 120 : k === 3 ? 100 : 0, blank = planCost.blank || (planCost.blank = { hw: grid(0), vw: grid(0), floor: grid(-1) });   // tom våning, skapas en gång
  const N = Math.max(1 + ((O.up || []).length), levelsN());
  for (let l = 0; l < N; l++) {
    const A = l === 0 ? O : ((O.up || [])[l - 1] || blank), B = l === 0 ? lvLot(0) : ((G.lot.up || [])[l - 1] || blank);
    for (const k of ['hw', 'vw']) for (let y = 0; y < A[k].length; y++) for (let x = 0; x < A[k][y].length; x++) {
      const a = A[k][y][x], b = B[k][y] && B[k][y][x];
      if (!a && !b) continue;
      if (a && b && a[0] === b[0] && wallSide(a) === wallSide(b) && wallSide(a, 1) === wallSide(b, 1)) continue;
      n++;
      if (!a) cost += 40 + extra(b[0]) + (b[1] ? 5 : 0);
      else if (!b) refund += 20;
      else { if (a[0] !== b[0]) cost += extra(b[0]); cost += 5 * ((wallSide(a) !== wallSide(b)) + (wallSide(a, 1) !== wallSide(b, 1))); }
    }
    for (let y = 0; y < A.floor.length; y++) for (let x = 0; x < A.floor[y].length; x++) { const a = A.floor[y][x], b = B.floor[y][x]; if (a !== b) { n++; if (b >= 0) cost += FLOORS[b].pr; } }
  }
  if (O.ext !== G.lot.ext) { n++; cost += 200; }
  if ((O.roof || ROOF_DEF).join() !== (G.lot.roof || ROOF_DEF).join()) { n++; cost += 300; }
  cost *= PRIS.bygg; refund *= PRIS.bygg;   // prisnivån för bygge (data.js)
  return { cost, refund, net: cost - refund, n };
};
// golv uppe kräver golv på våningen under; väggar uppe kräver golv på minst ena sidan
// golv uppe bärs av golvet under, eller sticker ut högst en ruta från det (balkong)
function floorSupported(x, y) {
  if (LV === 0) return true;
  const F = lvLot(LV - 1).floor, ok = (a, b) => b >= 0 && b < LOT_H && a >= 0 && a < W && F[b][a] >= 0;
  return ok(x, y) || ok(x + 1, y) || ok(x - 1, y) || ok(x, y + 1) || ok(x, y - 1);
}
// räcken: kanter på en övervåning där golvet tar slut och det inte finns någon vägg (balkonger och terrasser)
function railEdges(l) {
  return withLv(l, () => {
    const F = G.lot.floor, hole = stairHoles(l), out = [];
    const has = (x, y) => x >= 0 && y >= 0 && x < W && y < LOT_H && F[y][x] >= 0;
    const edge = (x, y, nx, ny) => !has(nx, ny) && !hole.has(ny * W + nx) && !edgeWall(x, y, nx, ny);
    for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) {
      if (!has(x, y) || hole.has(y * W + x)) continue;
      if (edge(x, y, x, y - 1)) out.push(['h', x, y]); if (edge(x, y, x, y + 1)) out.push(['h', x, y + 1]);
      if (edge(x, y, x - 1, y)) out.push(['v', x, y]); if (edge(x, y, x + 1, y)) out.push(['v', x + 1, y]);
    }
    return out;
  });
}
const RAIL_H = 30;
function railPrims(list, l) {
  const col = '#f4f1ea', dark = '#5c5c66';
  for (const [k, x, y] of railEdges(l)) {
    const b = k === 'h' ? { x0: x, x1: x + 1, y0: y - .04, y1: y + .04 } : { x0: x - .04, x1: x + .04, y0: y, y1: y + 1 };
    list.push({ ...b, z0: 0, z1: RAIL_H + 3, ref: { k: 'deco' }, draw: c => {
      for (let i = 0; i <= 4; i++) { const a = i / 4, px = k === 'h' ? x + a : x, py = k === 'h' ? y : y + a; drawBox(c, px - .025, py - .025, 0, px + .025, py + .025, RAIL_H, i % 4 ? col : dark); }
      drawBox(c, b.x0, b.y0, RAIL_H, b.x1, b.y1, RAIL_H + 3, dark);
    } });
  }
}
function upperWallOk(k, x, y) {
  if (LV === 0) return true;
  const F = G.lot.floor, a = k === 'h' ? [x, y - 1] : [x - 1, y], b = [x, y];
  return [a, b].some(([p, q]) => q >= 0 && q < LOT_H && p >= 0 && p < W && F[q][p] >= 0);
}

// ---- hiss- och trappmeny: åk/gå till en annan våning --------------------------------------------
{ const _om = objMenu; objMenu = function (o, sx, sy) {
  const D = OBJ[o.t]; if (!D.lift && !D.stair) return _om.apply(this, arguments);
  const s = selSim(); if (!s) return;
  if (s.state === 'away') { toast(`${s.name} är inte hemma.`, '🚌'); return; }
  const stops = tStops(o), here = simLv(s), items = [], st = !!D.stair, e0 = st ? '🪜' : '🛗';
  for (const l of stops) if (l !== here) {
    const d = tDoor(o, l), up = l > here, verb = st ? 'Gå' : 'Åk';
    items.push({ n: l === 0 ? `${verb} ner till bottenvåningen` : `${verb} ${up ? 'upp' : 'ner'} till våning ${l + 1}`, e: up ? '⬆️' : '⬇️', fn: () => queue(s, { k: 'go', x: d[0], y: d[1], lv: l, n: `${st ? 'Trappan' : 'Hissen'} till ${l === 0 ? 'botten' : 'våning ' + (l + 1)}`, e: e0 }) });
  }
  if (!items.length) items.push({ n: stops.length < 2 ? (st ? 'Trappan behöver golv framför sig och där den slutar uppe' : 'Hissen behöver golv framför dörren på minst två våningar') : `${s.name} är redan här`, e: 'ℹ️', dis: 1 });
  showMenu(sx, sy, D.n, items);
}; }

// ---- inget kan stå i luften: föremål uppe utan golv åker till förrådet ---------------------------
{ const _pa = planAccept; planAccept = function () {
  const r = _pa.apply(this, arguments); if (!r) return r;
  const loose = G.objs.filter(o => objLv(o) > 0 && !OBJ[o.t].lift && objTiles(o).some(([x, y]) => { const L = (G.lot.up || [])[objLv(o) - 1]; return !L || L.floor[y][x] < 0; }));
  for (const o of loose) { const { id, x, y, r: rr, t, c, baby, on, hidden, lv, ...extra } = o; (G.inv = G.inv || []).push({ t, c: c || 0, extra }); removeObj(o); }
  if (loose.length) { rebuildWorld(); toast(`${loose.length} sak${loose.length === 1 ? '' : 'er'} stod på golv som revs och ligger nu i förrådet.`, '📦'); }
  return r;
}; }

// ---- figurer som hamnat på en våning utan golv flyttas ned -------------------------------------
function lvRescue() {
  if (worldDirty) rebuildWorld();
  for (const s of G.sims) {
    const l = s.lv | 0; if (!l || s.ride || s.state === 'away') continue;
    const x = Math.floor(s.x), y = Math.floor(s.y);
    const lift = transports().some(e => { const st = tStops(e); return st.includes(l) && st.length > 1; });
    if (l >= levelsN() || !lift || (!walkOnLv(l, x, y) && !(LVC[l] && LVC[l].OCC[y] && LVC[l].OCC[y][x] > 0))) { s.lv = 0; s.path = null; }
  }
  for (const p of G.pets || []) {
    const l = p.lv | 0; if (!l || p.ride) continue;
    const x = Math.floor(p.x), y = Math.floor(p.y), ok = transports().some(e => { const st = tStops(e); return st.includes(l) && st.length > 1; });
    if (l >= levelsN() || !ok || (!walkOnLv(l, x, y) && !(LVC[l] && LVC[l].OCC[y] && LVC[l].OCC[y][x] > 0))) { p.lv = 0; p.path = null; p.act = null; }
  }
}
{ const _mt = minuteTick; minuteTick = function () { _mt.apply(this, arguments); if (G && G.lot && G.lot.up && G.lot.up.length) lvRescue(); }; }

if (document.readyState === 'loading') addEventListener('DOMContentLoaded', lvBar); else lvBar();

// sparning: alltid med bottenvåningen på sin plats i G.lot
{ const _pk = packState; packState = function () { const a = arguments, t = this; return withLv(0, () => _pk.apply(t, a)); }; }
