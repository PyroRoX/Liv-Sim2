/* Liv_Sim 2 – hobby och barn omgjort med de mjuka byggklossarna (mobelform.js): datorer, staffli, gitarr, piano,
   flygel, löpband, schack, träningsredskap, trummor, karaoke, drejskiva, arkad, biljard, teleskop, läsfåtölj,
   symaskin, spjälsäng, leksaker, lekslott, ritbord, pysselbord, gunghäst och lektält.
   Pallar och bänkar står där man sätter sig (ibland utanför rutan) och har samma sitthöjd som förut.
   Delar som rör sig har live: 1 (eller är egna små delar), resten cachas. */
'use strict';

// material efter färg: trätoner blir trä, resten lack/plast
const mhM = c => ({ '#c98d5a': 'tra', '#a8703f': 'tra', '#b07a4a': 'tra', '#d9a86c': 'traLjus', '#8a5a3a': 'tra', '#6b3f26': 'traMork', '#4a2a22': 'traMork' })[c] || 'plast';
// en del mellan två punkter (ben, mede, stag): B.leg med toppen i den högre änden
function mhSeg(B, u0, v0, z0, u1, v1, z1, r, col, opt = {}) {
  if (z1 < z0) [u0, v0, z0, u1, v1, z1] = [u1, v1, z1, u0, v0, z0];
  B.leg(u1, v1, z0, Math.max(z1 - z0, .01), r, col, { ...opt, du: u0 - u1, dv: v0 - v1 });
}
// pall med tre ben och rund sits; toppen hamnar på höjden top
function mhStool(B, u, v, top, col, wood, r = .15) {
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5; B.leg(u, v, 0, top - 3, .02, wood, { du: Math.cos(a) * r * .8, dv: Math.sin(a) * r * .8, top: .025, mat: mhM(wood) }); }
  B.cushion(u - r, v - r, top - 3, 2 * r, 2 * r, 3, col, { r: r * .95, mat: 'tyg', seam: false });
}
// hantel längs v: handtag och två vikter
function mhDumb(B, u, v, zc, col, M, len = .2, rr = .045) {
  B.rod(u, v, zc - .012 * 45, len, .012, M, { mat: 'metall', ax: 'v' });
  for (const dv of [0, len - .05]) B.rod(u, v + dv, zc - rr * 45, .05, rr, col, { mat: 'plast', ax: 'v' });
}
// tangenter på en ovansida: vita med svarta emellan
const mhKeys = (u0, u1, v0, v1, z, n) => ({ f: 'top', fn: (c, P) => {
  poly(c, [P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z)], '#fbfaf6', OUT, .8);
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .5; c.beginPath(); for (let i = 1; i < n; i++) { const u = u0 + (u1 - u0) * i / n; c.moveTo(...P(u, v0, z)); c.lineTo(...P(u, v1, z)); } c.stroke();
  for (let i = 0; i < n - 1; i++) if (i % 7 !== 2 && i % 7 !== 6) { const u = u0 + (u1 - u0) * (i + .7) / n, w = (u1 - u0) / n * .6; poly(c, [P(u, v0, z), P(u + w, v0, z), P(u + w, v0 + (v1 - v0) * .6, z), P(u, v0 + (v1 - v0) * .6, z)], '#1e1e24', null); }
} });

