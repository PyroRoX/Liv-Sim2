/* Liv_Sim 2 – familjens eget företag i en ledig butikslokal på Butiksgatan.
   Telefonen (Jobb → Eget företag) visar de lediga lokalerna. Familjen väljer bransch, betalar startkostnaden och
   butiken öppnar. Varje dag går butikens resultat (intäkt minus kostnad, från stadens puls i stadspuls.js) till eller
   från familjens pengar. Familjen kan stå i kassan själv, marknadsföra butiken, sälja den eller lägga ned.
   Familjens rykte lockar kunder. Stadsmotorn stänger aldrig familjens butik, men går den back länge medan pengarna
   är slut blir det konkurs. Allt sparas på butiksenheten i city().shops: { spel: 1, start, kost, mark, res: [...], tot }. */
'use strict';

const FTG = {
  start: 25000 * PRIS.foretag,          // startkostnad: hyresdeposition, inredning och första varorna
  hyra: .08,             // familjen betalar också hyra och moms: 8 % av en vanlig dags omsättning
  mark: 2000, markDagar: 7, markF: 1.25,   // marknadsföring: fler kunder en vecka
  ryktF: 500,            // ryktet (0–100) ger upp till 20 % fler kunder
  kassaTimmar: 4,        // att stå i kassan själv ger så här många extra kunder
  konkursDagar: 14       // så många dagar med minus i kassan och slut på pengar innan konkursen
};
const ftgUnits = () => shops().map((u, i) => [u, i]);
const ftgMin = () => ftgUnits().find(([u]) => u.spel) || null;
const ftgK = i => 'butik' + (i + 1);
const ftgHyra = u => { const B = SP_BUTIK[u.type] || [100, 5]; return Math.round(B[0] * B[1] * FTG.hyra); };
const ftgNamn = i => { const u = shops()[i]; return u && SHOP_TYPES[u.type] ? SHOP_TYPES[u.type].n : 'Butiken'; };

// ---- kunderna: ryktet och marknadsföringen ------------------------------------------------------------------------------------
{
  const _sb = spBas;
  spBas = function (k, d) {
    const v = _sb.apply(this, arguments);
    try {
      const u = k.startsWith('butik') && shops()[+k.slice(5) - 1]; if (!u || !u.spel) return v;
      const rep = typeof spar === 'function' ? clamp(spar().rep || 0, 0, 100) : 0;
      return v * (1 + rep / FTG.ryktF) * (u.mark != null && (d ?? dayOf()) <= u.mark ? FTG.markF : 1);
    } catch (e) { return v; }
  };
}

// ---- öppna, sälja och lägga ned ------------------------------------------------------------------------------------------
function ftgOppna(i, typ) {
  const u = shops()[i]; if (!u || u.phase !== 'ledig' || ftgMin() || !SHOP_TYPES[typ]) return false;
  if (!spend(FTG.start)) return false;
  const d = dayOf();
  Object.assign(u, { type: typ, phase: 'open', since: d, until: d + 30, spel: 1, start: d, kost: FTG.start, res: [], tot: 0 });
  delete u.agare; delete u.smLedig; delete u.smStang; delete u.mark;
  const T = SHOP_TYPES[typ];
  news('🎈', `Familjen ${G.name} öppnar ${T.n} på Butiksgatan! ${T.desc}`);
  if (typeof krPost === 'function') krPost(T.e, `Familjen ${G.name} öppnade ${T.n} på Butiksgatan.`, 'spelare');
  if (typeof repAdd === 'function') repAdd(2, `Öppnade ${T.n}`);
  smDirty(); notify(`${T.e} ${T.n} har öppnat! Varje dag går butikens resultat till familjens pengar.`);
  return true;
}
// vad butiken är värd: 40 % av startkostnaden plus tre veckors vinst (aldrig under 3 000 kr)
function ftgVarde(u) { const R = u.res || [], m = R.length ? R.reduce((a, b) => a + b, 0) / R.length : 0; return Math.max(3000, Math.round((FTG.start * .4 + 20 * m) / 100) * 100); }
function ftgSalj() {
  const M = ftgMin(); if (!M) return; const [u, i] = M, v = ftgVarde(u), T = SHOP_TYPES[u.type];
  earn(v); delete u.spel; delete u.mark; u.since = dayOf(); u.until = dayOf() + 30;
  news('🤝', `Familjen ${G.name} har sålt ${T.n}. Den nya ägaren fortsätter driva butiken.`);
  if (typeof krPost === 'function') krPost('🤝', `Familjen ${G.name} sålde ${T.n} för ${kr(v)}.`, 'spelare');
  notify(`Ni sålde ${T.n} för ${kr(v)}.`); smDirty();
}
function ftgStang(konkurs) {
  const M = ftgMin(); if (!M) return; const [u] = M, T = SHOP_TYPES[u.type], d = dayOf();
  u.smStang = 1; u.until = d + 2; u.slut = 1;   // två dagars slutrea, sedan står lokalen ledig
  if (konkurs) { news('📉', `${T.n} har gått i konkurs. Familjen ${G.name} hade inte råd att fortsätta.`); if (typeof repAdd === 'function') repAdd(-3, `${T.n} gick i konkurs`); }
  if (typeof krPost === 'function') krPost(konkurs ? '📉' : '🔒', konkurs ? `${T.n}, familjen ${G.name}s butik, gick i konkurs.` : `Familjen ${G.name} lade ned ${T.n}.`, 'spelare');
  notify(konkurs ? `📉 ${T.n} har gått i konkurs. Butiken har slutrea i två dagar och stänger sedan.` : `${T.n} har slutrea i två dagar och stänger sedan.`);
}

