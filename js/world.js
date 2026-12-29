/* Liv_Sim 2 – tomten: väggar, golv, föremål, rum och vägsökning */
'use strict';

let G = null;          // hela spelets tillstånd (sparas)
let OCC = null;        // OCC[y][x] = föremåls-id som blockerar rutan
let ROOM = null;       // ROOM[y][x] = rum-id (0 = utomhus)
let ROOMINFO = {};     // id -> {tiles, beauty}
let worldDirty = true;

// ---- våningar ------------------------------------------------------------------
// G.lot.hw/vw/floor är bottenvåningen. Övre våningar ligger i G.lot.up[i] = { hw, vw, floor } (våning i + 1).
// withLv(l, fn) byter tillfälligt så att G.lot.hw/vw/floor, OCC och ROOM gäller våning l medan fn körs.
// Föremål har o.lv (saknas = 0) och figurer s.lv. Hissar (OBJ.lift) går genom alla våningar.
const MAX_LV = 3;                 // bottenvåning + två till
let LV = 0, LV0 = null;
const LVC = [];                   // per våning: { OCC, ROOM, ROOMINFO }
const levelsN = () => 1 + ((G && G.lot && G.lot.up) ? G.lot.up.length : 0);
const objLv = o => (o && o.lv) | 0;
// trappor står på sin våning och tar upp hålet i golvet på våningen ovanför
const onLv = (o, l) => { const D = OBJ[o.t]; if (!D) return false; if (D.lift) return true; const ol = objLv(o); return ol === l || (!!D.stair && ol + 1 === l); };
function setLvRaw(l) {
  const L = G.lot;
  if (LV === 0) LV0 = { hw: L.hw, vw: L.vw, floor: L.floor };
  const src = l === 0 ? LV0 : L.up[l - 1];
  L.hw = src.hw; L.vw = src.vw; L.floor = src.floor; LV = l;
  const c = LVC[l]; if (c) { OCC = c.OCC; ROOM = c.ROOM; ROOMINFO = c.ROOMINFO; }
}
function withLv(l, fn) {
  l = l | 0;
  if (!G || !G.lot || l === LV) return fn();
  if (l < 0 || l >= levelsN()) l = 0;
  if (l === LV) return fn();
  const prev = LV, lot = G.lot; setLvRaw(l);
  try { return fn(); } finally { if (G.lot === lot) setLvRaw(prev); else { LV = 0; LV0 = null; worldDirty = true; } }
}
// golv/väggar för en våning utan att byta (för att läsa)
function lvLot(l) { return withLv(l, () => ({ hw: G.lot.hw, vw: G.lot.vw, floor: G.lot.floor })); }
function addLevel() {
  if (levelsN() >= MAX_LV) return false;
  (G.lot.up = G.lot.up || []).push({ hw: grid(0), vw: grid(0), floor: grid(-1) });
  worldDirty = true; return true;
}
// tar bort tomma övre våningar högst upp
function trimLevels() {
  const up = G.lot.up || []; let n = 0;
  while (up.length) {
    const l = up.length, L = up[l - 1];
    const empty = L.floor.every(r => r.every(v => v < 0)) && L.hw.every(r => r.every(v => !v)) && L.vw.every(r => r.every(v => !v)) && !G.objs.some(o => objLv(o) === l && !OBJ[o.t].lift);
    if (!empty) break; up.pop(); n++;
  }
  if (n) worldDirty = true; return n;
}
// går rutan att gå på på våning l?
function walkOnLv(l, x, y) { const c = LVC[l]; return !!c && inWalk(x, y) && !c.OCC[y][x]; }
// hissar och var man kliver in
function liftDoor(o) { return slotAccess(o, OBJ[o.t].use[0])[0]; }
// vilka våningar hissen stannar på (golv framför dörren)
function liftStops(o) { const [x, y] = liftDoor(o), out = []; for (let l = 0; l < levelsN(); l++) if (walkOnLv(l, x, y)) out.push(l); return out; }
// hissar och trappor: var man kliver på/av på våning l, och vilka våningar de når
const transports = () => G.objs.filter(o => OBJ[o.t] && (OBJ[o.t].lift || OBJ[o.t].stair) && !o.hidden);
function stairTop(o) { const t = OBJ[o.t].top || [.5, -.5], [x, y] = tf(o, t[0], t[1]); return [Math.floor(x), Math.floor(y)]; }
function tDoor(o, l) {
  const D = OBJ[o.t]; if (D.lift) return liftDoor(o);
  const L = objLv(o); if (l === L) { const d = slotAccess(o, D.use[0])[0]; return [d[0], d[1]]; } if (l === L + 1) return stairTop(o);
  return null;
}
function tStops(o) {
  if (OBJ[o.t].lift) return liftStops(o);
  const out = []; for (const l of [objLv(o), objLv(o) + 1]) { const d = l < levelsN() && tDoor(o, l); if (d && walkOnLv(l, d[0], d[1])) out.push(l); }
  return out;
}

