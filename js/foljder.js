/* Liv_Sim 2 – följder av skulder: betalningsanmärkningen stänger dörrar (vissa jobb, mobilabonnemang, medlemskap i
   en bostadsförening), oro och stress som växer med skulderna, gräl hemma, sociala val (be om att låna pengar,
   erkänna skulderna, ljuga om ekonomin) och rykten när grannarna ser Kronofogden.
   Inställningar och brevtexter i rakdata.js (RAK.folj, RAK.letters). Sparas i G.rak: lvl, mobN, mobNej.
   I relationerna (G.rels): ekTold (har berättat om skulderna), ekLie { by, t } (har ljugit om ekonomin). */
'use strict';

const FOL = () => RAK.folj;
// hur illa det är: 0 inget, 1 sena räkningar, 2 påminnelse eller inkasso, 3 Kronofogden eller avhysning
function folLvl() {
  if (!G || !G.bills) return 0;
  const R = G.rak || {}; let l = 0;
  for (const b of G.bills) {
    const st = rakSt(b);
    if (['bf', 'domstol', 'kfm'].includes(st)) return 3;
    if (st === 'pam' || st === 'ink') l = Math.max(l, 2);
    else if (st === 'late' || st === 'tvist') l = Math.max(l, 1);
  }
  return R.ev ? 3 : l;
}
const folNeed = () => Math.max(0, Math.round(rakSum(rakOpen()) - G.money));
const folAmt = r => Math.min(Math.ceil(folNeed() / 100) * 100, clamp(Math.round((200 + r.f * 12) / 100) * 100, FOL().lendMin, FOL().lendMax));
const folDen = () => rakAnmUntil() + 1;

// ---- betalningsanmärkningen stänger dörrar ---------------------------------------------------------------------
function folDeny(key, o) {
  rakLetter({ id: 0, from: o.from }, key, { ...o, until: folDen() });
  toast(`Ansökan nekad – betalningsanmärkning. Brevet finns i Post.`, '⛔'); sfx('fail');
}
// jobb som kräver kreditkontroll
{
  const _oj = openJobPicker;
  openJobPicker = function (s) {
    _oj.apply(this, arguments);
    if (!rakAnmOn()) return;
    for (const b of $$('#mbox [data-c]')) {
      const k = b.dataset.c; if (!FOL().jobs.includes(k)) continue;
      const C = CAREERS[k]; b.textContent = 'Söka'; b.classList.add('fol-nej');
      const row = b.closest('.job'); if (row) { const sm = row.querySelector('small'); if (sm) sm.insertAdjacentHTML('beforeend', '<br><span class="fol-krav">⚠️ Kräver kreditkontroll</span>'); }
      b.onclick = e => { e.stopPropagation(); closeModal(); folDeny('jobNej', { job: `${C.t[0].toLowerCase()} (${C.n.toLowerCase()})`, from: C.n === 'Polis' ? 'Polismyndigheten' : `${C.n}bolaget Snabbfärd` }); };
    }
  };
}
// medlemskap i bostadsföreningen när man bjuder på ett hus
if (typeof boPlayerBid === 'function') {
  const _bb = boPlayerBid;
  boPlayerBid = function (A, a) {
    if (A && A.kind === 'hus' && rakAnmOn()) { folDeny('boNej', { hus: boTitle(A), from: 'Bostadsföreningen Ekbacken' }); return; }
    return _bb.apply(this, arguments);
  };
}
// mobilabonnemang: den som behöver en ny mobil när det finns en anmärkning får kontantkort
{
  const _rc = rakCtx;
  rakCtx = function () {
    const c = _rc.apply(this, arguments), R = G.rak || {};
    c.mobOk = rakAnmOn() && R.mobN != null ? Math.min(R.mobN, c.phones) : c.phones;
    return c;
  };
  const M = RAK.types.mobil;
  M.amt = c => 49 * (c.mobOk ?? c.phones) + FOL().kontant * Math.max(0, c.phones - (c.mobOk ?? c.phones));
}
function folMobil() {
  const R = rak(), n = hh().filter(s => stageIdx(s) >= 2);
  if (!rakAnmOn()) { R.mobN = null; R.mobNej = 0; return; }
  if (R.mobN == null) R.mobN = n.length;
  if (n.length > R.mobN && n.length > (R.mobNej || 0)) {
    R.mobNej = n.length;
    const who = n.slice().sort((a, b) => stageIdx(a) - stageIdx(b) || a.age - b.age)[0];
    rakLetter({ id: 0, from: 'Ringo Mobil' }, 'mobNej', { who: who ? who.name : 'en i familjen', pris: FOL().kontant, from: 'Ringo Mobil' });
  }
}

