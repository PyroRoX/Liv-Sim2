/* Liv_Sim 2 – staden runt hemmet: gator, grannarnas hus (byggda efter deras personligheter),
   Klubben Nova, kafé, park, gym, bibliotek och torg. Man går dit, ser platsen i ett eget fönster
   och väljer vad figuren gör och vem den träffar. */
'use strict';

// ---- platser ------------------------------------------------------------------------------------
// öppettider [från, till] i timmar (till < från = över midnatt)
const PLACES = {
  klubb: { n: 'Klubben Nova', e: '💃', open: [18, 3], fee: 100, x: 0, y: 17, w: 8, d: 4, kids: false, desc: 'Dansgolv, DJ och bar. Här träffar man folk!' },
  kafe: { n: 'Kafé Kanel', e: '☕', open: [7, 20], x: 9, y: 17, w: 4, d: 4, desc: 'Fika, bullar och lugna samtal.' },
  park: { n: 'Stadsparken', e: '🌳', open: [6, 23], x: 14, y: 16, w: 8, d: 6, desc: 'Promenader, lek och fågelmatning.' },
  gym: { n: 'Gymmet Puls', e: '🏋️', open: [6, 23], fee: 60, x: -7, y: 17, w: 6, d: 4, desc: 'Träna kondition och träffa andra aktiva.' },
  bibliotek: { n: 'Biblioteket', e: '📚', open: [9, 19], x: 24, y: 17, w: 6, d: 4, desc: 'Lugnt och tyst. Läs och lär dig nya saker.' },
  torg: { n: 'Torget', e: '🧺', open: [8, 20], x: -15, y: 17, w: 7, d: 4, desc: 'Marknadsstånd, glass och folkliv.' }
};
// tomter för grannarnas hus: [x, y, framsida] – framsidan 'y' = dörr mot +y, 'x' = dörr mot +x
const HOME_SLOTS = [[-16, -10, 'y'], [-9, -10, 'y'], [0, -10, 'y'], [6, -10, 'y'], [12, -10, 'y'], [22, -10, 'y'], [-10, 1, 'x'], [-10, 7, 'x'], [23, 1, 'y'], [23, 7, 'y']];

function isOpen(P, h = hourOf()) { const [a, b] = P.open; return a < b ? h >= a && h < b : h >= a || h < b; }
function city() { if (!G.city) G.city = { homes: {}, where: {}, visits: {} }; return G.city; }

// ---- grannhushåll ------------------------------------------------------------------------------
function households() {
  const fams = {};
  for (const n of G.npcs) { if (!n.sur) continue; (fams[n.sur] = fams[n.sur] || []).push(n); }
  const C = city();
  // släpp tomter för familjer som inte finns kvar, ge nya familjer en ledig tomt
  for (const sur of Object.keys(C.homes)) if (!fams[sur]) delete C.homes[sur];
  const used = new Set(Object.values(C.homes));
  for (const sur of Object.keys(fams).sort((a, b) => fams[b].length - fams[a].length)) {
    if (C.homes[sur] != null) continue;
    const free = HOME_SLOTS.findIndex((_, i) => !used.has(i)); if (free < 0) break;
    C.homes[sur] = free; used.add(free);
  }
  return Object.entries(C.homes).map(([sur, i]) => ({ sur, slot: i, members: fams[sur] || [] })).filter(h => h.members.length);
}
const famOf = sur => households().find(h => h.sur === sur);
// stil efter personligheterna i familjen
function homeStyle(h) {
  const T = {}; for (const n of h.members) for (const t of n.traits || []) T[t] = (T[t] || 0) + 1;
  const has = t => (T[t] || 0) > 0, seed = [...h.sur].reduce((a, c) => a + c.charCodeAt(0), 0);
  const old = h.members.filter(n => n.stage === 'aldre').length >= Math.max(1, h.members.filter(n => isAdult(n)).length);
  const kids = h.members.some(n => ['barn', 'tonaring'].includes(n.stage));
  const walls = has('kreativ') ? ['#f59ac6', '#8ad6d0', '#c6a3f0'] : has('romantisk') ? ['#f8c6d2', '#f3d1e6'] : has('enstoring') ? ['#7d8796', '#6d6a7a'] : has('glad') ? ['#f7dd72', '#fbe7a1'] : old ? ['#e8dcc4', '#d9c9a8'] : has('ambitios') ? ['#f4f4f6', '#dfe3ea'] : ['#e9a37a', '#a7c7e7', '#c7e2b2', '#f4e1c1', '#d9b9e8'];
  const roofs = has('enstoring') ? ['#3b3b48'] : has('kreativ') ? ['#5b6cff', '#ff7eb6'] : old ? ['#8a4a3b'] : ['#a0462f', '#3b4f8a', '#3f7a4a', '#8a4a3b', '#5a3b7a'];
  const S0 = {
    wall: walls[seed % walls.length], roof: roofs[(seed >> 2) % roofs.length],
    roofType: has('ambitios') ? 'flat' : has('enstoring') || has('genialisk') ? 'steep' : old ? 'hip' : seed % 3 === 0 ? 'hip' : 'gable',
    big: has('ambitios') || h.members.length >= 4, tower: has('bokmal') || has('genialisk'), dish: has('genialisk'),
    fence: has('prydlig'), hedge: has('enstoring'), messy: has('slarvig') || has('lat'), hoop: has('aktiv'), pool: has('ambitios'),
    roses: has('romantisk'), flowers: has('glad') || old, veg: has('matalskare'), lights: has('social') || has('skamtare'), notes: has('musikalisk'),
    art: has('kreativ'), swing: kids, gnome: old, hammock: has('lat'), seed
  };
  // bara familjens tydligaste drag syns, annars blir tomten rörig
  const src = { fence: ['prydlig'], hedge: ['enstoring'], messy: ['slarvig', 'lat'], hoop: ['aktiv'], pool: ['ambitios'], roses: ['romantisk'], flowers: ['glad'], veg: ['matalskare'], lights: ['social', 'skamtare'], notes: ['musikalisk'], art: ['kreativ'], hammock: ['lat'], tower: ['bokmal', 'genialisk'], dish: ['genialisk'] };
  const score = k => Math.max(...src[k].map(t => T[t] || 0)) + ((seed >> (k.length % 5)) & 1) * .1;
  const on = Object.keys(src).filter(k => S0[k]).sort((a, b) => score(b) - score(a));
  for (const k of on.slice(3)) S0[k] = false;
  if (S0.dish && !S0.tower) S0.dish = false;
  return S0;
}
function traitWords(h) {
  const T = {}; for (const n of h.members) for (const t of n.traits || []) T[t] = (T[t] || 0) + 1;
  return Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => TRAITS[t] ? TRAITS[t].e + ' ' + TRAITS[t].n.toLowerCase() : '').filter(Boolean).join(', ');
}