const grid = (v) => Array.from({ length: H }, () => Array(W).fill(v));
const inLot = (x, y) => x >= 0 && y >= 0 && x < W && y < LOT_H;
const inWalk = (x, y) => x >= 0 && y >= 0 && x < W && y <= SIDEWALK;
const objById = id => G.objs.find(o => o.id === id);
const simById = id => G.sims.find(s => s.id === id);

function objDims(o) { const D = OBJ[o.t]; return (o.r & 1) ? [D.d, D.w] : [D.w, D.d]; }
// lokal punkt -> världspunkt
function tf(o, u, v) {
  const D = OBJ[o.t], w = D.w, d = D.d;
  switch (o.r & 3) {
    case 0: return [o.x + u, o.y + v];
    case 1: return [o.x + v, o.y + (w - u)];
    case 2: return [o.x + (w - u), o.y + (d - v)];
    default: return [o.x + (d - v), o.y + u];
  }
}
function tfDir(o, du, dv) {
  switch (o.r & 3) { case 0: return [du, dv]; case 1: return [dv, -du]; case 2: return [-du, -dv]; default: return [-dv, du]; }
}
function objTiles(o) {
  const [w, d] = objDims(o), out = [];
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) out.push([o.x + i, o.y + j]);
  return out;
}
function objCenter(o) { const [w, d] = objDims(o); return [o.x + w / 2, o.y + d / 2]; }

// ---- väggar ---------------------------------------------------------------
// hw[y][x]: vägg på norra kanten av ruta (x,y) (mellan y-1 och y). vw[y][x]: västra kanten (mellan x-1 och x).
// värde 0 eller [typ, färg]  typ 1 = vägg, 2 = dörr, 3 = fönster
function wallAt(kind, x, y) { const A = kind === 'h' ? G.lot.hw : G.lot.vw; return (A[y] && A[y][x]) || 0; }
function edgeBlocked(x, y, nx, ny) {
  let w;
  if (nx === x + 1) w = G.lot.vw[y][x + 1]; else if (nx === x - 1) w = G.lot.vw[y][x];
  else if (ny === y + 1) w = G.lot.hw[y + 1] && G.lot.hw[y + 1][x]; else if (ny === y - 1) w = G.lot.hw[y][x];
  return !!w && w[0] !== 2;
}
function edgeWall(x, y, nx, ny) { // någon vägg alls (även dörr)
  let w;
  if (nx === x + 1) w = G.lot.vw[y][x + 1]; else if (nx === x - 1) w = G.lot.vw[y][x];
  else if (ny === y + 1) w = G.lot.hw[y + 1] && G.lot.hw[y + 1][x]; else if (ny === y - 1) w = G.lot.hw[y][x];
  return !!w;
}

