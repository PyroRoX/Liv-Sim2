// Kör: node tools/musik/prov.js → recepten i tools/musik/*.json. Rendera med mojulo (se tools/musik/LASMIG.md).
// Tre musikprov (ca 40 s) som mojulo-recept. Tider och längder i taktslag (4/4).
const fs = require('fs');
const B = (bar, beat = 0) => bar * 4 + beat;
const ev = (t, n, d, v = .7) => [t, n, d, v];
// melodi som [taktslag-längd, ton|null] från en starttid
function mel(start, seq, v = .72) { const out = []; let t = start; for (const [d, n] of seq) { if (n) out.push(ev(t, n, d * .95, v)); t += d; } return out; }

// ---------- 1. Varm akustisk (G-dur, 84 bpm) ----------
function akustisk() {
  const prog = [['G2', 'D3', 'G3', 'B3', 'D4'], ['F#2', 'D3', 'A3', 'D4', 'F#4'], ['E2', 'B2', 'E3', 'G3', 'B3'], ['C3', 'G3', 'C4', 'E4', 'G4'],
  ['G2', 'D3', 'G3', 'B3', 'D4'], ['B2', 'F#3', 'B3', 'D4', 'F#4'], ['C3', 'G3', 'C4', 'E4', 'G4'], ['D3', 'A3', 'D4', 'F#4', 'A4'],
  ['E2', 'B2', 'E3', 'G3', 'B3'], ['C3', 'G3', 'C4', 'E4', 'G4'], ['D3', 'A3', 'D4', 'F#4', 'A4'], ['C3', 'G3', 'C4', 'E4', 'G4'], ['G2', 'D3', 'G3', 'B3', 'D4']];
  // två takters intro på G och D/F#, sedan ackordföljden, sista takten håller G
  const bars = [prog[0], prog[1], ...prog]; const gtr = [];
  bars.forEach((c, i) => {
    if (i === bars.length - 1) { gtr.push(ev(B(i), c.slice(0, 4), 4, .6)); return; }
    const pat = [0, 2, 3, 4, 1, 3, 2, 4]; // fingerplock: bas, sedan p-i-m-a
    pat.forEach((k, j) => gtr.push(ev(B(i, j * .5), c[k], k === 0 ? 2 : .9, k === 0 ? .62 : .42 + (j % 2 ? 0 : .06))));
  });
  const m = [
    ...mel(B(2), [[1, 'B4'], [1, 'D5'], [.5, 'D5'], [.5, 'C5'], [1, 'B4'], [1.5, 'A4'], [.5, 'B4'], [1, 'A4'], [1, 'F#4'], [1, 'G4'], [1, 'B4'], [1.5, 'E5'], [.5, 'D5'], [2, 'C5'], [.5, 'B4'], [.5, 'A4'], [1, 'G4']]),
    ...mel(B(6), [[1, 'B4'], [1, 'D5'], [1.5, 'G5'], [.5, 'F#5'], [1, 'F#5'], [1, 'D5'], [2, 'B4'], [1, 'E5'], [.5, 'D5'], [.5, 'C5'], [1, 'B4'], [1, 'A4'], [3, 'A4'], [1, null]]),
    ...mel(B(10), [[.5, 'G4'], [.5, 'A4'], [1, 'B4'], [1, 'E5'], [1, 'D5'], [1, 'C5'], [.5, 'B4'], [.5, 'A4'], [1, 'G4'], [1, 'E4'], [1, 'F#4'], [.5, 'G4'], [.5, 'A4'], [2, 'D5'], [1, 'E5'], [1, 'D5'], [1, 'C5'], [1, 'A4'], [4, 'G4']], .68)];
  return { kind: 'beats-composition', title: 'Prov 1 – Varm akustisk', bpm: 84, loop: false, room: { decay: 2.2, model: 'room2' },
    tempo: [{ at: '13:0:0', bpm: 84 }, { at: '15:0:0', bpm: 68, ramp: 'linear' }],
    parts: [
      { name: 'gitarr', instrument: 'nylon-guitar-2', pan: -.25, send: .25, events: gtr },
      { name: 'piano', instrument: 'grand-piano-3', pan: .2, send: .3, shape: 'phrase', events: m },
      { name: 'bas', instrument: 'cello-3', pan: 0, send: .2, level: -8, events: bars.slice(6).map((c, i) => ev(B(i + 6), c[0], 3.8, .4)) }
    ] };
}

