/* Liv_Sim 2 – stadens puls (steg 1 av den levande staden): mäter hur det går för stadens platser och stadsdelar.
   Varje speldag sparas:
   - besök per plats (personer × timmar, från NPC:ernas vardag i npcliv.js och familjens besök i stan)
   - intäkt per plats (vad besökarna handlar för) och platsens dagskostnad, så att kassan visar om det går runt
   - trivsel per stadsdel (de boendes humör och hur de kommer överens)
   - befolkning, arbetslösa och hushållens ekonomi
   Inget i spelet ändras av mätningen. Stadsmotorn (nästa steg) läser siffrorna och fattar beslut.
   NPC:erna går nu också till restaurangen, salongen, macken, butikerna och kyrkan, så att alla platser får besök. */
'use strict';

// ---- platserna -----------------------------------------------------------------------------------------------
// pris = vad en besökstimme ger i kassan, bas = besökstimmar per dag från stadens övriga invånare (de man inte ser),
// kost = platsens dagskostnad (hyra, löner, varor) = 95 % av vad grundflödet ger. Grundflödet ensamt går alltså ungefär jämnt ut, så det är NPC:ernas och
// familjens besök som avgör om det går bra eller dåligt. pub = offentlig plats utan kassa.
const SP_PLATS = {
  kafe: { pris: 45, bas: 16 }, klubb: { pris: 140, bas: 5 }, gym: { pris: 60, bas: 10 }, torg: { pris: 70, bas: 14 },
  restaurang: { pris: 190, bas: 7 }, salong: { pris: 260, bas: 3 }, mack: { pris: 60, bas: 14 }, taxi: { pris: 150, bas: 4 }, butik1: { butik: 1 }, butik2: { butik: 1 }, butik3: { butik: 1 },
  park: { pub: 1 }, bibliotek: { pub: 1 }, kyrka: { pub: 1 }, skola: { pub: 1 }, polis: { pub: 1 }, sjukhus: { pub: 1 }
};
// butikerna: pris och grundflöde efter vad det är för butik (kostnaden blir lika stor som grundflödet ger)
const SP_BUTIK = { glass: [55, 14], blommor: [120, 6], bok: [150, 5], pizza: [110, 12], second: [90, 8], leksak: [160, 5], spel: [200, 4], bageri: [50, 18], frisor: [250, 3] };
// årstid och väder: vissa platser lever på sommaren, andra på vintern
const SP_SES = { glass: { sommar: 1.7, var: 1, host: .6, vinter: .3 }, torg: { sommar: 1.3, vinter: .6 }, kafe: { vinter: 1.15, sommar: .9 }, gym: { var: 1.2, vinter: 1.1, sommar: .8 }, blommor: { var: 1.5, vinter: .7 } };
const spButik = k => { const i = +k.slice(5) - 1, u = shops()[i], T = shopOf(i); return T && SP_BUTIK[u.type] ? { typ: u.type, pris: SP_BUTIK[u.type][0], bas: SP_BUTIK[u.type][1], kost: Math.round(SP_BUTIK[u.type][0] * SP_BUTIK[u.type][1] * spVeckoSnitt(k) * .95) } : null; };
// veckodagen: klubben lever på helgen, salongen har stängt på söndagar, de flesta har färre kunder på söndagen
const spVeckoF = (k, wd) => ({ klubb: wd === 5 || wd === 6 ? 2.6 : .35, restaurang: wd === 0 || wd >= 5 ? 1.5 : .85, torg: wd === 6 ? 1.8 : wd === 0 ? .5 : 1, salong: wd === 0 ? 0 : 1 }[k] ?? (wd === 0 ? .7 : 1));
const spVeckoSnitt = k => [0, 1, 2, 3, 4, 5, 6].reduce((a, wd) => a + spVeckoF(k, wd), 0) / 7;   // kostnaden räknas på en hel veckas snitt
for (const [k, D] of Object.entries(SP_PLATS)) if (D.bas && D.kost == null) D.kost = Math.round(D.pris * D.bas * spVeckoSnitt(k) * .95);
const spDef = k => SP_PLATS[k] && SP_PLATS[k].butik ? spButik(k) : SP_PLATS[k];
// dagens grundflöde: veckodag, årstid, väder, trivseln i stadsdelen och lite slump
function spBas(k, d = dayOf()) {
  const D = spDef(k); if (!D || !D.bas) return 0;
  const wd = weekday(d * 1440), se = seasonOf(d * 1440)[0], typ = D.typ || k, P = PLACES[k];
  let f = spVeckoF(k, wd);
  f *= (SP_SES[typ] && SP_SES[typ][se]) || 1;
  if (['torg', 'glass'].includes(typ) && ['regn', 'storm', 'sno'].includes(G.weather)) f *= .7;
  try { if (P) f *= .8 + spTrivsel(areaAt(P.x + P.w / 2, P.y + P.d / 2).k) / 250; } catch (e) { tyst(e); }
  return D.bas * f * (.85 + hash(d, k.length * 7 + k.charCodeAt(0)) * .3);
}
const SP_DAGAR = 28;   // så många dagar bakåt som sparas

