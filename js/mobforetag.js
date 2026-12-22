/* Liv_Sim 2 – företagens möbler omgjorda med de mjuka byggklossarna (mobelform.js): bar, dj-bås, högtalare, dansgolv,
   scen, fotobås, konditoridisk, kassa, kafébord, menytavla, skåp, bastu, bokhylla, reception, jordglob, skolbänk,
   kateder, svarta tavlan, arkivskåp, kontorsbord, cell, sjukhussäng, brits, väntbänk, droppställning, skärm, automat,
   butikshylla, kyldisk, klädställ, glassdisk, blomsterstånd, frisörstol, arbetsbänk, däck, bensinpump, skärmtak,
   luftpump och biltvätt. Sitt- och liggytorna har samma höjder som förut (tools/test/mobhojd.json).
   Varor och böcker målas som förut med bldGoods (byggnader.js). */
'use strict';

// en hylla/skåpstomme med sidor, tak och sockel; innehållet målas på framsidan
function mfoCase(B, u, v, w, d, h, col, deco, opt = {}) {
  B.rbox(u, v, 0, w, d, 3, shade(col, -.3), { mat: opt.mat, r: .01, bev: .5 });
  B.rbox(u, v, 3, w, d, h - 3, col, { mat: opt.mat, r: .02, bev: 1, top: opt.top || shade(col, .1), deco });
}

