/* Liv_Sim 2 – skatt och bidrag: skatt på lön, pension, a-kassa och föräldrapenning (dras vid utbetalningen),
   barnbidrag med flerbarnstillägg varje fredag, föräldrapenning för den som är hemma med en bebis och
   skatteåterbäring (ränteavdrag) i april. Sparas i G.skatt (skapas när det behövs, saknas i gamla sparfiler). */
'use strict';

const SKATT = {
  kom: { latt: .20, normal: .30, real: .32 },   // kommunalskatt efter räkningarnas svårighetsgrad
  stat: .20, statGrans: 2000,                   // statlig skatt på den del av en utbetalning som är över gränsen
  avdragDag: 140, avdragErs: 100,               // grundavdrag per arbetsdag (lön, föräldrapenning) och per dag med pension/a-kassa
  bb: 250, flerbarn: [0, 0, 30, 120, 260],      // barnbidrag per barn och vecka, flerbarnstillägg för 0–4 barn (+200 per barn till)
  ranteavdrag: .30, fp: .80,                    // ränteavdrag på lånens räntor, föräldrapenning (andel av lönen)
  aterbaring: [4, 15],                          // skatteåterbäringen kommer 15 april
  fs: { grans: 3000, max: 5000 },               // försörjningsstöd: bara om pengar + sparkonto + fond är under gränsen, högst så mycket i veckan
};
const BB_STAGES = ['bebis', 'barn', 'tonaring'];

function skatt() {
  if (!G.skatt) G.skatt = { v: { brutto: 0, skatt: 0 }, ar: { skatt: 0 }, ranta: 0, aterAr: -1, bbDag: -1, besked: -1, fl: null };
  return G.skatt;
}
const skattKom = () => SKATT.kom[(G.rak && G.rak.diff) || 'normal'] ?? SKATT.kom.normal;
// skatten på en utbetalning
function skattAv(brutto, avdrag) {
  if (brutto <= 0) return 0;
  return Math.round(Math.max(0, brutto - avdrag) * skattKom() + Math.max(0, brutto - SKATT.statGrans) * SKATT.stat);
}
// drar skatten och bokför den: returnerar nettot
function skattDra(brutto, avdrag) {
  const t = skattAv(brutto, avdrag), S = skatt();
  S.v.brutto += brutto; S.v.skatt += t; S.ar.skatt += t;
  return brutto - t;
}
const skattLon = pay => skattDra(pay, SKATT.avdragDag);
const skattErs = amt => skattDra(amt, SKATT.avdragErs);
// lånens räntor samlas till ränteavdraget (anropas från lanPayday)
function skattRanta(v) { if (v > 0) skatt().ranta += v; }

// ---- barnbidrag ----
function barnbidrag() {
  const n = hh().filter(s => BB_STAGES.includes(s.stage)).length;
  if (!n) return 0;
  return n * SKATT.bb + (n < SKATT.flerbarn.length ? SKATT.flerbarn[n] : SKATT.flerbarn[SKATT.flerbarn.length - 1] + (n - SKATT.flerbarn.length + 1) * 200);
}

