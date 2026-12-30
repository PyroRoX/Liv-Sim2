// ---- Hemtjänster: städaren, barnvakten och hemservicen (appen Hemservice i telefonen) ----
// Tjänsterna kommer som riktiga besökare (role 'service', s.service = 'stad' | 'barnvakt' | 'hemservice') och går hem när de är klara.
// Bokningar sparas i G.tjanst = { bv: { until, name } | null, svc: tid då hemservicens skydd tar slut, hund/trad: fast abonnemang (true) }.
// Besökarna sparas inte (core.js tar bort service-figurer), så barnvakten kommer tillbaka efter en laddning om bokningen gäller.
const TJ = {
  stad: { e: '🧹', pr: 450, namn: ['Städaren Saga', 'Städaren Milan', 'Städaren Fatima', 'Städaren Pelle'] },
  bv: { e: '🧸', namn: ['Barnvakten Ella', 'Barnvakten Noah', 'Barnvakten Leila', 'Barnvakten Vera', 'Barnvakten Oskar'],
    pass: [{ h: 3, pr: 450, n: 'Ett par timmar' }, { h: 6, pr: 800, n: 'Hela kvällen' }, { h: 10, pr: 1200, n: 'Hela dagen' }] },
  svc: { e: '🛠️', pr: 700, dagar: 7, namn: ['Servicetekniker Rolf', 'Servicetekniker Rut', 'Servicetekniker Raj'] },
  hund: { e: '🦮', pr: 200, fast: 150, namn: ['Hundrastaren Lisa', 'Hundrastaren Ali', 'Hundrastaren Maja', 'Hundrastaren Jonte'] },   // fast: varje vardag kl 12
  trad: { e: '🌳', pr: 500, fast: 400, namn: ['Trädgårdsmästaren Gun', 'Trädgårdsmästaren Bo', 'Trädgårdsmästaren Amira'] },     // fast: varje lördag kl 10
};
const tj = () => G.tjanst || (G.tjanst = { bv: null, svc: 0 });
const tjHere = k => G.sims.find(x => x.service === k);
const tjQ = (n, a) => { a.uid = ++G.nid; n.q.push(a); }; // telefonens kö har ett tak på 6, besökarnas lista får vara längre
const tjKids = () => hh().filter(k => present(k) && (k.stage === 'bebis' || k.stage === 'barn'));
// Varje tjänst har en fast person (sparas i G.tjanst.pers[roll] = { name, g, look }), så samma barnvakt,
// städare osv. kommer varje gång, med samma utseende och sina arbetskläder.
const TJ_KVINNOR = new Set(['Aisha', 'Amal', 'Amira', 'Ella', 'Fatima', 'Gun', 'Ingrid', 'Leila', 'Lina', 'Lisa', 'Maja', 'Malin', 'Mirja', 'Nora', 'Rut', 'Saga', 'Stina', 'Sun', 'Tove', 'Vera', 'Yasmin', 'Zara']);
// arbetskläder per roll: plagg (OUTFITS) och färger (CLOTHC: oc = tröja, pc = byxor)
const TJ_KLADER = {
  stad: { outfit: 'overall', oc: 10, pc: 10 }, barnvakt: { outfit: 'cardigan', oc: 7, pc: 4 }, forskola: { outfit: 'tryck', oc: 2, pc: 4 },
  hemservice: { outfit: 'overall', oc: 4, pc: 8 }, hund: { outfit: 'jacka', oc: 3, pc: 11 }, trad: { outfit: 'flanell', oc: 3, pc: 11 },
  lax: { outfit: 'cardigan', oc: 11, pc: 8 }, frisor: { outfit: 'skjorta', oc: 8, pc: 8 }, massor: { outfit: 'polo', oc: 9, pc: 9 },
  kock: { outfit: 'skjorta', oc: 9, pc: 8 }, larm: { outfit: 'polo', oc: 8, pc: 8 }, vakt: { outfit: 'jacka', oc: 1, pc: 8 },
};
function tjPerson(roll, name) {
  const T = tj(); T.pers = T.pers || {};
  if (!T.pers[roll]) {
    const g = TJ_KVINNOR.has(String(name).split(' ').pop()) ? 'k' : 'm';
    const look = { ...randomLook(g, 'vuxen'), glasses: chance(.25) ? 1 : 0, ...(TJ_KLADER[roll] || {}) };
    T.pers[roll] = { name, g, look };
  }
  if (!T.pers[roll].id) T.pers[roll].id = ++G.nid;      // fast id: familjens relation till personen finns kvar mellan besöken
  return T.pers[roll];
}
function tjSpawn(k, name, roll = k) {
  const P = tjPerson(roll, name);
  const n = newSim({ stage: 'vuxen', role: 'service', name: P.name, g: P.g });
  n.look = JSON.parse(JSON.stringify(P.look));
  n.id = G.sims.some(x => x.id === P.id) ? ++G.nid : P.id; n.x = .5; n.y = SIDEWALK + .5; n.service = k; n.tjRoll = roll; G.sims.push(n);
  if (k === 'barnvakt') bvHalsa(n);
  return n;
}
Object.assign(MOODLETS, {
  stadat: { n: 'Någon annan städade', v: 5, emo: 'glad', dur: 360 },
  barnvakt: { n: 'Kul med barnvakten', v: 5, emo: 'glad', dur: 300 },
});

