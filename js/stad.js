// ---- Staden förändras: butiker som öppnar och stänger, byggen, renoveringar, flyttar och Lokalbladet ----
// Allt sparas i G.city och ändras en gång per dygn (stadDay), ritas varje bildruta.

const stadDirty = () => { if (typeof cityC !== 'undefined') cityC.key = ''; };
const dayStart = (d = dayOf()) => d * 1440;

// ---- butiksgatan ---------------------------------------------------------------------------------------
const SHOP_TYPES = {
  glass: { n: 'Glassbaren Strut', e: '🍦', col: '#ffc6dd', aw: '#ff7eb6', open: [11, 21], desc: 'Kulglass, mjukglass och milkshakes.' },
  blommor: { n: 'Blomsterhandeln Ros', e: '💐', col: '#d8f0c8', aw: '#5fbf6f', open: [9, 18], desc: 'Buketter, krukväxter och fröer.' },
  bok: { n: 'Bokhandeln Bladet', e: '📖', col: '#efe2c6', aw: '#8a4a3b', open: [10, 19], desc: 'Nya böcker, serier och pussel.' },
  pizza: { n: 'Pizzeria Fornello', e: '🍕', col: '#f7dcc0', aw: '#e2553f', open: [11, 23], desc: 'Stenugnsbakad pizza och sallad.' },
  second: { n: 'Second hand Andra Chansen', e: '👗', col: '#e2d6f2', aw: '#a05bd6', open: [10, 18], desc: 'Begagnade kläder och prylar till fyndpris.' },
  leksak: { n: 'Leksaksaffären Snurr', e: '🧸', col: '#fff0b8', aw: '#3fa7d6', open: [10, 18], desc: 'Leksaker, spel och pyssel.' },
  spel: { n: 'Spelbutiken Pixel', e: '🎮', col: '#cfe0ff', aw: '#5b6cff', open: [11, 20], desc: 'Nya tv-spel att provspela.' },
  bageri: { n: 'Bageriet Vete', e: '🥖', col: '#f4e1c1', aw: '#b5734a', open: [7, 17], desc: 'Nybakat bröd, bullar och tårtor.' },
  frisor: { n: 'Frisören Lugg', e: '💇', col: '#d4f0ee', aw: '#2f8f83', open: [9, 18], desc: 'Klippning och ny frisyr.' }
};
// tre butikslokaler på Butiksgatans tomt (x 47–65)
const SHOP_UNITS = [{ x: 47.4, y: -15, w: 5.4, d: 6.5 }, { x: 53.3, y: -15, w: 5.4, d: 6.5 }, { x: 59.2, y: -15, w: 5.4, d: 6.5 }];
const SHOP_IDS = SHOP_UNITS.map((_, i) => 'butik' + (i + 1));
const shopIdx = p => (p && /^butik\d$/.test(p) ? +p.slice(5) - 1 : -1);
function shops() {
  const C = city();
  if (!C.shops) {
    const ts = Object.keys(SHOP_TYPES).sort(() => Math.random() - .5), d = dayOf();
    C.shops = SHOP_UNITS.map((_, i) => ({ type: ts[i], phase: 'open', since: d - 10, until: d + 4 + rnd(10) + i * 3 }));
  }
  // äldre sparfiler har två butiker: den nya lokalen står ledig (och då kan familjen eller en granne ta den)
  while (C.shops.length < SHOP_UNITS.length) { const d = dayOf(); C.shops.push({ type: '', phase: 'ledig', since: d, until: d + 7 }); try { news('🏗️', 'Butiksgatan har byggts om till tre mindre butiker. Den nya lokalen står ledig!'); } catch (e) { tyst(e); } }
  return C.shops;
}
const shopOf = i => { const u = shops()[i]; return u && u.phase !== 'ledig' ? SHOP_TYPES[u.type] : null; };
const shopNew = u => u.phase === 'open' && dayOf() - u.since < 2;
function shopPlace(i) {
  const U = SHOP_UNITS[i];
  return {
    get n() { const T = shopOf(i); return T ? T.n : 'Tom butikslokal'; },
    get e() { const T = shopOf(i); return T ? T.e : '🔒'; },
    get open() { const T = shopOf(i); return T ? T.open : [24, 24.5]; },
    get desc() {
      const T = shopOf(i), u = shops()[i]; if (!T) return 'Lokalen står tom. Snart flyttar någon ny in!';
      return T.desc + (u.phase === 'rea' ? ' 🏷️ SLUTREA – halva priset, stänger snart!' : shopNew(u) ? ' 🎈 Nyöppnat!' : '');
    },
    x: U.x, y: U.y, w: U.w, d: U.d, shop: i
  };
}
SHOP_IDS.forEach((id, i) => { PLACES[id] = shopPlace(i); ARROW_Z[id] = 120; });
const shopTypeAt = s => { const p = s && s.trip && s.trip.p; const i = shopIdx(p); const T = i >= 0 && shopOf(i); return T ? shops()[i].type : null; };
const shopRea = type => shops().some(u => u.type === type && u.phase === 'rea');
// aktiviteter per butikstyp – priset halveras under slutrean
function shopAct(type, id, D) {
  const base = D.cost || 0;
  CACTS[id] = Object.assign(D, { at: SHOP_IDS, ok: s => shopTypeAt(s) === type && (!D.ok0 || D.ok0(s)) });
  if (base) Object.defineProperty(CACTS[id], 'cost', { get: () => shopRea(type) ? Math.round(base / 2) : base, enumerable: true });
}
Object.assign(MOODLETS, {
  nybok: { n: 'Ny bok att läsa', v: 4, emo: 'glad', dur: 600 },
  nyfrisyr: { n: 'Ny frisyr', v: 6, emo: 'glad', dur: 720 },
  bukett: { n: 'Doftande bukett', v: 4, emo: 'glad', dur: 480 },
  glassdag: { n: 'Glass i solen', v: 4, emo: 'glad', dur: 240 },
  reafynd: { n: 'Gjorde ett reafynd', v: 5, emo: 'glad', dur: 360 },
  nyhetslas: { n: 'Har läst Lokalbladet', v: 2, emo: 'glad', dur: 300 }
});
shopAct('glass', 'sh_glass', { n: 'Äta glass', e: '🍦', dur: 15, cost: 35, eff: { hunger: .8, noje: 1.3 }, anim: 'eat', mood: 'glassdag' });
shopAct('glass', 'sh_shake', { n: 'Dricka milkshake', e: '🥤', dur: 15, cost: 45, eff: { hunger: 1, noje: 1 }, anim: 'eat', sit: 1, meet: .15 });
shopAct('blommor', 'sh_bukett', { n: 'Köpa en bukett', e: '💐', dur: 15, cost: 120, eff: { noje: .4, komfort: .4 }, anim: 'use', mood: 'bukett' });
shopAct('blommor', 'sh_froer', { n: 'Prata växter med florist', e: '🌱', dur: 25, eff: { noje: .3, socialt: .4 }, anim: 'talk', skill: ['tradgard', .6] });
shopAct('bok', 'sh_bladdra', { n: 'Bläddra bland böckerna', e: '📚', dur: 30, eff: { noje: .4, komfort: .3 }, anim: 'read', skill: ['logik', .5] });
shopAct('bok', 'sh_kopbok', { n: 'Köpa en ny bok', e: '📖', dur: 10, cost: 150, eff: { noje: .5 }, anim: 'use', mood: 'nybok', skill: ['logik', 1] });
shopAct('pizza', 'sh_pizza', { n: 'Äta pizza', e: '🍕', dur: 35, cost: 110, eff: { hunger: 2.6, noje: .4, socialt: .2 }, anim: 'eat', sit: 1, meet: .2 });
shopAct('second', 'sh_fynda', { n: 'Fynda kläder', e: '👗', dur: 30, cost: 80, eff: { noje: .7 }, anim: 'walk', mood: 'reafynd' });
shopAct('leksak', 'sh_leksak', { n: 'Prova leksakerna', e: '🧸', dur: 30, eff: { noje: 1.2 }, anim: 'use', kidsOnly: 1 });
shopAct('leksak', 'sh_kopleksak', { n: 'Köpa ett spel', e: '🎲', dur: 10, cost: 90, eff: { noje: .6 }, anim: 'use', mood: 'reafynd' });
shopAct('spel', 'sh_provspel', { n: 'Provspela nya spel', e: '🎮', dur: 35, eff: { noje: 1, socialt: .2 }, anim: 'use', skill: ['logik', .3], meet: .2 });
shopAct('bageri', 'sh_bulle', { n: 'Köpa nybakat', e: '🥐', dur: 15, cost: 40, eff: { hunger: 1.6, noje: .4 }, anim: 'eat', mood: 'stadsfika' });
shopAct('bageri', 'sh_tarta', { n: 'Beställa en tårta', e: '🎂', dur: 10, cost: 180, eff: { noje: .3 }, anim: 'use',
  done: s => { if (typeof addFood === 'function') { try { addFood('tarta'); } catch (e) { tyst(e); } } vlog(s, 'Tårtan blev jättefin!'); } });
