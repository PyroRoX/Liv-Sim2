/* Liv_Sim 2 – speldata: möbler, handlingar, egenskaper, karriärer, önskningar */
'use strict';

const OUT = '#3b2f4a';           // tecknad konturfärg
const W = 18, H = 15;            // tomtens storlek i rutor (rad 12 = trottoar, 13–14 = gata)
const RUTA_M = 1.5;              // meter per ruta (byggläget och boytan)
const LOT_H = 12;                // byggbara rader 0..11
const SIDEWALK = 12;
const START_MONEY = 20000;
// prisnivå för de stora köpen (balans): bygge = väggar, golv, fasad, tak och husets grund, mark = tomter, bil = bilar,
// foretag = startkostnad för eget företag. Möbler, löner och räkningar påverkas inte.
const PRIS = { bygg: 4, mark: 4, bil: 3, foretag: 2 };

const NEEDS = [
  ['hunger', 'Hunger', '🍔'], ['energi', 'Energi', '⚡'], ['hygien', 'Hygien', '🛁'],
  ['blasa', 'Blåsa', '🚽'], ['noje', 'Nöje', '🎈'], ['socialt', 'Socialt', '💬'], ['komfort', 'Komfort', '🛋️']
];
// minskning per spelminut (bas)
const DECAY = { hunger: .105, energi: .088, hygien: .075, blasa: .2, noje: .13, socialt: .065, komfort: .12 };

const SKILLS = [
  ['matlagning', 'Matlagning', '🍳'], ['fitness', 'Fitness', '💪'], ['logik', 'Logik', '🧠'],
  ['kreativitet', 'Kreativitet', '🎨'], ['charm', 'Charm', '😎'], ['musik', 'Musik', '🎸']
];
const skillXp = L => 200 + 150 * L + 15 * L * L;   // xp för att gå från nivå L till L+1. Nivå 5 tar ca ett levnadsår av flitigt övande, nivå 10 ca fem

const STAGES = {
  // days = levnadsår × 7 (ett levnadsår är en spelvecka, se alder.js): bebis 0–2 år, barn 3–12, tonåring 13–19, ung 20–29, vuxen 30–66, äldre 67–84
  bebis: { n: 'Bebis', days: 21, s: .5 }, barn: { n: 'Barn', days: 70, s: .72 }, tonaring: { n: 'Tonåring', days: 49, s: .9 },
  ung: { n: 'Ung vuxen', days: 70, s: 1 }, vuxen: { n: 'Vuxen', days: 259, s: 1 }, aldre: { n: 'Äldre', days: 126, s: .97 }
};
const STAGE_ORDER = ['bebis', 'barn', 'tonaring', 'ung', 'vuxen', 'aldre'];
const isAdult = s => ['ung', 'vuxen', 'aldre'].includes(s.stage);

const SKINS = ['#ffe0c7', '#f6cfa9', '#e7b088', '#c98d62', '#9a6442', '#6b4330', '#d9c8ff', '#bfe8c8', '#fbe9dc', '#dba37a', '#b47650', '#4a2e22'];
const HAIRC = ['#2b1d16', '#5a3420', '#9c5b2e', '#e0b25a', '#f1dfa4', '#c7442f', '#8d8d99', '#f4f1ea', '#5b6cff', '#ff6fae', '#38b28a', '#8a4fd1', '#7a2e1f', '#d9875a', '#cbb68a', '#1d2433', '#b9a3e8', '#7fd3e8'];
const CLOTHC = ['#e2553f', '#f2a541', '#f6d04d', '#5fbf6f', '#3fa7d6', '#5b6cff', '#a05bd6', '#ff7eb6', '#3b3b48', '#f4f1ea', '#2f8f83', '#b5734a'];
const EYEC = ['#3b2a1e', '#2f6fd1', '#2f9a5a', '#7a5a2a', '#6b6b7a', '#8a4fd1', '#4fb6c9', '#b5651d'];
const HAIRS = [['flint', 'Flint'], ['tunt', 'Tunnhårigt'], ['snagg', 'Snaggat'], ['kort', 'Kort'], ['sidbena', 'Sidbena'], ['tupe', 'Tupé'], ['undercut', 'Undercut'], ['spikar', 'Taggigt'], ['tuppkam', 'Tuppkam'], ['lockar', 'Korta lockar'], ['pixie', 'Pixie'],
  ['lugg', 'Lugg'], ['page', 'Page'], ['vagigt', 'Vågigt'], ['afro', 'Afro'], ['dreads', 'Dreads'], ['manknut', 'Mansknut'],
  ['lang', 'Långt'], ['lockigt', 'Långt lockigt'], ['hast', 'Hästsvans'], ['hogsvans', 'Hög tofs'], ['flata', 'Fläta'], ['flator', 'Två flätor'], ['tofsar', 'Tofsar'],
  ['knut', 'Knut'], ['bullar', 'Två knutar']];
const OUTFITS = [['tshirt', 'T-shirt'], ['hoodie', 'Huvtröja'], ['klanning', 'Klänning'], ['kavaj', 'Kavaj'], ['overall', 'Hängselbyxor'], ['randig', 'Randig tröja'], ['linne', 'Linne'], ['skjorta', 'Skjorta'], ['stickad', 'Stickad tröja'], ['jacka', 'Jacka'], ['kjol', 'Topp & kjol'],
  ['pyjamas', 'Pyjamas'], ['nattlinne', 'Nattlinne'], ['trana', 'Träningslinne & shorts'], ['overall_tr', 'Träningsoverall'], ['smoking', 'Smoking'], ['festklanning', 'Balklänning'], ['baddrakt', 'Baddräkt'], ['bikini', 'Bikini'], ['badbyxor', 'Badbyxor'],
  ['polo', 'Pikétröja'], ['flanell', 'Rutig skjorta'], ['cardigan', 'Kofta'], ['blommig', 'Blommig klänning'], ['jeansjacka', 'Jeansjacka'], ['tryck', 'Tröja med tryck'], ['dunjacka', 'Dunjacka'], ['vast', 'Väst & skjorta'],
  ['kostym', 'Kostym & slips'], ['paljett', 'Paljettklänning'], ['fluga', 'Skjorta & fluga'], ['morgonrock', 'Morgonrock'], ['onesie', 'Onesie'], ['yogaset', 'Yogaset'], ['cykeltroja', 'Cykeltröja'], ['surfshorts', 'Surfshorts'], ['tankini', 'Tankini']];
const BODIES = [['smal', 'Smal'], ['mellan', 'Mellan'], ['rund', 'Rund']];

const TRAITS = {
  glad: { n: 'Gladlynt', e: '😄', d: 'Har lättare att vara på gott humör.' },
  lat: { n: 'Lat', e: '🦥', d: 'Gillar soffan, ogillar träning. Blir tröttare långsammare.' },
  aktiv: { n: 'Aktiv', e: '🏃', d: 'Har kul när hen tränar och lär sig fitness snabbare.' },
  bokmal: { n: 'Bokmal', e: '📚', d: 'Läser gärna och får extra nöje av böcker.' },
  kreativ: { n: 'Kreativ', e: '🎨', d: 'Lär sig kreativitet och musik snabbare.' },
  matalskare: { n: 'Matälskare', e: '🍝', d: 'Blir hungrig fortare men lagar godare mat.' },
  social: { n: 'Utåtriktad', e: '🥳', d: 'Behöver mer sällskap men får mer av det.' },
  enstoring: { n: 'Enstöring', e: '🏡', d: 'Klarar sig länge utan sällskap.' },
  romantisk: { n: 'Romantisk', e: '💘', d: 'Bättre på att flörta, blir glad av romantik.' },
  prydlig: { n: 'Prydlig', e: '🧼', d: 'Mår dåligt när hen är smutsig, men duschar effektivt.' },
  slarvig: { n: 'Slarvig', e: '🧦', d: 'Bryr sig inte så mycket om hygien.' },
  ambitios: { n: 'Ambitiös', e: '📈', d: 'Gör snabbare karriär.' },
  klantig: { n: 'Klantig', e: '🤕', d: 'Lyckas sämre ibland, men det blir roliga historier.' },
  genialisk: { n: 'Genial', e: '🤓', d: 'Lär sig logik snabbare.' },
  musikalisk: { n: 'Musikalisk', e: '🎵', d: 'Älskar musik och lär sig spela fort.' },
  skamtare: { n: 'Skämtare', e: '🤡', d: 'Skämt går nästan alltid hem.' }
};
const TRAIT_CLASH = [['lat', 'aktiv'], ['social', 'enstoring'], ['prydlig', 'slarvig']];

const ASPIRATIONS = {
  familj: { n: 'Stor familj', e: '👨‍👩‍👧', d: 'Hitta kärleken och fyll huset med barn.' },
  rikedom: { n: 'Förmögenhet', e: '💰', d: 'Tjäna och samla pengar.' },
  karriar: { n: 'Toppkarriär', e: '🏆', d: 'Klättra hela vägen till toppen av en karriär.' },
  kunskap: { n: 'Mästare', e: '🎓', d: 'Bli riktigt bra på flera färdigheter.' },
  social: { n: 'Populär', e: '🌟', d: 'Skaffa massor av vänner.' },
  kreativ: { n: 'Konstnärssjäl', e: '🖌️', d: 'Skapa konst, musik och böcker.' }
};

