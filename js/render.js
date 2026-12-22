/* Liv_Sim 2 – tecknad isometrisk grafik på canvas */
'use strict';

const HW = 32, HHt = 16, WALL_H = 80, WALL_CUT = 16;
let ZOFF = 0;   // höjd i bildpunkter som allt ritas upplyft (övervåningar)
const iso = (x, y, z = 0) => [(x - y) * HW, (x + y) * HHt - z - ZOFF];
const R = { cam: { x: 0, y: 140, z: 1.25 }, cv: null, c: null, dpr: 1, cw: 0, ch: 0, drawn: [], fx: [], wallMode: 'kap', overlay: null, hover: null, time: 0 };

// ---- färghjälp ------------------------------------------------------------------
const _shade = new Map();
function shade(hex, amt) {
  const k = hex + amt; let v = _shade.get(k); if (v) return v;
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  let r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; } else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  v = '#' + [r, g, b].map(x => Math.round(clamp(x, 0, 255)).toString(16).padStart(2, '0')).join('');
  _shade.set(k, v); return v;
}
function mix(a, b, t) { const pa = shade(a, 0), pb = shade(b, 0); const f = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map(i => Math.round(f(pa, i) * (1 - t) + f(pb, i) * t).toString(16).padStart(2, '0')).join(''); }
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

function poly(c, pts, fill, stroke = OUT, lw = 1.3) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
function drawBox(c, x0, y0, z0, x1, y1, z1, col, o = {}) {
  const a = o.alpha; if (a != null) { c.save(); c.globalAlpha = a; }
  const st = o.noStroke ? null : OUT;
  poly(c, [iso(x1, y0, z0), iso(x1, y1, z0), iso(x1, y1, z1), iso(x1, y0, z1)], o.right || shade(col, -.2), st);   // +x
  poly(c, [iso(x0, y1, z0), iso(x1, y1, z0), iso(x1, y1, z1), iso(x0, y1, z1)], o.left || shade(col, -.06), st);   // +y
  poly(c, [iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y1, z1), iso(x0, y1, z1)], o.top || shade(col, .12), st);      // topp
  if (a != null) c.restore();
}

// ---- föremålsbyggare: lokala koordinater -> världsprimitiver ----------------------------------
const FACE_W = { front: ['+y', '+x', '-y', '-x'], right: ['+x', '-y', '-x', '+y'], back: ['-y', '-x', '+y', '+x'], left: ['-x', '+y', '+x', '-y'] };
const faceVis = (o, f) => f === 'top' || ['+x', '+y'].includes(FACE_W[f][o.r & 3]);
function Builder(o) {
  const prims = [];
  const P = (u, v, z) => { const [x, y] = tf(o, u, v); return iso(x, y, z); };
  const wbox = (u, v, w, d) => { const [ax, ay] = tf(o, u, v), [bx, by] = tf(o, u + w, v + d); return [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)]; };
  const drawDeco = (c, deco) => {
    for (const d of deco) {
      if (d.f && !faceVis(o, d.f)) continue;
      if (d.fn) { d.fn(c, P); continue; }
      c.save(); if (d.a != null) c.globalAlpha = d.a;
      poly(c, d.pts.map(p => P(...p)), d.c, d.s === 0 ? null : (d.s || OUT), d.lw || 1);
      c.restore();
    }
  };
  return {
    prims, P,
    box(u, v, z, w, d, h, col, deco = [], opt = {}) {
      const [x0, y0, x1, y1] = wbox(u, v, w, d);
      prims.push({ x0, y0, x1, y1, z0: z, z1: z + h, ref: { k: 'obj', id: o.id }, draw: c => { drawBox(c, x0, y0, z, x1, y1, z + h, col, opt); if (deco.length) drawDeco(c, deco); } });
    },
    ball(u, v, z, r, col, opt = {}) {
      const [x, y] = tf(o, u, v), R0 = r * 45;
      prims.push({ x0: x - r * .7, y0: y - r * .7, x1: x + r * .7, y1: y + r * .7, z0: z, z1: z + R0 * 2, ref: { k: 'obj', id: o.id }, draw: c => {
        const [sx, sy] = iso(x, y, z + R0); c.beginPath(); c.ellipse(sx, sy, R0, R0 * (opt.squash || 1), 0, 0, Math.PI * 2);
        c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
        c.beginPath(); c.ellipse(sx - R0 * .35, sy - R0 * .4, R0 * .3, R0 * .2, -.5, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
        if (opt.deco) opt.deco(c, sx, sy, R0);
      } });
    },
    cyl(u, v, z, r, h, col, opt = {}) {
      const [x, y] = tf(o, u, v), rx = r * 45, ry = r * 22.6, rt = opt.top != null ? opt.top * 45 : rx, rty = opt.top != null ? opt.top * 22.6 : ry;
      prims.push({ x0: x - r * .7, y0: y - r * .7, x1: x + r * .7, y1: y + r * .7, z0: z, z1: z + h, ref: { k: 'obj', id: o.id }, draw: c => {
        const [sx, sy] = iso(x, y, z), ty = sy - h;
        c.beginPath(); c.moveTo(sx - rx, sy); c.ellipse(sx, sy, rx, ry, 0, Math.PI, 0, true); c.lineTo(sx + rt, ty); c.ellipse(sx, ty, rt, rty, 0, 0, Math.PI, true); c.closePath();
        const g = c.createLinearGradient(sx - rx, 0, sx + rx, 0); g.addColorStop(0, shade(col, -.02)); g.addColorStop(1, shade(col, -.25));
        c.fillStyle = g; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
        c.beginPath(); c.ellipse(sx, ty, rt, rty, 0, 0, Math.PI * 2); c.fillStyle = opt.cap || shade(col, .15); c.fill(); c.stroke();
        if (opt.deco) opt.deco(c, sx, ty, rt, rty);
      } });
    },
    custom(u, v, w, d, z0, z1, fn) { const [x0, y0, x1, y1] = wbox(u, v, w, d); prims.push({ x0, y0, x1, y1, z0, z1, ref: { k: 'obj', id: o.id }, draw: c => fn(c, P) }); },
    rect(f, u0, v0, u1, v1, z0, z1, c, extra = {}) { // dekor-rektangel i lokala koordinater på en sida
      if (f === 'top') return { f, pts: [[u0, v0, z0], [u1, v0, z0], [u1, v1, z0], [u0, v1, z0]], c, ...extra };
      return { f, pts: [[u0, v0, z0], [u1, v1, z0], [u1, v1, z1], [u0, v0, z1]], c, ...extra };
    }
  };
}
const WOOD = '#c98d5a', DARK = '#3b3b48', WHITE = '#f4f1ea', METAL = '#b9c0cc', GLASS = '#bfe8f7';
function legs4(B, w, d, h, col, ins = .08, th = .07) { B.box(ins, ins, 0, th, th, h, col); B.box(w - ins - th, ins, 0, th, th, h, col); B.box(ins, d - ins - th, 0, th, th, h, col); B.box(w - ins - th, d - ins - th, 0, th, th, h, col); }

// material per möbelnivå: dyrare = mörkare trä, krom och guld
const GOLD = '#e8b931';
function LX(D) {
  const lv = (D && D.lv) || 1;
  return { lv, wood: ['#c98d5a', '#c98d5a', '#a8703f', '#6b3f26', '#4a2a22'][lv], metal: lv >= 4 ? GOLD : lv >= 3 ? '#dfe4ec' : METAL, trim: lv >= 4 ? GOLD : lv >= 3 ? '#d6b45a' : null };
}
const goldLine = (f, u0, v0, u1, v1, z0, z1, c) => ({ f, pts: f === 'top' ? [[u0, v0, z0], [u1, v0, z0], [u1, v1, z0], [u0, v1, z0]] : [[u0, v0, z0], [u1, v1, z0], [u1, v1, z1], [u0, v0, z1]], c, s: 0 });
const marble = (f, u0, v0, u1, v1, z) => ({ f, fn: (c, P) => { c.save(); c.strokeStyle = 'rgba(120,120,140,.35)'; c.lineWidth = .8; for (let i = 0; i < 3; i++) { const a = P(u0 + (u1 - u0) * (.15 + i * .3), v0, z), b = P(u0 + (u1 - u0) * (.35 + i * .3), v1, z), m = P(u0 + (u1 - u0) * (.3 + i * .25), (v0 + v1) / 2, z); c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(m[0] + 4, m[1], ...b); c.stroke(); } c.restore(); } });
const tufts = (f, u0, u1, v, z0, z1, n, col) => ({ f, fn: (c, P) => { c.fillStyle = col; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const [x, y] = P(u0 + (u1 - u0) * (i + .5 + (r ? .5 : 0)) / (n + (r ? 1 : 0)), v, z0 + (z1 - z0) * (r ? .3 : .7)); if (r && i === n - 1) continue; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } } });

