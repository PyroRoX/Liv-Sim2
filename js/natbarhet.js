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
  NB.set = new Set(now);
  if (!fresh.length) return;
  const names = [...new Set(fresh.map(id => { const o = objById(id); return o ? OBJ[o.t].n : null; }).filter(Boolean))];
  const txt = names.length > 2 ? `${names.slice(0, 2).join(', ')} och ${names.length - 2} till` : names.join(' och ');
  toast(`${txt} går inte att nå – ingen kommer fram${names.length > 1 ? ' till dem' : ''}.`, '🚧');
}
// byggläget öppnas: läget nu är utgångsläget, sedan varnas bara för nya
{ const _o = blOpen; blOpen = function () { const r = _o.apply(this, arguments); NB.key = null; NB.set = new Set(); if (BL.on) nbCheck(false); return r; }; }
{ const _a = blAfter; blAfter = function () { const r = _a.apply(this, arguments); if (BL.on) nbCheck(true); return r; }; }