// ---- varje dag: resultatet till familjen -------------------------------------------------------------------------------------
function ftgDag() {
  for (const [u, i] of ftgUnits()) {
    if (!u.spel) continue;
    if (u.phase === 'ledig') { delete u.spel; delete u.slut; continue; }
    const P = stad().p[ftgK(i)]; if (!P || !P.in.length) continue;
    const net = Math.round(P.in[P.in.length - 1] - P.ut[P.ut.length - 1] - ftgHyra(u));
    u.res = (u.res || []).concat(net).slice(-28); u.tot = (u.tot || 0) + net;
    if (net > 0) earn(net); else if (net < 0) spend(-net, false);
    // veckobrev på söndagar
    if (weekday() === 0 && u.res.length >= 7) { const w = u.res.slice(-7).reduce((a, b) => a + b, 0); notify(`${SHOP_TYPES[u.type].e} Veckan för ${SHOP_TYPES[u.type].n}: ${w >= 0 ? '+' : ''}${kr(w)}.`); }
    // konkurs: minus i kassan länge och inga pengar kvar
    if (!u.slut && G.money < 0 && u.res.length >= FTG.konkursDagar && u.res.slice(-FTG.konkursDagar).reduce((a, b) => a + b, 0) < 0) ftgStang(true);
  }
}
{ const _nd = newDay; newDay = function () { _nd.apply(this, arguments); try { ftgDag(); } catch (e) { console.warn('företag', e); } }; }

// ---- att stå i kassan själv --------------------------------------------------------------------------------------------
Object.assign(MOODLETS, { egen_butik: { n: 'Stod i egna butiken', v: 5, emo: 'glad', dur: 480 } });
Object.assign(CACTS, {
  egen_kassa: { n: 'Stå i kassan', e: '🧾', dur: 120, at: SHOP_IDS, adult: 1, hours: [8, 20], ok: s => { const p = s.trip && s.trip.p, u = p && shops()[+p.slice(5) - 1]; return !!(u && u.spel && u.phase !== 'ledig'); },
    eff: { energi: -.2, socialt: .3 }, anim: 'use', meet: .4, mood: 'egen_butik', skill: ['charm', .4],
    done: s => { const p = s.trip.p; spBesokare(p, FTG.kassaTimmar); vlog(s, pick(['Kunderna gillade att ägaren själv stod i kassan.', 'Sålde mer än vanligt idag.', 'En stamkund kom förbi och pratade en stund.'])); } }
});

