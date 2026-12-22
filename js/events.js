/* Liv_Sim 2 – livshändelser med val
   Händelser dyker upp som kort med bild och val. Väljer du inte i tid bestämmer figuren själv
   efter sin personlighet. Stora händelser (bröllop, examen, pension, avsked) utlöses av livet,
   små händelser kommer slumpvis ungefär en gång per spelddygn. */
'use strict';

// ---- små hjälpare ----
const levelUp = (s, k, n = 1) => { for (let i = 0; i < n && s.skills[k] < 10; i++) gainSkill(s, k, skillXp(s.skills[k]) - s.xp[k] + .01); };
const needAdd = (s, k, v) => { s.needs[k] = clamp(s.needs[k] + v, 0, 100); };
const T = (s, ...ts) => ts.some(t => hasTrait(s, t)) ? 1 : 0;
const partnerOf = s => { const id = partnersOf(s)[0]; return id != null ? simById(id) : null; };
const someNpc = () => G.npcs.length ? pick(G.npcs) : null;
function inviteGuests(n, party) {
  const pool = G.npcs.filter(x => !G.sims.some(y => y.id === x.id)).sort(() => Math.random() - .5).slice(0, n);
  pool.forEach((x, i) => G.arrivals.push({ id: x.id, at: G.t + 30 + i * 12, party: party ? 1 : 0, inv: 1 }));
  return pool.length;
}
const adultsHome = () => hh().filter(s => isAdult(s) && present(s));

