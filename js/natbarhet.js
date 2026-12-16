/* Liv_Sim 2 – Byggläget varnar när en möbel inte går att nå.
   Efter varje ändring (blAfter) räknas framkomligheten om med reachMap (world.js) på alla våningar.
   Möbler som just blivit omöjliga att komma åt nämns i en notis; sådant som redan var stängt upprepas inte.
   Tv:n ses från soffan och trappor och hissar räknas inte. */
'use strict';

const NB = { key: null, set: new Set() };

// id:n på möbler som ingen kan komma fram till, på alla våningar
function nbUnreachable() {
  const out = [];
  for (let l = 0; l < levelsN(); l++) withLv(l, () => {
    const m = reachMap();
    for (const o of G.objs) {
      const D = OBJ[o.t]; if (!D || !D.use || D.stair || D.lift || D.draw === 'tv' || o.hidden || objLv(o) !== l) continue;
      if (!objReach(m, o)) out.push(o.id);
    }
  });
  return out;
}
// enkel nyckel: möblernas platser och väggarna, så att samma läge inte räknas om
function nbKey() {
  const L = G.lot;
  return JSON.stringify([G.objs.map(o => [o.id, o.x, o.y, o.r, o.lv | 0]), L.hw, L.vw, L.floor, (L.up || []).map(u => [u.hw, u.vw, u.floor])]);
}
function nbCheck(warn) {
  if (!G || !G.lot) return;
  let k; try { k = nbKey(); } catch (e) { return; }
  if (k === NB.key) return;
  NB.key = k;
  let now; try { now = nbUnreachable(); } catch (e) { return; }
  const fresh = warn ? now.filter(id => !NB.set.has(id)) : [];
  const changed = now.length !== NB.set.size || now.some(id => !NB.set.has(id));
  NB.set = new Set(now);
  if (changed && typeof nbDraw3d === 'function' && BL.view === '3d') nbDraw3d();
  if (!fresh.length) return;
  const names = [...new Set(fresh.map(id => { const o = objById(id); return o ? OBJ[o.t].n : null; }).filter(Boolean))];
  const txt = names.length > 2 ? `${names.slice(0, 2).join(', ')} och ${names.length - 2} till` : names.join(' och ');
  toast(`${txt} går inte att nå – ingen kommer fram${names.length > 1 ? ' till dem' : ''}.`, '🚧');
}
// byggläget öppnas: läget nu är utgångsläget, sedan varnas bara för nya
{ const _o = blOpen; blOpen = function () { const r = _o.apply(this, arguments); NB.key = null; NB.set = new Set(); if (BL.on) nbCheck(false); return r; }; }
{ const _a = blAfter; blAfter = function () { const r = _a.apply(this, arguments); if (BL.on) nbCheck(true); return r; }; }

// ---- röd ram runt de instängda möblerna ------------------------------------------------------------------------
function nbDraw2d(c) {
  if (!NB.set.size) return;
  c.save(); c.strokeStyle = '#e2553f'; c.lineWidth = .12; c.setLineDash([.22, .14]); c.fillStyle = 'rgba(226,85,63,.18)';
  for (const id of NB.set) {
    const o = objById(id); if (!o || !onLv(o, LV)) continue; const t = objTiles(o); if (!t.length) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of t) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a + 1); y1 = Math.max(y1, b + 1); }
    c.fillRect(x0, y0, x1 - x0, y1 - y0); c.strokeRect(x0 + .06, y0 + .06, x1 - x0 - .12, y1 - y0 - .12);
  }
  c.restore();
}
function nbDraw3d() {
  if (typeof B3 === 'undefined' || !B3.root || typeof THREE === 'undefined') return;
  for (const m of NB.m3 || []) { B3.root.remove(m); f3Dispose(m); }
  NB.m3 = [];
  if (!NB.set.size) return;
  B3.root.updateMatrixWorld(true);
  for (const g of B3.objs) {
    if (!NB.set.has(g.userData.oid)) continue;
    const bx = new THREE.Box3().setFromObject(g); if (bx.isEmpty()) continue;
    const sz = bx.getSize(new THREE.Vector3()).addScalar(.1), geo = new THREE.BoxGeometry(sz.x, sz.y, sz.z); geo.userData.own = 1;
    const mat = new THREE.MeshBasicMaterial({ color: 0xe2553f, transparent: true, opacity: .45, depthWrite: false, depthTest: false }); mat.userData.own = 1;
    const box = new THREE.Mesh(geo, mat); box.position.copy(bx.getCenter(new THREE.Vector3())); box.renderOrder = 6;
    const eg = new THREE.EdgesGeometry(geo); eg.userData.own = 1; const lm = new THREE.LineBasicMaterial({ color: 0xe2553f, depthTest: false }); lm.userData.own = 1;
    box.add(new THREE.LineSegments(eg, lm)); B3.root.add(box); NB.m3.push(box);
  }
  B3.dirty = true;
}
// 3D-scenen byggs om med b3Build, som sätter den gröna ramen med b3SelBox: lägg de röda efter
if (typeof b3SelBox === 'function') { const _s = b3SelBox; b3SelBox = function () { const r = _s.apply(this, arguments); nbDraw3d(); return r; }; }
