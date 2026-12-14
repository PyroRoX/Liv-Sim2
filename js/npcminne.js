/* Liv_Sim 2 – NPC-liv steg 3: minnen.
   Varje granne sparar ett begränsat antal minnen om andra ("Ebba lånade pengar och betalade aldrig").
   Ett minne har en riktning (bra/dåligt) och en styrka som bleknar över tid. Svaga minnen bleknar på några
   dagar, starka sitter i i veckor. Summan av minnena om en person blir en "grundinställning" som gillar-värdet
   glider mot, och som färgar varje nytt möte. Minnen uppstår bara ur sådant som faktiskt hänt mellan två
   personer: gräl, vänskap, lån, tröst, lögner och det familjen gör mot grannen. */
'use strict';

const NL_MEM_MAX = 12;
// sorter av minnen: e = ikon, v = bra (+1) eller dåligt (-1), s = startstyrka
const NL_MK = {
  mote: { e: '👋', v: 1, s: 12 },
  van: { e: '🤝', v: 1, s: 35 },
  bastis: { e: '💛', v: 1, s: 60 },
  karlek: { e: '💘', v: 1, s: 55 },
  gral: { e: '💢', v: -1, s: 22 },
  ovan: { e: '😒', v: -1, s: 40 },
  fiende: { e: '⚔️', v: -1, s: 65 },
  sams: { e: '🕊️', v: 1, s: 25 },
  trost: { e: '🫂', v: 1, s: 40 },
  lan: { e: '💸', v: 1, s: 20 },
  betalt: { e: '💰', v: 1, s: 35 },
  obetalt: { e: '💸', v: -1, s: 75 },
  ljog: { e: '🤥', v: -1, s: 50 },
  spel_bra: { e: '😊', v: 1, s: 20 },
  spel_elak: { e: '😠', v: -1, s: 30 }
};
function nlMems(n) { if (!n.nm) n.nm = []; return n.nm; }
// holder minns något om person `om`
function nlRemember(holder, om, k, txt, mul = 1) {
  if (!holder || !om || holder === om || !nlIsNpc(holder)) return null;
  const K = NL_MK[k] || { e: '💭', v: 0, s: 20 }, M = nlMems(holder), oid = om.id ?? om;
  // samma sak om samma person nyligen: förstärk i stället för att spara två gånger
  const same = M.find(m => m.om === oid && m.k === k && G.t - m.t < 2 * 1440);
  if (same) { same.s = Math.min(100, same.s + K.s * mul * .5); same.t = G.t; same.n = (same.n || 1) + 1; return same; }
  const m = { t: G.t, om: oid, k, txt, e: K.e, v: K.v, s: Math.min(100, K.s * mul) };
  M.push(m);
  if (M.length > NL_MEM_MAX) { M.sort((a, b) => b.s - a.s); M.length = NL_MEM_MAX; }
  return m;
}
// hur mycket holder:s minnen om `om` drar åt plus eller minus (-60 till 60)
function nlMemOp(holder, om) {
  if (!holder || !holder.nm) return 0; const oid = om.id ?? om; let v = 0;
  for (const m of holder.nm) if (m.om === oid) v += m.v * m.s;
  return clamp(v * .5, -60, 60);
}
// grundinställningen i paret: snittet av de två personernas minnen
function nlAnchor(a, b) {
  const xs = []; if (nlIsNpc(a)) xs.push(nlMemOp(a, b)); if (nlIsNpc(b)) xs.push(nlMemOp(b, a));
  return xs.length ? xs.reduce((p, q) => p + q, 0) / xs.length : 0;
}
// minnena bleknar: svaga fort, starka långsamt
function nlMemFade() {
  for (const n of G.npcs) {
    if (!n.nm || !n.nm.length) continue;
    for (const m of n.nm) m.s = m.s * (1 - (.12 * (1 - m.s / 105) ** 2 + .005)) - .1; // 75 → ~45 efter en månad, 12 → borta på ~12 dagar
    n.nm = n.nm.filter(m => m.s >= 4 && (npcById(m.om) || simById(m.om)));
  }
  // familjens relationer svalnar via samtalssystemet, men starka minnen håller emot
  for (const n of G.npcs) for (const s of hh()) {
    const op = nlMemOp(n, s); if (Math.abs(op) < 5) continue;
    const r = G.rels[relKey(n.id, s.id)]; if (!r) continue;
    if ((op > 0 && r.f < op) || (op < 0 && r.f > op)) r.f = clamp(r.f + (op - r.f) * .05, -100, 100);
  }
}
const nlFirst = n => n.name;

