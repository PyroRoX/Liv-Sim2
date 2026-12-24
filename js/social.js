/* Liv_Sim 2 – grannskap och socialt: grannskapsöversikt, telefonsamtal, besök hos grannar, fester med betyg,
   grannhändelser och grannskapsbladet där grannarnas egna liv rullar på. */
'use strict';

function hood() { if (!G.hood) G.hood = { news: [], party: null }; return G.hood; }
const npcById = id => G.npcs.find(n => n.id === id);
const npcName = id => { const n = npcById(id); return n ? n.name : 'grannen'; };
const bortrest = n => !!(n && n.resa && n.resa.till > G.t);      // grannen är bortrest (grannvakt i brottprat.js)
const visible = n => n.stage !== 'bebis' && !bortrest(n);
const atHouse = n => G.sims.some(s => s.id === n.id);
function news(e, t) { const H = hood(); H.news.unshift({ d: dayOf(), e, t }); if (H.news.length > 40) H.news.length = 40; }
// välj en variant men undvik de senast använda för samma slags nyhet
function nvar(key, opts) {
  const H = hood(), used = (H.nv = H.nv || {})[key] = H.nv[key] || [], keep = Math.min(used.length, Math.max(0, opts.length - 1), 4);
  const free = opts.map((_, i) => i).filter(i => !used.slice(-keep).includes(i)), i = pick(free.length ? free : opts.map((_, i) => i));
  used.push(i); if (used.length > 8) used.shift(); return opts[i];
}
const NKR = n => n.toLocaleString('sv');
function bestRel(n) { let b = null; for (const s of hh()) { const r = G.rels[relKey(s.id, n.id)]; if (r && r.met && (!b || r.f > b.f)) b = r; } return b; }
function npcPartner(n) { for (const m of [...G.npcs, ...G.sims.filter(x => x.role === 'hh')]) if (m !== n) { const r = G.rels[relKey(n.id, m.id)]; if (r && (r.st === 'partner' || r.st === 'gift')) return [m, r.st]; } return null; }

Object.assign(MOODLETS, {
  bra_samtal_tel: { n: 'Bra telefonsamtal', v: 10, emo: 'glad', dur: 240 },
  lade_pa: { n: 'Någon lade på luren', v: -8, emo: 'generad', dur: 180 },
  besokte_van: { n: 'Hälsade på en vän', v: 14, emo: 'glad', dur: 360 },
  fest3: { n: 'Festen blev en succé!', v: 25, emo: 'strålande', dur: 1440 },
  fest2: { n: 'En trevlig fest', v: 12, emo: 'glad', dur: 720 },
  fest1: { n: 'Festen floppade', v: -12, emo: 'generad', dur: 720 },
  grannfest: { n: 'Kul på grannfesten', v: 18, emo: 'strålande', dur: 720 },
  sorg_granne: { n: 'En granne har gått bort', v: -18, emo: 'ledsen', dur: 1440 },
  valkomnad: { n: 'Grannarna hälsade oss välkomna', v: 12, emo: 'glad', dur: 720 },
  grannbrak: { n: 'Bråk med grannen', v: -12, emo: 'arg', dur: 480 },
  hamnd: { n: 'Söt hämnd', v: 8, emo: 'glad', dur: 240 }
});

// ---- telefonsamtal ----------------------------------------------------------------------------------
A.call = nid => ({ k: 'call', nid, n: 'Ringa ' + npcName(nid), e: '📱' });
function callPhases(s, a) {
  const n = npcById(a.nid); if (!n) return null;
  return [{ k: 'do', dur: 25, anim: 'talk', e: '📱', eff: { socialt: .9, noje: .2 }, end: s2 => callEnd(s2, n) }];
}
function callEnd(s, n) {
  const r = rel(s, n), h = hourOf();
  if (h < 8 || h >= 22) { r.f -= 3; toast(`${n.name} svarade sömnigt och lade på. Det är ju mitt i natten!`, '😴', s); addMood(s, 'lade_pa'); return; }
  if (r.f <= -15 && chance(.5)) { r.f -= 2; addMood(s, 'lade_pa'); toast(`${n.name} lade på luren direkt.`, '📵', s); return; }
  const g = 4 + Math.round(s.skills.charm / 2) + (hasTrait(s, 'social') ? 2 : 0) + (hasTrait(n, 'social') ? 1 : 0);
  r.met = 1; r.f = Math.min(100, r.f + g); addMood(s, 'bra_samtal_tel');
  emit(s, 'social', { id: 'prata', t: n.id });
  if (chance(.2) && h < 20 && !atHouse(n)) { inviteNpc(n, 40 + rnd(30)); toast(`${s.name} pratade med ${n.name} – som bjöd in sig själv på fika!`, '☕', s); }
  else bubble(s, '😊', 2);
}

