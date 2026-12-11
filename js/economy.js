/* Liv_Sim 2 – ekonomi: bank med sparkonto, fond och lån, skraplotter, lönesamtal, varsel och a-kassa,
   flytt till ett nytt hus och ett förråd för möbler. */
'use strict';

function eco() {
  if (!G.eco) G.eco = { days: {}, save: 0, fund: 0, fundIn: 0, loan: null, inkasso: 0 };
  return G.eco;
}
// ---- kassabok ----------------------------------------------------------------------------------------
{
  const _earn = earn, _spend = spend;
  earn = function (v) { _earn(v); const d = eco().days, k = dayOf(); (d[k] = d[k] || { in: 0, out: 0 }).in += v; };
  spend = function (v, check = true) { const ok = _spend(v, check); if (ok !== false && v > 0) { const d = eco().days, k = dayOf(); (d[k] = d[k] || { in: 0, out: 0 }).out += v; } return ok; };
}

// ---- dagligen: ränta, fond, lån, a-kassa ----------------------------------------------------------------
function ecoDay() {
  const E = eco();
  for (const k of Object.keys(E.days)) if (+k < dayOf() - 14) delete E.days[k];
  if (E.save > 0) E.save = Math.round(E.save * 1.004);
  if (E.fund > 0) { const ch = (Math.random() + Math.random() + Math.random() - 1.5) * .07 + .006; E.fund = Math.max(0, Math.round(E.fund * (1 + ch))); E.fundCh = ch; }
  if (E.loan) {
    const L = E.loan, pay = Math.min(L.left, L.daily);
    spend(pay, false); L.left -= pay;
    if (L.left <= 0) { E.loan = null; E.paid = (E.paid || 0) + 1; toast('Lånet är färdigbetalt! 🎉', '🏦'); logEv('Familjen betalade av sitt lån.'); }
  }
  if (G.money < -1500) {
    E.inkasso++;
    if (E.inkasso === 1) toast('Kontot är långt på minus. Får ni inte ordning på pengarna kommer kronofogden!', '⚠️');
    if (E.inkasso >= 3) kronofogden();
  } else E.inkasso = 0;
  for (const s of hh()) if (s.akassa) {
    if (s.job) { s.akassa = null; continue; }
    earn(s.akassa.amt); s.akassa.left--;
    if (s.akassa.left <= 0) { s.akassa = null; toast(`${s.name}s a-kassa har tagit slut. Dags att hitta ett nytt jobb!`, '📉', s); }
  }
}
function kronofogden() {
  const E = eco(), safe = ['bed', 'toilet', 'stove', 'fridge', 'shower', 'basin', 'sink', 'counter', 'mailbox', 'crib', 'chair', 'table'];
  const items = G.objs.filter(o => { const D = OBJ[o.t]; return D.pr > 0 && !D.nobuy && !safe.includes(D.draw) && !o.baby; }).sort((a, b) => OBJ[b.t].pr - OBJ[a.t].pr);
  const take = [], need = -G.money; let got = 0;
  for (const o of items) { if (got >= need || take.length >= 5) break; take.push(o); got += OBJ[o.t].pr; }
  if (!take.length) { G.money = 0; E.inkasso = 0; toast('Kronofogden kom, men det fanns inget att ta. Skulden skrevs av.', '⚖️'); return; }
  for (const o of take) { for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s); removeObj(o); }
  G.money = Math.max(0, G.money + got); E.inkasso = 0; worldDirty = true;
  toast(`Kronofogden hämtade ${take.map(o => OBJ[o.t].n.split(' ')[0].toLowerCase()).join(', ')} för att betala skulderna. Resten av skulden skrevs av.`, '⚖️');
  logEv(`Kronofogden tog ${take.length} möbler för att täcka skulderna.`);
  for (const s of hh()) addMood(s, 'kronofogd');
}
Object.assign(MOODLETS, {
  kronofogd: { n: 'Kronofogden var här', v: -25, emo: 'ledsen', dur: 1440 },
  skrap_vinst: { n: 'Vann på skraplotten!', v: 15, emo: 'glad', dur: 360 },
  lonehojning: { n: 'Fick löneförhöjning', v: 20, emo: 'strålande', dur: 1440 },
  varslad: { n: 'Förlorade jobbet', v: -20, emo: 'ledsen', dur: 1440 },
  nytt_hem: { n: 'Nytt hem!', v: 25, emo: 'strålande', dur: 2880 }
});

