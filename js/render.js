/* Liv_Sim 2 – tecknad isometrisk grafik på canvas */
'use strict';

const HW = 32, HHt = 16, WALL_H = 80, WALL_CUT = 16;
const iso = (x, y, z = 0) => [(x - y) * HW, (x + y) * HHt - z];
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

const DRAW = {
  bed(B, o, D, col) {
    const w = D.w, kid = D.kid;
    B.box(.04, .12, 0, w - .08, 1.82, 9, WOOD);
    B.box(.08, .16, 9, w - .16, 1.72, 6, '#fffaf2');
    B.box(.06, .8, 15, w - .12, 1.12, 4, col, [B.rect('top', .06, .9, w - .06, 1.0, 19, 19, shade(col, .35), { s: 0 })]);
    for (let i = 0; i < w; i++) B.box(.14 + i, .2, 15, .72, .38, 6, '#fff');
    B.box(0, 0, 0, w, .12, kid ? 40 : 34, kid ? col : WOOD, kid ? [B.rect('front', .3, .12, w - .3, .12, 22, 34, '#fff', { a: .8 })] : []);
    B.box(0, 1.88, 0, w, .12, 16, WOOD);
  },
  nightstand(B, o, D, col) {
    B.box(.15, .15, 0, .7, .7, 22, col, [B.rect('front', .22, .85, .78, .85, 9, 17, shade(col, -.15))]);
    B.cyl(.5, .45, 22, .1, 4, '#f6d04d'); B.cyl(.5, .45, 26, .03, 8, METAL); B.cyl(.5, .45, 34, .14, 9, '#fff2c4', { top: .08 });
  },
  wardrobe(B, o, D, col) {
    B.box(.05, .22, 0, .9, .72, 72, col, [B.rect('front', .5, .94, .5, .94, 4, 68, OUT, { lw: 1 }),
      { f: 'front', pts: [[.43, .94, 34], [.46, .94, 34], [.46, .94, 44], [.43, .94, 44]], c: '#f6d04d' }, { f: 'front', pts: [[.54, .94, 34], [.57, .94, 34], [.57, .94, 44], [.54, .94, 44]], c: '#f6d04d' }]);
  },
  dresser(B, o, D, col) {
    B.box(.08, .3, 0, .84, .6, 26, col, [B.rect('front', .14, .9, .86, .9, 15, 16, OUT), B.rect('front', .14, .9, .86, .9, 6, 7, OUT)]);
    B.box(.22, .33, 26, .56, .07, 40, WOOD, [B.rect('front', .27, .4, .73, .4, 30, 62, GLASS), { f: 'front', pts: [[.3, .4, 52], [.38, .4, 60], [.4, .4, 56], [.33, .4, 48]], c: '#fff', s: 0, a: .7 }]);
  },
  fridge(B, o, D, col) {
    B.box(.1, .15, 0, .8, .75, 66, col, [B.rect('front', .1, .9, .9, .9, 44, 45, OUT), B.rect('front', .74, .9, .8, .9, 48, 60, METAL), B.rect('front', .74, .9, .8, .9, 26, 40, METAL),
      { f: 'front', pts: [[.2, .9, 30], [.32, .9, 30], [.32, .9, 40], [.2, .9, 40]], c: '#ffd166' }, { f: 'front', pts: [[.36, .9, 32], [.46, .9, 32], [.46, .9, 38], [.36, .9, 38]], c: '#ff7eb6' }]);
  },
  stove(B, o, D, col) {
    const on = o.on, burn = on ? '#ff5a2a' : '#4a4a58';
    B.box(.05, .08, 0, .9, .86, 24, col, [B.rect('front', .18, .94, .82, .94, 5, 17, on ? '#ffb36b' : '#2f2f3a'), B.rect('front', .2, .94, .8, .94, 19, 21, METAL),
      ...[[.3, .3], [.7, .3], [.3, .68], [.7, .68]].map(([u, v]) => ({ f: 'top', fn: (c, P) => { const [x, y] = P(u, v, 24); c.beginPath(); c.ellipse(x, y, 7, 3.6, 0, 0, 7); c.fillStyle = burn; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } }))]);
    B.box(.05, .02, 24, .9, .1, 12, col);
    if (on) B.cyl(.32, .35, 24, .17, 12, '#9aa3b2', { cap: '#d97b4a' });
  },
  counter(B, o, D, col) {
    B.box(.02, .06, 0, .96, .88, 21, col, [B.rect('front', .5, .94, .5, .94, 3, 18, OUT, { lw: 1 }), B.rect('front', .38, .94, .44, .94, 13, 16, METAL), B.rect('front', .56, .94, .62, .94, 13, 16, METAL)]);
    B.box(0, .02, 21, 1, .96, 3, '#ece6da');
  },
  sink(B, o, D, col) {
    DRAW.counter(B, o, D, col);
    B.custom(.2, .25, .6, .55, 24, 25, (c, P) => { poly(c, [P(.22, .28, 24.2), P(.78, .28, 24.2), P(.78, .78, 24.2), P(.22, .78, 24.2)], '#a9c4cf'); });
    B.box(.46, .1, 24, .08, .1, 14, METAL); B.box(.46, .18, 34, .08, .16, 3, METAL);
  },
  coffee(B, o, D, col) {
    DRAW.counter(B, o, D, '#f4f1ea');
    B.box(.28, .22, 24, .44, .36, 20, col, [B.rect('front', .36, .58, .64, .58, 28, 38, DARK)]);
    B.cyl(.5, .52, 24, .08, 8, '#fff');
  },
  table(B, o, D, col) {
    const w = D.w; legs4(B, w, 1, 17, shade(col, -.15), .1, .07);
    B.box(.04, .04, 17, w - .08, .92, 4, col);
  },
  chair(B, o, D, col) {
    legs4(B, 1, 1, 12, shade(col, -.2), .2, .06);
    B.box(.18, .2, 12, .64, .62, 4, col);
    B.box(.18, .12, 12, .64, .08, 26, col, [B.rect('back', .26, .12, .74, .12, 24, 32, shade(col, .25), { s: 0 })]);
  },
  toilet(B, o, D, col) {
    B.box(.34, .38, 0, .32, .38, 12, '#fff');
    B.cyl(.5, .58, 12, .26, 5, '#fff', { cap: '#e8f4f8', deco: (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, rx * .6, ry * .6, 0, 0, 7); c.fillStyle = '#9fd3e6'; c.fill(); } });
    B.box(.22, .06, 0, .56, .24, 32, col, [B.rect('front', .44, .3, .56, .3, 26, 28, METAL)]);
  },
  shower(B, o, D, col) {
    B.box(.04, .04, 0, .92, .92, 4, '#fff');
    B.box(.04, .02, 4, .92, .06, 74, col);
    B.box(.02, .04, 4, .06, .92, 74, col);
    B.box(.4, .1, 62, .2, .1, 4, METAL); B.cyl(.5, .3, 58, .1, 4, METAL);
    if (o.on) B.custom(.3, .25, .4, .5, 10, 58, (c, P) => { c.strokeStyle = 'rgba(160,220,255,.8)'; c.lineWidth = 1.5; const t = R.time * 6; for (let i = 0; i < 9; i++) { const u = .32 + (i % 3) * .14, v = .3 + Math.floor(i / 3) * .14, z = 56 - ((t * 20 + i * 7) % 48); const [x, y] = P(u, v, z); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 5); c.stroke(); } });
    B.box(.96, .04, 4, .04, .92, 70, GLASS, [], { alpha: .35 });
    B.box(.04, .94, 4, .92, .04, 70, GLASS, [], { alpha: .35 });
  },
  tub(B, o, D, col) {
    B.box(.05, .05, 0, .9, 1.9, 6, col);
    B.box(.05, .05, 6, .1, 1.9, 16, col); B.box(.85, .05, 6, .1, 1.9, 16, col);
    B.box(.15, .05, 6, .7, .1, 16, col); B.box(.15, 1.85, 6, .7, .1, 16, col);
    B.custom(.15, .15, .7, 1.7, 14, 15, (c, P) => { poly(c, [P(.15, .15, 15), P(.85, .15, 15), P(.85, 1.85, 15), P(.15, 1.85, 15)], o.on ? '#cdeefc' : '#e8f4f8', null); if (o.on) { c.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { const [x, y] = P(.25 + (i % 3) * .25, .4 + Math.floor(i / 3) * .5, 18); c.beginPath(); c.arc(x, y, 5 + (i % 2) * 2, 0, 7); c.fill(); } } });
    B.box(.42, .08, 22, .16, .1, 8, METAL);
  },
  basin(B, o, D, col) {
    B.cyl(.5, .4, 0, .1, 20, '#fff');
    B.box(.2, .15, 20, .6, .5, 6, col, [B.rect('top', .3, .25, .7, .55, 26, 26, '#a9c4cf', { s: 0 })]);
    B.box(.45, .15, 26, .1, .1, 8, METAL);
    B.box(.22, .02, 34, .56, .06, 30, WOOD, [B.rect('front', .26, .08, .74, .08, 37, 61, GLASS)]);
  },
  sofa(B, o, D, col) {
    const w = D.w;
    B.box(.02, .16, 0, w - .04, .8, 12, shade(col, -.1));
    for (let i = 0; i < w; i++) B.box(.12 + i, .32, 12, i === w - 1 ? .76 : .88, .6, 7, col, [B.rect('top', .2 + i, .4, .8 + i, .42, 19, 19, shade(col, .3), { s: 0, a: .6 })]);
    B.box(.02, .08, 0, w - .04, .24, 32, col);
    B.box(0, .16, 0, .14, .8, 22, shade(col, -.05)); B.box(w - .14, .16, 0, .14, .8, 22, shade(col, -.05));
  },
  armchair(B, o, D, col) { DRAW.sofa(B, o, { w: 1 }, col); },
  bench(B, o, D, col) {
    const w = D.w; legs4(B, w, 1, 12, DARK, .1, .07);
    B.box(.05, .3, 12, w - .1, .6, 4, col, [B.rect('top', .05, .5, w - .05, .5, 16, 16, OUT, { lw: 1 }), B.rect('top', .05, .7, w - .05, .7, 16, 16, OUT, { lw: 1 })]);
    B.box(.05, .18, 16, w - .1, .08, 18, col);
  },
  tv(B, o, D, col) {
    B.box(.08, .2, 0, .84, .55, 18, WOOD, [B.rect('front', .5, .75, .5, .75, 2, 16, OUT, { lw: 1 })]);
    B.box(.45, .45, 18, .1, .06, 6, DARK);
    const on = o.on && G.power;
    B.box(.02, .42, 22, .96, .08, 36, DARK, [{ f: 'front', fn: (c, P) => {
      const a = [P(.07, .5, 26), P(.93, .5, 26), P(.93, .5, 54), P(.07, .5, 54)];
      const tt = Math.floor(R.time * 1.5) % 4;
      poly(c, a, on ? ['#5fb4ff', '#ff9f6b', '#7ee09a', '#c68bff'][tt] : '#232330', null);
      if (on) { c.save(); c.globalAlpha = .5; poly(c, [P(.15, .5, 30), P(.45, .5, 30), P(.45, .5, 46), P(.15, .5, 46)], '#fff', null); c.restore(); }
    } }, { f: 'back', fn: () => { } }]);
  },
  stereo(B, o, D, col) {
    B.box(.15, .2, 0, .7, .55, 26, col, [{ f: 'front', fn: (c, P) => { for (const u of [.32, .68]) { const [x, y] = P(u, .75, 13); c.beginPath(); c.ellipse(x, y, 6, 6, 0, 0, 7); c.fillStyle = '#222'; c.fill(); c.beginPath(); c.ellipse(x, y, 2.4, 2.4, 0, 0, 7); c.fillStyle = '#777'; c.fill(); } } }]);
    B.box(.2, .3, 26, .6, .4, 8, DARK, [B.rect('top', .3, .4, .5, .6, 34, 34, o.on ? '#7ee09a' : '#555', { s: 0 })]);
  },
  bookshelf(B, o, D, col) {
    const books = [];
    for (let s = 0; s < 4; s++) { let u = .12; let i = 0; while (u < .84) { const bw = .05 + hash(o.id * 7 + s, i) * .05, bh = 10 + hash(i, o.id + s) * 5; books.push(B.rect('front', u, .86, Math.min(.88, u + bw), .86, 4 + s * 17, 4 + s * 17 + bh, ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#a05bd6', '#ff7eb6', '#f4f1ea'][Math.floor(hash(s * 13 + i, o.id) * 7)], { lw: .7 })); u += bw + .01; i++; } }
    B.box(.05, .16, 0, .9, .7, 72, col, [B.rect('front', .1, .86, .9, .86, 3, 70, shade(col, -.35)), ...books, ...[20, 37, 54].map(z => B.rect('front', .1, .86, .9, .86, z, z + 1.5, col, { s: 0 }))]);
  },
  coffeetable(B, o, D, col) { legs4(B, 1, 1, 10, shade(col, -.2), .14, .07); B.box(.08, .08, 10, .84, .84, 4, col); B.box(.3, .3, 14, .2, .14, 3, '#e2553f'); },
  aquarium(B, o, D, col) {
    B.box(.08, .2, 0, .84, .6, 24, DARK);
    B.box(.08, .2, 24, .84, .6, 28, col, [{ f: 'front', fn: (c, P) => {
      for (let i = 0; i < 3; i++) { const u = .2 + ((R.time * .15 + i * .3) % .6), z = 32 + i * 6; const [x, y] = P(u, .8, z); c.fillStyle = ['#ff8a3d', '#f6d04d', '#ff6fae'][i]; c.beginPath(); c.ellipse(x, y, 4, 2.6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x - 7, y - 3); c.lineTo(x - 7, y + 3); c.fill(); }
      const [bx, by] = P(.75, .8, 30); c.fillStyle = '#3f9f5f'; c.fillRect(bx - 1, by - 14, 2.5, 14);
    } }], { alpha: .75 });
    B.box(.06, .18, 52, .88, .64, 4, DARK);
  },
  desk(B, o, D, col) {
    B.box(.02, .1, 0, .08, .7, 22, shade(col, -.1)); B.box(.9, .1, 0, .08, .7, 22, shade(col, -.1));
    B.box(.02, .1, 22, .96, .72, 3, col);
    const on = o.on && G.power;
    B.box(.28, .18, 25, .44, .06, 24, DARK, [B.rect('front', .31, .24, .69, .24, 28, 46, on ? '#6fc3ff' : '#2a2a36', { s: 0 })]);
    B.box(.46, .24, 25, .08, .08, 3, DARK);
    B.box(.3, .5, 25, .4, .14, 2, '#ddd');
    B.box(.3, 1.02, 0, .4, .34, 14, DARK);
  },
  easel(B, o, D, col) {
    B.box(.24, .5, 0, .05, .06, 56, WOOD); B.box(.71, .5, 0, .05, .06, 56, WOOD); B.box(.47, .3, 0, .06, .06, 50, WOOD);
    B.box(.22, .56, 18, .56, .06, 3, WOOD);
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
    B.box(.14, 1.78, 0, .06, .06, 40, METAL); B.box(.8, 1.78, 0, .06, .06, 40, METAL);
    B.box(.12, 1.72, 38, .76, .14, 8, col, [B.rect('top', .3, 1.75, .7, 1.83, 46, 46, o.on ? '#7ee09a' : '#333', { s: 0 })]);
  },
  chess(B, o, D, col) {
    legs4(B, 1, 1, 18, shade(col, -.2), .2, .07);
    B.box(.12, .12, 18, .76, .76, 4, col, [{ f: 'top', fn: (c, P) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) poly(c, [P(.2 + i * .15, .2 + j * .15, 22), P(.35 + i * .15, .2 + j * .15, 22), P(.35 + i * .15, .35 + j * .15, 22), P(.2 + i * .15, .35 + j * .15, 22)], '#3b2f4a', null); } }]);
    B.box(.25, .32, 22, .1, .1, 8, '#fff'); B.box(.62, .55, 22, .1, .1, 8, DARK);
    B.box(.3, 1.12, 0, .4, .3, 14, WOOD); B.box(.3, -.42, 0, .4, .3, 14, WOOD);
  },
  crib(B, o, D, col) {
    B.box(.1, .1, 0, .8, .8, 10, col);
    B.box(.14, .14, 10, .72, .72, 3, '#fff');
    const slats = f => ({ f, fn: (c, P) => { c.strokeStyle = OUT; c.lineWidth = 1; } });
    B.box(.1, .1, 10, .8, .05, 22, col); B.box(.1, .1, 10, .05, .8, 22, col);
    B.box(.85, .1, 10, .05, .8, 22, col, [{ f: 'right', fn: (c, P) => { c.strokeStyle = OUT; c.lineWidth = 1; for (let v = .2; v < .9; v += .12) { c.beginPath(); c.moveTo(...P(.9, v, 12)); c.lineTo(...P(.9, v, 30)); c.stroke(); } } }], { alpha: .9 });
    B.box(.1, .85, 10, .8, .05, 22, col, [{ f: 'front', fn: (c, P) => { c.strokeStyle = OUT; c.lineWidth = 1; for (let u = .2; u < .9; u += .12) { c.beginPath(); c.moveTo(...P(u, .9, 12)); c.lineTo(...P(u, .9, 30)); c.stroke(); } } }], { alpha: .9 });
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
    B.cyl(.5, .5, 0, .16, 3, DARK); B.cyl(.5, .5, 3, .03, 52, METAL);
    B.cyl(.5, .5, 52, .22, 16, col, { top: .12, cap: shade(col, .4) });
  },
  painting(B, o, D, col) {
    B.box(.1, .0, 30, .8, .06, 32, WOOD, [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.15, .06, 34), P(.85, .06, 34), P(.85, .06, 58), P(.15, .06, 58)], '#bfe0ff', null);
      poly(c, [P(.15, .06, 34), P(.4, .06, 48), P(.6, .06, 38), P(.85, .06, 50), P(.85, .06, 34)], col, null);
      const [x, y] = P(.7, .06, 53); c.fillStyle = '#ffd166'; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill();
    } }]);
  },
  sculpture(B, o, D, col) { B.box(.25, .25, 0, .5, .5, 24, '#e8e2d6'); B.ball(.5, .5, 24, .16, col); B.ball(.5, .5, 50, .11, shade(col, .2)); B.ball(.6, .45, 66, .07, shade(col, -.1)); },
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
  bush(B, o, D, col) { const g = '#4fae5c'; B.ball(.5, .5, 0, .26, g); if (o.c > 0) for (let i = 0; i < 4; i++) B.ball(.32 + (i % 2) * .36, .38 + Math.floor(i / 2) * .3, 14 + i * 3, .05, col); },
  flowers(B, o, D, col) {
    B.box(.08, .08, 0, .84, .84, 4, '#8a5a3b');
    B.custom(.1, .1, .8, .8, 4, 18, (c, P) => { for (let i = 0; i < 9; i++) { const u = .2 + (i % 3) * .3, v = .2 + Math.floor(i / 3) * .3; const [x, y] = P(u, v, 4); c.strokeStyle = '#3f9f5f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 9); c.stroke(); c.fillStyle = i % 2 ? col : shade(col, .4); c.beginPath(); c.arc(x, y - 11, 3.4, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = .8; c.stroke(); } });
  },
  grill(B, o, D, col) {
    B.box(.3, .3, 0, .05, .05, 22, DARK); B.box(.65, .3, 0, .05, .05, 22, DARK); B.box(.47, .65, 0, .05, .05, 22, DARK);
    B.cyl(.5, .45, 20, .26, 8, col, { cap: '#333' });
    if (o.on) B.custom(.4, .4, .2, .2, 30, 50, (c, P) => { const [x, y] = P(.5, .45, 30); c.fillStyle = 'rgba(200,200,200,.6)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + Math.sin(R.time * 3 + i) * 4, y - ((R.time * 20 + i * 8) % 24), 4, 0, 7); c.fill(); } });
  },
  swing(B, o, D, col) {
    B.box(.05, .45, 0, .06, .1, 62, col); B.box(1.89, .45, 0, .06, .1, 62, col);
    B.box(.05, .45, 62, 1.9, .1, 5, col);
    const busy = G.sims.some(s => s.cur && s.cur.obj === o.id && s.anim === 'swing');
    if (!busy) { B.box(.8, .42, 18, .4, .16, 3, '#3fa7d6'); B.box(.82, .48, 21, .02, .02, 41, DARK); B.box(1.16, .48, 21, .02, .02, 41, DARK); }
  },
  hedge(B, o, D, col) { B.box(.04, .2, 0, .92, .6, 24, col); B.ball(.25, .5, 18, .14, shade(col, .1)); B.ball(.7, .5, 18, .14, shade(col, .05)); },
  rug() { }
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
function drawRugs(c) {
  for (const o of G.objs) {
    if (o.t !== 'matta') continue;
    const D = OBJ[o.t], col = D.cols[o.c % D.cols.length], [cx, cy] = objCenter(o), [w, d] = objDims(o);
    const [sx, sy] = iso(cx, cy);
    c.beginPath(); c.ellipse(sx, sy, (w + d) * 16 * .92, (w + d) * 8 * .92, 0, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.3; c.stroke();
    c.beginPath(); c.ellipse(sx, sy, (w + d) * 11, (w + d) * 5.5, 0, 0, 7); c.strokeStyle = shade(col, .45); c.lineWidth = 3; c.stroke();
    c.beginPath(); c.ellipse(sx, sy, (w + d) * 5, (w + d) * 2.5, 0, 0, 7); c.fillStyle = shade(col, .25); c.fill();
  }
  for (const p of G.puddles) { const [sx, sy] = iso(p.x + .5, p.y + .5); c.beginPath(); c.ellipse(sx, sy, 16, 7, .1, 0, 7); c.fillStyle = 'rgba(240,220,90,.75)'; c.fill(); c.strokeStyle = 'rgba(180,160,40,.6)'; c.stroke(); }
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
          if (P.s && z1 - z0 > 20) { c.save(); c.globalAlpha = .25; c.strokeStyle = '#fff'; c.lineWidth = 3; for (let a = a0 + .12; a < a1; a += .25) { const p0 = kind === 'h' ? iso(x + a, y + T, z0 + 2) : iso(x + T, y + a, z0 + 2), p1 = kind === 'h' ? iso(x + a, y + T, z1 - 2) : iso(x + T, y + a, z1 - 2); c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.stroke(); } c.restore(); }
          if (P.ext && z1 - z0 > 20) { c.save(); c.globalAlpha = .12; c.strokeStyle = OUT; c.lineWidth = 1; for (let zz = z0 + 10; zz < z1; zz += 10) { const p0 = kind === 'h' ? iso(x + a0, y + T, zz) : iso(x + T, y + a0, zz), p1 = kind === 'h' ? iso(x + a1, y + T, zz) : iso(x + T, y + a1, zz); c.beginPath(); c.moveTo(...p0); c.lineTo(...p1); c.stroke(); } c.restore(); }
          if (extra) extra(c);
        } });
      };
      if (w[0] === 2) { // dörr
        seg(0, .18, 0, h); seg(.82, 1, 0, h);
        if (h > 62) seg(.18, .82, 62, h);
        const open = G.sims.some(s => present(s) && Math.abs(s.x - (kind === 'h' ? x + .5 : x)) < 1 && Math.abs(s.y - (kind === 'h' ? y : y + .5)) < 1);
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
function simPrim(s, list) {
  if (!present(s)) return;
  const S = STAGES[s.stage].s;
  let z0 = 0;
  if (s.pose === 'sit') z0 = 20; else if (s.pose === 'lie') z0 = s.stage === 'bebis' ? 13 : 16; else if (s.pose === 'bath') z0 = 6; else if (s.pose === 'run') z0 = 7;
  const r = .15, [sx, sy] = iso(s.x, s.y, z0);
  const hgt = s.pose === 'lie' ? 16 : 64 * S;
  list.push({ x0: s.x - r, x1: s.x + r, y0: s.y - r, y1: s.y + r, z0, z1: z0 + hgt, sim: s, ref: { k: 'sim', id: s.id },
    sb: s.pose === 'lie' ? [sx - 34, sy - 26, sx + 34, sy + 16] : [sx - 18 * S, sy - 72 * S, sx + 18 * S, sy + 4],
    draw: c => drawSim(c, s, sx, sy, S * (s.stage === 'bebis' ? 1.1 : 1)) });
}
function foodPrims(list) {
  for (const f of G.food) {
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
    const y = 13.5, x = car.x;
    list.push({ x0: x - 1, x1: x + 1, y0: y - .4, y1: y + .4, z0: 0, z1: 40, ref: { k: 'deco' }, draw: c => {
      const col = car.kind === 'bus' ? '#f6c02a' : car.c, len = car.kind === 'bus' ? 1.5 : 1;
      drawBox(c, x - len, y - .35, 4, x + len, y + .35, 20, col);
      drawBox(c, x - len * .6, y - .3, 20, x + len * .55, y + .3, car.kind === 'bus' ? 34 : 32, car.kind === 'bus' ? col : shade(col, .1), { left: '#bfe0ff', right: '#9fc8ee' });
      for (const wx of [x - len * .6, x + len * .6]) { const [sx, sy] = iso(wx, y + .36, 5); c.beginPath(); c.ellipse(sx, sy, 6, 6, 0, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); c.beginPath(); c.arc(sx, sy, 2.5, 0, 7); c.fillStyle = '#aaa'; c.fill(); }
      if (car.kind === 'bus') { const [sx, sy] = iso(x, y + .36, 14); c.font = 'bold 8px Nunito,sans-serif'; c.fillStyle = OUT; c.textAlign = 'center'; c.fillText('SKOLA', sx, sy); }
    } });
  }
}

// ---- sortering (målarens algoritm med topologisk ordning) ---------------------------------------
function screenBox(p) {
  if (p.sb) return p.sb;
  const a = iso(p.x0, p.y1, 0)[0], b = iso(p.x1, p.y0, 0)[0], top = (p.x0 + p.y0) * HHt - p.z1, bot = (p.x1 + p.y1) * HHt - p.z0;
  return (p.sb = [a - 4, top - 4, b + 4, bot + 4]);
}
function before(a, b) {
  const E = 1e-4;
  if (a.x1 <= b.x0 + E) return -1; if (b.x1 <= a.x0 + E) return 1;
  if (a.y1 <= b.y0 + E) return -1; if (b.y1 <= a.y0 + E) return 1;
  if (a.z1 <= b.z0 + E) return -1; if (b.z1 <= a.z0 + E) return 1;
  return (a.x0 + a.x1 + a.y0 + a.y1) - (b.x0 + b.x1 + b.y0 + b.y1) <= 0 ? -1 : 1;
}
function sortPrims(list) {
  const n = list.length, adj = Array.from({ length: n }, () => []), indeg = new Int32Array(n);
  const sbs = list.map(screenBox);
  for (let i = 0; i < n; i++) { const A = sbs[i]; for (let j = i + 1; j < n; j++) { const B = sbs[j]; if (A[2] <= B[0] || B[2] <= A[0] || A[3] <= B[1] || B[3] <= A[1]) continue; const o = before(list[i], list[j]); if (o < 0) { adj[i].push(j); indeg[j]++; } else { adj[j].push(i); indeg[i]++; } } }
  const key = list.map(p => p.x0 + p.x1 + p.y0 + p.y1 + p.z0 * .0005);
  const out = [], done = new Uint8Array(n);
  let ready = []; for (let i = 0; i < n; i++) if (!indeg[i]) ready.push(i);
  while (out.length < n) {
    if (!ready.length) { let m = -1; for (let i = 0; i < n; i++) if (!done[i] && (m < 0 || key[i] < key[m])) m = i; ready.push(m); indeg[m] = 0; }
    let bi = 0; for (let k = 1; k < ready.length; k++) if (key[ready[k]] < key[ready[bi]]) bi = k;
    const i = ready[bi]; ready.splice(bi, 1); if (done[i]) continue; done[i] = 1; out.push(list[i]);
    for (const j of adj[i]) if (!done[j] && --indeg[j] === 0) ready.push(j);
  }
  return out;
}

// ---- ljus och himmel ---------------------------------------------------------------------------
function darkness() { const h = hourOf(); if (h >= 7.5 && h <= 18) return 0; if (h > 18 && h < 21.5) return (h - 18) / 3.5 * .55; if (h >= 21.5 || h < 5) return .55; return (7.5 - h) / 2.5 * .55; }
function skyColor() { const d = darkness(); return mix(G.weather === 'regn' || G.weather === 'sno' ? '#b8c6d6' : '#9fd8ff', '#22305e', d / .55); }
function bgColor() { const d = darkness(); return mix(seasonOf()[0] === 'vinter' ? '#dfe9ee' : '#bfe6a8', '#1d2747', d / .6); }

// ---- huvudritning -------------------------------------------------------------------------------
function resize() {
  const cv = R.cv; R.dpr = Math.min(2, window.devicePixelRatio || 1);
  R.cw = cv.clientWidth; R.ch = cv.clientHeight; cv.width = Math.round(R.cw * R.dpr); cv.height = Math.round(R.ch * R.dpr);
}
function worldToScreen(wx, wy, z = 0) { const [px, py] = iso(wx, wy, z); return [(px - R.cam.x) * R.cam.z + R.cw / 2, (py - R.cam.y) * R.cam.z + R.ch / 2]; }
function screenToWorld(sx, sy) {
  const px = (sx - R.cw / 2) / R.cam.z + R.cam.x, py = (sy - R.ch / 2) / R.cam.z + R.cam.y;
  const a = px / HW, b = py / HHt; return [(a + b) / 2, (b - a) / 2];
}
function render(rdt) {
  const c = R.c; R.time += rdt;
  if (worldDirty) rebuildWorld();
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  c.fillStyle = bgColor(); c.fillRect(0, 0, R.cw, R.ch);
  const z = R.cam.z;
  c.setTransform(R.dpr * z, 0, 0, R.dpr * z, R.dpr * (R.cw / 2 - R.cam.x * z), R.dpr * (R.ch / 2 - R.cam.y * z));
  c.lineJoin = 'round'; c.lineCap = 'round';
  drawGround(c);
  drawRugs(c);
  // markeringsring under vald figur
  const sel = selSim();
  if (sel && present(sel) && UI.mode === 'live') { const [sx, sy] = iso(sel.x, sel.y, sel.pose === 'sit' ? 0 : 0); const p = 1 + Math.sin(R.time * 4) * .06; c.beginPath(); c.ellipse(sx, sy, 17 * p, 8.5 * p, 0, 0, 7); c.fillStyle = moodColor(sel.mood) + '66'; c.fill(); c.strokeStyle = moodColor(sel.mood); c.lineWidth = 2.5; c.stroke(); }
  if (R.overlayFloor) R.overlayFloor(c);
  // primitiver
  const list = [];
  neighborPrims(list);
  wallPrims(list);
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || o.t === 'matta' || o.hidden) continue;
    const B = Builder(o); (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[(o.c || 0) % D.cols.length]);
    if (R.ghostId === o.id) B.prims.forEach(p => { const d = p.draw; p.draw = cc => { cc.save(); cc.globalAlpha = .45; d(cc); cc.restore(); }; });
    list.push(...B.prims);
  }
  if (R.ghost) list.push(...R.ghost);
  for (const s of G.sims) simPrim(s, list);
  foodPrims(list); carPrims(list);
  // kulling
  const [vx0, vy0] = [R.cam.x - R.cw / 2 / z - 80, R.cam.y - R.ch / 2 / z - 140], [vx1, vy1] = [R.cam.x + R.cw / 2 / z + 80, R.cam.y + R.ch / 2 / z + 80];
  const vis = list.filter(p => { const b = screenBox(p); return !(b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1); });
  const sorted = sortPrims(vis);
  for (const p of sorted) p.draw(c);
  R.drawn = sorted;
  if (R.overlayWorld) R.overlayWorld(c);
  // partiklar i världen
  drawFx(c, rdt);
  // natt
  const d = darkness();
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  if (d > 0) {
    c.save(); c.globalCompositeOperation = 'multiply'; c.fillStyle = mix('#ffffff', '#3a3f86', d / .55); c.fillRect(0, 0, R.cw, R.ch); c.restore();
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const o of G.objs) {
      const D = OBJ[o.t]; let lr = 0, lc = '255,210,130', zz = 60;
      if (D.light && G.power) lr = 150; else if (o.t === 'nattduksbord' && G.power) { lr = 70; zz = 36; } else if ((o.t === 'tv' || o.t === 'dator') && o.on && G.power) { lr = 80; lc = '120,180,255'; zz = 40; } else if (o.t === 'stove' && o.on) { lr = 40; lc = '255,120,60'; }
      if (!lr) continue;
      const [cx, cy] = objCenter(o), [sx, sy] = worldToScreen(cx, cy, zz), rr = lr * z;
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(${lc},${.42 * d / .55})`); g.addColorStop(1, `rgba(${lc},0)`);
      c.fillStyle = g; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2);
    }
    // gatlampor
    for (const lx of [2, 9, 16]) { const [sx, sy] = worldToScreen(lx, 12.2, 70), rr = 120 * z; const g = c.createRadialGradient(sx, sy + 40 * z, 0, sx, sy + 40 * z, rr); g.addColorStop(0, `rgba(255,220,150,${.35 * d / .55})`); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; c.fillRect(sx - rr, sy - rr + 40 * z, rr * 2, rr * 2); }
    c.restore();
  }
  drawWeather(c, rdt);
  // bubblor och markör ovanpå
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  for (const s of G.sims) drawOverlay(c, s, sel);
  if (R.overlayTop) R.overlayTop(c);
}
function drawOverlay(c, s, sel) {
  if (!present(s)) return;
  const S = STAGES[s.stage].s, head = s.pose === 'lie' ? 24 : s.pose === 'sit' ? 66 * S + 6 : 76 * S;
  const zb = s.pose === 'sit' ? 20 : s.pose === 'lie' ? 16 : 0;
  const [sx, sy] = worldToScreen(s.x, s.y, zb + head);
  const z = R.cam.z;
  if (s === sel && UI.mode === 'live') {
    const bob = Math.sin(R.time * 3) * 3, y = sy - 16 * z + bob;
    c.beginPath(); c.moveTo(sx, y + 9 * z); c.lineTo(sx - 7 * z, y - 2 * z); c.lineTo(sx + 7 * z, y - 2 * z); c.closePath();
    c.fillStyle = moodColor(s.mood); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
  }
  if (s.bub && performance.now() < s.bub.real) {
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
  const L = s.look, skin = SKINS[L.skin % SKINS.length], hair = HAIRC[L.hc % HAIRC.length], cloth = CLOTHC[L.oc % CLOTHC.length], pants = CLOTHC[(L.pc ?? 8) % CLOTHC.length];
  const t = R.time + s.id * .37;
  // riktning på skärmen
  const sdx = s.dir[0] - s.dir[1], sdy = s.dir[0] + s.dir[1];
  const back = sdy < -0.05, flip = sdx < 0;
  const pose = s.pose, anim = s.anim;
  c.save(); c.translate(x, y);
  // skugga
  if (pose !== 'lie' && pose !== 'bath') { c.beginPath(); c.ellipse(0, 0, 13 * S, 5.5 * S, 0, 0, 7); c.fillStyle = 'rgba(40,30,60,.22)'; c.fill(); }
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
  if (pose === 'swing') { c.rotate(Math.sin(t * 2.5) * .35); }
  const sit = pose === 'sit' || pose === 'swing';
  c.translate(0, -bob);
  const out = () => { c.strokeStyle = OUT; c.lineWidth = 1.6 / S; c.stroke(); };
  const rr = (x0, y0, w, h, r, fill) => { c.beginPath(); c.roundRect(x0, y0, w, h, r); c.fillStyle = fill; c.fill(); out(); };
  const hipY = sit ? -12 : -18, shoulderY = hipY - 19;
  const elder = s.stage === 'aldre';
  // ben
  if (pose !== 'bath') {
    const legC = L.outfit === 'overall' ? cloth : L.outfit === 'klanning' ? skin : pants;
    if (sit) {
      rr(-bodyW / 2 + 1, hipY - 3, 7, 8, 3, legC); rr(bodyW / 2 - 8, hipY - 3, 7, 8, 3, legC);
      rr(-bodyW / 2 + 1, hipY + 2, 6.5, 10, 3, legC); rr(bodyW / 2 - 7.5, hipY + 2, 6.5, 10, 3, legC);
      rr(-bodyW / 2, hipY + 10, 8.5, 4.5, 2.2, '#3b3b48'); rr(bodyW / 2 - 8.5, hipY + 10, 8.5, 4.5, 2.2, '#3b3b48');
    } else {
      for (const side of [-1, 1]) {
        const ph = side * sw; const lift = Math.max(0, ph) * 3;
        c.save(); c.translate(side * 4.2, hipY);
        rr(-3.2, 0, 6.4, -hipY - 1 - lift, 3, legC);
        rr(-4 + ph * 1.5, -hipY - 4 - lift, 8.5, 4.5, 2.2, '#3b3b48');
        c.restore();
      }
    }
  }
  // kropp
  const bTop = shoulderY, bH = hipY - shoulderY + (L.outfit === 'klanning' && !sit ? 8 : 3);
  c.beginPath();
  if (L.outfit === 'klanning') { c.moveTo(-bodyW / 2 + 2, bTop); c.lineTo(bodyW / 2 - 2, bTop); c.lineTo(bodyW / 2 + 4, bTop + bH); c.lineTo(-bodyW / 2 - 4, bTop + bH); c.closePath(); }
  else c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6);
  c.fillStyle = cloth; c.fill(); out();
  if (!back) {
    if (L.outfit === 'kavaj') { c.beginPath(); c.moveTo(-3, bTop); c.lineTo(0, bTop + 9); c.lineTo(3, bTop); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(0, bTop + 9); c.lineTo(0, hipY); c.strokeStyle = shade(cloth, -.3); c.lineWidth = 1; c.stroke(); c.fillStyle = '#e2553f'; c.fillRect(-1, bTop + 2, 2, 7); }
    if (L.outfit === 'randig') { c.save(); c.beginPath(); c.roundRect(-bodyW / 2, bTop, bodyW, bH, 6); c.clip(); c.fillStyle = 'rgba(255,255,255,.6)'; for (let yy = bTop + 3; yy < hipY + 3; yy += 5) c.fillRect(-bodyW, yy, bodyW * 2, 2.2); c.restore(); }
    if (L.outfit === 'hoodie') { c.beginPath(); c.roundRect(-5, hipY - 7, 10, 5, 2); c.fillStyle = shade(cloth, -.12); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, bTop + 1); c.lineTo(-2, bTop + 7); c.moveTo(2, bTop + 1); c.lineTo(2, bTop + 7); c.stroke(); }
    if (L.outfit === 'overall') { c.fillStyle = shade(cloth, .25); c.fillRect(-bodyW / 2 + 2, bTop + 1, bodyW - 4, 6); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(-4, bTop + 8, 1.5, 0, 7); c.arc(4, bTop + 8, 1.5, 0, 7); c.fill(); }
    if (L.outfit === 'tshirt') { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, bTop + 8, 3, 0, 7); c.fill(); }
  }
  // armar
  const arm = (side, ang, len = 15) => {
    c.save(); c.translate(side * (bodyW / 2 - 1), shoulderY + 3); c.rotate(ang * side);
    rr(-3, -2, 6, len, 3, L.outfit === 'tshirt' || L.outfit === 'klanning' ? skin : cloth);
    if (L.outfit === 'tshirt' || L.outfit === 'klanning') rr(-3.2, -2.5, 6.4, 6, 3, cloth);
    c.beginPath(); c.arc(0, len - 1, 3.4, 0, 7); c.fillStyle = skin; c.fill(); out();
    c.restore();
  };
  let aL = .12, aR = .12;
  if (walk) { aL = .1 + sw * .45; aR = .1 - sw * .45; }
  const hands = ['use', 'cook', 'type', 'paint', 'game', 'read', 'eat', 'guitar', 'piano', 'rock', 'cuddle'].includes(anim);
  if (hands) { aL = -.55 + Math.sin(t * (anim === 'type' || anim === 'piano' ? 14 : 5)) * .12; aR = -.55 - Math.sin(t * (anim === 'cook' ? 6 : 14)) * .12; }
  if (anim === 'eat') { aR = -1.9 + Math.max(0, Math.sin(t * 3)) * 1.2; aL = -.5; }
  if (anim === 'talk') { aR = -.3 + Math.sin(t * 4) * .4; }
  if (anim === 'dance') { aL = -2.4 + Math.sin(t * 6) * .5; aR = -2.4 - Math.sin(t * 6) * .5; }
  if (anim === 'wave') { aR = -2.6 + Math.sin(t * 10) * .3; }
  if (anim === 'watch') { aL = .3; aR = .3; }
  if (pose === 'run') { aL = -.2 + sw * .9; aR = -.2 - sw * .9; }
  if (pose === 'swing') { aL = -2.8; aR = -2.8; }
  arm(-1, aL); if (!back) { } arm(1, aR);
  // föremål i händerna
  if (!back) {
    if (s.carry && ['plate', 'pizza'].includes(s.carry.k)) { c.beginPath(); c.ellipse(0, shoulderY + 12, 9, 3.5, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); out(); c.fillStyle = s.carry.pizza ? '#f2a541' : '#e98a3f'; c.beginPath(); c.ellipse(0, shoulderY + 10.5, 6, 2.4, 0, 0, 7); c.fill(); }
    if ((s.carry && s.carry.k === 'book') || anim === 'read') { rr(-8, shoulderY + 7, 16, 11, 2, ['#e2553f', '#3fa7d6', '#5fbf6f', '#a05bd6'][(s.carry && s.carry.c) || 0]); c.fillStyle = '#fff'; c.fillRect(-.5, shoulderY + 8, 1, 9); }
    if (anim === 'guitar') { c.save(); c.translate(2, shoulderY + 14); c.rotate(-.5); c.fillStyle = '#e2553f'; c.beginPath(); c.ellipse(0, 0, 8, 6.5, 0, 0, 7); c.fill(); out(); c.fillStyle = '#5a3a20'; c.fillRect(6, -2, 16, 3.5); c.restore(); }
    if (anim === 'paint') { c.fillStyle = '#c98d5a'; c.save(); c.translate(bodyW / 2 + 2, shoulderY + 4); c.rotate(-.8 + Math.sin(t * 5) * .3); c.fillRect(-1, -12, 2, 12); c.fillStyle = '#e2553f'; c.fillRect(-1.5, -14, 3, 3); c.restore(); }
    if (anim === 'game') { rr(-7, shoulderY + 8, 14, 7, 3, '#3b3b48'); }
  }
  // huvud
  const hy = shoulderY - 12 + (elder ? 1 : 0), hr = s.stage === 'barn' ? 13 : 12;
  if (L.hair === 'lang' || L.hair === 'tofsar' || L.hair === 'hast') { // hår bakom
    c.fillStyle = hair; c.beginPath();
    if (L.hair === 'lang') { c.roundRect(-hr - 1, hy - 4, hr * 2 + 2, hr + 12, 7); c.fill(); out(); }
    if (L.hair === 'hast' && !back) { c.ellipse(hr - 2, hy + 4, 4, 9, -.3, 0, 7); c.fill(); out(); }
    if (L.hair === 'tofsar') { c.ellipse(-hr - 2, hy + 2, 4.5, 7, .3, 0, 7); c.ellipse(hr + 2, hy + 2, 4.5, 7, -.3, 0, 7); c.fill(); out(); }
  }
  c.beginPath(); c.ellipse(-hr + 1, hy + 1, 3, 3.6, 0, 0, 7); c.ellipse(hr - 1, hy + 1, 3, 3.6, 0, 0, 7); c.fillStyle = skin; c.fill(); out();
  c.beginPath(); c.arc(0, hy, hr, 0, 7); c.fillStyle = skin; c.fill(); out();
  // ansikte
  if (!back) {
    const emo = s.emo, sleep = s.pose === 'lie' && s.anim === 'sleep', blink = sleep || (Math.sin(t * 1.3) > .985);
    const ex = 4.6, ey = hy + 1, lookX = 1.2;
    if (blink) { c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath(); c.arc(-ex + lookX, ey, 2.4, .2, Math.PI - .2); c.moveTo(ex + lookX + 2.4, ey); c.arc(ex + lookX, ey, 2.4, .2, Math.PI - .2); c.stroke(); }
    else {
      for (const sx of [-ex, ex]) { c.beginPath(); c.ellipse(sx + lookX, ey, 2.9, 3.6, 0, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(sx + lookX + .7, ey + .4, 2.1, 0, 7); c.fillStyle = EYEC[L.eye % EYEC.length]; c.fill(); c.beginPath(); c.arc(sx + lookX + 1.3, ey - .4, .8, 0, 7); c.fillStyle = '#fff'; c.fill(); }
      if (L.lash) { c.strokeStyle = OUT; c.lineWidth = 1.1; c.beginPath(); for (const sx of [-ex, ex]) { c.moveTo(sx + lookX + 2.6, ey - 2.6); c.lineTo(sx + lookX + 4, ey - 3.8); } c.stroke(); }
    }
    // ögonbryn
    c.strokeStyle = shade(hair, -.2); c.lineWidth = 1.6;
    const brow = { arg: [.35, 0], ledsen: [-.35, 0], spand: [-.2, 0], generad: [-.25, 0], flortig: [.15, -1] }[emo] || [0, 0];
    c.beginPath(); c.moveTo(-ex + lookX - 2.6, ey - 5.2 - brow[0] * 3); c.lineTo(-ex + lookX + 2.4, ey - 5.2 + brow[0] * 3 + brow[1]); c.moveTo(ex + lookX - 2.4, ey - 5.2 + brow[0] * 3 + brow[1]); c.lineTo(ex + lookX + 2.6, ey - 5.2 - brow[0] * 3); c.stroke();
    // kinder
    if (['flortig', 'generad', 'strålande'].includes(emo) || s.stage === 'barn') { c.fillStyle = 'rgba(255,120,140,.45)'; c.beginPath(); c.ellipse(-ex - 1, ey + 4.5, 2.6, 1.6, 0, 0, 7); c.ellipse(ex + 3, ey + 4.5, 2.6, 1.6, 0, 0, 7); c.fill(); }
    // mun
    c.strokeStyle = OUT; c.lineWidth = 1.5; c.beginPath();
    const my = hy + 7, mx = lookX;
    if (anim === 'talk' && Math.sin(t * 14) > 0 || anim === 'eat' && Math.sin(t * 3) > .3) { c.ellipse(mx, my, 2.2, 1.8, 0, 0, 7); c.fillStyle = '#8a2b3a'; c.fill(); c.stroke(); }
    else if (['glad', 'strålande', 'flortig', 'energisk', 'inspirerad'].includes(emo)) { c.arc(mx, my - 1.5, 3.2, .3, Math.PI - .3); c.stroke(); if (emo === 'strålande') { c.fillStyle = '#fff'; c.fill(); } }
    else if (['ledsen', 'arg', 'obekvam', 'trott'].includes(emo)) { c.arc(mx, my + 2.5, 3, Math.PI + .5, -.5); c.stroke(); }
    else if (emo === 'generad' || emo === 'spand') { c.moveTo(mx - 3, my); c.quadraticCurveTo(mx - 1.5, my - 1.5, mx, my); c.quadraticCurveTo(mx + 1.5, my + 1.5, mx + 3, my); c.stroke(); }
    else { c.moveTo(mx - 2.4, my); c.lineTo(mx + 2.4, my); c.stroke(); }
    if (L.glasses) { c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.arc(-ex + lookX, ey, 3.8, 0, 7); c.moveTo(ex + lookX + 3.8, ey); c.arc(ex + lookX, ey, 3.8, 0, 7); c.moveTo(-ex + lookX + 3.8, ey); c.lineTo(ex + lookX - 3.8, ey); c.stroke(); }
    if (elder) { c.strokeStyle = 'rgba(59,47,74,.35)'; c.lineWidth = .8; c.beginPath(); c.moveTo(-ex - 5, ey + 1); c.lineTo(-ex - 3.5, ey + 2.5); c.moveTo(ex + 6, ey + 1); c.lineTo(ex + 4.5, ey + 2.5); c.stroke(); }
  }
  // hår framför
  c.fillStyle = hair;
  const H0 = hy - hr;
  const hairPath = () => { c.fill(); out(); };
  switch (L.hair) {
    case 'flint': if (!back) { c.beginPath(); c.arc(0, hy, hr, Math.PI * 1.05, Math.PI * 1.15); } else { c.beginPath(); c.ellipse(0, hy + 5, hr - 1, 5, 0, 0, Math.PI); hairPath(); } break;
    case 'kort': c.beginPath(); c.moveTo(-hr - .5, hy + (back ? 6 : -1)); c.quadraticCurveTo(-hr, H0 - 3, 0, H0 - 3); c.quadraticCurveTo(hr, H0 - 3, hr + .5, hy + (back ? 6 : -1)); if (!back) { c.quadraticCurveTo(hr - 2, hy - 6, 4, hy - 7); c.quadraticCurveTo(-4, hy - 4, -hr - .5, hy - 1); } else c.quadraticCurveTo(0, hy + 9, -hr - .5, hy + 6); hairPath(); break;
    case 'lugg': c.beginPath(); c.moveTo(-hr - 1, hy + (back ? 8 : 2)); c.quadraticCurveTo(-hr - 1, H0 - 3, 0, H0 - 3); c.quadraticCurveTo(hr + 1, H0 - 3, hr + 1, hy + (back ? 8 : 2)); if (!back) { c.lineTo(hr - 2, hy - 4); c.quadraticCurveTo(0, hy - 2, -hr + 2, hy - 4); } else c.quadraticCurveTo(0, hy + 10, -hr - 1, hy + 8); hairPath(); break;
    case 'lockar': c.beginPath(); for (let a = Math.PI * .95; a <= Math.PI * 2.05; a += .45) { const px = Math.cos(a) * hr, py = hy + Math.sin(a) * hr - 1; c.moveTo(px + 4.5, py); c.arc(px, py, 4.5, 0, 7); } if (back) for (let a = 0; a <= Math.PI; a += .7) { const px = Math.cos(a) * (hr - 2), py = hy + Math.sin(a) * 4 + 2; c.moveTo(px + 4, py); c.arc(px, py, 4, 0, 7); } hairPath(); break;
    case 'afro': c.beginPath(); c.arc(0, hy - 4, hr + 6, Math.PI * .85, Math.PI * 2.15); if (back) c.arc(0, hy, hr + 5, 0, Math.PI); else c.quadraticCurveTo(0, hy - 8, -hr - 4, hy + 2); hairPath(); break;
    case 'spikar': c.beginPath(); c.moveTo(-hr, hy); for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI, px = Math.cos(a) * (hr + 5), py = hy - 2 + Math.sin(a) * (hr + 5); const a2 = Math.PI + (i + .5) / 6 * Math.PI; c.lineTo(px, py); if (i < 6) c.lineTo(Math.cos(a2) * (hr - 1), hy - 2 + Math.sin(a2) * (hr - 1)); } if (back) c.quadraticCurveTo(0, hy + 8, -hr, hy); c.closePath(); hairPath(); break;
    case 'knut': c.beginPath(); c.arc(0, H0 - 2, 5.5, 0, 7); hairPath(); c.beginPath(); c.moveTo(-hr - .5, hy + (back ? 6 : 0)); c.quadraticCurveTo(-hr, H0 - 1, 0, H0 - 1); c.quadraticCurveTo(hr, H0 - 1, hr + .5, hy + (back ? 6 : 0)); if (!back) c.quadraticCurveTo(0, hy - 7, -hr - .5, hy); else c.quadraticCurveTo(0, hy + 8, -hr - .5, hy + 6); hairPath(); break;
    case 'hast': case 'tofsar': case 'lang': default:
      c.beginPath(); c.moveTo(-hr - 1, hy + (back ? 10 : 2)); c.quadraticCurveTo(-hr - 1, H0 - 3, 0, H0 - 3); c.quadraticCurveTo(hr + 1, H0 - 3, hr + 1, hy + (back ? 10 : 2));
      if (!back) { c.quadraticCurveTo(hr - 1, hy - 7, 2, hy - 7); c.quadraticCurveTo(-6, hy - 6, -hr - 1, hy + 2); } else c.quadraticCurveTo(0, hy + 12, -hr - 1, hy + 10);
      hairPath(); break;
  }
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
  c.beginPath(); c.ellipse(0, 4, 11, 8, 0, 0, 7); c.fillStyle = s.g === 'k' ? '#ffc4d8' : s.g === 'm' ? '#bcd9f7' : '#fde8a0'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.arc(0, -6, 8.5, 0, 7); c.fillStyle = skin; c.fill(); c.stroke();
  c.fillStyle = hair; c.beginPath(); c.arc(0, -13, 3, 0, 7); c.fill();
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
  const fake = { ...s, pose: 'stand', anim: null, dir: [1, 1], carry: null, bub: null, crying: false, sleepUntil: 0, emo: s.emo || 'glad' };
  const old = R.time; R.time = 0;
  if (s.stage === 'bebis') { const S = full ? size / 40 : size / 30; drawSim(c, fake, size / 2, size * .5 + 18 * S, S); }
  else if (full) { const st = STAGES[s.stage || 'ung'].s, S = size / 80; drawSim(c, fake, size / 2, size * .5 + 34 * S * st, S * st); }
  else { const S = size / 38 * (s.stage === 'barn' ? 1.05 : 1), st = STAGES[s.stage || 'ung'].s; drawSim(c, fake, size / 2, size * .56 + 49 * S * st, S); }
  R.time = old;
  return cv;
}
