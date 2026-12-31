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
  elLugn: ['plan', 'tvist', 'domstol'],   // en elräkning i de här lägena stänger inte av strömmen
  giroForst: ['el', 'hyra'],   // autogirot betalar de här först när pengarna inte räcker till allt
  giroEj: ['plan', 'tvist', 'domstol', 'kfm'],   // räkningar i de här lägena rör autogirot inte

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
    // f = avgifter och ränta, t = tid att betala, anm = år med betalningsanmärkning, evict = kan bli avhyst,
    // items = högst så många saker vid Kronofogdens besök, res = förbehållsbeloppet (det man får behålla av lönen)
    latt: { n: 'Lätt', e: '🌱', f: .5, t: 1.5, anm: 1, evict: false, items: 3, res: 1.25, d: 'Halva avgifterna, mer tid att betala, betalningsanmärkning i ett år, Kronofogden tar högst tre saker och ingen avhysning.' },
    normal: { n: 'Normal', e: '⚖️', f: 1, t: 1, anm: 2, evict: true, items: 6, res: 1, d: 'Avgifter och tider ungefär som i verkligheten, men anmärkningen syns i två år.' },
    real: { n: 'Realistisk', e: '🧱', f: 1.3, t: .75, anm: 3, evict: true, items: 6, res: .9, d: 'Högre avgifter, kortare tid, anmärkning i tre år och ett snålare förbehållsbelopp. För den som vill ha det svårt.' }
  },

  txt: {
    post: n => n > 1 ? `Det har kommit ${n} räkningar i brevlådan.` : 'Det har kommit en räkning i brevlådan.',
    autoOk: (b) => `Autogiro: ${b.n.toLowerCase()} på ${kr(rakOwe(b))} är betald.`,
    autoSpar: v => `${kr(v)} togs från sparkontot.`,
    autoFail: (b) => `Autogirot för ${b.n.toLowerCase()} gick inte igenom. Det fanns inte ${kr(b.amt)} på kontot. Banken försöker igen så fort det finns pengar.`,
    dueSoon: (b) => `${b.n} på ${kr(b.amt)} förfaller i morgon.`,
    overdue: (b) => `${b.n} från ${b.from} har passerat förfallodagen.`,
    elCut: 'Nordel Energi har stängt av strömmen på grund av en obetald elräkning.',
    elBack: 'Strömmen är tillbaka!'
  }
};

