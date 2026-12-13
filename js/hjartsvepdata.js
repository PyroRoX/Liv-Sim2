'use strict';
// Data för dejtingappen Hjärtsvep. Ingen logik.

const HS_BIOS = [
  'Kaffeberoende cyklist som letar efter någon att dela kanelbullar med.',
  'Jag kan laga exakt tre rätter. Alla innehåller pasta.',
  'Lite nervös här, så var snäll mot mig.',
  'Bästa betyget i livet: kompis med alla grannens katter.',
  'Letar efter någon som orkar gå på promenad även när det regnar.',
  'Jag skrattar för högt på bio. Du får stå ut.',
  'Skogsmänniska med en förkärlek för varma mackor och dåliga ordvitsar.',
  'Ärligt talat vet jag inte vad jag ska skriva här.',
  'Äger fyra krukväxter. Tre lever fortfarande.',
  'Söker någon att sjunga falskt med i bilen.',
  'Fikaexpert, söndagsstickare och professionell soffliggare.',
  'Jag är bättre i verkligheten än i text. Tror jag.',
  'Gillar havet, lakrits och människor som kommer i tid.',
  'Tränar ibland. Äter bullar oftare.',
  'Jag lovar att inte skicka en bild på min lunch. Max en i veckan.',
  'Hundmänniska som gärna blir din andra favorit efter hunden.',
  'Dansar bara när ingen ser. Eller när alla ser, beroende på kvällen.',
  'Letar efter en lagkamrat till frågesportskvällar.',
  'Jag är förvånansvärt bra på att packa en bil.',
  'Trevlig, lite blyg och väldigt förtjust i pannkakor.',
  'Har aldrig vunnit något, men jag är en fantastisk förlorare.',
  'Älskar vandring, men bara om det finns termos med kakao.',
  'Jobbar mycket men vill hinna med mer sommarkvällar.',
  'Jag lagar mat till tio personer varje gång. Hjälp mig äta upp den.',
  'Gillar gamla filmer, nya fikaställen och lugna kvällar.',
  'Kan alla repliker ur Fredagsbio. Testa mig.',
  'Min mormor säger att jag är en fångst. Hon är opartisk.',
  'Letar efter någon som tål mina dåliga sångval.',
  'Sjunger i duschen, spelar gitarr i vardagsrummet.',
  'Bor nära vattnet och tycker om ett gott skratt.',
  'Jag har en lista över bästa semlorna i stan. Vill du se den?',
  'Nyfiken, snäll och ibland lite för sen.',
  'Kan fixa det mesta med silvertejp och envishet.',
  'Gillar spelkvällar. Jag låter dig vinna ibland, kanske.',
  'Är mest hemma, men jag kan tänka mig att gå ut för rätt person.',
  'Vill hitta någon att åka tåg och prata strunt med.',
  'Odlar tomater på balkongen och stolthet i hjärtat.',
  'Jag är den som alltid har plåster i väskan.',
  'Gillar ärlighet, humor och mjuka strumpor.',
  'Ny i stan. Visa mig var man hittar bra kardemummabullar.'
];

const HS_MY_BIOS = [
  { t: 'Kaffeälskare som gärna delar en bulle och ett gott skratt.', q: 1 },
  { t: 'Nyfiken på det mesta. Berätta något jag inte vet!', q: 1 },
  { t: 'Gillar långa promenader, bra mat och att lyssna på riktigt.', q: 1 },
  { t: 'Gillar inte folk som inte gillar mig.', q: -1 },
  { t: 'Skriv inte om du inte har ett bra jobb och egen bil.', q: -1 },
  { t: 'Jag vet inte vad jag vill ha, men det är ditt fel om du inte är det.', q: -1 },
  { t: 'Jobbar, tränar, äter. Ibland i annan ordning.', q: 0 },
  { t: 'Gillar filmkvällar och att sova länge på helgen.', q: 0 },
  { t: 'Vanlig person som söker en vanlig trevlig kväll.', q: 0 },
  { t: 'Här för att se vad som händer.', q: 0 },
  { t: 'Svarar oftast på meddelanden. Ibland med fördröjning.', q: 0 },
  { t: 'Gillar att resa, men trivs också hemma i soffan.', q: 0 }
];

