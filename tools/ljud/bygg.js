// Bygger spelets ljudfiler ur källorna i FX (Kenney på OpenGameArt och Freesound, alla CC0) och musiken i tools/musik/ut/wav.
// Skriver ljud/fx/*.mp3, ljud/miljo/*.mp3, ljud/musik/*.mp3, js/ljuddata.js (filer, varianter och slingpunkter)
// och tabellen i LJUDKALLOR.md. Källfilerna sparas i tools/ljud/kalla/ (ignoreras av git).
// Kör: node tools/ljud/bygg.js [fx|musik|alla]   Kräver ffmpeg, curl och unzip.
const fs = require('fs'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), KALLA = path.join(__dirname, 'kalla'), SR = 44100;
const VAD = process.argv[2] || 'alla';
const KENNEY = {
  iface: ['https://opengameart.org/sites/default/files/kenney_interfaceSounds.zip', 'Interface Sounds 1.0', 'https://opengameart.org/content/interface-sounds'],
  rpg: ['https://opengameart.org/sites/default/files/RPGsounds_Kenney.zip', 'RPG Audio', 'https://opengameart.org/content/50-rpg-sound-effects'],
  casino: ['https://opengameart.org/sites/default/files/kenney_casino-audio.zip', 'Casino Audio', 'https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips']
};
// typ: en (ett ljud), steg (n korta varianter ur en inspelning), slinga (går runt utan skarv)
// k: [paket, filnamn] från Kenney · f: [id, upphov, titel] från Freesound · ss/t: klipp i sekunder · g: nivå i spelet (0–1)
const FX = require('./fx.json');
const LATAR_MP3 = { kbps: 56, sr: 32000 };