const DRAW = {
  bed(B, o, D, col) {
    const w = D.w, kid = D.kid, L = LX(D), lv = L.lv, wood = kid && lv < 3 ? WOOD : L.wood;
    const mh = lv >= 3 ? 8 : 6, mz = 9 + mh;
    B.box(.04, .12, 0, w - .08, 1.82, 9, wood, lv >= 3 ? [goldLine('front', .04, 1.94, w - .04, 1.94, 4, 5.5, L.trim)] : []);
    B.box(.08, .16, 9, w - .16, 1.72, mh, '#fffaf2');
    B.box(.06, .8, mz, w - .12, 1.12, 4, col, [B.rect('top', .06, .9, w - .06, 1.0, mz + 4, mz + 4, shade(col, .35), { s: 0 }), ...(lv >= 3 ? [goldLine('top', .06, 1.78, w - .06, 1.86, mz + 4, mz + 4, L.trim)] : [])]);
    for (let i = 0; i < w; i++) { B.box(.14 + i, .2, mz, .72, .34, lv >= 2 ? 7 : 6, '#fff'); if (lv >= 2) B.box(.26 + i, .56, mz, .48, .18, 6, lv >= 4 ? GOLD : shade(col, .25)); }
    const p4 = lv >= 4 && !kid;
    const hx = p4 ? .1 : 0, hw = p4 ? w - .2 : w;
    if (kid) B.box(0, 0, 0, w, .12, 40, col, [B.rect('front', .3, .12, w - .3, .12, 22, 34, '#fff', { a: .8 }), ...(lv >= 3 ? [goldLine('front', 0, .12, w, .12, 38, 40, GOLD)] : [])]);
    else if (lv >= 3) B.box(hx, 0, 0, hw, .14, lv >= 4 ? 56 : 46, lv >= 4 ? shade(col, -.15) : col, [tufts('front', hx + .1, hx + hw - .1, .14, 22, lv >= 4 ? 52 : 42, w * 3, shade(col, -.45)), goldLine('front', hx, .14, hx + hw, .14, lv >= 4 ? 53 : 43, lv >= 4 ? 56 : 46, L.trim)]);
    else if (lv >= 2) B.box(0, 0, 0, w, .12, 38, wood, [B.rect('front', .12, .12, w - .12, .12, 20, 34, shade(wood, .15))]);
    else B.box(0, 0, 0, w, .12, 34, wood);
    B.box(hx, 1.88, 0, hw, .12, lv >= 3 ? 20 : 16, wood, lv >= 3 ? [goldLine('front', hx, 2, hx + hw, 2, 16, 18, L.trim)] : []);
    if (p4) {
      for (const [u, v] of [[0, 0], [w - .1, 0], [0, 1.88], [w - .1, 1.88]]) { B.box(u, v, 0, .1, .12, 92, wood, [goldLine('front', u, v + .12, u + .1, v + .12, 60, 63, GOLD), goldLine('front', u, v + .12, u + .1, v + .12, 30, 33, GOLD)]); B.ball(u + .05, v + .06, 92, .07, GOLD); }
      B.custom(0, 0, w, 2, 84, 96, (c, P) => {
        const a = P(0, 0, 92), b = P(w, 0, 92), d = P(w, 2, 92), e = P(0, 2, 92);
        c.save(); c.globalAlpha = .9; poly(c, [a, b, d, e], shade(col, .1)); c.restore();
        c.fillStyle = shade(col, -.1); c.strokeStyle = OUT; c.lineWidth = 1;
        for (const [p0, p1] of [[e, d], [b, d]]) { c.beginPath(); c.moveTo(...p0); const n = 4; for (let i = 1; i <= n; i++) { const x = p0[0] + (p1[0] - p0[0]) * i / n, y = p0[1] + (p1[1] - p0[1]) * i / n; const mx = p0[0] + (p1[0] - p0[0]) * (i - .5) / n, my = p0[1] + (p1[1] - p0[1]) * (i - .5) / n; c.quadraticCurveTo(mx, my + 10, x, y); } c.lineTo(...p0); c.fill(); c.stroke(); }
        poly(c, [a, b, d, e], null, GOLD, 2);
      });
    }
  },
  nightstand(B, o, D, col) {
    const L = LX(D);
    B.box(.15, .15, 0, .7, .7, 22, col, [B.rect('front', .22, .85, .78, .85, 9, 17, shade(col, -.15)), ...(L.lv >= 3 ? [B.rect('front', .45, .85, .55, .85, 12, 14, L.trim), goldLine('front', .15, .85, .85, .85, 20, 22, L.trim)] : [])]);
    B.cyl(.5, .45, 22, .1, 4, L.lv >= 3 ? L.trim : '#f6d04d'); B.cyl(.5, .45, 26, .03, 8, L.metal); B.cyl(.5, .45, 34, .14, 9, '#fff2c4', { top: .08 });
  },
  wardrobe(B, o, D, col) {
    const L = LX(D), lv = L.lv, h = lv >= 3 ? 68 : 72, k = lv >= 3 ? L.trim : '#f6d04d';
    B.box(.05, .22, 0, .9, .72, h, col, [B.rect('front', .5, .94, .5, .94, 4, h - 4, OUT, { lw: 1 }),
      ...(lv >= 3 ? [B.rect('front', .1, .94, .45, .94, 8, h - 8, shade(col, .12), { lw: .8 }), B.rect('front', .55, .94, .9, .94, 8, h - 8, shade(col, .12), { lw: .8 })] : []),
      { f: 'front', pts: [[.43, .94, 34], [.46, .94, 34], [.46, .94, 44], [.43, .94, 44]], c: k }, { f: 'front', pts: [[.54, .94, 34], [.57, .94, 34], [.57, .94, 44], [.54, .94, 44]], c: k }]);
    if (lv >= 3) B.box(0, .18, h, 1, .8, 6, shade(col, -.1), [goldLine('front', 0, .98, 1, .98, h + 2, h + 4, L.trim)]);
  },
  dresser(B, o, D, col) {
    B.box(.08, .3, 0, .84, .6, 26, col, [B.rect('front', .14, .9, .86, .9, 15, 16, OUT), B.rect('front', .14, .9, .86, .9, 6, 7, OUT)]);
    B.box(.22, .33, 26, .56, .07, 40, WOOD, [B.rect('front', .27, .4, .73, .4, 30, 62, GLASS), { f: 'front', pts: [[.3, .4, 52], [.38, .4, 60], [.4, .4, 56], [.33, .4, 48]], c: '#fff', s: 0, a: .7 }]);
  },
  fridge(B, o, D, col) {
    const L = LX(D);
    if (L.lv >= 3) {
      B.box(.06, .12, 0, .88, .8, 72, col, [B.rect('front', .5, .92, .5, .92, 22, 70, OUT, { lw: 1 }), B.rect('front', .06, .92, .94, .92, 20, 21, OUT),
        B.rect('front', .42, .92, .46, .92, 34, 62, L.metal), B.rect('front', .54, .92, .58, .92, 34, 62, L.metal), B.rect('front', .3, .92, .7, .92, 8, 10, L.metal),
        B.rect('front', .14, .92, .38, .92, 44, 58, '#3b4656')]);
      return;
    }
    B.box(.1, .15, 0, .8, .75, 66, col, [B.rect('front', .1, .9, .9, .9, 44, 45, OUT), B.rect('front', .74, .9, .8, .9, 48, 60, METAL), B.rect('front', .74, .9, .8, .9, 26, 40, METAL),
      { f: 'front', pts: [[.2, .9, 30], [.32, .9, 30], [.32, .9, 40], [.2, .9, 40]], c: '#ffd166' }, { f: 'front', pts: [[.36, .9, 32], [.46, .9, 32], [.46, .9, 38], [.36, .9, 38]], c: '#ff7eb6' }]);
  },
  stove(B, o, D, col) {
    const on = o.on, burn = on ? '#ff5a2a' : '#4a4a58', L = LX(D);
    B.box(.05, .08, 0, .9, .86, 24, col, [B.rect('front', .18, .94, .82, .94, 5, 17, on ? '#ffb36b' : '#2f2f3a'), B.rect('front', .2, .94, .8, .94, 19, 21, L.metal),
      ...(L.lv >= 3 ? [.2, .35, .65, .8].map(u => ({ f: 'front', fn: (c, P) => { const [x, y] = P(u, .94, 22.5); c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fillStyle = L.trim; c.fill(); } })) : []),
      ...[[.3, .3], [.7, .3], [.3, .68], [.7, .68]].map(([u, v]) => ({ f: 'top', fn: (c, P) => { const [x, y] = P(u, v, 24); c.beginPath(); c.ellipse(x, y, 7, 3.6, 0, 0, 7); c.fillStyle = burn; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } }))]);
    B.box(.05, .02, 24, .9, .1, 12, col);
    if (L.lv >= 3) { B.box(.12, .02, 58, .76, .3, 8, L.lv >= 4 ? col : L.metal, L.lv >= 4 ? [goldLine('front', .12, .32, .88, .32, 58, 60, GOLD)] : []); B.box(.36, .02, 66, .28, .14, 14, L.lv >= 4 ? col : L.metal); }
    if (on) B.cyl(.32, .35, 24, .17, 12, '#9aa3b2', { cap: '#d97b4a' });
  },
  counter(B, o, D, col) {
    const L = LX(D), lux = L.lv >= 3;
    B.box(.02, .06, 0, .96, .88, 21, col, [B.rect('front', .5, .94, .5, .94, 3, 18, OUT, { lw: 1 }), B.rect('front', .38, .94, .44, .94, 13, 16, lux ? L.trim : METAL), B.rect('front', .56, .94, .62, .94, 13, 16, lux ? L.trim : METAL)]);
    B.box(0, .02, 21, 1, .96, 3, lux ? '#f6f3ee' : '#ece6da', lux ? [marble('top', 0, .02, 1, .98, 24)] : []);
  },
  sink(B, o, D, col) {
    DRAW.counter(B, o, D, col);
    B.box(.2, .25, 24, .6, .55, .8, METAL); B.box(.24, .29, 24.8, .52, .47, .2, '#a9c4cf', [], { noStroke: true });   // vasken: stålkant och blå botten
    B.box(.46, .1, 24, .08, .1, 14, METAL); B.box(.46, .18, 34, .08, .16, 3, METAL);
  },
  coffee(B, o, D, col) {
    const L = LX(D);
    DRAW.counter(B, o, D, L.lv >= 3 ? '#2e3a4a' : '#f4f1ea');
    if (L.lv >= 3) {
      B.box(.24, .18, 24, .52, .4, 22, col, [B.rect('front', .3, .58, .7, .58, 34, 42, '#2e2e36'), B.rect('front', .24, .58, .76, .58, 44, 46, '#8f2f2f', { s: 0 })]);
      B.box(.42, .58, 32, .16, .06, 4, '#2e2e36'); B.cyl(.36, .7, 24, .06, 5, '#fff'); B.cyl(.64, .7, 24, .06, 5, '#fff');
      return;
    }
    B.box(.28, .22, 24, .44, .36, 20, col, [B.rect('front', .36, .58, .64, .58, 28, 38, DARK)]);
    B.cyl(.5, .52, 24, .08, 8, '#fff');
  },
  table(B, o, D, col) {
    const w = D.w, L = LX(D);
    if (L.lv >= 3) {
      for (let i = 0; i < w; i++) { B.cyl(.5 + i, .5, 0, .2, 3, L.metal); B.cyl(.5 + i, .5, 3, .06, 14, L.metal); }
      B.box(.04, .04, 17, w - .08, .92, 4, col, [marble('top', .04, .04, w - .04, .96, 21), goldLine('front', .04, .96, w - .04, .96, 17, 18.5, L.trim)]);
      if (L.lv >= 4) { B.cyl(w / 2, .5, 21, .07, 10, '#bfe8f7', { cap: '#9fd3e6' }); B.ball(w / 2 - .06, .5, 31, .06, '#ff7eb6'); B.ball(w / 2 + .06, .45, 30, .05, '#f6d04d'); B.ball(w / 2, .56, 32, .05, '#e2553f'); }
      return;
    }
    legs4(B, w, 1, 17, shade(col, -.15), .1, .07);
    B.box(.04, .04, 17, w - .08, .92, 4, col);
  },
  chair(B, o, D, col) {
    const L = LX(D);
    if (L.lv >= 3) {
      legs4(B, 1, 1, 12, L.lv >= 4 ? GOLD : L.wood, .2, .06);
      B.box(.18, .2, 12, .64, .62, 6, col, [B.rect('top', .24, .3, .76, .76, 18, 18, shade(col, .2), { s: 0 })]);
      B.box(.18, .12, 12, .64, .08, 34, col, [tufts('back', .24, .76, .12, 20, 42, 2, shade(col, -.4)), goldLine('back', .18, .12, .82, .12, 43, 46, L.trim)]);
      return;
    }
    legs4(B, 1, 1, 12, shade(col, -.2), .2, .06);
    B.box(.18, .2, 12, .64, .62, 4, col);
    B.box(.18, .12, 12, .64, .08, 26, col, [B.rect('back', .26, .12, .74, .12, 24, 32, shade(col, .25), { s: 0 })]);
  },
  toilet(B, o, D, col) {
    const L = LX(D), lux = L.lv >= 3;
    B.box(.34, .38, 0, .32, .38, 12, '#fff');
    B.cyl(.5, .58, 12, .26, 5, lux ? col : '#fff', { cap: lux ? shade(col, .2) : '#e8f4f8', deco: (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx * .6, ry * .6, 0, 0, 7); c.fillStyle = '#9fd3e6'; c.fill(); if (lux) { c.strokeStyle = L.trim; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, rx * .85, ry * .85, 0, 0, 7); c.stroke(); } } });
    B.box(.22, .06, 0, .56, .24, 32, lux ? '#fff' : col, [B.rect('front', .44, .3, .56, .3, 26, 28, lux ? L.trim : METAL), ...(lux ? [goldLine('front', .22, .3, .78, .3, 30, 32, L.trim)] : [])]);
  },
  shower(B, o, D, col) {
    const L = LX(D), lux = L.lv >= 3;
    B.box(.04, .04, 0, .92, .92, 4, lux ? '#e8e2d6' : '#fff');
    B.box(.04, .02, 4, .92, .06, 74, col, lux ? [marble('front', .04, .08, .96, .08, 40)] : []);
    B.box(.02, .04, 4, .06, .92, 74, col);
    if (lux) { B.box(.4, .1, 66, .2, .3, 3, L.metal); B.cyl(.5, .45, 60, .2, 3, L.metal); B.box(.7, .08, 30, .12, .04, 6, L.metal); }
    else { B.box(.4, .1, 62, .2, .1, 4, METAL); B.cyl(.5, .3, 58, .1, 4, METAL); }
    if (o.on) B.custom(.3, .25, .4, .5, 10, 58, (c, P) => { c.strokeStyle = 'rgba(160,220,255,.8)'; c.lineWidth = 1.5; const t = R.time * 6; for (let i = 0; i < (lux ? 16 : 9); i++) { const u = .3 + (i % 4) * .13, v = .3 + Math.floor(i / 4) * .12, z = 56 - ((t * 20 + i * 7) % 48); const [x, y] = P(u, v, z); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 5); c.stroke(); } });
    B.box(.96, .04, 4, .04, .92, 70, GLASS, [], { alpha: .35 });
    B.box(.04, .94, 4, .92, .04, 70, GLASS, lux ? [goldLine('front', .04, .98, .96, .98, 72, 74, L.trim)] : [], { alpha: .35 });
  },
  tub(B, o, D, col) {
    const L = LX(D), z = L.lv >= 4 ? 7 : 0;
    if (z) for (const [u, v] of [[.14, .16], [.86, .16], [.14, 1.84], [.86, 1.84]]) B.ball(u, v, 0, .07, GOLD);
    B.box(.05, .05, z, .9, 1.9, 6, col);
    B.box(.05, .05, z + 6, .1, 1.9, 16, col); B.box(.85, .05, z + 6, .1, 1.9, 16, col);
    B.box(.15, .05, z + 6, .7, .1, 16, col); B.box(.15, 1.85, z + 6, .7, .1, 16, col, z ? [goldLine('front', .15, 1.95, .85, 1.95, z + 19, z + 21, GOLD)] : []);
    B.custom(.15, .15, .7, 1.7, z + 14, z + 15, (c, P) => { poly(c, [P(.15, .15, z + 15), P(.85, .15, z + 15), P(.85, 1.85, z + 15), P(.15, 1.85, z + 15)], o.on ? '#cdeefc' : '#e8f4f8', null); if (o.on) { c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const [x, y] = P(.25 + (i % 3) * .25, .4 + Math.floor(i / 3) * .5, z + 18); c.beginPath(); c.arc(x, y, 5 + (i % 2) * 2, 0, 7); c.fill(); } } });
    B.box(.42, .08, z + 22, .16, .1, 8, L.metal);
    if (z) B.box(.47, .08, z + 30, .06, .1, 8, GOLD);
  },
  basin(B, o, D, col) {
    const L = LX(D), lux = L.lv >= 3;
    if (lux) B.box(.2, .15, 0, .6, .5, 20, '#2e2e36', [B.rect('front', .3, .65, .7, .65, 6, 14, shade('#2e2e36', .2)), B.rect('front', .46, .65, .54, .65, 9, 11, L.trim)]);
    else B.cyl(.5, .4, 0, .1, 20, '#fff');
    B.box(.2, .15, 20, .6, .5, 6, col, [B.rect('top', .3, .25, .7, .55, 26, 26, '#a9c4cf', { s: 0 }), ...(lux ? [marble('front', .2, .65, .8, .65, 23)] : [])]);
    B.box(.45, .15, 26, .1, .1, 8, L.metal);
    B.box(.22, .02, 34, .56, .06, 30, lux ? L.trim : WOOD, [B.rect('front', .26, .08, .74, .08, 37, 61, GLASS)]);
  },
  sofa(B, o, D, col) {
    const w = D.w, L = LX(D), lv = L.lv, lz = lv >= 3 ? 5 : 0;
    if (lz) for (const [u, v] of [[.06, .2], [w - .13, .2], [.06, .86], [w - .13, .86]]) B.box(u, v, 0, .07, .07, lz, lv >= 4 ? GOLD : L.wood);
    B.box(.02, .16, lz, w - .04, .8, 12, shade(col, -.1), lv >= 4 ? [{ f: 'front', fn: (c, P) => { c.fillStyle = GOLD; for (let i = 0; i < w * 8; i++) { const [x, y] = P(.06 + i * (w - .12) / (w * 8 - 1), .96, lz + 10); c.beginPath(); c.arc(x, y, 1.2, 0, 7); c.fill(); } } }] : []);
    for (let i = 0; i < w; i++) B.box(.12 + i, .32, lz + 12, i === w - 1 ? .76 : .88, .6, 7, col, [B.rect('top', .2 + i, .4, .8 + i, .42, lz + 19, lz + 19, shade(col, .3), { s: 0, a: .6 })]);
    B.box(.02, .08, lz, w - .04, .24, lv >= 4 ? 34 : 32, col, lv >= 3 ? [tufts('front', .14, w - .14, .32, lz + 16, lz + (lv >= 4 ? 32 : 30), w * 3, shade(col, -.45))] : []);
    const ah = lv >= 4 ? 28 : 22;
    B.box(0, .16, lz, .14, .8, ah, shade(col, -.05)); B.box(w - .14, .16, lz, .14, .8, ah, shade(col, -.05));
    if (lv >= 4) { B.cyl(.07, .56, lz + ah, .1, 3, shade(col, .05)); B.cyl(w - .07, .56, lz + ah, .1, 3, shade(col, .05)); }
    if (lv >= 3 && w > 1) { B.box(.2, .34, lz + 19, .1, .3, 9, lv >= 4 ? GOLD : shade(col, .45)); B.box(w - .3, .34, lz + 19, .1, .3, 9, lv >= 4 ? GOLD : shade(col, .45)); }
  },
  armchair(B, o, D, col) { DRAW.sofa(B, o, { ...D, w: 1 }, col); },
  bench(B, o, D, col) {
    const w = D.w; legs4(B, w, 1, 12, DARK, .1, .07);
    B.box(.05, .3, 12, w - .1, .6, 4, col, [B.rect('top', .05, .5, w - .05, .5, 16, 16, OUT, { lw: 1 }), B.rect('top', .05, .7, w - .05, .7, 16, 16, OUT, { lw: 1 })]);
    B.box(.05, .18, 16, w - .1, .08, 18, col);
  },
  tv(B, o, D, col) {
    const L = LX(D), lv = L.lv, on = o.on && G.power;
    const stand = lv >= 3 ? L.wood : WOOD;
    B.box(.08, .2, 0, .84, .55, 18, stand, [B.rect('front', .5, .75, .5, .75, 2, 16, OUT, { lw: 1 }), ...(lv >= 3 ? [goldLine('front', .08, .75, .92, .75, 16, 18, L.trim)] : [])]);
    if (lv >= 4) { B.box(.1, .62, 18, .12, .1, 10, '#2e2e36'); B.box(.78, .62, 18, .12, .1, 10, '#2e2e36'); }
    B.box(.45, .45, 18, .1, .06, 6, DARK);
    const z1 = lv >= 3 ? 22 : 22, h = lv >= 3 ? 46 : 36, sh = lv >= 3 ? .08 : .07;
    B.box(.02, .42, z1, .96, .08, h, lv >= 4 ? '#1a1a22' : DARK, [{ f: 'front', fn: (c, P) => {
      const a = [P(sh, .5, z1 + 3), P(1 - sh, .5, z1 + 3), P(1 - sh, .5, z1 + h - 3), P(sh, .5, z1 + h - 3)];
      const tt = Math.floor(R.time * 1.5) % 4;
      poly(c, a, on ? ['#5fb4ff', '#ff9f6b', '#7ee09a', '#c68bff'][tt] : '#232330', null);
      if (on) { c.save(); c.globalAlpha = .5; poly(c, [P(.15, .5, z1 + 7), P(.45, .5, z1 + 7), P(.45, .5, z1 + h * .6), P(.15, .5, z1 + h * .6)], '#fff', null); c.restore(); }
      if (lv >= 4) poly(c, [P(.02, .5, z1), P(.98, .5, z1), P(.98, .5, z1 + h), P(.02, .5, z1 + h)], null, GOLD, 2);
    } }, { f: 'back', fn: () => { } }]);
  },
  stereo(B, o, D, col) {
    const L = LX(D), big = L.lv >= 3;
    B.box(.15, .2, 0, .7, .55, big ? 40 : 26, col, [{ f: 'front', fn: (c, P) => { for (const u of [.32, .68]) for (const zz of big ? [12, 28] : [13]) { const [x, y] = P(u, .75, zz); c.beginPath(); c.ellipse(x, y, 6, 6, 0, 0, 7); c.fillStyle = '#222'; c.fill(); c.beginPath(); c.ellipse(x, y, 2.4, 2.4, 0, 0, 7); c.fillStyle = big ? L.trim : '#777'; c.fill(); } } }]);
    const z = big ? 40 : 26;
    B.box(.2, .3, z, .6, .4, 8, big ? L.metal : DARK, [B.rect('top', .3, .4, .5, .6, z + 8, z + 8, o.on ? '#7ee09a' : '#555', { s: 0 })]);
  },
  bookshelf(B, o, D, col) {
    const L = LX(D), books = [];
    for (let s = 0; s < 4; s++) { let u = .12; let i = 0; while (u < .84) { const bw = .05 + hash(o.id * 7 + s, i) * .05, bh = 10 + hash(i, o.id + s) * 5; books.push(B.rect('front', u, .86, Math.min(.88, u + bw), .86, 4 + s * 17, 4 + s * 17 + bh, (L.lv >= 3 ? ['#7a1f3d', '#1f3a5a', '#2f5a4a', '#6b3f26', '#3a1f3a', '#c98a3f'] : ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#a05bd6', '#ff7eb6', '#f4f1ea'])[Math.floor(hash(s * 13 + i, o.id) * (L.lv >= 3 ? 6 : 7))], { lw: .7 })); u += bw + .01; i++; } }
    B.box(.05, .16, 0, .9, .7, 72, col, [B.rect('front', .1, .86, .9, .86, 3, 70, shade(col, -.35)), ...books, ...[20, 37, 54].map(z => B.rect('front', .1, .86, .9, .86, z, z + 1.5, L.lv >= 3 ? L.trim : col, { s: 0 }))]);
    if (L.lv >= 3) B.box(0, .12, 72, 1, .78, 6, shade(col, -.1), [goldLine('front', 0, .9, 1, .9, 74, 76, L.trim)]);
  },
  coffeetable(B, o, D, col) {
    const L = LX(D);
    if (L.lv >= 3) { legs4(B, 1, 1, 10, L.trim, .14, .05); B.box(.08, .08, 10, .84, .84, 3, col, [], { alpha: .55 }); B.box(.3, .3, 13, .2, .14, 6, '#2e2e36'); B.ball(.62, .6, 13, .06, '#ff7eb6'); return; }
    legs4(B, 1, 1, 10, shade(col, -.2), .14, .07); B.box(.08, .08, 10, .84, .84, 4, col); B.box(.3, .3, 14, .2, .14, 3, '#e2553f');
  },
  aquarium(B, o, D, col) {
    B.box(.08, .2, 0, .84, .6, 24, DARK);
    B.box(.08, .2, 24, .84, .6, 28, col, [{ f: 'front', fn: (c, P) => {
      for (let i = 0; i < 3; i++) { const u = .2 + ((R.time * .15 + i * .3) % .6), z = 32 + i * 6; const [x, y] = P(u, .8, z); c.fillStyle = ['#ff8a3d', '#f6d04d', '#ff6fae'][i]; c.beginPath(); c.ellipse(x, y, 4, 2.6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x - 7, y - 3); c.lineTo(x - 7, y + 3); c.fill(); }
      const [bx, by] = P(.75, .8, 30); c.fillStyle = '#3f9f5f'; c.fillRect(bx - 1, by - 14, 2.5, 14);
    } }], { alpha: .75 });
    B.box(.06, .18, 52, .88, .64, 4, DARK);
  },
  desk(B, o, D, col) {
    const L = LX(D), on = o.on && G.power;
    B.box(.02, .1, 0, .08, .7, 22, shade(col, -.1)); B.box(.9, .1, 0, .08, .7, 22, shade(col, -.1));
    B.box(.02, .1, 22, .96, .72, 3, col, L.lv >= 3 ? [{ f: 'front', fn: (c, P) => { const g = c.createLinearGradient(...P(.02, .82, 23), ...P(.98, .82, 23)); g.addColorStop(0, '#ff5fd2'); g.addColorStop(.5, '#5fc8ff'); g.addColorStop(1, '#7eff9a'); c.strokeStyle = on ? g : '#444'; c.lineWidth = 2; c.beginPath(); c.moveTo(...P(.04, .82, 23.5)); c.lineTo(...P(.96, .82, 23.5)); c.stroke(); } }] : []);
    if (L.lv >= 3) {
      for (const u of [.08, .52]) { B.box(u, .18, 25, .4, .06, 22, DARK, [B.rect('front', u + .03, .24, u + .37, .24, 28, 44, on ? (u < .3 ? '#6fc3ff' : '#c68bff') : '#2a2a36', { s: 0 })]); }
      B.box(.3, .5, 25, .4, .14, 2, '#2e2e36'); B.box(.86, .14, 0, .1, .4, 34, '#2e2e36', [B.rect('front', .86, .54, .96, .54, 6, 30, on ? '#ff5fd2' : '#444', { s: 0, a: .7 })]);
    } else {
      B.box(.28, .18, 25, .44, .06, 24, DARK, [B.rect('front', .31, .24, .69, .24, 28, 46, on ? '#6fc3ff' : '#2a2a36', { s: 0 })]);
      B.box(.46, .24, 25, .08, .08, 3, DARK);
      B.box(.3, .5, 25, .4, .14, 2, '#ddd');
    }
    B.box(.3, 1.02, 0, .4, .34, 14, L.lv >= 3 ? '#2e2e36' : DARK);
  },
  easel(B, o, D, col) {
    const EW = LX(D).wood; B.box(.24, .5, 0, .05, .06, 56, EW); B.box(.71, .5, 0, .05, .06, 56, EW); B.box(.47, .3, 0, .06, .06, 50, EW);
    B.box(.22, .56, 18, .56, .06, 3, EW);
    const p = clamp((o.prog || 0) / 100, 0, 1);
    B.box(.22, .56, 21, .56, .04, 34, '#fffdf7', [{ f: 'front', fn: (c, P) => {
      if (p <= 0) return;
      const cols = ['#3fa7d6', '#5fbf6f', '#f6d04d', '#e2553f', '#a05bd6'];
      for (let i = 0; i < Math.ceil(p * 6); i++) { const [x, y] = P(.3 + hash(o.id, i) * .4, .6, 25 + hash(i, o.id) * 26); c.fillStyle = cols[i % 5]; c.beginPath(); c.ellipse(x, y, 5, 4, i, 0, 7); c.fill(); }
    } }]);
  },
  guitar(B, o, D, col) {
    B.box(.3, .3, 0, .4, .4, 4, DARK); B.box(.47, .35, 4, .06, .06, 16, DARK);
    if (G.sims.some(s => s.cur && s.cur.obj === o.id && s.anim === 'guitar')) return;
    B.custom(.3, .4, .4, .2, 4, 60, (c, P) => {
      const [x, y] = P(.5, .5, 4);
      c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = 1.3;
      c.beginPath(); c.ellipse(x, y - 14, 10, 12, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x, y - 30, 8, 9, 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#5a3a20'; c.fillRect(x - 2, y - 58, 4, 26); c.strokeRect(x - 2, y - 58, 4, 26); c.fillStyle = '#222'; c.beginPath(); c.arc(x, y - 18, 3.5, 0, 7); c.fill();
    });
  },
  piano(B, o, D, col) {
    B.box(.05, .08, 0, 1.9, .55, 44, col, [B.rect('front', .2, .63, 1.8, .63, 30, 31, shade(col, .3), { s: 0 })]);
    B.box(.1, .55, 24, 1.8, .22, 5, col, [B.rect('top', .14, .6, 1.86, .74, 29, 29, '#fff'), ...Array.from({ length: 14 }, (_, i) => B.rect('top', .2 + i * .12, .6, .25 + i * .12, .68, 29.2, 29.2, i % 7 === 2 || i % 7 === 6 ? '#fff' : '#222', { s: 0 }))]);
    B.box(.2, .55, 0, .08, .2, 24, col); B.box(1.72, .55, 0, .08, .2, 24, col);
    B.box(.5, 1.12, 0, 1, .3, 15, col);
  },
  treadmill(B, o, D, col) {
    B.box(.12, .1, 0, .76, 1.8, 7, DARK, [{ f: 'top', fn: (c, P) => { c.strokeStyle = '#555'; c.lineWidth = 1; const off = (R.time * (o.on ? 2 : 0)) % .2; for (let v = .15 + off; v < 1.85; v += .2) { const a = P(.18, v, 7), b = P(.82, v, 7); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } } }]);
    const TM = LX(D).metal; B.box(.14, 1.78, 0, .06, .06, 40, TM); B.box(.8, 1.78, 0, .06, .06, 40, TM);
    B.box(.12, 1.72, 38, .76, .14, 8, col, [B.rect('top', .3, 1.75, .7, 1.83, 46, 46, o.on ? '#7ee09a' : '#333', { s: 0 })]);
  },
  chess(B, o, D, col) {
    legs4(B, 1, 1, 18, shade(col, -.2), .2, .07);
    B.box(.12, .12, 18, .76, .76, 4, col, [{ f: 'top', fn: (c, P) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) poly(c, [P(.2 + i * .15, .2 + j * .15, 22), P(.35 + i * .15, .2 + j * .15, 22), P(.35 + i * .15, .35 + j * .15, 22), P(.2 + i * .15, .35 + j * .15, 22)], '#3b2f4a', null); } }]);
    B.box(.25, .32, 22, .1, .1, 8, '#fff'); B.box(.62, .55, 22, .1, .1, 8, DARK);
    B.box(.3, 1.12, 0, .4, .3, 14, WOOD); B.box(.3, -.42, 0, .4, .3, 14, WOOD);
  },
  crib(B, o, D, col) {
    const L = LX(D), t3 = L.lv >= 3 ? GOLD : null;
    B.box(.1, .1, 0, .8, .8, 10, col);
    B.box(.14, .14, 10, .72, .72, 3, '#fff');
    B.box(.1, .1, 10, .8, .05, t3 ? 28 : 22, col); B.box(.1, .1, 10, .05, .8, 22, col);
    B.box(.85, .1, 10, .05, .8, 22, col, [{ f: 'right', fn: (c, P) => { c.strokeStyle = t3 || OUT; c.lineWidth = 1; for (let v = .2; v < .9; v += .12) { c.beginPath(); c.moveTo(...P(.9, v, 12)); c.lineTo(...P(.9, v, 30)); c.stroke(); } } }], { alpha: .9 });
    B.box(.1, .85, 10, .8, .05, 22, col, [{ f: 'front', fn: (c, P) => { c.strokeStyle = t3 || OUT; c.lineWidth = 1; for (let u = .2; u < .9; u += .12) { c.beginPath(); c.moveTo(...P(u, .9, 12)); c.lineTo(...P(u, .9, 30)); c.stroke(); } } }], { alpha: .9 });
    if (t3) { B.ball(.5, .12, 38, .07, GOLD); B.custom(.1, .1, .8, .1, 30, 60, (c, P) => { const [x, y] = P(.5, .12, 40); c.fillStyle = 'rgba(255,196,216,.7)'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 6); c.quadraticCurveTo(x - 24, y + 8, x - 22, y + 30); c.lineTo(x + 22, y + 30); c.quadraticCurveTo(x + 24, y + 8, x, y - 6); c.fill(); c.stroke(); }); }
  },
  toybox(B, o, D, col) {
    B.box(.15, .22, 0, .7, .56, 18, col, [B.rect('front', .3, .78, .7, .78, 6, 12, '#fff', { a: .6 })]);
    B.ball(.35, .45, 18, .1, '#e2553f'); B.box(.55, .4, 18, .18, .18, 9, '#3fa7d6');
  },
  plant(B, o, D, col) {
    const wilt = o.water != null && o.water < 25;
    B.cyl(.5, .5, 0, .2, 15, col);
    const g = wilt ? '#b5a24a' : '#4fae5c';
    B.ball(.5, .5, 14, .2, g, { squash: wilt ? .7 : 1 }); if (!wilt) { B.ball(.38, .45, 26, .13, shade(g, .1)); B.ball(.6, .55, 28, .12, shade(g, -.05)); }
  },
  lamp(B, o, D, col) {
    const L = LX(D);
    if (L.lv >= 4) {
      B.cyl(.5, .5, 0, .18, 4, GOLD); B.cyl(.5, .5, 4, .03, 44, GOLD);
      B.cyl(.5, .5, 48, .24, 6, col, { top: .2, cap: '#fff' }); B.cyl(.5, .5, 54, .18, 8, col, { top: .12, cap: '#fff' }); B.ball(.5, .5, 62, .07, GOLD);
      B.custom(.2, .2, .6, .6, 40, 50, (c, P) => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, [x, y] = P(.5 + Math.cos(a) * .22, .5 + Math.sin(a) * .22, 48); c.strokeStyle = 'rgba(200,230,255,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 6); c.stroke(); c.fillStyle = (i + Math.floor(R.time * 3)) % 3 ? '#e8f4ff' : '#fff'; c.beginPath(); c.arc(x, y + 7, 1.8, 0, 7); c.fill(); } });
      return;
    }
    B.cyl(.5, .5, 0, .16, 3, L.lv >= 3 ? L.trim : DARK); B.cyl(.5, .5, 3, .03, 52, L.lv >= 3 ? L.trim : METAL);
    B.cyl(.5, .5, 52, .22, 16, col, { top: .12, cap: shade(col, .4) });
  },
  painting(B, o, D, col) {
    const lux = LX(D).lv >= 4;
    B.box(.1, .0, lux ? 26 : 30, .8, .06, lux ? 40 : 32, lux ? GOLD : WOOD, [{ f: 'front', fn: (c, P) => {
      const z0 = lux ? 31 : 34, z1 = lux ? 61 : 58;
      poly(c, [P(.17, .06, z0), P(.83, .06, z0), P(.83, .06, z1), P(.17, .06, z1)], lux ? '#f2d9a8' : '#bfe0ff', null);
      if (lux) {
        poly(c, [P(.17, .06, z0), P(.17, .06, z0 + 14), P(.35, .06, z0 + 20), P(.55, .06, z0 + 12), P(.83, .06, z0 + 18), P(.83, .06, z0)], col, null);
        poly(c, [P(.17, .06, z0), P(.4, .06, z0 + 8), P(.83, .06, z0 + 4), P(.83, .06, z0)], shade(col, -.25), null);
        const [x, y] = P(.62, .06, z1 - 8); c.fillStyle = '#ff9f4a'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
        poly(c, [P(.1, .06, 26), P(.9, .06, 26), P(.9, .06, 66), P(.1, .06, 66)], null, '#b8860b', 1.5);
        poly(c, [P(.16, .06, z0 - 1), P(.84, .06, z0 - 1), P(.84, .06, z1 + 1), P(.16, .06, z1 + 1)], null, '#b8860b', 1);
        return;
      }
      poly(c, [P(.15, .06, 34), P(.4, .06, 48), P(.6, .06, 38), P(.85, .06, 50), P(.85, .06, 34)], col, null);
      const [x, y] = P(.7, .06, 53); c.fillStyle = '#ffd166'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill();
    } }]);
  },
  sculpture(B, o, D, col) { B.box(.25, .25, 0, .5, .5, 24, '#e8e2d6', [goldLine('front', .25, .75, .75, .75, 21, 24, GOLD), goldLine('right', .75, .25, .75, .75, 21, 24, GOLD)]); B.ball(.5, .5, 24, .2, col); B.ball(.5, .5, 42, .14, shade(col, .1)); B.ball(.52, .48, 55, .08, GOLD); },
  grave(B, o, D, col) {
    B.box(.2, .35, 0, .6, .3, 26, col, [{ f: 'front', fn: (c, P) => { const [x, y] = P(.5, .65, 16); c.fillStyle = '#6f6f7c'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.fillText('♥', x, y); } }]);
    B.ball(.5, .5, 18, .14, col); B.box(.15, .3, 0, .7, .45, 3, '#7fb069');
  },
  mailbox(B, o, D, col) {
    B.box(.45, .45, 0, .1, .1, 26, WOOD);
    B.box(.3, .3, 26, .4, .4, 14, col);
    if (G.bills.length) B.box(.7, .4, 32, .04, .06, 16, '#e2553f', [B.rect('right', .74, .4, .74, .55, 42, 48, '#e2553f')]);
  },
  tree(B, o, D, col) {
    const se = seasonOf()[0]; const leaf = se === 'host' ? '#e98a3f' : se === 'vinter' ? '#cfd8d6' : col;
    B.box(.42, .42, 0, .16, .16, 40, '#8a5a3b');
    if (se === 'vinter') { B.ball(.5, .5, 34, .3, '#9bb5a8'); B.ball(.5, .5, 52, .22, '#f4f8fa'); }
    else { B.ball(.5, .5, 30, .36, leaf); B.ball(.36, .42, 56, .22, shade(leaf, .12)); B.ball(.62, .58, 52, .2, shade(leaf, -.08)); }
  },
  pine(B, o, D, col) {
    B.box(.44, .44, 0, .12, .12, 12, '#8a5a3b');
    B.custom(.1, .1, .8, .8, 10, 100, (c, P) => {
      const [x, y] = P(.5, .5, 10); const snow = seasonOf()[0] === 'vinter';
      for (let i = 0; i < 3; i++) { const w = 26 - i * 6, by = y - i * 22, ty = by - 34; c.beginPath(); c.moveTo(x - w, by); c.lineTo(x, ty); c.lineTo(x + w, by); c.quadraticCurveTo(x, by + 8, x - w, by); c.fillStyle = shade(col, i * .07); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke(); if (snow) { c.beginPath(); c.moveTo(x - w * .4, ty + 14); c.lineTo(x, ty); c.lineTo(x + w * .4, ty + 14); c.fillStyle = '#fff'; c.fill(); } }
    });
  },
  bush(B, o, D, col) { const g = '#4fae5c'; B.ball(.34, .56, 0, .2, shade(g, -.1)); B.ball(.64, .5, 0, .2, shade(g, -.04)); B.ball(.48, .4, 7, .24, g); if (o.c > 0) for (let i = 0; i < 4; i++) B.ball(.32 + (i % 2) * .36, .38 + Math.floor(i / 2) * .3, 14 + i * 3, .05, col); },
  flowers(B, o, D, col) {
    B.box(.08, .08, 0, .84, .84, 4, '#8a5a3b');
    B.custom(.1, .1, .8, .8, 4, 18, (c, P) => { for (let i = 0; i < 9; i++) { const u = .2 + (i % 3) * .3, v = .2 + Math.floor(i / 3) * .3; const [x, y] = P(u, v, 4); c.strokeStyle = '#3f9f5f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 9); c.stroke(); c.fillStyle = i % 2 ? col : shade(col, .4); c.beginPath(); c.arc(x, y - 11, 3.4, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = .8; c.stroke(); } });
  },
  grill(B, o, D, col) {
    const L = LX(D);
    if (L.lv >= 3) {
      B.box(.04, .1, 0, .92, .8, 22, '#8a8a96', [B.rect('front', .1, .9, .9, .9, 4, 18, '#6f6f7c'), B.rect('front', .46, .9, .54, .9, 9, 12, L.metal)]);
      B.box(.02, .08, 22, .96, .84, 3, col, [{ f: 'top', fn: (c, P) => { c.strokeStyle = o.on ? '#ff7a3a' : '#555'; c.lineWidth = 1; for (let u = .2; u < .85; u += .1) { c.beginPath(); c.moveTo(...P(u, .2, 25)); c.lineTo(...P(u, .8, 25)); c.stroke(); } } }]);
      B.box(.06, .08, 25, .88, .1, 14, L.metal);
    } else {
      B.box(.3, .3, 0, .05, .05, 22, DARK); B.box(.65, .3, 0, .05, .05, 22, DARK); B.box(.47, .65, 0, .05, .05, 22, DARK);
      B.cyl(.5, .45, 20, .26, 8, col, { cap: '#333' });
    }
    if (o.on) B.custom(.4, .4, .2, .2, 30, 50, (c, P) => { const [x, y] = P(.5, .45, 30); c.fillStyle = 'rgba(200,200,200,.6)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + Math.sin(R.time * 3 + i) * 4, y - ((R.time * 20 + i * 8) % 24), 4, 0, 7); c.fill(); } });
  },
  swing(B, o, D, col) {
    B.box(.05, .45, 0, .06, .1, 62, col); B.box(1.89, .45, 0, .06, .1, 62, col);
    B.box(.05, .45, 62, 1.9, .1, 5, col);
    const busy = G.sims.some(s => s.cur && s.cur.obj === o.id && s.anim === 'swing');
    if (!busy) { B.box(.8, .42, 18, .4, .16, 3, '#3fa7d6'); B.box(.82, .48, 21, .02, .02, 41, DARK); B.box(1.16, .48, 21, .02, .02, 41, DARK); }
  },
  hedge(B, o, D, col) { B.box(.04, .2, 0, .92, .6, 24, col); B.ball(.25, .5, 18, .14, shade(col, .1)); B.ball(.7, .5, 18, .14, shade(col, .05)); },
  castle(B, o, D, col) {
    B.box(.18, .22, 0, .64, .56, 22, col, [{ f: 'front', fn: (c, P) => { poly(c, [P(.42, .78, 0), P(.58, .78, 0), P(.58, .78, 12), P(.5, .78, 16), P(.42, .78, 12)], '#6b3f26'); } }]);
    for (const [u, v] of [[.22, .26], [.78, .26], [.22, .74], [.78, .74]]) B.cyl(u, v, 0, .1, 32, shade(col, .1), { cap: shade(col, .2), deco: (c, x, y) => { c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x, y - 14); c.lineTo(x + 5, y); c.closePath(); c.fillStyle = D.cols[(o.c + 1) % D.cols.length]; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x, y - 22); c.stroke(); c.fillStyle = '#e2553f'; c.beginPath(); c.moveTo(x, y - 22); c.lineTo(x + 6, y - 20); c.lineTo(x, y - 18); c.fill(); } });
    B.ball(.4, .45, 22, .06, '#e2553f'); B.box(.5, .4, 22, .12, .12, 6, '#3fa7d6');
  },
  palm(B, o, D, col) {
    const wilt = o.water != null && o.water < 25;
    B.cyl(.5, .5, 0, .2, 18, col, { deco: (c, x, y, rx, ry) => { c.strokeStyle = GOLD; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + 6, rx, ry, 0, 0, Math.PI); c.stroke(); } });
    B.custom(.1, .1, .8, .8, 18, 90, (c, P) => {
      const [x, y] = P(.5, .5, 18), g = wilt ? '#b5a24a' : '#3f9f5f';
      c.strokeStyle = '#8a5a3b'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 4, y - 26, x + 1, y - 46); c.stroke();
      for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .55 + (wilt ? .3 : 0), L = 26; const ex = x + 1 + Math.cos(a) * L, ey = y - 46 + Math.sin(a) * L * .6 + (wilt ? 12 : 6); c.fillStyle = shade(g, (i % 2) * .1); c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 1, y - 46); c.quadraticCurveTo((x + ex) / 2 + Math.sin(a) * 6, (y - 46 + ey) / 2 - 10, ex, ey); c.quadraticCurveTo((x + ex) / 2, (y - 46 + ey) / 2 + 2, x + 1, y - 46); c.fill(); c.stroke(); }
    });
  },
  grand(B, o, D, col) {
    for (const [u, v] of [[.2, .3], [1.75, .3], [1.0, 1.5]]) B.box(u, v, 0, .08, .08, 22, col, [goldLine('front', u, v + .08, u + .08, v + .08, 2, 5, GOLD)]);
    B.custom(.05, .1, 1.9, 1.75, 22, 40, (c, P) => {
      const top = [P(.05, .15, 36), P(1.95, .15, 36), P(1.95, 1.0, 36), P(1.5, 1.85, 36), P(.05, 1.85, 36)], bot = top.map(([x, y]) => [x, y + 14]);
      c.beginPath(); c.moveTo(...bot[1]); c.lineTo(...bot[2]); c.lineTo(...bot[3]); c.lineTo(...bot[4]); c.lineTo(...top[4]); c.lineTo(...top[3]); c.lineTo(...top[2]); c.lineTo(...top[1]); c.closePath(); c.fillStyle = shade(col, -.05); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
      poly(c, top, shade(col, .12)); c.strokeStyle = GOLD; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...bot[4]); c.lineTo(...bot[3]); c.lineTo(...bot[2]); c.stroke();
      const lid = [P(.1, .2, 37), P(1.9, .2, 37), P(1.9, .95, 37)]; const up = [P(1.1, .25, 80)];
      poly(c, [lid[0], lid[1], lid[2], up[0]], shade(col, .2)); c.strokeStyle = GOLD; c.lineWidth = 1; c.beginPath(); c.moveTo(...P(1.5, .6, 37)); c.lineTo(...P(1.4, .5, 66)); c.stroke();
      c.save(); c.globalAlpha = .4; poly(c, [P(.4, .6, 36.2), P(1.4, .6, 36.2), P(1.4, 1.3, 36.2), P(.4, 1.3, 36.2)], '#f2d9a8', null); c.restore();
    });
    B.box(.15, 1.6, 22, 1.7, .25, 5, col, [B.rect('top', .2, 1.62, 1.8, 1.82, 27, 27, '#fff'), ...Array.from({ length: 16 }, (_, i) => B.rect('top', .25 + i * .1, 1.62, .29 + i * .1, 1.7, 27.2, 27.2, i % 7 === 2 || i % 7 === 6 ? '#fff' : '#222', { s: 0 }))]);
    B.box(.6, 2.1, 0, .8, .3, 14, col, [goldLine('front', .6, 2.4, 1.4, 2.4, 12, 14, GOLD)]);
  },
  fountain(B, o, D, col) {
    B.cyl(.5, .5, 0, .44, 10, col, { cap: '#7fc6e8', deco: (c, x, y, rx, ry) => { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; const t = R.time * 2; for (let i = 0; i < 2; i++) { const k = ((t + i * .5) % 1); c.beginPath(); c.ellipse(x, y, rx * (.3 + k * .6), ry * (.3 + k * .6), 0, 0, 7); c.stroke(); } } });
    B.cyl(.5, .5, 10, .08, 22, col); B.cyl(.5, .5, 32, .2, 5, col, { cap: '#7fc6e8' }); B.cyl(.5, .5, 37, .05, 10, col); B.ball(.5, .5, 47, .06, GOLD);
    B.custom(.1, .1, .8, .8, 10, 60, (c, P) => { const [x, y] = P(.5, .5, 50); c.strokeStyle = 'rgba(150,210,255,.85)'; c.lineWidth = 1.4; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + R.time, dx = Math.cos(a) * 16, dy = Math.sin(a) * 8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * .6, y - 8, x + dx, y + 24 + dy); c.stroke(); } });
  },
  rug(B, o, D, col) { B.custom(0, 0, D.w, D.d, 0, .5, c => paintRug(c, o, D.w, D.d, col, LX(D).lv)); }
};

