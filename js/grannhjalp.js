/* Liv_Sim 2 – grannuppdrag: grannarna ringer och ber om hjälp (rasta hunden, vattna blommorna, passa barnen,
   bära möbler, skotta, kratta, läxhjälp, fixa datorn, handla, leta efter katten). Man går dit och gör jobbet
   före tidsgränsen och får tack, pengar, bättre relationer och rykte. Grannarna minns hur ofta man hjälpt dem
   och kommer med tackgåvor. */

Object.assign(MOODLETS, {
  gq_svek: { n: 'Lovade grannen men glömde', v: -3, emo: 'ledsen', dur: 360 },
  gq_tack: { n: 'Present från grannarna', v: 5, emo: 'glad', dur: 480 },
  gq_bast: { n: 'Kvarterets bästa granne', v: 7, emo: 'glad', dur: 720 }
});

const GQ_PETS = ['Bamse', 'Sixten', 'Molly', 'Ludde', 'Doris', 'Rocky', 'Selma', 'Kalle'];
const GQ_CATS = ['Misse', 'Morris', 'Smilla', 'Gustav', 'Nala', 'Tiger'];
const gqHasKids = f => f.members.some(n => n.stage === 'barn' || n.stage === 'bebis');
const gqHasPupil = f => f.members.some(n => n.stage === 'barn' || n.stage === 'tonaring');
const gqOld = f => f.members.some(n => n.stage === 'aldre');
// varje uppdrag: ett eller två steg. Steg på 'hus' görs hemma hos grannen, annars på platsen (torget, parken)
const GQ = {
  rasta: { e: '🐕', n: 'Rasta hunden', w: 3, pay: 80, min: 1,
    ask: (n, x) => `”Hej, det är ${n.name}! Jag har fastnat på jobbet. Kan någon av er gå ut med vår hund ${x.pet} en sväng?”`,
    steps: [{ at: 'hus', n: x => `Rasta ${x.pet}`, dur: 40, eff: { noje: .4, energi: -.08 }, anim: 'walk', skill: ['fitness', .6] }] },
  blommor: { e: '🪴', n: 'Vattna blommorna', w: 2.5, pay: 60, min: 1,
    ask: n => `”Vi åker bort över helgen och blommorna törstar. Kan ni titta in och vattna dem?” undrar ${n.name}.`,
    steps: [{ at: 'hus', n: () => 'Vattna grannens blommor', dur: 20, eff: { komfort: .2 }, anim: 'use' }] },
  barnvakt: { e: '🧸', n: 'Passa barnen', w: 2.5, pay: 300, min: 2, ok: gqHasKids, hours: [16, 22],
    ask: n => `”Vi ska på middag i kväll och barnvakten blev sjuk. Kan ni passa barnen ett par timmar?” frågar ${n.name}.`,
    steps: [{ at: 'hus', n: () => 'Passa grannens barn', dur: 120, eff: { socialt: .45, noje: .25, energi: -.08 }, anim: 'talk', sit: 1, hours: [15, 22] }] },
  bara: { e: '🛋️', n: 'Bära möbler', w: 2, pay: 100, min: 2,
    ask: n => `”Den nya bokhyllan och soffan kom i dag, och de är tunga! Har ni ett par starka armar?” undrar ${n.name}.`,
    steps: [{ at: 'hus', n: () => 'Bära in grannens möbler', dur: 25, eff: { energi: -.25, hygien: -.1 }, anim: 'use', skill: ['fitness', 1] }] },
  skotta: { e: '❄️', n: 'Skotta uppfarten', w: 3, pay: 120, min: 2, season: 'vinter', ok: gqOld,
    ask: n => `”Ryggen säger ifrån och uppfarten är full av snö. Kan någon av er skotta åt mig?” frågar ${n.name}.`,
    steps: [{ at: 'hus', n: () => 'Skotta grannens uppfart', dur: 30, eff: { energi: -.2, hygien: -.06 }, anim: 'use', skill: ['fitness', .8] }] },
  kratta: { e: '🍂', n: 'Kratta löven', w: 3, pay: 100, min: 1, season: 'host',
    ask: n => `”Gräsmattan har försvunnit under löven! Vill ni hjälpa till att kratta?” undrar ${n.name}.`,
    steps: [{ at: 'hus', n: () => 'Kratta grannens löv', dur: 35, eff: { energi: -.12, noje: .15 }, anim: 'use', skill: ['fitness', .5] }] },
  laxa: { e: '📚', n: 'Läxhjälp', w: 2, pay: 50, min: 2, ok: gqHasPupil,
    ask: n => `”Matteläxan är omöjlig och jag fattar ingenting själv heller”, skrattar ${n.name}. ”Kan någon hjälpa till?”`,
    steps: [{ at: 'hus', n: () => 'Hjälpa till med läxan', dur: 40, eff: { socialt: .3 }, anim: 'read', sit: 1, skill: ['logik', 1], hours: [14, 21] }] },
  dator: { e: '💻', n: 'Fixa datorn', w: 1.5, pay: 150, min: 2,
    ask: n => `”Datorn har bara blå skärm och jag har en ansökan att skicka i morgon!” säger ${n.name}. ”Kan någon av er titta på den?”`,
    steps: [{ at: 'hus', n: () => 'Fixa grannens dator', dur: 30, eff: { noje: .1 }, anim: 'use', sit: 1, skill: ['logik', 1.2] }] },
  handla: { e: '🛒', n: 'Handla mat', w: 2.5, pay: 60, min: 2, ok: gqOld, cost: 150,
    ask: n => `”Jag kommer inte ut i dag. Kan ni köpa mjölk, bröd och lite frukt åt mig på torget? Jag betalar tillbaka förstås”, säger ${n.name}.`,
    steps: [{ at: 'torg', n: () => 'Handla åt grannen', dur: 20, eff: { noje: .1 }, anim: 'use', cost: 150 },
      { at: 'hus', n: () => 'Lämna matkassen', dur: 10, eff: { socialt: .3 }, anim: 'talk' }] },
  katt: { e: '🐈', n: 'Leta efter katten', w: 2, pay: 120, min: 1,
    ask: (n, x) => `”${x.cat} har inte kommit hem sedan i går! Någon såg en katt i parken”, säger ${n.name} oroligt. ”Kan ni hjälpa oss att leta?”`,
    steps: [{ at: 'park', n: x => `Leta efter ${x.cat}`, dur: 30, eff: { energi: -.06 }, anim: 'walk' },
      { at: 'hus', n: x => `Lämna tillbaka ${x.cat}`, dur: 8, eff: { socialt: .4, noje: .3 }, anim: 'talk' }] }
};
function gqState() { if (!G.gq) G.gq = { list: [], cnt: {}, gifts: [], next: G.t + 600 }; return G.gq; }
const gqOpen = () => gqState().list.filter(q => q.st === 'open');
const gqStep = q => GQ[q.k].steps[q.step];
const gqPlace = q => gqStep(q).at === 'hus' ? 'hus:' + q.sur : gqStep(q).at;
const gqAsker = q => npcById(q.nid);
const gqWhen = t => { const d = dayOf(t) - dayOf(); return (d <= 0 ? 'i dag' : d === 1 ? 'i morgon' : `om ${d} dagar`) + ' kl ' + String(Math.floor((t % 1440) / 60)).padStart(2, '0') + ':00'; };
const gqCan = (s, q) => !!s && s.role === 'hh' && stageIdx(s) >= GQ[q.k].min;

