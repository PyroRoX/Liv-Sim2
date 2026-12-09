/* Liv_Sim 2 – livsmål: varje tonåring och vuxen har ett livsmål i fyra steg med tre delmål var.
   Delmål ger lite humör, ett klart steg ger lyckopoäng och ett stort lyft, och den som når hela
   vägen får ett minne, en rad i släktkrönikan, en notis i Lokalbladet och en bestående glädje. */
'use strict';

// ---- hjälpare för att mäta hur det går ----------------------------------------------------------------------
const lmCnt = (s, k) => (s.lmc && s.lmc[k]) || 0;
const lmKids = s => typeof legacy === 'function' ? Object.values(legacy().tree).filter(k => (k.parents || []).includes(s.id)).length : 0;
const lmGrand = s => { if (typeof legacy !== 'function') return 0; const T = legacy().tree, kids = Object.entries(T).filter(([, k]) => (k.parents || []).includes(s.id)).map(([id]) => +id); return Object.values(T).filter(k => (k.parents || []).some(p => kids.includes(p))).length; };
const lmMarried = s => { const id = typeof spouseOf === 'function' ? spouseOf(s) : null; return id != null && rel(s, id).st === 'gift' ? 1 : 0; };
const lmPartner = s => typeof partnersOf === 'function' && partnersOf(s).length ? 1 : 0;
function lmRels(s) { const id = String(s.id); return Object.entries(G.rels || {}).filter(([k]) => k.split('|').includes(id)).map(([, r]) => r); }
const lmFriends = (s, f = 50) => lmRels(s).filter(r => r.f >= f && r.st !== 'familj').length;
const lmMet = s => lmRels(s).filter(r => r.met).length;
const lmSkills = (s, lv) => SKILLS.filter(([k]) => (s.skills[k] || 0) >= lv).length;
const lmJobLv = s => Math.max(s.job ? s.job.lvl : -1, s.topLvl != null ? s.topLvl : -1);
const lmJobN = s => Math.max(0, lmJobLv(s));
const lmJobSk = s => s.job ? Math.min(...CAREERS[s.job.c].sk.map(k => s.skills[k] || 0)) : 0;
const lmRep = () => typeof spar === 'function' ? spar().rep : 0;
const lmKidGrade = s => { const ids = typeof legacy === 'function' ? Object.entries(legacy().tree).filter(([, k]) => (k.parents || []).includes(s.id)).map(([id]) => +id) : []; return G.sims.some(o => ids.includes(o.id) && o.school && o.school.perf >= 75) ? 1 : 0; };

