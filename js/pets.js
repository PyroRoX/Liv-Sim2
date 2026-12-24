/* Liv_Sim 2 – husdjur: hundar och katter med egna behov, eget liv och band till familjen */
'use strict';

// ---- data -------------------------------------------------------------------------------------
const PET_KINDS = {
  hund: { n: 'Hund', e: '🐶', pr: 600, young: 'Valp', speed: 2.9, cols: ['#c98d5a', '#f1dfa4', '#3b3b48', '#f4f1ea', '#8d8d99', '#9c5b2e', '#e0b25a'] },
  katt: { n: 'Katt', e: '🐱', pr: 400, young: 'Kattunge', speed: 2.5, cols: ['#f2a541', '#3b3b48', '#f4f1ea', '#8d8d99', '#9c5b2e', '#e7d3b0', '#5a4a42'] }
};
const PET_PATS = [['enf', 'Enfärgad'], ['flack', 'Fläckig'], ['brost', 'Vit bringa'], ['rand', 'Randig']];
const PET_STAGES = { unge: { days: 7, s: .68 }, vuxen: { days: 56, s: 1 }, senior: { days: 28, s: .96 } };   // 1 + 8 + 4 levnadsår (alder.js)
const PET_STAGE_ORDER = ['unge', 'vuxen', 'senior'];
const PET_NEEDS = [['mat', 'Mat', '🍖'], ['lek', 'Lek', '🎾'], ['energi', 'Energi', '⚡'], ['karlek', 'Kärlek', '❤️']];
const PET_DECAY = { mat: .055, lek: .07, energi: .05, karlek: .045 };
const PET_TRAITS = {
  lekfull: { n: 'Lekfull', e: '🎾', d: 'Vill alltid leka och blir extra glad av lek.' },
  kelig: { n: 'Kelig', e: '🥰', d: 'Älskar att bli klappad och söker ofta sällskap.' },
  lat: { n: 'Lat', e: '😴', d: 'Sover gärna halva dagen.' },
  busig: { n: 'Busig', e: '😈', d: 'Hittar på hyss när den har tråkigt.' },
  lydig: { n: 'Lydig', e: '🎓', d: 'Lär sig trick dubbelt så fort.' },
  sjalvstandig: { n: 'Självständig', e: '😼', d: 'Klarar sig länge utan uppmärksamhet.' }
};
const PET_NAMES = {
  hund: ['Bamse', 'Saga', 'Rufus', 'Molly', 'Totte', 'Leia', 'Bosse', 'Nala', 'Zorro', 'Kexet', 'Doris', 'Pricken', 'Ludde', 'Tussi'],
  katt: ['Måns', 'Misse', 'Smulan', 'Findus', 'Tiger', 'Sotis', 'Nisse', 'Kissie', 'Pelle', 'Muffin', 'Sigge', 'Luna', 'Tofs', 'Pyret']
};
const TRICKS = {
  hund: ['Sitt', 'Ligg', 'Ge tass', 'Rulla runt', 'Spela död'],
  katt: ['Komma när man ropar', 'Ge high five', 'Sitta vackert', 'Hoppa genom ring', 'Dansa på bakbenen']
};
const PET_MAX = 3;

