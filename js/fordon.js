// ---- Fordon: glassbilen, brandkåren, familjens egen bil, matbilar vid torget, taxi och bärgning ----
const ford = () => { if (!G.ford) G.ford = { car: null, ice: null, fire: null, cfire: null, burnt: {} }; return G.ford; };
Object.assign(MOODLETS, {
  glassbil: { n: 'Glass från glassbilen!', v: 8, emo: 'glad', dur: 240 },
  ingenglass: { n: 'Fick ingen glass', v: -5, emo: 'ledsen', dur: 120 },
  brandskrack: { n: 'Det brann hemma!', v: -14, emo: 'spand', dur: 720 },
  brandbil: { n: 'Såg en riktig brandbil!', v: 9, emo: 'glad', dur: 360 },
  hjalte: { n: 'Släckte branden själv', v: 14, emo: 'strålande', dur: 720 },
  nybil: { n: 'Ny bil!', v: 18, emo: 'strålande', dur: 1440 },
  renbil: { n: 'Skinande ren bil', v: 5, emo: 'glad', dur: 360 },
  bilstrul: { n: 'Bilen gick sönder', v: -8, emo: 'arg', dur: 480 },
  matbil: { n: 'Gott från matbilen', v: 6, emo: 'glad', dur: 300 }
});