// ---- grannen ringer ----------------------------------------------------------------------------------------
function gqAsk(force) {
  const S = gqState(), se = seasonOf()[0];
  // orsak: man frågar helst grannar man känner; en familj ingen i familjen träffat frågar bara ibland
  const kand = f => f.members.some(n => hh().some(s => (G.rels[relKey(s.id, n.id)] || {}).met && ((G.rels[relKey(s.id, n.id)] || {}).f || 0) >= 0));
  const fams = households().filter(f => f.members.some(n => isAdult(n)) && (force || kand(f) || chance(.15)));
  if (!fams.length) return null;
  const me = hh().find(s => present(s) && stageIdx(s) >= 2 && s.state !== 'away') || hh().find(s => present(s) && stageIdx(s) >= 2);
  if (!me) return null;
  const score = f => f.members.reduce((a, n) => a + Math.max(0, (G.rels[relKey(me.id, n.id)] || {}).f || 0), 0) / 40 + (S.cnt[f.sur] || 0) * .3 + Math.random() * 2;
  const busy = new Set(gqOpen().map(q => q.sur));
  const fam = fams.filter(f => !busy.has(f.sur) && (typeof force !== 'string' || !GQ[force].ok || GQ[force].ok(f))).sort((a, b) => score(b) - score(a))[0]; if (!fam) return null;
  const kinds = Object.entries(GQ).filter(([k, D]) => (!D.season || D.season === se) && (!D.ok || D.ok(fam)) && (!force || typeof force !== 'string' || force === k));
  if (!kinds.length) return null;
  let r = Math.random() * kinds.reduce((a, [, D]) => a + D.w, 0), k = kinds[0][0];
  for (const [kk, D] of kinds) { r -= D.w; if (r <= 0) { k = kk; break; } }
  const D = GQ[k], adults = fam.members.filter(n => isAdult(n)), n = (k === 'laxa' && fam.members.find(m => m.stage === 'tonaring')) || pick(adults);
  // tidsgräns: barnvakt i kväll (eller i morgon kväll), annars ungefär ett dygn
  const h = hourOf(), until = D.hours ? dayOf() * 1440 + (h < D.hours[0] - 2 ? 0 : 1440) + D.hours[1] * 60 : dayOf() * 1440 + (h < 11 ? 20 * 60 : 1440 + (18 + rnd(4)) * 60);   // på kvällen, när man får knacka på
  const x = { k, sur: fam.sur, nid: n.id, until, pet: pick(GQ_PETS), cat: pick(GQ_CATS) };
  evFire('gq_fraga', me, x);
  S.next = G.t + 2880 + rnd(2880);   // var 2–4 dag
  return x;
}
EVENTS.gq_fraga = { t: (s, x) => `${GQ[x.k].e} Grannen ber om hjälp`, w: 0, who: () => false,
  text: (s, x) => { const n = npcById(x.nid), D = GQ[x.k]; return `${n ? D.ask(n, x) : 'En granne behöver hjälp.'} Uppdrag: ${D.n.toLowerCase()} hos familjen ${x.sur}, senast ${gqWhen(x.until)}.${D.pay ? ` Grannen bjuder på ${D.pay} kr som tack.` : ''}`; },
  opts: [
    { n: 'Ja, vi hjälper till!', w: s => 3 + T(s, 'glad', 'social') * 2 - T(s, 'lat'), fn: (s, x) => gqAccept(s, x) },
    { n: 'Tyvärr, inte den här gången', w: s => .8 + T(s, 'lat', 'enstoring') * 2, fn: (s, x) => { const n = npcById(x.nid); if (n) { const r = rel(s, n); r.met = 1; r.f = clamp(r.f - 2, -100, 100); } return `${n ? n.name : 'Grannen'} får fråga någon annan.`; } }
  ] };
