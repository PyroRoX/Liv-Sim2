/* Liv_Sim 2 – att hyra en lägenhet på riktigt: ansökan, hyra med autogiro, hyresvärdens möbler och uppsägning.
   - Ansökan: familjen söker en ledig lägenhet i Mäklaren (fliken Hyra). Hyresvärden väljer bland de sökande efter
     två dagar. Inkomsten, ryktet i stan, betalningsanmärkningar och grannarna påverkar chansen. Den som står i kö
     efter en avhysning får lägenheten som reserveras direkt, som förut.
   - Hyran dras med autogiro varje vecka. Räcker inte pengarna: påminnelse, varning och till sist uppsägning
     (samma kedja som för alla räkningar, i hyresvärdens namn).
   - Grundmöblerna i lägenheten är hyresvärdens: de går att flytta men inte sälja, och de stannar när familjen flyttar.
     Familjens egna möbler följer med.
   - Uppsägning: två veckors uppsägningstid. Flyttar familjen innan dess kommer en slutfaktura på hyran för resten av tiden.
     Har familjen inte flyttat när tiden är slut får de bo tillfälligt hos en vän eller på härbärget och står i kö.
   Sparas i G.gv: app { id, day, rivals }, won { id, until }, notice { end, warned }. Möblerna: o.gvBas. */
'use strict';

Object.assign(GV_HYRA, {
  svar: 2,       // dagar tills hyresvärden svarar på en ansökan
  svarTid: 3,    // dagar att skriva kontrakt när man har fått lägenheten
  upps: 14       // uppsägningstid i dagar
});
RAK.once.gvslut = { n: 'Hyra under uppsägningstiden', e: '🏢', from: GV_HYRA.from, days: 7 };

// ---- vem får lägenheten? --------------------------------------------------------------------------------------
const gvInc = () => hh().filter(isAdult).reduce((a, s) => a + ((typeof lanWeekPay === 'function' && lanWeekPay(s)) || (s.akassa ? s.akassa.amt * 7 : 0)), 0);
function gvScore(A) {
  const S = gvS(), rent = gvRentOf(A), inc = gvInc(), rep = typeof spar === 'function' ? spar().rep || 0 : 0, why = [];
  let sc = .5;
  const r = inc / rent;
  if (r >= 3) { sc += .25; why.push(['💼', 'Inkomsten räcker gott till hyran', 1]); }
  else if (r >= 1.5) { sc += .1; why.push(['💼', 'Inkomsten räcker till hyran', 1]); }
  else if (inc > 0) { sc -= .05; why.push(['💼', 'Låg inkomst jämfört med hyran', -1]); }
  else { sc -= .1; why.push(['💼', 'Ingen inkomst just nu', -1]); }
  if (rep >= 30) { sc += .15; why.push(['🌟', 'Gott rykte i stan', 1]); }
  else if (rep >= 10) { sc += .07; why.push(['🙂', 'Bra rykte i stan', 1]); }
  else if (rep <= -30) { sc -= .15; why.push(['🤨', 'Dåligt rykte i stan', -1]); }
  if (typeof rakAnmOn === 'function' && rakAnmOn()) { sc -= .12; why.push(['📕', 'Betalningsanmärkning (här går det ändå, men det märks)', -1]); }
  const rel = gvFolkAll().map(P => gvRel(P.n)), fr = rel.filter(v => v >= 35).length, fo = rel.filter(v => v <= -20).length;
  if (fr) { sc += .05 * Math.min(3, fr); why.push(['💚', fr === 1 ? 'En granne går i god för er' : `${fr} grannar går i god för er`, 1]); }
  if (fo) { sc -= .07 * Math.min(3, fo); why.push(['😠', fo === 1 ? 'En ovän bor i huset' : `${fo} ovänner bor i huset`, -1]); }
  if (S.queue || S.tmp) { sc += .3; why.push(['🏠', 'Ni står i kö hos hyresvärden', 1]); }
  return { sc: clamp(sc, .05, 1.3), why };
}
// de andra som söker samma lägenhet (fasta för lägenheten och dagen)
function gvRivals(A, day) {
  const used = new Set(Object.values(gvS().occ).filter(Boolean).map(o => o.n).concat(G.name)), pool = GV_NYA.filter(x => !used.has(x)), out = [];
  const n = 1 + Math.floor(hash(day * 13 + A.lnr, 5) * 3);
  for (let i = 0; i < n && pool.length; i++) { const k = Math.floor(hash(day * 7 + A.lnr + i * 31, 9) * pool.length); out.push({ n: pool.splice(k, 1)[0], sc: +(.25 + hash(day * 3 + A.lnr + i * 17, 11) * .35).toFixed(2) }); }
  return out;
}
function gvChance(A, day) { const me = gvScore(A).sc, tot = me + gvRivals(A, day).reduce((a, r) => a + r.sc, 0); return clamp(me / tot, .05, .95); }
const gvChWord = c => c >= .6 ? 'Hög chans' : c >= .35 ? 'Medel chans' : 'Låg chans';
const gvMayRent = id => { const S = gvS(); return !!S.own || S.offer === id || (S.won && S.won.id === id && dayOf() <= S.won.until); };

