/* Liv_Sim 2 – budgethuset Granvägen 4: ett grått trevåningshus från 60-talet med två trapphus (4A och 4B)
   och 12 små billiga lägenheter. Själva huset är en layout i BLD_LAYOUTS (bldBudget i byggnader.js).
   Här finns platsen, lägenheterna (id, våning, sida, balkong) och vilka fönster som lyser. */
'use strict';

Object.assign(PLACES, {
  granvagen: { n: 'Granvägen 4', e: '🏢', open: [0, 24], x: 67, y: -46, w: 24.8, d: 8, lot: [65, -48, 98, -29], desc: 'Budgethus med två trapphus och 12 små lägenheter. Billigast i stan.' }
});
SERVICE_LOTS.push(PLACES.granvagen.lot);   // skogen växer inte på tomten
ARROW_Z.granvagen = 290;

// ---- mall för budgethus ----------------------------------------------------------------------------------
// Ett budgethus = data: gata, nummer, trapphus, balkonger och namn. budgetHouse() gör lägenheterna och
// budgetLayout() gör en layout till bldBudget (byggnader.js). Ett nytt budgethus i stan är en plats i PLACES och en rad i
// BLD_LAYOUTS: nyttHus: () => bldBudget(PLACES.nyttHus, budgetLayout(budgetHouse({ id: 'nyttHus', street: 'Björkgatan', nr: 7 })))
// Lägenheterna: 2 trapphus × 3 våningar × vänster/höger (fler trapphus går också).
// id = trapphus + våning + sida, t.ex. "A2v" = 4A, våning 2, vänster. Lägenhetsnummer som i riktiga hus: 1001, 1002, 1101 …
// Varje lägenhet är en egen enhet: id, hus, hyresgäst (name) och egna möbler (budgetAptDef).
const BUDGET = {};
// fast seed ur en text (hus + lägenhetens id): samma lägenhet ser alltid likadan ut, också efter att spelet laddats
function strSeed(t) { let h = 2166136261; for (let k = 0; k < t.length; k++) h = Math.imul(h ^ t.charCodeAt(k), 16777619); return (h >>> 0) % 1000003; }
function budgetHouse(c) {
  const H = { ents: ['A', 'B'], bal: [], names: {}, seed: strSeed(c.id) % 97 + 1, ...c };
  H.apts = H.ents.flatMap(e => [1, 2, 3].flatMap(fl => ['v', 'h'].map(sd => ({ id: e + fl + sd, house: H.id, ent: e, fl, sd, lnr: 1000 + (fl - 1) * 100 + (sd === 'v' ? 1 : 2) }))));
  H.apts.forEach((A, k) => { A.bal = A.fl > 1 && H.bal.includes(A.id); A.balC = k % 4; A.name = H.names[A.id] || ''; A.dc = (A.lnr + A.ent.charCodeAt(0)) % 4; A.seed = strSeed(H.id + ':' + A.id); });
  return (BUDGET[H.id] = H);
}
const budgetOf = A => BUDGET[A.house] || GV;
// vilket fönster hör till vilken lägenhet (side = väggen, u = läget längs väggen, fl = våningen 0–2)
function budgetAptAt(H, side, u, fl) {
  const { aw, sw } = BUDGET_U, unit = aw * 2 + sw, n = H.ents.length;
  let k, pos;
  if (side === 'w') { k = 0; pos = 'v'; } else if (side === 'e') { k = n - 1; pos = 'h'; }
  else { k = Math.min(n - 1, Math.floor(u / unit)); const r = u - k * unit; pos = r < aw ? 'v' : r < aw + sw ? 't' : 'h'; }
  return pos === 't' ? { trapp: H.ents[k] } : H.apts.find(A => A.id === H.ents[k] + (fl + 1) + pos);
}
// layouten till bldBudget: lägenheterna, planlösningen per lägenhet och husets slitage
function budgetLayout(H, o = {}) {
  return { nr: H.nr, street: H.street, ents: H.ents, apts: H.apts, seed: H.seed, ext: '#b8b4ac', plan: budgetAptDef, ...o };
}

