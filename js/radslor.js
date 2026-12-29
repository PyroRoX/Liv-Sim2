/* Liv_Sim 2 – rädslor, motsatsen till önskningar. Alla från barn och uppåt bär på en rädsla i taget som passar läget och personligheten.
   Närmar den sig blir personen orolig (en kram eller ett djupt samtal lugnar). Slår den in mår hen sämre ett par dagar. Går det
   RADD.dagar utan att den slår in har hen övervunnit den, blir modigare och får lyckopoäng.
   s.radd = { id, d (data från start, t.ex. vem det gäller), t, nara, lugn } och s.raddVila = när nästa rädsla kan komma. */
'use strict';

const RADD = { dagar: 10, vila: 3, lp: 150, lpNara: 250, lugn: 720 };
Object.assign(MOODLETS, {
  radd_nara: { n: 'Orolig', v: -5, emo: 'spand', dur: 30 },
  radd_sann: { n: 'Det värsta hände', v: -12, emo: 'ledsen', dur: 2880 },
  radd_liten: { n: 'Blev rädd', v: -7, emo: 'spand', dur: 480 },
  radd_modig: { n: 'Övervann en rädsla', v: 12, emo: 'strålande', dur: 1440 }
});
const raddMood = (s, ...L) => s.moodlets.some(m => L.includes(m.k));
const raddVem = d => (d && (simById(d) || npcById(d))) || null;
const raddRel = (s, d) => G.rels[relKey(s.id, d)] || {};
const raddVan = s => { // bästa vännen (inte partnern)
  const P = partnersOf(s); let b = null, v = 40;
  for (const n of G.npcs) { const f = raddRel(s, n.id).f || 0; if (f >= v && n.stage !== 'bebis' && !P.includes(n.id)) { v = f; b = n.id; } }
  return b;
};
const raddPartner = s => partnersOf(s).find(id => raddVem(id)) || null;

