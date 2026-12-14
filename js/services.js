/* Liv_Sim 2 – samhällsservice i stadens utkant: polisstation (norr), sjukhus (söder) och taxistation (väster).
   Byggnaderna ritas uppskurna som familjens hus: höga bakväggar, låga framväggar och full inredning. */
'use strict';

// ---- platser ---------------------------------------------------------------------------------------
// x, y, w, d = huvudbyggnaden; lot = hela tomten med parkering
Object.assign(PLACES, {
  polis: { n: 'Polisstationen', e: '👮', open: [8, 20], x: 2, y: -46, w: 10, d: 10, lot: [1, -48, 19, -30], desc: 'Studiebesök, hittegods och snack med poliserna.' },
  sjukhus: { n: 'Sjukhuset', e: '🏥', open: [0, 24], x: 1, y: 63, w: 12, d: 13, lot: [0, 61, 19, 83], desc: 'Akuten har alltid öppet. Läkare, vårdavdelning och operation.' },
  taxi: { n: 'Taxistationen', e: '🚕', open: [6, 24], x: -74, y: 0, w: 9, d: 6, lot: [-75, -1, -52, 13], desc: 'Beställ en taxitur, fika med chaufförerna och titta på biltvätten.' }
});
const SERVICE_LOTS = ['polis', 'sjukhus', 'taxi'].map(k => PLACES[k].lot);
function inServiceLot(x, y) { return SERVICE_LOTS.some(([x0, y0, x1, y1]) => x >= x0 - 1.5 && x <= x1 + 1.5 && y >= y0 - 1.5 && y <= y1 + 1.5); }

// ---- aktiviteter -------------------------------------------------------------------------------------
Object.assign(CACTS, {
  studiebesok: { n: 'Studiebesök', e: '👮', dur: 45, at: ['polis'], eff: { noje: .7, socialt: .2 }, anim: 'walk', skill: ['logik', .4], meet: .15, mood: 'polisbesok' },
  hittegods: { n: 'Lämna in hittegods', e: '🎒', dur: 10, at: ['polis'], eff: { noje: .2 }, anim: 'use', mood: 'god_garning',
    done: s => { if (chance(.4)) { earn(150); vlog(s, 'Ägaren hörde av sig och gav 150 kr i hittelön!'); } else vlog(s, 'Polisen tackade för hjälpen.'); } },
  prata_polis: { n: 'Prata med en polis', e: '💬', dur: 20, at: ['polis'], eff: { socialt: .6, noje: .2 }, anim: 'talk', skill: ['charm', .3] },
  lakarbesok: { n: 'Träffa en läkare', e: '🩺', dur: 40, cost: 300, at: ['sjukhus'], eff: { komfort: .3 }, anim: 'use',
    done: s => {
      if (s.ill && typeof healthCure === 'function') { healthCure(s, 'Läkaren på sjukhuset skrev ut medicin.'); vlog(s, 'Läkaren hjälpte till. Skönt!'); return; }
      if (typeof healthInit === 'function') { healthInit(s); s.health = Math.min(100, s.health + 6); }
      addMood(s, 'halsokoll'); vlog(s, 'Hälsokontrollen visade att allt ser bra ut.');
    } },
  halsa_pa: { n: 'Hälsa på patienterna', e: '💐', dur: 30, at: ['sjukhus'], eff: { socialt: .6, noje: .15 }, anim: 'talk', mood: 'snall', meet: .2 },
  lekhorna: { n: 'Leka i lekhörnan', e: '🧸', dur: 30, at: ['sjukhus'], eff: { noje: .9 }, anim: 'use', kidsOnly: 1 },
  automat: { n: 'Kaffe från automaten', e: '🥤', dur: 10, cost: 20, at: ['sjukhus', 'taxi', 'polis'], eff: { hunger: .7, energi: .4, noje: .1 }, anim: 'eat' },
  taxitur: { n: 'Taxitur genom stan', e: '🚕', dur: 30, cost: 180, at: ['taxi'], eff: { noje: 1, komfort: .6 }, anim: 'use', sit: 1, mood: 'taxitur' },
  chaufforer: { n: 'Fika med chaufförerna', e: '☕', dur: 25, at: ['taxi'], eff: { socialt: .7, noje: .3 }, anim: 'talk', sit: 1, meet: .3 },
  biltvatt: { n: 'Titta på biltvätten', e: '🫧', dur: 15, at: ['taxi'], eff: { noje: .6 }, anim: 'use' }
});
for (const k of ['toa', 'vila']) CACTS[k].at.push('polis', 'sjukhus', 'taxi');
Object.assign(MOODLETS, {
  polisbesok: { n: 'Studiebesök hos polisen', v: 8, emo: 'glad', dur: 360 },
  god_garning: { n: 'Gjorde en god gärning', v: 10, emo: 'glad', dur: 360 },
  halsokoll: { n: 'Fick friskintyg', v: 8, emo: 'glad', dur: 360 },
  snall: { n: 'Hälsade på de sjuka', v: 8, emo: 'glad', dur: 300 },
  taxitur: { n: 'Åkte taxi genom stan', v: 8, emo: 'glad', dur: 300 }
});
// trafik: en polispatrull och en ambulans på utryckning
TRAFFIC.push({ road: 1, sp: 1.2, off: 37, dir: 1, c: 'polis', siren: 0 }, { road: 2, sp: 1.9, off: 140, dir: -1, c: 'ambulans', siren: 1 }, { road: 4, sp: 1.4, off: 90, dir: 1, c: 'polis', siren: 1 });

