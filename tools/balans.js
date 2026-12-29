// Balanskörning: snabbspolar en familj i ett antal dagar med fri vilja och slumpade val i alla händelser, och mäter
// pengar, humör, jobb, sjukdom, händelser och aviseringar. Slumpen har ett frö, så att samma frö ger samma körning
// före och efter en ändring (så länge koden drar slumptal i samma ordning).
//
// Kör:  node tools/balans.js [dagar=60] [frö=1] [typ=barn] [stil=spar] [utfil.json]
//       node tools/balans.js [dagar] [frö] alla [stil]     – alla sex familjetyperna, tre åt gången, och en samlad tabell
// Typer: ensam (en vuxen), par (två vuxna), barn (två vuxna och två barn), pension (två äldre), fattig (en vuxen och ett barn, 1 500 kr),
//        djur (en vuxen och ett barn med hund, katt, matskål och djurbädd). Raden "husdjur" visar djurens humör, svält och hur ofta de tröstat
// Stil:  spar (betalar räkningar, köper billigaste bilen med god marginal) eller slos (köper möbler och dyrare bil så fort det går)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os');
const DAYS = +(process.argv[2] || 60), SEED = +(process.argv[3] || 1), TYP = process.argv[4] || 'barn', STIL = process.argv[5] || 'spar';
const FW = process.env.FW || 'full';   // fri vilja: full, behov eller av (FW=behov node tools/balans.js ...)
const OUT = process.argv[6] || path.join(os.tmpdir(), `balans_${TYP}_${STIL}_${SEED}_${FW}.json`);
const TYPER = ['ensam', 'par', 'barn', 'pension', 'fattig', 'djur'];
// målvärden (från uppdraget): skrivs ut bredvid resultatet
const MAL = { humor: '55–65', niva5: '≥ dag 60', sjuk: '≤ 2 per person', val: '1–2/dag', avis: '≤ 10/dag', upprepning: '0 (utom vardagliga)' };

