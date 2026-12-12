/* Liv_Sim 2 – kalender och statistik: årets dagar med högtider, födelsedagar, jobb och resor, och familjens siffror över tid. */
'use strict';

function cnt() { G.stats = G.stats || { earned: 0 }; if (!G.stats.c) G.stats.c = { meal: 0, social: 0, buy: 0, promo: 0, it: {}, trips: 0, babies: 0 }; return G.stats.c; }
function worth() { const E = G.eco || {}; return Math.round(G.money + (E.save || 0) + (E.fund || 0) + lotValue() - (E.loan ? E.loan.left : 0) - (typeof lanDebt === 'function' ? lanDebt() : 0)); }
function histPush() {
  G.hist = G.hist || [];
  const mood = hh().length ? Math.round(hh().reduce((a, s) => a + (s.mood || 50), 0) / hh().length) : 50;
  G.hist.push({ d: dayOf(), m: Math.round(G.money), w: worth(), mood, n: hh().length });
  if (G.hist.length > 160) G.hist.splice(0, G.hist.length - 160);
}
{
  const _emit = emit;
  emit = function (s, ev, data = {}) {
    _emit(s, ev, data); if (!s || s.role !== 'hh') return;
    const C = cnt();
    if (ev === 'meal' || ev === 'groupmeal') C.meal++;
    if (ev === 'social') C.social++;
    if (ev === 'buy' && data.t) C.buy++;
    if (ev === 'promo') C.promo++;
    if (ev === 'it' && data.id) C.it[data.id] = (C.it[data.id] || 0) + 1;
  };
  const _nd = newDay;
  newDay = function () { const last = G.lastDay; _nd(); if (G.lastDay !== last) histPush(); };
  const _baby = deliverBaby;
  deliverBaby = function () { const n0 = G.sims.length; _baby(); if (G.sims.length > n0) cnt().babies++; };
  const _th = travelHome;
  travelHome = function (s, d) { const T = d && G.trips && G.trips[d.gid], first = T && !T.done; _th(s, d); if (first) cnt().trips++; };
}