// ---- händelser som blir minnen ------------------------------------------------------------------------------
// trösklar från steg 2 (vänner, ovänner …) blir minnen hos båda
{
  const _lg = nlLog;
  nlLog = function (e, txt, ids, k) {
    _lg.apply(this, arguments);
    if (!ids || ids.length !== 2 || !NL_MK[k]) return;
    const a = npcById(ids[0]) || simById(ids[0]), b = npcById(ids[1]) || simById(ids[1]); if (!a || !b) return;
    const T = { van: 'Vi blev vänner', bastis: 'Vi blev bästa vänner', karlek: 'Vi blev förälskade', ovan: 'Vi blev ovänner', fiende: 'Vi blev fiender', sams: 'Vi blev sams igen' }[k] || txt;
    nlRemember(a, b, k, `${T} – ${nlFirst(b)}`); nlRemember(b, a, k, `${T} – ${nlFirst(a)}`);
  };
}
// möten: första mötet, gräl, tröst och lögner
{
  const _mt = nlMeet;
  nlMeet = function (a, b, w = 1, ctx) {
    const r0 = a && b && G.rels[relKey(a.id, b.id)], first = !(r0 && r0.k > 0);
    const gral = _mt.apply(this, arguments);
    if (!a || !b || a === b || a.stage === 'bebis' || b.stage === 'bebis') return gral;
    const fam = nlSameHome(a, b);
    if (first && !fam && ctx) { const where = ctx === 'hemma' ? 'hemma' : ctx === 'på jobbet' ? 'på jobbet' : PLACES[ctx] ? 'på ' + PLACES[ctx].n.toLowerCase() : ctx; nlRemember(a, b, 'mote', `Träffade ${nlFirst(b)} ${where}`); nlRemember(b, a, 'mote', `Träffade ${nlFirst(a)} ${where}`); }
    if (gral) { nlRemember(a, b, 'gral', `Grälade med ${nlFirst(b)}`); nlRemember(b, a, 'gral', `Grälade med ${nlFirst(a)}`); return gral; }
    const r = rel(a, b);
    // tröst: den ena mår dåligt, den andra bryr sig
    for (const [x, y] of [[a, b], [b, a]]) {
      if (x.nb && x.nb.humor < 38 && r.f > 20 && y.pers && chance(.35 + y.pers.social / 300)) {
        x.nb.humor = clamp(x.nb.humor + 12, 0, 100); r.f = clamp(r.f + 3, -100, 100);
        nlRemember(x, y, 'trost', `${nlFirst(y)} tröstade mig när jag mådde dåligt`);
      }
    }
    // lögner: oärliga ljuger ibland, och nyfikna kommer på dem
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!x.pers || !y.pers || !nlIsNpc(y) || x.pers.arlig > 45) continue;
      if (chance((45 - x.pers.arlig) / 1400) && chance(.25 + y.pers.nyfiken / 200)) {
        r.f = clamp(r.f - 10, -100, 100); nlRemember(y, x, 'ljog', `${nlFirst(x)} ljög för mig`);
        nlCheck(a, b, r, 'efter en lögn');
      }
    }
    return gral;
  };
}
// lån mellan grannar: den som är pank lånar av en vän som har det gott ställt.
// Ärliga betalar tillbaka, oärliga glömmer gärna bort det.
function nlLoans() {
  const L = nl().loans || (nl().loans = []), ag = nlAgents();
  // förfallna lån
  for (const ln of L.slice()) {
    if (G.t < ln.due) continue;
    const from = npcById(ln.from), to = npcById(ln.to);
    L.splice(L.indexOf(ln), 1); if (!from || !to) continue;
    const r = rel(from, to);
    if (ln.will && to.nb.ekonomi >= 15) {
      to.nb.ekonomi = clamp(to.nb.ekonomi - ln.amt, 0, 100); from.nb.ekonomi = clamp(from.nb.ekonomi + ln.amt, 0, 100);
      r.f = clamp(r.f + 4, -100, 100); nlRemember(from, to, 'betalt', `${nlFirst(to)} betalade tillbaka lånet`);
    } else if (ln.will && !ln.ext) { ln.ext = 1; ln.due = G.t + 2 * 1440; L.push(ln); }
    else {
      r.f = clamp(r.f - 18, -100, 100); nlRemember(from, to, 'obetalt', `${nlFirst(to)} lånade pengar och betalade aldrig`);
      nlLog('💸', `${nlName(to)} har inte betalat tillbaka pengarna hen lånade av ${nlName(from)}.`, [from.id, to.id], 'skuld');
      nlCheck(from, to, r, 'efter ett obetalt lån');
    }
  }
  // nya lån
  for (const to of ag) {
    if (!to.nb || to.nb.ekonomi > 25 || to.stage === 'tonaring' || L.some(l => l.to === to.id) || !chance(.15)) continue;
    const from = ag.find(x => x !== to && x.nb && x.nb.ekonomi > 50 && x.stage !== 'tonaring' && !nlSameHome(x, to) && (G.rels[relKey(x.id, to.id)] || {}).f >= 30);
    if (!from) continue;
    const amt = 20; to.nb.ekonomi += amt; from.nb.ekonomi -= amt;
    L.push({ from: from.id, to: to.id, amt, t: G.t, due: G.t + (3 + rnd(3)) * 1440, will: chance(.15 + to.pers.arlig / 110) });
    nlRemember(to, from, 'lan', `${nlFirst(from)} lånade ut pengar när jag var pank`);
  }
}

