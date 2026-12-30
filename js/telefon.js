// Liv_Sim 2 – telefonen: en riktig mobil med hemskärm och appar i stället för textrutan.
// Rör inte spellogiken. Den gamla telefonmenyn (phoneMenu i ui.js och alla filer som lägger till knappar i den)
// byggs fortfarande, men i en dold behållare; knapparna med sina klickfunktioner flyttas sedan in i apparna.
const TEL = { open: false, app: null, page: 0, edit: false, set: { pause: false } };
try { Object.assign(TEL.set, JSON.parse(localStorage.getItem('livsim2-tel') || '{}')); } catch (e) { }
function telSave() { try { localStorage.setItem('livsim2-tel', JSON.stringify(TEL.set)); } catch (e) { } }

// ---- appregistret ----------------------------------------------------------------------------------------
// id, namn, färg, ikon (SVG-linjer på 24×24), rows = knappar från den gamla menyn (id), open = egen funktion,
// extra = egna rader, badge = notisräknare (steg 4). Nya appar läggs bara till här.
const TEL_IC = {
  samtal: '<path d="M5 4h3.2l1.6 4-2 1.3a11 11 0 0 0 5 5l1.3-2 4 1.6V17a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  sms: '<path d="M4 5h16v11H9l-5 4z"/>',
  karta: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  jobb: '<rect x="3.5" y="7" width="17" height="12" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12h17"/>',
  kontakter: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M15.5 6a3 3 0 0 1 0 5.6M17.5 14.2A5.5 5.5 0 0 1 20.5 19"/>',
  bank: '<path d="M3 9.5L12 4l9 5.5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/>',
  butik: '<path d="M5 8h14l-1.2 11.5H6.2z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/>',
  mat: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M16.5 21V3c-2 1.2-3 3.8-3 7h3"/>',
  kalender: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  nyheter: '<path d="M5 5h11v14H6a2 2 0 0 1-2-2V6"/><path d="M16 9h3v8a2 2 0 0 1-2 2"/><path d="M8 9h5M8 12.5h5M8 16h3"/>',
  service: '<path d="M14.5 6.5a4 4 0 0 0-5.3 5L4 16.7 7.3 20l5.2-5.2a4 4 0 0 0 5-5.3l-2.3 2.3-2.4-.6-.6-2.4z"/>',
  husdjur: '<circle cx="7" cy="10" r="1.8"/><circle cx="10.5" cy="6.5" r="1.8"/><circle cx="14.5" cy="6.5" r="1.8"/><circle cx="18" cy="10" r="1.8"/><path d="M12.5 12c-3 0-5.5 3.4-5.5 5.4 0 1.6 1.6 2.3 3 1.8 1.6-.6 3.4-.6 5 0 1.4.5 3-.2 3-1.8 0-2-2.5-5.4-5.5-5.4z"/>',
  installningar: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  ovrigt: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  mobler: '<path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4H3z"/>'
};
const TEL_APPS = [
  { id: 'samtal', n: 'Samtal', c: '#34b36a', top: [{ id: 'ph-kont', ic: 'kontakter', n: 'Kontakter', sub: 'Familj, vänner och bekanta', fn: () => telContacts() }], rows: ['ph-new', 'ph-party'] },
  { id: 'sms', n: 'Meddelanden', c: '#3b82f6', rows: ['ph-sms'] },
  { id: 'karta', n: 'Karta', c: '#14a3a3', rows: ['ph-city', 'ph-trip'] },
  { id: 'jobb', n: 'Jobb', c: '#8b5e34', top: [{ id: 'ph-skip', ic: 'jobb', n: 'Skippa jobbet idag', sub: 'Ledig dag utan lön, men det kan märkas', when: () => typeof canSkipWork === 'function' && canSkipWork(selSim()), fn: () => skipWorkModal(selSim()) }], rows: ['ph-job'] },
  { id: 'bank', n: 'Bank', c: '#2f8f5b', rows: ['ph-bank', 'ph-bill', 'ph-scratch'] },
  { id: 'butik', n: 'Butik', c: '#f08a24', rows: ['ph-shop', 'ph-car'], extra: [{ id: 'ph-mobler', ic: 'mobler', n: 'Möbler', sub: 'Öppnar Inreda', fn: () => { telClose(); setMode('buy'); } }] },
  { id: 'mat', n: 'Mat', c: '#e5484d', rows: ['ph-pizza'] },
  { id: 'kalender', n: 'Kalender', c: '#6b6ff0', open: () => calModal() },
  { id: 'nyheter', n: 'Nyheter', c: '#5a55c9', rows: ['ph-news', 'ph-hood', 'ph-lb', 'ph-rep', 'ph-arch'], top: [{ id: 'ph-hand', ic: 'nyheter', n: 'Senaste händelserna', sub: 'Allt som hänt hemma, även småsaker', fn: () => notisVisa() }] },
  { id: 'service', n: 'Hemservice', c: '#5b7a99', rows: ['ph-clean', 'ph-bv', 'ph-bbo', 'ph-fsk', 'ph-lax', 'ph-kock', 'ph-hund', 'ph-trad', 'ph-las', 'ph-larm', 'ph-vakt', 'ph-frisor', 'ph-massor', 'ph-svc', 'ph-fix', 'ph-gq', 'ph-tree'] },
  { id: 'husdjur', n: 'Husdjur', c: '#b07a4a', rows: ['ph-pet'] },
  { id: 'installningar', n: 'Inställningar', c: '#6b7280', open: () => mainMenu() },
];
const TEL_DOCK0 = ['samtal', 'sms', 'karta', 'jobb'];
const TEL_PER_PAGE = 20, TEL_MAX_PAGES = 4;
// röda notisbrickor: bara siffror som spelet redan räknar ut (rad-id → antal)
const TEL_ROWN = {
  'ph-news': () => nlUnread(),
  'ph-bill': () => (G.bills || []).length,
  'ph-gq': () => gqOpen().length,
  'ph-sms': () => { const s = selSim(); return s ? sxContacts(s).filter(c => c.r.lc != null && G.t - c.r.lc > 7 * 1440 && c.r.f >= 35 && c.o.role !== 'hh').length : 0; },
};
function telRowN(r) { try { return (G && TEL_ROWN[r] && TEL_ROWN[r]()) || 0; } catch (e) { return 0; } }
function telAppN(id) { const a = telApp(id); return a && a.rows ? a.rows.reduce((t, r) => t + telRowN(r), 0) : 0; }
function telApp(id) { return TEL_APPS.find(a => a.id === id) || (id === 'ovrigt' ? { id: 'ovrigt', n: 'Övrigt', c: '#7c8597', rows: [] } : null); }

