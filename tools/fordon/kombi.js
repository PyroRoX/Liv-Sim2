// Familjekombi (kombi_bla, kombi_rod): rymlig kombi, 4,7 m. Lacken är materialet 'Lack' (färgen byts i carsprites/modell3d).
const V = require('./verktyg');
module.exports = function kombi(M, lack = '#2F7FC1') {
  const L = 4.7, HW = .9, LACK = M.mat('Lack', lack), F = V.FARG;
  const BOT = M.mat('Botten', F.botten), PL = M.mat('Plast', F.plast), GL = M.mat('Glas', F.glas);
  // karossen upp till fönsterlinjen
  const S = [[0, .36, .9, .8, .78], [.06, .3, .98, .87, .85], [.4, .27, 1.0, .9, .87], [3.3, .27, 1.0, .9, .87], [4.2, .28, .9, .89, .85], [4.56, .3, .8, .85, .79], [4.7, .37, .7, .78, .7]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .12, .07) }));
  M.loft(S, (i, j, n, C) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : C && C[1] < .4 && Math.abs(n[2]) > Math.abs(n[1]) ? PL : LACK, { hal: [.1, 3.4, .8] });
  // kupén: bakluckans ruta, sidorutor, långt tak och vindrutan
  const K = [[.06, 1.0, 1.4, .85, .72, .08], [.24, 1.0, 1.5, .86, .74, .1], [2.55, 1.0, 1.52, .86, .74, .1], [3.42, 1.0, 1.03, .87, .86, .02]]
    .map(([x, y0, y1, wb, wt, r]) => ({ x, p: M.kupeSnitt(y0, y1, wb, wt, r) }));
  const n = K[0].p.length;
  M.loft(K, (i, j) => (j === 0 || j === n - 2) ? GL : i === 2 ? GL : LACK, { sluten: false });
  // bakluckan: lack med ruta, och takets bakkant
  M.poly(LACK, [...K[0].p.map(([y, z]) => [K[0].x, y, z])], [-1, 0, 0]);
  M.ruta(K[0].p.map(([y, z]) => [K[0].x - .006, Math.max(1.08, 1.2 + (y - 1.2) * .8), z * .84]), [-1, 0, 0]);
  // stolpar: A (längs vindrutan), B, C och D, plus takrails
  for (const s of [-1, 1]) {
    M.stang(LACK, [3.42, 1.0, s * .86], [2.55, 1.43, s * .74], .07);
    for (const [x, t] of [[2.1, .08], [1.15, .1], [.3, .14]]) M.stang(LACK, [x, 1.0, s * .87], [x - .02, 1.47, s * .75], t);
    M.stang(M.mat('Takrail', '#3A3E45'), [.35, 1.56, s * .6], [2.4, 1.56, s * .6], .04);
    for (const x of [.4, 2.35]) M.box(M.mat('Takrail', '#3A3E45'), [x, 1.53, s * .6], [.06, .06, .04]);
  }
  // inredning och förare
  const IN = { golv: .3, h: .25, dash: 3.2, fram: 2.5, bak: 1.45, hw: .8 };
  M.inredning(IN); M.forare({ ...IN, troja: '#3F6FB0' });
  // hjul och hjulhus
  for (const x of [.86, 3.76]) for (const s of [-1, 1]) { M.hjulhus(x, .34, s * .9, .43, .27); M.hjul(x, .34, s * .925, .34, .22, { ekrar: 5 }); }
  // dörrspringor, handtag och tanklock
  for (const s of [-1, 1]) {
    const z = s * .9;
    for (const x of [3.32, 2.12, 1.12]) M.springa([x, .4], [x + .02, .98], z);
    M.springa([1.12, .4], [3.32, .4], z, .008);
    M.handtag(3.0, .88, z); M.handtag(1.82, .88, z);
    if (s > 0) M.box(M.mat('Springa', '#1C1F24'), [.6, .82, .904], [.16, .12, .004]);
  }
  // fronten: grill, strålkastare, varselljus, blinkers, stötfångare och regskylt
  M.box(M.mat('Grill', F.grill), [4.67, .58, 0], [.06, .13, .78]);
  M.stotfangare(4.66, .42, .2, .14, .88);
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [4.62, .72, s * .6], [.09, .08, .26]);
    M.lampa('varsel', [4.67, .64, s * .6], [.03, .025, .24]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [4.58, .72, s * .78], [.09, .07, .07]);
  }
  M.regskylt(4.74, .44, 1);
  // bak: höga baklyktor (kombi), bromsljus uppe, blinkers, backljus, stötfångare och skylt
  M.stotfangare(.04, .42, .2, .14, .88);
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [.035, 1.0, s * .8], [.07, .26, .1]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [.035, .8, s * .8], [.07, .1, .1]);
    M.lampa('back', [.035, .62, s * .62], [.05, .06, .12]);
  }
  M.lampa('broms', [.09, 1.43, 0], [.04, .04, .44]);
  M.regskylt(-.005, .7, -1);
  // backspeglar
  for (const s of [-1, 1]) M.backspegel(3.3, 1.02, s * .88, s, LACK);
  return { L };
};
