// Sedan: vanlig fyrdörrars bil med bagagelucka, 4,7 m (trafiken, och taxin i steg 4). Lacken är 'Lack'.
const V = require('./verktyg');
module.exports = function sedan(M, lack = '#8A9098') {
  const F = V.FARG, LACK = M.mat('Lack', lack), BOT = M.mat('Botten', F.botten), PL = M.mat('Plast', F.plast), GL = M.mat('Glas', F.glas);
  const S = [[0, .38, .86, .8, .76], [.07, .3, .94, .87, .84], [.5, .27, .96, .9, .86], [3.4, .27, .96, .9, .86], [4.25, .28, .86, .88, .83], [4.58, .31, .76, .84, .76], [4.7, .38, .68, .76, .66]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .12, .07) }));
  M.loft(S, (i, j, n, C) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : C && C[1] < .38 && Math.abs(n[2]) > Math.abs(n[1]) ? PL : LACK, { hal: [.8, 3.45, .82] });
  // kupén: bakruta, tak, vindruta (bagageluckan är en del av karossen)
  const K = [[.75, .96, 1.0, .86, .84, .02], [1.35, .96, 1.43, .86, .7, .1], [2.75, .96, 1.44, .87, .7, .1], [3.5, .96, 1.0, .88, .86, .02]]
    .map(([x, y0, y1, wb, wt, r]) => ({ x, p: M.kupeSnitt(y0, y1, wb, wt, r) }));
  const n = K[0].p.length;
  M.loft(K, (i, j) => (j === 0 || j === n - 2) ? GL : i === 0 || i === 2 ? GL : LACK, { sluten: false });
  for (const s of [-1, 1]) {
    M.stang(LACK, [3.5, .98, s * .87], [2.75, 1.39, s * .71], .07);
    M.stang(LACK, [2.15, .97, s * .87], [2.13, 1.42, s * .71], .08);
    M.stang(LACK, [.75, .98, s * .86], [1.35, 1.39, s * .71], .12);
  }
  // inredning och förare
  const IN = { golv: .3, h: .15, dash: 3.3, fram: 2.6, bak: 1.55, hw: .8 };
  M.inredning(IN); M.forare({ ...IN, troja: '#5A6470', har: '#3A2A1E' });
  // hjul
  for (const x of [.9, 3.78]) for (const s of [-1, 1]) { M.hjulhus(x, .34, s * .9, .42, .27); M.hjul(x, .34, s * .925, .33, .21, { ekrar: 5, falg: '#C9CFD5' }); }
  for (const s of [-1, 1]) {
    const z = s * .9;
    for (const x of [3.4, 2.15, 1.2]) M.springa([x, .4], [x + .02, .95], z);
    M.springa([1.2, .4], [3.4, .4], z, .008); M.handtag(3.05, .86, z); M.handtag(1.9, .86, z);
  }
  // fronten
  M.box(M.mat('Grill', F.grill), [4.68, .56, 0], [.05, .14, .9]);
  for (let y = .51; y < .63; y += .04) M.box(M.mat('Krom', F.krom), [4.7, y, 0], [.01, .012, .86]);
  M.stotfangare(4.67, .42, .2, .14, .86);
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [4.62, .7, s * .62], [.1, .08, .28]);
    M.lampa('varsel', [4.67, .63, s * .62], [.03, .02, .26]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [4.58, .7, s * .8], [.08, .07, .06]);
  }
  M.regskylt(4.74, .44, 1);
  // bak: breda baklyktor på bagageluckan
  M.stotfangare(.04, .42, .2, .14, .86);
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [.04, .8, s * .62], [.06, .1, .36]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [.04, .8, s * .84], [.06, .1, .06]);
    M.lampa('back', [.04, .66, s * .55], [.05, .04, .14]);
  }
  M.lampa('broms', [.8, 1.0, 0], [.04, .035, .4]);
  M.regskylt(-.005, .62, -1);
  for (const s of [-1, 1]) M.backspegel(3.4, .99, s * .88, s, LACK);
  return {};
};
