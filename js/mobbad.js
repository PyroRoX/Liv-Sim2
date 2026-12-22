/* Liv_Sim 2 – badrummet omgjort med de mjuka byggklossarna (mobelform.js).
   Samma höjder som förut: toalettsits 17, badkarets botten z + 6 och kant z + 22, handfat 26.
   Vattenstrålarna i duschen är en effekt och får vara en platt bild i 3D. */
'use strict';

// kakel på en sida: fogar i rutnät
const mbTiles = (f, u0, u1, v0, v1, z0, z1, col, step = 6) => ({ f, fn: (c, P) => {
  c.strokeStyle = shade(col, -.18); c.lineWidth = .7; c.beginPath();
  const along = f === 'front' || f === 'back', v = v0, u = u0;
  for (let z = z0 + step; z < z1; z += step) { c.moveTo(...(along ? P(u0, v, z) : P(u, v0, z))); c.lineTo(...(along ? P(u1, v, z) : P(u, v1, z))); }
  const n = Math.round(((along ? u1 - u0 : v1 - v0)) / .15);
  for (let i = 1; i < n; i++) { const t = i / n; const a = along ? P(u0 + (u1 - u0) * t, v, z0) : P(u, v0 + (v1 - v0) * t, z0), b = along ? P(u0 + (u1 - u0) * t, v, z1) : P(u, v0 + (v1 - v0) * t, z1); c.moveTo(...a); c.lineTo(...b); }
  c.stroke();
} });
// kran: fot, pip och spak
function mbTap(B, u, v, z, h, col, mat, dv = .12) {
  B.cyl(u, v, z, .035, 1.5, col, { cap: shade(col, .15) });
  B.leg(u, v, z + 1.5, h, .018, col, { mat, top: .016 });
  B.rod(u, v, z + h, dv, .016, col, { mat, ax: 'v' });
  B.rod(u - .06, v - .015, z + h + 1.5, .06, .01, col, { mat });
}

