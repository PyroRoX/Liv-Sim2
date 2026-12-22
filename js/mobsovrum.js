/* Liv_Sim 2 – sovrummets möbler omgjorda med de mjuka byggklossarna (mobelform.js).
   Sängarna och byrån ligger i mobelny.js. Samma regler: en ritfunktion för 2D, 3D och katalogen,
   samma höjder som förut, och detaljer på en sida börjar precis vid sidan. */
'use strict';

// lampa med fot, stam och skärm i tyg (på nattduksbord och sminkbord)
function msLamp(B, u, v, z, foot, on) {
  B.cyl(u, v, z, .07, 2, foot, { top: .055, cap: shade(foot, .1) });
  B.cyl(u, v, z + 2, .035, 8, foot, { top: .02, cap: shade(foot, .1) });
  B.cyl(u, v, z + 10, .12, 8, on ? '#fff6d0' : '#f4ecd8', { top: .08, cap: on ? '#fffbe8' : '#ece3cc' });
}

Object.assign(DRAW, {
  nightstand(B, o, D, col) {
    const lv = LX(D).lv, fine = lv >= 3, tr = mnTrim(lv), mat = col === '#f4f1ea' || col === '#ffffff' ? 'plast' : fine ? 'traMork' : 'tra';
    // ben: raka korta (1), smala avsmalnande (3)
    for (const [u, v] of [[.2, .2], [.8, .2], [.2, .8], [.8, .8]]) B.leg(u, v, 0, fine ? 6 : 4, fine ? .022 : .03, shade(col, -.2), { mat, top: fine ? .035 : .03, du: fine ? (u - .5) * .06 : 0, dv: fine ? (v - .5) * .06 : 0 });
    const z0 = fine ? 6 : 4;
    if (fine) {
      // två lådor med knoppar
      B.rbox(.15, .15, z0, .7, .7, 20.5 - z0, col, { mat, r: .03, bev: .8, deco: [
        B.rect('front', .2, .85, .8, .85, z0 + 1.5, z0 + 7, shade(col, .06), { lw: .8 }), B.rect('front', .2, .85, .8, .85, z0 + 8.5, 19.5, shade(col, .06), { lw: .8 }),
        mnKnob(.5, .85, z0 + 4.2, tr, 1.4), mnKnob(.5, .85, (z0 + 8.5 + 19.5) / 2, tr, 1.4)] });
    } else {
      // en låda upptill och ett öppet fack med en bok
      B.rbox(.15, .15, z0, .7, .7, 20.5 - z0, col, { mat, r: .03, bev: .8, deco: [
        B.rect('front', .2, .85, .8, .85, z0 + 1.5, z0 + 10, shade(col, -.45), { lw: .8 }),
        { f: 'front', fn: (c, P) => { for (const [u0, u1, h, cc] of [[.26, .31, 6.5, '#3fa7d6'], [.31, .35, 7.5, '#e2553f'], [.35, .4, 6, '#f6d04d']]) poly(c, [P(u0, .85, z0 + 1.5), P(u1, .85, z0 + 1.5), P(u1, .85, z0 + 1.5 + h), P(u0, .85, z0 + 1.5 + h)], cc, 'rgba(0,0,0,.35)', .6); } },
        B.rect('front', .2, .85, .8, .85, z0 + 11.5, 19.5, shade(col, .06), { lw: .8 }), mnKnob(.5, .85, (z0 + 11.5 + 19.5) / 2, '#f6d04d', 1.4)] });
    }
    B.slab(.13, .13, 20.5, .74, .74, 1.5, shade(col, -.04), { mat, edge: shade(col, -.2) });
    // lampa och en liten sak
    msLamp(B, .42, .42, 22, fine ? '#e8e2d6' : '#f6d04d', mbEvening());
    if (fine) B.rbox(.66, .62, 22, .14, .1, 4, '#2e2e36', { mat: 'plast', r: .02, bev: .4, deco: [B.rect('front', .68, .72, .78, .72, 23, 25, '#e2553f', { s: 0 })] });
    else B.cyl(.7, .66, 22, .05, 4, '#ffffff', { cap: '#c9e6f3' });
  },

  wardrobe(B, o, D, col) {
    const lv = LX(D).lv, fine = lv >= 3, h = fine ? 68 : 72, tr = mnTrim(lv), mat = col === '#f4f1ea' || col === '#ffffff' ? 'plast' : fine ? 'traMork' : 'tra';
    // sockel, stomme och två dörrar; Grevinnan har speglade fyllningar, svarvade fötter och krönlist
    if (fine) for (const [u, v] of [[.1, .27], [.9, .27], [.1, .87], [.9, .87]]) B.ball(u, v, 0, .045, shade(col, -.2), { squash: .8 });
    B.rbox(.06, .23, fine ? 4 : 0, .88, .7, 4, shade(col, -.12), { mat, r: .02, bev: .6 });
    const z0 = fine ? 8 : 4;
    B.rbox(.05, .22, z0, .9, .72, h - z0, col, { mat, r: .02, bev: 1, deco: [
      B.rect('front', .5, .94, .5, .94, z0 + 2, h - 2, OUT, { lw: 1 }),
      ...(fine ? [B.rect('front', .1, .94, .45, .94, z0 + 5, h - 5, shade(col, .1), { lw: .8 }), B.rect('front', .55, .94, .9, .94, z0 + 5, h - 5, shade(col, .1), { lw: .8 }),
        B.rect('front', .14, .94, .41, .94, z0 + 22, h - 9, '#cfe6f3', { lw: .7 }), B.rect('front', .59, .94, .86, .94, z0 + 22, h - 9, '#cfe6f3', { lw: .7 }),
        { f: 'front', pts: [[.17, .94, h - 14], [.24, .94, h - 10], [.27, .94, h - 12], [.2, .94, h - 16]], c: '#fff', s: 0, a: .7 },
        { f: 'front', pts: [[.62, .94, h - 14], [.69, .94, h - 10], [.72, .94, h - 12], [.65, .94, h - 16]], c: '#fff', s: 0, a: .7 }]
        : [B.rect('front', .1, .94, .46, .94, z0 + 3, h - 3, shade(col, .05), { lw: .7 }), B.rect('front', .54, .94, .9, .94, z0 + 3, h - 3, shade(col, .05), { lw: .7 })])] });
    // handtag: stänger i metall
    for (const u of [.44, .56]) B.leg(u, .945, 28, 10, .012, fine ? tr : '#3b3b48', { mat: 'metall', top: .012 });
    if (!fine) {
      // Klädkaos: en ärm som sticker ut mellan dörrarna och en topp i lådan ovanpå
      B.rbox(.48, .94, 20, .04, .05, 12, '#e2553f', { mat: 'tyg', r: .015, bev: .5, pat: false });
      B.rbox(.2, .3, h, .6, .55, 2, shade(col, -.05), { mat, r: .02, bev: .5 });
      B.cushion(.26, .36, h + 2, .32, .4, 6, '#5b6cff', { mat: 'tyg', r: .08 }); B.cushion(.56, .4, h + 2, .2, .3, 4, '#f6d04d', { mat: 'tyg', r: .06 });
    } else {
      B.rbox(0, .18, h, 1, .8, 4, shade(col, -.1), { mat, r: .02, bev: 1 });
      B.slab(-.0, .16, h + 4, 1, .84, 2, shade(col, .04), { mat, edge: tr });
    }
  },

  vanity(B, o, D, col) {
    const lv = LX(D).lv, mat = col === '#c98d5a' ? 'tra' : 'plast', on = mbEvening() || using(o);
    // bord på svängda ben med en låda
    for (const [u, v] of [[.14, .14], [.86, .14], [.14, .6], [.86, .6]]) B.leg(u, v, 0, 22, .024, shade(col, -.12), { mat, top: .034, du: (u - .5) * .05, dv: v > .5 ? .03 : 0 });
    B.rbox(.1, .1, 20, .8, .55, 4, col, { mat, r: .03, bev: .8, deco: [B.rect('front', .3, .65, .7, .65, 20.6, 23.4, shade(col, .06), { lw: .7 }), mnKnob(.5, .65, 22, '#d4d9e2', 1.1)] });
    B.slab(.08, .1, 24, .84, .57, 1.5, shade(col, .05), { mat: 'marmor', edge: shade(col, -.15) });
    // spegeln: rund ram på en fot, glas och lampor runt om
    B.rbox(.44, .12, 25.5, .12, .06, 5, shade(col, -.1), { mat, r: .02, bev: .5 });
    B.rbox(.2, .12, 30, .6, .05, 32, shade(col, -.1), { mat, r: .28, bev: 1, deco: [{ f: 'front', fn: (c, P) => {
      const [x, y] = P(.5, .17, 46); c.fillStyle = '#d4eaf6'; c.beginPath(); c.ellipse(x, y, 11.5, 13, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .8; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x - 4, y - 4, 2.6, 5.5, .4, 0, 7); c.fill();
      for (let i = 0; i < 9; i++) { const a = Math.PI * (-.15 + i * .1625), [bx, by] = P(.5 + Math.cos(a) * .26, .17, 46 + Math.sin(a) * 14.5);
        if (on) { c.fillStyle = 'rgba(255,240,170,.45)'; c.beginPath(); c.arc(bx, by, 3.4, 0, 7); c.fill(); }
        c.fillStyle = on ? '#fff6c8' : '#e8e2d6'; c.beginPath(); c.arc(bx, by, 1.7, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .5; c.stroke(); }
    } }] });
    // smink: flaskor, en burk och en borste
    B.cyl(.18, .38, 25.5, .035, 6, '#e2553f', { top: .025, cap: '#2e2e36' });
    B.cyl(.74, .36, 25.5, .055, 3, '#a05bd6', { cap: '#f4f1ea' });
    // pallen framför bordet (sitter där spelaren sätter sig)
    for (const [du, dv] of [[-.09, -.07], [.09, -.07], [-.09, .07], [.09, .07]]) B.leg(.5 + du, 1.05 + dv, 0, 10, .015, shade(col, -.15), { mat, top: .02, du: du * .3, dv: dv * .3 });
    B.cushion(.34, .89, 10, .32, .32, 4, lv >= 3 ? '#7a1f3d' : '#ff7eb6', { mat: 'sammet', r: .15, seam: true });
  },

  mirror(B, o, D, col) {
    const mat = col === '#c98d5a' ? 'tra' : col === '#3b3b48' ? 'metall' : 'plast';
    // två fötter, en ram som lutar lite bakåt och glaset med reflexer
    for (const u of [.28, .72]) B.rbox(u - .05, .24, 0, .1, .4, 3, shade(col, -.2), { mat, r: .03, bev: .8 });
    B.rbox(.26, .36, 3, .48, .08, 66, col, { mat, r: .03, bev: 1.2, deco: [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.3, .44, 7), P(.7, .44, 7), P(.7, .44, 65), P(.3, .44, 65)], '#cfe6f3', 'rgba(0,0,0,.3)', .7);
      c.fillStyle = 'rgba(160,190,210,.5)'; poly(c, [P(.3, .44, 7), P(.7, .44, 7), P(.7, .44, 20), P(.3, .44, 13)], c.fillStyle, null);
      c.fillStyle = 'rgba(255,255,255,.6)'; poly(c, [P(.36, .44, 30), P(.44, .44, 30), P(.6, .44, 60), P(.52, .44, 60)], c.fillStyle, null);
      c.fillStyle = 'rgba(255,255,255,.35)'; poly(c, [P(.33, .44, 12), P(.37, .44, 12), P(.47, .44, 30), P(.43, .44, 30)], c.fillStyle, null);
    } }] });
    B.rbox(.44, .3, 3, .12, .06, 30, shade(col, -.15), { mat, r: .02, bev: .5 });
    B.ball(.5, .4, 68, .035, shade(col, -.1));
  },

  trunk(B, o, D, col) {
    // koffert i läder: rundat lock, remmar, hörnbeslag, lås och handtag
    const band = '#3b3b48', brass = '#d8b56a';
    B.rbox(.12, .22, 0, .76, .56, 12, col, { mat: 'lader', r: .03, bev: 1, deco: [
      B.rect('front', .12, .78, .88, .78, 10.5, 12, band, { s: 0 }),
      B.rect('front', .24, .78, .3, .78, 0, 12, band, { s: 0 }), B.rect('front', .7, .78, .76, .78, 0, 12, band, { s: 0 }),
      B.rect('front', .25, .78, .29, .78, 5, 6.5, brass, { s: 0 }), B.rect('front', .71, .78, .75, .78, 5, 6.5, brass, { s: 0 })] });
    B.rbox(.12, .22, 12, .76, .56, 5.5, shade(col, .1), { mat: 'lader', r: .03, bev: 4, deco: [
      B.rect('front', .24, .78, .3, .78, 12, 15, band, { s: 0 }), B.rect('front', .7, .78, .76, .78, 12, 15, band, { s: 0 }),
      B.rect('front', .46, .78, .54, .78, 9.5, 14.5, brass, { lw: .6 })] });
    for (const u of [.12, .83]) for (const v of [.22, .73]) B.rbox(u, v, 0, .05, .05, 3, brass, { mat: 'massing', r: .01, bev: .3, pat: false });
    B.rod(.43, .5, 17.5, .14, .015, band, { mat: 'lader' });
  },

  hooks(B, o, D, col) {
    const mat = col === '#c98d5a' ? 'tra' : col === '#3b3b48' ? 'metall' : 'plast';
    // list på väggen med tre krokar, en jacka, en halsduk och en mössa
    B.rbox(.1, 0, 50, .8, .05, 5, col, { mat, r: .02, bev: .6 });
    for (const u of [.22, .5, .78]) { B.rod(u, .05, 50.5, .05, .012, '#3b3b48', { mat: 'metall', ax: 'v' }); B.ball(u, .1, 50.5, .014, '#3b3b48'); }
    B.drape(.11, .05, 26, .22, 0, 24, '#4a6a8a', { folds: 3, amp: .02, mat: 'tyg' });
    B.rbox(.15, .05, 46, .14, .06, 5, shade('#4a6a8a', -.15), { mat: 'tyg', r: .03, bev: 1, pat: false });
    B.drape(.46, .05, 34, .08, 0, 16, '#e2553f', { folds: 2, amp: .015, mat: 'tyg' });
    B.cushion(.7, .05, 44, .16, .08, 6, '#f6d04d', { mat: 'tyg', r: .04, seam: false });
  }
});
