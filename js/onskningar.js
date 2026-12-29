/* Liv_Sim 2 – önskningar som följer livsmålet. Den som har ett livsmål (från tonåren) har alltid minst en önskan som hör till det,
   och önskningarna passar läget: den som är singel vill hitta kärleken, den som har lån vill bli av med det.
   Två sorter: de som uppfylls av en händelse (ev, som i WISHES) och de som mäts (varde + mal): värdet när önskan kom sparas i
   s.wishD[id] och kontrolleras var tionde minut. need = när önskan kan komma, kan = om den fortfarande går att uppfylla. */
'use strict';

const onsHarJobb = s => !!s.job, onsBarnHemma = s => hh().filter(k => ['barn', 'tonaring'].includes(k.stage));
const onsBetyg = () => Math.max(0, ...onsBarnHemma().filter(k => k.school).map(k => k.school.perf));
const onsOvanner = s => lmRels(s).filter(r => r.f <= -20).length;
const onsJobbSk = s => s.job ? CAREERS[s.job.c].sk : [];
const onsSpar = () => (typeof eco === 'function' && eco().save) || 0;
const ONS_MAL = [
  // stor familj
  { asp: 'familj', id: 'l_karlek', t: 'Hitta kärleken', e: '💕', p: 400, adult: 1, need: s => !lmPartner(s), varde: lmPartner, mal: 1, tip: 'Flörta, gå på dejt eller prova Hjärtsvep.' },
  { asp: 'familj', id: 'l_dejt', t: 'Gå på en riktig dejt', e: '🌹', p: 250, adult: 1, ev: 'social', m: { id: 'dejt', ute: 1 }, tip: 'Välj ”Bjud ut på en riktig dejt” när ni pratar.' },
  { asp: 'familj', id: 'l_gifta', t: 'Gifta sig', e: '💒', p: 600, adult: 1, need: s => lmPartner(s) && !lmMarried(s), kan: s => lmPartner(s), varde: lmMarried, mal: 1, tip: 'Fria när romantiken är hög.' },
  { asp: 'familj', id: 'l_barn', t: 'Få ett barn', e: '👶', p: 600, adult: 1, need: s => lmPartner(s) && s.stage !== 'aldre', kan: s => s.stage !== 'aldre', varde: lmKids, plus: 1 },
  { asp: 'familj', id: 'l_kram', t: 'Krama någon i familjen', e: '🤗', p: 120, need: s => hh().filter(x => x.stage !== 'bebis').length > 1, kan: () => hh().length > 1, ev: 'social', ok: (s, d) => ['kram', 'krama', 'romkram'].includes(d.id) && (simById(d.t) || {}).role === 'hh' },
  { asp: 'familj', id: 'l_betyg', t: 'Se barnens betyg stiga', e: '🎒', p: 250, adult: 1, need: () => onsBetyg() > 0 && onsBetyg() < 80, kan: () => onsBetyg() > 0, varde: onsBetyg, plus: 10, tip: 'Läxor och läxhjälp höjer betyget.' },
  // förmögenhet
  { asp: 'rikedom', id: 'l_spara', t: 'Tjäna ihop 5 000 kr', e: '💰', p: 300, adult: 1, varde: () => G.money + onsSpar() - lanDebt(), plus: 5000, enh: 'kr', tip: 'Plånboken och sparkontot räknas, men inte lånade pengar.' },
  { asp: 'rikedom', id: 'l_buffert', t: 'Ha 10 000 kr på sparkontot', e: '🏦', p: 300, adult: 1, need: () => onsSpar() < 10000, varde: onsSpar, mal: 10000, enh: 'kr', tip: 'Sätt in pengar i Banken.' },
  { asp: 'rikedom', id: 'l_lan', t: 'Betala av lite på lånen', e: '📉', p: 250, adult: 1, need: () => lanDebt() > 1000, kan: () => true, varde: () => -lanDebt(), plus: () => Math.max(500, Math.round(lanDebt() * .1 / 100) * 100), tip: 'Extra betalningar görs i Banken.' },
  { asp: 'rikedom', id: 'l_rak', t: 'Ha alla räkningar betalda', e: '🧾', p: 120, adult: 1, need: () => rakOpen().length > 0, varde: () => rakOpen().length ? 0 : 1, mal: 1 },
  { asp: 'rikedom', id: 'l_lyx', t: 'Äga en lyxmöbel', e: '✨', p: 300, adult: 1, need: () => !G.objs.some(o => lvOf(o.t) >= 4) && G.money > 3000, varde: () => G.objs.some(o => lvOf(o.t) >= 4) ? 1 : 0, mal: 1, tip: 'Lyxmöbler (nivå 4 och uppåt) finns i Inredning.' },
  // toppkarriär
  { asp: 'karriar', id: 'l_bradag', t: 'Ha en bra dag på jobbet', e: '💼', p: 150, need: s => onsHarJobb(s) && !s.moodlets.some(m => m.k === 'arbetsdag_bra'), kan: onsHarJobb, varde: s => s.moodlets.some(m => m.k === 'arbetsdag_bra') ? 1 : 0, mal: 1, tip: 'Den som är utvilad och glad jobbar bättre.' },
  { asp: 'karriar', id: 'l_prest', t: 'Prestera över 80 på jobbet', e: '🔥', p: 300, need: s => onsHarJobb(s) && s.job.perf < 70, kan: onsHarJobb, varde: s => s.job ? s.job.perf : 0, mal: 80 },
  { asp: 'karriar', id: 'l_jobsk', t: 'Bli bättre på det jobbet kräver', e: '📚', p: 250, need: s => onsJobbSk(s).some(k => s.skills[k] < 10), kan: onsHarJobb, ev: 'skill', ok: (s, d) => onsJobbSk(s).includes(d.k), tip: s => 'Öva på ' + onsJobbSk(s).map(k => SKILLS.find(x => x[0] === k)[1].toLowerCase()).join(' eller ') + '.' },
  { asp: 'karriar', id: 'l_plugg', t: 'Höja betyget i skolan', e: '🎓', p: 200, need: s => s.school && s.school.perf < 85, kan: s => !!s.school, varde: s => s.school ? s.school.perf : 0, plus: 10, tip: 'Gör läxorna varje dag.' },
  { asp: 'karriar', id: 'l_tal', t: 'Öva på att hålla tal', e: '🗣️', p: 120, ev: 'it', m: { id: 'ova_tal' }, tip: 'Görs framför en spegel.' },
  // mästare
  { asp: 'kunskap', id: 'l_topp', t: 'Slå sitt personliga rekord', e: '🏅', p: 350, need: s => Math.max(...SKILLS.map(([k]) => s.skills[k])) < 10, varde: s => Math.max(...SKILLS.map(([k]) => s.skills[k])), plus: 1, tip: s => { const [k, n] = SKILLS.slice().sort((a, b) => s.skills[b[0]] - s.skills[a[0]])[0]; return `Nå nästa nivå i ${n.toLowerCase()} (nu ${s.skills[k]}).`; } },
  { asp: 'kunskap', id: 'l_nytt', t: 'Lära sig något helt nytt', e: '🌱', p: 250, need: s => SKILLS.some(([k]) => !s.skills[k]), ev: 'skill', m: { lvl: 1 }, tip: s => 'Prova ' + SKILLS.filter(([k]) => !s.skills[k]).slice(0, 3).map(x => x[1].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' eller $1') + '.' },
  { asp: 'kunskap', id: 'l_bocker', t: 'Läsa två böcker till', e: '📚', p: 200, varde: s => lmCnt(s, 'it:las'), plus: 2 },
  { asp: 'kunskap', id: 'l_logik', t: 'Bli bättre på logik', e: '🧠', p: 250, need: s => s.skills.logik < 10, ev: 'skill', m: { k: 'logik' } },
  // populär
  { asp: 'social', id: 'l_van', t: 'Få en ny vän', e: '🤝', p: 300, varde: s => lmFriends(s), plus: 1 },
  { asp: 'social', id: 'l_djupt', t: 'Ha ett djupt samtal', e: '🫶', p: 180, need: s => lmFriends(s, 25) > 0, ev: 'social', m: { id: 'djupt' } },
  { asp: 'social', id: 'l_sms', t: 'Skicka ett sms till någon', e: '💬', p: 80, ev: 'sms' },
  { asp: 'social', id: 'l_sams', t: 'Bli sams med någon', e: '🕊️', p: 300, need: s => onsOvanner(s) > 0, varde: s => -onsOvanner(s), plus: 1, tip: 'Be om ursäkt eller var extra snäll.' },
  { asp: 'social', id: 'l_charm', t: 'Bli bättre på charm', e: '😎', p: 250, need: s => s.skills.charm < 10, ev: 'skill', m: { k: 'charm' } },
  // konstnärssjäl
  { asp: 'kreativ', id: 'l_kreat', t: 'Utveckla sin kreativitet', e: '🖌️', p: 250, need: s => s.skills.kreativitet < 10, ev: 'skill', m: { k: 'kreativitet' } },
  { asp: 'kreativ', id: 'l_musik', t: 'Bli bättre på musik', e: '🎵', p: 250, need: s => s.skills.musik < 10, ev: 'skill', m: { k: 'musik' } },
  { asp: 'kreativ', id: 'l_tavlor', t: 'Måla tre tavlor', e: '🖼️', p: 300, varde: s => lmCnt(s, 'it:mala'), plus: 3 },
  { asp: 'kreativ', id: 'l_roman', t: 'Skriva vidare på sin roman', e: '✍️', p: 200, need: s => (s.novel || 0) < 80 && stageIdx(s) >= 2, varde: s => (s.novel || 0) + 100 * (G.royalty || []).filter(r => r.who === s.name).length, plus: 15, enh: '%' }
];
// den som bor ensam: sådant man kan göra på egen hand hemma. onsSall = önskningar som kräver en annan människa eller ett stort beslut
const onsEnsam = s => !hh().some(x => x !== s && x.stage !== 'bebis');
const onsRent = () => G.puddles.length || (G.brSpar && G.brSpar.stok.length) || G.objs.some(o => !o.hidden && (o.dirt || 0) >= 60) ? 0 : 1;   // samma gräns som när man städar av sig själv (hemmet.js)
const ONS_SJALV = [
  { id: 'e_ring', t: 'Ringa en vän', e: '📞', p: 120, need: s => lmFriends(s, 15) > 0, ev: 'social', ok: (s, d) => d.id === 'prata' && !G.sims.some(x => x.id === d.t), tip: 'Ring från Kontakter i telefonen.' },
  { id: 'e_kokbok', t: 'Läsa en kokbok', e: '📗', p: 100, ev: 'it', m: { id: 'las_kok' } },
  { id: 'e_spela', t: 'Spela ett datorspel', e: '🎮', p: 80, ev: 'it', m: { id: 'dator_spela' } },
  { id: 'e_laga', t: 'Laga tre måltider till sig själv', e: '🍲', p: 200, adult: 1, varde: s => lmCnt(s, 'meal'), plus: 3 },
  { id: 'e_rent', t: 'Få hemmet skinande rent', e: '🧽', p: 120, need: () => !onsRent(), varde: onsRent, mal: 1, tip: 'Torka upp pölar och gör rent det som är smutsigt.' },
  { id: 'e_kul', t: 'Ha riktigt roligt på egen hand', e: '🥳', p: 100, need: s => s.needs.noje < 60, varde: s => s.needs.noje >= 92 ? 1 : 0, mal: 1, tip: 'Fyll nöjet nästan helt.' }
];
for (const w of ONS_SJALV) { const n = w.need; w.ensam = 1; w.need = s => onsEnsam(s) && (!n || n(s)); w.kan = onsEnsam; }
const onsSall = w => (w.ev === 'social' && !w.ensam) || ['l_karlek', 'l_gifta', 'l_barn', 'w_grupp', 'w_bjud'].includes(w.id);
WISHES.push(...ONS_MAL, ...ONS_SJALV);
const ONS_AV = {}; for (const w of WISHES) ONS_AV[w.id] = w;
// vanliga önskningar som också hör till ett livsmål
const ONS_VANLIGA = { familj: ['w_flort', 'w_kyss', 'w_saga', 'w_grupp'], rikedom: ['w_jobb', 'w_befordran', 'w_salja'], karriar: ['w_befordran', 'w_jobb', 'w_skill'], kunskap: ['w_skill', 'w_las', 'w_schack'], social: ['w_ny', 'w_bjud', 'w_skamt', 'w_kram'], kreativ: ['w_mala', 'w_gitarr', 'w_salja'] };