(function () {
  const _phoneMenu = phoneMenu; // hela kedjan av tillägg, eftersom den här filen laddas sist
  let BTN = {}; // gamla menyns knappar efter id, byggs om varje gång telefonen öppnas

  // ---- hemskärmens ordning sparas (sidor + docka) ----------------------------------------------------------
  let L = null;
  function layLoad() {
    try { L = JSON.parse(localStorage.getItem('livsim2-telapps') || 'null'); } catch (e) { L = null; }
    if (!L || !Array.isArray(L.pages) || !Array.isArray(L.dock)) L = { pages: [[]], dock: TEL_DOCK0.slice() };
    layFix();
  }
  function laySave() { try { localStorage.setItem('livsim2-telapps', JSON.stringify(L)); } catch (e) { } }
  function layIds() { const ids = TEL_APPS.map(a => a.id); if (Object.keys(BTN).some(k => !TEL_APPS.some(a => (a.rows || []).includes(k)))) ids.push('ovrigt'); return ids; }
  function layFix() {
    const ids = layIds(), seen = new Set();
    const ok = id => ids.includes(id) && !seen.has(id) && (seen.add(id), true);
    L.dock = L.dock.filter(ok).slice(0, 4);
    L.pages = L.pages.map(p => p.filter(ok));
    for (const id of ids) if (!seen.has(id)) { seen.add(id); L.pages[L.pages.length - 1].push(id); }
    // för fulla sidor flyttar över till nästa
    for (let i = 0; i < L.pages.length; i++) if (L.pages[i].length > TEL_PER_PAGE) { (L.pages[i + 1] = L.pages[i + 1] || []).unshift(...L.pages[i].splice(TEL_PER_PAGE)); }
    if (!TEL.edit) L.pages = L.pages.filter((p, i) => i === 0 || p.length);
    if (!L.pages.length) L.pages = [[]];
    TEL.page = Math.min(TEL.page, L.pages.length - 1);
  }

  // ---- bygg telefonen en gång ------------------------------------------------------------------------------
  function telBuild() {
    if (document.getElementById('tel')) return;
    const bg = document.createElement('div'); bg.id = 'telbg'; bg.hidden = true; document.body.appendChild(bg);
    const el = document.createElement('section'); el.id = 'tel'; el.hidden = true; el.setAttribute('aria-label', 'Telefonen');
    el.innerHTML = `<div class="tel-scr">
      <div class="tel-sb"><b id="tel-t"></b><i class="tel-cam"></i><b id="tel-m"></b></div>
      <div class="tel-body" id="tel-body"></div>
      <div class="tel-view" id="tel-view" hidden><div class="tel-head"><button class="tel-back" aria-label="Tillbaka"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span class="tel-vi"></span><b></b></div></div>
      <div class="tel-bar" aria-hidden="true"></div>
    </div>`;
    document.body.appendChild(el);
    const src = document.createElement('div'); src.id = 'telsrc'; src.hidden = true; document.body.appendChild(src);
    bg.addEventListener('click', telClose);
    el.querySelector('.tel-view .tel-back').onclick = () => { sfx('click'); closeModal(); };
    telSwipe(el);
  }

  // ---- den gamla menyn byggs dolt och knapparna plockas ut ------------------------------------------------
  function telHarvest() {
    const src = document.getElementById('telsrc'), mb = document.getElementById('mbox');
    if (document.getElementById('modal').hidden && mb) mb.innerHTML = ''; // inga gamla id:n som krockar
    for (const k in BTN) BTN[k].remove(); // förra gångens knappar i appen, annars hittar $('#ph-…') dem i stället för de nya
    src.innerHTML = '';
    const realModal = modal, wasPaused = UI.paused;
    modal = function (html) { src.innerHTML = html; };
    try { _phoneMenu(); } catch (e) { console.warn(e); }
    finally { modal = realModal; UI.paused = wasPaused; }
    BTN = {};
    for (const b of src.querySelectorAll('.phone > button')) if (b.id) BTN[b.id] = b;
  }
  function telRow(b) {
    b.classList.add('tel-row');
    const f = b.onclick;
    b.onclick = e => {
      TEL.via = TEL.app;
      try { if (f) f.call(b, e); } finally { TEL.via = null; }
      // öppnade knappen inget nytt fönster (t.ex. pizza, städhjälp) så lägger man på, som förut
      if (document.getElementById('modal').hidden) telClose();
    };
    return b;
  }
  const icon = (a, size) => `<i class="tel-ic" style="--c:${a.c}${size ? ';--s:' + size + 'px' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true">${TEL_IC[a.id] || TEL_IC.ovrigt}</svg></i>`;

  // ---- hemskärmen --------------------------------------------------------------------------------------------
  function telHome() {
    TEL.app = null; layFix();
    const body = document.getElementById('tel-body');
    body.className = 'tel-body home' + (TEL.edit ? ' edit' : '');
    const appBtn = (id, dock) => { const a = telApp(id); return a ? `<button class="tel-app${D && D.id === id ? ' ghost' : ''}" data-app="${id}" aria-label="${esc(a.n)}">${icon(a)}${dock ? '' : `<span>${esc(a.n)}</span>`}</button>` : ''; };
    body.innerHTML = `${TEL.edit ? '<div class="tel-edit"><span>Dra apparna dit du vill</span><button class="tel-done">Klar</button></div>' : ''}
      <div class="tel-pager"><div class="tel-pages" style="--p:${TEL.page}">${L.pages.map((p, i) => `<div class="tel-grid" data-page="${i}">${p.map(id => appBtn(id)).join('')}</div>`).join('')}</div></div>
      <div class="tel-dots">${L.pages.length > 1 ? L.pages.map((_, i) => `<i class="${i === TEL.page ? 'on' : ''}"></i>`).join('') : ''}</div>
      <div class="tel-dock">${L.dock.map(id => appBtn(id, true)).join('')}</div>`;
    const done = body.querySelector('.tel-done'); if (done) done.onclick = () => { TEL.edit = false; telHome(); };
    telBadges();
  }
  const bTxt = n => n > 99 ? '99+' : String(n);
  function setBadge(el, n, cls) {
    let d = el.querySelector(':scope > .' + cls);
    if (!n) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('b'); d.className = cls; el.appendChild(d); }
    if (d.textContent !== bTxt(n)) d.textContent = bTxt(n);
  }
  function telBadges() {
    if (!TEL.open) return;
    for (const b of document.querySelectorAll('#tel .tel-app[data-app]')) {
      const ic = b.querySelector('.tel-ic'); if (ic) setBadge(ic, TEL.edit ? 0 : telAppN(b.dataset.app), 'tel-badge');
    }
    for (const r of document.querySelectorAll('#tel .tel-list > .tel-row[id]')) if (r.id !== 'ph-news') setBadge(r, telRowN(r.id), 'tel-rbadge');
  }

  // ---- inne i en app -------------------------------------------------------------------------------------------
  function telOpenApp(id, from) {
    const a = telApp(id); if (!a) return;
    if (a.open) { TEL.via = id; try { a.open(); } finally { TEL.via = null; } return; } // Kalender och Inställningar visas i telefonen
    TEL.app = id;
    const body = document.getElementById('tel-body');
    body.className = 'tel-body app';
    body.innerHTML = `<div class="tel-head"><button class="tel-back" aria-label="Tillbaka"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>${icon(a, 30)}<b>${esc(a.n)}</b></div><div class="tel-list"></div>`;
    const list = body.querySelector('.tel-list');
    const rows = id === 'ovrigt' ? Object.keys(BTN).filter(k => !TEL_APPS.some(x => (x.rows || []).includes(k))) : (a.rows || []);
    const xRow = x => {
      if (x.when && !x.when()) return;
      const b = document.createElement('button'); b.id = x.id; b.className = 'tel-row';
      b.innerHTML = `<span><svg class="tel-mini" viewBox="0 0 24 24" aria-hidden="true">${TEL_IC[x.ic] || ''}</svg></span>${esc(x.n)}<small>${esc(x.sub || '')}</small>`;
      b.onclick = () => { TEL.via = id; try { x.fn(); } finally { TEL.via = null; } }; list.appendChild(b);
    };
    for (const x of a.top || []) xRow(x);
    for (const r of rows) if (BTN[r]) list.appendChild(telRow(BTN[r]));
    for (const x of a.extra || []) xRow(x);
    if (!list.children.length) list.innerHTML = '<p class="tel-empty">Inget här just nu.</p>';
    telBadges();
    body.querySelector('.tel-back').onclick = () => telHome();
    // kort zoom från ikonen
    if (from && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const r = from.getBoundingClientRect(), s = body.getBoundingClientRect();
      body.style.transformOrigin = `${r.left + r.width / 2 - s.left}px ${r.top + r.height / 2 - s.top}px`;
      body.classList.add('zoom'); setTimeout(() => body.classList.remove('zoom'), 170);
    }
  }

  // ---- flytta appar (håll inne, dra) och byta sida (svep) ------------------------------------------------------
  let D = null; // pågående drag
  function hitTarget(x, y) {
    const body = document.getElementById('tel-body');
    const dock = body.querySelector('.tel-dock').getBoundingClientRect();
    if (y >= dock.top - 6) {
      const n = L.dock.length + (L.dock.includes(D.id) ? 0 : 1), w = dock.width / Math.max(1, n);
      return { where: 'dock', i: Math.max(0, Math.min(n - 1, Math.floor((x - dock.left) / w))) };
    }
    const g = body.querySelector(`.tel-grid[data-page="${TEL.page}"]`).getBoundingClientRect();
    const col = Math.max(0, Math.min(3, Math.floor((x - g.left) / (g.width / 4))));
    const gEl = body.querySelector(`.tel-grid[data-page="${TEL.page}"]`), rh = parseFloat(getComputedStyle(gEl).gridAutoRows) || 86;
    const row = Math.max(0, Math.floor((y - g.top - 6 + gEl.scrollTop) / rh));
    return { where: 'page', p: TEL.page, i: row * 4 + col };
  }
  function moveTo(t) {
    const id = D.id;
    const fromDock = L.dock.indexOf(id), fromPage = L.pages.findIndex(p => p.includes(id));
    const fromIdx = fromDock >= 0 ? fromDock : L.pages[fromPage].indexOf(id);
    if (t.where === 'dock') {
      if (fromDock >= 0) { L.dock.splice(fromDock, 1); L.dock.splice(t.i, 0, id); return; }
      L.pages[fromPage].splice(fromIdx, 1);
      if (L.dock.length >= 4) { const out = L.dock.splice(Math.min(t.i, 3), 1, id)[0]; L.pages[fromPage].splice(fromIdx, 0, out); }
      else L.dock.splice(t.i, 0, id);
    } else {
      const P = L.pages[t.p];
      if (fromDock >= 0) L.dock.splice(fromDock, 1); else L.pages[fromPage].splice(fromIdx, 1);
      P.splice(Math.min(t.i, P.length), 0, id);
      if (P.length > TEL_PER_PAGE) (L.pages[t.p + 1] = L.pages[t.p + 1] || []).unshift(P.pop());
    }
  }
  function startDrag(btn, x, y) {
    const id = btn.dataset.app, r = btn.querySelector('.tel-ic').getBoundingClientRect();
    if (!TEL.edit) { TEL.edit = true; }
    D = { id, ox: x - r.left, oy: y - r.top, key: '', edgeT: 0 };
    const cl = document.createElement('div'); cl.className = 'tel-drag'; cl.innerHTML = icon(telApp(id));
    document.body.appendChild(cl); D.cl = cl;
    if (L.pages.length < TEL_MAX_PAGES && L.pages[L.pages.length - 1].length) L.pages.push([]); // tom sida att dra till
    telHome(); dragMove(x, y);
    try { navigator.vibrate && GFX && GFX.haptic && navigator.vibrate(12); } catch (e) { }
  }
  function dragMove(x, y) {
    D.cl.style.transform = `translate(${x - D.ox}px,${y - D.oy}px) scale(1.12)`;
    const ph = document.getElementById('tel').getBoundingClientRect();
    // nära kanten en stund: byt sida
    const edge = x < ph.left + 22 ? -1 : x > ph.right - 22 ? 1 : 0;
    if (edge) {
      if (!D.edgeT) D.edgeT = setTimeout(() => {
        D.edgeT = 0; const np = TEL.page + edge;
        if (np >= 0 && np < L.pages.length) { TEL.page = np; D.key = ''; telHome(); }
      }, 550);
    } else if (D.edgeT) { clearTimeout(D.edgeT); D.edgeT = 0; }
    const t = hitTarget(x, y), k = t.where + (t.p ?? '') + ':' + t.i;
    if (k !== D.key) { D.key = k; moveTo(t); telHome(); }
  }
  function endDrag() {
    if (!D) return; clearTimeout(D.edgeT); D.cl.remove(); D = null;
    L.pages = L.pages.filter((p, i) => i === 0 || p.length); TEL.page = Math.min(TEL.page, L.pages.length - 1);
    laySave(); telHome();
  }
  function telPointer(body) {
    let st = null; // tryck som ännu inte blivit drag eller svep
    body.addEventListener('pointerdown', e => {
      if (!body.classList.contains('home')) return;
      const btn = e.target.closest('.tel-app');
      st = { x: e.clientX, y: e.clientY, btn, moved: false, swipe: false, t: 0 };
      if (btn) st.t = setTimeout(() => { if (st && !st.moved) { st.drag = true; startDrag(btn, st.x, st.y); } }, 420);
    });
    addEventListener('pointermove', e => {
      if (D) { e.preventDefault(); dragMove(e.clientX, e.clientY); return; }
      if (!st) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (Math.hypot(dx, dy) > 8) {
        st.moved = true; clearTimeout(st.t);
        if (TEL.edit && st.btn && !st.swipe) { startDrag(st.btn, e.clientX, e.clientY); st.drag = true; return; }
        if (Math.abs(dx) > Math.abs(dy)) { st.swipe = true; const pg = body.querySelector('.tel-pages'); if (pg) { pg.style.transition = 'none'; pg.style.setProperty('--dx', dx + 'px'); } }
      }
    }, { passive: false });
    const up = e => {
      if (D) { endDrag(); st = null; return; }
      if (!st) return; clearTimeout(st.t);
      const s = st; st = null;
      const pg = body.querySelector('.tel-pages');
      if (s.swipe && pg) {
        const dx = e.clientX - s.x; pg.style.transition = ''; pg.style.setProperty('--dx', '0px');
        if (Math.abs(dx) > 50) { const np = TEL.page + (dx < 0 ? 1 : -1); if (np >= 0 && np < L.pages.length) { TEL.page = np; telHome(); } }
        return;
      }
      if (s.moved || s.drag) return;
      if (s.btn && !TEL.edit) { sfx('click'); telOpenApp(s.btn.dataset.app, s.btn); return; }
      if (!s.btn && TEL.edit) { TEL.edit = false; telHome(); } // tryck på tom yta avslutar flyttläget
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    body.addEventListener('contextmenu', e => e.preventDefault());
  }

  // låg telefon (liggande mobil): mindre ikoner och rader
  function telFit() {
    const el = document.getElementById('tel'); if (!el || el.hidden) return;
    const h = el.clientHeight;
    el.classList.toggle('cmp', h < 500); el.classList.toggle('mini', h < 380);
  }
  addEventListener('resize', () => { if (TEL.open) requestAnimationFrame(telFit); });
  function telStatus() {
    if (!TEL.open) return;
    const t = document.getElementById('tel-t'), m = document.getElementById('tel-m');
    if (t) t.textContent = clockStr();
    if (m) m.textContent = kr(G.money);
  }

  // ---- öppna och stänga ---------------------------------------------------------------------------------
  function telOpen(app) {
    if (!G) return;
    const first = !document.getElementById('tel');
    telBuild(); hideMenu();
    if (first) telPointer(document.getElementById('tel-body'));
    const el = document.getElementById('tel'), bg = document.getElementById('telbg');
    const wasOpen = TEL.open;
    TEL.open = true; telHarvest(); if (!L) layLoad();
    if (wasOpen && TEL.app) telOpenApp(TEL.app); else if (app) telOpenApp(app); else telHome();
    telStatus();
    if (wasOpen) return;
    el.hidden = false; bg.hidden = false; el.classList.remove('out'); telFit();
    void el.offsetWidth; el.classList.add('in');
    document.body.classList.add('tel-open');
    const pb = document.querySelector('#modes [data-m="phone"]'); if (pb) pb.classList.add('on');
    if (TEL.set.pause) UI.paused = true;
    sfx('pop');
  }
  function telClose() {
    if (!TEL.open) return;
    const el = document.getElementById('tel'), bg = document.getElementById('telbg');
    if (telViewOn()) { telRelease(); _cm(); }
    TEL.open = false; TEL.edit = false; if (D) endDrag();
    el.classList.remove('in'); el.classList.add('out'); bg.hidden = true;
    document.body.classList.remove('tel-open');
    const pb = document.querySelector('#modes [data-m="phone"]'); if (pb) pb.classList.remove('on');
    if (TEL.set.pause && document.getElementById('modal').hidden) UI.paused = false;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => { if (!TEL.open) { el.hidden = true; el.classList.remove('out'); TEL.app = null; } }, reduce ? 0 : 230);
  }
  function telToggle() { if (TEL.open) telClose(); else telOpen(); }
  window.telOpen = telOpen; window.telClose = telClose; window.telToggle = telToggle;

  // svep nedåt på telefonen stänger den (inte när en lista är bortskrollad eller när en app dras)
  function telSwipe(el) {
    let y0 = null, x0 = 0, dy = 0;
    el.addEventListener('pointerdown', e => {
      const sc = e.target.closest('.tel-body, .mbox');
      if ((sc && sc.scrollTop > 0) || TEL.edit) { y0 = null; return; }
      y0 = e.clientY; x0 = e.clientX; dy = 0;
    });
    el.addEventListener('pointermove', e => {
      if (y0 == null || D) { if (D && y0 != null) { y0 = null; el.style.transform = ''; } return; }
      dy = e.clientY - y0;
      if (dy > 8 && Math.abs(dy) > Math.abs(e.clientX - x0)) { el.style.transform = `translateY(${Math.min(dy, 260)}px)`; el.style.transition = 'none'; }
    });
    const end = () => {
      if (y0 == null) return; y0 = null; el.style.transition = ''; el.style.transform = '';
      if (dy > 90 && !D) telClose();
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  // phoneMenu() (t.ex. "Tillbaka" i nyheterna) öppnar telefonen
  phoneMenu = function () { if (!document.getElementById('modal').hidden) closeModal(); telOpen(); };

  // ---- fönster som öppnas från en app visas inne i telefonens skärm -------------------------------------------
  // Själva rutan (#mbox) flyttas in i telefonen. Allt annat i spelet hittar den som vanligt via sitt id,
  // och #modal räknas fortfarande som öppen, så ingen spellogik behöver ändras.
  function telViewOn() { const v = document.getElementById('tel-view'); return !!v && !v.hidden; }
  function telAdopt(appId) {
    const v = document.getElementById('tel-view'), mb = document.getElementById('mbox');
    if (!v || !mb) return;
    if (mb.parentElement !== v) v.appendChild(mb);
    if (!tintMO) tintMO = new MutationObserver(() => { tintMO.disconnect(); try { telTint(); } finally { tintMO.observe(mb, { childList: true, subtree: true }); } });
    tintMO.disconnect(); tintMO.observe(mb, { childList: true, subtree: true });
    const a = telApp(appId);
    if (a) { v.querySelector('.tel-vi').innerHTML = icon(a, 30); v.querySelector('.tel-head b').textContent = a.n; }
    mb.scrollTop = 0;
    const wasOn = !v.hidden;
    v.hidden = false; document.body.classList.add('tel-modal'); telTint();
    if (!wasOn && !matchMedia('(prefers-reduced-motion: reduce)').matches) { v.classList.remove('zoom'); void v.offsetWidth; v.classList.add('zoom'); setTimeout(() => v.classList.remove('zoom'), 170); }
  }
  // ljusa kort och mörk text från de vanliga fönstren tonas om för den mörka skärmen
  function lum(c) { const m = String(c).match(/[\d.]+/g); if (!m) return -1; const [r, g, b, al = 1] = m.map(Number); return al < .4 ? -1 : (.3 * r + .59 * g + .11 * b) / 255; }
  function telTint() {
    const mb = document.getElementById('mbox'); if (!mb || !telViewOn()) return;
    for (const e of mb.querySelectorAll('*')) {
      if (e.closest('.sw, .rp, .prev, svg') || e.matches('canvas, img')) continue;
      const cs = getComputedStyle(e);
      if (cs.backgroundImage === 'none' && lum(cs.backgroundColor) > .8) e.classList.add('tel-lt');
      const l = lum(cs.color); if (l >= 0 && l < .32) e.classList.add('tel-dk');
    }
  }
  let tintMO = null;
  function telRelease() {
    const v = document.getElementById('tel-view'), mb = document.getElementById('mbox'), m = document.getElementById('modal');
    if (!v || v.hidden) return;
    if (tintMO) tintMO.disconnect();
    if (mb && m && mb.parentElement !== m) m.appendChild(mb);
    v.hidden = true; document.body.classList.remove('tel-modal');
  }
  const _modal = modal;
  modal = function () {
    const into = TEL.open && (TEL.via || telViewOn());
    const via = TEL.via || TEL.vApp;
    if (!into) telRelease();
    const r = _modal.apply(this, arguments);
    if (into) { TEL.vApp = via; telAdopt(via); }
    return r;
  };

  // en stängd ruta som öppnades från telefonen lämnar telefonen kvar (med uppdaterade texter)
  const _cm = closeModal;
  closeModal = function () {
    telRelease();
    _cm.apply(this, arguments);
    if (TEL.open) { if (TEL.set.pause) UI.paused = true; if (TEL.app && !D) setTimeout(() => { if (TEL.open && TEL.app && document.getElementById('modal').hidden) telOpen(); }, 0); }
  };

  // statusraden följer klockan och pengarna
  const _hud = hud;
  let badgeT = 0;
  hud = function () {
    _hud.apply(this, arguments); if (TEL.open) telStatus();
    const now = performance.now(); if (now - badgeT > 700) { badgeT = now; telBadges(); if (typeof nlBadge === 'function') nlBadge(); }
  };
  // telefonknappens bricka visar allt som väntar i telefonen (förut bara nyheterna)
  if (typeof nlBadge === 'function') nlBadge = function () {
    const b = document.querySelector('#modes button[data-m="phone"]'); if (!b || !G) return;
    const n = Object.keys(TEL_ROWN).reduce((t, r) => t + telRowN(r), 0);
    setBadge(b, n, 'nlbadge');
  };

  // telefonknappen växlar, Escape går tillbaka och stänger
  addEventListener('DOMContentLoaded', () => {
    const pb = document.querySelector('#modes [data-m="phone"]');
    if (pb) pb.onclick = () => { telToggle(); };
  });
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !TEL.open || !document.getElementById('modal').hidden) return;
    if (TEL.edit) { TEL.edit = false; telHome(); } else if (TEL.app) telHome(); else telClose();
    e.stopPropagation();
  }, true);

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