// ---------- 2. Lugn lo-fi (F-dur, 74 bpm, swing) ----------
function lofi() {
  const ch = [[['F3', 'A3', 'C4', 'E4'], 4], [['E3', 'G3', 'B3', 'D4'], 2, ['E3', 'G3', 'C#4', 'A3'], 2], [['F3', 'A3', 'C4', 'D4'], 4], [['F3', 'Bb3', 'D4', 'G3'], 2, ['E3', 'Bb3', 'C4', 'G3'], 2]];
  const roots = [['F2'], ['E2', 'A2'], ['D2'], ['G2', 'C2']];
  const keys = [], bass = [], dr = [], N = 13;
  for (let b = 0; b < N; b++) {
    const c = ch[b % 4], r = roots[b % 4];
    if (b === N - 1) { keys.push(ev(B(b), ch[0][0], 4, .5)); bass.push(ev(B(b), 'F2', 3, .55)); dr.push(ev(B(b), 'C2', 1, .4)); break; }
    if (c.length === 2) { keys.push(ev(B(b), c[0], 2.5, .48)); keys.push(ev(B(b, 2.5), c[0], 1.3, .34)); }
    else { keys.push(ev(B(b), c[0], 1.8, .48)); keys.push(ev(B(b, 2), c[2], 1.8, .46)); }
    if (r.length === 1) { bass.push(ev(B(b), r[0], 1.4, .6)); bass.push(ev(B(b, 2.5), r[0], 1, .5)); bass.push(ev(B(b, 3.5), r[0].replace('2', '3'), .4, .4)); }
    else { bass.push(ev(B(b), r[0], 1.4, .6)); bass.push(ev(B(b, 2), r[1], 1.6, .55)); }
    if (b >= 1) {
      dr.push(ev(B(b), 'C2', .5, .62)); dr.push(ev(B(b, 2.5), 'C2', .5, .45));
      dr.push(ev(B(b, 1), 'C#2', .5, .38)); dr.push(ev(B(b, 3), 'D2', .5, .45));
      for (let k = 0; k < 8; k++) dr.push(ev(B(b, k * .5), 'F#2', .25, k % 2 ? .18 : .28));
    }
  }
  const m = [
    ...mel(B(4), [[1, null], [.5, 'A4'], [.5, 'C5'], [1, 'E5'], [1, 'D5'], [1.5, 'C5'], [.5, 'A4'], [1, null], [.5, 'G4'], [.5, 'A4'], [1, 'F4'], [1, 'A4'], [.5, null], [.5, 'C5'], [1, 'D5'], [2, 'Bb4'], [1, 'A4'], [1, 'G4']], .62),
    ...mel(B(8), [[1, null], [.5, 'C5'], [.5, 'E5'], [1, 'G5'], [1, 'F5'], [1.5, 'E5'], [.5, 'C#5'], [1, null], [.5, 'A4'], [.5, 'C#5'], [1, 'D5'], [1, 'F5'], [.5, 'E5'], [.5, 'D5'], [1, 'C5'], [1, 'Bb4'], [1, 'G4'], [1, 'E4'], [1, 'C5'], [4, 'A4']], .6)];
  return { kind: 'beats-composition', title: 'Prov 2 – Lugn lo-fi', bpm: 74, swing: .55, loop: false, room: { decay: 1.6, model: 'room2' },
    parts: [
      { name: 'piano', instrument: 'grand-piano-3', pan: -.15, send: .3, tone: .42, touch: 'pianist', events: keys },
      { name: 'melodi', instrument: 'electric-clean', pan: .25, send: .35, tone: .55, shape: 'phrase', events: m },
      { name: 'bas', patch: 'bassMono', pan: 0, tone: .35, level: -2, events: bass },
      { name: 'trummor', instrument: 'brush-kit', pan: 0, send: .15, tone: .6, level: -4, events: dr }
    ] };
}

