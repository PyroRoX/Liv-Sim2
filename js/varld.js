/* Liv_Sim 2 – världens regler. Kartan delas i zoner per ruta (väg, trottoar, övergångsställe, tomt, park,
   parkering, byggnad, gång, uppfart, terrass, vatten). Varje sorts föremål har regler för var det får stå:
   träd bara på tomt eller i park, minst en ruta från väggar och vägar; lyktstolpar och skyltar bara vid
   trottoarens ytterkant; inget på körbanan utom fordon; aldrig två saker på samma plats.
   När världen byggs flyttas det som står fel till närmaste lediga plats som följer reglerna (eller tas bort),
   och en kontroll loggar alla krockar som finns kvar i konsolen, t.ex. "Träd på trottoar vid 12,4". */
'use strict';

const VZ = { VAG: 1, OVER: 2, TROTT: 3, TOMT: 4, PARK: 5, PARKERING: 6, BYGG: 7, GANG: 8, UPPFART: 9, TERRASS: 10, VATTEN: 11 };
const VZ_N = ['', 'väg', 'övergångsställe', 'trottoar', 'tomt', 'park', 'parkering', 'byggnad', 'gång', 'uppfart', 'terrass', 'vatten'];
const VW = { key: '', z: null, fixed: -1, busy: 0, checked: null, last: [], moved: 0, removed: 0 };
// sorter av föremål
const V_TREE = new Set(['trad', 'gran', 'bjork', 'ek']), V_LAMP = new Set(['gatlykta']);
const V_LOW = new Set(['blommor', 'buske', 'hack', 'sten', 'stubbe', 'ormbunke', 'vass']);          // låga växter och stenar
const V_OVER = new Set(['parasoll', 'macktak', 'entretak', 'paviljong']);                         // tak och parasoll står över annat
const vClass = t => V_TREE.has(t) ? 'trad' : V_LAMP.has(t) ? 'lykta' : V_LOW.has(t) ? 'lag' : 'sak';
const vName = t => OBJ[t] ? OBJ[t].n : t;

// ---- zoner -------------------------------------------------------------------------------------------
const V_COL = {
  '#cdbfa8': VZ.UPPFART, '#6b6b78': VZ.PARKERING, '#8d8d99': VZ.PARKERING, '#7a7a86': VZ.PARKERING,
  '#c9a27a': VZ.TERRASS, '#bf9670': VZ.TERRASS, '#b5865a': VZ.TERRASS
};
const V_GROUND = { asfalt: VZ.PARKERING, parkering: VZ.PARKERING, trall: VZ.TERRASS, plattor: VZ.GANG, grus: VZ.GANG, sand: VZ.GANG };
// gator, trottoarer och sjön ändras aldrig: räknas en gång (255 = mark, avgörs av färgen)
function vFastZon() {
  if (vFastZon.z) return vFastZon.z; const z = new Uint8Array(GNX * GNY).fill(255);
  for (let y = GY0; y < GY1; y++) for (let x = GX0; x < GX1; x++) {
    const out = x < CB.x0 - 1 || x > CB.x1 + 1 || y < CB.y0 - 1 || y > CB.y1 + 1; let k = 255;
    if (isRoadV(x, y) || isRoadH(x, y)) k = (isRoadX(x) && isRoadY(y)) ? VZ.VAG : (isWalkX(x) || isWalkY(y)) && !out ? VZ.OVER : VZ.VAG;
    else if (!out && (isWalkV(x, y) || isWalkH(x, y))) k = VZ.TROTT;
    else if (inLake(x + .5, y + .5)) k = VZ.VATTEN;
    z[(y - GY0) * GNX + (x - GX0)] = k;
  }
  return (vFastZon.z = z);
}
function vBuildZones() {
  const z = vFastZon().slice(), idx = (x, y) => (y - GY0) * GNX + (x - GX0), g = cityC.grid, bas = cityC.bas && cityC.bas.g;
  for (let i = 0; i < z.length; i++) if (z[i] === 255) { const col = g ? g[i] : null; z[i] = !col || (bas && col === bas[i]) ? VZ.TOMT : (V_COL[col] || VZ.GANG); }
  const rect = (x0, y0, x1, y1, k, keep) => { for (let y = Math.floor(y0); y < Math.ceil(y1); y++) for (let x = Math.floor(x0); x < Math.ceil(x1); x++) { if (x < GX0 || x >= GX1 || y < GY0 || y >= GY1) continue; const i = idx(x, y); if (keep && !keep(z[i])) continue; z[i] = k; } };
  // parken och torget
  for (const k of ['park', 'torg']) { const P = PLACES[k]; if (P) rect(P.x, P.y, P.x + P.w, P.y + P.d, VZ.PARK, v => v === VZ.TOMT || k === 'torg'); }
  // markytor som byggnaderna lägger ut (asfalt, trall, plattor) och själva husen
  for (const B of bldAll()) {
    for (const g of B.ground || []) { const k = V_GROUND[g[4]]; if (k) rect(B.x + g[0], B.y + g[1], B.x + g[2], B.y + g[3], k, v => v !== VZ.VAG && v !== VZ.OVER); }
  }
  for (const r of vBuildings()) rect(r.x0 + .3, r.y0 + .3, r.x1 - .3, r.y1 - .3, VZ.BYGG);
  return z;
}
function vZones() { if (!VW.z || VW.key !== cityC.key || VW.zv !== BLD.ver) { VW.key = cityC.key; VW.zv = BLD.ver; VW.z = null; VW.bld = null; VW.z = vBuildZones(); } return VW.z; }
function zoneAt(x, y) { x = Math.floor(x); y = Math.floor(y); if (x < GX0 || x >= GX1 || y < GY0 || y >= GY1) return VZ.TOMT; return (VW.z && VW.key === cityC.key && VW.zv === BLD.ver ? VW.z : vZones())[(y - GY0) * GNX + (x - GX0)]; }