// ---- ritning av lastbilar och skåpbilar (längs gatan, x-led) ---------------------------------------------------
const TRUCKS = { brand: { L: 2.7, len: 2.8, z: 92 }, glass: { L: 1.9, len: 2, z: 92 }, mat: { L: 2.1, len: 2.2, z: 100 }, bargning: { L: 2.6, len: 2.7, z: 110 } };
// matbilens sort (FOODS[i][0]) → modellens id i CAR_SPRITES/MODELS3D (matbil_tacos …)
const matSort = f => 'matbil_' + (f || FOODS[0])[0].toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');
const FOODS = [['TACOS', '🌮', '#f2a541'], ['FALAFEL', '🥙', '#5fbf6f'], ['POKÉ', '🥗', '#2f8f83'], ['CRÊPES', '🥞', '#ff7eb6'], ['PIZZA', '🍕', '#3fa7d6'], ['THAI', '🍜', '#a05bd6'], ['BURGARE', '🍔', '#3b3b48']];
function wheel(c, x, y, z = 8, r = 8) { const [sx, sy] = iso(x, y, z); c.beginPath(); c.ellipse(sx, sy, r, r, 0, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(sx, sy, r * .4, 0, 7); c.fillStyle = '#b9c0cc'; c.fill(); }
function faceY(c, x0, x1, y, z0, z1, col) { poly(c, [iso(x0, y, z0), iso(x1, y, z0), iso(x1, y, z1), iso(x0, y, z1)], col); }
function truckDraw(c, x, y, kind, flip, siren, opt = {}) {
  // glassbilen Frostis: förrenderad modell (varningsblinkers när den står och säljer)
  if (kind === 'glass' && typeof vehSprite === 'function' && vehSprite(c, x, y, false, flip ? -1 : 1, 'glassbil', { hl: 2, park: opt.open ? 1 : 0 })) return;
  // brandbilen: förrenderad modell (blåljus under utryckning), stegen ritas rest mot huset när det brinner
  if (kind === 'brand' && typeof vehSprite === 'function' && vehSprite(c, x, y, false, flip ? -1 : 1, 'brandbil', { hl: TRUCKS.brand.L, pol: 1, siren })) {
    if (opt.ladder) { const f = flip ? -1 : 1, p0 = iso(x - TRUCKS.brand.L * f * .8, y, 64), tip = opt.ladderTip; c.save(); c.strokeStyle = '#d5dae1'; c.lineWidth = 3;
      for (const dy of [-.22, .22]) { const a = iso(x - TRUCKS.brand.L * f * .8, y + dy, 64); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(tip[0], tip[1] + dy * 10); c.stroke(); }
      c.lineWidth = 2; for (let k = 1; k < 9; k++) { const u = k / 9, mx = p0[0] + (tip[0] - p0[0]) * u, my = p0[1] + (tip[1] - p0[1]) * u; c.beginPath(); c.moveTo(mx - 3, my - 2); c.lineTo(mx + 3, my + 2); c.stroke(); }
      c.restore(); }
    return;
  }
  // matbilen (sju sorter) och bärgningsbilen: förrenderade modeller; den bärgade bilen står på flaket
  if (kind === 'mat' && typeof vehSprite === 'function' && vehSprite(c, x, y, false, flip ? -1 : 1, matSort(opt.food), { hl: TRUCKS.mat.L, av: 1 })) return;
  if (kind === 'bargning' && typeof vehSprite === 'function' && vehSprite(c, x, y, false, flip ? -1 : 1, 'bargning', { hl: TRUCKS.bargning.L })) {
    if (opt.carry) { const f = flip ? -1 : 1; c.save(); c.translate(0, -40); carDraw(c, x - .7 * f, y, false, opt.carry, flip, 0, { park: 1, dirt: .5 }); c.restore(); }
    return;
  }
  const T = TRUCKS[kind], L = T.L, Wd = .68, f = flip ? -1 : 1, fx = x + L * f, cab = .95;
  // skugga
  c.save(); c.globalAlpha = .22; c.fillStyle = '#1d1828'; c.beginPath(); [[x - L - .1, y - .75], [x + L + .1, y - .75], [x + L + .1, y + .75], [x - L - .1, y + .75]].forEach(([a, b], i) => { const [u, v] = iso(a, b, 0); i ? c.lineTo(u, v) : c.moveTo(u, v); }); c.closePath(); c.fill(); c.restore();
  const ca = Math.min(fx, fx - cab * f), cb = Math.max(fx, fx - cab * f), ba = Math.min(x - L * f, fx - cab * f), bb = Math.max(x - L * f, fx - cab * f);
  const col = kind === 'brand' ? '#d8352a' : kind === 'glass' ? '#fdf8f2' : kind === 'bargning' ? '#f6c02a' : (opt.food || FOODS[0])[2];
  const W0 = y - Wd, W1 = y + Wd;
  if (kind === 'bargning') {
    drawBox(c, ba, W0, 7, bb, W1, 18, '#3b3b48', { top: '#5a5a66' });
    drawBox(c, ca, W0, 7, cb, W1, 42, col);
    faceY(c, ca + .12, cb - .12, W1, 26, 39, '#bfe0ff');
    const [ax, ay] = iso(x - L * f * .7, y, 18), [bx, by] = iso(x - L * f * .2, y, 46); c.strokeStyle = '#3b3b48'; c.lineWidth = 4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by + 18); c.stroke(); c.beginPath(); c.arc(bx + 3, by + 20, 3, Math.PI, 0, true); c.stroke();
    if (opt.carry) { c.save(); c.translate(0, -12); carDraw(c, x - L * f * .35, y, false, opt.carry, flip, 0, { park: 1, dirt: .5 }); c.restore(); }
    const [lx, ly] = iso((ca + cb) / 2, y, 46), on = Math.floor(R.time * 4) % 2; c.beginPath(); c.arc(lx, ly, 4, 0, 7); c.fillStyle = on ? '#ffb02a' : '#a86a10'; c.fill();
  } else {
    // skåp och hytt
    drawBox(c, ba, W0, 7, bb, W1, kind === 'brand' ? 46 : 54, col);
    drawBox(c, ca, W0, 7, cb, W1, 42, kind === 'glass' ? '#ff9ec7' : col);
    faceY(c, ca + .1, cb - .15, W1, 26, 39, '#bfe0ff');
    poly(c, [iso(fx, y - Wd + .1, 26), iso(fx, y + Wd - .1, 26), iso(fx, y + Wd - .1, 39), iso(fx, y - Wd + .1, 39)], '#9fc8ee');
    if (kind === 'brand') {
      faceY(c, ba, bb, W1, 20, 25, '#fff'); faceY(c, ca, cb, W1, 20, 25, '#fff');
      for (let i = 0; i < 3; i++) { const a = ba + .15 + i * (bb - ba - .2) / 3, b2 = a + (bb - ba - .5) / 3; faceY(c, a, b2, W1, 27, 43, '#c9ced6'); c.strokeStyle = '#9aa1ad'; c.lineWidth = 1; for (let z = 30; z < 43; z += 3) { const p = iso(a, W1, z), q2 = iso(b2, W1, z); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q2[0], q2[1]); c.stroke(); } }
      // stege på taket, rest om opt.ladder
      const lz = 50, la = opt.ladder || 0;
      c.save(); c.strokeStyle = '#f4f6f8'; c.lineWidth = 3;
      const p0 = iso(x - L * f * .9, y, lz), tip = la ? opt.ladderTip : iso(fx - cab * f, y, lz + 2);
      for (const dy of [-.22, .22]) { const a = iso(x - L * f * .9, y + dy, lz); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(tip[0], tip[1] + dy * 10); c.stroke(); }
      c.lineWidth = 2; for (let k = 1; k < 9; k++) { const u = k / 9, mx = p0[0] + (tip[0] - p0[0]) * u, my = p0[1] + (tip[1] - p0[1]) * u; c.beginPath(); c.moveTo(mx - 3, my - 2); c.lineTo(mx + 3, my + 2); c.stroke(); }
      c.restore();
      for (const wx of [ba + .3, bb - .3]) { const [sx, sy] = iso(wx, W1, 32); c.beginPath(); c.arc(sx, sy, 3, 0, 7); c.fillStyle = '#e8e8ec'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); }
    } else {
      // lucka med markis på den synliga sidan
      const a = ba + .35, b = bb - .35;
      faceY(c, a, b, W1, 22, 44, opt.open ? '#3b2a20' : shade(col, -.08));
      if (opt.open) {
        for (let j = 0; j < 6; j++) { const u0 = a + j * (b - a) / 6, u1 = a + (j + 1) * (b - a) / 6; poly(c, [iso(u0, W1, 46), iso(u1, W1, 46), iso(u1, W1 + .5, 40), iso(u0, W1 + .5, 40)], j % 2 ? '#fff' : kind === 'glass' ? '#ff7eb6' : shade(col, -.15)); }
        const [px, py] = iso((a + b) / 2, W1 - .3, 22); person(c, (a + b) / 2, W1 - .25, 7, R.time, { s: 1.3, cloth: '#fff' });
        drawBox(c, a, W1, 20, b, W1 + .18, 23, '#d9cbb5', { noStroke: true });
        void px; void py;
      }
      const [tx, ty] = iso((a + b) / 2, W1, 50); c.font = 'bold 9px Nunito,sans-serif'; c.textAlign = 'center'; c.fillStyle = kind === 'glass' ? '#e2457f' : '#fff'; c.fillText(kind === 'glass' ? 'GLASS' : (opt.food || FOODS[0])[0], tx, ty + 2);
      if (kind === 'glass') {
        // stor glasstrut på taket
        const [cx, cy] = iso(x - L * f * .2, y, 56); c.beginPath(); c.moveTo(cx - 7, cy - 6); c.lineTo(cx, cy + 10); c.lineTo(cx + 7, cy - 6); c.closePath(); c.fillStyle = '#e0a25a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
        for (const [dx, dy, cc] of [[-4, -9, '#ff9ec7'], [4, -9, '#fdf3d0'], [0, -15, '#8a5a3b']]) { c.beginPath(); c.arc(cx + dx, cy + dy, 5.5, 0, 7); c.fillStyle = cc; c.fill(); c.stroke(); }
        faceY(c, ba, bb, W1, 12, 17, '#ff9ec7');
      } else {
        const [ex, ey] = iso(x - L * f * .2, y, 62); c.font = '15px sans-serif'; c.fillText((opt.food || FOODS[0])[1], ex, ey);
      }
    }
    if (siren) { const on = Math.floor(R.time * 6) % 2; for (const [k2, d] of [[0, -.3], [1, .3]]) { const [bx, by] = iso((ca + cb) / 2, y + d, 45); c.save(); c.globalAlpha = k2 === on ? .95 : .3; c.beginPath(); c.arc(bx, by, 6, 0, 7); c.fillStyle = k2 ? '#4aa3ff' : '#ff3a3a'; c.fill(); c.restore(); } }
  }
  for (const wx of [x - L * .65, x + L * .65]) wheel(c, wx, W1 + .02);
  if (glow()) { const [hx, hy] = iso(x + (L + .8) * f, y, 6); c.save(); c.globalAlpha = .28; c.beginPath(); c.ellipse(hx, hy, 22, 11, 0, 0, 7); c.fillStyle = '#fff3b0'; c.fill(); c.restore(); }
}
{
  const _cd = carDraw;
  carDraw = function (c, x, y, vert, col, flip, siren) { if (TRUCKS[col]) return truckDraw(c, x, y, col, flip, siren, { open: 0 }); return _cd.apply(this, arguments); };
}
function firefighter(c, x, y, k, walk, spray) {
  const sc = 1.8; person(c, x, y, k, R.time, { s: sc, walk, cloth: '#3b3b48', skin: SKINS[k % 6] });
  const [sx, sy] = iso(x, y, 0);
  c.fillStyle = '#f6d04d'; c.fillRect(sx - 4.5 * sc, sy - 13 * sc, 9 * sc, 1.6 * sc);
  c.beginPath(); c.ellipse(sx, sy - 26.5 * sc, 5.6 * sc, 4 * sc, 0, Math.PI, 0); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.fillRect(sx - 6.5 * sc, sy - 26.5 * sc, 13 * sc, 1.4 * sc);
  if (spray) { const [tx, ty] = spray; c.strokeStyle = 'rgba(140,200,255,.85)'; c.lineWidth = 3; c.setLineDash([6, 4]); c.lineDashOffset = -R.time * 40; c.beginPath(); c.moveTo(sx + 6, sy - 16 * sc); c.quadraticCurveTo((sx + tx) / 2, Math.min(sy, ty) - 50, tx, ty); c.stroke(); c.setLineDash([]); }
}
function flames(c, sx, sy, sc, T, k = 0) {
  for (let i = 0; i < 4; i++) {
    const h = (18 + Math.sin(T * 9 + i * 2 + k) * 6) * sc, w = (6 + i % 2 * 2) * sc, ox = (i - 1.5) * 5 * sc;
    for (const [cc, m] of [['#e2553f', 1], ['#f6a03a', .7], ['#ffe27a', .4]]) { c.beginPath(); c.moveTo(sx + ox - w * m, sy); c.quadraticCurveTo(sx + ox - w * m, sy - h * m * .6, sx + ox + Math.sin(T * 7 + i) * 2, sy - h * m); c.quadraticCurveTo(sx + ox + w * m, sy - h * m * .6, sx + ox + w * m, sy); c.closePath(); c.fillStyle = cc; c.fill(); }
  }
}
function darkSmoke(c, sx, sy, T, n = 6, big = 1) { for (let k = 0; k < n; k++) { const ph = (T * .35 + k / n) % 1; c.globalAlpha = .55 * (1 - ph); c.beginPath(); c.arc(sx + Math.sin(T * .8 + k) * 8 * big + ph * 20 * big, sy - ph * 90 * big, (6 + ph * 16) * big, 0, 7); c.fillStyle = ph < .3 ? '#3b3b48' : '#6b6b78'; c.fill(); } c.globalAlpha = 1; }

