/* Liv_Sim 2 – utomhus i byggsystemet: natur (träd, stenar, damm …), saker för parker och torg, skyltar med egen text,
   och stadens utomhusområden (parken, torget, gatuträd och skog) som data i stället för handritning.
   Föremål med D.fast ritas som en enda snabb bild ute i stan (träd och lyktor blir dessutom riktiga 3D-träd och 3D-lyktor). */
'use strict';

// ============================================================================================
// 1. Natur (kategori "Natur")
// ============================================================================================
CAT.push(['natur', 'Natur', '🌲'], ['skylt', 'Skyltar', '🪧']);
for (const k of ['trad', 'gran', 'buske', 'blommor', 'hack']) if (OBJ[k]) OBJ[k].cat = 'natur';
const leafNow = col => { const se = seasonOf()[0]; return se === 'host' ? '#e2a43a' : se === 'vinter' ? '#e9f1f4' : col; };
Object.assign(DRAW, {
  birch(B, o, D, col) {
    B.box(.45, .45, 0, .1, .1, 44, '#f4f1ea', [{ f: 'front', fn: (c, P) => { c.strokeStyle = '#2e2e36'; c.lineWidth = 1.4; for (const z of [8, 17, 27, 36]) { c.beginPath(); c.moveTo(...P(.46, .55, z)); c.lineTo(...P(.52, .55, z + 1)); c.stroke(); } } }]);
    const lf = leafNow(col);
    if (seasonOf()[0] === 'vinter') { B.ball(.5, .5, 40, .16, '#c9d3d1'); return; }
    B.ball(.5, .5, 36, .26, lf, { squash: 1.3 }); B.ball(.38, .45, 56, .16, shade(lf, .12)); B.ball(.62, .56, 52, .15, shade(lf, -.08));
  },
  oak(B, o, D, col) {
    B.box(.85, .85, 0, .3, .3, 46, '#7a4f33');
    const lf = leafNow(col);
    if (seasonOf()[0] === 'vinter') { B.ball(1, 1, 40, .5, '#9bb5a8'); B.ball(1, 1, 66, .34, '#f4f8fa'); return; }
    B.ball(1, 1, 36, .7, lf); B.ball(.6, .8, 64, .42, shade(lf, .1)); B.ball(1.35, 1.2, 58, .4, shade(lf, -.08)); B.ball(1.05, .6, 76, .34, shade(lf, .05));
  },
  stone(B, o, D, col) { B.ball(.5, .5, 0, .24, col, { squash: .62 }); B.ball(.62, .62, 0, .12, shade(col, -.08), { squash: .7 }); },
  boulder(B, o, D, col) { B.ball(.7, .5, 0, .42, col, { squash: .7 }); B.ball(1.35, .55, 0, .3, shade(col, .06), { squash: .75 }); B.ball(.4, .7, 0, .14, '#6fb05f', { squash: .5 }); },
  stump(B, o, D, col) { B.cyl(.5, .5, 0, .22, 9, '#7a4f33', { cap: '#e0b27a' }); B.ball(.72, .62, 0, .07, '#e2553f', { squash: .6 }); },
  pond(B, o, D, col) {
    const ice = seasonOf()[0] === 'vinter';
    B.cyl(1.5, 1.5, 0, 1.42, .5, '#c9b98a', { cap: '#c9b98a' });
    B.cyl(1.5, 1.5, .5, 1.28, .4, ice ? '#dfeff6' : col, { cap: ice ? '#e9f5fa' : col });
    if (!ice) for (const [u, v, c2] of [[1.1, 1.3, '#4f9f4f'], [1.9, 1.8, '#4f9f4f'], [1.5, 1.1, '#fff'], [2, 1.3, '#f6d04d']]) B.ball(u, v, .9, .07, c2, { squash: .5 });
    for (const [u, v] of [[.35, 1.9], [2.55, .9]]) for (let i = 0; i < 4; i++) B.box(u + i * .06, v, 0, .03, .03, 12 + i * 3, '#4f8f3f', [], { noStroke: 1 });
  },
  fern(B, o, D, col) { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.ball(.5 + Math.cos(a) * .18, .5 + Math.sin(a) * .18, 2, .14, shade(col, (i % 2) * .08), { squash: .45 }); } B.ball(.5, .5, 6, .13, shade(col, .1), { squash: .6 }); },
  reed(B, o, D, col) { for (let i = 0; i < 9; i++) { const u = .2 + hash(i, 3) * .6, v = .2 + hash(3, i) * .6, h = 24 + hash(i, 9) * 16; B.box(u, v, 0, .03, .03, h, col, [], { noStroke: 1 }); if (i % 3 === 0) B.box(u - .01, v - .01, h - 6, .05, .05, 7, '#7a4f33', [], { noStroke: 1 }); } }
});
Object.assign(OBJ, {
  bjork: { n: 'Björk', cat: 'natur', pr: 260, w: 1, d: 1, b: 2, draw: 'birch', cols: ['#8fd36f', '#6fbf5f'], d2: 'Vit stam och ljusa löv.' },
  ek: { n: 'Stor ek', cat: 'natur', pr: 900, w: 2, d: 2, b: 4, draw: 'oak', cols: ['#4f9f4f', '#3f8f5f'], d2: 'Ett stort, gammalt träd med bred krona.' },
  sten: { n: 'Sten', cat: 'natur', pr: 40, w: 1, d: 1, b: 0, draw: 'stone', cols: ['#9a9aa6', '#b9b2a6', '#8d8178'], walk: 1, d2: 'En rundslipad sten.' },
  stenblock: { n: 'Stenblock', cat: 'natur', pr: 180, w: 2, d: 1, b: 1, draw: 'boulder', cols: ['#9a9aa6', '#b9b2a6'], d2: 'Stora stenar med lite mossa.' },
  stubbe: { n: 'Stubbe', cat: 'natur', pr: 50, w: 1, d: 1, b: 0, draw: 'stump', cols: ['#7a4f33'], d2: 'En gammal stubbe med en svamp.' },
  damm: { n: 'Damm', cat: 'natur', pr: 1200, w: 3, d: 3, b: 4, draw: 'pond', cols: ['#5ec8f0', '#4fb0a0'], d2: 'En liten damm med näckrosor och vass.' },
  ormbunke: { n: 'Ormbunke', cat: 'natur', pr: 45, w: 1, d: 1, b: 1, draw: 'fern', cols: ['#3f8f4f', '#5fae5f'], walk: 1, d2: 'Trivs i skuggan.' },
  vass: { n: 'Vass', cat: 'natur', pr: 40, w: 1, d: 1, b: 1, draw: 'reed', cols: ['#6f9f4f'], walk: 1, d2: 'Prasslar i vinden vid vattnet.' }
});
// snabba ritningar ute i stan: samma föremål, men en enda bild (och riktiga 3D-träd/lyktor)
OBJ.trad.fast = (c, o) => tree(c, o.x + .5, o.y + .5, o.s || 1, 0);
OBJ.gran.fast = (c, o) => tree(c, o.x + .5, o.y + .5, o.s || 1, 1);

