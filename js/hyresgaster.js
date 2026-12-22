/* Liv_Sim 2 – hyresgästerna är riktiga människor i stan. När någon flyttar in i ett hus familjen hyr ut skapas
   personerna (efter sorten: barnfamilj, par, studenter eller pensionärer) i G.npcs, märkta med n.hyr = tomten.
   De räknas inte som ett eget hushåll med eget hus (households() hoppar över dem), men går omkring i stan,
   går att prata med och får relationer som andra grannar. Hur väl familjen känner dem påverkar hur nöjda de är.
   Flyttar de härifrån eller dör de vuxna tar hyresavtalet slut, och tar avtalet slut flyttar de från stan. */
'use strict';

const HG = { typ: { familj: [['ung', 'vuxen'], ['barn', 'barn', 'tonaring']], par: [['ung', 'vuxen', 'aldre'], []], student: [['ung'], []], pension: [['aldre'], []] } };
const hgFolk = H => (H && H.ids ? H.ids.map(id => G.npcs.find(n => n.id === id)).filter(Boolean) : []);
const hgVuxna = H => hgFolk(H).filter(n => isAdult(n));

// skapa familjen som flyttar in
function hgSkapa(i, H) {
  const T = HG.typ[H.typ] || HG.typ.par, st = pick(T[0]), add = (stage, o = {}) => { const n = newSim({ stage, role: 'npc', sur: H.sur, ...o }); delete n.x; n.age = rnd(STAGES[stage].days); n.hyr = i; G.npcs.push(n); try { nlInit(n); if (typeof nbInit === 'function') nbInit(n); } catch (e) { tyst(e); } return n; };
  const a = add(H.typ === 'student' ? 'ung' : st), b = add(H.typ === 'student' ? 'ung' : st, H.typ === 'student' ? {} : { g: a.g === 'k' ? 'm' : 'k' });
  if (H.typ !== 'student') { const r = rel(a, b); r.st = 'gift'; r.f = 70; r.r = 65; r.met = 1; } else { const r = rel(a, b); r.f = 55; r.met = 1; }
  const ids = [a.id, b.id];
  if (H.typ === 'familj') for (let k = 0, n = 1 + rnd(2); k < n; k++) ids.push(add(pick(T[1]), { parents: [a.id, b.id] }).id);
  H.ids = ids;
}
// de flyttar från stan när avtalet tar slut
function hgFlytta(H) {
  const ids = new Set(H && H.ids || []); if (!ids.size) return;
  for (const s of G.sims.filter(s => ids.has(s.id) && s.role !== 'hh')) { try { despawn(s); } catch (e) { tyst(e); } }
  G.npcs = G.npcs.filter(n => !ids.has(n.id));
}
{ const _in = uhInflytt; uhInflytt = function (i) { const r = _in.apply(this, arguments); const H = uhE(i).hyr; if (H && H.st === 'bor' && !H.ids) hgSkapa(i, H); return r; }; }
{ const _st = uhStopp; uhStopp = function (i) { const E = uhE(i), H = E && E.hyr && E.hyr.st === 'bor' ? E.hyr : null; const r = _st.apply(this, arguments); if (H && !(E.hyr && E.hyr === H)) hgFlytta(H); return r; }; }
// hyresgästerna har inget eget hus: göm dem när stan delar ut tomter
{ const _hh = households; households = function () {
  if (!G || !G.npcs || !G.npcs.some(n => n.hyr != null)) return _hh.apply(this, arguments);
  const all = G.npcs; G.npcs = all.filter(n => n.hyr == null);
  try { return _hh.apply(this, arguments); } finally { G.npcs = all; }
}; }
// varje dag: gamla hyresgäster får personer, försvunna avslutar avtalet, och relationen påverkar nöjdheten
{ const _ud = uhDag; uhDag = function () {
  for (const [k, E] of Object.entries((G.city && G.city.own) || {})) {
    const H = E.hyr; if (!H || H.st !== 'bor') continue;
    if (!H.ids) { hgSkapa(+k, H); continue; }
    if (!hgVuxna(H).length) { const ids = H.ids; H.ids = []; uhStopp(+k, 'flytt'); hgFlytta({ ids }); continue; }
    const vx = hgVuxna(H), fam = hh().filter(isAdult); if (!fam.length) continue;
    let f = 0, c = 0; for (const n of vx) for (const s of fam) { const r = G.rels[relKey(s.id, n.id)]; f += r ? r.f : 0; c++; }
    const snitt = c ? f / c : 0;
    H.nojd = clamp(H.nojd + (snitt >= 40 ? .3 : snitt >= 15 ? .1 : snitt <= -20 ? -.5 : 0), 0, 100);
  }
  return _ud.apply(this, arguments);
}; }
// fika och önskemål gör er till bekanta: relationen med de vuxna stiger
{ const _kn = uhKnacka; uhKnacka = function (i) {
  _kn.apply(this, arguments);
  const H = uhBor(i); if (!H || !$('#mbox [data-u]')) return;
  const vx = hgVuxna(H), fam = hh().filter(isAdult);
  // namnen i rubriken
  const h2 = $('#mbox h2'); if (h2 && vx.length) h2.insertAdjacentHTML('afterend', `<p class="sub">${uhTyp(H).e} ${vx.map(n => esc(n.name)).join(' och ')}${hgFolk(H).length > vx.length ? ` med ${hgFolk(H).length - vx.length === 1 ? 'ett barn' : 'barnen'}` : ''}</p>`);
  const bump = v => { for (const n of vx) for (const s of fam) { const r = rel(s, n); r.met = 1; r.f = clamp(r.f + v, -100, 100); } };
  $$('#mbox [data-u]').forEach(b => { const f = b.onclick; b.onclick = e => { const k = b.dataset.u, m0 = G.money; f && f.call(b, e); if (G.money < m0 || k === 'hyra') bump(k === 'fika' ? 8 : k === 'ons' ? 5 : -4); }; });
}; }

