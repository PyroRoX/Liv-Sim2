// ---- samtal 2: relationskort, initiativ från andra, dejter, sms, rykte, gruppsamtal och gester ------------------
// Bygger vidare på samtal.js (sx*-funktionerna).

Object.assign(MOODLETS, {
  sx_utanfor: { n: 'Kände sig utanför', v: -8, emo: 'obekvam', dur: 180 },
  sx_grupp: { n: 'Härligt gruppsnack', v: 9, emo: 'glad', dur: 240 },
  sx_tog_over: { n: 'Pratade på för mycket', v: 3, emo: 'energisk', dur: 120 },
  sx_dejt_top: { n: 'En magisk dejt', v: 24, emo: 'strålande', dur: 900 },
  sx_dejt_stel: { n: 'Stel dejt', v: -10, emo: 'generad', dur: 360 },
  sx_sms: { n: 'Fick ett gulligt sms', v: 6, emo: 'glad', dur: 180 },
  sx_hjalpsam: { n: 'Fanns där för en vän', v: 8, emo: 'glad', dur: 300 },
  sx_nej_dejt: { n: 'Fick nej till dejten', v: -10, emo: 'generad', dur: 300 },
  sx_saknad: { n: 'Saknar en gammal vän', v: -4, emo: 'ledsen', dur: 240 },
  sx_forsta_kyss: { n: 'Första kyssen!', v: 20, emo: 'flortig', dur: 900 }
});
const sxNear = (s, x, d = 4.5) => x && x !== s && x.state === 'here' && present(x) && x.stage !== 'bebis' && x.role !== 'service' && (x.lv | 0) === (s.lv | 0) && Math.hypot(x.x - s.x, x.y - s.y) <= d && !asleep(x);
const sxIsHH = x => x && x.role === 'hh';
const sxName = x => x ? x.name : 'någon';
const SX_GEST = new Set(['laugh', 'cross', 'comfort', 'angry', 'shrug']);

// ================= 5. rykte bland grannarna (per person) =================
// s.rk = { v: vänlig, s: skvaller, b: bråk, c: charm }
function sxRk(s) { return s.rk || (s.rk = { v: 0, s: 0, b: 0, c: 0 }); }
const SX_RK = { v: ['Omtyckt', '😊'], s: ['Skvallerbytta', '🗣️'], b: ['Bråkstake', '😤'], c: ['Charmör', '😘'] };
function sxRep(s) {
  const k = sxRk(s); let best = null, bv = 6;
  for (const x of ['b', 's', 'c', 'v']) if (k[x] > bv) { bv = k[x]; best = x; }
  if (best) return { k: best, n: SX_RK[best][0], e: SX_RK[best][1] };
  return k.v + k.c > 2 ? { k: 'ok', n: 'Schysst', e: '🙂' } : { k: 'ny', n: 'Okänd', e: '🫥' };
}
function sxRkAdd(s, k, v) {
  if (!s || s.role === 'service' || s.role === 'walker') return;
  const before = sxRep(s).k, R = sxRk(s); R[k] = Math.min(30, R[k] + v);
  const now = sxRep(s);
  if (now.k !== before && sxIsHH(s) && SX_RK[now.k]) toast(`Ryktet går i kvarteret: ${s.name} är en ${now.n.toLowerCase()} ${now.e}`, now.e, s);
}
{
  const _ch = sxChance;
  sxChance = function (a, b, D, r, disp) {
    let p = _ch.apply(this, arguments);
    if (D.mean || D.p || r.st === 'familj' || r.f >= 30) return p;
    const rp = sxRep(a).k;
    if (rp === 'v') p += .07; else if (rp === 'b') p -= .1;
    else if (rp === 's') p -= D.id === 'hemlighet' ? .2 : .04;
    else if (rp === 'c' && D.g === 'Romantisk') p += .06;
    return clamp(p, .05, .98);
  };
}

// ================= upprepning: samma sak om och om igen blir tjatigt =================
function sxRecent(r, id, mins = 240) { return (r.hist || []).filter(h => h.id === id && G.t - h.t < mins).length; }
{
  const _ch2 = sxChance;
  sxChance = function (a, b, D, r) {
    let p = _ch2.apply(this, arguments);
    const n = D.mean || D.id === 'betala' ? 0 : sxRecent(r, D.id);
    return n ? clamp(p - Math.min(.45, n * .15), .05, .95) : p;
  };
}
// ================= efter varje samtal: historik, senaste kontakt, rykte, gester =================
{
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok, f0, city) {
    const rep = D.mean ? 0 : sxRecent(r, D.id);
    _af.apply(this, arguments);
    if (rep && ok && r.f > f0) r.f = f0 + (r.f - f0) / (1 + rep);
    if (rep >= 2 && ok && chance(.5)) sxToast(`${b.name}: "Igen? Vi gjorde ju just det där…"`, '🙄', a, b);
    r.lc = G.t;
    r.hist = r.hist || []; r.hist.unshift({ t: G.t, by: a.id, id: D.id, ok: ok ? 1 : 0 }); if (r.hist.length > 8) r.hist.length = 8;
    // rykte
    if (D.mean) { sxRkAdd(a, 'b', D.id === 'snasa' ? .8 : 1.5); if (b.role === 'npc' && sxIsHH(a) && typeof repAdd === 'function' && chance(.3)) repAdd(-1, `${a.name} var elak mot en granne`); }
    else if (D.id === 'skvallra') sxRkAdd(a, 's', 1.5);
    else if (ok && D.g === 'Romantisk' && !sxPartner(r)) sxRkAdd(a, 'c', .6);
    else if (ok && ['Vänlig', 'Stöd', 'Familj', 'Ämnen', 'Rolig'].includes(D.g) && r.st !== 'familj') sxRkAdd(a, 'v', D.g === 'Stöd' ? .6 : .25);
    if (ok && D.id === 'halsa') { const rp = sxRep(a).k; if (rp === 'v') r.f = clamp(r.f + 3, -100, 100); if (rp === 'b') r.f = clamp(r.f - 4, -100, 100); }
    // gest efteråt
    if (!city) a._sxG = sxGestFor(D, ok, b);
  };
}
function sxGestFor(D, ok, b) {
  let ga = null, gb = null;
  if (D.mean) { ga = 'angry'; gb = 'cross'; }
  else if (!ok) { ga = 'shrug'; gb = D.g === 'Romantisk' ? 'cross' : null; }
  else if (D.g === 'Rolig' || D.mood === 'skrattade') { ga = 'laugh'; gb = 'laugh'; }
  else if (['trosta', 'lugna', 'lyssna'].includes(D.id)) { ga = 'comfort'; gb = null; }
  else if (D.id === 'fira') { ga = 'laugh'; gb = 'laugh'; }
  else if (D.id === 'konfrontera' || D.id === 'brak') { ga = 'angry'; gb = 'angry'; }
  else if (D.topic && sxLikes(b)[D.topic] > 0) { ga = 'talk'; gb = 'laugh'; }
  if (!ga && !gb) return null;
  return { a: ga, b: gb, t: b.id };
}
// ================= 7. samtalen syns: ämnesbubblor, stämning och gester =================
{
  const _sp = socialPhases;
  socialPhases = function (s, a) {
    const ph = _sp.apply(this, arguments); if (!ph) return ph;
    const D = SOCIAL.find(x => x.id === a.it), t = simById(a.target);
    // pratbubblorna visar ämnet och stämningen
    const main = ph.find(p => p.k === 'do' && p.tick);
    if (main && D) {
      const tk = main.tick;
      main.tick = (s2, a2, dt) => {
        if (D.topic || D.g === 'Romantisk' || D.mean || D.g === 'Stöd') {
          if (Math.random() < dt * .3) {
            const r = rel(s2, t), vb = SX_VB[sxVibe(r)][1];
            const pool = D.topic ? [SX_TOP[D.topic][1], SX_TOP[D.topic][1], vb] : D.mean ? ['💢', '😤', '🗯️'] : D.g === 'Romantisk' ? ['💕', '💗', vb] : ['🫂', '💬', vb];
            bubble(chance(.5) ? s2 : t, pick(pool), 1.8, 'say');
          }
          if (Math.hypot(t.x - s2.x, t.y - s2.y) > 2.5 || !present(t) || (t.lv | 0) !== (s2.lv | 0)) { failAction(s2, '😕'); return; }
          if (asleep(t)) { failAction(s2, '💤'); return; }
          return;
        }
        return tk(s2, a2, dt);
      };
    }
    if (!t) return ph;
    const p = { k: 'do', dur: 2.6, anim: 'talk', faceTo: () => [t.x, t.y] };
    p.start = (s2) => {
      const g = s2._sxG; s2._sxG = null;
      if (!g || g.t !== t.id || !present(t) || asleep(t)) { p.dur = 0; return; }
      if (g.a) s2.anim = g.a;
      if (g.a === 'comfort') trostNara(s2, t, p.dur);
      if (g.b && (!t.cur || ['walk', 'idle', 'talk'].includes(t.anim) || t.cur.k === 'go')) { t.anim = g.b; t.lockUntil = G.t + p.dur; t.path = null; t._sxGU = G.t + p.dur + .5; t.dir = [s2.x - t.x, s2.y - t.y]; }
      if (g.b === 'laugh') setExpr(t, 'skrattar', 3); if (g.a === 'laugh') setExpr(s2, 'skrattar', 3);
      if (g.b === 'cross' && t.role !== 'walker') bubble(t, '😒', 2, 'say');
    };
    p.end = (s2) => { for (const x of [s2, t]) if (x && SX_GEST.has(x.anim)) x.anim = null; if (s2.gUntil) { s2.gx = 0; s2.gy = 0; } };
    return [...ph, p];
  };
}

