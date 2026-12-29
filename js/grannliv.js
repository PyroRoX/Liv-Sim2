// ---- Grannliv: dygnsrytm, skolan, grannar på tomterna och folk som pratar med varandra ----

// ---- dygnsrytm per familj -------------------------------------------------------------------------------
const famSeed = h => homeStyle(h).seed;
function sched(seed, h) {
  const work = h ? h.members.some(n => isAdult(n) && n.stage !== 'aldre') : true;
  return { wake: 6 + (seed % 7) * .25, bed: 21.5 + (seed % 9) * .3, leave: 7.1 + (seed % 5) * .3, back: 16 + (seed % 6) * .35, work };
}
const workday = () => weekday(G.t) >= 1 && weekday(G.t) <= 5 && !holidayOf();
famLit = seed => { const S = sched(seed), h = hourOf(); return h >= S.wake && h < S.bed; };
// bilen backar ut på morgonen och kommer hem på eftermiddagen
carOff = (h, q) => {
  const S = sched(q.S.seed, h), hr = hourOf(), D = .25, far = q.L.y1 + 2.4 - (q.gy + q.gd + 1.9);
  if (!S.work || !workday()) return 0;
  if (hr >= S.leave - D && hr < S.leave) return (hr - (S.leave - D)) / D * far;
  if (hr >= S.leave && hr < S.back) return null;
  if (hr >= S.back && hr < S.back + D) return (1 - (hr - S.back) / D) * far;
  return 0;
};
const famAdultsHome = h => { const S = sched(famSeed(h), h), hr = hourOf(); return h.members.filter(n => isAdult(n) && !(S.work && workday() && hr >= S.leave && hr < S.back && n.stage !== 'aldre')); };
const famKidsHome = h => { const hr = hourOf(); return h.members.filter(n => (n.stage === 'barn' || n.stage === 'tonaring') && !(workday() && hr >= 7.5 && hr < 14.5) && hr < (n.stage === 'barn' ? 20 : 22)); };
const dryNow = () => G.weather === 'sol' || G.weather === 'moln';

// ---- skolan blir en riktig plats ----------------------------------------------------------------------------
PLACES.skola = { n: 'Skolan', e: '🏫', open: [7, 18], x: SKOLHUS.x, y: SKOLHUS.y, w: SKOLHUS.w, d: SKOLHUS.d, desc: 'Låg- och högstadiet med skolgård, basketkorgar och bibliotek.' };
ARROW_Z.skola = 190;
Object.assign(MOODLETS, {
  skolmote: { n: 'Bra utvecklingssamtal', v: 4, emo: 'glad', dur: 480 },
  skolavslut: { n: 'Skolavslutning!', v: 7, emo: 'glad', dur: 600 },
  volontar: { n: 'Hjälpte till i skolan', v: 4, emo: 'glad', dur: 360 }
});
Object.assign(CACTS, {
  skolgard: { n: 'Leka på skolgården', e: '🤸', dur: 40, at: ['skola'], eff: { noje: 1.1, energi: -.08, hygien: -.04 }, anim: 'dance', kidsOnly: 1, meet: .3 },
  basket: { n: 'Spela basket', e: '🏀', dur: 40, at: ['skola'], eff: { noje: .8, energi: -.12 }, anim: 'dance', skill: ['fitness', .9], meet: .2 },
  utv_samtal: { n: 'Utvecklingssamtal', e: '👩‍🏫', dur: 40, at: ['skola'], eff: { socialt: .2 }, anim: 'talk', adult: 1, hours: [15, 19], mood: 'skolmote',
    ok: () => workday() && hh().some(k => k.school),
    done: s => { const ks = hh().filter(k => k.school); for (const k of ks) k.school.perf = clamp(k.school.perf + 6, 0, 100); vlog(s, `Läraren berömde ${ks.map(k => k.name).join(' och ')}. Betygen går upp!`); } },
  volontar: { n: 'Hjälpa till i matsalen', e: '🍲', dur: 60, at: ['skola'], eff: { socialt: .4, noje: .2 }, anim: 'use', adult: 1, hours: [10, 14], skill: ['charm', .5], mood: 'volontar', meet: .3, ok: () => workday() },
  ev_skolavslut: { n: 'Se skolavslutningen', e: '🎓', dur: 45, at: ['skola'], eff: { noje: .9, socialt: .4 }, anim: 'talk', mood: 'skolavslut', meet: .3, ok: () => evNow('skolavslutning') },
  ev_lucia: { n: 'Se luciatåget', e: '🕯️', dur: 30, at: ['skola'], eff: { noje: .7, komfort: .6 }, anim: 'talk', mood: 'julstamning', meet: .2, ok: () => evNow('luciatag') }
});
Object.assign(CITY_EVENTS, {
  skolavslutning: { n: 'Skolavslutning', e: '🎓', p: 'skola', h: [9, 12], when: d => mOf(d) === 5 && dOf(d) >= 10 && dOf(d) <= 16 && wDay(d) === 5 },
  luciatag: { n: 'Luciatåg i skolan', e: '🕯️', p: 'skola', h: [7, 10], when: d => holidayKey(d) === '12-13' }
});
SCENE.skola = { floor: (x, y) => (x + y) % 2 ? '#d9c9a8' : '#cdbb98', wall: '#f4efe0', wall2: '#e8e0c8' };
SCENE_PROPS.skola = (c, t) => {
  winY(c, .8, 4.8, .01, 40, 80, '#2f5a3f'); const [bx, by] = iso(2.8, .02, 62); c.fillStyle = '#fff'; c.font = '10px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('2 + 3 = 5   ABC', bx, by);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const dx = 1.2 + i * 2.2, dy = 2.2 + j * 1.8; drawBox(c, dx, dy, 14, dx + 1, dy + .7, 17, '#b98a5b'); drawBox(c, dx + .45, dy + .3, 0, dx + .55, dy + .4, 14, '#9a9aa6'); }
  sign(c, 3, 0, 100, '🏫 Klassrum 3B', '#fff', '#4a4f7a', 10);
};

