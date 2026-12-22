/* Liv Sim 2 – ny version: service workern (sw.js) laddar ner en ny version i bakgrunden och låter den vänta,
   så att spelet aldrig kör filer från två versioner. När den är klar visas en liten knapp. Ett tryck sparar,
   låter den nya versionen ta över och laddar om sidan. Annars används den nya versionen nästa gång spelet startas. */
(function () {
  if (!('serviceWorker' in navigator) || window.LivApk) return;   // appen uppdateras från Inställningar (js/apk.js)
  let shown = false, reloading = false;
  function show(w) {
    if (shown || !w) return; shown = true;
    const b = document.createElement('button'); b.id = 'nyver'; b.type = 'button';
    b.textContent = '✨ Ny version – tryck för att starta om';
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 58px);z-index:9000;'
      + 'padding:7px 14px;border-radius:999px;border:var(--glass-border,1px solid rgba(255,255,255,.4));background:var(--glass-bg-strong,rgba(255,255,255,.66));'
      + '-webkit-backdrop-filter:var(--glass-blur,blur(14px));backdrop-filter:var(--glass-blur,blur(14px));box-shadow:var(--glass-shadow,0 4px 16px rgba(0,0,0,.12));'
      + 'font:700 13px Nunito,sans-serif;color:#2b2b3a;cursor:pointer;white-space:nowrap';
    b.onclick = () => {
      try { if (typeof G !== 'undefined' && G && typeof save === 'function') save(); } catch (e) { }
      b.disabled = true; b.textContent = '⏳ Startar om …';
      reloading = false; w.postMessage('nu');
      setTimeout(() => location.reload(), 4000);   // om bytet dröjer
    };
    document.body.appendChild(b);
  }
  // bara efter ett tryck på knappen laddas sidan om när den nya versionen tagit över
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (shown && !reloading) { reloading = true; location.reload(); } });
  function watch(reg) {
    if (!reg) return;
    const wait = w => setTimeout(() => { if (reg.waiting === w && navigator.serviceWorker.controller) show(w); }, 1500);   // en version som tar över direkt behöver ingen knapp
    if (reg.waiting) wait(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') wait(w); }); });
  }
  navigator.serviceWorker.ready.then(watch).catch(() => { });
  // kolla efter en ny version när spelet kommer tillbaka från bakgrunden (högst var tionde minut)
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - last < 600000) return; last = Date.now();
    navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => { });
  });
})();
// versionen som körs just nu (från service workern som styr sidan), för Inställningar
function swVersion() {
  return new Promise(res => {
    try {
      const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (!c) return res(null);
      const ch = new MessageChannel(); ch.port1.onmessage = e => res(e.data || null); c.postMessage('ver', [ch.port2]);
      setTimeout(() => res(null), 800);
    } catch (e) { res(null); }
  });
}
