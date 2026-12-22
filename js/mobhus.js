/* Liv_Sim 2 – husdjur, garage och våningar omgjorda med de mjuka byggklossarna (mobelform.js):
   matskålar, djurbäddar, klösträd, hundkoja, cykel, förrådshylla, frysbox, basketkorg, hissar och trappor.
   Trappstegen har samma höjder som förut (figurerna går på dem). */
'use strict';

// ring av korta stag runt (uc, vc, zc): liggande (basketkorg) eller stående i u-z (hjul)
function mhRing(B, uc, vc, zc, r, col, n, rr, vert) {
  const pt = i => { const a = i / n * Math.PI * 2; return vert ? [uc + Math.cos(a) * r, vc, zc + Math.sin(a) * r * 45] : [uc + Math.cos(a) * r, vc + Math.sin(a) * r, zc]; };
  for (let i = 0; i < n; i++) { const [a, b, c] = pt(i), [d, e, f] = pt(i + 1); mhSeg(B, a, b, c, d, e, f, rr, col, { mat: 'metall' }); }
}

Object.assign(DRAW, {
  petbowl(B, o, D, col) {
    const auto = D.auto;
    // matautomat med glasbehållare, skål med mat (ritas om när den fylls) och en vattenskål
    if (auto) {
      B.rbox(.22, .18, 0, .56, .3, 8, col, { mat: 'metall', r: .04, bev: 1 });
      B.rbox(.26, .2, 8, .48, .26, 18, '#bfe8f7', { mat: 'glas', r: .05, bev: 1, deco: [B.rect('front', .3, .46, .7, .46, 9, 15, '#9c5b2e', { s: 0 })] });
      B.rbox(.24, .18, 26, .52, .3, 4, col, { mat: 'metall', r: .05, bev: 1.5 });
    }
    B.cyl(.5, .66, 0, .2, 6, col, { top: .23, deco: (c, x, y, rx, ry) => { const n = o.food || 0, max = D.bowl; c.beginPath(); c.ellipse(x, y + 1, rx * .78, ry * .7, 0, 0, 7); c.fillStyle = '#e9e1d2'; c.fill(); if (n > 0) { c.fillStyle = '#9c5b2e'; const k = Math.min(1, n / Math.min(max, 4)); for (let i = 0; i < 4 + k * 8; i++) { const a = i * 2.4, r = (i % 4) / 4; c.beginPath(); c.arc(x + Math.cos(a) * rx * .55 * r, y + 1 + Math.sin(a) * ry * .45 * r - k * 2, 1.6, 0, 7); c.fill(); } } } });
    if (!auto) B.cyl(.18, .6, 0, .1, 4, '#bfe8f7', { top: .12, cap: '#9fd3e6' });
  },

  petbed(B, o, D, col) {
    const lv = D.lv || 1;
    // rund bädd med kant och mjuk botten; Hertiginnan i sammet med guldkant och kuddar, Kungapudeln med himmel i guld
    if (lv >= 4) {
      for (const [u, v] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { B.leg(u, v, 0, 34, .025, GOLD, { mat: 'massing' }); B.ball(u, v, 33, .035, GOLD); }
      B.drape(.1, .1, 30, .8, .8, 6, shade(col, .1), { folds: 4, amp: .02, mat: 'sammet' });
    }
    if (lv >= 3) B.slab(.1, .1, 0, .8, .8, 1.5, GOLD, { mat: 'massing', r: .38 });
    B.cushion(.1, .1, lv >= 3 ? 1.5 : 0, .8, .8, lv >= 3 ? 8 : 7, col, { r: .38, mat: lv >= 3 ? 'sammet' : 'tyg' });
    B.cushion(.24, .24, lv >= 3 ? 4 : 3, .52, .52, 4, lv >= 3 ? '#fff6e6' : shade(col, .35), { r: .25, mat: 'tyg', seam: false });
    if (lv >= 3) for (const u of [.3, .55]) B.cushion(u, .2, 8, .16, .1, 4, lv >= 4 ? GOLD : shade(col, .2), { r: .04, mat: 'sammet', seam: false });
  },

  cattree(B, o, D, col) {
    const lv = D.lv || 1, top = lv >= 3 ? 52 : 40, rope = '#d9c08a', top2 = shade(D.cols[(o.c + 1) % D.cols.length] || col, .2);
    // klädd fot, stolpe med sisalrep, (Tornet: koja med hål och en extra stolpe), rund topp med kant och en boll i snöre
    B.rbox(.08, .08, 0, .84, .84, 5, col, { mat: 'tyg', r: .06, bev: 1.5 });
    B.leg(.5, .5, 5, top - 5, .1, rope, { mat: 'tyg' });
    if (lv >= 3) {
      B.rbox(.12, .12, 22, .48, .5, 14, shade(col, -.1), { mat: 'tyg', r: .06, bev: 2, deco: [{ f: 'front', fn: (c, P) => { const [x, y] = P(.36, .62, 28.5); c.beginPath(); c.ellipse(x, y, 5, 4.5, 0, 0, 7); c.fillStyle = '#3b2f4a'; c.fill(); } }] });
      B.leg(.78, .3, 5, 30, .04, rope, { mat: 'tyg' }); B.cushion(.64, .16, 35, .28, .28, 3, col, { r: .12, mat: 'tyg', seam: false });
    }
    B.cushion(.18, .18, top, .64, .64, 4, top2, { r: .3, mat: 'tyg' });
    B.leg(.8, .66, top - 12, 12, .004, '#c9ced6'); B.ball(.8, .66, top - 16, .045, '#ff7eb6');
  },

  doghouse(B, o, D, col) {
    const wood = '#e9c08a';
    // hus i trä med valv till dörr och namnskylt, rundat tak som sticker ut
    B.rbox(.12, .14, 0, .76, .72, 24, wood, { mat: 'traLjus', r: .02, bev: .8, deco: [{ f: 'front', fn: (c, P) => {
      c.beginPath(); const a = P(.36, .86, 0), b = P(.64, .86, 0), m = P(.5, .86, 13); c.moveTo(...a); c.lineTo(...P(.36, .86, 11)); c.quadraticCurveTo(m[0] - 6, m[1] - 8, ...P(.5, .86, 17)); c.quadraticCurveTo(m[0] + 6, m[1] - 8, ...P(.64, .86, 11)); c.lineTo(...b); c.closePath(); c.fillStyle = '#2e241e'; c.fill(); c.strokeStyle = OUT; c.lineWidth = .8; c.stroke();
      poly(c, [P(.38, .86, 19), P(.62, .86, 19), P(.62, .86, 23), P(.38, .86, 23)], '#fff6e6', OUT, .6);
      const [x, y] = P(.5, .86, 21); c.font = 'bold 4px Nunito,sans-serif'; c.fillStyle = OUT; c.textAlign = 'center'; c.fillText('VOFF', x, y + 1.4);
    } }] });
    B.rbox(.05, .06, 24, .9, .88, 14, col, { mat: 'tra', r: .03, bev: 8.4 });
    B.ball(.5, .5, 36, .04, shade(col, -.2), { squash: .6 });
  },

  bike(B, o, D, col) {
    const v = .47, K = '#2a2a33', S = '#9aa3b0', M = { mat: 'metall' };
    // hjul med däck och fälg, ram i rör, sadel, styre, pedaler och pakethållare
    for (const u of [.25, .77]) { B.rod(u, v - .02, .45, .04, .19, K, { mat: 'plast', ax: 'v' }); B.rod(u, v - .025, 1.8, .05, .16, '#c9ced6', { mat: 'metall', ax: 'v' }); B.rod(u, v - .04, 7.6, .08, .03, S, { ...M, ax: 'v' }); }
    const p = { hub: [.25, 9], bb: [.47, 10], seat: [.42, 25], head: [.72, 25], hb: [.74, 19], fh: [.77, 9] };
    for (const [a, b] of [['bb', 'seat'], ['seat', 'head'], ['bb', 'hb'], ['hub', 'bb'], ['hub', 'seat'], ['hb', 'fh']]) mhSeg(B, p[a][0], v, p[a][1], p[b][0], v, p[b][1], .018, col, { mat: 'plast' });
    mhSeg(B, .74, v, 19, .71, v, 30, .016, S, M);
    B.rod(.71, v - .2, 29.4, .4, .014, K, { mat: 'plast', ax: 'v' });
    for (const dv of [-.2, .2]) B.rod(.71, v + dv - .03, 29.2, .06, .02, K, { mat: 'lader', ax: 'v' });
    mhSeg(B, .42, v, 25, .41, v, 27, .012, S, M);
    B.cushion(.33, v - .05, 27, .17, .1, 2.5, K, { r: .04, mat: 'lader', seam: false });
    B.rod(.47, v - .09, 9.2, .18, .012, S, { ...M, ax: 'v' });
    for (const dv of [-.1, .08]) B.rbox(.43, v + dv, 8.6, .08, .04, 1.2, K, { mat: 'plast', r: .01, bev: .3 });
    B.slab(.12, v - .06, 19, .26, .12, 1, S, M); mhSeg(B, .14, v, 19, .25, v, 9, .01, S, M);
  },

  storeshelf(B, o, D, col) {
    // metallhylla med fyra stolpar, tre hyllplan och kartonger med tejp
    for (const [u, v] of [[.08, .13], [1.92, .13], [.08, .85], [1.92, .85]]) B.leg(u, v, 0, 62, .025, col, { mat: 'metall' });
    for (const z of [4, 24, 44]) B.slab(.05, .1, z, 1.9, .77, 2, shade(col, -.1), { mat: 'metall' });
    const BX = ['#c98d5a', '#b5734a', '#e0b25a', '#5fbf6f', '#3fa7d6', '#d8cfc0'];
    [4, 24, 44].forEach((z, row) => { let u = .12; for (let i = 0; i < 4 && u < 1.8; i++) {
      const w = Math.min(.3 + hash(row, i) * .25, 1.88 - u), h = 9 + hash(i, row + 3) * 8, bc = BX[(row * 3 + i) % BX.length], u0 = u;
      B.rbox(u, .2, z + 2, w, .55, h, bc, { mat: 'traLjus', r: .01, bev: .5, deco: [B.rect('top', u0 + w / 2 - .03, .2, u0 + w / 2 + .03, .75, z + 2 + h, z + 2 + h, shade(bc, .25), { s: 0 }), B.rect('front', u0 + w / 2 - .03, .75, u0 + w / 2 + .03, .75, z + 2 + h * .6, z + 2 + h, shade(bc, .25), { s: 0 })] });
      u += w + .06;
    } });
  },

  chestfreezer(B, o, D, col) {
    // sockel, låda i plåt, lock med handtag och en grön lampa (ovansidan på höjd 30 som förut)
    B.rbox(.1, .17, 0, 1.8, .68, 3, '#3b3b48', { mat: 'plast', r: .03, bev: .6 });
    B.rbox(.08, .15, 3, 1.84, .72, 24, col, { mat: 'plast', r: .04, bev: 1.2, deco: [B.rect('front', .14, .87, .5, .87, 18, 25, shade(col, -.06), { lw: .6 }), B.rect('front', .3, .87, .38, .87, 21, 23, '#5fbf6f', { s: 0 })] });
    B.slab(.06, .13, 27, 1.88, .76, 3, shade(col, .04), { mat: 'plast', r: .05 });
    B.rod(.7, .88, 25.5, .6, .016, '#9aa3b0', { mat: 'metall' });
  },

  hoop(B, o, D, col) {
    const K = '#3b3b48';
    // stolpe med fot, arm, skiva med ruta, ring och nät, och en boll på marken
    B.rbox(.35, .02, 0, .3, .2, 2.5, K, { mat: 'metall', r: .03, bev: .6 });
    B.leg(.5, .12, 2.5, 80, .04, K, { mat: 'metall' });
    B.rbox(.47, .14, 70, .06, .18, 3, K, { mat: 'metall', r: .02, bev: .5 });
    B.rbox(.1, .3, 64, .8, .05, 28, '#f4f1ea', { mat: 'plast', r: .02, bev: 1, deco: [B.rect('front', .35, .35, .65, .35, 70, 82, '#f4f1ea', { s: col, lw: 2 })] });
    B.rbox(.47, .35, 66, .06, .05, 3, col, { mat: 'metall', r: .01, bev: .3 });
    mhRing(B, .5, .53, 68, .16, col, 10, .012, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; mhSeg(B, .5 + Math.cos(a) * .15, .53 + Math.sin(a) * .15, 68, .5 + Math.cos(a) * .08, .53 + Math.sin(a) * .08, 57, .004, '#f4f1ea'); }
    B.ball(.7, .85, 0, .1, '#f2a541');
  },

  lift(B, o, D, col) {
    const h = WALL_H - 2, dark = '#2e3440', lit = G && G.sims.some(s => s.ride && s.ride.o === o.id);
    if (D.glass) {
      // glashiss: golv och tak i mässing, fyra hörnstolpar, glasväggar och en lampa som tänds när den åker
      B.rbox(.04, .04, 0, .92, .92, 4, col, { mat: 'massing', r: .04, bev: 1 });
      for (const [u, v] of [[.08, .08], [.92, .08], [.08, .92], [.92, .92]]) B.leg(u, v, 4, h - 10, .025, col, { mat: 'massing' });
      B.rbox(.08, .08, 4, .84, .84, h - 10, null, { mat: 'glas', r: .02, bev: .3, deco: [B.rect('front', .5, .92, .5, .92, 6, h - 8, col, { lw: 1.4 }), B.rect('right', .92, .1, .92, .9, 30, 31, col)] });
      B.rbox(.04, .04, h - 6, .92, .92, 6, col, { mat: 'massing', r: .04, bev: 1.5 });
      B.box(.42, .962, h - 4, .16, .003, 3, lit ? '#ffd166' : '#5a6488', [], { noStroke: 1 });
      return;
    }
    // vanlig hiss: schakt med karm, skjutdörrar i stål, list och knapp på sidan; lampan ovanför tänds när den åker
    B.rbox(.02, .06, 0, .96, .88, h, col, { mat: 'plast', r: .02, bev: 1, deco: [
      B.rect('front', .1, .94, .9, .94, 64, 68, shade(col, -.15)),
      { f: 'right', pts: [[.98, .3, 34], [.98, .38, 34], [.98, .38, 44], [.98, .3, 44]], c: '#f4f1ea' }] });
    B.rbox(.12, .94, 2, .37, .02, 60, METAL, { mat: 'metall', r: .005, bev: .3 });
    B.rbox(.51, .94, 2, .37, .02, 60, METAL, { mat: 'metall', r: .005, bev: .3 });
    B.ball(1, .34, 38, .018, '#e2553f', { squash: .5 });
    B.box(.42, .942, 70, .16, .003, 5, lit ? '#ffd166' : dark, [], { noStroke: 1 });
  },

  // trappa: stegen stiger mot trappans bakre ände (v = 0) och slutar i golvhöjd på våningen ovanför
  stairs(B, o, D, col) {
    const n = 8, sd = 3 / n, rise = WALL_H / n, rail = D.steel ? '#2e2e36' : shade(col, -.2);
    for (let k = 0; k < n; k++) {
      const v = 3 - (k + 1) * sd, z1 = (k + 1) * rise;
      if (D.steel) { B.slab(.06, v, z1 - 5, .84, sd, 5, col, { mat: 'traMork', r: .02 }); }
      else B.rbox(.04, v, 0, .92, sd, z1, shade(col, -.12), { mat: 'tra', r: .01, bev: .8, top: col, deco: [B.rect('front', .04, v + sd, .96, v + sd, z1 - rise + 1, z1 - 1, shade(col, -.25), { lw: .6 })] });
      if (k % 2 === 1) B.leg(.93, v + sd / 2, z1, 30, .012, rail, { mat: D.steel ? 'metall' : 'tra' });
    }
    // bärbalk (Ek & Stål) och ledstång längs högra sidan
    if (D.steel) mhSeg(B, .5, 2.9, 0, .5, .1, WALL_H - 8, .06, '#2e2e36', { mat: 'metall' });
    mhSeg(B, .93, 3 - sd * 1.5, rise * 2 + 30, .93, sd * .5, WALL_H + 30, .016, rail, { mat: D.steel ? 'metall' : 'tra' });
  },

  // spiraltrappa: tolv steg runt en mittstolpe, varvet börjar framme till vänster
  spiral(B, o, D, col) {
    const n = D.via.length, tread = D.cols[1];
    B.leg(1, 1, 0, WALL_H + 30, .08, col, { mat: 'metall' });
    D.via.forEach(([u, v], k) => {
      const z1 = (k + 1) * WALL_H / n;
      B.slab(u - .25, v - .25, z1 - 4, .5, .5, 4, tread, { mat: 'tra', r: .06 });
      B.leg(u, v, 0, z1 - 4, .02, col, { mat: 'metall' });
    });
    // räcke: stolpar vid varje steg och en ledstång som följer varvet
    const out = D.via.map(([u, v], k) => { const du = u - 1, dv = v - 1, L = Math.hypot(du, dv) || 1; return [1 + du / L * .92, 1 + dv / L * .92, (k + 1) * WALL_H / n]; });
    out.forEach(([u, v, z], k) => { if (k % 2) B.leg(u, v, z, 28, .01, col, { mat: 'metall' }); if (k) mhSeg(B, out[k - 1][0], out[k - 1][1], out[k - 1][2] + 28, u, v, z + 28, .012, col, { mat: 'metall' }); });
  }
});
