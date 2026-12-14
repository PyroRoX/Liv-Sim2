/* Liv_Sim 2 – grannarna på Granvägen 4: hyresgästerna i de lägenheter familjen inte bor i.
   Varje granne har förnamn, efternamn, ålder, grupp (student, pensionär, ensamstående, har skulder eller vill bo billigt),
   en personlighet, en rutin (när de är hemma och sover, syns i fönstren) och något typiskt.
   Grannhändelser när familjen bor här: hög musik, låna socker, en granne behöver hjälp, möten i trappan,
   städdag och rykten. Den som bara hälsar på möter grannarna i trapphuset. Relationen sparas i G.gv.rel. */
'use strict';

const GV_GRUPP = { student: 'student', pensionar: 'pensionär', ensam: 'ensamstående', skuld: 'har skulder', billigt: 'vill bo billigt' };
// de som bor här från början (efternamn som på dörrarna)
const GV_FOLK = {
  Lindqvist: { f: 'Gunnel', age: 78, grp: 'pensionar', pers: 'pratglad och nyfiken', rut: 'pension', bit: 'bakar kanelbullar varje torsdag och vet allt om alla' },
  Hassan: { f: 'Samir', age: 41, grp: 'ensam', pers: 'lugn och hjälpsam', rut: 'jobb', bit: 'kör buss och läser deckare på kvällarna' },
  Öberg: { f: 'Maj', age: 66, grp: 'billigt', pers: 'snäll men glömsk', rut: 'pension', bit: 'har katten Mysan, som rymmer ut i trapphuset' },
  Karlsson: { f: 'Elin', age: 22, grp: 'student', pers: 'stressad inför tentorna', rut: 'student', bit: 'pluggar till sjuksköterska och dricker för mycket kaffe' },
  Nyström: { f: 'Leo', age: 34, grp: 'billigt', pers: 'drömmande och generös', rut: 'natt', bit: 'målar tavlor och säljer dem på loppis' },
  Ali: { f: 'Yusuf', age: 27, grp: 'skuld', pers: 'skämtsam men orolig för pengarna', rut: 'natt', bit: 'har sms-lån och söker jobb varje dag' },
  Sandberg: { f: 'Bertil', age: 81, grp: 'pensionar', pers: 'grinig men med ett gott hjärta', rut: 'pension', bit: 'skriver arga lappar om ljud efter klockan tio' },
  Ek: { f: 'Sara', age: 38, grp: 'skuld', pers: 'envis och positiv', rut: 'jobb', bit: 'betalar av en gammal skuld hos Kronofogden, en hundralapp i taget' },
  Persson: { f: 'Jonas', age: 29, grp: 'ensam', pers: 'glad och högljudd', rut: 'natt', bit: 'spelar gitarr i ett band som repar hemma' },
  Lund: { f: 'Amira', age: 20, grp: 'student', pers: 'social och festglad', rut: 'student', bit: 'har fest varannan fredag' }
};
const GV_FNAMN = ['Anna', 'Erik', 'Fatima', 'Mikael', 'Lina', 'Oskar', 'Hanna', 'Ali', 'Sofia', 'Kalle', 'Nora', 'Emil', 'Ingrid', 'Rasmus', 'Leila', 'Viktor'];
const GV_PERS = ['tyst men vänlig', 'pratglad', 'lite blyg', 'hjälpsam', 'disträ', 'glad och spontan', 'noggrann och ordentlig', 'trött men trevlig'];
const GV_BIT = { student: ['pluggar ekonomi och jobbar extra på kafét', 'har just flyttat hemifrån'], pensionar: ['löser korsord och lyssnar på radio', 'har barnbarn som hälsar på'],
  ensam: ['jobbar natt på lagret', 'har en hund i hemlighet'], skuld: ['försöker spara ihop till en skuld', 'har betalningsanmärkning och fick inget annat kontrakt'], billigt: ['sparar till en resa', 'vill hellre lägga pengarna på annat än hyra'] };
const GV_TYP_GRP = { student: 'student', pensionar: 'pensionar', gamer: 'skuld', musiker: 'ensam', konstnar: 'billigt', katt: 'billigt', traning: 'ensam', ensam: 'ensam' };
const GV_TYP_RUT = { student: 'student', pensionar: 'pension', gamer: 'natt', musiker: 'natt', konstnar: 'natt' };
// rutiner: när de är borta och när de sover (timmar)
const GV_RUT = { pension: { ut: [[10, 12]], sov: [22, 7] }, jobb: { ut: [[7, 16]], sov: [23, 6], helg: 1 }, student: { ut: [[9, 15]], sov: [1, 8] }, natt: { ut: [[14, 16]], sov: [3, 10] } };

