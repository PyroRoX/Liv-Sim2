/* Liv_Sim 2 – trafiken i stan: varje fordon har egen fart, håller avstånd till bilen framför,
   stannar vid rödljus och kör bara ut i en korsning när ingen tvärgående trafik är där.
   Vanliga bilar svänger ibland höger. Bussar, sopbil, postbil och plogbil kör i samma flöde. */
'use strict';

const TR = { cars: [], init: 0, nid: 0, busT: 0 };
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
// trafikljusen: lodräta gatan grönt, gult, allrött, sedan vågräta gatan
const TL_CYC = 26;
function trLight(rx, ry, v) {
  const u = ((cityT + hash(rx * 3, ry * 7) * TL_CYC) % TL_CYC + TL_CYC) % TL_CYC;
  if (v) return u < 10 ? 'g' : u < 12 ? 'y' : 'r';
  return u >= 13 && u < 23 ? 'g' : u >= 23 && u < 25 ? 'y' : 'r';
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
      if (t) { const nl = t, ts = nl.c * L.dir; vcap = Math.min(vcap, Math.sqrt(1.3 * 1.3 + 2 * 4 * Math.max(0, ts - s))); }
      continue;
    }
    if (X.stopS - front > 14) break;
    if (!(X.id in car.turn)) { const nl = car.kind === 'car' && !car.siren && Math.random() < .28 ? trRight(L, X) : null; car.turn[X.id] = nl; }
    let go = true;
    if (X.sig && !car.siren) { const st = trLight(X.rx, X.ry, L.v); if (st === 'r') go = false; else if (st === 'y' && X.stopS - front > car.v * car.v / 12 + .2) go = false; }
    if (go && trCrossBusy(car, X)) go = false;
    // kör inte ut i korsningen om det inte finns plats på andra sidan
    if (go && ld && !car.turn[X.id] && trRear(ld) < X.exitS + 1 + 2 * car.hl + .4 && ld.v < 1) go = false;
    if (go && car.turn[X.id]) { const nl = car.turn[X.id], ns = L.c * nl.dir; if (TR.cars.some(o => o.L === nl && Math.abs(trS(o) - ns) < o.hl + car.hl + 1)) go = false; }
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
    if (s < ts && ns >= ts && front > X.stopS) { car.turn[X.id] = null; car.L = nl; car.p = L.c; car.turn = {}; car.v = Math.min(car.v, 1.4); return; }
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
  }
  for (let i = TR.cars.length - 1; i >= 0; i--) {
    const c = TR.cars[i], L = c.L, end = L.dir > 0 ? L.b : -L.a;
    // ut ur stan, eller (i sällsynta fall) fast i en låsning
    if (trRear(c) > end || c.wait > 120) TR.cars.splice(i, 1);
  }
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
      });
    }
  }
}
// bussen som står vid en hållplats just nu (för de som väntar där)
function trBusAt(st) { const b = TR.cars.find(c => c.svc === 'buss' && c.L.dir === st.d && (c.atStop === st.x || (c.dwell > 0 && Math.abs(c.p - st.x) < .2))); return b ? { left: Math.max(0, b.dwell / 5) } : null; }