// vad som krävs för att en önskan ska gå att uppfylla: någon av handlingarna vid en möbel hemma, eller ett villkor
const ONS_KRAV = {
  w_mala: ['mala'], w_tv: ['tv'], w_bad: ['bada'], w_gitarr: ['gitarr'], w_schack: ['schack'], w_vattna: ['vattna'], w_leka: ['leka'], w_laxor: ['laxor'], w_kaffe: ['kaffe'], w_gunga: ['gunga'], w_grilla: ['grilla'],
  w_salja: s => onsMobel(['mala']) || (stageIdx(s) >= 2 && onsMobel(['skriva'])), l_tal: ['ova_tal'], l_tavlor: ['mala'], l_roman: ['skriva'], l_musik: ['gitarr', 'piano', 'trumma', 'sjunga'],
  w_dans: s => isAdult(s) || onsMobel(['dansa']),   // vuxna kan också dansa på klubben
  w_kyss: s => partnersOf(s).length > 0, w_befordran: onsHarJobb, w_saga: () => hh().some(k => k.stage === 'barn'), w_laga: () => onsMobel(['laga']), w_grupp: s => !onsEnsam(s) && onsMobel(['grupp']),
  e_kokbok: ['las_kok'], e_spela: ['dator_spela'], e_laga: () => onsMobel(['laga'])
};
const onsMobel = L => G.objs.some(o => { const it = (OBJ[o.t] || {}).it || []; return L.some(id => it.includes(id)); });
const onsKan = (s, w) => { const K = ONS_KRAV[w.id]; return (!K || (Array.isArray(K) ? onsMobel(K) : !!K(s))) && !(w.kan && !w.kan(s)); };
// en önskan byts ut efter ett tag: små önskningar efter 5 dagar, stora (300 poäng eller mer) efter 14. Den som är halvvägs får dubbelt så lång tid.
const ONS_DAGAR = w => w.p >= 300 ? 14 : 5;
function onsKvar(s, w) { // dagar kvar innan önskan byts
  const T = s.wishT = s.wishT || {}; if (T[w.id] == null) T[w.id] = G.t;
  let d = ONS_DAGAR(w); if (w.varde) { const na = onsNa(s, w), v0 = w.mal != null ? 0 : ((s.wishD || {})[w.id] || [0])[0]; if (na > v0 && (w.varde(s) - v0) / (na - v0) >= .5) d *= 2; }
  return d - (G.t - T[w.id]) / 1440;
}

