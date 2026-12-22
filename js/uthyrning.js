/* Liv_Sim 2 – hyra ut egna hus i stan. Ett hus som familjen äger (men inte bor i) kan hyras ut:
   välj hyresnivå, en familj flyttar in efter några dagar och betalar hyran varje fredag (som lånen och räkningarna).
   Hyresgästens nöjdhet följer husets skick (renovera för att hålla dem kvar). Missnöjda hyresgäster
   betalar sent och flyttar till slut. Medan huset är uthyrt kan familjen inte flytta dit, gå dit,
   bygga om eller riva det.
   Sparas i G.city.own[tomt].hyr = { st: 'sok'|'bor', niva, sur, hyra, nojd, from, in, c0, tot }. */
'use strict';

const UH = {
  andel: .02,                                              // veckohyra = andel av husets värdering
  dag: 5,                                                  // fredag (weekday: 0 = söndag)
  niva: { lag: { n: 'Låg hyra', f: .85, vant: [1, 2], nojd: 90, pay: .995 }, normal: { n: 'Normal hyra', f: 1, vant: [2, 4], nojd: 78, pay: .98 }, hog: { n: 'Hög hyra', f: 1.2, vant: [4, 8], nojd: 62, pay: .95 } },
  slit: .08,                                               // extra slitage per dag med hyresgäst
  flytt: [[30, .15], [50, .04], [101, .008]]              // chans att flytta efter varje hyresdag, efter nöjdhet
};
// hyresgäster från när hyran var per månad (före v189): räkna om till veckohyra
function uhMig(E) { const H = E && E.hyr; if (H && H.st === 'bor' && !H.w) { H.w = 1; H.hyra = Math.max(150, Math.round(H.hyra * 7 / 30 / 10) * 10); if (H.skuld) H.skuld = Math.round(H.skuld * 7 / 30 / 10) * 10; } return E; }
const uhMigAll = () => { for (const E of Object.values((G && G.city && G.city.own) || {})) uhMig(E); };
const uhHelg = () => weekday() === 0 || weekday() === 6;
const uhE = i => uhMig((city().own || {})[i]);
const uhBor = i => { const E = uhE(i); return E && E.hyr && E.hyr.st === 'bor' ? E.hyr : null; };
const uhHyra = (i, niva) => Math.max(150, Math.round(slotVal(i) * UH.andel * UH.niva[niva || 'normal'].f / 10) * 10);
const uhNojdWord = n => n >= 80 ? 'mycket nöjda' : n >= 60 ? 'nöjda' : n >= 40 ? 'lite missnöjda' : 'missnöjda';
function uhSur() {
  const used = new Set([...households().map(h => h.sur), ...Object.values(city().own || {}).flatMap(E => E.hyr ? [E.hyr.sur, ...(E.hyr.sok || []).map(a => a.sur)] : [])]);
  const free = SURNAMES.filter(s => !used.has(s)); return pick(free.length ? free : SURNAMES);
}

