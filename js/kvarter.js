/* Liv_Sim 2 – kvarterets händelser.
 *
 *  🎉 Grannfest i parken (sista sommardagen): långbord, grill, ljusslingor och grannar som äter och pratar.
 *  🧹 Städdag i kvarteret (andra vårdagen): grannar plockar skräp längs gatorna och i parken.
 *  🎃 Bus eller godis (sista höstdagen): utklädda barn går mellan husen, och knackar på hos er.
 *  🕯️ Luciatåg i kvarteret (Lucia, på kvällen): tåget går längs trottoaren med ljus och sång.
 *  🛝 Nya lekparken: första våren byggs en ny lekpark i parken, och sedan står den kvar.
 */
'use strict';

Object.assign(MOODLETS, {
  grannfest: { n: 'Mysig grannfest', v: 10, emo: 'glad', dur: 600 },
  stadddag: { n: 'Hjälpte till på städdagen', v: 5, emo: 'glad', dur: 360 },
  godis_gav: { n: 'Delade ut godis till småtroll', v: 4, emo: 'glad', dur: 240 },
  godis_bus: { n: 'Fick toapapper i trädet', v: -3, emo: 'arg', dur: 240 },
  lekpark: { n: 'Lekte i nya lekparken', v: 6, emo: 'glad', dur: 360 }
});
Object.assign(CITY_EVENTS, {
  grannfest: { n: 'Grannfest i parken', e: '🎉', p: 'park', h: [16, 23], when: d => mOf(d) === 7 && dOf(d) <= 7 && wDay(d) === 6 },
  stadddag: { n: 'Städdag i kvarteret', e: '🧹', p: 'park', h: [10, 13], when: d => mOf(d) === 3 && dOf(d) >= 24 && wDay(d) === 6 }
});
// kvarterets egna (utan plats att gå till)
const KQ_EV = {
  godis: { n: 'Bus eller godis', e: '🎃', h: [17, 20.5], when: d => holidayKey(d) === '10-31', msg: 'Utklädda barn går runt i kvarteret och ringer på – ha godis redo!' },
  lucia: { n: 'Luciatåg i kvarteret', e: '🕯️', h: [17, 17.8], when: d => holidayKey(d) === '12-13', msg: 'Luciatåget går genom kvarteret i kväll med ljus och sång.' }
};
const kqNow = k => { const E = KQ_EV[k], h = hourOf(); return E.when(dayOf()) && h >= E.h[0] && h < E.h[1]; };
const kqState = () => G.kq || (G.kq = { godis: -1, lek: null });
Object.assign(CACTS, {
  ev_grannfest: { n: 'Äta och mingla på grannfesten', e: '🍽️', dur: 60, at: ['park'], eff: { hunger: 1, socialt: 1, noje: .6 }, anim: 'eat', meet: .45, mood: 'grannfest', ok: () => evNow('grannfest') },
  ev_stadddag: { n: 'Plocka skräp på städdagen', e: '🧹', dur: 45, at: ['park'], eff: { socialt: .4, energi: -.06, hygien: -.05 }, anim: 'use', meet: .3, mood: 'stadddag', ok: () => evNow('stadddag'),
    done: s => { if (typeof repAdd === 'function') repAdd(3, 'Städdagen'); vlog(s, 'Kvarteret blev skinande rent. Grannarna tackade!'); } },
  lek_ny: { n: 'Leka i nya lekparken', e: '🛝', dur: 40, at: ['park'], eff: { noje: 1.3, energi: -.1 }, anim: 'dance', kidsOnly: 1, meet: .25, mood: 'lekpark', ok: () => kqLekDone() }
});