// ---- ritning: mark och gator ---------------------------------------------------------------------
{
  const _dg = drawGround;
  drawGround = function (c) {
    _dg(c);
    const road = '#5d5d6b', walk = '#d4d2da', ex = 22;
    const tile = (x, y, col) => poly(c, tilePts(x, y), col, null);
    // gator runt kvarteret: norr (y -3..-2), väster (x -3..-2), öster (x 19..20)
    for (let x = -ex; x < W + ex; x++) { tile(x, -3, road); tile(x, -2, road); tile(x, -1, walk); tile(x, -4, walk); }
    for (let y = -ex; y < 13; y++) { if (y === -3 || y === -2) continue; for (const x of [-3, -2, W + 1, W + 2]) tile(x, y, road); for (const x of [-1, -4, W, W + 3]) if (y !== -1 && y !== -4 && y !== 12) tile(x, y, walk); }
    // trottoar på södra sidan och torgytor framför byggnaderna
    for (let x = -ex; x < W + ex; x++) tile(x, 15, walk);
    for (const k in PLACES) { const P = PLACES[k]; if (k === 'park') continue; for (let x = P.x - 1; x < P.x + P.w + 1; x++) tile(x, 16, '#e3dccf'); }
    // parkens gångar
    const Pk = PLACES.park; for (let y = Pk.y; y < Pk.y + Pk.d; y++) for (let x = Pk.x; x < Pk.x + Pk.w; x++) tile(x, y, (x === Pk.x + 3 || y === Pk.y + 3) ? '#e6d3a8' : shade(grassColor(x, y), -.06));
    // torgets stenläggning
    const Pt = PLACES.torg; for (let y = Pt.y; y < Pt.y + Pt.d; y++) for (let x = Pt.x; x < Pt.x + Pt.w; x++) tile(x, y, (x + y) % 2 ? '#cfc6b8' : '#ddd5c7');
    // uppfarter till grannhusen
    for (const h of households()) {
      const [sx, sy, f] = HOME_SLOTS[h.slot];
      if (f === 'y') for (let y = sy + 5; y < sy + 7; y++) tile(sx + 2, y, '#cdbfa8');
      else for (let x = sx + 5; x < sx + 7; x++) tile(x, sy + 2, '#cdbfa8');
    }
    // vägmarkeringar
    c.strokeStyle = '#f4f1ea'; c.lineWidth = 2; c.setLineDash([10, 12]);
    c.beginPath(); let a = iso(-ex, -2), b = iso(W + ex, -2); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
    for (const x of [-2, W + 2]) { a = iso(x, -ex); b = iso(x, 13); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
    c.stroke(); c.setLineDash([]);
  };
}

// ---- ritning: byggnader ----------------------------------------------------------------------------
const glow = () => darkness() > .25;
function sign(c, x, y, z, txt, col = '#fff', bg = OUT, size = 10) {
  const [sx, sy] = iso(x, y, z); c.font = `800 ${size}px Nunito, sans-serif`; const w = c.measureText(txt).width + 10;
  c.fillStyle = bg; c.beginPath(); c.roundRect(sx - w / 2, sy - size - 2, w, size + 7, 5); c.fill();
  c.fillStyle = col; c.textAlign = 'center'; c.fillText(txt, sx, sy + 1);
}
function winY(c, x0, x1, y, z0, z1, col) { poly(c, [iso(x0, y, z0), iso(x1, y, z0), iso(x1, y, z1), iso(x0, y, z1)], col); }
function winX(c, x, y0, y1, z0, z1, col) { poly(c, [iso(x, y0, z0), iso(x, y1, z0), iso(x, y1, z1), iso(x, y0, z1)], col); }
function roof(c, x, y, w, d, z, type, col) {
  if (type === 'flat') { drawBox(c, x - .1, y - .1, z, x + w + .1, y + d + .1, z + 5, shade(col, -.1)); return; }
  const rise = type === 'steep' ? 52 : 36, mid = y + d / 2;
  if (type === 'hip') {
    const top = [iso(x + .8, mid, z + rise), iso(x + w - .8, mid, z + rise)];
    poly(c, [iso(x, y + d, z), iso(x + w, y + d, z), top[1], top[0]], shade(col, -.02));
    poly(c, [iso(x + w, y, z), iso(x + w, y + d, z), top[1]], shade(col, -.25));
    return;
  }
  poly(c, [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, mid, z + rise), iso(x, mid, z + rise)], shade(col, -.02));
  poly(c, [iso(x + w, y, z), iso(x + w, y + d, z), iso(x + w, mid, z + rise)], shade(col, -.25));
}
function tree(c, x, y, s = 1, col = '#5fbf6f') {
  drawBox(c, x - .08, y - .08, 0, x + .08, y + .08, 18 * s, '#8a5a3b');
  const [sx, sy] = iso(x, y, 34 * s); c.beginPath(); c.arc(sx, sy, 15 * s, 0, 7); c.fillStyle = seasonOf()[0] === 'host' ? '#d98b3a' : seasonOf()[0] === 'vinter' ? '#e9f1f4' : col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
  c.beginPath(); c.arc(sx - 4 * s, sy - 4 * s, 6 * s, 0, 7); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill();
}
function drawHome(c, h) {
  const [sx, sy, face] = HOME_SLOTS[h.slot], S = homeStyle(h);
  const w = S.big ? 5 : 4, d = 4, x = sx + (S.big ? .5 : 1), y = sy + .8, H1 = S.big || S.tower ? 76 : 54;
  const lit = glow() ? '#ffd98a' : '#bfe0ff';
  // trädgård
  if (S.hedge) { drawBox(c, sx, sy, 0, sx + 6, sy + .35, 26, '#3f7a4a'); drawBox(c, sx, sy, 0, sx + .35, sy + 6, 26, '#3f7a4a'); }
  if (S.pool) { poly(c, [iso(sx + .3, sy + 5.1), iso(sx + 2.3, sy + 5.1), iso(sx + 2.3, sy + 5.9), iso(sx + .3, sy + 5.9)], '#5ec8f0', '#2e7fb0'); }
  // huset
  drawBox(c, x, y, 0, x + w, y + d, H1, S.wall);
  if (S.art) { c.save(); for (let i = 0; i < 3; i++) winY(c, x + .3 + i * 1.2, x + .9 + i * 1.2, y + d, 4, 14, ['#ff7eb6', '#f6d04d', '#5b6cff'][i]); c.restore(); }
  // fönster och dörr på framsidan
  if (face === 'y' || face === 'x') {
    for (const a of [.5, w - 1.2]) { winY(c, x + a, x + a + .65, y + d, 24, 44, lit); if (H1 > 60) winY(c, x + a, x + a + .65, y + d, 54, 70, lit); }
    winY(c, x + w / 2 - .32, x + w / 2 + .32, y + d, 0, 38, shade(S.roof, -.1));
    winX(c, x + w, y + 1, y + 1.7, 24, 44, lit); winX(c, x + w, y + d - 1.7, y + d - 1, 24, 44, lit);
  }
  roof(c, x, y, w, d, H1, S.roofType, S.roof);
  if (S.tower) { drawBox(c, x + w - 1.3, y + .3, H1, x + w - .3, y + 1.3, H1 + 34, shade(S.wall, -.05)); winY(c, x + w - 1.05, x + w - .55, y + 1.3, H1 + 12, H1 + 26, lit); const [tx, ty] = iso(x + w - .8, y + .8, H1 + 34); c.beginPath(); c.moveTo(tx - 18, ty + 6); c.lineTo(tx, ty - 16); c.lineTo(tx + 18, ty + 6); c.closePath(); c.fillStyle = shade(S.roof, -.1); c.fill(); c.stroke(); }
  if (S.dish) { const [dx, dy] = iso(x + .7, y + 1, H1 + 12); c.beginPath(); c.ellipse(dx, dy, 8, 5, -.5, 0, 7); c.fillStyle = '#e8e8ee'; c.fill(); c.stroke(); }
  if (S.lights) { const [a0] = [iso(x, y + d, H1)], a1 = iso(x + w, y + d, H1); for (let i = 0; i <= 8; i++) { const t = i / 8, px = a0[0] + (a1[0] - a0[0]) * t, py = a0[1] + (a1[1] - a0[1]) * t + Math.sin(t * Math.PI) * 6; c.beginPath(); c.arc(px, py, 2.3, 0, 7); c.fillStyle = ['#ff7eb6', '#f6d04d', '#5fbf6f', '#3fa7d6'][i % 4]; c.globalAlpha = glow() ? 1 : .8; c.fill(); c.globalAlpha = 1; } }
  if (S.notes) { const [nx, ny] = iso(x + w / 2, y + d, H1 + 18 + Math.sin(R.time * 2) * 3); c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillText('🎵', nx, ny); }
  // tillbehör framför
  const fx = sx, fy = sy + 5.2;
  if (S.fence) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; for (let i = 0; i <= 12; i++) { const [px, py] = iso(fx + i * .5, fy + .6); c.beginPath(); c.moveTo(px, py); c.lineTo(px, py - 12); c.stroke(); } const a = iso(fx, fy + .6, 8), b = iso(fx + 6, fy + .6, 8); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  if (S.roses || S.flowers) for (let i = 0; i < 6; i++) { const [px, py] = iso(x + .3 + i * (w - .6) / 5, y + d + .25, 4); c.beginPath(); c.arc(px, py, 3.4, 0, 7); c.fillStyle = S.roses ? '#e2553f' : ['#f6d04d', '#ff7eb6', '#fff'][i % 3]; c.fill(); }
  if (S.veg) for (let i = 0; i < 2; i++) { drawBox(c, sx + 3.4 + i * 1.2, fy - .1, 0, sx + 4.3 + i * 1.2, fy + .5, 6, '#8a5a3b', { top: '#5fbf6f' }); }
  if (S.hoop) { drawBox(c, sx + 5.5, sy + 3, 0, sx + 5.6, sy + 3.1, 52, '#9a9aa6'); drawBox(c, sx + 5.3, sy + 2.7, 48, sx + 5.7, sy + 3.5, 62, '#fff'); const [rx, ry] = iso(sx + 5.4, sy + 3.1, 48); c.beginPath(); c.ellipse(rx, ry, 6, 3, 0, 0, 7); c.strokeStyle = '#e2553f'; c.lineWidth = 2; c.stroke(); }
  if (S.swing) { drawBox(c, sx + .4, sy + 4.4, 0, sx + .5, sy + 4.5, 34, '#e2553f'); drawBox(c, sx + 1.6, sy + 4.4, 0, sx + 1.7, sy + 4.5, 34, '#e2553f'); drawBox(c, sx + .4, sy + 4.4, 34, sx + 1.7, sy + 4.5, 37, '#e2553f'); }
  if (S.gnome) { const [gx, gy] = iso(sx + 4.6, fy + .2, 0); c.beginPath(); c.moveTo(gx - 4, gy); c.lineTo(gx, gy - 16); c.lineTo(gx + 4, gy); c.closePath(); c.fillStyle = '#e2553f'; c.fill(); c.stroke(); }
  if (S.messy) { drawBox(c, sx + 5, fy, 0, sx + 5.5, fy + .5, 14, '#5d7a5a'); const [mx, my] = iso(sx + 4.4, fy + .4, 0); c.fillStyle = '#c9c9c9'; c.beginPath(); c.ellipse(mx, my, 6, 3, .3, 0, 7); c.fill(); }
  if (S.hammock) { const a = iso(sx + .4, sy + 1, 18), b = iso(sx + .4, sy + 3.5, 18); c.strokeStyle = '#f2a541'; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 14, b[0], b[1]); c.stroke(); }
  // brevlåda med efternamn
  sign(c, x + w / 2, y + d + 1.3, 18, h.sur, OUT, '#fff', 9);
  // någon av familjen ute? visa att någon från hemmet är på besök
  if (hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.sur === h.sur)) { const [bx, by] = iso(x + w / 2, y + d / 2, H1 + 50 + Math.sin(R.time * 3) * 3); c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText('📍', bx, by); }
}
function drawPlace(c, k) {
  const P = PLACES[k], { x, y, w, d } = P, open = isOpen(P), t = R.time, night = glow();
  if (k === 'klubb') {
    drawBox(c, x, y, 0, x + w, y + d, 50, '#3a2a5e', { top: '#2a1e44' });
    // neonskylt och ljusrör
    const neon = open ? `hsl(${(t * 60) % 360},90%,65%)` : '#6b6080';
    winY(c, x + .3, x + w - .3, y + d, 40, 44, neon); winY(c, x + .3, x + w - .3, y + d, 6, 9, open ? `hsl(${(t * 60 + 180) % 360},90%,60%)` : '#6b6080');
    winY(c, x + w / 2 - .5, x + w / 2 + .5, y + d, 0, 34, '#1d1530');
    for (const a of [.8, 2, w - 2.6, w - 1.4]) winY(c, a + x, a + x + .7, y + d, 14, 30, open && Math.sin(t * 6 + a) > 0 ? `hsl(${(t * 90 + a * 50) % 360},80%,60%)` : '#4a3a70');
    sign(c, x + w / 2, y + d, 64, 'KLUBBEN NOVA', open ? neon : '#cfc6e6', '#1d1530', 12);
    if (open && night) { c.save(); c.globalAlpha = .18; for (let i = 0; i < 3; i++) { const [bx, by] = iso(x + 1.5 + i * 2.5, y + d / 2, 50); const a = Math.sin(t * .8 + i) * .5; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.sin(a) * 200 - 30, by - 420); c.lineTo(bx + Math.sin(a) * 200 + 30, by - 420); c.closePath(); c.fillStyle = ['#ff7eb6', '#5b6cff', '#f6d04d'][i]; c.fill(); } c.restore(); }
    // kö vid dörren på kvällen
    if (open && hourOf() >= 21 || hourOf() < 2 && open) for (let i = 0; i < 3; i++) { const [qx, qy] = iso(x + w / 2 + 1 + i * .5, y + d + .6, 0); c.fillStyle = ['#e2553f', '#5fbf6f', '#f6d04d'][i]; c.beginPath(); c.roundRect(qx - 4, qy - 22, 8, 22, 4); c.fill(); c.strokeStyle = OUT; c.stroke(); c.beginPath(); c.arc(qx, qy - 26, 4.5, 0, 7); c.fillStyle = '#f6cfa9'; c.fill(); c.stroke(); }
  } else if (k === 'kafe') {
    drawBox(c, x, y, 0, x + w, y + d, 46, '#f4e1c1');
    winY(c, x + .4, x + w - .4, y + d, 10, 32, night && open ? '#ffd98a' : '#bfe0ff');
    // randig markis
    for (let i = 0; i < 8; i++) poly(c, [iso(x + i * w / 8, y + d, 38), iso(x + (i + 1) * w / 8, y + d, 38), iso(x + (i + 1) * w / 8, y + d + .7, 30), iso(x + i * w / 8, y + d + .7, 30)], i % 2 ? '#fff' : '#e2553f');
    roof(c, x, y, w, d, 46, 'gable', '#8a4a3b');
    for (const tx of [x + .6, x + 2.6]) { drawBox(c, tx, y + d + 1, 10, tx + .7, y + d + 1.7, 12, '#fff'); drawBox(c, tx + .3, y + d + 1.3, 0, tx + .4, y + d + 1.4, 10, '#9a9aa6'); }
    sign(c, x + w / 2, y + d, 58, '☕ KAFÉ KANEL', '#fff', '#8a4a3b');
  } else if (k === 'park') {
    // fontän i mitten, bänkar och träd
    const [fx, fy] = [x + 3.5, y + 3.5]; drawBox(c, fx - .9, fy - .9, 0, fx + .9, fy + .9, 8, '#cfc6d8', { top: '#7cc7ef' });
    drawBox(c, fx - .12, fy - .12, 8, fx + .12, fy + .12, 22, '#cfc6d8'); const [jx, jy] = iso(fx, fy, 26 + Math.sin(t * 5) * 2); c.beginPath(); c.arc(jx, jy, 4, 0, 7); c.fillStyle = '#bfe8f7'; c.fill();
    for (const [bx, by] of [[x + 1, y + 1.5], [x + 5.5, y + 1.5], [x + 1, y + 5.2]]) { drawBox(c, bx, by, 6, bx + 1.4, by + .4, 9, '#b5734a'); drawBox(c, bx, by, 9, bx + 1.4, by + .1, 16, '#b5734a'); }
    for (const [tx, ty, s] of [[x + .5, y + .5, 1.1], [x + 7, y + .6, 1.2], [x + 7.2, y + 5, 1], [x + 1.8, y + 3.2, .8], [x + 6, y + 3.8, .9]]) tree(c, tx, ty, s);
    // lekplats
    drawBox(c, x + 5, y + 4.6, 0, x + 6.4, y + 5.6, 4, '#f2d78a'); drawBox(c, x + 5.2, y + 4.8, 0, x + 5.3, y + 4.9, 26, '#3fa7d6'); drawBox(c, x + 6.1, y + 4.8, 0, x + 6.2, y + 4.9, 26, '#3fa7d6'); drawBox(c, x + 5.2, y + 4.8, 26, x + 6.2, y + 4.9, 29, '#3fa7d6');
    sign(c, x + 3.5, y + d, 14, '🌳 STADSPARKEN', '#fff', '#3f7a4a');
  } else if (k === 'gym') {
    drawBox(c, x, y, 0, x + w, y + d, 52, '#c9ced8');
    winY(c, x + .4, x + w - .4, y + d, 12, 40, night && open ? '#ffe9a8' : '#a9d6f5');
    drawBox(c, x - .1, y - .1, 52, x + w + .1, y + d + .1, 56, '#e2553f');
    sign(c, x + w / 2, y + d, 70, '🏋️ GYMMET PULS', '#fff', '#e2553f');
  } else if (k === 'bibliotek') {
    drawBox(c, x, y, 0, x + w, y + d, 50, '#efe6d6');
    for (let i = 0; i < 5; i++) drawBox(c, x + .5 + i * 1.2, y + d + .2, 0, x + .8 + i * 1.2, y + d + .5, 44, '#fff');
    drawBox(c, x - .1, y - .1, 44, x + w + .1, y + d + .6, 52, '#e8dcc4');
    const [tx, ty] = iso(x + w / 2, y + d + .6, 52); c.beginPath(); c.moveTo(tx - 70, ty + 34); c.lineTo(tx, ty - 6); c.lineTo(tx + 58, ty - 34); c.closePath(); c.fillStyle = '#d9c9a8'; c.fill(); c.stroke();
    winY(c, x + w / 2 - .4, x + w / 2 + .4, y + d, 0, 30, '#6b3f26');
    sign(c, x + w / 2, y + d + .6, 70, '📚 BIBLIOTEKET', OUT, '#fff');
  } else if (k === 'torg') {
    const cols = ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541'];
    for (let i = 0; i < 4; i++) {
      const sx = x + .3 + i * 1.7, sy = y + 1;
      drawBox(c, sx, sy, 0, sx + 1.3, sy + .9, 16, '#b5734a', { top: ['#e2553f', '#f6d04d', '#5fbf6f', '#ff7eb6'][i] });
      for (let j = 0; j < 4; j++) poly(c, [iso(sx + j * .325, sy - .1, 34), iso(sx + (j + 1) * .325, sy - .1, 34), iso(sx + (j + 1) * .325, sy + 1.1, 28), iso(sx + j * .325, sy + 1.1, 28)], j % 2 ? '#fff' : cols[i]);
      drawBox(c, sx, sy + .9, 0, sx + .08, sy + .98, 30, '#8a5a3b'); drawBox(c, sx + 1.22, sy + .9, 0, sx + 1.3, sy + .98, 30, '#8a5a3b');
    }
    sign(c, x + w / 2, y + d, 40, '🧺 TORGET', '#fff', '#b5734a');
  }
  if (!open) sign(c, x + w / 2, y + d, k === 'park' ? 30 : 22, 'Stängt', '#fff', '#8d8d99', 9);
  // en från familjen är här
  if (hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.p === k)) { const [bx, by] = iso(x + w / 2, y + d / 2, 90 + Math.sin(t * 3) * 3); c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('📍', bx, by); }
}
// staden ersätter de gamla dekorhusen
neighborPrims = function (list) {
  for (const h of households()) {
    const [sx, sy] = HOME_SLOTS[h.slot];
    list.push({ x0: sx, x1: sx + 6, y0: sy, y1: sy + 6.6, z0: 0, z1: 130, ref: { k: 'place', id: 'hus:' + h.sur }, draw: c => drawHome(c, h) });
  }
  for (const k in PLACES) { const P = PLACES[k]; list.push({ x0: P.x, x1: P.x + P.w, y0: P.y, y1: P.y + P.d + .8, z0: 0, z1: k === 'park' ? 40 : 70, ref: { k: 'place', id: k }, draw: c => drawPlace(c, k) }); }
  // gatuträd och lyktstolpar
  const deco = [[-4.6, 3, 't'], [-4.6, 9, 't'], [W + 3.6, 3, 't'], [W + 3.6, 10, 't'], [-12, 15.5, 'l'], [-4, 15.5, 'l'], [4, 15.5, 'l'], [13, 15.5, 'l'], [22, 15.5, 'l'], [3, -4.5, 't'], [10, -4.5, 't'], [-6, -4.5, 't'], [17, -4.5, 't']];
  for (const [x, y, kd] of deco) list.push({ x0: x - .2, x1: x + .2, y0: y - .2, y1: y + .2, z0: 0, z1: 60, ref: { k: 'deco' }, draw: c => {
    if (kd === 't') tree(c, x, y, 1); else { drawBox(c, x - .05, y - .05, 0, x + .05, y + .05, 52, '#3b3b48'); const [lx, ly] = iso(x, y, 54); c.beginPath(); c.arc(lx, ly, 5, 0, 7); c.fillStyle = glow() ? '#ffe9a8' : '#f4f1ea'; c.fill(); c.stroke(); if (glow()) { c.save(); c.globalAlpha = .18; c.beginPath(); c.arc(lx, ly + 30, 30, 0, 7); c.fillStyle = '#ffe9a8'; c.fill(); c.restore(); } }
  } });
};
// kameran får röra sig över hela staden
clampCam = function () { const c = R.cam; c.z = clamp(c.z, .4, 2.6); c.x = clamp(c.x, -1250, 1050); c.y = clamp(c.y, -330, 820); };

