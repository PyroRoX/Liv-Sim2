/* Liv_Sim 2 – trädgård och natur omgjorda med de mjuka byggklossarna (mobelform.js): träd, gran, buske, rabatt, häck,
   grillar, parkbänk, gungställning, brevlåda, plaskpool, studsmatta, odlingslåda, fågelbord, solstol, parasoll,
   eldstad, fågelbad, björk, ek, stubbe, ormbunke och vass.
   Kronor och annat som byter färg med årstiden ritas med kulor och cylindrar (cachas inte), så att färgen alltid stämmer.
   Damm, fontän och eldens lågor är effekter. */
'use strict';

const muSe = () => seasonOf()[0];
// en krona av kulor: [u, v, z, r, ljushet]
function muCrown(B, list, col) { for (const [u, v, z, r, k] of list) B.orb(u, v, z, r, shade(col, k || 0)); }
// de här ser olika ut per årstid (sz lägger årstiden i cachenyckeln)
for (const k of ['trad', 'gran', 'buske', 'hack', 'bjork', 'ek']) if (OBJ[k]) OBJ[k].sz = 1;

Object.assign(DRAW, {
  tree(B, o, D, col) {
    const se = muSe(), leaf = se === 'host' ? '#e98a3f' : col;
    // stam som smalnar av och två grenar; kronan i fem kulor (kala grenar med snö på vintern)
    B.leg(.5, .5, 0, 40, .05, '#8a5a3b', { top: .035, mat: 'tra' });
    mhSeg(B, .5, .5, 26, .36, .44, 40, .02, '#8a5a3b', { mat: 'tra' }); mhSeg(B, .5, .5, 30, .64, .58, 44, .02, '#8a5a3b', { mat: 'tra' });
    if (se === 'vinter') { mhSeg(B, .5, .5, 38, .44, .6, 54, .015, '#8a5a3b', { mat: 'tra' }); B.orb(.5, .5, 38, .1, '#f4f8fa', { squash: .5 }); return; }
    muCrown(B, [[.5, .5, 30, .34, -.04], [.34, .42, 46, .22, .06], [.66, .6, 44, .21, -.1], [.46, .62, 52, .2, .02], [.55, .42, 58, .2, .14]], leaf);
  },

  pine(B, o, D, col) {
    const snow = muSe() === 'vinter';
    // stam och tre våningar av kottar som smalnar uppåt, snö på topparna på vintern
    B.leg(.5, .5, 0, 18, .045, '#8a5a3b', { mat: 'tra' });
    for (let i = 0; i < 3; i++) {
      const z = 10 + i * 22, r = .4 - i * .1;
      B.cyl(.5, .5, z, r, 34 - i * 4, shade(col, i * .07), { top: .015, cap: shade(col, i * .07) });
      if (snow) B.cyl(.5, .5, z + 20 - i * 2.5, r * .42, 14 - i * 1.5, '#f4f8fa', { top: .01 });
    }
  },

  bush(B, o, D, col) {
    const g = muSe() === 'host' ? '#c9a43a' : '#4fae5c';
    // rund buske i fem kulor, med blommor (färg 2 och 3)
    muCrown(B, [[.32, .58, 0, .2, -.1], [.66, .54, 0, .2, -.04], [.48, .38, 2, .2, -.02], [.5, .52, 8, .22, .04], [.44, .5, 15, .14, .12]], g);
    if (o.c > 0 && muSe() !== 'vinter') for (let i = 0; i < 5; i++) B.orb(.3 + (i % 3) * .2, .36 + Math.floor(i / 3) * .3 + (i % 2) * .05, 13 + i * 2.5, .045, col);
  },

  flowers(B, o, D, col) {
    // rabatt med jord och kant, nio blommor på stjälkar med blad
    B.rbox(.08, .08, 0, .84, .84, 3, '#a8784a', { mat: 'tra', r: .04, bev: .8, top: '#5a3a24' });
    for (let i = 0; i < 9; i++) {
      const u = .2 + (i % 3) * .3, v = .2 + Math.floor(i / 3) * .3, h = 9 + (i % 2) * 3;
      B.leg(u, v, 3, h, .008, '#3f9f5f'); B.leaf(u, v, 5, .1, i * 1.7, '#4fae5c', { tilt: .5, wid: .5, droop: .1 });
      B.orb(u, v, 1 + h, .07, i % 2 ? col : shade(col, .4), { squash: .6 });
    }
  },

  hedge(B, o, D, col) {
    // klippt häck med rundade kanter och några kulor av blad ovanpå
    B.rbox(.04, .2, 0, .92, .6, 24, col, { mat: 'tyg', r: .14, bev: 7 });
    B.orb(.25, .45, 17, .14, shade(col, .1)); B.orb(.5, .55, 18, .15, shade(col, .06)); B.orb(.75, .48, 17, .13, shade(col, .03));
  },

  grill(B, o, D, col) {
    const L = LX(D);
    if (L.lv >= 3) {
      // utekök: murat skåp med luckor, bänkskiva med galler, lock och termometer
      B.rbox(.04, .1, 0, .92, .8, 22, '#8a8a96', { mat: 'marmor', r: .02, bev: 1, deco: [B.rect('front', .1, .9, .48, .9, 4, 18, '#6f6f7c', { lw: .7 }), B.rect('front', .52, .9, .9, .9, 4, 18, '#6f6f7c', { lw: .7 }), mnKnob(.45, .9, 11, L.metal, 1), mnKnob(.55, .9, 11, L.metal, 1)] });
      B.slab(.02, .08, 22, .96, .84, 3, col, { mat: 'marmor', deco: [{ f: 'top', fn: (c, P) => { poly(c, [P(.18, .18, 25), P(.82, .18, 25), P(.82, .72, 25), P(.18, .72, 25)], '#2e2e36', null); c.strokeStyle = o.on ? '#ff7a3a' : '#666'; c.lineWidth = 1; for (let u = .22; u < .8; u += .08) { c.beginPath(); c.moveTo(...P(u, .2, 25)); c.lineTo(...P(u, .7, 25)); c.stroke(); } } }] });
      B.rbox(.06, .08, 25, .88, .1, 14, L.metal, { mat: 'metall', r: .03, bev: 2 });
      B.rod(.3, .2, 33, .4, .012, '#2e2e36', { mat: 'plast' });
    } else {
      // klotgrill på tre ben med lock bakåt och galler
      for (const [u, v] of [[.3, .32], [.7, .32], [.5, .72]]) B.leg(.5, .48, 2, 14, .014, '#2e2e36', { du: u - .5, dv: v - .48, mat: 'metall' });
      B.orb(.5, .48, 10, .24, col, { squash: .55 });
      B.cyl(.5, .48, 19, .24, .6, '#555', { cap: '#3a3a40', deco: (c, x, y, rx, ry) => { c.strokeStyle = o.on ? '#ff7a3a' : '#777'; c.lineWidth = .8; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x - rx * .8, y + i * ry * .22); c.lineTo(x + rx * .8, y + i * ry * .22); c.stroke(); } } });
      if (!o.on) B.orb(.5, .48, 18, .245, col, { squash: .45 });
      B.orb(.5, .48, o.on ? 19.5 : 28.5, .025, '#2e2e36');
    }
    if (o.on) for (let i = 0; i < 3; i++) B.ball(.5 + Math.sin(R.time * 3 + i) * .06, .45, 30 + ((R.time * 20 + i * 8) % 24), .06 - i * .012, '#d8d8dc');
  },

  bench(B, o, D, col) {
    const w = D.w, M = '#3b3b48';
    // gjutna gavlar, sits av ribbor (sitthöjd 16), rygg av ribbor och armstöd
    for (const u of [.08, w - .14]) { B.rbox(u, .3, 0, .06, .6, 3, M, { mat: 'metall', r: .02, bev: .5 }); B.leg(u + .03, .4, 3, 9, .02, M, { mat: 'metall' }); B.leg(u + .03, .8, 3, 9, .02, M, { mat: 'metall' }); B.leg(u + .03, .22, 3, 34, .02, M, { mat: 'metall', dv: .06 }); B.rod(u + .03, .3, 22, .55, .015, M, { mat: 'metall', ax: 'v' }); }
    for (let i = 0; i < 4; i++) B.slab(.05, .32 + i * .15, 13, w - .1, .12, 3, col, { mat: 'tra' });
    for (let i = 0; i < 3; i++) B.rbox(.05, .19, 19 + i * 5.5, w - .1, .05, 4, col, { mat: 'tra', r: .01, bev: .5 });
  },

  swing(B, o, D, col) {
    const W = D.w || 2;
    // A-ställning i båda ändar, bom med krokar, gungbräda i rep (borta när någon gungar)
    for (const u of [.08, W - .08]) { mhSeg(B, u, .12, 0, u, .5, 64, .03, col, { mat: 'plast' }); mhSeg(B, u, .88, 0, u, .5, 64, .03, col, { mat: 'plast' }); B.rod(u, .28, 22, .44, .015, col, { mat: 'plast', ax: 'v' }); }
    B.rod(.04, .47, 62, W - .08, .035, shade(col, -.1), { mat: 'plast' });
    const busy = G.sims.some(s => s.cur && s.cur.obj === o.id && s.anim === 'swing');
    for (const u of [.82, 1.18]) B.orb(u, .5, 62, .02, '#9aa3b0');
    if (!busy) { B.rbox(.78, .42, 18, .44, .16, 2.5, '#3fa7d6', { mat: 'plast', r: .04, bev: .8 }); for (const u of [.82, 1.18]) B.leg(u, .5, 20.5, 41, .006, '#d8c9a8', { mat: 'tyg' }); }
  },

  mailbox(B, o, D, col) {
    // stolpe, brevlåda med rundat lock och lucka, röd flagga när det finns räkningar
    B.leg(.5, .5, 0, 26, .035, '#8a5a3a', { mat: 'tra' });
    B.rbox(.3, .3, 26, .4, .4, 14, col, { mat: 'metall', r: .04, bev: 5, deco: [B.rect('front', .36, .7, .64, .7, 29, 33, shade(col, -.25), { lw: .6 })] });
    if (G.bills.length) B.box(.7, .4, 32, .04, .06, 16, '#e2553f', [B.rect('right', .74, .4, .74, .55, 42, 48, '#e2553f')]);
  },

  kiddiepool(B, o, D, col) {
    const busy = G.sims.some(s => s.cur && s.cur.obj === o.id && present(s) && s.anim === 'splash');
    // uppblåst kant i två ringar och vatten med krusningar och en badanka
    B.cushion(.14, .14, 0, 1.72, 1.72, 5, col, { r: .84, mat: 'plast', seam: false });
    B.cushion(.14, .14, 5, 1.72, 1.72, 4, shade(col, .2), { r: .84, mat: 'plast', seam: false });
    B.cyl(1, 1, 0, .7, 7.5, '#9fdcf5', { cap: '#7fd3f7', deco: (c, x, y, rx, ry) => {
      const tt = R.time * (busy ? 3 : 1); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) { const k = (tt * .4 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(x + (i - 1) * rx * .25, y + (i % 2 ? -1 : 1) * ry * .15, rx * .2 * (1 + k * 1.5), ry * .2 * (1 + k * 1.5), 0, 0, 7); c.stroke(); } c.globalAlpha = 1;
    } });
    B.ball(1.35, .85, 7 + Math.sin(R.time * 2) * .5, .06, '#f6d04d', { squash: .7 }); B.ball(1.3, .82, 9.5, .035, '#f6d04d');
  },

  trampoline(B, o, D, col) {
    const sag = using(o, 'jump') ? Math.max(0, -Math.sin(R.time * 5)) * 3 : 0;
    // fyra ben, stoppad kant och en duk som sjunker när man hoppar
    for (const [u, v] of [[.35, .35], [1.65, .35], [.35, 1.65], [1.65, 1.65]]) B.leg(u, v, 0, 9, .025, '#2e2e36', { mat: 'metall', du: (u - 1) * .1, dv: (v - 1) * .1 });
    B.cushion(.18, .18, 8, 1.64, 1.64, 4, col, { r: .82, mat: 'plast' });
    B.cyl(1, 1, 9 - sag, .66, 3, '#2e2e36', { cap: '#3b3b48', deco: (c, x, y, rx, ry) => { c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x, y, rx * .25 * i, ry * .25 * i, 0, 0, 7); c.stroke(); } } });
  },

  planter(B, o, D, col) {
    const g = clamp((o.grow || 0) / 100, 0, 1);
    // pallkrage i trä med jord, sex plantor som växer (o.grow) och bär frukt när de är färdiga
    B.rbox(.08, .08, 0, .84, .84, 12, col, { mat: 'tra', r: .02, bev: .8, top: '#5a3a20', deco: [B.rect('front', .08, .92, .92, .92, 6, 6.6, shade(col, -.2), { s: 0 }), B.rect('right', .92, .08, .92, .92, 6, 6.6, shade(col, -.2), { s: 0 })] });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const u = .25 + i * .25, v = .32 + j * .36;
      if (g <= .02) { B.orb(u, v, 11.5, .02, '#7a5a3a', { squash: .5 }); continue; }
      const h = 2 + g * 10, c2 = (i + j) % 2 ? '#5fbf6f' : '#6fcf6a';
      B.leg(u, v, 12, h, .01, '#4f9a4f');
      for (let k = 0; k < 3; k++) B.leaf(u, v, 12 + h * (.4 + k * .25), .05 + g * .07, k * 2.1 + i, c2, { tilt: .6, wid: .55, droop: .15 });
      if (g >= 1) B.orb(u + .05, v + .05, 12, .04, (i + j) % 2 ? '#f2a541' : '#e2553f');
    }
  },

  birdtable(B, o, D, col) {
    // stolpe med fot, bricka med frön, fyra pinnar och tak; fåglar som hoppar om dagen
    B.leg(.5, .5, 0, 34, .035, '#8a5a3a', { mat: 'tra', top: .03 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; B.leg(.5, .5, 0, 6, .012, '#8a5a3a', { du: Math.cos(a) * .15, dv: Math.sin(a) * .15, mat: 'tra' }); }
    B.slab(.22, .22, 34, .56, .56, 3, '#c98d5a', { mat: 'tra', deco: [{ f: 'top', fn: (c, P) => { c.fillStyle = '#e8c48a'; for (let i = 0; i < 14; i++) { const [x, y] = P(.3 + hash(i, 5) * .4, .3 + hash(5, i) * .4, 37); c.fillRect(x - .8, y - .5, 1.6, 1); } } }] });
    for (const [u, v] of [[.27, .27], [.73, .73], [.27, .73], [.73, .27]]) B.leg(u, v, 37, 12, .012, '#8a5a3a', { mat: 'tra' });
    B.rbox(.16, .16, 49, .68, .68, 7, col, { mat: 'tra', r: .03, bev: 4.2 });
    if (dayHours() && !['regn', 'sno'].includes(G.weather)) for (let i = 0; i < 2; i++) { const hop = Math.abs(Math.sin(R.time * 3 + i * 2)) * 2, u = .38 + i * .25, v = .45 + i * .1, c2 = ['#f2a541', '#3fa7d6'][i]; B.ball(u, v, 37 + hop, .04, c2); B.ball(u - .03, v, 40 + hop, .025, shade(c2, .1)); }
  },

  sunlounger(B, o, D, col) {
    const M = LX(D).metal;
    // ram med ben, liggdyna med ränder (ligghöjd 13), ryggstöd i ribbor som lutar och en nackkudde
    for (const u of [.2, .8]) { B.rod(u - .015, .15, 8, 1.7, .015, M, { mat: 'metall', ax: 'v' }); for (const v of [.3, 1.75]) B.leg(u, v, 0, 9, .015, M, { mat: 'metall' }); }
    B.rbox(.18, .55, 10, .64, 1.35, 3, col, { r: .05, bev: 1.2, mat: 'tyg', deco: [{ f: 'top', fn: (c, P) => { c.fillStyle = 'rgba(255,255,255,.55)'; for (let v = .62; v < 1.85; v += .2) poly(c, [P(.18, v, 13), P(.82, v, 13), P(.82, v + .1, 13), P(.18, v + .1, 13)], c.fillStyle, null); } }] });
    for (let i = 0; i < 6; i++) { const t = (i + .5) / 6; B.rod(.19, .53 - .38 * t, 12 + 19 * t, .62, .028, i % 2 ? shade(col, .3) : col, { mat: 'tyg' }); }
    for (const u of [.2, .8]) mhSeg(B, u, .55, 10, u, .14, 32, .013, M, { mat: 'metall' });
    B.cushion(.3, .13, 30, .4, .12, 4, '#f4f1ea', { r: .05, seam: false });
  },

  parasol(B, o, D, col) {
    // fot, stång, skärm som en låg kon med vit kappa och knopp
    B.rbox(.3, .3, 0, .4, .4, 4, '#555', { mat: 'metall', r: .08, bev: 1.5 });
    B.leg(.5, .5, 4, 64, .02, '#e8e2d6', { mat: 'traLjus' });
    B.cyl(.5, .5, 52, 1.05, 2.5, '#fffaf0', { top: 1.02 });
    B.cyl(.5, .5, 54.5, 1.02, 14, col, { top: .04, cap: col });
    B.orb(.5, .5, 67.5, .035, '#e8e2d6');
  },

  firepit(B, o, D, col) {
    const on = mbFireOn(o);
    // ring av stenar, aska, korslagda vedträn och eld när den är tänd
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; B.orb(.5 + Math.cos(a) * .32, .5 + Math.sin(a) * .32, 0, .085, shade(col, (i % 3 - 1) * .08), { squash: .75 }); }
    B.cyl(.5, .5, 0, .26, 1.5, '#3a3030', { cap: '#4a3f3a' });
    mhSeg(B, .3, .42, 2.5, .7, .58, 6, .035, D.cols[1] || '#6b3f26', { mat: 'traMork' });
    mhSeg(B, .32, .6, 2.5, .68, .4, 6, .035, D.cols[1] || '#6b3f26', { mat: 'traMork' });
    if (on) B.custom(.1, .1, .8, .8, 8, 40, (c, P) => {
      const [x, y] = P(.5, .5, 6);
      c.fillStyle = 'rgba(255,140,40,.2)'; c.beginPath(); c.ellipse(x, y, 30, 15, 0, 0, 7); c.fill(); mbFlame(c, x, y, .9, R.time);
      c.fillStyle = 'rgba(255,200,120,.8)'; for (let i = 0; i < 3; i++) { const p = (R.time * .6 + i * .33) % 1; c.fillRect(x + Math.sin(i * 3 + R.time) * 6, y - 16 - p * 20, 1.2, 1.2); }
    });
  },

  birdbath(B, o, D, col) {
    // fot, smal pelare, skål med vatten och en fågel som badar om dagen
    B.cyl(.5, .5, 0, .2, 4, shade(col, -.1), { top: .16 });
    B.leg(.5, .5, 4, 20, .07, col, { top: .05, mat: 'marmor' });
    B.cyl(.5, .5, 22, .18, 3, col, { top: .34 });
    B.cyl(.5, .5, 25, .34, 3, col, { cap: '#8fc9e8', deco: (c, x, y) => { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .8; const r = (R.time * 6) % 8; c.beginPath(); c.ellipse(x, y, r, r / 2, 0, 0, 7); c.stroke(); } });
    if (dayHours()) { const hop = Math.abs(Math.sin(R.time * 3)) * 2; B.ball(.74, .45, 28 + hop, .05, '#8a5a3a', { squash: .8 }); B.ball(.69, .45, 31 + hop, .03, '#8a5a3a'); B.ball(.67, .45, 31 + hop, .015, '#e2553f'); }
  },

  birch(B, o, D, col) {
    const se = muSe(), lf = se === 'host' ? '#e2a43a' : col;
    // vit stam med svarta streck, tunna grenar och en smal krona
    B.rbox(.45, .45, 0, .1, .1, 44, '#f4f1ea', { mat: 'plast', r: .05, bev: .5, deco: [{ f: 'front', fn: (c, P) => { c.strokeStyle = '#2e2e36'; c.lineWidth = 1.4; for (const z of [8, 17, 27, 36]) { c.beginPath(); c.moveTo(...P(.46, .55, z)); c.lineTo(...P(.52, .55, z + 1)); c.stroke(); } } }, { f: 'right', fn: (c, P) => { c.strokeStyle = '#2e2e36'; c.lineWidth = 1.2; for (const z of [12, 22, 31]) { c.beginPath(); c.moveTo(...P(.55, .47, z)); c.lineTo(...P(.55, .53, z + 1)); c.stroke(); } } }] });
    mhSeg(B, .5, .5, 30, .38, .46, 46, .012, '#e8e4dc', { mat: 'plast' });
    if (se === 'vinter') { mhSeg(B, .5, .5, 34, .6, .56, 50, .01, '#e8e4dc', { mat: 'plast' }); return; }
    muCrown(B, [[.5, .5, 34, .24, 0], [.38, .45, 52, .15, .12], [.62, .56, 50, .15, -.08], [.5, .5, 60, .12, .08]], lf);
  },

  oak(B, o, D, col) {
    const se = muSe(), lf = se === 'host' ? '#d9822f' : col, bark = '#7a4f33';
    // tjock stam med rötter, grova grenar och en bred krona i sex kulor
    B.leg(1, 1, 0, 46, .16, bark, { top: .11, mat: 'traMork' });
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4; mhSeg(B, 1 + Math.cos(a) * .3, 1 + Math.sin(a) * .3, 0, 1, 1, 8, .05, bark, { mat: 'traMork' }); }
    for (const [u, v, z] of [[.6, .8, 64], [1.4, 1.2, 58], [1.05, .6, 72]]) mhSeg(B, 1, 1, 40, u, v, z, .045, bark, { mat: 'traMork' });
    if (se === 'vinter') { B.orb(1, 1, 60, .12, '#f4f8fa', { squash: .4 }); return; }
    muCrown(B, [[1, 1, 36, .66, -.04], [.6, .8, 60, .42, .1], [1.35, 1.2, 56, .4, -.08], [1.05, .6, 72, .34, .05], [.8, 1.3, 50, .36, -.02], [1.1, 1.05, 78, .3, .14]], lf);
  },

  stump(B, o, D, col) {
    // stubbe med rötter och årsringar och en röd flugsvamp
    B.leg(.5, .5, 0, 9, .22, '#7a4f33', { top: .2, mat: 'traMork' });
    B.cyl(.5, .5, 9, .2, .3, '#e0b27a', { cap: '#e0b27a', deco: (c, x, y, rx, ry) => { c.strokeStyle = 'rgba(122,79,51,.6)'; c.lineWidth = .7; for (const k of [.3, .55, .8]) { c.beginPath(); c.ellipse(x, y, rx * k, ry * k, 0, 0, 7); c.stroke(); } } });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .8; mhSeg(B, .5 + Math.cos(a) * .32, .5 + Math.sin(a) * .32, 0, .5 + Math.cos(a) * .15, .5 + Math.sin(a) * .15, 4, .05, '#7a4f33', { mat: 'traMork' }); }
    B.leg(.74, .66, 0, 3, .015, '#f4f1ea'); B.orb(.74, .66, 2.4, .05, '#e2553f', { squash: .5 }); B.orb(.73, .65, 4.2, .01, '#ffffff');
  },

  fern(B, o, D, col) {
    // ormbunke: en rosett av långa, böjda blad
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; B.leaf(.5, .5, 1, i % 2 ? .36 : .42, a, shade(col, (i % 3) * .06), { tilt: .9, wid: .32, droop: .7 }); }
    for (let i = 0; i < 3; i++) B.leaf(.5, .5, 2, .22, i * 2.1 + .5, shade(col, .15), { tilt: 1.3, wid: .3, droop: .3 });
  },

  reed(B, o, D, col) {
    // vass: smala strån och några kaveldun
    for (let i = 0; i < 9; i++) {
      const u = .2 + hash(i, 3) * .6, v = .2 + hash(3, i) * .6, h = 24 + hash(i, 9) * 16, lean = (hash(i, 7) - .5) * .12;
      B.leg(u + lean, v, 0, h, .015, col, { du: -lean, top: .008 });
      if (i % 3 === 0) B.leg(u + lean, v, h - 7, 7, .02, '#7a4f33', { top: .018, mat: 'traMork' });
    }
  }
});
