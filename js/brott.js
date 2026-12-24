/* Liv_Sim 2 – brott och polis: inbrott hemma (med larm, hund och vakna föräldrar som skydd),
   ficktjuvar i stan, brottsplatser där polisen rycker ut och fall som polisen utreder.
   Familjemedlemmar som jobbar som poliser får äran när skurkarna åker fast. */
'use strict';

function crime() {
  if (!G.crime) G.crime = { safe: 70, cases: [], jail: [], scene: null, solved: 0, lastHome: -9999 };
  return G.crime;
}
// lägre trygghet = fler brott
const crimeRate = () => clamp((130 - crime().safe) / 60, .4, 1.8);
const famPolice = () => hh().find(s => s.job && s.job.c === 'polis');
function safeAdd(v) { const C = crime(); C.safe = clamp(Math.round(C.safe + v), 20, 100); }

Object.assign(MOODLETS, {
  bestulen: { n: 'Blev bestulen', v: -14, emo: 'arg', dur: 1440 },
  inbrott: { n: 'Inbrott i hemmet', v: -20, emo: 'ledsen', dur: 2880 },
  trygg: { n: 'Tjuven är gripen', v: 10, emo: 'glad', dur: 720 },
  vittne: { n: 'Såg ett brott', v: -8, emo: 'obekvam', dur: 360 },
  grep_skurk: { n: 'Grep en skurk', v: 16, emo: 'strålande', dur: 720 }
});

// ---- inbrottslarm ----------------------------------------------------------------------------------
OBJ.larm = { n: 'Inbrottslarm Vaktis', cat: 'dekor', pr: 900, w: 1, d: 1, b: 1, draw: 'alarm', cols: ['#f4f1ea', '#3b3b48'], walk: 1, wall: 1,
  d2: 'Tjuter och larmar polisen om någon bryter sig in. Tjuvar undviker hus med larm.' };
const hasAlarm = () => G.objs.some(o => o.t === 'larm');

