/* Liv_Sim 2 – Byggläge: en fristående editor i helskärm, som en planritnings-app för mobilen.
   Spelvärlden döljs och spelet pausas. Datamodellen är tomtens rutnät (G.lot: hw/vw/floor per våning),
   så det man ritar är samma hus som i världen. En ruta är RUTA_M meter. Ändringarna blir ett väntande
   bygge (planStart/planCost) som betalas med Spara & bygg, och Avbryt lägger tillbaka allt.
   Steg 1: 2D-ritning, rum, väggar, markera/flytta/radera, mått. Vyerna (VIEWS) är förberedda för 3D
   (dockskåp) och gå-runt-läge. */
'use strict';

const BL = {
  on: false, tab: 'bygg', tool: 'rum', view: '2d', mat: true,
  cam: null,            // { s: px per ruta, x, y: skärmpunkten för ruta (0,0) }
  ptr: new Map(), pinch: null, down: null, hover: null,
  chain: null,          // väggverktyget: senaste punkten [x, y]
  sel: null,            // { k: 'wall', run } eller { k: 'room', id }
  ruler: null,          // måttlinjen [[x, y], [x, y]]
  pv: null,             // förhandsvisning under ett drag
  inner: false, mode0: null
};
const BL_VIEWS = [['2d', '2D', 'Ritning ovanifrån'], ['3d', '3D', 'Dockskåp'], ['fp', '🚶', 'Gå runt (kommer)']];
const BL_TABS = [['bygg', 'Bygg', '🧱'], ['matt', 'Mått', '📏'], ['ytor', 'Ytor', '🎨'], ['mobler', 'Möbler', '🛋️']];
const BL_TOOLS = {
  bygg: [['rum', 'Rita rum', '⬛'], ['vagg', 'Rita vägg', '✏️'], ['val', 'Markera', '👆'], ['riv', 'Radera', '🧽']],
  matt: [['linjal', 'Måttband', '📏'], ['val', 'Markera', '👆']]
};
const BL_HINT = {
  rum: 'Dra ut en rektangel med fingret. Den blir golv och fyra väggar. Två fingrar flyttar och zoomar.',
  vagg: 'Tryck där väggen börjar och sedan där den slutar. Fortsätt trycka för att kedja väggar, tryck ✔ Klar när du är färdig.',
  val: 'Tryck på en vägg eller ett rum. Dra i en markerad vägg för att flytta den. Ett finger på tomma ytor flyttar ritningen.',
  riv: 'Dra över väggar för att ta bort dem. Tryck i ett rum för att ta bort golvet.',
  linjal: 'Dra en linje mellan två punkter för att mäta avståndet.'
};
const BL_NAMN = { kok: 'Kök', badrum: 'Badrum', sovrum: 'Sovrum', vardagsrum: 'Vardagsrum', barn: 'Barnrum', hobby: 'Hobbyrum' };
const blM = n => (n * RUTA_M).toLocaleString('sv-SE', { maximumFractionDigits: 2 }) + ' m';
const blM2 = n => (n * RUTA_M * RUTA_M).toLocaleString('sv-SE', { maximumFractionDigits: 1 }) + ' m²';
const blLocked = () => typeof gvLocked === 'function' && gvLocked();

{ const st = document.createElement('style'); st.textContent = `
#bygg{position:fixed;inset:0;z-index:70;background:#e9ecf3;display:flex;flex-direction:column;color:#2b2b36;font:inherit;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);user-select:none;-webkit-user-select:none}
#bygg button{font:inherit;color:#2b2b36;background:rgba(255,255,255,.72);border:1px solid rgba(0,0,0,.08);border-radius:14px;padding:8px 12px;min-height:44px;box-shadow:0 2px 8px rgba(30,30,60,.08);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
#bygg button.on{background:#3f8f7a;color:#fff;border-color:#3f8f7a}
#bygg button.primary{background:#3f8f7a;color:#fff}
#bygg button:disabled,#bygg button.lock{opacity:.4}
#bygg .bl-top{display:flex;align-items:center;gap:6px;padding:8px 10px;position:absolute;top:env(safe-area-inset-top);left:0;right:0;z-index:2;pointer-events:none}
#bygg .bl-top>*{pointer-events:auto}
#bygg .bl-top .sp{flex:1;pointer-events:none}
#bygg .bl-seg{display:flex;background:rgba(255,255,255,.72);border-radius:14px;padding:2px;box-shadow:0 2px 8px rgba(30,30,60,.08)}
#bygg .bl-seg button{box-shadow:none;border:0;background:none;min-width:44px;padding:8px 10px}
#bygg .bl-seg button.on{background:#3f8f7a}
#bygg canvas.b2,#bygg canvas.b3{position:absolute;inset:0;height:100%;flex:1;min-height:0;width:100%;touch-action:none;display:block}
#bygg .bl-pop{position:absolute;justify-content:center;z-index:3;background:rgba(255,255,255,.95);border-radius:16px;padding:8px;box-shadow:0 6px 24px rgba(30,30,60,.2);display:flex;gap:6px;flex-wrap:wrap;align-items:center;max-width:calc(100vw - 20px)}
#bygg .bl-pop b{padding:0 6px}
#bygg .bl-pop input{width:80px;font:inherit;font-size:16px;padding:8px;border-radius:10px;border:1px solid #ccc}
#bygg .bl-bot{position:absolute;left:0;right:0;bottom:env(safe-area-inset-bottom);z-index:2;display:flex;flex-direction:column;gap:6px;padding:8px 10px;pointer-events:none}
#bygg .bl-bot>*{pointer-events:auto}
#bygg .bl-hint{align-self:center;font-size:12px;background:rgba(255,255,255,.8);border-radius:10px;padding:4px 10px;max-width:520px;text-align:center}
#bygg .bl-tabs,#bygg .bl-cost{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
#bygg .bl-tools{display:flex;gap:6px;justify-content:safe center;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px}
#bygg .bl-pop.row{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;left:10px!important;right:10px}
#bygg .bl-pop.row button{flex:none;font-size:13px}
#bygg .bl-tools button{flex:none;display:flex;flex-direction:column;align-items:center;min-width:56px;font-size:18px;padding:6px 6px}
#bygg .bl-tools small,#bygg .bl-tabs small{font-size:11px}
#bygg .bl-tabs button{flex:1;max-width:120px;display:flex;flex-direction:column;align-items:center;font-size:16px;padding:4px}
#bygg .bl-cost{align-items:center}
#bygg .bl-cost span{background:rgba(255,255,255,.8);border-radius:12px;padding:8px 12px;font-size:13px}
#bygg .bl-show{display:none;align-self:center}
#bygg.hide .bl-show{display:block}
#bygg.hide .bl-hint,#bygg.hide .bl-tools,#bygg.hide .bm-cats,#bygg.hide .bm-items,#bygg.hide .bl-tabs,#bygg.hide .bl-cost:not(.has){display:none}
#bygg.drag .bl-bot,#bygg.drag .bl-pop{opacity:0;pointer-events:none!important}
#bygg.drag .bl-bot>*{pointer-events:none}
#bygg .bl-bot,#bygg .bl-pop{transition:opacity .15s}
@media (orientation:landscape) and (max-height:520px){
#bygg .bl-bot{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:center}
#bygg .bl-bot>.bl-tools,#bygg .bl-bot>.bm-cats,#bygg .bl-bot>.bm-items{flex-basis:100%;width:100%;box-sizing:border-box}
#bygg .bl-tabs{flex-wrap:nowrap}
#bygg .bl-tabs button{flex:none;max-width:none;padding:2px 10px}
#bygg .bl-pop.side{width:216px;max-width:216px;overflow-y:auto;box-sizing:border-box}
#bygg .bl-pop.side b{flex-basis:100%;text-align:center}
#bygg .bl-top{padding:4px 8px}
#bygg .bl-top button{min-height:34px;padding:4px 8px}
#bygg .bl-seg button{min-width:38px;padding:4px 8px}
#bygg .bl-bot{gap:4px;padding:4px 8px}
#bygg .bl-hint{display:none}
#bygg .bl-tools button{min-width:46px;font-size:15px;padding:2px 4px;min-height:0}
#bygg .bl-tabs button{font-size:14px;padding:2px;min-height:0;flex-direction:row;gap:4px;justify-content:center}
#bygg .bl-cost span{padding:4px 10px;font-size:12px}
#bygg .bl-cost button{min-height:32px;padding:4px 10px}
#bygg .bm-cats button{min-height:30px;padding:2px 8px;font-size:12px}
#bygg .bm-items button{width:76px;font-size:11px}
#bygg .bm-items canvas{width:36px!important;height:36px!important}
#bygg .bm-items small:last-child{display:none}
#bygg .bl-pop{padding:4px 6px;gap:4px}
#bygg .bl-pop button{min-height:32px;padding:4px 8px;font-size:13px}
}
body:has(#bygg) #toasts{z-index:71;top:calc(64px + env(safe-area-inset-top))}
`; document.head.appendChild(st); }

