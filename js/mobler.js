/* Liv_Sim 2 – fler möbler: vardagsrum, sovrum, kök, badrum, hobby, barn, dekor och trädgård.
   Varje möbel har en egen ritfunktion och flera har egna aktiviteter och moodlets. */
'use strict';

Object.assign(MOODLETS, {
  brasmys: { n: 'Mys vid brasan', v: 12, emo: 'avslappnad', dur: 200 },
  vinylmys: { n: 'Knaster från vinylen', v: 10, emo: 'glad', dur: 180 },
  uppsnyggad: { n: 'Känner sig snygg', v: 10, emo: 'glad', dur: 240 },
  rentvatt: { n: 'Doft av ren tvätt', v: 8, emo: 'glad', dur: 200 },
  solkysst: { n: 'Solkysst', v: 10, emo: 'avslappnad', dur: 200 },
  sydde: { n: 'Sydde något eget', v: 10, emo: 'inspirerad', dur: 200 }
});

const mbEvening = () => hourOf() >= 16 || hourOf() < 2;

Object.assign(IT, {
  brasa: { n: 'Mysa vid brasan', e: '🔥', eff: { komfort: 1, noje: .5 }, dur: 40, auto: 1, mood: ['brasmys'], traits: [['romantisk', 1.6], ['lat', 1.3]] },
  vinyl: { n: 'Lyssna på vinyl', e: '🎶', eff: { noje: .9, komfort: .3 }, skill: 'musik', sk: .3, dur: 40, auto: 1, anim: 'dance', minStage: 'barn', mood: ['vinylmys'], traits: [['musikalisk', 1.8]] },
  sminka: { n: 'Fixa till sig', e: '💄', eff: { hygien: .3, komfort: .2, noje: .3 }, skill: 'charm', sk: .5, dur: 20, auto: 1, anim: 'use', minStage: 'tonaring', mood: ['uppsnyggad'] },
  spegla: { n: 'Öva charm i spegeln', e: '🪞', eff: { noje: .4 }, skill: 'charm', sk: .7, dur: 30, auto: 1, anim: 'talk', minStage: 'barn' },
  mikra: { n: 'Värm mat i micron', e: '🍲', eff: { hunger: 2.9 }, dur: 10, cost: 15, auto: 1, anim: 'use' },
  tvatta_klader: { n: 'Tvätta kläder', e: '🧺', eff: { hygien: .5, komfort: .2 }, dur: 15, auto: 1, anim: 'use', minStage: 'tonaring', mood: ['rentvatt'] },
  sy: { n: 'Sy kläder', e: '🧵', eff: { noje: .6 }, skill: 'kreativitet', sk: .8, dur: 60, auto: 1, anim: 'type', minStage: 'tonaring', mood: ['sydde'], traits: [['kreativ', 1.8]] },
  rita: { n: 'Rita och färglägga', e: '🖍️', eff: { noje: 1.1 }, skill: 'kreativitet', sk: .5, dur: 35, auto: 1, anim: 'use', kidsOnly: 1, mood: ['pysselglad'] },
  gunghast: { n: 'Rida gunghäst', e: '🐴', eff: { noje: 1.4 }, dur: 30, auto: 1, kidsOnly: 1 },
  tittut: { n: 'Leka i tältet', e: '⛺', eff: { noje: 1.3, komfort: .3 }, skill: 'kreativitet', sk: .3, dur: 40, auto: 1, kidsOnly: 1 },
  sola: { n: 'Sola och slappa', e: '😎', eff: { komfort: 1, noje: .4 }, dur: 45, auto: 1, ok: () => dayHours(), mood: ['solkysst'], traits: [['lat', 1.6]] },
  vagga: { n: 'Gunga i gungstolen', e: '🪑', eff: { komfort: 1.3, noje: .2 }, dur: 35, auto: 1, mood: ['avslappnad'] }
});

const SEAT_IN = (p = .5) => [{ a: CHAIR_ACC, p: [.5, p], f: [0, 1], pose: 'sit' }];