function gqAccept(s, x) {
  const S = gqState(), n = npcById(x.nid), D = GQ[x.k];
  S.list.push({ ...x, id: (S.seq = (S.seq || 0) + 1), at: G.t, step: 0, st: 'open', sid: gqCan(s, x) ? s.id : null });
  if (n) { const r = rel(s, n); r.met = 1; r.f = clamp(r.f + 2, -100, 100); }
  logEv(`Familjen lovade att ${D.n.toLowerCase()} åt familjen ${x.sur}.`);
  return `${n ? n.name : 'Grannen'} blev jätteglad! Uppdraget finns under 🤝 Grannuppdrag i telefonen.`;
}

// ---- handlingar i stan: en per uppdragstyp och steg -----------------------------------------------------------
function gqFor(s, k, i) {
  const V = s.trip; if (!V) return null;
  return gqOpen().find(q => q.k === k && q.step === i && gqCan(s, q) && (GQ[q.k].steps[i].at === 'hus' ? V.sur === q.sur : V.p === GQ[q.k].steps[i].at)) || null;
}
for (const [k, D] of Object.entries(GQ)) D.steps.forEach((st, i) => {
  CACTS['gq_' + k + i] = { get n() { const sm = typeof venueSim !== 'undefined' && simById(venueSim), q = sm && gqFor(sm, k, i); return st.n(q || { pet: 'hunden', cat: 'katten' }); }, e: D.e, dur: st.dur, at: [st.at], eff: st.eff, anim: st.anim, sit: st.sit, skill: st.skill, cost: st.cost, hours: st.hours,
    ok: s => !!gqFor(s, k, i), gq: [k, i], done: s => gqDoStep(s, k, i) };
});
if (typeof INNE_ACT !== 'undefined') Object.assign(INNE_ACT, { gq_laxa0: ['dator', 'matbord', 'matbord2', 'matbord3', 'stol'], gq_dator0: ['dator', 'dator2'], gq_barnvakt0: ['soffa', 'soffa2', 'soffa3', 'leksaker'] });