// ---- besök hos grannar och grannfester -----------------------------------------------------------------
Object.assign(TRIPS, {
  besok: { n: 'Hälsa på', e: '🚶', where: s => `hos ${npcName(s.trip && s.trip.nid)}`, mins: 150,
    home: (s, d) => {
      const n = d && npcById(d.nid); if (!n) return; const r = rel(s, n);
      r.met = 1; r.f = Math.min(100, r.f + 10 + (hasTrait(s, 'social') ? 3 : 0));
      needAdd(s, 'socialt', 55); needAdd(s, 'noje', 20); needAdd(s, 'hunger', 20); addMood(s, 'besokte_van');
      const story = pick([`${n.name} bjöd på kaffe och nybakade bullar.`, `${s.name} och ${n.name} spelade kort hela eftermiddagen.`, `${n.name} visade sin nya trädgård.`, `De satt på ${n.name}s altan och pratade om allt och inget.`, `${n.name} lärde ${s.name} ett nytt recept.`]);
      if (story.includes('recept')) gainSkill(s, 'matlagning', 15);
      logEv(`${s.name} hälsade på ${n.name}. ${story}`); toast(`${s.name} är hemma igen. ${story}`, '🏠', s);
    } },
  grannfest: { n: 'Grannfest', e: '🎉', where: s => `på fest hos ${npcName(s.trip && s.trip.nid)}`, mins: 210,
    home: (s, d) => {
      needAdd(s, 'socialt', 70); needAdd(s, 'noje', 35); needAdd(s, 'energi', -20); needAdd(s, 'hunger', 30); addMood(s, 'grannfest');
      const host = d && npcById(d.nid); if (host) { const r = rel(s, host); r.met = 1; r.f = Math.min(100, r.f + 8); }
      const pool = G.npcs.filter(n => visible(n) && n !== host).sort(() => Math.random() - .5).slice(0, 3);
      for (const n of pool) { const r = rel(s, n); const was = r.met; r.met = 1; r.f = Math.min(100, r.f + 6 + rnd(6)); if (!was) bubble(s, '👋', 2); }
      logEv(`${s.name} var på grannfest${host ? ' hos ' + host.name : ''} och träffade ${pool.map(n => n.name).join(', ')}.`);
    } }
});

// ---- fri vilja: ensamma ringer en vän ----------------------------------------------------------
function socialOptions(s, opts) {
  if (s.state !== 'here' || stageIdx(s) < 2 || s.needs.socialt > 45) return;
  const h = hourOf(); if (h < 9 || h > 21) return;
  if (G.sims.some(o => o !== s && present(o) && o.stage !== 'bebis' && !(o.cur && o.cur.k === 'trip') && Math.hypot(o.x - s.x, o.y - s.y) < 12 && (o.role === 'hh' || o.role === 'guest'))) return;
  const fr = G.npcs.filter(n => visible(n) && !atHouse(n) && (G.rels[relKey(s.id, n.id)] || {}).f >= 15).sort((a, b) => rel(s, b).f - rel(s, a).f)[0];
  if (fr) opts.push({ sc: wN(s.needs.socialt) * 28 * (hasTrait(s, 'social') ? 1.4 : 1) * (hasTrait(s, 'enstoring') ? .5 : 1), a: A.call(fr.id) });
}