// ---- aktiviteter ---------------------------------------------------------------------------------------
// eff: per minut. who: 'one' = med en vald person. spot: var figuren står i scenen.
const CACTS = {
  dansa: { n: 'Dansa', e: '💃', dur: 45, at: ['klubb'], eff: { noje: .9, socialt: .25, energi: -.12, hygien: -.04 }, anim: 'dance', skill: ['fitness', .5], meet: .25 },
  bar: { n: 'Ta en drink', e: '🍹', dur: 25, cost: 60, at: ['klubb'], eff: { noje: .6, socialt: .5 }, anim: 'eat', meet: .3, adult: 1 },
  snacks: { n: 'Barmat', e: '🍟', dur: 20, cost: 80, at: ['klubb'], eff: { hunger: 2.2, noje: .2 }, anim: 'eat' },
  fika: { n: 'Fika', e: '🥐', dur: 30, cost: 45, at: ['kafe'], eff: { hunger: 1.6, noje: .4, komfort: .6 }, anim: 'eat', sit: 1 },
  lunch: { n: 'Äta lunch', e: '🥗', dur: 35, cost: 95, at: ['kafe', 'torg'], eff: { hunger: 2.4, noje: .2 }, anim: 'eat', sit: 1 },
  tidning: { n: 'Läsa tidningen', e: '📰', dur: 30, at: ['kafe', 'bibliotek'], eff: { noje: .35, komfort: .5 }, anim: 'read', skill: ['logik', .4], sit: 1 },
  promenad: { n: 'Promenera', e: '🚶', dur: 40, at: ['park'], eff: { noje: .5, komfort: -.05, energi: -.05 }, anim: 'walk', skill: ['fitness', .3] },
  leka: { n: 'Leka på lekplatsen', e: '🛝', dur: 40, at: ['park'], eff: { noje: 1.1, energi: -.1, hygien: -.05 }, anim: 'dance', kidsOnly: 1, meet: .2 },
  faglar: { n: 'Mata fåglarna', e: '🐦', dur: 25, at: ['park'], eff: { noje: .5, komfort: .5 }, anim: 'use', sit: 1 },
  glass: { n: 'Köpa glass', e: '🍦', dur: 15, cost: 25, at: ['park', 'torg'], eff: { hunger: .8, noje: 1.2 }, anim: 'eat' },
  trana: { n: 'Träna', e: '🏋️', dur: 50, at: ['gym'], eff: { energi: -.18, hygien: -.12, noje: .25 }, anim: 'dance', skill: ['fitness', 1.4], meet: .15 },
  dusch_gym: { n: 'Duscha', e: '🚿', dur: 15, at: ['gym'], eff: { hygien: 5 }, anim: 'use' },
  lasa: { n: 'Läsa en bok', e: '📖', dur: 50, at: ['bibliotek'], eff: { noje: .45, komfort: .5 }, anim: 'read', skill: ['logik', .9], sit: 1 },
  skriva: { n: 'Skriva och skapa', e: '✍️', dur: 50, at: ['bibliotek'], eff: { noje: .35 }, anim: 'type', skill: ['kreativitet', 1], sit: 1 },
  laxor_bib: { n: 'Plugga', e: '📝', dur: 45, at: ['bibliotek'], eff: { noje: -.05 }, anim: 'read', skill: ['logik', 1.1], kidsOnly: 1, hw: 1, sit: 1 },
  shoppa: { n: 'Gå runt på marknaden', e: '🛍️', dur: 35, at: ['torg'], eff: { noje: .55, socialt: .2 }, anim: 'walk', meet: .25 },
  blommor: { n: 'Köpa blommor', e: '💐', dur: 10, cost: 70, at: ['torg'], eff: { noje: .4 }, anim: 'use', mood: 'blommor_stad' },
  fika_hos: { n: 'Fika tillsammans', e: '☕', dur: 30, at: ['hus'], eff: { hunger: 1.3, socialt: .9, noje: .3, komfort: .4 }, anim: 'eat', sit: 1, all: 1 },
  middag_hos: { n: 'Äta middag', e: '🍲', dur: 45, at: ['hus'], eff: { hunger: 2, socialt: .8, noje: .3 }, anim: 'eat', sit: 1, all: 1, hours: [16, 21] },
  spel_hos: { n: 'Spela sällskapsspel', e: '🎲', dur: 45, at: ['hus'], eff: { noje: .9, socialt: .7 }, anim: 'use', sit: 1, all: 1, skill: ['logik', .4] },
  toa: { n: 'Gå på toa', e: '🚽', dur: 6, at: ['klubb', 'kafe', 'gym', 'bibliotek', 'hus', 'torg', 'park'], eff: { blasa: 14 }, anim: 'use' },
  vila: { n: 'Sitta och vila', e: '🪑', dur: 25, at: ['klubb', 'kafe', 'park', 'bibliotek', 'hus', 'torg', 'gym'], eff: { komfort: 1.2, energi: .08 }, anim: 'use', sit: 1 }
};
// sociala handlingar med en person på platsen
const CSOC = {
  prata: { n: 'Prata', e: '💬', dur: 15, f: [4, 8], soc: 18 },
  skamta: { n: 'Skämta', e: '😂', dur: 12, f: [3, 9], soc: 14, fun: 10, fail: n => hasTrait(n, 'enstoring') ? .35 : .12 },
  krama: { n: 'Krama', e: '🤗', dur: 5, f: [5, 7], soc: 12, req: (r) => r.f >= 35 },
  dansa_med: { n: 'Dansa med', e: '🕺', dur: 25, f: [5, 8], rom: 4, soc: 16, fun: 22, at: ['klubb'] },
  bjuda: { n: 'Bjuda på en drink', e: '🍸', dur: 15, cost: 60, f: [7, 10], rom: 2, soc: 16, at: ['klubb'], adult: 1 },
  flirta: { n: 'Flirta', e: '😘', dur: 12, f: [1, 3], rom: 8, soc: 12, adult: 1, fail: (n, s, r) => r.f < 15 ? .6 : hasTrait(n, 'romantisk') ? .1 : .25 },
  numret: { n: 'Be om numret', e: '📱', dur: 5, f: [3, 3], soc: 6, req: (r) => r.f >= 20 && !r.num }
};
Object.assign(MOODLETS, {
  klubbkvall: { n: 'En härlig kväll på klubben', v: 16, emo: 'strålande', dur: 600 },
  stadsfika: { n: 'Mysig fika på stan', v: 8, emo: 'glad', dur: 300 },
  parkdag: { n: 'Frisk luft i parken', v: 8, emo: 'glad', dur: 300 },
  gymkick: { n: 'Träningskick', v: 10, emo: 'energisk', dur: 300 },
  blommor_stad: { n: 'Köpte fina blommor', v: 6, emo: 'glad', dur: 360 },
  gnistor: { n: 'Det slog gnistor!', v: 14, emo: 'flortig', dur: 600 },
  nobben: { n: 'Fick nobben', v: -10, emo: 'generad', dur: 360 },
  stangt: { n: 'Kom till en stängd dörr', v: -4, emo: 'arg', dur: 120 }
});