const onsMal = (s, w) => !!(w && lmOk(s) && (w.asp ? w.asp === s.asp : (ONS_VANLIGA[s.asp] || []).includes(w.id)));
// vad en mätt önskan ska nå: fast mål, eller värdet när den kom plus ett steg
const onsNa = (s, w) => w.mal != null ? w.mal : ((s.wishD || {})[w.id] || [0, 0])[1];
function onsNy(s, w) {
  s.wishes.push(w.id); (s.wishT = s.wishT || {})[w.id] = G.t;
  if (w.varde && w.mal == null) { const v = w.varde(s); (s.wishD = s.wishD || {})[w.id] = [v, v + (typeof w.plus === 'function' ? w.plus(s) : w.plus)]; }
}
function onsStada(s) { // önskningar som inte längre hör till livsmålet eller inte går att uppfylla försvinner
  s.wishes = s.wishes.filter(id => { const w = ONS_AV[id]; return w && !(w.asp && !onsMal(s, w)) && onsKan(s, w); });
  for (const M of [s.wishD, s.wishT]) if (M) for (const id in M) if (!s.wishes.includes(id)) delete M[id];
}
refillWishes = function (s, all, utom = []) {
  if (s.role !== 'hh' || s.stage === 'bebis') return;
  if (all) s.wishes = [];
  onsStada(s);
  const pool = WISHES.filter(w => wishAllowed(s, w) && onsKan(s, w) && !utom.includes(w.id) && !s.wishes.includes(w.id) && (!w.asp || onsMal(s, w)) && !(w.varde && w.mal != null && w.varde(s) >= w.mal));
  const ensam = onsEnsam(s);
  while (s.wishes.length < 3 && pool.length) {
    // den som bor ensam har högst en önskan i taget som kräver någon annan
    if (ensam && s.wishes.some(id => onsSall(ONS_AV[id]))) { for (let i = pool.length; i--;) if (onsSall(pool[i])) pool.splice(i, 1); if (!pool.length) break; }
    const L = pool.filter(w => onsMal(s, w)), har = s.wishes.some(id => onsMal(s, ONS_AV[id]));
    // minst en som hör till livsmålet, därefter ungefär varannan
    const eg = L.filter(w => w.asp), w = L.length && (!har || chance(.45)) ? pick(eg.length && chance(.65) ? eg : L) : pick(pool);
    onsNy(s, w); pool.splice(pool.indexOf(w), 1);
  }
};
function onsKolla() {
  for (const s of hh()) {
    if (!s.wishes || s.stage === 'bebis') continue;
    const fore = [...s.wishes], gamla = []; onsStada(s);
    for (const id of [...s.wishes]) { const w = ONS_AV[id]; if (w && w.varde && w.varde(s) >= onsNa(s, w)) wishDone(s, w); else if (w && onsKvar(s, w) <= 0) { s.wishes = s.wishes.filter(x => x !== id); gamla.push(id); } }
    const bort = [...gamla, ...fore.filter(id => !ONS_AV[id] || !onsKan(s, ONS_AV[id]))];
    if (bort.length && s.wishes.length < 3) refillWishes(s, false, bort);
  }
}
{ const _mt = minuteTick; minuteTick = function () { const r = _mt.apply(this, arguments); try { if (G && Math.floor(G.t) % 10 === 0) onsKolla(); } catch (e) { console.warn('önskningar', e); } return r; }; }
{ // nytt livsmål: byt ut önskningarna som hörde till det gamla, och minst en till det nya
  const _lp = lmPick;
  lmPick = function (s) {
    const r = _lp.apply(this, arguments), fore = s.asp;
    $$('[data-lm]').forEach(b => { const f = b.onclick; b.onclick = e => { f(e); if (s.asp === fore) return; onsStada(s); if (s.wishes.length > 2 && !s.wishes.some(id => onsMal(s, ONS_AV[id]))) s.wishes.pop(); refillWishes(s); panel(true); }; });
    return r;
  };
}