// ---- karriärer -----------------------------------------------------------
const CAREERS = {
  kontor: { n: 'Kontor', e: '💼', start: 9, hrs: 8, days: [1, 2, 3, 4, 5], sk: ['logik', 'charm'],
    t: ['Praktikant', 'Assistent', 'Handläggare', 'Projektledare', 'Avdelningschef', 'VD'], pay: [70, 105, 150, 210, 290, 420] },
  kock: { n: 'Restaurang', e: '👩‍🍳', start: 11, hrs: 7, days: [2, 3, 4, 5, 6], sk: ['matlagning', 'kreativitet'],
    t: ['Diskare', 'Kökshjälp', 'Kock', 'Souschef', 'Köksmästare', 'Stjärnkock'], pay: [62, 95, 140, 200, 280, 400] },
  konst: { n: 'Konst', e: '🖼️', start: 10, hrs: 6, days: [1, 2, 3, 4, 5], sk: ['kreativitet', 'charm'],
    t: ['Gatukonstnär', 'Illustratör', 'Galleriassistent', 'Konstnär', 'Utställare', 'Mästerkonstnär'], pay: [60, 90, 135, 195, 285, 430] },
  tech: { n: 'Tech', e: '💻', start: 9, hrs: 8, days: [1, 2, 3, 4, 5], sk: ['logik', 'kreativitet'],
    t: ['Supporttekniker', 'Testare', 'Utvecklare', 'Seniorutvecklare', 'Teknikchef', 'Tech-guru'], pay: [75, 115, 165, 230, 320, 470] },
  musik: { n: 'Musik', e: '🎤', start: 16, hrs: 6, days: [4, 5, 6, 0], sk: ['musik', 'charm'],
    t: ['Gatumusikant', 'Barpianist', 'Studiomusiker', 'Turnerande musiker', 'Hitmakare', 'Rockstjärna'], pay: [55, 90, 140, 210, 310, 480] },
  sport: { n: 'Sport', e: '⚽', start: 8, hrs: 6, days: [1, 2, 3, 4, 6], sk: ['fitness', 'charm'],
    t: ['Bollkalle', 'Reserv', 'Lagspelare', 'Stjärnspelare', 'Lagkapten', 'Legend'], pay: [58, 92, 140, 205, 300, 450] },
  vard: { n: 'Vård', e: '🩺', start: 7, hrs: 8, days: [1, 2, 3, 4, 5], sk: ['logik', 'charm'],
    t: ['Vårdbiträde', 'Undersköterska', 'Sjuksköterska', 'Läkare', 'Specialist', 'Överläkare'], pay: [68, 100, 148, 215, 305, 440] }
};
const SCHOOL = { barn: { start: 8, hrs: 6, n: 'Lågstadiet' }, tonaring: { start: 8, hrs: 7, n: 'Gymnasiet' } };
const WEEKDAYS = ['Söndag', 'Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag'];
const SEASONS = [['var', 'Vår', '🌷'], ['sommar', 'Sommar', '☀️'], ['host', 'Höst', '🍂'], ['vinter', 'Vinter', '❄️']];
const HOLIDAYS = { // 'MM-DD', eller 'midsommar' (fredagen 19–25 juni), se kalender.js
  'midsommar': { n: 'Midsommar', e: '🌼', d: 'Dans kring stången och sill till lunch!', img: 'hol-midsommar' },
  '12-13': { n: 'Lucia', e: '🕯️', d: 'Lussekatter och ljus i mörkret.', img: 'hol-lucia' },
  '12-24': { n: 'Julafton', e: '🎄', d: 'God jul! Ingen jobbar idag.', img: 'hol-jul' },
  '04-30': { n: 'Valborg', e: '🔥', d: 'Brasor och vårsång.', img: 'hol-valborg' },
  '10-04': { n: 'Kanelbullens dag', e: '🥐', d: 'Fika hela dagen.', img: 'hol-kanelbulle' }
};

// ---- golv och väggar ------------------------------------------------------
const FLOORS = [
  { n: 'Ljust trägolv', p: 'plank', c: ['#e9c08a', '#dcae74'], pr: 10 },
  { n: 'Mörk ek', p: 'plank', c: ['#a8703f', '#946036'], pr: 14 },
  { n: 'Schackrutor', p: 'check', c: ['#f4efe6', '#3b3b48'], pr: 12 },
  { n: 'Mintkakel', p: 'tile', c: ['#c9efe1', '#a6dcc9'], pr: 12 },
  { n: 'Rosa matta', p: 'carpet', c: ['#f7b8cf', '#f1a7c2'], pr: 9 },
  { n: 'Blå matta', p: 'carpet', c: ['#a9c6f2', '#9bb8e8'], pr: 9 },
  { n: 'Terrakotta', p: 'tile', c: ['#e08a5f', '#cf7a50'], pr: 11 },
  { n: 'Gräddvit klinker', p: 'tile', c: ['#f6eddc', '#e7dcc6'], pr: 11 },
  { n: 'Solgult linoleum', p: 'check', c: ['#ffe08a', '#ffd166'], pr: 8 },
  { n: 'Grå betong', p: 'tile', c: ['#c9c6cf', '#bab6c0'], pr: 6 },
  // billiga golv (budgethuset på Granvägen)
  { n: 'Slitet laminat', p: 'plank', c: ['#d9bf93', '#cbb084'], pr: 5 }, { n: 'Mörkt laminat', p: 'plank', c: ['#8d6a4b', '#7e5e42'], pr: 6 },
  { n: 'Brun linoleum', p: 'carpet', c: ['#9b7a5a', '#8f6f50'], pr: 5 }, { n: 'Grön linoleum', p: 'carpet', c: ['#8fa685', '#839a79'], pr: 5 },
  { n: 'Enkel parkett', p: 'plank', c: ['#c99c66', '#ba8d58'], pr: 8 }, { n: 'Mönstrad plastmatta', p: 'check', c: ['#e9e0c8', '#c7b07e'], pr: 5 },
  { n: 'Vitt kakel', p: 'tile', c: ['#f2f2ee', '#e2e2dc'], pr: 7 }, { n: 'Ljusblått kakel', p: 'tile', c: ['#cfe1ec', '#bed3e2'], pr: 7 }, { n: 'Rosa kakel 70-tal', p: 'tile', c: ['#eec4c9', '#e0b0b8'], pr: 7 }
];
const PAINTS = [
  { n: 'Gräddvit', c: '#fbf3e4' }, { n: 'Persika', c: '#ffcfae' }, { n: 'Mint', c: '#bfead6' }, { n: 'Himmelsblå', c: '#bcd9f7' },
  { n: 'Lavendel', c: '#d9c8f5' }, { n: 'Smörgul', c: '#fde8a0' }, { n: 'Rosa', c: '#ffc4d8' }, { n: 'Salvia', c: '#c6d8b0' },
  { n: 'Korall', c: '#ff9f8a' }, { n: 'Midnatt', c: '#4a4f7a' }, { n: 'Randig blå', c: '#bcd9f7', s: 1 }, { n: 'Randig rosa', c: '#ffc4d8', s: 1 },
  // budgettapeter (budgethuset på Granvägen): s = 1 ränder, 2 blommor, 3 struktur, 4 mörka ränder
  { n: 'Beige randig', c: '#e6d6b4', s: 4 }, { n: 'Blommig 70-tal', c: '#ead29a', s: 2 }, { n: 'Ljusgrå', c: '#d8d8d4' }, { n: 'Gulnad vit', c: '#efe6c6' },
  { n: 'Ljusblå tapet', c: '#c8dcea' }, { n: 'Grönrandig', c: '#cfe1bd', s: 4 }, { n: 'Strukturtapet', c: '#ece5d6', s: 3 }
];
const EXTERIOR = ['#f4e1c1', '#e9a37a', '#a7c7e7', '#c7e2b2', '#f7f3ea', '#d9b9e8', '#e8c26a', '#a8432e', '#8a929c', '#8fa67a', '#4f6b8a', '#4a4d55'];   // nya läggs sist (sparas som index)
// familjens tak: [typ, färg]. Saknas G.lot.roof blir det rött sadeltak.
const ROOF_TYPES = [['gable', 'Sadeltak'], ['steep', 'Brant sadeltak'], ['flat', 'Platt tak']];
const ROOF_COLS = [['#a0462f', 'Tegelröd'], ['#3b3b48', 'Svart'], ['#6f7480', 'Grå'], ['#6b4a3a', 'Brun'], ['#4f7a5a', 'Grön']];
const ROOF_DEF = ['gable', '#a0462f'];

// ---- föremål ---------------------------------------------------------------
// w×d = storlek, front = +v. use: platser {a:[u,v] gå-till-ruta (lokala mittkoordinater), p:[u,v] position, f:[du,dv] riktning, pose}
const CAT = [
  ['sovrum', 'Sovrum', '🛏️'], ['kok', 'Kök', '🍳'], ['badrum', 'Badrum', '🚿'], ['vardagsrum', 'Vardagsrum', '🛋️'],
  ['hobby', 'Hobby', '🎨'], ['barn', 'Barn', '🧸'], ['dekor', 'Dekor', '🪴'], ['ute', 'Utomhus', '🌳']
];
const STAND_FRONT = [{ a: [.5, 1.5], p: [.5, 1.5], f: [0, -1], pose: 'stand' }];
const CHAIR_ACC = [[.5, 1.5], [-.5, .5], [1.5, .5], [.5, -.5]];

