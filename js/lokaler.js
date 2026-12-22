// ---- Lokaler: Klubben Nova, Kafé Kanel och Gymmet Puls --------------------------------------------------
// Ny inredning med personal, temakvällar, gympass, poesikväll och bakkurs, egna platser för varje aktivitet
// samt fler detaljer på husen ute i staden. Laddas sist och bygger vidare på city.js.

// ---- scheman ---------------------------------------------------------------------------------------------
const LK_DAGAR = ['Mån', 'Tis', 'Ons', 'Tors', 'Fre', 'Lör', 'Sön'];
// veckodag med måndag = 0 (weekday() har söndag = 0)
const lkWd = (t = G.t) => (weekday(t) + 6) % 7;
// klubbnatten räknas till dagen den började (02 på natten hör till kvällen innan)
const klubbDag = () => lkWd(G.t - 360);
const KLUBB_TEMA = [
  { k: 'akustisk', n: 'Akustisk måndag', e: '🎻', col: '#f2a541', hue: 35, d: 'Trubadur, levande ljus och lugna toner.' },
  { k: 'karaoke', n: 'Karaokekväll', e: '🎤', col: '#ff7eb6', hue: 330, d: 'Scenen är öppen för alla – sjung ut!' },
  { k: 'salsa', n: 'Salsakväll', e: '💃', col: '#e2553f', hue: 8, d: 'Gratis salsakurs 19–21, sedan fri dans.' },
  { k: 'student', n: 'Studentkväll', e: '🎓', col: '#3fa7d6', hue: 200, d: 'Halva priset i baren hela kvällen.' },
  { k: '80tal', n: '80-talsfest', e: '🕺', col: '#38e0d0', hue: 175, d: 'Neon, synthar och karaoke på scenen.' },
  { k: 'liveband', n: 'Liveband', e: '🎸', col: '#f6d04d', hue: 48, d: 'Nattfjärilarna spelar från 21.' },
  { k: 'lounge', n: 'Söndagslounge', e: '🛋️', col: '#a05bd6', hue: 275, d: 'Chill musik, mocktails och karaoke.' }
];
const klubbTema = () => KLUBB_TEMA[klubbDag()];
const karaokeKvall = () => ['karaoke', '80tal', 'lounge', 'student'].includes(klubbTema().k);

const GYM_PASS = {
  spinning: { n: 'Spinning', e: '🚴', anim: 'bike', col: '#e2553f' },
  yoga: { n: 'Yoga', e: '🧘', anim: 'yoga', col: '#5fbf6f' },
  zumba: { n: 'Zumba', e: '💃', anim: 'dance', col: '#ff7eb6' },
  boxning: { n: 'Boxning', e: '🥊', anim: 'box', col: '#3b3b48' },
  barngympa: { n: 'Barngympa', e: '🤸', anim: 'jump', col: '#f2a541', kids: 1 }
};
// [veckodag, timme, pass] – passen håller på en timme
const GYM_SCHEMA = [[0, 18, 'spinning'], [1, 9, 'yoga'], [1, 18, 'boxning'], [2, 18, 'spinning'], [3, 9, 'yoga'], [3, 18, 'zumba'], [4, 17, 'zumba'], [5, 10, 'barngympa'], [5, 12, 'boxning'], [6, 10, 'yoga'], [6, 15, 'barngympa']];
const gymPassIdag = (wd = lkWd()) => GYM_SCHEMA.filter(p => p[0] === wd);
function gymPassNu() { const h = hourOf(), p = gymPassIdag().find(p => h >= p[1] && h < p[1] + 1); return p ? p[2] : null; }

const BULLAR = [
  { n: 'Kanelbulle', sh: 'KANEL', e: '🥐' }, { n: 'Kardemummabulle', sh: 'KARDEM.', e: '🥐' }, { n: 'Chokladboll', sh: 'CHOKLAD', e: '🍫' },
  { n: 'Prinsesstårta', sh: 'PRINSESS', e: '🍰' }, { n: 'Kladdkaka', sh: 'KLADD', e: '🍫' }, { n: 'Morotskaka', sh: 'MOROT', e: '🥕' }, { n: 'Äppelpaj', sh: 'PAJ', e: '🥧' }
];
function kafeDagens() {
  const ss = seasonOf()[0], wd = lkWd();
  if (wd === 6 && (ss === 'vinter' || ss === 'var')) return { n: 'Semla', sh: 'SEMLA', e: '🧁' };
  if (wd === 6 && ss === 'sommar') return { n: 'Jordgubbstårta', sh: 'JORDGUBB', e: '🍓' };
  if (wd === 4 && ss === 'host') return { n: 'Lussekatt', sh: 'LUSSE', e: '🥯' };
  return BULLAR[wd];
}
const poesiNu = () => lkWd() === 3 && hourOf() >= 18 && hourOf() < 21;
const bakkursNu = () => lkWd() >= 5 && hourOf() >= 10 && hourOf() < 13;

// ---- humör -----------------------------------------------------------------------------------------------
Object.assign(MOODLETS, {
  karaokestjarna: { n: 'Publiken jublade på karaoken!', v: 14, emo: 'strålande', dur: 480 },
  karaokeflopp: { n: 'Sjöng falskt inför alla', v: -5, emo: 'generad', dur: 240 },
  djkvall: { n: 'Fick hela klubben att dansa', v: 16, emo: 'strålande', dur: 600 },
  fotominne: { n: 'Roliga bilder från fotobåset', v: 7, emo: 'glad', dur: 360 },
  salsaglad: { n: 'Lärde sig salsa', v: 10, emo: 'glad', dur: 420 },
  livekonsert: { n: 'Grym livemusik', v: 12, emo: 'glad', dur: 480 },
  dagensbulle: { n: 'Dagens bulle var underbar', v: 7, emo: 'glad', dur: 300 },
  poesiapplad: { n: 'Applåder för dikten', v: 12, emo: 'glad', dur: 480 },
  poesinerv: { n: 'Nervig uppläsning', v: -3, emo: 'generad', dur: 180 },
  bakglad: { n: 'Bakade egna bullar', v: 9, emo: 'glad', dur: 420 },
  gympass: { n: 'Svettigt gympass', v: 11, emo: 'energisk', dur: 360 },
  ptpepp: { n: 'Peppad av tränaren', v: 12, emo: 'energisk', dur: 420 },
  bastuvarm: { n: 'Varm och avslappnad efter bastun', v: 9, emo: 'glad', dur: 360 },
  avreagerad: { n: 'Fick ur sig ilskan på boxsäcken', v: 6, emo: 'glad', dur: 240 }
});

