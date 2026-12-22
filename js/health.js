/* Liv_Sim 2 – hälsa: kondition, sjukdomar som smittar, medicin, läkarbesök och jogging.
   Här finns också utflykter (figurer som lämnar tomten en stund) som resor bygger vidare på. */
'use strict';

// ---- utflykter -----------------------------------------------------------------------------------
// TRIPS[kind] = { n, e, where, mins, cost, home(s) }  – figuren går till trottoaren och är borta en stund
const TRIPS = {};
A.trip = (kind, extra = {}) => ({ k: 'trip', kind, n: TRIPS[kind].n, e: TRIPS[kind].e, ...extra });
function tripPhases(s, a) {
  const T = TRIPS[a.kind]; if (!T || s.state === 'away') return null;
  if (T.ok && !T.ok(s)) { a.failMsg = '🚫'; return null; }
  return [{ k: 'walk', goals: [[0, SIDEWALK], [W - 1, SIDEWALK], [Math.floor(W / 2), SIDEWALK]] },
    { k: 'fn', fn: s2 => {
      const cost = typeof T.cost === 'function' ? T.cost(s2, a.data) : T.cost || 0;
      if (cost && !spend(cost)) return false;
      s2.state = 'away'; s2.awayKind = a.kind; s2.awayStart = G.t; s2.awayUntil = G.t + (typeof T.mins === 'function' ? T.mins(s2, a.data) : T.mins); s2.trip = a.data || null;
      release(s2); s2.path = null; s2.q = [];
      if (T.leave) T.leave(s2);
    } }];
}
function tripHome(s) { // från returnHome
  const T = TRIPS[s.awayKind]; if (T && T.home) T.home(s, s.trip); s.trip = null;
}
const tripWhere = s => s.awayKind === 'work' ? 'på jobbet' : s.awayKind === 'school' ? 'i skolan' : s.awayKind === 'promenad' ? 'ute på promenad' : (TRIPS[s.awayKind] && (typeof TRIPS[s.awayKind].where === 'function' ? TRIPS[s.awayKind].where(s) : TRIPS[s.awayKind].where)) || 'borta';

// ---- data -----------------------------------------------------------------------------------------
const ILLS = {
  forkylning: { n: 'Förkylning', e: '🤧', days: 1.5, cont: .03, eff: { energi: -.03, komfort: -.03 }, mood: 'forkyld', sound: ['🤧', '😷'] },
  influensa: { n: 'Influensa', e: '🤒', days: 3, cont: .05, eff: { energi: -.07, noje: -.05, hunger: -.02 }, mood: 'sjuk_influensa', sound: ['🤒', '🥵', '😵‍💫'], home: 1 },
  magsjuka: { n: 'Magsjuka', e: '🤢', days: 1, cont: .04, eff: { blasa: -.22, hunger: -.04, hygien: -.04 }, mood: 'sjuk_mage', sound: ['🤢', '😖'] },
  ryggskott: { n: 'Ryggskott', e: '🦴', days: 2, cont: 0, eff: { komfort: -.12, noje: -.02 }, mood: 'sjuk_rygg', sound: ['😣', '🦴'], noExercise: 1 }
};
Object.assign(MOODLETS, {
  sjuk_influensa: { n: 'Influensa', v: -25, emo: 'ledsen', dur: 120 },
  sjuk_mage: { n: 'Ont i magen', v: -18, emo: 'ledsen', dur: 120 },
  sjuk_rygg: { n: 'Ont i ryggen', v: -15, emo: 'arg', dur: 120 },
  pigg: { n: 'Pigg och frisk', v: 12, emo: 'energisk', dur: 1440 },
  krasslig: { n: 'Känner sig krasslig', v: -10, emo: 'ledsen', dur: 1440 },
  frisk_igen: { n: 'Frisk igen!', v: 18, emo: 'glad', dur: 600 },
  jogg: { n: 'Löparrus', v: 14, emo: 'energisk', dur: 300 },
  lugn_yoga: { n: 'Lugn och harmonisk', v: 12, emo: 'glad', dur: 300 }
});
MOODLETS.forkyld = Object.assign(MOODLETS.forkyld || {}, { dur: 120 });

