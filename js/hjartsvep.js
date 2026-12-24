/* Liv_Sim 2 – dejtingappen Hjärtsvep i mobilen. Registrera sig med bild, bio och intressen, svep bland singlar
   (de som bor i stan och nya som flyttar hit), chatta med färdiga repliker och bjud ut på en riktig dejt (samtal2.js).
   Drama: ghosting, fejkprofiler, dejter som aldrig dyker upp och en partner som hittar appen.
   Texterna ligger i hjartsvepdata.js. Sparas i G.hs = { reg: { simId: profil }, pool: [personer], m: [matchningar], day: { simId: { d, seen } } }. */
'use strict';

const HS = { deck: 8, base: .25, fake: .08, noshow: .1, ghost: .06, caught: .1, steps: ['open', 'mid', 'mid', 'ask'] };
function hs() { if (!G.hs) G.hs = { reg: {}, pool: [], m: [], day: {}, wait: [] }; if (!G.hs.wait) G.hs.wait = []; return G.hs; }
const hsName = o => o ? o.name : 'Någon';
const hsTxt = (t, o) => t.replace(/\{namn\}/g, o.namn || '').replace(/\{partner\}/g, o.partner || '');
const hsSeed = (a, b) => { let h = 2166136261; for (const c of a + '#' + b) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const hsPick = (arr, a, b) => arr[Math.floor(hsSeed(a, b) * arr.length) % arr.length];
const hsWho = () => { const s = typeof selSim === 'function' ? selSim() : hh()[0]; return s && s.role === 'hh' ? s : hh().find(isAdult); };
const hsPerson = id => sxP(id) || hs().pool.find(p => p.id === id) || null;
const hsLikes = o => Object.keys(SX_TOP).filter(k => sxLikes(o)[k] === 1);

// profilens kvalitet: bild + bio + charm, ger chansen att någon svarar ja
function hsQual(s) { const P = hs().reg[s.id]; if (!P) return 0; return (HS_PICS.find(x => x.k === P.pic) || {}).q + ((HS_MY_BIOS[P.bio] || {}).q || 0) + (s.skills.charm || 0) * .25; }
function hsChance(s, o) {
  const P = hs().reg[s.id], same = P ? P.int.filter(k => sxLikes(o)[k] === 1).length : 0;
  return clamp(HS.base + hsQual(s) * .06 + same * .05 + (hasTrait(s, 'romantisk') ? .04 : 0) - Math.abs(ageY(s) - ageY(o)) * .006, .04, .7);
}

// kandidater: vuxna singlar av motsatt kön i stan, och nya personer som skapas vid behov (flyttar hit först vid en dejt)
function hsCandidates(s) {
  const H = hs(), done = new Set(H.m.filter(m => m.sid === s.id).map(m => m.nid).concat((H.day[s.id] || {}).seen || []));
  const ok = o => o && o.id !== s.id && isAdult(o) && o.stage !== 'aldre' === (s.stage !== 'aldre') && romOk(s, o) && (!partnersOf(o).length || (typeof hsCheat === 'function' && hsCheat(o))) && !partnersOf(o).includes(s.id) && !done.has(o.id) && Math.abs(ageY(s) - ageY(o)) <= 15;
  const town = G.npcs.filter(n => ok(n) && !(n.parents || []).some(p => hh().some(h => h.id === p))).slice(0, 4);
  const pool = H.pool.filter(ok);
  while (town.length + pool.length < HS.deck && H.pool.length < 40) {
    const n = newSim({ stage: s.stage === 'aldre' ? 'aldre' : pick(['ung', 'vuxen']), role: 'npc', g: s.g === 'k' ? 'm' : 'k' }); delete n.x;
    n.age = rnd(STAGES[n.stage].days); n.hsNew = 1; if (chance(HS.fake)) n.hsFake = 1;
    H.pool.push(n); if (ok(n)) pool.push(n);
  }
  return [...town, ...pool].sort((a, b) => hsSeed(a.id, dayOf()) - hsSeed(b.id, dayOf())).slice(0, HS.deck);
}

// ---- appen ---------------------------------------------------------------------------------------------
function hsApp(tab) {
  const s = hsWho(); if (!s) { toast('Ingen i familjen är gammal nog för Hjärtsvep.', '💘'); return; }
  if (!isAdult(s)) { toast(`${s.name} är för ung för Hjärtsvep. Appen är för vuxna från 20 år.`, '💘'); return; }
  const H = hs(), P = H.reg[s.id]; UI.hsTab = tab || UI.hsTab || 'svep';
  if (!P) return hsRegister(s);
  const mine = H.m.filter(m => m.sid === s.id && !m.gone), tabs = [['svep', '💘 Svep'], ['match', `💬 Matchningar${mine.length ? ' (' + mine.length + ')' : ''}`], ['profil', '🙂 Profil']];
  let body = '';
  if (UI.hsTab === 'svep') {
    const D = H.day[s.id] = H.day[s.id] && H.day[s.id].d === dayOf() ? H.day[s.id] : { d: dayOf(), seen: [] };
    const o = hsCandidates(s)[0];
    body = !P.on ? '<p class="sub">Profilen är pausad. Ingen ser dig och du kan inte svepa.</p>'
      : D.seen.length >= HS.deck || !o ? '<div class="hs-empty"><b>Inga fler profiler idag</b><p class="sub">Nya personer dyker upp i morgon.</p></div>'
      : `<div class="hs-card" id="hs-card" data-o="${o.id}"><div class="hs-pic"><span class="rp" data-pid="${o.id}"></span></div><h3>${esc(o.name)}, ${ageY(o)}</h3>
        <p class="hs-bio">”${esc(hsPick(HS_BIOS, o.id, 'bio'))}”</p><div class="hs-int">${hsLikes(o).slice(0, 4).map(k => `<span class="chip ${P.int.includes(k) ? 'on' : ''}">${SX_TOP[k][1]} ${SX_TOP[k][0]}</span>`).join('')}</div>
        <small class="sub">${o.hsNew ? 'Ny i stan' : 'Bor i stan'} · ${D.seen.length + 1} av ${HS.deck} idag</small></div>
        <div class="row hs-btns"><button id="hs-no" class="ghost">✖ Nej</button><button id="hs-yes" class="primary">❤ Gilla</button></div>`;
  } else if (UI.hsTab === 'match') {
    body = mine.length ? `<div class="sxcts">${mine.map(m => { const o = hsPerson(m.nid); return o ? `<button class="sxct" data-m="${m.id}"><span class="rp" data-pid="${o.id}"></span><b>${esc(o.name)}, ${ageY(o)}</b><small>${esc(hsStatus(m))}</small></button>` : ''; }).join('')}</div>` : '<p class="sub">Inga matchningar än. Börja svepa!</p>';
  } else {
    body = `<p><b>${esc(s.name)}, ${ageY(s)}</b> · ${(HS_PICS.find(x => x.k === P.pic) || {}).e || ''} ${(HS_PICS.find(x => x.k === P.pic) || {}).n || ''}</p><p class="hs-bio">”${esc((HS_MY_BIOS[P.bio] || {}).t || '')}”</p>
      <div class="hs-int">${P.int.map(k => `<span class="chip">${SX_TOP[k][1]} ${SX_TOP[k][0]}</span>`).join('')}</div>
      <div class="row"><button id="hs-edit">✏️ Ändra profil</button><button id="hs-pause">${P.on ? '⏸️ Pausa' : '▶️ Visa igen'}</button><button id="hs-del" class="ghost">🗑️ Ta bort kontot</button></div>`;
  }
  modal(`<h2>💘 Hjärtsvep · ${esc(s.name)}</h2><div class="chips tabs">${tabs.map(([k, n]) => `<button data-hst="${k}" class="${UI.hsTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>${body}<div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-hst]').forEach(b => b.onclick = () => hsApp(b.dataset.hst));
  $$('#mbox .rp, .hs-card .rp, .sxcts .rp').forEach(el => { const o = hsPerson(+el.dataset.pid); if (o && !el.firstChild) el.appendChild(portrait(o, el.closest('.hs-card') ? 120 : 34)); });
  $$('[data-m]').forEach(b => b.onclick = () => hsChat(s, +b.dataset.m));
  const card = $('#hs-card');
  if (card) { const o = hsPerson(+card.dataset.o); $('#hs-no').onclick = () => hsSwipe(s, o, false); $('#hs-yes').onclick = () => hsSwipe(s, o, true); hsDrag(card, v => hsSwipe(s, o, v)); }
  const E = $('#hs-edit'); if (E) E.onclick = () => hsRegister(s);
  const Pa = $('#hs-pause'); if (Pa) Pa.onclick = () => { P.on = !P.on; hsApp(); };
  const Dl = $('#hs-del'); if (Dl) Dl.onclick = () => { delete H.reg[s.id]; H.m = H.m.filter(m => m.sid !== s.id); toast(`${s.name} tog bort sitt konto på Hjärtsvep.`, '🗑️', s); closeModal(); };
}
// svep med fingret: dra kortet åt höger eller vänster
function hsDrag(el, done) {
  let x0 = null;
  el.onpointerdown = e => { x0 = e.clientX; el.setPointerCapture(e.pointerId); };
  el.onpointermove = e => { if (x0 == null) return; const dx = e.clientX - x0; el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; };
  el.onpointerup = e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 80) done(dx > 0); else el.style.transform = ''; };
}
function hsStatus(m) {
  if (m.ghost) return '👻 Slutade svara'; if (m.end) return m.end;
  if (m.unread) return m.inv ? '💌 Vill träffa dig!' : '🔴 Nytt meddelande';
  return ['Ni har matchat! Skriv något', 'Ni chattar', 'Ni chattar', 'Dags att föreslå en träff?'][m.step] || 'Ni chattar';
}

