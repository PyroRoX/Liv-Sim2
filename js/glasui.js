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

  // ---- karaktärspanelen (steg 3): liten glasflik som fälls ut till hela panelen -------------------------
  const _panel = panel;
  panel = function () {
    _panel.apply(this, arguments);
    try { glasPanel(); } catch (e) { console.warn(e); }
  };
  function glasPanel() {
    const p = $('#panel'), q = $('#queue'); if (!p || !q) return;
    const n = q.querySelectorAll('.qi').length;
    q.dataset.more = n > 1 ? '+' + (n - 1) : '';
    q.classList.toggle('none', !n);
    glasPanelSize();
  }
  // telefonen och annat som ska ligga ovanför den utfällda panelen läser dess höjd
  function glasPanelSize() {
    const p = $('#panel'); if (!p) return;
    const open = p.classList.contains('open') && !p.hidden;
    document.body.classList.toggle('pnl-open', open);
    const h = open ? Math.round(p.getBoundingClientRect().height) : 0;
    if (glasPanelSize.h !== h) { glasPanelSize.h = h; document.documentElement.style.setProperty('--ph', h + 'px'); }
  }
  // tryck var som helst på fliken (utom porträttet, som väljer personen) fäller ut eller in panelen
  const pnl = document.getElementById('panel');
  if (pnl) pnl.addEventListener('click', e => {
    if (e.target.closest('#pport, button')) return;
    if (pnl.classList.contains('open') && !e.target.closest('#phead')) return;
    const t = document.getElementById('ptoggle'); if (t) t.click();
  });
  addEventListener('resize', () => setTimeout(glasPanelSize, 50));
})();
