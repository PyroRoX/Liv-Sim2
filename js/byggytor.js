/* Liv_Sim 2 – Bygglägets ytor: golv och väggfärg (fliken Ytor, hör till bygglage.js).
   Golv: tryck i ett rum = hela rummet får golvet, dra = golv på rutorna i rektangeln (bara där det redan finns golv).
   Väggfärg: tryck i ett rum = väggarna runt rummet målas på rummets sida, tryck nära en vägg = bara den väggbiten
   på den sida man tryckte. Väggens två sidor har egen färg (w[1] och w[2], se wallSide i world.js).
   Allt räknas in i bygget (planStart) och betalas med Spara & bygg, så Avbryt och ångra fungerar som vanligt.
   Fungerar i 2D och i 3D (byggverktyg3d.js). Går också i en hyresrätt, där väggarna annars är låsta. */
'use strict';

BL_TOOLS.ytor = [['golv', 'Golv', '🟫'], ['farg', 'Väggfärg', '🖌️'], ['pipett', 'Hämta', '💧'], ['fasad', 'Fasad', '🏠'], ['tak', 'Tak', '🛖']];
Object.assign(BL_HINT, {
  golv: 'Välj golv ovanför. Tryck i ett rum för hela rummet, eller dra över rutorna som ska få golvet.',
  tak: 'Välj taktyp och takfärg ovanför. Bytet kostar 300 kr. Taket syns i stan och med 🏘️ Tak på.',
  fasad: 'Välj husets fasadfärg ovanför. Bytet kostar 200 kr och syns utifrån och i 3D.',
  pipett: 'Tryck på ett golv eller nära en vägg för att hämta golvet eller färgen och använda det i fler rum.',
  farg: 'Välj färg ovanför. Tryck i ett rum för att måla väggarna på rummets sida, eller nära en vägg för bara den sidan.'
});
if (typeof B3B_TOOLS !== 'undefined') B3B_TOOLS.push('golv', 'farg', 'pipett', 'fasad', 'tak');
const BY = { floor: 0, paint: 0 };
const BY_FASAD = ['Sandbeige', 'Terrakotta', 'Duvblå', 'Ljusgrön', 'Kritvit', 'Syren', 'Ockra', 'Falu rödfärg', 'Skiffergrå', 'Mossgrön', 'Nattblå', 'Antracit'];   // namn på EXTERIOR i data.js
const byTool = () => BL.tab === 'ytor' && ['golv', 'farg', 'pipett', 'fasad', 'tak'].includes(BL.tool);

// ---- provbitar i väljaren (samma mönster som katalogen) -----------------------------------------------------------
const byFloorCss = F => F.p === 'check' ? `repeating-conic-gradient(${F.c[0]} 0 25%, ${F.c[1]} 0 50%) 0 0/14px 14px` : F.p === 'plank' ? `repeating-linear-gradient(90deg, ${F.c[0]} 0 9px, ${F.c[1]} 9px 11px)` : `linear-gradient(135deg, ${F.c[0]}, ${F.c[1]})`;
const byPaintCss = P => P.s === 2 ? `radial-gradient(circle, #e07a3a 0 3px, transparent 4px) 0 0/12px 12px, ${P.c}` : P.s === 3 ? `repeating-linear-gradient(0deg, ${P.c} 0 3px, ${shade(P.c, -.08)} 3px 4px)` : P.s === 4 ? `repeating-linear-gradient(90deg, ${P.c} 0 8px, ${shade(P.c, -.25)} 8px 10px)` : P.s ? `repeating-linear-gradient(90deg, ${P.c} 0 8px, #fff 8px 11px)` : P.c;
{ const st = document.createElement('style'); st.textContent = `#bygg .bl-pop .by-sw{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:74px;font-size:11px}
#bygg .bl-pop .by-sw i{display:block;width:34px;height:22px;border-radius:6px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15)}
#bygg .bl-pop .by-sw small{opacity:.7}`; document.head.appendChild(st); }

