// Bärgningsbil med flak: gul hytt, flak i aluminium med spel och vajer, hjullyft bak, verktygslådor,
// ljusramp med varningsljus och texten BÄRGNING 24H. Spelet ställer den bärgade bilen på flaket. Ca 6,6 m.
const V = require('./verktyg'), D = require('./delar');
module.exports = function bargning(M) {
  const F = V.FARG, L = 6.6, HW = 1.22, XH = 4.75, X0 = .1;
  const GUL = M.mat('Lack', '#F2B90F'), BOT = M.mat('Botten', F.botten), SV = M.mat('Svart', F.svart), ALU = M.mat('Aluminium', '#C9CED6');
  const ALUM = M.mat('AluMork', '#9AA1AD'), STAL = M.mat('Stal', '#4E555D');
  D.hytt(M, { L, XH, HW, H: 2.85, lack: GUL, forare: { troja: '#2B2E33' } });
  // chassi, flak och kanter
  M.box(BOT, [(X0 + XH) / 2 + .2, .62, 0], [XH - X0 - .2, .22, HW * 2 - .5]);
  M.box(ALU, [(X0 + XH - .1) / 2, 1.12, 0], [XH - .1 - X0, .12, HW * 2 - .02]);
  for (let x = X0 + .2; x < XH - .2; x += .28) M.box(ALUM, [x, 1.185, 0], [.03, .01, HW * 2 - .1]);
  for (const s of [-1, 1]) {
    for (const [a, b] of [[X0 + .05, .6], [1.9, XH - .05]]) M.box(GUL, [(a + b) / 2, .92, s * (HW - .03)], [b - a, .3, .05]); // sidokjol, öppen över bakhjulet
    M.box(STAL, [(X0 + XH) / 2, 1.2, s * (HW - .03)], [XH - X0 - .1, .05, .06]);
  }
  // skydd mot hytten med spel och vajer
  M.box(STAL, [XH - .12, 1.75, 0], [.12, 1.2, HW * 2 - .2]);
  for (let y = 1.35; y < 2.3; y += .22) M.box(ALUM, [XH - .19, y, 0], [.02, .06, HW * 2 - .3]);
  M.cylZ(M.mat('Spel', '#2C3036'), [XH - .38, 1.38, 0], .17, .7, 12);
  M.stang(M.mat('Vajer', '#A9AEB5'), [XH - .5, 1.38, 0], [X0 + .7, 1.24, 0], .025);
  M.box(STAL, [X0 + .62, 1.26, 0], [.1, .06, .14]);
  // hjullyft bak och ramper
  M.box(STAL, [X0 - .25, .5, 0], [.5, .12, .28]);
  M.box(SV, [X0 - .5, .45, 0], [.1, .1, 1.7]);
  for (const s of [-1, 1]) { M.box(STAL, [X0 - .5, .52, s * .75], [.32, .06, .25]); M.poly(ALU, [[X0 + .05, 1.18, s * .55], [X0 + .05, 1.18, s * .95], [X0 - .45, .9, s * .95], [X0 - .45, .9, s * .55]], [-.5, 1, 0]); }
  // verktygslådor under flaket
  for (const s of [-1, 1]) { M.box(ALU, [2.75, .72, s * (HW - .2)], [1.0, .4, .36]); M.box(M.mat('Krom', F.krom), [2.75, .84, s * (HW - .01)], [.3, .03, .02]); }
  // ljusramp på hyttaket, varningsljus bak, lampor och text
  D.ljusramp(M, L - .5, 2.9, .75);
  for (const s of [-1, 1]) D.varningsljus(M, [X0 + .1, 1.35, s * (HW - .12)], .08);
  D.bakLampor(M, X0 - .03, .85, HW - .2);
  M.dekal('bargchevron', [X0 - .012, 1.0, -1.0], [0, 0, 2.0], [0, .2, 0], [-1, 0, 0], [256, 26], D.CHEVRON('#d01a25', '#f5c800'));
  M.regskylt(X0 - .04, .6, -1);
  D.sidDekal(M, 'bargtext', L - 1.0, L - .32, 1.15, .22, HW - .01, [256, 84], `c.clearRect(0,0,w,h);c.fillStyle='#1E2126';c.font='bold '+(h*.42)+'px DejaVu Sans';c.textAlign='center';c.textBaseline='middle';c.fillText('BÄRGNING',w/2,h*.3);c.fillText('24H',w/2,h*.76);`);
  D.sidDekal(M, 'bargrand', 1.95, XH - .3, .82, .1, HW + .005, [512, 16], D.CHEVRON('#1E2126', '#f5c800'));
  for (const x of [.4, 3.6]) for (const s of [-1, 1]) M.lampa('markering', [x, .74, s * (HW + .01)], [.1, .05, .04]);
  D.bakhjul(M, 1.25, HW);
  return { L };
};
