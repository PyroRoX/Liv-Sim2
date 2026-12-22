/* Liv_Sim 2 – mål för NPC:er (steg 2 av den levande staden).
   Livsdrömmen (n.asp i grannar.js) säger vad en granne vill med livet. Ett mål är en konkret plan som drömmen,
   personligheten och läget ger: öppna ett eget företag, hitta kärleken, komma i form, skriva en bok …
   Målet styr vardagen (npcliv.js: vissa handlingar väljs oftare, andra mer sällan) och går framåt av det personen
   faktiskt gör. Det lyckas eller misslyckas, syns i Kvarteret-appen och nyheterna, och familjen kan fråga om det,
   uppmuntra eller låna ut pengar till företaget. Den som har sparat ihop till ett företag tar nästa lediga butikslokal.
   Målet sparas på grannen: n.mal = { id, p: framsteg 0–mal, d: startdag, typ, redo }. Efter ett mål vilar man några dagar (n.malVila). */
'use strict';

// ---- målen som data ---------------------------------------------------------------------------------------
// passar(n): hur väl målet passar (0 = inte alls). boost: extra poäng åt handlingar i vardagen (minus = undviker).
// prog: framsteg per timme med handlingen. mal: framsteg som behövs. dagar: hur länge man försöker. txt: {n} = namnet, {t} = typen.
const NPC_MAL = {
  foretag: { n: 'Öppna eget företag', jag: 'spara till mitt eget företag', e: '🏪', mal: 220, dagar: 80, nyhet: 1,
    passar: n => n.wk && !n.wk.ret && ['ung', 'vuxen'].includes(n.stage) && nlAgents().filter(x => x.mal && x.mal.id === 'foretag').length < 2 ? (n.asp === 'rikedom' || n.asp === 'karriar' ? 30 : 0) + n.pers.ambitios / 3 - 10 : 0,
    boost: { jobba: 14, klubb: -10, restaurang: -6, kafe: -4 }, prog: { jobba: 1.5 },
    txt: { start: '{n} har börjat spara till ett eget företag: {t}.', mitt: ['{n} jobbar över varje kväll för att spara till {t}.', '{n} har ritat skyltar till {t} på en servett.'],
      redo: '{n} har sparat ihop pengarna till {t} och väntar på en ledig lokal.', klar: '{n} öppnar {t} på Butiksgatan! Ett livslångt mål har gått i uppfyllelse.', miss: '{n} gav upp planerna på {t}. Pengarna räckte inte.', trott: '{n} tröttnade på att vänta på en lokal och satte in pengarna på banken.' } },
  karlek: { n: 'Hitta kärleken', jag: 'leta efter kärleken', e: '💘', mal: 60, dagar: 45, nyhet: 1,
    passar: n => ['ung', 'vuxen'].includes(n.stage) && !partnersOf(n).length && malSinglar(n).length ? (n.asp === 'familj' ? 30 : 8) + (hasTrait(n, 'romantisk') ? 20 : 0) + n.pers.social / 5 : 0,
    boost: { klubb: 12, kafe: 6, restaurang: 6, park: 4 }, prog: { klubb: 3, kafe: 1.5, restaurang: 2, park: 1, umgas: 1 },
    klar: n => partnersOf(n).length > 0,
    txt: { start: '{n} har bestämt sig för att hitta kärleken.', mitt: ['{n} har köpt nya kläder och går ut oftare.', '{n} frågar alla vänner om de känner någon som är singel.'],
      klar: '{n} har hittat kärleken!', miss: '{n} har gett upp dejtandet för den här gången.' } },
  form: { n: 'Komma i form', jag: 'försöka komma i form', e: '💪', mal: 120, dagar: 35,
    passar: n => n.stage !== 'aldre' && stageIdx(n) >= 2 ? (hasTrait(n, 'aktiv') ? 25 : 0) + n.pers.ambitios / 6 + (hasTrait(n, 'lat') ? -15 : 5) : 0,
    boost: { gym: 14, park: 8, klubb: -4 }, prog: { gym: 3, park: 2 },
    txt: { start: '{n} har lovat sig själv att komma i form.', mitt: ['{n} joggar runt Stadsparken varje morgon.', '{n} syns på gymmet nästan varje dag.'],
      klar: '{n} sprang hela stadsloppet och kom i mål med ett leende!', miss: '{n} slutade träna efter några veckor.' } },
  bok: { n: 'Skriva en bok', jag: 'skriva en bok', e: '📖', mal: 100, nyhet: 1, dagar: 80,
    passar: n => stageIdx(n) >= 3 ? (n.asp === 'kunskap' ? 30 : 0) + (hasTrait(n, 'bokmal') ? 15 : 0) + n.pers.nyfiken / 4 - 10 : 0,
    boost: { bibliotek: 14, kafe: 4, hemma: 3 }, prog: { bibliotek: 3, kafe: 1, hemma: .15 },
    txt: { start: '{n} har börjat skriva en bok.', mitt: ['{n} sitter på biblioteket och skriver varje eftermiddag.', '{n} läste högt ur sitt bokmanus på kaféet.'],
      klar: '{n} har gett ut en bok! Den finns redan på biblioteket.', miss: '{n} lade bokmanuset i en låda. Kanske en annan gång.' } },
  vanner: { n: 'Lära känna fler', jag: 'försöka lära känna fler här i stan', e: '🤝', mal: 100, dagar: 40,
    passar: n => stageIdx(n) >= 2 ? (n.asp === 'social' ? 30 : 0) + (n.nb.socialt < 40 ? 12 : 0) + n.pers.social / 5 - 5 : 0,
    boost: { torg: 12, park: 10, kafe: 6, hemma: -6 }, prog: { torg: 2.5, park: 2, kafe: 1, umgas: .8 },
    txt: { start: '{n} vill lära känna fler i stan.', mitt: ['{n} hälsar på alla på torget.', '{n} har satt upp en lapp om knytkalas i parken.'],
      klar: '{n} ordnade knytkalas i Stadsparken, och halva stan kom!', miss: '{n} tyckte det var svårt att lära känna nya människor.' } },
  konst: { n: 'Ställa ut konst', jag: 'måla till en egen utställning', e: '🎨', mal: 110, dagar: 70,
    passar: n => stageIdx(n) >= 2 ? (n.asp === 'kreativ' ? 30 : 0) + (hasTrait(n, 'kreativ') ? 18 : 0) + n.pers.nyfiken / 8 - 5 : 0,
    boost: { park: 12, torg: 6, hemma: 4 }, prog: { park: 2, torg: 1.5, hemma: .2 },
    txt: { start: '{n} har börjat måla till en egen utställning.', mitt: ['{n} sitter med staffliet vid dammen i Stadsparken.', '{n} målar marknadsstånden på torget.'],
      klar: '{n} har vernissage på biblioteket. Tavlorna sålde slut på en kväll!', miss: '{n} tappade lusten att måla.' } },
  kyrkan: { n: 'Engagera sig i kyrkan', jag: 'engagera mig i kyrkan', e: '⛪', mal: 50, dagar: 50,
    passar: n => n.stage === 'aldre' ? 20 + n.pers.social / 6 : 0,
    boost: { kyrka: 24, park: 4 }, prog: { kyrka: 3, park: .5 },
    txt: { start: '{n} har gått med i kyrkokören.', mitt: ['{n} vattnar blommorna på kyrkogården.', '{n} kokar kyrkkaffe efter gudstjänsten.'],
      klar: '{n} har valts till ordförande i kyrkorådet.', miss: '{n} orkade inte fortsätta i kyrkokören.' } },
  befordran: { n: 'Bli befordrad', jag: 'kämpa för en befordran', e: '📈', mal: 120, dagar: 50, nyhet: 1,
    passar: n => n.wk && !n.wk.ret && CAREERS[n.wk.c] && n.wk.lvl < CAREERS[n.wk.c].t.length - 1 ? (n.asp === 'karriar' ? 30 : 0) + n.pers.ambitios / 4 - 5 : 0,
    boost: { jobba: 12, klubb: -6 }, prog: { jobba: 1 },
    txt: { start: '{n} siktar på en befordran.', mitt: ['{n} är först på jobbet varje morgon.', '{n} har tagit på sig ett stort projekt på jobbet.'],
      klar: '{n} fick befordran!', miss: '{n} blev inte befordrad den här gången.' } },
  resa: { n: 'Spara till en resa', jag: 'spara till en resa', e: '✈️', mal: 100, dagar: 45,
    passar: n => n.wk && !n.wk.ret ? 8 + (n.nb.ekonomi < 55 ? 8 : 0) + n.pers.nyfiken / 8 : 0,
    boost: { jobba: 6, klubb: -8, restaurang: -6, torg: -4 }, prog: { jobba: 1.2 },
    txt: { start: '{n} sparar till en drömresa till {t}.', mitt: ['{n} har satt upp en karta över {t} på kylskåpet.', '{n} äter matlåda varje dag för att spara till resan.'],
      klar: '{n} har kommit hem från {t} med solbränna och tusen bilder.', miss: '{n} fick använda resekassan till annat.' } }
};
// singlar som kan bli ihop med n (samma regler som för par i resten av spelet)
const malSinglar = n => nlAgents().filter(y => y !== n && ['ung', 'vuxen'].includes(y.stage) && !partnersOf(y).length && !nlSameHome(y, n) && romOk(n, y));
const NPC_MAL_RESOR = ['Thailand', 'Japan', 'Italien', 'Island', 'New York', 'Grekland', 'Lappland', 'Australien'];
// vilket företag passar personen (efter egenskaper)
const NPC_MAL_FTG = { matalskare: ['bageri', 'pizza'], kreativ: ['blommor', 'second'], bokmal: ['bok'], genialisk: ['spel', 'bok'], glad: ['glass', 'leksak'], social: ['frisor', 'glass'], prydlig: ['blommor', 'frisor'] };

