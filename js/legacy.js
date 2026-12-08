/* Liv_Sim 2 – arv och generationer: släktträd, släktkrönika, ärvda talanger, arvegods,
   testamente och arvtagare som tar över när en generation är borta. */
'use strict';

// ---- data -----------------------------------------------------------------------------------
const HEIRLOOMS = {
  matlagning: ['receptbok', '📖', 'receptbok'], fitness: ['pokal', '🏆', 'pokal'], logik: ['schack', '♟️', 'schackpjäs'],
  kreativitet: ['pensel', '🎨', 'penselask'], charm: ['fickur', '⏱️', 'fickur'], musik: ['speldosa', '🎼', 'speldosa'], none: ['album', '📷', 'fotoalbum']
};
Object.assign(OBJ, {
  arvegods: { n: 'Arvegods', cat: 'dekor', pr: 0, w: 1, d: 1, b: 3, draw: 'heirloom', cols: ['#c98d5a', '#8a5a3a', '#f4f1ea'], use: STAND_FRONT, it: ['minnas_arv'], nobuy: 1, keep: 1 }
});
Object.assign(IT, {
  minnas_arv: { n: 'Minnas', e: '🕊️', dur: 15, auto: 1, score: (s, o) => 7 + (s.needs.noje < 50 ? 5 : 0) + (o.sk && s.skills[o.sk] < 10 ? 4 : 0),
    done: (s, o) => { if (o.sk && o.sk !== 'none') gainSkill(s, o.sk, 35); else s.needs.socialt = clamp(s.needs.socialt + 15, 0, 100); addMood(s, 'arv_minne'); } }
});
Object.assign(MOODLETS, {
  arv_minne: { n: 'Fina minnen', v: 12, emo: 'glad', dur: 360 },
  brev: { n: 'Läste ett brev från förr', v: 20, emo: 'glad', dur: 1440 },
  arvtagare: { n: 'Ett nytt kapitel', v: 15, emo: 'strålande', dur: 1440 },
  ny_generation: { n: 'En ny generation!', v: 18, emo: 'strålande', dur: 1440 }
});

// ---- släktregistret ---------------------------------------------------------------------------
function legacy() {
  if (!G.legacy) G.legacy = { tree: {}, chron: [], pts: 0, fund: 0, maxGen: 1, fresh: 1 };
  return G.legacy;
}
function spouseOf(s) { const id = partnersOf(s).find(i => { const r = G.rels[relKey(s.id, i)]; return r && r.st === 'gift'; }) ?? partnersOf(s)[0]; return id; }
function genOf(s) {
  const L = legacy(), e = L.tree[s.id];
  if (e && e.gen) return e.gen;
  const ps = (s.parents || []).map(id => L.tree[id]).filter(Boolean);
  if (ps.length) return Math.max(...ps.map(p => p.gen || 1)) + 1;
  const sp = spouseOf(s); if (sp != null && L.tree[sp]) return L.tree[sp].gen || 1;
  // barn till någon i registret som inte har gen än
  const kids = Object.values(L.tree).filter(k => (k.parents || []).includes(s.id) && k.gen); if (kids.length) return Math.max(1, Math.min(...kids.map(k => k.gen)) - 1);
  return 1;
}
function treeSync(silent) {
  if (!G) return; const L = legacy();
  if (L.fresh) { silent = true; delete L.fresh; }
  // föräldrar först så att generationerna räknas rätt
  const list = [...hh()].sort((a, b) => stageIdx(b) - stageIdx(a));
  for (const s of list) {
    const e = L.tree[s.id] || (L.tree[s.id] = { id: s.id, born: dayOf(), gen: 0 });
    Object.assign(e, { name: s.name, sur: s.sur, g: s.g, look: JSON.parse(JSON.stringify(s.look)), stage: s.stage, parents: [...(s.parents || [])], traits: [...s.traits], talent: s.talent || null, kin: s.kin || e.kin || null });
    const sp = spouseOf(s); e.spouse = sp ?? e.spouse ?? null;
    if (!e.gen) e.gen = genOf(s);
    if (sp != null && !L.tree[sp]) { const o = simById(sp); if (o && o.role === 'hh') { /* registreras i nästa varv */ } }
  }
  const mg = Math.max(1, ...Object.values(L.tree).map(e => e.gen || 1));
  if (mg > L.maxGen) { L.maxGen = mg; if (mg > 1 && !silent) { chron('🌱', `Släkten ${G.name} är nu inne på generation ${mg}.`, 20); for (const s of hh()) addMood(s, 'ny_generation'); toast(`En ny generation! Släkten ${G.name} är nu inne på generation ${mg}.`, '🌳'); } }
}
function chron(e, text, pts = 5, sid) {
  const L = legacy(); L.chron.unshift({ t: G.t, e, m: text, gen: L.maxGen, sid }); if (L.chron.length > 200) L.chron.length = 200;
  L.pts += pts;
}
function bestSkill(s) { let k = null, v = 0; for (const [sk] of SKILLS) if ((s.skills[sk] || 0) > v) { v = s.skills[sk]; k = sk; } return [k, v]; }
function epitaph(s) {
  const L = legacy(), e = L.tree[s.id] || {}, bits = [];
  const [k, v] = bestSkill(s);
  if (k && v >= 3) bits.push(`${SKILLS.find(x => x[0] === k)[1]} nivå ${v}`);
  if (s.job) bits.push(CAREERS[s.job.c].t[s.job.lvl]); else if (e.lastJob) bits.push(e.lastJob);
  const kids = Object.values(L.tree).filter(k2 => (k2.parents || []).includes(s.id)).length; if (kids) bits.push(kids === 1 ? 'ett barn' : `${kids} barn`);
  if (s.novel >= 100 || (G.royalty || []).length) bits.push('författare');
  return bits.join(' · ');
}