// ---- byggnader och fasta saker som inte kommer från byggsystemets gårdar ------------------------------------
// husens väggar: byggsystemets hus (bldAll), och lediga eller egna hus som ritas utanför listan (grupperade ritbitar)
function vBuildings(extra) {
  if (VW.bld && !extra) return VW.bld;
  const out = [];
  for (const B of bldAll()) if (B.walls !== false && B.w > 0 && B.d > 0) out.push({ id: B.ref && B.ref.id, x0: B.x, y0: B.y, x1: B.x + B.w, y1: B.y + B.d });
  if (extra) {
    const G2 = {};
    for (const p of extra) { if (!p.bld || p.bob || p.bc != null) continue; const k = p.bo != null ? p.bo : p.ref && p.ref.id; if (k == null || out.some(r => r.id === k)) continue; const g = G2[k] || (G2[k] = { id: k, x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1 }); g.x0 = Math.min(g.x0, p.x0); g.y0 = Math.min(g.y0, p.y0); g.x1 = Math.max(g.x1, p.x1); g.y1 = Math.max(g.y1, p.y1); }
    out.push(...Object.values(G2));
  }
  if (!extra) VW.bld = out;
  return out;
}
// trafikljusen i korsningarnas ytterhörn och busshållplatsernas skärmtak (samma platser som trafik.js och folkliv.js ritar)
function vFixed() {
  const out = [];
  for (const { rx, ry } of TR_SIG) for (const [px, py] of TR_POLES(rx, ry)) out.push({ n: 'Trafikljus', k: 'stolpe', x0: px - .15, y0: py - .15, x1: px + .15, y1: py + .15 });
  if (typeof BUS !== 'undefined') for (const st of BUS.stops) { const y = st.d > 0 ? BUS.road + 4.8 : BUS.road - .8; out.push({ n: 'Busshållplats', k: 'sak', x0: st.x - 1, y0: y - .35, x1: st.x + 1.2, y1: y + .35 }); }
  return out;
}