// ---- aktiviteter -----------------------------------------------------------------------------------------
const lkTrain = (s, extra) => { emit(s, 'it', { id: 'trana' }); if (!s._gymk || s._gymk < G.t - 300) { s._gymk = G.t; addMood(s, extra || 'gymkick'); } };
const lkScore = n => n + rnd(40);
Object.assign(CACTS, {
  // Klubben Nova
  karaoke: { n: 'Sjunga karaoke', e: '🎤', dur: 20, at: ['klubb'], eff: { noje: .9, socialt: .4, energi: -.05 }, anim: 'sing', skill: ['musik', .8], meet: .25, ok: () => karaokeKvall(),
    done: s => {
      const sc = lkScore((s.skills.musik || 0) * 7 + (s.skills.charm || 0) * 3 + (klubbTema().k === 'karaoke' ? 8 : 0)), song = pick(['Dancing Queen', 'Gärna en schlager', 'Sommartider', 'en powerballad', 'Livin\' on a Prayer', 'Främling']);
      if (sc >= 55) { addMood(s, 'karaokestjarna'); setExprSafe(s, 'skrattar'); vlog(s, `${s.name} sjöng ${song} – publiken jublade! 🎉`); lkBurst('conf'); }
      else if (sc < 22) { addMood(s, 'karaokeflopp'); vlog(s, `${s.name} sjöng ${song}… lite falskt. Någon fnissade.`); }
      else vlog(s, `${s.name} sjöng ${song} och fick fina applåder. 👏`);
    } },
  dj_set: { n: 'Spela ett DJ-set', e: '🎧', dur: 60, at: ['klubb'], eff: { noje: .8, energi: -.08 }, anim: 'use', skill: ['musik', 1.2], adult: 1,
    ok: s => (s.skills.musik || 0) >= 4 && !['liveband', 'akustisk'].includes(klubbTema().k),
    done: s => { const v = 150 + Math.round((s.skills.musik || 0) * 45); earn(v); addMood(s, 'djkvall'); vlog(s, `${s.name} fick hela dansgolvet att gunga och fick ${v} kr! 🎧`); lkBurst('note'); } },
  fotobas: { n: 'Fotobåset', e: '📸', dur: 10, cost: 40, at: ['klubb'], eff: { noje: .9, socialt: .2 }, anim: 'wave',
    done: s => {
      const V = s.trip, fr = V && V.ppl.map(npcById).find(n => n && (G.rels[relKey(s.id, n.id)] || {}).f >= 25);
      addMood(s, 'fotominne'); lkFlash = R.time;
      vlog(s, fr ? `${s.name} och ${fr.name} gjorde grimaser i fotobåset! 📸` : `${s.name} tog fyra roliga bilder i fotobåset. 📸`);
      if (typeof memory === 'function') memory([s], '📸', fr ? `${s.name} och ${fr.name} i fotobåset på Klubben Nova.` : `${s.name} i fotobåset på Klubben Nova.`, { k: 'ovrigt', snap: false, quiet: 1 });
    } },
  lounge: { n: 'Häng i loungen', e: '🛋️', dur: 30, at: ['klubb'], eff: { komfort: 1, socialt: .4, noje: .3 }, anim: 'talk', sit: 1, meet: .2 },
  mocktail: { n: 'Alkoholfri drink', e: '🧃', dur: 15, cost: 35, at: ['klubb'], eff: { noje: .4, hunger: .4, socialt: .3 }, anim: 'eat' },
  salsakurs: { n: 'Salsakurs', e: '💃', dur: 45, at: ['klubb'], eff: { noje: 1, socialt: .5, energi: -.1 }, anim: 'dance', skill: ['fitness', .6], meet: .4, mood: 'salsaglad',
    ok: () => klubbTema().k === 'salsa' && hourOf() >= 19 && hourOf() < 21, done: s => { gainSkill(s, 'charm', 6); emit(s, 'it', { id: 'dansa' }); } },
  liveband: { n: 'Lyssna på bandet', e: '🎸', dur: 45, at: ['klubb'], eff: { noje: 1.1, socialt: .3, energi: -.05 }, anim: 'dance', meet: .3, mood: 'livekonsert',
    ok: () => klubbTema().k === 'liveband' && (hourOf() >= 21 || hourOf() < 1) },
  trubadur: { n: 'Lyssna på trubaduren', e: '🎻', dur: 40, at: ['klubb'], eff: { noje: .7, komfort: .7, socialt: .2 }, anim: 'talk', sit: 1, meet: .2, mood: 'livekonsert',
    ok: () => klubbTema().k === 'akustisk' && hourOf() >= 19 },
  // Kafé Kanel
  dagens: { n: 'Dagens bulle', e: '🥐', dur: 15, cost: 25, at: ['kafe'], eff: { hunger: 1.3, noje: .8, komfort: .3 }, anim: 'eat', sit: 1, mood: 'dagensbulle',
    done: s => vlog(s, `${kafeDagens().n} – nybakad och ljuvlig! ${kafeDagens().e}`) },
  latte: { n: 'Kaffe latte', e: '☕', dur: 15, cost: 35, at: ['kafe'], eff: { energi: .6, noje: .3, komfort: .3 }, anim: 'eat', sit: 1, ok: s => isAdult(s) || s.stage === 'tonaring' },
  choklad: { n: 'Varm choklad', e: '🍫', dur: 15, cost: 30, at: ['kafe'], eff: { noje: .8, hunger: .5, komfort: .4 }, anim: 'eat', sit: 1 },
  bradspel: { n: 'Spela brädspel', e: '♟️', dur: 40, at: ['kafe'], eff: { noje: .8, socialt: .5 }, anim: 'use', sit: 1, skill: ['logik', .7], meet: .35 },
  laptop: { n: 'Jobba på laptopen', e: '💻', dur: 60, at: ['kafe'], eff: { noje: .1, komfort: .2 }, anim: 'type', sit: 1, skill: ['kreativitet', .6], adult: 1,
    done: s => { if (chance(.4)) { const v = 80 + Math.round((s.skills.kreativitet || 0) * 25); earn(v); vlog(s, `${s.name} skickade iväg ett frilansuppdrag – ${v} kr! 💻`); } else vlog(s, `${s.name} fick mycket gjort på laptopen.`); } },
  poesi: { n: 'Läsa poesi på scenen', e: '📜', dur: 20, at: ['kafe'], eff: { noje: .6, socialt: .4 }, anim: 'sing', skill: ['kreativitet', 1], ok: () => poesiNu(),
    done: s => {
      const sc = lkScore((s.skills.kreativitet || 0) * 6 + (s.skills.charm || 0) * 3);
      if (sc >= 45) { addMood(s, 'poesiapplad'); vlog(s, `${s.name}s dikt fick hela kaféet att knäppa med fingrarna! 👏`); lkBurst('heart'); }
      else { addMood(s, 'poesinerv'); vlog(s, `${s.name} läste med darrig röst, men publiken var snäll.`); }
    } },
  lyssna_poesi: { n: 'Lyssna på poesikvällen', e: '🎙️', dur: 40, at: ['kafe'], eff: { noje: .6, komfort: .5 }, anim: 'talk', sit: 1, skill: ['kreativitet', .3], meet: .25, ok: () => poesiNu() },
  bakkurs: { n: 'Bakkurs', e: '🧑‍🍳', dur: 60, cost: 120, at: ['kafe'], eff: { noje: .6, socialt: .3, hunger: .6 }, anim: 'cook', skill: ['matlagning', 1.8], meet: .3, mood: 'bakglad',
    ok: () => bakkursNu(), done: s => vlog(s, `${s.name} bakade ${pick(['kanelbullar', 'kardemummaknutar', 'en sockerkaka', 'mjuka pepparkakor'])} på bakkursen! 🧑‍🍳`) },
  barista: { n: 'Snacka med baristan', e: '💬', dur: 15, at: ['kafe'], eff: { socialt: .8, noje: .2 }, anim: 'talk', skill: ['charm', .3],
    done: s => { if (chance(.25)) { needAdd(s, 'hunger', 15); vlog(s, `Baristan Mira bjöd ${s.name} på en kaka! 🍪`); } else vlog(s, `${s.name} pratade med baristan Mira om ${pick(['kaffebönor', 'vädret', 'stadens bästa bulle', 'en ny podd'])}.`); } },
  // Gymmet Puls
  lopband: { n: 'Springa på löpbandet', e: '🏃', dur: 30, at: ['gym'], eff: { energi: -.2, hygien: -.12, noje: .2 }, anim: 'walk', skill: ['fitness', 1.3], done: s => lkTrain(s) },
  vikter: { n: 'Lyfta skivstång', e: '🏋️', dur: 35, at: ['gym'], eff: { energi: -.2, hygien: -.1, noje: .15 }, anim: 'lift', skill: ['fitness', 1.6], ok: s => s.stage !== 'barn', done: s => lkTrain(s) },
  boxsack: { n: 'Slå på boxsäcken', e: '🥊', dur: 25, at: ['gym'], eff: { energi: -.18, noje: .5, hygien: -.08 }, anim: 'box', skill: ['fitness', 1.1], done: s => lkTrain(s, s.emo === 'arg' ? 'avreagerad' : 0) },
  rodd: { n: 'Roddmaskinen', e: '🚣', dur: 25, at: ['gym'], eff: { energi: -.16, hygien: -.1, noje: .2 }, anim: 'bike', sit: 1, skill: ['fitness', 1.2], done: s => lkTrain(s) },
  stretcha: { n: 'Stretcha på mattan', e: '🤸', dur: 15, at: ['gym'], eff: { komfort: .8, noje: .2 }, anim: 'yoga', skill: ['fitness', .4] },
  pt: { n: 'Personlig tränare', e: '📋', dur: 45, cost: 250, at: ['gym'], eff: { energi: -.2, hygien: -.12, noje: .3 }, anim: 'lift', skill: ['fitness', 3], adult: 1, mood: 'ptpepp',
    done: s => { emit(s, 'it', { id: 'trana' }); vlog(s, `Tränaren Sam: ”Bra jobbat, ${s.name}! Nästa gång kör vi ännu hårdare.” 💪`); } },
  shake: { n: 'Proteinshake', e: '🥤', dur: 10, cost: 40, at: ['gym'], eff: { hunger: 1.8, energi: .3 }, anim: 'eat' },
  bastu: { n: 'Basta', e: '🧖', dur: 25, at: ['gym'], eff: { komfort: 1.4, hygien: .8, energi: .15 }, anim: 'use', mood: 'bastuvarm', ok: s => s.stage !== 'barn' }
});
// ett pass per sort, bara medan det pågår
for (const [k, P] of Object.entries(GYM_PASS)) CACTS['gp_' + k] = {
  n: P.n + 'pass', e: P.e, dur: 50, at: ['gym'], anim: P.anim, skill: ['fitness', k === 'yoga' ? 1.1 : 1.9], meet: .35,
  eff: k === 'yoga' ? { komfort: .6, noje: .4, energi: -.05, hygien: -.03 } : { energi: -.16, hygien: -.12, noje: .5, socialt: .25 },
  kidsOnly: P.kids ? 1 : 0, ok: s => gymPassNu() === k && (P.kids || s.stage !== 'barn'),
  done: s => { emit(s, 'it', { id: k === 'yoga' ? 'yoga' : 'trana' }); addMood(s, 'gympass'); vlog(s, `${s.name} körde ${P.n.toLowerCase()} med instruktören Sam. ${P.e}`); }
};
// den gamla träningen lyfter vikter i stället för att dansa
CACTS.trana.anim = 'lift';
// studentkväll: halva priset i baren
Object.defineProperty(CACTS.bar, 'cost', { get: () => klubbTema().k === 'student' ? 30 : 60, enumerable: true, configurable: true });
Object.defineProperty(CACTS.mocktail, 'cost', { get: () => klubbTema().k === 'student' ? 20 : 35, enumerable: true, configurable: true });
Object.defineProperty(CACTS.dagens, 'n', { get: () => 'Dagens: ' + kafeDagens().n, enumerable: true, configurable: true });
Object.defineProperty(CACTS.dagens, 'e', { get: () => kafeDagens().e, enumerable: true, configurable: true });
if (CSOC.bjuda) Object.defineProperty(CSOC.bjuda, 'cost', { get: () => klubbTema().k === 'student' ? 30 : 60, enumerable: true, configurable: true });
const setExprSafe = (s, k) => { if (typeof setExpr === 'function') try { setExpr(s, k, 30); } catch (e) { tyst(e); } };

// dyra kurser väljs bara när man själv trycker
let lkAuto = false;
for (const id of ['pt', 'bakkurs']) { const D = CACTS[id], ok0 = D.ok; D.ok = s => !lkAuto && (!ok0 || ok0(s)); }
{ const _aa = autoAct; autoAct = function () { lkAuto = true; try { return _aa.apply(this, arguments); } finally { lkAuto = false; } }; }