// ---- livets händelser ---------------------------------------------------------------------------
function legacyBirth(b) {
  const ps = (b.parents || []).map(simById).filter(Boolean);
  let best = null, bv = 2;
  for (const p of ps) { const [k, v] = bestSkill(p); if (k && v > bv) { bv = v; best = [p, k]; } }
  if (best) { b.talent = best[1]; b.talentFrom = best[0].name; }
  treeSync();
  const L = legacy(), e = L.tree[b.id];
  chron('👶', `{n} föddes${ps.length ? ' – barn till ' + ps.map(p => p.name).join(' och ') : ''}.`, 10, b.id);
  if (e && e.gen > 1 && ps.some(p => (p.parents || []).length)) {
    const gp = ps.flatMap(p => p.parents || []).map(id => L.tree[id]).filter(Boolean);
    if (gp.length) toast(`${gp.map(g => g.name).join(' och ')} har fått ett barnbarn!`, '👵');
  }
}
function legacyDeath(s) {
  treeSync();
  const L = legacy(), e = L.tree[s.id];
  if (e) { e.died = dayOf(); e.stage = s.stage; e.epi = epitaph(s); e.days = Math.max(1, e.died - (e.born || 0)); }
  chron('🕊️', `${s.name} ${s.sur} somnade in${e && e.epi ? ' – ' + e.epi : ''}.`, 10);
  // brev till familjen
  if (s.letter) { for (const o of hh()) if (o !== s) addMood(o, 'brev'); toast(`Familjen läste brevet som ${s.name} skrev. Det kändes som en sista kram.`, '💌'); logEv(`Familjen läste ${s.name}s brev.`); }
  // arvegods
  const [k, v] = bestSkill(s), H = HEIRLOOMS[k && v >= 4 ? k : 'none'];
  const fam = hh().filter(o => o !== s);
  if (fam.length && G.objs.filter(o => o.t === 'arvegods').length < 6) {
    const o = placeHeirloom(s, fam[0]);
    if (o) { o.who = s.name; o.sk = k && v >= 4 ? k : 'none'; o.item = H[0]; o.ico = H[1]; o.label = `${s.name}s ${H[2]}`; worldDirty = true;
      toast(`${s.name} lämnade efter sig ${['album', 'fickur'].includes(H[0]) ? 'sitt' : 'sin'} ${H[2]}. ${['album', 'fickur'].includes(H[0]) ? 'Det' : 'Den'} står nu framme som arvegods.`, H[1]); }
  }
  // arvtagare: den närmaste i släkten får arvsfonden när ingen är kvar
}
function placeHeirloom(s, who) { // en plats inomhus som går att nå och inte står i vägen för dörrar
  rebuildWorld();
  const door = frontDoor(), doors = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const h = wallAt('h', x, y), v = wallAt('v', x, y); if ((h && h[0] === 2) || (v && v[0] === 2)) doors.push([x, y]); }
  const near = (x, y) => Math.hypot(x - door[0], y - door[1]) < 2.2 || doors.some(([dx, dy]) => Math.abs(dx - x) <= 1 && Math.abs(dy - y) <= 1);
  const cand = [];
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (roomAt(x, y) > 0 && !near(x, y)) for (let r = 0; r < 4; r++) if (canPlace('arvegods', x, y, r).ok && usable('arvegods', x, y, r)) cand.push([Math.hypot(x - s.x, y - s.y) + wallsBehind('arvegods', x, y, r) * -1.5, x, y, r]);
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, x, y, r] of cand.slice(0, 40)) {
    const tmp = { t: 'arvegods', x, y, r }, acc = slotAccess(tmp, OBJ.arvegods.use[0]);
    const o = addObj('arvegods', x, y, r); rebuildWorld();
    const ok = (!who || findPath(who.x, who.y, acc)) && findPath(door[0], door[1], [[Math.floor(s.x), Math.floor(s.y)], ...acc]);
    if (ok && !blocksOthers(o)) { if (typeof shoveSims === 'function') shoveSims(o); return o; }
    removeObj(o); rebuildWorld();
  }
  return null;
}
function legacyGrowUp(s, was) {
  treeSync();
  if (s.stage === 'ung' && was === 'tonaring') {
    chron('🎓', `${s.name} tog studenten.`, 8);
    const L = legacy();
    if (L.fund > 0) { const v = Math.min(L.fund, 5000); L.fund -= v; earn(v); toast(`${s.name} fick ${kr(v)} i startkapital ur släktens arvsfond!`, '💰', s); logEv(`${s.name} fick ${kr(v)} ur arvsfonden.`); }
  }
  if (s.stage === 'barn' && was === 'bebis') {
    // ärva en egenskap från en förälder
    const ps = (s.parents || []).map(id => simById(id) || legacy().tree[id]).filter(Boolean);
    const pool = ps.flatMap(p => p.traits || []).filter(t => TRAITS[t] && !s.traits.includes(t));
    if (pool.length && chance(.6)) { const t = pick(pool); s.traits = [t]; const from = ps.find(p => (p.traits || []).includes(t)); toast(`${s.name} har ärvt egenskapen ${TRAITS[t].n.toLowerCase()} från ${from ? from.name : 'släkten'}!`, TRAITS[t].e, s); }
  }
}
function legacyHeirOffer() { return Object.keys(legacy().tree).length > 0; }
function legacyHeir() { // en släkting tar över huset
  const L = legacy(), dead = Object.values(L.tree).filter(e => e.died != null).sort((a, b) => b.died - a.died);
  const adults = dead.filter(e => ['ung', 'vuxen', 'aldre'].includes(e.stage)).sort((a, b) => (b.gen || 1) - (a.gen || 1) || b.died - a.died);
  const last = adults[0] || dead[0];
  const g = pick(['k', 'm']);
  const look = randomLook(g, 'ung');
  if (last && last.look) { look.skin = last.look.skin; if (chance(.5)) look.eye = last.look.eye; if (chance(.4)) look.hc = last.look.hc === 6 || last.look.hc === 7 ? look.hc : last.look.hc; }
  const s = newSim({ g, stage: 'ung', sur: G.name, look });
  s.age = 1; s.kin = last ? last.id : null;
  const d = frontDoor(); s.x = d[0] + .5; s.y = SIDEWALK + .5;
  G.sims.push(s); refillWishes(s, true); G.sel = s.id; G.over = false;
  L.tree[s.id] = { id: s.id, born: dayOf(), gen: (last ? last.gen : L.maxGen) + 1, kin: s.kin, kinTxt: last ? `Släkting till ${last.name}` : 'Släkting' };
  treeSync();
  if (L.fund > 0) { earn(L.fund); toast(`${s.name} ärvde hela arvsfonden: ${kr(L.fund)}.`, '💰'); L.fund = 0; }
  if (G.money < 2000) { G.money = 2000; }
  addMood(s, 'arvtagare'); queue(s, A.go(d[0], d[1]));
  chron('🗝️', `${s.name} ${s.sur}${last ? ', släkt med ' + last.name + ',' : ''} ärvde huset och för släkten vidare.`, 15);
  logEv(`${s.name} ${s.sur} flyttade in och tog över släktgården.`);
  toast(`${s.name} ${s.sur} har ärvt huset och för släkten ${G.name} vidare!`, '🗝️', s);
  UI.simsKey = ''; save();
}

