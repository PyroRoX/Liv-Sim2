/* Liv_Sim 2 – vardagsrummets möbler omgjorda med de mjuka byggklossarna (mobelform.js).
   Samma regler som i mobelny.js: en ritfunktion ger 2D, 3D och katalogen, höjderna är desamma som förut,
   och detaljer på en sida börjar precis vid sidan. Soffan ligger i mobelny.js. */
'use strict';

// tv-bild: ruta som byter färg när tv:n är på, annars mörkt glas med en reflex
const mvScreen = (u0, u1, v, z0, z1, on, f = 'front') => ({ f, fn: (c, P) => {
  const tt = Math.floor(R.time * 1.5) % 4;
  poly(c, [P(u0, v, z0), P(u1, v, z0), P(u1, v, z1), P(u0, v, z1)], on ? ['#5fb4ff', '#ff9f6b', '#7ee09a', '#c68bff'][tt] : '#1e2130', null);
  c.save(); c.globalAlpha = on ? .35 : .18; const du = u1 - u0, dz = z1 - z0;
  poly(c, [P(u0 + du * .06, v, z1 - dz * .1), P(u0 + du * .3, v, z1 - dz * .1), P(u0 + du * .16, v, z0 + dz * .15), P(u0 + du * .04, v, z0 + dz * .15)], '#fff', null); c.restore();
} });
// högtalarelement sett framifrån
const mvCone = (u, v, z, r, ring) => ({ f: 'front', fn: (c, P) => {
  const [x, y] = P(u, v, z); c.beginPath(); c.ellipse(x, y, r, r, 0, 0, 7); c.fillStyle = '#1c1c22'; c.fill(); c.strokeStyle = ring; c.lineWidth = 1; c.stroke();
  c.beginPath(); c.ellipse(x, y, r * .62, r * .62, 0, 0, 7); c.fillStyle = '#2c2c34'; c.fill();
  c.beginPath(); c.ellipse(x, y, r * .25, r * .25, 0, 0, 7); c.fillStyle = ring; c.fill();
} });