// vem bor i lägenheten? (null = ledig eller familjen själv)
function gvFolk(A) {
  if (!A || A.me || !G || !G.gv) return null;
  const o = G.gv.occ[A.id]; if (!o) return null;
  const F = GV_FOLK[o.n];
  if (F) return { ...F, age: F.age + gvAged(o), n: o.n, A };   // åldras i levnadsår (alder.js)
  if (!o.f) {   // en ny granne: allt räknas fram ur namnet och sparas
    const h = k => hash(o.n.length * 31 + o.n.charCodeAt(0), k), grp = GV_TYP_GRP[o.typ] || 'billigt';
    Object.assign(o, { f: GV_FNAMN[Math.floor(h(1) * GV_FNAMN.length)], grp, age: grp === 'student' ? 19 + Math.floor(h(2) * 6) : grp === 'pensionar' ? 67 + Math.floor(h(2) * 18) : 25 + Math.floor(h(2) * 30),
      pers: GV_PERS[Math.floor(h(3) * GV_PERS.length)], rut: GV_TYP_RUT[o.typ] || 'jobb', bit: GV_BIT[grp][Math.floor(h(4) * 2)] });
  }
  return { f: o.f, age: o.age + gvAged(o), grp: o.grp, pers: o.pers, rut: o.rut, bit: o.bit, n: o.n, A };
}
const gvFull = P => `${P.f} ${P.n}`;
const gvLgh = A => `lgh ${A.lnr} i 4${A.ent}`;
const gvFolkAll = () => GV.apts.map(gvFolk).filter(Boolean);
function gvRel(n, d) { const S = gvS(); S.rel = S.rel || {}; if (d) S.rel[n] = clamp((S.rel[n] || 0) + d, -100, 100); return S.rel[n] || 0; }
const gvRelWord = v => v <= -30 ? 'ovänner' : v < -8 ? 'sval' : v < 15 ? 'känner lite' : v < 40 ? 'trevlig granne' : 'god vän';

// ---- rutiner: hemma, borta och sover (syns i fönstren) ------------------------------------------------------
function gvAway(P) {
  const R = GV_RUT[P.rut] || GV_RUT.jobb, h = hourOf(), wk = weekday();
  if (R.helg && (wk === 0 || wk === 6)) return hash(dayOf(), P.n.length) < .3 && h >= 11 && h < 15;
  if (P.grp === 'student' && wk === 5 && h >= 21) return true;        // ute på fredagskvällen
  return R.ut.some(([a, b]) => h >= a && h < b);
}
function gvAsleep(P) { const [a, b] = (GV_RUT[P.rut] || GV_RUT.jobb).sov, h = hourOf(); return a > b ? h >= a || h < b : h >= a && h < b; }
gvHome = function (A) {
  if (A.me) return hh().some(s => s.state === 'here');
  const P = gvFolk(A); return !!P && !gvAway(P);
};
gvWinAt = function (side, u, fl) {
  if (!glow()) return null;
  const A = gvAptAt(side, u, fl); if (!A) return null;
  if (A.trapp) return '#f3e3b0';
  const P = gvFolk(A), on = A.me ? gvHome(A) && hourOf() >= 6 : P && !gvAway(P) && !gvAsleep(P);
  return on ? '#ffd98a' : '#5a6488';
};

