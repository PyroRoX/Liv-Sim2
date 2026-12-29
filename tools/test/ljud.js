// Ljudet: filerna i ljud/ finns, har licens i LJUDKALLOR.md och är varken tysta eller överstyrda (ffmpeg),
// mixerns nivåer (musik, effekter) och att antalet ljudnoder inte växer när spelet går länge.
// Kör: node tools/test/ljud.js [sekunder]   (standard 60 s på högsta fart, ungefär 10 timmars speltid)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..'), SEK = +process.argv[2] || 60, fel = [], varn = [];

// ---- 1. filerna ----
const LJUD = path.join(ROOT, 'ljud'), KALLOR = fs.existsSync(path.join(ROOT, 'LJUDKALLOR.md')) ? fs.readFileSync(path.join(ROOT, 'LJUDKALLOR.md'), 'utf8') : '';
const filer = []; (function gå(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) gå(p); else if (/\.(mp3|m4a|ogg|wav)$/i.test(f)) filer.push(p); } })(LJUD);
let storlek = 0;
// utan ffmpeg (t.ex. i GitHub Actions) kollas bara licenser och storlek
const FFMPEG = !spawnSync('ffmpeg', ['-version']).error;
if (!FFMPEG) varn.push('ffmpeg saknas: filernas nivåer kollas inte');
for (const f of filer) {
  const n = path.relative(ROOT, f).replace(/\\/g, '/'); storlek += fs.statSync(f).size;
  if (!KALLOR.includes(path.basename(f))) fel.push(`${n}: saknas i LJUDKALLOR.md`);
  if (/\.(ogg|wav)$/i.test(f)) varn.push(`${n}: använd MP3 eller M4A`);
  if (!FFMPEG) continue;
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const max = +((r.stderr.match(/max_volume: (-?[\d.]+) dB/) || [])[1]), mean = +((r.stderr.match(/mean_volume: (-?[\d.]+) dB/) || [])[1]);
  if (isNaN(max)) fel.push(`${n}: går inte att läsa`);
  else if (max < -40) fel.push(`${n}: tyst (topp ${max} dB)`);
  else if (max > -0.5) fel.push(`${n}: överstyrd (topp ${max} dB)`);
  else if (mean < -50) varn.push(`${n}: mycket svag (medel ${mean} dB)`);
}
if (storlek > 8.5e6) fel.push(`ljudfilerna är ${(storlek / 1e6).toFixed(1)} MB (högst ca 8 MB)`);
console.log(`Filer: ${filer.length} st, ${(storlek / 1e6).toFixed(2)} MB`);

