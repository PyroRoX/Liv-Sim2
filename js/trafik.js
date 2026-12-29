/* Liv_Sim 2 – trafiken i stan: varje fordon har egen fart, håller avstånd till bilen framför,
   stannar vid rödljus och kör bara ut i en korsning när ingen tvärgående trafik är där.
   Bilar blinkar och svänger höger eller vänster, fotgängare väntar på grön gubbe och bilarna
   lämnar företräde vid övergångsställena. Bussar, sopbil, postbil och plogbil kör i samma flöde.
   I mörkret lyser trafikljus, strålkastare och bromsljus. */
'use strict';

const TR = { cars: [], peds: [], init: 0, nid: 0 };
// körbanor: en per riktning på varje gata (hemgatan sköts av hemmets egna bilar)
// (ordningen på de sju första är kvar sedan förut: TRAFFIC.road pekar på dem)
const TR_ROADS = [...RX.slice(0, 4).map(r => ({ v: 1, r })), { v: 0, r: RY[0] }, { v: 0, r: RY[2] }, { v: 0, r: RY[3] }, ...RX.slice(4).map(r => ({ v: 1, r })), { v: 0, r: RY[4] }];
// trafikljus i korsningarna i stan; i villaområdet, längs ringvägarna och på hemgatan är det väjningsplikt
const TR_SIGRX = RX.slice(0, 4), TR_SIGRY = [RY[0], RY[2], RY[3]], trSigAt = (rx, ry) => TR_SIGRX.includes(rx) && TR_SIGRY.includes(ry);
const TR_SIG = TR_SIGRX.flatMap(rx => TR_SIGRY.map(ry => ({ rx, ry, id: rx + ',' + ry })));
// gatunätet är slutet: de lodräta gatorna går mellan Norra och Södra gatan, de vågräta mellan ringvägarna.
// Där en gata slutar (T-korsning eller hörn) måste man svänga, och ingen kör ut ur stan.
const TR_LANES = TR_ROADS.flatMap(G0 => [1, -1].map(dir => ({ v: G0.v, r: G0.r, dir, c: G0.r + ((dir > 0) === !G0.v ? 3 : 1), a: G0.v ? RY_MIN : RX_MIN, b: G0.v ? RY_MAX + 4 : RX_MAX + 4 })));
// fortsätter gatan åt det hållet från korsningen X?
const trCont = (v, dir, X) => v ? (dir < 0 ? X.ry > RY_MIN : X.ry < RY_MAX) : (dir < 0 ? X.rx > RX_MIN : X.rx < RX_MAX);
const trLane = (v, r, dir) => TR_LANES.find(L => L.v === v && L.r === r && L.dir === dir);
// korsningar längs varje körbana, i färdriktningen. sig = har trafikljus
for (const L of TR_LANES) {
  L.xs = (L.v ? RY.map(ry => ({ rx: L.r, ry, b0: ry })) : RX.map(rx => ({ rx, ry: L.r, b0: rx })))
    .map(X => { const d = L.dir, b1 = X.b0 + 4; return { ...X, id: X.rx + ',' + X.ry, sig: trSigAt(X.rx, X.ry), home: X.ry === RY[1], stopS: d > 0 ? X.b0 - 1.15 : -(b1 + 1.15), entS: d > 0 ? X.b0 : -b1, exitS: d > 0 ? b1 : -X.b0 }; })
    .sort((p, q) => p.stopS - q.stopS);
}
// högersväng: öster → söder → väster → norr → öster (högertrafik, +y är "söder")
function trRight(L, X) {
  const v = L.v ? 0 : 1, dir = L.v ? -L.dir : L.dir, r = v ? X.rx : X.ry;
  if ((!v && r === RY[1]) || !trCont(v, dir, X)) return null;   // hemgatan, eller T-korsning där gatan inte fortsätter
  return trLane(v, r, dir);
}
// vänstersväng: öster → norr → väster → söder → öster
function trLeft(L, X) {
  const v = L.v ? 0 : 1, dir = L.v ? L.dir : -L.dir, r = v ? X.rx : X.ry;
  if ((!v && r === RY[1]) || !trCont(v, dir, X)) return null;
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
const cwIn = L => L.v ? (L.dir > 0 ? 'N' : 'S') : (L.dir > 0 ? 'W' : 'E');
const cwOut = L => L.v ? (L.dir > 0 ? 'S' : 'N') : (L.dir > 0 ? 'E' : 'W');
// går eller väntar någon på övergångsstället? (väntande räknas bara när gubben är grön)
function trPedsOn(xid, cw, waiting) {
  for (const p of TR.peds) if (p.xid === xid && p.cw === cw && (p.st === 'cross' || (waiting && p.st === 'wait' && p.sig && trWalk(p.rx, p.ry, TR_CW[cw].ax) === 'g'))) return true;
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
  car: { hl: 1.7, z: 56 }, ambulans: { hl: 2.3, z: 100 }, buss: { hl: 3.0, z: 64, sp: 2.2 },
  sopbil: { hl: 2.85, z: 110, sp: 1.8 }, skolbuss: { hl: 3.15, z: 110, sp: 2.2 }, post: { hl: 1.8, z: 84, sp: 2.4 }, glassbil: { hl: 2.0, z: 84, sp: 1.6 }, plog: { hl: 2.85, z: 110, sp: 2.6 }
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
  const K = TR_KIND[kind] || TR_KIND.car, hl = opt.hl || K.hl, d = L.dir;
  // ingen kör in i stan från kanten längre: nya fordon dyker upp på en sträcka mellan korsningarna som inte syns
  if (opt.p == null) { const q = trOffPos(L, hl); if (q == null) return null; opt = { ...opt, p: q, fresh: 1 }; }
  let p = opt.p;
  const s = p * d;
  if (TR.cars.some(o => o.L === L && Math.abs(trS(o) - s) < o.hl + hl + 1.5)) return null;
  if (opt.p != null && L.xs.some(X => s + hl > X.stopS - .5 && s - hl < X.exitS + 1.5)) return null;
  const car = { id: ++TR.nid, kind, L, p, hl: opt.hl || hl, z: K.z, fam: opt.fam, route: opt.route, routeStops: opt.routeStops, vmax: opt.sp || K.sp || 2.6, v: (opt.sp || K.sp || 2.6) * (opt.fresh ? .6 : .8), age: 0, bdir: opt.bdir, col: opt.col, siren: opt.siren, tpl: opt.tpl, svc: opt.svc, turn: {}, wait: 0, dwell: 0, stops: opt.stops || [] };
  TR.cars.push(car); return car;
}
// syns punkten (x, y) på skärmen? (utan skärm räknas allt som utanför)
function trOff(x, y, m = 120) {
  if (!R.cw || typeof worldToScreen !== 'function') return true;
  const [sx, sy] = worldToScreen(x, y, 0); return sx < -m || sy < -m || sx > R.cw + m || sy > R.ch + m;
}
const trXY = c => c.L.v ? [c.L.c, c.p] : [c.p, c.L.c];
// en plats längs körbanan, mellan två korsningar, som inte syns på skärmen
// (oftast en bit utanför skärmkanten, så att det blir trafik där man tittar och inte bara långt bort)
function trOffPos(L, hl) {
  let near = null; if (R.cw && typeof screenToWorld === 'function') { const [wx, wy] = screenToWorld(R.cw / 2, R.ch / 2); near = L.v ? wy : wx; }
  for (let k = 0; k < 14; k++) {
    const p = near != null && k < 9 ? clamp(near + (Math.random() - .5) * 90, L.a + 4, L.b - 4) : L.a + 4 + Math.random() * (L.b - L.a - 8), s = p * L.dir;
    if (L.xs.some(X => s + hl > X.stopS - .5 && s - hl < X.exitS + 1.5)) continue;
    if (trOff(L.v ? L.c : p, L.v ? p : L.c)) return p;
  }
  return null;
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
      if (car.route && X.id in car.route) { const w = car.route[X.id], nl = w === 'R' ? trRight(L, X) : w === 'L' ? trLeft(L, X) : null; car.turn[X.id] = nl; car.blink = nl ? w : null; }
      else {
        const r = car.kind === 'car' && !car.siren ? Math.random() : 1, nl = r < .2 ? trRight(L, X) : r < .34 ? trLeft(L, X) : null;
        car.turn[X.id] = nl; car.blink = nl ? (r < .2 ? 'R' : 'L') : null;
      }
      // gatan tar slut här (T-korsning eller hörn): sväng åt det håll där det finns en gata
      if (!car.turn[X.id] && !trCont(L.v, L.dir, X)) {
        const R0 = Math.random() < .5, a = R0 ? trRight(L, X) : trLeft(L, X), b = R0 ? trLeft(L, X) : trRight(L, X);
        car.turn[X.id] = a || b; car.blink = a ? (R0 ? 'R' : 'L') : (R0 ? 'L' : 'R');
      }
    }
    let go = true;
    if (X.sig && !car.siren) { const st = trLight(X.rx, X.ry, L.v); if (st === 'r') go = false; else if (st === 'y' && X.stopS - front > car.v * car.v / 12 + .2) go = false; }
    if (go && trCrossBusy(car, X)) go = false;
    // lämna företräde åt fotgängare
    if (go && (trPedsOn(X.id, cwIn(L), car.turn[X.id]) || trPedsOn(X.id, cwOut(car.turn[X.id] || L), !!car.turn[X.id]) || (car.turn[X.id] && 'NSWE'.split('').some(k => trPedsOn(X.id, k))))) go = false;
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
      if (Math.abs(st - s) < .06) { car.stops.shift(); car.dwell = car.kind === 'buss' ? 5 : car.kind === 'sopbil' ? 3 : car.kind === 'glassbil' ? 8 : 2.2; car.v = 0; car.atStop = car.kind === 'buss' ? st * L.dir : null; return; }
      limit = Math.min(limit, st + car.hl);
    }
  }
  car.atStop = null;
  const dist = limit - front, safe = Math.sqrt(2 * 6 * Math.max(0, dist - .02));
  car.v = Math.max(0, Math.min(car.v + 3 * dt, vcap, safe));
  let ns = Math.min(s + car.v * dt, limit - car.hl);
  if (ns < s) ns = s;
  car.wait = car.v < .05 ? car.wait + dt : 0;
  // högersväng när mitten når den nya körbanan (tw: svängen fortsätter en bit in på den nya körbanan, vehTurn i fordonfx.js)
  for (const X of L.xs) {
    const nl = car.turn[X.id]; if (!nl) continue;
    const ts = nl.c * L.dir;
    if (s < ts && ns >= ts && front > X.stopS) { car.tw = { from: L.v ? [0, L.dir] : [L.dir, 0], p0: L.c, L: nl }; car.turn[X.id] = null; car.L = nl; car.p = L.c; car.turn = {}; car.blink = null; car.v = Math.min(car.v, 1.4); if (car.routeStops && car.routeStops[nl.v + ',' + nl.r + ',' + nl.dir]) car.stops = car.routeStops[nl.v + ',' + nl.r + ',' + nl.dir].slice(); return; }
  }
  car.p = ns * L.dir;
}

