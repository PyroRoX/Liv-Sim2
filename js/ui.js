/* Liv_Sim 2 – gränssnitt: HUD, panel, menyer, köp/bygg, skapa familj */
'use strict';

const UI = { mode: 'live', paused: false, tab: 'behov', panel: false, buy: { item: null, rot: 0, col: 0, move: null, at: null }, build: { tool: null, floor: 0, paint: 0, drag: null, orig: null }, cat: 'sovrum', lastPanel: 0, simsKey: '' };

// ---- modaler och notiser ------------------------------------------------------------------
function modal(html, cls = '') { const m = $('#modal'); $('#mbox').className = 'mbox ' + cls; $('#mbox').innerHTML = html; m.hidden = false; UI.paused = true; hideMenu(); }
function closeModal() { $('#modal').hidden = true; UI.paused = false; }
// småprat och rutinbesked: visas bara när inget annat syns (annars väntar de en stund i kö och glöms sedan)
const TOAST_LAG = [/nådde nivå \d+ i/, /önskan uppfylld/, /ska (jobba|till skolan) om en timme/, /^[^:]{1,30}: [”"]/, /går hem nu\.$/,
  /fick en idé|blev nyfiken|ställde massor|strålade och|tog genast upp telefonen|gav .{1,30} ett tips|skrattade|fnissade/];
const toastQ = [];
function toast(msg, icon = '💬', sim) {
  const box = $('#toasts'); if (!box || (typeof QUIET !== 'undefined' && QUIET)) return;
  if ([...box.children].some(e => !e.classList.contains('out') && e.dataset.m === msg)) return;   // samma besked syns redan
  const lag = TOAST_LAG.some(r => r.test(msg)), vis = () => [...box.children].filter(e => !e.classList.contains('out')).length;
  if (lag && vis()) { toastQ.push({ msg, icon, sim, t: Date.now() }); if (toastQ.length > 4) toastQ.shift(); return; }
  toastShow(box, msg, icon, sim, lag);
}
function toastShow(box, msg, icon, sim, lag) {
  const el = document.createElement('div'); el.className = 'toast'; el.dataset.m = msg;
  el.innerHTML = `<span class="ti">${icon}</span><span>${esc(msg)}</span>`;
  if (sim) el.onclick = () => { selectSim(sim.id, true); el.remove(); };
  // högst två åt gången i stående läge på mobil, annars tre
  const max = innerWidth < 600 && innerHeight > innerWidth ? 2 : 3;
  box.prepend(el); while (box.children.length > max) box.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); toastNext(box); }, 400); }, lag ? 3500 : 4500);
}
function toastNext(box) {
  while (toastQ.length && Date.now() - toastQ[0].t > 20000) toastQ.shift();   // för gammalt för att vara intressant
  if (!toastQ.length || [...box.children].some(e => !e.classList.contains('out'))) return;
  const q = toastQ.shift(); toastShow(box, q.msg, q.icon, q.sim, true);
}
function moneyFx(v) {
  const p = $('#money'); if (!p || Math.abs(v) < 1 || (typeof QUIET !== 'undefined' && QUIET)) return;
  const el = document.createElement('div'); el.className = 'mfx ' + (v >= 0 ? 'plus' : 'minus'); el.textContent = (v >= 0 ? '+' : '−') + kr(Math.abs(v));
  p.appendChild(el); setTimeout(() => el.remove(), 1500);
}

