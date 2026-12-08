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
function doorPhases(s, a) {
  const [x, y] = doorTile();
  return [
    { k: 'walk', goals: [[x, y], [x - 1, y], [x + 1, y], [x, y + 1]] },
    { k: 'fn', fn: s2 => { ringDoor(s2); } },
    { k: 'do', dur: 45, anim: 'idle', e: '🔔', faceTo: () => [x + .5, y - .5], end: s2 => { if (s2.door === 'ringing' || s2.door === 'nobody') doorGiveUp(s2); } }
  ];
}
function ringDoor(s) {
  s.door = 'ringing'; sfx('bell');
  const P = typeof hood === 'function' && hood().party, host = doorHost();
  // festgäster släpps in direkt när någon är hemma – de är ju bjudna
  if (host && s.arr && s.arr.party && P && P.guests.includes(s.id)) { letIn(s, host, true); return; }
  if (!host) {
    s.door = 'nobody'; bubble(s, '❓', 3);
    if (s.cur && s.cur.ph) { const ph = s.cur.ph[s.cur.pi + 1]; if (ph) ph.dur = 6; }
    logEv(`${s.name} ringde på, men ingen var hemma.`);
    if (!quietNow()) toast(`${s.name} ringde på dörren, men ingen var hemma.`, '🔔');
    return;
  }
  notify(`${s.name} ringer på dörren!`);
  evFire('dorrklocka', host, { gid: s.id });
  const e = evState().q.find(q => q.id === 'dorrklocka' && q.x.gid === s.id);
  if (e) { e.exp = G.t + 35; if (G.set.evAuto !== 'alltid' && !quietNow() && $('#modal').hidden) evShow(e); }
}
function guestAtDoor(id) { const g = simById(id); return g && g.role === 'guest' && g.door === 'ringing' ? g : null; }
function letIn(g, host, quiet) {
  g.door = 'in'; g.leaveAt = G.t + (g.stay || 180); if (g.arr && g.arr.party) g.party = 1;
  g.q = []; cancelCur(g);
  const d = frontDoor(); queue(g, A.go(d[0], d[1] - 1));
  if (host) { const r = rel(host, g); r.met = 1; bubble(host, '👋', 2); }
  if (!quiet && !quietNow()) toast(`${g.name} kommer in. Välkommen!`, '🚪');
}
function sendAway(g) { g.door = 'gone'; g.q = []; cancelCur(g); queue(g, A.leave()); }
function doorGiveUp(g) {
  evState().q = evState().q.filter(q => !(q.id === 'dorrklocka' && q.x.gid === g.id));
  if (g.door === 'ringing') { for (const s of hh()) { const r = G.rels[relKey(s.id, g.id)]; if (r && r.met) r.f -= 2; } if (!quietNow()) toast(`${g.name} tröttnade på att vänta vid dörren och gick hem.`, '🚪'); logEv(`${g.name} väntade vid dörren men blev aldrig insläppt.`); }
  sendAway(g);
}

Object.assign(EVENTS, {
  dorrklocka: {
    t: 'Det ringer på dörren', w: 0, who: () => false, img: 'nyhem',
    text: (s, x) => { const g = simById(x.gid); if (!g) return 'Någon ringde på, men har redan gått.'; const r = G.rels[relKey(s.id, g.id)]; const P = typeof hood === 'function' && hood().party;
      return `${g.name} ${g.sur} står utanför dörren${r && r.met ? ` (${relLabel(r).toLowerCase()})` : ''}.${P && P.guests.includes(g.id) ? ` ${pron(g) === 'hon' ? 'Hon' : 'Han'} är bjuden på festen!` : r && r.met ? ' Ska vi släppa in?' : ' Det är en granne ni inte känner än.'}`; },
    opts: [
      { n: 'Släpp in', ok: (s, x) => !!guestAtDoor(x.gid), w: (s, x) => 4 + T(s, 'social', 'glad') * 2, fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return 'Det var ingen där längre.'; letIn(g, s, true); return `${g.name} kommer in.`; } },
      { n: 'Prata en stund i dörren', ok: (s, x) => !!guestAtDoor(x.gid), w: () => 1.5, fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return ''; const r = rel(s, g); r.met = 1; r.f = Math.min(100, r.f + 4); needAdd(s, 'socialt', 15); sendAway(g); return `${s.name} och ${g.name} pratade en stund på trappan, sedan gick ${pron(g)} hem.`; } },
      { n: 'Be dem komma tillbaka en annan gång', ok: (s, x) => !!guestAtDoor(x.gid), w: (s, x) => 1 + T(s, 'enstoring', 'lat') * 3 + (isNight() ? 4 : 0), fn: (s, x) => { const g = guestAtDoor(x.gid); if (!g) return ''; const r = rel(s, g); r.met = 1; r.f -= 3; sendAway(g); return `${g.name} nickade och gick hem igen.`; } }
    ]
  }
});

// ---- gäster går hem om ingen i familjen är hemma ----------------------------------------------------------
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt();
    // väntande gäster stannar utanför tills de släpps in
    for (const g of G.sims) if (g.role === 'guest' && ['coming', 'ringing', 'nobody'].includes(g.door) && !(g.cur && g.cur.k === 'doorwait') && !g.q.some(a => a.k === 'doorwait')) {
      if (g.door === 'nobody' || (g.doorTries = (g.doorTries || 0) + 1) > 4) sendAway(g); else { g.door = 'coming'; g.q = []; cancelCur(g); queue(g, A.doorwait()); }
    }
    if (Math.floor(G.t) % 5) return;
    const guests = G.sims.filter(g => g.role === 'guest' && g.door !== 'gone' && g.door !== 'coming' && g.door !== 'ringing' && g.door !== 'nobody' && present(g) && !(g.cur && g.cur.k === 'leave'));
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
        { n: 'Släpp in', e: '🚪', fn: () => { evState().q = evState().q.filter(q => !(q.id === 'dorrklocka' && q.x.gid === t.id)); letIn(t, host); } },
        { n: 'Be dem gå', e: '👋', fn: () => { evState().q = evState().q.filter(q => !(q.id === 'dorrklocka' && q.x.gid === t.id)); if (host) rel(host, t).f -= 3; sendAway(t); } }
      ]);
      return;
    }
    _sm(t, sx, sy);
  };
}