// ---- hyra ut, sluta hyra ut ----------------------------------------------------------------------------------
function uhModal(i) {
  const E = uhE(i); if (!E || E.kind !== 'hus') return;
  const row = k => { const N = UH.niva[k]; return `<button class="cplace" data-n="${k}"><span>${k === 'lag' ? '🙂' : k === 'normal' ? '🏡' : '💰'}</span><b>${N.n} · ${kr(uhHyra(i, k))}/vecka</b><small>${k === 'lag' ? 'En hyresgäst hittas på 1–2 dagar. Mycket nöjda och betalar alltid.' : k === 'normal' ? 'En hyresgäst hittas på 2–4 dagar.' : 'Tar 4–8 dagar att hitta någon. Mindre nöjda, betalar ibland sent.'}</small></button>`; };
  modal(`<h2>🔑 Hyr ut ${esc(E.n)}</h2><p class="sub">Hyran betalas varje fredag. Huset slits lite snabbare med hyresgäster, och de trivs bäst i ett hus i fint skick (nu ${condWord(E.cond ?? 90).toLowerCase()}). Medan huset är uthyrt kan ni inte flytta dit, gå dit eller bygga om det.</p>
    <div class="cplaces">${['lag', 'normal', 'hog'].map(row).join('')}</div><div class="row end"><button id="uh-no">Avbryt</button></div>`);
  $('#uh-no').onclick = () => mkModal('own');
  $$('#mbox [data-n]').forEach(b => b.onclick = () => {
    const N = UH.niva[b.dataset.n];
    E.hyr = { st: 'sok', niva: b.dataset.n, from: dayOf(), in: dayOf() + N.vant[0] + rnd(N.vant[1] - N.vant[0] + 1) };
    ownChanged(); sfx('pop'); toast(`${E.n} är utannonserat. Någon brukar höra av sig inom ${N.vant[0]}–${N.vant[1]} dagar.`, '🔑'); mkModal('own');
  });
}
function uhStopp(i, why) {
  const E = uhE(i); if (!E || !E.hyr) return; const H = E.hyr;
  if (H.st === 'bor') {
    if (why === 'flytt') { notify(`🚚 Familjen ${H.sur} har flyttat från ${E.n}. De var ${uhNojdWord(H.nojd)}.${H.nojd < 50 ? ' Huset behöver nog renoveras.' : ''}`); news('🚚', `Familjen ${H.sur} har flyttat från ${E.n}.`); }
    else toast(`Familjen ${H.sur} har fått flytta ut från ${E.n}.`, '🔑');
    logEv(`Familjen ${H.sur} flyttade ut från ${E.n} efter ${dayOf() - H.from} dagar. Hyran gav ${kr(H.tot || 0)}.`);
  } else toast('Annonsen är borttagen.', '🔑');
  delete E.hyr; ownChanged();
}
// sorters hyresgäster: betalar (pay), sliter (slit), bryr sig om skicket (krav), trivs från början (nojd), önskar sig (ons)
const UH_TYP = {
  familj: { n: 'Barnfamilj', e: '👨‍👩‍👧', pay: 0, slit: 1.4, krav: 1, nojd: 5, ons: ['gunga', 'sandlada'], d: 'Stannar gärna länge, men barnen sliter på huset.' },
  par: { n: 'Par', e: '💑', pay: .01, slit: 1, krav: 1, nojd: 0, ons: ['grill', 'parasoll'], d: 'Lugna och pålitliga.' },
  student: { n: 'Studenter', e: '🎓', pay: -.04, slit: 1.6, krav: .5, nojd: 8, ons: ['grill'], d: 'Bryr sig inte så mycket om skicket, men sliter och betalar ibland sent.' },
  pension: { n: 'Pensionärer', e: '👵', pay: .015, slit: .6, krav: 1.4, nojd: -5, ons: ['blommor', 'bank_ute'], d: 'Betalar alltid och sliter lite, men vill ha det fint.' }
};
const uhTyp = H => UH_TYP[(H && H.typ) || 'par'] || UH_TYP.par;
function uhSokande(i) {
  const n = 2 + rnd(2), typer = Object.keys(UH_TYP).sort(() => Math.random() - .5), out = [], used = new Set();
  for (let k = 0; k < n; k++) { let sur = uhSur(); for (let g = 0; g < 5 && used.has(sur); g++) sur = uhSur(); used.add(sur); out.push({ sur, typ: typer[k % typer.length] }); }
  return out;
}
function uhInflytt(i, a) {
  const E = uhE(i), H = E.hyr, N = UH.niva[H.niva] || UH.niva.normal, typ = a ? a.typ : pick(Object.keys(UH_TYP));
  Object.assign(H, { st: 'bor', sur: a ? a.sur : uhSur(), typ, hyra: uhHyra(i, H.niva), nojd: clamp(N.nojd + UH_TYP[typ].nojd, 0, 100), from: dayOf(), c0: E.cond ?? 90, tot: 0, sok: null });
  H.w = 1;
  notify(`🔑 Familjen ${H.sur} har flyttat in i ${E.n}. Hyran är ${kr(H.hyra)} i veckan och betalas på fredagar.`);
  news('🔑', `Familjen ${H.sur} har flyttat in i ${E.n}, som familjen ${G.name} hyr ut.`);
  if (typeof krPost === 'function') krPost('🔑', `Familjen ${H.sur} flyttade in i ${E.n}.`, 'flytt');
  logEv(`Familjen ${H.sur} började hyra ${E.n} för ${kr(H.hyra)} i veckan.`);
  ownChanged();
}
// varje dag: inflyttning, nöjdhet och slitage; på fredagar hyran
function uhDag() {
  uhMigAll();
  const first = weekday() === UH.dag, paid = [];
  for (const [k, E] of Object.entries(city().own || {})) {
    const i = +k, H = E.hyr; if (!H) continue;
    if (E.kind !== 'hus') { delete E.hyr; continue; }
    if (H.st === 'sok') {
      if (dayOf() < H.in) continue;
      if (!H.sok) {
        H.sok = uhSokande(i);
        if (E.forv) { uhInflytt(i, H.sok.slice().sort((a, b) => uhPoang(b) - uhPoang(a))[0]); continue; }
        notify(`📨 ${H.sok.length} har sökt ${E.n}. Välj hyresgäst i Mäklaren under Uthyrning.`);
      } else if (dayOf() >= H.in + 5) { H.sok = null; H.in = dayOf() + 2; notify(`📨 De som sökte ${E.n} hittade annat. Nya sökande hör av sig om några dagar.`); }
      continue;
    }
    const T = uhTyp(H), c = E.cond = clamp((E.cond ?? 90) - UH.slit * T.slit, 5, 100);
    if (c > H.c0 + 10) { H.nojd = clamp(H.nojd + 15, 0, 100); notify(`🔨 Familjen ${H.sur} tackar för renoveringen av ${E.n}.`); }
    H.c0 = c;
    H.nojd = clamp(H.nojd + (c < 35 ? -1.2 : c < 50 ? -.6 : c > 75 ? .25 : 0) * (c > 75 ? 1 : T.krav) + (H.niva === 'hog' ? -.1 : 0), 0, 100);
    if (!first || H.from === dayOf()) continue;
    const N = UH.niva[H.niva] || UH.niva.normal, pay = N.pay + T.pay - (H.nojd < 40 ? .25 : 0);
    if (Math.random() < pay) { earn(H.hyra); H.tot = (H.tot || 0) + H.hyra; paid.push([H.sur, H.hyra]); }
    else { H.nojd = clamp(H.nojd - 3, 0, 100); notify(`⚠️ Familjen ${H.sur} i ${E.n} betalade inte hyran den här veckan.`); }
    const ch = UH.flytt.find(([n]) => H.nojd < n)[1];
    if (Math.random() < ch) uhStopp(i, 'flytt');
  }
  if (paid.length) notify(`🔑 Veckans hyra: ${kr(paid.reduce((a, p) => a + p[1], 0))} från ${paid.map(p => 'familjen ' + p[0]).join(', ')}.`);
}
{ const _bd = boDay; boDay = function () { const r = _bd.apply(this, arguments); try { uhDag(); } catch (e) { console.warn('uhDag', e); } return r; }; }

