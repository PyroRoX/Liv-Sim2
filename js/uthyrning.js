/* Liv_Sim 2 – hyra ut egna hus i stan. Ett hus som familjen äger (men inte bor i) kan hyras ut:
   välj hyresnivå, en familj flyttar in efter några dagar och betalar hyran den 1:a varje månad.
   Hyresgästens nöjdhet följer husets skick (renovera för att hålla dem kvar). Missnöjda hyresgäster
   betalar sent och flyttar till slut. Medan huset är uthyrt kan familjen inte flytta dit, gå dit,
   bygga om eller riva det.
   Sparas i G.city.own[tomt].hyr = { st: 'sok'|'bor', niva, sur, hyra, nojd, from, in, c0, tot }. */
'use strict';

const UH = {
  andel: .06,                                              // månadshyra = andel av husets värdering
  niva: { lag: { n: 'Låg hyra', f: .85, vant: [1, 2], nojd: 90, pay: .99 }, normal: { n: 'Normal hyra', f: 1, vant: [2, 4], nojd: 78, pay: .96 }, hog: { n: 'Hög hyra', f: 1.2, vant: [4, 8], nojd: 62, pay: .92 } },
  slit: .08,                                               // extra slitage per dag med hyresgäst
  flytt: [[30, .5], [50, .15], [101, .03]]                // chans att flytta vid månadsskiftet, efter nöjdhet
};
const uhE = i => (city().own || {})[i];
const uhBor = i => { const E = uhE(i); return E && E.hyr && E.hyr.st === 'bor' ? E.hyr : null; };
const uhHyra = (i, niva) => Math.max(500, Math.round(slotVal(i) * UH.andel * UH.niva[niva || 'normal'].f / 100) * 100);
const uhNojdWord = n => n >= 80 ? 'mycket nöjda' : n >= 60 ? 'nöjda' : n >= 40 ? 'lite missnöjda' : 'missnöjda';
function uhSur() {
  const used = new Set([...households().map(h => h.sur), ...Object.values(city().own || {}).map(E => E.hyr && E.hyr.sur)]);
  const free = SURNAMES.filter(s => !used.has(s)); return pick(free.length ? free : SURNAMES);
}