// ---- öppna och stänga ---------------------------------------------------------------------------------------
// Inredning i toppfältet och Bygga i den gamla katalogen öppnar editorn
{ const _hb = homeButton; homeButton = function () { if (UI.mode === 'live' && G && !(typeof FPV !== 'undefined' && FPV.on)) { blOpen(); return; } return _hb.apply(this, arguments); }; }
{ const _sm = setMode; setMode = function (m) {
  if (m === 'build' && !BL.inner && !BL.on && G) { blOpen(); return; }
  if (BL.on && !BL.inner && m !== 'build') { blClose(false, m); return; }
  return _sm.apply(this, arguments);
}; }
function blMode(m) { BL.inner = true; try { setMode(m); } finally { BL.inner = false; } }

function blOpen() {
  if (BL.on || !G) return;
  BL.mode0 = UI.mode; blMode('build');
  BL.on = true; BL.paused = UI.paused; UI.paused = true;
  blSnap();
  BL.chain = null; BL.sel = null; BL.ruler = null; BL.pv = null; BL.ptr.clear(); BL.pinch = null; BL.down = null; BL.cam = null;
  if (blLocked()) { BL.tab = 'mobler'; BL.tool = 'mobel'; }
  else if (BL.tab !== 'mobler') BL.tool = null;   // inget verktyg valt: ett finger flyttar bara ritningen tills man väljer ett
  document.body.insertAdjacentHTML('beforeend', `<div id="bygg"><canvas class="b2"></canvas><div class="bl-top"></div><div class="bl-bot"></div></div>`);
  const cv = $('#bygg canvas.b2'); blWire(cv);
  // vrids mobilen: zooma om så att huset hamnar mitt i den nya ytan
  BL.ro = new ResizeObserver(() => { const k = cv.clientWidth > cv.clientHeight; if (BL.land != null && BL.land !== k) { blFit(cv); if (BL.view === '3d' && typeof b3Fit === 'function') b3Fit(); blPop(); } BL.land = k; blDraw(); }); BL.land = null; BL.ro.observe(cv);
  blUi(); sfx('click');
}
// föremål (trappor, möbler) köps direkt men räknas in i bygget: Avbryt lägger tillbaka dem och pengarna
function blSnap() { BL.o0 = { objs: JSON.stringify(G.objs.map(({ hidden, ...r }) => r)), money: G.money, inv: JSON.stringify(G.inv || []) }; }
function blObjCost() { const O = BL.o0; if (!O) return { n: 0, kr: 0 }; const now = JSON.stringify(G.objs.map(({ hidden, ...r }) => r)); return { n: now !== O.objs || JSON.stringify(G.inv || []) !== O.inv ? 1 : 0, kr: O.money - G.money }; }
function blTotal() { const P = UI.build.orig ? planCost() : { n: 0, net: 0 }, B = blObjCost(); return { n: P.n + B.n, net: P.net + B.kr, plan: P }; }
function blRevert() {
  if (UI.build.orig) planCancel();
  const O = BL.o0; if (O && blObjCost().n || O && O.money !== G.money) { UNDO.busy = true; try { bRestore(JSON.stringify({ objs: JSON.parse(O.objs), lot: G.lot, money: O.money, inv: JSON.parse(O.inv), orig: null })); } finally { UNDO.busy = false; } }
  BL.sel = null;
}
function blSave() { if (UI.build.orig && !planAccept()) return false; if (trimLevels() && viewLv() >= levelsN()) setViewLv(levelsN() - 1); blSnap(); UNDO.st = []; UNDO.re = []; return true; }
// spara = betala och bygg, annars läggs allt tillbaka
function blClose(keep, next = 'live') {
  if (!BL.on) return;
  if (blTotal().n) {
    if (keep === false) {
      const P = blTotal();
      modal(`<h2>🏗️ Spara bygget?</h2><p>${P.n} ändring${P.n === 1 ? '' : 'ar'}. ${P.net > 0 ? `Det kostar ${kr(P.net)}.` : P.net < 0 ? `Du får tillbaka ${kr(-P.net)}.` : 'Det är gratis.'}</p><div class="row end"><button id="bl-c-back">Fortsätt bygga</button><button id="bl-c-undo">Avbryt bygget</button><button class="primary" id="bl-c-ok">Spara & bygg</button></div>`);
      $('#bl-c-back').onclick = () => { closeModal(); UI.paused = true; };
      $('#bl-c-undo').onclick = () => { closeModal(); blClose('undo', next); };
      $('#bl-c-ok').onclick = () => { closeModal(); blClose(true, next); };
      $('#modal').style.zIndex = 80;
      return;
    }
    if (keep === true) { if (!blSave()) { UI.paused = true; return; } } else blRevert();
  }
  $('#modal').style.zIndex = '';
  BL.on = false; BL.ro && BL.ro.disconnect(); BL.ro = null;
  $('#bygg') && $('#bygg').remove();
  UI.paused = !$('#modal').hidden;
  worldDirty = true; rebuildWorld();
  blMode(next === 'build' ? 'live' : next);
}

