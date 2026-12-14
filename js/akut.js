/* Liv_Sim 2 – jobb på polisen, taxistationen och sjukhuset, och ambulansen som rycker ut vid olyckor och svår sjukdom. */
'use strict';

// ---- jobb ---------------------------------------------------------------------------------------------
// place = arbetsplatsen i stan (syns med en markering medan figuren jobbar), car = vem som hämtar
Object.assign(CAREERS, {
  polis: { n: 'Polis', e: '👮', start: 7, hrs: 8, days: [1, 2, 3, 4, 6], sk: ['fitness', 'logik'], place: 'polis', car: 'polis',
    t: ['Polisaspirant', 'Polisassistent', 'Inspektör', 'Kommissarie', 'Polischef', 'Rikspolischef'], pay: [72, 108, 155, 220, 310, 450] },
  taxi: { n: 'Taxi', e: '🚕', start: 14, hrs: 7, days: [3, 4, 5, 6, 0], sk: ['charm', 'logik'], place: 'taxi', car: 'taxi',
    t: ['Lärling', 'Taxichaufför', 'Stadskännare', 'Trafikledare', 'Åkeriägare', 'Taxikung'], pay: [60, 92, 135, 195, 280, 410] }
});
CAREERS.vard.place = 'sjukhus';
// små händelser när man kommer hem från jobbet
const JOB_STORIES = {
  polis: [
    s => { earn(200); s.job.perf = clamp(s.job.perf + 8, 0, 100); addMood(s, 'hjaltedag'); return ['🚓', `${s.name} grep en cykeltjuv på bar gärning! Bonus 200 kr.`]; },
    s => { addMood(s, 'hjaltedag'); return ['🧒', `${s.name} hjälpte ett vilset barn att hitta hem till sina föräldrar.`]; },
    s => { needAdd(s, 'noje', -15); return ['📋', `${s.name} skrev rapporter hela dagen. Det var tråkigt.`]; },
    s => { s.job.perf = clamp(s.job.perf + 5, 0, 100); return ['🚦', `${s.name} dirigerade trafiken när ljusen gick sönder. Bra jobbat!`]; }
  ],
  taxi: [
    s => { earn(150); return ['💸', `${s.name} fick 150 kr i dricks av en glad kund.`]; },
    s => { addMood(s, 'hjaltedag'); return ['⭐', `${s.name} körde en känd artist till stan och fick en autograf!`]; },
    s => { needAdd(s, 'noje', -15); return ['🚗', `${s.name} satt fast i bilkö nästan hela passet.`]; },
    s => { s.job.perf = clamp(s.job.perf + 6, 0, 100); return ['👶', `${s.name} körde en blivande mamma till sjukhuset i sista sekunden!`]; }
  ],
  vard: [
    s => { s.job.perf = clamp(s.job.perf + 10, 0, 100); addMood(s, 'hjaltedag'); return ['❤️', `${s.name} var med och räddade ett liv på akuten idag.`]; },
    s => { needAdd(s, 'energi', -20); return ['😮‍💨', `${s.name} fick ta ett dubbelpass. Det var tungt.`]; },
    s => { addMood(s, 'hjaltedag'); return ['💐', `En patient gav ${s.name} blommor som tack.`]; }
  ]
};
Object.assign(MOODLETS, {
  hjaltedag: { n: 'Gjorde skillnad på jobbet', v: 12, emo: 'strålande', dur: 480 },
  orolig: { n: 'Orolig för familjen', v: -14, emo: 'ledsen', dur: 720 },
  lattad: { n: 'Lättad att alla är hemma', v: 10, emo: 'glad', dur: 360 },
  gips: { n: 'Gips på armen', v: -6, emo: 'obekvam', dur: 2880 },
  akut_skada: { n: 'Har ont', v: -22, emo: 'ledsen', dur: 240 },
  stukad: { n: 'Stukad fot', v: -10, emo: 'obekvam', dur: 1440 },
  brannsar: { n: 'Brände sig', v: -8, emo: 'arg', dur: 600 },
  besok_sjukhus: { n: 'Hälsade på familjen på sjukhuset', v: 10, emo: 'glad', dur: 360 }
});
{
  const _rh = returnHome;
  returnHome = function (s) {
    const work = s.awayKind === 'work' && s.job ? s.job.c : null;
    _rh.apply(this, arguments);
    if (work && JOB_STORIES[work] && s.job && chance(.3)) { const [e, t] = pick(JOB_STORIES[work])(s); setTimeout(() => toast(t, e, s), 1500); logEv(t); }
  };
}