// ---- ändringarna ----------------------------------------------------------------------------------------------------
// alla väggbitar runt rummets rutor: [k, x, y, minus] där minus säger att rummet ligger på väggens minussida (norr/väster)
function byRoomWalls(tiles) {
  const out = [], seen = new Set(), add = (k, x, y, m) => { const key = k + x + ',' + y + m; if (seen.has(key) || !wallAt(k, x, y)) return; seen.add(key); out.push([k, x, y, m]); };
  for (const [x, y] of tiles) { add('h', x, y, 0); add('h', x, y + 1, 1); add('v', x, y, 0); add('v', x + 1, y, 1); }
  return out;
}
// målar en sida per bit; den andra sidan behåller sin färg (w[2] sätts första gången sidorna skiljer sig)
function byPaint(segs) {
  const ch = segs.filter(([k, x, y, m]) => { const w = wallAt(k, x, y); return w && wallSide(w, m) !== BY.paint; });
  if (!ch.length) return 0;
  planStart();
  for (const [k, x, y, m] of ch) { const w = wallAt(k, x, y), a = wallSide(w), b = wallSide(w, 1); setWall(k, x, y, m ? [w[0], a, BY.paint] : [w[0], BY.paint, b]); }
  worldDirty = true; sfx('click'); return ch.length;
}
function byFloor(tiles) {
  const ch = tiles.filter(([x, y]) => inLot(x, y) && G.lot.floor[y][x] >= 0 && G.lot.floor[y][x] !== BY.floor);
  if (!ch.length) return 0;
  planStart(); for (const [x, y] of ch) G.lot.floor[y][x] = BY.floor;
  worldDirty = true; sfx('click'); return ch.length;
}
// pipetten: väggens färg (den sida man tryckte på) eller golvet under fingret
function byPick(w) {
  const sg = bdSeg(w);
  if (sg) { const [k, x, y] = sg, wl = wallAt(k, x, y); BY.paint = wallSide(wl, k === 'h' ? w[1] < y : w[0] < x); BL.tool = 'farg'; toast(`Färgen ${PAINTS[BY.paint % PAINTS.length].n} är vald.`, '🖌️'); sfx('click'); return; }
  const x = Math.floor(w[0]), y = Math.floor(w[1]), f = inLot(x, y) ? G.lot.floor[y][x] : -1;
  if (f >= 0) { BY.floor = f; BL.tool = 'golv'; toast(`Golvet ${FLOORS[f].n} är valt.`, '🟫'); sfx('click'); return; }
  toast('Tryck på ett golv eller nära en vägg.', '💧');
}
function byTap(w) {
  if (BL.tool === 'pipett') { byPick(w); return; }
  if (BL.tool === 'fasad' || BL.tool === 'tak') { toast(BL.tool === 'tak' ? 'Välj tak i raden ovanför.' : 'Välj fasadfärg i raden ovanför.', BL.tool === 'tak' ? '🛖' : '🏠'); return; }
  if (worldDirty) rebuildWorld();
  if (BL.tool === 'farg') {
    const sg = bdSeg(w); if (sg) { const [k, x, y] = sg; byPaint([[k, x, y, k === 'h' ? (w[1] < y ? 1 : 0) : (w[0] < x ? 1 : 0)]]); return; }
    const r = roomAt(...w); if (r > 0 && ROOMINFO[r]) { byPaint(byRoomWalls(ROOMINFO[r].tiles)); return; }
    toast('Tryck i ett rum eller nära en vägg.', '🖌️'); return;
  }
  const r = roomAt(...w); if (r > 0 && ROOMINFO[r]) { byFloor(ROOMINFO[r].tiles); return; }
  const x = Math.floor(w[0]), y = Math.floor(w[1]); if (!byFloor([[x, y]])) toast('Golv läggs där det redan finns golv. Rita ett rum först.', '🟫');
}
function byRect(a, b) {
  const x0 = Math.floor(Math.min(a[0], b[0])), x1 = Math.floor(Math.max(a[0], b[0])), y0 = Math.floor(Math.min(a[1], b[1])), y1 = Math.floor(Math.max(a[1], b[1]));
  const tiles = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push([x, y]);
  return { tiles, rect: [x0, y0, x1, y1] };
}
function byCommit(a, b) {
  if (BL.tool === 'pipett') { byPick(b); return; }
  if (BL.tool === 'fasad' || BL.tool === 'tak') return;
  const { tiles } = byRect(a, b);
  if (BL.tool === 'golv') { if (!byFloor(tiles)) toast('Golv läggs där det redan finns golv.', '🟫'); return; }
  if (worldDirty) rebuildWorld();
  const rooms = new Set(tiles.map(([x, y]) => inLot(x, y) ? ROOM[y][x] : 0).filter(r => r > 0 && ROOMINFO[r]));
  if (!byPaint(byRoomWalls([...rooms].flatMap(r => ROOMINFO[r].tiles)))) toast('Dra över de rum vars väggar ska målas.', '🖌️');
}

