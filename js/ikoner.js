// Liv Sim 2 – linjeikoner i stället för emojier i det fasta gränssnittet: menyer och fönster, telefonens listor,
// stadsfönstret, katalogens flikar och byggverktygen. Ikonerna ligger som data i ikondata.js (IKON, EMOJI_IKON).
// Bara en emoji som står först i en knapp, flik, rubrik eller ikonruta byts, och bara om den finns i EMOJI_IKON.
// Löptext, notiser, pratbubblor och innehåll (t.ex. Hjärtsveps profilbilder) behåller sina emojier.
const IKON_SEL = 'button, h2, h3, h4, .cplace>span, .tel-row>span, .pill, .bcard>span';
const IKON_RE = /^(\s*)(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?)*)\s*/u;
function ikonSvg(namn, cls) { const d = IKON[namn]; return d ? `<svg class="${cls || 'ikn'}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>` : ''; }
function ikonFor(e) { return EMOJI_IKON[String(e).replace(/\uFE0F/g, '')]; }
function ikonPath(namn) { const C = ikonPath.c || (ikonPath.c = {}); return C[namn] || (C[namn] = IKON[namn] ? new Path2D(IKON[namn]) : null); }

function ikonifiera(root) {
  if (!root || !root.querySelectorAll) return;
  const els = root.matches && root.matches(IKON_SEL) ? [root, ...root.querySelectorAll(IKON_SEL)] : root.querySelectorAll(IKON_SEL);
  for (const el of els) {
    // första textnoden med innehåll; den måste stå först i elementet (inget annat synligt före)
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n = null;
    while (tw.nextNode()) { const x = tw.currentNode; if (x.nodeType === 1) { if (x.tagName === 'svg' || x.tagName === 'IMG' || x.tagName === 'CANVAS') break; continue; } if (x.textContent.trim()) { n = x; break; } }
    if (!n) continue;
    const m = n.textContent.match(IKON_RE), namn = m && ikonFor(m[2]);
    if (!namn) continue;
    const rest = n.textContent.slice(m[0].length), tmp = document.createElement('span'); tmp.innerHTML = ikonSvg(namn);
    const svg = tmp.firstChild; if (rest) svg.classList.add('ikn-t'); // text efter ikonen: lite luft
    n.parentNode.insertBefore(svg, n); n.textContent = rest;
    if (!rest) n.remove();
  }
}

(function () {
  const kö = new Set(); let raf = 0;
  const kör = () => { raf = 0; for (const r of kö) if (r.isConnected) try { ikonifiera(r); } catch (e) { tyst(e); } kö.clear(); };
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      const t = m.target; if (t.nodeType !== 1 || t.closest('#hud,#toasts,#simbar,#panel')) continue; // de ritas om varje bildruta
      kö.add(t);
    }
    // synkront före nästa ritning, så att emojin aldrig hinner synas
    if (kö.size && !raf) { raf = 1; queueMicrotask(kör); }
  });
  const start = () => { mo.observe(document.body, { childList: true, subtree: true }); ikonifiera(document.body); ikonifiera(document.getElementById('money')); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
