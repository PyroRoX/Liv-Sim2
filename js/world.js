/* Liv_Sim 2 – tomten: väggar, golv, föremål, rum och vägsökning */
'use strict';

let G = null;          // hela spelets tillstånd (sparas)
let OCC = null;        // OCC[y][x] = föremåls-id som blockerar rutan
let ROOM = null;       // ROOM[y][x] = rum-id (0 = utomhus)
let ROOMINFO = {};     // id -> {tiles, beauty}
let worldDirty = true;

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
  OCC = grid(0);
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || D.walk) continue;
    for (const [x, y] of objTiles(o)) if (y >= 0 && y < H && x >= 0 && x < W) OCC[y][x] = o.id;
  }
  computeRooms();
  worldDirty = false;
}
function computeRooms() {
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
    const D = OBJ[o.t]; if (!D) continue;
    const [cx, cy] = objCenter(o), r = ROOM[Math.min(H - 1, Math.floor(cy))][Math.min(W - 1, Math.floor(cx))];
    if (r < 0 || !ROOMINFO[r]) continue;
    let b = D.b || 0;
    if (D.plant && o.water != null && o.water < 25) b = -2;
    ROOMINFO[r].beauty += b;
  }
  for (const f of G.food || []) { if (f.spoiled) { const r = ROOM[f.y] && ROOM[f.y][f.x]; if (ROOMINFO[r]) ROOMINFO[r].beauty -= 3; } }
  for (const p of G.puddles || []) { const r = ROOM[p.y] && ROOM[p.y][p.x]; if (ROOMINFO[r]) ROOMINFO[r].beauty -= 3; }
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
function pathLen(p) { return p ? p.length : 999; }

// ---- föremålsplacering -------------------------------------------------------
function canPlace(t, x, y, r, ignoreId) {
  const D = OBJ[t]; if (!D) return { ok: false, why: 'Okänt föremål' };
  const tmp = { t, x, y, r };
  const tiles = objTiles(tmp);
  if (worldDirty) rebuildWorld();
  for (const [tx, ty] of tiles) {
    if (!inLot(tx, ty)) return { ok: false, why: 'Utanför tomten' };
    if (!D.walk && OCC[ty][tx] && OCC[ty][tx] !== ignoreId) return { ok: false, why: 'Upptaget' };
    if (D.walk) { const other = G.objs.find(o => o.id !== ignoreId && OBJ[o.t].walk && OBJ[o.t].wall === D.wall && OBJ[o.t].floor === D.floor && objTiles(o).some(([a, b]) => a === tx && b === ty)); if (other) return { ok: false, why: 'Upptaget' }; }
  }
  // ingen vägg får gå igenom föremålet
  for (const [tx, ty] of tiles) for (const [ax, ay] of tiles) {
    if (Math.abs(ax - tx) + Math.abs(ay - ty) === 1 && edgeWall(tx, ty, ax, ay)) return { ok: false, why: 'En vägg är i vägen' };
  }
  if (D.wall) { // väggtavla: kräver vägg bakom
    const [bx, by] = tf(tmp, .5, -.3), [cx, cy] = tf(tmp, .5, .5);
    if (!edgeWall(Math.floor(cx), Math.floor(cy), Math.floor(bx), Math.floor(by))) return { ok: false, why: 'Behöver en vägg bakom' };
  }
  return { ok: true };
}
function addObj(t, x, y, r = 0, c = 0, extra = {}) {
  const o = { id: ++G.nid, t, x, y, r: r & 3, c, ...extra };
  if (OBJ[t].plant) o.water = 100;
  G.objs.push(o); worldDirty = true; return o;
}
function removeObj(o) {
  G.objs = G.objs.filter(x => x.id !== o.id);
  G.food = (G.food || []).filter(f => f.on !== o.id);
  worldDirty = true;
}
// gå-till-rutor för en användningsplats
function slotAccess(o, slot) {
  const A = Array.isArray(slot.a[0]) ? slot.a : [slot.a];
  return A.map(([u, v]) => { const [x, y] = tf(o, u, v); return [Math.floor(x), Math.floor(y)]; });
}
function slotPos(o, slot) { return tf(o, slot.p[0], slot.p[1]); }
function slotFace(o, slot) { return tfDir(o, slot.f[0], slot.f[1]); }
// åtkomliga rutor runt ett föremål (för ytor som bord/bänkar)
function aroundTiles(o) {
  const tiles = objTiles(o), set = new Set(tiles.map(([x, y]) => y * W + x)), out = [];
  for (const [x, y] of tiles) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = x + dx, ny = y + dy; if (set.has(ny * W + nx) || !inWalk(nx, ny) || edgeBlocked(x, y, nx, ny)) continue;
    out.push([nx, ny]);
  }
  return out;
}

// ---- väggbygge ----------------------------------------------------------------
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
function lotValue() {
  let v = 0; for (const o of G.objs) v += OBJ[o.t].pr || 0;
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) { if (G.lot.floor[y][x] >= 0) v += 30; if (G.lot.hw[y][x]) v += 40; if (G.lot.vw[y][x]) v += 40; }
  return v;
}

// ---- framkomlighet: får ett nytt föremål stänga vägen till andra? ----------------------
function reachMap() {
  if (worldDirty) rebuildWorld();
  const N = W * (SIDEWALK + 1), seen = new Uint8Array(N);
  const st = []; for (let x = 0; x < W; x++) st.push([x, SIDEWALK]); // trottoaren nås alltid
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
  return D.use.some(sl => slotAccess(o, sl).some(([x, y]) => inWalk(x, y) && map[y * W + x]));
}
// sant om föremålet o (redan utställt) gör att något annat föremål inte längre går att nå
function blocksOthers(o) {
  rebuildWorld();
  const withO = reachMap();
  const tiles = objTiles(o).filter(([x, y]) => inWalk(x, y) && OCC[y][x] === o.id);
  for (const [x, y] of tiles) OCC[y][x] = 0;
  const without = reachMap();
  for (const [x, y] of tiles) OCC[y][x] = o.id;
  return G.objs.some(p => p !== o && OBJ[p.t].use && objReach(without, p) && !objReach(withO, p));
}
// går ytterdörren att nå från trottoaren?
function doorBlocked() {
  if (typeof frontDoor !== 'function') return false;
  const m = reachMap(), [x, y] = frontDoor();
  return !(m[y * W + x] || (y > 0 && m[(y - 1) * W + x]));
}