function gqDoStep(s, k, i) {
  const q = gqFor(s, k, i); if (!q) return;
  const D = GQ[k], n = gqAsker(q);
  if (i + 1 < D.steps.length) {
    q.step = i + 1;
    if (k === 'katt' && !chance(.85 + s.skills.charm * .01)) { q.step = i; vlog(s, `${s.name} letade överallt men hittade inte ${q.cat}. Försök igen!`); return; }
    vlog(s, k === 'katt' ? `Där! ${q.cat} satt och tryckte under en buske. ${s.name} bär hem katten till familjen ${q.sur}.` : `${s.name} har handlat. Nu ska matkassen till familjen ${q.sur}.`);
    toast(`${s.name}: ${GQ[k].steps[q.step].n(q)} hos familjen ${q.sur}.`, D.e, s);
    return;
  }
  gqFinish(s, q);
}
function gqFinish(s, q) {
  const S = gqState(), D = GQ[q.k], n = gqAsker(q), fam = famOf(q.sur);
  q.st = 'done'; q.done = G.t; q.by = s.id;
  const pay = D.pay + (D.cost || 0);
  if (pay) earn(pay);
  if (fam) for (const m of fam.members) { const r = rel(s, m); r.met = 1; r.f = clamp(r.f + (m === n ? 10 : 4), -100, 100); }
  addMood(s, 'hjalpsam'); needAdd(s, 'socialt', 10);
  S.cnt[q.sur] = (S.cnt[q.sur] || 0) + 1;
  const c = S.cnt[q.sur];
  if (typeof repAdd === 'function') repAdd(2, `${s.name} hjälpte familjen ${q.sur}`);
  if (typeof fh === 'function') fh(q.sur, D.e, `Familjen ${G.name} hjälpte till: ${D.n.toLowerCase()}`);
  const thanks = { rasta: `${q.pet} viftade på svansen hela vägen hem.`, blommor: 'Blommorna sträcker på sig igen.', barnvakt: 'Barnen somnade nöjda efter sagan.', bara: 'Allt står på plats och ingen tappade något på tårna.', skotta: 'Uppfarten är skinande ren.', kratta: 'Gräsmattan syns igen!', laxa: 'Läxan blev klar och till och med begriplig.', dator: 'Datorn startar igen. Ansökan är skickad!', handla: 'Kylskåpet är fullt igen.', katt: `${q.cat} spinner i famnen på ${n ? n.name : 'grannen'}.` }[q.k] || '';
  vlog(s, `${thanks} ${n ? n.name : 'Grannen'} tackar så mycket${pay ? ` och ger ${pay} kr` : ''}. 🤝`);
  toast(`${s.name} hjälpte familjen ${q.sur}: ${D.n.toLowerCase()}. ${pay ? `+${pay} kr. ` : ''}De har fått hjälp ${c} ${c === 1 ? 'gång' : 'gånger'} av er.`, '🤝', s);
  if (c % 3 === 0) S.gifts.push({ sur: q.sur, at: G.t + 240 + rnd(600), c });
  if (c === 5 && typeof memory === 'function') { addMood(s, 'gq_bast'); memory([s], '🤝', `Familjen ${q.sur} kallar {n} för kvarterets bästa granne.`, { k: 'ovrigt', snap: false }); }
}

