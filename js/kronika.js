/* Liv_Sim 2 – stadskrönikan (steg 4 av den levande staden).
   Stadens stora händelser samlas i G.stad.kr: stadsmotorns beslut (stadsmotor.js), grannarnas uppfyllda mål (npcmal.js),
   bröllop, dödsfall och flyttar. Den 1:a varje månad skrivs ett kapitel om månaden som gått, med text som byggs av
   stadens puls (stadspuls.js): befolkning, samlingsplatser, butikernas kassa och trivseln i stadsdelarna.
   Krönikan läses i Stadsarkivet (Nyheter-appen i telefonen), under fliken Stadskrönikan. */
'use strict';

const KR_KAP_MAX = 36;   // så många månadskapitel som sparas (tre år)
const KR_DEL_N = { centrum: 'Centrum', villa: 'Villaområdet', utkant: 'Utkanten', park: 'Stadsparken' };

function krS() { const S = stad(); S.kr = S.kr || []; S.kap = S.kap || []; return S; }
// en händelse till krönikan (samma lista som stadsmotorn skriver i)
function krPost(e, t, typ) { const S = krS(); S.kr.push({ d: dayOf(), e, t, typ }); if (S.kr.length > 200) S.kr.splice(0, S.kr.length - 200); }

// ---- händelser från resten av spelet ---------------------------------------------------------------------------------
if (typeof malKlar === 'function') { const _mk = malKlar; malKlar = function (n) { const D = typeof malDef === 'function' && malDef(n), t = typeof malTxt === 'function' ? malTxt(n, 'klar') : ''; _mk.apply(this, arguments); try { if (D && t) krPost(D.e, t, 'mal'); } catch (e) { tyst(e); } }; }
if (typeof kyrkaNpcDeath === 'function') { const _kd = kyrkaNpcDeath; kyrkaNpcDeath = function (n) { _kd.apply(this, arguments); try { krPost('🕯️', `${n.name} ${n.sur} gick bort${typeof ageY === 'function' ? `, ${ageY(n)} år gammal` : ''}.`, 'dod'); } catch (e) { tyst(e); } }; }
if (typeof kyrkaNpcWedding === 'function') { const _kw = kyrkaNpcWedding; kyrkaNpcWedding = function (a, b) { _kw.apply(this, arguments); try { krPost('💒', `${a.name} och ${b.name} gifte sig.`, 'gift'); } catch (e) { tyst(e); } }; }
if (typeof nlMoveOut === 'function') { const _mo = nlMoveOut; nlMoveOut = function (n, why, withFam) { const ok = _mo.apply(this, arguments); try { if (ok) krPost('🚚', `${n.name} ${n.sur} flyttade från stan.`, 'flytt'); } catch (e) { tyst(e); } return ok; }; }