// ---- hjälpfunktioner ---------------------------------------------------------------------------------------
const malDef = n => n && n.mal && NPC_MAL[n.mal.id];
const malTxt = (n, k) => { const D = malDef(n), t = D && D.txt[k]; return t ? (Array.isArray(t) ? pick(t) : t).replace(/\{n\}/g, n.name).replace(/\{t\}/g, malTyp(n)) : ''; };
function malTyp(n) {
  const m = n.mal; if (!m || !m.typ) return '';
  return m.id === 'foretag' ? (SHOP_TYPES[m.typ] ? SHOP_TYPES[m.typ].n : m.typ) : m.typ;
}
const malPct = n => { const D = malDef(n); return D ? Math.min(100, Math.round(n.mal.p / D.mal * 100)) : 0; };
// en rad om målet (NPC-listan, samtal och profilen)
function malRad(n) { const D = malDef(n); if (!D) return ''; return `${D.e} ${n.mal.redo ? 'Väntar på en ledig lokal till ' + malTyp(n) : D.n + (n.mal.typ ? ': ' + malTyp(n) : '')} (${malPct(n)} %)`; }
function malLog(n, k, e) { const t = malTxt(n, k); if (t) nlLog(e || malDef(n).e, t, [n.id], 'mal'); return t; }

