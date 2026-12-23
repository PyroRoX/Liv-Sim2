// Brandbil (svensk räddningstjänst): röd, besättningshytt, skåp med rulljalusier, stege och slang på taket,
// blåljusramp, blåljus i grillen och bak, vitt reflexband, gul-röda chevroner bak och texten RÄDDNINGSTJÄNST.
// Byggd i full storlek (ca 7,6 m) och skalad till fit i carsprites/modell3d.
const V = require('./verktyg');
module.exports = function brandbil(M) {
  const F = V.FARG, ROD = '#C8102E', LACK = M.mat('Lack', ROD), BOT = M.mat('Botten', F.botten), SV = M.mat('Svart', F.svart);
  const ALU = M.mat('Aluminium', '#C9CED6'), ALUM = M.mat('AluMork', '#9AA1AD'), REF = M.mat('Reflex', '#F4F4EE'), GUL = M.mat('ReflexGul', '#F5C800');
  const L = 7.6, HW = 1.25, X0 = .15, XH = 5.55;      // skåpet x X0..XH, hytten XH..L
  // hytten: rak front med lite rundade hörn
  const H = [[XH, .55, 2.95, 1.23, 1.2], [L - .3, .55, 2.95, 1.23, 1.2], [L - .08, .6, 2.88, 1.21, 1.14], [L, .72, 2.72, 1.16, 1.06]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .16, .06) }));
  M.loft(H, (i, j, n) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : LACK);
  // skåpet
  M.box(LACK, [(X0 + XH) / 2, 1.75, 0], [XH - X0 - .02, 2.4, HW * 2 - .02]);
  M.box(BOT, [(X0 + XH) / 2, .5, 0], [XH - X0, .12, HW * 2 - .3]);
  // rutor i hytten: vindruta, framdörr och besättningsdörr
  M.ruta([[L + .004, 1.72, -1.0], [L + .004, 1.72, 1.0], [L + .004, 2.6, .96], [L + .004, 2.6, -.96]], [1, 0, 0]);
  for (const s of [-1, 1]) {
    const z = s * (HW - .015);
    M.ruta([[6.55, 1.75, z], [L - .32, 1.75, z], [L - .32, 2.65, z], [6.55, 2.65, z]], [0, 0, s]);
    M.ruta([[5.75, 1.85, z], [6.4, 1.85, z], [6.4, 2.65, z], [5.75, 2.65, z]], [0, 0, s]);
    for (const x of [6.48, 5.68]) M.springa([x, .62], [x, 2.75], z + s * .01);
    M.handtag(7.05, 1.55, z + s * .01); M.handtag(6.3, 1.55, z + s * .01);
    // insteg under dörrarna
    M.box(ALUM, [6.95, .42, s * 1.12], [.7, .05, .26]); M.box(ALUM, [6.1, .42, s * 1.12], [.6, .05, .26]);
  }
  // rulljalusier: tre luckor per sida i aluminium med lameller och handtag
  for (const s of [-1, 1]) {
    const z = s * (HW + .002);
    for (const [a, b] of [[.35, 1.95], [2.05, 3.65], [3.75, 5.35]]) {
      M.poly(ALU, [[a, .78, z], [b, .78, z], [b, 2.58, z], [a, 2.58, z]], [0, 0, s]);
      for (let y = .92; y < 2.56; y += .13) M.springa([a + .02, y], [b - .02, y], z + s * .002, .006);
      M.box(M.mat('Krom', F.krom), [(a + b) / 2, .86, z + s * .02], [b - a - .3, .04, .03]);
    }
    // vitt reflexband nere längs hela bilen och ett gult band högst upp
    M.poly(REF, [[X0, .58, z + s * .003], [L - .05, .58, z + s * .003], [L - .05, .72, z + s * .003], [X0, .72, z + s * .003]], [0, 0, s]);
    M.poly(GUL, [[X0, 2.62, z + s * .003], [XH, 2.62, z + s * .003], [XH, 2.68, z + s * .003], [X0, 2.68, z + s * .003]], [0, 0, s]);
    // gula markeringsljus längs sidan
    for (const x of [.4, 2.0, 3.6, 5.2]) M.lampa('markering', [x, .5, s * (HW - .02)], [.1, .05, .04]);
  }
  // texten RÄDDNINGSTJÄNST och 112 ovanför luckorna (läses rätt från båda sidor)
  const text = `c.fillStyle='rgba(0,0,0,0)';c.clearRect(0,0,w,h);c.fillStyle='#ffffff';c.font='bold '+(h*.78)+'px DejaVu Sans';c.textAlign='center';c.textBaseline='middle';c.fillText('RÄDDNINGSTJÄNST  112',w/2,h*.55);`;
  M.dekal('text_h', [.4, 2.7, HW + .006], [4.9, 0, 0], [0, .2, 0], [0, 0, 1], [1024, 42], text);
  M.dekal('text_v', [5.3, 2.7, -HW - .006], [-4.9, 0, 0], [0, .2, 0], [0, 0, -1], [1024, 42], text);
  // bak: luckor, chevroner (gula och röda snedränder), lampor, blåljus och stege upp till taket
  M.dekal('chevron', [X0 - .006, .62, -1.15], [0, 0, 2.3], [0, .5, 0], [-1, 0, 0], [256, 56],
    `const n=10;for(let i=-2;i<n+2;i++){c.fillStyle=i%2?'#d01a25':'#f5c800';c.beginPath();const a=i*w/n;c.moveTo(a,h);c.lineTo(a+w/n,h);c.lineTo(a+w/n+h*.9,0);c.lineTo(a+h*.9,0);c.fill();}`);
  M.poly(ALU, [[X0 - .004, 1.2, -1.0], [X0 - .004, 1.2, 1.0], [X0 - .004, 2.55, 1.0], [X0 - .004, 2.55, -1.0]], [-1, 0, 0]);
  for (let y = 1.32; y < 2.54; y += .13) M.box(M.mat('Springa', '#1C1F24'), [X0 - .006, y, 0], [.002, .012, 1.96]);
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [X0 - .02, .95, s * 1.08], [.05, .16, .14]);
    M.lampa('broms', [X0 - .02, 1.12, s * 1.08], [.05, .1, .14]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [X0 - .02, .8, s * 1.08], [.05, .1, .14]);
    M.lampa('back', [X0 - .02, .8, s * .85], [.05, .08, .1]);
    M.lampa(s < 0 ? 'bla_v' : 'bla_h', [X0 + .08, 2.98, s * 1.08], [.16, .12, .16]);
    M.stang(ALUM, [X0 - .08, .5, s * .25], [X0 - .08, 2.98, s * .25], .04);
  }
  for (let y = .7; y < 2.9; y += .3) M.stang(ALUM, [X0 - .08, y, -.25], [X0 - .08, y, .25], .03);
  M.stotfangare(X0 - .02, .52, .2, .14, 1.2, SV);
  M.regskylt(X0 - .04, .78, -1);
  // taket: stege på hållare, slangkorg och blåljusramp på hytten
  for (const s of [-1, 1]) M.stang(ALU, [.4, 3.1, s * .38], [5.7, 3.1, s * .38], .07);
  for (let x = .55; x < 5.6; x += .32) M.stang(ALU, [x, 3.1, -.38], [x, 3.1, .38], .04);
  for (const x of [.8, 3.0, 5.2]) for (const s of [-1, 1]) M.box(ALUM, [x, 3.01, s * .38], [.08, .14, .08]);
  M.box(ALUM, [4.6, 3.04, -.85], [1.4, .2, .5]); for (const x of [4.15, 4.6, 5.05]) M.cylY(M.mat('Slang', '#E6D3A1'), [x, 3.12, -.85], .17, .12);
  M.box(SV, [6.6, 3.0, 0], [.34, .08, 2.0]);
  for (const s of [-1, 1]) { M.lampa(s < 0 ? 'bla_v' : 'bla_h', [6.6, 3.1, s * .62], [.28, .13, .66]); M.lampa('varsel', [6.66, 3.1, 0], [.18, .1, .3]); }
  // fronten: grill med blåljus, strålkastare, blinkers, stötfångare, skylt och stora speglar
  M.box(M.mat('Grill', F.grill), [L + .01, 1.25, 0], [.04, .55, 1.3]);
  for (let y = 1.04; y < 1.5; y += .09) M.box(M.mat('Krom', F.krom), [L + .035, y, 0], [.01, .025, 1.26]);
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [L - .02, .98, s * .88], [.08, .16, .3]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [L - .04, .98, s * 1.1], [.08, .14, .1]);
    M.lampa(s < 0 ? 'bla_v' : 'bla_h', [L + .03, 1.28, s * .82], [.04, .1, .16]);
  }
  M.stotfangare(L + .04, .66, .26, .16, 1.2, SV);
  M.poly(REF, [[L + .125, .6, -1.1], [L + .125, .6, 1.1], [L + .125, .7, 1.1], [L + .125, .7, -1.1]], [1, 0, 0]);
  M.regskylt(L + .13, .7, 1);
  for (const s of [-1, 1]) M.backspegel(L - .2, 2.3, s * 1.22, s, SV, 1.5);
  // hjul: fram under hytten, dubbla bak
  for (const s of [-1, 1]) {
    M.hjulhus(6.3, .52, s * (HW + .002), .62, .55); M.hjul(6.3, .52, s * 1.24, .52, .34, { ekrar: 6, falg: '#D8DDE2', falgR: .58 });
    M.hjulhus(1.65, .52, s * (HW + .002), .62, .55); M.hjul(1.65, .52, s * 1.24, .52, .5, { ekrar: 6, falg: '#D8DDE2', falgR: .58 });
  }
  return { L };
};
