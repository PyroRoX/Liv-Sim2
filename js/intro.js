/* Liv Sim 2 – startbilden. Visas direkt när appen öppnas och tonas bort av sig själv när spelet har laddat
   (minst en kort stund så att den hinner synas). Ett tryck hoppar över den. */
(() => {
  const el = document.getElementById('intro'); if (!el) return;
  const t0 = performance.now(); let gone = false;
  const go = () => { if (gone) return; gone = true; el.classList.add('ut'); setTimeout(() => el.remove(), 500); };
  const auto = () => setTimeout(go, Math.max(300, 1800 - (performance.now() - t0)));
  if (document.readyState === 'complete') auto(); else addEventListener('load', auto, { once: true });
  el.addEventListener('pointerup', go);
})();