// ---- testamentet -----------------------------------------------------------------------------------
Object.assign(EVENTS, {
  testamente: {
    t: 'Testamentet', big: 1, who: () => false,
    text: s => `${s.name} har börjat fundera på vad som ska finnas kvar för familjen den dag ${pron(s)} inte längre är här.`,
    opts: [
      { n: 'Starta en arvsfond', hint: '25 % av pengarna', ok: () => G.money >= 1000, w: s => 2 + (s.asp === 'familj' ? 3 : 0) + T(s, 'ambitios'),
        fn: s => { const v = Math.min(10000, Math.round(G.money * .25 / 100) * 100); spend(v, false); legacy().fund += v; chron('💰', `${s.name} startade en arvsfond på ${kr(v)}.`, 10); return `${kr(v)} sattes in i släktens arvsfond. Nästa gång någon tar studenten – eller om en släkting en dag tar över huset – betalas den ut.`; } },
      { n: 'Skriva ett brev till familjen', w: s => 2 + T(s, 'romantisk', 'kreativ') * 2, fn: s => { s.letter = 1; gainSkill(s, 'kreativitet', 20); return `${s.name} skrev ett långt brev och lade det i byrålådan. Det ska läsas först när det är dags.`; } },
      { n: 'Skänka till välgörenhet', hint: '2 000 kr', ok: () => G.money >= 2000, w: s => 1 + T(s, 'glad', 'social') * 2, fn: s => { spend(2000, false); addMood(s, 'stolt'); chron('🎗️', `${s.name} skänkte 2 000 kr till välgörenhet.`, 12); return 'Pengarna går till en barnfond. Det känns rätt i hjärtat.'; } }
    ]
  }
});