// ---- städaren: gör rent möbler, torkar pölar, slänger skämd mat och vattnar ----
A.stadklar = () => ({ k: 'stadklar', n: 'Städningen klar', e: '✨' });
EXTRA_PH.stadklar = s => [{ k: 'do', dur: 3, anim: 'wave', e: '✨', end: () => {
  G.food = G.food.filter(f => !f.spoiled);
  for (const o of G.objs) { if (o.water != null) o.water = 100; if (!o.broken) o.dirt = Math.min(o.dirt || 0, 5); }
  G.puddles = []; worldDirty = true;
  for (const m of hh()) if (present(m) && stageIdx(m) >= 2) addMood(m, 'stadat');
  toast('Städaren är klar: allt är rent och växterna är vattnade.', '🧹'); logEv('Städaren städade hemma.');
} }];
function callCleaner() {
  if (tjHere('stad')) { toast('Städaren är redan här.', '🧹'); return false; }
  if (!spend(TJ.stad.pr)) return false;
  const n = tjSpawn('stad', pick(TJ.stad.namn));
  const dirty = G.objs.filter(o => !o.hidden && !o.broken && (o.dirt || 0) >= 25).sort((a, b) => b.dirt - a.dirt).slice(0, 8);
  for (const o of dirty) tjQ(n, A.cleanobj(o));
  for (const p of G.puddles.slice(0, 4)) tjQ(n, A.mop(p));
  tjQ(n, A.stadklar()); tjQ(n, A.leave());
  toast(`${n.name} är på väg (${kr(TJ.stad.pr)}).`, '📞'); return true;
}

