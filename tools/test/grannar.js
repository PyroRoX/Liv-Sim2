// Grannarna och bakgrundsvärlden över tid: kör N speldagar utan grafik (som stad.js) och mäter befolkningen
// (födda, döda, in- och utflyttade, åldrar), par, vänskaper och ovänskaper mellan grannar, jobb, och vad som
// händer i grannarnas logg (sorter och upprepningar inom 14 dagar).
// Kör: node tools/test/grannar.js [dagar=120] [frö=1]
const { starta } = require('./spel');
(async () => {
  const dagar = +process.argv[2] || 120, fro = +process.argv[3] || 1, S = await starta(), p = S.p, t0 = Date.now();
  const r = await p.evaluate(([dagar, fro]) => {
    let a = (fro * 2654435761) >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    G.speed = 0; QUIET = true;
    const npcIds = () => new Set(G.npcs.filter(n => !n.hyr).map(n => n.id));
    const info = {}; for (const n of G.npcs) info[n.id] = { st: n.stage, age: ageY(n) };
    let prev = npcIds(); const M = { fodd: 0, dod: [], in: 0, ut: 0, perioder: [] }, logSeen = new Set(), logK = {}, logTxt = {}, upp = {};
    const norm = s => String(s).replace(/[A-ZÅÄÖ][a-zåäöé]+/g, 'X').replace(/\d+/g, 'N');
    for (let d = 0; d < dagar; d++) {
      const d0 = dayOf();
      for (let h = 0; h < 24; h++) { G.t = d0 * 1440 + h * 60; try { nlTick(); } catch (e) { console.error('nlTick', e.message); } }
      G.t = (d0 + 1) * 1440;
      try { newDay(); } catch (e) { console.error('newDay', e.message); }
      try { nlDecay(); } catch (e) { } for (const f of ['nlChainDay', 'nlWorldDay', 'nlMemFade']) try { if (typeof window[f] === 'function') window[f](); } catch (e) { console.error(f, e.message); }
      G.ev.q = []; if (typeof closeModal === 'function') closeModal();
      // befolkningen
      const nu = npcIds();
      for (const id of nu) if (!prev.has(id)) { const n = npcById(id); if (n.stage === 'bebis') M.fodd++; else M.in++; info[id] = { st: n.stage, age: ageY(n) }; }
      for (const id of prev) if (!nu.has(id)) { const I = info[id] || {}; if (I.age >= 75) M.dod.push(I.age); else M.ut++; }
      for (const n of G.npcs) if (info[n.id]) info[n.id].age = ageY(n);
      prev = nu;
      // loggen
      for (const e of nl().log) { const key = e.t + e.txt; if (logSeen.has(key)) continue; logSeen.add(key);
        const k = e.k || e.e || '?'; logK[k] = (logK[k] || 0) + 1;
        const nt = norm(e.txt); if (logTxt[nt] != null && e.t - logTxt[nt] < 14 * 1440) upp[nt] = (upp[nt] || 0) + 1; logTxt[nt] = e.t; }
      if ((d + 1) % 20 === 0) {
        const N = G.npcs.filter(n => !n.hyr), st = {}; for (const n of N) st[n.stage] = (st[n.stage] || 0) + 1;
        let van = 0, ovan = 0, par = 0;
        for (const k in G.rels) { const ids = k.split('|').map(Number); if (!ids.every(id => npcById(id))) continue; const R = G.rels[k]; if (R.f >= 30) van++; if (R.f <= -25) ovan++; if (R.st === 'gift' || R.st === 'sambo' || R.st === 'partner' || R.st === 'dejt') par++; }
        const vux = N.filter(n => stageIdx(n) >= 3 && n.stage !== 'aldre'), utanJobb = vux.filter(n => !n.wk || n.wk.ret).length;
        const mood = N.filter(n => n.mood != null);
        M.perioder.push({ dag: d + 1, bef: N.length, faser: st, hushall: typeof households === 'function' ? households().length : '?', van, ovan, par, utanJobb: utanJobb + '/' + vux.length,
          humor: mood.length ? Math.round(mood.reduce((s, n) => s + n.mood, 0) / mood.length) : '–',
          nb: (() => { const H = N.filter(n => n.nb).map(n => n.nb.humor), E = N.filter(n => n.nb).map(n => n.nb.ekonomi), m = v => Math.round(v.reduce((a, b) => a + b, 0) / v.length);
            return `humor ${m(H)} (${Math.round(Math.min(...H))}–${Math.round(Math.max(...H))}, under 35: ${H.filter(v => v < 35).length}), ekonomi ${m(E)}, nedstämda ${N.filter(n => nlHas(n, 'nedstamd')).length}`; })() });
      }
    }
    const lo = M.dod.length ? Math.min(...M.dod) : 0;
    return { ...M, dod: M.dod.length + (M.dod.length ? ` (${lo}–${Math.max(...M.dod)} år)` : ''), logK, upp: Object.entries(upp).sort((a, b) => b[1] - a[1]).slice(0, 12) };
  }, [dagar, fro]);
  console.log(`${dagar} dagar, frö ${fro} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  console.log('dag | bef | faser | hushåll | vänner | ovänner | par | vuxna utan jobb | humör | bakgrund');
  for (const q of r.perioder) console.log(`${q.dag} | ${q.bef} | ${Object.entries(q.faser).map(([k, v]) => k + ' ' + v).join(', ')} | ${q.hushall} | ${q.van} | ${q.ovan} | ${q.par} | ${q.utanJobb} | ${q.humor} | ${q.nb}`);
  console.log(`födda ${r.fodd}, döda ${r.dod}, inflyttade ${r.in}, utflyttade ${r.ut}`);
  console.log('logg: ' + Object.entries(r.logK).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', '));
  console.log('upprepat inom 14 dagar:'); for (const [t, v] of r.upp) console.log(`  ${v}× ${t.slice(0, 90)}`);
  await S.klar();
})();