// ---- fester ------------------------------------------------------------------------------------------
const PARTIES = {
  middag: { n: 'Middagsbjudning', e: '🍽️', g: 3, pr: 200, mins: 240, d: 'Några få gäster, god mat och långa samtal. Laga mat så blir det bättre!', late: 0 },
  fest: { n: 'Fest', e: '🎉', g: 6, pr: 400, mins: 360, d: 'Musik, dans och många gäster. Får hålla på efter midnatt.', late: 1 },
  grill: { n: 'Grillfest', e: '🌭', g: 6, pr: 350, mins: 300, d: 'Sommarfest i trädgården. Bara på sommaren.', late: 0, ok: () => seasonOf()[0] === 'sommar' }
};
function partyModal() {
  const st = UI.pt || (UI.pt = { k: 'fest', g: null });
  const P = PARTIES[st.k], s = selSim();
  if (hood().party) { toast('Det pågår redan en fest!', '🎉'); return; }
  const cand = G.npcs.filter(n => visible(n) && !atHouse(n) && stageIdx(n) >= 2).map(n => [n, bestRel(n)]).sort((a, b) => ((b[1] || {}).f ?? -999) - ((a[1] || {}).f ?? -999));
  if (!st.g) st.g = cand.filter(([, r]) => r && r.f >= 0).slice(0, P.g).map(([n]) => n.id);
  st.g = st.g.filter(id => cand.some(([n]) => n.id === id)).slice(0, P.g);
  modal(`<h2>🎉 Planera en fest</h2>
    <div class="ptypes">${Object.entries(PARTIES).filter(([, p]) => !p.hide).map(([k, p]) => `<button data-p="${k}" class="${st.k === k ? 'on' : ''}" ${p.ok && !p.ok() ? 'disabled' : ''}><span>${p.e}</span><b>${p.n}</b><small>${kr(p.pr)} · ${p.g} gäster</small></button>`).join('')}</div>
    <p class="sub">${esc(P.d)}</p>
    <h3>Gäster <small>(${st.g.length} av ${P.g}${st.g.length < P.g ? ' – resten blir okända grannar' : ''})</small></h3>
    <div class="pguests">${cand.map(([n, r]) => `<button data-g="${n.id}" class="${st.g.includes(n.id) ? 'on' : ''}"><span class="rp" data-pid="${n.id}"></span><b>${esc(n.name)}</b><small>${r ? relLabel(r) : 'Okänd'}</small></button>`).join('')}</div>
    <div class="row end"><button id="pcancel">Avbryt</button><button id="pgo" class="primary">Starta festen (${kr(P.pr)})</button></div>`);
  $$('.pguests .rp').forEach(el => { const o = npcById(+el.dataset.pid); if (o) el.appendChild(portrait(o, 32)); });
  $$('[data-p]').forEach(b => b.onclick = () => { st.k = b.dataset.p; st.g = null; partyModal(); });
  $$('[data-g]').forEach(b => b.onclick = () => { const id = +b.dataset.g; if (st.g.includes(id)) st.g = st.g.filter(x => x !== id); else if (st.g.length < P.g) st.g.push(id); else { toast(`Max ${P.g} gäster.`, '🎉'); return; } partyModal(); });
  $('#pcancel').onclick = () => { UI.pt = null; closeModal(); };
  $('#pgo').onclick = () => { if (startParty(st.k, st.g, s)) { UI.pt = null; closeModal(); } };
}
function startParty(k, ids, host) {
  const P = PARTIES[k]; if (hood().party || !spend(P.pr)) return false;
  const guests = [...ids];
  for (const n of G.npcs.filter(n => visible(n) && !atHouse(n) && stageIdx(n) >= 2 && !guests.includes(n.id)).sort(() => Math.random() - .5)) { if (guests.length >= P.g) break; guests.push(n.id); }
  guests.forEach((id, i) => G.arrivals.push({ id, at: G.t + 20 + i * 8, party: 1 }));
  hood().party = { k, host: host && host.id, guests, start: G.t, end: G.t + P.mins, sum: 0, n: 0, next: G.t + 30 };
  emit(host || selSim(), 'invite', {});
  toast(`${P.n} är igång! Gästerna kommer om en liten stund.`, P.e); logEv(`Familjen ${G.name} ordnade ${P.n.toLowerCase()}.`);
  return true;
}
function partyMinute() {
  const P = hood().party; if (!P || G.t < P.next) return;
  P.next = G.t + 10;
  const D = PARTIES[P.k], here = G.sims.filter(s => s.role === 'guest' && P.guests.includes(s.id) && present(s));
  for (const g of here) { g.party = D.late ? 1 : 0; g.leaveAt = Math.min(g.leaveAt, P.end); }
  if (here.length) {
    let v = here.reduce((a, g) => a + (g.needs.noje + g.needs.socialt) / 2, 0) / here.length;
    if (G.sims.some(s => present(s) && (['guitar', 'piano', 'dance'].includes(s.anim) || (s.cur && s.cur.it === 'dansa')))) v += D.late ? 10 : 5;
    if (G.food.some(f => !f.spoiled && f.n > 0)) v += P.k === 'middag' ? 14 : 7;
    if (G.puddles && G.puddles.length) v -= 4;
    P.sum += v; P.n++;
  }
  const h = hourOf();
  if ((h >= 23 || h < 5) && here.length >= 2 && !P.complained && chance(.2)) {
    P.complained = 1; const host = simById(P.host) && present(simById(P.host)) ? simById(P.host) : hh().find(s => present(s) && isAdult(s));
    const nb = G.npcs.filter(n => visible(n) && stageIdx(n) >= 3 && !P.guests.includes(n.id) && !atHouse(n));
    if (host && nb.length) evFire('grannklagomal', host, { nid: pick(nb).id });
  }
  const pending = G.arrivals.some(a => a.party && P.guests.includes(a.id));
  if (G.t >= P.end || (G.t > P.start + 90 && !here.length && !pending)) endParty();
}
function endParty() {
  const P = hood().party; if (!P) return; hood().party = null;
  const D = PARTIES[P.k], avg = P.n ? P.sum / P.n : 30, stars = avg >= 70 ? 3 : avg >= 54 ? 2 : 1;
  for (const s of hh()) {
    if (!present(s) || s.stage === 'bebis') continue;
    addMood(s, 'fest' + stars);
    for (const id of P.guests) { const r = rel(s, id); if (r.met || stars > 1) { r.met = 1; r.f = clamp(r.f + (stars === 3 ? 10 : stars === 2 ? 5 : -3), -100, 100); } }
  }
  for (const g of G.sims.filter(s => s.role === 'guest' && P.guests.includes(s.id))) { g.party = 0; g.leaveAt = Math.min(g.leaveAt, G.t + 20); }
  const txt = ['', 'Festen floppade. Gästerna gick tidigt hem och gäspade.', 'En trevlig kväll! Gästerna hade det bra.', 'Succé! Alla pratar om festen i flera dagar.'][stars];
  toast(`${D.e} ${D.n}: ${'⭐'.repeat(stars)} ${txt}`, '🎉'); logEv(`${D.n}en fick ${stars} av 3 stjärnor. ${txt}`);
  if (stars === 3) { news('🎉', `Familjen ${G.name}s ${D.n.toLowerCase()} var veckans snackis i kvarteret.`); if (typeof chron === 'function') chron('🎉', `Familjen höll en ${D.n.toLowerCase()} som blev en riktig succé.`, 4); confetti(hh().find(present)); }
  G.stats.parties = (G.stats.parties || 0) + 1; if (stars === 3) G.stats.party3 = (G.stats.party3 || 0) + 1;
}