// ---- HUD ----------------------------------------------------------------------------------
const WX = { sol: '☀️', moln: '⛅', regn: '🌧️', sno: '🌨️' };
function hud() {
  // texterna skrivs bara när de ändrats (annars ritar webbläsaren om toppfältet varje bild); _g nollas så att glasui skriver sin version igen
  const hn = 'Familjen ' + G.name; if (hud.hn !== hn) { hud.hn = hn; const e = $('#hname'); e.textContent = hn; e._g = null; }
  const mk = kr(G.money); if (hud.mk !== mk) { hud.mk = mk; $('#money b').textContent = mk; $('#money').classList.toggle('neg', G.money < 0); }
  const hd = holidayOf();
  const ck = `<b>${clockStr()}</b> <span>${WEEKDAYS[weekday()]} ${dateStr()}</span> <span>${seasonOf()[2]} ${WX[G.weather] || ''}${typeof skyTag === 'function' ? skyTag() : ''}${hd ? ' · ' + hd.e + ' ' + hd.n : ''}</span>`;
  if (hud.ck !== ck) { hud.ck = ck; const e = $('#clock'); e.innerHTML = ck; e._g = null; }
  $$('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.sp === (UI.paused ? 0 : G.speed)));
  $('#ff').hidden = !fastForward();
  const evn = evCount(), wk = (G.power ? 1 : 0) + '|' + G.bills.length + '|' + evn;
  if (hud.wk !== wk) { hud.wk = wk; $('#warn').innerHTML = (!G.power ? '<span title="Strömmen är avstängd">🔌</span>' : '') + (G.bills.length ? `<span title="${G.bills.length} obetalda räkningar">🧾${G.bills.length}</span>` : '') + (evn ? `<span id="evb" class="evb" title="Händelser som väntar">📨${evn}</span>` : ''); const eb = $('#evb'); if (eb) eb.onclick = () => { if ($('#modal').hidden) evShow(); }; }
}
function simsBar() {
  const list = hh();
  const key = list.map(s => s.id + s.name + s.stage + JSON.stringify(s.look)).join('|') + G.sel + '#' + (G.pets || []).map(p => p.id + p.name + p.stage + p.col + p.pat).join('|');
  if (key !== UI.simsKey) {
    UI.simsKey = key; const bar = $('#simbar'); bar.innerHTML = '';
    for (const s of list) {
      const b = document.createElement('button'); b.className = 'pbtn' + (s.id === G.sel ? ' sel' : ''); b.dataset.id = s.id; b.title = s.name;
      b.appendChild(portrait(s, 50)); const n = document.createElement('i'); n.textContent = s.name; b.appendChild(n);
      b.onclick = () => selectSim(s.id, s.id === G.sel);
      bar.appendChild(b);
    }
    if (typeof petBarButtons === 'function') petBarButtons(bar);
  }
  for (const b of $$('#simbar .pbtn')) { const s = simById(+b.dataset.id); if (!s) continue; b.style.setProperty('--mc', moodColor(s.mood)); b.classList.toggle('away', s.state === 'away'); b.classList.toggle('alert', s.stage === 'bebis' ? !!s.crying : Object.values(s.needs).some(v => v < 15)); }
  if (typeof petBarUpdate === 'function') petBarUpdate();
}
// var är figuren när den inte är hemma?
function awayText(s) {
  const w = typeof tripWhere === 'function' ? tripWhere(s) : s.awayKind === 'work' ? 'på jobbet' : 'i skolan';
  return s.awayKind === 'stad' || !s.awayUntil || s.awayUntil - G.t > 20 * 60 ? w : `${w} till kl ${clockStr(s.awayUntil)}`;
}
const awayIcon = s => s.awayKind === 'work' || s.awayKind === 'school' ? '🚌' : s.awayKind === 'stad' ? '📍' : s.awayKind === 'promenad' ? '🦮' : '🚶';
function selectSim(id, center) {
  const s = simById(id); if (!s || s.role !== 'hh') return;
  G.sel = id; UI.simsKey = ''; UI.lastPanel = 0; sfx('click');
  if (center && present(s)) { const [px, py] = iso(s.x, s.y, 30); R.camT = { x: px, y: py }; }
  if (center && s.state === 'away') toast(`${s.name} är ${awayText(s)}.`, awayIcon(s));
}

// ---- figurpanel ------------------------------------------------------------------------------
const TABS = [['behov', 'Behov', '📊'], ['humor', 'Humör', '😊'], ['skills', 'Färdigheter', '⭐'], ['rel', 'Relationer', '❤️'], ['jobb', 'Jobb', '💼'], ['onsk', 'Önskningar', '🌠'], ['om', 'Om', '🪪']];
function panel(force) {
  const s = selSim(); if (!s) return;
  const now = performance.now(); if (!force && now - UI.lastPanel < 350) return; UI.lastPanel = now;
  const E = EMO[s.emo] || EMO.neutral;
  const q = [s.cur, ...s.q].filter(Boolean);
  const head = $('#phead');
  const pk = s.id + s.stage + JSON.stringify(s.look);
  if (head.dataset.k !== pk) { head.dataset.k = pk; const pc = $('#pport'); pc.innerHTML = ''; pc.appendChild(portrait(s, 58)); }
  $('#pname').textContent = s.name + ' ' + s.sur;
  $('#pemo').innerHTML = s.state === 'away' ? `${awayIcon(s)} ${esc(awayText(s).replace(/^./, ch => ch.toUpperCase()))}` : `${E[1]} ${E[0]} <span class="mood" style="--mc:${moodColor(s.mood)}"><i style="width:${(s.mood + 100) / 2}%"></i></span> <small>${moodLabel(s.mood)}</small>`;
  $('#queue').innerHTML = q.length ? q.map((a, i) => `<button class="qi ${i === 0 && s.cur ? 'now' : ''} ${a.user === false ? 'auto' : ''}" data-uid="${a.uid}" title="${esc(a.n || '')} – tryck för att avbryta"><span>${a.e || '•'}</span><small>${esc(a.n || '')}</small></button>`).join('') : `<span class="sub">${s.stage === 'bebis' ? 'Bebisar behöver hjälp av de vuxna.' : fwLv() === 'full' ? `Gör det som faller ${pron(s)} in…` : fwLv() === 'behov' ? 'Sköter sina behov och väntar på dig.' : 'Väntar på dig.'}</span>`;
  $$('#queue .qi').forEach(b => b.onclick = () => { cancelAction(s, +b.dataset.uid); sfx('click'); panel(true); });
  if (!UI.panel) return;
  $$('#ptabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === UI.tab));
  $('#pbody').innerHTML = tabHtml(s);
  wireTab(s);
}
function bar(v, col) { return `<span class="bar"><i style="width:${clamp(v, 0, 100)}%;background:${col}"></i></span>`; }
const needCol = v => v > 60 ? '#5fbf6f' : v > 35 ? '#f6c84d' : v > 15 ? '#f2913f' : '#e2553f';
function tabHtml(s) {
  if (s.stage === 'bebis' && UI.tab !== 'om') {
    return `<div class="needs">${[['hunger', 'Mat', '🍼'], ['hygien', 'Blöja', '🧷'], ['socialt', 'Gos', '🤗'], ['energi', 'Sömn', '🌙']].map(([k, n, e]) => `<div class="need"><span>${e} ${n}<b class="nv" style="color:${shade(needCol(s.needs[k]), -.3)}">${Math.round(s.needs[k])}</b></span>${bar(s.needs[k], needCol(s.needs[k]))}</div>`).join('')}</div><p class="sub">Klicka på spjälsängen med en vuxen eller tonåring för att ta hand om ${esc(s.name)}. ${s.name} växer upp om ${Math.max(0, Math.ceil(STAGES.bebis.days - s.age))} dagar.</p>`;
  }
  switch (UI.tab) {
    case 'behov': return `<div class="needs">${NEEDS.map(([k, n, e]) => `<div class="need"><span>${e} ${n}<b class="nv" style="color:${shade(needCol(s.needs[k]), -.3)}">${Math.round(s.needs[k])}</b></span>${bar(s.needs[k], needCol(s.needs[k]))}</div>`).join('')}</div>`;
    case 'humor': {
      const ms = s.moodlets.slice().sort((a, b) => MOODLETS[b.k].v - MOODLETS[a.k].v);
      return `<p><b>${(EMO[s.emo] || EMO.neutral)[1]} ${(EMO[s.emo] || EMO.neutral)[0]}</b> · humör ${s.mood > 0 ? '+' : ''}${s.mood}</p>` + (ms.length ? `<div class="mlist">${ms.map(m => { const M = MOODLETS[m.k]; return `<div class="ml ${M.v >= 0 ? 'pos' : 'neg'}"><b>${M.v > 0 ? '+' : ''}${M.v}</b> ${M.n}<small>${Math.max(1, Math.round((m.until - G.t) / 60))} h kvar</small></div>`; }).join('')}</div>` : `<p class="sub">Inga särskilda känslor just nu. Ge ${pron(s)} roliga upplevelser!</p>`);
    }
    case 'skills': return `<div class="skills">${SKILLS.map(([k, n, e]) => { const L = s.skills[k], p = L >= 10 ? 100 : s.xp[k] / skillXp(L) * 100; return `<div class="sk"><span>${e} ${n}</span><span class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < L ? 'f' : ''}"></i>`).join('')}</span>${bar(p, '#5b6cff')}</div>`; }).join('')}</div>`;
    case 'rel': {
      const others = [...G.sims.filter(o => o !== s && (o.role === 'hh' || o.role === 'guest')), ...G.npcs.filter(n => !G.sims.some(x => x.id === n.id))]
        .map(o => ({ o, r: G.rels[relKey(s.id, o.id)] })).filter(x => x.r && (x.r.met || x.r.st)).sort((a, b) => (b.r.f + b.r.r) - (a.r.f + a.r.r));
      if (!others.length) return '<p class="sub">Inga relationer än. Prata med familjen eller hälsa på grannar som går förbi!</p>';
      return `<div class="rels">${others.map(({ o, r }) => `<div class="rl"><span class="rp" data-pid="${o.id}"></span><div><b>${esc(o.name)} ${esc(o.sur)}</b> <small>${relLabel(r)}${o.role === 'hh' ? ' · familj' : o.role === 'guest' ? ' · på besök' : ''}</small>${bar((r.f + 100) / 2, r.f >= 0 ? '#5fbf6f' : '#e2553f')}${r.r > 0 ? bar(r.r, '#ff6fae') : ''}</div></div>`).join('')}</div>`;
    }
    case 'jobb': {
      if (s.school) return `<p><b>🎒 ${SCHOOL[s.stage]?.n || 'Skolan'}</b></p><p>Betyg: <b class="grade">${grade(s.school.perf)}</b></p>${bar(s.school.perf, '#5b6cff')}<p class="sub">Skoldagar mån–fre kl ${SCHOOL[s.stage]?.start}–${SCHOOL[s.stage]?.start + SCHOOL[s.stage]?.hrs}. Läxor vid datorn höjer betyget.${s.hw === dayOf() ? ' ✔ Läxorna är gjorda idag.' : ''}</p>`;
      if (!isAdult(s)) return '<p class="sub">För ung för att jobba.</p>';
      if (!s.job) return `<p class="sub">${esc(s.name)} har inget jobb.</p><div class="row"><button id="jfind" class="primary">💼 Hitta ett jobb</button></div>`;
      const C = CAREERS[s.job.c], L = s.job.lvl;
      return `<p><b>${C.e} ${C.t[L]}</b> <span class="sub">· ${C.n} nivå ${L + 1}/6</span></p><p>${kr(C.pay[L])}/h · ${C.days.map(d => WEEKDAYS[d].slice(0, 3)).join(' ')} kl ${C.start}–${C.start + C.hrs}</p>
      <p>Prestation</p>${bar(s.job.perf, '#5fbf6f')}<p class="sub">Viktiga färdigheter: ${C.sk.map(k => SKILLS.find(x => x[0] === k)[2] + ' ' + SKILLS.find(x => x[0] === k)[1]).join(', ')}.${L < 5 ? ' Nästa: ' + C.t[L + 1] + ' (' + kr(C.pay[L + 1]) + '/h).' : ' Toppen är nådd!'}</p>
      <p>Arbetsinsats</p><div class="seg" id="effort">${[['lugn', '😌 Lugnt'], ['normal', '🙂 Normalt'], ['hard', '🔥 Hårt']].map(([k, n]) => `<button data-e="${k}" class="${s.job.effort === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="row">${typeof canSkipWork === 'function' && canSkipWork(s) ? '<button id="jskip" class="ghost">🛋️ Skippa idag</button>' : ''}<button id="jquit" class="ghost">Säg upp sig</button></div>`;
    }
    case 'onsk': return `<p><b>🌟 ${s.lp.toLocaleString('sv-SE')}</b> lyckopoäng</p><div class="wishes">${s.wishes.map(id => { const w = WISHES.find(x => x.id === id); return w ? `<div class="wish"><span>${w.e}</span><b>${w.t}</b><small>+${w.p}</small><button data-wx="${id}" title="Ta bort önskan">✕</button></div>` : ''; }).join('') || '<p class="sub">Inga önskningar just nu.</p>'}</div><div class="row"><button id="rshop" class="primary">🎁 Belöningsbutik</button></div><p class="sub">Livsmål: ${ASPIRATIONS[s.asp] ? ASPIRATIONS[s.asp].e + ' ' + ASPIRATIONS[s.asp].n : '–'}</p>`;
    case 'om': {
      const S = STAGES[s.stage], bd = Math.ceil(daysToBirthday(s));
      return `<p><b>${ageY(s)} år</b> · ${S.n}${G.set.aging !== 'av' ? ` · fyller år om ${bd} ${bd === 1 ? 'dag' : 'dagar'}` : ' · åldrande avstängt'}</p>
      <div class="traits">${s.traits.map(t => `<span class="chip" title="${esc(TRAITS[t].d)}">${TRAITS[t].e} ${TRAITS[t].n}</span>`).join('')}</div>
      <p class="sub">${s.traits.map(t => TRAITS[t].n + ': ' + TRAITS[t].d).join('<br>')}</p>
      ${isAdult(s) ? `<p>Livsmål: ${ASPIRATIONS[s.asp]?.e} <b>${ASPIRATIONS[s.asp]?.n}</b> – ${ASPIRATIONS[s.asp]?.d}</p>` : ''}
      ${Object.keys(s.rewards).length ? `<p>Belöningar: ${Object.keys(s.rewards).map(k => REWARDS.find(r => r.id === k)).filter(Boolean).map(r => r.e + ' ' + r.n).join(', ')}</p>` : ''}
      ${s.novel ? `<p class="sub">Romanen är ${Math.floor(s.novel)} % klar.</p>` : ''}
      <div class="row"><button id="restyle">👗 Ändra stil</button></div>`;
    }
  }
  return '';
}
function wireTab(s) {
  $$('#pbody .rp').forEach(el => { const o = simById(+el.dataset.pid) || G.npcs.find(n => n.id === +el.dataset.pid); if (o) el.appendChild(portrait(o, 36)); });
  const jf = $('#jfind'); if (jf) jf.onclick = () => openJobPicker(s);
  const jsk = $('#jskip'); if (jsk) jsk.onclick = () => skipWorkModal(s);
  const jq = $('#jquit'); if (jq) jq.onclick = () => { if (jq.dataset.c !== '1') { jq.dataset.c = '1'; jq.textContent = 'Säker?'; return; } quitJob(s); panel(true); };
  $$('#effort button').forEach(b => b.onclick = () => { s.job.effort = b.dataset.e; panel(true); });
  $$('[data-wx]').forEach(b => b.onclick = () => { s.wishes = s.wishes.filter(x => x !== b.dataset.wx); refillWishes(s); panel(true); });
  const rs = $('#rshop'); if (rs) rs.onclick = () => rewardShop(s);
  const st = $('#restyle'); if (st) st.onclick = () => openDressPicker(s);
}
function rewardShop(s) {
  modal(`<h2>🎁 Belöningsbutik – ${esc(s.name)}</h2><p>Du har <b>${s.lp.toLocaleString('sv-SE')}</b> lyckopoäng.</p><div class="rewards">${REWARDS.map(r => { const own = s.rewards[r.id] && r.id !== 'r_ungdom'; return `<div class="rw ${own ? 'own' : ''}"><span class="big">${r.e}</span><div><b>${r.n}</b><br><small>${r.d}</small></div><button data-r="${r.id}" ${own || s.lp < r.p ? 'disabled' : ''}>${own ? 'Ägs' : r.p.toLocaleString('sv-SE')}</button></div>`; }).join('')}</div><div class="row end"><button class="primary" id="ok">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-r]').forEach(b => b.onclick = () => { const r = REWARDS.find(x => x.id === b.dataset.r); if (s.lp < r.p) return; s.lp -= r.p; if (r.id === 'r_ungdom') s.extraDays = (s.extraDays || 0) + 5; else s.rewards[r.id] = 1; sfx('wish'); toast(`${s.name} fick belöningen ${r.n}!`, r.e, s); rewardShop(s); });
}

// ---- interaktionsmeny ------------------------------------------------------------------------
function showMenu(sx, sy, title, items) {
  const m = $('#pie'); m.innerHTML = `<div class="ph">${esc(title)}</div>` + items.map((it, i) => it.sep ? `<div class="psep">${esc(it.sep)}</div>` : `<button data-i="${i}" ${it.dis ? 'disabled' : ''} title="${esc(it.tip || '')}"><span>${it.e || ''}</span>${esc(it.n)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</button>`).join('');
  m.hidden = false;
  const W0 = innerWidth, H0 = innerHeight, mw = m.offsetWidth; // offset* påverkas inte av inzoomningsanimationen
  m.style.left = clamp(sx - mw / 2, 8, W0 - mw - 8) + 'px';
  const mh = m.offsetHeight; // höjden efter radbrytning
  let top = sy - mh - 14;
  // får menyn inte plats ovanför trycket läggs den under, så att den inte täcker det man tryckte på
  if (top < 60) top = sy + 18 + mh <= H0 - 8 ? sy + 18 : 60;
  m.style.top = clamp(top, 60, H0 - mh - 8) + 'px';
  $$('#pie button[data-i]').forEach(b => b.onclick = e => { e.stopPropagation(); const it = items[+b.dataset.i]; hideMenu(); sfx('pop'); it.fn(); });
}
function hideMenu() { const m = $('#pie'); if (m) m.hidden = true; }
function objMenu(o, sx, sy) {
  const s = selSim(), D = OBJ[o.t];
  if (!s) return;
  const items = [];
  if (s.state === 'away') { toast(`${s.name} är inte hemma.`, '🚌'); return; }
  for (const id of D.it || []) {
    const I = IT[id];
    if (id === 'barn_skaffa') {
      for (const p of partnersHere(s)) { items.push({ n: `Mysa med ${p.name}`, e: '💞', fn: () => queue(s, { ...A.use(o, id), with: p.id, n: 'Mysa med ' + p.name }) }); items.push({ n: `Skaffa barn med ${p.name}`, e: '👶', fn: () => queue(s, { ...A.use(o, id), with: p.id, baby: 1, n: 'Skaffa barn med ' + p.name }) }); }
      continue;
    }
    if (!itAllowed(s, id, o)) { if (D.el && !G.power) items.push({ n: I.n, e: I.e, dis: 1, sub: 'Ingen ström' }); continue; }
    let sub = I.cost ? kr(I.cost) : '';
    if (id === 'laga') sub = kr(18); if (id === 'grupp') sub = kr(45);
    if (id === 'skriva' && s.novel) sub = Math.floor(s.novel) + ' % klar';
    if (id === 'rakningar' && G.bills.length) sub = kr(G.bills.reduce((a, b) => a + b.amt, 0));
    items.push({ n: I.n, e: I.e, sub, fn: () => queue(s, A.use(o, id)) });
  }
  if (o.baby) { const b = simById(o.baby); if (b) items.unshift({ sep: b.name }); }
  if (o.t === 'stenhog') items.unshift({ sep: 'Till minne av ' + (o.who || 'en kär vän') });
  if (!items.length) items.push({ n: D.n, e: D.cat === 'djur' ? '🐾' : 'ℹ️', dis: 1, sub: D.cat === 'djur' ? 'För husdjuren' : 'Dekor' });
  showMenu(sx, sy, D.n, items);
}
function simMenu(t, sx, sy) {
  const s = selSim(); if (!s) return;
  if (t.role === 'hh' && t !== s && t.stage !== 'bebis') {
    if (s.state === 'away' || s.stage === 'bebis') { selectSim(t.id); return; }
  }
  if (t === s) { showMenu(sx, sy, s.name, [{ n: 'Avbryt allt', e: '✋', fn: () => clearQueue(s) }, { n: 'Ändra stil', e: '👗', fn: () => openDressPicker(s) }]); return; }
  if (t.stage === 'bebis') { const crib = G.objs.find(o => o.baby === t.id); if (crib) objMenu(crib, sx, sy); return; }
  if (s.state === 'away' || s.stage === 'bebis') { toast(`${s.name} kan inte umgås just nu.`, '🙈'); return; }
  if (t.role === 'service') { showMenu(sx, sy, t.name, [{ n: 'Vinka', e: '👋', fn: () => bubble(s, '👋', 2, 'say') }]); return; }
  if (t.role === 'walker') t.lockUntil = G.t + 25;
  const r = rel(s, t), items = [];
  if (t.role === 'hh') items.push({ n: `Styr ${t.name}`, e: '🎮', fn: () => selectSim(t.id) });
  const groups = {};
  for (const D of SOCIAL) { if (!D.req(r, s, t)) continue; (groups[D.g] = groups[D.g] || []).push(D); }
  for (const g of ['Vänlig', 'Rolig', 'Romantisk', 'Elak']) if (groups[g]) { items.push({ sep: g }); for (const D of groups[g]) items.push({ n: D.n, e: D.e, fn: () => queue(s, A.social(t, D.id)) }); }
  showMenu(sx, sy, `${t.name} ${t.sur} · ${relLabel(r)}`, items);
}

// ---- telefon ------------------------------------------------------------------------------
function phoneMenu() {
  const s = selSim();
  modal(`<h2>📱 Telefonen</h2><div class="phone">
    <button id="ph-hood"><span>🏘️</span>Grannskapet<small>Grannar, samtal och grannskapsbladet</small></button>
    <button id="ph-pizza"><span>🍕</span>Beställ pizza<small>150 kr · kommer om en stund</small></button>
    <button id="ph-new"><span>👋</span>Bjud hem en ny granne<small>Lär känna grannskapet</small></button>
    <button id="ph-party"><span>🎉</span>Ordna fest<small>Middag, fest eller grillfest</small></button>
    <button id="ph-job"><span>💼</span>Söka jobb<small>${s && s.job ? 'Byt karriär' : 'Se lediga jobb'}</small></button>
    <button id="ph-trip"><span>🧳</span>Planera en resa<small>Utflykter och semester</small></button>
    <button id="ph-bank"><span>🏦</span>Banken<small>Spara, låna och flytta</small></button>
    <button id="ph-scratch"><span>🎟️</span>Köp en skraplott<small>30 kr – chans att vinna 25 000</small></button>
    <button id="ph-pet"><span>🐾</span>Adoptera husdjur<small>${(G.pets || []).length ? (G.pets || []).length + ' av ' + PET_MAX + ' husdjur' : 'Hund eller katt'}</small></button>
    <button id="ph-clean"><span>🧹</span>Ring städhjälpen<small>250 kr · städar och vattnar</small></button>
    <button id="ph-bill"><span>🧾</span>Betala räkningar<small>${G.bills.length ? kr(G.bills.reduce((a, b) => a + b.amt, 0)) : 'Inga obetalda'}</small></button>
  </div><div id="phx"></div><div class="row end"><button id="ok" class="primary">Lägg på</button></div>`);
  $('#ok').onclick = closeModal;
  $('#ph-pizza').onclick = () => { if (G.arrivals.some(a => a.pizza)) { toast('Pizzan är redan beställd!', '🍕'); return; } if (!spend(150)) return; G.arrivals.push({ pizza: 1, at: G.t + 40 }); emit(s, 'pizza', {}); toast('Pizzan är beställd och kommer om ungefär 40 minuter.', '🍕'); closeModal(); };
  $('#ph-new').onclick = () => { const pool = G.npcs.filter(n => !G.rels[relKey(s.id, n.id)]?.met && !G.sims.some(x => x.id === n.id)); const n = pick(pool.length ? pool : G.npcs.filter(n => !G.sims.some(x => x.id === n.id))); if (!n) return; inviteNpc(n, 30); toast(`En granne, ${n.name}, kommer över för att säga hej.`, '📞'); closeModal(); };
  $('#ph-party').onclick = () => partyModal();
  $('#ph-hood').onclick = () => hoodModal();
  $('#ph-job').onclick = () => { closeModal(); openJobPicker(s); };
  $('#ph-clean').onclick = () => { if (!spend(250)) return; G.puddles = []; G.food = G.food.filter(f => !f.spoiled); for (const o of G.objs) if (o.water != null) o.water = 100; worldDirty = true; toast('Städhjälpen har gjort rent och vattnat växterna.', '🧹'); closeModal(); };
  $('#ph-bill').onclick = () => { payBills(); closeModal(); };
  $('#ph-pet').onclick = () => { closeModal(); adoptModal(); };
  $('#ph-bank').onclick = () => bankModal();
  $('#ph-scratch').onclick = () => scratchModal();
  $('#ph-trip').onclick = () => { UI.trav = null; travelModal(); };
}
function openJobPicker(s) {
  if (!s || !isAdult(s)) { toast('Bara vuxna kan söka jobb.', '💼'); return; }
  modal(`<h2>💼 Lediga jobb</h2><p class="sub">${esc(s.name)} börjar på första nivån. Färdigheterna avgör hur snabbt det går uppåt.</p><div class="jobs">${Object.entries(CAREERS).map(([k, C]) => `<div class="job ${s.job && s.job.c === k ? 'cur' : ''}"><span class="big">${C.e}</span><div><b>${C.n}: ${C.t[0]}</b><br><small>${kr(C.pay[0])}/h · ${C.days.map(d => WEEKDAYS[d].slice(0, 2)).join(' ')} kl ${C.start}–${C.start + C.hrs}<br>Färdigheter: ${C.sk.map(x => SKILLS.find(y => y[0] === x)[1]).join(', ')} · topp: ${C.t[5]}</small></div><button data-c="${k}" ${s.job && s.job.c === k ? 'disabled' : ''}>${s.job && s.job.c === k ? 'Nuvarande' : 'Ta jobbet'}</button></div>`).join('')}</div><div class="row end"><button id="ok">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-c]').forEach(b => b.onclick = () => { takeJob(s, b.dataset.c); closeModal(); panel(true); });
}
function openDressPicker(s) {
  const L = { ...s.look }; L.fits = JSON.parse(JSON.stringify(s.look.fits || genFits(s.g, s.stage, s.look))); LOOKV.fit = 'vardag'; LOOKV.dir = 0;
  const draw = () => { const pv = $('#dprev'); pv.innerHTML = ''; pv.appendChild(portrait({ ...s, look: L, _cas: 1 }, 120, true)); };
  modal(`<h2>👗 Stil för ${esc(s.name)}</h2><div class="dress"><div class="prevbar"><div id="dprev" class="prev"></div></div><div class="opts">${lookControls(L, s.stage !== 'bebis')}</div></div><div class="row end"><button id="dcancel">Avbryt</button><button class="primary" id="dok">Spara stilen</button></div>`);
  wireLook(L, draw, { g: s.g, stage: s.stage }); draw();
  $('#dcancel').onclick = closeModal;
  $('#dok').onclick = () => { s.look = L; UI.simsKey = ''; $('#phead').dataset.k = ''; closeModal(); sfx('wish'); };
}
function swatches(name, cols, cur) { return `<div class="sw" data-k="${name}">${cols.map((c, i) => `<button style="--c:${c}" data-v="${i}" class="${i === cur ? 'on' : ''}"></button>`).join('')}</div>`; }
function chips(name, opts, cur) { return `<div class="chips" data-k="${name}">${opts.map(([v, n]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
const LOOKV = { fit: 'vardag', dir: 0, lock: {} };
const LOOK_DIRS = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
const LOOK_LOCKS = { har: ['hair', 'hc', 'beard', 'gray', 'gene'], ansikte: ['skin', 'eye', 'lash', 'freckles', 'mole', 'makeup'], klader: ['outfit', 'oc', 'pc', 'body', 'fits', 'cc'], acc: ['hat', 'hatc', 'glasses', 'jewel', 'tattoo'] };
const LOOK_PRESETS = {
  sportig: { n: '🏃 Sportig', k: { outfit: 'overall_tr', oc: 4, pc: 8, hair: 'hogsvans', hat: 'keps', hatc: 0, glasses: 0, jewel: '', makeup: '' }, m: { outfit: 'hoodie', oc: 0, pc: 8, hair: 'snagg', hat: 'keps', hatc: 4, glasses: 0, jewel: '' } },
  bohem: { n: '🌼 Bohemisk', k: { outfit: 'klanning', oc: 11, hair: 'vagigt', hat: 'blomkrans', jewel: 'bada', makeup: 'rouge' }, m: { outfit: 'stickad', oc: 10, pc: 11, hair: 'manknut', beard: 'kort', hat: '', jewel: 'halsband' } },
  affar: { n: '💼 Affärsmässig', k: { outfit: 'kavaj', oc: 8, pc: 8, hair: 'knut', glasses: 2, hat: '', jewel: 'orhangen', makeup: 'lappstift' }, m: { outfit: 'kavaj', oc: 8, pc: 8, hair: 'sidbena', glasses: 2, hat: '', beard: '' } },
  rockig: { n: '🎸 Rockig', k: { outfit: 'jacka', oc: 8, pc: 8, hair: 'undercut', tattoo: 'stjarna', jewel: 'orhangen', makeup: 'ogon', hat: '' }, m: { outfit: 'jacka', oc: 8, pc: 8, hair: 'tuppkam', tattoo: 'ankare', beard: 'stubb', hat: '' } },
  klassisk: { n: '🎩 Klassisk', k: { outfit: 'kjol', oc: 9, pc: 5, hair: 'page', glasses: 1, hat: 'hatt', hatc: 5, jewel: 'halsband' }, m: { outfit: 'skjorta', oc: 9, pc: 11, hair: 'kort', glasses: 1, hat: 'hatt', hatc: 8, beard: 'mustasch' } },
  gullig: { n: '🧸 Gullig', k: { outfit: 'overall', oc: 7, hair: 'bullar', hat: 'harband', hatc: 0, freckles: 1 }, m: { outfit: 'randig', oc: 4, hair: 'lockar', hat: 'mossa', hatc: 2, freckles: 1 } }
};
function lookControls(L, full = true) {
  const f = full ? LOOKV.fit : 'vardag', F = f === 'vardag' ? L : ((L.fits && L.fits[f]) || {});
  const outs = (FIT_OUTFITS[f] || FIT_OUTFITS.vardag).map(k => OUTFITS.find(o => o[0] === k)).filter(Boolean);
  const tog = (k, n) => `<button data-t="${k}" class="${L[k] ? 'on' : ''}">${n}</button>`;
  return `<div class="lookbox" data-full="${full ? 1 : 0}">
  <div class="lktop"><button class="ghost" data-lk="rnd">🎲 Slumpa utseende</button><span class="locks" title="Låsta delar ändras inte när du slumpar">🔒 ${[['har', 'Hår'], ['ansikte', 'Ansikte'], ['klader', 'Kläder'], ['acc', 'Accessoarer']].map(([k, n]) => `<button data-lock="${k}" class="${LOOKV.lock[k] ? 'on' : ''}">${n}</button>`).join('')}</span><span class="rot"><button data-rot="-1" title="Vrid åt vänster">↺</button><button data-rot="1" title="Vrid åt höger">↻</button></span></div>
  ${full ? `<label>Färdiga stilar</label><div class="chips" data-lk="preset">${Object.entries(LOOK_PRESETS).map(([k, P]) => `<button data-v="${k}">${P.n}</button>`).join('')}</div>` : ''}
  <details open><summary>Ansikte och hår</summary>
  <label>Hudton</label>${swatches('skin', SKINS, L.skin)}<label>Frisyr</label>${HAIR_GROUPS.map(([g, ks]) => `<div class="hgrp">${g}</div>${chips('hair', ks.map(k => HAIRS.find(h => h[0] === k)).filter(Boolean), L.hair)}`).join('')}<label>Hårfärg</label>${swatches('hc', HAIRC, L.hc)}<label>Ögon</label>${swatches('eye', EYEC, L.eye)}<label>Skägg</label>${chips('beard', BEARDS, L.beard || '')}
  <label>Smink</label>${chips('makeup', MAKEUPS, L.makeup || '')}
  <label>Detaljer</label><div class="chips" data-k="x">${tog('lash', '✨ Fransar')}${tog('freckles', '🟤 Fräknar')}${tog('mole', '• Födelsemärke')}${tog('gray', '🩶 Grå slingor')}</div></details>
  ${full ? `<details open><summary>Kläder</summary>
  <label>Klädsats</label><div class="chips fits" data-lk="fit">${FIT_CATS.map(([k, n, e]) => `<button data-v="${k}" class="${k === f ? 'on' : ''}">${e} ${n}</button>`).join('')}</div>
  <p class="sub lkhint">${f === 'vardag' ? 'Vardagskläderna. Ute i kyla tar simmen på sig ytterkläder av sig själv.' : `Kläderna tas på automatiskt ${{ sov: 'när det är dags att sova', trana: 'vid träning', fest: 'på fester och kalas', bad: 'i plaskpoolen' }[f]}.`}</p>
  <label>Plagg</label>${chips('outfit', outs, F.outfit)}<label>Överdel</label>${swatches('oc', CLOTHC, F.oc ?? 0)}<label>Byxor / kjol</label>${swatches('pc', CLOTHC, F.pc ?? 8)}
  ${f === 'vardag' ? `<label>Ytterkläder</label>${swatches('cc', CLOTHC, L.cc ?? 5)}<label>Kroppsform</label>${chips('body', BODIES, L.body)}` : ''}</details>` : ''}
  <details open><summary>Accessoarer</summary>
  <label>Huvudbonad</label>${chips('hat', HATS, L.hat || '')}${L.hat ? swatches('hatc', CLOTHC, L.hatc ?? 4) : ''}
  <label>Glasögon</label>${chips('glasses', GLASSES, +L.glasses || 0)}
  <label>Smycken</label>${chips('jewel', JEWELS, L.jewel || '')}
  ${full ? `<label>Tatuering <small>(syns på armen med korta ärmar)</small></label>${chips('tattoo', TATTOOS, L.tattoo || '')}` : ''}</details></div>`;
}
function wireLook(L, draw, meta = {}) {
  const box = document.querySelector('.lookbox'); if (!box) return;
  const rerender = () => { const full = box.dataset.full === '1'; const y = box.closest('.modal, .cas-r, .opts'); const st = y ? y.scrollTop : 0; box.outerHTML = lookControls(L, full); if (y) y.scrollTop = st; wireLook(L, draw, meta); draw(); };
  const set = (k, v) => {
    if (['outfit', 'oc', 'pc'].includes(k) && LOOKV.fit !== 'vardag') { L.fits = L.fits || {}; L.fits[LOOKV.fit] = { ...(L.fits[LOOKV.fit] || {}), [k]: v }; }
    else L[k] = v;
    if (k === 'hair') L.gene = { ...(L.gene || {}), curl: ['lockar', 'lockigt', 'afro', 'dreads'].includes(v) ? 1 : 0 };
    if (k === 'hc' && (v <= 5 || (v >= 12 && v <= 15))) L.gene = { ...(L.gene || {}), hc: v };
  };
  box.querySelectorAll('.sw[data-k] button').forEach(b => b.onclick = () => { set(b.parentNode.dataset.k, +b.dataset.v); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  box.querySelectorAll('.chips[data-k] button').forEach(b => b.onclick = () => {
    const k = b.parentNode.dataset.k;
    if (k === 'x') { const t = b.dataset.t; L[t] = L[t] ? 0 : 1; b.classList.toggle('on', !!L[t]); draw(); return; }
    let v = b.dataset.v; if (k === 'glasses') v = +v;
    set(k, v);
    if (k === 'hat') { rerender(); return; }
    (k === 'hair' ? box.querySelectorAll('.chips[data-k="hair"] button') : b.parentNode.querySelectorAll('button')).forEach(x => x.classList.toggle('on', x === b)); draw();
  });
  box.querySelectorAll('[data-lk="fit"] button').forEach(b => b.onclick = () => { LOOKV.fit = b.dataset.v; rerender(); });
  box.querySelectorAll('[data-rot]').forEach(b => b.onclick = () => { LOOKV.dir = (LOOKV.dir + +b.dataset.rot + 4) % 4; draw(); });
  box.querySelectorAll('[data-lock]').forEach(b => b.onclick = () => { const k = b.dataset.lock; LOOKV.lock[k] = !LOOKV.lock[k]; b.classList.toggle('on', LOOKV.lock[k]); });
  const g = () => meta.g || 'k', stg = () => meta.stage || 'ung';
  const rb = box.querySelector('[data-lk="rnd"]'); if (rb) rb.onclick = () => {
    const N = randomLook(g(), stg()), keep = new Set(Object.entries(LOOK_LOCKS).filter(([k]) => LOOKV.lock[k]).flatMap(([, ks]) => ks));
    for (const k of Object.keys(N)) if (!keep.has(k)) L[k] = N[k];
    sfx('click'); rerender();
  };
  box.querySelectorAll('[data-lk="preset"] button').forEach(b => b.onclick = () => {
    const P = LOOK_PRESETS[b.dataset.v], o = P[g() === 'm' ? 'm' : 'k'], kid = ['barn', 'tonaring'].includes(stg());
    for (const [k, v] of Object.entries(o)) { if (LOOK_LOCKS.har.includes(k) && LOOKV.lock.har) continue; if (kid && (k === 'tattoo' || k === 'makeup' || k === 'beard')) continue; L[k] = v; }
    if (!L.hat) L.hatc = L.hatc ?? 4; LOOKV.fit = 'vardag'; sfx('click'); rerender();
  });
}
function nameBaby(b) {
  modal(`<h2>🐣 Välkommen till världen!</h2><div class="dress"><div id="bprev" class="prev"></div><div class="opts"><p>Ett litet knyte har landat i spjälsängen. Det är ${b.g === 'k' ? 'en flicka' : 'en pojke'}! Vad ska bebisen heta?</p><input id="bname" value="${esc(b.name)}" maxlength="18"><button id="brnd" class="ghost">🎲 Slumpa namn</button></div></div><div class="row end"><button class="primary" id="bok">Klart</button></div>`);
  $('#bprev').appendChild(portrait(b, 110, true));
  $('#brnd').onclick = () => { $('#bname').value = pick(b.g === 'k' ? NAMES_A : NAMES_B); };
  $('#bok').onclick = () => { b.name = $('#bname').value.trim() || b.name; refillWishes(b); toast(`${b.name} ${b.sur} har fötts!`, '👶', b); closeModal(); UI.simsKey = ''; };
}
function showGameOver() {
  G.over = true; save();
  modal(`<h2>🕊️ Familjen ${esc(G.name)} har lämnat oss</h2><p>Alla i familjen har levt klart sina liv. Huset står kvar med alla minnen.</p><div class="row end"><button id="go-keep" class="primary">Ny familj flyttar in i huset</button><button id="go-new">Börja om helt</button></div>`);
  $('#go-keep').onclick = () => { closeModal(); showCreate(true); };
  $('#go-new').onclick = () => { closeModal(); showCreate(false); };
}

// ---- skapa familj ------------------------------------------------------------------------------------
function showCreate(keepHouse) {
  const fam = { sur: pick(SURNAMES), members: [] };
  const addMember = (stage = 'ung') => { const g = pick(['k', 'm']); const m = newSimDraft(g, stage); fam.members.push(m); return m; };
  addMember('ung');
  let cur = 0;
  const allowedTraits = st => st === 'barn' ? 1 : st === 'tonaring' ? 2 : 3;
  const render = () => {
    const m = fam.members[cur];
    $('#mbox').innerHTML = `<div class="cas">
      <div class="cas-l"><h2>Skapa din familj</h2>
        <label>Efternamn</label><input id="csur" value="${esc(fam.sur)}" maxlength="18">
        <div class="prevbar"><div id="cprev" class="prev big"></div></div>
        <div class="mem">${fam.members.map((x, i) => `<button data-m="${i}" class="${i === cur ? 'on' : ''}"><span class="rp" data-mi="${i}"></span>${esc(x.name)}</button>`).join('')}${fam.members.length < 4 ? '<button id="cadd" class="add">＋ Lägg till</button>' : ''}</div>
        <button id="cload" class="ghost">📥 Ladda gammal familj</button>
      </div>
      <div class="cas-r">
        <div class="row"><input id="cname" value="${esc(m.name)}" maxlength="18" aria-label="Förnamn"><button id="crnd" class="ghost" title="Slumpa">🎲 Slumpa</button>${fam.members.length > 1 ? '<button id="cdel" class="ghost">🗑️ Ta bort</button>' : ''}</div>
        <label>Kön</label>${chips('g', [['k', 'Kvinna'], ['m', 'Man']], m.g)}
        <label>Livsfas</label>${chips('stage', [['barn', 'Barn'], ['tonaring', 'Tonåring'], ['ung', 'Ung vuxen'], ['vuxen', 'Vuxen'], ['aldre', 'Äldre']], m.stage)}
        ${cur > 0 ? `<label>Relation till ${esc(fam.members[0].name)}</label>${chips('relto', [['gift', 'Gift'], ['partner', 'Partner'], ['syskon', 'Syskon'], ['barn', 'Barn'], ['forald', 'Förälder'], ['van', 'Vän']], m.relto)}` : ''}
        ${lookControls(m.look)}
        <label>Egenskaper <small>(välj ${allowedTraits(m.stage)})</small></label><div class="tchips">${Object.entries(TRAITS).map(([k, T]) => `<button data-t="${k}" class="${m.traits.includes(k) ? 'on' : ''}" title="${esc(T.d)}">${T.e} ${T.n}</button>`).join('')}</div>
        ${['ung', 'vuxen', 'aldre', 'tonaring'].includes(m.stage) ? `<label>Livsmål</label><div class="tchips asp">${Object.entries(ASPIRATIONS).map(([k, A0]) => `<button data-a="${k}" class="${m.asp === k ? 'on' : ''}" title="${esc(A0.d)}">${A0.e} ${A0.n}</button>`).join('')}</div>` : ''}
        <p id="cmsg" class="sub"></p>
        <div class="row end"><button id="cgo" class="primary big">🏡 Flytta in!</button></div>
      </div></div>`;
    $$('.mem .rp').forEach(el => el.appendChild(portrait({ ...fam.members[+el.dataset.mi], sur: fam.sur }, 30)));
    const draw = () => { const pv = $('#cprev'); pv.innerHTML = ''; pv.appendChild(portrait({ ...m, sur: fam.sur, _cas: 1 }, 170, true)); };
    draw();
    wireLook(m.look, draw, { g: m.g, stage: m.stage });
    $('#csur').oninput = e => fam.sur = e.target.value;
    $('#cname').oninput = e => { m.name = e.target.value; };
    $('#cname').onchange = () => render();
    $$('.chips[data-k="g"] button').forEach(b => b.onclick = () => { if (m.g !== b.dataset.v && (m.g === 'k' ? NAMES_A : NAMES_B).includes(m.name)) m.name = pick(b.dataset.v === 'k' ? NAMES_A : NAMES_B); m.g = b.dataset.v; m.look.lash = m.g === 'k' ? 1 : 0; render(); });
    $$('.chips[data-k="stage"] button').forEach(b => b.onclick = () => { m.stage = b.dataset.v; m.traits = m.traits.slice(0, allowedTraits(m.stage)); if (m.stage === 'aldre') m.look.hc = 7; render(); });
    $$('.chips[data-k="relto"] button').forEach(b => b.onclick = () => { m.relto = b.dataset.v; render(); });
    $$('.tchips [data-t]').forEach(b => b.onclick = () => {
      const k = b.dataset.t;
      if (m.traits.includes(k)) m.traits = m.traits.filter(x => x !== k);
      else {
        const cl = TRAIT_CLASH.find(([a, c]) => (a === k && m.traits.includes(c)) || (c === k && m.traits.includes(a)));
        if (cl) { $('#cmsg').textContent = `${TRAITS[cl[0]].n} och ${TRAITS[cl[1]].n} går inte ihop.`; return; }
        if (m.traits.length >= allowedTraits(m.stage)) m.traits.shift();
        m.traits.push(k);
      }
      render();
    });
    $$('.tchips [data-a]').forEach(b => b.onclick = () => { m.asp = b.dataset.a; render(); });
    $$('.mem [data-m]').forEach(b => b.onclick = () => { cur = +b.dataset.m; render(); });
    const ca = $('#cadd'); if (ca) ca.onclick = () => { const st = fam.members.length === 1 ? 'ung' : 'barn'; const nm = addMember(st); nm.relto = st === 'barn' ? 'barn' : 'gift'; cur = fam.members.length - 1; render(); };
    $('#cload').onclick = () => loadOldFamily(() => { modal('', 'wide'); render(); }, (sur, drafts) => { if (sur) fam.sur = sur; fam.members = drafts; cur = 0; modal('', 'wide'); render(); });
    const cd = $('#cdel'); if (cd) cd.onclick = () => { fam.members.splice(cur, 1); cur = Math.max(0, cur - 1); render(); };
    $('#crnd').onclick = () => { const st = m.stage, rt = m.relto, nm = newSimDraft(pick(['k', 'm']), st); nm.relto = rt; fam.members[cur] = nm; render(); };
    $('#cgo').onclick = () => {
      if (!fam.members.some(x => ['ung', 'vuxen', 'aldre'].includes(x.stage))) { $('#cmsg').textContent = 'Familjen behöver minst en vuxen.'; return; }
      for (const x of fam.members) { const need = allowedTraits(x.stage); if (x.traits.length < need) x.traits.push(...randomTraits(need + 2).filter(t => !x.traits.includes(t) && !TRAIT_CLASH.some(([a, b]) => (a === t && x.traits.includes(b)) || (b === t && x.traits.includes(a)))).slice(0, need - x.traits.length)); }
      fam.sur = fam.sur.trim() || pick(SURNAMES);
      closeModal(); newGame(fam, keepHouse);
    };
  };
  modal('', 'wide'); render();
}
function newSimDraft(g, stage) {
  return { g, stage, name: pick(g === 'k' ? NAMES_A : g === 'm' ? NAMES_B : [...NAMES_A, ...NAMES_B]), look: randomLook(g, stage), traits: randomTraits(stage === 'barn' ? 1 : stage === 'tonaring' ? 2 : 3), asp: pick(Object.keys(ASPIRATIONS)), relto: 'gift' };
}

// ---- meny och inställningar ----------------------------------------------------------------------------
function mainMenu() {
  const st = G.set;
  const AG = { av: 'Av', kort: 'Snabbt', normal: 'Normalt', lang: 'Långsamt' }, WM = { kap: 'Genomskurna', upp: 'Uppe', ned: 'Nere', tak: 'Tak på' };
  modal(`<h2>☰ Meny</h2>
  <div class="menu">
    <button id="m-save">💾 Spara nu</button><button id="m-slots">🗂️ Sparplatser och sparfiler</button><button id="m-log">📖 Familjens dagbok</button><button id="m-tree">🌳 Släktträd och krönika</button><button id="m-hood">🏘️ Grannskapet</button><button id="m-mem">📸 Familjens minnesalbum</button><button id="m-cal">📅 Kalender och statistik</button><button id="m-tro">🏆 Troféer och hobbyer</button><button id="m-help">❓ Så spelar du</button>
  </div>
  <h3>Inställningar</h3>
  <div class="settings">
    <div><span>Fri vilja</span><button id="s-fw" class="tog ${st.fw ? 'on' : ''}" title="Full: gör allt själv · Behov: sköter mat, sömn, hygien och jobbet men väljer inga hobbyer · Av: bara nödfall">${{ full: 'Full', behov: 'Behov', av: 'Av' }[fwLv()]}</button></div>
    <div><span>Åldrande</span><button id="s-age" class="tog on">${AG[st.aging]}</button></div>
    <div><span>Väggar</span><button id="s-wall" class="tog on">${WM[R.wallMode]}</button></div>
    <div><span>Livshändelser</span><button id="s-ev" class="tog ${st.evAuto !== 'alltid' ? 'on' : ''}">${st.evAuto === 'alltid' ? 'Figurerna väljer alltid själva' : 'Jag väljer (annars de själva)'}</button></div>
    <div><span>När du inte spelar</span><button id="s-bg" class="tog ${st.bg !== 'aktiv' ? 'on' : ''}">${(BG_MODES[st.bg] || BG_MODES.lever).n}</button></div>
    <p class="sub">${st.bg === 'aktiv' ? 'Tiden står still när du stänger spelet.' : 'Familjen fortsätter leva även när spelet är stängt (upp till två veckor). Pausa spelet innan du går så står tiden still.'}</p>
    <div><span>Ljudeffekter</span><button id="s-sfx" class="tog ${AU.sfx ? 'on' : ''}">${AU.sfx ? 'På' : 'Av'}</button></div>
    <div><span>Musik</span><button id="s-mus" class="tog ${AU.music ? 'on' : ''}">${AU.music ? 'På' : 'Av'}</button></div>
    <div><span>Version</span><button id="s-upd" class="tog on">🔄 Uppdatera spelet</button></div>
    <p class="sub" id="s-ver">Kollar efter uppdateringar…</p>
    ${window.PWA ? `<div><span>Notiser</span><button id="s-not" class="tog ${st.notify ? 'on' : ''}">${st.notify ? 'På' : 'Av'}</button></div>` : ''}
  </div>
  ${window.PWA ? `<h3>☁️ Molnsparning</h3><p class="sub">Samma familj på alla enheter via din egen Firebase-databas. Se README för hur du skapar den.</p>
  <label for="clurl">Adress till din Firebase-databas</label><input id="clurl" placeholder="https://ditt-projekt-default-rtdb.europe-west1.firebasedatabase.app" value="${esc(CL.url)}">
  <label for="clcode">Synkkod (samma på alla enheter)</label><input id="clcode" value="${esc(CL.code)}">
  <div class="row"><button id="clon" class="${CL.on ? 'on' : ''}">${CL.on ? 'Molnsparning: på' : 'Slå på molnsparning'}</button><button id="clnow">Spara till molnet nu</button></div><p id="clmsg" class="sub"></p>` : ''}
  <h3>Börja om</h3><div class="row"><button id="m-new" class="ghost">🔄 Skapa en ny familj</button></div>
  <div class="row end"><button class="primary" id="ok">Fortsätt spela</button></div>`);
  $('#ok').onclick = closeModal;
  $('#m-save').onclick = () => { save(); cloudPush(true); toast('Spelet är sparat.', '💾'); };
  $('#m-slots').onclick = slotModal;
  $('#m-log').onclick = logModal;
  $('#m-tree').onclick = () => treeModal();
  $('#m-hood').onclick = () => hoodModal();
  $('#m-mem').onclick = () => memModal(null);
  $('#m-cal').onclick = () => calModal();
  $('#m-tro').onclick = () => trophyModal();
  $('#m-help').onclick = helpModal;
  $('#s-fw').onclick = () => { const v = { full: 'behov', behov: 'av', av: 'full' }[fwLv()]; st.fw = v !== 'av'; if (v !== 'av') st.fwl = v; mainMenu(); };   // Full → Behov → Av
  $('#s-age').onclick = () => { const L = ['normal', 'lang', 'kort', 'av']; st.aging = L[(L.indexOf(st.aging) + 1) % 4]; mainMenu(); };
  $('#s-wall').onclick = () => { const L = ['kap', 'upp', 'ned', 'tak']; R.wallMode = st.walls = L[(L.indexOf(R.wallMode) + 1) % 4]; mainMenu(); };
  $('#s-ev').onclick = () => { st.evAuto = st.evAuto === 'alltid' ? 'borta' : 'alltid'; mainMenu(); };
  $('#s-bg').onclick = () => { const L = ['lever', 'snabb', 'aktiv']; st.bg = L[(L.indexOf(st.bg) + 1) % L.length]; mainMenu(); };
  $('#s-sfx').onclick = () => { AU.sfx = !AU.sfx; saveAU(); ac(); sfx('click'); mainMenu(); };
  $('#s-mus').onclick = () => { AU.music = !AU.music; saveAU(); music(AU.music); mainMenu(); };
  const sn = $('#s-not'); if (sn) sn.onclick = async () => { await toggleNotify(); mainMenu(); };
  $('#s-upd').onclick = () => updateGame();
  checkUpdate();
  if (window.PWA) {
    $('#clon').onclick = () => { CL.url = $('#clurl').value.trim(); CL.code = $('#clcode').value.trim() || CL.code; if (!CL.on && !/^https:\/\/.+/.test(CL.url)) { cloudMsg('Fyll i adressen till databasen först.'); return; } CL.on = !CL.on; saveCL(); $('#clon').textContent = CL.on ? 'Molnsparning: på' : 'Slå på molnsparning'; $('#clon').classList.toggle('on', CL.on); if (CL.on) { cloudMsg('Ansluter…'); cloudPull(); } else cloudMsg('Molnsparning avstängd.'); };
    $('#clnow').onclick = () => { CL.url = $('#clurl').value.trim(); CL.code = $('#clcode').value.trim() || CL.code; saveCL(); save(); cloudPush(true); };
  }
  let rs = 0; $('#m-new').onclick = () => { if (!rs) { rs = 1; $('#m-new').textContent = 'Säker? Tryck igen'; return; } closeModal(); showCreate(false); };
}
function logModal() {
  modal(`<h2>📖 Familjens dagbok</h2><div class="log">${G.log.map(l => `<div><small>Dag ${dayOf(l.t) + 1} ${clockStr(l.t)}</small> ${esc(l.m)}</div>`).join('') || '<p class="sub">Inget har hänt än.</p>'}</div><div class="row end"><button class="primary" id="ok">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
}
function helpModal() {
  modal(`<h2>❓ Så spelar du Liv_Sim 2</h2><div class="help">
  <p><b>🏠 Leva:</b> Tryck på en möbel för att se vad din figur kan göra. Tryck på en annan figur för att umgås. Tryck på golvet för att gå dit. Handlingar hamnar i kön i panelen – tryck på en ikon för att avbryta.</p>
  <p><b>📊 Behov:</b> Hunger, energi, hygien, blåsa, nöje, sällskap och komfort. Fulla behov och roliga upplevelser ger bra humör, som gör allt lättare – från jobbet till kärleken.</p>
  <p><b>🛋️ Köpa:</b> Välj en möbel i katalogen och placera den. Tryck på en möbel du redan har för att flytta, vrida, byta färg eller sälja den.</p>
  <p><b>🔨 Bygga:</b> Välj ett verktyg först. Dra väggar längs rutnätet, sätt in dörrar och fönster, lägg golv och måla väggar. Inget betalas förrän du trycker på ✔ Godkänn – ↩ Ångra allt tar bort det du ritat.</p>
  <p><b>📱 Telefonen:</b> Beställ pizza, bjud hem grannar, ha fest, sök jobb eller adoptera ett husdjur.</p>
  <p><b>🐾 Husdjur:</b> Hundar och katter har egna behov – mat, lek, energi och kärlek. Tryck på djuret för att klappa, leka, lära ut trick eller gå på promenad. Fyll matskålen så klarar de sig själva, och köp klösträd och leksaker under Inreda → Husdjur så busar de mindre.</p>
  <p><b>🧳 Resor:</b> Planera en dagsutflykt eller semester via telefonen. Välj vilka som följer med – barnvakt och djurpensionat ordnas vid behov. De som jobbar tar semester, och ni kommer hem med vykort, minnen och en souvenir.</p>
  <p><b>🏦 Ekonomi:</b> I telefonen finns banken med sparkonto, fond och lån – och skraplotter för den som vill chansa. Lånet betalas av automatiskt varje dag, men går kontot för långt på minus kommer kronofogden. På jobbet kan det bli lönesamtal eller varsel, och den som blir av med jobbet får a-kassa en vecka. Via banken kan ni också flytta till ett nytt hus; möblerna hamnar i 📦 Förrådet i köpmenyn.</p>
  <p><b>🔔 Besök:</b> Den som kommer på besök ringer på dörren och väntar utanför tills någon släpper in dem – tryck på gästen eller svara på kortet. Är ingen hemma går de igen, och gäster går hem om hela familjen lämnar huset.</p>
  <p><b>🏘️ Grannskap:</b> I telefonen finns Grannskapet. Där ser du alla grannar och hur väl ni känner dem, och kan ringa, bjuda hem eller gå och hälsa på vänner. Ordna middag, fest eller grillfest – festen får betyg efter hur roligt gästerna har det, och musik och mat hjälper. Grannar knackar på, vill låna saker, bjuder på fest eller ställer till med fejder. I Grannskapsbladet kan du följa grannarnas liv: de blir kära, gifter sig, får barn, flyttar in och åldras.</p>
  <p><b>📸 Minnen:</b> Livets stora ögonblick – första kyssen, bröllop, födslar, studenten, befordringar, resor och lyckade fester – sparas automatiskt med en liten bild. Bläddra i minnesalbumet under Om-fliken eller i menyn.</p>
  <p><b>📅 Kalender och statistik:</b> Tryck på klockan för att se årets kalender med högtider, födelsedagar, jobb, skola, resor och räkningar. Under Statistik ser du familjens siffror och hur förmögenhet och humör har utvecklats.</p>
  <p><b>🎨 Hobbyer och 🏆 troféer:</b> Alla från barn och uppåt har en hobby (se Färdigheter-fliken). Ju mer de håller på med den, desto större entusiasm – från nyfiken till mästare. Entusiaster kan ställa upp i kvarterets tävlingar och vinna pengar och pokaler. Familjen samlar dessutom troféer för livets bedrifter i troféskåpet i menyn.</p>
  <p><b>❤️‍🩹 Hälsa:</b> Träning, god mat, sömn och renlighet ger bättre hälsa – och längre liv. Sjukdomar kan smitta. Vila, medicin från medicinskåpet eller ett besök på vårdcentralen hjälper. Tryck på din egen figur för att jogga eller gå till läkaren.</p>
  <p><b>🌳 Släkten:</b> Barn ärver utseende, egenskaper och talanger från sina föräldrar. När någon somnar in blir ett arvegods kvar i huset, och äldre kan skriva testamente. Följ släktträdet och krönikan i menyn – och tar familjen slut kan en släkting ärva huset.</p>
  <p><b>💼 Jobb och skola:</b> Figurerna åker själva när det är dags. Bra humör och rätt färdigheter ger befordran.</p>
  <p><b>🌠 Önskningar:</b> Uppfyll önskningar för lyckopoäng och köp belöningar.</p>
  <p><b>⏰ När du är borta:</b> Familjen lever vidare i realtid även när spelet är stängt, och du får en sammanfattning när du kommer tillbaka. Pausa innan du går så står tiden still, eller välj "Bara när jag spelar" i menyn.</p><p><b>🎂 Livet:</b> Figurerna åldras, blir kära, gifter sig och får barn. Åldrandet kan stängas av i menyn.</p>
  <p><b>⌨️ Tangenter:</b> Mellanslag = paus, 1–3 = hastighet, R = vrid, Esc = avbryt, piltangenter = flytta kameran, scrollhjul = zooma.</p>
  </div><div class="row end"><button class="primary" id="ok">Uppfattat!</button></div>`);
  $('#ok').onclick = () => { closeModal(); try { localStorage.setItem('livsim2-help', '1'); } catch (e) { } };
}

// ---- köpläge --------------------------------------------------------------------------------------------
const thumbCache = new Map();
function thumb(t, c = 0) {
  const k = t + ':' + c; if (thumbCache.has(k)) return thumbCache.get(k).cloneNode ? cloneCanvas(thumbCache.get(k)) : null;
  const D = OBJ[t], cv = document.createElement('canvas'), size = 76, dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = size * dpr; cv.style.width = cv.style.height = size + 'px';
  const ctx = cv.getContext('2d'); ctx.lineJoin = ctx.lineCap = 'round';
  const fake = { id: -9, t, x: 0, y: 0, r: 0, c, water: 100 };
  const B = Builder(fake);
  {
    (DRAW[D.draw] || DRAW.counter)(B, fake, D, D.cols[c % D.cols.length]);
    const ps = sortPrims(B.prims); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of ps) { const b = screenBox(p); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
    const sc = Math.min(1.4, (size - 8) / Math.max(x1 - x0, y1 - y0));
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (size / 2 - (x0 + x1) / 2 * sc), dpr * (size / 2 - (y0 + y1) / 2 * sc));
    for (const p of ps) p.draw(ctx);
  }
  thumbCache.set(k, cv); return cloneCanvas(cv);
}
function cloneCanvas(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.style.cssText = src.style.cssText; c.getContext('2d').drawImage(src, 0, 0); return c; }
function setMode(m) {
  if (UI.mode === m && m !== 'live') m = 'live';
  if (UI.mode === 'build' && m !== 'build' && UI.build.orig) { planLeave(m); return; }
  if (m === 'build') UI.build.tool = null;
  dropMove(); UI.mode = m; hideMenu(); R.ghost = null; R.ghostId = null; UI.buy.item = null; UI.buy.move = null; UI.build.drag = null;
  $$('#modes button, #hud [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === m || (b.dataset.m === 'home' && (m === 'buy' || m === 'build'))));
  if (m === 'buy' || m === 'build') UI.lastHome = m;
  $('#catalog').hidden = m === 'live';
  $('#panel').hidden = m !== 'live';
  if (m === 'buy') buildCatalog(); if (m === 'build') buildTools();
  document.body.dataset.mode = m;
  subMoreClose(); const tip = $('#itip'); if (tip) tip.remove();
  if (m === 'live') toolbar(''); else inredaTip();
  sfx('click');
}
function lvBadge(t) { const lv = lvOf(t), L = LVL[lv]; return `<i class="lvb" style="--c:${L.c}" title="Nivå: ${L.n}">${'★'.repeat(lv)} ${L.n}</i>`; }
function lvBonus(t) {
  const L = LVL[lvOf(t)], D = OBJ[t], p = [];
  if (D.it && D.it.length || D.seat) { if (L.need > 1) p.push(`+${Math.round((L.need - 1) * 100)} % behov`); if (L.sk > 1 && D.it && D.it.some(i => IT[i] && IT[i].skill)) p.push(`+${Math.round((L.sk - 1) * 100)} % färdighet`); }
  if (D.stove && lvOf(t) > 1) p.push(`+${(lvOf(t) - 1) * 8} matkvalitet`);
  if (lvOf(t) >= 3 && (D.it && D.it.length)) p.push(lvOf(t) >= 4 ? 'ger 😊 Ren lyx' : 'ger 😊 Fin känsla');
  if (D.b) p.push(`skönhet ${D.b}`);
  return p.join(' · ');
}
function subMenu() {
  const mn = catShown() === 'min';
  return `<div class="chandle" role="button" tabindex="0" title="Dra eller tryck för att ändra storlek" aria-label="Ändra storlek på katalogen"><i></i></div><div class="subm"><div class="seg"><button data-s="buy" class="${UI.mode === 'buy' ? 'on' : ''}">🛋️ Köpa</button><button data-s="build" class="${UI.mode === 'build' ? 'on' : ''}">🔨 Bygga</button></div><button class="submore" title="Fler val" aria-label="Fler val" aria-haspopup="menu">⋯</button><button class="submin" title="${mn ? 'Visa katalogen' : 'Fäll ihop'}" aria-label="${mn ? 'Visa katalogen' : 'Fäll ihop'}">${mn ? '▴' : '—'}</button><button class="subx" title="Tillbaka till Leva" aria-label="Tillbaka till Leva">✕</button></div>`;
}
function wireSubMenu() {
  $$('.subm [data-s]').forEach(b => b.onclick = () => { if (UI.mode !== b.dataset.s) setMode(b.dataset.s); });
  $('.subm .subx').onclick = () => setMode('live');
  $('.subm .submore').onclick = e => { e.stopPropagation(); subMoreToggle(e.currentTarget); };
  $('.subm .submin').onclick = () => catShown() === 'min' ? catStep(1) : catSet('min');
  $('.chandle').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); catTap(); } };
  const c = $('#catalog'); catApply(true);
  if (!c._lp) { c._lp = 1; catLongPress(c); catDrag(c); }
}
// håll inne på ett kort för att se hela namnet (namnet kortas med … på kortet)
function catLongPress(c) {
  let tm = 0, hit = null, x0 = 0, y0 = 0;
  const end = () => { clearTimeout(tm); tm = 0; };
  c.addEventListener('pointerdown', e => {
    const b = e.target.closest('.citem'); end(); hit = null; if (!b) return;
    x0 = e.clientX; y0 = e.clientY;
    tm = setTimeout(() => { hit = b; catTip(b); }, 450);
  });
  c.addEventListener('pointermove', e => { if (tm && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) end(); });
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  c.addEventListener('contextmenu', e => { if (e.target.closest('.citem')) e.preventDefault(); });
  c.addEventListener('click', e => { if (hit && e.target.closest('.citem') === hit) { e.stopPropagation(); e.preventDefault(); } hit = null; }, true);
}
function catTip(b) {
  let t = $('#ctip'); if (t) t.remove();
  t = document.createElement('div'); t.id = 'ctip'; t.className = 'glass strong'; t.textContent = b.title || [...b.querySelectorAll('b,small')].map(x => x.textContent).join(' – '); document.body.appendChild(t);
  const r = b.getBoundingClientRect(), w = t.offsetWidth;
  t.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
  t.style.top = Math.max(6, r.top - t.offsetHeight - 6) + 'px';
  const bye = () => { t.remove(); document.removeEventListener('pointerdown', bye, true); };
  setTimeout(bye, 2500); setTimeout(() => document.addEventListener('pointerdown', bye, true), 50);
}
// katalogens tre lägen: min (bara Köpa/Bygga), norm (en rad kort) och max (rutnät, högst 60 % av skärmen)
const CAT_ST = ['min', 'norm', 'max'];
function catState() {
  if (!UI.catState) { let v = null; try { v = localStorage.getItem('livsim2-katalog'); } catch (e) { } UI.catState = CAT_ST.includes(v) ? v : 'norm'; }
  return UI.catState;
}
// när man ställer ut eller flyttar en möbel fälls katalogen ihop, och kommer tillbaka efteråt
function catShown() { return UI.catAuto && !UI.catOver ? 'min' : catState(); }
function catSet(st) {
  if (UI.catAuto) UI.catOver = st !== 'min';
  if (!(UI.catAuto && st === 'min')) { UI.catState = st; try { localStorage.setItem('livsim2-katalog', st); } catch (e) { } }
  catApply(); sfx('click');
}
function catStep(d) { const i = CAT_ST.indexOf(catShown()); catSet(CAT_ST[Math.max(0, Math.min(2, i + d))]); }
function catTap() { const st = catShown(); catSet(st === 'min' ? 'norm' : st === 'norm' ? 'max' : 'norm'); }
function catApply(quiet) {
  const c = $('#catalog'); if (!c) return; const st = catShown(), was = c.dataset.st;
  c.dataset.st = st; c.classList.toggle('mini', st === 'min');
  if (!quiet && was && was !== st) { c.classList.remove('cgrow'); void c.offsetWidth; c.classList.add('cgrow'); }
  const b = $('.subm .submin'); if (b) { const mn = st === 'min'; b.textContent = mn ? '▴' : '—'; b.title = mn ? 'Visa katalogen' : 'Fäll ihop'; b.setAttribute('aria-label', b.title); }
  placeTbar();
}
function catAuto() {
  const placing = UI.mode === 'buy' && !!(UI.buy.item || UI.buy.move || UI.tpl);
  if (!placing) UI.catOver = false;
  if (placing !== !!UI.catAuto) { UI.catAuto = placing; catApply(); }
}
// dra i handtaget (eller svep uppåt/nedåt på katalogen) för att byta läge
function catDrag(c) {
  let y0 = null, x0 = 0, fromH = false, moved = false, swiped = false;
  c.addEventListener('pointerdown', e => {
    fromH = !!e.target.closest('.chandle');
    if (!fromH && (catShown() === 'max' || e.pointerType === 'mouse' || !e.target.closest('.citems,.ctabs,.subm'))) { y0 = null; return; }
    y0 = e.clientY; x0 = e.clientX; moved = false;
    if (fromH) { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (er) { tyst(er); } }
  });
  c.addEventListener('pointermove', e => {
    if (y0 == null) return; const dy = e.clientY - y0, dx = e.clientX - x0;
    if (!fromH && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) { y0 = null; c.style.transform = ''; return; }
    if (Math.abs(dy) > 6) moved = true;
    if (fromH || Math.abs(dy) > 10) c.style.transform = `translateY(${Math.max(-40, Math.min(40, dy * .35))}px)`;
  });
  c.addEventListener('pointerup', e => {
    if (y0 == null) return; const dy = e.clientY - y0; y0 = null; c.style.transform = '';
    const eat = () => { swiped = true; setTimeout(() => { swiped = false; }, 400); }; // klicket efteråt ska inte träffa ett kort som hamnat under fingret
    if (fromH && !moved) { eat(); catTap(); return; }
    if (Math.abs(dy) < 30) return;
    eat(); catStep(dy < 0 ? (dy < -180 ? 2 : 1) : (dy > 180 ? -2 : -1));
  });
  c.addEventListener('pointercancel', () => { y0 = null; c.style.transform = ''; });
  c.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); } swiped = false; }, true);
}
// ⋯-menyn bredvid Köpa/Bygga: mallar, spara huset och hjälp
function subMoreClose() { const m = $('#submore'); if (m) m.remove(); document.removeEventListener('pointerdown', subMoreOut, true); }
function subMoreOut(e) { const m = $('#submore'); if (m && !m.contains(e.target) && !e.target.closest('.submore')) subMoreClose(); }
function subMoreToggle(btn) {
  if ($('#submore')) { subMoreClose(); return; }
  const m = document.createElement('div'); m.id = 'submore'; m.className = 'glass strong'; m.setAttribute('role', 'menu');
  m.innerHTML = `<button data-a="area" role="menuitem">📐 Spara ett område som mall</button><button data-a="house" role="menuitem">🏠 Spara hela huset</button><button data-a="help" role="menuitem">❓ Hjälp</button>`;
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.right - w)) + 'px';
  m.style.top = (r.top - h - 6 > 6 ? r.top - h - 6 : r.bottom + 6) + 'px';
  m.onclick = e => {
    const a = e.target.closest('[data-a]'); if (!a) return; subMoreClose();
    if (a.dataset.a === 'help') { inredaTip(true); return; }
    if (UI.mode !== 'buy') setMode('buy');
    if (a.dataset.a === 'area') tplAreaStart(); else husSave();
  };
  setTimeout(() => document.addEventListener('pointerdown', subMoreOut, true));
  sfx('click');
}
// liten tipsbubbla första gången man inreder (och via ⋯ → Hjälp)
function inredaTip(force) {
  const K = 'livsim2-inredatips';
  if (!force) { try { if (localStorage.getItem(K)) return; localStorage.setItem(K, '1'); } catch (e) { return; } }
  let t = $('#itip'); if (t) t.remove();
  t = document.createElement('div'); t.id = 'itip'; t.className = 'glass strong'; t.setAttribute('role', 'status');
  t.textContent = 'Välj en möbel i katalogen, eller tryck på en möbel i huset för att flytta eller sälja den.';
  document.body.appendChild(t);
  // ovanför katalogen; mät igen när katalogen har glidit upp klart (annars hamnar rutan över dess överkant)
  const c = $('#catalog'), place = () => { if (catSide()) t.style.bottom = '16px'; else if (c && !c.hidden) t.style.bottom = (innerHeight - c.getBoundingClientRect().top + 8) + 'px'; };
  place(); if (c) c.addEventListener('animationend', place, { once: true }); setTimeout(place, 400);
  const bye = () => { clearTimeout(t._tm); t.classList.add('out'); setTimeout(() => t.remove(), 200); };
  t.onclick = bye; t._tm = setTimeout(bye, 6000);
}
function homeButton() { if (UI.mode === 'buy' || UI.mode === 'build') setMode('live'); else setMode(UI.lastHome || 'buy'); }
function buildCatalog() {
  const c = $('#catalog');
  c.innerHTML = subMenu() + `<div class="ctabs">${CAT.map(([k, n, e]) => `<button data-c="${k}" class="${UI.cat === k ? 'on' : ''}">${e}<small>${n}</small></button>`).join('')}</div><div class="citems" id="citems"></div>`;
  wireSubMenu();
  $$('.ctabs button').forEach(b => b.onclick = () => { UI.cat = b.dataset.c; buildCatalog(); });
  const box = $('#citems');
  for (const [k, D] of Object.entries(OBJ).filter(([, D]) => D.cat === UI.cat && !D.nobuy).sort((a, b) => a[1].pr - b[1].pr)) {
    const b = document.createElement('button'); b.className = 'citem' + (UI.buy.item === k ? ' on' : ''); b.title = D.n + (D.d2 ? ' – ' + D.d2 : '');
    b.appendChild(thumb(k, UI.buy.item === k ? UI.buy.col : 0));
    b.insertAdjacentHTML('beforeend', `${lvBadge(k)}<b>${esc(D.n)}</b><small>${kr(D.pr)}${D.b ? `<i class="cbon" title="Ger trivsel">${'✦'.repeat(Math.min(3, Math.ceil(D.b / 2)))}</i>` : ''}</small>`);
    b.onclick = () => { dropMove(); UI.buy.inv = null; const same = UI.buy.item === k; UI.buy.item = k; UI.buy.move = null; UI.buy.col = same ? UI.buy.col : 0; if (!same) { UI.buy.rot = 0; UI.buy.autoRot = true; } const at = UI.buy.at || viewCenterWorld(); UI.buy.at = null; updateGhost(at[0], at[1], true); buildCatalog(); buyToolbar(); ensureGhostVisible(); sfx('click'); };
    box.appendChild(b);
  }
  buyToolbar();
}
function buyToolbar() {
  if (UI.mode !== 'buy') return;
  const it = UI.buy.move ? UI.buy.move.t : UI.buy.item;
  if (!it) { toolbar(''); return; }
  const D = OBJ[it];
  const touch = !matchMedia('(hover:hover)').matches;
  const cols = D.cols.length > 1 ? `<span class="sw small">${D.cols.map((c, i) => `<button style="--c:${c}" data-col="${i}" aria-label="Färg ${i + 1}" class="${i === (UI.buy.move ? UI.buy.move.c : UI.buy.col) ? 'on' : ''}"></button>`).join('')}</span>` : '';
  toolbar(`<div class="trow thead"><b>${esc(D.n)}</b>${UI.buy.move ? '' : '<span class="sub tpr">' + kr(D.pr) + '</span>'}${lvBonus(it) ? `<span class="sub lvtxt">${lvBonus(it)}</span>` : ''}<span id="t-stat" class="tstat"></span></div>
    ${cols ? `<div class="trow">${cols}</div>` : ''}
    <div class="trow tbtns">${rb('t-rot', '⟳', 'Rotera')}${UI.buy.move ? rb('t-sell', '🗑️', 'Sälj ' + kr(Math.round(D.pr * .7))) : ''}${rb('t-x', '✕', 'Avbryt')}${rb('t-place', '✔', UI.buy.move ? 'Klar' : 'Köp', 'primary', !UI.buy.at)}</div>
    <div class="trow sub thint">${touch ? 'Tryck där möbeln ska stå, eller dra den.' : 'Klicka för att ställa ut. R vrider, Esc avbryter.'}</div>`);
  $('#tbar').classList.add('flt');
  ghostStatus();
  $$('#tbar [data-col]').forEach(b => b.onclick = () => { if (UI.buy.move) UI.buy.move.c = +b.dataset.col; else UI.buy.col = +b.dataset.col; buyToolbar(); if (!UI.buy.move) buildCatalog(); updateGhost(); });
  $('#t-rot').onclick = rotateBuy;
  const tp = $('#t-place'); if (tp) tp.onclick = () => placeBuy();
  const ts = $('#t-sell'); if (ts) ts.onclick = sellMoving;
  $('#t-x').onclick = cancelBuy;
}
function toolbar(html) { const t = $('#tbar'); t.classList.remove('flt'); t.innerHTML = html; t.hidden = !html; catAuto(); placeTbar(); }
// rund glasknapp med liten text under (verktygsraden när man ställer ut en möbel)
function rb(id, ic, lab, cls = '', dis = false) { return `<button id="${id}" class="rb ${cls}" title="${lab}" aria-label="${lab}"${dis ? ' disabled' : ''}><i>${ic}</i><span>${lab}</span></button>`; }
function placeTbar() { // verktygsraden ligger alltid precis ovanför katalogen
  const t = $('#tbar'), c = $('#catalog'); if (!t || t.hidden) return;
  t.style.top = ''; t.style.left = ''; t.style.transform = ''; t.style.maxWidth = ''; t.style.bottom = c && !c.hidden ? (innerHeight - c.getBoundingClientRect().top + 8) + 'px' : '';
  if (catSide()) { const cl = c.getBoundingClientRect().left; t.style.bottom = 'calc(8px + var(--safe-b))'; t.style.left = (cl / 2) + 'px'; t.style.transform = 'translateX(-50%)'; t.style.maxWidth = (cl - 16) + 'px'; return; }
  // ryms den inte ovanför katalogen (liggande mobil)? lägg den precis under toppraden i stället
  const hud = $('#hud'), hb = hud ? hud.getBoundingClientRect().bottom : 0;
  if (t.getBoundingClientRect().top < hb + 4) { t.style.bottom = 'auto'; t.style.top = (hb + 4) + 'px'; t.style.left = '8px'; t.style.transform = 'none'; t.style.maxWidth = 'calc(55vw)'; }
}

