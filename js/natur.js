// ---- Natur och väder: kraftigt väder, himlen, djurliv efter årstid och ljudkuliss ----
const nat = () => { if (!G.nat) G.nat = { plan: [], yWx: null, shown: {} }; return G.nat; };
const WXEV = {
  aska: { n: 'Åska', e: '⛈️', warn: 'Varning för åska', msg: 'Åskan mullrar över stan! Blixtarna lyser upp himlen.' },
  storm: { n: 'Storm', e: '🌪️', warn: 'Stormvarning', msg: 'Det blåser upp till storm! Träden böjer sig i vinden.' },
  dimma: { n: 'Dimma', e: '🌫️', warn: 'Tät dimma på morgonen', msg: 'Tjock dimma ligger över stan i morse.' },
  hetta: { n: 'Värmebölja', e: '🥵', warn: 'Värmebölja – drick mycket vatten', msg: 'Det är stekhett idag! Perfekt glassväder.' },
  isgata: { n: 'Isgata', e: '🧊', warn: 'Halkvarning: isgata', msg: 'Isgata i morse – akta så ni inte halkar!' },
  norrsken: { n: 'Norrsken', e: '🌌', warn: 'Chans till norrsken i kväll', msg: 'Norrsken på himlen! Gröna och lila slöjor dansar.', night: 1 },
  stjarnfall: { n: 'Stjärnfall', e: '💫', warn: 'Klar natt – håll utkik efter stjärnfall', msg: '', night: 1 },
  regnbage: { n: 'Regnbåge', e: '🌈', warn: '', msg: 'En regnbåge syns över stan efter regnet!' }
};
Object.assign(MOODLETS, {
  askradd: { n: 'Rädd för åskan', v: -5, emo: 'spand', dur: 120 },
  norrsken: { n: 'Såg norrsken', v: 7, emo: 'glad', dur: 600 },
  stjarnfall: { n: 'Önskade på ett stjärnfall', v: 6, emo: 'glad', dur: 480 },
  regnbage: { n: 'Såg en regnbåge', v: 4, emo: 'glad', dur: 300 },
  varmt: { n: 'Alldeles för varmt', v: -3, emo: 'obekvam', dur: 120 },
  halkade: { n: 'Halkade på isen', v: -4, emo: 'obekvam', dur: 180 },
  fullmane: { n: 'Romantisk fullmåne', v: 4, emo: 'flortig', dur: 300 },
  stromlost: { n: 'Mysigt med levande ljus', v: 3, emo: 'avslappnad', dur: 180 }
});
const MOON = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
const moonPhase = () => dayOf() % 8;
function skyTag() { const e = wxNow(); return (darkness() > .25 ? ' ' + MOON[moonPhase()] : '') + (e && !WXEV[e.k].night ? ' · ' + WXEV[e.k].e + ' ' + WXEV[e.k].n : ''); }
const wxNow = (k) => { const N = G && G.nat; if (!N) return null; return N.plan.find(p => G.t >= p.from && G.t < p.until && (!k || p.k === k)) || null; };

