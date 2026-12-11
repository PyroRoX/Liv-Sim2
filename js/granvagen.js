/* Liv_Sim 2 – budgethuset Granvägen 4: ett grått trevåningshus från 60-talet med två trapphus (4A och 4B)
   och 12 små billiga lägenheter. Själva huset är en layout i BLD_LAYOUTS (bldBudget i byggnader.js).
   Här finns platsen, lägenheterna (id, våning, sida, balkong) och vilka fönster som lyser. */
'use strict';

Object.assign(PLACES, {
  granvagen: { n: 'Granvägen 4', e: '🏢', open: [0, 24], x: 67, y: -46, w: 24.8, d: 8, lot: [65, -48, 98, -29], desc: 'Budgethus med två trapphus och 12 små lägenheter. Billigast i stan.' }
});
SERVICE_LOTS.push(PLACES.granvagen.lot);   // skogen växer inte på tomten
ARROW_Z.granvagen = 290;

// ---- lägenheterna: 2 trapphus × 3 våningar × vänster/höger ---------------------------------------------
// id = trapphus + våning + sida, t.ex. "A2v" = 4A, våning 2, vänster. Lägenhetsnummer som i riktiga hus: 1001, 1002, 1101 …
const GV = {
  street: 'Granvägen', nr: 4, ents: ['A', 'B'],
  apts: ['A', 'B'].flatMap(e => [1, 2, 3].flatMap(fl => ['v', 'h'].map(sd => ({ id: e + fl + sd, ent: e, fl, sd, lnr: 1000 + (fl - 1) * 100 + (sd === 'v' ? 1 : 2) }))))
};
// vissa lägenheter på våning 2 och 3 har balkong
for (const A of GV.apts) { A.bal = A.fl > 1 && ['A2v', 'A3h', 'A3v', 'B2h', 'B3v'].includes(A.id); A.balC = GV.apts.indexOf(A) % 4; }
// namnen på dörrarna (tills hyresgästerna flyttar in i steg 6). Tom skylt = ledig lägenhet
const GV_NAMES = { A1v: 'Lindqvist', A1h: 'Hassan', A2v: 'Öberg', A2h: '', A3v: 'Karlsson', A3h: 'Nyström', B1v: 'Ali', B1h: 'Sandberg', B2v: 'Ek', B2h: 'Persson', B3v: '', B3h: 'Lund' };
for (const A of GV.apts) { A.name = GV_NAMES[A.id] || ''; A.dc = (A.lnr + A.ent.charCodeAt(0)) % 4; }
const gvApt = id => GV.apts.find(A => A.id === id);
const gvName = A => A.name ? A.name : 'Ledig';
// är någon hemma? (tills hyresgästerna flyttar in: ett mönster som följer tiden på dygnet)
function gvHome(A) {
  const h = hourOf(), i = GV.apts.indexOf(A), r = hash(i * 13 + 5, dayOf() % 7 + 3);
  if (h >= 1 && h < 6) return r < .12;
  if (h >= 22 || h < 1) return r < .55;
  return r < .8;
}
// vilket fönster hör till vilken lägenhet (side = väggen, u = läget längs väggen, fl = våningen 0–2)
function gvAptAt(side, u, fl) {
  const { aw, sw } = BUDGET_U, unit = aw * 2 + sw, n = GV.ents.length;
  let k, pos;
  if (side === 'w') { k = 0; pos = 'v'; } else if (side === 'e') { k = n - 1; pos = 'h'; }
  else { k = Math.min(n - 1, Math.floor(u / unit)); const r = u - k * unit; pos = r < aw ? 'v' : r < aw + sw ? 't' : 'h'; }
  return pos === 't' ? { trapp: GV.ents[k] } : gvApt(GV.ents[k] + (fl + 1) + pos);
}
function gvWinAt(side, u, fl) {
  if (!glow()) return null;
  const A = gvAptAt(side, u, fl); if (!A) return null;
  if (A.trapp) return '#f3e3b0';                       // trappbelysningen
  return gvHome(A) ? '#ffd98a' : '#5a6488';
}
// husets utseende: slitage, klotter och trasiga lampor (fasta för huset)
function gvLayout() {
  return { nr: GV.nr, street: GV.street, ents: GV.ents, apts: GV.apts, seed: 51, ext: '#b8b4ac', broken: ['B'],
    stains: [[1.5, 1], [3.5, 2], [8.9, 2], [13.9, 1], [15.9, 2], [21.3, 1], [23.3, 2], [10.9, 1]],
    tags: [[9, 'KAOS', 0], [14, 'ZAP!', 1]], winAt: gvWinAt, plan: gvAptDef };
}

// ---- lägenheterna inuti: en etta (1 rum och kök, ca 28 m²) med hall, kök, rum och toa ----------------------
// Samma planlösning i alla 12, spegelvänd för högerlägenheterna. Layouten (bldEtta i byggnader.js) ligger på hela
// rutor, så samma layout kan flyttas in i hemmets byggsystem och möbleras om med Inreda och Bygga (lotFromBld).
const GV_M2 = 28;
function gvAptDef(A) { const L = bldEtta(); return A && A.sd === 'h' ? bldMirrorU(L) : L; }

