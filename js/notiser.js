/* Liv_Sim 2 – beskeden på skärmen (toast): sorterar, slår ihop och samlar.
   Varje besked som spelet självt skickar får en tyngd: 3 = viktigt (visas direkt och stannar längre), 2 = vanligt, 1 = småsak (samlas och
   sammanfattas två gånger om dagen). Svar på något spelaren just tryckt på visas alltid direkt. Allt ligger kvar i Senaste händelserna
   (Nyheter i telefonen, eller tryck på sammanfattningen). Inställningen Besked i spelet: Få, Lagom eller Alla (GFX.notis). Inget sparas i sparfilen. */
'use strict';

const NOTIS = { iSpelet: false, L: [], g: null, ny: 0, slot: null, max: 80, ko: [] };   // iSpelet = spelslingan kör (annars är beskedet ett svar till spelaren), ny = hur många småsaker som väntar på sammanfattning
const NOTIS_LAGE = { fa: ['Få', 3], lagom: ['Lagom', 2], alla: ['Alla', 1] };
const notisLage = () => NOTIS_LAGE[GFX.notis] ? GFX.notis : 'lagom';
// grupper som slås ihop: [id, mönster (namnet i grupp 1 om det går att lista flera), tyngd, i sammanfattningen (en, flera), ihopslagen text]
const NOTIS_GRUPP = [
  { k: 'jobbsnart', re: /^(\S+) ska (?:jobba|till skolan) om en timme\.$/, v: () => fwLv() === 'full' ? 1 : 2, tyst: 1, ihop: n => `${n} ska till jobb och skola om en timme.` },
  { k: 'hemma', re: /^(\S+) är hemma från (?:jobbet|skolan)(?!.*Betyg: [EF])/, v: 1, en: '1 kom hem från jobb eller skola', fl: 'kom hem från jobb eller skola', ihop: n => `${n} är hemma igen.` },
  { k: 'onskan', re: /önskan uppfylld/, v: 1, en: '1 uppfylld önskan', fl: 'uppfyllda önskningar' },
  { k: 'niva', re: /nådde nivå \d+ i/, v: 1, en: '1 ny färdighetsnivå', fl: 'nya färdighetsnivåer' },
  { k: 'mal', re: /^(?:🎯 )?[^:]{1,30}: .+ – klart!$/, v: 1, en: '1 delmål klart', fl: 'delmål klara' },
  { k: 'omtanke', re: /spontan kram|tröstade |mådde dåligt och/, v: 1, en: '1 kram eller tröst', fl: 'kramar och tröst' },
  { k: 'tidning', re: /^Lokalbladet har kommit|^Posten har kommit|^Idag i stan:/, v: 1, en: '1 nyhet', fl: 'nyheter' }
];
const NOTIS_VIKT = [
  [2, / bestämde själv: /],
  [1, /tar hand om .+ tills någon kommer hem|lämnade .+ på förskolan \(|hämtade .+ på förskolan\.|^Förskolan: /],
  [3, /Grattis!|fyller \d+ år|blev (vuxen|senior|tonåring)|föddes|väntar barn|adopt|bröllop|gifte sig|förlova|gjorde slut|blev ett par|somnade in|befordrad till|förlorade jobbet|fick sparken|pension|(för första gången|(sitt|sin|sina) första )/],
  [3, /brinner|branden|inbrott|brutit sig in|stulit|ringer 112|ambulans|sjukhus|bränt sig illa|somnade på golvet|socialtjänsten|utmattning|svimmade|strömmen (gick|är)|gått sönder|läcker/i],
  [3, /räkningar i brevlådan|förfall|Kronofogden|inkasso|betalningsanmärkning|vräk|Uppsägning|svartsjuk|livsmål|lotto|ärvde|har fått (förkylning|influensa|magsjuka|feber)/],
  [1, /går hem nu\.$|tackar för sig|länge och går hem|helt slut och går hem|stänger – .+ går hem/],
  [1, /^[^:]{1,30}: [”"]|^(👥 )?Gruppsamtal|fick en idé|blev nyfiken|ställde massor|strålade och|lyste upp|verkar inte gilla|tog genast upp telefonen|gav .{1,30} (ett tips|ett bra råd)|skrattade|fnissade|rodnade|himlade med|bytte snabbt ämne|svarade bara|log tacksamt|blev rörd|tyckte inte att skämtet|vände sig om|berättade: gillar|armbrytningen|är starkast/],
  [1, /^Alla räkningar är betalda|brände vid maten|ritat en teckning|stekhett|regnbåge|Åskan mullrar|stjärnfall|är nu (entusiast|fantast|mästare) inom|hemma från promenaden|Sirener!|är frisk från|är hemma igen/]
];
function notisTyngd(m) {
  for (const g of NOTIS_GRUPP) { const x = g.re.exec(m); if (x) return { v: typeof g.v === 'function' ? g.v() : g.v, g, namn: g.ihop ? x[1] : null }; }
  for (const [v, re] of NOTIS_VIKT) if (re.test(m)) return { v, g: null };
  return { v: 2, g: null };
}
function notisText(m) { // små skrivfel från sammansatta texter: "Iness bok" och "Ja, gärna!."
  m = String(m).replace(/([!?])\.(?= |$)/g, '$1');
  return G ? m.replace(/([A-ZÅÄÖ][a-zåäöé]*[sxz])s(?=[ .,!?])/g, (h, n) => G.sims.some(x => x.name === n) || (G.npcs || []).some(x => x.name === n) ? n : h) : m;
}
const notisLista = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' och ' + a.at(-1);

// ---- ta emot ett besked ---------------------------------------------------------------------------------------------
function toast(msg, icon = '💬', sim) {
  const box = $('#toasts'); if (!box || (typeof QUIET !== 'undefined' && QUIET)) return;
  msg = notisText(msg); if (msg.startsWith(icon + ' ')) msg = msg.slice(icon.length + 1);   // ikonen står redan till vänster
  if (NOTIS.g !== G) { NOTIS.g = G; NOTIS.L = []; NOTIS.ny = 0; NOTIS.slot = null; NOTIS.ko = []; }   // en annan familj
  if (!NOTIS.iSpelet || !G) { if (![...box.children].some(e => !e.classList.contains('out') && e.dataset.m === msg)) toastShow(box, { msg, icon, sim, v: 3, svar: 1 }); return; }   // svar till spelaren
  const T = notisTyngd(msg), P = { t: G.t, msg, icon, sim: sim && sim.id, v: T.v, g: T.g, sett: 0 };
  const igen = NOTIS.L.some(q => q.msg === msg && G.t - q.t < 720);   // samma sak igen inom ett halvt dygn
  NOTIS.L.unshift(P); if (NOTIS.L.length > NOTIS.max) NOTIS.L.length = NOTIS.max;
  if (T.v < NOTIS_LAGE[notisLage()][1] || (igen && notisLage() !== 'alla')) { P.sett = igen ? 1 : 0; return; }
  const syns = T.namn && [...box.children].find(e => !e.classList.contains('out') && e._namn && e.dataset.g === T.g.k);
  if (syns) { // samma sorts besked syns redan: lägg till namnet
    P.sett = 1; if (!syns._namn.includes(T.namn)) syns._namn.push(T.namn);
    if (syns._namn.length > 1) { syns.lastChild.textContent = T.g.ihop(notisLista(syns._namn)); toastTid(syns, box, 4500); } return;
  }
  const q = { msg, icon, sim, v: T.v, g: T.g, namn: T.namn, P, real: Date.now() };
  if (T.v >= 3 || notisPlats(box)) toastShow(box, q); else { NOTIS.ko.push(q); if (NOTIS.ko.length > 5) NOTIS.ko.shift(); }   // resten väntar på sin tur
}
const notisMax = () => innerWidth < 600 && innerHeight > innerWidth ? 2 : 3;   // högst två åt gången i stående läge på mobil, annars tre
const notisPlats = box => [...box.children].filter(e => !e.classList.contains('out')).length < notisMax() - 1;   // en plats hålls ledig för det viktiga
function toastShow(box, q) {
  const el = document.createElement('div'); el.className = 'toast' + (q.v >= 3 && !q.svar ? ' viktig' : ''); el.dataset.m = q.msg; if (q.g) el.dataset.g = q.g.k; if (q.namn) el._namn = [q.namn];
  el.innerHTML = `<span class="ti">${q.icon}</span><span>${esc(q.msg)}</span>`; if (q.P) q.P.sett = 1;
  if (q.fn || q.sim) el.onclick = () => { if (q.fn) q.fn(); else selectSim(q.sim.id, true); el.remove(); toastNext(box); };
  box.prepend(el);
  while (box.children.length > notisMax()) { const L = [...box.children].slice(1); (L.reverse().find(e => !e.classList.contains('viktig')) || L[0]).remove(); }   // det vanliga får ge plats först
  toastTid(el, box, q.v >= 3 && !q.svar ? 7000 : 4500);
}
function toastTid(el, box, ms) { clearTimeout(el._t); el._t = setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); toastNext(box); }, 400); }, ms); }
function toastNext(box) {
  NOTIS.ko = NOTIS.ko.filter(q => Date.now() - q.real < 30000);   // för gammalt för att visas: finns i listan och i sammanfattningen
  if (NOTIS.ko.length && notisPlats(box)) toastShow(box, NOTIS.ko.shift());
}

