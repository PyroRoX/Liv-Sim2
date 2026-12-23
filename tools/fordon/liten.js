// Pyttan (liten_ljusbla, liten_gron): liten rund halvkombi, 3,8 m. Kort huv, hög kupé, stora rutor. Lacken är 'Lack'.
const V = require('./verktyg');
module.exports = function liten(M, lack = '#7FB8E0') {
  const F = V.FARG, LACK = M.mat('Lack', lack), BOT = M.mat('Botten', F.botten), PL = M.mat('Plast', F.plast), GL = M.mat('Glas', F.glas);
  // karossen: kort och rund
  const S = [[0, .36, .95, .78, .74], [.06, .3, 1.0, .82, .79], [.35, .27, 1.02, .84, .8], [2.75, .27, .98, .84, .8], [3.4, .28, .86, .82, .77], [3.7, .32, .76, .78, .7], [3.8, .4, .68, .72, .62]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .16, .08) }));
  M.loft(S, (i, j, n, C) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : C && C[1] < .38 && Math.abs(n[2]) > Math.abs(n[1]) ? PL : LACK, { hal: [.1, 2.92, .76] });
  // kupén: nästan lodrät baklucka, högt tak, lång lutande vindruta
  const K = [[.06, 1.0, 1.42, .8, .66, .1], [.3, 1.0, 1.55, .81, .68, .14], [2.05, .99, 1.55, .82, .68, .14], [2.95, .97, 1.02, .82, .8, .02]]
    .map(([x, y0, y1, wb, wt, r]) => ({ x, p: M.kupeSnitt(y0, y1, wb, wt, r) }));
  const n = K[0].p.length;
  M.loft(K, (i, j) => (j === 0 || j === n - 2) ? GL : i === 2 ? GL : LACK, { sluten: false });
  M.poly(LACK, K[0].p.map(([y, z]) => [K[0].x, y, z]), [-1, 0, 0]);
  M.ruta(K[0].p.map(([y, z]) => [K[0].x - .006, Math.max(1.1, 1.22 + (y - 1.22) * .78), z * .82]), [-1, 0, 0]);
  for (const s of [-1, 1]) {
    M.stang(LACK, [2.95, .99, s * .81], [2.05, 1.48, s * .69], .07);
    M.stang(LACK, [1.55, .99, s * .82], [1.53, 1.5, s * .7], .08);
    M.stang(LACK, [.32, .99, s * .82], [.36, 1.46, s * .7], .16);
  }
  // inredning och förare
  const IN = { golv: .3, h: .27, dash: 2.75, fram: 2.0, bak: 1.0, hw: .74 };
  M.inredning(IN); M.forare({ ...IN, troja: '#C2563A', har: '#C99A52' });
  // hjul
  for (const x of [.72, 3.1]) for (const s of [-1, 1]) { M.hjulhus(x, .31, s * .84, .39, .27); M.hjul(x, .31, s * .86, .31, .19, { ekrar: 4, falg: '#DCE1E6', falgR: .55 }); }
  // dörrar (tre dörrar: en lång per sida), handtag
  for (const s of [-1, 1]) { const z = s * .84; M.springa([2.85, .42], [2.9, .97], z); M.springa([1.5, .42], [1.52, .97], z); M.handtag(1.75, .88, z); }
  // fronten: runda lampor, liten grill, stötfångare, skylt
  M.box(M.mat('Grill', F.grill), [3.79, .55, 0], [.04, .1, .5]);
  M.stotfangare(3.79, .42, .2, .12, .78);
  for (const s of [-1, 1]) {
    M.cylX(M.mat(V.LAMPA.halvljus[0], V.LAMPA.halvljus[1], { em: V.LAMPA.halvljus[2] }), [3.74, .7, s * .52], .1, .06, 12);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [3.72, .7, s * .7], [.06, .06, .06]);
  }
  M.regskylt(3.85, .44, 1);
  // bak: baklyktor i hörnen, skylt
  M.stotfangare(.04, .42, .2, .12, .78);
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [.035, .95, s * .72], [.06, .2, .1]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [.035, .8, s * .72], [.06, .08, .1]);
    M.lampa('back', [.035, .58, s * .5], [.05, .05, .1]);
  }
  M.lampa('broms', [.1, 1.4, 0], [.04, .035, .36]);
  M.regskylt(-.005, .66, -1);
  for (const s of [-1, 1]) M.backspegel(2.85, 1.0, s * .82, s, LACK, .85);
  return {};
};