Object.assign(OBJ, {
  medicinskap: { n: 'Medicinskåp Friskus', cat: 'badrum', pr: 250, w: 1, d: 1, b: 0, draw: 'medcab', cols: ['#f4f1ea', '#bfe8f7', '#ffc4d8'], use: STAND_FRONT, it: ['ta_medicin', 'vitaminer'], d2: 'Medicin när någon är sjuk och vitaminer för hälsan.' },
  medicinskap2: { n: 'Hälsoskåp Apoteka', cat: 'badrum', lv: 3, pr: 1200, w: 1, d: 1, b: 1, draw: 'medcab', cols: ['#2f8f83', '#f4f1ea', '#3b3b48'], use: STAND_FRONT, it: ['ta_medicin', 'vitaminer'], d2: 'Starkare medicin och bättre vitaminer – man blir frisk dubbelt så fort.' },
  yogamatta: { n: 'Yogamatta Andas', cat: 'hobby', pr: 180, w: 1, d: 2, b: 0, draw: 'yogamat', cols: ['#a05bd6', '#5fbf6f', '#3fa7d6', '#ff7eb6'], use: [{ a: [1.5, 1], p: [.5, 1], f: [1, 0], pose: 'stand' }], it: ['yoga'], d2: 'Yoga ger kondition, komfort och lugn. Bra för ryggen!' },
  yogamatta2: { n: 'Yogastudio Lotus', cat: 'hobby', lv: 3, pr: 1100, w: 1, d: 2, b: 2, draw: 'yogamat', cols: ['#e8b931', '#2f8f83', '#8a2c4a'], use: [{ a: [1.5, 1], p: [.5, 1], f: [1, 0], pose: 'stand' }], it: ['yoga'], d2: 'Korkmatta, meditationskudde och doftljus.' }
});
Object.assign(IT, {
  ta_medicin: { n: 'Ta medicin', e: '💊', dur: 4, cost: 30, auto: 1, score: s => s.ill ? 70 : 0,
    done: (s, o) => { if (!s.ill) return; const I = ILLS[s.ill.k]; const lv = lvOf(o.t); s.ill.left -= I.days * 1440 * (lv >= 3 ? .5 : .3); s.ill.med = 1; bubble(s, '💊', 2); if (s.ill.left <= 0) healthCure(s); } },
  vitaminer: { n: 'Ta vitaminer', e: '🍊', dur: 3, cost: 15, auto: 1, score: s => (s.vitDay === dayOf() || s.ill) ? 0 : (s.health < 60 ? 18 : 6),
    done: (s, o) => { if (s.vitDay === dayOf()) return; s.vitDay = dayOf(); s.health = clamp((s.health ?? 60) + (lvOf(o.t) >= 3 ? 4 : 2), 0, 100); } },
  yoga: { n: 'Yoga', e: '🧘', eff: { komfort: .5, noje: .35, energi: -.03 }, skill: 'fitness', sk: .7, dur: 30, auto: 1, minStage: 'barn', mood: ['lugn_yoga'] }
});
for (const id of ['ta_medicin', 'vitaminer']) IT[id].minStage = 'barn';

// ---- tillstånd ---------------------------------------------------------------------------------------
const healthWord = h => h >= 80 ? 'Utmärkt' : h >= 60 ? 'Bra' : h >= 40 ? 'Okej' : h >= 20 ? 'Dålig' : 'Mycket dålig';
function hd(s) { return s.hd || (s.hd = { ex: 0, food: 0, meals: 0, snack: 0, lowE: 0, lowHyg: 0, starve: 0 }); }
function healthInit(s) { if (s.health == null) s.health = s.stage === 'aldre' ? 55 : 65 + rnd(10); }
function catchIll(s, k, src) {
  if (s.ill || s.stage === 'bebis' || s.role !== 'hh' || s.state === 'away' && s.awayKind === 'lakare') return false;
  if (s.immune && s.immune > G.t) return false;
  const I = ILLS[k], sev = clamp(1.3 - (s.health ?? 60) / 120, .6, 1.3);
  s.ill = { k, left: I.days * 1440 * sev, since: G.t };
  addMood(s, I.mood); bubble(s, I.e, 3);
  toast(`${s.name} har fått ${I.n.toLowerCase()}${src ? ' av ' + src.name : ''}.`, I.e, s);
  logEv(`${s.name} fick ${I.n.toLowerCase()}.`); notify(`${s.name} har blivit sjuk.`);
  if (typeof evFire === 'function' && (isAdult(s) || s.school)) evFire('sjuk', s, { k });
  return true;
}
function healthCure(s, how) {
  if (!s.ill) return; const I = ILLS[s.ill.k];
  s.ill = null; s.immune = G.t + 5 * 1440;
  s.moodlets = s.moodlets.filter(m => m.k !== I.mood); addMood(s, 'frisk_igen');
  toast(`${s.name} är frisk från ${I.n.toLowerCase()}en igen!${how ? ' ' + how : ''}`, '💪', s); logEv(`${s.name} blev frisk.`);
}