// ---- välja, följa upp och avsluta mål (en gång per dag) ---------------------------------------------------------
function malValj(n) {
  const L = Object.entries(NPC_MAL).map(([id, D]) => { let s = 0; try { s = D.passar(n); } catch (e) { tyst(e); } return [id, s * (.6 + Math.random() * .8)]; }).filter(x => x[1] > 8).sort((a, b) => b[1] - a[1]);
  if (!L.length) return;
  const id = L[0][0], m = { id, p: 0, d: dayOf() };
  if (id === 'foretag') {
    const pool = [...new Set((n.traits || []).flatMap(t => NPC_MAL_FTG[t] || []))].filter(k => SHOP_TYPES[k]);
    m.typ = pick(pool.length ? pool : Object.keys(SHOP_TYPES));
  }
  if (id === 'resa') m.typ = pick(NPC_MAL_RESOR);
  n.mal = m; malLog(n, 'start');
}
function malKlar(n) {
  const D = malDef(n), m = n.mal, t = malTxt(n, 'klar');
  nlLog(D.e, t, [n.id], 'mal'); if (D.nyhet) news(D.e, t);
  n.nb.humor = clamp(n.nb.humor + 25, 0, 100);
  if (m.id === 'befordran' && typeof nlPromote === 'function') nlPromote(n);
  if (m.id === 'resa') n.nb.ekonomi = clamp(n.nb.ekonomi - 25, 0, 100);
  if (typeof nlSet === 'function') nlSet(n, 'firar', { until: G.t + 2 * 1440 });
  (malStat().klar[m.id] = (malStat().klar[m.id] || 0) + 1);
  n.malKlar = (n.malKlar || []).concat(m.id).slice(-6); n.mal = null; n.malVila = dayOf() + 20 + rnd(20);
}
function malMiss(n, k = 'miss') {
  const m = n.mal; malLog(n, k, '😔');
  n.nb.humor = clamp(n.nb.humor - 12, 0, 100);
  if (typeof nlSet === 'function' && n.pers.ambitios > 60 && chance(.4)) { nlSet(n, 'nedstamd', { until: G.t + 3 * 1440 }); if (typeof nlStep === 'function') nlStep(n, '😞', `Blev nedstämd när ${NPC_MAL[m.id].n.toLowerCase()} inte gick`); }
  (malStat().miss[m.id] = (malStat().miss[m.id] || 0) + 1);
  n.mal = null; n.malVila = dayOf() + 10 + rnd(10);
}
const malStat = () => { const W = nl(); if (!W.malS) W.malS = { klar: {}, miss: {} }; return W.malS; };
function malDag() {
  const d = dayOf();
  for (const n of nlAgents()) {
    nlInit(n);
    if (n.malSkuld && d >= n.malSkuld.d) {   // betalar tillbaka lånet till familjen (halva om butiken redan stängt)
      const S0 = n.malSkuld, s = simById(S0.id), open = shops().some(u => u.agare === n.id && u.phase !== 'ledig'), kr = open ? S0.kr : S0.kr / 2;
      n.malSkuld = null;
      if (s && s.role === 'hh') { earn(kr); toast(`${n.name} betalade tillbaka ${kr.toLocaleString('sv-SE')} kr${open ? ' med ränta' : ''} för lånet till butiken.`, '💰', s); if (typeof nlRemember === 'function') nlRemember(n, s, 'betalt', `Betalade tillbaka lånet till ${s.name}`); }
    }
    if (!n.mal) { if (stageIdx(n) >= 2 && n.stage !== 'tonaring' && (n.malVila || 0) <= d && chance(.12)) malValj(n); continue; }
    const D = malDef(n), m = n.mal; if (!D) { n.mal = null; continue; }
    if (D.klar ? D.klar(n) : (m.p >= D.mal && m.id !== 'foretag')) { malKlar(n); continue; }
    if (m.id === 'foretag' && m.p >= D.mal && !m.redo) { m.redo = d; malLog(n, 'redo', '💰'); continue; }
    if (m.id === 'karlek' && !m.ext && d - m.d > D.dagar && Object.entries(G.rels).some(([k, r]) => r.fk && !['ex', 'familj'].includes(r.st) && k.split('|').includes(String(n.id)))) { m.ext = 1; m.d += 15; malLog(n, 'mitt'); }   // förälskad: några veckor till
    if (!m.redo && d - m.d > D.dagar) { malMiss(n); continue; }
    if (m.redo && d - m.redo > 40) { malMiss(n, 'trott'); continue; }
    // den som letar kärlek och varit ute mycket går på dejter med singlar som passar (det vanliga NPC-livet avgör om det blir kärlek)
    if (m.id === 'karlek' && m.p >= D.mal / 2) {
      const x = malSinglar(n).sort((a, b) => nlCompat(n, b) - nlCompat(n, a))[0];
      if (x && chance(.5)) { nlMeet(n, x, 2.5, 'på en dejt'); const r = rel(n, x); r.r = Math.min(100, (r.r || 0) + 4 + nlCompat(n, x) * 6); if (chance(.15)) nlLog('🌹', `${n.name} och ${x.name} har setts på dejt på restaurangen.`, [n.id, x.id], 'mal'); }
    }
    if (!m.redo && chance(.06)) malLog(n, 'mitt');
  }
}
// den som har sparat ihop till ett företag tar nästa lediga butikslokal (i stället för en slumpad butik)
function malLokal(u) {
  const taken = shops().map(x => x.type);
  const n = nlAgents().filter(x => x.mal && x.mal.id === 'foretag' && x.mal.redo && !taken.includes(x.mal.typ)).sort((a, b) => a.mal.redo - b.mal.redo)[0];
  if (!n) return false;
  const d = dayOf(); u.type = n.mal.typ; u.phase = 'open'; u.since = d; u.until = d + 25 + rnd(20); u.agare = n.id;
  if (n.mal.lan) n.malSkuld = { id: n.mal.lan, kr: 6000, d: d + 10 + rnd(8) };   // lånet med ränta, när butiken kommit igång
  malKlar(n); return true;
}
{
  const _sd = shopDay;
  shopDay = function () {
    try { const d = dayOf(); for (const u of shops()) { if (u.phase === 'ledig') delete u.agare; if (u.phase === 'ledig' && d >= u.until) malLokal(u); } } catch (e) { console.warn('npcmal', e); }
    _sd.apply(this, arguments);
  };
}