// Granvägen 4: det första budgethuset. Namnen på dörrarna: tom skylt = ledig lägenhet
const GV_NAMES = { A1v: 'Lindqvist', A1h: 'Hassan', A2v: 'Öberg', A2h: '', A3v: 'Karlsson', A3h: 'Nyström', B1v: 'Ali', B1h: 'Sandberg', B2v: 'Ek', B2h: 'Persson', B3v: '', B3h: 'Lund' };
const GV = budgetHouse({ id: 'granvagen', street: 'Granvägen', nr: 4, ents: ['A', 'B'], bal: ['A2v', 'A3h', 'A3v', 'B2h', 'B3v'], names: GV_NAMES, seed: 51 });
const gvApt = id => GV.apts.find(A => A.id === id);
const gvName = A => A.name ? A.name : 'Ledig';
// är någon hemma? (gvgrannar.js byter till grannarnas rutiner)
function gvHome(A) {
  const h = hourOf(), i = GV.apts.indexOf(A), r = hash(i * 13 + 5, dayOf() % 7 + 3);
  if (h >= 1 && h < 6) return r < .12;
  if (h >= 22 || h < 1) return r < .55;
  return r < .8;
}
const gvAptAt = (side, u, fl) => budgetAptAt(GV, side, u, fl);
function gvWinAt(side, u, fl) {
  if (!glow()) return null;
  const A = gvAptAt(side, u, fl); if (!A) return null;
  if (A.trapp) return '#f3e3b0';                       // trappbelysningen
  return gvHome(A) ? '#ffd98a' : '#5a6488';
}
// husets utseende: slitage, klotter och trasiga lampor (fasta för huset)
function gvLayout() {
  return budgetLayout(GV, { broken: ['B'], stains: [[1.5, 1], [3.5, 2], [8.9, 2], [13.9, 1], [15.9, 2], [21.3, 1], [23.3, 2], [10.9, 1]],
    tags: [[9, 'KAOS', 0], [14, 'ZAP!', 1]], winAt: (side, u, fl) => gvWinAt(side, u, fl), plan: gvAptDef });
}

// ---- lägenheterna inuti: en etta (1 rum och kök, ca 28 m²) med hall, kök, rum och toa ----------------------
// Samma planlösning i alla 12, spegelvänd för högerlägenheterna. Layouten (bldEtta i byggnader.js) ligger på hela
// rutor, så samma layout kan flyttas in i hemmets byggsystem och möbleras om med Inreda och Bygga (lotFromBld).
const GV_M2 = 28;

