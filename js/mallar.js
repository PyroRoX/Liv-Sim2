/* Liv_Sim 2 – mallar: spara något du byggt (en skylt med text, en uteplats, ett hörn med möbler …)
   och ställ ut det igen var som helst. Mallarna sparas i webbläsaren och följer med till alla spel.
   Fliken "📐 Mallar" i Köpa är dold tills den första mallen finns. */
'use strict';

const TPL_KEY = 'livsim2-mallar', TPL_KEEP = ['txt', 'fg', 'bg', 's', 'label'];
const TPL = { list: null };
function tplAll() {
  if (!TPL.list) { try { TPL.list = JSON.parse(localStorage.getItem(TPL_KEY) || '[]'); } catch (e) { TPL.list = []; } if (!Array.isArray(TPL.list)) TPL.list = []; }
  TPL.list = TPL.list.filter(T => T && Array.isArray(T.items) && T.items.length && T.items.every(it => OBJ[it.t]));
  return TPL.list;
}
function tplSave() { try { localStorage.setItem(TPL_KEY, JSON.stringify(TPL.list || [])); } catch (e) { toast('Mallen kunde inte sparas (minnet är fullt).', '⚠️'); } }
const tplPrice = T => T.items.reduce((a, it) => a + (OBJ[it.t].pr || 0), 0);
const tplSize = items => { let w = 0, d = 0; for (const it of items) { const D = OBJ[it.t], [iw, id] = it.r & 1 ? [D.d, D.w] : [D.w, D.d]; w = Math.max(w, it.dx + iw); d = Math.max(d, it.dy + id); } return [w, d]; };
// gör en mall av föremål i huset (positioner räknas från gruppens hörn)
function tplFrom(objs, name) {
  const x0 = Math.min(...objs.map(o => o.x)), y0 = Math.min(...objs.map(o => o.y));
  const items = objs.map(o => { const it = { t: o.t, dx: o.x - x0, dy: o.y - y0, r: o.r & 3, c: o.c || 0 }; for (const k of TPL_KEEP) if (o[k] != null && o[k] !== '') (it.ex = it.ex || {})[k] = o[k]; return it; });
  const [w, d] = tplSize(items);
  return { id: Date.now().toString(36) + Math.floor(Math.random() * 1e4), n: name, items, w, d };
}
// vrid hela mallen ett kvarts varv (samma vridning som en enskild möbel)
function tplRotate(items, k) {
  let cur = items.map(it => ({ ...it }));
  for (let i = 0; i < (k & 3); i++) {
    const [W] = tplSize(cur);
    cur = cur.map(it => { const D = OBJ[it.t], iw = it.r & 1 ? D.d : D.w; return { ...it, dx: it.dy, dy: W - (it.dx + iw), r: (it.r + 1) & 3 }; });
  }
  return cur;
}
// var hamnar föremålen om mallen ställs med mitten vid (wx, wy)
function tplLayout(T, rot, wx, wy) {
  const items = tplRotate(T.items, rot), [w, d] = tplSize(items), x0 = Math.floor(wx - w / 2 + .5), y0 = Math.floor(wy - d / 2 + .5);
  return items.map(it => ({ ...it, x: x0 + it.dx, y: y0 + it.dy }));
}
// kontrollera alla föremål, även mot varandra (de som läggs ut först räknas som upptagna)
function tplCheck(placed) {
  const taken = new Set();
  for (const it of placed) {
    const D = OBJ[it.t], chk = canPlace(it.t, it.x, it.y, it.r); if (!chk.ok) return { ok: false, why: chk.why + ' (' + D.n + ')' };
    if (!D.walk) for (const [a, b] of objTiles(it)) { const k = a + ',' + b; if (taken.has(k)) return { ok: false, why: 'Föremålen krockar' }; taken.add(k); }
  }
  return { ok: true };
}

// ---- liten bild av mallen till katalogen ------------------------------------------------------------
const tplThumbs = new Map();
function tplThumb(T) {
  const key = T.id + ':' + T.items.length; if (tplThumbs.has(key)) return cloneCanvas(tplThumbs.get(key));
  const cv = document.createElement('canvas'), size = 76, dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = size * dpr; cv.style.width = cv.style.height = size + 'px';
  const ctx = cv.getContext('2d'); ctx.lineJoin = ctx.lineCap = 'round';
  let ps = [];
  T.items.forEach((it, i) => { const D = OBJ[it.t], fake = { id: -900 - i, t: it.t, x: it.dx, y: it.dy, r: it.r, c: it.c, water: 100, ...(it.ex || {}) }; const B = Builder(fake); try { (DRAW[D.draw] || DRAW.counter)(B, fake, D, D.cols[it.c % D.cols.length]); } catch (e) { } ps.push(...B.prims); });
  if (ps.length > 400) ps = ps.slice(0, 400);
  ps = sortPrims(ps); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of ps) { const b = screenBox(p); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); }
  const sc = Math.min(1.2, (size - 8) / Math.max(1, x1 - x0, y1 - y0));
  ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (size / 2 - (x0 + x1) / 2 * sc), dpr * (size / 2 - (y0 + y1) / 2 * sc));
  for (const p of ps) try { p.draw(ctx); } catch (e) { }
  tplThumbs.set(key, cv); return cloneCanvas(cv);
}