// ---- oro och stress -------------------------------------------------------------------------------------------
const FOL_MOOD = ['', 'skuld_oro', 'skuld_stress', 'skuld_kfm'];
function folMood() {
  const R = rak(), l = folLvl(), was = R.lvl || 0; R.lvl = l;
  for (const s of hh()) {
    if (!s.moodlets) continue;
    if (isAdult(s)) {
      const ml = hasTrait(s, 'glad') ? l - 1 : l;   // den gladlynta tar det lite lättare
      s.moodlets = s.moodlets.filter(m => !FOL_MOOD.includes(m.k) || m.k === FOL_MOOD[ml]);
      if (ml > 0) addMood(s, FOL_MOOD[ml]);
      if (l >= 2) needAdd(s, 'energi', -FOL().energy);  // sover sämre
      if (was >= 2 && l === 0) addMood(s, 'skuld_lattad');
    } else if (stageIdx(s) >= 1) {
      s.moodlets = s.moodlets.filter(m => m.k !== 'skuld_barn');
      if (l >= 3) addMood(s, 'skuld_barn');
    }
  }
}

// ---- lögner om ekonomin kan komma fram ------------------------------------------------------------------------
function folLies() { return Object.entries(G.rels || {}).filter(([k, r]) => r.ekLie); }
function folReveal(why, all) {
  const out = [];
  for (const [k, r] of folLies()) {
    if (!all && !chance(FOL().reveal)) continue;
    const liar = sxP(r.ekLie.by), other = sxP(+k.split('|').find(x => x !== String(r.ekLie.by)));
    r.ekLie = null; if (!liar || !other) continue;
    r.f = clamp(r.f - 15, -100, 100); r.ekTold = liar.id;
    if (liar.role === 'hh') addMood(liar, 'skuld_avslojad');
    if (other.role === 'hh') addMood(other, 'skuld_svek');
    else if (typeof nlRemember === 'function') nlRemember(other, liar, 'ljog', `${liar.name} ljög om pengarna`, 1.2);
    out.push(other.name);
  }
  if (out.length) {
    const s = out.length === 1 ? out[0] : out.slice(0, -1).join(', ') + ' och ' + out[out.length - 1];
    toast(`${s} fick veta sanningen om skulderna ${why}. Lögnen kom fram.`, '🤥');
    logEv(`Lögnen om ekonomin kom fram (${s}).`);
  }
  return out;
}

// ---- rykten när grannarna ser Kronofogden ---------------------------------------------------------------------
if (typeof NL_RY !== 'undefined') {
  NL_RY.kfm = { v: -1, saft: 65, p: .8, t: ['Kronofogden var hemma hos {a}', '{a} har stora skulder hos Kronofogden', '{a} har förlorat allt och kan inte betala någonting'] };
  NL_RY.avhys = { v: -1, saft: 75, p: .9, t: ['{a} blev avhyst från sitt hus', '{a} fick flytta för att de inte betalade', '{a} blev utkastad med polis och allt'] };
  if (typeof NL_RY_TAG !== 'undefined') Object.assign(NL_RY_TAG, { kfm: 'skuld', avhys: 'skuld' });
}
function folSeen(k) {
  if (typeof nlRyStart !== 'function' || !G.npcs) return;
  const a = hh().find(x => isAdult(x) && present(x)) || hh().find(isAdult); if (!a) return;
  const pool = G.npcs.filter(n => isAdult(n) && !G.sims.includes(n)), saw = [];
  for (let i = 0; i < FOL().seen && pool.length; i++) saw.push(pool.splice(rnd(pool.length), 1)[0]);
  const R = saw.length ? nlRyStart(k, a, null, saw[0]) : null;
  if (R) for (const n of saw.slice(1)) R.hord[n.id] = { t: G.t, ver: 0, tror: 1, fran: null };
  if (saw.length) {
    const names = saw.map(n => n.name).join(' och ');
    if (typeof nlLog === 'function') nlLog('⚖️', `${names} såg Kronofogden hos familjen ${G.name}.`, saw.map(n => n.id).concat(a.id), 'rykte');
    toast(`${names} såg Kronofogdens bil utanför. Snart pratar hela kvarteret om det.`, '🗣️');
  }
  folReveal(k === 'avhys' ? 'när familjen blev avhyst' : 'när Kronofogden kom', true);
}
{
  const _ks = kfmSeize; kfmSeize = function () { const r = _ks.apply(this, arguments); try { folSeen('kfm'); } catch (e) { console.warn(e); } return r; };
  const _en = evictNow; evictNow = function () { const had = !!rak().ev; const r = _en.apply(this, arguments); if (had) try { folSeen('avhys'); } catch (e) { console.warn(e); } return r; };
}