function rotateBuy() { UI.buy.autoRot = false; if (UI.buy.move) UI.buy.move.r = (UI.buy.move.r + 1) & 3; else UI.buy.rot = (UI.buy.rot + 1) & 3; updateGhost(); sfx('click'); }
// lägg tillbaka en lyft möbel där den stod (så den aldrig blir kvar osynlig)
function dropMove() {
  const o = UI.buy.move; if (!o) return;
  if (UI.buy.orig) Object.assign(o, UI.buy.orig);
  o.hidden = false; worldDirty = true; UI.buy.move = null; R.ghost = null; R.ghostId = null;
}
function cancelBuy() {
  if (UI.buy.move) { const o = UI.buy.move; Object.assign(o, UI.buy.orig); o.hidden = false; worldDirty = true; }
  UI.buy.item = null; UI.buy.move = null; UI.buy.at = null; R.ghost = null; R.ghostId = null; buildCatalog();
}
function sellMoving() {
  const o = UI.buy.move; if (!o) return; const D = OBJ[o.t];
  const b = $('#t-sell'); if (b && !b.dataset.sure) { b.dataset.sure = 1; const sp = b.querySelector('span'); (sp || b).textContent = `Sälja? Tryck igen`; b.classList.add('warnb'); return; }
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s);
  if (o.baby) { toast('Du kan inte sälja spjälsängen medan bebisen ligger i den.', '👶'); return; }
  removeObj(o); earn(Math.round(D.pr * .7)); sfx('sell'); toast(`${D.n} såldes för ${kr(Math.round(D.pr * .7))}.`, '💰'); UI.buy.move = null; UI.buy.at = null; R.ghost = null; R.ghostId = null; buildCatalog();
}
function ghostAt(wx, wy) {
  const t = UI.buy.move ? UI.buy.move.t : UI.buy.item; if (!t) return null;
  const r = UI.buy.move ? UI.buy.move.r : UI.buy.rot, D = OBJ[t];
  const [w, d] = (r & 1) ? [D.d, D.w] : [D.w, D.d];
  return { t, x: Math.floor(wx - w / 2 + .5), y: Math.floor(wy - d / 2 + .5), r, c: UI.buy.move ? UI.buy.move.c : UI.buy.col };
}
// ---- smart placering ----
// liggande mobil: katalogen står som en smal kolumn till höger i stället för längst ner
function catSide() { const c = $('#catalog'); return !!c && !c.hidden && matchMedia('(orientation:landscape) and (max-height:520px)').matches; }
function viewCenterWorld() {
  const r = R.cv.getBoundingClientRect(), cat = $('#catalog'), top = 110;
  if (catSide()) return screenToWorld((cat.getBoundingClientRect().left - r.left) / 2, (top + R.ch) / 2);
  const bottom = cat && !cat.hidden ? cat.getBoundingClientRect().top - r.top - 150 : R.ch;
  return screenToWorld(R.cw / 2, Math.max(top + 40, (top + bottom) / 2));
}
function ensureGhostVisible() {
  if (!UI.buy.at) return;
  const [px, py] = iso(UI.buy.at[0], UI.buy.at[1], 20), z = R.cam.z;
  const sx = (px - R.cam.x) * z + R.cw / 2, sy = (py - R.cam.y) * z + R.ch / 2;
  const r = R.cv.getBoundingClientRect(), t = $('#tbar'), c = $('#catalog');
  const side = catSide(), bottom = ((t && !t.hidden) ? t.getBoundingClientRect().top : (c && !c.hidden && !side) ? c.getBoundingClientRect().top : r.bottom) - r.top - 30, top = side ? 70 : 130;
  const right = side ? c.getBoundingClientRect().left - r.left - 30 : R.cw - 90;
  if (sx > 40 && sx < right && sy > top && sy < bottom) return;
  if (side) { R.camT = { x: px - (right / 2 - R.cw / 2) / z, y: py - ((top + bottom) / 2 - R.ch / 2) / z }; return; }
  R.camT = { x: px, y: py - ((top + bottom) / 2 - R.ch / 2) / z };
}
function setRot(r) { if (UI.buy.move) UI.buy.move.r = r; else UI.buy.rot = r; }
// kan någon använda möbeln där den står?
function usable(t, x, y, r, ignore) {
  const D = OBJ[t]; if (!D.use) return true;
  const tmp = { t, x, y, r }, own = objTiles(tmp);
  return D.use.some(sl => slotAccess(tmp, sl).some(([ax, ay]) => {
    if (!inWalk(ax, ay) || own.some(([a, b]) => a === ax && b === ay)) return false;
    if (OCC[ay] && OCC[ay][ax] && OCC[ay][ax] !== ignore) return false;
    const adj = own.filter(([a, b]) => Math.abs(a - ax) + Math.abs(b - ay) === 1);
    return !adj.length || adj.some(([a, b]) => !edgeBlocked(a, b, ax, ay));
  }));
}
function wallsBehind(t, x, y, r) {
  const tmp = { t, x, y, r }, D = OBJ[t]; let n = 0;
  for (let i = 0; i < D.w; i++) { const [ax, ay] = tf(tmp, i + .5, .5), [bx, by] = tf(tmp, i + .5, -.5); if (edgeWall(Math.floor(ax), Math.floor(ay), Math.floor(bx), Math.floor(by))) n++; }
  return n;
}
function judge(t, x, y, r, ignore) {
  const c = canPlace(t, x, y, r, ignore); if (!c.ok) return { ok: false, why: c.why, sc: 0 };
  const use = usable(t, x, y, r, ignore);
  return { ok: true, use, sc: 100 + (use ? 50 : 0) + wallsBehind(t, x, y, r) * 6 };
}
function bestRot(t, x, y, r0, ignore) {
  let best = null;
  for (const r of [r0, (r0 + 1) & 3, (r0 + 2) & 3, (r0 + 3) & 3]) { const j = judge(t, x, y, r, ignore); if (!best || j.sc > best.j.sc + (r === r0 ? -1 : 0)) best = { r, j }; }
  return best;
}
function findSpot(t, cx, cy, r0, auto, ignore) {
  const D = OBJ[t], cand = [];
  const ute = D.cat === 'ute';
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) { const inne = roomAt(x, y) > 0; const d = Math.hypot(x + D.w / 2 - cx, y + D.d / 2 - cy) + (inne === ute ? 5 : 0); if (d < 12) cand.push([d, x, y]); }
  cand.sort((a, b) => a[0] - b[0]);
  let okOnly = null;
  for (const [, x, y] of cand) for (const r of auto ? [r0, (r0 + 1) & 3, (r0 + 2) & 3, (r0 + 3) & 3] : [r0]) {
    const j = judge(t, x, y, r, ignore); if (!j.ok) continue;
    if (j.use) return { x, y, r }; if (!okOnly) okOnly = { x, y, r };
  }
  return okOnly;
}
function spotCenter(t, x, y, r) { const D = OBJ[t], [w, d] = (r & 1) ? [D.d, D.w] : [D.w, D.d]; return [x + w / 2, y + d / 2]; }
function ghostStatus() {
  const el = $('#t-stat'); if (!el) return; const g = R.ghostInfo;
  if (!R.ghost || !g) { el.textContent = ''; el.className = 'tstat'; return; }
  el.textContent = !g.ok ? '⛔ ' + g.why : g.use === false ? '⚠️ Framsidan är blockerad – ingen kommer åt den' : '✅ Bra plats';
  el.className = 'tstat ' + (!g.ok ? 'bad' : g.use === false ? 'warn' : 'good');
}
function updateGhost(wx, wy, snap) {
  if (wx != null) UI.buy.at = [wx, wy];
  if (!UI.buy.at) { R.ghost = null; ghostStatus(); return; }
  let g = ghostAt(...UI.buy.at); if (!g) { R.ghost = null; ghostStatus(); return; }
  const ign = UI.buy.move ? UI.buy.move.id : null;
  if (snap) { // leta upp närmaste lediga plats runt punkten
    const s = findSpot(g.t, UI.buy.at[0], UI.buy.at[1], g.r, UI.buy.autoRot !== false, ign);
    if (s) { setRot(s.r); UI.buy.at = spotCenter(g.t, s.x, s.y, s.r); g = ghostAt(...UI.buy.at); }
  } else if (UI.buy.autoRot !== false) { // vrid automatiskt så att framsidan går att nå
    const j = judge(g.t, g.x, g.y, g.r, ign);
    if (!j.ok || !j.use) { const b = bestRot(g.t, g.x, g.y, g.r, ign); if (b.j.sc > j.sc) { setRot(b.r); g = ghostAt(...UI.buy.at); } }
  }
  const fake = { id: -5, ...g, water: 100, baby: UI.buy.move?.baby };
  const chk = canPlace(g.t, g.x, g.y, g.r, ign), ok = chk.ok, use = ok ? usable(g.t, g.x, g.y, g.r, ign) : true;
  const B = Builder(fake); (DRAW[OBJ[g.t].draw] || DRAW.counter)(B, fake, OBJ[g.t], OBJ[g.t].cols[g.c % OBJ[g.t].cols.length]);
  B.prims.forEach(p => { const d = p.draw; p.draw = c => { c.save(); c.globalAlpha = .75; d(c); c.restore(); }; });
  R.ghost = B.prims; R.ghostInfo = { ...g, ok, use, why: chk.why };
  ghostStatus();
}
function placeBuy() {
  if (!UI.buy.at) return;
  const g = ghostAt(...UI.buy.at); if (!g) return;
  const chk = canPlace(g.t, g.x, g.y, g.r, UI.buy.move ? UI.buy.move.id : null);
  if (!chk.ok) { toast(chk.why, '⛔'); sfx('fail'); return; }
  if (UI.buy.move) {
    const o = UI.buy.move; o.x = g.x; o.y = g.y; o.r = g.r; o.hidden = false; worldDirty = true; shoveSims(o);
    UI.buy.move = null; R.ghost = null; R.ghostId = null; UI.buy.at = null; sfx('place'); buildCatalog(); buyToolbar(); return;
  }
  const D = OBJ[g.t]; if (!spend(D.pr)) return;
  const no = addObj(g.t, g.x, g.y, g.r, g.c); shoveSims(no); sfx('place'); emit(selSim(), 'buy', { t: g.t });
  for (const s of hh()) if (s !== selSim()) emit(s, 'buy', {});
  toast(`${D.n} är utställd!`, '🛋️');
  if (!matchMedia('(hover:hover)').matches) { UI.buy.item = null; UI.buy.at = null; R.ghost = null; buildCatalog(); buyToolbar(); return; }
  updateGhost();
}
// figurer som står där en möbel ställs flyttas till närmaste lediga ruta
function shoveSims(o) {
  rebuildWorld();
  const tiles = objTiles(o);
  for (const s of G.sims) {
    if (!present(s) || (s.cur && s.cur.obj != null) || (!OBJ[o.t].lift && simLv(s) !== LV)) continue;
    const tx = Math.floor(s.x), ty = Math.floor(s.y);
    if (!tiles.some(([a, b]) => a === tx && b === ty)) continue;
    let best = null;
    for (let y = 0; y <= SIDEWALK; y++) for (let x = 0; x < W; x++) { if (OCC[y][x]) continue; const d = Math.hypot(x - tx, y - ty); if (!best || d < best[0]) best = [d, x, y]; }
    if (best) { cancelCur(s); s.x = best[1] + .5; s.y = best[2] + .5; s.path = null; }
  }
}
function pickUp(o) {
  const D = OBJ[o.t]; if (D.fixed) { toast(`${D.n} kan inte flyttas.`, '📌'); return; }
  if (UI.buy.move && UI.buy.move !== o) dropMove();
  for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s);
  UI.buy.move = o; UI.buy.orig = { x: o.x, y: o.y, r: o.r, c: o.c }; o.hidden = true; worldDirty = true; UI.buy.item = null; UI.buy.autoRot = false;
  const [cx, cy] = objCenter(o); UI.buy.at = [cx, cy]; updateGhost(); buyToolbar(); ensureGhostVisible(); sfx('click');
}