function trafficStep(dc) {
  const h = hourOf(), tl = trafficLevel(), wd = weekday() >= 1 && weekday() <= 5;
  if (!TR.init) {
    TR.init = 1;
    // bussarna går i slinga, två åt varje håll
    const bl = [trLane(0, RY[2], 1), trLane(0, RY[2], -1)];
    for (const L of bl) for (const f of [.25, .7]) {
      const d = L.dir, s = (d > 0 ? L.a : -L.b) + f * (L.b - L.a), stops = trBusStops(L).filter(x => x > s);
      for (let k = 0; k < 8 && !trSpawn('buss', L, { p: (s + k) * d, ...trBusOpt(d), stops }); k++);
    }
    // stan är redan full av bilar när man kommer dit
    for (const [ti, T] of TRAFFIC.entries()) {
      if (!T.siren && hash(ti, 13) > tl) continue;
      for (let k = 0; k < 12; k++) { const L = pick(TR_LANES); if (trSpawn(T.c === 'ambulans' ? 'ambulans' : 'car', L, { p: (L.a + 4 + Math.random() * (L.b - L.a - 8)), sp: T.sp * 2, col: T.c, siren: T.siren, tpl: ti })) break; }
    }
  }
  if (dc <= 0) return;
  // nya fordon dyker upp där det inte syns
  const have = new Set(TR.cars.map(c => c.tpl));
  for (const [ti, T] of TRAFFIC.entries()) {
    if (have.has(ti) || (!T.siren && hash(ti, 13) > tl)) continue;
    if (Math.random() > dc * .15) continue;
    const pref = T.road < 6 ? TR_LANES.filter(L => L.v === TR_ROADS[T.road].v && L.r === TR_ROADS[T.road].r) : TR_LANES;
    trSpawn(T.c === 'ambulans' ? 'ambulans' : 'car', pick(Math.random() < .5 ? pref : TR_LANES), { sp: T.sp * 2, col: T.c, siren: T.siren, tpl: ti });
  }
  const svc = k => TR.cars.some(c => c.svc === k);
  const busN = TR.cars.filter(c => c.svc === 'buss');
  for (const d of [1, -1]) if (busN.filter(c => c.bdir === d).length < 2) { const L = trLane(0, RY[2], d); trSpawn('buss', L, { ...trBusOpt(d), stops: trBusStops(L) }); }
  if (wd && h >= 6 && h < 10 && !svc('sopbil')) { const L = trLane(1, RX[2], 1); trSpawn('sopbil', L, { svc: 'sopbil', stops: trStops(L, 9, 2.4) }); }
  if (wd && h >= 9 && h < 16 && !svc('post')) { const L = trLane(0, RY[0], -1); trSpawn('post', L, { svc: 'post', stops: trStops(L, 8, 1.8) }); }
  if (iceTour() && !svc('glassbil')) { const c = trSpawn('glassbil', trLane(0, RY[2], 1), iceTourOpt()); if (c) c.stops = c.stops.filter(x => x > trS(c) + c.hl); }
  iceTourJingle();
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
  trSpawnPeds(dc); famTick(); famFollow();
  for (let i = TR.cars.length - 1; i >= 0; i--) {
    const c = TR.cars[i], L = c.L, end = L.dir > 0 ? L.b : -L.a; c.age += dc;
    // fast i en låsning (sällsynt), eller klar med sin tur och utom synhåll: då åker den ut ur stan
    if (trRear(c) > end || c.wait > 120 || (trDone(c, h, wd, tl) && trOff(...trXY(c)))) { if (c.wait > 120) TR.vanish = (TR.vanish || 0) + 1; TR.cars.splice(i, 1); }
  }
}
// bussen kör en slinga runt stan: längs gatan vid skolan (RY[2]), upp längs ringvägen, tillbaka längs RY[0] och ner igen
function trBusOpt(d) {
  const w = d > 0 ? 'L' : 'R', route = {}, routeStops = {};
  for (const rx of [RX_MIN, RX_MAX]) for (const ry of [RY[0], RY[2]]) route[rx + ',' + ry] = w;
  for (const dd of [1, -1]) routeStops['0,' + RY[2] + ',' + dd] = trBusStops(trLane(0, RY[2], dd));
  return { svc: 'buss', bdir: d, route, routeStops };
}
// glassbilen kör bussens slinga runt stan på sommaren, onsdag och lördag kväll (inte i regn), och stannar och säljer längs gatorna
const iceTour = () => seasonOf()[0] === 'sommar' && (weekday() === 2 || weekday() === 5) && hourOf() >= 17 && hourOf() < 20 && G.weather !== 'regn';
function iceTourOpt() {
  const o = trBusOpt(1); o.svc = 'glassbil'; delete o.bdir; o.routeStops = {};
  for (const ry of [RY[0], RY[2]]) for (const d of [1, -1]) o.routeStops['0,' + ry + ',' + d] = trStops(trLane(0, ry, d), 14, 2);
  o.stops = o.routeStops['0,' + RY[2] + ',1'].slice(); return o;
}
// melodin spelas när glassbilen syns: när den stannar och var 30:e sekund medan den kör
function iceTourJingle() {
  const c = TR.cars.find(o => o.svc === 'glassbil'); if (!c || trOff(...trXY(c)) || typeof jingle !== 'function') return;
  const now = performance.now(), stop = c.dwell > 7.5 && now - (TR.jt || 0) > 10000;
  if (stop || now - (TR.jt || 0) > 30000) { TR.jt = now; jingle(); }
}
// har fordonet gjort sitt i stan? (då försvinner det nästa gång det inte syns, och ett nytt kan komma)
function trDone(c, h, wd, tl) {
  if (c.svc === 'buss') return false;
  if (c.svc === 'glassbil') return !iceTour();
  if (c.svc === 'sopbil') return !(wd && h >= 6 && h < 10);
  if (c.svc === 'post') return !(wd && h >= 9 && h < 16);
  if (c.svc) return G.weather !== 'sno';
  if (c.fam) return c.age > 25;
  if (c.tpl != null) { const T = TRAFFIC[c.tpl]; return (!T || (!T.siren && hash(c.tpl, 13) > tl)) || c.age > 240; }
  return c.age > 30;
}