// [emoji, text, nuvarande värde, mål]
const N = (e, t, f, need) => ({ e, t, f, need });
const LM = {
  familj: [
    ['Kärleken', [N('💕', 'Hitta en partner', lmPartner, 1), N('🤗', 'Krama någon', s => lmCnt(s, 'social:kram'), 3), N('🍲', 'Laga mat åt hela familjen', s => lmCnt(s, 'groupmeal'), 1)]],
    ['Ett eget hem', [N('💒', 'Gifta sig', lmMarried, 1), N('👶', 'Få ett barn', lmKids, 1), N('📚', 'Läsa sagor för barnen', s => lmCnt(s, 'social:saga'), 3)]],
    ['Familjeliv', [N('👨‍👩‍👧‍👦', 'Ha två barn', lmKids, 2), N('🍽️', 'Familjemiddagar', s => lmCnt(s, 'groupmeal'), 8), N('🎒', 'Ett barn med betyget B i skolan', lmKidGrade, 1)]],
    ['Släktträdet', [N('👵', 'Få ett barnbarn', lmGrand, 1), N('🧸', 'Ha tre barn', lmKids, 3), N('🏡', 'Fem personer i hushållet', () => hh().length, 5)]]
  ],
  rikedom: [
    ['Första lönen', [N('💼', 'Skaffa ett jobb', s => s.job ? 1 : 0, 1), N('💰', 'Ha 15 000 kr', () => G.money, 15000), N('💵', 'Sälja något man gjort', s => lmCnt(s, 'sell'), 1)]],
    ['Sparbössan', [N('💰', 'Ha 40 000 kr', () => G.money, 40000), N('📈', 'Bli befordrad', s => lmCnt(s, 'promo'), 2), N('🛍️', 'Köpa saker till hemmet', s => lmCnt(s, 'buy'), 8)]],
    ['Välbärgad', [N('💰', 'Ha 90 000 kr', () => G.money, 90000), N('🏢', 'Nå nivå 4 i karriären', s => lmJobLv(s) + 1, 4), N('✨', 'Äga en lyxmöbel', () => G.objs.some(o => lvOf(o.t) >= 4) ? 1 : 0, 1)]],
    ['Förmögen', [N('💰', 'Ha 200 000 kr', () => G.money, 200000), N('🚗', 'Äga en egen bil', () => G.ford && G.ford.car ? 1 : 0, 1), N('🏆', 'Nå toppen av en karriär', s => lmJobLv(s) + 1, 6)]]
  ],
  karriar: [
    ['Första jobbet', [N('💼', 'Skaffa ett jobb', s => s.job ? 1 : 0, 1), N('📈', 'Bli befordrad', lmJobN, 1), N('⭐', 'Jobbets färdigheter på nivå 3', lmJobSk, 3)]],
    ['På väg uppåt', [N('🏢', 'Nå nivå 3 i karriären', s => lmJobLv(s) + 1, 3), N('🔥', 'Prestation över 80 på jobbet', s => s.job && s.job.perf >= 80 ? 1 : 0, 1), N('⭐', 'Jobbets färdigheter på nivå 5', lmJobSk, 5)]],
    ['Chef', [N('🏢', 'Nå nivå 5 i karriären', s => lmJobLv(s) + 1, 5), N('⭐', 'Jobbets färdigheter på nivå 7', lmJobSk, 7), N('🏘️', 'Gott rykte i stan', lmRep, 10)]],
    ['Toppen', [N('🏆', 'Nå toppen av karriären', s => lmJobLv(s) + 1, 6), N('⭐', 'Jobbets färdigheter på nivå 9', lmJobSk, 9), N('💰', 'Ha 100 000 kr', () => G.money, 100000)]]
  ],
  kunskap: [
    ['Nyfiken', [N('⭐', 'En färdighet på nivå 3', s => lmSkills(s, 3), 1), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 3), N('♟️', 'Spela schack', s => lmCnt(s, 'it:schack'), 1)]],
    ['Läshuvud', [N('⭐', 'Två färdigheter på nivå 5', s => lmSkills(s, 5), 2), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 10), N('🎓', 'Bli bättre på något', s => lmCnt(s, 'skill'), 10)]],
    ['Expert', [N('⭐', 'Tre färdigheter på nivå 7', s => lmSkills(s, 7), 3), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 25), N('🧠', 'Logik på nivå 6', s => s.skills.logik || 0, 6)]],
    ['Mästare', [N('🏅', 'En färdighet på nivå 10', s => lmSkills(s, 10), 1), N('⭐', 'Fyra färdigheter på nivå 8', s => lmSkills(s, 8), 4), N('📖', 'Läsa böcker', s => lmCnt(s, 'it:las'), 50)]]
  ],
  social: [
    ['Nya ansikten', [N('👋', 'Lära känna folk', lmMet, 5), N('🤝', 'Skaffa en vän', s => lmFriends(s), 1), N('😂', 'Skämta med någon', s => lmCnt(s, 'social:skamta'), 5)]],
    ['Vänkretsen', [N('🤝', 'Ha tre vänner', s => lmFriends(s), 3), N('🏠', 'Bjuda hem någon', s => lmCnt(s, 'invite'), 3), N('😎', 'Charm på nivå 3', s => s.skills.charm || 0, 3)]],
    ['Omtyckt', [N('🤝', 'Ha sex vänner', s => lmFriends(s), 6), N('💛', 'Få en bästa vän', s => lmFriends(s, 90), 1), N('😎', 'Charm på nivå 6', s => s.skills.charm || 0, 6)]],
    ['Stadens favorit', [N('🤝', 'Ha tio vänner', s => lmFriends(s), 10), N('🏘️', 'Familjen har gott rykte', lmRep, 20), N('😎', 'Charm på nivå 9', s => s.skills.charm || 0, 9)]]
  ],
  kreativ: [
    ['Första penseldraget', [N('🎨', 'Måla tavlor', s => lmCnt(s, 'it:mala'), 3), N('🎸', 'Spela musik', s => lmCnt(s, 'it:gitarr'), 3), N('🖌️', 'Kreativitet på nivå 3', s => s.skills.kreativitet || 0, 3)]],
    ['Konstnär', [N('💵', 'Sälja konst', s => lmCnt(s, 'sell'), 3), N('🖌️', 'Kreativitet på nivå 5', s => s.skills.kreativitet || 0, 5), N('🎨', 'Måla tavlor', s => lmCnt(s, 'it:mala'), 10)]],
    ['Erkänd', [N('💵', 'Sälja konst', s => lmCnt(s, 'sell'), 10), N('🖌️', 'Kreativitet på nivå 7', s => s.skills.kreativitet || 0, 7), N('🎵', 'Musik på nivå 5', s => s.skills.musik || 0, 5)]],
    ['Mästerverk', [N('🏅', 'Kreativitet på nivå 10', s => s.skills.kreativitet || 0, 10), N('💵', 'Sälja konst', s => lmCnt(s, 'sell'), 25), N('📕', 'Skriva klart en roman', s => s.novel >= 100 || (G.royalty || []).some(r => r.who === s.name) ? 1 : 0, 1)]]
  ]
};
const LM_LP = [300, 700, 1200, 2500];
Object.assign(MOODLETS, {
  delmal: { n: 'Kom närmare livsmålet', v: 8, emo: 'glad', dur: 360 },
  livsmal_steg: { n: 'Ett steg närmare drömmen', v: 20, emo: 'strålande', dur: 1440 },
  livsmal_klart: { n: 'Har uppnått sitt livsmål', v: 10, emo: 'glad', dur: 1e9 }
});
// livsmålen gäller från tonåren
const lmOk = s => s && s.role === 'hh' && ['tonaring', 'ung', 'vuxen', 'aldre'].includes(s.stage) && LM[s.asp];
function lmState(s) {
  if (!s.lm || s.lm.asp !== s.asp) s.lm = { asp: s.asp, tier: 0, got: {}, done: (s.lm && s.lm.done) || [] };
  return s.lm;
}