// ================= 1. relationskortet =================
function sxRelModal(s, o) {
  if (!s || !o) return;
  const r = rel(s, o), kn = sxKn(r, s), L = sxLikes(s), rp = sxRep(o);
  const chips = Object.keys(SX_TOP).map(k => { const v = kn[k], sh = v === 1 && L[k] > 0; return `<span class="sxchip ${v === 1 ? 'up' : v === -1 ? 'dn' : v === 0 ? 'nu' : 'uk'}" title="${v === undefined ? 'Okänt' : v > 0 ? 'Gillar' : v < 0 ? 'Ogillar' : 'Neutral'}">${SX_TOP[k][1]} ${SX_TOP[k][0]} ${v === 1 ? '👍' : v === -1 ? '👎' : v === 0 ? '😐' : '❓'}${sh ? ' 💞' : ''}</span>`; }).join('');
  const facts = [];
  const g1 = sxGrudge(r, o), g2 = sxGrudge(r, s);
  if (g1) facts.push(`😠 ${o.name} är sur på ${s.name} i ${Math.max(1, Math.ceil((g1.until - G.t) / 60))} h till – be om ursäkt!`);
  if (g2) facts.push(`😤 ${s.name} är sur på ${o.name} i ${Math.max(1, Math.ceil((g2.until - G.t) / 60))} h till.`);
  if (r.debt) facts.push(r.debt.who === s.id ? `💸 ${s.name} är skyldig ${o.name} ${r.debt.amt} kr${G.t - r.debt.t > 5 * 1440 ? ' (försenat!)' : ` (${Math.max(0, 5 - Math.floor((G.t - r.debt.t) / 1440))} dagar kvar)`}` : `💸 ${o.name} är skyldig ${s.name} ${r.debt.amt} kr`);
  if (r.owe) facts.push(`💰 ${o.name} lånade ${r.owe.amt} kr av ${s.name}`);
  if (r.sec && r.sec[o.id]) facts.push(`🤫 ${o.name} vet en hemlighet om ${s.name}`);
  if (r.sec && r.sec[s.id]) facts.push(`🤫 ${s.name} vet en hemlighet om ${o.name}`);
  if (r.bff) facts.push('💛 Bästisar');
  if (r.love) facts.push('❤️ Har sagt "Jag älskar dig"');
  if (r.dejter) facts.push(`🌹 ${r.dejter} dejt${r.dejter > 1 ? 'er' : ''}${r.dbest ? ' · bästa: ' + r.dbest : ''}`);
  if (r.kissed) facts.push('💋 Har kysst varandra');
  if (r.lc != null && G.t - r.lc > 5 * 1440 && o.role !== 'hh') facts.push(`⏳ Har inte hörts av på ${Math.floor((G.t - r.lc) / 1440)} dagar – relationen svalnar`);
  const VERB = Object.fromEntries(SOCIAL.map(D => [D.id, D]));
  const hist = (r.hist || []).slice(0, 6).map(h => { const D = VERB[h.id]; const who = h.by === s.id ? s.name : h.by === o.id ? o.name : '?'; return `<li>${D ? D.e : '💬'} <b>${esc(who)}</b>: ${esc(D ? D.n : h.id)} ${h.ok ? '✔️' : '✖️'} <small>${clockStr(h.t)}${dayOf(h.t) !== dayOf() ? ' · dag ' + (dayOf(h.t) + 1) : ''}</small></li>`; }).join('');
  const sms = (r.sms || []).slice(-3).map(m => `<li>${m.from === s.id ? '➡️' : '⬅️'} ${esc(m.txt)}</li>`).join('');
  const vb = SX_VB[sxVibe(r)];
  const npc = !G.sims.some(x => x.id === o.id);
  modal(`<h2><span class="rp" id="sxrp"></span> ${esc(o.name)} ${esc(o.sur || '')}</h2>
    <p class="sub">${relLabel(r)} · ${STAGES[o.stage] ? STAGES[o.stage].n : ''} · ${(o.traits || []).map(t => TRAITS[t] ? TRAITS[t].e + ' ' + TRAITS[t].n : '').join(', ')}</p>
    <p>Vänskap</p>${bar((r.f + 100) / 2, r.f >= 0 ? '#5fbf6f' : '#e2553f')}${r.r > 0 || sxPartner(r) ? `<p>Romantik</p>${bar(r.r, '#ff6fae')}` : ''}
    <p class="sub">Stämning: ${vb[1]} ${vb[0]} · Rykte: ${rp.e} ${rp.n}${o.emo && o.emo !== 'neutral' && !npc ? ' · Känner sig ' + (EMO_IC[o.emo] || '') + ' ' + o.emo : ''}</p>
    <h4>Intressen (det ${esc(s.name)} vet)</h4><div class="sxchips">${chips}</div>
    ${facts.length ? `<h4>Just nu</h4><ul class="sxl">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
    <h4>Senaste samtalen</h4>${hist ? `<ul class="sxl">${hist}</ul>` : '<p class="sub">Inga samtal än.</p>'}
    ${sms ? `<h4>Sms</h4><ul class="sxl">${sms}</ul>` : ''}
    <div class="row end">${s.role === 'hh' ? `<button id="sx-sms">💬 Sms</button>` : ''}${npc && s.role === 'hh' && r.met ? `<button id="sx-call">📞 Ring</button>` : ''}${sxDateOk(s, o) ? `<button id="sx-dejt">🌹 Dejt</button>` : ''}<button id="ok" class="primary">Stäng</button></div>`);
  const pc = $('#sxrp'); if (pc) pc.appendChild(portrait(o, 40));
  $('#ok').onclick = closeModal;
  const b1 = $('#sx-sms'); if (b1) b1.onclick = () => sxSmsModal(s, o.id);
  const b2 = $('#sx-call'); if (b2) b2.onclick = () => { queue(s, A.call(o.id), true); toast(`${s.name} ringer ${o.name}.`, '📱'); closeModal(); };
  const b3 = $('#sx-dejt'); if (b3) b3.onclick = () => sxDateModal(s, o);
}
{
  const _th = tabHtml;
  tabHtml = function (s) {
    let h = _th.apply(this, arguments);
    if (UI.tab === 'rel' && s && s.stage !== 'bebis') { const rp = sxRep(s); h = `<p class="sub">Rykte i kvarteret: <b>${rp.e} ${rp.n}</b> · Tryck på en person för mer.</p>` + h; }
    return h;
  };
  const _wt = wireTab;
  wireTab = function (s) {
    _wt.apply(this, arguments);
    if (UI.tab !== 'rel') return;
    $$('#pbody .rl').forEach(el => {
      const sp = el.querySelector('.rp'); if (!sp) return; el.style.cursor = 'pointer';
      el.onclick = () => { const o = simById(+sp.dataset.pid) || npcById(+sp.dataset.pid); if (o) sxRelModal(s, o); };
    });
  };
}

// ================= 3. riktiga dejter =================
const SX_DATES = {
  kafe: { n: 'Fika på kaféet', e: '☕', cost: 120, mins: 120, base: 50, topic: 'mat' },
  park: { n: 'Promenad i parken', e: '🌳', cost: 0, mins: 110, base: 44, topic: 'natur', ok: () => G.weather !== 'regn' && G.weather !== 'sno' },
  bio: { n: 'Bio', e: '🎬', cost: 220, mins: 160, base: 54, topic: 'film' },
  restaurang: { n: 'Middag på restaurang', e: '🍷', cost: 450, mins: 180, base: 60, topic: 'mat', adult: 1 },
  konsert: { n: 'Konsert', e: '🎸', cost: 300, mins: 180, base: 56, topic: 'musik', adult: 1 },
  museum: { n: 'Museum', e: '🖼️', cost: 160, mins: 140, base: 48, topic: 'konst' }
};
function sxDateOk(s, o) {
  if (!s || !o || s.role !== 'hh' || s === o) return false;
  const r = rel(s, o);
  return r.met && sxRomOk(r, s, o) && (r.r >= 25 || sxPartner(r)) && stageIdx(s) >= 2 && s.state === 'here';
}
function sxDateChance(s, o, r) { return sxPartner(r) ? clamp(.85 + r.r / 500 - (sxGrudge(r, o) ? .4 : 0), .1, .98) : clamp(.25 + r.r / 110 + r.f / 400 + s.skills.charm * .03 - (partnersOf(o).some(x => x !== s.id) ? .45 : 0) - (sxGrudge(r, o) ? .4 : 0), .05, .95); }
function sxDateModal(s, o) {
  if (!sxDateOk(s, o)) { toast('Det går inte att bjuda ut just nu.', '🌹'); return; }
  const r = rel(s, o), p = sxDateChance(s, o, r), kn = sxKn(r, s);
  const rows = Object.entries(SX_DATES).map(([k, P]) => {
    const no = (P.adult && (!isAdult(s) || !isAdult(o))) || (P.ok && !P.ok()) || G.money < P.cost, lk = kn[P.topic];
    return `<button class="cplace ${no ? 'dis' : ''}" data-dt="${k}" ${no ? 'disabled' : ''}><span>${P.e}</span><b>${P.n}</b><small>${P.cost ? P.cost + ' kr' : 'Gratis'} · ${Math.round(P.mins / 60 * 10) / 10} h${lk === 1 ? ' · 👍 ' + o.name + ' gillar ' + SX_TOP[P.topic][0].toLowerCase() : lk === -1 ? ' · 👎' : ''}</small></button>`;
  }).join('');
  modal(`<h2>🌹 Bjud ut ${esc(o.name)}</h2><p class="sub">Chans att ${esc(o.name)} säger ja: ${sxIcon(p)}. Välj något ${esc(o.name)} gillar så blir dejten bättre!</p><div class="cplaces">${rows}</div><div class="row end"><button id="ok">Avbryt</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-dt]').forEach(b => b.onclick = () => {
    closeModal();
    if (Math.random() >= p) { r.r = clamp(r.r - 4, 0, 100); sxMood(s, 'sx_nej_dejt'); toast(`${o.name} tackade nej till dejten den här gången.`, '🙅', s); return; }
    sxDateGo(s, o, b.dataset.dt);
  });
}
function sxDateGo(s, o, place) {
  const P = SX_DATES[place]; if (!P) return;
  toast(`${o.name} sa ja! ${s.name} och ${o.name} går på dejt: ${P.n.toLowerCase()}.`, P.e, s);
  queue(s, A.trip('dejt', { data: { nid: o.id, place, lead: 1, sc: 0 } }), true);
  for (const pid of partnersOf(s)) if (pid !== o.id && chance(.5)) sxPend().pend.push({ k: 'rykte', at: G.t + 300 + rnd(900), p: pid, x: s.id, y: o.id });
  for (const pid of partnersOf(o)) if (pid !== s.id && chance(.5)) sxPend().pend.push({ k: 'rykte', at: G.t + 300 + rnd(900), p: pid, x: o.id, y: s.id });
  if (sxIsHH(o) && o.state === 'here' && present(o) && !asleep(o)) queue(o, A.trip('dejt', { data: { nid: s.id, place, lead: 0 } }), true);
  else if (o.role === 'guest' && present(o)) { o.q = []; o.cur = null; queue(o, A.leave()); }
}
TRIPS.dejt = {
  n: 'Dejt', e: '🌹', where: s => `på dejt med ${sxName(sxP(s.trip && s.trip.nid))}`,
  mins: (s, d) => SX_DATES[d && d.place] ? SX_DATES[d.place].mins : 120,
  cost: (s, d) => d && d.lead && !d.free && SX_DATES[d.place] ? SX_DATES[d.place].cost : 0,
  leave: s => { const d = s.trip; if (d && d.lead) sxPend().pend.push({ k: 'dejtval', at: G.t + 25 + rnd(20), sid: s.id }); },
  home: (s, d) => { if (d && d.lead) sxDateEnd(s, d); }
};
EVENTS.sx_dejtval = {
  t: (s, x) => `🌹 Dejten med ${sxName(sxP(x.nid))}`, w: 0, who: () => false,
  text: (s, x) => { const o = sxP(x.nid), P = SX_DATES[x.place] || {}; return `${s.name} och ${sxName(o)} är på ${(P.n || 'dejt').toLowerCase()}. Det blir en liten paus i samtalet… Vad gör ${s.name}?`; },
  opts: [
    { n: 'Prata om något ni båda gillar', ok: (s, x) => { const o = sxP(x.nid); return !!o && Object.keys(SX_TOP).some(k => sxKn(rel(s, o), s)[k] === 1); }, w: s => 4,
      fn: (s, x) => { const o = sxP(x.nid), k = Object.keys(SX_TOP).find(k => sxKn(rel(s, o), s)[k] === 1); sxDateScore(s, sxLikes(s)[k] > 0 ? 22 : 14); return `De pratade om ${SX_TOP[k][0].toLowerCase()} och glömde helt bort tiden. ${SX_TOP[k][1]}`; } },
    { n: 'Skämta och vara lite fånig', w: s => 2 + T(s, 'skamtare') * 3, fn: (s, x) => { const o = sxP(x.nid); const ok = chance(.45 + s.skills.charm * .04 + T(s, 'skamtare') * .25 + (o && hasTrait(o, 'skamtare') ? .15 : 0)); sxDateScore(s, ok ? 16 : -10); return ok ? `${sxName(o)} skrattade så att tårarna rann. 😂` : 'Skämtet föll platt. Det blev tyst en stund… 😬'; } },
    { n: 'Fråga om drömmar och framtiden', w: s => 2 + T(s, 'romantisk') * 2, fn: (s, x) => { const o = sxP(x.nid), r = o ? rel(s, o) : { f: 0 }; const ok = chance(.5 + r.f / 200); sxDateScore(s, ok ? 18 : 2); if (ok && o) for (const k of Object.keys(SX_TOP).filter(k => sxKn(r, s)[k] === undefined).slice(0, 2)) sxLearn(s, o, k); return ok ? `${sxName(o)} öppnade sig och berättade om sina drömmar. 🫶` : `${sxName(o)} ville inte prata så djupt än.`; } },
    { n: 'Försöka kyssa', w: s => 1 + T(s, 'romantisk') * 2, fn: (s, x) => { const o = sxP(x.nid), r = o ? rel(s, o) : { r: 0 }; const ok = chance(.2 + r.r / 110 + (s.trip ? (s.trip.sc || 0) / 100 : 0)); sxDateScore(s, ok ? 25 : -18); if (ok && s.trip) s.trip.kiss = 1; return ok ? 'En kyss under stjärnorna! 💋' : `${sxName(o)} vände bort huvudet. Pinsamt… 😳`; } },
    { n: 'Kolla mobilen', w: s => .5 + T(s, 'lat', 'enstoring'), fn: s => { sxDateScore(s, -15); return 'Inte så romantiskt… 📱'; } }
  ]
};
function sxDateScore(s, v) { if (s.trip && s.awayKind === 'dejt') s.trip.sc = (s.trip.sc || 0) + v; else s._sxDsc = (s._sxDsc || 0) + v; }
function sxDateEnd(s, d) {
  const o = sxP(d.nid), P = SX_DATES[d.place]; if (!o || !P) return;
  // valet under kvällen som aldrig gjordes avgörs av figuren
  const st = evState(), e = st.q.find(e => e.id === 'sx_dejtval' && e.sid === s.id);
  if (e) { const was = s.trip; s.trip = d; evAuto(e); s.trip = was; }
  const r = rel(s, o), kn = sxLikes(o)[P.topic];
  let sc = P.base + (d.sc || 0) + (s._sxDsc || 0) + s.skills.charm * 2 + r.r / 6 + (kn > 0 ? 14 : kn < 0 ? -14 : 0) + (sxLikes(s)[P.topic] > 0 ? 5 : 0) + (rnd(30) - 15)
    + (hasTrait(o, 'romantisk') ? 5 : 0) - (sxGrudge(r, o) ? 20 : 0);
  s._sxDsc = 0;
  sxLearn(s, o, P.topic);
  const grade = sc >= 75 ? ['Fantastisk', '😍'] : sc >= 48 ? ['Trevlig', '🙂'] : ['Stel', '😬'];
  r.dejter = (r.dejter || 0) + 1; r.dejtD = dayOf(); r.lc = G.t;
  if (!r.dbestSc || sc > r.dbestSc) { r.dbestSc = sc; r.dbest = `${P.e} ${grade[1]}`; }
  const both = [s, o];
  if (grade[0] === 'Fantastisk') { r.r = clamp(r.r + 18, 0, 100); r.f = clamp(r.f + 8, -100, 100); both.forEach(x => sxMood(x, 'sx_dejt_top')); sxSetVibe(r, 'flortig'); }
  else if (grade[0] === 'Trevlig') { r.r = clamp(r.r + 10, 0, 100); r.f = clamp(r.f + 4, -100, 100); both.forEach(x => sxMood(x, 'sx_dejt')); }
  else { r.r = clamp(r.r - 6, 0, 100); r.f = clamp(r.f - 3, -100, 100); both.forEach(x => sxMood(x, 'sx_dejt_stel')); sxSetVibe(r, 'kylig'); }
  if (s.needs) { needAdd(s, 'socialt', 50); needAdd(s, 'noje', 30); }
  let extra = '';
  if ((d.kiss || sc >= 70) && !r.kissed && grade[0] !== 'Stel') {
    r.kissed = 1; both.forEach(x => sxMood(x, 'sx_forsta_kyss')); extra += ` De kysstes för första gången! 💋`;
    if (typeof memory === 'function') memory(both.filter(x => x.role), '💋', `${s.name} och ${o.name} kysstes för första gången efter ${P.n.toLowerCase()}.`, { k: 'karlek', quiet: true });
  }
  if (r.dejter === 1 && typeof memory === 'function') memory(both.filter(x => x.role), '🌹', `${s.name} och ${o.name} gick på sin första dejt: ${P.n.toLowerCase()}.`, { k: 'karlek', quiet: true });
  if (grade[0] === 'Fantastisk' && !r.st && r.r >= 55 && !partnersOf(s).length && !partnersOf(o).length) { r.st = 'partner'; extra += ` På vägen hem frågade ${o.name} om de skulle bli ihop – nu är de ett par! 💞`; logEv(`${s.name} och ${o.name} blev ett par efter en dejt.`); }
  else if (grade[0] === 'Fantastisk' && r.st === 'partner' && r.r >= 75) extra += ` Kanske är det dags att fria? 💍`;
  emit(s, 'social', { id: 'dejt', t: o.id, ute: 1 });
  const msg = `Dejten med ${o.name} (${P.n.toLowerCase()}) var ${grade[0].toLowerCase()} ${grade[1]}.${extra}`;
  logEv(`${s.name}: ${msg}`); toast(`${s.name} är hemma. ${msg}`, grade[1], s);
}
// "Bjud ut på dejt" i samtalsmenyn
SOCIAL.splice(SOCIAL.findIndex(x => x.id === 'dejt') + 1, 0, {
  id: 'dejt_ut', n: 'Bjud ut på en riktig dejt', e: '🌹', g: 'Romantisk', f: 0, soc: 0, noAuto: 1, home: 1,
  req: (r, a, b) => a.role === 'hh' && r.met && sxRomOk(r, a, b) && (r.r >= 25 || sxPartner(r)) && stageIdx(a) >= 2,
  p: (a, b, r) => sxDateChance(a, b, r), direct: (s, t) => sxDateModal(s, t)
});