// ---- per minut och timme -------------------------------------------------------------------------
function healthMinute() {
  const hour = Math.floor(G.t) % 60 === 0;
  for (const s of hh()) {
    if (s.stage === 'bebis') continue;
    healthInit(s); const H = hd(s);
    if (s.state !== 'away') {
      if (s.needs.energi < 15) H.lowE++;
      if (s.needs.hygien < 20) H.lowHyg++;
      if (s.needs.hunger < 15) H.starve++;
    }
    if (s.ill) {
      const I = ILLS[s.ill.k], sleeping = s.pose === 'lie' && s.anim === 'sleep';
      s.ill.left -= sleeping ? 2 : 1;
      if (s.state !== 'away') for (const k in I.eff) s.needs[k] = clamp(s.needs[k] + I.eff[k] * (sleeping ? .4 : 1), 0, 100);
      if (hour) {
        addMood(s, I.mood);
        if (present(s) && chance(.5)) bubble(s, pick(I.sound), 2);
        if (I.cont) for (const o of hh()) if (o !== s && present(o) && present(s) && Math.hypot(o.x - s.x, o.y - s.y) < 3 && chance(I.cont * .35 * (o.health < 40 ? 2 : o.health > 80 ? .5 : 1))) catchIll(o, s.ill.k, s);
      }
      if (s.ill && s.ill.left <= 0) healthCure(s);
    } else if (hour && s.state !== 'away') healthRisk(s);
  }
}
function healthRisk(s) {
  const h = s.health ?? 60, se = seasonOf()[0];
  let p = .0025 * (h < 30 ? 3 : h < 50 ? 1.7 : h > 80 ? .5 : 1);
  if (s.needs.hygien < 20) p += .0012;
  if (se === 'vinter' || se === 'host') p *= 1.6;
  if (!chance(p)) return;
  let k = 'forkylning';
  if (s.needs.hygien < 25 && chance(.6)) k = 'magsjuka';
  else if (se === 'vinter' && chance(.35)) k = 'influensa';
  else if ((s.stage === 'aldre' || h < 35) && chance(.3)) k = 'ryggskott';
  else if (chance(.15)) k = 'influensa';
  catchIll(s, k);
}
// matvanor
function healthEat(s, q, pizza) { const H = hd(s); H.meals++; H.food += pizza ? 45 : q; }
// träning
{
  const _emit = emit;
  emit = function (s, ev, data = {}) {
    _emit(s, ev, data);
    if (!s || s.role !== 'hh' || ev !== 'it') return;
    const H = hd(s);
    if (['trana', 'dansa', 'yoga', 'gunga', 'klattra', 'simma', 'lyfta', 'cykla', 'boxas', 'studsa'].includes(data.id)) {
      H.ex += IT[data.id] ? IT[data.id].dur || 30 : 30;
      if (data.id !== 'yoga' && (s.health ?? 60) < 30 && chance(.15)) catchIll(s, 'ryggskott');
      if (data.id === 'yoga' && s.ill && s.ill.k === 'ryggskott') s.ill.left -= 300;
    }
    if (data.id === 'snack') H.snack++;
  };
}
function healthDay() { // räknas varje morgon för gårdagen
  for (const s of hh()) {
    if (s.stage === 'bebis') continue;
    healthInit(s); const H = hd(s);
    let d = s.skills.fitness * .35 + Math.min(8, H.ex / 12);
    if (H.meals) d += H.food / H.meals >= 60 ? 2 : H.food / H.meals < 35 ? -2 : 0;
    d -= Math.min(4, H.snack * .6) + Math.min(5, H.lowE / 60) + Math.min(3, H.lowHyg / 90) + Math.min(5, H.starve / 60);
    if (s.ill) d -= 3;
    if (s.stage === 'aldre') d -= 1.5;
    d += s.mood > 25 ? 1 : s.mood < -35 ? -2 : 0;
    d += (60 - s.health) * .04;
    const was = s.health;
    s.health = clamp(Math.round((s.health + d) * 10) / 10, 0, 100);
    s.hd = null;
    if (s.health >= 80 && !s.ill) addMood(s, 'pigg'); else if (s.health < 30) addMood(s, 'krasslig');
    if (was >= 30 && s.health < 30) toast(`${s.name} mår inte så bra – hälsan är dålig. Träning, god mat och sömn hjälper.`, '🩺', s);
    // ett hälsosamt liv ger fler år (upp till ±5 levnadsår)
    if (s.stage === 'aldre') s.extraDays = Math.round((s.health - 50) / 10) * LIFE_YEAR;
  }
}

