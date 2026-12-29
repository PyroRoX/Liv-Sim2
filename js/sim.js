/* Liv_Sim 2 – simulering: behov, handlingar, fri vilja, relationer, jobb, livsfaser */
'use strict';

const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const chance = p => Math.random() < p;
const kr = n => Math.round(n).toLocaleString('sv-SE') + ' kr';

// ---- tid ---------------------------------------------------------------------
const dayOf = (t = G.t) => Math.floor(t / 1440);
const minOfDay = (t = G.t) => ((t % 1440) + 1440) % 1440;
const hourOf = (t = G.t) => minOfDay(t) / 60;
const weekday = (t = G.t) => (((dayOf(t) + 1) % 7) + 7) % 7;           // 0 = söndag, 1 = måndag … 6 = lördag (dag 0 är en måndag)
const seasonOf = (t = G.t) => SEASONS[seasonIdx(t)];       // datum och årstider i kalender.js
const holidayOf = (t = G.t) => HOLIDAYS[holidayKey(dayOf(t))] || null;
const clockStr = (t = G.t) => { const m = Math.floor(minOfDay(t)); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const isNight = () => { const h = hourOf(); return h >= 22 || h < 6; };

const stageIdx = s => STAGE_ORDER.indexOf(s.stage || 'ung');
const hh = () => G.sims.filter(s => s.role === 'hh');
const present = s => s.state !== 'away' && s.vis !== false;
const pron = s => s.g === 'k' ? 'hon' : 'han';

// ---- figurer -------------------------------------------------------------------
function randomLook(g, stage) {
  const old = stage === 'aldre', kid = stage === 'barn' || stage === 'bebis';
  const hairPool = g === 'm' ? (old ? ['tunt', 'tunt', 'flint', 'kort', 'sidbena', 'snagg'] : ['kort', 'kort', 'sidbena', 'tupe', 'undercut', 'spikar', 'lockar', 'snagg', 'afro', 'dreads', 'manknut', 'lugg', 'tuppkam', 'flint'])
    : g === 'k' ? (kid ? ['tofsar', 'flator', 'hast', 'page', 'lang', 'bullar', 'lugg', 'lockigt'] : old ? ['page', 'knut', 'kort', 'pixie', 'vagigt', 'lockar'] : ['lang', 'lang', 'lockigt', 'hast', 'hogsvans', 'flata', 'page', 'vagigt', 'pixie', 'knut', 'bullar', 'afro', 'lugg', 'dreads'])
    : HAIRS.map(h => h[0]).filter(h => h !== 'tunt' && h !== 'flint');
  const skins = [0, 1, 2, 3, 4, 5, 8, 9, 10, 11];
  const look = {
    skin: pick(skins), hair: pick(hairPool), hc: old ? (chance(.5) ? 6 : 7) : (chance(.08) ? 8 + rnd(4) : pick([0, 0, 1, 1, 2, 3, 4, 5, 12, 13, 14, 15])), eye: rnd(EYEC.length),
    outfit: pick(g === 'k' ? ['tshirt', 'klanning', 'hoodie', 'randig', 'overall', 'linne', 'stickad', 'kjol', 'jacka', 'skjorta', 'blommig', 'cardigan', 'tryck', 'jeansjacka', 'polo', 'dunjacka'] : ['tshirt', 'hoodie', 'kavaj', 'randig', 'overall', 'skjorta', 'stickad', 'jacka', 'linne', 'polo', 'flanell', 'tryck', 'jeansjacka', 'vast', 'cardigan', 'dunjacka']),
    oc: rnd(CLOTHC.length), pc: rnd(CLOTHC.length), body: pick(['smal', 'mellan', 'mellan', 'rund']), glasses: chance(old ? .5 : .15) ? 1 : 0, lash: g === 'k' ? 1 : 0,
    beard: g === 'm' && !kid && stage !== 'tonaring' && chance(old ? .5 : .4) ? pick(['stubb', 'stubb', 'mustasch', 'bocka', 'kort', 'hel']) : ''
  };
  const L = look; const adult = !kid && stage !== 'tonaring';
  if (L.glasses) L.glasses = pick([1, 1, 2, 2, 3]);
  L.hat = chance(.1) && !kid ? pick(['keps', 'mossa', 'hatt', 'basker', 'harband']) : ''; L.hatc = rnd(CLOTHC.length); L.cc = rnd(CLOTHC.length);
  L.jewel = g === 'k' && !kid && chance(.4) ? pick(['orhangen', 'halsband', 'bada']) : (g === 'm' && adult && chance(.08) ? 'halsband' : '');
  L.makeup = g === 'k' && adult && chance(.35) ? pick(['lappstift', 'rouge', 'ogon', 'bada']) : '';
  L.freckles = chance(.15) ? 1 : 0; L.mole = chance(.1) ? 1 : 0; L.tattoo = adult && chance(.12) ? pick(['hjarta', 'stjarna', 'ankare', 'ros']) : '';
  L.gray = stage === 'vuxen' && chance(.2) ? 1 : 0;
  L.gene = { hc: old ? pick([0, 1, 2, 3, 4, 12]) : (L.hc <= 5 || (L.hc >= 12 && L.hc <= 15) ? L.hc : 1), curl: ['lockar', 'lockigt', 'afro', 'dreads'].includes(L.hair) ? 1 : 0 };
  if (typeof genFits === 'function') L.fits = genFits(g, stage, L);
  return L;
}
function randomTraits(n = 3) {
  const out = [], keys = Object.keys(TRAITS);
  while (out.length < n) { const k = pick(keys); if (out.includes(k)) continue; if (TRAIT_CLASH.some(([a, b]) => (a === k && out.includes(b)) || (b === k && out.includes(a)))) continue; out.push(k); }
  return out;
}
function newSim(o = {}) {
  const g = o.g || pick(['k', 'm']);
  const stage = o.stage || 'ung';
  const s = {
    id: ++G.nid, name: o.name || pick(g === 'k' ? NAMES_A : g === 'm' ? NAMES_B : [...NAMES_A, ...NAMES_B]), sur: o.sur || pick(SURNAMES), g, stage, age: o.age ?? rnd(3), ay: 1,
    look: o.look || randomLook(g, stage), traits: o.traits || randomTraits(stage === 'barn' ? 1 : stage === 'tonaring' ? 2 : 3), asp: o.asp || pick(Object.keys(ASPIRATIONS)),
    needs: { hunger: 80, energi: 85, hygien: 85, blasa: 75, noje: 70, socialt: 60, komfort: 70 },
    skills: Object.fromEntries(SKILLS.map(([k]) => [k, 0])), xp: Object.fromEntries(SKILLS.map(([k]) => [k, 0])),
    moodlets: [], job: null, school: null, role: o.role || 'hh', x: 8.5, y: 11.5, dir: [0, 1], pose: 'stand', q: [], cur: null, path: null,
    wishes: [], lp: 0, rewards: {}, parents: o.parents || [], state: 'here', mood: 50, emo: 'neutral', novel: 0
  };
  if (['barn', 'tonaring'].includes(stage)) s.school = { perf: 50 };
  Object.assign(s, o.extra || {});
  return s;
}
function relKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
function rel(a, b) { const k = relKey(a.id ?? a, b.id ?? b); if (G.rels[k]) return G.rels[k]; G.rels[k] = { met: 0, f: 0, r: 0, st: null }; if (RELIX.rels === G.rels) relIxAdd(k); return G.rels[k]; }
// index: person-id (text) → nycklarna i G.rels där personen ingår, i samma ordning som G.rels (nya nycklar läggs bara till i rel())
const RELIX = { rels: null, by: new Map() };
function relIxAdd(k) { const i = k.indexOf('|'), a = k.slice(0, i), b = k.slice(i + 1); for (const id of a === b ? [a] : [a, b]) { const L = RELIX.by.get(id); if (L) L.push(k); else RELIX.by.set(id, [k]); } }
function relKeysOf(id) { if (RELIX.rels !== G.rels) { RELIX.rels = G.rels; RELIX.by = new Map(); for (const k in G.rels) relIxAdd(k); } return RELIX.by.get(String(id)) || []; }
function relLabel(r) {
  if (!r) return 'Främling';
  if (r.st === 'gift') return 'Gift'; if (r.st === 'forlovad') return 'Förlovad'; if (r.st === 'partner') return 'Partner';
  if (r.st === 'familj') return r.f >= 50 ? 'Familj ♥' : 'Familj';
  if (r.f <= -40) return 'Fiende'; if (r.f <= -15) return 'Ovän'; if (r.st === 'ex') return 'Ex';
  if (r.f >= 70) return 'Bästa vän'; if (r.f >= 35) return 'Vän'; if (r.met) return 'Bekant'; return 'Främling';
}
const hasTrait = (s, t) => s.traits.includes(t);
const hasRew = (s, r) => !!(s.rewards && s.rewards[r]);

// ---- humör ---------------------------------------------------------------------
function addMood(s, k, mult = 1) {
  const M = MOODLETS[k]; if (!M || s.role === 'walker') return;
  const ex = s.moodlets.find(m => m.k === k);
  if (ex) ex.until = G.t + M.dur * mult; else s.moodlets.push({ k, until: G.t + M.dur * mult });
}
// stämningar staplas med avtagande effekt: den starkaste räknas fullt, nästa lite mindre osv.
const MOOD_POS_W = [1, .65, .45, .32, .24, .18, .14], MOOD_NEG_W = [1, .8, .65, .52, .42, .34, .28];
function moodletSum(s) {
  const pos = [], neg = [];
  for (const m of s.moodlets) { const M = MOODLETS[m.k]; if (M) (M.v >= 0 ? pos : neg).push(M.v); }
  pos.sort((a, b) => b - a); neg.sort((a, b) => a - b);
  let v = 0;
  pos.forEach((x, i) => v += x * (MOOD_POS_W[i] ?? .1));
  neg.forEach((x, i) => v += x * (MOOD_NEG_W[i] ?? .2));
  return v;
}
// ett behovs del i humöret (före vikten .7 i calcMood), används även av förklaringen i varfor.js
function needMood(s, k) {
  let n = s.needs[k];
  if (k === 'hygien' && hasTrait(s, 'slarvig')) n = 50 + n / 2;
  const v = n >= 50 ? (n - 50) / 50 * 11 : -Math.pow((50 - n) / 50, 1.6) * 24;
  return k === 'hygien' && hasTrait(s, 'prydlig') && v < 0 ? v * 1.6 : v;
}
function calcMood(s) {
  let sc = 0;
  for (const [k] of NEEDS) sc += needMood(s, k);
  const mv = moodletSum(s);
  let mood = sc * .7 + mv + (hasTrait(s, 'glad') ? 8 : 0) + (hasRew(s, 'r_sol') ? 10 : 0) + 12;
  s.mood = clamp(Math.round(mood), -100, 100);
  // känsla
  let emo = null, low = 101, lowK = null;
  for (const [k] of NEEDS) if (s.needs[k] < low) { low = s.needs[k]; lowK = k; }
  if (low < 15) emo = { energi: 'trott', hunger: 'arg', hygien: 'generad', blasa: 'obekvam', komfort: 'obekvam', noje: 'uttrakad', socialt: 'ledsen' }[lowK];
  if (!emo) {
    let best = null; for (const m of s.moodlets) { const M = MOODLETS[m.k]; if (!best || Math.abs(M.v) > Math.abs(MOODLETS[best.k].v)) best = m; }
    if (best && Math.abs(MOODLETS[best.k].v) >= 8) emo = MOODLETS[best.k].emo;
  }
  if (!emo) emo = s.mood > 65 ? 'strålande' : s.mood > 25 ? 'glad' : s.mood < -35 ? 'ledsen' : s.mood < -10 ? 'spand' : (s.needs.noje < 35 ? 'uttrakad' : 'neutral');
  s.emo = emo;
}
const moodColor = m => m > 50 ? '#2fb37a' : m > 15 ? '#8fcf4f' : m > -15 ? '#f6c84d' : m > -50 ? '#f2913f' : '#e2553f';
const moodLabel = m => m > 60 ? 'Strålande' : m > 25 ? 'Glad' : m > -10 ? 'Okej' : m > -45 ? 'Missnöjd' : 'Eländig';

// ---- färdigheter -------------------------------------------------------------------
function gainSkill(s, k, amt) {
  if (!k || s.skills[k] >= 10) return;
  let m = 1;
  if ((k === 'fitness' && hasTrait(s, 'aktiv')) || (k === 'kreativitet' && hasTrait(s, 'kreativ')) || (k === 'logik' && hasTrait(s, 'genialisk')) || (k === 'musik' && (hasTrait(s, 'musikalisk') || hasTrait(s, 'kreativ'))) || (k === 'matlagning' && hasTrait(s, 'matalskare'))) m *= 1.5;
  if (k === 'fitness' && hasTrait(s, 'lat')) m *= .6;
  if ((s.emo === 'inspirerad' && ['kreativitet', 'musik'].includes(k)) || (s.emo === 'fokuserad' && k === 'logik') || (s.emo === 'energisk' && k === 'fitness') || (s.emo === 'flortig' && k === 'charm')) m *= 1.5;
  if (hasRew(s, 'r_snabb')) m *= 1.3;
  if (s.stage === 'barn') m *= 1.25;
  s.xp[k] += amt * m;
  const need = skillXp(s.skills[k]);
  if (s.xp[k] >= need) {
    s.xp[k] -= need; s.skills[k]++;
    const nm = SKILLS.find(x => x[0] === k);
    toast(`${s.name} nådde nivå ${s.skills[k]} i ${nm[1].toLowerCase()}!`, nm[2], s);
    addMood(s, 'ny_fardighet'); bubble(s, '⭐', 4); sfx('level');
    emit(s, 'skill', { k, lvl: s.skills[k] });
    logEv(`${s.name} blev bättre på ${nm[1].toLowerCase()} (nivå ${s.skills[k]}).`);
  }
}

// ---- händelser till önskningar -----------------------------------------------------------
function emit(s, ev, data = {}) {
  if (!s || s.role !== 'hh') return;
  for (const wid of [...s.wishes]) {
    const w = WISHES.find(x => x.id === wid); if (!w || w.ev !== ev) continue;
    if (w.m && Object.keys(w.m).some(k => w.m[k] !== data[k])) continue;
    if (w.ok && !w.ok(s, data)) continue;
    wishDone(s, w);
  }
  if (ev === 'skill' && G.stats) G.stats.skills = (G.stats.skills || 0) + 1;
}
function wishDone(s, w) {
  s.wishes = s.wishes.filter(x => x !== w.id);
  s.lp += w.p; addMood(s, 'onskan'); sfx('wish');
  toast(`${s.name}: önskan uppfylld – ${w.t.toLowerCase()} (+${w.p} lyckopoäng)`, w.e, s);
}
function wishAllowed(s, w) {
  if (w.adult && !isAdult(s)) return false; if (w.kid && !['barn', 'tonaring'].includes(s.stage)) return false;
  if (w.st && stageIdx(s) < STAGE_ORDER.indexOf(w.st)) return false; if (w.need && !w.need(s)) return false;
  return true;
}
function refillWishes() { }   // önskningarna väljs i onskningar.js

// ---- pratbubblor och loggar -------------------------------------------------------------
function bubble(s, e, sec = 3, kind = 'think') { s.bub = { e, until: G.t + sec * (G.speed > 1 ? G.speed * .7 : 1), k: kind, real: performance.now() + sec * 1000 }; }
function logEv(t) { G.log.unshift({ t: G.t, m: t }); if (G.log.length > 120) G.log.length = 120; }

// ---- reservationer ------------------------------------------------------------------------
const RES = new Map();     // 'objId:slot' -> simId (sparas inte)
const resKey = (o, i) => o.id + ':' + i;
function slotFree(o, i, s) { const v = RES.get(resKey(o, i)); return !v || v === s.id || !simById(v); }
function reserve(o, i, s) { RES.set(resKey(o, i), s.id); }
function release(s) { for (const [k, v] of RES) if (v === s.id) RES.delete(k); }

// ---- tillåtna handlingar --------------------------------------------------------------------
function itAllowed(s, id, o) {
  const I = IT[id]; if (!I || s.stage === 'bebis') return false;
  if (s.state === 'away') return false;
  const si = stageIdx(s);
  if (I.kidsOnly && !['barn', 'tonaring'].includes(s.stage)) return false;
  if ((I.adult || I.adultTeen) && si < STAGE_ORDER.indexOf('tonaring')) return false;
  if (I.minStage && si < STAGE_ORDER.indexOf(I.minStage)) return false;
  if (I.minSkill && s.skills[I.minSkill[0]] < I.minSkill[1]) return false;
  if (id === 'jobb_sok' && !isAdult(s)) return false;
  if (o && OBJ[o.t].el && !G.power) return false;
  if (o && OBJ[o.t].kid && isAdult(s) && id === 'sova') return true;
  if (I.special === 'baby') { const b = o && o.baby && simById(o.baby); if (!b) return false; }
  if (id === 'barn_skaffa') return isAdult(s) && s.role === 'hh' && partnersHere(s).length > 0;
  if (id === 'rakningar') return s.role === 'hh' && stageIdx(s) >= 2;
  if (id === 'vattna') return o && o.water < 55;
  if (s.role !== 'hh' && ['sova', 'rakningar', 'laga', 'grupp', 'jobb_sok', 'programmera', 'skriva', 'klader', 'barn_skaffa', 'b_mata', 'b_blojor', 'b_vagga', 'grilla', 'vattna', 'fyll_skal'].includes(id)) return false;
  if (id === 'fyll_skal') return stageIdx(s) >= 1 && (o ? (o.food || 0) < OBJ[o.t].bowl : true);
  if (I.ok && !I.ok(s, o)) return false;
  return true;
}
function partnersHere(s) { return G.sims.filter(o => o !== s && present(o) && isAdult(o) && ['partner', 'forlovad', 'gift'].includes(rel(s, o).st)); }

// ---- handlingskö ------------------------------------------------------------------------
function queue(s, a, front) {
  if (!a) return;
  a.uid = ++G.nid;
  if (front) { if (s.cur && s.cur.user !== false) { cancelCur(s, true); } s.q.unshift(a); }
  else { if (s.q.length + (s.cur ? 1 : 0) >= 6) { toast('Kön är full', '⏳'); return; } s.q.push(a); }
}
function cancelAction(s, uid) {
  if (s.cur && s.cur.uid === uid) cancelCur(s);
  else s.q = s.q.filter(a => a.uid !== uid);
}
function cancelCur(s, requeue) {
  const a = s.cur; if (!a) return;
  if (a.noCancel) return;
  if (a.onCancel) a.onCancel(s, a);
  release(s);
  if (a.exitPos) { s.x = a.exitPos[0]; s.y = a.exitPos[1]; }
  s.pose = 'stand'; s.anim = null; s.path = null; s.cur = null;
  if (s.carry && s.carry.k !== 'plate') s.carry = null;
  if (requeue && a.resumable) s.q.unshift(a);
}
function clearQueue(s) { s.q = []; cancelCur(s); }

// handlingskonstruktörer
// fler handlingstyper som andra filer kan lägga till
const EXTRA_PH = {};
const A = {
  use: (o, id, extra = {}) => ({ k: 'use', obj: o.id, it: id, n: IT[id].n, e: IT[id].e, ...extra }),
  social: (t, id) => { const D = SOCIAL.find(x => x.id === id); return { k: 'social', target: t.id, it: id, n: D.n + ' (' + t.name + ')', e: D.e }; },
  go: (x, y) => ({ k: 'go', x, y, lv: LV, n: 'Gå hit', e: '👣' }),
  eat: () => ({ k: 'eat', n: 'Äta', e: '🍽️' }),
  serving: f => ({ k: 'serving', food: f.id, n: 'Ta en portion', e: '🍽️' }),
  work: () => ({ k: 'work', n: 'Åka till jobbet', e: '🚌', user: false }),
  school: () => ({ k: 'school', n: 'Åka till skolan', e: '🚌', user: false }),
  leave: () => ({ k: 'leave', n: 'Gå hem', e: '🚶', user: false }),
  mop: p => ({ k: 'mop', p, n: 'Torka upp', e: '🧽' }),
  toss: f => ({ k: 'toss', food: f.id, n: 'Slänga maten', e: '🗑️' }),
  passout: () => ({ k: 'passout', n: 'Somnat', e: '💤', noCancel: true })
};

// ---- utförande -----------------------------------------------------------------------------
// ställ ner tallriken innan något annat görs (ingen mat i duschen)
function putDownCarry(s) {
  const c = s.carry; if (!c) return;
  if (['plate', 'pizza'].includes(c.k) && s.state !== 'away') {
    const f = placeFood([s.x, s.y], { n: 1, q: c.q, name: c.name || 'Mat', pizza: c.pizza ? 1 : 0, plate: 1 });
    f.t = Math.min(f.t, G.t); worldDirty = true;
  }
  s.carry = null;
}
function startAction(s, a) {
  if (s.carry && a.k !== 'eat' && !(a.k === 'serving')) putDownCarry(s);
  s.cur = a; a.pi = 0; a.t = 0;
  const ob = a.obj != null ? objById(a.obj) : null, blv = ob && OBJ[ob.t] && !OBJ[ob.t].lift ? objLv(ob) : (s.lv | 0);
  try { a.ph = withLv(blv, () => buildPhases(s, a)); } catch (e) { console.warn(e); a.ph = null; }
  if (!a.ph) { failAction(s, a.failMsg); return; }
  startPhase(s, a);
}
function failAction(s, msg) {
  const a = s.cur; release(s); s.cur = null; s.pose = 'stand'; s.anim = null;
  if (a && a.exitPos) { s.x = a.exitPos[0]; s.y = a.exitPos[1]; }
  if (msg !== false && s.role === 'hh') bubble(s, msg || '❓', 3);
  if (msg === '🚧' && s.role === 'hh' && a && a.obj != null && !(G.blockWarn > G.t)) {
    const o = objById(a.obj); if (o) { G.blockWarn = G.t + 120; toast(`${s.name} kommer inte fram till ${OBJ[o.t].n.split(' ')[0].toLowerCase()} – något står i vägen.`, '🚧', s); }
  }
  if (a && a.next === 'eat' && s.carry) { /* behåll tallriken */ }
}
function nextPhase(s, a) { a.pi++; a.t = 0; if (a.pi >= a.ph.length) finishAction(s, a); else startPhase(s, a); }
function finishAction(s, a) {
  release(s); s.cur = null; s.anim = null;
  if (a.exitPos) { s.x = a.exitPos[0]; s.y = a.exitPos[1]; }
  s.pose = 'stand';
  if (a.after) queue(s, a.after, false);
}
function startPhase(s, a) {
  const p = a.ph[a.pi];
  if (p.k === 'walk') {
    const goals = typeof p.goals === 'function' ? p.goals() : p.goals;
    const path = pathAnyLv(s, goals, p.lv ?? (p === a.ph[0] && a.k === 'go' ? a.lv : null), p.opt);
    if (!path) { failAction(s, '🚧'); return; }
    s.path = path.slice(1).map(q => q.lift != null ? q : [q[0] + .5, q[1] + .5]);
    s.pose = 'stand'; s.anim = 'walk';
    p.dest = path.filter(q => q.lift == null).pop();
  } else if (p.k === 'fn') {
    const r = p.fn(s, a);
    if (r === false) { failAction(s, a.failMsg); return; }
    if (s.cur === a) nextPhase(s, a);
  } else if (p.k === 'do') {
    s.path = null;
    if (p.pos) { a.exitPos = a.exitPos || [s.x, s.y]; s.x = p.pos[0]; s.y = p.pos[1]; }
    if (p.face) s.dir = p.face;
    if (p.faceTo) { const ft = typeof p.faceTo === 'function' ? p.faceTo() : p.faceTo; if (ft) s.dir = [ft[0] - s.x, ft[1] - s.y]; }
    s.pose = p.pose || 'stand'; s.anim = p.anim || 'use';
    if (p.e) bubble(s, p.e, 2.5);
    if (p.start) p.start(s, a);
  }
}
function tickAction(s, dt) {
  const a = s.cur; if (!a || !a.ph) return;
  const p = a.ph[a.pi]; if (!p) return;
  if (p.k === 'walk') {
    if ((!s.path || !s.path.length) && !s.ride) { s.anim = null; nextPhase(s, a); return; }
    moveAlong(s, dt);
  } else if (p.k === 'do') {
    a.t += dt;
    const L = LVL[p.lv || 1] || LVL[1];
    if (p.eff) for (const k in p.eff) s.needs[k] = clamp(s.needs[k] + p.eff[k] * dt * needMult(s, k, p.eff[k]) * (p.eff[k] > 0 ? L.need : 1), 0, 100);
    if (p.skill) gainSkill(s, p.skill, (p.sk || 1) * dt * L.sk);
    if (p.tick) p.tick(s, a, dt);
    if (s.cur !== a) return;
    const done = (p.until && p.until(s, a)) || (p.dur != null && a.t >= p.dur) || (p.max && a.t >= p.max);
    if (done) { if (p.lv >= 3 && (p.eff || p.skill)) addMood(s, p.lv >= 4 ? 'lyx2' : 'lyx1'); if (p.end) p.end(s, a); if (s.cur === a) nextPhase(s, a); }
  }
}
function needMult(s, k, v) {
  if (v < 0) return 1;
  if (k === 'socialt' && hasTrait(s, 'social')) return 1.3;
  if (k === 'socialt' && hasRew(s, 'r_fjaril')) return 1.5;
  if (k === 'hygien' && hasTrait(s, 'prydlig')) return 1.2;
  // nöje och komfort: avtagande effekt över 70 (halv takt vid 85, en sjättedel nära 100), så att de inte alltid är fulla
  if ((k === 'noje' || k === 'komfort') && s.needs[k] > 70) return Math.max(.15, (100 - s.needs[k]) / 30);
  return 1;
}
function moveAlong(s, dt) {
  const speed = (s.stage === 'barn' ? 2.1 : s.stage === 'aldre' ? 1.8 : 2.5) * (s.role === 'walker' ? .85 : 1);
  let left = speed * dt;
  if (s.ride) return;
  while (left > 0 && s.path && s.path.length) {
    if (s.path[0].lift != null) { startRide(s, s.path.shift()); return; }
    const [tx, ty] = s.path[0], dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
    if (d > 1e-4) s.dir = [dx, dy];
    if (d <= left) { s.x = tx; s.y = ty; s.path.shift(); left -= d; }
    else { s.x += dx / d * left; s.y += dy / d * left; left = 0; }
  }
  s.anim = s.path && s.path.length ? 'walk' : null;
}

// --- bygga faser för varje handling ---
function chooseSlot(s, o, pred) {
  const D = OBJ[o.t]; if (!D.use) return null;
  if (!D.lift && objLv(o) !== LV) return withLv(objLv(o), () => chooseSlot(s, o, pred));
  let best = null, bd = 1e9;
  const R = typeof reachCached === 'function' ? reachCached() : null;   // nåbart från trottoaren (eller trappan uppe)
  const open = (x, y) => y >= 0 && y < H && x >= 0 && x < W && !OCC[y][x] && (!R || y > SIDEWALK || R[y * W + x]);
  D.use.forEach((sl, i) => {
    if (!slotFree(o, i, s)) return; if (pred && !pred(sl, i)) return;
    const acc = slotAccess(o, sl), d = Math.min(...acc.map(([x, y]) => Math.hypot(x + .5 - s.x, y + .5 - s.y)));
    // platser man inte kan nå (något står framför) väljs bara om inget annat finns
    const dd = d + (acc.some(([x, y]) => open(x, y)) ? 0 : 1000);
    if (dd < bd) { bd = dd; best = i; }
  });
  return bd >= 1000 ? null : best;   // bara platser som går att nå (annat ger misslyckade försök om och om igen)
}
function walkUse(s, o, i, doPh) {
  const D = OBJ[o.t], sl = D.use[i];
  reserve(o, i, s);
  const acc = slotAccess(o, sl), pos = slotPos(o, sl), face = slotFace(o, sl);
  const ph = [{ k: 'walk', goals: acc }];
  const snap = sl.pose !== 'stand' || Math.hypot(pos[0] - (acc[0][0] + .5), pos[1] - (acc[0][1] + .5)) > .05;
  ph.push({ k: 'do', lv: lvOf(o.t), ...doPh, pos: snap ? pos : null, face: doPh.face || face, pose: doPh.pose || sl.pose });
  return ph;
}
function buildPhases(s, a) {
  if (a.obj != null) { const ob = objById(a.obj); if (ob && ob.hidden) { a.failMsg = '📦'; return null; } }
  if (a.k === 'go') return [{ k: 'walk', goals: [[a.x, a.y]] }];
  if (a.k === 'passout') return [{ k: 'do', pose: 'lie', anim: 'sleep', dur: 180, eff: { energi: .2 }, e: '💤' }];
  if (a.k === 'social') return socialPhases(s, a);
  if (a.k === 'trip') return typeof tripPhases === 'function' ? tripPhases(s, a) : null;
  if (a.k === 'akut') return typeof akutPhases === 'function' ? akutPhases(s, a) : null;
  if (a.k === 'brott') return typeof brottPhases === 'function' ? brottPhases(s, a) : null;
  if (EXTRA_PH[a.k]) return EXTRA_PH[a.k](s, a);
  if (a.k === 'pet') return typeof petPhases === 'function' ? petPhases(s, a) : null;
  if (a.k === 'call') return typeof callPhases === 'function' ? callPhases(s, a) : null;
  if (a.k === 'gp') return typeof gpPhases === 'function' ? gpPhases(s, a) : null;
  if (a.k === 'sx') return typeof sxPhases === 'function' ? sxPhases(s, a) : null;
  if (a.k === 'doorwait') return typeof doorPhases === 'function' ? doorPhases(s, a) : null;
  if (a.k === 'eat') return eatPhases(s, a);
  if (a.k === 'serving') return servingPhases(s, a);
  if (a.k === 'work' || a.k === 'school') return commutePhases(s, a);
  if (a.k === 'leave') return [{ k: 'walk', goals: [[0, SIDEWALK], [W - 1, SIDEWALK]] }, { k: 'fn', fn: s2 => { despawn(s2); } }];
  if (a.k === 'mop') { const p = a.p; return [{ k: 'walk', lv: p.lv | 0, goals: [[p.x, p.y], ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [p.x + dx, p.y + dy])] }, { k: 'do', dur: 8, anim: 'use', e: '🧽', faceTo: [p.x + .5, p.y + .5], end: () => { G.puddles = G.puddles.filter(x => x !== p); worldDirty = true; } }]; }
  if (a.k === 'toss') {
    const f = G.food.find(x => x.id === a.food); if (!f) return null;
    return [{ k: 'walk', goals: foodAccess(f) }, { k: 'do', dur: 3, e: '🗑️', faceTo: [f.x + .5, f.y + .5], end: () => { G.food = G.food.filter(x => x !== f); worldDirty = true; } }];
  }
  if (a.k === 'use') {
    const o = objById(a.obj); if (!o) return null;
    const I = IT[a.it]; if (!itAllowed(s, a.it, o)) { a.failMsg = '🚫'; return null; }
    if (I.special) return specialPhases(s, a, o, I);
    const i = chooseSlot(s, o);
    if (i == null) {
      // upptaget: vänta en stund i närheten och försök igen
      if ((a.tries || 0) < 8 && ['toa', 'dusch', 'bada', 'tvatta_hander', 'snack', 'sova'].includes(a.it)) {
        const near = aroundTiles(o).filter(([x, y]) => !OCC[y][x]).sort((p, q) => Math.hypot(p[0] - s.x, p[1] - s.y) - Math.hypot(q[0] - s.x, q[1] - s.y))[0];
        const retry = { ...A.use(o, a.it), tries: (a.tries || 0) + 1, user: a.user };
        return [...(near && a.tries == null ? [{ k: 'walk', goals: [near, ...aroundTiles(o)] }] : []), { k: 'do', dur: 3, anim: null, e: '⏳', faceTo: objCenter(o), end: (s2) => { retry.uid = ++G.nid; s2.q.unshift(retry); } }];
      }
      a.failMsg = '⛔'; return null;
    }
    let paid = false;
    return walkUse(s, o, i, {
      dur: I.dur, until: I.until, max: I.max, eff: I.eff, skill: I.skill, sk: I.sk, anim: I.anim, e: I.e, pose: I.pose,
      start: () => { if (I.cost && !paid) { paid = true; spend(I.cost, false); } if (I.anim === 'shower') o.on = 1; if (OBJ[o.t].el) o.on = 1; },
      tick: (s2, a2) => { if (I.earn && a2.t >= I.dur - .01 && !a2.paid) { } },
      end: (s2) => {
        o.on = 0;
        if (I.mood) I.mood.forEach(m => addMood(s2, m));
        if (a.it === 'kaffe') addMood(s2, 'fokus');
        if (I.earn) { const v = Math.round(I.earn(s2)); earn(v); toast(`${s2.name} sålde en app för ${kr(v)}!`, '📱', s2); }
        if (I.done) I.done(s2, o);
        emit(s2, 'it', { id: a.it });
        if (a.it === 'toa' && chance(.85)) queue(s2, A.use(nearestObj(s2, 'tvatta_hander') || o, nearestObj(s2, 'tvatta_hander') ? 'tvatta_hander' : 'toa'), true);
      },
      onCancel: () => { o.on = 0; }
    });
  }
  return null;
}
function nearestObj(s, itId, pred) {
  let best = null, bd = 1e9;
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D.it || !D.it.includes(itId) || o.hidden) continue; if (pred && !pred(o)) continue;
    if (D.el && !G.power) continue;
    const [cx, cy] = objCenter(o), d = Math.hypot(cx - s.x, cy - s.y) + Math.abs(objLv(o) - (s.lv | 0)) * 9;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function findSeat(s, near, maxD, faceTarget) {
  let best = null, bd = 1e9;
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D.seat || o.hidden || objLv(o) !== (s.lv | 0)) continue;
    D.use.forEach((sl, i) => {
      if (!slotFree(o, i, s)) return;
      const p = slotPos(o, sl), d = Math.hypot(p[0] - near[0], p[1] - near[1]); if (d > maxD) return;
      if (faceTarget) { const f = slotFace(o, sl), vx = faceTarget[0] - p[0], vy = faceTarget[1] - p[1], l = Math.hypot(vx, vy) || 1; if ((f[0] * vx + f[1] * vy) / l < .35) return; }
      if (roomAt(p[0], p[1]) !== roomAt(near[0], near[1])) return;
      const ds = d + Math.hypot(p[0] - s.x, p[1] - s.y) * .3;
      if (ds < bd && findPath(s.x, s.y, slotAccess(o, sl))) { bd = ds; best = { o, i }; }
    });
  }
  return best;
}
function specialPhases(s, a, o, I) {
  const id = a.it;
  if (I.special === 'cook') {
    // man kan börja vid kylen, grillen eller direkt vid spisen (då hämtas råvaror från närmaste kyl om det finns en)
    const atStove = !I.grill && OBJ[o.t].stove;
    const f = atStove ? nearestObj(s, 'laga', x => !OBJ[x.t].stove) : o;
    let stove = null;
    if (I.grill || atStove) stove = o; else { stove = G.objs.filter(x => OBJ[x.t].stove).sort((p, q) => Math.hypot(...objCenter(p).map((v, i) => v - [s.x, s.y][i])) - Math.hypot(...objCenter(q).map((v, i) => v - [s.x, s.y][i])))[0]; }
    if (!stove) { a.failMsg = '🔥?'; toast('Du behöver en spis för att laga mat.', '🍳'); return null; }
    if (!G.power && !I.grill) { a.failMsg = '🔌'; return null; }
    const cost = I.group ? 45 : 18;
    const ph = [];
    if (!I.grill && f) { const i = chooseSlot(s, f); if (i == null) return null; ph.push(...walkUse(s, f, i, { dur: 3, e: '🥕', anim: 'use', start: () => { spend(cost, false); f.on = 1; }, end: () => { f.on = 0; release(s); } })); }
    else spend(cost, false);
    ph.push({ k: 'fn', fn: () => { s.carry = { k: 'ingred' }; } });
    const si = 0; ph.push({ k: 'walk', goals: () => { reserve(stove, si, s); return slotAccess(stove, OBJ[stove.t].use[si]); } });
    ph.push({
      k: 'do', dur: I.group ? 45 : 30, skill: 'matlagning', sk: 1.2, anim: 'cook', e: I.grill ? '🌭' : '🍳', faceTo: objCenter(stove), eff: { noje: .1 },
      start: () => { stove.on = 1; s.carry = null; },
      tick: (s2, a2) => { if (hasTrait(s2, 'klantig') && !a2.oops && chance(.0006 * (10 - s2.skills.matlagning))) { a2.oops = 1; bubble(s2, '💥', 3); toast(`${s2.name} brände vid maten lite…`, '🔥', s2); } },
      end: (s2, a2) => {
        stove.on = 0;
        let q = clamp(25 + s2.skills.matlagning * 7 + (hasTrait(s2, 'matalskare') ? 12 : 0) + rnd(20) - (a2.oops ? 30 : 0) + (s2.emo === 'inspirerad' ? 8 : 0) + (lvOf(stove.t) - 1) * 8 + (I.grill || !f ? 0 : (lvOf(f.t) - 1) * 4), 5, 100);
        emit(s2, 'meal', {}); if (I.grill) emit(s2, 'it', { id: 'grilla' });
        const dish = I.grill ? 'Grillkorv' : pick(q > 75 ? ['Lax med dillpotatis', 'Hemlagad lasagne', 'Köttbullar med lingon', 'Thaicurry'] : q > 40 ? ['Pannkakor', 'Pasta med köttfärssås', 'Fiskpinnar', 'Tacos'] : ['Grötig gröt', 'Bränd toast', 'Blaskig soppa']);
        if (I.group) {
          emit(s2, 'groupmeal', {});
          const n = Math.max(2, hh().filter(present).length + G.sims.filter(x => x.role === 'guest').length);
          const fd = placeFood(stove, { n, q, name: dish });
          if (fd) {
            for (const m of G.sims) if (m !== s2 && present(m) && m.stage !== 'bebis' && (m.role === 'hh' || m.role === 'guest') && !m.cur && m.needs.hunger < 85 && !m.job?.away) queue(m, A.serving(fd));
            queue(s2, A.serving(fd), true);
          }
        } else { s2.carry = { k: 'plate', q, name: dish }; queue(s2, A.eat(), true); }
      },
      onCancel: () => { stove.on = 0; s.carry = null; }
    });
    return ph;
  }
  if (I.special === 'watch') {
    const front = slotAccess(o, OBJ[o.t].use[0]), tvc = objCenter(o);
    const seat = findSeat(s, tvc, 6, tvc);
    const doPh = { dur: I.dur, eff: I.eff, skill: I.skill, sk: I.sk, e: I.e, anim: id === 'tvspel' ? 'game' : 'watch', faceTo: tvc, start: () => { o.on = 1; }, end: (s2) => { o.on = G.sims.some(x => x !== s2 && x.cur && x.cur.obj === o.id) ? 1 : 0; emit(s2, 'it', { id }); }, onCancel: () => { o.on = 0; } };
    if (seat) {
      const ph = walkUse(s, seat.o, seat.i, doPh); ph[1].face = null; ph[1].faceTo = tvc; ph[1].eff = { ...I.eff, komfort: (I.eff.komfort || 0) + .4 }; ph[1].lv = Math.max(lvOf(o.t), lvOf(seat.o.t));
      return ph;
    }
    const [fx, fy] = front[0], alt = tf(o, .5, 1.5);
    return [{ k: 'walk', goals: [[fx, fy], [Math.floor(alt[0]), Math.floor(alt[1])]] }, { k: 'do', ...doPh }];
  }
  if (I.special === 'read') {
    const i = chooseSlot(s, o); if (i == null) return null;
    const ph = walkUse(s, o, i, { dur: 2, e: '📚', end: () => { release(s); s.carry = { k: 'book', c: rnd(4) }; } });
    ph.push({ k: 'fn', fn: (s2, a2) => {
      const seat = findSeat(s2, [s2.x, s2.y], 9);
      const doPh = { dur: I.dur, eff: I.eff, skill: I.skill, sk: I.sk, anim: 'read', e: I.e, end: s3 => { s3.carry = null; emit(s3, 'it', { id }); }, onCancel: s3 => { s3.carry = null; } };
      if (seat) { const extra = walkUse(s2, seat.o, seat.i, doPh); extra[1].eff = { ...I.eff, komfort: .4 }; a2.ph.push(...extra); }
      else a2.ph.push({ k: 'do', ...doPh });
    } });
    return ph;
  }
  if (I.special === 'paint') {
    const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: I.dur, eff: I.eff, skill: 'kreativitet', anim: 'paint', e: '🎨',
      start: () => { o.prog = o.prog || 0; },
      tick: (s2, a2, dt) => { o.prog = (o.prog || 0) + dt / 1.2; },
      end: (s2) => {
        o.prog = 0; let v = 30 + s2.skills.kreativitet * 38 + rnd(40); let ms = '';
        if (chance(.04 + s2.skills.kreativitet * .015)) { v *= 3; ms = ' Ett mästerverk!'; }
        if (hasRew(s2, 'r_pensel')) v *= 2; v = Math.round(v);
        earn(v); emit(s2, 'it', { id: 'mala' }); emit(s2, 'sell', {}); addMood(s2, 'inspirerad');
        toast(`${s2.name} målade klart en tavla och sålde den för ${kr(v)}.${ms}`, '🖼️', s2); logEv(`${s2.name} sålde en tavla för ${kr(v)}.`);
      } });
  }
  if (I.special === 'novel') {
    const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: I.dur, eff: I.eff, skill: 'kreativitet', anim: 'type', e: '✍️', start: () => { o.on = 1; },
      tick: (s2, a2, dt) => { s2.novel = (s2.novel || 0) + dt * (0.12 + s2.skills.kreativitet * .03); },
      end: (s2) => {
        o.on = 0;
        if (s2.novel >= 100) {
          s2.novel = 0; let v = Math.round((120 + s2.skills.kreativitet * 70) * (hasRew(s2, 'r_pensel') ? 2 : 1));
          G.royalty.push({ who: s2.name, v, days: 5 }); emit(s2, 'sell', {});
          const title = pick(['Snön som föll uppåt', 'Mördaren i Mölnlycke', 'Kärlek i kassakön', 'Drakarna på Öland', 'Sju sorters kakor', 'Den sista semlan']);
          toast(`${s2.name} gav ut romanen ”${title}”! Royalty ${kr(v)} om dagen i fem dagar.`, '📚', s2); logEv(`${s2.name} gav ut romanen ”${title}”.`);
        } else bubble(s2, '📝', 3);
      }, onCancel: () => { o.on = 0; } });
  }
  if (I.special === 'jobs') {
    const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: 6, anim: 'type', e: '📰', start: () => { o.on = 1; }, end: (s2) => { o.on = 0; openJobPicker(s2); } });
  }
  if (I.special === 'homework') {
    const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: I.dur, eff: I.eff, skill: 'logik', sk: .5, anim: 'type', e: '📝', end: (s2) => { if (s2.school) s2.school.perf = clamp(s2.school.perf + 14, 0, 100); s2.hw = dayOf(); emit(s2, 'it', { id: 'laxor' }); } });
  }
  if (I.special === 'baby') {
    const b = simById(o.baby); if (!b) return null; const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: 10, anim: id === 'b_vagga' ? 'rock' : 'use', e: I.e, eff: { socialt: .6 },
      tick: (s2, a2, dt) => { b.needs[I.bn] = clamp(b.needs[I.bn] + dt * 9, 0, 100); if (I.bn === 'socialt') b.needs.socialt = clamp(b.needs.socialt + dt * 2, 0, 100); },
      end: (s2) => { const r = rel(s2, b); r.met = 1; r.f = clamp(r.f + 4, -100, 100); if (id === 'b_vagga') b.sleepUntil = G.t + 180; bubble(b, '💕', 3); } });
  }
  if (I.special === 'water') {
    const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: 4, anim: 'use', e: '💧', end: (s2) => { o.water = 100; worldDirty = true; emit(s2, 'it', { id: 'vattna' }); } });
  }
  if (I.special === 'bills') {
    const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: 5, anim: 'use', e: '🧾', end: () => payBills() });
  }
  if (I.special === 'dress') {
    const i = chooseSlot(s, o); if (i == null) return null;
    return walkUse(s, o, i, { dur: 3, anim: 'use', e: '👗', end: (s2) => openDressPicker(s2) });
  }
  if (I.special === 'woohoo') {
    const t = simById(a.with) || partnersHere(s)[0]; if (!t) return null;
    const D = OBJ[o.t]; if (D.use.length < 2 || !slotFree(o, 0, s) || !slotFree(o, 1, t)) { a.failMsg = '⛔'; return null; }
    const tryBaby = !!a.baby;
    // partnern lägger sig också
    clearQueue(t);
    const tp = walkUse(t, o, 1, { dur: 999, anim: 'cuddle', e: '💞' });
    t.cur = { k: 'use', obj: o.id, it: 'barn_skaffa', n: 'Mysa', e: '💞', uid: ++G.nid, ph: tp, pi: 0, t: 0, user: false, slave: s.id };
    startPhase(t, t.cur);
    return walkUse(s, o, 0, { dur: 25, anim: 'cuddle', e: '💞', eff: { noje: 1.2, socialt: 1, komfort: .5 },
      until: () => false,
      tick: (s2, a2, dt) => { if (a2.t > 1 && t.cur && t.cur.ph && t.cur.pi === 0) a2.t = Math.min(a2.t, 1); if (Math.random() < dt * .3) bubble(s2, '💗', 1.5); },
      end: (s2) => {
        const r = rel(s2, t); r.r = clamp(r.r + 10, 0, 100); r.f = clamp(r.f + 5, -100, 100);
        addMood(s2, 'forlskad'); addMood(t, 'forlskad'); t.needs.noje = clamp(t.needs.noje + 30, 0, 100); t.needs.socialt = clamp(t.needs.socialt + 25, 0, 100);
        if (t.cur && t.cur.slave === s2.id) { const ex = t.cur.exitPos; release(t); t.cur = null; t.pose = 'stand'; t.anim = null; if (ex) { t.x = ex[0]; t.y = ex[1]; } }
        if (tryBaby) {
          if (hh().length >= 8) toast('Huset är fullt – max åtta i familjen.', '🏠');
          else if (G.stork) toast('En bebis är redan på väg!', '🐣');
          else if (chance(.6)) startPregnancy(s2, t);   // graviditet.js
          else toast('Ingen bebis den här gången. Försök igen!', '💕');
        }
      },
      onCancel: () => { if (t.cur && t.cur.slave === s.id) { release(t); const ex = t.cur.exitPos; t.cur = null; t.pose = 'stand'; t.anim = null; if (ex) { t.x = ex[0]; t.y = ex[1]; } } } });
  }
  return null;
}
// ---- mat ------------------------------------------------------------------------------------
function foodAccess(f) {
  const o = f.on && objById(f.on);
  if (o) return aroundTiles(o);
  return [[f.x, f.y], [f.x + 1, f.y], [f.x - 1, f.y], [f.x, f.y + 1], [f.x, f.y - 1]].map(t => { t.lv = f.lv | 0; return t; });
}
function placeFood(near, data) {
  // hitta en fri yta (bänk/bord/spis) nära
  const [nx, ny] = Array.isArray(near) ? near : objCenter(near);
  const surf = G.objs.filter(o => OBJ[o.t].surf && objLv(o) === LV && !G.food.some(f => f.on === o.id) && Math.hypot(objCenter(o)[0] - nx, objCenter(o)[1] - ny) < 7)
    .sort((a, b) => Math.hypot(objCenter(a)[0] - nx, objCenter(a)[1] - ny) - Math.hypot(objCenter(b)[0] - nx, objCenter(b)[1] - ny))
    .filter(o => o.t !== 'spis' || true)[0];
  let f;
  if (surf) { const [cx, cy] = objCenter(surf); f = { id: ++G.nid, x: Math.floor(cx - .01), y: Math.floor(cy - .01), on: surf.id, z: OBJ[surf.t].surf, t: G.t, ...data }; }
  else { const [tx, ty] = Array.isArray(near) ? [Math.floor(nx), Math.floor(ny)] : [Math.floor(nx), Math.floor(ny) + 1]; f = { id: ++G.nid, x: tx, y: ty, on: 0, z: 0, t: G.t, ...data }; }
  if (surf ? objLv(surf) : LV) f.lv = surf ? objLv(surf) : LV;
  G.food.push(f); return f;
}
function servingPhases(s, a) {
  const f = G.food.find(x => x.id === a.food); if (!f || f.n <= 0 || f.spoiled) return null;
  return [{ k: 'walk', goals: foodAccess(f) }, { k: 'do', dur: 2, e: '🍽️', faceTo: [f.x + .5, f.y + .5], end: (s2) => {
    if (f.n <= 0) { bubble(s2, '😕'); return; }
    f.n--; s2.carry = { k: f.pizza ? 'pizza' : 'plate', q: f.q, name: f.name, pizza: f.pizza };
    if (f.n <= 0) { G.food = G.food.filter(x => x !== f); }
    queue(s2, A.eat(), true);
  } }];
}
function eatPhases(s, a) {
  if (!s.carry || !['plate', 'pizza'].includes(s.carry.k)) return null;
  // stol vid bord föredras
  let best = null, bd = 1e9;
  for (const o of G.objs) {
    if (!OBJ[o.t].seat || o.hidden || objLv(o) !== (s.lv | 0)) continue;
    OBJ[o.t].use.forEach((sl, i) => {
      if (!slotFree(o, i, s)) return;
      const p = slotPos(o, sl), f = slotFace(o, sl), ahead = [Math.floor(p[0] + f[0] * .8), Math.floor(p[1] + f[1] * .8)];
      const tb = OCC && OCC[ahead[1]] && OCC[ahead[1]][ahead[0]], tob = tb && objById(tb);
      const atTable = tob && OBJ[tob.t].table;
      const d = Math.hypot(p[0] - s.x, p[1] - s.y) + (atTable ? 0 : 8);
      if (d < bd && d < 30 && findPath(s.x, s.y, slotAccess(o, sl))) { bd = d; best = { o, i, atTable }; }
    });
  }
  const q = s.carry.q;
  const doPh = { dur: 22, anim: 'eat', e: s.carry.pizza ? '🍕' : '🍽️', eff: { hunger: 3.4 + q / 60 },
    end: (s2) => {
      if (s2.carry && s2.carry.pizza) addMood(s2, 'pizza'); else if (q >= 70) addMood(s2, 'god_mat'); else if (q < 25) addMood(s2, 'usel_mat');
      if (typeof healthEat === 'function') healthEat(s2, q, s2.carry && s2.carry.pizza);
      s2.carry = null; emit(s2, 'it', { id: 'ata' });
      if (G.sims.some(o => o !== s2 && o.cur && o.cur.k === 'eat' && Math.hypot(o.x - s2.x, o.y - s2.y) < 3)) { s2.needs.socialt = clamp(s2.needs.socialt + 10, 0, 100); }
    },
    onCancel: (s2) => { /* tallriken stannar i handen */ } };
  if (best) { const ph = walkUse(s, best.o, best.i, doPh); ph[1].eff = { ...doPh.eff, komfort: .4 }; return ph; }
  return [{ k: 'do', ...doPh }];
}