// ---- grannhändelser när familjen bor här -----------------------------------------------------------------------
const gvLives = s => !!gvMine() && present(s) && (isAdult(s) || s.stage === 'tonaring');
function gvPickNb(f) { const L = gvFolkAll().filter(P => !f || f(P)); return L.length ? pick(L) : null; }
const gvNb = x => x && gvFolk(gvApt(x.id));
const gvMk = f => s => { const P = gvPickNb(f) || gvPickNb(); return P ? { id: P.A.id } : {}; };
const gvWho = f => s => gvLives(s) && !!gvPickNb(f);
const GV_HJALP = {
  pensionar: ['bära upp matkassarna', 'byta en glödlampa i taket'],
  student: ['flytta en bokhylla', 'förstå en blankett från CSN'],
  skuld: ['läsa ett brev från inkassobolaget', 'göra en budget'],
  ensam: ['bära en ny soffa uppför trappan', 'vattna blommorna medan hen är bortrest'],
  billigt: ['leta efter katten som har rymt', 'laga en droppande kran']
};
function gvRykte(teller) {
  const fam = rakAnmOn() || (G.rak && (G.rak.kfmOn || G.rak.ev)) || gvS().ev;
  const others = gvFolkAll().filter(P => P.n !== teller.n);
  if (fam && Math.random() < .4) return { om: 'fam', t: `"Jag hörde att ni har haft det tufft med pengarna. Folk pratar, du vet hur det är." ${teller.f} ser lite skamsen ut.` };
  const P = pick(others); if (!P) return { t: `"Det är så lugnt i huset just nu", säger ${teller.f}.` };
  const T = { student: [`${P.f} ${P.n} ska visst ha fest igen på fredag`, `${P.f} ${P.n} har visst en ny pojkvän`], pensionar: [`${P.f} ${P.n} har fått en ny vän som hälsar på varje dag`, `${P.f} ${P.n} har visst vunnit på triss`],
    skuld: [`${P.f} ${P.n} har fått brev från Kronofogden`, `${P.f} ${P.n} ska visst flytta när hyran höjs`], ensam: [`${P.f} ${P.n} har en hund fast det inte är tillåtet`, `${P.f} ${P.n} jobbar visst natt nu`],
    billigt: [`${P.f} ${P.n} har sparat ihop till en jorden runt-resa`, `${P.f} ${P.n} tar visst hand om någons katt`] }[P.grp];
  return { om: P.n, t: `"Har du hört?" viskar ${teller.f}. "${pick(T)}."` };
}
Object.assign(EVENTS, {
  gv_musik: {
    t: 'Hög musik hos grannen', w: 3, cd: 3, who: s => hourOf() >= 18 && gvWho(P => P.rut === 'natt' || P.grp === 'student')(s), mk: s => { const me = gvMine(), f = P => P.rut === 'natt' || P.grp === 'student', P = gvPickNb(Q => f(Q) && me && Q.A.ent === me.ent) || gvPickNb(f); return P ? { id: P.A.id } : {}; },
    text: (s, x) => { const P = gvNb(x); return P ? `Det dunkar genom väggen från ${gvLgh(P.A)}. ${gvFull(P)} spelar hög musik igen, och ${s.name} kan inte höra sina egna tankar.` : 'Det dunkar genom väggen.'; },
    opts: [
      { n: 'Knacka på och be dem sänka', w: s => 3 + T(s, 'prydlig'), fn: (s, x) => { const P = gvNb(x); if (!P) return ''; if (gvRel(P.n) >= 10 || /glad|social|hjälpsam|lugn/.test(P.pers)) { gvRel(P.n, 3); return `${P.f} ber om ursäkt och skruvar ner direkt. "Säg till om det blir för mycket!"`; } gvRel(P.n, -5); return `${P.f} muttrar något men sänker till slut. Det blir tyst, men stämningen i trappan blir lite sval.`; } },
      { n: 'Gå dit och festa med', hint: 'roligt men tröttsamt', w: s => 1 + T(s, 'social', 'glad') * 3 - T(s, 'enstoring') * 2, fn: (s, x) => { const P = gvNb(x); if (!P) return ''; needAdd(s, 'socialt', 35); needAdd(s, 'noje', 25); needAdd(s, 'energi', -20); gvRel(P.n, 12); addMood(s, 'gv_fest'); return `${P.f} blir glad och bjuder in. Det blir dans i köket till långt efter tio, och ${s.name} lär känna halva trapphuset.`; } },
      { n: 'Klaga hos hyresvärden', w: s => 1 + T(s, 'prydlig') * 2, fn: (s, x) => { const P = gvNb(x); if (!P) return ''; gvRel(P.n, -15); return `Hyresvärden ringer ${P.f}, och musiken tystnar. Nästa dag tittar ${P.f} surt på ${s.name} i trappan.`; } },
      { n: 'Stå ut och sätta på tv:n', w: s => 2 + T(s, 'lat'), fn: s => { needAdd(s, 'energi', -10); addMood(s, 'gv_musik'); return `${s.name} höjer tv:n och väntar. Vid midnatt blir det äntligen tyst.`; } }
    ]
  },
  gv_socker: {
    t: 'Kan jag låna lite socker?', w: 3, cd: 3, who: gvWho(), mk: gvMk(),
    text: (s, x) => { const P = gvNb(x); return P ? `Det knackar. ${gvFull(P)} från ${gvLgh(P.A)} står i dörren med en tom kopp. "Förlåt att jag stör, men har du lite socker att låna? Jag är mitt i en kaka."` : 'Det knackar på dörren.'; },
    opts: [
      { n: 'Låna ut socker', w: s => 3 + T(s, 'glad'), fn: (s, x) => { const P = gvNb(x); if (!P) return ''; gvRel(P.n, 8); addMood(s, 'gjorde_ratt'); return `${P.f} tackar och försvinner nerför trappan. Dagen efter hänger en påse ${P.grp === 'pensionar' ? 'kanelbullar' : 'kakor'} på dörrhandtaget.`; } },
      { n: 'Bjud in på kaffe', w: s => 1 + T(s, 'social') * 3, fn: (s, x) => { const P = gvNb(x); if (!P) return ''; gvRel(P.n, 15); needAdd(s, 'socialt', 25); addMood(s, 'gv_kaffe'); return `De dricker kaffe vid det lilla köksbordet. ${P.f} berättar att hen ${P.bit}.`; } },
      { n: 'Säg att ni inte har något', w: s => 1 + T(s, 'enstoring', 'lat') * 2, fn: (s, x) => { const P = gvNb(x); if (!P) return ''; gvRel(P.n, -4); return `${P.f} går vidare och knackar hos nästa granne.`; } }
    ]
  },
  gv_hjalp: {
    t: 'Grannen behöver hjälp', w: 3, cd: 4, who: s => isAdult(s) && gvWho()(s), mk: s => { const P = gvPickNb(); return P ? { id: P.A.id, v: pick(GV_HJALP[P.grp]) } : {}; },
    text: (s, x) => { const P = gvNb(x); return P ? `${gvFull(P)} (${P.age} år) ringer på. "Jag är ledsen att jag frågar, men skulle du kunna hjälpa mig att ${x.v}?"` : 'En granne ringer på.'; },
    opts: [
      { n: 'Klart jag hjälper till', w: s => 3 + T(s, 'social', 'glad', 'aktiv') - T(s, 'lat') * 2, fn: (s, x) => { const P = gvNb(x); if (!P) return ''; needAdd(s, 'energi', -15); needAdd(s, 'socialt', 15); gvRel(P.n, P.grp === 'skuld' ? 20 : 15); addMood(s, 'gjorde_ratt'); return P.grp === 'skuld' ? `De sitter vid köksbordet en timme. ${P.f} ser lättad ut: "Ingen har hjälpt mig med det här förut. Tack."` : `Det går fort med två par händer. ${P.f} tackar och lovar att hjälpa till en annan gång.`; } },
      { n: 'Inte just nu', w: s => 1 + T(s, 'lat', 'enstoring') * 2, fn: (s, x) => { const P = gvNb(x); if (!P) return ''; gvRel(P.n, -5); addMood(s, 'skuld'); return `${P.f} nickar och går. Det känns lite tråkigt.`; } }
    ]
  },
  gv_trappa: {
    t: 'Möte i trappan', w: 4, cd: 2, who: gvWho(), mk: s => { const me = gvMine(), P = gvPickNb(Q => me && Q.A.ent === me.ent) || gvPickNb(); return P ? { id: P.A.id } : {}; },
    text: (s, x) => { const P = gvNb(x); return P ? `I trappan möter ${s.name} ${gvFull(P)} från ${gvLgh(P.A)}: ${P.age} år, ${GV_GRUPP[P.grp]} och ${P.pers}. ${gvRel(P.n) >= 15 ? `${P.f} lyser upp: "Hej, granne!"` : `${P.f} nickar försiktigt.`}` : 'Någon går förbi i trappan.'; },
    opts: [
      { n: 'Prata en stund', w: s => 2 + T(s, 'social', 'glad') * 2, fn: (s, x) => { const P = gvNb(x); if (!P) return ''; gvRel(P.n, 8); needAdd(s, 'socialt', 20); addMood(s, 'gv_granne'); return `De pratar en stund om hissen som inte finns och tvättstugan. ${P.f} berättar att hen ${P.bit}.`; } },
      { n: 'Nicka och gå vidare', w: s => 2, fn: (s, x) => { const P = gvNb(x); if (P) gvRel(P.n, 1); return 'Ett snabbt hej, och sedan vidare.'; } },
      { n: 'Låtsas prata i telefon', w: s => 1 + T(s, 'enstoring') * 3, fn: (s, x) => { const P = gvNb(x); if (P) gvRel(P.n, -3); return `${s.name} stirrar i mobilen och skyndar förbi. ${P ? P.f : 'Grannen'} ser lite förvånad ut.`; } }
    ]
  },
  gv_stad: {
    t: 'Städdag på Granvägen 4', w: 4, cd: 6, who: s => isAdult(s) && weekday() === 6 && hourOf() <= 13 && gvLives(s),
    text: s => { const L = gvFolkAll(); return `Det är städdag! ${L.slice(0, 3).map(P => P.f).join(', ')} och flera till krattar gården, sopar trapphuset och rensar cykelstället. Efteråt blir det kaffe och bullar på gården.`; },
    opts: [
      { n: 'Ställ upp och städa', hint: 'alla grannar blir lite gladare', w: s => 3 + T(s, 'prydlig', 'social', 'aktiv'), fn: s => { needAdd(s, 'energi', -20); needAdd(s, 'socialt', 25); for (const P of gvFolkAll()) gvRel(P.n, 5); addMood(s, 'gv_stad'); const P = gvPickNb(Q => Q.grp === 'pensionar') || gvPickNb(); return `${s.name} krattar löv och bär sopor till miljöhuset. ${P ? `${P.f} bjuder på hembakade bullar och säger: "Vad roligt att nya grannar ställer upp!"` : ''}`; } },
      { n: 'Sova vidare', w: s => 1 + T(s, 'lat') * 3, fn: s => { for (const P of gvFolkAll()) gvRel(P.n, -2); const P = gvPickNb(Q => Q.n === 'Sandberg'); return P ? `${P.f} ${P.n} skriver upp vilka som inte kom. Ett namn till på listan.` : 'Ingen säger något, men det märks.'; } }
    ]
  },
  gv_rykte: {
    t: 'Rykten i huset', w: 3, cd: 3, who: s => gvWho()(s) && gvFolkAll().length > 1, mk: s => { const P = gvPickNb(Q => /prat|nyfiken|social/.test(Q.pers)) || gvPickNb(); if (!P) return {}; const R = gvRykte(P); return { id: P.A.id, ...R }; },
    text: (s, x) => { const P = gvNb(x); return P ? `Vid postboxarna drar ${gvFull(P)} ${s.name} åt sidan. ${x.t}` : 'Det pratas i trapphuset.'; },
    opts: [
      { n: 'Lyssna och föra det vidare', w: s => 1 + T(s, 'social') * 2 - T(s, 'prydlig'), ok: (s, x) => x.om !== 'fam', fn: (s, x) => { const P = gvNb(x); if (P) gvRel(P.n, 6); if (x.om) gvRel(x.om, -8); needAdd(s, 'socialt', 15); return `${s.name} berättar det för nästa granne. Snart vet hela trapphuset, och ${x.om ? 'stämningen mot ' + x.om + ' blir lite sval' : 'alla pratar'}.`; } },
      { n: 'Säg att man inte ska prata om folk', w: s => 2 + T(s, 'glad'), fn: (s, x) => { const P = gvNb(x); if (P) gvRel(P.n, x.om === 'fam' ? 4 : -3); addMood(s, 'gjorde_ratt'); return x.om === 'fam' ? `"Vi klarar oss", säger ${s.name}. ${P ? P.f : 'Grannen'} nickar: "Det här huset är fullt av folk som har haft det tufft. Ni är inte ensamma."` : `${P ? P.f : 'Grannen'} rodnar. "Du har rätt, det var dumt av mig."`; } },
      { n: 'Byta samtalsämne', w: s => 2, fn: s => 'De pratar om vädret i stället.' }
    ]
  }
});
Object.assign(MOODLETS, {
  gv_musik: { n: 'Grannen spelar hög musik', v: -8, emo: 'arg', dur: 300 },
  gv_fest: { n: 'Festade med grannarna', v: 14, emo: 'energisk', dur: 480 },
  gv_kaffe: { n: 'Fikade med en granne', v: 10, emo: 'glad', dur: 360 },
  gv_stad: { n: 'Städade med grannarna', v: 12, emo: 'glad', dur: 720 },
  gv_granne: { n: 'Trevlig pratstund i trappan', v: 8, emo: 'glad', dur: 360 }
});