// ---- krokar in i resten av spelet ----------------------------------------------------------------
{
  const _deliver = deliverBaby;
  deliverBaby = function () { const before = new Set(G.sims.map(s => s.id)); _deliver(); const b = G.sims.find(s => !before.has(s.id)); if (b) legacyBirth(b); };
  const _pass = passAway;
  passAway = function (s) { legacyDeath(s); _pass(s); };
  const _grow = growUp;
  growUp = function (s) { const was = s.stage; _grow(s); legacyGrowUp(s, was); };
  const _moveIn = moveIn;
  moveIn = function (b) { _moveIn(b); treeSync(); chron('🏠', `${b.name} ${b.sur} flyttade in hos familjen.`, 5); };
  const _gain = gainSkill;
  gainSkill = function (s, k, amt) { const before = s.skills[k]; _gain(s, k, amt * (s.talent && s.talent === k ? 1.3 : 1)); if (s.role === 'hh' && before < 10 && s.skills[k] >= 10) chron('⭐', `${s.name} blev mästare i ${SKILLS.find(x => x[0] === k)[1].toLowerCase()}.`, 15); };
  const _newDay = newDay;
  newDay = function () {
    const last = G.lastDay; _newDay(); if (G.lastDay === last) return;
    treeSync();
    for (const s of hh()) {
      if (s.stage === 'aldre' && !s.willAsked && s.age >= 1 && typeof evFire === 'function') { s.willAsked = 1; evFire('testamente', s); }
      const e = legacy().tree[s.id]; if (e && s.job) e.lastJob = CAREERS[s.job.c].t[s.job.lvl];
    }
  };
  const _over = showGameOver;
  showGameOver = function () {
    if (!legacyHeirOffer()) return _over();
    G.over = true; save();
    const L = legacy();
    modal(`<h2>🕊️ En epok är över</h2><p>Alla i familjen ${esc(G.name)} har levt klart sina liv. Men släkten behöver inte ta slut här.</p>
      <p class="sub">${L.maxGen} ${L.maxGen === 1 ? 'generation' : 'generationer'} · ${L.pts} släktpoäng${L.fund ? ' · arvsfond ' + kr(L.fund) : ''}</p>
      <div class="row end" style="flex-wrap:wrap"><button id="go-heir" class="primary">🗝️ En släkting ärver huset</button><button id="go-tree">🌳 Släktträdet</button><button id="go-keep">Ny familj flyttar in</button><button id="go-new">Börja om helt</button></div>`);
    $('#go-heir').onclick = () => { closeModal(); legacyHeir(); };
    $('#go-tree').onclick = () => treeModal(true);
    $('#go-keep').onclick = () => { closeModal(); showCreate(true); };
    $('#go-new').onclick = () => { closeModal(); showCreate(false); };
  };
  const _tab = tabHtml;
  tabHtml = function (s) {
    let h = _tab(s);
    if (UI.tab === 'om') {
      const L = legacy(), e = L.tree[s.id], ps = (s.parents || []).map(id => simById(id) || L.tree[id]).filter(Boolean);
      const extra = `<p class="sub">🌳 Generation ${e ? e.gen : genOf(s)}${ps.length ? ' · barn till ' + ps.map(p => esc(p.name)).join(' och ') : e && e.kinTxt ? ' · ' + esc(e.kinTxt) : ''}</p>${s.talent ? `<p>✨ Talang för <b>${SKILLS.find(x => x[0] === s.talent)[1].toLowerCase()}</b>${s.talentFrom ? ` – ärvt från ${esc(s.talentFrom)}` : ''} (lär sig 30 % snabbare)</p>` : ''}`;
      if (h.includes('<div class="row"><button id="restyle">')) h = h.replace('<div class="row"><button id="restyle">', extra + '<div class="row"><button id="ltree">🌳 Släktträd</button><button id="restyle">');
      else h += extra + '<div class="row"><button id="ltree">🌳 Släktträd</button></div>';
    }
    return h;
  };
  const _wire = wireTab;
  wireTab = function (s) { _wire(s); const b = $('#ltree'); if (b) b.onclick = () => treeModal(); };
}