// ---- spara ---------------------------------------------------------------------------------------------
function tplAsk(objs, def) {
  objs = objs.filter(o => OBJ[o.t] && !OBJ[o.t].fixed && !o.baby);
  if (!objs.length) { toast('Det finns inga möbler att spara där.', '📐'); return; }
  const n = objs.length;
  modal(`<h2>📐 Spara som mall</h2><p class="sub">${n} ${n === 1 ? 'sak' : 'saker'} sparas med färger, vridning och text. Du hittar mallen under <b>📐 Mallar</b> i Köpa, i alla dina spel.</p>
    <input id="tp-n" maxlength="30" value="${esc(def)}" style="width:100%;font-size:18px;padding:8px;border-radius:10px;border:2px solid #ccc">
    <div class="row end" style="margin-top:14px"><button class="btn" id="tp-no">Avbryt</button><button class="btn pri" id="tp-ok">Spara mallen</button></div>`);
  $('#tp-no').onclick = closeModal;
  $('#tp-ok').onclick = () => {
    const name = $('#tp-n').value.trim() || def, T = tplFrom(objs, name);
    tplAll().unshift(T); tplSave(); closeModal(); UI.cat = 'mallar'; sfx('pop');
    toast(`Mallen "${name}" är sparad.`, '📐'); if (UI.mode === 'buy') { buildCatalog(); buyToolbar(); }
  };
  setTimeout(() => { const i = $('#tp-n'); if (i) { i.focus(); i.select(); } }, 50);
}
// markera ett område: tryck på två hörn
function tplAreaStart() { cancelBuy(); UI.tpl = { area: 1, a: null }; UI.buy.item = '__mall'; R.ghost = null; buyToolbar(); sfx('click'); }
function tplAreaPrims(a, b) {
  const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), x1 = Math.max(a[0], b[0]) + 1, y1 = Math.max(a[1], b[1]) + 1;
  return [{ x0, y0, x1, y1, z0: 0, z1: .1, ref: { k: 'ghost' }, flat: 1, draw: c => { poly(c, [iso(x0, y0), iso(x1, y0), iso(x1, y1), iso(x0, y1)], 'rgba(91,108,255,.25)', '#5b6cff', 2); } }];
}
function tplAreaObjs(a, b) {
  const x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), x1 = Math.max(a[0], b[0]), y1 = Math.max(a[1], b[1]);
  return G.objs.filter(o => !o.hidden && onLv(o, LV) && !OBJ[o.t].lift && objTiles(o).every(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1));
}