// ---- kalendern ---------------------------------------------------------------------------------------
function dayEvents(d) {
  const t = d * 1440 + 12 * 60, out = [];
  const hd = holidayOf(t); if (hd) out.push({ e: hd.e, t: hd.n, c: 'hol' });
  const mult = { av: 0, kort: 2, normal: 1, lang: .5 }[G.set && G.set.aging] ?? 1;
  if (mult) for (const s of hh()) {
    if (s.stage === 'aldre') continue;
    const left = (STAGES[s.stage].days + (s.extraDays || 0) - s.age) / mult, bd = dayOf() + Math.max(0, Math.ceil(left - (1 - minOfDay() / 1440)));
    if (bd === d) out.push({ e: '🎂', t: `${s.name} blir ${STAGES[STAGE_ORDER[stageIdx(s) + 1]].n.toLowerCase()}`, c: 'bd' });
  }
  for (const p of G.pets || []) { const S = PET_STAGES && PET_STAGES[p.stage]; if (S && S.days && p.stage !== 'senior') { const bd = dayOf() + Math.ceil(S.days - p.age); if (bd === d) out.push({ e: '🐾', t: `${p.name} fyller år`, c: 'bd' }); } }
  const work = hh().filter(s => s.job && !holidayOf(t) && CAREERS[s.job.c].days.includes(weekday(t)));
  if (work.length) out.push({ e: '💼', t: work.map(s => `${s.name} ${CAREERS[s.job.c].start}:00`).join(', '), c: 'job' });
  const sch = hh().filter(s => s.school && SCHOOL[s.stage] && !holidayOf(t) && weekday(t) >= 1 && weekday(t) <= 5);
  if (sch.length) out.push({ e: '🎒', t: 'Skola: ' + sch.map(s => s.name).join(', '), c: 'job' });
  if (d % 3 === 2) out.push({ e: '📬', t: 'Räkning kommer', c: 'bill' });
  for (const T of Object.values(G.trips || {})) { if (T.done) continue; const a = dayOf(T.start), b = dayOf(T.until); if (d >= a && d <= b) { const D = DEST[T.dest]; out.push({ e: D.e, t: `${D.n}: ${T.ids.map(id => (simById(id) || {}).name).filter(Boolean).join(', ')}`, c: 'trip' }); } }
  const L = G.eco && G.eco.loan; if (L && d === dayOf() + Math.ceil(L.left / L.daily) - 1) out.push({ e: '🏦', t: 'Sista lånebetalningen', c: 'bill' });
  for (const s of hh()) if (s.akassa && d === dayOf() + s.akassa.left - 1) out.push({ e: '📉', t: `${s.name}s a-kassa tar slut`, c: 'bill' });
  return out;
}
function calModal(tab) {
  UI.calTab = tab || UI.calTab || 'kal';
  const today = dayOf();
  let body;
  if (UI.calTab === 'kal') {
    const sel = UI.calDay ?? today, T = calDate(today), mi = T.m + (UI.calMon || 0), y = T.y + Math.floor(mi / 12), m = ((mi % 12) + 12) % 12;
    const first = calDay(y, m, 1), lead = (weekday(first * 1440) + 6) % 7, S = SEASONS[SEASON_OF_MONTH[m]], cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span class="cday empty"></span>');
    for (let dd = 1; dd <= MDAYS[m]; dd++) { const d = first + dd - 1, ev = dayEvents(d); cells.push(`<button data-d="${d}" class="cday ${d === today ? 'today' : ''} ${d < today ? 'past' : ''} ${d === sel ? 'sel' : ''}"><small>${WEEKDAYS[weekday(d * 1440)].slice(0, 2)}</small><b>${dd}</b><span>${[...new Set(ev.filter(e => e.c !== 'job' && e.c !== 'bill').map(e => e.e))].slice(0, 3).join('')}</span></button>`); }
    while (cells.length % 7) cells.push('<span class="cday empty"></span>');
    const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(`<div class="cweek s-${S[0]}"><div class="cwl">${S[2]}<small>${S[1]}</small></div>${cells.slice(i, i + 7).join('')}</div>`);
    const ev = dayEvents(sel);
    body = `<div class="row calnav"><button data-cm="-1">‹</button><b>${MONTHS[m][0].toUpperCase() + MONTHS[m].slice(1)} år ${y}</b><button data-cm="1">›</button></div><div class="cal">${weeks.join('')}</div>
      <div class="cdet"><h3>${WEEKDAYS[weekday(sel * 1440)]} ${dateStr(sel * 1440)}${sel === today ? ' (idag)' : ''}</h3>${ev.length ? ev.map(e => `<div class="ce ${e.c}"><span>${e.e}</span>${esc(e.t)}</div>`).join('') : '<p class="sub">Inget särskilt händer.</p>'}</div>`;
  } else {
    const C = cnt(), H = G.hist || [], fr = new Set();
    for (const s of hh()) for (const n of G.npcs) { const r = G.rels[relKey(s.id, n.id)]; if (r && r.f >= 35) fr.add(n.id); }
    const BORING = ['toa', 'tvatta_hander', 'dusch', 'sova', 'ata', 'snack', 'tupplur', 'tupplur_soffa', 'fyll_skal', 'vattna', 'rakningar', 'bada'];
    const topIt = Object.entries(C.it).filter(([id]) => !BORING.includes(id)).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const nums = [['📅', 'Dagar', today + 1], ['💰', 'Totalt intjänat', kr(G.stats.earned || 0)], ['🏦', 'Förmögenhet', kr(worth())], ['🏠', 'Hemmets värde', kr(lotValue())],
      ['🍳', 'Måltider lagade', C.meal], ['💬', 'Samtal', C.social], ['🎉', 'Fester', G.stats.parties || 0], ['🧳', 'Resor', C.trips], ['🍼', 'Barn födda', C.babies],
      ['📈', 'Befordringar', C.promo], ['🤝', 'Vänner i kvarteret', fr.size], ['📸', 'Minnen', (G.mem || []).length], ['🌳', 'Generationer', (G.legacy && G.legacy.maxGen) || 1], ['🐾', 'Husdjur', (G.pets || []).length]];
    body = `<div class="snums">${nums.map(([e, n, v]) => `<div><span>${e}</span><b>${v}</b><small>${n}</small></div>`).join('')}</div>
      <h3>Förmögenhet över tid</h3>${chart(H.map(h => [h.d, h.w]), '#3fa7d6', true)}
      <h3>Familjens humör</h3>${chart(H.map(h => [h.d, h.mood]), '#5fbf6f', false, 0, 100)}
      ${topIt.length ? `<h3>Favoritsysslor</h3><div class="topit">${topIt.map(([id, n]) => `<div><span>${IT[id] ? IT[id].e : '•'}</span>${esc(IT[id] ? IT[id].n : id)}<b>${n}×</b></div>`).join('')}</div>` : ''}
      <h3>Familjen</h3><table class="stab"><tr><th></th><th>Bästa färdighet</th><th>Jobb</th><th>Vänner</th><th>Lyckopoäng</th></tr>${hh().map(s => { const sk = SKILLS.slice().sort((a, b) => s.skills[b[0]] - s.skills[a[0]])[0], f = G.npcs.filter(n => (G.rels[relKey(s.id, n.id)] || {}).f >= 35).length; return `<tr><td><b>${esc(s.name)}</b></td><td>${s.skills[sk[0]] ? sk[2] + ' ' + sk[1] + ' ' + s.skills[sk[0]] : '–'}</td><td>${s.job ? esc(CAREERS[s.job.c].t[s.job.lvl]) : s.school ? 'Skola' : '–'}</td><td>${f}</td><td>${s.lp}</td></tr>`; }).join('')}</table>`;
  }
  modal(`<h2>📅 Kalender och statistik</h2><div class="chips tabs"><button data-t="kal" class="${UI.calTab === 'kal' ? 'on' : ''}">📅 Kalender</button><button data-t="stat" class="${UI.calTab === 'stat' ? 'on' : ''}">📊 Statistik</button></div><div class="calbody">${body}</div><div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = () => { UI.calDay = null; UI.calMon = 0; closeModal(); };
  $$('[data-cm]').forEach(b => b.onclick = () => { UI.calMon = (UI.calMon || 0) + +b.dataset.cm; calModal(); });
  $$('[data-t]').forEach(b => b.onclick = () => calModal(b.dataset.t));
  $$('[data-d]').forEach(b => b.onclick = () => { UI.calDay = +b.dataset.d; calModal(); });
}
function chart(pts, col, money, lo, hi) {
  if (pts.length < 2) return '<p class="sub">Statistiken fylls på dag för dag.</p>';
  const W = 520, H = 120, P = 6, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = lo ?? Math.min(0, ...ys), y1 = hi ?? Math.max(...ys, y0 + 1);
  const X = x => P + (x - x0) / Math.max(1, x1 - x0) * (W - P * 2), Y = y => H - P - (y - y0) / Math.max(1, y1 - y0) * (H - P * 2);
  const line = pts.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polygon points="${X(x0)},${Y(y0)} ${line} ${X(x1)},${Y(y0)}" fill="${col}" opacity=".18"/><polyline points="${line}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
    <div class="cax"><span>Dag ${x0 + 1}</span><span>${money ? kr(ys[ys.length - 1]) : ys[ys.length - 1]}</span><span>Dag ${x1 + 1}</span></div></div>`;
}
// klockan öppnar kalendern
setTimeout(() => { const c = $('#clock'); if (c) { c.style.cursor = 'pointer'; c.title = 'Kalender och statistik'; c.addEventListener('click', () => { if (G) calModal(); }); } }, 0);