// ---- dagens väderplan (görs vid midnatt, syns i Lokalbladet) ------------------------------------------------
function planDay() {
  const N = nat(), d0 = dayOf() * 1440, se = seasonOf()[0], w = G.weather, P = [], add = (k, a, b) => P.push({ k, from: d0 + a * 60, until: d0 + b * 60 });
  if (w === 'regn' && se !== 'vinter' && chance(.3)) { const a = 13 + rnd(4); add('aska', a, a + 1.5 + Math.random() * 1.5); }
  if ((w === 'regn' || w === 'moln') && (se === 'host' || se === 'vinter') && chance(.15)) { const a = 10 + rnd(8); add('storm', a, a + 3 + rnd(3)); }
  if (w === 'moln' && (se === 'host' || se === 'var') && chance(.4)) add('dimma', 4.5, 9.5);
  if (w === 'sol' && se === 'sommar' && chance(.4)) add('hetta', 11, 18.5);
  if (se === 'vinter' && N.yWx === 'sno' && w !== 'sno' && chance(.6)) add('isgata', 5, 11);
  if (N.yWx === 'regn' && w !== 'regn' && chance(.5)) add('regnbage', 8.5, 11);
  if (se === 'vinter' && w !== 'sno' && w !== 'regn' && chance(.35)) add('norrsken', 21, 26);
  if ((w === 'sol' || w === 'moln') && chance(.2)) { const a = 22 + Math.random() * 3; add('stjarnfall', a, a + .05); }
  N.plan = P; N.shown = {};
}
{
  const _nd = newDay;
  newDay = function () { const last = G.lastDay, y = G.weather; _nd.apply(this, arguments); if (G.lastDay !== last) { nat().yWx = y; planDay(); } };
}
function natMinute() {
  const N = nat(), home = hh().filter(s => present(s) && s.state !== 'away');
  for (const p of N.plan) {
    if (G.t < p.from || G.t >= p.until || N.shown[p.k]) continue;
    N.shown[p.k] = 1; const E = WXEV[p.k];
    if (p.k === 'stjarnfall') { N.shoot = R.time; const awake = home.filter(s => !asleep(s) && stageIdx(s) >= 1); if (awake.length) { const s = pick(awake); addMood(s, 'stjarnfall'); toast(`💫 Ett stjärnfall! ${s.name} blundade och önskade sig något.`, '💫', s); } continue; }
    if (E.msg && (home.length || p.k === 'norrsken')) toast(E.msg, E.e);
    logEv(`${E.e} ${E.n} i stan.`);
    if (p.k === 'norrsken' || p.k === 'regnbage') for (const s of home) if (!asleep(s) && stageIdx(s) >= 1) addMood(s, p.k);
  }
  const m = minOfDay();
  // åska: barn blir rädda, ibland går strömmen
  const ak = wxNow('aska');
  if (ak && m % 20 === 0) for (const s of home) if (s.stage === 'barn' && !hasTrait(s, 'aktiv')) addMood(s, 'askradd');
  if (ak && !N.out && !ak.outDone && chance(.006)) { ak.outDone = 1; N.out = G.t + 60 + rnd(120); N.pw = G.power; G.power = false; worldDirty = true; for (const o of G.objs) if (OBJ[o.t] && OBJ[o.t].el) o.on = 0; if (home.length) toast('⚡ Blixten slog ner – strömmen gick! Tänd några ljus och vänta.', '🕯️'); for (const s of home) if (isAdult(s) && hasTrait(s, 'romantisk')) addMood(s, 'stromlost'); }
  if (N.out && G.t >= N.out) { N.out = 0; if (N.pw !== false && (typeof billPowerOk === 'function' ? billPowerOk() : (G.bills || []).length < 3)) G.power = true; worldDirty = true; if (home.length) toast('💡 Strömmen är tillbaka!', '💡'); }
  // värmebölja och isgata
  if (wxNow('hetta') && m % 30 === 0) for (const s of home) { needAdd(s, 'hygien', -4); if (isAdult(s) && !hasTrait(s, 'aktiv') && chance(.3)) addMood(s, 'varmt'); }
  if (wxNow('isgata')) for (const s of home) if (s.path && s.path.length && roomAt(Math.floor(s.x), Math.floor(s.y)) === 0 && chance(.004)) { addMood(s, 'halkade'); bubble(s, '💫', 3); toast(`${s.name} halkade på isgatan! Aj aj.`, '🧊', s); }
  // storm: grenar blåser ner i trädgården
  if (wxNow('storm') && m % 30 === 0 && typeof home2 === 'function') home2().branches = Math.min(100, (home2().branches || 0) + 12);
  if (darkness() > .3 && moonPhase() === 4 && m === 22 * 60) for (const s of home) if (hasTrait(s, 'romantisk') && !asleep(s)) addMood(s, 'fullmane');
}