// ---- gränssnitt ---------------------------------------------------------------------------------------------
function blUi() {
  const box = $('#bygg'); if (!box) return;
  const lock = blLocked(), nLv = levelsN();
  box.querySelector('.bl-top').innerHTML = `<button id="bl-x" title="Stäng">✕</button><div class="bl-seg">${BL_VIEWS.map(([k, n, t]) => `<button data-v="${k}" class="${BL.view === k ? 'on' : ''}" title="${t}">${n}</button>`).join('')}</div><span class="sp"></span>`
    + `<button id="bl-hide" title="${BL.hide ? 'Visa menyerna' : 'Dölj menyerna'}">${BL.hide ? '▴' : '▾'}</button><button id="bl-lv" title="Byt våning">🏢 ${LV + 1}${nLv > 1 ? '/' + nLv : ''}</button><button id="bl-back" title="Ångra">↶</button><button id="bl-fwd" title="Gör om">↷</button>`;
  $('#bl-x').onclick = () => blClose(false);
  $$('#bygg [data-v]').forEach(b => b.onclick = () => blView(b.dataset.v));
  $('#bl-back').onclick = () => { undoStep(true); blAfter(); }; $('#bl-fwd').onclick = () => { undoStep(false); blAfter(); };
  $('#bl-back').disabled = !UNDO.st.length; $('#bl-fwd').disabled = !UNDO.re.length;
  $('#bl-lv').onclick = () => blLevelMenu();
  $('#bl-hide').onclick = () => { BL.hide = !BL.hide; blUi(); blFit($('#bygg canvas.b2')); blDraw(); };
  box.classList.toggle('hide', !!BL.hide);
  const tools = BL_TOOLS[BL.tab] || [];
  let mid = '';
  if (BL.view === '3d' && (BL.tab === 'bygg' || BL.tab === 'matt' || BL.tab === 'ytor')) mid = `<div class="bl-tools">${BL.tab === 'bygg' || BL.tab === 'ytor' ? tools.filter(([k]) => typeof B3B_TOOLS === 'undefined' || B3B_TOOLS.includes(k) || k === 'val').map(([k, n, e]) => `<button data-t="${k}" class="${BL.tool === k ? 'on' : ''} ${lock && BL.tab === 'bygg' ? 'lock' : ''}">${e}<small>${n}</small></button>`).join('') + (BL.tool === 'vagg' && BL.chain ? '<button id="bl-chain" class="primary">✔<small>Klar</small></button>' : '') : ''}${typeof B3_CUT !== 'undefined' ? B3_CUT.map(([k, n]) => `<button data-cut="${k}" class="${B3.cut === k ? 'on' : ''}">${k === 'auto' ? '✂️' : k === 'low' ? '⬇️' : '⬆️'}<small>${n.replace('Väggar: ', '')}</small></button>`).join('') : ''}<button data-v2="2d">✏️<small>2D</small></button></div>`;
  else if (BL.tab === 'bygg' || BL.tab === 'matt' || (BL.tab === 'ytor' && tools.length)) mid = `<div class="bl-tools">${tools.map(([k, n, e]) => `<button data-t="${k}" class="${BL.tool === k ? 'on' : ''} ${lock && BL.tab === 'bygg' ? 'lock' : ''}">${e}<small>${n}</small></button>`).join('')}${BL.tab === 'matt' ? `<button id="bl-mat" class="${BL.mat ? 'on' : ''}">📐<small>Mått ${BL.mat ? 'på' : 'av'}</small></button>` : ''}${BL.tool === 'vagg' && BL.chain ? '<button id="bl-chain" class="primary">✔<small>Klar</small></button>' : ''}</div>`;
  else mid = BL.sel ? '' : typeof bmMid === 'function' ? bmMid() : '';
  const hint = BL.sel || (typeof bmArmed === 'function' && BL.tab === 'mobler' && bmArmed()) ? '' : BL.view === '3d' && ((BL.tab === 'bygg' && !lock && BL.tool && BL.tool !== 'val') || (BL.tab === 'ytor' && BL.tool)) ? (BL_HINT[BL.tool] || '') + ' Två fingrar zoomar och flyttar, Markera snurrar.' : BL.view === '3d' && BL.tab === 'bygg' && !lock ? 'Tryck på en vägg, dörr eller trappa för att välja den och dra den sedan. Dra annars för att snurra runt huset.' : BL.view === '3d' ? 'Dra för att snurra runt huset, nyp för att zooma och dra med två fingrar för att flytta.' : lock && BL.tab === 'bygg' ? '🔒 Hyresrätt: väggar och planlösning är låsta. Möbler går bra.' : BL_HINT[BL.tool] || (BL.tool ? '' : 'Välj ett verktyg för att bygga. Ett finger flyttar ritningen, två fingrar zoomar.');
  const P = blTotal();
  const cost = P.n ? `<span>${typeof ikonSvg === 'function' ? ikonSvg('hammare', 'ikn ikn-t') : '🏗️'} ${P.plan.n || 1} ändring${(P.plan.n || 1) === 1 ? '' : 'ar'} · ${P.net > 0 ? `kostar <b>${kr(P.net)}</b>` : P.net < 0 ? `ger tillbaka <b>${kr(-P.net)}</b>` : 'gratis'}</span><button id="bl-undoall">Avbryt</button><button id="bl-ok" class="primary">✔ Spara & bygg</button>` : `<span>${typeof ikonSvg === 'function' ? ikonSvg('pengar', 'ikn ikn-t') : '💰'} ${kr(G.money)} · huset är värt ${kr(lotValue())}</span>`;
  box.querySelector('.bl-bot').innerHTML = `${hint ? `<div class="bl-hint">${hint}</div>` : ''}${mid}<div class="bl-cost${P.n ? ' has' : ''}">${cost}</div><button id="bl-show" class="bl-show">▴ Visa menyn</button><div class="bl-tabs">${BL_TABS.map(([k, n, e]) => `<button data-tab="${k}" class="${BL.tab === k ? 'on' : ''}">${e}<small>${n}</small></button>`).join('')}</div>`;
  $$('#bygg [data-tab]').forEach(b => b.onclick = () => { BL.tab = b.dataset.tab; const T = BL_TOOLS[BL.tab]; if (T) BL.tool = BL.tab === 'mobler' ? 'mobel' : null; BL.chain = null; BL.sel = null; blUi(); });
  $$('#bygg [data-t]').forEach(b => b.onclick = () => { if (lock && BL.tab === 'bygg') { toast('Väggarna är låsta i en hyresrätt.', '🔒'); return; } BL.tool = BL.tool === b.dataset.t ? null : b.dataset.t; BL.chain = null; BL.sel = null; blUi(); });   // ett tryck till på det valda verktyget väljer bort det
  $$('#bygg [data-cut]').forEach(b => b.onclick = () => { B3.cut = b.dataset.cut; B3.dirty = true; blUi(); });
  $$('#bygg [data-v2]').forEach(b => b.onclick = () => blView('2d'));
  $('#bl-mat') && ($('#bl-mat').onclick = () => { BL.mat = !BL.mat; blUi(); });
  $('#bl-chain') && ($('#bl-chain').onclick = () => { BL.chain = null; blUi(); });
  $('#bl-buy') && ($('#bl-buy').onclick = () => { if (UI.build.orig) { toast('Spara eller avbryt bygget först.', '🏗️'); return; } blClose(true, 'buy'); });
  if (P.n) { $('#bl-ok').onclick = () => { blSave(); blAfter(); }; $('#bl-undoall').onclick = () => { blRevert(); blAfter(); }; }
  $('#bl-show').onclick = () => { BL.hide = false; blUi(); blFit($('#bygg canvas.b2')); blDraw(); };
  if (BL.tab === 'mobler' && typeof bmWire === 'function') bmWire();
  blPop(); blDraw();
}
// döljer menyerna medan något dras (2D och 3D)
function blBusy(on) { const b = $('#bygg'); if (b) b.classList.toggle('drag', !!on); }
// vyerna: 2D ritning, 3D dockskåp (bygg3d.js) och gå runt (kommer)
function blView(v) {
  if (v === 'fp') { toast('Gå-runt-läget kommer senare.', '🚶'); return; }
  if (v === BL.view) return;
  BL.view = v; BL.chain = null; BL.pv = null;
  if (typeof b3Show === 'function') b3Show(v === '3d');
  blUi();
}
function blLevelMenu() {
  const n = levelsN(), lock = blLocked();
  const opts = Array.from({ length: n }, (_, l) => `<button data-l="${l}" class="${l === LV ? 'on' : ''}">Våning ${l + 1}</button>`).join('') + (!lock && n < MAX_LV ? `<button data-l="${n}">＋ Ny våning</button>` : '');
  const del = !lock && n > 1 ? `<button data-ldel>🗑️ Riv våning ${n}</button>` : '';
  blPopHtml(`<b>🏢</b>${opts}${del}`);
  $$('#bygg .bl-pop [data-l]').forEach(b => b.onclick = () => { setViewLv(+b.dataset.l); BL.sel = null; BL.chain = null; blAfter(); });
  const d = $('#bygg .bl-pop [data-ldel]'); if (d) d.onclick = blDelLevel;
}
// riv översta våningen: golv och väggar rivs (räknas in i bygget), möblerna där och trapporna dit upp läggs i förrådet
function blDelLevel() {
  const l = levelsN() - 1; if (l < 1 || blLocked()) return;
  const back = () => { closeModal(); $('#modal').style.zIndex = ''; UI.paused = true; };
  modal(`<h2>🗑️ Riv våning ${l + 1}?</h2><p>Golv och väggar rivs. Möblerna på våningen och trapporna som går dit upp läggs i förrådet. Inget är gjort förrän du trycker Spara & bygg.</p><div class="row end"><button id="bl-d-no">Behåll</button><button class="primary" id="bl-d-ok">Riv våningen</button></div>`);
  $('#modal').style.zIndex = 80;
  $('#bl-d-no').onclick = back;
  $('#bl-d-ok').onclick = () => {
    back();
    const up = o => { const D = OBJ[o.t]; return D && !D.lift && (objLv(o) === l || (D.stair && objLv(o) === l - 1)); };
    const gone = G.objs.filter(up);
    for (const o of gone) { for (const s of G.sims) if (s.cur && s.cur.obj === o.id) cancelCur(s); const { id, x, y, r, t, c, baby, on, hidden, lv, ...extra } = o; (G.inv = G.inv || []).push({ t, c: c || 0, extra }); removeObj(o); }
    planStart();
    withLv(l, () => { const L = G.lot; L.floor.forEach(r => r.fill(-1)); for (const a of [L.hw, L.vw]) a.forEach(r => r.fill(0)); });
    setViewLv(l - 1); BL.sel = null; BL.chain = null; worldDirty = true; sfx('click');
    if (gone.length) toast(`${gone.length} sak${gone.length === 1 ? '' : 'er'} lades i förrådet.`, '📦');
    blAfter();
  };
}
function blAfter() { rebuildWorld(); blUi(); }