// ---- fotgängare -----------------------------------------------------------------------------------------
// en fotgängare går en lista med punkter; steg med cw är övergångsställen där man väntar på grön gubbe
// trafikljusens stolpar står i trottoarhörnets yttre hörn, så att de som väntar på grön gubbe inte står i dem
const TR_POLE = .85, TR_POLES = (rx, ry) => [[rx - TR_POLE, ry + 4 + TR_POLE, 0], [rx + 4 + TR_POLE, ry - TR_POLE, 0], [rx - TR_POLE, ry - TR_POLE, 1], [rx + 4 + TR_POLE, ry + 4 + TR_POLE, 1]];
const TR_COLS = RX.flatMap(r => [r - .5, r + 4.5]).sort((a, b) => a - b), TR_ROWS = RY.flatMap(r => [r - .5, r + 4.5]).sort((a, b) => a - b);
// en sträcka längs en trottoar, med övergångsställen där den korsar en gata
function trLeg(out, ax, x0, y0, x1, y1) {
  const d = ax === 'x' ? Math.sign(x1 - x0) : Math.sign(y1 - y0); if (!d) return;
  const a0 = ax === 'x' ? x0 : y0, a1 = ax === 'x' ? x1 : y1, c = ax === 'x' ? y0 : x0, lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  const spans = (ax === 'x' ? RX : RY).filter(r => r > lo && r + 4 < hi).sort((p, q) => (p - q) * d);
  for (const r of spans) {
    let X, cw;
    if (ax === 'x') { const ry = RY.find(q => q - .5 === c) ?? RY.find(q => q + 4.5 === c); cw = RY.includes(c + .5) ? 'N' : 'S'; X = { rx: r, ry }; }
    else { const rx = RX.find(q => q - .5 === c) ?? RX.find(q => q + 4.5 === c); cw = RX.includes(c + .5) ? 'W' : 'E'; X = { rx, ry: r }; }
    const k1 = d > 0 ? r - .45 : r + 4.45, k2 = d > 0 ? r + 4.45 : r - .45, P = k => ax === 'x' ? { x: k, y: c } : { x: c, y: k };
    out.push(P(k1));
    if (X.rx != null && X.ry != null) out.push({ ...P(k2), cw: { xid: X.rx + ',' + X.ry, rx: X.rx, ry: X.ry, cw, sig: trSigAt(X.rx, X.ry) } }); else out.push(P(k2));
  }
  out.push(ax === 'x' ? { x: x1, y: c } : { x: c, y: y1 });
}
// väg från (ax, ay) via trottoarraden yA, en tvärgata och raden yB till (bx, by)
function trRoute(ax, ay, yA, bx, by, yB) {
  const out = [];
  if (Math.abs(ay - yA) > .01) out.push({ x: ax, y: yA });
  if (Math.abs(yA - yB) < .01) trLeg(out, 'x', ax, yA, bx, yA);
  else {
    const between = TR_COLS.filter(x => x >= Math.min(ax, bx) - .01 && x <= Math.max(ax, bx) + .01);
    const xc = (between.length ? between : TR_COLS).reduce((b, x) => Math.abs(x - bx) < Math.abs(b - bx) ? x : b);
    trLeg(out, 'x', ax, yA, xc, yA); trLeg(out, 'y', xc, yA, xc, yB); trLeg(out, 'x', xc, yB, bx, yB);
  }
  if (Math.abs(by - yB) > .01) out.push({ x: bx, y: by });
  return out;
}
const trPathLen = (x, y, steps) => { let L = 0; for (const S of steps) { L += Math.hypot(S.x - x, S.y - y); x = S.x; y = S.y; } return L; };
// närmar sig någon bil ett övergångsställe utan trafikljus?
function trCarNear(X, cw) {
  const v = TR_CW[cw].ax === 'y' ? 0 : 1;
  for (const o of TR.cars) {
    if (o.L.v !== v) continue; const OX = o.L.xs.find(Y => Y.id === X.rx + ',' + X.ry); if (!OX) continue;
    const g = OX.stopS - trFront(o); if (g > -.1 && g < 6 && o.v > .3) return true;
  }
  if (X.ry === RY[1] && typeof CARS !== 'undefined' && CARS.some(c => c.x > X.rx - 7 && c.x < X.rx + 7)) return true;
  return false;
}
function trSpawnPeds(dc) {
  if (typeof crowd !== 'function' || typeof pedPool !== 'function') return;
  const want = Math.round(18 * crowd()), pool = pedPool();
  if (!pool.length || TR.peds.filter(p => !p.fam && !p.rut).length >= want || Math.random() > dc * 2) return;
  // mest vid korsningen närmast mitten av skärmen
  let X = pick(TR_SIG);
  if (Math.random() < .45 && R.cw) { const [wx, wy] = screenToWorld(R.cw / 2, R.ch / 2); X = TR_SIG.reduce((b, q) => Math.hypot(q.rx + 2 - wx, q.ry + 2 - wy) < Math.hypot(b.rx + 2 - wx, b.ry + 2 - wy) ? q : b); }
  const cw = pick(['W', 'E', 'N', 'S']), C = TR_CW[cw], d = Math.random() < .5 ? 1 : -1, [s0, s1] = C.span(X), c = C.at(X) + (Math.random() - .5) * .5;
  const c1 = (d > 0 ? s0 - .45 : s1 + .45) - d * Math.random() * .3, c2 = d > 0 ? s1 + .45 : s0 - .45, st = c1 - d * (3 + Math.random() * 2), end = c2 + d * 3.5;
  const P = k => C.ax === 'y' ? { x: c, y: k } : { x: k, y: c }, n = pick(pool), p0 = P(st);
  TR.peds.push({ id: ++TR.nid, x: p0.x, y: p0.y, k: 0, steps: [P(c1), { ...P(c2), cw: { xid: X.id, rx: X.rx, ry: X.ry, cw, sig: true } }, P(end)], st: 'walk', sp: .45 + Math.random() * .2, n: n.id, born: cityT, fadeOut: 1, dx: C.ax === 'x' ? d : 0, dy: C.ax === 'y' ? d : 0 });
}
// de som väntar vid ett övergångsställe ställer sig på var sin plats (bredvid och bakom varandra), inte i varandra eller i stolpen
const TR_Q = [[.3, 0], [-.2, 0], [.3, .55], [-.25, 1], [.3, 1.1], [-.25, 1.55]], TR_IN = { W: 1, E: -1, N: 1, S: -1 };
function trQueue(p, W0, S) {
  const C = TR_CW[W0.cw], X = { rx: W0.rx, ry: W0.ry }, [s0, s1] = C.span(X), al = C.ax === 'y' ? 'y' : 'x', lat = al === 'y' ? 'x' : 'y', d = Math.sign(S[al] - p[al]) || 1;
  const taken = new Set(TR.peds.filter(q => q !== p && q.st === 'wait' && q.xid === W0.xid && q.cw === W0.cw && q.qd === d).map(q => q.qs));
  let i = 0; while (taken.has(i) && i < TR_Q.length - 1) i++;
  const [l, b] = TR_Q[i]; p.qs = i; p.qd = d;
  p[lat] = C.at(X) + TR_IN[W0.cw] * l; p[al] = (d > 0 ? s0 - .45 : s1 + .45) - d * b;
}
function trStepPed(p, dt) {
  const S = p.steps[p.k]; if (!S) { p.gone = 1; return; }
  if (S.cw && p.st !== 'cross') {
    const W0 = S.cw; p.st = 'wait'; p.xid = W0.xid; p.cw = W0.cw; p.rx = W0.rx; p.ry = W0.ry; p.sig = W0.sig;
    if (p.qk !== p.k) { p.qk = p.k; trQueue(p, W0, S); }
    const X = { rx: W0.rx, ry: W0.ry, id: W0.xid };
    if ((W0.sig && trWalk(W0.rx, W0.ry, TR_CW[W0.cw].ax) !== 'g') || trCarsCross(X, W0.cw) || (!W0.sig && trCarNear(X, W0.cw))) return;
    p.st = 'cross';
  }
  const dx = S.x - p.x, dy = S.y - p.y, L = Math.hypot(dx, dy), step = (p.st === 'cross' ? Math.max(.95, p.sp * 1.8) : p.sp) * dt;
  if (L > 1e-6) { p.dx = dx / L; p.dy = dy / L; }
  if (L <= step) { p.x = S.x; p.y = S.y; p.k++; p.st = 'walk'; p.xid = p.cw = null; if (p.k >= p.steps.length) p.gone = 1; return; }
  p.x += dx / L * step; p.y += dy / L * step;
}
// avståndet kvar till slutet
const trPedLeft = p => trPathLen(p.x, p.y, p.steps.slice(p.k));

