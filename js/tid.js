/* Liv_Sim 2 – tid och årstider i staden: pölar efter regn, höstlöv och vårblommor i luften,
   säsongspynt (julbelysning och julgran, påskris, majstång, valborgsbrasa och pumpor) och
   stadsevenemang som man kan gå på: konserter, loppis, tivoli, marknader och högtidsfiranden. */
'use strict';

// ---- stadsevenemang ----------------------------------------------------------------------------------
// när: f(dag) -> sant/falskt. Ett år är 28 dagar: vår, sommar, höst och vinter med 7 dagar var.
const sDay = d => d % 7, sOf = d => seasonOf(d * 1440)[0], wDay = d => weekday(d * 1440);
const CITY_EVENTS = {
  konsert: { n: 'Konsert i parken', e: '🎸', p: 'park', h: [18, 22], when: d => wDay(d) === 4 && ['var', 'sommar'].includes(sOf(d)) },
  loppis: { n: 'Loppis på torget', e: '🧸', p: 'torg', h: [10, 15], when: d => wDay(d) === 6 && sOf(d) !== 'vinter' },
  tivoli: { n: 'Tivoli i parken', e: '🎡', p: 'park', h: [12, 22], when: d => sOf(d) === 'sommar' && sDay(d) <= 1 },
  midsommar: { n: 'Midsommarfirande', e: '🌼', p: 'park', h: [11, 19], when: d => sOf(d) === 'sommar' && sDay(d) === 3 },
  valborg: { n: 'Valborgsbrasa', e: '🔥', p: 'park', h: [19, 23], when: d => sOf(d) === 'var' && sDay(d) === 4 },
  skord: { n: 'Skördemarknad', e: '🎃', p: 'torg', h: [10, 17], when: d => sOf(d) === 'host' && sDay(d) <= 1 },
  julmarknad: { n: 'Julmarknad', e: '🎄', p: 'torg', h: [10, 19], when: d => sOf(d) === 'vinter' && sDay(d) >= 1 && sDay(d) <= 4 }
};
const evToday = (k, d = dayOf()) => CITY_EVENTS[k].when(d);
const evNow = k => { const E = CITY_EVENTS[k], h = hourOf(); return E.when(dayOf()) && h >= E.h[0] && h < E.h[1]; };
const evList = d => Object.entries(CITY_EVENTS).filter(([, E]) => E.when(d));