function rebuildWorld() {
  const cur = LV, n = levelsN();
  for (let l = 0; l < n; l++) {
    setLvRaw(l);
    OCC = grid(0);
    // övre våningar: bara rutor med golv går att stå på
    if (l > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y >= LOT_H || G.lot.floor[y][x] < 0) OCC[y][x] = -1;
    for (const o of G.objs) {
      const D = OBJ[o.t]; if (!D || D.walk || !onLv(o, l)) continue;
      for (const [x, y] of objTiles(o)) if (y >= 0 && y < H && x >= 0 && x < W) OCC[y][x] = o.id;
    }
    computeRooms(l);
    LVC[l] = { OCC, ROOM, ROOMINFO };
  }
  LVC.length = n;
  setLvRaw(cur < n ? cur : 0);
  worldDirty = false;
}
function computeRooms(lv = 0) {
  ROOM = grid(-1); ROOMINFO = {};
  let id = 0;
  const fill = (sx, sy, rid) => {
    const st = [[sx, sy]]; ROOM[sy][sx] = rid; const tiles = [];
    while (st.length) {
      const [x, y] = st.pop(); tiles.push([x, y]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!inLot(nx, ny) || ROOM[ny][nx] !== -1 || edgeWall(x, y, nx, ny)) continue;
        ROOM[ny][nx] = rid; st.push([nx, ny]);
      }
    }
    return tiles;
  };
  // utomhus: allt som når tomtkanten
  const outTiles = [];
  for (let x = 0; x < W; x++) for (const y of [0, LOT_H - 1]) if (ROOM[y][x] === -1) outTiles.push(...fill(x, y, 0));
  for (let y = 0; y < LOT_H; y++) for (const x of [0, W - 1]) if (ROOM[y][x] === -1) outTiles.push(...fill(x, y, 0));
  ROOMINFO[0] = { tiles: outTiles };
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (ROOM[y][x] === -1) { id++; ROOMINFO[id] = { tiles: fill(x, y, id) }; }
  for (let y = LOT_H; y < H; y++) for (let x = 0; x < W; x++) ROOM[y][x] = 0;
  // skönhet per rum
  for (const k in ROOMINFO) ROOMINFO[k].beauty = 0;
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || objLv(o) !== lv) continue;
    const [cx, cy] = objCenter(o), r = ROOM[Math.min(H - 1, Math.floor(cy))][Math.min(W - 1, Math.floor(cx))];
    if (r < 0 || !ROOMINFO[r]) continue;
    let b = D.b || 0;
    if (D.plant && o.water != null && o.water < 25) b = -2;
    ROOMINFO[r].beauty += b;
  }
  for (const f of G.food || []) { if (f.spoiled && (f.lv | 0) === lv) { const r = ROOM[f.y] && ROOM[f.y][f.x]; if (ROOMINFO[r]) ROOMINFO[r].beauty -= 3; } }
  for (const p of G.puddles || []) { if ((p.lv | 0) !== lv) continue; const r = ROOM[p.y] && ROOM[p.y][p.x]; if (ROOMINFO[r]) ROOMINFO[r].beauty -= 3; }
  for (const k in ROOMINFO) {
    const R = ROOMINFO[k], n = R.tiles.length || 1;
    R.score = k === '0' ? R.beauty * 1.2 : R.beauty * 6 / Math.sqrt(n) + (n >= 6 ? 1 : -2);
  }
}
const roomAt = (x, y) => (ROOM && ROOM[Math.floor(y)] && ROOM[Math.floor(y)][Math.floor(x)]) ?? 0;
const isIndoor = (x, y) => roomAt(x, y) > 0;

