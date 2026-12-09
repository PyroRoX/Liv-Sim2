// Balanskörning: snabbspolar en familj i DAYS dagar och loggar händelser, pengar och humör.
// Kör: node tools/balans.js [dagar] [frö] [utfil.json]   (kräver playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const DAYS = +(process.argv[2] || 3), SEED = process.argv[3] || '1', OUT = process.argv[4] || require('path').join(require('os').tmpdir(), 'balans_' + SEED + '.json');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 800, height: 600 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  await p.evaluate((seed) => {
    localStorage.setItem('livsim2-help', '1'); closeModal();
    newGame({ sur: 'Bal', members: [newSimDraft('k', 'vuxen'), newSimDraft('m', 'vuxen'), newSimDraft('m', 'barn'), newSimDraft('k', 'barn')] }); closeModal();
    QUIET = true; setSpeed(0); G.set.evAuto = 'alltid'; G.set.fw = true;
    const [a, b2] = hh(); takeJob(a, 'kontor'); takeJob(b2, Object.keys(CAREERS)[seed % Object.keys(CAREERS).length === 0 ? 1 : seed % Object.keys(CAREERS).length]);
    const L = window.BAL = { ev: {}, toast: {}, news: [], days: [], fires: 0, cfires: 0, ice: 0, breakdowns: 0, wx: {}, rep: [], carBought: null, deaths: [], births: 0, statues: 0, errands: {}, bills: 0 };
    const inc = (o, k) => o[k] = (o[k] || 0) + 1;
    const w = (name, fn) => { const f = window[name]; if (typeof f !== 'function') return; window[name] = function () { try { fn.apply(this, arguments); } catch (e) { } return f.apply(this, arguments); }; };
    // eval i sidans globala scope så att funktionsbindningarna byts ut
    const wrap = (name, body) => (0, eval)(`{ const _o = ${name}; ${name} = function () { try { ${body} } catch (e) {} return _o.apply(this, arguments); }; }`);
    wrap('evFire', `inc2(BAL.ev, arguments[0]);`);
    wrap('toast', `inc2(BAL.toast, arguments[1] || '?'); BAL.tt = BAL.tt || {}; const k = arguments[1] || '?'; if (!BAL.tt[k] || BAL.tt[k].length < 4) (BAL.tt[k] = BAL.tt[k] || []).push(dayOf() + ':' + String(arguments[0]).slice(0, 90));`);
    wrap('news', `BAL.news.push(dayOf() + ':' + arguments[0] + ' ' + String(arguments[1]).slice(0, 60));`);
    wrap('fireStart', `BAL.fires++;`);
    wrap('breakdown', `BAL.breakdowns++;`);
    wrap('legacyDeath', `BAL.deaths.push(dayOf() + ':' + arguments[0].name + ':' + arguments[0].stage);`);
    wrap('legacyBirth', `BAL.births++;`);
    wrap('repAdd', `BAL.rep.push(dayOf() + ':' + arguments[0] + ':' + arguments[1]);`);
    window.inc2 = inc;
  }, +SEED);
  const t0 = Date.now();
  for (let d = 0; d < DAYS; d++) {
    const r = await p.evaluate(() => {
      const end = (Math.floor(G.t / 1440) + 1) * 1440, moods = [], start = G.money; let n = 0;
      while (G.t < end && !G.over) {
        simStep(.25); if ((++n & 3) === 0) tickCars(.25);
        if (n % 240 === 0) for (const s of hh()) if (s.state !== 'away') moods.push(s.mood);
        // enkel spelare: betala räkningar och köp billigaste bil när det finns råd med marginal
        if (n % 2400 === 0) { for (const s of hh()) if ((s.stage === 'ung' || s.stage === 'vuxen') && !s.job && !s.retired) takeJob(s, Object.keys(CAREERS)[s.id % Object.keys(CAREERS).length]); if (G.bills.length && typeof payBills === 'function') payBills(); const F = G.ford; if (F && !F.car && typeof buyCar === 'function' && G.money > CAR_MODELS[0].pr + 8000) { buyCar(CAR_MODELS[0].m); BAL.carBought = dayOf(); } }
        if (G.ford && G.ford.ice && G.ford.ice.here && !G.ford.ice.cnt) { G.ford.ice.cnt = 1; BAL.ice++; }
        if (G.ford && G.ford.cfire && G.ford.cfire.told && !G.ford.cfire.cnt) { G.ford.cfire.cnt = 1; BAL.cfires++; }
      }
      const S = G.spar || {}, N = G.nat || { plan: [] };
      for (const pl of N.plan) BAL.wx[pl.k] = (BAL.wx[pl.k] || 0) + (pl.cnt ? 0 : (pl.cnt = 1));
      const fam = hh().map(s => `${s.name}:${s.stage}${s.job ? '/' + s.job.c + s.job.lvl : ''}`).join(' ');
      const day = { d: dayOf(), money: Math.round(G.money), delta: Math.round(G.money - start), mood: moods.length ? Math.round(moods.reduce((a, b) => a + b, 0) / moods.length) : null, rep: Math.round(S.rep || 0), wx: G.weather, fam, car: G.ford && G.ford.car ? `${G.ford.car.m} c${Math.round(G.ford.car.cond)} d${Math.round(G.ford.car.dirt)}` : '-', bills: G.bills.length, over: !!G.over };
      BAL.days.push(day); return day;
    });
    console.log(JSON.stringify(r), ((Date.now() - t0) / 1000).toFixed(0) + 's');
    if (r.over) break;
  }
  const res = await p.evaluate(() => { BAL.statues = (G.spar && G.spar.statues.length) || 0; BAL.trees = G.spar ? G.spar.trees.length : 0; BAL.marks = G.spar ? G.spar.marks.length : 0; BAL.arch = G.spar ? G.spar.arch.length : 0; BAL.mem = (G.mem || []).length; return BAL; });
  res.errs = errs; fs.writeFileSync(OUT, JSON.stringify(res));
  console.log('KLAR', errs.slice(0, 5)); await b.close();
})();
