// Liv Sim 2 – lo-fi-låtarna. Varje låt: intro (4 takter), A (tema), B (kontrast), A' (variation), utgång (4 takter).
// Melodierna är skrivna för hand, ackompanjemang, bas och trummor räknas fram ur ackorden.
// Kör: node tools/musik/latar.js → tools/musik/ut/<namn>.json (mojulo-recept). Se LASMIG.md för rendering.
const fs = require('fs'), path = require('path');
const UT = path.join(__dirname, 'ut'); fs.mkdirSync(UT, { recursive: true });
const PC = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const NAMN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const nn = m => NAMN[m % 12] + (Math.floor(m / 12) - 1);
const midi = n => { const [, p, o] = n.match(/^([A-G][#b]?)(-?\d)$/); return PC[p] + (+o + 1) * 12; };
const KVAL = { maj7: [4, 7, 11, 14], m7: [3, 7, 10, 14], '7': [4, 7, 10, 14], sus: [5, 7, 10, 14], '7sus': [5, 7, 10, 14], '6': [4, 7, 9, 14], madd9: [3, 7, 14], maj: [4, 7, 12], m: [3, 7, 12], m7b5: [3, 6, 10] };
function ackord(namn) { const m = namn.match(/^([A-G][#b]?)(.*)$/); return { rot: PC[m[1]], iv: KVAL[m[2] || 'maj'] }; }
// ackordet läggs nära förra läget (mjuk stämföring), inom E3–D5
let forra = 62;
function lage(a) {
  const ut = a.iv.map(i => { const pc = (a.rot + i) % 12; let best = 0, d = 99; for (let m = 52; m <= 74; m++) if (m % 12 === pc && Math.abs(m - forra) < d) { d = Math.abs(m - forra); best = m; } return best; });
  ut.sort((x, y) => x - y); forra = Math.round(ut.reduce((s, x) => s + x, 0) / ut.length); forra = Math.max(58, Math.min(66, forra)); return ut.map(nn);
}
const basTon = a => { let m = 36 + a.rot; if (m > 45) m -= 12; return m; };
const B = (bar, beat = 0) => bar * 4 + beat;
const ev = (t, n, d, v) => [+t.toFixed(3), n, +d.toFixed(3), +v.toFixed(2)];
let slump = 1; const rnd = () => (slump = (slump * 16807) % 2147483647) / 2147483647;
function summa(takt, namn) { const s = takt.reduce((a, [d]) => a + d, 0); if (Math.abs(s - 4) > 1e-6) throw new Error(`${namn}: takten är ${s} slag: ${JSON.stringify(takt)}`); }
// melodi från takter [[längd, ton|null], ...]
function melodi(start, takter, v, namn, trans = 0) {
  const ut = []; takter.forEach((t, i) => { summa(t, namn + ' takt ' + (i + 1)); let s = 0; for (const [d, n] of t) { if (n) ut.push(ev(B(start + i, s), nn(midi(n) + trans), d * .92, v * (.92 + rnd() * .12))); s += d; } }); return ut;
}
// variation: långa toner får en grannton, och andra frasen kommer en åttondel senare
function variera(takter) {
  return takter.map((t, i) => {
    const u = []; for (const [d, n] of t) { if (n && d >= 2 && i % 2 === 0) { const m = midi(n); u.push([d - 1, n], [.5, nn(m + 2)], [.5, n]); } else u.push([d, n]); }
    if (i >= 4 && u[0][1] && u[0][0] >= 1) { const [d0, n0] = u[0]; u.splice(0, 1, [.5, null], [d0 - .5, n0]); }
    return u;
  });
}
const L = {
  morgon: { titel: 'Morgonkaffe', bpm: 72, lead: 'nylon-guitar-2', leadNiv: 0, trummor: 'mjuk',
    A: ['Dmaj7', 'Bm7', 'Em7', 'A7', 'Dmaj7', 'Bm7', 'Gmaj7', 'A7sus|A7'], Bk: ['Gmaj7', 'F#m7', 'Em7', 'Dmaj7', 'Gmaj7', 'F#m7', 'Em7', 'A7'],
    mA: [[[1, null], [.5, 'F#5'], [.5, 'E5'], [1, 'C#5'], [1, 'A4']], [[1.5, 'B4'], [.5, 'D5'], [2, 'F#5']], [[.5, 'G5'], [.5, 'F#5'], [1, 'E5'], [1, 'D5'], [1, 'B4']], [[3, 'C#5'], [1, null]],
      [[1, null], [.5, 'F#5'], [.5, 'E5'], [1, 'C#5'], [1, 'A4']], [[1.5, 'B4'], [.5, 'D5'], [1, 'F#5'], [1, 'A5']], [[1, 'G5'], [.5, 'F#5'], [.5, 'E5'], [1, 'D5'], [1, 'F#5']], [[2, 'E5'], [2, null]]],
    mB: [[[2, 'B4'], [1, 'A4'], [1, 'G4']], [[1.5, 'A4'], [.5, 'C#5'], [2, 'E5']], [[1, 'D5'], [1, 'B4'], [1, 'G4'], [1, 'B4']], [[3, 'A4'], [1, null]],
      [[1, 'D5'], [1, 'B4'], [1, 'D5'], [1, 'F#5']], [[2, 'E5'], [1, 'C#5'], [1, 'A4']], [[.5, 'B4'], [.5, 'D5'], [1, 'G5'], [1, 'F#5'], [1, 'E5']], [[2, 'C#5'], [1, 'E5'], [1, null]]] },
  dag: { titel: 'Ärenden', bpm: 80, lead: 'electric-clean', leadNiv: 0, trummor: 'normal',
    A: ['Fmaj7', 'Am7', 'Bbmaj7', 'C7', 'Fmaj7', 'Am7', 'Bbmaj7', 'Csus|C7'], Bk: ['Dm7', 'Gm7', 'Bbmaj7', 'Fmaj7', 'Dm7', 'Gm7', 'Bbmaj7', 'C7'],
    mA: [[[.5, 'C5'], [.5, 'F5'], [1, 'E5'], [1, 'C5'], [1, 'A4']], [[1, 'G4'], [.5, 'A4'], [.5, 'C5'], [2, 'E5']], [[1, 'D5'], [.5, 'C5'], [.5, 'D5'], [1, 'F5'], [1, 'D5']], [[2, 'E5'], [1, 'C5'], [1, null]],
      [[.5, 'C5'], [.5, 'F5'], [1, 'E5'], [1, 'C5'], [1, 'A4']], [[1, 'G4'], [.5, 'A4'], [.5, 'C5'], [1, 'E5'], [1, 'G5']], [[1, 'F5'], [.5, 'D5'], [.5, 'F5'], [1, 'A5'], [1, 'F5']], [[2, 'G5'], [2, null]]],
    mB: [[[1, null], [.5, 'A4'], [.5, 'C5'], [1, 'D5'], [1, 'F5']], [[2, 'D5'], [1, 'Bb4'], [1, 'G4']], [[1.5, 'A4'], [.5, 'Bb4'], [1, 'D5'], [1, 'F5']], [[3, 'E5'], [1, null]],
      [[1, null], [.5, 'F5'], [.5, 'E5'], [1, 'D5'], [1, 'C5']], [[1, 'Bb4'], [1, 'D5'], [1, 'F5'], [1, 'D5']], [[1, 'D5'], [.5, 'C5'], [.5, 'Bb4'], [1, 'A4'], [1, 'F4']], [[2, 'G4'], [1, 'Bb4'], [1, null]]] },
  kvall: { titel: 'Skymning', bpm: 70, lead: 'flute-3', leadNiv: -4, trummor: 'mjuk',
    A: ['Am7', 'Fmaj7', 'Cmaj7', 'G6', 'Am7', 'Fmaj7', 'Dm7', 'E7'], Bk: ['Dm7', 'Em7', 'Fmaj7', 'Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'E7'],
    mA: [[[1.5, 'E5'], [.5, 'D5'], [1, 'C5'], [1, 'A4']], [[2, 'C5'], [1, 'E5'], [1, null]], [[1, 'D5'], [1, 'E5'], [1, 'G5'], [1, 'E5']], [[3, 'D5'], [1, null]],
      [[1.5, 'E5'], [.5, 'D5'], [1, 'C5'], [1, 'A4']], [[1, 'C5'], [1, 'F5'], [1, 'E5'], [1, 'C5']], [[1, 'D5'], [.5, 'C5'], [.5, 'A4'], [1, 'F4'], [1, 'A4']], [[2, 'G#4'], [1, 'B4'], [1, null]]],
    mB: [[[2, 'F5'], [1, 'E5'], [1, 'D5']], [[1.5, 'B4'], [.5, 'D5'], [2, 'G5']], [[1, 'A5'], [1, 'G5'], [1, 'E5'], [1, 'C5']], [[3, 'E5'], [1, null]],
      [[1, 'F5'], [.5, 'E5'], [.5, 'D5'], [1, 'C5'], [1, 'A4']], [[1, 'B4'], [1, 'D5'], [1, 'E5'], [1, 'G5']], [[2, 'A5'], [1, 'G5'], [1, 'E5']], [[2, 'G#5'], [1, 'B4'], [1, null]]] },
  natt: { titel: 'Nattlampa', bpm: 64, lead: 'celesta', leadNiv: -2, trummor: 'gles',
    A: ['Bbmaj7', 'Gm7', 'Ebmaj7', 'Fsus', 'Bbmaj7', 'Gm7', 'Cm7', 'F7'], Bk: ['Cm7', 'Dm7', 'Ebmaj7', 'Bbmaj7', 'Cm7', 'Dm7', 'Ebmaj7', 'Fsus'],
    mA: [[[1, 'D5'], [1, 'F5'], [2, 'A5']], [[2, 'G5'], [1, 'F5'], [1, 'D5']], [[1.5, 'Eb5'], [.5, 'D5'], [2, 'Bb4']], [[3, 'C5'], [1, null]],
      [[1, 'D5'], [1, 'F5'], [2, 'A5']], [[1, 'Bb5'], [1, 'A5'], [1, 'G5'], [1, 'F5']], [[2, 'Eb5'], [1, 'G5'], [1, 'C5']], [[3, 'F5'], [1, null]]],
    mB: [[[2, 'G4'], [1, 'Bb4'], [1, 'Eb5']], [[3, 'F5'], [1, null]], [[1, 'G5'], [1, 'F5'], [1, 'D5'], [1, 'Bb4']], [[3, 'A4'], [1, null]],
      [[1, 'Eb5'], [1, 'G5'], [1, 'Bb5'], [1, 'G5']], [[2, 'F5'], [1, 'D5'], [1, 'C5']], [[1.5, 'Bb4'], [.5, 'D5'], [2, 'G5']], [[3, 'F5'], [1, null]]] },
  stan: { titel: 'Kvarteret', bpm: 84, lead: 'electric-clean', leadNiv: 0, trummor: 'livlig',
    A: ['Gmaj7', 'Em7', 'Am7', 'D7', 'Gmaj7', 'Em7', 'Am7', 'D7'], Bk: ['Cmaj7', 'Bm7', 'Am7', 'Gmaj7', 'Cmaj7', 'Bm7', 'Am7', 'D7'],
    mA: [[[.5, 'B4'], [.5, 'D5'], [.5, 'F#5'], [1, 'D5'], [.5, 'B4'], [1, 'A4']], [[1, 'G4'], [.5, 'B4'], [1, 'D5'], [.5, 'E5'], [1, null]], [[.5, 'C5'], [.5, 'E5'], [.5, 'G5'], [1, 'E5'], [.5, 'C5'], [1, 'B4']], [[2, 'A4'], [1, 'F#4'], [1, null]],
      [[.5, 'B4'], [.5, 'D5'], [.5, 'F#5'], [1, 'D5'], [.5, 'B4'], [1, 'A4']], [[1, 'G4'], [.5, 'B4'], [1, 'E5'], [.5, 'G5'], [1, null]], [[.5, 'A5'], [.5, 'G5'], [.5, 'E5'], [1, 'C5'], [.5, 'E5'], [1, 'D5']], [[3, 'D5'], [1, null]]],
    mB: [[[1.5, 'E5'], [.5, 'G5'], [1, 'B5'], [1, 'G5']], [[2, 'F#5'], [1, 'D5'], [1, 'B4']], [[1, 'C5'], [1, 'E5'], [1, 'A5'], [1, 'G5']], [[3, 'F#5'], [1, null]],
      [[1, 'E5'], [.5, 'D5'], [.5, 'E5'], [1, 'G5'], [1, 'E5']], [[1, 'D5'], [.5, 'B4'], [.5, 'D5'], [1, 'F#5'], [1, 'D5']], [[1, 'C5'], [1, 'A4'], [1, 'E5'], [1, 'C5']], [[2, 'A4'], [1, 'C5'], [1, null]]] },
  inredning: { titel: 'Ny tapet', bpm: 76, lead: 'vibraphone', leadNiv: -1, trummor: 'mjuk',
    A: ['Amaj7', 'F#m7', 'Dmaj7', 'E7', 'Amaj7', 'F#m7', 'Bm7', 'E7'], Bk: ['Bm7', 'C#m7', 'Dmaj7', 'Amaj7', 'Bm7', 'C#m7', 'Dmaj7', 'Esus'],
    mA: [[[1, 'E5'], [.5, 'C#5'], [.5, 'E5'], [1, 'G#5'], [1, 'E5']], [[1.5, 'F#5'], [.5, 'E5'], [1, 'C#5'], [1, 'A4']], [[1, 'F#4'], [.5, 'A4'], [.5, 'C#5'], [2, 'E5']], [[2, 'D5'], [1, 'B4'], [1, null]],
      [[1, 'E5'], [.5, 'C#5'], [.5, 'E5'], [1, 'G#5'], [1, 'E5']], [[1.5, 'A5'], [.5, 'G#5'], [1, 'F#5'], [1, 'E5']], [[1, 'D5'], [1, 'F#5'], [1, 'A5'], [1, 'F#5']], [[3, 'G#5'], [1, null]]],
    mB: [[[2, 'D5'], [1, 'F#5'], [1, 'A5']], [[2, 'G#5'], [1, 'E5'], [1, 'C#5']], [[1, 'C#5'], [1, 'D5'], [1, 'F#5'], [1, 'A5']], [[3, 'G#5'], [1, null]],
      [[1, 'F#5'], [.5, 'E5'], [.5, 'D5'], [1, 'B4'], [1, 'D5']], [[1, 'E5'], [.5, 'C#5'], [.5, 'E5'], [1, 'G#5'], [1, 'B5']], [[2, 'A5'], [1, 'F#5'], [1, 'D5']], [[3, 'E5'], [1, null]]] },
  fest: { titel: 'Grannfest', bpm: 92, lead: 'electric-clean', leadNiv: 1, trummor: 'fest', dubbelB: true, swing: .5,
    A: ['Cmaj7', 'A7', 'Dm7', 'G7', 'Cmaj7', 'A7', 'Dm7', 'G7'], Bk: ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Em7', 'Dm7', 'G7'],
    mA: [[[.5, 'E5'], [.5, 'G5'], [1, 'B5'], [.5, 'A5'], [.5, 'G5'], [1, 'E5']], [[.5, 'C#5'], [.5, 'E5'], [1, 'G5'], [1, 'E5'], [1, null]], [[.5, 'F5'], [.5, 'A5'], [1, 'C6'], [.5, 'A5'], [.5, 'F5'], [1, 'D5']], [[2, 'B4'], [1, 'D5'], [1, null]],
      [[.5, 'E5'], [.5, 'G5'], [1, 'B5'], [.5, 'A5'], [.5, 'G5'], [1, 'E5']], [[.5, 'C#5'], [.5, 'E5'], [1, 'A5'], [1, 'G5'], [1, 'E5']], [[1, 'F5'], [.5, 'E5'], [.5, 'D5'], [1, 'A4'], [1, 'C5']], [[3, 'B4'], [1, null]]],
    mB: [[[1, 'A5'], [.5, 'G5'], [.5, 'A5'], [1, 'C6'], [1, 'A5']], [[2, 'G5'], [1, 'E5'], [1, 'B4']], [[1, 'D5'], [.5, 'F5'], [.5, 'A5'], [1, 'C6'], [1, 'A5']], [[3, 'G5'], [1, null]],
      [[1, 'C5'], [1, 'F5'], [1, 'A5'], [1, 'E5']], [[1, 'D5'], [1, 'G5'], [1, 'B5'], [1, 'G5']], [[1, 'F5'], [.5, 'E5'], [.5, 'D5'], [1, 'C5'], [1, 'A4']], [[2, 'B4'], [1, 'D5'], [1, null]]] },
  sorg: { titel: 'Minnen', bpm: 60, lead: 'cello-3', leadNiv: -2, leadTrans: -12, trummor: 'ingen',
    A: ['Dmadd9', 'Bbmaj7', 'Gm7', 'A7', 'Dm', 'Bbmaj7', 'Gm7', 'Asus|A7'], Bk: ['Fmaj7', 'C', 'Bbmaj7', 'Fmaj7', 'Gm7', 'Dm', 'Bbmaj7', 'A7'],
    mA: [[[2, 'A4'], [1, 'F4'], [1, 'E4']], [[3, 'D4'], [1, 'F4']], [[1.5, 'G4'], [.5, 'A4'], [1, 'Bb4'], [1, 'D5']], [[3, 'C#5'], [1, null]],
      [[2, 'A4'], [1, 'D5'], [1, 'C5']], [[2, 'Bb4'], [1, 'A4'], [1, 'F4']], [[1, 'G4'], [1, 'Bb4'], [1, 'A4'], [1, 'G4']], [[3, 'E4'], [1, null]]],
    mB: [[[2, 'C5'], [1, 'A4'], [1, 'F4']], [[3, 'E4'], [1, 'G4']], [[1, 'F4'], [1, 'D4'], [1, 'F4'], [1, 'A4']], [[3, 'A4'], [1, null]],
      [[2, 'Bb4'], [1, 'D5'], [1, 'C5']], [[2, 'A4'], [1, 'F4'], [1, 'D4']], [[2, 'F4'], [1, 'G4'], [1, 'A4']], [[3, 'C#4'], [1, null]]] },
  jul: { titel: 'Snöfall', bpm: 70, lead: 'celesta', leadNiv: -1, trummor: 'mjuk', klockor: true,
    A: ['Gmaj7', 'Em7', 'Cmaj7', 'D7', 'Gmaj7', 'Em7', 'Am7', 'D7'], Bk: ['Cmaj7', 'Bm7', 'Am7', 'Gmaj7', 'Cmaj7', 'Bm7', 'Am7', 'Dsus'],
    mA: [[[1, 'D5'], [1, 'B4'], [1, 'D5'], [1, 'G5']], [[2, 'F#5'], [1, 'E5'], [1, 'B4']], [[1, 'C5'], [1, 'E5'], [1, 'G5'], [1, 'B5']], [[3, 'A5'], [1, null]],
      [[1, 'D5'], [1, 'B4'], [1, 'D5'], [1, 'G5']], [[1.5, 'B5'], [.5, 'A5'], [1, 'G5'], [1, 'E5']], [[1, 'C5'], [1, 'E5'], [1, 'D5'], [1, 'C5']], [[3, 'A4'], [1, null]]],
    mB: [[[2, 'E5'], [1, 'G5'], [1, 'E5']], [[2, 'D5'], [1, 'F#5'], [1, 'D5']], [[1, 'C5'], [1, 'E5'], [1, 'A5'], [1, 'G5']], [[3, 'F#5'], [1, null]],
      [[1, 'G5'], [1, 'E5'], [1, 'C5'], [1, 'E5']], [[1, 'F#5'], [1, 'D5'], [1, 'B4'], [1, 'D5']], [[1, 'E5'], [1, 'C5'], [1, 'A4'], [1, 'C5']], [[3, 'D5'], [1, null]]] },
  midsommar: { titel: 'Midsommarvind', bpm: 84, lead: 'violin-3', leadNiv: -3, trummor: 'mjuk', komp: 'nylon-guitar-2',
    A: ['Dmaj', 'Cmaj', 'Gmaj', 'Dmaj', 'Dmaj', 'Cmaj', 'Gmaj', 'Amaj'], Bk: ['Em7', 'Gmaj', 'A7', 'Dmaj', 'Em7', 'Gmaj', 'Asus', 'A7'],
    mA: [[[.5, 'D5'], [.5, 'E5'], [1, 'F#5'], [1, 'A5'], [1, 'F#5']], [[1, 'E5'], [.5, 'C5'], [.5, 'E5'], [2, 'G5']], [[1, 'B4'], [.5, 'D5'], [.5, 'B4'], [1, 'G4'], [1, 'B4']], [[3, 'A4'], [1, null]],
      [[.5, 'D5'], [.5, 'E5'], [1, 'F#5'], [1, 'A5'], [1, 'B5']], [[1, 'C6'], [.5, 'B5'], [.5, 'A5'], [1, 'G5'], [1, 'E5']], [[1, 'D5'], [1, 'B4'], [1, 'G4'], [1, 'B4']], [[3, 'A4'], [1, null]]],
    mB: [[[1, 'G5'], [1, 'E5'], [1, 'B4'], [1, 'D5']], [[2, 'D5'], [1, 'B4'], [1, 'G4']], [[1, 'A4'], [1, 'C#5'], [1, 'E5'], [1, 'G5']], [[3, 'F#5'], [1, null]],
      [[1, 'E5'], [.5, 'F#5'], [.5, 'G5'], [1, 'B5'], [1, 'G5']], [[1, 'D5'], [1, 'G5'], [1, 'B5'], [1, 'D6']], [[2, 'D6'], [1, 'B5'], [1, 'A5']], [[3, 'G5'], [1, null]]] }
};
// korta slingor för stora händelser (fyra takter, går runt utan skarv)
const S = {
  brollop: { titel: 'Bröllop', bpm: 80, lead: 'celesta', ack: ['Fmaj7', 'Dm7', 'Bbmaj7', 'C7'], m: [[[1, 'A5'], [1, 'C6'], [2, 'F6']], [[2, 'E6'], [2, 'D6']], [[1, 'D6'], [1, 'C6'], [2, 'A5']], [[2, 'G5'], [2, null]]], trummor: 'mjuk' },
  bebis: { titel: 'Bebis', bpm: 66, lead: 'music-box', ack: ['Cmaj7', 'Am7', 'Fmaj7', 'G7'], m: [[[1, 'E5'], [1, 'G5'], [2, 'C6']], [[1, 'B5'], [1, 'A5'], [2, 'E5']], [[1, 'F5'], [1, 'A5'], [1, 'C6'], [1, 'A5']], [[3, 'G5'], [1, null]]], trummor: 'ingen' },
  examen: { titel: 'Examen', bpm: 88, lead: 'electric-clean', ack: ['Gmaj7', 'Cmaj7', 'Am7', 'D7'], m: [[[.5, 'D5'], [.5, 'G5'], [1, 'B5'], [1, 'D6'], [1, 'B5']], [[2, 'C6'], [1, 'B5'], [1, 'G5']], [[1, 'A5'], [1, 'E5'], [1, 'C5'], [1, 'E5']], [[3, 'D5'], [1, null]]], trummor: 'livlig' },
  begravning: { titel: 'Begravning', bpm: 56, lead: 'cello-3', leadTrans: 0, ack: ['Dm', 'Bbmaj7', 'Gm7', 'A7'], m: [[[2, 'F4'], [2, 'E4']], [[4, 'D4']], [[2, 'Bb3'], [2, 'D4']], [[4, 'C#4']]], trummor: 'ingen' }
};

// ---- ackompanjemang, bas och trummor ----
function takterAck(lista) { return lista.map(x => x.split('|').map(ackord)); }
function komp(start, takt, del, v) {
  const ut = [];
  takt.forEach((ack, i) => {
    const b = start + i; const halv = ack.length === 2;
    ack.forEach((a, j) => {
      const n = lage(a), t0 = halv ? j * 2 : 0;
      if (del === 'intro' || del === 'ut') ut.push(ev(B(b, t0), n, halv ? 1.9 : 3.8, v * .85));
      else if (del === 'B') { ut.push(ev(B(b, t0), n, halv ? 1.4 : 1.4, v)); if (!halv) { ut.push(ev(B(b, 1.5), n, 1, v * .7)); ut.push(ev(B(b, 3), n, .9, v * .75)); } }
      else { ut.push(ev(B(b, t0), n, halv ? 1.8 : 2.3, v)); if (!halv) ut.push(ev(B(b, 2.5), n, 1.3, v * .72)); }
    });
  });
  return ut;
}
function bas(start, takt, nasta, del, v) {
  const ut = [];
  takt.forEach((ack, i) => {
    const b = start + i, r = basTon(ack[0]);
    if (del === 'ut' && i === takt.length - 1) { ut.push(ev(B(b), nn(r), 3.5, v)); return; }
    if (ack.length === 2) { ut.push(ev(B(b), nn(r), 1.6, v)); ut.push(ev(B(b, 2), nn(basTon(ack[1])), 1.6, v * .9)); return; }
    ut.push(ev(B(b), nn(r), 1.5, v)); ut.push(ev(B(b, 2.5), nn(r + 7 > 47 ? r - 5 : r + 7), .9, v * .8));
    const n = nasta(i); if (n != null) { const m = basTon(n); ut.push(ev(B(b, 3.5), nn(m + (m > r ? -1 : 1)), .45, v * .7)); }
  });
  return ut;
}
function trum(start, antal, stil, del, sist) {
  const ut = []; if (stil === 'ingen') return ut;
  for (let i = 0; i < antal; i++) {
    const b = start + i, slut = sist && i >= antal - 2;
    if (slut) { if (i === antal - 2) ut.push(ev(B(b), 'C2', .5, .5)); continue; }
    const intro = del === 'intro' && i < 2;
    if (stil === 'gles') { if (!intro) { ut.push(ev(B(b), 'C2', .5, .42)); ut.push(ev(B(b, 3), 'C#2', .5, .26)); } for (let k = 0; k < 4; k++) ut.push(ev(B(b, k), 'F#2', .25, .12 + rnd() * .05)); continue; }
    const kraft = stil === 'fest' ? 1.12 : stil === 'livlig' ? 1.04 : stil === 'mjuk' ? .86 : .95;
    if (!intro) { ut.push(ev(B(b), 'C2', .5, .6 * kraft)); ut.push(ev(B(b, 2.5), 'C2', .5, .42 * kraft)); if (stil !== 'mjuk' && i % 2) ut.push(ev(B(b, 1.75), 'C2', .25, .3 * kraft)); }
    ut.push(ev(B(b, 1), 'C#2', .5, (intro ? .22 : .34) * kraft)); ut.push(ev(B(b, 3), 'D2', .5, (intro ? .28 : .44) * kraft));
    for (let k = 0; k < 8; k++) ut.push(ev(B(b, k * .5), 'F#2', .25, ((k % 2 ? .16 : .26) + rnd() * .06) * kraft));
    if (i === antal - 1 && del !== 'ut') { ut.push(ev(B(b, 3.5), 'D2', .25, .36 * kraft)); ut.push(ev(B(b, 3.75), 'D2', .25, .3 * kraft)); }
  }
  return ut;
}
function lat(namn, l) {
  slump = [...namn].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483647 || 1; forra = 62;
  const A = takterAck(l.A), Bk = takterAck(l.Bk);
  const delar = [['intro', A.slice(0, 4)], ['A', A], ['B', Bk], ...(l.dubbelB ? [['A2', A], ['B', Bk]] : []), ['A2', A], ['ut', [A[0], A[1], A[2], [ackord(l.A[0].split('|')[0])]]]];
  const kompE = [], basE = [], trumE = [], mel = []; let bar = 0;
  const allaTakter = delar.flatMap(([, t]) => t);
  for (const [del, t] of delar) {
    const v = del === 'B' ? .5 : del === 'intro' || del === 'ut' ? .4 : .46;
    kompE.push(...komp(bar, t, del === 'A2' ? 'A' : del, v));
    basE.push(...bas(bar, t, i => { const x = allaTakter[bar + i + 1]; return x ? x[0] : null; }, del, .62));
    trumE.push(...trum(bar, t.length, l.trummor, del, del === 'ut'));
    if (del === 'A') mel.push(...melodi(bar, l.mA, .66, namn + ' A', l.leadTrans || 0));
    if (del === 'B') mel.push(...melodi(bar, l.mB, .68, namn + ' B', l.leadTrans || 0));
    if (del === 'A2') mel.push(...melodi(bar, variera(l.mA), .7, namn + " A'", l.leadTrans || 0));
    bar += t.length;
  }
  const parts = [
    { name: 'komp', instrument: l.komp || 'grand-piano-3', pan: -.18, send: .3, tone: .45, level: -1, events: kompE },
    { name: 'melodi', instrument: l.lead, pan: .2, send: .35, tone: .62, level: l.leadNiv || 0, shape: 'phrase', events: mel },
    { name: 'bas', instrument: 'upright-bass', pan: 0, send: .12, tone: .5, level: -1, events: basE }
  ];
  if (trumE.length) parts.push({ name: 'trummor', instrument: 'brush-kit', pan: 0, send: .15, tone: .55, level: -5, events: trumE });
  if (l.klockor) parts.push({ name: 'klockor', instrument: 'glockenspiel', pan: .35, send: .5, tone: .5, level: -14, events: allaTakter.map((t, i) => i % 2 ? null : ev(B(i, 3.5), nn(midi('D6') + (i % 4 ? 5 : 0)), .5, .3)).filter(Boolean) });
  return { kind: 'beats-composition', title: 'Liv Sim 2 – ' + l.titel, ref: 'livsim-' + namn, takter: bar,
    params: { bpm: l.bpm, swing: l.swing ?? .55, loop: false, room: { decay: 1.8, model: 'room2' }, master: { limit: -1 },
      tempo: [{ at: (bar - 2) + ':0:0', bpm: l.bpm }, { at: bar + ':0:0', bpm: Math.round(l.bpm * .85), ramp: 'linear' }], parts } };
}
function slinga(namn, s) {
  slump = 99; forra = 62; const A = takterAck(s.ack);
  const parts = [
    { name: 'komp', instrument: 'grand-piano-3', pan: -.18, send: .3, tone: .45, level: -2, events: komp(0, A, 'A', .44) },
    { name: 'melodi', instrument: s.lead, pan: .2, send: .4, tone: .62, shape: 'phrase', events: melodi(0, s.m, .68, namn, s.leadTrans || 0) },
    { name: 'bas', instrument: 'upright-bass', pan: 0, send: .12, tone: .5, level: -1, events: bas(0, A, i => A[(i + 1) % 4][0], 'A', .6) }
  ];
  const tr = trum(0, 4, s.trummor, 'A', false); if (tr.length) parts.push({ name: 'trummor', instrument: 'brush-kit', send: .15, tone: .55, level: -5, events: tr });
  return { kind: 'beats-composition', title: 'Liv Sim 2 – ' + s.titel, ref: 'livsim-' + namn, takter: 4, params: { bpm: s.bpm, swing: .55, loop: true, room: { decay: 1.8, model: 'room2' }, master: { limit: -1 }, parts } };
}
const meta = {};
for (const [n, l] of Object.entries(L)) { const r = lat(n, l); meta[n] = { bpm: l.bpm, takter: r.takter, titel: l.titel }; delete r.takter; fs.writeFileSync(path.join(UT, n + '.json'), JSON.stringify(r)); }
for (const [n, s] of Object.entries(S)) { const r = slinga(n, s); meta[n] = { bpm: s.bpm, takter: 4, titel: s.titel, slinga: true }; delete r.takter; fs.writeFileSync(path.join(UT, n + '.json'), JSON.stringify(r)); }
fs.writeFileSync(path.join(UT, 'meta.json'), JSON.stringify(meta, null, 1));
console.log(Object.entries(meta).map(([n, m]) => `${n}: ${m.takter} takter, ${(m.takter * 240 / m.bpm).toFixed(0)} s`).join('\n'));