// ---- Mina bostäder: knapparna -------------------------------------------------------------------------------
{ const _oc = mkOwnCard; mkOwnCard = function (i, E) {
  if (i !== 'hem') uhMig(E); let h = _oc.apply(this, arguments); if (i === 'hem' || !E || E.kind !== 'hus') return h;
  const H = E.hyr, dis = H ? (H.st === 'bor' ? `Uthyrt till familjen ${H.sur}` : 'Huset är utannonserat') : '';
  if (dis) h = h.replace(/<button data-o="(move|build|self)" data-i="(\d+)" >/g, `<button data-o="$1" data-i="$2" disabled title="${esc(dis)}">`);
  const info = !H ? '' : H.st === 'bor' ? `<small>🔑 Uthyrt till familjen ${esc(H.sur)} · ${kr(H.hyra)}/vecka · ${uhNojdWord(H.nojd)}</small>` : `<small>🔑 Utannonserat för uthyrning</small>`;
  const btn = H ? `<button data-o="hyrstopp" data-i="${i}">${H.st === 'bor' ? '🚪 Säg upp hyresgästen' : '✖ Ta bort annonsen'}</button>` : `<button data-o="hyr" data-i="${i}">🔑 Hyr ut</button>`;
  return h.replace('<div class="bo-acts">', `${info}<div class="bo-acts">${btn}`);
}; }
{ const _oa = mkOwnAct; mkOwnAct = function (k, i) {
  if (k === 'hyr') return uhModal(i);
  if (k === 'hyrstopp') { const H = uhE(i) && uhE(i).hyr; if (H && H.st === 'bor') { modal(`<h2>🚪 Säga upp</h2><p>Säga upp familjen ${esc(H.sur)}? De flyttar direkt och ni får ingen mer hyra.</p><div class="row end"><button id="uh-nej">Avbryt</button><button id="uh-ja" class="primary">Säg upp</button></div>`); $('#uh-nej').onclick = () => mkModal('own'); $('#uh-ja').onclick = () => { uhStopp(i, 'upp'); mkModal('own'); }; return; } uhStopp(i, 'upp'); return mkModal('own'); }
  if (i !== 'hem' && uhE(i) && uhE(i).hyr && (k === 'move' || k === 'build' || k === 'self')) { toast('Huset är uthyrt. Säg upp hyresgästen först.', '🔑'); return; }
  if (k === 'sell' && uhBor(i)) toast(`Familjen ${uhBor(i).sur} flyttar ut när huset säljs.`, '🔑');
  return _oa.apply(this, arguments);
}; }
// när huset säljs eller rivs följer hyresgästen med ut
{ const _od = ownDemolish; ownDemolish = function (slot) { if (uhE(slot) && uhE(slot).hyr) { toast('Huset är uthyrt. Säg upp hyresgästen först.', '🔑'); hideMenu(); return; } return _od.apply(this, arguments); }; }
{ const _es = etStart; etStart = function (slot) { const H = uhE(slot) && uhE(slot).hyr; if (H) { hideMenu(); toast(H.st === 'bor' ? `Familjen ${H.sur} bor här. Ni kan inte bygga om ett uthyrt hus.` : 'Ta bort uthyrningsannonsen först.', '🔑'); return; } return _es.apply(this, arguments); }; }
{ const _cg = canGo; canGo = function (s, p) { if (p && String(p).startsWith('eget:')) { const H = uhBor(+String(p).slice(5)); if (H) return `Uthyrt till familjen ${H.sur}`; } return _cg.apply(this, arguments); }; }
{ const _pm = placeMenu; placeMenu = function (id, sx, sy) {
  const P = PLACES[id], H = P && P.own != null && uhE(P.own) && uhE(P.own).hyr; if (!H) return _pm.apply(this, arguments);
  const _sh = showMenu; showMenu = function (x, y, title, items) {
    items.unshift(H.st === 'bor' ? { n: `Uthyrt till familjen ${H.sur} · ${kr(H.hyra)}/vecka · ${uhNojdWord(H.nojd)}`, e: '🔑', dis: true, fn: () => { } } : { n: 'Utannonserat för uthyrning', e: '🔑', dis: true, fn: () => { } });
    for (const it of items) if (/Bygg och inred|Flytta hit|Riv bygget/.test(it.n)) { it.dis = true; it.fn = () => { }; }
    return _sh.call(this, x, y, title, items);
  };
  try { return _pm.apply(this, arguments); } finally { showMenu = _sh; }
}; }

// ---- hyresgästerna syns i stan: ljus i fönstren när de är hemma, och ute på gården ibland --------------------
const uhHemma = (h = hourOf()) => uhHelg() ? !(h >= 11 && h < 15) : (h < 8 || h >= 16.5);
const uhUte = (h = hourOf()) => !['regn', 'sno'].includes(G.weather) && (uhHelg() ? (h >= 10 && h < 11) || (h >= 15 && h < 19.5) : h >= 16.5 && h < 19.5);
{ const _ob = ownBld; ownBld = function (slot, E, side) {
  const B = _ob.apply(this, arguments); if (!B || side || !E || E.kind !== 'hus') return B;
  const id = ownId(slot);
  B.lit = () => { const H = E.hyr; if (H && H.st === 'bor') { const h = hourOf(); return uhHemma(h) && !(h >= 23.5 || h < 6); } return hh().some(s => s.awayKind === 'stad' && s.trip && s.trip.p === id); };
  return B;
}; }
{ const _fp = folkPrims; folkPrims = function (list) {
  const r = _fp.apply(this, arguments);
  try {
    const ref = { k: 'deco' }, rt = R.time, h = hourOf(); if (!uhUte(h)) return r;
    for (const [k, E] of Object.entries(city().own || {})) {
      const H = E.hyr, L = HOME_SLOTS[+k]; if (!H || H.st !== 'bor' || !L) continue;
      const B = ownBld(+k, E); if (!B) continue;
      const seed = Math.floor(hash(H.sur.length * 31 + +k, 5) * 1000), cyc = Math.floor(G.t / 40);
      if (hash(seed, cyc) > .7) continue;                                     // ibland inne
      const D = (B.doors || []).find(q => q.side === (L.face > 0 ? 's' : 'n')), dx = B.x + (D ? D.at : B.w / 2), fy = L.face > 0 ? B.y + B.d + 1 : B.y - 1, out = L.face > 0 ? 1 : -1;
      const ppl = [[300 + seed % 97, dx + .9, fy + .3 * out, 0], [400 + seed % 89, 0, 0, 1]];
      if (hash(seed + 1, cyc) < .35) ppl.pop();                                // ibland bara en ute
      for (const [pk, x0, y0, walk] of ppl) {
        const nn = H.ids && G.npcs.find(n => n.id === H.ids[walk ? 1 : 0]), lk = nn ? lookCol(nn) : {};
        let x = x0, y = y0, dir = [-1, out * .3];
        if (walk) { const span = Math.max(2, B.w - 2), u = (rt * .25 + hash(seed, 3) * 9) % (span * 2), back = u > span; x = B.x + 1 + (back ? span * 2 - u : u); y = fy + .8 * out; dir = [back ? -1 : 1, 0]; }
        P1(list, ref, x - .2, y - .2, x + .2, y + .2, 40, c => person(c, x, y, pk, walk ? rt : 0, { s: 1.35, walk, dir, talk: !walk && Math.floor(rt / 2) % 2, ...lk }));
      }
    }
  } catch (e) { tyst(e); }
  return r;
}; }

