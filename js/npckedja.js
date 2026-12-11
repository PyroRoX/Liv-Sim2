/* Liv_Sim 2 – NPC-liv steg 5: händelsekedjor.
   En händelse ger en granne ett tillstånd (arbetslös, nedstämd, svartsjuk, firar …) och tillståndet gör vissa
   följdhändelser möjliga. Varje länk kräver alltså en logisk koppling till den förra. Exempel:
   förlorar jobbet → nedstämd → grälar med sambon → relationen sjunker → gör slut → nedstämd …
   eller: hör ett rykte om partnern → svartsjuk → konfronterar → (sant) gräl / (falskt) arg på den som spred det.
   Kedjorna sparas så att man kan följa dem steg för steg i fliken Vardagen. */
'use strict';

NL_MK.avund = { e: '😤', v: -1, s: 30 };
NL_MK.stod = { e: '🫶', v: 1, s: 55 };
NL_RY.sparken = { v: -1, saft: 40, p: .6, t: ['{a} har förlorat jobbet', '{a} fick sparken för att hen var lat', '{a} blev utkastad från jobbet av vakterna'] };
NL_RY.uppbrott = { v: 0, saft: 60, p: .8, t: ['{a} och {b} har gjort slut', '{a} och {b} har haft ett stort gräl och gjort slut', '{a} kastade ut {b}'] };
const NL_KS = { // tillstånd: ikon och namn
  arbetslos: ['💼', 'Arbetslös'], nedstamd: ['😞', 'Nedstämd'], svartsjuk: ['😠', 'Svartsjuk'], firar: ['🎉', 'Firar'], uppbrott: ['💔', 'Nyss gjort slut'], avundsjuk: ['😤', 'Avundsjuk']
};
const nlKs = n => n.ks || (n.ks = {});
const nlHas = (n, k) => !!(n && n.ks && n.ks[k]);
const nlPartnerOf = n => { const id = partnersOf(n)[0]; return id != null ? npcById(id) || simById(id) : null; };

// ---- kedjor -----------------------------------------------------------------------------------------------
function nlKds() { const W = nl(); if (!W.kd) W.kd = []; return W.kd; }
// lägger till en länk i personens pågående kedja (eller startar en ny)
function nlStep(n, e, txt, log, ids) {
  const K = nlKs(n), L = nlKds(); let ch = K.ch != null && L.find(c => c.id === K.ch && c.open);
  if (!ch) { const W = nl(); W.kdN = (W.kdN || 0) + 1; ch = { id: W.kdN, who: n.id, steps: [], open: 1, t: G.t }; L.unshift(ch); if (L.length > 30) L.length = 30; K.ch = ch.id; }
  const last = ch.steps[ch.steps.length - 1];
  if (last && last.txt === txt && G.t - last.t < 1440) last.n = (last.n || 1) + 1; else ch.steps.push({ t: G.t, e, txt });
  ch.t = G.t;
  if (log) nlLog(e, `${nlName(n)} ${txt.charAt(0).toLowerCase() + txt.slice(1)}.`, ids || [n.id], 'kedja');
  return ch;
}
function nlSet(n, k, data = {}) { nlKs(n)[k] = { t: G.t, ...data }; }
// tar bort ett tillstånd. När inga tillstånd finns kvar är kedjan avslutad.
function nlClear(n, k) {
  const K = nlKs(n); delete K[k];
  if (!Object.keys(NL_KS).some(x => K[x])) { const ch = nlKds().find(c => c.id === K.ch); if (ch) ch.open = 0; K.ch = null; }
}

