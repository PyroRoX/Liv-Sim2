/* Liv_Sim 2 – Byggläget i 3D: korta övergångar när huset ändras (hör till bygg3d.js och byggytor.js).
   Varje ombyggnad av 3D-scenen (b3Build) tar först en ögonblicksbild och jämför sedan med den nya scenen:
   nya väggar växer upp, rivna väggar sjunker ner, nya möbler landar med en studs, väggfärg och fasadfärg glider över,
   det gamla golvet tonas bort och ett nytt tak sänks ner (byRoofFade anropas från byRoof3 i byggytor.js).
   Övergångarna börjar räkna tid från första bildrutan efter ombyggnaden, så att de syns även på långsamma telefoner. */
'use strict';
// av i Inställningar (Byggeffekter) eller när telefonen ber om mindre rörelse: ögonblicksbilderna blir null, så inget animeras
const byFxOn = () => GFX.anim !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches;
// ny väggfärg (Väggfärg, Hela våningen): de målade väggsidorna glider över från den gamla färgen på 0,4 s.
// Materialen delas mellan väggar med samma färg, så de som ändrats får en egen kopia under övergången.
const byWallKey = w => `${w.lv}|${w.k}|${w.x}|${w.y}`;
function byWallSnap() {
  if (!B3.root || !B3.walls || BL.tab !== 'ytor' || B3.extKey !== EXTERIOR[G.lot.ext % EXTERIOR.length]) return null;
  const m = new Map(); for (const w of B3.walls) m.set(byWallKey(w), w.g.children.map(n => Array.isArray(n.material) ? n.material.slice() : null)); return m;
}
function byWallFade(snap) {
  if (!snap) return; const list = [];
  for (const w of B3.walls) {
    const old = snap.get(byWallKey(w)), ch = w.g.children; if (!old || old.length !== ch.length) continue;
    ch.forEach((n, i) => { const o = old[i]; if (!o || !Array.isArray(n.material) || o.length !== n.material.length) return;
      n.material.forEach((m, j) => { if (m === o[j] || !m.color || !o[j].color) return; const c = m.clone(); c.userData.own = 1; c.color.copy(o[j].color); n.material[j] = c; list.push([n, j, m, c, o[j].color.clone()]); }); });
  }
  if (!list.length) return; let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();   // tiden räknas från första bildrutan efter ombyggnaden
    const k = (t0 ? Math.min(1, (performance.now() - t0) / 400) : 0), e = 1 - (1 - k) ** 3;
    for (const [n, j, m, c, c0] of list) { if (k < 1) c.color.copy(c0).lerp(m.color, e); else if (n.material[j] === c) { n.material[j] = m; c.dispose(); } }
    B3.dirty = true; if (k < 1) requestAnimationFrame(step);
  };
  step();
}
// nya väggar (Bygg, Rum, dörr eller fönster på ny plats): växer upp ur golvet på 0,3 s via w.grow, som b3Cut läser.
// Bara när några få väggar tillkommit på samma våning, inte när hela scenen byggs första gången eller våningen byts.
const byGrowSnap = () => B3.root && B3.walls && B3.growAt === B3.root && B3.growLv === LV ? { lv: LV, keys: new Map(B3.walls.filter(w => w.cur).map(w => [byWallKey(w), w.g])) } : null;
function byGrow(sn) {
  B3.growAt = B3.root; B3.growLv = LV;   // samma scen och våning som förra ombyggnaden
  if (!sn || sn.lv !== LV) return; byShrink(sn); const nw = B3.walls.filter(w => w.cur && !sn.keys.has(byWallKey(w))); if (!nw.length || nw.length > 60) return;
  let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();
    const k = (t0 ? Math.min(1, (performance.now() - t0) / 300) : 0), e = 1 - (1 - k) ** 3;
    for (const w of nw) w.grow = k < 1 ? .02 + .98 * e : 1; B3.dirty = true; if (k < 1) requestAnimationFrame(step);
  };
  step();
}
// nya möbler landar med en liten studs (0,35 s): faller från en halv meter och studsar en gång.
// Modellernas matris sätts för hand (b3Shift), så höjden läggs på matrix.elements[13].
const byObjSnap = () => B3.root && B3.objs && B3.growAt === B3.root && B3.growLv === LV ? new Set(B3.objs.map(g => g.userData.oid)) : null;
function byDrop(sn) {
  if (!sn) return; const nw = B3.objs.filter(g => !sn.has(g.userData.oid)); if (!nw.length || nw.length > 8) return;
  const y0 = nw.map(g => g.matrix.elements[13]), bounce = t => t < .7 ? 1 - (t / .7) ** 2 : .12 * Math.sin((t - .7) / .3 * Math.PI);
  let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();
    const k = (t0 ? Math.min(1, (performance.now() - t0) / 350) : 0);
    nw.forEach((g, i) => { g.matrix.elements[13] = y0[i] + (k < 1 ? .5 * bounce(k) : 0); g.matrixWorldNeedsUpdate = true; });
    B3.dirty = true; if (k < 1) requestAnimationFrame(step);
  };
  step();
}
// rivna väggar sjunker ner i golvet på 0,3 s. Väggbitarnas former och material är delade (f3Box, f3Mat) och
// städas inte bort av b3Clear, så den gamla gruppen kan läggas tillbaka en stund och sedan tas bort.
function byShrink(sn) {
  const now = new Set(B3.walls.map(byWallKey)), gone = [...sn.keys].filter(([k]) => !now.has(k)).map(([, g]) => g), lvG = B3.root.children[LV];
  if (!gone.length || gone.length > 60 || !lvG) return; const s0 = gone.map(g => g.scale.y); for (const g of gone) lvG.add(g);
  let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();
    const k = (t0 ? Math.min(1, (performance.now() - t0) / 300) : 0), e = k * k;
    gone.forEach((g, i) => { g.scale.y = Math.max(.001, s0[i] * (1 - e)); if (k >= 1 && g.parent) g.parent.remove(g); });
    B3.dirty = true; if (k < 1) requestAnimationFrame(step);
  };
  step();
}
// nytt golv: det gamla golvet ligger kvar som ett tunt lager ovanpå och tonas bort på 0,4 s
// (våningens golv är första barnet i våningens grupp, se b3Level i bygg3d.js)
const byFloorMesh = () => { const g = B3.root && B3.root.children[LV], m = g && g.children[0]; return m && m.material && m.material.map ? m : null; };
function byFloorSnap() {
  const m = BL.tab === 'ytor' && byFloorMesh(); return m ? { key: B3.floorKey, cv: m.material.map.image } : null;
}
function byFloorFade(sn) {
  const fl = byFloorMesh(), key = LV + JSON.stringify(G.lot.floor), old = B3.floorKey; B3.floorKey = key; if (!sn || !fl || old == null || old === key) return;
  const mt = new THREE.MeshLambertMaterial({ map: f3Tex(sn.cv), transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }); mt.userData.own = 1;
  const g = fl.geometry.clone(); g.userData.own = 1; const ov = new THREE.Mesh(g, mt); ov.position.copy(fl.position); ov.position.y += .004; fl.parent.add(ov);
  let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();   // tiden räknas från första bildrutan efter ombyggnaden
    if (!ov.parent) return; const k = (t0 ? Math.min(1, (performance.now() - t0) / 400) : 0);
    mt.opacity = 1 - k * k; B3.dirty = true; if (k < 1) return requestAnimationFrame(step);
    ov.parent.remove(ov); f3Dispose(ov);
  };
  step();
}
// ny fasadfärg: väggarnas utsida (och gavlarna) glider över från den gamla färgen på 0,4 s
function byExtFade() {
  const hex = EXTERIOR[G.lot.ext % EXTERIOR.length], old = B3.extKey; B3.extKey = hex; if (!byFxOn() || old == null || old === hex || !B3.root) return;
  // väggarna har fasadfärgen och en ton mörkare kant (shade -.05 i b3Build), gavlarna samma färg
  const lin = h => new THREE.Color().setStyle(f3Col(h).c).convertSRGBToLinear(), pairs = [[lin(old), lin(hex)], [lin(shade(old, -.05)), lin(shade(hex, -.05))]], mats = new Map();
  B3.root.traverse(n => { for (const m of [].concat(n.material || [])) if (m.color && !mats.has(m)) { const pr = pairs.find(q => m.color.equals(q[1])); if (pr) mats.set(m, pr); } }); if (!mats.size) return;
  let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();   // tiden räknas från första bildrutan efter ombyggnaden
    const k = (t0 ? Math.min(1, (performance.now() - t0) / 400) : 0), e = 1 - (1 - k) ** 3;
    for (const [m, [c0, c1]] of mats) k < 1 ? m.color.copy(c0).lerp(c1, e) : m.color.copy(c1); B3.dirty = true; if (k < 1) requestAnimationFrame(step);
  };
  step();
}
// nytt tak (annan typ eller färg): sänks ner och tonas in på 0,4 s i stället för att bara bytas
function byRoofFade(grp, key) {
  const old = B3.roofKey; B3.roofKey = key; if (!byFxOn() || old == null || old === key) return;
  const mats = []; grp.traverse(m => { if (m.material) { m.material.transparent = true; m.material.depthWrite = false; mats.push(m.material); } });
  let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();   // tiden räknas från första bildrutan efter ombyggnaden
    if (!grp.parent) return; const k = (t0 ? Math.min(1, (performance.now() - t0) / 400) : 0), e = 1 - (1 - k) ** 3;
    grp.position.y = (1 - e) * .6; for (const m of mats) { m.opacity = e; if (k >= 1) { m.transparent = false; m.depthWrite = true; m.needsUpdate = true; } }
    B3.dirty = true; if (k < 1) requestAnimationFrame(step);
  };
  for (const m of mats) m.opacity = 0; step();
}
// lindar runt b3Build (efter byggytor.js, så att taket och gavlarna redan finns när fasaden tonas)
{ const _b = b3Build; b3Build = function () {
  const on = byFxOn(), snap = on && byWallSnap(), fsnap = on && byFloorSnap(), gsnap = on && byGrowSnap(), osnap = on && byObjSnap(); const r = _b.apply(this, arguments);
  try { byDrop(osnap); byWallFade(snap); byFloorFade(fsnap); byGrow(gsnap); byExtFade(); } catch (e) { console.warn('effekter 3D', e); }
  return r;
}; }
