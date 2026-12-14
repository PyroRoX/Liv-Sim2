/* Liv_Sim 2 – grannarnas vardag syns ute på gatan.
 *
 * På vardagsmorgnar går de vuxna ut till bilen (eller mot busshållplatsen) med portföljen, och på
 * eftermiddagen kommer de hem igen, ibland med matkassar. Pensionärerna hämtar posten i brevlådan på
 * förmiddagen och tar en sväng med rollatorn. Barnen med ryggsäck finns redan i grannliv.js.
 */
'use strict';

// vägen från ytterdörren ut till trottoaren och en bit längs den (mot busshållplatsen)
function vdRoute(q) {
  const r = schoolRoute(q), pts = r.slice(0, q.f > 0 ? 2 : 5), [lx, ly] = pts[pts.length - 1];
  pts.push([lx - 4.5, ly]); return pts;
}
// en vuxen som går, med portfölj eller matkassar i händerna (lådorna syns också i 3D)
function vdWalker(list, ref, x, y, dir, n, k, what, txt) {
  P1(list, ref, x - .25, y - .25, x + .25, y + .25, 44, c => {
    const sc = n.stage === 'aldre' ? 1.8 : 1.9, L0 = lookCol(n), px = -dir[1], py = dir[0], l = Math.hypot(px, py) || 1, sx = px / l * .2, sy = py / l * .2;
    person(c, x, y, k, R.time, { s: sc, walk: 1, dir, ...L0 });
    if (what === 'portfolj') drawBox3(c, x + sx - .08, y + sy - .03, 4, x + sx + .08, y + sy + .03, 16, '#6b4a2b', { top: '#5a3d22' });
    if (what === 'kassar') for (const sd of [1, -1]) drawBox3(c, x + sx * sd - .06, y + sy * sd - .04, 3, x + sx * sd + .06, y + sy * sd + .04, 15, '#d9b98a', { top: '#5fbf6f' });
    if (what === 'rollator') { const fx = x + dir[0] * .32, fy = y + dir[1] * .32; drawBox3(c, fx - .12, fy - .12, 10, fx + .12, fy + .12, 13, '#e2553f'); drawBox3(c, fx - .12, fy - .12, 24, fx + .12, fy + .12, 26, '#2a2a33'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) drawBox3(c, fx + a * .11 - .015, fy + b * .11 - .015, 0, fx + a * .11 + .015, fy + b * .11 + .015, 25, '#9a9aa6'); }
  });
  pedAdd(x, y, 14, n, txt);
}
function vdPrims(list) {
  const hr = hourOf(), d = dayOf(), wd = workday();
  for (const h of households()) {
    const q = homeGeo(h), S = sched(q.S.seed, h), ref = { k: 'place', id: 'hus:' + h.sur }, car = q.f > 0 && q.S.seed % 3 !== 0;
    const work = h.members.filter(n => isAdult(n) && n.stage !== 'aldre');
    if (wd && S.work && work.length) {
      // till och från jobbet
      const door = [q.door, q.hy + q.hd + .4], route = car ? [door, [q.door, q.gy + q.gd + 1.9], [q.gx + q.gw / 2 - .75, q.gy + q.gd + 1.9]] : vdRoute(q);
      const T0 = car ? S.leave - .45 : S.leave - .32, T1 = car ? S.back + .25 : S.back;
      work.forEach((n, i) => {
        const o = i * .05; let u = null, home = false;
        if (hr >= T0 + o && hr < T0 + o + .2) u = (hr - T0 - o) / .2;
        else if (hr >= T1 + o && hr < T1 + o + .2) { u = 1 - (hr - T1 - o) / .2; home = true; }
        if (u == null) return;
        const [x, y] = along(route, u), [x2, y2] = along(route, u + (home ? -.02 : .02)), bags = home && i === 0 && hash(d, q.S.seed + 7) < .45;
        vdWalker(list, ref, x + i * .25, y, [x2 - x || .001, y2 - y], n, n.id, bags ? 'kassar' : 'portfolj',
          home ? (bags ? 'Kommer hem med matkassar' : 'Kommer hem från jobbet') : car ? 'Går ut till bilen' : 'Går till bussen');
      });
    }
    // pensionärerna: hämtar posten och tar en promenad med rollatorn
    const old = h.members.filter(n => n.stage === 'aldre');
    if (old.length && q.f > 0 && dryNow() || old.length && q.f > 0 && hash(d, q.S.seed) < .3) {
      const n = old[d % old.length], mb = [q.drive[0] - .5, q.L.y1 - .3], door = [q.door, q.hy + q.hd + .4];
      const t0 = 9.6 + (q.S.seed % 4) * .15;
      if (hr >= t0 && hr < t0 + .3) {
        const v = (hr - t0) / .3, u = v < .5 ? v * 2 : (1 - v) * 2, route = [door, [q.door, mb[1] - .5], [mb[0] + .4, mb[1] - .5]];
        const [x, y] = along(route, u), [x2, y2] = along(route, u + (v < .5 ? .02 : -.02));
        vdWalker(list, ref, x, y, [x2 - x || .001, y2 - y], n, n.id, null, v < .5 ? 'Går ut och hämtar posten' : 'Har hämtat posten');
        if (v >= .5) P1(list, ref, x - .1, y - .1, x + .1, y + .1, 46, c => { const [ex, ey] = iso(x + .1, y + .1, 18); c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = .8; c.fillRect(ex - 4, ey - 3, 8, 5); c.strokeRect(ex - 4, ey - 3, 8, 5); });
      }
      const t1 = 13.5 + (q.S.seed % 3) * .3;
      if (dryNow() && G.weather !== 'storm' && hr >= t1 && hr < t1 + .5 && hash(d, q.S.seed + 3) < .6) {
        const route = vdRoute(q), v = (hr - t1) / .5, u = v < .5 ? v * 2 : (1 - v) * 2, [x, y] = along(route, u), [x2, y2] = along(route, u + (v < .5 ? .02 : -.02));
        vdWalker(list, ref, x, y, [x2 - x || .001, y2 - y], n, n.id, 'rollator', 'Tar en promenad med rollatorn');
        if (old[1]) vdWalker(list, ref, x - (y2 - y) / (Math.hypot(x2 - x, y2 - y) || 1) * .45, y + (x2 - x) / (Math.hypot(x2 - x, y2 - y) || 1) * .45, [x2 - x || .001, y2 - y], old[1], old[1].id, null, 'Promenerar med ' + n.name);
      }
    }
  }
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { vdPrims(list); } catch (e) { console.warn(e); } };
}