const HS_PICS = [
  { k: 'spegel', n: 'Selfie i badrumsspegeln', e: '🪞', q: -1 },
  { k: 'solnedgang', n: 'Leende i solnedgång', e: '🌅', q: 1 },
  { k: 'hund', n: 'Med en hund', e: '🐕', q: 1 },
  { k: 'gym', n: 'På gymmet', e: '🏋️', q: 0 },
  { k: 'fest', n: 'Festbild', e: '🎉', q: 0 },
  { k: 'grupp', n: 'Suddig gruppbild', e: '👥', q: -1 }
];

const HS_CHAT = {
  open: [
    { t: 'Hej {namn}! Din profil fick mig att le.', q: 1,
      svar: ['Tack, vad snällt! Du fick mig att le också.', 'Åh, tack. Hej på dig.'] },
    { t: 'Hej {namn}, hur har din dag varit?', q: 1,
      svar: ['Bra faktiskt! Hur har din varit?', 'Okej, tack. Lite seg.'] },
    { t: 'Hittade du hit av en slump, eller fick kanelbullarna dig hit?', q: 2,
      svar: ['Haha, bullarna såklart! Bra gissat.', 'Öh, kanske. Vet inte riktigt.'] },
    { t: 'Är det okej om jag frågar om det du skrev i din profil? Det lät spännande.', q: 2,
      svar: ['Ja gärna! Det är ett av mina favoritämnen.', 'Eh, det var inte så seriöst menat.'] },
    { t: 'Har du ont? För du har ramlat rakt ner i mitt hjärta.', q: -2,
      svar: ['Haha, okej, den där var så dålig att den nästan blev bra.', 'Oj. Nej. Det där funkar inte på mig.'] },
    { t: 'Hej.', q: -1,
      svar: ['Hej! Ja, det är ju en början.', 'Hej... och sen då?'] },
    { t: 'Tjena {namn}! Jag har en fråga: ananas på pizza, ja eller nej?', q: 1,
      svar: ['Ja! Äntligen en som vågar fråga.', 'Nej tack. Det här kan bli svårt.'] },
    { t: 'Hej {namn}, jag är lite nervös, men ville ändå säga hej.', q: 1,
      svar: ['Det är jag med! Skönt att du skrev först.', 'Okej, hej. Ingen fara.'] }
  ],
  mid: [
    { t: 'Vad drömmer du om att göra någon gång?', q: 2,
      svar: ['Det var en fin fråga. Jag vill resa med tåg genom hela Europa.', 'Hm, har inte tänkt så mycket på det.'] },
    { t: 'Vad jobbar du med, och trivs du med det?', q: 1,
      svar: ['Det går bra! Jag trivs mest för kollegorna.', 'Jo, det är ett jobb. Jag pratar inte så gärna om det.'] },
    { t: 'Vad gör du helst en ledig lördag?', q: 1,
      svar: ['Fika, promenad och en bra bok. Du då?', 'Sover, mest. Det är inte så spännande.'] },
    { t: 'Jag har faktiskt vunnit tre pokaler, och jag är rätt grym på det mesta jag gör.', q: -2,
      svar: ['Oj, det där lät... stort. Okej.', 'Aha. Vad kul för dig, antar jag.'] },
    { t: 'Jag råkade en gång gå in i en glasdörr på en intervju. Hände något pinsamt för dig?', q: 2,
      svar: ['Haha nej! Jo, jag sa en gång "tack, detsamma" till en busschaufför som sa god morgon. Typ så.', 'Eh... jag minns inte. Kul för dig, tror jag.'] },
    { t: 'Berätta något som alla borde veta om dig, {namn}.', q: 1,
      svar: ['Att jag tar fikapausen på största allvar!', 'Svår fråga. Jag vet inte.'] },
    { t: 'Vilken är din bästa matlagningsrätt?', q: 1,
      svar: ['Min pasta med citron. Den är helt okej, jag lovar!', 'Jag brukar bara värma upp saker, ärligt talat.'] },
    { t: 'Jag har rest till tolv länder och bor snart i ett femte. Hur många har du besökt?', q: -1,
      svar: ['Ganska många faktiskt, men jag räknar inte.', 'Haha, jag har nog inte hunnit lika långt som du.'] }
  ],
  ask: [
    { t: 'Skulle du vilja ta en fika någon dag? Du väljer plats.', q: 2,
      svar: ['Gärna! Det låter jättetrevligt.', 'Åh, kanske lite för tidigt för mig. Tack ändå.'] },
    { t: 'Jag vet ett fik som har världens bästa kanelbullar. Ska vi testa dem?', q: 2,
      svar: ['Du hade mig vid kanelbulle. Ja!', 'Hmm, jag vet inte om jag är redo ännu.'] },
    { t: 'Jag tycker att vi ska ses, {namn}. Vad sägs om fredag?', q: 1,
      svar: ['Fredag funkar! Ses då.', 'Fredag passar tyvärr inte. Jag hör av mig.'] },
    { t: 'Ses vi?', q: 0,
      svar: ['Ja, kanske? När tänkte du?', 'Ses vi var då? Eller hur?'] },
    { t: 'Jag har bokat bord ikväll kl 19. Kom!', q: -2,
      svar: ['Oj, det gick fort. Okej, jag hänger med.', 'Det där var lite för snabbt. Nej tack.'] },
    { t: 'Vill du gå en promenad någon dag? Vi kan ta med varsin termos.', q: 1,
      svar: ['Jättegärna, jag tar med kakaon!', 'Tack, men jag tror inte det blir av.'] },
    { t: 'Jag skulle gärna träffa dig på riktigt, om du vill. Ingen press.', q: 2,
      svar: ['Det vill jag med. Tack för att du frågade så fint.', 'Tack för att du är schysst, men jag vill ta det långsamt.'] },
    { t: 'Ska vi lämna chatten och ta en kaffe i stället? Jag bjuder.', q: 1,
      svar: ['Absolut! Det är lättare att prata på riktigt.', 'Jag tror jag stannar i chatten ett tag till.'] }
  ]
};

