/* Liv_Sim 2 – inne i stadens byggnader i 3D. När den valda figuren är på en plats i stan (inne.js)
   visar förstapersonsvyn platsen inifrån: kameran går med figuren, och familjen och folket på platsen
   syns som 3D-figurer där de sitter, står, dansar och går runt. */
'use strict';

// en figur i stan som en låtsas-sim för 3D-koden (den läser x, y, pose, anim, dir och cur)
function inne3Fake(s, P, id, act) {
  const D = act ? (act.startsWith('soc:') ? CSOC[act.slice(4)] : CACTS[act]) : null;
  return { ...s, id, x: P.x, y: P.y, gx: 0, gy: 0, dir: P.fdir || P.dir || [0, 1], pose: P.pose || 'stand', anim: P.anim || null, seatZ: P.z || 20,
    lv: P.fl | 0, ride: P.cz ? { stair: 1 } : null, rideZ: P.cz || 0,
    cur: D ? { e: D.e, n: D.n } : null, carry: null, bub: null, crying: false, sleepUntil: 0, state: 'here' };
}
// är den valda figuren inne på en plats i stan och ska visas i 3D?
function inne3Sel() {
  if (!GFX.fp || !G || UI.mode !== 'live' || GFX.fp3 === false || (typeof F3 !== 'undefined' && F3.failed)) return null;
  const s = selSim(); if (!s || !inneHere(s)) return null;
  const P = INNE.pos.get(s.id); if (!P || P.p !== s.trip.p) return null;
  const el = $('#venue'); if (venueSim != null && !(el && el.classList.contains('inline'))) return null;   // helskärmsmenyn är öppen
  const B = inneB(P.p); return B ? { s, P, B } : null;
}

// förstapersonsläget gäller också inne på platserna i stan
{ const _a = fpActive; fpActive = function () { return _a.apply(this, arguments) || !!inne3Sel(); }; }

// 3D-vyn: titta genom figurens ögon inne i byggnaden
{ const _f = f3Render; f3Render = function (rdt) {
  const I = inne3Sel(); if (!I) { F3.inne = null; return _f.apply(this, arguments); }
  const { s, P, B } = I, fake = inne3Fake(s, P, s.id, s.trip.act);
  const g = inneGrid(B, P.fl | 0), lamps = [];
  if (B.walls !== false) for (const r of B.rooms) if ((r.u1 - r.u0) * (r.v1 - r.v0) >= 3 && !r.fl) lamps.push({ x: B.x + (r.u0 + r.u1) / 2, y: B.y + (r.v0 + r.v1) / 2 });
  F3.inne = {
    inRoom: B.walls !== false, z: (P.fl | 0) * (B.H || WALL_H) + (P.cz || 0),
    lamps: lamps.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, 6),
    wall: (x0, y0, x1, y1) => !inneLine(g, x0, y0, x1, y1) || inneIdx(g, x1, y1) < 0,
    sims: (px, py) => inne3Sims(s, px, py),
  };
  const real = selSim; selSim = () => fake;
  try { return _f.apply(this, arguments); } finally { selSim = real; F3.inne = null; }
}; }
// enkla vyn (utan 3D) kan inte visa stan: vänta på 3D
{ const _r = fpRender; fpRender = function (rdt) {
  if (inne3Sel() && !(F3.ready && GFX.fp3 !== false)) {
    if (!F3.failed) f3Load();
    try { const tmp = []; neighborPrims(tmp); } catch (e) { tyst(e); }       // figurerna fortsätter röra sig
    const c = FPV.c; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2a2440'; c.fillRect(0, 0, FPV.cv.width, FPV.cv.height);
    const t = $('#fptxt'); if (t) t.textContent = '👁️ Laddar 3D…';
    return;
  }
  return _r.apply(this, arguments);
}; }

// familjen (utom den man ser genom) och folket på samma plats
function inne3Sims(sel, px, py) {
  if (typeof f3Sim !== 'function') return;
  const near = (x, y) => { const d = Math.hypot(x - px, y - py); return d > .45 && d < 26; };   // inte de som står i kameran
  for (const t of hh()) {
    if (t === sel || !inneHere(t)) continue;
    const P = INNE.pos.get(t.id); if (P && P.pose && near(P.x, P.y)) f3Sim(inne3Fake(t, P, t.id, t.trip.act), px, py);
  }
  for (const N of (INNE.npc || new Map()).values()) {
    if (!N.pose || !near(N.x, N.y)) continue;
    const n = npcById(N.id); if (n) f3Sim(inne3Fake(n, N, 1e5 + N.id, null), px, py);
  }
}
