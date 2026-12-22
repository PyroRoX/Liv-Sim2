/* Liv_Sim 2 – Bygglägets Gå runt (🚶): stå i huset i ögonhöjd och inred medan du går omkring.
   Det är samma 3D-scen som dockskåpet (bygg3d.js), med kameran i ögonhöjd på våningen man tittar på.
   Dra för att titta runt, gå med pilknapparna (eller W A S D / piltangenterna). Väggar och fönster stoppar,
   dörrar går att gå igenom. Alla flikar fungerar som i 3D: ställ ut möbler, bygg, lägg golv och måla. */
'use strict';

BL_VIEWS.forEach(v => { if (v[0] === 'fp') { v[1] = '🚶'; v[2] = 'Gå runt'; } });
const BGR = { eye: .6, speed: 2.4, turn: 1.8, r: .22 };   // ögonhöjd (andel av våningshöjden), rutor/s, radianer/s, avstånd till vägg

// ---- starta och sluta -------------------------------------------------------------------------------------------
function bgrStart() {
  if (!BL.on) return;
  if (BL.view !== '3d') { blView('3d'); if (BL.view !== '3d') return; }
  if (typeof F3 === 'undefined' || !F3.ready || !B3.cam) { toast('Vänta tills 3D har laddat.', '🧱'); return; }
  const O = B3.orb;
  // börja mitt i ett rum på våningen (det som ligger närmast mitten av vyn), annars mitt i vyn
  // fri sikt åt ett håll: väggar och möbler stoppar (möbler bara i andra rutor än den man står i)
  const occ = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); return typeof OCC !== 'undefined' && OCC[Y] && OCC[Y][X]; };
  const ray = (x, y, th, max) => { const fx = -Math.sin(th), fz = -Math.cos(th), X0 = Math.floor(x), Y0 = Math.floor(y); let d = 0; while (d < max && !bgrBlocked(x + fx * d, y + fz * d, x + fx * (d + .25), y + fz * (d + .25))) { d += .25; const X = Math.floor(x + fx * d), Y = Math.floor(y + fz * d); if ((X !== X0 || Y !== Y0) && occ(x + fx * d, y + fz * d)) break; } return d; };
  const cone = (x, y, th, max) => Math.min(ray(x, y, th - .3, max), ray(x, y, th, max), ray(x, y, th + .3, max)); // en kon, så att blicken inte smiter förbi ett hörn
  // börja i en ledig ruta med fritt omkring sig, i rummet närmast mitten av vyn (annars mitt i vyn)
  const p = withLv(viewLv(), () => { if (worldDirty) rebuildWorld(); let best = null, bs = -1e9; for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x + .5, y + .5) > 0 && !occ(x + .5, y + .5)) { let fri = 9; for (let i = 0; i < 4; i++) fri = Math.min(fri, ray(x + .5, y + .5, i * Math.PI / 2, 2)); const sc = Math.min(fri, 1.5) * 3 - Math.hypot(x + .5 - O.tx, y + .5 - O.tz) * .5; if (sc > bs) { bs = sc; best = [x + .5, y + .5]; } } return best; }) || [O.tx, O.tz];
  B3.walk = { x: p[0], z: p[1], mv: [0, 0, 0], orb: { ...O }, t: performance.now() };
  // ett drag ska titta runt: börja i Möbler (byggverktygen kan väljas igen)
  if (BL.tab === 'bygg' || BL.tab === 'matt') { BL.tab = 'mobler'; BL.tool = 'mobel'; BL.sel = null; }
  // vänd mot det håll där det är längst fritt (inte rakt in i en vägg eller en möbel)
  let bt = O.th, bl = -1;
  withLv(viewLv(), () => { for (let i = 0; i < 16; i++) { const th = i * Math.PI / 8, d = cone(p[0], p[1], th, 8); if (d > bl) { bl = d; bt = th; } } });
  O.th = bt; O.ph = .08; B3.cam.fov = 70; B3.dirty = true; sfx('click'); blUi();
}
function bgrStop() {
  if (!B3.walk) return;
  Object.assign(B3.orb, B3.walk.orb); B3.walk = null; if (B3.cam) B3.cam.fov = 40; B3.dirty = true; blUi();
}
{ const _v = blView; blView = function (v) {
  if (v === 'fp') { if (!B3.walk) bgrStart(); return; }
  if (B3.walk) { bgrStop(); if (v === '3d') return; }
  return _v.apply(this, arguments);
}; }
// stängs byggläget slutar man gå runt (nästa gång öppnas dockskåpet)
{ const _c = blClose; blClose = function () { const r = _c.apply(this, arguments); if (!BL.on && B3.walk) { Object.assign(B3.orb, B3.walk.orb); B3.walk = null; if (B3.cam) B3.cam.fov = 40; } return r; }; }