// ---- fri vilja: ibland gör man något från sin önskelista ------------------------------------------------------
// samma slags önskemål som LM_W i livsmal.js. Önskningar som kostar pengar eller är stora beslut (köpa, pizza, gifta sig, barn, lån) väljer spelaren.
const ONS_VILJA = {
  w_salja: { it: ['mala', 'skriva'] }, w_grupp: { grupp: 1 }, w_laga: { grupp: 1 }, w_skill: { anysk: 1 }, w_bjud: { inv: 1 },
  l_karlek: { soc: ROM, call: 1 }, l_kram: { soc: ['kram', 'krama', 'romkram'] }, l_van: { soc: VAN, call: 1 }, l_djupt: { soc: ['djupt'] },
  l_prest: { jobsk: 1 }, l_jobsk: { jobsk: 1 }, l_plugg: { it: ['laxor'] }, l_bocker: { it: ['las'] }, e_ring: { call: 1 }, l_tavlor: { it: ['mala'] }, l_roman: { it: ['skriva'] },
  l_topp: s => ({ sk: [SKILLS.map(x => x[0]).sort((a, b) => s.skills[b] - s.skills[a])[0]] }), l_nytt: s => ({ sk: SKILLS.map(x => x[0]).filter(k => !s.skills[k]) })
};
function onsVilja(s, w) {
  const V = ONS_VILJA[w.id]; if (V) return typeof V === 'function' ? V(s) : V;
  const ute = !['regn', 'sno', 'storm'].includes(G.weather);
  if (w.id === 'w_grilla' && !(ute && s.needs.hunger < 75)) return null;
  if (w.id === 'l_dejt') return null;   // en riktig dejt ute bestämmer spelaren
  if (w.id === 'w_gunga' && !ute) return null;
  if (w.ev === 'it' && w.m) return { it: [w.m.id] };
  if (w.ev === 'social' && w.m) return { soc: [w.m.id] };
  if (w.ev === 'skill' && w.m && w.m.k) return { sk: [w.m.k] };
  return null;
}
const ONS_LUST = { chans: .35, bonus: 16, tak: 45 };   // hur ofta önskningarna får vara med när man väljer själv, och hur mycket de lockar (minst och högst)
{
  const _lo = lmOptions;
  lmOptions = function (s, opts) {
    _lo.apply(this, arguments);
    try {
      const h = hourOf(), N0 = s.needs;
      if (s.role !== 'hh' || s.state !== 'here' || s.ill || h < 7 || h >= 22 || !chance(ONS_LUST.chans) || ['hunger', 'energi', 'blasa', 'hygien'].some(k => N0[k] < 40)) return;
      const open = (s.wishes || []).map(id => ONS_AV[id]).filter(Boolean).map(w => ({ w: onsVilja(s, w), g: { e: w.e } })).filter(o => o.w);
      // autoChoose lottar bland de tre bästa: önskan ska nå dit, men taket gör att starka behov ändå vinner
      const tredje = opts.map(o => o.sc).sort((a, b) => b - a)[2] || 0;
      if (open.length) lmLocka(s, opts, open, clamp(tredje * 1.1, ONS_LUST.bonus, ONS_LUST.tak) * (hasTrait(s, 'lat') ? .7 : 1), true);
    } catch (e) { console.warn('önskningar', e); }
  };
}

