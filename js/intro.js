/* Liv Sim 2 – introbilden som visas när spelet startar. Försvinner när man trycker eller trycker på en tangent. */
(() => {
  const el = document.getElementById('intro'); if (!el) return;
  let gone = false;
  const go = () => { if (gone) return; gone = true; el.classList.add('ut'); try { if (typeof sfx === 'function') sfx('click'); } catch (e) { } setTimeout(() => el.remove(), 500); };
  el.addEventListener('pointerup', go);
  addEventListener('keydown', go, { once: true });
})();