// ============================================================================================
// 2. Utomhus: parker, torg och gator
// ============================================================================================
Object.assign(DRAW, {
  streetlamp(B, o, D, col) { B.cyl(.5, .5, 0, .05, 56, col); B.ball(.5, .5, 54, .11, glow() ? '#ffe9a8' : '#f4f1ea'); },
  stall(B, o, D, col) {
    const goods = [['#e2553f', '#5fbf6f', '#f2a541'], ['#f6d04d', '#fff'], ['#ff7eb6', '#e2553f', '#a05bd6'], ['#8a5a3b', '#d9a34a'], ['#5fbf6f', '#2f8f63'], ['#3fa7d6', '#f6d04d']][o.c % 6];
    B.box(.2, .3, 0, 2.6, 1.3, 16, '#b5734a', [], { top: '#c98d5a' });
    for (let k = 0; k < 8; k++) B.ball(.5 + (k % 4) * .62, .55 + Math.floor(k / 4) * .55, 16, .1, goods[k % goods.length]);
    for (const u of [.2, 2.72]) for (const v of [.3, 1.52]) B.box(u, v, 16, .08, .08, 22, '#8a5a3b');
    B.box(.1, .15, 38, 2.8, 1.65, 3, '#fff', [0, 1, 2, 3, 4, 5].filter(j => j % 2 === 0).map(j => B.rect('top', .1 + j * .467, .15, .1 + (j + 1) * .467, 1.8, 41, 41, col, { s: 0 })));
  },
  pavilion(B, o, D, col) {
    B.box(.1, .1, 0, 2.8, 2.8, 5, '#f4f1ea');
    for (const [u, v] of [[.25, .25], [2.63, .25], [.25, 2.63], [2.63, 2.63]]) B.box(u, v, 5, .12, .12, 44, '#fff');
    [[0, 3.0, 4], [.35, 2.3, 4], [.7, 1.6, 4], [1.05, .9, 4], [1.3, .4, 6]].forEach(([i, s, h], k) => B.box(i, i, 49 + k * 4, s, s, h, shade(col, k * .04)));
  },
  slide(B, o, D, col) {
    for (const u of [.15, .75]) B.box(u, .1, 0, .08, .08, 38, '#9aa3b0');
    for (let z = 6; z < 38; z += 8) B.box(.15, .12, z, .68, .04, 2, '#9aa3b0');
    B.box(.1, .1, 36, .8, .5, 3, col);
    for (let i = 0; i < 6; i++) B.box(.2, .6 + i * .22, 32 - i * 6, .6, .24, 3, shade(col, -.05));
  },
  sandbox(B, o, D, col) { B.box(.05, .1, 0, 1.9, .8, 5, col, [B.rect('top', .15, .2, 1.85, .8, 5, 5, '#f2d78a', { s: 0 })]); B.box(.6, .35, 5, .3, .25, 4, '#e2553f'); B.ball(1.4, .5, 5, .08, '#3fa7d6'); },
  rope(B, o, D, col) { for (const u of [.15, 1, 1.85]) B.cyl(u, .5, 0, .05, 22, GOLD, { cap: GOLD }); for (const u of [.15, 1]) B.box(u, .48, 17, .85, .04, 2.5, col, [], { noStroke: 1 }); },
  clocktower(B, o, D, col) {
    B.box(.1, .1, 0, .8, .8, 140, col, [{ f: 'front', fn: (c, P) => {
      const [x, y] = P(.5, .9, 118); c.beginPath(); c.arc(x, y, 11, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
      const hr = hourOf(), mn = Math.floor(G.t) % 60; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(hr / 12 * Math.PI * 2) * 6, y - Math.cos(hr / 12 * Math.PI * 2) * 6); c.moveTo(x, y); c.lineTo(x + Math.sin(mn / 60 * Math.PI * 2) * 9, y - Math.cos(mn / 60 * Math.PI * 2) * 9); c.stroke();
      for (const z of [40, 80]) poly(c, [P(.38, .9, z), P(.62, .9, z), P(.62, .9, z + 18), P(.38, .9, z + 18)], litWin(z), OUT, 1);
    } }]);
    B.box(.05, .05, 140, .9, .9, 6, '#3f6f7a'); B.box(.2, .2, 146, .6, .6, 10, '#3f6f7a'); B.box(.35, .35, 156, .3, .3, 10, '#3f6f7a');
  },
  kiosk(B, o, D, col) {
    const open = !PLACES.torg || isOpen(PLACES.torg);
    B.box(.1, .1, 0, 2.2, 1.4, 34, '#f4f1ea', [B.rect('front', .3, 1.5, 2.1, 1.5, 14, 28, open ? '#ffd98a' : '#9a9aa6')]);
    B.box(0, 0, 34, 2.4, 1.8, 4, col);
    B.box(.6, 1.52, 40, 1.2, .05, 12, col, [{ f: 'front', fn: (c, P) => { const [x, y] = P(1.2, 1.57, 46); c.fillStyle = '#fff'; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(D.txt || '', x, y); } }]);
  },
  icecart(B, o, D, col) {
    if (seasonOf()[0] === 'vinter') return;
    B.box(.1, .2, 8, 1.2, .6, 16, '#fff', [B.rect('front', .2, .8, 1.2, .8, 12, 20, col, { s: 0 })]);
    B.cyl(.35, .8, 0, .14, 3, '#3b3b48'); B.cyl(1.05, .8, 0, .14, 3, '#3b3b48');
    B.cyl(.7, .5, 24, .025, 22, '#9aa3b0'); B.cyl(.7, .5, 46, .55, 4, col, { top: .05, cap: '#fff' });
  },
  cityfountain(B, o, D, col) {
    B.box(.05, .05, 0, 1.9, 1.9, 9, '#cfc6d8', [], { top: '#7cc7ef' });
    B.box(.82, .82, 9, .36, .36, 15, '#b9b2a6');
    if (o.c % 2) { B.box(.88, .88, 24, .24, .24, 20, '#7fa69a'); B.ball(1, 1, 44, .12, '#7fa69a'); }
    else { B.box(.6, .6, 22, .8, .8, 3, '#cfc6d8', [], { top: '#9fd8f0' }); B.ball(1, 1, 26, .12, '#d6f1fb'); }
  }
});
Object.assign(OBJ, {
  gatlykta: { n: 'Gatlykta', cat: 'ute', pr: 380, w: 1, d: 1, b: 1, draw: 'streetlamp', cols: ['#3b3b48', '#2f5a3a'], el: 1, d2: 'Lyser upp på kvällen.' },
  marknadsstand: { n: 'Marknadsstånd', cat: 'ute', pr: 1400, w: 3, d: 2, b: 2, draw: 'stall', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6', '#ff7eb6'], d2: 'Stånd med randigt tak och varor.' },
  paviljong: { n: 'Paviljong', cat: 'ute', pr: 3200, w: 3, d: 3, b: 4, draw: 'pavilion', cols: ['#3f7a4a', '#8a4a3b', '#3b4f8a'], walk: 1, d2: 'Öppen paviljong med tak.' },
  rutschkana: { n: 'Rutschkana', cat: 'ute', pr: 900, w: 1, d: 2, b: 2, draw: 'slide', cols: ['#e2553f', '#3fa7d6', '#f6d04d'], use: [{ a: [.5, -.4], p: [.5, -.4], f: [0, 1], pose: 'stand' }], it: ['studsa'], d2: 'Klättra upp och åk ner!' },
  sandlada: { n: 'Sandlåda', cat: 'ute', pr: 300, w: 2, d: 1, b: 1, draw: 'sandbox', cols: ['#c98d5a'], use: [{ a: [1, 1.5], p: [1, 1.4], f: [0, -1], pose: 'stand' }], it: ['leka'], d2: 'Spadar, hinkar och sandkakor.' },
  avsparrning: { n: 'Avspärrning', cat: 'ute', pr: 250, w: 2, d: 1, b: 1, draw: 'rope', cols: ['#c0392b', '#3b3b48'], d2: 'Guldstolpar med rött rep, som vid en klubb.' },
  klocktorn: { n: 'Klocktorn', cat: 'ute', pr: 5200, w: 1, d: 1, b: 5, draw: 'clocktower', cols: ['#c98d62', '#b8573f'], d2: 'Visar rätt tid, dygnet runt.' },
  korvkiosk: { n: 'Korvkiosk', cat: 'ute', pr: 6500, w: 3, d: 2, b: 4, draw: 'kiosk', txt: '🌭 KORV', cols: ['#e2553f', '#3fa7d6', '#5fbf6f'], d2: 'En liten kiosk med korv och dricka.' },
  glassvagn: { n: 'Glassvagn', cat: 'ute', pr: 1800, w: 2, d: 1, b: 2, draw: 'icecart', cols: ['#ff7eb6', '#3fa7d6', '#f6d04d'], d2: 'Glassvagn med parasoll (står inne på vintern).' },
  stadsfontan: { n: 'Stadsfontän', cat: 'ute', pr: 4200, w: 2, d: 2, b: 5, draw: 'cityfountain', cols: ['#cfc6d8', '#e6d3c3'], d2: 'Stor fontän, med eller utan staty.' }
});
// gatans detaljer (världen steg 3): papperskorgar, brandposter, elskåp, brevlådor och mackens luftpump och biltvätt
Object.assign(OBJ, {
  papperskorg: { n: 'Papperskorg', cat: 'ute', pr: 120, w: 1, d: 1, b: 0, draw: 'bin', cols: ['#3f7a4a', '#3b3b48', '#2f6f9a'], d2: 'Grön papperskorg vid trottoaren.' },
  brandpost: { n: 'Brandpost', cat: 'ute', pr: 300, w: 1, d: 1, b: 0, draw: 'hydrant', cols: ['#e2553f', '#f6d04d'], d2: 'Brandkåren kopplar sina slangar här.' },
  elskap: { n: 'Elskåp', cat: 'ute', pr: 400, w: 1, d: 1, b: 0, draw: 'utility', cols: ['#8fa39a', '#9a9aa6'], d2: 'Grått skåp med el till kvarteret.' },
  postlada: { n: 'Brevlåda', cat: 'ute', pr: 150, w: 1, d: 1, b: 0, draw: 'citymail', cols: ['#3fa7d6', '#e2553f', '#f6d04d', '#3b3b48'], d2: 'Brevlåda vid tomtgränsen.' },
  luftpump: { n: 'Luftpump', cat: 'foretag', pr: 900, w: 1, d: 1, b: 1, draw: 'airpump', cols: ['#3fa7d6', '#e2553f'], d2: 'Pumpa däcken gratis.' },
  biltvatt: { n: 'Biltvätt', cat: 'foretag', pr: 9800, w: 3, d: 4, b: 3, draw: 'carwash', cols: ['#3fa7d6', '#5fbf6f'], walk: 1, d2: 'Biltvätt med stora borstar, man kör rakt igenom.' }
});
Object.assign(DRAW, {
  bin(B, o, D, col) { B.cyl(.5, .5, 0, .19, 20, col, { cap: '#2e2e36' }); B.box(.44, .3, 0, .12, .06, 22, '#6b6b78'); },
  hydrant(B, o, D, col) { B.cyl(.5, .5, 0, .13, 14, col); B.ball(.5, .5, 12, .1, col); B.box(.3, .44, 7, .4, .12, 3, shade(col, -.15)); B.cyl(.5, .5, 21, .03, 3, '#f4f1ea'); },
  utility(B, o, D, col) {
    B.box(.2, .32, 0, .6, .36, 30, col, [B.rect('front', .28, .68, .72, .68, 6, 26, shade(col, -.1), { s: 0 }),
      { f: 'front', fn: (c, P) => { const [x, y] = P(.5, .68, 18); c.fillStyle = '#f6d04d'; c.font = '9px sans-serif'; c.textAlign = 'center'; c.fillText('⚡', x, y + 3); } }], { top: shade(col, .1) });
  },
  citymail(B, o, D, col) { B.box(.45, .45, 0, .1, .1, 26, WOOD); B.box(.3, .3, 26, .4, .4, 14, col); B.box(.7, .4, 32, .04, .06, 16, '#e2553f'); },
  airpump(B, o, D, col) {
    B.box(.3, .35, 0, .4, .3, 30, col, [B.rect('front', .36, .65, .64, .65, 16, 25, '#2e3a32', { s: 0 }), B.rect('front', .38, .65, .62, .65, 19, 23, '#7fd0ff', { s: 0 })], { top: '#f4f1ea' });
    B.custom(.6, .4, .4, .5, 2, 22, (c, P) => { const a = P(.7, .5, 18), b = P(.95, .85, 4), d2 = P(.8, .92, 2); c.strokeStyle = '#2e2e36'; c.lineWidth = 2; c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...b, ...d2); c.stroke(); });
  },
  carwash(B, o, D, col) {
    for (const u of [0, 2.85]) B.box(u, 0, 0, .15, 4, 62, '#e8e4dc', [B.rect(u ? 'left' : 'right', u ? u : .15, .3, u ? u : .15, 3.7, 40, 52, col, { s: 0 })]);
    for (const v of [1.1, 2.9]) { B.cyl(.55, v, 2, .3, 54, col, { cap: shade(col, .2) }); B.cyl(2.45, v, 2, .3, 54, col, { cap: shade(col, .2) }); }
    B.box(-.05, -.05, 62, 3.1, 4.1, 9, col, [{ f: 'front', fn: (c, P) => { const [x, y] = P(1.5, 4.05, 66); c.fillStyle = '#fff'; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('BILTVÄTT', x, y + 3); } }], { top: '#e8e4dc' });
  }
});
OBJ.gatlykta.fast = (c, o) => lamp(c, o.x + .5, o.y + .5);
OBJ.gatlykta.glow = [58, 110, '255,225,150', 'lamp'];