// ---- rötter: händelser som startar kedjor --------------------------------------------------------------------
function nlLoseJob(n) {
  const C = CAREERS[n.wk.c], title = C ? C.t[n.wk.lvl] : 'jobbet'; n.wk = null;
  n.nb.humor = clamp(n.nb.humor - 30, 0, 100); n.nb.ekonomi = clamp(n.nb.ekonomi - 15, 0, 100);
  nlSet(n, 'arbetslos'); nlStep(n, '💼', `Förlorade jobbet som ${title.toLowerCase()}`, true);
  // kollegor eller familjen vet, och de kan börja prata
  const w = G.npcs.find(x => x !== n && nlSameHome(x, n) && stageIdx(x) >= 2) || nlAgents().find(x => x !== n && (G.rels[relKey(n.id, x.id)] || {}).k > 20);
  if (w) nlRyStart('sparken', n, null, w, true);
}
function nlPromote(n) {
  const C = CAREERS[n.wk.c]; if (!C || n.wk.lvl >= C.t.length - 1) return;
  n.wk.lvl++; n.nb.humor = clamp(n.nb.humor + 25, 0, 100); n.nb.ekonomi = clamp(n.nb.ekonomi + 20, 0, 100);
  nlSet(n, 'firar', { until: G.t + 2 * 1440 }); nlStep(n, '📈', `Blev befordrad till ${C.t[n.wk.lvl].toLowerCase()}`, true);
  // vännerna blir bjudna – och en ambitiös kollega som inte gillar hen blir avundsjuk
  const fr = nlAgents().filter(x => x !== n && !nlSameHome(x, n) && (G.rels[relKey(n.id, x.id)] || {}).f >= 35).slice(0, 3);
  for (const x of fr) { const r = rel(n, x); r.f = clamp(r.f + 4, -100, 100); r.lm = G.t; x.nb.humor = clamp(x.nb.humor + 6, 0, 100); }
  if (fr.length) nlStep(n, '🥂', `Bjöd ${fr.map(x => x.name).join(' och ')} på middag för att fira`);
  const rival = nlAgents().find(x => x !== n && x.wk && x.wk.c === n.wk.c && !x.wk.ret && x.pers.ambitios > 55 && (G.rels[relKey(n.id, x.id)] || { f: 0 }).f < 20);
  if (rival) {
    const r = rel(n, rival); r.f = clamp(r.f - 8, -100, 100); r.k = Math.max(r.k || 0, 15);
    nlSet(rival, 'avundsjuk', { om: n.id, until: G.t + 4 * 1440 }); nlRemember(rival, n, 'avund', `${n.name} fick befordran i stället för mig`);
    nlStep(rival, '😤', `Blev avundsjuk på ${n.name}, som fick befordran`, true, [rival.id, n.id]);
    nlCheck(n, rival, r, 'av avundsjuka');
  }
}
// en relation går sönder
function nlBreakUp(a, b, why) {
  nlInit(a); nlInit(b);
  const r = rel(a, b), was = r.st; r.st = 'ex'; r.r = (r.r || 0) * .3; r.f = Math.min(r.f, -10);
  for (const [x, y] of [[a, b], [b, a]]) {
    if (!nlIsNpc(x)) continue;
    x.nb.humor = clamp(x.nb.humor - 25, 0, 100); nlSet(x, 'uppbrott', { om: y.id, until: G.t + 5 * 1440 });
    nlStep(x, '💔', `${was === 'gift' ? 'Skilde sig från' : 'Gjorde slut med'} ${y.name}${why ? ' ' + why : ''}`, x === a, [a.id, b.id]);
  }
  nlRyStart('uppbrott', a, b, null, true);
}