// ---- ett kapitel om en månad -------------------------------------------------------------------------------------------
const krPlats = k => (PLACES[k] && PLACES[k].n) || k;
const krLista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' och ' + L[L.length - 1];
function krKapitel(d0, d1) {
  const S = krS(), D = calDate(d0), ev = S.kr.filter(x => x.d >= d0 && x.d < d1), dagar = Math.max(1, Math.min(SP_DAGAR, d1 - d0)), txt = [];
  const mn = MONTHS[D.m], Mn = mn[0].toUpperCase() + mn.slice(1);
  // inledning efter årstiden
  const ses = seasonOf(d0 * 1440)[0];
  txt.push(pick({ sommar: [`${Mn} var en månad av långa ljusa kvällar.`, `${Mn} bjöd på sommar i stan.`], vinter: [`${Mn} var mörk och kall, och folk höll sig gärna inne.`, `Under ${mn} låg vintern tung över stan.`], var: [`${Mn} kom med ljusare dagar och de första vårtecknen.`, `Under ${mn} vaknade stan sakta efter vintern.`], host: [`${Mn} färgade träden i rött och gult.`, `Under ${mn} blev kvällarna mörkare och regnet vanligare.`] }[ses] || [`Så gick ${mn} i stan.`]));
  // befolkningen
  const H = S.h.filter(x => x.d >= d0 - 1 && x.d < d1);
  if (H.length > 1) { const a = H[0].bef, b = H[H.length - 1].bef; txt.push(b > a ? `Stan växte från ${a} till ${b} invånare.` : b < a ? `Stan krympte från ${a} till ${b} invånare.` : `Stan hade ${b} invånare, lika många som när månaden började.`); }
  // samlingsplatsen och butikernas kassa
  const pl = Object.keys(SP_PLATS || {}).filter(k => PLACES[k] && spAktiv(k));
  const topp = pl.map(k => [k, spBesok(k, dagar)]).sort((a, b) => b[1] - a[1])[0];
  if (topp && topp[1] >= 1) txt.push(`${krPlats(topp[0])} var månadens samlingsplats, med ungefär ${Math.round(topp[1])} besök om dagen.`);
  const kassa = pl.map(k => [k, spKassa(k, dagar)]).sort((a, b) => b[1] - a[1]);
  if (kassa.length > 1) { const [bk, bv] = kassa[0], [sk, sv] = kassa[kassa.length - 1]; txt.push(sv < 0 ? `Det gick bäst för ${krPlats(bk)} (${Math.round(bv)} kr plus om dagen), sämst för ${krPlats(sk)} som gick back.` : `Det gick bäst för ${krPlats(bk)}, och alla ställen gick med vinst.`); }
  // trivseln jämfört med förra kapitlet
  const nu = {}; for (const A in S.a) nu[A] = Math.round(spTrivsel(A, dagar));
  const fore = S.kapT || {}, upp = [], ned = [];
  for (const A in nu) if (fore[A] != null) { const x = nu[A] - fore[A]; if (x >= 4) upp.push(KR_DEL_N[A] || A); else if (x <= -4) ned.push(KR_DEL_N[A] || A); }
  if (upp.length || ned.length) txt.push(`${upp.length ? `Folk trivdes bättre i ${krLista(upp)}` : ''}${upp.length && ned.length ? ', men sämre i ' : ned.length ? 'Folk trivdes sämre i ' : ''}${ned.length ? krLista(ned) : ''}.`);
  S.kapT = nu;
  // det som hände
  const typ = k => ev.filter(x => x.typ === k), mal = typ('mal'), gift = typ('gift'), dod = typ('dod'), flytt = typ('flytt');
  const stora = ev.filter(x => !x.typ);
  if (mal.length) txt.push(mal.length === 1 ? 'En granne nådde sitt mål: ' + mal[0].t : `${mal.length} grannar nådde sina mål. Bland annat: ${pick(mal).t}`);
  if (gift.length) txt.push(gift.length === 1 ? gift[0].t : `Det blev ${gift.length} bröllop.`);
  if (dod.length) txt.push(dod.length === 1 ? 'Stan sörjde: ' + dod[0].t : `Stan sörjde ${dod.length} invånare.`);
  if (flytt.length > 1) txt.push(`${flytt.length} hushåll flyttade härifrån.`);
  if (!ev.length) txt.push('Det var en lugn månad utan stora händelser.');
  // stämningen
  const vals = Object.values(nu), m = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 50;
  txt.push(m >= 70 ? 'Stämningen i stan var strålande.' : m >= 55 ? 'Stämningen i stan var god.' : m >= 40 ? 'Stämningen i stan var blandad.' : 'Det var en tung månad för många.');
  return { y: D.y, m: D.m, d0, d1, txt: txt.join(' '), ev: stora.concat(mal, gift, dod, flytt).sort((a, b) => a.d - b.d).map(x => [x.d, x.e, x.t]), trivsel: Math.round(m) };
}
// den 1:a i månaden skrivs kapitlet om månaden som gått
function krDag() {
  const d = dayOf(), D = calDate(d); if (D.d !== 1) return;
  const S = krS(), d0 = calDay(D.m ? D.y : D.y - 1, D.m ? D.m - 1 : 11, 1);
  if (S.kap.some(k => k.d0 === d0)) return;
  const K = krKapitel(Math.max(d0, S.krStart ?? d0), d); K.d0 = d0;
  S.kap.unshift(K); if (S.kap.length > KR_KAP_MAX) S.kap.length = KR_KAP_MAX;
  news('📜', `Stadskrönikan för ${MONTHS[K.m]} är skriven. Läs den i Stadsarkivet.`);
}
{ const _nd = newDay; newDay = function () { _nd.apply(this, arguments); try { const S = krS(); if (S.krStart == null) S.krStart = dayOf(); krDag(); } catch (e) { console.warn('krönika', e); } }; }

// ---- Stadsarkivet: fliken Stadskrönikan --------------------------------------------------------------------------------
function krHtml() {
  const S = krS(), D = dateOf(), d0 = calDay(D.y, D.m, 1), nu = S.kr.filter(x => x.d >= d0);
  const evRad = L => L.length ? `<div class="news">${L.slice().reverse().map(([d, e, t]) => `<div><p>${e} ${esc(t)} <small>· ${calDate(d).d} ${MONTHS[calDate(d).m]}</small></p></div>`).join('')}</div>` : '';
  let h = `<h3>${MONTHS[D.m][0].toUpperCase() + MONTHS[D.m].slice(1)} år ${D.y} · pågår</h3>` + (nu.length ? evRad(nu.map(x => [x.d, x.e, x.t])) : '<p class="sub">Inget stort har hänt än den här månaden.</p>');
  for (const K of S.kap) h += `<h3>${MONTHS[K.m][0].toUpperCase() + MONTHS[K.m].slice(1)} år ${K.y}</h3><p>${esc(K.txt)}</p>${evRad(K.ev)}`;
  if (!S.kap.length) h += '<p class="sub">Det första kapitlet skrivs den 1:a nästa månad.</p>';
  return h;
}
if (typeof archiveModal === 'function') {
  const _am = archiveModal;
  archiveModal = function (tab = 'tidning') {
    _am.call(this, tab === 'kronika' ? 'tidning' : tab);
    try {
      const chips = document.querySelector('#mbox .chips'); if (!chips) return;
      chips.insertAdjacentHTML('beforeend', `<button data-tab="kronika">🏙️ Stadskrönikan</button>`);
      const b = chips.querySelector('[data-tab="kronika"]'); b.onclick = () => archiveModal('kronika');
      if (tab === 'kronika') { chips.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const A = document.querySelector('#mbox .arch'); if (A) A.innerHTML = krHtml(); }
    } catch (e) { console.warn('krönika', e); }
  };
}
