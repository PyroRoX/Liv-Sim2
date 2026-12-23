// Sopbil (baklastare): vit hytt, grönt rundat sopaggregat med pressluckan bak, fotsteg och handtag för
// renhållarna, orange varningsljus och texten ÅTERVINNING med en pil-symbol. Ca 7,8 m.
const V = require('./verktyg'), D = require('./delar');
module.exports = function sopbil(M) {
  const F = V.FARG, L = 7.8, HW = 1.25, XH = 5.75, X0 = .35;
  const VIT = M.mat('Lack2', '#EEF0EC'), GRON = M.mat('Lack', '#2F8F4E'), BOT = M.mat('Botten', F.botten), SV = M.mat('Svart', F.svart);
  const ALUM = M.mat('AluMork', '#9AA1AD'), PL = M.mat('Plast', F.plast);
  D.hytt(M, { L, XH, HW, H: 2.95, lack: VIT, forare: { troja: '#F28C1E' } });
  // chassit mellan hytten och aggregatet
  M.box(BOT, [(X0 + XH) / 2, .62, 0], [XH - X0, .22, HW * 2 - .5]);
  // sopaggregatet: rundad låda (loft) från x 1.35 till hytten, högre bak
  const A = [[1.35, .78, 3.05, HW - .05, HW - .2], [1.45, .78, 3.15, HW - .02, HW - .14], [5.55, .78, 2.95, HW - .02, HW - .16], [5.65, .82, 2.85, HW - .06, HW - .22]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .38, .05) }));
  M.loft(A, (i, j, n) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : GRON);
  // pressluckan bak: lutande gavel som går ner till ett lastgap
  const B = [[X0, .7, 2.1, HW - .1, HW - .3], [.5, .66, 2.75, HW - .06, HW - .22], [1.35, .74, 3.08, HW - .05, HW - .2]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .3, .05) }));
  M.loft(B, (i, j, n) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : VIT);
  for (const s of [-1, 1]) M.springa([1.37, .8], [1.37, 3.0], s * (HW - .04));
  // lastgapet (mörkt) och lyftarmen för kärlen
  M.poly(M.mat('Gap', '#15181C'), [[X0 - .006, .9, -.85], [X0 - .006, .9, .85], [X0 - .006, 1.55, .8], [X0 - .006, 1.55, -.8]], [-1, 0, 0]);
  M.box(ALUM, [X0 - .06, .78, 0], [.12, .1, HW * 2 - .4]);
  for (const s of [-1, 1]) { M.stang(ALUM, [X0 - .02, .85, s * .55], [X0 - .02, 1.75, s * .45], .07); M.box(M.mat('Gummi', '#2C2F33'), [X0 - .09, 1.0, s * .5], [.06, .3, .34]); }
  // fotsteg och handtag för renhållarna
  for (const s of [-1, 1]) {
    M.box(ALUM, [X0 - .15, .55, s * .82], [.34, .05, .5]);
    M.stang(M.mat('Krom', F.krom), [X0 + .05, 1.05, s * 1.05], [X0 + .05, 2.0, s * 1.05], .045);
  }
  // varningsljus bak och på hyttaket, och lampor bak
  for (const s of [-1, 1]) D.varningsljus(M, [.75, 3.02, s * .85], .09);
  D.ljusramp(M, XH + .45, 3.0, .7);
  D.bakLampor(M, X0 - .03, 1.75, HW - .2);
  for (const x of [1.8, 3.4, 5.0]) for (const s of [-1, 1]) M.lampa('markering', [x, .74, s * (HW - .03)], [.1, .05, .04]);
  // symbol och text på båda sidorna, och snedränder bak
  D.sidDekal(M, 'atervinning', 1.65, 5.35, 1.35, .55, HW - .03, [1024, 152],
    `c.clearRect(0,0,w,h);const r=h*.36,cx=h*.55,cy=h*.5;c.strokeStyle='#ffffff';c.lineWidth=h*.1;for(let k=0;k<3;k++){const a=k*2.094-1.57;c.beginPath();c.arc(cx,cy,r,a+.25,a+1.75);c.stroke();const e=a+1.75,ex=cx+r*Math.cos(e),ey=cy+r*Math.sin(e);c.beginPath();c.moveTo(ex+Math.cos(e+1.57)*h*.13,ey+Math.sin(e+1.57)*h*.13);c.lineTo(ex+Math.cos(e)*h*.14,ey+Math.sin(e)*h*.14);c.lineTo(ex-Math.cos(e)*h*.14,ey-Math.sin(e)*h*.14);c.fillStyle='#ffffff';c.fill();}c.fillStyle='#ffffff';c.font='bold '+(h*.5)+'px DejaVu Sans';c.textBaseline='middle';c.fillText('ÅTERVINNING',h*1.25,h*.54);`);
  D.sidDekal(M, 'sopband', X0 + .1, 5.6, .8, .12, HW - .03, [512, 16], `c.fillStyle='#F4F4EE';c.fillRect(0,0,w,h);`);
  M.dekal('sopchevron', [X0 - .012, 1.6, -1.0], [0, 0, 2.0], [0, .35, 0], [-1, 0, 0], [256, 48], D.CHEVRON('#d01a25', '#f5c800'));
  M.regskylt(X0 - .04, .72, -1);
  M.stotfangare(X0 - .02, .5, .16, .12, 1.1, SV);
  // bakhjul (dubbla, boggi)
  D.bakhjul(M, 1.65, HW); D.bakhjul(M, 2.85, HW);
  M.box(PL, [2.25, 1.15, HW - .02], [2.0, .06, .04]); M.box(PL, [2.25, 1.15, -HW + .02], [2.0, .06, .04]); // stänkskydd
  return { L };
};