const placeKey = p => (p && p.startsWith('hus:') ? 'hus' : p);
const placeName = (p) => p && p.startsWith('hus:') ? `familjen ${p.slice(4)}` : PLACES[p] ? PLACES[p].n : 'stan';
const placeIcon = p => p && p.startsWith('hus:') ? '🏡' : PLACES[p] ? PLACES[p].e : '🏙️';
function canGo(s, p) {
  if (!s || s.role !== 'hh' || s.stage === 'bebis') return 'Bebisar kan inte gå ut själva.';
  if (s.state === 'away') return `${s.name} är inte hemma just nu.`;
  const h = hourOf();
  if (p.startsWith('hus:')) { if (!famOf(p.slice(4))) return 'Familjen bor inte kvar.'; if (h < 9 || h >= 22) return 'Det är för sent eller för tidigt att knacka på hos grannar.'; return null; }
  const P = PLACES[p]; if (!P) return 'Okänd plats.';
  if (P.kids === false && !isAdult(s)) return `${P.n} är bara för vuxna.`;
  if (['barn'].includes(s.stage) && (h >= 20 || h < 7)) return `Det är för sent för ${s.name} att gå ut ensam.`;
  if (!isOpen(P)) return `${P.n} har stängt. Öppet ${P.open[0]}–${String(P.open[1]).padStart(2, '0')}.`;
  return null;
}
A.city = (p) => ({ k: 'trip', kind: 'stad', n: (p.startsWith('hus:') ? 'Hälsa på ' : 'Gå till ') + placeName(p), e: placeIcon(p), data: { p, sur: p.startsWith('hus:') ? p.slice(4) : null, open: 1 } });
TRIPS.stad = {
  n: 'Gå ut i stan', e: '🏙️', mins: 24 * 60,
  where: s => (s.trip && s.trip.sur ? 'hos ' : 'på ') + placeName(s.trip && s.trip.p),
  ok: s => !canGo(s, (s.cur && s.cur.data && s.cur.data.p) || 'park'),
  cost: (s, d) => { const P = d && PLACES[d.p]; return P && P.fee && isAdult(s) ? P.fee : 0; },
  leave: s => cityArrive(s),
  home: s => cityHome(s)
};