Object.assign(DRAW, {
  desk(B, o, D, col) {
    const lv = LX(D).lv, on = o.on && G.power, m = mhM(col), dark = '#2e2e36';
    // ben: sidogavlar (nivå 2) eller en svart metallram (nivå 3)
    if (lv >= 3) for (const u of [.06, .9]) { B.rbox(u, .12, 0, .05, .66, 2, dark, { mat: 'metall', r: .02, bev: .5 }); B.leg(u + .025, .45, 2, 20, .022, dark, { mat: 'metall' }); }
    else for (const u of [.02, .9]) B.rbox(u, .1, 0, .08, .7, 22, shade(col, -.08), { mat: m, r: .02, bev: .8 });
    B.slab(.02, .1, 22, .96, .72, 3, col, { mat: m });
    if (lv >= 3) B.box(.04, .82, 22.6, .92, .004, 1.6, on ? '#c68bff' : '#444', [{ f: 'front', fn: (c, P) => { if (!on) return; const g = c.createLinearGradient(...P(.04, .824, 23), ...P(.96, .824, 23)); g.addColorStop(0, '#ff5fd2'); g.addColorStop(.5, '#5fc8ff'); g.addColorStop(1, '#7eff9a'); poly(c, [P(.04, .824, 22.6), P(.96, .824, 22.6), P(.96, .824, 24.2), P(.04, .824, 24.2)], g, null); } }], { noStroke: 1 });
    // skärmar på fot, tangentbord och mus; skärmens bild är en egen tunn platta (byts när den slås på)
    const scr = lv >= 3 ? [[.08, '#6fc3ff'], [.52, '#c68bff']] : [[.28, '#6fc3ff']], sw = lv >= 3 ? .4 : .44;
    for (const [u, cc] of scr) {
      B.rbox(u + sw / 2 - .07, .2, 25, .14, .1, 1, dark, { mat: 'plast', r: .03, bev: .4 }); B.leg(u + sw / 2, .25, 26, 4, .02, dark, { mat: 'plast' });
      B.rbox(u, .18, 29, sw, .05, 19, dark, { mat: 'plast', r: .01, bev: .6 });
      B.box(u + .025, .23, 30.5, sw - .05, .003, 16, on ? cc : '#22222a', on ? [{ f: 'front', fn: (c, P) => { poly(c, [P(u + .06, .233, 38), P(u + sw * .55, .233, 38), P(u + sw * .55, .233, 44), P(u + .06, .233, 44)], 'rgba(255,255,255,.55)', null); poly(c, [P(u + .025, .233, 30.5), P(u + sw - .025, .233, 30.5), P(u + sw - .025, .233, 32.5), P(u + .025, .233, 32.5)], 'rgba(0,0,0,.35)', null); } }] : [], { noStroke: 1 });
    }
    B.rbox(.3, .5, 25, .4, .14, 1.5, lv >= 3 ? '#2e2e36' : '#e4e1da', { mat: 'plast', r: .02, bev: .5, deco: [{ f: 'top', fn: (c, P) => { c.fillStyle = lv >= 3 ? (on ? '#5fc8ff' : '#555') : '#b9b4aa'; for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const [x, y] = P(.33 + i * .035, .53 + j * .035, 26.5); c.fillRect(x - .8, y - .5, 1.6, 1); } } }] });
    B.ball(.8, .58, 25, .03, lv >= 3 ? dark : '#e4e1da', { squash: .5 });
    if (lv >= 3) B.rbox(.86, .16, 0, .1, .36, 34, dark, { mat: 'plast', r: .02, bev: .8, deco: [B.rect('front', .88, .52, .94, .52, 6, 30, on ? '#ff5fd2' : '#444', { s: 0, a: .8 })] });
    // kontorsstol: fot, pelare, sits och rygg (sitthöjd 14)
    const sc = lv >= 3 ? '#2e2e36' : '#3b3b48';
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; B.leg(1 - .5, 1.19, 0, 1.5, .015, '#555', { du: Math.cos(a) * .13, dv: Math.sin(a) * .13, mat: 'metall' }); }
    B.leg(.5, 1.19, 1.5, 9, .022, '#9aa3b2', { mat: 'metall' });
    B.cushion(.33, 1.03, 10, .34, .32, 4, sc, { r: .08, mat: lv >= 3 ? 'lader' : 'tyg' });
    B.rbox(.35, 1.3, 14, .3, .05, lv >= 3 ? 20 : 14, sc, { mat: lv >= 3 ? 'lader' : 'tyg', r: .02, bev: 2, deco: lv >= 3 ? [B.rect('back', .38, 1.3, .62, 1.3, 18, 30, '#e2553f', { s: 0 })] : [] });
  },

  easel(B, o, D, col) {
    const lv = LX(D).lv, wm = lv >= 3 ? 'traMork' : 'tra', p = clamp((o.prog || 0) / 100, 0, 1);
    // tre ben, hylla och duk på staffliet; målningen växer fram med o.prog
    B.leg(.42, .58, 0, 58, .022, col, { du: -.15, dv: .05, mat: wm }); B.leg(.58, .58, 0, 58, .022, col, { du: .15, dv: .05, mat: wm });
    B.leg(.5, .56, 0, 54, .02, col, { dv: -.34, mat: wm });
    B.slab(.2, .58, 18, .6, .1, 2.5, col, { mat: wm });
    B.rbox(.22, .62, 20.5, .56, .035, 34, '#fffdf7', { mat: 'tyg', r: .005, bev: .3, deco: p > 0 ? [{ f: 'front', fn: (c, P) => {
      const cs = ['#3fa7d6', '#5fbf6f', '#f6d04d', '#e2553f', '#a05bd6'];
      for (let i = 0; i < Math.ceil(p * 6); i++) { const [x, y] = P(.3 + hash(i, 7) * .4, .655, 25 + hash(7, i) * 26); c.fillStyle = cs[i % 5]; c.beginPath(); c.ellipse(x, y, 5, 4, i, 0, 7); c.fill(); }
    } }] : [] });
    B.rbox(.44, .6, 54, .12, .07, 3, col, { mat: wm, r: .02, bev: .6 });
    if (lv >= 3) {   // palett och penslar i en burk
      B.slab(.24, .6, 20.5, .2, .1, .8, '#e8d6b4', { mat: 'traLjus', deco: [{ f: 'top', fn: (c, P) => { for (const [u, v, cc] of [[.28, .63, '#e2553f'], [.33, .66, '#3fa7d6'], [.38, .63, '#f6d04d']]) { const [x, y] = P(u, v, 21.3); c.fillStyle = cc; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } } }] });
      B.cyl(.72, .63, 20.5, .035, 4, '#c9ced6'); for (const du of [-.012, .012]) B.leg(.72 + du, .63, 24.5, 6, .005, '#8a5a3a');
    }
  },

  guitar(B, o, D, col) {
    const dark = '#2e2e36';
    // ställ med fot och vagga; gitarren står i den när ingen spelar
    B.rbox(.34, .38, 0, .32, .24, 1.5, dark, { mat: 'metall', r: .03, bev: .4 });
    B.leg(.5, .5, 1.5, 16, .012, dark, { mat: 'metall', dv: -.1 });
    for (const u of [.4, .6]) B.leg(u, .45, 1.5, 4, .012, dark, { mat: 'metall' });
    if (G.sims.some(s => s.cur && s.cur.obj === o.id && s.anim === 'guitar')) return;
    // kropp i två rundningar, ljudhål, hals och huvud med stämskruvar
    B.rod(.5, .41, 3, .09, .15, col, { mat: 'tra', ax: 'v' });
    B.rod(.5, .415, 15, .08, .12, col, { mat: 'tra', ax: 'v' });
    B.rod(.5, .495, 18.5, .012, .04, '#1e1e24', { mat: 'plast', ax: 'v' });
    B.rod(.5, .495, 6, .012, .022, '#3b2a1a', { mat: 'traMork', ax: 'v' });
    B.leg(.5, .46, 25, 28, .018, '#5a3a20', { mat: 'traMork', top: .016 });
    B.rbox(.465, .445, 53, .07, .035, 8, '#3b2a1a', { mat: 'traMork', r: .01, bev: .5 });
    for (const z of [55, 58]) for (const s of [-1, 1]) B.ball(.5 + s * .045, .46, z, .009, '#c9ced6');
  },

  piano(B, o, D, col) {
    const m = col === '#a8703f' ? 'tra' : 'keramik', tr = '#d4a94a';
    // kropp med fyllningar, lock, klaviatur på konsoler, notställ med noter, pedaler och pianopall (sitthöjd 15)
    B.rbox(.05, .08, 0, 1.9, .5, 44, col, { mat: m, r: .02, bev: 1.2, deco: [B.rect('front', .3, .58, .95, .58, 4, 20, shade(col, .1), { lw: .7 }), B.rect('front', 1.05, .58, 1.7, .58, 4, 20, shade(col, .1), { lw: .7 })] });
    B.slab(.03, .06, 44, 1.94, .54, 2, col, { mat: m });
    B.rbox(.1, .55, 24, 1.8, .2, 4, col, { mat: m, r: .015, bev: .8, deco: [mhKeys(.16, 1.84, .58, .73, 28, 28)] });
    B.rbox(.1, .55, 28, 1.8, .03, 4, col, { mat: m, r: .01, bev: .5 });
    for (const u of [.16, 1.78]) B.leg(u + .03, .7, 0, 24, .035, col, { mat: m, top: .04 });
    B.rbox(.6, .52, 32, .8, .03, 9, col, { mat: m, r: .01, bev: .4, deco: [B.rect('front', .66, .55, .98, .55, 33, 40, '#fbfaf3', { lw: .5 }), B.rect('front', 1.02, .55, 1.34, .55, 33, 40, '#fbfaf3', { lw: .5 })] });
    for (const u of [.92, 1, 1.08]) B.rbox(u - .02, .56, 1, .04, .1, 1, tr, { mat: 'massing', r: .01, bev: .3 });
    for (const [u, v] of [[.54, 1.15], [1.42, 1.15], [.54, 1.39], [1.42, 1.39]]) B.leg(u, v, 0, 11, .025, shade(col, -.1), { mat: m, top: .03 });
    B.cushion(.5, 1.12, 11, 1, .3, 4, '#2e2e36', { r: .05, mat: 'lader' });
  },

  grand(B, o, D, col) {
    const tr = GOLD;
    // tre ben med guldfötter, kropp med rundad svans, lock med guldkant, klaviatur och notställ
    for (const [u, v] of [[.25, 1.5], [1.75, 1.5], [.45, .4]]) B.leg(u, v, 0, 22, .045, col, { mat: 'keramik', top: .06, foot: tr });
    B.rbox(1, 1.5, 3, .04, .04, 19, col, { mat: 'keramik', r: .015, bev: .3 });
    for (const u of [.94, 1, 1.06]) B.rbox(u - .015, 1.46, 2, .03, .1, 1, tr, { mat: 'massing', r: .01, bev: .3 });
    B.rbox(.05, .85, 22, 1.9, .8, 14, col, { mat: 'keramik', r: .06, bev: 2 });
    B.rbox(.05, .12, 22, 1.35, 1.05, 14, col, { mat: 'keramik', r: .45, bev: 2 });
    B.slab(.07, .14, 36, 1.86, 1.48, 1.2, shade(col, .08), { mat: 'keramik', edge: tr, r: .06 });
    B.rbox(.15, 1.6, 22, 1.7, .26, 5, col, { mat: 'keramik', r: .02, bev: .8, deco: [mhKeys(.2, 1.8, 1.62, 1.8, 27, 30), goldLine('front', .15, 1.86, 1.85, 1.86, 24, 25.5, tr)] });
    B.rbox(.6, 1.48, 37.2, .8, .03, 10, col, { mat: 'keramik', r: .01, bev: .4, deco: [B.rect('front', .68, 1.51, 1.32, 1.51, 39, 46, '#fbfaf3', { lw: .5 })] });
    // konsertpall med sammetssits (sitthöjd 14)
    for (const [u, v] of [[.64, 2.13], [1.36, 2.13], [.64, 2.37], [1.36, 2.37]]) B.leg(u, v, 0, 10, .025, col, { mat: 'keramik', top: .03, foot: tr });
    B.cushion(.6, 2.1, 10, .8, .3, 4, '#6b2a1a', { r: .05, mat: 'sammet' });
  },

  treadmill(B, o, D, col) {
    const TM = LX(D).metal, on = o.on && G.power;
    // ram, rullande band (ritas om när det går), stolpar, handtag och panel
    B.rbox(.12, .1, 0, .76, 1.8, 7, '#2e2e36', { mat: 'plast', r: .06, bev: 1.5 });
    B.box(.18, .18, 7, .64, 1.54, .4, '#26262c', [{ f: 'top', fn: (c, P) => { c.strokeStyle = '#4a4a54'; c.lineWidth = 1; const off = (R.time * (on ? 2 : 0)) % .2; for (let v = .2 + off; v < 1.7; v += .2) { c.beginPath(); c.moveTo(...P(.2, v, 7.4)); c.lineTo(...P(.8, v, 7.4)); c.stroke(); } } }], { noStroke: 1 });
    for (const u of [.17, .83]) { B.leg(u, 1.74, 6, 36, .025, TM, { mat: 'metall', dv: .06 }); B.rod(u, 1.2, 34, .54, .014, TM, { mat: 'metall', ax: 'v' }); }
    B.rbox(.12, 1.66, 40, .76, .16, 7, col, { mat: 'plast', r: .04, bev: 1.5 });
    B.box(.32, 1.69, 47, .36, .08, .3, on ? '#7ee09a' : '#333', [], { noStroke: 1 });
  },

  chess(B, o, D, col) {
    const m = mhM(col), dk = shade(col, -.25);
    // pelarbord med schackbräde, några pjäser och en pall på varje sida (sitthöjd 14)
    B.cyl(.5, .5, 0, .18, 2, dk); B.leg(.5, .5, 2, 16, .04, dk, { mat: m, top: .05 });
    B.slab(.12, .12, 18, .76, .76, 4, col, { mat: m, deco: [{ f: 'top', fn: (c, P) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) poly(c, [P(.2 + i * .15, .2 + j * .15, 22), P(.35 + i * .15, .2 + j * .15, 22), P(.35 + i * .15, .35 + j * .15, 22), P(.2 + i * .15, .35 + j * .15, 22)], '#3b2f4a', null); poly(c, [P(.2, .2, 22), P(.8, .2, 22), P(.8, .8, 22), P(.2, .8, 22)], null, OUT, .7); } }] });
    for (const [u, v, pc, h] of [[.28, .3, '#f4f1ea', 4], [.42, .27, '#f4f1ea', 6], [.62, .66, '#2e2e36', 6], [.72, .72, '#2e2e36', 4]]) { B.cyl(u, v, 22, .035, 1.5, pc); B.leg(u, v, 23.5, h, .018, pc, { top: .012 }); B.ball(u, v, 23.5 + h - 1, .025, pc); }
    mhStool(B, .5, 1.27, 14, '#c98d5a', dk, .15); mhStool(B, .5, -.27, 14, '#c98d5a', dk, .15);
  },

  crib(B, o, D, col) {
    const lux = LX(D).lv >= 3, m = 'traLjus', tr = lux ? GOLD : shade(col, -.15);
    // hörnstolpar, botten med madrass, gavlar bakåt och till vänster, spjälor fram och till höger
    for (const [u, v] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { B.leg(u, v, 0, 32, .03, col, { mat: m }); B.ball(u, v, 31, .035, lux ? GOLD : col); }
    B.rbox(.12, .12, 6, .76, .76, 4, col, { mat: m, r: .02, bev: .8 });
    B.cushion(.14, .14, 10, .72, .72, 3, '#ffffff', { r: .05, seam: false });
    B.rbox(.13, .1, 10, .74, .04, lux ? 26 : 20, col, { mat: m, r: .01, bev: lux ? 6 : 1, deco: [{ f: 'front', fn: (c, P) => { const [x, y] = P(.5, .14, 22); c.fillStyle = lux ? '#ffc4d8' : shade(col, -.12); c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('♥', x, y + 3); } }] });
    B.rbox(.1, .13, 10, .04, .74, 20, col, { mat: m, r: .01, bev: 1 });
    for (const [a, b] of [['u', .88], ['v', .88]]) {
      for (let i = 1; i < 6; i++) { const t = .12 + i * .76 / 6; a === 'u' ? B.leg(t, b, 10, 20, .009, col, { mat: m }) : B.leg(b, t, 10, 20, .009, col, { mat: m }); }
      a === 'u' ? B.rod(.12, b - .015, 29, .76, .015, tr, { mat: lux ? 'massing' : m }) : B.rod(b - .015, .12, 29, .76, .015, tr, { mat: lux ? 'massing' : m, ax: 'v' });
    }
    B.cushion(.5, .2, 13, .26, .16, 4, '#ffffff', { r: .06, seam: false });
    B.ball(.3, .55, 13, .05, '#c98d5a'); B.ball(.3, .55, 17, .035, '#c98d5a');
    if (lux) { B.leg(.5, .1, 30, 34, .012, GOLD, { mat: 'massing' }); B.ball(.5, .1, 63, .035, GOLD); B.drape(.16, .12, 26, .68, 0, 37, '#ffc4d8', { folds: 4, amp: .03, mat: 'tyg' }); }
  },

  toybox(B, o, D, col) {
    // leksakslåda med stjärnor och lock på glänt, boll, kloss och nalle
    B.rbox(.15, .22, 0, .7, .56, 16, col, { mat: 'tra', r: .04, bev: 1.5, deco: [{ f: 'front', fn: (c, P) => { for (const [u, z, cc] of [[.3, 9, '#fff'], [.5, 6, '#fff'], [.7, 10, '#fff']]) { const [x, y] = P(u, .78, z); c.fillStyle = cc; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText('★', x, y + 3); } } }] });
    B.rbox(.13, .18, 16, .74, .2, 3, shade(col, .1), { mat: 'tra', r: .04, bev: 1 });
    B.ball(.35, .5, 16, .085, '#e2553f'); B.rbox(.52, .52, 16, .12, .12, 5.5, '#3fa7d6', { mat: 'plast', r: .02, bev: .8 });
    B.ball(.7, .42, 16, .07, '#c98d5a', { squash: .9 }); B.ball(.7, .42, 21.5, .05, '#d9a86c'); for (const s of [-1, 1]) B.ball(.7 + s * .04, .42, 25, .018, '#8a5a3a');
  },

  castle(B, o, D, col) {
    const flag = D.cols[(o.c + 1) % D.cols.length];
    // mur med port, fyra torn med spetsiga tak och flaggor, tinnar framtill
    B.rbox(.18, .22, 0, .64, .56, 22, col, { mat: 'plast', r: .02, bev: .8, deco: [{ f: 'front', fn: (c, P) => { poly(c, [P(.42, .78, 0), P(.58, .78, 0), P(.58, .78, 11), P(.5, .78, 15), P(.42, .78, 11)], '#6b3f26', OUT, .7); } }] });
    for (let i = 0; i < 3; i++) B.rbox(.3 + i * .16, .72, 22, .08, .06, 4, col, { mat: 'plast', r: .01, bev: .4 });
    for (const [u, v] of [[.22, .26], [.78, .26], [.22, .74], [.78, .74]]) {
      B.cyl(u, v, 0, .1, 30, shade(col, .1), { cap: shade(col, .2) });
      B.cyl(u, v, 30, .11, 13, flag, { top: .004 });
      B.leg(u, v, 43, 8, .006, '#3b3b48'); B.rbox(u, v - .005, 47, .08, .01, 4, '#e2553f', { mat: 'tyg', r: 0, bev: 0 });
    }
    B.ball(.4, .45, 22, .06, '#e2553f'); B.rbox(.52, .4, 22, .12, .12, 6, '#3fa7d6', { mat: 'plast', r: .02, bev: .8 });
  },

  yogamat(B, o, D, col) {
    const lux = (D.lv || 1) >= 3;
    // matta med upprullad ände, och en vattenflaska eller (Lotus) meditationskudde och doftljus
    B.rbox(.12, .22, 0, .76, 1.68, 1, col, { mat: 'plast', r: .04, bev: .3, deco: [B.rect('top', .2, .3, .8, .36, 1, 1, shade(col, .25), { s: 0 }), B.rect('top', .2, 1.62, .8, 1.66, 1, 1, shade(col, .25), { s: 0 })] });
    B.rod(.12, .16, 0, .76, .06, shade(col, -.08), { mat: 'plast' });
    if (lux) {
      B.cushion(.32, 1.58, 1, .36, .36, 6, '#e8b931', { r: .17, mat: 'sammet' });
      B.cyl(.14, .14, 0, .05, 7, '#f4f1ea', { cap: '#e8dcc0' }); B.ball(.14, .14, 7, .015, '#ffcf6a', { squash: 1.6 });
    } else { B.cyl(.78, .15, 0, .045, 9, shade(col, -.2), { top: .035, cap: '#f4f1ea' }); B.cyl(.78, .15, 9, .025, 2, '#f4f1ea'); }
  },

  weights(B, o, D, col) {
    const M = LX(D).metal, busy = using(o);
    // ställ med två hyllor: tunga hantlar nertill, lätta upptill (den mellersta saknas när någon lyfter)
    B.rbox(.1, .3, 0, .8, .45, 2.5, '#2e2e36', { mat: 'metall', r: .03, bev: .5 });
    for (const u of [.15, .85]) B.leg(u, .52, 2.5, 30, .02, M, { mat: 'metall' });
    for (const z of [12, 25]) B.slab(.12, .32, z, .76, .38, 1.5, shade(col, .1), { mat: 'metall' });
    for (let i = 0; i < 3; i++) {
      if (!(busy && i === 1)) mhDumb(B, .28 + i * .22, .38, 13.5 + .045 * 45, ['#e2553f', '#3fa7d6', '#f6d04d'][i], M, .22, .045);
      mhDumb(B, .28 + i * .22, .41, 26.5 + .035 * 45, '#2e2e36', M, .16, .035);
    }
  },

  benchpress(B, o, D, col) {
    const M = LX(D).metal, lifting = using(o, 'lift'), bz = lifting ? 44 + Math.sin(R.time * 3) * 7 : 38;
    // bänk med dyna (sitthöjd 17), stolpar med krokar och en skivstång med vikter (rör sig när man lyfter)
    for (const [u, v] of [[.38, .35], [.62, .35], [.38, 1.6], [.62, 1.6]]) B.leg(u, v, 0, 12, .025, '#2e2e36', { mat: 'metall', du: (u - .5) * .3 });
    B.rbox(.36, .28, 9, .28, 1.44, 3, '#2e2e36', { mat: 'metall', r: .02, bev: .5 });
    B.cushion(.32, .25, 12, .36, 1.5, 5, col, { r: .06, mat: 'lader' });
    for (const u of [.12, .88]) { B.rbox(u - .04, .1, 0, .08, .12, 2, '#2e2e36', { mat: 'metall', r: .02, bev: .4 }); B.leg(u, .16, 2, 40, .025, M, { mat: 'metall' }); B.rod(u - .01, .16, 36, .06, .012, M, { mat: 'metall', ax: 'v' }); }
    B.rod(0, .17, bz, 1, .014, M, { mat: 'metall', live: lifting });
    for (const u of [.02, .9]) B.rod(u, .17, bz + .63 - .13 * 45, .08, .13, '#2e2e36', { mat: 'plast', live: lifting });
  },

  exbike(B, o, D, col) {
    const M = LX(D).metal, on = using(o, 'bike') && G.power;
    // fot, ram, svänghjul framtill, sadel (sitthöjd 20), styre och display
    B.rbox(.25, .1, 0, .5, .12, 3, '#2e2e36', { mat: 'plast', r: .05, bev: 1 }); B.rbox(.25, .78, 0, .5, .12, 3, '#2e2e36', { mat: 'plast', r: .05, bev: 1 });
    B.rbox(.44, .1, 3, .12, .8, 3, col, { mat: 'plast', r: .04, bev: 1 });
    B.rod(.43, .62, 4, .14, .1, shade(col, -.2), { mat: 'plast' });
    B.rod(.42, .62, 11.5, .16, .02, '#c9ced6', { mat: 'metall' });
    B.leg(.5, .4, 6, 10, .03, col, { mat: 'plast' });
    B.cushion(.38, .3, 16, .24, .24, 4, '#2e2e36', { r: .1, mat: 'lader', seam: false });
    B.leg(.5, .78, 6, 28, .03, col, { mat: 'plast', dv: .06 });
    B.rod(.25, .76, 33, .5, .015, M, { mat: 'metall' });
    B.rbox(.4, .72, 30, .2, .05, 6, '#2e2e36', { mat: 'plast', r: .02, bev: .6 });
    B.box(.43, .77, 31, .14, .003, 4, on ? '#7ee09a' : '#333', [], { noStroke: 1 });
  },

  punchbag(B, o, D, col) {
    const M = LX(D).metal, hit = using(o, 'box'), sw = hit ? Math.sin(R.time * 9) * .05 : 0;
    // fotplatta, stolpe och arm, kedja och en säck i läder som gungar när man slår
    B.rbox(.05, .05, 0, .5, .5, 3, '#2e2e36', { mat: 'metall', r: .04, bev: .8 });
    B.leg(.16, .16, 3, 75, .03, M, { mat: 'metall' });
    B.rod(.13, .14, 74, .52, .02, M, { mat: 'metall' });
    B.leg(.6 + sw * .5, .16, 52, 22, .005, '#555', { du: sw * .5, dv: .36, live: hit });
    B.rbox(.4 + sw, .35 + sw, 18, .4, .4, 34, col, { mat: 'lader', r: .2, bev: 6, live: hit, deco: [B.rect('front', .4 + sw, .75 + sw, .8 + sw, .75 + sw, 40, 43, shade(col, -.25), { s: 0 })] });
  },

  drums(B, o, D, col) {
    const M = LX(D).metal;
    // bastrumma på sidan, virvel, två pukor, golvpuka, två cymbaler och en pall (sitthöjd 17)
    B.rod(.5, .1, 0, .24, .2, col, { mat: 'keramik', ax: 'v' });
    for (const v of [.08, .32]) B.rod(.5, v, -.01, .025, .205, '#f4f1ea', { mat: 'metall', ax: 'v' });
    for (const [u, v, r, z, h] of [[.3, .45, .1, 20, 7], [.68, .42, .1, 20, 7], [.36, .66, .11, 15, 5]]) { B.leg(u, v, 0, z, .012, M, { mat: 'metall', du: (u - .5) * .2 }); B.cyl(u, v, z, r, h, col, { cap: '#f4f1ea' }); }
    B.cyl(.84, .57, 0, .12, 18, col, { cap: '#f4f1ea' });
    for (const [u, v, z, r] of [[.13, .2, 36, .17], [.87, .2, 30, .13]]) { B.leg(u, v, 0, z, .012, M, { mat: 'metall' }); B.slab(u - r, v - r, z, 2 * r, 2 * r, 1.2, '#e8c25a', { mat: 'massing', r: r * .95 }); }
    mhStool(B, .5, .85, 17, '#2e2e36', M, .12);
  },

  karaoke(B, o, D, col) {
    const on = using(o, 'sing');
    // skåp med högtalare, skärm (egen platta), lampor som blinkar och mikrofon på stativ
    B.rbox(.15, .15, 0, .7, .4, 34, '#2e2e36', { mat: 'plast', r: .03, bev: 1, deco: [{ f: 'front', fn: (c, P) => { for (const u of [.35, .65]) { const [x, y] = P(u, .55, 8.5); c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = '#1e1e24'; c.fill(); c.strokeStyle = '#555'; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fillStyle = '#555'; c.fill(); } } }] });
    B.box(.22, .55, 18, .56, .003, 13, on ? '#5b6cff' : '#22222a', on ? [{ f: 'front', fn: (c, P) => { const [x, y] = P(.5, .553, 24); c.fillStyle = '#fff'; c.font = '6px sans-serif'; c.textAlign = 'center'; c.fillText('♪ la la ♪', x, y + 2); } }] : [], { noStroke: 1 });
    B.slab(.13, .13, 34, .74, .44, 3, col, { mat: 'plast' });
    for (let i = 0; i < 4; i++) B.ball(.22 + i * .19, .22, 37, .035, ['#ff7eb6', '#f6d04d', '#5fbf6f', '#3fa7d6'][(i + (on ? Math.floor(R.time * 4) : 0)) % 4]);
    if (!on) { B.cyl(.5, .82, 0, .1, 1.5, '#2e2e36'); B.leg(.5, .82, 1.5, 40, .01, '#c9ced6', { mat: 'metall' }); B.leg(.5, .82, 41, 5, .018, '#2e2e36', { top: .025 }); B.ball(.5, .82, 45, .035, '#555'); }
  },

  pottery(B, o, D, col) {
    const on = using(o, 'clay'), W = LX(D).wood;
    // arbetsbord med drejskiva, lera som växer, en färdig vas och en pall (sitthöjd 17)
    for (const [u, v] of [[.16, .1], [.84, .1], [.16, .62], [.84, .62]]) B.leg(u, v, 0, 14, .03, W, { mat: 'tra' });
    B.slab(.1, .05, 14, .8, .62, 4, col, { mat: mhM(col) });
    B.cyl(.5, .36, 18, .2, 2.5, '#9aa3b2', { cap: '#c0c6d0', deco: (c, x, y, rx, ry) => { if (!on) return; const a = R.time * 10; c.strokeStyle = '#7a8290'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - Math.cos(a) * rx * .8, y - Math.sin(a) * ry * .8); c.lineTo(x + Math.cos(a) * rx * .8, y + Math.sin(a) * ry * .8); c.stroke(); } });
    B.cyl(.5, .36, 20.5, .09, on ? 8 + Math.sin(R.time * 2) * 1.5 : 9, '#c97a50', { top: .07, cap: '#a85f3a' });
    B.cyl(.82, .15, 18, .05, 4, '#c97a50', { top: .065, cap: '#a85f3a' }); B.cyl(.82, .15, 22, .065, 2, '#c97a50', { top: .04, cap: '#a85f3a' });
    mhStool(B, .5, .85, 17, '#3b3b48', W, .12);
  },

  crafttable(B, o, D, col) {
    // lågt bord med papper och glitter, limflaska och pennskrin
    for (const [u, v] of [[.15, .15], [.85, .15], [.15, .85], [.85, .85]]) B.leg(u, v, 0, 13, .035, '#f4f1ea', { mat: 'plast', top: .03 });
    B.slab(.08, .08, 13, .84, .84, 3, col, { mat: 'plast', deco: [{ f: 'top', fn: (c, P) => {
      const sheet = (u, v, cl) => poly(c, [P(u, v, 16), P(u + .25, v, 16), P(u + .25, v + .2, 16), P(u, v + .2, 16)], cl, OUT, .7);
      sheet(.2, .2, '#fff'); sheet(.5, .35, '#ffc4d8'); sheet(.25, .55, '#bfe8f7');
      for (let i = 0; i < 6; i++) { const [x, y] = P(.2 + hash(3, i) * .6, .2 + hash(i, 3) * .6, 16); c.fillStyle = ['#f6d04d', '#ff7eb6', '#5fbf6f', '#3fa7d6'][i % 4]; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
    } }] });
    B.cyl(.75, .25, 16, .045, 7, '#f4f1ea', { cap: '#e2553f' }); B.cyl(.75, .25, 23, .02, 2, '#e2553f');
    B.rbox(.6, .62, 16, .24, .1, 3, '#a05bd6', { mat: 'plast', r: .03, bev: .8 });
    for (let i = 0; i < 3; i++) B.rod(.62, .65 + i * .025, 19, .16, .008, ['#e2553f', '#3fa7d6', '#f6d04d'][i], { mat: 'plast' });
  },

  arcade(B, o, D, col) {
    const on = !!G.power, play = using(o, 'arcade');
    // skåp med sidodekor, skärm (egen platta med spelet), kontrollpanel med spak och knappar, lysande skylt
    B.rbox(.15, .2, 0, .7, .6, 58, col, { mat: 'plast', r: .02, bev: 1.2, deco: [B.rect('front', .3, .8, .7, .8, 8, 22, shade(col, -.2), { lw: .7 }), { f: 'right', fn: (c, P) => { for (const [v, z, cc] of [[.35, 40, '#f6d04d'], [.55, 30, '#ff7eb6'], [.4, 18, '#7fd3c9']]) { const [x, y] = P(.85, v, z); c.fillStyle = cc; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.fillText('★', x, y + 3); } } }] });
    B.rbox(.15, .2, 54, .7, .62, 4, '#f6d04d', { mat: 'plast', r: .02, bev: .8, deco: [{ f: 'front', fn: (c, P) => { const [x, y] = P(.5, .82, 56); c.fillStyle = '#e2553f'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText('PIXEL', x, y + 2); } }] });
    B.box(.22, .8, 34, .56, .003, 18, on ? '#111827' : '#22222a', on ? [{ f: 'front', fn: (c, P) => { const t = R.time * (play ? 3 : 1); for (let i = 0; i < 5; i++) { const [x, y] = P(.28 + ((i * .13 + t * .1) % .45), .803, 37 + (i * 7 % 13)); c.fillStyle = ['#f6d04d', '#ff7eb6', '#5fbf6f', '#3fa7d6', '#e2553f'][i]; c.fillRect(x - 1.5, y - 1.5, 3, 3); } } }] : [], { noStroke: 1 });
    B.rbox(.15, .75, 28, .7, .22, 4, shade(col, .15), { mat: 'plast', r: .02, bev: .8 });
    B.leg(.35, .86, 32, 4, .012, '#2e2e36'); B.ball(.35, .86, 35, .03, '#e2553f');
    B.ball(.55, .86, 31.5, .025, '#3fa7d6', { squash: .6 }); B.ball(.66, .84, 31.5, .025, '#f6d04d', { squash: .6 });
  },

  pool(B, o, D, col) {
    const W2 = LX(D).wood;
    // svarvade ben, ram i mörkt trä, klädd duk med fickor och bollar, och kön på kanten
    for (const u of [.2, 1, 1.8]) for (const v of [.2, .8]) B.leg(u, v, 0, 16, .05, W2, { mat: 'traMork', top: .07, foot: '#d4a94a' });
    B.rbox(.05, .05, 13, 1.9, .9, 6, W2, { mat: 'traMork', r: .04, bev: 1.5 });
    B.rbox(.05, .05, 19, 1.9, .9, 3, W2, { mat: 'traMork', r: .04, bev: 1, deco: [{ f: 'top', fn: (c, P) => {
      poly(c, [P(.14, .14, 22), P(1.86, .14, 22), P(1.86, .86, 22), P(.14, .86, 22)], col, OUT, .8);
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .6; c.beginPath(); c.moveTo(...P(.55, .14, 22)); c.lineTo(...P(.55, .86, 22)); c.stroke();
      for (const [u, v] of [[.15, .15], [1, .13], [1.85, .15], [.15, .85], [1, .87], [1.85, .85]]) { const [x, y] = P(u, v, 22); c.fillStyle = '#111'; c.beginPath(); c.ellipse(x, y, 2.6, 1.4, 0, 0, 7); c.fill(); }
      const balls = ['#f6d04d', '#e2553f', '#3fa7d6', '#a05bd6', '#f2a541', '#2f8f63', '#111', '#fff'];
      balls.forEach((b, i) => { const [x, y] = i === 7 ? P(.55, .5, 22) : P(1.3 + (i % 3) * .1 + (i > 2 ? .05 : 0), .4 + Math.floor(i / 3) * .1, 22); c.fillStyle = b; c.strokeStyle = OUT; c.lineWidth = .6; c.beginPath(); c.arc(x, y - 1.5, 2, 0, 7); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - .6, y - 2.2, .6, 0, 7); c.fill(); });
    } }] });
    if (!using(o, 'cue')) { B.rod(.3, .9, 22, 1.3, .012, '#e8c48a', { mat: 'traLjus' }); B.rod(.3, .9, 21.8, .35, .014, '#3b2a1a', { mat: 'traMork' }); }
  },

  telescope(B, o, D, col) {
    const W = LX(D).wood;
    // stativ med tre ben, fäste i mässing, tub som pekar snett uppåt med okular och skydd för linsen
    for (const [u, v] of [[.2, .78], [.8, .78], [.5, .18]]) B.leg(.5, .5, 0, 34, .018, W, { du: u - .5, dv: v - .5, mat: 'tra', top: .02 });
    B.rbox(.45, .45, 32, .1, .1, 4, '#d4a94a', { mat: 'massing', r: .04, bev: 1 });
    B.leg(.5, .15, 32, 24, .045, col, { dv: .6, top: .06, mat: col === '#c98d5a' ? 'massing' : 'plast' });
    B.leg(.5, .74, 30, 3, .016, '#2e2e36', { dv: .05 });
    B.ball(.5, .15, 54, .055, '#f4f1ea', { squash: .5 });
    B.leg(.42, .52, 38, 7, .015, '#2e2e36', { du: .06 });
  },

  readchair(B, o, D, col) {
    DRAW.armchair(B, o, D, col);
    // läslampa i hörnet (lyser på kvällen) och en trave böcker
    B.cyl(.89, .12, 0, .07, 1.5, '#2e2e36');
    B.leg(.89, .12, 1.5, 47, .012, '#c9ced6', { mat: 'metall' });
    B.cyl(.89, .12, 48, .12, 9, '#fff2c4', { top: .07, deco: (c, x, y) => { if (!isNight() && hourOf() > 7) return; c.fillStyle = 'rgba(255,230,150,.25)'; c.beginPath(); c.arc(x, y + 14, 18, 0, 7); c.fill(); } });
    for (const [z, h, cc, du] of [[0, 4, '#e2553f', 0], [4, 3.5, '#3fa7d6', .01], [7.5, 3, '#f6d04d', -.01]]) B.rbox(.05 + du, .78, z, .2, .17, h, cc, { mat: 'plast', r: .01, bev: .4, deco: [B.rect('front', .06 + du, .95, .24 + du, .95, z + .8, z + h - .8, '#fbfaf3', { s: 0 })] });
  },

  sewing(B, o, D, col) {
    const L = LX(D), busy = using(o);
    // bord med lådor, symaskin med arm, nål som går när man syr, trådrulle och tyg; pall framför (sitthöjd 14)
    for (const [u, v] of [[.14, .24], [.86, .24], [.14, .76], [.86, .76]]) B.leg(u, v, 0, 24, .025, '#3b3b48', { mat: 'metall' });
    B.slab(.08, .2, 24, .84, .6, 3, L.wood, { mat: 'tra' });
    B.rbox(.66, .22, 18, .24, .56, 6, L.wood, { mat: 'tra', r: .01, bev: .6, deco: [mnKnob(.78, .78, 21, '#c9ced6', 1)] });
    B.cushion(.16, .32, 27, .42, .44, .8, busy ? '#7fd3c9' : '#f6d04d', { r: .03, seam: false });
    B.rbox(.2, .35, 27, .6, .3, 4, col, { mat: 'plast', r: .04, bev: 1.2 });
    B.rbox(.62, .37, 31, .18, .26, 11, col, { mat: 'plast', r: .05, bev: 1.5, deco: [B.rect('front', .64, .63, .78, .63, 34, 38, '#e2553f', { s: 0 })] });
    B.rbox(.2, .38, 41, .62, .22, 5, col, { mat: 'plast', r: .05, bev: 1.5, deco: [B.rect('front', .26, .6, .54, .6, 42, 45, '#5b6cff', { s: 0 })] });
    B.leg(.28, .48, 33 + (busy ? Math.sin(R.time * 30) * 1.5 : 0), 8, .008, '#9aa0aa', { mat: 'metall', live: busy });
    B.cyl(.7, .5, 46, .045, 4, '#ff7eb6', { cap: '#f4f1ea' });
    mhStool(B, .5, 1.05, 14, '#3b3b48', '#3b3b48', .14);
  },

  drawtable(B, o, D, col) {
    // lågt bord med papper, teckningar och kritor, och en liten pall (sitthöjd 8)
    for (const [u, v] of [[.2, .2], [.8, .2], [.2, .7], [.8, .7]]) B.leg(u, v, 0, 14, .035, shade(col, -.2), { mat: 'plast', top: .03 });
    B.slab(.12, .15, 14, .76, .6, 3, col, { mat: 'plast', deco: [B.rect('top', .18, .22, .64, .64, 17, 17, '#fffaf0', { s: 1, lw: .6 }), { f: 'top', fn: (c, P) => {
      c.lineWidth = 1.4; const cs = ['#e2553f', '#3fa7d6', '#5fbf6f'];
      for (let i = 0; i < 3; i++) { c.strokeStyle = cs[i]; c.beginPath(); for (let k = 0; k <= 6; k++) { const [x, y] = P(.23 + k * .06, .32 + i * .1 + Math.sin(k + i) * .03, 17); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      const [sx, sy] = P(.56, .3, 17); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(sx, sy, 3, 0, 7); c.fill();
    } }] });
    for (let i = 0; i < 4; i++) B.rod(.68 + (i % 2) * .04, .3 + i * .09, 17, .12, .01, ['#e2553f', '#3fa7d6', '#f6d04d', '#a05bd6'][i], { mat: 'plast' });
    for (const [u, v] of [[.38, .98], [.62, .98], [.38, 1.22], [.62, 1.22]]) B.leg(u, v, 0, 6, .025, shade(col, -.1), { mat: 'plast' });
    B.rbox(.33, .95, 6, .34, .3, 2, shade(col, .1), { mat: 'plast', r: .05, bev: .8 });
  },

  rockhorse(B, o, D, col) {
    const busy = using(o), r = busy ? Math.sin(R.time * 4) * 3 : 0, wood = '#c98d5a', L = { live: busy };
    // medar (två delar per sida), ben, kropp, sadel (sitthöjd 21), hals och huvud med öga och man, svans och handtag
    for (const v of [.32, .68]) { mhSeg(B, .05, v, 5 + r, .5, v, 0, .02, shade(wood, -.15), { mat: 'tra', ...L }); mhSeg(B, .5, v, 0, .95, v, 5 - r, .02, shade(wood, -.15), { mat: 'tra', ...L }); }
    for (const u of [.27, .72]) for (const v of [.34, .64]) B.leg(u, v, 2 + (u < .5 ? r * .6 : -r * .6) * .5, 11 - (u < .5 ? r * .3 : -r * .3), .025, wood, { mat: 'tra', ...L });
    B.rbox(.2, .35, 12, .6, .3, 8, col, { mat: mhM(col), r: .1, bev: 3, ...L });
    B.cushion(.34, .36, 19, .3, .28, 2, '#e2553f', { r: .06, seam: false, ...L });
    B.rbox(.72, .39, 16 - r * .4, .14, .22, 12, col, { mat: mhM(col), r: .06, bev: 2, ...L });
    B.rbox(.78, .38, 26 - r * .4, .2, .24, 7, col, { mat: mhM(col), r: .07, bev: 2.5, ...L, deco: [{ f: 'right', fn: (c, P) => { const [x, y] = P(.98, .5, 30 - r * .4); c.fillStyle = '#222'; c.beginPath(); c.arc(x, y, 1.2, 0, 7); c.fill(); } }] });
    for (let i = 0; i < 4; i++) B.ball(.74 - i * .03, .5, 31 - i * 3.5 - r * .4, .03, '#6b3f26');
    mhSeg(B, .2, .5, 18, .12, .5, 10, .02, '#6b3f26', L);
    B.rod(.86, .38, 29 - r * .4, .02, .01, '#3b3b48', { mat: 'metall', ax: 'v', ...L }); B.rod(.86, .6, 29 - r * .4, .02, .01, '#3b3b48', { mat: 'metall', ax: 'v', ...L });
  },

  playtent(B, o, D, col) {
    // tält som en kon, stänger som sticker upp, öppning med uppvikt flik och vimplar
    B.cyl(.5, .5, 0, .42, 52, col, { top: .02, cap: shade(col, .1) });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .3; B.leg(.5 + Math.cos(a) * .05, .5 + Math.sin(a) * .05, 50, 12, .01, '#c98d5a', { du: -Math.cos(a) * .05, dv: -Math.sin(a) * .05 }); }
    B.leaf(.5, .9, 0, .5, Math.PI / 2, '#3b2a2a', { tilt: 1.35, wid: .5, droop: 0 });
    B.leaf(.4, .88, 1, .42, Math.PI / 2 + .5, shade(col, -.2), { tilt: 1.2, wid: .35, droop: 0 });
    for (let i = 0; i < 5; i++) { const a = Math.PI * (.15 + i * .17), rr = .42 * (1 - 18 / 52); B.leaf(.5 + Math.cos(a) * rr, .5 + Math.sin(a) * rr, 18, .06, a, ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d04d', '#ff7eb6'][i], { tilt: -1.2, wid: .8, droop: 0 }); }
  }
});