// ---- nya lekparken -------------------------------------------------------------------------------------
const KQ_LEK = [7.6, .6];                           // i parken (lokalt), 3 × 2,6 rutor
function kqLekDay() { const S = kqState(); if (S.lek == null) { let d = dayOf(); while (sOf(d) !== 'var') d++; S.lek = d; } return S.lek; }
const kqLekStage = () => { const d0 = kqLekDay(), d = dayOf(); return d < d0 ? 0 : d - d0 >= 5 ? 2 : 1; };   // 0 ingen, 1 byggs, 2 klar
const kqLekDone = () => !!G && kqLekStage() === 2;
function kqLekPrims(list, ref) {
  const st = kqLekStage(); if (!st) return;
  const P = PLACES.park, x0 = P.x + KQ_LEK[0], y0 = P.y + KQ_LEK[1], x1 = x0 + 3, y1 = y0 + 2.6, T = R.time, hr = hourOf(), prog = Math.min(1, (dayOf() - kqLekDay() + hr / 24) / 5);
  if (st === 1) {
    // bygget: staket runt, plankhög, och byggarbetare med hjälm på dagen
    P1(list, ref, x0 - .2, y0 - .2, x1 + .2, y1 + .2, 30, c => {
      for (let x = x0; x <= x1 + .01; x += .75) for (const y of [y0 - .1, y1 + .1]) drawBox3(c, x - .03, y - .03, 0, x + .03, y + .03, 26, '#9a9aa6');
      for (let y = y0 + .65; y < y1; y += .75) for (const x of [x0 - .1, x1 + .1]) drawBox3(c, x - .03, y - .03, 0, x + .03, y + .03, 26, '#9a9aa6');
      drawBox3(c, x0 - .1, y1 + .08, 6, x1 + .1, y1 + .12, 20, '#f28c28', { alpha: .85 });
      drawBox3(c, x0 + .3, y0 + .3, 0, x0 + 1.3, y0 + .7, 6, '#c9a27a', { top: '#d9b98a' });
      if (prog > .3) drawBox3(c, x0 + 1.8, y0 + .4, 0, x0 + 1.9, y0 + .5, 20 + prog * 30, '#e2553f');
      if (prog > .55) drawBox3(c, x0 + 1.8, y0 + .4, 20 + prog * 30, x0 + 2.6, y0 + 1.2, 23 + prog * 30, '#f6d04d');
      const [sx, sy] = iso(x0 + 1.5, y1 + .15, 34); c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.roundRect(sx - 44, sy - 9, 88, 16, 4); c.fill(); c.stroke(); c.fillStyle = '#3b3b48'; c.font = 'bold 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('Ny lekpark byggs!', sx, sy + 3);
    });
    if (hr >= 7 && hr < 16 && workday()) for (let i = 0; i < 2; i++) {
      const x = x0 + .8 + i * 1.3 + Math.sin(T * .5 + i * 2) * .3, y = y0 + 1.5 + i * .4;
      P1(list, ref, x - .2, y - .2, x + .2, y + .2, 42, c => { person(c, x, y, 70 + i, T, { s: 1.9, cloth: '#f28c28', pants: '#3b4f8a', hair: '#f6d04d', walk: Math.sin(T * .5 + i * 2) > .6, dir: [i ? -1 : 1, .3] }); });
      pedAdd(x, y, 14, null, '');
    }
    return;
  }
  // klar: rutschkana med torn, klätterställning, gungbräda och sandlåda
  P1(list, ref, x0, y0, x1, y1, 50, c => {
    poly(c, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], '#e8d3a2', null);
    drawBox3(c, x0 + .2, y0 + .2, 0, x0 + 1.1, y0 + 1.1, 3, '#c98d5a', { top: '#f3dfae' });
    drawBox3(c, x0 + 1.6, y0 + .3, 0, x0 + 2.4, y0 + 1.1, 24, '#3fa7d6', { top: '#e2553f' });
    drawBox3(c, x0 + 1.6, y0 + .3, 24, x0 + 2.4, y0 + 1.1, 46, '#3fa7d6', { alpha: 0 });
    for (const [a, b] of [[1.62, .32], [2.32, .32], [1.62, 1.02], [2.32, 1.02]]) drawBox3(c, x0 + a, y0 + b, 24, x0 + a + .06, y0 + b + .06, 48, '#3fa7d6');
    drawBox3(c, x0 + 1.55, y0 + .25, 48, x0 + 2.45, y0 + 1.15, 54, '#e2553f', { top: '#ff7a5c' });
    for (let k = 0; k < 6; k++) drawBox3(c, x0 + 2.4 + k * .1, y0 + .5, 22 - k * 4, x0 + 2.52 + k * .1, y0 + .9, 25 - k * 4, '#f6d04d');
    drawBox3(c, x0 + .3, y0 + 1.7, 0, x0 + .36, y0 + 1.76, 10, '#8a5a3b'); { const tilt = Math.sin(T * 1.6) * 6; drawBox3(c, x0 + .05, y0 + 1.68, 10 + tilt, x0 + .7, y0 + 1.78, 12 + tilt, '#5fbf6f'); }
    for (let k = 0; k < 4; k++) drawBox3(c, x0 + 1.2 + k * .35, y0 + 1.9, 0, x0 + 1.26 + k * .35, y0 + 1.96, 36, '#a05bd6');
    for (let k = 0; k < 3; k++) drawBox3(c, x0 + 1.2, y0 + 1.9, 10 + k * 12, x0 + 2.31, y0 + 1.96, 12 + k * 12, '#a05bd6');
  });
}