// ---- inbrott hemma ------------------------------------------------------------------------------------
let HB = null;   // pågående inbrott: { thief, cop, car, caught, loot, seen, arrested }
function homeAwake() { return hh().filter(s => s.state !== 'away' && s.stage !== 'bebis' && !asleep(s)); }
function burglarTargets() {
  return G.objs.filter(o => {
    const D = OBJ[o.t]; if (!D || o.hidden || o.baby || D.fixed || D.nobuy || !D.use || D.cat === 'kok' || D.pr < 250) return false;
    if (!(D.el || ['hobby', 'dekor'].includes(D.cat))) return false;
    const [cx, cy] = objCenter(o); return roomAt(Math.floor(cx), Math.floor(cy)) > 0;
  });
}
function brottInbrott(force) {
  if (HB || !force && G.sims.some(s => s.role === 'guest' || s.role === 'service')) return false;
  const n = newSim({ stage: 'ung', g: 'm', role: 'service', name: 'Okänd tjuv' });
  n.sur = ''; n.look.outfit = 'hoodie'; n.look.oc = 8; n.look.pc = 8; n.look.glasses = 0; n.id = ++G.nid;
  n.x = chance(.5) ? .5 : W - .5; n.y = SIDEWALK + .5; n.service = 'tjuv';
  G.sims.push(n);
  HB = { thief: n.id, loot: [], cash: 0, seen: 0, caught: 0, arrested: 0 };
  crime().lastHome = G.t;
  queue(n, A.brott('door'));
  logEv('En inbrottstjuv smög fram till huset.');
  return n;
}
A.brott = (step, extra = {}) => ({ k: 'brott', step, n: 'Brott', e: '🕵️', user: false, ...extra });
function detectChance(stage) {
  const miss = [];
  if (stage === 'door' && hasAlarm()) miss.push(.15);
  for (const p of G.pets || []) if (p.kind === 'hund' && p.state !== 'away') miss.push(p.vakthund ? (p.anim === 'sleep' ? .5 : .15) : p.anim === 'sleep' ? .75 : .4);      // en utbildad vakthund märker mer
  for (const s of hh()) {
    if (s.state === 'away' || s.stage === 'bebis') continue;
    if (!asleep(s)) miss.push(isAdult(s) ? .3 : .55); else miss.push(stage === 'door' ? .94 : .9);
  }
  return 1 - miss.reduce((a, b) => a * b, 1);
}
function detectWhy() {
  if (hasAlarm()) return ['🚨', 'Inbrottslarmet tjuter! Polisen är larmad.'];
  const dog = (G.pets || []).find(p => p.kind === 'hund' && p.state !== 'away');
  const aw = homeAwake().filter(isAdult)[0] || homeAwake()[0];
  if (aw) return ['😱', `${aw.name} upptäckte en inbrottstjuv och ringde 112!`];
  if (dog && !hh().some(s => s.state !== 'away' && s.stage !== 'bebis')) return ['🐕', `${dog.name} skällde så att grannen hörde det och ringde polisen!`];
  if (dog) return ['🐕', `${dog.name} skällde och väckte hela huset – det är en tjuv inne! Familjen ringer 112.`];
  const any = hh().find(s => s.state !== 'away' && s.stage !== 'bebis');
  if (!any) return ['👀', 'En granne såg någon bryta sig in och ringde polisen!'];
  return ['😱', `${any ? any.name : 'Någon'} vaknade av ett ljud – det är en tjuv i huset! Familjen ringer 112.`];
}
function brottDetect(th) {
  if (!HB || HB.seen) return;
  HB.seen = 1;
  const [e, msg] = detectWhy(); toast(msg, e); notify(`${e} Inbrott hemma!`); sfx('wish');
  logEv('Någon försökte bryta sig in i huset.');
  bubble(th, '😨', 3);
  if (typeof petSkall === 'function') petSkall(th);       // hunden springer mot tjuven och skäller
  const vh = (G.pets || []).find(p => p.kind === 'hund' && p.state === 'here'); if (vh) HB.hund = vh.id;
  if (typeof petGom === 'function') petGom(th);           // katten gömmer sig
  for (const s of hh()) if (s.state !== 'away' && s.stage !== 'bebis') { addMood(s, 'inbrott'); if (asleep(s) && chance(.6)) { cancelCur(s); bubble(s, '😱', 3); } }
  // en polis i familjen som är hemma och vaken tar tjuven själv
  const fp = famPolice();
  if (fp && fp.state !== 'away' && !asleep(fp) && chance(.85)) {
    HB.caught = 1; HB.famCatch = fp.id;
    toast(`${fp.name} är polis och brottade ner tjuven direkt! Kollegorna kommer och hämtar honom.`, '👮', fp);
  } else HB.caught = chance(clamp(.3 + crime().safe / 250 + (hasAlarm() ? .25 : 0) + ((G.pets || []).some(p => p.vakthund && p.state === 'here') ? .15 : 0), .2, .9)) ? 1 : 0;
  clearQueue(th);
  if (HB.caught) queue(th, A.brott('freeze')); else queue(th, A.brott('flee'));
  callPolice();
}
function callPolice() {
  if (!HB || HB.car) return;
  const car = spawnCar('car', null, 'polis'); car.hold = 1; car.siren = 1; car.x = -8; car.at = G.t;
  HB.car = car;
}
function brottSteal(th, o) {
  if (!HB || !G.objs.includes(o)) return;
  HB.loot.push({ ...o }); removeObj(o);
  bubble(th, '💰', 2);
}
function brottArrest() {
  if (!HB) return;
  HB.arrested = 1;
  const th = simById(HB.thief);
  for (const o of HB.loot) if (!G.objs.some(x => x.id === o.id)) G.objs.push(o);
  if (HB.cash) earn(HB.cash);
  worldDirty = true;
  const C = crime(); C.solved++; safeAdd(3); jailAdd();
  const fp = HB.famCatch ? simById(HB.famCatch) : null;
  if (fp && fp.job) { fp.job.perf = clamp(fp.job.perf + 8, 0, 100); addMood(fp, 'grep_skurk'); earn(300); }
  toast(`Polisen grep tjuven!${HB.loot.length ? ' Allt stöldgods är tillbaka.' : ''}${fp ? ` ${fp.name} får 300 kr i belöning från jobbet.` : ''}`, '🚔');
  for (const s of hh()) if (s.state !== 'away' && s.stage !== 'bebis') { s.moodlets = s.moodlets.filter(m => m.k !== 'inbrott'); addMood(s, 'trygg'); }
  logEv('Polisen grep en inbrottstjuv i huset.'); brottPrat(true);
  if (th) { clearQueue(th); queue(th, A.brott('escort')); }
}
function lootValue(items) { return items.reduce((a, o) => a + ((OBJ[o.t] && OBJ[o.t].pr) || 0), 0); }
// tjuven kom undan: ett fall öppnas
function brottEscaped() {
  if (!HB || HB.arrested) return;
  if (HB.seen) brottPrat(false);
  if (!HB.loot.length && !HB.cash) { if (HB.seen) toast('Tjuven sprang därifrån tomhänt.', '🏃'); return; }
  const items = HB.loot.map(o => { const { id, x, y, r, t, c, baby, on, hidden, ...extra } = o; return { t, c: c || 0, extra }; });
  const C = crime(); C.cases.push({ id: ++G.nid, kind: 'inbrott', items, cash: HB.cash, at: G.t, found: HB.seen ? 1 : 0, reported: HB.seen ? 1 : 0, seen: HB.seen, solveAt: HB.seen ? G.t + 720 + rnd(1440) : 0 });
  if (HB.seen) toast(`Tjuven kom undan med ${HB.loot.map(o => OBJ[o.t].n.split(' ')[0].toLowerCase()).join(' och ') || 'pengar'}. Polisen utreder.`, '🏃');
  safeAdd(-2);
}
function brottPhases(s, a) {
  const d = frontDoor();
  const out = [[0, SIDEWALK], [W - 1, SIDEWALK]];
  if (a.step === 'door') return [{ k: 'walk', goals: [d] },
    { k: 'do', dur: 6, anim: 'use', e: '🔓', faceTo: [d[0] + .5, d[1] - .5],
      end: s2 => { if (chance(detectChance('door'))) brottDetect(s2); else brottNext(s2); } }];
  if (a.step === 'steal') {
    const o = objById(a.obj); if (!o) return [{ k: 'fn', fn: s2 => { brottNext(s2); } }];
    const D = OBJ[o.t], acc = D.use ? slotAccess(o, D.use[0]) : aroundTiles(o);
    return [{ k: 'walk', goals: [...acc, ...aroundTiles(o)] },
      { k: 'do', dur: 8, anim: 'use', e: '🫳', faceTo: objCenter(o),
        end: s2 => { brottSteal(s2, o); if (chance(detectChance('steal') * .35)) brottDetect(s2); else brottNext(s2); } }];
  }
  if (a.step === 'flee') return [{ k: 'walk', goals: out }, { k: 'fn', fn: s2 => { brottEscaped(); despawn(s2); if (HB && !HB.car) HB = null; } }];
  if (a.step === 'freeze') return [{ k: 'do', anim: 'wave', e: '🙌', until: () => !HB || HB.arrested, max: 240, end: s2 => { if (HB && !HB.arrested) { HB.caught = 0; queue(s2, A.brott('flee')); } } }];
  if (a.step === 'escort') {
    const cx = Math.round(HB && HB.car ? HB.car.stop : 9.5);
    return [{ k: 'walk', goals: [[cx, SIDEWALK], [cx - 1, SIDEWALK], [cx + 1, SIDEWALK]] }, { k: 'do', dur: 1, e: '🚓' }, { k: 'fn', fn: s2 => { despawn(s2); } }];
  }
  if (a.step === 'cop') {
    const ph = [], th = HB && simById(HB.thief), cx = Math.round(HB && HB.car ? HB.car.stop : 9.5);
    if (th && HB.caught && !HB.arrested) {
      const tx = Math.floor(th.x), ty = Math.floor(th.y);
      ph.push({ k: 'walk', goals: [[tx, ty + 1], [tx + 1, ty], [tx - 1, ty], [tx, ty - 1], [tx + 1, ty + 1], [tx - 1, ty + 1]] },
        { k: 'do', dur: 5, anim: 'use', e: '🚔', faceTo: () => th && [th.x, th.y], end: () => brottArrest() });
    }
    ph.push({ k: 'walk', goals: [[d[0], d[1] + 1], d, [d[0] + 1, d[1] + 1], [d[0] - 1, d[1] + 1]] },
      { k: 'do', dur: 25, anim: 'talk', e: '📝', faceTo: [d[0] + .5, d[1] - .5], end: () => { if (HB && !HB.arrested) toast('Polisen har tagit upp en anmälan om inbrottet och lovar att göra sitt bästa.', '📝'); } },
      { k: 'walk', goals: [[cx, SIDEWALK], [cx - 1, SIDEWALK], [cx + 1, SIDEWALK]] },
      { k: 'fn', fn: s2 => { despawn(s2); } });
    return ph;
  }
  return null;
}
// nästa steg: stjäla en sak till, ta kontanter eller sticka
function brottNext(th) {
  if (!HB) return;
  const left = burglarTargets().filter(o => !HB.loot.some(l => l.id === o.id));
  if (HB.loot.length < (chance(.5) ? 2 : 1) && left.length) { const o = pick(left); queue(th, A.brott('steal', { obj: o.id })); return; }
  if (!HB.cash && G.money > 300 && (chance(.6) || !HB.loot.length)) { HB.cash = Math.min(Math.round(G.money * .1), 200 + rnd(500)); spend(HB.cash, false); bubble(th, '💸', 2); }
  queue(th, A.brott('flee'));
}
function spawnCop() {
  const car = HB.car;
  const n = newSim({ stage: 'vuxen', role: 'service', name: pick(['Konstapel Berg', 'Konstapel Lind', 'Inspektör Ek', 'Konstapel Ali', 'Konstapel Sara']) });
  n.sur = ''; n.look.outfit = 'kavaj'; n.look.oc = 5; n.look.pc = 8; n.id = ++G.nid; n.service = 'polis';
  n.x = Math.round(car.stop) + .5; n.y = SIDEWALK + .5;
  G.sims.push(n); HB.cop = n.id;
  queue(n, A.brott('cop'));
  bubble(n, '👮', 3, 'say');
}
function homeMinute() {
  if (!HB) return;
  const car = HB.car;
  if (car && !HB.cop && car.x >= car.stop - .1) spawnCop();
  const cop = HB.cop && simById(HB.cop), th = simById(HB.thief);
  if (car && HB.cop && !cop) { car.hold = 0; car.siren = 0; car.wait = car.t + 1; }
  if (car && G.t - car.at > 240) { car.hold = 0; car.siren = 0; if (cop) despawn(cop); if (th) despawn(th); }
  if (!th && (!car || !car.hold)) HB = null;
}