// möbler för djur
CAT.push(['djur', 'Husdjur', '🐾']);
Object.assign(OBJ, {
  matskal: { n: 'Matskål Smaskis', cat: 'djur', pr: 60, w: 1, d: 1, b: 0, walk: 1, draw: 'petbowl', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#ff7eb6'], use: [{ a: [.5, 1.5], p: [.5, 1.5], f: [0, -1], pose: 'stand' }], it: ['fyll_skal'], bowl: 4, d2: 'Rymmer fyra portioner djurmat.' },
  matskal2: { n: 'Matautomat Mumsomat', cat: 'djur', lv: 3, pr: 650, w: 1, d: 1, b: 1, walk: 1, draw: 'petbowl', cols: ['#b9c0cc', '#3b3b48', '#f4f1ea'], use: [{ a: [.5, 1.5], p: [.5, 1.5], f: [0, -1], pose: 'stand' }], it: ['fyll_skal'], bowl: 12, auto: 1, d2: 'Fyller på sig själv varje morgon. Rymmer tolv portioner.' },
  djurbadd: { n: 'Djurbädd Mjukis', cat: 'djur', pr: 150, w: 1, d: 1, b: 1, walk: 1, draw: 'petbed', cols: ['#a05bd6', '#3fa7d6', '#e2553f', '#f2a541'], petbed: 1, d2: 'En rund och mjuk bädd att sova i.' },
  djurbadd2: { n: 'Djurbädd Hertiginnan', cat: 'djur', lv: 3, pr: 700, w: 1, d: 1, b: 2, walk: 1, draw: 'petbed', cols: ['#8a2c4a', '#2f6fd1', '#2f8f83'], petbed: 1, d2: 'Sammet, guldkant och dubbla kuddar. Djuret vilar sig piggt dubbelt så fort.' },
  djurbadd3: { n: 'Himmelsbädd Kungapudel', cat: 'djur', lv: 4, pr: 1800, w: 1, d: 1, b: 3, walk: 1, draw: 'petbed', cols: ['#6a2fb0', '#a0283c', '#1f5f4f'], petbed: 1, d2: 'En liten himmelssäng i guld. Ren lyx för den som har allt.' },
  klostrad: { n: 'Klösträd Klättra', cat: 'djur', pr: 250, w: 1, d: 1, b: 1, draw: 'cattree', cols: ['#e7d3b0', '#b5a28a', '#d9b9e8'], scratch: 1, d2: 'Katter klöser här i stället för på soffan – och sover gärna på toppen.' },
  klostrad2: { n: 'Kattslottet Tornet', cat: 'djur', lv: 3, pr: 950, w: 1, d: 1, b: 2, draw: 'cattree', cols: ['#f4f1ea', '#c98d5a', '#8a4fd1'], scratch: 1, d2: 'Tre våningar med hängmatta och gömställe. Katten blir dubbelt så glad.' },
  hundkoja: { n: 'Hundkoja Villa Vovve', cat: 'djur', lv: 2, pr: 450, w: 1, d: 1, b: 1, draw: 'doghouse', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541'], petbed: 1, dog: 1, d2: 'Ett eget hus för hunden på tomten.' },
  leksak: { n: 'Leksakslåda Busbox', cat: 'djur', pr: 120, w: 1, d: 1, b: 0, draw: 'toybox', cols: ['#f6d04d', '#5b6cff', '#ff7eb6'], toy: 1, d2: 'Bollar och gnagleksaker. Djur leker själva här när de har tråkigt.' }
});
Object.assign(IT, {
  fyll_skal: { n: 'Fyll på djurmat', e: '🥣', dur: 3, cost: 15, auto: 1, done: (s, o) => { o.food = OBJ[o.t].bowl; worldDirty = true; } }
});
Object.assign(MOODLETS, {
  gosade_djur: { n: 'Gosade med husdjuret', v: 12, emo: 'glad', dur: 240 },
  lekte_djur: { n: 'Lekte med husdjuret', v: 14, emo: 'glad', dur: 240 },
  promenad: { n: 'Härlig promenad', v: 14, emo: 'glad', dur: 300 },
  nytt_djur: { n: 'Ny familjemedlem!', v: 25, emo: 'strålande', dur: 1440 },
  djur_bus: { n: 'Husdjuret busade', v: -8, emo: 'arg', dur: 180 },
  djur_sorg: { n: 'Saknar husdjuret', v: -25, emo: 'ledsen', dur: 2880 },
  trick: { n: 'Stolt djurtränare', v: 15, emo: 'strålande', dur: 360 }
});

// ---- hjälp --------------------------------------------------------------------------------------
const petById = id => (G.pets || []).find(p => p.id === id);
const petsHere = () => (G.pets || []).filter(p => p.state === 'here');
const petYoung = p => p.stage === 'unge';
const petLabel = p => (petYoung(p) ? PET_KINDS[p.kind].young : p.stage === 'senior' ? 'Senior' + PET_KINDS[p.kind].n.toLowerCase() : PET_KINDS[p.kind].n);
const petHas = (p, t) => p.trait === t;
const petNeed = (p, k, v) => { p.needs[k] = clamp(p.needs[k] + v, 0, 100); };
function petBubble(p, e, sec = 2.5) { p.bub = { e, real: performance.now() + sec * 1000 }; }
function petBond(p, s, v) { p.bond = p.bond || {}; p.bond[s.id] = clamp((p.bond[s.id] || 0) + v, 0, 100); }
function petBest(p) { let b = null, v = -1; for (const s of hh()) { const x = (p.bond || {})[s.id] || 0; if (x > v) { v = x; b = s; } } return v > 5 ? b : null; }
function petMood(p) { const n = p.needs; return Math.round((n.mat + n.lek + n.energi + n.karlek) / 4); }

function newPet(o = {}) {
  const kind = o.kind || 'hund', K = PET_KINDS[kind];
  return Object.assign({
    id: ++G.nid, kind, name: pick(PET_NAMES[kind]), col: rnd(K.cols.length), col2: rnd(K.cols.length), pat: pick(PET_PATS)[0],
    trait: pick(Object.keys(PET_TRAITS)), stage: 'unge', age: 0, ay: 1, size: .9 + Math.random() * .25,
    needs: { mat: 80, lek: 80, energi: 80, karlek: 80 }, bond: {}, tricks: 0, trickXp: 0,
    x: 9.5, y: SIDEWALK + .5, dir: [0, 1], state: 'here', anim: null, path: null, act: null, born: G.t
  }, o);
}
function adoptPet(p, quiet) {
  G.pets = G.pets || []; G.pets.push(p);
  const d = frontDoor(); p.x = d[0] + .5; p.y = Math.min(SIDEWALK, d[1] + 1) + .5;
  if (!G.objs.some(o => OBJ[o.t].bowl)) autoPlace('matskal', d, true);
  if (!G.objs.some(o => OBJ[o.t].petbed && (!OBJ[o.t].dog || p.kind === 'hund'))) autoPlace('djurbadd', d, true);
  for (const o of G.objs) if (OBJ[o.t].bowl && !o.food) o.food = OBJ[o.t].bowl;
  rebuildWorld();
  for (const s of hh()) { addMood(s, 'nytt_djur'); petBond(p, s, 10); }
  logEv(`${p.name} (${petLabel(p).toLowerCase()}) flyttade in hos familjen ${G.name}.`);
  if (!quiet) { toast(`Välkommen hem, ${p.name}! ${PET_KINDS[p.kind].e}`, '🐾'); confetti(p); sfx('wish'); }
}

// ---- simulering -------------------------------------------------------------------------------------
function tickPets(dt) {
  if (!G.pets || !G.pets.length) return;
  for (const p of [...G.pets]) tickPet(p, dt);
}
function petMove(p, dt) {
  const sp = PET_KINDS[p.kind].speed * (petYoung(p) ? .85 : p.stage === 'senior' ? .7 : 1) * (p.act && p.act.run ? 1.7 : 1);
  let left = sp * dt;
  while (left > 0 && p.path && p.path.length) {
    const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (d > 1e-4) p.dir = [dx, dy];
    if (d <= left) { p.x = tx; p.y = ty; p.path.shift(); left -= d; } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; }
  }
  p.anim = p.path && p.path.length ? 'walk' : null;
}
function petGo(p, goals, opt) {
  const path = findPath(p.x, p.y, goals, opt); if (!path) return false;
  p.path = path.slice(1).map(([x, y]) => [x + .4 + Math.random() * .2, y + .4 + Math.random() * .2]); p.z = 0;
  return true;
}
function tickPet(p, dt) {
  if (p.state === 'away') {
    if (p.pension) { if (G.t < p.pension) { for (const k in p.needs) p.needs[k] = Math.max(p.needs[k], 70); return; } p.pension = 0; const d = frontDoor(); p.state = 'here'; p.x = d[0] + .5; p.y = d[1] - .5; return; }
    const w = simById(p.walker);
    if (!w || w.state !== 'away') { p.state = 'here'; p.walker = null; p.x = w ? w.x + .6 : 9.5; p.y = w ? w.y : SIDEWALK + .5; p.act = null; p.path = null; }
    return;
  }
  // behov
  const sleeping = p.anim === 'sleep';
  for (const [k] of PET_NEEDS) {
    let d = PET_DECAY[k];
    if (k === 'energi') { if (sleeping) continue; if (petHas(p, 'lat')) d *= 1.4; if (petYoung(p)) d *= 1.2; }
    if (k === 'lek') { if (petHas(p, 'lekfull')) d *= 1.4; if (sleeping) d *= .2; if (petYoung(p)) d *= 1.2; }
    if (k === 'karlek') { if (petHas(p, 'kelig')) d *= 1.4; if (petHas(p, 'sjalvstandig') || p.kind === 'katt') d *= .75; if (sleeping) d *= .3; }
    if (k === 'mat' && sleeping) d *= .5;
    p.needs[k] = clamp(p.needs[k] - d * dt, 0, 100);
  }
  if (p.lockUntil && G.t < p.lockUntil) { if (p.anim === 'walk') p.anim = null; p.path = null; return; }
  const a = p.act;
  if (!a) { petChoose(p); return; }
  // följ efter någon
  if (a.k === 'follow') {
    const s = simById(a.who);
    if (!s || !present(s) || G.t > a.until) { p.act = null; return; }
    const d = Math.hypot(s.x - p.x, s.y - p.y) + (typeof simLv === 'function' && simLv(s) !== (p.lv | 0) ? 99 : 0);
    if (d > 1.6 && (!p.path || !p.path.length || (a.re = (a.re || 0) + dt) > 2)) { a.re = 0; const tx = Math.floor(s.x), ty = Math.floor(s.y); petGo(p, [[tx, ty], [tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1]]); }
    if (d <= 1.2) { p.path = null; p.anim = 'sit'; p.dir = [s.x - p.x, s.y - p.y]; } else petMove(p, dt);
    return;
  }
  if (p.path && p.path.length) { petMove(p, dt); return; }
  // framme: gör det man kom för
  if (!a.started) {
    a.started = true; a.t = 0;
    if (a.pos) { p.x = a.pos[0]; p.y = a.pos[1]; }
    if (a.face) p.dir = a.face;
    p.z = a.z || 0;
    if (a.e) petBubble(p, a.e);
    if (a.start && a.start(p, a) === false) { p.act = null; p.z = 0; return; }
  }
  a.t += dt;
  p.anim = a.anim || null;
  if (a.eff) for (const k in a.eff) petNeed(p, k, a.eff[k] * dt);
  if (a.tick) a.tick(p, a, dt);
  const done = (a.until && a.until(p, a)) || (a.dur != null && a.t >= a.dur);
  if (done) { if (a.end) a.end(p, a); if (p.act === a) { p.act = null; p.anim = null; p.z = 0; } }
}
function petRoomTiles(p, near = 6) {
  const r = roomAt(p.x, p.y), info = ROOMINFO[r] || ROOMINFO[0];
  return (info ? info.tiles : []).filter(([x, y]) => inWalk(x, y) && !OCC[y][x] && Math.hypot(x - p.x, y - p.y) < near);
}
function nearestPetObj(p, pred) {
  let best = null, bd = 1e9;
  for (const o of G.objs) { const D = OBJ[o.t]; if (!pred(D, o)) continue; const [cx, cy] = objCenter(o), d = Math.hypot(cx - p.x, cy - p.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
function petSet(p, a, goals, opt) {
  if (goals && !petGo(p, goals, opt)) return false;
  p.act = a; return true;
}
function petChoose(p) {
  const n = p.needs, night = isNight();
  // efter ett inbrott (ett dygn): hunden vaktar vid dörren på kvällen och kollar dörren då och då på dagen
  if (p.kind === 'hund' && p.vaktTill > G.t && n.energi > 15 && petVakta(p)) return;
  // sova
  if (n.energi < 22 || (night && n.energi < 75) || (petHas(p, 'lat') && n.energi < 45 && chance(.3))) {
    const bed = nearestPetObj(p, (D, o) => D.petbed && (!D.dog || p.kind === 'hund') && !(G.pets || []).some(q => q !== p && q.act && q.act.bed === o.id));
    const tree = p.kind === 'katt' && nearestPetObj(p, D => D.scratch);
    const lv = bed ? lvOf(bed.t) : 1, rate = .22 * (lv >= 3 ? 2 : lv === 2 ? 1.3 : 1);
    const sleep = { k: 'sleep', anim: 'sleep', e: '💤', eff: { energi: rate, karlek: .01 }, until: q => q.needs.energi >= 99 || (!isNight() && q.needs.energi >= 85 && q.act.t > 60), end: q => { if (lv >= 3) petNeed(q, 'karlek', 10); } };
    if (bed) {
      const [cx, cy] = objCenter(bed), D = OBJ[bed.t];
      sleep.bed = bed.id;
      if (D.walk) { sleep.pos = [cx, cy]; sleep.z = D.draw === 'petbed' ? 5 : 0; if (petSet(p, sleep, [[Math.floor(cx), Math.floor(cy)]])) return; }
      else { const fr = aroundTiles(bed); sleep.pos = null; if (petSet(p, sleep, fr)) return; }
    }
    if (tree && chance(.6)) { const [cx, cy] = objCenter(tree); sleep.pos = [cx, cy]; sleep.z = OBJ[tree.t].lv >= 3 ? 52 : 40; if (petSet(p, sleep, aroundTiles(tree))) return; }
    const t = petRoomTiles(p, 4); if (t.length) { const [x, y] = pick(t); petSet(p, sleep, [[x, y]]); return; }
    p.act = sleep; return;
  }
  // äta
  if (n.mat < 45) {
    const bowl = nearestPetObj(p, (D, o) => D.bowl && o.food > 0);
    if (bowl) {
      const [cx, cy] = objCenter(bowl);
      const eat = { k: 'eat', anim: 'eat', e: '🍖', dur: 6, pos: [cx + .25, cy + .25], face: [-1, -1], start: () => bowl.food > 0, end: q => { bowl.food = Math.max(0, bowl.food - 1); petNeed(q, 'mat', 75); if (!bowl.food) worldDirty = true; } };
      if (petSet(p, eat, [[Math.floor(cx), Math.floor(cy)], ...aroundTiles(bowl)])) return;
    }
    // tigga mat
    const s = hh().filter(x => present(x) && stageIdx(x) >= 1).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (s && chance(.7)) { begFrom(p, s, '🍖'); return; }
  }
  // uppmärksamhet
  if (n.karlek < 40 && chance(.6)) {
    const s = petBest(p) && present(petBest(p)) ? petBest(p) : pick(hh().filter(present));
    if (s) { begFrom(p, s, '❤️'); return; }
  }
  // tråkigt
  if (n.lek < 40) {
    const tree = p.kind === 'katt' && nearestPetObj(p, D => D.scratch);
    const toy = nearestPetObj(p, D => D.toy);
    if (tree && chance(.7)) { const lv = lvOf(tree.t); if (petSet(p, { k: 'scratch', anim: 'scratch', e: '😺', dur: 15, eff: { lek: 1.6 * (lv >= 3 ? 2 : 1) }, face: [objCenter(tree)[0] - p.x, objCenter(tree)[1] - p.y], start: q => { q.dir = [objCenter(tree)[0] - q.x, objCenter(tree)[1] - q.y]; } }, aroundTiles(tree))) return; }
    if (toy && chance(.7)) { if (petSet(p, { k: 'play', anim: 'play', e: '🎾', dur: 18, eff: { lek: 1.5, energi: -.15 }, start: q => { const c = objCenter(toy); q.dir = [c[0] - q.x, c[1] - q.y]; } }, aroundTiles(toy))) return; }
    const bus = (petHas(p, 'busig') ? .5 : .18) * (n.lek < 15 ? 2 : 1);
    if (chance(bus)) { petMischief(p); return; }
    // spring runt
    const t = petRoomTiles(p, 8); if (t.length && chance(.5)) { const [x, y] = pick(t); if (petSet(p, { k: 'zoom', run: 1, dur: .5, eff: { lek: 0 }, end: q => { petNeed(q, 'lek', 10); petNeed(q, 'energi', -4); petBubble(q, '💨', 1.5); } }, [[x, y]])) return; }
  }
  // olycka för valpar och kattungar
  if (petYoung(p) && chance(.004) && isIndoor(p.x, p.y)) {
    G.puddles.push({ x: clamp(Math.floor(p.x), 0, W - 1), y: clamp(Math.floor(p.y), 0, SIDEWALK) }); worldDirty = true; petBubble(p, '😳', 3);
    if (!G.puddles.some(q => q.pet)) toast(`${p.name} kissade på golvet. Valpar och kattungar är inte rumsrena än!`, '💦');
  }
  // vanligt liv
  const r = Math.random(), fam = hh().filter(present);
  const followP = p.kind === 'hund' ? .35 : .12;
  if (r < followP && fam.length) { const best = petBest(p); const s = best && present(best) && chance(.6) ? best : pick(fam); p.act = { k: 'follow', who: s.id, until: G.t + 15 + rnd(30) }; return; }
  if (r < followP + .3) { const t = petRoomTiles(p, 7); if (t.length) { const [x, y] = pick(t); petSet(p, { k: 'stroll', dur: 0 }, [[x, y]]); return; } }
  if (p.kind === 'katt' && r < followP + .45) { // katter ligger gärna på något mjukt
    const sofa = nearestPetObj(p, D => D.draw === 'sofa' || D.draw === 'bed');
    if (sofa) { const [cx, cy] = objCenter(sofa); if (petSet(p, { k: 'loaf', anim: 'loaf', dur: 20 + rnd(30), pos: [cx, cy], z: 18, eff: { energi: .05 } }, aroundTiles(sofa))) return; }
  }
  p.act = { k: 'idle', anim: chance(.5) ? 'sit' : 'loaf', dur: 5 + rnd(12) };
}
function begFrom(p, s, e) {
  p.act = { k: 'beg', who: s.id, anim: 'beg', e, dur: 8 };
  const tx = Math.floor(s.x), ty = Math.floor(s.y);
  if (!petGo(p, [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1], [tx, ty]])) { p.act = { k: 'idle', anim: 'sit', dur: 6 }; return; }
  p.act.start = q => { q.dir = [s.x - q.x, s.y - q.y]; petBubble(q, e, 3); if (s.role === 'hh' && !s.cur && chance(.2)) bubble(s, PET_KINDS[q.kind].e, 2); };
}
function petMischief(p) {
  const targets = G.objs.filter(o => { const D = OBJ[o.t]; return ['sofa', 'chair', 'bed', 'plant', 'counter', 'table'].includes(D.draw) && Math.hypot(...objCenter(o).map((v, i) => v - [p.x, p.y][i])) < 9; });
  const o = targets.length ? pick(targets) : null;
  if (!o) return;
  const what = p.kind === 'katt' ? pick(['klöser på', 'river i', 'välter saker från']) : pick(['tuggar på', 'gräver i', 'skäller på']);
  petSet(p, { k: 'bus', anim: 'scratch', e: p.kind === 'katt' ? '😼' : '😈', dur: 10, eff: { lek: 2.2 }, start: q => { const c = objCenter(o); q.dir = [c[0] - q.x, c[1] - q.y]; }, end: q => {
    for (const s of hh()) if (present(s) && Math.hypot(s.x - q.x, s.y - q.y) < 10) addMood(s, 'djur_bus');
    if ((G.lastBus || -1e9) < G.t - 180) { G.lastBus = G.t; toast(`${q.name} ${what} ${OBJ[o.t].n.split(' ')[0].toLowerCase()}n! ${q.kind === 'katt' ? 'Ett klösträd kanske hjälper?' : 'Lek mer med hunden!'}`, q.kind === 'katt' ? '😼' : '😈'); }
  } }, aroundTiles(o));
}
function petMinute() {
  if (!G.pets || !G.pets.length) return;
  const mult = { av: 0, kort: 2, normal: 1, lang: .5 }[G.set.aging] ?? 1;
  for (const p of [...G.pets]) {
    if (mult) {
      p.age += mult / 1440;
      const st = PET_STAGES[p.stage];
      if (p.age >= st.days) {
        if (p.stage === 'senior') { petPassAway(p); continue; }
        p.stage = PET_STAGE_ORDER[PET_STAGE_ORDER.indexOf(p.stage) + 1]; p.age = 0;
        toast(`${p.name} har vuxit och är nu ${p.stage === 'vuxen' ? 'vuxen' : 'senior'}!`, PET_KINDS[p.kind].e); logEv(`${p.name} blev ${p.stage === 'vuxen' ? 'vuxen' : 'senior'}.`); if (p.state === 'here') confetti(p);
      }
    }
    // svält: grannen hjälper till, men djuret blir ledset
    if (p.needs.mat <= 0) {
      p.starve = (p.starve || 0) + 1;
      if (p.starve > 240) { p.starve = 0; p.needs.mat = 60; petNeed(p, 'karlek', -30); spend(100, false); toast(`Grannen gav ${p.name} mat och tog 100 kr. Glöm inte att fylla matskålen!`, '🥣'); notify(`${p.name} var jättehungrig.`); }
    } else p.starve = 0;
    if (p.needs.mat < 15 && (lastNotify['p' + p.id] || -1e9) < G.t - 300) { lastNotify['p' + p.id] = G.t; notify(`${p.name} är hungrig!`); }
  }
  if (Math.floor(G.t) % 60 === 0) for (const p of petsHere()) { // husdjur gör familjen gladare
    if (petMood(p) > 60) for (const s of hh()) if (present(s) && Math.hypot(s.x - p.x, s.y - p.y) < 4) s.needs.noje = clamp(s.needs.noje + 2, 0, 100);
  }
}
function petNewDay() {
  for (const o of G.objs) if (OBJ[o.t].auto && OBJ[o.t].bowl) o.food = OBJ[o.t].bowl;
}
function petPassAway(p) {
  G.pets = G.pets.filter(q => q !== p);
  logEv(`${p.name} somnade in efter ett långt och lyckligt liv.`); toast(`${p.name} har somnat in efter ett långt och lyckligt liv. 🕊️`, '🐾'); notify(`${p.name} har somnat in.`);
  for (const s of hh()) addMood(s, 'djur_sorg');
  for (let tries = 0; tries < 80; tries++) { const x = 1 + rnd(W - 2), y = 1 + rnd(LOT_H - 2); if (roomAt(x, y) === 0 && canPlace('stenhog', x, y, 0).ok) { const g = addObj('stenhog', x, y, 0, 0, { who: p.name + ' 🐾' }); if (blocksOthers(g) || doorBlocked()) { removeObj(g); rebuildWorld(); continue; } break; } }
}

// ---- familjen och djuren -------------------------------------------------------------------
const PET_IT = {
  klappa: { n: 'Klappa', e: '🤗', dur: 8, min: 1, fn: (s, p) => { petNeed(p, 'karlek', 35 * (petHas(p, 'kelig') ? 1.4 : 1)); s.needs.socialt = clamp(s.needs.socialt + 12, 0, 100); s.needs.noje = clamp(s.needs.noje + 6, 0, 100); addMood(s, 'gosade_djur'); petBond(p, s, 6); return '😊'; } },
  leka: { n: 'Leka', e: '🎾', dur: 15, min: 1, fn: (s, p) => { petNeed(p, 'lek', 45 * (petHas(p, 'lekfull') ? 1.3 : 1)); petNeed(p, 'energi', -8); petNeed(p, 'karlek', 10); s.needs.noje = clamp(s.needs.noje + 25, 0, 100); addMood(s, 'lekte_djur'); petBond(p, s, 8); gainSkill(s, 'fitness', 4); return '😄'; } },
  mata: { n: 'Ge godis', e: '🦴', dur: 5, min: 1, cost: 10, fn: (s, p) => { petNeed(p, 'mat', 45); petNeed(p, 'karlek', 8); petBond(p, s, 4); return '😋'; } },
  trick: { n: 'Lär ut ett trick', e: '🎓', dur: 25, min: 2, fn: (s, p) => {
    if (p.tricks >= 5) return '🏆';
    p.trickXp += (petHas(p, 'lydig') ? 2 : 1) * (p.kind === 'katt' ? .7 : 1) * (s.mood > 20 ? 1.2 : 1);
    petNeed(p, 'lek', 15); petNeed(p, 'energi', -6); petBond(p, s, 5); gainSkill(s, 'charm', 3);
    const need = 2 + p.tricks * 1.5;
    if (p.trickXp >= need) { p.trickXp = 0; const tr = TRICKS[p.kind][p.tricks]; p.tricks++; addMood(s, 'trick'); toast(`${p.name} har lärt sig: ${tr}! (${p.tricks}/5)`, '🎓'); logEv(`${s.name} lärde ${p.name} att ${tr.toLowerCase()}.`); confetti(p); sfx('wish'); return '🎉'; }
    return '👍';
  } },
  promenad: { n: 'Gå ut på promenad', e: '🦮', dur: 1, min: 2, dog: 1 },
  kalla: { n: 'Kalla hit', e: '📣', dur: 0, min: 1 }
};
function petItAllowed(s, id, p) {
  const I = PET_IT[id]; if (!I || !s || s.state === 'away' || s.stage === 'bebis') return false;
  if (stageIdx(s) < I.min) return false;
  if (I.dog && p.kind !== 'hund') return false;
  if (id === 'promenad' && (s.role !== 'hh' || p.stage === 'unge' && p.age < 1)) return false;
  if (id === 'trick' && p.tricks >= 5) return false;
  if (s.role !== 'hh' && !['klappa', 'leka'].includes(id)) return false;
  return true;
}
A.pet = (p, id) => ({ k: 'pet', pet: p.id, it: id, n: PET_IT[id].n + ' (' + p.name + ')', e: PET_IT[id].e });
function petAround(p) { const tx = Math.floor(p.x), ty = Math.floor(p.y), g = []; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const t = [tx + dx, ty + dy]; t.lv = p.lv | 0; g.push(t); } return g; }
function petPhases(s, a) {
  const p = petById(a.pet); if (!p || p.state !== 'here') return null;
  const I = PET_IT[a.it]; if (!petItAllowed(s, a.it, p)) return null;
  const hold = { k: 'fn', fn: () => { if (p.act && p.act.k === 'sleep' && a.it !== 'kalla' && p.needs.energi < 50) { bubble(s, '💤', 2); return false; } p.lockUntil = G.t + 25; p.act = null; p.path = null; p.anim = 'sit'; p.z = 0; petBubble(p, '❓', 1.5); } };
  if (a.it === 'kalla') return [hold, { k: 'fn', fn: () => { p.lockUntil = 0; bubble(s, '📣', 2, 'say'); p.act = { k: 'follow', who: s.id, until: G.t + 30 }; } }];
  if (a.it === 'promenad') {
    return [hold, { k: 'walk', goals: () => petAround(p) }, { k: 'do', dur: 2, anim: 'use', e: '🦮', faceTo: () => [p.x, p.y], start: () => { p.lockUntil = G.t + 3; } },
      { k: 'fn', fn: () => { p.lockUntil = 0; p.act = { k: 'follow', who: s.id, until: G.t + 60 }; } },
      { k: 'walk', goals: [[0, SIDEWALK], [W - 1, SIDEWALK]] },
      { k: 'fn', fn: s2 => { s2.state = 'away'; s2.awayKind = 'promenad'; s2.awayStart = G.t; s2.awayUntil = G.t + 60; s2.walkPet = p.id; p.state = 'away'; p.walker = s2.id; p.act = null; p.path = null; clearQueue(s2); } }];
  }
  let paid = false;
  return [hold, { k: 'walk', goals: () => petAround(p) },
    { k: 'do', dur: I.dur, anim: 'use', e: I.e, faceTo: () => [p.x, p.y],
      start: s2 => { if (I.cost && !paid) { paid = true; spend(I.cost, false); } p.lockUntil = G.t + I.dur + 2; p.dir = [s2.x - p.x, s2.y - p.y]; p.anim = a.it === 'leka' || a.it === 'trick' ? 'play' : a.it === 'mata' ? 'eat' : 'happy'; },
      tick: (s2, a2, dt) => { p.lockUntil = G.t + 2; if (Math.random() < dt * .6) fx('note', p.x, p.y, 30, { life: 1.3, vz: 22, e: a.it === 'leka' ? pick(['♥', '★']) : '♥', c: '#ff6fae' }); if (Math.hypot(p.x - s2.x, p.y - s2.y) > 2.6) failAction(s2, '😕'); },
      end: s2 => { const e = I.fn(s2, p); bubble(s2, e, 2.5, 'say'); petBubble(p, '❤️', 2); p.lockUntil = 0; emit(s2, 'pet', { id: a.it }); } }];
}
function petWalkHome(s) { // anropas från returnHome
  const p = petById(s.walkPet); s.walkPet = null;
  s.needs.noje = clamp(s.needs.noje + 30, 0, 100); s.needs.energi = clamp(s.needs.energi - 8, 0, 100); gainSkill(s, 'fitness', 20); addMood(s, 'promenad');
  if (p) { p.state = 'here'; p.walker = null; p.x = s.x + .7; p.y = s.y; petNeed(p, 'lek', 60); petNeed(p, 'karlek', 25); petNeed(p, 'energi', -15); petBond(p, s, 10); p.act = { k: 'follow', who: s.id, until: G.t + 10 }; }
  toast(`${s.name}${p ? ' och ' + p.name : ''} är hemma från promenaden.`, '🦮', s); logEv(`${s.name}${p ? ' och ' + p.name : ''} var ute på promenad.`);
}
// ---- hunden hälsar: när någon i familjen kommer hem springer hunden till dörren, väntar,
// och hoppar och viftar när personen kommer in --------------------------------------------------------
Object.assign(MOODLETS, { hundhalsning: { n: 'Välkommen hem av hunden', e: '🐶', v: 6, emo: 'glad', dur: 120 } });
function petHalsa(s) {
  if (!G.pets || s.stage === 'bebis' || !(hh().includes(s) || s.role === 'guest')) return;
  const gast = s.role === 'guest';
  const d = frontDoor(), inne = [[d[0], d[1] - 1], [d[0] - 1, d[1] - 1], [d[0] + 1, d[1] - 1], [d[0], d[1] - 2]];
  for (const p of G.pets) {
    if (p.kind !== 'hund' || p.state !== 'here' || p.ride || (p.lv | 0) !== 0 || (p.lockUntil && G.t < p.lockUntil)) continue;
    if (p.act && ['halsa', 'eat'].includes(p.act.k)) continue;      // följer den någon (till dörren) går hälsningen före
    if (p.anim === 'sleep' && p.needs.energi < 30) continue;          // sover för djupt
    petSet(p, {
      k: 'halsa', who: s.id, run: true, anim: 'happy', dur: 45, e: '🐾',
      tick: (q, a) => {
        const w = simById(a.who); if (!w || w.state !== 'here') { a.t = a.dur; return; }
        q.dir = [w.x - q.x, w.y - q.y];
        if (a.hopp) { if (a.t > 2.5 || a.anim === 'happy') a.anim = 'happy'; return; }
        // redan inne och längre bort (hann före hunden): spring efter
        if (!a.hopp && Math.hypot(w.x - q.x, w.y - q.y) >= 1.5 && roomAt(Math.floor(w.x), Math.floor(w.y)) > 0 && (a.re = (a.re || 0) + 1) % 3 === 1) { const tx = Math.floor(w.x), ty = Math.floor(w.y); petGo(q, [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1], [tx, ty]]); return; }
        if (!a.hopp && Math.hypot(w.x - q.x, w.y - q.y) < 1.5) {
          // personen är inne: hoppa och vifta en stund
          // en gäst hunden inte känner: nosar försiktigt och viftar (bandet växer för varje besök, sedan hoppar den)
          if (gast && ((q.bond || {})[w.id] || 0) < 20) { a.hopp = true; a.anim = 'happy'; a.t = 0; a.dur = 5; petBubble(q, '👃', 2.5); petBond(q, w, 5); petKlappas(w, q); return; }
          a.hopp = true; a.anim = 'hoppa'; a.t = 0; a.dur = 7; petKlappas(w, q); petBubble(q, '❤️', 2.5); petBond(q, w, 3); petNeed(q, 'karlek', 15);
          addMood(w, 'hundhalsning'); if (typeof setExpr === 'function') setExpr(w, 'skrattar', 3); if (typeof sfx === 'function') sfx('social');
        }
      }
    }, inne);
  }
}
// familjen klappar tillbaka: böjer sig ner mot djuret och klappar det en stund
A.klappa = p => ({ k: 'klappa', pet: p.id, n: 'Klappa ' + p.name, e: '🐾', user: false });
EXTRA_PH.klappa = (s, a) => { const p = petById(a.pet); if (!p) return null;
  // står djuret en bit bort (beröm efter inbrottet): gå fram till det först
  const fx = Math.floor(p.x), fy = Math.floor(p.y), ga = Math.hypot(p.x - s.x, p.y - s.y) > 1.5 ? [{ k: 'walk', goals: [[fx + 1, fy], [fx - 1, fy], [fx, fy + 1], [fx, fy - 1]] }] : [];
  return [...ga, { k: 'do', dur: 3, anim: 'klappa', e: '🐾', faceTo: () => [p.x, p.y], eff: { socialt: .4, noje: .4 }, end: s2 => { petBond(p, s2, 1); } }]; };
function petKlappas(w, p) {
  if (!w || w.stage === 'bebis' || w.pose === 'lie' || w.pose === 'bath' || (w.cur && w.cur.k === 'klappa') || w.q.some(a => a.k === 'klappa')) return;
  if (w.role === 'guest') { if (w.q.length < 4) queue(w, A.klappa(p)); return; }       // gästen klappar när den kommit in
  if (w.cur && w.cur.user !== false) return;
  if (w.cur) cancelCur(w, true);      // en egen handling (sitter vid datorn) fortsätter efteråt om den går att återuppta
  queue(w, A.klappa(p), true);
}
// katten hälsar på sitt sätt: kommer fram när personen är inne och stryker sig runt benen (bara om den tycker om personen)
Object.assign(MOODLETS, { kattstryk: { n: 'Katten strök sig mot benen', e: '🐱', v: 5, emo: 'glad', dur: 120 } });
function petStryk(s) {
  if (!G.pets || s.stage === 'bebis' || !(hh().includes(s) || s.role === 'guest')) return;
  const gast = s.role === 'guest';
  for (const p of G.pets) {
    if (p.kind !== 'katt' || p.state !== 'here' || p.ride || (p.lv | 0) !== 0 || (p.lockUntil && G.t < p.lockUntil)) continue;
    if (p.act && ['stryka', 'eat', 'follow'].includes(p.act.k)) continue;
    const band = (p.bond || {})[s.id] || 0, forsiktig = gast && band < 15;      // en främmande gäst: katten håller avstånd och tittar
    if (!gast && band < 30 && p.needs.karlek > 40) continue;      // gillar inte personen nog (eller saknar inte kärlek)
    if (p.anim === 'sleep' && p.needs.energi < 50) continue;
    p.path = null;
    p.act = { k: 'stryka', who: s.id, anim: null, dur: 40, started: true, t: 0, forsiktig,
      tick: (q, a, dt) => {
        const w = simById(a.who); if (!w || w.state !== 'here') { a.t = a.dur; return; }
        const inne = roomAt(Math.floor(w.x), Math.floor(w.y)) > 0, d = Math.hypot(w.x - q.x, w.y - q.y);
        if (!a.nara) {
          if (!inne) { q.anim = 'sit'; return; }
          if (a.forsiktig && d <= 2.6) { a.nara = a.titta = true; a.t = 0; a.dur = 4; q.path = null; petBubble(q, '👀', 2.5); petBond(q, w, 4); return; }
          if (d > 1.6) { if ((a.re = (a.re || 0) + 1) % 3 === 1) { const tx = Math.floor(w.x), ty = Math.floor(w.y); petGo(q, [[tx + 1, ty], [tx - 1, ty], [tx, ty + 1], [tx, ty - 1], [tx, ty]]); } return; }
          // framme: stryk runt benen i en åtta en stund
          a.nara = true; a.t = 0; a.dur = 5; a.v = Math.atan2(q.y - w.y, q.x - w.x); petBubble(q, '😻', 2.5); petBond(q, w, 2); petNeed(q, 'karlek', 20);
          addMood(w, 'kattstryk'); petKlappas(w, q); if (typeof bubble === 'function') bubble(w, '🥰', 2, 'say');
        }
        if (a.titta) { q.dir = [w.x - q.x, w.y - q.y]; a.anim = 'sit'; return; }
        a.v += dt * 2.4; const r = .34, x = w.x + r * Math.sin(a.v), y = w.y + r * Math.sin(a.v) * Math.cos(a.v);
        q.dir = [x - q.x || .001, y - q.y]; q.x = x; q.y = y; a.anim = 'stryka';
      } };
  }
}
// inbrott: hunden vaknar, springer mot tjuven och skäller (anropas från brottDetect i brott.js)
function petSkall(th) {
  if (!G.pets || !th) return;
  for (const p of G.pets) {
    if (p.kind !== 'hund' || p.state !== 'here' || p.ride) continue;
    p.path = null; p.lockUntil = 0; p.vaktTill = G.t + 1440;      // orolig ett dygn: vaktar vid dörren på kvällen
    p.act = { k: 'skalla', who: th.id, run: true, anim: null, dur: 25, started: true, t: 0, nasta: 0,
      tick: (q, a) => {
        const t = simById(a.who); if (!t || !G.sims.includes(t) || (HB && HB.arrested)) { if (!a.berom) { a.berom = true; petBerom(q); } a.t = a.dur; return; }
        const d = Math.hypot(t.x - q.x, t.y - q.y), inne = roomAt(Math.floor(t.x), Math.floor(t.y)) > 0;
        q.dir = [t.x - q.x, t.y - q.y];
        // springer efter tjuven inne i huset, men stannar en bit ifrån och skäller
        if (inne && d > 2.2 && (a.re = (a.re || 0) + 1) % 3 === 1) { const tx = Math.floor(t.x), ty = Math.floor(t.y); if (petGo(q, [[tx + 2, ty], [tx - 2, ty], [tx, ty + 2], [tx, ty - 2], [tx + 1, ty + 1], [tx - 1, ty - 1]])) return; }
        a.anim = 'skalla';
        if (a.t >= a.nasta) { a.nasta = a.t + .7 + Math.random() * .6; petBubble(q, Math.random() < .5 ? '💢' : '🐕', .9); try { const pos = efPos(q.x, q.y); if (pos) efSpela('hund', { pan: pos.pan, vol: pos.vol }); } catch (e) { } }
      } };
  }
}
function petVakta(p) {
  const h = hourOf(), kvall = h >= 18 && h < 23, d = frontDoor(), inne = [[d[0], d[1] - 1], [d[0] - 1, d[1] - 1], [d[0] + 1, d[1] - 1]];
  if (kvall && chance(.6)) return petSet(p, { k: 'vakta', anim: 'sit', face: [0, 1], dur: 30 + rnd(30), e: '👀',
    tick: (q, a) => { q.dir = [0, 1]; if (Math.random() < .004) petBubble(q, chance(.7) ? '👂' : '🐕', 1.5); } }, inne);
  if (!kvall && chance(.12)) return petSet(p, { k: 'kolla', anim: null, face: [0, 1], dur: 2, e: '👀' }, inne);
  return false;
}
// efter inbrottet: hunden som skällde får beröm, familjen klappar den och den blir glad
Object.assign(MOODLETS, { vakthund: { n: 'Hunden vaktade huset', e: '🐕', v: 4, emo: 'glad', dur: 240 } });
function petBerom(p) {
  petNeed(p, 'karlek', 30); petNeed(p, 'lek', 10); petBubble(p, '🏅', 3);
  const fam = hh().filter(s => s.state !== 'away' && s.stage !== 'bebis' && !asleep(s) && (typeof simLv !== 'function' || simLv(s) === (p.lv | 0)));
  fam.forEach(s => { addMood(s, 'vakthund'); petBond(p, s, 5); });
  fam.slice(0, 2).forEach(s => petKlappas(s, p));
  if (fam.length) { toast(`${p.name} var en duktig vakthund! ${fam[0].name}${fam.length > 1 ? ' och de andra' : ''} ger beröm.`, '🐕'); logEv(`${p.name} skällde på en inbrottstjuv och fick beröm.`); }
  // står kvar och viftar en stund medan familjen kommer och klappar
  p.path = null; p.act = { k: 'berom', anim: 'happy', dur: 6, started: true, t: 0 };
}
// inbrott: katten springer så långt bort från tjuven den kan och trycker sig mot golvet (anropas från brottDetect)
function petGom(th) {
  if (!G.pets || !th) return;
  for (const p of G.pets) {
    if (p.kind !== 'katt' || p.state !== 'here' || p.ride || (p.lv | 0) !== 0) continue;
    // gömstället: den lediga rutan inne i huset längst från tjuven (helst i ett annat rum)
    let best = null, bd = -1; const rt = roomAt(Math.floor(th.x), Math.floor(th.y));
    for (const k in ROOMINFO) { const r = +k, I = ROOMINFO[k]; if (!r || !I || !I.tiles) continue;
      for (const [x, y] of I.tiles) { if (!inWalk(x, y) || OCC[y][x]) continue; const d = Math.hypot(x + .5 - th.x, y + .5 - th.y) + (r !== rt ? 4 : 0); if (d > bd) { bd = d; best = [x, y]; } } }
    p.path = null; p.lockUntil = 0; petBubble(p, '🙀', 2);
    const a = { k: 'gomma', who: th.id, run: true, anim: 'gomma', dur: 40, e: null,
      tick: (q, a2) => { if (!HB || !G.sims.includes(simById(a2.who))) { if (!a2.slut) { a2.slut = true; a2.t = Math.max(a2.t, a2.dur - 5); } } } };
    if (!best || !petSet(p, a, [best])) { p.act = { ...a, started: true, t: 0 }; }
  }
}
// gäster: djuren hälsar när gästen släpps in (anropas från letIn i door.js)
function petGast(g) { try { petHalsa(g); petStryk(g); } catch (e) { tyst(e); } }
{
  const _rh = returnHome;
  returnHome = function (s) { const r = _rh.apply(this, arguments); try { petHalsa(s); petStryk(s); } catch (e) { tyst(e); } return r; };
}
function petOptions(s, opts, isGuest) { // fri vilja: familjen tar hand om djuren
  if (!G.pets || !G.pets.length || s.stage === 'bebis' || stageIdx(s) < 1) return;
  for (const p of petsHere()) {
    const d = Math.hypot(p.x - s.x, p.y - s.y); if (d > 14) continue;
    if (p.act && p.act.k === 'sleep') continue;
    const f = 1 / (1 + d / 12);
    if (p.needs.karlek < 70) opts.push({ sc: ((100 - p.needs.karlek) * .5 + wN(s.needs.socialt) * 12) * f, a: A.pet(p, 'klappa') });
    if (p.needs.lek < 60 && s.needs.energi > 25) opts.push({ sc: ((100 - p.needs.lek) * .45 + wN(s.needs.noje) * 18) * f, a: A.pet(p, 'leka') });
    if (isGuest) continue;
    if (p.needs.mat < 35 && !G.objs.some(o => OBJ[o.t].bowl && o.food > 0) && G.money >= 10) opts.push({ sc: (100 - p.needs.mat) * .8, a: A.pet(p, 'mata') });
    if (p.kind === 'hund' && p.needs.lek < 45 && s.needs.energi > 45 && s.role === 'hh' && stageIdx(s) >= 2 && !isNight() && petItAllowed(s, 'promenad', p)) opts.push({ sc: 22 + (100 - p.needs.lek) * .3 + (hasTrait(s, 'aktiv') ? 20 : 0), a: A.pet(p, 'promenad') });
    if (stageIdx(s) >= 2 && p.tricks < 5 && s.needs.noje > 40 && chance(.15)) opts.push({ sc: 12, a: A.pet(p, 'trick') });
  }
}
function bowlScore(s, o) { // poäng för att fylla matskålen
  if ((o.food || 0) >= 1 || !G.pets || !G.pets.length) return 0;
  const hungry = G.pets.filter(p => p.needs.mat < 85).length;
  return hungry ? 30 + hungry * 15 : 6;
}

// ---- utseende -------------------------------------------------------------------------------------
function petPrims(list) {
  for (const p of G.pets || []) {
    if (p.state !== 'here') continue;
    // i trappan syns djuret även från våningen under; i hissen inte alls
    const st = p.ride && p.ride.stair, dl = (p.lv | 0) - LV; if ((p.ride && !st) || (dl && !(st && dl === 1))) continue;
    const S = PET_STAGES[p.stage].s * (p.size || 1) * (p.kind === 'katt' ? .95 : 1.12), z0 = (p.z || 0) + (st ? (p.rideZ || 0) + dl * WALL_H : 0), r = .2;
    const [sx, sy] = iso(p.x, p.y, z0);
    list.push({ x0: p.x - r, x1: p.x + r, y0: p.y - r, y1: p.y + r, z0, z1: z0 + 30 * S, pet: p, ref: { k: 'pet', id: p.id },
      sb: [sx - 26 * S, sy - 40 * S, sx + 26 * S, sy + 6], draw: c => drawPet(c, p, sx, sy, S) });
  }
}
function drawPet(c, p, x, y, S, still) {
  const K = PET_KINDS[p.kind], col = K.cols[p.col % K.cols.length], col2 = K.cols[p.col2 % K.cols.length] === col ? '#f4f1ea' : K.cols[p.col2 % K.cols.length];
  const t = (still ? 0 : R.time) + p.id * .53, anim = still ? 'sit' : p.anim;
  const sdx = p.dir[0] - p.dir[1], flip = sdx < 0, cat = p.kind === 'katt';
  const young = petYoung(p);
  c.save(); c.translate(x, y);
  c.beginPath(); c.ellipse(0, 0, 16 * S, 6 * S, 0, 0, 7); c.fillStyle = 'rgba(40,30,60,.22)'; c.fill();
  c.scale(flip ? -S : S, S);
  c.lineWidth = 1.6; c.strokeStyle = OUT; c.lineJoin = 'round'; c.lineCap = 'round';
  const fillS = (f) => { c.fillStyle = f; c.fill(); c.stroke(); };
  const happy = ['happy', 'play', 'beg', 'hoppa', 'stryka'].includes(anim) || (anim === 'walk' && !cat);
  // skälla: kroppen fram och huvudet rycker till vid varje skall
  if (anim === 'skalla') { const h = Math.abs(Math.sin(t * 9)); c.translate(h * 1.5, 0); }
  // hoppa (hälsar): studsar upp på bakbenen med framtassarna i luften
  if (anim === 'hoppa') { const h = Math.abs(Math.sin(t * 7)); c.translate(0, -h * 9); c.translate(-6, -8); c.rotate(-.35 - h * .25); c.translate(6, 8); }
  if (anim === 'sleep' || anim === 'loaf' || anim === 'gomma') {
    // gömmer sig: hopkrupen, darrar och tittar
    if (anim === 'gomma') { c.translate(Math.sin(t * 34) * .35, 0); c.scale(1.04, .86); }
    // hopkrupen
    const br = anim === 'sleep' ? Math.sin(t * 2) * .6 : 0;
    c.beginPath(); c.ellipse(-2, -8, cat ? 13 : 15, (cat ? 7.5 : 8.5) + br, 0, 0, 7); fillS(col);
    if (p.pat === 'flack') { c.fillStyle = col2; c.beginPath(); c.ellipse(-6, -11, 4, 3, 0, 0, 7); c.fill(); }
    if (p.pat === 'rand') { c.strokeStyle = shade(col, -.3); for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(-4 + i * 4, -15); c.lineTo(-6 + i * 4, -9); c.stroke(); } c.strokeStyle = OUT; }
    // svans runt kroppen
    c.beginPath(); c.moveTo(-14, -6); c.quadraticCurveTo(-12, 2, 4, 0); c.lineWidth = cat ? 4 : 5; c.strokeStyle = OUT; c.stroke(); c.lineWidth = cat ? 2.4 : 3.2; c.strokeStyle = col; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = OUT;
    // huvud
    c.beginPath(); c.arc(10, -9, cat ? 6.5 : 7.5, 0, 7); fillS(col);
    if (p.pat === 'brost') { c.fillStyle = col2; c.beginPath(); c.ellipse(13, -6, 3.5, 2.5, 0, 0, 7); c.fill(); }
    if (cat) { for (const ex of [6, 12]) { c.beginPath(); c.moveTo(ex - 3, -13); c.lineTo(ex, -20); c.lineTo(ex + 3, -14); fillS(col); } }
    else { c.beginPath(); c.ellipse(6, -10, 3, 5.5, .5, 0, 7); fillS(shade(col, -.2)); c.beginPath(); c.ellipse(15.5, -7.5, 3.5, 2.6, 0, 0, 7); fillS(col); c.fillStyle = OUT; c.beginPath(); c.arc(18.5, -8, 1.3, 0, 7); c.fill(); }
    if (anim === 'sleep') { c.beginPath(); c.moveTo(9, -10); c.quadraticCurveTo(10.5, -8.5, 12, -10); c.stroke(); }
    else { c.fillStyle = OUT; c.beginPath(); c.arc(11, -11, 1.3, 0, 7); c.fill(); }
    c.restore(); return;
  }
  const walk = anim === 'walk', run = p.act && p.act.run;
  const sp = run ? 22 : 13, sw = walk ? Math.sin(t * sp) : 0;
  const sit = anim === 'sit' || anim === 'beg' || anim === 'eat' && false;
  // gången (djurrorelser.js): tassarna i marken, kroppen guppar och lutar
  const GG = djurGang(p, still || sit);
  const bodyY = sit ? -12 : -15 - GG.guppa;
  const bw = cat ? 12 : 15, bh = cat ? 6.5 : 8;
  const legH = young ? 6 : 8;
  // svans
  const wag = happy ? Math.sin(t * (cat ? 4 : 16)) * (cat ? .3 : .6) : (cat ? Math.sin(t * 1.5) * .2 : 0);
  c.save(); c.translate(-bw + 1, bodyY - 2); c.rotate(-0.9 + wag);
  c.beginPath(); if (cat) { c.moveTo(0, 0); c.bezierCurveTo(-2, -8, 6, -12, 2, -18); } else { c.moveTo(0, 0); c.quadraticCurveTo(-3, -6, 0, -11); }
  c.lineWidth = cat ? 4.2 : 5; c.stroke(); c.lineWidth = cat ? 2.6 : 3.4; c.strokeStyle = p.pat === 'rand' ? shade(col, -.15) : col; c.stroke(); c.restore();
  c.lineWidth = 1.6; c.strokeStyle = OUT;
  // ben (bortre par)
  const leg = (lx, ph, far) => { c.beginPath(); c.roundRect(lx - 2, bodyY + bh - 3, 4, legH + 3 - (sit && lx < 0 ? 3 : 0), 2); fillS(far ? shade(col, -.18) : col); };
  // stående och gående: två delar per ben, tassen där gången sätter den (i = vänster bak, vänster fram, höger bak, höger fram)
  const mark = -15 + bh + legH, ben = (lx, i, far) => {
    const B = GG.ben[i], hy = bodyY + bh - 3 + (GG.tipp ? (lx > 0 ? -1 : 1) * GG.tipp * bw * .5 : 0), L = mark + 1 - (-15 + bh - 3);
    const [kx, ky, tx, ty] = djurBen2D(lx, hy, lx + B.dx, mark - B.lyft, L * .515, L * .515, 1);
    c.beginPath(); c.moveTo(lx, hy); c.lineTo(kx, ky); c.lineTo(tx, ty); c.lineWidth = 7.2; c.strokeStyle = OUT; c.stroke(); c.lineWidth = 4; c.strokeStyle = far ? shade(col, -.18) : col; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = OUT;
  };
  if (sit) { leg(bw - 6, 0, true); } else { ben(-bw + 4, 0, true); ben(bw - 5, 1, true); }
  // kropp
  c.save(); if (sit) { c.translate(0, bodyY); c.rotate(-.45); c.translate(0, -bodyY); } else if (GG.tipp) { c.translate(0, bodyY); c.rotate(-GG.tipp); c.translate(0, -bodyY); }
  c.beginPath(); c.ellipse(0, bodyY, bw, bh, 0, 0, 7); fillS(col);
  if (p.pat === 'flack') { c.save(); c.clip(); c.fillStyle = col2; for (const [fx0, fy0, r0] of [[-5, -3, 4], [4, 1, 3], [-9, 2, 2.5]]) { c.beginPath(); c.ellipse(fx0, bodyY + fy0, r0, r0 * .8, 0, 0, 7); c.fill(); } c.restore(); c.beginPath(); c.ellipse(0, bodyY, bw, bh, 0, 0, 7); c.stroke(); }
  if (p.pat === 'rand') { c.save(); c.beginPath(); c.ellipse(0, bodyY, bw, bh, 0, 0, 7); c.clip(); c.strokeStyle = shade(col, -.32); c.lineWidth = 1.8; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 3.6, bodyY - bh); c.lineTo(i * 3.6 - 2, bodyY + 1); c.stroke(); } c.restore(); c.strokeStyle = OUT; c.lineWidth = 1.6; }
  if (p.pat === 'brost') { c.fillStyle = col2; c.beginPath(); c.ellipse(bw - 4, bodyY + 2, 4, bh - 2.5, 0, 0, 7); c.fill(); }
  c.restore();
  // ben (närmre par)
  if (sit) { leg(bw - 3, Math.PI, false); c.beginPath(); c.ellipse(-bw + 5, bodyY + bh - 1, 6, 3.5, 0, 0, 7); fillS(col); } else { ben(-bw + 7, 2, false); ben(bw - 2, 3, false); }
  // huvud
  const eat = anim === 'eat', scratch = anim === 'scratch';
  const hx = bw - 1 + (sit ? -2 : 0), hy = bodyY - (sit ? 14 : 9) + GG.nick - (GG.tipp ? GG.tipp * bw : 0) + (eat ? 9 : 0) - (anim === 'skalla' ? Math.abs(Math.sin(t * 9)) * 3 : 0) + (anim === 'play' ? Math.sin(t * 9) * 1.5 : 0) + (scratch ? -2 : 0);
  const hr = cat ? 7 : 8.2;
  if (!cat) { c.beginPath(); c.ellipse(hx - 4, hy - 1, 3.4, 6.5, .35 + (walk ? Math.sin(t * sp) * .15 : 0), 0, 7); fillS(shade(p.pat === 'enf' ? col : col2, -.15)); }
  c.beginPath(); c.arc(hx, hy, hr, 0, 7); fillS(col);
  if (cat) { for (const [ex, tilt] of [[-4.5, -1], [3.5, 1]]) { c.beginPath(); c.moveTo(hx + ex - 2.5, hy - 4.5); c.lineTo(hx + ex + tilt, hy - 12); c.lineTo(hx + ex + 3.5, hy - 5); fillS(col); c.beginPath(); c.moveTo(hx + ex - .6, hy - 5.5); c.lineTo(hx + ex + tilt * .7 + .4, hy - 9.5); c.lineTo(hx + ex + 2, hy - 5.5); c.fillStyle = '#f7a8b8'; c.fill(); } }
  if (p.pat === 'brost' || p.pat === 'flack') { c.fillStyle = col2; c.beginPath(); c.ellipse(hx + 3, hy + 3, cat ? 3.5 : 4.5, 3, 0, 0, 7); c.fill(); }
  // nos
  if (cat) { c.fillStyle = '#f08aa0'; c.beginPath(); c.moveTo(hx + 4.6, hy + 1); c.lineTo(hx + 7, hy + 1); c.lineTo(hx + 5.8, hy + 2.6); c.closePath(); c.fill(); c.strokeStyle = 'rgba(59,47,74,.6)'; c.lineWidth = .8; for (const dy of [1.6, 3.2]) { c.beginPath(); c.moveTo(hx + 6, hy + dy); c.lineTo(hx + 12, hy + dy - .8 + (dy - 2)); c.stroke(); } c.lineWidth = 1.6; c.strokeStyle = OUT; }
  else { c.beginPath(); c.ellipse(hx + 6.5, hy + 2, 4.6, 3.4, 0, 0, 7); fillS(p.pat === 'brost' ? col2 : shade(col, .12)); c.fillStyle = OUT; c.beginPath(); c.ellipse(hx + 10, hy + .8, 1.8, 1.4, 0, 0, 7); c.fill(); if (happy || eat) { c.fillStyle = '#ff7e9a'; c.beginPath(); c.ellipse(hx + 7.5, hy + 5.6, 1.8, 2.4 + Math.sin(t * 8) * .5, 0, 0, 7); c.fill(); } }
  // senior: grå nos och gråa ögonbryn
  if (p.stage === 'senior') { c.fillStyle = 'rgba(232,232,238,.8)'; c.beginPath(); c.ellipse(hx + (cat ? 4.5 : 4.2), hy + (cat ? 2.6 : 3.4), cat ? 2.6 : 3.2, cat ? 1.8 : 2.2, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(232,232,238,.95)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx + .8, hy - 4.6); c.lineTo(hx + 4.2, hy - 5.2); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.6; }
  // öga
  c.fillStyle = OUT; c.beginPath(); c.arc(hx + 2.5, hy - 2, young ? 1.9 : 1.5, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(hx + 2.9, hy - 2.5, .6, 0, 7); c.fill();
  if (cat && (p.col === 1 || p.col === 6)) { c.fillStyle = '#b7e36a'; c.beginPath(); c.arc(hx + 2.5, hy - 2, 1.2, 0, 7); c.fill(); c.fillStyle = OUT; c.fillRect(hx + 2.1, hy - 3.2, .8, 2.4); }
  if (scratch) { c.beginPath(); c.moveTo(bw - 2, bodyY - 2); c.lineTo(bw + 5, bodyY - 10 + Math.sin(t * 14) * 3); c.lineWidth = 3.4; c.stroke(); c.lineWidth = 2; c.strokeStyle = col; c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1.6; }
  c.restore();
}
function petOverlay(c) {
  const z = R.cam.z;
  for (const p of G.pets || []) {
    if (p.state !== 'here' || p.ride || (R.lvShow ? (p.lv | 0) > R.lvShow : (p.lv | 0) !== LV)) continue;
    ZOFF = R.lvShow ? (p.lv | 0) * WALL_H : 0;
    const S = PET_STAGES[p.stage].s * (p.size || 1);
    const [sx, sy] = worldToScreen(p.x, p.y, (p.z || 0) + 34 * S);
    if (p.bub && performance.now() < p.bub.real) {
      const bz = Math.max(.7, Math.min(1.2, z)); c.save(); c.translate(sx + 14 * bz, sy - 12 * bz); c.scale(bz, bz);
      c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.roundRect(-14, -13, 28, 24, 9); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-7, 10); c.lineTo(-13, 18); c.lineTo(-1, 10.5); c.fill(); c.stroke(); c.fillRect(-8, 8, 8, 4);
      c.font = '14px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = OUT; c.fillText(p.bub.e, 0, -1); c.restore();
    }
    if (p.anim === 'sleep') {
      c.font = `bold ${10 * z}px Fredoka, sans-serif`; c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 3; c.textAlign = 'center';
      for (let i = 0; i < 2; i++) { const tt = (R.time * .6 + i / 2) % 1; const x = sx + (6 + tt * 10) * z, y = sy + 14 * z - tt * 20 * z; c.globalAlpha = 1 - tt; c.strokeText('z', x, y); c.fillText('z', x, y); }
      c.globalAlpha = 1;
    }
    if (R.hover === 'p' + p.id && UI.mode === 'live') tag(c, p.name, sx, sy - 6 * z);
  }
  ZOFF = 0;
}
function petPortrait(p, size = 50) {
  const cv = document.createElement('canvas'), d = 2; cv.width = cv.height = size * d; cv.style.width = cv.style.height = size + 'px';
  const c = cv.getContext('2d'); c.scale(d, d); const S = size / (p.kind === 'katt' ? 48 : 58); c.translate(size / 2 - 5 * S, size * .84);
  c.save(); c.scale(S, S); drawPet(c, { ...p, dir: [1, 0], anim: 'sit' }, 0, 0, 1, true); c.restore();
  return cv;
}