// ---- följder: tillstånd som gör nästa händelse möjlig ----------------------------------------------------------
// nedstämda och svartsjuka tar ut det på dem de bor med
{
  const _mt = nlMeet;
  nlMeet = function (a, b, w = 1, ctx) {
    const gral = _mt.apply(this, arguments);
    try {
      if (gral || !a || !b || a === b || !nlIsNpc(a) || !nlIsNpc(b)) return gral;
      const r = G.rels[relKey(a.id, b.id)]; if (!r) return gral;
      const couple = ['partner', 'gift', 'forlovad'].includes(r.st), home = couple || nlSameHome(a, b);
      for (const [x, y] of [[a, b], [b, a]]) {
        const sad = nlHas(x, 'nedstamd') || nlHas(x, 'uppbrott'), jeal = nlHas(x, 'svartsjuk') && x.ks.svartsjuk.om === y.id, env = nlHas(x, 'avundsjuk') && x.ks.avundsjuk.om === y.id;
        // tröst från en vän kan bryta en nedstämd period
        if (sad && !home && r.f > 40 && chance(.25 + y.pers.social / 300)) {
          x.nb.humor = clamp(x.nb.humor + 15, 0, 100); const K = nlKs(x); K.trost = (K.trost || 0) + 1;
          if (K.trost === 1) { nlStep(x, '🫶', `Fick stöd av ${y.name}`); nlRemember(x, y, 'stod', `${y.name} fanns där när jag hade det tufft`); r.f = clamp(r.f + 6, -100, 100); }
          continue;
        }
        if (!((sad || jeal) && home) && !env) continue;
        const K0 = nlKs(x); if (K0.gd === dayOf()) continue; // högst ett sådant gräl per dag
        if (!chance(jeal ? .4 : env ? .15 : .15)) continue;
        K0.gd = dayOf();
        // grälet
        r.f = clamp(r.f - (6 + rnd(5)), -100, 100); x.nb.humor = clamp(x.nb.humor - 5, 0, 100); y.nb.humor = clamp(y.nb.humor - 8, 0, 100);
        nlRemember(y, x, 'gral', `${x.name} tog ut sitt dåliga humör på mig`); nlRemember(x, y, 'gral', `Grälade med ${y.name}`);
        const why = jeal ? 'om ryktet' : env ? 'om befordran' : nlHas(x, 'arbetslos') ? 'om pengarna' : 'om småsaker';
        nlStep(x, '💢', `Grälade med ${y.name} ${why}`);
        const K = nlKs(x); K.gr = (K.gr || []).filter(t => G.t - t < 4 * 1440); K.gr.push(G.t);
        if (couple && K.gr.length === 3) nlStep(x, '🌩️', `Grälar allt oftare med ${y.name}`, true, [x.id, y.id]);
        // relationen har sjunkit för långt: det tar slut
        if (couple && r.f < -15 && chance(.5)) { nlBreakUp(x, y, 'efter allt bråk'); break; }
        nlCheck(a, b, r, 'efter ett gräl');
      }
    } catch (e) { console.warn(e); }
    return gral;
  };
}
// svartsjuka: när en partner har hört ryktet (steg 4)
{
  const _lg = nlLog;
  nlLog = function (e, txt, ids, k) {
    _lg.apply(this, arguments);
    try {
      if (k === 'svartsjuka' && ids && ids.length === 2) {
        const li = npcById(ids[0]), sub = npcById(ids[1]) || simById(ids[1]); if (!li || !sub || nlHas(li, 'svartsjuk')) return;
        const R = nlRys().find(R => R.a === sub.id && (R.k === 'flort' || R.k === 'karlek') && R.hord[li.id]);
        nlSet(li, 'svartsjuk', { om: sub.id, ry: R ? R.id : null }); nlStep(li, '👂', `Hörde ryktet om ${sub.name} och ${R && nlP2(R.b) ? nlP2(R.b).name : 'någon annan'}`);
      }
      if (k === 'jobb' && ids && ids.length === 1) { const n = npcById(ids[0]); if (n && nlHas(n, 'arbetslos')) { const d = Math.max(1, Math.round((G.t - n.ks.arbetslos.t) / 1440)); nlStep(n, '📄', `Fick ett nytt jobb efter ${d} dag${d === 1 ? '' : 'ar'}`, false); nlClear(n, 'arbetslos'); } }
    } catch (er) { console.warn(er); }
  };
}
// ---- dagen: tillstånden utvecklas ---------------------------------------------------------------------------
function nlChainDay() {
  for (const n of nlAgents()) {
    if (!n.nb) continue; const K = nlKs(n);
    // rötter
    if (n.wk && !n.wk.ret && !K.arbetslos && G.t - (n.wkT || -1e9) > 10 * 1440 && chance(.004 + (n.nb.humor < 30 ? .008 : 0) + (n.pers.ambitios < 35 ? .006 : 0))) nlLoseJob(n);
    else if (n.wk && !n.wk.ret && !K.arbetslos && n.pers.ambitios > 50 && chance(.012 * n.pers.ambitios / 60 * (n.nb.humor > 50 ? 1.3 : .7))) nlPromote(n);
    // arbetslös: humöret sjunker dag för dag
    if (K.arbetslos) { n.nb.humor = clamp(n.nb.humor - 5, 0, 100); if (!K.nedstamd && n.nb.humor < 32) { nlSet(n, 'nedstamd'); nlStep(n, '😞', 'Blev nedstämd'); } }
    if (K.uppbrott && !K.nedstamd && n.nb.humor < 35) { nlSet(n, 'nedstamd'); nlStep(n, '😞', 'Blev nedstämd efter uppbrottet'); }
    // nedstämdheten släpper när livet blir bättre
    if (K.nedstamd && G.t - K.nedstamd.t > 1440 && (n.nb.humor > 55 || (n.nb.humor > 42 && G.t - K.nedstamd.t > 5 * 1440))) { nlStep(n, '🌤️', K.trost ? 'Mår bättre igen, tack vare vännerna' : 'Mår bättre igen'); delete K.trost; nlClear(n, 'nedstamd'); }
    // svartsjuk: konfrontationen
    if (K.svartsjuk && chance(.6)) {
      const sub = npcById(K.svartsjuk.om) || simById(K.svartsjuk.om), R = nlRys().find(x => x.id === K.svartsjuk.ry), r = sub && rel(n, sub);
      if (!sub || !r || !['partner', 'gift', 'forlovad'].includes(r.st)) nlClear(n, 'svartsjuk');
      else if (!R || R.sann) {
        r.f = clamp(r.f - 15, -100, 100); n.nb.humor = clamp(n.nb.humor - 15, 0, 100);
        nlStep(n, '😡', `Konfronterade ${sub.name} – ryktet var sant`, true, [n.id, sub.id]); nlRemember(n, sub, 'ljog', `${sub.name} var otrogen`, 1.4);
        nlClear(n, 'svartsjuk');
        if (r.f < -10 && chance(.6)) nlBreakUp(n, sub, 'efter otroheten'); else nlSet(n, 'nedstamd');
      } else {
        r.f = clamp(r.f + 5, -100, 100); nlStep(n, '😮‍💨', `Konfronterade ${sub.name} – det var bara ett rykte`);
        const src = nlP2(R.src); if (src && src !== n) { const rs = rel(n, src); rs.f = clamp(rs.f - 15, -100, 100); nlRemember(n, src, 'skvlogn', `${src.name} spred lögner om ${sub.name}`, 1.3); nlStep(n, '🐍', `Är arg på ${src.name}, som spred ryktet`, true, [n.id, src.id]); }
        nlClear(n, 'svartsjuk');
      }
    }
    for (const k of ['firar', 'uppbrott', 'avundsjuk']) if (K[k] && K[k].until && G.t > K[k].until) nlClear(n, k);
  }
}
{
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    try { if (Math.floor(G.t) % 1440 === 360) nlChainDay(); } catch (e) { console.warn(e); }
  };
}