// ---- barnvakten: sköter bebisen och tar hand om barnen så länge bokningen gäller ----
A.bvkid = (kid, typ) => ({ k: 'bvkid', kid: kid.id, typ, n: typ === 'mat' ? 'Mellanmål' : 'Leka', e: typ === 'mat' ? '🥪' : '🧩' });
EXTRA_PH.bvkid = (s, a) => {
  const k = simById(a.kid); if (!k || !present(k)) return null;
  const x = Math.floor(k.x), y = Math.floor(k.y), goals = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  return [{ k: 'walk', goals }, { k: 'do', dur: a.typ === 'mat' ? 12 : 25, anim: a.typ === 'mat' ? 'use' : 'talk', e: a.e, faceTo: [k.x, k.y],
    end: s2 => {
      if (a.typ === 'mat') k.needs.hunger = clamp(k.needs.hunger + 45, 0, 100);
      else { k.needs.noje = clamp(k.needs.noje + 30, 0, 100); k.needs.socialt = clamp(k.needs.socialt + 30, 0, 100); addMood(k, 'barnvakt'); }
      bvBand(k, s2, a.typ === 'mat' ? 2 : 5);
      const r = rel(s2, k); r.met = 1; r.f = clamp(r.f + 3, -100, 100); bubble(k, a.typ === 'mat' ? '😋' : '😄', 2);
    } }];
};
A.bvvanta = () => ({ k: 'bvvanta', n: 'Håller koll', e: '👀' });
EXTRA_PH.bvvanta = () => { // stannar nära barnen och håller koll
  const k = tjKids()[0], ph = [{ k: 'do', dur: 15, anim: null, e: '👀' }];
  if (k) { const x = Math.floor(k.x), y = Math.floor(k.y); ph.unshift({ k: 'walk', goals: [[x + 1, y + 1], [x - 1, y + 1], [x + 1, y - 1], [x - 1, y - 1], [x + 2, y], [x, y + 2]] }); }
  return ph;
};
function bvBook(p) {
  const T = tj(); if (T.bv && T.bv.until > G.t) { toast('Barnvakten är redan bokad.', '🧸'); return false; }
  if (!tjKids().length) { toast('Det finns inga barn hemma att passa.', '🧸'); return false; }
  if (!spend(p.pr)) return false;
  T.bv = { until: G.t + p.h * 60, name: tjPerson('barnvakt', pick(TJ.bv.namn)).name, roll: 'barnvakt' };
  tjSpawn('barnvakt', T.bv.name);
  toast(`${T.bv.name} kommer och passar barnen i ${p.h} timmar (${kr(p.pr)}).`, '🧸'); logEv(`${T.bv.name} passade barnen.`); return true;
}
// ---- barnen lär känna barnvakten: bandet växer för varje lek och mellanmål, och en favorit hälsas med glädje ----
Object.assign(MOODLETS, {
  favoritbarnvakt: { n: 'Favoritbarnvakten är här', e: '😍', v: 6, emo: 'glad', dur: 240 },
  okandbarnvakt: { n: 'Ny barnvakt', e: '🙈', v: -2, emo: 'generad', dur: 60 },
});
function bvBand(k, s, v) { const r = rel(k, s); r.met = 1; r.f = clamp(r.f + v, -100, 100); }
function bvHalsa(n) {
  const kids = tjKids().filter(k => k.stage !== 'bebis' && !asleep(k));
  let fav = 0;
  for (const k of kids) {
    const r = rel(k, n);
    if (r.f >= 30) { fav++; addMood(k, 'favoritbarnvakt'); bubble(k, '😍', 3, 'say'); emit(k, 'barnvakt'); }
    else if (!r.met) { addMood(k, 'okandbarnvakt'); bubble(k, '🙈', 3); r.met = 1; }
    else bubble(k, '👋', 2, 'say');
  }
  if (fav && !QUIET) toast(`${fav > 1 ? 'Barnen' : kids.find(k => rel(k, n).f >= 30).name} blir jätteglad${fav > 1 ? 'a' : ''}: ${n.name.split(' ').pop()} är här!`, '😍');
}
// barnen önskar sig ett besök av favoritbarnvakten (en önskan, och de frågar föräldrarna på kvällen)
function bvFavorit(k) {
  const P = (tj().pers || {});
  for (const roll of ['barnvakt', 'forskola']) { const Q = P[roll]; if (Q && Q.id && ((G.rels[relKey(k.id, Q.id)] || {}).f || 0) >= 30) return Q; }
  return null;
}
WISHES.push({ id: 'w_barnvakt', t: 'Träffa favoritbarnvakten', e: '😍', ev: 'barnvakt', p: 120, kid: 1, need: s => !!bvFavorit(s) });
function bvFraga() {
  const B = tj().bv; if (B && B.until > G.t) return;
  const vuxen = hh().find(x => isAdult(x) && present(x) && !asleep(x)); if (!vuxen) return;
  for (const k of tjKids()) {
    if (k.stage === 'bebis' || !present(k) || asleep(k) || !(k.wishes || []).includes('w_barnvakt') || !chance(.5)) continue;
    const Q = bvFavorit(k); if (!Q) continue;
    bubble(k, '😍', 3, 'say');
    if (!QUIET) toast(`${k.name} frågar ${vuxen.name}: "Kan ${Q.name.split(' ').pop()} komma och passa mig snart?"`, '🧸', k);
    return;      // en fråga per kväll räcker
  }
}
function bvHejda(s) { for (const k of tjKids()) if (k.stage !== 'bebis' && !asleep(k) && rel(k, s).f >= 30) bubble(k, '👋', 3, 'say'); }
function bvNext(s) {
  // bebisen först (det som är lägst), sedan barnen: hungriga får mellanmål, uttråkade får leka
  let best = null, sc = 0;
  for (const o of G.objs) if (o.baby) { const b = simById(o.baby); if (!b) continue;
    for (const [k, id] of [['hunger', 'b_mata'], ['hygien', 'b_blojor'], ['socialt', 'b_gosa'], ['energi', 'b_vagga']]) if (b.needs[k] < 60 && 100 - b.needs[k] > sc) { sc = 100 - b.needs[k]; best = A.use(o, id); } }
  for (const k of tjKids()) { if (k.stage === 'bebis' || asleep(k) || (k.cur && k.cur.k === 'eat')) continue;
    if (k.needs.hunger < 45 && 90 - k.needs.hunger > sc) { sc = 90 - k.needs.hunger; best = A.bvkid(k, 'mat'); }
    else if (Math.min(k.needs.noje, k.needs.socialt) < 55 && 70 - Math.min(k.needs.noje, k.needs.socialt) > sc) { sc = 70 - Math.min(k.needs.noje, k.needs.socialt); best = A.bvkid(k, 'lek'); } }
  return best || A.bvvanta();
}
function bvMinute() {
  const T = tj(), B = T.bv; if (!B) return;
  const s = tjHere('barnvakt');
  if (G.t >= B.until) { T.bv = null; if (s) { s.q = [A.leave()]; toast(`${s.name} har gått hem.`, '🧸'); bvHejda(s); } return; }
  // bebisarna knyter an till den som sköter dem
  if (s && Math.floor(G.t) % 60 === 0) for (const k of tjKids()) if (k.stage === 'bebis') bvBand(k, s, 1);
  if (!s) tjSpawn('barnvakt', B.name, B.roll || 'barnvakt');  // efter en laddning
}
{
  // barnvakten får sköta bebisen, städaren får vattna
  const _ia = itAllowed;
  itAllowed = function (s, id, o) {
    if (s.service === 'barnvakt' && IT[id] && IT[id].special === 'baby') return !!(o && o.baby && simById(o.baby)) && !(o && o.broken);
    return _ia.apply(this, arguments);
  };
  const _ts = tickService;
  tickService = function (s, dt) {
    if (s.service === 'barnvakt' && !s.cur && !s.q.length) { const B = tj().bv; s.q.push(B && G.t < B.until ? bvNext(s) : A.leave()); }
    return _ts.apply(this, arguments);
  };
}

// ---- hemservicen: lagar allt som är trasigt och ser över hemmet (färre saker går sönder en vecka) ----
A.svcklar = () => ({ k: 'svcklar', n: 'Service klar', e: '✅' });
EXTRA_PH.svcklar = s => [{ k: 'do', dur: 10, anim: 'type', e: '📋', end: () => {
  tj().svc = G.t + TJ.svc.dagar * 1440;
  toast(`Hemservicen är klar. Det mesta håller bättre de närmaste ${TJ.svc.dagar} dagarna.`, '🛠️'); logEv('Hemservice: hemmet sågs över.');
} }];
function callService() {
  if (tjHere('hemservice') || G.sims.some(x => x.service === 'repair')) { toast('Hemservicen är redan på väg.', '🛠️'); return false; }
  if (!spend(TJ.svc.pr)) return false;
  const n = tjSpawn('hemservice', pick(TJ.svc.namn));
  for (const o of G.objs.filter(o => o.broken).slice(0, 6)) tjQ(n, A.repair(o));
  const el = G.objs.filter(o => !o.broken && OBJ[o.t] && OBJ[o.t].el); if (el.length) tjQ(n, A.cleanobj(pick(el)));  // ser över en apparat
  tjQ(n, A.svcklar()); tjQ(n, A.leave());
  toast(`${n.name} är på väg (${kr(TJ.svc.pr)}).`, '📞'); return true;
}
{
  // skyddet från hemservicen: tre av fyra saker som skulle gå sönder klarar sig
  const _bo = breakObj;
  breakObj = function (o) { if ((tj().svc || 0) > G.t && chance(.75)) { o.brokeAt = G.t; return; } return _bo.apply(this, arguments); };
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); if (G) try { bvMinute(); fastMinute(); if (Math.floor(minOfDay()) === 18 * 60 + 30) bvFraga(); } catch (e) { console.warn(e); } };
}