const HS_GHOST = [
  '{namn} har inte svarat på tre dagar.',
  'Ditt senaste meddelande till {namn} ligger kvar som "läst".',
  '{namn} verkar ha försvunnit ur chatten.',
  'Det blev tyst efter att du skrev till {namn}.',
  '{namn} tittade på ditt meddelande men svarade aldrig.',
  'Chatten med {namn} har varit död en vecka nu.',
  '{namn} svarade inte, och det kanske är bäst så.',
  'Du väntar fortfarande på svar från {namn}.'
];

const HS_CATFISH = [
  'Personen som kom var inte alls {namn} från bilderna, utan en kille som ville sälja kosttillskott.',
  'Bilderna på {namn} var tydligen tjugo år gamla. Mycket tjugo.',
  '{namn} visade sig vara någons mormor som lånat telefonen.',
  'Det var inte {namn} som dök upp, utan två tonåringar som skrattade bakom en buske.',
  'Profilbilderna på {namn} var hämtade från en stockfoto-sida.',
  'Den som satt vid bordet påstod att {namn} var upptagen och att han var ett ombud.'
];

const HS_NOSHOW = [
  '{namn} dök aldrig upp. Du drack kaffet själv.',
  'Du väntade en timme på {namn}, men ingen kom.',
  '{namn} skrev "jag är på väg" och sedan hördes inget mer.',
  'Stolen mittemot dig förblev tom. {namn} kom aldrig.',
  '{namn} hade tydligen glömt bort att ni skulle ses.',
  'Du fick ett sent meddelande: "{namn} blev sjuk". Eller så blev det inget av.'
];

const HS_CAUGHT = [
  '{partner} hittade Hjärtsvep i {namn}s mobil och blev mycket tyst.',
  '{partner} tittade över axeln och såg att {namn} swajpade på Hjärtsvep.',
  '{partner} frågade varför {namn} hade en dejtingapp. Det blev en lång middag.',
  'En notis från Hjärtsvep dök upp på {namn}s skärm, precis när {partner} tittade.',
  '{partner} lånade {namn}s mobil och hittade Hjärtsvep gömt i en mapp.',
  '{partner} fick syn på Hjärtsvep hos {namn} och hade många frågor.'
];

