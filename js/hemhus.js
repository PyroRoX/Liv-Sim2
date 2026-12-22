/* Liv_Sim 2 – familjens eget hus i samma byggsystem som grannarna och företagen.
   · lotFromBld(B): bygger en layout (samma format som BLD_LAYOUTS) som familjens hus på tomten
   · bldFromLot(): gör om familjens hus (väggar, dörrar, fönster, golv, möbler) till en layout
   Det gör att nya hus att flytta till kan skrivas som layouter, att man kan spara sitt eget hus
   och flytta in i det igen, och att ett hus byggt i spelet kan bli ett grannhus eller företag i koden. */
'use strict';

const colDist = (a, b) => { const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = p(a), B = p(b); return (A[0] - B[0]) ** 2 + (A[1] - B[1]) ** 2 + (A[2] - B[2]) ** 2; };
const nearIdx = (list, col, get) => { let bi = 0, bd = 1e9; list.forEach((x, i) => { const g = get(x); if (!g || x.s) return; const d = colDist(g, col); if (d < bd) { bd = d; bi = i; } }); return bi; };
// samma färg finns -> den (även randiga och mönstrade tapeter), annars den närmaste
const floorIdx = col => { const i = FLOORS.findIndex(F => F.c[0] === col); return i >= 0 ? i : nearIdx(FLOORS, col || '#c99a6b', F => F.c[0]); };
const paintIdx = col => { const i = PAINTS.findIndex(P => P.c === col); return i >= 0 ? i : nearIdx(PAINTS, col || '#f4f1ea', P => P.c); };

// ---- layout -> tomten -------------------------------------------------------------------------------
// def.up = [{ rooms, parts, wins, doors, objs, cuts }] är våningarna ovanför (samma w × d; cuts ärvs om de saknas).
// trappor och hissar ställs ut sist: en trappa får bara stå där våningen ovanför redan finns
function lotFromBld(def) {
  const later = [], r = lotLevel(def, null, later);
  (def.up || []).forEach((sub, i) => {
    const l = i + 1; while (levelsN() <= l && addLevel());
    if (levelsN() <= l) return;
    withLv(l, () => lotLevel({ ...def, rooms: sub.rooms || [], parts: sub.parts || [], doors: sub.doors || [], wins: sub.wins || [], cuts: sub.cuts !== undefined ? sub.cuts : def.cuts, objs: sub.objs || [], yard: [], up: undefined, floors: 1 }, r, later));
  });
  if ((def.up || []).length) rebuildWorld();
  for (const [l, t, x, y, rr, c, ex] of later) if (l < levelsN()) withLv(l, () => { if (canPlace(t, x, y, rr).ok) { addObj(t, x, y, rr, c, { ...(ex || {}) }); rebuildWorld(); r.n++; } });
  return r;
}
function lotLevel(def, at, later) {
  const B = bldMake(JSON.parse(JSON.stringify({ ...def, up: undefined, floors: 1 }))), L = G.lot, w = Math.round(B.w), d = Math.round(B.d);
  const ox = at ? at.ox : clamp(def.lotX != null ? def.lotX : Math.floor((W - w) / 2), 0, Math.max(0, W - w)), oy = at ? at.oy : clamp(def.lotY != null ? def.lotY : Math.max(1, LOT_H - 2 - d), 0, Math.max(0, LOT_H - 1 - d));
  if (w > 0 && d > 0 && B.walls !== false) {
    const roomAt = (u, v) => bldRoom(B, u, v);
    // golv
    for (const r of B.rooms) { const f = floorIdx(r.floor); for (let y = Math.round(r.v0); y < Math.round(r.v1); y++) for (let x = Math.round(r.u0); x < Math.round(r.u1); x++) if (L.floor[oy + y]) L.floor[oy + y][ox + x] = f; }
    // ytterväggar i rummets färg, längs husets form (även hus med urtag)
    const loc = bldMake({ ...JSON.parse(JSON.stringify({ ...def, up: undefined, floors: 1 })), x: 0, y: 0, w, d });
    const edge = (side, c, t) => side === 'n' || side === 's' ? (L.hw[oy + c] ? [L.hw[oy + c], ox + t] : null) : (L.vw[oy + t] ? [L.vw[oy + t], ox + c] : null);
    for (const sg of bldShape(loc).segs) for (let t = Math.round(sg.a0); t < Math.round(sg.a1); t++) {
      const c = Math.round(sg.c), e = edge(sg.side, c, t); if (!e) continue;
      const pt = sg.side === 'n' ? [t + .5, c + .5] : sg.side === 's' ? [t + .5, c - .5] : sg.side === 'w' ? [c + .5, t + .5] : [c - .5, t + .5];
      e[0][e[1]] = [1, paintIdx(roomAt(...pt).paint)];
    }
    // dörrar och fönster i ytterväggarna (samma hål som i 2D/3D)
    for (const wl of bldWalls(loc)) {
      if (!wl.ext) continue;
      for (const [a0, a1, , , kind] of wl.holes) {
        const typ = kind === 'win' ? 3 : 2, tiles = []; for (let t = Math.floor(a0); t < Math.ceil(a1); t++) if (t + .5 > a0 && t + .5 < a1) tiles.push(t);
        if (!tiles.length) tiles.push(Math.floor((a0 + a1) / 2));
        for (const t of tiles.slice(0, typ === 2 ? (kind === 'port' ? 3 : 2) : 1)) {
          if (t < 0 || t >= (wl.ax === 'x' ? w : d)) continue;
          const q = edge(wl.side, Math.round(wl.c), t), e = q && q[0][q[1]];
          if (e) e[0] = typ;
        }
      }
    }
    // mellanväggar med dörrar
    for (const p of B.parts) {
      const c = Math.round(p.c), a0 = Math.round(p.a0), a1 = Math.round(p.a1);
      for (let t = a0; t < a1; t++) {
        const door = (p.doors || []).some(([b0, b1]) => t + .5 > b0 && t + .5 < b1) || (p.doors || []).some(([b0, b1]) => b1 - b0 < 1 && Math.floor((b0 + b1) / 2) === t);
        // plussidan (söder/öster) och minussidan (norr/väster) får färgen från rummet på var sida
        const two = (pp, pm) => { const a = paintIdx(roomAt(...pp).paint), b = paintIdx(roomAt(...pm).paint); return a === b ? [door ? 2 : 1, a] : [door ? 2 : 1, a, b]; };
        if (p.ax === 'x') { if (L.hw[oy + c]) L.hw[oy + c][ox + t] = two([t + .5, c + .5], [t + .5, c - .5]); }
        else if (L.vw[oy + t]) L.vw[oy + t][ox + c] = two([c + .5, t + .5], [c - .5, t + .5]);
      }
    }
    if (B.ext && !at) L.ext = nearIdx(EXTERIOR.map(c => ({ c })), B.ext, x => x.c);
    if (!at) { if (Array.isArray(def.roof) && ROOF_TYPES.some(([k]) => k === def.roof[0])) L.roof = def.roof.slice(0, 2); else delete L.roof; }
  }
  rebuildWorld();
  // möblerna och utomhussakerna (bara där de får plats)
  let n = 0;
  for (const list of [B.objs || [], B.yard || []]) for (const [t, u, v, r = 0, c = 0, ex] of list) {
    if (!OBJ[t]) continue; const x = ox + Math.round(u), y = oy + Math.round(v);
    if (later && (OBJ[t].stair || OBJ[t].lift)) { later.push([LV, t, x, y, r & 3, c, ex]); continue; }
    if (canPlace(t, x, y, r & 3).ok) { addObj(t, x, y, r & 3, c, { ...(ex || {}) }); rebuildWorld(); n++; }
  }
  if (at) { at.n += n; return at; }
  return { ox, oy, n };
}

