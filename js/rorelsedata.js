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
    keys: [[0, { sp: .24, hp: .42, hy: .1 }], [3, { sp: .2, hp: .46, hy: -.08 }]], fram: 16,
    hand: [[-5, 18, 11], [5, 19, 11.5]], handw: 1,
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
// ---- handlingar, lekar, sport och gester --------------------------------------------------------------
// KAH: armarna, kroppen och huvudet (benen står eller sitter som förut). Händer: [x (åt vänster), y, z (framåt)].
const KAH = ['kropp', 'armar', 'huvud'];
Object.assign(ROR_RORELSER, {
  // vinka: höger arm upp, handen vinkar från armbågen
  vinka: { lag: KAH, loop: 2, keys: [[0, { a0p: .25, a0r: 2.45, a0e: .55, hr: .06 }]], brus: { a0e: [.35, 2.2, 0, 1], a0r: [.1, 2.2, 1.57, 1] } },
  // göra något med händerna (maskiner, dörrar, disk, verktyg): båda händerna framför sig och lite pill
  // (fram: figuren kliver närmare möbeln, eller sätter sig längre fram på en bred pall)
  pilla: { lag: KAH, loop: 4, fram: 14, hand: [[-4, 18, 11], [4, 18.5, 11]], keys: [[0, { hp: .4, sp: .18 }]], brus: { h0y: [.8, 1.3], h1y: [.6, 1.1, 2], h0x: [.8, .7], hy: [.1, .3] } },
  pilla_sitt: { lag: KAH, loop: 4, hand: [[-4, 7, 15], [4, 7, 15]], keys: [[0, { hp: .3, sp: .35 }]], brus: { h0y: [.6, 1.3], h1y: [.5, 1.1, 2], h0x: [.8, .7], hy: [.1, .3] } },
  // jubla och hoppa: armarna upp och ner i takt
  jubla: { lag: KAH, loop: 1, keys: [[0, { a0p: .3, a1p: .3, a0r: 2.65, a1r: 2.65, a0e: .3, a1e: .3, hp: -.12 }]], brus: { a0r: [.25, 2.4, 0, 1], a1r: [.25, 2.4, 0, 1], a0e: [.25, 2.4, 1.57, 1], a1e: [.25, 2.4, 1.57, 1], sp: [.04, 2.4, 0, 1] } },
  // dansa: böjda armar som pumpar omväxlande, kroppen gungar och vrider sig
  dansa: { lag: KAH, loop: 2, keys: [[0, { a0p: .55, a1p: .55, a0r: .45, a1r: .45, a0e: 1.5, a1e: 1.5 }]], brus: { a0p: [.45, 1, 0, 1], a1p: [.45, 1, 3.14, 1], sr: [.1, 1, 0, 1], sy: [.16, .5, 0, 1], hr: [.1, 1, 1.57, 1], a0r: [.15, .5, 0, 1], a1r: [.15, .5, 1.57, 1] } },
  // läsa: boken i båda händerna, huvudet ner; ibland vänder högerhanden blad
  lasa: { lag: KAH, loop: 7, hand: [[-3.5, 30, 9], [3.5, 30, 9]], keys: [[0, { hp: .36, h0x: -3.5 }], [5.6, { h0x: -3.5, hp: .36 }], [6.1, { h0x: 2, hp: .4 }], [6.6, { h0x: -3.5 }]], brus: { hy: [.1, .25], h1y: [.4, .3] } },
  // skriva på datorn: händerna på tangentbordet och snabba fingrar
  skriva: { lag: KAH, loop: 5, fram: 4, hand: [[-4, 19, 10], [4, 19, 10]], keys: [[0, { hp: .2, sp: .1 }]], brus: { h0y: [.45, 6, 0, 1], h1y: [.45, 6, 1.7, 1], h0x: [.5, .6], h1x: [.5, .7, 1], hy: [.06, .3] } },
  skriva_sitt: { lag: KAH, loop: 5, hand: [[-4, 6.5, 18], [4, 6.5, 18]], keys: [[0, { hp: .22, sp: .4 }]], brus: { h0y: [.45, 6, 0, 1], h1y: [.45, 6, 1.7, 1], h0x: [.5, .6], h1x: [.5, .7, 1], hy: [.06, .3] } },
  // spela gitarr: vänster hand på halsen, höger slår ackord över kroppen
  gitarr: { lag: KAH, loop: 4, hand: [[-2, 25, 9], [8, 30, 8]], keys: [[0, { hp: .2, hr: .08 }]], brus: { h0y: [1.6, 3, 0, 1], h1x: [1, .5], sy: [.04, .5], hp: [.06, 1.5, 0, 1] } },
  // spela piano: händerna över tangenterna, glider åt sidorna och slår an
  piano: { lag: KAH, loop: 6, fram: 4, hand: [[-5, 19, 10], [5, 19, 10]], keys: [[0, { hp: .2, sp: .1 }]], brus: { h0x: [2.2, .35], h1x: [2.2, .45, 1], h0y: [.7, 4, 0, 1], h1y: [.7, 4, 2, 1], sr: [.04, .35], hy: [.12, .3] } },
  piano_sitt: { lag: KAH, loop: 6, fram: 6, hand: [[-5, 13, 19], [5, 13, 19]], keys: [[0, { hp: .2, sp: .3 }]], brus: { h0x: [2.2, .35], h1x: [2.2, .45, 1], h0y: [.7, 4, 0, 1], h1y: [.7, 4, 2, 1], sr: [.04, .35], hy: [.12, .3] } },
  // sjunga: mikrofonen vid munnen, andra armen gestikulerar, huvudet lite bakåt
  sjunga: { lag: KAH, loop: 4, hand: [[-1.5, 39, 8], null], keys: [[0, { a1p: .4, a1r: .55, a1e: .7, hp: -.1 }], [2, { a1p: .7, a1r: .9, a1e: .4, hp: -.05 }]], brus: { a1r: [.2, .5], hr: [.08, .6], sp: [.03, 1] } },
  // mysa (i soffan, med någon): lutar sig åt sidan med armarna om sig, huvudet på sned
  mysa: { lag: KAH, loop: 8, keys: [[0, { sr: .1, hr: .22, a0p: .55, a1p: .55, a0e: 1.7, a1e: 1.6, a0r: .2, a1r: .2 }]], brus: { sr: [.03, .2], hr: [.05, .15] } },
  // plaska (i poolen): armarna slår omväxlande ner i vattnet
  plaska: { lag: KAH, loop: 1, keys: [[0, { a0p: .9, a1p: .9, a0r: .5, a1r: .5, a0e: .3, a1e: .3 }]], brus: { a0p: [.55, 1.2, 0, 1], a1p: [.55, 1.2, 3.14, 1], sr: [.06, 1.2, 0, 1] } },
  // lyfta skivstång: från axlarna rakt upp och ner igen
  lyfta: { lag: KAH, loop: 2.6, hand: [[-7, 36, 4], [7, 36, 4]], keys: [[0, { h0y: 36, h1y: 36, hp: -.05 }], [1.1, { h0y: 46, h1y: 46, hp: -.15 }], [1.6, { h0y: 46, h1y: 46 }], [2.4, { h0y: 36, h1y: 36, hp: -.05 }]] },
  // cykla (motionscykel, cykel): framåtlutad med händerna på styret
  styra: { lag: KAH, sitt: 1, loop: 4, hand: [[-5, 15, 16], [5, 15, 16]], keys: [[0, { sp: .3, hp: -.2 }]], brus: { sy: [.06, .65, 0, 1], sr: [.04, .65, 1.57, 1] } },
  // boxas: garden vid ansiktet, slag med höger och vänster om vartannat
  boxas: { lag: KAH, loop: 1.4, fram: 14, keys: [
    [0, { a0p: 1.2, a1p: 1.25, a0r: .25, a1r: .25, a0e: 2.1, a1e: 2.1, sy: 0, sp: .1 }],
    [.25, { a0p: 1.55, a0e: .15, a0r: .1, sy: .22 }], [.5, { a0p: 1.2, a0e: 2.1, a0r: .25, sy: 0 }],
    [.95, { a1p: 1.55, a1e: .15, a1r: .1, sy: -.22 }], [1.2, { a1p: 1.25, a1e: 2.1, a1r: .25, sy: 0 }]], brus: { hp: [.05, 1.4, 0, 1] } },
  // trumma: händerna över trummorna, upp och ner
  trumma: { lag: KAH, sitt: 1, loop: 2, hand: [[-5, 11, 13], [5, 11, 13]], keys: [[0, { hp: .2, sp: .12 }]], brus: { h0y: [2.2, 4, 0, 1], h1y: [2.2, 4, 3.14, 1], h0x: [1.5, .5], h1x: [1.5, .6, 1], hp: [.08, 2, 0, 1] } },
  // dreja: framåtlutad, händerna om leran på drejskivan
  dreja: { lag: KAH, sitt: 1, loop: 5, hand: [[-2.5, 3, 14], [2.5, 3, 14]], keys: [[0, { sp: .55, hp: .55 }]], brus: { h0y: [.8, .6], h1y: [.8, .6, 1], h0z: [.5, .5], h1z: [.5, .5, 2] } },
  // arkadspel: höger hand på spaken, vänster trycker på knapparna
  arkad: { lag: KAH, loop: 3, fram: 9, hand: [[-4, 18.5, 10], [4, 18.5, 10]], keys: [[0, { hp: .25, sp: .1 }]], brus: { h0x: [1.2, 2.5], h0z: [1, 2], h1y: [.6, 6, 0, 1], sy: [.05, .5] } },
  // biljard: lutad fram över bordet, vänster hand är stöd och höger drar kön fram och tillbaka
  // (benen böjs lite och ena foten tar ett steg bakåt)
  biljard: { lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 3, hand: [[-3, 15, 1], [2, 9, 22]], fot: [[-4.5, 'golv', 3], [4.5, 'golv', -5]],
    keys: [[0, { hip: 15, sp: .9, hp: -.75, sy: -.1 }]], brus: { h0z: [3, .5, 0, 1] } },
  // teleskop: på huk vid okularet, ena handen vid okularet och den andra längre upp på tuben
  kikare: { lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 6, fram: 8, hand: [[-3, 29, 11], [3, 33, 17]], fot: [[-4.5, 'golv', 1], [4.5, 'golv', 3]],
    keys: [[0, { hip: 9.5, sp: .45, hp: -.3 }]], brus: { hy: [.08, .12], sy: [.04, .12] } },
  // trädgård: böjd framåt med händerna nere i rabatten
  // (sitter på huk: höften ner och knäna böjs, fötterna står kvar)
  rabatt: { lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 4, fram: 11.5, hand: [[-3, 8, 15.5], [3, 9, 15]], fot: [[-4.5, 'golv', 2], [4.5, 'golv', 2]],
    keys: [[0, { hip: 9, sp: .5, hp: .3 }]], brus: { h0y: [1.5, 1.1, 0, 1], h1y: [1, .7], h0x: [1, .5] } },
  // yoga: armarna upp, ut åt sidorna och händerna mot bröstet, lugna andetag
  yoga: { lag: KAH, loop: 12, keys: [
    [0, { a0p: .1, a1p: .1, a0r: 2.75, a1r: 2.75, a0e: .1, a1e: .1, hp: -.1 }], [3.5, { a0r: 2.75, a1r: 2.75, hp: -.1 }],
    [4.5, { a0p: 0, a1p: 0, a0r: 1.55, a1r: 1.55, a0e: .05, a1e: .05, hp: 0 }], [7.5, { a0r: 1.55, a1r: 1.55 }],
    [8.5, { a0p: .9, a1p: .9, a0r: .25, a1r: .25, a0e: 2.2, a1e: 2.2, hp: .1 }], [11, { a0p: .9, a1p: .9, a0e: 2.2, a1e: 2.2 }]], brus: { sp: [.02, .2, 0, 1] } },
  // skratta: händerna mot magen, kroppen skakar och huvudet åker bakåt
  skratta: { lag: KAH, loop: 2, hand: [[-3, 24, 8], [3, 24.5, 8]], keys: [[0, { sp: .12, hp: -.18 }]], brus: { sp: [.06, 3, 0, 1], hp: [.08, 3, 0, 1], h0y: [.5, 3, 0, 1], h1y: [.5, 3, .5, 1] } },
  // korsade armar: händerna vid den andra armens armbåge
  korsa: { lag: KAH, loop: 8, hand: [[4.5, 28, 6.5], [-4.5, 29, 7]], keys: [[0, { hr: .05 }]], brus: { hy: [.12, .15], sp: [.015, .25] } },
  // måla vid staffliet: höger hand penslar, vänster håller paletten
  mala: { lag: KAH, loop: 5, fram: 19, hand: [[-1, 28.5, 14], [6, 23.5, 8]], keys: [[0, { hp: .05, hy: .1 }]], brus: { h0x: [2, .7], h0y: [2, .5, 1], h0z: [.5, .9], hr: [.06, .3] } },
  // spela tv-spel: handkontrollen i båda händerna, tummarna trycker
  spela: { lag: KAH, loop: 4, hand: [[-2.5, 27, 10], [2.5, 27, 10]], keys: [[0, { hp: .1 }]], brus: { h0y: [.3, 5, 0, 1], h1y: [.3, 4, 1, 1], sy: [.05, .4], h0x: [.4, .7] } },
  // gunga: händerna uppe på repen (sittande)
  gunga: { lag: ['armar'], loop: 1, hand: [[-7.5, 33, 1], [7.5, 33, 1]] },
  // gester mellan två: high five, arm i arm, tröstande hand på axeln
  // high five (par): handen upp och bakåt, sedan fram mot den andras hand (smäll) och ett litet studs efteråt
  // (utan någon att möta: armen rakt upp)
  highfive: { lag: KAH, loop: 1.2, par: 'highfive',
    in: [[0, { a0p: .35, a0r: 2.75, a0e: .1, hp: -.08, h0w: 0, h0z: 0 }], [.35, { h0w: .9, h0z: -4, sp: -.05 }], [.55, { h0w: 1, h0z: 0, sp: .04 }]],
    keys: [[0, { a0p: .35, a0r: 2.75, a0e: .1, hp: -.08, h0w: 1, h0z: 0, sp: .02 }], [.6, { h0w: 1, h0z: -1.2 }]] },
  // arm i arm (par): motorn väljer den inre armen och lägger handen om den andras armbåge
  armkrok: { lag: KAH, loop: 4, par: 'armkrok', keys: [[0, { hy: 0 }]], brus: { hy: [.1, .3], h0y: [.3, .5], h1y: [.3, .5] } },
  // trösta (par, den andra behöver inte göra något): handen på axeln, huvudet på sned, en lugn klapp
  trosta: { lag: KAH, loop: 6, par: 'trosta', parAnnan: 1, keys: [[0, { a0p: 1.3, a0r: .1, a0e: .35, hr: .12, hp: .06 }]], brus: { h0y: [.5, 1.2, 0, 1], hp: [.03, .3] } },
  // arg: höger näve skakar, vänster arm spänd
  arg: { lag: KAH, loop: 2, keys: [[0, { a0p: .7, a0r: .8, a0e: 1.9, a1p: -.15, a1r: .25, a1e: .3, hp: .08 }]], brus: { a0e: [.25, 4.5, 0, 1], a0p: [.1, 4.5, 1, 1] } },
  // rycka på axlarna: handflatorna upp och ut, och tillbaka
  rycka: { lag: KAH, loop: 2.4, keys: [[0, { a0p: .25, a1p: .25, a0r: .15, a1r: .15, a0e: .3, a1e: .3, hr: 0 }], [.5, { a0p: .55, a1p: .55, a0r: .55, a1r: .55, a0e: 1.5, a1e: 1.5, hr: .12 }], [1.6, { a0p: .55, a1p: .55, a0r: .55, a1r: .55, a0e: 1.5, a1e: 1.5, hr: .12 }]] }
});
// ---- grundrörelser (steg 3): bära, hoppa, duscha, bada, sova och vagga ----------------------------------------
Object.assign(ROR_RORELSER, {
  // bära (tallrik, pizza, bok, matvaror): båda händerna framför magen, saken gungar lite i takt med stegen
  bara: { lag: ['armar'], loop: 2, hand: [[-4, 27.5, 10], [4, 27.5, 10]], keys: [[0, {}]], brus: { h0y: [.35, 1.6, 0, 1], h1y: [.35, 1.6, 0, 1] } },
  // hoppa: sjunka ner på knäna, trycka ifrån med armarna upp, flyga och landa mjukt
  // (fötterna följer kroppen upp, så benen är raka i luften och böjs vid landningen)
  hoppa: {
    lag: ['ben', 'kropp', 'armar', 'huvud'], loop: .9,
    fot: [[-4, 'golv', .5], [4, 'golv', .5]],
    keys: [
      [0, { hip: 14.5, ry: 0, f0y: 0, f1y: 0, sp: .18, hp: .1, a0p: .35, a1p: .35, a0r: .25, a1r: .25, a0e: .7, a1e: .7 }],
      [.22, { hip: 18, ry: 7, f0y: 6.5, f1y: 6.5, sp: -.04, hp: -.12, a0p: .3, a1p: .3, a0r: 2.6, a1r: 2.6, a0e: .2, a1e: .2 }],
      [.42, { hip: 18, ry: 10, f0y: 9.5, f1y: 9.5, sp: -.06, hp: -.15, a0r: 2.75, a1r: 2.75 }],
      [.64, { hip: 17.5, ry: 2, f0y: 1.5, f1y: 1.5, sp: .04, a0r: 1.2, a1r: 1.2, a0e: .4, a1e: .4 }],
      [.76, { hip: 14, ry: 0, f0y: 0, f1y: 0, sp: .2, hp: .08, a0p: .4, a1p: .4, a0r: .3, a1r: .3, a0e: .8, a1e: .8 }]
    ]
  },
  // duscha: tvålar in håret med båda händerna, sedan armarna och magen, och huvudet bakåt under strålen
  duscha: {
    lag: KAH, loop: 7, hand: [[-4.5, 47, 2.5], [4.5, 47, 2.5]],
    keys: [
      [0, { h0x: -4.5, h0y: 47, h0z: 2.5, h1x: 4.5, h1y: 47, h1z: 2.5, hp: .18 }],
      [2.4, { h0x: -4.5, h0y: 47, h0z: 2.5, h1x: 4.5, h1y: 47, h1z: 2.5, hp: .18 }],
      [3, { h0x: 5, h0y: 33, h0z: 6, h1x: 3, h1y: 27, h1z: 7, hp: .3 }],
      [4.6, { h0x: -2, h0y: 26, h0z: 7, h1x: -5, h1y: 33, h1z: 6, hp: .3 }],
      [5.4, { h0x: -4, h0y: 40, h0z: 4, h1x: 4, h1y: 40, h1z: 4, hp: -.25 }],
      [6.4, { h0x: -4.5, h0y: 46, h0z: 3, h1x: 4.5, h1y: 46, h1z: 3, hp: -.2 }]
    ],
    brus: { h0x: [.8, 3.2, 0, 1], h1x: [.8, 3.2, 3.14, 1], h0y: [.5, 2.1], h1y: [.5, 2.3, 1], sr: [.03, .4] }
  },
  // bada: armarna vilar på badkarets kanter och huvudet lutar bakåt; då och då plaskar ena handen
  bada: {
    lag: KAH, loop: 11, hand: [[-9, 24, 2], [9, 24, 2]], handw: 1,
    keys: [
      [0, { h0x: -9, h0y: 24, h0z: 2, hp: -.22, hr: .08, sp: -.15 }],
      [7.2, { h0x: -9, h0y: 24, h0z: 2, hp: -.22, hr: .08 }],
      [7.6, { h0x: -6, h0y: 28, h0z: 8, hp: .05, hr: 0 }],
      [8, { h0x: -5, h0y: 20, h0z: 9, hp: .08 }],
      [8.4, { h0x: -6, h0y: 27, h0z: 8 }],
      [8.8, { h0x: -5, h0y: 20, h0z: 9 }],
      [9.8, { h0x: -9, h0y: 24, h0z: 2, hp: -.22, hr: .08 }]
    ],
    brus: { sp: [.012, .18], hy: [.15, .07] }
  },
  // sova: huvudet på sned mot kudden och långsamma, djupa andetag (armarna ligger kvar under täcket)
  sova: { lag: ['kropp', 'huvud'], loop: 1, keys: [[0, { hr: .3, hp: .08 }]], brus: { sp: [.025, .16, 0, 1], hr: [.03, .03] } },
  // vagga: händerna på vaggans kant puttar den fram och tillbaka, och kroppen följer med
  vagga: {
    lag: KAH, loop: 2.2, fram: 12, hand: [[-4.5, 20, 11], [4.5, 20, 11]], keys: [[0, { sp: .22, hp: .45 }]],
    brus: { h0z: [2.2, .45, 0, 1], h1z: [2.2, .45, 0, 1], sp: [.06, .45, 0, 1], hr: [.08, .22] }
  }
});
// ---- vid möblerna (steg 5): handlingar som annars bara pillar med händerna ------------------------------------
Object.assign(ROR_RORELSER, {
  // titta på något (tv, fiskar, foton, pokalen): händerna knäppta bakom ryggen, huvudet följer med
  titta: { lag: KAH, loop: 10, hand: [[-1.5, 21, -4.5], [1.5, 21, -4.5]], keys: [[0, { hp: .06, hy: 0 }], [4, { hp: .1, hy: .18 }], [7, { hp: .04, hy: -.12 }]], brus: { sp: [.015, .2], hr: [.05, .15] } },
  titta_sitt: { lag: ['kropp', 'huvud'], loop: 10, keys: [[0, { sp: -.1, hp: .02 }], [5, { sp: -.12, hp: .06, hy: .1 }]], brus: { hy: [.12, .1], hr: [.04, .12] } },
  // minnas: handen under hakan, den andra armen stöder armbågen, blicken ner
  fundera: { lag: KAH, loop: 9, hand: [[-.5, 40.5, 6.5], [3.5, 28, 7]], keys: [[0, { hp: .2, hr: .06 }], [5, { hp: .28, hr: .1 }]], brus: { hy: [.08, .12], h0y: [.3, .3] } },
  // värma sig vid brasan: handflatorna fram mot elden, gnider dem ibland
  varma: { lag: KAH, loop: 6, hand: [[-3.5, 29, 14], [3.5, 29, 14]], keys: [[0, { hp: .12, sp: .06 }], [3.6, { h0x: -3.5, h1x: 3.5 }], [4.2, { h0x: -.8, h1x: .8 }], [5.2, { h0x: -.8, h1x: .8 }], [5.8, { h0x: -3.5, h1x: 3.5 }]], brus: { h0y: [.4, .4], h1y: [.4, .5, 1] } },
  // tvätta händerna: händerna ihop under kranen och gnids mot varandra
  tvatta: { lag: KAH, loop: 3, fram: 12, hand: [[-1.2, 30, 12.5], [1.2, 30, 12.5]], keys: [[0, { sp: .2, hp: .45 }]], brus: { h0x: [.9, 3, 0, 1], h1x: [.9, 3, 3.14, 1], h0z: [.8, 3, 1.57, 1], h1z: [.8, 3, 4.71, 1] } },
  // borsta tänderna: höger hand vid munnen fram och tillbaka, vänster på handfatet
  borsta: { lag: KAH, loop: 4, fram: 10, hand: [[-1, 40.5, 7], [4.5, 30, 12]], keys: [[0, { sp: .12, hp: .12 }], [2, { hy: .08 }]], brus: { h0x: [1.3, 4.5, 0, 1], h0y: [.3, 9, 0, 1] } },
  // öppna kylen eller garderoben: vänster hand håller dörren, höger letar där inne
  oppna: { lag: KAH, loop: 4, fram: 8, hand: [[-2, 30, 15], [9.5, 33, 10]], keys: [[0, { sp: .22, hp: .12, hy: -.06 }], [2, { hy: .1 }]], brus: { h0x: [1.5, .6], h0y: [1.5, .5, 1], h0z: [.8, .7] } },
  // lasta tvättmaskinen och fylla på djurmat: på huk, händerna nere vid luckan
  lasta: { lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 4, fram: 9, hand: [[-3, 11, 15], [3, 12, 15]], fot: [[-4.5, 'golv', 2], [4.5, 'golv', 1]],
    keys: [[0, { hip: 10, sp: .5, hp: .3 }]], brus: { h0z: [1.5, .7, 0, 1], h1z: [1.2, .6, 2, 1], h0x: [1, .5] } },
  // spegeln: rättar till kragen, slätar till tröjan och vänder på huvudet
  spegel: { lag: KAH, loop: 7, keys: [
    [0, { h0w: 1, h1w: 1, h0x: -3, h0y: 39, h0z: 5.5, h1x: 3, h1y: 39, h1z: 5.5, hy: .15, hp: -.04 }], [2.6, { h0x: -3, h0y: 39, h1x: 3, h1y: 39, hy: -.12 }],
    [3.4, { h0x: -4, h0y: 27, h0z: 7.5, h1x: 4, h1y: 27, h1z: 7.5, hy: 0, hp: .1 }], [4.6, { h0y: 23, h1y: 23 }], [5.6, { h0x: -4, h0y: 27, h1x: 4, h1y: 27 }]], brus: { hr: [.06, .3] } },
  // sminka sig (sittande vid sminkbordet): höger hand vid ansiktet, vänster håller en spegel
  sminka: { lag: KAH, sitt: 1, loop: 5, hand: [[-1, 28, 7.5], [4, 21, 12]], keys: [[0, { hp: -.05, hr: .1 }], [2.5, { hr: -.08 }]], brus: { h0x: [.6, 3], h0y: [.5, 2.5, 1] } },
  // vattna: kannan i höger hand lutas fram och ner, vänster stöder, blicken på växten
  vattna: { lag: KAH, loop: 4, fram: 6, hand: [[-2.5, 24, 15], [2, 27, 11]], keys: [[0, { sp: .18, hp: .5, h0y: 24 }], [2, { h0y: 22.5 }]], brus: { h0x: [.6, .4] } },
  // leka med leksaker: på huk med händerna nere, livligt
  leka: { lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 3, fram: 9, hand: [[-3.5, 9, 15], [3.5, 9.5, 14]], fot: [[-4.5, 'golv', 2], [4.5, 'golv', 2]],
    keys: [[0, { hip: 9.5, sp: .45, hp: .3 }]], brus: { h0y: [2, 1.6, 0, 1], h1y: [1.6, 1.3, 2, 1], h0x: [1.5, .8], h1x: [1.5, .9, 1], hy: [.15, .5] } },
  // tittut: händerna för ansiktet, sedan ut åt sidorna
  tittut: { lag: KAH, loop: 3, keys: [
    [0, { h0w: 1, h1w: 1, h0x: -2, h0y: 41, h0z: 7.5, h1x: 2, h1y: 41, h1z: 7.5, hp: .05 }], [1.2, { h0x: -2, h0y: 41, h1x: 2, h1y: 41 }],
    [1.45, { h0x: -10, h0y: 38, h0z: 8, h1x: 10, h1y: 38, h1z: 8, hp: -.1 }], [2.3, { h0x: -10, h0y: 38, h1x: 10, h1y: 38, hp: -.1 }]] },
  // sköta bebisen i spjälsängen: lutad över kanten, händerna nere hos bebisen
  krubba: { lag: KAH, loop: 5, fram: 10, hand: [[-3, 21, 13], [3, 21, 13]], keys: [[0, { sp: .42, hp: .5 }]], brus: { h0x: [1.4, .6], h1x: [1.2, .7, 1], h0y: [.6, 1.1], h1z: [.8, .5] } },
  // ge flaskan: höger hand håller flaskan stilla, vänster vilar på kanten
  flaska: { lag: KAH, loop: 6, fram: 10, hand: [[-1, 22.5, 13], [5, 25, 10]], keys: [[0, { sp: .38, hp: .5, hr: .12 }]], brus: { hr: [.05, .2], h0y: [.3, .3] } },
  // ta medicin: handen från skåpet till munnen, vattenglaset i den andra
  piller: { lag: KAH, loop: 4, hand: [[-2, 34, 13], [3, 30, 9]], keys: [[0, { h0x: -2, h0y: 34, h0z: 13, hp: .1 }], [1, { h0x: -1, h0y: 40.5, h0z: 6.5, hp: -.12 }], [1.6, { h0x: -1, h0y: 40.5, h0z: 6.5 }], [1.9, { h1y: 39, h1z: 7 }], [2.6, { h1y: 39, h1z: 7, hp: -.2 }], [3, { h1y: 30, h1z: 9, h0x: -2, h0y: 34, h0z: 13, hp: .1 }]] },
  // schack (sittande): handen under hakan, och ibland flyttas en pjäs
  schack: { lag: KAH, sitt: 1, loop: 8, hand: [[-3, 8, 15], [1, 27.5, 7.5]], keys: [[0, { h0y: 8, h0z: 15, hp: .35, sp: .25 }], [5.4, { h0y: 8, h0z: 15 }], [6, { h0y: 10, h0z: 21, hp: .45 }], [6.6, { h0y: 10, h0z: 21 }], [7.2, { h0y: 8, h0z: 15, hp: .35 }]], brus: { hy: [.1, .2] } },
  // rita och göra läxor (sittande): pennan i höger hand ritar små cirklar, vänster håller pappret
  rita: { lag: KAH, sitt: 1, loop: 4, hand: [[-2, 6.5, 17], [4.5, 6.5, 16]], keys: [[0, { hp: .45, sp: .4, hr: .08 }]], brus: { h0x: [1.2, 1.4, 0, 1], h0z: [1, 1.4, 1.57, 1], hy: [.08, .3] } },
  // gunghäst: händerna på handtagen och kroppen gungar med
  gunghast: { lag: KAH, sitt: 1, loop: 2, hand: [[-4, 13, 11], [4, 13, 11]], keys: [[0, { hp: -.1 }]], brus: { sp: [.12, .9, 0, 1], hp: [.08, .9, 3.14, 1] } },
  // gungstol: lutad bakåt, gungar lugnt
  gungstol: { lag: ['kropp', 'huvud'], sitt: 1, loop: 3, keys: [[0, { sp: -.15, hp: .05 }]], brus: { sp: [.08, .45, 0, 1], hp: [.05, .45, 3.14, 1] } },
  // klappa ett djur: på huk, höger hand stryker över ryggen och vänster vilar på knät
  klappa: { lag: ['ben', 'kropp', 'armar', 'huvud'], loop: 2, hand: [[-2, 12, 17], [4, 15, 9]], fot: [[-4.5, 'golv', 3], [4.5, 'golv', 0]],
    keys: [[0, { hip: 9.5, sp: .45, hp: .45, hr: .1 }]], brus: { h0z: [2.5, .6, 0, 1], h0y: [.8, 1.2, 1.57, 1], hr: [.06, .3] } },
  // moppa: båda händerna på skaftet, moppen svepar fram och tillbaka
  moppa: { lag: KAH, loop: 2, hand: [[-1.5, 31, 9], [-2.5, 22, 12]], keys: [[0, { sp: .15, hp: .4 }]], brus: { h0x: [3, .5, 0, 1], h1x: [4, .5, 0, 1], sy: [.15, .5, 0, 1] } }
});
// vilken rörelse en 'use'-handling får: '<handling>/<möbelns ritning>' går före '<handling>'. Tom sträng = ingen
// armrörelse (figuren bara sitter eller ligger). Handlingar som inte står här pillar med händerna (pilla).
const ROR_USE = {
  sitta: '', toa: '', barn_skaffa: '', sola: '',
  tv: 'titta', titta_fisk: 'titta', teckningar: 'titta', foton: 'titta', beundra_pokal: 'titta', faglar_hem: 'titta', mata_langd: 'titta',
  minnas: 'fundera', minnas_arv: 'fundera', minnas_resa: 'fundera', brasa: 'varma',
  tvspel: 'spela', las: 'lasa', las_kok: 'lasa', mala: 'mala', yoga: 'yoga', grilla: 'laga',
  dator_spela: 'skriva', surfa: 'skriva', programmera: 'skriva', skriva: 'skriva', jobb_sok: 'skriva', laxor: 'rita', rita: 'rita',
  tvatta_hander: 'tvatta', borsta: 'borsta', ova_tal: 'prata',
  snack: 'oppna', 'snack/vending': 'pilla', 'snack/pastrycase': 'pilla', 'laga/fridge': 'oppna', 'grupp/fridge': 'oppna',
  'klader/wardrobe': 'oppna', 'klader/lockers': 'oppna', 'klader/mirror': 'spegel',
  tvatta_klader: 'lasta', fyll_skal: 'lasta', sminka: 'sminka', vattna: 'vattna',
  leka: 'leka', tittut: 'tittut', b_mata: 'flaska', b_blojor: 'krubba', b_gosa: 'krubba',
  ta_medicin: 'piller', vitaminer: 'piller', schack: 'schack', gunghast: 'gunghast', vagga: 'gungstol', mop: 'moppa'
};
// ---- känslor (steg 6): läggs ovanpå rörelsen (s.emo från sim.js, gråt från setExpr) ------------------------------
// Värdena läggs till kanalerna (bara när figuren står, går, springer eller sitter utan att göra något med händerna).
// arm: armsvingen i gången gånger detta. brus: {kanal: [storlek, Hz]}. Byts mjukt på ca en halv sekund.
const ROR_KANSLA = {
  glad: { sp: -.03, hp: -.06, arm: 1.15 },
  'strålande': { sp: -.05, hp: -.1, arm: 1.3, brus: { hr: [.05, .5] } },
  ledsen: { sp: .14, hp: .36, a0r: -.04, a1r: -.04, a0e: .05, a1e: .05, arm: .4 },
  trott: { sp: .1, hp: .26, hr: .1, hip: -.4, arm: .5, brus: { sr: [.03, .3], hp: [.05, .2] } },
  arg: { sp: .06, hp: .08, a0e: .55, a1e: .55, a0r: .15, a1r: .15, arm: 1.2 },
  spand: { a0e: .3, a1e: .3, arm: .9, brus: { a0p: [.08, 1.5], a1p: [.06, 1.3], hy: [.18, .4] } },
  generad: { hp: .26, hr: .12, a0r: -.06, a1r: -.06, arm: .7, brus: { hy: [.1, .3] } },
  uttrakad: { sp: .05, hp: .1, arm: .6, brus: { sr: [.04, .15], hy: [.2, .12] } },
  obekvam: { sp: .05, arm: .8, brus: { sr: [.05, .6], rx: [.5, .6] } },
  flortig: { hp: -.05, hr: .15, arm: 1.1 },
  avslappnad: { sp: -.02, arm: .9 },
  energisk: { hp: -.05, arm: 1.3 },
  inspirerad: { hp: -.08, arm: 1.1 },
  fokuserad: { hp: .1 },
  // ansiktsuttryck som tar över en stund: gråta (axlarna skakar) och vara kär
  grater: { sp: .18, hp: .42, a0r: -.05, a1r: -.05, arm: .3, brus: { sp: [.03, 3.5], sr: [.02, 3.1] } },
  kar: { hp: -.08, hr: .12, arm: 1.15 }
};
// samma rörelse sittande: händerna (och deras mål i nycklarna) 13 enheter lägre, för de rörelser som har händer
// (sitt: 1 = rörelsen görs bara sittande och är redan gjord för det)
for (const n of Object.keys(ROR_RORELSER)) {
  const D = ROR_RORELSER[n]; if (!D.hand || D.sitt || ROR_RORELSER[n + '_sitt'] || n === 'gunga' || D.lag.includes('ben')) continue;
  const ner = h => h && [h[0], h[1] - 13, h[2]];
  ROR_RORELSER[n + '_sitt'] = { ...D, fram: 0, hand: D.hand.map(ner), keys: (D.keys || []).map(([t, v]) => [t, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /^h[01]y$/.test(k) ? x - 13 : x]))]) };
}
// vilken rörelse en anim (från spelet) får i varje lager; anim utan rörelse har armarna i vila
// (finns '<namn>_sitt' används den när figuren sitter)
const ROR_ANIM = {
  cook: 'laga', talk: 'prata', hug: 'kram', kiss: 'kyss', eat: 'ata', wave: 'vinka', use: 'pilla', rock: 'vagga', jump: 'hoppa', dance: 'dansa',
  shower: 'duscha', bath: 'bada', sleep: 'sova',
  read: 'lasa', type: 'skriva', guitar: 'gitarr', piano: 'piano', sing: 'sjunga', cuddle: 'mysa', splash: 'plaska', lift: 'lyfta', bike: 'styra',
  box: 'boxas', drum: 'trumma', clay: 'dreja', arcade: 'arkad', cue: 'biljard', scope: 'kikare', garden: 'rabatt', yoga: 'yoga', laugh: 'skratta',
  cross: 'korsa', paint: 'mala', klappa: 'klappa', game: 'spela', hi5: 'highfive', armkrok: 'armkrok', comfort: 'trosta', angry: 'arg', shrug: 'rycka'
};