// ---- geometri ----------------------------------------------------------------------------------------------
const vRectD = (x, y, r) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.y0 - y, 0, y - r.y1));
const vOverlap = (a, b, m = 0) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > m && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > m;
// avstånd från en punkt till närmaste ruta av en viss zon (inom rad rutor)
function vNear(x, y, ks, rad = 2) {
  let best = Infinity; const fx = Math.floor(x), fy = Math.floor(y);
  for (let ty = fy - rad; ty <= fy + rad; ty++) for (let tx = fx - rad; tx <= fx + rad; tx++) if (ks.includes(zoneAt(tx, ty))) best = Math.min(best, Math.hypot(Math.max(tx - x, 0, x - tx - 1), Math.max(ty - y, 0, y - ty - 1)));
  return best;
}
// ett gårdsföremåls fotavtryck: träd och lyktor ritas som en smal stam mitt i rutan
function vBox(o) {
  const D = OBJ[o.t], [w, d] = objDims(o), cx = o.x + w / 2, cy = o.y + d / 2;
  if (D && D.fast) { const r = Math.min(.3, w / 2, d / 2); return { x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r, cx, cy }; }
  return { x0: o.x + .1, y0: o.y + .1, x1: o.x + w - .1, y1: o.y + d - .1, cx, cy };
}
const vPlayer = (x, y) => x >= -1.5 && x <= W + 1.5 && y >= -1.5 && y <= H + 1.5;

// finns en byggnad närmare än d (utom own)? Samma svar som Bs.some(vRectD < d), men med ett rutnät över VW.bldX
const vBsIx = new WeakMap();
function vBsNear(Bs, x, y, d, own) {
  if (Bs !== VW.bldX) return Bs.some(r => (own == null || r.id !== own) && vRectD(x, y, r) < d);
  let ix = vBsIx.get(Bs);
  if (!ix) { ix = new Map(); Bs.forEach(r => { for (let gy = Math.floor((r.y0 - 1) / 4); gy <= Math.floor((r.y1 + 1) / 4); gy++) for (let gx = Math.floor((r.x0 - 1) / 4); gx <= Math.floor((r.x1 + 1) / 4); gx++) { const k = gx * 8192 + gy; let a = ix.get(k); if (!a) ix.set(k, a = []); a.push(r); } }); vBsIx.set(Bs, ix); }
  const a = ix.get(Math.floor(x / 4) * 8192 + Math.floor(y / 4)); if (!a) return false;   // d ≤ 1: rutan räcker eftersom husen lagts ut med 1 rutas marginal
  for (const r of a) if ((own == null || r.id !== own) && vRectD(x, y, r) < d) return true;
  return false;
}

// ---- reglerna ----------------------------------------------------------------------------------------------
// returnerar en beskrivning av felet eller '' om föremålet står rätt. own = byggnaden föremålet hör till.
function vRule(t, cx, cy, own) {
  const cl = vClass(t), z = zoneAt(cx, cy), n = vName(t), Bs = VW.bldX || vBuildings();
  if (z === VZ.VATTEN && t !== 'vass') return `${n} i vattnet`;
  if (cl === 'trad') {
    if (z === VZ.TROTT) return 'Träd på trottoar';
    if (z === VZ.VAG || z === VZ.OVER) return 'Träd på väg';
    if (z === VZ.PARKERING) return 'Träd på parkering';
    if (z === VZ.BYGG) return 'Träd i byggnad';
    if (z !== VZ.TOMT && z !== VZ.PARK) return `Träd på ${VZ_N[z]}`;
    if (vNear(cx, cy, [VZ.VAG, VZ.OVER]) < 1) return 'Träd för nära vägen';
    if (vBsNear(Bs, cx, cy, 1)) return 'Träd för nära en vägg';
    return '';
  }
  if (z === VZ.VAG || z === VZ.OVER) return `${n} på väg`;
  if (vBsNear(Bs, cx, cy, .05, own)) return `${n} i byggnad`;
  if (cl === 'lykta') {
    if (z === VZ.PARKERING) return 'Lyktstolpe på parkering';
    if (z === VZ.TERRASS) return 'Lyktstolpe på terrass';
    if (z === VZ.TROTT && vNear(cx, cy, [VZ.VAG, VZ.OVER], 1) < .7) return 'Lyktstolpe mitt på trottoaren';
    return '';
  }
  if (cl === 'lag' && z === VZ.TROTT) return `${n} på trottoar`;
  if (z === VZ.TROTT && vNear(cx, cy, [VZ.VAG, VZ.OVER], 1) < .6) return `${n} mitt på trottoaren`;
  return '';
}