// ---- grenar efter stormen (trädgårdssyssla) ------------------------------------------------------------------
if (typeof CHORES !== 'undefined') CHORES.grenar = { n: 'Plocka upp grenar', e: '🪵', need: H => (H.branches || 0) >= 10, k: 'branches', mood: null, min: 1 };
{
  const _dg = drawGround;
  drawGround = function (c) {
    _dg.apply(this, arguments);
    if (!G || !G.home2 || !(G.home2.branches >= 10)) return;
    const n = Math.min(7, Math.ceil(G.home2.branches / 15)), tiles = [];
    for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x, y) === 0 && !OCC[y][x] && G.lot.floor[y][x] < 0) tiles.push([x, y]);
    for (let i = 0; i < n && tiles.length; i++) {
      const [tx, ty] = tiles[Math.floor(hash(i, 41) * tiles.length)], a = hash(i, 7) * 3, [bx, by] = iso(tx + .5, ty + .5, 1);
      c.strokeStyle = '#6b4a2a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - Math.cos(a) * 14, by - Math.sin(a) * 6); c.lineTo(bx + Math.cos(a) * 14, by + Math.sin(a) * 6); c.stroke();
      c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 6, by - 7); c.moveTo(bx - 5, by + 1); c.lineTo(bx - 9, by - 5); c.stroke();
      for (const [lx, ly] of [[bx + 6, by - 8], [bx - 9, by - 6]]) { c.beginPath(); c.ellipse(lx, ly, 3.5, 2, a, 0, 7); c.fillStyle = seasonOf()[0] === 'host' ? '#e98a3f' : '#5f9a3a'; c.fill(); }
    }
  };
}

// ---- träden svajar i vinden ------------------------------------------------------------------------------------
{
  const _tr = tree;
  tree = function (c, x, y) {
    const st = G && G.nat && wxNow('storm'), amp = st ? .14 : G && G.weather === 'regn' ? .035 : .015;
    const k = Math.sin((R.time || 0) * (st ? 2.6 : 1.1) + x * .7 + y * .3) * amp + (st ? .08 : 0);
    const by = iso(x, y, 0)[1];
    c.save(); c.transform(1, 0, k, 1, -k * by, 0);
    try { return _tr.apply(this, arguments); } finally { c.restore(); }
  };
}

