/* Liv_Sim 2 – Hjärtsvep del 2: matchningar som skriver själva, NPC:er som är på appen fast de har en partner,
   och drama när någon i ett förhållande använder appen (rykten, konfrontation, avslöjad på dejten, groll och skilsmässa).
   Texterna ligger i hjartsvepdata.js. Bygger på hjartsvep.js (G.hs). */
'use strict';

// NPC som är på appen fast den har en partner: oärlig och i ett svagt förhållande, ca 1 av 10 profiler
function hsCheat(n) {
  const pid = partnersOf(n)[0]; if (pid == null || n.role !== 'npc') return false;
  const r = G.rels[relKey(n.id, pid)] || {}, ar = n.pers ? n.pers.arlig : (hasTrait(n, 'slarvig') ? 25 : 55);
  return ar < 40 && (r.r || 0) < 65 && hsSeed(n.id, Math.floor(dayOf() / 7)) < .55;
}

// ---- matchningar som hör av sig -------------------------------------------------------------------------
function hsMsgDay() {
  const H = G.hs; if (!H) return;
  for (const m of H.m) {
    if (m.gone || m.ghost || m.end || m.inv || (m.lt != null && dayOf() - m.lt < 1)) continue;
    const s = simById(m.sid), o = hsPerson(m.nid), P = s && H.reg[s.id]; if (!o || !P || !P.on) continue;
    const invite = m.step >= 2 && m.sc >= 0 && chance(.3);
    if (!invite && !chance(.3)) continue;
    m.log.push([0, hsTxt(pick(invite ? HS_INVITE : HS_NUDGE), { namn: s.name })]); m.unread = 1; m.lt = dayOf();
    if (invite) m.inv = 1;
    notify(`Hjärtsvep: ${o.name} har skrivit till ${s.name}`);
  }
}
const hsUnread = () => G && G.hs ? G.hs.m.filter(m => m.unread && !m.gone).length : 0;
{ const _an = telAppN; telAppN = function (id) { return id === 'hjartsvep' ? hsUnread() : _an.apply(this, arguments); }; }

// ---- drama: rykten i kvarteret -----------------------------------------------------------------------------
function hsRumorDay() {
  const H = G.hs; if (!H) return;
  for (const id in H.reg) {
    const s = simById(+id), P = H.reg[id]; if (!s || !P.on) continue;
    const pa = partnersOf(s).map(sxP).find(Boolean); if (!pa || !chance(.18)) continue;
    news('🗣️', hsTxt(pick(HS_RUMOR), { namn: s.name, partner: pa.name }));
    if (typeof repAdd === 'function') repAdd(-3, `${s.name} syns på Hjärtsvep fast hen är upptagen`);
    if (chance(.5)) sxPend().pend.push({ k: 'hs_skvaller', at: G.t + 240 + rnd(900), sid: s.id, pid: pa.id });
  }
}
// skvaller som når partnern leder till en konfrontation
function hsPendTick() {
  if (!G.sx || !G.sx.pend) return;
  for (const p of G.sx.pend.filter(p => p.k === 'hs_skvaller' && p.at <= G.t)) {
    G.sx.pend.splice(G.sx.pend.indexOf(p), 1);
    const s = simById(p.sid), pa = sxP(p.pid); if (s && pa && partnersOf(s).includes(pa.id)) hsConfront(s, pa, 'skvaller');
  }
}

