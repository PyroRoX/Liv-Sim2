/* Liv_Sim 2 – folkliv i staden: grannar som promenerar på trottoarerna (med hund, paraply eller
   i joggingkläder), cyklister, barn som spelar fotboll i parken, stadsbussar med hållplatser,
   sopbil, postbil och plogbil, och djur: fågelflockar, duvor på torget, katter och ekorrar.
   Allt ritas per bildruta och styrs av klockan, vädret och årstiden. */
'use strict';

const FL = { peds: [] };   // skärmpositioner för att kunna trycka på folk
// hur mycket folk som är ute en viss timme (0–1)
function crowd(h = hourOf()) {
  const t = [.04, .03, .02, .02, .03, .08, .3, .85, .9, .5, .45, .5, .7, .65, .55, .6, .85, .9, .75, .55, .45, .3, .18, .08][Math.floor(h) % 24];
  return t * (G.weather === 'regn' ? .55 : G.weather === 'sno' ? .65 : 1);
}
const lookCol = n => ({ cloth: CLOTHC[(n.look && n.look.oc) || 0], skin: SKINS[(n.look && n.look.skin) || 0], hair: HAIRC[(n.look && n.look.hc) || 0] });
const inHomeStreet = (x, y) => x > -2 && x < 20 && y > 11 && y < 19;

// ---- trottoarer -----------------------------------------------------------------------------------------
const WALK_LINES = [];
for (const r of RX) for (const x of [r - .5, r + 4.5]) WALK_LINES.push({ v: 1, c: x, a: CB.y0 - 2, b: CB.y1 + 2 });
for (const r of RY) for (const y of [r - .5, r + 4.5]) WALK_LINES.push({ v: 0, c: y, a: CB.x0 - 2, b: CB.x1 + 2 });
const BIKE_LINES = [];
for (const r of RX) for (const [x, d] of [[r + .35, -1], [r + 3.65, 1]]) BIKE_LINES.push({ v: 1, c: x, a: GY0 + 4, b: GY1 - 4, d });
for (const r of [RY[0], RY[2]]) for (const [y, d] of [[r + .35, -1], [r + 3.65, 1]]) BIKE_LINES.push({ v: 0, c: y, a: GX0 + 4, b: GX1 - 4, d });