// ---- hinder: allt som redan står i stan ------------------------------------------------------------------
// ritbitar från hus, platser och tjänster (utan gårdsföremålen, de räknas för sig) + trafikljus och hållplatser
function vSandboxPrims() {
  const g = cityC.glow, L = []; cityC.glow = [];
  // husens egna delar (bld/bob) räknas inte som hinder, så de ritas inte här (ca hälften av ombyggnadens tid)
  BLD.utanHus = 1;
  try { homePrims(L); placePrims(L); streetPrims(L); emptyLots(L); } catch (e) { console.warn('varld', e); } finally { cityC.glow = g; BLD.utanHus = 0; }
  return L;
}
// en enkel rutnätsindelning så att sökningen går fort
function vHash() {
  const M = new Map(), key = (x, y) => x * 4096 + y;
  return {
    add(b) { for (let y = Math.floor(b.y0); y <= Math.floor(b.y1); y++) for (let x = Math.floor(b.x0); x <= Math.floor(b.x1); x++) { const k = key(x, y); let a = M.get(k); if (!a) M.set(k, a = []); a.push(b); } },
    // som near, men utan Set: fn(q) får varje föremål en gång och sökningen slutar när fn svarar true
    any(b, m, fn) { const st = ++vHash.st; for (let y = Math.floor(b.y0 - m); y <= Math.floor(b.y1 + m); y++) for (let x = Math.floor(b.x0 - m); x <= Math.floor(b.x1 + m); x++) { const a = M.get(key(x, y)); if (a) for (const q of a) { if (q._vs === st) continue; q._vs = st; if (fn(q)) return true; } } return false; },
    near(b, m) { const s = new Set(); for (let y = Math.floor(b.y0 - m); y <= Math.floor(b.y1 + m); y++) for (let x = Math.floor(b.x0 - m); x <= Math.floor(b.x1 + m); x++) for (const q of M.get(key(x, y)) || []) s.add(q); return s; }
  };
}
vHash.st = 0;
const vGap = (a, b) => Math.hypot(Math.max(a.x0 - b.x1, 0, b.x0 - a.x1), Math.max(a.y0 - b.y1, 0, b.y0 - a.y1));
// fri från annat? träd vill ha luft runt stammen, lyktor står inte tätt
function vFree(H, b, cl, self) {
  const m = cl === 'trad' ? .6 : cl === 'lykta' ? .35 : .15;
  return !H.any(b, Math.max(m, 3), q => {
    if (q === self || q.over) return false;
    const g = vGap(b, q);
    return g < m || (cl === 'lykta' && q.cl === 'lykta' && g < 3) || (cl === 'trad' && q.cl === 'trad' && g < .5);
  });
}