// ---- fall som utreds och upptäckta inbrott -------------------------------------------------------------
function caseName(c) { return c.kind === 'ficktjuv' ? 'fickstölden' : 'inbrottet'; }
function discoverCases() {
  const C = crime(), aw = homeAwake();
  if (!aw.length || HB) return;
  for (const c of C.cases) {
    if (c.found || c.kind !== 'inbrott') continue;
    c.found = 1; c.reported = 1; c.solveAt = G.t + 1440 + rnd(1440);
    const what = c.items.map(i => OBJ[i.t] ? OBJ[i.t].n : 'en sak');
    toast(`${aw[0].name} upptäckte att någon har brutit sig in! Borta: ${what.join(', ')}${c.cash ? ` och ${c.cash} kr` : ''}. Polisen är på väg för att ta upp en anmälan.`, '🚨', aw[0]);
    notify('🚨 Inbrott hemma!'); sfx('wish'); logEv('Familjen upptäckte ett inbrott.');
    for (const s of hh()) if (s.state !== 'away' && s.stage !== 'bebis') addMood(s, 'inbrott');
    HB = { thief: null, loot: [], cash: 0, seen: 1, caught: 0, arrested: 0, report: 1 }; callPolice();
    return;
  }
}
function resolveCases() {
  const C = crime(), fp = famPolice();
  for (const c of [...C.cases]) {
    if (!c.reported) { if (G.t - c.at > 3 * 1440) C.cases.splice(C.cases.indexOf(c), 1); continue; }
    if (G.t < c.solveAt) continue;
    C.cases.splice(C.cases.indexOf(c), 1);
    const p = clamp(.25 + C.safe / 300 + (c.seen ? .15 : 0) + (fp ? .05 + fp.job.lvl * .03 : 0), .1, .85);
    if (chance(p)) {
      C.solved++; safeAdd(2); jailAdd();
      G.inv = G.inv || []; for (const it of c.items) G.inv.push({ t: it.t, c: it.c, extra: it.extra });
      if (c.cash) earn(c.cash);
      const got = [c.items.length ? 'sakerna ligger i förrådet' : '', c.cash ? `${c.cash} kr är tillbaka` : ''].filter(Boolean).join(' och ');
      toast(`Polisen har löst ${caseName(c)}! Tjuven är gripen – ${got}.`, '🚔');
      for (const s of hh()) { s.moodlets = s.moodlets.filter(m => m.k !== 'inbrott' && m.k !== 'bestulen'); if (s.stage !== 'bebis') addMood(s, 'trygg'); }
      if (fp && fp.job) { fp.job.perf = clamp(fp.job.perf + 5, 0, 100); addMood(fp, 'grep_skurk'); toast(`${fp.name} var med och löste fallet på jobbet!`, '👮', fp); }
      logEv(`Polisen löste ${caseName(c)}.`);
    } else {
      safeAdd(-1);
      const v = Math.round((lootValue(c.items) + (c.cash || 0)) * .5);
      if (v > 0) earn(v);
      toast(`Polisen lade ner utredningen om ${caseName(c)} – tjuven hittades aldrig. ${v > 0 ? `Försäkringen betalar ${v} kr.` : ''}`, '📁');
      logEv(`Utredningen om ${caseName(c)} lades ner.`);
    }
  }
}
function jailAdd() { const C = crime(); C.jail.push({ until: G.t + 1440 + rnd(1440), k: rnd(1000) }); if (C.jail.length > 2) C.jail.shift(); }

