/* Liv_Sim 2 – trafiken i stan: varje fordon har egen fart, håller avstånd till bilen framför,
   stannar vid rödljus och kör bara ut i en korsning när ingen tvärgående trafik är där.
   Bilar blinkar och svänger höger eller vänster, fotgängare väntar på grön gubbe och bilarna
   lämnar företräde vid övergångsställena. Bussar, sopbil, postbil och plogbil kör i samma flöde.
   I mörkret lyser trafikljus, strålkastare och bromsljus. */
'use strict';

const TR = { cars: [], peds: [], init: 0, nid: 0 };
// körbanor: en per riktning på varje gata (hemgatan sköts av hemmets egna bilar)
const TR_ROADS = [...RX.map(r => ({ v: 1, r })), { v: 0, r: RY[0] }, { v: 0, r: RY[2] }];
const TR_LANES = TR_ROADS.flatMap(G0 => [1, -1].map(dir => ({ v: G0.v, r: G0.r, dir, c: G0.r + ((dir > 0) === !G0.v ? 3 : 1), a: G0.v ? GY0 : GX0, b: G0.v ? GY1 : GX1 })));
const trLane = (v, r, dir) => TR_LANES.find(L => L.v === v && L.r === r && L.dir === dir);
// korsningar längs varje körbana, i färdriktningen. sig = har trafikljus
for (const L of TR_LANES) {
  L.xs = (L.v ? RY.map(ry => ({ rx: L.r, ry, b0: ry })) : RX.map(rx => ({ rx, ry: L.r, b0: rx })))
    .map(X => { const d = L.dir, b1 = X.b0 + 4; return { ...X, id: X.rx + ',' + X.ry, sig: X.ry !== RY[1], home: X.ry === RY[1], stopS: d > 0 ? X.b0 - 1.15 : -(b1 + 1.15), entS: d > 0 ? X.b0 : -b1, exitS: d > 0 ? b1 : -X.b0 }; })
    .sort((p, q) => p.stopS - q.stopS);
}
// högersväng: öster → söder → väster → norr → öster (högertrafik, +y är "söder")
function trRight(L, X) {
  const v = L.v ? 0 : 1, dir = L.v ? -L.dir : L.dir, r = v ? X.rx : X.ry;
  if (!v && r === RY[1]) return null;
  return trLane(v, r, dir);
}
// vänstersväng: öster → norr → väster → söder → öster
function trLeft(L, X) {
  const v = L.v ? 0 : 1, dir = L.v ? L.dir : -L.dir, r = v ? X.rx : X.ry;
  if (!v && r === RY[1]) return null;
  return trLane(v, r, dir);
}
// trafikljusen: lodräta gatan grönt, gult, allrött, sedan vågräta gatan
const TL_CYC = 30;
const trU = (rx, ry) => ((cityT + hash(rx * 3, ry * 7) * TL_CYC) % TL_CYC + TL_CYC) % TL_CYC;
function trLight(rx, ry, v) {
  const u = trU(rx, ry);
  if (v) return u < 12 ? 'g' : u < 14 ? 'y' : 'r';
  return u >= 15 && u < 27 ? 'g' : u >= 27 && u < 29 ? 'y' : 'r';
}
// gubben för den som går längs ax ('y' = över den vågräta gatan): g = grön, f = blinkar, r = röd
function trWalk(rx, ry, ax) {
  const u = trU(rx, ry);
  if (ax === 'y') return u < 4 ? 'g' : u < 7 ? 'f' : 'r';
  return u >= 15 && u < 19 ? 'g' : u >= 19 && u < 22 ? 'f' : 'r';
}
// övergångsställena runt en korsning: W/E går man över den vågräta gatan, N/S över den lodräta
const TR_CW = {
  W: { ax: 'y', at: X => X.rx - .5, span: X => [X.ry, X.ry + 4] }, E: { ax: 'y', at: X => X.rx + 4.5, span: X => [X.ry, X.ry + 4] },
  N: { ax: 'x', at: X => X.ry - .5, span: X => [X.rx, X.rx + 4] }, S: { ax: 'x', at: X => X.ry + 4.5, span: X => [X.rx, X.rx + 4] }
};
const TR_SIG = RX.flatMap(rx => [RY[0], RY[2]].map(ry => ({ rx, ry, id: rx + ',' + ry })));
const cwIn = L => L.v ? (L.dir > 0 ? 'N' : 'S') : (L.dir > 0 ? 'W' : 'E');
const cwOut = L => L.v ? (L.dir > 0 ? 'S' : 'N') : (L.dir > 0 ? 'E' : 'W');
// går eller väntar någon på övergångsstället? (väntande räknas bara när gubben är grön)
function trPedsOn(xid, cw, waiting) {
  for (const p of TR.peds) if (p.xid === xid && p.cw === cw && (p.st === 'cross' || (waiting && p.st === 'wait' && trWalk(p.rx, p.ry, TR_CW[cw].ax) === 'g'))) return true;
  return false;
}
const trBox = c => { const L = c.L, x = L.v ? L.c : c.p, y = L.v ? c.p : L.c, hw = .7; return L.v ? [x - hw, y - c.hl, x + hw, y + c.hl] : [x - c.hl, y - hw, x + c.hl, y + hw]; };
// kör någon bil över övergångsstället nu eller strax?
function trCarsCross(X, cw) {
  const C = TR_CW[cw], a = C.at(X), [s0, s1] = C.span(X), rc = C.ax === 'y' ? [a - .5, s0, a + .5, s1] : [s0, a - .5, s1, a + .5];
  for (const o of TR.cars) {
    const B = trBox(o); if (B[0] < rc[2] && rc[0] < B[2] && B[1] < rc[3] && rc[1] < B[3]) return true;
    const OX = o.L.xs.find(Y => Y.id === X.id); if (!OX || !trInZone(o, OX)) continue;
    const t = o.turn[OX.id];
    if (t || cwOut(o.L) === cw) return true;
    if (trRear(o) < OX.entS && cwIn(o.L) === cw) return true;
  }
  return false;
}
const TR_KIND = {
  car: { hl: 1.7, z: 56 }, ambulans: { hl: 2.4, z: 90 }, buss: { hl: 2.8, z: 64, sp: 2.2 },
  sopbil: { hl: 2.4, z: 60, sp: 1.8 }, post: { hl: 1.8, z: 48, sp: 2.4 }, plog: { hl: 2.4, z: 52, sp: 2.6 }
};
// fler vanliga bilar än förut nu när de inte krockar
for (let i = 0; i < 10; i++) TRAFFIC.push({ road: (i * 3) % 6, sp: .9 + hash(i, 21) * .7, dir: i % 2 ? -1 : 1, c: ['#e2553f', '#3fa7d6', '#f2a541', '#5fbf6f', '#a05bd6', '#f4f1ea', '#3b3b48', '#f6d02a', 'taxi', '#8fd3c7'][i] });

