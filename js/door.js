/* Liv_Sim 2 – dörrklockan: besökare ringer på och väntar utanför tills någon släpper in dem.
   Är ingen hemma går de igen, och gäster går hem om familjen lämnar huset. */
'use strict';
const quietNow = () => typeof QUIET !== 'undefined' && QUIET;

const doorHost = () => {
  const home = hh().filter(s => present(s) && stageIdx(s) >= 2);
  return home.find(s => isAdult(s) && !(s.cur && s.cur.it === 'sova')) || home.find(s => !(s.cur && s.cur.it === 'sova')) || home[0] || null;
};
const doorTile = () => { const d = frontDoor(); return [d[0], Math.min(LOT_H - 1, d[1])]; };

A.doorwait = () => ({ k: 'doorwait', n: 'Ringa på dörren', e: '🔔' });

// bjuden till en fest som pågår: då går gästen in själv
const partyGuest = s => { const P = typeof hood === 'function' && hood().party; return !!(s.arr && s.arr.party && P && P.guests.includes(s.id)); };
function doorPhases(s, a) {
  const [x, y] = doorTile();
  return [
    { k: 'walk', goals: [[x, y], [x - 1, y], [x + 1, y], [x, y + 1]] },
    { k: 'fn', fn: s2 => { if (s2.door === 'answering') return; if (partyGuest(s2) && hh().some(m => present(m) && stageIdx(m) >= 2)) { letIn(s2, null, true); return; } ringDoor(s2); } },
    { k: 'do', dur: 45, anim: 'idle', e: '🔔', faceTo: () => [x + .5, y - .5], end: s2 => { if (s2.door === 'ringing' || s2.door === 'nobody') doorGiveUp(s2); } }
  ];
}
function ringDoor(s) {
  s.door = 'ringing'; sfx('bell');
  const host = doorHost();
  if (!host) {
    s.door = 'nobody'; bubble(s, '❓', 3);
    if (s.cur && s.cur.ph) { const ph = s.cur.ph[s.cur.pi + 1]; if (ph) ph.dur = 6; }
    logEv(`${s.name} ringde på, men ingen var hemma.`);
    if (!quietNow()) toast(`${s.name} ringde på dörren, men ingen var hemma.`, '🔔');
    return;
  }
  // bjudna gäster: någon som är vaken går och öppnar direkt
  if (s.arr && s.arr.inv && !asleep(host)) {
    hostAnswer(s, host);
    if (!quietNow()) toast(`${s.name} ringer på – ${host.name} går och öppnar.`, '🔔');
    return;
  }
  notify(`${s.name} ringer på dörren!`);
  evFire('dorrklocka', host, { gid: s.id });
  const e = evState().q.find(q => q.id === 'dorrklocka' && q.x.gid === s.id);
  if (e) { e.exp = G.t + 35; if (G.set.evAuto !== 'alltid' && !quietNow() && $('#modal').hidden) evShow(e); }
}
function guestAtDoor(id) { const g = simById(id); return g && g.role === 'guest' && (g.door === 'ringing' || g.door === 'answering') ? g : null; }
// värden går till dörren (och stiger upp först om den sover). then: 'in' släpper in, 'chat' pratar i dörren
A.opendoor = (gid, then) => ({ k: 'opendoor', gid, then: then || 'in', n: then === 'chat' ? 'Prata i dörren' : 'Släppa in gästen', e: '🚪' });
EXTRA_PH.opendoor = (s, a) => {
  const d = frontDoor(), x = d[0], y = d[1] - 1;
  return [
    { k: 'walk', goals: [[x, y], [x - 1, y], [x + 1, y], [x, y - 1]] },
    { k: 'do', dur: 3, anim: 'use', e: '🚪', faceTo: [x + .5, y + 1.5], end: s2 => {
      const g = guestAtDoor(a.gid); if (!g) return;
      if (a.then === 'chat') { const r = rel(s2, g); r.met = 1; r.f = Math.min(100, r.f + 4); needAdd(s2, 'socialt', 15); bubble(s2, '💬', 3); sendAway(g); if (!quietNow()) toast(`${s2.name} och ${g.name} pratade en stund på trappan.`, '💬', s2); }
      else letIn(g, s2);
    } }
  ];
};
function hostAnswer(g, host, then) {
  if (!host) { letIn(g, null); return; }
  evState().q = evState().q.filter(q => !(q.id === 'dorrklocka' && q.x.gid === g.id));
  g.door = 'answering'; g.answerT = G.t;
  if (asleep(host)) { cancelCur(host); host.pose = 'stand'; bubble(host, '🥱', 3); if (typeof addMood === 'function' && MOODLETS.vackt) addMood(host, 'vackt'); }
  else cancelCur(host, true);
  host.q = host.q.filter(a => a.k !== 'opendoor');
  queue(host, A.opendoor(g.id, then), true);
}
function letIn(g, host, quiet) {
  g.door = 'in'; g.leaveAt = G.t + (g.stay || 180); if (g.arr && g.arr.party) g.party = 1;
  g.q = []; cancelCur(g);
  const d = frontDoor(); queue(g, A.go(d[0], d[1] - 1));
  if (host) { const r = rel(host, g); r.met = 1; bubble(host, '👋', 2); }
  if (typeof petGast === 'function') petGast(g);
  if (!quiet && !quietNow()) toast(`${g.name} kommer in. Välkommen!`, '🚪');
}
function sendAway(g) { g.door = 'gone'; g.q = []; cancelCur(g); queue(g, A.leave()); }
function doorGiveUp(g) {
  evState().q = evState().q.filter(q => !(q.id === 'dorrklocka' && q.x.gid === g.id));
  if (g.door === 'ringing') { for (const s of hh()) { const r = G.rels[relKey(s.id, g.id)]; if (r && r.met) r.f -= 2; } if (!quietNow()) toast(`${g.name} tröttnade på att vänta vid dörren och gick hem.`, '🚪'); logEv(`${g.name} väntade vid dörren men blev aldrig insläppt.`); }
  sendAway(g);
}