// ---- konfrontationen ---------------------------------------------------------------------------------------
function hsConfront(s, pa, how) {
  const r = rel(s, pa); r.hsCaught = dayOf();
  if (s.hsLie && dayOf() - s.hsLie < 14) { s.hsLie = 0; toast(`${pa.name} kom på att ${s.name} ljög om Hjärtsvep förra gången. Nu är det slut.`, '💔', s); return hsBreak(s, pa, true); }
  evFire('hs_konfront', s, { pid: pa.id, how });
}
// slut, och för gifta par skilsmässa; den som blev lämnad kan flytta ut
function hsBreak(s, pa, hard) {
  const r = rel(s, pa), was = r.st; r.st = 'ex'; r.r = clamp(r.r - 30, 0, 100); r.f = clamp(r.f - (hard ? 35 : 15), -100, 100);
  sxGiveGrudge(r, pa, hard ? 14 : 5, hard ? 3 : 2); sxMood(s, 'dumpad'); sxMood(pa, 'dumpad');
  const word = was === 'gift' ? 'skilde sig' : 'gjorde slut';
  logEv(`${pa.name} och ${s.name} ${word} efter bråket om Hjärtsvep.`); news('💔', `${pa.name} och ${s.name} ${word}. Det sägs att en dejtingapp låg bakom.`);
  if (typeof repAdd === 'function') repAdd(hard ? -6 : -3, `${s.name} ${word} efter otrohet`);
  if (pa.role === 'hh' && hh().filter(x => isAdult(x) && x !== pa).length) hsMoveOut(pa, s);
  else if (pa.role === 'npc' && was === 'gift' && typeof nlMoveOut === 'function' && chance(.5)) nlMoveOut(pa, 'efter skilsmässan', false);
  return `${pa.name} och ${s.name} ${word}.`;
}
// en familjemedlem flyttar ut och blir en vanlig invånare i stan
function hsMoveOut(x, s) {
  if (typeof release === 'function') try { release(x); } catch (e) { tyst(e); }
  x.role = 'npc'; x.q = []; x.cur = null; x.pose = 'stand'; x.anim = null; x.state = 'here'; delete x.x; delete x.y;
  G.sims = G.sims.filter(o => o.id !== x.id); if (!G.npcs.includes(x)) G.npcs.push(x);
  for (const o of G.objs) if (o.baby === x.id) o.baby = null;
  if (G.sel === x.id) G.sel = s ? s.id : (hh()[0] || {}).id;
  toast(`${x.name} packade sina väskor och flyttade ut.`, '🧳', s); logEv(`${x.name} flyttade ut efter separationen.`);
}