// ---- målet styr vardagen och går framåt timme för timme ----------------------------------------------------------
{
  const _ns = nlScores;
  nlScores = function (n, h, wd) {
    const out = _ns.apply(this, arguments), D = malDef(n);
    if (!D || n.mal.redo || (out.length === 1 && ['sova', 'jobba', 'skola'].includes(out[0][0]))) return out;
    try {
      for (const [k, b] of Object.entries(D.boost)) {
        const o = out.find(x => x[0] === k);
        if (o) o[1] = Math.max(1, o[1] + b);
        else if (b > 0 && h >= 8 && h < 21 && NL_ACT[k] && NL_ACT[k].at && PLACES[NL_ACT[k].at] && isOpen(PLACES[NL_ACT[k].at], h)) out.push([k, b + 6]);
      }
    } catch (e) { tyst(e); }
    return out;
  };
  const _nt = nlTick;
  nlTick = function () {
    _nt.apply(this, arguments);
    try { for (const n of nlAgents()) { const D = malDef(n); if (D && !n.mal.redo && n.akt) n.mal.p += D.prog[n.akt.k] || 0; } } catch (e) { tyst(e); }
  };
  const _nd = newDay;
  newDay = function () { _nd.apply(this, arguments); try { malDag(); } catch (e) { console.warn('npcmal', e); } };
}
// målet syns i NPC-listan
{ const _re = nlRowExtra; nlRowExtra = function (n) { const r = malRad(n); return (r ? `<div class="nlms">🎯 ${esc(r)}</div>` : '') + _re.apply(this, arguments); }; }