// ---------- 3. Lätt nordisk folkton (D-dur med mixolydisk sjua, 92 bpm, gånglåt) ----------
function folk() {
  const A = (start, v, orn) => mel(start, [
    [.5, 'D5'], [.5, 'E5'], [1, 'F#5'], [1, 'A5'], [.5, 'F#5'], [.5, 'E5'],
    [1, 'D5'], [1, 'A4'], [.5, 'B4'], [.5, 'A4'], [1, 'F#4'],
    [.5, 'G4'], [.5, 'A4'], [1, 'B4'], [1, 'D5'], [.5, 'B4'], [.5, 'A4'],
    [1.5, 'A4'], [.5, 'B4'], [1, 'C#5'], [1, 'E5'],
    [.5, 'F#5'], [.5, 'G5'], [1, 'A5'], [1, 'F#5'], [1, 'D5'],
    [1, 'E5'], [1, 'C5'], [1, 'G4'], [.5, 'C5'], [.5, 'E5'],
    [.5, 'D5'], [.5, 'C5'], [.5, 'B4'], [.5, 'G4'], [.5, 'A4'], [.5, 'B4'], [.5, 'C#5'], [.5, 'E5'],
    [orn ? 4 : 3, 'D5'], ...(orn ? [] : [[1, null]])], v);
  // stämma en ters under i andra varvet (flöjt)
  const st = mel(B(8), [
    [.5, 'B4'], [.5, 'C#5'], [1, 'D5'], [1, 'F#5'], [.5, 'D5'], [.5, 'C#5'],
    [1, 'A4'], [1, 'F#4'], [.5, 'G4'], [.5, 'F#4'], [1, 'D4'],
    [.5, 'E4'], [.5, 'F#4'], [1, 'G4'], [1, 'B4'], [.5, 'G4'], [.5, 'F#4'],
    [1.5, 'E4'], [.5, 'G4'], [1, 'A4'], [1, 'C#5'],
    [.5, 'D5'], [.5, 'E5'], [1, 'F#5'], [1, 'D5'], [1, 'A4'],
    [1, 'C5'], [1, 'G4'], [1, 'E4'], [.5, 'G4'], [.5, 'C5'],
    [.5, 'B4'], [.5, 'A4'], [.5, 'G4'], [.5, 'D4'], [.5, 'E4'], [.5, 'G4'], [.5, 'A4'], [.5, 'C#5'], [4, 'A4']], .5);
  const har = [['D', 'A'], ['D', 'A'], ['G', 'G'], ['A', 'A'], ['D', 'D'], ['C', 'C'], ['G', 'A'], ['D', 'D']];
  const CH = { D: ['D3', 'F#3', 'A3'], G: ['G2', 'B3', 'D4'], A: ['A2', 'C#4', 'E4'], C: ['C3', 'E3', 'G3'] };
  const BAS = { D: 'D2', G: 'G2', A: 'A2', C: 'C2' };
  const acc = [], drone = [];
  for (let b = 0; b < 16; b++) {
    const [h1, h2] = har[b % 8];
    if (b === 15) { acc.push(ev(B(b), [BAS.D, ...CH.D], 4, .55)); break; }
    acc.push(ev(B(b), BAS[h1], 1, .55)); acc.push(ev(B(b, 1), CH[h1], .8, .38));
    acc.push(ev(B(b, 2), BAS[h2], 1, .5)); acc.push(ev(B(b, 3), CH[h2], .8, .36));
  }
  for (let b = 0; b < 16; b += 2) drone.push(ev(B(b), ['D3', 'A3'], 8, .32));
  return { kind: 'beats-composition', title: 'Prov 3 – Nordisk folkton', bpm: 92, loop: false, room: { decay: 2.4, model: 'room2' },
    tempo: [{ at: '14:0:0', bpm: 92 }, { at: '16:0:0', bpm: 74, ramp: 'linear' }],
    parts: [
      { name: 'fiol', instrument: 'violin-3', pan: .15, send: .3, shape: 'phrase', events: [...A(0, .7), ...A(B(8), .74, true)] },
      { name: 'flojt', instrument: 'flute-3', pan: -.3, send: .35, level: -3, events: st },
      { name: 'harpa', instrument: 'harp-2', pan: -.15, send: .25, level: -2, events: acc },
      { name: 'bordun', instrument: 'cello-3', pan: .05, send: .2, level: -9, events: drone }
    ] };
}
for (const [n, f] of [['akustisk', akustisk], ['lofi', lofi], ['folk', folk]]) {
  const r = f(); const { kind, title, ...params } = r;
  fs.writeFileSync(__dirname + `/prov-${n}.json`, JSON.stringify({ kind, title, ref: 'livsim-prov-' + n, params }));
}