const HS_NUDGE = [
  'Hej! Jag såg att du också gillar att vandra. Eller ja, att gå långsamt.',
  'Hallå, försvann du? Jag lovar att jag inte bits.',
  'Hej! Din profilbild var så fin att jag blev lite nervös.',
  'God morgon! Jag har druckit kaffe och fått mod. Hur är läget?',
  'Hej hej! Jag såg att du gillar pasta. Då har vi redan något gemensamt.',
  'Hörru, du verkar trevlig. Vill du berätta något roligt om din vecka?',
  'Hej! Jag skriver bara för att säga att din hund är väldigt charmig.',
  'Tänkte bara pinga dig. Hoppas du har en lagom bra dag!',
  'Hej! Jag har tänkt på vad du sa om fika. Fortfarande sugen?',
  'Hallå där! Jag fastnade på din bio och skrattade högt på bussen.',
  'Hej! Vad gör du en vanlig söndag? Jag gissar soffan, jag med.',
  'Är du kvar? Jag tänkte bara kolla innan jag börjar prata med växterna.'
];

const HS_INVITE = [
  'Ska vi ta en fika i helgen?',
  'Vad säger du om en promenad och en glass på lördag?',
  'Jag känner ett bra ställe med kanelbullar. Vill du hänga med?',
  'Ska vi ses och prata på riktigt? Jag bjuder på kaffet.',
  'Har du lust att ta en lunch en dag den här veckan?',
  'Det finns en fin park i närheten. Ska vi ta med varsin macka dit?',
  'Jag skulle gärna träffa dig. Passar det någon kväll?',
  'Ska vi gå på bio? Jag lovar att inte prata under filmen. Mycket.'
];

const HS_RUMOR = [
  'En granne tyckte sig se {namn} på Hjärtsvep. {partner} är ju ihop med {namn}, så nu pratas det.',
  'Någon i kvarteret skvallrar om att {namn} har en profil på Hjärtsvep. Vad tror {partner} om det?',
  'En vän hade sett {namn}s bild på Hjärtsvep och undrade tyst: vet {partner} om det?',
  'Ryktet går: {namn} swajpar på Hjärtsvep fast {partner} väntar hemma.',
  'Grannarna viskar vid brevlådorna om {namn}s Hjärtsvep-profil. {partner} har inte hört något än.',
  'Nån på jobbet visade en skärmdump av {namn} på Hjärtsvep. {partner} borde nog få veta.',
  'En gammal kompis sa att {namn} finns på Hjärtsvep. Det är ju lite konstigt med tanke på {partner}.',
  'Skvallret går vilt: {namn} syntes på Hjärtsvep, och {partner} verkar vara den sista som vet.'
];

const HS_REVEAL = [
  'Mitt i middagen kom {partner} fram till bordet. {namn} hade inte nämnt att hen var ihop med någon.',
  'Mobilen på bordet lyste: "Älskling" ringde. Det var {partner}, och {namn} blev alldeles röd.',
  '{namn} fick ett sms från {partner} med ett hjärta. Du såg det råka ligga uppslaget på bordet.',
  'Dörren till caféet gick upp och in kom {partner}. "Jaha, så det här är dejten?" sa hen.',
  'Under efterrätten ringde {namn}s telefon. Det var {partner}, och samtalet var ganska långt.',
  '{namn} hade glömt att byta kontaktnamn. På skärmen stod "{partner} (sambo)". Awkward.',
  'En vän till {partner} kände igen {namn} och sa högt: "Är du inte ihop med {partner}?"',
  'Du fick veta sanningen när {partner} dök upp på parkeringen. {namn} såg ut att vilja sjunka genom marken.'
];

const HS_CONFRONT = [
  '{partner} stod med armarna i kors. "{namn}, vi måste prata om Hjärtsvep."',
  '"Förklara", sa {partner} lugnt och höll upp mobilen med {namn}s profil.',
  '{partner} drog ett djupt andetag. "{namn}, varför finns du på Hjärtsvep?"',
  '"Jag hörde en sak", började {partner}. "Om dig, {namn}, och en dejtingapp."',
  '{partner} satte sig mitt emot {namn}. "Nu ska vi vara ärliga båda två."',
  '"Är det sant?" frågade {partner}. {namn} tittade i golvet och sa ingenting.'
];
