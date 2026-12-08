/* Liv_Sim 2 – minnen: livets viktiga ögonblick sparas automatiskt med en liten bild och samlas i ett minnesalbum. */
'use strict';

const MEM_MAX = 300, SNAP_MAX = 48;
function mems() { if (!G.mem) G.mem = []; return G.mem; }
function firsts(s) { if (!s.firsts) s.firsts = {}; return s.firsts; }
const gn = n => /[sxz]$/i.test(n) ? n : n + 's';
const seasonTxt = t => { const S = seasonOf(t); return `${S[2]} ${S[1]}`; };

// liten ögonblicksbild runt figuren ur spelets canvas
function snapAt(x, y) {
  try {
    if (!R.cv || !R.cw || document.hidden) return null;
    const [px, py] = iso(x, y, 0), z = R.cam.z;
    const sx = (px - R.cam.x) * z + R.cw / 2, sy = (py - R.cam.y) * z + R.ch / 2 - 34 * z;
    if (sx < 40 || sy < 40 || sx > R.cw - 40 || sy > R.ch - 40) return null;
    const w = 170 * z, h = 128 * z, k = R.cv.width / R.cw;
    const c = document.createElement('canvas'); c.width = 128; c.height = 96;
    const g = c.getContext('2d'); g.fillStyle = '#9fd47a'; g.fillRect(0, 0, 128, 96);
    g.drawImage(R.cv, (sx - w / 2) * k, (sy - h / 2) * k, w * k, h * k, 0, 0, 128, 96);
    return c.toDataURL('image/jpeg', .62);
  } catch (e) { return null; }
}
function memory(sims, e, txt, o = {}) {
  sims = (Array.isArray(sims) ? sims : [sims]).filter(Boolean);
  if (!sims.length || !G) return null;
  const at = o.at || sims.find(s => s.state === 'here' && s.x != null);
  const m = { id: ++G.nid, sids: sims.map(s => s.id), t: G.t, e, txt, k: o.k || 'ovrigt', snap: o.snap === false || !at ? null : snapAt(at.x, at.y), names: sims.map(s => s.name) };
  const M = mems(); M.push(m);
  if (M.length > MEM_MAX) M.splice(0, M.length - MEM_MAX);
  const withSnap = M.filter(x => x.snap); if (withSnap.length > SNAP_MAX) for (const x of withSnap.slice(0, withSnap.length - SNAP_MAX)) x.snap = null;
  if (!o.quiet && typeof QUIET !== 'undefined' && !QUIET) toast(`📸 Nytt minne: ${memText(m)}`, e, sims[0]);
  return m;
}

