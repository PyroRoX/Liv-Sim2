/* Liv_Sim 2 – hyreshusen: huset och lägenheterna som data, porttelefonen och regler för hyresrätter.
   - Huset: { id, address, type: 'apartment', ownerId, forSale, price, units } och varje lägenhet
     { id, number, floor, sizeM2, rooms, tenantId, rent, vacant }. Byggs ur G.gv (gvhyra.js), så gamla sparfiler fungerar.
   - En lägenhet kan bara hyras, aldrig köpas, och går inte att bygga om: inga väggar, dörrar, fönster, våningar
     eller trappor. Möbler, golv och färger går bra.
   - Porttelefonen vid entrén: alla lägenheter med nummer, våning och namn. Okända grannar visar bara efternamnet;
     den man har träffat visar hela namnet och relationen. Tryck på ett namn: Ringa på, Hälsa på eller Lämna lapp.
   - Hälsa på: figuren går upp i trapphuset och in i grannens lägenhet (syns med våningsväljaren), och grannen står där.
   Sparas i G.gv: met (vilka man har träffat), rang (senaste påringningen), notes (lappar), och på resan: gvDo, gvVisit. */
'use strict';

// ---- huset och lägenheterna som data --------------------------------------------------------------------------
const PT_ADDR = H => `${H.street} ${H.nr}`;
function gvUnit(A) {
  const S = gvS(), o = S.occ[A.id], me = S.apt === A.id;
  return { id: A.id, number: A.lnr, ent: A.ent, floor: A.fl, sizeM2: GV_M2, rooms: 1, tenantId: me ? 'fam' : o ? o.n : null, rent: gvRentOf(A), vacant: !me && !o, bal: !!A.bal };
}
function gvBuilding() {
  return { id: GV.id, address: PT_ADDR(GV), type: 'apartment', ownerId: (gvS().own && 'fam') || 'bolag', owner: GV_HYRA.from, forSale: !!(gvS().sale && gvS().sale.st === 'open'), price: gvS().sale && gvS().sale.st === 'open' ? gvS().sale.ask : 0, units: GV.apts.map(gvUnit) };
}

// ---- hyresrätten går inte att bygga om -----------------------------------------------------------------------
const gvLocked = () => typeof gvOn === 'function' && gvOn() && !gvMove.on;
const GV_BYGG_OK = ['golv', 'tapet'];
{
  const _bt = buildTools;
  buildTools = function () {
    if (!gvLocked()) return _bt.apply(this, arguments);
    if (UI.build.tool && !GV_BYGG_OK.includes(UI.build.tool)) UI.build.tool = null;
    const all = TOOLS.splice(0); TOOLS.push(...all.filter(([k]) => GV_BYGG_OK.includes(k)));
    try { _bt.apply(this, arguments); } finally { TOOLS.splice(0, TOOLS.length, ...all); }
    const tabs = $('#catalog .ctabs');
    if (tabs) tabs.insertAdjacentHTML('afterend', `<p class="pt-lock">🔒 Hyresrätt: väggar och planlösning är låsta. Golv och färger går bra, och möbler väljer ni fritt under Köpa.</p>`);
  };
  // golv bara där det redan finns golv (lägenheten blir inte större)
  const _fs = floorSupported;
  floorSupported = function (x, y) { if (gvLocked() && !(G.lot.floor[y] && G.lot.floor[y][x] >= 0)) return false; return _fs.apply(this, arguments); };
  // inga nya våningar
  const _sv = setViewLv;
  setViewLv = function (l) { if (gvLocked() && G && G.lot && l >= levelsN()) { toast('Det går inte att bygga en våning till i en hyresrätt.', '🔒'); return; } return _sv.apply(this, arguments); };
  // inga trappor eller hissar
  const _cp = canPlace;
  canPlace = function (t) { const D = OBJ[t]; if (gvLocked() && D && (D.stair || D.lift)) return { ok: false, why: 'Trappor och hissar går inte att bygga i en hyresrätt' }; return _cp.apply(this, arguments); };
}