Object.assign(OBJ, {
  // vardagsrum
  sittpuff: { n: 'Sittpuff Knubbis', cat: 'vardagsrum', pr: 110, w: 1, d: 1, b: 1, draw: 'pouf', cols: ['#f2a541', '#7fd3c9', '#ff7eb6', '#a05bd6'], use: SEAT_IN(.5), it: ['sitta'], seat: 1, d2: 'Liten rund puff att slå sig ner på.' },
  sacco: { n: 'Saccosäck Plopp', cat: 'vardagsrum', pr: 260, w: 1, d: 1, b: 1, draw: 'beanbag', cols: ['#e2553f', '#5b6cff', '#5fbf6f', '#3b3b48'], use: [{ a: [.5, 1.5], p: [.5, .55], f: [0, 1], pose: 'sit' }], it: ['sitta'], seat: 1, d2: 'Sjunk ner och ta det lugnt.' },
  gungstol: { n: 'Gungstol Farmor', cat: 'vardagsrum', lv: 2, pr: 640, w: 1, d: 1, b: 2, draw: 'rocker', cols: ['#7a1f3d', '#2f6f5f', '#c98a3f'], use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }], it: ['vagga', 'sitta'], seat: 1, d2: 'Gunga sakta fram och tillbaka. Extra skönt för komforten.' },
  tvbank: { n: 'Tv-bänk Låg', cat: 'vardagsrum', pr: 300, w: 2, d: 1, b: 1, draw: 'tvbench', cols: ['#f4f1ea', '#3b3b48', '#c98d5a'], surf: 14, d2: 'Låg bänk med lådor – ställ tv:n ovanpå.' },
  vitrin: { n: 'Vitrinskåp Kristall', cat: 'vardagsrum', lv: 3, pr: 1300, w: 1, d: 1, b: 4, draw: 'vitrine', cols: ['#6b3f26', '#f4f1ea', '#2e2e36'], d2: 'Glasskåp med fint porslin och belysning.' },
  kakelugn: { n: 'Kakelugn Gustav', cat: 'vardagsrum', lv: 3, pr: 2600, w: 1, d: 1, b: 5, draw: 'stove2', cols: ['#f4f1ea', '#cfe3ef', '#f3d9c4'], light: 1, use: [{ a: [.5, 1.5], p: [.5, 1.4], f: [0, -1], pose: 'stand' }], it: ['brasa'], d2: 'Klassisk kakelugn med sprakande eld. Mysigt på kvällen.' },
  oppenspis: { n: 'Öppen spis Glöd', cat: 'vardagsrum', lv: 2, pr: 1500, w: 2, d: 1, b: 4, draw: 'fireplace', cols: ['#b8b2a8', '#a8503a', '#3b3b48'], light: 1, use: [{ a: [1, 1.5], p: [1, 1.4], f: [0, -1], pose: 'stand' }], it: ['brasa'], d2: 'Tegelspis med knastrande eld. Mys för hela familjen.' },
  skivspelare: { n: 'Skivspelare Retro', cat: 'vardagsrum', lv: 2, pr: 720, w: 1, d: 1, b: 2, draw: 'recordplayer', cols: ['#c98d5a', '#3b3b48', '#e2553f'], el: 1, use: [{ a: [.5, 1.5], p: [.5, 1.5], f: [0, -1], pose: 'stand' }], it: ['vinyl', 'dansa'], d2: 'Lägg på en skiva och njut av det varma knastret.' },
  // sovrum
  sminkbord: { n: 'Sminkbord Glamour', cat: 'sovrum', lv: 2, pr: 780, w: 1, d: 1, b: 2, draw: 'vanity', cols: ['#f4f1ea', '#ff7eb6', '#c98d5a'], use: [{ a: [.5, 1.5], p: [.5, 1.15], f: [0, -1], pose: 'sit' }], it: ['sminka'], d2: 'Bord med spegel och lampor. Fixa till sig och träna charm.' },
  spegel: { n: 'Helkroppsspegel', cat: 'sovrum', pr: 260, w: 1, d: 1, b: 1, draw: 'mirror', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'], use: [{ a: [.5, 1.5], p: [.5, 1.3], f: [0, -1], pose: 'stand' }], it: ['klader', 'spegla'], d2: 'Prova kläder och öva charm framför spegeln.' },
  koffert: { n: 'Koffert Resväska', cat: 'sovrum', pr: 240, w: 1, d: 1, b: 2, draw: 'trunk', cols: ['#8a5a3a', '#2f6f5f', '#7a1f3d'], surf: 15, d2: 'Gammal sjömanskista att förvara saker i.' },
  // kök
  barstol: { n: 'Barstol Hög', cat: 'kok', pr: 150, w: 1, d: 1, b: 0, draw: 'barstool', cols: ['#e2553f', '#3b3b48', '#f6d04d', '#5fbf6f'], use: SEAT_IN(.5), it: ['sitta'], seat: 1, sz: 28, d2: 'Hög pall till köksön eller baren.' },
  mikro: { n: 'Mikrovågsugn Plingen', cat: 'kok', pr: 320, w: 1, d: 1, b: 0, draw: 'microwave', cols: ['#f4f1ea', '#3b3b48', '#e2553f'], el: 1, surf: 24, use: STAND_FRONT, it: ['mikra'], d2: 'Snabb mat när man har bråttom. Pling!' },
  koksoe: { n: 'Köksö Samling', cat: 'kok', lv: 2, pr: 900, w: 2, d: 1, b: 2, draw: 'island', cols: ['#f4f1ea', '#2f6f5f', '#3b3b48'], surf: 24, d2: 'Rymlig köksö med marmorskiva och hyllor.' },
  // badrum
  tvattmaskin: { n: 'Tvättmaskin Snurr', cat: 'badrum', pr: 680, w: 1, d: 1, b: 0, draw: 'washer', cols: ['#f4f1ea', '#cfd6e0'], el: 1, surf: 22, use: STAND_FRONT, it: ['tvatta_klader'], d2: 'Ren tvätt doftar gott och ger en bättre känsla.' },
  handdukstork: { n: 'Handdukstork Varm', cat: 'badrum', pr: 220, w: 1, d: 1, b: 1, draw: 'towelrack', cols: ['#7fd3c9', '#ff7eb6', '#f6d04d'], d2: 'Varma mjuka handdukar – lyxigt efter duschen.' },
  // hobby
  symaskin: { n: 'Symaskin Nålen', cat: 'hobby', lv: 2, pr: 690, w: 1, d: 1, b: 1, draw: 'sewing', cols: ['#f4f1ea', '#e2553f', '#5b6cff'], use: [{ a: [.5, 1.5], p: [.5, 1.15], f: [0, -1], pose: 'sit' }], it: ['sy'], d2: 'Sy egna kläder och träna kreativitet.' },
  // barn
  ritbord: { n: 'Ritbord Krita', cat: 'barn', pr: 180, w: 1, d: 1, b: 1, draw: 'drawtable', cols: ['#5fbf6f', '#f6d04d', '#3fa7d6'], kid: 1, use: [{ a: [.5, 1.5], p: [.5, 1.2], f: [0, -1], pose: 'sit' }], it: ['rita'], d2: 'Kritor och papper för små konstnärer.' },
  gunghast: { n: 'Gunghäst Pålle', cat: 'barn', pr: 260, w: 1, d: 1, b: 1, draw: 'rockhorse', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'], kid: 1, use: [{ a: [.5, 1.5], p: [.5, .5], f: [1, 0], pose: 'sit' }], it: ['gunghast'], d2: 'Hoppa upp och rid iväg!' },
  laktalt: { n: 'Lektält Indian', cat: 'barn', pr: 300, w: 1, d: 1, b: 2, draw: 'playtent', cols: ['#f6d04d', '#ff7eb6', '#7fd3c9'], kid: 1, use: STAND_FRONT, it: ['tittut', 'leka'], d2: 'Ett eget litet gömställe med kuddar och slingor.' },
  // dekor
  golvur: { n: 'Golvur Moramora', cat: 'dekor', lv: 3, pr: 1700, w: 1, d: 1, b: 4, draw: 'grandclock', cols: ['#f4f1ea', '#cfe3ef', '#6b3f26'], d2: 'Ståtligt moraur som tickar och slår.' },
  vaggklocka: { n: 'Väggklocka Tiden', cat: 'dekor', pr: 120, w: 1, d: 1, b: 1, draw: 'wallclock', cols: ['#e2553f', '#3b3b48', '#3fa7d6', '#f4f1ea'], walk: 1, wall: 1, d2: 'Visar den riktiga tiden i spelet.' },
  lavalampa: { n: 'Lavalampa Bubbel', cat: 'dekor', pr: 180, w: 1, d: 1, b: 2, draw: 'lavalamp', cols: ['#ff7eb6', '#f2a541', '#5fbf6f', '#a05bd6'], light: 1, d2: 'Långsamma bubblor i alla färger.' },
  kaktus: { n: 'Kaktus Taggen', cat: 'dekor', pr: 70, w: 1, d: 1, b: 1, draw: 'cactus', cols: ['#e08a5f', '#f4f1ea', '#3fa7d6'], use: STAND_FRONT, it: ['vattna'], plant: 1, d2: 'Tålig kaktus som blommar när den sköts om.' },
  golvvas: { n: 'Golvvas Pampas', cat: 'dekor', lv: 2, pr: 340, w: 1, d: 1, b: 3, draw: 'floorvase', cols: ['#f4f1ea', '#3b3b48', '#c98d5a'], d2: 'Hög vas med fluffigt pampasgräs.' },
  // ute
  solstol: { n: 'Solstol Riviera', cat: 'ute', pr: 280, w: 1, d: 2, b: 1, draw: 'sunlounger', cols: ['#3fa7d6', '#e2553f', '#5fbf6f', '#f6d04d'], use: [{ a: [1.5, 1], p: [.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sola'], d2: 'Ligg i solen och slappna av.' },
  parasoll: { n: 'Parasoll Skugga', cat: 'ute', pr: 220, w: 1, d: 1, b: 2, draw: 'parasol', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d04d'], walk: 1, d2: 'Randigt parasoll som ger skön skugga.' },
  eldstad: { n: 'Eldstad Lägerglöd', cat: 'ute', lv: 2, pr: 560, w: 1, d: 1, b: 2, draw: 'firepit', cols: ['#8a8a94', '#6b3f26'], light: 1, use: [{ a: [.5, 1.5], p: [.5, 1.4], f: [0, -1], pose: 'stand' }], it: ['brasa'], d2: 'Samlas runt elden när det blir kväll.' },
  fagelbad: { n: 'Fågelbad Plask', cat: 'ute', pr: 190, w: 1, d: 1, b: 2, draw: 'birdbath', cols: ['#cfc8bc', '#9fb3a0'], d2: 'Små fåglar kommer och badar.' },
  // enkla saker för en liten lägenhet (budgethuset på Granvägen): krokar i hallen, spegel på toan, överskåp och en liten tv
  sang90: { n: 'Säng 90 cm Kompis', cat: 'sovrum', pr: 350, w: 1, d: 2, b: 1, draw: 'bed', cols: ['#9fb4c8', '#c98d7a', '#a8c49a', '#d8c08a'],
    use: [{ a: [[1.5, 1.2], [-.5, 1.2]], p: [.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur'], d2: 'En smal säng för en. Går att bädda från båda sidor.' },
  kladkrokar: { n: 'Klädkrokar Hallen', cat: 'sovrum', pr: 60, w: 1, d: 1, b: 1, draw: 'hooks', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'], walk: 1, wall: 1, d2: 'En list med krokar på väggen. Här hänger jackan och halsduken.' },
  vaggspegel: { n: 'Väggspegel Liten', cat: 'badrum', pr: 90, w: 1, d: 1, b: 1, draw: 'wallmirror', cols: ['#f4f1ea', '#c98d5a', '#3b3b48'], walk: 1, wall: 1, d2: 'En liten spegel med hylla. Häng den ovanför handfatet.' },
  overskap: { n: 'Överskåp Kök', cat: 'kok', pr: 140, w: 1, d: 1, b: 1, draw: 'wallcab', cols: ['#f4f1ea', '#efe0a8', '#b98a5a', '#bfe0c0'], walk: 1, wall: 1, d2: 'Ett skåp på väggen för tallrikar och glas.' },
  tv_liten: { n: 'Tv Liten på bänk', cat: 'vardagsrum', pr: 380, w: 1, d: 1, b: 1, draw: 'smalltv', cols: ['#b98a5a', '#f4f1ea', '#3b3b48'],
    use: [{ a: [.5, 2.5], p: [.5, 2.5], f: [0, -1], pose: 'stand' }], it: ['tv', 'tvspel'], el: 1, d2: 'En liten tv på en enkel bänk. Billig och lagom till en etta.' },
  kakel_vagg: { n: 'Kakel bakom bänken', cat: 'kok', pr: 90, w: 1, d: 1, b: 1, draw: 'backsplash', cols: ['#f4f4f2', '#9fc7d8', '#e8d9a8', '#c8dcb8', '#d9a77a', '#e6b8c0'], walk: 1, wall: 1, d2: 'Kakelplattor på väggen ovanför bänken och spisen.' },
  dusch_draperi: { n: 'Dusch med draperi', cat: 'badrum', pr: 380, w: 1, d: 1, b: 0, draw: 'curtainshower', cols: ['#f4f1ea', '#7fb8e0', '#f2a6c0', '#f6d04d', '#9fd08a', '#e0874a'],
    use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'stand' }], it: ['dusch'], d2: 'En enkel duschhörna med ett duschdraperi. Billigare än en glasdusch.' },
  gardin: { n: 'Gardiner Enkla', cat: 'dekor', pr: 120, w: 1, d: 1, b: 1, draw: 'curtains', cols: ['#f4f1ea', '#e8c86a', '#a86a3a', '#9fc7d8', '#e9a0b0', '#a8c49a'], walk: 1, wall: 1, d2: 'Två gardinlängder på en stång. Häng dem vid ett fönster.' },
  persienn: { n: 'Persienn', cat: 'dekor', pr: 90, w: 1, d: 1, b: 1, draw: 'blinds', cols: ['#f4f1ea', '#d8d8d4', '#e8dcc0'], walk: 1, wall: 1, d2: 'En halvt neddragen persienn. Häng den vid ett fönster.' },
  vagghylla: { n: 'Vägghylla Enkel', cat: 'dekor', pr: 80, w: 1, d: 1, b: 1, draw: 'wallshelf', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'], walk: 1, wall: 1, d2: 'En enkel hylla på två konsoler.' },
  golvlampa_kal: { n: 'Golvlampa utan kupa', cat: 'dekor', pr: 60, w: 1, d: 1, b: 0, draw: 'barelamp', cols: ['#3b3b48', '#c98d5a', '#f4f1ea'], light: 1, d2: 'Någon har tappat bort kupan. Glödlampan lyser ändå.' },
  matbord_duk: { n: 'Bord med virkad duk', cat: 'kok', pr: 320, w: 1, d: 1, b: 1, draw: 'doilytable', cols: ['#c98d5a', '#8a5a3b', '#f4f1ea'], surf: 21, table: 1, d2: 'Ett litet bord med en virkad duk och en vas.' },
  // slitage som följer med lägenheten (går inte att köpa; sälj det för att laga)
  vaggflack: { n: 'Fläck på tapeten', cat: 'dekor', pr: 0, w: 1, d: 1, b: 0, draw: 'wallstain', nobuy: 1, cols: ['#8a6a3a'], walk: 1, wall: 1, d2: 'En gammal fläck. Sälj den för att tvätta bort den.' },
  fuktflack: { n: 'Fuktfläck i taket', cat: 'dekor', pr: 0, w: 1, d: 1, b: 0, draw: 'dampstain', nobuy: 1, cols: ['#a89060'], walk: 1, wall: 1, d2: 'En brun fuktfläck högt upp på väggen. Sälj den för att laga.' },
  kakelspricka: { n: 'Spricka i kaklet', cat: 'dekor', pr: 0, w: 1, d: 1, b: 0, draw: 'crackedtile', nobuy: 1, cols: ['#f4f4f2'], walk: 1, wall: 1, d2: 'En kakelplatta har spruckit. Sälj den för att byta.' },
  tavelkrok: { n: 'Tavelkrok', cat: 'dekor', pr: 0, w: 1, d: 1, b: 0, draw: 'nailhook', nobuy: 1, cols: ['#8a8a94'], walk: 1, wall: 1, d2: 'En spik i väggen där någon har haft en tavla.' },
  troskel: { n: 'Sliten tröskel', cat: 'dekor', pr: 0, w: 1, d: 1, b: 0, draw: 'threshold', nobuy: 1, cols: ['#b98a5a'], walk: 1, floor: 1, d2: 'Nött av många års fötter. Sälj den för att byta.' },
  rora: { n: 'Röra på golvet', cat: 'dekor', pr: 0, w: 1, d: 1, b: 0, draw: 'mess', nobuy: 1, cols: ['#e2553f', '#3fa7d6', '#5fbf6f'], walk: 1, floor: 1, d2: 'Pizzakartonger, en tröja och en läskburk. Sälj den för att städa.' }
});

// hjälp: liten flamma
function mbFlame(c, x, y, s, t) {
  for (let i = 0; i < 3; i++) {
    const k = [1, .7, .45][i], f = Math.sin(t * 9 + i * 2) * 1.2;
    c.fillStyle = ['#ff7a2a', '#ffb43a', '#fff1a8'][i];
    c.beginPath(); c.moveTo(x - 6 * s * k, y);
    c.quadraticCurveTo(x - 5 * s * k + f, y - 10 * s * k, x + f * 1.5, y - (16 + Math.sin(t * 7 + i) * 2) * s * k);
    c.quadraticCurveTo(x + 5 * s * k + f, y - 10 * s * k, x + 6 * s * k, y);
    c.closePath(); c.fill();
  }
}
const mbFireOn = o => mbEvening() || using(o);

Object.assign(DRAW, {
  pouf(B, o, D, col) {
    B.cyl(.5, .5, 0, .3, 13, col, { cap: shade(col, .15), deco: (c, x, y, rx, ry) => { c.strokeStyle = shade(col, -.25); c.lineWidth = 1; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(x, y + i * 3, rx, ry, 0, .1, Math.PI - .1); c.stroke(); } } });
    B.ball(.5, .5, 13, .05, shade(col, -.3), { squash: .5 });
  },
  beanbag(B, o, D, col) {
    B.ball(.5, .55, 0, .38, col, { squash: .55 });
    B.ball(.5, .3, 8, .3, shade(col, -.08), { squash: .75 });
  },
  rocker(B, o, D, col) {
    const L = LX(D), r = using(o) ? Math.sin(R.time * 2.2) * 3 : 0;
    B.custom(.1, .1, .8, .8, 0, 4, (c, P) => { c.strokeStyle = shade(L.wood, -.3); c.lineWidth = 2.5; for (const u of [.2, .8]) { c.beginPath(); const a = P(u, .05, 4 + r), m = P(u, .5, 0), b = P(u, .95, 4 - r); c.moveTo(...a); c.quadraticCurveTo(m[0], m[1] + 3, ...b); c.stroke(); } });
    for (const u of [.2, .74]) for (const v of [.25, .7]) B.box(u, v, 2, .06, .06, 12 + (v < .5 ? r * .5 : -r * .5), L.wood);
    B.box(.18, .2, 14, .64, .62, 5, col, [B.rect('top', .24, .3, .76, .76, 19, 19, shade(col, .2), { s: 0 })]);
    B.box(.18, .12 - r * .01, 14, .64, .08, 38, L.wood, [tufts('back', .26, .74, .12, 22, 46, 2, col)]);
    B.box(.14, .25, 26, .06, .55, 3, L.wood); B.box(.8, .25, 26, .06, .55, 3, L.wood);
  },
  tvbench(B, o, D, col) {
    const L = LX(D);
    legs4(B, D.w, 1, 4, DARK, .12, .05);
    B.box(.05, .2, 4, D.w - .1, .7, 10, col, [
      B.rect('front', .1, .9, .95, .9, 5.5, 12.5, shade(col, -.08), { s: 1, lw: 1 }),
      B.rect('front', 1.05, .9, 1.9, .9, 5.5, 12.5, shade(col, -.08), { s: 1, lw: 1 }),
      B.rect('front', .45, .9, .6, .9, 10, 11, L.metal, { s: 0 }), B.rect('front', 1.4, .9, 1.55, .9, 10, 11, L.metal, { s: 0 })
    ]);
  },
  vitrine(B, o, D, col) {
    const L = LX(D);
    B.box(.12, .2, 0, .76, .6, 6, col);
    B.box(.12, .2, 6, .76, .6, 58, 'rgba(190,225,245,.35)', [{ f: 'front', fn: (c, P) => {
      for (const z of [20, 36, 50]) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(...P(.12, .8, z)); c.lineTo(...P(.88, .8, z)); c.stroke(); }
      const cols = ['#f4f1ea', '#3fa7d6', '#e8b931', '#ff7eb6'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const [x, y] = P(.25 + i * .25, .6, [8, 22, 38][r]); c.fillStyle = cols[(r + i) % 4]; c.beginPath(); c.ellipse(x, y - 5, 3.5, 5, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.stroke(); }
      c.fillStyle = 'rgba(255,240,190,.35)'; poly(c, [P(.14, .8, 56), P(.86, .8, 56), P(.86, .8, 62), P(.14, .8, 62)], c.fillStyle, null);
    } }, { f: 'front', pts: [[.5, .8, 6], [.5, .8, 64]], c: col, s: 1 }]);
    B.box(.1, .18, 64, .8, .64, 5, col, L.trim ? [goldLine('front', .1, .82, .9, .82, 66, 67, L.trim)] : []);
  },
  stove2(B, o, D, col) {
    const on = mbFireOn(o);
    B.box(.15, .15, 0, .7, .7, 6, shade(col, -.1));
    B.box(.18, .18, 6, .64, .64, 64, col, [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.2); c.lineWidth = .8;
      for (let z = 12; z < 70; z += 8) { c.beginPath(); c.moveTo(...P(.18, .82, z)); c.lineTo(...P(.82, .82, z)); c.stroke(); }
      for (let z = 6; z < 70; z += 8) for (let u = .18; u < .82; u += .16) { const zz = z + (((u - .18) / .16) % 2 ? 4 : 0); if (zz > 68) continue; const [x, y] = P(u + .08, .82, zz); c.fillStyle = 'rgba(60,110,160,.45)'; c.beginPath(); c.arc(x, y - 2, 1.4, 0, 7); c.fill(); }
      poly(c, [P(.36, .82, 16), P(.64, .82, 16), P(.64, .82, 32), P(.36, .82, 32)], '#d8b56a', '#8a6d2a', 1.2);
      poly(c, [P(.39, .82, 18), P(.61, .82, 18), P(.61, .82, 30), P(.39, .82, 30)], on ? '#3a1a10' : '#2a2a30', null);
      if (on) { const [x, y] = P(.5, .82, 18); mbFlame(c, x, y, .55, R.time); }
    } }]);
    B.box(.15, .15, 70, .7, .7, 4, shade(col, -.06));
    B.box(.22, .22, 74, .56, .56, 6, shade(col, .05), [B.rect('top', .22, .22, .78, .78, 80, 80, '#d8b56a', { s: 1, lw: 1 })]);
  },
  fireplace(B, o, D, col) {
    const on = mbFireOn(o);
    B.box(0, .3, 0, 2, .7, 4, '#6e6e78');
    B.box(.1, .1, 4, 1.8, .55, 46, col, [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = 'rgba(90,40,30,.35)'; c.lineWidth = .7;
      for (let z = 8; z < 50; z += 5) { c.beginPath(); c.moveTo(...P(.1, .65, z)); c.lineTo(...P(1.9, .65, z)); c.stroke(); }
      poly(c, [P(.55, .65, 4), P(1.45, .65, 4), P(1.45, .65, 28), P(1.25, .65, 34), P(.75, .65, 34), P(.55, .65, 28)], '#1d1214', null);
      if (on) {
        c.fillStyle = 'rgba(255,140,40,.25)'; c.beginPath(); const [gx, gy] = P(1, .65, 12); c.ellipse(gx, gy, 26, 14, 0, 0, 7); c.fill();
        c.strokeStyle = '#6b3f26'; c.lineWidth = 3; c.beginPath(); c.moveTo(...P(.7, .65, 6)); c.lineTo(...P(1.3, .65, 8)); c.stroke();
        const [x, y] = P(.85, .65, 7), [x2, y2] = P(1.15, .65, 7); mbFlame(c, x, y, .8, R.time); mbFlame(c, x2, y2, .65, R.time + 1.7);
      }
    } }]);
    B.box(0, .05, 46, 2, .7, 4, col === '#b8b2a8' ? '#e8e2d6' : shade(col, .25));
    B.box(.3, .2, 50, .1, .08, 10, '#d8b56a'); B.box(1.55, .2, 50, .12, .1, 6, '#5fbf6f');
    B.ball(1.61, .25, 57, .08, '#4fae5c');
  },
  recordplayer(B, o, D, col) {
    const L = LX(D);
    legs4(B, 1, 1, 14, DARK, .15, .05);
    const spin = o.on ? R.time * 4 : 0;
    B.box(.12, .15, 14, .76, .7, 16, col, [B.rect('front', .18, .85, .82, .85, 17, 27, shade(col, -.15), { s: 1, lw: .8 }), B.rect('top', .16, .3, .84, .82, 30, 30, shade(col, -.3), { s: 1, lw: .8 }), { f: 'top', fn: (c, P) => {
      const [x, y] = P(.45, .56, 30); c.fillStyle = '#16161c'; c.beginPath(); c.ellipse(x, y, 12, 6, 0, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = .8; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = .6; for (const r of [5, 8, 10.5]) { c.beginPath(); c.ellipse(x, y, r, r / 2, 0, spin, spin + 2.2); c.stroke(); }
      c.fillStyle = '#e2553f'; c.beginPath(); c.ellipse(x, y, 3, 1.5, 0, 0, 7); c.fill();
      const [kx, ky] = P(.78, .76, 30); c.fillStyle = o.on ? '#5fdf7f' : '#888'; c.beginPath(); c.arc(kx, ky, 1.2, 0, 7); c.fill();
      const [ax, ay] = P(.76, .36, 30), [bx, by] = P(.58, .5, 33); c.strokeStyle = '#c9ced6'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ax, ay - 5); c.lineTo(bx, by); c.stroke();
    } }]);
    B.custom(.14, .15, .72, .2, 30, 40, (c, P) => { for (let i = 0; i < 5; i++) { const [x, y] = P(.22 + i * .12, .22, 30); c.fillStyle = ['#e2553f', '#3fa7d6', '#f6d04d', '#5fbf6f', '#a05bd6'][i]; c.fillRect(x - 1.5, y - 10, 3, 10); } });
  },
  vanity(B, o, D, col) {
    const L = LX(D);
    legs4(B, 1, 1, 24, shade(col, -.15), .1, .06);
    B.box(.08, .1, 24, .84, .55, 4, col, [B.rect('front', .3, .65, .7, .65, 25, 27, L.metal, { s: 0 })]);
    B.box(.2, .12, 28, .6, .05, 34, shade(col, -.1), [{ f: 'front', fn: (c, P) => {
      c.fillStyle = '#d4eaf6'; c.beginPath(); const [x, y] = P(.5, .17, 45); c.ellipse(x, y, 14, 15, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x - 4, y - 4, 3, 6, .4, 0, 7); c.fill();
      for (let i = 0; i < 7; i++) { const a = Math.PI * (.05 + i * .15), [bx, by] = P(.5 + Math.cos(a) * .27, .17, 45 + Math.sin(a) * 16); c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(bx, by, 1.8, 0, 7); c.fill(); }
    } }]);
    B.box(.18, .35, 28, .07, .07, 6, '#e2553f'); B.box(.28, .38, 28, .06, .06, 4, '#ff7eb6'); B.box(.7, .32, 28, .1, .1, 5, '#a05bd6');
    B.cyl(.5, 1.05, 0, .16, 14, shade(col, -.1), { cap: '#ff7eb6' });
  },
  mirror(B, o, D, col) {
    B.box(.25, .3, 0, .5, .25, 3, shade(col, -.2));
    B.box(.28, .38, 3, .44, .06, 66, col, [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.31, .44, 6), P(.69, .44, 6), P(.69, .44, 66), P(.31, .44, 66)], '#cfe6f3', null);
      c.fillStyle = 'rgba(255,255,255,.55)'; poly(c, [P(.36, .44, 30), P(.44, .44, 30), P(.6, .44, 62), P(.52, .44, 62)], c.fillStyle, null);
      c.fillStyle = 'rgba(255,255,255,.3)'; poly(c, [P(.34, .44, 12), P(.38, .44, 12), P(.48, .44, 32), P(.44, .44, 32)], c.fillStyle, null);
    } }]);
  },
  trunk(B, o, D, col) {
    B.box(.12, .22, 0, .76, .56, 13, col, [
      B.rect('front', .12, .78, .88, .78, 6, 7.5, '#3b3b48', { s: 0 }),
      B.rect('front', .25, .78, .3, .78, 0, 13, '#3b3b48', { s: 0 }), B.rect('front', .7, .78, .75, .78, 0, 13, '#3b3b48', { s: 0 }),
      B.rect('front', .46, .78, .54, .78, 9, 13, '#d8b56a', { s: 1, lw: .6 })
    ]);
    B.custom(.12, .22, .76, .56, 13, 18, (c, P) => {
      const pts = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI; pts.push(P(.12, .5 - Math.cos(a) * .28, 13 + Math.sin(a) * 4)); }
      for (let i = 6; i >= 0; i--) { const a = i / 6 * Math.PI; pts.push(P(.88, .5 - Math.cos(a) * .28, 13 + Math.sin(a) * 4)); }
      poly(c, pts, shade(col, .12), OUT, 1);
    });
  },
  barstool(B, o, D, col) {
    const L = LX(D);
    B.cyl(.5, .5, 0, .2, 2, L.metal); B.cyl(.5, .5, 2, .035, 24, L.metal);
    B.custom(.3, .3, .4, .4, 8, 9, (c, P) => { const [x, y] = P(.5, .5, 9); c.strokeStyle = L.metal; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y, 8, 4, 0, 0, 7); c.stroke(); });
    B.cyl(.5, .5, 24, .22, 4, col, { cap: shade(col, .2) });
  },
  microwave(B, o, D, col) {
    B.box(.08, .12, 0, .84, .76, 22, '#c98d5a', [B.rect('front', .14, .88, .86, .88, 3, 19, shade('#c98d5a', -.1), { s: 1, lw: 1 })]);
    B.box(.08, .12, 22, .84, .76, 2, '#3b3b48');
    B.box(.15, .2, 24, .7, .55, 15, col, [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.2, .75, 27), P(.62, .75, 27), P(.62, .75, 36), P(.2, .75, 36)], o.on ? '#ffd27a' : '#2a2e36', null);
      if (o.on) { const [x, y] = P(.41, .75, 30); c.fillStyle = '#c95a3a'; c.beginPath(); c.ellipse(x + Math.sin(R.time * 3) * 3, y, 4, 2, 0, 0, 7); c.fill(); }
      const [dx, dy] = P(.74, .75, 34); c.fillStyle = o.on ? '#5fdf7f' : '#e2553f'; c.font = 'bold 4px sans-serif'; c.fillText(o.on ? '0:' + String(59 - Math.floor(R.time * 4) % 60).padStart(2, '0') : '12:00', dx - 4, dy);
      for (let i = 0; i < 3; i++) { const [bx, by] = P(.74, .75, 31 - i * 2.5); c.fillStyle = '#9aa0aa'; c.fillRect(bx - 2, by - 1, 4, 1.4); }
    } }]);
  },
  island(B, o, D, col) {
    const L = LX(D);
    B.box(.05, .15, 0, D.w - .1, .7, 22, col, [
      B.rect('front', .12, .85, .95, .85, 3, 19, shade(col, -.08), { s: 1, lw: 1 }),
      B.rect('front', 1.05, .85, 1.88, .85, 3, 19, shade(col, -.08), { s: 1, lw: 1 }),
      B.rect('front', .4, .85, .65, .85, 15, 16, L.metal, { s: 0 }), B.rect('front', 1.35, .85, 1.6, .85, 15, 16, L.metal, { s: 0 })
    ]);
    B.box(0, .08, 22, D.w, .84, 3, '#efe6d6', [marble('top', 0, .08, D.w, .92, 25)]);
    B.ball(1.5, .45, 25, .1, '#e2553f', { squash: .5 }); B.ball(1.45, .42, 27, .05, '#f6d04d'); B.ball(1.56, .48, 27, .05, '#5fbf6f');
    B.box(.3, .35, 25, .3, .2, 2, '#c98d5a');
  },
  washer(B, o, D, col) {
    const spin = o.on ? R.time * 8 : 0;
    B.box(.1, .15, 0, .8, .7, 34, col, [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.1, .85, 28), P(.9, .85, 28), P(.9, .85, 34), P(.1, .85, 34)], shade(col, -.06), null);
      const [x, y] = P(.5, .85, 15); c.fillStyle = '#9aa4b2'; c.beginPath(); c.ellipse(x, y, 11, 10, 0, 0, 7); c.fill();
      c.fillStyle = o.on ? '#5aa3d8' : '#2f3a4a'; c.beginPath(); c.ellipse(x, y, 8, 7.4, 0, 0, 7); c.fill();
      if (o.on) { for (let i = 0; i < 4; i++) { const a = spin + i * 1.57; c.fillStyle = ['#e2553f', '#f6d04d', '#ff7eb6', '#f4f1ea'][i]; c.beginPath(); c.arc(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4, 2.2, 0, 7); c.fill(); } }
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(x - 3, y - 3, 2, 3, .5, 0, 7); c.fill();
      const [kx, ky] = P(.75, .85, 31); c.fillStyle = '#9aa0aa'; c.beginPath(); c.arc(kx, ky, 2, 0, 7); c.fill();
      const [lx, ly] = P(.25, .85, 31); c.fillStyle = o.on ? '#5fdf7f' : '#888'; c.beginPath(); c.arc(lx, ly, 1.2, 0, 7); c.fill();
    } }]);
  },
  towelrack(B, o, D, col) {
    const M = LX(D).metal;
    B.box(.2, .4, 0, .05, .05, 50, M); B.box(.75, .4, 0, .05, .05, 50, M);
    for (const z of [18, 30, 42]) B.box(.2, .41, z, .6, .03, 1.5, M);
    B.box(.24, .43, 30, .52, .04, 14, col, [B.rect('front', .24, .47, .76, .47, 34, 36, shade(col, -.2), { s: 0 })]);
    B.box(.27, .43, 20, .46, .04, 10, shade(col, .25));
    B.box(.2, .38, 0, .6, .12, 2, shade(M, -.2));
  },
  sewing(B, o, D, col) {
    const L = LX(D), busy = using(o);
    legs4(B, 1, 1, 24, DARK, .12, .05);
    B.box(.08, .2, 24, .84, .6, 3, L.wood);
    B.box(.2, .35, 27, .6, .3, 4, col);
    B.box(.62, .35, 31, .18, .3, 12, col, [B.rect('front', .62, .65, .8, .65, 34, 39, '#e2553f', { s: 0 })]);
    B.box(.2, .38, 41, .6, .24, 5, col, [B.rect('front', .25, .62, .55, .62, 42, 45, '#5b6cff', { s: 0 })]);
    B.box(.27, .45, 33 + (busy ? Math.sin(R.time * 30) * 1.5 : 0), .03, .03, 8, '#9aa0aa');
    B.cyl(.7, .5, 46, .05, 4, '#ff7eb6');
    B.box(.2, .4, 27.2, .38, .4, .5, busy ? '#7fd3c9' : '#f6d04d');
    B.cyl(.5, 1.05, 0, .14, 14, '#3b3b48', { cap: '#555' });
  },
  drawtable(B, o, D, col) {
    legs4(B, 1, 1, 14, shade(col, -.2), .15, .06);
    B.box(.12, .15, 14, .76, .6, 3, col, [B.rect('top', .18, .22, .64, .64, 17, 17, '#fffaf0', { s: 1, lw: .6 }), { f: 'top', fn: (c, P) => {
      c.lineWidth = 1.4; const cs = ['#e2553f', '#3fa7d6', '#5fbf6f'];
      for (let i = 0; i < 3; i++) { c.strokeStyle = cs[i]; c.beginPath(); for (let k = 0; k <= 6; k++) { const [x, y] = P(.23 + k * .06, .32 + i * .1 + Math.sin(k + i) * .03, 17); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      const [sx, sy] = P(.56, .3, 17); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(sx, sy, 3, 0, 7); c.fill();
    } }]);
    B.custom(.66, .2, .2, .5, 17, 19, (c, P) => { for (let i = 0; i < 4; i++) { const [x, y] = P(.72 + (i % 2) * .05, .3 + i * .09, 17); c.fillStyle = ['#e2553f', '#3fa7d6', '#f6d04d', '#a05bd6'][i]; c.fillRect(x - 4, y - 1.2, 8, 2.4); } });
    B.box(.3, .95, 0, .4, .3, 8, shade(col, .1));
  },
  rockhorse(B, o, D, col) {
    const r = using(o) ? Math.sin(R.time * 4) * 3 : 0, wood = '#c98d5a';
    B.custom(.05, .2, .9, .6, 0, 5, (c, P) => { c.strokeStyle = shade(wood, -.25); c.lineWidth = 2.5; for (const v of [.32, .68]) { c.beginPath(); const a = P(.05, v, 5 + r), m = P(.5, v, 0), b = P(.95, v, 5 - r); c.moveTo(...a); c.quadraticCurveTo(m[0], m[1] + 3, ...b); c.stroke(); } });
    for (const u of [.25, .7]) for (const v of [.32, .62]) B.box(u, v, 2, .05, .05, 10 + (u < .5 ? r * .6 : -r * .6), wood);
    B.box(.2, .35, 12, .6, .3, 8, col);
    B.box(.32, .36, 19, .3, .28, 2, '#e2553f');
    B.box(.72, .38, 16 - r * .4, .14, .24, 12, col);
    B.box(.78, .38, 26 - r * .4, .2, .22, 7, col, [B.rect('top', .78, .38, .98, .6, 33 - r * .4, 33 - r * .4, shade(col, -.05), { s: 0 })]);
    B.custom(.7, .3, .3, .4, 20, 34, (c, P) => { const [x, y] = P(.92, .62, 30 - r * .4); c.fillStyle = '#222'; c.beginPath(); c.arc(x, y, 1.2, 0, 7); c.fill(); c.fillStyle = '#6b3f26'; for (let i = 0; i < 4; i++) { const [mx, my] = P(.73 - i * .03, .5, 30 - i * 3 - r * .4); c.beginPath(); c.ellipse(mx, my, 2.5, 3.5, 0, 0, 7); c.fill(); } });
    B.box(.14, .45, 15, .08, .1, 8, '#6b3f26');
  },
  playtent(B, o, D, col) {
    B.custom(.05, .05, .9, .9, 0, 58, (c, P) => {
      const top = P(.5, .5, 58), A = P(.08, .92, 0), Bp = P(.92, .92, 0), C = P(.92, .08, 0);
      poly(c, [top, Bp, C], shade(col, -.15), OUT, 1);
      poly(c, [top, A, Bp], col, OUT, 1);
      const m = P(.5, .92, 0), dl = P(.33, .92, 0), dr = P(.67, .92, 0), dt = P(.5, .92, 30);
      poly(c, [dt, dl, dr], '#3b2a2a', null);
      poly(c, [dt, dl, P(.38, .92, 0), P(.47, .92, 22)], '#ff7eb6', null);
      c.strokeStyle = '#c98d5a'; c.lineWidth = 2; for (const u of [.42, .5, .58]) { c.beginPath(); c.moveTo(...top); const [x, y] = P(u, .5, 66); c.lineTo(x, y); c.stroke(); }
      const fl = ['#e2553f', '#3fa7d6', '#5fbf6f', '#f6d04d']; for (let i = 0; i < 4; i++) { const [x, y] = P(.2 + i * .18, .92, 14 + (i % 2) * 2); c.fillStyle = fl[i]; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y); c.lineTo(x, y + 4); c.fill(); }
      void m;
    });
  },
  grandclock(B, o, D, col) {
    const L = LX(D), wood = L.wood, mins = minOfDay(G.t), h = (mins / 60) % 12, m = mins % 60;
    B.box(.22, .3, 0, .56, .45, 6, shade(wood, -.15));
    B.box(.28, .34, 6, .44, .36, 46, wood, [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.36, .7, 12), P(.64, .7, 12), P(.64, .7, 46), P(.36, .7, 46)], 'rgba(30,20,10,.55)', null);
      const sw = Math.sin(R.time * 3) * .08, [px, py] = P(.5, .7, 46), [bx, by] = P(.5 + sw, .7, 20);
      c.strokeStyle = '#d8b56a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px, py); c.lineTo(bx, by); c.stroke();
      c.fillStyle = GOLD; c.beginPath(); c.arc(bx, by, 4, 0, 7); c.fill();
    } }]);
    B.box(.22, .3, 52, .56, .45, 22, wood, [{ f: 'front', fn: (c, P) => {
      const [x, y] = P(.5, .75, 63); c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.strokeStyle = '#d8b56a'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#333'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillRect(x + Math.sin(a) * 7 - .5, y - Math.cos(a) * 7 - .5, 1, 1); }
      c.strokeStyle = '#222'; c.lineWidth = 1.4; const ha = h / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ha) * 4.5, y - Math.cos(ha) * 4.5); c.stroke();
      c.lineWidth = .9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ma) * 7, y - Math.cos(ma) * 7); c.stroke();
    } }]);
    B.custom(.22, .3, .56, .45, 74, 84, (c, P) => { poly(c, [P(.22, .75, 74), P(.78, .75, 74), P(.5, .75, 84)], shade(wood, .1), OUT, 1); });
    B.ball(.5, .55, 83, .04, GOLD);
  },
  hooks(B, o, D, col) {
    B.box(.1, 0, 50, .8, .05, 5, col);
    for (const u of [.22, .5, .78]) B.box(u - .025, .05, 49, .05, .06, 3, '#3b3b48');
    // en jacka och en halsduk på krokarna
    B.box(.14, .06, 26, .2, .07, 24, '#4a6a8a', [B.rect('front', .24, .13, .24, .13, 28, 48, shade('#4a6a8a', -.25), { s: 0 })]);
    B.box(.46, .06, 36, .08, .05, 14, '#e2553f');
  },
  wallmirror(B, o, D, col) {
    B.box(.24, 0, 38, .52, .05, 26, col, [{ f: 'front', fn: (c, P) => {
      poly(c, [P(.28, .05, 41), P(.72, .05, 41), P(.72, .05, 61), P(.28, .05, 61)], '#cfe6f3', null);
      c.fillStyle = 'rgba(255,255,255,.55)'; poly(c, [P(.34, .05, 46), P(.4, .05, 46), P(.52, .05, 58), P(.46, .05, 58)], c.fillStyle, null);
    } }]);
    B.box(.26, .05, 35, .48, .12, 2.5, col);
    B.box(.32, .08, 37.5, .06, .06, 5, '#7fd3c9'); B.box(.62, .08, 37.5, .05, .05, 7, '#ff7eb6');
  },
  wallcab(B, o, D, col) {
    B.box(.04, 0, 44, .92, .36, 22, col, [B.rect('front', .5, .36, .5, .36, 45, 65, shade(col, -.25), { s: 0 }),
      B.rect('front', .4, .36, .44, .36, 47, 51, '#8a8a94', { s: 0 }), B.rect('front', .56, .36, .6, .36, 47, 51, '#8a8a94', { s: 0 })]);
  },
  smalltv(B, o, D, col) {
    const on = o.on && G.power;
    B.box(.1, .25, 0, .8, .5, 14, col, [B.rect('front', .14, .75, .86, .75, 3, 11, shade(col, -.2), { s: 0 })]);
    B.box(.44, .45, 14, .12, .08, 3, DARK);
    B.box(.18, .45, 17, .64, .07, 24, DARK, [{ f: 'front', fn: (c, P) => {
      const tt = Math.floor(R.time * 1.5) % 4;
      poly(c, [P(.22, .52, 19), P(.78, .52, 19), P(.78, .52, 39), P(.22, .52, 39)], on ? ['#5fb4ff', '#ff9f6b', '#7ee09a', '#c68bff'][tt] : '#232330', null);
    } }, { f: 'back', fn: () => { } }]);
  },
  backsplash(B, o, D, col) {
    B.box(.01, 0, 24, .98, .03, 20, col, [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.2); c.lineWidth = 1; c.beginPath();
      for (let u = .01; u < 1; u += .245) { c.moveTo(...P(u, .03, 24)); c.lineTo(...P(u, .03, 44)); }
      for (let z = 24; z <= 44; z += 5) { c.moveTo(...P(.01, .03, z)); c.lineTo(...P(.99, .03, z)); }
      c.stroke();
    } }]);
  },
  curtainshower(B, o, D, col) {
    B.box(.06, .06, 0, .88, .88, 3, '#f4f1ea', [B.rect('top', .4, .4, .6, .6, 3, 3, '#a9c4cf', { s: 0 })]);
    B.box(.45, .04, 58, .1, .1, 4, '#b9c0cc'); B.box(.48, .04, 30, .04, .04, 28, '#b9c0cc');
    B.box(.06, .9, 68, .88, .03, 1.5, '#b9c0cc');
    B.box(.08, .87, 8, .55, .04, 60, col, [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.22); c.lineWidth = 1.2; c.beginPath();
      for (const u of [.18, .3, .42, .54]) { c.moveTo(...P(u, .91, 10)); c.lineTo(...P(u, .91, 66)); }
      c.stroke();
    } }]);
    B.box(.06, .1, 8, .04, .5, 60, col);
  },
  curtains(B, o, D, col) {
    B.box(0, .02, 66, 1, .04, 1.5, '#8a6a4a');
    for (const u0 of [-.02, .78]) B.box(u0, .04, 22, .24, .05, 44, col, [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.2); c.lineWidth = 1; c.beginPath();
      for (const u of [u0 + .07, u0 + .15]) { c.moveTo(...P(u, .09, 24)); c.lineTo(...P(u, .09, 64)); }
      c.stroke();
    } }]);
  },
  blinds(B, o, D, col) {
    B.box(.14, .02, 62, .72, .05, 3, shade(col, -.1));
    B.box(.16, .03, 44, .68, .03, 18, col, [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.25); c.lineWidth = 1; c.beginPath();
      for (let z = 45; z < 62; z += 2.2) { c.moveTo(...P(.16, .06, z)); c.lineTo(...P(.84, .06, z)); }
      c.stroke();
    } }]);
    B.box(.8, .05, 32, .015, .015, 12, '#f4f1ea');
  },
  wallshelf(B, o, D, col) {
    for (const u of [.2, .74]) B.box(u, 0, 40, .06, .2, 6, '#8a8a94');
    B.box(.12, 0, 46, .76, .24, 2.5, col);
    B.box(.2, .06, 48.5, .12, .12, 7, '#7fd3c9'); B.box(.4, .05, 48.5, .2, .14, 4, '#e2553f'); B.box(.66, .08, 48.5, .1, .1, 9, '#f6d04d');
  },
  barelamp(B, o, D, col) {
    B.cyl(.5, .5, 0, .16, 3, col); B.cyl(.5, .5, 3, .025, 50, col);
    B.box(.47, .47, 53, .06, .06, 3, '#3b3b48'); B.ball(.5, .5, 58, .055, G.power ? '#fff6c8' : '#e8e4dc');
  },
  doilytable(B, o, D, col) {
    DRAW.table(B, o, D, col);
    B.box(.2, .2, 21, .6, .6, .4, '#fbf8f0', [{ f: 'top', fn: (c, P) => {
      c.strokeStyle = '#d8cfbf'; c.lineWidth = 1; c.beginPath();
      for (const r of [.08, .17, .26]) { for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, [x, y] = P(.5 + Math.cos(a) * r, .5 + Math.sin(a) * r, 21.4); if (i) c.lineTo(x, y); else c.moveTo(x, y); } }
      c.stroke();
    } }]);
    B.cyl(.5, .5, 21.4, .06, 8, '#9fc7d8'); B.ball(.5, .5, 31, .05, '#e2553f'); B.ball(.46, .54, 30, .04, '#f6d04d');
  },
  wallstain(B, o, D, col) {
    const bg = o.bg || '#efe6c6';
    B.box(.22, 0, 24, .56, .012, 22, bg, [{ f: 'front', fn: (c, P) => {
      c.save(); c.globalAlpha = .28; c.fillStyle = col;
      for (const [u, z, r] of [[.45, 34, 4], [.52, 31, 3], [.4, 37, 2.5], [.6, 36, 2]]) { const [x, y] = P(u, .012, z); c.beginPath(); c.ellipse(x, y, r * 1.6, r, 0, 0, 7); c.fill(); }
      c.restore();
    } }]);
  },
  dampstain(B, o, D, col) {
    const bg = o.bg || '#efe6c6';
    B.box(.12, 0, 64, .76, .012, 14, bg, [{ f: 'front', fn: (c, P) => {
      c.save(); c.globalAlpha = .3; c.fillStyle = col;
      const pts = [[.18, 78], [.82, 78], [.76, 72], [.6, 70], [.5, 66.5], [.36, 69], [.24, 71]].map(([u, z]) => P(u, .012, z));
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill();
      c.globalAlpha = .45; c.strokeStyle = shade(col, -.2); c.lineWidth = 1; c.stroke(); c.restore();
    } }]);
  },
  crackedtile(B, o, D, col) {
    B.box(.14, 0, 28, .72, .02, 20, col, [{ f: 'front', fn: (c, P) => {
      c.strokeStyle = shade(col, -.15); c.lineWidth = 1; c.beginPath();
      for (const u of [.14, .38, .62, .86]) { c.moveTo(...P(u, .02, 28)); c.lineTo(...P(u, .02, 48)); }
      for (const z of [28, 38, 48]) { c.moveTo(...P(.14, .02, z)); c.lineTo(...P(.86, .02, z)); }
      c.stroke(); c.strokeStyle = '#5a5a64'; c.lineWidth = 1.2; c.beginPath();
      c.moveTo(...P(.4, .02, 46)); c.lineTo(...P(.47, .02, 42)); c.lineTo(...P(.44, .02, 39.5)); c.lineTo(...P(.55, .02, 35)); c.lineTo(...P(.52, .02, 30)); c.stroke();
    } }]);
  },
  nailhook(B, o, D, col) {
    B.box(.47, 0, 52, .06, .06, 1.6, col);
    B.box(.36, 0, 36, .28, .006, 14, o.bg || '#efe6c6', [{ f: 'front', fn: (c, P) => { c.save(); c.globalAlpha = .12; poly(c, [P(.38, .008, 37), P(.62, .008, 37), P(.62, .008, 49), P(.38, .008, 49)], '#000', null); c.restore(); } }]);
  },
  threshold(B, o, D, col) {
    B.box(.05, .86, 0, .9, .14, .8, col, [{ f: 'top', fn: (c, P) => { c.save(); c.globalAlpha = .35; poly(c, [P(.3, .88, .8), P(.7, .88, .8), P(.66, .98, .8), P(.34, .98, .8)], '#f4e6c8', null); c.restore(); } }]);
  },
  mess(B, o, D, col) {
    B.box(.08, .1, 0, .44, .44, 2.5, '#d9b98a', [B.rect('top', .14, .16, .46, .48, 2.5, 2.5, '#c9a878', { s: 0 })]);
    B.box(.12, .14, 2.5, .4, .4, 2.5, '#e2c89a');
    B.box(.5, .52, 0, .42, .3, 1.5, col);
    B.cyl(.7, .25, 0, .06, 5, '#e2553f');
  },
  wallclock(B, o, D, col) {
    const mins = minOfDay(G.t), h = (mins / 60) % 12, m = mins % 60;
    B.box(.3, 0, 44, .4, .05, 20, col, [{ f: 'front', fn: (c, P) => {
      const [x, y] = P(.5, .05, 54); c.fillStyle = col; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(x, y, 8.5, 0, 7); c.fill();
      c.fillStyle = '#333'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 3 ? 1 : 1.6; c.fillRect(x + Math.sin(a) * 7 - r / 2, y - Math.cos(a) * 7 - r / 2, r, r); }
      c.strokeStyle = '#222'; c.lineWidth = 1.6; const ha = h / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ha) * 4.5, y - Math.cos(ha) * 4.5); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(ma) * 7, y - Math.cos(ma) * 7); c.stroke();
      c.fillStyle = '#e2553f'; c.beginPath(); c.arc(x, y, 1.2, 0, 7); c.fill();
    } }]);
  },
  lavalamp(B, o, D, col) {
    B.cyl(.5, .5, 0, .18, 10, '#c9ced6', { top: .1, cap: '#c9ced6' });
    B.custom(.3, .3, .4, .4, 10, 44, (c, P) => {
      const [x0, y0] = P(.5, .5, 10), [x1, y1] = P(.5, .5, 40);
      c.fillStyle = 'rgba(255,220,180,.55)'; c.beginPath(); c.moveTo(x0 - 5, y0); c.lineTo(x1 - 3, y1); c.lineTo(x1 + 3, y1); c.lineTo(x0 + 5, y0); c.closePath(); c.fill();
      c.strokeStyle = OUT; c.lineWidth = .8; c.stroke();
      c.fillStyle = col; for (let i = 0; i < 3; i++) { const p = (Math.sin(R.time * .7 + i * 2.1) + 1) / 2, yy = y0 - 3 - p * (y0 - y1 - 6), s = 2.4 + i * .5; c.beginPath(); c.ellipse(x0 + Math.sin(R.time + i) * 1.2, yy, s * (1 - p * .25), s, 0, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x1 - 1.5, y1 + 3, 1, (y0 - y1) * .6);
    });
    B.cyl(.5, .5, 40, .08, 5, '#c9ced6', { top: .06, cap: '#d8dce4' });
  },
  cactus(B, o, D, col) {
    const wilt = o.water != null && o.water < 25, g = wilt ? '#a5a24a' : '#3f9a5a';
    B.cyl(.5, .5, 0, .17, 12, col, { cap: '#6b4a2a' });
    B.box(.43, .45, 12, .14, .1, wilt ? 18 : 28, g, [{ f: 'front', fn: (c, P) => { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .6; for (let z = 15; z < 38; z += 4) { const [x, y] = P(.5, .55, z); c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x + 2, y - 1); c.stroke(); } } }]);
    if (!wilt) {
      B.box(.3, .47, 22, .13, .06, 4, g); B.box(.3, .47, 26, .05, .06, 8, g);
      B.box(.57, .47, 18, .12, .06, 4, g); B.box(.64, .47, 22, .05, .06, 9, g);
      B.ball(.5, .5, 40, .05, '#ff7eb6');
    }
  },
  floorvase(B, o, D, col) {
    B.custom(.25, .25, .5, .5, 0, 34, (c, P) => {
      const [x, y0] = P(.5, .5, 0), [, y1] = P(.5, .5, 34), pts = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10, w = 7 + Math.sin(t * Math.PI) * 6 - t * 2; pts.push([x - w, y0 - (y0 - y1) * t]); }
      for (let i = 10; i >= 0; i--) { const t = i / 10, w = 7 + Math.sin(t * Math.PI) * 6 - t * 2; pts.push([x + w, y0 - (y0 - y1) * t]); }
      poly(c, pts, col, OUT, 1);
      c.strokeStyle = shade(col, -.2); c.lineWidth = 1; c.beginPath(); c.moveTo(x - 11, y0 - 14); c.lineTo(x + 11, y0 - 14); c.stroke();
    });
    B.custom(.1, .1, .8, .8, 30, 80, (c, P) => {
      const [x, y] = P(.5, .5, 33);
      for (let i = 0; i < 6; i++) { const a = -1.1 + i * .44, ex = x + Math.sin(a) * 22, ey = y - 30 - Math.cos(a) * 14;
        c.strokeStyle = '#a08a6a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(a) * 8, y - 18, ex, ey); c.stroke();
        c.fillStyle = 'rgba(240,226,200,.9)'; c.beginPath(); c.ellipse(ex, ey - 2, 4, 8, a * .6, 0, 7); c.fill(); }
    });
  },
  sunlounger(B, o, D, col) {
    const M = LX(D).metal;
    for (const u of [.2, .8]) { B.box(u - .03, .15, 0, .05, 1.7, 3, M); }
    legs4(B, 1, 2, 10, M, .2, .05);
    B.box(.18, .55, 10, .64, 1.35, 3, col, [{ f: 'top', fn: (c, P) => { c.fillStyle = 'rgba(255,255,255,.6)'; for (let v = .6; v < 1.9; v += .2) poly(c, [P(.18, v, 13), P(.82, v, 13), P(.82, v + .1, 13), P(.18, v + .1, 13)], c.fillStyle, null); } }]);
    B.custom(.18, .1, .64, .5, 10, 34, (c, P) => {
      const pts = [P(.18, .55, 13), P(.82, .55, 13), P(.82, .15, 32), P(.18, .15, 32)];
      poly(c, pts, shade(col, -.08), OUT, 1);
      c.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) { const t = .1 + i * .3; poly(c, [P(.18, .55 - .4 * t, 13 + 19 * t), P(.82, .55 - .4 * t, 13 + 19 * t), P(.82, .55 - .4 * (t + .12), 13 + 19 * (t + .12)), P(.18, .55 - .4 * (t + .12), 13 + 19 * (t + .12))], c.fillStyle, null); }
    });
    B.box(.3, .18, 30, .4, .15, 4, '#f4f1ea');
  },
  parasol(B, o, D, col) {
    B.cyl(.5, .5, 0, .16, 4, '#555');
    B.cyl(.5, .5, 4, .025, 62, '#e8e2d6');
    B.custom(-.6, -.6, 2.2, 2.2, 52, 70, (c, P) => {
      const [tx, ty] = P(.5, .5, 70), n = 8, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push(P(.5 + Math.cos(a) * 1.05, .5 + Math.sin(a) * 1.05, 54)); }
      const ord = [...pts.keys()].sort((a, b) => pts[a][1] - pts[b][1]);
      for (const i of ord) { const p = pts[i], q = pts[(i + 1) % n]; poly(c, [[tx, ty], p, q], i % 2 ? col : '#fffaf0', OUT, 1); }
      for (const i of ord) { const p = pts[i], q = pts[(i + 1) % n]; c.fillStyle = i % 2 ? col : '#fffaf0'; c.beginPath(); c.moveTo(...p); c.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 4, ...q); c.fill(); }
      c.fillStyle = '#e8e2d6'; c.beginPath(); c.arc(tx, ty - 1, 2, 0, 7); c.fill();
    });
  },
  firepit(B, o, D, col) {
    const on = mbFireOn(o);
    B.cyl(.5, .5, 0, .38, 8, col, { cap: '#3a3030', deco: (c, x, y, rx, ry) => { c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = .8; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; c.beginPath(); c.moveTo(x - Math.cos(a) * rx, y + Math.sin(a) * ry); c.lineTo(x - Math.cos(a) * rx, y + Math.sin(a) * ry + 8); c.stroke(); } } });
    B.custom(.1, .1, .8, .8, 8, 40, (c, P) => {
      const [x, y] = P(.5, .5, 8);
      c.strokeStyle = D.cols[1] || '#6b3f26'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 9, y + 2); c.lineTo(x + 7, y - 3); c.moveTo(x + 9, y + 2); c.lineTo(x - 7, y - 3); c.stroke();
      if (on) { c.fillStyle = 'rgba(255,140,40,.2)'; c.beginPath(); c.ellipse(x, y, 30, 15, 0, 0, 7); c.fill(); mbFlame(c, x, y, .9, R.time);
        c.fillStyle = 'rgba(255,200,120,.8)'; for (let i = 0; i < 3; i++) { const p = (R.time * .6 + i * .33) % 1; c.fillRect(x + Math.sin(i * 3 + R.time) * 6, y - 16 - p * 20, 1.2, 1.2); } }
    });
  },
  birdbath(B, o, D, col) {
    B.cyl(.5, .5, 0, .2, 4, shade(col, -.1));
    B.cyl(.5, .5, 4, .08, 20, col);
    B.cyl(.5, .5, 24, .34, 5, col, { cap: '#8fc9e8', deco: null });
    B.custom(.1, .1, .8, .8, 28, 40, (c, P) => {
      const [x, y] = P(.5, .5, 29); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = .8; const r = (R.time * 6) % 8;
      c.beginPath(); c.ellipse(x, y, r, r / 2, 0, 0, 7); c.stroke();
      if (dayHours()) { const hop = Math.abs(Math.sin(R.time * 3)) * 2, [bx, by] = P(.75, .45, 29);
        c.fillStyle = '#8a5a3a'; c.beginPath(); c.ellipse(bx, by - 3 - hop, 3.5, 2.6, 0, 0, 7); c.fill();
        c.beginPath(); c.arc(bx - 3, by - 5 - hop, 2, 0, 7); c.fill(); c.fillStyle = '#e2553f'; c.beginPath(); c.arc(bx - 3, by - 4.2 - hop, 1, 0, 7); c.fill();
        c.fillStyle = '#f2a541'; c.beginPath(); c.moveTo(bx - 5, by - 5 - hop); c.lineTo(bx - 7, by - 4.5 - hop); c.lineTo(bx - 5, by - 4 - hop); c.fill(); }
    });
  }
});