// ---- skador och svår sjukdom -----------------------------------------------------------------------------
// akut: 1 = ambulansen kommer. stay = timmar på sjukhuset.
Object.assign(ILLS, {
  stukad_fot: { n: 'Stukad fot', e: '🦶', days: 1, cont: 0, eff: { komfort: -.06 }, mood: 'stukad', sound: ['😣', '🦶'], noExercise: 1, injury: 1 },
  brannsar: { n: 'Brännsår', e: '🩹', days: .5, cont: 0, eff: { komfort: -.04 }, mood: 'brannsar', sound: ['🔥', '😖'], injury: 1 },
  bruten_arm: { n: 'Bruten arm', e: '🦴', days: 2, cont: 0, eff: { komfort: -.1 }, mood: 'akut_skada', sound: ['😭'], akut: 1, stay: 6, noExercise: 1, injury: 1, how: 'har ramlat och brutit armen' },
  svar_brannskada: { n: 'Svår brännskada', e: '🔥', days: 2, cont: 0, eff: { komfort: -.12 }, mood: 'akut_skada', sound: ['😭'], akut: 1, stay: 5, injury: 1, how: 'har bränt sig illa vid spisen' },
  lunginflammation: { n: 'Lunginflammation', e: '🫁', days: 3, cont: 0, eff: { energi: -.08 }, mood: 'sjuk_influensa', sound: ['🤒', '😵‍💫'], akut: 1, stay: 20, how: 'har fått så hög feber att influensan blivit lunginflammation' },
  kollaps: { n: 'Kollaps', e: '😵', days: 2, cont: 0, eff: { energi: -.05 }, mood: 'akut_skada', sound: ['😵'], akut: 1, stay: 12, how: 'har kollapsat' },
  gips: { n: 'Gips', e: '🦴', days: 2, cont: 0, eff: { komfort: -.02 }, mood: 'gips', sound: ['🦴', '✍️'], noExercise: 1, injury: 1 }
});