// ---- glassbilen ----------------------------------------------------------------------------------------------------
const iceTruck = () => CARS.find(c => c.kind === 'glass' && !c.left);
A.glassbil = () => ({ k: 'glassbil', n: 'Köpa glass från glassbilen', e: '🍦' });
EXTRA_PH.glassbil = (s) => {
  const t = iceTruck(); if (!t) return null; const gx = Math.round(t.stop);
  return [{ k: 'walk', goals: [[gx, SIDEWALK], [gx - 1, SIDEWALK], [gx + 1, SIDEWALK], [gx - 2, SIDEWALK], [gx + 2, SIDEWALK]] },
    { k: 'do', dur: 4, anim: 'use', e: '💰', faceTo: [gx + .5, 16], start: () => { if (iceTruck()) spend(25, false); } },
    { k: 'do', dur: 10, anim: 'use', e: '🍦', end: s2 => { needAdd(s2, 'noje', 16); needAdd(s2, 'hunger', 6); addMood(s2, 'glassbil'); } }];
};
// glassbilens melodi: en egen speldosemelodi i G-dur med klockklang (grundton + övertoner)
const JINGLE = [[784, 1], [659, 1], [523, 1], [659, 1], [784, 2], [1047, 1], [988, 1], [880, 1], [784, 2], [698, 1], [659, 1], [587, 1], [523, 3]];
function jingle() {
  if (!AU.sfx || quietNow() || document.hidden || !ACX) return;
  let t = 0; const b = .2;
  for (const [f, n] of JINGLE) { tone(f, .5 + n * b, 'sine', .05, t); tone(f * 2, .3, 'sine', .016, t); tone(f * 3.01, .14, 'triangle', .007, t); t += n * b; }
}
function icePlan() {
  const F = ford(), se = seasonOf()[0], hot = typeof wxNow === 'function' && G.nat && G.nat.plan.some(p => p.k === 'hetta');
  F.ice = null;
  if (G.weather === 'sol' && (se === 'sommar' ? chance(hot ? .6 : .25) : se === 'var' ? chance(.1) : false)) F.ice = { at: dayOf() * 1440 + (13 + rnd(5)) * 60 + rnd(50) };
}
function iceMinute() {
  const F = ford(), I = F.ice; if (!I) return;
  if (!I.come && G.t >= I.at) { I.come = 1; const car = spawnCar('glass', null, 'glass'); car.hold = 1; car.x = -7; car.stop = 11; car.at = G.t; }
  const t = iceTruck(); if (!t) return;
  if (!I.here && t.x >= t.stop - .05) {
    I.here = G.t; jingle(); I.jt = performance.now();
    const home = hh().filter(s => present(s) && s.state !== 'away' && !asleep(s) && s.stage !== 'bebis');
    if (home.length) {
      const kid = home.find(s => s.stage === 'barn' || s.stage === 'tonaring'), host = kid || home[0];
      evFire('glassbil', host, {}); const e = evState().q.find(q => q.id === 'glassbil');
      if (e) { e.exp = G.t + 40; if (G.set.evAuto !== 'alltid' && !quietNow() && $('#modal').hidden) evShow(e); }
    }
  }
  if (I.here && G.t - I.here > 45 && t.hold) { t.hold = 0; F.ice = null; }
}
EVENTS.glassbil = { t: 'Glassbilen är här!', w: 0, who: () => false,
  text: (s) => `🎶 Glassbilen spelar sin melodi utanför huset! ${s.stage === 'barn' ? `${s.name} drar i ärmen: ”Snälla, kan vi köpa glass?”` : 'Grannbarnen springer redan ut med mynt i händerna.'}`,
  opts: [
    { n: 'Glass till alla! (25 kr/st)', w: s => 3 + T(s, 'matalskare', 'glad') * 2, fn: () => { const w = hh().filter(o => present(o) && o.state !== 'away' && !asleep(o) && o.stage !== 'bebis'); for (const o of w) queue(o, A.glassbil(), true); return `Alla springer ut till glassbilen. Det blir ${w.length === 1 ? 'en glass!' : w.length + ' glassar!'}`; } },
    { n: 'Bara till barnen', ok: () => hh().some(o => present(o) && (o.stage === 'barn' || o.stage === 'tonaring')), w: s => 2 + T(s, 'snal'), fn: () => { const w = hh().filter(o => present(o) && o.state !== 'away' && !asleep(o) && (o.stage === 'barn' || o.stage === 'tonaring')); for (const o of w) queue(o, A.glassbil(), true); return 'Barnen rusar ut med varsin femtiolapp.'; } },
    { n: 'Inte idag', w: s => 1 + T(s, 'snal') * 3, fn: () => { for (const o of hh()) if (present(o) && o.stage === 'barn') addMood(o, 'ingenglass'); return 'Glassbilen kör vidare till nästa gata.'; } }
  ] };