Object.assign(MOODLETS, {
  konsertkvall: { n: 'Konsertkväll', v: 12, emo: 'strålande', dur: 480 },
  tivolidag: { n: 'Dag på tivolit', v: 12, emo: 'energisk', dur: 480 },
  julstamning: { n: 'Julstämning', v: 10, emo: 'glad', dur: 600 },
  midsommarglad: { n: 'Midsommarglädje', v: 14, emo: 'strålande', dur: 720 },
  valborgskvall: { n: 'Valborgskväll', v: 10, emo: 'glad', dur: 480 },
  loppisfynd: { n: 'Gjorde ett fynd', v: 8, emo: 'glad', dur: 360 }
});
Object.assign(CACTS, {
  ev_konsert: { n: 'Lyssna på konserten', e: '🎸', dur: 60, at: ['park'], eff: { noje: 1, socialt: .4, energi: -.04 }, anim: 'dance', meet: .3, mood: 'konsertkvall', ok: () => evNow('konsert') },
  ev_tivoli: { n: 'Åka karusell', e: '🎡', dur: 40, cost: 80, at: ['park'], eff: { noje: 1.6, energi: -.06 }, anim: 'dance', meet: .2, mood: 'tivolidag', ok: () => evNow('tivoli') },
  ev_spokhus: { n: 'Lyckohjulet', e: '🎯', dur: 15, cost: 30, at: ['park'], eff: { noje: .8 }, anim: 'use', ok: () => evNow('tivoli'),
    done: s => { if (chance(.25)) { earn(150); vlog(s, 'Vinst på lyckohjulet – 150 kr!'); } else if (chance(.4)) { vlog(s, 'Vann en jättestor nalle! 🧸'); addMood(s, 'loppisfynd'); } else vlog(s, 'Nitlott den här gången.'); } },
  ev_midsommar: { n: 'Dansa kring stången', e: '🌼', dur: 50, at: ['park'], eff: { noje: 1.2, socialt: .6, energi: -.05 }, anim: 'dance', meet: .35, mood: 'midsommarglad', ok: () => evNow('midsommar') },
  ev_valborg: { n: 'Titta på brasan', e: '🔥', dur: 45, at: ['park'], eff: { noje: .7, komfort: .4, socialt: .4 }, anim: 'talk', meet: .25, mood: 'valborgskvall', ok: () => evNow('valborg') },
  ev_loppis: { n: 'Fynda på loppisen', e: '🧸', dur: 30, at: ['torg'], eff: { noje: .7 }, anim: 'walk', ok: () => evNow('loppis'),
    done: s => {
      const opts = Object.entries(OBJ).filter(([, D]) => !D.nobuy && D.pr >= 60 && D.pr <= 900 && ['dekor', 'hobby', 'barn', 'vardagsrum'].includes(D.cat));
      if (!opts.length || !chance(.65)) { vlog(s, 'Inget fynd idag, men kul att titta.'); return; }
      const [t, D] = pick(opts), pr = Math.max(20, Math.round(D.pr * .35 / 10) * 10);
      if (G.money < pr) { vlog(s, `Hittade ${D.n.toLowerCase()} men hade inte råd.`); return; }
      spend(pr, false); G.inv = G.inv || []; G.inv.push({ t, c: rnd(D.cols.length), extra: {} });
      addMood(s, 'loppisfynd'); vlog(s, `Fynd! ${D.n} för bara ${pr} kr – den ligger i förrådet.`);
      toast(`${s.name} fyndade ${D.n} på loppisen för ${pr} kr! Den finns i förrådet.`, '🧸', s);
    } },
  ev_skord: { n: 'Handla på skördemarknaden', e: '🍎', dur: 25, cost: 40, at: ['torg'], eff: { hunger: 1.4, noje: .4 }, anim: 'eat', ok: () => evNow('skord') },
  ev_jul: { n: 'Glögg och pepparkakor', e: '🍪', dur: 30, cost: 50, at: ['torg'], eff: { hunger: .8, noje: .6, komfort: .4 }, anim: 'eat', meet: .2, mood: 'julstamning', ok: () => evNow('julmarknad') }
});
// kalendern visar evenemangen
{
  const _de = dayEvents;
  dayEvents = function (d) { const out = _de.apply(this, arguments); for (const [, E] of evList(d)) out.push({ e: E.e, t: `${E.n} ${E.h[0]}–${E.h[1]}`, c: 'hol' }); return out; };
}
// platsmenyn berättar om dagens evenemang
{
  const _pm = placeMenu;
  placeMenu = function (id, sx, sy) {
    _pm.apply(this, arguments);
    const m = $('#pie'); if (!m || m.hidden) return;
    const evs = evList(dayOf()).filter(([, E]) => E.p === id);
    if (!evs.length) return;
    const div = document.createElement('div'); div.className = 'psep';
    div.textContent = evs.map(([k, E]) => `${E.e} ${E.n} ${E.h[0]}–${E.h[1]}${evNow(k) ? ' – pågår nu!' : ''}`).join(' · ');
    m.querySelector('.ph').after(div);
  };
}

// ---- väder: pölar efter regn ---------------------------------------------------------------------------
const PUDDLES = [];
for (let i = 0; i < 90; i++) {
  const v = hash(i, 51) > .5, line = v ? RX[Math.floor(hash(i, 52) * RX.length)] : RY[Math.floor(hash(i, 52) * RY.length)];
  const along = (v ? RY_MIN : RX_MIN) + hash(53, i) * ((v ? RY_MAX + 4 - RY_MIN : RX_MAX + 4 - RX_MIN)), across = line - 1 + hash(i, 54) * 6;
  const x = v ? across : along, y = v ? along : across;
  if (x > -2 && x < 20 && y > -1 && y < 19) continue;
  PUDDLES.push([x, y, .4 + hash(i, 55) * .5]);
}