// ---- sammanfattningen, mitt på dagen och på kvällen --------------------------------------------------------------------
function notisSumma(L) { // "2 uppfyllda önskningar, 1 ny färdighetsnivå och 3 småsaker"
  const N = new Map(); let ov = 0;
  for (const p of L) if (p.g && p.g.tyst) continue; else if (p.g && p.g.en) N.set(p.g, (N.get(p.g) || 0) + 1); else ov++;
  const D = [...N].sort((a, b) => b[1] - a[1]), del = D.slice(0, 3).map(([g, n]) => n === 1 ? g.en : `${n} ${g.fl}`);
  ov += D.slice(3).reduce((a, x) => a + x[1], 0); if (ov) del.push(ov === 1 ? '1 småsak' : `${ov} småsaker`);
  return { n: [...N.values()].reduce((a, b) => a + b, 0) + (D.length > 3 ? 0 : ov), txt: notisLista(del) };
}
function notisSamla() {
  if (NOTIS.g !== G) return;
  const s = dayOf() * 2 + (hourOf() >= 20 ? 1 : hourOf() >= 12 ? 0 : -1); if (NOTIS.slot === null) { NOTIS.slot = s; return; } if (s <= NOTIS.slot) return; NOTIS.slot = s;
  const L = NOTIS.L.filter(p => !p.sett); for (const p of L) p.sett = 1;
  const S = notisSumma(L); if (S.n < 3 || notisLage() === 'alla') return;
  const box = $('#toasts'), q = { msg: `${hourOf() >= 20 ? 'Under dagen' : 'Sedan i går kväll'}: ${S.txt}. Tryck för att läsa.`, icon: '🗒️', v: 2, fn: notisVisa, real: Date.now() };
  if (box) { if (notisPlats(box)) toastShow(box, q); else NOTIS.ko.push(q); }
}
{
  const _mt = minuteTick; minuteTick = function () { const r = _mt.apply(this, arguments); try { if (G && Math.floor(G.t) % 10 === 0 && !QUIET) notisSamla(); } catch (e) { tyst(e); } return r; };
  const _fb = frameBody; frameBody = function () { NOTIS.iSpelet = true; try { return _fb.apply(this, arguments); } finally { NOTIS.iSpelet = false; } };
}