function pedPool() {
  if (FL.poolT === Math.floor(G.t / 30) && FL.pool) return FL.pool;
  FL.poolT = Math.floor(G.t / 30);
  const h = hourOf(), school = h >= 8 && h < 14;
  FL.pool = (G.npcs || []).filter(n => n.stage !== 'bebis' && !atHouse(n) && !(school && ['barn', 'tonaring'].includes(n.stage)) && !(n.stage === 'barn' && (h < 7 || h >= 20)));
  return FL.pool;
}
function pedWhat(n, kind) {
  const h = hourOf();
  if (kind === 'hund') return 'Är ute och går med hunden';
  if (kind === 'jogg') return 'Är ute och joggar';
  if (n.stage === 'barn' || n.stage === 'tonaring') return h < 9 ? 'På väg till skolan' : h < 16 ? 'På väg hem från skolan' : 'Ska träffa kompisar';
  if (h < 9) return n.stage === 'aldre' ? 'Ute på morgonpromenad' : 'På väg till jobbet';
  if (h < 12) return pick(['Ska handla', 'Ute på ärenden', 'Ska till kaféet']);
  if (h < 14) return 'Ute på lunch';
  if (h < 16) return pick(['Ska till biblioteket', 'Ute och promenerar', 'Ska handla']);
  if (h < 19) return 'På väg hem från jobbet';
  return pick(['Ute på kvällspromenad', 'Ska träffa vänner', 'På väg hem']);
}
function dogDraw(c, x, y, k, t, dirx, diry, s = 1) {
  const [sx, sy] = iso(x, y, 0), col = ['#8a5a3b', '#f2d7a8', '#3b3b48', '#c98d5a'][k % 4];
  const fx = (dirx - diry) * 5 * s, bob = Math.abs(Math.sin(t * 12 + k)) * 1.2;
  c.beginPath(); c.ellipse(sx, sy, 5 * s, 2 * s, 0, 0, 7); c.fillStyle = 'rgba(40,30,60,.18)'; c.fill();
  c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = 1;
  c.beginPath(); c.ellipse(sx, sy - 5 * s - bob, 5 * s, 3 * s, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.arc(sx + fx, sy - 8 * s - bob, 2.6 * s, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(sx - fx * .9, sy - 6 * s - bob); c.lineTo(sx - fx * 1.3, sy - 10 * s - bob + Math.sin(t * 14 + k) * 1.5); c.stroke();
  return [sx + fx, sy - 8 * s - bob];
}
// cyklist: cykeln står i ett lodrätt plan längs färdriktningen (hjulen blir ellipser i perspektiv),
// och personen sitter på sadeln, lutar sig fram mot styret och trampar runt
function bikeDraw(c, x, y, v, d, k, t, n) {
  const ax = v ? 0 : d, ay = v ? d : 0, qx = v ? 1 : 0, qy = v ? 0 : 1;   // q: åt sidan mot betraktaren
  const P = (a, z, s = 0) => iso(x + ax * a + qx * s, y + ay * a + qy * s, z);
  const look = n ? lookCol(n) : {};
  const frame = ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d04d', '#a05bd6', '#3b3b48'][k % 6];
  const cloth = look.cloth || ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6', '#ff7eb6', '#3b3b48', '#2f8f83'][(k + 3) % 8];
  const skin = look.skin || SKINS[k % 6], hair = look.hair || HAIRC[(k * 3) % 8], pants = '#3b3b48';
  const WB = .3, R0 = 9, BB = [-.02, 9];                    // halva hjulbasen (rutor), hjulradie (px), vevlagret
  const line = (pts, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); pts.forEach(([a, z, s], i) => { const [u, w] = P(a, z, s); i ? c.lineTo(u, w) : c.moveTo(u, w); }); c.stroke(); };
  // skugga
  { const [u, w] = P(0, 0); c.save(); c.globalAlpha = .2; c.fillStyle = '#1d1828'; c.beginPath(); c.moveTo(...P(-WB - .12, 0, -.05)); c.lineTo(...P(WB + .12, 0, -.05)); c.lineTo(...P(WB + .12, 0, .07)); c.lineTo(...P(-WB - .12, 0, .07)); c.closePath(); c.fill(); c.restore(); void u; void w; }
  const wheel = (a0) => {
    const ring = r => { c.beginPath(); for (let i = 0; i <= 20; i++) { const th = i / 20 * Math.PI * 2, [u, w] = P(a0 + Math.cos(th) * r * .028, R0 + Math.sin(th) * r); i ? c.lineTo(u, w) : c.moveTo(u, w); } };
    ring(R0); c.strokeStyle = '#2a2a33'; c.lineWidth = 2.4; c.stroke();
    c.strokeStyle = 'rgba(200,200,210,.8)'; c.lineWidth = .7; c.beginPath();
    for (let i = 0; i < 4; i++) { const th = i * Math.PI / 4 + t * 3 * d, [u0, w0] = P(a0 + Math.cos(th) * R0 * .026, R0 + Math.sin(th) * (R0 - 1.5)), [u1, w1] = P(a0 - Math.cos(th) * R0 * .026, R0 - Math.sin(th) * (R0 - 1.5)); c.moveTo(u0, w0); c.lineTo(u1, w1); }
    c.stroke();
    const [hu, hw] = P(a0, R0); c.beginPath(); c.arc(hu, hw, 1.3, 0, 7); c.fillStyle = '#9a9aa6'; c.fill();
  };
  // trampor runt vevlagret, benen följer med
  const ph = t * 5, pedal = (o) => [BB[0] + Math.cos(ph + o) * .055, BB[1] - Math.sin(ph + o) * 4];
  const hip = [-.1, 24], shoulder = [.06, 41], bar = [.22, 27];
  const leg = (o, s, col) => {
    const pd = pedal(o), dz = hip[1] - pd[1], knee = [Math.max(hip[0], pd[0]) + .09, (hip[1] + pd[1]) / 2 + 3 + (pd[1] - BB[1]) * .4];
    void dz; line([[hip[0], hip[1], s], [knee[0], knee[1], s], [pd[0], pd[1], s]], col, 3.4);
    line([[pd[0] - .025, pd[1], s], [pd[0] + .03, pd[1], s]], '#2a2a33', 2.2);
  };
  leg(Math.PI, -.05, shade(pants, -.15));                    // bortre benet
  wheel(-WB); wheel(WB);
  // ram: bakgaffel, sadelrör, överrör, framrör, styre
  line([[-WB, R0], BB, [-.1, 21], [-WB, R0]], frame, 2.2);
  line([BB, [.21, 18], [-.1, 21]], frame, 2.2);
  line([[WB, R0], [.21, 18], [.23, 26]], frame, 2);
  line([[.23, 26, -.06], [.23, 26, .06]], '#2a2a33', 2);     // styret
  line([[.21, 27, .06], [.23, 26, .06]], '#2a2a33', 1.6);
  line([[-.15, 22.5], [-.05, 22.5]], '#2a2a33', 2.6);        // sadeln
  const [cu, cw] = P(...BB); c.beginPath(); c.arc(cu, cw, 2, 0, 7); c.fillStyle = '#5c5c66'; c.fill();
  leg(0, .05, pants);                                         // närmaste benet
  // kropp, arm och huvud
  line([hip, shoulder], cloth, 6.5);
  line([shoulder, [.16, 33], bar].map(([a, z]) => [a, z, .05]), skin, 2.4);
  line([shoulder, [.15, 34]].map(([a, z]) => [a, z, .05]), cloth, 3);
  const [hu, hw] = P(.1, 48); c.strokeStyle = OUT; c.lineWidth = 1;
  c.beginPath(); c.arc(hu, hw, 5.2, 0, 7); c.fillStyle = skin; c.fill(); c.stroke();
  // hår, och hjälm på varannan
  if (k % 2) { c.beginPath(); c.arc(hu, hw - 1, 5.8, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fillStyle = frame; c.fill(); c.stroke(); }
  else { c.beginPath(); c.arc(hu, hw - 1.4, 5.2, Math.PI, 0); c.fillStyle = hair; c.fill(); }
}

// ---- fordon som inte är vanliga bilar -------------------------------------------------------------------
const VEH = {
  buss: { len: 2.7, w: .72, h: 62, col: '#2f8fd6', win: 1, label: '3 Centrum' },
  sopbil: { len: 2.2, w: .7, h: 58, col: '#3f9f5f', cab: '#f4f1ea', label: '♻️' },
  post: { len: 1.6, w: .62, h: 46, col: '#f6c02a', label: 'POST' },
  plog: { len: 2, w: .7, h: 50, col: '#f2913f', cab: '#f2913f', blade: 1, light: 1 }
};
function vehDraw(c, x, y, v, d, id) {
  const K = VEH[id], L = K.len, Wd = K.w;
  const bx = (a0, a1, w0, w1) => v ? [x + w0, y + a0, x + w1, y + a1] : [x + a0, y + w0, x + a1, y + w1];
  const [sx0, sy0] = iso(x, y, 0); c.save(); c.globalAlpha = .22; c.fillStyle = '#1d1828'; c.beginPath(); c.ellipse(sx0, sy0 + 2, L * 30, L * 13, 0, 0, 7); c.fill(); c.restore();
  if (K.cab) {
    const cabA = d > 0 ? [L - .9, L] : [-L, -L + .9], boxA = d > 0 ? [-L, L - 1] : [-L + 1, L];
    { const [a, b, e, f] = bx(boxA[0], boxA[1], -Wd, Wd); drawBox(c, a, b, 7, e, f, K.h, K.col); }
    { const [a, b, e, f] = bx(cabA[0], cabA[1], -Wd, Wd); drawBox(c, a, b, 7, e, f, K.h * .7, K.cab, { top: shade(K.cab, -.1) }); }
    if (K.blade) { const fa = d > 0 ? [L, L + .25] : [-L - .25, -L]; const [a, b, e, f] = bx(fa[0], fa[1], -Wd - .25, Wd + .25); drawBox(c, a, b, 2, e, f, 16, '#e2c23a'); }
  } else {
    const [a, b, e, f] = bx(-L, L, -Wd, Wd); drawBox(c, a, b, 7, e, f, K.h, K.col);
    if (K.win) for (let i = 0; i < 5; i++) {
      const a0 = -L + .45 + i * 1, a1 = a0 + .7;
      const P = v ? [iso(x + Wd, y + a0, 32), iso(x + Wd, y + a1, 32), iso(x + Wd, y + a1, 50), iso(x + Wd, y + a0, 50)] : [iso(x + a0, y + Wd, 32), iso(x + a1, y + Wd, 32), iso(x + a1, y + Wd, 50), iso(x + a0, y + Wd, 50)];
      poly(c, P, '#bfe0ff');
    }
  }
  // hjul på sidan som syns
  for (const s of [-.65, .65]) { const [wx, wy] = v ? iso(x + Wd + .02, y + s * L, 8) : iso(x + s * L, y + Wd + .02, 8); c.beginPath(); c.ellipse(wx, wy, 7, 7, 0, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); c.beginPath(); c.arc(wx, wy, 2.6, 0, 7); c.fillStyle = '#aaa'; c.fill(); }
  if (K.label) { const [tx, ty] = v ? iso(x + Wd + .02, y, 22) : iso(x, y + Wd + .02, 22); c.font = 'bold 9px Nunito,sans-serif'; c.textAlign = 'center'; c.fillStyle = id === 'buss' ? '#fff' : OUT; c.fillText(K.label, tx, ty); }
  if (K.light && Math.sin(R.time * 9) > 0) { const [lx, ly] = iso(x + (v ? 0 : d * (L - .45)), y + (v ? d * (L - .45) : 0), K.h * .7 + 6); c.beginPath(); c.arc(lx, ly, 4, 0, 7); c.fillStyle = '#ffb02e'; c.fill(); }
}
// rör sig fram och stannar med jämna mellanrum: v = medelhastighet, T = tid mellan stoppen
const stopGo = (t, v, T) => v * (t - T / (2 * Math.PI) * Math.sin(2 * Math.PI * t / T));

// ---- busslinjen ---------------------------------------------------------------------------------------
const BUS = { road: RY[2], stops: [{ x: -38, d: 1, n: 'Torget' }, { x: 17, d: 1, n: 'Skolan' }, { x: 52, d: 1, n: 'Parken' }, { x: 30, d: -1, n: 'Biblioteket' }, { x: -15, d: -1, n: 'Gymmet' }], sp: 2.2, dwell: 5 };
function busPos(t, d) {
  const a = GX0 + 2, b = GX1 - 2, L = b - a, stops = BUS.stops.filter(s => s.d === d).map(s => d > 0 ? s.x - a : b - s.x).sort((p, q) => p - q);
  const T = L / BUS.sp + stops.length * BUS.dwell, u = ((t % T) + T) % T;
  let time = 0, pos = 0;
  for (const s of stops) {
    const run = (s - pos) / BUS.sp;
    if (u < time + run) { pos += (u - time) * BUS.sp; return { p: d > 0 ? a + pos : b - pos, at: null }; }
    time += run; pos = s;
    if (u < time + BUS.dwell) return { p: d > 0 ? a + pos : b - pos, at: s, left: (time + BUS.dwell - u) / BUS.dwell };
    time += BUS.dwell;
  }
  pos += (u - time) * BUS.sp; return { p: d > 0 ? a + pos : b - pos, at: null };
}
function busStopDraw(list, ref, st, waiting) {
  const y = st.d > 0 ? BUS.road + 4.8 : BUS.road - .8, x = st.x, dy = st.d > 0 ? 1 : -1;
  P1(list, ref, x - 1, y - .3, x + 1, y + .3, 50, c => {
    drawBox(c, x - .9, y - .05, 0, x - .82, y + .05, 40, '#8d8d99'); drawBox(c, x + .82, y - .05, 0, x + .9, y + .05, 40, '#8d8d99');
    c.save(); c.globalAlpha = .45; drawBox(c, x - .9, y + .25 * dy - .03, 0, x + .9, y + .25 * dy + .03, 38, '#bfe0ff', { noStroke: 1 }); c.restore();
    drawBox(c, x - 1, y - .35, 40, x + 1, y + .35, 43, '#2f8fd6');
    drawBox(c, x + 1.1, y - .04, 0, x + 1.18, y + .04, 46, '#8d8d99');
    sign(c, x + 1.14, y, 52, '🚌 ' + st.n, '#fff', '#2f8fd6', 8);
  });
  for (let i = 0; i < waiting; i++) { const px = x - .55 + i * .55, py = y - dy * (.45 + (i % 2) * .1); P1(list, ref, px - .2, py - .2, px + .2, py + .2, 40, c => person(c, px, py, Math.abs(11 + i * 5 + Math.round(st.x)), 0, { s: 1.8 })); }
}

// ---- allt som ritas varje bildruta --------------------------------------------------------------------
function folkPrims(list) {
  const ref = { k: 'deco' }, t = cityT, h = hourOf(), se = seasonOf()[0], wx = G.weather, rt = R.time;
  FL.peds = [];
  // fotgängare
  const pool = pedPool(), dens = crowd(h);
  if (pool.length) for (let i = 0; i < 80; i++) {
    const jog = i % 9 === 4, sp = jog ? 1.25 : .38 + hash(i, 1) * .22, seg = 14 + hash(i, 2) * 18, run = seg / sp, per = run + 4 + hash(i, 3) * 6;
    const tt = t + hash(i, 4) * 500, cyc = Math.floor(tt / per), u = (tt - cyc * per) / run;
    if (u > 1 || hash(i * 3 + 1, cyc * 5 + 2) > dens * (jog ? .5 : 1)) continue;
    if (jog && (wx === 'regn' || wx === 'sno' || h < 6 || h > 21)) continue;
    const Ln = WALK_LINES[Math.floor(hash(i + 11, cyc) * WALK_LINES.length)], st = Ln.a + hash(cyc, i + 5) * (Ln.b - Ln.a - seg), dir = hash(i + 7, cyc + 3) > .5 ? 1 : -1;
    const p = dir > 0 ? st + u * seg : st + seg - u * seg, x = Ln.v ? Ln.c + (hash(i, cyc) - .5) * .3 : p, y = Ln.v ? p : Ln.c + (hash(cyc, i) - .5) * .3;
    if (inHomeStreet(x, y)) continue;
    const n = pool[Math.floor(hash(cyc + 1, i * 11) * pool.length)];
    const dog = !jog && isAdult(n) && hash(n.id, 9) < .22, kind = jog ? 'jogg' : dog ? 'hund' : 'ped';
    const fade = Math.min(1, u * seg / 1.2, (1 - u) * seg / 1.2), umb = wx === 'regn' && !jog && hash(n.id, 4) < .8;
    const dx = Ln.v ? 0 : dir, dy = Ln.v ? dir : 0;
    const ox = dog ? (Ln.v ? .6 : 0) : 0, oy = dog ? (Ln.v ? 0 : .6) : 0;
    P1(list, ref, x - .25, y - .25, x + .25 + ox, y + .25 + oy, 44, c => {
      c.save(); c.globalAlpha = fade;
      const sc = n.stage === 'barn' ? 1.35 : n.stage === 'tonaring' ? 1.65 : 1.9;
      let hand = null;
      if (dog) hand = dogDraw(c, x + ox + dx * .3, y + oy + dy * .3, n.id, rt, dx, dy, 1.6);
      const col = jog ? { ...lookCol(n), cloth: ['#e2553f', '#5fbf6f', '#ff7eb6', '#3fa7d6'][n.id % 4] } : lookCol(n);
      person(c, x, y, n.id, rt * (jog ? 1.8 : 1), { s: sc, walk: 1, ...col });
      if (hand) { const [px, py] = iso(x, y, 11 * sc); c.strokeStyle = '#c9562f'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo((px + hand[0]) / 2, Math.max(py, hand[1]) + 4, hand[0], hand[1]); c.stroke(); }
      if (umb) umbrella(c, x, y, ['#e2553f', '#3fa7d6', '#f6d04d', '#3b3b48'][n.id % 4], 30 * sc + 8);
      c.restore();
      const [ssx, ssy] = worldToScreen(x, y, 14 * sc); FL.peds.push({ sx: ssx, sy: ssy, n, kind });
    });
  }
  // cyklister
  if (wx !== 'sno' && h >= 6 && h < 22) for (let i = 0; i < 8; i++) {
    const Ln = BIKE_LINES[(i * 5) % BIKE_LINES.length], L = Ln.b - Ln.a, sp = 1.6 + hash(i, 8) * .8;
    const tt = t * sp + hash(i, 9) * 400, cyc = Math.floor(tt / (L + 30)), p0 = tt - cyc * (L + 30);
    if (p0 > L || hash(i, cyc) > dens * (wx === 'regn' ? .4 : 1)) continue;
    const p = Ln.d > 0 ? Ln.a + p0 : Ln.b - p0, x = Ln.v ? Ln.c : p, y = Ln.v ? p : Ln.c;
    if (inHomeStreet(x, y)) continue;
    const n = pool.length ? pool[Math.floor(hash(cyc, i + 40) * pool.length)] : null;
    P1(list, ref, x - .6, y - .6, x + .6, y + .6, 60, c => { bikeDraw(c, x, y, Ln.v, Ln.d, i * 3 + 1, rt * 1.6, n); if (n) { const [a, b] = worldToScreen(x, y, 20); FL.peds.push({ sx: a, sy: b, n, kind: 'cykel' }); } });
  }
  // barn som spelar fotboll i parken (eller bygger snögubbe på vintern)
  {
    const P = PLACES.park, fx = P.x + 13.8, fy = P.y + 13;
    // fotbollsplanens linjer
    P1(list, ref, fx - 3.2, fy - 1.6, fx + 3.2, fy + 1.6, 1, c => { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.5; poly(c, [iso(fx - 3, fy - 1.5, 0), iso(fx + 3, fy - 1.5, 0), iso(fx + 3, fy + 1.5, 0), iso(fx - 3, fy + 1.5, 0)], null, 'rgba(255,255,255,.75)', 1.5); const a = iso(fx, fy - 1.5, 0), b = iso(fx, fy + 1.5, 0); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); const [cx, cy] = iso(fx, fy, 0); c.beginPath(); c.ellipse(cx, cy, 16, 8, 0, 0, 7); c.stroke(); });
    const busyField = typeof evNow === 'function' && ['midsommar', 'valborg', 'tivoli'].some(evNow);
    if (h >= 9 && h < 20 && wx !== 'regn' && !busyField) {
      const kids = (G.npcs || []).filter(n => ['barn', 'tonaring'].includes(n.stage) && !atHouse(n)).slice(0, 4), school = h < 14 && weekday() < 5;
      const nk = school ? 0 : 4;
      if (se === 'vinter') {
        P1(list, ref, fx - .5, fy - .5, fx + .5, fy + .5, 40, c => { const [sx, sy] = iso(fx, fy, 0); for (const [r, z] of [[10, 9], [7, 24], [5, 35]]) { c.beginPath(); c.arc(sx, sy - z, r, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } c.fillStyle = '#f2913f'; c.beginPath(); c.moveTo(sx, sy - 36); c.lineTo(sx + 7, sy - 35); c.lineTo(sx, sy - 34); c.fill(); });
      } else if (nk) {
        // två små mål
        for (const gx of [fx - 3, fx + 3]) P1(list, ref, gx - .1, fy - .6, gx + .1, fy + .6, 18, c => { c.strokeStyle = '#fff'; c.lineWidth = 2; const a = iso(gx, fy - .6, 0), b = iso(gx, fy - .6, 14), d2 = iso(gx, fy + .6, 14), e = iso(gx, fy + .6, 0); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.lineTo(...d2); c.lineTo(...e); c.stroke(); });
        const bx = fx + Math.sin(rt * .9) * 2.4, by = fy + Math.sin(rt * 1.7) * .6;
        P1(list, ref, bx - .1, by - .1, bx + .1, by + .1, 6, c => { const [sx, sy] = iso(bx, by, 2 + Math.abs(Math.sin(rt * 4)) * 6); c.beginPath(); c.arc(sx, sy, 3.6, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.stroke(); });
        for (let i = 0; i < Math.min(4, nk); i++) {
          const n = kids[i], side = i % 2 ? 1 : -1, kx = fx + side * (.6 + (i >> 1) * 1.1 + Math.sin(rt * .9 + i) * .7) + (bx - fx) * .45, ky = fy + Math.cos(rt * 1.1 + i * 2) * 1;
          P1(list, ref, kx - .2, ky - .2, kx + .2, ky + .2, 34, c => { person(c, kx, ky, 20 + i, rt * 1.5, { s: 1.4, walk: 1, ...(n ? lookCol(n) : {}) }); if (n) { const [a, b] = worldToScreen(kx, ky, 12); FL.peds.push({ sx: a, sy: b, n, kind: 'fotboll' }); } });
        }
      }
    }
  }
  // stadsbussar och hållplatser
  for (const st of BUS.stops) {
    const B = typeof trBusAt === 'function' ? trBusAt(st) : null, here = !!B;
    const since = (() => { const k = ((t / 7 + st.x) % 9 + 9) % 9; return k; })();
    const waiting = here ? Math.round(3 * B.left * Math.min(1, dens * 2)) : Math.min(3, Math.floor(since / 3 * Math.min(1, dens * 2 + .2)));
    busStopDraw(list, ref, st, h < 5 ? 0 : waiting);
  }
  // bussarna, sopbilen, postbilen och plogbilen kör nu i trafiken (trafik.js)
  // duvor på torget som flyger upp ibland
  if (h >= 6 && h < 21) {
    const T = PLACES.torg, px = T.x + 12.6, py = T.y + 13.2, cyc = Math.floor(rt / 14), u = rt / 14 - cyc;
    for (let i = 0; i < 6; i++) {
      const hx = px + (hash(i, cyc) - .5) * 3, hy = py + (hash(cyc, i) - .5) * 1.4, fly = u > .85 ? (u - .85) / .15 : 0;
      P1(list, ref, hx - .1, hy - .1, hx + .1, hy + .1, 12, c => {
        const [sx, sy] = iso(hx + fly * 3, hy - fly * 2, fly * 90 + (fly ? 0 : Math.abs(Math.sin(rt * 6 + i)) * 1));
        c.save(); c.translate(sx, sy); c.scale(1.6, 1.6); c.translate(-sx, -sy); c.globalAlpha = 1 - fly * .7; c.fillStyle = '#8d8d99'; c.strokeStyle = OUT; c.lineWidth = .8;
        if (fly) { const wg = Math.sin(rt * 30 + i) * 4; c.beginPath(); c.moveTo(sx - 5, sy - wg); c.lineTo(sx, sy); c.lineTo(sx + 5, sy - wg); c.stroke(); }
        else { c.beginPath(); c.ellipse(sx, sy - 2, 3, 2, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(sx + (i % 2 ? 2.5 : -2.5), sy - 3.5 + (Math.sin(rt * 5 + i) > .6 ? 1.5 : 0), 1.4, 0, 7); c.fillStyle = '#5c6a7a'; c.fill(); }
        c.restore();
      });
    }
  }
  // katter på grannarnas trappor och ekorrar i parken
  if (typeof households === 'function' && h >= 7 && h < 22 && wx !== 'regn') for (const fam of households()) {
    if (hash(fam.slot * 7, dayOf()) > .35) continue;
    const q = homeGeo(fam); if (q.f < 0) continue;
    const cx = q.hx + .7, cy = q.hy + q.hd + .5, k = fam.slot;
    P1(list, ref, cx - .15, cy - .15, cx + .15, cy + .15, 16, c => {
      const [sx, sy] = iso(cx, cy, 0), col = ['#f2a541', '#3b3b48', '#f4f1ea', '#8d8d99'][k % 4]; c.save(); c.translate(sx, sy); c.scale(1.6, 1.6); c.translate(-sx, -sy);
      c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = 1;
      c.beginPath(); c.ellipse(sx, sy - 4, 4, 4.5, 0, 0, 7); c.fill(); c.stroke();
      c.beginPath(); c.arc(sx, sy - 10, 3, 0, 7); c.fill(); c.stroke();
      for (const e of [-1, 1]) { c.beginPath(); c.moveTo(sx + e * 2.8, sy - 11); c.lineTo(sx + e * 2, sy - 14.5); c.lineTo(sx + e * .6, sy - 12.5); c.fill(); c.stroke(); }
      const sw = Math.sin(rt * 2 + k) * 3; c.beginPath(); c.moveTo(sx + 3, sy - 2); c.quadraticCurveTo(sx + 8, sy - 3, sx + 7 + sw * .3, sy - 9 + sw); c.stroke(); c.restore();
    });
  }
  if (se !== 'vinter' && h >= 7 && h < 19) {
    const P = PLACES.park;
    for (let i = 0; i < 2; i++) {
      const per = 9 + i * 3, cyc = Math.floor((rt + i * 4) / per), u = ((rt + i * 4) % per) / per;
      const ax = P.x + 16 + hash(i, cyc) * 1.5, ay = P.y + 8 + hash(cyc, i) * 8, bx = P.x + 16.5 - hash(i + 3, cyc) * 3, by = ay + (hash(i, cyc + 1) - .5) * 4;
      const run = Math.min(1, u * 2.2), x = ax + (bx - ax) * run, y = ay + (by - ay) * run, hop = run < 1 ? Math.abs(Math.sin(run * 18)) * 5 : 0;
      P1(list, ref, x - .1, y - .1, x + .1, y + .1, 10, c => {
        const [sx, sy] = iso(x, y, hop), f = bx < ax ? -1 : 1; c.save(); c.translate(sx, sy); c.scale(1.7, 1.7); c.translate(-sx, -sy); c.fillStyle = '#c9562f'; c.strokeStyle = OUT; c.lineWidth = .8;
        c.beginPath(); c.ellipse(sx, sy - 3, 3, 2.2, 0, 0, 7); c.fill(); c.stroke();
        c.beginPath(); c.arc(sx + f * 2.6, sy - 5, 1.6, 0, 7); c.fill();
        c.beginPath(); c.ellipse(sx - f * 3, sy - 6, 2, 3.6, -f * .4, 0, 7); c.fill(); c.stroke(); c.restore();
      });
    }
  }
}
// fågelflockar flyger över staden (ritas ovanpå allt)
function birdsDraw() {
  if (!G || UI.mode !== 'live' || (typeof venueSim !== 'undefined' && venueSim) || isNight() || G.weather === 'regn' || G.weather === 'sno') return;
  const c = R.c, per = 38, cyc = Math.floor(R.time / per), u = (R.time % per) / per;
  if (hash(cyc, 77) > .6 || u > .55) return;
  const p = u / .55, y0 = CB.y0 + hash(cyc, 3) * (CB.y1 - CB.y0), x = GX0 + p * (GX1 - GX0), y = y0 + (p - .5) * 20 * (hash(cyc, 5) - .5);
  c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); c.strokeStyle = 'rgba(40,40,60,.75)'; c.lineWidth = 1.6;
  const n = 4 + Math.floor(hash(cyc, 9) * 5);
  for (let i = 0; i < n; i++) {
    const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, [sx, sy] = worldToScreen(x - row * .9, y + side * row * .9, 260 + Math.sin(R.time * 2 + i) * 6);
    const wg = Math.sin(R.time * 11 + i * 1.3) * 4, s = Math.max(.6, R.cam.z);
    c.beginPath(); c.moveTo(sx - 6 * s, sy - wg * s); c.quadraticCurveTo(sx - 2 * s, sy - 3 * s, sx, sy); c.quadraticCurveTo(sx + 2 * s, sy - 3 * s, sx + 6 * s, sy - wg * s); c.stroke();
  }
  c.restore();
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { folkPrims(list); } catch (e) { console.warn(e); } };
  const _render = render;
  render = function () { _render.apply(this, arguments); try { birdsDraw(); } catch (e) { } };
  // tryck på en granne på trottoaren för att se vem det är
  const _tap = tapAt;
  tapAt = function (sx, sy) {
    if (G && UI.mode === 'live' && !(typeof arrowHit === 'function' && arrowHit(sx, sy))) {
      let best = null, bd = 22;
      for (const p of FL.peds) { const d = Math.hypot(sx - p.sx, sy - p.sy); if (d < bd) { bd = d; best = p; } }
      if (best) {
        const n = best.n, s = selSim(), r = s ? G.rels[relKey(s.id, n.id)] : null;
        const what = { cykel: 'Cyklar förbi', fotboll: 'Spelar fotboll i parken' }[best.kind] || pedWhat(n, best.kind);
        showMenu(sx, sy, `${n.name} ${n.sur}`, [{ n: what, e: { hund: '🐕', jogg: '🏃', cykel: '🚲', fotboll: '⚽' }[best.kind] || '🚶', dis: 1, fn: () => {} },
          { n: s ? `${relLabel(r)} till ${s.name}` : 'Granne', e: '💬', dis: 1, fn: () => {} }]);
        return;
      }
    }
    return _tap.apply(this, arguments);
  };
}
