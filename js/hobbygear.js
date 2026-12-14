/* Liv_Sim 2 – hobbyutrustning: möbler till varje hobby (träning, musik, konst, spel, böcker, trädgård och bakning)
   med egna aktiviteter, animationer och belöningar. */
'use strict';

Object.assign(MOODLETS, {
  avreagerad: { n: 'Fick ur sig ilskan', v: 8, emo: 'glad', dur: 180 },
  pysselglad: { n: 'Gjorde något fint', v: 10, emo: 'glad', dur: 200 },
  stjarnklar: { n: 'Stjärnklar natt', v: 12, emo: 'inspirerad', dur: 240 },
  skordeglad: { n: 'Egen skörd', v: 12, emo: 'glad', dur: 300 },
  nybakat: { n: 'Doften av nybakat', v: 10, emo: 'glad', dur: 200 },
  scenvana: { n: 'Rockstjärna för en kväll', v: 10, emo: 'energisk', dur: 180 }
});

const SIT_FRONT = (p = .85) => [{ a: [.5, 1.5], p: [.5, p], f: [0, -1], pose: 'sit' }];
const angry = s => s.moodlets.some(m => MOODLETS[m.k] && MOODLETS[m.k].emo === 'arg');
const dayHours = () => hourOf() >= 6 && hourOf() < 20;
const starHours = () => hourOf() >= 20 || hourOf() < 5;

