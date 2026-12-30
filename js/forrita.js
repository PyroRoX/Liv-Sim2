/* Liv_Sim 2 – förritningen: det som ligger strax utanför skärmen (mark och möbelbilder) ritas färdigt i förväg, en liten stund per
   bildruta, så att det inte rycker när man panorerar i staden. Bara i spelslingans 2D-vy. Ändrar inget som syns. */
'use strict';

// MS: tid per bildruta när kameran rör sig / står still, MARG: hur långt utanför skärmen (skärmens punkter), VAR: ms mellan omräkningarna av kön
const FOR = { MS: [4, 8], MARG: [260, 520], VAR: 180, ANT: [6, 14], ko: [], i: 0, kon: -1e9, src: null, z: 0, x: 0, y: 0, vx: 0, vy: 0, still: 0, c: null };

function forKo(nu) { // bygg kön: närmast skärmen först, och det som kameran är på väg mot före det som lämnas
  const z = R.cam.z, M = FOR.MARG[FOR.still > 400 ? 1 : 0] / z, L = cityC.prims, V = cityC.vgrid, ko = [];
  FOR.kon = nu; FOR.ko = ko; FOR.i = 0; FOR.src = L; if (!L || !V || V.src !== L) return;
  const hw = R.cw / 2 / z, hh2 = R.ch / 2 / z, cx = R.cam.x + FOR.vx * 250, cy = R.cam.y + FOR.vy * 250, key = z.toFixed(4) + (mfLod2() ? '' : 'L') + R.dpr, CS = 512;
  const x0 = R.cam.x - hw - M, x1 = R.cam.x + hw + M, y0 = R.cam.y - hh2 - M, y1 = R.cam.y + hh2 + M, sett = new Set();
  for (let gy = Math.floor(y0 / CS); gy <= Math.floor(y1 / CS); gy++) for (let gx = Math.floor(x0 / CS); gx <= Math.floor(x1 / CS); gx++) for (const i of V.cells.get(gx + ',' + gy) || []) {
    const p = L[i]; if (!p.mf || p.forr === key || sett.has(p)) continue; const b = p.sb; if (b[2] < x0 || b[0] > x1 || b[3] < y0 || b[1] > y1) continue;
    sett.add(p); ko.push([Math.max(b[0] - cx - hw, cx - hw - b[2], b[1] - cy - hh2, cy - hh2 - b[3]), p, key]);
  }
  ko.sort((a, b) => a[0] - b[0]);
}
function forMark(t1) { // markbitarna runt skärmen, en i taget; true = alla klara
  const S = GCH.S, z = R.cam.z; if (!GCH.s || GCH.key !== cityC.gver) return true;
  const hw = R.cw / 2 / z, hh2 = R.ch / 2 / z, M = FOR.MARG[0] / z, i0 = Math.floor((R.cam.x - hw - M) / S), i1 = Math.floor((R.cam.x + hw + M) / S), j0 = Math.floor((R.cam.y - hh2 - M) / S), j1 = Math.floor((R.cam.y + hh2 + M) / S);
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > GCH.max) return true;   // får inte plats i minnet: då ritas de när de syns, som förut
  const cx = R.cam.x + FOR.vx * 400, cy = R.cam.y + FOR.vy * 400; let b = null;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!GCH.map.has(i + ',' + j)) { const d = Math.max(Math.abs((i + .5) * S - cx) - hw, Math.abs((j + .5) * S - cy) - hh2); if (!b || d < b[0]) b = [d, i, j]; }
  if (!b) return true; GCH.t = 0; groundChunk(b[1], b[2]); return performance.now() > t1 ? false : null;
}
function forrita(nu) {
  if (!G || GFX.fp || UI.mode !== 'live' || !cityC.prims || cityC.old || !R.drawn) return;
  const dt = Math.max(1, nu - (FOR.nu || nu)), z = R.cam.z; FOR.nu = nu; const dx = R.cam.x - FOR.x, dy = R.cam.y - FOR.y; FOR.x = R.cam.x; FOR.y = R.cam.y;
  if (dt < 500) { FOR.vx = FOR.vx * .7 + dx / dt * .3; FOR.vy = FOR.vy * .7 + dy / dt * .3; } else FOR.vx = FOR.vy = 0;
  FOR.still = Math.abs(dx) + Math.abs(dy) > .5 || z !== FOR.z ? 0 : FOR.still + dt;
  if (MF_TID.zoom) { FOR.z = z; FOR.kon = -1e9; return; }   // under zoomningen byts storleken hela tiden
  const t1 = performance.now() + FOR.MS[FOR.still > 400 ? 1 : 0]; if (nu - FOR.kon > FOR.VAR && (FOR.i >= FOR.ko.length || !FOR.still) || FOR.src !== cityC.prims || z !== FOR.z) forKo(nu); FOR.z = z;
  if (!FOR.c) { const cv = document.createElement('canvas'); cv.width = cv.height = 1; FOR.c = cv.getContext('2d'); if (!FOR.c) return; }
  const c = FOR.c, s = R.dpr * z; if (FOR.nr = !FOR.nr) { const g0 = GCH.map.size; forMark(t1); if (GCH.map.size !== g0) return; }   // marken varannan bildruta, så att möblerna också hinner
  let n = FOR.ANT[FOR.still > 400 ? 1 : 0]; while (n-- > 0 && FOR.i < FOR.ko.length && performance.now() < t1 && MF_PX.n < MF_PX.max * .6) {
    const [, p, key] = FOR.ko[FOR.i++]; if (p.forr === key) continue; p.forr = key; c.setTransform(s, 0, 0, s, 0, 0); try { p.draw(c); } catch (e) { tyst(e); }
  }
}
{ const _r = render; render = function () { _r.apply(this, arguments); if (R.ritar) try { forrita(performance.now()); } catch (e) { tyst(e); } }; }