const trS = car => car.p * car.L.dir;
const trFront = car => trS(car) + car.hl, trRear = car => trS(car) - car.hl;
function trInZone(car, X) { return trFront(car) > X.stopS + .05 && trRear(car) < X.exitS; }
// är korsningen upptagen av tvärgående trafik?
function trCrossBusy(car, X) {
  // en bil som svänger höger tar plats åt båda hållen medan den är i korsningen
  const myTurn = !!car.turn[X.id];
  for (const o of TR.cars) {
    if (o === car) continue;
    const OX = o.L.xs.find(Y => Y.id === X.id); if (!OX || !trInZone(o, OX)) continue;
    if (o.L.v !== car.L.v || o.turn[OX.id] || (myTurn && o.L !== car.L)) return true;
  }
  // vänstersväng: vänta på lucka i mötande trafik
  // har man väntat länge kör man fram i korsningen, och då får mötande vänta
  if (myTurn && car.wait < 5 && car.turn[X.id] === trLeft(car.L, X)) {
    const opp = trLane(car.L.v, car.L.r, -car.L.dir);
    for (const o of TR.cars) { if (o.L !== opp || o.v < .4) continue; const OX = opp.xs.find(Y => Y.id === X.id); const g = OX.stopS - trFront(o); if (g > -.1 && g < 6) return true; }
  }
  // hemgatan: hemmets bilar har företräde
  if (X.home && typeof CARS !== 'undefined') for (const c of CARS) { const hl = (typeof TRUCKS !== 'undefined' && TRUCKS[c.c] ? TRUCKS[c.c].len : 1.7) + 1; if (c.x + hl > X.rx - 1 && c.x - hl - 4 < X.rx + 5) return true; }
  return false;
}
function trLeader(car) {
  let best = null, bs = Infinity; const s = trS(car);
  for (const o of TR.cars) { if (o === car || o.L !== car.L) continue; const so = trS(o); if (so > s && so < bs) { bs = so; best = o; } }
  return best;
}
function trSpawn(kind, L, opt = {}) {
  const K = TR_KIND[kind] || TR_KIND.car, hl = K.hl, d = L.dir, startS = d > 0 ? L.a + hl : -(L.b - hl);
  let p = opt.p != null ? opt.p : startS * d;
  const s = p * d;
  if (TR.cars.some(o => o.L === L && Math.abs(trS(o) - s) < o.hl + hl + 1.5)) return null;
  if (opt.p != null && L.xs.some(X => s + hl > X.stopS - .5 && s - hl < X.exitS + 1.5)) return null;
  const car = { id: ++TR.nid, kind, L, p, hl, z: K.z, vmax: opt.sp || K.sp || 2.6, v: opt.p != null ? (opt.sp || K.sp || 2.6) * .8 : 1.2, col: opt.col, siren: opt.siren, tpl: opt.tpl, svc: opt.svc, turn: {}, wait: 0, dwell: 0, stops: opt.stops || [] };
  TR.cars.push(car); return car;
}
// hållplatser och stopp längs körbanan (mitten av fordonet), utanför korsningarna
function trStops(L, every, hl) {
  const out = [], d = L.dir, s0 = d > 0 ? L.a : -L.b, s1 = d > 0 ? L.b : -L.a;
  for (let s = s0 + every; s < s1 - 4; s += every) if (!L.xs.some(X => s + hl > X.stopS - .3 && s - hl < X.exitS + 1.3)) out.push(s);
  return out;
}
function trBusStops(L) { return (typeof BUS !== 'undefined' ? BUS.stops : []).filter(st => st.d === L.dir).map(st => st.x * L.dir).sort((a, b) => a - b); }