// ---- på besök: grannarna i trapphuset, namntavlan och anslagstavlan ------------------------------------------------
{
  const C = CACTS, meet = s => { const P = gvPickNb(); if (!P) return null; gvRel(P.n, 3); return P; };
  C.gv_trapprat.done = s => { const P = meet(s); vlog(s, P ? `💬 ${gvFull(P)} (${P.age}), ${P.pers}, berättar att hen ${P.bit}.` : '💬 Trapphuset är tomt i dag.'); };
  C.gv_knacka.done = s => {
    const P = meet(s); if (!P) return vlog(s, '🚪 Ingen öppnar.');
    vlog(s, gvAway(P) ? `🚪 Ingen öppnar hos ${P.n}. ${P.f} är nog ute.` : gvAsleep(P) ? `🚪 ${P.f} ${P.n} öppnar yrvaket i morgonrock.` : `🚪 ${gvFull(P)} öppnar. ${P.f} är ${P.pers} och pratar en stund.`);
  };
  const _tv = C.gv_tavla.done;
  C.gv_tavla.done = s => {
    const L = gvFolkAll(), P = pick(L);
    if (!P || Math.random() < .5) return _tv(s);
    const note = { student: `Fest hos mig på fredag! Förlåt i förväg för ljudet. /${P.f}, 4${P.A.ent}`, pensionar: `Tack till den som bar upp mina kassar! /${P.f} ${P.n}`, skuld: `Säljes: tv och mikro, billigt. Knacka på hos ${P.n} i 4${P.A.ent}. /${P.f}`,
      ensam: `Har någon sett en svart vante? Fråga ${P.n} i 4${P.A.ent}.`, billigt: `Byter böcker! Lägg en, ta en. Lådan står utanför ${P.n} i 4${P.A.ent}. /${P.f}` }[P.grp];
    vlog(s, '📌 ' + note);
  };
  Object.assign(C, {
    gv_namn: { n: 'Läsa namntavlan', e: '🪧', dur: 5, at: ['granvagen'], eff: { noje: .05 }, anim: 'read',
      done: s => vlog(s, '🪧 ' + GV.ents.map(e => `4${e}: ` + GV.apts.filter(A => A.ent === e).sort((a, b) => a.lnr - b.lnr).map(A => `${A.lnr} ${A.name || '–'}`).join(', ')).join(' · ')) }
  });
  INNE_ACT.gv_namn = ['postfack'];
}

