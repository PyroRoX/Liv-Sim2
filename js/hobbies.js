/* Liv_Sim 2 – hobbyer och troféer: varje figur har en hobby som växer med entusiasm, kvarterets tävlingar ger pokaler,
   och familjen samlar prestationer i ett troféskåp. */
'use strict';

const HOBBIES = {
  mat: { n: 'Matlagning', e: '🍳', its: ['laga', 'grilla', 'las_kok'], skill: 'matlagning', trait: 'matalskare', comp: 'Kvarterets kockduell' },
  konst: { n: 'Konst', e: '🎨', its: ['mala', 'skriva', 'leka'], skill: 'kreativitet', trait: 'kreativ', comp: 'Konstutställningen på biblioteket' },
  musik: { n: 'Musik', e: '🎸', its: ['gitarr', 'piano'], skill: 'musik', trait: 'musikalisk', comp: 'Talangjakten i parken' },
  sport: { n: 'Sport', e: '🏃', its: ['trana', 'dansa', 'jogga'], skill: 'fitness', trait: 'aktiv', comp: 'Kvartersloppet' },
  spel: { n: 'Spel', e: '🎮', its: ['tvspel', 'dator_spela', 'schack'], skill: 'logik', trait: 'genialisk', comp: 'Schack- och spelturneringen' },
  bocker: { n: 'Böcker', e: '📚', its: ['las', 'skriva'], skill: 'logik', trait: 'bokmal', comp: 'Bokquizet på biblioteket' },
  natur: { n: 'Trädgård', e: '🌻', its: ['vattna'], skill: null, trait: 'prydlig', comp: 'Trädgårdstävlingen' }
};
const ENTH = [[90, 'Mästare', '🌟'], [60, 'Fantast', '💫'], [30, 'Entusiast', '✨'], [0, 'Nyfiken', '🌱']];
const enthLv = v => ENTH.find(([t]) => v >= t);

Object.assign(MOODLETS, {
  hobby: { n: 'Gör det jag älskar', v: 10, emo: 'glad', dur: 240 },
  vann_tavling: { n: 'Vann tävlingen!', v: 30, emo: 'strålande', dur: 1440 },
  pallplats: { n: 'Kom på pallen', v: 15, emo: 'glad', dur: 720 },
  forlorade: { n: 'Förlorade tävlingen', v: -8, emo: 'ledsen', dur: 360 },
  stolt: { n: 'Stolt över pokalen', v: 8, emo: 'glad', dur: 240 },
  trofe: { n: 'Familjen fick en ny trofé', v: 10, emo: 'glad', dur: 360 }
});

function hobbyOf(s) {
  if (s.role !== 'hh' || stageIdx(s) < 1) return null;
  if (!s.hobby) {
    const w = Object.entries(HOBBIES).map(([k, H]) => [k, 1 + (hasTrait(s, H.trait) ? 4 : 0) + (H.skill ? s.skills[H.skill] * .4 : 0)]);
    let r = Math.random() * w.reduce((a, x) => a + x[1], 0); s.hobby = w[0][0];
    for (const [k, v] of w) { r -= v; if (r <= 0) { s.hobby = k; break; } }
    s.hobbyE = 5;
  }
  return HOBBIES[s.hobby];
}
function enthAdd(s, v) {
  const before = enthLv(s.hobbyE || 0); s.hobbyE = clamp((s.hobbyE || 0) + v, 0, 100); const after = enthLv(s.hobbyE);
  if (after[0] > before[0]) {
    const H = HOBBIES[s.hobby]; toast(`${s.name} är nu ${after[1].toLowerCase()} inom ${H.n.toLowerCase()}! ${after[2]}`, H.e, s);
    if (typeof memory === 'function' && after[0] >= 60) memory(s, H.e, `${s.name} blev ${after[1].toLowerCase()} inom ${H.n.toLowerCase()}.`, { k: 'skill' });
  }
}
function hobbyDone(s, id) {
  const H = hobbyOf(s); if (!H || !H.its.includes(id)) return;
  s.hobbyDay = dayOf(); enthAdd(s, Math.max(1, 5 - (s.hobbyE || 0) / 30)); addMood(s, 'hobby'); needAdd(s, 'noje', 10);
  if (H.skill) gainSkill(s, H.skill, 6);
}
function hobbyOptions(s, opts) {
  const H = hobbyOf(s); if (!H || s.state !== 'here' || s.needs.noje > 75) return;
  let best = null;
  for (const o of G.objs) { const D = OBJ[o.t]; if (!D.it) continue; for (const id of D.it) if (H.its.includes(id) && itAllowed(s, id, o)) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (!best || d < best[0]) best = [d, o, id]; } }
  if (best) opts.push({ sc: wN(s.needs.noje) * 34 * (1 + (s.hobbyE || 0) / 70) / (1 + best[0] / 14), a: A.use(best[1], best[2]) });
}