// ---- knacka på: prata med hyresgästerna, bjuda på fika, påminna om hyran och fixa deras önskemål ---------------
const UH_ONSK = [['grill', 'en grill på gården'], ['gunga', 'en gunga till barnen'], ['sandlada', 'en sandlåda till barnen'], ['parasoll', 'ett parasoll på gården'], ['bank_ute', 'en bänk utanför huset'], ['blommor', 'blommor vid huset']];
const uhOnskTxt = t => (UH_ONSK.find(([k]) => k === t) || [t, OBJ[t].n.toLowerCase()])[1];
const uhOnskPris = t => (OBJ[t].pr || 0) + 150;
// en ledig plats framför huset (söder om väggen i layouten, inte framför dörren)
function uhPlats(def, t) {
  const O = OBJ[t], D = (def.doors || []).find(q => q.side === 's'), yard = def.yard || [];
  const busy = (u, v) => yard.some(([t2, u2, v2, r2 = 0]) => { const P = OBJ[t2]; if (!P) return false; const [w2, d2] = r2 & 1 ? [P.d, P.w] : [P.w, P.d]; return u < u2 + w2 && u + O.w > u2 && v < v2 + d2 && v + O.d > v2; });
  for (const v of [def.d, def.d + 1]) for (let u = 0; u + O.w <= def.w; u++) {
    if (D && u < D.at + 1 && u + O.w > D.at - 1) continue;
    if (!busy(u, v)) return [u, v];
  }
  return null;
}
function uhNyOnskan(E) {
  const H = E.hyr, has = new Set((E.def.yard || []).map(r => r[0]));
  const c = UH_ONSK.filter(([t]) => !has.has(t) && uhPlats(E.def, t)); if (!c.length) return;
  const fav = c.filter(([t]) => uhTyp(H).ons.includes(t));
  H.ons = { t: pick(fav.length && chance(.75) ? fav : c)[0], d: dayOf() };
}
function uhKnacka(i) {
  const E = uhE(i), H = E && E.hyr; if (!H || H.st !== 'bor') return; hideMenu();
  if (!uhHemma()) { toast(`Ingen öppnar hos familjen ${H.sur}. De är nog på jobbet.`, '🚪'); return; }
  const fikaOk = !H.fika || dayOf() - H.fika >= 7, ons = H.ons && UH_ONSK.find(([t]) => t === H.ons.t), skuld = H.skuld || 0;
  const sag = H.nojd >= 80 ? 'Vi trivs jättebra här! Tack för att ni är så bra hyresvärdar.' : H.nojd >= 60 ? 'Vi trivs bra, det är ett fint hus.' : H.nojd >= 40 ? 'Det är okej, men huset börjar bli lite slitet.' : 'Ärligt talat trivs vi inte. Huset behöver verkligen fixas.';
  modal(`<h2>🚪 Familjen ${esc(H.sur)}</h2><p class="sub">${esc(E.n)} · bott här ${dayOf() - H.from} dagar · ${kr(H.hyra)} i veckan</p>
    <p>”${sag}${ons ? ` Förresten, vi skulle gärna vilja ha ${ons[1]}.` : ''}”</p>
    <div class="cplaces">
      <button class="cplace" data-u="fika" ${fikaOk && G.money >= 60 ? '' : 'disabled'}><span>🍰</span><b>Bjud på fika · 60 kr</b><small>${fikaOk ? 'De blir gladare av lite omtanke.' : 'Ni fikade nyss. Vänta en vecka.'}</small></button>
      ${ons ? `<button class="cplace" data-u="ons" ${G.money >= uhOnskPris(ons[0]) ? '' : 'disabled'}><span>🛠️</span><b>Fixa ${esc(OBJ[ons[0]].n.toLowerCase())} · ${kr(uhOnskPris(ons[0]))}</b><small>Ni köper och ställer ut det åt dem. De blir mycket nöjdare.</small></button>` : ''}
      ${skuld ? `<button class="cplace" data-u="hyra"><span>💸</span><b>Påminn om hyran · ${kr(skuld)}</b><small>De är skyldiga hyra. De kanske betalar, men blir lite sura.</small></button>` : ''}
    </div><div class="row end"><button id="uh-hej">Hejdå</button></div>`);
  $('#uh-hej').onclick = closeModal;
  $$('#mbox [data-u]').forEach(b => b.onclick = () => {
    const k = b.dataset.u;
    if (k === 'fika' && spend(60)) { H.fika = dayOf(); H.nojd = clamp(H.nojd + 6, 0, 100); for (const s of hh().filter(isAdult)) s.needs && (s.needs.socialt = clamp((s.needs.socialt || 0) + 8, 0, 100)); toast(`Ni fikade med familjen ${H.sur}. De var glada för besöket.`, '🍰'); }
    if (k === 'ons') {
      const t = H.ons.t, at = uhPlats(E.def, t); if (!at) { toast('Det finns ingen plats för det framför huset.', '📏'); delete H.ons; return closeModal(); }
      if (!spend(uhOnskPris(t))) return;
      (E.def.yard = E.def.yard || []).push([t, at[0], at[1], 0]); E.pr += OBJ[t].pr || 0; delete H.ons;
      H.nojd = clamp(H.nojd + 12, 0, 100); ownChanged(); toast(`Familjen ${H.sur} har fått ${uhOnskTxt(t)}. De är jätteglada!`, '🛠️');
    }
    if (k === 'hyra') {
      if (Math.random() < .55 + H.nojd / 250) { earn(skuld); H.tot = (H.tot || 0) + skuld; H.skuld = 0; H.nojd = clamp(H.nojd - 2, 0, 100); toast(`Familjen ${H.sur} betalade de ${kr(skuld)} de var skyldiga.`, '💸'); }
      else { H.nojd = clamp(H.nojd - 5, 0, 100); toast(`Familjen ${H.sur} kan inte betala just nu och blev sura.`, '😠'); }
    }
    closeModal();
  });
}
// önskemål och skulder: ny önskan ibland på hyresdagen, en gammal önskan gör dem missnöjda
{ const _ud = uhDag; uhDag = function () {
  const first = weekday() === UH.dag, before = {};
  for (const [k, E] of Object.entries(city().own || {})) if (E.hyr && E.hyr.st === 'bor') before[k] = E.hyr.tot || 0;
  _ud.apply(this, arguments);
  for (const [k, E] of Object.entries(city().own || {})) {
    const H = E.hyr; if (!H || H.st !== 'bor' || before[k] == null) continue;
    if (first && H.from !== dayOf()) {
      if ((H.tot || 0) === before[k]) H.skuld = (H.skuld || 0) + H.hyra;          // hyran kom inte
      if (!H.ons && chance(.08)) { uhNyOnskan(E); if (H.ons) notify(`🚪 Familjen ${H.sur} i ${E.n} har ett önskemål. Knacka på och fråga.`); }
    }
    if (H.ons && dayOf() - H.ons.d > 30) H.nojd = clamp(H.nojd - .2, 0, 100);
  }
}; }
{ const _pm = placeMenu; placeMenu = function (id, sx, sy) {
  const P = PLACES[id], H = P && P.own != null && uhBor(P.own); if (!H) return _pm.apply(this, arguments);
  const _sh = showMenu; showMenu = function (x, y, title, items) { items.splice(1, 0, { n: `Knacka på hos familjen ${H.sur}${H.ons ? ' (har ett önskemål)' : ''}`, e: '🚪', fn: () => uhKnacka(P.own) }); return _sh.call(this, x, y, title, items); };
  try { return _pm.apply(this, arguments); } finally { showMenu = _sh; }
}; }