// ---- variation: inga lägenheter ser likadana ut ---------------------------------------------------
// Samma planlösning, men egna tapeter, golv, köksluckor, kakel, toa, gardiner, slitage och möbelfärger.
// Allt räknas fram ur lägenhetens nummer (samma varje gång) och hyresgästens typ.
const gvPaint = n => (PAINTS.find(P => P.n === n) || PAINTS[0]);
const gvFloor = n => (FLOORS.find(F => F.n === n) || FLOORS[0]).c[0];
const GV_TAPET = ['Beige randig', 'Blommig 70-tal', 'Ljusgrå', 'Gulnad vit', 'Ljusblå tapet', 'Grönrandig', 'Strukturtapet'];
const GV_GOLV_RUM = ['Slitet laminat', 'Mörkt laminat', 'Enkel parkett', 'Brun linoleum', 'Grön linoleum'];
const GV_GOLV_KOK = ['Mönstrad plastmatta', 'Brun linoleum', 'Grön linoleum', 'Slitet laminat'];
const GV_TOA = [{ n: 'vitt kakel', f: 'Vitt kakel', p: 'Ljusgrå' }, { n: 'beige klinker', f: 'Gräddvit klinker', p: 'Gulnad vit' }, { n: 'ljusblått kakel', f: 'Ljusblått kakel', p: 'Ljusblå tapet' }, { n: 'rosa 70-talskakel', f: 'Rosa kakel 70-tal', p: 'Rosa' }];
// köksluckornas färg: färgnumret på bänken, diskbänken och överskåpet
const GV_LUCKOR = [{ n: 'vita', bank: 0, diskho: 0, overskap: 0 }, { n: 'gulnade', bank: 4, diskho: 3, overskap: 1 }, { n: 'trälook', bank: 1, diskho: 1, overskap: 2 }, { n: 'ljusgröna', bank: 5, diskho: 4, overskap: 3 }];
// slitage: 1–3 per lägenhet. Platser i vänsterlägenheten [u, v, vridning] (högerlägenheten speglas)
const GV_SLITAGE = {
  flack: { n: 'en fläck på tapeten', t: 'vaggflack', at: [[1, 4, 0], [0, 6, 1], [4, 5, 3]], bg: 'rum' },
  spricka: { n: 'en sprucken kakelplatta', t: 'kakelspricka', at: [[3, 1, 1], [4, 1, 3]] },
  troskel: { n: 'en sliten tröskel', t: 'troskel', at: [[3, 4, 0]], floor: 1 },
  lampa: { n: 'en lampa utan kupa', lampa: 1 },
  gardiner: { n: 'gamla bruna gardiner', gardin: 2 },
  hylla: { n: 'en hylla som någon har lämnat kvar', t: 'vagghylla', at: [[4, 3, 3], [4, 6, 3]] },
  krok: { n: 'en tavelkrok på väggen', t: 'tavelkrok', at: [[0, 6, 1], [4, 6, 3], [1, 4, 0]], bg: 'rum' },
  fukt: { n: 'en fuktfläck i toataket', t: 'fuktflack', at: [[4, 2, 3], [4, 1, 3]], bg: 'toa' }
};
// hyresgästernas typ (grannarna får namn och personlighet i steg 6). Ledig = bara grundmöblerna
const GV_TYP = { A1v: 'pensionar', A1h: 'ensam', A2v: 'katt', A3v: 'student', A3h: 'konstnar', B1v: 'gamer', B1h: 'pensionar', B2v: 'traning', B2h: 'musiker', B3h: 'student' };
// inredning efter typ: A och B = golvplatser vid östra väggen i rummet, C = vid västra väggen, vagg = tavlor
const GV_INREDNING = {
  pensionar: { n: 'virkade dukar, gungstol och blommig tapet', swap: { matbord: 'matbord_duk' }, A: ['gungstol', 3], B: ['vaxt', 3], vagg: ['tavla'], rum: 'Blommig 70-tal' },
  student: { n: 'rörigt med saccosäck, dator och pizzakartonger', A: ['sacco', 3], B: ['dator', 3], rora: [[2, 5], [1, 2]] },
  konstnar: { n: 'skivspelare, växter och tavlor', A: ['skivspelare', 3], B: ['vaxt2', 3], vagg: ['tavla', 'tavla'] },
  musiker: { n: 'gitarr, skivspelare och en tavla', A: ['gitarr', 3], B: ['skivspelare', 3], vagg: ['tavla'] },
  traning: { n: 'yogamatta och hantlar', A: ['yogamatta', 2], C: ['hantlar', 1] },
  katt: { n: 'klösträd, växter och kattbilder', A: ['klostrad', 3], B: ['vaxt', 3], vagg: ['tavla'] },
  gamer: { n: 'dator, saccosäck och lite röra', A: ['dator', 3], B: ['sacco', 3], rora: [[2, 5]] },
  ensam: { n: 'fåtölj och bokhylla', A: ['fatolj', 3], B: ['bokhylla', 3] }
};
const GV_PLATS = { A: [4, 5], B: [4, 6], C: [0, 6] }, GV_VAGG = [[0, 6, 1], [1, 4, 0], [4, 5, 3]];
// lägenhetens ytskikt och detaljer (som text till Visa-knappen i steg 5 och till testerna)
// Varje lägenhet får en kombination ur listorna med sin fasta seed. Två lägenheter på samma våning får aldrig exakt samma
// kombination: krockar en kombination med en lägenhet före (i id-ordning) på våningen, provas nästa variant av seeden.
function gvLook0(A, salt) {
  const i = (A.seed || strSeed('granvagen:' + A.id)) + salt * 7919, R = k => hash(i % 100003 + k * 131, 91 + k), at = (L, k) => L[Math.floor(R(k) * L.length) % L.length];
  const typ = A.name && !A.me ? (A.typ || (A.house === GV.id ? GV_TYP[A.id] : null) || null) : null, I = typ ? GV_INREDNING[typ] : null;
  const rum = I && I.rum ? I.rum : at(GV_TAPET, 11);
  let kok = at(GV_TAPET, 12); if (kok === rum) kok = GV_TAPET[(GV_TAPET.indexOf(kok) + 1) % GV_TAPET.length];
  const slit = Object.keys(GV_SLITAGE).sort((a, b) => R(40 + a.length * 7 + a.charCodeAt(0)) - R(40 + b.length * 7 + b.charCodeAt(0))).slice(0, 1 + Math.floor(R(1) * 3));
  const K = { i, typ, rum, kok, hall: R(2) < .5 ? rum : 'Gulnad vit', golvRum: at(GV_GOLV_RUM, 13), golvKok: at(GV_GOLV_KOK, 14), toa: at(GV_TOA, 15), luckor: at(GV_LUCKOR, 16),
    kakel: Math.floor(R(3) * 6), draperi: Math.floor(R(4) * 6), gardin: slit.includes('gardiner') ? 2 : Math.floor(R(5) * 6), persienn: R(6) < .5, slit, R };
  K.key = [typ, rum, kok, K.hall, K.golvRum, K.golvKok, K.toa.n, K.luckor.n, K.kakel, K.draperi, K.gardin, K.persienn, slit.join('+')].join('|');
  return K;
}
function gvLook(A) {
  const H = budgetOf(A), keys = new Set();
  for (const B of H.apts.filter(q => q.fl === A.fl).sort((a, b) => a.id < b.id ? -1 : 1)) {
    let K = null; for (let salt = 0; salt < 40; salt++) { K = gvLook0(B, salt); if (!keys.has(K.key)) break; }
    keys.add(K.key); if (B.id === A.id) return K;
  }
  return gvLook0(A, 0);
}
function gvAptDef(A) {
  if (!A || !A.id) { const L = bldEtta(); return A && A.sd === 'h' ? bldMirrorU(L) : L; }
  const K = gvLook(A), R = K.R, T = { rum: gvPaint(K.rum), kok: gvPaint(K.kok), hall: gvPaint(K.hall), toa: gvPaint(K.toa.p) };
  const L = bldEtta({ floor: { rum: gvFloor(K.golvRum), kok: gvFloor(K.golvKok), toa: gvFloor(K.toa.f), hall: gvFloor(K.golvRum) }, paint: { rum: T.rum.c, kok: T.kok.c, hall: T.hall.c, toa: T.toa.c } });
  for (const r of L.rooms) { const P = T[r.n]; if (P && P.s) r.pat = P.s; if (r.n === 'rum' && K.slit.includes('lampa')) r.bare = 1; }
  // möblerna: färger ur katalogen, köksluckor, kakel, draperi och gardiner
  const col = { bank: K.luckor.bank, diskho: K.luckor.diskho, overskap: K.luckor.overskap, kakel_vagg: K.kakel, dusch_draperi: K.draperi, gardin: K.gardin,
    soffa: Math.floor(R(7) * 4), sang90: Math.floor(R(8) * 4), garderob: Math.floor(R(9) * 3), stol: Math.floor(R(10) * 4), matbord: Math.floor(R(11) * 3), kyl: Math.floor(R(12) * 3), golvlampa: Math.floor(R(13) * 3), tv_liten: Math.floor(R(14) * 3) };
  const I = K.typ ? GV_INREDNING[K.typ] : null;
  L.objs = L.objs.map(([t, u, v, r, c, ex]) => { const t2 = (I && I.swap && I.swap[t]) || (t === 'golvlampa' && K.slit.includes('lampa') ? 'golvlampa_kal' : t); return [t2, u, v, r, col[t] != null ? col[t] : c, ex]; });
  const used = new Set(L.objs.filter(([t]) => OBJ[t] && OBJ[t].wall).map(([, u, v]) => u + ',' + v)), floorUsed = new Set();
  const wall = (t, at, ex) => { const q = at.find(([u, v]) => !used.has(u + ',' + v)); if (!q) return; used.add(q[0] + ',' + q[1]); L.objs.push([t, q[0], q[1], q[2], 0, ex]); };
  if (K.persienn) wall('persienn', [[3, 0, 0]]);
  // hyresgästens egna saker
  if (I) {
    for (const k of ['A', 'B', 'C']) if (I[k]) { const [t, r] = I[k], [u, v] = GV_PLATS[k]; L.objs.push([t, u, v, r, Math.floor(R(20 + k.charCodeAt(0)) * 4)]); }
    for (const t of I.vagg || []) wall(t, GV_VAGG);
    for (const [u, v] of I.rora || []) if (!floorUsed.has(u + ',' + v)) { floorUsed.add(u + ',' + v); L.objs.push(['rora', u, v, 0, Math.floor(R(30 + u) * 3)]); }
  }
  // slitage
  for (const k of K.slit) { const S = GV_SLITAGE[k]; if (!S.t) continue; if (S.floor) L.objs.push([S.t, S.at[0][0], S.at[0][1], S.at[0][2], 0]); else wall(S.t, S.at, S.bg ? { bg: T[S.bg].c } : undefined); }
  return A.sd === 'h' ? bldMirrorU(L) : L;
}
// planlösningen för en lägenhet i vilket budgethus som helst (samma listor, egen seed)
const budgetAptDef = A => gvAptDef(A);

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
    inneAt: (B, s, seed) => { const L = GV.apts.filter(A => A.name && !A.me), A = L[seed % L.length]; return { ...gvLanding(B, A.ent, A.fl - 1, A.sd === 'h'), y: B.y + 4.6 }; },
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