function onsHtml(s) {
  const L = s.wishes.map(id => ONS_AV[id]).filter(Boolean).sort((a, b) => onsMal(s, b) - onsMal(s, a)), A0 = ASPIRATIONS[s.asp];
  return L.map(w => {
    const m = onsMal(s, w), tip = w.tip ? (typeof w.tip === 'function' ? w.tip(s) : w.tip) : ''; let gang = '';
    if (w.varde && onsNa(s, w) > 1) { const na = onsNa(s, w), v = w.varde(s), st = w.mal != null ? 0 : ((s.wishD || {})[w.id] || [0])[0], k = clamp(Math.floor(v - st), 0, na - st), av = Math.round(na - st); if (av > 1) gang = w.enh === 'kr' ? `${kr(k)} av ${kr(av)}` : `${k} av ${av}${w.enh ? ' ' + w.enh : ''}`; }
    return `<div class="wish${m ? ' mal' : ''}"><span>${w.e}</span><b>${esc(w.t)}${m ? ` <i>${A0.e} Livsmål</i>` : ''}${gang || tip || onsKvar(s, w) < 1 ? `<em>${esc([gang, tip, onsKvar(s, w) < 1 ? 'Byts snart' : ''].filter(Boolean).join(' · '))}</em>` : ''}</b><small>+${w.p}</small><button data-wx="${w.id}" title="Ta bort önskan">✕</button></div>`;
  }).join('') || '<p class="sub">Inga önskningar just nu.</p>';
}