// ---- grannarna: vem man känner och hur de ser ut -----------------------------------------------------------------
const PT_KVINNA = new Set(['Gunnel', 'Maj', 'Elin', 'Sara', 'Amira', 'Anna', 'Fatima', 'Lina', 'Hanna', 'Sofia', 'Nora', 'Ingrid', 'Leila']);
const ptKnown = n => { const S = gvS(); return !!((S.met && S.met[n]) || (S.rel && S.rel[n] != null)); };
function ptMeet(n) { const S = gvS(); (S.met = S.met || {})[n] = 1; }
const ptRelWord = v => v >= 35 ? 'vän' : v <= -20 ? 'ovän' : 'bekant';
const ptRelIcon = v => v >= 35 ? '💚' : v <= -20 ? '😠' : '🙂';
// grannens figur (samma utseende varje gång: slumpen får en fast seed ur namnet)
const PT_FIG = new Map();
function ptFig(P) {
  let F = PT_FIG.get(P.n); if (F) return F;
  const g = PT_KVINNA.has(P.f) ? 'k' : 'm', stage = P.age >= 67 ? 'aldre' : P.age < 30 ? 'ung' : 'vuxen';
  let a = strSeed('gv:' + P.n + P.f) || 1; const r0 = Math.random;
  Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let look; try { look = randomLook(g, stage); } finally { Math.random = r0; }
  F = { id: -700 - PT_FIG.size, name: P.f, sur: P.n, g, stage, look, traits: [], needs: {}, moodlets: [], skills: {}, dir: [0, 1], pose: 'stand', role: 'walker' };
  PT_FIG.set(P.n, F); return F;
}

// ---- ringa på: svaret beror på relationen, tiden och humöret -------------------------------------------------------
const PT_VANLIG = /prat|social|glad|hjälpsam|generös|snäll|lugn|positiv|vänlig/;
const PT_SUR = /grinig|stressad|blyg|tyst|orolig|trött/;
// dagens humör: samma hela dagen för samma granne (0 = dåligt, 1 = bra)
const ptMood = P => hash(dayOf() * 31 + P.n.length * 7 + P.n.charCodeAt(0), 77) < (PT_SUR.test(P.pers) ? .35 : .2) ? 0 : 1;
function ptRing(s, A) {
  const P = gvFolk(A), S = gvS(), h = hourOf(), r = Math.random();
  if (!P) return { t: 'Det surrar i högtalaren, men lägenheten är tom.' };
  const known = ptKnown(P.n), who = known ? P.f : P.n, v = gvRel(P.n), mood = ptMood(P), vanlig = PT_VANLIG.test(P.pers);
  S.rang = S.rang || {};
  const igen = S.rang[P.n] != null && G.t - S.rang[P.n] < 30; S.rang[P.n] = G.t;
  if (gvAway(P)) return { t: `Det surrar i högtalaren, men ingen svarar. ${known ? P.f : 'Grannen'} är nog inte hemma.` };
  const natt = h >= 23 || h < 7 || gvAsleep(P);
  if (natt) {
    if (r < (v >= 35 ? .5 : .75)) return { t: 'Ingen svarar. Det är tyst i hela trapphuset.' };
    gvRel(P.n, v >= 35 ? -2 : -6); ptMeet(P.n);
    return { ans: 1, t: v >= 35 ? `"Mmm… vet du vad klockan är?" muttrar ${P.f} yrvaket. "Vi ses i morgon, okej?" Klick.` : `"Vet du vad klockan är?!" fräser ${P.f} ${P.n} i högtalaren. Klick.` };
  }
  if (igen) { gvRel(P.n, -3); ptMeet(P.n); return { ans: 1, t: `"Ja, ja, jag hörde första gången!" säger ${who} irriterat.` }; }
  if (v <= -20) return r < .5 ? { t: `Ingen svarar, fast det lyser hos ${P.n}.` } : { ans: 1, t: `"Jaså, det är du", säger ${P.f} kyligt. "Jag har inget att säga." Klick.` };
  // sent på kvällen: bara vänner släpper in
  if (h >= 21) {
    ptMeet(P.n);
    if (v >= 35 && mood) return { ans: 1, in: 1, t: `"Kom upp en stund, men bara en kort stund", säger ${P.f}. Det surrar i dörren.` };
    gvRel(P.n, -1); return { ans: 1, t: `"Det är lite sent nu", säger ${known ? P.f : `${P.f} ${P.n}`}. "Kom tillbaka i morgon, så tar vi en fika."` };
  }
  ptMeet(P.n);
  if (!known) {
    const p = (vanlig ? .55 : .25) * (mood ? 1 : .4);
    if (r < p) { gvRel(P.n, 3); return { ans: 1, in: 1, t: `"Hallå? … Jaså, en granne! Jag heter ${P.f}. Kom upp, vettja!" Det surrar i dörren.` }; }
    return { ans: 1, t: `"Ja, det är ${P.f} ${P.n}?" ${mood ? 'Det blir ett kort samtal genom högtalaren. Hen verkar lite misstänksam mot okända.' : 'Hen låter trött och vill inte ha besök i dag.'}` };
  }
  const p = v >= 35 ? (mood ? .92 : .6) : clamp(.4 + v / 100 + (vanlig ? .2 : 0) - (mood ? 0 : .35), .08, .85);
  if (r < p) { gvRel(P.n, 1); return { ans: 1, in: 1, t: v >= 35 ? `"Hej! Kom upp, jag sätter på kaffe!" säger ${P.f}. Det surrar i dörren.` : `"Jaha, hej! Kom upp en stund", säger ${P.f}. Det surrar i dörren.` }; }
  return { ans: 1, t: mood ? `"Hej! Det passar inte så bra just nu", säger ${P.f}. "Ses i trappan!"` : `"Jag har en dålig dag", suckar ${P.f}. "En annan gång."` };
}