// ---- ställa ut -----------------------------------------------------------------------------------------
function tplPick(T) {
  dropMove(); UI.buy.inv = null; UI.buy.move = null;
  UI.tpl = { place: 1, T, rot: 0 }; UI.buy.item = '__mall';   // håller igång förhandsvisningen när musen rör sig
  const at = UI.buy.at || viewCenterWorld(); UI.buy.at = null; tplGhost(at[0], at[1]); buildCatalog(); buyToolbar(); ensureGhostVisible(); sfx('click');
}
function tplGhost(wx, wy) {
  const P = UI.tpl; if (!P || !P.place) return;
  if (wx != null) UI.buy.at = [wx, wy];
  if (!UI.buy.at) { R.ghost = null; return; }
  const placed = tplLayout(P.T, P.rot, ...UI.buy.at), chk = tplCheck(placed), ghost = [];
  for (const it of placed) for (const [x, y] of objTiles(it)) ghost.push({ x0: x, y0: y, x1: x + 1, y1: y + 1, z0: 0, z1: .05, ref: { k: 'ghost' }, draw: c => poly(c, tilePts(x, y), chk.ok ? 'rgba(95,191,111,.4)' : 'rgba(226,85,63,.45)', null) });
  placed.forEach((it, i) => {
    const D = OBJ[it.t], fake = { id: -600 - i, t: it.t, x: it.x, y: it.y, r: it.r, c: it.c, water: 100, ...(it.ex || {}) }, B = Builder(fake);
    try { (DRAW[D.draw] || DRAW.counter)(B, fake, D, D.cols[it.c % D.cols.length]); } catch (e) { }
    for (const p of B.prims) { const d = p.draw; p.draw = c => { c.save(); c.globalAlpha = .75; d(c); c.restore(); }; ghost.push(p); }
  });
  R.ghost = ghost; R.ghostInfo = null; P.chk = chk;
  const el = $('#t-stat'); if (el) { el.textContent = chk.ok ? '✅ Bra plats' : '⛔ ' + chk.why; el.className = 'tstat ' + (chk.ok ? 'good' : 'bad'); }
}
function tplPlace() {
  const P = UI.tpl; if (!P || !P.place || !UI.buy.at) return;
  const placed = tplLayout(P.T, P.rot, ...UI.buy.at), chk = tplCheck(placed);
  if (!chk.ok) { toast(chk.why, '⛔'); sfx('fail'); return; }
  if (!spend(tplPrice(P.T))) return;
  for (const it of placed) { const o = addObj(it.t, it.x, it.y, it.r, it.c, { ...(it.ex || {}) }); shoveSims(o); }
  for (const s of hh()) emit(s, 'buy', {});
  sfx('place'); toast(`"${P.T.n}" är utställd!`, '📐');
  if (!matchMedia('(hover:hover)').matches) { tplStop(); buildCatalog(); buyToolbar(); return; }
  tplGhost();
}
function tplStop() { UI.tpl = null; if (UI.buy.item === '__mall') UI.buy.item = null; UI.buy.at = null; R.ghost = null; R.ghostInfo = null; }
// mallen som rader till en layout i BLD_LAYOUTS (för nya byggen i koden)
const tplCode = T => '[' + T.items.map(it => JSON.stringify([it.t, it.dx, it.dy, it.r, it.c, ...(it.ex ? [it.ex] : [])])).join(', ') + ']';

