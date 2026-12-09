/* Liv_Sim 2 – stora livshändelser som riktiga stunder.
   Födelsedagskalas, bröllop, studentfest, avtackning och minnesstund blir fester med pynt, tårta och
   gäster. Mitt i festen samlas alla kring huvudpersonen för höjdpunkten: ljusen blåses ut, löftena sägs,
   mössan kastas eller ljusen tänds. Stunden fotograferas till minnesalbumet. */
'use strict';

// ---- festtyperna --------------------------------------------------------------------------------------------
// g gäster · mins längd · peak minuter in i festen då höjdpunkten börjar · out utomhus om vädret tillåter
const FETE = {
  kalas: { n: 'Födelsedagskalas', e: '🎂', g: 5, mins: 240, peak: 55, late: 0, out: 0, cake: 1, k: 'liv',
    main: { anim: 'jump', e: '🎂' }, crowd: { anim: 'sing', e: '🎶' } },
  brollop: { n: 'Bröllop', e: '💒', g: 6, mins: 360, peak: 45, late: 1, out: 1, cake: 1, k: 'karlek',
    main: { anim: 'cuddle', e: '💍' }, crowd: { anim: 'wave', e: '👏' } },
  studenten: { n: 'Studentfest', e: '🎓', g: 5, mins: 300, peak: 40, late: 1, out: 1, cake: 1, k: 'liv',
    main: { anim: 'jump', e: '🎓' }, crowd: { anim: 'wave', e: '👏' } },
  pension: { n: 'Avtackning', e: '🌅', g: 3, mins: 180, peak: 40, late: 0, out: 1, cake: 1, k: 'jobb',
    main: { anim: 'talk', e: '🎤' }, crowd: { anim: 'wave', e: '👏' } },
  begravning: { n: 'Minnesstund', e: '🕯️', g: 4, mins: 180, peak: 35, late: 0, out: 1, cake: 0, k: 'liv',
    main: { anim: 'talk', e: '🕯️' }, crowd: { anim: null, e: '🕊️' } }
};
// samma motor som vanliga fester (gäster, betyg, slut) men de syns inte i festmenyn
for (const [k, F] of Object.entries(FETE)) PARTIES[k] = { n: F.n, e: F.e, g: F.g, pr: 0, mins: F.mins, late: F.late, hide: 1 };
Object.assign(MOODLETS, {
  kalas: { n: 'Hade födelsedagskalas', v: 18, emo: 'strålande', dur: 1440 },
  festhojd: { n: 'En stund att minnas', v: 15, emo: 'glad', dur: 720 },
  fint_farval: { n: 'Ett fint farväl', v: 8, emo: 'ledsen', dur: 1440 },
  avtackad: { n: 'Blev avtackad', v: 16, emo: 'glad', dur: 1440 }
});
const feteNow = () => { const P = hood().party; return P && FETE[P.k] ? P : null; };
const feteName = P => FETE[P.k].n;