// ---- vräkning och Kronofogden: hyresgäster som inte betalar -------------------------------------------------------
// Efter två obetalda veckohyror kan man säga upp hyresgästen för obetald hyra: de har 7 dagar på sig att flytta.
// Skulden som finns kvar när någon flyttar går till Kronofogden (avgift 300 kr), som driver in en del i taget
// på fredagar i upp till tio veckor. Det som inte har kommit in då skrivs av.
const UH_KF = { avgift: 300, frist: 7, veckor: 10, chans: .5, del: .3 };
const uhKrav = () => { const C = city(); if (!C.uhKrav) C.uhKrav = []; return C.uhKrav; };
const uhKanVraka = H => H && H.st === 'bor' && !H.vrak && (H.skuld || 0) >= H.hyra * 2;
function uhVrak(i) {
  const E = uhE(i), H = E && E.hyr; if (!uhKanVraka(H)) return;
  H.vrak = dayOf() + UH_KF.frist; H.nojd = 0;
  notify(`⚖️ Familjen ${H.sur} har sagts upp från ${E.n} för obetald hyra. De måste flytta inom ${UH_KF.frist} dagar.`);
  news('⚖️', `Familjen ${H.sur} vräks från ${E.n} efter obetalda hyror.`);
  if (typeof krPost === 'function') krPost('⚖️', `Familjen ${H.sur} vräktes från ${E.n} för obetald hyra.`, 'flytt');
  logEv(`Familjen ${G.name} sa upp familjen ${H.sur} för ${kr(H.skuld)} i obetald hyra.`);
}
{ const _st = uhStopp; uhStopp = function (i, why) {
  const E = uhE(i), H = E && E.hyr;
  if (H && H.st === 'bor' && why === 'vrakt') { notify(`🚚 Familjen ${H.sur} har flyttat från ${E.n}. Huset är ledigt att hyra ut igen.`); logEv(`Familjen ${H.sur} vräktes från ${E.n}.`); delete E.hyr; ownChanged(); }
  else _st.apply(this, arguments);
  if (H && H.st === 'bor' && (H.skuld || 0) > 0) {
    const fee = Math.min(UH_KF.avgift, Math.max(0, G.money)); if (fee) spend(fee);
    uhKrav().push({ sur: H.sur, hus: E.n, belopp: H.skuld, kvar: H.skuld, from: dayOf() });
    notify(`⚖️ Skulden på ${kr(H.skuld)} från familjen ${H.sur} har lämnats till Kronofogden (avgift ${kr(UH_KF.avgift)}).`);
  }
}; }
{ const _ud = uhDag; uhDag = function () {
  _ud.apply(this, arguments);
  for (const [k, E] of Object.entries(city().own || {})) { const H = E.hyr; if (H && H.st === 'bor' && H.vrak && dayOf() >= H.vrak) uhStopp(+k, 'vrakt'); }
  if (weekday() !== UH.dag) return;
  const L = uhKrav();
  for (const K of L.slice()) {
    if (chance(UH_KF.chans)) {
      const del = Math.min(K.kvar, Math.max(200, Math.round(K.kvar * UH_KF.del / 10) * 10)); K.kvar -= del; earn(del);
      notify(K.kvar > 0 ? `⚖️ Kronofogden har drivit in ${kr(del)} från familjen ${K.sur}. Kvar: ${kr(K.kvar)}.` : `⚖️ Kronofogden har drivit in resten från familjen ${K.sur}. Hela skulden på ${kr(K.belopp)} är betald.`);
    }
    if (K.kvar <= 0) L.splice(L.indexOf(K), 1);
    else if (dayOf() - K.from >= UH_KF.veckor * 7) { L.splice(L.indexOf(K), 1); notify(`⚖️ Kronofogden har gett upp skulden från familjen ${K.sur}. ${kr(K.kvar)} kom aldrig in.`); }
  }
}; }
// knapparna: i knacka-på-rutan och i Mina bostäder
{ const _kn = uhKnacka; uhKnacka = function (i) {
  const H = uhBor(i);
  if (H && H.vrak) { hideMenu(); toast(`Familjen ${H.sur} packar och ska flytta inom ${Math.max(0, H.vrak - dayOf())} dagar. De vill inte prata.`, '📦'); return; }
  _kn.apply(this, arguments);
  if (!uhKanVraka(H) || !$('#mbox .cplaces')) return;
  $('#mbox .cplaces').insertAdjacentHTML('beforeend', `<button class="cplace" id="uh-vrak"><span>⚖️</span><b>Säg upp för obetald hyra</b><small>De är skyldiga ${kr(H.skuld)}. De får ${UH_KF.frist} dagar att flytta, och skulden går till Kronofogden.</small></button>`);
  $('#uh-vrak').onclick = () => { uhVrak(i); closeModal(); };
}; }
{ const _oc = mkOwnCard; mkOwnCard = function (i, E) {
  let h = _oc.apply(this, arguments); const H = E && E.hyr; if (!H || H.st !== 'bor') return h;
  if (H.vrak) h = h.replace('<div class="bo-acts">', `<small>⚖️ Uppsagda för obetald hyra, flyttar om ${Math.max(0, H.vrak - dayOf())} dagar</small><div class="bo-acts">`);
  else if (H.skuld) h = h.replace('<div class="bo-acts">', `<small>⚠️ Skyldiga ${kr(H.skuld)} i hyra</small><div class="bo-acts">${uhKanVraka(H) ? `<button data-o="vrak" data-i="${i}">⚖️ Säg upp för obetald hyra</button>` : ''}`);
  return h;
}; }
{ const _oa = mkOwnAct; mkOwnAct = function (k, i) { if (k === 'vrak') { uhVrak(i); return mkModal('own'); } return _oa.apply(this, arguments); }; }