// ---- pokaler -------------------------------------------------------------------------------------------
Object.assign(OBJ, { pokal: { n: 'Pokal', cat: 'dekor', pr: 0, w: 1, d: 1, b: 3, draw: 'trophy', cols: ['#e8b931', '#c0c6d0', '#c98d5a'], use: STAND_FRONT, it: ['beundra_pokal'], nobuy: 1, keep: 1 } });
Object.assign(IT, { beundra_pokal: { n: 'Beundra pokalen', e: '🏆', dur: 8, auto: 1, eff: { noje: .6 }, score: s => s.needs.noje < 55 ? 7 : 2, done: s => addMood(s, 'stolt') } });
Object.assign(DRAW, {
  trophy(B, o, D, col) {
    B.box(.22, .22, 0, .56, .56, 20, '#6b3f26', [B.rect('front', .3, .78, .7, .78, 5, 15, '#f4e1c1')]);
    B.cyl(.5, .5, 20, .07, 10, col); B.cyl(.5, .5, 30, .2, 18, col, { top: .25, cap: shade(col, -.25) });
    B.ball(.29, .5, 40, .05, col); B.ball(.71, .5, 40, .05, col);
  }
});
function placeTrophy(s, tier, label) {
  rebuildWorld();
  const p = s && s.x != null ? [Math.floor(s.x), Math.floor(s.y)] : frontDoor(), d = frontDoor(), cand = [];
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x, y) > 0) for (let r = 0; r < 4; r++) if (canPlace('pokal', x, y, r).ok && usable('pokal', x, y, r)) cand.push([Math.hypot(x - p[0], y - p[1]), x, y, r]);
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, x, y, r] of cand.slice(0, 30)) {
    if (Math.hypot(x - d[0], y - d[1]) < 2.2) continue;
    const o = addObj('pokal', x, y, r, tier, { label, who: s.name }); rebuildWorld();
    if (findPath(d[0], d[1], slotAccess(o, OBJ.pokal.use[0])) && !blocksOthers(o)) return o;
    removeObj(o); rebuildWorld();
  }
  (G.inv = G.inv || []).push({ t: 'pokal', c: tier, extra: { label, who: s.name } });
  toast('Det fanns ingen plats för pokalen – den ligger i förrådet.', '📦'); return null;
}
{
  const _om = objMenu;
  objMenu = function (o, sx, sy) { _om(o, sx, sy); if (o.t === 'pokal' && o.label) { const h = $('#pie .ph'); if (h) h.textContent = o.label; } };
}

// ---- tävlingar ---------------------------------------------------------------------------------------
Object.assign(EVENTS, {
  hobbytavling: {
    t: (s) => { const H = hobbyOf(s); return H ? H.comp : 'Tävling'; }, w: 1.3, cd: 5, big: 1,
    who: s => stageIdx(s) >= 1 && hobbyOf(s) && (s.hobbyE || 0) >= 20 && s.state === 'here',
    text: s => { const H = hobbyOf(s); return `Det är dags för ${H.comp.toLowerCase()}! Alla som gillar ${H.n.toLowerCase()} är välkomna att tävla. ${s.name} är ${enthLv(s.hobbyE)[1].toLowerCase()} – ska ${pron(s)} ställa upp?`; },
    opts: [
      { n: 'Ställ upp och tävla', hint: '100 kr', ok: () => G.money >= 100, w: s => 2 + T(s, 'ambitios') * 3 + (s.hobbyE || 0) / 30, fn: s => compete(s) },
      { n: 'Gå dit och titta', w: s => 2 + T(s, 'social'), fn: s => { needAdd(s, 'noje', 20); needAdd(s, 'socialt', 20); enthAdd(s, 3); return `${s.name} hejade på de andra och fick massor av inspiration.`; } },
      { n: 'Stanna hemma', w: s => 1 + T(s, 'lat', 'enstoring') * 2, fn: s => 'Det får bli en annan gång.' }
    ]
  }
});
function compete(s) {
  const H = hobbyOf(s); if (!H) return ''; spend(100, false);
  const score = (s.hobbyE || 0) / 100 * 5 + (H.skill ? s.skills[H.skill] * .55 : 2.5) + (hasTrait(s, H.trait) ? 1 : 0) + (s.emo === 'inspirerad' || s.emo === 'strålande' ? .6 : 0) + Math.random() * 4;
  const place = score >= 9 ? 1 : score >= 7 ? 2 : score >= 5.2 ? 3 : 0;
  G.stats.comps = (G.stats.comps || 0) + 1; enthAdd(s, 4);
  if (!place) { addMood(s, 'forlorade'); return `${s.name} kom inte på pallen den här gången. Mer träning så går det bättre!`; }
  const prize = [0, 1500, 700, 300][place], label = `${['', '1:a', '2:a', '3:e'][place]} pris – ${H.comp}, dag ${dayOf() + 1} (${s.name})`;
  earn(prize); addMood(s, place === 1 ? 'vann_tavling' : 'pallplats'); placeTrophy(s, place - 1, label);
  if (place === 1) { G.stats.wins = (G.stats.wins || 0) + 1; confetti(s); if (typeof memory === 'function') memory(s, '🥇', `${s.name} vann ${H.comp.toLowerCase()}!`, { k: 'skill' }); if (typeof chron === 'function') chron('🥇', `${s.name} vann ${H.comp.toLowerCase()}.`, 3, s.id); }
  logEv(`${s.name} kom ${['', 'etta', 'tvåa', 'trea'][place]} i ${H.comp.toLowerCase()} och vann ${kr(prize)}.`);
  return `${['', '🥇 Första pris', '🥈 Andra pris', '🥉 Tredje pris'][place]}! ${s.name} vann ${kr(prize)} och en pokal som nu står hemma.`;
}