// ---- socialt -----------------------------------------------------------------------------------
// sover figuren? (i sängen, tupplur, svimmat)
const SLEEP_ITS = ['sova', 'tupplur', 'tupplur_soffa'];
function asleep(t) { return !!t && ((t.pose === 'lie' && t.anim === 'sleep') || (t.cur && (SLEEP_ITS.includes(t.cur.it) || t.cur.k === 'passout') && t.cur.pi > 0) || (t.stage === 'bebis' && t.sleepUntil > G.t)); }
function socialPhases(s, a) {
  const t = simById(a.target); if (!t || !present(t) || t.stage === 'bebis') return null;
  if (asleep(t) || asleep(s)) { a.failMsg = '💤'; if (a.user !== false && s.role === 'hh') toast(`${t.name} sover just nu – prata senare.`, '💤', s); return null; }
  const D = SOCIAL.find(x => x.id === a.it);
  return [
    { k: 'walk', goals: () => { const tx = Math.floor(t.x), ty = Math.floor(t.y), g = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const q = [tx + dx, ty + dy]; q.lv = t.lv | 0; g.push(q); } return g; } },
    { k: 'do', dur: 8, anim: 'talk', faceTo: () => [t.x, t.y],
      start: (s2) => {
        if (!t.cur || ['walk', 'idle'].includes(t.anim) || (t.cur && t.cur.k === 'go')) { t.lockUntil = G.t + 8; t.path = null; t.anim = 'talk'; }
        t.dir = [s2.x - t.x, s2.y - t.y]; bubble(s2, D.e, 2.5, 'say');
      },
      tick: (s2, a2, dt) => {
        if (Math.random() < dt * .35) bubble(chance(.5) ? s2 : t, pick([D.e, '💬', '🗨️', pick(['☀️', '🐶', '🍕', '⚽', '🎵', '📺', '🚗', '🌧️'])]), 1.8, 'say');
        if (Math.hypot(t.x - s2.x, t.y - s2.y) > 2.5 || !present(t) || (t.lv | 0) !== (s2.lv | 0)) { failAction(s2, '😕'); return; }
        if (asleep(t)) { failAction(s2, '💤'); return; }
      },
      end: (s2) => doSocial(s2, t, D) }
  ];
}
function socialSuccess(a, b, D, r) {
  if (D.mean) return true;
  let p = .9 - (D.risk || 0) + a.skills.charm * .025 + (a.mood + b.mood) / 400 + r.f / 300;
  if (D.g === 'Romantisk') { p += r.r / 200 - .05 + (hasTrait(a, 'romantisk') ? .12 : 0); if (b.emo === 'arg' || b.emo === 'ledsen') p -= .25; if (partnersOf(b).some(x => x !== a.id)) p -= .35; }
  if (D.id === 'skamta' && hasTrait(a, 'skamtare')) p += .25;
  if (hasTrait(a, 'klantig')) p -= .08;
  if (D.id === 'ihop' || D.id === 'fria') p += r.r / 250;
  return Math.random() < clamp(p, .05, .98);
}
// relationer till personer som är borta för gott (flyttat eller dött, och inte med i släktträdet) tas bort vid varje
// nytt dygn, så att sparfilen inte växer med alla som någonsin bott i stan
function relPrune() {
  if (!G || !G.rels) return 0;
  const alive = new Set(), add = id => { if (id != null) alive.add(String(id)); };
  for (const x of G.sims) add(x.id); for (const x of G.npcs) add(x.id);
  const T = G.legacy && G.legacy.tree; if (T) for (const k in T) { add(k); const e = T[k]; add(e.spouse); for (const q of e.parents || []) add(q); }
  const H = G.hs; if (H) { for (const x of H.pool || []) add(x.id); for (const m of H.m || []) { add(m.sid); add(m.nid); } for (const w of H.wait || []) { add(w.sid); add(w.nid); } }
  // familjen (nu och förr) behåller alla sina relationer; en granne glömmer den som är borta, utom en partner (partnersOf)
  const fam = new Set(); for (const x of G.sims) if (x.role === 'hh') fam.add(String(x.id)); if (T) for (const k in T) fam.add(String(k));
  let n = 0;
  for (const k in G.rels) {
    const i = k.indexOf('|'), a = k.slice(0, i), b = k.slice(i + 1), la = alive.has(a), lb = alive.has(b);
    if (la && lb) continue;
    if (la || lb) { const st = G.rels[k].st; if (fam.has(a) || fam.has(b) || st === 'partner' || st === 'forlovad' || st === 'gift') continue; }
    delete G.rels[k]; n++;
  }
  if (n) RELIX.rels = null;   // indexet byggs om
  return n;
}
function partnersOf(s) { const id = String(s.id); return relKeysOf(id).filter(k => { const st = G.rels[k].st; return st === 'partner' || st === 'forlovad' || st === 'gift'; }).map(k => +k.split('|').find(x => x !== id)); }
function doSocial(a, b, D) {
  const r = rel(a, b), ok = socialSuccess(a, b, D, r);
  const mul = (hasTrait(a, 'social') ? 1.2 : 1) * (hasTrait(a, 'enstoring') ? .8 : 1);
  const soc = D.soc * (hasRew(a, 'r_fjaril') ? 1.5 : 1);
  if (ok) {
    r.met = 1; r.f = clamp(r.f + D.f * mul, -100, 100); if (D.r) r.r = clamp(r.r + D.r * (hasTrait(a, 'romantisk') ? 1.3 : 1), 0, 100);
    a.needs.socialt = clamp(a.needs.socialt + soc, 0, 100); b.needs.socialt = clamp(b.needs.socialt + D.soc * .8, 0, 100);
    if (D.fun) { a.needs.noje = clamp(a.needs.noje + D.fun, 0, 100); b.needs.noje = clamp(b.needs.noje + D.fun * .7, 0, 100); }
    if (D.mood) { addMood(a, D.mood); if (!D.mean) addMood(b, D.mood); else addMood(b, 'brak'); }
    if (D.skill) gainSkill(a, D.skill, 15);
    else gainSkill(a, 'charm', 4);
    bubble(a, D.mean ? '😤' : D.g === 'Romantisk' ? '💖' : '😄', 2.5, 'say'); bubble(b, D.mean ? '😠' : D.g === 'Romantisk' ? '😍' : '😊', 2.5, 'say');
    if (D.set) {
      if (D.set === 'partner') { r.st = 'partner'; toast(`${a.name} och ${b.name} är nu ett par!`, '💞'); logEv(`${a.name} och ${b.name} blev ett par.`); }
      if (D.set === 'forlovad') { r.st = 'forlovad'; toast(`${b.name} sa JA! ${a.name} och ${b.name} är förlovade.`, '💍'); logEv(`${a.name} och ${b.name} förlovade sig.`); sfx('wish'); }
      if (D.set === 'gift') { const hs = a.role === 'hh' ? a : b, ot = hs === a ? b : a; if (typeof evFire === 'function' && hs.role === 'hh') evFire('brollop', hs, { pid: ot.id, pname: ot.name }); r.st = 'gift'; toast(`${a.name} och ${b.name} har gift sig!`, '💒'); logEv(`${a.name} och ${b.name} gifte sig.`); if (typeof chron === 'function' && (a.role === 'hh' || b.role === 'hh')) chron('💒', `${a.name} och ${b.name} gifte sig.`, 10); confetti(a); sfx('wish'); if (b.role === 'hh' && a.role === 'hh') b.sur = a.sur; }
      if (D.set === 'ex') { r.st = 'ex'; addMood(b, 'dumpad'); addMood(a, 'brak'); toast(`${a.name} gjorde slut med ${b.name}.`, '💔'); logEv(`${a.name} och ${b.name} gjorde slut.`); }
    }
    if (D.id === 'flytta') {
      if (hh().length >= 8) toast('Huset är fullt – max åtta personer.', '🏠');
      else { moveIn(b); toast(`${b.name} flyttar in hos familjen ${G.name}!`, '🏠'); logEv(`${b.name} flyttade in.`); }
    }
    if (D.id === 'hejda') { b.q = []; b.cur = null; queue(b, A.leave()); }
    if (D.id === 'halsa') { b.role === 'walker' && inviteWalker(b); }
    emit(a, 'social', { id: D.id, t: b.id });
  } else {
    r.met = 1; r.f = clamp(r.f - 4, -100, 100); if (D.r) r.r = clamp(r.r - 6, 0, 100);
    a.needs.socialt = clamp(a.needs.socialt + soc * .3, 0, 100);
    bubble(a, '😳', 2.5, 'say'); bubble(b, D.g === 'Romantisk' ? '🙅' : '😒', 2.5, 'say');
    if (D.g === 'Romantisk') { addMood(a, 'avvisad'); if (!D.fx) toast(`${b.name} var inte intresserad av ${a.name}s ${D.n.toLowerCase()}.`, '🙅'); }   // val med fx har egen text
    else if (D.id === 'skamta') toast(`${b.name} tyckte inte att skämtet var roligt.`, '😑');
  }
  if (b.role === 'hh' || a.role === 'hh') sfx(ok ? 'social' : 'fail');
}
function moveIn(b) {
  b.role = 'hh'; b.leaveAt = null; b.q = []; b.cur = null;
  G.npcs = G.npcs.filter(n => n.id !== b.id);
  if (!b.wishes) b.wishes = []; refillWishes(b, true);
  if (b.stage === 'barn' || b.stage === 'tonaring') b.school = b.school || { perf: 50 };
}