// ---- tid: nya frågor, missade tidsgränser och tackgåvor -----------------------------------------------------------------
function gqMinute() {
  if (!G || !hh().length) return;
  const S = gqState(), h = hourOf();
  for (const q of gqOpen()) if (G.t > q.until) {
    q.st = 'fail'; const fam = famOf(q.sur), n = gqAsker(q);
    for (const s of hh()) if (fam) for (const m of fam.members) { const r = G.rels[relKey(s.id, m.id)]; if (r) r.f = clamp(r.f - (m === n ? 6 : 2), -100, 100); }
    const who = simById(q.sid) || hh().find(s => stageIdx(s) >= 2); if (who) addMood(who, 'gq_svek');
    if (typeof repAdd === 'function') repAdd(-1, `Glömde att hjälpa familjen ${q.sur}`);
    toast(`Familjen ${q.sur} väntade förgäves: ingen kom och hjälpte till (${GQ[q.k].n.toLowerCase()}). ${n ? n.name : 'Grannen'} är besviken.`, '😞');
  }
  // fri vilja: den som lovade (annars någon som kan) går själv när det är högst fyra timmar kvar,
  // om hen är hemma, ledig, inte ska till jobbet eller skolan snart och inte har något akut behov
  if (fwLv() === 'full') for (const q of gqOpen()) {
    const left = q.until - G.t; if (left > 240 || left < 30 || (q.auto && G.t - q.auto < 120)) continue;
    const ok = s => s && gqCan(s, q) && present(s) && s.state !== 'away' && !s.q.length && !(s.cur && s.cur.k === 'trip') && !Object.values(s.needs).some(v => v < 20)
      && !canGo(s, gqPlace(q)) && !(() => { const j = jobToday(s); return j && h >= j.start - 2 && h < j.start + j.hrs; })();
    const s = ok(simById(q.sid)) ? simById(q.sid) : hh().find(ok); if (!s) continue;
    q.auto = G.t; if (!q.sid) q.sid = s.id;
    queue(s, A.city(gqPlace(q)), true);
    toast(`${s.name} minns löftet och går till ${placeName(gqPlace(q))} för att ${GQ[q.k].n.toLowerCase()}.`, GQ[q.k].e, s);
  }
  for (const g of [...S.gifts]) if (G.t >= g.at && h >= 9 && h < 20) {
    const home = hh().filter(s => present(s) && s.state !== 'away' && s.stage !== 'bebis'); if (!home.length) continue;
    S.gifts.splice(S.gifts.indexOf(g), 1);
    const gift = pick([['🧺', 'en korg med hembakat bröd och sylt', 'hunger', 20], ['🎂', 'en hel prinsesstårta', 'hunger', 25], ['💐', 'en stor bukett blommor', 'komfort', 15], ['🍫', 'en ask praliner och ett fint kort', 'noje', 15]]);
    for (const s of home) { addMood(s, 'gq_tack'); needAdd(s, gift[2], gift[3]); }
    toast(`Familjen ${g.sur} ställde ${gift[1]} på trappan: ”Tack för all hjälp, ni är guld värda!” ${gift[0]}`, gift[0]);
    logEv(`Familjen ${g.sur} gav familjen en tackgåva efter ${g.c} gånger hjälp.`);
  }
  if (G.t >= (S.next || 0) && h >= 8 && h < 19 && gqOpen().length < 2 && !evState().q.some(e => e.id === 'gq_fraga') && Math.random() < .004) gqAsk();
  S.list = S.list.filter(q => q.st === 'open' || G.t - (q.done || q.until) < 1440 * 3);
}