// ---- prestationer ---------------------------------------------------------------------------------------
const anyRel = fn => Object.entries(G.rels).some(([k, r]) => { const [a, b] = k.split('|').map(Number); return (hh().some(s => s.id === a) || hh().some(s => s.id === b)) && fn(r, a, b); });
const friendsN = () => { const fr = new Set(); for (const s of hh()) for (const n of G.npcs) if ((G.rels[relKey(s.id, n.id)] || {}).f >= 35) fr.add(n.id); return fr.size; };
const ACH = [
  ['forsta_jobb', '💼', 'Första jobbet', 'Någon i familjen får ett jobb.', () => hh().some(s => s.job)],
  ['karriar', '🏆', 'Toppen av karriären', 'Nå högsta nivån i en karriär.', () => hh().some(s => s.job && s.job.lvl >= CAREERS[s.job.c].t.length - 1)],
  ['skuldfri', '🧾', 'Skuldfri', 'Betala av ett lån.', () => (G.eco && G.eco.paid) > 0],
  ['sparsam', '🐷', 'Sparsam', 'Ha 20 000 kr på sparkontot.', () => (G.eco && G.eco.save) >= 20000],
  ['rik', '💰', 'Välbärgad', 'Nå en förmögenhet på 100 000 kr.', () => typeof worth === 'function' && worth() >= 100000],
  ['miljonar', '💎', 'Miljonär', 'Nå en förmögenhet på 1 000 000 kr.', () => typeof worth === 'function' && worth() >= 1000000],
  ['skicklig', '⭐', 'Riktigt duktig', 'Nå nivå 5 i en färdighet.', () => hh().some(s => SKILLS.some(([k]) => s.skills[k] >= 5))],
  ['mastare', '🎓', 'Mästare', 'Nå nivå 10 i en färdighet.', () => hh().some(s => SKILLS.some(([k]) => s.skills[k] >= 10))],
  ['allround', '🧩', 'Mångsysslare', 'En figur med minst 5 i alla färdigheter.', () => hh().some(s => SKILLS.every(([k]) => s.skills[k] >= 5))],
  ['bastis', '🤝', 'Bästa vänner', 'Få en bästa vän.', () => anyRel(r => r.f >= 70 && !r.st)],
  ['popular', '🌟', 'Populär', 'Ha 8 vänner i kvarteret.', () => friendsN() >= 8],
  ['fiende', '😤', 'Ärkefiende', 'Bli riktiga fiender med någon.', () => anyRel(r => r.f <= -40)],
  ['karlek', '💞', 'Kärlek', 'Bli ihop med någon.', () => anyRel(r => ['partner', 'forlovad', 'gift'].includes(r.st))],
  ['gift', '💒', 'Ja, jag vill!', 'Gifta sig.', () => anyRel(r => r.st === 'gift')],
  ['foralder', '🍼', 'Föräldrar', 'Få ett barn.', () => (G.stats.c && G.stats.c.babies) > 0],
  ['storfamilj', '👨‍👩‍👧‍👦', 'Storfamilj', 'Vara sex personer i hushållet.', () => hh().length >= 6],
  ['student', '🎓', 'Studenten', 'Ta studenten.', () => (G.mem || []).some(m => m.e === '🎓')],
  ['tregen', '🌳', 'Tre generationer', 'Nå tredje generationen i släktträdet.', () => (G.legacy && G.legacy.maxGen) >= 3],
  ['festfixare', '🎉', 'Festfixare', 'Ha en fest som får tre stjärnor.', () => (G.stats.party3 || 0) >= 1],
  ['resenar', '🧳', 'Resenär', 'Åka på tre olika resmål.', () => (G.stats.dests || []).length >= 3],
  ['varldsresenar', '🌍', 'Världsresenär', 'Besöka alla resmål.', () => (G.stats.dests || []).length >= Object.keys(DEST).length],
  ['djurvan', '🐾', 'Djurvän', 'Skaffa ett husdjur.', () => (G.pets || []).length >= 1],
  ['flytt', '🚚', 'Nytt hem', 'Flytta till ett nytt hus.', () => !!G.home],
  ['herrgard', '🏰', 'Herrgårdsägare', 'Bo i herrgården.', () => G.home === 'herrgard'],
  ['lyx', '👑', 'Lyxliv', 'Äga en möbel i lyxklass.', () => G.objs.some(o => (OBJ[o.t].lv || 1) >= 4)],
  ['inredare', '🛋️', 'Inredare', 'Ha ett hem värt 60 000 kr.', () => lotValue() >= 60000],
  ['gron', '🪴', 'Grön tumme', 'Ha tio växter hemma.', () => G.objs.filter(o => OBJ[o.t].plant).length >= 10],
  ['kock', '🍲', 'Husets kock', 'Laga 50 måltider.', () => (G.stats.c && G.stats.c.meal) >= 50],
  ['hobby', '💫', 'Fantast', 'Bli fantast inom en hobby.', () => hh().some(s => (s.hobbyE || 0) >= 60)],
  ['hobbymastare', '🌟', 'Hobbymästare', 'Bli mästare inom en hobby.', () => hh().some(s => (s.hobbyE || 0) >= 90)],
  ['pokal', '🥇', 'Vinnare', 'Vinna en tävling.', () => (G.stats.wins || 0) >= 1],
  ['trofeskap', '🏆', 'Troféskåp', 'Samla fem pokaler.', () => G.objs.filter(o => o.t === 'pokal').length + (G.inv || []).filter(e => e.t === 'pokal').length >= 5],
  ['minnen', '📸', 'Minnessamlare', 'Samla 25 minnen.', () => (G.mem || []).length >= 25],
  ['grannar', '🏘️', 'Kvarterets kändis', 'Känna alla grannar.', () => { const s0 = hh(); return G.npcs.filter(n => n.stage !== 'bebis').every(n => s0.some(s => (G.rels[relKey(s.id, n.id)] || {}).met)); }]
];
function achCheck(quiet) {
  if (!G.ach) { G.ach = {}; quiet = true; }
  for (const [id, e, n] of ACH) {
    if (G.ach[id]) continue;
    let ok = false; try { ok = ACH.find(a => a[0] === id)[4](); } catch (er) { ok = false; }
    if (!ok) continue;
    G.ach[id] = G.t;
    if (quiet) continue;
    toast(`🏆 Ny trofé: ${n}!`, e); sfx('wish'); logEv(`Familjen fick trofén "${n}".`);
    for (const s of hh()) addMood(s, 'trofe');
    const s = hh().find(present); if (s) confetti(s);
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt(); if (Math.floor(G.t) % 60 === 30) achCheck(); };
  const _emit = emit;
  emit = function (s, ev, data = {}) { _emit(s, ev, data); if (s && s.role === 'hh' && ev === 'it' && data.id) hobbyDone(s, data.id); };
  const _nd = newDay;
  newDay = function () { const last = G.lastDay; _nd(); if (G.lastDay === last) return; for (const s of hh()) if (s.hobby && s.hobbyDay !== dayOf() - 1 && s.hobbyDay !== dayOf()) s.hobbyE = Math.max(0, (s.hobbyE || 0) - 1); };
  const _th = travelHome;
  travelHome = function (s, d) { _th(s, d); if (d && d.dest) { G.stats.dests = G.stats.dests || []; if (!G.stats.dests.includes(d.dest)) G.stats.dests.push(d.dest); } };
  const _jog = TRIPS.jogga.home;
  TRIPS.jogga.home = function (s, d) { _jog(s, d); hobbyDone(s, 'jogga'); };
  // hobby i färdighetsfliken
  const _tab = tabHtml;
  tabHtml = function (s) {
    let h = _tab(s);
    if (UI.tab === 'skills' && s.role === 'hh') {
      const H = hobbyOf(s);
      if (H) { const L = enthLv(s.hobbyE || 0); h = `<div class="hobby"><div><b>${H.e} Hobby: ${H.n}</b><small>${L[2]} ${L[1]} · entusiasm ${Math.round(s.hobbyE || 0)}/100</small>${bar(s.hobbyE || 0, '#a05bd6')}</div><button id="hchg">Byt hobby</button></div>` + h; }
    }
    return h;
  };
  const _wire = wireTab;
  wireTab = function (s) {
    _wire(s); const b = $('#hchg'); if (!b) return;
    b.onclick = () => {
      modal(`<h2>Välj hobby för ${esc(s.name)}</h2><p class="sub">Entusiasmen börjar om om man byter.</p><div class="hpick">${Object.entries(HOBBIES).map(([k, H]) => `<button data-h="${k}" class="${s.hobby === k ? 'on' : ''}"><span>${H.e}</span><b>${H.n}</b><small>${H.its.map(id => IT[id] ? IT[id].n : TRIPS[id] ? TRIPS[id].n : id).join(', ')}</small></button>`).join('')}</div><div class="row end"><button id="ok">Avbryt</button></div>`);
      $('#ok').onclick = closeModal;
      $$('[data-h]').forEach(x => x.onclick = () => { if (s.hobby !== x.dataset.h) { s.hobby = x.dataset.h; s.hobbyE = 5; toast(`${s.name}s nya hobby är ${HOBBIES[s.hobby].n.toLowerCase()}!`, HOBBIES[s.hobby].e, s); } closeModal(); panel(true); });
    };
  };
}