// ---- pengar ----------------------------------------------------------------------------------
function spend(v, check = true) {
  if (check && G.money < v) { toast('Inte tillräckligt med pengar!', '💸'); sfx('fail'); return false; }
  G.money -= v; G.money = Math.max(G.money, -999999); moneyFx(-v); return true;
}
function earn(v) { G.money += v; G.stats.earned = (G.stats.earned || 0) + v; moneyFx(v); sfx('money'); }
function payBills() {
  const tot = G.bills.reduce((a, b) => a + b.amt, 0);
  if (!tot) { toast('Inga räkningar att betala just nu.', '📭'); return; }
  if (G.money < tot) { toast(`Räkningarna är på ${kr(tot)} – det har ni inte råd med just nu.`, '💸'); return; }
  spend(tot, false); G.bills = []; if (!G.power) { G.power = true; toast('Strömmen är tillbaka!', '💡'); }
  toast(`Räkningar på ${kr(tot)} är betalda.`, '🧾'); logEv(`Räkningar på ${kr(tot)} betalades.`);
}

// ---- jobb och skola ---------------------------------------------------------------------------
function jobToday(s, t = G.t) {
  if (holidayOf(t) || s.sickDay === dayOf(t)) return null;
  if (s.job) { const C = CAREERS[s.job.c]; if (C.days.includes(weekday(t))) return { start: C.start, hrs: C.hrs, k: 'work' }; }
  if (s.school && SCHOOL[s.stage] && weekday(t) >= 1 && weekday(t) <= 5) return { start: SCHOOL[s.stage].start, hrs: SCHOOL[s.stage].hrs, k: 'school' };
  return null;
}
function commutePhases(s, a) {
  const gx = 9 + rnd(2);
  return [
    { k: 'walk', goals: [[gx, SIDEWALK], [gx - 1, SIDEWALK], [gx + 1, SIDEWALK]] },
    { k: 'do', dur: 2, anim: 'wave', e: a.k === 'work' ? '🚗' : '🚌', start: () => spawnCar(a.k === 'work' ? 'car' : 'bus', s, a.k === 'work' ? carColFor(s, 'work') : null) },
    { k: 'fn', fn: (s2) => {
      const J = jobToday(s2) || { start: hourOf(), hrs: 6 }; const end = dayOf() * 1440 + (J.start + J.hrs) * 60;
      s2.state = 'away'; s2.awayKind = a.k; s2.awayUntil = Math.max(end, G.t + 60); s2.awayStart = G.t; s2.q = []; s2.carry = null;
      if (a.k === 'work') { s2.job.went = dayOf(); }
      else s2.school.went = dayOf();
    } }
  ];
}
function returnHome(s) {
  s.state = 'here'; s.x = 9.5 + rnd(2); s.y = SIDEWALK + .5; s.pose = 'stand';
  const hrs = (G.t - (s.awayStart || G.t)) / 60, m = s.mood;
  if (s.awayKind === 'work' || s.awayKind === 'school' || (typeof TRIPS !== 'undefined' && TRIPS[s.awayKind] && TRIPS[s.awayKind].car)) { const col = carColFor(s, s.awayKind); spawnCar(s.awayKind === 'work' || col ? 'car' : 'bus', null, col); }
  if (s.awayKind === 'work' && s.job) {
    const C = CAREERS[s.job.c], eff = s.job.effort || 'normal';
    const pay = Math.round(C.pay[s.job.lvl] * hrs * (1 + s.job.perf / 400) * (1 + (s.job.raise || 0)));
    earn(typeof skattLon === 'function' ? skattLon(pay) : pay);      // skatten dras vid utbetalningen (skatt.js)
    let gain = (m > 25 ? 15 : m > -10 ? 10 : m > -35 ? 3 : -6) * (eff === 'hard' ? 1.5 : eff === 'lugn' ? .4 : 1);
    if (hasTrait(s, 'ambitios')) gain *= 1.3; if (hasRew(s, 'r_raket')) gain *= 1.4;
    const sk = C.sk.reduce((a, k) => a + s.skills[k], 0) / C.sk.length; gain += sk * .8;
    if (gain > 0) gain /= 1 + s.job.lvl * .5;   // högre tjänster tar längre tid (nivå 5 efter ca 60 dagar)
    s.job.perf = clamp(s.job.perf + gain, 0, 100);
    if (eff === 'hard') { s.needs.energi = clamp(s.needs.energi - 15, 0, 100); s.needs.noje = clamp(s.needs.noje - 10, 0, 100); }
    if (eff === 'lugn') { s.needs.noje = clamp(s.needs.noje + 10, 0, 100); }
    addMood(s, gain > 10 ? 'arbetsdag_bra' : gain < 3 ? 'arbetsdag_dalig' : 'arbetsdag_bra', gain > 3 ? 1 : 1);
    logEv(`${s.name} kom hem från jobbet och tjänade ${kr(pay)}.`);
    toast(`${s.name} är hemma från jobbet: +${kr(pay)}`, C.e, s);
    // befordran
    const need = Math.min(10, s.job.lvl + 1) * 1.2;
    if (s.job.perf >= 100 && s.job.lvl < 5) {
      if (sk >= need * .8 || s.job.lvl < 1) {
        s.job.lvl++; s.job.perf = 25; addMood(s, 'befordrad'); emit(s, 'promo', {}); sfx('wish'); confetti(s);
        const bonus = C.pay[s.job.lvl] * 5; earn(bonus);
        toast(`${s.name} blev befordrad till ${C.t[s.job.lvl]}! Bonus ${kr(bonus)}.`, '📈', s); logEv(`${s.name} befordrades till ${C.t[s.job.lvl]}.`); if (s.job.lvl >= 5 && typeof chron === 'function') chron('🏅', `${s.name} nådde toppen som ${C.t[s.job.lvl]}.`, 15);
        notify(`${s.name} blev befordrad till ${C.t[s.job.lvl]}!`);
      } else { s.job.perf = 90; if (s.job.skWarn !== s.job.lvl) s.job.skWarn = s.job.lvl, toast(`${s.name} behöver bli bättre på ${C.sk.map(k => SKILLS.find(x => x[0] === k)[1].toLowerCase()).join(' och ')} för att bli befordrad.`, '📚', s); }
    }
  } else if (typeof TRIPS !== 'undefined' && TRIPS[s.awayKind]) { tripHome(s);
  } else if (s.awayKind === 'promenad') { petWalkHome(s); s.awayKind = null; s.awayUntil = null; return;
  } else if (s.awayKind === 'school' && s.school) {
    const gain = (m > 18 ? 8 : m > -20 ? 4 : -4) + (s.hw === dayOf() - 1 || s.hw === dayOf() ? 6 : -8);
    s.school.perf = clamp(s.school.perf + gain, 0, 100);
    if (s.school.perf >= 80) addMood(s, 'skolbra');
    toast(`${s.name} är hemma från skolan. Betyg: ${grade(s.school.perf)}`, '🎒', s);
  }
  if (!(typeof TRIPS !== 'undefined' && TRIPS[s.awayKind] && TRIPS[s.awayKind].fresh && s.awayKind !== null && hrs > 12)) {
  s.needs.hunger = clamp(s.needs.hunger - hrs * 3, 5, 100); s.needs.energi = clamp(s.needs.energi - hrs * 4, 5, 100);
  s.needs.hygien = clamp(s.needs.hygien - hrs * 3, 5, 100); s.needs.noje = clamp(s.needs.noje - hrs * 3, 5, 100);
  s.needs.socialt = clamp(s.needs.socialt + 15, 0, 100); s.needs.blasa = clamp(s.needs.blasa - 10, 35, 100);
  if ((s.awayKind === 'school' || s.awayKind === 'work') && hrs >= 4) { s.needs.hunger = clamp(s.needs.hunger + 30, 0, 100); if (typeof healthEat === 'function') healthEat(s, s.awayKind === 'school' ? 60 : 50); }   // lunch i skolan eller på jobbet
  }
  s.awayKind = null; s.awayUntil = null;
  const door = frontDoor(); queue(s, A.go(door[0], door[1]));
}
const grade = p => p >= 90 ? 'A' : p >= 75 ? 'B' : p >= 60 ? 'C' : p >= 45 ? 'D' : p >= 30 ? 'E' : 'F';
function frontDoor() {
  for (let y = LOT_H - 1; y > 0; y--) for (let x = 0; x < W; x++) { const w = G.lot.hw[y][x]; if (w && w[0] === 2 && roomAt(x, y) === 0 && roomAt(x, y - 1) > 0) return [x, y]; }
  return [9, 10];
}
// pension per dag: halva den genomsnittliga dagslönen (lönen per arbetsvecka delad på sju dagar)
const PEN_GARANTI = 270;   // garantipension per dag för äldre som aldrig fått tjänstepension
const penOf = (C, lvl) => Math.round(C.pay[lvl] * C.hrs * (C.days || [1, 2, 3, 4, 5]).length / 7 * .5);
function takeJob(s, c) {
  s.job = { c, lvl: 0, perf: 30, effort: 'normal' };
  emit(s, 'job', {}); toast(`${s.name} fick jobb som ${CAREERS[c].t[0]}! Första dagen: ${CAREERS[c].days.map(d => WEEKDAYS[d].slice(0, 3)).join(', ')} kl ${CAREERS[c].start}.`, CAREERS[c].e, s);
  logEv(`${s.name} började jobba som ${CAREERS[c].t[0]}.`);
}
function quitJob(s) { if (!s.job) return; logEv(`${s.name} sa upp sig från jobbet som ${CAREERS[s.job.c].t[s.job.lvl]}.`); s.job = null; }