function trStepCar(car, dt) {
  const L = car.L, s = trS(car), front = s + car.hl, rear = s - car.hl;
  let limit = Infinity, vcap = car.vmax;
  const ld = trLeader(car);
  if (ld) limit = trRear(ld) - .55;
  // nästa korsning som vi inte har kört in i än
  for (const X of L.xs) {
    if (X.exitS <= rear) continue;
    if (front > X.stopS + .05) {
      // inne i korsningen: håll farten nere om vi ska svänga
      const t = car.turn[X.id];
      if (t) {
        const nl = t, ts = nl.c * L.dir; vcap = Math.min(vcap, Math.sqrt(1.3 * 1.3 + 2 * 4 * Math.max(0, ts - s)));
        if (s < ts && 'NSWE'.split('').some(k => trPedsOn(X.id, k))) limit = Math.min(limit, ts - .02 + car.hl);
      }
      continue;
    }
    if (X.stopS - front > 14) break;
    if (!(X.id in car.turn)) {
      const r = car.kind === 'car' && !car.siren ? Math.random() : 1, nl = r < .2 ? trRight(L, X) : r < .34 ? trLeft(L, X) : null;
      car.turn[X.id] = nl; car.blink = nl ? (r < .2 ? 'R' : 'L') : null;
    }
    let go = true;
    if (X.sig && !car.siren) { const st = trLight(X.rx, X.ry, L.v); if (st === 'r') go = false; else if (st === 'y' && X.stopS - front > car.v * car.v / 12 + .2) go = false; }
    if (go && trCrossBusy(car, X)) go = false;
    // lämna företräde åt fotgängare
    if (go && X.sig && (trPedsOn(X.id, cwIn(L), car.turn[X.id]) || trPedsOn(X.id, cwOut(car.turn[X.id] || L), !!car.turn[X.id]) || (car.turn[X.id] && 'NSWE'.split('').some(k => trPedsOn(X.id, k))))) go = false;
    // kör inte ut i korsningen om det inte finns plats på andra sidan
    if (go && ld && !car.turn[X.id] && trRear(ld) < X.exitS + 1 + 2 * car.hl + .4 && (ld.v < 1.5 || ld.dwell > 0)) go = false;
    if (go && car.turn[X.id]) { const nl = car.turn[X.id], ns = L.c * nl.dir; if (TR.cars.some(o => o.L === nl && trFront(o) > ns - car.hl - .3 && trRear(o) < ns + car.hl + .6)) go = false; }
    if (!go) limit = Math.min(limit, X.stopS);
    if (car.turn[X.id]) vcap = Math.min(vcap, Math.sqrt(1.3 * 1.3 + 2 * 4 * Math.max(0, X.entS - front)));
    break;
  }
  // bussar och servicebilar stannar vid sina stopp
  if (car.dwell > 0) { car.dwell -= dt; car.v = 0; return; }
  if (car.stops.length) {
    while (car.stops.length && car.stops[0] < s - .3) car.stops.shift();
    if (car.stops.length) {
      const st = car.stops[0];
      if (Math.abs(st - s) < .06) { car.stops.shift(); car.dwell = car.kind === 'buss' ? 5 : car.kind === 'sopbil' ? 3 : 2.2; car.v = 0; car.atStop = car.kind === 'buss' ? st * L.dir : null; return; }
      limit = Math.min(limit, st + car.hl);
    }
  }
  car.atStop = null;
  const dist = limit - front, safe = Math.sqrt(2 * 6 * Math.max(0, dist - .02));
  car.v = Math.max(0, Math.min(car.v + 3 * dt, vcap, safe));
  let ns = Math.min(s + car.v * dt, limit - car.hl);
  if (ns < s) ns = s;
  car.wait = car.v < .05 ? car.wait + dt : 0;
  // högersväng när mitten når den nya körbanan
  for (const X of L.xs) {
    const nl = car.turn[X.id]; if (!nl) continue;
    const ts = nl.c * L.dir;
    if (s < ts && ns >= ts && front > X.stopS) { car.turn[X.id] = null; car.L = nl; car.p = L.c; car.turn = {}; car.blink = null; car.v = Math.min(car.v, 1.4); return; }
  }
  car.p = ns * L.dir;
}