// ---- släktträdet -----------------------------------------------------------------------------------
function treeModal(fromOver) {
  treeSync();
  const L = legacy(), all = Object.values(L.tree);
  const gens = [...new Set(all.map(e => e.gen || 1))].sort((a, b) => a - b);
  const nameOf = id => { const e = L.tree[id]; return e ? e.name : (simById(id) || G.npcs.find(n => n.id === id) || {}).name; };
  const card = e => {
    const alive = e.died == null && !!simById(e.id);
    const ps = (e.parents || []).map(nameOf).filter(Boolean);
    const sp = e.spouse != null ? nameOf(e.spouse) : null;
    const life = alive ? `${STAGES[e.stage] ? STAGES[e.stage].n : ''} · dag ${e.born + 1}–` : e.died != null ? `dag ${e.born + 1}–${e.died + 1}` : 'flyttade';
    return `<div class="tcard ${alive ? '' : 'dead'}" data-tid="${e.id}"><span class="tp"></span><b>${esc(e.name)}${alive ? '' : ' 🕊️'}</b><small>${esc(life)}</small>
      ${sp ? `<small>💍 ${esc(sp)}</small>` : ''}${ps.length ? `<small>👪 ${esc(ps.join(' & '))}</small>` : e.kinTxt ? `<small>🗝️ ${esc(e.kinTxt)}</small>` : ''}${e.talent ? `<small>✨ ${SKILLS.find(x => x[0] === e.talent)[1]}</small>` : ''}${e.epi ? `<small class="epi">${esc(e.epi)}</small>` : ''}</div>`;
  };
  const tab = UI.treeTab || 'trad';
  modal(`<h2>🌳 Släkten ${esc(G.name)}</h2>
    <div class="seg"><button data-tt="trad" class="${tab === 'trad' ? 'on' : ''}">Släktträd</button><button data-tt="kron" class="${tab === 'kron' ? 'on' : ''}">Krönika</button></div>
    <p class="sub">${L.maxGen} ${L.maxGen === 1 ? 'generation' : 'generationer'} · ${all.length} släktingar · ${L.pts} släktpoäng${L.fund ? ` · 💰 arvsfond ${kr(L.fund)}` : ''}</p>
    <div class="tree">${tab === 'trad' ? gens.map(g => `<div class="tgen"><h4>Generation ${g}</h4><div class="trowg">${all.filter(e => (e.gen || 1) === g).sort((a, b) => a.born - b.born).map(card).join('')}</div></div>`).join('')
      : `<div class="chron">${L.chron.length ? L.chron.map(c => `<div><span>${c.e}</span><p>${esc(c.sid != null ? c.m.replace('{n}', nameOf(c.sid) || '') : c.m)}<small>Dag ${dayOf(c.t) + 1} · generation ${c.gen}</small></p></div>`).join('') : '<p class="sub">Krönikan fylls på när familjen upplever stora saker.</p>'}</div>`}</div>
    <div class="row end"><button id="ok" class="primary">${fromOver ? 'Tillbaka' : 'Stäng'}</button></div>`, 'wide');
  $$('.tcard').forEach(el => { const e = L.tree[+el.dataset.tid]; const live = simById(e.id); el.querySelector('.tp').appendChild(portrait(live || { ...e, id: e.id, stage: e.stage || 'aldre', dir: [1, 1], moodlets: [], needs: {}, traits: e.traits || [] }, 52)); });
  $$('[data-tt]').forEach(b => b.onclick = () => { UI.treeTab = b.dataset.tt; treeModal(fromOver); });
  $('#ok').onclick = () => { if (fromOver) showGameOver(); else closeModal(); };
}

