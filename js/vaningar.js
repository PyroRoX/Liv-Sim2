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
    d2: 'Panoramahiss i glas med mässingskarm. Går genom alla våningar.' }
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
// väg till målet, med hiss om målet är på en annan våning. Hissåkningen är en punkt { lift: våning, o: hissens id }
function pathAnyLv(s, goals, ex, opt) {
  if (worldDirty) rebuildWorld();
  const sl = s.lv | 0; let gl = goalLv(s, goals, ex); if (gl >= levelsN()) gl = 0;
  if (gl === sl) return withLv(sl, () => findPath(s.x, s.y, goals, opt));
  let best = null;
  for (const e of lifts()) {
    const d = liftDoor(e); if (!walkOnLv(gl, d[0], d[1])) continue;
    const p1 = withLv(sl, () => findPath(s.x, s.y, [d])); if (!p1) continue;
    const p2 = withLv(gl, () => findPath(d[0] + .5, d[1] + .5, goals, opt)); if (!p2) continue;
    const n = p1.length + p2.length + Math.abs(gl - sl) * 2;
    if (!best || n < best.n) best = { n, path: [...p1, { lift: gl, o: e.id }, ...p2.slice(1)] };
  }
  return best ? best.path : null;
}
function startRide(s, m) {
  const e = objById(m.o), from = s.lv | 0;
  s.ride = { to: m.lift, from, o: m.o, until: G.t + .8 + .5 * Math.abs(m.lift - from) };
  s.anim = null; if (e) { const [cx, cy] = objCenter(e); s.dir = [cx - s.x, cy - s.y]; }
  bubble(s, m.lift > from ? '🛗⬆️' : '🛗⬇️', 1.5);
  if (typeof sfx === 'function' && s.id === G.sel) sfx('click');
}
// varje figur uppdateras på sin egen våning
function tickSimLv(s, dt) {
  if (s.state === 'away' || (s.lv | 0) >= levelsN()) { s.lv = 0; s.ride = null; }
  if (s.ride) {
    if (G.t < s.ride.until) { if (s.stage !== 'bebis' && s.role !== 'walker') decaySim(s, dt); return; }
    s.lv = s.ride.to; s.ride = null;
  }
  withLv(simLv(s), () => tickSim(s, dt));
}
// husdjuren håller till på bottenvåningen
{ const _tp = typeof tickPets === 'function' ? tickPets : null; if (_tp) tickPets = function () { return withLv(0, () => _tp.apply(this, arguments)); }; }