// ---- kamera -------------------------------------------------------------------------------------------------
// liggande mobil (låg skärm): rutan för valt föremål ligger som en sidopanel till höger
const blLand = () => matchMedia('(orientation:landscape) and (max-height:520px)').matches;
function blFit(cv) {
  const rw = blLand() ? 236 : 0, w = cv.clientWidth - rw, h = cv.clientHeight, top = 64, b = $('#bygg .bl-bot'), bot = (b ? b.offsetHeight : 210) + 50;
  // zooma in på huset (golv och väggar på våningen), annars hela tomten
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const F = G.lot.floor;
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (F[y][x] >= 0 || wallAt('h', x, y) || wallAt('v', x, y)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  if (x0 > x1 || (x1 - x0) * (y1 - y0) < 4) { x0 = 0; y0 = 0; x1 = W; y1 = LOT_H + 1; } else { x0 -= 1.2; y0 -= 1.2; x1 += 1.2; y1 += 1.2; }
  const s = clamp(Math.min((w - 20) / (x1 - x0), (h - top - bot) / (y1 - y0)), 8, 60);
  BL.cam = { s, x: w / 2 - (x0 + x1) / 2 * s, y: top + (h - top - bot) / 2 - (y0 + y1) / 2 * s };
}
const blToW = (sx, sy) => [(sx - BL.cam.x) / BL.cam.s, (sy - BL.cam.y) / BL.cam.s];
const blToS = (x, y) => [BL.cam.x + x * BL.cam.s, BL.cam.y + y * BL.cam.s];
function blZoom(k, sx, sy) {
  const C = BL.cam, s = clamp(C.s * k, 8, 140); k = s / C.s;
  C.x = sx - (sx - C.x) * k; C.y = sy - (sy - C.y) * k; C.s = s;
}

// ---- väggar: raka sträckor mellan hörn och korsningar ---------------------------------------------------------
// en vägg-"sträcka" bryts där en vinkelrät vägg ansluter
function blJoint(k, x, y) {
  // vid punkten (x, y) längs en h-sträcka: finns en v-vägg som ansluter?
  if (k === 'h') return !!(wallAt('v', x, y - 1) || wallAt('v', x, y));
  return !!(wallAt('h', x - 1, y) || wallAt('h', x, y));
}
function blRuns() {
  const out = [], L = G.lot;
  for (let y = 0; y < L.hw.length; y++) { let s = null; for (let x = 0; x <= W; x++) {
    const w = x < W && L.hw[y] && L.hw[y][x];
    if (s != null && (!w || blJoint('h', x, y))) { out.push({ k: 'h', c: y, a0: s, a1: x }); s = null; }
    if (w && s == null) s = x;
  } }
  for (let x = 0; x < (L.vw[0] || []).length; x++) { let s = null; for (let y = 0; y <= LOT_H; y++) {
    const w = y < LOT_H && L.vw[y] && L.vw[y][x];
    if (s != null && (!w || blJoint('v', x, y))) { out.push({ k: 'v', c: x, a0: s, a1: y }); s = null; }
    if (w && s == null) s = y;
  } }
  return out;
}
const blSeg = (r, a) => r.k === 'h' ? ['h', a, r.c] : ['v', r.c, a];
function blRunAt(wx, wy) {
  let best = null, bd = .35;
  for (const r of blRuns()) {
    const [p, q] = r.k === 'h' ? [wx, wy] : [wy, wx];
    if (p < r.a0 - .1 || p > r.a1 + .1) continue;
    const d = Math.abs(q - r.c); if (d < bd) { bd = d; best = r; }
  }
  return best;
}

// ---- rita ---------------------------------------------------------------------------------------------------
function blDraw() {
  const cv = $('#bygg canvas.b2'); if (!cv || !G) return;
  const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  if (!BL.cam) blFit(cv);
  const c = cv.getContext('2d'), C = BL.cam, s = C.s, L = G.lot;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  c.save(); c.translate(C.x, C.y); c.scale(s, s);
  // tomten, gatan och rutnätet
  c.fillStyle = '#d4e8c2'; c.fillRect(0, 0, W, LOT_H); c.fillStyle = '#cfcdd6'; c.fillRect(0, LOT_H, W, 1);
  if (LV > 0) { const F = lvLot(LV - 1).floor; c.fillStyle = 'rgba(120,128,150,.25)'; for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) if (F[y][x] >= 0) c.fillRect(x, y, 1, 1); }
  for (let y = 0; y < LOT_H; y++) for (let x = 0; x < W; x++) { const k = L.floor[y][x]; if (k >= 0 && FLOORS[k]) { c.fillStyle = FLOORS[k].c[0]; c.fillRect(x - .01, y - .01, 1.02, 1.02); } }
  c.lineWidth = 1 / s; c.strokeStyle = 'rgba(0,0,0,.12)'; c.beginPath();
  for (let x = 0; x <= W; x++) { c.moveTo(x, 0); c.lineTo(x, LOT_H); } for (let y = 0; y <= LOT_H; y++) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
  // möblerna ovanifrån: egen färg, framsidan som ett streck, väggföremål som en list mot väggen
  c.lineWidth = .04;
  const selId = BL.sel && (BL.sel.k === 'mob' || BL.sel.k === 'obj') ? BL.sel.id : null, rk = o => o.id === selId ? 3 : OBJ[o.t] && OBJ[o.t].walk ? 0 : OBJ[o.t] && OBJ[o.t].wall ? 2 : 1;
  for (const o of G.objs.slice().sort((a, b) => rk(a) - rk(b))) { const D = OBJ[o.t]; if (!onLv(o, LV) || o.hidden || !D || D.stair || D.lift) continue; const t = objTiles(o); if (!t.length) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of t) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a + 1); y1 = Math.max(y1, b + 1); }
    const col = D.cols[(o.c || 0) % D.cols.length] || '#ccc', ix = BL.tab === 'mobler' ? .06 : .12;
    const sel = BL.sel && (BL.sel.k === 'mob' || BL.sel.k === 'obj') && BL.sel.id === o.id, moving = sel && BL.pv && (BL.pv.mob || BL.pv.foot);
    c.globalAlpha = moving ? .25 : BL.tab === 'mobler' ? 1 : D.walk ? .35 : .7; c.fillStyle = D.walk ? col : shade(col, .45); c.strokeStyle = 'rgba(43,43,54,.55)';
    if (sel && !moving) { c.save(); c.shadowColor = 'rgba(40,220,160,.95)'; c.shadowBlur = 18; c.fillStyle = '#8ff0cf'; c.fillRect(x0 + .02, y0 + .02, x1 - x0 - .04, y1 - y0 - .04); c.restore(); }
    if (D.wall) { const r = o.r & 3, th = .22, R = [[x0 + .1, y0, x1 - x0 - .2, th], [x1 - th, y0 + .1, th, y1 - y0 - .2], [x0 + .1, y1 - th, x1 - x0 - .2, th], [x0, y0 + .1, th, y1 - y0 - .2]][r]; c.fillRect(...R); c.strokeRect(...R); }
    else { c.beginPath(); c.roundRect ? c.roundRect(x0 + ix, y0 + ix, x1 - x0 - 2 * ix, y1 - y0 - 2 * ix, .12) : c.rect(x0 + ix, y0 + ix, x1 - x0 - 2 * ix, y1 - y0 - 2 * ix); c.fill(); c.stroke(); if (!D.walk && typeof bmFront === 'function') bmFront(c, x0 + ix - .08, y0 + ix - .08, x1 - x0 - 2 * ix + .16, y1 - y0 - 2 * ix + .16, o.r); }
    if (!D.walk || BL.tab === 'mobler') blIcon(c, o.t, o.c || 0, x0, y0, x1 - x0, y1 - y0);
    if (sel && !moving) { c.save(); c.globalAlpha = 1; c.fillStyle = 'rgba(60,220,170,.35)'; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.shadowColor = 'rgba(40,220,160,1)'; c.shadowBlur = 14; c.strokeStyle = '#18b885'; c.lineWidth = .14; c.strokeRect(x0 + .02, y0 + .02, x1 - x0 - .04, y1 - y0 - .04); c.restore(); c.lineWidth = .04; }
    c.globalAlpha = 1; }
  if (typeof nbDraw2d === 'function') nbDraw2d(c);   // röd ram runt möbler som inte går att nå (natbarhet.js)
  // markerat rum
  if (BL.sel && BL.sel.k === 'room' && ROOMINFO[BL.sel.id]) { c.fillStyle = 'rgba(63,143,122,.25)'; for (const [x, y] of ROOMINFO[BL.sel.id].tiles) c.fillRect(x, y, 1, 1); }
  // väggar, dörrar, fönster
  const seg = (k, x, y) => { c.moveTo(x, y); c.lineTo(k === 'h' ? x + 1 : x, k === 'h' ? y : y + 1); };
  const all = []; for (const k of ['h', 'v']) { const A = k === 'h' ? L.hw : L.vw; for (let y = 0; y < A.length; y++) for (let x = 0; x < (A[y] || []).length; x++) if (A[y][x]) all.push([k, x, y, A[y][x][0]]); }
  c.lineCap = 'square'; c.strokeStyle = '#2b2b36'; c.lineWidth = .2; c.beginPath(); for (const [k, x, y, t] of all) if (t !== 2 && t !== 3) seg(k, x, y); c.stroke();
  c.lineCap = 'butt'; c.strokeStyle = '#2b2b36'; c.lineWidth = .2; c.beginPath(); for (const [k, x, y, t] of all) if (t === 3) seg(k, x, y); c.stroke();
  c.strokeStyle = '#9fd6f4'; c.lineWidth = .1; c.beginPath(); for (const [k, x, y, t] of all) if (t === 3) seg(k, x, y); c.stroke();
  c.strokeStyle = '#e2553f'; c.lineWidth = .05; c.beginPath();
  for (const [k, x, y, t] of all) if (t === 2) { if (k === 'h') { c.moveTo(x, y); c.lineTo(x, y - .9); c.moveTo(x + .9, y); c.arc(x, y, .9, 0, -Math.PI / 2, true); } else { c.moveTo(x, y); c.lineTo(x + .9, y); c.moveTo(x, y + .9); c.arc(x, y, .9, Math.PI / 2, 0, true); } }
  c.stroke();
  // markerad vägg
  if (BL.sel && BL.sel.k === 'wall') { const r = BL.sel.run; c.strokeStyle = '#3f8f7a'; c.lineWidth = .34; c.lineCap = 'round'; c.beginPath(); if (r.k === 'h') { c.moveTo(r.a0, r.c); c.lineTo(r.a1, r.c); } else { c.moveTo(r.c, r.a0); c.lineTo(r.c, r.a1); } c.stroke(); }
  // förhandsvisning
  const P = BL.pv;
  if (P && P.rect) { const [x0, y0, x1, y1] = P.rect; c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1); c.strokeStyle = P.bad ? '#e2553f' : '#3f8f7a'; c.lineWidth = .16; c.strokeRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1); }
  if (P && P.segs) { c.strokeStyle = P.rm ? '#e2553f' : '#3f8f7a'; c.lineWidth = .26; c.lineCap = 'round'; c.beginPath(); for (const [k, x, y] of P.segs) seg(k, x, y); c.stroke(); }
  if (P && P.line) { const [[ax, ay], [bx, by]] = P.line; c.strokeStyle = '#3f8f7a'; c.lineWidth = .14; c.setLineDash([.3, .2]); c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]); }
  if (BL.chain) { c.fillStyle = '#3f8f7a'; c.beginPath(); c.arc(BL.chain[0], BL.chain[1], .22, 0, 7); c.fill(); }
  const RU = BL.ruler; if (RU) { c.strokeStyle = '#e07a3a'; c.lineWidth = .08; c.beginPath(); c.moveTo(...RU[0]); c.lineTo(...RU[1]); c.stroke(); c.fillStyle = '#e07a3a'; for (const p of RU) { c.beginPath(); c.arc(p[0], p[1], .14, 0, 7); c.fill(); } }
  if (typeof blHookDraw === 'function') blHookDraw(c, s);
  c.restore();
  // texter i skärmpixlar
  const pill = (txt, x, y, bg = 'rgba(255,255,255,.9)', fg = '#2b2b36', fs = 12, bold = false) => {
    c.font = `${bold ? '700 ' : ''}${fs}px system-ui, sans-serif`; const tw = c.measureText(txt).width + 10;
    c.fillStyle = bg; c.beginPath(); c.roundRect ? c.roundRect(x - tw / 2, y - fs * .8, tw, fs * 1.6, fs * .8) : c.rect(x - tw / 2, y - fs * .8, tw, fs * 1.6); c.fill();
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + .5);
  };
  // rumsnamn och yta
  for (const k in ROOMINFO) {
    if (k === '0') continue; const tl = ROOMINFO[k].tiles; if (!tl.length || tl.length > 180) continue;
    if (!tl.some(([x, y]) => L.floor[y] && L.floor[y][x] >= 0)) continue;
    let cx = 0, cy = 0; for (const [x, y] of tl) { cx += x + .5; cy += y + .5; } cx /= tl.length; cy /= tl.length;
    const [sx, sy] = blToS(cx, cy), n = blRoomName(+k, tl);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(43,43,54,.85)'; c.font = `700 ${clamp(s * .38, 10, 18)}px system-ui, sans-serif`; c.fillText(n, sx, sy - 7);
    c.font = `${clamp(s * .3, 9, 14)}px system-ui, sans-serif`; c.fillStyle = 'rgba(43,43,54,.65)'; c.fillText(blM2(tl.length), sx, sy + 9);
  }
  // vägglängder
  if (BL.mat) for (const r of blRuns()) {
    const n = r.a1 - r.a0; if (n * s < 26) continue;
    const m = (r.a0 + r.a1) / 2, [sx, sy] = r.k === 'h' ? blToS(m, r.c) : blToS(r.c, m);
    pill(blM(n), sx, sy, 'rgba(255,255,255,.92)', '#2b2b36', 11);
  }
  if (P && P.lab) { const [sx, sy] = blToS(...P.lab[1]); pill(P.lab[0], sx, sy - 20, '#3f8f7a', '#fff', 13, true); }
  if (RU) { const d = Math.hypot(RU[1][0] - RU[0][0], RU[1][1] - RU[0][1]); const [sx, sy] = blToS((RU[0][0] + RU[1][0]) / 2, (RU[0][1] + RU[1][1]) / 2); pill(blM(d), sx, sy - 16, '#e07a3a', '#fff', 13, true); }
}
// möbelns bild (samma som i katalogen) inpassad i rutan
function blIcon(c, t, col, x, y, w, h) {
  if (typeof thumb !== 'function' || BL.cam.s * Math.min(w, h) < 14) return;
  const k = t + ':' + col; if (!thumbCache.has(k)) { try { thumb(t, col); } catch (e) { return; } }
  const im = thumbCache.get(k); if (!im) return;
  const z = Math.min(w, h) * .95; c.drawImage(im, x + (w - z) / 2, y + (h - z) / 2, z, z);
}
function blRoomName(id, tl) {
  const set = new Set(tl.map(([x, y]) => y * W + x)), cats = {};
  for (const o of G.objs) { if (objLv(o) !== LV || !OBJ[o.t]) continue; const [ox, oy] = objCenter(o); if (set.has(Math.floor(oy) * W + Math.floor(ox))) { const c = OBJ[o.t].cat; cats[c] = (cats[c] || 0) + 1; } }
  const best = Object.keys(cats).filter(c => BL_NAMN[c]).sort((a, b) => cats[b] - cats[a])[0];
  return best ? BL_NAMN[best] : tl.length <= 4 ? 'Hall' : 'Rum';
}