// ---- mark ------------------------------------------------------------------------------------------
const chk = (a, b) => (x, y) => (x + y) % 2 ? a : b;
function serviceGround(rect) {
  // polisen
  rect(1, -48, 19, -30, chk('#cfcbd4', '#c6c2cc')); rect(18, -48, 19, -30, '#d4d2da');
  rect(13, -47, 18, -36, '#6b6b78'); rect(2, -36, 12, -30, chk('#ddd6c8', '#d3ccbd')); rect(12, -33, 13, -31, '#e3dccf'); rect(13, -36, 18, -30, '#6b6b78');   // infart från Norra gatan till parkeringen
  rect(2, -46, 7, -42, chk('#8fa3b8', '#879bb0')); rect(2, -42, 7, -36, chk('#b9b9c2', '#b1b1ba'));
  rect(7, -46, 12, -40, chk('#c9a27a', '#bf9670')); rect(7, -40, 12, -36, chk('#e8e4dc', '#d9d4ca'));
  // sjukhuset
  rect(0, 61, 19, 83, chk('#cfcbd4', '#c6c2cc')); rect(18, 58, 19, 83, '#d4d2da');
  rect(13, 62, 18, 69, '#6b6b78'); rect(13, 69, 18, 76, '#8d8d99'); rect(1, 78, 14, 83, '#6b6b78'); rect(1, 76, 18, 78, '#e3dccf');
  rect(1, 63, 7, 69, chk('#d7e7ef', '#cfe0ea')); rect(1, 69, 7, 76, chk('#c8ece2', '#bde3d8'));
  rect(7, 63, 13, 70, chk('#e6eef2', '#dde7ec')); rect(7, 70, 13, 76, chk('#efe7d8', '#e6dccb'));
  // taxistationen
  rect(-75, -1, -52, 13, chk('#cfcbd4', '#c6c2cc')); rect(-75, 12, -52, 13, '#d4d2da');
  rect(-74, 7, -58, 12, '#6b6b78'); rect(-58, 6, -52, 12, '#6b6b78');
  rect(-74, 0, -70, 3, chk('#c9ced8', '#bfc5d0')); rect(-74, 3, -70, 6, chk('#f1d66b', '#3b3b48')); rect(-70, 0, -65, 6, chk('#c9a27a', '#bf9670'));
  rect(-64, 0, -58, 6, '#8d8d99'); rect(-57, 0, -53, 5, chk('#9fb3c8', '#95a9be'));
}
{
  const _cm = cityMarks;
  cityMarks = function (c) {
    _cm(c);
    c.save(); c.strokeStyle = '#f1eee6'; c.lineWidth = 1.5; c.beginPath();
    const ln = (x0, y0, x1, y1) => { const a = iso(x0, y0), b = iso(x1, y1); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); };
    for (let y = -46.1; y <= -36; y += 1.8) ln(13.2, y, 16.6, y);             // polisens parkering
    for (let x = 1.05; x <= 14; x += 1.7) ln(x, 78.4, x, 82.6);              // sjukhusets besöksparkering
    for (let x = -74; x <= -58; x += 2) ln(x, 7.4, x, 11.6);            // taxiplatser
    c.stroke();
    // helikopterplatta
    const [hx, hy] = iso(15.5, 72.5); c.beginPath(); c.ellipse(hx, hy, 70, 35, 0, 0, 7); c.lineWidth = 3; c.strokeStyle = '#f6d02a'; c.stroke();
    c.lineWidth = 4; c.strokeStyle = '#fff'; c.beginPath(); ln(14.8, 71.6, 14.8, 73.4); ln(16.2, 71.6, 16.2, 73.4); ln(14.8, 72.5, 16.2, 72.5); c.stroke();
    // ambulansfickan och taxizonen
    c.strokeStyle = '#f6d02a'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); ln(13.2, 62.4, 17.8, 62.4); ln(13.2, 68.8, 17.8, 68.8); ln(-73.8, 6.6, -58.2, 6.6); c.stroke(); c.setLineDash([]);
    const [tx, ty] = iso(-66, 12.5); c.fillStyle = '#f6d02a'; c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('TAXI', tx, ty + 4);
    c.restore();
  };
}