// ---- lappar ----------------------------------------------------------------------------------------------------
const PT_LAPPAR = {
  hej: { n: 'Hälsa', e: '👋', txt: 'Hej granne! Vi bor också i huset. Säg hej om du ser oss i trappan!' },
  fika: { n: 'Bjuda på fika', e: '☕', txt: 'Vill du komma på fika någon dag? Knacka på!' },
  tack: { n: 'Tacka', e: '💐', txt: 'Tack för att du är en så bra granne!' },
  ljud: { n: 'Klaga på ljud', e: '🔇', txt: 'Snälla, tänk på ljudet efter klockan tio. Väggarna är tunna.' }
};
function ptNote(s, A, k) {
  const P = gvFolk(A), S = gvS(), L = PT_LAPPAR[k]; if (!P || !L) return 'Lappen blåser i väg.';
  S.notes = S.notes || {};
  if (S.notes[P.n] === dayOf()) return `Det sitter redan en lapp från er på ${P.n}s dörr i dag.`;
  S.notes[P.n] = dayOf();
  const v = gvRel(P.n), vanlig = PT_VANLIG.test(P.pers), from = G.name;
  let d = 0, svar = '';
  if (k === 'hej') { d = 3; svar = vanlig ? `Nästa dag sitter en lapp på er dörr: "Hej själva! /${P.f}"` : ''; }
  else if (k === 'fika') { d = v >= -10 ? 5 : 1; svar = vanlig || v >= 15 ? `${P.f} skriver tillbaka: "Gärna! Ring på när ni vill."` : ''; }
  else if (k === 'tack') { d = v > 0 ? 5 : 2; svar = v > 15 ? `${P.f} ler när hen ser er i trappan.` : ''; }
  else if (k === 'ljud') {
    const bus = P.rut === 'natt' || P.grp === 'student';
    if (bus && (vanlig || v >= 15)) { d = -1; svar = `Nästa dag sitter en lapp på er dörr: "Förlåt för ljudet! Jag ska tänka på det. /${P.f}"`; }
    else if (bus) { d = -6; svar = `Nästa dag sitter en arg lapp på er dörr: "Det är inte förbjudet att leva! /${P.n}"`; }
    else { d = -4; svar = `${P.f} ${P.n} förstår inte vad lappen handlar om och blir sur.`; }
  }
  gvRel(P.n, d);
  if (typeof logEv === 'function') logEv(`${s ? s.name : 'Familjen'} lämnade en lapp hos ${P.n} på Granvägen 4: "${L.txt}"`);
  return `📝 ${s ? s.name : 'Ni'} satte en lapp på dörren till lgh ${A.lnr}: "${L.txt} /${from}".${svar ? ' ' + svar : ''}`;
}