const OBJ = {
  sang1: { n: 'Enkelsäng Drömmo', cat: 'sovrum', pr: 450, w: 1, d: 2, b: 1, draw: 'bed', cols: ['#7aa6e0', '#f28fb1', '#8fd18f', '#f6c86a'],
    use: [{ a: [1.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur'], d2: 'En mysig säng för en.' },
  sang2: { n: 'Dubbelsäng Kärleksnästet', cat: 'sovrum', lv: 2, pr: 1100, w: 2, d: 2, b: 2, draw: 'bed', cols: ['#e2553f', '#5b6cff', '#5fbf6f', '#a05bd6'],
    use: [{ a: [-.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }, { a: [2.5, 1.2], p: [1.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur', 'barn_skaffa'], d2: 'Plats för två – och kanske fler.' },
  sang1b: { n: 'Enkelsäng Nordljus', cat: 'sovrum', lv: 2, pr: 950, w: 1, d: 2, b: 2, draw: 'bed', cols: ['#6c8fd6', '#d97aa0', '#6fb98a', '#e0b24f'],
    use: [{ a: [1.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur'], d2: 'Tjockare madrass och mjuka kuddar.' },
  sang2b: { n: 'Dubbelsäng Hotell Vega', cat: 'sovrum', lv: 3, pr: 2900, w: 2, d: 2, b: 4, draw: 'bed', cols: ['#3d4f8f', '#8f3d5a', '#2f6f5f', '#d8cfc0'],
    use: [{ a: [-.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }, { a: [2.5, 1.2], p: [1.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur', 'barn_skaffa'], d2: 'Hotellkänsla med stoppad sänggavel.' },
  sang2c: { n: 'Himmelssäng Slottet', cat: 'sovrum', lv: 4, pr: 6800, w: 2, d: 2, b: 7, draw: 'bed', cols: ['#7a1f3d', '#2b3a7a', '#1f5a4a', '#e8dcc0'],
    use: [{ a: [-.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }, { a: [2.5, 1.2], p: [1.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur', 'barn_skaffa'], d2: 'Sammet, guld och en himmel av tyg. Som att sova i ett slott.' },
  nattduksbord: { n: 'Nattduksbord', cat: 'sovrum', pr: 120, w: 1, d: 1, b: 1, draw: 'nightstand', cols: ['#c98d5a', '#f4f1ea', '#5b6cff'], surf: 22 },
  nattduksbord2: { n: 'Nattduksbord Valnöt', cat: 'sovrum', lv: 3, pr: 520, w: 1, d: 1, b: 3, draw: 'nightstand', cols: ['#6b3f26', '#2e2a2a', '#efe6d6'], surf: 22 },
  garderob: { n: 'Garderob Klädkaos', cat: 'sovrum', pr: 380, w: 1, d: 1, b: 1, draw: 'wardrobe', cols: ['#c98d5a', '#f4f1ea', '#8fd18f'], use: STAND_FRONT, it: ['klader'] },
  garderob2: { n: 'Garderob Grevinnan', cat: 'sovrum', lv: 3, pr: 1400, w: 1, d: 1, b: 3, draw: 'wardrobe', cols: ['#6b3f26', '#efe6d6', '#2e2a2a'], use: STAND_FRONT, it: ['klader'] },
  byra: { n: 'Byrå med spegel', cat: 'sovrum', pr: 300, w: 1, d: 1, b: 2, draw: 'dresser', cols: ['#f4f1ea', '#c98d5a', '#ffc4d8'], use: STAND_FRONT, it: ['ova_tal'], surf: 26 },

  kyl: { n: 'Kylskåp Isbjörn', cat: 'kok', pr: 600, w: 1, d: 1, b: 0, draw: 'fridge', cols: ['#f4f1ea', '#e2553f', '#7fd3c9', '#3b3b48'], use: STAND_FRONT, it: ['laga', 'grupp', 'snack'], el: 1 },
  kyl2: { n: 'Kylskåp Frostkungen', cat: 'kok', lv: 3, pr: 2300, w: 1, d: 1, b: 2, draw: 'fridge', cols: ['#c9ced6', '#2e2e36', '#e8dcc8'], use: STAND_FRONT, it: ['laga', 'grupp', 'snack'], el: 1, d2: 'Rostfritt med isbitsmaskin. Godare mat.' },
  spis: { n: 'Spis Stekhet', cat: 'kok', stove: 1, pr: 520, w: 1, d: 1, b: 0, draw: 'stove', cols: ['#f4f1ea', '#3b3b48', '#f2a541'], use: STAND_FRONT, it: ['laga', 'grupp'], el: 1, surf: 24 },
  spis2: { n: 'Spis Gourmet', cat: 'kok', stove: 1, lv: 3, pr: 2600, w: 1, d: 1, b: 2, draw: 'stove', cols: ['#c9ced6', '#2e2e36', '#8f2f2f'], use: STAND_FRONT, it: ['laga', 'grupp'], el: 1, surf: 24, d2: 'Restaurangspis med fläkt. Maten blir mycket godare.' },
  spis3: { n: 'Spis Mästerkock', cat: 'kok', stove: 1, lv: 4, pr: 5200, w: 1, d: 1, b: 4, draw: 'stove', cols: ['#1f2a44', '#7a1f2a', '#efe6d6'], use: STAND_FRONT, it: ['laga', 'grupp'], el: 1, surf: 24, d2: 'Emaljerad mästarspis med guldknoppar.' },
  bank: { n: 'Köksbänk', cat: 'kok', pr: 160, w: 1, d: 1, b: 0, draw: 'counter', cols: ['#f4f1ea', '#c98d5a', '#7fd3c9', '#3b3b48', '#efe0a8', '#bfe0c0'], surf: 24 },
  bank2: { n: 'Köksbänk Marmor', cat: 'kok', lv: 3, pr: 560, w: 1, d: 1, b: 2, draw: 'counter', cols: ['#2e3a4a', '#efe6d6', '#6b3f26', '#3f5a4a'], surf: 24 },
  diskho: { n: 'Diskbänk Plask', cat: 'kok', pr: 260, w: 1, d: 1, b: 0, draw: 'sink', cols: ['#f4f1ea', '#c98d5a', '#7fd3c9', '#efe0a8', '#bfe0c0'], use: STAND_FRONT, it: ['tvatta_hander'], surf: 24 },
  kaffe: { n: 'Kaffebryggare', cat: 'kok', pr: 180, w: 1, d: 1, b: 0, draw: 'coffee', cols: ['#e2553f', '#3b3b48', '#f4f1ea'], use: STAND_FRONT, it: ['kaffe'], el: 1, surf: 24 },
  kaffe2: { n: 'Espressomaskin Barista', cat: 'kok', lv: 3, pr: 1300, w: 1, d: 1, b: 2, draw: 'coffee', cols: ['#c9ced6', '#2e2e36', '#8f2f2f'], use: STAND_FRONT, it: ['kaffe'], el: 1, surf: 24 },
  matbord: { n: 'Matbord Fika', cat: 'kok', pr: 300, w: 1, d: 1, b: 1, draw: 'table', cols: ['#c98d5a', '#f4f1ea', '#5fbf6f'], surf: 20, table: 1 },
  matbord2: { n: 'Långbord Släktmiddag', cat: 'kok', pr: 520, w: 2, d: 1, b: 1, draw: 'table', cols: ['#c98d5a', '#a8703f', '#f4f1ea'], surf: 20, table: 1 },
  matbord3: { n: 'Marmorbord Gala', cat: 'kok', lv: 4, pr: 2700, w: 2, d: 1, b: 5, draw: 'table', cols: ['#f3efe9', '#2e2e36', '#e6d3c3'], surf: 20, table: 1 },
  stol: { n: 'Köksstol', cat: 'kok', pr: 90, w: 1, d: 1, b: 0, draw: 'chair', cols: ['#e2553f', '#c98d5a', '#3fa7d6', '#f6d04d'],
    use: [{ a: CHAIR_ACC, p: [.5, .45], f: [0, 1], pose: 'sit' }], it: ['sitta'], seat: 1 },
  stol2: { n: 'Matstol Sammet', cat: 'kok', lv: 3, pr: 520, w: 1, d: 1, b: 2, draw: 'chair', cols: ['#2f6f5f', '#7a1f3d', '#2b3a7a', '#d8b56a'],
    use: [{ a: CHAIR_ACC, p: [.5, .45], f: [0, 1], pose: 'sit' }], it: ['sitta'], seat: 1 },

  toa: { n: 'Toalett Tronen', cat: 'badrum', pr: 300, w: 1, d: 1, b: 0, draw: 'toilet', cols: ['#f4f1ea', '#bfe8f7', '#ffc4d8'], use: [{ a: [.5, 1.5], p: [.5, .52], f: [0, 1], pose: 'sit' }], it: ['toa'] },
  toa2: { n: 'Toalett Guldtronen', cat: 'badrum', lv: 3, pr: 1400, w: 1, d: 1, b: 2, draw: 'toilet', cols: ['#2e2e36', '#f4f1ea', '#1f3a5a'], use: [{ a: [.5, 1.5], p: [.5, .52], f: [0, 1], pose: 'sit' }], it: ['toa'] },
  dusch: { n: 'Dusch Regnskur', cat: 'badrum', lv: 2, pr: 620, w: 1, d: 1, b: 1, draw: 'shower', cols: ['#bfe8f7', '#f4f1ea', '#c6d8b0'], use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'stand' }], it: ['dusch'] },
  dusch2: { n: 'Regndusch Spa', cat: 'badrum', lv: 3, pr: 2500, w: 1, d: 1, b: 4, draw: 'shower', cols: ['#f3efe9', '#2e2e36', '#c9b8a0'], use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'stand' }], it: ['dusch'], d2: 'Marmorväggar och stor regndusch.' },
  badkar: { n: 'Badkar Bubbelbad', cat: 'badrum', lv: 2, pr: 900, w: 1, d: 2, b: 2, draw: 'tub', cols: ['#f4f1ea', '#ffc4d8', '#bfe8f7'], use: [{ a: [1.5, 1], p: [.5, 1], f: [0, -1], pose: 'bath' }], it: ['bada'] },
  badkar2: { n: 'Badkar Guldfot', cat: 'badrum', lv: 4, pr: 5400, w: 1, d: 2, b: 6, draw: 'tub', cols: ['#f4f1ea', '#1f2a44', '#7a1f3d'], use: [{ a: [1.5, 1], p: [.5, 1], f: [0, -1], pose: 'bath' }], it: ['bada'], d2: 'Fristående badkar på lejontassar i guld.' },
  handfat: { n: 'Handfat', cat: 'badrum', pr: 200, w: 1, d: 1, b: 0, draw: 'basin', cols: ['#f4f1ea', '#bfe8f7'], use: STAND_FRONT, it: ['tvatta_hander', 'borsta'] },
  handfat2: { n: 'Handfat Marmor', cat: 'badrum', lv: 3, pr: 950, w: 1, d: 1, b: 3, draw: 'basin', cols: ['#f3efe9', '#2e2e36'], use: STAND_FRONT, it: ['tvatta_hander', 'borsta'] },

  soffa: { n: 'Soffa Myshörnan', cat: 'vardagsrum', lv: 2, pr: 700, w: 2, d: 1, b: 2, draw: 'sofa', cols: ['#5fbf6f', '#e2553f', '#5b6cff', '#f2a541', '#a05bd6'],
    use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }, { a: [1.5, 1.5], p: [1.5, .5], f: [0, 1], pose: 'sit' }], it: ['sitta', 'tupplur_soffa'], seat: 1 },
  soffa2: { n: 'Soffa Sammetsdröm', cat: 'vardagsrum', lv: 3, pr: 2700, w: 2, d: 1, b: 4, draw: 'sofa', cols: ['#2f6f5f', '#7a1f3d', '#2b3a7a', '#c98a3f', '#d8cfc0'],
    use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }, { a: [1.5, 1.5], p: [1.5, .5], f: [0, 1], pose: 'sit' }], it: ['sitta', 'tupplur_soffa'], seat: 1, d2: 'Djup sammetssoffa med knappar.' },
  soffa3: { n: 'Chesterfield Kungen', cat: 'vardagsrum', lv: 4, pr: 5900, w: 2, d: 1, b: 6, draw: 'sofa', cols: ['#6b2a1a', '#1f3a2f', '#3a1f3a', '#1f2a44'],
    use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }, { a: [1.5, 1.5], p: [1.5, .5], f: [0, 1], pose: 'sit' }], it: ['sitta', 'tupplur_soffa'], seat: 1, d2: 'Äkta läder, guldnitar och kunglig komfort.' },
  fatolj: { n: 'Fåtölj Morfar', cat: 'vardagsrum', pr: 340, w: 1, d: 1, b: 1, draw: 'armchair', cols: ['#f2a541', '#3fa7d6', '#ff7eb6', '#2f8f83'],
    use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }], it: ['sitta'], seat: 1 },
  fatolj2: { n: 'Fåtölj Öronlappen', cat: 'vardagsrum', lv: 3, pr: 1300, w: 1, d: 1, b: 3, draw: 'armchair', cols: ['#2f6f5f', '#7a1f3d', '#c98a3f', '#2b3a7a'],
    use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }], it: ['sitta'], seat: 1 },
  tv: { n: 'Platt-tv Glimt', cat: 'vardagsrum', lv: 2, pr: 800, w: 1, d: 1, b: 1, draw: 'tv', cols: ['#3b3b48', '#f4f1ea', '#c98d5a'],
    use: [{ a: [.5, 2.5], p: [.5, 2.5], f: [0, -1], pose: 'stand' }], it: ['tv', 'tvspel'], el: 1 },
  tv2: { n: 'Bio-tv Jätten', cat: 'vardagsrum', lv: 3, pr: 3300, w: 1, d: 1, b: 2, draw: 'tv', cols: ['#2e2e36', '#6b3f26', '#efe6d6'],
    use: [{ a: [.5, 2.5], p: [.5, 2.5], f: [0, -1], pose: 'stand' }], it: ['tv', 'tvspel'], el: 1, d2: 'Stor skärm och bioljud.' },
  tv3: { n: 'Hemmabio Diamant', cat: 'vardagsrum', lv: 4, pr: 7600, w: 1, d: 1, b: 4, draw: 'tv', cols: ['#1a1a22', '#3a2a22', '#efe6d6'],
    use: [{ a: [.5, 2.5], p: [.5, 2.5], f: [0, -1], pose: 'stand' }], it: ['tv', 'tvspel'], el: 1, d2: 'Knivskarp bild, guldram och högtalare.' },
  stereo: { n: 'Stereo Dunka', cat: 'vardagsrum', pr: 420, w: 1, d: 1, b: 1, draw: 'stereo', cols: ['#3b3b48', '#e2553f', '#5b6cff'], use: [{ a: [.5, 1.5], p: [.5, 1.6], f: [0, -1], pose: 'stand' }], it: ['dansa'], el: 1 },
  stereo2: { n: 'Stereo Konsertsal', cat: 'vardagsrum', lv: 3, pr: 1900, w: 1, d: 1, b: 2, draw: 'stereo', cols: ['#2e2e36', '#6b3f26', '#c9ced6'], use: [{ a: [.5, 1.5], p: [.5, 1.6], f: [0, -1], pose: 'stand' }], it: ['dansa'], el: 1 },
  bokhylla: { n: 'Bokhylla Visdom', cat: 'vardagsrum', pr: 360, w: 1, d: 1, b: 2, draw: 'bookshelf', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'], use: STAND_FRONT, it: ['las', 'las_kok'] },
  bokhylla2: { n: 'Bibliotek Ek', cat: 'vardagsrum', lv: 3, pr: 1500, w: 1, d: 1, b: 4, draw: 'bookshelf', cols: ['#6b3f26', '#2e2a2a', '#efe6d6'], use: STAND_FRONT, it: ['las', 'las_kok'], d2: 'Mörk ek med guldlister. Man lär sig snabbare.' },
  soffbord: { n: 'Soffbord', cat: 'vardagsrum', pr: 180, w: 1, d: 1, b: 1, draw: 'coffeetable', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'], surf: 12, table: 1 },
  soffbord2: { n: 'Soffbord Glas och Guld', cat: 'vardagsrum', lv: 3, pr: 780, w: 1, d: 1, b: 3, draw: 'coffeetable', cols: ['#bfe8f7', '#2e2e36', '#f3efe9'], surf: 12, table: 1 },
  akvarium: { n: 'Akvarium Nemos hem', cat: 'vardagsrum', lv: 2, pr: 650, w: 1, d: 1, b: 3, draw: 'aquarium', cols: ['#7fd3c9', '#3fa7d6'], use: STAND_FRONT, it: ['titta_fisk'], el: 1 },

  dator: { n: 'Skrivbord med dator', cat: 'hobby', lv: 2, pr: 950, w: 1, d: 1, b: 0, draw: 'desk', cols: ['#c98d5a', '#f4f1ea', '#3b3b48'],
    use: [{ a: [.5, 1.5], p: [.5, 1.15], f: [0, -1], pose: 'sit' }], it: ['dator_spela', 'surfa', 'programmera', 'skriva', 'jobb_sok', 'laxor'], el: 1 },
  dator2: { n: 'Gamingdator Turbo', cat: 'hobby', lv: 3, pr: 3400, w: 1, d: 1, b: 1, draw: 'desk', cols: ['#2e2e36', '#efe6d6', '#6b3f26'],
    use: [{ a: [.5, 1.5], p: [.5, 1.15], f: [0, -1], pose: 'sit' }], it: ['dator_spela', 'surfa', 'programmera', 'skriva', 'jobb_sok', 'laxor'], el: 1, d2: 'Två skärmar och färgglad belysning.' },
  staffli: { n: 'Staffli Mästerverk', cat: 'hobby', pr: 340, w: 1, d: 1, b: 1, draw: 'easel', cols: ['#c98d5a'], use: STAND_FRONT, it: ['mala'] },
  staffli2: { n: 'Staffli Ateljé', cat: 'hobby', lv: 3, pr: 1200, w: 1, d: 1, b: 3, draw: 'easel', cols: ['#6b3f26'], use: STAND_FRONT, it: ['mala'] },
  gitarr: { n: 'Gitarr Stjärnglans', cat: 'hobby', pr: 290, w: 1, d: 1, b: 1, draw: 'guitar', cols: ['#e2553f', '#f2a541', '#3b3b48'], use: [{ a: [.5, 1.5], p: [.5, 1.5], f: [0, 1], pose: 'stand' }], it: ['gitarr'] },
  piano: { n: 'Piano Klinkan', cat: 'hobby', lv: 2, pr: 1400, w: 2, d: 1, b: 3, draw: 'piano', cols: ['#3b3b48', '#f4f1ea', '#a8703f'], use: [{ a: [1, 1.5], p: [1, 1.3], f: [0, -1], pose: 'sit' }], it: ['piano'] },
  flygel: { n: 'Flygel Konsert', cat: 'hobby', lv: 4, pr: 9500, w: 2, d: 2, b: 7, draw: 'grand', cols: ['#1a1a22', '#f4f1ea', '#6b2a1a'], use: [{ a: [1, 2.5], p: [1, 2.25], f: [0, -1], pose: 'sit' }], it: ['piano'], d2: 'En blank konsertflygel. Musik lärs in mycket snabbare.' },
  lopband: { n: 'Löpband Svettis', cat: 'hobby', lv: 2, pr: 800, w: 1, d: 2, b: 0, draw: 'treadmill', cols: ['#3b3b48', '#e2553f', '#3fa7d6'], use: [{ a: [.5, 2.5], p: [.5, 1.1], f: [0, 1], pose: 'run' }], it: ['trana'], el: 1 },
  lopband2: { n: 'Löpband Proffs', cat: 'hobby', lv: 3, pr: 2500, w: 1, d: 2, b: 1, draw: 'treadmill', cols: ['#2e2e36', '#c9ced6', '#3fa7d6'], use: [{ a: [.5, 2.5], p: [.5, 1.1], f: [0, 1], pose: 'run' }], it: ['trana'], el: 1 },
  schack: { n: 'Schackbord', cat: 'hobby', pr: 260, w: 1, d: 1, b: 1, draw: 'chess', cols: ['#c98d5a', '#f4f1ea'],
    use: [{ a: [.5, 1.5], p: [.5, 1.3], f: [0, -1], pose: 'sit' }, { a: [.5, -.5], p: [.5, -.3], f: [0, 1], pose: 'sit' }], it: ['schack'] },

  spjals: { n: 'Spjälsäng Sov Gott', cat: 'barn', pr: 350, w: 1, d: 1, b: 1, draw: 'crib', cols: ['#f4f1ea', '#ffc4d8', '#bfe8f7'], use: STAND_FRONT, it: ['b_mata', 'b_blojor', 'b_gosa', 'b_vagga'] },
  spjals2: { n: 'Spjälsäng Prinsessa', cat: 'barn', lv: 3, pr: 1200, w: 1, d: 1, b: 3, draw: 'crib', cols: ['#efe6d6', '#ffc4d8', '#bfe8f7'], use: STAND_FRONT, it: ['b_mata', 'b_blojor', 'b_gosa', 'b_vagga'] },
  leksaker: { n: 'Leksakslåda', cat: 'barn', pr: 120, w: 1, d: 1, b: 1, draw: 'toybox', cols: ['#f2a541', '#5fbf6f', '#ff7eb6'], use: STAND_FRONT, it: ['leka'] },
  leksaker2: { n: 'Lekslott', cat: 'barn', lv: 3, pr: 950, w: 1, d: 1, b: 3, draw: 'castle', cols: ['#ffc4d8', '#bfe8f7', '#f6d04d'], use: STAND_FRONT, it: ['leka'] },
  barnsang: { n: 'Barnsäng Rymdraket', cat: 'barn', pr: 420, w: 1, d: 2, b: 2, draw: 'bed', cols: ['#3fa7d6', '#ff7eb6', '#f6d04d'], use: [{ a: [1.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur'], kid: 1 },
  barnsang2: { n: 'Barnsäng Sagoslott', cat: 'barn', lv: 3, pr: 1500, w: 1, d: 2, b: 3, draw: 'bed', cols: ['#d97aa0', '#6c8fd6', '#6fb98a'], use: [{ a: [1.5, 1.2], p: [.5, 1.05], f: [0, -1], pose: 'lie' }], it: ['sova', 'tupplur'], kid: 1 },

  vaxt: { n: 'Krukväxt Gröna Gunnar', cat: 'dekor', pr: 80, w: 1, d: 1, b: 2, draw: 'plant', cols: ['#e08a5f', '#f4f1ea', '#3fa7d6'], use: STAND_FRONT, it: ['vattna'], plant: 1 },
  vaxt2: { n: 'Palm i keramikkruka', cat: 'dekor', lv: 3, pr: 480, w: 1, d: 1, b: 4, draw: 'palm', cols: ['#1f3a5a', '#efe6d6', '#2e2e36'], use: STAND_FRONT, it: ['vattna'], plant: 1 },
  golvlampa: { n: 'Golvlampa Myskväll', cat: 'dekor', pr: 140, w: 1, d: 1, b: 1, draw: 'lamp', cols: ['#f6d04d', '#ff7eb6', '#f4f1ea'], light: 1 },
  golvlampa2: { n: 'Golvlampa Mässing', cat: 'dekor', lv: 3, pr: 620, w: 1, d: 1, b: 3, draw: 'lamp', cols: ['#efe6d6', '#2e2e36', '#2f6f5f'], light: 1 },
  golvlampa3: { n: 'Kristallampa Gala', cat: 'dekor', lv: 4, pr: 1900, w: 1, d: 1, b: 5, draw: 'lamp', cols: ['#e8f4ff', '#ffe9c4'], light: 1 },
  tavla: { n: 'Väggtavla', cat: 'dekor', pr: 220, w: 1, d: 1, b: 3, draw: 'painting', cols: ['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541'], walk: 1, wall: 1 },
  tavla2: { n: 'Konstverk Guldram', cat: 'dekor', lv: 4, pr: 3600, w: 1, d: 1, b: 7, draw: 'painting', cols: ['#2b3a7a', '#7a1f3d', '#1f5a4a', '#c98a3f'], walk: 1, wall: 1 },
  matta: { n: 'Rund matta', cat: 'dekor', pr: 160, w: 2, d: 2, b: 2, draw: 'rug', cols: ['#e2553f', '#5b6cff', '#f6d04d', '#5fbf6f', '#ff7eb6'], walk: 1, floor: 1 },
  matta2: { n: 'Persisk matta', cat: 'dekor', lv: 3, pr: 1300, w: 2, d: 2, b: 4, draw: 'rug', cols: ['#8f2f2f', '#1f3a5a', '#2f5a4a', '#c98a3f'], walk: 1, floor: 1 },
  skulptur: { n: 'Skulptur Tänkaren', cat: 'dekor', lv: 3, pr: 900, w: 1, d: 1, b: 5, draw: 'sculpture', cols: ['#f4f1ea', '#f2a541', '#7fd3c9'] },
  fontan: { n: 'Fontän Marmor', cat: 'ute', lv: 4, pr: 4800, w: 1, d: 1, b: 7, draw: 'fountain', cols: ['#f3efe9', '#e6d3c3'] },
  stenhog: { n: 'Gravsten', cat: 'dekor', pr: 0, w: 1, d: 1, b: 0, draw: 'grave', cols: ['#9a9aa6'], use: STAND_FRONT, it: ['minnas'], nobuy: 1 },
  brevlada: { n: 'Brevlåda', cat: 'ute', pr: 0, w: 1, d: 1, b: 0, draw: 'mailbox', cols: ['#3fa7d6'], use: STAND_FRONT, it: ['rakningar'], nobuy: 1, fixed: 1 },

  trad: { n: 'Lövträd', cat: 'ute', pr: 250, w: 1, d: 1, b: 2, draw: 'tree', cols: ['#5fbf6f', '#3f9f5f', '#e98a3f'] },
  gran: { n: 'Gran', cat: 'ute', pr: 250, w: 1, d: 1, b: 2, draw: 'pine', cols: ['#2f8f63'] },
  buske: { n: 'Buske', cat: 'ute', pr: 70, w: 1, d: 1, b: 1, draw: 'bush', cols: ['#5fbf6f', '#ff7eb6', '#f6d04d'] },
  blommor: { n: 'Blomrabatt', cat: 'ute', pr: 90, w: 1, d: 1, b: 2, draw: 'flowers', cols: ['#ff7eb6', '#f6d04d', '#a05bd6', '#e2553f'], walk: 1, floor: 1 },
  grill: { n: 'Grill Sommarglöd', cat: 'ute', pr: 400, w: 1, d: 1, b: 0, draw: 'grill', cols: ['#3b3b48', '#e2553f'], use: STAND_FRONT, it: ['grilla'] },
  grill2: { n: 'Utekök Glöd', cat: 'ute', lv: 3, pr: 1900, w: 1, d: 1, b: 2, draw: 'grill', cols: ['#2e2e36', '#8f2f2f', '#c9ced6'], use: STAND_FRONT, it: ['grilla'] },
  bank_ute: { n: 'Parkbänk', cat: 'ute', pr: 280, w: 2, d: 1, b: 1, draw: 'bench', cols: ['#c98d5a', '#5fbf6f'], use: [{ a: [.5, 1.5], p: [.5, .5], f: [0, 1], pose: 'sit' }, { a: [1.5, 1.5], p: [1.5, .5], f: [0, 1], pose: 'sit' }], it: ['sitta'], seat: 1 },
  gunga: { n: 'Gungställning', cat: 'ute', pr: 450, w: 2, d: 1, b: 1, draw: 'swing', cols: ['#e2553f', '#3fa7d6'], use: [{ a: [1, 1.5], p: [1, .5], f: [0, 1], pose: 'swing' }], it: ['gunga'] },
  hack: { n: 'Häck', cat: 'ute', pr: 60, w: 1, d: 1, b: 1, draw: 'hedge', cols: ['#4fa65f'] }
};

// ---- handlingar på föremål ------------------------------------------------
// eff = förändring per spelminut. dur = minuter. till = stoppa när behovet är fullt.
const IT = {
  sova: { n: 'Sova', e: '💤', eff: { energi: .21, komfort: .2 }, until: s => (s.needs.energi >= 99.5 && hourOf() >= 5 && hourOf() < 21) || (s.needs.energi >= 90 && hourOf() >= 6 && hourOf() < 21), max: 720, auto: 1, anim: 'sleep' },   // på natten (21–05) sover man vidare även utvilad
  tupplur: { n: 'Ta en tupplur', e: '😴', eff: { energi: .18, komfort: .3 }, dur: 90, auto: 1, anim: 'sleep' },
  tupplur_soffa: { n: 'Slumra en stund', e: '😴', eff: { energi: .13, komfort: .3 }, dur: 60, auto: 1, pose: 'lie', anim: 'sleep' },
  laga: { n: 'Laga en måltid', e: '🍳', special: 'cook', adult: 1 },
  grupp: { n: 'Laga gruppmåltid', e: '🍲', special: 'cook', group: 1, adult: 1 },
  snack: { n: 'Ta ett mellanmål', e: '🥪', eff: { hunger: 2.4 }, dur: 9, cost: 8, auto: 1 },
  kaffe: { n: 'Brygga kaffe', e: '☕', eff: { energi: .8, noje: .3 }, dur: 12, cost: 5, auto: 1, adult: 1 },
  grilla: { n: 'Grilla korv', e: '🌭', special: 'cook', grill: 1, adult: 1 },
  tvatta_hander: { n: 'Tvätta händerna', e: '🧼', eff: { hygien: 1.4 }, dur: 5, auto: 1 },
  borsta: { n: 'Borsta tänderna', e: '🪥', eff: { hygien: 1.2 }, dur: 6 },
  klader: { n: 'Byta stil', e: '👗', special: 'dress' },
  ova_tal: { n: 'Öva tal i spegeln', e: '🗣️', eff: { noje: .15 }, skill: 'charm', dur: 60, auto: 1, minStage: 'barn' },
  toa: { n: 'Gå på toa', e: '🚽', eff: { blasa: 7, komfort: .2 }, until: s => s.needs.blasa >= 99, max: 25, auto: 1, after: 'tvatta_hander' },
  dusch: { n: 'Duscha', e: '🚿', eff: { hygien: 5.5 }, until: s => s.needs.hygien >= 99, max: 30, auto: 1, anim: 'shower', mood: ['fraschig'] },
  bada: { n: 'Ta ett bubbelbad', e: '🛁', eff: { hygien: 2.8, komfort: 1.2, noje: .5 }, dur: 45, auto: 1, anim: 'bath', mood: ['avslappnad'] },
  sitta: { n: 'Sitta', e: '🪑', eff: { komfort: 1.2 }, dur: 30, auto: 1 },
  tv: { n: 'Titta på tv', e: '📺', special: 'watch', eff: { noje: .8, komfort: .4 }, dur: 70, auto: 1 },
  tvspel: { n: 'Spela tv-spel', e: '🎮', special: 'watch', eff: { noje: 1.1 }, skill: 'logik', sk: .4, dur: 60, auto: 1, minStage: 'barn' },
  dansa: { n: 'Dansa', e: '🕺', eff: { noje: 1.1, energi: -.08, hygien: -.05 }, skill: 'fitness', sk: .6, dur: 40, auto: 1, anim: 'dance' },
  las: { n: 'Läsa en roman', e: '📖', special: 'read', eff: { noje: .7 }, skill: 'logik', sk: .5, dur: 60, auto: 1, minStage: 'barn' },
  las_kok: { n: 'Studera kokbok', e: '📕', special: 'read', eff: { noje: .2 }, skill: 'matlagning', dur: 60, auto: 1, minStage: 'tonaring' },
  titta_fisk: { n: 'Titta på fiskarna', e: '🐠', eff: { noje: .7, komfort: .1 }, dur: 30, auto: 1, mood: ['avslappnad'] },
  dator_spela: { n: 'Spela datorspel', e: '🕹️', eff: { noje: 1.2 }, skill: 'logik', sk: .3, dur: 60, auto: 1, minStage: 'barn' },
  surfa: { n: 'Surfa på nätet', e: '🌐', eff: { noje: .7, socialt: .25 }, dur: 45, auto: 1, minStage: 'barn' },
  programmera: { n: 'Programmera en app', e: '👩‍💻', eff: { noje: .2 }, skill: 'logik', dur: 120, minSkill: ['logik', 2], earn: s => 60 + s.skills.logik * 45, minStage: 'tonaring' },
  skriva: { n: 'Skriva på en roman', e: '✍️', eff: { noje: .4 }, skill: 'kreativitet', dur: 120, special: 'novel', minStage: 'tonaring' },
  jobb_sok: { n: 'Söka jobb', e: '📰', special: 'jobs', adult: 1 },
  laxor: { n: 'Göra läxor', e: '📝', eff: { noje: -.2 }, skill: 'logik', sk: .5, dur: 60, special: 'homework', kidsOnly: 1, auto: 1 },
  mala: { n: 'Måla en tavla', e: '🎨', eff: { noje: .7 }, skill: 'kreativitet', dur: 120, special: 'paint', auto: 1, minStage: 'barn', mood: ['inspirerad'] },
  gitarr: { n: 'Spela gitarr', e: '🎸', eff: { noje: .8 }, skill: 'musik', dur: 60, auto: 1, anim: 'guitar', minStage: 'barn' },
  piano: { n: 'Spela piano', e: '🎹', eff: { noje: .8 }, skill: 'musik', dur: 60, auto: 1, anim: 'piano', minStage: 'barn' },
  trana: { n: 'Springa på löpbandet', e: '🏃', eff: { noje: .3, energi: -.12, hygien: -.12 }, skill: 'fitness', dur: 45, auto: 1, minStage: 'tonaring', mood: ['energisk'] },
  schack: { n: 'Spela schack', e: '♟️', eff: { noje: .7 }, skill: 'logik', dur: 60, auto: 1, minStage: 'barn' },
  b_mata: { n: 'Ge bebisen flaska', e: '🍼', special: 'baby', bn: 'hunger', adultTeen: 1 },
  b_blojor: { n: 'Byta blöja', e: '🧷', special: 'baby', bn: 'hygien', adultTeen: 1 },
  b_gosa: { n: 'Gosa med bebisen', e: '🤗', special: 'baby', bn: 'socialt', adultTeen: 1 },
  b_vagga: { n: 'Vagga till sömns', e: '🌙', special: 'baby', bn: 'energi', adultTeen: 1 },
  leka: { n: 'Leka med leksaker', e: '🧸', eff: { noje: 1.3 }, skill: 'kreativitet', sk: .4, dur: 45, auto: 1, kidsOnly: 1 },
  vattna: { n: 'Vattna växten', e: '💧', dur: 4, special: 'water', auto: 1 },
  minnas: { n: 'Minnas', e: '🕊️', eff: { noje: -.1 }, dur: 20, mood: ['nostalgisk'] },
  rakningar: { n: 'Betala räkningar', e: '🧾', dur: 6, special: 'bills', auto: 1, adult: 1 },
  gunga: { n: 'Gunga', e: '🎠', eff: { noje: 1.2, komfort: .2 }, dur: 30, auto: 1, anim: 'swing' },
  barn_skaffa: { n: 'Mysa under täcket', e: '💞', special: 'woohoo' },
  ata: { n: 'Äta', e: '🍽️', special: 'eat' },
  portion: { n: 'Ta en portion', e: '🍽️', special: 'serving' }
};

// ---- känslor och stämningar (moodlets) ---------------------------------------
const EMO = {
  glad: ['Glad', '😊', '#5fbf6f'], strålande: ['Strålande', '🤩', '#2fb37a'], flortig: ['Flörtig', '😍', '#ff6fae'],
  inspirerad: ['Inspirerad', '💡', '#3fa7d6'], fokuserad: ['Fokuserad', '🧐', '#5b6cff'], energisk: ['Energisk', '💥', '#f2a541'],
  avslappnad: ['Avslappnad', '😌', '#7fd3c9'], neutral: ['Okej', '🙂', '#a3a3b2'], uttrakad: ['Uttråkad', '😑', '#a3a3b2'],
  ledsen: ['Ledsen', '😢', '#6b8bd6'], arg: ['Arg', '😠', '#e2553f'], spand: ['Spänd', '😬', '#e08a3f'], generad: ['Generad', '😳', '#ff8f8f'],
  trott: ['Trött', '🥱', '#8a8aa0'], obekvam: ['Obekväm', '😣', '#c98d62']
};
// möbelnivåer: dyrare möbler fyller behov snabbare och ger mer färdighet
const LVL = {
  1: { n: 'Bas', need: 1, sk: 1, c: '#a3a3b2' },
  2: { n: 'Bra', need: 1.2, sk: 1.1, c: '#5fbf6f' },
  3: { n: 'Fin', need: 1.45, sk: 1.25, c: '#5b6cff' },
  4: { n: 'Lyx', need: 1.8, sk: 1.5, c: '#d9a520' }
};
const lvOf = t => (OBJ[t] && OBJ[t].lv) || 1;

const MOODLETS = {
  lyx1: { n: 'Fin känsla', v: 8, emo: 'glad', dur: 180 },
  vann: { n: 'Vann lite pengar', v: 10, emo: 'glad', dur: 240 },
  vann_stort: { n: 'Storvinst!', v: 35, emo: 'strålande', dur: 1440 },
  'ångrar': { n: 'Ångrar sig', v: -10, emo: 'ledsen', dur: 360 },
  gjorde_ratt: { n: 'Gjorde det rätta', v: 10, emo: 'glad', dur: 360 },
  skuld: { n: 'Dåligt samvete', v: -10, emo: 'spand', dur: 480 },
  stolt: { n: 'Stolt', v: 16, emo: 'strålande', dur: 480 },
  'strålande_gåva': { n: 'Fick en efterlängtad present', v: 22, emo: 'strålande', dur: 720 },
  tjurig: { n: 'Tjurig', v: -12, emo: 'arg', dur: 360 },
  forkyld: { n: 'Förkyld', v: -12, emo: 'ledsen', dur: 1080 },
  studenten: { n: 'Studenten!', v: 30, emo: 'strålande', dur: 1440 },
  pensionar: { n: 'Nybliven pensionär', v: 20, emo: 'avslappnad', dur: 2880 },
  farval: { n: 'Tog farväl', v: 6, emo: 'ledsen', dur: 720 },
  lyx2: { n: 'Ren och skär lyx', v: 16, emo: 'strålande', dur: 300 },
  fraschig: { n: 'Nyduschad', v: 10, emo: 'glad', dur: 180 },
  avslappnad: { n: 'Avslappnad', v: 12, emo: 'avslappnad', dur: 180 },
  inspirerad: { n: 'Kreativt flyt', v: 8, emo: 'inspirerad', dur: 120 },
  energisk: { n: 'Endorfinkick', v: 10, emo: 'energisk', dur: 150 },
  fokus: { n: 'Kaffeklar', v: 6, emo: 'fokuserad', dur: 120 },
  god_mat: { n: 'Utsökt måltid', v: 14, emo: 'glad', dur: 240 },
  usel_mat: { n: 'Ätit något äckligt', v: -10, emo: 'obekvam', dur: 180 },
  pizza: { n: 'Pizzalycka', v: 12, emo: 'glad', dur: 200 },
  bra_samtal: { n: 'Härligt samtal', v: 10, emo: 'glad', dur: 180 },
  forlskad: { n: 'Pirr i magen', v: 18, emo: 'flortig', dur: 300 },
  kyss: { n: 'Första kyssen', v: 22, emo: 'flortig', dur: 480 },
  forlovad: { n: 'Förlovad!', v: 30, emo: 'strålande', dur: 1440 },
  gift: { n: 'Nygift', v: 35, emo: 'strålande', dur: 2880 },
  dumpad: { n: 'Krossat hjärta', v: -30, emo: 'ledsen', dur: 1440 },
  avvisad: { n: 'Avvisad', v: -14, emo: 'generad', dur: 240 },
  brak: { n: 'Grälat', v: -16, emo: 'arg', dur: 300 },
  befordrad: { n: 'Befordrad!', v: 25, emo: 'strålande', dur: 1440 },
  ny_fardighet: { n: 'Ny nivå', v: 12, emo: 'glad', dur: 240 },
  fint_rum: { n: 'Fint hemma', v: 8, emo: 'glad', dur: 30 },
  stokigt: { n: 'Trist rum', v: -6, emo: 'uttrakad', dur: 30 },
  olycka: { n: 'Pinsam olycka', v: -25, emo: 'generad', dur: 300 },
  svimmade: { n: 'Somnade på golvet', v: -18, emo: 'obekvam', dur: 360 },
  bebis: { n: 'Ny i familjen', v: 30, emo: 'strålande', dur: 2880 },
  sorg: { n: 'Sorg', v: -35, emo: 'ledsen', dur: 2880 },
  fodelsedag: { n: 'Födelsedag!', v: 20, emo: 'strålande', dur: 720 },
  hogtid: { n: 'Högtidsglädje', v: 14, emo: 'glad', dur: 900 },
  onskan: { n: 'Önskan uppfylld', v: 12, emo: 'glad', dur: 360 },
  stromlos: { n: 'Strömmen är avstängd', v: -14, emo: 'spand', dur: 60 },
  regn: { n: 'Mysigt regn', v: 4, emo: 'avslappnad', dur: 120 },
  sol: { n: 'Solsken', v: 6, emo: 'glad', dur: 120 },
  nostalgisk: { n: 'Saknad', v: -4, emo: 'ledsen', dur: 240 },
  skolbra: { n: 'Bra i skolan', v: 10, emo: 'glad', dur: 600 },
  lekte: { n: 'Lekstund', v: 10, emo: 'glad', dur: 180 },
  harlig_kram: { n: 'Värmande kram', v: 10, emo: 'glad', dur: 180 },
  skrattade: { n: 'Skrattattack', v: 12, emo: 'glad', dur: 180 },
  arbetsdag_bra: { n: 'Bra dag på jobbet', v: 10, emo: 'fokuserad', dur: 300 },
  arbetsdag_dalig: { n: 'Usel arbetsdag', v: -10, emo: 'spand', dur: 300 },
  missade_jobb: { n: 'Missade jobbet', v: -12, emo: 'spand', dur: 480 }
};

// ---- sociala handlingar ---------------------------------------------------------
// req(rel, a, b) => sant om tillgänglig. f = vänskap, r = romantik vid lyckat försök
const SOCIAL = [
  { id: 'halsa', n: 'Säga hej', e: '👋', g: 'Vänlig', f: 4, soc: 10, req: r => !r.met },
  { id: 'prata', n: 'Prata', e: '💬', g: 'Vänlig', f: 3, soc: 14, req: r => r.met },
  { id: 'skamta', n: 'Skämta', e: '🤣', g: 'Rolig', f: 6, soc: 14, fun: 10, risk: .25, req: r => r.met, mood: 'skrattade' },
  { id: 'komplimang', n: 'Ge en komplimang', e: '🌸', g: 'Vänlig', f: 5, soc: 12, skill: 'charm', req: r => r.met },
  { id: 'djupt', n: 'Djupt samtal', e: '🫶', g: 'Vänlig', f: 9, soc: 18, req: r => r.f >= 25, mood: 'bra_samtal' },
  { id: 'kram', n: 'Krama', e: '🤗', g: 'Vänlig', f: 7, soc: 16, req: r => r.f >= 30, risk: .1, mood: 'harlig_kram' },
  { id: 'leka', n: 'Leka kull', e: '🏃', g: 'Rolig', f: 8, soc: 12, fun: 18, req: (r, a, b) => r.met && (!isAdult(a) || !isAdult(b)), mood: 'lekte' },
  { id: 'saga', n: 'Läsa en saga', e: '📚', g: 'Vänlig', f: 8, soc: 14, req: (r, a, b) => isAdult(a) && b.stage === 'barn' },
  { id: 'brak', n: 'Bråka', e: '😤', g: 'Elak', f: -16, soc: 6, req: r => r.met, mood: 'brak', mean: 1 },
  { id: 'flort', n: 'Flörta', e: '😘', g: 'Romantisk', f: 2, r: 8, soc: 12, risk: .3, req: (r, a, b) => r.f >= 10 && romOk(a, b) },
  { id: 'romkram', n: 'Romantisk kram', e: '💗', g: 'Romantisk', f: 3, r: 9, soc: 14, risk: .2, req: (r, a, b) => r.r >= 20 && romOk(a, b), mood: 'forlskad' },
  { id: 'kyss', n: 'Kyssa', e: '💋', g: 'Romantisk', f: 4, r: 12, soc: 16, risk: .25, req: (r, a, b) => r.r >= 35 && romOk(a, b), mood: 'kyss' },
  { id: 'ihop', n: 'Fråga chans', e: '💞', g: 'Romantisk', f: 5, r: 10, soc: 12, risk: .2, req: (r, a, b) => r.r >= 50 && !r.st && romOk(a, b) && free(a, b), set: 'partner', mood: 'forlskad' },
  { id: 'fria', n: 'Fria', e: '💍', g: 'Romantisk', f: 8, r: 12, soc: 16, risk: .15, req: (r, a, b) => r.r >= 70 && r.st === 'partner' && isAdult(a) && isAdult(b), set: 'forlovad', mood: 'forlovad' },
  { id: 'gifta', n: 'Gifta sig', e: '💒', g: 'Romantisk', f: 10, r: 15, soc: 20, req: r => r.st === 'forlovad', set: 'gift', mood: 'gift' },
  { id: 'slut', n: 'Göra slut', e: '💔', g: 'Elak', f: -30, r: -60, soc: 0, req: r => ['partner', 'forlovad', 'gift'].includes(r.st), set: 'ex', mean: 1 },
  { id: 'flytta', n: 'Bjud att flytta in', e: '🏠', g: 'Vänlig', f: 2, soc: 6, req: (r, a, b) => b.role === 'guest' && (r.f >= 50 || r.st) && isAdult(a) && isAdult(b) },
  { id: 'hejda', n: 'Säga hej då', e: '🚪', g: 'Vänlig', f: 1, soc: 4, req: (r, a, b) => b.role === 'guest' }
];
// romantik bara mellan en kvinna och en man (par som redan finns i gamla sparfiler får vara kvar)
const romOk = (a, b) => ((a.g === 'k' && b.g === 'm') || (a.g === 'm' && b.g === 'k') || (typeof partnersOf === 'function' && partnersOf(a).includes(b.id))) && isAdult(a) === isAdult(b) && a.stage !== 'barn' && b.stage !== 'barn' && a.stage !== 'bebis' && b.stage !== 'bebis' && !(a.family && a.family === b.family && relatedBlood(a, b));
const free = () => true;
function relatedBlood(a, b) { return (a.parents || []).includes(b.id) || (b.parents || []).includes(a.id) || ((a.parents || []).some(p => (b.parents || []).includes(p))); }

// ---- önskningar -------------------------------------------------------------------
const WISHES = [
  { id: 'w_las', t: 'Läsa en bok', e: '📖', ev: 'it', m: { id: 'las' }, p: 100 },
  { id: 'w_mala', t: 'Måla en tavla', e: '🎨', ev: 'it', m: { id: 'mala' }, p: 150, st: 'barn' },
  { id: 'w_laga', t: 'Laga en riktig måltid', e: '🍳', ev: 'meal', p: 120, adult: 1 },
  { id: 'w_grupp', t: 'Laga mat åt hela familjen', e: '🍲', ev: 'groupmeal', p: 200, adult: 1 },
  { id: 'w_pizza', t: 'Beställa pizza', e: '🍕', ev: 'pizza', p: 100 },
  { id: 'w_tv', t: 'Titta på tv', e: '📺', ev: 'it', m: { id: 'tv' }, p: 60 },
  { id: 'w_dans', t: 'Dansa till musik', e: '🕺', ev: 'it', m: { id: 'dansa' }, p: 100 },
  { id: 'w_trana', t: 'Träna en stund', e: '🏃', ev: 'it', m: { id: 'trana' }, p: 120, st: 'tonaring' },
  { id: 'w_bad', t: 'Ta ett bubbelbad', e: '🛁', ev: 'it', m: { id: 'bada' }, p: 100 },
  { id: 'w_skamt', t: 'Dra ett skämt', e: '🤣', ev: 'social', m: { id: 'skamta' }, p: 80 },
  { id: 'w_kram', t: 'Krama någon', e: '🤗', ev: 'social', m: { id: 'kram' }, p: 120 },
  { id: 'w_flort', t: 'Flörta med någon', e: '😘', ev: 'social', m: { id: 'flort' }, p: 150, adult: 1 },
  { id: 'w_kyss', t: 'Kyssa någon', e: '💋', ev: 'social', m: { id: 'kyss' }, p: 250, adult: 1 },
  { id: 'w_ny', t: 'Träffa någon ny', e: '👋', ev: 'social', m: { id: 'halsa' }, p: 150 },
  { id: 'w_bjud', t: 'Bjuda hem någon', e: '🏠', ev: 'invite', p: 150 },
  { id: 'w_skill', t: 'Bli bättre på något', e: '⭐', ev: 'skill', p: 200 },
  { id: 'w_kop', t: 'Köpa något nytt till hemmet', e: '🛍️', ev: 'buy', p: 100 },
  { id: 'w_jobb', t: 'Skaffa ett jobb', e: '💼', ev: 'job', p: 200, adult: 1, need: s => !s.job },
  { id: 'w_befordran', t: 'Bli befordrad', e: '📈', ev: 'promo', p: 400, adult: 1, need: s => !!s.job },
  { id: 'w_gitarr', t: 'Spela musik', e: '🎸', ev: 'it', m: { id: 'gitarr' }, p: 100, st: 'barn' },
  { id: 'w_schack', t: 'Spela schack', e: '♟️', ev: 'it', m: { id: 'schack' }, p: 100, st: 'barn' },
  { id: 'w_vattna', t: 'Vattna växterna', e: '💧', ev: 'it', m: { id: 'vattna' }, p: 60 },
  { id: 'w_saga', t: 'Läsa en saga för ett barn', e: '📚', ev: 'social', m: { id: 'saga' }, p: 200, adult: 1 },
  { id: 'w_leka', t: 'Leka med leksaker', e: '🧸', ev: 'it', m: { id: 'leka' }, p: 80, kid: 1 },
  { id: 'w_laxor', t: 'Göra läxorna', e: '📝', ev: 'it', m: { id: 'laxor' }, p: 150, kid: 1 },
  { id: 'w_salja', t: 'Sälja en tavla', e: '💵', ev: 'sell', p: 200 },
  { id: 'w_kaffe', t: 'Dricka kaffe', e: '☕', ev: 'it', m: { id: 'kaffe' }, p: 60, adult: 1 },
  { id: 'w_gunga', t: 'Gunga', e: '🎠', ev: 'it', m: { id: 'gunga' }, p: 80 },
  { id: 'w_grilla', t: 'Grilla', e: '🌭', ev: 'it', m: { id: 'grilla' }, p: 120, adult: 1 }
];
const REWARDS = [
  { id: 'r_sovare', n: 'Supersovare', e: '😴', d: 'Energin räcker 25 % längre.', p: 1200 },
  { id: 'r_mage', n: 'Järnmage', e: '🥘', d: 'Hungern växer 25 % långsammare.', p: 1200 },
  { id: 'r_fraschis', n: 'Alltid fräsch', e: '🌼', d: 'Hygienen håller 30 % längre.', p: 1000 },
  { id: 'r_blasa', n: 'Kamelblåsa', e: '🐫', d: 'Blåsan fylls 30 % långsammare.', p: 900 },
  { id: 'r_snabb', n: 'Snabblärd', e: '🧠', d: 'Alla färdigheter går 30 % fortare.', p: 2500 },
  { id: 'r_fjaril', n: 'Social fjäril', e: '🦋', d: 'Samtal ger 50 % mer sällskap.', p: 1500 },
  { id: 'r_pensel', n: 'Gyllene pensel', e: '🖌️', d: 'Tavlor och romaner säljs för dubbelt.', p: 2000 },
  { id: 'r_raket', n: 'Karriärraket', e: '🚀', d: 'Arbetsprestationen växer 40 % fortare.', p: 2500 },
  { id: 'r_sol', n: 'Solstråle', e: '🌞', d: 'Alltid lite gladare (+10 i humör).', p: 3000 },
  { id: 'r_ungdom', n: 'Ungdomselixir', e: '🧪', d: 'Ger fem extra dagar i nuvarande livsfas.', p: 3500, once: 0 }
];

// ---- namn -----------------------------------------------------------------------
const NAMES_A = ['Alva', 'Elsa', 'Maja', 'Saga', 'Wilma', 'Ebba', 'Freja', 'Signe', 'Astrid', 'Nora', 'Ines', 'Vera', 'Tyra', 'Siri', 'Juni', 'Märta', 'Ella', 'Stina', 'Mio', 'Kim'];
const NAMES_B = ['Elias', 'Liam', 'Hugo', 'Noah', 'Alfred', 'Ludvig', 'Sixten', 'Malte', 'Frans', 'Otto', 'Vidar', 'Theo', 'Isak', 'Erik', 'Arvid', 'Melker', 'Juno', 'Sam', 'Love', 'Charlie'];
const SURNAMES = ['Lingonberg', 'Snickare', 'Sockerbit', 'Klöverhult', 'Bullström', 'Granlund', 'Myrberg', 'Pepparkvist', 'Fjällrot', 'Solberg', 'Ekorrsson', 'Kanelius', 'Hallonqvist', 'Mossberg', 'Vindfjäll',
  'Blåbärsson', 'Rönnqvist', 'Hasselgren', 'Smultronlund', 'Tallbacka', 'Vassbo', 'Lönnberg', 'Kaprifol', 'Ängström', 'Björklöv', 'Mandelholm', 'Ljungdahl', 'Strandvik', 'Kardemumma', 'Ekelund'];
// taket för personer i stan: inga nya familjer flyttar in eller bygger hus när stan har så här många (födda bebisar har ett eget, lägre tak)
const NPC_TAK = 60;