// ---- fordon (bara för syns skull) ---------------------------------------------------------------
const CARS = [];
// polisen hämtas av en polisbil, taxichauffören av en taxi och den som kommer hem från sjukhuset åker taxi
function carColFor(s, kind) {
  if (kind === 'work') return s && s.job && CAREERS[s.job.c] && CAREERS[s.job.c].car || null;
  const T = typeof TRIPS !== 'undefined' && TRIPS[kind]; return T && T.carC || null;
}
function spawnCar(kind, s, col) { const c = { kind, x: -3, stop: 9.5, wait: s ? 1.4 : .8, t: 0, sim: s ? s.id : null, c: col || pick(['#e2553f', '#3fa7d6', '#f2a541', '#5fbf6f', '#a05bd6']) }; CARS.push(c); return c; }
function tickCars(rdt) {
  for (const c of CARS) {
    if (c.x < c.stop - .05 && !c.left) { c.x = Math.min(c.stop, c.x + rdt * 7); }
    else if (!c.left) { c.t += rdt; if (c.t > c.wait && !c.hold) c.left = 1; }
    else c.x += rdt * 9;
  }
  for (let i = CARS.length - 1; i >= 0; i--) if (CARS[i].x > W + 6) CARS.splice(i, 1);
}

// ---- besökare och grannar ----------------------------------------------------------------------
function makeNpcs() {
  G.npcs = [];
  const add = (st, o = {}) => { const n = newSim({ stage: st, role: 'npc', ...o }); n.age = rnd(STAGES[st].days); delete n.x; G.npcs.push(n); return n; };
  const used = new Set(), sur = () => { const x = pick(SURNAMES.filter(y => !used.has(y) && y !== G.name)) || pick(SURNAMES); used.add(x); return x; };
  const pair = (st1, st2, S) => { const a = add(st1, { sur: S }), b = add(st2, { sur: S, g: a.g === 'k' ? 'm' : 'k' }), r = rel(a, b); r.st = 'gift'; r.f = 72; r.r = 70; r.met = 1; return [a, b]; };
  // barnfamiljer: två föräldrar och ett eller två barn, så att det alltid finns barn i stan
  for (const kids of [['barn', 'barn'], ['barn', 'tonaring'], ['bebis', 'barn']]) {
    const S = sur(), [a, b] = pair(pick(['ung', 'vuxen', 'vuxen']), pick(['ung', 'vuxen']), S);
    for (const k of kids) add(k, { sur: S, parents: [a.id, b.id] });
  }
  // ett pensionärspar och några ensamstående
  pair('aldre', 'aldre', sur());
  for (const st of ['ung', 'ung', 'vuxen', 'aldre']) add(st, { sur: sur() });
}
function npcSpawn(n, role) {
  if (G.sims.some(s => s.id === n.id)) return null;
  const s = JSON.parse(JSON.stringify(n));
  s.role = role; s.x = chance(.5) ? .5 : W - .5; s.y = SIDEWALK + .5; s.q = []; s.cur = null; s.path = null; s.state = 'here'; s.moodlets = s.moodlets || [];
  s.needs = { hunger: 60 + rnd(30), energi: 60 + rnd(30), hygien: 70 + rnd(30), blasa: 60 + rnd(30), noje: 50 + rnd(30), socialt: 40 + rnd(30), komfort: 60 + rnd(30) };
  G.sims.push(s); return s;
}
function despawn(s) {
  release(s);
  if (s.role !== 'hh') { const n = G.npcs.find(x => x.id === s.id); if (n) { n.skills = s.skills; n.look = s.look; } }
  G.sims = G.sims.filter(x => x !== s);
  if (G.sel === s.id) G.sel = (hh()[0] || {}).id;
}
function inviteWalker(s) { s.role = 'guest'; s.leaveAt = G.t + 150 + rnd(120); s.q = []; s.cur = null; s.path = null; bubble(s, '😊', 2); }
function inviteNpc(n, delay = 30) { G.arrivals.push({ id: n.id, at: G.t + delay, inv: 1 }); emit(selSim(), 'invite', {}); }
function tickArrivals() {
  for (let i = G.arrivals.length - 1; i >= 0; i--) {
    const a = G.arrivals[i]; if (G.t < a.at) continue; G.arrivals.splice(i, 1);
    if (a.pizza) { spawnDelivery(); continue; }
    const n = G.npcs.find(x => x.id === a.id); if (!n) continue;
    const s = npcSpawn(n, 'guest'); if (!s) continue;
    s.leaveAt = G.t + (a.party ? 360 : 180 + rnd(120));
    if (typeof A.doorwait === 'function' && !a.ok) { s.stay = s.leaveAt - G.t; s.party = 0; s.door = 'coming'; s.arr = { party: a.party, welcome: a.welcome, inv: a.inv || a.party ? 1 : 0 }; queue(s, A.doorwait()); continue; }
    const d = frontDoor(); queue(s, A.go(d[0], d[1] - 1));
    toast(`${s.name} har kommit på besök!`, '🔔'); sfx('bell');
  }
}
function spawnDelivery() {
  const n = newSim({ stage: 'ung', role: 'service', name: pick(['Pizzabud-Pelle', 'Pizzabud-Paula', 'Pizzabud-Pim']) });
  n.look.outfit = 'tshirt'; n.look.oc = 0; n.id = ++G.nid; n.x = .5; n.y = SIDEWALK + .5; n.service = 'pizza';
  G.sims.push(n);
  const d = frontDoor();
  n.q.push({ k: 'go', x: d[0], y: d[1], n: 'Leverera', e: '🍕', uid: ++G.nid });
  n.q.push({ k: 'use', it: '_deliver', uid: ++G.nid });
}
function tickWalkers() {
  const h = hourOf();
  if (h < 7 || h > 21) return;
  if (G.sims.filter(s => s.role === 'walker').length >= 2) return;
  if (!chance(.012)) return;
  const n = pick(G.npcs.filter(x => !G.sims.some(s => s.id === x.id)));
  if (!n) return;
  const s = npcSpawn(n, 'walker'); if (!s) return;
  const tx = s.x < 1 ? W - 1 : 0;
  s.path = [[tx + .5, SIDEWALK + .5]]; s.anim = 'walk';
}