// ---- vistelsen -------------------------------------------------------------------------------------------
function cityArrive(s) {
  const V = s.trip; if (!V) return;
  Object.assign(V, { act: null, actEnd: 0, target: null, since: G.t, idle: 0, met: [], log: [], ppl: [] });
  refreshPeople(s, true);
  const C = city(), k = V.p; C.visits[k] = (C.visits[k] || 0) + 1;
  const first = C.visits[k] === 1;
  logEv(`${s.name} gick till ${placeName(k)}.`);
  toast(`${s.name} är framme ${V.sur ? 'hos' : 'på'} ${placeName(k)}. Tryck här för att se.`, placeIcon(k), s);
  if (first && typeof memory === 'function') memory([s], placeIcon(k), `{n} besökte ${placeName(k)} för första gången.`, { k: 'ovrigt', snap: false, quiet: true });
  if (V.open && G.sel === s.id && $('#modal').hidden) setTimeout(() => venueOpen(s.id), 200);
}
function cityHome(s) {
  const V = s.trip || {}, met = (V.met || []).map(npcById).filter(Boolean).map(n => n.name);
  toast(`${s.name} är hemma igen från ${placeName(V.p)}.${met.length ? ' Träffade ' + met.slice(0, 3).join(', ') + (met.length > 3 ? ' m.fl.' : '') + '.' : ''}`, '🏠', s);
  if (venueSim === s.id) venueClose();
}
function cityLeave(s, why) {
  if (s.awayKind !== 'stad') return;
  const V = s.trip; if (V) { V.act = null; V.leaving = 1; }
  s.awayStart = G.t; s.awayUntil = G.t + 8; // promenaden hem
  if (why) toast(why, '🚶', s);
}
// vilka är på platsen just nu?
function peopleFor(p, s) {
  const C = city(), taken = new Set(Object.entries(C.where).filter(([id, w]) => w !== p).map(([id]) => +id));
  if (p.startsWith('hus:')) { const f = famOf(p.slice(4)); return f ? f.members.filter(n => n.stage !== 'bebis' && !atHouse(n)) : []; }
  const pref = { klubb: n => isAdult(n) && n.stage !== 'aldre' ? 1 + (hasTrait(n, 'social') + hasTrait(n, 'skamtare') + hasTrait(n, 'romantisk') + hasTrait(n, 'musikalisk')) * 1.5 - hasTrait(n, 'enstoring') * .8 : 0,
    kafe: n => n.stage === 'barn' ? .2 : 1 + hasTrait(n, 'matalskare') + hasTrait(n, 'bokmal') * .5 + (n.stage === 'aldre') * .8,
    park: n => 1 + (['barn', 'tonaring', 'aldre'].includes(n.stage)) * 1.2 + hasTrait(n, 'aktiv') + hasTrait(n, 'lat') * .5,
    gym: n => n.stage === 'barn' ? 0 : .3 + hasTrait(n, 'aktiv') * 2.5 + hasTrait(n, 'ambitios'),
    bibliotek: n => .4 + hasTrait(n, 'bokmal') * 2.5 + hasTrait(n, 'genialisk') * 2 + hasTrait(n, 'enstoring'),
    torg: n => 1 + hasTrait(n, 'matalskare') + hasTrait(n, 'social') * .5 }[p] || (() => 1);
  const h = hourOf(), busy = p === 'klubb' ? (h >= 21 || h < 2 ? 7 : 4) : p === 'park' ? 5 : 4;
  const pool = G.npcs.filter(n => n.stage !== 'bebis' && !atHouse(n) && !taken.has(n.id)).map(n => [n, pref(n) * (.6 + Math.random())]).filter(([, w]) => w > .3).sort((a, b) => b[1] - a[1]);
  return pool.slice(0, Math.min(busy, 2 + rnd(busy - 1))).map(([n]) => n);
}
function refreshPeople(s, full) {
  const V = s.trip, C = city();
  const keep = full ? [] : V.ppl.filter(id => id === V.target || chance(.7));
  for (const [id, w] of Object.entries(C.where)) if (w === V.p && !keep.includes(+id) && !hh().some(o => o !== s && o.trip && o.trip.p === V.p)) delete C.where[id];
  const add = peopleFor(V.p, s).filter(n => !keep.includes(n.id));
  V.ppl = [...keep, ...add.slice(0, Math.max(0, (V.p.startsWith('hus:') ? 9 : 6) - keep.length)).map(n => n.id)];
  for (const id of V.ppl) C.where[id] = V.p;
}
function actOK(s, id, V) {
  const A0 = CACTS[id], pk = placeKey(V.p); if (!A0.at.includes(pk)) return false;
  if (A0.kidsOnly && isAdult(s)) return false;
  if (A0.adult && !isAdult(s)) return false;
  if (A0.hours && (hourOf() < A0.hours[0] || hourOf() >= A0.hours[1])) return false;
  if (A0.hw && s.hw === dayOf()) return false;
  return true;
}
function startAct(s, id, target) {
  const V = s.trip; if (!V || V.leaving) return;
  const D = id.startsWith('soc:') ? CSOC[id.slice(4)] : CACTS[id]; if (!D) return;
  const cost = D.cost || 0; if (cost && !spend(cost)) return;
  V.act = id; V.actEnd = G.t + D.dur; V.target = target || null; V.idle = 0;
  if (id === 'laxor_bib') { s.hw = dayOf(); }
  sfx('click'); venueDirty = true;
}
function finishAct(s) {
  const V = s.trip, id = V.act; V.act = null; venueDirty = true;
  if (id.startsWith('soc:')) return socialDone(s, id.slice(4), npcById(V.target));
  const D = CACTS[id];
  if (D.mood) addMood(s, D.mood);
  if (id === 'dansa') { emit(s, 'it', { id: 'dansa' }); if (!s._klubb || s._klubb < G.t - 600) { s._klubb = G.t; addMood(s, 'klubbkvall'); } }
  if (id === 'fika' || id === 'fika_hos') addMood(s, 'stadsfika');
  if (id === 'promenad' || id === 'faglar' || id === 'leka') addMood(s, 'parkdag');
  if (id === 'trana') { addMood(s, 'gymkick'); emit(s, 'it', { id: 'trana' }); }
  if (id === 'lasa') emit(s, 'it', { id: 'las' });
  if (D.all) for (const nid of V.ppl) { const n = npcById(nid); if (!n) continue; const r = rel(s, n); r.met = 1; r.f = Math.min(100, r.f + 4); metNpc(s, n); }
  // träffa någon ny när man dansar, tränar eller minglar
  if (D.meet && chance(D.meet)) {
    const strangers = V.ppl.map(npcById).filter(n => n && !(G.rels[relKey(s.id, n.id)] || {}).met);
    const n = pick(strangers); if (n) { const r = rel(s, n); r.met = 1; r.f += 6 + rnd(5); metNpc(s, n); vlog(s, `${n.name} kom fram och hälsade!`); emit(s, 'social', { id: 'prata', t: n.id }); }
  }
}
function metNpc(s, n) { const V = s.trip; if (V && !V.met.includes(n.id)) V.met.push(n.id); }
function vlog(s, t) { const V = s.trip; if (!V) return; V.log.unshift(clockStr() + ' ' + t); if (V.log.length > 6) V.log.length = 6; venueDirty = true; }
function socialDone(s, id, n) {
  if (!n) return; const D = CSOC[id], r = rel(s, n); r.met = 1; metNpc(s, n);
  const fail = D.fail ? D.fail(n, s, r) : 0;
  if (Math.random() < fail) {
    r.f -= 3 + rnd(3);
    if (id === 'flirta') { addMood(s, 'nobben'); vlog(s, `${n.name} log stelt och vände sig bort. Aj.`); } else vlog(s, `${n.name} skrattade inte riktigt…`);
    return;
  }
  const g = D.f[0] + rnd(D.f[1] - D.f[0] + 1) + Math.round(s.skills.charm / 3) + (hasTrait(s, 'social') ? 1 : 0);
  r.f = Math.min(100, r.f + g); needAdd(s, 'socialt', D.soc || 0); if (D.fun) needAdd(s, 'noje', D.fun);
  if (D.rom && isAdult(s) && isAdult(n) && !famRel(s, n)) { r.r = Math.min(100, (r.r || 0) + D.rom + (hasTrait(s, 'romantisk') ? 2 : 0)); if (r.r >= 45 && !r.spark) { r.spark = 1; addMood(s, 'gnistor'); toast(`Det slår gnistor mellan ${s.name} och ${n.name}! Bjud hem ${n.name} och se vad som händer.`, '💘', s); if (typeof memory === 'function') memory([s], '💘', `{n} och ${n.name} fattade tycke för varandra på ${placeName(s.trip.p)}.`, { k: 'karlek', snap: false }); } }
  if (id === 'numret') { r.num = 1; vlog(s, `${s.name} fick ${n.name}s nummer! 📱`); }
  else vlog(s, `${s.name} ${{ prata: 'pratade med', skamta: 'skämtade med', krama: 'kramade', dansa_med: 'dansade med', bjuda: 'bjöd på en drink till', flirta: 'flirtade med' }[id] || 'umgicks med'} ${n.name}. ${g >= 9 ? '😄' : '🙂'}`);
  gainSkill(s, 'charm', id === 'skamta' || id === 'flirta' ? 6 : 4);
  emit(s, 'social', { id: id === 'skamta' ? 'skamta' : id === 'flirta' ? 'flort' : id === 'krama' ? 'kram' : 'prata', t: n.id });
}
function famRel(s, n) { const r = G.rels[relKey(s.id, n.id)]; return r && r.st === 'familj'; }
// automatiska val när man inte styr själv
function autoAct(s) {
  const V = s.trip, N = s.needs, opts = [];
  for (const id in CACTS) {
    if (!actOK(s, id, V)) continue; const D = CACTS[id];
    let sc = 0; for (const k in D.eff) if (D.eff[k] > 0) sc += (100 - N[k]) * D.eff[k] * (k === 'blasa' ? .25 : 1);
    if (id === 'toa') sc = N.blasa < 35 ? 200 : 0;
    if (D.cost && G.money < D.cost * 3) sc *= .2;
    if (D.skill) sc += 8;
    opts.push([sc * (.7 + Math.random() * .6), () => startAct(s, id)]);
  }
  const ppl = V.ppl.map(npcById).filter(Boolean);
  if (ppl.length && N.socialt < 85) { const n = pick(ppl), r = rel(s, n); opts.push([(100 - N.socialt) * .9 + (r.f > 30 ? 15 : 0), () => startAct(s, 'soc:' + (placeKey(V.p) === 'klubb' && isAdult(s) && chance(.4) ? 'dansa_med' : chance(.3) ? 'skamta' : 'prata'), n.id)]); }
  opts.sort((a, b) => b[0] - a[0]); if (opts.length) opts[0][1]();
}
function cityMinute(s) {
  const V = s.trip; if (!V || V.leaving) return;
  // grundförbrukning
  for (const [k, v] of Object.entries({ hunger: -.1, energi: -.085, hygien: -.05, blasa: -.17, noje: -.08, socialt: -.03, komfort: -.04 })) needAdd(s, k, v);
  if (V.act) {
    const D = V.act.startsWith('soc:') ? { eff: { socialt: .4 } } : CACTS[V.act];
    for (const k in D.eff) needAdd(s, k, D.eff[k]);
    if (D.skill) gainSkill(s, D.skill[0], D.skill[1]);
    if (G.t >= V.actEnd) finishAct(s);
  } else if (++V.idle >= (venueSim === s.id ? 6 : 2)) autoAct(s);
  // nödlägen och stängning
  if (s.needs.blasa < 6) { needAdd(s, 'blasa', 100); vlog(s, 'Hann precis till toaletten!'); }
  const P = PLACES[V.p];
  if (P && !isOpen(P)) return cityLeave(s, `${P.n} stänger – ${s.name} går hem.`);
  if (V.sur && (hourOf() >= 22 || !famOf(V.sur))) return cityLeave(s, `Det är sent – ${s.name} tackar för sig och går hem.`);
  if (s.needs.energi < 8) return cityLeave(s, `${s.name} är helt slut och går hem.`);
  if (s.needs.hunger < 8 && !['klubb', 'kafe', 'torg', 'hus'].includes(placeKey(V.p))) return cityLeave(s, `${s.name} är vrålhungrig och går hem.`);
  if (G.t - V.since > (venueSim === s.id ? 600 : 300) && !V.act) return cityLeave(s, `${s.name} har varit borta länge och går hem.`);
  if ((G.t - V.since) % 40 < 1) refreshPeople(s);
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); for (const s of hh()) if (s.state === 'away' && s.awayKind === 'stad') cityMinute(s); if (venueSim) venueDirty = true; };
}