// ---- läkare och jogging ----------------------------------------------------------------------------
Object.assign(TRIPS, {
  lakare: { n: 'Gå till vårdcentralen', e: '🩺', where: 'på vårdcentralen', mins: 120, cost: 300, car: 1,
    home: s => {
      if (s.ill) { const I = ILLS[s.ill.k]; healthCure(s, 'Doktorn skrev ut medicin.'); } else { s.health = clamp((s.health ?? 60) + 4, 0, 100); toast(`${s.name} har varit på hälsokontroll. Allt ser bra ut!`, '🩺', s); }
      logEv(`${s.name} var hos läkaren.`);
    } },
  jogga: { n: 'Jogga en runda', e: '👟', where: 'ute och joggar', mins: 45, ok: s => !(s.ill && ILLS[s.ill.k].noExercise),
    home: s => { gainSkill(s, 'fitness', 30); s.needs.energi = clamp(s.needs.energi - 15, 0, 100); s.needs.hygien = clamp(s.needs.hygien - 20, 0, 100); s.needs.noje = clamp(s.needs.noje + 15, 0, 100); addMood(s, 'jogg'); hd(s).ex += 45; logEv(`${s.name} var ute och joggade.`); } }
});
Object.assign(EVENTS, {
  sjuk: {
    t: (s, x) => `${s.name} är sjuk`, w: 0, who: () => false,
    text: (s, x) => { const I = ILLS[x.k]; return `${s.name} har fått ${I.n.toLowerCase()} ${I.e} och känner sig ${x.k === 'ryggskott' ? 'stel som en pinne' : 'riktigt eländig'}. Vad gör vi?`; },
    opts: [
      { n: 'Gå till vårdcentralen', hint: '300 kr', ok: s => G.money >= 300 && s.ill, w: s => 2 + (s.ill && s.ill.k === 'influensa' ? 3 : 0) + T(s, 'prydlig'), fn: s => { if (s.ill && s.state !== 'away') { queue(s, A.trip('lakare'), true); return `${s.name} tar bussen till vårdcentralen.`; } return 'Det gick över av sig självt.'; } },
      { n: 'Stanna hemma och vila', w: s => 2 + T(s, 'lat') * 2, fn: s => { s.sickDay = dayOf(); if (s.ill) s.ill.left *= .75; needAdd(s, 'energi', 10); return `${s.name} kryper ner under täcket med te och honung. Vila gör att det går över fortare.`; } },
      { n: 'Bita ihop', w: s => 1 + T(s, 'ambitios') * 3, fn: s => { if (s.ill) s.ill.left *= 1.25; if (s.job) s.job.perf = clamp(s.job.perf + 3, 0, 100); return `${s.name} biter ihop. Hjältemodigt – men det kan ta längre tid att bli frisk, och andra kan bli smittade.`; } }
    ]
  }
});
if (EVENTS.sjukdag) EVENTS.sjukdag.w = 0; // ersätts av riktiga sjukdomar

// fri vilja: sjuka vilar, friska joggar ibland
function healthOptions(s, opts) {
  if (s.role !== 'hh' || s.stage === 'bebis') return;
  if (s.ill) {
    const I = ILLS[s.ill.k];
    if (s.needs.energi < 85 && stageIdx(s) >= 1) { const b = nearestObj(s, 'sova', x => (!OBJ[x.t].kid || !isAdult(s)) && chooseSlot(s, x) != null) || nearestObj(s, 'sova', x => chooseSlot(s, x) != null); if (b) opts.push({ sc: 45 + (I.home ? 30 : 0), a: A.use(b, 'tupplur') }); }
    if (I.home && isAdult(s) && G.money > 2000 && !s.ill.med && G.objs.every(o => !OBJ[o.t].it || !OBJ[o.t].it.includes('ta_medicin')) && chance(.05)) opts.push({ sc: 40, a: A.trip('lakare') });
    return;
  }
  if (stageIdx(s) >= 2 && s.needs.energi > 55 && hourOf() > 6 && hourOf() < 20 && !isNight()) {
    let sc = 6 + (hasTrait(s, 'aktiv') ? 22 : 0) - (hasTrait(s, 'lat') ? 5 : 0) + ((s.health ?? 60) < 45 ? 8 : 0);
    if (G.weather === 'regn' || G.weather === 'sno') sc *= .3;
    if (sc > 2) opts.push({ sc, a: A.trip('jogga') });
  }
}