// ---- vägsökning (A*) -------------------------------------------------------
function walkable(x, y, sx, sy) {
  if (!inWalk(x, y)) return false;
  if (x === sx && y === sy) return true;
  return !OCC[y][x];
}
function findPath(fx, fy, goals, opt = {}) {
  if (worldDirty) rebuildWorld();
  const sx = Math.max(0, Math.min(W - 1, Math.floor(fx))), sy = Math.max(0, Math.min(SIDEWALK, Math.floor(fy)));
  const goalSet = new Set(goals.filter(([x, y]) => inWalk(x, y) && (!OCC[y][x] || opt.allowOcc)).map(([x, y]) => y * W + x));
  if (!goalSet.size) return null;
  if (goalSet.has(sy * W + sx)) return [[sx, sy]];
  const N = W * (SIDEWALK + 1), g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const gl = [...goalSet].map(k => [k % W, Math.floor(k / W)]);
  const hfn = (x, y) => { let m = 1e9; for (const [gx, gy] of gl) { const dx = Math.abs(gx - x), dy = Math.abs(gy - y); m = Math.min(m, Math.max(dx, dy) + .414 * Math.min(dx, dy)); } return m; };
  const open = [[hfn(sx, sy), sy * W + sx]]; g[sy * W + sx] = 0;
  const push = (f, k) => { // binär heap
    open.push([f, k]); let i = open.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break;[open[p], open[i]] = [open[i], open[p]]; i = p; }
  };
  const pop = () => {
    const top = open[0], last = open.pop();
    if (open.length) { open[0] = last; let i = 0; for (; ;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === i) break;[open[m], open[i]] = [open[i], open[m]]; i = m; } }
    return top;
  };
  let it = 0;
  while (open.length && it++ < 6000) {
    const [, k] = pop(); if (closed[k]) continue; closed[k] = 1;
    const x = k % W, y = Math.floor(k / W);
    if (goalSet.has(k)) {
      const path = []; let c = k;
      while (c !== -1) { path.push([c % W, Math.floor(c / W)]); c = from[c]; }
      return path.reverse();
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!walkable(nx, ny, sx, sy) && !(goalSet.has(ny * W + nx) && opt.allowOcc)) continue;
      if (dx && dy) {
        if (!walkable(x + dx, y, sx, sy) || !walkable(x, y + dy, sx, sy)) continue;
        if (edgeBlocked(x, y, x + dx, y) || edgeBlocked(x, y, x, y + dy) || edgeBlocked(x + dx, y, nx, ny) || edgeBlocked(x, y + dy, nx, ny)) continue;
        if (edgeWall(x, y, x + dx, y) || edgeWall(x, y, x, y + dy)) continue; // inte diagonalt genom dörrar
      } else if (edgeBlocked(x, y, nx, ny)) continue;
      const nk = ny * W + nx, ng = g[k] + (dx && dy ? 1.414 : 1);
      if (ng < g[nk]) { g[nk] = ng; from[nk] = k; push(ng + hfn(nx, ny), nk); }
    }
  }
  return null;
}