// ---- personal (ritas, men finns inte i stadens folkregister) --------------------------------------------
const LK_STAFF = {};
function lkStaff(k, g, outfit, oc, extra = {}) {
  if (LK_STAFF[k]) return LK_STAFF[k];
  let sd = 7; for (const ch of k) sd = (sd * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd0 = Math.random; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  let look; try { look = randomLook(g, extra.stage || 'vuxen'); } finally { Math.random = rnd0; }
  Object.assign(look, { outfit, oc, hat: extra.hat || null, glasses: extra.glasses || look.glasses }); delete look.fits;
  return (LK_STAFF[k] = { id: 900000 + Object.keys(LK_STAFF).length * 7, name: extra.name || k, g, stage: extra.stage || 'vuxen', look, traits: [], skills: {}, moodlets: [] });
}
const STAFF = {
  bartender: () => lkStaff('bartender', 'm', 'skjorta', 0, { name: 'Leo' }),
  dj: () => lkStaff('dj', 'k', 'hoodie', 3, { name: 'DJ Vega', hat: 'keps' }),
  sangare: () => lkStaff('sangare', 'k', 'festklanning', 6, { name: 'Stella' }),
  gitarr: () => lkStaff('gitarr', 'm', 'jacka', 0, { name: 'Ville' }),
  trummis: () => lkStaff('trummis', 'm', 'linne', 3, { name: 'Bosse' }),
  barista: () => lkStaff('barista', 'k', 'randig', 2, { name: 'Mira' }),
  poet: () => lkStaff('poet', 'm', 'stickad', 4, { name: 'Arvid', glasses: 1 }),
  tranare: () => lkStaff('tranare', 'm', 'trana', 1, { name: 'Sam' }),
  instr: () => lkStaff('instr', 'k', 'overall_tr', 6, { name: 'Sam' })
};

// ---- små effekter i scenen -------------------------------------------------------------------------------
let lkFlash = -9, lkParts = [];
function lkBurst(kind) { for (let i = 0; i < (kind === 'conf' ? 26 : 10); i++) lkParts.push({ kind, x: 3 + (Math.random() - .5) * 3, y: 3 + (Math.random() - .5) * 3, z: 60 + Math.random() * 60, vz: kind === 'conf' ? -10 : 20, t0: R.time, life: 2 + Math.random(), col: pick(['#ff7eb6', '#5b6cff', '#f6d04d', '#5fbf6f', '#e2553f']), e: kind === 'note' ? pick(['♪', '♫']) : '❤' }); }
function lkPartsDraw(c) {
  const T = R.time; lkParts = lkParts.filter(p => T - p.t0 < p.life);
  for (const p of lkParts) {
    const a = T - p.t0, [x, y] = iso(p.x, p.y, p.z + p.vz * a); c.globalAlpha = Math.max(0, 1 - a / p.life);
    if (p.kind === 'conf') { c.fillStyle = p.col; c.save(); c.translate(x + Math.sin(a * 5 + p.x) * 6, y); c.rotate(a * 4 + p.y); c.fillRect(-2.5, -1.5, 5, 3); c.restore(); }
    else { c.fillStyle = p.kind === 'heart' ? '#ff5d8f' : '#fff'; c.font = '700 12px sans-serif'; c.textAlign = 'center'; c.fillText(p.e, x, y); }
  }
  c.globalAlpha = 1;
}

// ---- ritverktyg ------------------------------------------------------------------------------------------
const wallB = (c, x0, x1, z0, z1, col, st) => poly(c, [iso(x0, 0, z0), iso(x1, 0, z0), iso(x1, 0, z1), iso(x0, 0, z1)], col, st === undefined ? 'rgba(0,0,0,.25)' : st, 1);
const wallL = (c, y0, y1, z0, z1, col, st) => poly(c, [iso(0, y0, z0), iso(0, y1, z0), iso(0, y1, z1), iso(0, y0, z1)], col, st === undefined ? 'rgba(0,0,0,.25)' : st, 1);
// text som ligger platt mot bakväggen (följer väggens lutning)
function textB(c, x, z, txt, col, size, font = '800') {
  const [px, py] = iso(x, 0, z); c.save(); c.translate(px, py); c.transform(1, .5, 0, 1, 0, 0);
  c.font = `${font} ${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, 0, 0); c.restore();
}
function textL(c, y, z, txt, col, size, font = '800') {
  const [px, py] = iso(0, y, z); c.save(); c.translate(px, py); c.transform(1, -.5, 0, 1, 0, 0);
  c.font = `${font} ${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(txt, 0, 0); c.restore();
}
function ellTop(c, x, y, z, r, fill, stroke = OUT) { const [sx, sy] = iso(x, y, z); c.beginPath(); c.ellipse(sx, sy, r * HW * 1.41, r * HHt * 1.41, 0, 0, 7); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.2; c.stroke(); } }
function roundTable(c, x, y, h, top, leg = '#5a4636') { drawBox(c, x - .05, y - .05, 0, x + .05, y + .05, h, leg); ellTop(c, x, y, 0, .22, 'rgba(0,0,0,.12)', null); ellTop(c, x, y, h, .4, top); }
function chair(c, x, y, col, face) { // face: riktning man sitter åt; ryggstödet på andra sidan
  drawBox(c, x - .22, y - .22, 0, x + .22, y + .22, 15, col, { top: shade(col, .15) });
  const bx = face[0] > 0 ? [x - .24, x - .16] : face[0] < 0 ? [x + .16, x + .24] : [x - .22, x + .22], by = face[1] > 0 ? [y - .24, y - .16] : face[1] < 0 ? [y + .16, y + .24] : [y - .22, y + .22];
  drawBox(c, bx[0], by[0], 15, bx[1], by[1], 36, shade(col, -.08));
}
function emo(c, x, y, z, e, size = 12) { const [sx, sy] = iso(x, y, z); c.font = `${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(e, sx, sy); }
function plant(c, x, y, s = 1, pot = '#c46a3b') {
  drawBox(c, x - .2 * s, y - .2 * s, 0, x + .2 * s, y + .2 * s, 18 * s, pot, { top: '#5a3a20' });
  const [px, py] = iso(x, y, 18 * s);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42 + Math.sin(R.time * .8 + i) * .03; c.beginPath(); c.ellipse(px + Math.cos(a) * 11 * s, py + Math.sin(a) * 13 * s, 9 * s, 4 * s, a, 0, 7); c.fillStyle = i % 2 ? '#4f9e57' : '#5fbf6f'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke(); }
}
function micStand(c, x, y, z0 = 0) { const a = iso(x, y, z0), b = iso(x, y, z0 + 50); c.strokeStyle = '#2e2e36'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(a[0] - 6, a[1]); c.lineTo(a[0] + 6, a[1]); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0] + 5, b[1] - 3); c.stroke(); c.beginPath(); c.arc(b[0] + 6, b[1] - 4, 3, 0, 7); c.fillStyle = '#9aa3b2'; c.fill(); }
function glowSpot(c, x, y, z, r, col, a = .35) { const [sx, sy] = iso(x, y, z); const g = c.createRadialGradient(sx, sy, 0, sx, sy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.ellipse(sx, sy, r, r * .55, 0, 0, 7); c.fill(); c.restore(); }

let lkPk = null;
// ---- figurer ---------------------------------------------------------------------------------------------
function lkFig(c, s0, f, me, act) {
  const S = STAGES[s0.stage] ? STAGES[s0.stage].s : 1, pose = f.sit ? 'sit' : 'stand';
  const staff = s0.id >= 900000, sport = ['walk', 'lift', 'box', 'bike', 'yoga', 'jump', 'dance'].includes(f.anim);
  const wear = staff ? null : lkPk === 'gym' && sport ? 'trana' : lkPk === 'klubb' && isAdult(s0) && (me || s0.id % 5 < 3) ? 'fest' : null;
  const fake = { ...s0, pose, anim: f.anim, dir: f.dir || [1, 1], carry: null, bub: null, crying: false, sleepUntil: 0, emo: me ? s0.emo : (s0.emo || 'glad'), look: s0.look, gx: 0, gy: 0, cur: null, _ui: 1, wear: wear || s0.wear };
  const bob = f.anim === 'dance' ? Math.abs(Math.sin(R.time * 6 + s0.id)) * 4 : 0;
  const [sx, sy] = iso(f.x, f.y, (f.z || 0) + (f.sit ? 14 : 0) + bob);
  if (me) { const [rx, ry] = iso(f.x, f.y, (f.z || 0) + 1); c.beginPath(); c.ellipse(rx, ry, 17, 8.5, 0, 0, 7); c.fillStyle = 'rgba(246,208,77,.55)'; c.fill(); }
  try { drawSim(c, fake, sx, sy, S); } catch (e) { tyst(e); }
  if (me && act) { c.font = '16px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(act.e, sx, sy - (f.sit ? 66 : 78) * S); }
}

// ---- KLUBBEN NOVA ----------------------------------------------------------------------------------------
const KL = {
  spots: { dansa: [3, 3.2, 'dance'], salsakurs: [3, 3.2, 'dance'], liveband: [3, 3.4, 'dance'], 'soc:dansa_med': [3, 3.2, 'dance'],
    bar: [4.25, 1.45, 'eat', [1, 1]], mocktail: [4.25, 1.45, 'eat', [1, 1]], snacks: [4.25, 1.45, 'eat', [1, 1]], 'soc:bjuda': [4.25, 1.45, 'talk', [1, .2]],
    karaoke: [2.1, .6, 'sing', [1, 1], 10], dj_set: [.28, 2.5, 'use', [1, .15]], lounge: [.55, 5.0, 'talk', [1, 0], 0, 1], vila: [.55, 5.0, 'talk', [1, 0], 0, 1], trubadur: [.55, 5.0, 'talk', [1, 0], 0, 1],
    fotobas: [5.55, 1.55, 'wave', [1, 1]], toa: [5.6, 3.6, 'walk', [1, 0]] },
  npc: [[2.1, 2.4, 'dance'], [3.9, 2.3, 'dance'], [2.2, 4.1, 'dance'], [4, 4.1, 'dance'], [5.0, 1.55, 'talk', [-1, .4]], [3.1, 4.7, 'dance'], [.55, 4.4, 'talk', [1, 0], 0, 1], [1.6, 3.3, 'dance'], [5.2, 4.7, 'talk', [-1, -.3]], [4.6, 3.3, 'dance']]
};
function klubbScene(c, V, t, items, me) {
  const T = klubbTema(), hue = T.hue, sx = (h, l = 60, s = 90) => `hsl(${h % 360},${s}%,${l}%)`;
  const beat = Math.pow(Math.abs(Math.sin(t * 4.2)), 6);
  // väggar: mörk tegel med neonlister
  wallB(c, 0, 6, 0, 110, '#241a3c'); wallL(c, 0, 6, 0, 110, '#2d2148');
  for (let r = 0; r < 9; r++) for (let i = 0; i < 12; i++) { const o = r % 2 ? .25 : 0, x0 = i * .5 + o; if (x0 + .45 > 6) continue; wallB(c, x0 + .03, x0 + .47, r * 12 + 2, r * 12 + 11, r % 3 === 1 ? '#2b2046' : '#271d40', null); }
  for (let r = 0; r < 9; r++) for (let i = 0; i < 12; i++) { const o = r % 2 ? .25 : 0, y0 = i * .5 + o; if (y0 + .45 > 6) continue; wallL(c, y0 + .03, y0 + .47, r * 12 + 2, r * 12 + 11, r % 3 === 1 ? '#33264f' : '#2f2349', null); }
  c.save(); c.shadowColor = T.col; c.shadowBlur = 10; c.lineWidth = 3; c.strokeStyle = sx(hue + t * 20, 65);
  const a1 = iso(0, 0, 104), a2 = iso(6, 0, 104), a3 = iso(0, 6, 104); c.beginPath(); c.moveTo(a2[0], a2[1]); c.lineTo(a1[0], a1[1]); c.lineTo(a3[0], a3[1]); c.stroke(); c.restore();
  // golv: mörkt med ett LED-dansgolv i mitten
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const dance = x >= 1 && x <= 4 && y >= 2 && y <= 4;
    const col = dance ? sx(hue + ((x * 3 + y * 5) * 30 + t * 90), Math.sin(t * 4 + x * 1.3 + y) > .2 ? 58 : 30, 80) : (x + y) % 2 ? '#1b1430' : '#20183a';
    poly(c, tilePts(x, y), col, dance ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.3)', .8);
  }
  // scen med NOVA-skylt
  textB(c, 1.95, 94, 'NOVA', sx(hue + 180, 75), 22, '900');
  c.save(); c.globalAlpha = .4 + beat * .3; textB(c, 1.95, 94, 'NOVA', '#fff', 22, '900'); c.restore();
  if (karaokeKvall()) { // skärm med text
    wallB(c, 1.05, 2.85, 42, 76, '#101a3a', '#5b6cff');
    const lines = ['♪ Dansa i natt ♪', 'under stjärnorna', 'hela vägen hem ♫'], off = Math.floor(t / 2.2) % 3;
    for (let i = 0; i < 2; i++) textB(c, 1.95, 66 - i * 12, lines[(off + i) % 3], i ? '#9fb0ff' : '#f6d04d', 6.5);
  } else if (T.k === 'liveband') { wallB(c, 1.05, 2.85, 46, 74, '#3a1020', '#f6d04d'); textB(c, 1.95, 60, '🦋 NATTFJÄRILARNA', '#f6d04d', 6.5); }
  else if (T.k === 'akustisk') { for (let i = 0; i < 9; i++) { const [lx, ly] = iso(1.1 + i * .22, 0, 70 + Math.sin(i * 1.2) * 4); c.beginPath(); c.arc(lx, ly, 2.2, 0, 7); c.fillStyle = `rgba(255,220,140,${.6 + Math.sin(t * 3 + i) * .3})`; c.fill(); } }
  // bakre baren: belyst flaskhylla
  const gl = c.createLinearGradient(...iso(3.4, 0, 50), ...iso(3.4, 0, 100)); gl.addColorStop(0, sx(hue, 35, 70)); gl.addColorStop(1, '#1d1530');
  wallB(c, 3.4, 5.15, 48, 100, gl);
  for (const z of [60, 78]) { drawBox(c, 3.45, 0, z - 2, 5.1, .18, z, '#4a3a2a'); for (let i = 0; i < 9; i++) { const [bx, by] = iso(3.55 + i * .17, .1, z); const col = ['#5fbf6f', '#e2553f', '#f6d04d', '#3fa7d6', '#a05bd6', '#f4f1ea'][(i + z) % 6]; c.fillStyle = col; c.fillRect(bx - 1.8, by - 11, 3.6, 11); c.fillRect(bx - .8, by - 15, 1.6, 4); } }
  // fotobås i hörnet
  const flash = R.time - lkFlash < .25;
  items.push({ k: 6.2, d: () => {
    drawBox(c, 5.25, 0, 0, 5.95, 1.0, 82, '#e2553f', { top: '#b33a2a' });
    poly(c, [iso(5.3, 1.0, 6), iso(5.9, 1.0, 6), iso(5.9, 1.0, 66), iso(5.3, 1.0, 66)], flash ? '#fff' : '#3a1020');
    for (let i = 0; i < 5; i++) { const a = iso(5.33 + i * .13, 1.0, 66), b = iso(5.33 + i * .13, 1.0, 8); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    const [fx, fy] = iso(5.6, 1.0, 75); c.fillStyle = '#fff'; c.font = '800 7px sans-serif'; c.textAlign = 'center'; c.fillText('📸 FOTO', fx, fy);
  } });
  // bardisk med LED-list och barstolar
  items.push({ k: 4.4, d: () => {
    drawBox(c, 3.4, .5, 0, 5.15, 1.0, 32, '#2e1f4a', { top: '#6b4a8e' });
    const a = iso(3.4, 1.0, 27), b = iso(5.15, 1.0, 27); c.save(); c.shadowColor = T.col; c.shadowBlur = 8; c.strokeStyle = sx(hue + t * 40, 65); c.lineWidth = 2.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.restore();
    for (const [gx, e] of [[3.7, '🍸'], [4.5, '🍹'], [4.95, '🧃']]) emo(c, gx, .75, 34, e, 9);
  } });
  for (const bx of [3.75, 4.75]) items.push({ k: bx + 1.3, d: () => { drawBox(c, bx - .04, 1.31, 0, bx + .04, 1.39, 20, '#9aa3b2'); ellTop(c, bx, 1.35, 21, .17, '#e2553f'); } });
  // DJ-bås med skivspelare och högtalare
  items.push({ k: 3.4, d: () => {
    drawBox(c, .55, 1.6, 0, 1.15, 3.4, 38, '#1d1530', { top: '#2e2e36' });
    for (let i = 0; i < 6; i++) { const [lx, ly] = iso(1.15, 1.8 + i * .28, 22); c.beginPath(); c.arc(lx, ly, 2.4, 0, 7); c.fillStyle = (i + Math.floor(t * 6)) % 3 ? sx(hue + i * 40, 60) : '#3a2a5e'; c.fill(); }
    for (const ty of [2.0, 3.0]) { const [px, py] = iso(.85, ty, 38); c.save(); c.translate(px, py); c.scale(1, .5); c.beginPath(); c.arc(0, 0, 10, 0, 7); c.fillStyle = '#111'; c.fill(); c.strokeStyle = '#555'; c.lineWidth = 1; c.stroke(); c.rotate(t * 5); c.fillStyle = sx(hue, 60); c.fillRect(-1.5, -7, 3, 5); c.restore(); }
    textL(c, 2.5, 14, 'DJ', '#fff', 9, '900');
  } });
  for (const sy0 of [1.0, 3.75]) items.push({ k: sy0 + .5, d: () => {
    drawBox(c, 0, sy0, 0, .55, sy0 + .5, 72, '#15101f', { top: '#2a2040' });
    for (const [z, r] of [[20, 9], [50, 6]]) { const [cx, cy] = iso(.55, sy0 + .25, z); c.beginPath(); c.ellipse(cx, cy, r * (1 + beat * .15), r * 1.1 * (1 + beat * .15), 0, 0, 7); c.fillStyle = '#2e2e36'; c.fill(); c.strokeStyle = '#555'; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.arc(cx, cy, r * .35, 0, 7); c.fillStyle = '#111'; c.fill(); }
  } });
  // scen
  items.push({ k: 1.2, d: () => {
    drawBox(c, .9, 0, 0, 3.0, 1.1, 10, '#3a2a5e', { top: '#4a3a70' });
    for (let i = 0; i < 6; i++) { const [lx, ly] = iso(1 + i * .38, 1.1, 5); c.beginPath(); c.arc(lx, ly, 1.6, 0, 7); c.fillStyle = (i + Math.floor(t * 3)) % 2 ? '#fff3b0' : '#6b5a90'; c.fill(); }
    if (T.k === 'liveband' && (hourOf() >= 21 || hourOf() < 1)) { // trumset
      const [dx, dy] = iso(1.35, .35, 10); c.beginPath(); c.ellipse(dx, dy - 8, 9, 7, 0, 0, 7); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.ellipse(dx + 12, dy - 20, 7, 2.5, 0, 0, 7); c.fillStyle = '#f6d04d'; c.fill(); c.stroke();
    }
  } });
  // lounge vid vänstra väggen
  items.push({ k: 5.3, d: () => {
    drawBox(c, 0, 4.4, 0, .9, 5.9, 14, '#7a2e5e', { top: '#9a3e78' }); drawBox(c, 0, 4.4, 14, .25, 5.9, 34, '#6a2652');
    drawBox(c, 0, 4.25, 0, .9, 4.4, 22, '#6a2652'); drawBox(c, 0, 5.9, 0, .9, 6, 22, '#6a2652');
  } });
  items.push({ k: 6.5, d: () => { roundTable(c, 1.45, 5.15, 18, '#2a2040', '#9aa3b2'); const [lx, ly] = iso(1.45, 5.15, 24); c.beginPath(); c.arc(lx, ly, 2.5, 0, 7); c.fillStyle = `rgba(255,210,120,${.7 + Math.sin(t * 9) * .2})`; c.fill(); } });
  // figurer: personal och band
  const busyDJ = V.act === 'dj_set';
  if (!busyDJ) items.push({ fig: STAFF.dj(), f: { x: .28, y: 2.5, anim: Math.sin(t * .4) > -.3 ? 'use' : 'dance', dir: [1, .15] } });
  items.push({ fig: STAFF.bartender(), f: { x: 4.25, y: .22, anim: Math.sin(t * .5) > 0 ? 'use' : 'talk', dir: [.6, 1] }, k: .5 });
  if (T.k === 'liveband' && (hourOf() >= 21 || hourOf() < 1)) { items.push({ fig: STAFF.trummis(), f: { x: 1.3, y: .25, anim: 'drum', z: 10, dir: [1, 1] }, k: 1.0 }); items.push({ fig: STAFF.gitarr(), f: { x: 2.55, y: .65, anim: 'guitar', z: 10, dir: [1, 1] }, k: 1.25 }); }
  else if (T.k === 'akustisk' && hourOf() >= 19) items.push({ fig: STAFF.gitarr(), f: { x: 2.0, y: .55, anim: 'guitar', z: 10, dir: [1, 1] }, k: 1.25 });
  else if (karaokeKvall() && V.act !== 'karaoke' && Math.sin(t * .15) > .2) items.push({ fig: STAFF.sangare(), f: { x: 2.1, y: .6, anim: 'sing', z: 10, dir: [1, 1] }, k: 1.25 });
  else if (V.act !== 'karaoke') items.push({ k: 1.3, d: () => micStand(c, 2.2, .55, 10) });
  // ljuspooler på golvet
  items.push({ k: -1, d: () => { for (let i = 0; i < 4; i++) glowSpot(c, 3 + Math.cos(t * .9 + i * 1.6) * 1.4, 3.3 + Math.sin(t * 1.1 + i * 1.6) * 1.2, 0, 42, sx(hue + i * 70, 60), .3); } });
  return {
    after: () => {
      // discokula och ljuskäglor
      const [dx, dy] = iso(3, 3, 155); c.strokeStyle = '#888'; c.lineWidth = 1; c.beginPath(); c.moveTo(dx, dy - 13); c.lineTo(dx, dy - 60); c.stroke();
      const g = c.createRadialGradient(dx - 4, dy - 4, 2, dx, dy, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, '#8a8aa6'); c.beginPath(); c.arc(dx, dy, 13, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
      for (let i = 0; i < 10; i++) { const a = t * 2 + i * .63; c.fillStyle = `rgba(255,255,255,${.5 + Math.sin(t * 7 + i) * .4})`; c.fillRect(dx + Math.cos(a) * 8 - 1.5, dy + Math.sin(a) * 8 - 1.5, 3, 3); }
      c.save(); c.beginPath(); [iso(0, 0, 160), iso(6, 0, 160), iso(6, 0, 0), iso(6, 6, 0), iso(0, 6, 0), iso(0, 0, 0)].forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.clip(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .09 + beat * .05;
      for (let i = 0; i < 5; i++) { const a = t * .8 + i * 1.25; c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + Math.cos(a) * 170 - 22, dy + 210); c.lineTo(dx + Math.cos(a) * 170 + 22, dy + 210); c.closePath(); c.fillStyle = sx(hue + i * 72, 60); c.fill(); }
      c.restore();
      // dis
      c.save(); c.globalAlpha = .06; for (let i = 0; i < 3; i++) { const [hx, hy] = iso(2 + i * 1.5 + Math.sin(t * .2 + i) * .5, 3, 50); c.beginPath(); c.ellipse(hx, hy, 90, 30, 0, 0, 7); c.fillStyle = '#c9b8ff'; c.fill(); } c.restore();
      if (V.act === 'dj_set' || V.act === 'karaoke') { if (Math.random() < .08) lkParts.push({ kind: 'note', x: V.act === 'dj_set' ? .6 : 2.1, y: V.act === 'dj_set' ? 2.5 : .6, z: 70, vz: 22, t0: R.time, life: 1.6, e: pick(['♪', '♫', '♬']) }); }
    }
  };
}

// ---- KAFÉ KANEL ------------------------------------------------------------------------------------------
const KT = [[2.0, 2.5], [3.9, 3.0], [2.5, 4.7]]; // borden
const KA = {
  table: ['fika', 'lunch', 'dagens', 'latte', 'choklad', 'tidning', 'laptop', 'bradspel', 'lyssna_poesi'],
  spots: { poesi: [1.6, .45, 'sing', [1, 1], 6], bakkurs: [3.55, 1.35, 'cook', [.2, -1]], barista: [4.9, 1.4, 'talk', [.1, -1]], vila: [.6, 5.0, 'talk', [1, 0], 0, 1], toa: [5.6, 4.2, 'walk', [1, 0]] }
};
function kafeScene(c, V, t, items, me) {
  const ss = seasonOf()[0], dark = darkness(), D = kafeDagens();
  // väggar: tapet med ränder, träpanel nedtill
  wallB(c, 0, 6, 0, 110, '#f4e1c1'); wallL(c, 0, 6, 0, 110, '#ead3ae');
  for (let i = 0; i < 24; i++) { wallB(c, i * .25 + .02, i * .25 + .1, 38, 110, 'rgba(226,85,63,.08)', null); wallL(c, i * .25 + .02, i * .25 + .1, 38, 110, 'rgba(226,85,63,.08)', null); }
  wallB(c, 0, 6, 0, 36, '#a86a45'); wallL(c, 0, 6, 0, 36, '#9a5f3c');
  for (let i = 0; i < 12; i++) { wallB(c, i * .5 + .06, i * .5 + .44, 5, 31, 'rgba(255,255,255,.07)'); wallL(c, i * .5 + .06, i * .5 + .44, 5, 31, 'rgba(255,255,255,.06)'); }
  wallB(c, 0, 6, 36, 39, '#7a4a30', null); wallL(c, 0, 6, 36, 39, '#6e4229', null);
  // trägolv i plank
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { poly(c, tilePts(x, y), shade(x % 2 ? '#c99a6b' : '#bd8d5e', (hash(x, y) - .5) * .08), 'rgba(90,50,20,.18)', .6); const a = iso(x + .5, y, 0), b = iso(x + .5, y + 1, 0); c.strokeStyle = 'rgba(90,50,20,.12)'; c.lineWidth = .8; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  // matta under borden
  poly(c, [iso(1.3, 2.0, .5), iso(4.7, 2.0, .5), iso(4.7, 5.5, .5), iso(1.3, 5.5, .5)], 'rgba(176,64,64,.35)', 'rgba(120,40,40,.4)', 1);
  poly(c, [iso(1.5, 2.2, .6), iso(4.5, 2.2, .6), iso(4.5, 5.3, .6), iso(1.5, 5.3, .6)], 'rgba(0,0,0,0)', 'rgba(255,230,180,.35)', 1.5);
  // svarta tavlan med meny
  wallB(c, 3.1, 5.6, 52, 96, '#2b2f2c', '#7a4a30');
  textB(c, 4.35, 91, 'MENY', '#fff', 8, '900');
  const rows = [['Kaffe', '30'], ['Latte', '35'], ['Choklad', '30'], ['Lunch', '95']];
  rows.forEach(([n, p], i) => { textB(c, 3.7, 83 - i * 6.2, n, '#e9e4d8', 5, '700'); textB(c, 5.15, 83 - i * 6.2, p + ' kr', '#e9e4d8', 5, '700'); });
  textB(c, 4.35, 58, `★ ${D.n} 25 kr`, '#f6d04d', 4.8, '800');
  // hylla med burkar och koppar
  drawBox(c, 1.0, 0, 64, 2.7, .25, 66, '#7a4a30');
  for (let i = 0; i < 7; i++) { const [jx, jy] = iso(1.15 + i * .22, .12, 66); c.fillStyle = ['#f4f1ea', '#e2553f', '#f4f1ea', '#5fbf6f', '#f4f1ea', '#3fa7d6', '#f2a541'][i]; c.beginPath(); c.roundRect(jx - 3, jy - (i % 2 ? 7 : 10), 6, i % 2 ? 7 : 10, 1.5); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .8; c.stroke(); }
  // affisch för poesikvällen
  wallB(c, 1.15, 2.45, 42, 60, '#fff6dd', '#7a4a30'); textB(c, 1.8, 55, 'POESIKVÄLL', '#8a4a3b', 5, '900'); textB(c, 1.8, 48, 'tors 18–21', '#8a4a3b', 4.5, '700');
  // fönster på vänsterväggen
  const sky = skyColor();
  wallL(c, 2.5, 4.1, 44, 92, sky, '#7a4a30');
  if (G.weather === 'sno' || ss === 'vinter') { for (let i = 0; i < 8; i++) { const [fx, fy] = iso(0, 2.6 + ((i * .37 + t * .1) % 1.4), 90 - ((i * 13 + t * 14) % 44)); c.fillStyle = '#fff'; c.beginPath(); c.arc(fx, fy, 1.4, 0, 7); c.fill(); } }
  else if (G.weather === 'regn') { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; for (let i = 0; i < 8; i++) { const [fx, fy] = iso(0, 2.6 + i * .18, 88 - ((i * 17 + t * 60) % 40)); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy + 5); c.stroke(); } }
  else { const [tx, ty] = iso(0, 3.5, 58); c.beginPath(); c.arc(tx, ty, 9, 0, 7); c.fillStyle = dark > .3 ? '#2a3a2a' : '#5fbf6f'; c.fill(); }
  for (const yy of [3.3]) { const a = iso(0, yy, 44), b = iso(0, yy, 92); c.strokeStyle = '#7a4a30'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  { const a = iso(0, 2.5, 68), b = iso(0, 4.1, 68); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  drawBox(c, 0, 2.45, 42, .28, 4.15, 44, '#f4f1ea');
  // gardiner
  for (const [y0, y1] of [[2.35, 2.65], [3.95, 4.25]]) wallL(c, y0, y1, 50, 96, '#e2553f', 'rgba(0,0,0,.2)');
  // bokhylla
  items.push({ k: 1.4, d: () => {
    drawBox(c, 0, .35, 0, .45, 2.05, 86, '#7a4a30', { top: '#8a5a3a' });
    for (let j = 0; j < 4; j++) { drawBox(c, .4, .38, 6 + j * 20, .46, 2.02, 8 + j * 20, '#5a3420'); for (let b = 0; b < 7; b++) { const [bx, by] = iso(.45, .5 + b * .22, 8 + j * 20); c.fillStyle = ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6', '#f4f1ea'][(b + j * 2) % 6]; c.fillRect(bx - 2, by - (12 + (b % 3) * 2), 4.5, 12 + (b % 3) * 2); } }
  } });
  // poesiscen
  items.push({ k: 1.6, d: () => {
    drawBox(c, .7, 0, 0, 2.5, .9, 6, '#7a4a30', { top: '#a06a45' });
    if (V.act !== 'poesi' && !(poesiNu())) micStand(c, 1.6, .5, 6);
    if (poesiNu()) glowSpot(c, 1.6, .5, 6, 34, '#ffe9a8', .5);
  } });
  // disk med glasmonter och espressomaskin
  items.push({ k: 4.6, d: () => {
    drawBox(c, 2.9, 0, 0, 5.9, .9, 32, '#8a4a3b', { top: '#e9d3b0' });
    for (let i = 0; i < 6; i++) { const a = iso(2.95 + i * .5, .9, 4), b = iso(2.95 + i * .5, .9, 28); c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    // glasmonter
    drawBox(c, 3.0, .15, 32, 4.35, .85, 33, '#d9d9e6');
    const pastries = ['🥐', '🍰', '🧁', D.e, '🍪', '🥧'];
    pastries.forEach((e, i) => emo(c, 3.15 + (i % 3) * .45, .35 + Math.floor(i / 3) * .3, 34, e, 9));
    poly(c, [iso(3.0, .85, 33), iso(4.35, .85, 33), iso(4.35, .85, 50), iso(3.0, .85, 50)], 'rgba(200,230,255,.28)', 'rgba(120,150,180,.6)', 1);
    poly(c, [iso(3.0, .15, 50), iso(4.35, .15, 50), iso(4.35, .85, 50), iso(3.0, .85, 50)], 'rgba(200,230,255,.22)', 'rgba(120,150,180,.6)', 1);
    // kassa
    drawBox(c, 4.45, .25, 32, 4.8, .6, 42, '#3b3b48', { top: '#5b5b68' });
    // espressomaskin
    drawBox(c, 5.0, .12, 32, 5.7, .62, 52, '#c0c6d0', { top: '#e2553f' });
    for (const gx of [5.2, 5.5]) { drawBox(c, gx - .04, .6, 38, gx + .04, .68, 44, '#2e2e36'); }
    for (let i = 0; i < 4; i++) { const ph = (t * .6 + i * .25) % 1, [sx, sy] = iso(5.35, .4, 54 + ph * 30); c.beginPath(); c.arc(sx + Math.sin(ph * 6 + i) * 3, sy, 3 + ph * 5, 0, 7); c.fillStyle = `rgba(255,255,255,${.5 * (1 - ph)})`; c.fill(); }
    if (V.act === 'bakkurs') { emo(c, 3.6, .55, 34, '🥣', 12); emo(c, 4.0, .6, 34, '🧈', 8); }
  } });
  // bord och stolar
  const myAt = KA.table.includes(V.act) || (V.act && V.act.startsWith('soc:'));
  KT.forEach(([tx, ty], i) => {
    const cl = '#5a3a2a';
    items.push({ k: tx + ty - .7, d: () => chair(c, tx - .65, ty, cl, [1, 0]) });
    items.push({ k: tx + ty + .6, d: () => chair(c, tx + .65, ty, cl, [-1, 0]) });
    items.push({ k: tx + ty, d: () => {
      roundTable(c, tx, ty, 20, '#f4f1ea', '#5a3a2a');
      if (i === 1 && myAt) {
        const e = { laptop: '💻', bradspel: '♟️', tidning: '📰', lunch: '🥗', dagens: D.e, choklad: '🍫', latte: '☕' }[V.act] || '☕';
        if (V.act === 'bradspel') { poly(c, [iso(tx - .25, ty - .25, 21), iso(tx + .25, ty - .25, 21), iso(tx + .25, ty + .25, 21), iso(tx - .25, ty + .25, 21)], '#f4f1ea'); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) poly(c, [iso(tx - .25 + a * .125, ty - .25 + b * .125, 21), iso(tx - .125 + a * .125, ty - .25 + b * .125, 21), iso(tx - .125 + a * .125, ty - .125 + b * .125, 21), iso(tx - .25 + a * .125, ty - .125 + b * .125, 21)], '#3b3b48', null); emo(c, tx - .1, ty, 24, '♟', 9); emo(c, tx + .12, ty - .05, 24, '♞', 9); }
        else emo(c, tx, ty, 23, e, 12);
      } else emo(c, tx + .1, ty, 23, i === 2 ? '🍰' : '☕', 9);
      // lampa ovanför
      const [lx, ly] = iso(tx, ty, 100), [tx2, ty2] = iso(tx, ty, 150); c.strokeStyle = '#3b3b48'; c.lineWidth = 1; c.beginPath(); c.moveTo(lx, ly); c.lineTo(tx2, ty2); c.stroke();
      c.beginPath(); c.moveTo(lx - 9, ly + 6); c.lineTo(lx - 4, ly - 2); c.lineTo(lx + 4, ly - 2); c.lineTo(lx + 9, ly + 6); c.closePath(); c.fillStyle = '#2f8f83'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
      c.beginPath(); c.arc(lx, ly + 6, 3, 0, 7); c.fillStyle = '#fff3b0'; c.fill();
      glowSpot(c, tx, ty, 21, 30, '#ffe3a0', .25 + dark * .4);
    } });
  });
  // fåtölj och litet bord
  items.push({ k: 5.4, d: () => {
    drawBox(c, .1, 4.55, 0, .95, 5.45, 16, '#2f8f83', { top: '#3fa79a' }); drawBox(c, .05, 4.55, 16, .3, 5.45, 40, '#287a70');
    drawBox(c, .1, 4.45, 0, .95, 4.6, 26, '#287a70'); drawBox(c, .1, 5.4, 0, .95, 5.55, 26, '#287a70');
  } });
  items.push({ k: 6.6, d: () => { roundTable(c, 1.55, 5.1, 16, '#a06a45'); emo(c, 1.55, 5.1, 18, '📚', 9); } });
  // växter
  items.push({ k: 11, d: () => plant(c, 5.5, 5.5, 1.2) });
  items.push({ k: 3.1, d: () => plant(c, .4, 2.3, .8, '#f4f1ea') });
  // personal och artister
  items.push({ fig: STAFF.barista(), f: bakkursNu() ? { x: 3.6, y: .3, anim: 'cook', dir: [.4, 1] } : { x: 4.75, y: .35, anim: V.act === 'barista' ? 'talk' : Math.sin(t * .6) > -.2 ? 'cook' : 'talk', dir: [.4, 1] }, k: .5 });
  if (poesiNu() && V.act !== 'poesi') items.push({ fig: STAFF.poet(), f: { x: 1.6, y: .45, z: 6, anim: 'sing', dir: [1, 1] }, k: 1.7 });
  return { after: () => { if (V.act === 'poesi' && Math.random() < .04) lkParts.push({ kind: 'heart', x: 1.6 + Math.random(), y: 1.5 + Math.random(), z: 40, vz: 18, t0: R.time, life: 1.8, e: '👏' }); } };
}

// ---- GYMMET PULS -----------------------------------------------------------------------------------------
const GY = {
  tread: [.6, 1.6, 2.6],
  cls: [[1.5, 2.4], [2.7, 2.3], [3.8, 2.25], [1.3, 3.5], [2.4, 3.4], [3.5, 3.4]],
  spots: { trana: [5.0, 2.45, 'lift', [1, 1]], vikter: [5.0, 2.45, 'lift', [1, 1]], pt: [5.0, 2.45, 'lift', [1, 1]], lopband: [2.05, 1.15, 'walk', [0, -1], 8],
    boxsack: [3.85, 1.2, 'box', [1, -.15]], rodd: [4.85, 4.18, 'bike', [1, 0], 0, 1], stretcha: [1.3, 3.5, 'yoga', [1, 1]], shake: [5.35, 1.05, 'eat', [1, 1]],
    bastu: [.65, .95, 'use', [-1, 0]], dusch_gym: [.65, 5.0, 'use', [-1, 0]], vila: [.95, 4.7, 'talk', [1, 0], 0, 1], toa: [.65, 5.0, 'walk', [-1, 0]] }
};
function gymScene(c, V, t, items, me) {
  const pass = gymPassNu(), P = pass && GYM_PASS[pass];
  // väggar: ljusgrå med röd list, spegelvägg
  wallB(c, 0, 6, 0, 110, '#d4d8e0'); wallL(c, 0, 6, 0, 110, '#c6cbd5');
  wallB(c, 0, 6, 100, 106, '#e2553f', null); wallL(c, 0, 6, 100, 106, '#c94a36', null);
  wallB(c, 0, 6, 0, 8, '#3b3b48', null); wallL(c, 0, 6, 0, 8, '#33333f', null);
  const mg = c.createLinearGradient(...iso(.6, 0, 96), ...iso(4.6, 0, 14)); mg.addColorStop(0, '#eaf6ff'); mg.addColorStop(.5, '#b9d6ec'); mg.addColorStop(1, '#d9ecfa');
  const mirror = [iso(.6, 0, 14), iso(4.6, 0, 14), iso(4.6, 0, 96), iso(.6, 0, 96)];
  poly(c, mirror, mg, '#8d939e', 2);
  c.save(); c.beginPath(); mirror.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 6; for (const x0 of [1.2, 2.9]) { const a = iso(x0, 0, 20), b = iso(x0 + .7, 0, 96); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  c.restore();
  textB(c, 5.3, 92, 'PULS', '#e2553f', 14, '900');
  // klocka
  { const [kx, ky] = iso(5.3, 0, 70); c.save(); c.translate(kx, ky); c.transform(1, .5, 0, 1, 0, 0); c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke(); const h = hourOf(), m = (h % 1) * 60; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(h / 12 * 6.283) * 5, -Math.cos(h / 12 * 6.283) * 5); c.moveTo(0, 0); c.lineTo(Math.sin(m / 60 * 6.283) * 7.5, -Math.cos(m / 60 * 6.283) * 7.5); c.stroke(); c.restore(); }
  // bastudörr och schema på vänsterväggen
  wallL(c, .45, 1.35, 0, 70, '#b5844f', '#7a4a30'); wallL(c, .65, 1.15, 40, 62, '#ffb36b', '#7a4a30'); textL(c, .9, 76, 'BASTU', '#7a4a30', 7, '900');
  if (V.act === 'bastu') for (let i = 0; i < 3; i++) { const ph = (t * .5 + i * .33) % 1, [px, py] = iso(.2, .9, 50 + ph * 40); c.beginPath(); c.arc(px + ph * 10, py, 4 + ph * 6, 0, 7); c.fillStyle = `rgba(255,255,255,${.45 * (1 - ph)})`; c.fill(); }
  wallL(c, 1.6, 2.7, 46, 92, '#fff', '#3b3b48'); textL(c, 2.15, 86, 'PASS IDAG', '#e2553f', 5.5, '900');
  const today = gymPassIdag(); (today.length ? today : [[0, 0, null]]).slice(0, 3).forEach((p, i) => textL(c, 2.15, 77 - i * 8, p[2] ? `${String(p[1]).padStart(2, '0')} ${GYM_PASS[p[2]].n}` : 'Inga pass', p[2] === pass ? '#e2553f' : '#3b3b48', 5, '800'));
  textL(c, 4.1, 96, 'OMKLÄDNING', '#3b3b48', 5.5, '900');
  // golv: gummi, grönt passgolv
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const zone = x >= 1 && x <= 3 && y >= 2 && y <= 3; poly(c, tilePts(x, y), shade(zone ? (P ? shade(P.col, -.25) : '#4f6a64') : '#4a505c', (hash(x, y) - .5) * .06), 'rgba(0,0,0,.25)', .8); }
  for (let i = 0; i < 40; i++) { const [fx, fy] = iso(hash(i, 3) * 6, hash(3, i) * 6, .2); c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(fx, fy, 1.5, 1); }
  // löpband framför spegeln
  GY.tread.forEach((tx, i) => items.push({ k: tx + .9, d: () => {
    drawBox(c, tx, .45, 0, tx + .9, 1.6, 8, '#2e2e36', { top: '#3b3b48' });
    for (let j = 0; j < 5; j++) { const yy = .55 + ((j * .22 + t * .8) % 1.0); const a = iso(tx + .12, yy, 8.2), b = iso(tx + .78, yy, 8.2); c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    for (const px of [tx + .05, tx + .8]) drawBox(c, px, .45, 8, px + .05, .55, 44, '#9aa3b2');
    drawBox(c, tx, .38, 42, tx + .9, .62, 48, '#2e2e36', { top: '#3b3b48' }); const [dx, dy] = iso(tx + .45, .62, 45); c.fillStyle = '#5fe08a'; c.fillRect(dx - 5, dy - 2, 10, 3);
  } }));
  // vattenautomat
  items.push({ k: 5.7, d: () => { drawBox(c, 5.15, .1, 0, 5.65, .55, 40, '#e8eef5', { top: '#d4dae3' }); drawBox(c, 5.25, .18, 40, 5.55, .48, 60, 'rgba(120,190,255,.75)', { top: '#9fd0ff' }); drawBox(c, 5.3, .55, 24, 5.4, .62, 28, '#3fa7d6'); } });
  // hantelställ
  items.push({ k: 3.6, d: () => {
    drawBox(c, 0, 2.85, 0, .6, 4.25, 22, '#2e2e36', { top: '#3b3b48' });
    for (let i = 0; i < 6; i++) { const yy = 2.98 + i * .21; drawBox(c, .12, yy, 22, .48, yy + .08, 25, '#9aa3b2'); for (const xx of [.1, .44]) drawBox(c, xx, yy - .03, 21, xx + .06, yy + .11, 28, ['#e2553f', '#3fa7d6', '#3b3b48'][i % 3]); }
  } });
  // skåp vid omklädningen och bänk
  items.push({ k: 5.1, d: () => { for (let i = 0; i < 3; i++) { const y0 = 4.5 + i * .47; drawBox(c, 0, y0, 0, .45, y0 + .45, 82, ['#3fa7d6', '#5fbf6f', '#f2a541'][i], { top: '#9aa3b2' }); for (let v = 0; v < 3; v++) { const a = iso(.45, y0 + .12, 70 - v * 4), b = iso(.45, y0 + .33, 70 - v * 4); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } } } });
  items.push({ k: 6.0, d: () => { drawBox(c, .75, 4.4, 0, 1.15, 5.8, 14, '#8a5a3a', { top: '#b5844f' }); emo(c, .95, 5.5, 16, '🧴', 8); } });
  // lyftplattform med skivstång i ställ
  items.push({ k: 7.3, d: () => {
    drawBox(c, 4.4, 1.9, 0, 5.6, 3.0, 3, '#7a5a3a', { top: '#a07a52' });
    if (!['trana', 'vikter', 'pt'].includes(V.act)) { for (const yy of [2.0, 2.9]) drawBox(c, 5.45, yy - .04, 3, 5.52, yy + .04, 44, '#9aa3b2'); drawBox(c, 5.48, 1.85, 40, 5.5, 3.05, 42, '#5b5b68'); for (const yy of [1.95, 2.95]) drawBox(c, 5.42, yy - .05, 32, 5.56, yy + .05, 50, '#2e2e36'); }
    drawBox(c, 5.7, 2.2, 0, 5.95, 2.7, 26, '#3b3b48'); for (let i = 0; i < 3; i++) drawBox(c, 5.72, 2.25 + i * .14, 26, 5.93, 2.33 + i * .14, 36 - i * 3, '#2e2e36');
  } });
  // roddmaskin
  items.push({ k: 8.9, d: () => { drawBox(c, 4.3, 4.1, 0, 5.9, 4.26, 5, '#9aa3b2'); drawBox(c, 5.6, 3.98, 0, 5.95, 4.38, 18, '#2e2e36', { top: '#3b3b48' }); const sx0 = V.act === 'rodd' ? 4.85 + Math.sin(t * 3) * .15 : 4.85; drawBox(c, sx0 - .15, 4.03, 5, sx0 + .15, 4.33, 9, '#e2553f'); } });
  // boxsäck
  items.push({ k: 5.4, d: () => {
    const hit = V.act === 'boxsack' ? Math.max(0, Math.sin(t * 9)) * .06 : 0, sw = Math.sin(t * 1.3) * .02 + hit;
    const top = iso(4.45, 1.0, 140), bt = iso(4.45 + sw, 1.0 - sw, 92); c.strokeStyle = '#555'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(bt[0], bt[1]); c.stroke();
    const [bx, by] = iso(4.45 + sw * 1.4, 1.0 - sw * 1.4, 64); c.beginPath(); c.roundRect(bx - 9, by - 28, 18, 50, 7); c.fillStyle = '#c0392b'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke(); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(bx - 9, by - 18, 18, 3); c.fillRect(bx - 9, by + 10, 18, 3);
    ellTop(c, 4.45, 1.0, 0, .22, 'rgba(0,0,0,.18)', null);
  } });
  // passutrustning: mattor eller cyklar
  GY.cls.forEach(([x, y], i) => {
    if (pass === 'spinning') {
      items.push({ k: x + y - .05, d: () => { drawBox(c, x - .3, y - .3, 0, x + .38, y + .38, 3, '#2e2e36'); drawBox(c, x - .06, y - .06, 3, x + .02, y + .02, 20, '#9aa3b2'); } });
      items.push({ k: x + y + .3, d: () => { const [wx, wy] = iso(x + .3, y + .3, 12); c.beginPath(); c.arc(wx, wy, 8, 0, 7); c.fillStyle = '#3b3b48'; c.fill(); c.strokeStyle = '#e2553f'; c.lineWidth = 2; c.stroke(); c.save(); c.translate(wx, wy); c.rotate(t * 8); c.fillStyle = '#9aa3b2'; c.fillRect(-1, -6, 2, 12); c.restore(); drawBox(c, x + .27, y + .27, 3, x + .33, y + .33, 34, '#9aa3b2'); const a = iso(x + .3, y + .12, 36), b = iso(x + .12, y + .3, 36); c.strokeStyle = '#2e2e36'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } });
    } else if (pass || i >= 3) items.push({ k: -0.5, d: () => poly(c, [iso(x - .3, y - .55, .4), iso(x + .3, y - .55, .4), iso(x + .3, y + .55, .4), iso(x - .3, y + .55, .4)], ['#a05bd6', '#5fbf6f', '#3fa7d6', '#ff7eb6', '#f2a541', '#2f8f83'][i], 'rgba(0,0,0,.3)', 1) });
  });
  // personal: instruktör under pass, annars tränare vid lyften
  if (P) { items.push({ k: 7.6, d: () => drawBox(c, 2.7, 4.75, 0, 3.3, 5.25, 6, '#e2553f', { top: '#3b3b48' }) }); items.push({ fig: STAFF.instr(), f: { x: 3.0, y: 5.0, z: 6, anim: P.anim === 'bike' ? 'dance' : P.anim, dir: [-1, -1] }, k: 8.05 }); }
  if (V.act === 'pt') items.push({ fig: STAFF.tranare(), f: { x: 4.3, y: 2.9, anim: 'talk', dir: [1, -.6] } });
  else if (!P) items.push({ fig: STAFF.tranare(), f: { x: 5.25, y: 3.5, anim: Math.sin(t * .3) > 0 ? 'talk' : 'wave', dir: [-1, .3] } });
  return { mirror, after: () => { } };
}

// ---- NPC-placering ---------------------------------------------------------------------------------------
function lkMySpot(pk, V, D, s0) {
  const id = V.act;
  const A = (a, def) => ({ x: a[0], y: a[1], anim: a[2] || def, dir: a[3] || [1, 1], z: a[4] || 0, sit: !!a[5] });
  if (V.leaving) return { x: 3, y: 3.2, anim: 'walk', dir: [1, 1] };
  if (pk === 'klubb') { const a = id && KL.spots[id]; if (a) return A(a); return { x: 3, y: 3.4, anim: D ? (D.anim || 'talk') : null, dir: id && id.startsWith('soc:') ? [1, .3] : [.6, .8] }; }
  if (pk === 'kafe') {
    if (!id) return { x: 3.4, y: 1.6, anim: null, dir: [.6, .8] };
    if (KA.spots[id]) return A(KA.spots[id]);
    if (KA.table.includes(id) || id.startsWith('soc:')) return { x: KT[1][0] - .65, y: KT[1][1], anim: D && D.anim && D.anim !== 'talk' ? D.anim : 'talk', dir: [1, 0], sit: true };
    return { x: 3.4, y: 1.6, anim: D ? D.anim : null, dir: [.6, .8] };
  }
  if (pk === 'gym') {
    if (id && id.startsWith('gp_')) { const [x, y] = GY.cls[4], sp = id === 'gp_spinning'; return { x, y, anim: D.anim, dir: [1, 1], sit: sp, z: sp ? 8 : 0 }; }
    if (id === 'trana' && s0 && s0.stage === 'barn') return { x: 2.4, y: 3.4, anim: 'jump', dir: [1, 1] };
    const a = id && GY.spots[id]; if (a) return A(a);
    return { x: 3, y: 2.6, anim: D ? (D.anim || 'talk') : null, dir: [.6, .8] };
  }
}
function lkNpcSpots(pk, V, ppl, my, t) {
  const out = [], tgt = V.act && V.act.startsWith('soc:') ? V.target : null;
  const far = (x, y) => Math.hypot(x - my.x, y - my.y) > .65;
  if (pk === 'klubb') {
    const calm = ['akustisk', 'lounge'].includes(klubbTema().k);
    const sp = KL.npc.filter(s => far(s[0], s[1]));
    ppl.forEach((n, i) => {
      if (n.id === tgt) { out.push({ s: n, x: my.x + .8, y: my.y + .2, anim: V.act === 'soc:dansa_med' ? 'dance' : 'talk', dir: [-1, -.2], sit: my.sit }); return; }
      const s = sp[i % sp.length]; let anim = s[2];
      if (anim === 'dance' && (calm || Math.sin(n.id + t * .2) < -.5)) anim = 'talk';
      out.push({ s: n, x: s[0], y: s[1], anim, dir: s[3] || (anim === 'dance' ? [[1, 1], [1, .3], [.3, 1]][n.id % 3] : [3 - s[0], 3.2 - s[1]]), sit: !!s[5] });
    });
  } else if (pk === 'kafe') {
    const seats = [];
    KT.forEach(([tx, ty], i) => { if (i !== 1) { seats.push([tx - .65, ty, [1, 0]], [tx + .65, ty, [-1, 0]]); } });
    seats.splice(2, 0, [KT[1][0] + .65, KT[1][1], [-1, 0]]);
    if (!my.sit || my.x > 1) seats.push([.6, 5.0, [1, 0]]);
    const stand = [[3.3, 1.5, [0, -1]], [2.4, 1.4, [.3, -1]]];
    const mineT = my.sit && Math.abs(my.x - (KT[1][0] - .65)) < .1;
    ppl.forEach((n, i) => {
      if (n.id === tgt || (mineT && V.act === 'bradspel' && i === 0)) { out.push({ s: n, x: KT[1][0] + .65, y: KT[1][1], anim: V.act === 'bradspel' ? 'use' : 'talk', dir: [-1, 0], sit: true }); return; }
      const free = seats.filter(s => far(s[0], s[1]) && !out.some(o => Math.abs(o.x - s[0]) < .1 && Math.abs(o.y - s[1]) < .1));
      const s = free[0];
      if (s) out.push({ s: n, x: s[0], y: s[1], anim: poesiNu() ? 'talk' : ['eat', 'talk', 'read', 'eat'][n.id % 4], dir: s[2], sit: true });
      else { const st = stand[i % 2]; out.push({ s: n, x: st[0] + (i > 9 ? .3 : 0), y: st[1], anim: 'talk', dir: st[2] }); }
    });
  } else if (pk === 'gym') {
    const pass = gymPassNu(), P = pass && GYM_PASS[pass];
    const eq = [[GY.tread[0] + .45, 1.15, 'walk', [0, -1], 8], [GY.tread[2] + .45, 1.15, 'walk', [0, -1], 8], [GY.tread[1] + .45, 1.15, 'walk', [0, -1], 8], [5.0, 2.45, 'lift', [1, 1]], [3.85, 1.2, 'box', [1, -.15]], [4.85, 4.18, 'bike', [1, 0], 0, 1], [.95, 3.5, 'lift', [1, 0]], [1.3, 3.5, 'yoga', [1, 1]], [2.4, 3.4, 'jump', [1, 1]], [.95, 4.9, 'talk', [1, 0], 0, 1], [3.5, 3.4, 'yoga', [1, 1]]];
    const sp0 = pass === 'spinning', cls = P ? GY.cls.filter(s => far(s[0], s[1])).map(([x, y]) => [x, y, P.anim, [1, 1], sp0 ? 8 : 0, sp0]) : [];
    const sp = [...cls, ...eq.filter(s => far(s[0], s[1]) && !(P && GY.cls.some(c => Math.hypot(c[0] - s[0], c[1] - s[1]) < .5)))];
    ppl.forEach((n, i) => {
      if (n.id === tgt) { out.push({ s: n, x: my.x + .8, y: my.y + .2, anim: 'talk', dir: [-1, -.2] }); return; }
      let s = sp[i % sp.length]; if (P && P.kids && s && s[2] === P.anim && n.stage !== 'barn') s = sp[(i + cls.length) % sp.length];
      out.push({ s: n, x: s[0], y: s[1], anim: s[2], dir: s[3], z: s[4] || 0, sit: !!s[5] });
    });
  }
  return out;
}

// ---- scenritning: ersätter de tre lokalerna, resten ritas som förut ---------------------------------------
{
  const _vd = venueDraw, SC = { klubb: klubbScene, kafe: kafeScene, gym: gymScene };
  venueDraw = function () {
    const cv = $('#v-cv'); if (!cv) return; const s = simById(venueSim); if (!s || !s.trip) return;
    const V = s.trip, pk = placeKey(V.p); if (!SC[pk]) return _vd.apply(this, arguments);
    const dpr = Math.min(2, devicePixelRatio || 1), Wd = cv.clientWidth, Hd = cv.clientHeight; if (!Wd) return;
    if (cv.width !== Math.round(Wd * dpr)) { cv.width = Math.round(Wd * dpr); cv.height = Math.round(Hd * dpr); }
    const c = cv.getContext('2d'), t = R.time, N = 6;
    const z = Math.min(Wd / (N * 2 * HW * 1.05), Hd / (N * 2 * HHt + 150));
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = c.createLinearGradient(0, 0, 0, Hd); const bgc = { klubb: ['#0d0818', '#1d1233'], kafe: ['#f7eedd', '#e9d8bd'], gym: ['#e8edf4', '#cfd6e0'] }[pk]; bg.addColorStop(0, bgc[0]); bg.addColorStop(1, bgc[1]); c.fillStyle = bg; c.fillRect(0, 0, Wd, Hd);
    c.setTransform(dpr * z, 0, 0, dpr * z, dpr * Wd / 2, dpr * (Hd / 2 - (N * HHt) * z + 40 * z));
    c.lineJoin = 'round'; c.lineCap = 'round';
    const D = V.act ? (V.act.startsWith('soc:') ? CSOC[V.act.slice(4)] : CACTS[V.act]) : null;
    lkPk = pk; const items = [], my = lkMySpot(pk, V, D, s);
    const res = SC[pk](c, V, t, items, my) || {};
    const ppl = V.ppl.map(npcById).filter(Boolean);
    for (const f of lkNpcSpots(pk, V, ppl, my, t)) items.push({ fig: f.s, f });
    items.push({ fig: s, f: my, me: 1 });
    for (const it of items) if (it.k == null) it.k = it.f.x + it.f.y + .01;
    items.sort((a, b) => a.k - b.k);
    // spegelbild i gymmet
    if (res.mirror) {
      c.save(); c.beginPath(); res.mirror.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip(); c.globalAlpha = .3;
      for (const it of items) if (it.fig && it.f.y < 3.2) lkFig(c, it.fig, { ...it.f, y: -it.f.y, dir: [it.f.dir ? it.f.dir[0] : 1, it.f.dir ? -it.f.dir[1] : -1] }, 0, null);
      c.restore();
    }
    for (const it of items) { if (it.fig) lkFig(c, it.fig, it.f, it.me, it.me ? D : null); else it.d(); }
    if (res.after) res.after();
    lkPartsDraw(c);
    if (pk === 'klubb') { c.setTransform(dpr, 0, 0, dpr, 0, 0); const v = c.createRadialGradient(Wd / 2, Hd / 2, Hd * .3, Wd / 2, Hd / 2, Hd * .9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,5,25,.55)'); c.fillStyle = v; c.fillRect(0, 0, Wd, Hd); }
    if (pk === 'kafe' && darkness() > .2) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = `rgba(60,30,10,${darkness() * .18})`; c.fillRect(0, 0, Wd, Hd); }
  };
}

// ---- infotavla i platsfönstret ---------------------------------------------------------------------------
function lkInfo(pk) {
  if (pk === 'klubb') {
    const T = klubbTema(), d = klubbDag();
    const week = KLUBB_TEMA.map((x, i) => `<span class="${i === d ? 'on' : ''}" title="${x.n}">${LK_DAGAR[i]} ${x.e}</span>`).join('');
    const hot = T.k === 'salsa' && hourOf() >= 19 && hourOf() < 21 ? 'Salsakursen pågår nu!' : T.k === 'liveband' && (hourOf() >= 21 || hourOf() < 1) ? 'Bandet spelar nu!' : T.k === 'student' ? 'Drinkar 30 kr ikväll.' : karaokeKvall() ? 'Karaokescenen är öppen.' : '';
    return `<div class="vinfo" style="--ac:${T.col}"><b>${T.e} Ikväll: ${T.n}</b> – ${T.d}${hot ? ` <em>${hot}</em>` : ''}<div class="vweek">${week}</div></div>`;
  }
  if (pk === 'kafe') {
    const D = kafeDagens(), bits = [`<b>${D.e} Dagens bulle: ${D.n}</b> 25 kr`];
    bits.push(poesiNu() ? '<em>📜 Poesikväll pågår – våga läsa en dikt!</em>' : '📜 Poesikväll tors 18–21');
    bits.push(bakkursNu() ? '<em>🧑‍🍳 Bakkursen pågår nu!</em>' : '🧑‍🍳 Bakkurs lör–sön 10–13');
    return `<div class="vinfo" style="--ac:#c46a3b">${bits.join(' · ')}</div>`;
  }
  if (pk === 'gym') {
    const now = gymPassNu(), h = hourOf();
    const list = gymPassIdag().map(p => `<span class="${p[2] === now ? 'on' : h >= p[1] + 1 ? 'past' : ''}">${String(p[1]).padStart(2, '0')}:00 ${GYM_PASS[p[2]].e} ${GYM_PASS[p[2]].n}${GYM_PASS[p[2]].kids ? ' (barn)' : ''}</span>`).join('');
    const next = gymPassIdag().find(p => p[1] > h);
    return `<div class="vinfo" style="--ac:#e2553f"><b>🗓️ Gruppträning idag</b>${now ? ` <em>${GYM_PASS[now].n} pågår – häng på!</em>` : next ? ` · nästa pass ${String(next[1]).padStart(2, '0')}:00` : ' · inga fler pass idag'}<div class="vweek">${list || '<span>Inga pass idag</span>'}</div></div>`;
  }
  return '';
}
{
  const _vu = venueUI;
  venueUI = function () {
    _vu.apply(this, arguments);
    const s = simById(venueSim); if (!s || !s.trip) return;
    const html = lkInfo(placeKey(s.trip.p)), b = $('#v-body'); if (html && b) b.insertAdjacentHTML('afterbegin', html);
  };
}

// ---- mer liv utanför husen -------------------------------------------------------------------------------
function lkBike(c, x, y, col) {
  const a = iso(x, y - .25, 7), b = iso(x, y + .25, 7), m = iso(x, y, 13);
  c.strokeStyle = '#2e2e36'; c.lineWidth = 1.4; for (const p of [a, b]) { c.beginPath(); c.ellipse(p[0], p[1], 4.5, 6, 0, 0, 7); c.stroke(); }
  c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(m[0], m[1]); c.lineTo(b[0], b[1]); c.moveTo(m[0], m[1]); c.lineTo(m[0], m[1] - 4); c.stroke();
}
{
  const _pp = placePrims;
  placePrims = function (list) {
    _pp(list);
    // Klubben Nova: ställskylt med kvällens tema och blomlådor med ljusslingor
    { const P = PLACES.klubb, { x, y, w, d } = P, ref = { k: 'place', id: 'klubb' }, bx = x + 2.4, by = y + d + 1.5;
      P1(list, ref, bx - .4, by - .2, bx + .4, by + .2, 40, c => {
        const T = klubbTema(), open = isOpen(P), [px, py] = iso(bx, by, 0);
        c.fillStyle = '#1d1530'; c.beginPath(); c.moveTo(px - 13, py); c.lineTo(px - 10, py - 30); c.lineTo(px + 10, py - 30); c.lineTo(px + 13, py); c.closePath(); c.fill(); c.strokeStyle = open ? T.col : '#6b6080'; c.lineWidth = 2; c.stroke();
        c.fillStyle = '#fff'; c.font = '800 5px sans-serif'; c.textAlign = 'center'; c.fillText('IKVÄLL', px, py - 23); c.font = '9px sans-serif'; c.fillText(T.e, px, py - 13); c.font = '800 4.5px sans-serif'; c.fillStyle = open ? T.col : '#cfc6e6'; c.fillText(T.n.split(' ')[0].toUpperCase().slice(0, 10), px, py - 5);
      });
      for (const lx of [x + .3, x + w - 1.7]) P1(list, ref, lx, y + d + .1, lx + 1.4, y + d + .5, 16, c => {
        drawBox(c, lx, y + d + .1, 0, lx + 1.4, y + d + .5, 8, '#2a1e44', { top: '#3a5a2a' });
        for (let i = 0; i < 6; i++) { const [fx, fy] = iso(lx + .15 + i * .22, y + d + .3, 9); c.beginPath(); c.arc(fx, fy - 2, 2.2, 0, 7); c.fillStyle = isOpen(P) && glow() ? `hsl(${(R.time * 80 + i * 60) % 360},90%,70%)` : '#5fbf6f'; c.fill(); }
      });
    }
    // Kafé Kanel: blomlådor under fönstren, cykelställ och ljusslinga kvällstid
    { const P = PLACES.kafe, { x, y, w, d } = P, ref = { k: 'place', id: 'kafe' };
      for (let wy = y + .8; wy < y + d - 1; wy += 1.8) P1(list, ref, x + w, wy, x + w + .3, wy + 1, 14, c => {
        drawBox(c, x + w, wy, 6, x + w + .3, wy + 1, 11, '#8a4a3b', { top: '#5a3a20' });
        const ss = seasonOf()[0];
        for (let i = 0; i < 5; i++) { const [fx, fy] = iso(x + w + .15, wy + .12 + i * .19, 12); c.beginPath(); c.arc(fx, fy - 2, 2.4, 0, 7); c.fillStyle = ss === 'vinter' ? '#f4f8ff' : ss === 'host' ? ['#e2553f', '#f2a541'][i % 2] : ['#ff7eb6', '#f6d04d', '#e2553f', '#fff'][i % 4]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .8; c.stroke(); }
      });
      const ry = y + d + 3.55;
      P1(list, ref, x + .3, ry - .3, x + 2.4, ry + .3, 20, c => {
        drawBox(c, x + .3, ry - .03, 0, x + 2.3, ry + .03, 2, '#9aa3b2');
        for (let i = 0; i < 4; i++) { const a = iso(x + .5 + i * .55, ry, 0), b = iso(x + .5 + i * .55, ry, 9); c.strokeStyle = '#9aa3b2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
        lkBike(c, x + .75, ry, '#3fa7d6'); if (isOpen(P)) lkBike(c, x + 1.85, ry, '#e2553f');
      });
      P1(list, ref, x - .1, y + d + .9, x + w + .1, y + d + 1.1, 46, c => {
        if (!glow() || !isOpen(P)) return; const a = iso(x, y + d + 1, 44), b = iso(x + w, y + d + 1, 44);
        c.strokeStyle = '#3b3b48'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 10, b[0], b[1]); c.stroke();
        for (let i = 1; i < 12; i++) { const k = i / 12, px = a[0] + (b[0] - a[0]) * k, py = a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * 5; c.beginPath(); c.arc(px, py + 2, 1.8, 0, 7); c.fillStyle = (i + Math.floor(R.time * 2)) % 3 ? '#fff3b0' : '#ffd36b'; c.fill(); }
      });
    }
    // Gymmet Puls: roll-up med dagens pass och cykelställ
    { const P = PLACES.gym, { x, y, w, d } = P, ref = { k: 'place', id: 'gym' }, rx = x + 1.8, ry = y + d + 1.2;
      P1(list, ref, rx - .3, ry - .1, rx + .3, ry + .1, 50, c => {
        const [px, py] = iso(rx, ry, 0), now = gymPassNu(), next = gymPassIdag().find(p => p[1] > hourOf()), p = now ? [0, Math.floor(hourOf()), now] : next;
        c.fillStyle = '#3b3b48'; c.fillRect(px - 12, py - 2, 24, 3);
        c.fillStyle = '#fff'; c.beginPath(); c.roundRect(px - 11, py - 46, 22, 44, 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
        c.fillStyle = '#e2553f'; c.fillRect(px - 11, py - 46, 22, 9); c.fillStyle = '#fff'; c.font = '800 5px sans-serif'; c.textAlign = 'center'; c.fillText('PULS', px, py - 39.5);
        c.font = '12px sans-serif'; c.fillText(p ? GYM_PASS[p[2]].e : '💪', px, py - 22);
        c.fillStyle = '#3b3b48'; c.font = '800 4.5px sans-serif'; c.fillText(p ? (now ? 'NU: ' : String(p[1]).padStart(2, '0') + ' ') + GYM_PASS[p[2]].n.toUpperCase() : 'TRÄNA IDAG', px, py - 10);
      });
      const by = y + d + 1.6;
      P1(list, ref, x + w - 3.6, by - .3, x + w - 1.6, by + .3, 20, c => { drawBox(c, x + w - 3.5, by - .03, 0, x + w - 1.7, by + .03, 2, '#9aa3b2'); lkBike(c, x + w - 3.1, by, '#5fbf6f'); if (isOpen(P)) lkBike(c, x + w - 2.2, by, '#3b3b48'); });
    }
  };
  if (typeof cityC !== 'undefined') cityC.prims = null;
}
