// Byter mellan familjens medlemmar på alla sätt (porträtten, Tab) och kollar panel, kamera, våning, menyer och platspanelen i stan. Kör: node tools/test/figurbyte.js
const { starta } = require('./spel');
(async () => {
  const S = await starta({ vp: { width: 412, height: 880 } });
  const fel = await S.p.evaluate(async () => {
    const fel = new Map(), nej = (typ, info) => { const F = fel.get(typ) || { n: 0, ex: info }; F.n++; fel.set(typ, F); };
    const bild = (n = 2) => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); });
    const M = (g, stage, name, relto) => ({ ...newSimDraft(g, stage), name, relto });
    newGame({ sur: 'Prov', members: [M('k', 'vuxen', 'Anna'), M('m', 'vuxen', 'Bo', 'gift'), M('k', 'tonaring', 'Cia', 'barn'), M('m', 'barn', 'Dan', 'barn'), M('k', 'bebis', 'Ebba', 'barn'), M('m', 'aldre', 'Folke', 'forald')] });
    closeModal(); QUIET = true; UI.panel = true; $('#panel').classList.add('open'); setSpeed(0);
    const [anna, bo, cia, dan, ebba, folke] = hh(), stan = (s, p) => { Object.assign(s, { state: 'away', awayKind: 'stad', awayUntil: G.t + 600, trip: { p } }); cityArrive(s); };
    const hemma = () => { for (const s of hh()) { Object.assign(s, { state: 'here', awayKind: null, awayUntil: 0, trip: null, lv: 0 }); clearQueue(s); } TR.peds = TR.peds.filter(p => !p.fam); venueClose(); };
    const punkt = s => { // var figuren syns i världen
      if (s.state !== 'away') { const z = ZOFF; ZOFF = simLv(s) * WALL_H; const p = iso(s.x, s.y, 30); ZOFF = z; return p; }
      const q = TR.peds.find(q => q.fam === s.id); if (q) return iso(q.x, q.y, 30);
      if (s.awayKind === 'stad') { const P = INNE.pos.get(s.id), B = inneB(s.trip.p); return P ? iso(P.x, P.y, 30 + (P.fl | 0) * (B.H || WALL_H)) : null; }
      return null;
    };
    const syns = s => { const p = punkt(s); if (!p) return true; const c = R.camT || R.cam; return Math.abs(p[0] - c.x) * R.cam.z < R.cw / 2 && Math.abs(p[1] - c.y) * R.cam.z < R.ch / 2; };
    const knapp = s => document.querySelector(`#simbar .pbtn[data-id="${s.id}"]`);
    const koll = (a, b, hur) => {
      const x = `${a.name} → ${b.name} (${hur})`;
      if (G.sel !== b.id || selSim() !== b) nej('fel person vald', x);
      if (document.querySelectorAll('#simbar .pbtn.sel').length !== 1 || !knapp(b).classList.contains('sel')) nej('porträttraden markerar fel', x);
      if (!$('#pname').textContent.startsWith(b.name)) nej('panelen visar fel namn', x);
      if (!$('#pport').firstChild || !$('#phead').dataset.k.startsWith(b.id + b.stage)) nej('panelens porträtt är fel', x);
      if (panel.th !== b.id + UI.tab + tabHtml(b)) nej('panelens innehåll är fel', x + ' ' + UI.tab);
      if ($('#pfig') && $('#pfig').hidden === (UI.tab === 'om')) nej('figuren under Om', x);
      if (!$('#pie').hidden) nej('gammal meny ligger kvar', x);
      if (venueSim && venueSim !== b.id) nej('platspanelen visar någon annan', x + ' visar ' + simById(venueSim).name);
      if (INNE.follow && INNE.follow !== b.id) nej('kameran följer någon annan (plats)', x);
      if (R.follow && R.follow.ped) { const q = TR.peds.find(q => q.id === R.follow.ped); if (q && q.fam !== b.id) nej('kameran följer någon annan (gatan)', x); }
      if (!GFX.fp && b.state !== 'away' && R.lv !== simLv(b)) nej('fel våning', x);
      if (!GFX.fp && b.awayKind === 'stad') { const P = INNE.pos.get(b.id), B = inneB(b.trip.p); if (P && B.flNames && bldView(B) !== (P.fl | 0)) nej('fel våning på platsen', x); }
      if (!GFX.fp && !syns(b)) nej('figuren syns inte', x);
    };
    // en rundtur där varje byte a → b sker exakt en gång (Eulerkrets)
    const tur = L => { const kvar = new Map(L.map(a => [a, L.filter(b => b !== a)])), st = [L[0]], ut = []; while (st.length) { const k = kvar.get(st[st.length - 1]); if (k.length) st.push(k.pop()); else ut.push(st.pop()); } return ut.reverse(); };
    const alla = async (lage) => {
      const T = tur(hh()); let i = 0; knapp(T[0]).click(); await bild(2);
      for (let n = 1; n < T.length; n++) {
        const a = T[n - 1], b = T[n]; UI.tab = TABS[i++ % TABS.length][0];
        knapp(b).click(); await bild(2); koll(a, b, lage + ', ett tryck');
        knapp(b).click(); await bild(2); koll(a, b, lage + ', två tryck');
      }
    };
    const tab = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    addLevel(); hemma(); dan.lv = folke.lv = 1; await bild(4); await alla('alla hemma');
    // övervåning, jobb, gata och två platser i stan
    Object.assign(bo, { state: 'away', awayKind: 'work', awayUntil: G.t + 300 });
    stan(anna, 'kafe'); stan(folke, GV.id); folke.trip.gvVisit = G.gv && gvFolk(gvApt(3)) ? 3 : null;
    Object.assign(cia, { state: 'away', awayKind: 'promenad', awayUntil: G.t + 300 });
    if (!famWalker(cia, true, famDest('gym'))) nej('Cia kom inte ut på gatan', '');
    await bild(20); { const P = INNE.pos.get(folke.id), B = inneB(GV.id); if (P && B.flNames) { P.fl = 1; P.tk = null; bldSetView(B, 0); } else nej('Granvägen har inga våningar', ''); }
    await alla('utspridda');
    GFX.fp = true; await bild(5); await alla('förstaperson'); GFX.fp = false; await bild(3);

    // en order går till den som är vald, och den förra behåller sin
    hemma(); await bild(4);
    for (const s of [anna, bo, cia, dan, folke]) { knapp(s).click(); await bild(1); queue(selSim(), A.go(Math.floor(s.x), Math.floor(s.y)), true); }
    for (const s of [anna, bo, cia, dan, folke]) if ([s.cur, ...s.q].filter(a => a && a.user !== false).length !== 1) nej('ordern hamnade hos fel person', s.name);
    // meny öppen när man byter med Tab
    knapp(anna).click(); knapp(anna).click(); await bild(2); simMenu(bo, 200, 300); tab(); await bild(3); koll(anna, bo, 'Tab med öppen meny');
    // en öppen ruta för den förra
    selectSim(anna.id); openDressPicker(anna); tab(); if (selSim() !== anna) nej('Tab byter person bakom en öppen ruta', ''); closeModal();
    // telefonen gäller den valda
    for (const s of [anna, cia, bo]) { selectSim(s.id); telOpen(); telContacts(); if (!$('#mbox').textContent.includes(s.name + ' känner')) nej('telefonen visar fel person', s.name); closeModal(); telClose(); }
    // byte medan telefonen är öppen: sidan följer med (eller telefonen stängs)
    selectSim(anna.id); telOpen(); telContacts(); selectSim(bo.id); await bild(3); if (!$('#modal').hidden && $('#mbox').textContent.includes('Anna känner')) nej('telefonen visar den förra efter bytet', ''); closeModal(); telClose();
    // "Visa X där" väljer också personen
    stan(anna, 'kafe'); selectSim(bo.id); venueOpen(anna.id); await bild(3); koll(bo, anna, 'Visa Anna där'); hemma();
    await bild(20);
    // den valda försvinner: någon annan i familjen tar över
    selectSim(folke.id); despawn(folke); await bild(3); if (!hh().includes(selSim()) || !$('#pname').textContent.startsWith(selSim().name)) nej('ingen tar över efter den valda', '');
    return [...fel].map(([k, F]) => `${k} (${F.n}×), t.ex. ${F.ex}`);
  });
  console.log(fel.length ? 'Fel:\n  ' + fel.join('\n  ') : 'Figurbytet OK');
  const n = await S.klar(); process.exitCode = fel.length || n ? 1 : 0;
})();