// ---- planera -----------------------------------------------------------------------------------------------
// fester hålls på dagen: hamnar beslutet på kvällen eller natten blir det nästa eftermiddag
function feteStart(k, s, o = {}) {
  if (!s || !FETE[k]) return '';
  const H = hood(), q = H.feteQ || (H.feteQ = []);
  if (q.some(x => x.k === k && x.sid === s.id)) return '';
  // efter en pågående fest eller en annan planerad, och bara mellan lo och hi på dagen
  const lo = k === 'begravning' ? 10 : 9, hi = k === 'begravning' ? 16 : 18;
  let at = Math.max(G.t + 30, H.party ? H.party.end + 60 : 0, ...q.map(x => x.at + FETE[x.k].mins + 60));
  const hAt = (at % 1440) / 60;
  if (hAt < lo) at = Math.floor(at / 1440) * 1440 + 14 * 60;
  else if (hAt >= hi) at = (Math.floor(at / 1440) + 1) * 1440 + 14 * 60;
  q.push({ k, sid: s.id, at, ...o });
  if (at - G.t > 90) {
    const d = Math.floor(at / 1440) - dayOf(), when = d <= 0 ? 'i dag' : d === 1 ? 'i morgon' : `om ${d} dagar`, hh2 = Math.floor((at % 1440) / 60), mm = Math.floor(at % 60);
    toast(`${FETE[k].e} ${FETE[k].n} för ${s.name} hålls ${when} kl. ${hh2}${mm ? '.' + String(mm).padStart(2, '0') : ''}.`, FETE[k].e, s);
  }
  return '';
}
function feteGuests(s, n, o) {
  const dead = o.did, kid = s.stage === 'barn' || s.stage === 'tonaring';
  const score = x => {
    let v = (G.rels[relKey(s.id, x.id)] || {}).f || 0;
    if (o.pid != null) v = Math.max(v, (G.rels[relKey(o.pid, x.id)] || {}).f || 0);
    if (dead != null) v = ((G.rels[relKey(dead, x.id)] || {}).f || 0) + v * .5;
    for (const m of hh()) v += ((G.rels[relKey(m.id, x.id)] || {}).f || 0) * .15;
    if (kid && Math.abs(stageIdx(x) - stageIdx(s)) <= 1) v += 25;
    return v + Math.random() * 10;
  };
  return G.npcs.filter(x => visible(x) && !atHouse(x) && x.id !== o.pid && (kid || stageIdx(x) >= 2)).sort((a, b) => score(b) - score(a)).slice(0, n).map(x => x.id);
}
function feteBegin(e) {
  const s = simById(e.sid), F = FETE[e.k];
  if (!s || s.role !== 'hh') return;
  const guests = feteGuests(s, e.g != null ? e.g : F.g, e);
  guests.forEach((id, i) => G.arrivals.push({ id, at: G.t + 15 + i * 7, party: 1 }));
  const P = hood().party = { k: e.k, host: s.id, guests, start: G.t, end: G.t + (e.small ? F.mins * .7 : F.mins), sum: 0, n: 0, next: G.t + 30,
    fete: { sid: s.id, pid: e.pid, did: e.did, dead: e.dead, small: e.small ? 1 : 0, peak: G.t + F.peak, ph: 0, name: s.name } };
  P.fete.spot = feteSpot(e.k, s, P.fete);
  if (F.cake && P.fete.spot) {
    const n = guests.length + hh().length + 2, data = { n, q: 92, name: e.k === 'brollop' ? 'Bröllopstårta' : e.k === 'studenten' ? 'Studenttårta' : 'Tårta', cake: e.k, lit: e.k === 'kalas' ? 1 : 0 };
    const [sx, sy] = P.fete.spot.map(Math.floor), rm = roomAt(sx, sy);
    // ute står tårtan på ett bord bredvid platsen, inne på närmaste bord eller bänk
    const t = rm === 0 && [[1, 1], [-1, 1], [1, 0], [-1, 0], [0, 1]].map(([dx, dy]) => [sx + dx, sy + dy]).find(([x, y]) => inWalk(x, y) && y < LOT_H && !OCC[y][x] && roomAt(x, y) === 0);
    const f = t ? (G.food.push({ id: ++G.nid, x: t[0], y: t[1], on: 0, z: 0, t: G.t, table: 1, ...data }), G.food[G.food.length - 1]) : placeFood(P.fete.spot, data);
    P.fete.cake = f.id;
  }
  const txt = { kalas: `🎈 Kalas för ${s.name}! Ballonger, tårta och ${guests.length} gäster på väg.`, brollop: `💒 Bröllopsdagen är här! Blombågen står redo och gästerna är på väg.`,
    studenten: `🎓 Studentfest för ${s.name}! Ballonger, plakat och tårta.`, pension: `🌅 Avtackning för ${s.name}. Kollegor och vänner kommer förbi.`,
    begravning: `🕯️ Familjen samlas till minnesstund för ${e.dead || 'en älskad familjemedlem'}.` }[e.k];
  toast(txt, F.e, s); logEv(txt.replace(/^\S+ /, ''));
}
// en öppen plats med gott om fria rutor runtom som går att nå från dörren
function feteSpot(k, s, Fd) {
  if (worldDirty) rebuildWorld();
  if (k === 'begravning') {
    const g = G.objs.find(o => o.t === 'stenhog' && o.who && Fd.dead && o.who.startsWith(Fd.dead)) || G.objs.filter(o => o.t === 'stenhog').pop();
    if (g) { const fa = freeAround(g); if (fa.length) { Fd.grave = g.id; const t = fa.sort((a, b) => b[1] - a[1])[0]; return [t[0] + .5, t[1] + .5]; } }
  }
  const out = FETE[k].out && seasonOf()[0] !== 'vinter' && !['regn', 'storm', 'sno'].includes(G.weather);
  const d = frontDoor(), free = (x, y) => inWalk(x, y) && y < LOT_H && !OCC[y][x];
  const cands = [];
  for (let y = 1; y < LOT_H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!free(x, y)) continue;
    const rm = roomAt(x, y), same = (a, b) => free(a, b) && roomAt(a, b) === rm;
    let n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (same(x + dx, y + dy)) n += Math.abs(dx) + Math.abs(dy) <= 2 ? 2 : 1;
    let sc = n - Math.hypot(x - d[0], y - d[1]) * .15 + ((rm > 0) !== out ? 12 : 0);
    // bakom platsen ska det finnas plats för blombågen eller girlangen
    const back = [-1, 0, 1].filter(dx => same(x + dx, y - 1)).length;
    sc += back === 3 ? 8 : k === 'brollop' ? -25 : -6;
    // ute: syns platsen från kameran, eller skyms den av huset?
    if (rm === 0) { let hid = 0; for (let j = 1; j <= 4; j++) for (const [dx, dy] of [[j, j], [j, j - 1], [j - 1, j]]) if (roomAt(x + dx, y + dy) > 0) hid++; sc -= hid * 4; }
    if (Math.hypot(x + .5 - d[0], y + .5 - d[1]) < 2) sc -= 20; // inte i dörren
    cands.push([sc, x, y]);
  }
  cands.sort((a, b) => b[0] - a[0]);
  for (const [, x, y] of cands.slice(0, 8)) if (findPath(d[0], d[1], [[x, y]])) return [x + .5, y + .5];
  return cands.length ? [cands[0][1] + .5, cands[0][2] + .5] : null;
}