// ---- utseende ------------------------------------------------------------------------------------------
Object.assign(DRAW, {
  medcab(B, o, D, col) {
    const lv = D.lv || 1;
    B.box(.15, .2, 0, .7, .45, 52, col, [B.rect('front', .2, .65, .8, .65, 6, 48, shade(col, .08)), B.rect('front', .42, .65, .58, .65, 32, 44, '#e2553f', { s: 0 }), B.rect('front', .47, .65, .53, .65, 29, 47, '#e2553f', { s: 0 }), ...(lv >= 3 ? [goldLine('front', .2, .65, .8, .65, 50, 52, GOLD)] : [])]);
    B.custom(.15, .2, .7, .45, 52, 62, (c, P) => { const [x, y] = P(.4, .4, 52); c.fillStyle = '#ff9a3c'; c.strokeStyle = OUT; c.lineWidth = 1; c.beginPath(); c.arc(x, y - 3, 3.2, 0, 7); c.fill(); c.stroke(); const [x2, y2] = P(.62, .45, 52); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x2 - 2.5, y2 - 8, 5, 8, 1.5); c.fill(); c.stroke(); });
  },
  yogamat(B, o, D, col) {
    const lv = D.lv || 1;
    B.box(.12, .1, 0, .76, 1.8, 2, col, [B.rect('top', .2, .2, .8, .3, 2, 2, shade(col, .25), { s: 0 })]);
    if (lv >= 3) { B.cyl(.5, 1.75, 2, .14, 6, '#e8b931'); B.cyl(.12, .2, 0, .06, 12, '#f4f1ea', { cap: '#ffcf6a' }); }
    else B.cyl(.75, .25, 0, .08, 10, shade(col, -.2));
  }
});

// ---- gränssnitt ---------------------------------------------------------------------------------------
{
  const _tab = tabHtml;
  tabHtml = function (s) {
    let h = _tab(s);
    if (UI.tab === 'behov' && s.stage !== 'bebis' && s.role === 'hh') {
      healthInit(s); const hv = s.health;
      const ill = s.ill ? `<span class="chip ill">${ILLS[s.ill.k].e} ${ILLS[s.ill.k].n} · ${Math.max(1, Math.ceil(s.ill.left / 60))} h kvar</span>` : '';
      h = `<div class="hrow"><span>❤️‍🩹 Hälsa: <b>${healthWord(hv)}</b> <b class="nv" style="color:${shade(needCol(hv), -.3)}">${Math.round(hv)}</b></span>${bar(hv, needCol(hv))}${ill}</div>` + h;
    }
    return h;
  };
  const _simMenu = simMenu;
  simMenu = function (t, sx, sy) {
    const s = selSim();
    if (t === s && s && s.state !== 'away' && s.stage !== 'bebis') {
      const items = [{ n: 'Avbryt allt', e: '✋', fn: () => clearQueue(s) }, { n: 'Ändra stil', e: '👗', fn: () => openDressPicker(s) }];
      if (stageIdx(s) >= 2) items.push({ n: TRIPS.jogga.n, e: TRIPS.jogga.e, sub: '45 min', dis: !!(s.ill && ILLS[s.ill.k].noExercise), fn: () => queue(s, A.trip('jogga')) });
      if (stageIdx(s) >= 1) items.push({ n: s.ill ? 'Gå till vårdcentralen' : 'Hälsokontroll', e: '🩺', sub: kr(300), fn: () => queue(s, A.trip('lakare')) });
      showMenu(sx, sy, s.name + (s.ill ? ' · ' + ILLS[s.ill.k].e + ' ' + ILLS[s.ill.k].n : ''), items); return;
    }
    _simMenu(t, sx, sy);
  };
  const _sel = selectSim;
  selectSim = function (id, center) {
    const s = simById(id);
    if (center && s && s.state === 'away' && !['work', 'school'].includes(s.awayKind)) { _sel(id, false); toast(`${s.name} är ${tripWhere(s)} till kl ${clockStr(s.awayUntil)}.`, '🚶'); return; }
    _sel(id, center);
  };
}
{
  const _nd = newDay;
  newDay = function () { const last = G.lastDay; _nd(); if (G.lastDay !== last) healthDay(); };
}
