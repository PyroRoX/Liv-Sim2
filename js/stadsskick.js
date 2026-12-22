/* Liv_Sim 2 – spelaren och stadsdelarnas skick (bygger på stadsmotor.js).
   Familjen kan göra stan finare: plocka skräp, tvätta bort klotter, skänka blomlådor och ordna en städdag på torget.
   Skicket stiger direkt, och ett gott skick höjer trivseln lite, så att insatsen håller i sig och sprider sig.
   Insatsen syns i stadskrönikan och ger gott rykte. */
'use strict';

const SK_DEL_N = { centrum: 'Centrum', villa: 'Villaområdet', utkant: 'Utkanten' };
// vilken stadsdel en plats ligger i (Stadsparken räknas till Centrum)
function skDel(pk) {
  const P = PLACES[pk]; if (!P || P.x == null) return null;
  const A = areaAt(P.x + (P.w || 0) / 2, P.y + (P.d || 0) / 2), k = A ? A.k : 'utkant';
  return k === 'park' ? 'centrum' : k;
}
const skNu = s => { const V = s && s.trip; return V ? skDel(placeKey(V.p)) : null; };
const skVarde = A => (smState().skick[A] ?? SM.skick0);
// spelarens insats: höjer skicket direkt, sparas för krönikan och ger rykte
function skBidra(s, A, v, why, rep = 1) {
  const S = smState(); S.skick[A] = clamp(skVarde(A) + v, 0, 100);
  S.ply = S.ply || {}; S.ply[A] = dayOf();
  if (rep && typeof repAdd === 'function') repAdd(rep, why);
  smDirty();
}
const skIdag = A => ((smState().ply || {})[A] === dayOf());
const SK_UTE = Object.keys(PLACES).filter(k => PLACES[k].x != null && !['sjukhus', 'polis'].includes(k));

