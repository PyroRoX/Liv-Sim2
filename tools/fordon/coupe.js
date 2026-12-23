// Racer (sport_vit, sport_lila): sportig coupé, 4,5 m. Två dörrar, lång huv med luftintag, kort bakparti med vinge. Lacken är 'Lack'.
const V = require('./verktyg');
module.exports = function coupe(M, lack = '#EEF0F0') {
  const F = V.FARG, LACK = M.mat('Lack', lack), BOT = M.mat('Botten', F.botten), SV = M.mat('Svart', F.svart), GL = M.mat('Glas', F.glas);
  const S = [[0, .34, .86, .82, .78], [.07, .28, .92, .88, .85], [.6, .25, .94, .9, .86], [2.7, .25, .9, .9, .86], [3.7, .26, .8, .88, .83], [4.3, .28, .66, .84, .76], [4.5, .34, .56, .76, .64]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .13, .06) }));
  M.loft(S, (i, j, n, C) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : C && C[1] < .34 && Math.abs(n[2]) > Math.abs(n[1]) ? SV : LACK, { hal: [.65, 3.25, .82] });
  // kupén: lutande bakruta (fastback) och kort tak
  const K = [[.6, .92, .96, .86, .84, .02], [1.45, .93, 1.3, .86, .66, .1], [2.35, .92, 1.31, .86, .66, .1], [3.3, .88, .92, .88, .87, .02]]
    .map(([x, y0, y1, wb, wt, r]) => ({ x, p: M.kupeSnitt(y0, y1, wb, wt, r) }));
  const n = K[0].p.length;
  M.loft(K, (i, j) => (j === 0 || j === n - 2) ? GL : i === 0 || i === 2 ? GL : LACK, { sluten: false });
  for (const s of [-1, 1]) {
    M.stang(LACK, [3.3, .9, s * .87], [2.35, 1.26, s * .67], .06);
    M.stang(LACK, [1.45, .93, s * .86], [1.55, 1.27, s * .67], .14);
    // sidoskärm: svart list och luftintag bakom framhjulet
    const z = s * .905; M.poly(SV, [[3.0, .5, z], [3.25, .5, z], [3.2, .62, z], [3.05, .62, z]], [0, 0, s]);
  }
  // luftintag på huven och vinge bak
  M.box(SV, [3.75, .81, 0], [.35, .02, .4]);
  for (const s of [-1, 1]) M.box(LACK, [.18, .99, s * .6], [.06, .12, .05]);
  M.box(LACK, [.15, 1.06, 0], [.24, .03, 1.5]);
  // inredning och förare
  const IN = { golv: .27, h: .14, dash: 3.15, fram: 2.25, bak: 1.35, hw: .8, k: .82 };
  M.inredning(IN); M.forare({ ...IN, troja: '#E2E4E6', har: '#2A2220' });
  // hjul
  for (const x of [.85, 3.62]) for (const s of [-1, 1]) { M.hjulhus(x, .34, s * .9, .42, .25); M.hjul(x, .34, s * .925, .34, .24, { ekrar: 6, falg: '#B9C0C8', falgR: .68, sport: true }); }
  for (const s of [-1, 1]) { const z = s * .9; M.springa([2.45, .38], [2.5, .9], z); M.springa([3.42, .4], [3.45, .88], z); M.handtag(2.65, .8, z); }
  // fronten
  M.box(SV, [4.47, .42, 0], [.06, .12, .9]);
  M.stotfangare(4.48, .33, .12, .1, .8, SV);
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [4.36, .62, s * .6], [.12, .06, .26]);
    M.lampa('varsel', [4.43, .57, s * .58], [.03, .02, .24]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [4.3, .62, s * .76], [.08, .05, .06]);
  }
  M.regskylt(4.54, .44, 1);
  // bak: smala lampor och dubbla avgasrör
  M.stotfangare(.03, .4, .18, .12, .84, SV);
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [.035, .78, s * .6], [.06, .06, .36]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [.035, .78, s * .82], [.06, .06, .06]);
    M.lampa('back', [.035, .55, s * .45], [.05, .04, .1]);
    M.cylX(M.mat('Krom', F.krom), [-.01, .3, s * .55], .04, .1);
  }
  M.lampa('broms', [.15, 1.09, 0], [.04, .02, .5]);
  M.regskylt(-.005, .58, -1);
  for (const s of [-1, 1]) M.backspegel(3.2, .92, s * .88, s, LACK, .9);
  return {};
};