// ---- ritverktyg ------------------------------------------------------------------------------------
function wallSegs(a, b, gaps = []) { const out = []; let s = a; for (const [g0, g1] of gaps.slice().sort((p, q) => p[0] - q[0])) { if (g0 > s) out.push([s, g0]); s = Math.max(s, g1); } if (b > s) out.push([s, b]); return out; }
// vägg längs x vid y (tjocklek mot -y) och vägg längs y vid x (tjocklek mot -x)
function svWallY(list, ref, x0, x1, y, h, col, cap, gaps, deco) { for (const [a, b] of wallSegs(x0, x1, gaps)) P1(list, ref, a, y - .2, b, y, h, c => { drawBox(c, a, y - .2, 0, b, y, h, col, { top: cap }); if (deco) deco(c, a, b); }); }
function svWallX(list, ref, x, y0, y1, h, col, cap, gaps, deco) { for (const [a, b] of wallSegs(y0, y1, gaps)) P1(list, ref, x - .2, a, x, b, h, c => { drawBox(c, x - .2, a, 0, x, b, h, col, { top: cap }); if (deco) deco(c, a, b); }); }
const outside = () => glow() ? '#2d3a66' : '#bfe0ff';
function svDesk(c, x0, y0, x1, y1, col = '#c9a27a', h = 17) { for (const [lx, ly] of [[x0 + .06, y0 + .06], [x1 - .12, y0 + .06], [x0 + .06, y1 - .12], [x1 - .12, y1 - .12]]) drawBox(c, lx, ly, 0, lx + .06, ly + .06, h - 2, '#6b6b78'); drawBox(c, x0, y0, h - 2, x1, y1, h, col); }
function svMonitor(c, x, y, scr = '#7fd0ff') { drawBox(c, x - .05, y - .05, 17, x + .05, y + .05, 21, '#3b3b48'); drawBox(c, x - .32, y - .04, 21, x + .32, y + .04, 35, '#2e2e36'); winY(c, x - .27, x + .27, y + .04, 22.5, 33.5, glow() ? '#9fe0ff' : scr, null); }
function svChair(c, x, y, col = '#3b3b48', back = 'n') {
  drawBox(c, x - .04, y - .04, 0, x + .04, y + .04, 9, '#6b6b78'); drawBox(c, x - .22, y - .22, 9, x + .22, y + .22, 11, col);
  if (back === 'n') drawBox(c, x - .22, y - .22, 11, x + .22, y - .14, 24, col); else if (back === 's') drawBox(c, x - .22, y + .14, 11, x + .22, y + .22, 24, col);
  else if (back === 'w') drawBox(c, x - .22, y - .22, 11, x - .14, y + .22, 24, col); else drawBox(c, x + .14, y - .22, 11, x + .22, y + .22, 24, col);
}
function svPlant(c, x, y, s = .5) { drawBox(c, x - .2, y - .2, 0, x + .2, y + .2, 10, '#b5734a'); const [px, py] = iso(x, y, 10 + 14 * s); for (const [dx, dy, r] of [[0, -6, 9], [-6, 0, 7], [6, 0, 7], [0, 3, 7]]) { c.beginPath(); c.arc(px + dx * s * 2, py + dy * s * 2, r * s * 1.6, 0, 7); c.fillStyle = dy < 0 ? '#5fbf6f' : '#4aa35a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } }
function svBed(c, x0, y0, x1, y1, blanket, patient) {
  drawBox(c, x0, y0, 0, x1, y0 + .12, 26, '#9aa3b0'); drawBox(c, x0, y0, 0, x1, y1, 13, '#d9dde4', { top: '#f4f6f9' });
  drawBox(c, x0 + .08, y0 + .15, 13, x1 - .08, y0 + .6, 18, '#fff');
  drawBox(c, x0 + .04, y0 + (y1 - y0) * .38, 13, x1 - .04, y1 - .04, 16, blanket);
  if (patient != null) { const [hx, hy] = iso((x0 + x1) / 2, y0 + .42, 22); c.beginPath(); c.arc(hx, hy, 6, 0, 7); c.fillStyle = SKINS[patient % 6]; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(hx, hy - 1.5, 6, Math.PI, 0); c.fillStyle = HAIRC[(patient * 3) % 8]; c.fill(); }
}
function svCurtainY(c, x0, x1, y, col) { winY(c, x0, x1, y, 4, 58, col, null); c.strokeStyle = shade(col, -.25); c.lineWidth = 1; c.beginPath(); for (let x = x0 + .2; x < x1; x += .25) { const a = iso(x, y, 6), b = iso(x, y, 56); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); drawBox(c, x0 - .05, y - .03, 58, x1 + .05, y + .03, 60, '#9aa3b0'); }
function svCurtainX(c, x, y0, y1, col) { winX(c, x, y0, y1, 4, 58, col, null); c.strokeStyle = shade(col, -.25); c.lineWidth = 1; c.beginPath(); for (let y = y0 + .2; y < y1; y += .25) { const a = iso(x, y, 6), b = iso(x, y, 56); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); drawBox(c, x - .03, y0 - .05, 58, x + .03, y1 + .05, 60, '#9aa3b0'); }
function svFlag(c, x, y, h = 90, kind = 'se') {
  drawBox(c, x - .04, y - .04, 0, x + .04, y + .04, h, '#e9e9ef'); const T = R.time, w = (i) => Math.sin(T * 3 + i) * 2.5;
  const P = (u, v) => { const [a, b] = iso(x + u * .9, y, h - 4 - v * 20); return [a, b + w(u * 3) * u]; };
  const col = kind === 'se' ? '#2a6ebb' : kind === 'polis' ? '#1f3f8f' : '#fff';
  poly(c, [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], col);
  if (kind === 'se') { poly(c, [P(.32, 0), P(.45, 0), P(.45, 1), P(.32, 1)], '#f6d02a', null); poly(c, [P(0, .42), P(1, .42), P(1, .58), P(0, .58)], '#f6d02a', null); }
  if (kind === 'polis') { const [a, b] = P(.5, .5); c.fillStyle = '#f6d02a'; c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText('★', a, b + 3); }
  if (kind === 'red') { poly(c, [P(.4, .15), P(.6, .15), P(.6, .85), P(.4, .85)], '#e2553f', null); poly(c, [P(.2, .38), P(.8, .38), P(.8, .62), P(.2, .62)], '#e2553f', null); }
}
function svPylon(c, x, y, txt, bg, fg, icon) {
  drawBox(c, x - .15, y - .15, 0, x + .15, y + .15, 60, '#6b6b78'); drawBox(c, x - .2, y - 1.3, 60, x + .2, y + 1.3, 96, bg);
  const [a, b] = iso(x + .21, y, 82); c.fillStyle = fg; c.font = '800 11px Nunito, sans-serif'; c.textAlign = 'center'; c.save(); c.translate(a, b); c.transform(1, -.5, 0, 1, 0, 0); c.fillText(txt, 0, 0); if (icon) { c.font = '14px sans-serif'; c.fillText(icon, 0, -16); } c.restore();
}
function svLockers(c, x0, x1, y, h, col) { for (let x = x0; x < x1 - .01; x += .6) { drawBox(c, x, y, 0, x + .58, y + .5, h, col); for (let k = 0; k < 3; k++) { const a = iso(x + .15, y + .5, h - 8 - k * 3), b = iso(x + .43, y + .5, h - 8 - k * 3); c.strokeStyle = shade(col, -.35); c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } } }
function svVending(c, x, y, col = '#e2553f') { drawBox(c, x, y, 0, x + .75, y + .7, 52, col); winY(c, x + .08, x + .5, y + .7, 16, 46, '#dff3ff'); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const [a, b] = iso(x + .15 + k * .13, y + .7, 20 + r * 7); c.fillStyle = ['#f6d02a', '#5fbf6f', '#3fa7d6', '#ff7eb6'][(r + k) % 4]; c.fillRect(a - 2, b - 4, 4, 5); } winY(c, x + .56, x + .68, y + .7, 26, 36, '#3b3b48', null); }
function svSofa(c, x0, y0, x1, y1, col) { drawBox(c, x0, y0, 0, x1, y1, 11, col); drawBox(c, x0, y0, 11, x1, y0 + .28, 24, shade(col, -.05)); drawBox(c, x0, y0, 11, x0 + .22, y1, 18, shade(col, -.08)); drawBox(c, x1 - .22, y0, 11, x1, y1, 18, shade(col, -.08)); }
function svTvY(c, x0, x1, y, z0, z1, scr) { winY(c, x0, x1, y, z0, z1, '#2e2e36'); winY(c, x0 + .06, x1 - .06, y + .005, z0 + 2, z1 - 2, scr, null); }
function svTvX(c, x, y0, y1, z0, z1, scr) { winX(c, x, y0, y1, z0, z1, '#2e2e36'); winX(c, x + .005, y0 + .06, y1 - .06, z0 + 2, z1 - 2, scr, null); }
const staff = (c, x, y, k, s = 1.25) => person(c, x, y, k, R.time, { s });
// parkerad bil (vert = längs y)
function svCar(list, ref, x, y, vert, id, flip, raise = 0) {
  const hl = id === 'ambulans' ? 2.4 : 1.7, hw = .75;
  P1(list, ref, x - (vert ? hw : hl), y - (vert ? hl : hw), x + (vert ? hw : hl), y + (vert ? hl : hw), (id === 'ambulans' ? 90 : 56) + raise, c => { if (raise) { c.save(); c.translate(0, -raise); } carDraw(c, x, y, vert, id, flip); if (raise) c.restore(); });
}

// ---- polisstationen ----------------------------------------------------------------------------------
function polisPrims(list) {
  const P = PLACES.polis, ref = { k: 'place', id: 'polis' }, { x, y, w, d } = P, x1 = x + w, y1 = y + d, H = 72, BL = '#2b5fb4', YL = '#f6d02a', WALL = '#e8edf4';
  const open = () => isOpen(P);
  // bakväggar med fönster, blå-gul rand och skylt
  svWallY(list, ref, x, x1, y, H, WALL, BL, [], (c, a, b) => {
    winY(c, a, b, y + .005, 4, 9, BL, null); winY(c, a, b, y + .005, 9, 12, YL, null);
    for (let wx = a + .5; wx < b - 1; wx += 1.6) if (wx < 7 || wx > 8.6) windowY(c, wx, wx + 1, y + .005, 34, 58, outside(), { frame: '#c9d2df' });
    // whiteboard och skåp i kontoret
    winY(c, 3, 5.4, y + .01, 28, 54, '#fff'); c.strokeStyle = '#3fa7d6'; c.lineWidth = 1.5; c.beginPath(); const p1 = iso(3.3, y + .02, 46), p2 = iso(4.6, y + .02, 36), p3 = iso(5.1, y + .02, 48); c.moveTo(...p1); c.lineTo(...p2); c.lineTo(...p3); c.stroke();
    svTvY(c, 9, 11, y + .01, 54, 66, open() ? '#3fa7d6' : '#2a3550');
    sign(c, (a + b) / 2, y, H + 18, '★ POLISEN', '#fff', BL, 15);
  });
  svWallX(list, ref, x, y - .2, y1, H, WALL, BL, [], (c, a, b) => {
    winX(c, x + .005, a + .2, b, 4, 9, BL, null); winX(c, x + .005, a + .2, b, 9, 12, YL, null);
    for (let wy = y + .6; wy < y1 - 1; wy += 1.8) if (wy < -43.5 || wy > -41.3) windowX(c, x + .005, wy, wy + 1, 34, 58, outside(), { frame: '#c9d2df' });
    // karta med nålar över kontoret
    winX(c, x + .01, -45.6, -43.8, 24, 50, '#e9f1dd'); for (let i = 0; i < 6; i++) { const [a2, b2] = iso(x + .02, -45.4 + hash(i, 3) * 1.4, 28 + hash(3, i) * 18); c.beginPath(); c.arc(a2, b2, 2, 0, 7); c.fillStyle = ['#e2553f', '#3fa7d6', '#f6d02a'][i % 3]; c.fill(); }
  });
  // låga innerväggar och framväggar (uppskurna)
  svWallX(list, ref, 7, y, y1, 22, '#dfe5ee', '#b9c4d4', [[-44, -42.8], [-38.4, -37]]);
  svWallY(list, ref, 7, x1, -40, 22, '#dfe5ee', '#b9c4d4', [[9.2, 10.4]]);
  svWallY(list, ref, x, 7, -42, 22, '#dfe5ee', '#b9c4d4', [[5.6, 6.7]]);
  svWallX(list, ref, 4.5, -42, -39, 22, '#b9b9c2', '#9a9aa6');
  svWallY(list, ref, x, x1, y1, 14, WALL, BL, [[9, 10.6]], (c, a, b) => winY(c, a, b, y1, 4, 9, BL, null));
  svWallX(list, ref, x1, y, y1, 14, WALL, BL, [], (c, a, b) => winX(c, x1, a, b, 4, 9, BL, null));
  // dörrkarm med glas vid entrén
  P1(list, ref, 9, y1 - .2, 10.6, y1, 50, c => { drawBox(c, 8.9, y1 - .2, 0, 9, y1, 46, '#c9d2df'); drawBox(c, 10.6, y1 - .2, 0, 10.7, y1, 46, '#c9d2df'); drawBox(c, 8.9, y1 - .2, 44, 10.7, y1, 50, BL); });
  // kontor: fyra skrivbord
  for (const [dx, dy] of [[2.6, -45.3], [4.8, -45.3], [2.6, -43.4], [4.8, -43.4]]) {
    P1(list, ref, dx, dy, dx + 1.4, dy + .7, 36, c => { svDesk(c, dx, dy, dx + 1.4, dy + .7, '#d9c3a0'); svMonitor(c, dx + .5, dy + .25); drawBox(c, dx + .95, dy + .35, 17, dx + 1.25, dy + .55, 18.5, '#3b3b48'); });
    P1(list, ref, dx + .3, dy + .85, dx + .75, dy + 1.3, 24, c => svChair(c, dx + .52, dy + 1.07, '#3b3b48', 's'));
  }
  P1(list, ref, 2.7, -42.9, 3.3, -42.4, 40, c => staff(c, 3.0, -42.6, 6));
  P1(list, ref, 6.2, -45.9, 6.9, -45.3, 34, c => { drawBox(c, 6.2, -45.9, 0, 6.9, -45.3, 34, '#9aa3b0'); for (let k = 0; k < 3; k++) winY(c, 6.35, 6.75, -45.3, 6 + k * 10, 8 + k * 10, '#6b6b78', null); });
  P1(list, ref, 6.3, -42.9, 6.8, -42.4, 30, c => { drawBox(c, 6.3, -42.9, 0, 6.8, -42.4, 20, '#fff'); drawBox(c, 6.4, -42.8, 20, 6.7, -42.5, 30, '#bfe0ff', { alpha: .8 }); });
  // arrestceller med galler
  for (const cx of [2.2, 4.75]) P1(list, ref, cx, -41.8, cx + 1.4, -41.1, 14, c => { drawBox(c, cx, -41.8, 0, cx + 1.4, -41.1, 8, '#8d8d99'); drawBox(c, cx + .05, -41.75, 8, cx + 1.35, -41.15, 11, '#6b8ab8'); });
  for (const cx of [3.9, 6.4]) P1(list, ref, cx, -40.6, cx + .4, -40.1, 12, c => { drawBox(c, cx, -40.6, 0, cx + .4, -40.1, 10, '#d9dde4'); });
  P1(list, ref, x, -39.05, 7, -38.95, 44, c => {
    c.strokeStyle = '#4a4a55'; c.lineWidth = 2; c.beginPath();
    for (let bx = x + .15; bx < 7; bx += .22) { if (Math.abs(bx - 4.5) < .1) continue; const a = iso(bx, -39, 0), b = iso(bx, -39, 42); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
    for (const z of [2, 22, 42]) { const a = iso(x, -39, z), b = iso(7, -39, z); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke();
  });
  P1(list, ref, 2.3, -37.2, 4.3, -36.7, 14, c => bench(c, 2.4, -37.1, false));
  P1(list, ref, 6.2, -37, 6.7, -36.5, 44, c => { drawBox(c, 6.2, -37, 0, 6.7, -36.5, 26, '#d9dde4'); drawBox(c, 6.3, -36.9, 26, 6.6, -36.6, 42, '#9fd3f5', { alpha: .85 }); });
  // genomgångsrum: skåp, bord och flagga
  P1(list, ref, 7.3, -45.95, 11.5, -45.45, 50, c => svLockers(c, 7.3, 11.5, -45.95, 50, '#5f7fb8'));
  P1(list, ref, 8.4, -43.6, 11, -42.3, 20, c => svDesk(c, 8.4, -43.6, 11, -42.3, '#e8e4dc', 16));
  for (const [cx, cy, bk] of [[8.9, -44, 'n'], [10.4, -44, 'n'], [8.9, -41.9, 's'], [10.4, -41.9, 's']]) P1(list, ref, cx - .25, cy - .25, cx + .25, cy + .25, 24, c => svChair(c, cx, cy, BL, bk));
  P1(list, ref, 11.4, -41.2, 11.6, -41, 92, c => svFlag(c, 11.5, -41.1, 60, 'polis'));
  // reception
  P1(list, ref, 7.5, -39.5, 10.2, -38.6, 46, c => {
    drawBox(c, 7.5, -39.5, 0, 10.2, -38.7, 22, '#e8edf4', { left: BL }); drawBox(c, 7.45, -39.55, 22, 10.25, -38.65, 24, '#fff');
    drawBox(c, 7.6, -38.75, 24, 10.1, -38.7, 44, '#bfe0ff', { alpha: .45 });
    const [a, b] = iso(8.85, -38.6, 12); c.fillStyle = YL; c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillText('★', a, b);
    svMonitor(c, 8.2, -39.2);
  });
  P1(list, ref, 9.1, -39.95, 9.6, -39.6, 40, c => staff(c, 9.35, -39.75, 6));
  for (const cy of [-39.4, -38.6, -37.8]) P1(list, ref, 11.2, cy - .25, 11.7, cy + .25, 24, c => svChair(c, 11.45, cy, '#3fa7d6', 'e'));
  P1(list, ref, 11.3, -36.8, 11.8, -36.3, 40, c => svPlant(c, 11.55, -36.55));
  P1(list, ref, 7.3, -37, 7.8, -36.4, 40, c => svPlant(c, 7.55, -36.7, .45));
  // utsidan: flaggor, cykelställ, bänk och skylt
  for (const [fx, k] of [[3, 'se'], [4.3, 'polis'], [5.6, 'se']]) P1(list, ref, fx - .1, -33.6, fx + .1, -33.4, 100, c => svFlag(c, fx, -33.5, 96, k));
  P1(list, ref, 7, -34.2, 8.8, -33.8, 16, c => { for (let i = 0; i < 5; i++) { const a = iso(7.2 + i * .35, -34, 0), b = iso(7.2 + i * .35, -34, 12); c.strokeStyle = '#6b6b78'; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } });
  P1(list, ref, 2.6, -30.6, 4.2, -30.2, 20, c => bench(c, 2.6, -30.5, false));
  P1(list, ref, 12.3, -32.4, 12.7, -30.4, 100, c => svPylon(c, 12.5, -31.4, 'POLISEN', BL, '#fff', '★'));
  for (const ly of [-46.5, -38]) P1(list, ref, 17.5, ly - .2, 17.9, ly + .2, 70, c => lamp(c, 17.7, ly));
  for (const tx of [3, 6, 9, 12]) P1(list, ref, tx - .3, -47.9, tx + .3, -47.3, 90, c => tree(c, tx, -47.6, .9, tx % 2));
  // parkering: polisbilar med nosen mot huset
  [['polis', -45.2], ['polis', -43.4], [null, -41.6], ['polis', -39.8], ['#3b3b48', -37.9]].forEach(([id, cy]) => { if (id) svCar(list, ref, 14.9, cy, false, id, true); });
  svCar(list, ref, 8, -31.8, false, 'polis', false);
  P1(list, ref, x + w / 2 - .5, y + d / 2 - .5, x + w / 2 + .5, y + d / 2 + .5, H + 80, c => { closedSign(c, P); hereMark(c, 'polis', x + w / 2, y + d / 2, H + 40); });
  cityC.glow.push([7, y1 + .5, 30, 150, '170,200,255', 'polis'], [17.4, -30.6, 90, 90, '120,160,255', 'polis']);
}

// ---- sjukhuset -----------------------------------------------------------------------------------------
function sjukhusPrims(list) {
  const P = PLACES.sjukhus, ref = { k: 'place', id: 'sjukhus' }, { x, y, w, d } = P, x1 = x + w, y1 = y + d, H = 76, RD = '#e2553f', WALL = '#f6f7fa', TEAL = '#2f8f83';
  svWallY(list, ref, x, x1, y, H, WALL, RD, [], (c, a, b) => {
    winY(c, a, b, y + .005, 4, 10, TEAL, null);
    for (const wx of [1.6, 3.5, 5.4]) windowY(c, wx, wx + 1, y + .005, 34, 60, outside(), { frame: '#d5dbe2' });
    // monitorer över akutsängarna
    for (const mx of [8.2, 10.6]) { winY(c, mx - .4, mx + .4, y + .01, 38, 50, '#2e2e36'); c.strokeStyle = '#5fe08a'; c.lineWidth = 1.4; c.beginPath(); for (let k = 0; k <= 8; k++) { const [a2, b2] = iso(mx - .35 + k * .0875, y + .02, 44 + (k === 4 ? 5 : k === 5 ? -4 : 0)); k ? c.lineTo(a2, b2) : c.moveTo(a2, b2); } c.stroke(); }
    windowY(c, 11.6, 12.6, y + .005, 34, 60, outside(), { frame: '#d5dbe2' });
    sign(c, (a + b) / 2, y, H + 20, '✚ SJUKHUSET', '#fff', RD, 15);
  });
  svWallX(list, ref, x, y - .2, y1, H, WALL, RD, [], (c, a, b) => {
    winX(c, x + .005, a + .2, b, 4, 10, TEAL, null);
    for (const wy of [64.2, 66.6]) windowX(c, x + .005, wy, wy + 1, 34, 60, outside(), { frame: '#d5dbe2' });
    // handfat och skåp i operationssalen
    winX(c, x + .01, 70.6, 72.4, 30, 56, '#e9f4f2'); for (let k = 0; k < 3; k++) winX(c, x + .015, 70.8 + k * .55, 71.25 + k * .55, 36, 52, '#bfe0ff', '#9aa3b0');
  });
  svWallX(list, ref, 7, y, y1, 22, '#e9edf2', '#c9d2df', [[67.4, 68.6], [73.4, 74.6]]);
  svWallY(list, ref, x, 7, 69, 22, '#e9edf2', '#c9d2df', [[4.6, 5.8]]);
  svWallY(list, ref, 7, x1, 70, 22, '#e9edf2', '#c9d2df', [[9.4, 10.6]]);
  svWallY(list, ref, x, x1, y1, 14, WALL, RD, [[9, 10.8]], (c, a, b) => winY(c, a, b, y1, 4, 10, TEAL, null));
  svWallX(list, ref, x1, y, y1, 14, WALL, RD, [[64.4, 67]], (c, a, b) => winX(c, x1, a, b, 4, 10, TEAL, null));
  P1(list, ref, 9, y1 - .2, 10.8, y1, 52, c => { drawBox(c, 8.9, y1 - .2, 0, 9, y1, 48, '#d5dbe2'); drawBox(c, 10.8, y1 - .2, 0, 10.9, y1, 48, '#d5dbe2'); drawBox(c, 8.9, y1 - .2, 46, 10.9, y1, 52, RD); });
  // vårdavdelning: tre sängar, nattduksbord och blommor
  [[1.4, '#8fc7e8', 2], [3.3, '#f7b7c8', null], [5.2, '#b7e3a8', 4]].forEach(([bx, col, pat], i) => {
    P1(list, ref, bx, 63.1, bx + 1.3, 65.4, 28, c => svBed(c, bx, 63.1, bx + 1.3, 65.4, col, pat));
    P1(list, ref, bx + 1.35, 63.15, bx + 1.75, 63.6, 30, c => { drawBox(c, bx + 1.35, 63.15, 0, bx + 1.75, 63.6, 14, '#e9e2d4'); if (i !== 1) { drawBox(c, bx + 1.47, 63.28, 14, bx + 1.62, 63.43, 19, '#9fd3f5'); const [a, b] = iso(bx + 1.55, 63.35, 24); c.font = '9px sans-serif'; c.textAlign = 'center'; c.fillText('🌷', a, b); } });
    if (i < 2) P1(list, ref, bx + 1.6, 63.2, bx + 1.65, 65.8, 62, c => svCurtainX(c, bx + 1.62, 63.2, 65.8, '#bfe3df'));
  });
  P1(list, ref, 2.3, 66, 2.6, 66.3, 60, c => { drawBox(c, 2.42, 66.1, 0, 2.48, 66.16, 52, '#c9ced8'); drawBox(c, 2.3, 66.05, 52, 2.6, 66.2, 60, '#dff3ff', { alpha: .8 }); });
  P1(list, ref, 4.1, 67.2, 4.6, 67.7, 40, c => staff(c, 4.35, 67.45, 7));
  P1(list, ref, 1.3, 68.2, 2.3, 68.8, 20, c => { drawBox(c, 1.3, 68.2, 0, 2.3, 68.8, 16, '#c9a27a'); svChair(c, 2.7, 68.5, TEAL, 'e'); });
  // operationssal
  P1(list, ref, 2.8, 71.6, 5.4, 72.7, 24, c => { drawBox(c, 3.95, 71.95, 0, 4.25, 72.35, 14, '#9aa3b0'); drawBox(c, 2.8, 71.6, 14, 5.4, 72.7, 20, '#5fbf9a', { top: '#8fd9b8' }); });
  P1(list, ref, 3.6, 71.8, 4.6, 72.5, 110, c => { const [a, b] = iso(4.1, 72.15, 74); const [a0, b0] = iso(4.1, 72.15, 104); c.strokeStyle = '#9aa3b0'; c.lineWidth = 3; c.beginPath(); c.moveTo(a0, b0); c.lineTo(a, b); c.stroke(); c.beginPath(); c.ellipse(a, b + 4, 20, 9, 0, 0, 7); c.fillStyle = '#e9edf2'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.ellipse(a, b + 6, 13, 5, 0, 0, 7); c.fillStyle = glow() ? '#fff6c4' : '#fffbe6'; c.fill(); });
  P1(list, ref, 5.8, 71.4, 6.6, 72.1, 50, c => { drawBox(c, 5.8, 71.4, 0, 6.6, 72.1, 30, '#c9ced8'); winY(c, 5.9, 6.5, 72.1, 32, 48, '#2e2e36'); c.strokeStyle = '#5fe08a'; c.lineWidth = 1.2; c.beginPath(); for (let k = 0; k <= 6; k++) { const [a, b] = iso(5.95 + k * .09, 72.11, 40 + Math.sin(R.time * 6 + k) * 4); k ? c.lineTo(a, b) : c.moveTo(a, b); } c.stroke(); });
  P1(list, ref, 2.5, 73.3, 3.4, 73.8, 20, c => { drawBox(c, 2.5, 73.3, 0, 3.4, 73.8, 18, '#c9ced8'); for (let k = 0; k < 4; k++) drawBox(c, 2.6 + k * .2, 73.45, 18, 2.68 + k * .2, 73.65, 19.5, '#e9e9ef'); });
  P1(list, ref, 3.4, 70.7, 3.9, 71.2, 40, c => staff(c, 3.65, 70.95, 2));
  P1(list, ref, 4.8, 73.2, 5.3, 73.7, 40, c => staff(c, 5.05, 73.45, 2));
  // akuten: britsar med draperier, defibrillator och sköterska
  for (const bx of [7.5, 9.9]) { P1(list, ref, bx, 63.2, bx + 1.2, 65.4, 28, c => svBed(c, bx, 63.2, bx + 1.2, 65.4, '#dfe6ee', bx < 8 ? 1 : null)); P1(list, ref, bx - .1, 65.85, bx + 1.6, 65.95, 62, c => svCurtainY(c, bx - .1, bx + 1.1, 65.9, '#9fd3c8')); }
  P1(list, ref, 12.2, 67.2, 12.8, 67.9, 40, c => { drawBox(c, 12.2, 67.2, 0, 12.8, 67.9, 30, RD); drawBox(c, 12.3, 67.3, 30, 12.7, 67.8, 38, '#f4f1ea'); });
  P1(list, ref, 9.4, 67.6, 9.9, 68.1, 40, c => staff(c, 9.65, 67.85, 7));
  P1(list, ref, 11.7, 63.3, 12.8, 63.9, 50, c => { drawBox(c, 11.7, 63.3, 0, 12.8, 63.9, 40, '#e9edf2'); winY(c, 11.8, 12.7, 63.9, 8, 36, '#bfe0ff'); });
  // väntrum och reception
  P1(list, ref, 7.4, 70.5, 10, 71.4, 40, c => { drawBox(c, 7.4, 70.5, 0, 10, 71.4, 22, '#fff', { left: TEAL }); drawBox(c, 7.35, 70.45, 22, 10.05, 71.45, 24, '#e9e2d4'); svMonitor(c, 8, 70.8); const [a, b] = iso(8.9, 71.41, 12); c.fillStyle = RD; c.font = '800 12px sans-serif'; c.textAlign = 'center'; c.fillText('✚', a, b); });
  P1(list, ref, 8.9, 70.1, 9.4, 70.4, 40, c => staff(c, 9.1, 70.25, 7));
  for (const cy of [73, 74.5]) for (const cx of [10.6, 11.3, 12]) P1(list, ref, cx - .25, cy - .25, cx + .25, cy + .25, 24, c => svChair(c, cx, cy, '#3fa7d6', 's'));
  P1(list, ref, 11.05, 73.1, 11.55, 73.5, 34, c => person(c, 11.3, 73.3, 3, R.time, { s: 1.15 }));
  P1(list, ref, 12.1, 70.3, 12.9, 71.05, 52, c => svVending(c, 12.12, 70.3, '#3fa7d6'));
  P1(list, ref, 7.5, 74.4, 8.9, 75.7, 14, c => { poly(c, [iso(7.5, 74.4, 1), iso(8.9, 74.4, 1), iso(8.9, 75.7, 1), iso(7.5, 75.7, 1)], '#ffd98a'); for (let k = 0; k < 4; k++) drawBox(c, 7.7 + k * .28, 74.8 + (k % 2) * .4, 1, 7.92 + k * .28, 75.02 + (k % 2) * .4, 8, ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d02a'][k]); });
  P1(list, ref, 12.3, 75.2, 12.8, 75.7, 40, c => svPlant(c, 12.55, 75.45));
  // ambulanshall med tak, ambulanser och helikopterplatta
  svCar(list, ref, 15.6, 64.3, false, 'ambulans', false); svCar(list, ref, 15.6, 67.1, false, 'ambulans', false);
  P1(list, ref, 13, 62.6, 18.2, 68.9, 104, c => {
    for (const [px, py] of [[17.8, 62.8], [17.8, 68.7]]) drawBox(c, px - .1, py - .1, 0, px + .1, py + .1, 96, '#c9ced8');
    drawBox(c, 13, 62.6, 96, 18.2, 68.9, 102, '#f6f7fa', { alpha: .55, top: 'rgba(246,247,250,.6)' });
    drawBox(c, 13, 68.8, 96, 18.2, 68.9, 102, RD); sign(c, 15.6, 68.9, 108, 'AKUT', '#fff', RD, 12);
  });
  // besöksparkering och taxi vid entrén
  [[1.9, '#f4f1ea'], [3.6, null], [5.3, '#3fa7d6'], [7, '#5fbf6f'], [8.7, null], [10.4, '#e2553f'], [12.1, '#a05bd6']].forEach(([cx, col]) => { if (col) svCar(list, ref, cx, 80.5, true, col, true); });
  svCar(list, ref, 15.2, 77.1, false, 'taxi', false);
  P1(list, ref, 11.3, 76.4, 12.9, 76.8, 20, c => bench(c, 11.3, 76.5, false));
  P1(list, ref, 17.2, 80.4, 17.6, 82.4, 100, c => svPylon(c, 17.4, 81.4, 'SJUKHUS', RD, '#fff', '✚'));
  P1(list, ref, 1.2, 76.6, 1.4, 76.8, 100, c => svFlag(c, 1.3, 76.7, 90, 'red'));
  for (const ly of [62, 76.6, 82.4]) P1(list, ref, 18.1, ly - .2, 18.5, ly + .2, 70, c => lamp(c, 18.3, ly));
  for (const [tx, ty] of [[0.4, 62], [0.4, 70], [0.4, 78], [6, 61.6], [10, 61.6]]) P1(list, ref, tx - .3, ty - .3, tx + .3, ty + .3, 90, c => tree(c, tx, ty, .85, Math.round(tx) % 2));
  P1(list, ref, x + w / 2 - .5, y + d / 2 - .5, x + w / 2 + .5, y + d / 2 + .5, H + 80, c => { hereMark(c, 'sjukhus', x + w / 2, y + d / 2, H + 40); });
  cityC.glow.push([9.9, y1 + .5, 30, 160, '255,240,230', 'sjukhus'], [15.6, 68.9, 96, 120, '255,120,110', 'sjukhus'], [17.4, 81.4, 90, 90, '255,140,130', 'sjukhus']);
}

// ---- taxistationen -------------------------------------------------------------------------------------
function taxiPrims(list) {
  const P = PLACES.taxi, ref = { k: 'place', id: 'taxi' }, { x, y, w, d } = P, x1 = x + w, y1 = y + d, H = 64, YL = '#f6c02a', BK = '#2e2e36', WALL = '#f4efe2';
  const checker = (c, a, b, yy, z0) => { for (let i = 0, xx = a; xx < b - .01; xx += .3, i++) { winY(c, xx, Math.min(b, xx + .3), yy, z0, z0 + 3, i % 2 ? BK : YL, null); winY(c, xx, Math.min(b, xx + .3), yy, z0 + 3, z0 + 6, i % 2 ? YL : BK, null); } };
  // kontorshuset
  svWallY(list, ref, x, x1, y, H, WALL, YL, [], (c, a, b) => {
    checker(c, a, b, y + .005, 6);
    // stor skärm med stadskarta i växeln
    winY(c, -73.6, -71, y + .01, 28, 54, '#1f2a44'); c.strokeStyle = '#4a6a9a'; c.lineWidth = 1; c.beginPath(); for (let k = 1; k < 4; k++) { const a1 = iso(-73.6 + k * .65, y + .02, 29), b1 = iso(-73.6 + k * .65, y + .02, 53); c.moveTo(...a1); c.lineTo(...b1); const a2 = iso(-73.6, y + .02, 28 + k * 6.5), b2 = iso(-71, y + .02, 28 + k * 6.5); c.moveTo(...a2); c.lineTo(...b2); } c.stroke();
    for (let k = 0; k < 5; k++) { const [a3, b3] = iso(-73.4 + hash(k, 9) * 2.2, y + .03, 31 + hash(9, k) * 20); c.beginPath(); c.arc(a3, b3, 2, 0, 7); c.fillStyle = (k + Math.floor(R.time * 2)) % 3 ? YL : '#5fe08a'; c.fill(); }
    windowY(c, -68.8, -67.8, y + .005, 32, 54, outside(), { frame: '#d9d2c0' });
    svTvY(c, -67.3, -65.8, y + .01, 34, 46, '#3fa7d6');
    sign(c, (a + b) / 2, y, H + 18, '🚕 TAXI STAN', BK, YL, 14);
  });
  svWallX(list, ref, x, y - .2, y1, H, WALL, YL, [], (c, a, b) => { windowX(c, x + .005, 3.6, 4.8, 30, 52, outside(), { frame: '#d9d2c0' }); });
  svWallX(list, ref, -70, y, y1, 22, '#ece4d2', '#d9cdb2', [[4, 5.2]]);
  svWallY(list, ref, x, -70, 3, 22, '#ece4d2', '#d9cdb2', [[-72.6, -71.4]]);
  svWallY(list, ref, x, x1, y1, 14, WALL, YL, [[-68.6, -67]], (c, a, b) => checker(c, a, b, y1, 4));
  svWallX(list, ref, x1, y, y1, 14, WALL, YL, []);
  // växeln
  P1(list, ref, -73.7, .3, -71.2, 1.1, 40, c => { svDesk(c, -73.7, .3, -71.2, 1.1, '#9aa3b0'); svMonitor(c, -73.2, .6, '#5fe08a'); svMonitor(c, -72.45, .6); svMonitor(c, -71.7, .6, '#ffd98a'); });
  P1(list, ref, -72.7, 1.3, -72.2, 1.8, 40, c => { svChair(c, -72.45, 1.55, BK, 's'); staff(c, -72.45, 1.4, 3); });
  P1(list, ref, -70.9, .3, -70.3, .9, 40, c => { drawBox(c, -70.9, .3, 0, -70.3, .9, 30, '#6b6b78'); for (let k = 0; k < 3; k++) { const [a, b] = iso(-70.6, .91, 12 + k * 6); c.beginPath(); c.arc(a, b, 1.6, 0, 7); c.fillStyle = k === Math.floor(R.time * 3) % 3 ? '#5fe08a' : '#2a3a2a'; c.fill(); } });
  // kundtjänst
  P1(list, ref, -73.6, 4.2, -71.1, 5, 40, c => { drawBox(c, -73.6, 4.2, 0, -71.1, 5, 22, YL, { left: BK }); drawBox(c, -73.65, 4.15, 22, -71.05, 5.05, 24, '#fff'); checker(c, -73.5, -71.2, 5, 10); svMonitor(c, -72.9, 4.5); });
  P1(list, ref, -72.4, 3.7, -71.9, 4.1, 40, c => staff(c, -72.15, 3.85, 0));
  P1(list, ref, -70.9, 5.1, -70.4, 5.6, 40, c => svPlant(c, -70.65, 5.35));
  // personalrummet
  P1(list, ref, -69.5, .3, -67, 1.25, 26, c => svSofa(c, -69.5, .3, -67, 1.25, '#3fa7d6'));
  P1(list, ref, -69.2, .5, -68.7, .9, 34, c => person(c, -68.95, .9, 1, R.time, { s: 1.15 }));
  P1(list, ref, -68.9, 1.9, -67.6, 2.7, 14, c => { svDesk(c, -68.9, 1.9, -67.6, 2.7, '#c9a27a', 11); drawBox(c, -68.5, 2.15, 11, -68.35, 2.3, 15, '#fff'); });
  P1(list, ref, -65.95, .3, -65.2, 1, 52, c => svVending(c, -65.95, .3));
  P1(list, ref, -65.9, 1.4, -65.3, 2, 40, c => { drawBox(c, -65.9, 1.4, 0, -65.3, 2, 24, '#6b4a33'); drawBox(c, -65.8, 1.5, 24, -65.4, 1.9, 34, '#2e2e36'); const [a, b] = iso(-65.6, 1.7, 40); c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText('☕', a, b - Math.sin(R.time * 2) * 2); });
  for (const [cx, cy] of [[-66.6, 3.6], [-66.6, 4.5]]) P1(list, ref, cx - .25, cy - .25, cx + .25, cy + .25, 24, c => svChair(c, cx, cy, YL, 'e'));
  P1(list, ref, -67.4, 3.7, -66.9, 4.4, 20, c => svDesk(c, -67.4, 3.6, -66.9, 4.5, '#e9e2d4', 15));
  P1(list, ref, -69.6, 5, -69.1, 5.5, 40, c => svPlant(c, -69.35, 5.25, .45));
  // verkstaden: lyft med taxi, verktygstavla och däck
  svWallY(list, ref, -64, -58, y, 70, '#c9ced8', '#8d939e', [], (c, a, b) => {
    winY(c, -63.5, -61, y + .01, 24, 50, '#d9c9a8'); for (let k = 0; k < 8; k++) { const [a2, b2] = iso(-63.3 + k * .3, y + .02, 30 + (k % 3) * 7); c.strokeStyle = ['#e2553f', '#3b3b48', '#3fa7d6'][k % 3]; c.lineWidth = 2; c.beginPath(); c.moveTo(a2, b2); c.lineTo(a2, b2 + 9); c.stroke(); }
    sign(c, -61, y, 82, '🔧 VERKSTAD', '#fff', '#6b6b78', 11);
  });
  svWallX(list, ref, -64, y - .2, y1, 70, '#c9ced8', '#8d939e', [], (c, a, b) => { windowX(c, -63.995, 2, 3.4, 30, 52, outside(), { frame: '#aab1bd' }); });
  svWallX(list, ref, -58, y, y1, 16, '#c9ced8', '#8d939e', []);
  P1(list, ref, -64, y1 - .25, -58, y1, 70, c => { drawBox(c, -64, y1 - .25, 54, -58, y1, 70, '#8d939e'); for (let k = 0; k < 4; k++) winY(c, -63.9, -58.1, y1, 56 + k * 3.5, 57.5 + k * 3.5, '#6b6b78', null); });
  for (const px of [-62.6, -59.4]) P1(list, ref, px - .15, 1.2, px + .15, 4.8, 40, c => { drawBox(c, px - .15, 1.3, 0, px + .15, 1.6, 40, '#e2553f'); drawBox(c, px - .15, 4.4, 0, px + .15, 4.7, 40, '#e2553f'); });
  svCar(list, ref, -61, 3, true, 'taxi', false, 24);
  P1(list, ref, -63.8, 5, -63, 5.8, 22, c => { for (let k = 0; k < 4; k++) { const [a, b] = iso(-63.4, 5.4, 2 + k * 5); c.beginPath(); c.ellipse(a, b, 11, 5.5, 0, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); c.strokeStyle = '#555'; c.stroke(); } });
  P1(list, ref, -58.9, .3, -58.3, 1.4, 30, c => { drawBox(c, -58.9, .3, 0, -58.3, 1.4, 28, '#e2553f'); for (let k = 0; k < 3; k++) winX(c, -58.3, .45, 1.25, 6 + k * 7, 9 + k * 7, '#9a3a2a', null); });
  P1(list, ref, -63.7, .3, -63.2, .8, 26, c => { drawBox(c, -63.7, .3, 0, -63.2, .8, 24, '#3fa7d6'); });
  P1(list, ref, -60.3, 5.1, -59.8, 5.6, 40, c => staff(c, -60.05, 5.35, 6));
  // biltvätten
  svCar(list, ref, -55.4, 2.6, true, 'taxi', true);
  P1(list, ref, -57, 1.9, -53.6, 3.3, 92, c => {
    for (const px of [-56.9, -53.8]) drawBox(c, px, 2.2, 0, px + .2, 3, 80, '#3fa7d6');
    drawBox(c, -56.9, 2.2, 80, -53.6, 3, 90, '#3fa7d6'); sign(c, -55.3, 3, 98, '🫧 TVÄTT', '#fff', '#3fa7d6', 10);
    for (const [bx, s] of [[-56.4, 1], [-54.3, -1]]) { const T = R.time * 8 * s; for (let k = 0; k < 6; k++) { const [a, b] = iso(bx, 2.6, 8 + k * 11); c.beginPath(); c.ellipse(a + Math.sin(T + k) * 2, b, 9, 5, 0, 0, 7); c.fillStyle = k % 2 ? '#6fb7ff' : '#3f8fe0'; c.fill(); } }
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 8; k++) { const [a, b] = iso(-55.4 + Math.sin(k * 2.3) * .6, 2.6 + Math.cos(k * 1.7) * 1.2, 30 + ((R.time * 20 + k * 9) % 40)); c.beginPath(); c.arc(a, b, 2 + (k % 3), 0, 7); c.fill(); }
  });
  // laddstolpar med tak
  for (const [px, k] of [[-56.6, 0], [-54.2, 1]]) P1(list, ref, px - .2, 7.2, px + .2, 7.6, 40, c => { drawBox(c, px - .2, 7.2, 0, px + .2, 7.6, 34, '#f4f1ea'); winY(c, px - .12, px + .12, 7.6, 20, 30, '#5fe08a'); const [a, b] = iso(px, 7.62, 14); c.strokeStyle = '#2e2e36'; c.lineWidth = 2; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + (k ? 10 : -10), b + 14, a + (k ? 4 : -4), b + 24); c.stroke(); });
  svCar(list, ref, -56.6, 9.4, true, 'taxi', false); svCar(list, ref, -54.2, 9.4, true, 'taxi', false);
  P1(list, ref, -57.6, 6.8, -53, 11.8, 100, c => { for (const [px, py] of [[-57.4, 7], [-53.2, 7]]) drawBox(c, px - .08, py - .08, 0, px + .08, py + .08, 90, '#c9ced8'); drawBox(c, -57.6, 6.8, 90, -53, 7.6, 96, '#2e2e36', { top: '#3b3b48' }); sign(c, -55.4, 7.6, 102, '⚡ LADDA', BK, '#5fe08a', 10); });
  // taxiplatser
  [-73, -71, -69, -67, -65, -63, -61, -59].forEach((cx, i) => { if ([2, 5].includes(i)) return; svCar(list, ref, cx, 9.4, true, 'taxi', false); });
  P1(list, ref, -56.4, 12.2, -55.6, 12.8, 100, c => svPylon(c, -55.9, 12.5, 'TAXI', YL, BK, '🚕'));
  P1(list, ref, -66.3, 12.2, -65.9, 12.6, 50, c => { drawBox(c, -66.15, 12.35, 0, -66.05, 12.45, 40, '#6b6b78'); drawBox(c, -66.6, 12.35, 40, -65.6, 12.45, 52, YL); const [a, b] = iso(-66.1, 12.46, 44); c.fillStyle = BK; c.font = '800 7px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('TAXIKÖ', a, b); });
  for (const lx of [-74.4, -63, -52.6]) P1(list, ref, lx - .2, 12.1, lx + .2, 12.5, 70, c => lamp(c, lx, 12.3));
  for (const [tx, ty] of [[-74.6, -.6], [-70, -.7], [-60, -.7], [-52.5, 2], [-52.5, 5]]) P1(list, ref, tx - .3, ty - .3, tx + .3, ty + .3, 90, c => tree(c, tx, ty, .85, Math.round(-tx) % 2));
  P1(list, ref, x + w / 2 - .5, y + d / 2 - .5, x + w / 2 + .5, y + d / 2 + .5, H + 80, c => { closedSign(c, P); hereMark(c, 'taxi', x + w / 2, y + d / 2, H + 40); });
  cityC.glow.push([-67.8, y1 + .5, 26, 130, '255,220,140', 'taxi'], [-55.4, 7.2, 92, 110, '150,255,190', 'taxi'], [-55.9, 12.5, 90, 80, '255,210,90', 'taxi']);
}
{
  const _pp = placePrims;
  placePrims = function (list) { _pp(list); polisPrims(list); sjukhusPrims(list); taxiPrims(list); };
}

// ---- interiörer i platsvyn -----------------------------------------------------------------------------
Object.assign(SCENE, {
  polis: { floor: (x, y) => (x + y) % 2 ? '#e8e4dc' : '#d9d4ca', wall: '#e8edf4', wall2: '#d5deea' },
  sjukhus: { floor: (x, y) => (x + y) % 2 ? '#e6eef2' : '#dde7ec', wall: '#f6f7fa', wall2: '#e9edf2' },
  taxi: { floor: (x, y) => (x + y) % 2 ? '#f1d66b' : '#3b3b48', wall: '#f4efe2', wall2: '#ece4d2' }
});
const SCENE_PROPS = {
  polis: (c) => {
    winY(c, 0, 6, .01, 8, 14, '#2b5fb4', null); winY(c, 0, 6, .01, 14, 18, '#f6d02a', null);
    drawBox(c, 3.4, 0, 0, 5.8, .9, 24, '#e8edf4', { left: '#2b5fb4' }); drawBox(c, 3.6, .85, 24, 5.6, .9, 48, '#bfe0ff', { alpha: .45 }); svMonitor(c, 4.2, .4);
    sign(c, 3, 0, 96, '★ POLISEN', '#fff', '#2b5fb4', 12); svFlag(c, .5, .6, 70, 'se'); svFlag(c, .5, 1.6, 70, 'polis');
    for (const y of [2.2, 3, 3.8]) svChair(c, .5, y, '#3fa7d6', 'w'); svPlant(c, 5.5, 5.3);
    winX(c, .01, 4.2, 5.6, 30, 70, '#e9f1dd');
  },
  sjukhus: (c) => {
    winY(c, 0, 6, .01, 6, 12, '#2f8f83', null); sign(c, 3, 0, 96, '✚ SJUKHUSET', '#fff', '#e2553f', 12);
    svBed(c, 3.8, .2, 5, 2.4, '#8fc7e8', 2); svCurtainX(c, 3.5, .2, 2.6, '#bfe3df');
    drawBox(c, .2, .3, 0, 2.4, 1.1, 22, '#fff', { left: '#2f8f83' }); svMonitor(c, .8, .6);
    for (const x of [1, 1.7]) svChair(c, x, 4.6, '#3fa7d6', 's'); svVending(c, 5.1, 4.2, '#3fa7d6'); svPlant(c, .4, 5.4);
  },
  taxi: (c) => {
    sign(c, 3, 0, 96, '🚕 TAXI STAN', '#2e2e36', '#f6c02a', 12);
    svSofa(c, .3, .2, 2.8, 1.15, '#3fa7d6'); svVending(c, 5, .2); svTvX(c, .01, 2, 3.6, 40, 56, '#3fa7d6');
    windowY(c, 3.4, 5.4, .01, 30, 64, glow() ? '#2d3a66' : '#bfe0ff', { frame: '#d9d2c0' }); svPlant(c, .4, 5.4);
  }
};