// ================= 4. telefon och sms =================
const SX_SMS = [
  { k: 'hej', n: 'Hur mår du?', e: '💬', D: 'fraga_dag', txt: ['Hej! Hur mår du? 😊', 'Hallå där! Allt bra?', 'Hej hej, vad gör du?'], rep: ['Bra tack! 😊', 'Helt ok, lite trött 😅', 'Allt bra här! Du då?'], bad: ['Mm.', 'Upptagen.'] },
  { k: 'skamt', n: 'Skicka ett skämt', e: '😂', D: 'skamta', txt: ['Vad kallar man en ko utan ben? Köttfärs 😂', 'Varför har elefanter inte mobiler? De är rädda för musen 🐭', '😂😂 såg en hund som cyklade idag'], rep: ['HAHAHA 😂', 'Jag dör 🤣', 'Den var bra! 😆'], bad: ['…', 'Haha. Nej.'] },
  { k: 'bild', n: 'Skicka en rolig bild', e: '🖼️', D: 'historia', txt: ['📷 [bild på en katt i en låda]', '📷 [bild på en jättestor pannkaka]', '📷 [selfie med en anka]'], rep: ['Söööt! 😍', 'Hahaha var är du?! 😂', 'Den sparar jag 😄'], bad: ['Ok.', '👍'] },
  { k: 'flort', n: 'Flörtigt sms', e: '😘', D: 'blinka', req: (r, a, b) => r.f >= 10 && sxRomOk(r, a, b), txt: ['Tänkte på dig idag 😘', 'Du ser så bra ut när du skrattar 😊', 'Ses snart? 😉'], rep: ['😊😊', 'Du är söt 😘', 'Jag tänkte också på dig ❤️'], bad: ['Eh… ok?', '😅 vi är bara vänner'] },
  { k: 'saknar', n: 'Saknar dig', e: '❤️', D: 'mysa', req: r => sxPartner(r), txt: ['Saknar dig ❤️', 'Längtar hem till dig 🥰'], rep: ['Saknar dig mer ❤️', 'Kom hem snart 🥰'], bad: ['Mm, upptagen nu'] },
  { k: 'forlat', n: 'Be om förlåtelse', e: '🙏', D: 'ursakt', req: (r, a, b) => !!sxGrudge(r, b), txt: ['Förlåt för det där. Det var dumt av mig 🙏', 'Jag är ledsen. Kan vi vara sams?'], rep: ['Ok, jag förlåter dig 🙂', 'Tack för att du skrev. Sams!'], bad: ['Jag är fortfarande arg.', 'Inte nu.'] },
  { k: 'gratta', n: 'Peppa', e: '💪', D: 'peppa', txt: ['Du fixar det här! 💪', 'Tänker på dig, kör hårt idag! 🔥'], rep: ['Tack, det behövdes! 💪', 'Du är bäst 🥹'], bad: ['Ok tack.'] }
];
function sxSmsUsed(r) { const d = dayOf(); if (!r.smsD || r.smsD.d !== d) r.smsD = { d, n: 0 }; return r.smsD; }
function sxSmsSend(s, o, k) {
  const M = SX_SMS.find(x => x.k === k), D = SOCIAL.find(x => x.id === M.D), r = rel(s, o); if (!M || !D) return;
  const used = sxSmsUsed(r); used.n++;
  r.sms = r.sms || []; r.sms.push({ from: s.id, txt: pick(M.txt), t: G.t }); if (r.sms.length > 12) r.sms.splice(0, r.sms.length - 12);
  r.lc = G.t; r.met = 1;
  let p = sxChance(s, o, D, r);
  if (used.n > 3) p -= .3 * (used.n - 3);
  const h = hourOf(); if (h < 7 || h >= 23) p -= .25;
  const ok = Math.random() < clamp(p, .05, .97);
  if (s.needs) needAdd(s, 'socialt', 5);
  sxPend().pend.push({ k: 'sms', at: G.t + 2 + rnd(25), from: o.id, to: s.id, mk: k, ok: ok ? 1 : 0, spam: used.n > 3 ? 1 : 0 });
  emit(s, 'sms', { t: o.id });
}
// figurerna skickar själva sms till vänner de inte hört av sig till på länge
function sxSmsAuto() {
  const h = hourOf(); if (h < 9 || h >= 22) return;
  for (const s of hh()) {
    if (stageIdx(s) < 2 || asleep(s) || s.needs.socialt > 85 || !chance(.07 * (hasTrait(s, 'social') ? 1.6 : 1) * (hasTrait(s, 'enstoring') ? .4 : 1))) continue;
    const c = sxContacts(s).filter(c => c.o.role !== 'hh' && c.r.f >= 20 && sxSmsUsed(c.r).n < 2).sort((a, b) => (a.r.lc || 0) - (b.r.lc || 0))[0]; if (!c) continue;
    const ks = SX_SMS.filter(M => ['hej', 'skamt', 'bild', 'saknar', 'flort'].includes(M.k) && (!M.req || M.req(c.r, s, c.o)) && (M.k !== 'flort' || hasTrait(s, 'romantisk')));
    sxSmsSend(s, c.o, pick(ks).k); const P = sxPend().pend; P[P.length - 1].auto = 1;
  }
}
function sxSmsReply(p) {
  const o = sxP(p.from), s = sxP(p.to), M = SX_SMS.find(x => x.k === p.mk); if (!o || !s || !M) return;
  const r = rel(s, o), D = SOCIAL.find(x => x.id === M.D);
  const txt = p.spam && !p.ok ? 'Du skriver väldigt mycket idag… 😅' : pick(p.ok ? M.rep : M.bad);
  r.sms = r.sms || []; r.sms.push({ from: o.id, txt, t: G.t }); if (r.sms.length > 12) r.sms.splice(0, r.sms.length - 12);
  if (p.ok) {
    r.f = clamp(r.f + (D.f || 2) * .6, -100, 100); if (D.r) r.r = clamp(r.r + D.r * .6, 0, 100);
    if (M.k === 'forlat') sxClearGrudge(r, o);
    if (['flort', 'saknar', 'gratta'].includes(M.k)) sxMood(o, 'sx_sms');
    if (M.k === 'skamt' || M.k === 'bild') { sxMood(s, 'skrattade'); }
    if (M.k === 'flort' || M.k === 'saknar') sxMood(s, 'sx_sms');
  } else { r.f = clamp(r.f - (p.spam ? 3 : 2), -100, 100); if (D.r) r.r = clamp(r.r - 3, 0, 100); }
  if (sxIsHH(s) && !p.auto) toast(`📱 ${o.name}: "${txt}"`, p.ok ? '💬' : '😶', s);
  if ($('#sxsms') && UI.sxSms === o.id) sxSmsModal(s, o.id);
}
function sxContacts(s) {
  const out = [];
  for (const k of relKeysOf(s.id)) {
    const ids = k.split('|');
    const r = G.rels[k]; if (!r.met && !r.st) continue;
    const o = sxP(+ids.find(x => x !== String(s.id))); if (!o || o.stage === 'bebis' || o.stage === 'barn' && stageIdx(s) < 2 || o.role === 'service') continue;
    if (stageIdx(o) < 2) continue;
    out.push({ o, r });
  }
  return out.sort((a, b) => ((b.r.sms && b.r.sms.length ? b.r.sms[b.r.sms.length - 1].t : -1e9) - (a.r.sms && a.r.sms.length ? a.r.sms[a.r.sms.length - 1].t : -1e9)) || (b.r.f - a.r.f));
}
function sxSmsModal(s, cid) {
  if (!s) return; UI.sxSms = cid || null;
  if (stageIdx(s) < 2) { toast(`${s.name} har ingen egen mobil än.`, '📱'); return; }
  if (!cid) {
    const cs = sxContacts(s);
    const rows = cs.map(({ o, r }) => { const last = r.sms && r.sms.length ? r.sms[r.sms.length - 1] : null, cold = r.lc != null && G.t - r.lc > 7 * 1440 && o.role !== 'hh'; return `<button class="sxct" data-c="${o.id}"><span class="rp" data-pid="${o.id}"></span><b>${esc(o.name)} ${esc(o.sur || '')}</b><small>${relLabel(r)}${cold ? ' · ⏳ har inte hörts på länge' : ''}${last ? ' · ' + esc((last.from === s.id ? 'Du: ' : '') + last.txt).slice(0, 40) : ''}</small></button>`; }).join('');
    modal(`<div id="sxsms"></div><h2>💬 Meddelanden · ${esc(s.name)}</h2>${rows ? `<div class="sxcts">${rows}</div>` : '<p class="sub">Inga kontakter än. Hälsa på folk så får du deras nummer!</p>'}<div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
    $$('.sxcts .rp').forEach(el => { const o = sxP(+el.dataset.pid); if (o) el.appendChild(portrait(o, 34)); });
    $$('#mbox [data-c]').forEach(b => b.onclick = () => sxSmsModal(s, +b.dataset.c));
    $('#ok').onclick = closeModal; return;
  }
  const o = sxP(cid); if (!o) return sxSmsModal(s);
  const r = rel(s, o), used = sxSmsUsed(r);
  const thread = (r.sms || []).slice(-8).map(m => `<div class="sxb ${m.from === s.id ? 'me' : ''}">${esc(m.txt)}<small>${clockStr(m.t)}</small></div>`).join('') || '<p class="sub">Inga meddelanden än.</p>';
  const acts = SX_SMS.filter(M => !M.req || M.req(r, s, o)).map(M => { const D = SOCIAL.find(x => x.id === M.D); const p = sxChance(s, o, D, r, true) - (used.n >= 3 ? .3 : 0); return `<button data-m="${M.k}"><span>${M.e}</span>${esc(M.n)}<small>${sxIcon(clamp(p, .05, .98))}</small></button>`; }).join('');
  const npc = !G.sims.some(x => x.id === o.id);
  modal(`<div id="sxsms"></div><h2>💬 ${esc(o.name)} ${esc(o.sur || '')}</h2><p class="sub">${relLabel(r)}${used.n >= 3 ? ' · Du har skrivit mycket idag – vänta lite!' : ''}</p>
    <div class="sxthr">${thread}</div><div class="phone sxacts">${acts}
    ${npc && s.state === 'here' ? `<button data-x="ring"><span>📞</span>Ring<small>Ett längre samtal</small></button><button data-x="bjud"><span>🏠</span>Bjud hem<small>Kommer om en stund</small></button>` : ''}
    ${sxDateOk(s, o) ? `<button data-x="dejt"><span>🌹</span>Bjud ut på dejt<small>${sxIcon(sxDateChance(s, o, r))}</small></button>` : ''}</div>
    <div class="row end"><button id="back">‹ Kontakter</button><button id="ok" class="primary">Stäng</button></div>`);
  const th = $('.sxthr'); if (th) th.scrollTop = th.scrollHeight;
  $('#ok').onclick = closeModal; $('#back').onclick = () => sxSmsModal(s);
  $$('#mbox [data-m]').forEach(b => b.onclick = () => { sxSmsSend(s, o, b.dataset.m); sfx('pop'); sxSmsModal(s, o.id); });
  $$('#mbox [data-x]').forEach(b => b.onclick = () => {
    const x = b.dataset.x;
    if (x === 'ring') { queue(s, A.call(o.id), true); toast(`${s.name} ringer ${o.name}.`, '📱'); closeModal(); }
    if (x === 'bjud') { if (atHouse(o)) { toast(`${o.name} är redan här.`, '🏠'); return; } if (hourOf() >= 22 || hourOf() < 8) { toast('Det är för sent att bjuda hem någon nu.', '🌙'); return; } inviteNpc(o, 30 + rnd(20)); r.lc = G.t; toast(`${o.name} kommer över om en stund!`, '🏠'); closeModal(); }
    if (x === 'dejt') sxDateModal(s, o);
  });
}
{
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'), s = selSim(); if (!ph || !s) return;
    const n = sxContacts(s).filter(c => c.r.lc != null && G.t - c.r.lc > 7 * 1440 && c.r.f >= 35 && c.o.role !== 'hh').length;
    ph.insertAdjacentHTML('afterbegin', `<button id="ph-sms"><span>💬</span>Meddelanden<small>${n ? n + ' vän' + (n > 1 ? 'ner' : '') + ' saknar dig' : 'Sms till vänner'}</small></button>`);
    $('#ph-sms').onclick = () => sxSmsModal(s);
  };
}
// senaste kontakt via telefon och besök
{
  const _em = emit;
  emit = function (s, ev, data = {}) { _em.apply(this, arguments); if (ev === 'social' && s && data && data.t != null) { const r = G.rels[relKey(s.id, data.t)]; if (r) r.lc = G.t; } };
  if (TRIPS.besok) { const _h = TRIPS.besok.home; TRIPS.besok.home = (s, d) => { _h(s, d); if (d && d.nid != null) rel(s, d.nid).lc = G.t; }; }
}

// ================= 2. andra tar initiativ =================
// x: { nid } – den som tar initiativet
const SX_INI = {
  ursakt: { t: (s, x) => `🙏 ${sxName(sxP(x.nid))} vill be om ursäkt`, text: (s, x) => `${sxName(sxP(x.nid))} kommer fram och ser lite skamsen ut: "Förlåt för det där. Kan vi vara vänner igen?"`,
    can: (s, o, r) => !!sxGrudge(r, s) && !sxGrudge(r, o),
    opts: [{ n: 'Förlåta', w: s => 3 + T(s, 'glad', 'social') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); sxClearGrudge(r, s); r.f = clamp(r.f + 8, -100, 100); sxMood(s, 'sx_ursakt'); sxMood(o, 'sx_forlat'); sxSetVibe(r, 'djup'); return `${s.name} förlät ${o.name}. Det känns lättare nu.`; } },
      { n: 'Inte än', w: s => 1 + T(s, 'enstoring') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); r.f = clamp(r.f - 2, -100, 100); sxMood(o, 'sx_sarad'); return `${o.name} gick därifrån med hängande huvud.`; } }] },
  grall: { t: (s, x) => `😠 ${sxName(sxP(x.nid))} är arg`, text: (s, x) => `${sxName(sxP(x.nid))} kommer fram med armarna i kors: "Vi måste prata om det du gjorde."`,
    can: (s, o, r) => !!sxGrudge(r, o),
    opts: [{ n: 'Be om ursäkt', w: s => 3 + T(s, 'glad') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); if (chance(.55 + s.skills.charm * .04)) { sxClearGrudge(r, o); r.f = clamp(r.f + 5, -100, 100); sxMood(s, 'sx_forlat'); return `${o.name} tog emot ursäkten. Ni är sams igen. 🙏`; } r.f = clamp(r.f - 2, -100, 100); return `${o.name} är inte redo att förlåta än.`; } },
      { n: 'Stå på sig', w: s => 1 + T(s, 'ambitios', 'slarvig') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); if (chance(.3)) { sxClearGrudge(r, o); return `${o.name} backade till slut. "Ok, vi glömmer det."`; } r.f = clamp(r.f - 8, -100, 100); sxMood(s, 'brak'); sxMood(o, 'brak'); sxRkAdd(s, 'b', 1); return 'Det blev ett rejält gräl. 😤'; } }] },
  lana: { t: (s, x) => `💸 ${sxName(sxP(x.nid))} vill låna pengar`, text: (s, x) => `${sxName(sxP(x.nid))} ser generad ut: "Du… skulle jag kunna låna 300 kr? Jag lovar att betala tillbaka."`,
    can: (s, o, r) => isAdult(s) && isAdult(o) && !sxIsHH(o) && r.f >= 30 && !r.owe && !r.debt && G.money >= 600,
    opts: [{ n: 'Låna ut 300 kr', w: s => 2 + T(s, 'glad', 'social') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); spend(300, false); r.owe = { who: o.id, amt: 300, t: G.t, back: G.t + (2 + rnd(3)) * 1440, will: chance(hasTrait(o, 'slarvig') ? .55 : hasTrait(o, 'prydlig') || hasTrait(o, 'ambitios') ? .97 : .85) }; r.f = clamp(r.f + 8, -100, 100); sxMood(s, 'sx_hjalpsam'); return `${o.name} blev jätteglad och lovade att betala tillbaka om några dagar.`; } },
      { n: 'Säga nej', w: s => 1.5 + T(s, 'ambitios') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); r.f = clamp(r.f - 5, -100, 100); return `${o.name} sa att det var ok, men såg besviken ut.`; } }] },
  skvaller: { t: (s, x) => `🗣️ ${sxName(sxP(x.nid))} har skvaller`, text: (s, x) => `${sxName(sxP(x.nid))} lutar sig fram och viskar: "Har du hört vad ${sxName(sxP(x.yid))} har hittat på?"`,
    can: (s, o, r) => r.f >= 20 && !!sxGossipTarget(s, o),
    mk: (s, o) => ({ yid: sxGossipTarget(s, o).id }),
    opts: [{ n: 'Lyssna nyfiket', w: s => 2 + T(s, 'social') * 2, fn: (s, x) => { const o = sxP(x.nid), y = sxP(x.yid), r = rel(s, o); r.f = clamp(r.f + 5, -100, 100); if (s.needs) needAdd(s, 'noje', 10); sxMood(s, 'sx_skvaller'); if (y) { const ry = rel(s, y); ry.f = clamp(ry.f - 5, -100, 100); if (chance(.25)) sxPend().pend.push({ k: 'skv', at: G.t + 200 + rnd(900), x: y.id, a: s.id, b: o.id }); } sxRkAdd(s, 's', .7); return `Saftigt! Men tänk om ${y ? y.name : 'hen'} får höra att ni pratat…`; } },
      { n: '"Jag skvallrar inte"', w: s => 1.5 + T(s, 'prydlig', 'glad') * 2, fn: (s, x) => { const o = sxP(x.nid), y = sxP(x.yid), r = rel(s, o); r.f = clamp(r.f - 2, -100, 100); if (y) rel(s, y).f = clamp(rel(s, y).f + 2, -100, 100); addMood(s, 'gjorde_ratt'); sxRkAdd(s, 'v', .8); return `${o.name} ryckte på axlarna. ${s.name} känner sig bra med sitt val.`; } }] },
  trost: { t: (s, x) => `😢 ${sxName(sxP(x.nid))} behöver stöd`, text: (s, x) => `${sxName(sxP(x.nid))} ${pick(['har haft en riktigt tung vecka', 'har bråkat med sin familj', 'är orolig för jobbet', 'mår inte så bra'])} och vill prata med ${s.name}.`,
    can: (s, o, r) => r.f >= 25,
    opts: [{ n: 'Lyssna och trösta', w: s => 3 + T(s, 'glad', 'social') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); r.f = clamp(r.f + 10, -100, 100); if (s.needs) { needAdd(s, 'energi', -8); needAdd(s, 'socialt', 15); } sxMood(s, 'sx_hjalpsam'); sxMood(o, 'sx_trost'); sxSetVibe(r, 'djup'); sxRkAdd(s, 'v', 1); return `${s.name} lyssnade länge. ${o.name} kramade om ${s.name} efteråt. 🫂`; } },
      { n: 'Har inte tid just nu', w: s => 1 + T(s, 'lat', 'ambitios', 'enstoring'), fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); r.f = clamp(r.f - 6, -100, 100); sxGiveGrudge(r, o, .5); return `${o.name} blev ledsen och gick hem.`; } }] },
  dejt: { t: (s, x) => `🌹 ${sxName(sxP(x.nid))} bjuder ut ${s.name}`, text: (s, x) => { const o = sxP(x.nid), P = SX_DATES[x.place]; return `${sxName(o)} rodnar lite: "Vill du följa med på ${P ? P.n.toLowerCase() : 'en dejt'}? Jag bjuder!"${partnersOf(s).length ? ' (Men ' + s.name + ' är ju redan upptagen…)' : ''}`; },
    can: (s, o, r) => r.r >= 35 && sxRomOk(r, s, o) && stageIdx(s) >= 2 && !partnersOf(o).some(id => id !== s.id) && r.dejtD !== dayOf(),
    mk: (s, o) => { const L = sxLikes(o), ks = Object.keys(SX_DATES).filter(k => !SX_DATES[k].adult || (isAdult(s) && isAdult(o))); return { place: ks.find(k => L[SX_DATES[k].topic] > 0) || pick(ks) }; },
    opts: [{ n: 'Ja gärna!', w: s => 2 + T(s, 'romantisk') * 3 - (partnersOf(s).length ? 2 : 0), ok: s => s.state === 'here' && s.stage !== 'bebis', fn: (s, x) => { const o = sxP(x.nid); if (!o) return ''; for (const pid of partnersOf(s)) if (pid !== o.id && chance(.35)) sxPend().pend.push({ k: 'rykte', at: G.t + 400 + rnd(900), p: pid, x: s.id, y: o.id }); queue(s, A.trip('dejt', { data: { nid: o.id, place: x.place, lead: 1, sc: 8, free: 1 } }), true); return `${s.name} och ${o.name} går på dejt!`; } },
      { n: 'Nej tack', w: s => 1 + (partnersOf(s).length ? 4 : 0), fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); r.r = clamp(r.r - 8, 0, 100); sxMood(o, 'sx_nej_dejt'); return `${o.name} tog det fint, men blev lite ledsen.`; } }] },
  hang: { t: (s, x) => `☕ ${sxName(sxP(x.nid))} vill ses`, text: (s, x) => `${sxName(sxP(x.nid))} ringer: "Vill du komma över på fika? Det var så länge sen!"`,
    can: (s, o, r) => r.f >= 30 && !sxIsHH(o) && !atHouse(o) && s.state === 'here',
    opts: [{ n: 'Gå dit', w: s => 2 + T(s, 'social') * 2, ok: s => s.state === 'here', fn: (s, x) => { queue(s, A.trip('besok', { data: { nid: x.nid } }), true); return `${s.name} går över till ${sxName(sxP(x.nid))}.`; } },
      { n: 'Bjud hem istället', w: s => 1.5 + T(s, 'lat') * 2, fn: (s, x) => { const o = sxP(x.nid); if (o) inviteNpc(o, 30 + rnd(20)); return `${sxName(o)} kommer över om en stund.`; } },
      { n: 'Inte idag', w: s => 1 + T(s, 'enstoring') * 2, fn: (s, x) => { const o = sxP(x.nid), r = rel(s, o); r.f = clamp(r.f - 2, -100, 100); return `"Ok, en annan gång!" sa ${sxName(o)}.`; } }] }
};
for (const [k, I] of Object.entries(SX_INI)) EVENTS['sx_ini_' + k] = { t: I.t, text: I.text, w: 0, who: () => false, opts: I.opts };
function sxGossipTarget(s, o) { return sxThirds(o, s).find(y => y.id !== s.id && rel(s, y).met && rel(o, y).f < 10 && y.stage !== 'barn'); }
function sxInitiative() {
  const h = hourOf(); if (h < 9 || h >= 21) return;
  const S = sxPend(); if (S.iniNext && G.t < S.iniNext) return;
  S.iniNext = G.t + 480 + rnd(480);
  const st = evState(); if (st.q.length >= 2) return;
  const me = pick(hh().filter(s => s.state === 'here' && present(s) && !asleep(s) && stageIdx(s) >= 2)); if (!me) return;
  const cands = [];
  for (const k in G.rels) {
    const ids = k.split('|'); if (!ids.includes(String(me.id))) continue;
    const r = G.rels[k]; if (!r.met) continue;
    const o = sxP(+ids.find(x => x !== String(me.id))); if (!o || o.stage === 'bebis' || o.role === 'service' || stageIdx(o) < 1) continue;
    if (sxIsHH(o) && o.state !== 'here') continue;
    for (const [id, I] of Object.entries(SX_INI)) {
      if (sxIsHH(o) && !['ursakt', 'grall', 'trost'].includes(id)) continue;
      try { if (I.can(me, o, r)) cands.push([id, o, { ursakt: 5, grall: 3, dejt: 3, trost: 1, lana: 1.2, skvaller: 1.6, hang: 1.6 }[id] || 1]); } catch (e) { tyst(e); }
    }
  }
  if (!cands.length) {
    // ett litet sms från en vän då och då
    const fr = sxContacts(me).filter(c => c.r.f >= 30 && c.o.role !== 'hh'); const c = pick(fr);
    if (c && chance(.5)) { const r = c.r; r.sms = r.sms || []; r.sms.push({ from: c.o.id, txt: pick(['Hej! Vad gör du? 😊', 'Såg något som fick mig att tänka på dig 😄', 'Ses snart? ☕', 'Ha en fin dag! ☀️']), t: G.t }); r.lc = G.t; r.f = clamp(r.f + 1, -100, 100); toast(`📱 ${c.o.name} skickade ett sms till ${me.name}.`, '💬', me); }
    return;
  }
  // välj först sort (så att sorter med många möjliga personer inte tar över), sedan person
  S.iniLast = S.iniLast || {};
  const types = [...new Set(cands.map(c => c[0]))].filter(id => !S.iniLast[id] || G.t - S.iniLast[id] > (id === 'ursakt' || id === 'grall' ? 360 : 2 * 1440));
  if (!types.length) return;
  let w = Math.random() * types.reduce((a, id) => a + cands.find(c => c[0] === id)[2], 0), id = types[0];
  for (const t of types) { w -= cands.find(c => c[0] === t)[2]; if (w <= 0) { id = t; break; } }
  const mine = cands.filter(c => c[0] === id), o = (mine.find(c => !sxIsHH(c[1]) && chance(.7)) || pick(mine))[1], I = SX_INI[id];
  S.iniLast[id] = G.t;
  evFire('sx_ini_' + id, me, { nid: o.id, ...(I.mk ? I.mk(me, o) : {}) });
}
// lån som betalas tillbaka (eller inte)
function sxOweTick() {
  for (const k in G.rels) {
    const r = G.rels[k]; if (!r.owe || G.t < r.owe.back) continue;
    const ids = k.split('|'), o = sxP(r.owe.who), s = sxP(+ids.find(x => x !== String(r.owe.who)));
    if (r.owe.will) { earn(r.owe.amt); r.f = clamp(r.f + 4, -100, 100); if (s && sxIsHH(s)) toast(`${sxName(o)} betalade tillbaka ${r.owe.amt} kr. Pålitligt! 💰`, '💰', s); r.owe = null; }
    else { r.owe.back = G.t + 1440; r.owe.nag = (r.owe.nag || 0) + 1; r.f = clamp(r.f - 3, -100, 100); if (s) sxGiveGrudge(r, s, 1); if (s && sxIsHH(s) && r.owe.nag <= 3) toast(`${sxName(o)} har fortfarande inte betalat tillbaka de ${r.owe.amt} kronorna…`, '💸', s); if (r.owe.nag >= 5) { r.owe = null; } }
  }
}
// relationer som ingen tar hand om svalnar långsamt
function sxCool() {
  for (const k in G.rels) {
    const r = G.rels[k]; if (!r.met || r.st === 'familj') continue;
    const ids = k.split('|').map(Number), a = sxP(ids[0]), b = sxP(ids[1]); if (!a || !b) continue;
    const hs = [a, b].filter(sxIsHH); if (!hs.length || hs.length === 2) continue;
    if (r.lc == null) { r.lc = G.t; continue; }
    const days = (G.t - r.lc) / 1440; if (days < 7) continue;
    const f0 = r.f;
    if (r.f > 10) r.f = Math.max(10, r.f - (r.bff ? .4 : .8));
    if (!sxPartner(r) && r.r > 0) r.r = Math.max(0, r.r - 1);
    const s = hs[0], o = s === a ? b : a;
    if ((f0 >= 70 && r.f < 70) || (f0 >= 35 && r.f < 35)) { sxMood(s, 'sx_saknad'); toast(`${s.name} och ${o.name} har glidit isär lite. Skicka ett sms eller ring! 📱`, '⏳', s); }
  }
}

// ================= 6. gruppsamtal =================
A.sxGroup = (ids, topic) => ({ k: 'sx', sub: 'grupp', ids, topic, n: 'Gruppsamtal' + (topic ? ' om ' + SX_TOP[topic][0].toLowerCase() : ''), e: topic ? SX_TOP[topic][1] : '👥' });
function sxGroupPeople(s) { return G.sims.filter(x => sxNear(s, x, 4.5) && (x.role === 'hh' || x.role === 'guest')); }
function sxPhases(s, a) {
  if (a.sub !== 'grupp') return null;
  const ppl = () => a.ids.map(simById).filter(x => x && sxNear(s, x, 5));
  if (ppl().length < 2) { a.failMsg = '😕'; if (a.user !== false && sxIsHH(s)) toast('Det är för få personer i närheten för ett gruppsamtal.', '👥', s); return null; }
  const topic = a.topic || sxGroupTopic([s, ...ppl()]);
  a.topic = topic;
  const center = () => { const g = [s, ...ppl()]; return [g.reduce((v, x) => v + x.x, 0) / g.length, g.reduce((v, x) => v + x.y, 0) / g.length]; };
  return [{ k: 'do', dur: 20, anim: 'talk', faceTo: center,
    start: (s2) => {
      for (const x of ppl()) if (!x.cur || ['walk', 'idle', 'talk'].includes(x.anim) || x.cur.k === 'go') { x.lockUntil = G.t + 20; x.path = null; x.anim = 'talk'; const c = center(); x.dir = [c[0] - x.x, c[1] - x.y]; }
      bubble(s2, SX_TOP[topic][1], 2.5, 'say');
    },
    tick: (s2, a2, dt) => {
      const g = [s2, ...ppl()];
      if (Math.random() < dt * .6) { const x = pick(g), L = sxLikes(x)[topic]; bubble(x, L > 0 ? pick([SX_TOP[topic][1], '😄', '💬']) : L < 0 ? pick(['😐', '🥱', '…']) : pick(['💬', '🙂', SX_TOP[topic][1]]), 1.8, 'say'); if (L > 0 && chance(.3) && x !== s2 && (!x.cur || ['talk', 'idle'].includes(x.anim))) { x.anim = 'laugh'; x._sxGU = G.t + 2; } }
    },
    end: (s2) => sxGroupEnd(s2, ppl(), topic) }];
}
function sxGroupTopic(g) {
  let best = null, bv = -99;
  for (const k in SX_TOP) { const v = g.reduce((a, x) => a + sxLikes(x)[k], 0) + Math.random() * .5; if (v > bv) { bv = v; best = k; } }
  return best;
}
function sxGroupEnd(s, others, topic) {
  const g = [s, ...others]; if (g.length < 3) { for (const x of others) if (x.anim === 'laugh' || x.anim === 'talk') x.anim = null; return; }
  const pow = x => (x.skills ? x.skills.charm : 0) + (hasTrait(x, 'social') ? 3 : 0) + (hasTrait(x, 'skamtare') ? 2 : 0) - (hasTrait(x, 'enstoring') ? 3 : 0) + Math.random() * 2;
  const ranked = g.slice().sort((a, b) => pow(b) - pow(a)), dom = pow(ranked[0]) - pow(ranked[1]) > 2.5 ? ranked[0] : null;
  const out = [];
  for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
    const a = g[i], b = g[j], r = rel(a, b); r.met = 1;
    const la = sxLikes(a)[topic], lb = sxLikes(b)[topic];
    r.f = clamp(r.f + 2 + (la > 0 && lb > 0 ? 3 : 0) - (sxGrudge(r, a) || sxGrudge(r, b) ? 1 : 0), -100, 100);
    sxKn(r, a)[topic] = lb; sxKn(r, b)[topic] = la; r.lc = G.t;
    if (la > 0 && lb > 0) { r.shared = r.shared || {}; r.shared[topic] = 1; }
    sxSetVibe(r, 'rolig');
  }
  for (const x of g) {
    const L = sxLikes(x)[topic];
    if (x.needs) { needAdd(x, 'socialt', 16); needAdd(x, 'noje', L > 0 ? 10 : 3); }
    if (x === dom) continue;
    if (L < 0 || (hasTrait(x, 'enstoring') && L <= 0) || (dom && x === ranked[ranked.length - 1] && chance(.5))) { sxMood(x, 'sx_utanfor'); out.push(x); if (x.anim === 'laugh' || x.anim === 'talk') x.anim = 'cross'; x._sxGU = G.t + 3; }
    else sxMood(x, 'sx_grupp');
  }
  if (dom) { sxMood(dom, 'sx_tog_over'); for (const x of g) if (x !== dom) { const r = rel(x, dom); r.f = clamp(r.f - 1, -100, 100); } }
  for (const x of g) if (x.anim === 'laugh' || x.anim === 'talk') { x.anim = null; }
  if (g.some(sxIsHH)) toast(`👥 Gruppsamtal om ${SX_TOP[topic][0].toLowerCase()}: ${g.map(x => x.name).join(', ')}.${dom ? ` ${dom.name} tog över samtalet.` : ''}${out.length ? ` ${out.map(x => x.name).join(' och ')} kände sig utanför.` : ' Alla hade kul!'}`, SX_TOP[topic][1], g.find(sxIsHH));
  emit(s, 'social', { id: 'grupp', t: others[0] && others[0].id });
}
// gruppsamtal i menyn och i den fria viljan
{
  const _sm = simMenu;
  simMenu = function (t, sx, sy) {
    const s = selSim();
    if (s && t && t !== s && s.state === 'here' && stageIdx(s) >= 1 && (t.role === 'hh' || t.role === 'guest') && t.stage !== 'bebis' && !(t.role === 'guest' && t.door === 'ringing')) {
      const ppl = sxGroupPeople(s);
      if (ppl.length >= 2 && ppl.includes(t)) {
        const _show = showMenu;
        showMenu = function (x, y, title, items) {
          showMenu = _show;
          const i = items.findIndex(it => it.sep === 'Förslag' || it.sep === 'Välj samtal');
          const grp = { n: `Gruppsamtal (${ppl.length + 1} st)`, e: '👥', sub: 'Välj ämne ›', fn: () => sxGroupMenu(s, ppl, x, y) };
          if (i >= 0) items.splice(i, 0, grp); else items.push(grp);
          return _show.call(this, x, y, title, items);
        };
        try { return _sm.apply(this, arguments); } finally { showMenu = _show; }
      }
    }
    return _sm.apply(this, arguments);
  };
}
function sxGroupMenu(s, ppl, sx, sy) {
  const g = [s, ...ppl], items = [{ sep: g.map(x => x.name).join(', ') }, { n: 'Låt samtalet flyta', e: '🎲', sub: 'Ämnet som flest gillar', fn: () => queue(s, A.sxGroup(ppl.map(x => x.id), null)) }];
  for (const k in SX_TOP) {
    let up = 0, dn = 0; for (const x of ppl) { const v = sxKn(rel(s, x), s)[k]; if (v === 1) up++; if (v === -1) dn++; }
    items.push({ n: SX_TOP[k][0], e: SX_TOP[k][1], sub: (up ? `👍${up} ` : '') + (dn ? `👎${dn}` : '') || '❓', fn: () => queue(s, A.sxGroup(ppl.map(x => x.id), k)) });
  }
  showMenu(sx, sy, '👥 Gruppsamtal', items);
}
if (typeof socialOptions === 'function') {
  const _so = socialOptions;
  socialOptions = function (s, opts) {
    _so.apply(this, arguments);
    if (s.state !== 'here' || stageIdx(s) < 2 || s.needs.socialt > 70 || (s.cur && s.cur.k === 'sx')) return;
    const ppl = sxGroupPeople(s).filter(x => !(x.cur && x.cur.k === 'sx')); if (ppl.length < 2) return;
    opts.push({ sc: wN(s.needs.socialt) * 40 * (hasTrait(s, 'social') ? 1.5 : 1) * (hasTrait(s, 'enstoring') ? .3 : 1), a: A.sxGroup(ppl.map(x => x.id), null) });
  };
}

// ================= klockan =================
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try {
      const S = G.sx;
      if (S && S.pend && S.pend.length) {
        const due = S.pend.filter(p => (p.k === 'sms' || p.k === 'dejtval') && p.at <= G.t);
        if (due.length) {
          S.pend = S.pend.filter(p => !due.includes(p));
          for (const p of due) {
            if (p.k === 'sms') sxSmsReply(p);
            else { const s = simById(p.sid); if (s && s.awayKind === 'dejt' && s.trip) evFire('sx_dejtval', s, { nid: s.trip.nid, place: s.trip.place }); }
          }
        }
      }
      for (const x of G.sims) if (SX_GEST.has(x.anim) && !x.cur && G.t > (x._sxGU || 0)) x.anim = null;
      if (Math.floor(G.t) % 30 === 0) sxInitiative();
      if (Math.floor(G.t) % 60 === 0) { sxOweTick(); sxSmsAuto(); }
      if (Math.floor(G.t) % 1440 === 180) { sxCool(); for (const x of [...G.sims, ...G.npcs]) if (x.rk) for (const k in x.rk) x.rk[k] *= .93; }
    } catch (e) { console.warn(e); }
  };
}
