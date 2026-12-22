// Liv_Sim 2 – glasgränssnittet: toppbaren (porträtt, namn, kompakt tidschip).
// Rör bara utseendet. hud() sköter fortfarande pengar, hastighet och varningar; här skrivs namnet och klockan om
// i kompakt form efteråt, och porträttet av den valda personen ritas när någon annan väljs.
(function () {
  const WD3 = ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'];
  const WXI = { sol: '☀️', moln: '⛅', regn: '🌧️', sno: '🌨️' };
  // väderikonen: linjeikon, och måne i stället för sol när solen har gått ned
  function wxIc() {
    const h = hourOf(), dl = typeof daylight === 'function' ? daylight() : { rise: 6, set: 21 }, natt = h < dl.rise - .25 || h > dl.set + .25;
    const e = G.weather === 'sol' ? (natt ? '🌙' : '☀️') : G.weather === 'moln' ? (natt ? null : '⛅') : WXI[G.weather];
    const namn = e ? (typeof ikonFor === 'function' && ikonFor(e)) : 'molnmane';
    return namn && typeof ikonSvg === 'function' && IKON[namn] ? ikonSvg(namn, 'ikn wx') : (e || '☁️');
  }
  const _hud = hud;
  hud = function () {
    _hud.apply(this, arguments);
    try { glasTop(); } catch (e) { console.warn(e); }
  };

  // väggknappen: linjeikon per vägghöjd (main.js skriver en emoji vid klick, den ersätts direkt här)
  const WALL_IC = {
    kap: '<path d="M4 20v-7h16v7z"/><path d="M4 13V7l4-3h8l4 3v6" stroke-dasharray="2 2.6"/>',
    upp: '<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M4 10h16M4 15h16M10 5v5M15 10v5M10 15v5"/>',
    ned: '<path d="M3 20h18"/><rect x="4" y="15" width="16" height="5" rx="1.2"/><path d="M4 11h16" stroke-dasharray="2 2.6" opacity=".55"/>',
    tak: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M15.5 6.2V4h2.2v3.9"/><path d="M10 20v-5h4v5"/>'
  };
  const WALL_N = { kap: 'genomskurna', upp: 'uppe', ned: 'nere', tak: 'tak på' };
  function glasWalls() {
    const b = $('#walls'), m = (typeof R !== 'undefined' && R.wallMode) || 'kap'; if (!b) return;
    if (b.dataset.w === m && b.querySelector('svg')) return;
    b.dataset.w = m; b.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${WALL_IC[m] || WALL_IC.kap}</svg>`;
    b.title = 'Väggar: ' + (WALL_N[m] || m) + ' (tryck för att byta)';
  }
  function glasTop() {
    glasWalls();
    const s = typeof selSim === 'function' ? selSim() : null;
    // porträtt + förnamn; familjenamnet står litet och i verktygstipset
    const nk = s ? s.id + '|' + s.stage + '|' + JSON.stringify(s.look) + '|' + s.name + '|' + G.name : G.name;
    const hn = $('#hname');
    // hud() skriver över namnet varje gång, så det skrivs alltid om; porträttet bara vid byte
    const hh2 = s ? `<span class="hn">${esc(s.name)}</span><small>${esc(G.name)}</small>` : `<span class="hn">Familjen ${esc(G.name)}</span>`;
    if (hn._g !== hh2) { hn._g = hh2; hn.innerHTML = hh2; hn.title = s ? `${s.name} ${s.sur || G.name} – familjen ${G.name}` : 'Familjen ' + G.name; }
    const hp = $('#hport'); if (hp.dataset.k !== nk) { hp.dataset.k = nk; hp.innerHTML = ''; if (s) hp.appendChild(portrait(s, 32)); }
    // kompakt tid: "08:00 · Lör d6 · ☀️", hela texten vid tryck
    const c = $('#clock'), hd = holidayOf(), sky = typeof skyTag === 'function' ? skyTag() : '';
    const wx = wxIc(), full = `${WEEKDAYS[weekday()]} ${dateStr()} · ${seasonOf()[2]} ${wx}${sky}${hd ? ' · ' + hd.e + ' ' + hd.n : ''}`;
    const short = `${WD3[weekday()]} d${dayOf() + 1} · ${wx}${hd ? ' ' + hd.e : ''}`;
    const ch = `<b>${clockStr()}</b><span class="cs">${short}</span><span class="cf">${full}</span>`;
    if (c._g !== ch) { c._g = ch; c.innerHTML = ch; c.title = full + '\nTryck för hela texten, tryck igen för kalendern'; }
    fitMaybe();
  }

  // Första trycket visar hela tiden, andra öppnar kalendern (stats.js lyssnar på samma klick).
  let t = 0;
  const c = document.getElementById('clock');
  if (c) c.addEventListener('click', e => {
    if (c.classList.contains('full')) { c.classList.remove('full'); clearTimeout(t); return; }
    c.classList.add('full'); e.stopImmediatePropagation();
    clearTimeout(t); t = setTimeout(() => c.classList.remove('full'), 5000);
  }, true);

  // ---- toppbaren anpassar sig: alltid 2 rader stående och 1 rad liggande ----------------------------------
  // Får inte allt plats krymps baren stegvis: snabbspolningen blir bara ⚡, tätare avstånd, namnet bort,
  // zoomen bort (nyp med två fingrar), mindre knappar, bara klockslaget, väggknappen bort (finns i menyn).
  const FIT = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'];
  const portraitQ = matchMedia('(orientation: portrait) and (max-width: 760px)');
  function hudRows(h) {
    const ys = [];
    h.querySelectorAll('#hport,#hname,#money,#warn,#clock,#speed,#ff,.hr').forEach(el => {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return; ys.push(r.top + r.height / 2);
    });
    ys.sort((a, b) => a - b); let n = 0, last = -1e9;
    for (const y of ys) { if (y - last > 12) n++; last = y; }
    return n;
  }
  function fitHud() {
    const h = document.getElementById('hud'); if (!h) return;
    h.classList.remove(...FIT);
    if (!document.body.classList.contains('ui-focus')) {
      const want = portraitQ.matches ? 2 : 1;
      // för många rader, eller något som klipps (karaktärsdelen krymper hellre än bryter rad)
      const bad = () => { if (hudRows(h) > want) return true; const hl = h.querySelector('.hl'); if (hl && hl.scrollWidth > hl.clientWidth + 1) return true; return [...h.querySelectorAll('button,#clock,#ff')].some(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 0.5; }); };
      for (let i = 0; i < FIT.length && bad(); i++) h.classList.add(FIT[i]);
    }
    const b = Math.round(h.getBoundingClientRect().bottom);
    if (fitHud.b !== b) { fitHud.b = b; document.documentElement.style.setProperty('--hudb', b + 'px'); if (typeof placeTbar === 'function') try { placeTbar(); } catch (e) { tyst(e); } }
  }
  window.fitHud = fitHud;
  function fitKey() {
    const ff = $('#ff'), w = $('#warn'), m = $('#money'), n = $('#hname'), cs = $('#clock .cs');
    return [innerWidth, innerHeight, ff && ff.hidden, w && w.innerHTML.length, m && m.textContent.length, n && n.textContent.length, cs && cs.textContent.length, document.body.className].join('|');
  }
  let fitK = '';
  function fitMaybe() { const k = fitKey(); if (k !== fitK) { fitK = k; fitHud(); } }
  addEventListener('resize', () => { fitK = ''; setTimeout(fitMaybe, 60); });
  addEventListener('orientationchange', () => { fitK = ''; setTimeout(fitMaybe, 250); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fitK = ''; fitMaybe(); });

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

  // ---- dölja och visa (steg 4): varje grupp kan döljas, plus fokusläge med ögat -----------------------------
  const UIV_KEY = 'livsim2-uivis';
  const UIV = [ // id, namn, ikon, element som döljs
    ['tid', 'Tid och väder', '🕗', ['#clock']],
    ['peng', 'Pengar', '💰', ['#money']],
    ['fart', 'Hastighet', '⏩', ['#speed', '#ff']],
    ['zoom', 'Zoom', '🔍', ['#zseg']],
    ['port', 'Porträttraden', '👪', ['#simbar']],
    ['pnl', 'Karaktärspanel', '🪪', ['#panel']],
    ['ko', 'Handlingskö', '📋', ['#queue']],
    ['tank', 'Tankebubblor', '💭', []],
  ];
  // i fokusläget göms allt utom ögat och telefonen
  const FOCUS_SEL = ['#hud .hl', '#hud .hc', '#hud .hseg', '#walls', '#menub', '#simbar', '#panel', '#catalog', '#tbar', '#warn'];
  let V = { hide: {}, focus: false };
  try { V = Object.assign(V, JSON.parse(localStorage.getItem(UIV_KEY) || '{}')); V.hide = V.hide || {}; } catch (e) { }
  const saveV = () => { try { localStorage.setItem(UIV_KEY, JSON.stringify(V)); } catch (e) { } };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // tona ut (150–200 ms) och ta sedan bort ur flödet, så att toppbaren drar ihop sig
  function fade(el, hide) {
    if (!el) return;
    clearTimeout(el._gT);
    if (hide) {
      if (el.classList.contains('g-off')) return;
      el.classList.add('g-fade');
      el._gT = setTimeout(() => el.classList.add('g-off'), reduce() ? 0 : 180);
    } else {
      if (!el.classList.contains('g-fade') && !el.classList.contains('g-off')) return;
      el.classList.remove('g-off'); void el.offsetWidth; el.classList.remove('g-fade');
    }
  }
  function applyV() {
    const hid = new Set();
    for (const [id, , , sels] of UIV) if (V.hide[id]) sels.forEach(x => hid.add(x));
    if (V.focus) FOCUS_SEL.forEach(x => hid.add(x));
    // ett element kan träffas av flera väljare (zoomen är också en .hseg): dölj om någon av dem säger dölj
    const st = new Map();
    for (const sel of new Set([...UIV.flatMap(u => u[3]), ...FOCUS_SEL])) document.querySelectorAll(sel).forEach(el => st.set(el, st.get(el) || hid.has(sel)));
    st.forEach((h, el) => fade(el, h));
    UI.noBub = !!(V.hide.tank || V.focus);
    document.body.classList.toggle('ui-focus', !!V.focus);
    const eb = document.getElementById('eyeb');
    if (eb) { eb.classList.toggle('on', !!V.focus); eb.title = V.focus ? 'Visa gränssnittet igen' : 'Fokusläge – dölj allt utom ögat och telefonen'; }
    try { glasPanelSize(); } catch (e) { tyst(e); }
    fitK = ''; setTimeout(() => { fitK = ''; fitMaybe(); }, 220);
  }
  window.uiVisSet = (id, hide) => { if (id === 'focus') V.focus = !!hide; else V.hide[id] = !!hide; saveV(); applyV(); };
  const eyeb = document.getElementById('eyeb');
  if (eyeb) eyeb.addEventListener('click', () => { uiVisSet('focus', !V.focus); if (typeof sfx === 'function') sfx('click'); if (V.focus) toast('Fokusläge: tryck på ögat för att visa allt igen', '👁️'); });
  // tangent: F växlar fokusläget (inte när man skriver i ett fält)
  addEventListener('keydown', e => {
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') && document.getElementById('modal').hidden) uiVisSet('focus', !V.focus);
  });
  // menyavsnittet "Visa i gränssnittet"
  const _mm = mainMenu;
  mainMenu = function () {
    _mm.apply(this, arguments);
    const h = [...document.querySelectorAll('.mbox h3')].find(x => x.textContent.trim() === 'Inställningar'); if (!h) return;
    h.insertAdjacentHTML('beforebegin', `<h3>👁️ Visa i gränssnittet</h3><div class="settings uivis">
      ${UIV.map(([id, n, e]) => `<div><span>${e} ${n}</span><button class="gsw ${V.hide[id] ? '' : 'on'}" data-uiv="${id}" role="switch" aria-checked="${!V.hide[id]}" aria-label="${n}"></button></div>`).join('')}
      <div><span>👁️ Fokusläge</span><button class="gsw ${V.focus ? 'on' : ''}" data-uiv="focus" role="switch" aria-checked="${!!V.focus}" aria-label="Fokusläge"></button></div>
      <p class="sub">Fokusläget döljer allt utom ögat uppe till höger och telefonen. Tangenten F växlar också.</p></div>`);
    document.querySelectorAll('[data-uiv]').forEach(b => b.onclick = () => {
      const id = b.dataset.uiv, show = !b.classList.contains('on');
      if (id === 'focus') uiVisSet('focus', show); else uiVisSet(id, !show);
      b.classList.toggle('on', show); b.setAttribute('aria-checked', show); if (typeof sfx === 'function') sfx('click');
    });
  };
  // hud() och panel() ritar om innehåll men behåller elementen; gömda element behåller sina klasser.
  // Kör en gång när allt har laddats (panelen kan skapas om) och vid lägesbyten.
  addEventListener('DOMContentLoaded', () => setTimeout(applyV, 0));
  const _sm = setMode;
  setMode = function () { _sm.apply(this, arguments); try { applyV(); } catch (e) { tyst(e); } };
  // katalogen glider upp (0,32 s); verktygsraden mättes mitt i rörelsen och hamnade för lågt – mät igen efteråt
  const cat = document.getElementById('catalog');
  if (cat) cat.addEventListener('animationend', () => { if (typeof placeTbar === 'function') placeTbar(); });
})();

// ---- svepbara rader: en tonad kant visar att det finns mer att svepa fram åt det hållet -----------------------------
const SVEP_SEL = '#bygg .bl-tools, #bygg .bm-cats, #bygg .bm-items, .ctabs, #catalog .citems, #ptabs, .lan-tabs';
function svepMark(el) { const m = el.scrollWidth - el.clientWidth; el.classList.toggle('svep-h', m > 2 && el.scrollLeft < m - 2); el.classList.toggle('svep-v', m > 2 && el.scrollLeft > 2); }
(function () {
  let raf = 0; const alla = () => { raf = 0; document.querySelectorAll(SVEP_SEL).forEach(svepMark); };
  const snart = () => { if (!raf) raf = requestAnimationFrame(alla); };
  addEventListener('scroll', e => { const t = e.target; if (t && t.matches && t.matches(SVEP_SEL)) svepMark(t); }, true);
  addEventListener('resize', snart);
  addEventListener('DOMContentLoaded', () => new MutationObserver(snart).observe(document.body, { childList: true, subtree: true }));
})();