// ---- troféskåpet ---------------------------------------------------------------------------------------
function trophyModal(tab) {
  UI.trTab = tab || UI.trTab || 'ach'; achCheck(true);
  const got = ACH.filter(a => G.ach[a[0]]).length;
  let body;
  if (UI.trTab === 'ach') {
    body = `<p class="sub">${got} av ${ACH.length} troféer</p><div class="achs">${ACH.map(([id, e, n, d]) => { const t = G.ach[id]; return `<div class="ach ${t ? 'got' : ''}"><span>${t ? e : '🔒'}</span><b>${n}</b><small>${d}${t ? `<br>Dag ${dayOf(t) + 1}` : ''}</small></div>`; }).join('')}</div>`;
  } else {
    const cups = [...G.objs.filter(o => o.t === 'pokal'), ...(G.inv || []).filter(e => e.t === 'pokal').map(e => ({ c: e.c, ...e.extra }))];
    body = `<div class="hobl">${hh().filter(s => hobbyOf(s)).map(s => { const H = hobbyOf(s), L = enthLv(s.hobbyE || 0); return `<div><span class="rp" data-pid="${s.id}"></span><div><b>${esc(s.name)}</b><small>${H.e} ${H.n} · ${L[2]} ${L[1]}</small>${bar(s.hobbyE || 0, '#a05bd6')}</div></div>`; }).join('') || '<p class="sub">Bebisar har inga hobbyer än.</p>'}</div>
      <h3>Pokaler (${cups.length})</h3>${cups.length ? `<div class="cups">${cups.map(c => `<div><span>${['🥇', '🥈', '🥉'][c.c || 0]}</span><small>${esc(c.label || 'Pokal')}</small></div>`).join('')}</div>` : '<p class="sub">Inga pokaler än. Kvarteret håller tävlingar för den som är entusiast inom sin hobby.</p>'}`;
  }
  modal(`<h2>🏆 Troféer och hobbyer</h2><div class="chips tabs"><button data-t="ach" class="${UI.trTab === 'ach' ? 'on' : ''}">🏆 Troféer</button><button data-t="hob" class="${UI.trTab === 'hob' ? 'on' : ''}">🎨 Hobbyer och pokaler</button></div><div class="calbody">${body}</div><div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $$('.hobl .rp').forEach(el => { const o = simById(+el.dataset.pid); if (o) el.appendChild(portrait(o, 40)); });
  $('#ok').onclick = closeModal; $$('[data-t]').forEach(b => b.onclick = () => trophyModal(b.dataset.t));
}