// ---- 2. i spelet ----
(async () => {
  // spelet över http (så att ljudfilerna hämtas), utan service worker
  const http = require('http'), TYP = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYP[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const ctx = await b.newContext({ viewport: { width: 900, height: 600 }, serviceWorkers: 'block' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  await p.addInitScript(() => { // räkna ljudkällor som lever (skapade men inte klara)
    window.__LJ = { live: 0, skapade: 0 };
    for (const k of ['createOscillator', 'createBufferSource']) { const f = BaseAudioContext.prototype[k]; BaseAudioContext.prototype[k] = function () { const n = f.apply(this, arguments); __LJ.live++; __LJ.skapade++; n.addEventListener('ended', () => __LJ.live--); return n; }; }
  });
  await p.goto(URL0 + 'index.html'); await p.waitForTimeout(600);
  const starta = () => p.evaluate(() => { const i = document.getElementById('intro'); if (i) i.remove(); localStorage.setItem('livsim2-help', '1'); closeModal(); newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen')] }); closeModal(); G.ev.q = []; G.weather = 'regn'; });
  await starta();
  // mät toppnivån efter limitern. Bufferten är ca 0,7 s lång och läses var 0,25 s, så att inget ljud hamnar mellan två avläsningar på en långsam maskin
  const mät = (ms, fn) => p.evaluate(async ([ms, fn]) => {
    ac(); const an = ACX.createAnalyser(); an.fftSize = 32768; MIX.lim.connect(an); const d = new Float32Array(an.fftSize); let top = 0, sum = 0, n = 0;
    if (fn) (0, eval)(fn);
    const t0 = performance.now(); while (performance.now() - t0 < ms) { an.getFloatTimeDomainData(d); for (const v of d) { const a = Math.abs(v); if (a > top) top = a; sum += v * v; n++; } await new Promise(r => setTimeout(r, 250)); }
    MIX.lim.disconnect(an); return { top: 20 * Math.log10(top || 1e-9), rms: 10 * Math.log10(sum / n || 1e-12) };
  }, [ms, fn]);
  await p.evaluate(() => { QUIET = false; AU.mute = false; AU.sfx = true; AU.music = false; AU.amb = false; ac(); mixApply(true); });
  const st = await p.evaluate(() => ACX && ACX.state);
  if (st !== 'running') { console.log('Ljudet startar inte i testwebbläsaren (' + st + '), nivåerna hoppas över'); }
  else {
    const nivå = {}; await p.evaluate(() => { G.speed = 0; });
    // filerna laddas först (vid första trycket i spelet)
    await p.evaluate(async () => { for (const n of Object.keys(LJUD_FILER)) efLadda(n); for (let i = 0; i < 50 && Object.keys(LJUD_FILER).some(n => EF.buf[n] === undefined); i++) await new Promise(r => setTimeout(r, 100)); });
    const saknas = await p.evaluate(() => Object.keys(LJUD_FILER).filter(n => !EF.buf[n]));
    if (saknas.length) fel.push('ljudfiler laddas inte: ' + saknas.join(', '));
    // effekterna har flera varianter (olika starka) som väljs slumpvis: de som jämförs med musiken mäts sex gånger
    for (const k of ['click', 'pop', 'money', 'fail', 'wish', 'level', 'bell']) { nivå[k] = -99; for (let i = 0; i < (['money', 'fail', 'wish'].includes(k) ? 6 : 1); i++) nivå[k] = Math.max(nivå[k], (await mät(900, `lastSfx={};sfx('${k}')`)).top); }
    nivå['pengar ut'] = (await mät(900, `lastSfx={};EF.pengar=G.money+100;sfx('money')`)).top;
    // en fast låt (dagens), så att jämförelsen inte beror på vilken låt slumpen väljer
    await p.evaluate(() => { AU.music = true; music(true); if (MUSIK_FILER.dag) musSpela('dag'); });
    nivå.musik = (await mät(8000)).top;
    const lat = await p.evaluate(() => MUS.namn);
    if (!lat) fel.push('ingen låt startar'); else console.log('Låt: ' + lat);
    // slinga vid en stor händelse och tillbaka
    const sl = await p.evaluate(async () => { musSlinga('bebis', 3); await new Promise(r => setTimeout(r, 1500)); const a = !!MUS_SL.nod; await new Promise(r => setTimeout(r, 3000)); return [a, !!MUS_SL.nod]; });
    if (!sl[0] || sl[1]) fel.push(`slingan: ${sl.join(' → ')}`);
    console.log('Toppnivå efter limitern (dBFS): ' + Object.entries(nivå).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
    for (const [k, v] of Object.entries(nivå)) if (v > -1) fel.push(`${k} når ${v.toFixed(1)} dBFS (gräns -1)`);
    const eff = Math.max(nivå.money, nivå.fail, nivå.wish); if (eff < nivå.musik) fel.push(`effekterna (${eff.toFixed(1)}) ligger under musiken (${nivå.musik.toFixed(1)})`);
    // nedtoning: musiken sänks vid ett viktigt ljud
    const dk = await p.evaluate(async () => { duck(-5, .5); await new Promise(r => setTimeout(r, 400)); const a = MIX.duck.gain.value; await new Promise(r => setTimeout(r, 4500)); return [a, MIX.duck.gain.value]; });
    if (!(dk[0] < .75 && dk[1] > .93)) fel.push(`nedtoningen: ${dk.map(v => v.toFixed(2)).join(' → ')}`);
    // ljudnoder över tid: musik, miljö och effekter på högsta fart
    await p.evaluate(() => { AU.amb = true; setSpeed(3); window.__sp = setInterval(() => { for (const k of ['click', 'pop', 'money', 'place']) { lastSfx = {}; sfx(k); } }, 300); });
    const prov = [];
    for (let s = 0; s < SEK; s += 10) { await p.waitForTimeout(10000); prov.push(await p.evaluate(() => ({ live: __LJ.live, v: MIX.voices, a: MIX.ambVoices, dag: dayOf() }))); }
    await p.evaluate(() => clearInterval(window.__sp));
    console.log('Levande ljudkällor var 10:e s: ' + prov.map(x => x.live).join(' ') + ` (effekter högst ${Math.max(...prov.map(x => x.v))}, miljö högst ${Math.max(...prov.map(x => x.a))})`);
    const mitt = prov[Math.floor(prov.length / 2)].live, slut = prov[prov.length - 1].live;
    if (slut > mitt * 1.5 + 20) fel.push(`ljudkällorna växer: ${mitt} → ${slut}`);
    if (Math.max(...prov.map(x => x.v)) > 16) fel.push('fler än 16 effekter samtidigt');
    // appen göms och kommer tillbaka
    const vis = await p.evaluate(async () => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 300)); const a = ACX.state; delete document.hidden; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 300)); return [a, ACX.state]; });
    if (vis[0] !== 'suspended' || vis[1] !== 'running') fel.push(`göm/visa: ${vis.join(' → ')}`);
  }
  // över file:// (ingen fetch): kodljuden och kodmusiken tar över utan fel
  await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(600); await starta();
  const kod = await p.evaluate(async () => { QUIET = false; AU.music = true; ac(); for (const k of ['click', 'money', 'wish']) { lastSfx = {}; sfx(k); } music(true); await new Promise(r => setTimeout(r, 2500)); return !!MZ.timer; });
  if (!kod) fel.push('file://: kodmusiken startar inte');
  for (const e of errs) fel.push('konsolfel: ' + e);
  for (const v of varn) console.log('Varning: ' + v);
  console.log(fel.length ? 'FEL:\n  ' + fel.join('\n  ') : 'OK');
  await b.close(); srv.close(); process.exitCode = fel.length ? 1 : 0;
})();