// ---- försörjningsstöd: kommunen fyller upp till det familjen behöver för mat och boende när pengarna nästan är slut ----
// Behovet = mat (som i budgeten) + fasta räkningar utom lån; inkomsten = budgetens inkomster minus skatt. Lån räknas inte (som i verkligheten).
function forsorjningsstod() {
  const E = typeof eco === 'function' ? eco() : {}, kassa = G.money + (E.save || 0) + (E.fund || 0);
  if (kassa >= SKATT.fs.grans) return { stod: 0, kassa };
  const B = rakBudget(), behov = B.food + B.fix.filter(([, , k]) => k !== 'lan' && k !== 'skatt').reduce((a, [, v]) => a + v, 0);
  const skatten = B.fix.filter(([, , k]) => k === 'skatt').reduce((a, [, v]) => a + v, 0), inkomst = B.ti - skatten;
  return { stod: Math.round(clamp(behov - inkomst, 0, SKATT.fs.max)), kassa, behov, inkomst };
}
// ---- föräldrapenning: en förälder med jobb kan vara hemma medan barnet är bebis ----
const flDag = s => { const C = s.job && CAREERS[s.job.c]; return C ? Math.round(C.pay[s.job.lvl] * C.hrs * (1 + (s.job.raise || 0)) * SKATT.fp) : 0; };
function flAktiv(s) {
  if (!s || !s.fl) return false;
  const b = simById(s.fl);
  if (!b || b.stage !== 'bebis' || !s.job || !hh().includes(b)) {
    s.fl = null;
    if (hh().includes(s) && !QUIET) toast(`${s.name} är tillbaka på jobbet efter föräldraledigheten.`, '💼', s);
    return false;
  }
  return true;
}
function flFraga(bid) {
  const b = simById(bid); if (!b || b.stage !== 'bebis') return true;
  const par = (b.parents || []).map(simById).filter(p => p && hh().includes(p) && p.job && !p.fl);
  if (!par.length) return true;
  modal(`<h2>👶 Föräldraledigt?</h2><p class="sub">Vill någon vara hemma med ${esc(b.name)} medan ${b.g === 'k' ? 'hon' : 'han'} är bebis? Den som är föräldraledig jobbar inte och får ${Math.round(SKATT.fp * 100)} % av lönen i föräldrapenning.</p>
    <div class="phone">${par.map(p => `<button data-fl="${p.id}"><span>🍼</span>${esc(p.name)}<small>${kr(flDag(p))} om dagen före skatt i stället för ${kr(Math.round(flDag(p) / SKATT.fp))}</small></button>`).join('')}
    <button data-fl="0"><span>💼</span>Ingen, alla jobbar som vanligt<small>Bebisen sköts ändå av familjen</small></button></div>`);
  document.querySelectorAll('[data-fl]').forEach(el => el.onclick = () => {
    const p = simById(+el.dataset.fl);
    if (p) { p.fl = b.id; toast(`${p.name} är föräldraledig och är hemma med ${b.name}.`, '🍼', p); logEv(`${p.name} blev föräldraledig.`); }
    closeModal();
  });
  return true;
}
{
  const _db = deliverBaby;
  deliverBaby = function () {
    const fore = new Set(hh().map(s => s.id)), r = _db.apply(this, arguments);
    try { const b = hh().find(s => !fore.has(s.id) && s.stage === 'bebis'); if (b) skatt().fl = b.id; } catch (e) { console.warn(e); }
    return r;
  };
  // föräldralediga åker inte till jobbet
  const _jt = jobToday;
  jobToday = function (s) {
    const j = _jt.apply(this, arguments);
    return j && j.k === 'work' && flAktiv(s) ? null : j;
  };
}