// ---- höjdpunkten -------------------------------------------------------------------------------------------
EXTRA_PH.fete = (s, a) => {
  const P = feteNow(); if (!P || !P.fete.spot) return null;
  const [sx, sy] = P.fete.spot, F = FETE[P.k], main = a.role === 'main', rm = roomAt(sx, sy), free = (x, y) => inWalk(x, y) && y < LOT_H && !OCC[y][x] && roomAt(x, y) === rm;
  const tiles = [];
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const x = Math.floor(sx) + dx, y = Math.floor(sy) + dy; if (!free(x, y)) continue; const d = Math.hypot(dx, dy); if (main ? d <= 1.5 : d >= 1 && d <= 3.2) tiles.push([d + (main ? (dy !== 0 ? .8 : 0) : (dy < 0 ? .6 : 0)), x, y]); }
  tiles.sort((p, q) => p[0] - q[0]);
  // var och en får en egen ruta
  const C = P.fete.claim = P.fete.claim || {}, taken = new Set(Object.entries(C).filter(([id]) => +id !== s.id && simById(+id)).map(([, k]) => k));
  const goals = tiles.map(t => [t[1], t[2]]).filter(([x, y]) => !taken.has(x + ',' + y)); if (!goals.length) goals.push([Math.floor(sx), Math.floor(sy)]);
  const mine = goals.slice(0, 6).find(g => findPath(s.x, s.y, [g])) || goals[0];
  C[s.id] = mine[0] + ',' + mine[1];
  const R0 = main ? F.main : F.crowd;
  return [{ k: 'walk', goals: [mine] },
    { k: 'do', dur: a.dur || 40, anim: R0.anim || undefined, e: R0.e, faceTo: main ? [sx, sy + 2] : [sx, sy], eff: { socialt: .4, noje: P.k === 'begravning' ? 0 : .3 },
      tick: (s2, a2, dt) => { if (Math.random() < dt * .25) bubble(s2, P.k === 'begravning' ? pick(['🕯️', '💐', '🕊️']) : pick([R0.e, '🎉', '😊', '❤️']), 1.6); } }];
};
// kalla alla som är på plats till höjdpunkten (även de som var upptagna eller kom sent)
function feteCall(P) {
  const Fd = P.fete, s = simById(Fd.sid), F = FETE[P.k];
  const who = G.sims.filter(x => x.state === 'here' && present(x) && x.stage !== 'bebis' && !asleep(x) && (x.role === 'hh' || (x.role === 'guest' && x.door === 'in')));
  for (const x of who) {
    if ((x.cur && (x.cur.noCancel || x.cur.k === 'fete')) || x.q.some(a => a.k === 'fete')) continue;
    const main = x === s || x.id === Fd.pid;
    if (x.cur) cancelCur(x, true);
    queue(x, { k: 'fete', role: main ? 'main' : 'crowd', n: F.n, e: F.e, dur: 40, user: false }, true);
  }
}
function feteGather(P) {
  const Fd = P.fete, s = simById(Fd.sid), F = FETE[P.k];
  feteCall(P);
  if (!QUIET && !document.hidden && UI.mode === 'live' && Fd.spot) { const [px, py] = iso(Fd.spot[0], Fd.spot[1], 0); R.camT = { x: px, y: py }; R.follow = null; }
  const intro = { kalas: `Alla samlas kring tårtan för att sjunga för ${s.name}!`, brollop: `Gästerna samlas vid blombågen. Nu är det dags!`, studenten: `Alla samlas för att hylla studenten!`,
    pension: `Dags för tal och tårta för ${s.name}!`, begravning: `Familjen samlas för att minnas ${Fd.dead || 'den som gått bort'}.` }[P.k];
  toast(intro, F.e, s);
}
function feteMoment(P) {
  const Fd = P.fete, s = simById(Fd.sid), F = FETE[P.k], p = Fd.pid != null ? simById(Fd.pid) : null;
  const here = G.sims.filter(x => x.state === 'here' && present(x) && x.stage !== 'bebis' && (x.role === 'hh' || P.guests.includes(x.id)));
  const fam = here.filter(x => x.role === 'hh'), nG = here.length - fam.length;
  const cake = Fd.cake && G.food.find(f => f.id === Fd.cake);
  let txt, mem;
  if (P.k === 'kalas') {
    if (cake) cake.lit = 0;
    bubble(s, '🎂', 3, 'say'); for (const x of here) if (x !== s) bubble(x, '🎶', 3, 'say');
    addMood(s, 'kalas'); txt = `${s.name} blåste ut alla ljusen i ett enda andetag! Alla sjöng ”Ja, må hen leva”.`;
    mem = `{n} firade födelsedag och blåste ut ljusen på tårtan${nG ? ` – ${nG} gäster sjöng` : ''}.`;
  } else if (P.k === 'brollop') {
    bubble(s, '💍', 3, 'say'); if (p) bubble(p, '💍', 3, 'say');
    for (const x of here) if (x !== s && x !== p) bubble(x, '👏', 3);
    for (let i = 0; i < 30; i++) fx('conf', Fd.spot[0], Fd.spot[1], 40, { life: 2.2, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6, vz: 60 + Math.random() * 50, c: pick(['#fff', '#fff6e0', '#ffd6e8']) });
    txt = `${s.name}${p ? ' och ' + p.name : ''} sa ja under blombågen. Gästerna kastade ris och jublade!`;
    mem = `${s.name}${p ? ' och ' + p.name : ''} sa ja till varandra under blombågen${nG ? `, med ${nG} gäster som vittnen` : ''}.`;
  } else if (P.k === 'studenten') {
    bubble(s, '🎓', 3, 'say'); for (const x of here) if (x !== s) bubble(x, pick(['👏', '🎉']), 3);
    fx('note', s.x, s.y, 90, { life: 2, vz: 60, e: '🎓', c: '#3b3b48' });
    txt = `${s.name} kastade studentmössan högt upp i luften! Alla sjöng ”Sjung om studentens lyckliga dag”.`;
    mem = `{n} kastade studentmössan i luften på sin studentfest.`;
  } else if (P.k === 'pension') {
    bubble(s, '🎤', 3, 'say'); for (const x of here) if (x !== s) bubble(x, '👏', 3);
    addMood(s, 'avtackad'); txt = `${s.name} höll tal om sina år på jobbet och fick en stor applåd.`;
    mem = `{n} blev avtackad efter ett långt arbetsliv.`;
  } else {
    for (const x of here) { bubble(x, pick(['🕯️', '💐']), 3); addMood(x, 'fint_farval'); }
    txt = `Familjen tände ljus och delade sina finaste minnen av ${Fd.dead || 'den som gått bort'}.`;
    mem = `Familjen tände ljus till minne av ${Fd.dead || 'en älskad familjemedlem'}.`;
  }
  if (P.k !== 'begravning') { for (const x of fam) addMood(x, 'festhojd'); confetti(s); sfx('wish'); }
  for (const x of here) if (x.role === 'hh') for (const y of here) if (y !== x && y.role !== 'hh') { const r = rel(x, y); r.met = 1; r.f = clamp(r.f + 4, -100, 100); }
  P.sum += 20 * Math.max(1, P.n * .15); // höjdpunkten lyfter festen
  toast(txt, F.e, s);
  if (typeof memory === 'function') memory([s, p && p.role === 'hh' ? p : null], F.e, mem, { k: F.k, at: s, quiet: QUIET });
  Fd.ph = 2;
}
function feteMinute() {
  const H = hood();
  // starta planerade fester
  if (!H.party && H.feteQ && H.feteQ.length) {
    const e = H.feteQ.find(x => G.t >= x.at);
    if (e) { H.feteQ = H.feteQ.filter(x => x !== e); const s = simById(e.sid); if (s && s.role === 'hh') { if (s.state === 'away' && G.t - e.at < 300) { e.at = G.t + 30; H.feteQ.push(e); } else feteBegin(e); } }
  }
  const P = feteNow(); if (!P) return;
  const Fd = P.fete, s = simById(Fd.sid);
  if (!s) { P.end = Math.min(P.end, G.t + 10); return; }
  if (Fd.ph === 0 && G.t >= Fd.peak) {
    if (s.state !== 'here' || asleep(s)) { Fd.peak = G.t + 20; if (G.t > P.end - 40) Fd.ph = 3; return; }
    feteGather(P); Fd.ph = 1; Fd.cer = G.t;
  } else if (Fd.ph === 1 && G.t >= Fd.cer + 10 && (G.t >= Fd.cer + 35 || [s, Fd.pid != null ? simById(Fd.pid) : null].filter(Boolean).every(x => x.state !== 'here' || (x.cur && x.cur.k === 'fete' && x.cur.pi >= 1)))) feteMoment(P); // väntar in huvudpersonerna
  else if (Fd.ph === 1 && Math.floor(G.t - Fd.cer) % 3 === 0) feteCall(P);
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); try { feteMinute(); } catch (e) { console.warn(e); } };
}