// ---- brandkåren: spisbrand hemma -----------------------------------------------------------------------------------
A.slacka = (o) => ({ k: 'slacka', n: 'Släcka branden', e: '🧯', oid: o.id });
EXTRA_PH.slacka = (s, a) => {
  const o = objById(a.oid), F = ford(); if (!o || !F.fire) return null; const t = freeAround(o); if (!t.length) return null;
  return [{ k: 'walk', goals: t }, { k: 'do', dur: 6, anim: 'use', e: '🧯', faceTo: objCenter(o), end: s2 => fireFight(s2) }];
};
function fireStart(o, by) {
  const F = ford(); if (F.fire) return;
  F.fire = { oid: o.id, at: G.t, called: 0 }; o.on = 1; o.broken = 1; worldDirty = true;
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) { cancelCur(s); bubble(s, '😱', 3); }
  toast(`🔥 Det brinner på spisen! ${by ? by.name + ' glömde kastrullen.' : ''}`, '🔥', by); logEv('🔥 Spisbrand i köket!'); sfx('fail');
  const host = hh().filter(s => present(s) && s.state !== 'away' && isAdult(s) && !asleep(s))[0] || hh().filter(s => present(s) && s.state !== 'away' && stageIdx(s) >= 1)[0];
  if (!host) { fireCall(); return; }
  evFire('spisbrand', host, {}); const e = evState().q.find(q => q.id === 'spisbrand');
  if (e) { e.exp = G.t + 12; if (G.set.evAuto !== 'alltid' && $('#modal').hidden) evShow(e); }
}
function fireEvac() {
  const out = []; for (let x = 4; x < 15; x++) out.push(x);
  hh().filter(s => present(s) && s.state !== 'away').forEach((s, i) => { clearQueue(s); queue(s, A.go(out[(i * 2) % out.length], SIDEWALK)); bubble(s, '😨', 3); });
}
function fireCall() {
  const F = ford(); if (!F.fire || F.fire.called) return; F.fire.called = G.t;
  const car = spawnCar('brand', null, 'brand'); car.hold = 1; car.siren = 1; car.x = -9; car.stop = 8; car.at = G.t;
  fireEvac(); toast('🚒 Brandkåren är på väg med sirenerna på!', '🚒');
}
function fireFight(s) {
  const F = ford(); if (!F.fire) return;
  const p = clamp(.45 + s.skills.logik * .04 + (hasTrait(s, 'aktiv') ? .1 : 0) - (hasTrait(s, 'klantig') ? .2 : 0) - (G.t - F.fire.at) * .01, .1, .9);
  if (chance(p)) { fireOut(false); addMood(s, 'hjalte'); toast(`🧯 ${s.name} släckte branden med brandsläckaren! Puh.`, '🧯', s); emit(s, 'it', { id: 'slacka' }); }
  else { bubble(s, '😰', 3); toast(`${s.name} lyckades inte släcka – ring brandkåren!`, '🔥', s); fireCall(); }
}
function fireOut(pro) {
  const F = ford(), Fi = F.fire; if (!Fi) return; F.fire = null;
  const o = objById(Fi.oid); if (o) { o.on = 0; o.broken = 1; o.brokeAt = G.t; o.dirt = 100; const [cx, cy] = objCenter(o); for (const q of G.objs) if (q !== o && Math.hypot(...objCenter(q).map((v, i) => v - [cx, cy][i])) < 3) q.dirt = Math.min(100, (q.dirt || 0) + 40); }
  worldDirty = true;
  for (const s of hh()) if (present(s) && s.state !== 'away') { if (s.stage === 'barn' && pro) addMood(s, 'brandbil'); else if (stageIdx(s) >= 1) addMood(s, 'brandskrack'); }
  if (pro) { spend(1000, false); toast('🚒 Brandkåren har släckt branden. Självrisken kostar 1 000 kr. Spisen måste lagas.', '🚒'); }
  news('🚒', `Spisbrand hos familjen ${G.name || ''} – ${pro ? 'brandkåren ryckte ut' : 'släcktes med brandsläckare'}. Ingen skadades.`);
}
EVENTS.spisbrand = { t: 'Det brinner i köket!', w: 0, who: () => false,
  text: (s) => `Rök väller upp från spisen och brandvarnaren tjuter! Lågorna slickar köksfläkten. Vad gör ${s.name}?`,
  opts: [
    { n: 'Släck med brandsläckaren', ok: s => stageIdx(s) >= 2, w: s => 2 + T(s, 'aktiv', 'genialisk') * 2, fn: (s) => { const o = objById(ford().fire && ford().fire.oid); if (o) { clearQueue(s); queue(s, A.slacka(o), true); } return `${s.name} rycker åt sig brandsläckaren och springer mot spisen!`; } },
    { n: 'Spring ut och ring 112', w: s => 2 + T(s, 'feg', 'lat') * 2, fn: () => { fireCall(); return 'Alla springer ut på gatan. Brandkåren är på väg!'; } }
  ] };