// ---- popup för markerat ---------------------------------------------------------------------------------------
function blPopHtml(html, row) {
  const box = $('#bygg'); let p = box.querySelector('.bl-pop'); if (!p) { box.insertAdjacentHTML('beforeend', '<div class="bl-pop"></div>'); p = box.querySelector('.bl-pop'); }
  p.classList.toggle('row', !!row); p.innerHTML = html; const bot = box.querySelector('.bl-bot');
  const side = !row && blLand(); p.classList.toggle('side', side);
  if (side) { p.style.left = 'auto'; p.style.right = '8px'; p.style.top = '52px'; p.style.bottom = 'auto'; p.style.maxHeight = Math.max(120, box.clientHeight - 60 - (bot ? bot.offsetHeight : 0)) + 'px'; return; }
  p.style.left = Math.max(10, (box.clientWidth - p.offsetWidth) / 2) + 'px'; p.style.bottom = ((bot ? bot.offsetHeight : 0) + 6) + 'px';
}
function blPop() {
  const box = $('#bygg'); if (!box) return; const old = box.querySelector('.bl-pop'); old && old.remove();
  const S = BL.sel; if (!S || !BL.cam) return;
  if (typeof blHookPop === 'function' && blHookPop(S)) return;
  if (S.k === 'wall') {
    const r = S.run, n = r.a1 - r.a0;
    blPopHtml(`<b>Vägg ${blM(n)}</b><input id="bl-len" type="number" inputmode="decimal" step="${RUTA_M}" min="${RUTA_M}" value="${n * RUTA_M}"><button id="bl-len-ok">m ✔</button><button id="bl-del">🗑️ Radera</button>`);
    $('#bl-len-ok').onclick = () => blSetLen(r, parseFloat(String($('#bl-len').value).replace(',', '.')));
    $('#bl-len').onkeydown = e => { if (e.key === 'Enter') $('#bl-len-ok').click(); };
    $('#bl-del').onclick = () => { blDelRun(r); };
  } else if (S.k === 'room' && ROOMINFO[S.id]) {
    const tl = ROOMINFO[S.id].tiles;
    blPopHtml(`<b>${blRoomName(S.id, tl)} · ${blM2(tl.length)}</b>${blLocked() ? '' : '<button id="bl-rdel">🗑️ Riv rummet</button><button id="bl-rfl">🌱 Ta bort golvet</button>'}`);
    if (!blLocked()) $('#bl-rdel').onclick = () => blDelRoom(S.id, true); $('#bl-rfl').onclick = () => blDelRoom(S.id, false);
  }
}