// ---- djurliv: rita i staden och på tomten ------------------------------------------------------------------------
function hare(c, x, y, T, k) { const [sx, sy] = iso(x, y, 0), hop = Math.abs(Math.sin(T * 5 + k)) * 6; c.fillStyle = seasonOf()[0] === 'vinter' ? '#fbfdff' : '#b39a7a'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.ellipse(sx, sy - 7 - hop, 9, 6, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(sx + 7, sy - 12 - hop, 4.5, 0, 7); c.fill(); c.stroke(); for (const dx of [5, 8]) { c.beginPath(); c.ellipse(sx + dx, sy - 21 - hop, 1.6, 6, .2, 0, 7); c.fill(); c.stroke(); } c.fillStyle = '#2a2a33'; c.beginPath(); c.arc(sx + 9, sy - 13 - hop, 1, 0, 7); c.fill(); }
function hedgehog(c, x, y, T, dir) { const [sx, sy] = iso(x, y, 0); c.save(); c.translate(sx, sy); c.scale(dir, 1); c.fillStyle = '#6b4a2a'; c.beginPath(); c.ellipse(0, -6, 10, 6.5, 0, Math.PI, 0); c.lineTo(10, -2); c.lineTo(-10, -2); c.closePath(); c.fill(); c.strokeStyle = '#3b2a1a'; c.lineWidth = 1; for (let i = -8; i <= 8; i += 3) { c.beginPath(); c.moveTo(i, -8 + Math.abs(i) * .25); c.lineTo(i - 2, -13 + Math.abs(i) * .4); c.stroke(); } c.fillStyle = '#d9b48a'; c.beginPath(); c.ellipse(10, -4, 5, 3.4, 0, 0, 7); c.fill(); c.fillStyle = '#2a2a33'; c.beginPath(); c.arc(14.5, -4, 1.4, 0, 7); c.fill(); c.restore(); }
function cityAnimals(list) {
  const se = seasonOf()[0], hr = hourOf(), T = R.time, ref = { k: 'deco' };
  // harar i skogsbrynet i gryning och skymning, med spår i snön på vintern
  if ((hr >= 5 && hr < 8.5) || (hr >= 17 && hr < 21)) for (let i = 0; i < 4; i++) {
    const cyc = Math.floor(T / 30 + i * .37), u = (T / 30 + i * .37) % 1, bx = [-40, 30, 62, -10][i], by = [-27, -27, 20, 59][i], dx = hash(cyc, i) > .5 ? 1 : -1;
    const x = bx + (u - .5) * 8 * dx, y = by + Math.sin(u * 6 + i) * .6;
    P1(list, ref, x - .3, y - .3, x + .3, y + .3, 26, c => {
      if (se === 'vinter') { c.fillStyle = 'rgba(120,140,160,.5)'; for (let k = 1; k < 9; k++) { const tx = x - dx * k * .45, [px, py] = iso(tx, y + Math.sin((u - k * .05) * 6 + i) * .6, 0); c.beginPath(); c.ellipse(px - 2, py, 1.6, 1, 0, 0, 7); c.ellipse(px + 2, py + 1, 1.6, 1, 0, 0, 7); c.fill(); } }
      c.save(); if (dx < 0) { const [cx] = iso(x, y, 0); c.translate(cx * 2, 0); c.scale(-1, 1); } hare(c, x, y, T, i); c.restore();
    });
  }
}
function homeAnimals(list) {
  const se = seasonOf()[0], hr = hourOf(), T = R.time;
  // igelkott som promenerar över gräsmattan i skymningen
  if ((se === 'sommar' || se === 'host') && hr >= 19.5 && hr < 23 && G.weather !== 'regn') {
    const u = (T / 70) % 1, dir = Math.floor(T / 70) % 2 ? 1 : -1, x = dir > 0 ? .5 + u * 17 : 17.5 - u * 17, y = 10.6 + Math.sin(u * 9) * .3;
    if (roomAt(Math.floor(x), Math.floor(y)) === 0) list.push({ x0: x - .3, x1: x + .3, y0: y - .2, y1: y + .2, z0: 0, z1: 14, ref: { k: 'deco' }, draw: c => hedgehog(c, x, y, T, dir) });
  }
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { cityAnimals(list); } catch (e) { console.warn(e); } };
  const _cp = carPrims;
  carPrims = function (list) { _cp.apply(this, arguments); try { homeAnimals(list); } catch (e) { tyst(e); } };
}