// ---- telefonen: knapparna i appen Hemservice ----
function bvModal() {
  const T = tj(), B = T.bv && T.bv.until > G.t ? T.bv : null;
  modal(`<h2>🧸 Barnvakt</h2>${B ? `<p class="sub">${B.name} är här till ${String(Math.floor(B.until % 1440 / 60)).padStart(2, '0')}:${String(Math.floor(B.until % 60)).padStart(2, '0')}.</p>` : '<p class="sub">Barnvakten matar, byter blöjor och nattar bebisen, och ger barnen mellanmål och leker med dem.</p>'}
    <div class="phone">${B ? '<button id="bv-hem"><span>🏠</span>Skicka hem barnvakten<small>Ingen återbetalning</small></button>' : TJ.bv.pass.map((p, i) => `<button id="bv-${i}"${G.money < p.pr ? ' disabled' : ''}><span>🕒</span>${p.n}<small>${p.h} timmar · ${kr(p.pr)}</small></button>`).join('')}</div>
    <div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  if (B) $('#bv-hem').onclick = () => { T.bv.until = G.t; bvMinute(); closeModal(); };
  else TJ.bv.pass.forEach((p, i) => { $('#bv-' + i).onclick = () => { if (bvBook(p)) closeModal(); }; });
}
{
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-bv')) return;
    const B = tj().bv && tj().bv.until > G.t, kids = tjKids().length, svc = (tj().svc || 0) > G.t, br = G.objs.filter(o => o.broken).length;
    ph.insertAdjacentHTML('beforeend', `<button id="ph-bv"><span>🧸</span>Barnvakt<small>${B ? 'Passar barnen just nu' : kids ? 'Från ' + kr(TJ.bv.pass[0].pr) + ' · sköter barnen' : 'Inga barn hemma'}</small></button>
      <button id="ph-svc"><span>🛠️</span>Ring service<small>${kr(TJ.svc.pr)} · ${br ? 'lagar ' + br + ' trasig' + (br > 1 ? 'a' : '') + ' och ' : ''}ser över hemmet${svc ? ' (skyddat nu)' : ''}</small></button>`);
    const T = tj(), dog = (G.pets || []).some(p => p.kind === 'hund'), H = home2(), tr = ['klippa', 'kratta', 'skotta'].filter(k => CHORES[k].need(H)).length;
    ph.insertAdjacentHTML('beforeend', `<button id="ph-hund"><span>🦮</span>Hundrastare<small>${!dog ? 'Ingen hund i familjen' : kr(TJ.hund.pr) + ' · en timmes promenad' + (T.hund ? ' · fast varje vardag' : '')}</small></button>
      <button id="ph-trad"><span>🌳</span>Trädgårdsmästare<small>${kr(TJ.trad.pr)} · ${tr ? tr + ' syssl' + (tr > 1 ? 'or' : 'a') + ' väntar' : 'klipper, krattar, skottar och vattnar'}${T.trad ? ' · fast varje lördag' : ''}</small></button>`);
    $('#ph-hund').onclick = () => fastModal('hund');
    $('#ph-trad').onclick = () => fastModal('trad');
    const larm = hasAlarm(), hundar = (G.pets || []).filter(p => p.kind === 'hund'), otranad = hundar.filter(p => !p.vakthund);
    ph.insertAdjacentHTML('beforeend', `<button id="ph-larm"><span>🚨</span>Inbrottslarm<small>${larm ? 'Installerat · tjuvar håller sig borta' : kr(TJ.larm.pr) + ' · installeras i dag'}</small></button>
      <button id="ph-vakt"><span>🐕‍🦺</span>Vakthundskurs<small>${!hundar.length ? 'Ingen hund i familjen' : !otranad.length ? 'Hunden är utbildad vakthund' : kr(TJ.vakt.pr) + ' · instruktören kommer hem'}</small></button>`);
    $('#ph-larm').onclick = () => { if (callLarm()) closeModal(); };
    $('#ph-vakt').onclick = () => { if (callVaktkurs()) closeModal(); };
    $('#ph-bv').onclick = () => bvModal();
    $('#ph-svc').onclick = () => { if (callService()) closeModal(); };
  };
}

// ---- hundrastaren: hämtar hunden, går en timmes promenad och lämnar tillbaka den ----
// Rastaren är borta som en vanlig promenad (awayKind 'promenad'), så returnHome → petWalkHome ger hunden lek och kärlek.
// Försvinner rastaren (laddning) kommer hunden hem av sig själv (tickPet).
A.rasta = p => ({ k: 'rasta', pet: p.id, n: 'Rasta ' + p.name, e: '🦮' });
EXTRA_PH.rasta = (s, a) => {
  const p = petById(a.pet); if (!p || p.state !== 'here') return null;
  return [{ k: 'walk', goals: () => petAround(p) },
    { k: 'do', dur: 2, anim: 'use', e: '🦮', faceTo: () => [p.x, p.y], start: () => { p.lockUntil = G.t + 3; } },
    { k: 'fn', fn: () => { p.lockUntil = 0; p.act = { k: 'follow', who: s.id, until: G.t + 60 }; } },
    { k: 'walk', goals: [[0, SIDEWALK], [W - 1, SIDEWALK]] },
    { k: 'fn', fn: s2 => { s2.state = 'away'; s2.awayKind = 'promenad'; s2.awayStart = G.t; s2.awayUntil = G.t + 60; s2.walkPet = p.id; p.state = 'away'; p.walker = s2.id; p.act = null; p.path = null; } }];
};
function callDogWalker(auto) {
  if (tjHere('hund')) { if (!auto) toast('Hundrastaren är redan här.', '🦮'); return false; }
  const dogs = petsHere().filter(p => p.kind === 'hund' && !(p.stage === 'unge' && p.age < 1));
  if (!dogs.length) { if (!auto) toast('Det finns ingen hund hemma att rasta.', '🦮'); return false; }
  const pr = auto ? TJ.hund.fast : TJ.hund.pr; if (!spend(pr, !auto)) return false;
  const n = tjSpawn('hund', pick(TJ.hund.namn)), d = dogs.sort((a, b) => a.needs.lek - b.needs.lek)[0];
  tjQ(n, A.rasta(d)); tjQ(n, A.leave());
  toast(`${n.name} kommer och tar ut ${d.name} på promenad (${kr(pr)}).`, '🦮'); return true;
}

// ---- trädgårdsmästaren: klipper gräset, krattar löven, skottar snö och vattnar växterna ----
A.tradklar = () => ({ k: 'tradklar', n: 'Trädgården klar', e: '🌳' });
EXTRA_PH.tradklar = () => [{ k: 'do', dur: 3, anim: 'wave', e: '🌳', end: () => {
  for (const o of G.objs) if (o.water != null) o.water = 100;
  worldDirty = true; toast('Trädgårdsmästaren är klar: trädgården är fin och växterna är vattnade.', '🌳'); logEv('Trädgårdsmästaren skötte trädgården.');
} }];
function callGardener(auto) {
  if (tjHere('trad')) { if (!auto) toast('Trädgårdsmästaren är redan här.', '🌳'); return false; }
  const H = home2(), jobb = ['skotta', 'klippa', 'kratta'].filter(k => CHORES[k].need(H) && gardenTiles(k).length), torr = G.objs.some(o => o.water != null && o.water < 70);
  if (!jobb.length && !torr) { if (!auto) toast('Trädgården ser redan fin ut, det finns inget att göra.', '🌳'); return false; }
  const pr = auto ? TJ.trad.fast : TJ.trad.pr; if (!spend(pr, !auto)) return false;
  const n = tjSpawn('trad', pick(TJ.trad.namn));
  for (const k of jobb) tjQ(n, A.garden(k));
  tjQ(n, A.tradklar()); tjQ(n, A.leave());
  toast(`${n.name} är på väg (${kr(pr)}).`, '📞'); return true;
}
// fasta abonnemang: hundrastaren varje vardag kl 12, trädgårdsmästaren varje lördag kl 10 (betalas när de kommer)
function fastMinute() {
  const T = tj(), m = minOfDay(), wd = weekday();
  if (T.hund && m === 12 * 60 && wd >= 1 && wd <= 5) callDogWalker(true);
  if (T.trad && m === 10 * 60 && wd === 6) callGardener(true);
}
function fastModal(k) {
  const T = tj(), D = TJ[k], hund = k === 'hund';
  modal(`<h2>${D.e} ${hund ? 'Hundrastare' : 'Trädgårdsmästare'}</h2>
    <p class="sub">${hund ? 'Hundrastaren hämtar hunden och går en timmes promenad. Hunden kommer hem glad och trött.' : 'Trädgårdsmästaren klipper gräset, krattar löven, skottar snö och vattnar växterna.'}</p>
    <div class="phone"><button id="tj-nu"><span>📞</span>${hund ? 'En promenad nu' : 'Kom i dag'}<small>${kr(D.pr)}</small></button>
    <button id="tj-fast"><span>${T[k] ? '✖️' : '📅'}</span>${T[k] ? 'Säg upp det fasta' : hund ? 'Varje vardag kl 12' : 'Varje lördag kl 10'}<small>${T[k] ? 'Slutar komma' : kr(D.fast) + ' per gång, betalas när ' + (hund ? 'rastaren' : 'trädgårdsmästaren') + ' kommer'}</small></button></div>
    <div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $('#tj-nu').onclick = () => { if (hund ? callDogWalker() : callGardener()) closeModal(); };
  $('#tj-fast').onclick = () => { T[k] = !T[k]; toast(T[k] ? (hund ? 'Hundrastaren kommer varje vardag kl 12.' : 'Trädgårdsmästaren kommer varje lördag kl 10.') : 'Det fasta är uppsagt.', D.e); closeModal(); };
}

// ---- besök hos en person: läxhjälp, hemfrisör och massör ----
// Personalen går fram till personen, som får en egen handling först i kön (står still och tar emot), och effekten kommer när den är klar.
Object.assign(TJ, {
  lax: { e: '📚', pr: 350, dur: 60, namn: ['Läraren Ingrid', 'Läraren Samir', 'Läraren Tove'], titel: 'Läxhjälp' },
  frisor: { e: '💇', pr: 450, dur: 30, namn: ['Frisören Nora', 'Frisören Kalle', 'Frisören Yasmin'], titel: 'Hemfrisör' },
  massor: { e: '💆', pr: 600, dur: 45, namn: ['Massören Lina', 'Massören Erik', 'Massören Sun'], titel: 'Massör' },
  kock: { e: '👨‍🍳', pr: 650, namn: ['Kocken Anton', 'Kocken Mirja', 'Kocken Paolo'], titel: 'Hemkock' },
  forskola: { e: '🏫', h: 90, namn: ['Dagbarnvakten Stina', 'Dagbarnvakten Hugo', 'Dagbarnvakten Amal'] },   // h: kr per timme
});
Object.assign(MOODLETS, {
  laxhjalp: { n: 'Fattade äntligen', v: 5, emo: 'stolt', dur: 480 },
  massage: { n: 'Avslappnande massage', v: 8, emo: 'glad', dur: 600 },
  hemkock: { n: 'Lagad mat av en riktig kock', v: 6, emo: 'glad', dur: 480 },
  socoro: { n: 'Brev från socialtjänsten', v: -8, emo: 'spand', dur: 1440 },
});
// tid för kunden: står still och tar emot
A.tjkund = (k, dur) => ({ k: 'tjkund', kind: k, dur, n: TJ[k].titel, e: TJ[k].e, user: false });
EXTRA_PH.tjkund = (s, a) => [{ k: 'do', dur: a.dur, anim: a.kind === 'lax' ? 'read' : null, e: a.kind === 'lax' ? '📝' : TJ[a.kind].e, eff: a.kind === 'massor' ? { komfort: 1.2, energi: .3 } : a.kind === 'lax' ? { noje: -.1 } : { komfort: .2 } }];
A.tjgor = (k, t) => ({ k: 'tjgor', kind: k, who: t.id, n: TJ[k].titel, e: TJ[k].e });
EXTRA_PH.tjgor = (s, a) => {
  const t = simById(a.who); if (!t || !present(t)) return null;
  const D = TJ[a.kind], x = Math.floor(t.x), y = Math.floor(t.y);
  return [{ k: 'walk', goals: [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1], [x + 1, y + 1], [x - 1, y - 1]] },
    { k: 'fn', fn: () => { if (t.cur) cancelCur(t); queue(t, A.tjkund(a.kind, D.dur), true); } },  // personen avbryter det hen gör och tar emot
    { k: 'do', dur: D.dur, anim: a.kind === 'lax' ? 'talk' : 'use', e: D.e, faceTo: () => [t.x, t.y],
      end: s2 => {
        if (t.cur && t.cur.k === 'tjkund') cancelCur(t);
        if (Math.hypot(t.x - s2.x, t.y - s2.y) > 3) { toast(`${t.name} gick därifrån, så ${s2.name} gick hem.`, D.e, t); return; }
        if (a.kind === 'lax') { if (t.school) t.school.perf = clamp(t.school.perf + 18, 0, 100); gainSkill(t, 'logik', 30); t.hw = dayOf(); addMood(t, 'laxhjalp'); toast(`${t.name} har pluggat med ${s2.name}. Betyget nu: ${t.school ? grade(t.school.perf) : '–'}.`, '📚', t); }
        if (a.kind === 'frisor') { const pool = HAIRS.map(h => h[0]).filter(h => h !== t.look.hair && h !== 'flint'); t.look.hair = pick(pool); UI.simsKey = ''; const hd = $('#phead'); if (hd) hd.dataset.k = ''; addMood(t, 'nyfrisyr'); toast(`${t.name} har fått en ny frisyr: ${HAIRS.find(h => h[0] === t.look.hair)[1].toLowerCase()}.`, '💇', t); }
        if (a.kind === 'massor') { addMood(t, 'massage'); t.needs.komfort = 100; toast(`${t.name} är helt avslappnad efter massagen.`, '💆', t); }
        const r = rel(s2, t); r.met = 1; r.f = clamp(r.f + 3, -100, 100); bubble(t, '😊', 2);
      } }];
};
function callVisit(k, t) {
  const D = TJ[k]; t = t || selSim();
  if (!t || !present(t) || t.role !== 'hh') { toast('Välj någon i familjen som är hemma.', D.e); return false; }
  if (k === 'lax' && !t.school) { toast(`${t.name} går inte i skolan. Välj ett barn eller en tonåring.`, '📚'); return false; }
  if (t.stage === 'bebis') { toast('Det går inte med en bebis.', D.e); return false; }
  if (tjHere(k)) { toast(`${D.titel} är redan här.`, D.e); return false; }
  if (!spend(D.pr)) return false;
  const n = tjSpawn(k, pick(D.namn)); tjQ(n, A.tjgor(k, t)); tjQ(n, A.leave());
  toast(`${n.name} är på väg till ${t.name} (${kr(D.pr)}).`, '📞'); return true;
}