// ---- krokar ---------------------------------------------------------------------------------------
{
  const _emit = emit;
  emit = function (s, ev, data = {}) {
    _emit(s, ev, data);
    if (!s || s.role !== 'hh') return;
    const F = firsts(s), t = data.t != null ? simById(data.t) || npcById(data.t) : null;
    if (ev === 'social' && t) {
      const r = G.rels[relKey(s.id, t.id)] || {};
      if (data.id === 'kyss' && !F.kyss) { F.kyss = 1; memory([s, t.role === 'hh' ? t : null], '💋', `${gn(s.name)} första kyss – med ${t.name}.`, { k: 'karlek', at: s }); }
      if (data.id === 'ihop') memory([s, t.role === 'hh' ? t : null], '💞', `${s.name} och ${t.name} blev ett par.`, { k: 'karlek', at: s });
      if (data.id === 'fria' && r.st === 'forlovad') memory([s, t.role === 'hh' ? t : null], '💍', `${s.name} friade till ${t.name} – och fick ja!`, { k: 'karlek', at: s });
      if (data.id === 'gifta') memory([s, t.role === 'hh' ? t : null], '💒', `${s.name} och ${t.name} gifte sig.`, { k: 'karlek', at: s });
      F.bff = F.bff || [];
      if (r.f >= 70 && !r.st && !F.bff.includes(t.id)) { F.bff.push(t.id); memory(s, '🤝', `${s.name} och ${t.name} blev bästa vänner.`, { k: 'vanner' }); }
    }
    if (ev === 'job' && !F.job && s.job) { F.job = 1; memory(s, CAREERS[s.job.c].e, `${s.name} fick sitt första jobb – som ${CAREERS[s.job.c].t[0].toLowerCase()}.`, { k: 'jobb' }); }
    if (ev === 'promo' && s.job) { const C = CAREERS[s.job.c]; memory(s, s.job.lvl === C.t.length - 1 ? '🏆' : '📈', s.job.lvl === C.t.length - 1 ? `${s.name} nådde toppen av karriären: ${C.t[s.job.lvl].toLowerCase()}!` : `${s.name} blev befordrad till ${C.t[s.job.lvl].toLowerCase()}.`, { k: 'jobb' }); }
    if (ev === 'skill' && (data.lvl === 5 || data.lvl === 10)) { const S = SKILLS.find(x => x[0] === data.k); if (S) memory(s, S[2], data.lvl === 10 ? `${s.name} blev mästare i ${S[1].toLowerCase()}!` : `${s.name} blev riktigt duktig på ${S[1].toLowerCase()}.`, { k: 'skill' }); }
  };
  const GROW = { barn: ['👣', n => `${n} tog sina första stapplande steg och blev ett barn.`], tonaring: ['🎒', n => `${n} blev tonåring.`], ung: ['🎓', n => `${n} tog studenten!`], vuxen: ['🎂', n => `${n} fyllde 40 och blev vuxen.`], aldre: ['🌅', n => `${n} gick i pension och blev pensionär.`] };
  const _grow = growUp;
  growUp = function (s) { _grow(s); if (s && s.role === 'hh' && GROW[s.stage]) memory(s, GROW[s.stage][0], GROW[s.stage][1](s.name), { k: 'liv' }); };
  const _baby = deliverBaby;
  deliverBaby = function () {
    const ps = (G.stork && G.stork.p || []).map(simById).filter(Boolean), n0 = G.sims.length; _baby();
    const b = G.sims.length > n0 ? G.sims[G.sims.length - 1] : null;
    if (b && b.stage === 'bebis') memory([...ps, b], '🍼', `{n} föddes${ps.length ? ' – ' + gn(ps.map(p => p.name).join(' och ')) + ' barn' : ''}.`, { k: 'liv', at: ps[0], quiet: 1 });
  };
  const _pass = passAway;
  passAway = function (s) {
    const name = s.name, close = hh().filter(o => o !== s);
    if (s.role === 'hh') memory([s, ...close], '🕊️', `${name} somnade in. Vila i frid.`, { k: 'liv', snap: false });
    _pass(s);
  };
  const _th = travelHome;
  travelHome = function (s, d) {
    const T = d && G.trips && G.trips[d.gid], first = T && !T.done; _th(s, d);
    if (first) { const D = DEST[T.dest], who = T.ids.map(simById).filter(Boolean); memory(who, D.e, `${who.map(x => x.name).join(', ')} ${D.days ? 'reste' : 'gjorde en utflykt'} till ${D.n.toLowerCase()}.`, { k: 'resa', snap: false }); }
  };
  if (typeof adoptPet === 'function') { const _ad = adoptPet; adoptPet = function (p, quiet) { _ad(p, quiet); if (!quiet) memory(hh().filter(s => s.stage !== 'bebis'), '🐾', `${p.name} flyttade in och blev en i familjen.`, { k: 'djur' }); }; }
  if (typeof endParty === 'function') { const _ep = endParty; endParty = function () { const P = hood().party; _ep(); if (P) { const ok = (P.n ? P.sum / P.n : 30) >= 70; if (ok) memory(hh().filter(s => present(s) && s.stage !== 'bebis'), '🎉', `Familjen höll en ${PARTIES[P.k].n.toLowerCase()} som blev en succé.`, { k: 'vanner' }); } }; }
  if (typeof moveHouse === 'function') { const _mv = moveHouse; moveHouse = function (k, keep) { _mv(k, keep); memory(hh(), '🏡', `Familjen flyttade till ${HOMES[k].n.toLowerCase()}.`, { k: 'liv' }); }; }
}
// {n} i texten = namnet på den som föddes (den har inget namn förrän föräldrarna valt)
function memText(m) { return m.txt.replace('{n}', () => { const b = m.sids.map(id => simById(id) || (G.legacy && G.legacy.tree[id])).filter(Boolean).pop(); return b ? b.name : 'En bebis'; }); }