// ---- räkna händelser ----------------------------------------------------------------------------------------
{
  const _em = emit;
  emit = function (s, ev, data = {}) {
    _em.apply(this, arguments);
    if (!s || s.role !== 'hh') return;
    const c = s.lmc || (s.lmc = {}); c[ev] = (c[ev] || 0) + 1;
    if (data.id) { const k = ev + ':' + data.id; c[k] = (c[k] || 0) + 1; }
  };
}

// ---- kolla framstegen var tionde minut ----------------------------------------------------------------------
function lmCheck(s) {
  if (!lmOk(s)) return;
  const L = lmState(s), T = LM[s.asp][L.tier]; if (!T) return;
  T[1].forEach((g, i) => {
    const k = L.tier + '_' + i; if (L.got[k]) return;
    if (g.f(s) >= g.need) { L.got[k] = 1; addMood(s, 'delmal'); toast(`🎯 ${s.name}: ${g.e} ${g.t} – klart!`, '🎯', s); }
  });
  if (!T[1].every((g, i) => L.got[L.tier + '_' + i])) return;
  // steget är klart
  const A0 = ASPIRATIONS[s.asp], lp = LM_LP[L.tier];
  s.lp += lp; addMood(s, 'livsmal_steg'); sfx('wish'); if (present(s)) confetti(s);
  L.tier++;
  if (L.tier >= LM[s.asp].length) {
    if (!L.done.includes(s.asp)) L.done.push(s.asp);
    addMood(s, 'livsmal_klart');
    toast(`🏅 ${s.name} har uppnått sitt livsmål: ${A0.e} ${A0.n}! +${lp} lyckopoäng`, '🏅', s);
    if (typeof memory === 'function') memory([s], '🏅', `{n} uppnådde sitt livsmål: ${A0.n}.`, { k: 'ovrigt', snap: present(s) ? undefined : false });
    if (typeof chron === 'function') chron('🏅', `${s.name} uppnådde sitt livsmål: ${A0.n}.`, 20, s.id);
    if (typeof news === 'function') news('🏅', `${s.name} ${s.sur} har nått sitt stora livsmål ”${A0.n}” efter ett helt liv av strävan. Grattis!`, 'familj');
    notify(`${s.name} har uppnått sitt livsmål: ${A0.n}!`);
    if (!QUIET) setTimeout(() => lmPick(s, true), 600);
  } else {
    toast(`🎯 ${s.name} klarade steg ${L.tier} av 4 i sitt livsmål: ${LM[s.asp][L.tier - 1][0]}! +${lp} lyckopoäng`, A0.e, s);
    if (L.tier === 2 && typeof memory === 'function') memory([s], A0.e, `{n} kom halvvägs mot sitt livsmål: ${A0.n}.`, { k: 'ovrigt', snap: false, quiet: true });
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    if (G && Math.floor(G.t) % 10 === 0) for (const s of hh()) { try { lmCheck(s); } catch (e) { console.warn(e); } }
  };
}