// ---- skärmeffekter: blixtar, dimma, norrsken, regnbåge, flyttfåglar, fjärilar och eldflugor ----------------------------
const FLIES = Array.from({ length: 26 }, (_, i) => [hash(i, 1), hash(1, i), hash(i, i + 3)]);
function butterfly(c, sx, sy, T, k, z) { const fl = Math.abs(Math.sin(T * 14 + k)) * .8 + .2, col = ['#ff7eb6', '#f6d04d', '#fff', '#a05bd6', '#f28c28'][k % 5], r = 4.5 * z; c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = .8; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(sx + s * r * .6 * fl, sy, r * fl, r * .8, s * .5, 0, 7); c.fill(); c.stroke(); } c.fillStyle = '#2a2a33'; c.fillRect(sx - .8, sy - r * .6, 1.6, r * 1.2); }
function bee(c, sx, sy, T, k, z) { c.fillStyle = '#f6d04d'; c.beginPath(); c.ellipse(sx, sy, 3 * z, 2.2 * z, 0, 0, 7); c.fill(); c.fillStyle = '#2a2a33'; c.fillRect(sx - .6 * z, sy - 2 * z, 1.2 * z, 4 * z); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(sx, sy - 3 * z, 2 * z, 1.4 * z * Math.abs(Math.sin(T * 30 + k)), 0, 0, 7); c.fill(); }
function flowerSpots() {
  const out = [], P = PLACES.park, T0 = PLACES.torg;
  out.push([P.x + 3, P.y + 14], [P.x + 15, P.y + 2], [P.x + 8, P.y + 11], [T0.x + 4, T0.y + 7], [T0.x + 10, T0.y + 2]);
  if (typeof households === 'function') for (const h of households()) { const q = homeGeo(h); if (q.S.flowers || q.S.roses || q.S.veg) out.push([q.hx + 2, q.hy + q.hd + .5]); }
  for (const o of G.objs) if (o.t === 'blommor' || (OBJ[o.t] && OBJ[o.t].cat === 'ute' && /blom|ros/i.test(OBJ[o.t].n))) out.push(objCenter(o));
  return out;
}
let natCache = { t: -1, spots: [] };
function natOverlay() {
  if (!G || UI.mode !== 'live' || (typeof venueSim !== 'undefined' && venueSim)) return;
  const c = R.c, T = R.time, z = R.cam.z, se = seasonOf()[0], hr = hourOf(), dk = darkness(), W0 = R.cw, H0 = R.ch;
  c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  // fjärilar och bin vid blommor
  if ((se === 'var' || se === 'sommar') && hr > 8 && hr < 19 && (G.weather === 'sol' || G.weather === 'moln') && z > .4) {
    if (natCache.t !== Math.floor(G.t / 60)) natCache = { t: Math.floor(G.t / 60), spots: flowerSpots() };
    natCache.spots.forEach(([fx, fy], i) => { for (let k = 0; k < 2; k++) { const a = T * (.6 + k * .25) + i * 2 + k * 3, x = fx + Math.cos(a) * 1.1, y = fy + Math.sin(a * 1.3) * .8, [sx, sy] = worldToScreen(x, y, 26 + Math.sin(a * 3) * 10); if (sx < -20 || sy < -20 || sx > W0 + 20 || sy > H0 + 20) continue; (k ? bee : butterfly)(c, sx, sy, T, i + k, Math.max(.8, z)); } });
  }
  // ankungar efter mamma anka på våren
  if (se === 'var' && hr > 7 && hr < 19) { const P = PLACES.park, px = P.x + 3.5, py = P.y + 3; for (let k = 0; k < 5; k++) { const a = T * .25 - k * .45, [sx, sy] = worldToScreen(px + Math.cos(a) * 1.15, py + Math.sin(a) * .8, 1), fd = (-Math.sin(a) * 1.15 - Math.cos(a) * .8) < 0 ? -1 : 1; c.save(); c.translate(sx, sy); c.scale(fd, 1); c.translate(-sx, -sy); const r = (k ? 3.4 : 5.5) * Math.max(.7, z); c.fillStyle = k ? '#f6d04d' : '#8a6a44'; c.beginPath(); c.ellipse(sx, sy, r * 1.3, r * .9, 0, 0, 7); c.fill(); c.beginPath(); c.arc(sx + r, sy - r * .8, r * .6, 0, 7); c.fill(); c.fillStyle = '#f28c28'; c.fillRect(sx + r * 1.5, sy - r, r * .6, r * .35); c.restore(); } }
  // eldflugor sommarnätter
  if (se === 'sommar' && dk > .3 && G.weather !== 'regn') for (const [i, f] of FLIES.entries()) { const base = i % 2 ? [PLACES.park.x + 9, PLACES.park.y + 9] : [9, 8], x = base[0] + (f[0] - .5) * 12 + Math.sin(T * .3 + i) * .8, y = base[1] + (f[1] - .5) * 9 + Math.cos(T * .25 + i) * .8, [sx, sy] = worldToScreen(x, y, 20 + f[2] * 30), a = Math.max(0, Math.sin(T * 2 + i * 1.7)); if (a < .1) continue; const g = c.createRadialGradient(sx, sy, 0, sx, sy, 9 * z + 3); g.addColorStop(0, `rgba(230,255,120,${a})`); g.addColorStop(1, 'rgba(230,255,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, 9 * z + 3, 0, 7); c.fill(); }
  // flyttfåglar i plogform på hösten
  if (se === 'host' && dk < .2 && G.weather !== 'regn') { const per = 50, u = (T % per) / per; if (hash(Math.floor(T / per), 13) < .6 && u < .7) { const p = u / .7, cx = W0 * (1.1 - p * 1.3), cy = H0 * (.12 + hash(Math.floor(T / per), 2) * .2) + p * 40; c.strokeStyle = 'rgba(40,40,60,.7)'; c.lineWidth = 1.5; for (let k = 0; k < 11; k++) { const row = Math.ceil(k / 2), side = k % 2 ? 1 : -1, bx = cx + row * 14, by = cy + side * row * 9, w = Math.sin(T * 7 + k) * 3; c.beginPath(); c.moveTo(bx - 5, by - 2 + w); c.lineTo(bx, by); c.lineTo(bx + 5, by - 2 + w); c.stroke(); } } }
  // regnbåge
  const rb = wxNow('regnbage'); if (rb) { const f = Math.min(1, (G.t - rb.from) / 30, (rb.until - G.t) / 30); c.globalAlpha = .28 * f; ['#e2553f', '#f28c28', '#f6d04d', '#5fbf6f', '#3fa7d6', '#5b6cff', '#a05bd6'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.arc(W0 * .72, H0 * .72, W0 * .42 - i * 10, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }); c.globalAlpha = 1; }
  // norrsken
  const nr = wxNow('norrsken'); if (nr && dk > .3) { for (let b = 0; b < 3; b++) { const g = c.createLinearGradient(0, 0, 0, H0 * .5); const col = b === 1 ? '170,90,220' : '80,240,160'; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.35, `rgba(${col},.22)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.moveTo(0, H0 * .05); for (let x = 0; x <= W0; x += 30) c.lineTo(x, H0 * (.08 + b * .06) + Math.sin(x * .006 + T * .5 + b * 2) * 40); for (let x = W0; x >= 0; x -= 30) c.lineTo(x, H0 * (.42 + b * .05) + Math.sin(x * .008 + T * .4 + b) * 50); c.closePath(); c.fill(); } }
  // stjärnfall
  const N = G.nat; if (N && N.shoot && T - N.shoot < 1.6) { const p = (T - N.shoot) / 1.6, x = W0 * (.15 + p * .5), y = H0 * (.08 + p * .18); const g = c.createLinearGradient(x - 120, y - 45, x, y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,230,${1 - p})`); c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 120, y - 45); c.lineTo(x, y); c.stroke(); }
  // storm: löv och skräp som blåser förbi
  if (wxNow('storm')) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; c.beginPath(); for (const d of DROPS.slice(0, 50)) { const x = ((d[0] + T * (.5 + d[2] * .6)) % 1.2 - .1) * W0, y = d[1] * H0 + Math.sin(T * 3 + d[2] * 9) * 10; c.moveTo(x, y); c.lineTo(x - 30 - d[2] * 30, y - 3); } c.stroke(); for (const d of DROPS.slice(50, 70)) { const x = ((d[0] + T * (.35 + d[2] * .4)) % 1.2 - .1) * W0, y = d[1] * H0 + Math.sin(T * 4 + d[2] * 7) * 22; c.save(); c.translate(x, y); c.rotate(T * 5 + d[2] * 9); c.fillStyle = ['#e98a3f', '#5f9a3a', '#d9583a'][Math.floor(d[2] * 3)]; c.beginPath(); c.ellipse(0, 0, 4, 2.2, 0, 0, 7); c.fill(); c.restore(); } }
  // dimma
  const dm = wxNow('dimma'); if (dm) { const f = Math.min(1, (dm.until - G.t) / 60); c.fillStyle = `rgba(235,240,245,${.38 * f})`; c.fillRect(0, 0, W0, H0); for (let i = 0; i < 6; i++) { const x = ((hash(i, 3) + T * .01 * (1 + i % 3)) % 1.3 - .15) * W0, y = hash(3, i) * H0, g = c.createRadialGradient(x, y, 0, x, y, 260); g.addColorStop(0, `rgba(245,248,250,${.35 * f})`); g.addColorStop(1, 'rgba(245,248,250,0)'); c.fillStyle = g; c.fillRect(x - 260, y - 260, 520, 520); } }
  // värmebölja: varmt sken
  if (wxNow('hetta')) { const g = c.createRadialGradient(W0 * .85, 0, 0, W0 * .85, 0, W0 * .9); g.addColorStop(0, 'rgba(255,200,90,.22)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.fillRect(0, 0, W0, H0); }
  // åska: blixtar
  const ak = wxNow('aska'); if (ak) { const cyc = Math.floor(T / 4.2), u = T % 4.2; if (hash(cyc, 31) < .45 && u < .35) { if (!N.flash || N.flash !== cyc) { N.flash = cyc; ambThunder(); } c.fillStyle = `rgba(255,255,255,${(.35 - u) * 1.6})`; c.fillRect(0, 0, W0, H0); if (u < .18) { let x = W0 * (.2 + hash(cyc, 5) * .6), y = 0; c.strokeStyle = '#fffbe0'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); while (y < H0 * .55) { x += (hash(cyc, y | 0) - .5) * 60; y += 30 + hash(y | 0, cyc) * 30; c.lineTo(x, y); } c.stroke(); } } }
  if (G.nat && G.nat.out) { c.fillStyle = 'rgba(10,15,40,.25)'; c.fillRect(0, 0, W0, H0); }
  c.restore();
}
{
  const _r = render;
  render = function () { _r.apply(this, arguments); try { natOverlay(); ambTick(); } catch (e) { tyst(e); } };
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); if (G) natMinute(); };
}