function gvApply(id) {
  const S = gvS(), A = gvApt(id); if (!A || S.occ[id] || S.apt) return false;
  S.app = { id, day: dayOf(), rivals: gvRivals(A, dayOf()), ch: +gvChance(A, dayOf()).toFixed(2) };
  if (S.won && S.won.id !== id) S.won = null;
  logEv(`Familjen ${G.name} sökte lägenhet ${A.lnr} på Granvägen 4.`);
  toast(`Ansökan om lgh ${A.lnr} är skickad. Svar från ${GV_HYRA.from} om ${GV_HYRA.svar} dagar.`, '📨');
  return true;
}
// hyresvärden väljer (på morgonen)
function gvAppDay() {
  const S = gvS(), d = dayOf();
  if (S.won && (d > S.won.until || S.occ[S.won.id])) {
    const A = gvApt(S.won.id), R0 = (S.app && S.app.rivals && S.app.rivals[0]) || null;
    if (A && !S.occ[A.id] && !S.apt) S.occ[A.id] = { n: R0 ? R0.n : pick(GV_NYA), typ: pick(Object.keys(GV_INREDNING)) };
    if (A) toast(`Ni skrev aldrig kontrakt på lgh ${A.lnr}, så den gick till nästa sökande.`, '📭');
    S.won = null; S.app = null; gvDirty();
  }
  const P = S.app; if (!P || S.apt) return;
  const A = gvApt(P.id);
  if (!A) { S.app = null; return; }
  if (S.occ[A.id]) { S.app = null; rakLetter({ id: 0, from: GV_HYRA.from }, 'gvNej', { lnr: A.lnr, who: S.occ[A.id].n, why: 'Lägenheten hann hyras ut innan vi gick igenom ansökningarna.', from: GV_HYRA.from }); return; }
  if (d < P.day + GV_HYRA.svar) return;
  const ok = hash(P.day * 31 + A.lnr, 4711 + (G.name || '').length) < P.ch;
  if (ok) {
    S.won = { id: A.id, until: d + GV_HYRA.svarTid }; S.app = null;
    rakLetter({ id: 0, from: GV_HYRA.from }, 'gvJa', { lnr: A.lnr, ent: A.ent, fl: gvFloorN(A), rent: gvRentOf(A), n: P.rivals.length, until: rakDayStr(S.won.until), from: GV_HYRA.from });
    for (const s of hh().filter(isAdult)) addMood(s, 'gv_fick');
  } else {
    const R0 = P.rivals.slice().sort((a, b) => b.sc - a.sc)[0], neg = gvScore(A).why.filter(w => w[2] < 0).map(w => w[1].toLowerCase());
    S.occ[A.id] = { n: R0 ? R0.n : pick(GV_NYA), typ: pick(Object.keys(GV_INREDNING)) }; S.app = null; gvDirty();
    rakLetter({ id: 0, from: GV_HYRA.from }, 'gvNej', { lnr: A.lnr, who: S.occ[A.id].n, why: neg.length ? `Det som vägde mot er: ${neg.join(', ')}.` : 'Det var många sökande och en annan sökande passade bättre den här gången.', from: GV_HYRA.from });
  }
}