// ---- hyra ut, sluta hyra ut ----------------------------------------------------------------------------------
function uhModal(i) {
  const E = uhE(i); if (!E || E.kind !== 'hus') return;
  const row = k => { const N = UH.niva[k]; return `<button class="cplace" data-n="${k}"><span>${k === 'lag' ? '🙂' : k === 'normal' ? '🏡' : '💰'}</span><b>${N.n} · ${kr(uhHyra(i, k))}/mån</b><small>${k === 'lag' ? 'En hyresgäst hittas på 1–2 dagar. Mycket nöjda och betalar alltid.' : k === 'normal' ? 'En hyresgäst hittas på 2–4 dagar.' : 'Tar 4–8 dagar att hitta någon. Mindre nöjda, betalar ibland sent.'}</small></button>`; };
  modal(`<h2>🔑 Hyr ut ${esc(E.n)}</h2><p class="sub">Hyran betalas den 1:a varje månad. Huset slits lite snabbare med hyresgäster, och de trivs bäst i ett hus i fint skick (nu ${condWord(E.cond ?? 90).toLowerCase()}). Medan huset är uthyrt kan ni inte flytta dit, gå dit eller bygga om det.</p>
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
function uhInflytt(i) {
  const E = uhE(i), H = E.hyr, N = UH.niva[H.niva] || UH.niva.normal;
  Object.assign(H, { st: 'bor', sur: uhSur(), hyra: uhHyra(i, H.niva), nojd: N.nojd, from: dayOf(), c0: E.cond ?? 90, tot: 0 });
  const d = calDate(dayOf()).d, first = Math.round(H.hyra * clamp((31 - d) / 30, .1, 1) / 10) * 10;
  earn(first); H.tot += first;
  notify(`🔑 Familjen ${H.sur} har flyttat in i ${E.n}. Hyran är ${kr(H.hyra)} i månaden. Första delen, ${kr(first)}, är betald.`);
  news('🔑', `Familjen ${H.sur} har flyttat in i ${E.n}, som familjen ${G.name} hyr ut.`);
  if (typeof krPost === 'function') krPost('🔑', `Familjen ${H.sur} flyttade in i ${E.n}.`, 'flytt');
  logEv(`Familjen ${H.sur} började hyra ${E.n} för ${kr(H.hyra)} i månaden.`);
  ownChanged();
}
// varje dag: inflyttning, nöjdhet och slitage; den 1:a i månaden hyran
function uhDag() {
  const first = calDate(dayOf()).d === 1;
  for (const [k, E] of Object.entries(city().own || {})) {
    const i = +k, H = E.hyr; if (!H) continue;
    if (E.kind !== 'hus') { delete E.hyr; continue; }
    if (H.st === 'sok') { if (dayOf() >= H.in) uhInflytt(i); continue; }
    const c = E.cond = clamp((E.cond ?? 90) - UH.slit, 5, 100);
    if (c > H.c0 + 10) { H.nojd = clamp(H.nojd + 15, 0, 100); notify(`🔨 Familjen ${H.sur} tackar för renoveringen av ${E.n}.`); }
    H.c0 = c;
    H.nojd = clamp(H.nojd + (c < 35 ? -1.2 : c < 50 ? -.6 : c > 75 ? .25 : 0) + (H.niva === 'hog' ? -.1 : 0), 0, 100);
    if (!first || H.from === dayOf()) continue;
    const N = UH.niva[H.niva] || UH.niva.normal, pay = N.pay - (H.nojd < 40 ? .25 : 0);
    if (Math.random() < pay) { earn(H.hyra); H.tot = (H.tot || 0) + H.hyra; notify(`🔑 Hyran från familjen ${H.sur} i ${E.n}: ${kr(H.hyra)}.`); }
    else { H.nojd = clamp(H.nojd - 3, 0, 100); notify(`⚠️ Familjen ${H.sur} i ${E.n} betalade inte hyran den här månaden.`); }
    const ch = UH.flytt.find(([n]) => H.nojd < n)[1];
    if (Math.random() < ch) uhStopp(i, 'flytt');
  }
}
{ const _bd = boDay; boDay = function () { const r = _bd.apply(this, arguments); try { uhDag(); } catch (e) { console.warn('uhDag', e); } return r; }; }

// ---- Mina bostäder: knapparna -------------------------------------------------------------------------------
{ const _oc = mkOwnCard; mkOwnCard = function (i, E) {
  let h = _oc.apply(this, arguments); if (i === 'hem' || !E || E.kind !== 'hus') return h;
  const H = E.hyr, dis = H ? (H.st === 'bor' ? `Uthyrt till familjen ${H.sur}` : 'Huset är utannonserat') : '';
  if (dis) h = h.replace(/<button data-o="(move|build|self)" data-i="(\d+)" >/g, `<button data-o="$1" data-i="$2" disabled title="${esc(dis)}">`);
  const info = !H ? '' : H.st === 'bor' ? `<small>🔑 Uthyrt till familjen ${esc(H.sur)} · ${kr(H.hyra)}/mån · ${uhNojdWord(H.nojd)}</small>` : `<small>🔑 Utannonserat för uthyrning</small>`;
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
    items.unshift(H.st === 'bor' ? { n: `Uthyrt till familjen ${H.sur} · ${kr(H.hyra)}/mån · ${uhNojdWord(H.nojd)}`, e: '🔑', dis: true, fn: () => { } } : { n: 'Utannonserat för uthyrning', e: '🔑', dis: true, fn: () => { } });
    for (const it of items) if (/Bygg och inred|Flytta hit|Riv bygget/.test(it.n)) { it.dis = true; it.fn = () => { }; }
    return _sh.call(this, x, y, title, items);
  };
  try { return _pm.apply(this, arguments); } finally { showMenu = _sh; }
}; }

// ---- hyresgästerna syns i stan: ljus i fönstren när de är hemma, och ute på gården ibland --------------------
const uhHemma = (h = hourOf()) => weekday() >= 5 ? !(h >= 11 && h < 15) : (h < 8 || h >= 16.5);
const uhUte = (h = hourOf()) => !['regn', 'sno'].includes(G.weather) && (weekday() >= 5 ? (h >= 10 && h < 11) || (h >= 15 && h < 19.5) : h >= 16.5 && h < 19.5);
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
        let x = x0, y = y0, dir = [-1, out * .3];
        if (walk) { const span = Math.max(2, B.w - 2), u = (rt * .25 + hash(seed, 3) * 9) % (span * 2), back = u > span; x = B.x + 1 + (back ? span * 2 - u : u); y = fy + .8 * out; dir = [back ? -1 : 1, 0]; }
        P1(list, ref, x - .2, y - .2, x + .2, y + .2, 40, c => person(c, x, y, pk, walk ? rt : 0, { s: 1.35, walk, dir, talk: !walk && Math.floor(rt / 2) % 2 }));
      }
    }
  } catch (e) { }
  return r;
}; }
