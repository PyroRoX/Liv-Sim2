/* Liv_Sim 2 – årstiderna på gatan: vad folk gör ute beroende på årstid.
   Vinter: pulkabacke och snöbollskrig i parken, grannar som skottar uppfarten.
   Sommar: picknickfiltar i parken, vattenspridare i trädgårdarna.
   Höst: drakflygning i parken, barn som hoppar i lövhögar.
   Vår: grannar som planterar och vattnar rabatten, barn som blåser såpbubblor. */

// barn och vuxna ute i stan (inte hemma hos sig), med reservfigurer om stan har få barn
const arKids = () => (G.npcs || []).filter(n => (n.stage === 'barn' || n.stage === 'tonaring') && !atHouse(n));
const arAdults = () => (G.npcs || []).filter(n => isAdult(n) && !atHouse(n));
const arSc = n => n && n.stage === 'tonaring' ? 1.6 : n && isAdult(n) ? 1.9 : 1.35;
const arFig = (c, x, y, n, k, opt = {}) => person(c, x, y, k, R.time, { s: arSc(n), ...(n ? lookCol(n) : {}), ...opt });
// ledigt från skolan: helg, lov eller efter skoldagen
const arFree = h => !(weekday() >= 1 && weekday() <= 5 && h >= 7.5 && h < 14.5) || (typeof holidayOf === 'function' && holidayOf());