Object.assign(OBJ, {
  // sport
  hantlar: { n: 'Hantelställ Järnet', cat: 'hobby', pr: 380, w: 1, d: 1, b: 1, draw: 'weights', cols: ['#3b3b48', '#e2553f', '#3fa7d6'], use: STAND_FRONT, it: ['lyfta'], d2: 'Lyft vikter för fitness och en härlig endorfinkick.' },
  bankpress: { n: 'Bänkpress Stark', cat: 'hobby', lv: 3, pr: 1800, w: 1, d: 2, b: 2, draw: 'benchpress', cols: ['#e2553f', '#2e2e36', '#3fa7d6'], use: [{ a: [.5, 2.5], p: [.5, 1.55], f: [0, -1], pose: 'sit' }], it: ['lyfta'], d2: 'Proffsbänk med skivstång – fitness går fortare.' },
  motionscykel: { n: 'Motionscykel Trampa', cat: 'hobby', lv: 2, pr: 750, w: 1, d: 1, b: 1, draw: 'exbike', cols: ['#3fa7d6', '#5fbf6f', '#ff7eb6'], el: 1, use: [{ a: [.5, 1.5], p: [.5, .4], f: [0, 1], pose: 'sit' }], it: ['cykla'], d2: 'Trampa på medan tankarna vandrar.' },
  boxsack: { n: 'Boxningssäck Smash', cat: 'hobby', pr: 460, w: 1, d: 1, b: 1, draw: 'punchbag', cols: ['#e2553f', '#3b3b48', '#f2a541'], use: STAND_FRONT, it: ['boxas'], d2: 'Träna fitness – och få ur sig ilskan när man är arg.' },
  studsmatta: { n: 'Studsmatta Hoppsan', cat: 'ute', pr: 650, w: 2, d: 2, b: 2, draw: 'trampoline', cols: ['#3fa7d6', '#5fbf6f', '#ff7eb6'], use: [{ a: [1, 2.5], p: [1, 1], f: [0, 1], pose: 'tramp' }], it: ['studsa'], d2: 'Barnens favorit! Studsa för nöje och kondition.' },
  // musik
  trumset: { n: 'Trumset Dunder', cat: 'hobby', lv: 2, pr: 1150, w: 1, d: 1, b: 1, draw: 'drums', cols: ['#e2553f', '#3fa7d6', '#3b3b48'], use: SIT_FRONT(.85), it: ['trumma'], d2: 'Bom bom tsss! Övar musik – men grannarna kanske inte jublar.' },
  karaoke: { n: 'Karaokemaskin Stjärna', cat: 'hobby', pr: 600, w: 1, d: 1, b: 2, draw: 'karaoke', cols: ['#a05bd6', '#ff7eb6', '#3b3b48'], el: 1, use: STAND_FRONT, it: ['sjunga'], d2: 'Sjung för full hals. Ger musik och lite charm.' },
  // konst
  drejskiva: { n: 'Drejskiva Lera', cat: 'hobby', lv: 2, pr: 850, w: 1, d: 1, b: 1, draw: 'pottery', cols: ['#c98d5a', '#8fb3c9', '#f4f1ea'], use: SIT_FRONT(.85), it: ['dreja'], d2: 'Dreja skålar och vaser som går att sälja.' },
  pysselbord: { n: 'Pysselbord Glitter', cat: 'barn', pr: 220, w: 1, d: 1, b: 1, draw: 'crafttable', cols: ['#f6d04d', '#ff7eb6', '#5fbf6f'], use: [{ a: [.5, 1.5], p: [.5, 1.25], f: [0, -1], pose: 'sit' }], it: ['pyssla'], d2: 'Papper, lim och glitter för barnens kreativitet.' },
  // spel
  arkad: { n: 'Arkadmaskin Pixel', cat: 'hobby', lv: 2, pr: 950, w: 1, d: 1, b: 2, draw: 'arcade', cols: ['#5b6cff', '#e2553f', '#2f8f83'], el: 1, use: [{ a: [.5, 1.5], p: [.5, 1.35], f: [0, -1], pose: 'stand' }], it: ['arkad'], d2: 'Retrospel med blinkande lampor. Ger logik.' },
  biljard: { n: 'Biljardbord Klack', cat: 'hobby', lv: 3, pr: 2400, w: 2, d: 1, b: 3, draw: 'pool', cols: ['#2f8f63', '#3a5fb0', '#8a2c4a'], use: [{ a: [.5, 1.5], p: [.6, 1.3], f: [0, -1], pose: 'stand' }, { a: [1.5, 1.5], p: [1.4, 1.3], f: [0, -1], pose: 'stand' }], it: ['biljard'], d2: 'Spela biljard ensam eller med sällskap. Ger logik.' },
  // böcker och vetenskap
  teleskop: { n: 'Teleskop Stjärnöga', cat: 'hobby', lv: 2, pr: 800, w: 1, d: 1, b: 2, draw: 'telescope', cols: ['#3b3b48', '#f4f1ea', '#c98d5a'], use: [{ a: [.5, 1.5], p: [.5, 1.2], f: [0, -1], pose: 'stand' }], it: ['stjarnor', 'spana'], d2: 'Titta på stjärnorna om kvällen eller spana på fåglar om dagen.' },
  lasfatolj: { n: 'Läsfåtölj Bokmal', cat: 'hobby', lv: 2, pr: 560, w: 1, d: 1, b: 2, draw: 'readchair', cols: ['#7a1f3d', '#2f6f5f', '#c98a3f'], use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }], it: ['las_fatolj', 'sitta'], seat: 1, d2: 'Djup fåtölj med läslampa och egen boktrave.' },
  // trädgård
  odlingslada: { n: 'Odlingslåda Grönt', cat: 'ute', pr: 240, w: 1, d: 1, b: 1, draw: 'planter', cols: ['#c98d5a', '#8a5a3a'], use: STAND_FRONT, it: ['odla', 'skorda'], d2: 'Odla egna grönsaker. Sköt om den så kan ni skörda och äta!' },
  fagelbord: { n: 'Fågelbord Pippi', cat: 'ute', pr: 140, w: 1, d: 1, b: 1, draw: 'birdtable', cols: ['#e2553f', '#3fa7d6', '#5fbf6f'], use: STAND_FRONT, it: ['faglar_hem'], d2: 'Locka småfåglar till trädgården och njut av kvittret.' },
  // mat
  bakugn: { n: 'Stenugn Kanel', cat: 'kok', lv: 2, pr: 1300, w: 1, d: 1, b: 2, draw: 'oven', cols: ['#e08a5f', '#c9c6cf', '#f4f1ea'], use: STAND_FRONT, it: ['baka'], d2: 'Baka kanelbullar till hela familjen. Ger matlagning.' }
});