const sh = (cmd, args, o = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 30, ...o });
fs.mkdirSync(KALLA, { recursive: true });
function kenney(paket, fil) {
  const dir = path.join(KALLA, 'kenney-' + paket);
  if (!fs.existsSync(dir)) { const zip = dir + '.zip'; sh('curl', ['-sL', '-m', '120', '-o', zip, KENNEY[paket][0]]); sh('unzip', ['-o', '-q', zip, '-d', dir]); }
  const hitta = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { const r = hitta(p); if (r) return r; } else if (f === fil) return p; } };
  const p = hitta(dir); if (!p) throw new Error('saknas i Kenney ' + paket + ': ' + fil); return p;
}
function freesound(id, av) {
  const ut = path.join(KALLA, 'fs-' + id + '.mp3'); if (fs.existsSync(ut) && fs.statSync(ut).size > 1000) return ut;
  const sida = sh('curl', ['-sL', '-m', '60', '-A', 'Mozilla/5.0', `https://freesound.org/people/${encodeURIComponent(av)}/sounds/${id}/`]).toString();
  if (!/publicdomain\/zero\/1\.0/.test(sida)) throw new Error(`Freesound ${id}: inte CC0 (eller sidan gick inte att läsa)`);
  const mp3 = (sida.match(/https:\/\/cdn\.freesound\.org\/previews\/[^"]+-hq\.mp3/) || [])[0]; if (!mp3) throw new Error('Freesound ' + id + ': ingen förhandslyssning');
  sh('curl', ['-sL', '-m', '120', '-o', ut, mp3]); spawnSync('sleep', ['2']); return ut;
}
function las(fil, ss = 0, t = 0) {
  const a = ['-v', 'error', '-ss', String(ss), ...(t ? ['-t', String(t)] : []), '-i', fil, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'];
  const b = sh('ffmpeg', a); return new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice();
}
function skriv(data, ut, kbps = 64, sr = SR) {
  const tmp = ut + '.raw'; fs.writeFileSync(tmp, Buffer.from(data.buffer));
  sh('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', tmp, '-ar', String(sr), '-c:a', 'libmp3lame', '-b:a', kbps + 'k', ut]); fs.unlinkSync(tmp);
}
const topp = d => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); return m; };
const rms = d => Math.sqrt(d.reduce((s, v) => s + v * v, 0) / (d.length || 1));
function gain(d, g) { for (let i = 0; i < d.length; i++) d[i] *= g; return d; }
function fade(d, inn, ut) { const a = Math.floor(inn * SR), b = Math.floor(ut * SR); for (let i = 0; i < a && i < d.length; i++) d[i] *= i / a; for (let i = 0; i < b && i < d.length; i++) d[d.length - 1 - i] *= i / b; return d; }
// hittar ansatser (steg, slag) och klipper ut dem
function ansatser(d, max) {
  const F = Math.floor(SR * .005), e = []; for (let i = 0; i + F <= d.length; i += F) e.push(rms(d.subarray(i, i + F)));
  // ansats: energin över en tröskel och minst 2,5 gånger snittet de senaste 40 ms, minst 0,15 s efter förra
  const tak = Math.max(...e), thr = tak * .2, ut = []; let sist = -99;
  for (let i = 8; i < e.length; i++) { let m = 0; for (let j = i - 8; j < i; j++) m += e[j] / 8; if (e[i] > thr && e[i] > 2.5 * m && i - sist >= 30) { ut.push(i * F); sist = i; } }
  return ut.map((s, i) => { const a = Math.max(0, s - Math.floor(SR * .012)), slut = Math.min(d.length, s + Math.floor(SR * max), i + 1 < ut.length ? ut[i + 1] - Math.floor(SR * .01) : 1e12); return d.slice(a, slut); }).filter(x => x.length > SR * .05);
}
function bygg(fx) {
  const kalla = fx.k ? kenney(fx.k[0], fx.k[1]) : freesound(fx.f[0], fx.f[1]);
  const mapp = fx.typ === 'slinga' && fx.miljo ? 'miljo' : 'fx', ut = path.join(ROOT, 'ljud', mapp, fx.namn + '.mp3');
  fs.mkdirSync(path.dirname(ut), { recursive: true });
  if (fx.typ === 'slinga') {
    const xf = fx.xf || 1, L = Math.floor(fx.t * SR), X = Math.floor(xf * SR), d = las(kalla, fx.ss || 0, fx.t + xf + .1);
    if (d.length < L + X) throw new Error(fx.namn + ': för kort källa');
    const loop = d.slice(0, L); for (let i = 0; i < X; i++) { const a = i / X; loop[i] = d[i] * Math.sin(a * Math.PI / 2) + d[L + i] * Math.cos(a * Math.PI / 2); }
    gain(loop, Math.pow(10, (fx.lufs || -22) / 20) / (rms(loop) || 1e-9)); const tp = topp(loop); if (tp > .89) gain(loop, .89 / tp);
    const P = Math.floor(SR * .25), fil = new Float32Array(L + 2 * P); fil.set(loop.subarray(L - P), 0); fil.set(loop, P); fil.set(loop.subarray(0, P), P + L);
    skriv(fil, ut, fx.kbps || 56); return { f: `ljud/${mapp}/${fx.namn}.mp3`, slinga: [.25, +(.25 + fx.t).toFixed(4)], g: fx.g ?? 1, ...(fx.miljo ? { miljo: 1 } : {}) };
  }
  let delar;
  if (fx.typ === 'steg') {
    const alla = ansatser(las(kalla, fx.ss || 0, fx.t || 0), fx.max || .4).map(x => fade(x, .002, .03));
    const tp = alla.map(topp), med = tp.slice().sort((a, b) => a - b)[Math.floor(tp.length / 2)];
    delar = alla.map((x, i) => [x, Math.abs(Math.log(tp[i] / med))]).sort((a, b) => a[1] - b[1]).slice(0, fx.n || 4).map(([x]) => x);
    if (delar.length < 2) throw new Error(fx.namn + ': hittade bara ' + delar.length + ' ansatser');
  } else if (fx.kv) delar = fx.kv.map(f => fade(las(kenney(fx.k[0], f)), .001, .01));
  else delar = [fade(las(kalla, fx.ss || 0, fx.t || 0), .001, fx.ut ?? .02)];
  for (const x of delar) gain(x, .7 / (topp(x) || 1));        // samma topp (-3 dBFS), nivån i spelet sätts med g
  const glapp = Math.floor(SR * .15), tot = delar.reduce((s, x) => s + x.length + glapp, glapp), fil = new Float32Array(tot), v = [];
  let pos = glapp; for (const x of delar) { fil.set(x, pos); v.push([+(pos / SR - .01).toFixed(4), +(x.length / SR + .01).toFixed(4)]); pos += x.length + glapp; }
  skriv(fil, ut, fx.kbps || 64); return { f: `ljud/${mapp}/${fx.namn}.mp3`, v, g: fx.g ?? 1 };
}
const data = {};
if (VAD !== 'musik') {
  for (const fx of FX) { try { data[fx.namn] = bygg(fx); process.stdout.write(fx.namn + ' '); } catch (e) { console.log('\nFEL ' + fx.namn + ': ' + e.message); } }
  console.log();
  fs.writeFileSync(path.join(ROOT, 'js', 'ljuddata.js'), '// Genereras av tools/ljud/bygg.js. Ändra inte för hand.\n// f = fil, v = varianter [start, längd] i sekunder, slinga = [start, slut], g = nivå\nconst LJUD_FILER = ' + JSON.stringify(data).replace(/\},"/g, '},\n  "').replace(/^\{/, '{\n  ') + ';\n');
}
// musiken: jämn ljudstyrka (-18 LUFS, toppar under -1,5 dBFS). Slingorna kortas till hela takter, svansen läggs på
// början så att de går runt utan skarv, och de får 0,25 s marginal i båda ändar (slingpunkterna står i ljuddata.js).
if (VAD !== 'fx') {
  const wav = path.join(__dirname, '..', 'musik', 'ut', 'wav'), meta = require('../musik/ut/meta.json'), musik = {};
  fs.mkdirSync(path.join(ROOT, 'ljud', 'musik'), { recursive: true });
  for (const f of fs.readdirSync(wav).filter(f => f.endsWith('.wav'))) {
    const n = f.replace('.wav', ''), M = meta[n] || {}, ut = path.join(ROOT, 'ljud', 'musik', n + '.mp3'), inn = path.join(wav, f);
    const r = spawnSync('ffmpeg', ['-nostats', '-i', inn, '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr.toString();
    const I = +r.match(/I:\s+(-?[\d.]+) LUFS/g).pop().match(/-?[\d.]+/)[0], P = +r.match(/Peak:\s+(-?[\d.]+)/g).pop().match(/-?[\d.]+/)[0];
    const db = Math.min(-18 - I, -1.5 - P), g = Math.pow(10, db / 20);
    const b = sh('ffmpeg', ['-v', 'error', '-i', inn, '-ac', '2', '-ar', String(SR), '-f', 'f32le', '-']), d = new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice();
    let data = d, info = { f: `ljud/musik/${n}.mp3`, bpm: M.bpm, takter: M.takter, titel: M.titel };
    if (M.slinga) {
      const L = Math.round(M.takter * 240 / M.bpm * SR), P2 = Math.floor(SR * .25), loop = new Float32Array(L * 2);
      for (let i = 0; i < d.length / 2; i++) for (let c = 0; c < 2; c++) loop[(i % L) * 2 + c] += d[i * 2 + c];
      data = new Float32Array((L + 2 * P2) * 2); data.set(loop.subarray((L - P2) * 2), 0); data.set(loop, P2 * 2); data.set(loop.subarray(0, P2 * 2), (P2 + L) * 2);
      info.slinga = [.25, +(.25 + L / SR).toFixed(4)];
    }
    for (let i = 0; i < data.length; i++) data[i] = Math.max(-.97, Math.min(.97, data[i] * g));
    const tmp = ut + '.raw'; fs.writeFileSync(tmp, Buffer.from(data.buffer));
    sh('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', tmp, '-ar', String(LATAR_MP3.sr), '-c:a', 'libmp3lame', '-b:a', LATAR_MP3.kbps + 'k', ut]); fs.unlinkSync(tmp);
    musik[n] = info; process.stdout.write(`${n} (${(-18 - I).toFixed(1)}→${db.toFixed(1)} dB) `);
  }
  console.log();
  fs.writeFileSync(path.join(ROOT, 'js', 'musikdata.js'), '// Genereras av tools/ljud/bygg.js. Ändra inte för hand.\n// f = fil, bpm och takter (för taktgränserna), slinga = [start, slut] i sekunder\nconst MUSIK_FILER = ' + JSON.stringify(musik).replace(/\},"/g, '},\n  "').replace(/^\{/, '{\n  ') + ';\n');
}
// källistan i LJUDKALLOR.md (mellan markeringarna)
{
  const p = path.join(ROOT, 'LJUDKALLOR.md'); let s = fs.readFileSync(p, 'utf8');
  const musik = fs.existsSync(path.join(ROOT, 'ljud', 'musik')) ? fs.readdirSync(path.join(ROOT, 'ljud', 'musik')).filter(f => f.endsWith('.mp3')) : [];
  const rad = fx => fx.k ? `| ${fx.namn}.mp3 | ${(fx.kv || [fx.k[1]]).join(', ')} | Kenney, ${KENNEY[fx.k[0]][1]}, ${KENNEY[fx.k[0]][2]} | Kenney (www.kenney.nl) | CC0 1.0 |`
    : `| ${fx.namn}.mp3 | ${fx.f[2]} | https://freesound.org/people/${fx.f[1]}/sounds/${fx.f[0]}/ | ${fx.f[1]} | CC0 1.0 |`;
  const tab = `<!-- spelet:start -->\n### Effekter och miljöljud (\`ljud/fx/\`, \`ljud/miljo/\`)\n| Fil | Original | Källa | Upphov | Licens |\n|---|---|---|---|---|\n${FX.map(rad).join('\n')}\n\n### Musik (\`ljud/musik/\`)\n| Fil | Källa | Upphov | Licens |\n|---|---|---|---|\n${musik.map(f => `| ${f} | Egen komposition, noter i \`tools/musik/gitarr.py\`, egna syntinstrument i \`tools/musik/synt.py\` (inga samplingar) | Liv Sim 2 | CC0 1.0 |`).join('\n')}\n<!-- spelet:slut -->`;
  s = s.includes('<!-- spelet:start -->') ? s.replace(/<!-- spelet:start -->[\s\S]*<!-- spelet:slut -->/, tab) : s.replace(/Inga ljudfiler än\.[^\n]*\n?/, tab + '\n');
  fs.writeFileSync(p, s);
}
let storlek = 0; (function gå(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) gå(q); else storlek += fs.statSync(q).size; } })(path.join(ROOT, 'ljud'));
console.log(`ljud/: ${(storlek / 1e6).toFixed(2)} MB`);