Object.assign(DRAW, {
  barcounter(B, o, D, col) {
    // bardisk med panel, guldlist och fotstång, mörk skiva och flaskor i rad
    B.rbox(0, .12, 0, 2, .74, 34, col, { mat: 'tra', r: .03, bev: 1.2, deco: [B.rect('front', .05, .86, 1.95, .86, 6, 30, shade(col, -.2), { s: 0 }), B.rect('front', .05, .86, 1.95, .86, 18, 19.5, GOLD, { s: 0 })] });
    B.slab(-.03, .06, 34, 2.06, .88, 3, '#3b2a20', { mat: 'traMork' });
    B.rod(.06, .95, 5, 1.88, .025, GOLD, { mat: 'massing' });
    ['#5fbf6f', '#e2553f', '#f6d04d', '#3fa7d6', '#f4f1ea', '#a05bd6'].forEach((c2, i) => { const u = .2 + i * .32; B.cyl(u, .24, 37, .04, 8, c2, { cap: c2 }); B.cyl(u, .24, 45, .04, 3, c2, { top: .015 }); B.cyl(u, .24, 48, .016, 2, '#3b3b48'); });
  },

  djbooth(B, o, D, col) {
    // svart bås med två ljuslister, två skivspelare med tallrikar, mixer och laptop
    B.rbox(.04, .2, 0, 1.92, .66, 30, '#2e2e36', { r: .03, bev: 1, deco: [B.rect('front', .1, .86, 1.9, .86, 8, 12, col, { s: 0 }), B.rect('front', .1, .86, 1.9, .86, 18, 22, shade(col, .3), { s: 0 })] });
    for (const u of [.5, 1.5]) { B.rbox(u - .28, .22, 30, .56, .52, 2, '#3b3b48', { mat: 'metall', r: .03, bev: .6 }); B.cyl(u, .48, 32, .22, 1, '#1d1d24', { cap: '#1d1d24', deco: (c, x, y, rx, ry) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx * .3, ry * .3, 0, 0, 7); c.fill(); } }); mhSeg(B, u + .2, .3, 33, u + .08, .5, 34, .01, '#c9ced6', { mat: 'metall' }); }
    B.rbox(.86, .32, 30, .28, .32, 3, '#555a66', { mat: 'metall', r: .02, bev: .8, deco: [{ f: 'top', fn: (c, P) => { for (let i = 0; i < 3; i++) { const [x, y] = P(.94 + i * .06, .45, 33); c.fillStyle = ['#e2553f', '#5fbf6f', '#f6d04d'][i]; c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); } } }] });
    B.rbox(.9, .24, 33, .22, .14, 9, '#c9ced6', { mat: 'metall', r: .01, bev: .4 });
  },

  speaker(B, o, D, col) {
    // högtalartorn med fasade kanter och tre element med kon
    B.rbox(.16, .2, 0, .68, .6, 72, col, { r: .03, bev: 1.5, deco: [{ f: 'front', fn: (c, P) => { for (const [z, r] of [[18, 11], [46, 8], [62, 4]]) { const [x, y] = P(.5, .8, z); c.beginPath(); c.arc(x, y, r + 1.5, 0, 7); c.fillStyle = shade(col, -.25); c.fill(); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#4a4a58'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(x, y, r * .35, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); } } }] });
  },

  dancefloor(B, o, D, col) {
    const pal = [col, shade(col, .35), '#5b6cff', '#ff7eb6', '#f6d04d', '#38b28a'];
    // låg ram och 16 lysande plattor
    B.rbox(0, 0, 0, 2, 2, 1, '#2e2e36', { r: .03, bev: .4 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) B.slab(i * .5 + .03, j * .5 + .03, 1, .44, .44, 1, pal[Math.floor(hash(i + o.id, j * 3) * pal.length)], { mat: 'glas', r: .03 });
  },

  stage(B, o, D, col) {
    // scen med kant, mikrofon på stativ och två högtalare
    B.rbox(0, 0, 0, 2, 2, 8, shade(col, -.25), { mat: 'tra', r: .02, bev: 1, top: col, deco: [B.rect('front', 0, 2, 2, 2, 1, 7, shade(col, -.4), { s: 0 })] });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; B.leg(1, .7, 8, 4, .008, '#2e2e36', { du: Math.cos(a) * .12, dv: Math.sin(a) * .12, mat: 'metall' }); }
    B.leg(1, .7, 12, 36, .012, '#2e2e36', { mat: 'metall' }); B.ball(1, .7, 46, .045, '#555a66');
    for (const u of [.15, 1.35]) B.rbox(u, .15, 8, .5, .4, 26, '#2e2e36', { r: .03, bev: 1, deco: [{ f: 'front', fn: (c, P) => { for (const [z, r] of [[16, 5], [27, 3]]) { const [x, y] = P(u + .25, .55, z); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = '#4a4a58'; c.fill(); } } }] });
  },

  photobooth(B, o, D, col) {
    // fotobås med röd draperi, gul skylt och en pall bakom
    B.rbox(.06, .06, 0, .88, .88, 80, col, { r: .04, bev: 2, deco: [B.rect('front', .06, .94, .94, .94, 68, 78, '#f6d04d', { s: 0 }), { f: 'front', fn: (c, P) => { const [x, y] = P(.5, .94, 73); c.fillStyle = OUT; c.font = '800 7px sans-serif'; c.textAlign = 'center'; c.fillText('FOTO', x, y + 2); } }] });
    B.drape(.2, .94, 6, .6, .03, 58, '#e2553f');
    B.rod(.18, .96, 64, .64, .012, MET2, { mat: 'metall' });
  },

  pastrycase(B, o, D, col) {
    // konditoridisk: sockel, glasmonter med bakverk på fat och glänsande lock
    B.rbox(0, .12, 0, 2, .74, 22, col, { r: .03, bev: 1, deco: [B.rect('front', .05, .86, 1.95, .86, 4, 18, shade(col, -.15), { s: 0 })] });
    B.slab(.04, .16, 22, 1.92, .66, 1, '#f4f1ea');
    ['#f2a541', '#ff7eb6', '#c98d5a', '#f4f1ea', '#e2553f', '#f6d04d'].forEach((c2, i) => { const u = .22 + i * .31; B.cyl(u, .46, 23, .11, .6, '#fff', { cap: '#fff' }); B.orb(u, .46, 23.3, .07, c2, { squash: .6 }); });
    B.rbox(.04, .16, 22, 1.92, .62, 15, '#dff3ff', { mat: 'glas', r: .02, bev: .5 });
    B.rbox(0, .12, 37, 2, .74, 2, shade(col, .1), { r: .03, bev: .6 });
  },

  checkout(B, o, D, col) {
    // kassadisk med panel, mörk skiva, kassaapparat med skärm och kvittorulle
    B.rbox(0, .1, 0, 1, .78, 26, col, { r: .03, bev: 1, deco: [B.rect('front', .08, .88, .92, .88, 6, 22, shade(col, -.15), { s: 0 })] });
    B.slab(-.02, .08, 26, 1.04, .82, 2, '#3b3b48');
    B.rbox(.3, .22, 28, .42, .3, 7, '#3b3b48', { r: .03, bev: 1 });
    B.rbox(.34, .3, 35, .34, .05, 9, '#2e2e36', { r: .02, bev: .5, deco: [B.rect('front', .37, .35, .65, .35, 37, 43, '#7fd0ff', { s: 0 })] });
    B.rbox(.32, .56, 28, .36, .18, 2, '#e8e4dc', { r: .03, bev: .5 }); B.rod(.62, .26, 35, .12, .025, '#fff', { ax: 'v' });
  },

  cafetable(B, o, D, col) {
    // runt kafébord på pelarfot med en kopp och en bulle
    B.cyl(.5, .5, 0, .2, 2, '#3b3b48', { top: .14 }); B.leg(.5, .5, 2, 16, .03, '#3b3b48', { mat: 'metall' });
    B.cyl(.5, .5, 18, .38, 2, col, { cap: shade(col, .12) });
    B.cyl(.38, .44, 20, .07, .4, '#fff'); B.cyl(.38, .44, 20.4, .045, 3.5, '#fff', { top: .05, cap: '#6b3f26' });
    B.orb(.62, .56, 20, .05, '#f2a541', { squash: .6 });
  },

  menuboard(B, o, D, col) {
    // gatupratare med svart tavla, krita och ram
    B.rbox(.18, .42, 0, .64, .08, 52, col, { mat: 'tra', r: .02, bev: 1, deco: [B.rect('front', .22, .5, .78, .5, 6, 48, '#2e3a32', { s: 0 }), { f: 'front', fn: (c, P) => { c.strokeStyle = '#f4f1ea'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = P(.28, .5, 42 - i * 7), b = P(.28 + .3 + hash(i, o.id) * .15, .5, 42 - i * 7); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }] });
    B.rbox(.22, .3, 0, .56, .1, 46, shade(col, -.2), { mat: 'tra', r: .02, bev: .8 });
  },

  lockers(B, o, D, col) {
    // tre plåtskåp med ventilation, handtag och sockel
    B.rbox(.04, .2, 0, .92, .62, 3, '#3b3b48', { mat: 'metall', r: .01, bev: .5 });
    B.rbox(.04, .2, 3, .92, .62, 71, col, { mat: 'metall', r: .02, bev: 1, deco: [B.rect('front', .34, .82, .34, .82, 2, 72, OUT, { lw: .8 }), B.rect('front', .66, .82, .66, .82, 2, 72, OUT, { lw: .8 }), ...[.12, .44, .76].flatMap(u => [B.rect('front', u, .82, u + .12, .82, 62, 64, shade(col, -.3), { s: 0 }), B.rect('front', u, .82, u + .12, .82, 58, 60, shade(col, -.3), { s: 0 }), B.rect('front', u + .14, .82, u + .17, .82, 36, 42, MET2, { s: 0 })])] });
  },

  sauna(B, o, D, col) {
    const dk = shade(col, -.18);
    // panelväggar, två lavar, aggregat med stenar och dörr med glas
    const pan = f => ({ f, fn: (c, P) => { c.strokeStyle = shade(col, -.12); c.lineWidth = .6; for (let z = 8; z < 72; z += 8) { const a = f === 'front' ? [P(.02, .1, z), P(1.98, .1, z)] : [P(.1, .02, z), P(.1, 1.98, z)]; c.beginPath(); c.moveTo(...a[0]); c.lineTo(...a[1]); c.stroke(); } } });
    B.rbox(0, 0, 0, 2, .1, 72, col, { mat: 'traLjus', r: .01, bev: .5, deco: [pan('front')] }); B.rbox(0, .1, 0, .1, 1.9, 72, col, { mat: 'traLjus', r: .01, bev: .5, deco: [pan('right')] });
    B.rbox(.1, .1, 0, 1.8, .6, 20, dk, { mat: 'traLjus', r: .02, bev: .8 }); B.rbox(.1, .1, 20, 1.8, .35, 16, dk, { mat: 'traLjus', r: .02, bev: .8 });
    B.rbox(1.4, 1.25, 0, .4, .4, 24, '#3b3b48', { mat: 'metall', r: .04, bev: 1 });
    for (let i = 0; i < 5; i++) B.orb(1.5 + (i % 3) * .1, 1.37 + Math.floor(i / 3) * .14, 23, .06, i % 2 ? '#8d8d99' : '#6f6f7c', { squash: .7 });
    B.rbox(1.9, .1, 0, .1, 1.9, 72, col, { mat: 'traLjus', r: .01, bev: .5 });
    B.rbox(.1, 1.9, 0, 1.8, .1, 72, col, { mat: 'traLjus', r: .01, bev: .5, deco: [B.rect('front', .7, 2, 1.3, 2, 30, 60, '#ffd98a'), B.rect('front', 1.2, 2, 1.25, 2, 30, 38, MET2, { s: 0 })] });
    B.rbox(0, 0, 72, 2, 2, 4, dk, { mat: 'traLjus', r: .02, bev: 1 });
  },

  libshelf(B, o, D, col) {
    // hög bokhylla med fem hyllplan, krön och sockel
    mfoCase(B, .03, .14, 1.94, .72, 90, col, [B.rect('front', .08, .86, 1.92, .86, 3, 88, shade(col, -.35)), ...bldGoods(B, o, .08, 1.92, .86, [4, 22, 40, 58, 74], 14, 'bok', o.id), ...[20, 38, 56, 72].map(z => B.rect('front', .08, .86, 1.92, .86, z, z + 1.5, col, { s: 0 }))], { mat: 'tra' });
    B.rbox(0, .1, 90, 2, .8, 3, shade(col, .08), { mat: 'tra', r: .02, bev: 1 });
  },

  reception(B, o, D, col) {
    // receptionsdisk med två lister, ljus skiva, skärm på fot, papper och en ringklocka
    B.rbox(0, .16, 0, 2, .7, 32, col, { r: .04, bev: 1.2, deco: [B.rect('front', .05, .86, 1.95, .86, 22, 26, shade(col, -.25), { s: 0 }), B.rect('front', .05, .86, 1.95, .86, 4, 8, shade(col, -.25), { s: 0 })] });
    B.slab(-.03, .1, 32, 2.06, .82, 3, '#f4f1ea', { mat: 'marmor' });
    B.leg(1.51, .32, 35, 4, .02, '#2e2e36', { mat: 'metall' });
    B.rbox(1.3, .26, 38, .42, .06, 14, '#2e2e36', { r: .02, bev: .5, deco: [B.rect('front', 1.33, .32, 1.69, .32, 39, 51, '#7fd0ff', { s: 0 })] });
    B.slab(.3, .4, 35, .3, .22, .6, '#fff'); B.cyl(.85, .5, 35, .05, 1.5, GOLD, { top: .02 }); B.orb(.85, .5, 35.5, .04, GOLD, { squash: .7 });
  },

  globe(B, o, D, col) {
    // jordglob på trefot med meridianring
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; B.leg(.5, .5, 0, 10, .015, '#6b3f26', { du: Math.cos(a) * .18, dv: Math.sin(a) * .18, mat: 'traMork' }); }
    B.leg(.5, .5, 10, 16, .025, '#6b3f26', { mat: 'traMork' });
    B.ball(.5, .5, 26, .22, col, { deco: (c, x, y, r) => { c.fillStyle = '#5fbf6f'; for (const [dx, dy, s] of [[-.3, -.2, .35], [.25, .1, .3], [-.05, .4, .22]]) { c.beginPath(); c.ellipse(x + dx * r, y + dy * r, r * s, r * s * .7, .4, 0, 7); c.fill(); } } });
    mhRing(B, .5, .5, 35.9, .25, GOLD, 16, .012, 1);
  },

  schooldesk(B, o, D, col) {
    // skolbänk på stålben med bok, och stol med sits (sitthöjd 14) och rygg
    for (const [u, v] of [[.14, .1], [.86, .1], [.14, .5], [.86, .5]]) B.leg(u, v, 0, 20, .02, '#6b6b78', { mat: 'metall' });
    B.slab(.1, .06, 20, .8, .48, 2, col, { mat: 'tra' }); B.slab(.18, .14, 22, .26, .2, 1, '#f4f1ea', { deco: [B.rect('top', .3, .14, .31, .34, 23, 23, '#3fa7d6', { s: 0 })] });
    for (const u of [.3, .7]) for (const v of [.66, .92]) B.leg(u, v, 0, 12, .018, '#6b6b78', { mat: 'metall' });
    B.slab(.25, .62, 12, .5, .34, 2, '#c98d5a', { mat: 'tra' });
    for (const u of [.3, .7]) B.leg(u, .95, 14, 8, .015, '#6b6b78', { mat: 'metall' });
    B.rbox(.25, .92, 20, .5, .05, 8, '#c98d5a', { mat: 'tra', r: .02, bev: .5 });
  },

  teacherdesk(B, o, D, col) {
    // kateder med två lådhurtsar, skiva, pärm, äpple och pennkopp
    for (const u of [.05, 1.45]) B.rbox(u, .12, 0, .5, .72, 22, col, { mat: 'tra', r: .02, bev: 1, deco: [B.rect('front', u + .05, .84, u + .45, .84, 14, 15, OUT, { lw: .8 }), mnKnob(u + .25, .84, 18, GOLD, 1), mnKnob(u + .25, .84, 8, GOLD, 1)] });
    B.slab(0, .06, 22, 2, .84, 3, shade(col, .1), { mat: 'tra' });
    B.rbox(.3, .3, 25, .34, .24, 6, '#3fa7d6', { r: .02, bev: .6 });
    B.orb(1.5, .42, 25, .05, '#e2553f'); B.leg(1.5, .42, 29, 1.5, .006, '#6b3f26');
    B.cyl(1.1, .3, 25, .05, 6, '#f6d04d'); for (let i = 0; i < 3; i++) B.leg(1.09 + i * .02, .3, 30, 4, .006, ['#e2553f', '#3b3b48', '#3fa7d6'][i]);
  },

  blackboard(B, o, D, col) {
    // två stolpar på fötter, tavla med träram och kritlist med krita
    for (const u of [.11, 1.89]) { B.leg(u, .48, 0, 76, .03, '#8a5a3b', { mat: 'tra' }); B.rbox(u - .04, .32, 0, .08, .32, 3, '#8a5a3b', { mat: 'tra', r: .02, bev: .6 }); }
    B.rbox(.05, .44, 28, 1.9, .06, 44, '#8a5a3b', { mat: 'tra', r: .01, bev: .8, deco: [B.rect('front', .1, .5, 1.9, .5, 31, 69, col, { s: 0 }), { f: 'front', fn: (c, P) => { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.1; for (let i = 0; i < 4; i++) { const a = P(.25, .5, 62 - i * 8), b = P(.25 + .5 + hash(i, o.id) * .8, .5, 62 - i * 8); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }] });
    B.slab(.1, .5, 28, 1.8, .08, 2, '#8a5a3b', { mat: 'tra' }); B.rod(.4, .54, 30, .1, .008, '#fff');
  },

  filecab(B, o, D, col) {
    // arkivskåp i plåt med tre lådor, handtag och etikett
    B.rbox(.16, .2, 0, .68, .6, 54, col, { mat: 'metall', r: .02, bev: 1, deco: [0, 1, 2].flatMap(i => [B.rect('front', .2, .8, .8, .8, 4 + i * 17, 4 + i * 17 + .8, OUT, { lw: .6 }), B.rect('front', .42, .8, .58, .8, 12 + i * 17, 14 + i * 17, MET2, { s: 0 }), B.rect('front', .44, .8, .56, .8, 15 + i * 17, 18 + i * 17, '#f4f1ea', { lw: .4 })]) });
  },

  officedesk(B, o, D, col) {
    // skrivbord med hurts och stålben, skärm på fot, tangentbord och kontorsstol på femarmat kryss
    B.rbox(.05, .05, 0, .5, .5, 22, shade(col, -.1), { r: .02, bev: .8, deco: [B.rect('front', .09, .55, .51, .55, 11, 11.6, OUT, { lw: .5 }), mnKnob(.3, .55, 16, MET2, .9), mnKnob(.3, .55, 6, MET2, .9)] });
    B.rbox(1.88, .05, 0, .07, .5, 22, MET2, { mat: 'metall', r: .02, bev: .5 });
    B.slab(0, .02, 22, 2, .55, 3, col);
    B.leg(1, .14, 25, 3, .03, '#2e2e36', { mat: 'metall' });
    B.rbox(.75, .1, 28, .5, .05, 15, '#2e2e36', { r: .02, bev: .5, deco: [B.rect('front', .78, .15, 1.22, .15, 29.5, 41.5, '#7fd0ff', { s: 0 })] });
    B.slab(.8, .3, 25, .4, .14, 1, '#3b3b48', { r: .02 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; B.rod(1, .8, 1, .18, .015, '#3b3b48', { mat: 'metall', ax: 'v' }); B.ball(1 + Math.cos(a) * .17, .8 + Math.sin(a) * .17, 0, .025, '#2e2e36'); }
    B.leg(1, .8, 2, 12, .025, MET2, { mat: 'metall' });
    B.cushion(.8, .62, 14, .4, .36, 4, '#3b3b48', { r: .06, mat: 'tyg', seam: false });
    B.cushion(.8, .92, 18, .4, .07, 18, '#3b3b48', { r: .05, mat: 'tyg', seam: false });
  },

  cell(B, o, D, col) {
    // cell: kakelväggar, brits med madrass och galler med tvärslå
    B.rbox(0, 0, 0, 2, .08, 76, '#c9ced6', { r: .01, bev: .5 }); B.rbox(0, .08, 0, .08, 1.92, 76, '#c9ced6', { r: .01, bev: .5 });
    B.rbox(.15, .15, 0, 1.2, .5, 12, '#8a5a3b', { mat: 'tra', r: .02, bev: .8 }); B.cushion(.17, .17, 12, 1.16, .46, 4, '#7f8fa0', { r: .06, mat: 'tyg' });
    for (let u = .14; u < 1.95; u += .2) B.leg(u + .02, 1.96, 0, 76, .018, col, { mat: 'metall' });
    for (let v = .14; v < 1.95; v += .2) B.leg(1.96, v + .02, 0, 76, .018, col, { mat: 'metall' });
    B.rod(.08, 1.96, 36, 1.92, .02, col, { mat: 'metall' }); B.rod(1.96, .08, 36, 1.9, .02, col, { mat: 'metall', ax: 'v' });
    B.rbox(.08, 1.92, 74, 1.92, .06, 4, col, { mat: 'metall', r: .01, bev: .5 }); B.rbox(1.92, .08, 74, .06, 1.9, 4, col, { mat: 'metall', r: .01, bev: .5 });
  },

  hospbed(B, o, D, col) {
    // sjukhussäng på hjul med höj- och sänkbar ram, gavlar i plast, madrass, kudde och filt (ligghöjd 19)
    for (const [u, v] of [[.15, .13], [.85, .13], [.15, 1.87], [.85, 1.87]]) { B.cyl(u, v, 0, .05, 2.5, '#3b3b48', { top: .05 }); B.leg(u, v, 2.5, 2, .015, '#6b6b78', { mat: 'metall' }); }
    B.rbox(.08, .05, 4, .84, 1.88, 12, '#d9dde4', { mat: 'metall', r: .03, bev: 1, top: '#f4f6f9' });
    B.rbox(.05, .02, 4, .9, .1, 32, '#9aa3b0', { mat: 'plast', r: .04, bev: 2 }); B.rbox(.05, 1.88, 4, .9, .08, 22, '#9aa3b0', { mat: 'plast', r: .04, bev: 2 });
    for (const u of [.06, .9]) B.rod(u, .5, 18, .9, .015, MET2, { mat: 'metall', ax: 'v' });
    B.cushion(.18, .15, 16, .64, .38, 5, '#fff', { r: .1 });
    B.cushion(.12, .66, 16, .76, 1.18, 3, col, { r: .04, mat: 'tyg' });
  },

  examtable(B, o, D, col) {
    // brits på stålfot med stoppning, höjd huvudände och papper
    B.rbox(.22, .25, 0, .56, 1.5, 18, '#c9ced6', { mat: 'metall', r: .03, bev: 1, deco: [B.rect('front', .3, 1.75, .7, 1.75, 6, 14, shade('#c9ced6', -.1), { lw: .5 })] });
    B.cushion(.1, .05, 18, .8, 1.9, 6, col, { r: .05, mat: 'lader' });
    B.cushion(.1, .05, 24, .8, .42, 5, shade(col, .1), { r: .05, mat: 'lader' });
    B.slab(.3, .5, 24, .4, 1.4, .6, '#fff', { r: .01 });
  },

  waitbench(B, o, D, col) {
    // väntbänk: stålbalk på två fötter och tre formgjutna stolar (sitthöjd 15)
    for (const u of [.1, 1.84]) { B.leg(u + .03, .46, 0, 9, .025, '#6b6b78', { mat: 'metall' }); B.rbox(u - .04, .34, 0, .14, .24, 1, '#6b6b78', { mat: 'metall', r: .02, bev: .3 }); }
    B.rod(.06, .4, 9, 1.88, .03, '#6b6b78', { mat: 'metall' });
    for (let i = 0; i < 3; i++) { B.cushion(.06 + i * .64, .22, 12, .58, .56, 3, col, { r: .08, mat: 'plast', seam: false }); B.rbox(.06 + i * .64, .14, 15, .58, .08, 18, col, { mat: 'plast', r: .06, bev: 1.5 }); }
  },

  ivstand(B, o, D, col) {
    // droppställning på femarmat kryss med hjul, krok och dropppåse med slang
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; B.leg(.5, .5, 2, 2, .012, '#9aa3b0', { du: Math.cos(a) * .2, dv: Math.sin(a) * .2, mat: 'metall' }); B.ball(.5 + Math.cos(a) * .2, .5 + Math.sin(a) * .2, 0, .025, '#3b3b48'); }
    B.leg(.5, .5, 2, 70, .018, '#c9ced6', { mat: 'metall' });
    B.rod(.34, .5, 71, .32, .012, '#c9ced6', { mat: 'metall' });
    B.cushion(.42, .44, 56, .16, .1, 14, col, { r: .04, mat: 'glas', seam: false });
    mhSeg(B, .5, .49, 56, .5, .49, 36, .006, '#e8eef2', { mat: 'glas' });
  },

  screen(B, o, D, col) {
    // vikskärm med veckat tyg mellan två stålstolpar på hjul
    for (const u of [.08, .92]) { B.leg(u, .5, 2, 62, .02, MET2, { mat: 'metall' }); B.rbox(u - .06, .4, 0, .12, .2, 2, MET2, { mat: 'metall', r: .03, bev: .5 }); }
    B.rbox(.1, .47, 8, .8, .05, 54, col, { mat: 'tyg', r: .01, bev: .3, deco: [{ f: 'front', fn: (c, P) => { c.strokeStyle = shade(col, -.2); c.lineWidth = 1; for (let u = .15; u < .9; u += .12) { const a = P(u, .52, 10), b = P(u, .52, 60); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }] });
    B.rod(.06, .5, 62, .88, .015, MET2, { mat: 'metall' });
  },

  vending(B, o, D, col) {
    // varuautomat med glasfront, varor i rader, knappsats, myntinkast och fack
    B.rbox(.1, .16, 0, .8, .68, 78, col, { r: .04, bev: 1.5, deco: [B.rect('front', .16, .84, .66, .84, 24, 72, '#dff3ff'), { f: 'front', fn: (c, P) => { const pal = ['#e2553f', '#5fbf6f', '#f6d04d', '#3fa7d6', '#ff7eb6']; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const [x, y] = P(.22 + k * .12, .84, 30 + r * 11); c.fillStyle = pal[(r + k + o.id) % 5]; c.fillRect(x - 2, y - 6, 4, 6); } c.fillStyle = '#9aa3b0'; for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { const [x, y] = P(.74 + k * .06, .84, 52 - r * 3); c.fillRect(x - 1, y - 1, 2, 2); } } }, B.rect('front', .7, .84, .86, .84, 56, 62, '#3b3b48'), B.rect('front', .2, .84, .62, .84, 8, 16, '#2a2a33'), B.rect('front', .74, .84, .82, .84, 30, 36, '#2a2a33')] });
  },

  shopshelf(B, o, D, col) {
    const k = D.goods || 'mix';
    // butikshylla med sockel, fyra hyllplan med varor, prislister och skylt ovanpå
    mfoCase(B, .02, .1, 1.96, .66, 74, col, [B.rect('front', .06, .76, 1.94, .76, 2, 72, shade(col, -.3)), ...bldGoods(B, o, .06, 1.94, .76, [4, 22, 40, 58], 15, k, o.id), ...[20, 38, 56].map(z => B.rect('front', .06, .76, 1.94, .76, z, z + 1.6, '#f4f1ea', { s: 0 }))]);
  },

  fridgecase(B, o, D, col) {
    // kylskåp med två glasdörrar, handtag, varor och färgad topp
    B.rbox(.02, .12, 0, 1.96, .72, 76, '#e8eef4', { mat: 'metall', r: .03, bev: 1, deco: [B.rect('front', .06, .84, 1.94, .84, 6, 64, '#bfe8f7'), ...bldGoods(B, o, .08, 1.92, .84, [8, 22, 36, 50], 11, D.goods || 'dryck', o.id), B.rect('front', 1, .84, 1, .84, 6, 64, '#e8eef4', { lw: 2 }), B.rect('front', .02, .84, 1.98, .84, 66, 76, col, { s: 0 }), B.rect('front', .9, .84, .93, .84, 28, 42, MET2, { s: 0 }), B.rect('front', 1.07, .84, 1.1, .84, 28, 42, MET2, { s: 0 })] });
  },

  clothesrack(B, o, D, col) {
    // klädställ: fot, två stolpar, stång med galgar och plagg
    B.rbox(.04, .4, 0, 1.92, .2, 2, MET2, { mat: 'metall', r: .05, bev: .6 });
    for (const u of [.12, 1.88]) B.leg(u, .5, 2, 60, .02, MET2, { mat: 'metall' });
    B.rod(.1, .5, 60, 1.8, .015, MET2, { mat: 'metall' });
    const pal = [col, '#3fa7d6', '#f6d04d', '#f4f1ea', '#5fbf6f', '#2e2e36', '#e2553f'];
    for (let i = 0; i < 7; i++) { const u = .22 + i * .23, h = 32 - hash(i, o.id) * 6; B.leg(u + .085, .5, 56, 4, .006, '#9aa3b0'); B.drape(u, .37, 56 - h, .17, .26, h, pal[(i + o.id) % pal.length]); }
  },

  icecase(B, o, D, col) {
    // glassdisk med färgad list, sex sorter i baljor och böjt glaslock
    B.rbox(.02, .1, 0, 1.96, .8, 30, '#f4f1ea', { r: .04, bev: 1.2, deco: [B.rect('front', .02, .9, 1.98, .9, 10, 16, col, { s: 0 })] });
    ['#f6d04d', '#ff7eb6', '#7a4a2a', '#5fbf6f', '#f4f1ea', '#e2553f'].forEach((c2, i) => { B.slab(.1 + i * .3, .24, 27, .26, .5, 3, '#c9ced6', { mat: 'metall' }); B.cushion(.12 + i * .3, .26, 29, .22, .46, 1.5, c2, { r: .06, seam: false }); });
    B.rbox(.06, .14, 30, 1.88, .72, 8, '#dff3ff', { mat: 'glas', r: .3, bev: 3 });
  },

  flowerstand(B, o, D, col) {
    // trappstegsställ i trä med tio krukor och buketter
    B.rbox(.04, .52, 0, 1.92, .4, 12, col, { mat: 'tra', r: .02, bev: .8 }); B.rbox(.04, .14, 0, 1.92, .36, 26, col, { mat: 'tra', r: .02, bev: .8 });
    const fl = ['#e2553f', '#ff7eb6', '#f6d04d', '#a05bd6', '#f4f1ea'];
    for (let i = 0; i < 5; i++) {
      const u = .25 + i * .37;
      for (const [v, z, k] of [[.72, 12, 0], [.32, 26, 2]]) { B.cyl(u, v, z, .08, 8, '#c46a3b', { top: .11, cap: '#5a3a24' }); B.leaf(u, v, z + 8, .14, i * 1.3 + k, '#4fae5c', { tilt: .5, wid: .4, droop: .3 }); B.orb(u, v, z + 9, .1, fl[(i + k + o.id) % 5], { squash: .8 }); }
    }
  },

  salonchair(B, o, D, col) {
    // frisörstol på pumpfot med stoppad sits (sitthöjd 21), hög rygg, nackstöd och armstöd
    B.cyl(.5, .5, 0, .22, 2, '#2e2e36', { top: .2 }); B.leg(.5, .5, 2, 13, .05, MET2, { top: .04, mat: 'metall' });
    B.rod(.5, .02, 2, .2, .02, MET2, { mat: 'metall', ax: 'v' });
    B.cushion(.2, .25, 15, .6, .55, 6, col, { r: .08, mat: 'lader' });
    B.cushion(.2, .74, 15, .6, .1, 30, col, { r: .08, mat: 'lader' });
    B.cushion(.32, .74, 45, .36, .1, 7, shade(col, .1), { r: .08, mat: 'lader', seam: false });
    for (const u of [.16, .78]) { B.rbox(u, .25, 21, .06, .5, 6, col, { mat: 'lader', r: .03, bev: 1.5 }); B.leg(u + .03, .3, 15, 6, .012, MET2, { mat: 'metall' }); }
  },

  workbench(B, o, D, col) {
    // arbetsbänk på stålben, tjock skiva, skruvstycke och verktygstavla med verktyg
    for (const [u, v] of [[.1, .1], [1.9, .1], [.1, .64], [1.9, .64]]) B.leg(u, v, 0, 24, .025, '#6b6b78', { mat: 'metall' });
    B.rod(.1, .64, 6, 1.8, .015, '#6b6b78', { mat: 'metall' });
    B.slab(0, .02, 24, 2, .7, 4, col, { mat: 'tra' });
    B.rbox(1.5, .2, 28, .3, .2, 6, '#3b3b48', { mat: 'metall', r: .02, bev: .8 }); B.rod(1.65, .38, 31, .14, .012, MET2, { mat: 'metall', ax: 'v' });
    B.rbox(.04, .02, 28, 1.92, .06, 40, '#c9a27a', { r: .01, bev: .5, deco: [{ f: 'front', fn: (c, P) => { c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const [x, y] = P(.15 + i * .2, .08, 34 + j * 8); c.fillRect(x - .5, y - .5, 1, 1); } c.strokeStyle = '#3b3b48'; c.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = P(.2 + i * .3, .08, 60), b = P(.2 + i * .3, .08, 44 + hash(i, 4) * 8); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }] });
  },

  tires(B, o, D, col) {
    // stapel av fyra däck med mönster och fälgar på det översta
    for (let i = 0; i < 4; i++) B.cyl(.5, .5, i * 9, .34, 9, '#2a2a33', { top: .3, cap: '#2a2a33', deco: i === 3 ? (c, x, y, rx, ry) => { c.fillStyle = '#4a4a58'; c.beginPath(); c.ellipse(x, y, rx * .55, ry * .55, 0, 0, 7); c.fill(); c.fillStyle = '#9aa3b0'; c.beginPath(); c.ellipse(x, y, rx * .4, ry * .4, 0, 0, 7); c.fill(); } : null });
  },

  fuelpump(B, o, D, col) {
    // bensinpump på refug: skärm, display, munstycke i hållare och slang
    B.rbox(.1, .2, 0, .8, .6, 4, '#cfc6b8', { r: .04, bev: 1 });
    B.rbox(.22, .3, 4, .56, .4, 50, '#f4f1ea', { r: .04, bev: 1.5, deco: [B.rect('front', .28, .7, .72, .7, 34, 46, '#2e3a32', { s: 0 }), B.rect('front', .3, .7, .7, .7, 40, 44, '#7fd0ff', { s: 0 }), B.rect('front', .3, .7, .7, .7, 10, 14, shade(col, -.1), { s: 0 })] });
    B.rbox(.2, .28, 54, .6, .44, 6, col, { r: .04, bev: 2 });
    B.rbox(.78, .42, 22, .08, .12, 12, '#3b3b48', { r: .02, bev: .6 });
    mhSeg(B, .82, .48, 26, .9, .7, 10, .015, '#2e2e36'); mhSeg(B, .9, .7, 10, .84, .84, 4, .015, '#2e2e36');
  },

  canopy(B, o, D, col) {
    // skärmtak på fyra pelare, tjock takkant i färg och lampor under
    for (const [u, v] of [[.4, .4], [4.4, .4], [.4, 3.4], [4.4, 3.4]]) { B.leg(u + .11, v + .11, 0, 70, .1, '#e8e4dc', { top: .09 }); B.rbox(u - .03, v - .03, 0, .28, .28, 4, '#cfc6b8', { r: .04, bev: 1 }); }
    B.rbox(-.1, -.1, 70, 5.2, 4.2, 8, '#f4f1ea', { r: .06, bev: 1.5, top: '#e8e4dc', deco: [B.rect('front', -.1, 4.1, 5.1, 4.1, 71, 77, col, { s: 0 }), B.rect('right', 5.1, -.1, 5.1, 4.1, 71, 77, col, { s: 0 })] });
    for (const u of [1.2, 2.5, 3.8]) B.slab(u, 1.8, 68, .5, .4, 2, '#fff6c8', { mat: 'glas' });
  },

  airpump(B, o, D, col) {
    // luftpump: stolpe med display, mätare och en slang i hållare
    B.rbox(.3, .35, 0, .4, .3, 30, col, { r: .04, bev: 1.5, top: '#f4f1ea', deco: [B.rect('front', .36, .65, .64, .65, 16, 25, '#2e3a32', { s: 0 }), B.rect('front', .38, .65, .62, .65, 19, 23, '#7fd0ff', { s: 0 })] });
    B.cyl(.5, .66, 8, .06, .5, '#f4f1ea', { cap: '#f4f1ea' });
    mhSeg(B, .7, .5, 18, .9, .75, 6, .015, '#2e2e36'); mhSeg(B, .9, .75, 6, .8, .9, 2, .015, '#2e2e36');
    B.rbox(.7, .45, 16, .06, .1, 6, '#3b3b48', { r: .02, bev: .5 });
  },

  carwash(B, o, D, col) {
    // biltvätt: två väggar med fönster, fyra roterande borstar och tak med skylt
    for (const u of [0, 2.85]) B.rbox(u, 0, 0, .15, 4, 62, '#e8e4dc', { r: .02, bev: 1, deco: [B.rect(u ? 'left' : 'right', u ? u : .15, .3, u ? u : .15, 3.7, 40, 52, col, { s: 0 })] });
    for (const v of [1.1, 2.9]) for (const u of [.55, 2.45]) {
      B.cyl(u, v, 2, .3, 54, col, { cap: shade(col, .2), deco: null });
      B.leg(u, v, 56, 6, .03, MET2, { mat: 'metall' });
    }
    B.rbox(-.05, -.05, 62, 3.1, 4.1, 9, col, { r: .05, bev: 2, top: '#e8e4dc', deco: [{ f: 'front', fn: (c, P) => { const [x, y] = P(1.5, 4.05, 66); c.fillStyle = '#fff'; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('BILTVÄTT', x, y + 3); } }] });
  }
});