// ---- grannhändelser ---------------------------------------------------------------------------------------
const metNpcs = s => G.npcs.filter(n => visible(n) && !atHouse(n) && (G.rels[relKey(s.id, n.id)] || {}).met);
Object.assign(EVENTS, {
  knack: {
    t: 'Det knackar på dörren', w: 0, who: () => false, img: 'nyhem',
    text: (s, x) => { const n = npcById(x.nid), r = n && G.rels[relKey(s.id, n.id)]; return n ? `${n.name} ${n.sur} står utanför dörren${r && r.f >= 35 ? ' med ett stort leende' : ''}. "Hej! Jag gick förbi och tänkte titta in."` : 'Det knackade, men ingen stod där.'; },
    opts: [
      { n: 'Bjud in på fika', ok: (s, x) => !!npcById(x.nid) && !atHouse(npcById(x.nid)), w: s => 3 + T(s, 'social', 'glad') * 2, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; G.arrivals.push({ id: n.id, at: G.t + 1, ok: 1 }); return `${n.name} kommer in och slår sig ner.`; } },
      { n: 'Prata en stund i dörren', w: () => 2, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; const r = rel(s, n); r.met = 1; r.f = Math.min(100, r.f + 5); needAdd(s, 'socialt', 15); return `${s.name} och ${n.name} pratade en stund på trappan.`; } },
      { n: 'Låtsas att ingen är hemma', w: s => 1 + T(s, 'enstoring', 'lat') * 3, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; const r = rel(s, n); r.f -= r.f >= 35 ? 8 : 3; return `${n.name} knackade en gång till och gick sedan hem igen.`; } }
    ]
  },
  grannlan: {
    t: 'Grannen vill låna', w: 1.3, cd: 6, who: s => isAdult(s) && metNpcs(s).length > 0,
    mk: s => ({ nid: pick(metNpcs(s))?.id, what: pick(['en kopp socker', 'stegen', 'borrmaskinen', 'gräsklipparen', 'en tårtform', 'ett par stövlar']) }),
    text: (s, x) => { const n = npcById(x.nid); return `${npcName(x.nid)} ringer på och undrar om ${n ? pron(n) : "hen"} kan få låna ${x.what}.`; },
    opts: [
      { n: 'Klart det!', w: s => 3 + T(s, 'glad', 'social') * 2, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; const r = rel(s, n); r.met = 1; r.f = Math.min(100, r.f + 9); if (chance(.35)) { addMood(s, 'gjorde_ratt'); return `${n.name} kom tillbaka dagen efter med en hembakad kaka som tack!`; } if (chance(.15)) return `Ingen har sett till ${x.what} sedan dess…`; return `${n.name} blev jätteglad.`; } },
      { n: 'Nej, tyvärr', w: s => 1 + T(s, 'prydlig', 'enstoring') * 2, fn: (s, x) => { const n = npcById(x.nid); if (n) rel(s, n).f -= 6; return `${npcName(x.nid)} såg lite besviken ut.`; } }
    ]
  },
  grannfest_inb: {
    t: 'Inbjudan till grannfest', w: 1, cd: 8, big: 1, who: s => (isAdult(s) || s.stage === 'tonaring') && hourOf() >= 12 && hourOf() < 19 && metNpcs(s).length > 0,
    mk: s => ({ nid: pick(metNpcs(s))?.id }),
    text: (s, x) => `${npcName(x.nid)} har fest i kväll och hela familjen ${G.name} är bjuden! "Det kommer massor av folk från kvarteret."`,
    opts: [
      { n: 'Hela familjen går', w: s => 3 + T(s, 'social') * 3, fn: (s, x) => { const who = hh().filter(m => present(m) && stageIdx(m) >= 2 && !(m.cur && m.cur.k === 'trip')); for (const m of who) queue(m, A.trip('grannfest', { data: { nid: x.nid } }), true); return `${who.map(m => m.name).join(', ')} går på fest.`; } },
      { n: 'Gå dit själv', w: s => 2, fn: (s, x) => { queue(s, A.trip('grannfest', { data: { nid: x.nid } }), true); return `${s.name} går på fest.`; } },
      { n: 'Tacka nej', w: s => 1 + T(s, 'enstoring', 'lat') * 3, fn: (s, x) => { const n = npcById(x.nid); if (n) rel(s, n).f -= 2; return 'Det blir en lugn kväll hemma.'; } }
    ]
  },
  grannbrak: {
    t: 'Grannfejd', w: .9, cd: 6, who: s => isAdult(s) && G.npcs.some(n => visible(n) && (G.rels[relKey(s.id, n.id)] || {}).f <= -15),
    mk: s => ({ nid: pick(G.npcs.filter(n => visible(n) && (G.rels[relKey(s.id, n.id)] || {}).f <= -15))?.id, what: pick(['har klagat på er häck till kommunen', 'parkerade framför er infart', 'har sagt elaka saker om er i matbutiken', 'kastade ner löv i er trädgård']) }),
    text: (s, x) => `${npcName(x.nid)} ${x.what}. ${s.name} kokar inombords.`,
    opts: [
      { n: 'Gå dit och säg ifrån', w: s => 1 + T(s, 'ambitios') * 2 + s.skills.charm * .3, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; const r = rel(s, n); if (chance(.3 + s.skills.charm * .07)) { r.f += 30; return `Efter en stund började de skratta åt alltihop. ${s.name} och ${n.name} är sams igen!`; } r.f -= 10; addMood(s, 'grannbrak'); return 'Det slutade med att båda skrek. Fejden fortsätter.'; } },
      { n: 'Förlåta och glömma', w: s => 2 + T(s, 'glad') * 3, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; rel(s, n).f += 15; addMood(s, 'gjorde_ratt'); return `${s.name} tar det högre vägen. Grannen verkar lite skamsen.`; } },
      { n: 'Ringa på och springa', w: s => 1 + T(s, 'slarvig') * 3 + (s.stage === 'tonaring' ? 2 : 0), fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; rel(s, n).f -= 10; needAdd(s, 'noje', 25); addMood(s, 'hamnd'); return `Ding dong – och iväg! ${s.name} fnissar bakom buskarna.`; } }
    ]
  },
  grannklagomal: {
    t: 'Grannen klagar', w: 0, who: () => false,
    text: (s, x) => `${npcName(x.nid)} står i morgonrock utanför dörren. "Det är mitt i natten! Kan ni sänka musiken?"`,
    opts: [
      { n: 'Förlåt, vi sänker', w: s => 2 + T(s, 'prydlig') * 2, fn: (s, x) => { const n = npcById(x.nid); if (n) rel(s, n).f += 2; const P = hood().party; if (P) P.end = Math.min(P.end, G.t + 30); return 'Festen lugnar ner sig och gästerna börjar gå hem.'; } },
      { n: 'Bjud in grannen', w: s => 2 + T(s, 'social') * 3, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; if (chance(.5)) { const P = hood().party; if (P) P.guests.push(n.id); G.arrivals.push({ id: n.id, at: G.t + 5, party: 1, ok: 1 }); rel(s, n).f += 10; rel(s, n).met = 1; return `${n.name} tvekade – och kom sedan in i morgonrocken och dansade!`; } rel(s, n).f -= 8; return `${n.name} fnös och gick hem.`; } },
      { n: 'Skruva upp volymen', w: s => 1 + T(s, 'slarvig') * 3, fn: (s, x) => { const n = npcById(x.nid); if (!n) return ''; rel(s, n).f -= 25; rel(s, n).met = 1; return `${n.name} smällde igen dörren. Det här kommer grannen inte att glömma.`; } }
    ]
  }
});

