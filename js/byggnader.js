/* Liv_Sim 2 – ett gemensamt byggnadssystem för hela staden.
   Varje byggnad (grannarnas hus, företag, skolan, polisen …) beskrivs bara som data: rum, mellanväggar,
   dörrar, fönster och möbler ur köpkatalogen. Samma beskrivning ritas
     · i 2D som familjens eget hus: uppskuret, höga bak-/vänsterväggar, låga framväggar, golv och möbler
     · i 3D (fp3world.js) med hela väggar, fönster, tak och samma möbler.
   En ny byggnad kräver alltså bara en planlösning i BLD_LAYOUTS – inga nya ritfunktioner.
   Företagens egna möbler finns i kategorin "Företag" och kan köpas till hemmet. */
'use strict';

// ============================================================================================
// 1. Företagsmöbler (kategori "Företag")
// ============================================================================================
CAT.push(['foretag', 'Företag', '🏢']);
const MET2 = '#b9c0cc';
// rader med varor/böcker som dekor på framsidan (billigt: en låda med målade varor)
function bldGoods(B, o, u0, u1, v, zs, h, kind, seed) {
  const pal = { mix: ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#ff7eb6', '#f2a541', '#f4f1ea'], brod: ['#c98d5a', '#b5734a', '#e9c08a', '#8a5a3b', '#d9a46b'], leksak: ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#a05bd6', '#ff7eb6'], spel: ['#5b6cff', '#2e2e36', '#e2553f', '#38b28a', '#f6d04d', '#a05bd6'], bok: ['#7a1f3d', '#1f3a5a', '#2f5a4a', '#6b3f26', '#e2553f', '#3fa7d6', '#f6d04d'], dryck: ['#e2553f', '#5fbf6f', '#f6d04d', '#3fa7d6', '#ff7eb6', '#f2a541'] }[kind] || ['#e2553f', '#3fa7d6'];
  const out = [];
  zs.forEach((z, s) => {
    let u = u0 + .03, i = 0;
    while (u < u1 - .06) {
      const bw = kind === 'bok' || kind === 'spel' ? .05 + hash(seed * 7 + s, i) * .05 : kind === 'brod' ? .14 + hash(i, s) * .06 : .08 + hash(seed + s, i) * .08;
      const bh = h * (kind === 'brod' ? .5 + hash(s, i + seed) * .2 : .6 + hash(i, s * 3 + seed) * .35);
      out.push(B.rect('front', u, v, Math.min(u1 - .03, u + bw), v, z, z + bh, pal[Math.floor(hash(s * 13 + i, seed) * pal.length)], { lw: .7 }));
      u += bw + .015; i++;
    }
  });
  return out;
}
Object.assign(DRAW, {
  barcounter(B, o, D, col) {
    B.box(0, .12, 0, 2, .74, 34, col, [B.rect('front', .05, .86, 1.95, .86, 6, 30, shade(col, -.2), { s: 0 }), B.rect('front', .05, .86, 1.95, .86, 18, 19.5, GOLD, { s: 0 })]);
    B.box(-.03, .06, 34, 2.06, .88, 3, '#3b2a20');
    B.box(.06, .9, 5, 1.88, .05, 2, GOLD, [], { noStroke: true });
    ['#5fbf6f', '#e2553f', '#f6d04d', '#3fa7d6', '#f4f1ea', '#a05bd6'].forEach((c2, i) => B.cyl(.2 + i * .32, .24, 37, .04, 12, c2, { cap: '#3b3b48' }));
  },
  djbooth(B, o, D, col) {
    B.box(.04, .2, 0, 1.92, .66, 30, '#2e2e36', [B.rect('front', .1, .86, 1.9, .86, 8, 12, col, { s: 0 }), B.rect('front', .1, .86, 1.9, .86, 18, 22, shade(col, .3), { s: 0 })]);
    B.cyl(.5, .48, 30, .22, 2, '#3b3b48', { cap: '#1d1d24' }); B.cyl(1.5, .48, 30, .22, 2, '#3b3b48', { cap: '#1d1d24' });
    B.box(.86, .32, 30, .28, .32, 3, '#555a66'); B.box(.9, .24, 33, .22, .14, 9, '#c9ced6');
  },
  speaker(B, o, D, col) {
    B.box(.16, .2, 0, .68, .6, 72, col, [{ f: 'front', fn: (c, P) => { for (const [z, r] of [[18, 11], [46, 8], [62, 4]]) { const [x, y] = P(.5, .8, z); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#4a4a58'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(x, y, r * .35, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); } } }]);
  },
  dancefloor(B, o, D, col) {
    const pal = [col, shade(col, .35), '#5b6cff', '#ff7eb6', '#f6d04d', '#38b28a'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) B.box(i * .5 + .02, j * .5 + .02, 0, .46, .46, 1.5, pal[Math.floor(hash(i + o.id, j * 3) * pal.length)], [], { noStroke: true });
  },
  stage(B, o, D, col) {
    B.box(0, 0, 0, 2, 2, 8, shade(col, -.25), [B.rect('front', 0, 2, 2, 2, 1, 7, shade(col, -.4), { s: 0 })], { top: col });
    B.cyl(1, .7, 8, .015, 42, '#2e2e36'); B.ball(1, .7, 48, .045, '#555a66');
    B.box(.15, .15, 8, .5, .4, 26, '#2e2e36'); B.box(1.35, .15, 8, .5, .4, 26, '#2e2e36');
  },
  photobooth(B, o, D, col) {
    B.box(.06, .06, 0, .88, .88, 80, col, [B.rect('front', .2, .94, .8, .94, 6, 64, '#e2553f'), B.rect('front', .06, .94, .94, .94, 68, 78, '#f6d04d', { s: 0 }), { f: 'front', fn: (c, P) => { const [x, y] = P(.5, .94, 73); c.fillStyle = OUT; c.font = '800 7px sans-serif'; c.textAlign = 'center'; c.fillText('FOTO', x, y + 2); } }]);
  },
  pastrycase(B, o, D, col) {
    B.box(0, .12, 0, 2, .74, 22, col, [B.rect('front', .05, .86, 1.95, .86, 4, 18, shade(col, -.15), { s: 0 })]);
    B.box(.04, .16, 22, 1.92, .62, 15, '#dff3ff', [], { alpha: .45 });
    ['#f2a541', '#ff7eb6', '#c98d5a', '#f4f1ea', '#e2553f', '#f6d04d'].forEach((c2, i) => B.ball(.22 + i * .31, .46, 22.5, .07, c2, { squash: .6 }));
    B.box(0, .12, 37, 2, .74, 2, shade(col, .1));
  },
  checkout(B, o, D, col) {
    B.box(0, .1, 0, 1, .78, 26, col, [B.rect('front', .08, .88, .92, .88, 6, 22, shade(col, -.15), { s: 0 })]);
    B.box(-.02, .08, 26, 1.04, .82, 2, '#3b3b48');
    B.box(.3, .22, 28, .42, .3, 10, '#3b3b48', [B.rect('front', .36, .52, .66, .52, 31, 36, '#7fd0ff', { s: 0 })]); B.box(.32, .56, 28, .36, .18, 2, '#e8e4dc');
  },
  cafetable(B, o, D, col) {
    B.cyl(.5, .5, 0, .2, 2, '#3b3b48'); B.cyl(.5, .5, 2, .035, 16, '#3b3b48');
    B.cyl(.5, .5, 18, .38, 2, col, { cap: shade(col, .12) }); B.cyl(.38, .44, 20, .05, 4, '#fff'); B.ball(.62, .56, 20, .05, '#f2a541', { squash: .6 });
  },
  menuboard(B, o, D, col) {
    B.box(.18, .42, 0, .64, .08, 52, col, [B.rect('front', .22, .5, .78, .5, 6, 48, '#2e3a32', { s: 0 }), { f: 'front', fn: (c, P) => { c.strokeStyle = '#f4f1ea'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = P(.28, .5, 42 - i * 7), b = P(.28 + .3 + hash(i, o.id) * .15, .5, 42 - i * 7); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }]);
  },
  lockers(B, o, D, col) {
    B.box(.04, .2, 0, .92, .62, 74, col, [B.rect('front', .34, .82, .34, .82, 2, 72, OUT, { lw: .8 }), B.rect('front', .66, .82, .66, .82, 2, 72, OUT, { lw: .8 }), ...[.12, .44, .76].flatMap(u => [B.rect('front', u, .82, u + .12, .82, 62, 64, shade(col, -.3), { s: 0 }), B.rect('front', u + .14, .82, u + .17, .82, 36, 42, MET2, { s: 0 })])]);
  },
  sauna(B, o, D, col) {
    const dk = shade(col, -.18);
    B.box(0, 0, 0, 2, .1, 72, col); B.box(0, .1, 0, .1, 1.9, 72, col);
    B.box(.1, .1, 0, 1.8, .6, 20, dk); B.box(.1, .1, 20, 1.8, .35, 16, dk);
    B.box(1.4, 1.25, 0, .4, .4, 24, '#3b3b48'); B.ball(1.6, 1.45, 24, .12, '#8d8d99', { squash: .5 });
    B.box(1.9, .1, 0, .1, 1.9, 72, col); B.box(.1, 1.9, 0, 1.8, .1, 72, col, [B.rect('front', .7, 2, 1.3, 2, 30, 60, '#ffd98a'), B.rect('front', 1.2, 2, 1.25, 2, 30, 38, MET2, { s: 0 })]);
    B.box(0, 0, 72, 2, 2, 4, dk);
  },
  libshelf(B, o, D, col) {
    B.box(.03, .14, 0, 1.94, .72, 90, col, [B.rect('front', .08, .86, 1.92, .86, 3, 88, shade(col, -.35)), ...bldGoods(B, o, .08, 1.92, .86, [4, 22, 40, 58, 74], 14, 'bok', o.id), ...[20, 38, 56, 72].map(z => B.rect('front', .08, .86, 1.92, .86, z, z + 1.5, col, { s: 0 }))]);
  },
  reception(B, o, D, col) {
    B.box(0, .16, 0, 2, .7, 32, col, [B.rect('front', .05, .86, 1.95, .86, 22, 26, shade(col, -.25), { s: 0 }), B.rect('front', .05, .86, 1.95, .86, 4, 8, shade(col, -.25), { s: 0 })]);
    B.box(-.03, .1, 32, 2.06, .82, 3, '#f4f1ea');
    B.box(1.3, .26, 35, .42, .06, 18, '#2e2e36', [B.rect('front', 1.33, .32, 1.69, .32, 38, 51, '#7fd0ff', { s: 0 })]);
    B.box(.3, .4, 35, .3, .22, 2, '#fff'); B.cyl(.85, .5, 35, .05, 3, GOLD);
  },
  globe(B, o, D, col) {
    B.cyl(.5, .5, 0, .18, 2, '#6b3f26'); B.cyl(.5, .5, 2, .025, 26, '#6b3f26');
    B.ball(.5, .5, 26, .22, col, { deco: (c, x, y, r) => { c.fillStyle = '#5fbf6f'; for (const [dx, dy, s] of [[-.3, -.2, .35], [.25, .1, .3], [-.05, .4, .22]]) { c.beginPath(); c.ellipse(x + dx * r, y + dy * r, r * s, r * s * .7, .4, 0, 7); c.fill(); } } });
  },
  schooldesk(B, o, D, col) {
    legs4(B, 1, .55, 20, '#6b6b78', .14, .05);
    B.box(.1, .06, 20, .8, .48, 2, col); B.box(.18, .14, 22, .26, .2, 1, '#f4f1ea');
    for (const u of [.28, .66]) for (const v of [.66, .9]) B.box(u, v, 0, .05, .05, 12, '#6b6b78');
    B.box(.25, .62, 12, .5, .34, 2, '#c98d5a'); B.box(.25, .92, 12, .5, .05, 16, '#c98d5a');
  },
  teacherdesk(B, o, D, col) {
    B.box(.05, .12, 0, .5, .72, 22, col, [B.rect('front', .1, .84, .5, .84, 14, 15, OUT, { lw: .8 })]); B.box(1.45, .12, 0, .5, .72, 22, col, [B.rect('front', 1.5, .84, 1.9, .84, 14, 15, OUT, { lw: .8 })]);
    B.box(0, .06, 22, 2, .84, 3, shade(col, .1));
    B.box(.3, .3, 25, .34, .24, 6, '#3fa7d6'); B.ball(1.5, .42, 25, .05, '#e2553f'); B.cyl(1.1, .3, 25, .05, 7, '#f6d04d');
  },
  blackboard(B, o, D, col) {
    B.box(.08, .4, 0, .06, .16, 76, '#8a5a3b'); B.box(1.86, .4, 0, .06, .16, 76, '#8a5a3b');
    B.box(.05, .44, 28, 1.9, .06, 44, '#8a5a3b', [B.rect('front', .1, .5, 1.9, .5, 31, 69, col, { s: 0 }), { f: 'front', fn: (c, P) => { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.1; for (let i = 0; i < 4; i++) { const a = P(.25, .5, 62 - i * 8), b = P(.25 + .5 + hash(i, o.id) * .8, .5, 62 - i * 8); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }]);
    B.box(.1, .5, 28, 1.8, .08, 2, '#8a5a3b');
  },
  filecab(B, o, D, col) {
    B.box(.16, .2, 0, .68, .6, 54, col, [0, 1, 2].flatMap(i => [B.rect('front', .2, .8, .8, .8, 4 + i * 17, 4 + i * 17 + .8, OUT, { lw: .6 }), B.rect('front', .42, .8, .58, .8, 12 + i * 17, 14 + i * 17, MET2, { s: 0 })]));
  },
  officedesk(B, o, D, col) {
    B.box(.05, .05, 0, .5, .5, 22, shade(col, -.1)); B.box(1.88, .05, 0, .07, .5, 22, shade(col, -.1));
    B.box(0, .02, 22, 2, .55, 3, col);
    B.box(.75, .1, 25, .5, .06, 18, '#2e2e36', [B.rect('front', .78, .16, 1.22, .16, 28, 41, '#7fd0ff', { s: 0 })]); B.box(.8, .3, 25, .4, .14, 1, '#3b3b48');
    B.cyl(1, .8, 0, .15, 2, '#3b3b48'); B.cyl(1, .8, 2, .03, 12, '#3b3b48'); B.box(.8, .62, 14, .4, .34, 4, '#3b3b48'); B.box(.8, .92, 18, .4, .06, 18, '#3b3b48');
  },
  cell(B, o, D, col) {
    B.box(0, 0, 0, 2, .08, 76, '#c9ced6'); B.box(0, .08, 0, .08, 1.92, 76, '#c9ced6');
    B.box(.15, .15, 0, 1.2, .5, 16, '#8a5a3b');
    for (let u = .14; u < 1.95; u += .2) B.box(u, 1.94, 0, .04, .04, 76, col, [], { noStroke: true });
    for (let v = .14; v < 1.95; v += .2) B.box(1.94, v, 0, .04, .04, 76, col, [], { noStroke: true });
    B.box(.08, 1.92, 74, 1.92, .06, 4, col); B.box(1.92, .08, 74, .06, 1.9, 4, col);
  },
  hospbed(B, o, D, col) {
    B.box(.08, .05, 4, .84, 1.88, 12, '#d9dde4', [], { top: '#f4f6f9' });
    for (const [u, v] of [[.12, .1], [.82, .1], [.12, 1.84], [.82, 1.84]]) B.box(u, v, 0, .06, .06, 4, '#6b6b78');
    B.box(.05, .02, 4, .9, .1, 32, '#9aa3b0'); B.box(.05, 1.88, 4, .9, .08, 22, '#9aa3b0');
    B.box(.18, .15, 16, .64, .38, 5, '#fff'); B.box(.12, .66, 16, .76, 1.18, 3, col);
  },
  examtable(B, o, D, col) {
    B.box(.22, .25, 0, .56, 1.5, 18, '#c9ced6');
    B.box(.1, .05, 18, .8, 1.9, 6, col); B.box(.1, .05, 24, .8, .42, 5, shade(col, .1));
    B.box(.3, .5, 24, .4, 1.4, .6, '#fff', [], { noStroke: true });
  },
  waitbench(B, o, D, col) {
    B.box(.1, .36, 0, .06, .2, 9, '#6b6b78'); B.box(1.84, .36, 0, .06, .2, 9, '#6b6b78'); B.box(.06, .4, 9, 1.88, .12, 3, '#6b6b78');
    for (let i = 0; i < 3; i++) { B.box(.06 + i * .64, .22, 12, .58, .56, 3, col); B.box(.06 + i * .64, .14, 15, .58, .08, 18, col); }
  },
  ivstand(B, o, D, col) {
    B.cyl(.5, .5, 0, .2, 2, '#9aa3b0'); B.cyl(.5, .5, 2, .02, 70, '#c9ced6');
    B.box(.34, .48, 71, .32, .04, 2, '#c9ced6'); B.box(.42, .44, 56, .16, .1, 14, col, [], { alpha: .8 });
  },
  screen(B, o, D, col) {
    for (const u of [.06, .9]) { B.box(u, .44, 0, .04, .12, 64, MET2); }
    B.box(.1, .47, 8, .8, .05, 54, col, [{ f: 'front', fn: (c, P) => { c.strokeStyle = shade(col, -.2); c.lineWidth = 1; for (let u = .15; u < .9; u += .12) { const a = P(u, .52, 10), b = P(u, .52, 60); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }]);
    B.box(.06, .45, 62, .88, .08, 2, MET2);
  },
  vending(B, o, D, col) {
    B.box(.1, .16, 0, .8, .68, 78, col, [B.rect('front', .16, .84, .66, .84, 24, 72, '#dff3ff'), { f: 'front', fn: (c, P) => { const pal = ['#e2553f', '#5fbf6f', '#f6d04d', '#3fa7d6', '#ff7eb6']; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const [x, y] = P(.22 + k * .12, .84, 30 + r * 11); c.fillStyle = pal[(r + k + o.id) % 5]; c.fillRect(x - 2, y - 6, 4, 6); } } }, B.rect('front', .7, .84, .86, .84, 46, 60, '#3b3b48'), B.rect('front', .2, .84, .62, .84, 8, 16, '#2a2a33')]);
  },
  shopshelf(B, o, D, col) {
    const k = D.goods || 'mix';
    B.box(.02, .1, 0, 1.96, .66, 74, col, [B.rect('front', .06, .76, 1.94, .76, 2, 72, shade(col, -.3)), ...bldGoods(B, o, .06, 1.94, .76, [4, 22, 40, 58], 15, k, o.id), ...[20, 38, 56].map(z => B.rect('front', .06, .76, 1.94, .76, z, z + 1.6, col, { s: 0 }))]);
  },
  fridgecase(B, o, D, col) {
    B.box(.02, .12, 0, 1.96, .72, 76, '#e8eef4', [B.rect('front', .06, .84, 1.94, .84, 6, 64, '#bfe8f7'), ...bldGoods(B, o, .08, 1.92, .84, [8, 22, 36, 50], 11, D.goods || 'dryck', o.id), B.rect('front', 1, .84, 1, .84, 6, 64, '#e8eef4', { lw: 2 }), B.rect('front', .02, .84, 1.98, .84, 66, 76, col, { s: 0 })]);
  },
  clothesrack(B, o, D, col) {
    B.box(.1, .44, 0, .05, .12, 62, MET2); B.box(1.85, .44, 0, .05, .12, 62, MET2); B.box(.04, .4, 0, 1.92, .2, 2, MET2); B.box(.1, .48, 60, 1.8, .04, 2, MET2);
    const pal = [col, '#3fa7d6', '#f6d04d', '#f4f1ea', '#5fbf6f', '#2e2e36', '#e2553f'];
    for (let i = 0; i < 7; i++) B.box(.22 + i * .23, .34, 24 + hash(i, o.id) * 6, .17, .3, 32, pal[(i + o.id) % pal.length]);
  },
  icecase(B, o, D, col) {
    B.box(.02, .1, 0, 1.96, .8, 30, '#f4f1ea', [B.rect('front', .02, .9, 1.98, .9, 10, 16, col, { s: 0 })]);
    ['#f6d04d', '#ff7eb6', '#7a4a2a', '#5fbf6f', '#f4f1ea', '#e2553f'].forEach((c2, i) => B.box(.1 + i * .3, .24, 27, .26, .5, 3, c2, [], { noStroke: true }));
    B.box(.06, .14, 30, 1.88, .72, 8, '#dff3ff', [], { alpha: .4 });
  },
  flowerstand(B, o, D, col) {
    B.box(.04, .52, 0, 1.92, .4, 12, col); B.box(.04, .14, 0, 1.92, .36, 26, col);
    const fl = ['#e2553f', '#ff7eb6', '#f6d04d', '#a05bd6', '#f4f1ea'];
    for (let i = 0; i < 5; i++) { const u = .25 + i * .37; B.cyl(u, .72, 12, .1, 9, '#c46a3b'); B.ball(u, .72, 21, .12, fl[(i + o.id) % 5]); B.cyl(u, .32, 26, .1, 9, '#c46a3b'); B.ball(u, .32, 35, .12, fl[(i + 2 + o.id) % 5]); }
  },
  salonchair(B, o, D, col) {
    B.cyl(.5, .5, 0, .22, 3, '#2e2e36'); B.cyl(.5, .5, 3, .05, 12, MET2);
    B.box(.2, .25, 15, .6, .55, 6, col); B.box(.2, .74, 15, .6, .08, 30, col); B.box(.16, .25, 21, .06, .5, 6, col); B.box(.78, .25, 21, .06, .5, 6, col);
  },
  workbench(B, o, D, col) {
    legs4(B, 2, .7, 24, '#6b6b78', .06, .07);
    B.box(0, .02, 24, 2, .7, 4, col); B.box(1.5, .2, 28, .3, .2, 8, '#3b3b48');
    B.box(.04, .02, 28, 1.92, .06, 40, '#c9a27a', [{ f: 'front', fn: (c, P) => { c.strokeStyle = '#3b3b48'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = P(.2 + i * .3, .08, 60), b = P(.2 + i * .3, .08, 44 + hash(i, 4) * 8); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }]);
  },
  tires(B, o, D, col) { for (let i = 0; i < 4; i++) B.cyl(.5, .5, i * 9, .34, 9, '#2a2a33', { cap: i === 3 ? '#4a4a58' : '#2a2a33' }); },
  fuelpump(B, o, D, col) {
    B.box(.1, .2, 0, .8, .6, 4, '#cfc6b8');
    B.box(.22, .3, 4, .56, .4, 50, '#f4f1ea', [B.rect('front', .28, .7, .72, .7, 34, 46, '#2e3a32', { s: 0 }), B.rect('front', .3, .7, .7, .7, 40, 44, '#7fd0ff', { s: 0 }), B.rect('front', .3, .7, .7, .7, 10, 14, shade(col, -.1), { s: 0 })]);
    B.box(.2, .28, 54, .6, .44, 6, col); B.box(.78, .42, 22, .08, .12, 12, '#3b3b48');
    B.custom(.7, .4, .3, .4, 4, 30, (c, P) => { const a = P(.82, .5, 26), b = P(.9, .75, 8), d2 = P(.86, .82, 4); c.strokeStyle = '#2e2e36'; c.lineWidth = 2; c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...b, ...d2); c.stroke(); });
  },
  canopy(B, o, D, col) {
    for (const [u, v] of [[.4, .4], [4.4, .4], [.4, 3.4], [4.4, 3.4]]) B.box(u, v, 0, .22, .22, 70, '#e8e4dc');
    B.box(-.1, -.1, 70, 5.2, 4.2, 8, '#f4f1ea', [B.rect('front', -.1, 4.1, 5.1, 4.1, 71, 77, col, { s: 0 }), B.rect('right', 5.1, -.1, 5.1, 4.1, 71, 77, col, { s: 0 })], { top: '#e8e4dc' });
    for (const u of [1.2, 2.5, 3.8]) B.box(u, 1.8, 68, .5, .4, 2, '#fff6c8');
  }
});
const BENCH3 = [{ a: [.5, 1.5], p: [.4, .5], f: [0, 1], pose: 'sit' }, { a: [1.5, 1.5], p: [1.6, .5], f: [0, 1], pose: 'sit' }];
Object.assign(OBJ, {
  bardisk: { n: 'Bardisk Neon', cat: 'foretag', pr: 1600, w: 2, d: 1, b: 2, draw: 'barcounter', cols: ['#6b3f26', '#3a2a5e', '#2e2e36', '#8f2f2f'], surf: 37, d2: 'Lång bardisk med fotstång och flaskor.' },
  djbord: { n: 'DJ-bord Vega', cat: 'foretag', pr: 2400, w: 2, d: 1, b: 2, draw: 'djbooth', cols: ['#ff7eb6', '#5b6cff', '#38b28a', '#f6d04d'], el: 1, use: STAND_FRONT, it: ['dansa'], d2: 'Två skivspelare och mixer.' },
  hogtalare: { n: 'Högtalartorn Dunder', cat: 'foretag', pr: 900, w: 1, d: 1, b: 1, draw: 'speaker', cols: ['#2e2e36', '#3a2a5e', '#f4f1ea'], d2: 'Ett stort högtalartorn.' },
  dansgolv: { n: 'Dansgolv Disco', cat: 'foretag', pr: 1800, w: 2, d: 2, b: 3, draw: 'dancefloor', cols: ['#ff7eb6', '#5b6cff', '#38b28a'], walk: 1, floor: 1, use: [{ a: [1, 1], p: [1, 1], f: [0, 1], pose: 'stand' }], it: ['dansa'], d2: 'Färgglada golvplattor att dansa på.' },
  scen: { n: 'Scen Rampljus', cat: 'foretag', pr: 2200, w: 2, d: 2, b: 3, draw: 'stage', cols: ['#8a5a3b', '#3a2a5e', '#2e2e36'], walk: 1, use: [{ a: [1, 2.5], p: [1, 1.1], f: [0, 1], pose: 'stand' }], it: ['sjunga'], d2: 'Låg scen med mikrofon och högtalare.' },
  fotobas: { n: 'Fotobås Blixt', cat: 'foretag', pr: 1500, w: 1, d: 1, b: 2, draw: 'photobooth', cols: ['#5b6cff', '#ff7eb6', '#2e2e36'], d2: 'Ta roliga bilder med kompisarna.' },
  bakverksdisk: { n: 'Bakverksdisk Kanel', cat: 'foretag', pr: 1700, w: 2, d: 1, b: 2, draw: 'pastrycase', cols: ['#b5734a', '#f4f1ea', '#8a4a3b'], use: STAND_FRONT, it: ['snack'], d2: 'Glasmonter full med bullar och bakelser.' },
  kassadisk: { n: 'Kassadisk', cat: 'foretag', pr: 650, w: 1, d: 1, b: 1, draw: 'checkout', cols: ['#f4f1ea', '#c98d5a', '#2f8f83', '#3b3b48'], el: 1, d2: 'Disk med kassaapparat.' },
  cafebord: { n: 'Kafébord Runda', cat: 'foretag', pr: 260, w: 1, d: 1, b: 1, draw: 'cafetable', cols: ['#f4f1ea', '#c98d5a', '#3b3b48', '#e2553f'], surf: 20, table: 1, d2: 'Litet runt bord för fikat.' },
  menytavla: { n: 'Menytavla Krita', cat: 'foretag', pr: 180, w: 1, d: 1, b: 1, draw: 'menuboard', cols: ['#8a5a3b', '#3b3b48', '#c98d5a'], d2: 'Svart tavla med dagens meny.' },
  omkladningsskap: { n: 'Omklädningsskåp', cat: 'foretag', pr: 520, w: 1, d: 1, b: 1, draw: 'lockers', cols: ['#3fa7d6', '#9aa3b0', '#e2553f', '#5fbf6f'], use: STAND_FRONT, it: ['klader'], d2: 'Tre låsbara skåp.' },
  bastu: { n: 'Bastu Ångan', cat: 'foretag', pr: 4200, w: 2, d: 2, b: 4, draw: 'sauna', cols: ['#d9a46b', '#c98d5a', '#a8703f'], d2: 'Liten bastu med bänkar och aggregat.' },
  bibliotekshylla: { n: 'Bibliotekshylla Hög', cat: 'foretag', pr: 1100, w: 2, d: 1, b: 3, draw: 'libshelf', cols: ['#c98d5a', '#6b3f26', '#f4f1ea'], use: [{ a: [.5, 1.5], p: [.5, 1.5], f: [0, -1], pose: 'stand' }, { a: [1.5, 1.5], p: [1.5, 1.5], f: [0, -1], pose: 'stand' }], it: ['las'], d2: 'Hög och bred hylla full med böcker.' },
  receptionsdisk: { n: 'Receptionsdisk', cat: 'foretag', pr: 1400, w: 2, d: 1, b: 2, draw: 'reception', cols: ['#c98d5a', '#2f8f83', '#3fa7d6', '#e2553f', '#f6d02a'], d2: 'Disk med dator för reception och lånedisk.' },
  jordglob: { n: 'Jordglob', cat: 'foretag', pr: 340, w: 1, d: 1, b: 2, draw: 'globe', cols: ['#3fa7d6', '#5b8fd6'], d2: 'Snurra och hitta länderna.' },
  skolbank: { n: 'Skolbänk med stol', cat: 'foretag', pr: 300, w: 1, d: 1, b: 0, draw: 'schooldesk', cols: ['#c98d5a', '#f4f1ea', '#5fbf6f'], use: [{ a: [.5, 1.5], p: [.5, .78], f: [0, -1], pose: 'sit' }], it: ['laxor'], seat: 1, d2: 'Bänk och stol som i skolan.' },
  kateder: { n: 'Kateder', cat: 'foretag', pr: 800, w: 2, d: 1, b: 1, draw: 'teacherdesk', cols: ['#a8703f', '#6b3f26', '#f4f1ea'], surf: 25, d2: 'Lärarens stora skrivbord.' },
  skoltavla: { n: 'Griffeltavla', cat: 'foretag', pr: 450, w: 2, d: 1, b: 1, draw: 'blackboard', cols: ['#2f5a3f', '#2e3a4a', '#f4f4f6'], d2: 'Tavla på ben – skriv med krita.' },
  arkivskap: { n: 'Arkivskåp', cat: 'foretag', pr: 380, w: 1, d: 1, b: 0, draw: 'filecab', cols: ['#9aa3b0', '#3b4f8a', '#f4f1ea'], d2: 'Tre lådor med pärmar och papper.' },
  kontorsbord: { n: 'Kontorsskrivbord', cat: 'foretag', pr: 1200, w: 2, d: 1, b: 1, draw: 'officedesk', cols: ['#f4f1ea', '#c98d5a', '#3b3b48'], el: 1, use: [{ a: [1, 1.6], p: [1, .8], f: [0, -1], pose: 'sit' }], it: ['jobb_sok', 'surfa'], seat: 1, d2: 'Skrivbord med skärm och kontorsstol.' },
  arrestcell: { n: 'Arrestcell', cat: 'foretag', pr: 3000, w: 2, d: 2, b: 0, draw: 'cell', cols: ['#6b6b78', '#3b3b48'], d2: 'Galler och en hård brits.' },
  sjukhussang: { n: 'Sjukhussäng', cat: 'foretag', pr: 1900, w: 1, d: 2, b: 2, draw: 'hospbed', cols: ['#7fd3c9', '#bfe8f7', '#ffc4d8'], use: [{ a: [1.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['tupplur'], d2: 'Ställbar säng med räcken.' },
  brits: { n: 'Undersökningsbrits', cat: 'foretag', pr: 1300, w: 1, d: 2, b: 1, draw: 'examtable', cols: ['#2f8f83', '#3fa7d6', '#3b3b48'], d2: 'Brits med papper för läkarbesök.' },
  vantbank: { n: 'Väntbänk', cat: 'foretag', pr: 600, w: 2, d: 1, b: 1, draw: 'waitbench', cols: ['#3fa7d6', '#e2553f', '#2f8f83', '#3b3b48'], use: BENCH3, it: ['sitta'], seat: 1, d2: 'Tre stolar i rad.' },
  droppstall: { n: 'Droppställning', cat: 'foretag', pr: 420, w: 1, d: 1, b: 0, draw: 'ivstand', cols: ['#bfe8f7', '#f4f1ea'], d2: 'Ställning med droppåse.' },
  skarmvagg: { n: 'Skärmvägg', cat: 'foretag', pr: 300, w: 1, d: 1, b: 1, draw: 'screen', cols: ['#bfe8f7', '#c6d8b0', '#ffc4d8'], d2: 'Draperi på hjul.' },
  varuautomat: { n: 'Varuautomat', cat: 'foretag', pr: 1500, w: 1, d: 1, b: 1, draw: 'vending', cols: ['#e2553f', '#3fa7d6', '#2e2e36'], el: 1, use: STAND_FRONT, it: ['snack'], d2: 'Godis och dricka för några kronor.' },
  varuhylla: { n: 'Varuhylla', cat: 'foretag', pr: 700, w: 2, d: 1, b: 1, draw: 'shopshelf', goods: 'mix', cols: ['#f4f1ea', '#c98d5a', '#9aa3b0'], d2: 'Hylla full med varor.' },
  brodhylla: { n: 'Brödhylla', cat: 'foretag', pr: 700, w: 2, d: 1, b: 1, draw: 'shopshelf', goods: 'brod', cols: ['#c98d5a', '#f4f1ea', '#8a5a3b'], d2: 'Nybakat bröd i rader.' },
  leksakshylla: { n: 'Leksakshylla', cat: 'foretag', pr: 700, w: 2, d: 1, b: 1, draw: 'shopshelf', goods: 'leksak', cols: ['#fff0b8', '#3fa7d6', '#f4f1ea'], d2: 'Bilar, bollar och nallar.' },
  spelhylla: { n: 'Spelhylla', cat: 'foretag', pr: 700, w: 2, d: 1, b: 1, draw: 'shopshelf', goods: 'spel', cols: ['#2e2e36', '#cfe0ff', '#f4f1ea'], d2: 'Nya tv-spel i rader.' },
  bokhylla_butik: { n: 'Butikshylla Böcker', cat: 'foretag', pr: 700, w: 2, d: 1, b: 2, draw: 'shopshelf', goods: 'bok', cols: ['#efe2c6', '#8a4a3b', '#f4f1ea'], use: [{ a: [1, 1.5], p: [1, 1.5], f: [0, -1], pose: 'stand' }], it: ['las'], d2: 'Butikshylla med nya böcker.' },
  kylmonter: { n: 'Kylmonter', cat: 'foretag', pr: 1900, w: 2, d: 1, b: 1, draw: 'fridgecase', cols: ['#3fa7d6', '#e2553f', '#5fbf6f'], el: 1, use: STAND_FRONT, it: ['snack'], d2: 'Glasdörrar och kall dricka.' },
  kladstall: { n: 'Klädställning', cat: 'foretag', pr: 450, w: 2, d: 1, b: 1, draw: 'clothesrack', cols: ['#a05bd6', '#ff7eb6', '#e2553f'], use: STAND_FRONT, it: ['klader'], d2: 'Kläder på galgar.' },
  glassdisk: { n: 'Glassdisk Strut', cat: 'foretag', pr: 2100, w: 2, d: 1, b: 2, draw: 'icecase', cols: ['#ff7eb6', '#3fa7d6', '#f6d04d'], el: 1, use: STAND_FRONT, it: ['snack'], d2: 'Frysdisk med sex sorters glass.' },
  blomsterhylla: { n: 'Blomstertrappa', cat: 'foretag', pr: 620, w: 2, d: 1, b: 3, draw: 'flowerstand', cols: ['#8a5a3b', '#f4f1ea', '#5fbf6f'], d2: 'Trappa med krukor och blommor.' },
  frisorstol: { n: 'Frisörstol', cat: 'foretag', pr: 1100, w: 1, d: 1, b: 2, draw: 'salonchair', cols: ['#2e2e36', '#e2553f', '#2f8f83'], use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, -1], pose: 'sit' }], it: ['sitta'], seat: 1, d2: 'Snurrstol som hos frisören.' },
  arbetsbank: { n: 'Arbetsbänk', cat: 'foretag', pr: 800, w: 2, d: 1, b: 1, draw: 'workbench', cols: ['#c98d5a', '#a8703f', '#6b6b78'], surf: 28, d2: 'Bänk med verktygstavla och skruvstäd.' },
  dackstapel: { n: 'Däckstapel', cat: 'foretag', pr: 200, w: 1, d: 1, b: 0, draw: 'tires', cols: ['#2a2a33'], d2: 'Fyra däck på hög.' },
  bensinpump: { n: 'Bensinpump', cat: 'foretag', pr: 2600, w: 1, d: 1, b: 2, draw: 'fuelpump', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d02a'], use: STAND_FRONT, d2: 'Pump med slang, display och kortläsare.' },
  macktak: { n: 'Macktak', cat: 'foretag', pr: 5200, w: 5, d: 4, b: 3, draw: 'canopy', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#2e2e36'], walk: 1, d2: 'Högt tak på pelare över pumparna, med lampor under.' }
});

// ---- garagemöbler (kategori "Garage") ---------------------------------------------------------------
CAT.push(['garage', 'Garage', '🔧']);
// en ring av små lådor: hjul och korgar blir riktiga i både 2D och 3D
function bldRing(B, uc, vc, zc, r, col, n, vert) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, cu = uc + Math.cos(a) * r;
    if (vert) B.box(cu - .025, vc - .025, zc + Math.sin(a) * r * 45 - 1.2, .05, .05, 2.4, col, [], { noStroke: 1 });
    else B.box(cu - .025, vc + Math.sin(a) * r - .025, zc, .05, .05, 1.4, col, [], { noStroke: 1 });
  }
}
Object.assign(DRAW, {
  bike(B, o, D, col) {
    const v = .47, K = '#2a2a33';
    bldRing(B, .25, v, 9, .19, K, 26, 1); bldRing(B, .77, v, 9, .19, K, 26, 1);
    B.box(.23, v - .02, 8, .06, .06, 2, '#9aa3b0'); B.box(.75, v - .02, 8, .06, .06, 2, '#9aa3b0');
    B.box(.25, v - .02, 9, .2, .04, 2, col); B.box(.4, v - .02, 9, .05, .04, 17, col);
    B.box(.4, v - .025, 24, .34, .05, 3, col); B.box(.45, v - .02, 11, .27, .04, 2.5, col, [], { top: col });
    B.box(.72, v - .02, 9, .05, .04, 22, col); B.box(.7, v - .2, 30, .06, .4, 2, K);
    B.box(.33, v - .05, 27, .16, .1, 2.5, K); B.box(.5, v - .02, 0, .03, .03, 9, '#9aa3b0');
  },
  storeshelf(B, o, D, col) {
    for (const [u, v] of [[.05, .1], [1.9, .1], [.05, .82], [1.9, .82]]) B.box(u, v, 0, .05, .05, 62, col);
    for (const z of [4, 24, 44]) B.box(.05, .1, z, 1.9, .77, 2, shade(col, -.1));
    const BX = ['#c98d5a', '#b5734a', '#e0b25a', '#5fbf6f', '#3fa7d6', '#d8cfc0'];
    [4, 24, 44].forEach((z, row) => { let u = .12; for (let i = 0; i < 4 && u < 1.8; i++) { const w = .3 + hash(o.id + row, i) * .25, h = 9 + hash(i, row + 3) * 8; B.box(u, .2, z + 2, Math.min(w, 1.88 - u), .55, h, BX[(row * 3 + i + (o.id & 3)) % BX.length]); u += w + .06; } });
  },
  chestfreezer(B, o, D, col) {
    B.box(.08, .15, 0, 1.84, .72, 3, '#3b3b48');
    B.box(.08, .15, 3, 1.84, .72, 27, col, [B.rect('front', .3, .87, .5, .87, 22, 25, '#5fbf6f', { s: 0 })], { top: shade(col, .04) });
    B.box(.7, .84, 26, .6, .06, 2, '#9aa3b0');
  },
  hoop(B, o, D, col) {
    B.box(.45, .08, 0, .1, .1, 82, '#3b3b48'); B.box(.47, .14, 70, .06, .2, 2, '#3b3b48');
    B.box(.1, .3, 64, .8, .05, 28, '#f4f1ea', [B.rect('front', .35, .35, .65, .35, 70, 82, '#f4f1ea', { s: col, lw: 2 })]);
    bldRing(B, .5, .53, 68, .16, col, 18, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.box(.5 + Math.cos(a) * .12 - .01, .53 + Math.sin(a) * .12 - .01, 58, .02, .02, 10, '#f4f1ea', [], { noStroke: 1 }); }
    B.ball(.7, .85, 0, .1, '#f2a541');
  }
});
Object.assign(OBJ, {
  cykel: { n: 'Cykel Trampa', cat: 'garage', pr: 900, w: 1, d: 1, b: 1, draw: 'bike', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d04d', '#3b3b48'], d2: 'En pigg cykel med pakethållare.' },
  forradshylla: { n: 'Förrådshylla Lagret', cat: 'garage', pr: 350, w: 2, d: 1, b: 0, draw: 'storeshelf', cols: ['#9aa3b0', '#3b3b48', '#f4f1ea'], d2: 'Metallhylla full med kartonger.' },
  frysbox: { n: 'Frysbox Polar', cat: 'garage', pr: 750, w: 2, d: 1, b: 0, draw: 'chestfreezer', cols: ['#f4f1ea', '#cfd6e0'], el: 1, surf: 30, use: STAND_FRONT, it: ['snack'], d2: 'Plats för glass och mammas köttbullar.' },
  basketkorg: { n: 'Basketkorg Swish', cat: 'garage', pr: 450, w: 1, d: 1, b: 1, draw: 'hoop', cols: ['#e2553f', '#f2a541', '#3fa7d6'], use: [{ a: [.5, 1.6], p: [.5, 1.5], f: [0, -1], pose: 'stand' }], it: ['kasta_basket'], d2: 'Korg på stolpe. Perfekt på uppfarten.' }
});
Object.assign(IT, {
  kasta_basket: { n: 'Kasta basket', e: '🏀', eff: { noje: .9, energi: -.1, hygien: -.06 }, skill: 'fitness', sk: .6, dur: 30, auto: 1, anim: 'jump', minStage: 'barn', traits: [['aktiv', 2], ['lat', .5]] }
});

// ---- budgethusets saker (Granvägen 4): fasaden, gården och miljöhuset ---------------------------------
// fasadföremål sitter på väggen: o.zb = höjd över marken, o.bg = fasadens färg, o.off = trasig lampa
Object.assign(OBJ, {
  balkong: { n: 'Balkong', cat: 'ute', pr: 0, w: 2, d: 1, b: 1, draw: 'balcony', nobuy: 1, cols: ['#7f97a8', '#a8826a', '#8f9f7a', '#b9b5ad'], d2: 'Liten balkong med plåträcke.' },
  entretak: { n: 'Entrétak med lampa', cat: 'ute', pr: 0, w: 2, d: 1, b: 1, draw: 'porch', nobuy: 1, cols: ['#a9a59d'], d2: 'Betongtak över porten och en lampa.' },
  husnummer: { n: 'Husnummer', cat: 'skylt', pr: 0, w: 1, d: 1, b: 1, draw: 'housenr', nobuy: 1, sign: 1, txt: '4A', cols: ['#2f5a8a'], d2: 'Blå skylt med husnumret.' },
  klotter: { n: 'Klotter', cat: 'ute', pr: 0, w: 2, d: 1, b: 1, draw: 'graffiti', nobuy: 1, cols: ['#ff5fa2', '#3fd6c8', '#f6d02a', '#8f6bff'], d2: 'Sprayat på väggen en natt.' },
  fasadflack: { n: 'Fläckar på fasaden', cat: 'ute', pr: 0, w: 1, d: 1, b: 1, draw: 'stain', nobuy: 1, cols: ['#3b3b48'], d2: 'Regnränder under fönstret.' },
  vagglampa: { n: 'Vägglampa', cat: 'ute', pr: 0, w: 1, d: 1, b: 1, draw: 'walllamp', nobuy: 1, cols: ['#3b3b48'], d2: 'Lampa på väggen.' },
  miljohus: { n: 'Miljöhus', cat: 'ute', pr: 2400, w: 3, d: 2, b: 3, draw: 'binshed', cols: ['#8a6a4a', '#6b7a6a', '#9a8a78'], d2: 'Soptunnor och återvinning under tak.' },
  cykelstall: { n: 'Cykelställ', cat: 'ute', pr: 450, w: 3, d: 1, b: 1, draw: 'bikerack', cols: ['#9aa3b0', '#3b3b48'], d2: 'Ställ för fem cyklar.' }
});
OBJ.entretak.glow = [70, 80, '255,225,150', 'lamp'];
OBJ.vagglampa.glow = [60, 60, '255,225,150', 'lamp'];
Object.assign(DRAW, {
  balcony(B, o, D, col) {
    const z = o.zb || 0, rail = '#8a8f96';
    B.box(0, 0, z - 4, 2, .9, 4, '#b9b5ad', [], { top: '#c9c5bd' });
    B.box(0, 0, z, .05, .86, 20, col); B.box(1.95, 0, z, .05, .86, 20, col);
    B.box(.05, .84, z, 1.9, .05, 20, col, [0, 1, 2, 3, 4, 5, 6, 7].map(i => B.rect('front', .2 + i * .22, .89, .2 + i * .22, .89, z + 2, z + 18, shade(col, -.18), { lw: 1 })));
    B.box(-.02, .82, z + 20, 2.04, .1, 2, rail);
    // lite bråte: en plaststol eller ett torkställ
    if (o.c % 2) { B.box(1.35, .3, z, .32, .3, 8, '#f4f1ea'); B.box(1.35, .3, z + 8, .32, .06, 10, '#f4f1ea'); }
    else { B.box(.3, .35, z, .04, .04, 16, rail); B.box(1, .35, z, .04, .04, 16, rail); B.box(.3, .35, z + 16, .74, .04, 1, rail); B.box(.4, .36, z + 9, .2, .02, 7, '#ff7eb6', [], { noStroke: 1 }); B.box(.68, .36, z + 10, .22, .02, 6, '#3fa7d6', [], { noStroke: 1 }); }
  },
  porch(B, o, D, col) {
    const on = glow() && !o.off;
    B.box(0, 0, 66, 2, .8, 4, col, [], { top: shade(col, .08) });
    B.box(.9, .02, 72, .2, .08, 9, '#3b3b48');
    B.ball(1, .14, 73, .07, on ? '#ffe9a8' : o.off ? '#5b5b66' : '#f4f1ea');
  },
  housenr(B, o, D, col) {
    const z = o.zb || 72, bg = o.bg2 || col;
    B.box(.15, 0, z, .7, .05, 12, bg, [signFace(B, o, D, .17, .83, .05, z, z + 12, bg, '#fff')]);
  },
  graffiti(B, o, D, col) {
    const z = o.zb || 4, bg = o.bg || '#b8b4ac', tags = ['KAOS', 'BRRA', 'ZAP!', 'YO 4B', 'NOVA'], t = o.txt || tags[o.c % tags.length];
    B.box(0, 0, z, 2, .02, 22, bg, [{ f: 'front', fn: (c, P) => {
      const [x0, y0] = P(.1, .02, z + 3), [x1, y1] = P(1.9, .02, z + 3), [, yt] = P(.1, .02, z + 19), mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + (yt - y0) / 2;
      const ang = Math.atan2(y1 - y0, x1 - x0), wpx = Math.hypot(x1 - x0, y1 - y0), fs = Math.min(Math.abs(yt - y0) * .9, wpx / t.length * 1.5);
      c.save(); c.translate(mx, my); c.rotate(ang); c.transform(1, 0, -.25, 1, 0, 0);
      c.font = `900 ${fs}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = fs * .28; c.strokeStyle = '#2a2a33'; c.strokeText(t, 0, 0); c.lineWidth = fs * .1; c.strokeStyle = '#fff'; c.strokeText(t, 0, 0);
      c.fillStyle = col; c.fillText(t, 0, 0); c.restore();
    } }], { noStroke: 1, left: shade(bg, -.06) });
  },
  stain(B, o, D, col) {
    const z = o.zb || 0, bg = o.bg || '#b8b4ac';
    B.box(0, 0, z, 1, .02, 26, bg, [{ f: 'front', fn: (c, P) => {
      c.save(); c.globalAlpha = .16; c.fillStyle = col;
      for (let i = 0; i < 4; i++) { const u = .15 + i * .2 + (o.c * .07 + i * .13) % .1, L = 12 + (i * 7 + o.c * 5) % 13; c.beginPath(); const a = P(u, .02, z + 26), b = P(u + .09, .02, z + 26), e = P(u + .06, .02, z + 26 - L), f = P(u + .02, .02, z + 26 - L * .8); c.moveTo(...a); c.lineTo(...b); c.lineTo(...e); c.lineTo(...f); c.closePath(); c.fill(); }
      c.restore();
    } }], { noStroke: 1, left: shade(bg, -.06) });
  },
  walllamp(B, o, D, col) {
    const z = o.zb || 58, on = glow() && !o.off;
    B.box(.42, 0, z, .16, .06, 8, col); B.box(.44, .06, z + 1, .12, .14, 3, col); B.ball(.5, .16, z - 3, .06, on ? '#ffe9a8' : o.off ? '#5b5b66' : '#f4f1ea');
  },
  binshed(B, o, D, col) {
    B.box(0, 0, 0, 3, .1, 40, col); B.box(0, .1, 0, .1, 1.8, 40, col); B.box(2.9, .1, 0, .1, 1.8, 40, col);
    B.box(-.05, -.05, 40, 3.1, 2, 3, '#5b5b66', [], { top: '#6b6b78' });
    const bins = [['#3f7a4a', '#2f5a3a'], ['#3f7a4a', '#2f5a3a'], ['#6b6b78', '#4a4a56'], ['#3b6fa8', '#2a5080']];
    bins.forEach(([a, t], i) => { B.box(.18 + i * .68, .3, 0, .58, .8, 24, a, [], { top: t }); B.box(.18 + i * .68, 1.05, 22, .58, .06, 4, t); });
    B.box(.25, 1.35, 0, .45, .35, 9, '#3b3b48'); B.box(2.2, 1.3, 0, .5, .45, 7, '#c9a27a'); B.box(2.3, 1.4, 7, .35, .3, 5, '#b5865a');
    B.box(0, 1.85, 0, .1, .1, 40, shade(col, -.15)); B.box(2.9, 1.85, 0, .1, .1, 40, shade(col, -.15));
  },
  bikerack(B, o, D, col) {
    B.box(.1, .44, 0, 2.8, .12, 3, col);
    for (let i = 0; i < 5; i++) { const u = .3 + i * .56; B.box(u, .46, 3, .04, .08, 13, col); B.box(u + .22, .46, 3, .04, .08, 13, col); B.box(u, .46, 16, .26, .08, 2, col); }
  }
});

// trapphusets saker: trapplopp (två halvtrappor med vilplan, går upp en våning), räcke på översta våningen,
// lägenhetsdörr med namnskylt och nummer, postboxar och anslagstavla
Object.assign(OBJ, {
  trapplopp: { n: 'Trapplopp i betong', cat: 'ute', pr: 0, w: 2.4, d: 4, b: 0, draw: 'stairwell', nobuy: 1, cols: ['#b9b5ad'], d2: 'Två halvtrappor med vilplan emellan. Går upp en våning.',
    climb: [[.6, 4.35, 0], [.6, 4, 0], [.6, 1, .5], [.6, .5, .5], [1.8, .5, .5], [1.8, 1, .5], [1.8, 4, 1], [1.8, 4.35, 1]] },
  trappracke: { n: 'Trappräcke', cat: 'ute', pr: 0, w: 2.4, d: 4, b: 0, draw: 'stairtop', nobuy: 1, cols: ['#8a8f96'], d2: 'Räcke runt trappan på översta våningen.' },
  lghdorr: { n: 'Lägenhetsdörr', cat: 'ute', pr: 0, w: 1, d: 1, b: 0, draw: 'aptdoor', nobuy: 1, walk: 1, cols: ['#8a6a4a', '#6b7a8a', '#a8826a', '#7d6a55'], use: [{ a: [.5, .9], p: [.5, .9], f: [0, -1], pose: 'stand' }], d2: 'Dörr med namnskylt, nummer och titthål.' },
  postfack: { n: 'Postboxar', cat: 'ute', pr: 0, w: 1, d: 1, b: 0, draw: 'mailboxes', nobuy: 1, cols: ['#9aa3b0'], use: [{ a: [.5, 1.1], p: [.5, 1.1], f: [0, -1], pose: 'stand' }], d2: 'En postbox för varje lägenhet.' },
  namntavla: { n: 'Namntavla', cat: 'ute', pr: 0, w: 1, d: 1, b: 0, draw: 'nameboard', nobuy: 1, cols: ['#1f2a36'], use: [{ a: [.5, 1.1], p: [.5, 1.1], f: [0, -1], pose: 'stand' }], d2: 'Vilka som bor i trapphuset, våning för våning.' },
  anslagstavla: { n: 'Anslagstavla', cat: 'ute', pr: 0, w: 1, d: 1, b: 0, draw: 'noticeboard', nobuy: 1, cols: ['#b5865a'], use: [{ a: [.5, 1.1], p: [.5, 1.1], f: [0, -1], pose: 'stand' }], d2: 'Lappar om tvättstugan, städdagen och en borttappad katt.' }
});
Object.assign(DRAW, {
  stairwell(B, o, D, col) {
    const H = WALL_H, n = 6, sd = 3 / n, dk = shade(col, -.2);
    for (let k = 0; k < n; k++) {
      const z1 = (k + 1) * H / 2 / n;
      B.box(.1, 4 - (k + 1) * sd, 0, 1.05, sd, z1, col, [B.rect('front', .1, 4 - k * sd, 1.15, 4 - k * sd, z1 - H / 2 / n + 1, z1 - 1, dk)], { top: shade(col, .1) });
      B.box(1.25, 1 + k * sd, 0, 1.05, sd, H / 2 + z1, col, [], { top: shade(col, .1) });
    }
    B.box(.1, 0, 0, 2.2, 1, H / 2, col, [], { top: shade(col, .14) });                 // vilplanet
    B.box(1.15, 1, 0, .1, 3, H / 2 + 6, shade(col, -.08));                               // mellanväggen
    B.box(1.13, 1, H / 2 + 6, .14, 3, 3, '#8a8f96');                                    // ledstång
  },
  stairtop(B, o, D, col) {
    if (!B.group) B.box(.1, 0, 0, 2.2, 4, 1, '#7a766f', [0, 1, 2, 3, 4, 5].map(k => B.rect('top', .12, .6 + k * .55, 2.28, .6 + k * .55, 1, 1, '#5f5b55', { lw: 1 })), { noStroke: 1 });
    B.box(.1, 3.95, 0, 1.15, .06, 30, col); B.box(1.15, 0, 0, .06, 4, 30, col); B.box(.1, 0, 0, 2.2, .06, 30, col); B.box(.1, 0, 0, .06, 4, 30, col);
  },
  aptdoor(B, o, D, col) {
    const td = !!B.group;     // 3D: dörrbladet med skylt. 2D (uppskuret): dörrmatta med numret framför dörren
    if (td) {
      const nm = o.name || '', nr = o.txt || '';
      B.box(.06, 0, 0, .88, .05, 62, col, [{ f: 'front', fn: (c, P) => {
        const [x, y] = P(.5, .05, 47), [xa] = P(.25, .05, 47), [xb] = P(.75, .05, 47), wpx = Math.abs(xb - xa);
        c.fillStyle = '#f4f1ea'; c.fillRect(x - wpx / 2, y - 3, wpx, 6); c.fillStyle = '#2a2a33'; c.font = '800 4px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm.toUpperCase(), x, y + .3, wpx - 1);
        const [nx, ny] = P(.5, .05, 56); c.font = '800 5px Nunito, sans-serif'; c.fillStyle = '#e8b931'; c.fillText(nr, nx, ny);
        const [hx, hy] = P(.5, .05, 40); c.beginPath(); c.arc(hx, hy, .9, 0, 7); c.fillStyle = '#2a2a33'; c.fill();
      } }]);
      B.box(.78, .05, 28, .1, .04, 3, '#d8d4c4');
    } else {
      B.box(.12, .2, 0, .76, .44, 1.5, '#6b5a4a', [{ f: 'top', fn: (c, P) => { const [x, y] = P(.5, .42, 1.5); c.fillStyle = '#e8d9b8'; c.font = '800 7px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.txt || '', x, y); } }], { top: '#7a6a58' });
    }
  },
  mailboxes(B, o, D, col) {
    const N = o.names;   // namnen på postboxarna: en rad per våning, vänster och höger lägenhet
    const lab = N ? [{ f: 'front', fn: (c, P) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 2.4px Nunito, sans-serif';
      N.forEach((row, r) => row.forEach((n, k) => { const [x, y] = P(.3 + k * .42, .3, 23.5 + r * 16), [xa] = P(.12 + k * .42, .3, 23), [xb] = P(.48 + k * .42, .3, 23); c.fillStyle = '#f4f1ea'; c.fillRect(x - Math.abs(xb - xa) / 2, y - 1.6, Math.abs(xb - xa), 3.2); c.fillStyle = '#2a2a33'; c.fillText((n || '').toUpperCase(), x, y + .1, Math.abs(xb - xa) - .5); })); } }] : [];
    B.box(.05, 0, 0, .9, .3, 64, col, [...[0, 1, 2].flatMap(r => [0, 1].map(k => B.rect('front', .1 + k * .42, .3, .5 + k * .42, .3, 14 + r * 16, 26 + r * 16, shade(col, -.15), { lw: 1 }))), B.rect('front', .1, .3, .9, .3, 52, 60, '#2f5a8a'), ...lab], { top: shade(col, .1) });
  },
  nameboard(B, o, D, col) {
    const L = o.names || [];
    B.box(.1, 0, 30, .8, .06, 30, col, [{ f: 'front', fn: (c, P) => {
      const [xa] = P(.16, .06, 50), [xb] = P(.84, .06, 50), w = Math.abs(xb - xa);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const [hx, hy] = P(.5, .06, 57); c.fillStyle = '#e8b931'; c.font = '800 3px Nunito, sans-serif'; c.fillText(o.ent ? 'TRAPPHUS ' + o.ent : 'BOENDE', hx, hy, w);
      L.forEach(([nr, n], k) => { const [x, y] = P(.5, .06, 53 - k * 3.4); c.fillStyle = n ? '#f4f1ea' : '#8a95a3'; c.font = '700 2.6px Nunito, sans-serif'; c.fillText(`${nr}  ${(n || '–').toUpperCase()}`, x, y, w); });
    } }], { top: shade(col, .12) });
    B.box(.08, 0, 29, .84, .08, 1.5, '#8a8f96');
  },
  noticeboard(B, o, D, col) {
    B.box(.12, .02, 0, .05, .05, 34, '#5b5b66'); B.box(.83, .02, 0, .05, .05, 34, '#5b5b66');
    const notes = [['#fff', .16, 44, .26, 12], ['#f6e58d', .46, 50, .2, 9], ['#bfe8f7', .7, 42, .16, 10], ['#ffd1dc', .3, 36, .22, 7], ['#fff', .6, 34, .18, 7]];
    B.box(.05, 0, 32, .9, .08, 30, col, notes.map(([c2, u, z, w, h]) => B.rect('front', u, .08, u + w, .08, z, z + h, c2, { lw: .8 })), { top: shade(col, .12) });
  }
});

// ============================================================================================
// 2. Byggnaderna som data
// ============================================================================================
// def = { id, ref, x, y, w, d, H, ext, rooms:[{u0,v0,u1,v1,floor,paint}], parts:[{ax,c,a0,a1,doors}],
//         doors:[{side,at,hw,glass}], win:{w,step,z0,z1}, objs:[[t,u,v,r]], objs2, floors, sign, roof, lit, seed,
//         yard:[[t,u,v,r,c,extra]], ground:[[u0,v0,u1,v1,kind]], walls, wins:[{side,at,hw,fl}], dcol, winAt(side,u,fl) }
// yard = föremål utomhus (träd, bänkar, skyltar …) som alltid syns, även när huset är stängt.
// ground = markytor (grus, sand, plattor, trall …). walls: false = ett område utan hus (park, torg, skog).
// u/v är lokala rutor från byggnadens hörn (x, y). Framsidan (gatan) är +v (söder).
const BLD_WIN = { w: .9, step: 1.6, z0: 26, z1: 60 };
function bldMake(o) {
  const d = Object.assign({ H: WALL_H, floors: 1, win: BLD_WIN, parts: [], doors: [], objs: [], objs2: [], yard: [], ground: [], seed: 1 }, o);
  // familjens hus med övervåningar (def.up) blir en byggnad med flera våningar i stan
  if (o.up && o.up.length && o.floors == null) { d.floors = 1 + o.up.length; if (!o.objs2) d.objs2 = (o.up[0].objs || []).filter(([t]) => OBJ[t] && !OBJ[t].lift); }
  if (d.walls === false) { d.rooms = d.rooms || []; return d; }
  if (!d.rooms) d.rooms = [{ u0: 0, v0: 0, u1: d.w, v1: d.d, floor: d.floor || '#c99a6b', paint: d.paint || '#f4f1ea' }];
  for (const r of d.rooms) { r.floor = r.floor || d.floor || '#c99a6b'; r.paint = r.paint || d.paint || '#f4f1ea'; }
  // urtagen är inte hus: klipp bort dem ur rummen (ett rum kan bli flera rektanglar)
  d.rooms = bldMinus(d.rooms, d.cuts || []);
  return d;
}
// rektanglar {u0, v0, u1, v1} minus urtag [[u0, v0, u1, v1]] (ett rum kan bli flera rektanglar)
function bldMinus(rects, cuts) {
  for (const [a0, b0, a1, b1] of cuts) rects = rects.flatMap(r => {
    if (r.u1 <= a0 || r.u0 >= a1 || r.v1 <= b0 || r.v0 >= b1) return [r];
    const out = [], q = (u0, v0, u1, v1) => { if (u1 - u0 > 1e-6 && v1 - v0 > 1e-6) out.push({ ...r, u0, v0, u1, v1 }); };
    q(r.u0, r.v0, r.u1, Math.max(r.v0, b0)); q(r.u0, Math.min(r.v1, b1), r.u1, r.v1);
    const v0 = Math.max(r.v0, b0), v1 = Math.min(r.v1, b1); q(r.u0, v0, Math.max(r.u0, a0), v1); q(Math.min(r.u1, a1), v0, r.u1, v1);
    return out;
  });
  return rects;
}
// rummet vid (u, v). Ett rum med fl finns bara på den våningen (lägenheter med egna tapeter och golv per våning)
const bldRoom = (B, u, v, fl) => { for (let i = B.rooms.length - 1; i >= 0; i--) { const r = B.rooms[i]; if (r.fl != null && fl != null && r.fl !== fl) continue; if (u >= r.u0 && u < r.u1 && v >= r.v0 && v < r.v1) return r; } return B.rooms[0]; };
const bldRoomsOn = (B, fl) => B.rooms.filter(r => r.fl == null || r.fl === fl);
// husets form: rektangeln minus urtagen (cuts: [[u0,v0,u1,v1]] i lokala rutor). Ger delrektanglar (pieces, för tak och grund)
// och ytterväggarnas sträckor med utåtriktning (n, s, w, e). Utan urtag: hela rektangeln och fyra sidor.
function bldShape(B) {
  if (B._shape) return B._shape;
  const { w, d } = B, cuts = (B.cuts || []).map(([a, b, c2, e]) => [Math.max(0, a), Math.max(0, b), Math.min(w, c2), Math.min(d, e)]).filter(([a, b, c2, e]) => c2 > a && e > b);
  if (!cuts.length) return (B._shape = { pieces: [{ u0: 0, v0: 0, u1: w, v1: d }], segs: [{ ax: 'x', c: 0, a0: 0, a1: w, side: 'n' }, { ax: 'x', c: d, a0: 0, a1: w, side: 's' }, { ax: 'y', c: 0, a0: 0, a1: d, side: 'w' }, { ax: 'y', c: w, a0: 0, a1: d, side: 'e' }] });
  const xs = [...new Set([0, w, ...cuts.flatMap(q => [q[0], q[2]])])].sort((a, b) => a - b), ys = [...new Set([0, d, ...cuts.flatMap(q => [q[1], q[3]])])].sort((a, b) => a - b);
  const nx = xs.length - 1, ny = ys.length - 1;
  const ins = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= ny) return false; const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; return !cuts.some(([a, b, c2, e]) => cx > a && cx < c2 && cy > b && cy < e); };
  // kanterna mellan inne och ute, sammanslagna till sträckor
  const raw = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!ins(i, j)) continue;
    if (!ins(i, j - 1)) raw.push({ ax: 'x', c: ys[j], a0: xs[i], a1: xs[i + 1], side: 'n' });
    if (!ins(i, j + 1)) raw.push({ ax: 'x', c: ys[j + 1], a0: xs[i], a1: xs[i + 1], side: 's' });
    if (!ins(i - 1, j)) raw.push({ ax: 'y', c: xs[i], a0: ys[j], a1: ys[j + 1], side: 'w' });
    if (!ins(i + 1, j)) raw.push({ ax: 'y', c: xs[i + 1], a0: ys[j], a1: ys[j + 1], side: 'e' });
  }
  const segs = [];
  for (const side of ['n', 's', 'w', 'e']) {
    const L = raw.filter(r => r.side === side).sort((a, b) => a.c - b.c || a.a0 - b.a0);
    for (const r of L) { const last = segs[segs.length - 1]; if (last && last.side === side && last.c === r.c && Math.abs(last.a1 - r.a0) < 1e-6) last.a1 = r.a1; else segs.push({ ...r }); }
  }
  // delrektanglar: rader av celler slås ihop på bredden och sedan nedåt
  const used = new Set(), pieces = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!ins(i, j) || used.has(i + ',' + j)) continue;
    let i1 = i; while (ins(i1 + 1, j) && !used.has(i1 + 1 + ',' + j)) i1++;
    let j1 = j; while (true) { let ok = true; for (let k = i; k <= i1; k++) if (!ins(k, j1 + 1) || used.has(k + ',' + (j1 + 1))) ok = false; if (!ok) break; j1++; }
    for (let b = j; b <= j1; b++) for (let a = i; a <= i1; a++) used.add(a + ',' + b);
    pieces.push({ u0: xs[i], v0: ys[j], u1: xs[i1 + 1], v1: ys[j1 + 1] });
  }
  return (B._shape = { pieces, segs, cuts });
}
// alla väggar i världskoordinater: { ax, c, a0, a1, side, holes:[[b0,b1,z0,z1,kind]] }
// Dörrar och fönster: side + at (från husets hörn längs sidan) och, för hus med urtag, c (vilken vägg på den sidan; annars den yttersta).
function bldWalls(B) {
  if (B._walls) return B._walls;
  if (B.walls === false) return (B._walls = []);
  const { x, y, w, d } = B, out = [], win = B.win, segs = bldShape(B).segs;
  const onSeg = (q, sg) => q.side === sg.side && q.at > sg.a0 - 1e-6 && q.at < sg.a1 + 1e-6 && (q.c != null ? Math.abs(q.c - sg.c) < .01 : segs.filter(o => o.side === sg.side && q.at > o.a0 - 1e-6 && q.at < o.a1 + 1e-6).every(o => sg.side === 'n' || sg.side === 'w' ? o.c >= sg.c : o.c <= sg.c));
  for (const sg of segs) {
    const { ax, side } = sg, c = (ax === 'x' ? y : x) + sg.c, base = ax === 'x' ? x : y, a0 = base + sg.a0, a1 = base + sg.a1, L = sg.a1 - sg.a0;
    const holes = [], drs = B.doors.filter(q => onSeg(q, sg));
    const js = B.parts.filter(p => p.ax !== ax && p.c > sg.a0 + .01 && p.c < sg.a1 - .01 && (Math.abs(p.a0 - sg.c) < .01 || Math.abs(p.a1 - sg.c) < .01)).map(p => p.c - sg.a0);
    for (const q of drs) holes.push([base + q.at - q.hw, base + q.at + q.hw, 0, q.port ? (q.z1 || 46) : q.glass ? 66 : 62, q.port ? 'port' : q.glass ? 'glass' : 'door']);
    if (B.wins) { for (const q of B.wins) if (onSeg(q, sg)) for (let fl = 0; fl < B.floors; fl++) if (!q.fl || q.fl.includes(fl)) holes.push([base + q.at - (q.hw || .45), base + q.at + (q.hw || .45), fl * B.H + win.z0, fl * B.H + win.z1, 'win']); }   // fönster utplacerade ett och ett
    else if (!(B.noWin || []).includes(side)) for (let fl = 0; fl < B.floors; fl++) {
      const n = Math.max(1, Math.floor((L - .6) / win.step)), off = (L - (n - 1) * win.step - win.w) / 2;
      for (let i = 0; i < n; i++) {
        const b0 = off + i * win.step, b1 = b0 + win.w; if (b0 < .25 || b1 > L - .25) continue;
        if (fl === 0 && drs.some(q => b1 > q.at - sg.a0 - q.hw - .25 && b0 < q.at - sg.a0 + q.hw + .25)) continue;
        if (js.some(j => b1 > j - .3 && b0 < j + .3)) continue;
        holes.push([a0 + b0, a0 + b1, fl * B.H + win.z0, fl * B.H + win.z1, 'win']);
      }
    }
    out.push({ ax, c, a0, a1, side, holes, ext: 1 });
  }
  for (const p of B.parts) {
    const c = (p.ax === 'x' ? y : x) + p.c, base = p.ax === 'x' ? x : y;
    for (let fl = 0; fl < B.floors; fl++) out.push({ ax: p.ax, c, a0: base + p.a0, a1: base + p.a1, side: 'in', fl, holes: (p.doors || []).map(([b0, b1]) => [base + b0, base + b1, fl * B.H, fl * B.H + 62, 'door']) });
  }
  return (B._walls = out);
}
// möblerna som riktiga föremål ur katalogen (samma ritkod som hemma)
function bldObjs(B, list2, fl) {
  const out = []; let k = 0;
  for (const [t, u, v, r = 0, cc, extra] of (list2 || B.objs)) {
    const D = OBJ[t]; if (!D) continue;
    const id = fl != null ? -(2e8 + (B.seed % 997) * 1e4 + fl * 3000 + (k++)) : -(5000 + (B.seed % 997) * 100 + (k++)) - (list2 ? 50 : 0);
    out.push({ id, t, x: B.x + u, y: B.y + v, r, c: cc != null ? cc : (B.seed + k * 7) % D.cols.length, on: false, ...(fl ? { fl } : {}), ...extra });
  }
  return out;
}
// våningar i stadens byggnader: objsN = möblerna per våning, flNames = namnen i våningsväljaren.
// Den våning man tittar på (BLD.view) ritas uppskuren ovanpå en stängd underdel – bara den våningen ritas.
const bldView = B => B.flNames ? Math.min(B.floors - 1, BLD.view[B.ref.id] | 0) : 0;
// trapporna: föremål med D.climb (punkter [u, v, andel av våningshöjden]) går upp en våning
function bldStairs(B) {
  const out = [];
  (B.oN || []).forEach((L, f) => { for (const o of L) { const D = OBJ[o.t]; if (D && D.climb) out.push({ o, f, pts: D.climb.map(([u, v, z]) => [...tf(o, u, v), z * (B.H || WALL_H)]) }); } });
  return out;
}
// utomhusföremålen (egna id-nummer så att många träd inte krockar med möblerna)
function bldYard(B) {
  return (B.yard || []).map(([t, u, v, r = 0, cc, extra], k) => {
    const D = OBJ[t]; if (!D) return null;
    return { id: -(1e6 + (B.seed % 997) * 1e5 + k), t, x: B.x + u, y: B.y + v, r, c: cc != null ? cc : (B.seed + k * 7) % D.cols.length, on: false, ...extra };
  }).filter(Boolean);
}
// markytorna: färg och mönster per sort
const BLD_GROUND = {
  grus: ['#d9cbb0', 'prick'], sand: ['#f2d78a', 'prick'], plattor: ['#cfc6b8', 'rutor'], asfalt: ['#7a7a86', null], parkering: ['#7a7a86', 'linjer'],
  trall: ['#b5865a', 'brader'], matta: ['#7fbf6a', null], gras: ['#8fd26a', null]
};

// ---- planlösningar ---------------------------------------------------------------------------------------
const PS = (P, extra) => ({ x: P.x, y: P.y, w: P.w, d: P.d, ...extra });
const placeLit = id => () => !PLACES[id] || isOpen(PLACES[id]);
// ---- budgethus: en återanvändbar mall för ett trevåningshus med två trapphus och 12 små lägenheter ----------
// P = platsen (x, y), o = { nr, street, ext, seed, apts }. Varje trapphus: vänster lägenhet, trappan, höger lägenhet.
// Lägenheternas data (id, balkong, vem som bor där) kommer från o.apts (granvagen.js).
const BUDGET_U = { aw: 5, sw: 2.4, d: 8 };
// ---- en etta (1 rum och kök) på 5 × 8 rutor: liten hall med krokar, kök längs väggen, rum mot gatan och en toa.
// Ritad som vänster lägenhet (dörren från trapphuset på östra väggen), högerlägenheten är spegelvänd (bldMirrorU).
// Allt ligger på hela rutor, så att lägenheten kan flyttas in i hemmets byggsystem (lotFromBld) och möbleras om
// med Inreda och få nya tapeter och golv med Bygga. o = { floor: {kok, toa, hall, rum}, paint: {…} } (steg 4: variation).
function bldEtta(o = {}) {
  const F = o.floor || {}, Pt = o.paint || {}, rum = { floor: F.rum || '#e9c08a', paint: Pt.rum || '#fbf3e4' };
  return { w: 5, d: 8,
    rooms: [{ u0: 0, v0: 0, u1: 3, v1: 4, floor: F.kok || '#f6eddc', paint: Pt.kok || '#fde8a0', n: 'kok' }, { u0: 3, v0: 0, u1: 5, v1: 3, floor: F.toa || '#c9efe1', paint: Pt.toa || '#bcd9f7', n: 'toa' },
      { u0: 3, v0: 3, u1: 5, v1: 5, floor: F.hall || rum.floor, paint: Pt.hall || '#fbf3e4', n: 'hall' }, { u0: 0, v0: 4, u1: 3, v1: 5, ...rum, n: 'rum' }, { u0: 0, v0: 5, u1: 5, v1: 8, ...rum, n: 'rum' }],
    parts: [{ ax: 'y', c: 3, a0: 0, a1: 3 }, { ax: 'y', c: 3, a0: 3, a1: 5, doors: [[3.05, 3.95]] },   // kök | toa, kök | hall (dörr) och rum | hall
      { ax: 'x', c: 3, a0: 3, a1: 5, doors: [[4.05, 4.95]] }, { ax: 'x', c: 4, a0: 0, a1: 3 }, { ax: 'x', c: 5, a0: 3, a1: 5, doors: [[3.05, 3.95]] }],   // toa | hall, kök | rum, hall | rum
    doors: [{ side: 'e', at: 4.5, hw: .45 }],
    wins: [{ side: 's', at: 1.5, hw: .4 }, { side: 's', at: 3.5, hw: .4 }, { side: 'n', at: 1.5, hw: .4 }, { side: 'n', at: 3.5, hw: .3 }],
    objs: [
      // kök: bänk, diskbänk, spis och kyl längs väggen, överskåp, kakel bakom diskbänken och spisen, gardiner, ett litet bord med två stolar
      ['bank', 0, 0, 1], ['diskho', 0, 1, 1], ['spis', 0, 2, 1], ['kyl', 0, 3, 1], ['overskap', 0, 0, 1], ['kakel_vagg', 0, 1, 1], ['kakel_vagg', 0, 2, 1], ['gardin', 1, 0, 0],
      ['matbord', 2, 1, 0], ['stol', 2, 0, 0], ['stol', 2, 2, 2],
      // toa: toalett, handfat med spegel och en liten dusch med draperi
      ['toa', 3, 0, 0], ['handfat', 4, 0, 0], ['vaggspegel', 4, 0, 0], ['dusch_draperi', 3, 2, 1],
      // hall: krokar på väggen
      ['kladkrokar', 3, 3, 0],
      // rummet: säng 90 cm, liten tv på bänk, tvåsitssoffa, lampa och garderob
      ['sang90', 0, 4, 0], ['tv_liten', 2, 4, 0], ['soffa', 1, 7, 2], ['golvlampa', 0, 7, 0], ['garderob', 4, 7, 3]] };
}
// spegelvänd en layout i sidled (vänster <-> höger). Saker som bara går att nå från ena sidan (sängen) vänds ett halvt varv.
function bldMirrorU(def) {
  const w = def.w, D = JSON.parse(JSON.stringify(def)), fl = { e: 'w', w: 'e' };
  const side = q => fl[q.side] ? { ...q, side: fl[q.side] } : { ...q, at: w - q.at };
  D.rooms = (D.rooms || []).map(r => ({ ...r, u0: w - r.u1, u1: w - r.u0 }));
  D.parts = (D.parts || []).map(p => p.ax === 'y' ? { ...p, c: w - p.c } : { ...p, a0: w - p.a1, a1: w - p.a0, ...(p.doors ? { doors: p.doors.map(([b0, b1]) => [w - b1, w - b0]) } : {}) });
  D.doors = (D.doors || []).map(side); D.wins = (D.wins || []).map(side);
  const oneSide = O => O.use && O.use.every(q => (Array.isArray(q.a[0]) ? q.a : [q.a]).every(a => a[0] > O.w || a[0] < 0));
  D.objs = (D.objs || []).filter(a => OBJ[a[0]]).map(([t, u, v, r = 0, c, ex]) => {
    const O = OBJ[t], ow = r & 1 ? O.d : O.w, r2 = r & 1 ? (r + 2) & 3 : oneSide(O) ? r ^ 2 : r;
    return [t, w - u - ow, v, r2, c, ex];
  });
  return D;
}
function bldBudget(P, o) {
  const { aw, sw, d } = BUDGET_U, unit = aw * 2 + sw, ents = o.ents || ['A', 'B'], w = unit * ents.length, H = WALL_H, ext = o.ext || '#b8b4ac';
  const rooms = [], parts = [], doors = [], wins = [], yard = [], ground = [], aptAt = {}, objsN = [[], [], []], voids = [];
  const apts = o.apts || [], plan = o.plan || (q => q.sd === 'h' ? bldMirrorU(bldEtta()) : bldEtta());
  ents.forEach((e, k) => {
    const b = k * unit, sL = b + aw, sR = b + aw + sw;
    rooms.push({ u0: sL, v0: 0, u1: sR, v1: d, floor: '#b9b5ad', paint: '#d8d4c4' });
    parts.push({ ax: 'y', c: sL, a0: 0, a1: d, doors: [[4.05, 4.95]] }, { ax: 'y', c: sR, a0: 0, a1: d, doors: [[4.05, 4.95]] });
    if (k) parts.push({ ax: 'y', c: b, a0: 0, a1: d });
    // porten mitt på trapphuset, trapphusfönster på våning 2 och 3 ovanför porten och på baksidan
    doors.push({ side: 's', at: sL + sw / 2, hw: .55 });
    wins.push({ side: 's', at: sL + sw / 2, hw: .35, fl: [1, 2] }, { side: 'n', at: sL + sw / 2, hw: .35 });
    // lägenheterna: samma planlösning på alla våningar (rum, mellanväggar och fönster), möblerna per våning
    for (const [sd, u0] of [['v', b], ['h', sR]]) {
      // varje lägenhet har egna tapeter, golv och möbler (rummen gäller bara sin våning)
      const Ls = [0, 1, 2].map(f => plan(apts.find(z => z.id === e + (f + 1) + sd) || { sd, fl: f + 1 })), Lp = Ls[0];
      for (const p of Lp.parts) parts.push(p.ax === 'y' ? { ...p, c: p.c + u0 } : { ...p, a0: p.a0 + u0, a1: p.a1 + u0, ...(p.doors ? { doors: p.doors.map(([b0, b1]) => [b0 + u0, b1 + u0]) } : {}) });
      for (const q of Lp.wins) if (q.side === 's' || q.side === 'n') wins.push({ ...q, at: q.at + u0 });
      Ls.forEach((Lf, f) => {
        for (const r of Lf.rooms) rooms.push({ ...r, u0: r.u0 + u0, u1: r.u1 + u0, fl: f });
        for (const [t, u, v, r, c, ex] of Lf.objs) objsN[f].push([t, u + u0, v, r, c, { ...(ex || {}), apt: e + (f + 1) + sd }]);
      });
    }
    // entrén: betongtak med lampa, husnummer och en gångväg av plattor
    const nr = `${o.nr}${e}`;
    yard.push(['entretak', sL + sw / 2 - 1, d, 0, 0, { fac: 1, off: (o.broken || []).includes(e) }], ['husnummer', sL - .9, d, 0, 0, { fac: 1, txt: nr, zb: 60 }],
      ['namntavla', sR + .1, d, 0, 0, { fac: 1, ent: nr, names: apts.filter(q => q.ent === e).sort((a, b) => b.lnr - a.lnr).map(q => [q.lnr, q.name || '']) }]);   // namntavlan vid porten
    ground.push([sL + .5, d, sR - .5, d + 8, 'plattor']);
    for (let fl = 0; fl < 3; fl++) for (const [sd, u0] of [['v', b], ['h', sR]]) aptAt[e + (fl + 1) + sd] = u0;
    // trapphuset på varje våning: trappan (räcke högst upp), två lägenhetsdörrar med namn och nummer.
    // Bottenvåningen har postboxar och anslagstavla. Vänster dörr vetter åt +x, höger åt -x (mot trappan).
    voids.push([sL, 0, sR, 4]);
    for (let f = 0; f < 3; f++) {
      const L = objsN[f], A = id => apts.find(q => q.id === id) || {};
      L.push([f < 2 ? 'trapplopp' : 'trappracke', sL, 0, 0, 0, { ent: e }]);
      for (const [sd, x0, r] of [['v', sL, 1], ['h', sR - 1, 3]]) { const q = A(e + (f + 1) + sd); L.push(['lghdorr', x0, 4, r, q.dc || 0, { apt: q.id, txt: String(q.lnr || ''), name: q.name || (q.id ? 'Ledig' : '') }]); }
      if (!f) L.push(['postfack', sL, 5.9, 1, 0, { ent: e, names: [1, 2, 3].map(fl => ['v', 'h'].map(sd => A(e + fl + sd).name || '')) }], ['anslagstavla', sL, 6.95, 1, 0, { ent: e }]);
    }
  });
  // gavelfönster
  for (const sd of ['w', 'e']) for (const at of [6.5]) wins.push({ side: sd, at, hw: .4 });
  // balkonger på våning 2 och 3, över rummets fönster
  for (const A of apts) if (A.bal && A.fl > 1) { const u0 = aptAt[A.id], lu = 1.5; yard.push(['balkong', u0 + lu, d, 0, A.balC || 0, { fac: 1, zb: (A.fl - 1) * H + 2 }]); }
  // slitage: regnränder under fönster, klotter och en trasig vägglampa
  for (const [u, fl] of o.stains || []) yard.push(['fasadflack', u - .5, d, 0, 0, { fac: 1, zb: fl * H + 2, bg: ext }]);
  for (const [u, txt, c] of o.tags || []) yard.push(['klotter', u, d, 0, c || 0, { fac: 1, zb: 3, bg: ext, txt }]);
  yard.push(['vagglampa', w - .9, d, 0, 0, { fac: 1, zb: 56, off: 1 }]);
  // gården: gräsmatta med bänk, cykelställ med gamla cyklar, miljöhus, träd och lyktor
  ground.unshift([-1.5, d, w + 4.5, d + 8, 'gras'], [w + .4, 1, w + 4.2, 4.4, 'grus']);
  yard.push(['miljohus', w + .7, 1.2, 0, 0], ['cykelstall', 8.6, d + 1.4, 0, 1], ['cykel', 8.75, d + 1.05, 1, 4], ['cykel', 9.85, d + 1.05, 1, 1], ['cykel', 10.95, d + 1.05, 1, 3],
    ['bank_ute', 2.4, d + 4.6, 0, 0], ['buske', .6, d + .2], ['buske', 4.6, d + .2], ['buske', w - 2, d + .2], ['trad', -1.2, d + 6, 0, 0, { s: 1.1 }], ['trad', w + 1.6, d + 6.5, 0, 0, { s: 1 }],
    ['gatlykta', 12.6, d + 7.65], ['gatlykta', w - 1.2, d + 7.65], ['skylt', -1.2, d + 6.4, 0, 1, { txt: `${o.street} ${o.nr}` }]);
  return bldMake({ ...PS(P), ext, paint: '#efe9d8', floor: '#c9a27a', roof: ['flat', '#5f5f6a'], seed: o.seed || 51, floors: 3, dcol: '#7d6a55',
    win: { w: .8, step: 1.6, z0: 30, z1: 58 }, rooms, parts, doors, wins, yard, ground, objsN, voids, flNames: ['Botten', 'Våning 2', 'Våning 3'],
    winAt: o.winAt || null, lit: () => true });
}
const BLD_LAYOUTS = {
  // budgethuset Granvägen 4 (granvagen.js har lägenheterna och hyresgästerna)
  granvagen: () => bldBudget(PLACES.granvagen, gvLayout()),
  klubb: () => bldMake({ ...PS(PLACES.klubb), ext: '#3a2a5e', paint: '#3a2a5e', floor: '#3a2f4a', sign: ['✦ KLUBBEN NOVA ✦', '#fff', '#1d1530'], roof: ['flat', '#2a1e44'], seed: 11,
    rooms: [{ u0: 0, v0: 0, u1: 10, v1: 8 }, { u0: 0, v0: 6.2, u1: 2.6, v1: 8, floor: '#e8e4dc', paint: '#bfe8f7' }],
    parts: [{ ax: 'x', c: 6.2, a0: 0, a1: 2.6 }, { ax: 'y', c: 2.6, a0: 6.2, a1: 8, doors: [[6.6, 7.5]] }], doors: [{ side: 's', at: 5, hw: .7 }],
    objs: [['bardisk', .4, .2], ['bardisk', 2.4, .2], ...[.6, 1.6, 2.6, 3.6].map(u => ['barstol', u, 1.25, 2]), ['hogtalare', 5.5, .2], ['djbord', 6.6, .2], ['hogtalare', 8.7, .2],
      ['dansgolv', 4.2, 2.4], ['dansgolv', 6.2, 2.4], ['dansgolv', 4.2, 4.4], ['dansgolv', 6.2, 4.4], ['soffa', .2, 2.8, 1], ['soffbord', 1.4, 3.3], ['fatolj', 1.5, 4.6, 2],
      ['karaoke', 9, 2.6, 3], ['fotobas', 9, 5, 3, 0], ['vaxt2', 8.9, 6.9], ['toa', .2, 6.4], ['handfat', 1.4, 6.4]], lit: placeLit('klubb') }),
  kafe: () => bldMake({ ...PS(PLACES.kafe), ext: '#f4e1c1', paint: '#f4e1c1', floor: '#e9d3b0', sign: ['☕ KAFÉ KANEL', '#fff', '#8a4a3b'], roof: ['gable', '#8a4a3b'], seed: 12, doors: [{ side: 's', at: 2.5, hw: .45 }],
    objs: [['kaffe2', .35, .2], ['bakverksdisk', 1.35, .2], ['kassadisk', 3.35, .2], ...[.4, 2, 3.6].flatMap(u => [['cafebord', u, 2.5], ['stol', u, 1.55, 0], ['stol', u, 3.45, 2]]), ['menytavla', .3, 4.8], ['vaxt', 4, 4.8]], lit: placeLit('kafe') }),
  gym: () => bldMake({ ...PS(PLACES.gym), ext: '#c9ced8', paint: '#e8ecf2', floor: '#7c8494', sign: ['🏋️ GYMMET PULS', '#fff', '#e2553f'], roof: ['flat', '#e2553f'], seed: 13, win: { w: 1.4, step: 1.8, z0: 14, z1: 62 },
    rooms: [{ u0: 0, v0: 0, u1: 9, v1: 8 }, { u0: 9, v0: 0, u1: 12, v1: 8, floor: '#e8e4dc', paint: '#bfe8f7' }], parts: [{ ax: 'y', c: 9, a0: 0, a1: 8, doors: [[5.6, 6.6]] }], doors: [{ side: 's', at: 6, hw: .6, glass: 1 }],
    objs: [['lopband', .4, .2], ['lopband', 1.6, .2], ['lopband', 2.8, .2], ['motionscykel', 4.2, .2], ['motionscykel', 5.4, .2], ['bankpress', 6.8, .2], ['hantlar', 8, .2],
      ['boxsack', .4, 5.6], ['boxsack', 1.8, 5.6], ['yogamatta', 3.6, 3.6], ['yogamatta', 4.9, 3.6], ['yogamatta', 6.2, 3.6], ['receptionsdisk', 6.8, 6.6], ['varuautomat', 8, 2.6, 3], ['vaxt', .2, 7],
      ['bastu', 9.8, .2], ['vantbank', 9.2, 2.6, 1], ['omkladningsskap', 10.9, 3, 3], ['omkladningsskap', 10.9, 4, 3], ['dusch', 10.9, 6.8]], lit: placeLit('gym') }),
  bibliotek: () => bldMake({ ...PS(PLACES.bibliotek), ext: '#efe6d6', paint: '#efe6d6', floor: '#c99a6b', sign: ['📚 BIBLIOTEKET', OUT, '#fff'], roof: ['hip', '#7fb3a8'], seed: 14, win: { w: 1, step: 2, z0: 18, z1: 66 }, doors: [{ side: 's', at: 6, hw: .6 }],
    objs: [['bibliotekshylla', .3, .2], ['bibliotekshylla', 2.4, .2], ['bibliotekshylla', 4.5, .2], ['bibliotekshylla', .2, 1.6, 1], ['bibliotekshylla', .2, 3.8, 1],
      ['bibliotekshylla', 2.8, 2.6], ['bibliotekshylla', 5, 2.6], ['bibliotekshylla', 2.8, 3.6, 2], ['bibliotekshylla', 5, 3.6, 2],
      ['dator', 7.2, .2], ['dator', 8.3, .2], ['dator', 9.4, .2], ['jordglob', 10.8, .3], ['matbord2', 8, 2.8], ['stol', 8, 1.85, 0], ['stol', 9, 1.85, 0], ['stol', 8, 3.8, 2], ['stol', 9, 3.8, 2],
      ['receptionsdisk', 8, 6.4], ['lasfatolj', 10.7, 4.6, 3], ['lasfatolj', 10.7, 5.8, 3], ['sacco', .4, 6.6], ['sacco', 1.5, 6.6], ['leksaker', 2.6, 6.6], ['vaxt', 11, 7], ['vaxt2', 4.3, 6.8]], lit: placeLit('bibliotek') }),
  skola: () => {
    const cls = o => [['skoltavla', o + 2, .15], ['kateder', o + .15, 1.4, 1], ['bokhylla', o + 5, .2], ...[1.6, 2.8, 4].flatMap(v => [1.7, 2.9, 4.1].map(u => ['skolbank', o + u, v]))];
    return bldMake({ ...PS(PLACES.skola || SKOLHUS), ext: '#b8573f', floor: '#c9a27a', paint: '#f4e1c1', sign: ['🏫 SKOLAN', '#fff', '#4a4f7a'], roof: ['hip', '#4a4f7a'], seed: 15, floors: 2, win: { w: 1.2, step: 1.95, z0: 22, z1: 60 },
      rooms: [{ u0: 0, v0: 0, u1: 6, v1: 5.2 }, { u0: 6, v0: 0, u1: 12, v1: 5.2, paint: '#c6d8b0' }, { u0: 0, v0: 5.2, u1: 12, v1: 7, floor: '#d9d4ca', paint: '#e8e4dc' }],
      parts: [{ ax: 'x', c: 5.2, a0: 0, a1: 12, doors: [[2.5, 3.5], [8.5, 9.5]] }, { ax: 'y', c: 6, a0: 0, a1: 5.2 }], doors: [{ side: 's', at: 7, hw: .7 }],
      objs: [...cls(0), ...cls(6), ...[.3, 1.3, 4, 5, 10, 11].map(u => ['omkladningsskap', u, 5.3]), ['vaxt', 11, 6.1]], objs2: [...cls(0), ...cls(6)], lit: placeLit('skola') });
  },
  polis: () => bldMake({ ...PS(PLACES.polis), ext: '#dfe5ee', paint: '#dfe5ee', floor: '#e8e4dc', sign: ['👮 POLISEN', '#fff', '#1f3f8f'], roof: ['flat', '#1f3f8f'], seed: 16,
    rooms: [{ u0: 0, v0: 0, u1: 5, v1: 6, floor: '#c9a27a' }, { u0: 5, v0: 0, u1: 10, v1: 6, floor: '#b9b9c2', paint: '#c9ced6' }, { u0: 0, v0: 6, u1: 10, v1: 10 }],
    parts: [{ ax: 'x', c: 6, a0: 0, a1: 10, doors: [[2, 3], [7, 8]] }, { ax: 'y', c: 5, a0: 0, a1: 6, doors: [[4.5, 5.5]] }], doors: [{ side: 's', at: 7.8, hw: .8, glass: 1 }],
    objs: [['kontorsbord', .3, .2], ['kontorsbord', 2.6, .2], ['kontorsbord', 2.6, 2.6], ['arkivskap', .2, 2.4, 1], ['arkivskap', .2, 3.4, 1], ['vaxt', .2, 4.9],
      ['arrestcell', 5.3, .2], ['arrestcell', 7.6, .2], ['vantbank', 5.6, 3], ['arkivskap', 9, 4.8],
      ['receptionsdisk', 4, 6.5], ['vantbank', .3, 8.8, 2], ['vantbank', 2.4, 8.8, 2], ['varuautomat', 9, 6.2, 3], ['vaxt', 9, 8.9]], lit: placeLit('polis') }),
  sjukhus: () => bldMake({ ...PS(PLACES.sjukhus), ext: '#f4f6f9', paint: '#f4f6f9', sign: ['🏥 SJUKHUSET', '#fff', '#e2553f'], roof: ['flat', '#e2553f'], seed: 17,
    rooms: [{ u0: 0, v0: 0, u1: 6, v1: 5, floor: '#d7e7ef' }, { u0: 6, v0: 0, u1: 12, v1: 5, floor: '#e6eef2', paint: '#d4f0ee' }, { u0: 0, v0: 5, u1: 12, v1: 9, floor: '#c8ece2' }, { u0: 0, v0: 9, u1: 12, v1: 13, floor: '#efe7d8', paint: '#fdf3e4' }],
    parts: [{ ax: 'x', c: 5, a0: 0, a1: 12, doors: [[2.5, 3.5], [8.5, 9.5]] }, { ax: 'y', c: 6, a0: 0, a1: 5 }, { ax: 'x', c: 9, a0: 0, a1: 12, doors: [[5.5, 6.5]] }],
    doors: [{ side: 's', at: 8.9, hw: .9, glass: 1 }, { side: 'e', at: 7, hw: 1 }],
    objs: [['sjukhussang', .4, .2], ['sjukhussang', 1.9, .2], ['sjukhussang', 3.4, .2], ['sjukhussang', 4.9, .2], ['droppstall', .4, 2.4], ['droppstall', 3.4, 2.4], ['vaxt', 5, 3.9],
      ['brits', 8.5, 1.2], ['droppstall', 7.4, 1.4], ['handfat', 6.3, .2], ['arkivskap', 9.9, .2], ['arkivskap', 10.9, .2], ['skarmvagg', 10.6, 3.4],
      ['brits', .5, 5.4], ['skarmvagg', 1.6, 5.6], ['brits', 4, 5.4], ['skarmvagg', 5, 5.6], ['brits', 9.8, 5.4], ['kontorsbord', 6.8, 7.6],
      ['receptionsdisk', 8, 9.5], ['vantbank', .3, 9.6, 1], ['vantbank', 1.8, 11.8, 2], ['vantbank', 4, 11.8, 2], ['leksaker', 3, 9.7], ['varuautomat', 11, 11.8, 3], ['vaxt', 11, 9.6]], lit: () => true }),
  taxi: () => bldMake({ ...PS(PLACES.taxi), ext: '#ece4d2', paint: '#ece4d2', floor: '#e8e4dc', sign: ['🚕 TAXI', OUT, '#f6d02a'], roof: ['flat', '#f6d02a'], seed: 18,
    rooms: [{ u0: 0, v0: 0, u1: 4, v1: 3, floor: '#c9a27a' }, { u0: 4, v0: 0, u1: 9, v1: 3, floor: '#c9a27a', paint: '#fde8a0' }, { u0: 0, v0: 3, u1: 9, v1: 6 }],
    parts: [{ ax: 'x', c: 3, a0: 0, a1: 9, doors: [[1.5, 2.5], [6.5, 7.5]] }, { ax: 'y', c: 4, a0: 0, a1: 3 }], doors: [{ side: 's', at: 6.2, hw: .8, glass: 1 }],
    objs: [['kontorsbord', .2, .2], ['arkivskap', 2.3, .2], ['tv', 3, .2], ['soffa', 4.4, .2], ['soffbord', 4.9, 1.4], ['kaffe', 6.8, .2], ['kyl', 7.8, .2],
      ['receptionsdisk', 3, 3.4], ['vantbank', .3, 4.8, 2], ['varuautomat', 8, 3.4, 3], ['vaxt', 8, 4.9]], lit: placeLit('taxi') }),
  // nya företag norr om stan (platserna finns i nyaforetag.js)
  salong: () => bldMake({ ...PS(PLACES.salong), ext: '#d4f0ee', paint: '#eaf7f5', floor: '#e8e4dc', sign: ['💇 SALONG SAXEN', '#fff', '#2f8f83'], roof: ['flat', '#2f8f83'], seed: 41,
    rooms: [{ u0: 0, v0: 0, u1: 9, v1: 6 }, { u0: 7, v0: 0, u1: 9, v1: 2.4, floor: '#c9efe1', paint: '#bfe8f7' }],
    parts: [{ ax: 'x', c: 2.4, a0: 7, a1: 9 }, { ax: 'y', c: 7, a0: 0, a1: 2.4, doors: [[1.2, 2.1]] }], doors: [{ side: 's', at: 4.5, hw: .5, glass: 1 }],
    objs: [['spegel', .6, .2], ['spegel', 2.2, .2], ['spegel', 3.8, .2], ['frisorstol', .6, 1.25], ['frisorstol', 2.2, 1.25], ['frisorstol', 3.8, 1.25], ['handfat', 5.5, .2],
      ['toa', 7.2, .15], ['handfat', 8.1, .15], ['vantbank', .3, 4.8, 2], ['soffbord', 2.5, 4.8], ['kassadisk', 7.6, 3.4, 3], ['vaxt', 8.2, 5], ['menytavla', 5.6, 4.9]],
    // plattor hela vägen från dörren ut till Norra gatans trottoar, och parkering på västra sidan
    yard: [['skylt_gata', 6.2, 6.6, 0, 0, { txt: 'Drop-in idag!' }], ['blommor', 1, 6.4], ['blommor', 2, 6.4], ['bank_ute', 1.2, 8], ['trad', -1.6, 1, 0, 0, { s: 1.1 }], ['trad', 9.8, 2, 0, 0, { s: 1 }], ['gatlykta', 9.6, 11.65]],
    ground: [[-1, 6, 10, 12, 'plattor'], [-4, 6.5, -1, 12, 'parkering']], lit: placeLit('salong') }),
  restaurang: () => bldMake({ ...PS(PLACES.restaurang), ext: '#f4e1c1', paint: '#f4e1c1', floor: '#b5865a', sign: ['🍽️ RESTAURANG GAFFELN', '#fff', '#8f2f2f'], roof: ['gable', '#8f2f2f'], seed: 42,
    rooms: [{ u0: 0, v0: 0, u1: 12, v1: 8 }, { u0: 0, v0: 0, u1: 8, v1: 3, floor: '#e8e4dc', paint: '#f4f1ea' }, { u0: 8, v0: 0, u1: 12, v1: 3, floor: '#c9efe1', paint: '#bfe8f7' }],
    parts: [{ ax: 'x', c: 3, a0: 0, a1: 12, doors: [[3.5, 4.5], [10.9, 11.8]] }, { ax: 'y', c: 8, a0: 0, a1: 3 }], doors: [{ side: 's', at: 6, hw: .6, glass: 1 }],
    objs: [['spis', .2, .15], ['spis2', 1.2, .15], ['bank', 2.2, .15], ['diskho', 3.2, .15], ['bank', 4.6, .15], ['kyl', 5.6, .15], ['bakugn', 6.6, .15], ['toa', 8.2, .15], ['handfat', 9.2, .15], ['vaxt', 10.2, .2],
      ...[.8, 4.2].flatMap(u => [['matbord2', u, 4.6], ['stol', u, 3.65, 0], ['stol', u + 1, 3.65, 0], ['stol', u, 5.55, 2], ['stol', u + 1, 5.55, 2]]),
      ['bardisk', 8.6, 3.3], ['barstol', 8.8, 4.35, 2], ['barstol', 9.8, 4.35, 2], ['cafebord', 10.6, 5.8], ['stol', 9.65, 5.8, 1], ['kassadisk', 8.4, 6.8], ['vaxt', .2, 6.8], ['menytavla', 2.8, 7], ['vaxt2', 11, 6.9]],
    yard: [...[1, 3.6, 8.2, 10.6].flatMap(u => [['cafebord', u, 8.9], ['stol', u - .95, 8.9, 1], ['stol', u + .95, 8.9, 3]]), ['parasoll', 2.3, 9.9], ['parasoll', 9.4, 9.9],
      ['skylt_gata', 3.6, 11.6, 0, 0, { txt: 'Dagens lunch 119 kr' }], ['blommor', 4.6, 8.05], ['blommor', 7.4, 8.05], ['gatlykta', .4, 13.65], ['gatlykta', 13.6, 13.65], ['trad', -1.8, 2, 0, 0, { s: 1.1 }], ['trad', 13, 4, 0, 0, { s: 1 }]],
    // uteserveringen hänger ihop med en gång av plattor ut till trottoaren, och bredvid finns parkering mot gatan
    ground: [[-.5, 8, 12.5, 11, 'trall'], [-.5, 11, 7.5, 14, 'plattor'], [7.5, 11, 15, 14, 'parkering']], lit: placeLit('restaurang') }),
  mack: () => bldMake({ ...PS(PLACES.mack), ext: '#f4f1ea', paint: '#f4f1ea', floor: '#e8e4dc', sign: ['⛽ MACKEN', '#fff', '#e2553f'], roof: ['flat', '#e2553f'], seed: 43, win: { w: 1.6, step: 2.1, z0: 10, z1: 62 },
    doors: [{ side: 's', at: 2.5, hw: .5, glass: 1 }],
    objs: [['varuhylla', .3, .2], ['varuhylla', 2.5, .2], ['kylmonter', 4.7, .2], ['varuhylla', .2, 2.2, 1], ['kaffe', 6, 1.4, 3], ['kassadisk', 5.8, 3.2, 3], ['cafebord', 3, 3.4], ['stol', 2.05, 3.4, 1], ['varuautomat', .2, 4.9], ['vaxt', 6, 5]],
    // asfalten går hela vägen ut till Norra gatan (bred infart), parkering framför butiken och prisskylten vid infarten
    yard: [['macktak', 8.5, 1.2, 0, 0], ['bensinpump', 9.4, 3.6], ['bensinpump', 12, 3.6], ['skylt', 14.2, 13, 0, 0, { txt: '⛽ 18,95 kr/l' }], ['dackstapel', 7.2, .2], ['dackstapel', 7.2, 1.2],
      ['gatlykta', -1.5, 14.65], ['gatlykta', 15, .5], ['trad', -2, 1, 0, 0, { s: 1.1 }], ['luftpump', 7.3, 6.3], ['biltvatt', 12.4, 7], ['papperskorg', 6.3, 6.3]],
    ground: [[-2, 6, 16, 15, 'asfalt'], [7, -.5, 16, 6, 'asfalt'], [-2, 8.5, 6, 12, 'parkering']], lit: placeLit('mack') }),
  verkstad: () => bldMake({ id: 'verkstad', x: -64, y: 0, w: 6, d: 6, ext: '#c9ced8', paint: '#c9ced8', floor: '#8d8d99', roof: ['flat', '#6b6b78'], seed: 19, doors: [{ side: 's', at: 3, hw: 2 }], noWin: ['s'],
    objs: [['arbetsbank', .2, .2], ['arbetsbank', 2.4, .2], ['dackstapel', 4.8, .2], ['dackstapel', 4.8, 1.3], ['arkivskap', .2, 1.6, 1]], lit: placeLit('taxi') })
};
const SHOP_LAYOUT = {
  glass: [['glassdisk', .4, .2], ['kylmonter', 2.6, .2], ['cafebord', .6, 3.2], ['cafebord', 2.4, 3.2], ['stol', .6, 2.25, 0], ['stol', 2.4, 2.25, 0], ['menytavla', .3, 5.3]],
  blommor: [['blomsterhylla', .2, .2], ['blomsterhylla', 2.2, .2], ['vaxt', 4.3, .2], ['vaxt2', 4.3, 1.4], ['vaxt2', .3, 2.5], ['kaktus', .3, 3.6], ['blommor', 2.4, 3]],
  bok: [['bokhylla_butik', .2, .2], ['bokhylla_butik', 2.2, .2], ['bibliotekshylla', .2, 1.6, 1], ['lasfatolj', 2.6, 3], ['jordglob', 4.3, .3]],
  pizza: [['bakugn', .3, .2], ['bank', 1.3, .2], ['bank', 2.3, .2], ['kylmonter', 3.3, .2], ['cafebord', .8, 3.3], ['cafebord', 2.8, 3.3], ['stol', .8, 2.35, 0], ['stol', 2.8, 2.35, 0], ['stol', .8, 4.25, 2], ['stol', 2.8, 4.25, 2]],
  second: [['kladstall', .2, .2], ['kladstall', 2.2, .2], ['kladstall', .4, 2.4], ['spegel', 4.3, .2], ['varuhylla', .4, 4.6]],
  leksak: [['leksakshylla', .2, .2], ['leksakshylla', 2.2, .2], ['leksaker2', .6, 2.6], ['gunghast', 2.4, 2.6], ['leksaker', 4.3, .2]],
  spel: [['spelhylla', .2, .2], ['spelhylla', 2.2, .2], ['arkad', 4.3, .2], ['arkad', 4.3, 1.6], ['tv', .4, 2.6]],
  bageri: [['brodhylla', .2, .2], ['bakverksdisk', 2.2, .2], ['kaffe', 4.3, .2], ['cafebord', 1, 3.2], ['stol', 1, 2.25, 0]],
  frisor: [['spegel', .6, .2], ['spegel', 2.2, .2], ['frisorstol', .6, 1.25], ['frisorstol', 2.2, 1.25], ['handfat', 4.1, .2], ['vantbank', .4, 4.9, 2]]
};
function bldShop(i) {
  const U = SHOP_UNITS[i], T = typeof shopOf === 'function' ? shopOf(i) : null, P = PLACES[SHOP_IDS[i]], key = T ? Object.keys(SHOP_TYPES).find(k => SHOP_TYPES[k] === T) : null;
  return bldMake({ id: 'butik' + (i + 1), x: U.x, y: U.y, w: U.w, d: U.d, ext: T ? T.col : '#cfcac2', paint: '#f7f3ea', floor: T ? '#e8e4dc' : '#c9c6cf', sign: T ? [`${T.e} ${T.n}`, '#fff', T.aw] : ['ATT HYRA', '#3b3b48', '#fff'], roof: ['flat', '#8a8a96'],
    seed: 20 + i, win: { w: 1.6, step: 2.1, z0: 10, z1: 62 }, doors: [{ side: 's', at: U.w * .62 + .55, hw: .5, glass: 1 }], signU: U.w * .42,   // skylten till vänster om dörren, så att grannbutiken inte skymmer den
    objs: key ? [...(SHOP_LAYOUT[key] || []), ['kassadisk', U.w - 1.5, 3.3, 3]] : [], lit: () => !!T && (!P || isOpen(P)) });
}
// grannarnas hus: planlösning efter husets storlek och familjens stil
const BLD_TIER = { sofa: ['soffa', 'soffa2', 'soffa3'], tv: ['tv', 'tv2', 'tv3'], bed2: ['sang2', 'sang2b', 'sang2c'], bed1: ['sang1', 'sang1b'], fridge: ['kyl', 'kyl2'], stove: ['spis', 'spis2', 'spis3'], counter: ['bank', 'bank2'], chair: ['stol', 'stol', 'stol2'], arm: ['fatolj', 'fatolj2'], shelf: ['bokhylla', 'bokhylla2'], ward: ['garderob', 'garderob2'], night: ['nattduksbord', 'nattduksbord2'], lamp: ['golvlampa', 'golvlampa2', 'golvlampa3'], toilet: ['toa', 'toa2'], basin: ['handfat', 'handfat2'], shower: ['dusch', 'dusch2'], table: ['matbord'], ctable: ['soffbord', 'soffbord2'], sink: ['diskho'], plant: ['vaxt'], toys: ['leksaker'], desk: ['dator', 'dator2'], crib: ['spjals', 'spjals2'] };
// trappan i ett grannhus i två våningar: en ledig plats i vardagsrummet (0..sx), med en fri ruta framför den nedre änden
// och fritt på övervåningen där den slutar (trapphålet och rutan bakom toppen). Trappan (1×3) går uppåt mot v = 0.
function bldStairSpot(o1, o2, sx, d) {
  const rect = ([t, u, v, r]) => { const D = OBJ[t]; if (!D) return null; const w = r & 1 ? D.d : D.w, dd = r & 1 ? D.w : D.d, x = Math.round(u), y = Math.round(v); return [x, y, x + w, y + dd]; };
  const front = o => { const q = rect(o); if (!q || !OBJ[o[0]].use || OBJ[o[0]].draw === 'tv') return q; const [fx, fy] = [[0, 1], [1, 0], [0, -1], [-1, 0]][o[3] & 3];   // platsen framför möbeln (tv:n ses från soffan)
    return [q[0] + Math.min(0, fx), q[1] + Math.min(0, fy), q[2] + Math.max(0, fx), q[3] + Math.max(0, fy)]; };
  const free = (arr, x0, y0, x1, y1) => arr.every(o => { const q = front(o); return !q || q[2] <= x0 || q[0] >= x1 || q[3] <= y0 || q[1] >= y1; });
  for (const u of [0, 1, 2, 3].filter(u => u + 1 <= sx - 1.5))       // inte tätt intill mellanväggen och dess dörrar
    for (let v = 2; v + 4 <= d; v++)   // toppen landar en bit från ytterväggen, med fritt runt landningen
      if (free(o1, u, v, u + 1, v + 4) && free(o2, u, v - 2, u + 1, v + 3) && ((u >= 1 && free(o2, u - 1, v - 1, u, v)) || (u + 2 <= sx && free(o2, u + 1, v - 1, u + 2, v)))) return [u, v];
  return null;
}
function bldHome(h) {
  const q = homeGeo(h), { S, f, hx: x, hy: y, hw: w, hd: d } = q, seed = S.seed, T = .1;
  const inner = PAINTS.filter(p => !p.s && p.c !== '#4a4f7a'), paint = k => inner[(seed + k * 3) % inner.length].c;
  const sx = w / 2 + 1.3, mid = d / 2, wood = ['#e9c08a', '#a8703f', '#c99a6a'][seed % 3], tile = ['#f6eddc', '#c9efe1', '#e8e4dc'][(seed >> 1) % 3];
  const kids = h.members.some(n => ['barn', 'tonaring'].includes(n.stage)), baby = h.members.some(n => n.stage === 'bebis'), tier = S.pool ? 2 : S.big ? 1 : 0, bw = w - T - sx;
  const o1 = [], o2 = [];
  const F = (arr, kind, u, v, r = 0) => { const a = BLD_TIER[kind]; arr.push([a[Math.min(tier, a.length - 1)], u, v, r]); };
  F(o1, 'lamp', .2, .2); F(o1, 'sofa', .18, mid - 1, 1); F(o1, 'ctable', 1.55, mid - .5); F(o1, 'tv', sx - 1.12, mid - .5, 3); if (f > 0) F(o1, 'arm', 1.6, .2); F(o1, 'shelf', sx - 1.12, .2, 3); F(o1, kids ? 'toys' : 'plant', sx - 3.3, .2);   // inte där man står vid bokhyllan
  F(o1, 'bed2', w - T - 2.02, .17); if (bw >= 3.2) F(o1, 'night', w - T - 3.04, .17); if (d >= 7) F(o1, 'ward', sx + .1, mid - .4, 1);   // inte framför dörren till sovrummet if (baby && q.floors === 1 && d >= 7) F(o1, 'crib', w - T - 1.02, mid - 1.1);
  F(o1, 'fridge', sx + .1, mid + .1); F(o1, 'stove', sx + 1.1, mid + .1); if (bw >= 3.2) F(o1, 'counter', sx + 2.1, mid + .1); F(o1, 'sink', w - T - 1.02, mid + 1.14, 3); if (d >= 7) F(o1, 'counter', w - T - 1.02, mid + 2.14, 3);
  F(o1, 'table', 1.45, d - T - 1.12); F(o1, 'chair', .45, d - T - 1.12, 1); if (sx - 1.12 > 3.4) F(o1, 'chair', 2.45, d - T - 1.12, 3);
  if (q.floors === 2) {
    if (kids) { F(o2, 'bed1', .25, .17); F(o2, 'bed1', 1.55, .17); F(o2, 'toys', .25, d - 1.25, 2); }   // vända inåt, inte mot ytterväggen else { F(o2, 'shelf', .2, .2); F(o2, 'shelf', 1.2, .2); F(o2, 'arm', .3, mid - .5, 1); }
    F(o2, 'desk', sx - 1.12, .2); F(o2, 'lamp', sx - 1.15, d - 1.2); F(o2, 'basin', sx + .12, .17); F(o2, 'toilet', sx + 1.12, .17); if (bw >= 3.2) F(o2, 'shower', sx + 2.12, .17);
    F(o2, baby ? 'crib' : 'bed1', w - T - 1.05, d - T - 2.05, 2); F(o2, 'plant', sx + .12, d - T - 1.1, 2);
    const st = bldStairSpot(o1, o2, sx, d); if (st) o1.push(['trappa', st[0], st[1], 0]);
  }
  return bldMake({ id: 'hus:' + h.sur, x, y, w, d, ext: S.wall, floors: q.floors, seed, roof: [S.roofType, roofCol(S.roof)], house: { S, f, door: q.door - x },
    rooms: [{ u0: 0, v0: 0, u1: sx, v1: d, floor: wood, paint: paint(0) }, { u0: sx, v0: 0, u1: w, v1: mid, floor: wood, paint: paint(1) }, { u0: sx, v0: mid, u1: w, v1: d, floor: tile, paint: paint(2) }],
    parts: [{ ax: 'y', c: sx, a0: 0, a1: d, doors: [[mid - 1.65, mid - .75], [mid + 1.2, mid + 2.1]] }, { ax: 'x', c: mid, a0: sx, a1: w }],
    // face -1: glasdörr mot trädgården och ytterdörren på norra väggen, mot gatan
    doors: [{ side: 's', at: q.door - x, hw: f > 0 ? .4 : 1.05, glass: f < 0 }, ...(f < 0 ? [{ side: 'n', at: homeFront(q) - x, hw: .45 }] : [])], win: { w: .9, step: 1.55, z0: 26, z1: 60 }, objs: o1, objs2: o2,
    lit: () => !(typeof glow === 'function' && glow()) || (typeof famLit === 'function' ? famLit(seed) : true) });
}
// grannarnas garage: egen liten byggnad bredvid huset, porten mot uppfarten
function bldGarage(h) {
  const q = homeGeo(h), { S, f, gx: x, gy: y, gw: w, gd: d } = q, seed = S.seed + 7919;
  const port = f > 0 ? 's' : 'n', o = [['arbetsbank', .15, .15], ['forradshylla', .15, 1.3, 1], S.seed % 2 ? ['cykel', w - 1.15, 1.4, 3] : ['frysbox', w - 1.1, 1.3, 3], ['dackstapel', w - 1.03, .15]];
  // porten mot norr: spegla planlösningen
  const objs = f > 0 ? o : o.map(([t, u, v, r = 0]) => { const D = OBJ[t], fd = r % 2 ? D.w : D.d; return [t, u, d - v - fd, r % 2 ? r : (r + 2) % 4]; });
  if (S.hoop) objs.push(f > 0 ? ['basketkorg', w - 1.05, d + .05, 0] : ['basketkorg', w - 1.05, -1.05, 2]);
  return bldMake({ id: 'garage:' + h.sur, ref: { k: 'place', id: 'hus:' + h.sur }, x, y, w, d, H: 74, ext: shade(S.wall, -.06), paint: '#e8e4dc', floor: '#a3a3ad', seed,
    roof: ['flat', roofCol(shade(S.roof, -.05))], doors: [{ side: port, at: w / 2, hw: 1.25, port: 1, z1: 54 }], noWin: [port], win: { w: .8, step: 1.6, z0: 28, z1: 52 }, objs,
    lit: () => !(typeof glow === 'function' && glow()) || (typeof famLit === 'function' ? famLit(S.seed + 70) : true) });
}
// alla byggnader i stan just nu
function bldAll() {
  if (BLD.list && BLD.key === cityC.key + '|' + BLD.shopSig) return BLD.list;
  const L = [];
  try { for (const h of households()) { L.push(bldHome(h)); L.push(bldGarage(h)); } } catch (e) { console.warn('bldHome', e); }
  for (const k in BLD_LAYOUTS) { try { const B = BLD_LAYOUTS[k](); B.id = B.id || k; B.ref = B.ref || { k: 'place', id: k === 'verkstad' ? 'taxi' : k }; L.push(B); } catch (e) { console.warn('bld', k, e); } }
  if (typeof SHOP_UNITS !== 'undefined') SHOP_UNITS.forEach((_, i) => { try { L.push(bldShop(i)); } catch (e) { } });
  for (const B of L) { B.ref = B.ref || { k: 'place', id: B.id }; if (B.objsN) { B.oN = B.objsN.map((L, f) => bldObjs(B, L, f)); B.o1 = B.oN[0]; B.o2 = B.oN[1] || []; B.stairs = bldStairs(B); } else { B.o1 = bldObjs(B); B.o2 = bldObjs(B, B.objs2); } B.oy = bldYard(B); }
  BLD.key = cityC.key + '|' + BLD.shopSig; BLD.ver = (BLD.ver || 0) + 1;
  return (BLD.list = L);
}
const BLD = { list: null, key: '', shopSig: '', ver: 0, view: {} };

// ============================================================================================
// 3. Ritning i 2D – som familjens eget hus (uppskuret)
// ============================================================================================
function bldPrims(B, list0) {
  const T = .06, ref = B.ref, H = B.H || WALL_H, F = bldView(B), zl = F * H, always = { push: p => { p.bld = 1; list0.push(p); } };
  // våningen man tittar på lyfts upp F våningar: sorteringen får höjden och ritningen görs med ZOFF
  const lift = p => { if (!zl) return p; p.z0 += zl; p.z1 += zl; const d0 = p.draw; p.draw = c => { const z = ZOFF; ZOFF = z + zl; try { d0(c); } finally { ZOFF = z; } }; return p; };
  const list = { push: (...a) => { for (const p of a) { p.bld = 1; p.bo = ref.id; list0.push(lift(p)); } } };
  if (F > 0) bldClosed(B, list0, F);                       // våningarna under: stängda, med golvet ovanpå
  // utomhus: syns alltid. Föremål med en snabb ritning (träd, lyktor) blir en enda bild – och riktiga träd/lyktor i 3D
  for (const o of B.oy || []) {
    const D = OBJ[o.t]; if (!D) continue;
    const [w, d] = objDims(o), cx = o.x + w / 2, cy = o.y + d / 2;
    if (D.glow && !o.off && typeof cityC !== 'undefined' && cityC.glow) cityC.glow.push([cx, cy, ...D.glow]);
    // fasadföremål (balkonger, lampor och klotter på väggen) syns bara när huset är stängt
    const fac = o.fac ? p => { if (p.y0 >= B.y + B.d - .05) { p.y0 = Math.max(p.y0, B.y + B.d + .11); p.y1 = Math.max(p.y1, p.y0 + .01); } p.bc = ref.id; list0.push(p); } : null;   // sorteras framför fasaden
    if (D.fast) { const r = Math.min(.3, w / 2, d / 2); list0.push({ x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r, z0: 0, z1: D.fz || 90, ref, bob: o, draw: c => D.fast(c, o) }); continue; }
    const Bd = Builder(o); try { (DRAW[D.draw] || DRAW.counter)(Bd, o, D, D.cols[o.c % D.cols.length]); } catch (e) { continue; }
    for (const p of Bd.prims) { p.ref = ref; p.bob = o; if (fac) fac(p); else always.push(p); }
  }
  for (const wl of bldWalls(B)) {
    if (wl.fl != null && wl.fl !== F) continue;            // bara våningen man tittar på syns uppskuren
    const full = wl.side === 'n' || wl.side === 'w', h = full ? H : WALL_CUT;
    const holes = wl.fl != null ? wl.holes.map(q => [q[0], q[1], q[2] - zl, q[3] - zl, q[4]]) : wl.holes.filter(q => q[2] >= zl - 1 && q[2] < zl + H - 1).map(q => [q[0], q[1], q[2] - zl, q[3] - zl, q[4]]);
    // synlig sida: +y för väggar längs x, +x för väggar längs y
    const vis = wl.side === 's' || wl.side === 'e' ? B.ext : null;
    const roomOf = a => wl.ax === 'x' ? bldRoom(B, a - B.x, wl.c - B.y + .05, F) : bldRoom(B, wl.c - B.x + .05, a - B.y, F), colAt = a => vis || roomOf(a).paint;
    const gaps = holes.filter(hh => hh[4] !== 'win');
    // dela väggen i bitar om högst en ruta (så sorteringen mot möblerna blir rätt)
    const cuts = [wl.a0]; for (const g of gaps.slice().sort((a, b) => a[0] - b[0])) cuts.push(g[0], g[1]); cuts.push(wl.a1);
    for (let i = 0; i < cuts.length; i += 2) {
      const s0 = cuts[i], s1 = cuts[i + 1]; if (s1 - s0 < .02) continue;
      const n = Math.ceil((s1 - s0) / 1 - 1e-6);
      for (let k = 0; k < n; k++) {
        const a = s0 + (s1 - s0) * k / n, b = s0 + (s1 - s0) * (k + 1) / n, col = colAt((a + b) / 2), pat = !vis && full ? roomOf((a + b) / 2).pat : 0;
        const box = wl.ax === 'x' ? { x0: a, x1: b, y0: wl.c - T, y1: wl.c + T } : { x0: wl.c - T, x1: wl.c + T, y0: a, y1: b };
        const wins = full ? holes.filter(hh => hh[4] === 'win' && hh[0] < b && hh[1] > a && hh[2] < h) : [];
        list.push({ ...box, z0: 0, z1: h, ref, draw: c => {
          drawBox(c, box.x0, box.y0, 0, box.x1, box.y1, h, col, { top: '#f7f1e6', right: wl.ax === 'y' ? shade(col, -.08) : shade(col, -.25), left: wl.ax === 'x' ? shade(col, -.02) : shade(col, -.25) });
          if (pat && typeof wallPattern === 'function') wallPattern(c, pat, (t, z) => wl.ax === 'x' ? iso(t, wl.c + T, z) : iso(wl.c + T, t, z), a, b, 2, h - 2, col);
          for (const [w0, w1, z0, z1] of wins) {
            const lo = Math.max(a, w0), hi = Math.min(b, w1), Q = (t, z) => wl.ax === 'x' ? iso(t, wl.c + T, z) : iso(wl.c + T, t, z), lit = glow() && B.lit && B.lit();
            poly(c, [Q(lo, z0 - 2), Q(hi, z0 - 2), Q(hi, z1 + 2), Q(lo, z1 + 2)], '#f7f1e6', null);
            poly(c, [Q(lo + (lo === w0 ? .05 : 0), z0), Q(hi - (hi === w1 ? .05 : 0), z0), Q(hi - (hi === w1 ? .05 : 0), z1), Q(lo + (lo === w0 ? .05 : 0), z1)], lit ? '#ffd98a' : skyColor(), OUT, 1);
            const m = (w0 + w1) / 2; if (m > lo && m < hi) { c.strokeStyle = '#f7f1e6'; c.lineWidth = 2; c.beginPath(); c.moveTo(...Q(m, z0)); c.lineTo(...Q(m, z1)); c.stroke(); }
          }
        } });
      }
    }
    // dörrar i höga väggar: ett dörrblad; i låga väggar syns bara öppningen
    if (full) for (const [g0, g1, , z1, kind] of gaps) {
      const box = wl.ax === 'x' ? { x0: g0, x1: g1, y0: wl.c - .03, y1: wl.c + .03 } : { x0: wl.c - .03, x1: wl.c + .03, y0: g0, y1: g1 };
      const zt = kind === 'port' ? z1 : Math.min(z1, 62);
      list.push({ ...box, z0: 0, z1: zt, ref, draw: c => {
        drawBox(c, box.x0, box.y0, 0, box.x1, box.y1, zt, kind === 'glass' ? '#bfe0ff' : kind === 'port' ? '#e8e4dc' : B.dcol || '#c98d5a', { alpha: kind === 'glass' ? .6 : 1 });
        if (kind === 'port') { c.strokeStyle = '#b9b2a6'; c.lineWidth = 1; c.beginPath(); for (let z = 6; z < zt; z += 6) { const a = wl.ax === 'x' ? iso(g0, wl.c + .03, z) : iso(wl.c + .03, g0, z), b = wl.ax === 'x' ? iso(g1, wl.c + .03, z) : iso(wl.c + .03, g1, z); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); }
      } });
      if (H > zt) list.push({ ...(wl.ax === 'x' ? { x0: g0, x1: g1, y0: wl.c - T, y1: wl.c + T } : { x0: wl.c - T, x1: wl.c + T, y0: g0, y1: g1 }), z0: zt, z1: H, ref, draw: c => { const b2 = wl.ax === 'x' ? [g0, wl.c - T, g1, wl.c + T] : [wl.c - T, g0, wl.c + T, g1]; drawBox(c, b2[0], b2[1], zt, b2[2], b2[3], H, colAt((g0 + g1) / 2), { top: '#f7f1e6' }); } });
    }
  }
  // möblerna
  for (const o of B.walls === false ? [] : B.oN ? B.oN[F] || [] : B.o1) {
    const D = OBJ[o.t]; if (!D || D.draw === 'rug') continue;
    const Bd = Builder(o); try { (DRAW[D.draw] || DRAW.counter)(Bd, o, D, D.cols[o.c % D.cols.length]); } catch (e) { continue; }
    const outside = o.x >= B.x + B.w || o.y >= B.y + B.d || o.x + .5 < B.x || o.y + .5 < B.y;   // t.ex. basketkorgen på uppfarten syns alltid
    for (const p of Bd.prims) { p.ref = ref; p.lod = 1; p.bob = o; (outside && !F ? always : list).push(p); }
  }
  // skylt på en stolpe framför entrén
  if (B.sign) {
    const dr = B.doors.find(q => q.side === 's'), sx = B.x + (B.signU != null ? B.signU : dr ? dr.at + dr.hw + .35 : B.w / 2), sy = B.y + B.d + .35, [txt, fg, bg] = B.sign;
    always.push({ x0: sx - .06, x1: sx + .06, y0: sy - .06, y1: sy + .06, z0: 0, z1: 70, ref, draw: c => { drawBox(c, sx - .04, sy - .04, 0, sx + .04, sy + .04, 48, '#3b3b48'); sign(c, sx, sy, 62, txt, fg, bg, 11); if (B.ref.k === 'place' && PLACES[B.ref.id] && typeof closedSign === 'function' && B.id !== 'verkstad') { try { if (!isOpen(PLACES[B.ref.id])) sign(c, sx, sy, 42, 'Stängt', '#fff', '#8d8d99', 9); } catch (e) { } } } });
  }
  // områden utan hus: nålen som visar att familjen är här
  if (B.walls === false && B.ref.k === 'place' && typeof hereMark === 'function') {
    const mx = B.x + B.w / 2, my = B.y + B.d / 2;
    always.push({ x0: mx - .1, x1: mx + .1, y0: my - .1, y1: my + .1, z0: 0, z1: 120, ref, draw: c => hereMark(c, B.ref.id, mx, my, 90) });
  }
}
// stängd byggnad: hel låda med fönster, dörrar och tak (som den syns utifrån när ingen i familjen är där)
function bldClosed(B, list0, upto) {
  if (B.walls === false) return;
  const { x, y, w, d } = B, H = B.H || WALL_H, Ht = H * (upto || B.floors), S = B.house && B.house.S, seed = B.seed;
  const rt = B.roof ? B.roof[0] : 'flat', rc = B.roof ? B.roof[1] : shade(B.ext, -.2), hiRise = rt === 'flat' ? 10 : rt === 'steep' ? Math.min(70, d * 11) : Math.min(48, d * 7.5);
  const shut = S && (S.roofType === 'hip' || S.seed % 3 === 1) ? shade(S.roof, .05) : null, fbox = S && (S.flowers || S.roses) ? (S.roses ? ['#e2553f', '#c0392b'] : ['#f6d04d', '#ff7eb6', '#fff']) : null;
  const winCol = k => S && typeof famWin === 'function' ? famWin(S.seed, k) : (B.lit && glow() && !B.lit() ? '#5a6488' : litWin(k));
  const dr = B.doors.find(q => q.side === 's');
  list0.push({ x0: x - .1, y0: y - .1, x1: x + w + .1, y1: y + d + (S && dr && !dr.glass ? .9 : .1), z0: 0, z1: upto ? Ht : Ht + hiRise + (S && rt !== 'flat' ? 62 : 0), ref: B.ref, bld: 1, ...(upto ? { bo: B.ref.id } : { bc: B.ref.id }), draw: c => {
    if (S && rt !== 'flat' && !upto) drawBox(c, x + w * .72, y + d * .2, Ht, x + w * .72 + .6, y + d * .2 + .6, Ht + 62, '#9a5a45', { top: '#3b3b48' });
    // en del i taget (hus med urtag består av flera rektanglar), bakifrån och fram
    const pcs = bldShape(B).pieces.slice().sort((a, b) => (a.u0 + a.u1 + a.v0 + a.v1) - (b.u0 + b.u1 + b.v0 + b.v1)), one = pcs.length === 1;
    let i = 0;
    for (const pc of pcs) {
      const X0 = x + pc.u0, Y0 = y + pc.v0, X1 = x + pc.u1, Y1 = y + pc.v1;
      drawBox(c, X0 - .06, Y0 - .06, 0, X1 + .06, Y1 + .06, 4, '#b9b2a6');
      drawBox(c, X0, Y0, 4, X1, Y1, Ht, B.ext);
      for (let fl = 1; fl < (upto || B.floors); fl++) { const z = fl * H, tr = shade(B.ext, -.22); winY(c, X0, X1, Y1, z - 2, z + 2, tr, null); winX(c, X1, Y0, Y1, z - 2, z + 2, tr, null); }
      for (const wl of bldWalls(B)) {
        if (!wl.ext || (wl.side !== 's' && wl.side !== 'e')) continue;
        if (!one && Math.abs(wl.c - (wl.side === 's' ? Y1 : X1)) > .01) continue;
        for (const [a0, a1, z0, z1, kind] of wl.holes) {
          if (z1 > Ht) continue;
          if (!one) { const m = (a0 + a1) / 2; if (wl.side === 's' ? m < X0 || m > X1 : m < Y0 || m > Y1) continue; }
            i++;
            const along = wl.side === 's';
            if (kind === 'win') { const wa = B.winAt ? B.winAt(wl.side, (a0 + a1) / 2 - (along ? x : y), Math.floor(z0 / H)) : null; if (along) windowY(c, a0, a1, wl.c, z0, z1, wa || winCol(seed * 31 + i), { shut, box: fbox && z0 < H ? fbox : null }); else windowX(c, wl.c, a0, a1, z0, z1, wa || winCol(seed * 17 + i)); continue; }
            const W2 = along ? winY : (c2, b0, b1, cc, zz0, zz1, col, st) => winX(c2, cc, b0, b1, zz0, zz1, col, st);
            if (kind === 'glass') { W2(c, a0 - .06, a1 + .06, wl.c, 0, z1 + 2, '#fff'); W2(c, a0, a1, wl.c, 0, z1, B.lit && glow() && B.lit() ? '#ffd98a' : '#bfe0ff'); const m = (a0 + a1) / 2, p0 = along ? iso(m, wl.c, 0) : iso(wl.c, m, 0), p1 = along ? iso(m, wl.c, z1) : iso(wl.c, m, z1); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.stroke(); }
            else if (kind === 'port') { W2(c, a0 - .05, a1 + .05, wl.c, 0, z1 + 2, '#fff'); W2(c, a0, a1, wl.c, 0, z1, '#e8e4dc'); c.strokeStyle = '#b9b2a6'; c.lineWidth = 1; c.beginPath(); for (let z = 6; z < z1; z += 6) { const p0 = along ? iso(a0, wl.c, z) : iso(wl.c, a0, z), p1 = along ? iso(a1, wl.c, z) : iso(wl.c, a1, z); c.moveTo(...p0); c.lineTo(...p1); } c.stroke(); }
            else {
              W2(c, a0 - .05, a1 + .05, wl.c, 0, Math.min(z1, 62) + 2, '#fff'); W2(c, a0, a1, wl.c, 0, Math.min(z1, 62), S ? ['#3fa7d6', '#e2553f', '#2f8f83', '#6b3f26', '#f2a541'][S.seed % 5] : B.dcol || '#c98d5a');
              const [kx, ky] = along ? iso(a1 - .15, wl.c, 30) : iso(wl.c, a1 - .15, 30); c.beginPath(); c.arc(kx, ky, 1.6, 0, 7); c.fillStyle = GOLD; c.fill();
            }
          }
        }
      if (!one && !upto) roof(c, X0, Y0, X1 - X0, Y1 - Y0, Ht, rt, rc);
    }
    // tak över ytterdörren på villorna
    if (S && dr && !dr.glass) { const dx = x + dr.at, yd = y + d; drawBox(c, dx - .9, yd, 0, dx + .9, yd + .7, 7, '#cfc6b8'); drawBox(c, dx - .95, yd, 60, dx + .95, yd + .9, 64, roofCol(S.roof)); for (const px of [dx - .85, dx + .75]) drawBox(c, px, yd + .75, 7, px + .1, yd + .85, 60, '#fff'); }
    if (upto) bldFloorTop(c, B, Ht, upto); else if (one) roof(c, x, y, w, d, Ht, rt, rc);
  } });
}
// vilka byggnader är öppna (någon i familjen är där eller på väg dit)
function bldOpenSet() {
  const open = new Set();
  for (const s of hh()) {
    if (s.awayKind === 'stad' && s.trip && s.trip.p) open.add(s.trip.p);
    for (const id of ['polis', 'sjukhus', 'taxi']) if (typeof atPlace === 'function' && atPlace(s, id)) open.add(id);
    if (s.state === 'away' && s.awayKind === 'work' && s.job && CAREERS[s.job.c] && CAREERS[s.job.c].place) open.add(CAREERS[s.job.c].place);
    if (s.state === 'away' && s.awayKind === 'school') open.add('skola');
  }
  return open;
}
// markytor (alltid synliga)
function bldGround(c, B, vx0, vx1, vy0, vy1) {
  for (const [u0, v0, u1, v1, kind] of B.ground) {
    const X0 = B.x + u0, Y0 = B.y + v0, X1 = B.x + u1, Y1 = B.y + v1, [ax] = iso(X0, Y1), [bx] = iso(X1, Y0), [, ty] = iso(X0, Y0), [, by] = iso(X1, Y1);
    if (bx < vx0 || ax > vx1 || by < vy0 || ty > vy1) continue;
    const [col, pat] = BLD_GROUND[kind] || BLD_GROUND.grus;
    poly(c, [iso(X0, Y0), iso(X1, Y0), iso(X1, Y1), iso(X0, Y1)], col, null);
    c.strokeStyle = 'rgba(0,0,0,.09)'; c.fillStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; c.beginPath();
    if (pat === 'rutor') { for (let x = Math.ceil(X0); x < X1; x++) { c.moveTo(...iso(x, Y0)); c.lineTo(...iso(x, Y1)); } for (let y = Math.ceil(Y0); y < Y1; y++) { c.moveTo(...iso(X0, y)); c.lineTo(...iso(X1, y)); } }
    else if (pat === 'brader') { for (let y = Y0 + .25; y < Y1; y += .25) { c.moveTo(...iso(X0, y)); c.lineTo(...iso(X1, y)); } }
    else if (pat === 'linjer') { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; for (let x = X0 + 1.2; x < X1; x += 1.2) { c.moveTo(...iso(x, Y0 + .2)); c.lineTo(...iso(x, Y0 + 2)); } }
    else if (pat === 'prick') { for (let i = 0; i < (X1 - X0) * (Y1 - Y0) * 3; i++) { const [px, py] = iso(X0 + hash(i, 17) * (X1 - X0), Y0 + hash(17, i) * (Y1 - Y0)); c.rect(px, py, 1.6, 1.6); } c.fill(); }
    c.stroke();
  }
}
// golvet på en övre våning: ovanpå de stängda våningarna under (höjd z)
function bldFloorTop(c, B, z, fl) {
  for (const r of bldRoomsOn(B, fl)) bldFloorRect(c, B, r, z);
}
// ett rums golv: färgen, rutor för klinker och plastmatta (som FLOORS-mönstret med samma färg) och rutnätet
function bldFloorRect(c, B, r, z = 0) {
  const X0 = B.x + r.u0, Y0 = B.y + r.v0, X1 = B.x + r.u1, Y1 = B.y + r.v1;
  poly(c, [iso(X0, Y0, z), iso(X1, Y0, z), iso(X1, Y1, z), iso(X0, Y1, z)], r.floor, null);
  const F = typeof FLOORS !== 'undefined' ? FLOORS.find(q => q.c[0] === r.floor) : null;
  if (F && (F.p === 'check' || F.p === 'tile')) for (let v = r.v0; v < r.v1 - .01; v++) for (let u = r.u0; u < r.u1 - .01; u++) if ((Math.floor(u) + Math.floor(v)) % 2) poly(c, [iso(B.x + u, B.y + v, z), iso(B.x + Math.min(u + 1, r.u1), B.y + v, z), iso(B.x + Math.min(u + 1, r.u1), B.y + Math.min(v + 1, r.v1), z), iso(B.x + u, B.y + Math.min(v + 1, r.v1), z)], F.c[1], null);
  c.strokeStyle = F && F.p === 'plank' ? 'rgba(0,0,0,.1)' : 'rgba(0,0,0,.07)'; c.lineWidth = 1; c.beginPath();
  for (let u = Math.ceil(r.u0) - r.u0; u < r.u1 - r.u0; u += 1) { if (u < .01) continue; c.moveTo(...iso(X0 + u, Y0, z)); c.lineTo(...iso(X0 + u, Y1, z)); }
  const dv = F && F.p === 'plank' ? .33 : 1;
  for (let v = Math.ceil(r.v0 / dv) * dv - r.v0; v < r.v1 - r.v0; v += dv) { if (v < .01) continue; c.moveTo(...iso(X0, Y0 + v, z)); c.lineTo(...iso(X1, Y0 + v, z)); }
  c.stroke();
}
// golven ritas på marken innan allt annat (som golvet hemma)
function bldFloors(c) {
  const z = R.cam.z, vx0 = R.cam.x - R.cw / 2 / z - 200, vx1 = R.cam.x + R.cw / 2 / z + 200, vy0 = R.cam.y - R.ch / 2 / z - 200, vy1 = R.cam.y + R.ch / 2 / z + 200;
  const open = bldOpenSet();
  for (const B of bldAll()) {
    if (B.ground.length) bldGround(c, B, vx0, vx1, vy0, vy1);
    if (!open.has(B.ref.id) || B.walls === false || bldView(B) > 0) continue;
    const [ax] = iso(B.x, B.y + B.d), [bx] = iso(B.x + B.w, B.y), [, ty] = iso(B.x, B.y), [, by] = iso(B.x + B.w, B.y + B.d);
    if (bx < vx0 || ax > vx1 || by < vy0 || ty > vy1) continue;
    for (const r of bldRoomsOn(B, 0)) bldFloorRect(c, B, r);
  }
}

// ---- koppla in i staden ------------------------------------------------------------------------------
{
  // butikernas typ ändras utan att stadens nyckel gör det
  const _cf = cityFresh;
  cityFresh = function () {
    _cf.apply(this, arguments);
    const sig = typeof SHOP_UNITS !== 'undefined' && typeof shopOf === 'function' ? SHOP_UNITS.map((_, i) => { const T = shopOf(i); return T ? T.n : '-'; }).join('|') : '';
    if (sig !== BLD.shopSig) { BLD.shopSig = sig; cityC.prims = null; }
  };
  // de gamla stängda lådhusen tas bort och ersätts av byggnaderna
  const _el = emptyLots;
  emptyLots = function (list) {
    _el.apply(this, arguments);
    const Bs = bldAll(), inside = p => Bs.some(B => {
      const ox = Math.min(p.x1, B.x + B.w + .25) - Math.max(p.x0, B.x - .25), oy = Math.min(p.y1, B.y + B.d + .25) - Math.max(p.y0, B.y - .25);
      if (ox <= 0 || oy <= 0) return false;
      const area = Math.max(1e-4, (p.x1 - p.x0) * (p.y1 - p.y0)); return ox * oy / area > .5;
    });
    for (let i = list.length - 1; i >= 0; i--) if (inside(list[i])) list.splice(i, 1);
    for (const B of Bs) { bldPrims(B, list); bldClosed(B, list); }
  };
  const _dg = drawGround;
  drawGround = function (c) { _dg.apply(this, arguments); try { bldFloors(c); } catch (e) { } };
  // utzoomat: hoppa över möblerna i byggnaderna (går mycket fortare)
  const _np = neighborPrims;
  neighborPrims = function (list) {
    const n0 = list.length; _np.apply(this, arguments);
    // stängda byggnader visar tak, öppna (där familjen är) visar inredningen
    const open = bldOpenSet(), far = R.cam.z < .55; let j = n0;
    for (let i = n0; i < list.length; i++) { const p = list[i]; if (p.bo != null ? !open.has(p.bo) || (far && p.lod) : p.bc != null && open.has(p.bc)) continue; list[j++] = p; }
    list.length = j;
  };
}
