// Ritningstid för möbler: ställer ut möblerna i ett rutnät i hemmet och mäter 2D, byggläget och 3D,
// före (en commit) och efter (arbetskopian) i samma webbläsare, omväxlande i flera omgångar (median).
// Kör: node tools/test/mobperf.js [id,id,...|alla] [commit=HEAD] [omgångar=5]
const { starta, ROOT } = require('./spel'), path = require('path'), { execSync } = require('child_process');
const ARG = process.argv[2] || 'alla', REF = process.argv[3] || 'HEAD', N = +(process.argv[4] || 5);
async function forbered(root) {
  const S = await starta({ root, vp: { width: 1100, height: 800 } });
  await S.p.evaluate(async ARG => {
    const ids = ARG === 'alla' ? Object.keys(OBJ).filter(t => !OBJ[t].wall && OBJ[t].draw !== 'rug' && (OBJ[t].w || 1) <= 2 && (OBJ[t].d || 1) <= 2) : ARG.split(',');
    G.objs = G.objs.filter(o => OBJ[o.t].wall); let k = 0;
    // avståndet följer det största föremålet (vridna föremål byter bredd och djup), så att inga föremål överlappar
    const st = Math.max(2, ...ids.map(t => Math.ceil(Math.max(OBJ[t].w || 1, OBJ[t].d || 1))));
    for (let y = 0; y + st <= 12; y += st) for (let x = 0; x + st <= 18; x += st) { const t = ids[k++ % ids.length]; G.objs.push({ id: 5000 + k, t, x, y, r: k & 3, c: k % OBJ[t].cols.length, water: 100 }); }
    worldDirty = true; R.cam.z = 1.25;
    f3Load(); await new Promise(res => { const w = () => F3.ready || F3.failed ? res() : setTimeout(w, 100); w(); });
    window._tid = (fn, n) => { for (let i = 0; i < 3; i++) fn(); const t0 = performance.now(); for (let i = 0; i < n; i++) fn(); return (performance.now() - t0) / n; };
  }, ARG);
  return S;
}
const MAT = {
  d2: p => p.evaluate(() => { GFX.fp = false; fpSync(); setMode('live'); return _tid(() => render(1 / 60), 30); }),
  bygg: p => p.evaluate(() => { GFX.fp = false; fpSync(); setMode('build'); const t = _tid(() => render(1 / 60), 30); setMode('live'); return t; }),
  d3bygg: p => p.evaluate(() => { const t0 = performance.now(); for (const o of G.objs) { const D = OBJ[o.t], B = Builder3(o); try { (DRAW[D.draw] || DRAW.counter)(B, o, D, D.cols[o.c % D.cols.length]); } catch (e) { } } return (performance.now() - t0) / G.objs.length; }),
  d3: p => p.evaluate(() => { const s = selSim(); s.x = 8.5; s.y = 5.5; s.cur = null; GFX.fp = true; fpSync(); let i = 0; return _tid(() => { FPV.look = Math.sin(i++ / 6) * 1.5; FPV.lookT = R.time; f3Render(1 / 60); F3.R.getContext().finish(); }, 30); }),
};
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
(async () => {
  const wt = path.join(require('os').tmpdir(), 'livsim-perf');
  try { execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' }); } catch (e) { }
  execSync(`git worktree add --detach ${wt} ${REF}`, { cwd: ROOT, stdio: 'ignore' });
  const R = { A: {}, B: {} }; let SA, SB;
  try {
    SA = await forbered(wt); SB = await forbered();
    for (let r = 0; r < N; r++) for (const k of Object.keys(MAT)) for (const [n, S] of r % 2 ? [['B', SB], ['A', SA]] : [['A', SA], ['B', SB]]) (R[n][k] = R[n][k] || []).push(await MAT[k](S.p));
    await SA.klar(); await SB.klar();
  } finally { execSync(`git worktree remove --force ${wt}`, { cwd: ROOT, stdio: 'ignore' }); }
  const namn = { d2: '2D', bygg: 'Byggläget', d3bygg: '3D, bygga en möbel', d3: '3D-bildruta' };
  for (const k of Object.keys(MAT)) { const a = med(R.A[k]), b = med(R.B[k]); console.log(`${namn[k].padEnd(20)} ${a.toFixed(2)} → ${b.toFixed(2)} ms (${(b / a * 100 - 100).toFixed(0)} %)`); }
})();
