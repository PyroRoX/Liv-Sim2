// ---- musiken: lo-fi-låtar från ljud/musik/, pauser mellan låtarna och mjuka byten vid en taktgräns ----
// Låtarna spelas med <audio> (strömmas, tar lite minne) genom mixerns musikbuss. Över file:// (testerna)
// eller om en fil saknas används den gamla kodmusiken (MZ i ljud.js) i stället.
const LATAR = typeof MUSIK_FILER !== 'undefined' ? MUSIK_FILER : {};
// vilka låtar som passar i varje läge (högtidslåten blandas in under jultid och kring midsommar)
const MUS_LAGE = { morgon: ['morgon', 'dag'], dag: ['dag', 'stan', 'morgon'], kvall: ['kvall', 'natt'], natt: ['natt', 'kvall'], stan: ['stan', 'dag'], inredning: ['inredning', 'dag'], fest: ['fest'], sorg: ['sorg'] };
const MUS = { deck: [], aktiv: -1, namn: null, sista: [], lage: null, nyttLage: null, lageSedan: 0, pausTill: 0, slinga: null, slingaTill: 0, kod: false, saknas: {}, bytt: 0 };
const musFil = n => LATAR[n].f;
const musFilerOk = () => location.protocol !== 'file:' && Object.keys(LATAR).length > 0;
function musDeck(i) {
  if (MUS.deck[i]) return MUS.deck[i];
  const el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous';
  const src = ACX.createMediaElementSource(el), g = ACX.createGain(); g.gain.value = 0; src.connect(g).connect(MIX.bus.mus);
  const d = { el, g, namn: null, start: 0 };
  el.addEventListener('error', () => { if (d.namn) { MUS.saknas[d.namn] = true; if (MUS.aktiv === i) { MUS.namn = null; MUS.aktiv = -1; } } });
  el.addEventListener('ended', () => { if (MUS.aktiv === i) musEfterLat(); });
  return MUS.deck[i] = d;
}
// läget avgörs av vad som syns: inredning, fest, sorg, stan eller tiden på dygnet
function musLage() {
  if (MUS.slinga && ACX.currentTime < MUS.slingaTill) return 'slinga';
  if (UI.mode === 'buy' || UI.mode === 'build') return 'inredning';
  try {
    const F = typeof feteNow === 'function' ? feteNow() : null;
    if (F && F.k === 'begravning') return 'sorg';
    if (F) return 'fest';
    if (hh().some(s => s.moodlets && s.moodlets.some(m => m.k === 'sorg' && m.until > G.t))) return 'sorg';
    if (typeof venueSim !== 'undefined' && venueSim) return 'stan';
    const [wx, wy] = screenToWorld(R.cw / 2, R.ch / 2); if (wx < -6 || wx > W + 6 || wy < -6 || wy > H + 6) return 'stan';
  } catch (e) { tyst(e); }
  return mzMood();
}
function musValj(lage) {
  let lista = (MUS_LAGE[lage] || [lage]).slice();
  try {
    const d = dayOf();
    if (typeof isJultid === 'function' && isJultid(d) && lage !== 'sorg' && lage !== 'fest') lista.unshift('jul');
    const hk = typeof holidayKey === 'function' ? holidayKey(d) : '';
    if ((hk === 'midsommar' || hk === '06-24') && lage !== 'sorg') lista.unshift('midsommar');
  } catch (e) { tyst(e); }
  lista = lista.filter(n => !MUS.saknas[n]);
  const ny = lista.filter(n => !MUS.sista.includes(n));          // aldrig samma låt två gånger i rad
  const val = (ny.length ? ny : lista.filter(n => n !== MUS.sista[0]));
  return val[0] === lista[0] && Math.random() < .65 ? val[0] : val[Math.floor(Math.random() * val.length)] || null;
}
// tystnad 30–90 s med bara miljöljud efter varje låt
function musEfterLat() { MUS.namn = null; MUS.aktiv = -1; MUS.pausTill = ACX.currentTime + 30 + Math.random() * 60; }
function musSpela(namn, fade = 3) {
  const a = ACX, i = MUS.aktiv === 0 ? 1 : 0, d = musDeck(i), t = a.currentTime;
  musTona(fade);
  d.namn = namn; d.el.src = musFil(namn); d.el.currentTime = 0;
  const p = d.el.play(); if (p && p.catch) p.catch(() => { });
  d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(0, t); d.g.gain.linearRampToValueAtTime(1, t + fade);
  MUS.aktiv = i; MUS.namn = namn; MUS.bytt = t;
  MUS.sista.unshift(namn); MUS.sista.length = Math.min(MUS.sista.length, 2);
}
// tonar ut den låt som spelar, med start vid nästa taktgräns
function musTona(fade = 3) {
  if (MUS.aktiv < 0) return; const d = MUS.deck[MUS.aktiv], L = LATAR[d.namn], a = ACX; if (!d) return;
  let t = a.currentTime;
  if (L && !d.el.paused) { const takt = 240 / L.bpm, pos = d.el.currentTime, nasta = Math.ceil(pos / takt + .02) * takt; t += Math.min(takt, Math.max(0, nasta - pos)); }
  const g = d.g.gain; g.cancelScheduledValues(a.currentTime); g.setValueAtTime(g.value, a.currentTime); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + fade);
  const el = d.el; setTimeout(() => { if (MUS.deck[MUS.aktiv] !== d || MUS.namn !== d.namn) { el.pause(); } }, (t - a.currentTime + fade) * 1000 + 100);
  MUS.aktiv = -1; MUS.namn = null;
}
function musTyst() { if (MUS_SL.nod && ACX) musSlingaStopp(.3); MUS.slinga = null; for (const d of MUS.deck) if (d) { d.el.pause(); d.g.gain.cancelScheduledValues(0); d.g.gain.value = 0; } MUS.aktiv = -1; MUS.namn = null; }
// en kort slinga vid stora händelser (bröllop, bebis, examen, begravning): ligger i minnet och går runt utan skarv
const MUS_SL = { buf: {}, nod: null };
function musSlingaLadda(n) {
  if (MUS_SL.buf[n] !== undefined) return MUS_SL.buf[n]; MUS_SL.buf[n] = null;
  fetch(musFil(n)).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, fel) => ACX.decodeAudioData(b, ok, fel))).then(b => { MUS_SL.buf[n] = b; if (MUS.slinga === n && !MUS_SL.nod) musSlingaStart(n); }).catch(() => { MUS.saknas[n] = true; if (MUS.slinga === n) MUS.slinga = null; });
  return null;
}
function musSlingaStart(n) {
  const b = MUS_SL.buf[n], a = ACX, L = LATAR[n]; if (!b || !L) return;
  musSlingaStopp(.5); musTona(2);
  const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime;
  s.buffer = b; s.loop = true; s.loopStart = L.slinga[0]; s.loopEnd = L.slinga[1];
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.5); s.connect(g).connect(MIX.bus.mus); s.start(t, L.slinga[0]);
  s.onended = () => { s.disconnect(); g.disconnect(); };
  MUS_SL.nod = { s, g }; MUS.bytt = t;
}
function musSlingaStopp(fade = 3) {
  const N = MUS_SL.nod; if (!N) return; MUS_SL.nod = null; const t = ACX.currentTime;
  N.g.gain.cancelScheduledValues(t); N.g.gain.setValueAtTime(N.g.gain.value, t); N.g.gain.linearRampToValueAtTime(0, t + fade); N.s.stop(t + fade + .05);
}
function musSlinga(namn, sek = 30) {
  if (!AU.music || !ACX || !MIX.out || !musFilerOk() || MUS.saknas[namn] || !LATAR[namn]) return;
  MUS.slinga = namn; MUS.slingaTill = ACX.currentTime + sek;
  if (musSlingaLadda(namn)) musSlingaStart(namn);
}
// körs ofta från en timer (byten sker på ljudklockan, timern bara tittar)
function musTick() {
  if (!AU.music || !ACX || !MIX.out || ACX.state !== 'running' || ljudTyst()) return;
  if (!musFilerOk() || MUS.kod) { if (!MZ.timer) music(true); return; }
  const t = ACX.currentTime, lage = musLage();
  if (lage === 'slinga') return;
  if (MUS.slinga) { MUS.slinga = null; musSlingaStopp(3); MUS.pausTill = t + 30 + Math.random() * 30; }
  // byt låt bara när läget hållit i sig en stund, så täta platsbyten och snabbspolning inte hackar
  if (lage !== MUS.nyttLage) { MUS.nyttLage = lage; MUS.lageSedan = t; }
  const stadigt = t - MUS.lageSedan > 4;
  const tidslage = ['morgon', 'dag', 'kvall', 'natt'];
  if (MUS.namn) {
    const passar = (MUS_LAGE[lage] || [lage]).includes(MUS.namn) || ['jul', 'midsommar'].includes(MUS.namn) && !['inredning', 'fest', 'sorg', 'stan'].includes(lage);
    // tiden på dygnet byter aldrig mitt i en låt; inredning, fest, sorg och stan gör det (efter 20 s)
    if (!passar && stadigt && !(tidslage.includes(lage) && tidslage.includes(MUS.lage)) && t - MUS.bytt > 20) { const n = musValj(lage); if (n) { MUS.lage = lage; musSpela(n, 3); } else musTona(3); }
    return;
  }
  if (!stadigt) return;
  const bytte = lage !== MUS.lage && !tidslage.includes(lage);
  if (t < MUS.pausTill && !bytte) return;
  const n = musValj(lage); if (!n) { MUS.kod = true; return; }
  MUS.lage = lage; musSpela(n, MUS.sista.length ? 3 : 4);
}
setInterval(() => { try { musTick(); } catch (e) { tyst(e); } }, 500);
// music(på/av) från Inställningar: filerna om de går att nå, annars kodmusiken
{
  const _music = music;
  music = function (on) {
    if (!on) { _music(false); if (ACX) musTyst(); return; }
    if (!ac() || !MIX.out) return;
    if (!musFilerOk() || MUS.kod) { _music(true); return; }
    _music(false); MUS.pausTill = 0; MUS.lageSedan = -9;
  };
}
// stora händelser: händelsekortets bild avgör slingan
{
  const _m = modal, SL = { brollop: 'brollop', bebis: 'bebis', examen: 'examen', avsked: 'begravning' };
  modal = function (html) { const r = _m.apply(this, arguments); try { const m = typeof html === 'string' && html.match(/img\/ev-(brollop|bebis|examen|avsked)\.webp/); if (m) musSlinga(SL[m[1]], 40); } catch (e) { tyst(e); } return r; };
}
// appen göms: pausa låten, och fortsätt där den var när man kommer tillbaka
document.addEventListener('visibilitychange', () => {
  const d = MUS.deck[MUS.aktiv]; if (!d) return;
  try { if (document.hidden) d.el.pause(); else if (AU.music) { const p = d.el.play(); if (p && p.catch) p.catch(() => { }); } } catch (e) { tyst(e); }
});