// v: hur troligt att just den personen får rädslan (0 = går inte) · start: data som sparas · kan: gäller den fortfarande ·
// hande: har den slagit in · nara: är det nära · kort: står efter "Orolig" i humöret · liten: en mildare rädsla
const RADSLOR = [
  { id: 'jobb', e: '📉', t: 'Förlora jobbet', kort: 'jobbet', v: s => s.job ? 3 + hasTrait(s, 'ambitios') * 4 : 0, kan: s => !!s.job, hande: s => !s.job && raddMood(s, 'varslad'), nara: s => s.job && s.job.perf < 25, tip: 'Gå till jobbet utvilad, så stiger prestationen.' },
  { id: 'pengar', e: '💸', t: 'Bli utan pengar', kort: 'pengarna', v: s => isAdult(s) && G.money > 1500 ? 2 + (s.asp === 'rikedom') * 4 + (G.money < 6000) * 2 : 0, hande: () => G.money < 200, nara: () => G.money < 1200, tip: 'Ha en buffert på kontot.' },
  { id: 'skuld', e: '⚖️', t: 'Hamna hos Kronofogden', kort: 'skulderna', v: s => isAdult(s) && (rakOpen().length || lanDebt() > 0) ? 2 + (s.asp === 'rikedom') * 2 : 0, hande: () => kfmDebt() > 0, nara: () => rakOpen().some(b => ['late', 'pam', 'ink', 'bf'].includes(rakSt(b))), tip: 'Betala räkningarna i tid, eller slå på autogiro.' },
  { id: 'lamnad', e: '💔', t: (s, d) => `Bli lämnad av ${raddVem(d).name}`, kort: 'förhållandet', start: raddPartner, v: s => raddPartner(s) ? 3 + (s.asp === 'familj') * 3 + hasTrait(s, 'romantisk') * 3 : 0, kan: (s, d) => !!raddVem(d), hande: (s, d) => ['ex', 'paus'].includes(raddRel(s, d).st), nara: (s, d) => { const r = raddRel(s, d); return (r.f || 0) < 20 || (r.r || 0) < 20; }, tip: 'Umgås, gå på dejt och bli sams efter bråk.' },
  { id: 'ovan', e: '😣', t: (s, d) => `Bli ovän med ${raddVem(d).name}`, kort: 'vänskapen', start: raddVan, v: s => raddVan(s) ? 2 + hasTrait(s, 'social') * 3 + (s.asp === 'social') * 3 : 0, kan: (s, d) => !!raddVem(d), hande: (s, d) => (raddRel(s, d).f || 0) < 0, nara: (s, d) => (raddRel(s, d).f || 0) < 20, tip: 'Hör av dig ibland, och be om ursäkt efter ett gräl.' },
  { id: 'ensam', e: '🫥', t: 'Bli helt ensam', kort: 'ensamheten', v: s => s.needs.socialt > 40 ? 1 + hasTrait(s, 'social') * 4 - hasTrait(s, 'enstoring') + (hh().length === 1) * 2 : 0, hande: s => s.needs.socialt < 8, nara: s => s.needs.socialt < 22, tip: 'Prata med någon, ring en vän eller gå ut på stan.' },
  { id: 'sjuk', e: '🤒', t: 'Bli sjuk', kort: 'hälsan', liten: 1, v: s => s.ill ? 0 : 2 + hasTrait(s, 'prydlig') * 4 + (s.stage === 'aldre') * 3, hande: s => !!s.ill, nara: s => (s.health ?? 60) < 30 || hh().some(o => o !== s && o.ill && present(o) && present(s)), tip: 'Ät, sov och tvätta händerna. Håll avstånd till den som är sjuk.' },
  { id: 'tjuv', e: '🦹', t: 'Få inbrott', kort: 'tjuvar', v: s => raddMood(s, 'inbrott', 'bestulen') ? 0 : 1 + (s.stage === 'aldre') * 2 + (s.stage === 'barn'), hande: s => raddMood(s, 'inbrott', 'bestulen'), tip: 'Larm och en hund håller tjuvar borta.' },
  { id: 'brand', e: '🔥', t: 'Att det börjar brinna', kort: 'spisen', v: s => raddMood(s, 'brandskrack') ? 0 : 1 + hasTrait(s, 'klantig') * 2, hande: s => !!(ford().fire || raddMood(s, 'brandskrack')), tip: 'Öva på matlagning och håll spisen hel och ren.' },
  { id: 'djur', e: '🐾', t: (s, d) => { const p = petById(d); return `Att något händer ${p ? p.name : 'djuret'}`; }, kort: 'djuret', start: s => { const p = (G.pets || []).slice().sort((a, b) => ((b.bond || {})[s.id] || 0) - ((a.bond || {})[s.id] || 0))[0]; return p ? p.id : null; }, v: s => (G.pets || []).length ? 3 + (s.stage === 'barn') * 3 : 0, hande: (s, d) => !petById(d), nara: (s, d) => { const p = petById(d); return p && petMood(p) < 25; }, tip: 'Se till att djuret har mat, lek och kärlek.' },
  { id: 'betyg', e: '📝', t: 'Misslyckas i skolan', kort: 'skolan', v: s => s.school && s.school.perf >= 45 ? 3 + hasTrait(s, 'ambitios') * 3 : 0, kan: s => !!s.school, hande: s => s.school && s.school.perf < 25, nara: s => s.school && s.school.perf < 38, tip: 'Gör läxorna varje dag.' },
  { id: 'rykte', e: '🗣️', t: 'Att folk pratar illa om familjen', kort: 'ryktet', v: s => stageIdx(s) >= 2 && spar().rep > -10 ? 1 + (s.asp === 'social') * 3 : 0, hande: () => spar().rep < -30, nara: () => spar().rep < -15, tip: 'Hjälp grannarna och håll trädgården fin.' },
  { id: 'morker', e: '🌑', t: 'Mörkret när strömmen går', kort: 'mörkret', liten: 1, v: s => s.stage === 'barn' && G.power ? 3 : 0, hande: () => !G.power && darkness() > .12, tip: 'Betala elräkningen. Vid strömavbrott hjälper en kram.' },
  { id: 'aska', e: '⛈️', t: 'Oväder och storm', kort: 'ovädret', liten: 1, v: s => G.weather === 'storm' ? 0 : s.stage === 'barn' ? 4 : .5, hande: s => G.weather === 'storm' && s.state !== 'away' && !asleep(s), tip: 'En kram hjälper när det stormar.' }
];
const RADD_AV = {}; for (const R of RADSLOR) RADD_AV[R.id] = R;
const raddText = (s, r) => { const R = RADD_AV[r.id]; return typeof R.t === 'function' ? R.t(s, r.d) : R.t; };
const raddGar = (s, R, d) => (!R.start || d != null) && !R.hande(s, d) && !(R.nara && R.nara(s, d));