// ---- gå dit först: porttelefonen sitter vid entrén ----------------------------------------------------------------
const ptThere = s => !!(s && s.awayKind === 'stad' && s.trip && s.trip.p === GV.id && !s.trip.leaving);
function ptGo(s, d) {
  const why = canGo(s, GV.id); if (why) return why;
  const a = A.city(GV.id); a.data = { ...a.data, gvDo: d };
  G.sel = s.id; UI.simsKey = ''; queue(s, a, true);
  return null;
}
// utför en sak vid porttelefonen (figuren står vid entrén)
function ptRun(s, d) {
  const A = gvApt(d.id), V = s.trip; if (!A || !V) return '';
  if (d.k === 'note') { const t = ptNote(s, A, d.n); vlog(s, t); return t; }
  const R0 = ptRing(s, A);
  vlog(s, `📟 ${R0.t}`);
  if (R0.in) gvS().door = { id: A.id, sid: s.id, until: G.t + 20 };
  if (d.k === 'visit') { if (R0.in) ptEnter(s, A); else if (R0.ans) vlog(s, `🚪 ${s.name} blir inte insläppt.`); }
  return R0.t;
}
function ptEnter(s, A) {
  const P = gvFolk(A), V = s.trip; if (!P || !V) return;
  Object.assign(V, { gvVisit: A.id, act: null, actEnd: 0, target: null, idle: 0 });
  gvS().door = null; ptMeet(P.n); venueDirty = true;
  vlog(s, `🚪 ${s.name} går upp till ${P.f} ${P.n} i lgh ${A.lnr} (${gvFloorN(A)}).`);
  if (typeof BLD !== 'undefined' && BLD.view && s === selSim()) BLD.view[GV.id] = A.fl - 1;
}
{
  const _ca = cityArrive;
  cityArrive = function (s) {
    _ca.apply(this, arguments);
    const V = s.trip; if (!V || !V.gvDo) return;
    const d = V.gvDo; V.gvDo = null;
    try { const t = ptRun(s, d); if (t) toast(t.replace(/^📝 /, ''), d.k === 'note' ? '📝' : '📟', s); } catch (e) { console.warn(e); }
  };
}