// ---- flytta det som står fel ------------------------------------------------------------------------------
// söker i ringar runt ursprungsplatsen efter närmaste punkt som följer reglerna och är ledig
function vRelocate(H, o, b, own) {
  const cl = vClass(o.t), hw = (b.x1 - b.x0) / 2, hd = (b.y1 - b.y0) / 2;
  for (let r = .5; r <= 4.5; r += .5) {
    const n = Math.max(8, Math.round(r * 8));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, cx = Math.round((b.cx + Math.cos(a) * r) * 4) / 4, cy = Math.round((b.cy + Math.sin(a) * r) * 4) / 4;
      if (vPlayer(cx, cy) || (typeof SHOP_SLOT !== 'undefined' && vInLot(cx, cy, own))) continue;
      if (vRule(o.t, cx, cy, own)) continue;
      // lyktor och skyltar på en trottoar ställs vid ytterkanten
      const nb = { x0: cx - hw, y0: cy - hd, x1: cx + hw, y1: cy + hd, cx, cy, cl };
      if (!vFree(H, nb, cl, b)) continue;
      return nb;
    }
  }
  return null;
}
// inte in på en annan plats tomt (butiker, polis, nya företag): bara i parken, på naturen och på hustomter
function vInLot(x, y, own) {
  if (VW.lots) { for (const [k, L] of VW.lots) if (k !== own && x >= L[0] && x <= L[2] && y >= L[1] && y <= L[3]) return true; return false; }
  for (const k in PLACES) { const P = PLACES[k]; if (k === own || k === 'park') continue; const L = P.lot || [P.x - 1, P.y - 1, P.x + P.w + 1, P.y + P.d + 1]; if (x >= L[0] && x <= L[2] && y >= L[1] && y <= L[3]) return true; }
  return false;
}
function worldFix(L) {
  // platsernas tomter ändras inte under en körning (vInLot)
  VW.lots = []; for (const k in PLACES) { if (k === 'park') continue; const P = PLACES[k]; VW.lots.push([k, P.lot || [P.x - 1, P.y - 1, P.x + P.w + 1, P.y + P.d + 1]]); }
  try { worldFix0(L); } finally { VW.lots = null; }
}
function worldFix0(L) {
  vZones(); const prims = vSandboxPrims(), H = vHash();
  VW.bldX = vBuildings(prims);
  for (const r of VW.bldX) H.add({ ...r, k: 'bygg' });
  for (const f of vFixed()) H.add({ ...f, cl: f.k });
  for (const p of prims) { if (p.bob || p.bld || p.z1 <= 6) continue; H.add({ x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, cl: 'sak' }); }
  // först alla gårdsföremål som står rätt, sedan flyttas resten ett i taget
  const items = [];
  for (const B of L) for (const o of B.oy || []) { if (o.fac || !OBJ[o.t]) continue; const b = vBox(o); b.cl = vClass(o.t); b.over = V_OVER.has(o.t); b.o = o; b.B = B; items.push(b); }
  const bad = [];
  const isSoft = b => b.cl === 'trad' || b.cl === 'lykta' || !!b.B.soft;
  items.sort((a, b) => isSoft(a) - isSoft(b) || (a.cl === 'trad') - (b.cl === 'trad'));
  for (const b of items) {
    // träd och lyktor flyttas om de står fel eller i något annat; annat bara om det bryter mot reglerna
    const own = b.B.ref && b.B.ref.id, soft = b.cl === 'trad' || b.cl === 'lykta' || !!b.B.soft;
    if (vRule(b.o.t, b.cx, b.cy, own) || (soft && !vFree(H, b, b.cl, null))) bad.push(b); else H.add(b);
  }
  let moved = 0, removed = 0;
  for (const b of bad) {
    const own = b.B.ref && b.B.ref.id, nb = vRelocate(H, b.o, b, own);
    if (!nb) { b.o._bort = 1; removed++; continue; }
    b.o.x += nb.cx - b.cx; b.o.y += nb.cy - b.cy; Object.assign(b, nb); H.add(b); moved++;
  }
  for (const B of L) if (B.oy && B.oy.some(o => o._bort)) B.oy = B.oy.filter(o => !o._bort);
  VW.moved = moved; VW.removed = removed;
}

