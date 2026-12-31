// Autogirot betalar räkningarna så fort pengarna finns, och strömmen följer elräkningen. Kör: node tools/test/autogiro.js
const { starta } = require('./spel');
(async () => {
  const S = await starta();
  const fel = await S.p.evaluate(() => {
    const fel = [], koll = (namn, ok, info) => { console.log((ok ? 'ok  ' : 'FEL ') + namn + (ok ? '' : ' ' + info)); if (!ok) fel.push(namn + ': ' + info); };
    RAK.wrongChance = 0; loop = () => {};   // bara testet flyttar klockan
    const REK = Object.keys(RAK.types).filter(k => !RAK.types[k].when || RAK.types[k].when(rakCtx()));
    // börjar en söndag kl. 20 utan räkningar
    const ny = (auto, pengar) => { let d = dayOf() + 1; while (weekday(d * 1440) !== 0) d++; G.t = d * 1440 + 20 * 60; G.bills = []; G.power = true; G.nat && (G.nat.out = 0); G.rak = null; const R = rak(); for (const k of auto) R.auto[k] = true; G.money = pengar; G.ev.q = []; };
    // går fram timme för timme. pengar(timmar) sätter kontot, annars rörs det bara av räkningarna
    const ga = (tim, varje) => { for (let i = 0; i < tim; i++) { G.t += 60; if (varje) varje(i); evHour(); G.ev.q = []; } };
    const kvar = () => G.bills.map(b => `${b.k}(${b.st || 'open'})`).join(' ') + (G.power ? '' : ' STRÖMMEN AV');
    const el = () => G.bills.find(b => b.k === 'el'), rent = () => !G.bills.length && G.power;

    ny(REK, 50000); let g0 = G.money; ga(24 * 5 - 12); koll('gott om pengar: inget dras före förfallodagen', G.bills.length === REK.length, kvar());
    ga(24 * 2, () => { G.money = Math.max(G.money, 40000); }); koll('gott om pengar: allt dras på förfallodagen', rent(), kvar());
    koll('ingen räkning är sen', G.rak.hist.length === REK.length && G.rak.hist.every(h => !h.late), JSON.stringify(G.rak.hist.map(h => [h.k, h.late])));

    ny(REK, 0); ga(24 * 14, i => { G.money = i < 24 * 5 - 5 ? 0 : Math.max(G.money, 50000); });   // tomt kl. 9 på fredagen, lön kl. 15
    koll('lönen kom efter kl. 9 på förfallodagen', G.power && !G.bills.some(b => b.due < dayOf()), kvar());
    koll('... och ingen avgift', !G.rak.hist.some(h => h.late), JSON.stringify(G.rak.hist.map(h => [h.k, h.amt, h.late])));

    ny([], 50000); ga(24 * 6 + 0); lanModal('rak'); let kn = document.querySelector('#mbox [data-ag="el"]'); kn.click(); closeModal();
    koll('autogiro slås på när elräkningen redan är sen', !el() && G.power, kvar());
    ny([], 50000); ga(24 * 9); G.rak.auto.el = true; koll('(strömmen är av utan autogiro)', !G.power, kvar()); ga(2);   // som i en gammal sparfil
    koll('gammal sparfil: sen elräkning, autogiro och pengar', !G.bills.some(b => b.k === 'el' && b.due < dayOf()) && G.power, kvar());

    ny(REK, 0); ga(24 * 4); G.money = Math.max(...G.bills.map(rakOwe)); ga(24); koll('ont om pengar: elen betalas först', !el(), kvar());
    ny([], 50000); ga(24 * 10); koll('utan autogiro betalas inget', G.bills.length >= REK.length, kvar()); koll('... och strömmen stängs av', !G.power, kvar());

    ny([], 50000); ga(24 * 10); { const b = el(); b.st = 'plan'; b.plan = { left: 200, per: 50, parts: 4 }; ga(24); koll('avbetalningsplan på elen ger strömmen tillbaka', G.power, kvar()); }
    ny(REK.filter(k => k !== 'hyra'), 50000); ga(24 * 7); koll('hyran utan autogiro ligger kvar, resten är betalt', G.bills.length === 1 && G.bills[0].k === 'hyra', kvar());

    // lånen dras på fredagen
    ny(REK, 50000); const L = lan(); L.loans = [{ id: 1, typ: 'privat', left: 5000, n: 20, term: 20, rate: 6, start: 5000, amt: 5000 }]; if (!LT.privat) L.loans[0].typ = Object.keys(LT).find(k => !['bo', 'tomt', 'bygg'].includes(k));
    { let d = dayOf() + 1; while (weekday(d * 1440) !== 5) d++; G.t = d * 1440 + 5; const v = L.loans[0].left; lanPayday(); koll('lånet dras på fredagen', L.miss === 0 && (!L.loans[0] || L.loans[0].left < v), JSON.stringify(L.loans)); L.loans = []; }
    // valet "Ta från sparkontot"
    const sum = () => G.bills.reduce((a, b) => a + rakOwe(b), 0);
    ny(REK, 0); eco().save = 50000; ga(24 * 6); koll('utan valet rörs inte sparkontot', G.bills.length === REK.length && eco().save >= 50000, kvar() + ' ' + eco().save);
    lanModal('rak'); document.querySelector('#rak-spar').click(); closeModal(); koll('valet betalar sena räkningar direkt', !G.bills.some(b => b.due < dayOf()) && G.money === 0 && eco().save < 50000, kvar() + ' ' + G.money);
    ny(REK, 300); G.rak.spar = true; eco().save = 50000; ga(24 * 4); { const s0 = sum(), sp0 = eco().save, m0 = G.money; ga(24 - 5); koll('bara det som saknas tas från sparkontot', !G.bills.length && G.money === 0 && sp0 - eco().save === s0 - m0, kvar() + ` ${s0} ${m0} ${sp0 - eco().save} ${G.money}`); }
    ny(REK, 5); G.rak.spar = true; eco().save = 1; ga(24 * 5); koll('räcker inte sparpengarna rörs de inte', eco().save === 1 && G.bills.length === REK.length, kvar() + ' ' + eco().save);
    ny([], 0); G.rak.spar = true; eco().save = 9000; L.miss = 0; L.loans = [{ id: 1, typ: Object.keys(LT).find(k => !['bo', 'tomt', 'bygg'].includes(k)), left: 5000, n: 20, term: 20, rate: 6, start: 5000, amt: 5000 }]; lanPayday(); koll('lånet kan också ta från sparkontot', L.miss === 0 && eco().save < 9000 && G.money === 0, L.miss + ' ' + eco().save + ' ' + G.money); L.loans = []; eco().save = 0;
    return fel;
  });
  console.log(fel.length ? 'Fel:\n  ' + fel.join('\n  ') : 'Autogirot OK');
  const n = await S.klar(); process.exitCode = fel.length || n ? 1 : 0;
})();