// ============================================================================================
// 3. Skyltar med egen text (o.txt, o.fg, o.bg)
// ============================================================================================
const signTxt = (o, D) => (o.txt != null && o.txt !== '' ? o.txt : D.txt) || '';
function signFace(B, o, D, u0, u1, v, z0, z1, bg, fg) {
  return { f: 'front', fn: (c, P) => {
    const t = signTxt(o, D), [x, y] = P((u0 + u1) / 2, v, (z0 + z1) / 2), [xa] = P(u0, v, z0), [xb] = P(u1, v, z0), wpx = Math.abs(xb - xa) * 1.5;
    let fs = Math.min(z1 - z0 - 3, 13); c.font = `800 ${fs}px Nunito, sans-serif`; while (fs > 7 && c.measureText(t).width > wpx) { fs--; c.font = `800 ${fs}px Nunito, sans-serif`; }
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 1);
  } };
}
Object.assign(DRAW, {
  signpost(B, o, D, col) { const bg = o.bg || col, fg = o.fg || '#fff'; B.box(.46, .45, 0, .08, .08, 46, '#3b3b48'); B.box(.06, .42, 40, .88, .1, 20, bg, [signFace(B, o, D, .06, .94, .52, 40, 60, bg, fg)]); },
  wallsign(B, o, D, col) { const bg = o.bg || col, fg = o.fg || '#fff'; B.box(.06, 0, 40, .88, .06, 18, bg, [signFace(B, o, D, .06, .94, .06, 40, 58, bg, fg)]); },
  asign(B, o, D, col) { const bg = o.bg || col, fg = o.fg || '#fff'; B.box(.2, .35, 0, .6, .3, 30, '#3b3b48', [signFace(B, o, D, .24, .76, .65, 6, 28, bg, fg), B.rect('front', .24, .65, .76, .65, 6, 28, bg, { s: 0 })]); }
});
Object.assign(OBJ, {
  skylt: { n: 'Skylt på stolpe', cat: 'skylt', pr: 150, w: 1, d: 1, b: 1, draw: 'signpost', sign: 1, txt: 'Välkommen!', cols: ['#3f7a4a', '#3b4f8a', '#8a4a3b', '#e2553f', '#3b3b48', '#f6d02a'], d2: 'Skriv vad du vill på skylten.' },
  skylt_vagg: { n: 'Väggskylt', cat: 'skylt', pr: 120, w: 1, d: 1, b: 1, draw: 'wallsign', sign: 1, txt: 'Hem ljuva hem', cols: ['#3b4f8a', '#8a4a3b', '#3f7a4a', '#f4f1ea'], walk: 1, wall: 1, d2: 'Hängs på väggen. Skriv vad du vill.' },
  skylt_gata: { n: 'Gatupratare', cat: 'skylt', pr: 180, w: 1, d: 1, b: 1, draw: 'asign', sign: 1, txt: 'Dagens: bullar', cols: ['#2e2e36', '#3f7a4a', '#8a4a3b'], d2: 'Svart tavla på trottoaren.' }
});
// skriv på skylten: ett val i föremålets meny
function signEdit(o) {
  const D = OBJ[o.t]; if (!D || !D.sign) return;
  const cols = ['#ffffff', '#2e2e36', '#f6d04d', '#e2553f', '#5fbf6f', '#3fa7d6'];
  modal(`<h2>🪧 ${D.n}</h2><p class="sub">Skriv texten på skylten.</p>
    <input id="sg-txt" maxlength="28" value="${signTxt(o, D).replace(/"/g, '&quot;')}" style="width:100%;font-size:18px;padding:8px;border-radius:10px;border:2px solid #ccc">
    <p class="sub" style="margin-top:12px">Textfärg</p><div class="row" id="sg-fg">${cols.map(c => `<button data-c="${c}" style="width:34px;height:34px;border-radius:50%;background:${c};border:3px solid ${(o.fg || '#ffffff') === c ? '#5b6cff' : '#ccc'}"></button>`).join('')}</div>
    <div class="row end" style="margin-top:14px"><button class="btn" id="sg-no">Avbryt</button><button class="btn pri" id="sg-ok">Spara</button></div>`);
  let fg = o.fg || '#ffffff';
  for (const b of document.querySelectorAll('#sg-fg button')) b.onclick = () => { fg = b.dataset.c; for (const x of document.querySelectorAll('#sg-fg button')) x.style.borderColor = x === b ? '#5b6cff' : '#ccc'; };
  $('#sg-no').onclick = closeModal;
  $('#sg-ok').onclick = () => { o.txt = $('#sg-txt').value.trim(); o.fg = fg; closeModal(); toast('Skylten är uppdaterad.', '🪧'); };
  setTimeout(() => { const i = $('#sg-txt'); if (i) { i.focus(); i.select(); } }, 50);
}
{
  const _om = objMenu;
  objMenu = function (o, sx, sy) {
    const D = OBJ[o.t];
    if (D && D.sign) {
      const sm = showMenu;
      showMenu = function (x, y, title, items) { showMenu = sm; return sm(x, y, title, [{ n: 'Skriv på skylten', e: '✏️', fn: () => signEdit(o) }, ...items]); };
      try { return _om.apply(this, arguments); } finally { showMenu = sm; }
    }
    return _om.apply(this, arguments);
  };
}

