/* Liv_Sim 2 – kyrkans möbler och kyrkogården omgjorda med de mjuka byggklossarna (mobelform.js): kyrktorn, gravsten,
   kyrkogårdsmur, grindstolpe, kyrkbänk, altare, altartavla, predikstol, orgel, dopfunt, ljusbärare och minneslund.
   Kyrkbänkens sitthöjd är 16 som förut. Tornurets visare är egna delar (mdHand). Blommor och gravljus på graven
   kommer och går med dagarna, så de ritas med kulor som inte cachas (kyFlame, B.ball). */
'use strict';

Object.assign(DRAW, {
  churchtower(B, o, D, col) {
    const slit = (z0, z1) => [B.rect('front', 1.3, 2.9, 1.7, 2.9, z0, z1, '#3b3b48'), B.rect('right', 2.9, 1.3, 2.9, 1.7, z0, z1, '#3b3b48')];
    // stensockel, vitputsat torn med ljudgluggar och lister, urtavla, kopparkrön, lanternin, spira, kula och kors
    B.rbox(0, 0, 0, 3, 3, 6, '#b9b2a6', { r: .04, bev: 1.5 });
    B.rbox(.1, .1, 6, 2.8, 2.8, 186, col, { r: .03, bev: 1.5, deco: [
      ...slit(40, 66), ...slit(92, 114),
      B.rect('front', 1.05, 2.9, 1.95, 2.9, 132, 162, '#4a4a56'), B.rect('right', 2.9, 1.05, 2.9, 1.95, 132, 162, '#4a4a56'),
      B.rect('front', 1.5, 2.9, 1.5, 2.9, 132, 162, '#2e2e36', { lw: .8 }), B.rect('right', 2.9, 1.5, 2.9, 1.5, 132, 162, '#2e2e36', { lw: .8 }),
      B.rect('front', 0, 2.9, 2.9, 2.9, 6, 12, '#d9d3c6', { s: 0 }), B.rect('right', 2.9, 0, 2.9, 2.9, 6, 12, '#d9d3c6', { s: 0 }),
      mdFace(1.5, 2.9, 174, 9, '#1f2a36', GOLD)] });
    for (const z of [84, 124]) B.rbox(.06, .06, z, 2.88, 2.88, 3, '#e8e2d6', { r: .03, bev: 1 });
    { const mins = minOfDay(G.t); mdHand(B, 1.5, 2.905, 174, (mins / 60) % 12 / 12 * Math.PI * 2, .11, .014, GOLD); mdHand(B, 1.5, 2.91, 174, mins % 60 / 60 * Math.PI * 2, .17, .01, GOLD); }
    B.rbox(0, 0, 192, 3, 3, 5, shade(KY_COPPER, -.1), { mat: 'metall', r: .04, bev: 1.5 });
    B.cyl(1.5, 1.5, 197, 1.3, 26, KY_COPPER, { top: .9, cap: KY_COPPER });   // lanternin
    B.cyl(1.5, 1.5, 223, .9, 105, KY_COPPER, { top: .02, cap: KY_COPPER });   // spiran
    B.orb(1.5, 1.5, 322, .08, GOLD);
    B.leg(1.5, 1.5, 328, 24, .03, GOLD, { mat: 'massing' }); B.rod(1.5, 1.28, 342, .44, .03, GOLD, { mat: 'massing', ax: 'v' });
  },

  gravestone(B, o, D, col) {
    const st = (o.st | 0) % 4, nm = o.nm || '', day = typeof dayOf === 'function' ? dayOf() : 0;
    // planteringen framför stenen, sedan en av fyra former med namnet ingraverat
    B.rbox(.12, .6, 0, .76, .36, 2, '#8a6a4a', { r: .04, bev: .6, top: '#6f9e5c' });
    const txt = { f: 'front', fn: (c, P) => { const [x, y] = P(.5, .62, st === 2 ? 9 : 15); c.fillStyle = col === '#3b3b48' ? '#e8e4dc' : '#2e2e36'; c.font = '700 6px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText(nm, x, y); } };
    const sten = { mat: 'marmor', r: .03, bev: 1 };
    if (st === 0) { B.rbox(.15, .36, 0, .7, .26, 3, shade(col, -.1), sten); B.rbox(.18, .38, 3, .64, .22, 19, col, { ...sten, deco: [txt] }); B.cyl(.5, .49, 20, .32, 7, col, { top: .2 }); }
    else if (st === 1) { B.rbox(.2, .4, 0, .6, .24, 5, shade(col, -.1), sten); B.rbox(.44, .45, 5, .12, .12, 34, col, sten); B.rbox(.3, .45, 26, .4, .12, 6, col, sten); }
    else if (st === 2) { B.rbox(.08, .38, 0, .84, .26, 3, shade(col, -.1), sten); B.rbox(.1, .4, 3, .8, .22, 12, col, { ...sten, r: .06, bev: 2.5, deco: [txt] }); }
    else { B.rbox(.3, .38, 0, .4, .32, 6, shade(col, -.1), sten); B.rbox(.36, .44, 6, .28, .2, 28, col, { ...sten, deco: [txt] }); B.cyl(.5, .54, 34, .14, 7, col, { top: .01 }); }
    if (o.fl != null && day - o.fl < 6) for (const [u, k] of [[.3, 0], [.5, 1], [.7, 2]]) B.ball(u, .78, 2, .07, ['#e2553f', '#f6d04d', '#ff7eb6'][k]);
    if (o.lj != null && day - o.lj < 3) { B.box(.74, .66, 2, .1, .1, 8, '#c0392b'); kyFlame(B, .79, .71, 10); }
  },

  churchwall(B, o, D, col) {
    // vitkalkad stenmur med fogar och ett krön av tegel
    B.rbox(0, .3, 0, 2, .4, 15, col, { r: .03, bev: 1, deco: [{ f: 'front', fn: (c, P) => { c.strokeStyle = shade(col, -.12); c.lineWidth = .6; for (let z = 4; z < 15; z += 4) { c.beginPath(); c.moveTo(...P(0, .7, z)); c.lineTo(...P(2, .7, z)); c.stroke(); } } }] });
    B.rbox(-.02, .25, 15, 2.04, .5, 3, KY_TILE, { r: .1, bev: 1.5 });
  },

  gatepost(B, o, D, col) {
    // murad stolpe med tegelhatt och en stenkula
    B.rbox(.22, .22, 0, .56, .56, 3, shade(col, -.08), { r: .03, bev: 1 });
    B.rbox(.25, .25, 3, .5, .5, 23, col, { r: .03, bev: 1 });
    B.rbox(.2, .2, 26, .6, .6, 3, KY_TILE, { r: .06, bev: 1.2 });
    B.orb(.5, .5, 29, .1, col);
  },

  pew(B, o, D, col) {
    // kyrkbänk: man sitter vänd mot altaret (åt -u). Gavlar med rundad topp, sits (sitthöjd 16), rygg och psalmbokshylla
    for (const v of [.05, 1.87]) B.rbox(.1, v, 0, .8, .08, 26, shade(col, -.12), { mat: 'tra', r: .06, bev: 3 });
    B.slab(.12, .1, 13, .62, 1.8, 3, col, { mat: 'tra' });
    B.rbox(.72, .1, 0, .14, 1.8, 36, col, { mat: 'tra', r: .03, bev: 1.2, deco: [B.rect('left', .72, .2, .72, 1.8, 20, 32, shade(col, -.1), { lw: .5 })] });
    B.slab(.86, .12, 26, .1, 1.76, 1.2, shade(col, -.12), { mat: 'tra' });
  },

  altar(B, o, D, col) {
    // stenpodium, altare med antependium och guldkors, vit duk, två ljusstakar och ett kors
    B.rbox(.1, .05, 0, .8, 1.9, 6, '#cfc6b8', { mat: 'marmor', r: .03, bev: 1 });
    B.rbox(.2, .15, 6, .65, 1.7, 26, KY_WHITE, { r: .02, bev: 1, deco: [B.rect('right', .85, .35, .85, 1.65, 10, 30, col), B.rect('right', .85, .9, .85, 1.1, 14, 26, GOLD, { s: 0 }), B.rect('right', .85, .8, .85, 1.2, 21, 23, GOLD, { s: 0 })] });
    B.drape(.18, .13, 26, .69, 1.74, 6, '#fff');
    for (const v of [.4, 1.6]) { B.cyl(.45, v, 32, .06, 1.5, GOLD, { top: .03 }); B.leg(.45, v, 33.5, 3, .02, GOLD, { mat: 'massing' }); B.cyl(.45, v, 36, .03, 12, '#fff'); kyFlame(B, .45, v, 48); }
    B.rbox(.38, .93, 32, .14, .14, 2, GOLD, { mat: 'massing', r: .03, bev: .6 });
    B.rbox(.43, .98, 34, .05, .05, 24, GOLD, { mat: 'massing', r: .01, bev: .3 }); B.rbox(.43, .85, 50, .05, .3, 3, GOLD, { mat: 'massing', r: .01, bev: .3 });
  },

  altarpiece(B, o, D, col) {
    // altartavla i förgylld ram med en målning, krön och en gloria
    B.rbox(0, .2, 26, .12, 2.6, 60, GOLD, { mat: 'massing', r: .02, bev: 1.5, deco: [B.rect('right', .12, .4, .12, 2.6, 30, 82, col), B.rect('right', .12, 1.15, .12, 1.85, 38, 76, '#f4e1c1'),
      B.rect('right', .12, 1.45, .12, 1.55, 44, 72, '#8f2f3a', { s: 0 }), B.rect('right', .12, 1.3, .12, 1.7, 62, 66, '#8f2f3a', { s: 0 })] });
    B.rbox(0, 1.1, 86, .12, .8, 8, GOLD, { mat: 'massing', r: .06, bev: 2 });
    B.rbox(0, .1, 22, .16, 2.8, 4, GOLD, { mat: 'massing', r: .02, bev: 1 });
  },

  pulpit(B, o, D, col) {
    // predikstol: pelare, korg med fält och guldlist, ljudtak med kula
    B.leg(.5, .5, 0, 34, .15, col, { top: .1, mat: 'traMork' });
    B.cyl(.5, .5, 26, .1, 8, col, { top: .4 });
    B.rbox(.1, .1, 34, .8, .8, 24, shade(col, .1), { mat: 'traMork', r: .08, bev: 1.5, deco: [B.rect('front', .2, .9, .8, .9, 38, 54, GOLD, { s: 0 }), B.rect('front', .26, .9, .74, .9, 40, 52, shade(col, .1), { s: 0 }), B.rect('right', .9, .2, .9, .8, 38, 54, GOLD, { s: 0 }), B.rect('right', .9, .26, .9, .74, 40, 52, shade(col, .1), { s: 0 })] });
    B.slab(.06, .06, 58, .88, .88, 2, GOLD, { mat: 'massing' });
    B.leg(.15, .15, 58, 38, .02, col, { mat: 'traMork' });
    B.rbox(.05, .05, 96, .9, .9, 5, col, { mat: 'traMork', r: .06, bev: 2 }); B.cyl(.5, .5, 101, .3, 4, shade(col, .1), { top: .05 }); B.orb(.5, .5, 104, .08, GOLD);
  },

  organ(B, o, D, col) {
    // orgelhus med spelbord och klaviatur, nio tennpipor med munnar och ett krön
    B.rbox(.05, .25, 0, 1.9, .7, 46, col, { mat: 'traMork', r: .02, bev: 1.2, deco: [B.rect('front', .4, .95, 1.6, .95, 22, 30, KY_WHITE), { f: 'front', fn: (c, P) => { c.strokeStyle = '#2e2e36'; c.lineWidth = .6; for (let u = .45; u < 1.6; u += .06) { c.beginPath(); c.moveTo(...P(u, .95, 25)); c.lineTo(...P(u, .95, 30)); c.stroke(); } } }] });
    for (let i = 0; i < 9; i++) { const u = .22 + i * .195, h = 18 + (4 - Math.abs(4 - i)) * 9; B.leg(u, .5, 46, h, .065, '#dfe4ec', { mat: 'metall' }); B.cyl(u, .5, 46 + h, .065, 3, '#dfe4ec', { top: .02 }); }
    B.rbox(.05, .2, 46, 1.9, .1, 6, shade(col, .12), { mat: 'traMork', r: .02, bev: 1, deco: [{ f: 'front', fn: (c, P) => { c.fillStyle = '#2e2e36'; for (let i = 0; i < 9; i++) { const [x, y] = P(.22 + i * .195, .3, 50); c.beginPath(); c.ellipse(x, y, 2, 1.2, 0, 0, 7); c.fill(); } } }] });
  },

  font(B, o, D, col) {
    // dopfunt i sten: fot, smal pelare och skål med vatten
    B.cyl(.5, .5, 0, .3, 4, '#b9b2a6', { top: .26 });
    B.leg(.5, .5, 4, 14, .16, col, { top: .12, mat: 'marmor' });
    B.cyl(.5, .5, 18, .14, 4, col, { top: .34 });
    B.cyl(.5, .5, 22, .36, 8, col, { cap: '#9fd8f0' });
    B.cyl(.5, .5, 30, .37, 1.5, shade(col, -.05), { cap: '#9fd8f0' });
  },

  candlestand(B, o, D, col) {
    // ljusbärare i smide: ben, sandbädd och fem tända ljus
    for (const [u, v] of [[.18, .33], [.82, .33], [.18, .67], [.82, .67]]) B.leg(u, v, 0, 22, .02, col, { mat: 'metall' });
    B.rod(.18, .5, 6, .64, .012, col, { mat: 'metall' });
    B.rbox(.08, .22, 22, .84, .56, 4, col, { mat: 'metall', r: .03, bev: 1, top: '#c9a27a', ins: .05 });
    for (let i = 0; i < 5; i++) { const u = .22 + i * .14, v = .36 + (i % 2) * .2; B.cyl(u, v, 26, .025, 7, '#fff'); kyFlame(B, u, v, 33); }
  },

  memorialgrove(B, o, D, col) {
    // gräsplätt, stenhäll med inskription, blommor och gravljus
    B.rbox(.1, .1, 0, 1.8, 1.8, 2, '#6f9e5c', { r: .1, bev: .6, top: '#8fbf6f' });
    B.cyl(1, 1, 2, .58, 3, shade(col, -.1), { top: .55 });
    B.cyl(1, 1, 5, .55, 13, col, { cap: shade(col, .1), deco: (c, x, y) => { c.fillStyle = '#2e2e36'; c.font = '700 6px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('MINNESLUND', x, y + 2); } });
    [[.35, 1.6], [1.65, 1.6], [.35, .4], [1.65, .45]].forEach(([u, v], i) => { B.leaf(u, v, 2, .14, i * 1.7, '#4fae5c', { tilt: .4, wid: .5, droop: .2 }); B.orb(u, v, 3, .09, ['#e2553f', '#f6d04d', '#ff7eb6', '#fff'][i], { squash: .7 }); });
    for (const u of [.75, 1.25]) { B.rbox(u, 1.65, 2, .1, .1, 8, '#c0392b', { mat: 'glas', r: .03, bev: .5 }); kyFlame(B, u + .05, 1.7, 10); }
  }
});
