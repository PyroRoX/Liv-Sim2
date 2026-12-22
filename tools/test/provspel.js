// Provspelar en spelvecka i mobilvy (390×844, touch): familjen lever med fri vilja, händelser och rutor dyker upp
// som för en spelare och besvaras med ett slumpat val. Loggar behov, pengar, humör, rutor, notiser och fel per dag
// och tar två bilder per dag (kl 13 och 21) i ett rutnät.
// Kör: node tools/test/provspel.js [dagar=7] [frö]
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), UT = path.join(__dirname, 'ut');
const DAGAR = +(process.argv[2] || 7), FRO = +(process.argv[3] || 1);

(async () => {
  fs.mkdirSync(UT, { recursive: true });
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  await p.goto('file://' + path.join(ROOT, 'index.html')); await p.waitForTimeout(600);
  await p.evaluate(fro => {
    document.getElementById('intro')?.remove(); localStorage.setItem('livsim2-help', '1'); closeModal();
    // samma slump varje körning (frö), så att ett fel går att återskapa
    let x = fro * 2654435761 >>> 0; Math.random = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
    newGame({ sur: 'K', members: [newSimDraft('m', 'vuxen'), newSimDraft('f', 'vuxen'), newSimDraft('f', 'barn')] }); closeModal();
    G.set.fw = true; setSpeed(1);
    // spelaren skaffar jobb åt de vuxna första dagen
    const vuxna = hh().filter(isAdult); takeJob(vuxna[0], 'kontor'); takeJob(vuxna[1], 'kock');
    const L = window.__pl = { toast: {}, notify: [], rutor: [], val: [], hand: {}, start: G.money };
    const _t = toast; toast = function (m) { const k = String(m).replace(/[0-9]+/g, '#').slice(0, 70); L.toast[k] = (L.toast[k] || 0) + 1; return _t.apply(this, arguments); };
    const _n = notify; notify = function (m) { L.notify.push(dateStr() + ' ' + m); return _n.apply(this, arguments); };
  }, FRO);
  await p.waitForTimeout(500);

  // en timme speltid: minut för minut, sedan besvaras det som visas (ruta eller telefon)
  const timme = () => p.evaluate(() => {
    const L = window.__pl;
    for (let i = 0; i < 60; i++) {
      simStep(1);
      for (const s of hh()) if (s.cur && s.cur !== s.__c) { s.__c = s.cur; const k = s.cur.n || s.cur.it || '?'; L.hand[k] = (L.hand[k] || 0) + 1; }
      if (i % 15 === 0) evPump();
      const m = document.getElementById('modal');
      if (m && !m.hidden) {
        const h = (m.querySelector('h2,h3') || {}).textContent || '(ingen rubrik)';
        const btns = [...m.querySelectorAll('button')].filter(x => x.offsetParent && !x.disabled);
        const val = btns.filter(x => !/^(Stäng|✕|Avbryt|Senare)$/i.test(x.textContent.trim()));
        const v = (val.length ? val : btns)[Math.floor(Math.random() * (val.length ? val.length : btns.length))];
        L.rutor.push(dateStr() + ' ' + h.trim().slice(0, 50) + ' → ' + (v ? v.textContent.trim().slice(0, 30) : '(ingen knapp)'));
        if (v) v.click(); if (!m.hidden && L.rutor.length && /→ \(ingen knapp\)$/.test(L.rutor.at(-1))) closeModal();
        if (!m.hidden) { const again = L.rutor.filter(r => r.endsWith(h.trim().slice(0, 50))).length; if (again > 3) closeModal(); }
      }
      if (typeof TEL !== 'undefined' && TEL.open) telClose();
      if (G.over) return 'over';
    }
    return null;
  });
  const status = () => p.evaluate(() => ({
    dag: dateStr(), kl: Math.floor(hourOf()), kr: Math.round(G.money),
    fam: hh().map(s => ({ n: s.name, st: s.stage, borta: s.state === 'away', humor: s.mood, stam: Math.round(moodletSum(s)), behov: Math.round(s.mood - moodletSum(s)), neg: s.moodlets.map(m => MOODLETS[m.k]).filter(M => M && M.v < 0).map(M => M.n), pos: s.moodlets.map(m => MOODLETS[m.k]).filter(M => M && M.v > 0).map(M => M.n), lagst: Object.entries(s.needs).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([k, v]) => k + ' ' + Math.round(v)).join(', '), jobb: s.job ? CAREERS[s.job.c].t[s.job.lvl] + ' ' + Math.round(s.job.perf) : '' })),
  }));

  const bilder = [], dagar = [];
  let min = {}; // lägsta behov per figur och dag
  const hum = {}, dygn = {}, negN = {}, posN = {}, etik = {}; // humör varje timme, stämningar som räknas varje timme
  for (let d = 0; d < DAGAR; d++) {
    min = {};
    for (let h = 0; h < 24; h++) {
      if (await timme() === 'over') { console.log('Spelet tog slut'); d = DAGAR; break; }
      const st = await status();
      for (const f of st.fam) { (hum[f.n] = hum[f.n] || []).push(f.humor); (dygn[f.n] = dygn[f.n] || []).push(f.humor); for (const n of f.neg) negN[n] = (negN[n] || 0) + 1; for (const n of f.pos) posN[n] = (posN[n] || 0) + 1;
        const lb = f.humor > 60 ? 'Strålande' : f.humor > 25 ? 'Glad' : f.humor > -10 ? 'Okej' : f.humor > -45 ? 'Missnöjd' : 'Eländig'; etik[lb] = (etik[lb] || 0) + 1; }
      for (const f of st.fam) for (const part of f.lagst.split(', ')) { const [k, v] = part.split(' '); const key = f.n + ' ' + k; min[key] = Math.min(min[key] ?? 100, +v); }
      if (st.kl === 13 || st.kl === 21) {
        await p.evaluate(() => { closeModal(); if (UI.mode !== 'live') setMode('live'); if (typeof camHome === 'function') camHome(); });
        await p.waitForTimeout(500);
        bilder.push([st.dag + ' kl ' + st.kl, (await p.screenshot()).toString('base64')]);
      }
      if (st.kl === 23) { st.fam.forEach(f => { const a = dygn[f.n] || [0]; f.snitt = Math.round(a.reduce((x, y) => x + y, 0) / a.length); f.min = Math.min(...a); f.max = Math.max(...a); }); for (const k in dygn) dygn[k] = []; }
      if (st.kl === 23) dagar.push({ ...st, lagstaDygn: Object.entries(min).filter(([, v]) => v < 20).map(([k, v]) => k + ' ' + v).join(' | ') || '–' });
    }
  }
  const L = await p.evaluate(() => window.__pl);
  const fard = await p.evaluate(() => hh().map(s => `${s.name} (${s.stage}): ` + Object.entries(s.skills).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ') + (s.job ? ` · ${CAREERS[s.job.c].t[s.job.lvl]}` : '')));

  // rapport
  console.log('== Dag för dag (kl 23) ==');
  for (const d of dagar) {
    console.log(`${d.dag}: ${d.kr} kr`);
    for (const f of d.fam) console.log(`  ${f.n} (${f.st}${f.borta ? ', borta' : ''}): humör ${f.humor} (snitt ${f.snitt}, ${f.min}…${f.max}; behov ${f.behov}, stämningar ${f.stam}), lägst ${f.lagst}${f.jobb ? ', ' + f.jobb : ''}`);
    console.log(`  behov under 20 under dygnet: ${d.lagstaDygn}`);
  }
  const alla = Object.values(hum).flat(), tot = alla.length;
  console.log('\n== Humör (s.mood varje timme) ==\n' + Object.entries(hum).map(([n, a]) => `${n}: snitt ${Math.round(a.reduce((x, y) => x + y, 0) / a.length)}, ${Math.min(...a)}…${Math.max(...a)}`).join('\n'));
  console.log(['Strålande', 'Glad', 'Okej', 'Missnöjd', 'Eländig'].map(k => `${k} ${Math.round((etik[k] || 0) / tot * 100)} %`).join(' · '));
  console.log('Negativa stämningar (timmar): ' + Object.entries(negN).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('Positiva stämningar (timmar): ' + Object.entries(posN).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v}`).join(', '));
  console.log('\n== Färdigheter och jobb till sist ==\n' + fard.join('\n'));
  console.log(`\n== Pengar: ${L.start} → ${dagar.length ? dagar.at(-1).kr : '?'} kr ==`);
  console.log('\n== Rutor och val (' + L.rutor.length + ') ==\n' + L.rutor.join('\n'));
  console.log('\n== Larm (' + L.notify.length + ') ==\n' + L.notify.join('\n'));
  console.log('\n== Vanligaste notiserna ==\n' + Object.entries(L.toast).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => v + '× ' + k).join('\n'));
  console.log('\n== Vanligaste handlingarna ==\n' + Object.entries(L.hand).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => v + '× ' + k).join('\n'));

  const W = 390, kol = 4;
  const g = await b.newPage({ viewport: { width: kol * (W / 2 + 8), height: 400 } });
  await g.setContent(`<body style="margin:0;background:#222;font:12px sans-serif;color:#fff;display:flex;flex-wrap:wrap;gap:8px">${bilder.map(([n, d]) => `<figure style="margin:0;width:${W / 2}px"><img src="data:image/png;base64,${d}" style="width:100%;display:block"><figcaption>${n}</figcaption></figure>`).join('')}</body>`);
  const fil = path.join(UT, 'provspel.png'); await g.screenshot({ path: fil, fullPage: true }); console.log('\n' + fil);
  console.log(errs.length ? 'FEL: ' + [...new Set(errs)].slice(0, 10).join('\n') : 'Inga fel');
  await b.close(); process.exitCode = errs.length ? 1 : 0;
})();