Object.assign(IT, {
  lyfta: { n: 'Lyfta vikter', e: '🏋️', eff: { noje: .3, energi: -.12, hygien: -.12 }, skill: 'fitness', dur: 40, auto: 1, anim: 'lift', minStage: 'tonaring', mood: ['energisk'], traits: [['aktiv', 2], ['lat', .3]] },
  cykla: { n: 'Cykla på motionscykeln', e: '🚴', eff: { noje: .45, energi: -.1, hygien: -.1 }, skill: 'fitness', sk: .9, dur: 40, auto: 1, anim: 'bike', minStage: 'barn', mood: ['energisk'], traits: [['aktiv', 2], ['lat', .4]] },
  boxas: { n: 'Boxas', e: '🥊', eff: { noje: .5, energi: -.14, hygien: -.12 }, skill: 'fitness', dur: 30, auto: 1, anim: 'box', minStage: 'tonaring', traits: [['aktiv', 1.8], ['lat', .4]],
    bonus: s => angry(s) ? 45 : 0,
    done: s => { const was = angry(s); s.moodlets = s.moodlets.filter(m => !(MOODLETS[m.k] && MOODLETS[m.k].emo === 'arg')); addMood(s, was ? 'avreagerad' : 'energisk'); if (was) bubble(s, '😮‍💨', 2); } },
  studsa: { n: 'Studsa', e: '🤸', eff: { noje: 1.3, energi: -.1 }, skill: 'fitness', sk: .5, dur: 25, auto: 1, anim: 'jump', minStage: 'barn', traits: [['aktiv', 2], ['lat', .5]],
    bonus: s => ['barn', 'tonaring'].includes(s.stage) ? 15 : 0 },
  trumma: { n: 'Spela trummor', e: '🥁', eff: { noje: .9 }, skill: 'musik', dur: 45, auto: 1, anim: 'drum', minStage: 'barn', traits: [['musikalisk', 2], ['kreativ', 1.3]],
    done: s => { if (s.skills.musik >= 5) addMood(s, 'scenvana'); for (const o of G.sims) if (o !== s && present(o) && o.pose === 'lie' && o.anim === 'sleep' && Math.hypot(o.x - s.x, o.y - s.y) < 6) o.needs.komfort = clamp(o.needs.komfort - 8, 0, 100); } },
  sjunga: { n: 'Sjunga karaoke', e: '🎤', eff: { noje: 1, socialt: .15 }, skill: 'musik', sk: .6, dur: 40, auto: 1, anim: 'sing', minStage: 'barn', traits: [['musikalisk', 1.8], ['social', 1.5], ['skamtare', 1.3], ['enstoring', .6]],
    done: s => { gainSkill(s, 'charm', 3); for (const o of G.sims) if (o !== s && present(o) && o.state === 'here' && !o.cur && Math.hypot(o.x - s.x, o.y - s.y) < 5) { bubble(o, '👏', 2); needAdd(o, 'noje', 4); } } },
  dreja: { n: 'Dreja keramik', e: '🏺', eff: { noje: .6 }, skill: 'kreativitet', dur: 90, auto: 1, anim: 'clay', minStage: 'tonaring', mood: ['inspirerad'], traits: [['kreativ', 2]],
    done: s => {
      let v = 25 + s.skills.kreativitet * 30 + rnd(30), ms = ''; if (chance(.04 + s.skills.kreativitet * .012)) { v *= 3; ms = ' Ett riktigt konstverk!'; }
      v = Math.round(v * (hasRew(s, 'r_pensel') ? 2 : 1)); earn(v); emit(s, 'sell', {});
      const what = pick(['en skål', 'en vas', 'en kruka', 'en kanna', 'ett fat']);
      toast(`${s.name} drejade ${what} och sålde den för ${kr(v)}.${ms}`, '🏺', s); logEv(`${s.name} sålde keramik för ${kr(v)}.`);
    } },
  pyssla: { n: 'Pyssla', e: '✂️', eff: { noje: 1.2 }, skill: 'kreativitet', sk: .5, dur: 40, auto: 1, anim: 'clay', kidsOnly: 1, traits: [['kreativ', 1.6]],
    done: s => { addMood(s, 'pysselglad'); if (chance(.35)) toast(`${s.name} gjorde ${pick(['ett halsband av pärlor', 'en glittrig teckning', 'en pappersdrake', 'ett kort till mamma och pappa', 'en lerfigur'])}!`, '✂️', s); } },
  arkad: { n: 'Spela arkadspel', e: '👾', eff: { noje: 1.2 }, skill: 'logik', sk: .3, dur: 35, auto: 1, anim: 'arcade', minStage: 'barn', traits: [['genialisk', 1.5], ['lat', 1.2]] },
  biljard: { n: 'Spela biljard', e: '🎱', eff: { noje: 1, socialt: .1 }, skill: 'logik', sk: .5, dur: 45, auto: 1, anim: 'cue', minStage: 'tonaring', traits: [['genialisk', 1.3], ['social', 1.3]],
    done: (s, o) => { const mate = G.sims.find(x => x !== s && x.cur && x.cur.obj === o.id); if (mate) { const r = rel(s, mate); r.f = clamp(r.f + 3, -100, 100); toast(`${s.name} och ${mate.name} spelade biljard – ${pick([s.name, mate.name])} vann!`, '🎱', s); } } },
  stjarnor: { n: 'Titta på stjärnorna', e: '🔭', eff: { noje: .8, komfort: .1 }, skill: 'logik', sk: .6, dur: 40, auto: 1, anim: 'scope', minStage: 'barn', mood: ['stjarnklar'], ok: () => starHours(), traits: [['genialisk', 1.6], ['bokmal', 1.4], ['romantisk', 1.3]] },
  spana: { n: 'Spana på fåglar', e: '🐦', eff: { noje: .5 }, skill: 'logik', sk: .3, dur: 30, auto: 1, anim: 'scope', minStage: 'barn', ok: () => dayHours(), traits: [['genialisk', 1.3], ['enstoring', 1.3]] },
  las_fatolj: { n: 'Läsa i läsfåtöljen', e: '📖', eff: { noje: .75, komfort: .6 }, skill: 'logik', sk: .5, dur: 60, auto: 1, anim: 'read', minStage: 'barn', traits: [['bokmal', 2], ['lat', 1.2]] },
  odla: { n: 'Sköta odlingen', e: '🌱', eff: { noje: .6 }, dur: 20, auto: 1, anim: 'garden', minStage: 'barn', traits: [['prydlig', 1.4], ['matalskare', 1.3], ['lat', .5]],
    ok: (s, o) => !o || ((o.grow || 0) < 100 && G.t - (o.tend || -1e9) > 240), bonus: () => 12,
    done: (s, o) => { o.grow = Math.min(100, (o.grow || 0) + 22 + rnd(10)); o.tend = G.t; worldDirty = true; if (o.grow >= 100) bubble(s, '🥕', 2); } },
  skorda: { n: 'Skörda grönsaker', e: '🥕', dur: 8, auto: 1, anim: 'garden', minStage: 'barn', ok: (s, o) => !o || (o.grow || 0) >= 100, bonus: () => 45,
    done: (s, o) => {
      o.grow = 0; o.tend = 0; worldDirty = true; addMood(s, 'skordeglad');
      const q = clamp(55 + rnd(25) + (hasTrait(s, 'matalskare') ? 10 : 0), 5, 100), name = pick(['Färska grönsaker', 'Morötter och ärtor', 'Hemodlad sallad', 'Nypotatis med dill']);
      placeFood(o, { n: 3, q, name }); toast(`${s.name} skördade ${name.toLowerCase()} – tre portioner står framme!`, '🥕', s); logEv(`${s.name} skördade egna grönsaker.`);
    } },
  faglar_hem: { n: 'Titta på fåglarna', e: '🐦', eff: { noje: .6, komfort: .2 }, dur: 25, auto: 1, minStage: 'barn', ok: () => dayHours(), mood: ['avslappnad'], traits: [['enstoring', 1.5], ['glad', 1.2]] },
  baka: { n: 'Baka kanelbullar', e: '🥐', eff: { noje: .5 }, skill: 'matlagning', dur: 50, cost: 20, auto: 1, anim: 'cook', minStage: 'tonaring', traits: [['matalskare', 2]],
    ok: () => G.food.filter(f => !f.spoiled && f.n > 0).length < 2, bonus: s => s.needs.hunger < 60 ? 15 : 0,
    done: (s, o) => {
      const q = clamp(35 + s.skills.matlagning * 7 + (hasTrait(s, 'matalskare') ? 10 : 0) + rnd(15) + (lvOf(o.t) - 1) * 6, 5, 100);
      placeFood(o, { n: 4, q, name: q > 70 ? 'Saftiga kanelbullar' : q > 40 ? 'Kanelbullar' : 'Brända bullar' }); emit(s, 'meal', {});
      for (const m of hh()) if (present(m) && Math.hypot(m.x - s.x, m.y - s.y) < 8) addMood(m, 'nybakat');
      toast(`${s.name} bakade ${q > 40 ? 'doftande kanelbullar' : 'lite väl mörka bullar'} – fyra står framme.`, '🥐', s);
    } }
});