// ---- varje morgon ---------------------------------------------------------------------------------------------
{
  const _rp = rakPost;
  rakPost = function () {
    const R = rak(), day0 = R.day;
    _rp.apply(this, arguments);
    if (R.day === day0) return;
    folMobil(); folMood();
    if (folLvl() >= 2) folReveal('');
  };
}

// ---- sociala val ----------------------------------------------------------------------------------------------
const FOL_ACTS = [
  { id: 'skuld_lana', n: 'Be om att låna pengar', e: '🙏', g: 'Be om', f: 0, soc: 6, risk: .25, noAuto: 1, nohalf: 1,
    req: (r, a, b) => a.role === 'hh' && b.role !== 'hh' && isAdult(a) && isAdult(b) && r.f >= 30 && !r.debt && folLvl() >= 1 && folNeed() > 0,
    p: (a, b, r) => .25 + r.f / 140 + (r.ekTold ? .2 : 0) + (hasTrait(b, 'glad') ? .1 : 0) + (r.bff ? .15 : 0) - (r.paid === -1 ? .3 : 0) - (r.ekLie ? .1 : 0),
    fx: (a, b, r, ok) => {
      if (!ok) { r.f = clamp(r.f - 3, -100, 100); sxToast(`${b.name} skruvar på sig: "Jag har tyvärr inte så mycket själv just nu."`, '🙏', a, b); return; }
      const amt = folAmt(r); r.debt = { who: a.id, amt, t: G.t }; r.ekTold = r.ekTold || a.id; earn(amt); sxMood(a, 'sx_skuld');
      sxToast(`${b.name} lånar ut ${kr(amt)} till ${a.name}. Betala tillbaka inom fem dagar, annars blir det surt.`, '🙏', a, b);
    } },
  { id: 'skuld_erk', n: 'Erkänna skulderna', e: '🫣', g: 'Stöd', f: 4, soc: 10, noAuto: 1, nohalf: 1,
    req: (r, a, b) => a.role === 'hh' && isAdult(a) && isAdult(b) && r.met && folLvl() >= 1 && !r.ekTold,
    p: (a, b, r) => .55 + r.f / 200 + (partnersOf(a).includes(b.id) ? .15 : 0) - (r.ekLie ? .25 : 0),
    fx: (a, b, r, ok) => {
      const lied = !!r.ekLie; r.ekLie = null; r.ekTold = a.id;
      if (ok) {
        sxMood(a, 'skuld_berattat');
        if (b.role === 'hh') sxMood(b, 'skuld_stod');
        sxToast(lied ? `${a.name} erkänner att det inte var sant förut. ${b.name} suckar men förstår: "Bra att du säger det nu."` : `${b.name} lyssnar och lovar att hjälpa till: "Vi löser det här tillsammans."`, '🫣', a, b);
      } else {
        r.f = clamp(r.f - 5, -100, 100); sxMood(a, 'skuld_skam');
        sxToast(`${b.name} blir besviken: "Varför har du inte sagt något förut?"`, '🫣', a, b);
        if (b.role !== 'hh' && typeof nlRyStart === 'function' && chance(.35)) nlRyStart('obetalt', a, b, b);
      }
    } },
  { id: 'skuld_ljug', n: 'Ljuga om ekonomin', e: '🤥', g: 'Drama', f: 1, soc: 6, risk: .2, noAuto: 1, nohalf: 1,
    req: (r, a, b) => a.role === 'hh' && isAdult(a) && isAdult(b) && r.met && folLvl() >= 1 && !r.ekLie && !r.ekTold,
    p: (a, b, r) => .7 + ((a.skills && a.skills.charm) || 0) / 40 - (b.pers ? b.pers.nyfiken / 400 : .12) - (folLvl() >= 3 ? .25 : 0) - (partnersOf(a).includes(b.id) ? .15 : 0),
    fx: (a, b, r, ok) => {
      if (ok) { r.ekLie = { by: a.id, t: G.t }; sxToast(`"Allt är bra med ekonomin!" ${b.name} tror på det. Men lögner har en tendens att komma fram…`, '🤥', a, b); return; }
      r.f = clamp(r.f - 8, -100, 100); r.ekTold = a.id;
      if (b.role !== 'hh' && typeof nlRemember === 'function') nlRemember(b, a, 'ljog', `${a.name} ljög om pengarna`, 1);
      else sxMood(b, 'skuld_svek');
      sxToast(`${b.name} genomskådar det: "Jag har sett breven från inkasso."`, '🤥', a, b);
    } }
];
SOCIAL.splice(Math.max(0, SOCIAL.findIndex(x => x.id === 'brak')), 0, ...FOL_ACTS);