// ---- golvlager --------------------------------------------------------------------------
function tilePts(x, y, z = 0) { return [iso(x, y, z), iso(x + 1, y, z), iso(x + 1, y + 1, z), iso(x, y + 1, z)]; }
function grassColor(x, y) {
  const se = seasonOf()[0];
  const base = se === 'vinter' ? '#e9f1f4' : se === 'host' ? '#a8b956' : se === 'sommar' ? '#7fc35e' : '#8fd26a';
  return shade(base, (hash(x, y) - .5) * .08);
}
function drawGround(c) {
  // stort område runt tomten
  const ex = 22;
  for (let y = -ex; y < H + ex; y++) for (let x = -ex; x < W + ex; x++) {
    const inside = x >= 0 && y >= 0 && x < W && y < H;
    if (inside) continue;
    if (y === 13 || y === 14) { poly(c, tilePts(x, y), '#5d5d6b', null); continue; }
    if (y === 12) { poly(c, tilePts(x, y), '#d4d2da', null); continue; }
    poly(c, tilePts(x, y), grassColor(x, y), null);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) drawTile(c, x, y);
  // vägmarkering
  c.strokeStyle = '#f4f1ea'; c.lineWidth = 2; c.setLineDash([10, 12]);
  c.beginPath(); const a = iso(-ex, 14), b = iso(W + ex, 14); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
  // tomtgräns
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.setLineDash([4, 6]);
  poly(c, [iso(0, 0), iso(W, 0), iso(W, LOT_H), iso(0, LOT_H)], null, 'rgba(255,255,255,.4)', 1.5); c.setLineDash([]);
}
function drawTile(c, x, y) {
  const f = y < LOT_H ? G.lot.floor[y][x] : y === SIDEWALK ? -2 : -3;
  const pts = tilePts(x, y);
  if (f === -1) { poly(c, pts, grassColor(x, y), null); if (hash(x * 3, y * 7) > .8) { const [sx, sy] = iso(x + .5, y + .5); c.strokeStyle = shade(grassColor(x, y), -.15); c.lineWidth = 1; c.beginPath(); c.moveTo(sx - 3, sy); c.lineTo(sx - 2, sy - 4); c.moveTo(sx + 2, sy + 1); c.lineTo(sx + 3, sy - 3); c.stroke(); } return; }
  if (f === -2) { poly(c, pts, '#d4d2da', 'rgba(0,0,0,.12)', 1); return; }
  if (f === -3) { poly(c, pts, '#5d5d6b', null); return; }
  const F = FLOORS[f] || FLOORS[0];
  let col = F.c[0];
  if (F.p === 'check') col = F.c[(x + y) % 2];
  if (F.p === 'tile') col = (x + y) % 2 ? F.c[0] : F.c[1];
  if (F.p === 'carpet') col = shade(F.c[0], (hash(x, y) - .5) * .05);
  poly(c, pts, col, null);
  if (F.p === 'plank') {
    c.strokeStyle = shade(F.c[1], -.12); c.lineWidth = 1;
    for (const t of [.33, .66]) { const a = iso(x, y + t), b = iso(x + 1, y + t); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    const off = hash(x, y) * .8 + .1, a = iso(x + off, y), b = iso(x + off, y + .33); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  }
  if (F.p === 'tile' || F.p === 'check') poly(c, pts, null, shade(F.c[1], -.18), .8);
}
function paintRug(c, o, w, d, col, lv) {
  const P = (u, v) => iso(o.x + u, o.y + v, .2);
  if (lv >= 3) { // rektangulär persisk matta med mönster och fransar
    const pts = (m) => [P(m, m), P(w - m, m), P(w - m, d - m), P(m, d - m)];
    poly(c, pts(.08), col); poly(c, pts(.2), null, '#e8c77a', 2.5); poly(c, pts(.32), shade(col, -.2), null); poly(c, pts(.5), null, '#efe6d6', 1.5);
    const [sx, sy] = P(w / 2, d / 2); c.beginPath(); c.moveTo(sx, sy - 10); c.lineTo(sx + 20, sy); c.lineTo(sx, sy + 10); c.lineTo(sx - 20, sy); c.closePath(); c.fillStyle = '#e8c77a'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
    c.strokeStyle = '#efe6d6'; c.lineWidth = 1; for (let i = 0; i <= 10; i++) { const a = P(.08 + (w - .16) * i / 10, d - .08), b = P(.08 + (w - .16) * i / 10, d + .02); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    return;
  }
  // rund matta: ellipsen läggs i världens rutor, så att den alltid ryms inom mattans yta (och inte går ut genom väggen)
  const el = k => { c.beginPath(); for (let i = 0; i <= 32; i++) { const t = i / 32 * Math.PI * 2, [px, py] = P(w / 2 + Math.cos(t) * w / 2 * k, d / 2 + Math.sin(t) * d / 2 * k); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); };
  el(.96); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
  el(.68); c.strokeStyle = shade(col, .45); c.lineWidth = 3; c.stroke();
  el(.32); c.fillStyle = shade(col, .25); c.fill();
}
function drawRugs(c) {
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || D.draw !== 'rug' || o.hidden || !onLv(o, LV)) continue;
    const col = D.cols[o.c % D.cols.length], [cx, cy] = objCenter(o), [w, d] = objDims(o);
    paintRug(c, o, w, d, col, LX(D).lv);
  }
  for (const p of G.puddles) { if ((p.lv | 0) !== LV) continue; const [sx, sy] = iso(p.x + .5, p.y + .5); c.beginPath(); c.ellipse(sx, sy, 16, 7, .1, 0, 7); c.fillStyle = 'rgba(240,220,90,.75)'; c.fill(); c.strokeStyle = 'rgba(180,160,40,.6)'; c.stroke(); }
}