// ---- arvegodset ------------------------------------------------------------------------------------
Object.assign(DRAW, {
  heirloom(B, o, D, col) {
    B.box(.2, .2, 0, .6, .6, 22, col, [B.rect('front', .28, .8, .72, .8, 4, 18, shade(col, .12)), goldLine('front', .2, .8, .8, .8, 20, 22, GOLD)]);
    B.custom(.2, .2, .6, .6, 22, 50, (c, P) => {
      const [x, y] = P(.5, .5, 22);
      c.save(); c.font = '15px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(o.ico || '📷', x, y - 2); c.restore();
      // glaskupa
      c.beginPath(); c.moveTo(x - 11, y); c.lineTo(x - 11, y - 16); c.arc(x, y - 16, 11, Math.PI, 0); c.lineTo(x + 11, y); c.closePath();
      c.fillStyle = 'rgba(191,232,247,.28)'; c.fill(); c.strokeStyle = 'rgba(59,47,74,.55)'; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.ellipse(x - 5, y - 18, 2, 5, .3, 0, 7); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill();
    });
  }
});
{ // arvegods visar namnet i menyn
  const _om = objMenu;
  objMenu = function (o, sx, sy) { _om(o, sx, sy); if (o.t === 'arvegods' && o.label) { const h = $('#pie .ph'); if (h) h.textContent = o.label; } };
}