// ---- händelse: gräl om räkningarna ----------------------------------------------------------------------------
Object.assign(EVENTS, {
  skuld_gral: {
    t: 'Gräl om räkningarna', w: RAK.folj.gral, cd: 5,
    who: s => isAdult(s) && folLvl() >= 2 && (() => { const p = partnerOf(s); return p && p.role === 'hh' && rel(s, p).ekTold !== s.id; })(),
    text: s => `${partnerOf(s).name} har hittat ett brev från ${folLvl() >= 3 ? 'Kronofogden' : 'inkassobolaget'} i hallen. "Vad är det här? Varför har du inte sagt något?"`,
    opts: [
      { n: 'Erkänna allt och göra en plan', hint: 'Ärlighet lönar sig', w: s => 2 + T(s, 'prydlig', 'ambitios'), fn: s => { const p = partnerOf(s), r = rel(s, p); r.ekLie = null; r.ekTold = s.id; r.f = clamp(r.f + 4, -100, 100); addMood(s, 'skuld_berattat'); addMood(p, 'skuld_stod'); return `${s.name} berättar om alla räkningar. Det blir tyst en stund, sedan sätter de sig vid köksbordet och skriver en lista över vad som ska betalas först.`; } },
      { n: '"Det är bara ett misstag"', hint: 'En lögn kan komma fram senare', w: s => 1 + T(s, 'skamtare', 'slarvig'), fn: s => { const p = partnerOf(s), r = rel(s, p); if (chance(.5)) { r.ekLie = { by: s.id, t: G.t }; return `${p.name} köper förklaringen, för den här gången.`; } r.f = clamp(r.f - 10, -100, 100); r.ekTold = s.id; addMood(p, 'skuld_svek'); addMood(s, 'lan_grall'); return `${p.name} tror inte på det: "Det står ditt namn på brevet!" Det blir ett stort gräl.`; } },
      { n: 'Skylla på den andra', hint: 'Det blir värre', w: s => 1 + T(s, 'klantig') * 2, fn: s => { const p = partnerOf(s), r = rel(s, p); r.f = clamp(r.f - 12, -100, 100); r.r = clamp((r.r || 0) - 6, -100, 100); addMood(s, 'lan_grall'); addMood(p, 'lan_grall'); return `"Det är du som handlar för mycket!" Dörrar smäller och ingen säger något mer den kvällen.`; } }
    ]
  }
});

Object.assign(MOODLETS, {
  skuld_oro: { n: 'Oroar sig för räkningarna', v: -6, emo: 'obekvam', dur: 1500 },
  skuld_stress: { n: 'Stressad över skulderna', v: -12, emo: 'obekvam', dur: 1500 },
  skuld_kfm: { n: 'Ligger sömnlös över Kronofogden', v: -20, emo: 'ledsen', dur: 1500 },
  skuld_barn: { n: 'Märker att föräldrarna är oroliga', v: -6, emo: 'ledsen', dur: 1500 },
  skuld_lattad: { n: 'Skulderna är betalda', v: 12, emo: 'glad', dur: 1440 },
  skuld_berattat: { n: 'Lättad att ha berättat om skulderna', v: 8, emo: 'glad', dur: 720 },
  skuld_stod: { n: 'Vill hjälpa till med ekonomin', v: 2, emo: 'glad', dur: 480 },
  skuld_skam: { n: 'Skäms över skulderna', v: -8, emo: 'ledsen', dur: 720 },
  skuld_svek: { n: 'Blev lurad om ekonomin', v: -14, emo: 'arg', dur: 1440 },
  skuld_avslojad: { n: 'Lögnen om pengarna kom fram', v: -12, emo: 'ledsen', dur: 1440 }
});