// ---- hemkocken: lagar en riktig middag till hela familjen vid spisen ----
A.kocka = () => ({ k: 'kocka', n: 'Laga middag', e: '🍳' });
EXTRA_PH.kocka = s => {
  const st = G.objs.find(o => OBJ[o.t].stove && !o.broken); if (!st) return null; const t = freeAround(st); if (!t.length) return null;
  return [{ k: 'walk', goals: t }, { k: 'do', dur: 45, anim: 'cook', e: '🍳', faceTo: objCenter(st), start: () => { st.on = 1; },
    end: () => {
      st.on = 0;
      const n = Math.max(2, hh().filter(x => present(x) && x.stage !== 'bebis').length + 1), dish = pick(['Lax med dillpotatis', 'Hemlagad lasagne', 'Köttbullar med lingon', 'Thaicurry', 'Biff med bearnaise', 'Svamprisotto']);
      const f = placeFood(st, { n, q: 85 + rnd(12), name: dish, kock: 1 });
      for (const m of hh()) if (present(m) && m.stage !== 'bebis') addMood(m, 'hemkock');
      toast(`Middagen är klar: ${dish} till ${n}!`, '🍽️'); logEv(`Hemkocken lagade ${dish.toLowerCase()}.`); if (f) worldDirty = true;
    } }];
};
function callChef() {
  if (tjHere('kock')) { toast('Kocken är redan här.', '👨‍🍳'); return false; }
  if (!G.objs.some(o => OBJ[o.t].stove && !o.broken)) { toast('Kocken behöver en spis som fungerar.', '👨‍🍳'); return false; }
  if (!spend(TJ.kock.pr)) return false;
  const n = tjSpawn('kock', pick(TJ.kock.namn)); tjQ(n, A.kocka()); tjQ(n, A.leave());
  toast(`${n.name} kommer och lagar middag (${kr(TJ.kock.pr)}).`, '📞'); return true;
}

