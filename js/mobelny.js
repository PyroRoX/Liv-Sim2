/* Liv_Sim 2 – omgjorda möbler med de mjuka byggklossarna (mobelform.js). Samma ritfunktion ger 2D, 3D och katalogen.
   Nivåerna skiljer sig i form och material: 1 enkel, 2 bra, 3 fin, 4 lyxig (guld bara på nivå 4).
   Sitthöjd, liggyta och bordshöjd är desamma som förut.
   Detaljer som sitter på en sida (vred, handtag) ska börja precis där sidan och allt som sticker ut slutar,
   annars kan delarnas djupordning gå i cirkel i 2D och något ritas bakom en annan del. */
'use strict';

// beslag per nivå: stål, borstad metall, krom, guld
const mnTrim = lv => lv >= 4 ? GOLD : lv >= 3 ? '#d4d9e2' : '#b9c0cc';
const mnTrimM = lv => lv >= 4 ? 'massing' : 'metall';
const mnWood = (lv, kid) => kid && lv < 3 ? ['#e0b07a', 'traLjus'] : lv >= 4 ? ['#4a2a22', 'traMork'] : lv >= 3 ? ['#6b3f26', 'traMork'] : lv >= 2 ? ['#b07a4a', 'tra'] : ['#d9a86c', 'traLjus'];
// knopp sedd framifrån (dekor på en sida)
const mnKnob = (u, v, z, col, r = 1.8) => ({ f: 'front', fn: (c, P) => { const [x, y] = P(u, v, z); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = .7; c.stroke(); c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .35, 0, 7); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); } });
// knappar i stoppning (chesterfield)
const mnTufts = (f, u0, u1, v, z0, z1, nu, nz, col) => ({ f, fn: (c, P) => {
  for (let r = 0; r < nz; r++) for (let i = 0; i < nu + (r % 2); i++) {
    const u = u0 + (u1 - u0) * (i + (r % 2 ? 0 : .5)) / (nu + (r % 2 ? 0 : 0)), z = z0 + (z1 - z0) * (r + .5) / nz;
    if (u < u0 || u > u1) continue; const [x, y] = P(u, v, z);
    c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fillStyle = col; c.fill();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = .6; c.beginPath(); c.moveTo(x - 4, y - 2); c.lineTo(x, y); c.lineTo(x + 4, y - 2); c.stroke();
  }
} });