Object.assign(EVENTS, {
  hs_konfront: {
    t: (s, x) => `${hsName(sxP(x.pid))} vet om Hjärtsvep`, big: 1, w: 0, who: () => false,
    text: (s, x) => { const pa = sxP(x.pid); return hsTxt(pick(HS_CONFRONT), { namn: s.name, partner: hsName(pa) }) + (x.how === 'skvaller' ? ' Grannarna har pratat.' : ''); },
    opts: [
      { n: 'Erkänna och be om förlåtelse', w: s => 2 + T(s, 'prydlig', 'romantisk'), fn: (s, x) => {
        const pa = sxP(x.pid); if (!pa) return ''; const r = rel(s, pa); delete G.hs.reg[s.id];
        if (chance(clamp(.35 + r.r / 160 + r.f / 400, .1, .85))) { r.r = clamp(r.r - 12, 0, 100); sxGiveGrudge(r, pa, 4, 2); return `${s.name} raderade appen och bad om förlåtelse. ${pa.name} är sårad, men de ska försöka igen.`; }
        return `${pa.name}: "Tack för att du är ärlig, men jag kan inte lita på dig." ` + hsBreak(s, pa, false); } },
      { n: 'Ljuga: "Det är ett gammalt konto"', w: s => 1 + T(s, 'slarvig', 'skamtare') * 2, fn: (s, x) => {
        const pa = sxP(x.pid); if (!pa) return ''; const r = rel(s, pa);
        if (chance(.3 + (s.skills.charm || 0) * .05)) { s.hsLie = dayOf(); r.f = clamp(r.f - 3, -100, 100); return `${pa.name} verkade tro på det. Den här gången. Åker ${s.name} dit igen blir det värre.`; }
        r.r = clamp(r.r - 25, 0, 100); sxGiveGrudge(r, pa, 7, 3); return chance(.5) ? `${pa.name} såg rakt igenom lögnen. ` + hsBreak(s, pa, true) : `${pa.name} såg rakt igenom lögnen och sover på soffan i natt.`; } },
      { n: 'Skylla på en kompis', w: s => 1 + T(s, 'skamtare'), fn: (s, x) => {
        const pa = sxP(x.pid); if (!pa) return ''; const r = rel(s, pa);
        if (chance(.18 + (s.skills.charm || 0) * .04)) { r.f = clamp(r.f - 5, -100, 100); return `"Det var ett skämt, någon skapade kontot åt mig!" ${pa.name} köpte det, med en höjd ögonbryn.`; }
        r.r = clamp(r.r - 20, 0, 100); sxGiveGrudge(r, pa, 6, 2); return `${pa.name}: "Tror du att jag är dum?" Det blev inte bättre av att skylla ifrån sig.`; } },
      { n: 'Göra slut', w: s => .5 + T(s, 'enstoring'), fn: (s, x) => { const pa = sxP(x.pid); return pa ? `${s.name} orkade inte längre. ` + hsBreak(s, pa, false) : ''; } }
    ]
  },
  hs_avslojad: {
    t: (s, x) => `${hsName(sxP(x.nid))} har en partner!`, big: 1, w: 0, who: () => false,
    text: (s, x) => hsTxt(pick(HS_REVEAL), { namn: hsName(sxP(x.nid)), partner: hsName(sxP(x.pid)) }) + ` Vad gör ${s.name}?`,
    opts: [
      { n: 'Be om ursäkt och gå därifrån', w: s => 3, fn: (s, x) => { const o = sxP(x.nid), p = sxP(x.pid); if (p) { const r = rel(s, p); r.met = 1; r.f = clamp(r.f - 4, -100, 100); } if (o) { const r = rel(s, o); r.r = clamp(r.r - 20, 0, 100); } return `${s.name} lämnade dejten. ${hsName(o)} fick förklara sig själv.`; } },
      { n: '"Jag visste ingenting!"', w: s => 2, fn: (s, x) => { const p = sxP(x.pid); if (!p) return ''; const r = rel(s, p); r.met = 1; const ok = chance(.55 + (s.skills.charm || 0) * .03); if (!ok) { r.f = clamp(r.f - 15, -100, 100); sxGiveGrudge(r, p, 5, 2); } return ok ? `${p.name} trodde på ${s.name}. All ilska riktades mot ${hsName(sxP(x.nid))}.` : `${p.name} trodde inte ett ord. Nu har ${s.name} en fiende i stan.`; } },
      { n: 'Stanna kvar och ta striden', w: s => T(s, 'skamtare', 'slarvig'), fn: (s, x) => { const p = sxP(x.pid), o = sxP(x.nid); if (!p) return ''; const r = rel(s, p); r.met = 1; r.f = clamp(r.f - 30, -100, 100); sxGiveGrudge(r, p, 10, 3); if (typeof repAdd === 'function') repAdd(-5, `${s.name} bråkade på en dejt`); if (o) { const ro = rel(o, s); ro.r = clamp(ro.r + 5, 0, 100); } return `Det blev en scen som hela stan pratar om. ${p.name} lär inte glömma det här.`; } }
    ]
  }
});
// en otrogen NPC blir avslöjad: paret bråkar och kan gå isär
function hsReveal(s, o) {
  const pid = partnersOf(o)[0], p = sxP(pid); if (!p) return;
  const r = G.rels[relKey(o.id, p.id)]; if (r) { r.r = clamp((r.r || 0) - 30, 0, 100); sxGiveGrudge(r, p, 10, 3); if (r.r < 35 && chance(.6)) { const was = r.st; r.st = 'ex'; news('💔', `${p.name} och ${o.name} ${was === 'gift' ? 'skiljer sig' : 'har gjort slut'}. ${o.name} ska ha varit på Hjärtsvep.`); if (was === 'gift' && typeof nlMoveOut === 'function' && chance(.5)) nlMoveOut(o, 'efter skilsmässan', false); } }
  evFire('hs_avslojad', s, { nid: o.id, pid: p.id });
}

{ const _n = newDay; newDay = function () { _n.apply(this, arguments); hsMsgDay(); hsRumorDay(); }; }
{ const _a = aging; aging = function () { _a.apply(this, arguments); hsPendTick(); }; }