// ---- gränssnitt -------------------------------------------------------------------------------------
function petMenu(p, sx, sy) {
  const s = selSim(); const items = [];
  if (s && s.state !== 'away' && s.stage !== 'bebis') {
    for (const id of Object.keys(PET_IT)) {
      if (!petItAllowed(s, id, p)) continue; const I = PET_IT[id];
      let sub = I.cost ? kr(I.cost) : '';
      if (id === 'trick') sub = `${p.tricks}/5 trick`;
      if (id === 'promenad') sub = '1 timme';
      items.push({ n: I.n, e: I.e, sub, fn: () => queue(s, A.pet(p, id)) });
    }
  }
  items.push({ n: `Om ${p.name}`, e: '🐾', fn: () => petInfo(p) });
  const n = p.needs;
  showMenu(sx, sy, `${p.name} · ${petLabel(p)} · 🍖${Math.round(n.mat)} 🎾${Math.round(n.lek)} ❤️${Math.round(n.karlek)}`, items);
}
function petInfo(p) {
  const T = PET_TRAITS[p.trait], best = petBest(p), K = PET_KINDS[p.kind];
  const ageTxt = `${petLabel(p)} · ${Math.floor(p.age + (p.stage === 'vuxen' ? PET_STAGES.unge.days : p.stage === 'senior' ? PET_STAGES.unge.days + PET_STAGES.vuxen.days : 0)) + 1} dagar gammal`;
  modal(`<h2>${K.e} ${esc(p.name)}</h2><div class="petinfo"><div class="pp" id="pip"></div><div><p class="sub">${ageTxt}</p>
    <p><b>${T.e} ${T.n}</b> – ${T.d}</p><p>${best ? `💛 Bästa vän: <b>${esc(best.name)}</b>` : 'Har inte hittat någon favorit än.'}</p></div></div>
    <div class="needs">${PET_NEEDS.map(([k, nm, e]) => `<div class="need"><span>${e} ${nm}<b class="nv" style="color:${shade(needCol(p.needs[k]), -.3)}">${Math.round(p.needs[k])}</b></span>${bar(p.needs[k], needCol(p.needs[k]))}</div>`).join('')}</div>
    <h3>🎓 Trick (${p.tricks}/5)</h3><p class="sub">${p.tricks ? TRICKS[p.kind].slice(0, p.tricks).join(' · ') : 'Inga trick än – lär ut några!'}</p>
    <div class="row"><input id="petname" value="${esc(p.name)}" maxlength="16"><button id="pren">Byt namn</button></div>
    <div class="row end"><button id="pgive" class="ghost">Lämna bort</button><button id="ok" class="primary">Stäng</button></div>`);
  $('#pip').appendChild(petPortrait(p, 96));
  $('#ok').onclick = closeModal;
  $('#pren').onclick = () => { const v = $('#petname').value.trim(); if (v) { p.name = v; UI.simsKey = ''; toast(`Nu heter husdjuret ${v}.`, '🐾'); closeModal(); } };
  $('#pgive').onclick = () => {
    $('#pgive').outerHTML = `<span class="sub">Säkert? ${esc(p.name)} får ett nytt hem.</span><button id="pyes" class="ghost">Ja</button>`;
    $('#pyes').onclick = () => { G.pets = G.pets.filter(q => q !== p); for (const s of hh()) addMood(s, 'djur_sorg', .5); logEv(`${p.name} fick ett nytt hem hos en annan familj.`); toast(`${p.name} har fått ett nytt hem.`, '🐾'); UI.simsKey = ''; closeModal(); };
  };
}
function adoptModal(preset) {
  if ((G.pets || []).length >= PET_MAX) { toast(`Ni har redan ${PET_MAX} husdjur – det räcker gott!`, '🐾'); return; }
  const dr = preset || { kind: 'hund' };
  const reset = k => { const p = newPet({ kind: k, id: -1 }); Object.assign(dr, { kind: k, name: p.name, col: p.col, col2: p.col2, pat: p.pat, trait: p.trait }); };
  if (!dr.name) reset(dr.kind);
  const draw = () => {
    const K = PET_KINDS[dr.kind], free = !!dr.free;
    $('#adopt').innerHTML = `${free ? '' : chips('kind', Object.entries(PET_KINDS).map(([k, v]) => [k, v.e + ' ' + v.n]), dr.kind)}
      <div class="petinfo"><div class="pp" id="ap"></div><div style="flex:1"><div class="row"><input id="aname" value="${esc(dr.name)}" maxlength="16"><button id="adice" title="Slumpa namn">🎲</button></div>
      <p class="sub">${esc(PET_TRAITS[dr.trait].e + ' ' + PET_TRAITS[dr.trait].n)} – ${esc(PET_TRAITS[dr.trait].d)}</p></div></div>
      <h3>Färg</h3>${swatches('col', K.cols, dr.col)}<h3>Teckning</h3>${chips('pat', PET_PATS, dr.pat)}${dr.pat !== 'enf' ? `<h3>Teckningens färg</h3>${swatches('col2', K.cols, dr.col2)}` : ''}
      <h3>Personlighet</h3>${chips('trait', Object.entries(PET_TRAITS).map(([k, v]) => [k, v.e + ' ' + v.n]), dr.trait)}
      <p class="sub">${free ? 'Gratis – den har ju redan valt er!' : `Avgift ${kr(K.pr)}. Matskål och bädd ingår om ni inte har.`}</p>`;
    $('#ap').appendChild(petPortrait({ ...dr, id: 7, stage: 'unge', size: 1, needs: {}, dir: [1, 0] }, 96));
    $('#aname').oninput = e => { dr.name = e.target.value; };
    $('#adice').onclick = () => { dr.name = pick(PET_NAMES[dr.kind]); draw(); };
    $$('#adopt .chips button, #adopt .sw button').forEach(b => b.onclick = () => { const k = b.parentElement.dataset.k, v = b.dataset.v; if (k === 'kind') reset(v); else dr[k] = (k === 'col' || k === 'col2') ? +v : v; sfx('click'); draw(); });
  };
  modal(`<h2>🐾 ${dr.free ? 'En ny vän' : 'Adoptera ett husdjur'}</h2><div id="adopt"></div><div class="row end"><button id="acancel">Avbryt</button><button id="ago" class="primary">${dr.free ? 'Ta hem' : 'Adoptera'}</button></div>`);
  draw();
  $('#acancel').onclick = closeModal;
  $('#ago').onclick = () => {
    const K = PET_KINDS[dr.kind]; if (!dr.free && !spend(K.pr)) return;
    const p = newPet({ kind: dr.kind, name: (dr.name || '').trim() || pick(PET_NAMES[dr.kind]), col: dr.col, col2: dr.col2, pat: dr.pat, trait: dr.trait });
    closeModal(); adoptPet(p); UI.simsKey = '';
  };
}
function petBarButtons(bar) {
  for (const p of G.pets || []) {
    const b = document.createElement('button'); b.className = 'pbtn pet'; b.dataset.pet = p.id; b.title = p.name;
    b.appendChild(petPortrait(p, 40)); const n = document.createElement('i'); n.textContent = p.name; b.appendChild(n);
    b.onclick = () => { if (p.state === 'here') { const [px, py] = iso(p.x, p.y, 10); R.camT = { x: px, y: py }; } petInfo(p); };
    bar.appendChild(b);
  }
}
function petBarUpdate() {
  for (const b of $$('#simbar .pbtn.pet')) { const p = petById(+b.dataset.pet); if (!p) continue; b.style.setProperty('--mc', moodColor((petMood(p) - 50) * 2)); b.classList.toggle('away', p.state === 'away'); b.classList.toggle('alert', Object.values(p.needs).some(v => v < 15)); }
}

