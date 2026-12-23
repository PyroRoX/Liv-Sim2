// Skolbuss "Skolskjuts": gul buss med mörkt fönsterband, linjeskylt SKOLSKJUTS (lyser), skolbusskylt med
// barn fram och bak, dubbeldörr fram till höger (Lampa_Dörr: mörk när den står öppen vid hållplatsen),
// säten och förare som syns genom rutorna i 3D. Ca 8,6 m.
const V = require('./verktyg'), D = require('./delar');
module.exports = function skolbuss(M) {
  const F = V.FARG, L = 8.6, HW = 1.25, H = 3.1;
  const GUL = M.mat('Lack', '#F2C21B'), BOT = M.mat('Botten', F.botten), SV = M.mat('Svart', F.svart), PL = M.mat('Plast', F.plast);
  const S = [[0, .35, H - .05, HW - .03, HW - .08], [.08, .3, H, HW, HW - .05], [L - .25, .3, H, HW, HW - .05], [L - .05, .32, H - .08, HW - .04, HW - .12], [L, .38, H - .2, HW - .1, HW - .2]]
    .map(([x, y0, y1, wb, wt]) => ({ x, p: M.snitt(y0, y1, wb, wt, .22, .07) }));
  M.loft(S, (i, j, n, C) => n[1] < -.5 * Math.hypot(n[1], n[2]) ? BOT : C && C[1] < .5 && Math.abs(n[2]) > Math.abs(n[1]) ? PL : GUL);
  // vindruta och linjeskylten ovanför
  M.ruta([[L + .004, 1.15, -HW + .2], [L + .004, 1.15, HW - .2], [L + .004, H - .62, HW - .22], [L + .004, H - .62, -HW + .22]], [1, 0, 0]);
  M.box(SV, [L - .02, H - .4, 0], [.04, .3, HW * 2 - .5]);
  M.box(M.mat('Lampa_Skylt', '#3A2A12', { em: [1, .55, .05] }), [L + .002, H - .4, 0], [.01, .24, HW * 2 - .6]);
  M.dekal('linjeskylt', [L + .012, H - .52, HW - .32], [0, 0, -(HW * 2 - .64)], [0, .24, 0], [1, 0, 0], [512, 64], D.TEXT('SKOLSKJUTS', '#FFB21F', .7));
  // mörkt fönsterband och rutor med stolpar längs båda sidorna
  for (const s of [-1, 1]) {
    const z = s * (HW + .004), xe = s > 0 ? L - 1.5 : L - .35;
    M.poly(SV, [[.35, 1.45, z], [xe, 1.45, z], [xe, 2.7, z], [.35, 2.7, z]], [0, 0, s]);
    for (let x = .45; x < xe - .3; x += 1.12) M.ruta([[x, 1.55, z + s * .003], [Math.min(x + 1.0, xe - .08), 1.55, z + s * .003], [Math.min(x + 1.0, xe - .08), 2.6, z + s * .003], [x, 2.6, z + s * .003]], [0, 0, s]);
    for (const x of [1.0, 3.0, 5.0, 7.0]) M.lampa('markering', [x, .55, s * (HW + .005)], [.1, .05, .03]);
  }
  // dubbeldörren fram till höger: glas, mittspringa och dörröppningen (lampa)
  const z1 = HW + .004;
  M.ruta([[L - 1.4, .5, z1], [L - .35, .5, z1], [L - .35, 2.65, z1], [L - 1.4, 2.65, z1]], [0, 0, 1], true);
  M.poly(M.mat('Lampa_Dörr', '#2E3D4F', { em: [.01, .01, .01] }), [[L - 1.38, .52, z1 + .004], [L - .37, .52, z1 + .004], [L - .37, 2.63, z1 + .004], [L - 1.38, 2.63, z1 + .004]], [0, 0, 1]);
  M.springa([L - .875, .5], [L - .875, 2.65], z1 + .006, .01);
  M.springa([L - 1.42, .45], [L - 1.42, 2.7], z1 + .002); M.springa([L - .33, .45], [L - .33, 2.7], z1 + .002);
  // säten, förare och instrumentbräda (syns genom rutorna)
  const IN = { golv: .85, h: .4, dash: L - .45, fram: L - 1.0, bak: null, hw: HW - .2 };
  M.inredning(IN); M.forare({ ...IN, troja: '#5A6E3A', har: '#6B4A2B' });
  const SA = M.mat('Sate', F.sate), RY = M.mat('SateRygg', '#2F5D8F');
  for (let x = .9; x < L - 2.2; x += .85) for (const s of [-1, 1]) {
    M.box(SA, [x, 1.3, s * .72], [.42, .1, .8]); M.box(RY, [x - .2, 1.62, s * .72], [.08, .56, .8]);
  }
  M.box(M.mat('Golv', '#2A2C31'), [L / 2 - .4, .9, 0], [L - 1.2, .04, HW * 2 - .1]);
  // skolbusskylten (barn i en röd triangel) fram under vindrutan och bak
  const BARN = `c.fillStyle='#F7D417';c.fillRect(0,0,w,h);c.strokeStyle='#1E2126';c.lineWidth=w*.04;c.strokeRect(w*.03,w*.03,w-w*.06,h-w*.06);` +
    `c.beginPath();c.moveTo(w*.5,h*.1);c.lineTo(w*.9,h*.78);c.lineTo(w*.1,h*.78);c.closePath();c.fillStyle='#ffffff';c.fill();c.strokeStyle='#D8232A';c.lineWidth=w*.07;c.stroke();` +
    `c.fillStyle='#1E2126';for(const[x,k]of[[.42,1],[.58,.85]]){c.beginPath();c.arc(w*x,h*(.4+(1-k)*.12),w*.045*k,0,7);c.fill();c.fillRect(w*(x-.04*k),h*(.46+(1-k)*.12),w*.08*k,h*.2*k);}` +
    `c.font='bold '+(h*.14)+'px DejaVu Sans';c.textAlign='center';c.fillText('SKOLBUSS',w/2,h*.94);`;
  M.dekal('barnskylt', [L + .012, .72, .3], [0, 0, -.6], [0, .38, 0], [1, 0, 0], [128, 96], BARN);
  M.dekal('barnskylt', [-.012, 2.2, -.4], [0, 0, .8], [0, .55, 0], [-1, 0, 0], [128, 96], BARN);
  // fronten: strålkastare, blinkers, stötfångare och skylt
  for (const s of [-1, 1]) {
    M.lampa('halvljus', [L - .03, .78, s * (HW - .3)], [.08, .14, .34]);
    M.lampa('varsel', [L - .01, .64, s * (HW - .3)], [.05, .03, .3]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [L - .04, .78, s * (HW - .1)], [.08, .12, .08]);
    M.backspegel(L - .15, 2.4, s * (HW - .05), s, SV, 1.8);
  }
  M.stotfangare(L + .02, .48, .26, .14, HW - .05, SV);
  M.regskylt(L + .1, .52, 1);
  // bak: motorlucka med galler, bakruta, lampor, stötfångare och skylt
  M.ruta([[-.006, 2.0, -HW + .3], [-.006, 2.0, HW - .3], [-.006, H - .35, HW - .3], [-.006, H - .35, -HW + .3]], [-1, 0, 0]);
  M.box(M.mat('Grill', F.grill), [-.01, 1.1, 0], [.03, .5, 1.5]);
  for (let y = .9; y < 1.32; y += .07) M.box(SV, [-.03, y, 0], [.01, .025, 1.46]);
  D.bakLampor(M, -.02, 1.0, HW - .14);
  M.lampa('broms', [-.01, H - .2, 0], [.04, .05, .6]);
  M.stotfangare(-.02, .45, .24, .14, HW - .05, SV);
  M.regskylt(-.03, .7, -1);
  // hjul
  for (const x of [2.1, L - 1.85]) for (const s of [-1, 1]) { M.hjulhus(x, .5, s * (HW + .003), .6, .45); M.hjul(x, .5, s * (HW - .01), .5, .34, { ekrar: 8, falg: '#D8DDE2', falgR: .58 }); }
  return { L };
};