// ---- Mäklaren: grannarna i Hyra-fliken och i Visa ------------------------------------------------------------------
function gvNbRow(P) {
  const v = gvRel(P.n), heart = v >= 40 ? '💚' : v >= 15 ? '🙂' : v <= -8 ? '😒' : '👋';
  return `<div><span>${heart} ${esc(gvFull(P))}, ${P.age} · ${gvLgh(P.A)}</span><b>${GV_GRUPP[P.grp]}</b></div><div><small>${esc(P.pers[0].toUpperCase() + P.pers.slice(1))}. ${esc(P.bit[0].toUpperCase() + P.bit.slice(1))}.${v ? ` Ni: ${gvRelWord(v)}.` : ''}</small></div>`;
}
{
  const _gt = gvTab;
  gvTab = function () {
    const L = gvFolkAll().sort((a, b) => a.A.ent.localeCompare(b.A.ent) || a.A.lnr - b.A.lnr);
    return _gt.apply(this, arguments) + `<h4>Grannarna (${L.length})</h4><div class="tsum gv-nb">${L.map(gvNbRow).join('')}</div>`;
  };
  const _gs = gvShow;
  gvShow = function (id) {
    _gs.apply(this, arguments);
    const A = gvApt(id), L = gvFolkAll().filter(P => P.A.ent === A.ent && P.A.fl === A.fl); if (!L.length) return;
    const box = $('#mbox .tsum'); if (box) box.insertAdjacentHTML('afterend', `<h4>Granne på samma våning</h4><div class="tsum gv-nb">${L.map(gvNbRow).join('')}</div>`);
  };
}
