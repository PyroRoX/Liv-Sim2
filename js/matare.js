/* Liv_Sim 2 – bildhastighetsmätaren (Inställningar → Bildhastighet): en liten ruta med bilder per sekund, och en rapport per plats
   (hemma, staden, 3D-vyn, bygga, menyer) som går att kopiera. Mäter bara när den är på (GFX.fps). Inget sparas eller skickas. */
'use strict';

const FPS = { p: {}, nu: { n: 0, t: 0, max: 0 }, sist: 0, ritat: false, js: 0, el: null, RYCK: 100, PAUS: 1500 };   // p: plats -> { n, t, js, ryck, max, h: antal bilder per ms-längd }, RYCK: ms som räknas som ett ryck, PAUS: längre uppehåll räknas inte (appen låg i bakgrunden)
const FPS_PLATS = { hem: 'Hemma', stan: 'Staden', fp: '3D-vyn', bygg: 'Bygga och inreda', meny: 'Menyer och telefon' };

function fpsPlats() {
  if (UI.mode !== 'live') return 'bygg';
  if (!$('#modal').hidden || (typeof TEL !== 'undefined' && TEL.open)) return 'meny';
  if (GFX.fp) return 'fp';
  const [x, y] = screenToWorld(R.cw / 2, R.ch / 2); return x > -3 && x < W + 3 && y > -3 && y < H + 3 ? 'hem' : 'stan';
}
function fpsBild(nu, js) { // en färdig bildruta: nu = klockan, js = så lång tid spelets kod tog
  const d = nu - FPS.sist; FPS.sist = nu; if (!(d > 0) || d > FPS.PAUS) return;
  const k = fpsPlats(), P = FPS.p[k] || (FPS.p[k] = { n: 0, t: 0, js: 0, ryck: 0, max: 0, h: new Uint32Array(301) }), N = FPS.nu;
  P.n++; P.t += d; P.js += js; P.h[Math.min(300, Math.round(d))]++; if (d > P.max) P.max = d; if (d > FPS.RYCK) P.ryck++;
  N.n++; N.t += d; if (d > N.max) N.max = d;
  if (N.t >= 700) { fpsVisa(N.n * 1000 / N.t, N.max); N.n = N.t = N.max = 0; }
}
const fpsNiva = f => f >= 50 ? ['fps-bra', 'Flyter bra'] : f >= 28 ? ['fps-ok', 'Helt okej'] : ['fps-seg', 'Segt'];
function fpsVisa(f, max) { if (!FPS.el) return; FPS.el.className = fpsNiva(f)[0] + (UI.mode === 'live' ? '' : ' fps-bygg'); FPS.el.innerHTML = `<b>${Math.round(f)}</b> bilder/s<small>längst ${Math.round(max)} ms</small>`; }
function fpsNolla() { FPS.p = {}; FPS.nu = { n: 0, t: 0, max: 0 }; FPS.sist = 0; }
function fpsSync() {
  if (GFX.fps && !FPS.el) { fpsNolla(); const b = FPS.el = document.createElement('button'); b.id = 'fpsm'; b.setAttribute('aria-label', 'Bildhastighet, visa rapporten'); b.innerHTML = '…'; b.onclick = fpsRapport; document.body.appendChild(b); }
  else if (!GFX.fps && FPS.el) { FPS.el.remove(); FPS.el = null; }
}