Object.assign(DRAW, {
  toilet(B, o, D, col) {
    const lv = LX(D).lv, lux = lv >= 3, tr = lux ? GOLD : mnTrim(lv), por = lux ? col : '#fbfaf7';   // Guldtronen: guldbeslag
    // fot, skål med sits och lock, och cistern med spolknapp; Nivå 3 är kantig och mörk med krom
    B.rbox(.36, .4, 0, .28, .34, 12, por, { mat: 'keramik', r: lux ? .03 : .12, bev: 1 });
    B.rbox(.25, .3, 10, .5, .56, 5, por, { mat: 'keramik', r: lux ? .08 : .22, bev: 1.5 });
    B.rbox(.26, .32, 15, .48, .52, 2, lux ? '#2a2a30' : '#ffffff', { mat: lux ? 'plast' : 'keramik', r: lux ? .07 : .2, bev: .8, deco: [{ f: 'top', fn: (c, P) => {
      const [x, y] = P(.5, .6, 17); c.beginPath(); c.ellipse(x, y, 6.5, 4.2, 0, 0, 7); c.fillStyle = '#9fd3e6'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .7; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x - 2, y - 1, 2, 1, 0, 0, 7); c.fill(); } }] });
    B.rbox(.22, .06, 0, .56, .24, 30, por, { mat: 'keramik', r: lux ? .02 : .05, bev: 1.2 });
    B.slab(.2, .05, 30, .6, .26, 2.5, lux ? shade(col, .08) : '#ffffff', { mat: 'keramik', edge: lux ? tr : '#e8e4dc', deco: [B.rect('top', .44, .14, .56, .22, 32.5, 32.5, lux ? tr : '#c9ced6', { s: 1, lw: .5 })] });
    // toalettpapper på en hållare
    B.rod(.84, .55, 18, .1, .012, lux ? tr : '#c9ced6', { mat: 'metall', ax: 'v' });
    B.rod(.8, .58, 15, .08, .035, '#ffffff', { mat: 'tyg' });
  },

  shower(B, o, D, col) {
    const lv = LX(D).lv, lux = lv >= 3, tr = mnTrim(lv);
    // duschkar, två kaklade väggar, takdusch eller handdusch, blandare och glas framåt och åt sidan
    B.slab(.04, .04, 0, .92, .92, 4, lux ? '#e8e2d6' : '#ffffff', { mat: lux ? 'marmor' : 'keramik', edge: lux ? '#cfc8bb' : '#e2ddd2', deco: [B.rect('top', .44, .44, .56, .56, 4, 4, '#9aa3b2', { s: 1, lw: .5 })] });
    B.rbox(.04, .02, 4, .92, .06, 74, col, { mat: lux ? 'marmor' : 'keramik', r: .005, bev: .2, deco: lux ? [] : [mbTiles('front', .04, .96, .08, .08, 4, 78, col)] });
    B.rbox(.02, .04, 4, .06, .92, 74, col, { mat: lux ? 'marmor' : 'keramik', r: .005, bev: .2, deco: lux ? [] : [mbTiles('right', .08, .08, .08, .96, 4, 78, col)] });
    if (lux) {
      B.rbox(.47, .08, 60, .06, .06, 10, tr, { mat: 'metall', r: .02, bev: .3 });
      B.rod(.5, .08, 68, .34, .014, tr, { mat: 'metall', ax: 'v' });
      B.slab(.32, .3, 65, .36, .36, 2, tr, { mat: 'metall', deco: [B.rect('top', .36, .34, .64, .62, 65, 65, '#5a6270', { s: 0 })] });
      B.rbox(.66, .08, 28, .12, .04, 10, tr, { mat: 'metall', r: .02, bev: .4 });
      B.rbox(.2, .08, 34, .22, .1, 1, '#d8d2c8', { mat: 'marmor', r: .01, bev: .2 });
      for (const [u, cc] of [[.24, '#7fd3c9'], [.31, '#f4f1ea'], [.37, '#c98a3f']]) B.cyl(u, .13, 35, .025, 6, cc, { cap: '#3b3b48' });
    } else {
      B.rod(.5, .08, 30, .04, .012, '#c9ced6', { mat: 'metall', ax: 'v' }); B.rbox(.42, .08, 28, .16, .04, 5, '#c9ced6', { mat: 'metall', r: .02, bev: .4 });
      B.leg(.5, .1, 36, 26, .012, '#c9ced6', { mat: 'metall', top: .012 });
      B.cyl(.5, .2, 60, .07, 2.5, '#c9ced6', { top: .09, cap: '#9aa3b2' });
      B.rod(.5, .1, 61, .1, .012, '#c9ced6', { mat: 'metall', ax: 'v' });
    }
    if (o.on) B.custom(.3, .25, .4, .5, 10, 58, (c, P) => { c.strokeStyle = 'rgba(160,220,255,.8)'; c.lineWidth = 1.5; const t = R.time * 6; for (let i = 0; i < (lux ? 16 : 9); i++) { const u = .3 + (i % 4) * .13, v = .3 + Math.floor(i / 4) * .12, z = 56 - ((t * 20 + i * 7) % 48); const [x, y] = P(u, v, z); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 5); c.stroke(); } });
    B.box(.96, .04, 4, .04, .92, 70, GLASS, [], { alpha: .3 });
    B.box(.04, .94, 4, .92, .04, 70, GLASS, [{ f: 'front', fn: (c, P) => { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(...P(.2, .98, 50)); c.lineTo(...P(.32, .98, 66)); c.moveTo(...P(.26, .98, 44)); c.lineTo(...P(.34, .98, 55)); c.stroke(); } }], { alpha: .3 });
    for (const [u, v, w, d] of [[.96, .04, .04, .92], [.04, .94, .92, .04]]) B.slab(u, v, 74, w, d, 1, tr, { mat: 'metall' });
  },

  tub(B, o, D, col) {
    const lv = LX(D).lv, z = lv >= 4 ? 7 : 0, gold = lv >= 4, tm = gold ? GOLD : '#c9ced6', mm = gold ? 'massing' : 'metall';
    // lejonfötter i guld (nivå 4), botten, fyra väggar med rundad kant, vatten med skum när det är på
    if (gold) for (const [u, v] of [[.14, .16], [.86, .16], [.14, 1.84], [.86, 1.84]]) { B.leg(u, v, 0, z, .03, GOLD, { mat: 'massing', top: .05 }); B.ball(u, v, 0, .045, GOLD, { squash: .7 }); }
    B.rbox(.05, .05, z, .9, 1.9, 6, col, { mat: 'keramik', r: .2, bev: 1.5 });
    B.rbox(.05, .05, z + 6, .1, 1.9, 16, col, { mat: 'keramik', r: .05, bev: 3 }); B.rbox(.85, .05, z + 6, .1, 1.9, 16, col, { mat: 'keramik', r: .05, bev: 3 });
    B.rbox(.15, .05, z + 6, .7, .1, 16, col, { mat: 'keramik', r: .03, bev: 3 });
    B.rbox(.15, 1.85, z + 6, .7, .1, 16, col, { mat: 'keramik', r: .03, bev: 3, deco: gold ? [goldLine('front', .15, 1.95, .85, 1.95, z + 19, z + 20.5, GOLD)] : [] });
    if (o.on) B.slab(.15, .15, z + 13, .7, 1.7, 2, '#cdeefc', { mat: 'glas', deco: [{ f: 'top', fn: (c, P) => { c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const [x, y] = P(.22 + (i % 4) * .18, .3 + Math.floor(i / 4) * .55 + (i % 2) * .1, z + 15); c.beginPath(); c.arc(x, y, 2.4 + (i % 3), 0, 7); c.fill(); } } }] });
    else B.rbox(.15, .15, z + 6, .7, 1.7, .2, '#e8f4f8', { mat: 'keramik', r: .1, bev: .1, deco: [B.rect('top', .46, 1.6, .54, 1.68, z + 6.2, z + 6.2, '#9aa3b2', { s: 0 })] });
    // blandare och pip vid huvudänden, gummianka eller badborste
    mbTap(B, .5, .1, z + 22, 6, tm, mm, .14);
    for (const u of [.36, .64]) B.cyl(u, .1, z + 22, .03, 3, tm, { cap: shade(tm, .15) });
    if (o.on) B.ball(.6, 1.2, z + 14, .05, '#f6d04d');
    else B.rod(.88, .6, z + 22, .5, .014, '#c98d5a', { mat: 'tra', ax: 'v' });
  },

  basin(B, o, D, col) {
    const lv = LX(D).lv, lux = lv >= 3, tr = mnTrim(lv);
    if (lux) {
      // mörk kommod med låda, marmorskiva och en skål ovanpå; spegel med list och lampa
      B.rbox(.18, .15, 0, .64, .55, 20, '#2e2e36', { mat: 'traMork', r: .02, bev: .6, deco: [B.rect('front', .24, .7, .76, .7, 4, 17, shade('#2e2e36', .15), { lw: .7 }), B.rect('front', .42, .7, .58, .7, 12, 13, tr, { s: 0 })] });
      B.slab(.16, .13, 20, .68, .59, 3, col, { mat: 'marmor', edge: shade(col, -.15) });
      B.cyl(.5, .42, 23, .18, 4, '#fbfaf7', { top: .2, cap: '#e8f4f8', deco: (c, x, y, rx, ry) => { c.fillStyle = '#a9c4cf'; c.beginPath(); c.ellipse(x, y, rx * .75, ry * .75, 0, 0, 7); c.fill(); } });
      B.leg(.5, .17, 23, 10, .014, tr, { mat: 'metall', top: .014 }); B.rod(.5, .17, 32, .13, .014, tr, { mat: 'metall', ax: 'v' });
      B.rbox(.2, .02, 36, .6, .05, 30, '#2e2e36', { mat: 'metall', r: .02, bev: .5, deco: [B.rect('front', .23, .07, .77, .07, 38, 64, GLASS, { lw: .6 }), { f: 'front', pts: [[.28, .07, 56], [.36, .07, 63], [.4, .07, 61], [.32, .07, 53]], c: '#fff', s: 0, a: .7 }] });
      B.rbox(.3, .02, 66, .4, .1, 2.5, tr, { mat: 'metall', r: .03, bev: .5 });
      return;
    }
    // piedestal, handfat med blank skål, kran, och spegel med hylla
    B.cyl(.5, .4, 0, .1, 20, '#fbfaf7', { top: .07, cap: '#f4f1ea' });
    B.rbox(.2, .15, 20, .6, .5, 6, col, { mat: 'keramik', r: .15, bev: 2, deco: [{ f: 'top', fn: (c, P) => { const [x, y] = P(.5, .42, 26); c.fillStyle = '#a9c4cf'; c.beginPath(); c.ellipse(x, y, 10, 5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .6; c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x - 3, y - 1, 3, 1.2, 0, 0, 7); c.fill(); } }] });
    mbTap(B, .5, .17, 26, 4, '#c9ced6', 'metall', .08);
    B.rbox(.22, .02, 34, .56, .06, 30, '#c98d5a', { mat: 'tra', r: .03, bev: .8, deco: [B.rect('front', .26, .08, .74, .08, 37, 61, GLASS, { lw: .6 }), { f: 'front', pts: [[.3, .08, 54], [.38, .08, 60], [.42, .08, 58], [.34, .08, 51]], c: '#fff', s: 0, a: .7 }] });
    B.slab(.26, .02, 32, .48, .12, 1.5, '#c98d5a', { mat: 'tra' });
    B.cyl(.34, .09, 33.5, .025, 5, '#7fd3c9', { cap: '#3b3b48' });
  },

  medcab(B, o, D, col) {
    const lv = LX(D).lv, fine = lv >= 3, tr = mnTrim(lv);
    // högt skåp på sockel: dörr med kors (1) eller glasdörr med hyllor och burkar (3); en flaska och en tub ovanpå
    B.rbox(.17, .22, 0, .66, .41, 3, shade(col, -.25), { mat: 'plast', r: .01, bev: .3, pat: false });
    B.rbox(.15, .2, 3, .7, .45, 49, col, { mat: fine ? 'traMork' : 'plast', r: .02, bev: .8, deco: fine ? [
      B.rect('front', .2, .65, .8, .65, 8, 48, '#d9eef6', { lw: .7 }),
      { f: 'front', fn: (c, P) => { for (const z of [20, 34]) { c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.beginPath(); c.moveTo(...P(.2, .65, z)); c.lineTo(...P(.8, .65, z)); c.stroke(); }
        for (const [z, cs] of [[8, ['#e2553f', '#f4f1ea', '#5fbf6f']], [20, ['#f6d04d', '#3fa7d6', '#f4f1ea']], [34, ['#ff7eb6', '#f4f1ea', '#a05bd6']]]) cs.forEach((cc, i) => { const [x, y] = P(.32 + i * .18, .65, z); c.fillStyle = cc; c.fillRect(x - 2.5, y - 8, 5, 8); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .5; c.strokeRect(x - 2.5, y - 8, 5, 8); });
        c.fillStyle = 'rgba(255,255,255,.5)'; poly(c, [P(.24, .65, 40), P(.32, .65, 47), P(.35, .65, 45), P(.27, .65, 38)], c.fillStyle, null); } },
      B.rect('front', .74, .65, .77, .65, 26, 32, tr, { s: 0 })]
      : [B.rect('front', .2, .65, .8, .65, 6, 48, shade(col, .08), { lw: .7 }), B.rect('front', .42, .65, .58, .65, 32, 44, '#e2553f', { s: 0 }), B.rect('front', .47, .65, .53, .65, 29, 47, '#e2553f', { s: 0 }), B.rect('front', .72, .65, .75, .65, 22, 28, '#9aa3b2', { s: 0 })] });
    B.slab(.13, .18, 52, .74, .49, 1.5, shade(col, -.06), { mat: fine ? 'traMork' : 'plast', edge: fine ? tr : shade(col, -.2) });
    B.cyl(.38, .4, 53.5, .06, 6, '#ff9a3c', { cap: '#f4f1ea' });
    B.rbox(.56, .38, 53.5, .1, .06, 8, '#ffffff', { mat: 'plast', r: .02, bev: .5, deco: [B.rect('front', .56, .44, .66, .44, 56, 58, '#e2553f', { s: 0 })] });
  },

  washer(B, o, D, col) {
    const spin = o.on ? R.time * 8 : 0;
    // fötter, stomme, kontrollpanel, rund lucka med kromring och en tvättmedelsflaska
    for (const [u, v] of [[.16, .22], [.84, .22], [.16, .78], [.84, .78]]) B.leg(u, v, 0, 1.5, .025, '#3b3b48', { mat: 'plast', top: .025 });
    B.rbox(.1, .15, 1.5, .8, .7, 32.5, col, { mat: 'keramik', r: .03, bev: 1.5, deco: [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.1, .85, 28), P(.9, .85, 28), P(.9, .85, 34), P(.1, .85, 34)], shade(col, -.06), null);
      const [x, y] = P(.5, .85, 15); c.fillStyle = '#c9ced6'; c.beginPath(); c.ellipse(x, y, 11.5, 10.5, 0, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = .8; c.stroke();
      c.fillStyle = '#9aa4b2'; c.beginPath(); c.ellipse(x, y, 9.5, 8.6, 0, 0, 7); c.fill();
      c.fillStyle = o.on ? '#5aa3d8' : '#2f3a4a'; c.beginPath(); c.ellipse(x, y, 8, 7.4, 0, 0, 7); c.fill();
      if (o.on) { for (let i = 0; i < 4; i++) { const a = spin + i * 1.57; c.fillStyle = ['#e2553f', '#f6d04d', '#ff7eb6', '#f4f1ea'][i]; c.beginPath(); c.arc(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4, 2.2, 0, 7); c.fill(); } }
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(x - 3, y - 3, 2, 3, .5, 0, 7); c.fill();
      const [kx, ky] = P(.75, .85, 31); c.fillStyle = '#9aa0aa'; c.beginPath(); c.arc(kx, ky, 2, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = .6; c.stroke();
      const [dx, dy] = P(.45, .85, 31); c.fillStyle = '#16161c'; c.fillRect(dx - 5, dy - 2, 10, 3.5); c.fillStyle = o.on ? '#5fdf7f' : '#335'; c.fillRect(dx - 4, dy - 1, 5, 1.5);
      const [lx, ly] = P(.2, .85, 31); c.fillStyle = '#d4d9e2'; c.fillRect(lx - 3, ly - 1.5, 6, 3);
    } }] });
    B.rbox(.6, .3, 34, .12, .1, 9, '#3fa7d6', { mat: 'plast', r: .03, bev: .8 }); B.cyl(.66, .35, 43, .03, 2, '#f4f1ea', { cap: '#e2553f' });
  },

  towelrack(B, o, D, col) {
    const M = '#c9ced6';
    // fot, två stolpar med knoppar, tre stänger och handdukar som hänger över dem
    B.slab(.18, .36, 0, .64, .16, 2, '#9aa3b2', { mat: 'metall' });
    for (const u of [.22, .78]) { B.leg(u, .44, 2, 48, .022, M, { mat: 'metall', top: .02 }); B.ball(u, .44, 50, .028, M); }
    for (const z of [18, 30, 42]) B.rod(.22, .44, z, .56, .012, M, { mat: 'metall' });
    B.drape(.26, .44, 30, .48, 0, 13, col, { folds: 3, amp: .015, mat: 'tyg' });
    B.rbox(.26, .42, 41.5, .48, .05, 2, col, { mat: 'tyg', r: .02, bev: .8, pat: false });
    B.drape(.3, .44, 7, .4, 0, 11, shade(col, .3), { folds: 2, amp: .012, mat: 'tyg' });
    B.rbox(.3, .42, 17.5, .4, .05, 2, shade(col, .3), { mat: 'tyg', r: .02, bev: .8, pat: false });
  },

  wallmirror(B, o, D, col) {
    const mat = col === '#c98d5a' ? 'tra' : col === '#3b3b48' ? 'metall' : 'plast';
    // rundad ram, glas med reflex, glashylla med tandborstmugg och parfym
    B.rbox(.24, 0, 38, .52, .05, 26, col, { mat, r: .1, bev: 1, deco: [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.28, .05, 41), P(.72, .05, 41), P(.72, .05, 61), P(.28, .05, 61)], '#cfe6f3', 'rgba(0,0,0,.25)', .6);
      c.fillStyle = 'rgba(255,255,255,.55)'; poly(c, [P(.34, .05, 46), P(.4, .05, 46), P(.52, .05, 58), P(.46, .05, 58)], c.fillStyle, null);
      c.fillStyle = 'rgba(255,255,255,.3)'; poly(c, [P(.56, .05, 44), P(.59, .05, 44), P(.66, .05, 52), P(.63, .05, 52)], c.fillStyle, null);
    } }] });
    B.slab(.26, .05, 35, .48, .12, 1.5, '#d9eef6', { mat: 'glas', edge: '#9aa3b2' });
    for (const u of [.3, .7]) B.rbox(u - .015, .02, 33, .03, .06, 2.5, '#c9ced6', { mat: 'metall', r: .01, bev: .2, pat: false });
    B.cyl(.36, .11, 36.5, .03, 4.5, '#7fd3c9', { cap: '#5fb3a9' });
    B.leg(.35, .11, 41, 3, .006, '#f4f1ea', { mat: 'plast', top: .008 });
    B.cyl(.64, .11, 36.5, .03, 5, '#ff7eb6', { top: .02, cap: '#d8b56a' });
  },

  curtainshower(B, o, D, col) {
    // duschkar med brunn, stång längs två sidor, draperi i veck som är fördraget halvvägs, och handdusch
    B.slab(.06, .06, 0, .88, .88, 3, '#f4f1ea', { mat: 'keramik', edge: '#e2ddd2', deco: [B.rect('top', .44, .44, .56, .56, 3, 3, '#a9c4cf', { s: 1, lw: .5 })] });
    B.rbox(.45, .04, 58, .1, .06, 4, '#c9ced6', { mat: 'metall', r: .02, bev: .4 });
    B.leg(.5, .07, 30, 28, .012, '#c9ced6', { mat: 'metall', top: .012 });
    B.cyl(.5, .14, 56, .05, 2.5, '#c9ced6', { top: .07, cap: '#9aa3b2' });
    B.rbox(.42, .04, 26, .16, .03, 4, '#c9ced6', { mat: 'metall', r: .01, bev: .3 });
    B.rod(.06, .9, 68, .88, .012, '#c9ced6', { mat: 'metall' });
    B.rod(.08, .08, 68, .84, .012, '#c9ced6', { mat: 'metall', ax: 'v' });
    for (let i = 0; i < 6; i++) B.ball(.1 + i * .1, .9, 66.5, .012, '#c9ced6');
    B.drape(.08, .9, 8, .56, 0, 59, col, { folds: 5, amp: .03, mat: 'tyg' });
    B.rbox(.06, .1, 8, .04, .5, 59, col, { mat: 'tyg', r: .01, bev: .3, deco: [{ f: 'right', fn: (c, P) => { c.strokeStyle = shade(col, -.2); c.lineWidth = 1; c.beginPath(); for (const v of [.2, .32, .44, .54]) { c.moveTo(...P(.1, v, 10)); c.lineTo(...P(.1, v, 66)); } c.stroke(); } }] });
  }
});