function akutBusy(s) { return !s || s.role !== 'hh' || s.stage === 'bebis' || s.state === 'away' || CARS.some(c => c.kind === 'amb' && c.sim === s.id); }
// lindriga skador sköts hemma
function minorInjury(s, k) {
  if (akutBusy(s) || s.ill) return;
  const I = ILLS[k]; s.ill = { k, left: I.days * 1440, since: G.t }; addMood(s, I.mood); bubble(s, I.e, 3);
  toast(`${s.name} ${k === 'stukad_fot' ? 'trampade snett och stukade foten. Vila och is hjälper!' : 'brände sig lite på spisen. Kallt vatten och ett plåster!'}`, I.e, s);
  logEv(`${s.name} fick ${I.n.toLowerCase()}.`);
}
// allvarligt: familjen ringer 112 och ambulansen kommer till huset
function emergency(s, k) {
  if (akutBusy(s)) return false;
  const I = ILLS[k];
  if (s.ill && ILLS[s.ill.k] && ILLS[s.ill.k].mood) s.moodlets = s.moodlets.filter(m => m.k !== ILLS[s.ill.k].mood);
  s.ill = { k, left: I.days * 1440, since: G.t }; s.sickDay = dayOf();
  addMood(s, I.mood); bubble(s, I.e, 4);
  for (const o of hh()) if (o !== s && o.stage !== 'bebis') addMood(o, 'orolig');
  const car = spawnCar('amb', s, 'ambulans'); car.hold = 1; car.siren = 1; car.at = G.t; car.x = -6;
  clearQueue(s); s.cur = null; s.pose = 'stand'; s.anim = null;
  queue(s, A.akut(k), true);
  toast(`${s.name} ${I.how}! Familjen ringer 112 – ambulansen är på väg.`, '🚑', s);
  notify(`🚑 ${s.name} behöver ambulans!`); logEv(`${s.name} ${I.how} och fick åka ambulans.`); sfx('wish');
  return true;
}
A.akut = (k) => ({ k: 'akut', n: 'Åka ambulans', e: '🚑', ill: k, noCancel: true });
function akutPhases(s, a) {
  const car = CARS.find(c => c.kind === 'amb' && c.sim === s.id), gx = Math.round(car ? car.stop : 9.5);
  return [{ k: 'walk', goals: [[gx, SIDEWALK], [gx - 1, SIDEWALK], [gx + 1, SIDEWALK], [gx + 2, SIDEWALK]] },
    { k: 'do', dur: 2, anim: 'wave', e: '🚑' },
    { k: 'fn', fn: s2 => akutBoard(s2, a.ill) }];
}
function akutBoard(s, k) {
  const car = CARS.find(c => c.kind === 'amb' && c.sim === s.id); if (car) { car.hold = 0; car.wait = car.t + 1.2; }
  const I = ILLS[k] || ILLS.kollaps;
  if (G.money >= 200) spend(200, false);
  s.state = 'away'; s.awayKind = 'akuten'; s.awayStart = G.t; s.awayUntil = G.t + (I.stay || 6) * 60; s.trip = { ill: k };
  release(s); s.path = null; s.q = []; s.carry = null;
  if (typeof memory === 'function') { const F = (s._akutMem = s._akutMem || {}); if (!F.first) { F.first = 1; memory([s], '🚑', `{n} åkte ambulans till sjukhuset (${I.n.toLowerCase()}).`, { k: 'ovrigt', snap: false, quiet: true }); } }
}
TRIPS.akuten = {
  n: 'Akuten', e: '🚑', where: 'inlagd på sjukhuset', mins: 360, car: 1, carC: 'taxi', fresh: 1,
  home: (s, d) => {
    const k = d && d.ill;
    s.moodlets = s.moodlets.filter(m => !['akut_skada', 'sjuk_influensa'].includes(m.k));
    if (k === 'bruten_arm') { s.ill = { k: 'gips', left: ILLS.gips.days * 1440, since: G.t }; addMood(s, 'gips'); toast(`${s.name} är hemma från sjukhuset med gips på armen. Inget hoppande på ett tag!`, '🦴', s); }
    else { s.ill = null; s.immune = G.t + 1440; addMood(s, 'frisk_igen'); toast(`${s.name} är hemma från sjukhuset och mår mycket bättre!`, '🏥', s); }
    if (typeof healthInit === 'function') { healthInit(s); s.health = clamp(s.health + 4, 0, 100); }
    Object.assign(s.needs, { hunger: Math.max(s.needs.hunger, 65), energi: Math.max(s.needs.energi, 60), hygien: Math.max(s.needs.hygien, 60) });
    for (const o of hh()) { o.moodlets = o.moodlets.filter(m => m.k !== 'orolig'); if (o !== s && o.stage !== 'bebis') addMood(o, 'lattad'); }
    logEv(`${s.name} kom hem från sjukhuset.`);
  }
};
// om figuren inte kan gå till ambulansen bärs den in på bår
function akutWatch() {
  for (const car of CARS) if (car.kind === 'amb' && car.hold && G.t - car.at > 45) { const s = simById(car.sim); if (s && s.state !== 'away') { clearQueue(s); s.cur = null; akutBoard(s, s.ill ? s.ill.k : 'kollaps'); } else car.hold = 0; }
}