// ---- byggläge ----------------------------------------------------------------------------------------------
const TOOLS = [['vagg', 'Vägg', '🧱', '40 kr/del'], ['dorr', 'Dörr', '🚪', '120 kr'], ['fonster', 'Fönster', '🪟', '100 kr'], ['riv', 'Riv vägg', '🔨', 'Ger 20 kr/del'], ['golv', 'Golv', '🟫', 'per ruta'], ['rivgolv', 'Riv golv', '🌱', 'Gratis'], ['tapet', 'Måla', '🖌️', '5 kr/vägg'], ['fasad', 'Fasad', '🏠', '200 kr']];
function buildTools() {
  const c = $('#catalog'), T = UI.build.tool;
  c.innerHTML = subMenu() + `<div class="ctabs">${TOOLS.map(([k, n, e, p]) => `<button data-t="${k}" class="${T === k ? 'on' : ''}">${e}<small>${n}</small></button>`).join('')}</div><div class="citems" id="citems"></div>`;
  wireSubMenu();
  $$('.ctabs button').forEach(b => b.onclick = () => { UI.build.tool = UI.build.tool === b.dataset.t ? null : b.dataset.t; UI.build.preview = null; buildTools(); sfx('click'); });
  const box = $('#citems');
  if (T === 'golv') box.innerHTML = FLOORS.map((F, i) => `<button class="citem fl ${UI.build.floor === i ? 'on' : ''}" data-f="${i}"><i style="background:${F.p === 'check' ? `repeating-conic-gradient(${F.c[0]} 0 25%, ${F.c[1]} 0 50%) 0 0/20px 20px` : F.p === 'plank' ? `repeating-linear-gradient(90deg, ${F.c[0]} 0 12px, ${F.c[1]} 12px 14px)` : `linear-gradient(135deg, ${F.c[0]}, ${F.c[1]})`}"></i><b>${F.n}</b><small>${F.pr} kr/ruta</small></button>`).join('');
  else if (T === 'tapet') box.innerHTML = PAINTS.map((P, i) => `<button class="citem fl ${UI.build.paint === i ? 'on' : ''}" data-p="${i}"><i style="background:${P.s === 2 ? `radial-gradient(circle, #e07a3a 0 3px, transparent 4px) 0 0/12px 12px, ${P.c}` : P.s === 3 ? `repeating-linear-gradient(0deg, ${P.c} 0 3px, ${shade(P.c, -.08)} 3px 4px)` : P.s === 4 ? `repeating-linear-gradient(90deg, ${P.c} 0 8px, ${shade(P.c, -.25)} 8px 10px)` : P.s ? `repeating-linear-gradient(90deg, ${P.c} 0 8px, #fff 8px 11px)` : P.c}"></i><b>${P.n}</b><small>Tryck på en vägg eller ett golv</small></button>`).join('');
  else if (T === 'fasad') box.innerHTML = EXTERIOR.map((c2, i) => `<button class="citem fl ${G.lot.ext === i ? 'on' : ''}" data-x="${i}"><i style="background:${c2}"></i><b>Fasadfärg ${i + 1}</b><small>200 kr</small></button>`).join('');
  else if (!T) box.innerHTML = `<p class="sub hint">👆 Välj ett verktyg ovan för att börja bygga. Inget byggs eller betalas förrän du trycker på <b>✔ Godkänn</b>.</p>`;
  else box.innerHTML = `<p class="sub hint">${{ vagg: 'Dra längs rutnätet för att bygga väggar. Två fingrar flyttar kameran.', riv: 'Dra över väggar för att riva dem.', dorr: 'Tryck på en vägg för att sätta in en dörr. Tryck på en dörr för att göra den till vägg igen.', fonster: 'Tryck på en vägg för att sätta in ett fönster.', rivgolv: 'Dra över golv för att riva det och få gräs.' }[T] || ''}<br>Tryck på verktyget igen för att släppa det och bara flytta kameran.</p>`;
  $$('[data-f]').forEach(b => b.onclick = () => { UI.build.floor = +b.dataset.f; buildTools(); });
  $$('[data-p]').forEach(b => b.onclick = () => { UI.build.paint = +b.dataset.p; buildTools(); });
  $$('[data-x]').forEach(b => b.onclick = () => { if (G.lot.ext === +b.dataset.x) return; planStart(); G.lot.ext = +b.dataset.x; sfx('click'); buildTools(); });
  planBar();
}
// ---- väntande bygge: ändringar visas direkt men betalas först när man godkänner ----
function planStart() { if (!UI.build.orig) UI.build.orig = JSON.parse(JSON.stringify(G.lot)); }
function planCost() {
  const O = UI.build.orig; let cost = 0, refund = 0, n = 0;
  if (!O) return { cost, refund, net: 0, n };
  const extra = k => k === 2 ? 120 : k === 3 ? 100 : 0;
  for (const k of ['hw', 'vw']) for (let y = 0; y < O[k].length; y++) for (let x = 0; x < O[k][y].length; x++) {
    const a = O[k][y][x], b = G.lot[k][y][x];
    if (!a && !b) continue;
    if (a && b && a[0] === b[0] && a[1] === b[1]) continue;
    n++;
    if (!a) cost += 40 + extra(b[0]) + (b[1] ? 5 : 0);
    else if (!b) refund += 20;
    else { if (a[0] !== b[0]) cost += extra(b[0]); if (a[1] !== b[1]) cost += 5; }
  }
  for (let y = 0; y < O.floor.length; y++) for (let x = 0; x < O.floor[y].length; x++) { const a = O.floor[y][x], b = G.lot.floor[y][x]; if (a !== b) { n++; if (b >= 0) cost += FLOORS[b].pr; } }
  if (O.ext !== G.lot.ext) { n++; cost += 200; }
  cost *= PRIS.bygg; refund *= PRIS.bygg;
  return { cost, refund, net: cost - refund, n };
}
function planBar() {
  if (UI.mode !== 'build') return;
  if (!UI.build.orig) { toolbar(`<span class="sub">💰 Huset är värt ${kr(lotValue())}</span>`); return; }
  const P = planCost();
  if (!P.n) { UI.build.orig = null; planBar(); return; }
  const price = P.net > 0 ? `Kostar <b>${kr(P.net)}</b>` : P.net < 0 ? `Ger tillbaka <b>${kr(-P.net)}</b>` : 'Gratis';
  toolbar(`<span class="plan">🏗️ Ej godkänt bygge · ${P.n} ändring${P.n === 1 ? '' : 'ar'} · ${price}</span><button id="b-ok" class="primary">✔ Godkänn</button><button id="b-undo">↩ Ångra allt</button>`);
  $('#b-ok').onclick = () => planAccept();
  $('#b-undo').onclick = () => planCancel();
}
function planAccept() {
  const P = planCost();
  if (P.net > 0 && !spend(P.net)) return false;
  if (P.net < 0) earn(-P.net);
  UI.build.orig = null; worldDirty = true; rebuildWorld(); sfx('build');
  // väggföremål (tavlor m.m.) vars vägg har rivits läggs i förrådet
  const loose = G.objs.filter(o => OBJ[o.t].wall && !withLv(objLv(o), () => canPlace(o.t, o.x, o.y, o.r, o.id).ok));
  for (const o of loose) { for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s); const { id, x, y, r, t, c, baby, on, hidden, lv, ...extra } = o; (G.inv = G.inv || []).push({ t, c: c || 0, extra }); removeObj(o); }
  if (loose.length) { rebuildWorld(); toast(`${loose.length === 1 ? OBJ[loose[0].t].n + ' satt' : loose.length + ' saker satt'} på en riven vägg och ligger nu i förrådet.`, '📦'); }
  if (P.n) toast(`Bygget är klart${P.net > 0 ? ' för ' + kr(P.net) : ''}!`, '🏗️');
  if (UI.mode === 'build') buildTools();
  return true;
}
function planCancel() {
  if (!UI.build.orig) return;
  G.lot = UI.build.orig; UI.build.orig = null; UI.build.preview = null; worldDirty = true; rebuildWorld(); sfx('click');
  if (UI.mode === 'build') buildTools();
}
function planLeave(next) {
  const P = planCost();
  modal(`<h2>🏗️ Godkänna bygget?</h2><p>Du har ${P.n} ändring${P.n === 1 ? '' : 'ar'} som inte är godkända. ${P.net > 0 ? `Det kostar ${kr(P.net)}.` : P.net < 0 ? `Du får tillbaka ${kr(-P.net)}.` : 'Det är gratis.'}</p><div class="row end"><button id="pl-back">Fortsätt bygga</button><button id="pl-undo">↩ Ångra allt</button><button class="primary" id="pl-ok">✔ Godkänn</button></div>`);
  $('#pl-back').onclick = () => closeModal();
  $('#pl-undo').onclick = () => { closeModal(); planCancel(); setMode(next); };
  $('#pl-ok').onclick = () => { closeModal(); if (planAccept()) setMode(next); };
}
function nearestEdge(wx, wy) {
  const fx = wx - Math.floor(wx), fy = wy - Math.floor(wy);
  if (Math.min(fy, 1 - fy) < Math.min(fx, 1 - fx)) return { kind: 'h', x: Math.floor(wx), y: Math.round(wy) };
  return { kind: 'v', x: Math.round(wx), y: Math.floor(wy) };
}
function edgeHasObjectAcross(kind, x, y) {
  const [a, b] = kind === 'h' ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]];
  return G.objs.some(o => { if (OBJ[o.t].walk || !onLv(o, LV)) return false; const t = objTiles(o); return t.some(([p, q]) => p === a[0] && q === a[1]) && t.some(([p, q]) => p === b[0] && q === b[1]); });
}
function buildTap(wx, wy) {
  const T = UI.build.tool;
  if (T === 'dorr' || T === 'fonster') {
    const e = nearestEdge(wx, wy), w = wallAt(e.kind, e.x, e.y);
    if (!w) { toast('Tryck på en vägg.', '🧱'); return; }
    const kind = T === 'dorr' ? 2 : 3;
    planStart();
    w[0] = w[0] === kind ? 1 : kind; worldDirty = true; sfx('click'); planBar();
    return;
  }
  if (T === 'tapet') {
    const e = nearestEdge(wx, wy), fx = wx - Math.floor(wx), fy = wy - Math.floor(wy);
    const close = Math.min(fx, 1 - fx, fy, 1 - fy) < .22;
    const w = wallAt(e.kind, e.x, e.y);
    if (close && w) { planStart(); w[1] = UI.build.paint; worldDirty = true; sfx('click'); planBar(); return; }
    // hela rummet
    const r = roomAt(wx, wy); if (r <= 0) { toast('Tryck på en vägg, eller på golvet i ett rum.', '🖌️'); return; }
    let n = 0; planStart();
    for (const [x, y] of ROOMINFO[r].tiles) { const hw = G.lot.hw[y][x]; if (hw) { hw[1] = UI.build.paint; n++; } const vw = G.lot.vw[y][x]; if (vw) { vw[1] = UI.build.paint; n++; } }
    if (n) { sfx('click'); worldDirty = true; } planBar();
    return;
  }
}
function buildDrag(a, b, commit) {
  const T = UI.build.tool;
  if (T === 'vagg' || T === 'riv') {
    const ax = Math.round(a[0]), ay = Math.round(a[1]); let bx = Math.round(b[0]), by = Math.round(b[1]);
    if (Math.abs(bx - ax) >= Math.abs(by - ay)) by = ay; else bx = ax;
    const segs = [];
    if (by === ay) for (let x = Math.min(ax, bx); x < Math.max(ax, bx); x++) segs.push(['h', x, ay]);
    else for (let y = Math.min(ay, by); y < Math.max(ay, by); y++) segs.push(['v', ax, y]);
    const valid = segs.filter(([k, x, y]) => (k === 'h' ? (y >= 1 && y <= LOT_H - 1 && x >= 0 && x < W) : (x >= 1 && x <= W - 1 && y >= 0 && y < LOT_H)) && (T === 'riv' || upperWallOk(k, x, y)));
    UI.build.preview = { segs: valid, rm: T === 'riv' };
    if (!commit) return;
    UI.build.preview = null;
    if (T === 'vagg') {
      const add = valid.filter(([k, x, y]) => !wallAt(k, x, y) && !edgeHasObjectAcross(k, x, y));
      if (!add.length) return; planStart();
      for (const [k, x, y] of add) setWall(k, x, y, [1, 0]);
    } else {
      const rm = valid.filter(([k, x, y]) => wallAt(k, x, y)); if (!rm.length) return; planStart();
      for (const [k, x, y] of rm) setWall(k, x, y, 0);
    }
    sfx('click'); rebuildWorld(); planBar();
    return;
  }
  if (T === 'golv' || T === 'rivgolv') {
    const x0 = clamp(Math.floor(Math.min(a[0], b[0])), 0, W - 1), x1 = clamp(Math.floor(Math.max(a[0], b[0])), 0, W - 1), y0 = clamp(Math.floor(Math.min(a[1], b[1])), 0, LOT_H - 1), y1 = clamp(Math.floor(Math.max(a[1], b[1])), 0, LOT_H - 1);
    UI.build.preview = { rect: [x0, y0, x1, y1] };
    if (!commit) return;
    UI.build.preview = null;
    const tiles = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push([x, y]);
    if (T === 'golv') {
      const ch = tiles.filter(([x, y]) => G.lot.floor[y][x] !== UI.build.floor && floorSupported(x, y)), cost = ch.length * FLOORS[UI.build.floor].pr;
      if (!ch.length) { if (LV > 0) toast('Golv på övervåningen måste byggas ovanpå golv på våningen under.', '🏗️'); return; } planStart(); for (const [x, y] of ch) G.lot.floor[y][x] = UI.build.floor;
    } else { const rm = tiles.filter(([x, y]) => LV === 0 || !G.objs.some(o => onLv(o, LV) && objTiles(o).some(([a, b]) => a === x && b === y))); if (!rm.length) return; planStart(); for (const [x, y] of rm) G.lot.floor[y][x] = -1; }
    worldDirty = true; sfx('click'); planBar();
  }
}
// overlay för bygg/köp
R.overlayFloor = c => {
  if (UI.mode === 'live') return;
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1;
  c.beginPath();
  for (let x = 0; x <= W; x++) { const a = iso(x, 0), b = iso(x, LOT_H); c.moveTo(...a); c.lineTo(...b); }
  for (let y = 0; y <= LOT_H; y++) { const a = iso(0, y), b = iso(W, y); c.moveTo(...a); c.lineTo(...b); }
  c.stroke();
  if (UI.mode === 'buy' && R.ghost && R.ghostInfo) {
    const g = R.ghostInfo; const tiles = objTiles(g);
    for (const [x, y] of tiles) poly(c, tilePts(x, y), !g.ok ? 'rgba(226,85,63,.5)' : g.use === false ? 'rgba(242,180,63,.55)' : 'rgba(95,191,111,.45)', null);
    const D = OBJ[g.t]; if (D.use) for (const sl of D.use) for (const [x, y] of slotAccess(g, sl)) { const [sx, sy] = iso(x + .5, y + .5); c.beginPath(); c.ellipse(sx, sy, 6, 3, 0, 0, 7); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill(); }
  }
};
R.overlayWorld = c => {
  if (UI.mode !== 'build') return;
  const P = UI.build.preview;
  if (UI.mode === 'build' && P) {
    if (P.rect) { const [x0, y0, x1, y1] = P.rect; poly(c, [iso(x0, y0), iso(x1 + 1, y0), iso(x1 + 1, y1 + 1), iso(x0, y1 + 1)], 'rgba(255,255,255,.3)', '#fff', 2); }
    if (P.segs) { c.lineWidth = 5; c.strokeStyle = P.rm ? '#e2553f' : '#fff'; c.beginPath(); for (const [k, x, y] of P.segs) { const a = iso(x, y), b = k === 'h' ? iso(x + 1, y) : iso(x, y + 1); c.moveTo(...a); c.lineTo(...b); } c.stroke(); if (!P.rm && P.segs.length) { const [k, x, y] = P.segs[P.segs.length - 1]; const p = k === 'h' ? iso(x + 1, y) : iso(x, y + 1); tag(c, kr(P.segs.filter(([k2, x2, y2]) => !wallAt(k2, x2, y2)).length * 40), p[0], p[1] - 14); } }
  }
  if (UI.mode === 'build' && R.hoverW && ['dorr', 'fonster', 'tapet'].includes(UI.build.tool)) {
    const e = nearestEdge(...R.hoverW); const a = iso(e.x, e.y), b = e.kind === 'h' ? iso(e.x + 1, e.y) : iso(e.x, e.y + 1);
    c.lineWidth = 6; c.strokeStyle = 'rgba(255,209,102,.9)'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
  }
};