// ---- alla typerna: kör barnprocesser, högst tre åt gången ------------------------------------------------------
if (TYP === 'alla') {
  const { spawn } = require('child_process');
  const kö = TYPER.slice(), res = {};
  const kör = t => new Promise(ok => {
    const ut = path.join(os.tmpdir(), `balans_${t}_${STIL}_${SEED}_${FW}.json`); fs.rmSync(ut, { force: true });   // annars kan en gammal fil dölja en krasch
    const pr = spawn(process.execPath, [__filename, DAYS, SEED, t, STIL, ut], { stdio: ['ignore', 'pipe', 'inherit'] });
    let sist = ''; pr.stdout.on('data', d => { sist = String(d).trim().split('\n').pop(); });
    pr.on('close', () => { try { res[t] = JSON.parse(fs.readFileSync(ut, 'utf8')).sum; } catch (e) { res[t] = { fel: 'ingen fil: ' + sist }; } ok(); });
  });
  (async () => {
    const t0 = Date.now(); await Promise.all([0, 1, 2].map(async () => { while (kö.length) await kör(kö.shift()); }));
    tabell(TYPER.map(t => [t, res[t]]));
    console.log(`(${DAYS} dagar, frö ${SEED}, ${STIL}, fri vilja ${FW}, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  })();
  return;
}

function tabell(rader) {
  const kol = [['typ', r => r[0]], ['kr start→slut (lägst)', r => `${r[1].kr0}→${r[1].kr} (${r[1].krMin})`], ['humör snitt (dag min–max)', r => `${r[1].humor} (${r[1].humorMin}–${r[1].humorMax})`],
    ['jobbnivå (nivå 5 dag)', r => `${r[1].niva} (${r[1].niva5 ?? '–'})`], ['sjuk/person', r => r[1].sjuk], ['val/dag (själv, nej)', r => `${r[1].valDag} (${r[1].sjalvDag}, ${r[1].nejDag})`], ['händelser/dag', r => r[1].evDag],
    ['avis/dag', r => r[1].avisDag], ['notiser/dag', r => r[1].toastDag], ['upprepn. <7 d', r => r[1].upp], ['lyckopoäng/person/dag (önskn.)', r => r[1].lp ? `${r[1].lp.dag} (${r[1].lp.onskDag} st, ${r[1].lp.onskLp} p)` : '–'], ['fel', r => r[1].fel || 0]];
  const rows = rader.map(r => r[1] && !r[1].fel?.length ? kol.map(([, f]) => String(f(r))) : [r[0], 'FEL: ' + JSON.stringify(r[1] && r[1].fel).slice(0, 80)]);
  const w = kol.map((k, i) => Math.max(k[0].length, ...rows.map(r => (r[i] || '').length)));
  const line = r => r.map((c, i) => (c || '').padEnd(w[i])).join(' | ');
  console.log(line(kol.map(k => k[0]))); console.log(w.map(n => '-'.repeat(n)).join('-|-')); rows.forEach(r => console.log(line(r)));
  console.log(line(['mål', '', MAL.humor, MAL.niva5, MAL.sjuk, MAL.val, '', MAL.avis, '', MAL.upprepning, '', '0']));
  for (const [t, s] of rader) if (s && s.lp && s.lp.topp) console.log(`${t}: önskningar ${s.lp.topp}`);
  for (const [t, s] of rader) if (s && s.djur) console.log(`${t}: husdjur ${s.djur}`);
  for (const [t, s] of rader) if (s && s.topp) console.log(`${t}: vanligast ${s.topp}${s.uppLista ? ' · upprepade: ' + s.uppLista : ''}`);
  if (process.env.DIAG) for (const [t, s] of rader) if (s && s.diag) console.log(`${t}: ${s.diag}`);
}

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 800, height: 600 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('sw.js')) errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const info = await p.evaluate(([seed, typ, stil, fw]) => {
    // slumpgenerator med frö (mulberry32): samma frö ger samma körning
    let a = (seed * 2654435761) >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    localStorage.setItem('livsim2-help', '1'); closeModal();
    const M = { ensam: [['k', 'vuxen']], par: [['k', 'vuxen'], ['m', 'vuxen']], barn: [['k', 'vuxen'], ['m', 'vuxen'], ['m', 'barn'], ['k', 'barn']], pension: [['k', 'aldre'], ['m', 'aldre']], fattig: [['k', 'vuxen'], ['m', 'barn']], djur: [['k', 'vuxen'], ['m', 'barn']] }[typ];
    newGame({ sur: 'Bal', members: M.map(([g, st]) => newSimDraft(g, st)) }); closeModal();
    if (typ === 'fattig') G.money = 1500;
    if (typ === 'djur') {
      for (const k of ['hund', 'katt']) adoptPet(newPet({ kind: k, stage: 'vuxen', name: k === 'hund' ? 'Rex' : 'Misse' }));
      for (const f of [D => D.bowl, D => D.petbed]) { const t = Object.keys(OBJ).filter(t => f(OBJ[t])).sort((a, b) => OBJ[a].pr - OBJ[b].pr)[0]; ute: for (let y = 1; y < LOT_H; y++) for (let x = 1; x < W; x++) if (roomAt(x, y) > 0 && canPlace(t, x, y, 0).ok) { const o = addObj(t, x, y, 0); if (blocksOthers(o) || doorBlocked()) { removeObj(o); continue; } if (OBJ[t].bowl) o.food = OBJ[t].bowl; break ute; } }
      rebuildWorld();
    }
    QUIET = true; setSpeed(0); G.set.evAuto = 'alltid'; G.set.fw = fw !== 'av'; G.set.fwl = fw === 'behov' ? 'behov' : 'full';
    const C = Object.keys(CAREERS); hh().filter(s => s.stage === 'vuxen' || s.stage === 'ung').forEach((s, i) => takeJob(s, typ === 'fattig' ? 'kock' : C[(seed + i) % C.length]));
    const L = window.BAL = { ev: {}, evDag: {}, sista: {}, upp: {}, val: 0, avis: 0, toast: 0, sjuk: {}, days: [], kop: 0, kopKr: 0, kr0: Math.round(G.money), niva5: null };
    const wrap = (name, body) => (0, eval)(`{ const _o = ${name}; ${name} = function () { try { ${body} } catch (e) {} return _o.apply(this, arguments); }; }`);
    { const _f = evFire; evFire = function (id) { const r = _f.apply(this, arguments); try { if (r) { const d = dayOf(); BAL.ev[id] = (BAL.ev[id] || 0) + 1; if (r === 'kort') { if (BAL.sista[id] != null && d - BAL.sista[id] < 7) BAL.upp[id] = (BAL.upp[id] || 0) + 1; BAL.sista[id] = d; }   // upprepning: kort som spelaren ser
      const E = EVENTS[id]; if (r === 'kort' && E && E.opts && E.opts.length > 1) BAL.val++; if (r === 'sjalv') BAL.sjalv = (BAL.sjalv || 0) + 1; } else BAL.nej = (BAL.nej || 0) + 1; } catch (e) {} return r; }; }   // r: kort, sjalv eller false (dirigent.js)
    wrap('notify', `BAL.avis++; const k = String(arguments[0]).replace(/[A-ZÅÄÖ][a-zåäö]+/g, 'X').replace(/[0-9 ]+/g, ' ').slice(0, 40); BAL.avisK = BAL.avisK || {}; BAL.avisK[k] = (BAL.avisK[k] || 0) + 1;`);
    // lyckopoäng från önskningar, per önskan (resten kommer från livsmålens steg)
    wrap('toast', `const w = /önskan uppfylld – (.+) \\(\\+(\\d+)/.exec(String(arguments[0])); if (w) { const O = BAL.onsk = BAL.onsk || {}; (O[w[1]] = O[w[1]] || [0, 0])[0]++; O[w[1]][1] += +w[2]; }`);
    if (typeof djurTrostKlar === 'function') wrap('djurTrostKlar', 'BAL.djurtrost = (BAL.djurtrost || 0) + 1;');
    wrap('toast', `if (/^Grannen gav .+ mat/.test(String(arguments[0]))) BAL.svalt = (BAL.svalt || 0) + 1; BAL.toast++; const k = String(arguments[0]).replace(/[A-ZÅÄÖ][a-zåäöé]+/g, 'X').replace(/[0-9 ]+/g, ' ').slice(0, 34); BAL.toastK = BAL.toastK || {}; BAL.toastK[k] = (BAL.toastK[k] || 0) + 1;`);
    { const _c = catchIll; catchIll = function (s) { const r = _c.apply(this, arguments); if (r !== false && s && s.ill) BAL.sjuk[s.id] = (BAL.sjuk[s.id] || 0) + 1; return r; }; }
    return { fam: hh().map(s => s.name + ':' + s.stage + (s.job ? '/' + s.job.c : '')).join(' '), kr: G.money };
  }, [SEED, TYP, STIL, FW]);
  console.log(TYP, STIL, 'frö', SEED, 'fri vilja ' + FW, info.fam);

  const t0 = Date.now();
  for (let d = 0; d < DAYS; d++) {
    const r = await p.evaluate((stil) => {
      const end = (Math.floor(G.t / 1440) + 1) * 1440, moods = []; let n = 0;
      while (G.t < end && !G.over) {
        simStep(.25); if ((++n & 3) === 0) tickCars(.25);
        if (n % 240 === 0) for (const q of G.pets || []) { const P = BAL.djur = BAL.djur || {}, A = P[q.name] = P[q.name] || [0, 0]; A[0] += petMood(q); A[1]++; }
        if (n % 240 === 0) for (const s of hh()) if (s.state !== 'away') { moods.push(s.mood);
          // diagnos: stämningarnas och behovens bidrag till humöret, summerat per timme
          const D = BAL.diag || (BAL.diag = { n: 0, ml: {}, need: {} }); D.n++;
          for (const m of s.moodlets) { const M = MOODLETS[m.k]; if (M) D.ml[m.k] = (D.ml[m.k] || 0) + M.v; }
          for (const [k] of NEEDS) D.need[k] = (D.need[k] || 0) + s.needs[k];
          const ms = moodletSum(s); D.ms = (D.ms || 0) + ms; D.nd = (D.nd || 0) + (s.mood - ms); D.st = D.st || {}; D.st[s.stage] = D.st[s.stage] || [0, 0, 0, 0, 0, 0]; const A = D.st[s.stage]; A[0] += s.mood; A[1]++; A[2] += s.health ?? 0; A[3] += s.needs.hunger; A[4] += s.needs.energi; A[5] += ms; }
        if (n % 240 === 0) {
          for (const s of hh()) if (s.stage !== 'bebis') { const L = BAL.lp = BAL.lp || { s: {}, tot: 0, h: 0 }, v = L.s[s.id]; L.h++; if (v != null && s.lp > v) L.tot += s.lp - v; L.s[s.id] = s.lp; }
          // en enkel spelare (varje speltimme): jobb åt vuxna utan jobb, betala räkningar, och köp enligt stilen
          for (const s of hh()) if ((s.stage === 'ung' || s.stage === 'vuxen') && !s.job && !s.retired) takeJob(s, Object.keys(CAREERS)[s.id % Object.keys(CAREERS).length]);
          if (G.bills.length && G.money > G.bills.reduce((a, b) => a + b.amt, 0)) payBills();
          const F = G.ford;
          if (stil === 'spar') { if (F && !F.car && typeof buyCar === 'function' && G.money > CAR_MODELS[0].pr + 8000) buyCar(CAR_MODELS[0].m); }
          else {
            if (F && !F.car && typeof buyCar === 'function') { const m = CAR_MODELS.filter(c => c.pr * 1.2 < G.money).sort((a, b) => b.pr - a.pr)[0]; if (m) buyCar(m.m); }
            // en möbel om dagen kl 18 för upp till en tredjedel av pengarna, där den får plats i huset
            if (hourOf() >= 18 && BAL.kopDag !== dayOf() && G.money > 1500) { BAL.kopDag = dayOf();
              const val = Object.entries(OBJ).filter(([, D]) => !D.nobuy && D.pr >= 150 && D.pr <= G.money / 3);
              for (let f = 0; f < 6 && val.length; f++) {
                const [t, D] = val[Math.floor(Math.random() * val.length)]; let ok = false;
                for (let i = 0; i < 80 && !ok; i++) { const x = 1 + Math.floor(Math.random() * (W - 2)), y = 1 + Math.floor(Math.random() * (LOT_H - 2)); if (roomAt(x + .5, y + .5) > 0 && canPlace(t, x, y, 0).ok) { const o = addObj(t, x, y, 0); rebuildWorld(); if (blocksOthers(o) || nbUnreachable().length) { G.objs.splice(G.objs.indexOf(o), 1); rebuildWorld(); continue; } spend(D.pr, false); BAL.kop++; BAL.kopKr += D.pr; ok = true; } }   // som en spelare: inget som stänger in något
                if (ok) break;
              }
            }
          }
        }
      }
      const vuxna = hh().filter(s => s.job);
      const niva = vuxna.length ? Math.max(...vuxna.map(s => s.job.lvl)) : 0; if (niva >= 5 && BAL.niva5 == null) BAL.niva5 = dayOf();
      const day = { d: dayOf(), kr: Math.round(G.money), humor: moods.length ? Math.round(moods.reduce((a, b) => a + b, 0) / moods.length) : null, niva, over: !!G.over, fam: hh().length };
      BAL.days.push(day); return day;
    }, STIL).catch(e => { errs.unshift(`dag ${d}: ${String(e.message || e).split('\n').slice(0, 3).join(' ')}`); return null; });
    if (!r) break;   // spelet kraschade: visa felet i tabellen
    if (d % 10 === 9 || r.over) console.log(JSON.stringify(r), ((Date.now() - t0) / 1000).toFixed(0) + 's');
    if (r.over) break;
  }
  const res = await p.evaluate(() => {
    const B = BAL, D = B.days, n = Math.max(1, D.length), hum = D.map(d => d.humor).filter(v => v != null);
    const per = hh().length || 1, sjuk = Object.values(B.sjuk);
    // vardagliga händelser räknas inte som upprepning (utan val)
    const uppL = Object.entries(B.upp).filter(([id]) => (EVENTS[id] && EVENTS[id].opts && EVENTS[id].opts.length > 1)).sort((a, b) => b[1] - a[1]);
    B.sum = {
      kr0: B.kr0, kr: D.length ? D.at(-1).kr : B.kr0, krMin: Math.min(...D.map(d => d.kr)),
      humor: hum.length ? Math.round(hum.reduce((a, b) => a + b, 0) / hum.length) : '–', humorMin: hum.length ? Math.min(...hum) : '–', humorMax: hum.length ? Math.max(...hum) : '–',
      niva: D.length ? D.at(-1).niva : 0, niva5: B.niva5, sjuk: (sjuk.reduce((a, b) => a + b, 0) / per).toFixed(1) + ' (max ' + Math.max(0, ...sjuk) + ')',
      lp: B.lp ? (() => { const pd = B.lp.h / 24, O = Object.values(B.onsk || {}); return { dag: Math.round(B.lp.tot / pd), onskDag: +(O.reduce((a, x) => a + x[0], 0) / pd).toFixed(2), onskLp: Math.round(O.reduce((a, x) => a + x[1], 0) / pd), topp: Object.entries(B.onsk || {}).sort((a, b) => b[1][1] - a[1][1]).slice(0, 6).map(([k, x]) => `${k} ${x[0]} st ${x[1]} p`).join(', ') }; })() : null,
      valDag: (B.val / n).toFixed(1), sjalvDag: ((B.sjalv || 0) / n).toFixed(1), nejDag: ((B.nej || 0) / n).toFixed(1), evDag: (Object.values(B.ev).reduce((a, b) => a + b, 0) / n).toFixed(1), avisDag: (B.avis / n).toFixed(1), toastDag: (B.toast / n).toFixed(1),
      upp: uppL.reduce((a, [, v]) => a + v, 0), uppLista: uppL.slice(0, 5).map(([k, v]) => k + ' ' + v).join(', '),
      topp: Object.entries(B.ev).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v).join(', '), djur: B.djur ? `humör ${Object.entries(B.djur).map(([k, a]) => k + ' ' + Math.round(a[0] / a[1])).join(', ')} · kvar ${(G.pets || []).length} · grannen matade ${B.svalt || 0} · tröstade ${B.djurtrost || 0}` : null, kop: B.kop + ' köp för ' + B.kopKr + ' kr', fam: hh().length,
      diag: B.diag ? `notiser: ${Object.entries(B.toastK || {}).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => k.trim() + ' ' + v).join(' | ')}\n  aviseringar: ${Object.entries(B.avisK || {}).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k.trim() + ' ' + v).join(' | ')}\n  humör = behov ${(B.diag.nd / B.diag.n).toFixed(1)} + stämningar ${(B.diag.ms / B.diag.n).toFixed(1)} · per fas ${Object.entries(B.diag.st).map(([k, v]) => `${k} ${Math.round(v[0] / v[1])} (hälsa ${Math.round(v[2] / v[1])}, hunger ${Math.round(v[3] / v[1])}, energi ${Math.round(v[4] / v[1])}, stämn. ${Math.round(v[5] / v[1])})`).join(', ')}\n  ` + 'behov ' + Object.entries(B.diag.need).map(([k, v]) => k + ' ' + Math.round(v / B.diag.n)).join(', ') + '\n  stämningar (snittbidrag/timme): ' + Object.entries(B.diag.ml).map(([k, v]) => [k, v / B.diag.n]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 14).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ') : ''
    };
    return B;
  });
  res.errs = errs; res.sum.fel = errs.length ? errs.slice(0, 3) : 0; fs.writeFileSync(OUT, JSON.stringify(res));
  tabell([[TYP + '/' + STIL, res.sum]]); console.log('köp: ' + res.sum.kop, errs.length ? '\nFEL: ' + errs.slice(0, 3).join('\n') : '');
  await b.close();
})();
