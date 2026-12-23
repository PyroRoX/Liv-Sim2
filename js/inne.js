/* Liv_Sim 2 – familjen inne i stadens byggnader.
   När någon i familjen är på en plats (klubben, kaféet, parken, ett grannhus …) syns hen i den öppna byggnaden
   i stan: går in genom dörren, går till rätt möbel för det hen gör (dansgolvet, kafébordet, gungan …)
   och folket på platsen står och sitter runt omkring. Platsens meny ligger som en panel bredvid,
   så att man ser byggnaden i stället för ett eget scenfönster. */
'use strict';

// vilka möbler hör till vilken aktivitet (första som finns i byggnaden används)
const INNE_ACT = {
  dansa: ['dansgolv', 'djbord', 'scen'], bar: ['barstol', 'bardisk'], snacks: ['barstol', 'bardisk'],
  fika: ['cafebord', 'stol', 'stol2'], lunch: ['cafebord', 'bank_ute', 'korvkiosk', 'stol'], tidning: ['fatolj', 'fatolj2', 'cafebord', 'stol'],
  promenad: [], leka: ['gunga', 'rutschkana', 'sandlada'], faglar: ['bank_ute', 'damm'], glass: ['glassvagn', 'korvkiosk'],
  dusch_gym: ['dusch', 'dusch2', 'omkladningsskap'], lasa: ['fatolj', 'fatolj2', 'bibliotekshylla', 'stol'], skriva: ['skolbank', 'stol', 'dator', 'dator2'],
  laxor_bib: ['skolbank', 'stol'], shoppa: ['marknadsstand'], blommor: ['marknadsstand', 'blommor'],
  fika_hos: ['stol', 'stol2', 'matbord'], middag_hos: ['stol', 'stol2', 'matbord'], spel_hos: ['soffa', 'soffa2', 'soffa3', 'soffbord'],
  toa: ['toa', 'toa2'], vila: ['bank_ute', 'soffa', 'soffa2', 'soffa3', 'fatolj', 'fatolj2', 'lasfatolj', 'sacco', 'waitbench', 'vantbank', 'barstol', 'stol'],
  karaoke: ['karaoke', 'scen'], dj_set: ['djbord'], fotobas: ['fotobas'], lounge: ['soffa', 'fatolj'], mocktail: ['barstol', 'bardisk'], salsakurs: ['dansgolv'],
  liveband: ['soffa', 'fatolj', 'barstol'], trubadur: ['soffa', 'fatolj', 'barstol'], dagens: ['cafebord', 'stol'], latte: ['cafebord', 'stol'], choklad: ['cafebord', 'stol'],
  bradspel: ['cafebord', 'stol'], laptop: ['cafebord', 'stol'], poesi: ['cafebord', 'stol'], lyssna_poesi: ['cafebord', 'stol'], bakkurs: ['bakverksdisk'], barista: ['kaffe2', 'bakverksdisk'],
  lopband: ['lopband'], vikter: ['bankpress', 'hantlar'], boxsack: ['boxsack'], rodd: ['motionscykel'], stretcha: ['yogamatta'], pt: ['hantlar', 'bankpress'], shake: ['varuautomat', 'receptionsdisk'],
  bastu: ['bastu'], gp_spinning: ['motionscykel'], gp_yoga: ['yogamatta'], gp_zumba: ['yogamatta'], gp_barngympa: ['yogamatta'], gp_boxning: ['boxsack'], trana: ['lopband', 'motionscykel', 'bankpress', 'hantlar', 'boxsack'],
  automat: ['varuautomat'], lakarbesok: ['brits'], halsa_pa: ['sjukhussang'], lekhorna: ['leksaker'], hittegods: ['receptionsdisk'], anmala: ['receptionsdisk', 'kontorsbord'], tipsa: ['receptionsdisk'],
  prata_polis: ['kontorsbord', 'receptionsdisk'], studiebesok: ['arrestcell', 'kontorsbord'], taxitur: ['receptionsdisk'], chaufforer: ['soffa', 'kaffe'], biltvatt: ['arbetsbank'],
  sh_bladdra: ['bokhylla_butik', 'bibliotekshylla'], sh_glass: ['glassdisk', 'cafebord'], sh_shake: ['glassdisk', 'kylmonter'], sh_pizza: ['cafebord', 'stol']
};
const INNE_SEATS = ['stol', 'stol2', 'cafebord', 'soffa', 'soffa2', 'soffa3', 'fatolj', 'fatolj2', 'lasfatolj', 'sacco', 'vantbank', 'waitbench', 'bank_ute', 'barstol'];
// möblerna som passar en aktivitet: egen lista, annars sittplatser eller disken
function inneWant(id) {
  const A0 = CACTS[id]; if (!A0) return [];
  if (INNE_ACT[id]) return INNE_ACT[id];
  if (id.startsWith('ev_')) return [];
  if (A0.sit) return INNE_SEATS;
  return ['kassadisk', 'receptionsdisk', 'kontorsbord', 'marknadsstand', 'bardisk'];
}
const INNE = { pos: new Map() };
const inneB = p => typeof bldAll === 'function' ? bldAll().find(B => B.ref.id === p) : null;
// är figuren framme (inte ute och går eller åker)?
const inneHere = s => s.state === 'away' && s.awayKind === 'stad' && s.trip && s.trip.p && !(typeof TR !== 'undefined' && (TR.peds.some(p => p.fam === s.id) || TR.cars.some(c => c.fam === s.id)));
// möblerna och utomhussakerna i byggnaden (på en våning; byggnader med trappor har möbler på flera våningar)
const inneMulti = B => !!(B.oN && B.stairs && B.stairs.length);
const inneObjs = (B, f = 0) => (B.walls === false ? B.oy : [...(inneMulti(B) ? B.oN[f] || [] : B.o1), ...(f ? [] : B.oy || [])]) || [];
const inneAll = B => inneMulti(B) ? B.oN.flat().concat(B.oy || []) : inneObjs(B);
// en plats vid en möbel: där man sitter/står när man använder den
function inneSlot(o, k) {
  const D = OBJ[o.t], [w, d] = objDims(o);
  if (D.use && D.use.length) {
    const sl = D.use[k % D.use.length], [x, y] = tf(o, ...(sl.p || sl.a)), f = sl.f ? tfDir(o, ...sl.f) : [0, 1];
    return { x, y, dir: f, pose: sl.pose === 'sit' ? 'sit' : 'stand', z: D.sz || 20, fl: o.fl | 0 };
  }
  const [x, y] = tf(o, D.w / 2, D.d + .45); return { x, y, dir: tfDir(o, 0, -1), pose: 'stand', fl: o.fl | 0 };
}
// en fri punkt i ett rum eller på området (deterministisk per nyckel)
function innePoint(B, key) {
  if (B.walls === false || !B.rooms.length) return { x: B.x + .8 + hash(key, 3) * Math.max(.1, B.w - 1.6), y: B.y + .8 + hash(3, key) * Math.max(.1, B.d - 1.6), dir: [0, 1], pose: 'stand' };
  const big = B.rooms.slice().sort((a, b) => (b.u1 - b.u0) * (b.v1 - b.v0) - (a.u1 - a.u0) * (a.v1 - a.v0))[0];
  return { x: B.x + big.u0 + .6 + hash(key, 5) * Math.max(.1, big.u1 - big.u0 - 1.2), y: B.y + big.v0 + .6 + hash(5, key) * Math.max(.1, big.v1 - big.v0 - 1.2), dir: [0, 1], pose: 'stand' };
}
// var ska figuren vara just nu?
function inneTarget(s, B) {
  const V = s.trip, act = V.act && !V.act.startsWith('soc:') ? V.act : null, objs = inneAll(B), seed = s.id * 7 + Math.floor((V.actEnd || 0) / 7);
  if (V.leaving) return inneDoor(B);
  if (V.pick) { const o = objs.find(o => o.t === V.pick.t && Math.abs(o.x - V.pick.x) < .01 && Math.abs(o.y - V.pick.y) < .01 && (o.fl | 0) === (V.pick.fl | 0)); if (o) return inneSlot(o, s.id); }
  if (act && CACTS[act] && CACTS[act].inneAt) { const T = CACTS[act].inneAt(B, s, seed); if (T) return inneFree(B, T); }   // aktiviteten väljer själv en plats
  if (act) {
    const want = inneWant(act);
    for (const t of want) { const L = objs.filter(o => o.t === t); if (L.length) { const o = L[Math.floor(hash(seed, 11) * L.length)]; return inneSlot(o, s.id); } }
    if (act === 'trana') { const L = objs.filter(o => (OBJ[o.t].it || []).includes('trana')); if (L.length) return inneSlot(L[s.id % L.length], 0); }
  }
  // umgås: stå bredvid personen
  if (V.act && V.act.startsWith('soc:') && V.target) { const n = innePlaceNpc(B, V.target, V); return { x: n.x + .7, y: n.y + .2, dir: [-1, -.2], pose: 'stand' }; }
  return inneFree(B, innePoint(B, s.id * 13 + Math.floor(G.t / 20)));   // går runt och tittar
}
function inneDoor(B) {
  const dr = B.doors.find(q => q.side === 's'), dn = !dr && B.doors.find(q => q.side === 'n');
  if (dn) return { x: B.x + dn.at, y: B.y + .4, dir: [0, -1], pose: 'stand' };     // huset vänt mot norr
  return dr ? { x: B.x + dr.at, y: B.y + B.d - .4, dir: [0, 1], pose: 'stand' } : { x: B.x + B.w / 2, y: B.y + B.d - .4, dir: [0, 1], pose: 'stand' };
}
// folket på platsen: en egen plats var, nära möbler som passar platsen. Var 30:e spelminut (olika för var och en)
// byter de plats och går dit; den man umgås med står kvar.
const INNE_NPC_MIN = 30;
function innePlaceNpc(B, id, V) {
  INNE.ph = INNE.ph || new Map();
  const soc = V.target === id && V.act && V.act.startsWith('soc:'), old = INNE.ph.get(id);
  const ph = soc && old != null ? old : Math.floor((G.t + hash(id, 9) * INNE_NPC_MIN) / INNE_NPC_MIN); INNE.ph.set(id, ph);
  const objs = inneAll(B).filter(o => OBJ[o.t].use && !['toa', 'toa2', 'dusch', 'dusch2'].includes(o.t)), i = (V.ppl || []).indexOf(id);
  if (objs.length && hash(id + ph * 17, 2) < .6) { const o = objs[(Math.max(0, i) + ph * 3) % objs.length]; return inneSlot(o, id + 1 + ph); }
  return inneFree(B, innePoint(B, id * 31 + ph * 7));
}
// flytta en figur längs sin väg; ger true om den fortfarande går
function inneStep(P, step) {
  while (P.path.length && step > 0) {
    const [nx, ny] = P.path[0], dx = nx - P.x, dy = ny - P.y, dist = Math.hypot(dx, dy);
    if (dist <= step) { P.x = nx; P.y = ny; step -= dist; P.path.shift(); if (dist > .001) P.dir = [dx / dist, dy / dist]; }
    else { P.x += dx / dist * step; P.y += dy / dist * step; P.dir = [dx / dist, dy / dist]; step = 0; }
  }
  return P.path.length > 0;
}
// ---- vägsökning inne i byggnaden: rutnät med kvartsrutor, väggar (utom dörrar) och möbler är hinder ------------
const INNE_C = .25;
function inneGrid(B, f = 0) {
  const gid = B.id + '#' + f, key = B.id + '|' + BLD.ver; INNE.grids = INNE.grids || new Map(); let g = INNE.grids.get(gid); if (g && g.key === key) return g;
  const H = B.H || WALL_H;
  // rutnätet täcker huset och allt som står på gården runt det
  let ax = B.x, ay = B.y, bx = B.x + B.w, by = B.y + B.d;
  for (const o of inneObjs(B, f)) { const [w, d] = objDims(o); ax = Math.min(ax, o.x); ay = Math.min(ay, o.y); bx = Math.max(bx, o.x + w); by = Math.max(by, o.y + d); }
  const x0 = ax - 1, y0 = ay - 1, nx = Math.ceil((bx - ax + 2) / INNE_C), ny = Math.ceil((by - ay + 2) / INNE_C), bl = new Uint8Array(nx * ny);
  const cell = (i, j) => [x0 + (i + .5) * INNE_C, y0 + (j + .5) * INNE_C];
  for (const o of inneObjs(B, f)) {
    const D = OBJ[o.t]; if (!D || D.walk || D.wall || o.fac) continue; const [w, d] = objDims(o);   // fasadföremål sitter på väggen
    for (let j = Math.max(0, Math.floor((o.y - y0) / INNE_C)); j < Math.min(ny, Math.ceil((o.y + d - y0) / INNE_C)); j++) for (let i = Math.max(0, Math.floor((o.x - x0) / INNE_C)); i < Math.min(nx, Math.ceil((o.x + w - x0) / INNE_C)); i++) { const [cx, cy] = cell(i, j); if (cx > o.x + .04 && cx < o.x + w - .04 && cy > o.y + .04 && cy < o.y + d - .04) bl[j * nx + i] = 1; }
  }
  for (const wl of bldWalls(B)) {
    if (wl.fl != null && wl.fl !== f) continue;
    const gaps = wl.holes.filter(h => h[4] !== 'win' && (wl.fl != null || (h[2] >= f * H - 1 && h[2] < (f + 1) * H - 1)));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const [cx, cy] = cell(i, j), a = wl.ax === 'x' ? cx : cy, n = wl.ax === 'x' ? cy : cx;
      if (Math.abs(n - wl.c) > .16 || a < wl.a0 - .1 || a > wl.a1 + .1) continue;
      if (gaps.some(h => a > h[0] + .05 && a < h[1] - .05)) continue;
      bl[j * nx + i] = 1;
    }
  }
  g = { key, x0, y0, nx, ny, bl }; INNE.grids.set(gid, g); return g;
}
const inneIdx = (g, x, y) => { const i = Math.floor((x - g.x0) / INNE_C), j = Math.floor((y - g.y0) / INNE_C); return i < 0 || j < 0 || i >= g.nx || j >= g.ny ? -1 : j * g.nx + i; };
function inneNear(g, x, y) {   // närmaste lediga ruta
  const k = inneIdx(g, x, y); if (k >= 0 && !g.bl[k]) return k;
  const ci = Math.floor((x - g.x0) / INNE_C), cj = Math.floor((y - g.y0) / INNE_C);
  for (let r = 1; r < 14; r++) { let best = -1, bd = 1e9; for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= g.nx || j >= g.ny || g.bl[j * g.nx + i]) continue; const d = (i - ci) ** 2 + (j - cj) ** 2; if (d < bd) { bd = d; best = j * g.nx + i; } } if (best >= 0) return best; }
  return -1;
}
const inneCenter = (g, k) => [g.x0 + (k % g.nx + .5) * INNE_C, g.y0 + (Math.floor(k / g.nx) + .5) * INNE_C];
function inneFree(B, T) { const g = inneGrid(B, T.fl | 0), k = inneNear(g, T.x, T.y); if (k < 0) return T; const [x, y] = inneCenter(g, k); return { ...T, x, y }; }
function inneLine(g, ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / (INNE_C * .5)); for (let i = 1; i < n; i++) { const k = inneIdx(g, ax + (bx - ax) * i / n, ay + (by - ay) * i / n); if (k < 0 || g.bl[k]) return false; } return true; }
function innePath(B, ax, ay, T, f = 0) {
  const g = inneGrid(B, f), s0 = inneNear(g, ax, ay), s1 = inneNear(g, T.x, T.y); if (s0 < 0 || s1 < 0) return [[T.x, T.y]];
  const N = g.nx * g.ny, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), open = [s0], [tx, ty] = inneCenter(g, s1);
  cost[s0] = 0; const h = k => { const [x, y] = inneCenter(g, k); return Math.hypot(x - tx, y - ty) / INNE_C; };
  const done = new Uint8Array(N); let found = false, it = 0;
  while (open.length && it++ < 20000) {
    let bi = 0, bf = 1e9; for (let i = 0; i < open.length; i++) { const f = cost[open[i]] + h(open[i]); if (f < bf) { bf = f; bi = i; } }
    const k = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (done[k]) continue; done[k] = 1; if (k === s1) { found = true; break; }
    const i = k % g.nx, j = Math.floor(k / g.nx);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.ny) continue; const nk = nj * g.nx + ni; if (g.bl[nk] || done[nk]) continue;
      if (di && dj && (g.bl[j * g.nx + ni] || g.bl[nj * g.nx + i])) continue;
      const c = cost[k] + (di && dj ? 1.414 : 1); if (c < cost[nk]) { cost[nk] = c; from[nk] = k; open.push(nk); }
    }
  }
  if (!found) return [[T.x, T.y]];
  const cells = []; for (let k = s1; k >= 0; k = from[k]) { cells.push(inneCenter(g, k)); if (k === s0) break; } cells.reverse();
  // räta ut vägen där det går
  const out = []; let cx = ax, cy = ay, i = 0;
  while (i < cells.length) { let j = cells.length - 1; while (j > i && !inneLine(g, cx, cy, cells[j][0], cells[j][1])) j--; out.push(cells[j]); [cx, cy] = cells[j]; i = j + 1; }
  out.push([T.x, T.y]); return out;
}
// ---- våningar: vilka delar av en våning hänger ihop (zoner), vilken trappa man ska ta, och att gå i trappan ----------
function inneZone(B, f, x, y) {
  const g = inneGrid(B, f);
  if (!g.zone) {        // fyll varje sammanhängande område med ett eget nummer
    const z = new Int32Array(g.nx * g.ny).fill(-1); let n = 0;
    for (let k0 = 0; k0 < z.length; k0++) {
      if (g.bl[k0] || z[k0] >= 0) continue;
      const st = [k0]; z[k0] = n;
      while (st.length) { const k = st.pop(), i = k % g.nx, j = (k - i) / g.nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.ny) continue; const nk = nj * g.nx + ni; if (!g.bl[nk] && z[nk] < 0) { z[nk] = n; st.push(nk); } } }
      n++;
    }
    g.zone = z;
  }
  const k = inneNear(g, x, y); return k < 0 ? -1 : g.zone[k];
}
// nästa mål på vägen mot T: T själv om den är på samma våning och går att nå, annars början på rätt trappa
function inneGoal(B, P, T) {
  const tf = T.fl | 0, pf = P.fl | 0; if (!inneMulti(B)) return T;
  const zP = inneZone(B, pf, P.x, P.y), zT = inneZone(B, tf, T.x, T.y);
  if (pf === tf && zP === zT) return T;
  // sök bland trapporna (bredden först): nod = våning:zon
  const ends = B.stairs.map(S => { const a = S.pts[0], b = S.pts[S.pts.length - 1]; return { S, lo: S.f + ':' + inneZone(B, S.f, a[0], a[1]), hi: (S.f + 1) + ':' + inneZone(B, S.f + 1, b[0], b[1]) }; });
  const start = pf + ':' + zP, goal = tf + ':' + zT, first = new Map([[start, null]]), q = [start];
  while (q.length) {
    const n = q.shift(); if (n === goal) break;
    for (const E of ends) for (const [a, b, up] of [[E.lo, E.hi, true], [E.hi, E.lo, false]]) if (a === n && !first.has(b)) { first.set(b, first.get(n) || { E, up }); q.push(b); }
  }
  const st = first.get(goal); if (!st) return { ...T, fl: pf };
  const p = st.up ? st.E.S.pts[0] : st.E.S.pts[st.E.S.pts.length - 1];
  return { x: p[0], y: p[1], dir: [0, -1], pose: 'stand', fl: pf, stair: st.E.S, up: st.up };
}
// gå mot målet (med trappor emellan). Ger true medan figuren går. onFl körs när figuren har bytt våning.
function inneMove(B, P, T, step, onFl) {
  P.fl = P.fl | 0;
  if (P.climb) {
    const C = P.climb, H = B.H || WALL_H;
    let st = step * .55;
    while (st > 0 && C.i < C.pts.length) {
      const [nx, ny, nz] = C.pts[C.i], [px, py, pz] = C.pts[C.i - 1], dx = nx - P.x, dy = ny - P.y, dist = Math.hypot(dx, dy), seg = Math.hypot(nx - px, ny - py) || 1;
      if (dist <= st) { P.x = nx; P.y = ny; P.cz = nz; st -= dist; C.i++; if (dist > .001) P.dir = [dx / dist, dy / dist]; }
      else { P.x += dx / dist * st; P.y += dy / dist * st; P.dir = [dx / dist, dy / dist]; P.cz = pz + (nz - pz) * (1 - (dist - st) / seg); st = 0; }
    }
    if (C.i >= C.pts.length) { P.climb = null; P.cz = 0; if (C.up) P.fl = C.S.f + 1; P.tk = null; if (onFl) onFl(P.fl); }
    return true;
  }
  const Gl = inneGoal(B, P, T), tk = Gl.x.toFixed(2) + ',' + Gl.y.toFixed(2) + ',' + P.fl;
  if (P.tk !== tk) { P.tk = tk; P.path = innePath(B, P.x, P.y, Gl, P.fl); }
  const walking = inneStep(P, step);
  if (!walking && Gl.stair) {       // framme vid trappan: gå upp eller ner
    const S = Gl.stair, pts = Gl.up ? S.pts : S.pts.slice().reverse();
    P.climb = { S, pts, i: 1, up: Gl.up }; P.x = pts[0][0]; P.y = pts[0][1]; P.cz = pts[0][2];
    if (!Gl.up) { P.fl = S.f; if (onFl) onFl(P.fl); }
    return true;
  }
  return walking;
}
// våningsväljaren för byggnaden där den valda figuren är (Botten, Våning 2, Våning 3)
function bldSetView(B, f) {
  const d = f - bldView(B); BLD.view[B.ref.id] = f; INNE.flKey = null; if (!d) return;
  const H = B.H || WALL_H; R.cam.y -= d * H; if (R.camT) R.camT.y -= d * H;
  if (typeof cityC !== 'undefined') cityC.prims = null;
}
function bldFlBar() {
  const s = selSim(), B = s && inneHere(s) ? inneB(s.trip.p) : null;
  const show = !!(B && B.flNames && UI.mode === 'live' && !(typeof GFX !== 'undefined' && GFX.fp)), key = show ? B.ref.id + '|' + bldView(B) : '';
  if (key === INNE.flKey) return; INNE.flKey = key;
  let el = document.getElementById('bldfl');
  if (!el) { el = document.createElement('div'); el.id = 'bldfl'; document.body.appendChild(el); }
  el.hidden = !show; if (!show) return;
  const v = bldView(B);
  el.innerHTML = B.flNames.map((n, f) => `<button data-bf="${f}" class="${f === v ? 'on' : ''}">${esc(n)}</button>`).join('');
  el.querySelectorAll('[data-bf]').forEach(b => b.onclick = () => { bldSetView(B, +b.dataset.bf); sfx('click'); });
}
const INNE_NPC_ANIM = { klubb: n => Math.sin(n.id + R.time * .2) > -.4 ? 'dance' : 'talk', bibliotek: () => 'read', gym: () => 'dance', park: n => n.stage === 'barn' ? 'dance' : 'talk' };