// ============================================================================================
// 4. Stadens utomhusområden som data (walls: false = ett område utan hus)
// ============================================================================================
Object.assign(BLD_LAYOUTS, {
  park: () => {
    const P = PLACES.park, { w, d } = P, yard = [], px = 3.5, py = 3, gx = 14, gy = 3.5;
    yard.push(['damm', 2, 1.5, 0], ['vass', 1, 4.2], ['vass', 5.4, 1.2], ['sten', 5.6, 3.6], ['ormbunke', .6, 2.4]);
    yard.push(['stadsfontan', 8, 7, 0, 0], ['paviljong', gx - 1.5, gy - 1.5, 0, 0]);
    yard.push(['gunga', 1.5, 14.5], ['rutschkana', 4.9, 14, 0], ['sandlada', 2.5, 15.6, 0], ['glassvagn', 11, 9.6, 0, 0], ['stubbe', 16.2, 12.5], ['stenblock', .8, 11.2]);
    for (const [bx, by, v] of [[6.5, 5.5, 1], [10.5, 6, 0], [6.5, 9, 1], [12, 5.6, 0], [3, 8.5, 0], [14, 9.2, 0]]) yard.push(['bank_ute', bx, by, v ? 1 : 0, 0]);
    for (const [qx, qy] of [[7.6, 6.6], [10.4, 9.4], [7.6, 9.4], [10.4, 6.6]]) yard.push(['gatlykta', qx - .5, qy - .5]);
    const tr = []; for (let i = 0; i < 60 && tr.length < 18; i++) { const tx = .8 + hash(i, 91) * (w - 1.6), ty = .8 + hash(91, i) * (d - 1.6); if (Math.abs(tx - 9) < 1.6 || Math.abs(ty - 8) < 1.6) continue; if (Math.hypot((tx - px) / 3.4, (ty - py) / 2.4) < 1.15) continue; if (Math.hypot(tx - gx, ty - gy) < 2.2 || (tx < 6 && ty > 13) || (tx > 10.5 && tx < 13 && ty > 9 && ty < 11) || (tx > 9.8 && tx < 17.6 && ty > 10.4 && ty < 15.6)) continue; if (tr.some(([a, b]) => Math.hypot(a - tx, b - ty) < 1.6)) continue; tr.push([tx, ty]); }
    tr.forEach(([tx, ty], i) => yard.push([i % 4 === 0 ? 'gran' : i % 5 === 1 ? 'bjork' : 'trad', tx - .5, ty - .5, 0, 0, { s: .9 + hash(i, 5) * .5 }]));
    return bldMake({ ...PS(P), walls: false, sign: ['🌳 STADSPARKEN', '#fff', '#3f7a4a'], seed: 31, yard, ground: [[13.4, 8.6, 15.8, 10, 'grus']] });
  },
  torg: () => {
    const P = PLACES.torg, { w, d } = P, yard = [];
    for (let i = 0; i < 6; i++) yard.push(['marknadsstand', .6 + (i % 3) * 4.6, .85 + Math.floor(i / 3) * 6.5, 0, i]);
    yard.push(['stadsfontan', 6.5, 5.5, 0, 1], ['klocktorn', w - 2.1, .7, 0, 0]);
    for (const [bx, by, v] of [[5, 3.6, 0], [9, 9.4, 0], [3.4, 5.6, 1], [11.6, 5.6, 1]]) yard.push(['bank_ute', bx, by, v ? 1 : 0, 0]);
    for (const [qx, qy] of [[.5, d - .5], [w - .5, d - .5], [.5, .5]]) yard.push(['gatlykta', qx - .5, qy - .5]);
    yard.push(['blommor', 1, d - 2.4], ['blommor', 2, d - 2.4], ['blommor', 1, d - 1.6], ['skylt_gata', 3.2, d - 1.5, 0, 0, { txt: 'Färska grönsaker' }], ['korvkiosk', 11.5, 10.5, 0, 0]);
    for (const [tx, ty] of [[.8, 12.6], [6, 13], [9.5, 13]]) yard.push(['trad', tx - .5, ty - .5, 0, 0, { s: 1 }]);
    return bldMake({ ...PS(P), walls: false, sign: ['🧺 TORGET', '#fff', '#b5734a'], seed: 32, yard });
  },
  // gatuträd, lyktstolpar och skogen runt stan: samma föremål som i Natur-menyn
  natur: () => {
    const yard = [], inPlayer = (x, y) => x >= -1 && x <= W && y >= -1 && y <= 12;
    for (const ry of RY) for (let x = CB.x0 + 3; x < CB.x1; x += 7) { if (isRoadX(x) || isWalkX(x) || isRoadX(x + 1)) continue; const y = ry + 4.85; if (inPlayer(x, y)) continue; yard.push(['gatlykta', x - .5, y - .5]); }
    for (const rx of RX) for (let y = RY_MIN + 7; y < RY_MAX - 1; y += 6) { if (isRoadY(y) || isWalkY(y) || isRoadY(y + 1)) continue; for (const x of [rx - .55, rx + 4.55]) { if (inPlayer(x, y)) continue; yard.push(['trad', x - .5, y - .5, 0, 0, { s: .9 }]); } }
    for (let y = GY0 + 1; y < GY1 - 1; y += 2) for (let x = GX0 + 1; x < GX1 - 1; x += 2) {
      // norr om Norra gatan växer skog (där slutar de lodräta gatorna)
      const inside = x >= CB.x0 - 1 && x <= CB.x1 + 1 && y >= RY[3] - 2 && y <= CB.y1 + 1;
      if (inside || isRoadV(x, y) || isRoadH(x, y) || isRoadV(x + 1, y) || isRoadH(x, y + 1) || isRoadV(x - 1, y) || isRoadH(x, y - 1)) continue;
      if (typeof inServiceLot === 'function' && inServiceLot(x, y)) continue;
      if (typeof inLake === 'function' && inLake(x, y, 2.5)) continue;
      if (hash(x * 5, y * 3) < .45) continue; const tx = x + hash(x, y), ty = y + hash(y, x);
      yard.push([hash(y, x * 2) > .45 ? 'gran' : 'trad', tx - .5, ty - .5, 0, 0, { s: 1 + hash(x, y * 2) * .4 }]);
    }
    return bldMake({ id: 'natur', ref: { k: 'deco' }, x: 0, y: 0, w: 0, d: 0, walls: false, seed: 33, yard });
  }
});