// ---- fri vilja ---------------------------------------------------------------------------------
const wN = n => Math.pow(clamp((100 - n) / 100, 0, 1), 2.2) * 3 + .02;
// fri vilja i tre lägen (G.set.fw = på/av, G.set.fwl = 'behov' eller 'full'):
//   av: bara nödfall (toa och sömn i sista stund) · behov: sköter behoven, sömnen, maten och jobbet men väljer inga hobbyer,
//   färdigheter, livsmål eller grannhjälp själv · full: allt
const fwLv = () => !G.set.fw ? 'av' : G.set.fwl === 'behov' ? 'behov' : 'full';
const FW_BEH_IT = new Set(['sova', 'toa', 'dusch', 'bada', 'tvatta_hander', 'ta_medicin', 'snack']);
const fwBehOk = (s, id, I) => FW_BEH_IT.has(id) || id.startsWith('tupplur') || Object.entries(I.eff || {}).some(([k, v]) => v > 0 && s.needs[k] < 45);
function autoChoose(s) {
  const opts = [];
  const isGuest = s.role === 'guest', beh = s.role === 'hh' && fwLv() === 'behov';
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D.it || o.hidden) continue;
    const [cx, cy] = objCenter(o), dist = Math.hypot(cx - s.x, cy - s.y) + Math.abs(objLv(o) - (s.lv | 0)) * 6;
    for (const id of D.it) {
      const I = IT[id]; if (!I.auto) continue;
      if (!itAllowed(s, id, o)) continue;
      if (beh && !fwBehOk(s, id, I)) continue;
      if (id === 'sova' && (s.needs.energi > 55 || (!isNight() && s.needs.energi > 30))) continue;
      if (id === 'sova' && isAdult(s) && D.kid) continue;
      if (id === 'sova' && isGuest) continue;
      if (id.startsWith('tupplur') && (s.needs.energi > 35 || (isNight() && s.needs.energi <= 55 && G.objs.some(b => OBJ[b.t].it && OBJ[b.t].it.includes('sova') && !(OBJ[b.t].kid && isAdult(s)) && chooseSlot(s, b) != null)))) continue;   // på natten sover man i sängen om någon är ledig, annars i soffan
      if (id === 'toa' && s.needs.blasa > 65) continue;
      if (id === 'dusch' && s.needs.hygien > 70) continue;
      if (D.use && chooseSlot(s, o) == null && !['tv', 'tvspel', 'las', 'las_kok'].includes(id)) continue;
      if (D.use && s.role === 'hh' && !withLv(objLv(o), () => objReach(reachCached(), o))) continue;   // står något i vägen: välj något annat
      let sc = 0;
      const eff = I.eff || {}; const dur = I.dur || 60;
      for (const k in eff) if (eff[k] > 0) sc += wN(s.needs[k]) * Math.min(100 - s.needs[k], eff[k] * dur);
      if (id === 'sova') sc += wN(s.needs.energi) * 120;
      if (I.skill && !beh) sc += 6 + (s.asp === 'kunskap' ? 6 : 0);
      if (id === 'vattna') sc = 15 + (55 - o.water);
      if (id === 'fyll_skal') sc = bowlScore(s, o);
      if (I.score) sc = I.score(s, o);
      if (I.bonus) sc += I.bonus(s, o);
      if (id === 'rakningar') { const tot = G.bills.reduce((a, b) => a + b.amt, 0); sc = G.bills.length && G.money >= tot && (G.bills.length >= 2 || (typeof QUIET !== 'undefined' && QUIET)) ? 40 + 20 * G.bills.length : 0; }
      if (id === 'laxor') sc = s.hw === dayOf() ? 0 : hourOf() >= 14 && hourOf() < 21 ? 60 : 4;
      sc *= 1 + (lvOf(o.t) - 1) * .15; // bättre möbler lockar mer
      // egenskaper
      const T = (t, m) => { if (hasTrait(s, t)) sc *= m; };
      if (['las', 'las_kok'].includes(id)) T('bokmal', 2);
      if (I.traits) for (const [t, m] of I.traits) T(t, m);
      if (id === 'trana' || id === 'dansa') { T('aktiv', 2); T('lat', .3); }
      if (['tv', 'tupplur_soffa', 'sitta'].includes(id)) T('lat', 1.6);
      if (['gitarr', 'piano'].includes(id)) { T('musikalisk', 2); T('kreativ', 1.3); }
      if (id === 'mala') T('kreativ', 2);
      if (['schack', 'tvspel', 'dator_spela'].includes(id)) T('genialisk', 1.5);
      if (id === 'snack') T('matalskare', 1.5);
      if (['dusch', 'bada', 'tvatta_hander'].includes(id)) { T('prydlig', 1.6); T('slarvig', .5); }
      if (I.cost && G.money < I.cost) continue;
      sc = sc / (1 + dist / 14) * (.8 + Math.random() * .4);
      if (sc > 1) opts.push({ sc, a: A.use(o, id) });
    }
  }
  // laga mat om hungrig (bara familjen)
  // vuxna lagar också mat när ett barn hemma är hungrigt (och då till alla)
  const kidH = !isGuest && isAdult(s) ? Math.min(100, ...hh().filter(k => k.stage === 'barn' && present(k)).map(k => k.needs.hunger + 10)) : 100;
  if (!isGuest && (s.needs.hunger < 55 || kidH < 55) && stageIdx(s) >= 2) {
    const f = nearestObj(s, 'laga');
    const food = G.food.find(x => !x.spoiled && x.n > 0);
    if (food && s.needs.hunger < 55) opts.push({ sc: wN(s.needs.hunger) * 110, a: A.serving(food) });
    else if (!food && f && G.objs.some(o => OBJ[o.t].stove) && G.power) { const hu = Math.min(s.needs.hunger, kidH); opts.push({ sc: wN(hu) * 85 * (hasTrait(s, 'matalskare') ? 1.4 : 1), a: A.use(f, (kidH < 55 || chance(.35)) && hh().filter(present).length > 1 ? 'grupp' : 'laga') }); }
  }
  if (!isGuest && s.needs.hunger < 50 && stageIdx(s) === 1) { const food = G.food.find(x => !x.spoiled && x.n > 0); if (food) opts.push({ sc: wN(s.needs.hunger) * 110, a: A.serving(food) }); }   // barn lagar inte mat men tar av det som finns
  if (isGuest && s.needs.hunger < 50) { const food = G.food.find(x => !x.spoiled && x.n > 0); if (food) opts.push({ sc: wN(s.needs.hunger) * 110, a: A.serving(food) }); }
  // bebisar
  if (!isGuest && stageIdx(s) >= 2) for (const o of G.objs) if (o.baby) { const b = simById(o.baby); if (!b) continue; for (const [k, id] of [['hunger', 'b_mata'], ['hygien', 'b_blojor'], ['socialt', 'b_gosa'], ['energi', 'b_vagga']]) if (b.needs[k] < 45) opts.push({ sc: (60 - b.needs[k]) * 3, a: A.use(o, id) }); }
  // sällskap
  if (s.needs.socialt < (beh ? 45 : 70) || isGuest) {
    for (const t of G.sims) {
      if (t === s || !present(t) || t.stage === 'bebis' || t.role === 'service' || t.role === 'walker' || (t.cur && t.cur.k === 'social') || asleep(t)) continue;
      const d = Math.hypot(t.x - s.x, t.y - s.y); if (d > 12) continue;
      const r = rel(s, t);
      const cands = SOCIAL.filter(D => D.req(r, s, t) && !D.set && !D.noAuto && !['flytta', 'hejda', 'brak', 'slut'].includes(D.id));
      if (!cands.length) continue;
      const fresh = typeof sxRecent === 'function' ? cands.filter(D => !sxRecent(r, D.id)) : cands;
      let D = pick(fresh.length ? fresh : cands);
      if (r.f < -30 && chance(.3)) D = SOCIAL.find(x => x.id === 'brak');
      let sc = wN(s.needs.socialt) * 45 * (hasTrait(s, 'social') ? 1.6 : 1) * (hasTrait(s, 'enstoring') ? .4 : 1) / (1 + d / 10) + (isGuest ? 6 : 0);
      if (D.g === 'Romantisk' && !hasTrait(s, 'romantisk') && r.st == null) sc *= .3;
      opts.push({ sc, a: A.social(t, D.id) });
    }
  }
  if (typeof petOptions === 'function') petOptions(s, opts, isGuest);
  if (typeof healthOptions === 'function' && !isGuest && (!beh || s.ill)) healthOptions(s, opts);
  if (typeof socialOptions === 'function' && !isGuest) socialOptions(s, opts);
  if (typeof hobbyOptions === 'function' && !isGuest && !beh) hobbyOptions(s, opts);
  if (typeof lmOptions === 'function' && !isGuest && !beh) lmOptions(s, opts);
  // städa
  if (!isGuest && stageIdx(s) >= 2) {
    for (const p of G.puddles) opts.push({ sc: hasTrait(s, 'prydlig') ? 30 : hasTrait(s, 'slarvig') ? 2 : 10, a: A.mop(p) });
    for (const f of G.food) if (f.spoiled) opts.push({ sc: hasTrait(s, 'prydlig') ? 30 : 8, a: A.toss(f) });
  }
  if (!opts.length) return null;
  opts.sort((a, b) => b.sc - a.sc);
  const top = opts.slice(0, 3), tot = top.reduce((a, b) => a + b.sc, 0);
  let r = Math.random() * tot; for (const o of top) { r -= o.sc; if (r <= 0) return o.a; }
  return top[0].a;
}
function urgent(s) {
  if (s.needs.blasa < 12) { const o = nearestObj(s, 'toa'); if (o) return A.use(o, 'toa'); }
  if (s.needs.energi < 8 && s.role === 'hh') { const o = nearestObj(s, 'sova', x => (!OBJ[x.t].kid || !isAdult(s)) && chooseSlot(s, x) != null) || nearestObj(s, 'sova', x => chooseSlot(s, x) != null); if (o) return A.use(o, 'sova'); }
  if (s.needs.hunger < 15) {
    const food = G.food.find(x => !x.spoiled && x.n > 0); if (food) return A.serving(food);
    const o = nearestObj(s, 'snack'); if (o) return A.use(o, 'snack');
  }
  return null;
}