// ---- rita i stan ---------------------------------------------------------------------------------------
function innePrims(list) {
  const seen = new Set(), dt = Math.min(.1, R.time - (INNE.t || R.time)); INNE.t = R.time;
  const speed = 1.6 * Math.max(1, Math.min(3, Math.sqrt(gameRate() || 1)));
  const drawn = new Set(), nseen = new Set(); INNE.npc = INNE.npc || new Map();
  for (const s of hh()) {
    if (!inneHere(s)) continue;
    const V = s.trip, B = inneB(V.p); if (!B) continue;
    seen.add(s.id);
    if (typeof gqOutside === 'function' && gqOutside(s)) { INNE.pos.delete(s.id); continue; }   // grannuppdrag ute (grannhjalp.js)
    let P = INNE.pos.get(s.id);
    if (!P || P.p !== V.p) { const d = inneDoor(B); P = { p: V.p, x: d.x, y: d.y + d.dir[1] * .5, fl: 0, dir: [0, -1] }; INNE.pos.set(s.id, P); if (B.flNames && s === selSim()) bldSetView(B, 0); }
    const T = inneTarget(s, B), F = bldView(B), H = B.H || WALL_H;
    // den valda figuren byter våning: våningsväljaren följer med
    const walking = inneMove(B, P, T, speed * dt, fl => { if (B.flNames && s === selSim() && !(typeof GFX !== 'undefined' && GFX.fp)) bldSetView(B, fl); });
    const zl = (P.fl | 0) === F ? F * H + (P.cz || 0) : null;
    if (INNE.follow === s.id && zl != null) inneCam(P.x, P.y, zl);
    const D = V.act ? (V.act.startsWith('soc:') ? CSOC[V.act.slice(4)] : CACTS[V.act]) : null;
    const anim = walking ? 'walk' : D ? (D.anim === 'walk' ? null : D.anim || 'talk') : null;
    const pose = walking ? 'stand' : T.pose, dir = (walking ? P.dir : T.dir) || [0, -1];
    Object.assign(P, { pose, anim, fdir: dir, z: pose === 'sit' ? T.z || 20 : 0 });     // till 3D-vyn
    if (zl != null) inneFig(list, s, P.x, P.y, pose, anim, dir, s.emo, true, T.z, zl);   // bara de som är på våningen man tittar på
    // folket där familjen är
    if (drawn.has(V.p)) continue; drawn.add(V.p);
    const pk = placeKey(V.p);
    for (const id of V.ppl || []) {
      const n = npcById(id); if (!n) continue;
      const q = innePlaceNpc(B, id, V), soc = V.target === id && V.act && V.act.startsWith('soc:'), nk = V.p + '|' + id, qk = q.x.toFixed(2) + ',' + q.y.toFixed(2);
      let N = INNE.npc.get(nk); nseen.add(nk);
      if (!N) { N = { x: q.x, y: q.y, path: [], dir: q.dir, fl: q.fl | 0 }; INNE.npc.set(nk, N); }      // står redan på plats när man kommer
      const nw = inneMove(B, N, q, speed * .7 * dt);
      const an = nw ? 'walk' : soc ? (V.act === 'soc:dansa_med' ? 'dance' : 'talk') : q.pose === 'sit' ? (D && D.all ? D.anim : 'talk') : (INNE_NPC_ANIM[pk] || (() => 'talk'))(n);
      const npose = nw ? 'stand' : q.pose, ndir = (nw ? N.dir : soc ? [P.x - q.x, P.y - q.y] : q.dir) || [0, 1];
      Object.assign(N, { id, p: V.p, pose: npose, anim: an, fdir: ndir, z: npose === 'sit' ? q.z || 20 : 0 });
      if ((N.fl | 0) === F) inneFig(list, n, N.x, N.y, npose, an, ndir, 'glad', false, q.z, F * H + (N.cz || 0));
    }
  }
  for (const id of INNE.pos.keys()) if (!seen.has(id)) INNE.pos.delete(id);
  bldFlBar();
  for (const k of INNE.npc.keys()) if (!nseen.has(k)) INNE.npc.delete(k);
}
function inneFig(list, s, x, y, pose, anim, dir, emo, fam, sz, zl = 0) {
  const S = STAGES[s.stage] ? STAGES[s.stage].s : 1, z0 = (pose === 'sit' ? sz || 20 : 0) + zl;
  const fake = { ...s, pose, anim, dir, carry: null, bub: null, crying: false, sleepUntil: 0, emo: emo || 'glad', gx: 0, gy: 0 };
  list.push({ x0: x - .15, x1: x + .15, y0: y - .15, y1: y + .15, z0, z1: z0 + FIG.H * S, ref: { k: 'deco' }, draw: c => {
    const [sx, sy] = iso(x, y, z0); drawSim(c, fake, sx, sy, S);
    if (fam && typeof famTag === 'function') famTag(c, x, y, z0 + FIG.H * S + 22, s.id);
  } });
}
// kameran följer figuren (tills man själv drar i kartan)
function inneCam(x, y, zl = 0) {
  const el = $('#venue'); if (!el || el.hidden || (typeof GFX !== 'undefined' && GFX.fp)) return;
  const inl = el.classList.contains('inline'), bx = inl ? el.querySelector('.vbox').getBoundingClientRect() : { width: 0, height: 0 }, z = R.cam.z, side = innerWidth > 620;
  const [px, py] = iso(x, y, 30 + zl), tx = px + (inl && side ? (bx.width + 16) / 2 / z : 0), ty = py + (inl && !side ? (bx.height + 16) / 2 / z : 0);
  if (Math.hypot(tx - R.cam.x, ty - R.cam.y) * z > 40) R.camT = { x: tx, y: ty };
}
// möbeln man tryckte på i en byggnad där någon i familjen är
function inneHit(sx, sy) {
  const px = (sx - R.cw / 2) / R.cam.z + R.cam.x, py = (sy - R.ch / 2) / R.cam.z + R.cam.y;
  for (let i = R.drawn.length - 1; i >= 0; i--) {
    const p = R.drawn[i]; if (!p.bob || !p.ref) continue;
    const who = hh().filter(s => inneHere(s) && s.trip.p === p.ref.id); if (!who.length) continue;
    const pts = []; for (const x of [p.x0, p.x1]) for (const y of [p.y0, p.y1]) for (const z of [p.z0, p.z1]) pts.push(iso(x, y, z));
    if (inHull(pts, px, py)) { const sel = selSim(); return { o: p.bob, s: who.includes(sel) ? sel : who[0] }; }
  }
  return null;
}
function inneMenu(s, o, sx, sy) {
  const V = s.trip, D = OBJ[o.t], items = [], pick = { t: o.t, x: o.x, y: o.y, fl: o.fl | 0 };
  for (const id of Object.keys(CACTS)) {
    if (!actOK(s, id, V)) continue;
    const ok = inneWant(id).includes(o.t) || (id === 'trana' && (D.it || []).includes('trana')); if (!ok) continue;
    const A0 = CACTS[id], poor = A0.cost && G.money < A0.cost;
    items.push({ n: A0.n, e: A0.e, sub: (A0.cost ? kr(A0.cost) + ' · ' : '') + A0.dur + ' min', dis: V.leaving || poor, fn: () => { startAct(s, id); V.pick = pick; } });
  }
  if (!V.leaving) items.push({ n: 'Gå hit', e: '🚶', fn: () => { V.pick = pick; V.idle = -3; sfx('click'); } });
  showMenu(sx, sy, `${s.name}: ${D.n}`, items);
}
// var figuren är just nu (för kameran)
function innePos(s) { const P = INNE.pos.get(s.id); if (P) return [P.x, P.y]; const B = s.trip && inneB(s.trip.p); return B ? [B.x + B.w / 2, B.y + B.d / 2] : null; }