shopAct('frisor', 'sh_klipp', { n: 'Klippa sig', e: '💇', dur: 40, cost: 250, eff: { komfort: .4, hygien: .5 }, anim: 'use', sit: 1, mood: 'nyfrisyr', ok0: s => s.stage !== 'bebis',
  done: s => { const pool = HAIRS.map(h => h[0]).filter(h => h !== s.look.hair && h !== 'flint'); s.look.hair = pick(pool); UI.simsKey = ''; const hd = $('#phead'); if (hd) hd.dataset.k = ''; vlog(s, `Ny frisyr: ${HAIRS.find(h => h[0] === s.look.hair)[1].toLowerCase()}!`); } });
// fallback om färdigheten inte finns
for (const k of ['sh_froer']) if (!SKILLS.some(x => x[0] === 'tradgard')) delete CACTS[k].skill;
// scenen inne i butiken
for (const id of SHOP_IDS) SCENE[id] = { floor: (x, y) => (x + y) % 2 ? '#e8e2d6' : '#ddd5c6', wall: '#f4efe6', wall2: '#e6dfd2' };
const shopScene = (c, t, V) => {
  const i = shopIdx(V.p), T = shopOf(i); if (!T) return;
  const type = shops()[i].type;
  drawBox(c, 3.4, 0, 0, 5.9, .9, 30, shade(T.aw, -.1), { top: '#f4f1ea' });
  sign(c, 3, 0, 100, `${T.e} ${T.n}`, '#fff', T.aw, 11);
  const shelf = cols => { for (let k = 0; k < 2; k++) { drawBox(c, 0, 1 + k * 2, 0, .6, 2.6 + k * 2, 70, '#b98a5b'); for (let j = 0; j < 3; j++) for (let b = 0; b < 5; b++) { const [bx, by] = iso(.6, 1.2 + k * 2 + b * .28, 14 + j * 20); c.fillStyle = cols[(b + j + k) % cols.length]; c.fillRect(bx - 3, by - 10, 6, 10); } } };
  const [mx, my] = iso(4.6, .4, 38); c.font = '15px sans-serif'; c.textAlign = 'center';
  const em = { glass: '🍨🍦🍧', blommor: '🌷🌻🌹', bok: '📕📗📘', pizza: '🍕🍕', second: '👚👖🧥', leksak: '🧸🪀🎲', spel: '🎮🕹️', bageri: '🥐🍞🧁', frisor: '✂️💈' }[type];
  c.fillText(em, mx, my);
  if (type === 'bok' || type === 'leksak' || type === 'spel') shelf(['#e2553f', '#3fa7d6', '#5fbf6f', '#f2a541', '#a05bd6']);
  else if (type === 'blommor') for (let k = 0; k < 6; k++) { const px = .5 + (k % 3) * .7, py = 1.5 + Math.floor(k / 3) * 2.5; drawBox(c, px, py, 0, px + .5, py + .5, 14, '#b5734a'); const [fx, fy] = iso(px + .25, py + .25, 26); c.beginPath(); c.arc(fx, fy, 9, 0, 7); c.fillStyle = ['#ff7eb6', '#f6d04d', '#e2553f', '#fff', '#a05bd6', '#5fbf6f'][k]; c.fill(); }
  else if (type === 'second') for (let k = 0; k < 5; k++) { const [hx, hy] = iso(.4, 1.3 + k * .8, 54); c.fillStyle = ['#a05bd6', '#3fa7d6', '#f2a541', '#e2553f', '#5fbf6f'][k]; c.fillRect(hx - 5, hy, 10, 22); }
  else if (type === 'frisor') { winX(c, .01, 1.5, 4.5, 40, 90, '#d9eef7'); drawBox(c, .6, 2.4, 0, 1.4, 3.2, 26, '#3b3b48'); }
  else if (type === 'pizza') { drawBox(c, .1, 1, 0, 1.3, 2.6, 46, '#a0462f'); const [ox, oy] = iso(1.3, 1.8, 20); c.beginPath(); c.arc(ox, oy, 7, Math.PI, 0); c.fillStyle = `rgba(255,${140 + Math.sin(t * 6) * 40},40,.9)`; c.fill(); }
  else if (type === 'glass' || type === 'bageri') drawBox(c, .2, 1.5, 0, 1.2, 4.5, 30, '#f4f1ea', { top: '#bfe0ff' });
};
for (const id of SHOP_IDS) SCENE_PROPS[id] = shopScene;

