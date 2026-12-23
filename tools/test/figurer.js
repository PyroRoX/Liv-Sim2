// De nya figurerna (figur.js, figurhuvud.js, figurklader.js): ritar alla kombinationer från fyra håll och letar fel.
// Kör: node tools/test/figurer.js [--bild] [--gammal]  (--gammal: samma bilder med de gamla figurerna)   Bilder: tools/test/ut/figurer-<del>.png (med --bild)
// Fel: kast, tomma rutor, NaN i skelettet, byst på män/barn/tonåringar, barn och tonåringar som inte har
// neutrala kroppar (pojke och flicka i samma kläder ska ha samma kropp), gamla sparfiler som inte ritas.
// Varningar: delar som går utanför rutan. Prestanda: 300 figurer per bild, gammal och ny figur.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut'), BILD = process.argv.includes('--bild'), GAMMAL = process.argv.includes('--gammal');
(async () => {
  fs.mkdirSync(UT, { recursive: true });
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1 });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen')] }); closeModal(); G.ev.q = []; QUIET = true; G.weather = 'sol'; setSpeed(0); });
  await p.waitForTimeout(300);
  if (GAMMAL) await p.evaluate(() => { FIG.av = true; });
  const r = await p.evaluate(async BILD => {
    const fel = [], varn = [], bilder = {}, DIRS = [[1, 0], [0, 1], [0, -1], [-1, 0]], DN = ['fh', 'fv', 'bh', 'bv'];
    const cw = 78, ch = 128, Z = 2;
    // byst och skelett kontrolleras medan det ritas
    const byst0 = figByst; let nu = null; figByst = function (c, s, ...a) { if (!FIG_VUXEN.has(s.stage) || s.g !== 'k') fel.push('byst på ' + s.stage + ' ' + s.g + ' (' + (nu && nu.n) + ')'); return byst0(c, s, ...a); };
    const pose0 = rorPose; rorPose = function (...a) { const J = pose0(...a); for (const q of ['hip', 'head', 'ha0', 'ha1', 'an0', 'an1']) if (!J[q].every(Number.isFinite)) { fel.push('NaN i ' + q + ' (' + (nu && nu.n) + ')'); break; } return J; };
    let id = 500;
    const fig = (stage, g, o = {}, x = {}) => { const d = newSimDraft(g, stage); return { ...d, id: id++, g, stage, x: 8.5, y: 6.5, gx: 0, gy: 0, role: 'test', dir: [1, 0], pose: 'stand', anim: null, cur: null, path: null, carry: null, emo: 'glad', crying: false, look: { ...d.look, coat: 0, scarf: 0, shorts: 0, hat: '', ...o }, ...x }; };
    // en ruta: rita i en egen duk och mät
    const ruta = e => {
      const cv = document.createElement('canvas'); cv.width = cw * Z; cv.height = ch * Z; const c = cv.getContext('2d'); c.scale(Z, Z); nu = e;
      try {
        if (e.port) { const pc = portrait(e.s, 56, e.port === 'hel'); c.drawImage(pc, (cw - 56) / 2, 20, 56, 56); }
        else {
          const s = e.s, st = (STAGES[s.stage] || {}).s || 1, sit = s.pose === 'sit' || s.pose === 'swing', Yf = ch - 14, S = 1.25 * st;
          if (sit) { c.fillStyle = '#b5734a'; c.fillRect(cw / 2 - 12, Yf - 20 * S, 24, 20 * S); }
          if (s.anim === 'walk' || s.pose === 'run') for (let i = 0; i < 5; i++) { R.time = 30 + i * .1; if (sit) ROR.z = 20; drawSim(document.createElement('canvas').getContext('2d'), s, 0, 0, S); }
          R.time = 30.5; if (sit) ROR.z = 20; else if (s.pose === 'lie') ROR.z = 16;
          drawSim(c, s, cw / 2, sit ? Yf - 20 * S : s.pose === 'lie' ? Yf - 30 : Yf, S);
        }
      } catch (er) { fel.push(e.n + ': ' + er.message + ' ' + (er.stack || '').split('\n')[1]); }
      const W = cw * Z, H = ch * Z, d = c.getImageData(0, 0, W, H).data; let n = 0, kant = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { n++; if (x === 0 || x === W - 1 || y === 0) kant++; }
      if (n < 120 * Z * Z) fel.push(e.n + ': tom ruta (' + n + ' bildpunkter)');
      if (kant > 3 * Z) varn.push(e.n + ': går utanför rutan');
      e.cv = cv; return cv;
    };
    const ark = (namn, rader) => {
      let rows = 0; for (const [, list] of rader) rows += 1 + Math.ceil(list.length / 16);
      let c0 = null; const out = BILD ? document.createElement('canvas') : null; if (out) { out.width = 16 * cw * Z; out.height = Z * (rows * ch * .5 + rader.reduce((m, [, l]) => m + Math.ceil(l.length / 16) * ch * .5, 0)); c0 = out.getContext('2d'); c0.scale(Z, Z); }
      const c = out && c0; if (c) { c.fillStyle = '#efe8da'; c.fillRect(0, 0, out.width, out.height); }
      let Y = 0;
      for (const [titel, list] of rader) {
        if (c) { c.fillStyle = '#33253d'; c.font = '700 15px sans-serif'; c.fillText(titel, 8, Y + 30); } Y += ch * .5;
        list.forEach((e, i) => { const cv = ruta(e); if (c) { c.drawImage(cv, (i % 16) * cw, Y + Math.floor(i / 16) * ch, cw, ch); c.fillStyle = '#6b5b72'; c.font = '10px sans-serif'; c.fillText(e.n.slice(0, 14), (i % 16) * cw + 3, Y + Math.floor(i / 16) * ch + 10); } });
        Y += Math.ceil(list.length / 16) * ch;
      }
      if (out) bilder[namn] = out.toDataURL('image/png');
    };
    const fyra = (n, mk) => DIRS.map((d, i) => { const s = mk(); s.dir = d; return { s, n: n + ' ' + DN[i] }; });
    let antal = 0; const kör = (namn, rader) => { for (const [, l] of rader) antal += l.length; ark(namn, rader); };
    // 1. åldrar och kroppar
    kör('aldrar', [
      ...STAGE_ORDER.map(st => ['Ålder: ' + st, ['m', 'k'].flatMap(g => fyra(st + ' ' + g, () => fig(st, g, { outfit: 'tshirt', hair: g === 'k' ? 'lang' : 'kort' })))]),
      ['Kroppar (smal, mellan, rund)', ['smal', 'mellan', 'rund'].flatMap(b => ['m', 'k'].flatMap(g => fyra(b + ' ' + g, () => fig('vuxen', g, { body: b, outfit: 'tshirt' })).slice(0, 2)))],
      ['Gravid', [0, 2, 4].map(d => { const s = fig('vuxen', 'k', { outfit: 'klanning' }); return { s, n: 'gravid dag ' + d, d }; })]
    ]);
    // 2. huvudet: frisyrer, hattar, skägg, glasögon, smink, smycken, uttryck
    kör('huvud', [
      ['Frisyrer (fyra håll)', HAIRS.flatMap(([h]) => fyra(h, () => fig('vuxen', 'k', { hair: h, outfit: 'tshirt' })))],
      ['Hattar', HATS.slice(1).flatMap(([h], i) => fyra(h, () => fig('vuxen', i % 2 ? 'm' : 'k', { hat: h, hatc: i + 2, hair: ['lang', 'kort', 'hast', 'spikar', 'bullar', 'lockar', 'tuppkam'][i] })))],
      ['Skägg', BEARDS.slice(1).flatMap(([b]) => fyra(b, () => fig('vuxen', 'm', { beard: b, hair: 'kort' })).slice(0, 2))],
      ['Glasögon, smink, smycken, tatuering, fräknar, födelsemärke, grått', [
        ...[1, 2, 3, 4].map(gl => ({ s: fig('vuxen', 'k', { glasses: gl }), n: 'glasögon ' + gl })),
        ...MAKEUPS.slice(1).map(([m]) => ({ s: fig('vuxen', 'k', { makeup: m }), n: 'smink ' + m })),
        ...JEWELS.slice(1).map(([j]) => ({ s: fig('vuxen', 'k', { jewel: j, outfit: 'linne' }), n: 'smycke ' + j })),
        ...TATTOOS.slice(1).map(([tt]) => ({ s: fig('vuxen', 'm', { tattoo: tt, outfit: 'linne' }), n: 'tatuering ' + tt })),
        { s: fig('vuxen', 'k', { freckles: 1 }), n: 'fräknar' }, { s: fig('vuxen', 'm', { mole: 1 }), n: 'födelsemärke' }, { s: fig('aldre', 'm', { gray: 1 }), n: 'grått hår' },
        { s: fig('vuxen', 'k', { coat: 1 }), n: 'kappa' }, { s: fig('vuxen', 'm', { scarf: 1 }), n: 'halsduk' }, { s: fig('vuxen', 'k', { lash: 1 }), n: 'fransar' }]],
      ['Uttryck och humör', [
        ...['glad', 'strålande', 'flortig', 'ledsen', 'arg', 'generad', 'trott', 'okej'].map(emo => ({ s: fig('vuxen', 'k', {}, { emo }), n: 'humör ' + emo })),
        ...['grater', 'kar', 'forvanad', 'skrattar'].map(x => ({ s: fig('vuxen', 'm', {}, { expr: { k: x, until: G.t + 999 } }), n: 'uttryck ' + x })),
        { s: fig('vuxen', 'k', {}, { anim: 'talk' }), n: 'pratar' }, { s: fig('vuxen', 'k', {}, { anim: 'sleep', pose: 'lie' }), n: 'sover' }]]
    ]);
    // 3. kläder: alla klädsatser, man och kvinna från fyra håll, barn och tonåringar framifrån
    kör('klader', [
      ['Kläder kvinna', OUTFITS.flatMap(([o]) => fyra(o, () => fig('vuxen', 'k', { outfit: o, hair: 'hast' })))],
      ['Kläder man', OUTFITS.flatMap(([o]) => fyra(o, () => fig('vuxen', 'm', { outfit: o, hair: 'kort' })).slice(0, 2))],
      ['Kläder barn och tonåring', OUTFITS.flatMap(([o]) => ['barn', 'tonaring'].map(st => ({ s: fig(st, 'k', { outfit: o }), n: st + ' ' + o })))]
    ]);
    // 4. poser och rörelser
    const anims = ['talk', 'laugh', 'angry', 'dance', 'eat', 'cook', 'read', 'game', 'guitar', 'piano', 'paint', 'sing', 'drum', 'lift', 'box', 'jump', 'shrug', 'cross', 'comfort', 'shower', 'scope', 'cue', 'wave', 'use', 'type', 'yoga', 'garden', 'clay'];
    kör('poser', [
      ...[['stand', null], ['stand', 'walk'], ['run', null], ['sit', null], ['lie', 'sleep'], ['bath', null], ['swing', null]].map(([po, an]) => ['Pose ' + po + (an ? ' ' + an : ''), ['m', 'k'].flatMap(g => fyra(po + ' ' + g, () => fig('vuxen', g, { outfit: g === 'k' ? 'klanning' : 'jacka' }, { pose: po, anim: an, moving: po === 'run' })))]),
      ['Animationer', anims.map(a => ({ s: fig('ung', 'k', {}, { anim: a }), n: a }))],
      ['Bär saker', [['plate', 0], ['book', 1], ['pizza', 0]].map(([kk, c]) => ({ s: fig('vuxen', 'm', {}, { carry: { k: kk, c, pizza: kk === 'pizza' } }), n: 'bär ' + kk }))],
      ['Porträtt (huvud och hel)', STAGE_ORDER.flatMap(st => ['m', 'k'].flatMap(g => [{ s: fig(st, g), n: 'p ' + st + ' ' + g, port: 'huvud' }, { s: fig(st, g), n: 'p hel ' + st + ' ' + g, port: 'hel' }]))]
    ]);
    // gravid: sätt storken på rätt person när rutan ritas
    // (gjort ovan med d: rutorna ritas i ordning, så storken sätts om här och ritas om)
    for (const d of [0, 2, 4]) { const s = fig('vuxen', 'k', { outfit: 'klanning' }); G.stork = { d0: dayOf() - d, mor: s.id, p: [] }; ruta({ s, n: 'gravid ' + d }); } G.stork = null;
    // barn och tonåringar: neutrala kroppar (samma kropp i samma kläder, bara huvudet får skilja)
    for (const st of ['barn', 'tonaring']) for (const o of ['tshirt', 'klanning', 'linne', 'bikini', 'hoodie']) {
      const L = { outfit: o, hair: 'kort', skin: 2, hc: 1, oc: 3, pc: 8, body: 'mellan', lash: 0, makeup: '', jewel: '', beard: '', glasses: 0 };
      const a = ruta({ s: fig(st, 'm', L, { id: 9001 }), n: st + ' pojke' }), bb = ruta({ s: fig(st, 'k', L, { id: 9001 }), n: st + ' flicka' });
      const da = a.getContext('2d').getImageData(0, ch * Z * .52, cw * Z, ch * Z * .48).data, db = bb.getContext('2d').getImageData(0, ch * Z * .52, cw * Z, ch * Z * .48).data;
      let diff = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 30) diff++;
      if (diff > 0) fel.push(st + ' i ' + o + ': pojke och flicka har olika kropp (' + diff + ' bildpunkter)');
    }
    figByst = byst0; rorPose = pose0;
    return { fel, varn, bilder, antal };
  }, BILD);
  for (const [n, u] of Object.entries(r.bilder)) fs.writeFileSync(path.join(UT, 'figurer-' + (GAMMAL ? 'gammal-' : '') + n + '.png'), Buffer.from(u.split(',')[1], 'base64'));
  console.log(r.antal + ' rutor ritade' + (BILD ? ', bilder i tools/test/ut/figurer-*.png' : ''));
  if (r.varn.length) console.log('Varningar (' + r.varn.length + '):\n  ' + r.varn.slice(0, 12).join('\n  '));
  if (r.fel.length) console.log('FEL (' + r.fel.length + '):\n  ' + r.fel.slice(0, 20).join('\n  '));

  // gamla sparfiler: dag 300-filen från prestandatestet (om den finns) och en look utan nyare fält
  const f300 = path.join(UT, 'prestanda-dag300.json'), gamla = [];
  for (const spar of [fs.existsSync(f300) ? fs.readFileSync(f300, 'utf8') : null].filter(Boolean)) {
    const q = await b.newPage({ viewport: { width: 900, height: 700 } }); const e2 = [];
    q.on('pageerror', e => e2.push(e.message)); await q.addInitScript(s => { localStorage.setItem('livsim2-help', '1'); localStorage.setItem('livsim2-g2', s); localStorage.setItem('livsim2-g2-slot', '1'); }, spar);
    await q.goto('file://' + path.join(ROOT, 'index.html')); await q.waitForTimeout(1500);
    const n = await q.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); let k = 0; for (const s of [...G.sims, ...(G.npcs || [])]) { if (!s.look || !s.stage) continue; for (const d of [[1, 0], [0, -1]]) drawSim(c, { ...s, dir: d, pose: 'stand', anim: null }, 40, 100, 1); k++; } return k; });
    gamla.push('dag 300: ' + n + ' personer ritade' + (e2.length ? ', FEL: ' + e2[0] : ''));
    if (e2.length) r.fel.push('gammal sparfil: ' + e2[0]); await q.close();
  }
  const gl = await p.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); const s = { id: 77, g: 'k', stage: 'vuxen', dir: [1, 0], pose: 'stand', look: { skin: 3, hair: 'sjal', hc: 2, eye: 1, outfit: 'kjol', oc: 2, body: 'rund' } }; drawSim(c, s, 40, 100, 1); return 'gammal look utan nyare fält: OK'; }).catch(e => { r.fel.push('gammal look: ' + e.message); return 'gammal look: FEL'; });
  console.log('Gamla sparfiler: ' + [...gamla, gl].join(', '));

  // prestanda: 300 figurer per bild (gamla och nya), median av 5
  const perf = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 700; const x = c.getContext('2d');
    const folk = Array.from({ length: 300 }, (_, i) => { const d = newSimDraft(i % 2 ? 'k' : 'm', ['barn', 'tonaring', 'ung', 'vuxen', 'aldre'][i % 5]); return { ...d, id: 2000 + i, x: 8, y: 6, dir: [[1, 0], [0, 1], [0, -1], [-1, 0]][i % 4], pose: 'stand', anim: i % 3 ? 'walk' : null, role: 'perf' }; });
    const kor = av => { FIG.av = av; const ts = []; for (let k = 0; k < 7; k++) { R.time = 40 + k * .05; const t0 = performance.now(); for (const s of folk) drawSim(x, s, (s.id % 30) * 30, 60 + Math.floor((s.id % 300) / 30) * 64, 1); ts.push(performance.now() - t0); } FIG.av = false; return ts.sort((a, b) => a - b)[3]; };
    kor(false); return { gammal: kor(true), ny: kor(false) };
  });
  console.log(`Prestanda, 300 figurer: gamla ${perf.gammal.toFixed(1)} ms, nya ${perf.ny.toFixed(1)} ms (${Math.round((perf.ny / perf.gammal - 1) * 100)} %)`);
  console.log(errs.length ? 'Konsolfel: ' + errs.slice(0, 5).join('\n') : 'Inga konsolfel');
  await b.close(); process.exit(errs.length || r.fel.length ? 1 : 0);
})();