// ---- hyresvärdens möbler: stannar i lägenheten och går inte att sälja ----------------------------------------------
function gvTagBas() { for (const o of G.objs) o.gvBas = 1; gvS().basTag = 1; }
function gvStripBas() {
  const A = gvMine(); if (!A || !G.objs) return 0;
  let L = G.objs.filter(o => o.gvBas);
  // gamla sparfiler (möblerna är inte märkta): grundmöblerna efter sort, bara första gången
  if (!L.length && !gvS().basTag) { const want = {}; for (const [t] of gvAptDef(A).objs) want[t] = (want[t] || 0) + 1; L = G.objs.filter(o => want[o.t] > 0 && want[o.t]--); }
  gvS().basTag = 1;
  for (const o of L) removeObj(o);
  return L.length;
}
{
  const _gm = gvMove;
  gvMove = function (k) { const r = _gm.apply(this, arguments); if (k === 'gv' || k === 'gvtmp') gvTagBas(); return r; };
  // härbärgets och vännens möbler stannar också
  const _mh = moveHouse;
  moveHouse = function () { if (G && G.gv && G.gv.apt) gvStripBas(); else if (G && G.gv && G.gv.tmp) for (const o of G.objs.filter(o => o.gvBas)) removeObj(o); return _mh.apply(this, arguments); };
  const _lv = lotValue;
  lotValue = function () { return gvOn() ? G.objs.reduce((a, o) => a + (o.gvBas ? 0 : OBJ[o.t].pr || 0), 0) : _lv.apply(this, arguments); };
  const _fv = furnValue;
  furnValue = function (plants) { if (!gvOn()) return _fv.apply(this, arguments); const all = G.objs; G.objs = all.filter(o => !o.gvBas); try { return _fv.apply(this, arguments); } finally { G.objs = all; } };
  const _sm = sellMoving;
  sellMoving = function () { const o = UI.buy.move; if (o && o.gvBas) { toast(`${OBJ[o.t].n} tillhör hyresvärden. Den går att flytta men inte att sälja.`, '🔑'); return; } return _sm.apply(this, arguments); };
}

// ---- kontrakt, autogiro och hyresvärdens namn i breven ----------------------------------------------------------------
{
  const _gr = gvRent;
  gvRent = function (id) {
    const ok = _gr.apply(this, arguments); if (!ok) return ok;
    const S = gvS(); S.app = null; S.won = null; S.notice = null;
    rak().auto.hyra = true;
    return ok;
  };
  const _en = evictNow;
  evictNow = function () {
    const was = G.gv && G.gv.apt, wasT = G.gv && G.gv.tmp, r = _en.apply(this, arguments);
    if (G.gv && G.gv.apt && G.gv.apt !== was) { gvTagBas(); rak().auto.hyra = true; G.gv.notice = null; }
    else if (G.gv && G.gv.tmp && !wasT) gvTagBas();
    return r;
  };
  // varning, uppsägning och "skulden är betald" kommer från den man hyr av
  const E = RAK.evict, from0 = E.from;
  Object.defineProperty(E, 'from', { get: () => G && G.gv && G.gv.apt ? GV_HYRA.from : from0, configurable: true });
  for (const k of ['evWarn', 'evUpps', 'evStop']) { const f = RAK.letters[k]; RAK.letters[k] = (b, o) => { const L = f(b, o); L.body = L.body.split(from0).join(o.from || from0); return L; }; }
  const _kt = RAK.letters.gvKontrakt;
  RAK.letters.gvKontrakt = (b, o) => { const L = _kt(b, o); L.body = L.body.replace('Den kommer som en räkning i Banken.', 'Den dras automatiskt med autogiro varje vecka (det går att stänga av i Banken under Räkningar). Räcker inte pengarna kommer först en påminnelse, sedan en varning och till sist en uppsägning.').replace('\n\nTvättstugan', `\n\nMöblerna som står i lägenheten (säng, soffa, bord, stolar, garderob och köket) är våra. Ni får flytta dem, men de stannar kvar när ni flyttar. Väggar och planlösning får inte ändras.\n\nUppsägningstiden är ${GV_HYRA.upps / 7} veckor.\n\nTvättstugan`); return L; };
}

