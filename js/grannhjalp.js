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
  const fams = households().filter(f => f.members.some(n => isAdult(n)));
  if (!fams.length) return null;
  const me = hh().find(s => present(s) && stageIdx(s) >= 2 && s.state !== 'away') || hh().find(s => present(s) && stageIdx(s) >= 2);
  if (!me) return null;
  const score = f => f.members.reduce((a, n) => a + Math.max(0, (G.rels[relKey(me.id, n.id)] || {}).f || 0), 0) / 40 + (S.cnt[f.sur] || 0) * .3 + Math.random() * 2;
  const busy = new Set(gqOpen().map(q => q.sur));
  const fam = fams.filter(f => !busy.has(f.sur)).sort((a, b) => score(b) - score(a))[0]; if (!fam) return null;
  const kinds = Object.entries(GQ).filter(([k, D]) => (!D.season || D.season === se) && (!D.ok || D.ok(fam)) && (!force || typeof force !== 'string' || force === k));
  if (!kinds.length) return null;
  let r = Math.random() * kinds.reduce((a, [, D]) => a + D.w, 0), k = kinds[0][0];
  for (const [kk, D] of kinds) { r -= D.w; if (r <= 0) { k = kk; break; } }
  const D = GQ[k], adults = fam.members.filter(n => isAdult(n)), n = (k === 'laxa' && fam.members.find(m => m.stage === 'tonaring')) || pick(adults);
  // tidsgräns: barnvakt i kväll (eller i morgon kväll), annars ungefär ett dygn
  const h = hourOf(), until = D.hours ? dayOf() * 1440 + (h < D.hours[0] - 2 ? 0 : 1440) + D.hours[1] * 60 : dayOf() * 1440 + (h < 11 ? 20 * 60 : 1440 + (18 + rnd(4)) * 60);   // på kvällen, när man får knacka på
  const x = { k, sur: fam.sur, nid: n.id, until, pet: pick(GQ_PETS), cat: pick(GQ_CATS) };
  evFire('gq_fraga', me, x);
  S.next = G.t + 900 + rnd(900);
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
    if (typeof repAdd === 'function') repAdd(-2, `Glömde att hjälpa familjen ${q.sur}`);
    toast(`Familjen ${q.sur} väntade förgäves: ingen kom och hjälpte till (${GQ[q.k].n.toLowerCase()}). ${n ? n.name : 'Grannen'} är besviken.`, '😞');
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

{
  // grannöversikten: hur ofta familjen har hjälpt varje grannfamilj
  if (typeof famTabHtml === 'function') { const _ft = famTabHtml; famTabHtml = function () { let h = _ft.apply(this, arguments); for (const [sur, c] of Object.entries(gqState().cnt)) h = h.replace(`🏠 Familjen ${esc(sur)}`, `🏠 Familjen ${esc(sur)} <small title="Gånger ni hjälpt dem">🤝 ${c}</small>`); return h; }; }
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
  cityArrive = function (s) { _ca.apply(this, arguments); try { const V = s.trip; if (V) for (const id in CACTS) if (CACTS[id].gq && actOK(s, id, V)) { const q = gqFor(s, ...CACTS[id].gq); { const t = GQ[q.k].steps[q.step].n(q); vlog(s, `${GQ[q.k].e} Dags att ${t[0].toLowerCase() + t.slice(1)}!`); }; break; } } catch (e) { } };
}
