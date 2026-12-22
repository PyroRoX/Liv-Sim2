/* Liv_Sim 2 – parker, torg, gator och skyltar omgjorda med de mjuka byggklossarna (mobelform.js): gatlykta, marknadsstånd,
   paviljong, rutschkana, sandlåda, avspärrning, klocktorn, korvkiosk, glassvagn, stadsfontän, fontän, damm, papperskorg,
   brandpost, elskåp, brevlåda, skräp, klottrat elskåp, blomlåda och de tre skyltarna.
   Klockans visare (mdHand), fontänernas vattenstrålar, lyktans sken och skylttexten (o.txt) ritas i delar som inte cachas eller ingår i nyckeln. */
'use strict';

Object.assign(DRAW, {
  streetlamp(B, o, D, col) {
    // fot, smal stolpe, arm och en lykta med glas som lyser på kvällen
    B.rbox(.38, .38, 0, .24, .24, 5, col, { mat: 'metall', r: .1, bev: 2 });
    B.leg(.5, .5, 5, 50, .028, col, { top: .018, mat: 'metall' });
    B.rod(.5, .5, 53, .14, .014, col, { mat: 'metall', ax: 'v' });
    B.cyl(.5, .64, 44, .07, 8, glow() ? '#ffe9a8' : '#e8eef2', { top: .09, cap: col });
    B.cyl(.5, .64, 52, .1, 2.5, col, { top: .03 });
  },

  stall(B, o, D, col) {
    const goods = [['#e2553f', '#5fbf6f', '#f2a541'], ['#f6d04d', '#fff'], ['#ff7eb6', '#e2553f', '#a05bd6'], ['#8a5a3b', '#d9a34a'], ['#5fbf6f', '#2f8f63'], ['#3fa7d6', '#f6d04d']][o.c % 6];
    // disk i trä med lådor av varor, fyra stolpar och ett randigt tak med kappa
    B.rbox(.2, .3, 0, 2.6, 1.3, 16, '#b5734a', { mat: 'tra', r: .03, bev: 1.2, top: '#c98d5a', deco: [B.rect('front', .3, 1.6, 2.7, 1.6, 3, 13, shade('#b5734a', -.12), { lw: .6 })] });
    for (let k = 0; k < 4; k++) B.rbox(.35 + k * .62, .45, 16, .5, .9, 2.5, '#8a5a3b', { mat: 'tra', r: .02, bev: .6, top: '#6b4a33' });
    for (let k = 0; k < 8; k++) B.orb(.6 + (k % 4) * .62, .65 + Math.floor(k / 4) * .5, 17, .1, goods[k % goods.length]);
    for (const u of [.24, 2.76]) for (const v of [.34, 1.56]) B.leg(u, v, 16, 22, .025, '#8a5a3b', { mat: 'tra' });
    B.rbox(.1, .15, 38, 2.8, 1.65, 3, '#fff', { mat: 'tyg', r: .02, bev: .8, deco: [0, 2, 4].map(j => B.rect('top', .1 + j * .467, .15, .1 + (j + 1) * .467, 1.8, 41, 41, col, { s: 0 })).concat([0, 2, 4].map(j => B.rect('front', .1 + j * .467, 1.8, .1 + (j + 1) * .467, 1.8, 38, 41, col, { s: 0 }))) });
  },

  pavilion(B, o, D, col) {
    // golv med kant, fyra vita pelare, takfot och ett tak i tre steg med spira
    B.rbox(.1, .1, 0, 2.8, 2.8, 5, '#f4f1ea', { mat: 'marmor', r: .06, bev: 1.5 });
    for (const [u, v] of [[.31, .31], [2.69, .31], [.31, 2.69], [2.69, 2.69]]) { B.leg(u, v, 5, 44, .07, '#fff', { top: .055, mat: 'marmor' }); B.rbox(u - .1, v - .1, 47, .2, .2, 3, '#fff', { mat: 'marmor', r: .03, bev: .8 }); }
    B.rbox(0, 0, 49, 3, 3, 4, '#fff', { mat: 'marmor', r: .05, bev: 1.2 });
    B.rbox(.05, .05, 53, 2.9, 2.9, 6, col, { r: .1, bev: 4, side: shade(col, -.12) });
    B.rbox(.45, .45, 59, 2.1, 2.1, 6, shade(col, .04), { r: .1, bev: 4 });
    B.rbox(.85, .85, 65, 1.3, 1.3, 6, shade(col, .08), { r: .1, bev: 4 });
    B.cyl(1.5, 1.5, 71, .3, 8, shade(col, .12), { top: .02 });
    B.orb(1.5, 1.5, 78, .05, GOLD);
  },

  slide(B, o, D, col) {
    // stege med pinnar, plattform med räcke och en rundad kana ner mot spelaren
    for (const u of [.15, .79]) B.leg(u, .14, 0, 38, .025, '#9aa3b0', { mat: 'metall' });
    for (let z = 6; z < 38; z += 8) B.rod(.15, .14, z, .64, .012, '#9aa3b0', { mat: 'metall' });
    B.rbox(.1, .1, 36, .8, .5, 3, col, { mat: 'plast', r: .05, bev: 1 });
    for (const u of [.12, .86]) { B.leg(u, .55, 39, 10, .015, '#9aa3b0', { mat: 'metall' }); mhSeg(B, u, .12, 49, u, .55, 49, .015, '#9aa3b0', { mat: 'metall' }); }
    for (let i = 0; i < 6; i++) { const v = .6 + i * .22, z = 32 - i * 6; B.rbox(.2, v, z, .6, .24, 3, shade(col, -.05), { mat: 'plast', r: .03, bev: 1, top: shade(col, .1) }); for (const u of [.19, .79]) B.rbox(u, v, z + 3, .03, .24, 3, col, { mat: 'plast', r: .01, bev: .5 }); }
    B.leg(.5, 1.82, 0, 4, .05, '#9aa3b0', { mat: 'metall' });
  },

  sandbox(B, o, D, col) {
    // låda av plank med hörnsitsar, sand, en röd hink, spade och en boll
    B.rbox(.05, .1, 0, 1.9, .8, 6, col, { mat: 'tra', r: .02, bev: .8, top: '#f2d78a', ins: .08 });
    for (const [u, v] of [[.05, .1], [1.69, .1], [.05, .64], [1.69, .64]]) B.slab(u, v, 6, .26, .26, 1.2, shade(col, .08), { mat: 'tra' });
    B.cyl(.75, .45, 5, .1, 6, '#e2553f', { top: .13, cap: '#c94532' });
    mhSeg(B, 1.05, .55, 5.5, 1.3, .38, 7, .015, '#3fa7d6', { mat: 'plast' });
    B.orb(1.45, .5, 5, .08, '#3fa7d6');
  },

  rope(B, o, D, col) {
    // tre guldstolpar på fötter, rep som hänger i båge mellan dem
    for (const u of [.15, 1, 1.85]) { B.cyl(u, .5, 0, .1, 2, GOLD, { top: .07, cap: GOLD }); B.leg(u, .5, 2, 20, .025, GOLD, { mat: 'massing' }); B.orb(u, .5, 21, .04, GOLD); }
    for (const u of [.15, 1]) { mhSeg(B, u, .5, 19, u + .43, .5, 14.5, .022, col, { mat: 'sammet' }); mhSeg(B, u + .43, .5, 14.5, u + .85, .5, 19, .022, col, { mat: 'sammet' }); }
  },

  clocktower(B, o, D, col) {
    // tegeltorn med sockel, list, upplysta fönster, urtavla på två sidor och ett koppartak med spira
    B.rbox(.06, .06, 0, .88, .88, 8, shade(col, -.15), { mat: 'marmor', r: .03, bev: 1.5 });
    B.rbox(.1, .1, 8, .8, .8, 132, col, { r: .02, bev: 1, deco: [{ f: 'front', fn: (c, P) => { for (const z of [40, 80]) poly(c, [P(.38, .9, z), P(.62, .9, z), P(.62, .9, z + 18), P(.38, .9, z + 18)], litWin(z), OUT, 1); } }, { f: 'right', fn: (c, P) => { for (const z of [40, 80]) poly(c, [P(.9, .38, z), P(.9, .62, z), P(.9, .62, z + 18), P(.9, .38, z + 18)], litWin(z), OUT, 1); } }] });
    B.rbox(.05, .05, 100, .9, .9, 3, shade(col, .12), { r: .02, bev: .8 });
    B.rbox(.04, .04, 138, .92, .92, 4, shade(col, .12), { r: .02, bev: .8 });
    B.rbox(.3, .9, 106, .4, .03, 24, shade(col, .12), { r: .1, bev: .5, deco: [mdFace(.5, .93, 118, 10, '#fff', GOLD)] });
    { const mins = minOfDay(G.t); mdHand(B, .5, .935, 118, (mins / 60) % 12 / 12 * Math.PI * 2, .1, .012, '#222'); mdHand(B, .5, .94, 118, mins % 60 / 60 * Math.PI * 2, .16, .008, '#222'); }
    B.rbox(.02, .02, 142, .96, .96, 5, '#3f6f7a', { mat: 'metall', r: .04, bev: 1.5 });
    B.cyl(.5, .5, 147, .44, 22, '#3f6f7a', { top: .04, cap: '#3f6f7a' });
    B.leg(.5, .5, 168, 10, .012, GOLD, { mat: 'massing' }); B.orb(.5, .5, 172, .04, GOLD);
  },

  kiosk(B, o, D, col) {
    const open = !PLACES.torg || isOpen(PLACES.torg);
    // kiosk med sockel, försäljningslucka med disk, tak med kappa och skylt
    B.rbox(.1, .1, 0, 2.2, 1.4, 4, '#cfc8bc', { mat: 'marmor', r: .02, bev: 1 });
    B.rbox(.1, .1, 4, 2.2, 1.4, 30, '#f4f1ea', { r: .03, bev: 1, deco: [B.rect('front', .3, 1.5, 2.1, 1.5, 14, 28, open ? '#ffd98a' : '#9a9aa6', { lw: .8 }), B.rect('front', .1, 1.5, 2.3, 1.5, 4, 7, col, { s: 0 })] });
    B.slab(.2, 1.45, 14, 2, .2, 2, '#c9ced6', { mat: 'metall' });
    B.rbox(0, 0, 34, 2.4, 1.8, 4, col, { r: .04, bev: 1.5 });
    B.rbox(-.02, 1.7, 31, 2.44, .12, 4, col, { r: .02, bev: .8 });
    B.rbox(.6, 1.52, 38, 1.2, .08, 13, col, { r: .03, bev: 1, deco: [{ f: 'front', fn: (c, P) => { const [x, y] = P(1.2, 1.6, 44.5); c.fillStyle = '#fff'; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(D.txt || '', x, y); } }] });
  },

  icecart(B, o, D, col) {
    if (seasonOf()[0] === 'vinter') return;
    // vagn med två hjul, handtag, frysdisk med lock och ett parasoll
    B.rbox(.1, .2, 8, 1.2, .6, 16, '#fff', { mat: 'plast', r: .06, bev: 2, deco: [B.rect('front', .2, .8, 1.2, .8, 12, 20, col, { s: 0 })] });
    for (const u of [.35, 1.05]) { B.cyl(u, .84, 0, .14, 3, '#3b3b48', { top: .14, cap: '#6b6b78' }); }
    B.cushion(.2, .26, 24, 1, .48, 2, '#c9ced6', { r: .1, mat: 'metall', seam: false });
    mhSeg(B, 1.3, .3, 16, 1.5, .3, 26, .015, '#9aa3b0', { mat: 'metall' }); mhSeg(B, 1.3, .7, 16, 1.5, .7, 26, .015, '#9aa3b0', { mat: 'metall' }); B.rod(1.5, .3, 25.7, .4, .02, '#3b3b48', { mat: 'plast', ax: 'v' });
    B.leg(.7, .5, 24, 24, .015, '#9aa3b0', { mat: 'metall' });
    B.cyl(.7, .5, 46, .58, 8, col, { top: .04, cap: col });
  },

  cityfountain(B, o, D, col) {
    // stor bassäng med kant, mittpelare och antingen en staty eller en övre skål; vattnet rör sig
    B.rbox(.05, .05, 0, 1.9, 1.9, 9, '#cfc6d8', { mat: 'marmor', r: .15, bev: 2, top: '#7cc7ef', ins: .12 });
    if (!B.group) B.custom(.2, .2, 1.6, 1.6, 9, 10, (c, P) => { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; const [x, y] = P(1, 1, 9); for (let i = 0; i < 2; i++) { const k = (R.time * .8 + i * .5) % 1; c.beginPath(); c.ellipse(x, y, 10 + k * 30, (10 + k * 30) / 2, 0, 0, 7); c.stroke(); } });
    B.leg(1, 1, 9, 15, .18, '#b9b2a6', { top: .14, mat: 'marmor' });
    if (o.c % 2) { B.rbox(.86, .86, 24, .28, .28, 3, '#b9b2a6', { mat: 'marmor', r: .04, bev: 1 }); B.leg(1, 1, 27, 14, .09, '#7fa69a', { top: .06, mat: 'metall' }); B.orb(1, 1, 39, .12, '#7fa69a'); }
    else { B.cyl(1, 1, 22, .2, 3, '#cfc6d8', { top: .42 }); B.cyl(1, 1, 25, .42, 2, '#cfc6d8', { cap: '#9fd8f0' }); B.orb(1, 1, 26, .1, '#d6f1fb'); if (!B.group) msJets(B, 1, 1, 30, 22, .7); }   // vattnet rör sig bara i 2D
  },

  fountain(B, o, D, col) {
    // marmorfontän: bassäng, pelare, övre skål med guldknopp och strålar som faller ner i ringar
    B.cyl(.5, .5, 0, .44, 3, shade(col, -.08), { top: .44 });
    B.cyl(.5, .5, 3, .44, 7, col, { cap: '#7fc6e8', deco: (c, x, y, rx, ry) => { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; const t = R.time * 2; for (let i = 0; i < 2; i++) { const k = ((t + i * .5) % 1); c.beginPath(); c.ellipse(x, y, rx * (.3 + k * .6), ry * (.3 + k * .6), 0, 0, 7); c.stroke(); } } });
    B.leg(.5, .5, 10, 20, .08, col, { top: .05, mat: 'marmor' });
    B.cyl(.5, .5, 30, .08, 2, col, { top: .2 }); B.cyl(.5, .5, 32, .2, 4, col, { cap: '#7fc6e8' });
    B.leg(.5, .5, 36, 10, .04, col, { top: .025, mat: 'marmor' }); B.ball(.5, .5, 45, .06, GOLD);
    msJets(B, .5, .5, 50, 24, .4);
  },

  pond(B, o, D, col) {
    const ice = seasonOf()[0] === 'vinter';
    // sandkant med stenar, vatten (is på vintern), näckrosor och vass i två hörn
    B.cyl(1.5, 1.5, 0, 1.42, .5, '#c9b98a', { cap: '#c9b98a' });
    B.cyl(1.5, 1.5, .5, 1.28, .4, ice ? '#dfeff6' : col, { cap: ice ? '#e9f5fa' : col });
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + .3; B.ball(1.5 + Math.cos(a) * 1.36, 1.5 + Math.sin(a) * 1.36, 0, .07 + (i % 3) * .02, i % 2 ? '#9a9aa6' : '#b9b2a6', { squash: .6 }); }
    if (!ice) for (const [u, v, c2] of [[1.1, 1.3, '#4f9f4f'], [1.9, 1.8, '#4f9f4f'], [1.5, 1.1, '#fff'], [2, 1.3, '#f6d04d']]) B.ball(u, v, .9, .07, c2, { squash: .5 });
    for (const [u, v] of [[.35, 1.9], [2.55, .9]]) for (let i = 0; i < 4; i++) { B.leg(u + i * .06, v, 0, 12 + i * 3, .012, '#4f8f3f'); if (i === 1) B.leg(u + i * .06, v, 9 + i * 3, 6, .018, '#7a4f33', { mat: 'traMork' }); }
  },

  bin(B, o, D, col) {
    // papperskorg på stolpe, med svart insats och lock med inkast
    B.leg(.5, .3, 0, 24, .025, '#6b6b78', { mat: 'metall' });
    B.cyl(.5, .52, 2, .19, 18, col, { top: .2, cap: '#2e2e36', deco: (c, x, y, rx, ry) => { c.fillStyle = '#16161c'; c.beginPath(); c.ellipse(x, y, rx * .75, ry * .75, 0, 0, 7); c.fill(); } });
    B.cyl(.5, .52, 20, .2, 1.5, shade(col, -.15), { top: .2 });
  },

  hydrant(B, o, D, col) {
    // brandpost med fot, kropp, rundad topp med mutter och två sidouttag
    B.cyl(.5, .5, 0, .17, 2, shade(col, -.15), { top: .16 });
    B.cyl(.5, .5, 2, .13, 12, col, { top: .12 });
    B.cyl(.5, .5, 13, .15, 1.5, shade(col, -.15));
    B.ball(.5, .5, 11, .12, col, { squash: .8 });
    B.rod(.3, .5, 6.5, .4, .045, shade(col, -.1), { mat: 'metall' });
    B.cyl(.5, .5, 20, .035, 3, '#f4f1ea');
  },

  utility(B, o, D, col) {
    // elskåp med sockel, två dörrar, ventilationsspringor och blixtskylt
    B.rbox(.18, .3, 0, .64, .4, 3, shade(col, -.25), { mat: 'metall', r: .02, bev: .8 });
    B.rbox(.2, .32, 3, .6, .36, 27, col, { mat: 'metall', r: .02, bev: 1, top: shade(col, .1), deco: [B.rect('front', .23, .68, .49, .68, 6, 27, shade(col, -.06), { lw: .6 }), B.rect('front', .51, .68, .77, .68, 6, 27, shade(col, -.06), { lw: .6 }),
      { f: 'front', fn: (c, P) => { c.strokeStyle = shade(col, -.3); c.lineWidth = .8; for (let z = 22; z < 26; z += 1.5) { c.beginPath(); c.moveTo(...P(.28, .68, z)); c.lineTo(...P(.44, .68, z)); c.stroke(); } const [x, y] = P(.64, .68, 17); poly(c, [[x - 4, y - 4], [x + 4, y - 4], [x, y + 3]], '#f6d04d', OUT, .6); c.fillStyle = '#2e2e36'; c.font = '7px sans-serif'; c.textAlign = 'center'; c.fillText('⚡', x, y + .5); } }] });
    B.slab(.17, .29, 30, .66, .42, 1.5, shade(col, -.15), { mat: 'metall' });
  },

  citymail(B, o, D, col) {
    // som hemmets brevlåda, men flaggan är alltid uppe
    B.leg(.5, .5, 0, 26, .035, WOOD, { mat: 'tra' });
    B.rbox(.3, .3, 26, .4, .4, 14, col, { mat: 'metall', r: .04, bev: 5, deco: [B.rect('front', .36, .7, .64, .7, 29, 33, shade(col, -.25), { lw: .6 })] });
    B.rbox(.7, .4, 32, .04, .06, 16, '#e2553f', { mat: 'plast', r: .01, bev: .5 }); B.rbox(.7, .4, 42, .04, .16, 6, '#e2553f', { mat: 'plast', r: .01, bev: .5 });
  },

  smLitter(B, o, D, col) {
    // två knutna sopsäckar, burkar och en tidning
    B.cushion(.12, .28, 0, .42, .4, 12, '#2e2e36', { r: .2, mat: 'plast', seam: false }); B.orb(.33, .48, 11, .05, '#2e2e36');
    B.cushion(.32, .5, 0, .3, .3, 8, '#3b3b48', { r: .15, mat: 'plast', seam: false });
    B.cyl(.7, .4, 0, .06, 6, '#e2553f', { cap: '#c9ced6' }); B.rod(.6, .72, 0, .16, .045, '#b9c0cc', { mat: 'metall' });
    B.slab(.45, .78, 0, .3, .18, .6, '#f4f1ea', { r: .01, deco: [B.rect('top', .48, .8, .7, .82, .6, .6, '#9a9aa6', { s: 0 })] });
  },

  smCabinet(B, o, D, col) {
    const tags = o.kl ? [{ f: 'front', fn: (c, P) => { c.lineWidth = 2.2; c.lineCap = 'round'; for (const [i, k] of [[0, '#ff5fa2'], [1, '#3fd6c8'], [2, '#f6d02a']]) { const a = P(.28 + i * .14, .72, 8 + i * 6), b = P(.4 + i * .14, .72, 18 + i * 4); c.strokeStyle = k; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + 6, a[1] - 9, b[0], b[1]); c.stroke(); } } }] : [];
    // elskåp med klotter på dörren och tak som sticker ut
    B.rbox(.2, .3, 0, .6, .42, 30, col, { mat: 'metall', r: .02, bev: 1, deco: [B.rect('front', .24, .72, .76, .72, 3, 27, shade(col, -.06), { lw: .6 }), ...tags] });
    B.slab(.17, .27, 30, .66, .48, 2, shade(col, -.15), { mat: 'metall' });
  },

  smPlanter(B, o, D, col) {
    // upphöjd låda av plank med jord och sommarblommor på stjälkar
    B.rbox(.05, .2, 0, 1.9, .6, 13, col, { mat: 'tra', r: .02, bev: .8, top: '#6b4a33', ins: .05, deco: [B.rect('front', .05, .8, 1.95, .8, 4, 4.6, shade(col, -.2), { s: 0 }), B.rect('front', .05, .8, 1.95, .8, 8.5, 9.1, shade(col, -.2), { s: 0 })] });
    for (let i = 0; i < 6; i++) { const u = .25 + i * .3, v = .45 + (i % 2) * .12; B.leg(u, v, 13, 4, .012, '#3f9f5f'); B.leaf(u, v, 14, .1, i * 1.3, '#4fae5c', { tilt: .5, wid: .5, droop: .2 }); B.orb(u, v, 15, .08, ['#ff7eb6', '#f6d04d', '#e2553f', '#a05bd6', '#fff', '#ff9f43'][(i + (o.c || 0)) % 6], { squash: .7 }); }
  },

  signpost(B, o, D, col) {
    const bg = o.bg || col, fg = o.fg || '#fff';
    // skylt med ram på en stolpe; texten väljer spelaren
    B.leg(.5, .5, 0, 46, .035, '#3b3b48', { mat: 'metall' }); B.orb(.5, .5, 58, .035, '#3b3b48');
    B.rbox(.06, .42, 40, .88, .1, 20, bg, { r: .03, bev: 1.5, side: shade(bg, -.25), deco: [signFace(B, o, D, .06, .94, .52, 40, 60, bg, fg)] });
  },

  wallsign(B, o, D, col) {
    const bg = o.bg || col, fg = o.fg || '#fff';
    // väggskylt med rundade hörn och två skruvar
    B.rbox(.06, 0, 40, .88, .06, 18, bg, { r: .03, bev: 1.5, side: shade(bg, -.25), deco: [signFace(B, o, D, .06, .94, .06, 40, 58, bg, fg), mnKnob(.1, .06, 55, '#c9ced6', .6), mnKnob(.9, .06, 55, '#c9ced6', .6)] });
  },

  asign(B, o, D, col) {
    const bg = o.bg || col, fg = o.fg || '#fff';
    // gatupratare: två lutande skivor som ett A, texten på framsidan
    B.rbox(.22, .32, 0, .56, .12, 28, '#2e2e36', { r: .02, bev: 1 });
    B.rbox(.2, .5, 0, .6, .16, 30, '#3b3b48', { r: .02, bev: 1, deco: [B.rect('front', .24, .66, .76, .66, 6, 28, bg, { s: 0 }), signFace(B, o, D, .24, .76, .66, 6, 28, bg, fg)] });
    B.rod(.2, .45, 30, .6, .025, '#2e2e36', { mat: 'metall' });
  }
});

// fontänernas strålar: tunna bågar som faller i en ring, egen del som inte cachas
function msJets(B, u, v, z, h, rad) {
  B.custom(u - rad - .1, v - rad - .1, rad * 2 + .2, rad * 2 + .2, z - h, z + 4, (c, P) => {
    const [x, y] = P(u, v, z); c.strokeStyle = 'rgba(150,210,255,.85)'; c.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + R.time, dx = Math.cos(a) * rad * 40, dy = Math.sin(a) * rad * 20; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * .6, y - 8, x + dx, y + h + dy); c.stroke(); }
  });
}