// ---- tillståndet (G.stad) -------------------------------------------------------------------------------------
// idag: { b: {plats: besök}, in: {plats: kr} }, p: {plats: { b: alla besök, n: NPC:ernas och familjens besök, in: intäkt, ut: kostnad }}, a: {stadsdel: [trivsel ...]},
// h: [{ d, bef, arb, eko }] (befolkningen per dag)
function stad() {
  if (!G.stad) G.stad = { v: 1, idag: { b: {}, in: {} }, p: {}, a: {}, h: [] };
  const S = G.stad; S.idag = S.idag || { b: {}, in: {} }; S.p = S.p || {}; S.a = S.a || {}; S.h = S.h || [];
  return S;
}
const spPush = (L, v) => { L.push(Math.round(v)); if (L.length > SP_DAGAR) L.splice(0, L.length - SP_DAGAR); };
const spMean = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0;
// en plats har bara kassa om den har öppet (en tom butikslokal kostar inget och tjänar inget)
const spAktiv = k => !!PLACES[k] && !(k.startsWith('butik') && !shopOf(+k.slice(5) - 1));
function spNamnBesok(k, n = 7) { const P = stad().p[k]; return P && P.n ? spMean(P.n.slice(-n)) : 0; }
function spBesok(k, n = 7) { const P = stad().p[k]; return P ? spMean(P.b.slice(-n)) : 0; }
function spKassa(k, n = 7) { const P = stad().p[k]; return P ? spMean(P.in.slice(-n)) - spMean(P.ut.slice(-n)) : 0; }
// trenden: de senaste n dagarna jämfört med n dagar innan (1 = oförändrat)
function spTrend(k, n = 7) { const P = stad().p[k]; if (!P || P.b.length < n * 2) return 1; const a = spMean(P.b.slice(-n)), b = spMean(P.b.slice(-2 * n, -n)); return b ? a / b : a ? 2 : 1; }
function spTrivsel(area, n = 7) { const L = stad().a[area]; return L && L.length ? spMean(L.slice(-n)) : 50; }