// ---- ficktjuvar i stan -------------------------------------------------------------------------------
const PICK_AT = ['torg', 'klubb', 'park', 'kafe'];
{
  const _cm = cityMinute;
  cityMinute = function (s) {
    _cm.apply(this, arguments);
    const V = s.trip; if (!V || V.leaving || V.pick || s.state !== 'away') return;
    if (!PICK_AT.includes(placeKey(V.p)) || G.money < 150 || !isAdult(s)) return;
    if (!chance(.0007 * crimeRate() * (placeKey(V.p) === 'klubb' ? 1.6 : 1))) return;
    V.pick = 1;
    const amt = Math.min(G.money, 100 + rnd(301)); spend(amt, false);
    crime().cases.push({ id: ++G.nid, kind: 'ficktjuv', items: [], cash: amt, at: G.t, found: 1, reported: 0, seen: 0, who: s.id });
    addMood(s, 'bestulen');
    vlog(s, `Plånboken är borta! En ficktjuv tog ${amt} kr.`);
    toast(`${s.name} blev av med plånboken (${amt} kr) på ${PLACES[V.p].n}! Anmäl stölden hos polisen.`, '👛', s);
    logEv(`${s.name} blev bestulen av en ficktjuv.`);
  };
}
Object.assign(CACTS, {
  anmala: { n: 'Anmäla ett brott', e: '📝', dur: 20, at: ['polis'], eff: { komfort: -.05 }, anim: 'talk',
    ok: () => crime().cases.some(c => c.found && !c.reported),
    done: s => {
      const open = crime().cases.filter(c => c.found && !c.reported);
      for (const c of open) { c.reported = 1; c.solveAt = G.t + 720 + rnd(2160); }
      vlog(s, `Polisen tog upp ${open.length > 1 ? open.length + ' anmälningar' : 'anmälan'} och lovade att höra av sig.`);
    } },
  tipsa: { n: 'Lämna ett tips', e: '🕵️', dur: 15, at: ['polis'], eff: { noje: .3 }, anim: 'talk', skill: ['logik', .3],
    ok: () => crime().cases.some(c => c.reported),
    done: s => { for (const c of crime().cases) if (c.reported) c.solveAt = Math.max(G.t + 60, c.solveAt - 600); if (chance(.5)) { safeAdd(1); vlog(s, 'Tipset ledde polisen rätt på spåret!'); } else vlog(s, 'Polisen antecknade tipset.'); } }
});
// polisstationen visar hur tryggt det är i stan
{
  const P = PLACES.polis, base = P.desc;
  Object.defineProperty(P, 'desc', { get: () => `${base} Trygghet i stan: ${crime().safe}/100.${crime().cases.some(c => c.reported) ? ' 📁 Pågående utredning.' : ''}`, configurable: true });
}

