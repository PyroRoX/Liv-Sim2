/* Liv_Sim 2 – dekor omgjord med de mjuka byggklossarna (mobelform.js): växter, lampor, tavlor, klockor,
   gardiner, hyllor, pokaler och minnessaker. Mattan ritas på golvet (paintRug) och fläckarna är effekter.
   Delar som rör sig (visare, pendel, lava, lampor som blinkar) har live: 1 så att de inte cachas. */
'use strict';

// visare från mitten (u, v, zc) åt vinkeln a (0 = uppåt), längd L i rutor
function mdHand(B, u, v, zc, a, L, r, col) {
  const eu = u + Math.sin(a) * L, dz = Math.cos(a) * L * 45;
  if (dz >= 0) B.leg(eu, v, zc, Math.max(dz, .01), r, col, { du: u - eu, live: 1 });
  else B.leg(u, v, zc + dz, -dz, r, col, { du: eu - u, live: 1 });
}
// urtavla målad på en sida med markeringar (för golvuret, som har en platt front); visarna är egna delar
const mdFace = (u, v, z, R0, col, rim) => ({ f: 'front', fn: (c, P) => {
  const [x, y] = P(u, v, z);
  c.beginPath(); c.arc(x, y, R0, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = rim; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#333'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, s = i % 3 ? .8 : 1.4; c.fillRect(x + Math.sin(a) * R0 * .78 - s / 2, y - Math.cos(a) * R0 * .78 - s / 2, s, s); }
} });
// litet landskap i en ram (tavlan)
function mdLandscape(c, P, v, u0, u1, z0, z1, col, lux) {
  const L = (u, z) => P(u0 + (u1 - u0) * u, v, z0 + (z1 - z0) * z);
  const sky = c.createLinearGradient(...L(0, 1), ...L(0, .3)); sky.addColorStop(0, lux ? '#f0c98a' : '#9fd0f5'); sky.addColorStop(1, lux ? '#f7e2b8' : '#dff0ff');
  poly(c, [L(0, 0), L(1, 0), L(1, 1), L(0, 1)], sky, null);
  const [sx, sy] = L(.72, .78); c.fillStyle = lux ? '#ff9f4a' : '#ffd166'; c.beginPath(); c.arc(sx, sy, lux ? 4 : 3, 0, 7); c.fill();
  poly(c, [L(0, 0), L(0, .45), L(.22, .62), L(.45, .4), L(.68, .58), L(1, .38), L(1, 0)], shade(col, .1), null);
  poly(c, [L(0, 0), L(0, .25), L(.35, .34), L(.7, .2), L(1, .28), L(1, 0)], shade(col, -.22), null);
  if (lux) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .8; for (let i = 0; i < 5; i++) { const a = L(.1 + i * .18, .12), b = L(.18 + i * .18, .14); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } }
}