function raddNy(s) {
  const L = []; let tot = 0;
  for (const R of RADSLOR) {
    if (R.id === s.raddSist) continue;
    const v = Math.max(0, R.v(s) || 0); if (!v) continue;
    const d = R.start ? R.start(s) : null; if (!raddGar(s, R, d)) continue;
    L.push([R, d, v]); tot += v;
  }
  let x = Math.random() * tot; for (const [R, d, v] of L) { x -= v; if (x <= 0) { s.radd = { id: R.id, d, t: G.t }; return; } }
}
function raddSlut(s, vila = RADD.vila) { s.raddSist = s.radd && s.radd.id; s.radd = null; s.raddVila = G.t + vila * 1440; s.moodlets = s.moodlets.filter(m => m.k !== 'radd_nara'); }
function raddKolla(s) {
  if (s.role !== 'hh' || s.stage === 'bebis') return;
  const r = s.radd, R = r && RADD_AV[r.id];
  if (!R) { // de första rädslorna kommer utspritt, inte alla samtidigt
    if (s.raddVila == null) s.raddVila = G.t + (1 + Math.random() * 3) * 1440;
    if (G.t >= s.raddVila && s.state !== 'away') { raddNy(s); if (!s.radd) s.raddVila = G.t + 1440; }
    return;
  }
  if (R.hande(s, r.d)) {
    const t = raddText(s, r), k = R.liten ? 'radd_liten' : 'radd_sann'; raddSlut(s, R.liten ? 2 : RADD.vila);
    addMood(s, k); const m = s.moodlets.find(m => m.k === k); if (m) m.vem = R.kort;
    bubble(s, '😱', 3); logEv(`${s.name}s rädsla för ${raddLiten(t)} slog in.`);
    toast(`${s.name} var rädd för ${raddLiten(t)}, och nu hände det. ${R.liten ? 'En kram hjälper.' : 'Det tar ett par dagar att komma över det.'}`, R.e, s); return;
  }
  if (R.kan && !R.kan(s, r.d)) return raddSlut(s, 1);   // rädslan gäller inte längre
  if (R.nara && R.nara(s, r.d)) {
    if (!r.nara) { r.nara = 1; toast(`${s.name} är orolig för ${R.kort}. ${R.tip}`, R.e, s); }
    if (!(r.lugn > G.t)) { addMood(s, 'radd_nara'); const m = s.moodlets.find(m => m.k === 'radd_nara'); if (m) m.vem = R.kort; }
  } else if (G.t - r.t >= RADD.dagar * 1440) {
    const t = raddText(s, r), lp = r.nara ? RADD.lpNara : RADD.lp; raddSlut(s); s.lp += lp; addMood(s, 'radd_modig'); sfx('wish'); bubble(s, '💪', 3);
    logEv(`${s.name} övervann sin rädsla för ${raddLiten(t)}.`); toast(`${s.name} är inte längre rädd för ${raddLiten(t)} (+${lp} lyckopoäng)`, '💪', s);
  }
}
const raddLiten = t => (/^(Förlora|Bli|Hamna|Få|Misslyckas) /.test(t) ? 'att ' : '') + t.charAt(0).toLowerCase() + t.slice(1);   // "rädd för att bli sjuk", "rädd för mörkret …"
{ const _mt = minuteTick; minuteTick = function () { const r = _mt.apply(this, arguments); if (G && Math.floor(G.t) % 10 === 3) for (const s of hh()) try { raddKolla(s); } catch (e) { console.warn('rädslor', e); } return r; }; }
function raddLugna(x) { // oron släpper ett halvt dygn
  const nara = x.radd && x.moodlets.some(m => m.k === 'radd_nara'); if (nara) { x.radd.lugn = G.t + RADD.lugn; bubble(x, '😌', 3); }
  if (nara || raddMood(x, 'radd_liten')) x.moodlets = x.moodlets.filter(m => m.k !== 'radd_nara' && m.k !== 'radd_liten');
}
{ // en kram eller ett djupt samtal lugnar båda två
  const _em = emit;
  emit = function (s, ev, data = {}) {
    _em.apply(this, arguments);
    if (ev !== 'social' || !['kram', 'krama', 'romkram', 'djupt', 'trosta'].includes(data.id)) return;
    for (const x of [s, simById(data.t)]) if (x && x.role === 'hh') raddLugna(x);
  };
}

// ---- under Mål -------------------------------------------------------------------------------------------------
function raddHtml(s) {
  const r = s.radd, R = r && RADD_AV[r.id];
  if (!R || (R.kan && !R.kan(s, r.d))) return `<p class="sub">${esc(s.name)} är inte rädd för något särskilt just nu.</p>`;
  const kvar = Math.max(1, Math.ceil(RADD.dagar - (G.t - r.t) / 1440)), nara = R.nara && R.nara(s, r.d), lugn = r.lugn > G.t;
  const lage = nara ? (lugn ? 'Lugnare efter en stunds närhet' : 'Det är nära nu! En kram eller ett djupt samtal lugnar') : `Övervinns om ${kvar === 1 ? 'en dag' : kvar + ' dagar'}`;
  return `<div class="wishes"><div class="wish radd${nara ? ' nara' : ''}"><span>${R.e}</span><b>${esc(raddText(s, r))}<em>${esc(lage)} · ${esc(R.tip)}</em></b><small>+${r.nara ? RADD.lpNara : RADD.lp}</small></div></div>`;
}
{ const _th = tabHtml; tabHtml = function (s) { const h = _th.apply(this, arguments); return UI.tab !== 'onsk' || s.stage === 'bebis' ? h : h + `<h4 class="lm-h">😨 Rädsla</h4>` + raddHtml(s); }; }