function fireMinute() {
  const F = ford();
  // spisbrand kan börja när någon lagar mat
  if (!F.fire) for (const o of G.objs) {
    if (!o.on || !OBJ[o.t] || !OBJ[o.t].stove) continue;
    const cook = G.sims.filter(s => s.role === 'hh' && present(s)).sort((a, b) => Math.hypot(a.x - objCenter(o)[0], a.y - objCenter(o)[1]) - Math.hypot(b.x - objCenter(o)[0], b.y - objCenter(o)[1]))[0];
    const sk = cook ? cook.skills.matlagning : 0, p = .00022 * (cook && hasTrait(cook, 'klantig') ? 3 : 1) * Math.max(.15, 1 - sk / 9) * (cook && cook.needs.energi < 20 ? 2 : 1);
    if (chance(p)) { fireStart(o, cook); break; }
  }
  if (F.fire) {
    const Fi = F.fire, o = objById(Fi.oid); if (!o) { F.fire = null; return; }
    if (!Fi.called && G.t - Fi.at > 12) { const ev = evState().q.find(q => q.id === 'spisbrand'); if (ev) evState().q = evState().q.filter(q => q !== ev); toast('En granne såg röken och ringde brandkåren!', '📞'); fireCall(); }
    const truck = CARS.find(c => c.kind === 'brand' && !c.left);
    if (truck && !Fi.arrived && truck.x >= truck.stop - .05) Fi.arrived = G.t;
    if (Fi.arrived && G.t - Fi.arrived > 22) { if (truck) truck.hold = 0; fireOut(true); }
    if (Fi.arrived && truck) for (const s of hh()) if (s.stage === 'barn' && present(s) && !s.ffSeen) { s.ffSeen = dayOf(); }
  }
}
function fireBeep() { const F = G.ford; if (!F || !F.fire || F.fire.arrived || !AU.sfx || quietNow() || document.hidden || !ACX) return; const now = performance.now(); if (now - (F.beep || 0) < 1100) return; F.beep = now; tone(3100, .14, 'square', .03); tone(3100, .14, 'square', .03, .22); }
function homeFirePrims(list) {
  const F = G.ford; if (!F || !F.fire) return; const Fi = F.fire, o = objById(Fi.oid); if (!o) return;
  const [cx, cy] = objCenter(o), T = R.time;
  list.push({ x0: cx - .4, x1: cx + .4, y0: cy - .4, y1: cy + .4, z0: 20, z1: 90, ref: { k: 'deco' }, draw: c => { const [sx, sy] = iso(cx, cy, 26); flames(c, sx, sy, 1.1, T); darkSmoke(c, sx, sy - 20, T, 5, .8); } });
  // brandmän går från brandbilen till ytterdörren med slangen
  const truck = CARS.find(c => c.kind === 'brand' && !c.left);
  if (Fi.arrived && truck) {
    const d = frontDoor(), u = Math.min(1, (G.t - Fi.arrived) / 6);
    [[0, -.6], [1, .5]].forEach(([k, dx]) => {
      const x0 = truck.x + dx, y0 = 14.6, x1 = d[0] + .5 + dx * .8, y1 = d[1] + .4 - k * .5, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
      list.push({ x0: x - .2, x1: x + .2, y0: y - .2, y1: y + .2, z0: 0, z1: 42, ref: { k: 'deco' }, draw: c => {
        const [ax, ay] = iso(truck.x - 1, 15.4, 14), [bx, by] = iso(x, y, 12); c.strokeStyle = '#d9583a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 14, bx, by); c.stroke();
        firefighter(c, x, y, 20 + k, u < 1, u >= 1 && k === 0 ? iso(cx, cy, 30) : null);
      } });
    });
  }
}

// ---- brandkåren: bränder i stan ---------------------------------------------------------------------------------------
function cityFirePlan() {
  const F = ford(), se = seasonOf()[0]; F.cfire = null;
  if (!chance(se === 'vinter' ? .06 : .035)) return;
  const hs = typeof households === 'function' ? households() : []; if (!hs.length) return;
  const h = pick(hs), a = dayOf() * 1440 + (9 + rnd(12)) * 60; F.cfire = { sur: h.sur, from: a, until: a + 150 };
}
function cityFireMinute() {
  const F = ford(), C = F.cfire; if (!C || G.t < C.from) return;
  if (!C.told) {
    C.told = 1; const home = hh().some(s => present(s) && s.state !== 'away');
    if (home) { toast(`🚒 Sirener! Brandkåren rycker ut till familjen ${C.sur}.`, '🚒'); const car = spawnCar('brand', null, 'brand'); car.siren = 1; car.x = -9; car.wait = 0; car.stop = -9; car.left = 1; }
    logEv(`🚒 Brand hos familjen ${C.sur}.`);
  }
  if (G.t >= C.until) { F.burnt[C.sur] = dayOf(); news('🚒', nvar('stadsbrand', [`Brand i villa hos familjen ${C.sur} – brandkåren fick snabbt kontroll. Ingen skadades.`, `Rökutveckling hos familjen ${C.sur}. Brandkåren släckte branden innan den spred sig.`, `Brandkåren ryckte ut till familjen ${C.sur}, där ${pick(['en brödrost', 'ett levande ljus', 'en grill', 'en bastu', 'en elfilt'])} orsakat brand. Ingen kom till skada.`, `Dramatik hos familjen ${C.sur}: lågor syntes från huset, men brandkåren var på plats på några minuter.`])); F.cfire = null; }
}
function cityFirePrims(list) {
  const F = G.ford; if (!F) return; const T = R.time, hs = typeof households === 'function' ? households() : [];
  for (const h of hs) {
    const C = F.cfire && F.cfire.sur === h.sur && G.t >= F.cfire.from ? F.cfire : null, b = F.burnt[h.sur];
    if (!C && !(b != null && dayOf() - b < 6)) continue;
    const q = homeGeo(h), L = q.L, f = q.f, mx = q.hx + q.hw / 2, wy = f > 0 ? q.hy + q.hd : q.hy, ref = { k: 'deco' };
    if (!C) { P1(list, ref, mx - .6, wy - .05, mx + .6, wy + .05, q.H1, c => { c.save(); c.globalAlpha = .4; const [sx, sy] = iso(mx, wy + .02, 52); c.fillStyle = '#2a2a33'; c.beginPath(); c.ellipse(sx, sy, 16, 9, 0, 0, 7); c.ellipse(sx + 4, sy - 10, 10, 8, 0, 0, 7); c.fill(); c.restore(); }); continue; }
    const p = (G.t - C.from) / (C.until - C.from), burning = p < .55, sy0 = f > 0 ? L.y1 + 1.7 : L.y0 - 1.7, tx = mx - 1;
    // rök och lågor från huset
    P1(list, ref, mx - .5, wy - .1, mx + .5, wy + .1, q.H1 + 60, c => {
      const [sx, sy] = iso(mx, q.hy + q.hd / 2, q.H1 + 30); darkSmoke(c, sx, sy, T, 9, burning ? 1.7 : .9);
      if (burning) { const [fx2, fy2] = iso(mx + .8, wy + .02, 26); flames(c, fx2, fy2, .9, T, 3); c.save(); c.globalAlpha = .25 + Math.sin(T * 8) * .08; c.fillStyle = '#ff9a3a'; c.beginPath(); c.ellipse(fx2, fy2 - 10, 30, 18, 0, 0, 7); c.fill(); c.restore(); }
    });
    // brandbil med rest stege och brandmän som sprutar vatten
    const tip = iso(mx, q.hy + q.hd / 2, q.H1 + 6);
    P1(list, ref, tx - TRUCKS.brand.L, sy0 - .75, tx + TRUCKS.brand.L, sy0 + .75, 92, c => truckDraw(c, tx, sy0, 'brand', false, 1, { ladder: 1, ladderTip: tip }));
    const ffy = f > 0 ? L.y1 - .4 : L.y0 + .4;
    for (const [k, dx] of [[0, -1.2], [1, 1.4]]) { const x = mx + dx; P1(list, ref, x - .2, ffy - .2, x + .2, ffy + .2, 42, c => firefighter(c, x, ffy, 30 + k, false, p < .9 ? iso(mx + dx * .3, wy, 40 + k * 10) : null)); }
    // nyfikna grannar på trottoaren
    for (let i = 0; i < 3; i++) { const x = mx + 3 + i * .7, y = sy0 + (f > 0 ? 2.2 : -2.2); personAt(list, ref, x, y, 40 + i); }
  }
}