// ---- grannskapets eget liv ----------------------------------------------------------------------------
function knockMinute() {
  const h = hourOf(); if (h < 10 || h > 19 || !chance(1 / 2400)) return;
  if (G.sims.some(s => s.role === 'guest') || hood().party) return;
  const s = hh().find(m => present(m) && isAdult(m)); if (!s) return;
  const pool = G.npcs.filter(n => visible(n) && stageIdx(n) >= 2 && !atHouse(n));
  if (!pool.length) return;
  const w = pool.map(n => [n, 1 + Math.max(0, (bestRel(n) || { f: 0 }).f) / 15]);
  let r = Math.random() * w.reduce((a, x) => a + x[1], 0); let n = pool[0];
  for (const [m, v] of w) { r -= v; if (r <= 0) { n = m; break; } }
  evFire('knack', s, { nid: n.id }); sfx('bell');
}
function hoodDay() {
  const H = hood();
  // åldrande
  for (const n of [...G.npcs]) {
    if (atHouse(n)) continue;
    n.age = (n.age || 0) + 1;
    const S = STAGES[n.stage];
    if (n.stage === 'aldre') {
      if (!n.lifeY) n.lifeY = 72 + rnd(25);   // livslängd per granne, 72–96 år (snitt ca 84)
      if (ageY(n) >= n.lifeY && chance(.3)) {
        G.npcs = G.npcs.filter(x => x !== n); { const nm = `${n.name} ${n.sur}`; news('🕊️', nvar('dod', [`${nm} har somnat in, omgiven av sin familj.`, `${nm} har gått bort. Kvarteret har förlorat en av sina mest omtyckta grannar.`, `Minnesstund i parken för ${nm}, som somnade in stilla i går.`, `${nm} har lämnat oss. Hen blir saknad – särskilt av fåglarna som hen matade varje morgon.`, `Kvarteret sörjer ${nm}. Blommor och ljus har lagts vid brevlådan.`])); }
        const close = hh().filter(s => (G.rels[relKey(s.id, n.id)] || {}).f >= 35);
        for (const s of close) addMood(s, 'sorg_granne');
        if (typeof kyrkaNpcDeath === 'function') kyrkaNpcDeath(n, close);
        if (close.length) toast(`${n.name} har gått bort. ${close.map(s => s.name).join(' och ')} sörjer en god vän.`, '🕊️');
        for (const m of G.npcs) { const r = G.rels[relKey(n.id, m.id)]; if (r && (r.st === 'gift' || r.st === 'partner')) r.st = 'ex'; }
      }
      continue;
    }
    if (n.age >= S.days) {
      const next = STAGE_ORDER[STAGE_ORDER.indexOf(n.stage) + 1]; n.stage = next; n.age = 0;
      if (next === 'barn') { n.school = { perf: 50 }; n.look = randomLook(n.g, 'barn'); }
      const nm = `${n.name} ${n.sur}`;
      if (next === 'tonaring') news('🎒', nvar('hogstadiet', [`${nm} har börjat högstadiet.`, `${nm} har börjat högstadiet och har redan valt musik som tillval.`, `Första dagen på högstadiet för ${nm} – nya skåp, nya lärare och nya kompisar.`, `${nm} har börjat högstadiet och cyklar numera själv till skolan.`]));
      if (next === 'ung') { n.school = null; news('🎓', nvar('student', [`${nm} har tagit studenten! Grattis!`, `${nm} sprang ut med studentmössan och sjöng så det hördes över hela kvarteret.`, `Studentflak på gatan: ${nm} firade studenten med ballonger och tutande.`, `${nm} har tagit studenten med fina betyg och funderar på att plugga vidare.`, `Grattis till ${nm} som tagit studenten – mottagningen bjöd på tårta i trädgården.`])); }
      if (next === 'aldre') { news('🌅', nvar('pension', [`${nm} har gått i pension.`, `${nm} har gått i pension och tänker ägna sig åt trädgården på heltid.`, `Tårta och tal när ${nm} gick i pension efter ett långt arbetsliv.`, `${nm} har gått i pension och har redan bokat en resa till ${pick(['Gotland', 'Italien', 'fjällen', 'Kanarieöarna'])}.`, `Nu är det slutjobbat för ${nm}, som gått i pension. Arbetskamraterna gav en fiskespö i present.`])); if (n.look && n.look.hc != null && chance(.7)) n.look.hc = 6; }
    }
  }
  // kärlek
  // (NPC-liv steg 7 i npcvarld.js ersätter slumpade par med par som faktiskt blivit förälskade)
  const single = G.npcs.filter(n => isAdult(n) && !npcPartner(n) && !atHouse(n));
  if (typeof nlLoveDay !== 'function' && single.length >= 2 && chance(.12)) {
    const a = pick(single), b = pick(single.filter(x => x !== a && Math.abs(stageIdx(x) - stageIdx(a)) <= 1));
    if (b) { const r = rel(a, b); r.met = 1; r.f = 60; r.r = 60; r.st = 'partner'; { const A = `${a.name} ${a.sur}`, B = `${b.name} ${b.sur}`; news('💕', nvar('par', [`${A} och ${B} har blivit ett par!`, `Kärlek i kvarteret: ${A} och ${B} har setts hand i hand i parken.`, `${A} och ${B} är tillsammans – de träffades ${pick(['på torget', 'i kön på kaféet', 'på gymmet', 'på biblioteket', 'på en grannfest'])}.`, `Det sägs att ${A} och ${B} har blivit kära. Grannarna har märkt det länge.`])); } }
  }
  const kidsN = G.npcs.filter(n => ['bebis', 'barn', 'tonaring'].includes(n.stage)).length;   // få barn i stan: oftare bebisar och barnfamiljer som flyttar in
  for (const a of G.npcs) {
    const p = npcPartner(a); if (!p || p[0].id < a.id || p[0].role === 'hh') continue; // ihop med någon i familjen: det avgör familjen själv
    const b = p[0], r = rel(a, b);
    if (r.st === 'partner' && chance(.05)) { r.st = 'gift'; b.sur = a.sur; if (typeof kyrkaNpcWedding === 'function') kyrkaNpcWedding(a, b); news('💒', nvar('gift', [`${a.name} och ${b.name} ${a.sur} har gift sig! Bröllopet hölls i kvarterets park.`, `Ris och jubel när ${a.name} och ${b.name} ${a.sur} gifte sig i stadens kyrka.`, `${a.name} och ${b.name} ${a.sur} sa ja till varandra en solig eftermiddag – festen pågick till midnatt.`, `Bröllop i kvarteret! ${a.name} och ${b.name} ${a.sur} är nu gifta och åker på smekmånad till ${pick(['Paris', 'Rom', 'Skagen', 'Lofoten'])}.`]));
      const s = hh().find(m => present(m) && (G.rels[relKey(m.id, a.id)] || {}).f >= 20); if (s) evFire('grannfest_inb', s, { nid: a.id }); }
    else if (r.st === 'gift' && a.stage !== 'aldre' && b.stage !== 'aldre' && (typeof nlHappy !== 'function' || nlHappy(r)) && chance(kidsN < 5 ? .12 : kidsN < 9 ? .05 : .02) && G.npcs.length < 34) {
      const kid = newSim({ stage: 'bebis', role: 'npc', sur: a.sur, parents: [a.id, b.id] }); delete kid.x; kid.age = 0; G.npcs.push(kid);
      { const k = kid.g === 'k' ? 'dotter' : 'son', g = 2800 + rnd(18) * 100; news('🍼', nvar('bebis', [`${a.name} och ${b.name} ${a.sur} har fått en liten ${k}, ${kid.name}!`, `Välkommen ${kid.name}! ${a.name} och ${b.name} ${a.sur} har fått en ${k} som vägde ${NKR(g)} gram.`, `Det har blivit en ${k} hos familjen ${a.sur}. Lilla ${kid.name} sover gott i vagnen.`, `${a.name} och ${b.name} ${a.sur} är föräldrar till ${kid.name}, kvarterets nyaste invånare.`])); }
    }
  }
  // inflytt och utflytt
  const vis = G.npcs.filter(visible);
  const wantKids = kidsN < 5 && G.npcs.length < 30 && chance(.5), sur0 = stanHarPlats() && ledigtEfternamn();
  if (sur0 && (vis.length < 9 || (vis.length < 28 && chance(vis.length < 22 ? .06 : .02)) || wantKids)) {   // inflyttningen avtar när stan är stor
    const sur = sur0, st = wantKids ? pick(['ung', 'vuxen', 'vuxen']) : pick(['ung', 'vuxen', 'vuxen', 'aldre']), a = newSim({ stage: st, role: 'npc', sur }); delete a.x; a.age = rnd(STAGES[st].days); G.npcs.push(a);
    const fam = [a];
    if (wantKids || chance(.6)) { const b = newSim({ stage: st === 'aldre' ? 'aldre' : pick(['ung', 'vuxen']), role: 'npc', sur, g: a.g === 'k' ? 'm' : 'k' }); delete b.x; G.npcs.push(b); const r = rel(a, b); r.st = 'gift'; r.f = 70; r.r = 70; r.met = 1; fam.push(b);
      if (st !== 'aldre' && (wantKids || chance(.6))) for (let k = 0; k < (wantKids ? 1 + rnd(2) : 1); k++) { const c = newSim({ stage: pick(['barn', 'barn', 'tonaring']), role: 'npc', sur, parents: [a.id, b.id] }); delete c.x; c.age = rnd(STAGES[c.stage].days); G.npcs.push(c); fam.push(c); } }
    { const nn = fam.map(n => n.name).join(', '); news('📦', nvar('inflytt', [`Familjen ${sur} har flyttat in i kvarteret: ${nn}. Hälsa gärna!`, `Flyttbilen har varit här: ${nn} ${sur} är nya grannar i kvarteret.`, `Nya ansikten på gatan! Familjen ${sur} (${nn}) kommer från ${pick(['Göteborg', 'Umeå', 'Malmö', 'landet', 'Norrland', 'Stockholm'])}.`, `Välkomna ${nn} ${sur}! Familjen har flyttat in och lovar att bjuda på fika.`])); }
  } else if (typeof nlWorldDay !== 'function' && vis.length > 18 && chance(.15)) { // med NPC-liv flyttar folk av ett skäl (npcvarld.js)
    const isKid = m => ['bebis', 'barn', 'tonaring'].includes(m.stage), kidFam = n => isKid(n) || G.npcs.some(m => isKid(m) && (m.parents || []).includes(n.id));
    const away = pick(G.npcs.filter(n => visible(n) && !atHouse(n) && !(kidsN < 6 && kidFam(n)) && !hh().some(s => (G.rels[relKey(s.id, n.id)] || {}).f >= 20) && !(typeof npcKin === 'function' && npcKin(n))));
    if (away) { const famIds = [away.id, ...G.npcs.filter(m => (m.parents || []).includes(away.id) || ['gift', 'partner'].includes((G.rels[relKey(m.id, away.id)] || {}).st)).map(m => m.id)];
      G.npcs = G.npcs.filter(n => !famIds.includes(n.id) || atHouse(n)); { const nm = `${away.name} ${away.sur}${famIds.length > 1 ? ' med familj' : ''}`; news('🚚', nvar('utflytt', [`${nm} har flyttat från kvarteret.`, `${nm} har flyttat till ${pick(['stan', 'landet', 'kusten', 'en lägenhet i centrum', 'Norge'])}. Lycka till!`, `Hejdå ${nm}! Flyttlasset gick i morse.`, `${nm} har sålt huset och flyttat. Grannarna vinkade av dem.`])); } }
  }
  // småprat
  if (chance(.5) && vis.length) {
    const n = pick(G.npcs.filter(n => visible(n) && stageIdx(n) >= 2)); if (n) { const nm = `${n.name} ${n.sur}`, se = seasonOf()[0], r = (a, b) => a + rnd(b - a + 1);
      const fish = pick(['en gädda', 'en abborre', 'en gös', 'en lax', 'en öring']), kg = fish === 'en abborre' ? (r(8, 19) / 10).toString().replace('.', ',') : r(2, 9);
      const P = [
        ['🎣', `${nm} fick ${fish} på ${kg} kilo i sjön.`, ['var', 'sommar', 'host']], ['🎣', `${nm} pimplade upp ${r(5, 30)} abborrar genom isen.`, ['vinter']],
        ['🎃', `${nm} vann kvarterets pumpatävling med en pumpa på ${r(18, 60)} kilo.`, ['host']], ['🍎', `${nm} har plockat ${r(20, 90)} kilo äpplen och bjuder alla grannar på must.`, ['host']],
        ['🌻', `${nm}s solrosor är nu över ${r(2, 3)} meter höga.`, ['sommar']], ['🍓', `${nm} har haft rekordskörd av jordgubbar i år.`, ['sommar']], ['🌷', `${nm}s tulpanrabatt lockar fotografer från hela stan.`, ['var']],
        ['⛄', `${nm} byggde en snögubbe som är ${r(2, 4)} meter hög.`, ['vinter']], ['⛸️', `${nm} har spolat en isbana på tomten – alla barn är välkomna.`, ['vinter']], ['🎿', `${nm} åkte ${r(20, 90)} kilometer skidor förra helgen.`, ['vinter']],
        ['🚗', `${nm} har köpt en ny bil. Den är ${pick(['knallröd', 'citrongul', 'mintgrön', 'blank svart', 'himmelsblå'])}!`], ['🚲', `${nm} cyklade ${r(30, 200)} mil i somras och har slitit ut två däck.`],
        ['🏃', `${nm} sprang ${pick(['ett halvmaraton', 'ett maraton', 'Stadsloppet', 'tio kilometer'])} på rekordtid.`], ['🏊', `${nm} simmade ${r(1, 5)} kilometer i sjön utan att stanna.`, ['sommar']],
        ['🐕', `${nm} har skaffat en ${pick(['valp', 'kattunge', 'kanin', 'papegoja', 'marsvin'])} som heter ${pick(['Kanelbulle', 'Sigge', 'Doris', 'Pelle', 'Smulan', 'Bamse', 'Kexet'])}.`],
        ['🎨', `${nm} ställer ut sina ${pick(['tavlor', 'skulpturer', 'fotografier', 'akvareller'])} på biblioteket.`], ['🎸', `${nm} har startat ett band som repar i garaget varje torsdag.`],
        ['🍰', `${nm} bakade ${r(80, 300)} kanelbullar till skolans loppis.`], ['🥧', `${nm}s ${pick(['rabarberpaj', 'kladdkaka', 'prinsesstårta', 'äppelkaka'])} vann bakdysten på torget.`],
        ['📚', `${nm} har läst ${r(40, 120)} böcker i år och toppar bibliotekets lästävling.`], ['♟️', `${nm} vann stadens schackturnering efter en nervkittlande final.`],
        ['🧶', `${nm} har stickat ${r(10, 40)} par vantar till stadens hemlösa.`], ['🔭', `${nm} tror sig ha sett ett UFO över parken. Polisen utreder inte saken.`],
        ['🦔', `${nm} har byggt ett igelkottshotell i trädgården. Tre gäster har redan checkat in.`, ['sommar', 'host']], ['🐝', `${nm} har skaffat bikupor och säljer egen honung.`, ['var', 'sommar']],
        ['🎤', `${nm} sjöng i ${pick(['kyrkokören', 'allsången i parken', 'talangjakten'])} och fick stående ovationer.`], ['🏆', `${nm} vann ${pick(['boulemästerskapet', 'frågesporten på kaféet', 'dartturneringen', 'kubbturneringen'])}.`],
        ['🪴', `${nm} har en krukväxt som blommat för första gången på ${r(5, 20)} år.`], ['🔑', `${nm} låste in sig på balkongen och fick hjälp av brandkåren att komma in.`],
      ].filter(x => !x[2] || x[2].includes(se));
      const [e, t] = nvar('smaprat', P); news(e, t); }
  }
}

