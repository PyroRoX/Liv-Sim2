/* Liv_Sim 2 – byta mellan familjens medlemmar. Allt som hörde till den förra släpper taget innan nästa väljs:
   menyn, kameran som följde någon, platspanelen i stan och telefonens sida. Kameran åker till den nya
   när hen inte syns i bild (annars ligger den kvar, och ett andra tryck centrerar som förut).
   Laddas sist, efter alla andra som lägger till något på selectSim. */
'use strict';

// var i världen figuren syns just nu (null = syns inte, t.ex. på jobbet)
function fbPunkt(s) {
  if (present(s)) { const [x, y] = iso(s.x, s.y, 30); return [x, y - (simLv(s) - (ZOFF ? ZOFF / WALL_H : 0)) * WALL_H]; }
  if (!inneHere(s)) return null;
  const p = innePos(s), P = INNE.pos.get(s.id), B = inneB(s.trip.p);
  return p && iso(p[0], p[1], 30 + (P && B ? (P.fl | 0) * (B.H || WALL_H) + (P.cz || 0) : 0));
}
function fbVisa(s) {
  const p = fbPunkt(s); if (!p) return;
  const c = R.camT || R.cam, kant = 40;
  if (Math.abs(p[0] - c.x) * R.cam.z > R.cw / 2 - kant || Math.abs(p[1] - c.y) * R.cam.z > R.ch / 2 - kant) R.camT = { x: p[0], y: p[1] };
}
{
  const _sel = selectSim;
  selectSim = function (id) {
    const s = simById(id); if (!s || s.role !== 'hh') return;
    const byte = id !== G.sel, plats = venueSim, tel = byte && TEL.open;
    if (byte) {
      hideMenu(); R.follow = null; UI.groundTap = null; INNE.follow = null;
      if (plats && plats !== id) venueClose();
    }
    const r = _sel.apply(this, arguments);
    if (tel) { if (!$('#modal').hidden) closeModal(); else telOpen(); }   // telefonens sida gäller den nya
    const live = UI.mode === 'live' && !GFX.fp;
    if (live && inneHere(s)) { const P = INNE.pos.get(id), B = inneB(s.trip.p); if (P && B && B.flNames) bldSetView(B, P.fl | 0); }
    if (byte && plats && plats !== id && inneHere(s) && venueSim !== id) venueOpen(id);   // panelen var öppen: visa den nyas plats
    if (byte && live && !R.follow && venueSim !== id) fbVisa(s);
    return r;
  };
  // "Visa X där" öppnar platsen och väljer samtidigt den personen
  const _vo = venueOpen;
  venueOpen = function (id) {
    const s = simById(id);
    if (s && s.role === 'hh' && s.awayKind === 'stad' && s.trip && G.sel !== id) { G.sel = id; UI.simsKey = ''; UI.lastPanel = 0; R.follow = null; }
    return _vo.apply(this, arguments);
  };
  // Tab byter person, men inte bakom en öppen ruta
  addEventListener('keydown', e => { if (e.key === 'Tab' && !$('#modal').hidden) e.stopImmediatePropagation(); }, true);
}