// ---- familjen ute i stan -------------------------------------------------------------------------------
// var man går in: platsens framsida, eller grannens ytterdörr
function famDest(pk) {
  if (!pk) return null;
  if (pk.startsWith('hus:')) {
    const slot = city().homes[pk.slice(4)], L = HOME_SLOTS[slot]; if (!L) return null;
    // fram till gången som leder till ytterdörren
    const h = typeof famOf === 'function' ? famOf(pk.slice(4)) : null, x = h ? homeFront(homeGeo(h)) : (L.x0 + L.x1) / 2;
    if (L.face > 0) { const row = TR_ROWS.find(r => r >= L.y1 - .01); return { x, y: L.y1 - .4, row }; }
    const row = [...TR_ROWS].reverse().find(r => r <= L.y0 + .01); return { x, y: L.y0 + .4, row };
  }
  const P = PLACES[pk]; if (!P) return null;
  const fy = P.y + P.d, row = TR_ROWS.find(r => r >= fy - .01) ?? TR_ROWS[TR_ROWS.length - 1];
  // mot byggnadens dörr på framsidan om den finns
  const B = typeof bldAll === 'function' ? bldAll().find(q => q.id === pk && q.walls !== false) : null, D = B && (B.doors || []).find(d => d.side === 's');
  return { x: D ? B.x + D.at : P.x + P.w / 2, y: fy + .4, row };
}
const HOME_ROW = SIDEWALK + .5;
function famWalker(s, out, dest) {
  const D = dest || famDest(s.trip && s.trip.p); if (!D) return null;
  const hx = D.x < W / 2 ? .5 : W - .5;
  const steps = out ? trRoute(hx, HOME_ROW, HOME_ROW, D.x, D.y, D.row) : trRoute(D.x, D.y, D.row, hx, HOME_ROW, HOME_ROW);
  const p0 = out ? { x: hx, y: HOME_ROW } : { x: D.x, y: D.y };
  const p = { id: ++TR.nid, x: p0.x, y: p0.y, k: 0, steps, st: 'walk', sp: s.stage === 'barn' ? .55 : .62, fam: s.id, out, born: cityT, fadeOut: out ? 1 : 0, dx: 0, dy: 1 };
  TR.peds.push(p); return p;
}
// ställ den som är på väg hem så långt fram att den hinner hem lagom till att figuren dyker upp vid tomten
function famTrim(p, dist) {
  let x = p.x, y = p.y, left = trPathLen(x, y, p.steps) - dist;
  for (let k = 0; k < p.steps.length && left > 0; k++) {
    const S = p.steps[k], L = Math.hypot(S.x - x, S.y - y);
    if (L <= left || S.cw) { left -= L; x = S.x; y = S.y; p.k = k + 1; continue; }
    x += (S.x - x) * left / L; y += (S.y - y) * left / L; p.k = k; left = 0;
  }
  p.x = x; p.y = y; p.born = cityT - 2;
}
function famTick() {
  if (typeof hh !== 'function') return;
  for (const s of hh()) {
    const V = s.trip;
    if (s.state !== 'away' || s.awayKind !== 'stad' || !V) continue;
    if (!V.wOut) { V.wOut = 1; if (G.t - (s.awayStart || G.t) < 30) famWalker(s, true); }
    if (V.leaving && !V.wHome) {
      V.wHome = 1; TR.peds = TR.peds.filter(p => p.fam !== s.id);
      const p = famWalker(s, false);
      if (p) { const rate = gameRate() || 1, per = Math.min(3, Math.sqrt(rate)) / rate, dist = Math.max(3, ((s.awayUntil || G.t) - G.t) * per * p.sp); famTrim(p, dist); }
    }
  }
  // de som har kommit hem eller fram försvinner
  TR.peds = TR.peds.filter(p => { if (!p.fam) return true; const s = simById(p.fam); return s && s.state === 'away' && s.awayKind === 'stad'; });
}
// bilar och skolbuss från hemgatan kör vidare ut i stan
const TR_HOME = { v: 0, r: RY[1], dir: 1, c: RY[1] + 3, a: W + 4, b: RX_MAX + 4, priv: 1 };
TR_HOME.xs = RX.filter(rx => rx >= W + 6).sort((a, b) => a - b).map(rx => ({ rx, ry: RY[1], b0: rx, id: rx + ',' + RY[1], sig: false, home: true, stopS: rx - 1.15, entS: rx, exitS: rx + 4 }));
if (typeof VEH !== 'undefined') VEH.skolbuss = { len: 2.5, w: .7, h: 60, col: '#f6c02a', win: 1, label: 'SKOLA' };
function trHandoff(c) {
  const T = typeof TRUCKS !== 'undefined' && TRUCKS[c.c];
  if (c.kind === 'bus') return trSpawn('skolbuss', TR_HOME, { p: c.x, sp: 2.2, fam: c.sim, route: { [RX[3] + ',' + RY[1]]: 'R', [RX[3] + ',' + RY[2]]: 'R' }, routeStops: { ['0,' + RY[2] + ',-1']: [-(SKOLHUS.x + SKOLHUS.w / 2)] } });
  return trSpawn(c.c === 'ambulans' ? 'ambulans' : 'car', TR_HOME, { p: c.x, sp: 2.6, col: c.c, siren: c.siren, fam: c.sim, hl: T ? T.len : undefined });
}
{
  const _tc = tickCars;
  tickCars = function () {
    const before = CARS.slice(); _tc.apply(this, arguments);
    for (const c of before) if (!CARS.includes(c) && c.x > W + 5) { try { trHandoff(c); } catch (e) { console.warn(e); } }
  };
}
// namnskylt över familjen
function famTag(c, x, y, z, id) {
  const s = simById(id); if (!s || s.role !== 'hh') return;
  sign(c, x, y, z, s.name, '#fff', G.sel === id ? '#e2553f' : '#2f8fd6', 9);
}
// trycker man på någon som är borta följer kameran efter
{
  const _ss = selectSim;
  selectSim = function (id, center) {
    _ss.apply(this, arguments);
    const s = simById(id); if (!s || s.state !== 'away') return;
    const p = TR.peds.find(q => q.fam === id), car = TR.cars.find(q => q.fam === id);
    if (p) { const [px, py] = iso(p.x, p.y, 30); R.camT = { x: px, y: py }; R.follow = { ped: p.id }; }
    else if (car) { const L = car.L, [px, py] = iso(L.v ? L.c : car.p, L.v ? car.p : L.c, 30); R.camT = { x: px, y: py }; R.follow = { car: car.id }; }
  };
}
function famFollow() {
  const F = R.follow; if (!F) return;
  const p = F.ped && TR.peds.find(q => q.id === F.ped), car = F.car && TR.cars.find(q => q.id === F.car);
  if (!p && !car) { R.follow = null; return; }
  const [px, py] = p ? iso(p.x, p.y, 30) : iso(car.L.v ? car.L.c : car.p, car.L.v ? car.p : car.L.c, 30);
  R.camT = { x: px, y: py };
}