// ---- händelser med husdjur ----------------------------------------------------------------------------
const petX = s => { const p = pick(petsHere()); return p ? { pid: p.id, pname: p.name, kind: p.kind } : {}; };
const xPet = x => petById(x.pid);
Object.assign(EVENTS, {
  djur_sko: {
    t: (s, x) => `${x.pname} har varit framme!`, w: 2, cd: 6, who: s => isAdult(s) && petsHere().length > 0, mk: petX,
    text: (s, x) => x.kind === 'katt' ? `${x.pname} har rivit ner gardinen och krafsat sönder ${s.name}s favorittröja.` : `${x.pname} har tuggat sönder ${s.name}s finaste skor. Hunden ser inte det minsta ångerfull ut.`,
    opts: [
      { n: 'Säga till på skarpen', w: s => 1 + T(s, 'prydlig') * 3, fn: (s, x) => { const p = xPet(x); if (p) { petNeed(p, 'karlek', -15); p.trickXp += .5; } return `${x.pname} lade öronen bakåt och kröp under soffan. Det gör den nog inte igen. Kanske.`; } },
      { n: 'Förlåta och köpa nytt', hint: '150 kr', ok: () => G.money >= 150, w: s => 2 + T(s, 'glad') * 2, fn: (s, x) => { spend(150, false); const p = xPet(x); if (p) { petNeed(p, 'karlek', 10); petBond(p, s, 5); } return 'Saker går att ersätta. Den där blicken går inte att vara arg på.'; } },
      { n: 'Köpa en leksakslåda', hint: '120 kr', ok: () => G.money >= 120, w: s => 1 + T(s, 'genialisk') * 2, fn: (s, x) => { spend(120, false); const o = autoPlace('leksak', [Math.floor(s.x), Math.floor(s.y)], true); return o ? `En låda full med bollar och gnagleksaker. ${x.pname} dök ner med huvudet först!` : 'Det fanns ingen plats för lådan, men pengarna kom tillbaka.'; } }
    ]
  },
  djur_sjuk: {
    t: (s, x) => `${x.pname} verkar hängig`, w: 1.4, cd: 10, who: s => isAdult(s) && petsHere().length > 0, mk: petX,
    text: (s, x) => `${x.pname} har legat still hela morgonen och vill inte ens ha godis. Nosen är varm och torr.`,
    opts: [
      { n: 'Åka till veterinären', hint: '400 kr', ok: () => G.money >= 400, w: s => 3, fn: (s, x) => { spend(400, false); const p = xPet(x); if (p) { for (const k in p.needs) p.needs[k] = Math.max(p.needs[k], 80); petBond(p, s, 10); } addMood(s, 'gjorde_ratt'); return `Bara en liten förkylning. Med medicin och vila var ${x.pname} pigg igen till kvällen.`; } },
      { n: 'Vänta och se', w: s => 1 + T(s, 'lat') * 2, fn: (s, x) => { const p = xPet(x); if (chance(.65)) return `Efter en lång tupplur var ${x.pname} som vanligt igen. Puh!`; if (p) { p.needs.energi = 10; p.needs.lek = 10; } addMood(s, 'skuld'); return `${x.pname} blev sämre och fick kurera sig i flera dagar. ${s.name} har dåligt samvete.`; } }
    ]
  },
  djur_tavling: {
    t: 'Djuruppvisning i parken', w: 1.2, cd: 7, who: s => isAdult(s) && petsHere().some(p => p.tricks >= 2 && p.stage !== 'unge'), big: 0,
    mk: s => { const p = petsHere().filter(p => p.tricks >= 2).sort((a, b) => b.tricks - a.tricks)[0]; return p ? { pid: p.id, pname: p.name, kind: p.kind } : {}; },
    text: (s, x) => `Det är djuruppvisning i parken på lördag med 1 500 kr i förstapris. ${x.pname} kan ju en hel del trick nu…`,
    opts: [
      { n: 'Anmäla oss', hint: '100 kr', ok: () => G.money >= 100, w: s => 2 + T(s, 'ambitios', 'social') * 2, fn: (s, x) => { spend(100, false); const p = xPet(x); const ch = p ? .15 + p.tricks * .15 + (petMood(p) > 70 ? .1 : 0) : 0; if (Math.random() < ch) { earn(1500); addMood(s, 'stolt'); if (p) petBond(p, s, 15); logEv(`${x.pname} vann djuruppvisningen i parken!`); return `${x.pname} visade alla sina trick felfritt och VANN! 🏆 1 500 kr och en rosett.`; } addMood(s, 'lekte_djur'); return `${x.pname} blev distraherad av en ekorre mitt i numret. Publiken älskade det ändå.`; } },
      { n: 'Stanna hemma', w: s => 1 + T(s, 'enstoring') * 2, fn: (s, x) => `${s.name} och ${x.pname} hade en lugn lördag i soffan i stället.` }
    ]
  },
  djur_rymt: {
    t: (s, x) => `${x.pname} har smitit!`, w: 1, cd: 9, who: s => isAdult(s) && petsHere().some(p => p.stage !== 'unge'), mk: petX,
    text: (s, x) => `Grinden stod på glänt och nu är ${x.pname} borta. Grannen tror sig ha sett ${x.kind === 'katt' ? 'en katt' : 'en hund'} springa mot parken.`,
    opts: [
      { n: 'Leta i hela grannskapet', w: s => 2 + T(s, 'aktiv') * 2, fn: (s, x) => { needAdd(s, 'energi', -20); gainSkill(s, 'fitness', 15); const p = xPet(x); if (p) { petBond(p, s, 15); petNeed(p, 'karlek', 20); } return `Efter två timmars letande hittade ${s.name} ${x.pname} vid ankdammen. Återseendet var fullt av pussar.`; } },
      { n: 'Sätta upp lappar och vänta', hint: '50 kr', ok: () => G.money >= 50, w: s => 1 + T(s, 'lat') * 2, fn: (s, x) => { spend(50, false); const p = xPet(x); if (p) { petNeed(p, 'mat', -30); } return `Telefonen ringde på kvällen – en snäll granne hade hittat ${x.pname}. Hungrig, men glad.`; } }
    ]
  }
});