// ---- förskolan: dagbarnvakt som kommer av sig själv på vardagar när alla vuxna är borta, och följden för ensamma barn ----
const tjVuxenHemma = () => hh().some(x => present(x) && stageIdx(x) >= 2);
function forskolaMinute() {
  const T = tj(), kids = tjKids(); if (!kids.length || tjVuxenHemma() || G.sitterUntil > G.t) { T.ensam = 0; return; }   // (barnvakten under en resa är redan betald, travel.js)
  if (T.bv && T.bv.until > G.t) return;   // barnvakten är här
  if (omsPassa()) return;   // en bebis passas alltid (omsorg.js)
  const wd = weekday(), h = hourOf();
  if (T.forskola && wd >= 1 && wd <= 5 && h >= 7 && h < 18) {
    // bokas till den första vuxna kommer hem (högst 10 timmar), betalas per timme
    const back = hh().filter(x => stageIdx(x) >= 2 && x.state === 'away' && x.awayUntil).map(x => x.awayUntil), until = Math.min(G.t + 600, back.length ? Math.min(...back) + 15 : G.t + 240);
    const pr = Math.ceil((until - G.t) / 60) * TJ.forskola.h; spend(pr, false);
    T.bv = { until, name: tjPerson('forskola', pick(TJ.forskola.namn)).name, roll: 'forskola' }; tjSpawn('barnvakt', T.bv.name, 'forskola'); T.ensam = 0;
    toast(`${T.bv.name} tar hand om barnen tills någon kommer hem (${kr(pr)}).`, '🏫'); return;
  }
  // ensamma barn: efter 1,5 timme ringer en granne socialtjänsten (högst en gång i veckan)
  T.ensam = (T.ensam || 0) + 1;
  if (T.ensam === 90 && G.t - (T.soc || -1e9) > 7 * 1440) {
    T.soc = G.t; T.socN = (T.socN || 0) + 1; const H = home2();
    H.mail.push({ k: 'soc', e: '📋', t: T.socN > 1 ? 'Brev från socialtjänsten: ”Vi har fått en ny orosanmälan om att barnen lämnas ensamma. Vi kommer på ett hembesök. Boka barnvakt eller förskola i appen Hemservice.”' : 'Brev från socialtjänsten: ”En granne har hört av sig om att barnen är ensamma hemma. Små barn behöver en vuxen hemma. Barnvakt och förskola finns i appen Hemservice.”' });
    for (const m of hh()) if (stageIdx(m) >= 2) addMood(m, 'socoro');
    toast('En granne såg att barnen är ensamma hemma och ringde socialtjänsten.', '📋'); logEv('Socialtjänsten fick en orosanmälan om att barnen var ensamma.');
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); if (G) try { forskolaMinute(); } catch (e) { console.warn(e); } };
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-lax')) return;
    const s = selSim(), T = tj();
    ph.insertAdjacentHTML('beforeend', `<button id="ph-lax"><span>📚</span>Läxhjälp<small>${kr(TJ.lax.pr)} · en timme${s && s.school ? ' med ' + s.name + ' (betyg ' + grade(s.school.perf) + ')' : ' · välj ett skolbarn först'}</small></button>
      <button id="ph-kock"><span>👨‍🍳</span>Hemkock<small>${kr(TJ.kock.pr)} · lagar middag till hela familjen</small></button>
      <button id="ph-fsk"><span>🏫</span>Förskola<small>${T.forskola ? 'På · ' : ''}${kr(TJ.forskola.h)} i timmen när alla vuxna är borta på vardagar</small></button>
      <button id="ph-frisor"><span>💇</span>Hemfrisör<small>${kr(TJ.frisor.pr)} · ny frisyr${s ? ' till ' + s.name : ''}</small></button>
      <button id="ph-massor"><span>💆</span>Massör<small>${kr(TJ.massor.pr)} · avslappning${s ? ' för ' + s.name : ''}</small></button>`);
    $('#ph-lax').onclick = () => { if (callVisit('lax')) closeModal(); };
    $('#ph-kock').onclick = () => { if (callChef()) closeModal(); };
    $('#ph-frisor').onclick = () => { if (callVisit('frisor')) closeModal(); };
    $('#ph-massor').onclick = () => { if (callVisit('massor')) closeModal(); };
    $('#ph-fsk').onclick = () => { T.forskola = !T.forskola; toast(T.forskola ? 'Förskolan är bokad: en dagbarnvakt kommer på vardagar när alla vuxna är borta.' : 'Förskolan är uppsagd.', '🏫'); closeModal(); };
  };
}