// ---- på besök: bara saker man gör hos grannen ---------------------------------------------------------------------
const ptHost = s => { const V = s && s.trip; return V && V.gvVisit ? gvFolk(gvApt(V.gvVisit)) : null; };
const ptVis = s => !!ptHost(s);
function ptBye(s, t) { const V = s.trip; if (!V || !V.gvVisit) return; V.gvVisit = null; V.act = null; vlog(s, t); venueDirty = true; }
Object.assign(CACTS, {
  gvb_prata: { n: 'Prata med grannen', e: '💬', dur: 30, at: ['granvagen'], eff: { socialt: .55, noje: .1 }, anim: 'talk', ok: ptVis,
    done: s => { const P = ptHost(s); if (!P) return; gvRel(P.n, 3 + rnd(3)); vlog(s, `💬 ${P.f} berättar att hen ${P.bit}.`); } },
  gvb_fika: { n: 'Fika hos grannen', e: '☕', dur: 40, at: ['granvagen'], eff: { socialt: .45, hunger: .35, noje: .2 }, anim: 'talk', ok: ptVis,
    done: s => { const P = ptHost(s); if (!P) return; gvRel(P.n, 5); addMood(s, 'gv_kaffe'); vlog(s, `☕ ${P.f} bjuder på ${P.grp === 'pensionar' ? 'kanelbullar och kaffe på fint porslin' : P.grp === 'student' ? 'snabbkaffe och kex' : 'kaffe och en kaka'}.`); } },
  gvb_skamta: { n: 'Skämta', e: '😄', dur: 15, at: ['granvagen'], eff: { noje: .5, socialt: .3 }, anim: 'talk', ok: ptVis,
    done: s => { const P = ptHost(s); if (!P) return; if (PT_SUR.test(P.pers) && Math.random() < .5) { gvRel(P.n, -2); vlog(s, `😐 ${P.f} skrattar inte riktigt.`); } else { gvRel(P.n, 3); vlog(s, `😄 ${P.f} skrattar så att kaffet skvätter.`); } } },
  gvb_hjalpa: { n: 'Hjälpa grannen med något', e: '🧰', dur: 45, at: ['granvagen'], eff: { energi: -.1, socialt: .3 }, anim: 'use', ok: s => ptVis(s) && isAdult(s),
    done: s => { const P = ptHost(s); if (!P) return; gvRel(P.n, 7); addMood(s, 'gjorde_ratt'); vlog(s, `🧰 ${s.name} hjälper ${P.f} att ${pick(GV_HJALP[P.grp] || GV_HJALP.ensam)}. ${P.f} blir jätteglad.`); } },
  gvb_tacka: { n: 'Tacka för besöket', e: '👋', dur: 3, at: ['granvagen'], eff: {}, anim: 'talk', ok: ptVis,
    done: s => { const P = ptHost(s); if (P) gvRel(P.n, 1); ptBye(s, `👋 ${s.name} tackar ${P ? P.f : 'grannen'} och går ut i trapphuset.`); } }
});
INNE_ACT.gvb_prata = INNE_ACT.gvb_fika = INNE_ACT.gvb_skamta = INNE_ACT.gvb_hjalpa = INNE_ACT.gvb_tacka = [];
// var man står i grannens rum: gästen mitt i rummet och värden på en ledig ruta bredvid (bredvid på skärmen, så att båda syns)
const PT_SPOT = new Map();
function ptSpots(B, A) {
  const key = A.id + '|' + BLD.ver; let Q = PT_SPOT.get(key); if (Q) return Q;
  const T = gvAptPt(B, A), fl = A.fl - 1, me = inneFree(B, { ...T, x: T.x - .45 }), g = inneGrid(B, fl);
  const free = (x, y) => { const k = inneIdx(g, x, y); return k >= 0 && !g.bl[k]; };
  const off = [[-.65, .65], [.65, -.65], [0, .85], [-.85, 0], [.85, 0], [0, -.85], [.6, .6]];
  const o = off.find(([dx, dy]) => free(me.x + dx, me.y + dy) && free(me.x + dx * .5, me.y + dy * .5)) || [.6, 0];
  Q = { me: { ...me, fl }, host: { x: me.x + o[0], y: me.y + o[1], fl } };
  if (PT_SPOT.size > 40) PT_SPOT.clear(); PT_SPOT.set(key, Q); return Q;
}
{
  const _ok = actOK;
  actOK = function (s, id, V) {
    if (V && V.gvVisit && V.p === GV.id) return (id.startsWith('gvb_') || id === 'toa') && _ok.apply(this, arguments);
    return _ok.apply(this, arguments);
  };
  // hos grannen umgås man med grannen, inte med folket i trapphuset
  const _aa = autoAct;
  autoAct = function (s) { const V = s.trip; if (!V || !V.gvVisit) return _aa.apply(this, arguments); const L = V.ppl; V.ppl = []; try { return _aa.apply(this, arguments); } finally { V.ppl = L; } };
  // grannen säger hej då när det blir sent eller när hen ska gå
  const _cm = cityMinute;
  cityMinute = function (s) {
    const V = s.trip, P = ptHost(s);
    if (P && !V.leaving) {
      const h = hourOf();
      if (h >= 22 || h < 7) ptBye(s, `🌙 "Nu är det dags att sova", säger ${P.f} och följer ${s.name} till dörren.`);
      else if (gvAway(P)) ptBye(s, `🧥 ${P.f} ska gå ut och följer ${s.name} till dörren.`);
    }
    return _cm.apply(this, arguments);
  };
  // i grannens lägenhet: figuren står i rummet, och grannen bredvid
  const _it = inneTarget;
  inneTarget = function (s, B) {
    const V = s.trip;
    if (V && V.gvVisit && !V.leaving && V.p === GV.id && V.act !== 'toa') { const A = gvApt(V.gvVisit); if (A) { const Q = ptSpots(B, A); return { ...Q.me, dir: [Q.host.x - Q.me.x, Q.host.y - Q.me.y] }; } }
    return _it.apply(this, arguments);
  };
  const _ip = innePrims;
  innePrims = function (list) {
    _ip.apply(this, arguments);
    const done = new Set();
    for (const s of hh()) {
      if (!inneHere(s) || !s.trip.gvVisit || s.trip.p !== GV.id || done.has(s.trip.gvVisit)) continue;
      const A = gvApt(s.trip.gvVisit), P = A && gvFolk(A), B = inneB(GV.id); if (!P || !B) continue;
      done.add(A.id);
      const F = bldView(B), H = B.H || WALL_H; if (A.fl - 1 !== F) continue;
      const Q = ptSpots(B, A), x = Q.host.x, y = Q.host.y, me = INNE.pos.get(s.id), talk = s.trip.act && s.trip.act.startsWith('gvb_');
      inneFig(list, ptFig(P), x, y, 'stand', talk ? 'talk' : null, me ? [me.x - x, me.y - y] : [-1, 0], ptMood(P) ? 'glad' : 'neutral', false, 0, F * H);
    }
  };
  // platsfönstret: vem man hälsar på
  const _vu = venueUI;
  venueUI = function () {
    _vu.apply(this, arguments);
    const s = simById(venueSim), b = $('#v-body'); if (!s || !s.trip || !b || s.trip.p !== GV.id) return;
    const P = ptHost(s);
    if (P) { for (const el of b.querySelectorAll('.vppl')) { el.hidden = true; if (el.previousElementSibling && el.previousElementSibling.tagName === 'H4') el.previousElementSibling.hidden = true; } }
    if (P) { const v = gvRel(P.n); b.insertAdjacentHTML('afterbegin', `<div class="pt-host"><b>${ptRelIcon(v)} Hos ${esc(gvFull(P))}, lgh ${P.A.lnr}</b><small>${P.age} år · ${esc(P.pers)} · ni är ${ptRelWord(v)}</small></div>`); }
    else b.insertAdjacentHTML('afterbegin', `<div class="row"><button id="v-pt">📟 Porttelefonen</button></div>`);
    const pb = $('#v-pt'); if (pb) pb.onclick = () => ptOpen();
  };
  // tryck på huset i stan: porttelefonen överst i menyn
  const _pm = placeMenu;
  placeMenu = function (id) {
    if (id !== GV.id) return _pm.apply(this, arguments);
    const _sm = showMenu;
    showMenu = function (x, y, t, items) { items.splice(1, 0, { n: 'Porttelefonen: ring på, hälsa på eller lämna en lapp', e: '📟', fn: () => ptOpen() }); return _sm.apply(this, arguments); };
    try { return _pm.apply(this, arguments); } finally { showMenu = _sm; }
  };
}