// fri vilja inför jobbet eller skolan: toaletten och duschen först (de sista 2,5 timmarna innan man åker)
function prepAct(s) {
  if (!G.set.fw || s.role !== 'hh') return null;
  const J = jobToday(s); if (!J) return null;
  const leaveM = J.start * 60 - 30, mod = minOfDay(), went = J.k === 'work' ? s.job?.went : s.school?.went;
  if (went === dayOf() || mod < leaveM - 150 || mod >= leaveM) return null;
  if (s.needs.blasa < 60) { const o = nearestObj(s, 'toa'); if (o) return A.use(o, 'toa'); }
  if (s.needs.hygien < 50) { const o = nearestObj(s, 'dusch') || nearestObj(s, 'bada'); if (o) return A.use(o, nearestObj(s, 'dusch') ? 'dusch' : 'bada'); }
  // bebisen matas och byts på innan man går (sist, så att det räcker så länge som möjligt)
  if (isAdult(s) && mod >= leaveM - 75) for (const o of G.objs) { const b = o.baby && simById(o.baby); if (!b || G.sims.some(x => x !== s && x.cur && x.cur.obj === o.id)) continue; for (const [k, id] of [['hunger', 'b_mata'], ['hygien', 'b_blojor']]) if (b.needs[k] < 80) return A.use(o, id); }
  return null;
}