// ---- grannfest i parken --------------------------------------------------------------------------------
function kqFestPrims(list, ref) {
  if (!evNow('grannfest')) return;
  const P = PLACES.park, fx = P.x + 13.8, fy = P.y + 13, T = R.time, pool = (G.npcs || []).filter(n => n.stage !== 'bebis' && !(typeof atHouse === 'function' && atHouse(n)) && !bortrest(n));
  const tables = [[fx - 2.2, fx + .6, fy - .9], [fx - 2.2, fx + .6, fy + .9]];
  tables.forEach(([a, b, y], ti) => {
    P1(list, ref, a - .1, y - .6, b + .1, y + .6, 22, c => {
      drawBox3(c, a, y - .3, 15, b, y + .3, 17, '#f4f1ea', { top: '#ffffff' });
      for (const xx of [a + .1, b - .15]) drawBox3(c, xx, y - .25, 0, xx + .06, y + .25, 15, '#8a5a3b');
      for (const sd of [-1, 1]) drawBox3(c, a, y + sd * .55 - .1, 8, b, y + sd * .55 + .1, 10, '#8a5a3b');
      for (let k = 0; k < 6; k++) { const [sx, sy] = iso(a + .3 + k * .45, y + (k % 2 ? .1 : -.1), 17); c.beginPath(); c.ellipse(sx, sy, 4, 2, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = .6; c.stroke(); c.beginPath(); c.arc(sx, sy - 1, 1.6, 0, 7); c.fillStyle = ['#e2553f', '#5fbf6f', '#f6d04d'][k % 3]; c.fill(); }
    });
    // grannarna sitter på bänkarna och äter och pratar
    for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) {
      const n = pool.length ? pool[(ti * 10 + k * 2 + (sd > 0 ? 1 : 0)) % pool.length] : null; if (!n || (k + ti + (sd > 0 ? 1 : 0)) % 4 === 3) continue;
      const x = a + .35 + k * .55, yy = y + sd * .58, kid = n.stage === 'barn', sc = kid ? 1.35 : n.stage === 'tonaring' ? 1.6 : 1.9;
      P1(list, ref, x - .15, yy - .15, x + .15, yy + .15, 30, c => { c.save(); const [ox, oy] = iso(x, yy, 0); c.translate(ox, oy - 6); c.scale(1, .62); c.translate(-ox, -oy); person(c, x, yy, n.id, T, { s: sc, dir: [0, -sd], talk: (k + ti) % 2 === 0, ...lookCol(n) }); c.restore(); });
      pedAdd(x, yy, 10, n, 'Äter på grannfesten');
    }
  });
  // grillen och den som grillar
  const gx = fx + 1.6, gy = fy;
  P1(list, ref, gx - .2, gy - .2, gx + .2, gy + .2, 20, c => { f3Mark(c, 'grill', gx, gy); for (const [lx, ly] of [[-.12, -.1], [.12, -.1], [0, .12]]) drawBox3(c, gx + lx - .02, gy + ly - .02, 0, gx + lx + .02, gy + ly + .02, 12, '#3b3b48'); const [sx, sy] = iso(gx, gy, 14); c.beginPath(); c.ellipse(sx, sy, 10, 5, 0, 0, Math.PI); c.fillStyle = '#2a2a33'; c.fill(); });
  P1(list, ref, gx - .1, gy - .1, gx + .1, gy + .1, 70, c => smoke(c, gx, gy, 16, T));
  if (pool.length) { const n = pool[3 % pool.length]; personAt(list, ref, gx + .45, gy + .3, n.id, { ...lookCol(n), dir: [-1, -.4] }); pedAdd(gx + .45, gy + .3, 14, n, 'Grillar på grannfesten'); }
  // barn som springer runt borden
  const kids = pool.filter(n => n.stage === 'barn');
  kids.slice(0, 3).forEach((n, i) => { const a = T * (.5 + i * .1) + i * 2.1, x = fx - .8 + Math.cos(a) * 3, y = fy + Math.sin(a) * 2.1; kidFig(list, ref, x, y, n, n.id, { walk: 1, dir: [-Math.sin(a), Math.cos(a)], txt: 'Leker på grannfesten' }); });
  // ljusslinga mellan stolparna
  const poles = [[fx - 2.6, fy - 1.6], [fx + 1, fy - 1.6], [fx + 1, fy + 1.6], [fx - 2.6, fy + 1.6]];
  P1(list, ref, fx - 2.7, fy - 1.7, fx + 1.1, fy + 1.7, 60, c => { for (const [x, y] of poles) drawBox3(c, x - .03, y - .03, 0, x + .03, y + .03, 54, '#8a5a3b'); lightString(c, [...poles, poles[0]], 52, 2); });
  if (typeof KV !== 'undefined' && KV.glow && darkness() > .15) for (const [x, y] of poles) KV.glow.push([x, y, 52, 70, '255,215,140', .35]);
}

