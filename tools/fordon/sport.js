// Lyxig sportbil (Blixten, Gula faran): låg och bred, lång huv, fastback, spoiler, luftintag och stora fälgar. 4,5 m.
// Lacken är 'Lack' och detaljerna (huvrand, spoiler, kjolar) 'Lack2', så att båda färgerna kan bytas.
const V = require('./verktyg');
module.exports = function sport(M, lack = '#F07A12', lack2 = '#1E2126') {
  const F = V.FARG, LACK = M.mat('Lack', lack), L2 = M.mat('Lack2', lack2), BOT = M.mat('Botten', F.botten), GL = M.mat('Glas', F.glas), SV = M.mat('Svart', F.svart);
  // karossen: breda bakskärmar, låg nos
  const S = [[0, .34, .74, .84, .8], [.08, .27, .84, .93, .9], [.9, .23, .88, .98, .92], [1.6, .23, .86, .96, .9], [2.6, .23, .82, .93, .89], [3.6, .23, .76, .95, .88], [4.25, .24, .62, .92, .82], [4.5, .3, .5, .82, .68]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .14, .06) }));
  M.loft(S, (i, j, n, C) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : C && C[1] < .34 && Math.abs(n[2]) > Math.abs(n[1]) ? L2 : LACK, { hal: [.5, 3.25, .82] });
  // kupén: fastback med lutande bakruta, kort tak och mycket lutande vindruta
  const K = [[.45, .86, .89, .88, .84, .02], [1.35, .87, 1.13, .87, .66, .1], [2.3, .87, 1.15, .87, .66, .1], [3.3, .82, .85, .9, .89, .02]]
    .map(([x, y0, y1, wb, wt, r]) => ({ x, p: M.kupeSnitt(y0, y1, wb, wt, r) }));
  const n = K[0].p.length;
  M.loft(K, (i, j) => (j === 0 || j === n - 2) ? GL : i === 2 ? GL : i === 0 ? L2 : LACK, { sluten: false });
  for (const s of [-1, 1]) {
    M.stang(LACK, [3.3, .84, s * .89], [2.3, 1.08, s * .66], .06);
    M.stang(LACK, [1.35, .9, s * .87], [1.45, 1.1, s * .67], .1);
    // luftintag framför bakhjulet och sidokjol
    const z = s * .965; M.poly(SV, [[1.35, .42, z], [1.95, .42, z], [1.95, .6, z], [1.45, .7, z]], [0, 0, s]);
    for (let k = 0; k < 3; k++) M.springa([1.47 + k * .14, .45], [1.52 + k * .14, .62], z + s * .002, .01);
  }
  // inredning (två säten) och förare, lågt och bakåtlutat
  const IN = { golv: .26, h: .1, dash: 3.05, fram: 2.1, bak: null, hw: .8, k: .78 };
  M.inredning(IN); M.forare({ ...IN, troja: '#2B2E35', har: '#1E1A18' });
  // huvrand (två ränder i Lack2) längs huven och taket
  for (const dz of [-.13, .13]) {
    M.poly(L2, [[3.6, .765, dz - .05], [4.25, .625, dz - .05], [4.25, .625, dz + .05], [3.6, .765, dz + .05]], [.2, 1, 0]);
    M.poly(L2, [[2.6, .825, dz - .05], [3.6, .765, dz - .05], [3.6, .765, dz + .05], [2.6, .825, dz + .05]], [.05, 1, 0]);
  }
  // spoiler bak
  for (const s of [-1, 1]) M.box(L2, [.2, .9, s * .55], [.08, .14, .05]);
  M.box(L2, [.16, .98, 0], [.26, .035, 1.6]); for (const s of [-1, 1]) M.box(L2, [.16, .95, s * .8], [.28, .12, .02]);
  // hjul (stora, mörka sportfälgar)
  for (const x of [.82, 3.58]) for (const s of [-1, 1]) { M.hjulhus(x, .36, s * .97, .44, .25); M.hjul(x, .36, s * .985, .36, .26, { ekrar: 10, falg: '#2E3238', falgR: .72, sport: true }); }
  for (const s of [-1, 1]) M.box(M.mat('Bromsok', '#D42A1F'), [3.58 + .12, .45, s * .82], [.12, .1, .04]);
  // dörrspringor
  for (const s of [-1, 1]) { const z = s * .96; M.springa([2.35, .36], [2.4, .84], z); M.springa([3.45, .4], [3.5, .78], z); M.handtag(2.55, .74, z); }
  // fronten: smala strålkastare, stort intag, splitter och skylt
  M.box(SV, [4.47, .38, 0], [.06, .1, 1.1]);
  M.box(L2, [4.48, .27, 0], [.1, .025, 1.5]);
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [4.34, .6, s * .64], [.1, .05, .3]);
    M.lampa('varsel', [4.41, .55, s * .62], [.03, .02, .3]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [4.3, .6, s * .82], [.08, .04, .06]);
    M.box(SV, [4.46, .38, s * .68], [.05, .12, .2]);
  }
  M.regskylt(4.52, .42, 1);
  // bak: helbred ljusramp, diffusor och dubbla avgasrör
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [.035, .72, s * .45], [.06, .045, .7]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [.035, .72, s * .84], [.06, .045, .08]);
    M.lampa('back', [.035, .5, s * .5], [.05, .04, .1]);
    M.cylX(M.mat('Krom', F.krom), [.0, .3, s * .3], .045, .12); M.cylX(M.mat('Svart', F.svart), [-.06, .3, s * .3], .03, .01);
  }
  M.lampa('broms', [.04, .785, 0], [.04, .02, .3]);
  M.box(SV, [.04, .33, 0], [.08, .1, 1.3]);
  M.regskylt(-.005, .55, -1);
  for (const s of [-1, 1]) M.backspegel(3.15, .88, s * .9, s, LACK, .9);
  return {};
};