Object.assign(MOODLETS, {
  stadsstadare: { n: 'Gjorde stan finare', v: 5, emo: 'glad', dur: 360 },
  stadag: { n: 'Städdag med grannarna', v: 8, emo: 'glad', dur: 600 }
});
Object.assign(CACTS, {
  plocka_skrap: { n: 'Plocka skräp i kvarteret', e: '🧤', dur: 45, at: SK_UTE, hours: [7, 21], ok: s => { const A = skNu(s); return !!A && skVarde(A) < 80 && !skIdag(A) && stageIdx(s) >= 1; },
    eff: { energi: -.1, hygien: -.08 }, anim: 'use', meet: .2, mood: 'stadsstadare',
    done: s => { const A = skNu(s); if (!A) return; skBidra(s, A, 3, `Plockade skräp i ${SK_DEL_N[A]}`); vlog(s, pick(['Fyllde en hel sopsäck med burkar och papper.', 'Plockade skräp längs trottoaren. En granne tackade.', 'Gatan ser mycket finare ut nu.'])); } },
  klotter_bort: { n: 'Tvätta bort klotter', e: '🧽', dur: 60, cost: 80, at: SK_UTE, hours: [8, 19], adult: 1, ok: s => { const A = skNu(s); return !!A && skVarde(A) < 60 && !skIdag(A); },
    eff: { energi: -.15, hygien: -.12 }, anim: 'use', mood: 'stadsstadare',
    done: s => { const A = skNu(s); if (!A) return; skBidra(s, A, 5, `Tvättade bort klotter i ${SK_DEL_N[A]}`); vlog(s, 'Skrubbade elskåpen rena från klotter.'); } },
  blomlador: { n: 'Skänka blomlådor', e: '🌷', dur: 20, cost: 1500, at: SK_UTE, hours: [9, 18], adult: 1,
    ok: s => { const A = skNu(s), L = (smState().gava || {})[A]; return !!A && skVarde(A) < 95 && (L == null || dayOf() - L >= 7); },
    eff: { komfort: .2 }, anim: 'use', mood: 'stadsstadare',
    done: s => { const A = skNu(s); if (!A) return; const S = smState(); (S.gava = S.gava || {})[A] = dayOf();
      skBidra(s, A, 8, `Skänkte blomlådor till ${SK_DEL_N[A]}`, 2);
      news('🌷', `Familjen ${G.name} har skänkt blomlådor till ${SK_DEL_N[A]}. Grannarna tackar!`);
      if (typeof krPost === 'function') krPost('🌷', `Familjen ${G.name} skänkte blomlådor till ${SK_DEL_N[A]}.`, 'spelare');
      vlog(s, 'Blomlådorna står nu längs gatan.'); } },
  stadag: { n: 'Ordna städdag med grannarna', e: '🧹', dur: 120, at: ['torg'], hours: [9, 15], adult: 1,
    ok: () => weekday() === 6 && dayOf() - (smState().stadag ?? -99) >= 14, eff: { socialt: .6, energi: -.15 }, anim: 'use', meet: .6, mood: 'stadag',
    done: s => {
      const S = smState(); S.stadag = dayOf();
      // grannarna som kommer: sociala, på gott humör och gärna lediga
      const kand = nlAgents().filter(isAdult); for (const n of kand) if (typeof nlInit === 'function') nlInit(n);
      const hjalp = kand.filter(n => n.nb && n.pers).map(n => [n, n.pers.social + n.nb.humor / 2 + (n.wk ? 0 : 20) + Math.random() * 40]).sort((a, b) => b[1] - a[1]).slice(0, 2 + rnd(4)).map(x => x[0]);
      for (const A of Object.keys(SK_DEL_N)) S.skick[A] = clamp(skVarde(A) + (A === 'centrum' ? 8 : 4), 0, 100);
      S.ply = S.ply || {}; S.ply.centrum = dayOf();
      for (const n of hjalp) { n.nb.socialt = clamp(n.nb.socialt + 10, 0, 100); n.nb.humor = clamp(n.nb.humor + 6, 0, 100); try { const r = rel(s, n); r.met = 1; r.f = Math.min(100, r.f + 5); } catch (e) { tyst(e); } }
      if (typeof repAdd === 'function') repAdd(3, 'Ordnade städdag på torget');
      const namn = hjalp.map(n => n.name);
      news('🧹', `Städdag på torget! ${s.name}${namn.length ? ', ' + krLista(namn) : ''} plockade skräp i hela stan.`);
      if (typeof krPost === 'function') krPost('🧹', `${s.name} ordnade städdag på torget${namn.length ? ` och ${namn.length} grannar hjälpte till` : ''}.`, 'spelare');
      vlog(s, namn.length ? `${krLista(namn)} kom och hjälpte till!` : 'Det kom inte så många, men torget blev fint.'); smDirty();
    } }
});

// ett gott skick gör att folk trivs lite bättre (och ett dåligt tvärtom), så att en insats håller i sig
{ const _tn = spTrivselNu; spTrivselNu = function () { const out = _tn.apply(this, arguments); try { const S = smState(); for (const A in out) if (S.skick[A] != null) out[A] = clamp(out[A] + clamp((S.skick[A] - 60) * .1, -4, 4), 0, 100); } catch (e) { tyst(e); } return out; }; }

// skicket syns överst i stadskrönikan
if (typeof krHtml === 'function') {
  const _kh = krHtml;
  krHtml = function () {
    let top = '';
    try { top = `<div class="news"><div><p>${Object.entries(SK_DEL_N).map(([A, n]) => { const v = Math.round(skVarde(A)); return `${v >= 70 ? '🌷' : v >= 45 ? '🏘️' : '🗑️'} <b>${n}</b> ${v} %`; }).join(' · ')}</p></div></div><p class="sub">Stadsdelarnas skick. Plocka skräp, tvätta bort klotter eller skänk blomlådor när ni är ute i stan, eller ordna städdag på torget en lördag.</p>`; } catch (e) { tyst(e); }
    return top + _kh.apply(this, arguments);
  };
}