// ---- koppla in i Köpa ------------------------------------------------------------------------------------
{
  const _cat = buildCatalog;
  buildCatalog = function () {
    _cat.apply(this, arguments);
    const L = tplAll(), tabs = $('.ctabs'); if (!tabs) return;
    if (!L.length && UI.cat === 'mallar') UI.cat = CAT[0][0];
    if (!L.length) return;                       // dold flik tills den första mallen finns
    const b = document.createElement('button'); b.dataset.c = 'mallar'; b.className = UI.cat === 'mallar' ? 'on' : ''; b.innerHTML = `📐<small>Mallar (${L.length})</small>`;
    b.onclick = () => { UI.cat = 'mallar'; buildCatalog(); };
    const inv = tabs.querySelector('[data-c="forrad"]'); if (inv) inv.after(b); else tabs.prepend(b);
    if (UI.cat !== 'mallar') return;
    for (const x of tabs.querySelectorAll('button')) if (x !== b) x.classList.remove('on');
    const box = $('#citems'); box.innerHTML = '';
    for (const T of L) {
      const el = document.createElement('button'); el.className = 'citem' + (UI.tpl && UI.tpl.T === T ? ' on' : ''); el.title = T.n;
      el.appendChild(tplThumb(T)); el.insertAdjacentHTML('beforeend', `<b>${esc(T.n)}</b><small>${kr(tplPrice(T))} · ${T.items.length} st</small>`);
      el.onclick = () => tplPick(T); box.appendChild(el);
    }
  };
  const _tb = buyToolbar;
  buyToolbar = function () {
    if (UI.tpl && UI.buy.item !== '__mall') UI.tpl = null;   // t.ex. efter ångra
    if (UI.mode !== 'buy') { UI.tpl = null; return _tb.apply(this, arguments); }
    const P = UI.tpl;
    if (P && P.area) {
      toolbar(`<div class="trow"><b>📐 Spara ett område som mall</b></div><div class="trow sub thint">${P.a ? 'Tryck på det motsatta hörnet.' : 'Tryck på ett hörn av det du vill spara.'}</div><div class="trow"><button id="t-x">✖ Avbryt</button></div>`);
      $('#t-x').onclick = () => { tplStop(); buyToolbar(); }; return;
    }
    if (P && P.place) {
      const T = P.T, touch = !matchMedia('(hover:hover)').matches;
      toolbar(`<div class="trow"><b>📐 ${esc(T.n)}</b><span class="sub">${kr(tplPrice(T))} · ${T.items.length} st</span></div>
        <div class="trow"><span id="t-stat" class="tstat"></span></div>
        <div class="trow"><button id="t-rot">⟳ Vrid</button>${UI.buy.at && touch ? `<button id="t-place" class="primary">✔ Köp ${kr(tplPrice(T))}</button>` : ''}<button id="t-ren">✏️ Namn</button><button id="t-code" title="Kopiera som rader till en layout i koden">📋 Kod</button><button id="t-del">🗑️ Ta bort</button><button id="t-x">✖</button></div>
        <div class="trow sub thint">${touch ? 'Tryck där mallen ska stå. Tryck sedan på ✔.' : 'Klicka för att ställa ut. R vrider, Esc avbryter.'}</div>`);
      tplGhost();
      $('#t-rot').onclick = () => { P.rot = (P.rot + 1) & 3; tplGhost(); sfx('click'); };
      const tp = $('#t-place'); if (tp) tp.onclick = tplPlace;
      $('#t-x').onclick = () => { tplStop(); buildCatalog(); buyToolbar(); };
      $('#t-ren').onclick = () => { const n = prompt('Nytt namn på mallen:', T.n); if (n && n.trim()) { T.n = n.trim().slice(0, 30); tplSave(); buildCatalog(); buyToolbar(); } };
      $('#t-code').onclick = () => { const s = tplCode(T); try { navigator.clipboard.writeText(s); toast('Mallen är kopierad som kod (yard/objs i en layout).', '📋'); } catch (e) { prompt('Kopiera:', s); } };
      $('#t-del').onclick = e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Ta bort? Tryck igen'; b.classList.add('warnb'); return; } TPL.list = tplAll().filter(x => x !== T); tplSave(); tplStop(); toast('Mallen är borttagen.', '🗑️'); buildCatalog(); buyToolbar(); };
      return;
    }
    _tb.apply(this, arguments);
    const tb = $('#tbar'); if (!tb) return;
    // spara en enskild möbel (t.ex. en skylt med text) eller ett helt område
    if (UI.buy.move && !OBJ[UI.buy.move.t].fixed && !$('#t-tpl')) {
      const x = $('#t-x'); if (x) { x.insertAdjacentHTML('beforebegin', '<button id="t-tpl" title="Spara som mall">📐 Mall</button>'); $('#t-tpl').onclick = () => { const o = UI.buy.move; dropMove(); tplAsk([o], OBJ[o.t].n + (o.txt ? ' – ' + o.txt : '')); buyToolbar(); }; }
    } else if (!UI.buy.item && !UI.buy.move && !$('#t-area')) {
      tb.insertAdjacentHTML('beforeend', '<div class="trow"><button id="t-area">📐 Spara ett område som mall</button></div>'); $('#t-area').onclick = tplAreaStart; placeTbar();
    }
  };
  const _tap = tapAt;
  tapAt = function (sx, sy, pt) {
    if (G && UI.mode === 'buy' && UI.tpl) {
      const [wx, wy] = screenToWorld(sx, sy), P = UI.tpl;
      if (P.area) {
        const t = [Math.floor(wx), Math.floor(wy)];
        if (!P.a) { P.a = t; R.ghost = tplAreaPrims(t, t); buyToolbar(); sfx('click'); return; }
        R.ghost = tplAreaPrims(P.a, t); const objs = tplAreaObjs(P.a, t); tplStop(); buyToolbar();
        tplAsk(objs, objs.length === 1 ? OBJ[objs[0].t].n : 'Min mall'); return;
      }
      if (P.place) {
        if (pt === 'mouse') { tplGhost(wx, wy); tplPlace(); return; }
        const had = !!UI.buy.at; tplGhost(wx, wy); if (!had) buyToolbar(); return;
      }
    }
    return _tap.apply(this, arguments);
  };
  const _ug = updateGhost;
  updateGhost = function (wx, wy) { if (UI.tpl && UI.tpl.place) return tplGhost(wx, wy); if (UI.tpl && UI.tpl.area) { if (UI.tpl.a && wx != null) R.ghost = tplAreaPrims(UI.tpl.a, [Math.floor(wx), Math.floor(wy)]); return; } return _ug.apply(this, arguments); };
  const _pb = placeBuy;
  placeBuy = function () { if (UI.tpl) return UI.tpl.place ? tplPlace() : undefined; return _pb.apply(this, arguments); };
  const _rot = rotateBuy;
  rotateBuy = function () { if (UI.tpl && UI.tpl.place) { UI.tpl.rot = (UI.tpl.rot + 1) & 3; tplGhost(); sfx('click'); return; } return _rot.apply(this, arguments); };
  const _cb = cancelBuy;
  cancelBuy = function () { tplStop(); return _cb.apply(this, arguments); };
  const _sm = setMode;
  setMode = function () { tplStop(); return _sm.apply(this, arguments); };
}