// ---- inbrottsskydd: larmteknikern installerar larmet, hundinstruktören håller en vakthundskurs hemma ----
Object.assign(TJ, {
  larm: { e: '🚨', pr: 1500, namn: ['Larmteknikern Sven', 'Larmteknikern Aisha', 'Larmteknikern Tomas'] },
  vakt: { e: '🐕‍🦺', pr: 1200, namn: ['Hundinstruktören Malin', 'Hundinstruktören Kenneth', 'Hundinstruktören Zara'] },
});
A.larmin = () => ({ k: 'larmin', n: 'Installera larm', e: '🚨', user: false });
EXTRA_PH.larmin = () => { const d = frontDoor(); return [{ k: 'walk', goals: [[d[0], d[1] - 1], [d[0] - 1, d[1] - 1], [d[0] + 1, d[1] - 1]] },
  { k: 'do', dur: 30, anim: 'use', e: '🔧', end: () => {
    if (!hasAlarm() && autoPlace('larm', [d[0], d[1] - 1], true)) { worldDirty = true; toast('Inbrottslarmet är installerat. Tjuvar håller sig borta, och om någon ändå försöker larmas polisen.', '🚨'); logEv('Ett inbrottslarm installerades hemma.'); }
    else if (!hasAlarm()) { earn(TJ.larm.pr); toast('Larmteknikern hittade ingen plats för larmet. Pengarna är tillbaka.', '🚨'); }
  } }]; };