// ---- kedjan när en räkning inte betalas (steg 2: förfallen → påminnelse → inkassokrav) ----------------------------
// after = dagar efter föregående steg (förfallodag eller sista betalningsdag), pay = dagar att betala, fee = avgift i kr
Object.assign(RAK, {
  intYear: 10.5,        // dröjsmålsränta i procent per levnadsår (LAN_YEAR dagar) (referensräntan + 8 procentenheter)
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

// ---- steg 3: Kronofogden, utmätning och avhysning ------------------------------------------------------------------
Object.assign(RAK.chain, {
  bf: { n: 'Betalningsföreläggande', s: 'Föreläggande', e: '⚖️', c: '#9b2c2c' },
  domstol: { n: 'Tingsrätten', e: '🏛️', c: '#6b2c9b' },
  kfm: { n: 'Kronofogden', e: '🏛️', c: '#5a1f1f' }
});
Object.assign(RAK, {
  kfm: {
    from: 'Kronofogden',
    bfAfter: 2,          // dagar efter inkassokravets sista dag innan inkassobolaget ansöker om betalningsföreläggande
    bfFee: 300,          // ansökningsavgift som läggs på skulden
    bfPay: 7,            // dagar att betala eller bestrida föreläggandet
    utslagFee: 600,      // kostnad för verkställighet efter utslag
    domDays: 2,          // dagar innan tingsrätten meddelar dom efter ett bestridande
    domFee: 1000,        // rättegångskostnader om man förlorar i tingsrätten
    anmYears: 3,         // betalningsanmärkningen sparas så här många år (levnadsår = en vecka)
    // löneutmätning varje fredag: det som är över förbehållsbeloppet dras, högst hela skulden
    reserve: { adult: 900, child: 450 },   // förbehållsbelopp per vecka, plus boendeavgiften
    visitEvery: 7,       // dagar mellan Kronofogdens besök när löneutmätning inte räcker
    visitNotice: 2,      // dagar mellan varselbrevet och besöket
    visitHour: 10,
    auction: .5,         // andel av priset som utmätta saker säljs för
    minItem: 300,        // saker billigare än så tas inte
    maxItems: 6,
    carMin: 2000,        // bilen tas om den är värd minst så här mycket (och inte är belånad)
    // saker som inte får utmätas (det man behöver för att leva och barnens saker)
    protect: ['bed', 'table', 'chair', 'stove', 'fridge', 'toilet', 'shower', 'tub', 'basin', 'sink', 'counter', 'mailbox', 'crib', 'wardrobe', 'dresser', 'nightstand', 'washer', 'microwave', 'lamp', 'towelrack', 'grave', 'toybox', 'rockhorse', 'playtent', 'swing', 'desk']
  },
  evict: {
    from: 'Ekbacken Bostäder AB',
    notice: 14,          // dagar efter förfallodagen för den äldsta obetalda boendeavgiften innan avtalet sägs upp
    chance: 7,           // sista chansen: dagar att betala hela skulden för boendet efter uppsägningen
    kfmDays: 3,          // dagar från Kronofogdens underrättelse till avhysningen
    sale: .75,           // bostaden säljs för den här andelen av värdet, överskottet efter skulderna går till familjen
    home: 'stuga'        // dit familjen får flytta
  }
});
Object.assign(RAK.letters, {
  bf: (b, o) => ({ typ: 'brev', subj: `Betalningsföreläggande – mål nr ${o.mal}`, body: `Nordkredit Inkasso AB har ansökt om betalningsföreläggande mot dig.\n\nSökanden yrkar att du ska betala:\nKapitalbelopp: ${kr(b.amt)}\nRänta och avgifter: ${kr(o.owe - b.amt)}\nTotalt: ${kr(o.owe)}\n(varav ansökningsavgift ${kr(o.fee)})\n\nDu ska senast ${o.due} antingen betala skulden eller bestrida kravet.\n\nOm du inte svarar kan Kronofogden meddela utslag. Det innebär att du blir skyldig att betala, att skulden kan drivas in med tvång och att du får en betalningsanmärkning.\n\nKronofogden` }),
  bfTvist: (b, o) => ({ typ: 'brev', subj: `Bestridande mottaget – mål nr ${o.mal}`, body: `Du har bestridit kravet i mål nr ${o.mal}. Sökanden har begärt att målet överlämnas till tingsrätten, som kommer att pröva om du är skyldig att betala. Besked kommer inom ${o.days} dagar.\n\nKronofogden` }),
  dom: (b, o) => ({ typ: 'brev', subj: `Dom – mål nr ${o.mal}`, body: `Tingsrätten har prövat målet och bifaller käromålet. Du ska betala ${kr(b.amt)} jämte ränta och avgifter samt motpartens rättegångskostnader med ${kr(o.fee)}.\n\nTotalt att betala: ${kr(o.owe)}\n\nDomen kan verkställas av Kronofogden och en betalningsanmärkning registreras.\n\nTingsrätten` }),
  domOk: (b, o) => ({ typ: 'brev', subj: `Dom – mål nr ${o.mal}`, body: `Tingsrätten har prövat målet och ogillar käromålet. Fakturan var en dubbelfakturering av en redan betald faktura. Du behöver inte betala något.\n\nTingsrätten` }),
  utslag: (b, o) => ({ typ: 'brev', subj: `Utslag – mål nr ${o.mal}`, body: `Du har inte betalat eller bestridit kravet i tid. Kronofogden har därför meddelat utslag: du är skyldig att betala ${kr(o.owe)} till Nordkredit Inkasso AB.\n\nUtslaget gäller som en dom. Skulden har överlämnats för verkställighet, vilket betyder att Kronofogden kan ta en del av lönen (löneutmätning) eller sälja saker av värde (utmätning).\n\nEn betalningsanmärkning registreras och finns kvar i ${o.years} år.\n\nDu kan när som helst betala hela skulden direkt till Kronofogden.\n\nKronofogden` }),
  lone: (b, o) => ({ typ: 'brev', subj: 'Beslut om löneutmätning', body: `Kronofogden har beslutat om löneutmätning för att betala era skulder (${kr(o.debt)}).\n\nInkomster per vecka: ${kr(o.inc)}\nFörbehållsbelopp (det ni får behålla att leva på): ${kr(o.res)}\nUtmätning per vecka: ${kr(o.take)}\n\nBeloppet dras varje fredag tills skulden är betald. Förbehållsbeloppet räknas ut efter hur många ni är i hushållet och vad boendet kostar.\n\nKronofogden` }),
  lonePart: (b, o) => ({ typ: 'sms', subj: 'Kronofogden: löneutmätning', body: `${kr(o.take)} har dragits från lönen den här veckan. Kvar av skulden hos Kronofogden: ${kr(o.left)}.` }),
  besok: (b, o) => ({ typ: 'brev', subj: 'Underrättelse om förrättning i bostaden', body: `Lönen räcker inte för att betala skulderna hos Kronofogden (${kr(o.debt)}). En handläggare kommer därför att besöka er bostad ${o.due} omkring kl ${o.hour} för att undersöka om det finns egendom som kan utmätas.\n\nSaker som behövs för att leva, som säng, bord, stolar, köksutrustning, kläder och barnens saker, får inte tas.\n\nDu kan undvika besöket genom att betala skulden innan dess.\n\nKronofogden` }),
  besokProt: (b, o) => ({ typ: 'brev', subj: 'Protokoll från förrättning', body: `Vid förrättningen i er bostad utmättes följande egendom:\n${o.list}\n\nEgendomen har sålts på exekutiv auktion för ${kr(o.sum)}, som har gått till era skulder.\n\nKvar av skulden hos Kronofogden: ${kr(o.left)}.\n\nKronofogden` }),
  besokTom: (b, o) => ({ typ: 'brev', subj: 'Protokoll från förrättning', body: `Vid förrättningen i er bostad hittades ingen egendom som kunde utmätas. Ärendet ligger kvar och Kronofogden kommer att undersöka er ekonomi igen.\n\nKvar av skulden: ${kr(o.left)}.\n\nKronofogden` }),
  kfmDone: (b, o) => ({ typ: 'brev', subj: 'Skulden hos Kronofogden är betald', body: `Alla skulder som Kronofogden drev in är nu betalda och ärendena är avslutade. Eventuell löneutmätning upphör.\n\nBetalningsanmärkningen finns kvar hos kreditupplysningsföretagen i ${o.years} år från utslaget.\n\nKronofogden` }),
  evWarn: (b, o) => ({ typ: 'brev', subj: 'Obetald boendeavgift – varning', body: `Vi har inte fått betalt för boendeavgiften (hyran) som förföll ${o.due}. Det är allvarligt att inte betala för boendet.\n\nOm skulden inte betalas kan avtalet sägas upp och ni kan bli tvungna att flytta. Kontakta oss om ni har problem att betala.\n\nEkbacken Bostäder AB` }),
  evUpps: (b, o) => ({ typ: 'brev', subj: 'Uppsägning av avtalet för bostaden', body: `På grund av obetald boendeavgift (${kr(o.debt)}) säger vi upp avtalet för er bostad.\n\nSISTA CHANS: Om hela skulden för boendet är betald senast ${o.due} får ni bo kvar.\n\nAnnars ansöker vi om avhysning hos Kronofogden.\n\nSocialtjänsten i kommunen kan hjälpa till om ni inte kan betala.\n\nEkbacken Bostäder AB` }),
  evKfm: (b, o) => ({ typ: 'brev', subj: 'Underrättelse om avhysning', body: `Ekbacken Bostäder AB har ansökt om avhysning. Kronofogden kommer att verkställa avhysningen ${o.due}.\n\nNi måste då lämna bostaden. Möblerna flyttas till ett förråd. Bostaden säljs och det som blir över när skulderna är betalda går till er.\n\nAvhysningen stoppas om hyresvärden meddelar att skulden är betald.\n\nKronofogden` }),
  evStop: (b, o) => ({ typ: 'brev', subj: 'Skulden för boendet är betald', body: `Tack, nu är hela skulden för boendet betald. Avtalet fortsätter att gälla och ni kan bo kvar.\n\nEkbacken Bostäder AB` }),
  evDone: (b, o) => ({ typ: 'brev', subj: 'Protokoll: avhysning verkställd', body: `Avhysningen har verkställts. Bostaden såldes för ${kr(o.sale)}.\n\nTill skulder: ${kr(o.paid)}\nTill er: ${kr(o.rest)}\n\nNi har fått flytta till en mindre bostad. Möblerna finns i förrådet.\n\nKronofogden` })
});
Object.assign(RAK.info, {
  bf: ['Vad är ett betalningsföreläggande?', 'Ett betalningsföreläggande är när den som kräver pengar ber Kronofogden om hjälp. Kronofogden skickar kravet till dig och du får några dagar på dig att betala eller bestrida. Svarar du inte meddelar Kronofogden utslag.'],
  utslag: ['Vad är ett utslag?', 'Ett utslag är Kronofogdens beslut att du ska betala. Det gäller som en dom. Skulden kan då drivas in med tvång genom löneutmätning eller utmätning av saker, och du får en betalningsanmärkning som syns i flera år.'],
  lone: ['Vad är löneutmätning?', 'Vid löneutmätning tar Kronofogden en del av lönen varje månad tills skulden är betald. Man får alltid behålla ett förbehållsbelopp att leva på. Det räknas ut efter hur många man är i hushållet och vad boendet kostar.'],
  besok: ['Vad gör Kronofogden vid ett besök?', 'En handläggare kan komma hem och se efter om det finns saker av värde som kan säljas, till exempel dyr elektronik, konst eller en bil. Det man behöver för att leva, som säng, bord, kläder och barnens saker, får inte tas.'],
  dom: ['Vad händer i tingsrätten?', 'Om man bestrider ett betalningsföreläggande kan målet gå till tingsrätten. Där prövas vem som har rätt. Den som förlorar får ofta betala motpartens rättegångskostnader.'],
  evict: ['Vad är avhysning?', 'Om man inte betalar för boendet kan avtalet sägas upp. Oftast får man en sista chans att betala. Betalar man inte kan hyresvärden be Kronofogden om avhysning, och då måste man flytta. Socialtjänsten kan hjälpa till innan det går så långt.']
});
RAK.letterInfo = { late: 'late', pam: 'pam', ink: 'ink', inkLast: 'ink', planOk: 'plan', planPart: 'plan', planBroken: 'plan', planDone: 'plan', tvist: 'tvist', tvistOk: 'tvist', tvistNo: 'tvist', bf: 'bf', bfTvist: 'dom', dom: 'dom', domOk: 'dom', utslag: 'utslag', lone: 'lone', lonePart: 'lone', besok: 'besok', besokProt: 'besok', besokTom: 'besok', kfmDone: 'utslag', evWarn: 'evict', evUpps: 'evict', evKfm: 'evict', evStop: 'evict', evDone: 'evict' };

// ---- steg 4: följder av skulder (foljder.js) --------------------------------------------------------------------
RAK.folj = {
  jobs: ['polis', 'taxi'],            // jobb som kräver att man sköter sin ekonomi (säkerhetsprövning, taxilegitimation)
  kontant: 89,                        // kontantkort per vecka för den som nekas mobilabonnemang
  lendMin: 300, lendMax: 1500,        // hur mycket en vän kan låna ut när man har skulder
  energy: 4,                          // sover sämre: energi som försvinner varje morgon vid inkasso eller värre
  reveal: .08,                        // chans per dag att en lögn om ekonomin kommer fram (inkasso eller värre)
  seen: 2,                            // så många grannar ser Kronofogden och börjar prata
  gral: 1.5                           // hur ofta gräl om räkningarna kan hända (vikt)
};
RAK.letters.jobNej = (b, o) => ({ typ: 'brev', subj: 'Ansökan nekad – betalningsanmärkning', body: `Tack för din ansökan till tjänsten som ${o.job}.\n\nI rekryteringen ingår en kontroll av ekonomin. Eftersom det finns en betalningsanmärkning kan vi tyvärr inte gå vidare med din ansökan just nu.\n\nDu är välkommen att söka igen när anmärkningen är borta (efter dag ${o.until}).\n\n${o.from}` });
RAK.letters.mobNej = (b, o) => ({ typ: 'brev', subj: 'Ansökan nekad – betalningsanmärkning', body: `Hej!\n\nVi har tagit emot en ansökan om mobilabonnemang till ${o.who}. Vid kreditupplysningen syns en betalningsanmärkning, så vi kan inte teckna ett abonnemang.\n\nI stället får ${o.who} ett kontantkort. Det kostar ${o.pris} kr i veckan och läggs på räkningen.\n\n${o.from}` });
RAK.letters.boNej = (b, o) => ({ typ: 'brev', subj: 'Ansökan nekad – betalningsanmärkning', body: `Föreningen har gått igenom ansökan om medlemskap för ${o.hus}.\n\nVid kreditupplysningen finns en betalningsanmärkning. Föreningen kan därför inte godkänna er som medlemmar, och budet kan inte läggas.\n\nNi kan söka igen när anmärkningen är borta (efter dag ${o.until}).\n\n${o.from}` });
RAK.info.anm = ['Vad betyder en betalningsanmärkning?', 'En betalningsanmärkning syns i kreditupplysningar i ett till tre år beroende på svårighetsgrad (två år på Normal). Banker, mobiloperatörer, bostadsföreningar och vissa arbetsgivare kontrollerar den. Därför kan man nekas lån, abonnemang, bostad och vissa jobb tills den är borta, även om skulden redan är betald.'];
Object.assign(RAK.letterInfo, { jobNej: 'anm', mobNej: 'anm', boNej: 'anm' });

// ---- steg 5: lån och fällor (fallor.js) --------------------------------------------------------------------------
RAK.trap = {
  snabb: { from: 'Klirr Kredit', ext: 295, extMax: 3 },     // förlängning av snabblån: avgift och hur många gånger
  ads: { from: ['Klirr Kredit', 'Pengar24', 'SMSkassan'], money: 400, every: 7, chance: .6 },   // sms-reklam när pengarna tar slut
  faktura: { from: 'Kvickbetal', days: 7, fee: 29, max: 6000 },                                 // köp nu – betala om en vecka
  del: { from: 'Kvickbetal', parts: 4, fee: 95, avi: 19, rate: 19.9, min: 500 },                        // delbetala på fyra fredagar
  van: { friend: 30, friendMax: 1500, famMax: 3000, famDays: 5, wait: 3 }                      // låna av vänner (vänskap minst 30) och familj
};
Object.assign(RAK.letters, {
  smsAd: (b, o) => ({ typ: 'sms', subj: 'Pengar direkt!', body: `Ont om pengar? Låna upp till ${kr(o.max)} på 5 minuter hos ${o.from}. Inga krångliga frågor, pengarna på kontot direkt!\n\nExempel: lånar du ${kr(o.max)} i två veckor betalar du tillbaka ${kr(o.back)}.\n\nSvara LÅN för att ansöka.` }),
  extOffer: (b, o) => ({ typ: 'sms', subj: 'Svårt att betala?', body: `Hej! På fredag ska ${kr(o.due)} dras för ditt snabblån. Svårt att få ihop det? Förläng lånet en vecka för bara ${kr(o.fee)}!\n\nSkulden är just nu ${kr(o.left)}. Svara JA för att förlänga.` }),
  extOk: (b, o) => ({ typ: 'sms', subj: 'Lånet är förlängt', body: `Ditt snabblån är förlängt en vecka. Avgiften ${kr(o.fee)} har lagts på skulden, som nu är ${kr(o.left)}. Ingen dragning denna fredag.` }),
  fakOk: (b, o) => ({ typ: 'brev', subj: 'Orderbekräftelse – faktura', body: `Tack för ditt köp av ${o.vara} i Nätbutiken!\n\nDu har valt att betala med faktura från ${o.from}. Att betala: ${kr(o.amt)} (varav aviavgift ${kr(o.fee)}). Betala senast ${o.due}.\n\nBetalar du för sent tillkommer påminnelseavgift och dröjsmålsränta, och skulden kan gå till inkasso.\n\n${o.from}` }),
  delOk: (b, o) => ({ typ: 'brev', subj: 'Avtal om delbetalning', body: `Tack för ditt köp av ${o.vara} i Nätbutiken!\n\nDu delbetalar på ${o.parts} fredagar.\nPris: ${kr(o.pris)}\nUppläggningsavgift: ${kr(o.fee)}\nAviavgift: ${kr(o.avi)} per del\nRänta (${o.rate} % per år): ${kr(o.ranta)}\nTotalt att betala: ${kr(o.tot)} (${kr(o.tot - o.pris)} mer än priset)\n\n${o.parts} fakturor på ${kr(o.per)} kommer i Post, en för varje fredag.\n\n${o.from}` }),
  vanLan: (b, o) => ({ typ: 'sms', subj: 'Pengarna är skickade', body: `Jag har swishat ${kr(o.amt)}. ${o.fam ? 'Ingen brådska, men betala tillbaka när du kan, inom tio dagar.' : 'Betala tillbaka inom fem dagar, okej?'}` })
});
RAK.info.snabb = ['Varför är snabblån en fälla?', 'Snabblån och sms-lån är lätta att få, men avgifterna och räntan är mycket höga. Kan man inte betala lockar långivaren med förlängning, som kostar en ny avgift utan att skulden blir mindre. Jämför alltid totalkostnaden: vad du betalar tillbaka jämfört med vad du lånar. Ett banklån eller hjälp från familjen är nästan alltid billigare.'];
RAK.info.faktura = ['Vad är köp på faktura och delbetalning?', 'Med faktura får du varan nu och betalar senare. Det är gratis om du betalar i tid, men blir dyrt annars: påminnelseavgift, ränta och inkasso. Delbetalning gör varje betalning mindre, men avgifter och ränta gör att det totalt kostar mer än priset. Det är lätt att handla för mer än man har råd med.'];
Object.assign(RAK.letterInfo, { smsAd: 'snabb', extOffer: 'snabb', extOk: 'snabb', fakOk: 'faktura', delOk: 'faktura' });

// ---- steg 6: vägar ut (vagarut.js) ------------------------------------------------------------------------------
RAK.ut = {
  kfmPart: [500, 1000],               // knappar för delbetalning till Kronofogden
  postpone: .1,                       // betalar man minst så här stor del av skulden frivilligt skjuts besöket upp
  rad: { from: 'Kommunens budget- och skuldrådgivning', mins: 90, help: 7 },   // mötet tar 1,5 h, stödet märks en vecka
  san: { from: 'Kronofogden', min: 5000, weeks: 8, minPer: 100, days: 3, miss: 2 },  // skuldsanering: minsta skuld, längd i veckor
  gigs: [                             // extrajobb: timmar, lön, energi, och om man måste vara vuxen
    { k: 'reklam', n: 'Dela ut reklamblad', e: '📰', h: 2, pay: 220, en: 15 },
    { k: 'barnvakt', n: 'Barnvakt hos grannen', e: '🧸', h: 3, pay: 330, en: 10 },
    { k: 'kafe', n: 'Hjälpa till på kaféet', e: '☕', h: 3, pay: 390, en: 20, adult: 1 },
    { k: 'lager', n: 'Kvällspass på lagret', e: '📦', h: 4, pay: 560, en: 30, adult: 1 }
  ],
  sell: .5, sellMin: 100, sellFrom: 'Säljtorget',   // begagnat ger halva priset
  cut: { el: .8, mobil: 29 }          // spara el: 80 % av elräkningen, billigare mobilabonnemang per person
};
Object.assign(RAK.letters, {
  radPlan: (b, o) => ({ typ: 'brev', subj: 'Er plan från budget- och skuldrådgivningen', body: `Tack för mötet! Här är det vi kom fram till.\n\nSkulder just nu: ${kr(o.debt)}\nInkomster per vecka: ${kr(o.inc)}\nFasta utgifter och mat per vecka: ${kr(o.out)}\nKvar varje vecka: ${kr(o.left)}\n\nBetala i den här ordningen:\n${o.order}\n\nRåd:\n${o.tips}\n\nVi har kontaktat era fordringsägare. Ni kan nu få en ny avbetalningsplan även på påminnelser och på krav där planen tidigare hävdes.${o.san ? '\n\nEra skulder är så stora att ni kan ansöka om skuldsanering hos Kronofogden.' : ''}\n\nVälkomna tillbaka!\n${o.from}` }),
  kfmVol: (b, o) => ({ typ: 'brev', subj: 'Frivillig betalning mottagen', body: `Vi har tagit emot ${kr(o.amt)} som frivillig betalning. Kvar av skulden: ${kr(o.left)}.${o.post ? '\n\nEftersom ni betalar frivilligt skjuter vi upp besöket i bostaden.' : ''}\n\nKronofogden` }),
  sanAns: (b, o) => ({ typ: 'brev', subj: 'Ansökan om skuldsanering mottagen', body: `Vi har tagit emot er ansökan om skuldsanering. Skulderna som ingår är ${kr(o.debt)}.\n\nVi prövar ansökan och skickar ett beslut inom ${o.days} dagar. Fortsätt betala löpande räkningar under tiden.\n\nKronofogden` }),
  sanOk: (b, o) => ({ typ: 'brev', subj: 'Beslut: skuldsanering beviljas', body: `Kronofogden beviljar skuldsanering.\n\nSkulder som ingår: ${kr(o.debt)}\nBetalning varje fredag: ${kr(o.per)} i ${o.weeks} veckor (totalt ${kr(o.tot)})\n\nNär planen är klar skrivs resten av skulderna av. Det ni är skyldiga minskar alltså med ${kr(Math.max(0, o.debt - o.tot))}.\n\nUnder skuldsaneringen får inga nya skulder uppstå. Missar ni ${o.miss} betalningar kan beslutet upphävas.\n\nKronofogden` }),
  sanNej: (b, o) => ({ typ: 'brev', subj: 'Beslut: skuldsanering avslås', body: `Kronofogden avslår ansökan om skuldsanering.\n\nSkäl: ${o.why}\n\nKontakta budget- och skuldrådgivningen i kommunen för hjälp med en annan lösning.\n\nKronofogden` }),
  sanPart: (b, o) => ({ typ: 'sms', subj: 'Skuldsanering', body: `Betalning ${o.n}/${o.weeks} på ${kr(o.per)} har dragits. ${o.weeks - o.n} kvar. Bra kämpat!` }),
  sanMiss: (b, o) => ({ typ: 'brev', subj: 'Skuldsanering – missad betalning', body: `Fredagens betalning på ${kr(o.per)} kunde inte dras.\n\nMissar ni ${o.left} betalning${o.left === 1 ? '' : 'ar'} till kan skuldsaneringen upphävas, och då kommer hela skulden tillbaka.\n\nKronofogden` }),
  sanStop: (b, o) => ({ typ: 'brev', subj: 'Beslut: skuldsaneringen upphävs', body: `Eftersom betalningarna har uteblivit upphävs skuldsaneringen.\n\nDet som återstår av skulderna, ${kr(o.left)}, ligger åter hos Kronofogden.\n\nKronofogden` }),
  sanDone: (b, o) => ({ typ: 'brev', subj: 'Skuldsaneringen är klar!', body: `Grattis! Alla ${o.weeks} betalningar är gjorda.\n\nResten av skulderna, ${kr(o.off)}, är nu avskrivna. Ni är skuldfria.\n\nBetalningsanmärkningen finns kvar en tid i kreditupplysningen, men skulderna är borta för gott.\n\nKronofogden` })
});
Object.assign(RAK.info, {
  rad: ['Vad gör budget- och skuldrådgivningen?', 'Alla kommuner har gratis budget- och skuldrådgivning. En rådgivare går igenom ekonomin, gör en budget, hjälper till att prioritera vad som ska betalas först och kan förhandla med fordringsägare om avbetalningsplaner. Det är också första steget mot skuldsanering.'],
  san: ['Vad är skuldsanering?', 'Den som har så stora skulder att de inte går att betala inom rimlig tid kan ansöka om skuldsanering hos Kronofogden. Man betalar då så mycket man kan varje månad under några år, och sedan skrivs resten av skulderna av. Under tiden får man leva på en stram budget och inte dra på sig nya skulder.'],
  kfmVol: ['Kan man betala Kronofogden själv?', 'Ja. Man kan när som helst betala in en del av skulden till Kronofogden. Varje krona minskar skulden och räntan, och den som betalar frivilligt brukar slippa tvångsåtgärder som besök i bostaden.']
});
Object.assign(RAK.letterInfo, { radPlan: 'rad', kfmVol: 'kfmVol', sanAns: 'san', sanOk: 'san', sanNej: 'san', sanPart: 'san', sanMiss: 'san', sanStop: 'san', sanDone: 'san' });