// ---- livscykeln: öppet → slutrea → tom lokal → nyöppning ------------------------------------------------
function shopDay() {
  const d = dayOf(), S = shops();
  S.forEach((u, i) => {
    const T = SHOP_TYPES[u.type];
    if (u.phase === 'open' && d >= u.until - 2) { u.phase = 'rea'; news('🏷️', nvar('rea', [`${T.n} har slutrea! Butiken på Butiksgatan stänger om två dagar – allt till halva priset.`, `Allt ska bort hos ${T.n}! Butiken stänger snart och reapriserna är vilda.`, `Sista chansen: ${T.n} på Butiksgatan har utförsäljning innan de stänger.`, `Långa köer till ${T.n}, som säljer ut allt till halva priset inför stängningen.`]), 'stad'); }
    else if (u.phase === 'rea' && d >= u.until) { u.phase = 'ledig'; u.until = d + 1 + rnd(2); news('🔒', nvar('stangt', [`${T.n} har stängt för gott. Lokalen på Butiksgatan står tom.`, `Tack och hej från ${T.n} – butiken har slagit igen och lokalen söker ny hyresgäst.`, `Tomt i skyltfönstret där ${T.n} låg. Vad kommer härnäst?`]), 'stad'); }
    else if (u.phase === 'ledig' && d >= u.until) {
      const taken = S.map(x => x.type), pool = Object.keys(SHOP_TYPES).filter(k => !taken.includes(k));
      u.type = pick(pool); u.phase = 'open'; u.since = d; u.until = d + 8 + rnd(11);
      const N = SHOP_TYPES[u.type]; news('🎈', nvar('oppning', [`Nyöppning på Butiksgatan: ${N.n} slår upp dörrarna idag! ${N.desc}`, `Ballonger och bandklippning när ${N.n} öppnade på Butiksgatan. ${N.desc}`, `${N.n} har öppnat på Butiksgatan och bjuder de första kunderna på kaffe. ${N.desc}`]), 'stad');
    }
  });
}

// ---- byggen ---------------------------------------------------------------------------------------------
const BUILD_DAYS = 3;
function freeSlots() { const used = new Set(households().map(h => h.slot)); return HOME_SLOTS.map((_, i) => i).filter(i => !used.has(i) && !slotLocked(i)); }
function buildDay() {
  const C = city(), d = dayOf();
  if (C.build && d - C.build.day >= BUILD_DAYS) {
    const slot = C.build.slot; C.build = null;
    const sur = ledigtEfternamn(); if (!sur) { stadDirty(); return; }   // inget ledigt namn: tomten blir tom igen
    const st = pick(['ung', 'vuxen', 'vuxen']);
    const a = newSim({ stage: st, role: 'npc', sur }); delete a.x; a.age = rnd(STAGES[st].days); G.npcs.push(a); const fam = [a];
    const b = newSim({ stage: pick(['ung', 'vuxen']), role: 'npc', sur, g: a.g === 'k' ? 'm' : 'k' }); delete b.x; G.npcs.push(b); const r = rel(a, b); r.st = 'gift'; r.f = 70; r.r = 70; r.met = 1; fam.push(b);
    const fewKids = G.npcs.filter(n => ['bebis', 'barn', 'tonaring'].includes(n.stage)).length < 4;
    if (fewKids || chance(.6)) for (let i = 0; i < (fewKids ? 1 + rnd(2) : 1); i++) { const k = newSim({ stage: pick(['barn', 'barn', 'tonaring']), role: 'npc', sur, parents: [a.id, b.id] }); delete k.x; G.npcs.push(k); fam.push(k); }
    C.homes[sur] = slot; moveTruck(slot, 'in');
    news('🏡', nvar('husklart', [`Det nya huset är färdigbyggt! Familjen ${sur} flyttar in idag: ${fam.map(n => n.name).join(', ')}.`, `Byggställningarna är borta och familjen ${sur} har fått nycklarna till sitt nya hus.`, `Inflyttningsfest i det nybyggda huset – familjen ${sur} (${fam.map(n => n.name).join(', ')}) är på plats.`]), 'stad');
    stadDirty();
  } else if (!C.build && d - (C.lastBuild || -9) >= 4 && chance(.3) && stanHarPlats() && ledigtEfternamn()) {
    const free = freeSlots(); if (!free.length) return;
    C.build = { slot: pick(free), day: d }; C.lastBuild = d;
    news('🏗️', nvar('bygge', [`Nu byggs det! Ett nytt hus ska stå klart på en av de tomma tomterna om ${BUILD_DAYS} dagar.`, `Grävskopor på en tom tomt: ett nytt hus ska vara klart om ${BUILD_DAYS} dagar.`, `Bygget har startat – om ${BUILD_DAYS} dagar flyttar en ny familj in i kvarteret.`, `Hammarslag och betongbilar: ännu ett hus växer fram och står klart om ${BUILD_DAYS} dagar.`]), 'stad');
    stadDirty();
  }
}
const buildProg = () => { const B = city().build; return B ? clamp((G.t - dayStart(B.day) - 7 * 60) / ((BUILD_DAYS - 1) * 1440 + 9 * 60), 0, 1) : 0; };
const workHours = () => { const h = hourOf(), wd = weekday(G.t); return h >= 7 && h < 16 && wd >= 1 && wd <= 5; };

// ---- renovering och nya färger --------------------------------------------------------------------------
const HOUSE_PAINTS = [['#e9a37a', 'aprikosfärgat'], ['#a7c7e7', 'ljusblått'], ['#c7e2b2', 'mintgrönt'], ['#f4e1c1', 'gräddvitt'], ['#d9b9e8', 'lavendellila'], ['#f7dd72', 'solgult'], ['#e57368', 'falurött'], ['#8ad6d0', 'turkost'], ['#f4f4f6', 'kritvitt'], ['#7d8796', 'skiffergrått']];
{
  const _hs = homeStyle;
  homeStyle = function (h) { const S = _hs(h), P = G.city && G.city.paint && G.city.paint[h.sur]; if (P) S.wall = P; return S; };
}
function renoDay() {
  const C = city(), d = dayOf(); C.paint = C.paint || {};
  if (C.reno && d >= C.reno.until) {
    const h = famOf(C.reno.sur); C.reno = null;
    if (h) {
      const cur = homeStyle(h).wall, [col, nm] = pick(HOUSE_PAINTS.filter(p => p[0] !== cur));
      C.paint[h.sur] = col; news('🎨', nvar('renklar', [`Familjen ${h.sur} har renoverat klart – huset är nu målat i ${nm}!`, `Nu syns det på långt håll: familjen ${h.sur}s hus har blivit ${nm}.`, `Ställningarna är nedplockade hos familjen ${h.sur}. Det nya ${nm} väcker beundran.`]), 'grannar'); stadDirty();
    }
  } else if (!C.reno && chance(.2)) {
    const h = pick(households()); if (!h) return;
    C.reno = { sur: h.sur, until: d + 2 };
    news('🪜', nvar('renstart', [`Familjen ${h.sur} renoverar huset. Ställningar har satts upp och målarna är på plats.`, `Det skrapas och målas hos familjen ${h.sur} – huset ska få ny färg.`, `Byggställningar runt familjen ${h.sur}s hus. Grannarna gissar redan på färgen.`]), 'grannar');
  }
}

// ---- flyttbilar -----------------------------------------------------------------------------------------
function moveTruck(slot, kind) {
  const C = city(); C.moves = (C.moves || []).filter(m => m.until > G.t && m.slot !== slot);
  const d0 = dayStart(dayOf()) + (G.t - dayStart(dayOf()) > 15 * 60 ? 1440 : 0);
  C.moves.push({ slot, kind, from: d0 + 8 * 60, until: d0 + 15 * 60 });
}
{
  const _hd = hoodDay;
  hoodDay = function () {
    const before = { ...city().homes }; _hd.apply(this, arguments);
    households(); const after = city().homes;
    for (const [sur, slot] of Object.entries(after)) if (before[sur] == null) moveTruck(slot, 'in');
    for (const [sur, slot] of Object.entries(before)) if (after[sur] == null) moveTruck(slot, 'out');
    shopDay(); buildDay(); renoDay();
    if (Object.keys(after).join() !== Object.keys(before).join()) stadDirty();
  };
}