function callLarm() {
  if (hasAlarm()) { toast('Huset har redan ett inbrottslarm.', '🚨'); return false; }
  if (tjHere('larm')) { toast('Larmteknikern är redan här.', '🚨'); return false; }
  if (!spend(TJ.larm.pr, true)) return false;
  const n = tjSpawn('larm', pick(TJ.larm.namn)); tjQ(n, A.larmin()); tjQ(n, A.leave());
  toast(`${n.name} är på väg för att installera larmet (${kr(TJ.larm.pr)}).`, '📞'); return true;
}
A.vaktkurs = p => ({ k: 'vaktkurs', pet: p.id, n: 'Vakthundskurs', e: '🐕‍🦺', user: false });
EXTRA_PH.vaktkurs = (s, a) => { const p = petById(a.pet); if (!p || p.state !== 'here') return null;
  return [{ k: 'walk', goals: () => petAround(p) },
    { k: 'do', dur: 90, anim: 'talk', e: '🐕‍🦺', faceTo: () => [p.x, p.y],
      start: () => { p.path = null; p.lockUntil = G.t + 92; p.act = { k: 'kurs', anim: 'sit', dur: 90, started: true, t: 0, e: '🎓' }; petBubble(p, '🎓', 3); },
      end: () => { p.lockUntil = 0; p.vakthund = 1; p.act = { k: 'berom', anim: 'happy', dur: 5, started: true, t: 0 }; petBubble(p, '🏅', 3); petNeed(p, 'lek', 20);
        toast(`${p.name} är nu en utbildad vakthund och märker tjuvar mycket lättare.`, '🐕‍🦺'); logEv(`${p.name} gick en vakthundskurs.`); } }]; };
function callVaktkurs() {
  const dogs = petsHere().filter(p => p.kind === 'hund' && !p.vakthund && !(p.stage === 'unge' && p.age < 1));
  if (!dogs.length) { toast((G.pets || []).some(p => p.kind === 'hund' && p.vakthund) ? 'Hunden är redan utbildad vakthund.' : 'Det finns ingen hund hemma som kan gå kursen.', '🐕‍🦺'); return false; }
  if (tjHere('vakt')) { toast('Hundinstruktören är redan här.', '🐕‍🦺'); return false; }
  if (!spend(TJ.vakt.pr, true)) return false;
  const n = tjSpawn('vakt', pick(TJ.vakt.namn)); tjQ(n, A.vaktkurs(dogs[0])); tjQ(n, A.leave());
  toast(`${n.name} kommer och tränar ${dogs[0].name} till vakthund (${kr(TJ.vakt.pr)}).`, '📞'); return true;
}
