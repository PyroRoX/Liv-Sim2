/* Liv_Sim 2 – fasaddelar, gård och trapphus omgjorda med de mjuka byggklossarna (mobelform.js): balkong, entrétak,
   husnummer, vägglampa, miljöhus, cykelställ, trapplopp, trappräcke, lägenhetsdörr, postboxar, namntavla och anslagstavla.
   Klotter och fasadfläckar är målning på väggen och ritas som förut (byggnader.js).
   Trapploppets steg har samma höjder som förut, eftersom figuren går på dem (OBJ.trapplopp.climb). */
'use strict';

Object.assign(DRAW, {
  balcony(B, o, D, col) {
    const z = o.zb || 0, rail = '#8a8f96';
    // betongplatta, plåtsidor med veckade räfflor framtill, ledstång och lite bråte
    B.rbox(0, 0, z - 4, 2, .9, 4, '#b9b5ad', { r: .03, bev: 1, top: '#c9c5bd' });
    for (const u of [0, 1.95]) B.rbox(u, 0, z, .05, .86, 20, col, { mat: 'metall', r: .01, bev: .5 });
    B.rbox(.05, .84, z, 1.9, .05, 20, col, { mat: 'metall', r: .01, bev: .5, deco: [0, 1, 2, 3, 4, 5, 6, 7].map(i => B.rect('front', .2 + i * .22, .89, .2 + i * .22, .89, z + 2, z + 18, shade(col, -.18), { lw: 1 })) });
    B.rod(-.02, .87, z + 19.5, 2.04, .03, rail, { mat: 'metall' });
    if (o.c % 2) { mhStool(B, 1.51, .45, z + 8, '#f4f1ea', '#f4f1ea', .16); B.rbox(1.35, .3, z + 8, .32, .05, 10, '#f4f1ea', { mat: 'plast', r: .02, bev: .8 }); }
    else { for (const u of [.32, 1.02]) B.leg(u, .37, z, 16, .012, rail, { mat: 'metall' }); B.rod(.32, .37, z + 15.5, .7, .01, rail, { mat: 'metall' }); B.drape(.4, .36, z + 9, .2, .02, 7, '#ff7eb6'); B.drape(.68, .36, z + 10, .22, .02, 6, '#3fa7d6'); }
  },

  porch(B, o, D, col) {
    const on = glow() && !o.off;
    // betongtak med list, konsol och en klotlampa
    B.rbox(0, 0, 66, 2, .8, 4, col, { r: .03, bev: 1.2, top: shade(col, .08) });
    B.rbox(.9, .02, 72, .2, .08, 9, '#3b3b48', { mat: 'metall', r: .02, bev: .8 });
    B.rod(1, .02, 75, .12, .012, '#3b3b48', { mat: 'metall', ax: 'v' });
    B.ball(1, .14, 73, .07, on ? '#ffe9a8' : o.off ? '#5b5b66' : '#f4f1ea');
  },

  housenr(B, o, D, col) {
    const z = o.zb || 72, bg = o.bg2 || col;
    // emaljskylt med vit kant och numret
    B.rbox(.15, 0, z, .7, .05, 12, bg, { r: .03, bev: 1, side: '#f4f1ea', deco: [signFace(B, o, D, .17, .83, .05, z, z + 12, bg, '#fff')] });
  },

  walllamp(B, o, D, col) {
    const z = o.zb || 58, on = glow() && !o.off;
    // väggplatta, arm och lampkupa
    B.rbox(.42, 0, z, .16, .06, 8, col, { mat: 'metall', r: .03, bev: .8 });
    B.rod(.5, .04, z + 3, .1, .015, col, { mat: 'metall', ax: 'v' });
    B.cyl(.5, .16, z + 1, .07, 3, col, { top: .03 });
    B.ball(.5, .16, z - 3, .06, on ? '#ffe9a8' : o.off ? '#5b5b66' : '#f4f1ea');
  },

  binshed(B, o, D, col) {
    // plankväggar, plåttak, fyra kärl med lock och handtag, en sopsäck och kartonger
    B.rbox(0, 0, 0, 3, .1, 40, col, { mat: 'tra', r: .01, bev: .6, deco: [{ f: 'front', fn: (c, P) => { c.strokeStyle = shade(col, -.2); c.lineWidth = .7; for (let u = .3; u < 3; u += .3) { c.beginPath(); c.moveTo(...P(u, .1, 1)); c.lineTo(...P(u, .1, 39)); c.stroke(); } } }] });
    for (const u of [0, 2.9]) B.rbox(u, .1, 0, .1, 1.8, 40, col, { mat: 'tra', r: .01, bev: .6 });
    B.rbox(-.05, -.05, 40, 3.1, 2, 3, '#5b5b66', { mat: 'metall', r: .02, bev: 1, top: '#6b6b78' });
    const bins = [['#3f7a4a', '#2f5a3a'], ['#3f7a4a', '#2f5a3a'], ['#6b6b78', '#4a4a56'], ['#3b6fa8', '#2a5080']];
    bins.forEach(([a, t], i) => {
      const u = .18 + i * .68;
      B.rbox(u, .3, 2, .58, .78, 21, a, { mat: 'plast', r: .05, bev: 1.2 });
      B.rbox(u - .02, .28, 23, .62, .84, 2.5, t, { mat: 'plast', r: .05, bev: .8 });
      B.rod(u + .1, 1.1, 21, .38, .015, t, { mat: 'plast' });
      for (const w of [u + .08, u + .5]) B.cyl(w, .4, 0, .05, 2, '#2e2e36', { top: .05 });
    });
    B.cushion(.25, 1.35, 0, .45, .35, 9, '#3b3b48', { r: .17, mat: 'plast', seam: false });
    B.rbox(2.2, 1.3, 0, .5, .45, 7, '#c9a27a', { r: .01, bev: .5, deco: [B.rect('top', 2.42, 1.3, 2.48, 1.75, 7, 7, '#b0855a', { s: 0 })] });
    B.rbox(2.3, 1.4, 7, .35, .3, 5, '#b5865a', { r: .01, bev: .5 });
    for (const u of [0, 2.9]) B.rbox(u, 1.85, 0, .1, .1, 40, shade(col, -.15), { mat: 'tra', r: .02, bev: .5 });
  },

  bikerack(B, o, D, col) {
    // fotlist och fem böjda bågar
    B.rbox(.1, .44, 0, 2.8, .12, 3, col, { mat: 'metall', r: .04, bev: 1 });
    for (let i = 0; i < 5; i++) { const u = .3 + i * .56; for (const w of [u + .02, u + .24]) B.leg(w, .5, 3, 12, .02, col, { mat: 'metall' }); B.rod(u + .02, .5, 14, .22, .022, col, { mat: 'metall' }); }
  },

  stairwell(B, o, D, col) {
    const H = WALL_H, n = 6, sd = 3 / n, dk = shade(col, -.2), tp = shade(col, .1);
    // två halvtrappor i betong med samma steghöjder som förut, vilplan, mellanvägg och ledstång i stål
    for (let k = 0; k < n; k++) {
      const z1 = (k + 1) * H / 2 / n;
      B.rbox(.1, 4 - (k + 1) * sd, 0, 1.05, sd, z1, col, { r: .01, bev: .8, top: tp, deco: [B.rect('front', .1, 4 - k * sd, 1.15, 4 - k * sd, z1 - H / 2 / n + 1, z1 - 1, dk, { s: 0 })] });
      B.rbox(1.25, 1 + k * sd, 0, 1.05, sd, H / 2 + z1, col, { r: .01, bev: .8, top: tp });
    }
    B.rbox(.1, 0, 0, 2.2, 1, H / 2, col, { r: .02, bev: 1, top: shade(col, .14) });         // vilplanet
    B.rbox(1.15, 1, 0, .1, 3, H / 2 + 6, shade(col, -.08), { r: .01, bev: .6 });              // mellanväggen
    B.rod(1.2, 1, H / 2 + 7, 3, .035, '#8a8f96', { mat: 'metall', ax: 'v' });                                // ledstång
  },

  stairtop(B, o, D, col) {
    // räcke runt trapphålet: ståndare och ledstång (golvlinjerna bara i 2D)
    if (!B.group) B.box(.1, 0, 0, 2.2, 4, 1, '#7a766f', [0, 1, 2, 3, 4, 5].map(k => B.rect('top', .12, .6 + k * .55, 2.28, .6 + k * .55, 1, 1, '#5f5b55', { lw: 1 })), { noStroke: 1 });
    // fyra plåtpaneler med ståndare målade på och en ledstång ovanpå (få delar: många tunna ben gör sorteringen långsam)
    const bars = (f, a0, a1, w) => ({ f, fn: (c, P) => { c.strokeStyle = shade(col, -.25); c.lineWidth = 1; for (let t = a0 + .25; t < a1; t += .3) { const p = f === 'front' ? [t, w] : [w, t]; c.beginPath(); c.moveTo(...P(p[0], p[1], 2)); c.lineTo(...P(p[0], p[1], 27)); c.stroke(); } } });
    B.rbox(.1, 3.95, 0, 1.15, .06, 28, shade(col, .25), { mat: 'metall', r: .01, bev: .4, deco: [bars('front', .1, 1.25, 4.01)] });
    B.rbox(1.15, 0, 0, .06, 4, 28, shade(col, .25), { mat: 'metall', r: .01, bev: .4, deco: [bars('right', 0, 4, 1.21)] });
    B.rbox(.1, 0, 0, 2.2, .06, 28, shade(col, .25), { mat: 'metall', r: .01, bev: .4 });
    B.rbox(.1, 0, 0, .06, 4, 28, shade(col, .25), { mat: 'metall', r: .01, bev: .4 });
    B.rod(.1, 3.98, 28, 1.15, .025, col, { mat: 'metall' }); B.rod(.1, .03, 28, 2.2, .025, col, { mat: 'metall' });
    B.rod(1.18, 0, 28, 4, .025, col, { mat: 'metall', ax: 'v' }); B.rod(.13, 0, 28, 4, .025, col, { mat: 'metall', ax: 'v' });
  },

  aptdoor(B, o, D, col) {
    const td = !!B.group;     // 3D: dörrbladet med skylt. 2D (uppskuret): dörrmatta med numret framför dörren
    if (td) {
      const nm = o.name || '', nr = o.txt || '';
      B.rbox(.06, 0, 0, .88, .05, 62, col, { mat: 'tra', r: .01, bev: .6, deco: [B.rect('front', .14, .05, .86, .05, 6, 28, shade(col, -.08), { lw: .5 }), B.rect('front', .14, .05, .86, .05, 32, 56, shade(col, -.08), { lw: .5 }), { f: 'front', fn: (c, P) => {
        const [x, y] = P(.5, .05, 47), [xa] = P(.25, .05, 47), [xb] = P(.75, .05, 47), wpx = Math.abs(xb - xa);
        c.fillStyle = '#f4f1ea'; c.fillRect(x - wpx / 2, y - 3, wpx, 6); c.fillStyle = '#2a2a33'; c.font = '800 4px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm.toUpperCase(), x, y + .3, wpx - 1);
        const [nx, ny] = P(.5, .05, 58.5); c.font = '800 5px Nunito, sans-serif'; c.fillStyle = '#e8b931'; c.fillText(nr, nx, ny);
        const [hx, hy] = P(.5, .05, 40); c.beginPath(); c.arc(hx, hy, .9, 0, 7); c.fillStyle = '#2a2a33'; c.fill();
      } }] });
      B.rod(.74, .08, 28, .14, .012, '#d8d4c4', { mat: 'metall' }); B.rbox(.84, .05, 26, .05, .03, 6, '#d8d4c4', { mat: 'metall', r: .01, bev: .3 });
    } else {
      B.rbox(.12, .2, 0, .76, .44, 1.5, '#6b5a4a', { mat: 'tyg', r: .04, bev: .5, top: '#7a6a58', deco: [{ f: 'top', fn: (c, P) => { const [x, y] = P(.5, .42, 1.5); c.fillStyle = '#e8d9b8'; c.font = '800 7px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.txt || '', x, y); } }] });
    }
  },

  mailboxes(B, o, D, col) {
    const N = o.names;   // namnen på postboxarna: en rad per våning, vänster och höger lägenhet
    const lab = N ? [{ f: 'front', fn: (c, P) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 2.4px Nunito, sans-serif';
      N.forEach((row, r) => row.forEach((n, k) => { const [x, y] = P(.3 + k * .42, .3, 23.5 + r * 16), [xa] = P(.12 + k * .42, .3, 23), [xb] = P(.48 + k * .42, .3, 23); c.fillStyle = '#f4f1ea'; c.fillRect(x - Math.abs(xb - xa) / 2, y - 1.6, Math.abs(xb - xa), 3.2); c.fillStyle = '#2a2a33'; c.fillText((n || '').toUpperCase(), x, y + .1, Math.abs(xb - xa) - .5); })); } }] : [];
    // skåp i plåt med sex luckor och inkast, blå skylt och sockel
    B.rbox(.03, 0, 0, .94, .32, 6, shade(col, -.25), { mat: 'metall', r: .02, bev: .8 });
    B.rbox(.05, 0, 6, .9, .3, 58, col, { mat: 'metall', r: .02, bev: 1, top: shade(col, .1), deco: [...[0, 1, 2].flatMap(r => [0, 1].map(k => B.rect('front', .1 + k * .42, .3, .5 + k * .42, .3, 14 + r * 16, 26 + r * 16, shade(col, -.15), { lw: 1 }))), ...[0, 1, 2].flatMap(r => [0, 1].map(k => B.rect('front', .2 + k * .42, .3, .4 + k * .42, .3, 18.5 + r * 16, 19.5 + r * 16, '#2e2e36', { s: 0 }))), B.rect('front', .1, .3, .9, .3, 52, 60, '#2f5a8a'), ...lab] });
  },

  nameboard(B, o, D, col) {
    const L = o.names || [];
    // svart glastavla med stålram och de boende våning för våning
    B.rbox(.08, 0, 29, .84, .08, 32, '#8a8f96', { mat: 'metall', r: .02, bev: .8 });
    B.rbox(.1, .02, 30, .8, .07, 30, col, { mat: 'glas', r: .01, bev: .5, top: shade(col, .12), deco: [{ f: 'front', fn: (c, P) => {
      const [xa] = P(.16, .09, 50), [xb] = P(.84, .09, 50), w = Math.abs(xb - xa);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const [hx, hy] = P(.5, .09, 57); c.fillStyle = '#e8b931'; c.font = '800 3px Nunito, sans-serif'; c.fillText(o.ent ? 'TRAPPHUS ' + o.ent : 'BOENDE', hx, hy, w);
      L.forEach(([nr, n], k) => { const [x, y] = P(.5, .09, 53 - k * 3.4); c.fillStyle = n ? '#f4f1ea' : '#8a95a3'; c.font = '700 2.6px Nunito, sans-serif'; c.fillText(`${nr}  ${(n || '–').toUpperCase()}`, x, y, w); });
    } }] });
  },

  noticeboard(B, o, D, col) {
    // korktavla med ram på två ben och lappar med häftstift
    for (const u of [.145, .855]) B.leg(u, .045, 0, 34, .025, '#5b5b66', { mat: 'metall' });
    const notes = [['#fff', .16, 44, .26, 12], ['#f6e58d', .46, 50, .2, 9], ['#bfe8f7', .7, 42, .16, 10], ['#ffd1dc', .3, 36, .22, 7], ['#fff', .6, 34, .18, 7]];
    B.rbox(.05, 0, 32, .9, .08, 30, shade(col, -.25), { mat: 'tra', r: .02, bev: 1 });
    B.rbox(.08, .02, 33.5, .84, .07, 27, col, { mat: 'tyg', r: .01, bev: .4, top: shade(col, .12), deco: [...notes.map(([c2, u, z, w, h]) => B.rect('front', u, .09, u + w, .09, z, z + h, c2, { lw: .8 })), ...notes.map(([, u, z, w, h], i) => mnKnob(u + w / 2, .09, z + h - 1.5, ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d04d', '#a05bd6'][i], .5))] });
  }
});
