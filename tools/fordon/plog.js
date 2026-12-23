// Plogbil: orange lastbil med snöplog fram (snett ställt blad med gul-svarta ränder och plogmarkörer),
// sandspridare på flaket, varningsljus på hytten och bak. Ca 7,4 m med plogen.
const V = require('./verktyg'), D = require('./delar');
module.exports = function plog(M) {
  const F = V.FARG, L = 6.75, HW = 1.25, XH = 4.9, X0 = .3;
  const OR = M.mat('Lack', '#F08A12'), BOT = M.mat('Botten', F.botten), SV = M.mat('Svart', F.svart), ALUM = M.mat('AluMork', '#9AA1AD');
  const STAL = M.mat('Stal', '#5D646C'), GUL = M.mat('PlogGul', '#F5C800');
  D.hytt(M, { L, XH, HW, H: 2.95, lack: OR, forare: { troja: '#2F5D8F' } });
  M.box(BOT, [(X0 + XH) / 2, .62, 0], [XH - X0, .22, HW * 2 - .5]);
  // sandspridaren: en tratt (smalare nertill) på flaket, med galler ovanpå och spridartallrik bak
  const T = [[X0 + .2, 1.0, 2.55, .6, HW - .05], [X0 + .3, .95, 2.6, .62, HW - .02], [XH - .3, .95, 2.6, .62, HW - .02], [XH - .2, 1.0, 2.55, .6, HW - .05]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .06, .05) }));
  M.loft(T, (i, j, n) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : OR);
  M.box(M.mat('Sand', '#8E7B64'), [(X0 + XH) / 2, 2.6, 0], [XH - X0 - .6, .02, HW * 2 - .2]);
  for (let x = X0 + .55; x < XH - .3; x += .32) M.stang(ALUM, [x, 2.65, -HW + .1], [x, 2.65, HW - .1], .035);
  for (const s of [-1, 1]) M.stang(ALUM, [X0 + .4, 2.65, s * (HW - .1)], [XH - .35, 2.65, s * (HW - .1)], .05);
  M.box(BOT, [X0 + .05, .95, 0], [.3, .3, .5]); M.cylY(STAL, [X0 - .15, .72, 0], .32, .05, 16);           // spridartallrik
  for (const s of [-1, 1]) M.stang(STAL, [X0 - .15, .74, s * .1], [X0 - .15, .74, s * .3], .025);
  // plogen: snett blad framför fronten (vänster kant längre fram), fäste och markörspön med reflex
  const bx = L + .32, sk = .35;
  const blad = (z) => bx - sk * z / 1.4;
  M.poly(GUL, [[blad(-1.45), .2, -1.45], [blad(1.45), .2, 1.45], [blad(1.45) + .15, 1.15, 1.45], [blad(-1.45) + .15, 1.15, -1.45]], [1, .2, -.2]);
  M.poly(STAL, [[blad(-1.45) - .02, .2, -1.45], [blad(1.45) - .02, .2, 1.45], [blad(1.45) + .13, 1.15, 1.45], [blad(-1.45) + .13, 1.15, -1.45]], [-1, -.2, .2]);
  M.dekal('plogrand', [blad(-1.42) + .025, .25, -1.42], [blad(1.42) - blad(-1.42), 0, 2.84], [.12, .7, 0], [1, .2, -.2], [512, 64], D.CHEVRON('#1E2126', '#f5c800'));
  M.box(STAL, [blad(0) - .05, .18, 0], [.12, .06, 2.9]);                                         // skär
  for (const s of [-1, 1]) {
    M.stang(STAL, [L + .02, .7, s * .45], [blad(s * .5) - .02, .7, s * .5], .1);
    M.stang(M.mat('Markor', '#E33B2E'), [blad(s * 1.38), 1.1, s * 1.38], [blad(s * 1.38) - .05, 1.9, s * 1.38], .03);
    M.box(M.mat('Reflex', '#F4F4EE'), [blad(s * 1.38) - .05, 1.82, s * 1.38], [.035, .12, .035]);
  }
  M.box(STAL, [L + .1, .62, 0], [.25, .3, .9]);
  // varningsljus: ramp på hyttaket och två bak på spridaren
  D.ljusramp(M, L - .5, 3.0, .75);
  for (const s of [-1, 1]) D.varningsljus(M, [X0 + .35, 2.72, s * .95], .09);
  D.bakLampor(M, X0 - .03, 1.0, HW - .2);
  M.dekal('plogchevron', [X0 - .012, 1.35, -1.0], [0, 0, 2.0], [0, .3, 0], [-1, 0, 0], [256, 40], D.CHEVRON('#d01a25', '#f5c800'));
  M.regskylt(X0 - .04, .72, -1);
  M.stotfangare(X0 - .02, .5, .16, .12, 1.1, SV);
  D.sidDekal(M, 'vagdrift', XH - 3.9, XH - .5, 1.8, .4, HW - .02, [512, 60], D.TEXT('VÄGDRIFT', '#1E2126'));
  for (const x of [1.4, 3.0, 4.4]) for (const s of [-1, 1]) M.lampa('markering', [x, .74, s * (HW - .03)], [.1, .05, .04]);
  D.bakhjul(M, 1.4, HW);
  return { L: L + .6 };
};