// ---- händelserna ----
// who(s): vem kan få händelsen · w: hur vanlig · cd: dagar innan den kan komma igen
// opts[].w(s): hur gärna figuren själv väljer detta · ok(s): går valet att göra · fn(s): gör det, returnerar text
const EVENTS = {
  lotto: {
    t: 'Lördagens lotto', img: 'lotto', w: 3, cd: 4, who: s => isAdult(s),
    text: s => `Det står en skylt i kiosken: "Jackpott 25 000 kr i helgen!" ${s.name} känner sig lite lycklig idag.`,
    opts: [
      { n: 'Köp en lott', hint: '50 kr', ok: () => G.money >= 50, w: s => 2 + T(s, 'ambitios') * 2 + (s.asp === 'rikedom' ? 3 : 0),
        fn: s => { spend(50, false); const r = Math.random(); if (r < .03) { earn(25000); addMood(s, 'vann_stort'); confetti(s); logEv(`${s.name} vann 25 000 kr på lotto!`); return 'JACKPOTT! Alla sju rätt – 25 000 kr! 🎉'; } if (r < .18) { earn(400); addMood(s, 'vann'); return 'Fem rätt – det blev 400 kr!'; } return 'Inte en enda rätt. Det blir nästa gång.'; } },
      { n: 'Köp tio lotter', hint: '500 kr', ok: () => G.money >= 500, w: s => T(s, 'ambitios') + (s.asp === 'rikedom' ? 2 : 0),
        fn: s => { spend(500, false); const r = Math.random(); if (r < .2) { earn(25000); addMood(s, 'vann_stort'); confetti(s); logEv(`${s.name} vann 25 000 kr på lotto!`); return 'Otroligt – en av lotterna gick hela vägen. 25 000 kr! 🎉'; } if (r < .7) { earn(800); addMood(s, 'vann'); return 'Några småvinster – 800 kr tillbaka.'; } addMood(s, 'ångrar'); return 'Tio nitlotter. Aj.'; } },
      { n: 'Strunta i det', w: s => 3 + T(s, 'prydlig'), fn: s => 'Pengarna stannar i plånboken. Klokt, kanske.' }
    ]
  },
  planbok: {
    t: 'En borttappad plånbok', w: 3, cd: 6, who: s => isAdult(s) || s.stage === 'tonaring',
    text: s => `På trottoaren utanför huset ligger en plånbok. I den finns 1 500 kr och ett körkort.`,
    opts: [
      { n: 'Lämna tillbaka den', w: s => 4 + T(s, 'glad', 'social'), fn: s => { addMood(s, 'gjorde_ratt'); const n = someNpc(); if (n) { const r = rel(s, n); r.met = 1; r.f += 20; } return `Ägaren blev överlycklig${n ? ' – det var ' + n.name + ' från grannskapet' : ''}! ${s.name} känner sig som en bättre människa.`; } },
      { n: 'Behåll pengarna', hint: '+1 500 kr', w: s => 1 + T(s, 'slarvig') * 2 + (s.asp === 'rikedom' ? 1 : 0), fn: s => { earn(1500); addMood(s, 'skuld'); return 'Pengarna är dina. Men samvetet gnager lite…'; } }
    ]
  },
  flytthjalp: {
    t: 'Grannen behöver hjälp', w: 3, cd: 5, who: s => isAdult(s) && G.npcs.length > 0,
    text: s => `En granne ringer och undrar om ${s.name} kan hjälpa till att bära en soffa uppför trapporna.`,
    opts: [
      { n: 'Klart jag hjälper till', w: s => 3 + T(s, 'social', 'aktiv', 'glad') * 2 - T(s, 'lat') * 2, fn: s => { needAdd(s, 'energi', -25); needAdd(s, 'socialt', 25); levelUp(s, 'fitness'); const n = someNpc(); if (n) { const r = rel(s, n); r.met = 1; r.f += 18; } addMood(s, 'gjorde_ratt'); return `Svettigt men roligt! ${s.name} blev starkare och fick en ny vän.`; } },
      { n: 'Säg att du har ont i ryggen', w: s => 2 + T(s, 'lat', 'enstoring') * 3, fn: s => { addMood(s, 'skuld'); return 'Grannen fick fråga någon annan.'; } }
    ]
  },
  overtid: {
    t: 'Chefen ringer', img: 'befordran', w: 3, cd: 4, who: s => isAdult(s) && s.job,
    text: s => `Chefen undrar om ${s.name} kan jobba extra i helgen. Det blir bra betalt och chefen kommer att minnas det.`,
    opts: [
      { n: 'Ja, jobba extra', hint: 'mer lön, tröttare', w: s => 2 + T(s, 'ambitios') * 3 + (s.asp === 'karriar' || s.asp === 'rikedom' ? 2 : 0) - T(s, 'lat') * 2,
        fn: s => { if (!s.job) return `${s.name} har inte längre något jobb att jobba extra på.`; const C = CAREERS[s.job.c], pay = Math.round(C.pay[s.job.lvl] * 4); earn(pay); s.job.perf = clamp(s.job.perf + 20, 0, 100); needAdd(s, 'energi', -30); needAdd(s, 'noje', -20); return `${s.name} slet hela helgen och tjänade ${kr(pay)}. Chefen är imponerad.`; } },
      { n: 'Nej tack, helgen är helig', w: s => 2 + T(s, 'lat', 'glad') + (s.asp === 'familj' ? 2 : 0), fn: s => { addMood(s, 'avslappnad'); if (s.job) s.job.perf = clamp(s.job.perf - 5, 0, 100); return 'En lugn helg hemma i stället. Chefen suckade lite.'; } }
    ]
  },
  afterwork: {
    t: 'Afterwork med kollegorna', w: 3, cd: 3, who: s => isAdult(s) && s.job,
    text: s => `Kollegorna ska gå ut och äta efter jobbet och frågar om ${s.name} vill följa med.`,
    opts: [
      { n: 'Följ med', hint: '200 kr', ok: () => G.money >= 200, w: s => 2 + T(s, 'social') * 3 - T(s, 'enstoring') * 2, fn: s => { spend(200, false); needAdd(s, 'socialt', 40); needAdd(s, 'noje', 25); needAdd(s, 'hunger', 30); levelUp(s, 'charm'); s.job.perf = clamp(s.job.perf + 8, 0, 100); return `En jättetrevlig kväll! ${s.name} lärde känna kollegorna bättre.`; } },
      { n: 'Gå hem i stället', w: s => 2 + T(s, 'enstoring', 'lat') * 2 + (partnerOf(s) ? 1 : 0), fn: s => { addMood(s, 'avslappnad'); return 'Soffan och tofflorna vann idag.'; } }
    ]
  },
  kurs: {
    t: 'Kvällskurs', w: 2, cd: 6, who: s => isAdult(s) || s.stage === 'tonaring',
    text: s => `Folkuniversitetet har lediga platser på en kvällskurs. ${s.name} bläddrar i katalogen.`,
    opts: [
      { n: 'Matlagningskurs', hint: '800 kr', ok: () => G.money >= 800, w: s => 1 + T(s, 'matalskare') * 3, fn: s => { spend(800, false); levelUp(s, 'matlagning', 2); addMood(s, 'inspirerad'); return `${s.name} lärde sig laga risotto och blev mycket bättre på matlagning.`; } },
      { n: 'Målarkurs', hint: '800 kr', ok: () => G.money >= 800, w: s => 1 + T(s, 'kreativ') * 3, fn: s => { spend(800, false); levelUp(s, 'kreativitet', 2); addMood(s, 'inspirerad'); return `Akvarell, olja och massor av kladd. ${s.name} blev mer kreativ.`; } },
      { n: 'Programmeringskurs', hint: '800 kr', ok: () => G.money >= 800, w: s => 1 + T(s, 'genialisk') * 3 + (s.asp === 'kunskap' ? 2 : 0), fn: s => { spend(800, false); levelUp(s, 'logik', 2); return `Hej världen! ${s.name} blev bättre på logik.`; } },
      { n: 'Ingen kurs nu', w: s => 2 + T(s, 'lat') * 2, fn: s => 'Kanske nästa termin.' }
    ]
  },
  vattenlacka: {
    t: 'Det droppar från taket!', w: 2, cd: 8, who: s => isAdult(s),
    text: s => `Ett rör har börjat läcka i badrummet. Vattnet sprider sig över golvet.`,
    opts: [
      { n: 'Ring en rörmokare', hint: '1 200 kr', w: s => 2 + T(s, 'prydlig'), fn: s => { spend(1200, false); return 'Rörmokaren fixade det på en kvart. Dyr kvart.'; } },
      { n: 'Fixa det själv', hint: 'logik', w: s => 1 + s.skills.logik * .5 + T(s, 'genialisk') * 2 - T(s, 'klantig') * 2,
        fn: s => { const ok = Math.random() < .3 + s.skills.logik * .07 - T(s, 'klantig') * .2; if (ok) { levelUp(s, 'logik'); addMood(s, 'stolt'); return `${s.name} lagade röret med silvertejp och list. Det håller!`; } spend(2200, false); leakPuddles(); worldDirty = true; addMood(s, 'olycka'); return 'Oj. Det blev mycket värre. Rörmokaren fick komma ändå – 2 200 kr.'; } }
    ]
  },
  investera: {
    t: 'En vän med en affärsidé', w: 1.5, cd: 12, who: s => isAdult(s) && G.money >= 6000,
    text: s => `En gammal vän har startat ett företag som gör appar för hundar. Hen vill att ${s.name} går in med 5 000 kr.`,
    opts: [
      { n: 'Investera 5 000 kr', w: s => 1 + T(s, 'ambitios') * 2 + (s.asp === 'rikedom' ? 2 : 0), fn: s => { spend(5000, false); if (Math.random() < .4) { earn(18000); addMood(s, 'vann_stort'); logEv(`${s.name} gjorde en lyckad investering och tjänade 18 000 kr.`); return 'Appen blev en hit bland hundägare! 5 000 kr blev 18 000 kr.'; } addMood(s, 'ångrar'); logEv(`${s.name} förlorade 5 000 kr på en investering.`); return 'Hundarna var inte intresserade. Pengarna är borta.'; } },
      { n: 'Tacka nej', w: s => 3 + T(s, 'prydlig'), fn: s => 'Vänskapen är kvar i alla fall.' }
    ]
  },
  arv: {
    t: 'Ett brev från en advokat', w: .6, cd: 30, who: s => isAdult(s),
    text: s => `En avlägsen släkting som ${s.name} knappt minns har gått bort och lämnat något i testamentet.`,
    opts: [
      { n: 'Öppna kuvertet', w: () => 1, fn: s => { const v = pick([3000, 5000, 8000]); earn(v); addMood(s, 'nostalgisk'); logEv(`${s.name} ärvde ${kr(v)} från en avlägsen släkting.`); return `${kr(v)} och en gammal porslinskatt. Tack, gammelfaster Gun.`; } }
    ]
  },
  gatumusikant: {
    t: 'Gatumusikanten', w: 2, cd: 3, who: s => s.stage !== 'bebis',
    text: s => `Utanför huset spelar någon dragspel. Det är faktiskt riktigt bra.`,
    opts: [
      { n: 'Ge 20 kr', hint: '20 kr', ok: () => G.money >= 20, w: s => 2 + T(s, 'glad', 'musikalisk') * 2, fn: s => { spend(20, false); addMood(s, 'gjorde_ratt'); return 'Musikanten bugade och spelade en extra vers.'; } },
      { n: 'Dansa med', w: s => 1 + T(s, 'aktiv', 'social', 'skamtare') * 2, fn: s => { needAdd(s, 'noje', 30); levelUp(s, 'fitness'); addMood(s, 'skrattade'); return `${s.name} dansade på trottoaren. Grannarna applåderade!`; } },
      { n: 'Gå förbi', w: s => 2 + T(s, 'enstoring'), fn: s => 'Musiken följde med en bit på vägen.' }
    ]
  },
  talang: {
    t: 'Talangshow i skolan', w: 2.5, cd: 7, who: s => (s.stage === 'barn' || s.stage === 'tonaring') && s.school,
    text: s => `Skolan ska ha talangshow på fredag. ${s.name} funderar på att ställa upp.`,
    opts: [
      { n: 'Sjunga en sång', hint: 'musik', w: s => 1 + s.skills.musik * .4 + T(s, 'musikalisk') * 2, fn: s => talentShow(s, 'musik', 'sjöng') },
      { n: 'Dra skämt', hint: 'charm', w: s => 1 + s.skills.charm * .4 + T(s, 'skamtare') * 3, fn: s => talentShow(s, 'charm', 'drog skämt') },
      { n: 'Våga inte', w: s => 2 + T(s, 'enstoring') * 2, fn: s => 'Det blir att sitta i publiken i år.' }
    ]
  },
  mobil: {
    t: '"Alla andra har en!"', w: 2, cd: 10, who: s => s.stage === 'tonaring' && adultsHome().length > 0,
    text: s => `${s.name} vill ha den nya mobilen som "alla andra" har. Den kostar 3 000 kr.`,
    opts: [
      { n: 'Köp mobilen', hint: '3 000 kr', ok: () => G.money >= 3000, w: s => 1 + (G.money > 20000 ? 2 : 0), fn: s => { spend(3000, false); addMood(s, 'strålande_gåva'); return `${s.name} kramade alla i familjen. Tre gånger.`; } },
      { n: 'Spara själv – vi betalar halva', hint: '1 500 kr', ok: () => G.money >= 1500, w: () => 2, fn: s => { spend(1500, false); addMood(s, 'gjorde_ratt'); return `${s.name} sparade veckopeng och fick mobilen till slut. Stolt!`; } },
      { n: 'Nej', w: () => 1.5, fn: s => { addMood(s, 'tjurig'); return `${s.name} smällde igen dörren till sitt rum.`; } }
    ]
  },
  kattunge: {
    t: 'En kattunge i trädgården', w: 1.5, cd: 10, who: s => s.stage !== 'bebis',
    text: s => `En liten jamande kattunge sitter under buskarna. Den verkar hungrig.`,
    opts: [
      { n: 'Ge den mat', w: s => 3 + T(s, 'glad') * 2, fn: s => { addMood(s, 'gjorde_ratt'); return 'Kattungen åt upp allt och spann. Sedan gick den hem till sin ägare tre hus bort.'; } },
      { n: 'Ta hem den', hint: 'nytt husdjur', ok: () => typeof adoptPet === 'function' && (G.pets || []).length < PET_MAX, w: s => 1 + (s.stage === 'barn' ? 3 : 0) + T(s, 'glad', 'social') * 2,
        fn: s => { const p = newPet({ kind: 'katt' }); adoptPet(p, true); addMood(s, 'nytt_djur'); return `Ingen saknade den – så nu bor ${p.name} hos er! 🐱 Ni kan byta namn under Om ${p.name}.`; } },
      { n: 'Gosa med den', w: s => 2 + (s.stage === 'barn' ? 3 : 0), fn: s => { needAdd(s, 'noje', 20); needAdd(s, 'socialt', 15); addMood(s, 'lekte'); return 'Mjuk, varm och spinnande. Bästa stunden på hela dagen.'; } }
    ]
  },
  sjukdag: {
    t: 'Förkyld?', w: 1.5, cd: 8, who: s => s.stage !== 'bebis' && (s.job || s.school),
    text: s => `${s.name} vaknar med ont i halsen och rinnande näsa.`,
    opts: [
      { n: 'Stanna hemma och vila', w: s => 2 + T(s, 'lat') * 2, fn: s => { s.sickDay = dayOf(); addMood(s, 'forkyld'); needAdd(s, 'energi', 20); return `${s.name} kryper ner under täcket med te och honung.`; } },
      { n: 'Bita ihop och gå ändå', w: s => 1 + T(s, 'ambitios') * 3, fn: s => { addMood(s, 'forkyld'); needAdd(s, 'energi', -20); if (s.job) s.job.perf = clamp(s.job.perf + 5, 0, 100); return 'Näsdukar i varje ficka. Hjältemodigt, men kanske inte så smart.'; } }
    ]
  },
  grannfika: {
    t: 'Nya grannar', img: 'nyhem', w: 1.5, cd: 12, who: s => isAdult(s) && G.npcs.length > 0,
    text: s => `Det har flyttat in en ny familj längre ner på gatan. ${s.name} ser flyttlådorna genom fönstret.`,
    opts: [
      { n: 'Bjud hem dem på fika', hint: 'gäster kommer', w: s => 2 + T(s, 'social', 'glad') * 2, fn: s => { const n = inviteGuests(2); needAdd(s, 'socialt', 10); return n ? 'Kaffet är på! Grannarna kommer över snart.' : 'De hade inte tid idag, men tackade för inbjudan.'; } },
      { n: 'Vinka från fönstret', w: s => 2 + T(s, 'enstoring') * 2, fn: s => 'De vinkade tillbaka. Det är en början.' }
    ]
  },
  romantik: {
    t: 'Dejtkväll?', w: 2, cd: 5, who: s => isAdult(s) && partnerOf(s) && present(partnerOf(s)),
    text: s => `${s.name} vill överraska ${partnerOf(s).name} med något extra ikväll.`,
    opts: [
      { n: 'Restaurangbesök', hint: '600 kr', ok: () => G.money >= 600, w: s => 2 + T(s, 'romantisk') * 2, fn: s => { const p = partnerOf(s); if (!p) return 'Det får bli en annan kväll.'; spend(600, false); const r = rel(s, p); r.r = clamp(r.r + 12, -100, 100); r.f = clamp(r.f + 6, -100, 100); for (const x of [s, p]) { addMood(x, 'forlskad'); needAdd(x, 'hunger', 50); needAdd(x, 'socialt', 30); } return `Levande ljus och efterrätt. ${s.name} och ${p.name} blev ännu mer kära.`; } },
      { n: 'Mysig filmkväll hemma', w: s => 2 + T(s, 'lat') * 2, fn: s => { const p = partnerOf(s); if (!p) return 'Det får bli en annan kväll.'; const r = rel(s, p); r.r = clamp(r.r + 6, -100, 100); for (const x of [s, p]) { addMood(x, 'avslappnad'); needAdd(x, 'noje', 25); } return 'Popcorn, filt och en romantisk komedi. Perfekt.'; } },
      { n: 'Inte ikväll', w: s => 1, fn: s => 'Det får bli en annan kväll.' }
    ]
  },

  // ---- stora livshändelser (utlöses av livet, inte slumpen) ----
  hogtid: {
    t: (s, x) => x.n, img: (s, x) => x.img, big: 1, who: () => false,
    text: (s, x) => `${x.e} Idag är det ${x.n}! ${x.d} Hur vill familjen fira?`,
    opts: [
      { n: 'Fira ordentligt', hint: '400 kr', ok: () => G.money >= 400, w: s => 2 + T(s, 'social', 'glad'), fn: (s, x) => { spend(400, false); for (const o of hh()) { addMood(o, 'hogtid', 2); needAdd(o, 'noje', 30); needAdd(o, 'socialt', 20); } inviteGuests(3, true); return `Det blev ett riktigt ${x.n.toLowerCase()}sfirande med gäster och god mat!`; } },
      { n: 'Mysa hemma med familjen', w: () => 3, fn: (s, x) => { for (const o of hh()) { addMood(o, 'hogtid'); needAdd(o, 'socialt', 15); } return 'Familjen firade i lugn och ro tillsammans.'; } }
    ]
  },
  brollop: {
    t: 'Bröllop!', img: 'brollop', big: 1, who: () => false,
    text: (s, x) => `${s.name} och ${x.pname} ska gifta sig! Hur ska bröllopet bli?`,
    opts: [
      { n: 'Stort bröllop med alla vänner', hint: '8 000 kr', ok: () => G.money >= 8000, w: s => 1 + T(s, 'social', 'romantisk') * 2 + (G.money > 30000 ? 2 : 0), fn: (s, x) => { spend(8000, false); weddingMood(s, x, 2); feteStart('brollop', s, { pid: x.pid, g: 6 }); logEv(`${s.name} och ${x.pname} firade ett stort bröllop.`); return 'Kyrkklockor, blombåge, tårta och dans till långt in på natten!'; } },
      { n: 'Litet bröllop i trädgården', hint: '1 500 kr', ok: () => G.money >= 1500, w: s => 3, fn: (s, x) => { spend(1500, false); weddingMood(s, x, 1.3); feteStart('brollop', s, { pid: x.pid, g: 2, small: 1 }); logEv(`${s.name} och ${x.pname} gifte sig i trädgården.`); return 'En båge av blommor och de närmaste vännerna. Precis lagom.'; } },
      { n: 'Gifta sig i hemlighet', hint: 'gratis', w: s => 1 + T(s, 'enstoring') * 3, fn: (s, x) => { weddingMood(s, x, 1); logEv(`${s.name} och ${x.pname} gifte sig i hemlighet.`); return 'Bara de två och en vigselförrättare. Romantiskt!'; } }
    ]
  },
  examen: {
    t: 'Studenten!', img: 'examen', big: 1, who: () => false,
    text: s => `${s.name} har tagit studenten! Hur ska det firas?`,
    opts: [
      { n: 'Stor studentfest', hint: '1 500 kr', ok: () => G.money >= 1500, w: s => 2 + T(s, 'social') * 2, fn: s => { spend(1500, false); addMood(s, 'studenten', 1.5); feteStart('studenten', s, {}); return 'Studentmössa, plakat, ballonger och fest!'; } },
      { n: 'Middag med familjen', hint: '300 kr', ok: () => G.money >= 300, w: () => 3, fn: s => { spend(300, false); addMood(s, 'studenten'); for (const o of hh()) if (o !== s) addMood(o, 'stolt'); return 'Tårta och tal vid matbordet. Alla är så stolta.'; } },
      { n: 'Ta ett sabbatsår', hint: 'vilar upp sig', w: s => 1 + T(s, 'lat') * 3, fn: s => { addMood(s, 'avslappnad', 3); needAdd(s, 'energi', 100); needAdd(s, 'noje', 50); return `${s.name} tar det lugnt ett tag innan vuxenlivet börjar.`; } }
    ]
  },
  pension: {
    t: 'Dags för pension?', img: 'pension', big: 1, who: () => false,
    text: s => `${s.name} har fyllt pensionsålder. Kollegorna undrar om det är dags att sluta jobba.`,
    opts: [
      { n: 'Gå i pension', hint: 'halva lönen varje dag', w: s => 3 + T(s, 'lat') * 2, fn: s => { const C = CAREERS[s.job.c], p = penOf(C, s.job.lvl); s.pen2 = 1; s.pension = p; s.job = null; addMood(s, 'pensionar'); logEv(`${s.name} gick i pension.`); if (typeof feteStart === 'function') feteStart('pension', s, {}); return `Tårta på jobbet och en guldklocka! ${s.name} får ${kr(p)} i pension varje dag.`; } },
      { n: 'Jobba några år till', w: s => 1 + T(s, 'ambitios') * 3, fn: s => { addMood(s, 'stolt'); return `${s.name} vägrar sitta still. Jobbet fortsätter!`; } }
    ]
  },
  avsked: {
    t: 'Ett sista farväl', img: 'avsked', big: 1, who: () => false,
    text: (s, x) => `${x.dname} har somnat in. Familjen samlas för att ta farväl.`,
    opts: [
      { n: 'En vacker begravning', hint: '3 000 kr', ok: () => G.money >= 3000, w: () => 2, fn: (s, x) => { spend(3000, false); for (const o of hh()) addMood(o, 'farval'); feteStart('begravning', s, { dead: x.dname, did: x.did, g: 5 }); return `Psalmer, blommor och fina minnen. ${x.dname} skulle ha tyckt om det.`; } },
      { n: 'En enkel minnesstund', hint: '500 kr', ok: () => G.money >= 500, w: () => 2, fn: (s, x) => { spend(500, false); for (const o of hh()) addMood(o, 'farval'); feteStart('begravning', s, { dead: x.dname, did: x.did, g: 0, small: 1 }); return `Familjen tände ljus och berättade historier om ${x.dname}.`; } }
    ]
  }
};