// ---- tomten -> layout -------------------------------------------------------------------------------
const TPL_KEEP2 = () => typeof TPL_KEEP !== 'undefined' ? TPL_KEEP : [];
function bldObjRow(o, bx, by) { const ex = {}; for (const k of TPL_KEEP2()) if (o[k] != null && o[k] !== '') ex[k] = o[k]; const a = [o.t, o.x - bx, o.y - by, o.r & 3, o.c || 0]; if (Object.keys(ex).length) a.push(ex); return a; }
// en våning inom rektangeln x0..x1, y0..y1: urtag (rutor i out), dörrar, fönster, mellanväggar och rum
function bldLevelDef(x0, y0, x1, y1, out) {
  const L = G.lot, w = x1 - x0, d = y1 - y0, def = { rooms: [], parts: [], doors: [], wins: [] };
  const hwA = (x, y) => L.hw[y] && L.hw[y][x], vwA = (x, y) => L.vw[y] && L.vw[y][x];
  const inH = (x, y) => x >= x0 && y >= y0 && x < x1 && y < y1 && !out.has(x + ',' + y);
  if (out.size) {
    const seen = new Set(); def.cuts = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      if (!out.has(x + ',' + y) || seen.has(x + ',' + y)) continue;
      let ex = x; while (ex + 1 < x1 && out.has((ex + 1) + ',' + y) && !seen.has((ex + 1) + ',' + y)) ex++;
      let ey = y; for (;;) { const ny = ey + 1; if (ny >= y1) break; let ok = true; for (let k = x; k <= ex; k++) if (!out.has(k + ',' + ny) || seen.has(k + ',' + ny)) { ok = false; break; } if (!ok) break; ey = ny; }
      for (let yy = y; yy <= ey; yy++) for (let k = x; k <= ex; k++) seen.add(k + ',' + yy);
      def.cuts.push([x - x0, y - y0, ex + 1 - x0, ey + 1 - y0]);
    }
  }
  // ytterväggarnas dörrar och fönster (längs husets form; c säger vilken vägg när huset har urtag)
  for (const sg of bldShape({ w, d, cuts: def.cuts }).segs) for (let t = Math.round(sg.a0); t < Math.round(sg.a1); t++) {
    const c = Math.round(sg.c), e = sg.side === 'n' || sg.side === 's' ? hwA(x0 + t, y0 + c) : vwA(x0 + c, y0 + t); if (!e) continue;
    const at = { side: sg.side, at: t + .5, ...(def.cuts ? { c } : {}) };
    if (e[0] === 2) def.doors.push({ ...at, hw: .45 }); else if (e[0] === 3) def.wins.push(at);
  }
  // mellanväggar: sammanhängande bitar på samma linje, bara där det är hus på båda sidor
  const runs = (ax, line, n, get) => { let s0 = null, doors = []; for (let t = 0; t <= n; t++) { const e = t < n ? get(t) : 0; if (e && s0 == null) { s0 = t; doors = []; } if (e && e[0] === 2) doors.push([t + .05, t + .95]); if (!e && s0 != null) { def.parts.push({ ax, c: line, a0: s0, a1: t, ...(doors.length ? { doors } : {}) }); s0 = null; } } };
  for (let y = y0 + 1; y < y1; y++) runs('x', y - y0, w, t => inH(x0 + t, y - 1) && inH(x0 + t, y) && L.hw[y][x0 + t]);
  for (let x = x0 + 1; x < x1; x++) runs('y', x - x0, d, t => inH(x - 1, y0 + t) && inH(x, y0 + t) && L.vw[y0 + t][x]);
  // rum: rektanglar med samma golv (och väggfärgen runt om)
  const seen = new Set(), F = (x, y) => L.floor[y] ? L.floor[y][x] : -1;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const f = F(x, y); if (f < 0 || !inH(x, y) || seen.has(x + ',' + y)) continue;
    let ex = x; while (ex + 1 < x1 && F(ex + 1, y) === f && inH(ex + 1, y) && !seen.has((ex + 1) + ',' + y)) ex++;
    let ey = y; for (;;) { const ny = ey + 1; if (ny >= y1) break; let ok = true; for (let k = x; k <= ex; k++) if (F(k, ny) !== f || !inH(k, ny) || seen.has(k + ',' + ny)) { ok = false; break; } if (!ok) break; ey = ny; }
    for (let yy = y; yy <= ey; yy++) for (let k = x; k <= ex; k++) seen.add(k + ',' + yy);
    const wc = (L.hw[y] && L.hw[y][x]) || (L.vw[y] && L.vw[y][x]) || null;
    def.rooms.push({ u0: x - x0, v0: y - y0, u1: ex + 1 - x0, v1: ey + 1 - y0, floor: (FLOORS[f] || FLOORS[0]).c[0], paint: PAINTS[(wc ? wc[1] : 0) % PAINTS.length].c });
  }
  return { def, inH };
}
function bldFromLot() {
  const def = withLv(0, () => bldFromLot0());
  if (!def.w || levelsN() < 2) return def;
  const x0 = def.lotX, y0 = def.lotY, x1 = x0 + def.w, y1 = y0 + def.d;
  def.up = [];
  for (let l = 1; l < levelsN(); l++) {
    const sub = withLv(l, () => {
      const out = new Set(); let n = 0;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (G.lot.floor[y][x] < 0) out.add(x + ',' + y); else n++; }
      if (!n) return null;
      const { def: sd } = bldLevelDef(x0, y0, x1, y1, out);
      if (!sd.cuts) sd.cuts = [];
      if (!sd.doors.length) delete sd.doors;
      sd.objs = G.objs.filter(o => objLv(o) === l && OBJ[o.t] && !OBJ[o.t].lift && !OBJ[o.t].fixed && !o.baby && !o.hidden).map(o => bldObjRow(o, x0, y0));
      return sd;
    });
    if (!sub) break; def.up.push(sub);
  }
  if (!def.up.length) delete def.up;
  return def;
}
function bldFromLot0() {
  const L = G.lot; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let y = 0; y <= LOT_H; y++) for (let x = 0; x <= W; x++) {
    if (L.hw[y] && L.hw[y][x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (L.vw[y] && L.vw[y][x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  }
  const free = G.objs.filter(o => OBJ[o.t] && !OBJ[o.t].fixed && !o.baby && !o.hidden && objLv(o) === 0);
  if (x0 > x1) return { w: 0, d: 0, walls: false, lotX: 0, lotY: 0, yard: free.map(o => bldObjRow(o, 0, 0)) };
  const w = x1 - x0, d = y1 - y0;
  // rutor inom rektangeln som går att nå utifrån utan att gå genom en vägg är inte huset (urtag, t.ex. i ett L-format hus)
  const hwA = (x, y) => L.hw[y] && L.hw[y][x], vwA = (x, y) => L.vw[y] && L.vw[y][x], out = new Set(), q = [];
  const add = (x, y) => { const k = x + ',' + y; if (x < x0 || y < y0 || x >= x1 || y >= y1 || out.has(k)) return; out.add(k); q.push([x, y]); };
  for (let x = x0; x < x1; x++) { if (!hwA(x, y0)) add(x, y0); if (!hwA(x, y1)) add(x, y1 - 1); }
  for (let y = y0; y < y1; y++) { if (!vwA(x0, y)) add(x0, y); if (!vwA(x1, y)) add(x1 - 1, y); }
  while (q.length) { const [x, y] = q.pop(); if (!hwA(x, y)) add(x, y - 1); if (!hwA(x, y + 1)) add(x, y + 1); if (!vwA(x, y)) add(x - 1, y); if (!vwA(x + 1, y)) add(x + 1, y); }
  if (out.size >= w * d) out.clear();      // väggarna sluter inte tätt: räkna hela rektangeln som hus
  const { def: ld, inH } = bldLevelDef(x0, y0, x1, y1, out);
  const def = { w, d, ext: EXTERIOR[L.ext % EXTERIOR.length], ...(L.roof ? { roof: L.roof.slice() } : {}), lotX: x0, lotY: y0, rooms: ld.rooms, parts: ld.parts, doors: ld.doors, wins: ld.wins, objs: [], yard: [] };
  if (ld.cuts) def.cuts = ld.cuts;
  if (!def.rooms.length) delete def.rooms;
  for (const o of free) { const inside = objTiles(o).every(([x, y]) => inH(x, y)); (inside ? def.objs : def.yard).push(bldObjRow(o, x0, y0)); }
  return def;
}
// layouten som kod att klistra in i BLD_LAYOUTS
function bldCode(def, id) {
  const { lotX, lotY, ...rest } = def, j = x => JSON.stringify(x).replace(/"(\w+)":/g, '$1: ');
  return `${id}: () => bldMake({ id: '${id}', x: 0, y: 0, ${Object.entries(rest).map(([k, v]) => `${k}: ${j(v)}`).join(', ')} }),`;
}

// ---- egna hus att flytta till ------------------------------------------------------------------------------
const HUS_KEY = 'livsim2-hus';
function husAll() { try { const L = JSON.parse(localStorage.getItem(HUS_KEY) || '[]'); return Array.isArray(L) ? L.filter(h => h && h.def) : []; } catch (e) { return []; } }
function husPrice(def) {
  let v = 0; for (const r of def.rooms || []) v += (r.u1 - r.u0) * (r.v1 - r.v0) * 30;
  v += ((def.w + def.d) * 2 + (def.parts || []).reduce((a, p) => a + p.a1 - p.a0, 0)) * 40;
  for (const u of def.up || []) { for (const r of u.rooms || []) v += (r.u1 - r.u0) * (r.v1 - r.v0) * 30; v += ((def.w + def.d) * 2 + (u.parts || []).reduce((a, p) => a + p.a1 - p.a0, 0)) * 40; }
  const furn = [...(def.objs || []), ...(def.yard || []), ...(def.up || []).flatMap(u => u.objs || [])].reduce((a, [t]) => a + (OBJ[t] ? OBJ[t].pr || 0 : 0), 0);
  return Math.round((v * 1.6 * PRIS.bygg + furn * .8) / 100) * 100 + 4000 * PRIS.bygg;
}
// husen som byggs med layouter (inbyggda + sparade)
const HEM_LAYOUTS = {
  radhus: { n: 'Radhuset', e: '🏠', d: 'Smalt och smart: kök och vardagsrum i ett, sovrum och badrum. Kommer med möbler.', def: {
    w: 10, d: 7, ext: '#e9a37a', lotY: 3, rooms: [{ u0: 0, v0: 0, u1: 10, v1: 7, floor: '#e9c08a', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 3, v1: 3, floor: '#c9efe1', paint: '#bfead6' }, { u0: 6, v0: 0, u1: 10, v1: 4, floor: '#a9c6f2', paint: '#bcd9f7' }],
    parts: [{ ax: 'x', c: 3, a0: 0, a1: 3, doors: [[1.05, 1.95]] }, { ax: 'y', c: 3, a0: 0, a1: 3 }, { ax: 'x', c: 4, a0: 6, a1: 10, doors: [[7.05, 7.95]] }, { ax: 'y', c: 6, a0: 0, a1: 4 }],
    doors: [{ side: 's', at: 4.5, hw: .45 }], wins: [{ side: 's', at: 1.5 }, { side: 's', at: 7.5 }, { side: 'n', at: 4.5 }, { side: 'n', at: 8 }, { side: 'w', at: 5 }, { side: 'e', at: 2 }, { side: 'e', at: 5.5 }],
    objs: [['toa', 0, 0, 0], ['handfat', 1, 0, 0], ['dusch', 2, 0, 0], ['sang2', 7, 0, 0], ['nattduksbord', 9, 0, 0], ['garderob', 6, 0, 0], ['kyl', 3, 0, 0], ['spis', 4, 0, 0], ['bank', 5, 0, 0], ['matbord', 4, 3, 0], ['stol', 3, 3, 1], ['soffa', 8, 4, 0], ['tv', 8, 6, 2], ['vaxt', 0, 6, 0]],
    yard: [['blommor', 2, 7], ['blommor', 6, 7]] } },
  solglantan: { n: 'Villa Solgläntan', e: '🏡', d: 'Stor villa med tre sovrum, öppen planlösning mellan kök och vardagsrum, badrum och hall. Kommer med möbler.', def: {
    w: 16, d: 9, ext: '#f2d78a', rooms: [{ u0: 0, v0: 0, u1: 16, v1: 9, floor: '#a8703f', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 4, v1: 3, floor: '#e9c08a', paint: '#bcd9f7' }, { u0: 4, v0: 0, u1: 7, v1: 3, floor: '#c9efe1', paint: '#bfead6' },
      { u0: 7, v0: 4, u1: 12, v1: 9, floor: '#f6eddc', paint: '#fde8a0' }, { u0: 12, v0: 0, u1: 16, v1: 5, floor: '#e9c08a', paint: '#ffd6e5' }, { u0: 12, v0: 5, u1: 16, v1: 9, floor: '#e9c08a', paint: '#d9f0c8' }],
    parts: [{ ax: 'x', c: 3, a0: 0, a1: 7, doors: [[1.05, 1.95], [5.05, 5.95]] }, { ax: 'y', c: 4, a0: 0, a1: 3 }, { ax: 'y', c: 7, a0: 0, a1: 3 }, { ax: 'y', c: 12, a0: 0, a1: 9, doors: [[2.05, 2.95], [6.05, 6.95]] }, { ax: 'x', c: 5, a0: 12, a1: 16 }],
    doors: [{ side: 's', at: 5.5, hw: .45 }], wins: [{ side: 's', at: 2 }, { side: 's', at: 9.5 }, { side: 's', at: 14 }, { side: 'n', at: 2 }, { side: 'n', at: 5.5 }, { side: 'n', at: 9.5 }, { side: 'n', at: 14 }, { side: 'w', at: 1.5 }, { side: 'w', at: 6 }, { side: 'e', at: 2.5 }, { side: 'e', at: 7 }],
    objs: [['sang2', 0, 0, 0], ['nattduksbord', 2, 0, 0], ['garderob', 3, 0, 0], ['toa', 4, 0, 0], ['handfat', 5, 0, 0], ['dusch', 6, 0, 0],
      ['tv', 2, 3, 0], ['soffbord', 2, 5, 0], ['soffa', 2, 6, 2], ['fatolj', 0, 5, 1], ['golvlampa', 0, 3, 0], ['bokhylla', 6, 3, 0], ['vaxt', 0, 8, 0],
      ['matbord2', 8, 5, 0], ['stol', 8, 4, 0], ['stol', 9, 4, 0], ['stol', 8, 6, 2], ['stol', 9, 6, 2], ['kyl', 7, 8, 2], ['spis', 8, 8, 2], ['bank', 9, 8, 2], ['diskho', 10, 8, 2], ['bank', 11, 8, 2],
      ['vaxt', 7, 0, 0], ['bokhylla', 11, 0, 0],
      ['sang1', 14, 0, 0], ['garderob', 15, 0, 0], ['leksaker', 13, 4, 0], ['dator', 15, 3, 3],
      ['sang2', 14, 6, 0], ['nattduksbord', 13, 6, 0], ['garderob', 15, 8, 3]],
    yard: [['blommor', 1, 9], ['blommor', 3, 9], ['blommor', 9, 9], ['blommor', 13, 9], ['buske', 15, 9]] } },
  hojden: { n: 'Villa Höjden', e: '🛗', d: 'Villa i två våningar med hiss. Nere: kök, vardagsrum och toalett. Uppe: tre sovrum och badrum runt en hall. Kommer med möbler.', def: {
    w: 14, d: 8, ext: '#cfe3f0', rooms: [{ u0: 0, v0: 0, u1: 14, v1: 8, floor: '#a8703f', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 5, v1: 5, floor: '#f6eddc', paint: '#fde8a0' }, { u0: 5, v0: 0, u1: 7, v1: 3, floor: '#c9efe1', paint: '#bfead6' }],
    parts: [{ ax: 'y', c: 5, a0: 0, a1: 3 }, { ax: 'y', c: 7, a0: 0, a1: 3 }, { ax: 'x', c: 3, a0: 5, a1: 7, doors: [[5.05, 5.95]] }],
    doors: [{ side: 's', at: 6.5, hw: .45 }], wins: [{ side: 's', at: 2 }, { side: 's', at: 4 }, { side: 's', at: 10 }, { side: 's', at: 12.5 }, { side: 'n', at: 11.5 }, { side: 'w', at: 2 }, { side: 'w', at: 6 }, { side: 'e', at: 2 }, { side: 'e', at: 6 }],
    objs: [['hiss', 8, 0, 0], ['kyl', 0, 0, 0], ['spis', 1, 0, 0], ['bank', 2, 0, 0], ['diskho', 3, 0, 0], ['bank', 4, 0, 0],
      ['matbord2', 1, 3, 0], ['stol', 1, 2, 0], ['stol', 2, 2, 0], ['stol', 1, 4, 2], ['stol', 2, 4, 2], ['toa', 5, 0, 0], ['handfat', 6, 0, 0],
      ['tv', 10, 2, 0], ['soffbord', 10, 5, 0], ['soffa', 10, 6, 2], ['golvlampa', 12, 7, 0], ['fatolj', 12, 4, 3], ['bokhylla', 13, 0, 0], ['vaxt', 13, 7, 2], ['vaxt', 0, 7, 2]],
    yard: [['blommor', 1, 8], ['blommor', 3, 8], ['blommor', 10, 8], ['buske', 13, 8]],
    up: [{ rooms: [{ u0: 0, v0: 0, u1: 14, v1: 8, floor: '#e9c08a', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 5, v1: 4, floor: '#e9c08a', paint: '#bcd9f7' }, { u0: 0, v0: 4, u1: 5, v1: 8, floor: '#e9c08a', paint: '#d9f0c8' },
      { u0: 9, v0: 0, u1: 14, v1: 3, floor: '#c9efe1', paint: '#bfead6' }, { u0: 9, v0: 3, u1: 14, v1: 8, floor: '#e9c08a', paint: '#ffd6e5' }],
      parts: [{ ax: 'y', c: 5, a0: 0, a1: 8, doors: [[2.05, 2.95], [6.05, 6.95]] }, { ax: 'x', c: 4, a0: 0, a1: 5 }, { ax: 'y', c: 9, a0: 0, a1: 8, doors: [[1.05, 1.95], [5.05, 5.95]] }, { ax: 'x', c: 3, a0: 9, a1: 14 }],
      wins: [{ side: 'n', at: 2 }, { side: 'n', at: 11.5 }, { side: 's', at: 2 }, { side: 's', at: 7 }, { side: 's', at: 11.5 }, { side: 'w', at: 2 }, { side: 'w', at: 6 }, { side: 'e', at: 1.5 }, { side: 'e', at: 5.5 }],
      objs: [['sang2', 0, 0, 0], ['nattduksbord', 2, 0, 0], ['garderob', 4, 0, 0], ['sang1', 0, 4, 0], ['dator', 3, 4, 0], ['garderob', 4, 7, 2], ['vaxt', 0, 7, 2],
        ['dusch', 11, 0, 0], ['handfat', 12, 0, 0], ['toa', 13, 0, 0], ['sang2', 12, 3, 0], ['nattduksbord', 11, 3, 0], ['garderob', 13, 7, 2], ['vaxt', 9, 7, 2],
        ['bokhylla', 6, 0, 0], ['vaxt', 5, 7, 2]] }] } },
  vinkel: { n: 'Vinkelhuset', e: '📐', d: 'L-format hus med en skyddad uteplats i vinkeln. Sovrum, badrum, vardagsrum och ett kök med egen dörr ut till uteplatsen. Kommer med möbler.', def: {
    w: 14, d: 10, ext: '#bfe0ff', cuts: [[8, 0, 14, 5]],
    rooms: [{ u0: 0, v0: 0, u1: 14, v1: 10, floor: '#e9c08a', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 5, v1: 4, floor: '#a9c6f2', paint: '#d9c8f5' }, { u0: 5, v0: 0, u1: 8, v1: 4, floor: '#c9efe1', paint: '#bfead6' }, { u0: 8, v0: 5, u1: 14, v1: 10, floor: '#f6eddc', paint: '#fde8a0' }],
    parts: [{ ax: 'x', c: 4, a0: 0, a1: 8, doors: [[2.05, 2.95], [6.05, 6.95]] }, { ax: 'y', c: 5, a0: 0, a1: 4 }],
    doors: [{ side: 's', at: 4.5, hw: .45 }, { side: 'n', at: 11.5, c: 5, hw: .45 }],
    wins: [{ side: 's', at: 1.5 }, { side: 's', at: 7 }, { side: 's', at: 11.5 }, { side: 'n', at: 2.5 }, { side: 'n', at: 6.5 }, { side: 'n', at: 9.5, c: 5 }, { side: 'w', at: 2 }, { side: 'w', at: 7 }, { side: 'e', at: 7.5 }, { side: 'e', at: 2, c: 8 }],
    objs: [['sang2', 0, 0, 0], ['nattduksbord', 2, 0, 0], ['garderob', 4, 0, 0], ['toa', 5, 0, 0], ['handfat', 6, 0, 0], ['dusch', 7, 0, 0],
      ['golvlampa', 0, 4, 0], ['tv', 2, 5, 0], ['soffbord', 2, 6, 0], ['soffa', 2, 7, 2], ['fatolj', 0, 6, 1], ['bokhylla', 7, 4, 0], ['vaxt', 0, 9, 0],
      ['kyl', 8, 5, 0], ['spis', 9, 5, 0], ['bank', 10, 5, 0], ['diskho', 12, 5, 0], ['bank', 13, 5, 0], ['matbord2', 9, 8, 0], ['stol', 9, 7, 0], ['stol', 10, 7, 0], ['stol', 9, 9, 2], ['stol', 10, 9, 2], ['vaxt', 13, 9, 0]],
    yard: [['blommor', 1, 10], ['blommor', 6, 10], ['bank_ute', 9, 2, 0], ['buske', 13, 1], ['blommor', 12, 3], ['blommor', 13, 3]] } },
  torpet: { n: 'Torpet', e: '🛖', d: 'Litet rött torp med kakelugn: kök och stuga i ett, ett sovrum och ett litet badrum. Billigast att bygga. Kommer med möbler.', def: {
    w: 8, d: 6, ext: '#b8433a', roof: ['gable', '#4a4f5a'],
    rooms: [{ u0: 0, v0: 0, u1: 8, v1: 6, floor: '#c9a56f', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 2, v1: 3, floor: '#c9efe1', paint: '#bfead6' }, { u0: 5, v0: 0, u1: 8, v1: 3, floor: '#c9a56f', paint: '#d9f0c8' }],
    parts: [{ ax: 'x', c: 3, a0: 0, a1: 2, doors: [[1.05, 1.95]] }, { ax: 'y', c: 2, a0: 0, a1: 3 }, { ax: 'x', c: 3, a0: 5, a1: 8, doors: [[5.05, 5.95]] }, { ax: 'y', c: 5, a0: 0, a1: 3 }],
    doors: [{ side: 's', at: 3.5, hw: .45 }], wins: [{ side: 's', at: 1.5 }, { side: 's', at: 6.5 }, { side: 'n', at: 3.5 }, { side: 'w', at: 4 }, { side: 'e', at: 1.5 }, { side: 'e', at: 4.5 }],
    objs: [['toa', 0, 0, 0], ['dusch', 1, 0, 0], ['handfat', 0, 2, 1], ['kyl', 2, 0, 0], ['spis', 3, 0, 0], ['diskho', 4, 0, 0],
      ['nattduksbord', 5, 0, 0], ['sang2', 6, 0, 0], ['garderob', 7, 2, 3],
      ['kakelugn', 0, 3, 1], ['matbord', 3, 4, 0], ['stol', 2, 4, 1], ['stol', 4, 4, 3], ['gungstol', 7, 4, 3], ['soffa', 5, 5, 2], ['vaxt', 0, 5, 0]],
    yard: [['blommor', 1, 6], ['blommor', 6, 6], ['buske', 7, 6]] } },
  stadsradhus: { n: 'Stadsradhuset', e: '🏘️', d: 'Smalt radhus i två våningar med hiss. Nere: kök, vardagsrum och toalett. Uppe: två sovrum och badrum. Kommer med möbler.', def: {
    w: 8, d: 8, ext: '#c9b8e8', roof: ['steep', '#4a4f7a'],
    rooms: [{ u0: 0, v0: 0, u1: 8, v1: 8, floor: '#e9c08a', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 2, v1: 2, floor: '#c9efe1', paint: '#bfead6' }],
    parts: [{ ax: 'x', c: 2, a0: 0, a1: 2, doors: [[1.05, 1.95]] }, { ax: 'y', c: 2, a0: 0, a1: 2 }],
    doors: [{ side: 's', at: 5.5, hw: .45 }], wins: [{ side: 's', at: 2 }, { side: 's', at: 7 }, { side: 'n', at: 4.5 }, { side: 'w', at: 3 }, { side: 'w', at: 6 }, { side: 'e', at: 3 }, { side: 'e', at: 6 }],
    objs: [['hiss', 7, 0, 0], ['toa', 0, 0, 0], ['handfat', 1, 0, 0], ['kyl', 2, 0, 0], ['spis', 3, 0, 0], ['bank', 4, 0, 0], ['diskho', 5, 0, 0],
      ['matbord2', 3, 3, 0], ['stol', 3, 2, 0], ['stol', 4, 2, 0], ['stol', 3, 4, 2], ['stol', 4, 4, 2],
      ['tv', 0, 5, 1], ['soffbord', 1, 5, 0], ['soffa', 2, 5, 3], ['bokhylla', 7, 4, 3], ['golvlampa', 0, 7, 0], ['vaxt', 7, 7, 2]],
    yard: [['blommor', 1, 8], ['buske', 7, 8]],
    up: [{ rooms: [{ u0: 0, v0: 0, u1: 8, v1: 8, floor: '#e9c08a', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 4, v1: 4, floor: '#e9c08a', paint: '#bcd9f7' }, { u0: 0, v0: 4, u1: 4, v1: 8, floor: '#e9c08a', paint: '#d9f0c8' }, { u0: 5, v0: 4, u1: 8, v1: 8, floor: '#c9efe1', paint: '#bfead6' }],
      parts: [{ ax: 'y', c: 4, a0: 0, a1: 8, doors: [[2.05, 2.95], [5.05, 5.95]] }, { ax: 'x', c: 4, a0: 0, a1: 4 }, { ax: 'y', c: 5, a0: 4, a1: 8, doors: [[5.05, 5.95]] }, { ax: 'x', c: 4, a0: 5, a1: 8 }],
      wins: [{ side: 'n', at: 2 }, { side: 'n', at: 6 }, { side: 's', at: 2 }, { side: 's', at: 6.5 }, { side: 'w', at: 2 }, { side: 'w', at: 6 }, { side: 'e', at: 2.5 }, { side: 'e', at: 6 }],
      objs: [['sang2', 0, 0, 0], ['nattduksbord', 2, 0, 0], ['garderob', 0, 3, 1], ['sang1', 0, 6, 0], ['dator', 2, 7, 2], ['garderob', 3, 7, 2], ['leksaker', 0, 4, 0],
        ['dusch', 7, 4, 0], ['handfat', 6, 4, 0], ['toa', 7, 6, 3], ['tvattmaskin', 7, 7, 3], ['bokhylla', 4, 0, 0], ['vaxt', 5, 0, 0]] }] } },
  funkis: { n: 'Funkisvillan', e: '🏢', d: 'Vit funkisvilla med platt tak och stora fönster. Öppet kök med köksö, matplats och vardagsrum i ett, två sovrum och badrum med tvättmaskin. Kommer med möbler.', def: {
    w: 12, d: 9, ext: '#f4f4ef', roof: ['flat', '#5b5f66'],
    rooms: [{ u0: 0, v0: 0, u1: 12, v1: 9, floor: '#d9c7a8', paint: '#ffffff' }, { u0: 0, v0: 0, u1: 3, v1: 3, floor: '#e6edf2', paint: '#cfe3f0' }, { u0: 8, v0: 0, u1: 12, v1: 4, floor: '#d9c7a8', paint: '#e8dcf5' }, { u0: 8, v0: 5, u1: 12, v1: 9, floor: '#d9c7a8', paint: '#d9f0c8' }],
    parts: [{ ax: 'x', c: 3, a0: 0, a1: 3, doors: [[2.05, 2.95]] }, { ax: 'y', c: 3, a0: 0, a1: 3 }, { ax: 'x', c: 4, a0: 8, a1: 12, doors: [[8.05, 8.95]] }, { ax: 'y', c: 8, a0: 0, a1: 4 }, { ax: 'x', c: 5, a0: 8, a1: 12, doors: [[8.05, 8.95]] }, { ax: 'y', c: 8, a0: 5, a1: 9 }],
    doors: [{ side: 's', at: 5.5, hw: .45 }], wins: [{ side: 's', at: 1.5 }, { side: 's', at: 3.5 }, { side: 's', at: 9.5 }, { side: 's', at: 11 }, { side: 'n', at: 1.5 }, { side: 'n', at: 5.5 }, { side: 'n', at: 10 }, { side: 'w', at: 2 }, { side: 'w', at: 6 }, { side: 'e', at: 2 }, { side: 'e', at: 7 }],
    objs: [['toa', 0, 0, 0], ['handfat', 1, 0, 0], ['dusch', 2, 0, 0], ['tvattmaskin', 0, 2, 1],
      ['kyl', 3, 0, 0], ['spis', 4, 0, 0], ['bank', 5, 0, 0], ['diskho', 6, 0, 0], ['bank', 7, 0, 0], ['koksoe', 4, 2, 0], ['barstol', 4, 3, 2], ['barstol', 5, 3, 2],
      ['matbord2', 5, 5, 0], ['stol', 5, 4, 0], ['stol', 6, 4, 0], ['stol', 5, 6, 2], ['stol', 6, 6, 2],
      ['golvlampa', 0, 3, 0], ['tv', 1, 3, 0], ['soffbord', 1, 5, 0], ['soffa', 0, 6, 2], ['fatolj', 2, 5, 2], ['vaxt', 0, 8, 0], ['bokhylla', 7, 8, 3],
      ['nattduksbord', 9, 0, 0], ['sang2', 10, 0, 0], ['garderob', 11, 3, 3],
      ['leksaker', 11, 5, 0], ['sang1', 11, 7, 0], ['dator', 10, 8, 2]],
    yard: [['blommor', 2, 9], ['blommor', 8, 9], ['buske', 11, 9]] } },
  bungalow: { n: 'Bungalowen', e: '🌴', d: 'Låg bungalow med valmat tak. Köksö och matplats, vardagsrum med öppen spis, sovrum och badrum med badkar. Kommer med möbler.', def: {
    w: 12, d: 8, ext: '#e8d6b0', roof: ['hip', '#7a4a3a'],
    rooms: [{ u0: 0, v0: 0, u1: 12, v1: 8, floor: '#a8703f', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 4, v1: 4, floor: '#e9c08a', paint: '#bcd9f7' }, { u0: 4, v0: 0, u1: 7, v1: 3, floor: '#c9efe1', paint: '#bfead6' }],
    parts: [{ ax: 'x', c: 4, a0: 0, a1: 4, doors: [[2.05, 2.95]] }, { ax: 'y', c: 4, a0: 0, a1: 4 }, { ax: 'x', c: 3, a0: 4, a1: 7, doors: [[5.05, 5.95]] }, { ax: 'y', c: 7, a0: 0, a1: 3 }],
    doors: [{ side: 's', at: 5.5, hw: .45 }], wins: [{ side: 's', at: 1.5 }, { side: 's', at: 3.5 }, { side: 's', at: 9 }, { side: 's', at: 11 }, { side: 'n', at: 1.5 }, { side: 'n', at: 5.5 }, { side: 'n', at: 9.5 }, { side: 'w', at: 2 }, { side: 'w', at: 6 }, { side: 'e', at: 2 }, { side: 'e', at: 5 }],
    objs: [['sang2', 0, 0, 0], ['nattduksbord', 2, 0, 0], ['garderob', 3, 0, 0], ['byra', 0, 3, 1],
      ['badkar', 4, 0, 0], ['handfat', 5, 0, 0], ['toa', 6, 0, 0], ['tvattmaskin', 6, 2, 3],
      ['kyl', 7, 0, 0], ['spis', 8, 0, 0], ['bank', 9, 0, 0], ['diskho', 10, 0, 0], ['bank', 11, 0, 0], ['koksoe', 8, 2, 0], ['barstol', 8, 3, 2], ['barstol', 9, 3, 2],
      ['matbord3', 7, 5, 0], ['stol', 7, 4, 0], ['stol', 8, 4, 0], ['stol', 7, 6, 2], ['stol', 8, 6, 2], ['oppenspis', 11, 5, 3],
      ['golvlampa', 0, 4, 0], ['tv', 1, 4, 0], ['soffbord', 0, 5, 0], ['soffa', 0, 6, 2], ['fatolj', 2, 6, 2], ['bokhylla', 6, 3, 0], ['vaxt', 4, 7, 0]],
    yard: [['blommor', 1, 8], ['blommor', 3, 8], ['blommor', 8, 8], ['buske', 10, 8]] } },
  herrgard: { n: 'Herrgården', e: '🏰', d: 'Stor gul herrgård med salong i mitten: piano och kakelugn. Kök, matsal, två sovrum och badrum med badkar. Kommer med möbler.', def: {
    w: 16, d: 10, ext: '#f2d06b', roof: ['hip', '#3f4a5a'],
    rooms: [{ u0: 0, v0: 0, u1: 16, v1: 10, floor: '#a8703f', paint: '#fbf3e4' }, { u0: 0, v0: 0, u1: 6, v1: 5, floor: '#f6eddc', paint: '#fde8a0' }, { u0: 0, v0: 5, u1: 6, v1: 10, floor: '#a8703f', paint: '#f5d6c8' },
      { u0: 10, v0: 0, u1: 16, v1: 4, floor: '#e9c08a', paint: '#ffd6e5' }, { u0: 10, v0: 4, u1: 16, v1: 7, floor: '#c9efe1', paint: '#bfead6' }, { u0: 10, v0: 7, u1: 16, v1: 10, floor: '#e9c08a', paint: '#d9f0c8' }],
    parts: [{ ax: 'y', c: 6, a0: 0, a1: 10, doors: [[3.05, 3.95], [7.05, 7.95]] }, { ax: 'x', c: 5, a0: 0, a1: 6, doors: [[1.05, 1.95]] },
      { ax: 'y', c: 10, a0: 0, a1: 10, doors: [[2.05, 2.95], [5.05, 5.95], [8.05, 8.95]] }, { ax: 'x', c: 4, a0: 10, a1: 16 }, { ax: 'x', c: 7, a0: 10, a1: 16 }],
    doors: [{ side: 's', at: 8.5, hw: .45 }], wins: [{ side: 's', at: 1.5 }, { side: 's', at: 4.5 }, { side: 's', at: 11.5 }, { side: 's', at: 14.5 }, { side: 'n', at: 2 }, { side: 'n', at: 7.5 }, { side: 'n', at: 13 }, { side: 'w', at: 2.5 }, { side: 'w', at: 7.5 }, { side: 'e', at: 2 }, { side: 'e', at: 8.5 }],
    objs: [['kyl', 0, 0, 0], ['spis', 1, 0, 0], ['bank', 2, 0, 0], ['diskho', 3, 0, 0], ['bank', 4, 0, 0], ['koksoe', 2, 3, 0],
      ['matbord3', 2, 7, 0], ['stol', 2, 6, 0], ['stol', 3, 6, 0], ['stol', 2, 8, 2], ['stol', 3, 8, 2], ['stol', 1, 7, 1], ['stol', 4, 7, 3], ['oppenspis', 0, 8, 1], ['vaxt', 5, 9, 0],
      ['piano', 6, 0, 0], ['kakelugn', 9, 0, 0], ['fatolj', 6, 3, 1], ['fatolj', 9, 3, 3], ['golvlampa', 9, 6, 0], ['vaxt', 6, 9, 0], ['vaxt', 9, 9, 0],
      ['garderob', 10, 0, 0], ['nattduksbord', 12, 0, 0], ['sang2', 13, 0, 0], ['nattduksbord', 15, 0, 0], ['byra', 15, 3, 3],
      ['handfat', 11, 4, 0], ['toa', 12, 4, 0], ['tvattmaskin', 13, 4, 0], ['badkar', 14, 4, 3],
      ['garderob', 11, 7, 0], ['sang1', 13, 8, 0], ['sang1', 15, 8, 0], ['dator', 15, 7, 3], ['leksaker', 11, 9, 0]],
    yard: [['blommor', 6, 10], ['blommor', 10, 10], ['buske', 0, 10], ['buske', 15, 10]] } }
};
function husRegister() {
  for (const k of Object.keys(HOMES)) if (k.startsWith('mitt:')) delete HOMES[k];
  const all = [...Object.entries(HEM_LAYOUTS).map(([k, H]) => [k, H]), ...husAll().map(h => ['mitt:' + h.id, { n: h.n, e: '💾', d: 'Ett hus du har sparat' + (h.items ? ` (${h.items} möbler)` : '') + '.', def: h.def }])];
  for (const [k, H] of all) {
    HOMES[k] = { n: H.n, e: H.e, pr: husPrice(H.def), d: H.d };
    HOME_BUILD[k] = () => {
      const r = lotFromBld(H.def);
      // brevlådan vid gatan, framför ytterdörren
      const dr = (H.def.doors || []).find(q => q.side === 's'), dx = clamp(Math.round(r.ox + (dr ? dr.at : H.def.w / 2)) + 1, 0, W - 1);
      if (!G.objs.some(o => o.t === 'brevlada')) { for (const x of [dx, dx + 1, dx - 2, 9, 2, 15]) if (x >= 0 && x < W && canPlace('brevlada', x, 11, 0).ok) { addObj('brevlada', x, 11, 0); break; } }
    };
  }
}
husRegister();
function husSave() {
  const def = bldFromLot(); if (!def.w) { toast('Det finns inget hus på tomten att spara.', '🏠'); return; }
  const n0 = `${G.name ? 'Familjen ' + G.name + 's hus' : 'Mitt hus'}`, cnt = def.objs.length + def.yard.length;
  modal(`<h2>🏠 Spara huset</h2><p class="sub">Väggar, dörrar, fönster, golv och ${cnt} möbler sparas. Huset finns sedan att flytta till under <b>🚚 Flytta</b>, i alla dina spel.</p>
    <input id="hs-n" maxlength="30" value="${esc(n0)}" style="width:100%;font-size:18px;padding:8px;border-radius:10px;border:2px solid #ccc">
    <div class="row end" style="margin-top:14px"><button class="btn" id="hs-code" title="Kopiera som layout till BLD_LAYOUTS">📋 Kod</button><button class="btn" id="hs-no">Avbryt</button><button class="btn pri" id="hs-ok">Spara huset</button></div>`);
  $('#hs-no').onclick = closeModal;
  $('#hs-code').onclick = () => { const s = bldCode(def, 'nytt_hus'); try { navigator.clipboard.writeText(s); toast('Huset är kopierat som layout.', '📋'); } catch (e) { prompt('Kopiera:', s); } };
  $('#hs-ok').onclick = () => {
    const L = husAll(); L.unshift({ id: Date.now().toString(36), n: $('#hs-n').value.trim() || n0, def, items: cnt });
    try { localStorage.setItem(HUS_KEY, JSON.stringify(L.slice(0, 20))); } catch (e) { toast('Huset kunde inte sparas (minnet är fullt).', '⚠️'); return; }
    husRegister(); closeModal(); sfx('pop'); toast('Huset är sparat. Du hittar det under 🚚 Flytta.', '🏠');
  };
}
// "Spara hela huset" ligger i ⋯-menyn bredvid Köpa/Bygga (ui.js)
{
  // ta bort ett sparat hus i flyttrutan
  const _mm = moveModal;
  moveModal = function () {
    husRegister(); _mm.apply(this, arguments);
    const st = UI.mv; if (!st || !st.home || !st.home.startsWith('mitt:')) return;
    const row = $('#mbox .row.end'); if (!row || $('#hs-del')) return;
    row.insertAdjacentHTML('afterbegin', '<button id="hs-del">🗑️ Ta bort det sparade huset</button>');
    $('#hs-del').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Säkert? Tryck igen'; return; } const id = st.home.slice(5); localStorage.setItem(HUS_KEY, JSON.stringify(husAll().filter(h => h.id !== id))); st.home = 'villa'; husRegister(); moveModal(); };
  };
}