// ---- föremålsplacering -------------------------------------------------------
function canPlace(t, x, y, r, ignoreId) {
  const D = OBJ[t]; if (!D) return { ok: false, why: 'Okänt föremål' };
  const tmp = { t, x, y, r };
  const tiles = objTiles(tmp);
  if (worldDirty) rebuildWorld();
  for (const [tx, ty] of tiles) {
    if (!inLot(tx, ty)) return { ok: false, why: 'Utanför tomten' };
    if (LV > 0 && G.lot.floor[ty][tx] < 0 && !D.lift) return { ok: false, why: 'Inget golv här' };
    if (OCC[ty][tx] === -1 && !D.lift) return { ok: false, why: 'Inget golv här' };
    if (!D.walk && OCC[ty][tx] && OCC[ty][tx] !== ignoreId) return { ok: false, why: 'Upptaget' };
    if (D.walk) { const other = G.objs.find(o => o.id !== ignoreId && objLv(o) === LV && OBJ[o.t].walk && OBJ[o.t].wall === D.wall && OBJ[o.t].floor === D.floor && objTiles(o).some(([a, b]) => a === tx && b === ty)); if (other) return { ok: false, why: 'Upptaget' }; }
  }
  // ingen vägg får gå igenom föremålet
  for (const [tx, ty] of tiles) for (const [ax, ay] of tiles) {
    if (Math.abs(ax - tx) + Math.abs(ay - ty) === 1 && edgeWall(tx, ty, ax, ay)) return { ok: false, why: 'En vägg är i vägen' };
  }
  if (D.lift) { // hisschaktet går genom alla våningar: rutan måste vara fri överallt
    for (let l = 0; l < levelsN(); l++) {
      const bad = withLv(l, () => {
        if (worldDirty) rebuildWorld();
        for (const [tx, ty] of tiles) { const v = OCC[ty][tx]; if (v > 0 && v !== ignoreId) return true; }
        for (const [tx, ty] of tiles) for (const [ax, ay] of tiles) if (Math.abs(ax - tx) + Math.abs(ay - ty) === 1 && edgeWall(tx, ty, ax, ay)) return true;
        return false;
      });
      if (bad) return { ok: false, why: l === LV ? 'Upptaget' : `Upptaget på våning ${l + 1}` };
    }
  }
  if (D.stair) { // trappan går upp genom golvet: hålet ovanför måste vara fritt och toppen landa på golv
    if (LV + 1 >= levelsN()) return { ok: false, why: 'Bygg golv på våningen ovanför först' };
    const [qx, qy] = stairTop(tmp);
    const why = withLv(LV + 1, () => {
      if (worldDirty) rebuildWorld();
      for (const [tx, ty] of tiles) { const v = OCC[ty][tx]; if (v > 0 && v !== ignoreId) return 'Något står i vägen på våningen ovanför'; }
      for (const [tx, ty] of tiles) for (const [ax, ay] of tiles) if (Math.abs(ax - tx) + Math.abs(ay - ty) === 1 && edgeWall(tx, ty, ax, ay)) return 'En vägg är i vägen på våningen ovanför';
      if (!inLot(qx, qy) || G.lot.floor[qy][qx] < 0) return 'Trappans topp måste landa på golv på våningen ovanför';
      const v = OCC[qy][qx]; if (v > 0 && v !== ignoreId) return 'Det står något där trappan slutar uppe';
      return null;
    });
    if (why) return { ok: false, why };
  }
  if (D.wall) { // väggtavla: kräver vägg bakom
    const [bx, by] = tf(tmp, .5, -.3), [cx, cy] = tf(tmp, .5, .5);
    if (!edgeWall(Math.floor(cx), Math.floor(cy), Math.floor(bx), Math.floor(by))) return { ok: false, why: 'Behöver en vägg bakom' };
  }
  return { ok: true };
}
function addObj(t, x, y, r = 0, c = 0, extra = {}) {
  const o = { id: ++G.nid, t, x, y, r: r & 3, c, ...extra };
  if (LV && !OBJ[t].lift && o.lv == null) o.lv = LV;
  if (OBJ[t].plant) o.water = 100;
  G.objs.push(o); worldDirty = true; return o;
}
function removeObj(o) {
  G.objs = G.objs.filter(x => x.id !== o.id);
  G.food = (G.food || []).filter(f => f.on !== o.id);
  worldDirty = true;
}
// gå-till-rutor för en användningsplats
// rutorna får .lv = föremålets våning, så att vägsökningen vet vart figuren ska
function slotAccess(o, slot) {
  const A = Array.isArray(slot.a[0]) ? slot.a : [slot.a], lift = OBJ[o.t] && OBJ[o.t].lift;
  return A.map(([u, v]) => { const [x, y] = tf(o, u, v), t = [Math.floor(x), Math.floor(y)]; if (!lift) t.lv = objLv(o); return t; });
}
function slotPos(o, slot) { return tf(o, slot.p[0], slot.p[1]); }
function slotFace(o, slot) { return tfDir(o, slot.f[0], slot.f[1]); }
// åtkomliga rutor runt ett föremål (för ytor som bord/bänkar)
function aroundTiles(o) {
  if (objLv(o) !== LV && !(OBJ[o.t] && OBJ[o.t].lift)) return withLv(objLv(o), () => aroundTiles(o));
  const tiles = objTiles(o), set = new Set(tiles.map(([x, y]) => y * W + x)), out = [];
  for (const [x, y] of tiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy; if (set.has(ny * W + nx) || !inWalk(nx, ny) || edgeBlocked(x, y, nx, ny)) continue;
    const t = [nx, ny]; if (!(OBJ[o.t] && OBJ[o.t].lift)) t.lv = objLv(o); out.push(t);
  }
  return out;
}

// ---- väggbygge ----------------------------------------------------------------
// väggens färg på ena sidan: w[1] = plussidan (rutan söder/öster om väggen), w[2] = minussidan (saknas = samma)
const wallSide = (w, minus) => ((minus && w[2] != null ? w[2] : w[1]) | 0);
function setWall(kind, x, y, val) {
  const A = kind === 'h' ? G.lot.hw : G.lot.vw;
  if (kind === 'h' && (y < 1 || y > LOT_H - 1 || x < 0 || x >= W)) return false;
  if (kind === 'v' && (x < 1 || x > W - 1 || y < 0 || y >= LOT_H)) return false;
  A[y][x] = val; worldDirty = true; return true;
}