// ---- platsfönstret (scenen) -----------------------------------------------------------------------------
let venueSim = null, venueDirty = true, venueRaf = 0;
function venueOpen(id) {
  const s = simById(id); if (!s || s.awayKind !== 'stad' || !s.trip) return;
  venueSim = id; venueDirty = true; hideMenu();
  let el = $('#venue'); if (!el) { el = document.createElement('div'); el.id = 'venue'; document.body.appendChild(el); }
  el.hidden = false; el.innerHTML = `<div class="vbox"><div class="vhead"><b id="v-title"></b><span id="v-clock" class="vclock"></span><span class="vspeed"><button data-sp="0">⏸</button><button data-sp="1">▶</button><button data-sp="3">⏩</button></span><button id="v-x" title="Tillbaka till huset">🏠</button></div>
    <div class="vstage"><canvas id="v-cv"></canvas><div id="v-now" class="vnow"></div></div><div class="vbody" id="v-body"></div></div>`;
  $('#v-x').onclick = venueClose;
  $$('#venue [data-sp]').forEach(b => b.onclick = () => { setSpeed(+b.dataset.sp); venueDirty = true; });
  cancelAnimationFrame(venueRaf); const loop = () => { if (!venueSim) return; venueDraw(); if (venueDirty) venueUI(); venueRaf = requestAnimationFrame(loop); }; loop();
}
function venueClose() { venueSim = null; cancelAnimationFrame(venueRaf); const el = $('#venue'); if (el) el.hidden = true; }
function venueUI() {
  venueDirty = false;
  const s = simById(venueSim); if (!s || s.awayKind !== 'stad' || !s.trip) { venueClose(); return; }
  const V = s.trip, pk = placeKey(V.p), P = PLACES[V.p];
  $('#v-title').textContent = `${placeIcon(V.p)} ${s.name} ${V.sur ? 'hos' : 'på'} ${placeName(V.p)}`;
  $('#v-clock').textContent = clockStr() + (P ? ` · öppet till ${String(P.open[1]).padStart(2, '0')}` : '');
  $$('#venue [data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === G.speed));
  const D = V.act ? (V.act.startsWith('soc:') ? CSOC[V.act.slice(4)] : CACTS[V.act]) : null, tn = V.target && npcById(V.target);
  $('#v-now').innerHTML = V.leaving ? `🚶 ${esc(s.name)} är på väg hem…` : D ? `${D.e} ${esc(s.name)}: ${esc(D.n.toLowerCase())}${tn && V.act.startsWith('soc:') ? ' ' + esc(tn.name) : ''} <small>${Math.max(1, Math.ceil(V.actEnd - G.t))} min</small>` : `💭 ${esc(s.name)} funderar på vad hen ska göra…`;
  const needs = ['hunger', 'energi', 'noje', 'socialt', 'blasa', 'hygien'].map(k => { const N = NEEDS.find(n => n[0] === k), v = Math.round(s.needs[k]); return `<span class="vn" title="${N ? N[1] : k}">${N ? N[2] : ''}<i style="--v:${v}%;--c:${needCol(v)}"></i></span>`; }).join('');
  const acts = Object.keys(CACTS).filter(id => actOK(s, id, V)).map(id => { const A0 = CACTS[id]; return `<button data-act="${id}" class="${V.act === id ? 'on' : ''}" ${V.leaving || (A0.cost && G.money < A0.cost) ? 'disabled' : ''}><span>${A0.e}</span>${A0.n}<small>${A0.dur} min${A0.cost ? ' · ' + A0.cost + ' kr' : ''}</small></button>`; }).join('');
  const ppl = V.ppl.map(npcById).filter(Boolean).map(n => { const r = G.rels[relKey(s.id, n.id)]; return `<button class="vp ${V.target === n.id && V.act ? 'on' : ''}" data-p="${n.id}"><span class="rp" data-pid="${n.id}"></span><b>${esc(n.name)}</b><small>${r && r.met ? relLabel(r) : 'Okänd'}</small></button>`; }).join('');
  $('#v-body').innerHTML = `<div class="vneeds">${needs}</div>
    <h4>Göra</h4><div class="vacts">${acts}</div>
    <h4>Folk här (${V.ppl.length})</h4><div class="vppl">${ppl || '<p class="sub">Det är tomt här just nu.</p>'}</div>
    ${V.log.length ? `<div class="vlog">${V.log.map(l => `<div>${esc(l)}</div>`).join('')}</div>` : ''}
    <div class="row end"><button id="v-home" class="primary" ${V.leaving ? 'disabled' : ''}>🚶 Gå hem</button></div>`;
  $$('#v-body .rp').forEach(el => { const n = npcById(+el.dataset.pid); if (n) el.appendChild(portrait(n, 40)); });
  $$('#v-body [data-act]').forEach(b => b.onclick = () => startAct(s, b.dataset.act));
  $$('#v-body [data-p]').forEach(b => b.onclick = () => personMenu(s, npcById(+b.dataset.p), b));
  $('#v-home').onclick = () => cityLeave(s);
}
function personMenu(s, n, btn) {
  if (!n) return; const V = s.trip, r = rel(s, n), pk = placeKey(V.p), rc = btn.getBoundingClientRect();
  const items = Object.entries(CSOC).filter(([id, D]) => (!D.at || D.at.includes(pk)) && (!D.adult || (isAdult(s) && isAdult(n))) && (!D.req || D.req(r)) && !(id === 'flirta' && (famRel(s, n) || stageIdx(s) < 3 || stageIdx(n) < 3)))
    .map(([id, D]) => ({ n: D.n + (D.cost ? ` (${D.cost} kr)` : ''), e: D.e, dis: V.leaving || (D.cost && G.money < D.cost), fn: () => startAct(s, 'soc:' + id, n.id) }));
  showMenu(rc.left + rc.width / 2, rc.top, `${n.name} ${n.sur} · ${r.met ? relLabel(r) : 'Okänd'}`, items);
}
// ---- scenritning ---------------------------------------------------------------------------------------
const SCENE = {
  klubb: { floor: (x, y, t) => `hsl(${((x * 3 + y * 5) * 40 + t * 120) % 360},70%,${(Math.sin(t * 4 + x + y) > 0 ? 55 : 32)}%)`, wall: '#2a1e44', wall2: '#3a2a5e', dark: .35 },
  kafe: { floor: (x, y) => (x + y) % 2 ? '#e9d3b0' : '#dcc39b', wall: '#f4e1c1', wall2: '#e9cfa6' },
  park: { floor: (x, y) => (x === 2 || y === 2) ? '#e6d3a8' : shade('#8fd26a', (hash(x, y) - .5) * .1), wall: null },
  gym: { floor: () => '#7c8494', wall: '#c9ced8', wall2: '#b7bdc9' },
  bibliotek: { floor: (x, y) => (x + y) % 2 ? '#c99a6b' : '#b98a5b', wall: '#efe6d6', wall2: '#e2d6c0' },
  torg: { floor: (x, y) => (x + y) % 2 ? '#cfc6b8' : '#ddd5c7', wall: null },
  hus: { floor: (x, y) => (x + y) % 2 ? '#d9b48a' : '#cfa77c', wall: '#f4e1c1', wall2: '#e9cfa6' }
};
function venueDraw() {
  const cv = $('#v-cv'); if (!cv) return; const s = simById(venueSim); if (!s || !s.trip) return;
  const dpr = Math.min(2, devicePixelRatio || 1), Wd = cv.clientWidth, Hd = cv.clientHeight; if (!Wd) return;
  if (cv.width !== Math.round(Wd * dpr)) { cv.width = Math.round(Wd * dpr); cv.height = Math.round(Hd * dpr); }
  const c = cv.getContext('2d'), V = s.trip, pk = placeKey(V.p), Sc = SCENE[pk] || SCENE.hus, t = R.time, N = 6;
  const z = Math.min(Wd / (N * 2 * HW * 1.05), Hd / (N * 2 * HHt + 150));
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = Sc.wall ? (pk === 'klubb' ? '#120c22' : '#efe7f7') : skyColor(); c.fillRect(0, 0, Wd, Hd);
  c.setTransform(dpr * z, 0, 0, dpr * z, dpr * Wd / 2, dpr * (Hd / 2 - (N * HHt) * z + 40 * z));
  c.lineJoin = 'round'; c.lineCap = 'round';
  const fam = V.sur && famOf(V.sur), st = fam ? homeStyle(fam) : null;
  // väggar
  if (Sc.wall) {
    const wc = st ? st.wall : Sc.wall;
    poly(c, [iso(0, 0, 0), iso(N, 0, 0), iso(N, 0, 110), iso(0, 0, 110)], shade(wc, -.08));
    poly(c, [iso(0, 0, 0), iso(0, N, 0), iso(0, N, 110), iso(0, 0, 110)], shade(st ? st.wall : Sc.wall2, -.02));
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) poly(c, tilePts(x, y), Sc.floor(x, y, t), 'rgba(0,0,0,.08)', .6);
  // rekvisita
  if (pk === 'klubb') {
    drawBox(c, 0, 1.6, 0, .9, 4.4, 40, '#1d1530'); for (let i = 0; i < 4; i++) { const [lx, ly] = iso(.9, 2 + i * .7, 34); c.beginPath(); c.arc(lx, ly, 3, 0, 7); c.fillStyle = `hsl(${(t * 200 + i * 80) % 360},90%,60%)`; c.fill(); }
    drawBox(c, 3.5, 0, 0, 5.8, .8, 34, '#6b3f26', { top: '#a06a45' }); for (let i = 0; i < 5; i++) { const [bx, by] = iso(3.8 + i * .45, .2, 70); c.fillStyle = ['#e2553f', '#5fbf6f', '#f6d04d', '#3fa7d6', '#ff7eb6'][i]; c.fillRect(bx - 2, by, 4, 12); }
    const [dx, dy] = iso(3, 3, 150); c.beginPath(); c.arc(dx, dy, 13, 0, 7); c.fillStyle = '#d9d9e6'; c.fill(); c.stroke(); for (let i = 0; i < 8; i++) { const a = t * 2 + i; c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(dx + Math.cos(a) * 8 - 1.5, dy + Math.sin(a) * 8 - 1.5, 3, 3); }
    c.save(); c.globalAlpha = .12; for (let i = 0; i < 4; i++) { const a = t + i * 1.6; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + Math.cos(a) * 160 - 20, dy + 200); c.lineTo(dx + Math.cos(a) * 160 + 20, dy + 200); c.closePath(); c.fillStyle = ['#ff7eb6', '#5b6cff', '#f6d04d', '#5fbf6f'][i]; c.fill(); } c.restore();
    sign(c, 0, 3, 60, 'DJ', '#fff', '#5b6cff', 10);
  } else if (pk === 'kafe') {
    drawBox(c, 3.6, 0, 0, 5.9, .8, 30, '#b5734a', { top: '#e9d3b0' }); const [mx, my] = iso(4.6, .4, 38); c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText('🥐☕🍰', mx, my);
    for (const [tx, ty] of [[1.4, 2.2], [1.4, 4.3], [4, 3.6]]) { drawBox(c, tx, ty, 18, tx + .9, ty + .9, 21, '#fff'); drawBox(c, tx + .4, ty + .4, 0, tx + .5, ty + .5, 18, '#9a9aa6'); }
  } else if (pk === 'park') {
    tree(c, .6, .6, 1.3); tree(c, 5.4, .8, 1.1); tree(c, .7, 5.2, 1); drawBox(c, 4.2, 4.6, 0, 5.6, 5.6, 6, '#cfc6d8', { top: '#7cc7ef' }); drawBox(c, 1.4, 1.2, 6, 3, 1.6, 9, '#b5734a'); drawBox(c, 1.4, 1.2, 9, 3, 1.3, 16, '#b5734a');
  } else if (pk === 'gym') {
    for (const [gx, gy] of [[.2, 1.5], [.2, 3.5]]) { drawBox(c, gx, gy, 0, gx + 1.4, gy + .8, 10, '#2e2e36'); drawBox(c, gx + 1.1, gy, 10, gx + 1.3, gy + .8, 40, '#3b3b48'); }
    drawBox(c, 3.5, 0, 0, 5.8, .3, 70, '#bfe0ff', { top: '#9fc8ee' });
  } else if (pk === 'bibliotek') {
    for (let i = 0; i < 3; i++) { drawBox(c, .6 + i * 1.8, 0, 0, 2.1 + i * 1.8, .5, 80, '#6b3f26'); for (let j = 0; j < 4; j++) for (let b = 0; b < 6; b++) { const [bx, by] = iso(.7 + i * 1.8 + b * .23, .5, 10 + j * 18); c.fillStyle = ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6'][(b + j + i) % 5]; c.fillRect(bx - 2, by - 12, 4, 12); } }
    drawBox(c, 2, 3, 18, 4, 4, 21, '#b98a5b');
  } else if (pk === 'torg') {
    for (let i = 0; i < 2; i++) { const sx = .4 + i * 3, sy = .4; drawBox(c, sx, sy, 0, sx + 2, sy + 1, 18, '#b5734a', { top: ['#e2553f', '#5fbf6f'][i] }); for (let j = 0; j < 4; j++) poly(c, [iso(sx + j * .5, sy - .1, 40), iso(sx + (j + 1) * .5, sy - .1, 40), iso(sx + (j + 1) * .5, sy + 1.2, 32), iso(sx + j * .5, sy + 1.2, 32)], j % 2 ? '#fff' : ['#e2553f', '#3fa7d6'][i]); }
  } else {
    drawBox(c, .2, 1.5, 0, 1.1, 4.5, 18, st ? st.roof : '#5b6cff', { top: shade(st ? st.roof : '#5b6cff', .2) }); drawBox(c, .2, 1.5, 18, .5, 4.5, 34, st ? st.roof : '#5b6cff');
    drawBox(c, 2.4, 2.4, 0, 3.8, 3.6, 16, '#b5734a', { top: '#d9a46b' }); const [fx, fy] = iso(3.1, 3, 22); c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillText(V.act === 'middag_hos' ? '🍲' : V.act === 'spel_hos' ? '🎲' : '☕', fx, fy);
    poly(c, [iso(2, 0, 40), iso(3.4, 0, 40), iso(3.4, 0, 80), iso(2, 0, 80)], '#bfe0ff');
  }
  // figurer: den egna figuren i mitten, andra runt om
  const D = V.act ? (V.act.startsWith('soc:') ? CSOC[V.act.slice(4)] : CACTS[V.act]) : null;
  const spots = [[3, 3.2], [2, 2.4], [4.2, 2.4], [2.2, 4.4], [4.4, 4.2], [1.4, 3.3], [5, 3.3], [3.2, 5], [3, 1.6]];
  const ppl = V.ppl.map(npcById).filter(Boolean);
  const figs = [];
  const tgt = V.act && V.act.startsWith('soc:') ? V.target : null;
  ppl.forEach((n, i) => {
    let [x, y] = spots[1 + (i % (spots.length - 1))];
    let anim = pk === 'klubb' ? (Math.sin(n.id + t * .2) > -.4 ? 'dance' : 'talk') : pk === 'bibliotek' ? 'read' : pk === 'gym' ? 'dance' : ['kafe', 'hus'].includes(pk) ? (D && D.all ? D.anim : 'talk') : pk === 'park' && n.stage === 'barn' ? 'dance' : 'talk';
    if (n.id === tgt) { x = 3.8; y = 3.4; anim = V.act === 'soc:dansa_med' ? 'dance' : 'talk'; }
    figs.push({ s: n, x, y, anim, face: [3 - x, 3.2 - y] });
  });
  const myAnim = V.leaving ? 'walk' : D ? (D.anim || (V.act === 'soc:dansa_med' ? 'dance' : 'talk')) : null;
  figs.push({ s, x: 3, y: 3.2, anim: myAnim, face: tgt ? [1, .3] : [.6, .8], me: 1 });
  figs.sort((a, b) => a.x + a.y - b.x - b.y);
  for (const f of figs) {
    const S = STAGES[f.s.stage] ? STAGES[f.s.stage].s : 1;
    const fake = { ...f.s, pose: 'stand', anim: f.anim, dir: f.face, carry: null, bub: null, crying: false, sleepUntil: 0, emo: f.me ? s.emo : 'glad', look: f.s.look };
    const [sx, sy] = iso(f.x, f.y, f.anim === 'dance' ? Math.abs(Math.sin(t * 6 + f.s.id)) * 4 : 0);
    if (f.me) { c.beginPath(); c.ellipse(sx, sy, 17, 8.5, 0, 0, 7); c.fillStyle = 'rgba(246,208,77,.55)'; c.fill(); }
    try { drawSim(c, fake, sx, sy, S); } catch (e) { }
    if (f.me && D) { c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText(D.e, sx, sy - 78 * S); }
  }
  if (Sc.dark && darkness() >= 0) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = `rgba(20,10,40,${Sc.dark * .4})`; c.fillRect(0, 0, Wd, Hd); }
}

// ---- menyer: tryck på en byggnad i staden ------------------------------------------------------------
function placeMenu(id, sx, sy) {
  let s = selSim(); const items = [];
  if (!s || s.state === 'away' || s.stage === 'bebis') s = hh().find(o => o.state !== 'away' && o.stage !== 'bebis') || s;
  if (id.startsWith('hus:')) {
    const f = famOf(id.slice(4)); if (!f) return;
    const words = traitWords(f);
    for (const n of f.members.filter(m => m.stage !== 'bebis')) { const r = s && G.rels[relKey(s.id, n.id)]; items.push({ n: `${n.name} · ${STAGES[n.stage].n}${r && r.met ? ' · ' + relLabel(r) : ''}`, e: '👤', dis: true, fn: () => { } }); }
    const here = hh().find(o => o.awayKind === 'stad' && o.trip && o.trip.p === id);
    if (here) items.push({ n: `Visa ${here.name} där`, e: '👀', fn: () => venueOpen(here.id) });
    const why = canGo(s, id);
    items.push({ n: s ? `Hälsa på (${s.name})` : 'Hälsa på', e: '🚶', dis: !!why, fn: () => goCity(s, id) });
    if (why) items.push({ n: why, e: 'ℹ️', dis: true, fn: () => { } });
    showMenu(sx, sy, `🏡 Familjen ${f.sur}${words ? ' · ' + words : ''}`, items); return;
  }
  const P = PLACES[id]; if (!P) return;
  const here = hh().find(o => o.awayKind === 'stad' && o.trip && o.trip.p === id);
  items.push({ n: `${P.desc} Öppet ${String(P.open[0]).padStart(2, '0')}–${String(P.open[1]).padStart(2, '0')}${P.fee ? ' · inträde ' + P.fee + ' kr' : ''}.`, e: isOpen(P) ? '🟢' : '🔴', dis: true, fn: () => { } });
  if (here) items.push({ n: `Visa ${here.name} där`, e: '👀', fn: () => venueOpen(here.id) });
  const why = canGo(s, id);
  items.push({ n: s ? `Gå hit (${s.name})` : 'Gå hit', e: P.e, dis: !!why, fn: () => goCity(s, id) });
  if (why) items.push({ n: why, e: 'ℹ️', dis: true, fn: () => { } });
  showMenu(sx, sy, `${P.e} ${P.n}`, items);
}
function goCity(s, p) {
  const why = canGo(s, p); if (why) { toast(why, '🚫'); return; }
  G.sel = s.id; UI.simsKey = ''; queue(s, A.city(p), true); toast(`${s.name} går ${p.startsWith('hus:') ? 'och hälsar på ' : 'till '}${placeName(p)}.`, placeIcon(p)); hideMenu(); closeModal();
}
function cityModal(sid) {
  const home = hh().filter(o => o.state !== 'away' && o.stage !== 'bebis');
  let s = simById(sid) || selSim(); if (!s || s.state === 'away' || s.stage === 'bebis') s = home[0] || selSim();
  const row = (id, e, n, sub) => { const why = canGo(s, id); return `<button class="cplace ${why ? 'dis' : ''}" data-go="${esc(id)}" title="${esc(why || '')}"><span>${e}</span><b>${esc(n)}</b><small>${esc(why || sub)}</small></button>`; };
  const places = Object.entries(PLACES).map(([k, P]) => row(k, P.e, P.n, `${isOpen(P) ? '🟢 Öppet' : '🔴 Stängt'} ${String(P.open[0]).padStart(2, '0')}–${String(P.open[1]).padStart(2, '0')}${P.fee ? ' · ' + P.fee + ' kr' : ''}`)).join('');
  const homes = households().map(h => row('hus:' + h.sur, '🏡', 'Familjen ' + h.sur, h.members.filter(n => n.stage !== 'bebis').map(n => n.name).join(', ') + (traitWords(h) ? ' · ' + traitWords(h) : ''))).join('');
  const away = hh().filter(o => o.awayKind === 'stad' && o.trip).map(o => `<button class="cplace" data-see="${o.id}"><span>👀</span><b>${esc(o.name)}</b><small>är ${esc(tripWhere(o))} – tryck för att se</small></button>`).join('');
  const who = home.length > 1 ? `<div class="chips">${home.map(o => `<button data-who="${o.id}" class="${o === s ? 'on' : ''}">${esc(o.name)}</button>`).join('')}</div>` : '';
  modal(`<h2>🏙️ Staden</h2><p class="sub">Vart ska ${esc(s ? s.name : '')} gå? Du kan också trycka direkt på husen och byggnaderna runt tomten.</p>${who}
    ${away ? `<h4>Ute nu</h4><div class="cplaces">${away}</div>` : ''}<h4>Platser</h4><div class="cplaces">${places}</div><h4>Grannarnas hus</h4><div class="cplaces">${homes}</div>
    <div class="row end"><button id="c-look">🔭 Titta på staden</button><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $('#c-look').onclick = () => { closeModal(); const [px, py] = iso(W / 2, 16); R.camT = { x: px, y: py }; R.cam.z = Math.min(R.cam.z, .7); };
  $$('[data-who]').forEach(b => b.onclick = () => cityModal(+b.dataset.who));
  $$('[data-go]').forEach(b => b.onclick = () => { G.sel = s.id; UI.simsKey = ''; goCity(s, b.dataset.go); });
  $$('[data-see]').forEach(b => b.onclick = () => { closeModal(); venueOpen(+b.dataset.see); });
}

// ---- krokar --------------------------------------------------------------------------------------------
{
  const _tap = tapAt;
  tapAt = function (sx, sy, pt) {
    if (G && UI.mode === 'live') { const h = hitTest(sx, sy); if (h && h.k === 'place') { placeMenu(h.id, sx, sy); return; } }
    return _tap.apply(this, arguments);
  };
  const _sel = selectSim;
  selectSim = function (id, center) {
    const s = simById(id);
    if (center && s && s.awayKind === 'stad' && s.trip) { G.sel = id; UI.simsKey = ''; venueOpen(id); return; }
    return _sel.apply(this, arguments);
  };
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-city')) return;
    ph.insertAdjacentHTML('afterbegin', '<button id="ph-city"><span>🏙️</span>Gå ut i stan<small>Klubben, kafé, park, gym, grannar…</small></button>');
    $('#ph-city').onclick = () => cityModal();
  };
  // besök i grannskapsöversikten går nu hem till grannens hus i staden
  const _hm = hoodModal;
  hoodModal = function () {
    _hm.apply(this, arguments);
    $$('.nba [data-a="visit"]').forEach(b => { const n = npcById(+b.dataset.n); if (!n || !n.sur) return; b.onclick = () => goCity(selSim(), 'hus:' + n.sur); });
  };
}

// tryck på "📍 På Klubben…" i panelen för att se platsen
document.addEventListener('click', e => { if (!G || !e.target.closest || !e.target.closest('#pemo')) return; const s = selSim(); if (s && s.awayKind === 'stad' && s.trip) venueOpen(s.id); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && venueSim) { venueClose(); e.stopPropagation(); } }, true);