// ---- kontrollen ----------------------------------------------------------------------------------------------
// går igenom allt som står i stan och returnerar en lista med krockar: { msg, x, y }
function worldCheck(prims) {
  vZones(); prims = prims || (cityC.prims || []);
  const out = [], add = (msg, x, y) => out.push({ msg, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
  const Bs = VW.bldX = vBuildings(prims), H = vHash(), items = [];
  for (const B of bldAll()) for (const o of B.oy || []) {
    if (o.fac || !OBJ[o.t]) continue;
    const b = vBox(o); b.cl = vClass(o.t); b.over = V_OVER.has(o.t); b.n = vName(o.t); b.own = B.ref && B.ref.id; b.low = V_LOW.has(o.t);
    const e = vRule(o.t, b.cx, b.cy, b.own); if (e) add(e, b.cx, b.cy);
    items.push(b);
  }
  for (const f of vFixed()) { const b = { ...f, cx: (f.x0 + f.x1) / 2, cy: (f.y0 + f.y1) / 2, cl: f.k, own: '_fast' }; const z = zoneAt(b.cx, b.cy); if (z === VZ.VAG || z === VZ.OVER) add(`${f.n} på väg`, b.cx, b.cy); items.push(b); }
  // ritbitar utanför gårdarna: fordon och annat som står på platserna
  for (const p of prims) {
    if (p.bob || p.bld || p.z1 <= 6) continue;
    const cx = (p.x0 + p.x1) / 2, cy = (p.y0 + p.y1) / 2, own = p.ref && p.ref.id;
    const b = { x0: p.x0 + .05, y0: p.y0 + .05, x1: p.x1 - .05, y1: p.y1 - .05, cx, cy, cl: p.veh ? 'fordon' : 'sak', n: p.veh ? 'Fordon' : 'Sak', own };
    const z = zoneAt(cx, cy);
    if (p.veh) { if (Bs.some(r => vOverlap(b, r, .15))) add('Fordon i byggnad', cx, cy); else if (z !== VZ.PARKERING && z !== VZ.UPPFART && z !== VZ.VAG && z !== VZ.GANG) add(`Fordon på ${VZ_N[z]}`, cx, cy); }
    else if (Bs.some(r => r.id !== own && vOverlap(b, r, .15))) add('Sak i en annan byggnad', cx, cy);
    items.push(b);
  }
  // varje byggnad (inte uthus och områden) ska ha en gång från trottoaren till en dörr
  for (const B of bldAll()) if (B.walls !== false && B.w > 0 && (B.doors || []).length && !vDoorOk(B)) add(`Ingen väg in till ${B.id}`, B.x + B.w / 2, B.y + B.d);
  // två saker på samma plats (inte tak och parasoll, och inte delar av samma plats)
  for (const b of items) H.add(b);
  const seen = new Set();
  for (const a of items) {
    if (a.over) continue;
    for (const b of H.near(a, 0)) {
      if (b === a || b.over || seen.has(b)) continue;
      if (a.own && a.own === b.own && !(a.cl === 'trad' || b.cl === 'trad' || a.cl === 'lykta' || b.cl === 'lykta')) continue;
      if (a.low && b.low) continue;
      if (vOverlap(a, b, .02)) add(`${a.n || a.cl} krockar med ${(b.n || b.cl).toLowerCase()}`, (a.cx + b.cx) / 2, (a.cy + b.cy) / 2);
    }
    seen.add(a);
  }
  return out;
}
// har byggnaden en väg in? från någon ytterdörr längs gång, uppfart, terrass eller parkering ut till en trottoar
const V_PATH = new Set([VZ.GANG, VZ.UPPFART, VZ.TERRASS, VZ.PARKERING, VZ.TROTT, VZ.OVER, VZ.PARK]);
function vDoorOk(B) {
  for (const D of B.doors || []) {
    const sx = D.side === 'e' ? B.x + B.w + .5 : D.side === 'w' ? B.x - .5 : B.x + D.at, sy = D.side === 's' ? B.y + B.d + .5 : D.side === 'n' ? B.y - .5 : B.y + D.at;
    const q = [[Math.floor(sx), Math.floor(sy)]], seen = new Set([q[0].join()]);
    for (let i = 0; i < q.length && i < 600; i++) {
      const [x, y] = q[i], z = zoneAt(x, y);
      if (z === VZ.TROTT || z === VZ.OVER) return true;
      if (i > 0 && !V_PATH.has(z)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (!seen.has(k)) { seen.add(k); q.push([x + dx, y + dy]); } }
    }
  }
  return false;
}
function worldReport(list) {
  VW._last = list;
  if (!list.length) { console.info(`Världen: 0 krockar (${VW.moved} flyttade, ${VW.removed} borttagna saker).`); return; }
  console.groupCollapsed(`Världen: ${list.length} krockar (${VW.moved} flyttade, ${VW.removed} borttagna saker)`);
  for (const e of list) console.warn(`${e.msg} vid ${e.x},${e.y}`);
  console.groupEnd();
}

// ---- gatans detaljer (steg 3) ----------------------------------------------------------------------------
// papperskorgar vid korsningarna, brandposter och elskåp längs trottoarernas ytterkant, cykelställ vid platserna,
// buskar i tomternas hörn, rabatter vid husen och brevlådor vid tomma hus. Står något i vägen flyttas det (soft).
const V_EDGE = .85;
// tomma hus till salu och kvarterets hus (bostad.js)
const vOtherHomes = () => typeof bo === 'function' && G && G.city ? [...Object.keys(bo().vac || {}).map(i => vacantH(i)), ...(typeof stamSlots === 'function' ? stamSlots().map(stamH) : [])] : [];   // trottoarens ytterkant (räknat från gatan)
BLD_LAYOUTS.gatudetaljer = () => {
  const yard = [], at = (t, cx, cy, r = 0, c, ex) => { if (!vPlayer(cx, cy)) yard.push([t, cx - .5, cy - .5, r, c, ex]); };
  // papperskorgar: två hörn i varje korsning, en bit från trafikljuset
  // i T-korsningarna och hörnen i kanten hamnar korgen på den sida där det finns trottoar
  const bins = new Set();
  for (const rx of RX) for (const ry of RY) for (const [x, y] of [[rx === RX_MIN ? rx + 6.5 : rx - 2.5, ry === RY_MIN ? ry + 4 + V_EDGE : ry - V_EDGE], [rx === RX_MAX ? rx - 2.5 : rx + 6.5, ry === RY_MAX ? ry - V_EDGE : ry + 4 + V_EDGE]]) {
    const k = x + ',' + y; if (bins.has(k)) continue; bins.add(k); at('papperskorg', x, y, 0, 0);
  }
  // brandposter och elskåp längs de lodräta gatorna (mellan korsningarna)
  for (const [i, rx] of RX.entries()) for (const ry of RY.filter(q => q !== RY_MAX)) {
    const ny = [...RY].sort((a, b) => a - b).find(q => q > ry), y1 = ny != null ? ny - 1 : CB.y1, mid = (ry + 5 + y1) / 2;
    if (y1 - (ry + 5) < 8) continue;
    at('brandpost', rx - V_EDGE, mid - 2 + (i % 2) * 3, 0, 0);
    at('elskap', rx + 4 + V_EDGE, mid + 2, 0, i % 2);
  }
  // skyltar där man kommer in i ett område
  for (const [x, y, txt, c] of [[RX[0] - 4.5, RY[0] - V_EDGE, 'Centrum', 1], [66.5, RY[0] + 4 + V_EDGE, 'Centrum', 1], [RX[1] - V_EDGE, RY[2] + 6.5, 'Villaområdet', 0], [RX[2] + 4 + V_EDGE, RY[2] + 6.5, 'Villaområdet', 0],
    [RX_MIN + 4 + V_EDGE, RY[0] + 7.5, 'Utkanten', 2], [RX_MAX - V_EDGE, RY[0] + 7.5, 'Utkanten', 2]]) at('skylt', x, y, 0, c, { txt });
  // cykelställ vid platserna dit många cyklar
  for (const [x, y] of [[36.5, 28.6], [-10.5, 28.3], [-44.5, 34.4], [49.5, 23.4], [13.5, 41.8]]) at('cykelstall', x, y, 0, 0);
  // grannhusen: buskar i tomtens främre hörn och rabatter på var sida om gången till dörren
  const homes = [...households(), ...vOtherHomes()];
  for (const h of homes) {
    let q; try { q = homeGeo(h); } catch (e) { continue; }
    const L = q.L, fy = q.f > 0 ? L.y1 - .6 : L.y0 + .6;
    at('buske', L.x0 + .6, fy, 0, h.slot % 3); at('buske', L.x1 - .6, fy, 0, (h.slot + 1) % 3);
    if (q.f > 0) { const y = q.hy + q.hd + .55; at('blommor', q.door - 1.5, y, 0, h.slot % 4); at('blommor', q.door + 1.5, y, 0, (h.slot + 2) % 4); }
    if (!h.members.length) at('postlada', q.drive[0] - .5, q.f > 0 ? L.y1 - .45 : L.y0 + .45, 0, h.slot % 4);
    // djupa trädgårdar (villatomterna norr om Södra gatan) får ett par fruktträd längst bak
    const back = q.f > 0 ? q.hy - L.y0 : L.y1 - (q.hy + q.hd);
    if (back > 10) for (const k of [0, 1]) at('trad', L.x0 + 3 + k * (L.x1 - L.x0 - 6), q.f > 0 ? L.y0 + 2.5 + k * 1.5 : L.y1 - 2.5 - k * 1.5, 0, 0, { s: .85 });
  }
  const B = bldMake({ id: 'gatudetaljer', ref: { k: 'deco' }, x: 0, y: 0, w: 0, d: 0, walls: false, seed: 34, yard }); B.soft = 1; return B;
};

// ---- koppla in -----------------------------------------------------------------------------------------
{
  // fordon som tjänsterna parkerar märks så att kontrollen vet att de får stå på parkeringen
  if (typeof svCar === 'function') { const _sc = svCar; svCar = function (list) { const n = list.length, r = _sc.apply(this, arguments); for (let i = n; i < list.length; i++) list[i].veh = 1; return r; }; }
  // tomma hus till salu får också uppfart och gång till dörren
  const _bg = buildGrid;
  buildGrid = function () {
    const g = _bg.apply(this, arguments);
    const set = (x, y, col) => { if (x < GX0 || x >= GX1 || y < GY0 || y >= GY1 || (x >= 0 && x < W && y >= 0 && y < H)) return; g[(y - GY0) * GNX + (x - GX0)] = col; };
    const rect = (x0, y0, x1, y1, f) => { for (let y = Math.floor(y0); y < Math.ceil(y1); y++) for (let x = Math.floor(x0); x < Math.ceil(x1); x++) set(x, y, typeof f === 'function' ? f(x, y) : f); };
    try { for (const h of vOtherHomes()) homeGround(homeGeo(h), rect); } catch (e) { console.warn('varld vac', e); }
    return g;
  };
  // flytta det som står fel varje gång byggnaderna byggs om
  const _ba = bldAll;
  bldAll = function () {
    const L = _ba.apply(this, arguments);
    // medan den gamla staden visas (stadBit i city.js) får rättningen vänta till nästa bildruta, så att allt inte hamnar i en
    if (R.ritar && cityC.old && !cityC.prims && !GFX.fp && !VW.busy) { if (VW.nyVer !== BLD.ver) { VW.nyVer = BLD.ver; VW.nyBild = R.ritar; } if (VW.nyBild === R.ritar) return L; }
    if (VW.fixed !== BLD.ver && !VW.busy && cityC.grid) {
      VW.busy = 1; VW.fixed = BLD.ver; VW.fixBild = R.ritar;
      try { VW.z = null; VW.bldX = null; worldFix(L); VW.z = null; } catch (e) { console.warn('worldFix', e); } finally { VW.busy = 0; }
    }
    return L;
  };
  // kontrollen körs när världen (stadens fasta saker) har byggts
  const _np = neighborPrims;
  neighborPrims = function (list) {
    _np.apply(this, arguments);
  };
  // krockkontrollen (ca 20 ms) körs först när någon läser VW.last, t.ex. tools/test/krockar.js, inte vid varje ombyggnad av stan
  Object.defineProperty(VW, 'last', { configurable: true, get() {
    if (cityC.prims && VW.checked !== cityC.prims) { VW.checked = cityC.prims; try { worldReport(worldCheck(cityC.prims)); } catch (e) { console.warn('worldCheck', e); } }
    return VW._last || [];
  } });
}
