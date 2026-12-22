/* Liv_Sim 2 – vädret på gatan.
 *
 * Regn: barn i regnställ som hoppar i vattenpölen framför huset (pölarna finns i tid.js och syns nu
 *       också i 3D).
 * Snö:  fotspår i snön längs trottoarerna hela vintern.
 * Isgata: någon halkar till på trottoaren.
 * Storm: löv (eller papper) som yr över gatan.
 * Dimma: tjockare dimma även i förstapersonsvyn.
 */
'use strict';

// hur blött det är: 1 när det regnar, sedan torkar pölarna upp (G.wetUntil sätts i tid.js)
function gvWet() { if (!G) return 0; if (G.weather === 'regn') return 1; return clamp(((G.wetUntil || 0) - G.t) / 120, 0, 1); }
function gvPuddle(c, x, y, rx, ry, k, wet, rain) {
  const [sx, sy] = iso(x, y, 0), [ex] = iso(x + rx, y, 0), [, ey] = iso(x, y + ry, 0), a = Math.abs(ex - sx) + Math.abs(ey - sy) * .3, b = Math.abs(ey - sy) * .9 + 3, s = Math.min(1, wet * 1.4);
  c.save(); c.globalAlpha = .75 * Math.min(1, wet * 2);
  c.beginPath(); c.ellipse(sx, sy, a * s, b * s, 0, 0, 7); c.fillStyle = '#8fb6d9'; c.fill();
  c.beginPath(); c.ellipse(sx - a * .25 * s, sy - b * .25 * s, a * .35 * s, b * .25 * s, 0, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
  if (rain) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .8; for (let j = 0; j < 2; j++) { const ph = (R.time * .9 + hash(k, j)) % 1, ox = (hash(j, k) - .5) * a, oy = (hash(k + 1, j) - .5) * b * .8; c.globalAlpha = .8 * (1 - ph); c.beginPath(); c.ellipse(sx + ox, sy + oy, 1 + ph * 7, .5 + ph * 3, 0, 0, 7); c.stroke(); } }
  c.restore();
}
function gvPrims(list) {
  if (!G) return;
  const ref = { k: 'deco' }, se = seasonOf()[0], hr = hourOf(), T = R.time, d = dayOf(), wet = gvWet(), rain = G.weather === 'regn';
  // barn i regnställ hoppar i pölen på trottoaren framför huset
  if (wet > .25 && se !== 'vinter' && hr >= 9 && hr < 18.5 && G.weather !== 'storm') for (const h of households()) {
    const K = typeof famKidsHome === 'function' ? famKidsHome(h).filter(n => n.stage === 'barn') : []; if (!K.length) continue;
    const q = homeGeo(h); if (hash(d, q.S.seed + 41) > .55) continue;
    const px = q.door + 1.6, py = q.f > 0 ? q.L.y1 + .55 : q.L.y0 - .55, n = K[d % K.length], ph = T * 3.2 + q.S.seed, z = Math.abs(Math.sin(ph)) * 22, splash = Math.abs(Math.sin(ph)) < .35;
    P1(list, ref, px - .5, py - .35, px + .5, py + .35, 3, c => { f3Mark(c, 'pol', px, py, .5, .3); gvPuddle(c, px, py, .5, .3, q.S.seed, Math.max(wet, .8), rain); });
    kidFig(list, ref, px, py, n, n.id, { z, col: { cloth: '#f6d04d', pants: '#f6d04d' }, txt: 'Hoppar i vattenpölar' });
    if (splash) P1(list, ref, px - .1, py - .1, px + .1, py + .1, 30, c => { c.fillStyle = 'rgba(160,200,235,.9)'; for (let m = 0; m < 8; m++) { const a = m / 8 * 7, r = 10 + (1 - Math.abs(Math.sin(ph)) / .35) * 8, [sx, sy] = iso(px, py, 4 + Math.sin(m) * 3); c.beginPath(); c.arc(sx + Math.cos(a) * r, sy + Math.sin(a) * r * .45 - 4, 1.6, 0, 7); c.fill(); } });
  }
  // fotspår i snön
  if (se === 'vinter') WALK_LINES.forEach((Ln, i) => {
    for (let p = Ln.a + .5; p < Ln.b - 4; p += 4.3) {
      if (hash(i * 17 + Math.round(p), 5 + Math.floor(d / 2)) > .45) continue;
      const len = 2 + hash(p, i) * 2, o = (hash(i, p + 1) - .5) * .4, x0 = Ln.v ? Ln.c + o : p, y0 = Ln.v ? p : Ln.c + o, x1 = Ln.v ? x0 : p + len, y1 = Ln.v ? p + len : y0;
      if (typeof inHomeStreet === 'function' && inHomeStreet(x0, y0)) continue;
      P1(list, ref, Math.min(x0, x1) - .1, Math.min(y0, y1) - .1, Math.max(x0, x1) + .1, Math.max(y0, y1) + .1, .5, c => {
        c.fillStyle = 'rgba(120,145,175,.42)';
        for (let s = 0, j = 0; s < len; s += .26, j++) { const sd = j % 2 ? .06 : -.06, x = Ln.v ? x0 + sd : x0 + s, y = Ln.v ? y0 + s : y0 + sd, [sx, sy] = iso(x, y, 0); c.beginPath(); c.ellipse(sx, sy, 2.4, 1.3, Ln.v ? .45 : -.45, 0, 7); c.fill(); }
      });
    }
  });
  // isgata: någon halkar till på trottoaren
  if (typeof wxNow === 'function' && wxNow('isgata') && hr >= 7 && hr < 11 && typeof pedPool === 'function') {
    const pool = pedPool(); if (pool.length) {
      const k = Math.floor(T / 7), u = (T % 7) / 7, Ln = WALK_LINES[Math.floor(hash(k, 3) * WALK_LINES.length)], p = Ln.a + 4 + hash(k, 9) * (Ln.b - Ln.a - 8), n = pool[Math.floor(hash(k, 11) * pool.length)];
      const x = Ln.v ? Ln.c : p + u * 1.2, y = Ln.v ? p + u * 1.2 : Ln.c, slip = u > .4 && u < .7;
      if (!(typeof inHomeStreet === 'function' && inHomeStreet(x, y))) {
        P1(list, ref, x - .2, y - .2, x + .2, y + .2, 42, c => { c.save(); if (slip) { const [gx, gy] = iso(x, y, 0); c.translate(gx, gy); c.rotate(Math.sin(u * 40) * .25); c.translate(-gx, -gy); } person(c, x, y, n.id, T, { s: 1.9, walk: !slip, dance: slip, dir: Ln.v ? [0, 1] : [1, 0], ...lookCol(n) }); c.restore(); });
        pedAdd(x, y, 14, n, slip ? 'Halkar på isen!' : 'Går försiktigt på isgatan');
      }
    }
  }
}
// löv eller papper som yr över skärmen i stormen
function gvStorm() {
  if (!G || UI.mode !== 'live' || typeof wxNow !== 'function' || !wxNow('storm') || (typeof venueSim !== 'undefined' && venueSim)) return;
  const c = R.c, T = R.time, W0 = R.cw, H0 = R.ch, se = seasonOf()[0], cols = se === 'host' ? ['#e2553f', '#f2a541', '#d9822b', '#c9a227'] : se === 'vinter' ? ['#fff', '#eef4fa'] : ['#5fbf6f', '#f4f1ea', '#8fd26a'];
  c.save(); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  for (let i = 0; i < 28; i++) {
    const sp = .25 + hash(i, 2) * .35, x = ((hash(i, 1) + T * sp) % 1.2 - .1) * W0, y = (hash(1, i) + Math.sin(T * 2 + i) * .04 + ((T * sp * .3 + hash(i, 5)) % 1) * .2) % 1 * H0, r = T * (3 + hash(i, 3) * 4) + i;
    c.translate(x, y); c.rotate(r); c.fillStyle = cols[i % cols.length]; c.strokeStyle = 'rgba(60,40,30,.5)'; c.lineWidth = .7;
    if (se === 'host' || i % 3) { c.beginPath(); c.ellipse(0, 0, 5, 2.4, 0, 0, 7); c.fill(); c.stroke(); } else { c.fillRect(-4, -3, 8, 6); c.strokeRect(-4, -3, 8, 6); }
    c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  }
  c.restore();
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { gvPrims(list); } catch (e) { console.warn(e); } };
  const _r = render;
  render = function () { _r.apply(this, arguments); try { gvStorm(); } catch (e) { tyst(e); } };
}
// tjockare dimma i förstapersonsvyn
if (typeof f3World === 'function') {
  const _w = f3World;
  f3World = function (px, py) {
    _w.apply(this, arguments);
    const dm = typeof wxNow === 'function' && wxNow('dimma'), fog = F3.scene && F3.scene.fog; if (!fog) return;
    if (dm) { const f = Math.min(1, (dm.until - G.t) / 60); fog.far = 34 - 21 * f; }
    else if (fog.far !== 34) fog.far = 34;
  };
}