// ---- ändringar ------------------------------------------------------------------------------------------------
const blWallOk = (k, x, y) => (k === 'h' ? (y >= 1 && y <= LOT_H - 1 && x >= 0 && x < W) : (x >= 1 && x <= W - 1 && y >= 0 && y < LOT_H));
function blAddWalls(segs) {
  const add = segs.filter(([k, x, y]) => blWallOk(k, x, y) && !wallAt(k, x, y) && !edgeHasObjectAcross(k, x, y) && upperWallOk(k, x, y));
  if (!add.length) return 0; planStart(); for (const [k, x, y] of add) setWall(k, x, y, [1, 0]); return add.length;
}
function blLine(a, b) {
  const ax = Math.round(a[0]), ay = Math.round(a[1]); let bx = Math.round(b[0]), by = Math.round(b[1]);
  if (Math.abs(bx - ax) >= Math.abs(by - ay)) by = ay; else bx = ax;
  const segs = [];
  if (by === ay) for (let x = Math.min(ax, bx); x < Math.max(ax, bx); x++) segs.push(['h', x, ay]);
  else for (let y = Math.min(ay, by); y < Math.max(ay, by); y++) segs.push(['v', ax, y]);
  return { segs: segs.filter(([k, x, y]) => blWallOk(k, x, y)), end: [bx, by], from: [ax, ay] };
}
function blRoomRect(a, b) {
  const x0 = clamp(Math.floor(Math.min(a[0], b[0])), 1, W - 2), x1 = clamp(Math.floor(Math.max(a[0], b[0])), 1, W - 2);
  const y0 = clamp(Math.floor(Math.min(a[1], b[1])), 1, LOT_H - 2), y1 = clamp(Math.floor(Math.max(a[1], b[1])), 1, LOT_H - 2);
  return [x0, y0, x1, y1];
}
function blRoom(a, b) {
  const [x0, y0, x1, y1] = blRoomRect(a, b), fl = UI.build.floor | 0;
  const tiles = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles.push([x, y]);
  const ch = tiles.filter(([x, y]) => G.lot.floor[y][x] < 0 && floorSupported(x, y));
  const segs = []; for (let x = x0; x <= x1; x++) segs.push(['h', x, y0], ['h', x, y1 + 1]); for (let y = y0; y <= y1; y++) segs.push(['v', x0, y], ['v', x1 + 1, y]);
  if (ch.length) { planStart(); for (const [x, y] of ch) G.lot.floor[y][x] = fl; }
  const n = blAddWalls(segs);
  if (!ch.length && !n) return;
  if (LV > 0 && tiles.some(([x, y]) => !floorSupported(x, y))) toast('Golv på övervåningen måste byggas ovanpå golv på våningen under.', '🏗️');
  sfx('click'); toast(`Rum ${blM(x1 - x0 + 1)} × ${blM(y1 - y0 + 1)} = ${blM2(tiles.length)}. Dörrar kommer i ett senare steg i editorn.`, '⬛');
}
function blDelRun(r) {
  planStart(); for (let a = r.a0; a < r.a1; a++) setWall(...blSeg(r, a), 0);
  BL.sel = null; sfx('click'); blAfter();
}
function blDelRoom(id, walls) {
  const tl = ROOMINFO[id] && ROOMINFO[id].tiles; if (!tl) return;
  if (G.objs.some(o => objLv(o) === LV && !OBJ[o.t].wall && objTiles(o).some(([x, y]) => tl.some(([p, q]) => p === x && q === y)))) { toast('Flytta möblerna ur rummet först.', '🛋️'); return; }
  planStart();   for (const [x, y] of tl) G.lot.floor[y][x] = -1;
  if (walls) for (const [x, y] of tl) {
    // väggar mot andra rum behålls, väggar mot ute rivs
    const out = (nx, ny) => !(nx >= 0 && ny >= 0 && nx < W && ny < LOT_H) || ROOM[ny][nx] === 0;
    if (wallAt('h', x, y) && out(x, y - 1)) setWall('h', x, y, 0); if (wallAt('h', x, y + 1) && out(x, y + 1)) setWall('h', x, y + 1, 0);
    if (wallAt('v', x, y) && out(x - 1, y)) setWall('v', x, y, 0); if (wallAt('v', x + 1, y) && out(x + 1, y)) setWall('v', x + 1, y, 0);
  }
  BL.sel = null; sfx('click'); blAfter();
}
// skriv in en exakt längd: sträckan växer eller krymper i den fria änden (annars i slutet)
function blSetLen(r, m) {
  if (!(m > 0)) { toast('Skriv en längd i meter.', '📏'); return; }
  const n = Math.max(1, Math.round(m / RUTA_M)), cur = r.a1 - r.a0; if (n === cur) { blPop(); return; }
  const freeStart = !blJoint(r.k, ...(r.k === 'h' ? [r.a0, r.c] : [r.c, r.a0])) && blJoint(r.k, ...(r.k === 'h' ? [r.a1, r.c] : [r.c, r.a1]));
  const max = r.k === 'h' ? W : LOT_H;
  let a0 = r.a0, a1 = r.a1;
  if (freeStart) a0 = a1 - n; else a1 = a0 + n;
  if (a0 < 0 || a1 > max) { toast('Väggen får inte gå utanför tomten.', '📏'); return; }
  // båda ändarna sitter i andra väggar (ett rum): flytta väggen i slutet i stället, så att rummet ändrar storlek
  if (blJoint(r.k, ...(r.k === 'h' ? [r.a0, r.c] : [r.c, r.a0])) && blJoint(r.k, ...(r.k === 'h' ? [r.a1, r.c] : [r.c, r.a1]))) {
    const ok = r.k === 'h' ? a1 <= W - 1 : a1 <= LOT_H - 1;
    const ends = blRuns().filter(q => q.k !== r.k && q.c === r.a1 && (q.a0 === r.c || q.a1 === r.c));
    if (!ok || !ends.length) { toast('Väggen får inte gå utanför tomten.', '📏'); return; }
    for (const q of ends) blMoveRun(q, a1);
    if (Math.round(m / RUTA_M) * RUTA_M !== m) toast(`Avrundat till ${blM(n)} (rutnätet är ${blM(1)}).`, '📏');
    BL.sel = { k: 'wall', run: { ...r, a1 } }; sfx('click'); blAfter(); return;
  }
  planStart();
  for (let a = Math.min(a0, r.a0); a < Math.max(a1, r.a1); a++) {
    const sg = blSeg(r, a), inside = a >= a0 && a < a1;
    if (inside && !wallAt(...sg) && blWallOk(...sg) && !edgeHasObjectAcross(...sg)) setWall(...sg, [1, 0]);
    if (!inside && wallAt(...sg)) setWall(...sg, 0);
  }
  if (Math.round(m / RUTA_M) * RUTA_M !== m) toast(`Avrundat till ${blM(n)} (rutnätet är ${blM(1)}).`, '📏');
  BL.sel = { k: 'wall', run: { ...r, a0, a1 } }; sfx('click'); blAfter();
}
// flytta en markerad vägg vinkelrätt: anslutande väggar förlängs eller kortas, golvet följer med
function blMoveRun(r, to) {
  const d = to - r.c; if (!d) return r;
  const max = r.k === 'h' ? LOT_H - 1 : W - 1; if (to < 1 || to > max) return r;
  const segs = []; for (let a = r.a0; a < r.a1; a++) segs.push(blSeg(r, a));
  const vals = segs.map(sg => wallAt(...sg));
  const ns = segs.map(([k, x, y]) => k === 'h' ? [k, x, y + d] : [k, x + d, y]);
  if (ns.some((sg, i) => wallAt(...sg) && !segs.some(o => o[1] === sg[1] && o[2] === sg[2])) || ns.some(sg => edgeHasObjectAcross(...sg))) { toast('Det står en vägg eller en möbel i vägen.', '🚫'); return r; }
  const C0 = new Set();
  for (const e of [r.a0, r.a1]) for (const dir of [-1, 1]) { const c = dir < 0 ? r.c - 1 : r.c; if (wallAt(...(r.k === 'h' ? ['v', e, c] : ['h', c, e]))) C0.add(e + ':' + dir); }
  planStart();
  const F = G.lot.floor, ok = (x, y) => x >= 0 && y >= 0 && x < W && y < LOT_H;
  const fl = (x, y) => ok(x, y) ? F[y][x] : -1;
  // golvet: raderna/kolumnerna mellan gammalt och nytt läge
  const lo = Math.min(r.c, to), hi = Math.max(r.c, to);
  for (let a = r.a0; a < r.a1; a++) {
    const [bx, by, ax, ay] = r.k === 'h' ? [a, r.c - 1, a, r.c] : [r.c - 1, a, r.c, a];   // före/efter väggen
    const before = fl(bx, by), after = fl(ax, ay), src = d > 0 ? before : after, other = d > 0 ? after : before;
    for (let t = lo; t < hi; t++) { const [x, y] = r.k === 'h' ? [a, t] : [t, a]; if (!ok(x, y)) continue;
      if (src >= 0 && other < 0) F[y][x] = src;            // rummet växer
      else if (src < 0 && other >= 0) F[y][x] = -1;        // rummet krymper
    }
  }
  segs.forEach(sg => setWall(...sg, 0));
  ns.forEach((sg, i) => setWall(...sg, vals[i]));
  // anslutande väggar i ändarna (läses före ändringen, sedan förlängs eller kortas de)
  const con = [];
  for (const e of [r.a0, r.a1]) for (const dir of [-1, 1]) if (C0.has(e + ':' + dir)) con.push([e, dir]);
  for (const [e, dir] of con) {
    const sg = c => r.k === 'h' ? ['v', e, c] : ['h', c, e];      // segmentet mellan c och c+1
    if (Math.sign(d) === dir) { for (let c = Math.min(r.c, to); c < Math.max(r.c, to); c++) if (wallAt(...sg(c))) setWall(...sg(c), 0); }
    else for (let c = Math.min(r.c, to); c < Math.max(r.c, to); c++) if (blWallOk(...sg(c)) && !wallAt(...sg(c))) setWall(...sg(c), [1, 0]);
  }
  return { ...r, c: to };
}