// målen får en egen flik i Kvarteret-appen
if (typeof NL_NEWS_CAT !== 'undefined') NL_NEWS_CAT.mal = { n: 'Mål och drömmar', e: '🎯', k: ['mal'] };
if (typeof NL_SUM !== 'undefined') NL_SUM.mal = ['mål', 'mål'];

// ---- familjen kan fråga om planerna, uppmuntra och låna ut pengar till företaget ----------------------------------
const MAL_SOC = [
  { id: 'mal_fraga', n: 'Fråga om framtidsplaner', e: '🎯', g: 'Vänlig', f: 2, r: 0, soc: 8, risk: 0, req: (r, a, b) => nlIsNpc(b) && !!b.mal && (r.k || 0) >= 0,
    fx: (a, b) => { const D = malDef(b); sxToast(`${b.name}: "${b.mal.redo ? 'Jag har sparat ihop till ' + malTyp(b) + '! Nu väntar jag bara på en ledig lokal.' : 'Jag håller på att ' + D.jag + (b.mal.typ ? ' (' + malTyp(b) + ')' : '') + '. Jag har kommit ungefär ' + malPct(b) + ' % på vägen.'}"`, D.e, a, b); } },
  { id: 'mal_peppa', n: 'Uppmuntra planen', e: '📣', g: 'Stöd', f: 4, r: 0, soc: 8, risk: .1, req: (r, a, b) => nlIsNpc(b) && !!b.mal && !b.mal.redo && r.f >= 10,
    p: (a, b, r) => .6 + r.f / 250,
    fx: (a, b, r, ok) => { if (!ok) { sxToast(`${b.name} ryckte på axlarna. Det kändes inte som rätt läge.`, '📣', a, b); return; }
      const D = malDef(b); b.mal.p = Math.min(D.mal, b.mal.p + D.mal * .12); b.nb.humor = clamp(b.nb.humor + 8, 0, 100);
      if (typeof nlRemember === 'function') nlRemember(b, a, 'trost', `${a.name} trodde på min plan`);
      sxToast(`${b.name} sken upp: "Tack! Det betyder mycket att du tror på mig."`, '📣', a, b); } },
  { id: 'mal_lana', n: 'Låna ut 5 000 kr till företaget', e: '💰', g: 'Stöd', f: 8, r: 0, soc: 6, risk: 0, req: (r, a, b) => nlIsNpc(b) && b.mal && b.mal.id === 'foretag' && !b.mal.redo && !b.mal.lan && r.f >= 30 && isAdult(a) && G.money >= 5000,
    fx: (a, b) => { const D = malDef(b); spend(5000, false); b.mal.lan = a.id; b.mal.p = Math.min(D.mal, b.mal.p + D.mal * .35);
      if (typeof nlRemember === 'function') nlRemember(b, a, 'lan', `${a.name} lånade mig pengar till ${malTyp(b)}`, 2);
      sxToast(`${b.name} kramade ${a.name}: "Jag ska betala tillbaka varenda krona när ${malTyp(b)} går med vinst!"`, '💰', a, b); } }
];
SOCIAL.push(...MAL_SOC);