// ---- slutet ------------------------------------------------------------------------------------------------
{
  const _ep = endParty;
  endParty = function () {
    const P = hood().party; if (!P || !FETE[P.k]) return _ep.apply(this, arguments);
    hood().party = null;
    const F = FETE[P.k], Fd = P.fete, s = simById(Fd.sid), avg = P.n ? P.sum / P.n : 40, stars = avg >= 68 ? 3 : avg >= 50 ? 2 : 1;
    for (const x of hh()) {
      if (!present(x) || x.stage === 'bebis') continue;
      if (P.k !== 'begravning') addMood(x, stars === 1 ? 'fest2' : 'fest' + stars);
      for (const id of P.guests) { const r = rel(x, id); if (r.met || stars > 1) { r.met = 1; r.f = clamp(r.f + (stars === 3 ? 8 : 4), -100, 100); } }
    }
    for (const g of G.sims.filter(x => x.role === 'guest' && P.guests.includes(x.id))) { g.party = 0; g.leaveAt = Math.min(g.leaveAt, G.t + 20); }
    const nm = s ? s.name : Fd.name, txt = P.k === 'begravning'
      ? `Minnesstunden är över. ${stars >= 2 ? 'Det blev ett vackert och värdigt farväl.' : 'Det var en stilla stund.'}`
      : `${F.e} ${F.n}${P.k === 'brollop' ? 'et' : P.k === 'kalas' ? 'et' : 'en'} för ${nm} är slut. ${['', 'Det blev en lugn tillställning.', 'Alla hade det jättetrevligt!', 'En dag ingen kommer att glömma!'][stars]}`;
    toast(txt, F.e, s);
    if (stars === 3 && P.k !== 'begravning') {
      const t = { kalas: `${nm} ${G.name} hade ett kalas som barnen i kvarteret pratar om i veckor.`, brollop: `Bröllopet hos familjen ${G.name} var säsongens fest. Dansen pågick länge!`,
        studenten: `${nm} ${G.name} hade den bästa studentmottagningen på länge.`, pension: `Kollegorna ordnade en hjärtlig avtackning för ${nm} ${G.name}.` }[P.k];
      news(F.e, t);
    }
    if (typeof chron === 'function' && ['brollop', 'studenten'].includes(P.k) && stars >= 2) chron(F.e, `${nm}s ${F.n.toLowerCase()} blev ${stars === 3 ? 'en dag att minnas' : 'en fin fest'}.`, 3, s && s.id);
    G.stats.parties = (G.stats.parties || 0) + 1; if (stars === 3 && P.k !== 'begravning') G.stats.party3 = (G.stats.party3 || 0) + 1;
    // pyntet plockas bort, tårtan får stå kvar tills den är uppäten
    const cake = Fd.cake && G.food.find(f => f.id === Fd.cake); if (cake) cake.lit = 0;
  };
}