// ---- mätningen ---------------------------------------------------------------------------------------------
function spBesokare(k, w = 1) { const I = stad().idag; I.b[k] = (I.b[k] || 0) + w; const D = spDef(k); if (D && D.pris) I.in[k] = (I.in[k] || 0) + D.pris * w; }
// NPC:erna: en besökstimme för varje granne som är på en plats
{
  const _nt = nlTick;
  nlTick = function () {
    _nt.apply(this, arguments);
    try { for (const n of nlAgents()) { const at = n.akt && n.akt.at; if (at && PLACES[at] && n.akt.k !== 'jobba' && !String(n.akt.k).startsWith('butiksjobb')) spBesokare(at); } } catch (e) { console.warn('stadspuls', e); }
  };
}
// familjen: ett besök räknas som två besökstimmar, och det man köper går till platsens kassa
{
  const _ca = cityArrive;
  cityArrive = function (s) { _ca.apply(this, arguments); try { const p = s.trip && s.trip.p; if (p && PLACES[p]) spBesokare(p, 2); } catch (e) { tyst(e); } };
  const _sa = startAct;
  startAct = function (s) {
    const m0 = G.money; _sa.apply(this, arguments);
    try { const p = s.trip && s.trip.p, d = m0 - G.money; if (p && d > 0 && PLACES[p]) { const I = stad().idag; I.in[p] = (I.in[p] || 0) + d; } } catch (e) { tyst(e); }
  };
}
// trivsel i en stadsdel: de boendes humör och sociala liv, minus ovänskaper mellan grannar som bor där
function spTrivselNu() {
  const res = {};
  for (const h of households()) {
    let A = 'utkant'; try { const q = homeGeo(h); A = areaAt(q.hx + q.hw / 2, q.hy + q.hd / 2).k; } catch (e) { tyst(e); }
    for (const n of h.members) if (n.nb) (res[A] = res[A] || []).push(n);
  }
  const out = {};
  for (const [A, L] of Object.entries(res)) {
    let v = spMean(L.map(n => n.nb.humor * .7 + n.nb.socialt * .3)), fiender = 0;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (((G.rels[relKey(L[i].id, L[j].id)] || {}).f || 0) < -30) fiender++;
    out[A] = clamp(v - Math.min(25, fiender / L.length * 15), 0, 100);   // ovänskaperna räknas som andel av de boende
  }
  return out;
}
// dagens siffror sparas när dagen tar slut
function spDag() {
  const S = stad(), I = S.idag;
  for (const k in SP_PLATS) {
    if (!PLACES[k]) continue;
    const P = S.p[k] = S.p[k] || { b: [], n: [], in: [], ut: [] }, on = spAktiv(k), D = spDef(k);
    P.n = P.n || [];
    const bas = on && D && D.bas ? spBas(k, dayOf() - 1) : 0, named = I.b[k] || 0;
    spPush(P.b, named + bas); spPush(P.n, named); spPush(P.in, on && D && D.pris ? (I.in[k] || 0) + bas * D.pris : 0); spPush(P.ut, on && D && D.kost ? D.kost : 0);
  }
  for (const [A, v] of Object.entries(spTrivselNu())) spPush(S.a[A] = S.a[A] || [], v);
  const vuxna = G.npcs.filter(n => n.stage === 'ung' || n.stage === 'vuxen');
  S.h.push({ d: dayOf() - 1, bef: G.npcs.length, arb: vuxna.filter(n => !n.wk).length, eko: Math.round(spMean(G.npcs.filter(n => n.nb).map(n => n.nb.ekonomi))) });
  if (S.h.length > SP_DAGAR * 4) S.h.splice(0, S.h.length - SP_DAGAR * 4);
  S.idag = { b: {}, in: {} };
}
{ const _nd = newDay; newDay = function () { try { spDag(); } catch (e) { console.warn('stadspuls', e); } _nd.apply(this, arguments); }; }
// en sammanställning (för stadsmotorn och testerna)
function spRapport(n = 7) {
  const plats = {};
  for (const k in SP_PLATS) if (PLACES[k]) plats[k] = { besok: +spBesok(k, n).toFixed(1), npc: +spNamnBesok(k, n).toFixed(1), kassa: Math.round(spKassa(k, n)), trend: +spTrend(k, n).toFixed(2), aktiv: spAktiv(k) };
  const del = {}; for (const A in stad().a) del[A] = Math.round(spTrivsel(A, n));
  return { plats, del, bef: stad().h.slice(-1)[0] || null };
}