// ---- brottsplatser i stan ------------------------------------------------------------------------------
const SCENE_KINDS = {
  ran: { n: 'rån', e: '💰', at: ['kafe', 'torg', 'bibliotek', 'gym'] },
  snatteri: { n: 'snatteri', e: '🛍️', at: ['torg', 'kafe'] },
  brak: { n: 'bråk', e: '👊', at: ['klubb'], night: 1 },
  klotter: { n: 'klotter', e: '🎨', at: ['park', 'bibliotek', 'gym'] },
  cykel: { n: 'cykelstöld', e: '🚲', at: ['park', 'torg', 'bibliotek'] }
};
function sceneStart(force) {
  const C = crime(); if (C.scene) return null;
  const h = hourOf(), late = h >= 20 || h < 3;
  const kinds = Object.entries(SCENE_KINDS).filter(([, K]) => !!K.night === late);
  const opts = [];
  for (const [k, K] of kinds) for (const p of K.at) if (PLACES[p] && (force || isOpen(PLACES[p]))) opts.push([k, p]);
  if (!opts.length) return null;
  const [k, p] = pick(opts), fp = famPolice(), atWork = fp && fp.state === 'away' && fp.awayKind === 'work';
  C.scene = { k, p, at: G.t, until: G.t + 80 + rnd(70), caught: chance(clamp(.45 + C.safe / 300 + (atWork ? .15 : 0), .2, .9)) ? 1 : 0, fp: atWork ? fp.id : null };
  const K = SCENE_KINDS[k];
  logEv(`Polisen ryckte ut till ${PLACES[p].n} (${K.n}).`);
  if (atWork) toast(`${fp.name} rycker ut med blåljus till ${PLACES[p].n} – ${K.n}!`, '🚓', fp);
  for (const s of hh()) if (s.state === 'away' && s.awayKind === 'stad' && s.trip && s.trip.p === p) { addMood(s, 'vittne'); vlog(s, `${K.e} Ett ${K.n} utanför! Polisen kom med blåljus.`); toast(`${s.name} såg ett ${K.n} vid ${PLACES[p].n}. Polisen är på plats.`, '🚓', s); }
  return C.scene;
}
function sceneEnd() {
  const C = crime(), S = C.scene; if (!S) return; C.scene = null;
  const K = SCENE_KINDS[S.k], P = PLACES[S.p];
  if (S.caught) { safeAdd(1); jailAdd(); C.solved++; } else safeAdd(-2);
  const fp = S.fp && simById(S.fp);
  if (fp && fp.job && fp.job.c === 'polis') {
    if (S.caught) { fp.job.perf = clamp(fp.job.perf + 5, 0, 100); earn(200); addMood(fp, 'grep_skurk'); toast(`${fp.name} grep gärningspersonen bakom ${K.n}et vid ${P.n}! Bonus 200 kr.`, '👮', fp); }
    else toast(`Skurken bakom ${K.n}et vid ${P.n} kom undan ${fp.name} och kollegorna.`, '🏃', fp);
  }
  logEv(S.caught ? `Polisen grep den skyldige vid ${P.n}.` : `Den skyldige vid ${P.n} kom undan.`);
}
// ritas varje bildruta i stadsvyn: polisbilar, avspärrning, poliser och fångar i arresten
function crimePrims(list) {
  const C = G.crime; if (!C) return;
  const ref = { k: 'deco' };
  for (const [i, j] of C.jail.entries()) {
    const x = i ? 5.9 : 3.45, y = -40.4;
    P1(list, ref, x - .25, y - .25, x + .25, y + .25, 40, c => staff(c, x, y, 3));
  }
  const S = C.scene; if (!S) return;
  const P = PLACES[S.p]; if (!P) return;
  const cx = P.x + P.w / 2, ry = RY[1];
  svCar(list, ref, cx - 2.4, ry + 1.2, false, 'polis', false);
  svCar(list, ref, cx + 2.2, ry + 2.6, false, 'polis', true);
  // avspärrningsband längs trottoaren
  const y = ry + 4.6, xs = [cx - 3.6, cx - 1.2, cx + 1.2, cx + 3.6];
  P1(list, ref, xs[0], y - .05, xs[3], y + .05, 14, c => {
    for (const x of xs) { const [a, b] = iso(x, y, 0), [, b2] = iso(x, y, 12); c.strokeStyle = '#3b3b48'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a, b); c.lineTo(a, b2); c.stroke(); }
    const t = R.time;
    for (let k = 0; k < xs.length - 1; k++) {
      const [a, b] = iso(xs[k], y, 10), [a2, b2] = iso(xs[k + 1], y, 10);
      c.lineWidth = 2.6; c.setLineDash([5, 5]); c.lineDashOffset = 0; c.strokeStyle = '#f6d04d'; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo((a + a2) / 2, (b + b2) / 2 + 3 + Math.sin(t * 2 + k) * .8, a2, b2); c.stroke();
      c.lineDashOffset = 5; c.strokeStyle = '#2b2b33'; c.stroke(); c.setLineDash([]);
    }
  });
  const ppl = [[cx - .6, y + .7, 6], [cx + .9, y + .5, 6]];
  if (S.caught && G.t - S.at > 30) ppl.push([cx + .2, y + 1.3, 3]);
  else if (G.t - S.at < 40) ppl.push([cx + .2, y + 1.6, 0]);
  for (const [x, yy, k] of ppl) P1(list, ref, x - .25, yy - .25, x + .25, yy + .25, 40, c => staff(c, x, yy, k));
  P1(list, ref, cx - .2, y + .9, cx + .2, y + 1.1, 120, c => { const [a, b] = iso(cx + .1, y + 1, 95 + Math.sin(R.time * 3) * 5); c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText('🚨', a, b); });
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); crimePrims(list); };
}

