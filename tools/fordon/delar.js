// Gemensamma delar för tunga fordon (sopbil, plogbil, bärgningsbil): lastbilshytt med front, rutor, dörrar,
// inredning, förare, framhjul och speglar, och orange varningsljus. Koordinater som i verktyg.js.
const V = require('./verktyg');

// hytt: fronten vid x = L, hyttens bakvägg vid XH. o = { L, XH, HW (halva bredden), H (höjd), lack (material), forare: { troja, har } }
function hytt(M, o) {
  const F = V.FARG, { L, XH, HW = 1.25, H = 2.95 } = o, LACK = o.lack;
  const BOT = M.mat('Botten', F.botten), SV = M.mat('Svart', F.svart), ALUM = M.mat('AluMork', '#9AA1AD');
  const S = [[XH, .55, H, HW - .02, HW - .05], [L - .3, .55, H, HW - .02, HW - .05], [L - .08, .6, H - .07, HW - .04, HW - .11], [L, .72, H - .23, HW - .09, HW - .19]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .16, .06) }));
  M.loft(S, (i, j, n) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : LACK);
  // vindruta, sidorutor och en liten ruta i bakväggen
  const yR = H - .35, wR = HW - .25;
  M.ruta([[L + .004, 1.72, -wR], [L + .004, 1.72, wR], [L + .004, yR, wR - .04], [L + .004, yR, -wR + .04]], [1, 0, 0]);
  for (const s of [-1, 1]) {
    const z = s * (HW - .015), xd = L - 1.12;
    M.ruta([[xd + .07, 1.75, z], [L - .32, 1.75, z], [L - .32, H - .3, z], [xd + .07, H - .3, z]], [0, 0, s]);
    M.springa([xd, .62], [xd, H - .2], z + s * .01); M.springa([L - .25, .9], [L - .25, H - .25], z + s * .01);
    M.handtag(xd + .2, 1.55, z + s * .01);
    M.box(ALUM, [xd + .45, .42, s * (HW - .13)], [.7, .05, .26]); M.box(ALUM, [xd + .45, .95, s * (HW - .1)], [.6, .04, .2]); // två insteg
    M.backspegel(L - .2, H - .65, s * (HW - .03), s, SV, 1.5);
  }
  M.ruta([[XH - .004, 1.85, -.55], [XH - .004, 1.85, .55], [XH - .004, H - .4, .55], [XH - .004, H - .4, -.55]], [-1, 0, 0]);
  // inredning och förare (syns genom rutorna i 3D)
  const IN = { golv: 1.15, h: .35, dash: L - .55, fram: L - 1.05, bak: null, hw: HW - .15 };
  M.inredning(IN); M.forare({ ...IN, troja: (o.forare && o.forare.troja) || '#F28C1E', har: (o.forare && o.forare.har) || '#5A3B26', k: 1.1 });
  // fronten: grill, strålkastare, blinkers, stötfångare, skylt och solskydd
  M.box(M.mat('Grill', F.grill), [L + .01, 1.25, 0], [.04, .55, HW * 1.05]);
  for (let y = 1.04; y < 1.5; y += .09) M.box(M.mat('Krom', F.krom), [L + .035, y, 0], [.01, .025, HW * 1.02]);
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [L - .02, .98, s * (HW - .37)], [.08, .16, .3]);
    M.lampa('varsel', [L - .01, .87, s * (HW - .37)], [.06, .03, .28]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [L - .04, .98, s * (HW - .15)], [.08, .14, .1]);
  }
  M.stotfangare(L + .04, .66, .26, .16, HW - .05, SV);
  M.regskylt(L + .13, .7, 1);
  M.box(SV, [L - .05, H - .12, 0], [.3, .06, HW * 2 - .2]);
  // framhjul
  for (const s of [-1, 1]) { M.hjulhus(L - 1.3, .52, s * (HW + .002), .62, .55); M.hjul(L - 1.3, .52, s * (HW - .01), .52, .34, { ekrar: 6, falg: '#D8DDE2', falgR: .58 }); }
}
// orange varningsljus: en kupa på en sockel (namnet Lampa_Varningsljus blinkar i spelet)
function varningsljus(M, c, r = .1) {
  M.cylY(M.mat('Svart', V.FARG.svart), [c[0], c[1] - .05, c[2]], r * 1.1, .06, 10);
  M.lampa('varning', [c[0], c[1] + .05, c[2]], [r * 1.6, .14, r * 1.6]);
}
// ljusramp med varningsljus på hyttaket
function ljusramp(M, x, y, hw) {
  M.box(M.mat('Svart', V.FARG.svart), [x, y, 0], [.3, .07, hw * 2]);
  for (const s of [-1, 1]) M.lampa('varning', [x, y + .1, s * hw * .62], [.26, .13, hw * .6]);
  M.lampa('varning', [x, y + .1, 0], [.18, .1, .24]);
}
// bakre lampor på en lastbil (bakljus, broms, blinkers, back), vid x på höjden y, halva bredden hw
function bakLampor(M, x, y, hw) {
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [x, y, s * hw], [.05, .16, .14]);
    M.lampa('broms', [x, y + .17, s * hw], [.05, .1, .14]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [x, y - .15, s * hw], [.05, .1, .14]);
    M.lampa('back', [x, y - .15, s * (hw - .23)], [.05, .08, .1]);
  }
}
// bakhjul (dubbla) vid x
function bakhjul(M, x, HW) {
  for (const s of [-1, 1]) { M.hjulhus(x, .52, s * (HW + .002), .62, .55); M.hjul(x, .52, s * (HW - .01), .52, .5, { ekrar: 6, falg: '#D8DDE2', falgR: .58 }); }
}
// gul-röda (eller gul-svarta) snedränder bak, på en rektangel tvärs över bilen
const CHEVRON = (a = '#d01a25', b = '#f5c800') => `const n=10;for(let i=-2;i<n+2;i++){c.fillStyle=i%2?'${a}':'${b}';c.beginPath();const a=i*w/n;c.moveTo(a,h);c.lineTo(a+w/n,h);c.lineTo(a+w/n+h*.9,0);c.lineTo(a+h*.9,0);c.fill();}`;
// text på en dekal (vit eller färgad), centrerad
const TEXT = (t, col = '#ffffff', k = .78, font = 'DejaVu Sans') => `c.clearRect(0,0,w,h);c.fillStyle='${col}';c.font='bold '+(h*${k})+'px ${font}';c.textAlign='center';c.textBaseline='middle';c.fillText(${JSON.stringify(t)},w/2,h*.55);`;
// dekal på båda sidorna (läses rätt från båda håll): x0..x1 längs bilen, y nedre kanten, höjd hh, z = sidans läge (utan tecken)
function sidDekal(M, namn, x0, x1, y, hh, z, px, rita) {
  M.dekal(namn, [x0, y, z + .006], [x1 - x0, 0, 0], [0, hh, 0], [0, 0, 1], px, rita);
  M.dekal(namn, [x1, y, -z - .006], [x0 - x1, 0, 0], [0, hh, 0], [0, 0, -1], px, rita);
}
// skåpbil med högt tak (ambulans, matbil): lutande vindruta, motorhuv, förarhytt med dörrar, rutor, inredning,
// förare, hjul, front och speglar. Bakgaveln (dörrar och lampor) gör varje fordon själv. o = { L, HW, H, lack, forare }
function skapbil(M, o) {
  const F = V.FARG, { L, HW = 1.0, H = 2.75 } = o, LACK = o.lack, BOT = M.mat('Botten', F.botten), PL = M.mat('Plast', F.plast);
  const S = [[0, .45, H - .05, HW - .03, HW - .07], [.06, .38, H, HW, HW - .04], [L - 1.5, .38, H, HW, HW - .04], [L - 1.15, .38, H - .35, HW, HW - .07],
    [L - .45, .38, 1.35, HW, HW - .12], [L - .08, .42, 1.12, HW - .03, HW - .17], [L, .52, .95, HW - .08, HW - .22]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .12, .07) }));
  M.loft(S, (i, j, n, C) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : C && C[1] < .5 && Math.abs(n[2]) > Math.abs(n[1]) ? PL : LACK, { hal: [L - 1.4, L - .5, HW - .2] });
  // vindruta på lutningen (lite utanför ytan längs normalen)
  const A = [L - 1.1, H - .42], B = [L - .5, 1.42], dx = B[0] - A[0], dy = B[1] - A[1], nl = Math.hypot(dx, dy), nx = -dy / nl * .014, ny = dx / nl * .014;
  M.ruta([[A[0] + nx, A[1] + ny, -HW + .16], [A[0] + nx, A[1] + ny, HW - .16], [B[0] + nx, B[1] + ny, HW - .2], [B[0] + nx, B[1] + ny, -HW + .2]], [-dy, dx, 0]);
  M.poly(PL, [[B[0] + .02, B[1] - .05, -HW + .2], [B[0] + .02, B[1] - .05, HW - .2], [B[0] + .1, B[1] - .14, HW - .2], [B[0] + .1, B[1] - .14, -HW + .2]], [1, 1, 0]); // torpedplåt
  for (const s of [-1, 1]) {
    const z = s * (HW + .004);
    M.ruta([[L - 1.7, 1.45, z], [L - .66, 1.45, z], [L - 1.16, H - .52, z], [L - 1.7, H - .52, z]], [0, 0, s]);
    M.springa([L - 1.78, .45], [L - 1.78, H - .45], z); M.springa([L - .55, .45], [L - .6, 1.35], z);
    M.handtag(L - 1.62, 1.3, z);
    M.backspegel(L - .62, 1.55, s * HW, s, M.mat('Svart', F.svart), 1.2);
    M.box(PL, [L - 1.15, .32, s * (HW - .1)], [.55, .05, .2]); // insteg
  }
  // inredning och förare
  const IN = { golv: .55, h: .35, dash: L - .72, fram: L - 1.3, bak: null, hw: HW - .12 };
  M.inredning(IN); M.forare({ ...IN, troja: (o.forare && o.forare.troja) || '#2F5D8F', har: (o.forare && o.forare.har) || '#3A2A1E' });
  // fronten
  M.box(M.mat('Grill', F.grill), [L - .01, .82, 0], [.05, .2, HW * .9]);
  for (let y = .76; y < .9; y += .045) M.box(M.mat('Krom', F.krom), [L + .015, y, 0], [.01, .014, HW * .86]);
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [L - .07, 1.0, s * (HW - .27)], [.1, .1, .3]);
    M.lampa('varsel', [L - .02, .66, s * (HW - .3)], [.04, .03, .24]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [L - .12, 1.0, s * (HW - .07)], [.1, .09, .07]);
  }
  M.stotfangare(L - .01, .5, .22, .14, HW - .02);
  M.regskylt(L + .07, .52, 1);
  // hjul
  for (const x of [1.15, L - .95]) for (const s of [-1, 1]) { M.hjulhus(x, .38, s * (HW + .003), .46, .3); M.hjul(x, .38, s * (HW + .02), .38, .24, { ekrar: 6, falg: '#C9CFD5' }); }
}
module.exports = { hytt, skapbil, varningsljus, ljusramp, bakLampor, bakhjul, CHEVRON, TEXT, sidDekal };