// ---- startboende -------------------------------------------------------------
function newLot() {
  return { hw: grid(0), vw: grid(0), floor: grid(-1), ext: 0 };
}
function buildStarterHouse() {
  const L = G.lot, P = (k, p = 0) => [k, p];
  const X0 = 3, X1 = 14, Y0 = 2, Y1 = 9; // huset täcker rutor X0..X1, Y0..Y1
  for (let x = X0; x <= X1; x++) { L.hw[Y0][x] = P(1, 0); L.hw[Y1 + 1][x] = P(1, 0); }
  for (let y = Y0; y <= Y1; y++) { L.vw[y][X0] = P(1, 0); L.vw[y][X1 + 1] = P(1, 0); }
  // badrum (X0..6, Y0..4)
  for (let x = X0; x <= 6; x++) L.hw[5][x] = P(1, 2);
  for (let y = Y0; y <= 4; y++) L.vw[y][7] = P(1, 2);
  L.hw[5][5] = P(2, 2);
  // sovrum (10..X1, Y0..5)
  for (let y = Y0; y <= 5; y++) L.vw[y][10] = P(1, 4);
  for (let x = 10; x <= X1; x++) L.hw[6][x] = P(1, 4);
  L.vw[5][10] = P(2, 4);
  // färger: vardagsrum persika, badrum mint, sovrum lavendel
  for (let x = X0; x <= X1; x++) L.hw[Y0][x][1] = x < 7 ? 2 : x >= 10 ? 4 : 1;
  for (let y = Y0; y <= Y1; y++) L.vw[y][X0][1] = y <= 4 ? 2 : 1;
  for (let x = X0; x <= 6; x++) L.hw[5][x][1] = 1;
  for (let y = Y0; y <= 4; y++) L.vw[y][7][1] = 1;
  for (let y = Y0; y <= 5; y++) L.vw[y][10][1] = 1;
  // ytterdörr och fönster
  L.hw[Y1 + 1][8] = P(2, 0);
  L.hw[Y0][8] = P(3, 1); L.hw[Y0][12] = P(3, 4); L.vw[7][X0] = P(3, 1); L.hw[Y1 + 1][5] = P(3, 0); L.hw[Y1 + 1][12] = P(3, 0); L.vw[3][X1 + 1] = P(3, 4);
  // golv
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    let f = 0;
    if (x <= 6 && y <= 4) f = 3; else if (x >= 10 && y <= 5) f = 4; else if (x <= 6) f = 7;
    L.floor[y][x] = f;
  }
  // trottoar
  for (let x = 0; x < W; x++) L.floor[SIDEWALK][x] = -2;
  // möbler
  addObj('toa', 3, 2, 0); addObj('dusch', 4, 2, 0); addObj('handfat', 6, 2, 0);
  addObj('sang2', 12, 2, 0, 1); addObj('nattduksbord', 14, 2, 0, 0); addObj('garderob', 10, 2, 0); addObj('vaxt', 14, 5, 3);
  addObj('kyl', 3, 6, 1); addObj('spis', 3, 7, 1); addObj('diskho', 3, 8, 1); addObj('bank', 3, 9, 1);
  addObj('matbord', 5, 7, 0); addObj('stol', 5, 6, 0); addObj('stol', 5, 8, 2);
  addObj('soffa', 11, 9, 2, 0); addObj('tv', 11, 7, 0, 0); addObj('golvlampa', 13, 9, 0);
  addObj('bokhylla', 7, 2, 0); addObj('dator', 8, 2, 0);
  addObj('matta', 11, 8, 0, 1);
  addObj('brevlada', 9, 11, 0);
  addObj('trad', 1, 2, 0); addObj('trad', 16, 9, 0, 1); addObj('gran', 1, 9, 0); addObj('buske', 2, 11, 0); addObj('blommor', 7, 11, 0); addObj('blommor', 6, 11, 0, 1); addObj('buske', 16, 3, 0, 1);
  worldDirty = true;
}
// hemmets värde: möblerna plus skalet. raw = utan prisnivån för bygge (räkningarna räknas på det, så att de inte ändras)
function lotValue(raw) {
  let v = 0, sk = 0; for (const o of G.objs) v += OBJ[o.t].pr || 0;
  for (let l = 0; l < levelsN(); l++) { const L = lvLot(l); for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) { if (L.floor[y][x] >= 0) sk += 30; if (L.hw[y][x]) sk += 40; if (L.vw[y][x]) sk += 40; } }
  return v + sk * (raw ? 1 : PRIS.bygg);
}