if (typeof MOODLETS !== 'undefined' && !MOODLETS.vackt) MOODLETS.vackt = { n: 'Väckt av dörrklockan', v: -6, emo: 'obekvam', dur: 180 };
Object.assign(EVENTS, {
  dorrklocka: {
    t: 'Det ringer på dörren', w: 0, who: () => false, img: 'nyhem',
    text: (s, x) => { const g = simById(x.gid); if (!g) return 'Någon ringde på, men har redan gått.'; const r = G.rels[relKey(s.id, g.id)]; const P = typeof hood === 'function' && hood().party;
      return `${g.name} ${g.sur} står utanför dörren${r && r.met ? ` (${relLabel(r).toLowerCase()})` : ''}.${P && P.guests.includes(g.id) ? ` ${pron(g) === 'hon' ? 'Hon' : 'Han'} är bjuden på festen!` : r && r.met ? ' Ska vi släppa in?' : ' Det är en granne ni inte känner än.'}`; },
    opts: [
      { n: 'Gå och släpp in', ok: (s, x) => !!guestAtDoor(x.gid) && !asleep(s), w: (s, x) => 4 + T(s, 'social', 'glad') * 2, fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return 'Det var ingen där längre.'; hostAnswer(g, s); return `${s.name} går och öppnar för ${g.name}.`; } },
      { n: 'Stig upp och släpp in', ok: (s, x) => !!guestAtDoor(x.gid) && asleep(s), w: (s, x) => 1.5 + T(s, 'social', 'glad') * 2, fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return 'Det var ingen där längre.'; hostAnswer(g, s); return `${s.name} kliver yrvaket ur sängen och går och öppnar för ${g.name}.`; } },
      { n: 'Prata en stund i dörren', ok: (s, x) => !!guestAtDoor(x.gid) && !asleep(s), w: () => 1.5, fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return ''; hostAnswer(g, s, 'chat'); return `${s.name} går till dörren för att prata en stund med ${g.name}.`; } },
      { n: 'Be dem komma tillbaka en annan gång', ok: (s, x) => !!guestAtDoor(x.gid) && !asleep(s), w: (s, x) => 1 + T(s, 'enstoring', 'lat') * 3 + (isNight() ? 4 : 0), fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return ''; const r = rel(s, g); r.met = 1; r.f -= 3; sendAway(g); return `${g.name} nickade och gick hem igen.`; } },
      { n: 'Fortsätt sova', ok: (s, x) => !!guestAtDoor(x.gid) && asleep(s), w: (s, x) => 3 + T(s, 'lat') * 3 + (isNight() ? 4 : 0), fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return ''; const r = G.rels[relKey(s.id, g.id)]; if (r) r.f -= 2; sendAway(g); return `${s.name} drog täcket över huvudet. ${g.name} gick hem till slut.`; } }
    ]
  }
});

// ---- gäster går hem om ingen i familjen är hemma ----------------------------------------------------------
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt();
    // väntande gäster stannar utanför tills de släpps in
    for (const g of G.sims) if (g.role === 'guest' && ['coming', 'ringing', 'nobody', 'answering'].includes(g.door) && !(g.cur && g.cur.k === 'doorwait') && !g.q.some(a => a.k === 'doorwait')) {
      if (g.door === 'answering') { queue(g, A.doorwait()); continue; }
      if (g.door === 'nobody' || (g.doorTries = (g.doorTries || 0) + 1) > 4) sendAway(g); else { g.door = 'coming'; g.q = []; cancelCur(g); queue(g, A.doorwait()); }
    }
    for (const g of G.sims) if (g.role === 'guest' && g.door === 'answering' && G.t - (g.answerT || 0) > 40 && !hh().some(m => (m.cur && m.cur.k === 'opendoor' && m.cur.gid === g.id) || m.q.some(a => a.k === 'opendoor' && a.gid === g.id))) letIn(g, doorHost(), true);
    if (Math.floor(G.t) % 5) return;
    const guests = G.sims.filter(g => g.role === 'guest' && g.door !== 'gone' && g.door !== 'coming' && g.door !== 'ringing' && g.door !== 'nobody' && g.door !== 'answering' && present(g) && !(g.cur && g.cur.k === 'leave'));
    if (!guests.length || hh().some(s => present(s) && s.stage !== 'bebis')) return;
    for (const g of guests) { g.door = 'gone'; g.energiLeave = 1; g.q = []; cancelCur(g); queue(g, A.leave()); }
    if (!quietNow()) toast(`${guests.map(g => g.name).join(' och ')} går hem eftersom ingen i familjen är hemma.`, '🚪');
    logEv(`${guests.map(g => g.name).join(' och ')} gick hem när familjen lämnade huset.`);
  };
  // tryck på gästen vid dörren
  const _sm = simMenu;
  simMenu = function (t, sx, sy) {
    if (t && t.role === 'guest' && t.door === 'ringing') {
      const host = doorHost();
      showMenu(sx, sy, `${t.name} ringer på`, [
        { n: asleep(host) ? `${host.name} stiger upp och öppnar` : host ? `${host.name} går och öppnar` : 'Släpp in', e: '🚪', fn: () => hostAnswer(t, host) },
        { n: 'Be dem gå', e: '👋', fn: () => { evState().q = evState().q.filter(q => !(q.id === 'dorrklocka' && q.x.gid === t.id)); if (host) rel(host, t).f -= 3; sendAway(t); } }
      ]);
      return;
    }
    _sm(t, sx, sy);
  };
}