// ---- Mäklaren: fliken Uthyrning med alla hus, hyror, skulder och krav ----------------------------------------------
{ const _st = uhStopp; uhStopp = function (i) { const E = uhE(i), H = E && E.hyr; if (H && H.tot) { const C = city(); C.uhSum = (C.uhSum || 0) + H.tot; } return _st.apply(this, arguments); }; }
function uhTab() {
  uhMigAll();
  const hus = Object.entries(city().own || {}).filter(([, E]) => E.kind === 'hus'), C = city(), K = uhKrav();
  const bor = hus.filter(([, E]) => E.hyr && E.hyr.st === 'bor'), man = bor.reduce((a, [, E]) => a + E.hyr.hyra, 0);
  const tot = (C.uhSum || 0) + bor.reduce((a, [, E]) => a + (E.hyr.tot || 0), 0), skuld = bor.reduce((a, [, E]) => a + (E.hyr.skuld || 0), 0), kf = K.reduce((a, k) => a + k.kvar, 0);
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  let h = `<div class="tsum">${row('Hyra varje vecka', kr(man))}${row('Hyror hittills', kr(tot))}${skuld ? row('Obetald hyra', kr(skuld)) : ''}${kf ? row('Hos Kronofogden', kr(kf)) : ''}</div>`;
  if (!hus.length) return h + '<p class="sub">Ni har inga hus i stan att hyra ut. Köp ett hus under Till salu, eller bygg på en tomt.</p>';
  for (const [k, E] of hus) {
    const i = +k, H = E.hyr, c = Math.round(E.cond ?? 90);
    const st = !H ? 'Står tomt' : H.st === 'sok' ? 'Utannonserat, väntar på hyresgäst' : H.vrak ? `Familjen ${esc(H.sur)} · uppsagda, flyttar om ${Math.max(0, H.vrak - dayOf())} dagar` : `Familjen ${esc(H.sur)} · ${kr(H.hyra)}/vecka · ${uhNojdWord(H.nojd)}`;
    const extra = H && H.st === 'bor' ? [H.skuld ? `⚠️ skyldiga ${kr(H.skuld)}` : '', H.ons ? `💬 önskar ${uhOnskTxt(H.ons.t)}` : '', `bott ${dayOf() - H.from} dagar · betalat ${kr(H.tot || 0)}`].filter(Boolean).join(' · ') : '';
    const b = (o, n) => `<button data-uo="${o}" data-i="${i}">${n}</button>`;
    const acts = !H ? [b('hyr', '🔑 Hyr ut')] : H.st === 'sok' ? [b('hyrstopp', '✖ Ta bort annonsen')] : [b('knacka', '🚪 Knacka på'), uhKanVraka(H) ? b('vrak', '⚖️ Säg upp för obetald hyra') : '', H.vrak ? '' : b('hyrstopp', '🚪 Säg upp')];
    if (c < 98) acts.push(b('reno', `🔨 Renovera`));
    h += `<div class="bo-card own"><div><b>${E.e} ${esc(E.n)}</b><small>${st}</small>${extra ? `<small>${extra}</small>` : ''}<small>${condWord(c)} (${c}/100)</small><div class="bo-acts">${acts.join('')}</div></div></div>`;
  }
  if (K.length) h += `<h4>Hos Kronofogden</h4>` + K.map(k => `<p class="sub">⚖️ Familjen ${esc(k.sur)} (${esc(k.hus)}): ${kr(k.kvar)} kvar av ${kr(k.belopp)} · ${Math.max(0, UH_KF.veckor * 7 - (dayOf() - k.from))} dagar innan den skrivs av</p>`).join('');
  return h;
}
{ const _mk = mkModal; mkModal = function (tab, adId) {
  if (!G) return;
  const mine = tab === 'uthyr' || (tab == null && adId == null && MK.tab === 'uthyr');
  if (mine) {
    MK.tab = 'sale'; _mk.call(this, 'sale'); MK.tab = 'uthyr';
    const L = $('#mbox .bo-list'); if (L) L.innerHTML = uhTab();
    $$('#mbox .bo-tabs [data-t]').forEach(b => b.classList.remove('on'));
    $$('#mbox [data-uo]').forEach(b => b.onclick = () => { const o = b.dataset.uo, i = +b.dataset.i; if (o === 'knacka') return uhKnacka(i); mkOwnAct(o, i); if (o === 'vrak' || o === 'hyrstopp') { if ($('#mbox .bo-tabs')) mkModal('uthyr'); } });
  } else _mk.apply(this, arguments);
  const T = $('#mbox .bo-tabs'); if (!T || T.querySelector('[data-t="uthyr"]')) return;
  if (!Object.values(city().own || {}).some(E => E.kind === 'hus') && !uhKrav().length) return;
  const n = Object.values(city().own || {}).filter(E => E.hyr && E.hyr.st === 'bor').length, warn = Object.values(city().own || {}).some(E => E.hyr && (E.hyr.ons || E.hyr.sok || (E.hyr.skuld && !E.hyr.vrak)));
  const b = document.createElement('button'); b.dataset.t = 'uthyr'; b.className = MK.tab === 'uthyr' ? 'on' : ''; b.textContent = `Uthyrning (${n})${warn ? ' ❗' : ''}`; b.onclick = () => mkModal('uthyr'); T.appendChild(b);
}; }