// ---- framkomlighet: får ett nytt föremål stänga vägen till andra? ----------------------
function reachMap() {
  if (worldDirty) rebuildWorld();
  const N = W * (SIDEWALK + 1), seen = new Uint8Array(N);
  const st = []; for (let x = 0; x < W; x++) st.push([x, SIDEWALK]); // trottoaren nås alltid
  if (LV > 0) { st.length = 0; for (const o of transports()) { const d = tDoor(o, LV); if (d) st.push(d); } } // uppe: från hissar och trappor
  const q = [];
  for (const [x, y] of st) if (inWalk(x, y) && !OCC[y][x]) { seen[y * W + x] = 1; q.push([x, y]); }
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (!inWalk(nx, ny) || OCC[ny][nx] || seen[ny * W + nx] || edgeBlocked(x, y, nx, ny)) continue;
      seen[ny * W + nx] = 1; q.push([nx, ny]);
    }
  }
  return seen;
}
function objReach(map, o) {
  const D = OBJ[o.t]; if (!D || !D.use || !D.use.length) return true;
  if (!D.lift && objLv(o) !== LV) return true;
  return D.use.some(sl => slotAccess(o, sl).some(([x, y]) => inWalk(x, y) && map[y * W + x]));
}
// nåbarhetskartan sparas per rutnät (OCC byts ut vid varje ombyggnad), så att fri vilja och platsvalet kan fråga ofta
const REACH_C = new WeakMap();
function reachCached() { if (worldDirty) rebuildWorld(); let m = REACH_C.get(OCC); if (!m) { m = reachMap(); REACH_C.set(OCC, m); } return m; }
// sant om föremålet o (redan utställt) gör att något annat föremål inte längre går att nå
function blocksOthers(o) {
  rebuildWorld();
  const withO = reachMap();
  const tiles = objTiles(o).filter(([x, y]) => inWalk(x, y) && OCC[y][x] === o.id);
  for (const [x, y] of tiles) OCC[y][x] = 0;
  const without = reachMap();
  for (const [x, y] of tiles) OCC[y][x] = o.id;
  if (G.objs.some(p => p !== o && OBJ[p.t].use && objReach(without, p) && !objReach(withO, p))) return true;
  // en dubbelsäng måste gå att nå från båda sidorna, annars kan bara en sova
  const sida = (m, p, sl) => withLv(objLv(p), () => slotAccess(p, sl).some(([x, y]) => y >= 0 && x >= 0 && y < H && x < W && m[y * W + x]));
  return G.objs.some(p => p !== o && OBJ[p.t].draw === 'bed' && objLv(p) === objLv(o) && OBJ[p.t].use.length > 1 && OBJ[p.t].use.some(sl => sida(without, p, sl) && !sida(withO, p, sl)));
}
// går ytterdörren att nå från trottoaren?
function doorBlocked() {
  if (typeof frontDoor !== 'function') return false;
  const m = reachMap(), [x, y] = frontDoor();
  return !(m[y * W + x] || (y > 0 && m[(y - 1) * W + x]));
}
// syns föremålet på våningen man tittar på? Uppifrån syns också träd och annat ute på marken bredvid huset.
function objShown(o) {
  if (OBJ[o.t] && OBJ[o.t].stair) return objLv(o) === LV;
  if (onLv(o, LV)) return true;
  if (!LV || objLv(o) || !LVC[0]) return false;
  const [cx, cy] = objCenter(o), x = Math.floor(cx), y = Math.floor(cy);
  return !(LVC[0].ROOM[y] && LVC[0].ROOM[y][x]) && !(G.lot.floor[y] && G.lot.floor[y][x] >= 0);
}