// ---- uppdatering ----------------------------------------------------------------------------------
async function appVersions() {
  let cur = null, latest = null;
  try { if (typeof swVersion === 'function') cur = await swVersion(); } catch (e) { tyst(e); }   // versionen som faktiskt körs
  if (!cur) try { cur = (await caches.keys()).filter(k => k.startsWith('livet2-')).sort((a, b) => parseInt(b.split('-v')[1]) - parseInt(a.split('-v')[1]))[0] || null; } catch (e) { }
  try { const t = await (await fetch('sw.js?' + Date.now(), { cache: 'no-store' })).text(); const m = t.match(/const C='([^']+)'/); latest = m && m[1]; } catch (e) { tyst(e); }
  return { cur, latest };
}
async function checkUpdate() {
  const el = $('#s-ver'); if (!el) return;
  const { cur, latest } = await appVersions(); if (!$('#s-ver')) return;
  const vn = v => v ? 'version ' + v.split('-v')[1] : 'okänd version';
  el.textContent = !latest ? `Du kör ${vn(cur)}. Kunde inte kolla efter uppdateringar just nu (ingen anslutning?).`
    : cur && cur !== latest ? `Ny ${vn(latest)} finns! Du kör ${vn(cur)}. Tryck på Uppdatera spelet.`
    : `Du kör senaste ${vn(latest)}. Du kan ändå uppdatera om något verkar konstigt.`;
  if (cur && latest && cur !== latest) $('#s-upd').classList.add('new');
}
async function updateGame() {
  const b = $('#s-upd'); if (b) { b.disabled = true; b.textContent = '⏳ Uppdaterar…'; }
  try { save(); } catch (e) { tyst(e); }
  try { if (typeof cloudPush === 'function') cloudPush(true); } catch (e) { tyst(e); }
  try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) { }
  try { for (const k of await caches.keys()) if (k.startsWith('livet2-')) await caches.delete(k); } catch (e) { }
  setTimeout(() => location.replace(location.pathname + '?v=' + Date.now()), 300);
}
if (/[?&]v=\d+/.test(location.search)) try { history.replaceState(null, '', location.pathname); } catch (e) { }
