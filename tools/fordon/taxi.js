// Taxi: Familjekombin i gult med taklykta (TAXI, lyser), text och telefonnummer på framdörrarna,
// rutigt band längs sidan och gula regskyltar (som svenska taxibilar). 4,7 m.
const V = require('./verktyg'), D = require('./delar');
module.exports = function taxi(M) {
  M.mat('Skylt', '#F2D21B');                         // gula skyltar: måste skapas före kombins regskyltar
  const r = require('./kombi')(M, '#F2C21B');
  // taklyktan: svart fot och en lysande skylt med texten TAXI framåt och bakåt
  M.box(M.mat('Svart', V.FARG.svart), [2.0, 1.56, 0], [.36, .05, .5]);
  M.box(M.mat('Lampa_Skylt', '#FFE27A', { em: [1, .85, .3] }), [2.0, 1.68, 0], [.3, .2, .62]);
  for (const s of [-1, 1]) M.dekal('taklykta', [2.0 + s * .152, 1.6, s * .29], [0, 0, -s * .58], [0, .16, 0], [s, 0, 0], [256, 72], D.TEXT('TAXI', '#1E2126', .8));
  // dörrarna: TAXI och ett påhittat nummer, och ett rutigt band
  D.sidDekal(M, 'taxidorr', 2.2, 3.25, .56, .26, .905, [384, 96],
    `c.clearRect(0,0,w,h);c.fillStyle='#1E2126';c.font='bold '+(h*.46)+'px DejaVu Sans';c.textAlign='center';c.textBaseline='middle';c.fillText('TAXI',w/2,h*.3);c.font='bold '+(h*.3)+'px DejaVu Sans';c.fillText('020-12 34 56',w/2,h*.78);`);
  D.sidDekal(M, 'taxiband', .25, 4.4, .47, .06, .905, [512, 16], `const n=64,s=w/n;for(let i=0;i<n;i++)for(let r=0;r<2;r++){c.fillStyle=(i+r)%2?'#1E2126':'#F2C21B';c.fillRect(i*s,r*h/2,s+1,h/2+1);}`);
  return r;
};