function trafficStep(dc) {
  const h = hourOf(), tl = trafficLevel(), wd = weekday() < 5;
  if (!TR.init) {
    TR.init = 1;
    // bussarna går i slinga, två åt varje håll
    const bl = [trLane(0, RY[2], 1), trLane(0, RY[2], -1)];
    for (const L of bl) for (const f of [.25, .7]) {
      const d = L.dir, s = (d > 0 ? L.a : -L.b) + f * (L.b - L.a), stops = trBusStops(L).filter(x => x > s);
      for (let k = 0; k < 8 && !trSpawn('buss', L, { p: (s + k) * d, svc: 'buss', stops }); k++);
    }
    // stan är redan full av bilar när man kommer dit
    for (const [ti, T] of TRAFFIC.entries()) {
      if (!T.siren && hash(ti, 13) > tl) continue;
      for (let k = 0; k < 12; k++) { const L = pick(TR_LANES); if (trSpawn(T.c === 'ambulans' ? 'ambulans' : 'car', L, { p: (L.a + 4 + Math.random() * (L.b - L.a - 8)), sp: T.sp * 2, col: T.c, siren: T.siren, tpl: ti })) break; }
    }
  }
  if (dc <= 0) return;
  // nya fordon kommer in i kanterna
  const have = new Set(TR.cars.map(c => c.tpl));
  for (const [ti, T] of TRAFFIC.entries()) {
    if (have.has(ti) || (!T.siren && hash(ti, 13) > tl)) continue;
    if (Math.random() > dc * .15) continue;
    const pref = T.road < 6 ? TR_LANES.filter(L => L.v === TR_ROADS[T.road].v && L.r === TR_ROADS[T.road].r) : TR_LANES;
    trSpawn(T.c === 'ambulans' ? 'ambulans' : 'car', pick(Math.random() < .5 ? pref : TR_LANES), { sp: T.sp * 2, col: T.c, siren: T.siren, tpl: ti });
  }
  const svc = k => TR.cars.some(c => c.svc === k);
  const busN = TR.cars.filter(c => c.svc === 'buss');
  for (const d of [1, -1]) if (busN.filter(c => c.L.dir === d).length < 2) { const L = trLane(0, RY[2], d); trSpawn('buss', L, { svc: 'buss', stops: trBusStops(L) }); }
  if (wd && h >= 6 && h < 10 && !svc('sopbil')) { const L = trLane(1, RX[2], 1); trSpawn('sopbil', L, { svc: 'sopbil', stops: trStops(L, 9, 2.4) }); }
  if (wd && h >= 9 && h < 16 && !svc('post')) { const L = trLane(0, RY[0], -1); trSpawn('post', L, { svc: 'post', stops: trStops(L, 8, 1.8) }); }
  if (G.weather === 'sno') for (const [v, r, d, k] of [[1, RX[1], -1, 'plog1'], [0, RY[2], 1, 'plog2']]) if (!svc(k)) trSpawn('plog', trLane(v, r, d), { svc: k });
  // flytta i små steg
  const n = Math.ceil(dc / .05), dt = dc / n;
  for (let i = 0; i < n; i++) {
    // de som ligger längst fram i varje körbana först, så kön rör sig samtidigt
    TR.cars.sort((p, q) => trS(q) - trS(p));
    for (const car of TR.cars) trStepCar(car, dt);
    for (const p of TR.peds) trStepPed(p, dt);
  }
  TR.peds = TR.peds.filter(p => !p.gone);
  trSpawnPeds(dc);
  for (let i = TR.cars.length - 1; i >= 0; i--) {
    const c = TR.cars[i], L = c.L, end = L.dir > 0 ? L.b : -L.a;
    // ut ur stan, eller (i sällsynta fall) fast i en låsning
    if (trRear(c) > end || c.wait > 120) { if (c.wait > 120) TR.vanish = (TR.vanish || 0) + 1; TR.cars.splice(i, 1); }
  }
}