// ---- uppsägning --------------------------------------------------------------------------------------------------
function gvNotice() {
  const S = gvS(), A = gvMine(); if (!A || S.notice) return;
  S.notice = { end: dayOf() + GV_HYRA.upps };
  rakLetter({ id: 0, from: GV_HYRA.from }, 'gvUpps', { lnr: A.lnr, end: rakDayStr(S.notice.end), from: GV_HYRA.from });
  logEv(`Familjen ${G.name} sade upp lägenhet ${A.lnr} på Granvägen 4.`);
}
function gvNoticeUndo() { const S = gvS(); if (!S.notice) return; S.notice = null; toast('Uppsägningen är ångrad. Ni bor kvar.', '🔑'); }
function gvNoticeDay() {
  const S = gvS(), A = gvMine(), N = S.notice, d = dayOf(); if (!N) return;
  if (!A) { S.notice = null; return; }
  if (!N.warned && d >= N.end - 3) { N.warned = 1; rakLetter({ id: 0, from: GV_HYRA.from }, 'gvFlytt', { lnr: A.lnr, end: rakDayStr(N.end), from: GV_HYRA.from }); }
  if (d < N.end) return;
  // tiden är slut: familjen har inte flyttat
  const F = gvFriend(), dep = S.dep || 0;
  gvStripBas();
  gvTmpK = F ? 'van' : 'harbarge'; gvMove('gvtmp', true);
  S.occ[A.id] = ''; Object.assign(S, { apt: null, dep: 0, tmp: gvTmpK, friend: F ? (F.sur ? F.name + ' ' + F.sur : F.name) : null, queue: { since: d }, offer: null, notice: null, ev: 0 }); gvTmpK = null;
  if (dep) earn(dep);
  for (const s of hh()) addMood(s, 'gv_tillf');
  gvDirty();
  rakLetter({ id: 0, from: GV_HYRA.from }, 'gvUt', { lnr: A.lnr, where: S.tmp === 'van' ? `hos ${S.friend}` : `på ${GV_HYRA.harbN}`, dep, from: GV_HYRA.from });
  logEv(`Uppsägningstiden för lägenhet ${A.lnr} tog slut. Familjen bor tillfälligt ${S.tmp === 'van' ? 'hos ' + S.friend : 'på härbärget'}.`);
}
// flyttar familjen innan uppsägningstiden är slut betalar de hyran för resten av tiden
{
  const _gl = gvLeave;
  gvLeave = function (evicted) {
    const S = gvS(), A = gvMine(), d = dayOf();
    if (!evicted && A && !S.own) {
      const left = S.notice ? Math.max(0, S.notice.end - d) : GV_HYRA.upps, amt = Math.round(gvRentOf(A) * left / 7);
      if (amt > 0) queueMicrotask(() => { rakAdd('gvslut', amt, { from: GV_HYRA.from, quiet: 1 }); rakLetter({ id: 0, from: GV_HYRA.from }, 'gvSlut', { lnr: A.lnr, days: left, amt, from: GV_HYRA.from, had: !!S.notice }); });
    }
    S.notice = null;
    return _gl.apply(this, arguments);
  };
  const _gd = gvDay;
  gvDay = function () { _gd.apply(this, arguments); try { gvAppDay(); gvNoticeDay(); } catch (e) { console.warn(e); } };
}

Object.assign(RAK.letters, {
  gvJa: (b, o) => ({ typ: 'brev', subj: `Ni har fått lägenhet ${o.lnr}!`, body: `Hej!\n\nTack för er ansökan. Vi hade ${o.n + 1} sökande till lägenhet ${o.lnr} i trapphus 4${o.ent}, ${o.fl}, och vi har valt er!\n\nHyran är ${kr(o.rent)} i veckan med el och vatten. Skriv kontrakt i Mäklaren under fliken Hyra senast ${o.until}, annars går lägenheten till nästa sökande.\n\nVänliga hälsningar\n${o.from}` }),
  gvNej: (b, o) => ({ typ: 'brev', subj: `Svar på er ansökan om lgh ${o.lnr}`, body: `Hej!\n\nTack för er ansökan om lägenhet ${o.lnr}. Tyvärr har vi valt en annan sökande (${o.who}).\n\n${o.why}\n\nNi är välkomna att söka igen när en annan lägenhet blir ledig.\n\nVänliga hälsningar\n${o.from}` }),
  gvUpps: (b, o) => ({ typ: 'brev', subj: `Bekräftelse: uppsägning av lgh ${o.lnr}`, body: `Hej!\n\nVi har tagit emot er uppsägning av lägenhet ${o.lnr}. Uppsägningstiden är ${GV_HYRA.upps / 7} veckor, och sista dagen är ${o.end}.\n\nHyran dras som vanligt tills dess. Flyttar ni tidigare betalar ni ändå hyran för resten av uppsägningstiden. Vill ni bo kvar kan ni ångra uppsägningen i Mäklaren under fliken Hyra.\n\nVänliga hälsningar\n${o.from}` }),
  gvFlytt: (b, o) => ({ typ: 'brev', subj: `Snart dags att flytta från lgh ${o.lnr}`, body: `Hej!\n\nPåminnelse: uppsägningstiden för lägenhet ${o.lnr} tar slut ${o.end}. Då ska lägenheten vara tom.\n\nHar ni inget nytt boende kan ni ångra uppsägningen i Mäklaren under fliken Hyra.\n\nVänliga hälsningar\n${o.from}` }),
  gvUt: (b, o) => ({ typ: 'brev', subj: `Lägenhet ${o.lnr} är återlämnad`, body: `Hej!\n\nUppsägningstiden är slut och lägenhet ${o.lnr} är återlämnad. Ni hade inget nytt boende, så ni bor tillfälligt ${o.where}. Era möbler finns i förrådet.${o.dep ? `\n\nDepositionen på ${kr(o.dep)} är återbetald.` : ''}\n\nNi står i vår kö och får ett brev när en lägenhet blir ledig.\n\nVänliga hälsningar\n${o.from}` }),
  gvSlut: (b, o) => ({ typ: 'brev', subj: `Slutfaktura för lgh ${o.lnr}`, body: `Hej!\n\nNi har flyttat från lägenhet ${o.lnr}. ${o.had ? `Uppsägningstiden hade ${o.days} dagar kvar` : `Ni sade inte upp lägenheten i förväg, så uppsägningstiden på ${GV_HYRA.upps / 7} veckor räknas från flyttdagen`}, och hyran för den tiden är ${kr(o.amt)}. Fakturan finns i Banken under Räkningar.\n\nTack för tiden hos oss!\n\nVänliga hälsningar\n${o.from}` })
});
Object.assign(MOODLETS, { gv_fick: { n: 'Fick lägenheten!', v: 16, emo: 'glad', dur: 1440 } });