// väckningstid i minuter: två timmar före jobbet eller skolan (5–8), annars 7:30 (barn 6:30, äldre 6:30)
function vaknTid(s) { const J = s.role === 'hh' && minOfDay() < 12 * 60 ? jobToday(s) : null; return J ? clamp(J.start * 60 - 120, 300, 480) : s.stage === 'barn' || s.stage === 'aldre' ? 390 : 450; }
function sovKlar(s) {
  const e = s.needs.energi, m = minOfDay();
  if (m >= 11 * 60 && m < 20 * 60) return e >= 70;                          // en vila på dagen eller efter jobbet tar inte hela kvällen
  return e >= 90 && m >= vaknTid(s) && m < 21 * 60;
}
// fri vilja kvällen före en arbets- eller skoldag: lägg dig i tid. Senast så att energin hinner bli full till två timmar
// före start (sömnen ger 0,21 energi per minut, minst sju timmar och en kvart), och aldrig senare än en vanlig läggdags (barn 20:30, tonåring 22:30, vuxen 23:30).
// Den som är riktigt smutsig duschar först.
const BED_AT = { barn: 20.5 * 60, tonaring: 22.5 * 60 };
function bedAct(s) {
  if (!G.set.fw || s.role !== 'hh' || s.stage === 'bebis') return null;
  const mod = minOfDay(), kvall = mod >= 17 * 60, J = jobToday(s, kvall ? G.t + 1440 : G.t); if (!J) return null;
  const wake = J.start * 60 - 120 + (kvall ? 1440 : 0), need = Math.max((100 - s.needs.energi) / .21 + 30, 435);
  if (!kvall && mod >= 5 * 60) return null;   // på morgonen lägger man sig inte igen
  const bed = Math.min(wake - need, kvall ? BED_AT[s.stage] ?? 23.5 * 60 : 0);   // efter midnatt har läggdags redan passerat
  if (mod < bed || mod >= wake) return null;   // (efter läggdags lägger man sig igen även om man vaknat utvilad, t.ex. efter ett toabesök)
  if (s.needs.hygien < 35) { const d = nearestObj(s, 'dusch'); if (d) return A.use(d, 'dusch'); }   // smutsig: duscha först
  const o = nearestObj(s, 'sova', x => (!OBJ[x.t].kid || !isAdult(s)) && chooseSlot(s, x) != null) || nearestObj(s, 'sova', x => chooseSlot(s, x) != null); return o ? A.use(o, 'sova') : null;
}