// ---- vägar och figurer ----------------------------------------------------------------------------------------
function along(pts, u) {
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let r = clamp(u, 0, 1) * tot; for (let i = 0; i < L.length; i++) { if (r <= L[i] || i === L.length - 1) { const f = L[i] ? Math.min(1, r / L[i]) : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; } r -= L[i]; }
  return pts[pts.length - 1];
}
const SCHOOL_SW = RY[2] + 4.5;
function schoolRoute(q) {
  const f = q.f, dy = f > 0 ? q.hy + q.hd + .4 : q.hy + q.hd + .4, sy = f > 0 ? q.L.y1 + .5 : q.L.y0 - .5;
  const pts = [[q.door, dy]];
  if (f > 0) pts.push([q.door, sy]); else pts.push([q.door - 1.2, dy], [q.door - 1.2, q.L.y1 - .5], [q.L.x0 - .5, q.L.y1 - .5], [q.L.x0 - .5, sy]);
  if (Math.abs(sy - SCHOOL_SW) > .1) { const xs = RX.flatMap(r => [r - .5, r + 4.5]), xv = xs.sort((a, b) => Math.abs(a - q.door) - Math.abs(b - q.door))[0]; pts.push([xv, sy], [xv, SCHOOL_SW]); }
  pts.push([1.5, SCHOOL_SW], [1.5, 51.2], [SKOLHUS.x + 6.9, 51.2]);
  return pts;
}
const pedAdd = (x, y, z, n, txt) => { if (!n) return; const [a, b] = worldToScreen(x, y, z); FL.peds.push({ sx: a, sy: b, n, kind: 'txt:' + txt }); };
function kidFig(list, ref, x, y, n, k, opt = {}) {
  const sc = n && n.stage === 'tonaring' ? 1.6 : 1.35;
  P1(list, ref, x - .2, y - .2, x + .2, y + .2, 40, c => {
    const lift = opt.z || 0;
    if (lift) { c.save(); c.translate(0, -lift); }
    person(c, x, y, k, R.time, { s: sc, walk: opt.walk, dance: opt.dance, dir: opt.dir, talk: opt.talk, ...(n ? lookCol(n) : {}), ...(opt.col || {}) });
    if (opt.bag) { const [bx, by] = iso(x + .12, y - .12, 18 * sc); c.fillStyle = ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#a05bd6'][k % 5]; c.beginPath(); c.roundRect(bx - 4, by - 9, 8, 10, 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); }
    if (opt.candle) { const [cx, cy] = iso(x, y, 40 * sc); c.fillStyle = '#fff'; c.fillRect(cx - 1.5, cy - 8, 3, 8); c.beginPath(); c.ellipse(cx, cy - 11, 2.2, 3.4 + Math.sin(R.time * 9 + k) * .6, 0, 0, 7); c.fillStyle = '#ffcf4a'; c.fill(); }
    if (lift) c.restore();
  });
  pedAdd(x, y, 12, n, opt.txt || '');
}
function bubbleAt(c, x, y, z, e, big) { const [bx, by] = iso(x, y, z); const r = big ? 11 : 9; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fillStyle = 'rgba(255,255,255,.95)'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.beginPath(); c.moveTo(bx - 3, by + r - 1); c.lineTo(bx - 6, by + r + 6); c.lineTo(bx + 2, by + r - 1); c.fillStyle = '#fff'; c.fill(); c.font = `${big ? 13 : 11}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, bx, by + 1); c.textBaseline = 'alphabetic'; }

// ---- skolgården -------------------------------------------------------------------------------------------------
function schoolPrims(list) {
  const ref = { k: 'place', id: 'skola' }, hr = hourOf(), T = R.time, wd = workday();
  const kids = G.npcs.filter(n => (n.stage === 'barn' || n.stage === 'tonaring') && !atHouse(n) && !bortrest(n));
  const mine = hh().filter(s => s.state === 'away' && s.awayKind === 'school');
  const pool = [...mine, ...kids]; const kid = i => i < pool.length ? pool[i] : null;
  const X = SKOLHUS.x, Y = SKOLHUS.y + SKOLHUS.d;   // skolgården ligger framför skolan (y 50–57)
  // hage målad med krita
  P1(list, ref, X + 8.2, Y + .8, X + 9.6, Y + 3.6, 1, c => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5; for (let i = 0; i < 5; i++) { const y0 = Y + .9 + i * .55; poly(c, [iso(X + 8.5, y0, .5), iso(X + 9.3, y0, .5), iso(X + 9.3, y0 + .5, .5), iso(X + 8.5, y0 + .5, .5)], null, 'rgba(255,255,255,.85)', 1.4); } });
  const ev = typeof evNow === 'function' && (evNow('skolavslutning') ? 'avslut' : evNow('luciatag') ? 'lucia' : null);
  if (ev) {
    // barnen står på rad och sjunger, föräldrarna tittar på
    for (let i = 0; i < 9; i++) { const x = X + 1.6 + i * 1.05, y = Y + 1.6 + (i % 2) * .4; kidFig(list, ref, x, y, kid(i), i + 2, ev === 'lucia' ? { col: { cloth: '#fdfdfd' }, candle: 1, txt: 'Går i luciatåget' } : { txt: 'Sjunger på skolavslutningen' }); }
    P1(list, ref, X + 1, Y + 1, X + 11, Y + 1.1, 70, c => { for (let i = 0; i < 4; i++) { const [nx, ny] = iso(X + 2 + i * 2.6, Y + 1.2, 60 + Math.sin(T * 2 + i) * 6); c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#4a4f7a'; c.fillText(i % 2 ? '♪' : '♫', nx, ny); } if (ev === 'avslut') for (const fx of [X + .6, X + 11.4]) { drawBox(c, fx - .04, Y + .6, 0, fx + .04, Y + .68, 70, '#c9ced6'); poly(c, [iso(fx, Y + .64, 68), iso(fx + 1, Y + .64, 68), iso(fx + 1, Y + .64, 54), iso(fx, Y + .64, 54)], '#2b5fb4'); poly(c, [iso(fx + .3, Y + .64, 68), iso(fx + .42, Y + .64, 68), iso(fx + .42, Y + .64, 54), iso(fx + .3, Y + .64, 54)], '#f6d02a', null); } });
    crowdAt(list, ref, X + 6, Y + 4.8, 4.5, .9, 10);
    return;
  }
  if (!wd) { // helg: några spelar basket
    if (hr >= 10 && hr < 18 && dryNow()) basketGroup(list, ref, X, Y, kid, 2, T);
    return;
  }
  const recess = (hr >= 9.65 && hr < 10) || (hr >= 12 && hr < 12.75);
  const arrive = hr >= 7.6 && hr < 8, leave = hr >= 14 && hr < 14.5, after = hr >= 15 && hr < 18;
  if (recess) {
    // kull runt mitten
    for (let i = 0; i < 6; i++) { const a = T * (.9 + (i % 3) * .15) + i * 1.05, x = X + 5 + Math.cos(a) * 2.2, y = Y + 3.2 + Math.sin(a) * 1.1; kidFig(list, ref, x, y, kid(i), i + 1, { walk: 1, txt: i === 0 ? 'Har den i kull!' : 'Leker kull på rasten' }); }
    // hopprep
    const rx0 = X + 1.4, rx1 = X + 3.4, ry = Y + 5.4; kidFig(list, ref, rx0, ry, kid(6), 7, { txt: 'Snurrar hopprepet' }); kidFig(list, ref, rx1, ry, kid(7), 8, { txt: 'Snurrar hopprepet' });
    kidFig(list, ref, (rx0 + rx1) / 2, ry + .05, kid(8), 9, { z: Math.abs(Math.sin(T * 5)) * 10, txt: 'Hoppar hopprep' });
    P1(list, ref, rx0, ry - .1, rx1, ry + .1, 30, c => { const a = iso(rx0 + .15, ry, 22), b = iso(rx1 - .15, ry, 22), ph = Math.sin(T * 5); c.strokeStyle = '#e2553f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + ph * 22, b[0], b[1]); c.stroke(); });
    // hage och basket
    const hp = (T * .8) % 5; kidFig(list, ref, X + 8.9, Y + 1.15 + Math.floor(hp) * .55, kid(9), 10, { z: Math.abs(Math.sin(T * 6)) * 6, txt: 'Hoppar hage' });
    basketGroup(list, ref, X, Y, i => kid(10 + i), 3, T);
    personAt(list, ref, X + 7.5, Y + .9, 31, { cloth: '#f6d02a' }); pedAdd(X + 7.5, Y + .9, 14, null, '');
    P1(list, ref, X + 7.5, Y + .9, X + 7.6, Y + 1, 90, c => { if (Math.sin(T * .7) > .6) bubbleAt(c, X + 7.5, Y + .9, 92, '🙌'); });
  }
  if (arrive || leave || after) {
    // föräldrar vid grinden och barn som går hem
    if (leave) for (let i = 0; i < 3; i++) personAt(list, ref, 1 + i * .5, SCHOOL_SW - .4 + (i % 2) * .3, 40 + i);
    if (after && dryNow()) basketGroup(list, ref, X, Y, i => kid(i + 3), 2, T);
  }
  // skolklockan
  const bell = [8, 10, 12.75].some(b => hr >= b && hr < b + .08);
  if (bell) P1(list, ref, X + 6, Y, X + 6.1, Y + .1, 200, c => { const [bx, by] = iso(X + 6, Y, 168); c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 3; const s = `🔔 RRRING${'!'.repeat(1 + Math.floor(T * 3) % 3)}`; c.strokeText(s, bx, by); c.fillText(s, bx, by); });
}
function basketGroup(list, ref, X, Y, kid, n, T) {
  const hx = 15.7, hy = 54;
  for (let i = 0; i < n; i++) { const a = T * .7 + i * 2.1, x = hx - 1.2 + Math.cos(a) * .7, y = hy + .3 + Math.sin(a) * .6; kidFig(list, ref, x, y, kid(i), 14 + i, { walk: 1, txt: 'Spelar basket' }); }
  P1(list, ref, hx - .6, hy - .3, hx - .5, hy - .2, 80, c => { const ph = (T * .6) % 1, x = hx - 1.2 + (1 - ph) * .3, z = 20 + Math.sin(ph * Math.PI) * 50; const [bx, by] = iso(x + ph * .9, hy + .2, z); c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fillStyle = '#f28c28'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); });
}
// barn med ryggsäck på väg till och från skolan
function schoolWalkers(list) {
  if (!workday()) return;
  const hr = hourOf(); if (!((hr >= 7.3 && hr < 8.05) || (hr >= 14 && hr < 15.7))) return;
  const ref = { k: 'deco' };
  for (const h of households()) {
    const q = homeGeo(h); let route = null;
    h.members.forEach((n, i) => {
      if (n.stage !== 'barn' && n.stage !== 'tonaring') return;
      const off = hash(n.id, 5) * .12, t0 = 7.35 + off, back = n.stage === 'barn' ? 14 : 15, home = hr >= 14;
      const u = home ? (hr - back - off) / .6 : (hr - t0) / .62; if (u < 0 || u > 1) return;
      route = route || schoolRoute(q); const uu = home ? 1 - u : u, [x, y] = along(route, uu), [x2, y2] = along(route, uu + (home ? -.01 : .01));
      kidFig(list, ref, x + (i % 2) * .3, y, n, n.id, { walk: 1, bag: 1, dir: [x2 - x, y2 - y], txt: home ? 'På väg hem från skolan' : 'På väg till skolan' });
    });
  }
}

// ---- grannar på tomterna ----------------------------------------------------------------------------------------
function yardSpots(h, q) {
  const { L, S, f } = q, yA0 = q.hy + q.hd + (f > 0 ? 1.2 : 2.6), spots = [];
  if (f > 0) { spots.push([L.x0 + .6, yA0, q.door - 1.2, L.y1 - .6]); spots.push([q.door + 1, yA0, q.gx - .4, L.y1 - .6]); }
  else { spots.push([L.x0 + .6, yA0, L.x0 + 5, L.y1 - .6]); spots.push([q.door + 1.5, yA0, q.gx + q.gw, L.y1 - .6]); }
  const side = [q.gx + q.gw + .5, q.gy - (f > 0 ? 4 : -1), L.x1 - .5, q.gy + q.gd + (f > 0 ? 0 : 4)];
  if (side[2] - side[0] >= 2.2) { side.side = 1; spots.unshift(side); }
  const feats = ['pool', 'trampoline', 'swing', 'veg', 'hammock', 'messy', 'bbq'].filter(k => k === 'trampoline' ? S.swing && S.seed % 2 : k === 'bbq' ? S.seed % 3 === 0 : S[k]);
  if (S.gnome) feats.push('gnome');
  const out = {}; feats.slice(0, spots.length).forEach((k, i) => { out[k] = spots[i]; });
  out.free = spots.slice(feats.length).filter(r => r[2] - r[0] >= 1.6 && r[3] - r[1] >= 1.2);
  return out;
}
function smoke(c, x, y, z, T, n = 4) { for (let k = 0; k < n; k++) { const ph = (T * .5 + k / n) % 1, [sx, sy] = iso(x, y, z + ph * 40); c.globalAlpha = .45 * (1 - ph); c.beginPath(); c.arc(sx + Math.sin(T + k) * 4, sy, 4 + ph * 8, 0, 7); c.fillStyle = '#c9ced6'; c.fill(); } c.globalAlpha = 1; }
function yardPrims(list) {
  const hr = hourOf(), T = R.time, se = seasonOf()[0], d = dayOf(), wkend = !workday(), sun = G.weather === 'sol', dry = dryNow();
  for (const h of households()) {
    const q = homeGeo(h), S = q.S, sp = yardSpots(h, q), ref = { k: 'place', id: 'hus:' + h.sur };
    const A = famAdultsHome(h), K = famKidsHome(h), awake = hr >= sched(S.seed, h).wake && hr < sched(S.seed, h).bed;
    if (!awake) continue;
    const r1 = (k) => hash(d * 7 + k, S.seed);
    const who = (arr, i) => arr.length ? arr[i % arr.length] : null;
    // grillkväll
    const grillSpot = sp.bbq && !sp.bbq.side ? sp.bbq : (r1(9) < .35 || sp.bbq) && sp.free[1] ? (sp.ownGrill = 1, sp.free[1]) : null;
    if (grillSpot && A.length && dry && se !== 'vinter' && hr >= 17 && hr < 20.5 && r1(1) < .7) {
      const [x0, y0] = grillSpot, a = who(A, 0);
      if (sp.ownGrill) P1(list, ref, x0 + .7, y0 + .5, x0 + 1.1, y0 + .9, 18, c => { f3Mark(c, 'grill', x0 + .9, y0 + .7); for (const [lx, ly] of [[.75, .55], [1.05, .55], [.9, .85]]) drawBox3(c, x0 + lx - .02, y0 + ly - .02, 0, x0 + lx + .02, y0 + ly + .02, 10, '#3b3b48'); const [gx, gy] = iso(x0 + .9, y0 + .7, 12); c.beginPath(); c.ellipse(gx, gy, 9, 5, 0, 0, Math.PI); c.fillStyle = '#2a2a33'; c.fill(); c.beginPath(); c.ellipse(gx, gy, 9, 4.5, 0, 0, 7); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); });
      personAt(list, ref, x0 + .9, y0 + 1.25, 1, { ...lookCol(a) }); pedAdd(x0 + .9, y0 + 1.25, 14, a, 'Grillar på altanen');
      P1(list, ref, x0 + .85, y0 + .65, x0 + .95, y0 + .75, 70, c => smoke(c, x0 + .9, y0 + .7, 16, T));
      const g = who(A, 1); if (g && g !== a) { personAt(list, ref, x0 + 1.9, y0 + 1.7, 2, lookCol(g)); pedAdd(x0 + 1.9, y0 + 1.7, 14, g, 'Väntar på korven'); }
    }
    // studsmatta
    if (!(sp.trampoline && !sp.trampoline.side) && K.length && dry && se !== 'vinter' && hr >= 9 && hr < 19.5 && sp.free[0] && r1(8) < .6) { const [x0, y0] = sp.free[0], ph = R.time; kidFig(list, ref, x0 + .4, y0 + .6, who(K, 0), 21, { walk: 1, txt: 'Leker i trädgården' }); if (K[1]) kidFig(list, ref, x0 + 1.4, y0 + .9, K[1], 22, { walk: 1, txt: 'Leker i trädgården' }); P1(list, ref, x0 + .8, y0 + .7, x0 + 1, y0 + .9, 40, c => { const u = (Math.sin(ph * 2) + 1) / 2, [bx, by] = iso(x0 + .5 + u * .9, y0 + .65 + u * .25, 6 + Math.abs(Math.sin(ph * 4)) * 24); c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#e2553f'; c.lineWidth = 1.5; c.stroke(); }); }
    if (sp.trampoline && !sp.trampoline.side && K.length && dry && se !== 'vinter' && hr >= 9 && hr < 19.5) { const [x0, y0] = sp.trampoline, k = who(K, d); kidFig(list, ref, x0 + 1, y0 + 1.05, k, 3, { z: 12 + Math.abs(Math.sin(T * 4.2)) * 26, txt: 'Hoppar studsmatta' }); }
    // poolen
    if (sp.pool && sun && se === 'sommar' && hr >= 11 && hr < 18.5 && (A.length || K.length)) { const [x0, y0, x1, y1] = sp.pool, m = who([...K, ...A], d); P1(list, ref, x0 + .5, y0 + .5, x1 - .5, y1 - .5, 12, c => {
      const px = (x0 + x1) / 2 + Math.sin(T * .5) * .5, py = (y0 + y1) / 2 + Math.cos(T * .4) * 1, [sx, sy] = iso(px, py, 3), L0 = lookCol(m);
      c.beginPath(); c.ellipse(sx, sy + 1, 11, 5.5, 0, 0, 7); c.fillStyle = '#ff7eb6'; c.fill(); c.beginPath(); c.ellipse(sx, sy + 1, 6, 3, 0, 0, 7); c.fillStyle = '#4fb8e6'; c.fill();
      c.beginPath(); c.arc(sx, sy - 5, 5.5, 0, 7); c.fillStyle = L0.skin; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(sx, sy - 7, 5.5, Math.PI, 0); c.fillStyle = L0.hair; c.fill();
      for (let k = 0; k < 3; k++) { const ph = (T * 1.5 + k / 3) % 1; c.globalAlpha = 1 - ph; c.beginPath(); c.arc(sx + (k - 1) * 9, sy + 2 - ph * 6, 1.6, 0, 7); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1; }); pedAdd((x0 + x1) / 2, (y0 + y1) / 2, 4, m, 'Badar i poolen'); }
    // hängmattan
    if (sp.hammock && A.length && dry && se !== 'vinter' && hr >= 12.5 && hr < 17.5 && r1(2) < .6) { const [x0, y0] = sp.hammock, a = who(A, 1); P1(list, ref, x0 + .1, y0 + .9, x0 + .4, y0 + 1.8, 40, c => { const L0 = lookCol(a), [sx, sy] = iso(x0 + .25, y0 + 1.35, 20); c.beginPath(); c.ellipse(sx, sy, 15, 6, -.45, 0, 7); c.fillStyle = L0.cloth; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); const [hx, hy] = iso(x0 + .25, y0 + .7, 24); c.beginPath(); c.arc(hx, hy, 5, 0, 7); c.fillStyle = L0.skin; c.fill(); c.stroke(); c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText('💤', hx + 8, hy - 10 - Math.sin(T * 2) * 3); }); pedAdd(x0 + .25, y0 + 1.3, 14, a, 'Slappar i hängmattan'); }
    // grönsakslandet
    if (sp.veg && A.length && dry && (se === 'var' || se === 'sommar') && ((hr >= 8 && hr < 11) || (hr >= 18 && hr < 20)) && r1(3) < .7) { const [x0, y0] = sp.veg, a = who(A, 0); personAt(list, ref, x0 + 1.15, y0 + 2.1, 4, { ...lookCol(a), s: 1.6 }); pedAdd(x0 + 1.15, y0 + 2.1, 12, a, 'Rensar ogräs i landet'); P1(list, ref, x0 + .9, y0 + 1.7, x0 + 1, y0 + 1.8, 30, c => { for (let k = 0; k < 3; k++) { const ph = (T * 2 + k / 3) % 1, [dx, dy] = iso(x0 + .9 - ph * .3, y0 + 1.6, 18 - ph * 16); c.fillStyle = '#5ec8f0'; c.fillRect(dx, dy, 2, 3); } }); }
    // tvättlina och snögubbe på lediga ytor
    const fr = sp.free[0];
    if (fr && se !== 'vinter' && sun && hr >= 9 && hr < 18 && r1(4) < .45) { const [x0, y0] = fr, x1 = x0 + 1.5, yy = y0 + .6; P1(list, ref, x0, yy - .1, x1, yy + .1, 40, c => {
      for (const px of [x0 + .05, x1 - .05]) drawBox3(c, px - .03, yy - .03, 0, px + .03, yy + .03, 34, '#9a9aa6');
      f3Mark(c, 'lina', x0 + .05, yy, x1 - .05, 33, [0, 1, 2, 3].map(k => ['#ff7eb6', '#fff', '#3fa7d6', '#f6d04d'][(k + S.seed) % 4]));
      const a = iso(x0 + .05, yy, 33), b = iso(x1 - .05, yy, 33); c.strokeStyle = '#ddd'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      for (let k = 0; k < 4; k++) { const [cx, cy] = iso(x0 + .3 + k * .3, yy, 32), sw = Math.sin(T * 2.5 + k) * 2; c.fillStyle = ['#ff7eb6', '#fff', '#3fa7d6', '#f6d04d'][(k + S.seed) % 4]; c.beginPath(); c.moveTo(cx - 4, cy); c.lineTo(cx + 4, cy); c.lineTo(cx + 4 + sw, cy + 12); c.lineTo(cx - 4 + sw, cy + 12); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = .8; c.stroke(); } }); }
    if (fr && se === 'vinter' && hash(S.seed, Math.floor(dayOf() / 7)) < .6) { const sx = fr[0] + .8, sy = fr[1] + .8; P1(list, ref, sx - .3, sy - .3, sx + .3, sy + .3, 40, c => { f3Mark(c, 'snogubbe', sx, sy); for (const [z, r] of [[8, 9], [22, 7], [33, 5]]) { const [bx, by] = iso(sx, sy, z); c.beginPath(); c.arc(bx, by, r, 0, 7); c.fillStyle = '#fbfdff'; c.fill(); c.strokeStyle = '#9bb'; c.lineWidth = 1; c.stroke(); } const [nx, ny] = iso(sx, sy, 34); c.fillStyle = '#f28c28'; c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx + 6, ny + 1); c.lineTo(nx, ny + 2); c.fill(); c.fillStyle = '#2a2a33'; c.fillRect(nx - 6, ny - 9, 12, 3); c.fillRect(nx - 4, ny - 15, 8, 6); });
      if (K.length && hr >= 10 && hr < 15) kidFig(list, ref, sx + .7, sy + .3, who(K, 0), 5, { dance: 1, txt: 'Bygger snögubbe' }); }
    // biltvätt på helgen
    if (q.f > 0 && S.seed % 3 !== 0 && wkend && sun && hr >= 10 && hr < 14 && A.length && r1(5) < .35) { const cx = q.gx + q.gw / 2 + 1, cy = q.gy + q.gd + 1.9, a = who(A, 0); personAt(list, ref, cx, cy, 6, lookCol(a)); pedAdd(cx, cy, 14, a, 'Tvättar bilen'); P1(list, ref, cx - .9, cy - .5, cx - .8, cy - .4, 60, c => { for (let k = 0; k < 6; k++) { const ph = (T * .7 + k / 6) % 1, [bx, by] = iso(cx - 1 + hash(k, 2) * .4, cy - .5 + hash(2, k), 30 + ph * 30); c.globalAlpha = 1 - ph; c.beginPath(); c.arc(bx, by, 3, 0, 7); c.strokeStyle = '#9fd8ff'; c.lineWidth = 1.2; c.stroke(); } c.globalAlpha = 1; }); }
    // löv krattas på hösten
    if (se === 'host' && A.length && dry && hr >= 9 && hr < 12 && r1(6) < .3 && sp.free[0]) { const [x0, y0] = sp.free[0], a = who(A, 0); personAt(list, ref, x0 + .6, y0 + .6, 7, lookCol(a)); pedAdd(x0 + .6, y0 + .6, 14, a, 'Krattar löv'); P1(list, ref, x0 + 1.1, y0 + .9, x0 + 1.7, y0 + 1.4, 12, c => { const [px, py] = iso(x0 + 1.4, y0 + 1.15, 0); for (let k = 0; k < 18; k++) { const a2 = hash(k, 1) * 7, r = hash(1, k) * 14; c.beginPath(); c.ellipse(px + Math.cos(a2) * r, py - 4 + Math.sin(a2) * r * .4 - (14 - r) * .3, 3.5, 2, a2, 0, 7); c.fillStyle = ['#e98a3f', '#d9583a', '#f2b632'][k % 3]; c.fill(); } }); }
  }
}

// ---- folk pratar med varandra -------------------------------------------------------------------------------------
const CHAT_SPOTS = [[-36, 12.5], [-12, 12.5], [30, 12.5], [54, 12.5], [-42, 35.5], [-15, 35.5], [10, 35.5], [33, 35.5], [57, 35.5], [-38, -5.5], [10, -5.5], [30, -5.5]];
const TOPICS = { prat: ['☀️', '🌧️', '🐕', '⚽', '😂', '🍰', '📰', '👶', '🚗', '🌻', '💬', '🎣'], brak: ['😠', '💢', '🙄', '😤'], par: ['❤️', '😍', '🥰', '💕'] };
function chatPrims(list) {
  const hr = hourOf(); if (hr < 7.5 || hr > 21.5 || G.weather === 'regn') return;
  const pool = G.npcs.filter(n => isAdult(n) || n.stage === 'tonaring').filter(n => !atHouse(n) && !bortrest(n)); if (pool.length < 2) return;
  const slot = Math.floor(G.t / 40), ref = { k: "deco" }, T = R.time || 0;
  CHAT_SPOTS.forEach(([x, y], i) => {
    if (hash(slot, i * 5 + 1) > (hr > 16 ? .6 : .4)) return;
    const a = pool[Math.floor(hash(slot, i * 3) * pool.length)], b = pool[Math.floor(hash(i * 3, slot + 1) * pool.length)]; if (!a || !b || a === b) return;
    const r = G.rels[relKey(a.id, b.id)] || {}, kind = (r.st === 'gift' || r.st === 'partner') ? 'par' : r.f != null && r.f < -15 ? 'brak' : 'prat';
    const third = kind === 'prat' && hash(slot, i) < .3 ? pool[Math.floor(hash(slot + 2, i) * pool.length)] : null;
    const figs = [[a, x - .45, y], [b, x + .45, y], ...(third && third !== a && third !== b ? [[third, x, y + .5]] : [])];
    const turn = Math.floor(T / 1.8 + i) % figs.length;
    figs.forEach(([n, px, py], j) => {
      const [other, ox, oy] = figs[(j + 1) % figs.length], [, cx2, cy2] = figs.length > 2 ? [0, x, y + .15] : [0, ox, oy];
      personAt(list, ref, px, py, n.id, { ...lookCol(n), s: n.stage === 'tonaring' ? 1.6 : 1.8, dir: [cx2 - px, cy2 - py], talk: j === turn && kind !== 'par' });
      pedAdd(px, py, 14, n, kind === 'par' ? `Myser med ${other.name}` : kind === 'brak' ? `Grälar med ${other.name}!` : `Småpratar med ${other.name}`);
    });
    P1(list, ref, x - .1, y - .1, x + .1, y + .1, 120, c => {
      const turn = Math.floor(T / 1.8 + i) % figs.length, [, px, py] = figs[turn], L = TOPICS[kind];
      bubbleAt(c, px, py, 112, L[Math.floor(hash(slot, turn + i) * L.length + T / 3.6) % L.length], kind !== 'prat');
      if (kind === 'par') { const ph = (T * .6) % 1, [hx, hy] = iso(x, y, 90 + ph * 40); c.globalAlpha = 1 - ph; c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillText('💗', hx, hy); c.globalAlpha = 1; }
    });
  });
  // dejt på parkbänken på kvällen
  if (hr >= 18 && hr < 21.5 && dryNow()) {
    const pairs = []; for (const n of G.npcs) { const p = npcPartner(n); if (p && p[0].id > n.id && !atHouse(n) && !atHouse(p[0]) && !bortrest(n) && !bortrest(p[0]) && n.stage !== 'aldre') pairs.push([n, p[0]]); }
    if (pairs.length) { const [a, b] = pairs[dayOf() % pairs.length], P = PLACES.park, bx = P.x + 6.9, by = P.y + 5.9;
      personAt(list, ref, bx - .1, by - .35, a.id, { ...lookCol(a), dir: [.2, .7] }); personAt(list, ref, bx + .1, by + .35, b.id, { ...lookCol(b), dir: [-.2, -.7] }); pedAdd(bx, by - .35, 14, a, `På dejt med ${b.name}`); pedAdd(bx, by + .35, 14, b, `På dejt med ${a.name}`);
      P1(list, ref, bx - .1, by - .1, bx + .1, by + .1, 130, c => { for (let k = 0; k < 3; k++) { const ph = (R.time * .5 + k / 3) % 1, [hx, hy] = iso(bx, by, 80 + ph * 50); c.globalAlpha = 1 - ph; c.font = '13px sans-serif'; c.textAlign = 'center'; c.fillText('❤️', hx + Math.sin(R.time * 2 + k) * 6, hy); } c.globalAlpha = 1; }); }
  }
}

// ---- krokar --------------------------------------------------------------------------------------------------------
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { schoolPrims(list); schoolWalkers(list); yardPrims(list); chatPrims(list); } catch (e) { console.warn(e); } };
  const _pw = pedWhat;
  pedWhat = function (n, kind) { if (kind && kind.startsWith('txt:') && kind.length > 4) return kind.slice(4); return _pw.apply(this, arguments); };
  const _pm = placeMenu;
  placeMenu = function (id) {
    _pm.apply(this, arguments);
    if (id === 'skola' && $('#pie') && !$('#pie').hidden) {
      const ks = hh().filter(k => k.school), box = $('#pie');
      if (ks.length) box.insertAdjacentHTML('beforeend', `<div class="psep">${ks.map(k => `${esc(k.name)}: betyg ${grade(k.school.perf)}${k.state === 'away' && k.awayKind === 'school' ? ' · i skolan nu' : ''}`).join(' · ')}</div>`);
    }
  };
}
