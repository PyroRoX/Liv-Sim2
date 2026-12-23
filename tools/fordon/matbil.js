// Matbil (food truck): skåpbil med öppen serveringslucka på båda sidorna, randig markis, disk, menytavla,
// fläkt och skylt på taket. Sju sorter (SORTER) i samma modell: lacken byts och bara sortens skylt
// (material dekal_sort_<id>) visas (carsprites: sort, modell3d/spelet: so). Ca 5,4 m.
const V = require('./verktyg'), D = require('./delar');
const SORTER = { tacos: ['TACOS', '#F2A541'], falafel: ['FALAFEL', '#5FBF6F'], poke: ['POKÉ', '#2F8F83'], crepes: ['CRÊPES', '#FF7EB6'], pizza: ['PIZZA', '#3FA7D6'], thai: ['THAI', '#A05BD6'], burgare: ['BURGARE', '#3B3B48'] };
module.exports = function matbil(M) {
  const F = V.FARG, L = 5.4, HW = 1.05, H = 2.8;
  const LACK = M.mat('Lack', SORTER.tacos[1]), VIT = M.mat('Lack2', '#F6F4EE'), ST = M.mat('Rostfritt', '#C3C8CE'), SV = M.mat('Svart', F.svart);
  D.skapbil(M, { L, HW, H, lack: LACK, forare: { troja: '#F6F4EE' } });
  // vitt tak och en vit list längs sidorna
  M.box(VIT, [(L - 1.5) / 2, H + .01, 0], [L - 1.6, .03, HW * 2 - .14]);
  // serveringsluckan på båda sidorna: mörk öppning med kök, disk, markis och menytavla
  const x0 = .55, x1 = 3.25, y0 = 1.25, y1 = 2.25;
  for (const s of [-1, 1]) {
    const z = s * (HW + .004);
    M.poly(M.mat('Kok', '#2B2420'), [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, s]);
    M.box(ST, [(x0 + x1) / 2, y0 + .45, s * (HW - .25)], [x1 - x0 - .1, .5, .04]);                      // kökets bakvägg
    M.box(M.mat('KokLjus', '#FFF1C9'), [(x0 + x1) / 2, y1 - .06, s * (HW - .3)], [x1 - x0 - .3, .04, .06]); // ljus i köket
    M.box(ST, [(x0 + x1) / 2, y0 - .02, s * (HW + .14)], [x1 - x0 + .1, .05, .32]);                        // disk
    for (const [x, c] of [[.9, '#E4553F'], [1.15, '#F2C21B'], [2.9, '#F4F1EA']]) M.cylY(M.mat('Flaska' + c.slice(1), c), [x, y0 + .12, s * (HW + .14)], .04, .18, 8); // flaskor
    M.box(M.mat('Servett', '#F4F1EA'), [2.5, y0 + .07, s * (HW + .14)], [.16, .1, .12]);
    // markisen: lutar ut och ner från luckans överkant
    M.dekal('markis', [x0 - .1, y1 + .12, z], [x1 - x0 + .2, 0, 0], [0, -.22, s * .72], [0, 1, s * .4], [256, 64],
      `for(let i=0;i<8;i++){c.fillStyle=i%2?'#F6F4EE':'#D8352A';c.fillRect(i*w/8,0,w/8+1,h);}c.fillStyle='rgba(0,0,0,.15)';c.fillRect(0,h*.85,w,h*.15);`);
    for (const x of [x0 - .05, x1 + .05]) M.stang(M.mat('Krom', F.krom), [x, y1 + .1, z], [x, y1 - .1, s * (HW + .72)], .025);
    // menytavla under disken och en liten skylt med priset
    M.dekal('meny', [s > 0 ? x1 - .95 : x1 - .1, .75, z + s * .002], [s * .85, 0, 0], [0, .42, 0], [0, 0, s], [192, 96],
      `c.fillStyle='#22262B';c.fillRect(0,0,w,h);c.strokeStyle='#F6F4EE';c.lineWidth=3;c.strokeRect(4,4,w-8,h-8);c.fillStyle='#F6F4EE';c.font='bold 22px DejaVu Sans';c.textAlign='center';c.fillText('MENY',w/2,28);c.font='16px DejaVu Sans';c.textAlign='left';for(let k=0;k<3;k++){c.fillRect(16,42+k*16,w*.5,3);}c.textAlign='right';c.font='bold 22px DejaVu Sans';c.fillStyle='#F2C21B';c.fillText('85:-',w-14,h-14);`);
  }
  // skylten på taket: en låda med sortens namn på båda sidorna
  M.box(VIT, [2.0, H + .3, 0], [2.6, .52, .16]);
  M.box(LACK, [2.0, H + .58, 0], [2.64, .05, .2]);
  for (const [id, [namn, col]] of Object.entries(SORTER))
    D.sidDekal(M, 'sort_' + id, .8, 3.2, H + .1, .44, .08, [512, 92],
      `c.fillStyle='#F6F4EE';c.fillRect(0,0,w,h);c.fillStyle='${col}';c.font='bold '+(h*.72)+'px DejaVu Sans';c.textAlign='center';c.textBaseline='middle';c.fillText(${JSON.stringify(namn)},w/2,h*.56);` +
      `for(const x of [h*.4,w-h*.4]){c.beginPath();c.arc(x,h/2,h*.16,0,7);c.fill();}`);
  // fläkthuv och gasol
  M.box(ST, [3.7, H + .12, -.4], [.4, .2, .4]); M.box(ST, [3.7, H + .25, -.4], [.5, .04, .5]);
  M.cylY(M.mat('Gasol', '#D8352A'), [.25, H + .2, .55], .13, .38, 10);
  // bakgaveln: dörr med ruta, lampor, steg och skylt
  M.springa([.02, .5], [.02, H - .25], 0, .012);
  M.ruta([[-.006, 1.8, -.7], [-.006, 1.8, .7], [-.006, H - .4, .7], [-.006, H - .4, -.7]], [-1, 0, 0]);
  M.box(M.mat('Krom', F.krom), [-.02, 1.35, .2], [.02, .04, .14]);
  for (const s of [-1, 1]) {
    M.lampa('bakljus', [-.01, 1.15, s * (HW - .06)], [.05, .3, .1]);
    M.lampa('broms', [-.01, 1.5, s * (HW - .06)], [.05, .14, .1]);
    M.lampa(s < 0 ? 'blink_v' : 'blink_h', [-.01, .95, s * (HW - .06)], [.05, .12, .1]);
    M.lampa('back', [-.01, .7, s * (HW - .1)], [.05, .08, .1]);
  }
  M.stotfangare(-.01, .48, .2, .14, HW - .02);
  M.box(M.mat('Plast', F.plast), [-.2, .38, 0], [.3, .05, 1.0]);
  M.regskylt(-.02, .98, -1, .52, .11);
  return { L };
};
module.exports.SORTER = SORTER;
