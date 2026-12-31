/* Liv_Sim 2 – liten linjeikon på porträtten som visar var den som inte är hemma är: på jobbet, i skolan, på kaféet …
   Den som sover hemma får en måne, annars har den som är hemma ingen ikon. Platserna i stan använder platsens egen ikon. Data först, sedan koden. */
'use strict';

// awayKind → ikon i ikondata.js (stad räknas ut från platsen)
const VAR_IKON = {
  work: 'jobb', school: 'skola', forskola: 'leksaker', promenad: 'gaende', vagn: 'gaende', jogga: 'gaende',
  grannfest: 'fest', lakare: 'sjukhus', akuten: 'sjukhus', resa: 'resa', dejt: 'hjarta', besok: 'hus', radgivning: 'handslag', extrajobb: 'jobb'
};
function varIkon(s) {
  if (s.state !== 'away') return asleep(s) ? 'mane' : '';
  if (s.awayKind !== 'stad') return VAR_IKON[s.awayKind] || 'gaende';
  const V = s.trip || {}; if (V.leaving) return 'hem';
  return ['hus', 'eget'].includes(placeKey(V.p)) || V.gvVisit ? 'hus' : ikonFor(placeIcon(V.p)) || (String(V.p).startsWith('butik') ? 'kundvagn' : 'staden');
}
function varSatt(b, namn, titel) {
  if (b.title !== titel) b.title = titel;
  if ((b.dataset.var || '') === namn) return;
  b.dataset.var = namn; let e = b.querySelector('.pvar');
  if (!namn) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('span'); e.className = 'pvar'; b.appendChild(e); }
  e.innerHTML = ikonSvg(namn);
}
{
  const _sb = simsBar;
  simsBar = function () {
    _sb.apply(this, arguments);
    for (const b of document.querySelectorAll('#simbar .pbtn')) {
      const s = b.dataset.id && simById(+b.dataset.id), p = b.dataset.pet && petById(+b.dataset.pet);
      if (s) varSatt(b, varIkon(s), s.state === 'away' ? `${s.name} – ${s.trip && s.trip.leaving ? 'på väg hem' : awayText(s)}` : asleep(s) ? `${s.name} – sover` : s.name);
      else if (p) { const ute = p.state === 'away', sover = !ute && p.anim === 'sleep'; varSatt(b, ute ? 'gaende' : sover ? 'mane' : '', p.name + (ute ? ' – ute' : sover ? ' – sover' : '')); }
    }
  };
}