function talentShow(s, k, verb) {
  const p = .25 + s.skills[k] * .08 + (s.emo === 'glad' || s.emo === 'strålande' ? .1 : 0);
  if (Math.random() < p) { addMood(s, 'stolt'); levelUp(s, k); if (s.school) s.school.perf = clamp(s.school.perf + 10, 0, 100); logEv(`${s.name} vann skolans talangshow!`); confetti(s); return `${s.name} ${verb} och VANN hela talangshowen! 🏆`; }
  addMood(s, 'olycka', .5); return `${s.name} ${verb}, men nerverna tog över. Publiken klappade snällt ändå.`;
}
function weddingMood(s, x, m) { const p = simById(x.pid); for (const o of [s, p]) if (o) addMood(o, 'gift', m); }

// ---- kö, utlösning och självval ----
function evState() { if (!G.ev) G.ev = { q: [], last: {} }; return G.ev; }
function evFire(id, s, x = {}) {
  const E = EVENTS[id]; if (!E || !s) return;
  const st = evState();
  if (st.q.some(e => e.id === id && e.sid === s.id)) return false;
  const v = typeof evDirigent === 'function' ? evDirigent(id, E, s, x) : 'kort';   // dirigent.js: kort, sjalv eller nej
  if (v === 'nej') return false;
  st.last[id] = G.t;
  if (v === 'sjalv') { evSjalv(id, s, x); return 'sjalv'; }
  st.q.push({ id, sid: s.id, at: G.t, exp: G.t + (E.big ? 720 : 360), x });
  notify(`${evVal(E.t, s, x)} – ${s.name} behöver bestämma sig.`);
  if (G.set.evAuto === 'alltid') evAuto(st.q[st.q.length - 1]);
  return 'kort';
}
function evRandom() {
  const st = evState(); if (st.q.length >= 3) return;
  const pool = [];
  for (const [id, E] of Object.entries(EVENTS)) {
    if (!E.w) continue;
    if (st.last[id] != null && G.t - st.last[id] < (E.cd || 3) * 1440) continue;
    const who = hh().filter(s => present(s) && s.stage !== 'bebis' && E.who(s));
    if (who.length) pool.push([E.w, id, who]);
  }
  if (!pool.length) return;
  let r = Math.random() * pool.reduce((a, p) => a + p[0], 0);
  for (const [w, id, who] of pool) { r -= w; if (r <= 0) { const s = pick(who), E = EVENTS[id]; evFire(id, s, E.mk ? E.mk(s) : {}); return; } }
}
const evVal = (v, s, x) => typeof v === 'function' ? v(s, x) : v;
function evOptions(e) { const E = EVENTS[e.id], s = simById(e.sid); return E.opts.map((o, i) => ({ ...o, i, okNow: !o.ok || o.ok(s, e.x) })); }
function evResolve(e, i, auto) {
  const st = evState(), E = EVENTS[e.id], s = simById(e.sid);
  st.q = st.q.filter(x => x !== e);
  if (!E || !s || s.role !== 'hh') return null;
  const o = E.opts[i]; const res = o.fn(s, e.x) || '', tt = evVal(E.t, s, e.x);
  logEv(`${auto ? s.name + ' bestämde själv' : 'Du valde'} – ${tt}: ${o.n}. ${res}`);
  if (auto) toast(`${s.name} bestämde själv: ${o.n}. ${res}`, '🤔', s);
  return res;
}
// figuren väljer efter sin personlighet bland de val som går att göra
function evAuto(e) {
  const s = simById(e.sid); if (!s) { evState().q = evState().q.filter(x => x !== e); return; }
  const opts = evOptions(e).filter(o => o.okNow);
  if (!opts.length) { evState().q = evState().q.filter(x => x !== e); return; }
  const ws = opts.map(o => Math.max(.1, (o.w ? o.w(s, e.x) : 1)) * (.7 + Math.random() * .6));
  const best = opts[ws.indexOf(Math.max(...ws))];
  evResolve(e, best.i, true);
}
function evHour() { // körs varje spelad timme
  const st = evState();
  for (const e of [...st.q]) if (G.t >= e.exp || !simById(e.sid)) evAuto(e);
  const h = hourOf();
  if (h >= 8 && h <= 21 && Math.random() < .085) evRandom();
}