// ---- allt som ritas per bildruta -------------------------------------------------------------------------
function personAt(list, ref, x, y, k, opt = {}) { P1(list, ref, x - .2, y - .2, x + .2, y + .2, 42, c => person(c, x, y, k, R.time, { s: 1.8, ...opt })); }
function crowdAt(list, ref, cx, cy, rx, ry, n, opt = {}) {
  const pool = (G.npcs || []).filter(m => m.stage !== 'bebis' && !atHouse(m));
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + hash(i, 3), x = cx + Math.cos(a) * rx * (.7 + hash(i, 4) * .3), y = cy + Math.sin(a) * ry * (.7 + hash(4, i) * .3);
    const m = pool.length ? pool[(i * 7) % pool.length] : null;
    personAt(list, ref, x, y, i + 3, { ...(m && typeof lookCol === 'function' ? lookCol(m) : {}), s: m && m.stage === 'barn' ? 1.3 : 1.8, ...(opt.dance ? { dance: 1 } : {}) });
  }
}
function lightString(c, pts, z, k0) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = pts[i], [a2, b2] = pts[i + 1], n = Math.max(2, Math.round(Math.hypot(a2 - a, b2 - b) * 2.2));
    for (let j = 0; j < n; j++) {
      const u = j / n, [sx, sy] = iso(a + (a2 - a) * u, b + (b2 - b) * u, z + Math.sin(u * Math.PI) * -4);
      const on = Math.sin(R.time * 3 + j * 1.7 + k0) > -.3, col = ['#ff4a4a', '#ffd23a', '#4ad06a', '#4aa8ff'][(j + k0) % 4];
      c.beginPath(); c.arc(sx, sy, on ? 2.4 : 1.6, 0, 7); c.fillStyle = on ? col : shade(col, -.5); c.fill();
      if (on && glow()) { c.save(); c.globalAlpha = .25; c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fill(); c.restore(); }
    }
  }
}
function pumpkin(c, x, y, lit) {
  const [sx, sy] = iso(x, y, 0);
  c.fillStyle = '#f2913f'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.ellipse(sx, sy - 5, 7, 5.5, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#4f8f3f'; c.fillRect(sx - 1, sy - 12, 2, 3);
  c.fillStyle = lit ? '#ffe36a' : '#3b2a1a';
  c.beginPath(); c.moveTo(sx - 4, sy - 7); c.lineTo(sx - 2, sy - 9); c.lineTo(sx - 1, sy - 7); c.fill();
  c.beginPath(); c.moveTo(sx + 1, sy - 7); c.lineTo(sx + 2, sy - 9); c.lineTo(sx + 4, sy - 7); c.fill();
  c.fillRect(sx - 3, sy - 4.5, 6, 1.6);
}
function tidPrims(list) {
  const ref = { k: 'deco' }, se = seasonOf()[0], sd = sDay(dayOf()), h = hourOf(), rt = R.time;
  // pölar en stund efter regn
  if (G.weather === 'regn' || (G.wetUntil || 0) > G.t) {
    const fade = G.weather === 'regn' ? 1 : clamp(((G.wetUntil || 0) - G.t) / 120, 0, 1);
    for (const [x, y, r] of PUDDLES) P1(list, ref, x - r, y - r * .6, x + r, y + r * .6, 1, c => {
      f3Mark(c, 'pol', x, y, r * .9 * Math.min(1, fade * 1.5), r * .55 * Math.min(1, fade * 1.5));
      const [sx, sy] = iso(x, y, 0); c.save(); c.globalAlpha = .55 * fade;
      c.beginPath(); c.ellipse(sx, sy, r * 40, r * 18, 0, 0, 7); c.fillStyle = '#7f95b5'; c.fill();
      c.globalAlpha = .5 * fade; c.beginPath(); c.ellipse(sx - r * 8, sy - r * 3, r * 14, r * 4, 0, 0, 7); c.fillStyle = '#c9d8ee'; c.fill();
      if (G.weather === 'regn') { const u = (rt * .8 + hash(x, y)) % 1; c.globalAlpha = (1 - u) * .7; c.strokeStyle = '#e8f0ff'; c.lineWidth = 1; c.beginPath(); c.ellipse(sx + r * 6, sy, u * r * 22, u * r * 10, 0, 0, 7); c.stroke(); }
      c.restore();
    });
  }
  // säsongspynt på grannarnas hus
  if (typeof households === 'function') for (const fam of households()) {
    const q = homeGeo(fam); if (q.f < 0) continue;
    const fy = q.hy + q.hd, k = fam.slot;
    if (se === 'vinter') P1(list, ref, q.hx, fy - .05, q.hx + q.hw, fy + .05, q.H1 + 4, c => lightString(c, [[q.hx + .1, fy + .02], [q.hx + q.hw - .1, fy + .02]], q.H1 - 2, k));
    if (se === 'host' && sd >= 3) P1(list, ref, q.door + .7, fy + .5, q.door + 1.1, fy + .9, 12, c => { pumpkin(c, q.door + .9, fy + .7, glow()); if (k % 2) pumpkin(c, q.door + 1.4, fy + .9, glow()); });
    if (se === 'var' && sd <= 4) P1(list, ref, q.door - 1.2, fy + .5, q.door - .8, fy + .9, 34, c => {
      const [sx, sy] = iso(q.door - 1, fy + .7, 0); c.fillStyle = '#e2553f'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.roundRect(sx - 4, sy - 9, 8, 9, 2); c.fill(); c.stroke();
      c.strokeStyle = '#6b4a2a'; c.lineWidth = 1.2; for (let j = -2; j <= 2; j++) { c.beginPath(); c.moveTo(sx, sy - 9); c.lineTo(sx + j * 5, sy - 30 - Math.abs(j) * -3); c.stroke(); const [fx2, fy2] = [sx + j * 4, sy - 24 + Math.abs(j) * 2]; c.fillStyle = ['#ff7eb6', '#f6d04d', '#5fbf6f', '#3fa7d6', '#a05bd6'][(j + 2 + k) % 5]; c.beginPath(); c.ellipse(fx2, fy2, 2, 3.5, j * .3, 0, 7); c.fill(); }
    });
  }
  // torget: julgran på vintern
  const T = PLACES.torg, tx = T.x + 3, ty = T.y + 10.5;
  if (se === 'vinter') P1(list, ref, tx - 1, ty - 1, tx + 1, ty + 1, 160, c => {
    const [sx, sy] = iso(tx, ty, 0);
    c.fillStyle = '#8a5a3b'; c.fillRect(sx - 4, sy - 12, 8, 12);
    for (let i = 0; i < 4; i++) { const w = 46 - i * 10, by = sy - 10 - i * 26, ty2 = by - 44; c.beginPath(); c.moveTo(sx - w, by); c.lineTo(sx, ty2); c.lineTo(sx + w, by); c.quadraticCurveTo(sx, by + 10, sx - w, by); c.fillStyle = shade('#2f7f53', i * .06); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(sx - w * .3, ty2 + 14); c.lineTo(sx, ty2); c.lineTo(sx + w * .3, ty2 + 14); c.fill(); }
    for (let j = 0; j < 26; j++) { const i = j % 4, w = (46 - i * 10) * (hash(j, 2) - .5) * 1.6, yy = sy - 18 - i * 26 - hash(2, j) * 18, on = Math.sin(rt * 3 + j) > -.2; c.beginPath(); c.arc(sx + w * .8, yy, on ? 3 : 2, 0, 7); c.fillStyle = on ? ['#ff4a4a', '#ffd23a', '#4aa8ff', '#fff'][j % 4] : '#5a4a3a'; c.fill(); }
    c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('⭐', sx, sy - 124);
  });
  // parken: evenemang på fotbollsplanen och vid paviljongen
  const P = PLACES.park, fx = P.x + 13.8, fy = P.y + 13;
  if (evNow('midsommar')) {
    P1(list, ref, fx - .3, fy - .3, fx + .3, fy + .3, 130, c => {
      const [sx, sy] = iso(fx, fy, 0), top = sy - 120;
      c.strokeStyle = '#3f7f3f'; c.lineWidth = 6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, top); c.moveTo(sx - 30, top + 30); c.lineTo(sx + 30, top + 30); c.stroke();
      for (const e of [-1, 1]) { c.beginPath(); c.arc(sx + e * 22, top + 48, 14, 0, 7); c.lineWidth = 5; c.stroke(); }
      for (let i = 0; i < 18; i++) { const [a, b] = [sx + (hash(i, 1) - .5) * 60, top + 10 + hash(1, i) * 60]; c.fillStyle = ['#f6d04d', '#fff', '#a05bd6', '#ff7eb6'][i % 4]; c.beginPath(); c.arc(a, b, 2.4, 0, 7); c.fill(); }
      c.fillStyle = '#3fa7d6'; c.fillRect(sx - 2, top - 8, 14, 8); c.fillStyle = '#f6d04d'; c.fillRect(sx + 2, top - 8, 2.5, 8); c.fillRect(sx - 2, top - 5, 14, 2.5);
    });
    crowdAt(list, ref, fx, fy, 2.2, 1.6, 10, { dance: 1 });
  } else if (evNow('valborg')) {
    P1(list, ref, fx - .8, fy - .8, fx + .8, fy + .8, 90, c => {
      const [sx, sy] = iso(fx, fy, 0);
      c.strokeStyle = '#6b4a2a'; c.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; c.beginPath(); c.moveTo(sx - Math.cos(a) * 30, sy - 4 + Math.sin(a) * 6); c.lineTo(sx, sy - 40); c.stroke(); }
      for (let i = 0; i < 7; i++) { const f = Math.sin(rt * 7 + i * 1.3), w = 26 - i * 3, hh2 = 50 + i * 8 + f * 8; c.beginPath(); c.moveTo(sx - w, sy - 6); c.quadraticCurveTo(sx - w * .3 + f * 5, sy - hh2 * .6, sx + f * 6, sy - hh2); c.quadraticCurveTo(sx + w * .3 + f * 5, sy - hh2 * .6, sx + w, sy - 6); c.fillStyle = ['#e2553f', '#f2913f', '#f6d04d'][i % 3]; c.globalAlpha = .85; c.fill(); }
      c.globalAlpha = 1;
      for (let i = 0; i < 8; i++) { const u = (rt * .6 + i / 8) % 1, [ax, ay] = [sx + Math.sin(i * 3 + rt) * 18, sy - 70 - u * 90]; c.globalAlpha = 1 - u; c.fillStyle = '#ffcf6a'; c.beginPath(); c.arc(ax, ay, 2, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    });
    crowdAt(list, ref, fx, fy, 3, 2.2, 12);
  } else if (evNow('tivoli')) {
    // pariserhjul och karusell
    const wx = fx + 1.8, wy = fy - .6;
    P1(list, ref, wx - 1.4, wy - .3, wx + 1.4, wy + .3, 200, c => {
      const [sx, sy] = iso(wx, wy, 0), cy = sy - 100, r = 80;
      c.strokeStyle = '#8d8d99'; c.lineWidth = 4; c.beginPath(); c.moveTo(sx - 40, sy); c.lineTo(sx, cy); c.lineTo(sx + 40, sy); c.stroke();
      c.lineWidth = 3; c.strokeStyle = '#e2553f'; c.beginPath(); c.arc(sx, cy, r, 0, 7); c.stroke();
      for (let i = 0; i < 10; i++) { const a = rt * .25 + i / 10 * Math.PI * 2, gx2 = sx + Math.cos(a) * r, gy2 = cy + Math.sin(a) * r; c.strokeStyle = '#c9ced6'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx, cy); c.lineTo(gx2, gy2); c.stroke(); c.fillStyle = ['#3fa7d6', '#f6d04d', '#5fbf6f', '#ff7eb6', '#a05bd6'][i % 5]; c.strokeStyle = OUT; c.beginPath(); c.roundRect(gx2 - 8, gy2, 16, 12, 3); c.fill(); c.stroke(); if (glow()) { c.beginPath(); c.arc(gx2, gy2, 3, 0, 7); c.fillStyle = '#ffe9a8'; c.fill(); } }
      c.beginPath(); c.arc(sx, cy, 8, 0, 7); c.fillStyle = '#f6d04d'; c.fill(); c.stroke();
    });
    const kx = fx - 1.8, ky = fy + .4;
    P1(list, ref, kx - 1.2, ky - 1.2, kx + 1.2, ky + 1.2, 80, c => {
      const [sx, sy] = iso(kx, ky, 0);
      c.beginPath(); c.ellipse(sx, sy, 50, 25, 0, 0, 7); c.fillStyle = '#f4f1ea'; c.fill(); c.strokeStyle = OUT; c.stroke();
      for (let i = 0; i < 6; i++) { const a = rt * 1.2 + i / 6 * Math.PI * 2, hx = sx + Math.cos(a) * 36, hy = sy + Math.sin(a) * 17, b = Math.sin(rt * 3 + i) * 4; c.strokeStyle = '#c9a227'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx, hy - 60); c.lineTo(hx, hy - 14 - b); c.stroke(); c.fillStyle = ['#fff', '#f2a541', '#ff7eb6'][i % 3]; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.ellipse(hx, hy - 14 - b, 9, 5, 0, 0, 7); c.fill(); c.stroke(); }
      c.strokeStyle = '#c9a227'; c.lineWidth = 3; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy - 66); c.stroke();
      c.beginPath(); c.moveTo(sx - 56, sy - 56); c.lineTo(sx, sy - 90); c.lineTo(sx + 56, sy - 56); c.quadraticCurveTo(sx, sy - 44, sx - 56, sy - 56); for (let i = 0; i < 1; i++); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = OUT; c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(sx - 20, sy - 70); c.lineTo(sx, sy - 90); c.lineTo(sx + 20, sy - 70); c.fill();
    });
    crowdAt(list, ref, fx, fy + 1.4, 3.2, 1, 8);
  }
  if (evNow('konsert')) {
    const gx = P.x + 14, gy = P.y + 3.5;
    for (let i = 0; i < 3; i++) { const x = gx - .7 + i * .7, y = gy + (i === 1 ? -.3 : .2); P1(list, ref, x - .2, y - .2, x + .2, y + .2, 60, c => { c.save(); c.translate(0, -10); person(c, x, y, 6 + i * 2, rt, { s: 1.7, dance: 1 }); c.restore(); }); }
    P1(list, ref, gx - .2, gy - .2, gx + .2, gy + .2, 140, c => { for (let i = 0; i < 4; i++) { const u = (rt * .5 + i / 4) % 1, [sx, sy] = iso(gx + Math.sin(i * 2 + rt) * 1.2, gy, 70 + u * 60); c.globalAlpha = 1 - u; c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillText(i % 2 ? '🎵' : '🎶', sx, sy); } c.globalAlpha = 1; });
    crowdAt(list, ref, gx, gy + 3, 2.6, 1.2, 12, { dance: 1 });
  }
  // torget: loppis, skördemarknad och julmarknad
  const mx = T.x + 5.4, my = T.y + 10.7;
  const stall = (x, y, roof, goods) => P1(list, ref, x - .7, y - .4, x + .7, y + .4, 40, c => {
    drawBox(c, x - .7, y - .4, 0, x + .7, y + .4, 18, '#c98d5a'); drawBox(c, x - .75, y - .45, 18, x + .75, y + .45, 21, '#efe6d6');
    for (let i = 0; i < goods.length; i++) { const [sx, sy] = iso(x - .45 + i * .3, y + .1, 22); c.font = '11px sans-serif'; c.textAlign = 'center'; c.fillText(goods[i], sx, sy); }
    if (roof) { drawBox(c, x - .05, y - .05, 21, x + .05, y + .05, 44, '#8a5a3b'); poly(c, [iso(x - .9, y - .55, 40), iso(x + .9, y - .55, 40), iso(x + .9, y + .55, 40), iso(x - .9, y + .55, 40)], roof); }
  });
  if (evNow('loppis')) { stall(mx, my, null, ['🧸', '📚', '🏺', '👗']); stall(mx + 2, my + .3, null, ['🎮', '🕰️', '🧩', '🪴']); crowdAt(list, ref, mx + 1, my + 1.3, 1.8, .5, 5); }
  if (evNow('skord')) { stall(mx, my, '#f2913f', ['🎃', '🍎', '🥕', '🍐']); stall(mx + 2, my + .3, '#5fbf6f', ['🥔', '🍯', '🌽', '🍄']); crowdAt(list, ref, mx + 1, my + 1.3, 1.8, .5, 5); }
  if (evNow('julmarknad')) {
    stall(mx, my, '#e2553f', ['🍪', '☕', '🕯️', '🧦']); stall(mx + 2, my + .3, '#e2553f', ['🎁', '🍬', '⭐', '🧣']);
    P1(list, ref, mx - .8, my - .5, mx + 2.8, my + .8, 46, c => lightString(c, [[mx - .8, my - .5], [mx + 1, my - .2], [mx + 2.8, my - .2]], 40, 3));
    crowdAt(list, ref, mx + 1, my + 1.3, 1.8, .5, 6);
  }
}
// sken från brasan, tivolit och scenen i mörkret
function eventGlow() {
  if (!G || darkness() < .1 || (typeof venueSim !== 'undefined' && venueSim)) return;
  const P = PLACES.park, a = darkness() / .55, L = [];
  if (evNow('valborg')) L.push([P.x + 13.8, P.y + 13, 30, 260, '255,150,60', .55 + Math.sin(R.time * 9) * .06]);
  if (evNow('tivoli')) L.push([P.x + 15.6, P.y + 12.4, 100, 220, '255,210,140', .35], [P.x + 12, P.y + 13.4, 50, 150, '255,120,180', .3]);
  if (evNow('konsert')) L.push([P.x + 14, P.y + 3.5, 60, 200, '200,160,255', .35 + Math.sin(R.time * 4) * .08]);
  if (seasonOf()[0] === 'vinter') L.push([PLACES.torg.x + 3, PLACES.torg.y + 10.5, 60, 160, '255,220,140', .3]);
  if (!L.length) return;
  const c = R.c; c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); c.globalCompositeOperation = 'lighter';
  for (const [x, y, z, r, col, k] of L) {
    const [sx, sy] = worldToScreen(x, y, z), rr = r * R.cam.z; if (sx < -rr || sy < -rr || sx > R.cw + rr || sy > R.ch + rr) continue;
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(${col},${k * a})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
  }
  c.restore();
}
// höstlöv och vårblommor som blåser genom luften (ovanpå allt)
const LEAVES = Array.from({ length: 26 }, (_, i) => [hash(i, 61), hash(61, i), hash(i, 62)]);
function airDraw() {
  if (!G || (typeof venueSim !== 'undefined' && venueSim) || G.weather === 'regn' || G.weather === 'sno' || isNight()) return;
  const se = seasonOf()[0]; if (se !== 'host' && se !== 'var') return;
  const c = R.c; c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  const n = se === 'host' ? 26 : 14;
  for (let i = 0; i < n; i++) {
    const L = LEAVES[i], u = (R.time * (.04 + L[2] * .04) + L[0]) % 1, x = ((L[1] + u * .6) % 1) * R.cw, y = u * R.ch * 1.1 - 20;
    c.save(); c.translate(x + Math.sin(R.time * 2 + i) * 18, y); c.rotate(R.time * (1 + L[2]) + i);
    if (se === 'host') { c.fillStyle = ['#e98a3f', '#c9562f', '#e2b33a'][i % 3]; c.beginPath(); c.ellipse(0, 0, 6, 3, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(90,50,20,.6)'; c.lineWidth = .8; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.stroke(); }
    else { c.fillStyle = i % 2 ? '#ffc4d8' : '#fff'; c.beginPath(); c.ellipse(0, 0, 3.4, 2, 0, 0, 7); c.fill(); }
    c.restore();
  }
  c.restore();
}

// ---- klockan: pölar, morgonnyheter och evenemang som börjar ---------------------------------------------
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    if (G.weather === 'regn') G.wetUntil = G.t + 180;
    const m = Math.floor(minOfDay());
    if (m === 7 * 60 + 30) {
      const evs = evList(dayOf());
      if (evs.length) toast(`Idag i stan: ${evs.map(([, E]) => `${E.e} ${E.n} kl ${E.h[0]}–${E.h[1]}`).join(', ')}`, '📅');
    }
    for (const [k, E] of evList(dayOf())) if (m === E.h[0] * 60) { logEv(`${E.n} har börjat på ${PLACES[E.p].n}.`); if (hh().some(s => s.state !== 'away')) toast(`${E.e} ${E.n} har börjat på ${PLACES[E.p].n}! Tryck på pilen för att gå dit.`, E.e); }
  };
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { tidPrims(list); } catch (e) { console.warn(e); } };
  const _render = render;
  render = function () { _render.apply(this, arguments); try { eventGlow(); airDraw(); } catch (e) { } };
}