// ---- klockan ------------------------------------------------------------------------------------------
function crimeHour() {
  const C = crime(), h = hourOf();
  C.jail = C.jail.filter(j => j.until > G.t);
  resolveCases();
  if (C.scene && G.t >= C.scene.until) sceneEnd();
  if (!C.scene && G.t - (C.lastScene || -9999) > 720 && chance(.025 * crimeRate())) { if (sceneStart()) C.lastScene = G.t; }
  // inbrott: på natten när alla sover eller på dagen när huset är tomt
  if (HB || dayOf() < 2 || G.t - C.lastHome < 12 * 1440) return;
  const home = hh().filter(s => s.state !== 'away' && s.stage !== 'bebis');
  const fp = famPolice(), fpLvl = fp ? 1 - Math.min(.4, fp.job.lvl * .06) : 1;
  const mult = crimeRate() * (hasAlarm() ? .35 : 1) * fpLvl;
  if (h >= 1 && h < 5 && home.length && home.every(asleep) && chance(.012 * mult)) brottInbrott();
  else if (h >= 9 && h < 17 && !home.length && !hh().some(s => s.stage === 'bebis' && s.state !== 'away') && chance(.015 * mult)) brottInbrott();
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    homeMinute(); discoverCases();
    if (Math.floor(G.t) % 60 === 0) crimeHour();
  };
}