// ---- porttelefonen (panelen) ---------------------------------------------------------------------------------------
const PT = { ent: null, sel: null, lcd: '', busy: 0 };
function ptLabel(A) {
  const S = gvS(), me = S.apt === A.id, P = !me && gvFolk(A);
  if (me) return { n: G.name, sub: 'ert hem', cls: 'me' };
  if (!P) return { n: '(ledig)', sub: '', cls: 'vac' };
  if (!ptKnown(P.n)) return { n: P.n, sub: '', cls: '' };
  const v = gvRel(P.n); return { n: `${P.f} ${P.n}`, sub: `${ptRelIcon(v)} ${ptRelWord(v)}`, cls: v <= -20 ? 'foe' : v >= 35 ? 'friend' : '' };
}
function ptRow(A) {
  const L = ptLabel(A), on = PT.sel === A.id;
  return `<button class="pt-row ${L.cls}${on ? ' on' : ''}" data-pt="${A.id}" aria-expanded="${on}"><span class="pt-label"><i>${A.lnr}</i><b>${esc(L.n)}</b><small>${esc(gvFloorN(A))}${L.sub ? ' · ' + esc(L.sub) : ''}</small></span><span class="pt-btn" aria-hidden="true"></span></button>`;
}
function ptActs(A) {
  const S = gvS(), s = cityWalker(), here = ptThere(s), P = gvFolk(A), me = S.apt === A.id;
  const go = here ? '' : ' <small>(går dit först)</small>';
  if (me) return `<div class="pt-acts one"><button data-pa="home">🏠 Gå hem</button></div>`;
  if (!P) return `<div class="pt-acts one"><button data-pa="ad">🔑 Visa hyresannons</button></div>`;
  const open = S.door && S.door.id === A.id && S.door.sid === (s && s.id) && G.t < S.door.until && here;
  return `<div class="pt-acts"><button data-pa="ring">🔔 Ringa på${go}</button><button data-pa="visit" class="${open ? 'primary' : ''}">🚪 ${open ? 'Gå upp' : 'Hälsa på'}${open ? '' : go}</button><button data-pa="note">📝 Lämna lapp${go}</button></div>
    <div class="pt-notes" hidden>${Object.entries(PT_LAPPAR).map(([k, L]) => `<button data-pn="${k}">${L.e} ${esc(L.n)}</button>`).join('')}</div>`;
}
function ptOpen(ent) {
  if (!G) return; hideMenu();
  const S = gvS(), me = gvMine(), s = cityWalker();
  if (ent) PT.ent = ent; if (!PT.ent) PT.ent = me ? me.ent : GV.ents[0];
  if (!PT.lcd) PT.lcd = `${PT_ADDR(GV).toUpperCase()} · 4${PT.ent}\nTRYCK PÅ ETT NAMN`;
  const list = GV.apts.filter(A => A.ent === PT.ent && A.id !== S.apt).sort((a, b) => b.lnr - a.lnr);
  const rows = list.map(A => ptRow(A) + (PT.sel === A.id ? ptActs(A) : '')).join('');
  const mine = me ? ptRow(me) + (PT.sel === me.id ? ptActs(me) : '') : '';
  const who = s ? (ptThere(s) ? `${s.name} står vid porten.` : `${s.name} är inte här. Ringer man på går ${s.name} dit först.`) : '';
  modal(`<div class="pt-plate glass">
      <div class="pt-top"><i class="pt-grill" aria-hidden="true"></i><div class="pt-lcd" role="status" aria-live="polite">${esc(PT.lcd).replace(/\n/g, '<br>')}</div></div>
      <div class="pt-head"><b>${esc(PT_ADDR(GV))}</b><span class="pt-tabs">${GV.ents.map(e => `<button data-pe="${e}" class="${e === PT.ent ? 'on' : ''}">4${e}</button>`).join('')}</span></div>
      ${mine ? `<div class="pt-mine">${mine}</div>` : ''}
      <div class="pt-list">${rows}</div>
      <p class="pt-who">${esc(who)}</p>
    </div><div class="row end"><button id="pt-x" class="primary">Stäng</button></div>`, 'pt-modal');
  $('#pt-x').onclick = () => { PT.sel = null; PT.lcd = ''; closeModal(); };
  $$('#mbox [data-pe]').forEach(b => b.onclick = () => { PT.ent = b.dataset.pe; PT.sel = null; PT.lcd = ''; sfx('click'); ptOpen(); });
  $$('#mbox [data-pt]').forEach(b => b.onclick = () => {
    const A = gvApt(b.dataset.pt); PT.sel = PT.sel === A.id ? null : A.id; sfx('click');
    const L = ptLabel(A); PT.lcd = `${A.lnr}  ${L.n.toUpperCase()}\n${gvFloorN(A).toUpperCase()}`; ptOpen();
  });
  $$('#mbox [data-pa]').forEach(b => b.onclick = () => ptAct(b.dataset.pa));
  $$('#mbox [data-pn]').forEach(b => b.onclick = () => ptAct('note', b.dataset.pn));
}
function ptAct(k, n) {
  const A = gvApt(PT.sel), s = cityWalker(); if (!A || PT.busy) return;
  if (k === 'ad') return gvShow(A.id);
  if (k === 'home') {
    if (s && ptThere(s)) { cityLeave(s, `${s.name} går hem.`); PT.lcd = `${s.name.toUpperCase()} GÅR HEM`; }
    else PT.lcd = s && present(s) ? `${s.name.toUpperCase()} ÄR REDAN HEMMA` : 'INGEN ATT SKICKA HEM';
    return ptOpen();
  }
  if (k === 'note' && !n) { const el = $('#mbox .pt-notes'); if (el) el.hidden = !el.hidden; return; }
  if (!s) return;
  if (k === 'visit' && !isAdult(s) && s.stage !== 'tonaring') { PT.lcd = `${s.name.toUpperCase()} ÄR FÖR UNG\nFÖR ATT GÅ PÅ BESÖK SJÄLV`; return ptOpen(); }
  const d = { k, id: A.id, n };
  if (!ptThere(s)) {
    const why = ptGo(s, d);
    if (why) { PT.lcd = why.toUpperCase(); return ptOpen(); }
    PT.sel = null; PT.lcd = ''; closeModal(); toast(`${s.name} går till ${PT_ADDR(GV)} för att ${k === 'note' ? 'lämna en lapp' : k === 'visit' ? 'hälsa på' : 'ringa på'}.`, '📟', s);
    return;
  }
  // figuren står vid porten: ring direkt, svaret kommer efter en kort stund
  const S = gvS();
  if (k === 'visit' && S.door && S.door.id === A.id && S.door.sid === s.id && G.t < S.door.until) { ptEnter(s, A); PT.sel = null; PT.lcd = ''; closeModal(); if (venueSim !== s.id) venueOpen(s.id); return; }
  if (k === 'note') { PT.lcd = ptRun(s, d).replace(/^📝 /, ''); return ptOpen(); }
  PT.busy = 1; PT.lcd = `RINGER ${A.lnr} …`; ptOpen(); sfx('click');
  setTimeout(() => {
    PT.busy = 0; if (!G || !s.trip) return;
    const t = ptRun(s, d); PT.lcd = t;
    if (k === 'visit' && s.trip.gvVisit) { PT.sel = null; PT.lcd = ''; closeModal(); if (venueSim !== s.id) venueOpen(s.id); toast(t, '🚪', s); return; }
    if (!$('#modal').hidden && $('#mbox.pt-modal')) ptOpen();
  }, 900);
}

// ---- Mäklaren (Hyra) och telefonen: porttelefonen finns också där -----------------------------------------------------
{
  const _gt = gvTab;
  gvTab = function () { return `<div class="row"><button data-gvpt="1">📟 Porttelefonen på ${PT_ADDR(GV)}</button></div>` + _gt.apply(this, arguments); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-gvpt]'); if (b) { if (typeof telClose === 'function' && TEL.open) telClose(); ptOpen(); } });
}