// ---- gå: ett steg per bildruta från bygg3d.js -----------------------------------------------------------------------
function bgrBlocked(x0, z0, x1, z1) {
  return withLv(viewLv(), () => {
    const tx = Math.floor(x0), ty = Math.floor(z0), nx = Math.floor(x1), ny = Math.floor(z1);
    if (!inLot(nx, ny)) return true;
    const wall = (a, b, c, d) => { let w; if (c === a + 1) w = G.lot.vw[b][a + 1]; else if (c === a - 1) w = G.lot.vw[b][a]; else if (d === b + 1) w = G.lot.hw[b + 1] && G.lot.hw[b + 1][a]; else if (d === b - 1) w = G.lot.hw[b][a]; return !!w && w[0] !== 2; };
    if (nx !== tx && wall(tx, ty, nx, ty)) return true;
    if (ny !== ty && wall(nx, ty, nx, ny)) return true;
    if (nx !== tx && ny !== ty && wall(tx, ty, tx, ny)) return true;
    return false;
  });
}
function b3WalkStep() {
  const K = B3.walk, O = B3.orb, now = performance.now(), dt = Math.min(.05, (now - K.t) / 1000); K.t = now;
  const [f, s, t] = K.mv;
  if (t) { O.th += t * BGR.turn * dt; B3.dirty = true; }   // t = 1 (↶) vrider åt vänster
  if (f || s) {
    // kameran tittar mot -(sin th, cos th) i markplanet
    const fx = -Math.sin(O.th), fz = -Math.cos(O.th), rx = -fz, rz = fx;
    let dx = (fx * f + rx * s) * BGR.speed * dt, dz = (fz * f + rz * s) * BGR.speed * dt;
    const r = BGR.r, sx = Math.sign(dx) * r, sz = Math.sign(dz) * r;
    if (dx && bgrBlocked(K.x, K.z, K.x + dx + sx, K.z)) dx = 0;
    if (dz && bgrBlocked(K.x + dx, K.z, K.x + dx, K.z + dz + sz)) dz = 0;
    K.x += dx; K.z += dz; B3.dirty = true;
  }
  if (O.tx !== K.x || O.tz !== K.z || O.d !== .05) B3.dirty = true;
  O.tx = K.x; O.tz = K.z; O.ty = viewLv() * B3_WH + B3_WH * BGR.eye; O.d = .05;
}

// ---- knappar: pilkors till höger, och tangenter -------------------------------------------------------------------------
{ const st = document.createElement('style'); st.textContent = `#bygg .bgr-pad{position:absolute;right:10px;top:38%;z-index:3;display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(3,46px);gap:4px;touch-action:none}
#bygg .bgr-pad button{min-height:0;padding:0;font-size:18px;background:rgba(255,255,255,.8);border-radius:14px}
#bygg.drag .bgr-pad{opacity:.3}
@media (orientation:landscape) and (max-height:520px){#bygg .bgr-pad{top:50px;bottom:auto;left:10px;right:auto;grid-template-columns:repeat(3,40px);grid-template-rows:repeat(3,40px)}}`; document.head.appendChild(st); }
const BGR_KEYS = [['↶', 0, 0, 1, '1 / 1'], ['▲', 1, 0, 0, '1 / 2'], ['↷', 0, 0, -1, '1 / 3'], ['◀', 0, -1, 0, '2 / 1'], ['▶', 0, 1, 0, '2 / 3'], ['▼', -1, 0, 0, '3 / 2']];
function bgrPad() {
  const box = $('#bygg'); if (!box) return; let pad = box.querySelector('.bgr-pad');
  if (!B3.walk || BL.view !== '3d') { if (pad) pad.remove(); return; }
  if (pad) return;
  box.insertAdjacentHTML('beforeend', `<div class="bgr-pad">${BGR_KEYS.map(([e], i) => `<button data-bgr="${i}" style="grid-area:${BGR_KEYS[i][4]}">${e}</button>`).join('')}</div>`);
  pad = box.querySelector('.bgr-pad');
  pad.querySelectorAll('[data-bgr]').forEach(b => {
    const k = BGR_KEYS[+b.dataset.bgr];
    const on = e => { e.preventDefault(); if (!B3.walk) return; try { b.setPointerCapture(e.pointerId); } catch (er) { tyst(er); } B3.walk.mv = [k[1], k[2], k[3]]; B3.walk.t = performance.now(); B3.dirty = true; };
    const off = () => { if (B3.walk) B3.walk.mv = [0, 0, 0]; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', e => e.preventDefault());
  });
}
const BGR_KB = { ArrowUp: [1, 0, 0], w: [1, 0, 0], ArrowDown: [-1, 0, 0], s: [-1, 0, 0], a: [0, -1, 0], d: [0, 1, 0], ArrowLeft: [0, 0, 1], ArrowRight: [0, 0, -1], q: [0, 0, 1], e: [0, 0, -1] };
addEventListener('keydown', e => { const k = BGR_KB[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || !B3.walk || !BL.on || e.target.matches('input,textarea')) return; e.preventDefault(); if (!e.repeat) B3.walk.t = performance.now(); B3.walk.mv = k.slice(); B3.dirty = true; });
addEventListener('keyup', e => { if (B3.walk && BGR_KB[e.key.length === 1 ? e.key.toLowerCase() : e.key]) B3.walk.mv = [0, 0, 0]; });

// vyknapparna: 🚶 lyser medan man går runt, och pilkorset visas
{ const _u = blUi; blUi = function () {
  const r = _u.apply(this, arguments);
  if (B3.walk) {
    $$('#bygg [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === 'fp'));
    const h = $('#bygg .bl-hint'); if (h && !BL.sel) h.textContent = 'Gå med pilarna, dra för att titta runt. ' + (BL.tab === 'mobler' ? 'Välj en möbel och tryck på golvet för att ställa ut den.' : BL.tab === 'ytor' ? 'Tryck i ett rum för golv eller färg.' : 'Byggverktygen fungerar som i 3D.');
  }
  bgrPad(); return r;
}; }