// ---- pynt ---------------------------------------------------------------------------------------------------
const BAL_COLS = { kalas: ['#ff6f91', '#ffc75f', '#5fc0ff', '#8be38b', '#c38bff'], studenten: ['#3a6fd8', '#f6d04d', '#ffffff'], pension: ['#f2a541', '#ffffff', '#e2553f'], brollop: ['#ffffff', '#ffd6e8'] };
function balloon(c, x, y, z, col, ph) {
  const T = R.time, sw = Math.sin(T * 1.3 + ph) * 4, [bx, by] = iso(x, y, 0), [tx, ty] = iso(x, y, z);
  c.strokeStyle = 'rgba(60,60,72,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + sw * .3, (by + ty) / 2, tx + sw, ty + 9); c.stroke();
  c.beginPath(); c.ellipse(tx + sw, ty, 7, 8.5, Math.sin(T + ph) * .15, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
  c.beginPath(); c.ellipse(tx + sw - 2.5, ty - 3, 1.8, 2.6, -.5, 0, 7); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
}
function bunting(c, x0, y0, x1, y1, z, cols) {
  const a = iso(x0, y0, z), b = iso(x1, y1, z), n = 9;
  c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 10, b[0], b[1]); c.stroke();
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t + 10 * 4 * t * (1 - t) * .5;
    c.beginPath(); c.moveTo(px - 4, py); c.lineTo(px + 4, py); c.lineTo(px, py + 9); c.closePath(); c.fillStyle = cols[i % cols.length]; c.fill(); c.stroke();
  }
}
function pole(c, x, y, h, col = '#f4f1ea') { drawBox(c, x - .04, y - .04, 0, x + .04, y + .04, h, col); }
function flowerArch(c, x, y) {
  const L = [x - .85, y], Rr = [x + .85, y];
  pole(c, L[0], L[1], 66, '#fff'); pole(c, Rr[0], Rr[1], 66, '#fff');
  const a = iso(L[0], L[1], 66), b = iso(Rr[0], Rr[1], 66), m = iso(x, y, 92);
  c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0] * 2 - (a[0] + b[0]) / 2, m[1] * 2 - (a[1] + b[1]) / 2, b[0], b[1]); c.stroke();
  c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
  const cols = ['#ff8fb1', '#fff', '#ffd1e1', '#e2553f', '#fff6c8'];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, qx = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * (m[0] * 2 - (a[0] + b[0]) / 2) + t * t * b[0], qy = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * (m[1] * 2 - (a[1] + b[1]) / 2) + t * t * b[1];
    c.beginPath(); c.arc(qx + Math.sin(i * 7) * 2, qy + Math.cos(i * 5) * 2, 3.2, 0, 7); c.fillStyle = cols[i % cols.length]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.stroke();
    if (i % 3 === 1) { c.fillStyle = '#5fbf6f'; c.beginPath(); c.ellipse(qx + 3, qy + 3, 3, 1.6, .6, 0, 7); c.fill(); }
  }
  // vita blomblad på marken
  for (let i = 0; i < 14; i++) { const [px, py] = iso(x - .9 + ((i * 37) % 18) / 10, y + .2 + ((i * 53) % 16) / 10, 0); c.fillStyle = i % 3 ? '#fff' : '#ffc8dc'; c.beginPath(); c.ellipse(px, py, 2, 1.1, i, 0, 7); c.fill(); }
}
function candle(c, x, y, ph) {
  drawBox(c, x - .03, y - .03, 0, x + .03, y + .03, 9, '#fff6e0');
  const [fx2, fy] = iso(x, y, 12), f = 1 + Math.sin(R.time * 9 + ph) * .15;
  c.fillStyle = 'rgba(255,200,90,.25)'; c.beginPath(); c.arc(fx2, fy, 7 * f, 0, 7); c.fill();
  c.fillStyle = '#ffb547'; c.beginPath(); c.ellipse(fx2, fy, 1.8, 3.2 * f, 0, 0, 7); c.fill();
}
function wreath(c, x, y) {
  const [cx, cy] = iso(x, y, 0);
  c.lineWidth = 4; c.strokeStyle = '#3f8f4f'; c.beginPath(); c.ellipse(cx, cy, 10, 5, 0, 0, 7); c.stroke();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.fillStyle = i % 2 ? '#fff' : '#ff8fb1'; c.beginPath(); c.arc(cx + Math.cos(a) * 10, cy + Math.sin(a) * 5, 2.2, 0, 7); c.fill(); }
}
function fetePrims(list) {
  const P = feteNow(); if (!P || !P.fete.spot || UI.mode === 'build') return;
  const [x, y] = P.fete.spot, ref = { k: 'deco' }, k = P.k, s = simById(P.fete.sid);
  const add = (px, py, h, draw, r = .25) => list.push({ x0: px - r, y0: py - r, x1: px + r, y1: py + r, z0: 0, z1: h, ref, draw });
  const okT = (px, py) => inWalk(Math.floor(px), Math.floor(py)) && Math.floor(py) < LOT_H && !OCC[Math.floor(py)][Math.floor(px)];
  if (k === 'begravning') {
    const g = P.fete.grave && objById(P.fete.grave), [gx, gy] = g ? objCenter(g) : [x, y - .8];
    add(gx, gy + .45, 20, c => { wreath(c, gx, gy + .45); [-.3, 0, .3].forEach((d, i) => candle(c, gx + d, gy + .7, i)); }, .45);
    return;
  }
  const cols = BAL_COLS[k] || BAL_COLS.kalas;
  if (k === 'brollop') add(x, y - .7, 95, c => flowerArch(c, x, y - .7), .9);
  else if (okT(x - 1.6, y - 1.2) || okT(x + 1.6, y - 1.2)) {
    const ax = x - 1.6, bx = x + 1.6, yy = y - 1.2;
    add(ax, yy, 62, c => pole(c, ax, yy, 58)); add(bx, yy, 62, c => pole(c, bx, yy, 58));
    add(x, yy, 62, c => bunting(c, ax, yy, bx, yy, 56, cols), 1.6);
  }
  for (const [dx, dy] of [[-1.3, .3], [1.3, -.2]]) {
    const bx = x + dx, by = y + dy; if (!okT(bx, by)) continue;
    add(bx, by, 110, c => { for (let i = 0; i < 3; i++) balloon(c, bx + (i - 1) * .12, by + (i % 2) * .1, 70 + i * 9, cols[(i + (dx > 0 ? 1 : 0)) % cols.length], i * 2 + dx); });
  }
  if (k === 'studenten' && s) { const px = x + .9, py = y + 1.1; if (okT(px, py)) add(px, py, 70, c => { pole(c, px, py, 40, '#c98d5a'); sign(c, px, py, 52, `GRATTIS ${s.name.toUpperCase()}!`, '#3b3b48', '#f6d04d', 9); }); }
  if (k === 'pension' && s) { const px = x + .9, py = y + 1.1; if (okT(px, py)) add(px, py, 70, c => { pole(c, px, py, 40, '#c98d5a'); sign(c, px, py, 52, `TACK ${s.name.toUpperCase()}!`, '#fff', '#e2553f', 9); }); }
}
// tårtan ritas som en riktig tårta med ljus
function cakeDraw(c, f, cx, cy) {
  if (f.table) { // ett litet festbord med vit duk
    drawBox(c, cx - .04, cy - .04, 0, cx + .04, cy + .04, 16, '#c9c2b4');
    drawBox(c, cx - .38, cy - .38, 16, cx + .38, cy + .38, 20, '#ffffff', { top: '#fbf7ee' });
  }
  const z = f.z + (f.table ? 20 : 0), k = f.cake, layers = k === 'brollop' ? 3 : 2, col = k === 'studenten' ? '#ffe9a8' : k === 'brollop' ? '#fffaf2' : '#ffd1e1';
  for (let i = 0; i < layers; i++) { const r = .24 - i * .06, z0 = z + i * 6; drawBox(c, cx - r, cy - r, z0, cx + r, cy + r, z0 + 6, col, { top: shade(col, .06) }); }
  const zt = z + layers * 6, [tx, ty] = iso(cx, cy, zt);
  if (k === 'brollop') { c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText('💑', tx, ty - 2); }
  else if (k === 'studenten') { c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText('🎓', tx, ty - 1); }
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + .4, px = tx + Math.cos(a) * 6, py = ty + Math.sin(a) * 3;
    if (k === 'kalas' || f.lit) { c.fillStyle = ['#5fc0ff', '#ff6f91', '#8be38b', '#ffc75f'][i]; c.fillRect(px - 1, py - 7, 2, 7); }
    if (f.lit) { const fl = 1 + Math.sin(R.time * 10 + i) * .2; c.fillStyle = '#ffb547'; c.beginPath(); c.ellipse(px, py - 9, 1.4, 2.6 * fl, 0, 0, 7); c.fill(); }
  }
  if (f.n > 1) { c.font = 'bold 9px Nunito, sans-serif'; c.fillStyle = OUT; c.textAlign = 'center'; c.fillText('×' + f.n, tx + 18, ty + 4); }
}
{
  const _fp = foodPrims;
  foodPrims = function (list) {
    const n0 = list.length; _fp.apply(this, arguments);
    for (let i = n0; i < list.length; i++) {
      const p = list[i]; if (!p.ref || p.ref.k !== 'food') continue;
      const f = G.food.find(q => q.id === p.ref.id); if (!f || !f.cake || f.spoiled) continue;
      const o = f.on && objById(f.on); let cx = f.x + .5, cy = f.y + .5; if (o) [cx, cy] = objCenter(o);
      p.z1 = f.z + (f.table ? 44 : 24); if (f.table) { p.x0 = cx - .4; p.x1 = cx + .4; p.y0 = cy - .4; p.y1 = cy + .4; } p.draw = c => cakeDraw(c, f, cx, cy);
    }
    fetePrims(list);
  };
}