// ---- trapphuset: aktiviteter på platsen -------------------------------------------------------------
// en punkt i en lägenhet (mitt i rummet längst in) och på trapphusets vilplan framför dörrarna
function gvAptPt(B, A) {
  const { aw, sw } = BUDGET_U, k = GV.ents.indexOf(A.ent), u0 = k * (aw * 2 + sw) + (A.sd === 'v' ? 0 : aw + sw);
  return { x: B.x + u0 + aw / 2, y: B.y + 6.3, dir: [0, -1], pose: 'stand', fl: A.fl - 1 };
}
function gvLanding(B, ent, f, side) {
  const { aw, sw } = BUDGET_U, k = Math.max(0, GV.ents.indexOf(ent)), u = k * (aw * 2 + sw) + aw + (side ? sw * .72 : sw * .3);
  return { x: B.x + u, y: B.y + 6.4, dir: side ? [-1, 0] : [1, 0], pose: 'stand', fl: f };
}
const GV_TAVLA = ['Tvättstugan: skriv upp dig på listan och torka ur filtret efter dig! /Styrelsen', 'Städdag på lördag kl 10. Kaffe och bullar efteråt på gården.',
  'Borttappad katt: grå och heter Mysan. Knacka på hos Öberg, 4A våning 2.', 'Säljes: soffa i fint skick, 200 kr. Fråga i 4B.', 'Vem tar min tidning varje morgon?! Snälla sluta.',
  'Påminnelse: barnvagnar och cyklar får inte stå i trapphuset (brandrisk).', 'Grillkväll på gården fredag kl 18. Ta med egen korv!', 'Någon har spelat hög musik efter kl 22. Tänk på grannarna.'];
const GV_POST = ['Bara reklam idag.', 'Ett vykort från en kompis!', 'Lokalbladet och en pizzameny.', 'Ett brev från hyresvärden om städdagen.', 'Inget alls. Postboxen ekar tom.'];
Object.assign(CACTS, {
  gv_post: { n: 'Kolla posten', e: '📬', dur: 5, at: ['granvagen'], eff: { noje: .05 }, anim: 'use', done: s => vlog(s, '📬 ' + pick(GV_POST)) },
  gv_tavla: { n: 'Läsa anslagstavlan', e: '📌', dur: 10, at: ['granvagen'], eff: { noje: .15 }, anim: 'read', done: s => vlog(s, '📌 ' + pick(GV_TAVLA)) },
  gv_trappor: { n: 'Gå upp i trapphuset', e: '🪜', dur: 15, at: ['granvagen'], eff: { energi: -.05, noje: .1 }, anim: 'talk',
    inneAt: (B, s, seed) => gvLanding(B, GV.ents[seed % GV.ents.length], 1 + seed % 2, seed % 3 === 0) },
  gv_knacka: { n: 'Knacka på hos en granne', e: '🚪', dur: 10, at: ['granvagen'], eff: { socialt: .3 }, anim: 'talk', meet: .35,
    inneAt: (B, s, seed) => { const L = GV.apts.filter(A => A.name), A = L[seed % L.length]; return { ...gvLanding(B, A.ent, A.fl - 1, A.sd === 'h'), y: B.y + 4.6 }; },
    done: s => vlog(s, pick(['🚪 Ingen öppnar. Det luktar nybakat från lägenheten bredvid.', '🚪 Grannen öppnar på glänt och vinkar.', '🚪 Det hörs musik inifrån, men ingen öppnar.', '🚪 En granne öppnar och pratar en stund om städdagen.'])) },
  gv_trapprat: { n: 'Småprata i trapphuset', e: '💬', dur: 20, at: ['granvagen'], eff: { socialt: .6, noje: .2 }, anim: 'talk', meet: .6,
    inneAt: (B, s, seed) => gvLanding(B, GV.ents[(seed >> 1) % GV.ents.length], seed % 3, seed % 2 === 1) },
  gv_lgh: { n: 'Titta in i en ledig lägenhet', e: '🔑', dur: 15, at: ['granvagen'], eff: { noje: .2 }, anim: 'talk',
    inneAt: (B, s, seed) => { const L = GV.apts.filter(A => !A.name); return L.length ? gvAptPt(B, L[seed % L.length]) : null; },
    done: s => vlog(s, pick(['🔑 En liten etta på ' + GV_M2 + ' m²: hall med krokar, kök med ett litet bord, rum mot gatan och en toa med dusch.', '🔑 Rummet vetter mot gatan och köket mot gården. Golvet knarrar lite.', '🔑 Det luktar nymålat i hallen. Kylen surrar i köket.'])) }
});
CACTS.vila.at.push('granvagen');
// vilka möbler i trapphuset hör till aktiviteterna (tryck på dörren, postboxarna eller anslagstavlan)
Object.assign(INNE_ACT, { gv_post: ['postfack'], gv_tavla: ['anslagstavla'], gv_knacka: ['lghdorr'], gv_trapprat: ['lghdorr', 'postfack', 'anslagstavla'] });