// ---- Mäklaren: fliken Hyra --------------------------------------------------------------------------------------------
gvCard = function (A) {
  const S = gvS(), dep = gvDep(A), res = S.offer === A.id, won = S.won && S.won.id === A.id, app = S.app && S.app.id === A.id;
  const tag = res ? '<i class="bo-tag lead">Reserverad åt er</i>' : won ? '<i class="bo-tag lead">Ni fick den!</i>' : app ? '<i class="bo-tag">Ansökt</i>' : '';
  const st = res ? '' : won ? `<small class="gv-st ok">🎉 Hyresvärden valde er. Skriv kontrakt senast ${rakDayStr(S.won.until)}.</small>` : app ? `<small class="gv-st">📨 Svar ${rakDayStr(S.app.day + GV_HYRA.svar)} · ${S.app.rivals.length} andra har sökt · ${gvChWord(S.app.ch)}</small>` : '';
  const btn = S.apt ? `<button disabled title="Ni bor redan här">🔑 Hyr</button>` : res || won ? `<button data-gv="hyr" data-a="${A.id}" class="primary">🔑 Skriv kontrakt</button>` : app ? `<button data-gva="drop" data-a="${A.id}">Ta tillbaka</button>` : `<button data-gva="ans" data-a="${A.id}" class="primary">📨 Ansök</button>`;
  return `<div class="bo-card own"><img src="${gvPlanUrl(A, 14)}" alt="Planlösning" style="object-fit:contain;background:#eef1f5"><div><b>🏢 Lgh ${A.lnr} · 1 rum och kök ${tag}</b>
    <small>${gvAptFacts(A)}</small><span class="bo-pr">Hyra <b>${kr(gvRentOf(A))}/vecka</b></span><small>El och vatten ingår · ${dep ? `deposition ${kr(dep)}` : 'ingen deposition'}</small>${st}
    <div class="bo-acts"><button data-gv="visa" data-a="${A.id}">👁️ Visa</button>${btn}</div></div></div>`;
};
{
  const _gt = gvTab;
  gvTab = function () {
    let h = _gt.apply(this, arguments);
    const S = gvS(), A = gvMine();
    if (A) {
      const box = S.notice ? `<div class="gv-notice warn">📦 <b>Uppsagd.</b> Sista dagen är ${rakDayStr(S.notice.end)}. Hyran dras tills dess, och har ni inget nytt boende då bor ni tillfälligt hos en vän eller på härbärget.<div class="bo-acts"><button data-gva="undo">↩ Ångra uppsägningen</button></div></div>`
        : `<div class="gv-notice">📝 Hyran dras med autogiro${rak().auto.hyra ? '' : ' (avstängt just nu)'}. Uppsägningstiden är ${GV_HYRA.upps / 7} veckor. Möblerna ni har köpt följer med när ni flyttar, hyresvärdens stannar.<div class="bo-acts"><button data-gva="upps">Säga upp lägenheten</button></div></div>`;
      h = h.replace('<h4>Lediga lägenheter', box + '<h4>Lediga lägenheter');
    } else if (!S.queue && !S.tmp) h = h.replace('<h4>Lediga lägenheter', `<p class="sub">📨 Lägenheterna söker man. Hyresvärden väljer bland de sökande efter ${GV_HYRA.svar} dagar, och inkomst, rykte och grannar påverkar chansen.</p><h4>Lediga lägenheter`);
    return h;
  };
  // Hyr i Visa: bara när man har fått lägenheten, annars Ansök
  const _gs = gvShow;
  gvShow = function (id) {
    _gs.apply(this, arguments);
    const b = $('#gv-hyr'), S = gvS(); if (!b || gvMayRent(id)) { if (b) b.textContent = '🔑 Skriv kontrakt'; return; }
    if (S.app && S.app.id === id) { b.textContent = '📨 Ansökt'; b.disabled = true; return; }
    b.textContent = '📨 Ansök'; b.onclick = () => gvApplyAsk(id);
  };
  const _ga = gvAsk;
  gvAsk = function (id) { return gvMayRent(id) ? _ga.apply(this, arguments) : gvApplyAsk(id); };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gva]'); if (!b) return;
    const k = b.dataset.gva, id = b.dataset.a;
    if (k === 'ans') gvApplyAsk(id);
    else if (k === 'drop') { gvS().app = null; toast('Ansökan är tillbakatagen.', '📨'); mkModal('hyra'); }
    else if (k === 'upps') gvNoticeAsk();
    else if (k === 'undo') { gvNoticeUndo(); mkModal('hyra'); }
  });
}
function gvApplyAsk(id) {
  const A = gvApt(id), S = gvS(), d = dayOf(), Sc = gvScore(A), R = gvRivals(A, d), ch = gvChance(A, d);
  const row = (e, t, v) => `<div><span>${e} ${esc(t)}</span><b class="${v > 0 ? 'gv-plus' : 'gv-minus'}">${v > 0 ? '+' : '−'}</b></div>`;
  modal(`<h2>📨 Söka lgh ${A.lnr}</h2><p class="sub">${gvAptFacts(A)} · 1 rum och kök · hyra ${kr(gvRentOf(A))}/vecka. ${R.length} ${R.length === 1 ? 'annan har' : 'andra har'} också sökt. Hyresvärden väljer om ${GV_HYRA.svar} dagar.</p>
    <h4>Det här tittar hyresvärden på</h4><div class="tsum">${Sc.why.map(([e, t, v]) => row(e, t, v)).join('')}<div class="tot"><span>Er chans</span><b>${gvChWord(ch)} (${Math.round(ch * 100)} %)</b></div></div>
    ${S.app && S.app.id !== id ? `<p class="sub warn">Ni har redan sökt lgh ${gvApt(S.app.id).lnr}. Den ansökan tas tillbaka.</p>` : ''}
    <div class="row end"><button id="gv-no">Avbryt</button><button id="gv-yes" class="primary">Skicka ansökan</button></div>`, 'bo-modal');
  $('#gv-no').onclick = () => mkModal('hyra');
  $('#gv-yes').onclick = () => { gvApply(id); mkModal('hyra'); };
}
function gvNoticeAsk() {
  const A = gvMine(); if (!A) return;
  const left = GV_HYRA.upps;
  modal(`<h2>📦 Säga upp lgh ${A.lnr}?</h2><p class="sub">Uppsägningstiden är ${left / 7} veckor, till ${rakDayStr(dayOf() + left)}. Hyran (${kr(gvRentOf(A))}/vecka) dras som vanligt tills dess.</p>
    <div class="tsum"><div><span>🏡 Köper ni ett hus och flyttar innan dess</span><b>hyran för resten av tiden</b></div><div><span>🛋️ Era egna möbler</span><b>följer med</b></div><div><span>🔑 Hyresvärdens möbler</span><b>stannar</b></div><div><span>⏳ Inget nytt boende när tiden är slut</span><b>tillfälligt boende</b></div></div>
    <div class="row end"><button id="gv-no">Avbryt</button><button id="gv-yes" class="primary">Säga upp</button></div>`, 'bo-modal');
  $('#gv-no').onclick = () => mkModal('hyra');
  $('#gv-yes').onclick = () => { gvNotice(); mkModal('hyra'); };
}