// ---- varje minut: utbetalningar och besked på bestämda tider ----
function skattMinut() {
  const S = skatt(), m = Math.floor(minOfDay()), d = dayOf(), wd = weekday();
  // frågan om föräldraledighet när namnrutan är stängd
  if (S.fl && !QUIET && $('#modal').hidden) { const id = S.fl; S.fl = null; flFraga(id); }
  // föräldrapenning kl 17 på arbetsdagarna
  if (m === 17 * 60) for (const s of hh()) {
    if (!flAktiv(s) || holidayOf(G.t)) continue;
    const C = CAREERS[s.job.c]; if (!C.days.includes(wd)) continue;
    earn(skattLon(flDag(s)));
  }
  // barnbidrag fredag kl 9
  if (wd === 5 && m === 9 * 60 && S.bbDag !== d) {
    S.bbDag = d; const bb = barnbidrag();
    if (bb) { earn(bb); if (!QUIET) toast(`Barnbidraget kom: ${kr(bb)}.`, '👶'); if (typeof lanLog === 'function') lanLog('👶', 'Barnbidrag', bb); }
  }
  // försörjningsstöd fredag kl 9.30 (efter barnbidraget)
  if (wd === 5 && m === 9 * 60 + 30 && S.fsDag !== d) {
    S.fsDag = d; const F = forsorjningsstod();
    if (F.stod > 0) {
      earn(F.stod); S.fsN = (S.fsN || 0) + 1;
      if (!QUIET) toast(`Kommunen betalar ut ${kr(F.stod)} i försörjningsstöd, så att det räcker till mat och boende den här veckan.`, '🏛️');
      if (typeof lanLog === 'function') lanLog('🏛️', 'Försörjningsstöd', F.stod);
      if (S.fsN === 1) logEv('Familjen fick försörjningsstöd från kommunen.');
    }
  }
  // lönebesked fredag kl 18: veckans brutto, skatt och netto
  if (wd === 5 && m === 18 * 60 && S.besked !== d) {
    S.besked = d;
    if (S.v.brutto > 0) {
      if (!QUIET) toast(`Veckans inkomster: ${kr(S.v.brutto)} före skatt, skatt ${kr(S.v.skatt)}, kvar ${kr(S.v.brutto - S.v.skatt)}.`, '🧾');
      if (typeof lanLog === 'function') lanLog('🧾', `Skatt denna vecka (på ${kr(S.v.brutto)})`, -S.v.skatt);
    }
    S.v = { brutto: 0, skatt: 0 };
  }
  // skatteåterbäring 15 april kl 10: ränteavdraget för det gångna året
  const c = calDate(d);
  if (c.m === SKATT.aterbaring[0] && c.d === SKATT.aterbaring[1] && m === 10 * 60 && S.aterAr !== c.y) {
    S.aterAr = c.y;
    const ater = Math.round(S.ranta * SKATT.ranteavdrag);
    if (ater > 0) {
      earn(ater); notify(`🧾 Skatteåterbäring: ${kr(ater)}`);
      toast(`Deklarationen är klar! Ni får tillbaka ${kr(ater)} i skatt, 30 % av räntorna ni betalat på lånen.`, '🧾');
      logEv(`Familjen fick ${kr(ater)} i skatteåterbäring.`); if (typeof lanLog === 'function') lanLog('🧾', 'Skatteåterbäring (ränteavdrag)', ater);
    } else if (S.ar.skatt > 0 && !QUIET) toast(`Deklarationen är klar. Ni betalade ${kr(S.ar.skatt)} i skatt förra året och får ingen återbäring.`, '🧾');
    S.ranta = 0; S.ar = { skatt: 0 };
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); try { skattMinut(); } catch (e) { console.warn(e); } };
}

// ---- budgeten i Banken: bidrag, pension och skatt ----
{
  const _rb = rakBudget;
  rakBudget = function () {
    const B = _rb.apply(this, arguments);
    try {
      let skatten = 0;
      for (const s of hh().filter(isAdult)) {
        if (flAktiv(s)) {
          const C = CAREERS[s.job.c], n = C.days.length, w = flDag(s) * n;
          const i = B.inc.findIndex(([t]) => t === `${s.name} (lön)`); if (i >= 0) B.inc.splice(i, 1);
          B.inc.push([`${s.name} (föräldrapenning)`, w]); skatten += skattAv(flDag(s), SKATT.avdragDag) * n; continue;
        }
        const C = s.job && CAREERS[s.job.c], w = typeof lanWeekPay === 'function' ? lanWeekPay(s) : 0;
        if (C && w) skatten += skattAv(w / C.days.length, SKATT.avdragDag) * C.days.length;
        else if (s.akassa) skatten += skattAv(s.akassa.amt, SKATT.avdragErs) * 7;
        if (s.pension && !s.job) { B.inc.push([`${s.name} (pension)`, s.pension * 7]); skatten += skattAv(s.pension, SKATT.avdragErs) * 7; }
      }
      const bb = barnbidrag(); if (bb) B.inc.push(['👶 Barnbidrag', bb]);
      if (skatten) B.fix.push(['🧾 Skatt (dras vid utbetalningen)', skatten, 'skatt']);
      B.ti = B.inc.reduce((a, [, v]) => a + v, 0); B.tf = B.fix.reduce((a, [, v]) => a + v, 0); B.left = B.ti - B.tf - B.food;
    } catch (e) { console.warn(e); }
    return B;
  };
}