// ---- banken -------------------------------------------------------------------------------------------
function loanMax() { const inc = Object.values(eco().days).reduce((a, d) => a + d.in, 0); return Math.max(10000, Math.min(150000, Math.round((lotValue() * .6 + inc * 2) / 5000) * 5000)); }
function bankModal() {
  const E = eco(), days = [];
  for (let i = 6; i >= 0; i--) { if (dayOf() - i < 0) continue; const d = E.days[dayOf() - i] || { in: 0, out: 0 }; days.push([dayOf() - i, d.in, d.out]); }
  const mx = Math.max(100, ...days.flatMap(d => [d[1], d[2]]));
  const sumIn = days.reduce((a, d) => a + d[1], 0), sumOut = days.reduce((a, d) => a + d[2], 0);
  const L = E.loan, lm = loanMax();
  const fundTxt = E.fund > 0 ? `${kr(E.fund)} <small class="${E.fund >= E.fundIn ? 'up' : 'down'}">${E.fund >= E.fundIn ? '▲' : '▼'} ${kr(Math.abs(E.fund - E.fundIn))}</small>` : '–';
  modal(`<h2>🏦 Banken</h2>
    <div class="bank">
      <div class="bcard"><span>💰 Plånboken</span><b>${kr(G.money)}</b></div>
      <div class="bcard"><span>🐷 Sparkonto <small>0,4 % ränta/dag</small></span><b>${kr(E.save)}</b><div class="row"><button data-b="s1">+1 000</button><button data-b="s5">+5 000</button><button data-b="sout" ${E.save ? '' : 'disabled'}>Ta ut allt</button></div></div>
      <div class="bcard"><span>📈 Fond <small>kan gå upp och ner</small></span><b>${fundTxt}</b><div class="row"><button data-b="f1">Köp 1 000</button><button data-b="f5">Köp 5 000</button><button data-b="fout" ${E.fund ? '' : 'disabled'}>Sälj allt</button></div></div>
      <div class="bcard"><span>🧾 Lån</span>${L ? `<b>${kr(L.left)} kvar</b><small class="sub">${kr(L.daily)} dras varje dag</small><div class="row"><button data-b="lpay" ${G.money >= L.left ? '' : 'disabled'}>Betala av allt</button></div>` : `<b>Inget lån</b><small class="sub">Du kan låna upp till ${kr(lm)}. Man betalar tillbaka 15 % extra under 20 dagar.</small><div class="row">${[10000, 30000, 80000].filter(v => v <= lm).map(v => `<button data-b="l${v}">Låna ${kr(v)}</button>`).join('')}</div>`}</div>
    </div>
    <h3>Senaste veckan</h3><div class="bchart">${days.map(([d, i, o]) => `<div><span class="bi" style="height:${Math.round(i / mx * 70)}px" title="In ${kr(i)}"></span><span class="bo" style="height:${Math.round(o / mx * 70)}px" title="Ut ${kr(o)}"></span><small>${WEEKDAYS[weekday(d * 1440)].slice(0, 2)}</small></div>`).join('')}</div>
    <p class="sub">Inkomster ${kr(sumIn)} · utgifter ${kr(sumOut)} · ${sumIn - sumOut >= 0 ? 'plus' : 'minus'} ${kr(Math.abs(sumIn - sumOut))}</p>
    <div class="row end"><button id="bmove">🚚 Flytta</button><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $('#bmove').onclick = () => moveModal();
  $$('[data-b]').forEach(b => b.onclick = () => {
    const k = b.dataset.b;
    if (k === 's1' || k === 's5') { const v = k === 's1' ? 1000 : 5000; if (G.money < v) { toast('Det finns inte så mycket i plånboken.', '💸'); return; } G.money -= v; E.save += v; }
    if (k === 'sout') { G.money += E.save; E.save = 0; }
    if (k === 'f1' || k === 'f5') { const v = k === 'f1' ? 1000 : 5000; if (G.money < v) { toast('Det finns inte så mycket i plånboken.', '💸'); return; } G.money -= v; E.fund += v; E.fundIn += v; }
    if (k === 'fout') { G.money += E.fund; logEv(`Familjen sålde fonden för ${kr(E.fund)} (${E.fund >= E.fundIn ? 'vinst' : 'förlust'} ${kr(Math.abs(E.fund - E.fundIn))}).`); E.fund = 0; E.fundIn = 0; }
    if (k === 'lpay' && E.loan) { if (spend(E.loan.left)) { E.loan = null; E.paid = (E.paid || 0) + 1; toast('Lånet är betalt!', '🏦'); } }
    if (k[0] === 'l' && k !== 'lpay') { const v = +k.slice(1); E.loan = { left: Math.round(v * 1.15), daily: Math.round(v * 1.15 / 20), took: v }; G.money += v; moneyFx(v); logEv(`Familjen lånade ${kr(v)}.`); toast(`${kr(v)} har satts in. ${kr(E.loan.daily)} dras varje dag i 20 dagar.`, '🏦'); }
    sfx('money'); bankModal();
  });
}

// ---- skraplott -------------------------------------------------------------------------------------------
const SCRATCH_SYM = ['🍒', '🍋', '⭐', '💎', '🍀', '🔔'];
function scratchModal() {
  if (!spend(30)) return;
  const r = Math.random(); let prize = 0, sym = null;
  if (r < .0002) { prize = 25000; sym = '💎'; } else if (r < .0105) { prize = 500; sym = '⭐'; } else if (r < .0705) { prize = 100; sym = '🍀'; } else if (r < .2705) { prize = 30; sym = '🍒'; }
  const cells = [];
  if (sym) { cells.push(sym, sym, sym); const rest = SCRATCH_SYM.filter(x => x !== sym); while (cells.length < 6) { const x = pick(rest); if (cells.filter(c => c === x).length < 2) cells.push(x); } }
  else { while (cells.length < 6) { const x = pick(SCRATCH_SYM); if (cells.filter(c => c === x).length < 2) cells.push(x); } }
  cells.sort(() => Math.random() - .5);
  const s = selSim();
  modal(`<h2>🎟️ Skraplott</h2><p class="sub">Skrapa fram tre likadana och vinn! 💎 25 000 · ⭐ 500 · 🍀 100 · 🍒 30</p>
    <div class="scratch">${cells.map((c, i) => `<button data-i="${i}"><span>${c}</span></button>`).join('')}</div><p id="scres" class="sub">&nbsp;</p>
    <div class="row end"><button id="again">Köp en till (30 kr)</button><button id="ok" class="primary">Klar</button></div>`);
  let open = 0;
  const done = () => {
    if (prize) { earn(prize); $('#scres').innerHTML = `<b>Grattis! Du vann ${kr(prize)}!</b>`; if (s) addMood(s, 'skrap_vinst'); if (prize >= 500) { confetti(s); logEv(`${s ? s.name : 'Familjen'} vann ${kr(prize)} på en skraplott!`); } sfx('wish'); }
    else { $('#scres').textContent = 'Ingen vinst den här gången.'; }
  };
  $$('.scratch button').forEach(b => b.onclick = () => { if (b.classList.contains('open')) return; b.classList.add('open'); sfx('pop'); if (++open === 6) done(); });
  $('#ok').onclick = () => { if (open < 6) { $$('.scratch button').forEach(b => b.classList.add('open')); done(); } closeModal(); };
  $('#again').onclick = () => { if (open < 6) { $$('.scratch button').forEach(b => b.classList.add('open')); done(); } scratchModal(); };
  if (s) emit(s, 'it', { id: 'skraplott' });
}

// ---- jobbet: lönesamtal och varsel ----------------------------------------------------------------
Object.assign(EVENTS, {
  lonesamtal: {
    t: 'Lönesamtal', w: 1.4, cd: 7, who: s => s.job && s.job.perf >= 55,
    text: s => `Chefen vill ha ett lönesamtal med ${s.name}. Hur ska ${pron(s)} lägga upp det?`,
    opts: [
      { n: 'Kräva rejält mer', w: s => 1 + T(s, 'ambitios') * 3 + s.skills.charm * .3, fn: s => { if (!s.job) return 'Det spelar ingen roll längre – jobbet är redan borta.'; const p = .25 + s.skills.charm * .06 + s.job.perf / 400; if (Math.random() < p) { s.job.raise = Math.min(.6, (s.job.raise || 0) + .15); addMood(s, 'lonehojning'); return `Chefen gick med på det! ${s.name} får 15 % mer i lön från och med nu.`; } addMood(s, 'avvisad'); s.job.perf = clamp(s.job.perf - 8, 0, 100); return 'Chefen höjde på ögonbrynen och sa nej. Stämningen blev lite stel.'; } },
      { n: 'Be om en liten höjning', w: s => 2 + T(s, 'glad'), fn: s => { if (!s.job) return 'Det spelar ingen roll längre – jobbet är redan borta.'; if (Math.random() < .6 + s.job.perf / 500) { s.job.raise = Math.min(.6, (s.job.raise || 0) + .06); addMood(s, 'lonehojning', .6); return `${s.name} fick 6 % mer i lön. Bra jobbat!`; } return 'Inte just nu, sa chefen – men kanske nästa gång.'; } },
      { n: 'Vara nöjd som det är', w: s => 1 + T(s, 'lat', 'enstoring') * 2, fn: s => { if (!s.job) return 'Det spelar ingen roll längre – jobbet är redan borta.'; s.job.perf = clamp(s.job.perf + 5, 0, 100); return 'Chefen uppskattade lojaliteten.'; } }
    ]
  },
  varsel: {
    t: 'Varsel på jobbet', w: .8, cd: 12, who: s => s.job && s.job.perf < 65,
    text: s => `Företaget måste spara pengar och ${s.name} är en av dem som kan bli av med jobbet.`,
    opts: [
      { n: 'Kämpa för att få stanna', w: s => 2 + T(s, 'ambitios') * 3, fn: s => { if (!s.job) return 'Det spelar ingen roll längre – jobbet är redan borta.'; if (Math.random() < .55 + s.job.perf / 300) { s.job.perf = clamp(s.job.perf + 10, 0, 100); return `${s.name} visade vad ${pron(s)} går för och fick behålla jobbet!`; } return jobLoss(s, 'Det räckte tyvärr inte.'); } },
      { n: 'Ta avgångsvederlaget', w: s => 1 + T(s, 'lat') * 2, fn: s => { if (!s.job) return 'Det spelar ingen roll längre – jobbet är redan borta.'; const C = CAREERS[s.job.c], v = Math.round(C.pay[s.job.lvl] * C.hrs * 5); earn(v); return jobLoss(s, `${s.name} tog emot ${kr(v)} i avgångsvederlag.`); } }
    ]
  }
});
function jobLoss(s, txt) {
  const C = CAREERS[s.job.c], amt = Math.round(C.pay[s.job.lvl] * C.hrs * .5);
  logEv(`${s.name} förlorade jobbet som ${C.t[s.job.lvl]}.`); s.job = null; s.akassa = { left: 7, amt }; addMood(s, 'varslad');
  return `${txt} ${s.name} får ${kr(amt)} om dagen i a-kassa en vecka medan ${pron(s)} letar nytt jobb.`;
}

// ---- skippa jobbet: en ledig dag utan lön, och risk att det märks ---------------------------------------
// Ju oftare man skippar (senaste två veckorna) och ju sämre prestation, desto större risk att chefen märker.
// Vad som hände avgörs när arbetsdagen skulle ha tagit slut.
Object.assign(MOODLETS, {
  skippade_jobb: { n: 'Skippade jobbet', v: 10, emo: 'avslappnad', dur: 480 },
  daligt_samvete: { n: 'Dåligt samvete', v: -8, emo: 'spand', dur: 360 },
  ertappad: { n: 'Ertappad med att skolka', v: -14, emo: 'ledsen', dur: 600 },
  kom_undan: { n: 'Kom undan', v: 6, emo: 'glad', dur: 240 }
});
{
  const _jt = jobToday;
  jobToday = function (s, t = G.t) { if (s.job && s.job.skip === dayOf(t)) return null; return _jt.apply(this, arguments); };
}
function skipRecent(s) { const d = dayOf(); return ((s.job && s.job.skips) || []).filter(x => x > d - 14 && x !== d).length; }
function canSkipWork(s) {
  if (!s || !s.job || s.role !== 'hh' || !CAREERS[s.job.c]) return false;
  if (s.job.went === dayOf() || s.state === 'away') return false;
  const J = jobToday(s); return !!J && J.k === 'work' && hourOf() < J.start + 1;
}
// risken att det märks (0–1) och om man kan få sparken
function skipRisk(s) {
  const n = skipRecent(s), perf = s.job.perf;
  const notice = clamp(.28 + n * .17 + (perf < 40 ? .12 : 0), .1, .92);
  const fire = n >= 2 ? clamp(.12 + (n - 2) * .15 + (perf < 40 ? .15 : 0), 0, .8) : 0;
  return { n, notice, fire };
}
function skipWorkModal(s) {
  if (!canSkipWork(s)) { toast(`${s.name} kan inte skippa jobbet just nu.`, '💼', s); return; }
  const R = skipRisk(s), lvl = R.fire > 0 ? 'Hög' : R.notice > .5 ? 'Medel' : 'Låg', C = CAREERS[s.job.c], J = jobToday(s);
  const lost = Math.round(C.pay[s.job.lvl] * J.hrs * (1 + s.job.perf / 400) * (1 + (s.job.raise || 0)));
  modal(`<h2>🛋️ Skippa jobbet idag?</h2><p class="sub">${esc(s.name)} stannar hemma i stället för att jobba som ${esc(C.t[s.job.lvl])}. Ingen lön idag (ca ${kr(lost)}).</p>
    <div class="tsum"><div><span>Risk att det märks</span><b>${lvl}</b></div>${R.n ? `<div><span>Skippat senaste två veckorna</span><b>${R.n} ${R.n === 1 ? 'gång' : 'gånger'}</b></div>` : ''}</div>
    <p class="sub">Det kan gå bra. Men chefen kan märka det och då sjunker prestationen${R.fire > 0 ? ', och den som skippar ofta kan få sparken' : ''}.${hasTrait(s, 'ambitios') ? ` ${esc(s.name)} är ambitiös och kommer att få dåligt samvete.` : ''}</p>
    <div class="row end"><button id="skno">Gå till jobbet</button><button id="skyes" class="primary">Skippa</button></div>`);
  $('#skno').onclick = closeModal;
  $('#skyes').onclick = () => { closeModal(); skipWork(s); if (typeof TEL !== 'undefined' && TEL.open && typeof telClose === 'function') telClose(); };
}
function skipWork(s) {
  if (!canSkipWork(s)) return;
  const d = dayOf(), J = jobToday(s), R = skipRisk(s);
  s.q = s.q.filter(a => a.k !== 'work');
  if (s.cur && s.cur.k === 'work') { const nc = s.cur.noCancel; s.cur.noCancel = false; cancelCur(s); if (s.cur) s.cur.noCancel = nc; }
  s.job.skip = d; s.job.skips = ((s.job.skips || []).filter(x => x > d - 14)).concat(d);
  s.job.skipRes = { at: d * 1440 + (J.start + J.hrs) * 60, notice: R.notice, fire: R.fire, n: R.n };
  addMood(s, 'skippade_jobb');
  if (hasTrait(s, 'ambitios')) addMood(s, 'daligt_samvete');
  if (hasTrait(s, 'lat')) needAdd(s, 'noje', 15);
  bubble(s, '🛋️', 3); sfx('pop');
  toast(`${s.name} skippar jobbet idag. Förhoppningsvis märker ingen något…`, '🛋️', s);
  logEv(`${s.name} skippade jobbet.`);
  if (typeof panel === 'function') panel(true);
}
// efter arbetstiden: kom man undan?
function skipResolve(s) {
  const X = s.job && s.job.skipRes; if (!X || G.t < X.at) return;
  s.job.skipRes = null;
  const r = Math.random();
  if (X.fire && r < X.fire) {
    toast(jobLoss(s, `Chefen ringde. ${s.name} har varit borta för ofta och har fått sparken.`), '📞', s);
    if (typeof chron === 'function') chron('📞', `${s.name} fick sparken efter att ha skolkat från jobbet.`, 6);
    return;
  }
  if (r < X.notice) {
    const drop = 10 + X.n * 5; s.job.perf = clamp(s.job.perf - drop, 0, 100); addMood(s, 'ertappad');
    const how = pick([`Chefen ringde och undrade var ${s.name} var idag.`, `En kollega såg ${s.name} hemma när ${pron(s)} skulle ha jobbat.`, `Det blev mycket att göra på jobbet och alla märkte att ${s.name} saknades.`]);
    toast(`${how} Prestationen sjönk med ${drop}.${X.n >= 1 ? ' Fortsätter det kan det sluta med sparken.' : ''}`, '😬', s);
    return;
  }
  addMood(s, 'kom_undan');
  toast(pick([`Ingen verkar ha märkt att ${s.name} skippade jobbet.`, `En kollega täckte upp för ${s.name}. Puh!`, `${s.name} kom undan den här gången.`]), '😅', s);
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); for (const s of hh()) if (s.job && s.job.skipRes) try { skipResolve(s); } catch (e) { console.warn(e); } };
}

// ---- flytta --------------------------------------------------------------------------------------------
const HOMES = {
  tomt: { n: 'Tom tomt', e: '🌱', pr: 6000, d: 'Bara gräs och en brevlåda. Bygg ert drömhus själva!' },
  stuga: { n: 'Stugan', e: '🏡', pr: 16000, d: 'Ett mysigt hus med kök, vardagsrum, badrum och ett sovrum.' },
  villa: { n: 'Villan', e: '🏘️', pr: 38000, d: 'Rymlig villa med två sovrum, badrum och stort kök.' },
  herrgard: { n: 'Herrgården', e: '🏰', pr: 85000, d: 'Tre sovrum, två badrum och ett enormt sällskapsrum med ekgolv.' }
};
function houseValue() { let v = 0; for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) { if (G.lot.floor[y][x] >= 0) v += 30; if (G.lot.hw[y][x]) v += 40; if (G.lot.vw[y][x]) v += 40; } return Math.round(v * 1.6); }
const PLANTS_OUT = ['tree', 'pine', 'bush', 'flowers'];
function furnValue(plants) { return G.objs.reduce((a, o) => a + (OBJ[o.t].nobuy || PLANTS_OUT.includes(OBJ[o.t].draw) !== !!plants ? 0 : Math.round((OBJ[o.t].pr || 0) * .7)), 0); }
function moveModal() {
  const st = UI.mv || (UI.mv = { home: 'villa', keep: true });
  const hv = houseValue() + furnValue(true), fv = furnValue(), H = HOMES[st.home];
  const get = hv + (st.keep ? 0 : fv), net = get - H.pr;
  modal(`<h2>🚚 Flytta</h2><p class="sub">Sälj huset och flytta till ett nytt. Grannarna, husdjuren och minnena följer med.</p>
    <div class="homes">${Object.entries(HOMES).map(([k, h]) => `<button data-h="${k}" class="${st.home === k ? 'on' : ''}"><span>${h.e}</span><b>${h.n}</b><small>${kr(h.pr)}</small><small class="dd">${esc(h.d)}</small></button>`).join('')}</div>
    <div class="chips" style="margin:10px 0"><button data-k="1" class="${st.keep ? 'on' : ''}">📦 Ta med möblerna</button><button data-k="0" class="${st.keep ? '' : 'on'}">💰 Sälj möblerna</button></div>
    <div class="tsum"><div><span>Huset säljs för</span><b>${kr(hv)}</b></div>${st.keep ? '<div><span>Möblerna läggs i förrådet</span><b>📦</b></div>' : `<div><span>Möblerna säljs för</span><b>${kr(fv)}</b></div>`}<div><span>${H.n} kostar</span><b>−${kr(H.pr)}</b></div><div class="tot"><span>${net >= 0 ? 'Över' : 'Att betala'}</span><b>${kr(Math.abs(net))}</b></div></div>
    ${G.money + net < 0 ? '<p class="sub warn">Ni har inte råd. Ta ett lån på banken eller välj ett billigare hus.</p>' : ''}
    <div class="row end"><button id="mcancel">Avbryt</button><button id="mgo" class="primary" ${G.money + net < 0 ? 'disabled' : ''}>Flytta hit!</button></div>`);
  $$('[data-h]').forEach(b => b.onclick = () => { st.home = b.dataset.h; moveModal(); });
  $$('.chips [data-k]').forEach(b => b.onclick = () => { st.keep = b.dataset.k === '1'; moveModal(); });
  $('#mcancel').onclick = () => { UI.mv = null; closeModal(); };
  $('#mgo').onclick = () => { if (!$('#mgo').dataset.c) { $('#mgo').dataset.c = 1; $('#mgo').textContent = 'Säkert? Tryck igen'; return; } closeModal(); moveHouse(st.home, st.keep); UI.mv = null; };
}
function moveHouse(k, keep) {
  G.home = k;
  const H = HOMES[k], hv = houseValue() + furnValue(true), fv = furnValue();
  G.inv = G.inv || [];
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (D.fixed || PLANTS_OUT.includes(D.draw)) continue;
    if (D.nobuy && !D.keep && o.t !== 'stenhog' && o.t !== 'souvenir') continue;
    if (keep || D.nobuy || o.t === 'stenhog' || o.t === 'souvenir') { const { id, x, y, r, t, c, baby, on, hidden, ...extra } = o; G.inv.push({ t, c: c || 0, extra }); }
  }
  for (const s of G.sims) { s.q = []; s.cur = null; s.path = null; s.pose = s.stage === 'bebis' ? s.pose : 'stand'; }
  RES.clear(); G.food = []; G.puddles = [];
  G.money += hv + (keep ? 0 : fv) - H.pr;
  G.lot = newLot(); G.objs = []; G.lot.ext = rnd(EXTERIOR.length);
  HOME_BUILD[k]();
  for (let x = 0; x < W; x++) G.lot.floor[SIDEWALK][x] = -2;
  rebuildWorld();
  // spjälsängar till bebisar
  for (const b of hh().filter(s => s.stage === 'bebis')) {
    const i = G.inv.findIndex(e => OBJ[e.t].draw === 'crib'); let crib = null;
    const d0 = frontDoor();
    if (i >= 0) { crib = autoPlace(G.inv[i].t, [d0[0], d0[1] - 2], true); if (crib) G.inv.splice(i, 1); }
    if (!crib) crib = autoPlace('spjals', [d0[0], d0[1] - 2], true) || autoPlace('spjals', [d0[0], d0[1] - 2], false);
    if (crib) { crib.baby = b.id; rebuildWorld(); }
  }
  const d = frontDoor();
  hh().forEach((s, i) => { if (s.stage === 'bebis' || s.state === 'away') return; s.x = d[0] + .5 + (i % 3) * .6 - .6; s.y = Math.min(SIDEWALK, d[1] + 1) + .5; });
  for (const p of G.pets || []) if (p.state === 'here') { p.x = d[0] + .5; p.y = Math.min(SIDEWALK, d[1] + 1) + .5; p.act = null; p.path = null; }
  for (const s of hh()) addMood(s, 'nytt_hem');
  logEv(`Familjen ${G.name} flyttade till ${H.n.toLowerCase()}.`);
  if (typeof chron === 'function') chron('🚚', `Familjen flyttade till ${H.n.toLowerCase()}.`, 8);
  worldDirty = true; rebuildWorld(); centerCam(); UI.simsKey = ''; save();
  toast(`Välkommen till ${H.n.toLowerCase()}! ${keep && G.inv.length ? 'Möblerna finns i förrådet under Inreda → Köpa → 📦 Förråd.' : ''}`, H.e);
  if (keep && G.inv.length) setTimeout(() => { setMode('buy'); UI.cat = 'forrad'; buildCatalog(); }, 400);
}
// hjälp för husbygge
function hbox(x0, y0, x1, y1, col = 0) { // ytterväggar runt rutorna x0..x1, y0..y1
  const L = G.lot; for (let x = x0; x <= x1; x++) { L.hw[y0][x] = [1, col]; L.hw[y1 + 1][x] = [1, col]; } for (let y = y0; y <= y1; y++) { L.vw[y][x0] = [1, col]; L.vw[y][x1 + 1] = [1, col]; }
}
const hwall = (y, x0, x1, col = 0) => { for (let x = x0; x <= x1; x++) G.lot.hw[y][x] = [1, col]; };
const vwall = (x, y0, y1, col = 0) => { for (let y = y0; y <= y1; y++) G.lot.vw[y][x] = [1, col]; };
const hfloor = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) G.lot.floor[y][x] = f; };
function garden(door) {
  addObj('brevlada', Math.min(W - 1, door + 1), 11, 0);
  for (const [t, x, y, c] of [['trad', 0, 1, 0], ['trad', 17, 10, 1], ['buske', 0, 11, 0], ['blommor', door - 2, 11, 0], ['buske', 17, 0, 1]]) if (canPlace(t, x, y, 0).ok) addObj(t, x, y, 0, c);
}
const HOME_BUILD = {
  tomt() { addObj('brevlada', 9, 11, 0); for (const [t, x, y] of [['trad', 2, 2], ['trad', 15, 3], ['buske', 1, 9], ['gran', 16, 9]]) addObj(t, x, y, 0); },
  stuga() { buildStarterHouse(); G.objs = G.objs.filter(o => ['brevlada', 'trad', 'gran', 'buske', 'blommor'].includes(o.t)); },
  villa() {
    const L = G.lot; hbox(2, 1, 15, 9, 1);
    hwall(4, 2, 5, 2); vwall(6, 1, 3, 2); L.hw[4][4] = [2, 2];             // badrum
    vwall(12, 1, 9, 4); hwall(5, 12, 15, 4); L.vw[3][12] = [2, 4]; L.vw[7][12] = [2, 3]; // sovrum
    L.hw[10][8] = [2, 0];
    L.hw[1][9] = [3, 1]; L.hw[1][14] = [3, 4]; L.hw[10][4] = [3, 0]; L.hw[10][14] = [3, 3]; L.vw[6][2] = [3, 1]; L.vw[3][16] = [3, 4]; L.vw[7][16] = [3, 3];
    hfloor(2, 1, 11, 9, 0); hfloor(2, 1, 5, 3, 3); hfloor(2, 4, 5, 9, 7); hfloor(12, 1, 15, 4, 4); hfloor(12, 5, 15, 9, 5);
    garden(8);
  },
  herrgard() {
    const L = G.lot; hbox(1, 1, 16, 10, 1);
    hwall(4, 1, 7, 2); vwall(5, 1, 3, 2); vwall(8, 1, 3, 2); L.hw[4][3] = [2, 2]; L.hw[4][6] = [2, 2]; // två badrum
    vwall(13, 1, 10, 4); hwall(5, 13, 16, 4); hwall(8, 13, 16, 4); L.vw[3][13] = [2, 4]; L.vw[6][13] = [2, 4]; L.vw[9][13] = [2, 4]; // tre sovrum
    L.hw[11][7] = [2, 0];
    L.hw[1][10] = [3, 1]; L.hw[1][15] = [3, 4]; L.hw[11][3] = [3, 0]; L.hw[11][10] = [3, 0]; L.hw[11][15] = [3, 3]; L.vw[6][1] = [3, 1]; L.vw[8][1] = [3, 1]; L.vw[3][17] = [3, 4]; L.vw[6][17] = [3, 4]; L.vw[9][17] = [3, 3];
    hfloor(1, 1, 12, 10, 1); hfloor(6, 8, 9, 10, 2); hfloor(1, 1, 7, 3, 3); hfloor(1, 4, 4, 10, 7); hfloor(13, 1, 16, 10, 4);
    addObj('brevlada', 9, 11, 0); for (const [t, x, y, c] of [['buske', 0, 2, 0], ['buske', 17, 2, 1], ['blommor', 4, 11, 0], ['blommor', 12, 11, 1], ['trad', 0, 11, 0], ['trad', 17, 11, 1]]) if (canPlace(t, x, y, 0).ok) addObj(t, x, y, 0, c);
  }
};

// ---- förrådet ------------------------------------------------------------------------------------------
{
  const _cat = buildCatalog;
  buildCatalog = function () {
    const inv = G.inv || [];
    _cat();
    const tabs = $('.ctabs'); if (!tabs) return;
    const b = document.createElement('button'); b.dataset.c = 'forrad'; b.className = UI.cat === 'forrad' ? 'on' : ''; b.innerHTML = `📦<small>Förråd</small>${inv.length ? `<em class="cbad">${inv.length}</em>` : ''}`; b.title = `Förråd (${inv.length})`;
    b.onclick = () => { UI.cat = 'forrad'; buildCatalog(); }; tabs.prepend(b);
    if (UI.cat !== 'forrad') return;
    const box = $('#citems'); box.innerHTML = '';
    if (!inv.length) { box.innerHTML = '<p class="sub hint">📦 Förrådet är tomt. Tryck på en möbel i huset och välj <b>📦 Förråd</b> för att lägga undan den här – gratis att ställa ut igen.</p>'; return; }
    inv.forEach((e, i) => {
      const D = OBJ[e.t]; if (!D) return;
      const el = document.createElement('button'); el.className = 'citem' + (UI.buy.inv === i && UI.buy.item === e.t ? ' on' : ''); el.title = e.extra && e.extra.label || D.n;
      el.appendChild(thumb(e.t, e.c || 0)); el.insertAdjacentHTML('beforeend', `${lvBadge(e.t)}<b>${esc(e.extra && e.extra.label || (e.extra && e.extra.who ? D.n + ' – ' + e.extra.who : D.n))}</b><small>Ställ ut gratis</small>`);
      el.onclick = () => { dropMove(); UI.buy.item = e.t; UI.buy.inv = i; UI.buy.move = null; UI.buy.col = e.c || 0; UI.buy.rot = 0; UI.buy.autoRot = true; const at = UI.buy.at || viewCenterWorld(); UI.buy.at = null; updateGhost(at[0], at[1], true); buildCatalog(); buyToolbar(); ensureGhostVisible(); sfx('click'); };
      box.appendChild(el);
    });
  };
  const _tb = buyToolbar;
  buyToolbar = function () {
    if (UI.buy.inv != null && (!UI.buy.item || !G.inv || !G.inv[UI.buy.inv] || G.inv[UI.buy.inv].t !== UI.buy.item)) UI.buy.inv = null;
    _tb();
    if (UI.buy.inv != null && !UI.buy.move) { const tp = $('#t-place'); if (tp) tp.textContent = '✔ Ställ ut'; const pr = $('#tbar .trow .sub'); if (pr) pr.textContent = 'Från förrådet'; }
    if (UI.buy.move && !OBJ[UI.buy.move.t].fixed) {
      const x = $('#t-x'); if (x && !$('#t-store')) { x.insertAdjacentHTML('beforebegin', '<button id="t-store">📦 Förråd</button>'); $('#t-store').onclick = () => { const o = UI.buy.move; if (!o) return; if (o.baby) { toast('Inte medan bebisen ligger där.', '👶'); return; } const { id, x: ox, y, r, t, c, baby, on, hidden, ...extra } = o; (G.inv = G.inv || []).push({ t, c: c || 0, extra }); removeObj(o); UI.buy.move = null; UI.buy.at = null; R.ghost = null; R.ghostId = null; sfx('pop'); toast(`${OBJ[t].n} ligger nu i förrådet (📦 i katalogen).`, '📦'); buildCatalog(); }; }
    }
  };
  const _place = placeBuy;
  placeBuy = function () {
    if (UI.buy.inv == null || UI.buy.move) return _place();
    if (!UI.buy.at) return;
    const g = ghostAt(...UI.buy.at); if (!g) return;
    const chk = canPlace(g.t, g.x, g.y, g.r); if (!chk.ok) { toast(chk.why, '⛔'); sfx('fail'); return; }
    const e = G.inv[UI.buy.inv]; if (!e) return;
    const o = addObj(g.t, g.x, g.y, g.r, g.c, e.extra || {}); shoveSims(o); sfx('place');
    G.inv.splice(UI.buy.inv, 1); UI.buy.inv = null; UI.buy.item = null; UI.buy.at = null; R.ghost = null;
    buildCatalog(); buyToolbar();
  };
  const _cancel = cancelBuy;
  cancelBuy = function () { UI.buy.inv = null; _cancel(); };
}

// ---- krokar ---------------------------------------------------------------------------------------
{
  const _nd = newDay;
  newDay = function () { const last = G.lastDay; _nd(); if (G.lastDay !== last) ecoDay(); };
}