// ---- väggar ------------------------------------------------------------------------------
function wallHeight(kind, x, y) {
  if (R.wallMode === 'upp') return WALL_H;
  if (R.wallMode === 'ned') return WALL_CUT;
  const far = kind === 'h' ? roomAt(x, y - 1) : roomAt(x - 1, y), near = kind === 'h' ? roomAt(x, y) : roomAt(x, y - 0 + 0);
  if (far > 0) return WALL_CUT;
  if (near === 0 && far === 0) return WALL_H * .5;
  return WALL_H;
}
function wallFaceColor(kind, x, y, w) {
  const near = kind === 'h' ? roomAt(x, y) : roomAt(x, y);
  if (near > 0) return PAINTS[w[1] % PAINTS.length];
  return { c: EXTERIOR[G.lot.ext % EXTERIOR.length], ext: 1 };
}
// tapetmönster på en vägg. s = 1 vita ränder, 2 blommor (70-tal), 3 strukturtapet, 4 mörkare ränder.
// Q(a, z) = punkt på väggen (a längs väggen, z höjd). Används hemma och i husen i stan.
function wallPattern(c, s, Q, a0, a1, z0, z1, col) {
  if (z1 - z0 < 10) return;
  c.save();
  if (s === 1 || s === 4) {
    c.globalAlpha = s === 1 ? .25 : .35; c.strokeStyle = s === 1 ? '#fff' : shade(col, -.3); c.lineWidth = s === 1 ? 3 : 2;
    for (let a = Math.ceil((a0 - .12) / .25) * .25 + .12; a < a1; a += .25) { if (a <= a0) continue; c.beginPath(); c.moveTo(...Q(a, z0)); c.lineTo(...Q(a, z1)); c.stroke(); }
  } else if (s === 2) {
    for (let a = Math.ceil(a0 / .34) * .34 + .1; a < a1 - .05; a += .34) for (let z = z0 + 6; z < z1 - 4; z += 13) {
      const k = Math.round(a / .34 + z / 13), [x, y] = Q(a + (Math.round(z / 13) % 2) * .17 - .08, z);
      c.globalAlpha = .55; c.fillStyle = k % 3 ? '#e07a3a' : '#a0522d'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.57) * 2.4, y + Math.sin(i * 1.57) * 2.4, 2.1, 0, 7); c.fill(); }
      c.globalAlpha = .7; c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(x, y, 1.4, 0, 7); c.fill();
    }
  } else if (s === 3) {
    c.globalAlpha = .14; c.strokeStyle = shade(col, -.35); c.lineWidth = 1;
    for (let z = z0 + 3; z < z1; z += 4) for (let a = a0 + .05; a < a1 - .05; a += .3) { const o = ((z * 7 + a * 13) % 1) * .12; c.beginPath(); c.moveTo(...Q(a + o, z)); c.lineTo(...Q(Math.min(a1, a + o + .12), z)); c.stroke(); }
  }
  c.restore();
}
function wallPrims(list) {
  const T = .06;
  const nightGlow = darkness() > .25;
  for (let y = 0; y < LOT_H + 1; y++) for (let x = 0; x < W; x++) {
    for (const kind of ['h', 'v']) {
      const w = kind === 'h' ? G.lot.hw[y] && G.lot.hw[y][x] : G.lot.vw[y] && G.lot.vw[y][x];
      if (!w) continue;
      const h = wallHeight(kind, x, y), P = wallFaceColor(kind, x, y, w), col = P.c;
      const seg = (a0, a1, z0, z1, extra) => {
        const box = kind === 'h' ? { x0: x + a0, x1: x + a1, y0: y - T, y1: y + T } : { x0: x - T, x1: x + T, y0: y + a0, y1: y + a1 };
        list.push({ ...box, z0, z1, ref: { k: 'wall', kind, x, y }, draw: c => {
          drawBox(c, box.x0, box.y0, z0, box.x1, box.y1, z1, col, { top: z1 >= WALL_H - 1 || h <= WALL_CUT ? '#f7f1e6' : shade(col, .1), right: kind === 'v' ? shade(col, -.08) : shade(col, -.25), left: kind === 'h' ? shade(col, -.02) : shade(col, -.25) });
          if (P.s && z1 - z0 > 20) wallPattern(c, P.s, (a, z) => kind === 'h' ? iso(x + a, y + T, z) : iso(x + T, y + a, z), a0, a1, z0 + 2, z1 - 2, col);
          if (P.ext && z1 - z0 > 20) { c.save(); c.globalAlpha = .12; c.strokeStyle = OUT; c.lineWidth = 1; for (let zz = z0 + 10; zz < z1; zz += 10) { const p0 = kind === 'h' ? iso(x + a0, y + T, zz) : iso(x + T, y + a0, zz), p1 = kind === 'h' ? iso(x + a1, y + T, zz) : iso(x + T, y + a1, zz); c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.stroke(); } c.restore(); }
          if (extra) extra(c);
        } });
      };
      if (w[0] === 2) { // dörr
        seg(0, .18, 0, h); seg(.82, 1, 0, h);
        if (h > 62) seg(.18, .82, 62, h);
        const open = G.sims.some(s => present(s) && simLv(s) === LV && Math.abs(s.x - (kind === 'h' ? x + .5 : x)) < 1 && Math.abs(s.y - (kind === 'h' ? y : y + .5)) < 1);
        const dc = '#c98d5a';
        if (h > 30) {
          if (!open) { const b = kind === 'h' ? { x0: x + .18, x1: x + .82, y0: y - .03, y1: y + .03 } : { x0: x - .03, x1: x + .03, y0: y + .18, y1: y + .82 }; list.push({ ...b, z0: 0, z1: 62, ref: { k: 'wall', kind, x, y }, draw: c => { drawBox(c, b.x0, b.y0, 0, b.x1, b.y1, 62, dc); const kp = kind === 'h' ? iso(x + .72, y + .03, 30) : iso(x + .03, y + .72, 30); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(kp[0], kp[1], 2.2, 0, 7); c.fill(); } }); }
          else { const b = kind === 'h' ? { x0: x + .18, x1: x + .24, y0: y, y1: y + .62 } : { x0: x, x1: x + .62, y0: y + .18, y1: y + .24 }; list.push({ ...b, z0: 0, z1: 62, ref: { k: 'wall', kind, x, y }, draw: c => drawBox(c, b.x0, b.y0, 0, b.x1, b.y1, 62, dc) }); }
        }
      } else if (w[0] === 3 && h > 60) { // fönster
        seg(0, 1, 0, h, c => {
          const glow = nightGlow && (roomAt(x, y) > 0 || (kind === 'h' ? roomAt(x, y - 1) : roomAt(x - 1, y)) > 0);
          const Q = (a, z) => kind === 'h' ? iso(x + a, y + T, z) : iso(x + T, y + a, z);
          poly(c, [Q(.15, 26), Q(.85, 26), Q(.85, 64), Q(.15, 64)], '#f7f1e6');
          poly(c, [Q(.2, 30), Q(.8, 30), Q(.8, 60), Q(.2, 60)], glow ? '#ffd98a' : skyColor());
          c.strokeStyle = '#f7f1e6'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(...Q(.5, 30)); c.lineTo(...Q(.5, 60)); c.moveTo(...Q(.2, 45)); c.lineTo(...Q(.8, 45)); c.stroke();
          if (!glow) { c.save(); c.globalAlpha = .45; poly(c, [Q(.24, 50), Q(.36, 58), Q(.4, 54), Q(.28, 46)], '#fff', null); c.restore(); }
          poly(c, [Q(.12, 24), Q(.88, 24), Q(.88, 26.5), Q(.12, 26.5)], '#e6dccb', OUT, 1);
        });
      } else seg(0, 1, 0, h);
    }
  }
}