// ---- telefonen: lista med uppdrag och knapp för att gå dit ------------------------------------------------------------
function gqModal() {
  const S = gqState(), s = selSim(), open = gqOpen(), done = S.list.filter(q => q.st !== 'open').slice(-4).reverse();
  const row = q => { const D = GQ[q.k], st = gqStep(q), p = gqPlace(q), who = simById(q.sid), err = s ? (!gqCan(s, q) ? `${s.name} är för ung för det här.` : canGo(s, p)) : 'Välj någon i familjen.';
    return `<div class="gq"><span>${D.e}</span><div><b>${esc(D.n)} · familjen ${esc(q.sur)}</b><small>Nu: ${esc(st.n(q))} ${st.at === 'hus' ? 'hos grannen' : 'på ' + esc(placeName(st.at))} · senast ${gqWhen(q.until)}${who ? ` · lovat av ${esc(who.name)}` : ''}</small>${err ? `<small class="gq-no">${esc(err)}</small>` : ''}</div>
      <button data-gq="${q.id}" ${err ? 'disabled' : ''}>🚶 Gå dit</button></div>`; };
  const tally = Object.entries(S.cnt).sort((a, b) => b[1] - a[1]);
  modal(`<h2>🤝 Grannuppdrag</h2><p class="sub">Grannarna ringer när de behöver hjälp. Gå dit före tidsgränsen och gör jobbet, så får ni tack, pengar och goda grannar.</p>
    ${open.length ? open.map(row).join('') : '<p class="sub">Inga uppdrag just nu. Grannarna hör av sig när de behöver hjälp.</p>'}
    ${done.length ? `<h4>Senaste</h4>${done.map(q => `<p class="sub">${q.st === 'done' ? '✅' : '❌'} ${GQ[q.k].e} ${esc(GQ[q.k].n)} hos familjen ${esc(q.sur)}</p>`).join('')}` : ''}
    ${tally.length ? `<h4>Så ofta har ni hjälpt</h4><p class="sub">${tally.map(([sur, c]) => `Familjen ${esc(sur)}: ${c} ${c === 1 ? 'gång' : 'gånger'}`).join(' · ')}</p>` : ''}
    <div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-gq]').forEach(b => b.onclick = () => { const q = gqOpen().find(q => q.id === +b.dataset.gq); if (!q || !s) return; if (!q.sid) q.sid = s.id; queue(s, A.city(gqPlace(q)), true); toast(`${s.name} går till ${placeName(gqPlace(q))} för att ${GQ[q.k].n.toLowerCase()}.`, GQ[q.k].e, s); closeModal(); });
}

// ---- uppdragen syns ute: rasta hunden på trottoaren, skotta uppfarten, kratta trädgården -------------------------------
const GQ_OUT = { gq_rasta0: 1, gq_skotta0: 1, gq_kratta0: 1 };
const gqOutside = s => !!(s && s.trip && s.trip.act && GQ_OUT[s.trip.act] && !s.trip.leaving && inneHere(s));
function gqStreetPrims(list) {
  const T = R.time;
  for (const s of hh()) {
    if (!gqOutside(s)) continue;
    const V = s.trip, k = V.act.slice(3, -1), q = gqFor(s, k, 0), fam = q && famOf(q.sur); if (!fam) continue;
    const g = homeGeo(fam), { L, f } = g, ref = { k: 'place', id: 'hus:' + q.sur }, col = lookCol(s), sc = s.stage === 'tonaring' ? 1.65 : 1.9;
    if (k === 'rasta') {
      // fram och tillbaka på trottoaren framför grannens tomt, hunden går före och nosar ibland
      const y = f > 0 ? L.y1 + .5 : L.y0 - .5, a = L.x0 + 1, b = L.x1 - 1, per = (b - a) / .45, u = (T % (2 * per)) / per, dir = u < 1 ? 1 : -1, x = u < 1 ? a + u * (b - a) : b - (u - 1) * (b - a);
      const sniff = Math.sin(T * .5 + s.id) < -.65, dgx = x + dir * (sniff ? .2 : .85), dgy = y + (sniff ? .4 : .15), towards = dir > 0;
      P1(list, ref, Math.min(x, dgx) - .3, y - .3, Math.max(x, dgx) + .3, y + .5, 44, c => {
        const me = { s: sc, walk: 1, dir: [dir, 0], ...col }, [hx, hy] = iso(x + dir * .18, y, 10.5 * sc), dog = cc => dogDraw(cc, dgx, dgy, q.nid, T, dir, 0, 1.6, sniff);
        let hand; if (towards) { person(c, x, y, s.id, T, { ...me, hand: [hx, hy] }); hand = dog(c); } else { hand = dog(c); person(c, x, y, s.id, T, { ...me, hand: [hx, hy] }); }
        c.strokeStyle = '#c9562f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx, hy); if (sniff) c.quadraticCurveTo((hx + hand[0]) / 2, Math.max(hy, hand[1]) + 6, hand[0], hand[1]); else c.lineTo(hand[0], hand[1]); c.stroke();
      });
    } else if (k === 'skotta') {
      const [d0, , d1] = g.drive, yy = f > 0 ? L.y1 - 1 : L.y0 + 1, sw = (Math.sin(T * .8) + 1) / 2, x = d0 + .35 + sw * (d1 - d0 - .7), toss = (T * 1.2) % 1, pile = [d1 + .35, yy - .2], fwd = f > 0 ? 1 : -1;
      P1(list, ref, pile[0] - .3, pile[1] - .5, pile[0] + .3, pile[1] + .5, 14, c => { f3Mark(c, 'hog', pile[0], pile[1], .3, .45, 12, '#f4f8fc'); for (const [ox, oy, r] of [[0, -.3, 8], [0, .1, 10]]) { const [px, py] = iso(pile[0] + ox, pile[1] + oy, 2); c.beginPath(); c.ellipse(px, py, r * 1.3, r * .8, 0, Math.PI, 0); c.lineTo(px + r * 1.3, py); c.fillStyle = '#fbfdff'; c.fill(); c.strokeStyle = '#a9bccb'; c.lineWidth = 1; c.stroke(); } });
      P1(list, ref, x - .2, yy - .2, x + .2, yy + .5, 42, c => {
        const blade = iso(x + .05, yy + .42 * fwd, 1), hand = iso(x + .02, yy + .12 * fwd, 15);
        person(c, x, yy, s.id, T, { s: sc, dir: [0, fwd], hand, both: 1, walk: 1, ...col });
        c.strokeStyle = '#7a5230'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(...hand); c.lineTo(...blade); c.stroke();
        c.fillStyle = '#3fa7d6'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(blade[0] - 7, blade[1] - 3); c.lineTo(blade[0] + 7, blade[1] - 3); c.lineTo(blade[0] + 6, blade[1] + 2); c.lineTo(blade[0] - 6, blade[1] + 2); c.closePath(); c.fill(); c.stroke();
        if (toss < .5) for (let m = 0; m < 4; m++) { const v = toss * 2, px = x + (pile[0] - x) * v + m * .05, py = yy + .4 * fwd + (pile[1] - yy - .4 * fwd) * v, [sx, sy] = iso(px, py, 6 + Math.sin(v * Math.PI) * 22 + m * 2); c.beginPath(); c.arc(sx, sy, 2.2, 0, 7); c.fillStyle = '#fff'; c.fill(); }
      });
    } else if (k === 'kratta') {
      // krattar mot en lövhög som växer medan jobbet pågår
      const x0 = g.hx + 1.2, y0 = f > 0 ? g.hy + g.hd + 1.5 : g.hy + g.hd + 2.2, D = CACTS[V.act], prog = Math.max(0, Math.min(1, 1 - (V.actEnd - G.t) / D.dur));
      const x = x0 + .4 + Math.sin(T * .9) * .5, y = y0 + .6, px = x0 + 1.6, py = y0 + .3;
      P1(list, ref, px - .5, py - .4, px + .5, py + .4, 10, c => { f3Mark(c, 'hog', px, py, .2 + prog * .35, .15 + prog * .25, 4 + prog * 10, '#d9822b'); const [sx, sy] = iso(px, py, 0), n = 8 + Math.round(prog * 32), R0 = 8 + prog * 16; for (let m = 0; m < n; m++) { const a2 = hash(m, 3) * 7, r = Math.sqrt(hash(3, m)) * R0; c.beginPath(); c.ellipse(sx + Math.cos(a2) * r, sy - 4 + Math.sin(a2) * r * .45 - (R0 - r) * .5, 3.6, 2.1, a2, 0, 7); c.fillStyle = ['#e98a3f', '#d9583a', '#f2b632', '#b5651d'][m % 4]; c.fill(); } });
      P1(list, ref, x - .2, y - .2, x + .2, y + .2, 42, c => {
        const rake = iso(x + .55, y - .15, 1), hand = iso(x + .15, y - .05, 14);
        person(c, x, y, s.id, T, { s: sc, dir: [1, -.2], hand, both: 1, ...col });
        c.strokeStyle = '#7a5230'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...hand); c.lineTo(...rake); c.stroke();
        c.strokeStyle = '#5a5a66'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(rake[0] - 6, rake[1] - 1); c.lineTo(rake[0] + 6, rake[1] + 1); for (let m = -5; m <= 5; m += 2.5) { c.moveTo(rake[0] + m, rake[1] + m * .15); c.lineTo(rake[0] + m, rake[1] + m * .15 + 3); } c.stroke();
      });
    }
  }
}

{
  // grannöversikten: hur ofta familjen har hjälpt varje grannfamilj
  if (typeof famTabHtml === 'function') { const _ft = famTabHtml; famTabHtml = function () { let h = _ft.apply(this, arguments); for (const [sur, c] of Object.entries(gqState().cnt)) h = h.replace(`🏠 Familjen ${esc(sur)}`, `🏠 Familjen ${esc(sur)} <small title="Gånger ni hjälpt dem">🤝 ${c}</small>`); return h; }; }
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { gqStreetPrims(list); } catch (e) { console.warn(e); } };
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); try { gqMinute(); } catch (e) { console.warn(e); } };
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-gq')) return; const n = gqOpen().length;
    ph.insertAdjacentHTML('afterbegin', `<button id="ph-gq"><span>🤝</span>Grannuppdrag<small>${n ? n + ' ' + (n === 1 ? 'granne väntar' : 'grannar väntar') + ' på hjälp' : 'Ingen behöver hjälp just nu'}</small></button>`);
    $('#ph-gq').onclick = () => gqModal();
  };
  // väl framme: figuren tar sig an uppdraget själv om man inte väljer något annat
  const _aa = autoAct;
  autoAct = function (s) {
    const V = s.trip;
    if (V && !V.act) for (const id in CACTS) if (CACTS[id].gq && actOK(s, id, V) && (!CACTS[id].cost || G.money >= CACTS[id].cost)) { startAct(s, id); return; }
    return _aa.apply(this, arguments);
  };
  const _ca = cityArrive;
  cityArrive = function (s) { _ca.apply(this, arguments); try { const V = s.trip; if (V) for (const id in CACTS) if (CACTS[id].gq && actOK(s, id, V)) { const q = gqFor(s, ...CACTS[id].gq); { const t = GQ[q.k].steps[q.step].n(q); vlog(s, `${GQ[q.k].e} Dags att ${t[0].toLowerCase() + t.slice(1)}!`); }; break; } } catch (e) { tyst(e); } };
}