// registrering: bild, bio och intressen
function hsRegister(s) {
  const H = hs(), P = H.reg[s.id] || { pic: HS_PICS[1].k, bio: 0, int: [], on: true, d0: dayOf() }, R0 = UI.hsReg = UI.hsReg && UI.hsReg.sid === s.id ? UI.hsReg : { sid: s.id, ...JSON.parse(JSON.stringify(P)) };
  modal(`<h2>💘 ${H.reg[s.id] ? 'Ändra profil' : 'Skapa konto på Hjärtsvep'}</h2><p class="sub">${esc(s.name)}, ${ageY(s)} år. En bra bild och en bra bio ger fler matchningar.</p>
    <h4>Profilbild</h4><div class="chips">${HS_PICS.map(x => `<button data-pic="${x.k}" class="${R0.pic === x.k ? 'on' : ''}">${x.e} ${esc(x.n)}</button>`).join('')}</div>
    <h4>Om mig</h4><div class="hs-bios">${HS_MY_BIOS.map((b, i) => `<button data-bio="${i}" class="${R0.bio === i ? 'on' : ''}">${esc(b.t)}</button>`).join('')}</div>
    <h4>Intressen (högst tre)</h4><div class="chips">${Object.entries(SX_TOP).map(([k, v]) => `<button data-int="${k}" class="${R0.int.includes(k) ? 'on' : ''}">${v[1]} ${v[0]}</button>`).join('')}</div>
    <div class="row end"><button id="hs-x" class="ghost">Avbryt</button><button id="hs-ok" class="primary">${H.reg[s.id] ? 'Spara' : 'Registrera'}</button></div>`);
  $$('[data-pic]').forEach(b => b.onclick = () => { R0.pic = b.dataset.pic; hsRegister(s); });
  $$('[data-bio]').forEach(b => b.onclick = () => { R0.bio = +b.dataset.bio; hsRegister(s); });
  $$('[data-int]').forEach(b => b.onclick = () => { const k = b.dataset.int, i = R0.int.indexOf(k); if (i >= 0) R0.int.splice(i, 1); else if (R0.int.length < 3) R0.int.push(k); hsRegister(s); });
  $('#hs-x').onclick = () => { UI.hsReg = null; H.reg[s.id] ? hsApp() : closeModal(); };
  $('#hs-ok').onclick = () => {
    const pa = partnersOf(s).map(sxP).find(Boolean);
    if (!H.reg[s.id] && pa && !R0.warned) { R0.warned = 1; modal(`<h2>⚠️ Är du säker?</h2><p>${esc(s.name)} är ju ihop med ${esc(pa.name)}. Att vara på en dejtingapp när man har en partner brukar sluta i drama: rykten, bråk och kanske ett uppbrott.</p><div class="row end"><button id="hs-x" class="ghost">Avbryt</button><button id="hs-ok" class="primary">Registrera ändå</button></div>`); $('#hs-x').onclick = () => { UI.hsReg = null; closeModal(); }; $('#hs-ok').onclick = () => hsRegisterSave(s, R0, P); return; }
    hsRegisterSave(s, R0, P);
  };
}
function hsRegisterSave(s, R0, P) {
  const H = hs(); {
    const first = !H.reg[s.id]; H.reg[s.id] = { pic: R0.pic, bio: R0.bio, int: R0.int.slice(), on: true, d0: P.d0 }; UI.hsReg = null;
    if (first) { toast(`${s.name} har skapat ett konto på Hjärtsvep. Lycka till!`, '💘', s); logEv(`${s.name} laddade ner Hjärtsvep.`); }
    UI.hsTab = 'svep'; hsApp();
  };
}