// ---- fotgängare vid övergångsställena ------------------------------------------------------------------
function trSpawnPeds(dc) {
  if (typeof crowd !== 'function' || typeof pedPool !== 'function') return;
  const want = Math.round(18 * crowd()), pool = pedPool();
  if (!pool.length || TR.peds.length >= want || Math.random() > dc * 2) return;
  // mest vid korsningen närmast mitten av skärmen
  let X = pick(TR_SIG);
  if (Math.random() < .45 && R.cw) { const [wx, wy] = screenToWorld(R.cw / 2, R.ch / 2); X = TR_SIG.reduce((b, q) => Math.hypot(q.rx + 2 - wx, q.ry + 2 - wy) < Math.hypot(b.rx + 2 - wx, b.ry + 2 - wy) ? q : b); }
  const cw = pick(['W', 'E', 'N', 'S']), C = TR_CW[cw], d = Math.random() < .5 ? 1 : -1, [s0, s1] = C.span(X);
  const c1 = d > 0 ? s0 - .45 : s1 + .45, c2 = d > 0 ? s1 + .45 : s0 - .45, n = pick(pool);
  TR.peds.push({ id: ++TR.nid, xid: X.id, rx: X.rx, ry: X.ry, cw, ax: C.ax, c: C.at(X) + (Math.random() - .5) * .5, d, pos: c1 - d * (3 + Math.random() * 2), c1: c1 - d * Math.random() * .3, c2, end: c2 + d * 3.5, st: 'in', sp: .45 + Math.random() * .2, n: n.id, born: cityT });
}
function trStepPed(p, dt) {
  if (p.st === 'in') { p.pos += p.d * p.sp * dt; if ((p.pos - p.c1) * p.d >= 0) { p.pos = p.c1; p.st = 'wait'; p.since = cityT; } }
  else if (p.st === 'wait') { if (trWalk(p.rx, p.ry, p.ax) === 'g' && !trCarsCross({ rx: p.rx, ry: p.ry, id: p.xid }, p.cw)) p.st = 'cross'; }
  else if (p.st === 'cross') { p.pos += p.d * Math.max(.95, p.sp * 1.8) * dt; if ((p.pos - p.c2) * p.d >= 0) p.st = 'out'; }
  else { p.pos += p.d * p.sp * dt; if ((p.pos - p.end) * p.d >= 0) p.gone = 1; }
}