// ---- ritning --------------------------------------------------------------------------------------------
function trafficPrims(list) {
  const ref = { k: 'deco' };
  for (const car of TR.cars) {
    const L = car.L, v = L.v, d = L.dir, x = v ? L.c : car.p, y = v ? car.p : L.c, hl = car.hl, hw = car.kind === 'buss' || car.kind === 'skolbuss' || car.kind === 'sopbil' || car.kind === 'plog' ? .85 : .75;
    P1(list, ref, x - (v ? hw : hl), y - (v ? hl : hw), x + (v ? hw : hl), y + (v ? hl : hw), car.z, c => {
      car.dk = typeof vehTurnKey === 'function' ? vehTurnKey(car) : null; // diagonal sprite mitt i en sväng
      if (car.kind === 'car' || car.kind === 'ambulans') carDraw(c, x, y, !!v, car.col, d < 0, car.siren, { car, dk: car.dk });
      else vehDraw(c, x, y, v, d, car.kind, car);
      if (car.fam) famTag(c, x, y, car.z + 18, car.fam);
      if (typeof CAR_LAMPS !== 'undefined') { // egna lampor från modellen
        const LB = (car.kind === 'car' || car.kind === 'ambulans') && !CAR_SPRITES[car.col] && typeof carLackFor === 'function' ? carLackFor(car.col) : null;
        if (CAR_LAMPS[LB ? LB.kropp : car.kind === 'car' ? car.col : car.kind]) return;
      }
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
  for (const { rx, ry } of TR_SIG) {
    for (const [px, py, v] of TR_POLES(rx, ry)) {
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
      const x = p.x, y = p.y, moving = p.st !== 'wait';
      if (p.fam) {
        const s = simById(p.fam); if (!s) continue;
        const S = STAGES[s.stage].s, fade = p.fadeOut ? Math.max(0, Math.min(1, trPedLeft(p) / 1.2)) : 1;
        const fake = { ...s, pose: 'stand', anim: moving ? 'walk' : null, dir: [p.dx || 0, p.dy || 1], carry: null, bub: null, crying: false, sleepUntil: 0 };
        P1(list, ref, x - .25, y - .25, x + .25, y + .25, FIG.H * S + 30, c => { c.save(); c.globalAlpha = fade; const [sx, sy] = iso(x, y, 0); drawSim(c, fake, sx, sy, S); if (rain) umbrella(c, x, y, '#e2553f', FIG.H * S + 6); famTag(c, x, y, FIG.H * S + 26, s.id); c.restore(); });
        continue;
      }
      const n = rutVem(p.n); if (!n) continue;
      const fade = Math.max(0, Math.min(1, (cityT - p.born) / 1.5, p.fadeOut ? trPedLeft(p) / 1.2 : 1));
      P1(list, ref, x - .25, y - .25, x + .25, y + .25, 44, c => {
        c.save(); c.globalAlpha = fade;
        const sc = n.stage === 'barn' ? 1.35 : n.stage === 'tonaring' ? 1.65 : 1.9;
        person(c, x, y, n.id, moving ? rt * (p.st === 'cross' ? 1.4 : 1) : 0, { s: sc, walk: moving ? 1 : 0, dir: [p.dx || 0, p.dy || 1], ...lookCol(n) });
        if (rain && hash(n.id, 4) < .8) umbrella(c, x, y, ['#e2553f', '#3fa7d6', '#f6d04d', '#3b3b48'][n.id % 4], 37.5 * sc + 6);   // över huvudet (figurgata.js: 37 * sc högt)
        pedAdd(x, y, 14 * sc, n, p.rut || '');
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
      for (const { rx, ry } of TR_SIG) for (const [px, py, v] of TR_POLES(rx, ry)) {
        const st = trLight(rx, ry, v); spot(px + .14, py + .14, st === 'r' ? 61 : st === 'y' ? 56 : 51, 34, LC[st], .55);
        spot(px, py, 0, 26, LC[st], .25);   // skenet på asfalten
        const w = trWalk(rx, ry, v ? 'y' : 'x'); if (w !== 'f' || Math.sin(R.time * 10) > 0) spot(px + .11, py + .11, 33, 14, w === 'r' ? LC.r : LC.g, .45);
      }
      for (const car of TR.cars) {
        const L = car.L, v = L.v, dd = L.dir, x = v ? L.c : car.p, y = v ? car.p : L.c, hl = car.hl;
        const Ls = typeof CAR_LAMPS !== 'undefined' && CAR_LAMPS[car.kind] && CAR_LAMPS[car.kind][(dd < 0 ? 'n' : 'p') + (v ? 'y' : 'x')];
        if (Ls) { // skenet från modellens egna lampor
          const st = vehLampState(car), [bx, by] = worldToScreen(x, y, 0), LC2 = { head: '255,240,185', tail: '255,40,30', brake: '255,40,30', bl: '255,163,26', br: '255,163,26', roof: '255,180,60' };
          spot(v ? x : x + dd * (hl + 1.6), v ? y + dd * (hl + 1.6) : y, 2, 46, '255,240,185', .32); // halvljuset på asfalten
          for (const [k, dx, dy, r] of Ls) {
            if (!vehLampOn(k, st) || !LC2[k]) continue;
            const strong = k === 'brake' || k === 'bl' || k === 'br' || (k === 'tail' && st.brake), rr = (strong ? 9 : k === 'head' ? 8 : 5) * z, sx = bx + dx * z, sy = by + dy * z;
            const g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(${LC2[k]},${(strong ? .7 : .5) * a})`); g.addColorStop(1, `rgba(${LC2[k]},0)`);
            c.fillStyle = g; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
          }
          continue;
        }
        const fx = v ? x : x + dd * (hl + 1.6), fy = v ? y + dd * (hl + 1.6) : y;
        spot(fx, fy, 2, 46, '255,240,185', .32);
        if (car.v < car.vmax * .5) spot(v ? x : x - dd * hl, v ? y - dd * hl : y, 14, 20, '255,40,30', .5);
        if (car.blink && Math.sin(R.time * 11) > 0) spot(x, y, 18, 16, '255,163,26', .4);
        if (car.siren && car.col === 'polis' && typeof vehLampState === 'function') { // polisen: blått sken i takt med blåljusen, vitt vid blixtljusen
          const st = vehLampState({ siren: 1, pol: 1 }); if (st.bL || st.bR) spot(x, y, 52, 62, '70,120,255', .5); if (st.fl) spot(x, y, 52, 44, '255,255,255', .3);
        } else if (car.siren) spot(x, y, 70, 60, Math.sin(R.time * 8) > 0 ? '255,60,60' : '70,120,255', .4);
      }
    } catch (e) { console.warn(e); }
  };
}
// bussen som står vid en hållplats just nu (för de som väntar där)
function trBusAt(st) { const b = TR.cars.find(c => c.svc === 'buss' && c.L.dir === st.d && (c.atStop === st.x || (c.dwell > 0 && Math.abs(c.p - st.x) < .2))); return b ? { left: Math.max(0, b.dwell / 5) } : null; }