// ---- mark: butiksgatan och byggtomten ---------------------------------------------------------------------
{
  const _bg = buildGrid;
  buildGrid = function () {
    const g = _bg.apply(this, arguments);
    const set = (x, y, col) => { if (x < GX0 || x >= GX1 || y < GY0 || y >= GY1) return; g[(y - GY0) * GNX + (x - GX0)] = col; };
    const L = HOME_SLOTS[SHOP_SLOT];
    for (let y = L.y0; y < L.y1; y++) for (let x = L.x0; x < L.x1; x++) {
      if (y < -16) set(x, y, (x - L.x0) % 3 === 0 && y > -23 ? '#8a8a96' : '#6b6b78');
      else if (y >= -9) set(x, y, (x + y) % 2 ? '#d9d2c4' : '#e3dccf');
      else set(x, y, '#cfc6b8');
    }
    const B = G.city && G.city.build;
    if (B) { const Q = HOME_SLOTS[B.slot]; for (let y = Q.y0; y < Q.y1; y++) for (let x = Q.x0; x < Q.x1; x++) set(x, y, hash(x, y) > .5 ? '#a8835a' : '#9c784f'); }
    return g;
  };
}

// ---- ritning ---------------------------------------------------------------------------------------------
function shopDraw(c, i) {
  const U = SHOP_UNITS[i], u = shops()[i], T = shopOf(i), { x, y, w, d } = U, H = 74;
  const P = PLACES[SHOP_IDS[i]], open = T && isOpen(P), wall = T ? T.col : '#cfcac2';
  drawBox(c, x, y, 0, x + w, y + d, H, wall, { top: '#8a8a96' });
  drawBox(c, x - .05, y - .05, H, x + w + .05, y + d + .05, H + 5, shade(wall, -.25));
  // skyltfönster och dörr
  const win = !T ? '#e8e0c8' : open ? (glow() ? '#ffe2a0' : '#d6efff') : '#6a7290';
  windowY(c, x + .4, x + w * .55, y + d, 8, 48, win, { frame: '#fff' });
  winY(c, x + w * .62, x + w * .62 + 1.1, y + d, 0, 50, '#fff'); winY(c, x + w * .62 + .08, x + w * .62 + 1.02, y + d, 0, 46, open ? shade(T.aw, .2) : '#5a6070');
  windowX(c, x + w, y + 1, y + d - 1, 14, 46, win);
  if (!T) {
    const [tx, ty] = iso(x + w * .3, y + d, 28); c.save(); c.translate(tx, ty); c.rotate(-.12); c.fillStyle = '#e2553f'; c.fillRect(-26, -9, 52, 16); c.fillStyle = '#fff'; c.font = '800 8px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('LEDIG LOKAL', 0, 2); c.restore();
    sign(c, x + w / 2, y + d, H + 12, 'ATT HYRA', '#3b3b48', '#fff', 9); return;
  }
  // markis
  for (let k = 0; k < 6; k++) { const a = x + .2 + k * (w - .4) / 6, b = a + (w - .4) / 6; poly(c, [iso(a, y + d, 56), iso(b, y + d, 56), iso(b, y + d + 1, 47), iso(a, y + d + 1, 47)], k % 2 ? '#fff' : T.aw); }
  sign(c, x + w / 2, y + d, H + 22, `${T.e} ${T.n}`, '#fff', T.aw, 10);
  if (u.phase === 'rea') { const [tx, ty] = iso(x + w * .3, y + d, 30); c.fillStyle = '#e2553f'; c.beginPath(); c.roundRect(tx - 26, ty - 10, 52, 17, 4); c.fill(); c.fillStyle = '#fff'; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('REA −50%', tx, ty + 2); }
  // gatupratare
  const [bx, by] = iso(x + w * .85, y + d + 1.3, 0); c.fillStyle = '#3b3b48'; c.beginPath(); c.moveTo(bx - 7, by); c.lineTo(bx - 4, by - 22); c.lineTo(bx + 4, by - 22); c.lineTo(bx + 7, by); c.closePath(); c.fill();
  c.fillStyle = '#fff'; c.font = '9px sans-serif'; c.textAlign = 'center'; c.fillText(T.e, bx, by - 8);
}
function shopFestive(list, i) {
  const U = SHOP_UNITS[i], u = shops()[i]; if (!shopOf(i) || !shopNew(u)) return;
  const ref = { k: 'place', id: 'butik' + (i + 1) };
  for (const [k, px] of [[0, U.x + .2], [1, U.x + U.w - .2]]) P1(list, ref, px - .2, U.y + U.d + .2, px + .2, U.y + U.d + .6, 120, c => {
    const [sx, sy] = iso(px, U.y + U.d + .4, 0);
    for (let b = 0; b < 3; b++) { const ox = (b - 1) * 7 + Math.sin(R.time * 1.6 + b + k) * 2, oy = -70 - b * 6 - Math.sin(R.time * 2 + b) * 3;
      c.strokeStyle = '#555'; c.lineWidth = .8; c.beginPath(); c.moveTo(sx, sy - 20); c.lineTo(sx + ox, sy + oy + 8); c.stroke();
      c.beginPath(); c.ellipse(sx + ox, sy + oy, 6, 7.5, 0, 0, 7); c.fillStyle = ['#e2553f', '#f6d04d', '#3fa7d6'][(b + k) % 3]; c.fill(); c.strokeStyle = OUT; c.stroke(); }
  });
  const [x0, x1] = [U.x + 1, U.x + U.w - 1];
  P1(list, ref, x0, U.y + U.d, x1, U.y + U.d + .1, 90, c => { const a = iso(x0, U.y + U.d, 73), b = iso(x1, U.y + U.d, 73); c.fillStyle = '#f6d04d'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], b[1] + 11); c.lineTo(a[0], a[1] + 11); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); const m = iso((x0 + x1) / 2, U.y + U.d, 73); c.save(); c.translate(m[0], m[1] + 8); c.transform(1, -.5, 0, 1, 0, 0); c.fillStyle = '#e2553f'; c.font = '800 8px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('NYÖPPNAT!', 0, 0); c.restore(); });
}
{
  const _el = emptyLots;
  emptyLots = function (list) {
    _el.apply(this, arguments);
    shops();
    SHOP_UNITS.forEach((U, i) => P1(list, { k: 'place', id: 'butik' + (i + 1) }, U.x, U.y, U.x + U.w, U.y + U.d + 1.4, 110, c => shopDraw(c, i)));
    // parkering bakom och bänkar, lyktor och blomlådor framför
    const ref = { k: 'deco' }, L = HOME_SLOTS[SHOP_SLOT];
    [[49, -21, '#3fa7d6'], [55, -21, '#e2553f'], [61, -19.5, '#5fbf6f']].forEach(([px, py, col], k) => P1(list, ref, px - .8, py - 1.7, px + .8, py + 1.7, 56, c => carDraw(c, px, py, true, col, k === 1, false, { park: 1, dirt: .2 + k * .15 })));
    for (const lx of [L.x0 + .3, 53.05, 58.95, L.x1 - .3]) P1(list, ref, lx - .1, -7.3, lx + .1, -7.1, 60, c => lamp(c, lx, -7.2));
    for (const fx of [49.2, 61.1]) P1(list, ref, fx - .6, -7.6, fx + .6, -7, 20, c => { drawBox(c, fx - .6, -7.6, 0, fx + .6, -7, 9, '#8a5a3b'); for (let k = 0; k < 4; k++) { const [px, py] = iso(fx - .45 + k * .3, -7.3, 13); c.beginPath(); c.arc(px, py, 3.5, 0, 7); c.fillStyle = seasonOf()[0] === 'vinter' ? '#eef3f7' : ['#ff7eb6', '#f6d04d', '#fff', '#e2553f'][k]; c.fill(); } });
    P1(list, ref, 54.4, -7.9, 55.8, -7.4, 24, c => { drawBox(c, 54.4, -7.9, 6, 55.8, -7.5, 8, '#b5734a'); drawBox(c, 54.4, -7.9, 8, 55.8, -7.8, 16, '#b5734a'); });
    sign2(list, L);
  };
}
function sign2(list, L) { const x = L.x0 + .4, y = -7.6; P1(list, { k: 'deco' }, x - .1, y - .1, x + .1, y + .1, 80, c => { drawBox(c, x - .05, y - .05, 0, x + .05, y + .05, 46, '#3b3b48'); sign(c, x, y, 62, 'BUTIKSGATAN', '#fff', '#2f8f83', 8); }); }