// ---- pekare ---------------------------------------------------------------------------------------------------
function blWire(cv) {
  const pos = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onwheel = e => { e.preventDefault(); const [sx, sy] = pos(e); blZoom(e.deltaY > 0 ? 1 / 1.15 : 1.15, sx, sy); blDraw(); blPop(); };
  cv.onpointerdown = e => {
    cv.setPointerCapture(e.pointerId); const p = pos(e); BL.ptr.set(e.pointerId, p);
    if (BL.ptr.size === 2) {
      BL.down = null; BL.pv = null; const [a, b] = [...BL.ptr.values()];
      BL.pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], cam: { ...BL.cam } }; blDraw(); return;
    }
    if (BL.ptr.size > 2 || BL.pinch) return;
    const w = blToW(...p), lock = blLocked() && BL.tab === 'bygg';
    BL.down = { p, w, moved: false, pan: e.button === 1 || e.button === 2, cam: { ...BL.cam } };
    const ra = !lock && BL.tool === 'val' && BL.sel && BL.sel.k === 'wall' ? blRunAt(...w) : null;
    if (ra && ra.k === BL.sel.run.k && ra.c === BL.sel.run.c) BL.down.drag = BL.sel.run;
    else if (lock || !BL.tool || BL.tool === 'val' || BL.tool === 'mobel') BL.down.pan = true;
    const hk = typeof blHookDown === 'function' && withLv(viewLv(), () => blHookDown(w, lock));
    if (hk) { BL.down.hook = hk; BL.down.pan = e.button === 1 || e.button === 2; BL.down.drag = null; }
  };
  // flyttar ritas högst en gång per bildruta (pekaren kan skicka flera händelser per bildruta)
  const blDrawSoon = pop => { BL.rafPop = BL.rafPop || pop; if (BL.raf) return; BL.raf = requestAnimationFrame(() => { const p = BL.rafPop; BL.raf = 0; BL.rafPop = false; if (!$("#bygg")) return; blDraw(); if (p) blPop(); }); };
  cv.onpointermove = e => {
    const p = pos(e); if (BL.ptr.has(e.pointerId)) BL.ptr.set(e.pointerId, p);
    if (BL.pinch && BL.ptr.size === 2) {
      const [a, b] = [...BL.ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], P = BL.pinch;
      BL.cam = { ...P.cam, x: P.cam.x + m[0] - P.m[0], y: P.cam.y + m[1] - P.m[1] }; blZoom(d / P.d, m[0], m[1]); blDrawSoon(true); return;
    }
    const D = BL.down; const w = blToW(...p);
    if (!D) { if (BL.tool === 'vagg' && BL.chain && e.pointerType === 'mouse') { const L = blLine(BL.chain, w); BL.pv = { segs: L.segs, lab: [blM(L.segs.length), L.end] }; blDrawSoon(); } return; }
    if (!D.moved && Math.hypot(p[0] - D.p[0], p[1] - D.p[1]) < 8) return;
    if (!D.moved && !D.pan && (D.hook || D.drag)) blBusy(true);
    D.moved = true;
    if (D.hook && !D.pan) { D.hook.move && withLv(viewLv(), () => D.hook.move(w)); blDrawSoon(); return; }
    if (D.pan) { BL.cam.x = D.cam.x + p[0] - D.p[0]; BL.cam.y = D.cam.y + p[1] - D.p[1]; blDrawSoon(true); return; }
    if (D.drag) { const r = D.drag, to = Math.round(r.k === 'h' ? w[1] : w[0]); BL.pv = { segs: Array.from({ length: r.a1 - r.a0 }, (_, i) => r.k === 'h' ? ['h', r.a0 + i, to] : ['v', to, r.a0 + i]), lab: [`${to > r.c ? '+' : ''}${blM(to - r.c)}`, r.k === 'h' ? [(r.a0 + r.a1) / 2, to] : [to, (r.a0 + r.a1) / 2]] }; blDrawSoon(); return; }
    BL.pv = blPreview(D.w, w); blDrawSoon();
  };
  const end = e => {
    BL.ptr.delete(e.pointerId);
    if (BL.pinch) { if (!BL.ptr.size) BL.pinch = null; BL.down = null; return; }
    const D = BL.down; BL.down = null; if (!D) return;
    blBusy(false);
    const w = blToW(...pos(e)); BL.pv = null;
    if (e.type === 'pointercancel' || D.pan) { blDraw(); if (!D.moved && D.pan && e.type !== 'pointercancel') { blTap(w); blAfter(); } return; }
    if (D.hook && !D.pan) { D.hook.end && withLv(viewLv(), () => D.hook.end(w, D.moved)); blAfter(); return; }
    if (D.drag) { if (D.moved) { BL.sel = { k: 'wall', run: blMoveRun(D.drag, Math.round(D.drag.k === 'h' ? w[1] : w[0])) }; } blAfter(); return; }
    if (D.moved) blCommit(D.w, w); else blTap(w);
    blAfter();
  };
  cv.onpointerup = end; cv.onpointercancel = end;
  cv.oncontextmenu = e => e.preventDefault();
}
function blPreview(a, b) {
  const T = BL.tool;
  if (T === 'rum') { const [x0, y0, x1, y1] = blRoomRect(a, b); return { rect: [x0, y0, x1, y1], lab: [`${blM(x1 - x0 + 1)} × ${blM(y1 - y0 + 1)}`, [(x0 + x1 + 1) / 2, y0]] }; }
  if (T === 'vagg') { const L = blLine(a, b); return { segs: L.segs, lab: [blM(L.segs.length), L.end] }; }
  if (T === 'riv') { const L = blLine(a, b); return { segs: L.segs, rm: true }; }
  if (T === 'linjal') { BL.ruler = [blSnapPt(a), blSnapPt(b)]; return null; }
  return null;
}
// måttbandet snäpper till halva rutor
const blSnapPt = p => [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2];
function blCommit(a, b) {
  const T = BL.tool; if (blLocked() && BL.tab === 'bygg') return;
  if (T === 'rum') blRoom(a, b);
  else if (T === 'vagg') { const L = blLine(a, b); if (blAddWalls(L.segs)) sfx('click'); BL.chain = L.end; }
  else if (T === 'riv') { const L = blLine(a, b), rm = L.segs.filter(sg => wallAt(...sg)); if (rm.length) { planStart(); rm.forEach(sg => setWall(...sg, 0)); sfx('click'); } }
  else if (T === 'linjal') BL.ruler = [blSnapPt(a), blSnapPt(b)];
}
function blTap(w) {
  const T = BL.tool, lock = blLocked() && BL.tab === 'bygg';
  if (T === 'vagg' && !lock) {
    const p = [Math.round(w[0]), Math.round(w[1])];
    if (!BL.chain) { BL.chain = p; return; }
    if (p[0] === BL.chain[0] && p[1] === BL.chain[1]) { BL.chain = null; return; }
    const L = blLine(BL.chain, p); if (blAddWalls(L.segs)) sfx('click'); BL.chain = L.end; BL.pv = null; return;
  }
  if (T === 'riv' && !lock) { const r = roomAt(...w); if (r > 0) blDelRoom(r, false); return; }
  if (T === 'val' || lock || T === 'linjal') {
    const run = blRunAt(...w);
    if (run) BL.sel = { k: 'wall', run }; else { const r = roomAt(...w); BL.sel = r > 0 && ROOMINFO[r] ? { k: 'room', id: r } : null; }
    if (lock && BL.sel) BL.sel = BL.sel.k === 'room' ? BL.sel : null;
  }
}

// allt i editorn gäller våningen man tittar på (R.lv), inte bara den som råkar vara aktiv just då
for (const n of ['blUi', 'blDraw', 'blTap', 'blCommit', 'blPreview', 'blPop', 'blSetLen', 'blDelRun', 'blDelRoom', 'blRoom', 'blMoveRun', 'blRuns', 'blRunAt', 'blFit', 'blAfter']) {
  const f = window[n]; window[n] = function () { const a = arguments, t = this; return G && G.lot ? withLv(viewLv(), () => f.apply(t, a)) : f.apply(t, a); };
}
