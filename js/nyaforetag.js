/* Liv_Sim 2 – nya företag norr om stan: Restaurang Gaffeln, Salong Saxen och Macken.
   Byggnaderna är layouter i BLD_LAYOUTS (byggnader.js). Här finns platserna, öppettiderna,
   vad man kan göra där och vilka möbler figurerna går till. */
'use strict';

Object.assign(PLACES, {
  salong: { n: 'Salong Saxen', e: '💇', open: [9, 18], x: -19, y: -42, w: 9, d: 6, lot: [-23, -48, -7, -30], desc: 'Frisörsalong med tre stolar. Klippning, färg och naglar.' },
  restaurang: { n: 'Restaurang Gaffeln', e: '🍽️', open: [11, 23], x: 26, y: -44, w: 12, d: 8, lot: [24, -48, 40, -30], desc: 'Middag, dagens lunch och efterrätt. Uteservering på sommaren.' },
  mack: { n: 'Macken', e: '⛽', open: [0, 24], x: 49, y: -45, w: 7, d: 6, lot: [47, -48, 64, -30], desc: 'Dygnet runt: korv med bröd, kaffe, godis och bensin.' }
});
// skogen växer inte på tomterna
for (const k of ['salong', 'restaurang', 'mack']) SERVICE_LOTS.push(PLACES[k].lot);
Object.assign(ARROW_Z, { salong: 110, restaurang: 140, mack: 120 });

Object.assign(CACTS, {
  // restaurangen
  middag: { n: 'Äta middag', e: '🍝', dur: 60, cost: 220, at: ['restaurang'], hours: [16, 23], eff: { hunger: 3, noje: .6, socialt: .4 }, anim: 'eat', sit: 1, meet: .2, mood: 'restaurang' },
  lunch_r: { n: 'Dagens lunch', e: '🥗', dur: 35, cost: 119, at: ['restaurang'], hours: [11, 15], eff: { hunger: 2.6, noje: .3 }, anim: 'eat', sit: 1, meet: .15 },
  efterratt: { n: 'Efterrätt', e: '🍨', dur: 20, cost: 75, at: ['restaurang'], eff: { hunger: .8, noje: .8 }, anim: 'eat', sit: 1 },
  vinbar: { n: 'Ett glas i baren', e: '🍷', dur: 25, cost: 90, at: ['restaurang'], eff: { noje: .6, socialt: .6 }, anim: 'eat', meet: .3, adult: 1 },
  // frisören
  klippning: { n: 'Klippa sig', e: '💇', dur: 40, cost: 280, at: ['salong'], eff: { komfort: .4, hygien: .5 }, anim: 'use', sit: 1, mood: 'nyfrisyr', ok: s => s.stage !== 'bebis',
    done: s => { const D = CACTS.sh_klipp; if (D && D.done) D.done(s); } },
  harfarg: { n: 'Färga håret', e: '🎨', dur: 50, cost: 380, at: ['salong'], eff: { komfort: .3, noje: .4 }, anim: 'use', sit: 1, mood: 'nyfrisyr', ok: s => s.stage !== 'bebis' && s.stage !== 'barn',
    done: s => { s.look.hc = (s.look.hc + 1 + rnd(HAIRC.length - 1)) % HAIRC.length; UI.simsKey = ''; const hd = $('#phead'); if (hd) hd.dataset.k = ''; vlog(s, 'Håret har fått en ny färg!'); } },
  naglar: { n: 'Fixa naglarna', e: '💅', dur: 30, cost: 200, at: ['salong'], eff: { komfort: .5, noje: .4 }, anim: 'use', sit: 1, mood: 'naglar' },
  tidningar: { n: 'Bläddra i tidningar', e: '📰', dur: 15, at: ['salong'], eff: { noje: .3, komfort: .2 }, anim: 'read', sit: 1 },
  // macken
  tanka: { n: 'Tanka bilen', e: '⛽', dur: 10, cost: 450, at: ['mack'], eff: { noje: .1 }, anim: 'use', adult: 1 },
  korv_mack: { n: 'Korv med bröd', e: '🌭', dur: 15, cost: 35, at: ['mack'], eff: { hunger: 1.6, noje: .3 }, anim: 'eat' },
  kaffe_mack: { n: 'Kaffe och bulle', e: '☕', dur: 15, cost: 45, at: ['mack'], eff: { hunger: .8, energi: .6, noje: .2 }, anim: 'eat', sit: 1 },
  godis_mack: { n: 'Köpa godis', e: '🍬', dur: 8, cost: 30, at: ['mack'], eff: { noje: .6, hunger: .3 }, anim: 'eat' }
});
for (const k of ['toa', 'vila']) CACTS[k].at.push('salong', 'restaurang', 'mack');
CACTS.toa.at = CACTS.toa.at.filter(k => k !== 'mack');   // macken har ingen toalett
if (CACTS.automat) CACTS.automat.at.push('mack');
Object.assign(MOODLETS, {
  restaurang: { n: 'Åt middag på restaurang', v: 8, emo: 'glad', dur: 420 },
  naglar: { n: 'Nya naglar', v: 5, emo: 'glad', dur: 600 }
});
// figurerna går till rätt möbel inne på platserna (inne.js)
Object.assign(INNE_ACT, {
  middag: ['matbord2', 'stol'], lunch_r: ['matbord2', 'cafebord', 'stol'], efterratt: ['cafebord', 'matbord2', 'stol'], vinbar: ['barstol', 'bardisk'],
  klippning: ['frisorstol'], harfarg: ['frisorstol'], naglar: ['frisorstol', 'vantbank'], tidningar: ['vantbank'],
  tanka: ['bensinpump'], korv_mack: ['kassadisk'], kaffe_mack: ['cafebord', 'stol', 'kaffe'], godis_mack: ['varuhylla', 'kylmonter'], automat: ['varuautomat']
});
// ljussken på kvällen
{ const _el = emptyLots; emptyLots = function (list) {
  _el.apply(this, arguments);
  for (const [k, col] of [['salong', '210,250,245'], ['restaurang', '255,205,130'], ['mack', '255,245,210']]) { const P = PLACES[k]; cityC.glow.push([P.x + P.w / 2, P.y + P.d + .8, 30, 140, col, k]); }
}; }
