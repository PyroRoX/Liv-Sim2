// Ambulans (svensk): gul skåpbil med grön-gult rutmönster längs sidorna, texten AMBULANS (spegelvänd på huven),
// blå livets stjärna, blåljusramp med vita blixtljus, blåljus i grillen och i bakre takhörnen. Ca 6,0 m.
const V = require('./verktyg'), D = require('./delar');
module.exports = function ambulans(M) {
  const F = V.FARG, L = 6.0, HW = 1.0, H = 2.75;
  const GUL = M.mat('Lack', '#F3E21B'), SV = M.mat('Svart', F.svart), PL = M.mat('Plast', F.plast);
  D.skapbil(M, { L, HW, H, lack: GUL, forare: { troja: '#2E6B3C' } });
  // rutmönster (battenburg) i två rader längs sidorna, och ett grönt band runt taket
  D.sidDekal(M, 'battenburg', .1, L - .5, .9, .42, HW, [1024, 72],
    `const n=28,s=w/n;for(let i=0;i<n;i++)for(let r=0;r<2;r++){c.fillStyle=(i+r)%2?'#F7E81C':'#1F8A3B';c.fillRect(i*s,r*h/2,s+1,h/2+1);}`);
  D.sidDekal(M, 'ambtext', .5, L - 1.95, 1.58, .42, HW, [768, 96],
    `c.clearRect(0,0,w,h);c.fillStyle='#1F8A3B';c.font='bold '+(h*.74)+'px DejaVu Sans';c.textAlign='center';c.textBaseline='middle';c.fillText('AMBULANS',w*.6,h*.55);` +
    `const x=h*.6,y=h*.52,r=h*.46;c.fillStyle='#1D5BD6';for(let k=0;k<3;k++){c.save();c.translate(x,y);c.rotate(k*Math.PI/3);c.fillRect(-r*.24,-r,r*.48,r*2);c.restore();}` +
    `c.fillStyle='#ffffff';c.fillRect(x-r*.05,y-r*.7,r*.1,r*1.35);c.beginPath();c.arc(x,y-r*.62,r*.1,0,7);c.fill();`);
  D.sidDekal(M, 'ambband', .1, L - 1.55, H - .2, .12, HW - .03, [512, 16], `c.fillStyle='#1F8A3B';c.fillRect(0,0,w,h);`);
  // spegelvänd text på huven (läses rätt i backspegeln)
  M.dekal('ambhuv', [L - .1, 1.15, .6], [0, 0, -1.2], [-.2, .125, 0], [1, 1.5, 0], [512, 96],
    `c.clearRect(0,0,w,h);c.translate(w,0);c.scale(-1,1);c.fillStyle='#1F8A3B';c.font='bold '+(h*.8)+'px DejaVu Sans';c.textAlign='center';c.textBaseline='middle';c.fillText('AMBULANS',w/2,h*.55);`);
  // blåljusramp över vindrutan med vita blixtljus
  M.box(SV, [L - 1.65, H + .04, 0], [.32, .08, HW * 2 - .2]);
  for (const s of [-1, 1]) { M.lampa(s < 0 ? 'bla_v' : 'bla_h', [L - 1.65, H + .14, s * .52], [.26, .13, .66]); }
  M.lampa('extra', [L - 1.65, H + .14, 0], [.24, .1, .3]);
  // blåljus i grillen och i bakre takhörnen, extra blixtljus
  for (const s of [-1, 1]) {
    M.lampa(s < 0 ? 'bla_v' : 'bla_h', [L + .02, .82, s * (HW * .62)], [.04, .07, .14]);
    M.lampa(s < 0 ? 'bla_v' : 'bla_h', [.12, H - .1, s * (HW - .1)], [.16, .14, .14]);
    M.lampa('markering', [L - 2.0, .62, s * (HW + .005)], [.1, .05, .03]);
  }
  // bakgaveln: två dörrar med rutor, handtag, steg, lampor och skylt
  M.springa([.02, .5], [.02, H - .25], 0, .012);
  M.box(M.mat('Springa', '#1C1F24'), [-.004, 1.5, 0], [.004, H - .75, .016]);
  for (const s of [-1, 1]) {
    M.ruta([[-.006, 1.75, s * .08], [-.006, 1.75, s * (HW - .2)], [-.006, H - .35, s * (HW - .2)], [-.006, H - .35, s * .08]], [-1, 0, 0]);
    M.box(M.mat('Krom', F.krom), [-.02, 1.35, s * .14], [.02, .04, .12]);
    M.lampa('bakljus', [-.01, 1.15, s * (HW - .06)], [.05, .3, .1]);
    M.lampa('broms', [-.01, 1.5, s * (HW - .06)], [.05, .14, .1]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [-.01, .95, s * (HW - .06)], [.05, .12, .1]);
    M.lampa('back', [-.01, .7, s * (HW - .1)], [.05, .08, .1]);
  }
  M.lampa('broms', [-.01, H - .08, 0], [.04, .04, .5]);
  M.dekal('ambchevron', [-.012, .58, -HW + .05], [0, 0, HW * 2 - .1], [0, .3, 0], [-1, 0, 0], [256, 40], D.CHEVRON('#1F8A3B', '#F7E81C'));
  M.stotfangare(-.01, .48, .2, .14, HW - .02);
  M.box(PL, [-.2, .38, 0], [.3, .05, 1.0]);
  M.regskylt(-.02, .98, -1, .52, .11);
  return { L };
};