// byggplatsen
function buildPrims(list) {
  const B = city().build; if (!B) return;
  const L = HOME_SLOTS[B.slot], f = L.face, p = buildProg(), ref = { k: 'deco' }, T = R.time, work = workHours();
  const hw = 8, hd = 6, hx = L.x0 + 1.5, hy = f > 0 ? L.y1 - 5.5 - hd : L.y0 + 5;
  // byggstängsel mot gatan
  const fy = f > 0 ? L.y1 - .3 : L.y0 + .3;
  for (let x = L.x0 + .3; x < L.x1 - .5; x += 2) { const x1 = Math.min(L.x1 - .3, x + 2); P1(list, ref, x, fy - .05, x1, fy + .05, 40, c => {
    drawBox(c, x - .05, fy - .05, 0, x + .05, fy + .05, 34, '#9a9aa6'); poly(c, [iso(x, fy, 4), iso(x1, fy, 4), iso(x1, fy, 32), iso(x, fy, 32)], 'rgba(200,210,220,.35)', '#8a8a96', .8);
    c.strokeStyle = 'rgba(120,130,140,.5)'; c.lineWidth = .5; c.beginPath(); for (let k = 1; k < 6; k++) { const a = iso(x + k * (x1 - x) / 6, fy, 4), b = iso(x + k * (x1 - x) / 6, fy, 32); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); }); }
  const sx = L.x0 + 1, sy = fy + (f > 0 ? -.6 : .6);
  P1(list, ref, sx - .1, sy - .1, sx + .1, sy + .1, 90, c => { drawBox(c, sx - .05, sy - .05, 0, sx + .05, sy + .05, 44, '#8a5a3b'); sign(c, sx, sy, 66, `🏗️ NYTT HUS · KLART DAG ${B.day + BUILD_DAYS + 1}`, '#3b3b48', '#f6d04d', 8); });
  // grunden och huset som växer
  if (p < .34) {
    const q = p / .34;
    P1(list, ref, hx, hy, hx + hw, hy + hd, 4, c => { poly(c, [iso(hx, hy, 0), iso(hx + hw, hy, 0), iso(hx + hw, hy + hd, 0), iso(hx, hy + hd, 0)], '#6e5236', '#5a4028'); });
    const mx = hx + hw + 1.6, my = hy + 1.5, mh = 10 + q * 26;
    P1(list, ref, mx - 1.4, my - 1.2, mx + 1.4, my + 1.2, mh, c => { const [cx, cy] = iso(mx, my, 0); c.beginPath(); c.ellipse(cx, cy - mh / 3, 48, mh * .9, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#8a6a44'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); });
    const ex = hx + hw / 2, ey = hy + hd + 1.4;
    P1(list, ref, ex - 1.2, ey - .8, ex + 1.2, ey + .8, 60, c => digger(c, ex, ey, work ? T : 0));
  } else {
    const q = p < .67 ? (p - .34) / .33 : 1, top = 7 + q * 69;
    P1(list, ref, hx, hy, hx + hw, hy + hd, p < .67 ? top : 150, c => {
      drawBox(c, hx - .1, hy - .1, 0, hx + hw + .1, hy + hd + .1, 7, '#b9b2a6');
      if (p < .67) { // regelverk av trä
        c.strokeStyle = '#c9965a'; c.lineWidth = 2.4;
        const posts = []; for (let x = hx; x <= hx + hw + .01; x += 1.6) posts.push([x, hy], [x, hy + hd]); for (let y = hy + 1.5; y < hy + hd; y += 1.5) posts.push([hx, y], [hx + hw, y]);
        c.beginPath(); for (const [px, py] of posts) { const a = iso(px, py, 7), b = iso(px, py, top); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke();
        c.beginPath(); for (const pts of [[[hx, hy], [hx + hw, hy], [hx + hw, hy + hd], [hx, hy + hd], [hx, hy]]]) pts.forEach(([px, py], k) => { const a = iso(px, py, top); k ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]); }); c.stroke();
      } else { // väggar, takstolar och ställning
        const q2 = (p - .67) / .33;
        drawBox(c, hx, hy, 7, hx + hw, hy + hd, 76, '#e6dccb');
        for (let wx = hx + .8; wx + .9 < hx + hw - .4; wx += 1.8) winY(c, wx, wx + .9, hy + hd, 28, 54, q2 > .6 ? '#bfe0ff' : '#4a3b30');
        const ridge = 76 + 46 * Math.min(1, q2 * 1.5);
        c.strokeStyle = '#c9965a'; c.lineWidth = 2.4; c.beginPath();
        for (let x = hx; x <= hx + hw + .01; x += 1.3) { const a = iso(x, hy, 76), m = iso(x, hy + hd / 2, ridge), b = iso(x, hy + hd, 76); c.moveTo(a[0], a[1]); c.lineTo(m[0], m[1]); c.lineTo(b[0], b[1]); }
        const r0 = iso(hx, hy + hd / 2, ridge), r1 = iso(hx + hw, hy + hd / 2, ridge); c.moveTo(r0[0], r0[1]); c.lineTo(r1[0], r1[1]); c.stroke();
        if (q2 > .3) poly(c, [iso(hx + hw, hy, 76), iso(hx + hw, hy + hd / 2, ridge), iso(hx + hw, hy + hd, 76)], '#d9cdb8');
        if (q2 > .5) { const k = Math.min(1, (q2 - .5) * 2.2); poly(c, [iso(hx, hy + hd / 2, ridge), iso(hx + hw * k, hy + hd / 2, ridge), iso(hx + hw * k, hy - .4, 72), iso(hx, hy - .4, 72)], '#8a3a26'); poly(c, [iso(hx, hy + hd / 2, ridge), iso(hx + hw * k, hy + hd / 2, ridge), iso(hx + hw * k, hy + hd + .4, 72), iso(hx, hy + hd + .4, 72)], '#a0462f'); }
        scaffold(c, hx, hx + hw, hy + hd + .45, 80);
      }
    });
    // plankhög och cementblandare
    const px = hx + hw + 1.2, py = hy + hd - 1;
    P1(list, ref, px - .4, py - 1, px + .4, py + 1, 14, c => { for (let k = 0; k < 4; k++) drawBox(c, px - .4, py - 1, k * 3, px + .4, py + 1, k * 3 + 3, k % 2 ? '#d9a46b' : '#c9965a'); });
    const cx = hx + hw + 1.6, cy = hy + hd + 1.2;
    P1(list, ref, cx - .5, cy - .5, cx + .5, cy + .5, 34, c => { drawBox(c, cx - .3, cy - .3, 0, cx + .3, cy + .3, 10, '#555'); const [mx, my] = iso(cx, cy, 22); c.save(); c.translate(mx, my); c.rotate(work ? T * 3 : 0); c.beginPath(); c.ellipse(0, 0, 10, 13, 0, 0, 7); c.fillStyle = '#e2553f'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.fillStyle = '#fff'; c.fillRect(-10, -2, 20, 3); c.restore(); });
  }
  // byggkranen
  const kx = L.x0 + 1.2, ky = f > 0 ? L.y0 + 1.2 : L.y1 - 1.2;
  P1(list, ref, kx - .4, ky - .4, kx + .4, ky + .4, 260, c => crane(c, kx, ky, work ? T * .25 : .6, hx + hw / 2, hy + hd / 2));
  // byggarbetare med hjälm
  if (work) for (let k = 0; k < 3; k++) {
    const ph = T * .35 + k * 2.1, wx = hx + .6 + (Math.sin(ph) * .5 + .5) * (hw - 1.2), wy = hy + hd + .9 + (k === 1 ? .7 : 0), moving = Math.abs(Math.cos(ph)) > .25;
    P1(list, ref, wx - .2, wy - .2, wx + .2, wy + .2, 42, c => person(c, wx, wy, 11 + k * 3, T, { s: 1.8, walk: moving, cloth: '#f28c28', hair: '#f6d04d' }));
  }
}
function digger(c, x, y, T) {
  drawBox(c, x - 1.1, y - .6, 0, x + 1.1, y + .6, 6, '#3b3b48');
  drawBox(c, x - .8, y - .5, 6, x + .7, y + .5, 22, '#f2b632');
  drawBox(c, x - .7, y - .45, 22, x + .1, y + .4, 40, '#f2b632'); winY(c, x - .6, x, y + .4, 26, 38, '#bfe0ff');
  const a = Math.sin(T * 1.4) * .35, [bx, by] = iso(x + .6, y, 24);
  const ex = bx - 26 - Math.cos(a) * 8, ey = by - 34 + Math.sin(a) * 10, kx = ex - 12, ky = ey + 30 + Math.sin(a) * 6;
  c.strokeStyle = '#f2b632'; c.lineWidth = 5; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.lineTo(kx, ky); c.stroke();
  c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
  c.fillStyle = '#555'; c.beginPath(); c.moveTo(kx - 6, ky - 2); c.lineTo(kx + 6, ky - 2); c.lineTo(kx + 3, ky + 7); c.lineTo(kx - 6, ky + 5); c.closePath(); c.fill();
}
function crane(c, x, y, ang, tx, ty) {
  const H = 230, [bx, by] = iso(x, y, 0), [topx, topy] = iso(x, y, H);
  drawBox(c, x - .5, y - .5, 0, x + .5, y + .5, 8, '#8a8a96');
  c.strokeStyle = '#f2b632'; c.lineWidth = 2;
  for (const o of [-6, 6]) { c.beginPath(); c.moveTo(bx + o, by - 6); c.lineTo(topx + o, topy); c.stroke(); }
  c.lineWidth = 1; c.beginPath(); for (let z = 8; z < H; z += 14) { const a = iso(x, y, z), b = iso(x, y, z + 14); c.moveTo(a[0] - 6, a[1]); c.lineTo(b[0] + 6, b[1]); c.moveTo(a[0] + 6, a[1]); c.lineTo(b[0] - 6, b[1]); } c.stroke();
  // bommen pendlar mellan huset och plankhögen
  const s = Math.sin(ang), dx = (tx - x) * (.7 + s * .3), dy = (ty - y) * (.7 - s * .3) + s * 2;
  const [jx, jy] = iso(x + dx, y + dy, H), [cx, cy] = iso(x - dx * .3, y - dy * .3, H);
  c.strokeStyle = '#f2b632'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(jx, jy); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
  drawBox(c, x - dx * .3 - .3, y - dy * .3 - .3, H - 14, x - dx * .3 + .3, y - dy * .3 + .3, H, '#9a9aa6');
  drawBox(c, x - .35, y - .35, H, x + .35, y + .35, H + 14, '#f2b632');
  const hookZ = H - 70 - Math.sin(ang * 2) * 30, [hx, hy] = iso(x + dx * .8, y + dy * .8, hookZ), [hx0, hy0] = iso(x + dx * .8, y + dy * .8, H);
  c.strokeStyle = '#555'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx0, hy0); c.lineTo(hx, hy); c.stroke();
  c.fillStyle = '#c9965a'; c.fillRect(hx - 12, hy, 24, 5); c.strokeStyle = OUT; c.strokeRect(hx - 12, hy, 24, 5);
}
function scaffold(c, x0, x1, y, H) {
  c.strokeStyle = '#9a9aa6'; c.lineWidth = 1.6; c.beginPath();
  for (let x = x0; x <= x1 + .01; x += 1.6) { const a = iso(x, y, 0), b = iso(x, y, H); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  c.stroke();
  for (let z = 30; z <= H; z += 34) { poly(c, [iso(x0, y - .3, z), iso(x1, y - .3, z), iso(x1, y + .3, z), iso(x0, y + .3, z)], '#c9965a', '#8a5a3b', .8); }
  c.strokeStyle = 'rgba(120,120,130,.7)'; c.lineWidth = 1; c.beginPath();
  for (let x = x0; x < x1 - .1; x += 1.6) { const a = iso(x, y, 0), b = iso(Math.min(x1, x + 1.6), y, Math.min(H, 34)); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  c.stroke();
}
// renovering, flyttbilar och barnvagnar
function hoodPrims(list) {
  const C = city(), T = R.time, ref = { k: 'deco' };
  if (C.reno) { const h = famOf(C.reno.sur); if (h) { const q = homeGeo(h), y = q.hy + q.hd + .5, H = q.H1 + 8;
    P1(list, ref, q.hx - .2, y - .35, q.hx + q.hw + .2, y + .35, H, c => { scaffold(c, q.hx - .2, q.hx + q.hw + .2, y, H); const [bx, by] = iso(q.hx + .6, y + .1, 0); c.fillStyle = '#fff'; c.fillRect(bx - 5, by - 9, 10, 9); c.fillStyle = HOUSE_PAINTS[q.S.seed % HOUSE_PAINTS.length][0]; c.fillRect(bx - 5, by - 9, 10, 3); });
    if (workHours()) { const px = q.hx + 1 + (Math.sin(T * .3) * .5 + .5) * (q.hw - 2), z = 30 + 34 * (Math.floor(T / 9) % Math.max(1, Math.floor(H / 34))); P1(list, ref, px - .2, y + .2, px + .2, y + .6, z + 40, c => { const [ox, oy] = iso(0, 0, 0), [zx, zy] = iso(0, 0, z); c.save(); c.translate(zx - ox, zy - oy); person(c, px, y + .4, 7, T, { s: 1.7, cloth: '#fff', hair: '#e2553f' }); c.restore(); }); } } }
  for (const m of C.moves || []) {
    if (G.t < m.from || G.t > m.until) continue;
    const L = HOME_SLOTS[m.slot]; if (!L) continue;
    const ty = L.face > 0 ? L.y1 + 2 : L.y0 - 2, tx = (L.x0 + L.x1) / 2, ref2 = { k: 'deco' };
    P1(list, ref2, tx - 3.6, ty - .9, tx + 2.7, ty + .9, 110, c => movingVan(c, tx, ty));
    const by = L.face > 0 ? L.y1 - 1.6 : L.y0 + 1.6;
    for (let k = 0; k < 4; k++) { const bx = tx - 7.2 + k * .7 - (k > 1 ? .3 : 0), bz = k === 3 ? 12 : 0; P1(list, ref2, bx - .3, by - .3, bx + .3, by + .3, 24, c => drawBox(c, bx - .3, by - .3, bz, bx + .3, by + .3, bz + 12, '#c9965a', { top: '#d9b07a' })); }
    if (hourOf() < 14) for (let k = 0; k < 2; k++) {
      const ph = (T * .18 + k * .5) % 1, go = ph < .5, f = go ? ph * 2 : 2 - ph * 2, px = tx - 6.4 - k * .5 + (3.1 + k * .1) * (1 - f), py = ty + (by - ty) * f * .9 + (L.face > 0 ? -1 : 1) * .2;
      P1(list, ref2, px - .2, py - .2, px + .2, py + .2, 52, c => { person(c, px, py, 20 + k * 5, T, { s: 1.8, walk: true, cloth: '#3fa7d6' }); if (go === (m.kind === 'out')) drawBox(c, px - .25, py + .1, 28, px + .25, py + .45, 40, '#c9965a', { top: '#d9b07a' }); });
    }
  }
  // barnvagn vid dörren hos familjer med bebis
  for (const h of households()) if (h.members.some(n => n.stage === 'bebis')) {
    const q = homeGeo(h); if (q.f < 0) continue; const x = q.door + 1.6, y = q.hy + q.hd + 1.3;
    P1(list, ref, x - .35, y - .25, x + .35, y + .25, 26, c => pram(c, x, y, q.S.seed));
  }
}
// flyttbilen: lastbilsmodellen (tools/models/lastbil.glb, 7,2 m) står parkerad med fronten åt +x,
// med parkeringsljus och varningsblinkers. Rampen går ner från skåpets bakdörrar.
const MOVE_VAN = { kind: 'lastbil', park: 1, hl: 2.6 };
function movingVan(c, x, y) {
  const r = x - 2.45; // skåpets bakkant
  poly(c, [iso(r, y - .5, 9), iso(r, y + .5, 9), iso(r - 1.1, y + .5, 0), iso(r - 1.1, y - .5, 0)], '#9a9aa6');
  vehDraw(c, x, y, 0, 1, 'lastbil', MOVE_VAN);
}
function pram(c, x, y, seed) {
  const col = ['#3fa7d6', '#ff7eb6', '#5fbf6f', '#3b3b48'][seed % 4];
  for (const wx of [x - .25, x + .25]) for (const wy of [y - .15, y + .15]) { const [cx, cy] = iso(wx, wy, 3); c.beginPath(); c.arc(cx, cy, 3, 0, 7); c.fillStyle = '#2a2a33'; c.fill(); }
  drawBox(c, x - .3, y - .18, 6, x + .3, y + .18, 18, col);
  const [hx, hy] = iso(x - .3, y, 18); c.beginPath(); c.arc(hx + 4, hy - 2, 9, Math.PI, Math.PI * 1.9); c.lineTo(hx + 4, hy - 2); c.closePath(); c.fillStyle = shade(col, -.2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke();
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { buildPrims(list); hoodPrims(list); SHOP_UNITS.forEach((_, i) => shopFestive(list, i)); } catch (e) { console.warn(e); } };
}

// ---- pilar och menyer --------------------------------------------------------------------------------------
{
  const _as = arrowSpots;
  arrowSpots = function () {
    const out = _as.apply(this, arguments), B = G.city && G.city.build;
    if (B && R.cam.z >= .45) { const L = HOME_SLOTS[B.slot]; out.push({ id: 'bygge', e: '🏗️', x: (L.x0 + L.x1) / 2, y: (L.y0 + L.y1) / 2, z: 200, open: true }); }
    return out;
  };
  const _pm = placeMenu;
  placeMenu = function (id, sx, sy) {
    if (id === 'bygge') {
      const B = city().build; if (!B) return;
      const p = buildProg(), st = p < .34 ? 'Grunden grävs ut' : p < .67 ? 'Stommen reses' : 'Väggar och tak kommer på plats';
      showMenu(sx, sy, '🏗️ Bygge pågår', [
        { n: `${st} · ${Math.round(p * 100)} % klart`, e: '🔨', dis: true, fn: () => { } },
        { n: `Huset blir klart dag ${B.day + BUILD_DAYS + 1}. Sen flyttar en ny familj in!`, e: '🏡', dis: true, fn: () => { } },
        { n: workHours() ? 'Byggarna jobbar just nu.' : 'Byggarna jobbar vardagar 7–16.', e: '👷', dis: true, fn: () => { } }
      ]); return;
    }
    return _pm.apply(this, arguments);
  };
  const _cg = canGo;
  canGo = function (s, p) { if (shopIdx(p) >= 0 && !shopOf(shopIdx(p)) && s && s.role === 'hh' && s.state !== 'away') return 'Lokalen står tom just nu.'; return _cg.apply(this, arguments); };
}

// ---- Lokalbladet -------------------------------------------------------------------------------------------
const NEWS_CAT = { blaljus: ['🚓', '👮', '🏃', '🚨', '🔥', '🚑'], familj: ['🕊️', '🍼', '💒', '💕', '🎓', '🎒', '🌅'], stad: ['🏗️', '🏷️', '🎈', '🔒', '🏡'], grannar: [] };
const catOf = e => Object.keys(NEWS_CAT).find(k => NEWS_CAT[k].includes(e)) || 'grannar';
{
  const _nw = news;
  news = function (e, t, cat) { _nw(e, t); const H = hood(); if (H.news[0]) H.news[0].c = cat || catOf(e); };
}
// brott hamnar i tidningen
{
  const _se = sceneEnd;
  sceneEnd = function () {
    const S = crime().scene; _se.apply(this, arguments); if (!S) return;
    const K = SCENE_KINDS[S.k], P = PLACES[S.p]; if (!K || !P) return;
    { const Kn = K.n[0].toUpperCase() + K.n.slice(1); news(S.caught ? '👮' : '🚓', S.caught ? nvar('gripen', [`Polisen grep en misstänkt efter ${K.n} vid ${P.n}.`, `${Kn} vid ${P.n} – polisen var snabbt på plats och grep en person.`, `En person greps efter ${K.n} vid ${P.n}. Vittnen hjälpte polisen.`, `Snabbt ingripande: polisen grep en misstänkt efter ${K.n} vid ${P.n}.`]) : nvar('flydde', [`${Kn} vid ${P.n} – gärningspersonen är fortfarande på fri fot.`, `${Kn} vid ${P.n}. Polisen söker vittnen.`, `Gärningspersonen kom undan efter ${K.n} vid ${P.n}. Tips tas emot av polisen.`, `${Kn} vid ${P.n} – polisen spanar efter en person som sprang därifrån.`]), 'blaljus'); }
  };
  const _ba = brottArrest;
  brottArrest = function () { const had = !!HB; _ba.apply(this, arguments); if (had) news('👮', `Inbrottstjuv gripen på bar gärning hemma hos familjen ${G.name}!`, 'blaljus'); };
  const _be = brottEscaped;
  brottEscaped = function () { const seen = HB && !HB.arrested && HB.seen && (HB.loot.length || HB.cash); _be.apply(this, arguments); if (seen) news('🏃', `Inbrott hos familjen ${G.name} – tjuven kom undan. Polisen efterlyser vittnen.`, 'blaljus'); };
}
const LB_WX = { sol: ['☀️', 'Soligt'], moln: ['☁️', 'Mulet'], regn: ['🌧️', 'Regn'], sno: ['❄️', 'Snöfall'] };
function tidningModal() {
  const H = hood(), d = dayOf(), se = seasonOf(), wx = LB_WX[G.weather] || LB_WX.sol;
  const recent = H.news.filter(n => d - n.d <= 6);
  const top = recent.find(n => n.c === 'blaljus' && d - n.d <= 1) || recent.find(n => n.c === 'stad' && d - n.d <= 1) || recent[0];
  const sec = (cat, title) => { const L = recent.filter(n => n !== top && (n.c || catOf(n.e)) === cat).slice(0, 5); return L.length ? `<div class="lb-sec"><h4>${title}</h4>${L.map(n => `<p><span>${n.e}</span>${esc(n.t)} <small>${d - n.d ? (d - n.d === 1 ? 'igår' : `för ${d - n.d} dagar sedan`) : 'idag'}</small></p>`).join('')}</div>` : ''; };
  const cal = [0, 1, 2].map(k => {
    const dd = d + k, t = dd * 1440, hol = holidayOf(t), evs = typeof evList === 'function' ? evList(dd) : [];
    const items = [...(hol ? [`${hol.e} ${hol.n}`] : []), ...evs.map(([, E]) => `${E.e} ${E.n} · ${PLACES[E.p].n} ${E.h[0]}–${E.h[1]}`)];
    return `<p><b>${k ? (k === 1 ? 'Imorgon' : WEEKDAYS[weekday(t)]) : 'Idag'}:</b> ${items.length ? items.join(' · ') : 'Inget särskilt'}</p>`;
  }).join('');
  const ads = shops().map((u, i) => { const T = shopOf(i), P = PLACES['butik' + (i + 1)]; return T ? `<div class="lb-ad" style="--c:${T.aw}"><b>${T.e} ${T.n}</b><small>${u.phase === 'rea' ? '🏷️ SLUTREA! Allt −50 %' : shopNew(u) ? '🎈 Nyöppnat – välkommen in!' : T.desc}</small><small>Öppet ${P.open[0]}–${P.open[1]}</small></div>` : `<div class="lb-ad" style="--c:#9a9aa6"><b>🔒 Lokal att hyra</b><small>Butiksgatan · ring kommunen</small></div>`; }).join('');
  const C = typeof crime === 'function' ? crime() : null, B = city().build;
  const facts = `${C ? `<p>🛡️ Trygghetsindex: <b>${Math.round(C.safe)}</b>/100</p>` : ''}${B ? `<p>🏗️ Nytt hus byggs · ${Math.round(buildProg() * 100)} % klart</p>` : ''}<p>🏘️ ${households().length} familjer bor i kvarteret</p>`;
  modal(`<div class="lb"><div class="lb-mast"><b>LOKALBLADET</b><small>Nr ${d + 1} · ${WEEKDAYS[weekday(G.t)]} · ${se[2]} ${se[1]} · ${wx[0]} ${wx[1]}</small></div>
    ${top ? `<div class="lb-top"><span>${top.e}</span><h3>${esc(top.t)}</h3></div>` : '<p class="sub">Lugnt i stan. Inga nyheter idag.</p>'}
    <div class="lb-cols">${sec('blaljus', '🚨 Blåljus')}${sec('stad', '🏙️ Stadsnytt')}${sec('grannar', '🏘️ Grannar')}${sec('familj', '👪 Familjen')}
    <div class="lb-sec"><h4>📅 Kalender</h4>${cal}</div><div class="lb-sec"><h4>📊 Stan i siffror</h4>${facts}</div></div>
    <h4 class="lb-adh">Annonser</h4><div class="lb-ads">${ads}</div></div><div class="row end"><button id="ok" class="primary">Lägg ifrån dig tidningen</button></div>`);
  $('#ok').onclick = closeModal;
  const s = selSim(); if (s && s.role === 'hh' && s.state !== 'away' && stageIdx(s) >= 2 && H.readDay !== d) { H.readDay = d; addMood(s, 'nyhetslas'); }
}
{
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph || $('#ph-lb')) return;
    const city0 = $('#ph-city'); const html = '<button id="ph-lb"><span>📰</span>Lokalbladet<small>Dagens nyheter, butiker och kalender</small></button>';
    if (city0) city0.insertAdjacentHTML('afterend', html); else ph.insertAdjacentHTML('afterbegin', html);
    $('#ph-lb').onclick = () => tidningModal();
  };
  const _hm = hoodModal;
  hoodModal = function () {
    _hm.apply(this, arguments);
    if (UI.hoodTab === 'blad' && !$('#hlb')) { const t = $('.chips.tabs'); if (t) { t.insertAdjacentHTML('beforeend', '<button id="hlb">📰 Läs Lokalbladet</button>'); $('#hlb').onclick = () => tidningModal(); } }
  };
  const _mt = minuteTick;
  minuteTick = function () {
    _mt.apply(this, arguments);
    if (minOfDay() === 7 * 60 && hh().some(s => s.state !== 'away')) {
      const H = hood(), fresh = H.news.filter(n => n.d >= dayOf() - 1);
      toast(`Lokalbladet har kommit! ${fresh.length ? fresh[0].e + ' ' + fresh[0].t.split('!')[0].split('.')[0] + '.' : 'Läs det i telefonen.'}`, '📰');
    }
  };
}