// ---- grannliv: middag hos hyresgästerna och besök hemma hos familjen ---------------------------------------------
// Lördagar kan hyresgäster ni är vänner med bjuda på middag (H.bjud = dagen, kl 17–22). Söndagar kan de knacka på hemma.
const HG_BJUD = [17, 22];
const hgSnitt = H => { const vx = hgVuxna(H), fam = hh().filter(isAdult); let f = 0, c = 0; for (const n of vx) for (const s of fam) { const r = G.rels[relKey(s.id, n.id)]; f += r ? r.f : 0; c++; } return c ? f / c : 0; };
const hgBjuden = (p, h = hourOf()) => { if (!p || !String(p).startsWith('eget:')) return null; const H = uhBor(+String(p).slice(5)); return H && H.bjud === dayOf() && h >= HG_BJUD[0] && h < HG_BJUD[1] ? H : null; };
{ const _ud = uhDag; uhDag = function () {
  const r = _ud.apply(this, arguments), wd = weekday();
  for (const [k, E] of Object.entries((G.city && G.city.own) || {})) {
    const H = E.hyr; if (!H || H.st !== 'bor' || H.vrak || !H.ids) continue;
    const f = hgSnitt(H), vx = hgVuxna(H); if (!vx.length) continue;
    if (wd === 6 && f >= 25 && chance(.4)) { H.bjud = dayOf(); notify(`🍲 Familjen ${H.sur} bjuder er på middag i kväll kl ${HG_BJUD[0]}–${HG_BJUD[1]}. Gå till ${E.n} i stan.`); }
    if (wd === 0 && f >= 35 && chance(.3) && hh().some(s => s.state !== 'away')) { const n = pick(vx); G.arrivals.push({ id: n.id, at: dayOf() * 1440 + (11 + rnd(6)) * 60 }); }
  }
  return r;
}; }
{ const _cg = canGo; canGo = function (s, p) {
  if (hgBjuden(p)) { if (!s || s.role !== 'hh' || s.stage === 'bebis') return 'Bebisar kan inte gå ut själva.'; if (s.state === 'away') return `${s.name} är inte hemma just nu.`; return null; }
  return _cg.apply(this, arguments);
}; }
{ const _pf = peopleFor; peopleFor = function (p, s) {
  const H = p && String(p).startsWith('eget:') && uhBor(+String(p).slice(5)); if (!H) return _pf.apply(this, arguments);
  return hgFolk(H).filter(n => n.stage !== 'bebis' && !atHouse(n));
}; }
{ const _ao = actOK; actOK = function (s, id, V) {
  if (V && V.p && String(V.p).startsWith('eget:') && uhBor(+String(V.p).slice(5)) && String(id).startsWith('eget_')) return false;   // det är deras hem
  return _ao.apply(this, arguments);
}; }
CACTS.hyr_middag = { n: 'Äta middag med hyresgästerna', e: '🍲', dur: 60, at: ['eget'], eff: { hunger: 2.5, socialt: 1.2, noje: .4 }, anim: 'talk', sit: 1,
  ok: s => { const H = s.trip && hgBjuden(s.trip.p); return !!H && H.middag !== dayOf() + ':' + s.id; },
  done: s => { const H = s.trip && uhBor(+String(s.trip.p).slice(5)); if (!H) return; H.middag = dayOf() + ':' + s.id; H.nojd = clamp(H.nojd + 4, 0, 100); for (const n of hgVuxna(H)) { const r = rel(s, n); r.met = 1; r.f = clamp(r.f + 6, -100, 100); } toast(`${s.name} åt middag hos familjen ${H.sur}. Det var mysigt!`, '🍲'); } };
if (typeof INNE_ACT !== 'undefined') INNE_ACT.hyr_middag = ['matbord', 'matbord2', 'matbord3', 'stol'];
