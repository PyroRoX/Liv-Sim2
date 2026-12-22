/* Liv_Sim 2 – köket omgjort med de mjuka byggklossarna (mobelform.js). Spisarna och stolarna ligger i mobelny.js.
   Bänkskivorna går ut till rutans kant, så bänkar i rad blir en sammanhängande bänk.
   Samma höjder som förut: bänkskiva 24, bord 21. DRAW.counter är också reservritningen för okända möbler. */
'use strict';

// bänkskåp: sockel, stomme med två luckor och handtag, och skiva. Används av bänk, diskho, kaffe och mikro.
function mkCounter(B, o, D, col, fine) {
  const mat = col === '#c98d5a' || col === '#6b3f26' ? 'tra' : 'plast', tr = fine ? '#d4d9e2' : '#9aa3b2';
  B.rbox(.06, .12, 0, .88, .76, 3, '#3b3b48', { mat: 'plast', r: .01, bev: .3, pat: false });
  B.rbox(.02, .06, 3, .96, .88, 18, col, { mat, r: .015, bev: .5, deco: [
    B.rect('front', .5, .94, .5, .94, 4, 20, OUT, { lw: .9 }),
    ...(fine ? [B.rect('front', .08, .94, .45, .94, 6, 18, shade(col, .07), { lw: .7 }), B.rect('front', .55, .94, .92, .94, 6, 18, shade(col, .07), { lw: .7 })] : [])] });
  for (const u of [.42, .58]) B.rod(u - .06, .94, 16.5, .12, .012, tr, { mat: 'metall' });
  B.slab(0, .02, 21, 1, .96, 3, fine ? '#f3efe9' : '#ece6da', { mat: fine ? 'marmor' : 'plast', r: .005, edge: fine ? '#d8d2c8' : '#cfc7b8' });
}