// ---- vad som kan hända --------------------------------------------------------------------------------
const RISKY = { studsa: .016, klattra: .014, gunga: .006, cykla: .006, boxas: .008, lyfta: .006, trana: .004, dansa: .003 };
{
  const _emit = emit;
  emit = function (s, ev, data = {}) {
    _emit(s, ev, data);
    if (!s || s.role !== 'hh' || (ev !== 'it' && ev !== 'meal') || s.state === 'away' || s.ill) return;
    if (s._inj && s._inj > G.t - 3 * 1440) return;
    const mult = (hasTrait(s, 'klantig') ? 2 : 1) * ((s.skills.fitness || 0) >= 6 ? .5 : 1) * (s.needs.energi < 20 ? 1.6 : 1);
    if (ev === 'it' && RISKY[data.id] && chance(RISKY[data.id] * mult)) { s._inj = G.t; if (chance(.45)) emergency(s, 'bruten_arm'); else minorInjury(s, 'stukad_fot'); }
    if (ev === 'meal' && chance(.012 * mult * ((s.skills.matlagning || 0) < 3 ? 2 : .5))) { s._inj = G.t; if (chance(.25)) emergency(s, 'svar_brannskada'); else minorInjury(s, 'brannsar'); }
  };
}
if (TRIPS.jogga) { const _jh = TRIPS.jogga.home; TRIPS.jogga.home = function (s) { _jh.apply(this, arguments); if (!s.ill && chance(.02 * (hasTrait(s, 'klantig') ? 2 : 1))) setTimeout(() => minorInjury(s, 'stukad_fot'), 2500); }; }
function onPassout(s) { if ((s.stage === 'aldre' || (s.health ?? 60) < 30) && chance(.3)) setTimeout(() => emergency(s, 'kollaps'), 1200); }
{
  const _hm = healthMinute;
  healthMinute = function () {
    _hm.apply(this, arguments);
    akutWatch();
    if (Math.floor(G.t) % 60 !== 0) return;
    for (const s of hh()) {
      if (s.stage === 'bebis' || s.state === 'away') continue;
      const h = s.health ?? 60, old = s.stage === 'aldre';
      if (s.ill && s.ill.k === 'influensa' && G.t - (s.ill.since || G.t) > 600 && chance(.012 * (h < 40 ? 2.5 : 1) * (old ? 2 : 1) * (s.ill.med ? .3 : 1))) emergency(s, 'lunginflammation');
      else if (!s.ill && old && h < 30 && chance(.0006)) emergency(s, 'kollaps');
    }
  };
}
// hälsa på någon i familjen som ligger på sjukhuset
{
  const _done = CACTS.halsa_pa.done;
  CACTS.halsa_pa.done = s => { if (_done) _done(s); const p = hh().find(o => o.awayKind === 'akuten'); if (p) { addMood(s, 'besok_sjukhus'); addMood(p, 'besok_sjukhus'); needAdd(p, 'socialt', 30); vlog(s, `${s.name} satt en stund hos ${p.name} på avdelningen. ❤️`); } };
}

// ---- ambulanssjukvårdare med bår vid ambulansen ------------------------------------------------------------
{
  const _cp = carPrims;
  carPrims = function (list) {
    _cp(list);
    for (const car of CARS) {
      if (car.kind !== 'amb' || car.left || car.x < car.stop - .05) continue;
      const bx = car.x - 7, by = 13.9;   // bakom ambulansen så att den inte skymmer
      list.push({ x0: bx - .2, y0: by - .5, x1: bx + 2.5, y1: by + .5, z0: 0, z1: 70, ref: { k: 'deco' }, draw: c => {
        for (const lx of [bx, bx + 1.3]) drawBox(c, lx, by - .25, 0, lx + .08, by + .25, 12, '#9aa3b0');
        drawBox(c, bx - .1, by - .32, 12, bx + 1.5, by + .32, 16, '#f2a541', { top: '#ffd08a' }); drawBox(c, bx, by - .25, 16, bx + .4, by + .25, 20, '#fff');
        person(c, bx + 2.1, by - .4, 2, R.time, { s: 2.1 });
      } });
    }
  };
}