// ---- födelsedagar blir kalas -------------------------------------------------------------------------------
Object.assign(EVENTS, {
  kalas: {
    t: s => `${s.name} fyller år!`, big: 1, who: () => false,
    text: s => `${s.name} har blivit ${STAGES[s.stage].n.toLowerCase()}! Hur ska födelsedagen firas?`,
    opts: [
      { n: 'Stort kalas med vänner', hint: '600 kr', ok: () => G.money >= 600, w: s => 2 + T(s, 'social', 'glad') * 2 + (s.stage === 'barn' ? 2 : 0),
        fn: s => { spend(600, false); feteStart('kalas', s, {}); return `Ballonger, tårta och vänner! ${s.name} kan knappt vänta.`; } },
      { n: 'Tårta med familjen', hint: '150 kr', ok: () => G.money >= 150, w: () => 3,
        fn: s => { spend(150, false); feteStart('kalas', s, { g: 0, small: 1 }); return 'Bara familjen, en tårta och sång. Mysigt!'; } },
      { n: 'Inget firande i år', w: s => .5 + T(s, 'enstoring') * 3, fn: s => { addMood(s, 'avslappnad'); return `${s.name} tycker det är skönt att slippa uppståndelsen.`; } }
    ]
  }
});
{
  const _g = growUp;
  growUp = function (s) {
    const was = s && s.stage; _g.apply(this, arguments);
    if (s && s.role === 'hh' && ['barn', 'tonaring', 'vuxen', 'aldre'].includes(s.stage) && s.stage !== was && typeof evFire === 'function') evFire('kalas', s);
  };
}