// ---- rapporten ----
function fpsRader() {
  return Object.keys(FPS_PLATS).filter(k => FPS.p[k] && FPS.p[k].t > 2000).map(k => {
    const P = FPS.p[k], mal = P.n * .95; let s = 0, i = 0; while (i < 300 && (s += P.h[i]) < mal) i++;
    return { k, n: FPS_PLATS[k], fps: P.n * 1000 / P.t, p95: i, max: P.max, ryck: P.ryck, rpm: P.ryck / (P.t / 60000), js: P.js / P.n, sek: P.t / 1000 };
  });
}
function fpsRad(L) { // vad siffrorna betyder, för den segaste platsen
  const r = [...L].sort((a, b) => a.fps - b.fps)[0]; if (!r) return 'Spela en stund med mätaren på, gärna både hemma och i staden. Sedan syns resultatet här.';
  if (r.fps >= 50) return L.some(x => x.rpm > 6) ? 'Spelet flyter bra, men det rycker till ibland.' : 'Spelet flyter bra överallt där du har varit.';
  const ram = 1000 / r.fps, var_ = r.n === '3D-vyn' ? 'i 3D-vyn' : r.k === 'hem' ? 'hemma' : r.k === 'stan' ? 'i staden' : r.k === 'bygg' ? 'när du bygger' : 'i menyerna';
  if (Math.abs(r.fps - 30) < 2.5 && r.p95 < 40 && r.js < 20) return 'Bilden ligger jämnt på 30. Då är det troligen mobilens strömsparläge som sätter taket.';
  return `Segast ${var_}. ${r.js > ram * .6 ? 'Det är mest spelets egna uträkningar som tar tid.' : 'Det är mest mobilens grafik och skärm som tar tid.'} ${GFX.fx ? 'Prova Grafik: Enkel i Inställningar.' : ''}`;
}
const fpsInfo = v => `${v || 'okänd version'} · skärm ${innerWidth}×${innerHeight} ×${Math.round((window.devicePixelRatio || 1) * 100) / 100} · ritas i ×${Math.round(R.dpr * 100) / 100} · grafik ${GFX.fx ? 'Snygg' : 'Enkel'}`;
const fpsText = (L, info) => ['Liv Sim 2, bildhastighet', info, ...L.map(r => `${r.n}: ${r.fps.toFixed(0)} bilder/s, 95 % under ${r.p95} ms, längst ${r.max.toFixed(0)} ms, ryck ${r.ryck} (${r.rpm.toFixed(1)}/min), spelets kod ${r.js.toFixed(1)} ms, ${r.sek.toFixed(0)} s`)].join('\n');
async function fpsRapport() {
  const L = fpsRader(); let v = ''; try { if (typeof swVersion === 'function') v = await swVersion(); } catch (e) { tyst(e); }
  const info = fpsInfo(v);
  modal(`<h2>📊 Bildhastighet</h2><p class="sub">${fpsRad(L)}</p>
    ${L.length ? `<table class="fpst"><thead><tr><th></th><th>Bilder/s</th><th>Ryck/min</th><th>Längst</th></tr></thead><tbody>${L.map(r => `<tr><th>${r.n}</th><td class="${fpsNiva(r.fps)[0]}">${r.fps.toFixed(0)}</td><td>${r.rpm < 10 ? r.rpm.toFixed(1).replace('.', ',') : r.rpm.toFixed(0)}</td><td>${r.max.toFixed(0)} ms</td></tr>`).join('')}</tbody></table>` : ''}
    <p class="sub">60 är bäst och 30 är okej. Ett ryck är en bild som tog längre än ${FPS.RYCK} ms.<br>${esc(info)}</p>
    <div class="row end"><button id="fps-noll">Börja om</button>${L.length ? '<button id="fps-kop" class="primary">Kopiera</button>' : ''}</div>`);
  $('#fps-noll').onclick = () => { fpsNolla(); closeModal(); toast('Mätningen börjar om.', '📊'); };
  const k = $('#fps-kop'); if (k) k.onclick = async () => { const t = fpsText(L, info); try { await navigator.clipboard.writeText(t); k.textContent = 'Kopierat!'; } catch (e) { prompt('Kopiera texten:', t); } };
}

// ---- koppla in ----
{
  const _r = render; render = function () { FPS.ritat = true; return _r.apply(this, arguments); };
  const _fb = frameBody; frameBody = function (nu) {
    if (!FPS.el) return _fb.apply(this, arguments);
    FPS.ritat = false; const t = performance.now(); try { return _fb.apply(this, arguments); } finally { FPS.js += performance.now() - t; if (FPS.ritat) { fpsBild(nu, FPS.js); FPS.js = 0; } }   // en överhoppad bildruta räknas ihop med nästa
  };
  document.addEventListener('visibilitychange', () => { FPS.sist = 0; });
  const _mm = mainMenu; mainMenu = function () {
    _mm.apply(this, arguments); const at = $('#s-gfx') && $('#s-gfx').parentElement; if (!at || $('#s-fps')) return;
    at.insertAdjacentHTML('afterend', `<div><span>Bildhastighet</span><button id="s-fps" class="tog ${GFX.fps ? 'on' : ''}">${GFX.fps ? 'Visas' : 'Av'}</button></div>${GFX.fps ? '<div><span>Hur flyter spelet?</span><button id="s-fpsr">Visa rapporten</button></div>' : ''}`);
    $('#s-fps').onclick = () => { GFX.fps = !GFX.fps; saveGFX(); fpsSync(); mainMenu(); }; if ($('#s-fpsr')) $('#s-fpsr').onclick = fpsRapport;
  };
  document.head.insertAdjacentHTML('beforeend', `<style>
    #fpsm{position:fixed;z-index:9;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(76px + var(--safe-b,0px));min-height:44px;padding:4px 10px;border:0;border-radius:12px;background:rgba(28,26,40,.82);color:#fff;font:600 12px/1.25 Nunito,sans-serif;text-align:left;font-variant-numeric:tabular-nums}
    #fpsm.fps-bygg{right:auto;bottom:auto;left:calc(10px + env(safe-area-inset-left,0px));top:calc(108px + var(--safe-t,0px))}
    #fpsm b{font-size:16px}#fpsm small{display:block;color:#d6d3e2}#fpsm.fps-bra b{color:#8fe3a4}#fpsm.fps-ok b{color:#ffd76a}#fpsm.fps-seg b{color:#ff9c8f}
    .fpst{width:100%;border-collapse:collapse;margin:8px 0;font-variant-numeric:tabular-nums}.fpst th,.fpst td{padding:8px 4px;text-align:right;border-bottom:1px solid rgba(0,0,0,.1)}.fpst th:first-child{text-align:left}.fpst thead th{font-size:12px}
    .fpst td.fps-bra{color:#1f7a45;font-weight:800}.fpst td.fps-ok{color:#8a5a00;font-weight:800}.fpst td.fps-seg{color:#b3261e;font-weight:800}</style>`);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', fpsSync); else fpsSync();
}