// ---- Kontakter (i Samtal-appen): alla man känner, sorterade i kategorier ------------------------------------
// Bara spelets befintliga handlingar: sms, ringa, bjuda hem och hälsa på (samma regler som i Grannskapet).
const TEL_KCAT = [
  ['karlek', '❤️', 'Kärlek'], ['familj', '👪', 'Familj'], ['basta', '⭐', 'Bästa vänner'], ['van', '😊', 'Vänner'],
  ['bekant', '👋', 'Bekanta'], ['ex', '💔', 'Ex'], ['oven', '⚡', 'Ovänner']
];
function telKCat(o, r) {
  if (r.st === 'gift' || r.st === 'forlovad' || r.st === 'partner') return 'karlek';
  if (r.st === 'familj' || o.role === 'hh') return 'familj';
  if (r.f <= -15) return 'oven';
  if (r.st === 'ex') return 'ex';
  if (r.f >= 70) return 'basta';
  if (r.f >= 35) return 'van';
  return 'bekant';
}
function telKList(s) {
  const out = [];
  for (const k in G.rels) {
    const ids = k.split('|'); if (!ids.includes(String(s.id))) continue;
    const r = G.rels[k]; if (!r.met && !r.st) continue;
    const o = sxP(+ids.find(x => x !== String(s.id)));
    if (!o || o.role === 'service' || o.stage === 'bebis') continue;
    out.push({ o, r, cat: telKCat(o, r) });
  }
  return out.sort((a, b) => (b.r.f || 0) - (a.r.f || 0));
}
function telContacts(pid) {
  const s = selSim(); if (!s) return;
  const pc = (el, o, size) => { if (el && o && typeof portrait === 'function') el.appendChild(portrait(o, size)); };
  const stg = o => STAGES[o.stage] ? ' · ' + STAGES[o.stage].n : '';
  if (pid == null) {
    const L = telKList(s);
    const secs = TEL_KCAT.map(([k, e, n]) => {
      const rows = L.filter(x => x.cat === k); if (!rows.length) return '';
      return `<h3 class="tk-h">${e} ${n} <small>${rows.length}</small></h3>` + rows.map(({ o, r }) => {
        const npc = !G.sims.some(x => x.id === o.id), here = npc ? (typeof atHouse === 'function' && atHouse(o)) : o.state === 'here';
        return `<button class="tk-row" data-k="${o.id}"><span class="tk-p" data-pid="${o.id}"></span><span class="tk-t"><b>${esc(o.name)} ${esc(o.sur || '')}</b><small>${relLabel(r)}${stg(o)}${here ? ' · här just nu' : ''}</small></span></button>`;
      }).join('');
    }).join('');
    modal(`<h2>👥 Kontakter</h2><p class="sub">${esc(s.name)} känner ${L.length} ${L.length === 1 ? 'person' : 'personer'}.</p>${secs || '<p class="sub">Inga kontakter än. Hälsa på folk så får du deras nummer!</p>'}`);
    $$('#mbox .tk-p').forEach(el => pc(el, sxP(+el.dataset.pid), 40));
    $$('#mbox .tk-row').forEach(b => b.onclick = () => { sfx('click'); telContacts(+b.dataset.k); });
    return;
  }
  const o = sxP(pid); if (!o) return telContacts();
  const r = rel(s, o), npc = !G.sims.some(x => x.id === o.id), f = r.f || 0;
  const here = npc && typeof atHouse === 'function' && atHouse(o);
  const can = s.role === 'hh' && s.state === 'here' && stageIdx(s) >= 2;
  const why = s.state !== 'here' ? `${s.name} är inte hemma` : `${s.name} är för liten`;
  const acts = [
    ['sms', '💬', 'Skicka sms', stageIdx(s) >= 2 && stageIdx(o) >= 2, stageIdx(s) < 2 ? 'Ingen egen mobil än' : 'Skriv ett meddelande'],
    npc && ['call', '📞', 'Ring', can, can ? 'Ett längre samtal' : why],
    npc && ['inv', '🏠', 'Bjud hem', !here, here ? 'Är redan här' : 'Kommer om en stund'],
    npc && ['visit', '🚶', 'Hälsa på', can && !here && f >= 15, !can ? why : here ? 'Är redan här' : f < 15 ? 'Ni behöver känna varandra bättre' : 'Gå hem till ' + o.name]
  ].filter(Boolean);
  const bar = f >= 0 ? `left:50%;width:${f / 2}%;background:#5fbf6f` : `left:${50 + f / 2}%;width:${-f / 2}%;background:#e2553f`;
  const info = npc && typeof npcInfo === 'function' ? npcInfo(o, r).replace(/^\s*·\s*/, '') : '';
  modal(`<div class="tk-card"><span class="tk-big" data-pid="${o.id}"></span><h2>${esc(o.name)} ${esc(o.sur || '')}</h2>
    <p class="sub">${relLabel(r)}${stg(o)}${here ? ' · här just nu' : ''}</p>
    <div class="fbar tk-bar"><span style="${bar}"></span></div>${info ? `<p class="sub tk-info">${info}</p>` : ''}</div>
    <div class="tk-acts">${acts.map(([k, e, n, ok, sub]) => `<button class="tk-act" data-x="${k}" ${ok ? '' : 'disabled'}><span>${e}</span><b>${n}</b><small>${esc(sub)}</small></button>`).join('')}</div>
    <div class="row end"><button id="tk-back">‹ Kontakter</button></div>`);
  pc(document.querySelector('#mbox .tk-big'), o, 72);
  document.getElementById('tk-back').onclick = () => telContacts();
  $$('#mbox .tk-act').forEach(b => b.onclick = () => {
    const x = b.dataset.x; sfx('click');
    if (x === 'sms') { sxSmsModal(s, o.id); return; }
    if (x === 'call') { queue(s, A.call(o.id), true); toast(`${s.name} ringer ${o.name}.`, '📱'); }
    if (x === 'inv') { inviteNpc(o, 25 + rnd(20)); toast(`${o.name} kommer över om en liten stund.`, '📞'); }
    if (x === 'visit') { queue(s, A.trip('besok', { data: { nid: o.id } }), true); toast(`${s.name} går och hälsar på ${o.name}.`, '🚶'); }
    closeModal(); telClose();
  });
}