// ---- figurer ---------------------------------------------------------------------------
// sitthöjd: möbler kan ha egen höjd (sz), annars 20 (vanlig stol)
function sitZ(s) { const o = s.cur && s.cur.obj != null && typeof objById === 'function' ? objById(s.cur.obj) : null; return (o && OBJ[o.t] && OBJ[o.t].sz) || 20; }
function simPrim(s, list) {
  if (!present(s)) return;
  const stair = s.ride && s.ride.stair;
  if (s.ride && !stair) return;
  const dl = simLv(s) - LV; if (dl && !(stair && dl === 1)) return;   // i trappan syns figuren även från våningen under
  const S = STAGES[s.stage].s;
  let z0 = stair ? (s.rideZ || 0) + dl * WALL_H : 0;
  if (s.pose === 'sit') z0 = sitZ(s); else if (s.pose === 'lie') z0 = s.stage === 'bebis' ? 13 : 16; else if (s.pose === 'bath') z0 = 6; else if (s.pose === 'run') z0 = 7; else if (s.pose === 'tramp') z0 = 12;
  const r = .15, [sx, sy] = iso(s.x + (s.gx || 0), s.y + (s.gy || 0), z0);
  const hgt = s.pose === 'lie' ? 16 : 64 * S;
  list.push({ x0: s.x - r, x1: s.x + r, y0: s.y - r, y1: s.y + r, z0, z1: z0 + hgt, sim: s, ref: { k: 'sim', id: s.id },
    seat: s.pose === 'sit' && s.cur && s.cur.obj != null ? s.cur.obj : null,
    sb: s.pose === 'lie' ? [sx - 34, sy - 26, sx + 34, sy + 16] : [sx - 18 * S, sy - 72 * S, sx + 18 * S, sy + (s.pose === 'sit' ? 22 : 4)],
    draw: c => { drawSim(c, s, sx, sy, S * (s.stage === 'bebis' ? 1.1 : 1)); if (G.weather === 'regn' && s.stage !== 'bebis' && !['sit', 'lie', 'bath', 'tramp'].includes(s.pose) && isOutdoors(s) && (!s.anim || s.anim === 'walk' || s.anim === 'talk' || s.anim === 'wave')) umbrella(c, s.x + (s.gx || 0), s.y + (s.gy || 0), CLOTHC[(s.look.cc ?? 5) % CLOTHC.length], 64 * S + 6); } });
}
function foodPrims(list) {
  for (const f of G.food) {
    if ((f.lv | 0) !== LV) continue;
    const o = f.on && objById(f.on); let cx = f.x + .5, cy = f.y + .5;
    if (o) [cx, cy] = objCenter(o);
    list.push({ x0: cx - .2, x1: cx + .2, y0: cy - .2, y1: cy + .2, z0: f.z, z1: f.z + 8, ref: { k: 'food', id: f.id }, draw: c => {
      const [x, y] = iso(cx, cy, f.z);
      if (f.pizza) { drawBox(c, cx - .22, cy - .22, f.z, cx + .22, cy + .22, f.z + 4, '#e9c08a'); c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillText('🍕', x, y - 6); }
      else { c.beginPath(); c.ellipse(x, y, 13, 6.5, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.ellipse(x, y - 2, 9, 4.5, 0, 0, 7); c.fillStyle = f.spoiled ? '#7a8a4a' : '#e98a3f'; c.fill(); c.fillStyle = f.spoiled ? '#556b2f' : '#5fbf6f'; c.beginPath(); c.arc(x + 3, y - 3, 2.4, 0, 7); c.fill(); }
      if (f.spoiled) { c.fillStyle = '#222'; for (let i = 0; i < 3; i++) { const a = R.time * 4 + i * 2; c.beginPath(); c.arc(x + Math.cos(a) * 12, y - 14 + Math.sin(a * 1.3) * 5, 1.4, 0, 7); c.fill(); } }
      if (f.n > 1) { c.font = 'bold 9px Nunito, sans-serif'; c.fillStyle = OUT; c.textAlign = 'center'; c.fillText('×' + f.n, x + 14, y - 6); }
    } });
  }
}
function neighborPrims(list) {
  const houses = [[-7, -2, 5, 4, '#e9a37a', '#a0462f'], [-7, 5, 5, 4, '#a7c7e7', '#3b4f8a'], [3, -8, 5, 4, '#c7e2b2', '#3f7a4a'], [11, -8, 5, 4, '#f4e1c1', '#8a4a3b'], [W + 2, -1, 4, 5, '#d9b9e8', '#5a3b7a']];
  for (const [x, y, w, d, wc, rc] of houses) {
    list.push({ x0: x, x1: x + w, y0: y, y1: y + d, z0: 0, z1: 120, ref: { k: 'deco' }, draw: c => {
      drawBox(c, x, y, 0, x + w, y + d, 64, wc);
      // tak
      const ridge = 108, mid = y + d / 2;
      poly(c, [iso(x, y + d, 64), iso(x + w, y + d, 64), iso(x + w, mid, ridge), iso(x, mid, ridge)], shade(rc, -.05));
      poly(c, [iso(x + w, y, 64), iso(x + w, y + d, 64), iso(x + w, mid, ridge)], shade(rc, -.25));
      const win = (a, z) => iso(x + a, y + d, z);
      for (const a of [.8, w - 1.4]) { poly(c, [win(a, 26), win(a + .6, 26), win(a + .6, 48), win(a, 48)], darkness() > .3 ? '#ffd98a' : '#bfe0ff'); }
      poly(c, [win(w / 2 - .3, 0), win(w / 2 + .3, 0), win(w / 2 + .3, 40), win(w / 2 - .3, 40)], shade(rc, -.1));
    } });
  }
  // träd runt om
  for (let i = 0; i < 14; i++) {
    const x = -4 + (i * 2.7) % 30, y = i < 7 ? -3 - (i % 3) : -1 - (i % 2) * 3; if (x > -1 && x < W && y > -1) continue;
    const fake = { id: -1000 - i, t: 'trad', x: x, y: y, r: 0, c: i % 2 };
    const B = Builder(fake); DRAW.tree(B, fake, OBJ.trad, OBJ.trad.cols[fake.c]); for (const p of B.prims) { p.ref = { k: 'deco' }; list.push(p); }
  }
}
function carPrims(list) {
  for (const car of CARS) {
    const y = 16, x = car.x, bus = car.kind === 'bus', amb = car.c === 'ambulans';   // högertrafik: österut i bortre körfältet
    list.push({ x0: x - (bus ? 2.6 : amb ? 2.4 : 1.7), x1: x + (bus ? 2.6 : amb ? 2.4 : 1.7), y0: y - .75, y1: y + .75, z0: 0, z1: bus ? 70 : amb ? 90 : 56, ref: { k: 'deco' }, draw: c => {
      if (!bus && typeof carDraw === 'function') { carDraw(c, x, y, false, car.c, false, car.siren); return; }
      const col = bus ? '#f6c02a' : car.c, len = 2.5;
      drawBox(c, x - len, y - .7, 7, x + len, y + .7, 60, col);
      for (let i = 0; i < 5; i++) { const wx = x - len + .5 + i * .9; poly(c, [iso(wx, y + .7, 34), iso(wx + .65, y + .7, 34), iso(wx + .65, y + .7, 52), iso(wx, y + .7, 52)], '#bfe0ff'); }
      poly(c, [iso(x + len, y - .55, 34), iso(x + len, y + .55, 34), iso(x + len, y + .55, 54), iso(x + len, y - .55, 54)], '#9fc8ee');
      poly(c, [iso(x - len, y + .7, 22), iso(x + len, y + .7, 22), iso(x + len, y + .7, 26), iso(x - len, y + .7, 26)], '#2a2a33', null);
      for (const wx of [x - len * .65, x + len * .65]) { const [sx, sy] = iso(wx, y + .72, 8); c.beginPath(); c.ellipse(sx, sy, 9, 9, 0, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); c.beginPath(); c.arc(sx, sy, 3.5, 0, 7); c.fillStyle = '#aaa'; c.fill(); }
      const [sx, sy] = iso(x, y + .72, 14); c.font = 'bold 10px Nunito,sans-serif'; c.fillStyle = OUT; c.textAlign = 'center'; c.fillText('SKOLA', sx, sy);
    } });
  }
}

// ---- sortering (målarens algoritm med topologisk ordning) ---------------------------------------
function screenBox(p) {
  if (p.sb) return p.sb;
  const a = iso(p.x0, p.y1, 0)[0], b = iso(p.x1, p.y0, 0)[0], top = (p.x0 + p.y0) * HHt - p.z1 - ZOFF, bot = (p.x1 + p.y1) * HHt - p.z0 - ZOFF;
  return (p.sb = [a - 4, top - 4, b + 4, bot + 4]);
}
function before(a, b) {
  const E = 1e-4;
  // möbeln man sitter på: allt under sitthöjd ritas före figuren
  if (a.seat != null && b.ref && b.ref.k === 'obj' && b.ref.id === a.seat && b.z1 <= a.z0 + 4) return 1;
  if (b.seat != null && a.ref && a.ref.k === 'obj' && a.ref.id === b.seat && a.z1 <= b.z0 + 4) return -1;
  if (a.x1 <= b.x0 + E) return -1; if (b.x1 <= a.x0 + E) return 1;
  if (a.y1 <= b.y0 + E) return -1; if (b.y1 <= a.y0 + E) return 1;
  if (a.z1 <= b.z0 + E) return -1; if (b.z1 <= a.z0 + E) return 1;
  return (a.x0 + a.x1 + a.y0 + a.y1) - (b.x0 + b.x1 + b.y0 + b.y1) <= 0 ? -1 : 1;
}
// starkt sammanhängande komponenter (Tarjan, utan rekursion): delar vars ordning går i cirkel hamnar i samma komponent
function primSCC(n, adj) {
  const idx = new Int32Array(n).fill(-1), low = new Int32Array(n), on = new Uint8Array(n), comp = new Int32Array(n), st = [];
  let c = 0, nc = 0;
  for (let s0 = 0; s0 < n; s0++) {
    if (idx[s0] >= 0) continue;
    const work = [s0, 0]; idx[s0] = low[s0] = c++; st.push(s0); on[s0] = 1;
    while (work.length) {
      const v = work[work.length - 2], A = adj[v], k = work[work.length - 1];
      if (k < A.length) {
        work[work.length - 1]++; const w = A[k];
        if (idx[w] < 0) { idx[w] = low[w] = c++; st.push(w); on[w] = 1; work.push(w, 0); } else if (on[w] && idx[w] < low[v]) low[v] = idx[w];
      } else {
        work.length -= 2; if (work.length) { const u = work[work.length - 2]; if (low[v] < low[u]) low[u] = low[v]; }
        if (low[v] === idx[v]) { let w; do { w = st.pop(); on[w] = 0; comp[w] = nc; } while (w !== v); nc++; }
      }
    }
  }
  return { comp, nc };
}
// ordningen har gått i cirkel: välj bland delarna i en cirkel som inte väntar på något utanför sig (extIn = 0),
// och rita först den som täcker minst av det den borde ritas efter (minst gemensam yta på skärmen),
// så att den regel som bryts är den som syns minst
function cycleBreak(n, adj, done, key, sbs, S) {
  const ov = (A, B) => Math.max(0, Math.min(A[2], B[2]) - Math.max(A[0], B[0]) - 8) * Math.max(0, Math.min(A[3], B[3]) - Math.max(A[1], B[1]) - 8);
  let m = -1, mh = 0;
  for (const c of S.big) {
    if (S.extIn[c] > 0) continue;
    const mem = S.mem[c]; let live = false;
    for (const i of mem) if (!done[i]) { live = true; S.harm[i] = 0; }
    if (!live) continue;
    for (const i of mem) if (!done[i]) for (const j of adj[i]) if (!done[j] && S.comp[j] === c) S.harm[j] += ov(sbs[i], sbs[j]);
    for (const i of mem) if (!done[i] && (m < 0 || S.harm[i] < mh - 1e-6 || (Math.abs(S.harm[i] - mh) <= 1e-6 && key[i] < key[m]))) { m = i; mh = S.harm[i]; }
  }
  if (m < 0) for (let i = 0; i < n; i++) if (!done[i] && (m < 0 || key[i] < key[m])) m = i;
  return m;
}
function sortPrims(list) {
  const n = list.length, adj = Array.from({ length: n }, () => []), indeg = new Int32Array(n);
  const sbs = list.map(screenBox);
  for (let i = 0; i < n; i++) { const A = sbs[i]; for (let j = i + 1; j < n; j++) { const B = sbs[j]; if (A[2] <= B[0] || B[2] <= A[0] || A[3] <= B[1] || B[3] <= A[1]) continue; const o = before(list[i], list[j]); if (o < 0) { adj[i].push(j); indeg[j]++; } else { adj[j].push(i); indeg[i]++; } } }
  const key = list.map(p => p.x0 + p.x1 + p.y0 + p.y1 + p.z0 * .0005);
  const out = [], done = new Uint8Array(n);
  let ready = [], S = null; for (let i = 0; i < n; i++) if (!indeg[i]) ready.push(i);
  while (out.length < n) {
    if (!ready.length) {
      if (!S) { // komponenterna räknas ut första gången sorteringen fastnar
        const { comp, nc } = primSCC(n, adj), size = new Int32Array(nc), extIn = new Int32Array(nc), mem = [];
        for (let i = 0; i < n; i++) size[comp[i]]++;
        for (let i = 0; i < n; i++) if (!done[i]) for (const j of adj[i]) if (comp[i] !== comp[j]) extIn[comp[j]]++;
        const big = []; for (let c = 0; c < nc; c++) if (size[c] > 1) { big.push(c); mem[c] = []; }
        for (let i = 0; i < n; i++) if (size[comp[i]] > 1) mem[comp[i]].push(i);
        S = { comp, extIn, mem, big, harm: new Float64Array(n) };
      }
      const m = cycleBreak(n, adj, done, key, sbs, S); ready.push(m); indeg[m] = 0;
    }
    let bi = 0; for (let k = 1; k < ready.length; k++) if (key[ready[k]] < key[ready[bi]]) bi = k;
    const i = ready[bi]; ready.splice(bi, 1); if (done[i]) continue; done[i] = 1; out.push(list[i]);
    for (const j of adj[i]) { if (S && S.comp[i] !== S.comp[j]) S.extIn[S.comp[j]]--; if (!done[j] && --indeg[j] === 0) ready.push(j); }
  }
  return out;
}

// ---- ljus och himmel ---------------------------------------------------------------------------
function darkness() { // följer soluppgång och solnedgång (daylight i kalender.js), ljusa sommarnätter
  const h = hourOf(), L = daylight(), tw = 1.2 + Math.max(0, L.len - 12) * .25, max = .55 * clamp((19.5 - L.len) / 5, .45, 1);
  if (h >= L.rise + .5 && h <= L.set - .5) return 0;
  const k = h > L.set - .5 ? (h - L.set + .5) / (tw + .5) : h < L.rise + .5 ? (L.rise + .5 - h) / (tw + .5) : 0;
  return Math.min(1, k) * max;
}
function skyColor() { const d = darkness(); return mix(G.weather === 'regn' || G.weather === 'sno' ? '#b8c6d6' : '#9fd8ff', '#22305e', d / .55); }
function bgColor() { const d = darkness(); return mix(seasonOf()[0] === 'vinter' ? '#dfe9ee' : '#bfe6a8', '#1d2747', d / .6); }

// ---- huvudritning -------------------------------------------------------------------------------
function resize() {
  const cv = R.cv, base = Math.min(2, window.devicePixelRatio || 1); R.dpr = Math.max(Math.min(1, base), base * (R.dprMul || 1));
  R.cw = cv.clientWidth; R.ch = cv.clientHeight; cv.width = Math.round(R.cw * R.dpr); cv.height = Math.round(R.ch * R.dpr);
}
function worldToScreen(wx, wy, z = 0) { const [px, py] = iso(wx, wy, z); return [(px - R.cam.x) * R.cam.z + R.cw / 2, (py - R.cam.y) * R.cam.z + R.ch / 2]; }
function screenToWorld(sx, sy) {
  const px = (sx - R.cw / 2) / R.cam.z + R.cam.x, py = (sy - R.ch / 2) / R.cam.z + R.cam.y;
  const a = px / HW, b = py / HHt; return [(a + b) / 2, (b - a) / 2];
}
function render(rdt) {
  const c = R.c; R.time += rdt; R.litWin = []; // tända fönster i stan fylls i när husen ritas
  if (worldDirty) { rebuildWorld(); R.roomVer = (R.roomVer || 0) + 1; }
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  c.fillStyle = bgColor(); c.fillRect(0, 0, R.cw, R.ch);
  const z = R.cam.z;
  c.setTransform(R.dpr * z, 0, 0, R.dpr * z, R.dpr * (R.cw / 2 - R.cam.x * z), R.dpr * (R.ch / 2 - R.cam.y * z));
  c.lineJoin = 'round'; c.lineCap = 'round';
  drawGround(c);
  drawRugs(c);
  // markeringsring under vald figur
  const sel = selSim();
  if (sel && present(sel) && UI.mode === 'live' && !sel.ride && simLv(sel) === LV && !R.lvShow) { const [sx, sy] = iso(sel.x, sel.y, sel.pose === 'sit' ? 0 : 0); const p = 1 + Math.sin(R.time * 4) * .06; c.beginPath(); c.ellipse(sx, sy, 17 * p, 8.5 * p, 0, 0, 7); c.fillStyle = moodColor(sel.mood) + '66'; c.fill(); c.strokeStyle = moodColor(sel.mood); c.lineWidth = 2.5; c.stroke(); }
  if (R.overlayFloor) R.overlayFloor(c);
  // primitiver
  const list = [];
  neighborPrims(list);
  wallPrims(list);
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || D.draw === 'rug' || o.hidden || !objShown(o)) continue;
    const B = Builder(o); (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[(o.c || 0) % D.cols.length]);
    if (R.ghostId === o.id) B.prims.forEach(p => { const d = p.draw; p.draw = cc => { cc.save(); cc.globalAlpha = .45; d(cc); cc.restore(); }; });
    list.push(...B.prims);
  }
  if (R.ghost) list.push(...R.ghost);
  for (const s of G.sims) simPrim(s, list);
  if (typeof petPrims === 'function') petPrims(list);
  foodPrims(list); carPrims(list);
  // kulling
  const [vx0, vy0] = [R.cam.x - R.cw / 2 / z - 80, R.cam.y - R.ch / 2 / z - 140], [vx1, vy1] = [R.cam.x + R.cw / 2 / z + 80, R.cam.y + R.ch / 2 / z + 80];
  const vis = list.filter(p => { const b = screenBox(p); return !(b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1); });
  const sorted = sortPrims(vis);
  for (const p of sorted) p.draw(c);
  R.drawn = sorted;
  if (R.afterPrims) R.afterPrims(c);
  // gnistror kring lyxmöbler
  if (UI.mode !== 'build') for (const o of G.objs) {
    if (lvOf(o.t) < 4 || o.hidden || !onLv(o, LV)) continue;
    const [cx, cy] = objCenter(o);
    for (let i = 0; i < 3; i++) {
      const ph = (R.time * .7 + hash(o.id, i)) % 1; if (ph > .5) continue;
      const a = Math.sin(ph * Math.PI * 2), [sx, sy] = iso(cx + (hash(i, o.id) - .5) * .9, cy + (hash(o.id + i, 3) - .5) * .9, 20 + hash(i * 7, o.id) * 40);
      c.save(); c.globalAlpha = a; c.fillStyle = '#fff6c4'; c.strokeStyle = '#d9a520'; c.lineWidth = .8; const r = 4 + a * 2;
      c.beginPath(); for (let k = 0; k < 8; k++) { const rr = k % 2 ? r * .35 : r, an = k * Math.PI / 4; c.lineTo(sx + Math.cos(an) * rr, sy + Math.sin(an) * rr); } c.closePath(); c.fill(); c.stroke(); c.restore();
    }
  }
  if (R.overlayWorld) R.overlayWorld(c);
  // partiklar i världen
  drawFx(c, rdt);
  // natt
  const d = darkness();
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  if (d > 0) {
    const dark = mix('#ffffff', '#3a3f86', d / .55), lit = homeLit(), win = R.litWin || [];
    let wk = win.length; for (let i = 0; i < win.length; i += 7) wk += win[i][0] * 3 + win[i][4];
    c.save(); c.globalCompositeOperation = 'multiply';
    if (lit > 0 || win.length) {
      // taklampor: rummen blir mindre mörka än resten (ritas i halv upplösning så kanterna blir mjuka)
      const M = R.nightCv || (R.nightCv = document.createElement('canvas')), sc = .5, mw = Math.ceil(R.cw * sc), mh = Math.ceil(R.ch * sc);
      if (M.width !== mw || M.height !== mh) { M.width = mw; M.height = mh; }
      // byggs bara om när kameran, mörkret eller rummen ändras
      const mk = [mw, mh, R.cam.x.toFixed(1), R.cam.y.toFixed(1), R.cam.z.toFixed(3), dark, lit, R.roomVer || 0, R.lvShow || 0, wk.toFixed(1)].join('|');
      if (M.key !== mk) {
        M.key = mk;
        const m = M.getContext('2d'); m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = dark; m.fillRect(0, 0, mw, mh);
        m.setTransform(sc, 0, 0, sc, 0, 0); m.fillStyle = mix(dark, '#fff0d8', .72 * lit); m.beginPath();
        const Hh = WALL_H * .95;
        // rummen på varje synlig våning (uppifrån syns våningarna under också)
        const lvs = R.lvShow && typeof LVC !== 'undefined' ? Array.from({ length: R.lvShow + 1 }, (_, i) => i) : [LV];
        for (const l of lvs) {
          const RM = (R.lvShow && LVC[l]) ? LVC[l].ROOM : ROOM, F = l ? (G.lot.up || [])[l - 1] : null; ZOFF = R.lvShow ? l * WALL_H : 0;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const rv = RM && RM[y] && RM[y][x]; if (!rv || rv < 0) continue;
            if (R.lvShow && l && (!F || !F.floor[y] || F.floor[y][x] < 0)) continue;
            const P = [[x, y, Hh], [x + 1, y, Hh], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0], [x, y + 1, Hh]].map(([a, b2, zz]) => worldToScreen(a, b2, zz));
            m.moveTo(P[0][0], P[0][1]); for (let i = 1; i < 6; i++) m.lineTo(P[i][0], P[i][1]); m.closePath();
          }
        }
        ZOFF = 0;
        m.fill();
        // tända fönster i stan släpps igenom mörkret, så att de lyser
        if (win.length) {
          m.fillStyle = mix(dark, '#fff4dc', .9); m.beginPath();
          for (const [xa, ya, xb, yb, z0, z1] of win) { const P = [worldToScreen(xa, ya, z0), worldToScreen(xb, yb, z0), worldToScreen(xb, yb, z1), worldToScreen(xa, ya, z1)]; m.moveTo(P[0][0], P[0][1]); for (let i = 1; i < 4; i++) m.lineTo(P[i][0], P[i][1]); m.closePath(); }
          m.fill();
        }
      }
      c.drawImage(M, 0, 0, R.cw, R.ch);
    } else { c.fillStyle = dark; c.fillRect(0, 0, R.cw, R.ch); }
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const o of G.objs) {
      const D = OBJ[o.t]; if (R.lvShow ? objLv(o) > R.lvShow : !onLv(o, LV)) continue; ZOFF = R.lvShow ? objLv(o) * WALL_H : 0; let lr = 0, lc = '255,205,140', zz = 60, k = .3; // k = styrka, mjukt så det inte bränner ut
      if (D.light && G.power) lr = 170; else if (D.draw === 'nightstand' && G.power) { lr = 65; zz = 36; k = .28; } else if ((D.draw === 'tv' || D.draw === 'desk') && o.on && G.power) { lr = 70; lc = '140,180,240'; zz = 40; k = .16; } else if (o.t === 'stove' && o.on) { lr = 40; lc = '255,120,60'; k = .35; }
      if (!lr) continue;
      const [cx, cy] = objCenter(o), [sx, sy] = worldToScreen(cx, cy, zz), rr = lr * z;
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(${lc},${k * d / .55})`); g.addColorStop(.45, `rgba(${lc},${k * .4 * d / .55})`); g.addColorStop(1, `rgba(${lc},0)`);
      c.fillStyle = g; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    ZOFF = 0;
    // gatlampor
    for (const lx of [2, 9, 16]) { const [sx, sy] = worldToScreen(lx, 12.2, 70), rr = 120 * z; const g = c.createRadialGradient(sx, sy + 40 * z, 0, sx, sy + 40 * z, rr); g.addColorStop(0, `rgba(255,220,150,${.35 * (typeof glow === 'function' && glow() ? Math.max(d / .55, .6) : d / .55)})`); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(sx - rr, sy - rr + 40 * z, rr * 2, rr * 2); }
    if (typeof cityGlow === 'function') cityGlow(c, z, d);
    c.restore();
  }
  drawWeather(c, rdt);
  // bubblor och markör ovanpå
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  for (const s of G.sims) if (!s.ride && (R.lvShow ? simLv(s) <= R.lvShow : simLv(s) === LV)) { ZOFF = R.lvShow ? simLv(s) * WALL_H : 0; drawOverlay(c, s, sel); }
  ZOFF = 0;
  if (typeof petOverlay === 'function') petOverlay(c);
  if (R.overlayTop) R.overlayTop(c);
}
// hur mycket taklamporna lyser: fullt när någon är vaken hemma, nattlampa när alla sover
function homeLit() {
  if (!G.power) return 0;
  const home = hh().filter(s => s.state !== 'away');
  if (!home.length) return .3;
  return home.some(s => s.stage !== 'bebis' && !(typeof asleep === 'function' && asleep(s))) ? 1 : .4;
}
function drawOverlay(c, s, sel) {
  if (!present(s)) return;
  const S = STAGES[s.stage].s, head = s.pose === 'lie' ? 24 : s.pose === 'sit' ? 66 * S + 6 : 76 * S;
  const zb = s.pose === 'sit' ? sitZ(s) : s.pose === 'lie' ? 16 : 0;
  const [sx, sy] = worldToScreen(s.x, s.y, zb + head);
  const z = R.cam.z;
  if (s === sel && UI.mode === 'live') {
    const bob = Math.sin(R.time * 3) * 3, y = sy - 16 * z + bob;
    c.beginPath(); c.moveTo(sx, y + 9 * z); c.lineTo(sx - 7 * z, y - 2 * z); c.lineTo(sx + 7 * z, y - 2 * z); c.closePath();
    c.fillStyle = moodColor(s.mood); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
  }
  if (s.bub && performance.now() < s.bub.real && !(UI.noBub && s.bub.k !== 'say')) {
    const bz = Math.max(.75, Math.min(1.3, z)), bx = sx + 18 * bz, by = sy - 26 * bz;
    c.save(); c.translate(bx, by); c.scale(bz, bz);
    c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 2;
    if (s.bub.k === 'say') { c.beginPath(); c.roundRect(-17, -15, 34, 28, 10); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-8, 12); c.lineTo(-16, 22); c.lineTo(-1, 12.5); c.fill(); c.stroke(); c.fillRect(-9, 10, 9, 4); }
    else { c.beginPath(); for (const [x, y, r] of [[-9, -2, 11], [3, -8, 12], [10, 2, 10], [0, 6, 10], [-6, 4, 9]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.stroke(); c.beginPath(); for (const [x, y, r] of [[-9, -2, 10], [3, -8, 11], [10, 2, 9], [0, 6, 9], [-6, 4, 8]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } c.fill(); c.beginPath(); c.arc(-15, 16, 3.5, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(-20, 22, 2, 0, 7); c.fill(); c.stroke(); }
    c.font = '17px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = OUT; c.fillText(s.bub.e, 0, -1);
    c.restore();
  }
  if (s.pose === 'lie' && s.anim === 'sleep' || (s.stage === 'bebis' && s.sleepUntil > G.t)) {
    c.font = `bold ${12 * z}px Fredoka, sans-serif`; c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 3; c.textAlign = 'center';
    for (let i = 0; i < 3; i++) { const t = (R.time * .7 + i / 3) % 1; const x = sx + (8 + t * 14) * z, y = sy - (t * 26) * z; c.globalAlpha = 1 - t; c.strokeText('z', x, y); c.fillText('z', x, y); }
    c.globalAlpha = 1;
  }
  if (s.stage === 'bebis' && s.crying) { c.font = `${16 * z}px sans-serif`; c.textAlign = 'center'; c.fillText('😭', sx, sy - 6 * z + Math.sin(R.time * 10) * 2); }
  if (s.role !== 'hh' && s.role !== 'service' && R.hover === s.id) { tag(c, s.name + ' ' + s.sur, sx, sy - 20 * z); }
  if (UI.mode === 'live' && R.hover === s.id && s.role === 'hh' && s !== sel) tag(c, s.name, sx, sy - 20 * z);
}
function tag(c, t, x, y) { c.font = 'bold 12px Nunito, sans-serif'; const w = c.measureText(t).width + 14; c.fillStyle = 'rgba(59,47,74,.88)'; c.beginPath(); c.roundRect(x - w / 2, y - 11, w, 20, 10); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); }

// ---- partiklar -----------------------------------------------------------------------------------
function fx(kind, x, y, z, opt = {}) { R.fx.push({ kind, x, y, z, t: 0, life: opt.life || 1.5, vx: opt.vx || 0, vy: opt.vy || 0, vz: opt.vz || 30, c: opt.c, e: opt.e }); }
function confetti(s) { if (!s) return; for (let i = 0; i < 40; i++) fx('conf', s.x, s.y, 50, { life: 1.8, vx: (Math.random() - .5) * 2, vy: (Math.random() - .5) * 2, vz: 50 + Math.random() * 60, c: pick(['#e2553f', '#f6d04d', '#3fa7d6', '#5fbf6f', '#ff7eb6', '#a05bd6']) }); }
function drawFx(c, rdt) {
  // kontinuerliga effekter
  if (Math.random() < rdt * 6) for (const s of G.sims) {
    if (!present(s)) continue;
    if (['guitar', 'piano', 'dance'].includes(s.anim) || (s.cur && s.cur.it === 'dansa')) fx('note', s.x, s.y, 60, { life: 1.6, vz: 22, vx: (Math.random() - .5) * .3, e: pick(['♪', '♫', '♬']) });
    if (s.anim === 'cuddle' && Math.random() < .5) fx('note', s.x, s.y, 40, { life: 1.4, vz: 25, e: '♥', c: '#ff6fae' });
    if (s.anim === 'cook' && Math.random() < .5) fx('steam', s.x + s.dir[0] * .4, s.y + s.dir[1] * .4, 30, { life: 1.4, vz: 18 });
    if (s.anim === 'shower') fx('steam', s.x, s.y, 50, { life: 1.6, vz: 14, vx: (Math.random() - .5) * .2 });
  }
  for (let i = R.fx.length - 1; i >= 0; i--) {
    const p = R.fx[i]; p.t += rdt; if (p.t > p.life) { R.fx.splice(i, 1); continue; }
    p.x += p.vx * rdt; p.y += p.vy * rdt; p.z += p.vz * rdt; if (p.kind === 'conf') p.vz -= 90 * rdt;
    const [sx, sy] = iso(p.x, p.y, p.z), a = 1 - p.t / p.life;
    c.globalAlpha = a;
    if (p.kind === 'conf') { c.fillStyle = p.c; c.save(); c.translate(sx, sy); c.rotate(p.t * 8 + i); c.fillRect(-2.5, -1.5, 5, 3); c.restore(); }
    else if (p.kind === 'note') { c.font = 'bold 13px Fredoka, sans-serif'; c.fillStyle = p.c || '#5b6cff'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.textAlign = 'center'; c.strokeText(p.e, sx + Math.sin(p.t * 5) * 4, sy); c.fillText(p.e, sx + Math.sin(p.t * 5) * 4, sy); }
    else if (p.kind === 'steam') { c.fillStyle = '#fff'; c.beginPath(); c.arc(sx + Math.sin(p.t * 3) * 3, sy, 3 + p.t * 4, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
}
const DROPS = Array.from({ length: 140 }, () => [Math.random(), Math.random(), Math.random()]);
function drawWeather(c, rdt) {
  if (G.weather === 'regn') {
    c.strokeStyle = 'rgba(200,220,255,.55)'; c.lineWidth = 1.2; c.beginPath();
    for (const d of DROPS) { d[1] = (d[1] + rdt * (1.2 + d[2])) % 1; const x = d[0] * R.cw, y = d[1] * R.ch; c.moveTo(x, y); c.lineTo(x - 3, y + 10); }
    c.stroke();
  } else if (G.weather === 'sno') {
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (const d of DROPS) { d[1] = (d[1] + rdt * (.08 + d[2] * .08)) % 1; const x = (d[0] + Math.sin(R.time + d[2] * 9) * .01) * R.cw, y = d[1] * R.ch; c.beginPath(); c.arc(x, y, 1.5 + d[2] * 1.5, 0, 7); c.fill(); }
  }
}

// ---- trä- och sjukvårdsfritt: figurritning ------------------------------------------------------------
function drawSim(c, s, x, y, S) {
  const L = wornLook(s), skin = SKINS[L.skin % SKINS.length], hair = HAIRC[L.hc % HAIRC.length], cloth = CLOTHC[L.oc % CLOTHC.length], pants = CLOTHC[(L.pc ?? 8) % CLOTHC.length];
  const OF = L.outfit, coatC = CLOTHC[(L.cc ?? 5) % CLOTHC.length], swimwear = SWIMWEAR.has(OF);
  const shorts = !!L.shorts || SHORTS_OF.has(OF), shC = OF === 'badbyxor' || OF === 'surfshorts' ? cloth : pants;
  const shoeC = shoeOf(OF, cloth, skin);
  const sleeve = L.coat ? 'long' : NO_SLEEVE.has(OF) ? 'none' : SHORT_SLEEVE.has(OF) ? 'short' : 'long', slC = L.coat ? coatC : SLEEVE_COL[OF] || cloth;
  const LH = L.hat && HAT_FLAT[L.hair] ? { ...L, hair: HAT_FLAT[L.hair] } : L;
  const t = R.time + s.id * .37;
  // riktning på skärmen
  const sdx = s.dir[0] - s.dir[1], sdy = s.dir[0] + s.dir[1];
  const back = sdy < -0.05, flip = sdx < 0;
  const pose = s.pose, anim = s.anim, PT = s._part; // PT: bara en del (för 3D-vyn): 'torso' | 'hair'
  c.save(); c.translate(x, y);
  // skugga
  if (!PT && pose !== 'lie' && pose !== 'bath') { c.beginPath(); c.ellipse(0, 0, 13 * S, 5.5 * S, 0, 0, 7); c.fillStyle = 'rgba(40,30,60,.22)'; c.fill(); }
  if (s.stage === 'bebis') { drawBaby(c, s, S, skin, hair); c.restore(); return; }
  if (pose === 'lie') {
    // ligg längs sängens riktning
    const d = s.dir, ang = Math.atan2((d[0] + d[1]) * .5, d[0] - d[1]);
    c.rotate(ang + Math.PI / 2); c.scale(.85, .85);
    c.translate(0, 26 * S);
  }
  if (pose === 'bath') { c.translate(0, 8); }
  c.scale(flip ? -S : S, S);
  const bodyW = { smal: 14, mellan: 17, rund: 22 }[L.body] || 17;
  const walk = anim === 'walk' || pose === 'run', sp = pose === 'run' ? 16 : 10;
  const sw = walk ? Math.sin(t * sp) : 0;
  let bob = walk ? Math.abs(Math.cos(t * sp)) * 2 : 0;
  if (anim === 'dance') bob = Math.abs(Math.sin(t * 6)) * 5;
  if (anim === 'jump') bob = Math.abs(Math.sin(t * 5)) * 18;
  if (pose === 'swing') { c.rotate(Math.sin(t * 2.5) * .35); }
  const sit = pose === 'sit' || pose === 'swing';
  c.translate(0, -bob);
  const out = () => { c.strokeStyle = OUT; c.lineWidth = 1.6 / S; c.stroke(); };
  const rr = (x0, y0, w, h, r, fill) => { c.beginPath(); c.roundRect(x0, y0, w, h, r); c.fillStyle = fill; c.fill(); out(); };
  const hipY = sit ? (pose === 'swing' ? -12 : -5) : -18, shoulderY = hipY - 19;
  const elder = s.stage === 'aldre';
  // huvudets mått + hår som hänger bakom kroppen (framifrån)
  const hy = shoulderY - 12 + (elder ? 1 : 0), hr = s.stage === 'barn' ? 13 : 12;
  const sway = walk ? Math.sin(t * sp) * .07 : anim === 'dance' || anim === 'jump' || anim === 'splash' ? Math.sin(t * 6) * .13 : Math.sin(t * 1.1) * .015;
  if (PT === 'hair') { hairDraw(c, LH, hy, hr, hair, back, 'bak', S, 1.6 / S, sway); c.restore(); return; }
  if (PT === 'hairf') { hairDraw(c, LH, hy, hr, hair, back, 'fram', S, 1.6 / S, sway); hatDraw(c, L, hy, hr, back, 1.6 / S, t); c.restore(); return; }
  if (!PT) hairDraw(c, LH, hy, hr, hair, back, 'bak', S, 1.6 / S, sway);
  // ben
  if (!PT && pose !== 'bath') {
    const legC = CLOTH_LEGS.has(OF) ? cloth : SKIN_LEGS.has(OF) || shorts ? skin : pants, tc = shorts ? shC : legC;
    if (sit && pose === 'swing') {
      rr(-bodyW / 2 + 1, hipY - 3, 7, 8, 3, tc); rr(bodyW / 2 - 8, hipY - 3, 7, 8, 3, tc);
      rr(-bodyW / 2 + 1, hipY + 2, 6.5, 10, 3, legC); rr(bodyW / 2 - 7.5, hipY + 2, 6.5, 10, 3, legC);
      rr(-bodyW / 2, hipY + 10, 8.5, 4.5, 2.2, shoeC); rr(bodyW / 2 - 8.5, hipY + 10, 8.5, 4.5, 2.2, shoeC);
    } else if (sit) {
      // sittande: låren pekar framåt (åt +x efter spegling), underbenen hänger ner mot golvet
      const floor0 = Math.min(20 / S - 1, hipY + 21), knee = bodyW / 2 + 5, dy0 = back ? -3 : 3;
      // på toa: byxorna nere vid knäna (under kjol och klänning syns trosorna)
      const toa = !!(s.cur && s.cur.it === 'toa'), bandC = !toa ? null : shorts ? shC : SKIN_LEGS.has(OF) ? '#f4f1ea' : pants, tcS = toa ? skin : tc;
      for (const [k, ox] of [[0, -3.5], [1, 3.5]]) {
        const ped = anim === 'bike' ? Math.sin(t * 8 + k * Math.PI) * 3 : 0, dy = dy0 - Math.max(0, ped), floor = floor0 - ped;
        const lc = k === 0 ? shade(tcS, -.12) : tcS, lcb = k === 0 ? shade(toa ? skin : legC, -.12) : toa ? skin : legC, sx0 = ox * .35, yo = (k === 0 ? -1.5 : 1.5) * (back ? -1 : 1);
        c.save(); c.translate(sx0, yo);
        // lår
        c.beginPath(); c.moveTo(-4, hipY - 3.2); c.lineTo(knee, hipY - 3.2 + dy); c.lineTo(knee, hipY + 3.4 + dy); c.lineTo(-4, hipY + 3.4); c.closePath(); c.fillStyle = lc; c.fill(); out();
        c.beginPath(); c.arc(knee, hipY + dy + .1, 3.4, -Math.PI / 2, Math.PI / 2); c.fillStyle = lc; c.fill(); out();
        // underben och sko
        rr(knee - 3.6, hipY + dy, 6.4, floor - hipY - dy - 3, 3, lcb); if (shorts && !toa) { c.beginPath(); c.arc(knee, hipY + dy + .1, 3.4, -Math.PI / 2, Math.PI / 2); c.fillStyle = lc; c.fill(); out(); }
        if (toa) { const bc = k === 0 ? shade(bandC, -.12) : bandC; rr(knee - 4.6, hipY + dy + 1, 8.6, 6.4, 2.6, bc); c.strokeStyle = shade(bandC, -.3); c.lineWidth = .8; c.beginPath(); c.moveTo(knee - 3.4, hipY + dy + 3.4); c.lineTo(knee + 2.6, hipY + dy + 4.2); c.stroke(); }
        rr(knee - 4, floor - 4.5, 9.5, 4.5, 2.2, shoeC);
        c.restore();
      }
    } else {
      for (const side of [-1, 1]) {
        const ph = side * sw; const lift = Math.max(0, ph) * 3;
        c.save(); c.translate(side * 4.2, hipY);
        rr(-3.2, 0, 6.4, -hipY - 1 - lift, 3, legC); if (shorts) rr(-3.5, -1, 7, 8.5, 3, shC);
        rr(-4 + ph * 1.5, -hipY - 4 - lift, 8.5, 4.5, 2.2, shoeC);
        c.restore();
      }
    }
  }
  // kropp
  const dressy = DRESSY.has(OF), bTop = shoulderY, bH = hipY - shoulderY + (dressy && !sit ? 8 : 3);
  c.beginPath();
  if (OF === 'festklanning') { const gb = sit ? hipY + 8 : -2.5; c.moveTo(-bodyW / 2 + 2, bTop); c.lineTo(bodyW / 2 - 2, bTop); c.quadraticCurveTo(bodyW / 2 - 1, hipY - 3, bodyW / 2 + 6, gb); c.quadraticCurveTo(0, gb + 2.5, -bodyW / 2 - 6, gb); c.quadraticCurveTo(-bodyW / 2 + 1, hipY - 3, -bodyW / 2 + 2, bTop); c.closePath(); }
  else if (dressy) { c.moveTo(-bodyW / 2 + 2, bTop); c.lineTo(bodyW / 2 - 2, bTop); c.lineTo(bodyW / 2 + 4, bTop + bH); c.lineTo(-bodyW / 2 - 4, bTop + bH); c.closePath(); }
  else c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6);
  c.fillStyle = BARE_TORSO.has(OF) ? skin : cloth; c.fill(); out();
  // ränderna syns även bakifrån (annars ser tröjan ut som bar hud)
  if (L.outfit === 'randig') { c.save(); c.beginPath(); c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6); c.clip(); c.fillStyle = 'rgba(255,255,255,.6)'; for (let yy = bTop + 3; yy < hipY + 3; yy += 5) c.fillRect(-bodyW, yy, bodyW * 2, 2.2); c.restore(); }
  if (L.outfit === 'kjol') { c.beginPath(); c.moveTo(-bodyW / 2 + .5, hipY - 4); c.lineTo(bodyW / 2 - .5, hipY - 4); c.lineTo(bodyW / 2 + 4, hipY + (sit ? 4 : 7)); c.quadraticCurveTo(0, hipY + (sit ? 6 : 9), -bodyW / 2 - 4, hipY + (sit ? 4 : 7)); c.closePath(); c.fillStyle = pants; c.fill(); out(); c.strokeStyle = shade(pants, -.2); c.lineWidth = .9; c.beginPath(); for (const xx of [-4, 0, 4]) { c.moveTo(xx * .8, hipY - 3); c.lineTo(xx * 1.3, hipY + 6); } c.stroke(); }
  if (L.outfit === 'stickad') { c.save(); c.beginPath(); c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6); c.clip(); c.strokeStyle = shade(cloth, -.18); c.lineWidth = 1; c.beginPath(); for (let xx = -bodyW / 2 + 3; xx < bodyW / 2; xx += 3.2) { for (let yy = bTop + 5; yy < hipY + 2; yy += 3) { c.moveTo(xx - 1, yy); c.lineTo(xx, yy + 1.5); c.lineTo(xx + 1, yy); } } c.stroke(); c.fillStyle = shade(cloth, -.12); c.fillRect(-bodyW, hipY - 1, bodyW * 2, 4); c.restore(); }
  if (!back) {
    if (L.outfit === 'linne') { c.fillStyle = skin; c.beginPath(); c.moveTo(-bodyW / 2 + 3.5, bTop - .5); c.quadraticCurveTo(0, bTop + 7, bodyW / 2 - 3.5, bTop - .5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6 / S; c.stroke(); }
    if (L.outfit === 'stickad') { c.beginPath(); c.ellipse(0, bTop + 1, 5, 2.6, 0, 0, Math.PI); c.strokeStyle = shade(cloth, -.25); c.lineWidth = 2; c.stroke(); }
    if (L.outfit === 'skjorta') { c.fillStyle = shade(cloth, .35); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, bTop + 4); c.lineTo(sd * 5.5, bTop - .5); c.lineTo(sd * 2.5, bTop + 5.5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } c.fillStyle = shade(cloth, -.35); for (let yy = bTop + 8; yy < hipY; yy += 4) { c.beginPath(); c.arc(0, yy, .9, 0, 7); c.fill(); } c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-bodyW / 2 + 3, bTop + 6, 3.5, 3); }
    if (L.outfit === 'jacka') { c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(-3.5, bTop); c.lineTo(3.5, bTop); c.lineTo(3, hipY + 1); c.lineTo(-3, hipY + 1); c.closePath(); c.fill(); c.strokeStyle = shade(cloth, -.35); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3.5, bTop); c.lineTo(-3, hipY + 2); c.moveTo(3.5, bTop); c.lineTo(3, hipY + 2); c.stroke(); c.fillStyle = shade(cloth, -.15); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 3.5, bTop); c.lineTo(sd * 7, bTop - .3); c.lineTo(sd * 3.3, bTop + 8); c.closePath(); c.fill(); } c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-bodyW / 2 + 2.5, hipY - 7, 4, 1.4); c.fillRect(bodyW / 2 - 6.5, hipY - 7, 4, 1.4); }
    if (L.outfit === 'kjol') { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(0, bTop + 1, 3.6, 0, Math.PI); c.fill(); }
    if (L.outfit === 'kavaj') { c.beginPath(); c.moveTo(-3, bTop); c.lineTo(0, bTop + 9); c.lineTo(3, bTop); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(0, bTop + 9); c.lineTo(0, hipY); c.strokeStyle = shade(cloth, -.3); c.lineWidth = 1; c.stroke(); c.fillStyle = '#e2553f'; c.fillRect(-1, bTop + 2, 2, 7); }
    if (L.outfit === 'hoodie') { c.beginPath(); c.roundRect(-5, hipY - 7, 10, 5, 2); c.fillStyle = shade(cloth, -.12); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, bTop + 1); c.lineTo(-2, bTop + 7); c.moveTo(2, bTop + 1); c.lineTo(2, bTop + 7); c.stroke(); }
    if (L.outfit === 'overall') { c.fillStyle = shade(cloth, .25); c.fillRect(-bodyW / 2 + 2, bTop + 1, bodyW - 4, 6); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(-4, bTop + 8, 1.5, 0, 7); c.arc(4, bTop + 8, 1.5, 0, 7); c.fill(); }
    if (L.outfit === 'tshirt') { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, bTop + 8, 3, 0, 7); c.fill(); }
  }
  outfitDeco(c, L, OF, cloth, pants, skin, bodyW, bTop, bH, hipY, sit, back, S, t);
  // armar
  const arm = (side, ang, len = 15) => {
    c.save(); c.translate(side * (bodyW / 2 - 1), shoulderY + 3); c.rotate(ang * side);
    rr(-3, -2, 6, len, 3, sleeve === 'long' ? slC : skin);
    if (sleeve === 'short') rr(-3.2, -2.5, 6.4, 6, 3, cloth);
    if (sleeve !== 'long' && side === 1) tattooDraw(c, L, len);
    if (L.coat) { c.fillStyle = shade(coatC, -.18); c.fillRect(-3, len - 5.5, 6, 2.2); }
    else if (CUFFS[OF]) { c.fillStyle = OF === 'smoking' || OF === 'kostym' || OF === 'vast' ? '#fff' : shade(cloth, OF === 'skjorta' || OF === 'fluga' ? .3 : -.15); c.fillRect(-3, len - 5.5, 6, 2); }
    else if (OF === 'overall_tr') { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(1, -1, 1.2, len - 4); }
    c.beginPath(); c.arc(0, len - 1, 3.4, 0, 7); c.fillStyle = skin; c.fill(); out();
    c.restore();
  };
  let aL = .12, aR = .12;
  if (walk) { aL = .1 + sw * .45; aR = .1 - sw * .45; }
  const hands = ['use', 'cook', 'type', 'paint', 'game', 'read', 'eat', 'guitar', 'piano', 'rock', 'cuddle', 'clay', 'garden', 'arcade'].includes(anim);
  if (hands) { aL = -.55 + Math.sin(t * (anim === 'type' || anim === 'piano' ? 14 : 5)) * .12; aR = -.55 - Math.sin(t * (anim === 'cook' ? 6 : 14)) * .12; }
  if (anim === 'eat') { aR = -1.9 + Math.max(0, Math.sin(t * 3)) * 1.2; aL = -.5; }
  if (anim === 'talk') { aR = -.3 + Math.sin(t * 4) * .4; }
  if (anim === 'dance') { aL = -2.4 + Math.sin(t * 6) * .5; aR = -2.4 - Math.sin(t * 6) * .5; }
  if (anim === 'wave') { aR = -2.6 + Math.sin(t * 10) * .3; }
  if (anim === 'watch') { aL = .3; aR = .3; }
  if (anim === 'lift') { const k = Math.sin(t * 3); aL = -2.2 + k * .8; aR = -2.2 + k * .8; }
  if (anim === 'box') { aL = -.75 - Math.max(0, Math.sin(t * 9)) * .9; aR = -.75 - Math.max(0, -Math.sin(t * 9)) * .9; }
  if (anim === 'jump') { aL = -2.5 + Math.sin(t * 5) * .4; aR = -2.5 + Math.sin(t * 5) * .4; }
  if (anim === 'yoga') { const k = Math.sin(t * 1.1); aL = -2.75 + k * .2; aR = -2.75 - k * .2; }
  if (anim === 'bike') { aL = -1.1; aR = -1.1; }
  if (anim === 'drum') { aL = -.9 + Math.sin(t * 16) * .35; aR = -.9 - Math.sin(t * 16) * .35; }
  if (anim === 'sing') { aR = -2.3; aL = -.4 + Math.sin(t * 3) * .5; }
  if (anim === 'scope') { aL = -1.3; aR = -1.3; }
  if (anim === 'cue') { aL = -1.2; aR = -.9 + Math.sin(t * 2.5) * .25; }
  if (pose === 'run') { aL = -.2 + sw * .9; aR = -.2 - sw * .9; }
  if (pose === 'swing') { aL = -2.8; aR = -2.8; }
  if (anim === 'hug' || anim === 'kiss') { aL = .95 + Math.sin(t * 3) * .05; aR = -1.35; }
  if (anim === 'hi5') { aR = -2.85; aL = .15; }
  if (anim === 'armkrok') { aR = -.75; aL = .12; }
  if (anim === 'laugh') { aL = .45 + Math.sin(t * 18) * .12; aR = .45 - Math.sin(t * 18) * .12; }
  if (anim === 'cross') { aL = 1.2; aR = 1.05; }
  if (anim === 'comfort') { aR = -1.25 + Math.sin(t * 2) * .05; aL = .12; }
  if (anim === 'angry') { aR = -1.7 + Math.sin(t * 9) * .35; aL = .35; }
  if (anim === 'shrug') { aL = -.6; aR = -.6; }
  if (anim === 'splash') { aL = -1.6 + Math.sin(t * 7) * .9; aR = -1.6 - Math.sin(t * 7) * .9; }
  if (!PT) { arm(-1, aL); arm(1, aR); }
  if (OF === 'naken') steamVeil(c, bodyW, bTop, hipY, t, sit || pose === 'bath');
  if (L.scarf) scarfDraw(c, L, bodyW, bTop, back, S);
  necklaceDraw(c, L, bTop, back);
  if (PT) { c.restore(); return; }
  // föremål i händerna
  if (!back) {
    if (s.carry && ['plate', 'pizza'].includes(s.carry.k)) { c.beginPath(); c.ellipse(0, shoulderY + 12, 9, 3.5, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); out(); c.fillStyle = s.carry.pizza ? '#f2a541' : '#e98a3f'; c.beginPath(); c.ellipse(0, shoulderY + 10.5, 6, 2.4, 0, 0, 7); c.fill(); }
    if ((s.carry && s.carry.k === 'book') || anim === 'read') { rr(-8, shoulderY + 7, 16, 11, 2, ['#e2553f', '#3fa7d6', '#5fbf6f', '#a05bd6'][(s.carry && s.carry.c) || 0]); c.fillStyle = '#fff'; c.fillRect(-.5, shoulderY + 8, 1, 9); }
    if (anim === 'guitar') { c.save(); c.translate(2, shoulderY + 14); c.rotate(-.5); c.fillStyle = '#e2553f'; c.beginPath(); c.ellipse(0, 0, 8, 6.5, 0, 0, 7); c.fill(); out(); c.fillStyle = '#5a3a20'; c.fillRect(6, -2, 16, 3.5); c.restore(); }
    if (anim === 'paint') { c.fillStyle = '#c98d5a'; c.save(); c.translate(bodyW / 2 + 2, shoulderY + 4); c.rotate(-.8 + Math.sin(t * 5) * .3); c.fillRect(-1, -12, 2, 12); c.fillStyle = '#e2553f'; c.fillRect(-1.5, -14, 3, 3); c.restore(); }
    if (anim === 'game') { rr(-7, shoulderY + 8, 14, 7, 3, '#3b3b48'); }
    if (anim === 'lift') { const th = aL, hx = bodyW / 2 - 1 - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); for (const sd of [-1, 1]) { c.fillStyle = '#3b3b48'; c.fillRect(sd * hx - 6, hy2 - 1, 12, 2); rr(sd * hx - 7, hy2 - 3, 3, 6, 1, '#3b3b48'); rr(sd * hx + 4, hy2 - 3, 3, 6, 1, '#3b3b48'); } }
    if (anim === 'box') { for (const [sd, a0] of [[-1, aL], [1, aR]]) { const th = a0 * sd, hx = sd * (bodyW / 2 - 1) - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); c.beginPath(); c.arc(hx, hy2, 4.5, 0, 7); c.fillStyle = '#e2553f'; c.fill(); out(); } }
    if (anim === 'sing') { const th = aR, hx = (bodyW / 2 - 1) - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); rr(hx - 1.5, hy2 - 2, 3, 8, 1, '#2e2e36'); c.beginPath(); c.arc(hx, hy2 - 3, 3, 0, 7); c.fillStyle = '#9aa3b2'; c.fill(); out(); }
    if (anim === 'drum') for (const [sd, a0] of [[-1, aL], [1, aR]]) { const th = a0 * sd, hx = sd * (bodyW / 2 - 1) - 14 * Math.sin(th), hy2 = shoulderY + 3 + 14 * Math.cos(th); c.strokeStyle = '#e8c48a'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx, hy2); c.lineTo(hx + sd * 3, hy2 + 9); c.stroke(); }
    if (anim === 'cue') { c.strokeStyle = '#e8c48a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-bodyW / 2 - 6, shoulderY + 16); c.lineTo(bodyW / 2 + 16 + Math.sin(t * 2.5) * 3, shoulderY + 12); c.stroke(); }

  }
  // huvud
  c.beginPath(); c.ellipse(-hr + 1, hy + 1, 3, 3.6, 0, 0, 7); c.ellipse(hr - 1, hy + 1, 3, 3.6, 0, 0, 7); c.fillStyle = skin; c.fill(); out();
  c.beginPath(); c.arc(0, hy, hr, 0, 7); c.fillStyle = skin; c.fill(); out();
  if (!back) faceDraw(c, s, L, hy, hr, hair, S, anim, t, elder);
  // hår framför
  hairDraw(c, LH, hy, hr, hair, back, 'fram', S, 1.6 / S, sway);
  if (!back) browDraw(c, s, L, hy, hair);
  hatDraw(c, L, hy, hr, back, 1.6 / S, t);
  jewelDraw(c, L, hy, hr, back, 1.6 / S);
  if (anim === 'shower' || pose === 'bath') { c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-10 + i * 5, hy - hr + 2 + (i % 2) * 2, 3.5, 0, 7); c.fill(); } }
  if (pose === 'lie' && s.stage !== 'bebis') { // täcke
    c.fillStyle = s.cur && objById(s.cur.obj) ? (OBJ[objById(s.cur.obj).t].cols[(objById(s.cur.obj).c || 0) % 4] || '#7aa6e0') : '#7aa6e0';
    if (s.cur && objById(s.cur.obj) && OBJ[objById(s.cur.obj).t].draw === 'bed') { c.beginPath(); c.roundRect(-bodyW / 2 - 6, shoulderY + 4, bodyW + 12, 40, 6); c.fill(); out(); }
  }
  c.restore();
}
function drawBaby(c, s, S, skin, hair) {
  c.scale(S, S);
  const lie = s.pose === 'lie';
  c.translate(0, -16);
  c.beginPath(); c.ellipse(0, 4, 11, 8, 0, 0, 7); c.fillStyle = s.g === 'k' ? '#ffc4d8' : '#bcd9f7'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.arc(0, -6, 8.5, 0, 7); c.fillStyle = skin; c.fill(); c.stroke();
  babyHair(c, hair);
  c.strokeStyle = OUT; c.lineWidth = 1.2;
  if (lie || s.sleepUntil > G.t) { c.beginPath(); c.arc(-3, -6, 1.6, .2, Math.PI - .2); c.moveTo(4.6, -6); c.arc(3, -6, 1.6, .2, Math.PI - .2); c.stroke(); }
  else { c.fillStyle = OUT; c.beginPath(); c.arc(-3, -6, 1.4, 0, 7); c.arc(3, -6, 1.4, 0, 7); c.fill(); }
  c.beginPath(); if (s.crying) { c.ellipse(0, -2, 2, 1.6, 0, 0, 7); c.fillStyle = '#8a2b3a'; c.fill(); } else { c.arc(0, -3, 1.8, .3, Math.PI - .3); c.stroke(); }
  c.fillStyle = 'rgba(255,120,140,.45)'; c.beginPath(); c.ellipse(-5, -3, 1.8, 1.2, 0, 0, 7); c.ellipse(5, -3, 1.8, 1.2, 0, 0, 7); c.fill();
}
// porträtt för gränssnittet
function portrait(s, size = 56, full = false) {
  const cv = document.createElement('canvas'); const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = size * dpr; cv.height = size * dpr; cv.style.width = cv.style.height = size + 'px';
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.lineJoin = c.lineCap = 'round';
  const fake = { ...s, pose: 'stand', anim: null, dir: s._cas ? LOOK_DIRS[LOOKV.dir] : [1, 1], carry: null, bub: null, crying: false, sleepUntil: 0, emo: s.emo || 'glad', _ui: 1, _fit: s._cas ? LOOKV.fit : null, gx: 0, gy: 0 };
  const old = R.time; R.time = 0;
  if (s.stage === 'bebis') { const S = full ? size / 40 : size / 30; drawSim(c, fake, size / 2, size * .5 + 18 * S, S); }
  else if (full) { const st = STAGES[s.stage || 'ung'].s, S = size / 80; drawSim(c, fake, size / 2, size * .5 + 34 * S * st, S * st); }
  else { const S = size / 38 * (s.stage === 'barn' ? 1.05 : 1), st = STAGES[s.stage || 'ung'].s; drawSim(c, fake, size / 2, size * .56 + 49 * S * st, S); }
  R.time = old;
  return cv;
}
