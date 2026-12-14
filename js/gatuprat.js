/* Liv_Sim 2 – prata med folk på gatan.
 *
 * Tryck på någon som går förbi ute i stan (fotgängare, joggare, hundägare, barnvagn …) så kan den
 * valda figuren vinka, gå ut på trottoaren och säga hej eller prata, eller klappa hunden. Grannen
 * stannar till på trottoaren framför huset, och så lär man känna kvarteret.
 */
'use strict';

Object.assign(MOODLETS, {
  gp_hund: { n: 'Fick klappa en gullig hund', v: 3, emo: 'glad', dur: 180 },
  gp_hej: { n: 'Hälsade på en ny granne', v: 2, emo: 'glad', dur: 180 }
});

function gpCan(s) { return s && s.role === 'hh' && s.state !== 'away' && s.stage !== 'bebis' && !asleep(s); }
// grannen stannar på trottoaren framför huset (dyker upp som en förbipasserande där)
function gpBring(n, s, dog) {
  let t = G.sims.find(x => x.id === n.id);
  if (t) { if (t.role === 'walker') t.lockUntil = Math.max(t.lockUntil || 0, G.t + 30); return present(t) ? t : null; }
  t = npcSpawn(n, 'walker'); if (!t) return null;
  const d = frontDoor(), fx = clamp(d[0] + 1.6, 1.5, W - 2.5);
  t.x = fx + .5; t.y = SIDEWALK + .5; t.lv = 0; t.dir = [-1, 0]; t.lockUntil = G.t + 30; t.anim = 'talk';
  t.path = [[fx < W / 2 ? W - .5 : .5, SIDEWALK + .5]]; t.gpDog = dog ? n.id : 0;
  bubble(t, '👋', 2, 'say');
  return t;
}
// menyval när man trycker på någon på gatan
function gpItems(p, s) {
  const n = p.n; if (!n || !gpCan(s) || n.id === s.id || (G.sims.some(x => x.id === n.id && x.role !== 'walker'))) return [];
  const r = rel(s, n), kind = p.kind, busy = kind === 'jogg' || kind === 'cykel' || kind === 'fotboll';
  const items = [{ n: kind === 'jogg' ? `Heja på ${n.name}` : `Vinka till ${n.name}`, e: kind === 'jogg' ? '📣' : '👋', fn: () => queue(s, { k: 'gp', mode: kind === 'jogg' ? 'heja' : 'vinka', nid: n.id, n: (kind === 'jogg' ? 'Heja på ' : 'Vinka till ') + n.name, e: kind === 'jogg' ? '📣' : '👋' }) }];
  if (!busy) {
    items.push({ n: r.met ? `Gå ut och prata med ${n.name}` : `Gå ut och säga hej till ${n.name}`, e: r.met ? '💬' : '🤝', fn: () => {
      const t = gpBring(n, s, kind === 'hund'); if (!t) { toast(`${n.name} hann gå förbi.`, '🚶', s); return; }
      queue(s, A.social(t, r.met ? 'prata' : 'halsa')); queue(s, { k: 'gp', mode: 'bye', nid: n.id, n: 'Säga hej då', e: '👋', user: false });
    } });
  }
  if (kind === 'hund') items.push({ n: 'Gå ut och klappa hunden', e: '🐕', fn: () => {
    const t = gpBring(n, s, true); if (!t) { toast(`${n.name} hann gå förbi.`, '🚶', s); return; }
    queue(s, { k: 'gp', mode: 'hund', nid: n.id, n: 'Klappa hunden', e: '🐕' }); queue(s, { k: 'gp', mode: 'bye', nid: n.id, n: 'Säga hej då', e: '👋', user: false });
  } });
  if (kind === 'vagn' && s.stage !== 'barn') items.push({ n: 'Titta på bebisen i vagnen', e: '👶', fn: () => {
    const t = gpBring(n, s, false); if (!t) return; t.gpVagn = 1;
    queue(s, { k: 'gp', mode: 'vagn', nid: n.id, n: 'Titta på bebisen', e: '👶' }); queue(s, { k: 'gp', mode: 'bye', nid: n.id, n: 'Säga hej då', e: '👋', user: false });
  } });
  return items;
}
function gpPhases(s, a) {
  const n = G.npcs.find(x => x.id === a.nid); if (!n) return null;
  if (a.mode === 'vinka' || a.mode === 'heja') return [{ k: 'do', dur: 2, anim: 'wave', start: s2 => bubble(s2, a.e, 2, 'say'), end: s2 => {
    const r = rel(s2, n); r.f = clamp(r.f + 1, -100, 100); if (a.mode === 'heja') needAdd(s2, 'noje', 3); needAdd(s2, 'socialt', 2);
  } }];
  if (a.mode === 'bye') return [{ k: 'fn', fn: () => { const t = G.sims.find(x => x.id === n.id); if (t && t.role === 'walker') { t.lockUntil = G.t + 1; bubble(t, '👋', 2, 'say'); } } }];
  const t = G.sims.find(x => x.id === n.id); if (!t || !present(t)) return null;
  const dog = a.mode === 'hund', at = () => dog ? [t.x - .7, t.y] : [t.x, t.y];
  return [
    { k: 'walk', goals: () => { const [x, y] = at(), g = []; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1]]) g.push([Math.floor(x + dx), Math.floor(y + dy)]); return g; } },
    { k: 'do', dur: dog ? 6 : 5, anim: dog ? 'use' : 'talk', faceTo: at,
      start: s2 => { t.lockUntil = Math.max(t.lockUntil, G.t + 12); bubble(s2, dog ? '🐕' : '👶', 2.5, 'say'); },
      tick: (s2, a2, dt) => { if (Math.random() < dt * .4) bubble(chance(.6) ? s2 : t, pick(dog ? ['❤️', '🐾', '🐕', '😍'] : ['👶', '🥰', '💕', '😊']), 1.8, 'say'); },
      end: s2 => {
        const r = rel(s2, n); r.met = true; r.f = clamp(r.f + (dog ? 3 : 4), -100, 100);
        needAdd(s2, 'noje', dog ? 12 : 5); needAdd(s2, 'socialt', 6); addMood(s2, dog ? 'gp_hund' : 'gp_hej');
      } }
  ];
}
// hunden (eller barnvagnen) står bredvid grannen på trottoaren
function gpLotPrims(list) {
  for (const t of G.sims) {
    if (t.role !== 'walker' || !(t.gpDog || t.gpVagn)) continue;
    // står still: bredvid grannen; går: före grannen i gångriktningen
    const still = t.lockUntil > G.t, d = t.dir && Math.abs(t.dir[0]) > .1 ? Math.sign(t.dir[0]) : -1;
    const x = t.x + (still ? -.55 : d * .7), y = t.y + (still ? .15 : .1);
    if (t.gpDog) P1(list, null, x - .3, y - .3, x + .3, y + .3, 30, c => { dogDraw(c, x, y, t.id, R.time, still ? 1 : d, 0, 1.6, still ? 1 : 0); });
    else P1(list, null, x - .3, y - .3, x + .3, y + .3, 30, c => { strollerDraw(c, x, y, still ? -1 : d, 0, '#a05bd6', 1.9); });
  }
}
{
  const _mv = movers;
  movers = function (list) { _mv.apply(this, arguments); try { gpLotPrims(list); } catch (e) { console.warn(e); } };
}