// ---- Lokalbladet varnar för vädret ---------------------------------------------------------------------------------
if (typeof tidningModal === 'function') {
  const _tm = tidningModal;
  tidningModal = function () {
    _tm.apply(this, arguments);
    const P = nat().plan.filter(p => WXEV[p.k].warn && p.until > G.t), m = $('.lb-mast');
    if (P.length && m) m.insertAdjacentHTML('afterend', `<div class="lb-warn">${P.map(p => `${WXEV[p.k].e} <b>${WXEV[p.k].warn}</b> kl ${Math.floor(minOfDay(p.from) / 60)}–${Math.floor(minOfDay(p.until) / 60) % 24}`).join('<br>')}</div>`);
  };
}

// ---- ljudkuliss (WebAudio, inga filer) -------------------------------------------------------------------------------
if (AU.amb == null) AU.amb = true;
const AMB = { on: false, nodes: null, nextBird: 0, nextCricket: 0, bellAt: -1 };
function ambNodes() {
  const a = ac(); if (!a) return null;
  if (AMB.nodes) return AMB.nodes;
  const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const mk = (type, f, q) => { const src = a.createBufferSource(); src.buffer = buf; src.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = a.createGain(); g.gain.value = 0; src.connect(fl).connect(g).connect(a.destination); src.start(); return { g, fl }; };
  AMB.nodes = { rain: mk('bandpass', 1400, .6), wind: mk('lowpass', 380, 1), hum: mk('lowpass', 160, .7) };
  return AMB.nodes;
}
function ambSet(node, v) { const a = ACX; if (!a || !node) return; node.g.gain.setTargetAtTime(v * (AU.vol || 1), a.currentTime, .6); }
function ambTick() {
  const quiet = !AU.amb || !G || document.hidden || (typeof QUIET !== 'undefined' && QUIET) || UI.mode !== 'live' || !ACX || ACX.state !== 'running';
  if (quiet) { if (AMB.nodes) for (const k in AMB.nodes) ambSet(AMB.nodes[k], 0); return; }
  const N = ambNodes(); if (!N) return;
  const hr = hourOf(), se = seasonOf()[0], z = R.cam.z, st = wxNow('storm');
  ambSet(N.rain, G.weather === 'regn' ? .05 : 0);
  ambSet(N.wind, st ? .09 + Math.sin(R.time * .7) * .03 : G.weather === 'sno' ? .025 : .008);
  ambSet(N.hum, hr > 6 && hr < 22 ? .02 * Math.min(1, 1.2 - z * .4) : .006);
  const now = ACX.currentTime;
  // fågelkvitter på morgonen och dagen
  if (now > AMB.nextBird) {
    const morning = hr >= 4.5 && hr < 10, day = hr >= 10 && hr < 19;
    if ((morning || day) && se !== 'vinter' && G.weather !== 'regn') { const f = 2200 + Math.random() * 1800, n = 2 + rnd(4); for (let i = 0; i < n; i++) tone(f * (1 + (Math.random() - .5) * .2), .06 + Math.random() * .05, 'sine', morning ? .035 : .02, i * .09, 1.2 + Math.random() * .4); }
    AMB.nextBird = now + (hr >= 4.5 && hr < 10 ? 1.5 : 4) + Math.random() * 4;
  }
  // syrsor sommarnätter
  if (now > AMB.nextCricket) {
    if ((se === 'sommar' || se === 'var') && darkness() > .3 && G.weather !== 'regn') for (let i = 0; i < 3; i++) tone(4600, .025, 'square', .006, i * .05);
    AMB.nextCricket = now + .4 + Math.random() * .6;
  }
  // kyrkklockor kl 12 och på söndagsmorgonen
  const m = minOfDay(); if ((m === 12 * 60 || (weekday(G.t) === 6 && m === 10 * 60) || (typeof kyrkaBells === 'function' && kyrkaBells(m))) && AMB.bellAt !== Math.floor(G.t)) { AMB.bellAt = Math.floor(G.t); for (let i = 0; i < 4; i++) { tone(392, 1.6, 'sine', .05, i * 1.1); tone(784, 1.2, 'sine', .015, i * 1.1); } }
}
function ambThunder() {
  if (!AU.amb || !ACX || (typeof QUIET !== 'undefined' && QUIET)) return; const a = ACX, N = ambNodes(); if (!N) return;
  const t = a.currentTime + .4 + Math.random() * 1.2, g = N.wind.g.gain; g.cancelScheduledValues(t); g.setValueAtTime(.02, t); g.linearRampToValueAtTime(.35 * (AU.vol || 1), t + .15); g.exponentialRampToValueAtTime(.02, t + 2.5);
}
{
  const _mm = mainMenu;
  mainMenu = function () {
    _mm.apply(this, arguments);
    const m = $('#s-mus'); if (!m || $('#s-amb')) return;
    m.parentElement.insertAdjacentHTML('afterend', `<div><span>Naturljud</span><button id="s-amb" class="tog ${AU.amb ? 'on' : ''}">${AU.amb ? 'På' : 'Av'}</button></div>`);
    $('#s-amb').onclick = () => { AU.amb = !AU.amb; saveAU(); ac(); mainMenu(); };
  };
}