// en enkel ja/nej-fråga i samma ruta
function ftgFraga(txt, ja) {
  modal(`<h2>🏪 Eget företag</h2><p>${esc(txt)}</p><div class="row end"><button id="ftg-nej">Avbryt</button><button id="ftg-ja" class="primary">Ja</button></div>`);
  $('#ftg-nej').onclick = () => ftgModal(); $('#ftg-ja').onclick = ja;
}
// ---- telefonen: Jobb → Eget företag -------------------------------------------------------------------------------------
function ftgModal(val = {}) {
  const M = ftgMin(), d = dayOf();
  let h = '';
  if (M) {
    const [u, i] = M, T = SHOP_TYPES[u.type], k = ftgK(i), R = u.res || [], v7 = R.slice(-7), snitt = v7.length ? Math.round(v7.reduce((a, b) => a + b, 0) / v7.length) : 0;
    const mark = u.mark != null && d <= u.mark;
    h = `<h2>${T.e} ${esc(T.n)}</h2><p class="sub">Familjen ${esc(G.name)}s butik på Butiksgatan sedan ${dateStr(u.start * 1440)}.${u.slut ? ' <b>Slutrea – stänger snart.</b>' : ''}</p>
      <div class="news">
        <div><p>💰 Resultat senaste veckan: <b>${snitt >= 0 ? '+' : ''}${kr(snitt)}</b> om dagen</p></div>
        <div><p>🧮 Totalt sedan starten: <b>${(u.tot || 0) >= 0 ? '+' : ''}${kr(u.tot || 0)}</b> (startkostnad ${kr(u.kost || FTG.start)})</p></div>
        <div><p>🚶 Ungefär ${Math.round(spBesok(k, 7))} kunder om dagen · trend ${spTrend(k) >= 1.05 ? 'uppåt 📈' : spTrend(k) <= .95 ? 'nedåt 📉' : 'stadig'}</p></div>
        <div><p>⭐ Familjens rykte lockar kunder.${mark ? ` Marknadsföringen pågår till ${dateStr(u.mark * 1440)}.` : ''}</p></div>
      </div>
      <p class="sub">Hyra och moms (${kr(ftgHyra(u))} om dagen) är redan dragna från resultatet. Stå i kassan själv när ni är i butiken så kommer fler kunder. Butiken har ${T.open[0]}–${T.open[1]} öppet.</p>
      <div class="row end">${u.slut ? '' : `<button id="ftg-mark" ${mark || G.money < FTG.mark ? 'disabled' : ''}>📣 Marknadsför (${kr(FTG.mark)})</button><button id="ftg-salj">🤝 Sälj (${kr(ftgVarde(u))})</button><button id="ftg-stang">🔒 Lägg ned</button>`}<button id="ok" class="primary">Stäng</button></div>`;
  } else {
    const lediga = ftgUnits().filter(([u]) => u.phase === 'ledig'), taken = shops().map(u => u.type), ses = seasonOf()[0];
    const typer = Object.keys(SHOP_TYPES).filter(t => !taken.includes(t) && SP_BUTIK[t]);
    const typ = val.typ && typer.includes(val.typ) ? val.typ : typer[0];
    if (!lediga.length) h = `<h2>🏪 Eget företag</h2><p class="sub">Det finns ingen ledig butikslokal på Butiksgatan just nu. När en butik stänger står lokalen tom några dagar, och då kan ni ta den här.</p><div class="row end"><button id="ok" class="primary">Stäng</button></div>`;
    else {
      const [, i] = lediga[0], B = SP_BUTIK[typ] || [100, 5], f = (SP_SES[typ] && SP_SES[typ][ses]) || 1;
      h = `<h2>🏪 Starta eget företag</h2><p class="sub">En butikslokal på Butiksgatan står ledig. Välj bransch. Startkostnaden är ${kr(FTG.start)} (deposition, inredning och de första varorna). Sedan går butikens resultat varje dag till eller från familjens pengar.</p>
        <div class="chips">${typer.map(t => `<button data-typ="${t}" class="${t === typ ? 'on' : ''}">${SHOP_TYPES[t].e} ${esc(SHOP_TYPES[t].n.split(' ')[0])}</button>`).join('')}</div>
        <div class="news"><div><p><b>${SHOP_TYPES[typ].e} ${esc(SHOP_TYPES[typ].n)}</b>: ${esc(SHOP_TYPES[typ].desc)}</p></div>
        <div><p>🚶 Ungefär ${Math.round(B[1] * f)} kunder om dagen nu (${f > 1.05 ? 'högsäsong' : f < .95 ? 'lågsäsong' : 'jämnt året runt'}) · ${B[0]} kr per kund · hyra och moms ca ${kr(Math.round(B[0] * B[1] * FTG.hyra))} om dagen</p></div>
        <div><p>⭐ Ett gott rykte, marknadsföring och att stå i kassan själv ger fler kunder.</p></div></div>
        <div class="row end"><button id="ftg-oppna" class="primary" ${G.money < FTG.start || !hh().some(isAdult) ? 'disabled' : ''}>Öppna (${kr(FTG.start)})</button><button id="ok">Stäng</button></div>`;
      h += `<input type="hidden" id="ftg-i" value="${i}"><input type="hidden" id="ftg-typ" value="${typ}">`;
    }
  }
  modal(h);
  $('#ok').onclick = closeModal;
  $$('#mbox [data-typ]').forEach(b => b.onclick = () => ftgModal({ typ: b.dataset.typ }));
  const on = (id, fn) => { const b = $('#' + id); if (b) b.onclick = fn; };
  on('ftg-oppna', () => { if (ftgOppna(+$('#ftg-i').value, $('#ftg-typ').value)) ftgModal(); });
  on('ftg-mark', () => { const M2 = ftgMin(); if (M2 && spend(FTG.mark)) { M2[0].mark = dayOf() + FTG.markDagar; toast('Affischer och annonser är ute i stan!', '📣'); ftgModal(); } });
  on('ftg-salj', () => { const M2 = ftgMin(); if (M2) ftgFraga(`Sälja ${ftgNamn(M2[1])} för ${kr(ftgVarde(M2[0]))}?`, () => { ftgSalj(); closeModal(); }); });
  on('ftg-stang', () => { const M2 = ftgMin(); if (M2) ftgFraga(`Lägga ned ${ftgNamn(M2[1])}? Butiken har slutrea i två dagar och stänger sedan.`, () => { ftgStang(false); ftgModal(); }); });
}
{
  const J = TEL_APPS.find(a => a.id === 'jobb');
  if (J) (J.top = J.top || []).push({ id: 'ph-ftg', ic: 'butik', n: 'Eget företag', get sub() { try { const M = ftgMin(); if (M) { const R = M[0].res || [], v = R.slice(-7), s = v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0; return `${ftgNamn(M[1])} · ${s >= 0 ? '+' : ''}${kr(s)} om dagen`; } return shops().some(u => u.phase === 'ledig') ? 'En butikslokal står ledig!' : 'Starta en butik på Butiksgatan'; } catch (e) { return ''; } }, fn: () => ftgModal() });
}