// ---- parken --------------------------------------------------------------------------------------------------------
function arParkPrims(list) {
  const P = PLACES.park, ref = { k: 'deco' }, h = hourOf(), se = seasonOf()[0], wx = G.weather, T = R.time, d = dayOf();
  const X = l => P.x + l, Y = l => P.y + l, kids = arKids(), ad = arAdults(), kid = i => kids.length ? kids[(i + d) % kids.length] : null;
  const free = arFree(h);

  // VINTER: pulkabacke på fotbollsplanens västra del
  if (se === 'vinter' && wx !== 'regn' && wx !== 'storm') {
    const hx = X(11.6), hy = Y(12.6), r = 1.5, H = 32;
    const zAt = (x, y) => { const dd = Math.hypot(x - hx, y - hy) / r; return dd < 1 ? H * (1 - dd * dd) : 0; };
    P1(list, ref, hx - r, hy - r, hx + r, hy + r, 2, c => {
      f3Mark(c, 'backe', hx, hy, r, H);
      const [cx, cy] = iso(hx, hy, 0), [ex] = iso(hx + r, hy, 0), [, ey] = iso(hx, hy + r, 0), rx = Math.abs(ex - cx) * 1.05, ry = Math.abs(ey - cy) * .95;
      c.beginPath(); c.ellipse(cx + 4, cy + 3, rx, ry, 0, 0, 7); c.fillStyle = 'rgba(120,150,175,.25)'; c.fill();
      c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.ellipse(cx, cy - H * .35, rx, H * 1.05, 0, 0, Math.PI, true); c.closePath();
      const g = c.createRadialGradient(cx - rx * .35, cy - H * 1.1, 4, cx, cy - H * .3, rx * 1.1); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#eef5fb'); g.addColorStop(1, '#c4d6e6'); c.fillStyle = g; c.fill(); c.strokeStyle = '#8fa8bc'; c.lineWidth = 1.4; c.stroke();
      // åkspår nerför backen
      c.strokeStyle = 'rgba(150,175,195,.6)'; c.lineWidth = 2; for (const o of [-.3, .15]) { const a = iso(hx + o, hy, H - 2), b = iso(hx - .4 + o * 1.4, hy + r + 1, 0); c.beginPath(); c.moveTo(...a); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6, ...b); c.stroke(); }
    });
    if (free && h >= 9.5 && h < 16) for (let i = 0; i < 3; i++) {
      const per = 9, u = ((T + i * 3) % per) / per, n = kid(i), sledCol = ['#e2553f', '#3fa7d6', '#f6d04d'][i];
      // åker från toppen nedåt (+y), bort från snögubben mitt på planen
      const sx0 = hx + (i - 1) * .3, sy0 = hy - .05, sx1 = hx - .4 + (i - 1) * .45, sy1 = hy + r + 1;
      let x, y, down;
      if (u < .3) { const e = (u / .3) ** 2; x = sx0 + (sx1 - sx0) * e; y = sy0 + (sy1 - sy0) * e; down = 1; }
      else { const v = (u - .3) / .7; x = sx1 + (sx0 - sx1) * v + .5; y = sy1 + (sy0 - sy1) * v - .3; down = 0; }
      const z = zAt(x, y);
      const sled = (c, sx, sy, sz) => { const z0 = sz + .5; drawBox3(c, sx - .14, sy - .24, z0, sx + .14, sy + .22, z0 + 4, sledCol, { top: shade(sledCol, .25) }); const f1 = iso(sx - .14, sy + .22, z0 + 4), f2 = iso(sx + .14, sy + .22, z0 + 4); c.strokeStyle = OUT; c.lineWidth = 1; c.fillStyle = sledCol; c.beginPath(); c.moveTo(...f1); c.quadraticCurveTo(f1[0] - 2, f1[1] + 1, f1[0] - 3, f1[1] - 6); c.lineTo(f2[0] - 3, f2[1] - 6); c.quadraticCurveTo(f2[0] - 2, f2[1] + 1, ...f2); c.closePath(); c.fill(); c.stroke(); return iso(sx, sy - .24, z0 + 3); };
      P1(list, ref, x - .3, y - .3, x + .3, y + .6, 40, c => {
        if (down) {
          // åker nerför: barnet sitter i pulkan och håller i kanterna
          sled(c, x, y, z);
          c.save(); c.translate(0, -z); const [bx, by] = iso(x, y, 0); c.translate(bx, by); c.scale(1, .7); c.translate(-bx, -by);
          arFig(c, x, y, n, 30 + i, { dir: [-.1, 1], hand: iso(x, y + .2, 10), both: 1 }); c.restore();
          for (let k = 0; k < 4; k++) { const ph = (T * 2 + k / 4) % 1, [px, py] = iso(x + (k - 1.5) * .1, y - .3 - ph * .5, zAt(x, y - .3) + ph * 8); c.globalAlpha = .7 * (1 - ph); c.beginPath(); c.arc(px, py, 2 + ph * 3, 0, 7); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1;
        } else {
          // går upp igen och drar pulkan efter sig
          const qy = y + .65, back = sled(c, x, qy, zAt(x, qy));
          c.save(); c.translate(0, -z); const hand = iso(x + .05, y + .1, 12 * arSc(n)); arFig(c, x, y, n, 30 + i, { walk: 1, dir: [.1, -1], hand });
          c.strokeStyle = '#7a5230'; c.lineWidth = 1; c.beginPath(); c.moveTo(...hand); c.lineTo(back[0], back[1] - 2 + z); c.stroke(); c.restore();
        }
      });
      pedAdd(x, y, 12 + z, n, down ? 'Åker pulka' : 'Drar pulkan uppför backen');
    }
    // snöbollskrig mellan två snöborgar
    if (free && h >= 10 && h < 16 && wx !== 'sno') {
      const A = [X(15.4), Y(11.7)], B = [X(16.5), Y(14.3)], na = kid(3), nb = kid(4);
      for (const [[fx, fy], o] of [[A, [.35, .55]], [B, [-.35, -.55]]]) P1(list, ref, fx + o[0] - .3, fy + o[1] - .15, fx + o[0] + .3, fy + o[1] + .15, 12, c => drawBox3(c, fx + o[0] - .32, fy + o[1] - .08, 0, fx + o[0] + .32, fy + o[1] + .08, 9, '#eef4fa', { top: '#ffffff' }));
      const per = 1.8, k = Math.floor(T / per), u = (T % per) / per, thrower = k % 2;
      const pos = [A, B], from = pos[thrower], to = pos[1 - thrower];
      [[A, na, 0], [B, nb, 1]].forEach(([[fx, fy], n, j]) => {
        const throwing = j === thrower && u < .25, dir = j ? [-.4, -1] : [.4, 1];
        P1(list, ref, fx - .2, fy - .2, fx + .2, fy + .2, 40, c => arFig(c, fx, fy, n, 40 + j, { dir, hand: throwing ? iso(fx, fy, 34 * arSc(n)) : null, talk: j !== thrower && u > .7 }));
        pedAdd(fx, fy, 12, n, 'Har snöbollskrig');
      });
      if (u > .15 && u < .8) {
        const v = (u - .15) / .65, bx = from[0] + (to[0] - from[0]) * v, by = from[1] + (to[1] - from[1]) * v, bz = 24 + Math.sin(v * Math.PI) * 30 - v * 10;
        P1(list, ref, bx - .05, by - .05, bx + .05, by + .05, 60, c => { f3Mark(c, 'boll', bx, by, bz); const [sx, sy] = iso(bx, by, bz); c.beginPath(); c.arc(sx, sy, 3, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#9bb'; c.lineWidth = .8; c.stroke(); });
      } else if (u >= .8) {
        const [tx, ty] = to; P1(list, ref, tx - .05, ty - .05, tx + .05, ty + .05, 60, c => { for (let m = 0; m < 6; m++) { const a = m / 6 * 7, rr = (u - .8) * 60; const [sx, sy] = iso(tx, ty, 20); c.globalAlpha = 1 - (u - .8) * 5; c.beginPath(); c.arc(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr * .6, 1.6, 0, 7); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1; });
      }
    }
  }

  // SOMMAR (och varma vårdagar): picknickfiltar på gräset
  if ((se === 'sommar' || (se === 'var' && wx === 'sol')) && (wx === 'sol' || wx === 'moln') && h >= 11 && h < 18.5 && ad.length) {
    [[X(16.85), Y(10.35), 0], [X(7.2), Y(12.6), 1]].forEach(([bx, by, j]) => {
      if (hash(d, j + 50) > .75) return;
      const a = ad[(j * 3 + d) % ad.length], b = ad.length > 1 ? ad[(j * 3 + 1 + d) % ad.length] : null, col = ['#e2553f', '#3fa7d6'][j];
      P1(list, ref, bx - .6, by - .45, bx + .6, by + .45, 3, c => {
        f3Mark(c, 'filt', bx, by, 1.2, .9, col); f3Mark(c, 'ligger', bx - .2, by + .18, lookCol(a), -Math.PI * .75);
        const p = [iso(bx - .6, by - .45), iso(bx + .6, by - .45), iso(bx + .6, by + .45), iso(bx - .6, by + .45)]; poly(c, p, col, OUT);
        c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; for (let k = 1; k < 4; k++) { const s1 = iso(bx - .6 + k * .3, by - .45), s2 = iso(bx - .6 + k * .3, by + .45); c.beginPath(); c.moveTo(...s1); c.lineTo(...s2); c.stroke(); const t1 = iso(bx - .6, by - .45 + k * .225), t2 = iso(bx + .6, by - .45 + k * .225); c.beginPath(); c.moveTo(...t1); c.lineTo(...t2); c.stroke(); }
        // korg och termos
        drawBox3(c, bx + .25, by - .35, 0, bx + .5, by - .15, 9, '#c9a27a', { top: '#b08660' }); drawBox3(c, bx + .32, by + .1, 0, bx + .4, by + .18, 12, '#5fbf6f');
        // en solar på filten
        const L0 = lookCol(a), [sx, sy] = iso(bx - .2, by + .18, 3); c.save(); c.translate(sx, sy); c.rotate(-.42); c.beginPath(); c.ellipse(0, 0, 14, 5, 0, 0, 7); c.fillStyle = L0.cloth; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); c.beginPath(); c.ellipse(12, 0, 3.4, 2.4, 0, 0, 7); c.fillStyle = L0.skin; c.fill(); c.stroke();
        c.beginPath(); c.arc(-16, 0, 4.6, 0, 7); c.fillStyle = L0.skin; c.fill(); c.stroke(); c.beginPath(); c.arc(-17, -1, 4.6, Math.PI * .6, Math.PI * 1.6); c.fillStyle = L0.hair; c.fill(); c.fillStyle = '#2a2a33'; c.fillRect(-15, -2.5, 4, 2); c.restore();
      });
      pedAdd(bx - .2, by + .18, 6, a, 'Solar på picknickfilten');
      if (b && b !== a) {
        // den andra sitter och läser eller äter
        const px = bx + .1, py = by - .25;
        P1(list, ref, px - .15, py - .15, px + .15, py + .15, 30, c => { c.save(); const [ox, oy] = iso(px, py, 0); c.translate(ox, oy + 4); c.scale(1, .62); c.translate(-ox, -oy); arFig(c, px, py, b, 50 + j, { dir: [-.3, .9], hand: iso(px - .05, py + .15, 22), both: 1 }); c.restore(); const [qx, qy] = iso(px - .05, py + .2, 13); c.fillStyle = j ? '#f6d04d' : '#ff7eb6'; c.fillRect(qx - 5, qy - 4, 10, 7); c.strokeStyle = OUT; c.lineWidth = .8; c.strokeRect(qx - 5, qy - 4, 10, 7); });
        pedAdd(px, py, 10, b, j ? 'Äter picknick i parken' : 'Läser en bok på filten');
      }
    });
  }

  // HÖST: drakflygning vid fotbollsplanen när det blåser lite
  if (se === 'host' && (wx === 'sol' || wx === 'moln' || wx === 'storm') && free && h >= 10 && h < 17.5) {
    const kx = X(16.9), ky = Y(15), n = kid(5), sway = Math.sin(T * .7) * .8, bob = Math.sin(T * 1.9) * 10;
    const ax = kx - 2.5 + sway, ay = ky - 3.5, az = 170 + bob;
    P1(list, ref, kx - .2, ky - .2, kx + .2, ky + .2, 40, c => {
      const hand = iso(kx - .1, ky - .15, 30 * arSc(n)); arFig(c, kx, ky, n, 55, { dir: [-.6, -1], hand, both: 1 });
      f3Mark(c, 'drake', ax, ay, az, kx - .1, ky - .15, 30 * arSc(n), '#e2553f');
      const [dx, dy] = iso(ax, ay, az);
      c.strokeStyle = 'rgba(60,60,70,.7)'; c.lineWidth = .8; c.beginPath(); c.moveTo(...hand); c.quadraticCurveTo((hand[0] + dx) / 2 + 12, (hand[1] + dy) / 2 + 20, dx, dy + 12); c.stroke();
      // draken: romb med kors och svans med rosetter
      c.save(); c.translate(dx, dy); c.rotate(Math.sin(T * 1.3) * .2);
      c.beginPath(); c.moveTo(0, -14); c.lineTo(10, -2); c.lineTo(0, 13); c.lineTo(-10, -2); c.closePath(); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.moveTo(0, -14); c.lineTo(10, -2); c.lineTo(0, -2); c.closePath(); c.fillStyle = '#f6d04d'; c.fill(); c.beginPath(); c.moveTo(0, 13); c.lineTo(-10, -2); c.lineTo(0, -2); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 13); c.moveTo(-10, -2); c.lineTo(10, -2); c.stroke();
      c.beginPath(); c.moveTo(0, 13); for (let k = 1; k <= 8; k++) c.lineTo(Math.sin(T * 3 + k * .8) * 5, 13 + k * 5); c.stroke();
      for (let k = 2; k <= 8; k += 2) { const tx = Math.sin(T * 3 + k * .8) * 5, ty = 13 + k * 5; c.fillStyle = ['#3fa7d6', '#5fbf6f', '#ff7eb6', '#f6d04d'][k / 2 - 1]; c.beginPath(); c.moveTo(tx - 4, ty - 2); c.lineTo(tx + 4, ty + 2); c.lineTo(tx + 4, ty - 2); c.lineTo(tx - 4, ty + 2); c.closePath(); c.fill(); }
      c.restore();
    });
    pedAdd(kx, ky, 12, n, 'Flyger drake');
  }
}

// ---- grannarnas trädgårdar ---------------------------------------------------------------------------------------------
function arYardPrims(list) {
  const hr = hourOf(), T = R.time, se = seasonOf()[0], d = dayOf(), wx = G.weather, dry = dryNow();
  for (const h of households()) {
    const q = homeGeo(h), S = q.S, sp = yardSpots(h, q), ref = { k: 'place', id: 'hus:' + h.sur }, { L, f } = q;
    const sc0 = sched(S.seed, h); if (hr < sc0.wake || hr >= sc0.bed) continue;
    const A = famAdultsHome(h), K = famKidsHome(h), r1 = k => hash(d * 7 + k, S.seed + 101), who = (arr, i) => arr.length ? arr[i % arr.length] : null;
    // lediga ytor som inte redan används av studsmattan, tvättlinan eller grillen (grannliv.js)
    const g1 = k => hash(d * 7 + k, S.seed);
    const used = i => i === 0 ? (!(sp.trampoline && !sp.trampoline.side) && K.length && dry && se !== 'vinter' && hr >= 9 && hr < 19.5 && g1(8) < .6) || (se !== 'vinter' && wx === 'sol' && hr >= 9 && hr < 18 && g1(4) < .45)
      : i === 1 ? !(sp.bbq && !sp.bbq.side) && g1(9) < .35 && hr >= 17 : false;
    const freeSpot = (sp.free.find((r, i) => !used(i))) || null;

    // VINTER: skottar uppfarten på morgonen (eller förmiddagen på helgen)
    if (f > 0 && se === 'vinter' && A.length && wx !== 'storm' && ((hr >= 7 && hr < 9.5) || (!workday() && hr >= 9 && hr < 12)) && r1(1) < .55) {
      const [d0, , d1] = q.drive, yy = L.y1 - 1, a = who(A, d), sw = (Math.sin(T * .8) + 1) / 2, x = d0 + .35 + sw * (d1 - d0 - .7), toss = (T * 1.2) % 1;
      const pile = [d1 + .35, yy - .2];
      P1(list, ref, pile[0] - .3, pile[1] - .5, pile[0] + .3, pile[1] + .5, 14, c => { f3Mark(c, 'hog', pile[0], pile[1] + .1, .3, .55, 14, '#f4f8fc'); for (const [ox, oy, r] of [[0, -.3, 8], [0, .1, 10], [.05, .45, 7]]) { const [px, py] = iso(pile[0] + ox, pile[1] + oy, 2); c.beginPath(); c.ellipse(px, py, r * 1.3, r * .8, 0, Math.PI, 0); c.lineTo(px + r * 1.3, py); c.fillStyle = '#fbfdff'; c.fill(); c.strokeStyle = '#a9bccb'; c.lineWidth = 1; c.stroke(); } });
      P1(list, ref, x - .2, yy - .2, x + .2, yy + .2, 42, c => {
        const blade = iso(x + .05, yy + .42, 1), hand = iso(x + .02, yy + .12, 15);
        arFig(c, x, yy, a, 60, { dir: [0, 1], hand, both: 1, walk: 1, cloth: '#3b4f8a' });
        c.strokeStyle = '#7a5230'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(...hand); c.lineTo(...blade); c.stroke();
        c.fillStyle = '#e2553f'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(blade[0] - 7, blade[1] - 3); c.lineTo(blade[0] + 7, blade[1] - 3); c.lineTo(blade[0] + 6, blade[1] + 2); c.lineTo(blade[0] - 6, blade[1] + 2); c.closePath(); c.fill(); c.stroke();
        // snö som kastas åt sidan mot högen
        if (toss < .5) for (let k = 0; k < 4; k++) { const v = toss * 2, px = x + (pile[0] - x) * v + k * .05, py = yy + .4 + (pile[1] - yy - .4) * v, [sx, sy] = iso(px, py, 6 + Math.sin(v * Math.PI) * 22 + k * 2); c.beginPath(); c.arc(sx, sy, 2.2, 0, 7); c.fillStyle = '#fff'; c.fill(); }
      });
      pedAdd(x, yy, 14, a, 'Skottar snö på uppfarten');
    }

    // SOMMAR: vattenspridare som barnen springer igenom
    const sp1 = freeSpot;
    if (sp1 && se === 'sommar' && G.weather === 'sol' && K.length && hr >= 11 && hr < 17 && r1(2) < .7) {
      const [x0, y0, x1, y1] = sp1, cx = Math.min(x0 + 1.2, (x0 + x1) / 2), cy = Math.min(y0 + 1, (y0 + y1) / 2), ang = Math.sin(T * 1.4) * 1.1;
      P1(list, ref, cx - .1, cy - .1, cx + .1, cy + .1, 4, c => {
        const [sx, sy] = iso(cx, cy, 0); c.fillStyle = '#5fbf6f'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.ellipse(sx, sy, 5, 2.5, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#f6d04d'; c.fillRect(sx - 1.5, sy - 6, 3, 6);
        // vattenstrålen: en båge av droppar som sveper fram och tillbaka
        for (const off of [-.35, 0, .35]) for (let k = 0; k < 16; k++) { const v = k / 15, rr = v * 1.5, a2 = ang + off, wx2 = cx + Math.cos(a2) * rr * .75, wy2 = cy + Math.sin(a2) * rr, [px, py] = iso(wx2, wy2, 6 + Math.sin(v * Math.PI) * 42 - v * 6); c.globalAlpha = .8 - v * .3; c.beginPath(); c.arc(px, py, 2.2, 0, 7); c.fillStyle = '#6cc8f2'; c.fill(); }
        // pöl i gräset där strålen landar
        { const [lx, ly] = iso(cx + Math.cos(ang) * 1.1, cy + Math.sin(ang) * 1.5, 0); c.globalAlpha = .35; c.beginPath(); c.ellipse(lx, ly, 14, 6, 0, 0, 7); c.fillStyle = '#6cc8f2'; c.fill(); }
        c.globalAlpha = 1;
      });
      K.slice(0, 2).forEach((n, i) => { const a = T * (1.1 + i * .2) + i * Math.PI, kx = cx + Math.cos(a) * .9, ky = cy + Math.sin(a) * .65; kidFig(list, ref, kx, ky, n, 80 + i, { walk: 1, dir: [-Math.sin(a), Math.cos(a)], txt: 'Springer genom vattenspridaren', col: { cloth: ['#ff7eb6', '#3fa7d6'][i] } }); });
    }

    // HÖST: barnen hoppar i lövhögen på eftermiddagen
    if (se === 'host' && dry && K.length && hr >= 14.5 && hr < 18 && freeSpot && r1(3) < .6) {
      const [x0, y0] = freeSpot, px = x0 + 1, py = y0 + .9, n = who(K, d), per = 2.6, u = (T % per) / per;
      P1(list, ref, px - .5, py - .4, px + .5, py + .4, 10, c => { f3Mark(c, 'hog', px, py, .55, .4, 14, '#d9822b'); const [sx, sy] = iso(px, py, 0); for (let k = 0; k < 44; k++) { const a2 = hash(k, 3) * 7, r = Math.sqrt(hash(3, k)) * 24; c.beginPath(); c.ellipse(sx + Math.cos(a2) * r, sy - 5 + Math.sin(a2) * r * .45 - (24 - r) * .55, 3.6, 2.1, a2, 0, 7); c.fillStyle = ['#e98a3f', '#d9583a', '#f2b632', '#b5651d'][k % 4]; c.fill(); } });
      // springer fram, hoppar högt och landar i högen så att löven yr
      const run = u < .45, v = run ? u / .45 : (u - .45) / .55, kx = run ? px - 1.2 + v * .9 : px - .3 + Math.min(1, v * 2) * .3, ky = py + .1;
      const z = run ? 0 : v < .5 ? Math.sin(v * 2 * Math.PI / 2) * 26 : Math.max(-4, 26 - (v - .5) * 120);
      kidFig(list, ref, kx, ky, n, 85, { walk: run ? 1 : 0, dir: [1, 0], z: Math.max(0, z), txt: 'Hoppar i lövhögen' });
      if (!run && v > .6) P1(list, ref, px - .1, py - .1, px + .1, py + .1, 50, c => { const w = (v - .6) / .4; for (let k = 0; k < 10; k++) { const a2 = k / 10 * 7, [sx, sy] = iso(px + Math.cos(a2) * w * .7, py + Math.sin(a2) * w * .4, 8 + Math.sin(w * Math.PI) * 26 + hash(k, 9) * 8); c.globalAlpha = 1 - w * .6; c.save(); c.translate(sx, sy); c.rotate(T * 4 + k); c.fillStyle = ['#e98a3f', '#d9583a', '#f2b632'][k % 3]; c.beginPath(); c.ellipse(0, 0, 3, 1.8, 0, 0, 7); c.fill(); c.restore(); } c.globalAlpha = 1; });
    }

    // VÅR: planterar och vattnar i rabatten vid husets framsida
    if (f > 0 && se === 'var' && dry && A.length && ((hr >= 9 && hr < 12) || (hr >= 16 && hr < 19)) && r1(4) < .4) {
      const bx0 = q.hx + .5, bx1 = q.door - 1, by = q.hy + q.hd + .35, a = who(A, d + 1), x = bx0 + .6 + ((Math.sin(T * .25) + 1) / 2) * Math.max(0, bx1 - bx0 - 1.2), y = by + .55;
      if (!(S.flowers || S.roses)) P1(list, ref, bx0, by - .15, bx1, by + .15, 6, c => { poly(c, [iso(bx0, by - .15), iso(bx1, by - .15), iso(bx1, by + .15), iso(bx0, by + .15)], '#7a5230', null); for (let k = 0; bx0 + .2 + k * .35 < bx1; k++) { const [sx, sy] = iso(bx0 + .2 + k * .35, by, 0); c.strokeStyle = '#3f9a4a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy - 6); c.stroke(); c.beginPath(); c.arc(sx, sy - 7, 2.2, 0, 7); c.fillStyle = ['#ff7eb6', '#f6d04d', '#a05bd6', '#e2553f'][k % 4]; c.fill(); } });
      P1(list, ref, x - .2, y - .2, x + .2, y + .2, 42, c => {
        const hand = iso(x - .05, y - .25, 18); arFig(c, x, y, a, 62, { dir: [-.2, -1], hand });
        // vattenkanna med strålar ner i rabatten
        c.fillStyle = '#5fbf6f'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.roundRect(hand[0] - 5, hand[1] - 2, 9, 8, 2); c.fill(); c.stroke(); c.beginPath(); c.moveTo(hand[0] - 5, hand[1]); c.lineTo(hand[0] - 11, hand[1] - 4); c.stroke();
        for (let k = 0; k < 4; k++) { const ph = (T * 2.2 + k / 4) % 1; c.fillStyle = '#7fd3f7'; c.fillRect(hand[0] - 11 - ph * 2, hand[1] - 3 + ph * 14, 1.6, 3); }
      });
      pedAdd(x, y, 14, a, S.flowers || S.roses ? 'Vattnar rabatten' : 'Planterar blommor');
    }
    // VÅR och SOMMAR: såpbubblor på gången framför huset
    if (f > 0 && (se === 'var' || se === 'sommar') && dry && K.length && hr >= 15 && hr < 19 && r1(5) < .35) {
      const x = q.door, y = L.y1 - 1.3, n = who(K, d + 2);
      kidFig(list, ref, x, y, n, 88, { dir: [.6, 1], txt: 'Blåser såpbubblor' });
      P1(list, ref, x - .1, y - .1, x + .1, y + .1, 70, c => { for (let k = 0; k < 7; k++) { const ph = (T * .35 + k / 7) % 1, [sx, sy] = iso(x + .3 + ph * 1.6 + Math.sin(T + k) * .15, y + .2 + ph * .4, 22 + ph * 50); c.globalAlpha = Math.min(1, (1 - ph) * 2); c.beginPath(); c.arc(sx, sy, 2.5 + hash(k, 4) * 3, 0, 7); c.strokeStyle = ['#ff9ed1', '#8fd3ff', '#c8a2ff'][k % 3]; c.lineWidth = 1; c.stroke(); c.beginPath(); c.arc(sx - 1, sy - 1, .8, 0, 7); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1; });
    }
  }
}

{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { arParkPrims(list); arYardPrims(list); } catch (e) { console.warn(e); } };
}