Object.assign(DRAW, {
  bed(B, o, D, col) {
    const w = D.w, kid = D.kid, lv = LX(D).lv, [wood, wm] = mnWood(lv, kid), mh = lv >= 3 ? 8 : 6, mz = 9 + mh, p4 = lv >= 4 && !kid;
    // ram: ben och sarg (nivå 1–2), låg klädd sockel (3–4)
    if (lv >= 3) B.rbox(.04, .12, 0, w - .08, 1.84, 9, lv >= 4 ? wood : shade(col, -.25), { mat: lv >= 4 ? wm : 'tyg', r: .06, bev: 2.5 });
    else { for (const [u, v] of [[.1, .18], [w - .1, .18], [.1, 1.86], [w - .1, 1.86]]) B.leg(u, v, 0, 4, .035, shade(wood, -.15), { mat: wm, top: .045 }); B.rbox(.04, .12, 4, w - .08, 1.84, 5, wood, { mat: wm, r: .04, bev: 1.5 }); }
    // madrass, täcke med nedvikt lakan och kuddar
    B.cushion(.08, .16, 9, w - .16, 1.76, mh, '#fbf6ee', { r: .07 });
    B.drape(.05, .78, mz - 5, w - .1, 1.14, 9, col, { folds: Math.max(2, w * 2), amp: .03, mat: lv >= 3 ? 'sammet' : 'tyg' });
    B.cushion(.05, .7, mz + 4, w - .1, .16, 2.5, '#fffaf2', { seam: false, r: .04, bev: 1.2 });
    for (let i = 0; i < w; i++) {
      B.cushion(.13 + i, .2, mz, .74, .42, lv >= 2 ? 8 : 7, '#ffffff', { r: .14, seam: lv >= 2 });
      if (lv >= 2) B.cushion(.27 + i, .58, mz + 4, .46, .1, 7, lv >= 4 ? GOLD : shade(col, .3), { r: .05, mat: lv >= 3 ? 'sammet' : 'tyg', seam: false });
    }
    // huvudgavel
    const hx = p4 ? .1 : 0, hw = p4 ? w - .2 : w;
    if (kid) {
      B.rbox(0, 0, 0, w, .12, 40, col, { mat: 'plast', r: .05, bev: 3, deco: [B.rect('front', .25, .12, w - .25, .12, 20, 33, '#fff', { a: .85 }), mnKnob(.5, .12, 27, lv >= 3 ? '#f6d04d' : shade(col, -.3), 4)] });
      if (lv >= 3) { B.leg(.06, .06, 40, 10, .05, col, { top: .005 }); B.leg(w - .06, .06, 40, 10, .05, col, { top: .005 }); }
    } else if (lv >= 3) {
      B.rbox(hx, 0, 0, hw, .14, 12, wood, { mat: wm, r: .04, bev: 2 });
      B.cushion(hx, 0, 12, hw, .16, lv >= 4 ? 42 : 34, shade(col, -.12), { mat: 'sammet', r: .06, seam: false, deco: [mnTufts('front', hx + .1, hx + hw - .1, .16, 18, lv >= 4 ? 50 : 42, w * 2, 2, shade(col, -.45))] });
    } else if (lv >= 2) {
      B.rbox(0, 0, 0, .1, .12, 40, wood, { mat: wm, r: .04, bev: 2 }); B.rbox(w - .1, 0, 0, .1, .12, 40, wood, { mat: wm, r: .04, bev: 2 });
      B.rod(.08, .06, 34, w - .16, .045, wood, { mat: wm }); B.rbox(.1, .02, 10, w - .2, .08, 6, wood, { mat: wm, r: .02, bev: 1 });
      for (let i = 1; i < w * 4; i++) B.rbox(.1 + (w - .2) * i / (w * 4) - .02, .03, 16, .04, .06, 18, shade(wood, .08), { mat: wm, r: .01, bev: .5, pat: false });
    } else B.rbox(0, 0, 0, w, .12, 34, wood, { mat: wm, r: .05, bev: 4 });
    // fotgavel
    if (lv >= 3) B.rbox(hx, 1.86, 0, hw, .14, lv >= 4 ? 20 : 18, lv >= 4 ? wood : shade(col, -.12), { mat: lv >= 4 ? wm : 'sammet', r: .05, bev: 4, deco: p4 ? [goldLine('front', hx, 2, hx + hw, 2, 16, 17.5, GOLD)] : [] });
    else B.rbox(0, 1.88, 0, w, .12, 16, wood, { mat: wm, r: .04, bev: 3 });
    // himmelssäng: fyra stolpar, ram och kappa upptill
    if (p4) {
      for (const [u, v] of [[0, 0], [w - .1, 0], [0, 1.88], [w - .1, 1.88]]) { B.rbox(u, v, 0, .1, .12, 92, wood, { mat: wm, r: .03, bev: 2 }); B.rbox(u - .01, v - .01, 60, .12, .14, 3, GOLD, { mat: 'massing', r: .03, bev: 1 }); B.ball(u + .05, v + .06, 92, .05, GOLD); }
      B.rod(.05, .06, 86, w - .1, .03, GOLD, { mat: 'massing' }); B.rod(.05, 1.94, 86, w - .1, .03, GOLD, { mat: 'massing' });
      B.drape(.02, .02, 74, w - .04, 1.96, 14, shade(col, .05), { folds: 6, amp: .025, mat: 'sammet', noTop: 1 });
    }
  },

  sofa(B, o, D, col) {
    const w = D.w, lv = LX(D).lv, lz = lv >= 3 ? 5 : 0, [wood, wm] = mnWood(lv), mat = lv >= 4 ? 'lader' : lv >= 3 ? 'sammet' : 'tyg', ah = lv >= 4 ? 28 : 22;
    // ben: korta raka (2), smala snedställda (3), runda bollfötter i guld (4)
    if (lv >= 4) for (const [u, v] of [[.08, .22], [w - .08, .22], [.08, .86], [w - .08, .86]]) B.ball(u, v, 0, .055, GOLD, { squash: .9 });
    else if (lv >= 3) for (const [u, v, du, dv] of [[.12, .24, -.04, -.03], [w - .12, .24, .04, -.03], [.12, .82, -.04, .04], [w - .12, .82, .04, .04]]) B.leg(u, v, 0, lz, .03, wood, { mat: wm, top: .045, du, dv });
    else for (const [u, v] of [[.1, .2], [w - .1, .2], [.1, .86], [w - .1, .86]]) B.leg(u, v, 0, 4, .035, wood, { mat: wm, top: .04 });
    const z0 = lv >= 3 ? lz : 3;
    // sockel med sits, ryggstöd och armstöd
    B.rbox(.03, .14, z0, w - .06, .84, 12 - (z0 - lz), shade(col, -.1), { mat, r: .06, bev: 2.5, deco: lv >= 4 ? [{ f: 'front', fn: (c, P) => { c.fillStyle = GOLD; for (let i = 0; i < w * 9; i++) { const [x, y] = P(.08 + i * (w - .16) / (w * 9 - 1), .98, lz + 9); c.beginPath(); c.arc(x, y, 1.1, 0, 7); c.fill(); } } }] : [] });
    if (lv >= 3) B.cushion(.15, .3, lz + 12, w - .3, .64, 7, col, { mat, r: .1, seam: lv < 4 });
    else for (let i = 0; i < w; i++) B.cushion(.14 + i * (w - .28) / w, .3, lz + 12, (w - .28) / w - .02, .64, 7, col, { mat, r: .1 });
    if (lv >= 4) B.rbox(0, .06, lz, w, .26, ah + 4, col, { mat, r: .08, bev: 6, deco: [mnTufts('front', .2, w - .2, .32, lz + 19, lz + ah + 1, w * 4, 2, shade(col, -.5))] });
    else {
      B.rbox(.03, .06, lz, w - .06, .24, lv >= 3 ? 33 : 31, col, { mat, r: lv >= 3 ? .1 : .07, bev: lv >= 3 ? 8 : 5, deco: lv >= 3 ? [mnTufts('front', .2, w - .2, .3, lz + 21, lz + 30, w * 3, 1, shade(col, -.45))] : [] });
      if (lv < 3) for (let i = 0; i < w; i++) B.cushion(.18 + i * (w - .36) / w, .28, lz + 18, (w - .36) / w - .04, .14, 13, shade(col, .06), { mat, r: .1 });
    }
    // armstöd: rundade (2), mjukt svängda (3), rullade med knappar (4)
    for (const u of [0, w - .16]) {
      B.rbox(u, .12, lz, .16, .88, ah, shade(col, -.04), { mat, r: .07, bev: lv >= 3 ? 7 : 5 });
      if (lv >= 4) B.rod(u + .08, .1, lz + ah - 3, .92, .08, shade(col, .02), { mat, ax: 'v' });
    }
    if (lv >= 3 && w > 1) for (const u of [.18, w - .3]) B.cushion(u, .34, lz + 19, .12, .3, 10, lv >= 4 ? shade(col, .15) : shade(col, .4), { mat: lv >= 4 ? 'sammet' : 'tyg', r: .05, seam: false });
  },

  chair(B, o, D, col) {
    const lv = LX(D).lv, [wood, wm] = mnWood(lv);
    if (lv >= 3) {
      // klädd matstol: smala snedställda ben, mjuk sits och rundad rygg med knappar
      for (const [u, v, du, dv] of [[.24, .24, -.03, -.03], [.76, .24, .03, -.03], [.24, .76, -.03, .03], [.76, .76, .03, .03]]) B.leg(u, v, 0, 12, .025, lv >= 4 ? GOLD : wood, { mat: lv >= 4 ? 'massing' : wm, top: .04, du, dv });
      B.rbox(.2, .2, 10, .6, .62, 3, wood, { mat: wm, r: .06, bev: 1 });
      B.cushion(.18, .2, 12, .64, .62, 6, col, { mat: 'sammet', r: .1 });
      B.rbox(.2, .12, 12, .6, .09, 36, wood, { mat: wm, r: .08, bev: 3 });
      B.cushion(.22, .15, 17, .56, .09, 26, col, { mat: 'sammet', r: .08, seam: false, deco: [mnTufts('front', .3, .7, .24, 25, 40, 2, 2, shade(col, -.45))] });
      return;
    }
    // köksstol: svarvade ben, sits i trä och spjälrygg
    const leg = shade(col, -.2);
    for (const [u, v] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) B.leg(u, v, 0, 12, .028, leg, { mat: 'tra', top: .036, du: (u - .5) * .06, dv: (v - .5) * .06 });
    B.rbox(.18, .2, 12, .64, .62, 4, col, { mat: 'tra', r: .08, bev: 1.5 });
    B.leg(.24, .16, 16, 24, .03, leg, { mat: 'tra', top: .025, dv: .0 }); B.leg(.76, .16, 16, 24, .03, leg, { mat: 'tra', top: .025 });
    B.rbox(.2, .12, 34, .6, .07, 6, col, { mat: 'tra', r: .03, bev: 1.5 });
    B.rbox(.24, .13, 24, .52, .05, 4, col, { mat: 'tra', r: .02, bev: 1 });
  },

  stove(B, o, D, col) {
    const on = o.on, lv = LX(D).lv, tr = mnTrim(lv), trm = mnTrimM(lv), body = lv >= 3 ? 'metall' : 'plast';
    // stomme med ugnslucka, fönster, handtag och vred
    B.rbox(.05, .08, 0, .9, .86, 22, col, { mat: lv >= 3 && lv < 4 ? 'metall' : 'keramik', r: .05, bev: 1.5, deco: [
      B.rect('front', .14, .94, .86, .94, 3, 16, shade(col, -.08)),
      B.rect('front', .22, .94, .78, .94, 6, 13, on ? '#ffb36b' : '#2b2b36', { lw: 1.2 }),
      { f: 'front', pts: [[.26, .94, 11], [.34, .94, 12.5], [.36, .94, 11.8], [.28, .94, 10.4]], c: 'rgba(255,255,255,.45)', s: 0 },
      ...(lv >= 2 ? [] : [B.rect('front', .1, .94, .9, .94, 18, 21, shade(col, -.12), { s: 0 })])] });
    B.rod(.2, .99, 15.5, .6, .022, tr, { mat: trm });
    for (const u of lv >= 3 ? [.18, .36, .64, .82] : [.28, .5, .72]) B.rod(u, .96, 17.6, .05, .028, lv >= 3 ? tr : shade(col, -.45), { mat: lv >= 3 ? trm : 'plast', ax: 'v' });
    // hällen: svart glas (3–4) eller emalj med plattor (1–2)
    // i 2D ritas plattorna på hällen (samma del), så att de aldrig hamnar under den i djupordningen; i 3D är de egna cylindrar
    const PL = [[.3, .32, .16], [.7, .32, .13], [.3, .7, .13], [.7, .7, .16]], hotP = (u, v) => on && (u < .5 && v < .5 || lv >= 3);
    const hob = !B.group ? [{ f: 'top', fn: (c, P) => {
      const ring = (u, v, r, z) => { const pts = []; for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; pts.push(P(u + Math.cos(a) * r, v + Math.sin(a) * r, z)); } return pts; };
      for (const [u, v, r] of PL) {
        const hot = hotP(u, v), body = lv >= 3 ? (hot ? '#ff5a2a' : '#3a3a46') : (hot ? '#ff5a2a' : '#4a4a58'), cap = hot ? '#ff7a3a' : lv >= 3 ? '#30303a' : '#55556a';
        poly(c, ring(u, v, r, 24.5), shade(body, -.2), OUT, 1);
        poly(c, ring(u, v, r, 25.3), cap, OUT, 1);
        c.save(); c.globalAlpha = 1; poly(c, ring(u, v, r * .55, 25.3), null, hot ? '#ffd0a0' : 'rgba(255,255,255,.25)', .8); c.restore();
      }
    } }] : [];
    B.slab(.04, .06, 22, .92, .9, 2.5, lv >= 3 ? '#26262e' : shade(col, .05), { mat: 'keramik', edge: lv >= 3 ? tr : shade(col, -.15), deco: hob });
    if (B.group) for (const [u, v, r] of PL) {
      const hot = hotP(u, v);
      B.cyl(u, v, 24.5, r, .8, lv >= 3 ? (hot ? '#ff5a2a' : '#3a3a46') : (hot ? '#ff5a2a' : '#4a4a58'), { cap: hot ? '#ff7a3a' : lv >= 3 ? '#30303a' : '#55556a', deco: (c, x, y, rx, ry) => { c.strokeStyle = hot ? '#ffd0a0' : 'rgba(255,255,255,.25)'; c.lineWidth = .8; c.beginPath(); c.ellipse(x, y, rx * .55, ry * .55, 0, 0, 7); c.stroke(); } });
    }
    // bakkant med panel (1–2) eller fläkt (3–4)
    if (lv >= 3) {
      B.rbox(.12, .02, 58, .76, .3, 8, lv >= 4 ? col : tr, { mat: lv >= 4 ? 'keramik' : 'metall', r: .04, bev: 1.5, deco: lv >= 4 ? [goldLine('front', .12, .32, .88, .32, 58, 59.5, GOLD)] : [] });
      B.rbox(.36, .02, 66, .28, .14, 14, lv >= 4 ? col : tr, { mat: lv >= 4 ? 'keramik' : 'metall', r: .03, bev: 1 });
      if (lv >= 4) B.rod(.14, .33, 57, .72, .015, GOLD, { mat: 'massing' });
    }
    B.rbox(.05, .02, 24.5, .9, .1, 10, col, { mat: lv >= 3 ? 'metall' : 'keramik', r: .03, bev: 2, deco: lv >= 3 ? [] : [B.rect('front', .3, .12, .7, .12, 28, 32, '#2b3440', { lw: .8 })] });
    if (lv < 3) for (const u of [.18, .82]) B.rod(u, .12, 28.5, .04, .03, shade(col, -.45), { mat: 'plast', ax: 'v' });
    // kastrull när den är på
    if (on) { B.cyl(.3, .32, 25.3, .15, 10, '#9aa3b2', { cap: '#d97b4a' }); B.rod(.45, .3, 32, .14, .015, '#3b3b48'); }
  },

  dresser(B, o, D, col) {
    const lv = LX(D).lv, [wood, wm] = mnWood(lv), knob = lv >= 4 ? GOLD : lv >= 3 ? '#d4d9e2' : '#f6d04d';
    for (const [u, v] of [[.14, .36], [.86, .36], [.14, .84], [.86, .84]]) B.leg(u, v, 0, 4, .03, shade(col, -.3), { top: .035, mat: 'tra' });
    const dr = [[5, 11], [12.5, 18], [19.5, 24.5]];
    B.rbox(.08, .3, 4, .84, .6, 20.5, col, { mat: 'tra', r: .03, bev: 1, deco: [
      ...dr.map(([a, b]) => B.rect('front', .13, .9, .87, .9, a, b, shade(col, .06), { lw: .9 })),
      ...dr.map(([a, b]) => mnKnob(.5, .9, (a + b) / 2, knob, 1.6))] });
    B.slab(.06, .28, 24.5, .88, .64, 1.5, shade(col, -.06), { mat: 'tra', edge: shade(col, -.2) });
    // spegeln: ram i trä, glas med blänk, och två stöd
    B.rbox(.2, .34, 26, .08, .06, 10, wood, { mat: wm, r: .02, bev: 1 }); B.rbox(.72, .34, 26, .08, .06, 10, wood, { mat: wm, r: .02, bev: 1 });
    B.rbox(.22, .33, 31, .56, .07, 37, wood, { mat: wm, r: .06, bev: 2, deco: [
      B.rect('front', .27, .4, .73, .4, 34, 64, GLASS, { lw: .8 }),
      { f: 'front', pts: [[.3, .4, 55], [.4, .4, 63], [.44, .4, 61], [.34, .4, 52]], c: '#fff', s: 0, a: .75 },
      { f: 'front', pts: [[.32, .4, 47], [.36, .4, 51], [.37, .4, 50], [.33, .4, 46]], c: '#fff', s: 0, a: .6 }] });
  },

  plant(B, o, D, col) {
    const wilt = o.water != null && o.water < 25, g = wilt ? '#b5a24a' : '#4fae5c';
    // kruka i keramik med kant och jord
    B.cyl(.5, .5, 0, .17, 13, col, { top: .2, cap: '#5a3f2e', deco: (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx * .82, ry * .82, 0, 0, 7); c.fillStyle = '#4a3324'; c.fill(); } });
    B.cyl(.5, .5, 11, .215, 3, shade(col, .08), { cap: '#4a3324' });
    // bladen: en rosett av breda blad, hängande när den är torr
    const n = 9, dr = wilt ? .55 : .12;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + .3, inner = i % 3 === 0;
      B.leaf(.5 + Math.cos(a) * .03, .5 + Math.sin(a) * .03, 14 + (inner ? 2 : 0), inner ? .3 : .38, a, shade(g, inner ? .12 : (i % 2 ? -.06 : 0)), { tilt: inner ? 1.05 : .65, wid: .42, droop: dr });
    }
    if (!wilt) for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1; B.leaf(.5, .5, 18, .26, a, shade(g, .2), { tilt: 1.3, wid: .38, droop: 0 }); }
  }
});