Object.assign(DRAW, {
  // fåtölj: soffan i en sits; Öronlappen får höga vingar och en knappad rygg
  armchair(B, o, D, col) {
    DRAW.sofa(B, o, { ...D, w: 1 }, col);
    const lv = LX(D).lv; if (lv < 3) return;
    for (const u of [0, .84]) B.cushion(u, .06, 27, .16, .3, 16, shade(col, -.06), { mat: 'sammet', r: .07, seam: false });
  },

  tv(B, o, D, col) {
    const lv = LX(D).lv, on = o.on && G.power, [wood, wm] = mnWood(lv), tr = mnTrim(lv);
    // tv-bänk: vit lack med en lucka (2), trä med två luckor och list (3), mörkt trä med guldlist (4)
    const bc = lv >= 3 ? wood : col, bm = lv >= 3 ? wm : 'plast';
    for (const [u, v] of [[.14, .26], [.86, .26], [.14, .7], [.86, .7]]) B.leg(u, v, 0, 4, .025, lv >= 4 ? GOLD : '#3b3b48', { mat: lv >= 4 ? 'massing' : 'metall', top: .03 });
    B.rbox(.08, .2, 4, .84, .55, 14, bc, { mat: bm, r: .03, bev: 1.2, deco: [
      ...(lv >= 3 ? [B.rect('front', .12, .75, .49, .75, 6, 16, shade(bc, .06), { lw: .8 }), B.rect('front', .51, .75, .88, .75, 6, 16, shade(bc, .06), { lw: .8 }), mnKnob(.45, .75, 11, tr, 1.2), mnKnob(.55, .75, 11, tr, 1.2)]
        : [B.rect('front', .14, .75, .86, .75, 6, 14, shade(bc, -.06), { lw: .8 }), B.rect('front', .4, .75, .6, .75, 12.5, 13.3, '#9aa3b2', { s: 0 })]),
      ...(lv >= 4 ? [goldLine('front', .08, .75, .92, .75, 16.5, 17.5, GOLD)] : [])] });
    B.slab(.06, .18, 18, .88, .59, 1.5, shade(bc, -.05), { mat: bm, edge: lv >= 4 ? GOLD : shade(bc, -.2) });
    // fot och skärm: smal ram (2), metallram (3), stor skärm med guldram och golvhögtalare (4)
    const z1 = 22, h = lv >= 3 ? 46 : 36, rim = lv >= 4 ? '#14141a' : lv >= 3 ? '#2a2c34' : col === '#f4f1ea' ? '#dcd8cf' : '#2e2e38';
    B.rbox(.36, .4, 19.5, .28, .16, 1, '#2a2a32', { mat: 'metall', r: .04, bev: .4 });
    B.rbox(.47, .44, 20.5, .06, .05, 3, lv >= 3 ? tr : '#2a2a32', { mat: 'metall', r: .02, bev: .3 });
    B.rbox(.02, .43, z1, .96, .07, h, rim, { mat: 'plast', r: .015, bev: .8, deco: [
      mvScreen(.05, .95, .5, z1 + 2.5, z1 + h - 2.5, on),
      ...(lv >= 4 ? [{ f: 'front', fn: (c, P) => poly(c, [P(.02, .5, z1 + .5), P(.98, .5, z1 + .5), P(.98, .5, z1 + h - .5), P(.02, .5, z1 + h - .5)], null, GOLD, 1.6) }] : []),
      { f: 'front', fn: (c, P) => { const [x, y] = P(.9, .5, z1 + 1.3); c.fillStyle = on ? '#7ee09a' : '#d0453a'; c.beginPath(); c.arc(x, y, .9, 0, 7); c.fill(); } }] });
    if (lv >= 3) B.rbox(.2, .62, 18, .6, .1, 3.5, '#24242c', { mat: 'metall', r: .04, bev: .8, deco: [B.rect('front', .22, .72, .78, .72, 18.6, 20.9, '#3a3a44', { s: 0 })] });
    if (lv >= 4) for (const u of [.02, .86]) {
      B.rbox(u, .7, 0, .12, .12, 30, '#2a2228', { mat: 'traMork', r: .02, bev: .8, deco: [mvCone(u + .06, .82, 9, 3.2, GOLD), mvCone(u + .06, .82, 21, 2.4, GOLD)] });
      B.slab(u - .005, .695, 30, .13, .13, 1, GOLD, { mat: 'massing' });
    }
  },

  stereo(B, o, D, col) {
    const lv = LX(D).lv, big = lv >= 3, on = o.on && G.power, tr = mnTrim(lv), [wood, wm] = mnWood(lv);
    if (!big) {
      // kompaktstereo: två högtalarlådor och en mittenhet med display och kassettlucka
      for (const u of [.12, .62]) B.rbox(u, .3, 0, .26, .4, 22, col, { mat: 'plast', r: .04, bev: 1, deco: [mvCone(u + .13, .7, 7.5, 4, '#9aa3b2'), mvCone(u + .13, .7, 16.5, 2.4, '#9aa3b2')] });
      B.rbox(.39, .28, 0, .22, .42, 26, '#2e2e38', { mat: 'plast', r: .03, bev: 1, deco: [
        B.rect('front', .42, .7, .58, .7, 18, 23, on ? '#7ee09a' : '#20323a', { lw: .6 }),
        B.rect('front', .42, .7, .58, .7, 8, 15, '#24242c', { lw: .6 }), mnKnob(.5, .7, 4.5, '#c9ced6', 1.6)] });
      B.rbox(.42, .32, 26, .16, .3, 2, '#3b3b48', { mat: 'plast', r: .03, bev: .5, deco: [B.rect('top', .45, .38, .55, .56, 28, 28, on ? '#e2553f' : '#555', { s: 0 })] });
      return;
    }
    // Konsertsal: golvhögtalare i trä med tygfront och en förstärkare i metall ovanpå mittskåpet
    for (const u of [.04, .7]) {
      B.rbox(u, .22, 0, .26, .52, 46, col, { mat: wm, r: .03, bev: 1.2, deco: [B.rect('front', u + .03, .74, u + .23, .74, 3, 43, '#2b2b33', { lw: .7 }), mvCone(u + .13, .74, 12, 5, tr), mvCone(u + .13, .74, 27, 3.6, tr), mvCone(u + .13, .74, 38, 2, tr)] });
    }
    B.rbox(.32, .26, 0, .36, .46, 26, shade(col, -.1), { mat: wm, r: .02, bev: .8, deco: [B.rect('front', .35, .72, .65, .72, 4, 23, shade(col, .05), { lw: .7 }), mnKnob(.5, .72, 13.5, tr, 1.3)] });
    B.rbox(.34, .3, 26, .32, .38, 12, tr, { mat: 'metall', r: .02, bev: .8, deco: [
      B.rect('front', .37, .68, .5, .68, 30, 35, on ? '#ffbf5a' : '#40362a', { lw: .6 }), mnKnob(.56, .68, 32, '#2e2e36', 1.8), mnKnob(.62, .68, 32, '#2e2e36', 1.4)] });
    B.slab(.33, .29, 38, .34, .4, 1.5, '#2e2e36', { mat: 'metall', deco: [B.rect('top', .38, .36, .62, .62, 39.5, 39.5, on ? '#7ee09a' : '#4a4a55', { s: 0, a: .7 })] });
  },

  bookshelf(B, o, D, col) {
    const lv = LX(D).lv, fine = lv >= 3, mat = fine ? 'traMork' : col === '#f4f1ea' ? 'plast' : 'tra', tr = mnTrim(lv), H = 72;
    const pal = fine ? ['#7a1f3d', '#1f3a5a', '#2f5a4a', '#6b3f26', '#3a1f3a', '#c98a3f', '#5a5246'] : ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#a05bd6', '#ff7eb6', '#f4f1ea'];
    // stomme: bakstycke, två gavlar, hyllplan; böckerna står i block med ryggar framåt
    B.rbox(.06, .16, 0, .88, .08, H, shade(col, -.28), { mat, r: .01, bev: .5 });
    for (const u of [.05, .89]) B.rbox(u, .16, 0, .06, .7, H, col, { mat, r: .02, bev: .8 });
    const sh = [0, 18, 35, 52];
    for (const z of sh) B.slab(.11, .24, z, .78, .62, z ? 1.6 : 3, col, { mat, edge: shade(col, -.18) });
    sh.forEach((z, s) => {
      const z0 = z + (z ? 1.6 : 3); let u = .12, i = 0;
      while (u < .84) {
        const n = 2 + Math.floor(hash(o.id * 7 + s, i) * 4), bw = Math.min(.86 - u, .06 * n + .02), bh = 10 + hash(i, o.id + s) * 4, dep = .38 + hash(s, i + 3) * .1;
        if (bw < .08) break;
        const k = Math.floor(hash(o.id + i, s) * pal.length), bc = pal[k];
        B.rbox(u, .86 - dep, z0, bw, dep, bh, bc, { mat: 'tyg', r: .005, bev: .3, pat: false, deco: [
          { f: 'front', fn: (c, P) => { for (let j = 1; j < n; j++) { const uu = u + bw * j / n; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .7; c.beginPath(); c.moveTo(...P(uu, .86, z0)); c.lineTo(...P(uu, .86, z0 + bh)); c.stroke(); }
            for (let j = 0; j < n; j++) { const uu = u + bw * (j + .5) / n; c.fillStyle = j % 2 ? 'rgba(255,255,255,.55)' : (fine ? '#d8b56a' : 'rgba(255,255,255,.35)'); c.fillRect(P(uu, .86, z0 + bh * .7)[0] - 1, P(uu, .86, z0 + bh * .7)[1] - .6, 2, 1.2); } } }] });
        u += bw + .02 + hash(i, s + 9) * .04; i++;
        // en liggande bok eller en liten sak ibland
        if (u < .7 && hash(o.id + s, i + 20) > .72) { B.rbox(u, .5, z0, .14, .3, 2.5, pal[(k + 2) % pal.length], { mat: 'tyg', r: .01, bev: .3, pat: false }); u += .17; }
      }
    });
    // överdel: enkel topp (1) eller krönlist med beslag (3)
    if (fine) { B.rbox(0, .12, H, 1, .78, 5, shade(col, -.08), { mat, r: .02, bev: 1.5 }); B.slab(-.0, .1, H + 5, 1, .82, 1.5, shade(col, .05), { mat, edge: tr }); }
    else B.slab(.04, .15, H, .92, .72, 2, col, { mat, edge: shade(col, -.15) });
  },

  coffeetable(B, o, D, col) {
    const lv = LX(D).lv;
    if (lv >= 3) {
      // glasskiva på kromram, med en skål och en vas
      for (const [u, v] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) B.leg(u, v, 0, 10, .02, GOLD, { mat: 'massing', top: .02 });
      for (const v of [.1, .87]) B.rod(.14, v, 2, .72, .015, GOLD, { mat: 'massing' });
    for (const u of [.1, .87]) B.rod(u, .14, 2, .72, .015, GOLD, { mat: 'massing', ax: 'v' });
      B.slab(.08, .08, 10, .84, .84, 3, '#bfe0ec', { mat: 'glas', edge: '#e8f4f8' });
      B.cyl(.32, .36, 13, .1, 3, '#2e2e36', { top: .12, cap: '#3b3b48', deco: (c, x, y, rx, ry) => { for (const [dx, cc] of [[-3, '#ff9f3d'], [2, '#e2553f'], [-.5, '#f6d04d']]) { c.beginPath(); c.arc(x + dx, y - 1, 2.2, 0, 7); c.fillStyle = cc; c.fill(); } } });
      B.cyl(.66, .62, 13, .05, 9, col === '#3b3b48' ? '#e8e2d6' : '#3b3b48', { top: .03, cap: '#2a2a32' });
      B.leaf(.66, .62, 21, .16, .6, '#4fae5c', { tilt: 1.1, wid: .3 }); B.leaf(.66, .62, 21, .14, 3.4, '#5fbf6f', { tilt: 1.2, wid: .3 });
      return;
    }
    // trä: avsmalnande ben, skiva med kant, hylla under, en bok och en mugg
    const lg = shade(col, -.2);
    for (const [u, v] of [[.14, .14], [.86, .14], [.14, .86], [.86, .86]]) B.leg(u, v, 0, 10, .028, lg, { mat: 'tra', top: .04, du: (u - .5) * .04, dv: (v - .5) * .04 });
    B.slab(.12, .12, 4, .76, .76, 1.5, shade(col, -.05), { mat: 'tra', edge: lg });
    B.rbox(.06, .06, 10, .88, .88, 4, col, { mat: 'tra', r: .05, bev: 1.2 });
    B.rbox(.2, .5, 5.5, .3, .22, 2.5, '#3fa7d6', { mat: 'tyg', r: .01, bev: .3, pat: false });
    B.rbox(.28, .26, 14, .26, .2, 2, '#e2553f', { mat: 'tyg', r: .01, bev: .3, pat: false });
    B.cyl(.68, .64, 14, .055, 5, '#f4f1ea', { cap: '#6b3f26' });
  },

  aquarium(B, o, D, col) {
    const on = o.on == null || o.on;
    // skåp i trä med två luckor
    B.rbox(.08, .2, 0, .84, .6, 24, '#3b3b48', { mat: 'traMork', r: .02, bev: 1, deco: [B.rect('front', .12, .8, .49, .8, 3, 21, '#46464f', { lw: .8 }), B.rect('front', .51, .8, .88, .8, 3, 21, '#46464f', { lw: .8 }), mnKnob(.46, .8, 12, '#c9ced6', 1.1), mnKnob(.54, .8, 12, '#c9ced6', 1.1)] });
    // akvariet: vatten, sand, växter och fiskar som simmar
    B.box(.08, .2, 24, .84, .6, 28, col, [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.08, .8, 24), P(.92, .8, 24), P(.92, .8, 28.5), P(.08, .8, 28.5)], '#e3cc95', null);
      for (const [u, h, cc] of [[.2, 16, '#3f9f5f'], [.26, 11, '#5fbf6f'], [.78, 18, '#2f8f4f'], [.84, 12, '#4fae5c']]) { const [x, y] = P(u, .8, 28); c.strokeStyle = cc; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(R.time + u * 9) * 3, y - h * .6, x + Math.sin(R.time * .8 + u * 5) * 2, y - h); c.stroke(); }
      const [sx, sy] = P(.55, .8, 27); c.fillStyle = '#8a8a96'; c.beginPath(); c.ellipse(sx, sy, 6, 3, 0, 0, 7); c.fill();
      for (let i = 0; i < 4; i++) { const ph = (R.time * (.12 + i * .02) + i * .27) % 1, dir = (i % 2 ? -1 : 1), u = .16 + (dir > 0 ? ph : 1 - ph) * .68, z = 33 + i * 4.5 + Math.sin(R.time * 2 + i) * 1; const [x, y] = P(u, .8, z);
        c.fillStyle = ['#ff8a3d', '#f6d04d', '#ff6fae', '#5fb4ff'][i]; c.beginPath(); c.ellipse(x, y, 4, 2.4, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 3.5 * dir, y); c.lineTo(x - 7 * dir, y - 2.6); c.lineTo(x - 7 * dir, y + 2.6); c.fill(); c.fillStyle = '#222'; c.fillRect(x + 2 * dir - .5, y - 1, 1, 1); }
      c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 4; i++) { const zz = 30 + ((R.time * 8 + i * 6) % 20), [bx, by] = P(.66 + (i % 2) * .03, .8, zz); c.beginPath(); c.arc(bx, by, .9 + (i % 2) * .4, 0, 7); c.fill(); }
    } }], { alpha: .72 });
    // ram och lock med lampa
    for (const z of [24, 51]) B.rbox(.07, .19, z, .86, .62, 1, '#2e2e36', { mat: 'plast', r: .01, bev: .3 });
    B.rbox(.06, .18, 52, .88, .64, 4, '#2e2e36', { mat: 'plast', r: .03, bev: 1, deco: [B.rect('front', .4, .82, .6, .82, 53, 55, on ? '#f6e27a' : '#555', { s: 0 })] });
  },

  pouf(B, o, D, col) {
    // rund sittpuff i tyg med kantband och en knapp i mitten
    B.cushion(.2, .2, 0, .6, .6, 14, col, { mat: 'tyg', r: .28, seam: true });
    B.ball(.5, .5, 13.6, .035, shade(col, -.3), { squash: .5 });
  },

  beanbag(B, o, D, col) {
    // saccosäck: tung botten, mjuk rygg och ett handtag
    B.ball(.5, .55, 0, .38, col, { squash: .55, deco: (c, x, y, R0) => { c.strokeStyle = shade(col, -.2); c.lineWidth = .8; c.beginPath(); c.ellipse(x, y + R0 * .1, R0 * .9, R0 * .3, 0, .2, Math.PI - .2); c.stroke(); } });
    B.ball(.5, .3, 8, .3, shade(col, -.08), { squash: .75, deco: (c, x, y, R0) => { c.strokeStyle = shade(col, -.3); c.lineWidth = .8; c.beginPath(); c.moveTo(x - R0 * .2, y - R0 * .5); c.quadraticCurveTo(x, y + R0 * .1, x + R0 * .25, y - R0 * .45); c.stroke(); } });
  },

  rocker(B, o, D, col) {
    const lv = LX(D).lv, [wood, wm] = mnWood(Math.max(lv, 2)), r = using(o) ? Math.sin(R.time * 2.2) * 3 : 0;
    // medar: rak mitt och uppsvängda ändar som tippar med gungningen
    const cz = v => v < .25 ? (.25 - v) * 16 - r * .6 : v > .75 ? (v - .75) * 16 + r * .6 : 0;
    for (const u of [.2, .8]) {
      B.rod(u, .22, 0, .56, .03, shade(wood, -.15), { mat: wm, ax: 'v' });
      B.leg(u, .02, 0, Math.max(1, 3.6 - r), .028, shade(wood, -.15), { mat: wm, top: .026, dv: .22 });
      B.leg(u, .98, 0, Math.max(1, 3.6 + r), .028, shade(wood, -.15), { mat: wm, top: .026, dv: -.22 });
    }
    // ben, sits med dyna, spjälrygg och armstöd
    for (const u of [.2, .8]) for (const v of [.26, .72]) B.leg(u, v, Math.max(0, cz(v)) + 1.5, 13 - Math.max(0, cz(v)) - (v < .5 ? -r * .3 : r * .3), .03, wood, { mat: wm, top: .03 });
    B.rbox(.16, .2, 14, .68, .64, 3, wood, { mat: wm, r: .05, bev: 1 });
    B.cushion(.2, .24, 17, .6, .56, 3.5, col, { mat: 'tyg', r: .08 });
    for (const u of [.2, .8]) B.leg(u, .16, 17, 26, .028, wood, { mat: wm, top: .028, dv: .04 });
    B.rbox(.17, .11, 40, .66, .08, 5, wood, { mat: wm, r: .04, bev: 1.5 });
    for (const u of [.32, .44, .56, .68]) B.leg(u, .15, 17, 23, .016, shade(wood, .06), { mat: wm, top: .016, dv: .03 });
    B.cushion(.24, .19, 22, .52, .06, 14, shade(col, .12), { mat: 'tyg', r: .04, seam: false });
    for (const u of [.12, .8]) { B.rbox(u, .22, 27, .08, .54, 2.5, wood, { mat: wm, r: .03, bev: .8 }); B.leg(u + .04, .7, 17, 10, .02, wood, { mat: wm, top: .02 }); }
  },

  tvbench(B, o, D, col) {
    const w = D.w, tr = mnTrim(1), mat = col === '#c98d5a' ? 'tra' : 'plast';
    // låg bänk på stålben: två lådor, ett öppet fack med spelkonsol och fjärrkontroll
    for (const [u, v] of [[.12, .3], [w - .12, .3], [.12, .8], [w - .12, .8]]) B.leg(u, v, 0, 4, .025, '#2e2e36', { mat: 'metall', top: .03, du: (u < 1 ? -.02 : .02) });
    B.rbox(.05, .2, 4, w - .1, .7, 10, col, { mat, r: .03, bev: 1, deco: [
      B.rect('front', .1, .9, .66, .9, 5.5, 12.5, shade(col, -.06), { lw: .8 }), B.rect('front', 1.34, .9, 1.9, .9, 5.5, 12.5, shade(col, -.06), { lw: .8 }),
      B.rect('front', .7, .9, 1.3, .9, 5.5, 12.5, '#2a2a30', { lw: .8 }), B.rect('front', .8, .9, 1.12, .9, 7, 9, '#e8e8ee', { s: 0, a: .85 }),
      B.rect('front', .3, .9, .46, .9, 10.6, 11.4, tr, { s: 0 }), B.rect('front', 1.54, .9, 1.7, .9, 10.6, 11.4, tr, { s: 0 })] });
    B.slab(.04, .19, 14, w - .08, .72, .01, shade(col, -.12), { mat });
    B.rbox(1.45, .45, 14, .26, .08, 1.2, '#2e2e36', { mat: 'plast', r: .03, bev: .3 });
    B.cyl(.3, .55, 14, .05, 4, '#5fbf6f', { cap: '#3f9f5f' });
  },

  vitrine(B, o, D, col) {
    const lv = LX(D).lv, tr = mnTrim(lv), mat = col === '#f4f1ea' ? 'plast' : 'traMork';
    // sockel, glasskåp med hyllor och porslin, krönlist; svängda fötter
    for (const [u, v] of [[.16, .26], [.84, .26], [.16, .76], [.84, .76]]) B.leg(u, v, 0, 3, .03, shade(col, -.2), { mat, top: .04, du: (u - .5) * .05, dv: (v - .5) * .05 });
    B.rbox(.12, .2, 3, .76, .6, 6, col, { mat, r: .02, bev: .8, deco: [B.rect('front', .2, .8, .8, .8, 4.5, 7.5, shade(col, .05), { lw: .6 })] });
    B.rbox(.12, .2, 9, .06, .6, 55, col, { mat, r: .015, bev: .5 }); B.rbox(.82, .2, 9, .06, .6, 55, col, { mat, r: .015, bev: .5 });
    B.rbox(.18, .2, 9, .64, .05, 55, shade(col, -.25), { mat, r: .005, bev: .2 });
    const sh = [9, 25, 41];
    for (const z of sh.slice(1)) B.slab(.18, .25, z, .64, .53, 1, '#dfeff6', { mat: 'glas' });
    // porslin: koppar, fat och en vas per hylla
    const pc = ['#f4f1ea', '#3fa7d6', '#e8b931', '#ff7eb6'];
    sh.forEach((z, s) => { const zz = z + (s ? 1 : 0);
      B.rbox(.24, .3, zz, .14, .03, 10, pc[s % 4], { mat: 'keramik', r: .015, bev: .4, pat: false });
      B.cyl(.5, .52, zz, .07, 3.5, pc[(s + 1) % 4], { top: .06, cap: shade(pc[(s + 1) % 4], -.1) });
      B.cyl(.68, .5, zz, .06, 8 + s * 2, pc[(s + 2) % 4], { top: .03, cap: '#3b3b48' }); });
    B.box(.18, .25, 9, .64, .55, 55, '#bee1f5', [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(...P(.5, .8, 9)); c.lineTo(...P(.5, .8, 64)); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.4)'; poly(c, [P(.22, .8, 50), P(.3, .8, 60), P(.33, .8, 58), P(.25, .8, 46)], c.fillStyle, null);
      for (const u of [.46, .54]) { const [x, y] = P(u, .8, 36); c.fillStyle = tr; c.beginPath(); c.arc(x, y, 1.2, 0, 7); c.fill(); }
    } }], { alpha: .3 });
    B.rbox(.1, .18, 64, .8, .64, 4, col, { mat, r: .02, bev: 1 });
    B.slab(.08, .16, 68, .84, .68, 2, shade(col, .05), { mat, edge: lv >= 4 ? GOLD : shade(col, -.2) });
  },

  stove2(B, o, D, col) {
    const on = mbFireOn(o), ink = col === '#f4f1ea' ? '#4a7ab0' : col === '#cfe3ef' ? '#2e5a8a' : '#a0603a';
    const tiles = (v, z0, z1) => ({ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.22); c.lineWidth = .7;
      for (let z = z0; z <= z1 + .1; z += 8) { c.beginPath(); c.moveTo(...P(.2, v, z)); c.lineTo(...P(.8, v, z)); c.stroke(); }
      for (let z = z0, r = 0; z < z1 - .1; z += 8, r++) for (let u = .2 + (r % 2 ? .1 : 0); u < .8; u += .2) { c.beginPath(); c.moveTo(...P(u, v, z)); c.lineTo(...P(u, v, z + 8)); c.stroke(); const [x, y] = P(u + .1, v, z + 4); c.fillStyle = ink; c.globalAlpha = .55; c.beginPath(); c.ellipse(x, y, 1.6, 1.6, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
    } });
    // sockel, kaklad kropp med mässingslucka, gesims och krona
    B.rbox(.14, .14, 0, .72, .72, 6, shade(col, -.12), { mat: 'keramik', r: .04, bev: 1.5 });
    B.rbox(.18, .18, 6, .64, .64, 30, col, { mat: 'keramik', r: .05, bev: 1, deco: [tiles(.82, 6, 36),
      B.rect('front', .34, .82, .66, .82, 12, 29, '#d8b56a', { lw: 1.2 }),
      { f: 'front', fn: (c, P) => { poly(c, [P(.38, .82, 14), P(.62, .82, 14), P(.62, .82, 27), P(.38, .82, 27)], on ? '#3a1a10' : '#2a2a30', null); if (on) { const [x, y] = P(.5, .82, 15); mbFlame(c, x, y, .5, R.time); } for (const u of [.42, .5, .58]) { c.strokeStyle = '#8a6d2a'; c.lineWidth = .8; c.beginPath(); c.moveTo(...P(u, .82, 14)); c.lineTo(...P(u, .82, 27)); c.stroke(); } } }] });
    B.slab(.15, .15, 36, .7, .7, 3, shade(col, -.04), { mat: 'keramik', edge: shade(col, -.2) });
    B.rbox(.2, .2, 39, .6, .6, 31, col, { mat: 'keramik', r: .05, bev: 1, deco: [tiles(.8, 39, 70)] });
    B.rod(.38, .8, 50, .24, .012, '#d8b56a', { mat: 'massing' });
    B.slab(.15, .15, 70, .7, .7, 4, shade(col, -.06), { mat: 'keramik', edge: shade(col, -.2) });
    B.rbox(.24, .24, 74, .52, .52, 6, shade(col, .05), { mat: 'keramik', r: .1, bev: 2, deco: [B.rect('top', .26, .26, .74, .74, 80, 80, '#d8b56a', { s: 1, lw: .8 })] });
  },

  fireplace(B, o, D, col) {
    const on = mbFireOn(o), brick = col === '#a8503a', mat = brick ? 'keramik' : col === '#3b3b48' ? 'metall' : 'marmor';
    const stones = (u0, u1, v, z0, z1) => ({ f: 'front', fn: (c, P) => {
      c.strokeStyle = brick ? 'rgba(240,220,200,.55)' : 'rgba(60,50,45,.22)'; c.lineWidth = .7;
      for (let z = z0 + 5, r = 0; z < z1; z += 5, r++) { c.beginPath(); c.moveTo(...P(u0, v, z)); c.lineTo(...P(u1, v, z)); c.stroke();
        for (let u = u0 + (r % 2 ? .08 : .16); u < u1 - .02; u += .16) { c.beginPath(); c.moveTo(...P(u, v, z)); c.lineTo(...P(u, v, z - 5)); c.stroke(); } }
    } });
    // härd, eldstad med riktig öppning (bakvägg, två pelare och överstycke), hylla med ljusstake och växt
    B.slab(0, .3, 0, 2, .7, 4, '#6e6e78', { mat: 'marmor', edge: '#55555e' });
    B.rbox(.1, .1, 4, 1.8, .26, 46, shade(col, -.06), { mat, r: .01, bev: .5, deco: [stones(.1, .55, .36, 4, 50), stones(1.45, 1.9, .36, 4, 50)] });
    B.rbox(.55, .36, 4, .9, .02, 30, '#1d1214', { mat: 'metall', r: .005, bev: .2, deco: [{ f: 'front', fn: (c, P) => {
      if (!on) return; c.fillStyle = 'rgba(255,140,40,.3)'; const [gx, gy] = P(1, .38, 12); c.beginPath(); c.ellipse(gx, gy, 22, 12, 0, 0, 7); c.fill();
      const [x, y] = P(.85, .38, 9), [x2, y2] = P(1.15, .38, 9); mbFlame(c, x, y, .8, R.time); mbFlame(c, x2, y2, .65, R.time + 1.7); } }] });
    for (const u of [.1, 1.45]) B.rbox(u, .38, 4, .45, .27, 42, col, { mat, r: .02, bev: 1, deco: [stones(u, u + .45, .65, 4, 46)] });
    B.rbox(.55, .38, 32, .9, .27, 14, col, { mat, r: .01, bev: .8, deco: [stones(.55, 1.45, .65, 32, 46)] });
    B.slab(.55, .38, 4, .9, .27, 1, '#2a2226', { mat: 'metall' });
    B.rod(.7, .5, 6, .6, .035, '#6b3f26', { mat: 'traMork', ax: 'u' }); B.rod(.78, .58, 8.5, .44, .03, '#5a3420', { mat: 'traMork', ax: 'u' });
    if (on) B.slab(.66, .46, 5, .68, .14, .5, '#ff7a2a', { mat: 'plast' });
    B.slab(0, .05, 46, 2, .7, 4, brick ? '#e8e2d6' : shade(col, .2), { mat: 'marmor', edge: shade(col, -.15) });
    B.cyl(.35, .3, 50, .05, 2, '#d8b56a', { cap: '#c9a24a' }); B.cyl(.35, .3, 52, .015, 7, '#f4f1ea', { cap: on ? '#ffcf5a' : '#e8e2d6' });
    B.cyl(1.61, .25, 50, .07, 5, '#c98a6a', { top: .08, cap: '#4a3324' });
    for (let i = 0; i < 5; i++) B.leaf(1.61, .25, 55, .14, i * 1.26, shade('#4fae5c', (i % 2) * .1), { tilt: .9, wid: .4, droop: .15 });
  },

  recordplayer(B, o, D, col) {
    const on = o.on && G.power, spin = on ? R.time * 4 : 0;
    // skåp på smala ben med skivfack; skivspelaren ovanpå med tallrik, tonarm och lock
    for (const [u, v] of [[.16, .2], [.84, .2], [.16, .82], [.84, .82]]) B.leg(u, v, 0, 14, .022, '#2e2e36', { mat: 'metall', top: .028, du: (u - .5) * .06, dv: (v - .5) * .06 });
    B.rbox(.1, .14, 14, .8, .72, 14, col, { mat: 'tra', r: .03, bev: 1.2, deco: [
      B.rect('front', .14, .86, .86, .86, 16, 26, shade(col, -.25), { lw: .8 }),
      { f: 'front', fn: (c, P) => { for (let i = 0; i < 7; i++) { const u = .17 + i * .095; c.fillStyle = ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#a05bd6', '#f4f1ea', '#ff9f3d'][i]; poly(c, [P(u, .86, 16.5), P(u + .07, .86, 16.5), P(u + .07, .86, 25.5), P(u, .86, 25.5)], c.fillStyle, 'rgba(0,0,0,.35)', .6); } } }] });
    B.rbox(.14, .2, 28, .72, .62, 4, '#2e2e36', { mat: 'traMork', r: .03, bev: .8, deco: [{ f: 'top', fn: (c, P) => { const [kx, ky] = P(.78, .76, 32); c.fillStyle = on ? '#5fdf7f' : '#888'; c.beginPath(); c.arc(kx, ky, 1.2, 0, 7); c.fill(); } }] });
    B.cyl(.44, .5, 32, .22, 1.4, '#9aa3b2', { cap: '#16161c', deco: (c, x, y, rx, ry) => {
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = .6; for (const f of [.45, .7, .9]) { c.beginPath(); c.ellipse(x, y, rx * f, ry * f, 0, spin, spin + 2.2); c.stroke(); }
      c.fillStyle = col === '#e2553f' ? '#f6d04d' : '#e2553f'; c.beginPath(); c.ellipse(x, y, rx * .25, ry * .25, 0, 0, 7); c.fill(); } });
    B.cyl(.74, .32, 32, .04, 3, '#c9ced6', { cap: '#e8e8ee' });
    B.rod(.62, .32, 34.4, .2, .009, '#c9ced6', { mat: 'metall', ax: 'v' });
    B.rbox(.57, .5, 33.4, .05, .04, 1.5, '#2a2a30', { mat: 'metall', r: .01, bev: .2 });
  },

  smalltv(B, o, D, col) {
    const on = o.on && G.power;
    // liten bänk med ett fack, och en äldre tv med tjock ram och antenn
    B.rbox(.1, .25, 0, .8, .5, 14, col, { mat: col === '#f4f1ea' ? 'plast' : 'tra', r: .03, bev: 1, deco: [B.rect('front', .14, .75, .86, .75, 3, 11, shade(col, -.25), { lw: .8 }), B.rect('front', .2, .75, .45, .75, 3.5, 6, '#2e2e36', { s: 0 })] });
    B.rbox(.2, .36, 14, .6, .3, 22, '#3b3b48', { mat: 'plast', r: .06, bev: 2, deco: [
      mvScreen(.25, .7, .66, 17, 33, on), mnKnob(.75, .66, 28, '#c9ced6', 1.3), mnKnob(.75, .66, 22, '#c9ced6', 1.3)] });
    for (const du of [-.12, .12]) B.leg(.5 - du, .5, 36, 14, .008, '#c9ced6', { mat: 'metall', top: .008, du });
    B.ball(.5, .5, 35.5, .04, '#2e2e36', { squash: .6 });
  }
});