// hobbyerna får sina nya aktiviteter
HOBBIES.mat.its.push('baka');
HOBBIES.konst.its.push('dreja', 'pyssla');
HOBBIES.musik.its.push('trumma', 'sjunga');
HOBBIES.sport.its.push('lyfta', 'cykla', 'boxas', 'studsa', 'yoga');
HOBBIES.spel.its.push('arkad', 'biljard');
HOBBIES.bocker.its.push('las_fatolj', 'stjarnor', 'spana');
HOBBIES.natur.its.push('odla', 'skorda', 'faglar_hem');

// odlingen växer långsamt av sig själv om den sköts
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt();
    if (Math.floor(G.t) % 60 !== 0) return;
    for (const o of G.objs) if (o.t === 'odlingslada' && (o.grow || 0) > 0 && (o.grow || 0) < 100 && G.t - (o.tend || 0) < 1440) { o.grow = Math.min(100, o.grow + 2); worldDirty = true; }
  };
}

// ---- utseende -----------------------------------------------------------------------------------------
const using = (o, anim) => G.sims.some(s => s.cur && s.cur.obj === o.id && present(s) && (!anim || s.anim === anim));
Object.assign(DRAW, {
  weights(B, o, D, col) {
    const M = LX(D).metal;
    B.box(.1, .3, 0, .8, .45, 3, DARK);
    B.box(.14, .38, 0, .06, .06, 30, M); B.box(.8, .38, 0, .06, .06, 30, M);
    B.box(.12, .32, 12, .76, .38, 2.5, shade(col, .1)); B.box(.12, .32, 25, .76, .38, 2.5, shade(col, .1));
    const busy = using(o);
    for (let i = 0; i < 3; i++) {
      const c = ['#e2553f', '#3fa7d6', '#f6d04d'][i];
      if (!(busy && i === 1)) { B.ball(.28 + i * .22, .44, 14.5, .055, c); B.ball(.28 + i * .22, .58, 14.5, .055, c); }
      B.ball(.28 + i * .22, .51, 27.5, .045, DARK);
    }
  },
  benchpress(B, o, D, col) {
    const M = LX(D).metal;
    legs4(B, 1, 2, 12, DARK, .3, .06);
    B.box(.32, .25, 12, .36, 1.5, 5, col, [B.rect('top', .36, .3, .64, 1.7, 17, 17, shade(col, .15), { s: 0 })]);
    B.box(.08, .12, 0, .07, .07, 42, M); B.box(.85, .12, 0, .07, .07, 42, M);
    const lifting = using(o, 'lift'), bz = lifting ? 44 + Math.sin(R.time * 3) * 7 : 38;
    B.box(-.05, .15, bz, 1.1, .04, 2.5, M);
    for (const u of [-.02, .98]) { B.cyl(u + .02, .17, bz - 7, .13, 14, DARK, { cap: '#555' }); }
  },
  exbike(B, o, D, col) {
    const M = LX(D).metal, on = using(o, 'bike');
    B.box(.2, .1, 0, .6, .85, 4, DARK);
    B.box(.45, .3, 4, .1, .1, 12, M); B.box(.32, .22, 16, .36, .28, 4, '#2e2e36');
    B.box(.45, .72, 4, .1, .1, 30, col); B.box(.25, .74, 32, .5, .06, 3, M);
    B.custom(.4, .5, .2, .2, 4, 22, (c, P) => { const [x, y] = P(.5, .55, 13); c.fillStyle = shade(col, -.2); c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, 9, 9, 0, 0, 7); c.fill(); c.stroke(); const a = on ? R.time * 8 : 0; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); c.stroke(); });
    B.box(.4, .74, 30, .2, .04, 6, '#2e2e36', [B.rect('front', .43, .78, .57, .78, 31, 35, on ? '#7ee09a' : '#333', { s: 0 })]);
  },
  punchbag(B, o, D, col) {
    const M = LX(D).metal, hit = using(o, 'box');
    B.box(.05, .05, 0, .5, .5, 3, DARK);
    B.box(.12, .12, 0, .08, .08, 78, M); B.box(.12, .12, 74, .5, .08, 4, M);
    const sw = hit ? Math.sin(R.time * 9) * .05 : 0;
    B.box(.57 + sw * .3, .14, 50, .02, .02, 24, '#555');
    B.cyl(.6 + sw, .55 + sw, 18, .2, 34, col, { cap: shade(col, .2), deco: (c, x, y) => { c.fillStyle = shade(col, -.25); c.fillRect(x - 9, y + 10, 18, 3); } });
  },
  trampoline(B, o, D, col) {
    for (const [u, v] of [[.35, .35], [1.65, .35], [.35, 1.65], [1.65, 1.65]]) B.box(u - .04, v - .04, 0, .08, .08, 11, DARK);
    const sag = using(o, 'jump') ? Math.max(0, -Math.sin(R.time * 5)) * 3 : 0;
    B.cyl(1, 1, 8, .82, 4, col, { cap: '#2e2e36', deco: (c, x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y + sag, rx * .78, ry * .78, 0, 0, 7); c.fillStyle = '#3b3b48'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x, y + sag, rx * .2 * i, ry * .2 * i, 0, 0, 7); c.stroke(); } } });
  },
  drums(B, o, D, col) {
    const M = LX(D).metal;
    B.cyl(.5, .28, 0, .2, 20, col, { cap: '#f4f1ea' });
    B.cyl(.3, .4, 20, .1, 7, col, { cap: '#f4f1ea' }); B.cyl(.7, .4, 20, .1, 7, col, { cap: '#f4f1ea' });
    B.box(.82, .55, 0, .04, .04, 16, M); B.cyl(.84, .57, 16, .12, 6, M, { cap: '#f4f1ea' });
    B.box(.12, .2, 0, .03, .03, 36, M); B.cyl(.13, .21, 36, .17, 1.5, GOLD, { cap: '#f2d36a' });
    B.box(.86, .2, 0, .03, .03, 30, M); B.cyl(.87, .21, 30, .13, 1.5, GOLD, { cap: '#f2d36a' });
    B.cyl(.5, .85, 0, .12, 17, DARK, { cap: '#555', top: .14 });
  },
  karaoke(B, o, D, col) {
    const on = using(o, 'sing');
    B.box(.15, .15, 0, .7, .4, 34, DARK, [B.rect('front', .22, .55, .78, .55, 18, 31, on ? '#5b6cff' : '#22222a'), { f: 'front', fn: (c, P) => { if (!on) return; const [x, y] = P(.5, .55, 24); c.fillStyle = '#fff'; c.font = '6px sans-serif'; c.textAlign = 'center'; c.fillText('♪ la la ♪', x, y + 2); } },
      B.rect('front', .25, .55, .45, .55, 3, 14, '#2e2e36'), B.rect('front', .55, .55, .75, .55, 3, 14, '#2e2e36')]);
    B.box(.15, .15, 34, .7, .4, 3, col);
    for (let i = 0; i < 4; i++) B.ball(.2 + i * .2, .2, 37, .035, ['#ff7eb6', '#f6d04d', '#5fbf6f', '#3fa7d6'][(i + (on ? Math.floor(R.time * 4) : 0)) % 4]);
    if (!on) { B.cyl(.5, .8, 0, .1, 2, DARK); B.box(.48, .78, 2, .04, .04, 40, METAL); B.ball(.5, .8, 42, .045, '#2e2e36'); }
  },
  pottery(B, o, D, col) {
    const on = using(o, 'clay');
    legs4(B, 1, .7, 14, LX(D).wood, .14, .07);
    B.box(.1, .05, 14, .8, .62, 4, col);
    B.cyl(.5, .36, 18, .2, 2.5, '#9aa3b2', { cap: '#c0c6d0', deco: (c, x, y, rx, ry) => { if (!on) return; const a = R.time * 10; c.strokeStyle = '#7a8290'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - Math.cos(a) * rx * .8, y - Math.sin(a) * ry * .8); c.lineTo(x + Math.cos(a) * rx * .8, y + Math.sin(a) * ry * .8); c.stroke(); } });
    B.cyl(.5, .36, 20.5, .09, on ? 8 + Math.sin(R.time * 2) * 1.5 : 9, '#c97a50', { top: .07, cap: '#a85f3a' });
    B.cyl(.82, .15, 18, .06, 5, '#c97a50', { cap: '#a85f3a', top: .04 });
    B.cyl(.5, .85, 0, .12, 17, LX(D).wood, { cap: shade(LX(D).wood, .15) });
  },
  crafttable(B, o, D, col) {
    legs4(B, 1, 1, 13, '#f4f1ea', .12, .07);
    B.box(.08, .08, 13, .84, .84, 3, col, [{ f: 'top', fn: (c, P) => {
      const sheet = (u, v, cl) => { c.fillStyle = cl; c.strokeStyle = OUT; c.lineWidth = .8; c.beginPath(); const pts = [P(u, v, 16), P(u + .25, v, 16), P(u + .25, v + .2, 16), P(u, v + .2, 16)]; c.moveTo(...pts[0]); pts.slice(1).forEach(p => c.lineTo(...p)); c.closePath(); c.fill(); c.stroke(); };
      sheet(.2, .2, '#fff'); sheet(.5, .35, '#ffc4d8'); sheet(.25, .55, '#bfe8f7');
      for (let i = 0; i < 6; i++) { const [x, y] = P(.2 + hash(o.id, i) * .6, .2 + hash(i, o.id) * .6, 16); c.fillStyle = ['#f6d04d', '#ff7eb6', '#5fbf6f', '#3fa7d6'][i % 4]; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
    } }]);
    B.cyl(.75, .25, 16, .06, 7, '#3fa7d6', { cap: '#e2553f' }); B.box(.62, .62, 16, .2, .06, 2, '#a05bd6');
  },
  arcade(B, o, D, col) {
    const on = !!G.power, play = using(o, 'arcade');
    B.box(.15, .2, 0, .7, .6, 58, col, [
      B.rect('front', .22, .8, .78, .8, 34, 52, on ? '#111827' : '#22222a'),
      { f: 'front', fn: (c, P) => { if (!on) return; const t = R.time * (play ? 3 : 1); for (let i = 0; i < 5; i++) { const [x, y] = P(.28 + ((i * .13 + t * .1) % .45), .8, 37 + (i * 7 % 13)); c.fillStyle = ['#f6d04d', '#ff7eb6', '#5fbf6f', '#3fa7d6', '#e2553f'][i]; c.fillRect(x - 1.5, y - 1.5, 3, 3); } } },
      B.rect('front', .22, .8, .78, .8, 54, 57, '#f6d04d'), B.rect('front', .3, .8, .7, .8, 8, 22, shade(col, -.2))]);
    B.box(.15, .75, 28, .7, .22, 4, shade(col, .15));
    B.cyl(.35, .86, 32, .025, 5, DARK); B.ball(.35, .86, 36, .035, '#e2553f'); B.ball(.55, .86, 32, .03, '#3fa7d6'); B.ball(.66, .84, 32, .03, '#f6d04d');
  },
  pool(B, o, D, col) {
    const W2 = LX(D).wood;
    for (const u of [.15, 1.8]) for (const v of [.15, .8]) B.box(u, v, 0, .1, .1, 16, W2);
    B.box(.05, .05, 16, 1.9, .9, 6, W2, [{ f: 'top', fn: (c, P) => {
      const q = [P(.15, .15, 22), P(1.85, .15, 22), P(1.85, .85, 22), P(.15, .85, 22)]; c.fillStyle = col; c.beginPath(); c.moveTo(...q[0]); q.slice(1).forEach(p => c.lineTo(...p)); c.closePath(); c.fill();
      for (const [u, v] of [[.15, .15], [1, .12], [1.85, .15], [.15, .85], [1, .88], [1.85, .85]]) { const [x, y] = P(u, v, 22); c.fillStyle = '#111'; c.beginPath(); c.ellipse(x, y, 2.4, 1.3, 0, 0, 7); c.fill(); }
      const balls = ['#f6d04d', '#e2553f', '#3fa7d6', '#a05bd6', '#f2a541', '#2f8f63', '#111', '#fff'];
      balls.forEach((b, i) => { const [x, y] = i === 7 ? P(.55, .5, 22) : P(1.3 + (i % 3) * .1 + (i > 2 ? .05 : 0), .4 + Math.floor(i / 3) * .1, 22); c.fillStyle = b; c.strokeStyle = OUT; c.lineWidth = .6; c.beginPath(); c.arc(x, y - 1.5, 2, 0, 7); c.fill(); c.stroke(); });
    } }]);
    if (!using(o, 'cue')) B.box(.3, .9, 22.5, 1.3, .03, 1.5, '#e8c48a');
  },
  telescope(B, o, D, col) {
    B.custom(.1, .1, .8, .8, 0, 60, (c, P) => {
      const top = P(.5, .5, 34); c.strokeStyle = shade(LX(D).wood, -.1); c.lineWidth = 2.5;
      for (const [u, v] of [[.2, .75], [.8, .75], [.5, .2]]) { c.beginPath(); c.moveTo(...P(u, v, 0)); c.lineTo(...top); c.stroke(); }
      const a = P(.5, .75, 30), b = P(.5, .15, 56);
      c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = 9; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
      c.strokeStyle = col; c.lineWidth = 7; c.stroke(); c.lineCap = 'butt';
      c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(b[0], b[1], 4, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.arc(top[0], top[1], 2.5, 0, 7); c.fill(); c.stroke();
    });
  },
  readchair(B, o, D, col) {
    DRAW.armchair(B, o, D, col);
    B.box(.82, .05, 0, .14, .14, 2, DARK); B.box(.87, .1, 2, .04, .04, 50, METAL);
    B.cyl(.89, .12, 48, .12, 9, '#fff2c4', { top: .07, deco: (c, x, y) => { if (!isNight() && hourOf() > 7) return; c.fillStyle = 'rgba(255,230,150,.25)'; c.beginPath(); c.arc(x, y + 14, 18, 0, 7); c.fill(); } });
    B.box(.05, .78, 0, .2, .18, 4, '#e2553f'); B.box(.06, .79, 4, .18, .16, 3.5, '#3fa7d6'); B.box(.07, .78, 7.5, .17, .17, 3, '#f6d04d');
  },
  planter(B, o, D, col) {
    const g = clamp((o.grow || 0) / 100, 0, 1);
    B.box(.08, .08, 0, .84, .84, 12, col, [B.rect('top', .14, .14, .86, .86, 12, 12, '#5a3a20', { s: 0 }), B.rect('front', .08, .92, .92, .92, 4, 5, shade(col, -.15), { s: 0 })]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const u = .25 + i * .25, v = .32 + j * .36;
      if (g <= .02) { B.ball(u, v, 12, .02, '#7a5a3a'); continue; }
      const h = 2 + g * 12;
      B.cyl(u, v, 12, .02, h, '#4f9a4f', { cap: '#4f9a4f' });
      B.ball(u, v, 11 + h, .04 + g * .06, (i + j) % 2 ? '#5fbf6f' : '#6fcf6a');
      if (g >= 1) B.ball(u + .05, v + .05, 12, .04, (i + j) % 2 ? '#f2a541' : '#e2553f');
    }
  },
  birdtable(B, o, D, col) {
    B.box(.45, .45, 0, .1, .1, 34, '#8a5a3a');
    B.box(.22, .22, 34, .56, .56, 3, '#c98d5a', [B.rect('top', .3, .3, .7, .7, 37, 37, '#e8c48a', { s: 0 })]);
    B.box(.25, .25, 37, .05, .05, 12, '#8a5a3a'); B.box(.7, .7, 37, .05, .05, 12, '#8a5a3a'); B.box(.25, .7, 37, .05, .05, 12, '#8a5a3a'); B.box(.7, .25, 37, .05, .05, 12, '#8a5a3a');
    B.box(.18, .18, 49, .64, .64, 4, col);
    if (dayHours() && !['regn', 'sno'].includes(G.weather)) for (let i = 0; i < 2; i++) { const hop = Math.abs(Math.sin(R.time * 3 + i * 2)) * 2; B.ball(.38 + i * .25, .45 + i * .1, 37 + hop, .04, ['#f2a541', '#3fa7d6'][i]); }
  },
  oven(B, o, D, col) {
    const on = using(o, 'cook');
    B.box(.08, .08, 0, .84, .84, 26, '#c9c6cf', [B.rect('front', .1, .92, .9, .92, 6, 8, '#a8a4b0', { s: 0 }), B.rect('front', .1, .92, .9, .92, 16, 18, '#a8a4b0', { s: 0 })]);
    B.ball(.5, .5, 26, .34, col, { squash: .85, deco: (c, x, y, r) => { c.fillStyle = on ? '#ffb347' : '#2e2a2a'; c.beginPath(); c.ellipse(x + 2, y + r * .45, r * .45, r * .35, 0, Math.PI, 0); c.fill(); if (on) { c.fillStyle = 'rgba(255,120,40,.6)'; c.beginPath(); c.ellipse(x + 2, y + r * .4, r * .3, r * .2, 0, Math.PI, 0); c.fill(); } } });
    B.box(.62, .32, 50, .12, .12, 14, '#8f8a96');
    B.box(.72, .7, 26, .22, .18, 2, '#e8c48a');
  }
});