// ---- det familjen gör mot grannarna -----------------------------------------------------------------------------
{
  const _af = sxAfter;
  sxAfter = function (a, b, D, r, ok, f0) {
    _af.apply(this, arguments);
    const pair = nlIsNpc(b) && a.role === 'hh' ? [b, a] : nlIsNpc(a) && b.role === 'hh' ? [a, b] : null;
    if (!pair || !D) return;
    const [npc, s] = pair, df = r.f - f0, nm = String(D.n || '').toLowerCase();
    if (D.mean) nlRemember(npc, s, 'spel_elak', `${nlFirst(s)}: ${nm}`, clamp(Math.abs(D.f || 6) / 8, .6, 2.5));
    else if (ok && df >= 3) nlRemember(npc, s, 'spel_bra', `${nlFirst(s)}: ${nm}`, clamp(df / 4, .6, 2.5));
    else if (!ok && (D.risk || 0) >= .25) nlRemember(npc, s, 'gral', `${nlFirst(s)} försökte ${nm}, det blev pinsamt`, .7);
  };
}
if (typeof sxOweTick === 'function') {
  const _ow = sxOweTick;
  sxOweTick = function () {
    const before = {}; for (const k in G.rels) if (G.rels[k].owe) before[k] = { ...G.rels[k].owe };
    _ow.apply(this, arguments);
    for (const k in before) {
      const o = before[k], now = G.rels[k].owe, ids = k.split('|').map(Number);
      const who = sxP(o.who), other = sxP(ids.find(x => x !== o.who)); if (!who || !other) continue;
      if (!now) nlRemember(other, who, 'betalt', `${nlFirst(who)} betalade tillbaka lånet`);
      else if (now.nag > (o.nag || 0)) nlRemember(other, who, 'obetalt', `${nlFirst(who)} lånade pengar och har inte betalat tillbaka`, .5);
    }
  };
}

// ---- klockan ----------------------------------------------------------------------------------------------
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try {
      const m = Math.floor(G.t);
      if (m % 60 === 30) nlLoans();
      if (m % 1440 === 300) nlMemFade();
    } catch (e) { console.warn(e); }
  };
}

// ---- visa minnen --------------------------------------------------------------------------------------------
const nlMemOn = (holder, om) => (holder.nm || []).filter(m => om == null || m.om === (om.id ?? om)).sort((a, b) => b.s - a.s);
function nlMemHtml(list, max = 5) {
  return list.slice(0, max).map(m => `<span class="nlm ${m.v < 0 ? 'neg' : 'pos'}" style="opacity:${(.45 + m.s / 180).toFixed(2)}" title="Styrka ${Math.round(m.s)} · dag ${dayOf(m.t) + 1}">${m.e} ${esc(m.txt)}${m.n > 1 ? ` ×${m.n}` : ''}</span>`).join('');
}
// de starkaste minnena under varje granne i fliken Vardagen
function nlRowExtra(n) { const ms = nlMemOn(n); return ms.length ? `<div class="nlms">💭 ${nlMemHtml(ms, 3)}</div>` : ''; }
if (typeof sxRelModal === 'function') {
  const _rm = sxRelModal;
  sxRelModal = function (s, o) {
    _rm.apply(this, arguments);
    if (!o || !nlIsNpc(o)) return;
    const ms = nlMemOn(o, s), op = nlMemOp(o, s), anchor = [...document.querySelectorAll('#mbox h4')].find(h => /Intressen/.test(h.textContent)); if (!anchor) return;
    anchor.insertAdjacentHTML('beforebegin', `<h4>💭 Vad ${esc(o.name)} minns om ${esc(s.name)}</h4>${ms.length ? `<div class="nlms col">${nlMemHtml(ms, 6)}</div><p class="sub">Grundinställning: ${op > 20 ? '😊 Varm' : op > 5 ? '🙂 Positiv' : op < -20 ? '😠 Bitter' : op < -5 ? '😕 Sval' : '😐 Neutral'}</p>` : '<p class="sub">Inga särskilda minnen än.</p>'}`);
  };
}