// ---- grannskapsöversikten ------------------------------------------------------------------------------
function hoodModal(tab) {
  UI.hoodTab = tab || UI.hoodTab || 'grannar';
  const s = selSim(), H = hood();
  const can = s && s.role === 'hh' && s.state === 'here' && stageIdx(s) >= 2;
  const list = G.npcs.filter(visible).map(n => [n, G.rels[relKey(s.id, n.id)]]).sort((a, b) => (b[1] && b[1].met ? b[1].f + 200 : -300 + stageIdx(b[0])) - (a[1] && a[1].met ? a[1].f + 200 : -300 + stageIdx(a[0])));
  const friends = list.filter(([, r]) => r && r.f >= 35).length, enemies = list.filter(([, r]) => r && r.f <= -15).length;
  let body;
  if (UI.hoodTab === 'grannar') {
    body = `<p class="sub">${s.name} känner ${list.filter(([, r]) => r && r.met).length} av ${list.length} grannar · ${friends} vänner${enemies ? ` · ${enemies} ovänner` : ''}</p>
    <div class="nbs">${list.map(([n, r]) => { const p = npcPartner(n), here = atHouse(n), f = r ? r.f : 0;
      return `<div class="nb ${r && r.met ? '' : 'unk'}"><span class="rp" data-pid="${n.id}"></span><div class="nbi"><b>${esc(n.name)} ${esc(n.sur)}</b><small>${STAGES[n.stage].n}${r && r.met ? ' · ' + n.traits.map(t => TRAITS[t] ? TRAITS[t].e : '').join('') : ''}${typeof npcInfo === 'function' ? npcInfo(n, r) : ''}${p ? ` · ${p[1] === 'gift' ? 'gift med' : 'ihop med'} ${esc(p[0].name)}` : ''}</small>
        <div class="fbar"><span style="${f >= 0 ? `left:50%;width:${f / 2}%` : `left:${50 + f / 2}%;width:${-f / 2}%`};background:${f >= 0 ? '#5fbf6f' : '#e2553f'}"></span></div><small class="rl">${relLabel(r)}${here ? ' · här just nu' : ''}</small></div>
        <div class="nba">${r && r.met ? `<button data-a="call" data-n="${n.id}" ${can ? '' : 'disabled'} title="Ring">📞</button><button data-a="inv" data-n="${n.id}" ${here ? 'disabled' : ''} title="Bjud hem">🏠</button><button data-a="visit" data-n="${n.id}" ${can && !here && f >= 15 ? '' : 'disabled'} title="Hälsa på">🚶</button>` : `<button data-a="inv" data-n="${n.id}" ${here ? 'disabled' : ''} title="Bjud hem och hälsa">👋</button>`}</div></div>`; }).join('')}</div>`;
  } else if (UI.hoodTab === 'familjer' && typeof famTabHtml === 'function') body = famTabHtml(s);
  else {
    body = H.news.length ? `<div class="news">${H.news.map(e => `<div><span>${e.e}</span><p>${esc(e.t)}</p><small>Dag ${e.d + 1}</small></div>`).join('')}</div>` : '<p class="sub">Inga nyheter än. Grannskapsbladet kommer ut varje morgon.</p>';
  }
  modal(`<h2>🏘️ Grannskapet</h2><div class="chips tabs"><button data-t="grannar" class="${UI.hoodTab === 'grannar' ? 'on' : ''}">👥 Grannar</button><button data-t="familjer" class="${UI.hoodTab === 'familjer' ? 'on' : ''}">🌳 Familjer</button><button data-t="blad" class="${UI.hoodTab === 'blad' ? 'on' : ''}">📰 Grannskapsbladet</button><button id="hparty">🎉 Ordna fest</button></div>${body}<div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $$('.nbs .rp, .fams .rp').forEach(el => { const o = npcById(+el.dataset.pid); if (o) el.appendChild(portrait(o, 44)); });
  $$('[data-t]').forEach(b => b.onclick = () => hoodModal(b.dataset.t));
  $('#hparty').onclick = () => partyModal();
  $('#ok').onclick = closeModal;
  $$('.nba [data-a]').forEach(b => b.onclick = () => {
    const n = npcById(+b.dataset.n); if (!n) return; const a = b.dataset.a;
    if (a === 'call') { queue(s, A.call(n.id), true); toast(`${s.name} ringer ${n.name}.`, '📱'); closeModal(); }
    if (a === 'inv') { inviteNpc(n, 25 + rnd(20)); toast(`${n.name} kommer över om en liten stund.`, '📞'); closeModal(); }
    if (a === 'visit') { queue(s, A.trip('besok', { data: { nid: n.id } }), true); toast(`${s.name} går och hälsar på ${n.name}.`, '🚶'); closeModal(); }
  });
}

// ---- krokar ------------------------------------------------------------------------------------------
{
  const _mt = minuteTick;
  minuteTick = function () { _mt(); partyMinute(); knockMinute(); };
  const _nd = newDay;
  newDay = function () { const last = G.lastDay; _nd(); if (G.lastDay !== last) hoodDay(); };
  const _spawn = npcSpawn;
  npcSpawn = function (n, role) { if (n.stage === 'bebis') return null; return _spawn(n, role); };
  if (typeof moveHouse === 'function') {
    const _mv = moveHouse;
    moveHouse = function (k, keep) { _mv(k, keep); welcomeWagon(); };
  }
}
function welcomeWagon() {
  const pool = G.npcs.filter(n => visible(n) && isAdult(n) && !atHouse(n)).sort(() => Math.random() - .5).slice(0, 2);
  pool.forEach((n, i) => G.arrivals.push({ id: n.id, at: G.t + 90 + i * 10, welcome: 1 }));
  if (pool.length) { hood().welcome = pool.map(n => n.id); news('🏡', `Familjen ${G.name} har flyttat in i kvarteret. Välkomna!`); }
}
{
  const _ta = tickArrivals;
  tickArrivals = function () {
    const W0 = hood().welcome; _ta();
    if (W0) for (const s of G.sims.filter(x => x.role === 'guest' && W0.includes(x.id) && !['coming', 'ringing', 'nobody'].includes(x.door))) {
      hood().welcome = W0.filter(id => id !== s.id); if (!hood().welcome.length) hood().welcome = null;
      toast(`${s.name} kommer med en hembakad kaka för att hälsa er välkomna till kvarteret!`, '🍰');
      for (const m of hh()) { const r = rel(m, s); r.met = 1; r.f = Math.max(r.f, 15); addMood(m, 'valkomnad'); }
    }
  };
}