// ---- städdag ----------------------------------------------------------------------------------------------
function kqStadPrims(list, ref) {
  if (!evNow('stadddag')) return;
  const T = R.time;
  households().slice(0, 8).forEach((h, i) => {
    const q = homeGeo(h), A = typeof famAdultsHome === 'function' ? famAdultsHome(h) : []; if (!A.length || q.f < 0) return;
    const n = A[0], y = q.L.y1 + .5, x = q.L.x0 + 1 + ((Math.sin(T * .12 + i) + 1) / 2) * (q.L.x1 - q.L.x0 - 2), d = Math.cos(T * .12 + i) > 0 ? 1 : -1;
    P1(list, ref, x - .25, y - .25, x + .25, y + .25, 44, c => { person(c, x, y, n.id, T, { s: 1.9, walk: 1, dir: [d, 0], ...lookCol(n) }); drawBox3(c, x - .2 * d - .07, y + .15, 2, x - .2 * d + .07, y + .29, 14, '#2a2a33'); const [hx, hy] = iso(x + .2 * d, y + .12, 12), [gx, gy] = iso(x + .32 * d, y + .2, 0); c.strokeStyle = '#5fbf6f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(gx, gy); c.stroke(); });
    pedAdd(x, y, 14, n, 'Plockar skräp på städdagen');
  });
  const P = PLACES.park, cx = P.x + 1.2, cy = P.y + 1.2;
  P1(list, ref, cx - .6, cy - .4, cx + .6, cy + .4, 30, c => { drawBox3(c, cx - .6, cy - .4, 0, cx + .6, cy + .4, 26, '#3f7a4a', { top: '#2f5a3f' }); const [sx, sy] = iso(cx, cy + .4, 16); c.fillStyle = '#fff'; c.font = 'bold 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('♻️ Städdag', sx, sy); });
}

// ---- bus eller godis --------------------------------------------------------------------------------------
const KQ_COSTUME = [
  { n: 'spöke', cloth: '#f4f4f4', pants: '#f4f4f4', hair: '#f4f4f4', skin: '#f4f4f4' },
  { n: 'pumpa', cloth: '#f28c28', pants: '#3f7a4a' },
  { n: 'häxa', cloth: '#3b2a4a', pants: '#3b2a4a', hat: '#2a2233' },
  { n: 'skelett', cloth: '#2a2a33', pants: '#2a2a33' },
  { n: 'vampyr', cloth: '#2a2a33', pants: '#2a2a33', hat: null, cape: '#c0303a' }
];
function kqGodisPrims(list, ref) {
  if (!kqNow('godis')) return;
  const hs = households().filter(h => homeGeo(h).f > 0); if (!hs.length) return;
  const kids = (G.npcs || []).filter(n => n.stage === 'barn' || n.stage === 'tonaring'), hr = hourOf(), T = R.time;
  for (let g = 0; g < 3; g++) {
    const step = (hr - 17) * 60 / 14 + g * 2.3, hi = Math.floor(step) % hs.length, u = step % 1, q = homeGeo(hs[(hi + g * 3) % hs.length]);
    const sw = [q.door + .6, q.L.y1 + .5], dr = [q.door + .3, q.hy + q.hd + .5];
    const v = u < .4 ? u / .4 : u < .65 ? 1 : 1 - (u - .65) / .35, x = sw[0] + (dr[0] - sw[0]) * v, y = sw[1] + (dr[1] - sw[1]) * v, at = u >= .4 && u < .65;
    for (let k = 0; k < 3; k++) {
      const n = kids.length ? kids[(g * 3 + k) % kids.length] : null, C = KQ_COSTUME[(g * 3 + k + dayOf()) % KQ_COSTUME.length], kx = x + (k - 1) * .3, ky = y + (k === 1 ? .2 : 0);
      P1(list, ref, kx - .2, ky - .2, kx + .2, ky + .2, 40, c => {
        person(c, kx, ky, (n ? n.id : k) + 5, T, { s: n && n.stage === 'tonaring' ? 1.6 : 1.35, walk: !at, dir: at ? [0, -1] : [0, u < .4 ? -1 : 1], ...C });
        const sc = n && n.stage === 'tonaring' ? 1.6 : 1.35;
        if (C.hat) { const [hx, hy] = iso(kx, ky, 30 * sc); c.fillStyle = C.hat; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(hx - 8, hy); c.lineTo(hx + 8, hy); c.lineTo(hx + 1, hy - 16); c.closePath(); c.fill(); c.stroke(); }
        if (C.n === 'spöke') { const [ex, ey] = iso(kx, ky, 24 * sc); c.fillStyle = '#2a2a33'; c.fillRect(ex - 3, ey - 2, 2, 3); c.fillRect(ex + 1, ey - 2, 2, 3); }
        if (C.n === 'skelett') { const [ex, ey] = iso(kx, ky, 12 * sc); c.strokeStyle = '#fff'; c.lineWidth = 1.2; c.beginPath(); for (let r = 0; r < 3; r++) { c.moveTo(ex - 4, ey - r * 3); c.lineTo(ex + 4, ey - r * 3); } c.stroke(); }
        drawBox3(c, kx + .1, ky + .04, 4, kx + .2, ky + .12, 11, '#f28c28');
        if (at && k === 1) { const [bx, by] = iso(kx, ky, 40 * sc); c.font = 'bold 10px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 3; c.strokeText('Bus eller godis!', bx, by - 6); c.fillText('Bus eller godis!', bx, by - 6); }
      });
      if (n) pedAdd(kx, ky, 12, n, `Klädd som ${C.n} – bus eller godis`);
    }
  }
}
EVENTS.kq_godis = { t: () => '🎃 Bus eller godis!', w: 0, who: () => false,
  text: () => 'Det ringer på dörren. Utanför står ett spöke, en pumpa och en liten häxa med godispåsar: "Bus eller godis?!"',
  opts: [
    { n: 'Ge dem godis (30 kr)', w: s => 3 + T(s, 'glad', 'social') * 2, fn: s => { if (typeof spend === 'function') spend(30, 'Godis till småtroll'); for (const m of hh()) if (m.state !== 'away') addMood(m, 'godis_gav'); if (typeof repAdd === 'function') repAdd(2, 'Bus eller godis'); return 'Barnen jublade och sprang vidare till nästa hus. 🍬'; } },
    { n: 'Släck lamporna och låtsas att ingen är hemma', w: s => .8 + T(s, 'lat', 'enstoring') * 2, fn: s => { if (chance(.45)) { for (const m of hh()) if (m.state !== 'away') addMood(m, 'godis_bus'); kqState().tp = dayOf(); return 'Busigt! På morgonen hänger det toapapper i trädet på tomten. 🧻'; } return 'Det blev tyst utanför. Barnen gick vidare.'; } }
  ] };

// ---- luciatåg i kvarteret ---------------------------------------------------------------------------------
function kqLuciaPrims(list, ref) {
  if (!kqNow('lucia')) return;
  const h = households().find(x => homeGeo(x).f > 0); if (!h) return;
  const q = homeGeo(h), y = q.L.y1 + .5, u = (hourOf() - 17) / .8, xs = q.L.x0 - 8, xe = q.L.x1 + 10, T = R.time;
  const kids = (G.npcs || []).filter(n => n.stage === 'barn' || n.stage === 'tonaring');
  for (let i = 0; i < 7; i++) {
    const x = xs + (xe - xs) * u - i * .55, n = kids.length ? kids[i % kids.length] : null, lucia = i === 0, boy = i === 3 || i === 5, tomte = i === 6;
    const col = tomte ? { cloth: '#c0303a', pants: '#c0303a' } : { cloth: '#ffffff', pants: '#ffffff' };
    P1(list, ref, x - .2, y - .2, x + .2, y + .2, 46, c => {
      const sc = 1.45; person(c, x, y, (n ? n.id : i) + 2, T * .6, { s: sc, walk: 1, dir: [1, 0], ...(n ? lookCol(n) : {}), ...col });
      if (lucia) for (let k = 0; k < 4; k++) { const [cx, cy] = iso(x + (k - 1.5) * .05, y, 34 * sc / 1.35 + 6); c.fillStyle = '#fff'; c.fillRect(cx - 1, cy - 6, 2, 6); c.beginPath(); c.ellipse(cx, cy - 8, 1.6, 2.6 + Math.sin(T * 9 + k) * .4, 0, 0, 7); c.fillStyle = '#ffcf4a'; c.fill(); }
      else if (boy) { const [hx, hy] = iso(x, y, 34 * sc / 1.35 + 2); c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(hx - 6, hy); c.lineTo(hx + 6, hy); c.lineTo(hx, hy - 20); c.closePath(); c.fill(); c.stroke(); c.font = '7px sans-serif'; c.textAlign = 'center'; c.fillText('⭐', hx, hy - 6); }
      else if (tomte) { const [hx, hy] = iso(x, y, 34 * sc / 1.35 + 2); c.fillStyle = '#c0303a'; c.beginPath(); c.moveTo(hx - 6, hy); c.lineTo(hx + 6, hy); c.lineTo(hx + 7, hy - 12); c.closePath(); c.fill(); }
      if (!boy && !tomte) { const [cx, cy] = iso(x + .12, y + .05, 16); c.fillStyle = '#fff'; c.fillRect(cx - 1.2, cy - 8, 2.4, 8); c.beginPath(); c.ellipse(cx, cy - 10, 1.8, 3 + Math.sin(T * 9 + i) * .5, 0, 0, 7); c.fillStyle = '#ffcf4a'; c.fill(); }
      if (i === 2) { const ph = (T * .7) % 1, [nx, ny] = iso(x, y, 60 + ph * 30); c.globalAlpha = 1 - ph; c.font = '13px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('♪', nx, ny); c.globalAlpha = 1; }
    });
    if (n) pedAdd(x, y, 12, n, lucia ? 'Är lucia i luciatåget' : 'Går i luciatåget');
    if (typeof KV !== 'undefined' && KV.glow && !boy && !tomte) KV.glow.push([x, y, 30, 26, '255,200,110', .45]);
  }
}
// toapapper i trädet på tomten dagen efter busandet (syns ovanför vardagsrummet på familjens tomt)
function kqTpPrims(list, ref) {
  const S = kqState(); if (S.tp == null || dayOf() - S.tp > 1) return;
  const t = (G.objs || []).find(o => OBJ[o.t] && /trad|ek|bjork|gran|tall|lonn|tree/.test(o.t)); if (!t) return;
  const x = t.x + .5, y = t.y + .5;
  P1(list, ref, x - .6, y - .6, x + .6, y + .6, 110, c => { c.strokeStyle = '#ffffff'; c.lineWidth = 3; for (let k = 0; k < 6; k++) { const [ax, ay] = iso(x + (hash(k, 1) - .5) * 1, y + (hash(1, k) - .5) * 1, 80 + hash(k, 2) * 20), sw = Math.sin(R.time * 1.5 + k) * 3; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + 6 + sw, ay + 20, ax + 2 + sw, ay + 40 + hash(k, 3) * 20); c.stroke(); } });
}

function kqPrims(list) {
  if (!G || !G.npcs) return; const ref = { k: 'deco' };
  for (const f of [kqLekPrims, kqFestPrims, kqStadPrims, kqGodisPrims, kqLuciaPrims, kqTpPrims]) try { f(list, ref); } catch (e) { console.warn(f.name, e); }
}
function kqMinute() {
  if (!G) return; const S = kqState(), m = Math.round(hourOf() * 60), d = dayOf();
  for (const [k, E] of Object.entries(KQ_EV)) if (E.when(d) && m === Math.round(E.h[0] * 60) && hh().some(s => s.state !== 'away')) { toast(`${E.e} ${E.n}! ${E.msg}`, E.e); logEv(`${E.n} i kvarteret.`); }
  if (kqNow('godis') && hourOf() >= 18 && S.godis !== d) { const s = hh().find(m => m.state !== 'away' && isAdult(m) && !asleep(m)); if (s) { S.godis = d; evFire('kq_godis', s, {}); } }
  if (kqLekStage() === 2 && S.lekNews !== true) { S.lekNews = true; if (dayOf() - kqLekDay() <= 6) { toast('🛝 Nya lekparken i Stadsparken är klar! Barnen kan leka där.', '🛝'); logEv('Den nya lekparken i parken invigdes.'); } }
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { kqPrims(list); } catch (e) { console.warn(e); } };
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); try { kqMinute(); } catch (e) { console.warn(e); } };
}