// ---- förvaltare: sköter huset mot 10 % av hyran -------------------------------------------------------------------
// Annonserar igen när någon flyttar, renoverar när skicket är under 55 (om pengarna räcker), fixar önskemål efter
// 3 dagar, påminner om obetald hyra varje fredag och säger upp efter tre obetalda hyror. Sparas i E.forv (och E.forvTot).
const UH_FV = { andel: .1, reno: 55, buffert: 2000, ons: 3, paminn: .4, vrak: 3 };
function uhForvDag() {
  const fre = weekday() === UH.dag;
  for (const [k, E] of Object.entries(city().own || {})) {
    if (!E.forv || E.kind !== 'hus') continue;
    const i = +k, H = E.hyr;
    if (!H) { E.hyr = { st: 'sok', niva: E.forvNiva || 'normal', from: dayOf(), in: dayOf() + 2 + rnd(3) }; notify(`🧑‍💼 Förvaltaren har annonserat ut ${E.n} igen.`); ownChanged(); continue; }
    if (H.st !== 'bor') continue;
    E.forvNiva = H.niva;
    const cond = E.cond ?? 90, cost = boRenoCost(cond, renoBase(i));
    if (cond < UH_FV.reno && cost && G.money >= cost + UH_FV.buffert && spend(cost)) { E.cond = 100; E.forvTot = (E.forvTot || 0); notify(`🧑‍💼 Förvaltaren har renoverat ${E.n} för ${kr(cost)}.`); logEv(`Förvaltaren renoverade ${E.n} för ${kr(cost)}.`); }
    if (H.ons && dayOf() - H.ons.d >= UH_FV.ons) {
      const t = H.ons.t, at = uhPlats(E.def, t), pr = uhOnskPris(t);
      if (!at) delete H.ons;
      else if (G.money >= pr + UH_FV.buffert && spend(pr)) { (E.def.yard = E.def.yard || []).push([t, at[0], at[1], 0]); E.pr += OBJ[t].pr || 0; delete H.ons; H.nojd = clamp(H.nojd + 12, 0, 100); ownChanged(); notify(`🧑‍💼 Förvaltaren har fixat ${uhOnskTxt(t)} åt familjen ${H.sur} (${kr(pr)}).`); }
    }
    if (fre && H.skuld && !H.vrak && chance(UH_FV.paminn)) { const s = H.skuld; earn(s); H.tot = (H.tot || 0) + s; H.skuld = 0; notify(`🧑‍💼 Förvaltaren fick familjen ${H.sur} att betala ${kr(s)} i obetald hyra.`); }
    if (uhKanVraka(H) && H.skuld >= H.hyra * UH_FV.vrak) uhVrak(i);
  }
}
{ const _ud = uhDag; uhDag = function () {
  const before = {}; for (const [k, E] of Object.entries(city().own || {})) if (E.forv && E.hyr && E.hyr.st === 'bor') before[k] = E.hyr.tot || 0;
  _ud.apply(this, arguments);
  for (const [k, t0] of Object.entries(before)) {
    const E = uhE(+k), now = E && E.hyr ? E.hyr.tot || 0 : null; if (now == null || now <= t0) continue;
    const fee = Math.round((now - t0) * UH_FV.andel / 10) * 10; if (fee && spend(fee)) E.forvTot = (E.forvTot || 0) + fee;
  }
  try { uhForvDag(); } catch (e) { console.warn('uhForvDag', e); }
}; }
function uhForvModal(i) {
  const E = uhE(i); if (!E) return;
  modal(`<h2>🧑‍💼 Förvaltare för ${esc(E.n)}</h2><p class="sub">${E.forv ? `Förvaltaren har tagit ${kr(E.forvTot || 0)} hittills.` : `En förvaltare sköter huset åt er mot ${Math.round(UH_FV.andel * 100)} % av hyran:`}</p>
    <ul class="sub"><li>annonserar ut huset igen när någon flyttar</li><li>renoverar när skicket är under ${UH_FV.reno}/100</li><li>fixar hyresgästernas önskemål efter ${UH_FV.ons} dagar</li><li>påminner om obetald hyra varje fredag och säger upp efter ${UH_FV.vrak} obetalda hyror</li></ul>
    <p class="sub">Renoveringar och önskemål betalas av er, men bara när ni har minst ${kr(UH_FV.buffert)} kvar efteråt.</p>
    <div class="row end"><button id="fv-no">Tillbaka</button><button id="fv-ok" class="primary">${E.forv ? 'Säg upp förvaltaren' : 'Anlita förvaltaren'}</button></div>`);
  $('#fv-no').onclick = () => mkModal('uthyr');
  $('#fv-ok').onclick = () => { E.forv = !E.forv; if (E.forv && E.hyr) E.forvNiva = E.hyr.niva; toast(E.forv ? `Förvaltaren sköter nu ${E.n}.` : `Ni sköter ${E.n} själva igen.`, '🧑‍💼'); mkModal('uthyr'); };
}
// knappen och raden i fliken Uthyrning
{ const _ut = uhTab; uhTab = function () {
  let h = _ut.apply(this, arguments);
  for (const [k, E] of Object.entries(city().own || {})) {
    if (E.kind !== 'hus') continue;
    const re = new RegExp(`(<button data-uo="[a-z]+" data-i="${k}">)`); if (!re.test(h)) continue;
    h = h.replace(re, `<button data-uo="forv" data-i="${k}">${E.forv ? '🧑‍💼 Förvaltare: på' : '🧑‍💼 Förvaltare'}</button>$1`);
  }
  return h;
}; }
{ const _oa = mkOwnAct; mkOwnAct = function (k, i) { if (k === 'forv') return uhForvModal(i); return _oa.apply(this, arguments); }; }