// ---- Senaste händelserna ------------------------------------------------------------------------------------------------
function notisVisa() {
  const L = NOTIS.g === G ? NOTIS.L : []; let dag = null;
  modal(`<h2>🗒️ Senaste händelserna</h2><div class="log nolog">${L.map((p, i) => { const d = dayOf(p.t), h = d !== dag ? `<h3>${d === dayOf() ? 'Idag' : d === dayOf() - 1 ? 'I går' : dateStr(p.t)}</h3>` : ''; dag = d;
    return `${h}<div class="${p.v >= 3 ? 'nov' : p.v === 1 ? 'nos' : ''}" data-i="${i}"><small>${clockStr(p.t)}</small> ${p.icon} ${esc(p.msg)}</div>`; }).join('') || '<p class="sub">Inget har hänt än sedan du startade spelet.</p>'}</div>
    <div class="row end"><button class="primary" id="ok">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('.nolog [data-i]').forEach(e => { const s = simById(L[+e.dataset.i].sim); if (s && s.role === 'hh') { e.style.cursor = 'pointer'; e.onclick = () => { closeModal(); if (TEL.open) telClose(); selectSim(s.id, true); }; } });
}
const notisInstHtml = () => `<div><span>Besked i spelet</span><button id="s-besk" class="tog on">${NOTIS_LAGE[notisLage()][0]}</button></div>
    <p class="sub">${{ fa: 'Bara det viktigaste visas direkt.', lagom: 'Småsaker samlas och sammanfattas två gånger om dagen.', alla: 'Allt visas direkt.' }[notisLage()]} Allt finns under Senaste händelserna i appen Nyheter.</p>`;
function notisByt() { const K = Object.keys(NOTIS_LAGE); GFX.notis = K[(K.indexOf(notisLage()) + 1) % K.length]; saveGFX(); }
