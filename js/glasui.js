// Liv_Sim 2 – glasgränssnittet: toppbaren (porträtt, namn, kompakt tidschip).
// Rör bara utseendet. hud() sköter fortfarande pengar, hastighet och varningar; här skrivs namnet och klockan om
// i kompakt form efteråt, och porträttet av den valda personen ritas när någon annan väljs.
(function () {
  const WD3 = ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'];
  const WXI = { sol: '☀️', moln: '⛅', regn: '🌧️', sno: '🌨️' };
  const _hud = hud;
  hud = function () {
    _hud.apply(this, arguments);
    try { glasTop(); } catch (e) { console.warn(e); }
  };

  function glasTop() {
    const s = typeof selSim === 'function' ? selSim() : null;
    // porträtt + förnamn; familjenamnet står litet och i verktygstipset
    const nk = s ? s.id + '|' + s.stage + '|' + JSON.stringify(s.look) + '|' + s.name + '|' + G.name : G.name;
    const hn = $('#hname');
    // hud() skriver över namnet varje gång, så det skrivs alltid om; porträttet bara vid byte
    hn.innerHTML = s ? `<span class="hn">${esc(s.name)}</span><small>${esc(G.name)}</small>` : `<span class="hn">Familjen ${esc(G.name)}</span>`;
    hn.title = s ? `${s.name} ${s.sur || G.name} – familjen ${G.name}` : 'Familjen ' + G.name;
    const hp = $('#hport'); if (hp.dataset.k !== nk) { hp.dataset.k = nk; hp.innerHTML = ''; if (s) hp.appendChild(portrait(s, 32)); }
    // kompakt tid: "08:00 · Lör d6 · ☀️", hela texten vid tryck
    const c = $('#clock'), hd = holidayOf(), sky = typeof skyTag === 'function' ? skyTag() : '';
    const full = `${WEEKDAYS[weekday()]} · dag ${dayOf() + 1} · ${seasonOf()[2]} ${WXI[G.weather] || ''}${sky}${hd ? ' · ' + hd.e + ' ' + hd.n : ''}`;
    const short = `${WD3[weekday()]} d${dayOf() + 1} · ${WXI[G.weather] || ''}${hd ? ' ' + hd.e : ''}`;
    c.innerHTML = `<b>${clockStr()}</b><span class="cs">${short}</span><span class="cf">${full}</span>`;
    c.title = full + '\nTryck för hela texten, tryck igen för kalendern';
  }

  // Första trycket visar hela tiden, andra öppnar kalendern (stats.js lyssnar på samma klick).
  let t = 0;
  const c = document.getElementById('clock');
  if (c) c.addEventListener('click', e => {
    if (c.classList.contains('full')) { c.classList.remove('full'); clearTimeout(t); return; }
    c.classList.add('full'); e.stopImmediatePropagation();
    clearTimeout(t); t = setTimeout(() => c.classList.remove('full'), 5000);
  }, true);
})();