// ---- huvudsimulering -----------------------------------------------------------------------------
function simStep(dt) {
  G.t += dt;
  const m0 = Math.floor(G.t - dt), m1 = Math.floor(G.t);
  for (const s of [...G.sims]) tickSimLv(s, dt);
  if (typeof tickPets === 'function') tickPets(dt);
  if (m1 !== m0) minuteTick();
}
function decaySim(s, dt) {
  const sleep = s.pose === 'lie' && s.anim === 'sleep';
  for (const [k] of NEEDS) {
    let d = DECAY[k];
    if (k === 'komfort') { if (['sit', 'lie', 'bath'].includes(s.pose)) d *= .5; else if (s.anim !== 'walk' && !s.cur) d *= .5; }   // även en stol blir obekväm till slut
    if (k === 'energi') { if (sleep) continue; if (hasTrait(s, 'lat')) d *= .8; if (hasRew(s, 'r_sovare')) d *= .75; if (s.stage === 'barn') d *= 1.15; }
    if (k === 'hunger') { if (hasTrait(s, 'matalskare')) d *= 1.2; if (hasRew(s, 'r_mage')) d *= .75; if (sleep) d *= .5; }
    if (k === 'hygien') { if (hasRew(s, 'r_fraschis')) d *= .7; }
    if (k === 'blasa') { if (hasRew(s, 'r_blasa')) d *= .7; if (sleep) d *= .45; }
    if (k === 'socialt') { if (hasTrait(s, 'social')) d *= 1.4; if (hasTrait(s, 'enstoring')) d *= .5; if (s.role === 'guest') d *= .5; if (sleep) d *= .2; }
    if (k === 'noje' && sleep) d *= .2;
    if (s.stage === 'aldre') d *= .9;
    s.needs[k] = clamp(s.needs[k] - d * dt, 0, 100);
  }
}
function tickSim(s, dt) {
  if (s.state === 'away') { if (G.t >= s.awayUntil) returnHome(s); return; }
  if (s.stage === 'bebis') return tickBaby(s, dt);
  if (s.role === 'walker') {
    if (s.lockUntil > G.t) { s.anim = 'talk'; return; }
    moveAlong(s, dt);
    if (!s.path || !s.path.length) despawn(s);
    return;
  }
  decaySim(s, dt);
  if (s.lockUntil && G.t < s.lockUntil) { if (s.anim === 'walk') s.anim = 'talk'; return; }
  if (s.lockUntil) { s.lockUntil = 0; if (s.anim === 'talk' && !s.cur) s.anim = null; }
  // nödsituationer
  if (s.needs.blasa <= 0 && s.cur?.it !== 'toa') {
    s.needs.blasa = 100; s.needs.hygien = 0; addMood(s, 'olycka'); clearQueue(s);
    G.puddles.push({ x: clamp(Math.floor(s.x), 0, W - 1), y: clamp(Math.floor(s.y), 0, SIDEWALK), lv: s.lv | 0 }); worldDirty = true;
    bubble(s, '😳', 4); toast(`Oj då! ${s.name} hann inte till toaletten.`, '💦', s); notify(`${s.name} hann inte till toaletten!`);
    if (s.role === 'guest') queue(s, A.leave());
  }
  if (s.needs.energi <= 0 && !(s.pose === 'lie') && s.role === 'hh') {
    clearQueue(s); addMood(s, 'svimmade'); toast(`${s.name} somnade på golvet av ren utmattning.`, '😵', s); s.cur = null; queue(s, A.passout(), true); if (typeof onPassout === 'function') onPassout(s);
  }
  if (s.needs.hunger <= 0 && s.role === 'hh' && !s.starveWarn) {
    s.starveWarn = 1; s.needs.hunger = 30; toast(`${s.name}s mage kurrade så högt att grannen kom över med en macka.`, '🥪', s); notify(`${s.name} är vrålhungrig!`);
  } else if (s.needs.hunger > 40) s.starveWarn = 0;
  if (s.role === 'guest' && s.energiLeave !== 1 && (s.needs.energi < 15 || G.t > s.leaveAt || (hourOf() >= 23.5 && !s.party))) { s.energiLeave = 1; s.q = []; cancelCur(s); queue(s, A.leave()); toast(`${s.name} går hem nu.`, '👋'); }
  if (s.role === 'service') return tickService(s, dt);
  // handling
  if (!s.cur && s.q.length) startAction(s, s.q.shift());
  if (s.cur) tickAction(s, dt);
  else if (s.path && s.path.length) moveAlong(s, dt);
  else s.anim = s.anim === 'walk' ? null : s.anim;
}
function tickService(s, dt) {
  if (!s.cur && s.q.length) {
    const a = s.q[0];
    if (a.it === '_deliver') {
      s.q.shift();
      const d = frontDoor(), near = { t: 'brevlada', x: d[0], y: d[1] - 1, r: 0 };
      const tables = G.objs.filter(o => OBJ[o.t].surf && !G.food.some(f => f.on === o.id));
      const anchor = tables.length ? tables.sort((p, q) => Math.hypot(objCenter(p)[0] - d[0], objCenter(p)[1] - d[1]) - Math.hypot(objCenter(q)[0] - d[0], objCenter(q)[1] - d[1]))[0] : null;
      if (anchor) { const [cx, cy] = objCenter(anchor); G.food.push({ id: ++G.nid, x: Math.floor(cx - .01), y: Math.floor(cy - .01), on: anchor.id, z: OBJ[anchor.t].surf, t: G.t, n: 6, q: 70, name: 'Pizza', pizza: 1 }); }
      else G.food.push({ id: ++G.nid, x: d[0], y: d[1] - 1, on: 0, z: 0, t: G.t, n: 6, q: 70, name: 'Pizza', pizza: 1 });
      toast('Pizzan har kommit! Ta en bit från lådan.', '🍕'); bubble(s, '🍕', 3, 'say'); sfx('bell');
      s.q.push(A.leave());
    } else startAction(s, s.q.shift());
  }
  if (s.cur) tickAction(s, dt);
  if (!s.cur && !s.q.length) despawn(s);
}
function tickBaby(b, dt) {
  const crib = G.objs.find(o => o.baby === b.id);
  if (crib) { const [cx, cy] = objCenter(crib); b.x = cx; b.y = cy; }
  const sleeping = b.sleepUntil && G.t < b.sleepUntil;
  b.needs.hunger = clamp(b.needs.hunger - .16 * dt, 0, 100);
  b.needs.hygien = clamp(b.needs.hygien - .12 * dt, 0, 100);
  b.needs.socialt = clamp(b.needs.socialt - (sleeping ? .02 : .1) * dt, 0, 100);
  b.needs.energi = clamp(b.needs.energi + (sleeping ? .25 : -.1) * dt, 0, 100);
  if (!sleeping && b.needs.energi < 15 && isNight()) b.sleepUntil = G.t + 300;
  b.pose = sleeping ? 'lie' : 'stand';
  const low = Math.min(b.needs.hunger, b.needs.hygien, b.needs.socialt, b.needs.energi);
  b.crying = low < 20;
  if (low <= 0) { b.zero = (b.zero || 0) + dt; if (b.zero > 240) { b.zero = 0; for (const k in b.needs) b.needs[k] = 80; spend(500, false); toast(`Mormor kom förbi och tog hand om ${b.name} en stund. Hon tog 500 kr för besväret.`, '👵'); } }
  else b.zero = 0;
}
let lastNotify = {};
function minuteTick() {
  const t = G.t, mod = minOfDay();
  if (worldDirty) rebuildWorld();
  if (Math.floor(t) % 60 === 0 && typeof evHour === 'function') evHour();
  for (const s of G.sims) {
    s.moodlets = s.moodlets.filter(m => m.until > t);
    if (s.state === 'away' || s.role === 'walker') continue;
    calcMood(s);
    // rumskänsla
    if (s.role === 'hh' && Math.floor(t) % 10 === 0) { const R = ROOMINFO[roomAt(s.x, s.y)]; if (R) { if (R.score >= 6) addMood(s, 'fint_rum'); else if (R.score < -1 && roomAt(s.x, s.y) > 0) addMood(s, 'stokigt'); } if (!G.power) addMood(s, 'stromlos'); }
    // fri vilja
    // höll på att inte hinna till toaletten: avbryt det man gör (det som går att avbryta)
    if (G.set.fw && s.role === 'hh' && s.cur && s.needs.blasa < 7 && s.cur.it !== 'toa' && !s.cur.noCancel && s.state === 'here' && !['work', 'school', 'trip'].includes(s.cur.k)) { cancelCur(s, true); }
    if (!s.cur && !s.q.length && s.stage !== 'bebis' && s.role !== 'service' && !(s.lockUntil > t)) {
      const u = urgent(s) || prepAct(s) || bedAct(s);
      if (u && (s.role !== 'hh' || G.set.fw || s.needs.blasa < 6 || s.needs.energi < 4)) queue(s, u);
      else if ((s.role !== 'hh' || G.set.fw) && (s.idle = (s.idle || 0) + 1) > (s.role === 'hh' ? 2 : 1)) {
        s.idle = 0; const a = autoChoose(s);
        if (a) { a.user = false; queue(s, a); }
        else if (chance(.3)) wander(s);
      }
    }
    // varningar
    if (s.role === 'hh' && s.stage !== 'bebis') for (const [k, n] of NEEDS) if (s.needs[k] < 10 && (lastNotify[s.id + k] || -1e9) < t - 720 && !(s.cur && s.cur.it && IT[s.cur.it] && IT[s.cur.it].eff && IT[s.cur.it].eff[k] > 0)) { lastNotify[s.id + k] = t; notify(`${s.name}: ${n.toLowerCase()} är på väg att ta slut!`); }   // inte när det redan ordnas
    if (s.stage === 'bebis' && s.crying && (lastNotify[s.id + 'cry'] || -1e9) < t - 120) { lastNotify[s.id + 'cry'] = t; bubble(s, '😭', 3); notify(`${s.name} gråter!`); }
    // jobb/skola: åk iväg
    if (s.role === 'hh') {
      const J = jobToday(s);
      if (J) {
        const startM = J.start * 60, leaveM = startM - 30, k = J.k;
        const went = k === 'work' ? s.job?.went : s.school?.went;
        if (mod >= leaveM - 60 && mod < leaveM - 59 && went !== dayOf()) toast(`${s.name} ska ${k === 'work' ? 'jobba' : 'till skolan'} om en timme.`, '⏰', s);
        if (mod >= leaveM && mod < startM + 60 && went !== dayOf() && !(s.cur && (s.cur.k === 'work' || s.cur.k === 'school'))) {
          if (s.state === 'here' && !s.q.some(a => a.k === k)) { clearQueue(s); queue(s, k === 'work' ? A.work() : A.school(), true); bubble(s, k === 'work' ? '💼' : '🎒', 3); if (lastNotify['ga' + k] !== dayOf()) { lastNotify['ga' + k] = dayOf(); notify(`${s.name} åker till ${k === 'work' ? 'jobbet' : 'skolan'}.`); } }   // en gång om dagen
        }
        if (mod >= startM + 60 && mod < startM + 61 && went !== dayOf()) {
          if (k === 'work') { s.job.perf = clamp(s.job.perf - 15, 0, 100); addMood(s, 'missade_jobb'); s.job.went = dayOf(); toast(`${s.name} missade jobbet idag. Prestationen sjönk.`, '😬', s); }
          else { s.school.perf = clamp(s.school.perf - 12, 0, 100); s.school.went = dayOf(); toast(`${s.name} skolkade idag!`, '😬', s); }
        }
      }
    }
  }
  // föremål
  if (Math.floor(t) % 30 === 0) {
    for (const o of G.objs) if (OBJ[o.t].plant && o.water != null) { o.water = Math.max(0, o.water - 1.2); if (o.water < 25 && o.water > 23.5) worldDirty = true; }
    for (const f of G.food) if (!f.spoiled && t - f.t > 600) { f.spoiled = 1; worldDirty = true; }
  }
  // stork
  if (G.stork && t >= G.stork.at) { deliverBaby(); }
  if (typeof petMinute === 'function') petMinute();
  if (typeof healthMinute === 'function') healthMinute();
  tickArrivals(); tickWalkers();
  if (mod === 0 || Math.floor(t / 1440) !== Math.floor((t - 1) / 1440)) newDay();
  if (Math.floor(mod) === 9 * 60 && dayOf() % 3 === 2 && G.billDay !== dayOf()) newBill();
  if (Math.floor(t) % 360 === 0) for (const s of hh()) if (s.wishes.length < 3) refillWishes(s);
  if (Math.floor(t) % 5 === 0) aging(5);
}
function wander(s) {
  const r = roomAt(s.x, s.y), tiles = (ROOMINFO[r] || ROOMINFO[0]).tiles.filter(([x, y]) => !OCC[y][x] && Math.hypot(x - s.x, y - s.y) < 6);
  if (!tiles.length) return;
  const [x, y] = pick(tiles); const a = A.go(x, y); a.user = false; a.n = 'Strosa omkring'; queue(s, a);
}
function newBill() {
  G.billDay = dayOf();
  const amt = Math.round((150 + lotValue(true) * .012) / 10) * 10;
  G.bills.push({ amt, at: G.t });
  toast(`Det har kommit en räkning på ${kr(amt)} i brevlådan.`, '📬'); notify(`Räkning på ${kr(amt)} i brevlådan.`);
  if (G.bills.length >= 3 && G.power) { G.power = false; toast('Ni har för många obetalda räkningar – strömmen har stängts av! Betala vid brevlådan.', '🔌'); logEv('Strömmen stängdes av på grund av obetalda räkningar.'); }
}
function newDay() {
  if (G.lastDay === dayOf()) return; G.lastDay = dayOf();
  // vädret
  const se = seasonOf()[0];
  G.weather = se === 'vinter' ? pick(['sno', 'sno', 'moln', 'sol']) : se === 'host' ? pick(['regn', 'moln', 'sol', 'regn']) : se === 'sommar' ? pick(['sol', 'sol', 'sol', 'moln', 'regn']) : pick(['sol', 'moln', 'regn', 'sol']);
  // relationer svalnar
  relPrune();
  for (const k in G.rels) { const r = G.rels[k]; if (r.f > 30 && r.st !== 'familj') r.f -= .6; if (r.r > 20 && !['gift', 'forlovad'].includes(r.st)) r.r -= .6; }
  // royalty
  for (const r of G.royalty) { earn(r.v); r.days--; }
  if (G.royalty.length) toast(`Royalty från böcker: +${kr(G.royalty.reduce((a, b) => a + b.v, 0))}`, '📚');
  G.royalty = G.royalty.filter(r => r.days > 0);
  // högtid
  const hd = holidayOf();
  if (hd) {
    for (const s of hh()) addMood(s, 'hogtid'); toast(`${hd.e} Idag är det ${hd.n}! ${hd.d}`, hd.e); logEv(`Det var ${hd.n}.`);
    const who = hh().find(s => isAdult(s) && s.state !== 'away'); if (who && hd.img && typeof evFire === 'function') evFire('hogtid', who, { ...hd });
  }
  for (const s of hh()) {
    if (s.stage === 'aldre' && s.job && !s.penAsked && typeof evFire === 'function') { s.penAsked = 1; evFire('pension', s); }
    if (s.pension && !s.pen2) {   // äldre sparfiler: pensionen räknas om efter den högsta tjänsten
      s.pen2 = 1; const C = Object.values(CAREERS).find(C => C.t.includes(s.topJob));
      if (C) s.pension = Math.max(s.pension, penOf(C, C.t.indexOf(s.topJob)));
    }
    if (s.stage === 'aldre' && !s.job && !s.pension) { s.pension = PEN_GARANTI; s.pen2 = 1; notify(`${s.name} får garantipension, ${kr(PEN_GARANTI)} om dagen.`); }   // äldre utan jobb (t.ex. nytt spel som pensionär)
    if (s.pension) { earn(typeof skattErs === 'function' ? skattErs(s.pension) : s.pension); }
  }
  if (typeof petNewDay === 'function') petNewDay();
  if (typeof ageNewDay === 'function') ageNewDay();
  if (typeof pregNewDay === 'function') pregNewDay();
  if (seasonStarts()) toast(`${seasonOf()[2]} Det har blivit ${seasonOf()[1].toLowerCase()}.`, seasonOf()[2]);
  for (const s of hh()) if (s.job) s.job.went = s.job.went === dayOf() ? s.job.went : s.job.went;
}
function aging(dtMin) {
  const mult = { av: 0, kort: 2, normal: 1, lang: .5 }[G.set.aging] ?? 1;
  if (!mult) return;
  for (const s of [...hh()]) {
    const y0 = ageY(s); s.age += dtMin / 1440 * mult;
    const days = STAGES[s.stage].days + (s.extraDays || 0);
    if (s.age >= days) {
      if (s.stage === 'aldre') { passAway(s); continue; }
      if (s.stage === 'bebis' && s.cur) continue;
      growUp(s);
    } else ageBirthday(s, y0);
  }
}
function growUp(s) {
  const i = stageIdx(s), next = STAGE_ORDER[i + 1];
  const was = s.stage; s.stage = next; s.age = 0; s.extraDays = 0;
  if (was === 'bebis') {
    const crib = G.objs.find(o => o.baby === s.id); if (crib) { crib.baby = null; const [cx, cy] = objCenter(crib); const acc = slotAccess(crib, OBJ[crib.t].use[0])[0]; s.x = acc[0] + .5; s.y = acc[1] + .5; }
    s.needs = { hunger: 70, energi: 80, hygien: 70, blasa: 70, noje: 70, socialt: 70, komfort: 70 };
    s.traits = randomTraits(1); s.school = { perf: 60 }; s.look.outfit = pick(['tshirt', 'overall', 'randig']);
    refillWishes(s, true);
  }
  if (next === 'tonaring') { s.traits.push(...randomTraits(3).filter(t => !s.traits.includes(t)).slice(0, 1)); s.school = { perf: s.school?.perf ?? 60 }; }
  if (next === 'ung' && was === 'tonaring' && typeof evFire === 'function') evFire('examen', s);
  if (next === 'ung') { s.school = null; if (s.traits.length < 3) s.traits.push(...randomTraits(4).filter(t => !s.traits.includes(t) && !TRAIT_CLASH.some(([a, b]) => (a === t && s.traits.includes(b)) || (b === t && s.traits.includes(a)))).slice(0, 3 - s.traits.length)); }
  if (next === 'ung' && s.g === 'm' && !s.look.beard && chance(.3)) s.look.beard = pick(['stubb', 'mustasch', 'bocka', 'kort']);
  if (next === 'aldre') { s.look.hc = chance(.5) ? 6 : 7; if (s.g === 'm' && ['kort', 'spikar', 'tuppkam', 'undercut', 'tupe'].includes(s.look.hair) && chance(.4)) s.look.hair = 'tunt'; }
  addMood(s, 'fodelsedag'); confetti(s); sfx('wish');
  toast(`Grattis! ${s.name} fyller ${ageY(s)} år och är nu ${STAGES[next].n.toLowerCase()}.`, '🎂', s); logEv(`${s.name} fyllde ${ageY(s)} år och blev ${STAGES[next].n.toLowerCase()}.`);
  notify(`${s.name} har blivit ${STAGES[next].n.toLowerCase()}!`);
}
function passAway(s) {
  logEv(`${s.name} ${s.sur} somnade in fridfullt, gammal och mätt på dagar.`);
  toast(`${s.name} har somnat in fridfullt. Vila i frid.`, '🕊️'); notify(`${s.name} har somnat in.`);
  for (const o of hh()) if (o !== s) addMood(o, 'sorg');
  // graven på kyrkogården vid Heliga Kors kyrka (kyrka.js)
  if (typeof kyrkaBury === 'function') kyrkaBury(s, 'hh');
  clearQueue(s); despawn(s);
  G.graves = (G.graves || 0) + 1;
  { const heir = hh().find(o => isAdult(o)) || hh()[0]; if (heir && typeof evFire === 'function') evFire('avsked', heir, { dname: s.name, did: s.id }); }
  if (!hh().length) setTimeout(() => showGameOver(), 400);
  else if (!simById(G.sel)) G.sel = hh()[0].id;
}
function autoPlace(t, pref, indoor = true) {
  const cand = [];
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if ((roomAt(x, y) > 0) === indoor) for (let r = 0; r < 4; r++) if (canPlace(t, x, y, r).ok) cand.push([Math.hypot(x - pref[0], y - pref[1]), x, y, r]);
  cand.sort((a, b) => a[0] - b[0]);
  const fits = ([, x, y, r]) => { const tmp = { t, x, y, r }; return (OBJ[t].use || [{ a: [.5, 1.5] }]).some(sl => slotAccess(tmp, sl).some(([ax, ay]) => inLot(ax, ay) && !OCC[ay][ax] && !objTiles(tmp).some(([p, q]) => p === ax && q === ay))); };
  let tries = 0;
  for (const c of cand) {
    if (!fits(c)) continue; if (++tries > 40) break;
    const o = addObj(t, c[1], c[2], c[3]); rebuildWorld();
    // får inte stänga vägen till toa, dusch, kyl osv.
    if (blocksOthers(o) || (OBJ[t].use && !objReach(reachMap(), o))) { removeObj(o); rebuildWorld(); continue; }
    if (typeof shoveSims === 'function') shoveSims(o); return o;
  }
  return null;
}
function deliverBaby() {
  const [p1, p2] = G.stork.p.map(simById); if (typeof pregEnd === 'function') pregEnd(G.stork); G.stork = null;
  let crib = G.objs.find(o => OBJ[o.t].draw === 'crib' && !o.baby);
  if (!crib) {
    // ställ in en gratis spjälsäng
    crib = autoPlace('spjals', p1 ? [Math.floor(p1.x), Math.floor(p1.y)] : [8, 6]); if (crib) rebuildWorld();
  }
  if (!crib) { toast('Storken hittade ingen plats för en spjälsäng. Gör plats i huset och försök igen!', '🐣'); return; }
  const g = pick(['k', 'm']);
  const parent = p1 || hh()[0];
  const look = randomLook(g, 'bebis');
  if (p1 && p2) { if (typeof inheritLook === 'function') inheritLook(p1, p2, g, look); else { look.skin = chance(.5) ? p1.look.skin : p2.look.skin; look.hc = chance(.5) ? p1.look.hc : p2.look.hc; look.eye = chance(.5) ? p1.look.eye : p2.look.eye; } }
  const b = newSim({ stage: 'bebis', g, sur: parent ? parent.sur : G.name, look, parents: [p1?.id, p2?.id].filter(Boolean), traits: [] });
  b.age = 0; b.needs = { hunger: 80, energi: 80, hygien: 80, blasa: 100, noje: 100, socialt: 80, komfort: 100 };
  G.sims.push(b); crib.baby = b.id;
  for (const p of [p1, p2]) if (p) { const r = rel(p, b); r.met = 1; r.f = 40; r.st = 'familj'; addMood(p, 'bebis'); }
  for (const s of hh()) if (s !== b && s !== p1 && s !== p2) { const r = rel(s, b); r.met = 1; r.f = 20; r.st = 'familj'; }
  confetti(b); sfx('wish');
  setTimeout(() => nameBaby(b), 300);
  logEv(`${b.name} föddes!`);
}
function selSim() { return simById(G.sel) || hh()[0]; }
