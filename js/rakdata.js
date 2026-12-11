/* Liv_Sim 2 – inställningar och data för räkningar, skulder, inkasso och Kronofogden.
   Alla belopp, tider och texter som går att justera ligger här. Tider är i speldagar.
   En räkningsperiod är en spelvecka (7 dagar), samma rytm som lönen och lånedragningarna. */
'use strict';

const RAK = {
  period: 7,            // dagar mellan de återkommande räkningarna
  arrive: 1,            // veckodag då räkningarna kommer (0 = söndag, 1 = måndag …)
  postHour: 9,          // klockslag då posten kommer
  dueDays: 4,           // dagar från ankomst till förfallodag
  elCut: 3,             // dagar efter förfallodagen innan elbolaget stänger av strömmen

  // återkommande räkningar. amt(c) räknar ut beloppet per period. c = { val, adults, kids, phones, season, tv }
  types: {
    hyra: { n: 'Boendeavgift', e: '🏠', from: 'Ekbacken Bostäder AB', amt: c => 250 + c.val * .012, d: 'Avgiften för bostaden: värme, vatten, sophämtning och underhåll.' },
    el: { n: 'El', e: '⚡', from: 'Nordel Energi', amt: c => (90 + 20 * (c.adults + c.kids)) * ({ vinter: 1.6, host: 1.15, var: 1, sommar: .8 }[c.season] || 1), d: 'Elen kostar mer på vintern när det är mörkt och kallt.' },
    mobil: { n: 'Mobilabonnemang', e: '📱', from: 'Ringo Mobil', amt: c => 49 * c.phones, d: '49 kr per person med egen mobil (från tonåren).' },
    internet: { n: 'Bredband', e: '🌐', from: 'Fiberlina', amt: () => 79, d: 'Bredband till hela hemmet.' },
    forsakring: { n: 'Hemförsäkring', e: '🛡️', from: 'Trygga Försäkringar', amt: c => 39 + c.val * .001, d: 'Försäkrar hemmet mot brand, vattenskador och inbrott.' },
    stream: { n: 'Streamingtjänst', e: '📺', from: 'Flimmer', amt: () => 39, when: c => c.tv, d: 'Filmer och serier på tv:n. Kommer bara om ni har en tv.' }
  },
  // engångsräkningar som händelser och andra delar av spelet skickar (rakAdd(k, belopp))
  once: {
    tand: { n: 'Tandläkare', e: '🦷', from: 'Tandkliniken Lyset', days: 7 },
    rep: { n: 'Reparation', e: '🔧', from: 'Fixarna Hemservice', days: 7 },
    bot: { n: 'Böter', e: '🚔', from: 'Polismyndigheten', days: 10 },
    pbot: { n: 'Parkeringsavgift', e: '🅿️', from: 'Stadens P-bolag', days: 7 },
    faktura: { n: 'Köp på faktura', e: '🛍️', from: 'Kvickbetal', days: 14 },
    gammal: { n: 'Räkning', e: '🧾', from: 'Okänd avsändare', days: 4 }
  },
  // engångshändelser som skickar en räkning
  events: {
    tand: { min: 250, max: 900 },
    rep: { min: 400, max: 1500 },
    pbot: { amt: 350 },
    bot: { amt: 1500 }
  },

  // svårighetsgrad: f = avgifter och räntor gånger, t = tider gånger
  diff: {
    latt: { n: 'Lätt', f: .5, t: 1.5 },
    normal: { n: 'Normal', f: 1, t: 1 },
    real: { n: 'Realistisk', f: 1.3, t: .75 }
  },

  txt: {
    post: n => n > 1 ? `Det har kommit ${n} räkningar i brevlådan.` : 'Det har kommit en räkning i brevlådan.',
    autoOk: (b) => `Autogiro: ${b.n.toLowerCase()} på ${kr(b.amt)} är betald.`,
    autoFail: (b) => `Autogirot för ${b.n.toLowerCase()} gick inte igenom. Det fanns inte ${kr(b.amt)} på kontot.`,
    dueSoon: (b) => `${b.n} på ${kr(b.amt)} förfaller i morgon.`,
    overdue: (b) => `${b.n} från ${b.from} har passerat förfallodagen.`,
    elCut: 'Nordel Energi har stängt av strömmen på grund av en obetald elräkning.',
    elBack: 'Strömmen är tillbaka!'
  }
};
