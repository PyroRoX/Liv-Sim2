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

// ---- kedjan när en räkning inte betalas (steg 2: förfallen → påminnelse → inkassokrav) ----------------------------
// after = dagar efter föregående steg (förfallodag eller sista betalningsdag), pay = dagar att betala, fee = avgift i kr
Object.assign(RAK, {
  intYear: 10.5,        // dröjsmålsränta i procent per spelår (referensräntan + 8 procentenheter)
  wrongChance: .06,     // chans att en vecka innehåller en felaktig dubbelfakturering (kan bestridas)
  chain: {
    open: { n: 'Obetald', e: '🧾', c: '#7c8597' },
    late: { n: 'Förfallen', e: '⏰', c: '#d6a21e' },
    pam: { n: 'Påminnelse', e: '✉️', c: '#e0782b', after: 2, pay: 5, fee: 60 },
    ink: { n: 'Inkassokrav', e: '📮', c: '#d2463a', after: 1, pay: 8, fee: 180, from: 'Nordkredit Inkasso AB', bg: '5521-0490' },
    plan: { n: 'Avbetalningsplan', e: '📆', c: '#4f7fd6', fee: 170, parts: 4 },
    tvist: { n: 'Bestridd', e: '⚖️', c: '#7c6bd6', reply: 1 }
  },
  // brev och sms. b = räkningen, o = extra uppgifter. Varje brev: { typ: 'brev' | 'sms', subj, body }
  letters: {
    late: (b, o) => ({ typ: 'sms', subj: `${b.from}: obetald faktura`, body: `Hej! Vi har inte fått betalt för din faktura för ${b.n.toLowerCase()} på ${kr(b.amt)} som förföll ${o.due}. Från förfallodagen räknas dröjsmålsränta (${o.rate} % per år). Har du redan betalat kan du bortse från detta meddelande. Mvh ${b.from}` }),
    pam: (b, o) => ({ typ: 'brev', subj: 'Betalningspåminnelse', body: `Enligt våra noteringar har vi inte fått betalt för nedanstående faktura.\n\nFaktura: ${b.n}\nUrsprungligt belopp: ${kr(b.amt)}\nUpplupen dröjsmålsränta: ${kr(o.int)}\nPåminnelseavgift: ${kr(o.fee)}\n\nVänligen betala ${kr(o.owe)} senast ${o.due}.\n\nOm betalning inte sker kan ärendet komma att lämnas till inkasso, vilket medför ytterligare kostnader. Har du invändningar mot fakturan ska du kontakta oss snarast.\n\nMed vänlig hälsning\n${b.from}\nKundservice` }),
    ink: (b, o) => ({ typ: 'brev', subj: `Inkassokrav – ärende ${o.nr}`, body: `${o.cred} har uppdragit åt Nordkredit Inkasso AB att driva in följande fordran.\n\nFordran: ${b.n}\nKapitalbelopp: ${kr(b.amt)}\nDröjsmålsränta: ${kr(o.int)}\nPåminnelseavgift: ${kr(o.pfee)}\nInkassoavgift: ${kr(o.fee)}\nAtt betala: ${kr(o.owe)}\n\nBetala senast ${o.due} till bankgiro ${RAK.chain.ink.bg}. Ange ärendenummer ${o.nr}.\n\nOm du inte betalar, inte kontaktar oss för en avbetalningsplan och inte bestrider kravet kan vi ansöka om betalningsföreläggande hos Kronofogden. Det kan leda till en betalningsanmärkning.\n\nAnser du att kravet är felaktigt ska du bestrida det skriftligt och ange skälet.\n\nNordkredit Inkasso AB` }),
    inkLast: (b, o) => ({ typ: 'brev', subj: `Sista påminnelse – ärende ${o.nr}`, body: `Vi har fortfarande inte fått betalt för ärende ${o.nr} (${kr(o.owe)}).\n\nOm betalning inte sker omgående kommer vi att ansöka om betalningsföreläggande hos Kronofogden utan ytterligare meddelande.\n\nKontakta oss om du vill göra upp en avbetalningsplan.\n\nNordkredit Inkasso AB` }),
    planOk: (b, o) => ({ typ: 'brev', subj: `Bekräftelse avbetalningsplan – ärende ${o.nr}`, body: `Vi bekräftar att du har ingått en avbetalningsplan.\n\nSkuld inklusive avgift för avbetalningsplan (${kr(o.fee)}): ${kr(o.tot)}\nAntal delbetalningar: ${o.parts}\nBelopp per vecka: ${kr(o.per)}\n\nDelbetalningarna dras från ditt konto varje fredag. Så länge planen följs vidtar vi inga ytterligare åtgärder. Uteblir en betalning hävs planen och hela skulden förfaller till betalning.\n\nNordkredit Inkasso AB` }),
    planPart: (b, o) => ({ typ: 'sms', subj: 'Nordkredit Inkasso: delbetalning', body: `Vi har tagit emot ${kr(o.per)} för ärende ${o.nr}. Kvar att betala: ${kr(o.left)}. Tack!` }),
    planDone: (b, o) => ({ typ: 'brev', subj: `Ärende ${o.nr} är avslutat`, body: `Skulden i ärende ${o.nr} är nu betald i sin helhet och ärendet är avslutat.\n\nTack för att du har följt avbetalningsplanen.\n\nNordkredit Inkasso AB` }),
    planBroken: (b, o) => ({ typ: 'brev', subj: `Avbetalningsplanen har hävts – ärende ${o.nr}`, body: `Delbetalningen den här veckan kunde inte dras från ditt konto. Avbetalningsplanen har därför hävts och hela den återstående skulden, ${kr(o.owe)}, ska betalas senast ${o.due}.\n\nOm betalning inte sker kan ärendet lämnas till Kronofogden.\n\nNordkredit Inkasso AB` }),
    tvist: (b, o) => ({ typ: 'brev', subj: 'Vi har tagit emot ditt bestridande', body: `Vi har tagit emot ditt bestridande av ${o.nr ? `ärende ${o.nr}` : `fakturan för ${b.n.toLowerCase()}`}. Ärendet är vilande medan vi utreder det, och du får besked inom ${o.days} dag${o.days > 1 ? 'ar' : ''}.\n\n${o.from}` }),
    tvistOk: (b, o) => ({ typ: 'brev', subj: 'Kravet har återkallats', body: `Vi har gått igenom ärendet och kan konstatera att fakturan för ${b.n.toLowerCase()} på ${kr(b.amt)} var felaktig. Den är en dubbelfakturering av en faktura som redan var betald.\n\nKravet har återkallats och alla avgifter och räntor har strukits. Vi ber om ursäkt för besväret.\n\n${o.from}` }),
    tvistNo: (b, o) => ({ typ: 'brev', subj: 'Besked om ditt bestridande', body: `Vi har gått igenom ditt bestridande men anser att kravet är korrekt. Fakturan avser ${b.n.toLowerCase()} som har levererats enligt avtal.\n\nKravet kvarstår. Betala ${kr(o.owe)} senast ${o.due}.\n\nOm du fortfarande anser att kravet är felaktigt kan frågan till slut prövas i domstol, men det kan bli dyrt om du förlorar.\n\n${o.from}` })
  },
  // korta förklaringar som visas i breven ("Vad är …?")
  info: {
    late: ['Vad är dröjsmålsränta?', 'När förfallodagen har passerat får företaget ta ut dröjsmålsränta på det obetalda beloppet. I Sverige är den referensräntan plus 8 procentenheter per år. Ju längre det dröjer, desto mer kostar det.'],
    pam: ['Vad är en betalningspåminnelse?', 'En påminnelse är ett brev från företaget om att räkningen inte är betald. Företaget får ta ut en påminnelseavgift på högst 60 kr om det står i avtalet. Betalar man nu slipper man inkasso.'],
    ink: ['Vad är ett inkassokrav?', 'Ett inkassokrav skickas av ett inkassobolag som företaget har lämnat skulden till. Det får kosta en inkassoavgift (180 kr). Man kan betala, be om en avbetalningsplan eller bestrida kravet om man tycker att det är fel. Gör man ingenting kan kravet gå vidare till Kronofogden.'],
    plan: ['Vad är en avbetalningsplan?', 'Med en avbetalningsplan delar man upp skulden i mindre delar. Inkassobolaget får ta ut en avgift för att lägga upp planen (170 kr). Så länge man betalar varje del går ärendet inte vidare.'],
    tvist: ['Vad betyder det att bestrida?', 'Att bestrida är att säga emot ett krav man tycker är felaktigt, till exempel om man redan har betalat eller aldrig har beställt varan. Då måste den som kräver pengarna utreda saken. Bestrider man ett riktigt krav utan skäl går ärendet vidare ändå.']
  }
});
