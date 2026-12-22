/* Liv_Sim 2 – händelsernas dirigent. Alla händelser går genom evFire, och dirigenten avgör för varje händelse:
     'kort'  – spelaren får välja (valkortet)
     'sjalv' – figuren bestämmer själv efter sin personlighet (någon står redan vid dörren, eller dagens kort är slut)
     'nej'   – händelsen blir inte av (samma sak nyss, eller dagens kort är slut och inget väntar)
   Stora livshändelser och nödlägen blir alltid kort. Reglerna ligger i DIR. */
'use strict';

const DIR = {
  dag: 2,          // högst så många vanliga valkort per dag
  mellan: 180,     // minst så många minuter mellan två vanliga valkort
  cd: 7,           // samma händelse kommer inte igen inom så många dagar (E.cd kan ange något annat)
  // blir alltid kort och räknas inte mot dagens kort: livshändelser, nödlägen och sådant spelaren själv satt igång
  alltid: new Set(['spisbrand', 'kfm_besok', 'kfm_avhys', 'avsked', 'testamente', 'examen', 'pension', 'brollop', 'kalas', 'hs_konfront', 'hs_avslojad', 'sx_dejtval']),
  // någon eller något väntar redan (vid dörren, på gatan): blir det inget kort bestämmer figuren själv
  plats: new Set(['dorrklocka', 'glassbil', 'grannklagomal', 'granne_socker', 'granne_kakor', 'granne_hjalp', 'granne_insamling', 'granne_katt', 'granne_klagomal']),
  // har en egen orsak som kan hända igen (sjukdom, högtid): ingen spärrtid, men räknas mot dagens kort
  vardag: new Set(['sjuk', 'hogtid', 'dorrklocka'])
};

function dirState() { const st = evState(); return st.dir || (st.dir = { d: -1, n: 0, sist: -1e9, last: {} }); }
function evDirigent(id, E, s, x) {
  if (E.big || DIR.alltid.has(id) || (x && x.tvinga)) return 'kort';
  const D = dirState(); if (D.d !== dayOf()) { D.d = dayOf(); D.n = 0; }
  const cd = Math.max(E.cd || 0, DIR.cd) * 1440, nyss = !DIR.vardag.has(id) && D.last[id] != null && G.t - D.last[id] < cd;
  const plats = DIR.plats.has(id);
  if (nyss) return plats ? 'sjalv' : 'nej';
  const full = D.n >= DIR.dag || G.t - D.sist < DIR.mellan;
  if (full && !plats) return 'nej';   // blir inte av: kan komma en annan dag
  D.last[id] = G.t;                   // spärrtiden räknas från när det faktiskt hände
  if (full) return 'sjalv';
  D.n++; D.sist = G.t;
  return 'kort';
}
// figuren bestämmer själv direkt, utan att händelsen läggs i kön
function evSjalv(id, s, x) {
  const e = { id, sid: s.id, at: G.t, exp: G.t, x, sjalv: 1 };
  try { evAuto(e); } catch (err) { console.warn('evSjalv', id, err); }
}