// ---- visa ---------------------------------------------------------------------------------------------------
{
  const _re = nlRowExtra;
  nlRowExtra = function (n) {
    const ks = Object.keys(NL_KS).filter(k => nlHas(n, k)).map(k => `<span class="nlm neg">${NL_KS[k][0]} ${NL_KS[k][1]}</span>`).join('');
    return (ks ? `<div class="nlms">${ks}</div>` : '') + _re.apply(this, arguments);
  };
}
function nlKdHtml(list) {
  return list.map(c => { const n = nlP2(c.who); return `<div class="nlkd"><b>${n ? esc(nlName(n)) : '?'}</b>${c.open ? ' <small>pågår</small>' : ''}<p>${c.steps.map(s => `<span title="dag ${dayOf(s.t) + 1}">${s.e} ${esc(s.txt)}${s.n > 1 ? ` ×${s.n}` : ''}</span>`).join(' <i>→</i> ')}</p></div>`; }).join('');
}
{
  const _th = nlTabHtml;
  nlTabHtml = function () {
    const html = _th.apply(this, arguments), L = nlKds().filter(c => c.steps.length >= 2 && nlP2(c.who)).slice(0, 8);
    const sec = `<h4>🔗 Händelsekedjor</h4>${L.length ? `<div class="nlkds">${nlKdHtml(L)}</div>` : '<p class="sub">Inga kedjor än.</p>'}`;
    const i = html.indexOf('<h4>🗣️ Rykten'); return i < 0 ? html + sec : html.slice(0, i) + sec + html.slice(i);
  };
}