// hela våningen: golv på alla rutor med golv, eller färg på alla väggsidor som vetter mot ett rum (inte fasaden)
function byAll(fl) {
  if (worldDirty) rebuildWorld();
  let n;
  if (fl) { const t = []; for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) t.push([x, y]); n = byFloor(t); }
  else { const t = []; for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x + .5, y + .5) > 0) t.push([x, y]); n = byPaint(byRoomWalls(t)); }
  toast(n ? `${n} ${fl ? 'rutor fick golvet' : 'väggsidor målades'} på våning ${viewLv() + 1}.` : 'Allt har redan den här ytan.', fl ? '🟫' : '🖌️');
}

// ---- krokar i bygglage.js ---------------------------------------------------------------------------------------------
const byLv = fn => G && G.lot ? withLv(viewLv(), fn) : fn();
{ const _t = blTap; blTap = function (w) { return byTool() ? byLv(() => byTap(w)) : _t.apply(this, arguments); }; }
{ const _c = blCommit; blCommit = function (a, b) { return byTool() ? byLv(() => byCommit(a, b)) : _c.apply(this, arguments); }; }
{ const _p = blPreview; blPreview = function (a, b) { if (BL.tab === 'ytor' && (BL.tool === 'pipett' || BL.tool === 'fasad' || BL.tool === 'tak')) return null; if (!byTool()) return _p.apply(this, arguments); const { rect } = byRect(a, b); return { rect, lab: [`${rect[2] - rect[0] + 1} × ${rect[3] - rect[1] + 1} rutor`, [(rect[0] + rect[2] + 1) / 2, rect[1]]] }; }; }
// väljaren med golv eller färger när inget är markerat
{ const _p = blPop; blPop = function () {
  const r = _p.apply(this, arguments);
  if (!BL.sel && BL.tab === 'ytor' && BL.tool === 'tak') {
    if (blLocked()) { blPopHtml('<b>🔒 Taket går inte att ändra i en hyresrätt.</b>'); return r; }
    const R0 = G.lot.roof || ROOF_DEF, ic = { gable: '⌂', steep: '▲', flat: '▭' };
    blPopHtml(ROOF_TYPES.map(([k, n]) => `<button class="by-sw ${R0[0] === k ? 'on' : ''}" data-byt="${k}"><i style="background:${R0[1]};color:#fff;font-style:normal;line-height:22px;text-align:center">${ic[k]}</i>${n}<small>300 kr</small></button>`).join('')
      + ROOF_COLS.map(([c, n]) => `<button class="by-sw ${R0[1] === c ? 'on' : ''}" data-byc="${c}"><i style="background:${c}"></i>${n}<small>takfärg</small></button>`).join(''), true);
    const set = v => { if (v.join() === R0.join()) return; planStart(); G.lot.roof = v; sfx('click'); blAfter(); };
    $$('#bygg [data-byt]').forEach(b => b.onclick = () => set([b.dataset.byt, R0[1]]));
    $$('#bygg [data-byc]').forEach(b => b.onclick = () => set([R0[0], b.dataset.byc]));
    return r;
  }
  if (!BL.sel && BL.tab === 'ytor' && BL.tool === 'fasad') {
    if (blLocked()) { blPopHtml('<b>🔒 Fasaden går inte att ändra i en hyresrätt.</b>'); return r; }
    blPopHtml(EXTERIOR.map((c, i) => `<button class="by-sw ${G.lot.ext % EXTERIOR.length === i ? 'on' : ''}" data-byx="${i}"><i style="background:${c}"></i>${BY_FASAD[i] || 'Fasad ' + (i + 1)}<small>200 kr</small></button>`).join(''), true);
    $$('#bygg [data-byx]').forEach(b => b.onclick = () => { const i = +b.dataset.byx; if (G.lot.ext % EXTERIOR.length === i) return; planStart(); G.lot.ext = i; worldDirty = true; sfx('click'); blAfter(); });
    return r;
  }
  if (!BL.sel && byTool() && BL.tool !== 'pipett' && BL.view !== 'fp') {
    const fl = BL.tool === 'golv';
    blPopHtml((fl ? FLOORS : PAINTS).map((X, i) => `<button class="by-sw ${(fl ? BY.floor : BY.paint) === i ? 'on' : ''}" data-by="${i}"><i style="background:${fl ? byFloorCss(X) : byPaintCss(X)}"></i>${esc(X.n)}<small>${fl ? X.pr + ' kr/ruta' : '5 kr/vägg'}</small></button>`).join(''), true);
    $$('#bygg [data-by]').forEach(b => b.onclick = () => { if (fl) BY.floor = +b.dataset.by; else BY.paint = +b.dataset.by; blPop(); });
    const on = $('#bygg .bl-pop .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  return r;
}; }
// ▦ Hela våningen i verktygsraden när Golv eller Väggfärg är valt
{ const _u = blUi; blUi = function () {
  const r = _u.apply(this, arguments);
  const row = $('#bygg .bl-tools');
  if (row && BL.tab === 'ytor' && (BL.tool === 'golv' || BL.tool === 'farg')) {
    const fl = BL.tool === 'golv';
    row.insertAdjacentHTML('beforeend', `<button data-byall title="${fl ? 'Golvet på alla rutor med golv' : 'Färgen på alla väggar inne'}">▦<small>Hela våningen</small></button>`);
    $('#bygg [data-byall]').onclick = () => { byLv(() => byAll(fl)); blAfter(); };
  }
  return r;
}; }

// skorstenens plats och höjd (rutor) på familjens sadeltak: samma som grannhusen i stan
const byRoofChim = def => [def.lotX + def.w * .72, def.lotY + def.d * .2, 62 / TZ];
// ---- taket i 3D: syns när Tak eller Fasad är valt, med hela väggar, så att huset ser ut som i stan ---------------------------------
const byRoofShow = () => BL.on && BL.view === '3d' && !B3.walk && BL.tab === 'ytor' && (BL.tool === 'tak' || BL.tool === 'fasad');
function byRoof3() {
  if (!B3.root || !byRoofShow()) return;
  const def = withLv(0, () => bldFromLot()); if (!def.w) return;
  const [rt, rc] = G.lot.roof || ROOF_DEF, ext = EXTERIOR[G.lot.ext % EXTERIOR.length], o = .25;
  const grp = new THREE.Group(), add = m => { const mt = m.material.clone(); mt.userData.own = 1; m.material = mt; grp.add(m); }; B3.root.add(grp);
  const x0 = def.lotX - o, x1 = def.lotX + def.w + o, z0 = def.lotY - o, z1 = def.lotY + def.d + o, y0 = (viewLv() + 1) * B3_WH;
  const mesh = (pos, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.userData.own = 1; const m = new THREE.Mesh(g, f3Mat(col)); m.material.side = THREE.DoubleSide; add(m); };
  if (rt === 'flat') {
    const g = new THREE.BoxGeometry(x1 - x0, .12, z1 - z0); g.userData.own = 1; const m = new THREE.Mesh(g, f3Mat(rc)); m.position.set((x0 + x1) / 2, y0 + .06, (z0 + z1) / 2); add(m); return byRoofFade(grp, rt + rc);
  }
  // nock längs x som husen i stan, höjden som i bldClosed (z-enheter / TZ)
  const h = (rt === 'steep' ? Math.min(70, def.d * 11) : Math.min(48, def.d * 7.5)) / TZ, zm = (z0 + z1) / 2, yt = y0 + h;
  // baksidan (mot norr) mörkare och framsidan ljusare, så att nocken syns
  mesh([x0, y0, z0, x1, y0, z0, x1, yt, zm, x0, y0, z0, x1, yt, zm, x0, yt, zm], shade(rc, -.16));
  mesh([x0, y0, z1, x0, yt, zm, x1, yt, zm, x0, y0, z1, x1, yt, zm, x1, y0, z1], shade(rc, .06));
  // skorsten som i stan (byRoofChim): tegel med mörk hatt
  const [cx, cz, ch] = byRoofChim(def), box = (w, hh, d, x, y, z, col) => { const g = new THREE.BoxGeometry(w, hh, d); g.userData.own = 1; const m = new THREE.Mesh(g, f3Mat(col)); m.position.set(x, y, z); add(m); };
  box(.6, ch, .6, cx + .3, y0 + ch / 2, cz + .3, '#9a5a45'); box(.7, .08, .7, cx + .3, y0 + ch + .04, cz + .3, '#3b3b48');
  mesh([x0 + o, y0, z0 + o, x0 + o, y0, z1 - o, x0 + o, yt - .02, zm, x1 - o, y0, z0 + o, x1 - o, yt - .02, zm, x1 - o, y0, z1 - o], ext);
  byRoofFade(grp, rt + rc);
}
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
  const hex = EXTERIOR[G.lot.ext % EXTERIOR.length], old = B3.extKey; B3.extKey = hex; if (old == null || old === hex || !B3.root) return;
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
  const old = B3.roofKey; B3.roofKey = key; if (old == null || old === key) return;
  const mats = []; grp.traverse(m => { if (m.material) { m.material.transparent = true; m.material.depthWrite = false; mats.push(m.material); } });
  let t0 = 0, n = 0; const step = () => { if (n++ === 1) t0 = performance.now();   // tiden räknas från första bildrutan efter ombyggnaden
    if (!grp.parent) return; const k = (t0 ? Math.min(1, (performance.now() - t0) / 400) : 0), e = 1 - (1 - k) ** 3;
    grp.position.y = (1 - e) * .6; for (const m of mats) { m.opacity = e; if (k >= 1) { m.transparent = false; m.depthWrite = true; m.needsUpdate = true; } }
    B3.dirty = true; if (k < 1) requestAnimationFrame(step);
  };
  for (const m of mats) m.opacity = 0; step();
}
{ const _b = b3Build; b3Build = function () { const snap = byWallSnap(), fsnap = byFloorSnap(), gsnap = byGrowSnap(), osnap = byObjSnap(); const r = _b.apply(this, arguments); try { byDrop(osnap); byWallFade(snap); byFloorFade(fsnap); byGrow(gsnap); } catch (e) { console.warn('färg 3D', e); } B3.roofOn = byRoofShow(); try { byRoof3(); byExtFade(); } catch (e) { console.warn('tak 3D', e); } return r; }; }
// byte av verktyg: bygg om 3D-scenen när taket ska synas eller försvinna
{ const _u = blUi; blUi = function () {
  const r = _u.apply(this, arguments);
  if (B3.root && BL.view === '3d' && !!B3.roofOn !== byRoofShow() && typeof F3 !== 'undefined' && F3.ready) { b3Build(); B3.dirty = true; }
  return r;
}; }