// ---- grannarna pratar om inbrottet: ett rykte, nyheter i Grannar och några grannar köper larm ----
function brottPrat(gripen) {
  if (typeof nlRyStart !== 'function' || !G.npcs || !HB || HB.prat) return;
  HB.prat = 1;
  Object.assign(NL_RY, {
    inbrott: { v: 0, saft: 45, p: .9, t: ['Det var inbrott hos {a}', 'En tjuv bröt sig in hos {a} mitt i natten', 'Hela huset hos {a} blev länsat av tjuvar'] },
    vakthund: { v: 1, saft: 35, p: .8, t: ['Hunden hos {a} skällde bort en inbrottstjuv', 'Hunden hos {a} fångade en tjuv alldeles själv', '{a} har den modigaste hunden i hela stan'] },
  });
  if (typeof NL_RY_TAG !== 'undefined') Object.assign(NL_RY_TAG, { inbrott: 'rykte', vakthund: 'rykte' });
  const a = hh().find(x => isAdult(x) && present(x)) || hh().find(isAdult); if (!a) return;
  const pool = G.npcs.filter(n => isAdult(n) && !G.sims.includes(n)), saw = [];
  for (let i = 0; i < 2 + rnd(2) && pool.length; i++) saw.push(pool.splice(rnd(pool.length), 1)[0]);
  if (!saw.length) return;
  const hund = HB.hund ? petById(HB.hund) : null, nm = saw.map(n => n.name), names = nm.length > 1 ? nm.slice(0, -1).join(', ') + ' och ' + nm[nm.length - 1] : nm[0], ids = saw.map(n => n.id).concat(a.id);
  const R = nlRyStart(hund ? 'vakthund' : 'inbrott', a, null, saw[0]);
  if (R) for (const n of saw.slice(1)) R.hord[n.id] = { t: G.t, ver: 0, tror: 1, fran: null };
  nlLog('🚨', `${names} såg polisen hos familjen ${G.name}. Det var inbrott, och tjuven ${gripen ? 'blev gripen' : 'kom undan'}.`, ids, 'rykte');
  if (hund) nlLog('🐕', `Grannarna berömmer ${hund.name}, som skällde på tjuven hos familjen ${G.name}.`, ids, 'rykte');
  // oroliga grannar skaffar larm (fler om tjuven kom undan)
  const kopare = saw.filter(() => chance(gripen ? .35 : .6));
  for (const n of kopare) nlLog('🔒', `${n.name} har skaffat inbrottslarm efter inbrottet hos familjen ${G.name}.`, [n.id], 'kedja');
  toast(`${names} såg polisbilen. Snart pratar hela kvarteret om inbrottet${hund ? ` och om ${hund.name}` : ''}.`, '🗣️');
}