// ---- kortet ----
function evShow(e) {
  e = e || evState().q[0]; if (!e) return;
  const E = EVENTS[e.id], s = simById(e.sid); if (!E || !s) { evState().q = evState().q.filter(x => x !== e); return; }
  const opts = evOptions(e), left = Math.max(0, Math.round((e.exp - G.t) / 60)), img = evVal(E.img, s, e.x), tt = evVal(E.t, s, e.x);
  modal(`<div class="evc">${img ? `<img class="evimg" src="img/ev-${img}.webp" alt="">` : ''}
    <div class="evhead"><div class="evport" id="evport"></div><div><h2>${esc(tt)}</h2><small class="sub">${esc(s.name)} · ${STAGES[s.stage].n}</small></div></div>
    <p>${esc(E.text(s, e.x))}</p>
    <div class="evopts">${opts.map(o => `<button data-o="${o.i}" ${o.okNow ? '' : 'disabled'}><b>${esc(o.n)}</b>${o.hint ? `<small>${esc(evVal(o.hint, s, e.x))}</small>` : ''}</button>`).join('')}</div>
    <div class="row evfoot"><small class="sub">Om du inte väljer bestämmer ${esc(s.name)} själv om ${left} h.</small><button id="ev-later" class="ghost">Senare</button><button id="ev-auto" class="ghost">🤔 Låt ${esc(s.name)} välja</button></div></div>`, 'evmodal');
  const pp = $('#evport'); if (pp && typeof portrait === 'function') pp.appendChild(portrait(s, 56));
  $$('.evopts [data-o]').forEach(b => b.onclick = () => { const res = evResolve(e, +b.dataset.o, false); sfx('click'); evResult(tt, img, res); });
  $('#ev-later').onclick = () => { e.snooze = G.t + 90; closeModal(); };
  $('#ev-auto').onclick = () => { closeModal(); evAuto(e); };
}
function evResult(tt, img, res) {
  modal(`<div class="evc">${img ? `<img class="evimg" src="img/ev-${img}.webp" alt="">` : ''}<h2>${esc(tt)}</h2><p>${esc(res)}</p><div class="row end"><button class="primary" id="ev-ok">Okej</button></div></div>`, 'evmodal');
  $('#ev-ok').onclick = () => { closeModal(); hud(); };
}
// visa nästa kort när spelaren är i Leva-läget och inget annat är öppet
function evPump() {
  if (!G || document.hidden || (typeof QUIET !== 'undefined' && QUIET) || !$('#modal').hidden || UI.mode !== 'live' || G.over) return;
  if (G.set.evAuto === 'alltid') return;
  const e = evState().q.find(x => !(x.snooze > G.t)); if (e) evShow(e);
}
function evCount() { return G && G.ev ? G.ev.q.length : 0; }

// vattenpölar vid badrummets möbler (på rutor man kan gå på)
function leakPuddles() {
  const wet = G.objs.filter(o => ['toa', 'dusch', 'badkar', 'handfat'].some(k => o.t.startsWith(k)));
  const tiles = [];
  for (const o of wet) { const l = objLv(o), O = (LVC[l] || {}).OCC || OCC; for (const [x, y] of aroundTiles(o)) if (inWalk(x, y) && !O[y][x] && !G.puddles.some(p => p.x === x && p.y === y && (p.lv | 0) === l)) tiles.push([x, y, l]); }
  for (const [x, y, l] of tiles.sort(() => Math.random() - .5).slice(0, 2)) G.puddles.push(l ? { x, y, lv: l } : { x, y });
  worldDirty = true;
}
