/* Liv_Sim 2 – Bygga i 3D-vyn (hör till bygglage.js och bygg3d.js).
   Byggverktygen (rita rum, vägg, radera, dörr, fönster, trappa) fungerar i 3D med samma logik som i 2D:
   fingret träffar golvet på våningen man tittar på (b3Ray) och punkten skickas till 2D-verktygen.
   Med ett byggverktyg valt bygger ett finger och två fingrar zoomar och flyttar. Markera snurrar som vanligt,
   och ett tryck väljer väggar, rum, dörrar, fönster och trappor. Förhandsvisningen ritas som genomskinliga block. */
'use strict';

const B3B_TOOLS = ['rum', 'vagg', 'riv', 'dorr', 'fonster', 'trappa'];
const b3bOn = () => BL.view === '3d' && B3B_TOOLS.includes(BL.tool) && (BL.tab === 'ytor' || (BL.tab === 'bygg' && !blLocked()));
// 2D-verktygens krokar frågar efter vyn: låtsas 2D medan de körs
function b3As2d(fn) { const v = BL.view; BL.view = '2d'; try { return fn(); } finally { BL.view = v; } }

// ---- förhandsvisning: rum, väggar, dörrar, fönster och trappor som block ---------------------------------------------
function b3Pv() {
  if (B3.pvg) { if (B3.root) B3.root.remove(B3.pvg); f3Dispose(B3.pvg); B3.pvg = null; }
  const P = BL.pv; if (!P || !B3.root) { B3.dirty = true; return; }
  const g = new THREE.Group(), y0 = viewLv() * B3_WH;
  const box = (x, z, w, d, h, col, op = .5) => { const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, .04), h, Math.max(d, .04)), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.position.set(x + w / 2, y0 + h / 2 + .02, z + d / 2); m.renderOrder = 6; g.add(m); };
  const seg = (k, x, y, col, h = B3_WH * .9) => k === 'h' ? box(x, y - .06, 1, .12, h, col) : box(x - .06, y, .12, 1, h, col);
  const red = 0xe2553f, green = 0x5fbf6f, yellow = 0xffd166;
  if (P.rect) { const [x0, z0, x1, z1] = P.rect; box(x0, z0, x1 - x0 + 1, z1 - z0 + 1, .06, green, .4); }
  if (P.segs) for (const [k, x, y] of P.segs) seg(k, x, y, P.rm ? red : green);
  if (P.seg) { const [k, x, y] = P.seg; seg(k, x, y, P.t === 2 ? red : 0x5bb7ea); }
  if (P.run) { const r = P.run; for (let a = r.a0; a < r.a1; a++) seg(r.k, r.k === 'h' ? a : r.c, r.k === 'h' ? r.c : a, P.bad ? red : yellow); }
  if (P.foot) { const [x, z, w, d] = P.foot; box(x, z, w, d, .08, P.bad ? red : green, .55); }
  if (P.miss) box(P.miss[0] - .2, P.miss[1] - .2, .4, .4, .08, red, .6);
  B3.root.add(g); B3.pvg = g; B3.dirty = true;
}
// scenen byggs om efter varje ändring: då försvinner förhandsvisningen med den
{ const _b = b3Build; b3Build = function () { B3.pvg = null; return _b.apply(this, arguments); }; }

// ---- fingret ----------------------------------------------------------------------------------------------------------
function b3bDown(e) {
  if (e.button !== 0 || !B3.cam) return null;
  if (BL.view === '3d' && BL.tab === 'bygg' && BL.tool === 'val' && BL.sel && !blLocked()) return b3bDrag(e);
  if (!b3bOn()) return null;
  const h = b3Ray(e); if (!h) return null;
  const w0 = h.w, lock = blLocked() && BL.tab === 'bygg';
  const hk = b3As2d(() => blHookDown(w0, lock));          // dörr, fönster och trappa
  const at = e2 => { const h2 = b3Ray(e2); return h2 ? h2.w : null; };
  return {
    move(e2) {
      const w = at(e2); if (!w) return;
      if (hk) { if (hk.move) b3As2d(() => withLv(viewLv(), () => hk.move(w))); }
      else BL.pv = blPreview(w0, w);
      b3Pv();
    },
    end(e2, moved) {
      const w = at(e2) || w0; BL.pv = null;
      if (hk) { if (hk.end) b3As2d(() => withLv(viewLv(), () => hk.end(w, moved))); }
      else if (moved) blCommit(w0, w); else blTap(w);
      b3Pv(); blAfter();
    }
  };
}
{ const _d = bmDown3; bmDown3 = function (e) { return b3bDown(e) || _d.apply(this, arguments); }; }
// tryck i 3D med fliken Bygg och Markera: samma val som ett tryck på ritningen
{ const _t = bmTap3; bmTap3 = function (e) {
  if (BL.tab !== 'bygg') return _t.apply(this, arguments);
  const h = B3.cam && b3Ray(e); if (!h) return;
  BL.pv = null; blTap(h.w); if (BL.sel) sfx('click'); blAfter();
}; }
// två fingrar avbryter ett pågående bygge: ta bort förhandsvisningen också
{ const _g = b3Ghost; b3Ghost = function (g) { const r = _g.apply(this, arguments); if (!g && B3.pvg) { BL.pv = null; b3Pv(); } return r; }; }

// ---- Markera: dra det som är valt (vägg, dörr, fönster, trappa) -----------------------------------------------------------
// I 3D träffar fingret golvet bakom väggen, så en vald vägg tar emot drag inom nästan en ruta från linjen.
function b3bDrag(e) {
  const h = b3Ray(e); if (!h) return null;
  const w0 = h.w, S = BL.sel, at = e2 => { const h2 = b3Ray(e2); return h2 ? h2.w : null; };
  if (S.k === 'wall' && S.run) {
    const r = S.run, [p, q] = r.k === 'h' ? w0 : [w0[1], w0[0]];
    if (p < r.a0 - .3 || p > r.a1 + .3 || Math.abs(q - r.c) > .9) return null;
    const to = w => Math.round(r.k === 'h' ? w[1] : w[0]);
    return {
      move(e2) { const w = at(e2); if (!w) return; const t = to(w); BL.pv = { segs: Array.from({ length: r.a1 - r.a0 }, (_, i) => r.k === 'h' ? ['h', r.a0 + i, t] : ['v', t, r.a0 + i]) }; b3Pv(); },
      end(e2, moved) { const w = at(e2) || w0; BL.pv = null; b3Pv(); if (moved && to(w) !== r.c) BL.sel = { k: 'wall', run: blMoveRun(r, to(w)) }; blAfter(); }
    };
  }
  const hk = b3As2d(() => blHookDown(w0, false));          // vald dörr, fönster eller trappa
  if (!hk || !hk.move) return null;
  return {
    move(e2) { const w = at(e2); if (!w) return; b3As2d(() => withLv(viewLv(), () => hk.move(w))); b3Pv(); },
    end(e2, moved) { const w = at(e2) || w0; BL.pv = null; b3As2d(() => withLv(viewLv(), () => hk.end(w, moved))); b3Pv(); blAfter(); }
  };
}