// ---- välja och byta livsmål ---------------------------------------------------------------------------------
function lmPick(s, after) {
  const L = lmState(s);
  modal(`<h2>${after ? '🏅 Vad händer nu?' : '🎯 Byt livsmål'}</h2>
    <p>${after ? `${esc(s.name)} har nått sitt livsmål. Välj ett nytt att sträva efter:` : `Vilket livsmål ska ${esc(s.name)} sträva efter? Framstegen i det nuvarande målet börjar om.`}</p>
    <div class="lm-pick">${Object.entries(ASPIRATIONS).map(([k, A0]) => `<button data-lm="${k}" class="${k === s.asp ? 'on' : ''}"><b>${A0.e} ${A0.n}</b>${L.done.includes(k) ? ' 🏅' : ''}<small>${esc(A0.d)}</small></button>`).join('')}</div>
    <div class="row"><button id="ok" class="ghost">${after ? 'Behåll som det är' : 'Avbryt'}</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-lm]').forEach(b => b.onclick = () => {
    const k = b.dataset.lm; if (k !== s.asp || after) { s.asp = k; s.lm = { asp: k, tier: 0, got: {}, done: L.done }; if (s.wishes) refillWishes(s); }
    closeModal(); panel(true); toast(`${s.name} har ett nytt livsmål: ${ASPIRATIONS[k].e} ${ASPIRATIONS[k].n}.`, ASPIRATIONS[k].e, s);
  });
}

// ---- panelen ------------------------------------------------------------------------------------------------
{
  const i = TABS.findIndex(t => t[0] === 'onsk'); if (i >= 0) TABS[i] = ['onsk', 'Mål', '🎯'];
}
function lmHtml(s) {
  const A0 = ASPIRATIONS[s.asp];
  if (!lmOk(s)) return `<div class="lm"><p class="sub">🎯 ${esc(s.name)} får ett livsmål i tonåren${A0 ? ` (just nu drömmer ${esc(s.name)} om ${A0.e} ${A0.n.toLowerCase()})` : ''}.</p></div>`;
  const L = lmState(s), tiers = LM[s.asp], T = tiers[L.tier];
  const dots = tiers.map((t, i) => `<span class="${i < L.tier ? 'ok' : i === L.tier ? 'now' : ''}" title="${esc(t[0])}"></span>`).join('');
  const goals = T ? T[1].map((g, i) => {
    const cur = Math.min(g.need, Math.max(0, Math.floor(g.f(s)))), ok = L.got[L.tier + '_' + i] || cur >= g.need;
    const prog = g.need > 1 ? `<small>${g.need >= 1000 ? kr(cur) + ' / ' + kr(g.need) : cur + ' / ' + g.need}</small>` : '';
    return `<div class="lm-g ${ok ? 'ok' : ''}"><span>${ok ? '✅' : g.e}</span><b>${g.t}</b>${ok ? '' : prog}${!ok && g.need > 1 ? bar(cur / g.need * 100, '#5b6cff') : ''}</div>`;
  }).join('') : `<p>🏅 Livsmålet är uppnått!</p>`;
  return `<div class="lm"><p><b>${A0.e} ${A0.n}</b> <span class="sub">· ${T ? `steg ${L.tier + 1} av 4: ${T[0]}` : 'klart'}</span></p>
    <div class="lm-dots">${dots}</div>${goals}
    <p class="sub">${T ? `Klarar ${esc(s.name)} steget blir det +${LM_LP[L.tier]} lyckopoäng.` : ''}${L.done.length ? ` Uppnådda livsmål: ${L.done.map(k => ASPIRATIONS[k].e).join(' ')}` : ''}</p>
    <div class="row"><button id="lmchange" class="ghost">${T ? 'Byt livsmål' : 'Välj nytt livsmål'}</button></div></div>`;
}
{
  const _th = tabHtml;
  tabHtml = function (s) {
    const h = _th.apply(this, arguments);
    if (UI.tab !== 'onsk' || s.stage === 'bebis') return h;
    return lmHtml(s) + '<h4 class="lm-h">🌠 Önskningar</h4>' + h.replace(/<p class="sub">Livsmål:[^<]*<\/p>$/, '');
  };
  const _wt = wireTab;
  wireTab = function (s) { _wt.apply(this, arguments); const b = $('#lmchange'); if (b) b.onclick = () => lmPick(s, !LM[s.asp][lmState(s).tier]); };
}