// ---- ritning --------------------------------------------------------------------------------------------
function trafficPrims(list) {
  const ref = { k: 'deco' };
  for (const car of TR.cars) {
    const L = car.L, v = L.v, d = L.dir, x = v ? L.c : car.p, y = v ? car.p : L.c, hl = car.hl, hw = car.kind === 'buss' ? .8 : .75;
    P1(list, ref, x - (v ? hw : hl), y - (v ? hl : hw), x + (v ? hw : hl), y + (v ? hl : hw), car.z, c => {
      if (car.kind === 'car' || car.kind === 'ambulans') carDraw(c, x, y, !!v, car.col, d < 0, car.siren);
      else vehDraw(c, x, y, v, d, car.kind);
      // bromsljus när bilen står still eller bromsar
      if (car.v < car.vmax * .5 && car.kind !== 'buss') {
        const rx = v ? x : x - d * (hl - .1), ry = v ? y - d * (hl - .1) : y;
        for (const o of [-.4, .4]) { const [sx, sy] = iso(rx + (v ? o : 0), ry + (v ? 0 : o), 16); c.beginPath(); c.arc(sx, sy, 2.2, 0, 7); c.fillStyle = '#ff3b30'; c.fill(); }
      }
      // blinkers fram och bak på den sida bilen ska svänga åt
      if (car.blink && Math.sin(R.time * 11) > 0) {
        const sd = car.blink === 'R' ? 1 : -1, ox = v ? -d * sd * .5 : 0, oy = v ? 0 : d * sd * .5;
        for (const f of [1, -1]) { const ax = v ? 0 : d * f * (hl - .1), ay = v ? d * f * (hl - .1) : 0, [sx, sy] = iso(x + ax + ox, y + ay + oy, 18); c.beginPath(); c.arc(sx, sy, 2.4, 0, 7); c.fillStyle = '#ffa31a'; c.fill(); }
      }
    });
  }
  // trafikljus i hörnen, ett för varje håll man kommer ifrån (på högra sidan före korsningen)
  for (const rx of RX) for (const ry of [RY[0], RY[2]]) {
    for (const [px, py, v] of [[rx - .55, ry + 4.55, 0], [rx + 4.55, ry - .55, 0], [rx - .55, ry - .55, 1], [rx + 4.55, ry + 4.55, 1]]) {
      P1(list, ref, px - .15, py - .15, px + .15, py + .15, 66, c => {
        const st = trLight(rx, ry, v);
        drawBox(c, px - .05, py - .05, 0, px + .05, py + .05, 48, '#5b5b66');
        drawBox(c, px - .13, py - .13, 46, px + .13, py + .13, 66, '#2a2a33');
        for (const [k, z, on] of [['r', 61, '#ff4b3e'], ['y', 56, '#ffc83a'], ['g', 51, '#4be36a']]) {
          const [sx, sy] = iso(px + .14, py + .14, z), lit = st === k;
          c.beginPath(); c.arc(sx, sy, 2.4, 0, 7); c.fillStyle = lit ? on : '#45454f'; c.fill();
          if (lit) { c.save(); c.globalAlpha = .35; c.beginPath(); c.arc(sx, sy, 5, 0, 7); c.fill(); c.restore(); }
        }
        // gubben för dem som går parallellt med bilarna som har det här ljuset
        const w = trWalk(rx, ry, v ? 'y' : 'x'), on = w === 'g' || (w === 'f' && Math.sin(R.time * 10) > 0);
        drawBox(c, px - .1, py - .1, 26, px + .1, py + .1, 40, '#2a2a33');
        const [gx, gy] = iso(px + .11, py + .11, 33), col = w === 'r' ? '#ff4b3e' : on ? '#4be36a' : '#45454f';
        c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 1.3;
        c.beginPath(); c.arc(gx, gy - 4, 1.4, 0, 7); c.fill();
        c.beginPath(); c.moveTo(gx, gy - 2.6); c.lineTo(gx, gy + 1.5); if (w === 'r') { c.moveTo(gx - 2, gy - 1.5); c.lineTo(gx + 2, gy - 1.5); c.moveTo(gx, gy + 1.5); c.lineTo(gx - 1, gy + 4.5); c.moveTo(gx, gy + 1.5); c.lineTo(gx + 1, gy + 4.5); } else { c.moveTo(gx - 2, gy); c.lineTo(gx + 2, gy - 2); c.moveTo(gx, gy + 1.5); c.lineTo(gx - 2, gy + 4.5); c.moveTo(gx, gy + 1.5); c.lineTo(gx + 2, gy + 4.5); } c.stroke();
      });
    }
  }
}
// fotgängarna
{
  const _tp = trafficPrims;
  trafficPrims = function (list) {
    _tp.apply(this, arguments);
    const ref = { k: 'deco' }, rt = R.time, rain = G.weather === 'regn';
    for (const p of TR.peds) {
      const n = typeof npcById === 'function' && npcById(p.n); if (!n) continue;
      const x = p.ax === 'x' ? p.pos : p.c, y = p.ax === 'x' ? p.c : p.pos, moving = p.st !== 'wait';
      const fade = Math.max(0, Math.min(1, (cityT - p.born) / 1.5, Math.abs(p.end - p.pos) / 1.2));
      P1(list, ref, x - .25, y - .25, x + .25, y + .25, 44, c => {
        c.save(); c.globalAlpha = fade;
        const sc = n.stage === 'barn' ? 1.35 : n.stage === 'tonaring' ? 1.65 : 1.9;
        person(c, x, y, n.id, moving ? rt * (p.st === 'cross' ? 1.4 : 1) : 0, { s: sc, walk: moving ? 1 : 0, ...lookCol(n) });
        if (rain && hash(n.id, 4) < .8) umbrella(c, x, y, ['#e2553f', '#3fa7d6', '#f6d04d', '#3b3b48'][n.id % 4], 30 * sc + 8);
        c.restore();
      });
    }
  };
}
// ljus i mörkret: trafikljus, gubbar, strålkastare och bromsljus
{
  const _cg = cityGlow;
  cityGlow = function (c, z, d) {
    _cg.apply(this, arguments);
    try {
      const a = d / .55;
      const spot = (x, y, zz, r, col, al, oy = 0) => {
        const [sx, sy0] = worldToScreen(x, y, zz), sy = sy0 + oy * z, rr = r * z; if (sx < -rr || sy < -rr || sx > R.cw + rr || sy > R.ch + rr) return;
        const g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(${col},${al * a})`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
      };
      const LC = { r: '255,70,60', y: '255,200,60', g: '80,240,110' };
      for (const { rx, ry } of TR_SIG) for (const [px, py, v] of [[rx - .55, ry + 4.55, 0], [rx + 4.55, ry - .55, 0], [rx - .55, ry - .55, 1], [rx + 4.55, ry + 4.55, 1]]) {
        const st = trLight(rx, ry, v); spot(px + .14, py + .14, st === 'r' ? 61 : st === 'y' ? 56 : 51, 34, LC[st], .55);
        spot(px, py, 0, 26, LC[st], .25);   // skenet på asfalten
        const w = trWalk(rx, ry, v ? 'y' : 'x'); if (w !== 'f' || Math.sin(R.time * 10) > 0) spot(px + .11, py + .11, 33, 14, w === 'r' ? LC.r : LC.g, .45);
      }
      for (const car of TR.cars) {
        const L = car.L, v = L.v, dd = L.dir, x = v ? L.c : car.p, y = v ? car.p : L.c, hl = car.hl;
        const fx = v ? x : x + dd * (hl + 1.6), fy = v ? y + dd * (hl + 1.6) : y;
        spot(fx, fy, 2, 46, '255,240,185', .32);
        if (car.v < car.vmax * .5) spot(v ? x : x - dd * hl, v ? y - dd * hl : y, 14, 20, '255,40,30', .5);
        if (car.blink && Math.sin(R.time * 11) > 0) spot(x, y, 18, 16, '255,163,26', .4);
        if (car.siren) spot(x, y, 70, 60, Math.sin(R.time * 8) > 0 ? '255,60,60' : '70,120,255', .4);
      }
    } catch (e) { console.warn(e); }
  };
}
// bussen som står vid en hållplats just nu (för de som väntar där)
function trBusAt(st) { const b = TR.cars.find(c => c.svc === 'buss' && c.L.dir === st.d && (c.atStop === st.x || (c.dwell > 0 && Math.abs(c.p - st.x) < .2))); return b ? { left: Math.max(0, b.dwell / 5) } : null; }
