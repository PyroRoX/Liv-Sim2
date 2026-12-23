'use strict';
// ============================================================================================
// Rörelserna som data (motorn ligger i js/rorelser.js). Allt mäts i figurens egna enheter:
// y uppåt från golvet, z framåt, x åt figurens vänster. Vinklar i radianer.
//
// Kanaler: rx ry rz (hela kroppen), hip (höfthöjd), sp sr sy (ryggen: framåt, åt sidan, vrida),
//   hp hy hr (huvudet: nicka, vrida, luta), a0p a0r a0e / a1p a1r a1e (armarna: framåt, utåt, armbåge;
//   0 = högra armen, 1 = vänstra), l0p l0r l0k / l1p l1r l1k (benen: framåt, utåt, knä),
//   h0 h1 (händerna) och f0 f1 (fötterna): [x, y, z] låses mot en punkt, med vikten h0w h1w f0w f1w.
//   y = 'golv' betyder golvet under figuren (sittande figurer).
// En rörelse: lag (vilka lager den styr: ben, kropp, armar, huvud), loop (sekunder för ett varv),
//   keys [[tid, {kanal: värde}]], in (spelas en gång först), inFran ({förra rörelsen: in}),
//   brus ({kanal: [storlek, Hz, fas]}: lugnt svajande, olika för varje person),
//   par (rörelse mellan två figurer: motorn räknar ut händernas mål på den andra).
// ============================================================================================
const ROR_LAGER = ['ben', 'kropp', 'armar', 'huvud'];
const ROR_KROPP = {          // skelettets mått vid skala 1 (barn och äldre skalas med STAGES[].s)
  hip: 18, pelvis: 4.2, thigh: 8.5, shin: 7.5, ankle: 2,
  spine: 19, armY: 16, upper: 7.5, fore: 6.5, neck: 22, head: 9
};
// vila: armarna lite ut från kroppen och lite böjda
const ROR_VILA = { hip: 18, a0r: .1, a1r: .1, a0e: .14, a1e: .14 };
// gång och spring: steglängden räknas ut så att fötterna inte glider (2 × benlängd × sin(utslag))
const ROR_GANG = {
  // utslag/maxUtslag: benets vinkel vid lugn och snabb gång, stod: andel av varvet en fot bär, lyft: foten i
  // svingfasen, sank: hur mycket höften sjunker, vagg: tyngden åt sidan, maxHz: varv per sekund innan steget blir längre
  ga: { utslag: .42, maxUtslag: .78, stod: .58, lyft: 2.6, sank: .995, vagg: .5, arm: .5, armbage: .35, luta: .06, vrid: .07, huvud: .03, maxHz: 1.9, flyg: 0 },
  spring: { utslag: .55, maxUtslag: .85, stod: .4, lyft: 5, sank: .955, vagg: .3, arm: .9, armbage: 1.4, luta: .2, vrid: .1, huvud: .05, maxHz: 2.6, flyg: 2.2 },
  // olika gång efter person (gånger värdet ovan, luta ersätts)
  barn: { lyft: 1.2, maxHz: 1.2, arm: 1.1 }, aldre: { luta: .16, utslag: .85, maxUtslag: .85, lyft: .6, arm: .6, vagg: 1.4 }
};
const ROR_RORELSER = {
  // stå och vänta: andas, flytta vikten, titta sig omkring (fötterna står kvar)
  sta: {
    lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 12,
    keys: [
      [0, { rx: 0, sr: 0, l0k: .04, l1k: .04 }],
      [2.6, { rx: 1.3, sr: -.035, l0k: .02, l1k: .2 }],
      [5.4, { rx: 1.3, sr: -.035, l0k: .02, l1k: .2 }],
      [7.2, { rx: -1.1, sr: .03, l0k: .18, l1k: .02 }],
      [10.6, { rx: -1.1, sr: .03, l0k: .18, l1k: .02 }]
    ],
    fot: [[-4.2, 'golv', .5], [4.2, 'golv', .5]],
    brus: { sp: [.014, .25], a0r: [.03, .25], a1r: [.03, .25], hy: [.32, .07], hp: [.06, .11, 1], a0p: [.04, .09], a1p: [.04, .11, 2] },
    // resa sig från stolen: luta sig fram, trycka ifrån och räta på sig
    // (kroppen glider ner från sitsen till golvet på 0,45 s samtidigt, därför höften 5 → 18 på samma tid)
    inFran: { sitta: [[0, { sp: .25, hip: 5, a0p: .4, a1p: .4, a0e: .5, a1e: .5 }], [.15, { sp: .5 }], [.45, { sp: .12, hip: 18 }], [.75, { sp: 0, a0p: 0, a1p: 0, a0e: .14, a1e: .14 }]] }
  },
  // sitta: låren framåt, fötterna i golvet, lutad bakåt med händerna i knät
  sitta: {
    lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 16,
    keys: [
      [0, { hip: 5, sp: -.08, l0p: 1.45, l1p: 1.45, l0r: .06, l1r: .06 }],
      [7, { hip: 5, sp: -.12, sr: .03 }],
      [12, { hip: 5, sp: -.06, sr: -.02 }]
    ],
    fot: [[-4.6, 'golv', 12.5], [4.6, 'golv', 12.5]],
    hand: [[-5.5, 8.5, 9], [5.5, 8.5, 9]], handw: .85,
    brus: { sp: [.012, .25], hy: [.28, .06], hp: [.05, .1, 1] },
    // sätta sig: luta sig fram, sänka sig och luta sig tillbaka
    // (kroppen glider upp till sitsen på 0,45 s samtidigt, därför höften 18 → 5 på samma tid)
    in: [[0, { hip: 18, sp: .1, l0p: .2, l1p: .2, a0p: .3, a1p: .3 }], [.22, { sp: .35 }], [.45, { hip: 5, l0p: 1.45, l1p: 1.45 }], [.75, { sp: -.08, a0p: 0, a1p: 0 }]]
  },
  // ligga (sängen, badkaret): stilla, bara andningen
  ligga: { lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 1, keys: [[0, {}]], brus: { sp: [.01, .2] } },
  // cykla (sittande): fötterna trampar runt
  cykla: {
    lag: ['ben'], loop: 1, keys: [[0, { hip: 5, l0p: 1.3, l1p: 1.3 }]],
    fot: [[-3.5, 'golv', 11], [3.5, 'golv', 11]],
    brus: { f0y: [2.5, 1.3, 0, 1], f0z: [2.5, 1.3, 1.5708, 1], f1y: [2.5, 1.3, 3.1416, 1], f1z: [2.5, 1.3, 4.7124, 1] }
  },
  // laga mat: framåtlutad mot spisen, ena handen håller kastrullen och den andra rör om
  laga: {
    lag: ['kropp', 'armar', 'huvud'], loop: 6,
    keys: [[0, { sp: .14, hp: .32, hy: .1 }], [3, { sp: .1, hp: .36, hy: -.08 }]],
    hand: [[-5, 28.5, 10], [5, 29, 10.5]], handw: 1,
    brus: { h1x: [2, .8, 0, 1], h1z: [1.8, .8, 1.5708, 1], h1y: [.6, 1.6], sy: [.05, .4], h0y: [.4, .3] }
  },
  // äta stående: vänster hand håller tallriken framför magen, höger hand för gaffeln till munnen och tillbaka
  // (huvudet nickar ner mot tallriken och möter gaffeln)
  ata: {
    lag: ['kropp', 'armar', 'huvud'], loop: 3.4,
    hand: [[-1, 28.5, 10.5], [4, 27, 9.5]], handw: 1,
    keys: [
      [0, { h0x: -1, h0y: 28.5, h0z: 10.5, hp: .26, sp: .04 }],
      [.7, { h0x: -1.2, h0y: 31, h0z: 11, hp: .22 }],
      [1.15, { h0x: -1.5, h0y: 42, h0z: 7, hp: .04, sp: .07 }],
      [1.55, { h0x: -1.5, h0y: 42, h0z: 7, hp: .02 }],
      [2.2, { h0x: -1, h0y: 29, h0z: 10.5, hp: .2, sp: .04 }],
      [2.8, { h0x: -.6, h0y: 28.5, h0z: 10.8, hp: .26 }]
    ],
    brus: { hy: [.08, .2], h1y: [.3, .4] }
  },
  // äta sittande (vid bordet): samma rörelse, med tallriken nere vid bordsskivan
  ata_sitt: {
    lag: ['kropp', 'armar', 'huvud'], loop: 3.4,
    hand: [[-1, 14, 12], [4, 12.5, 11]], handw: 1,
    keys: [
      [0, { h0x: -1, h0y: 14, h0z: 12, hp: .3, sp: .12 }],
      [.7, { h0x: -1.2, h0y: 17, h0z: 12, hp: .26 }],
      [1.15, { h0x: -1.5, h0y: 29, h0z: 7.5, hp: .06, sp: .1 }],
      [1.55, { h0x: -1.5, h0y: 29, h0z: 7.5, hp: .04 }],
      [2.2, { h0x: -1, h0y: 15, h0z: 12, hp: .24, sp: .12 }],
      [2.8, { h0x: -.6, h0y: 14, h0z: 12.3, hp: .3 }]
    ],
    brus: { hy: [.08, .2], h1y: [.3, .4] }
  },
  // prata: handgester i tur och ordning, nickar och lutar huvudet
  prata: {
    lag: ['kropp', 'armar', 'huvud'], loop: 5.2,
    keys: [
      [0, { a1p: .35, a1e: 1.25, a1r: .15, a0p: .1, a0e: .3 }],
      [.7, { a1p: .75, a1e: 1.45, a1r: .3, hr: .06 }],
      [1.5, { a1p: .45, a1e: 1.1, a1r: .2 }],
      [2.4, { a1p: .1, a1e: .3, a0p: .7, a0e: 1.45, a0r: .3, hr: -.05, sy: .05 }],
      [3.3, { a0p: .5, a0e: 1.2, a0r: .2 }],
      [4.3, { a0p: .1, a0e: .3, a1p: .35, a1e: 1.25, sy: -.03, hr: 0 }]
    ],
    brus: { hp: [.06, 1.6], hy: [.12, .3], sp: [.02, .5], a1p: [.08, 2.2], a0p: [.06, 1.9, 1] }
  },
  // kram: öppna armarna, kliv in bröst mot bröst, huvudet förbi den andras (åt var sitt håll) och håll om.
  // Motorn räknar ut var händerna hamnar på den andra (ROR_PAR.kram) och böjer knäna mot ett barn.
  kram: {
    lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 4, par: 'kram',
    in: [[0, { a0p: .9, a1p: .9, a0r: .7, a1r: .7, a0e: .45, a1e: .45, h0w: 0, h1w: 0, sp: -.04, hr: 0 }], [.35, { h0w: .4, h1w: .4, sp: .02 }], [.6, { h0w: 1, h1w: 1, sp: .04, sr: -.1, hr: -.28, rx: 2.5 }]],
    keys: [[0, { h0w: 1, h1w: 1, sp: .04, sr: -.1, hr: -.28, rx: 2.5 }], [2, { h0w: 1, h1w: 1, sp: .05, sr: -.13, hr: -.32, rx: 2.9 }]],
    fot: [[-4.2, 'golv', 0], [4.2, 'golv', 0]],
    brus: { hp: [.03, .3] }
  },
  // kyss: luta sig fram tills ansiktena möts, huvudet lite på sned, och håll den andras händer
  kyss: {
    lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 4, par: 'kyss',
    in: [[0, { h0w: 0, h1w: 0, hr: 0, hp: 0 }], [.55, { h0w: 1, h1w: 1, hr: -.18, hp: .1 }]],
    keys: [[0, { h0w: 1, h1w: 1, hr: -.18, hp: .1 }], [2, { h0w: 1, h1w: 1, hr: -.22, hp: .12 }]],
    fot: [[-4.2, 'golv', 0], [4.2, 'golv', -1.5]],
    brus: { sr: [.015, .3] }
  }
};
// vilken rörelse en anim (från spelet) får i varje lager; det som saknas använder de gamla vinklarna
// (finns '<namn>_sitt' används den när figuren sitter)
const ROR_ANIM = { cook: 'laga', talk: 'prata', hug: 'kram', kiss: 'kyss', eat: 'ata' };