function hsSwipe(s, o, yes) {
  const H = hs(), D = H.day[s.id]; if (!o || !D) return;
  D.seen.push(o.id);
  if (yes && Math.random() < hsChance(s, o)) {
    H.m.push({ id: (H.nid = (H.nid || 0) + 1), sid: s.id, nid: o.id, d: dayOf(), step: 0, sc: 0, log: [] });
    sfx('wish'); toast(`Det är en match! ${s.name} och ${o.name} gillar varandra.`, '💘', s); notify(`Ny match på Hjärtsvep: ${o.name}`);
  }
  hsApp('svep');
}

// ---- chatten ---------------------------------------------------------------------------------------------
function hsChat(s, mid) {
  const H = hs(), m = H.m.find(x => x.id === mid), o = m && hsPerson(m.nid); if (!o) return hsApp('match');
  m.unread = 0;
  const key = HS.steps[m.step], opts = !m.ghost && !m.end && key ? [0, 1, 2].map(i => HS_CHAT[key][Math.floor(hsSeed(m.id * 7 + m.step, i) * HS_CHAT[key].length)]).filter((x, i, a) => a.indexOf(x) === i) : [];
  modal(`<h2>💬 ${esc(o.name)}, ${ageY(o)}</h2><div class="hs-chat">${m.log.map(([w, t]) => `<p class="${w ? 'me' : 'them'}">${esc(t)}</p>`).join('') || `<p class="sub">Ni matchade ${dateStr(m.d * 1440)}. Säg hej!</p>`}${m.ghost || m.end ? `<p class="sub">${esc(m.ghost || m.end)}</p>` : ''}</div>
    ${m.inv ? '<div class="row hs-btns"><button id="hs-inv-no" class="ghost">Nej tack</button><button id="hs-inv-ja" class="primary">Ja, gärna!</button></div>' : ''}<div class="hs-opts">${(m.inv ? [] : opts).map((x, i) => `<button data-rep="${HS_CHAT[key].indexOf(x)}">${esc(hsTxt(x.t, { namn: o.name }))}</button>`).join('')}</div>
    <div class="row end">${!m.ghost && !m.end ? '<button id="hs-unm" class="ghost">Ta bort matchningen</button>' : '<button id="hs-unm" class="ghost">Ta bort</button>'}<button id="ok" class="primary">Tillbaka</button></div>`);
  $('#ok').onclick = () => hsApp('match');
  $('#hs-unm').onclick = () => { m.gone = 1; hsApp('match'); };
  $$('[data-rep]').forEach(b => b.onclick = () => hsSay(s, m, o, HS_CHAT[key][+b.dataset.rep]));
  const iy = $('#hs-inv-ja'), inn = $('#hs-inv-no');
  if (iy) iy.onclick = () => { m.inv = 0; m.log.push([1, 'Ja, gärna!']); m.step = 3; m.sc = Math.max(m.sc, 2); hsAskYes(s, m, o); };
  if (inn) inn.onclick = () => { m.inv = 0; m.log.push([1, 'Nej tack, inte just nu.']); m.sc -= 1; hsChat(s, m.id); };
}
function hsSay(s, m, o, R) {
  m.log.push([1, hsTxt(R.t, { namn: o.name })]); m.sc += R.q;
  const good = R.q + (s.skills.charm || 0) * .1 + (Math.random() - .5) > 0;
  if (Math.random() < HS.ghost + (R.q < 0 ? .18 : 0) + (m.sc < -1 ? .15 : 0)) { m.ghost = hsTxt(pick(HS_GHOST), { namn: o.name }); sxMood(s, 'sx_nej_dejt'); return hsChat(s, m.id); }
  m.log.push([0, R.svar[good ? 0 : 1]]);
  if (HS.steps[m.step] === 'ask') return hsAsk(s, m, o);
  m.step++; hsChat(s, m.id);
}
// förslaget att ses: ja ger ett dejtval, och fejkprofiler och uteblivna dejter avslöjas först här
function hsAsk(s, m, o) {
  const p = clamp(.35 + m.sc * .1 + (s.skills.charm || 0) * .02 + hsQual(s) * .03, .08, .92);
  if (Math.random() >= p) { m.end = `${o.name} vill inte ses just nu.`; sxMood(s, 'sx_nej_dejt'); return hsChat(s, m.id); }
  m.log.push([0, 'Gärna! Vad vill du hitta på?']); hsAskYes(s, m, o);
}
function hsAskYes(s, m, o) {
  const rows = Object.entries(SX_DATES).filter(([, P]) => !(P.ok && !P.ok())).map(([k, P]) => `<button class="cplace ${G.money < P.cost ? 'dis' : ''}" data-dt="${k}" ${G.money < P.cost ? 'disabled' : ''}><span>${P.e}</span><b>${P.n}</b><small>${P.cost ? P.cost + ' kr' : 'Gratis'}</small></button>`).join('');
  modal(`<h2>🌹 ${esc(o.name)} sa ja!</h2><p class="sub">Var ska ni ses?</p><div class="cplaces">${rows}</div><div class="row end"><button id="ok" class="ghost">Inte nu</button></div>`);
  $('#ok').onclick = () => { m.step = 3; hsChat(s, m.id); };
  $$('[data-dt]').forEach(b => b.onclick = () => { closeModal(); hsMeet(s, m, o, b.dataset.dt); });
}
function hsMeet(s, m, o, place) {
  const H = hs(), P = SX_DATES[place];
  m.end = `Ni bestämde att ses: ${P.n.toLowerCase()}.`;
  if (o.hsFake) { H.wait.push({ k: 'fake', at: G.t + 90, sid: s.id, nid: o.id, place }); toast(`${s.name} ska träffa ${o.name}: ${P.n.toLowerCase()}.`, P.e, s); return; }
  if (chance(HS.noshow)) { H.wait.push({ k: 'noshow', at: G.t + 120, sid: s.id, nid: o.id, place }); toast(`${s.name} ska träffa ${o.name}: ${P.n.toLowerCase()}.`, P.e, s); return; }
  if (o.hsNew) { H.pool = H.pool.filter(x => x.id !== o.id); delete o.hsNew; G.npcs.push(o); news('📦', `${o.name} ${o.sur} har nyss flyttat till stan.`); }
  const r = rel(s, o); r.met = 1; r.r = clamp(Math.max(r.r || 0, 25) + Math.max(0, m.sc) * 3, 0, 100); r.f = clamp((r.f || 0) + 10, -100, 100); r.hs = 1;
  sxDateGo(s, o, place);
  if (partnersOf(o).length && typeof hsReveal === 'function' && chance(.55)) H.wait.push({ k: 'reveal', at: G.t + 60 + rnd(40), sid: s.id, nid: o.id });
}
// väntande händelser: fejkprofil och utebliven dejt
function hsTick() {
  const H = G.hs; if (!H || !H.wait || !H.wait.length) return;
  for (const w of H.wait.filter(w => G.t >= w.at)) {
    const s = simById(w.sid), o = hsPerson(w.nid); H.wait.splice(H.wait.indexOf(w), 1); if (!s || !o) continue;
    if (w.k === 'reveal') { if (typeof hsReveal === 'function') hsReveal(s, o); continue; }
    const P = SX_DATES[w.place] || {}; spend(Math.round((P.cost || 0) / 2), false);
    if (w.k === 'fake') { toast(hsTxt(pick(HS_CATFISH), { namn: o.name }), '🎣', s); logEv(`${s.name} blev lurad av en fejkprofil på Hjärtsvep.`); sxMood(s, 'sx_dejt_stel'); H.pool = H.pool.filter(x => x.id !== o.id); }
    else { toast(hsTxt(pick(HS_NOSHOW), { namn: o.name }), '⌛', s); sxMood(s, 'sx_nej_dejt'); }
    const m = H.m.find(x => x.sid === s.id && x.nid === o.id); if (m) m.end = w.k === 'fake' ? 'Profilen var fejk.' : `${o.name} dök aldrig upp.`;
  }
}
const r0Caught = (s, pa) => { const r = G.rels[relKey(s.id, pa.id)]; return r && r.hsCaught != null && dayOf() - r.hsCaught < 3; };   // högst en upptäckt var tredje dag
// en gång per dag: en partner kan hitta appen i mobilen
function hsNewDay() {
  const H = G.hs; if (!H) return;
  for (const id in H.reg) {
    const s = simById(+id), P = H.reg[id]; if (!s || !P.on) continue;
    const pid = partnersOf(s).find(p => !H.m.some(m => m.sid === s.id && m.nid === p && !m.gone)); if (pid == null || !chance(HS.caught)) continue;
    const pa = sxP(pid); if (!pa) continue;
    if (r0Caught(s, pa)) continue;
    const r = rel(s, pa); r.r = clamp(r.r - 25, 0, 100); r.f = clamp(r.f - 15, -100, 100); r.hsCaught = dayOf();
    toast(hsTxt(pick(HS_CAUGHT), { namn: s.name, partner: pa.name }), '📱', s); logEv(`${pa.name} hittade Hjärtsvep i ${s.name}s mobil.`); sxMood(s, 'sx_dejt_stel');
    if (pa.role === 'hh') addMood(pa, 'sorg');
    if (typeof hsConfront === 'function') hsConfront(s, pa, 'mobil');
  }
}
{ const _a = aging; aging = function () { _a.apply(this, arguments); hsTick(); }; }
{ const _n = newDay; newDay = function () { _n.apply(this, arguments); hsNewDay(); }; }

TEL_IC.hjartsvep = '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M9 11.5l2 2 4-4"/>';
TEL_APPS.push({ id: 'hjartsvep', n: 'Hjärtsvep', c: '#e8457a', open: () => hsApp() });
