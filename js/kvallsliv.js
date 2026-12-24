/* Liv_Sim 2 – kvällsliv i stan: folk på väg hem från klubben, par som promenerar hand i hand under gatlyktorna,
   kvällens sista hundpromenad, grannar som sitter på trappan i sommarnatten och eldflugor i parken.
   (Fönsterljusen som släcks ett i taget finns i city.js: litOn.) */

const KV = { glow: [], club: () => { const P = PLACES.klubb; return [P.x + P.w / 2, RY[2] - .5]; } };
const kvDark = () => darkness() > .2;
// helg på kvällen: fredag och lördag efter 21, och natten efter fram till kl 3
const kvClubNight = () => { const h = hourOf(), w = weekday(); return (h >= 22 && (w === 5 || w === 6)) || (h < 3 && (w === 6 || w === 0)); };   // weekday: 0 = söndag
const kvSc = n => n && n.stage === 'tonaring' ? 1.65 : 1.9;
// en pendling fram och tillbaka längs en sträcka (0..1..0), och åt vilket håll man går
const kvPing = (t, per) => { const u = ((t % (2 * per)) + 2 * per) % (2 * per) / per; return u < 1 ? [u, 1] : [2 - u, -1]; };

function kvPrims(list) {
  KV.glow = [];
  if (!G || !kvDark()) return;
  const ref = { k: 'deco' }, h = hourOf(), T = R.time, se = seasonOf()[0], wx = G.weather, dry = wx === 'sol' || wx === 'moln' || wx === 'dimma', d = dayOf();
  const pool = (G.npcs || []).filter(n => isAdult(n) && n.stage !== 'aldre' && !atHouse(n) && !bortrest(n));

  // 1. hem från klubben: små gäng som vinglar längs trottoaren och sjunger
  if (kvClubNight() && pool.length >= 2 && wx !== 'storm') {
    const [cx, cy] = KV.club();
    for (let g = 0; g < 3; g++) {
      const per = 70 + g * 13, t = T + g * 31, cyc = Math.floor(t / per), u = (t % per) / per; if (hash(cyc, g + 90) > .8) continue;
      const dir = hash(g, cyc) < .5 ? -1 : 1, len = 22, gx = cx + dir * (1 + u * len), n2 = 2 + (hash(cyc, g) > .6 ? 1 : 0);
      for (let m = 0; m < n2; m++) {
        const n = pool[Math.floor(hash(cyc * 7 + m, g + 3) * pool.length)], wob = Math.sin(T * 2.2 + m * 2 + g) * .14, x = gx - dir * m * .5, y = cy + (m - (n2 - 1) / 2) * .32 + wob;
        const fade = Math.min(1, u * 8, (1 - u) * 8), sing = m === 0 && Math.floor(T / 1.5 + g) % 3 === 0;
        P1(list, ref, x - .2, y - .2, x + .2, y + .2, 44, c => {
          c.save(); c.globalAlpha = fade; const [bx, by] = iso(x, y, 0); c.translate(bx, by); c.rotate(Math.sin(T * 1.6 + m + g) * .07); c.translate(-bx, -by);
          person(c, x, y, n ? n.id : m, T * .8, { s: kvSc(n), walk: 1, dir: [dir, wob], talk: m === 1 && !sing, ...(n ? lookCol(n) : {}), hand: m === 0 && n2 > 1 ? iso(x - dir * .25, y + .16, 18 * kvSc(n)) : null });
          if (sing) { const [sx, sy] = iso(x, y, 46 * kvSc(n) / 1.9 + 10); c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(['♪', '♫', '🎶'][Math.floor(T * 2) % 3], sx + Math.sin(T * 3) * 4, sy - (T * 12 % 14)); }
          c.restore();
        });
        if (n) pedAdd(x, y, 14, n, sing ? 'Sjunger på vägen hem från klubben' : 'På väg hem från klubben');
      }
    }
  }

  // 2. par som promenerar hand i hand under gatlyktorna (vår- och sommarkvällar, och milda höstkvällar)
  if (h >= 19.5 && h < 23.5 && dry && se !== 'vinter') {
    const seen = new Set(), pairs = [];
    for (const a of pool) { if (seen.has(a.id)) continue; const p = npcPartner(a); if (!p || p[0].role === 'hh' || atHouse(p[0])) continue; seen.add(a.id); seen.add(p[0].id); pairs.push([a, p[0]]); }
    pairs.slice(0, 3).forEach(([a, b], i) => {
      if (hash(d, i + 40) > .7) return;
      const Ln = WALK_LINES[Math.floor(hash(d * 3 + i, 41) * WALK_LINES.length)], st = Ln.a + 8 + hash(i, d) * (Ln.b - Ln.a - 30), len = 14;
      const [u, dir] = kvPing(T / 60 + i * .37, 1), p = st + u * len, along = Ln.v ? [0, dir] : [dir, 0], side = Ln.v ? [1, 0] : [0, 1];
      const xa = (Ln.v ? Ln.c : p) - side[0] * .18, ya = (Ln.v ? p : Ln.c) - side[1] * .18, xb = xa + side[0] * .36, yb = ya + side[1] * .36;
      const near = (ya + xa) > (yb + xb) ? [a, xa, ya] : [b, xb, yb], far = near[0] === a ? [b, xb, yb] : [a, xa, ya];
      P1(list, ref, Math.min(xa, xb) - .2, Math.min(ya, yb) - .2, Math.max(xa, xb) + .2, Math.max(ya, yb) + .2, 44, c => {
        const hand = iso((xa + xb) / 2, (ya + yb) / 2, 11 * kvSc(a));
        for (const [n, x, y] of [far, near]) person(c, x, y, n.id, T * .7, { s: kvSc(n), walk: 1, dir: along, hand, ...lookCol(n) });
        if (Math.floor(T / 4 + i) % 4 === 0) { const [hx, hy] = iso((xa + xb) / 2, (ya + yb) / 2, 52 * kvSc(a) / 1.9 + 8); c.font = '11px sans-serif'; c.textAlign = 'center'; c.fillText('❤️', hx, hy - ((T * 8) % 10)); }
      });
      pedAdd(xa, ya, 14, a, `Kvällspromenad med ${b.name}`); pedAdd(xb, yb, 14, b, `Kvällspromenad med ${a.name}`);
    });
  }

  // 3. kvällens sista hundpromenad framför huset, med reflexhalsband som lyser
  if (h >= 21 && h < 23 && wx !== 'storm' && typeof households === 'function') for (const fam of households()) {
    if (hash(fam.slot, d + 60) > .3) continue;
    const owner = fam.members.find(n => isAdult(n)); if (!owner) continue;
    const g = homeGeo(fam), { L, f } = g, y = f > 0 ? L.y1 + .5 : L.y0 - .5, a = L.x0 + 1, b = L.x1 - 1;
    const [u, dir] = kvPing(T / ((b - a) / .4) + fam.slot * .3, 1), x = a + u * (b - a), sniff = Math.sin(T * .5 + fam.slot) < -.6;
    const dgx = x + dir * (sniff ? .2 : .8), dgy = y + (sniff ? .4 : .15), sc = kvSc(owner), fref = { k: 'place', id: 'hus:' + fam.sur };
    P1(list, fref, Math.min(x, dgx) - .3, y - .3, Math.max(x, dgx) + .3, y + .5, 44, c => {
      const me = { s: sc, walk: 1, dir: [dir, 0], ...lookCol(owner) }, [hx, hy] = iso(x + dir * .18, y, 10.5 * sc), dog = cc => dogDraw(cc, dgx, dgy, owner.id, T, dir, 0, 1.6, sniff);
      let col; if (dir > 0) { person(c, x, y, owner.id, T, { ...me, hand: [hx, hy] }); col = dog(c); } else { col = dog(c); person(c, x, y, owner.id, T, { ...me, hand: [hx, hy] }); }
      c.strokeStyle = '#c9562f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx, hy); if (sniff) c.quadraticCurveTo((hx + col[0]) / 2, Math.max(hy, col[1]) + 6, col[0], col[1]); else c.lineTo(col[0], col[1]); c.stroke();
      // reflexen blinkar svagt i mörkret
      const gl = c.createRadialGradient(col[0], col[1], 0, col[0], col[1], 7); gl.addColorStop(0, `rgba(160,255,140,${.7 + Math.sin(T * 5) * .2})`); gl.addColorStop(1, 'rgba(160,255,140,0)'); c.fillStyle = gl; c.beginPath(); c.arc(col[0], col[1], 7, 0, 7); c.fill();
    });
    KV.glow.push([dgx, dgy, 8, 14, '160,255,140', .8]);
    pedAdd(x, y, 14, owner, 'Kvällens sista hundpromenad');
  }

  // 4. grannar som sitter på trappan i sommarnatten med en kopp te och ett värmeljus
  if ((se === 'sommar' || (se === 'var' && wx === 'sol')) && dry && h >= 20.5 && h < 23.5 && typeof households === 'function') for (const fam of households()) {
    const g = homeGeo(fam); if (g.f < 0 || hash(fam.slot + 7, d) > .35) continue;
    const ad = fam.members.filter(n => isAdult(n)); if (!ad.length) continue;
    const fref = { k: 'place', id: 'hus:' + fam.sur }, sy = g.hy + g.hd + .7;
    ad.slice(0, 2).forEach((n, j) => {
      const x = g.door + (j ? .45 : -.3), y = sy + (j ? .1 : 0);
      P1(list, fref, x - .2, y - .2, x + .2, y + .2, 30, c => {
        c.save(); const [ox, oy] = iso(x, y, 0); c.translate(ox, oy + 3); c.scale(1, .66); c.translate(-ox, -oy);
        person(c, x, y, n.id, T, { s: 1.9, dir: j ? [-.5, 1] : [.5, 1], talk: ad.length > 1 && Math.floor(T / 3) % 2 === j, hand: iso(x + (j ? -.05 : .05), y + .2, 20), ...lookCol(n) }); c.restore();
        // kopp i handen
        const [cx, cy] = iso(x + (j ? -.05 : .05), y + .2, 14); c.fillStyle = ['#fff', '#e2553f'][j]; c.strokeStyle = OUT; c.lineWidth = .8; c.fillRect(cx - 2.5, cy - 3, 5, 5); c.strokeRect(cx - 2.5, cy - 3, 5, 5);
      });
      pedAdd(x, y, 12, n, ad.length > 1 ? 'Sitter på trappan och pratar i sommarnatten' : 'Sitter på trappan med en kopp te');
    });
    const lx = g.door + .1, ly = sy + .4; KV.glow.push([lx, ly, 6, 46, '255,190,100', .9 + Math.sin(T * 9) * .1]);
    P1(list, fref, lx - .1, ly - .1, lx + .1, ly + .1, 6, c => { const [sx, sy2] = iso(lx, ly, 0), fl = 1 + Math.sin(T * 9) * .12; const gl = c.createRadialGradient(sx, sy2 - 4, 0, sx, sy2 - 4, 22 * fl); gl.addColorStop(0, 'rgba(255,200,110,.55)'); gl.addColorStop(1, 'rgba(255,200,110,0)'); c.fillStyle = gl; c.beginPath(); c.arc(sx, sy2 - 4, 22 * fl, 0, 7); c.fill(); c.fillStyle = '#f4f1ea'; c.fillRect(sx - 3, sy2 - 3, 6, 3); c.fillStyle = '#ffcf4a'; c.beginPath(); c.ellipse(sx, sy2 - 6, 1.4, 2.6 * fl, 0, 0, 7); c.fill(); });
  }

  // 5. eldflugor över parkens gräs sommarnätter
  if (se === 'sommar' && dry && (h >= 21.5 || h < 3)) {
    const P = PLACES.park;
    P1(list, ref, P.x + 1, P.y + 1, P.x + P.w - 1, P.y + P.d - 1, 0, c => {
      for (let k = 0; k < 18; k++) {
        const fx = P.x + 2 + hash(k, 31) * (P.w - 4) + Math.sin(T * .3 + k) * .8, fy = P.y + 2 + hash(31, k) * (P.d - 4) + Math.cos(T * .25 + k * 2) * .8, on = Math.sin(T * (1.3 + hash(k, 5)) + k * 3);
        if (on < .2) continue; const fz = 12 + Math.sin(T * .7 + k) * 8, [sx, sy] = iso(fx, fy, fz), a = (on - .2) / .8; KV.glow.push([fx, fy, fz, 9, '220,255,120', a * 2]);
        const gl = c.createRadialGradient(sx, sy, 0, sx, sy, 6); gl.addColorStop(0, `rgba(230,255,120,${a})`); gl.addColorStop(1, 'rgba(230,255,120,0)'); c.fillStyle = gl; c.beginPath(); c.arc(sx, sy, 6, 0, 7); c.fill();
      }
    });
  }
}

{
  // kvällslivets egna ljus ritas ovanpå mörkret, som platsernas ljussken
  const _cg = cityGlow;
  cityGlow = function (c, z, d) {
    _cg.apply(this, arguments);
    const a = d / .55;
    for (const [x, y, zz, r, col, k] of KV.glow) { const [sx, sy] = worldToScreen(x, y, zz), rr = r * z, g = c.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, `rgba(${col},${Math.min(1, .5 * k * a)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(sx - rr, sy - rr, rr * 2, rr * 2); }
  };
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { kvPrims(list); } catch (e) { console.warn(e); } };
}