Object.assign(DRAW, {
  palm(B, o, D, col) {
    const wilt = o.water != null && o.water < 25, g = wilt ? '#b5a24a' : '#3f9f5f';
    // keramikkruka med mässingsband, jord och en stam i ringar som böjer sig lite
    B.cyl(.5, .5, 0, .16, 15, col, { top: .2, cap: '#4a3324' });
    B.cyl(.5, .5, 12, .205, 2.5, '#d4a94a', { cap: '#4a3324' });
    const u = .54;
    for (let i = 0; i < 3; i++) B.leg(.5 + (i + 1) * .013, .5, 15 + i * 16, 16, .055 - i * .008, i % 2 ? '#9a7550' : '#8a6644', { du: -.013, top: .05 - i * .008, mat: 'tra' });
    // kronan: långa blad som hänger utåt, slokar när den är torr
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2 + .2;
      B.leaf(u, .5, 62, i % 2 ? .38 : .42, a, shade(g, i % 3 === 0 ? .12 : i % 2 ? -.06 : 0), { tilt: wilt ? -.1 : .45, wid: .26, droop: wilt ? .9 : .5 });
    }
    for (let i = 0; i < 3; i++) B.leaf(u, .5, 63, .26, i * 2.1 + .5, shade(g, .2), { tilt: 1.1, wid: .24, droop: wilt ? .6 : .15 });
  },

  lamp(B, o, D, col) {
    const L = LX(D), lv = L.lv, lit = G.power;
    if (lv >= 4) {
      // kristallampa: fot och stång i guld, två skärmar och en krans av kristaller
      B.cyl(.5, .5, 0, .17, 3, GOLD, { top: .13, cap: shade(GOLD, .15) });
      B.leg(.5, .5, 3, 45, .018, GOLD, { mat: 'massing', top: .014 });
      B.cyl(.5, .5, 46, .24, 7, col, { top: .2, cap: lit ? '#fff8e0' : '#f4f1ea' });
      B.cyl(.5, .5, 53, .17, 8, col, { top: .11, cap: lit ? '#fff8e0' : '#f4f1ea' });
      B.ball(.5, .5, 61, .05, GOLD);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; B.ball(.5 + Math.cos(a) * .23, .5 + Math.sin(a) * .23, 41.5, .022, i % 2 ? '#e8f4ff' : '#ffffff'); }
      return;
    }
    // golvlampa: rund fot, stång och en kon-skärm; Mässing har mässingsdetaljer och en rand nertill
    const met = lv >= 3 ? '#d4a94a' : '#3b3b48', mm = lv >= 3 ? 'massing' : 'metall';
    B.cyl(.5, .5, 0, .16, 2.5, met, { top: .14, cap: shade(met, .15) });
    B.leg(.5, .5, 2.5, 49, .016, lv >= 3 ? met : '#b9c0cc', { mat: mm, top: .014 });
    if (lv >= 3) B.ball(.5, .5, 26, .03, met);
    B.cyl(.5, .5, 51, .22, 16, col, { top: .13, cap: lit ? '#fff3c4' : shade(col, .35) });
    if (lv >= 3) B.cyl(.5, .5, 51, .225, 1.2, met, { top: .22, cap: col });
  },

  painting(B, o, D, col) {
    const lux = LX(D).lv >= 4, z0 = lux ? 26 : 30, h = lux ? 40 : 32;
    // ram i trä (guld på nivå 4) med passepartout och ett landskap
    B.rbox(.1, 0, z0, .8, .05, h, lux ? GOLD : '#a8703f', { mat: lux ? 'massing' : 'tra', r: .01, bev: lux ? 1.5 : 1, deco: [{ f: 'front', fn: (c, P) => {
      const a = lux ? .17 : .16, b = 1 - a, za = z0 + (lux ? 5 : 3.5), zb = z0 + h - (lux ? 5 : 3.5);
      poly(c, [P(a - .02, .05, za - 1.5), P(b + .02, .05, za - 1.5), P(b + .02, .05, zb + 1.5), P(a - .02, .05, zb + 1.5)], lux ? '#f4ead2' : '#f4f1ea', null);
      mdLandscape(c, P, .05, a + .02, b - .02, za + 1, zb - 1, col, lux);
      if (lux) { poly(c, [P(a - .02, .05, za - 1.5), P(b + .02, .05, za - 1.5), P(b + .02, .05, zb + 1.5), P(a - .02, .05, zb + 1.5)], null, '#b8860b', 1); }
    } }] });
    if (lux) B.rbox(.42, .05, z0 - 4, .16, .02, 3, GOLD, { mat: 'massing', r: .005, bev: .3 });   // namnskylt
  },

  sculpture(B, o, D, col) {
    // sockel i marmor och en mjuk, abstrakt figur i tre delar
    B.rbox(.24, .24, 0, .52, .52, 4, '#d8d2c6', { mat: 'marmor', r: .03, bev: 1 });
    B.rbox(.28, .28, 4, .44, .44, 20, '#ece7dd', { mat: 'marmor', r: .03, bev: 1.2 });
    B.ball(.5, .5, 24, .17, col, { squash: .75 });
    B.leg(.5, .5, 36, 8, .07, shade(col, .05), { top: .05, mat: 'keramik' });
    B.ball(.5, .52, 42, .12, shade(col, .1));
    B.ball(.55, .46, 53, .06, '#d4a94a');
  },

  grave(B, o, D, col) {
    // gräskulle, sten med rundad topp och ett hjärta, blommor och ett ljus framför
    B.rbox(.1, .22, 0, .8, .66, 3, '#7fb069', { mat: 'tyg', r: .2, bev: 1.5 });
    B.rbox(.2, .34, 3, .6, .22, 26, col, { mat: 'marmor', r: .05, bev: 5, deco: [{ f: 'front', fn: (c, P) => {
      const [x, y] = P(.5, .56, 18); c.fillStyle = shade(col, -.35); c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillText('♥', x, y);
      c.strokeStyle = shade(col, -.25); c.lineWidth = .7; c.beginPath(); c.moveTo(...P(.32, .56, 10)); c.lineTo(...P(.68, .56, 10)); c.stroke();
    } }] });
    for (const [u, cc] of [[.3, '#e2553f'], [.38, '#f6d04d'], [.46, '#ff7eb6']]) { B.leg(u, .7, 3, 5, .008, '#4f8a3f', { top: .006 }); B.ball(u, .7, 7.5, .025, cc); }
    B.cyl(.68, .72, 3, .035, 5, '#f4f1ea', { cap: '#f6d04d' });
  },

  grandclock(B, o, D, col) {
    const L = LX(D), wood = L.wood, br = '#d4a94a';
    // sockel, skåp med glasruta och pendel, huvud med urtavla och krön
    B.rbox(.2, .28, 0, .6, .5, 6, shade(wood, -.15), { mat: 'traMork', r: .03, bev: 1.2 });
    B.rbox(.27, .33, 6, .46, .38, 46, wood, { mat: 'traMork', r: .02, bev: .8, deco: [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.35, .71, 11), P(.65, .71, 11), P(.65, .71, 47), P(.35, .71, 47)], 'rgba(30,20,10,.6)', br, 1);
      c.fillStyle = 'rgba(255,255,255,.22)'; poly(c, [P(.37, .71, 40), P(.42, .71, 46), P(.42, .71, 30), P(.37, .71, 24)], c.fillStyle, null);
    } }] });
    // pendeln svänger bakom glaset
    const sw = Math.sin(R.time * 3) * .07;
    B.leg(.5, .715, 22, 24, .006, '#d8b56a', { du: sw, live: 1 }); B.ball(.5 + sw, .715, 17, .045, GOLD, { squash: .4 });
    B.rbox(.22, .3, 52, .56, .45, 22, wood, { mat: 'traMork', r: .03, bev: 1.2, deco: [mdFace(.5, .75, 63, 8.5, col, br)] });
    { const mins = minOfDay(G.t); mdHand(B, .5, .755, 63, (mins / 60) % 12 / 12 * Math.PI * 2, .07, .007, '#222'); mdHand(B, .5, .758, 63, mins % 60 / 60 * Math.PI * 2, .11, .005, '#222'); }
    B.rbox(.2, .28, 74, .6, .49, 5, shade(wood, .08), { mat: 'traMork', r: .04, bev: 2.5 });
    B.ball(.5, .52, 79, .04, br);
  },

  wallclock(B, o, D, col) {
    const mins = minOfDay(G.t), h = (mins / 60) % 12, m = mins % 60;
    // rund ram mot väggen, urtavla, markeringar och visare som följer speltiden
    B.rod(.5, 0, 44, .05, .2, col, { mat: 'plast', ax: 'v' });
    B.rod(.5, 0, 46, .056, .155, '#fffaf0', { mat: 'keramik', ax: 'v' });
    const zc = 53;
    for (let i = 0; i < 12; i += 3) { const a = i / 12 * Math.PI * 2, rr = .013; B.ball(.5 + Math.sin(a) * .125, .058, zc + Math.cos(a) * .125 * 45 - rr * 45, rr, '#3b3b48'); }
    mdHand(B, .5, .062, zc, h / 12 * Math.PI * 2, .08, .009, '#222');
    mdHand(B, .5, .066, zc, m / 60 * Math.PI * 2, .12, .006, '#222');
    B.ball(.5, .068, zc - .6, .014, '#e2553f');
  },

  lavalamp(B, o, D, col) {
    // kon-fot i metall, glas med färgad vätska och lava som stiger och sjunker, lock
    B.cyl(.5, .5, 0, .17, 10, '#c9ced6', { top: .09, cap: '#c9ced6' });
    B.rbox(.4, .4, 10, .2, .2, 30, shade(col, .55), { mat: 'glas', r: .1, bev: 2 });
    B.ball(.5, .5, 10.5, .06, col, { squash: .45 });
    for (let i = 0; i < 3; i++) { const p = (Math.sin(R.time * .7 + i * 2.1) + 1) / 2, r = .04 + i * .008; B.ball(.5 + Math.sin(R.time + i) * .02, .5, 12 + p * 20, r * (1 - p * .2), col, { squash: 1.2 }); }
    B.cyl(.5, .5, 40, .08, 5, '#c9ced6', { top: .06, cap: '#d8dce4' });
  },

  cactus(B, o, D, col) {
    const wilt = o.water != null && o.water < 25, g = wilt ? '#a5a24a' : '#3f9a5a', th = wilt ? 16 : 26;
    // lerkruka med jord, en pelare med rundad topp, två armar och en blomma när den mår bra
    B.cyl(.5, .5, 0, .15, 12, col, { top: .18, cap: '#6b4a2a' });
    B.cyl(.5, .5, 10, .185, 2.5, shade(col, .08), { cap: '#5a3f2e' });
    B.leg(.5, .5, 12, th, .075, g, { top: .068 });
    B.ball(.5, .5, 12 + th - 3, .068, shade(g, .06), { squash: .7 });
    if (!wilt) {
      B.rod(.33, .5, 21, .14, .035, g); B.leg(.34, .5, 22.5, 7, .035, g, { top: .032 }); B.ball(.34, .5, 28, .032, shade(g, .06));
      B.rod(.55, .5, 18, .13, .032, g); B.leg(.66, .5, 19.5, 8, .032, g, { top: .03 }); B.ball(.66, .5, 26, .03, shade(g, .06));
      B.ball(.5, .5, 39.5, .045, '#ff7eb6', { squash: .7 });
    }
  },

  floorvase(B, o, D, col) {
    // hög vas i keramik (buktig, i ringar) med fluffigt pampasgräs
    const prof = [.1, .15, .17, .16, .12, .085, .08, .095], hs = 34 / (prof.length - 1);
    for (let i = 0; i < prof.length - 1; i++) B.cyl(.5, .5, i * hs, prof[i], hs + .1, i === 3 ? shade(col, -.06) : col, { top: prof[i + 1], cap: i === prof.length - 2 ? '#4a3a2a' : col });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + .4, du = Math.cos(a) * .1, dv = Math.sin(a) * .1;
      B.leg(.5 + du, .5 + dv, 33, 22 + (i % 3) * 4, .006, '#a08a6a', { du: -du, dv: -dv, top: .005 });
      B.leaf(.5 + du, .5 + dv, 50 + (i % 3) * 4, .22, a, i % 2 ? '#efe2c6' : '#e6d6b4', { tilt: 1.25, wid: .5, droop: .1 });
    }
  },

  curtains(B, o, D, col) {
    // stång med knoppar och två gardiner i tyg som hänger i veck
    B.rod(.02, .03, 66, .96, .012, '#8a6a4a', { mat: 'tra' });
    for (const u of [.03, .97]) B.ball(u, .045, 65.6, .018, '#6b4a32');
    for (const u0 of [.02, .76]) {
      B.drape(u0, .06, 22, .22, 0, 44, col, { folds: 3, amp: .02, mat: 'tyg' });
      for (let i = 0; i < 4; i++) B.ball(u0 + .03 + i * .055, .045, 65.2, .01, '#c9ced6');
    }
  },

  blinds(B, o, D, col) {
    // överlist, lameller och en dragsnodd
    B.rbox(.14, .01, 62, .72, .05, 3, shade(col, -.1), { mat: 'plast', r: .01, bev: .6 });
    B.rbox(.16, .02, 44, .68, .025, 18, col, { mat: 'plast', r: .004, bev: .2, deco: [{ f: 'front', fn: (c, P) => {
      for (let z = 44.6; z < 62; z += 2.2) { poly(c, [P(.16, .045, z), P(.84, .045, z), P(.84, .045, z + 1.4), P(.16, .045, z + 1.4)], shade(col, .12), null); c.strokeStyle = shade(col, -.28); c.lineWidth = .6; c.beginPath(); c.moveTo(...P(.16, .045, z)); c.lineTo(...P(.84, .045, z)); c.stroke(); }
    } }] });
    B.leg(.8, .05, 32, 30, .004, '#f4f1ea', { top: .004 }); B.ball(.8, .05, 30, .012, '#f4f1ea');
  },

  wallshelf(B, o, D, col) {
    // två konsoler, hyllplan och några saker: böcker, en vas och en liten kruka
    for (const u of [.2, .74]) B.rbox(u, 0, 40, .06, .2, 6, '#8a8a94', { mat: 'metall', r: .01, bev: .5 });
    B.slab(.12, 0, 46, .76, .24, 2.5, col, { mat: 'tra' });
    for (const [u, w, h, cc] of [[.18, .05, 9, '#e2553f'], [.235, .045, 8, '#3fa7d6'], [.285, .05, 9.5, '#f6d04d']]) B.rbox(u, .05, 48.5, w, .14, h, cc, { mat: 'plast', r: .005, bev: .3 });
    B.cyl(.5, .12, 48.5, .045, 8, '#7fd3c9', { top: .03, cap: '#5aa8a0' });
    B.cyl(.7, .12, 48.5, .05, 5, '#e08a5f', { top: .06, cap: '#4a3324' });
    for (let i = 0; i < 4; i++) B.leaf(.7, .12, 53, .1, i * 1.6, '#4fae5c', { tilt: .9, wid: .4, droop: .2 });
  },

  barelamp(B, o, D, col) {
    // en enkel stånglampa med en naken glödlampa
    B.cyl(.5, .5, 0, .15, 2.5, col, { top: .13 });
    B.leg(.5, .5, 2.5, 50, .014, col, { mat: 'metall' });
    B.cyl(.5, .5, 52.5, .03, 3, '#3b3b48', { cap: '#2e2e36' });
    B.ball(.5, .5, 55, .05, G.power ? '#fff6c8' : '#e8e4dc');
  },

  nailhook(B, o, D, col) {
    // spiken som tavlan hängde på och en ljusare fläck där den satt
    B.rbox(.36, 0, 36, .28, .006, 14, o.bg || '#efe6c6', { r: 0, bev: 0, deco: [{ f: 'front', fn: (c, P) => { c.save(); c.globalAlpha = .12; poly(c, [P(.38, .006, 37), P(.62, .006, 37), P(.62, .006, 49), P(.38, .006, 49)], '#000', null); c.restore(); } }] });
    B.rod(.5, 0, 52, .05, .01, col, { mat: 'metall', ax: 'v' });
  },

  threshold(B, o, D, col) {
    // tröskel i trä med en nött mitt
    B.rbox(.05, .86, 0, .9, .14, .8, col, { mat: 'tra', r: .01, bev: .3, deco: [{ f: 'top', fn: (c, P) => { c.save(); c.globalAlpha = .35; poly(c, [P(.3, .88, .8), P(.7, .88, .8), P(.66, .98, .8), P(.34, .98, .8)], '#f4e6c8', null); c.restore(); } }] });
  },

  trophy(B, o, D, col) {
    // sockel i mörkt trä med en mässingsskylt, fot, pokal med öron
    B.rbox(.24, .24, 0, .52, .52, 14, '#4a2a22', { mat: 'traMork', r: .03, bev: 1.2, deco: [B.rect('front', .34, .76, .66, .76, 4, 10, '#e8d39a', { lw: .6 })] });
    B.rbox(.32, .32, 14, .36, .36, 5, '#4a2a22', { mat: 'traMork', r: .03, bev: 1 });
    B.cyl(.5, .5, 19, .1, 2, col, { top: .07 });
    B.leg(.5, .5, 21, 9, .025, col, { mat: 'massing', top: .04 });
    B.cyl(.5, .5, 30, .1, 16, col, { top: .2, cap: shade(col, -.3) });
    for (const s of [-1, 1]) { B.leg(.5 + s * .29, .5, 33, 6, .014, col, { du: -s * .13, mat: 'massing' }); B.leg(.5 + s * .19, .5, 39, 6, .014, col, { du: s * .1, mat: 'massing' }); }
  },

  heirloom(B, o, D, col) {
    // pelare med guldkant, arvegodset som en ikon och en glaskupa över
    B.rbox(.2, .2, 0, .6, .6, 22, col, { mat: 'tra', r: .03, bev: 1.2, deco: [B.rect('front', .28, .8, .72, .8, 4, 18, shade(col, .12), { lw: .7 }), goldLine('front', .2, .8, .8, .8, 20, 22, GOLD)] });
    B.custom(.3, .3, .4, .4, 22, 44, (c, P) => {
      const [x, y] = P(.5, .5, 22);
      c.save(); c.font = '15px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(o.ico || '📷', x, y - 2); c.restore();
    });
    B.rbox(.27, .27, 22, .46, .46, 26, null, { mat: 'glas', r: .23, bev: 9 });
  },

  souvenir(B, o, D, col) {
    // låg pelare med en souvenir (ikon) och en liten mässingsskylt
    B.rbox(.18, .18, 0, .64, .64, 30, col, { mat: 'tra', r: .03, bev: 1.2, deco: [B.rect('front', .25, .82, .75, .82, 6, 24, shade(col, .12), { lw: .7 }), B.rect('front', .4, .82, .6, .82, 26, 28, '#d4a94a', { s: 0 })] });
    B.custom(.18, .18, .64, .64, 30, 52, (c, P) => {
      const [x, y] = P(.5, .5, 30);
      c.save(); c.font = '17px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(o.ico || '🎁', x, y - 1); c.restore();
    });
  },

  alarm(B, o, D, col) {
    // larmpanel på väggen: display, knappsats och en lampa som blinkar
    B.rbox(.3, 0, 40, .4, .05, 22, col, { mat: 'plast', r: .01, bev: .8, deco: [{ f: 'front', fn: (c, P) => {
      const dark = shade(col, -.55);
      poly(c, [P(.35, .05, 45), P(.65, .05, 45), P(.65, .05, 56), P(.35, .05, 56)], dark, null);
      c.fillStyle = '#7fe0ff'; const [tx, ty] = P(.5, .05, 52); c.fillRect(tx - 5, ty - 2, 10, 3);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const [x, y] = P(.4 + i * .1, .05, 46 + j * 2.6); c.fillStyle = '#d8dce4'; c.fillRect(x - 1.2, y - 1, 2.4, 1.8); }
    } }] });
    B.ball(.6, .05, 57.5, .022, Math.sin((R.time || 0) * 5) > 0 ? '#ff3b3b' : '#7a1f1f', { squash: .6 });
  },

  growth(B, o, D, col) {
    // en hög bräda med centimeterstreck och barnens märken
    B.rbox(.36, .62, 0, .28, .1, 104, col, { mat: 'traLjus', r: .01, bev: .6, live: 1, deco: [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = '#8a5a3a'; c.lineWidth = .8;
      for (let cm = 60; cm <= 190; cm += 10) { const a = P(.36, .72, cm * .52), b = P(cm % 50 ? .44 : .5, .72, cm * .52); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      const S = G.spar; if (!S || !S.marks) return;
      for (const m of S.marks.slice(-14)) {
        const a = P(.4, .72, m.h * .52), b = P(.64, .72, m.h * .52); c.strokeStyle = m.c || '#e2553f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
        c.font = 'bold 7px Nunito,sans-serif'; c.fillStyle = m.c || '#e2553f'; c.textAlign = 'right'; c.fillText(m.name[0], b[0] - 1, b[1] - 1.5);
      }
    } }] });
  },

  photos(B, o, D, col) {
    // låg hylla med två luckor och tre ramar med familjens senaste minnesbilder
    B.rbox(.08, .3, 0, .84, .5, 30, col, { mat: 'tra', r: .03, bev: 1.2, deco: [B.rect('front', .13, .8, .48, .8, 4, 26, shade(col, .1), { lw: .7 }), B.rect('front', .52, .8, .87, .8, 4, 26, shade(col, .1), { lw: .7 }), mnKnob(.45, .8, 15, '#d4a94a', 1), mnKnob(.55, .8, 15, '#d4a94a', 1)] });
    const ph = (typeof mems === 'function' ? mems() : []).filter(m => m.snap).slice(-3);
    [[.14, .46, .2, 1, '#c9a23a'], [.38, .42, .26, 1.3, '#3b3b48'], [.66, .48, .2, 1, '#f4f1ea']].forEach(([u, v, w, k, fc], i) => {
      const h = 11 * k, m = ph[ph.length - 1 - i];
      B.rbox(u + .02, v + .06, 30, .03, .05, h * .5, fc, { mat: 'plast', r: .005, bev: .2 });   // stöd bakom ramen
      B.rbox(u, v, 30, w, .03, h, fc, { mat: i === 0 ? 'massing' : 'plast', r: .005, bev: .4 });
      // bilden: en tunn platta framför ramen som ritas om (minnesbilderna byts)
      const pu = u + .025, pw = w - .05, z0 = 31.5, ph2 = h - 3;
      B.box(pu, v + .03, z0, pw, .003, ph2, '#bfe0ff', [{ f: 'front', fn: (c, P) => {
        const a = P(pu, v + .033, z0 + ph2), b = P(pu + pw, v + .033, z0), x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]);
        const im = m && typeof imgOf === 'function' && imgOf(m.snap);
        if (im) { c.drawImage(im, 16, 8, 96, 80, x0, y0, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); return; }
        poly(c, [P(pu, v + .033, z0), P(pu + pw, v + .033, z0), P(pu + pw, v + .033, z0 + 2.5), P(pu, v + .033, z0 + 2.5)], '#5fbf6f', null);
        const [fx, fy] = P(pu + pw / 2, v + .033, z0 + 4.5); c.fillStyle = '#e2553f'; c.beginPath(); c.arc(fx - 1.5, fy, 1.6, 0, 7); c.arc(fx + 2, fy + .5, 1.6, 0, 7); c.fill();
      } }], { noStroke: 1 });
    });
  }
});