// ---- familjens egen bil ------------------------------------------------------------------------------------------------
const CAR_MODELS = [
  { m: 'liten_gron', n: 'Pyttan', d: 'Liten och snål stadsbil', pr: 8000 },
  { m: 'liten_ljusbla', n: 'Pyttan Blå', d: 'Liten och snål stadsbil', pr: 8500 },
  { m: 'kombi_rod', n: 'Familjekombi Röd', d: 'Rymlig kombi med plats för alla', pr: 14000 },
  { m: 'kombi_bla', n: 'Familjekombi Blå', d: 'Rymlig kombi med plats för alla', pr: 14000 },
  { m: 'sport_vit', n: 'Racer Vit', d: 'Snabb och snygg', pr: 30000 },
  { m: 'sport_lila', n: 'Racer Lila', d: 'Snabb och snygg', pr: 30000 },
  { m: 'sport_orange', n: 'Blixten', d: 'Sportbil – grannarna kommer att titta', pr: 45000 },
  { m: 'sport_gul', n: 'Gula faran', d: 'Sportbil – grannarna kommer att titta', pr: 45000 }
];
const CURB = [14.6, 13.55];
const famCar = () => G.ford && G.ford.car;
for (const M of CAR_MODELS) M.pr *= PRIS.bil;   // prisnivå för bilar (data.js)
const carModel = m => CAR_MODELS.find(x => x.m === m) || CAR_MODELS[0];
const carAge = C => dayOf() - C.bought;
const carValue = C => Math.round(carModel(C.m).pr * (.3 + .45 * C.cond / 100) * Math.max(.35, 1 - carAge(C) / 160) / 100) * 100;
const carHome = () => { const C = famCar(); return C && !C.out && !C.towed; };
function buyCar(m) {
  const F = ford(), M = carModel(m), trade = F.car ? carValue(F.car) : 0, cost = M.pr - trade;
  if (F.car && F.car.out) { toast('Bilen är ute och kör just nu.', '🚗'); return; }
  if (!spend(cost)) return;
  F.car = { m, bought: dayOf(), dirt: 0, cond: 100, out: null, towed: null };
  const car = spawnCar('car', null, m); car.stop = CURB[0]; car.wait = .3; car.x = -5;
  for (const s of hh()) if (present(s) && stageIdx(s) >= 1) addMood(s, 'nybil');
  toast(`🚗 Familjen har köpt en ${M.n}!${trade ? ` Gamla bilen gick i inbyte för ${trade.toLocaleString('sv')} kr.` : ''}`, '🚗'); logEv(`🚗 Ny bil: ${M.n}.`); news('🚗', `Familjen ${G.name || ''} har skaffat ny bil – en ${M.n}.`);
  closeModal(); worldDirty = true;
}
function carModal() {
  const F = ford(), C = F.car, row = (id, e, n, sub, dis) => `<button class="cplace ${dis ? 'dis' : ''}" data-c="${id}" ${dis ? 'disabled' : ''}><span>${e}</span><b>${esc(n)}</b><small>${esc(sub)}</small></button>`;
  let own = '';
  if (C) {
    const M = carModel(C.m), age = carAge(C);
    own = `<p class="sub">Er bil: <b>${esc(M.n)}</b> · ${age} dagar gammal · skick ${Math.round(C.cond)} % · ${C.dirt > 60 ? 'smutsig' : C.dirt > 25 ? 'lite dammig' : 'ren'}${C.out ? ' · ute och kör' : C.towed ? ' · på verkstan' : ''}</p>
      <div class="cplaces">${row('wash', '🧼', 'Biltvätten', '80 kr · blank som ny', C.dirt < 5 || !carHome())}${row('fix', '🔧', 'Service på verkstan', '400 kr · skick 100 %', C.cond > 95 || !carHome())}${row('sell', '💰', 'Sälj bilen', carValue(C).toLocaleString('sv') + ' kr', !carHome())}</div><h3>Byt bil</h3>`;
  }
  const list = CAR_MODELS.map(M => { const cost = M.pr - (C ? carValue(C) : 0); return row('buy:' + M.m, C && C.m === M.m ? '✅' : '🚗', M.n, `${M.d} · ${cost.toLocaleString('sv')} kr${C ? ' med inbyte' : ''}`, (C && C.m === M.m) || G.money + (typeof lanCarRoom === 'function' ? lanCarRoom(cost) : 0) < cost); }).join('');
  modal(`<h2>🚗 Bilhandlaren</h2>${own || '<p class="sub">Med egen bil kan de vuxna köra själva till jobbet. Bilen står parkerad vid trottoaren, blir smutsig och slits med tiden.</p>'}<div class="cplaces">${list}</div><div class="row end"><button id="car-x" class="primary">Stäng</button></div>`);
  $('#car-x').onclick = closeModal;
  $$('#mbox [data-c]').forEach(b => b.onclick = () => {
    const k = b.dataset.c;
    if (k.startsWith('buy:')) return buyCar(k.slice(4));
    if (k === 'wash' && spend(80)) { C.dirt = 0; toast('Bilen blänker efter biltvätten.', '🧼'); for (const s of hh()) if (present(s) && isAdult(s)) addMood(s, 'renbil'); }
    if (k === 'fix' && spend(400)) { C.cond = 100; toast('Bilen har fått service och går som en klocka.', '🔧'); }
    if (k === 'sell') { const v = carValue(C); earn(v); F.car = null; if (typeof lanOn === 'function' && lanOn({ car: 1 }).length) lanSettle(lanOn({ car: 1 }), 'när bilen såldes'); toast(`Bilen såldes för ${v.toLocaleString('sv')} kr.`, '💰'); }
    worldDirty = true; carModal();
  });
}
A.tvattbil = () => ({ k: 'tvattbil', n: 'Tvätta bilen', e: '🧽' });
EXTRA_PH.tvattbil = (s) => {
  const C = famCar(); if (!C || !carHome()) return null;
  return [{ k: 'walk', goals: [[14, SIDEWALK], [15, SIDEWALK], [13, SIDEWALK], [16, SIDEWALK]] },
    { k: 'do', dur: 25, anim: 'use', e: '🧽', faceTo: CURB, eff: { noje: s.stage === 'barn' ? .5 : .1, hygien: -.1 }, skill: 'fitness', sk: .3, start: () => { C.wash = 1; }, end: s2 => { C.wash = 0; C.dirt = 0; addMood(s2, 'renbil'); }, onCancel: () => { C.wash = 0; C.dirt = Math.max(0, C.dirt - 30); } }];
};
function carMenu(sx, sy) {
  const C = famCar(), s = selSim(); if (!C) return;
  const M = carModel(C.m), items = [];
  if (s && present(s) && s.state !== 'away' && stageIdx(s) >= 1 && carHome()) items.push({ n: 'Tvätta bilen', e: '🧽', sub: C.dirt > 5 ? `smuts ${Math.round(C.dirt)} %` : 'redan ren', dis: C.dirt <= 5, fn: () => queue(s, A.tvattbil()) });
  items.push({ n: 'Bilhandlaren…', e: '🚗', sub: `skick ${Math.round(C.cond)} %`, fn: () => carModal() });
  showMenu(sx, sy, `🚗 ${M.n}`, items);
}
function breakdown(s) {
  const C = famCar(); if (!C) return; C.towed = dayOf();
  toast(`🚗💨 Bilen startade inte! ${s ? s.name + ' fick åka med en kollega. ' : ''}Bärgningsbilen hämtar den – reparationen kostar 900 kr.`, '🛻');
  for (const o of hh()) if (present(o) && isAdult(o)) addMood(o, 'bilstrul');
  const tr = spawnCar('bargning', null, 'bargning'); tr.x = -7; tr.stop = CURB[0]; tr.hold = 1; tr.at = G.t; tr.carry = null; spend(900, false);
}
function carMinute() {
  const C = famCar(); if (!C) return;
  const tr = CARS.find(c => c.kind === 'bargning' && !c.left);
  if (tr && tr.x >= tr.stop - .05 && !tr.carry && G.t - tr.at > 10) { tr.carry = C.m; tr.hold = 0; }
  if (C.out && !simById(C.out)) C.out = null;
  if (C.out) { const s = simById(C.out); if (s && s.state !== 'away' && !(s.cur && (s.cur.k === 'work' || s.cur.k === 'school'))) C.out = null; }
}
function carDay() {
  const C = famCar(); if (!C) return;
  C.dirt = Math.min(100, C.dirt + 4 + (G.weather === 'regn' ? 8 : G.weather === 'sno' ? 10 : 0));
  C.cond = Math.max(0, C.cond - .9 - carAge(C) / 80);
  if (C.towed != null && dayOf() > C.towed) { C.towed = null; C.cond = Math.max(C.cond, 70); toast('🚗 Bilen är lagad och tillbaka vid trottoaren.', '🔧'); }
  C.snow = G.weather === 'sno';
}
function famCarPrims(list) {
  const C = famCar(); if (!C || C.out || C.towed) return;
  if (CARS.some(c => c.c === C.m && c.kind === 'car' && !c.left && c.x < CURB[0] - .1)) return;   // nyköpt bil på väg in
  const [x, y] = CURB;
  list.push({ x0: x - 1.7, x1: x + 1.7, y0: y - .7, y1: y + .7, z0: 0, z1: 56, ref: { k: 'famcar' }, draw: c => {
    carDraw(c, x, y, false, C.m, true, 0, { park: 1, dirt: C.dirt / 100 }); // smutsen och glansen är lager i bilden (billack.js)
    if (C.cond < 35) for (let i = 0; i < 3; i++) { const [sx, sy] = iso(x - 1.2 + i * .9, y + .67, 12 + hash(i, 9) * 8); c.beginPath(); c.arc(sx, sy, 2.4, 0, 7); c.fillStyle = '#a0562a'; c.fill(); }
    if (C.snow && seasonOf()[0] === 'vinter') { const [sx, sy] = iso(x + .2, y, 48); c.beginPath(); c.ellipse(sx, sy, 24, 9, 0, 0, 7); c.fillStyle = '#fbfdff'; c.fill(); }
    if (C.wash) for (let i = 0; i < 7; i++) { const ph = (R.time * .6 + i / 7) % 1, [sx, sy] = iso(x - 1.3 + hash(i, 5) * 2.6, y + .7, 14 + hash(5, i) * 20 + ph * 20); c.globalAlpha = 1 - ph; c.beginPath(); c.arc(sx, sy, 3 + ph * 3, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#9fd8ff'; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1; }
  } });
}
{
  const _ccf = carColFor;
  carColFor = function (s, kind) {
    const r = _ccf.apply(this, arguments), C = G.ford && G.ford.car;
    if (kind !== 'work' || r || !C || !s || !isAdult(s)) return r;
    if (C.out === s.id) { C.out = null; return C.m; }
    if (!C.out && C.towed == null) { if (C.cond < 30 && chance(.3)) { breakdown(s); return null; } C.out = s.id; C.dirt = Math.min(100, C.dirt + 1); return C.m; }
    return r;
  };
}

// ---- matbilar vid torget ----------------------------------------------------------------------------------------------
const foodTrucksNow = () => { const h = hourOf(), wd = weekday(); return (wd === 0 || wd >= 5 || (typeof evNow === 'function' && (evNow('skord') || evNow('loppis') || evNow('julmarknad')))) && h >= 11 && h < 20 && G.weather !== 'sno'; };
const truckFoods = () => { const st = Math.floor(hash(dayOf(), 17) * FOODS.length); return [0, 1].map(i => FOODS[(st + i * 3) % FOODS.length]); };
CACTS.matbil = { n: 'Äta från matbilarna', e: '🌮', dur: 25, cost: 85, at: ['torg'], eff: { hunger: 2.5, noje: .5, socialt: .15 }, anim: 'eat', mood: 'matbil', ok: () => foodTrucksNow() };
function foodTruckPrims(list) {
  if (!foodTrucksNow()) return;
  const P = PLACES.torg, ref = { k: 'place', id: 'torg' }, foods = truckFoods(), y = P.y + 10.6;
  [P.x + 4.7, P.x + 9.2].forEach((x, i) => {
    P1(list, ref, x - TRUCKS.mat.L, y - .75, x + TRUCKS.mat.L, y + .75, TRUCKS.mat.z, c => truckDraw(c, x, y, 'mat', i % 2 === 1, 0, { open: 1, food: foods[i] }));
    const n = 1 + Math.floor(hash(dayOf(), i + Math.floor(hourOf())) * 3);
    for (let k = 0; k < n; k++) personAt(list, ref, x - .7 + k * .6, y + 1.3 + (k % 2) * .3, 60 + i * 3 + k);
  });
}

// ---- taxi hem sent på kvällen eller i ösregn ------------------------------------------------------------------------------
if (typeof cityHome === 'function') {
  const _ch = cityHome;
  cityHome = function (s) {
    _ch.apply(this, arguments);
    const h = hourOf();
    if (s && isAdult(s) && (h >= 23 || h < 5 || G.weather === 'regn' && chance(.5)) && G.money > 300) { spend(140, false); spawnCar('car', null, 'taxi'); toast(`🚕 ${s.name} tog en taxi hem${G.weather === 'regn' ? ' i regnet' : ''} (140 kr).`, '🚕', s); }
  };
}

// ---- krokar ------------------------------------------------------------------------------------------------------------
{
  const _cp = carPrims;
  carPrims = function (list) {
    const n0 = list.length; _cp.apply(this, arguments);
    // bilarna lades till i samma ordning som CARS: ge lastbilarna rätt storlek och glassbilen en egen ref
    CARS.forEach((car, i) => {
      const p = list[n0 + i]; if (!p || !TRUCKS[car.c]) return; const T0 = TRUCKS[car.c];
      p.x0 = car.x - T0.len; p.x1 = car.x + T0.len; p.z1 = T0.z;
      const parked = !car.left && car.x >= car.stop - .05;
      p.draw = c => truckDraw(c, car.x, 16, car.c, false, car.siren, { open: car.c === 'glass' && parked, carry: car.carry });
      if (car.c === 'glass') p.ref = { k: 'glassbil' };
    });
    try {
      famCarPrims(list); homeFirePrims(list);
      // grannbarn köar vid glassbilen
      const t = iceTruck();
      if (t && t.x >= t.stop - .05) { const kids = (G.npcs || []).filter(n => n.stage === 'barn' || n.stage === 'tonaring').slice(0, 3); kids.forEach((n, i) => kidFig(list, { k: 'deco' }, t.stop - .8 + i * .75, 17.5 + (i % 2) * .3, n, 70 + i, { txt: 'Köper glass' })); }
    } catch (e) { console.warn(e); }
  };
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { cityFirePrims(list); foodTruckPrims(list); } catch (e) { console.warn(e); } };
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); if (!G) return; iceMinute(); fireMinute(); cityFireMinute(); carMinute(); };
  const _nd = newDay;
  newDay = function () { const last = G.lastDay; _nd.apply(this, arguments); if (G.lastDay !== last) { icePlan(); cityFirePlan(); carDay(); } };
  const _r = render;
  render = function () {
    _r.apply(this, arguments);
    try { fireBeep(); const F = G && G.ford, t = F && F.ice && F.ice.here && iceTruck(); if (t && performance.now() - (F.ice.jt || 0) > 22000) { F.ice.jt = performance.now(); jingle(); } } catch (e) { tyst(e); }
  };
  const _tap = tapAt;
  tapAt = function (sx, sy) {
    if (G && UI.mode === 'live') {
      const h = hitTest(sx, sy);
      if (h && h.k === 'famcar') { carMenu(sx, sy); return; }
      if (h && h.k === 'glassbil') {
        const s = selSim(), ok = s && present(s) && s.state !== 'away' && s.stage !== 'bebis' && !asleep(s);
        showMenu(sx, sy, '🍦 Glassbilen', [{ n: 'Köpa glass', e: '🍦', sub: '25 kr', dis: !ok, fn: () => queue(s, A.glassbil(), true) },
          { n: 'Glass till alla', e: '🍨', sub: '25 kr/st', fn: () => { for (const o of hh()) if (present(o) && o.state !== 'away' && !asleep(o) && o.stage !== 'bebis') queue(o, A.glassbil(), true); } }]);
        return;
      }
    }
    return _tap.apply(this, arguments);
  };
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-car')) return; const C = famCar();
    ph.insertAdjacentHTML('beforeend', `<button id="ph-car"><span>🚗</span>${C ? 'Familjens bil' : 'Bilhandlaren'}<small>${C ? `${esc(carModel(C.m).n)} · skick ${Math.round(C.cond)} %` : 'Köp en egen bil att åka till jobbet med'}</small></button>`);
    $('#ph-car').onclick = () => carModal();
  };
}