// man handlar gärna där man känner ägaren eller den som står i kassan (familjen, en granne som äger butiken, den anställda)
function spKand(n, u) {
  if (!u) return 0;
  const f = id => ((G.rels[relKey(n.id, id)] || {}).f || 0), bonus = v => v >= 60 ? 12 : v >= 30 ? 6 : 0;
  let b = 0;
  if (u.spel) b = Math.max(b, ...hh().map(s => bonus(f(s.id))));
  if (u.agare != null && u.agare !== n.id) b = Math.max(b, bonus(f(u.agare)));
  if (u.anst != null && u.anst !== n.id) b = Math.max(b, bonus(f(u.anst)));
  return b;
}
// ---- NPC:erna går till fler platser ------------------------------------------------------------------------------
Object.assign(NL_ACT, {
  restaurang: { n: 'Äter på restaurang', e: '🍽️', at: 'restaurang', fx: { socialt: 6, humor: 5, ekonomi: -8 } },
  salong: { n: 'Klipper sig', e: '💇', at: 'salong', fx: { humor: 6, ekonomi: -7 } },
  mack: { n: 'Tankar och köper kaffe', e: '⛽', at: 'mack', fx: { ekonomi: -3, humor: 1 } },
  butik1: { n: 'Handlar i butiken', e: '🛍️', at: 'butik1', fx: { humor: 4, ekonomi: -5 } },
  butik2: { n: 'Handlar i butiken', e: '🛍️', at: 'butik2', fx: { humor: 4, ekonomi: -5 } },
  butik3: { n: 'Handlar i butiken', e: '🛍️', at: 'butik3', fx: { humor: 4, ekonomi: -5 } },
  kyrka: { n: 'Är i kyrkan', e: '⛪', at: 'kyrka', fx: { humor: 4, socialt: 4 } }
});
{
  const _ns = nlScores;
  nlScores = function (n, h, wd) {
    const out = _ns.apply(this, arguments);
    try {
      if (out.length === 1 && (out[0][0] === 'sova' || out[0][0] === 'jobba' || out[0][0] === 'skola')) return out;
      if (h >= 22 || h < 7) return out;
      const P = n.pers, N = n.nb, old = n.stage === 'aldre', teen = n.stage === 'tonaring', add = (k, s) => { if (s > 0 && PLACES[NL_ACT[k].at] && isOpen(PLACES[NL_ACT[k].at], h)) out.push([k, s]); };
      if (!teen && N.ekonomi > 40 && ((h >= 11 && h < 14) || (h >= 17 && h < 21))) add('restaurang', (N.ekonomi - 40) / 3 + P.social / 10 + (wd === 0 || wd >= 5 ? 4 : 0));
      if (N.ekonomi > 35 && h >= 9 && h < 18) add('salong', 2 + (N.humor < 40 ? 6 : 0) + (hash(n.id, dayOf() >> 3) < .15 ? 14 : 0));
      if (!teen && !old && N.ekonomi > 15) add('mack', 3 + (h >= 6 && h < 9 ? 4 : 0));
      for (const k of SHOP_IDS) if (shopOf(+k.slice(5) - 1) && N.ekonomi > 20) add(k, (N.ekonomi > 60 ? 10 : N.ekonomi > 30 ? 5 : 0) + P.nyfiken / 12 + spKand(n, shops()[+k.slice(5) - 1]));
      // parken och torget lockar när vädret är fint, särskilt på helger och efter jobbet
      const fint = !['regn', 'storm', 'sno'].includes(G.weather), se = seasonOf()[0];
      if (fint && se !== 'vinter' && h >= 9 && h < 20) add('park', 8 + (wd === 0 || wd === 6 ? 8 : 0) + (h >= 16 ? 4 : 0) + (n.stage === 'aldre' ? 6 : 0));
      if (h >= 9 && h < 17 && N.ekonomi > 15) add('torg', 4 + (wd === 6 ? 12 : 0) + (N.ekonomi > 50 ? 4 : 0));
      if (PLACES.kyrka) add('kyrka', wd === 0 && h >= 10 && h < 12 ? (old ? 40 : 8) + (typeof kyHoly === 'function' && kyHoly() ? 25 : 0) : old ? 3 : 0);
    } catch (e) { console.warn('stadspuls', e); }
    return out;
  };
}