{
  // ny aktivitet: glöm den valda möbeln (menyn ovan sätter den igen)
  const _sa = startAct;
  startAct = function (s) { if (s && s.trip) s.trip.pick = null; return _sa.apply(this, arguments); };
  const _tap = tapAt;
  tapAt = function (sx, sy) {
    if (G && UI.mode === 'live' && !(typeof GFX !== 'undefined' && GFX.fp)) { const h = inneHit(sx, sy); if (h) { inneMenu(h.s, h.o, sx, sy); return; } }
    return _tap.apply(this, arguments);
  };
  // drar man själv i kartan slutar kameran följa
  addEventListener('pointerdown', e => { if (e.target && e.target.id === 'cv') INNE.down = [e.clientX, e.clientY]; }, true);
  addEventListener('pointermove', e => { if (INNE.down && e.buttons && Math.hypot(e.clientX - INNE.down[0], e.clientY - INNE.down[1]) > 10) INNE.follow = null; }, true);
  addEventListener('pointerup', () => { INNE.down = null; }, true);
  const _vc = venueClose;
  venueClose = function () { INNE.follow = null; return _vc.apply(this, arguments); };
  const _np = neighborPrims;
  neighborPrims = function (list) { _np.apply(this, arguments); try { innePrims(list); } catch (e) { console.warn('inne', e); } };
  // platsens meny som en panel bredvid byggnaden, och kameran åker dit
  const _vo = venueOpen;
  venueOpen = function (id) {
    _vo.apply(this, arguments);
    const el = $('#venue'), s = simById(id); if (!el || !s) return;
    el.classList.add('inline'); INNE.follow = id;
    const p = innePos(s);
    if (p && !(typeof GFX !== 'undefined' && GFX.fp)) {
      if (R.cam.z < .8) R.cam.z = .9;
      // figuren hamnar mitt i den del av skärmen som panelen inte täcker
      const [px, py] = iso(p[0], p[1], 30), bx = el.querySelector('.vbox').getBoundingClientRect(), z = R.cam.z, side = innerWidth > 620;
      R.follow = null; R.camT = { x: px + (side ? (bx.width + 16) / 2 / z : 0), y: py + (side ? 0 : (bx.height + 16) / 2 / z) };
    }
    if (!$('#v-scene')) { $('#v-x').insertAdjacentHTML('beforebegin', '<button id="v-scene" title="Visa som eget fönster">🎬</button>'); $('#v-scene').onclick = () => { el.classList.toggle('inline'); }; }
  };
}
