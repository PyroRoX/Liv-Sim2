/* Liv_Sim 2 – ålder i levnadsår. Ett levnadsår är en spelvecka (7 dagar), så ett liv på ca 85 år tar ca 600 dagar.
   Livsfaserna räknas som förut i dagar (STAGES.days = levnadsår × 7, s.age = dagar i fasen), och åldern i år räknas fram här.
   Kalenderåret (365 dagar, kalender.js) styr årstiderna. Levnadsåret styr ålder, födelsedagar, lån och Kronofogden. */
'use strict';

const LIFE_YEAR = 7;                                                        // dagar per levnadsår
const AGE_Y0 = { bebis: 0, barn: 3, tonaring: 13, ung: 20, vuxen: 30, aldre: 67 };   // ålder när fasen börjar
const PET_AGE_Y0 = { unge: 0, vuxen: 1, senior: 9 };
const OLD_STAGE_DAYS = { bebis: 2, barn: 6, tonaring: 6, ung: 12, vuxen: 12, aldre: 9 }, OLD_PET_DAYS = { unge: 3, vuxen: 16, senior: 8 };

const ageY = s => Math.floor((AGE_Y0[s.stage] || 0) + (s.age || 0) / LIFE_YEAR);
const petAgeY = p => Math.floor((PET_AGE_Y0[p.stage] || 0) + (p.age || 0) / LIFE_YEAR);
const ageStr = s => { const y = ageY(s); return y + ' år'; };
// dagar tills nästa födelsedag, med åldrandets hastighet
function daysToBirthday(s, mult = 1) { return mult ? (LIFE_YEAR - ((s.age || 0) % LIFE_YEAR)) / mult : Infinity; }

// sparfiler från före levnadsåren: åldern i fasen skalas om (personer och husdjur får flaggan ay)
function ageMigrate(g) {
  for (const s of [...(g.sims || []), ...(g.npcs || [])]) {
    if (s.ay) continue; s.ay = 1;
    const o = OLD_STAGE_DAYS[s.stage], n = STAGES[s.stage]; if (o && n) s.age = (s.age || 0) / o * n.days;
    if (s.extraDays) s.extraDays *= LIFE_YEAR;
  }
  for (const p of g.pets || []) { if (p.ay) continue; p.ay = 1; const o = OLD_PET_DAYS[p.stage], n = PET_STAGES[p.stage]; if (o && n) p.age = (p.age || 0) / o * n.days; }
}

// födelsedag när åldern i år slår om (fasbyten sköts av growUp)
function ageBirthday(s, before) {
  const y = ageY(s); if (y <= before || s.role !== 'hh') return;
  addMood(s, 'fodelsedag'); sfx('wish');
  toast(`🎂 Grattis! ${s.name} fyller ${y} år idag.`, '🎂', s); logEv(`${s.name} fyllde ${y} år.`);
  if (y % 10 === 0 && typeof evFire === 'function') evFire('kalas', s);    // jämna år firas med kalas
}

// grannarna i Granvägen åldras från dagen de flyttade in (o.d0), och de äldsta flyttar till ett äldreboende
function gvAged(o) { if (!o || typeof o !== 'object') return 0; if (o.d0 == null) o.d0 = dayOf(); return Math.floor((dayOf() - o.d0) / LIFE_YEAR); }
function ageNewDay() {
  const S = G.gv; if (!S || !S.occ || typeof gvFolk !== 'function') return;
  for (const id in S.occ) {
    const o = S.occ[id]; if (!o || typeof o !== 'object') continue;
    const A = (typeof GV !== 'undefined' && GV.apts || []).find(a => String(a.id) === id), P = A && gvFolk(A);
    if (!P || P.age < 88 || !chance(.15)) continue;
    const used = new Set(Object.values(S.occ).map(x => x && x.n)), sur = pick(GV_NYA.filter(n => !used.has(n))) || pick(GV_NYA);
    news('🏡', `${P.f} ${P.n} (${P.age} år) har flyttat till ett äldreboende. ${sur} flyttar in i lägenheten.`);
    S.occ[id] = { n: sur, typ: pick(Object.keys(GV_INREDNING).filter(t => t !== 'pensionar')), d0: dayOf() };
    if (typeof gvDirty === 'function') gvDirty();
  }
}