// ---- våningsväljare --------------------------------------------------------------------------------
R.lv = 0;
const viewLv = () => (G && G.lot && R.lv < levelsN()) ? R.lv : (R.lv = 0);
function setViewLv(l, quiet) {
  if (!G) return;
  if (l < 0) return;
  if (l >= levelsN()) {
    if (UI.mode !== 'build' && UI.mode !== 'buy') return;
    if (!addLevel()) { toast(`Högst ${MAX_LV} våningar.`, '🏢'); return; }
    if (!quiet) toast(`Våning ${l + 1}: bygg golv ovanpå golvet under, och ställ en hiss där du vill kunna åka upp.`, '🏗️');
  }
  if (l < R.lv && !UI.build.orig) { R.lv = l; trimLevels(); } else R.lv = l;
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
{ const _sm = setMode; setMode = function () { const r = _sm.apply(this, arguments); if (UI.mode === 'live' && !UI.build.orig) { const n = trimLevels(); if (n && R.lv >= levelsN()) R.lv = levelsN() - 1; } lvBar(); return r; }; }
// välj en figur: visa våningen hen är på
{ const _sel = selectSim; selectSim = function (id) { const r = _sel.apply(this, arguments); const s = simById(id); if (s && present(s) && UI.mode === 'live') { R.lv = simLv(s); lvBar(); } return r; }; }

// ---- ritning ------------------------------------------------------------------------------------------
// övervåning: marken och bottenvåningen syns svagt under, sedan golvet på våningen man tittar på
function upperGround(c, dg) {
  const V = LV;
  withLv(0, () => dg(c));
  poly(c, [iso(0, 0), iso(W, 0), iso(W, LOT_H), iso(0, LOT_H)], 'rgba(29,36,51,.55)', null);
  // väggarna på våningen under som tunna linjer
  const below = lvLot(V - 1);
  c.save(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath();
  for (let y = 0; y <= LOT_H; y++) for (let x = 0; x < W; x++) {
    if (below.hw[y] && below.hw[y][x]) { const a = iso(x, y), b = iso(x + 1, y); c.moveTo(...a); c.lineTo(...b); }
    if (below.vw[y] && below.vw[y][x]) { const a = iso(x, y), b = iso(x, y + 1); c.moveTo(...a); c.lineTo(...b); }
  }
  c.stroke(); c.restore();
  // golvet här uppe, med en kant så att det syns att det är ett bjälklag
  const F = G.lot.floor;
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (F[y][x] >= 0) {
    if (y + 1 >= LOT_H || F[y + 1][x] < 0) poly(c, [iso(x, y + 1), iso(x + 1, y + 1), iso(x + 1, y + 1, -6), iso(x, y + 1, -6)], '#9a8f84', OUT, .8);
    if (x + 1 >= W || F[y][x + 1] < 0) poly(c, [iso(x + 1, y), iso(x + 1, y + 1), iso(x + 1, y + 1, -6), iso(x + 1, y, -6)], '#857a70', OUT, .8);
    drawTile(c, x, y);
  }
}
{ const _r = render; render = function (rdt) {
  if (!G || !G.lot) return _r.apply(this, arguments);
  // förstapersonsvyn: väggar och rum gäller våningen figuren står på
  if (typeof FPV !== 'undefined' && FPV.on) { const s0 = selSim(), a0 = arguments, t0 = this; return withLv(s0 ? simLv(s0) : 0, () => _r.apply(t0, a0)); }
  // följ vald figur när den åker hiss
  const s = selSim();
  if (s && UI.mode === 'live' && present(s) && !s.ride) { const l = simLv(s), F = R.lvFollow; if (F && F.id === s.id && F.lv !== l) R.lv = l; R.lvFollow = { id: s.id, lv: l }; }
  const V = viewLv();
  if (R.lvShown !== V + '/' + levelsN() + '/' + UI.mode) { R.lvShown = V + '/' + levelsN() + '/' + UI.mode; lvBar(); }
  if (!V) return _r.apply(this, arguments);
  const dg = drawGround, args = arguments, self = this;
  drawGround = function (c) { upperGround(c, dg); };
  try { return withLv(V, () => _r.apply(self, args)); } finally { drawGround = dg; }
}; }

// ---- tryck och byggverktyg gäller våningen man tittar på ----------------------------------------
for (const k of ['tapAt', 'updateGhost', 'placeBuy', 'rotateBuy', 'pickUp', 'sellMoving', 'buildTap', 'buildDrag', 'ensureGhostVisible', 'buyToolbar', 'planAccept', 'tplGhost', 'tplPlace']) {
  const f = window[k]; if (typeof f !== 'function') continue;
  window[k] = function () { const a = arguments, t = this; return G && G.lot ? withLv(viewLv(), () => f.apply(t, a)) : f.apply(t, a); };
}
// bygglägets plan sparar och jämför alla våningar
{ const _ps = planStart; planStart = function () { return withLv(0, () => _ps.apply(this, arguments)); }; }
{ const _pc = planCancel; planCancel = function () { const r = withLv(0, () => _pc.apply(this, arguments)); if (R.lv >= levelsN()) R.lv = levelsN() - 1; lvBar(); return r; }; }
planCost = function () {
  const O = UI.build.orig; let cost = 0, refund = 0, n = 0;
  if (!O) return { cost, refund, net: 0, n };
  const extra = k => k === 2 ? 120 : k === 3 ? 100 : 0, blank = { hw: grid(0), vw: grid(0), floor: grid(-1) };
  const N = Math.max(1 + ((O.up || []).length), levelsN());
  for (let l = 0; l < N; l++) {
    const A = l === 0 ? O : ((O.up || [])[l - 1] || blank), B = l === 0 ? lvLot(0) : ((G.lot.up || [])[l - 1] || blank);
    for (const k of ['hw', 'vw']) for (let y = 0; y < A[k].length; y++) for (let x = 0; x < A[k][y].length; x++) {
      const a = A[k][y][x], b = B[k][y] && B[k][y][x];
      if (!a && !b) continue;
      if (a && b && a[0] === b[0] && a[1] === b[1]) continue;
      n++;
      if (!a) cost += 40 + extra(b[0]) + (b[1] ? 5 : 0);
      else if (!b) refund += 20;
      else { if (a[0] !== b[0]) cost += extra(b[0]); if (a[1] !== b[1]) cost += 5; }
    }
    for (let y = 0; y < A.floor.length; y++) for (let x = 0; x < A.floor[y].length; x++) { const a = A.floor[y][x], b = B.floor[y][x]; if (a !== b) { n++; if (b >= 0) cost += FLOORS[b].pr; } }
  }
  if (O.ext !== G.lot.ext) { n++; cost += 200; }
  return { cost, refund, net: cost - refund, n };
};
// golv uppe kräver golv på våningen under; väggar uppe kräver golv på minst ena sidan
function floorSupported(x, y) { if (LV === 0) return true; const B = lvLot(LV - 1); return B.floor[y][x] >= 0; }
function upperWallOk(k, x, y) {
  if (LV === 0) return true;
  const F = G.lot.floor, a = k === 'h' ? [x, y - 1] : [x - 1, y], b = [x, y];
  return [a, b].some(([p, q]) => q >= 0 && q < LOT_H && p >= 0 && p < W && F[q][p] >= 0);
}

// ---- hissmeny: åk till en annan våning ----------------------------------------------------------
{ const _om = objMenu; objMenu = function (o, sx, sy) {
  if (!OBJ[o.t].lift) return _om.apply(this, arguments);
  const s = selSim(); if (!s) return;
  if (s.state === 'away') { toast(`${s.name} är inte hemma.`, '🚌'); return; }
  const stops = liftStops(o), here = simLv(s), d = liftDoor(o), items = [];
  for (const l of stops) if (l !== here) items.push({ n: l === 0 ? 'Åk ner till bottenvåningen' : `Åk ${l > here ? 'upp' : 'ner'} till våning ${l + 1}`, e: l > here ? '⬆️' : '⬇️', fn: () => queue(s, { k: 'go', x: d[0], y: d[1], lv: l, n: `Hissen till ${l === 0 ? 'botten' : 'våning ' + (l + 1)}`, e: '🛗' }) });
  if (!items.length) items.push({ n: stops.length < 2 ? 'Hissen behöver golv framför dörren på minst två våningar' : `${s.name} är redan här`, e: 'ℹ️', dis: 1 });
  showMenu(sx, sy, OBJ[o.t].n, items);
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
    const lift = lifts().some(e => liftStops(e).includes(l) && liftStops(e).length > 1);
    if (l >= levelsN() || !lift || (!walkOnLv(l, x, y) && !(LVC[l] && LVC[l].OCC[y] && LVC[l].OCC[y][x] > 0))) { s.lv = 0; s.path = null; }
  }
}
{ const _mt = minuteTick; minuteTick = function () { _mt.apply(this, arguments); if (G && G.lot && G.lot.up && G.lot.up.length) lvRescue(); }; }

if (document.readyState === 'loading') addEventListener('DOMContentLoaded', lvBar); else lvBar();

// sparning: alltid med bottenvåningen på sin plats i G.lot
{ const _pk = packState; packState = function () { const a = arguments, t = this; return withLv(0, () => _pk.apply(t, a)); }; }