// ---- välja hyresgäst bland de sökande ----------------------------------------------------------------------------
const uhPoang = a => { const T = UH_TYP[a.typ]; return T.pay * 400 - T.slit * 6 + T.nojd * .3; };   // förvaltarens val
function uhValModal(i) {
  const E = uhE(i), H = E && E.hyr; if (!H || H.st !== 'sok' || !H.sok) return;
  modal(`<h2>📨 Sökande till ${esc(E.n)}</h2><p class="sub">Hyran är ${kr(uhHyra(i, H.niva))} i veckan. De väntar på svar i ${Math.max(0, H.in + 5 - dayOf())} dagar till.</p>
    <div class="cplaces">${H.sok.map((a, k) => { const T = UH_TYP[a.typ]; return `<button class="cplace" data-s="${k}"><span>${T.e}</span><b>Familjen ${esc(a.sur)} · ${T.n}</b><small>${T.d}</small></button>`; }).join('')}</div>
    <div class="row end"><button id="uh-vt">Vänta</button></div>`);
  $('#uh-vt').onclick = () => mkModal('uthyr');
  $$('#mbox [data-s]').forEach(b => b.onclick = () => { uhInflytt(i, H.sok[+b.dataset.s]); mkModal('uthyr'); });
}
{ const _oa = mkOwnAct; mkOwnAct = function (k, i) { if (k === 'val') return uhValModal(i); return _oa.apply(this, arguments); }; }
{ const _ut = uhTab; uhTab = function () {
  let h = _ut.apply(this, arguments);
  for (const [k, E] of Object.entries(city().own || {})) {
    const H = E.hyr; if (!H) continue;
    if (H.st === 'sok' && H.sok) h = h.replace(`<button data-uo="hyrstopp" data-i="${k}">✖ Ta bort annonsen</button>`, `<button data-uo="val" data-i="${k}">📨 ${H.sok.length} sökande, välj</button><button data-uo="hyrstopp" data-i="${k}">✖ Ta bort annonsen</button>`);
    if (H.st === 'bor') h = h.replace(`Familjen ${esc(H.sur)} · ${kr(H.hyra)}/vecka`, `${uhTyp(H).e} Familjen ${esc(H.sur)} (${uhTyp(H).n.toLowerCase()}) · ${kr(H.hyra)}/vecka`);
  }
  return h;
}; }
{ const _oc = mkOwnCard; mkOwnCard = function (i, E) {
  let h = _oc.apply(this, arguments); const H = E && E.hyr;
  if (H && H.st === 'sok' && H.sok) h = h.replace('<small>🔑 Utannonserat för uthyrning</small>', `<small>📨 ${H.sok.length} har sökt</small>`).replace('<div class="bo-acts">', `<div class="bo-acts"><button data-o="val" data-i="${i}">📨 Välj hyresgäst</button>`);
  return h;
}; }