// ---- albumet ---------------------------------------------------------------------------------------
const MEM_KINDS = { alla: ['Alla', '📚'], liv: ['Livet', '🌱'], karlek: ['Kärlek', '❤️'], vanner: ['Vänner', '🤝'], jobb: ['Jobb', '💼'], skill: ['Färdigheter', '⭐'], resa: ['Resor', '🧳'], djur: ['Djur', '🐾'] };
function memModal(sid) {
  UI.memK = UI.memK || 'alla'; if (sid !== undefined) UI.memSid = sid;
  const who = UI.memSid, list = mems().filter(m => (who == null || m.sids.includes(who)) && (UI.memK === 'alla' || m.k === UI.memK)).slice().reverse();
  const people = [...new Set(mems().flatMap(m => m.sids))].map(id => simById(id) || (G.legacy && G.legacy.tree[id] && { id, name: G.legacy.tree[id].name })).filter(Boolean);
  const s = who != null && (simById(who) || (G.legacy && G.legacy.tree[who]));
  modal(`<h2>📸 ${s ? esc(gn(s.name)) + ' minnen' : 'Familjens minnesalbum'}</h2>
    <div class="chips"><button data-w="" class="${who == null ? 'on' : ''}">👪 Alla</button>${people.map(p => `<button data-w="${p.id}" class="${who === p.id ? 'on' : ''}">${esc(p.name)}</button>`).join('')}</div>
    <div class="chips" style="margin-top:4px">${Object.entries(MEM_KINDS).map(([k, [n, e]]) => `<button data-k="${k}" class="${UI.memK === k ? 'on' : ''}">${e} ${n}</button>`).join('')}</div>
    ${list.length ? `<div class="album">${list.map((m, i) => `<div class="pol" style="--r:${((m.id * 37) % 7) - 3}deg">${m.snap ? `<img src="${m.snap}" alt="">` : `<div class="noimg k-${m.k}"><span>${m.e}</span></div>`}<p>${esc(memText(m))}</p><small>Dag ${dayOf(m.t) + 1} · ${seasonTxt(m.t)}</small></div>`).join('')}</div>` : '<p class="sub" style="margin:20px 0">Inga minnen här än. Livets stora ögonblick sparas automatiskt – första kyssen, studenten, befordringar, resor och mycket mer.</p>'}
    <div class="row end"><button id="ok" class="primary">Stäng</button></div>`);
  $('#ok').onclick = closeModal;
  $$('[data-w]').forEach(b => b.onclick = () => memModal(b.dataset.w === '' ? null : +b.dataset.w));
  $$('[data-k]').forEach(b => b.onclick = () => { UI.memK = b.dataset.k; memModal(); });
}
{
  const _tab = tabHtml;
  tabHtml = function (s) {
    let h = _tab(s);
    if (UI.tab === 'om' && s.role === 'hh') { const n = mems().filter(m => m.sids.includes(s.id)).length; h += `<div class="row"><button id="lmem">📸 Minnesalbum (${n})</button></div>`; }
    return h;
  };
  const _wire = wireTab;
  wireTab = function (s) { _wire(s); const b = $('#lmem'); if (b) b.onclick = () => memModal(s.id); };
}