Object.assign(DRAW, {
  counter(B, o, D, col) { mkCounter(B, o, D, col, LX(D).lv >= 3); },

  sink(B, o, D, col) {
    mkCounter(B, o, D, col, LX(D).lv >= 3);
    // ho i stål med blank botten, och en kran med spak
    B.rbox(.2, .25, 23.4, .6, .55, 1, '#c9ced6', { mat: 'metall', r: .06, bev: .3, deco: [{ f: 'top', fn: (c, P) => {
      poly(c, [P(.25, .3, 24.4), P(.75, .3, 24.4), P(.75, .75, 24.4), P(.25, .75, 24.4)], '#8fa7b4', 'rgba(0,0,0,.35)', .7);
      c.fillStyle = 'rgba(255,255,255,.45)'; poly(c, [P(.3, .35, 24.4), P(.45, .35, 24.4), P(.33, .55, 24.4), P(.28, .55, 24.4)], c.fillStyle, null);
      const [x, y] = P(.62, .62, 24.4); c.fillStyle = '#3b3b48'; c.beginPath(); c.ellipse(x, y, 2, 1, 0, 0, 7); c.fill(); } }] });
    B.cyl(.5, .14, 24, .04, 3, '#c9ced6', { cap: '#e8e8ee' });
    B.leg(.5, .14, 27, 9, .022, '#c9ced6', { mat: 'metall', top: .02 });
    B.rod(.5, .14, 34.5, .18, .02, '#c9ced6', { mat: 'metall', ax: 'v' });
    B.rod(.53, .12, 33, .1, .012, '#e8e8ee', { mat: 'metall' });
  },

  coffee(B, o, D, col) {
    const lv = LX(D).lv, on = o.on && G.power;
    mkCounter(B, o, D, lv >= 3 ? '#2e3a4a' : '#f4f1ea', lv >= 3);
    if (lv >= 3) {
      // espressomaskin: kropp i stål, bryggrupp, manometer, droppbricka och två koppar
      B.rbox(.2, .16, 24, .6, .42, 22, col, { mat: 'metall', r: .04, bev: 1.2, deco: [
        B.rect('front', .26, .58, .74, .58, 39, 44, '#2e2e36', { lw: .6 }),
        { f: 'front', fn: (c, P) => { const [x, y] = P(.62, .58, 41.5); c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); c.strokeStyle = '#e2553f'; c.lineWidth = .6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 1.4, y - 1); c.stroke(); const [lx, ly] = P(.34, .58, 41.5); c.fillStyle = on ? '#7ee09a' : '#555'; c.beginPath(); c.arc(lx, ly, .9, 0, 7); c.fill(); } }] });
      B.slab(.22, .14, 46, .56, .46, 1, '#2e2e36', { mat: 'metall' });
      B.cyl(.5, .62, 31, .06, 4, '#c9ced6', { top: .05, cap: '#9aa3b2' });
      B.rod(.5, .62, 32, .2, .014, '#2e2e36', { mat: 'plast', ax: 'v' });
      B.rbox(.28, .6, 24, .44, .22, 1.5, '#9aa3b2', { mat: 'metall', r: .02, bev: .3 });
      for (const u of [.4, .6]) B.cyl(u, .7, 25.5, .045, 3.5, '#fff', { top: .05, cap: on ? '#5a3a24' : '#f4f1ea' });
      return;
    }
    // bryggare: vattentank, filterhållare, glaskanna med kaffe och en mugg
    B.rbox(.28, .2, 24, .44, .16, 22, col, { mat: 'plast', r: .04, bev: 1 });
    B.rbox(.3, .2, 24, .4, .42, 2, shade(col, -.1), { mat: 'plast', r: .04, bev: .5, deco: [B.rect('top', .58, .5, .66, .56, 26, 26, on ? '#e2553f' : '#555', { s: 0 })] });
    B.rbox(.3, .2, 42, .4, .38, 4, col, { mat: 'plast', r: .05, bev: 1.2 });
    B.cyl(.45, .44, 26, .09, 10, '#bfe0ec', { top: .075, cap: '#3b3b48', deco: (c, x, y, rx, ry) => { c.fillStyle = on ? '#4a2c1a' : '#6b4a32'; c.globalAlpha = .85; c.beginPath(); c.ellipse(x, y + 5, rx * 1.05, ry * 1.05, 0, 0, Math.PI); c.fill(); c.globalAlpha = 1; } });
    B.cyl(.78, .66, 24, .05, 4.5, '#e2553f', { cap: '#5a3a24' });
  },

  table(B, o, D, col) {
    const w = D.w, lv = LX(D).lv;
    if (lv >= 3) {
      // marmorskiva på pelarfötter; nivå 4 med fötter i mässing och en vas med blommor
      const ft = lv >= 4 ? GOLD : '#c9ced6', fm = lv >= 4 ? 'massing' : 'metall';
      for (let i = 0; i < w; i++) { B.cyl(.5 + i, .5, 0, .2, 2, ft, { top: .16, cap: shade(ft, .1) }); B.cyl(.5 + i, .5, 2, .06, 15, ft, { top: .05, cap: shade(ft, .1) }); }
      B.rbox(.04, .04, 17, w - .08, .92, 4, col, { mat: 'marmor', r: .06, bev: 1, deco: lv >= 4 ? [goldLine('front', .04, .96, w - .04, .96, 17, 18.5, GOLD)] : [] });
      if (lv >= 4) {
        B.cyl(w / 2, .5, 21, .07, 9, '#bfe8f7', { top: .05, cap: '#9fd3e6' });
        for (let i = 0; i < 5; i++) B.leaf(w / 2, .5, 29, .14, i * 1.26 + .3, '#4fae5c', { tilt: 1, wid: .3 });
        for (const [du, dv, cc, z] of [[-.05, 0, '#ff7eb6', 31], [.05, -.04, '#f6d04d', 30], [0, .05, '#e2553f', 32]]) B.ball(w / 2 + du, .5 + dv, z, .045, cc);
      }
      return;
    }
    // träbord: avsmalnande ben, sarg och skiva med kant
    const lg = shade(col, -.15), mat = col === '#f4f1ea' ? 'plast' : 'tra';
    for (const [u, v] of [[.12, .12], [w - .12, .12], [.12, .88], [w - .12, .88]]) B.leg(u, v, 0, 17, .03, lg, { mat, top: .042, du: (u < w / 2 ? -.02 : .02), dv: (v < .5 ? -.02 : .02) });
    B.rbox(.08, .08, 14, w - .16, .84, 3, lg, { mat, r: .02, bev: .4 });
    B.slab(.03, .03, 17, w - .06, .94, 4, col, { mat, r: .03, edge: shade(col, -.15) });
  },

  doilytable(B, o, D, col) {
    DRAW.table(B, o, D, col);
    // virkad duk, vas med blommor
    B.cyl(.5, .5, 21, .3, .4, '#fbf8f0', { cap: '#fbf8f0', deco: (c, x, y, rx, ry) => { c.strokeStyle = '#d8cfbf'; c.lineWidth = .8; for (const f of [.3, .6, .9]) { c.beginPath(); c.ellipse(x, y, rx * f, ry * f, 0, 0, 7); c.stroke(); } c.fillStyle = '#e8dfcf'; for (let i = 0; i < 12; i++) { const a = i / 12 * 7; c.beginPath(); c.arc(x + Math.cos(a) * rx * .95, y + Math.sin(a) * ry * .95, 1, 0, 7); c.fill(); } } });
    B.cyl(.5, .5, 21.4, .06, 8, '#9fc7d8', { top: .04, cap: '#7fb3c8' });
    for (let i = 0; i < 4; i++) B.leaf(.5, .5, 28, .12, i * 1.57 + .4, '#4fae5c', { tilt: 1.1, wid: .3 });
    B.ball(.5, .5, 30, .045, '#e2553f'); B.ball(.46, .54, 29, .038, '#f6d04d');
  },

  fridge(B, o, D, col) {
    const lv = LX(D).lv;
    if (lv >= 3) {
      // amerikansk kyl i stål: två dörrar, frysdel, vattenautomat och långa handtag
      B.rbox(.06, .12, 0, .88, .8, 72, col, { mat: 'metall', r: .02, bev: 1, deco: [
        B.rect('front', .5, .92, .5, .92, 20, 71, OUT, { lw: 1 }), B.rect('front', .06, .92, .94, .92, 19, 20, OUT),
        B.rect('front', .14, .92, .38, .92, 42, 58, '#2b333e', { lw: .6 }), B.rect('front', .2, .92, .32, .92, 44, 48, '#3fa7d6', { s: 0, a: .6 }),
        B.rect('front', .3, .92, .7, .92, 4, 15, shade(col, .05), { lw: .7 })] });
      for (const u of [.44, .56]) B.leg(u, .935, 32, 30, .012, '#e8e8ee', { mat: 'metall', top: .012 });
      B.rod(.32, .935, 13, .36, .012, '#e8e8ee', { mat: 'metall' });
      return;
    }
    // retrokyl: rundade hörn, frysfack upptill, kromhandtag och magneter
    B.rbox(.14, .2, 0, .72, .65, 2, '#3b3b48', { mat: 'plast', r: .04, bev: .3, pat: false });
    B.rbox(.1, .15, 2, .8, .75, 64, col, { mat: 'keramik', r: .06, bev: 4, deco: [
      B.rect('front', .1, .9, .9, .9, 47, 48, OUT),
      { f: 'front', pts: [[.2, .9, 30], [.32, .9, 30], [.32, .9, 40], [.2, .9, 40]], c: '#ffd166' }, { f: 'front', pts: [[.36, .9, 33], [.46, .9, 33], [.46, .9, 39], [.36, .9, 39]], c: '#ff7eb6' },
      { f: 'front', fn: (c, P) => { const [x, y] = P(.28, .9, 24); c.fillStyle = '#5fbf6f'; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); } }] });
    B.leg(.78, .91, 26, 16, .014, '#d4d9e2', { mat: 'metall', top: .014 }); B.leg(.78, .91, 51, 10, .014, '#d4d9e2', { mat: 'metall', top: .014 });
  },

  oven(B, o, D, col) {
    const on = using(o, 'cook');
    // stenugn: murad bas, kupol med öppning, skorsten, ved och en brödspade
    B.rbox(.08, .08, 0, .84, .84, 26, '#c9c6cf', { mat: 'marmor', r: .03, bev: 1, deco: [B.rect('front', .1, .92, .9, .92, 6, 8, '#a8a4b0', { s: 0 }), B.rect('front', .1, .92, .9, .92, 16, 18, '#a8a4b0', { s: 0 }),
      B.rect('front', .3, .92, .7, .92, 2, 5, '#3b3b48', { s: 0 })] });
    B.ball(.5, .5, 26, .34, col, { squash: .85, deco: (c, x, y, r) => { c.fillStyle = on ? '#ffb347' : '#2e2a2a'; c.beginPath(); c.ellipse(x + 2, y + r * .45, r * .45, r * .35, 0, Math.PI, 0); c.fill(); if (on) { c.fillStyle = 'rgba(255,120,40,.6)'; c.beginPath(); c.ellipse(x + 2, y + r * .4, r * .3, r * .2, 0, Math.PI, 0); c.fill(); } c.strokeStyle = shade(col, -.25); c.lineWidth = .7; for (const f of [.55, .8]) { c.beginPath(); c.ellipse(x, y, r * f, r * f * .85, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } } });
    B.rbox(.62, .32, 50, .12, .12, 14, '#8f8a96', { mat: 'metall', r: .02, bev: .5 });
    B.slab(.6, .3, 64, .16, .16, 1.5, '#6e6a76', { mat: 'metall' });
    for (let i = 0; i < 3; i++) B.rod(.72, .72 + i * .06, 26 + (i === 1 ? 2.5 : 0), .2, .028, ['#8a5a3b', '#6b3f26', '#a8703f'][i], { mat: 'tra' });
  },

  barstool(B, o, D, col) {
    // fot, pelare, fotring och rund sits med kantband
    B.cyl(.5, .5, 0, .2, 1.5, '#9aa3b2', { top: .17, cap: '#c9ced6' });
    B.leg(.5, .5, 1.5, 22.5, .03, '#c9ced6', { mat: 'metall', top: .028 });
    for (const v of [.36, .64]) B.rod(.36, v, 9, .28, .012, '#c9ced6', { mat: 'metall' });
    for (const u of [.36, .64]) B.rod(u, .36, 9, .28, .012, '#c9ced6', { mat: 'metall', ax: 'v' });
    B.cyl(.5, .5, 22, .08, 2, '#3b3b48', { cap: '#2e2e36' });
    B.cushion(.29, .29, 24, .42, .42, 3.6, col, { mat: 'lader', r: .2, seam: true });
  },

  microwave(B, o, D, col) {
    // låg skänk i trä och mikron ovanpå
    B.rbox(.08, .12, 0, .84, .76, 22, '#c98d5a', { mat: 'tra', r: .02, bev: .6, deco: [B.rect('front', .14, .88, .49, .88, 3, 19, shade('#c98d5a', .06), { lw: .7 }), B.rect('front', .51, .88, .86, .88, 3, 19, shade('#c98d5a', .06), { lw: .7 }), mnKnob(.45, .88, 11, '#3b3b48', 1.1), mnKnob(.55, .88, 11, '#3b3b48', 1.1)] });
    B.slab(.07, .11, 22, .86, .78, 2, '#3b3b48', { mat: 'plast' });
    B.rbox(.15, .2, 24, .7, .55, 15, col, { mat: col === '#3b3b48' ? 'metall' : 'plast', r: .03, bev: 1, deco: [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.19, .75, 26.5), P(.63, .75, 26.5), P(.63, .75, 36.5), P(.19, .75, 36.5)], '#20242c', 'rgba(0,0,0,.4)', .7);
      poly(c, [P(.21, .75, 27.5), P(.61, .75, 27.5), P(.61, .75, 35.5), P(.21, .75, 35.5)], o.on ? '#ffd27a' : '#2a2e36', null);
      if (o.on) { const [x, y] = P(.41, .75, 29.5); c.fillStyle = '#c95a3a'; c.beginPath(); c.ellipse(x + Math.sin(R.time * 3) * 3, y, 4, 2, 0, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.25)'; poly(c, [P(.24, .75, 35), P(.32, .75, 35), P(.27, .75, 28), P(.22, .75, 28)], c.fillStyle, null);
      const [dx, dy] = P(.74, .75, 34); c.fillStyle = '#16161c'; c.fillRect(dx - 5, dy - 4, 10, 5); c.fillStyle = o.on ? '#5fdf7f' : '#e2553f'; c.font = 'bold 4px sans-serif'; c.fillText(o.on ? '0:' + String(59 - Math.floor(R.time * 4) % 60).padStart(2, '0') : '12:00', dx - 4.5, dy);
      for (let i = 0; i < 3; i++) { const [bx, by] = P(.74, .75, 30.5 - i * 2.5); c.fillStyle = '#9aa0aa'; c.fillRect(bx - 2, by - 1, 4, 1.4); }
    } }] });
    B.rod(.645, .75, 27, .02, .012, '#9aa3b2', { mat: 'metall', ax: 'v' });
  },

  island(B, o, D, col) {
    const w = D.w;
    // köksö: lådor fram, öppna hyllor på kortsidan, marmorskiva med överhäng, fruktskål och skärbräda
    B.rbox(.08, .2, 0, w - .16, .62, 3, '#3b3b48', { mat: 'plast', r: .01, bev: .3, pat: false });
    B.rbox(.05, .15, 3, w - .1, .7, 19, col, { mat: col === '#f4f1ea' ? 'plast' : 'tra', r: .015, bev: .5, deco: [
      B.rect('front', .1, .85, .95, .85, 13, 20, shade(col, .06), { lw: .7 }), B.rect('front', 1.05, .85, 1.9, .85, 13, 20, shade(col, .06), { lw: .7 }),
      B.rect('front', .1, .85, .95, .85, 4, 12, shade(col, .06), { lw: .7 }), B.rect('front', 1.05, .85, 1.9, .85, 4, 12, shade(col, .06), { lw: .7 }),
      { f: 'right', fn: (c, P) => { for (const z of [4, 13]) poly(c, [P(w - .05, .2, z), P(w - .05, .8, z), P(w - .05, .8, z + 7), P(w - .05, .2, z + 7)], shade(col, -.4), OUT, .7); } }] });
    for (const u of [.42, 1.38]) for (const z of [7.5, 16]) B.rod(u, .85, z, .2, .011, '#c9ced6', { mat: 'metall' });
    B.slab(0, .06, 22, w, .9, 3, '#efe6d6', { mat: 'marmor', r: .01, edge: '#d8d0c0' });
    B.cyl(1.5, .45, 25, .14, 3, '#f4f1ea', { top: .17, cap: '#e8e2d6' });
    B.ball(1.45, .42, 26.5, .05, '#f6d04d'); B.ball(1.56, .48, 26.5, .05, '#5fbf6f'); B.ball(1.5, .4, 27, .05, '#e2553f');
    B.rbox(.3, .35, 25, .34, .22, 1.5, '#c98d5a', { mat: 'tra', r: .04, bev: .4 });
    B.cyl(.5, .66, 25, .035, 8, '#3b3b48', { cap: '#2e2e36' });
  },

  wallcab(B, o, D, col) {
    const mat = col === '#b98a5a' ? 'tra' : 'plast';
    // väggskåp: två luckor med listhandtag, och belysning under
    B.rbox(.04, 0, 44, .92, .36, 22, col, { mat, r: .015, bev: .6, deco: [
      B.rect('front', .5, .36, .5, .36, 45, 65, shade(col, -.25), { s: 0 }),
      B.rect('front', .07, .36, .48, .36, 46, 64, shade(col, .06), { lw: .6 }), B.rect('front', .52, .36, .93, .36, 46, 64, shade(col, .06), { lw: .6 })] });
    for (const u of [.42, .58]) B.leg(u, .365, 46, 5, .01, '#9aa3b2', { mat: 'metall', top: .01 });
    B.rbox(.08, .2, 43, .84, .1, 1, mbEvening() ? '#fff6c8' : '#d4d9e2', { mat: 'plast', r: .02, bev: .2, pat: false });
  },

  backsplash(B, o, D, col) {
    // kakel i förband med blank glasyr, och en list med tre redskap
    B.rbox(.01, 0, 24, .98, .03, 20, col, { mat: 'keramik', r: .005, bev: .2, deco: [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.22); c.lineWidth = .8; c.beginPath();
      for (let z = 24, r = 0; z < 44; z += 5, r++) { c.moveTo(...P(.01, .03, z)); c.lineTo(...P(.99, .03, z)); for (let u = .01 + (r % 2 ? .12 : .245); u < .99; u += .245) { c.moveTo(...P(u, .03, z)); c.lineTo(...P(u, .03, z + 5)); } }
      c.moveTo(...P(.01, .03, 44)); c.lineTo(...P(.99, .03, 44)); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; for (let z = 25, r = 0; z < 44; z += 5, r++) for (let u = .04 + (r % 2 ? .12 : 0); u < .95; u += .245) { const [x, y] = P(u, .03, z + 3.2); c.fillRect(x, y, 3, 1); }
    } }] });
    B.rod(.25, .03, 39, .5, .01, '#9aa3b2', { mat: 'metall' });
    for (const [u, h, cc] of [[.34, 9, '#3b3b48'], [.5, 8, '#c98d5a'], [.66, 10, '#9aa3b2']]) B.rbox(u - .02, .035, 39 - h, .04, .02, h, cc, { mat: cc === '#c98d5a' ? 'tra' : 'metall', r: .01, bev: .2, pat: false });
  }
});
