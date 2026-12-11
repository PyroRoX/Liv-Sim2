// Liv_Sim 2 – telefonen: en riktig mobil som glider upp i stället för textrutan.
// Rör inte spellogiken. Den gamla telefonmenyn (phoneMenu i ui.js och alla filer som lägger till knappar i den)
// byggs fortfarande, men i en dold behållare; knapparna med sina klickfunktioner flyttas sedan in i telefonen.
const TEL = { open: false, set: { pause: false } };
try { Object.assign(TEL.set, JSON.parse(localStorage.getItem('livsim2-tel') || '{}')); } catch (e) { }
function telSave() { try { localStorage.setItem('livsim2-tel', JSON.stringify(TEL.set)); } catch (e) { } }

(function () {
  const _phoneMenu = phoneMenu; // hela kedjan av tillägg, eftersom den här filen laddas sist

  // ---- bygg telefonen en gång ----------------------------------------------------------------------------
  function telBuild() {
    if (document.getElementById('tel')) return;
    const bg = document.createElement('div'); bg.id = 'telbg'; bg.hidden = true; document.body.appendChild(bg);
    const el = document.createElement('section'); el.id = 'tel'; el.hidden = true; el.setAttribute('aria-label', 'Telefonen');
    el.innerHTML = `<div class="tel-scr">
      <div class="tel-sb"><b id="tel-t"></b><i class="tel-cam"></i><b id="tel-m"></b></div>
      <div class="tel-body" id="tel-body"></div>
      <div class="tel-bar" aria-hidden="true"></div>
    </div>`;
    document.body.appendChild(el);
    const src = document.createElement('div'); src.id = 'telsrc'; src.hidden = true; document.body.appendChild(src);
    bg.addEventListener('click', telClose);
    telSwipe(el);
  }

  // ---- den gamla menyn byggs dolt och knapparna plockas ut ------------------------------------------------
  function telHarvest() {
    const src = document.getElementById('telsrc'), mb = document.getElementById('mbox');
    if (document.getElementById('modal').hidden && mb) mb.innerHTML = ''; // inga gamla id:n som krockar
    const realModal = modal, wasPaused = UI.paused;
    modal = function (html) { src.innerHTML = html; };
    try { _phoneMenu(); } catch (e) { console.warn(e); }
    finally { modal = realModal; UI.paused = wasPaused; }
    const btns = [...src.querySelectorAll('.phone > button')];
    src.querySelectorAll('#ok').forEach(b => b.remove());
    return btns;
  }

  // ---- innehåll (steg 1: knapparna som kompakta listrader; apparna kommer i steg 2) ------------------------
  function telRender() {
    const body = document.getElementById('tel-body'); body.innerHTML = '';
    const list = document.createElement('div'); list.className = 'tel-list';
    for (const b of telHarvest()) {
      b.classList.add('tel-row');
      const f = b.onclick;
      b.onclick = e => {
        if (f) f.call(b, e);
        // öppnade knappen inget nytt fönster (t.ex. pizza, städhjälp) så lägger man på, som förut
        if (document.getElementById('modal').hidden) telClose();
      };
      list.appendChild(b);
    }
    body.appendChild(list);
    telStatus();
  }

  function telStatus() {
    if (!TEL.open) return;
    const t = document.getElementById('tel-t'), m = document.getElementById('tel-m');
    if (t) t.textContent = clockStr();
    if (m) m.textContent = kr(G.money);
  }

  // ---- öppna och stänga ---------------------------------------------------------------------------------
  function telOpen() {
    if (!G) return;
    telBuild(); hideMenu();
    const el = document.getElementById('tel'), bg = document.getElementById('telbg');
    TEL.open = true; telRender();
    el.hidden = false; bg.hidden = false; el.classList.remove('out');
    void el.offsetWidth; el.classList.add('in');
    document.body.classList.add('tel-open');
    const pb = document.querySelector('#modes [data-m="phone"]'); if (pb) pb.classList.add('on');
    if (TEL.set.pause) UI.paused = true;
    sfx('pop');
  }
  function telClose() {
    if (!TEL.open) return;
    const el = document.getElementById('tel'), bg = document.getElementById('telbg');
    TEL.open = false;
    el.classList.remove('in'); el.classList.add('out'); bg.hidden = true;
    document.body.classList.remove('tel-open');
    const pb = document.querySelector('#modes [data-m="phone"]'); if (pb) pb.classList.remove('on');
    if (TEL.set.pause && document.getElementById('modal').hidden) UI.paused = false;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => { if (!TEL.open) { el.hidden = true; el.classList.remove('out'); } }, reduce ? 0 : 230);
  }
  function telToggle() { if (TEL.open) telClose(); else telOpen(); }
  window.telOpen = telOpen; window.telClose = telClose; window.telToggle = telToggle;

  // svep nedåt på telefonen stänger den (inte när en lista är bortskrollad)
  function telSwipe(el) {
    let y0 = null, x0 = 0, dy = 0;
    el.addEventListener('pointerdown', e => {
      const sc = e.target.closest('.tel-body');
      if (sc && sc.scrollTop > 0) { y0 = null; return; }
      y0 = e.clientY; x0 = e.clientX; dy = 0;
    });
    el.addEventListener('pointermove', e => {
      if (y0 == null) return; dy = e.clientY - y0;
      if (dy > 8 && Math.abs(dy) > Math.abs(e.clientX - x0)) { el.style.transform = `translateY(${Math.min(dy, 260)}px)`; el.style.transition = 'none'; }
    });
    const end = () => {
      if (y0 == null) return; y0 = null; el.style.transition = ''; el.style.transform = '';
      if (dy > 90) telClose();
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  // phoneMenu() (t.ex. "Tillbaka" i nyheterna) öppnar telefonen
  phoneMenu = function () { if (!document.getElementById('modal').hidden) closeModal(); telOpen(); };

  // en stängd ruta som öppnades från telefonen lämnar telefonen kvar; pausinställningen gäller igen
  const _cm = closeModal;
  closeModal = function () { _cm.apply(this, arguments); if (TEL.open && TEL.set.pause) UI.paused = true; };

  // statusraden följer klockan och pengarna
  const _hud = hud;
  hud = function () { _hud.apply(this, arguments); if (TEL.open) telStatus(); };

  // telefonknappen växlar, Escape stänger
  addEventListener('DOMContentLoaded', () => {
    const pb = document.querySelector('#modes [data-m="phone"]');
    if (pb) pb.onclick = () => { telToggle(); };
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && TEL.open && document.getElementById('modal').hidden) { telClose(); e.stopPropagation(); } }, true);

  // läget byts (Inreda, ny familj …): lägg på
  const _sm = setMode;
  setMode = function () { telClose(); return _sm.apply(this, arguments); };

  // inställningen "Pausa spelet när telefonen är öppen"
  const _mm = mainMenu;
  mainMenu = function () {
    _mm.apply(this, arguments);
    const at = document.getElementById('s-upd'); if (!at) return;
    at.parentElement.insertAdjacentHTML('beforebegin', `<div><span>Pausa spelet när telefonen är öppen</span><button id="s-telp" class="tog ${TEL.set.pause ? 'on' : ''}">${TEL.set.pause ? 'På' : 'Av'}</button></div>`);
    document.getElementById('s-telp').onclick = () => { TEL.set.pause = !TEL.set.pause; telSave(); mainMenu(); };
  };
})();
