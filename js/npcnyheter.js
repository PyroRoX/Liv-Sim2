/* Liv_Sim 2 – NPC-liv steg 8: nyhetsflöde i mobilen.
   Appen "Kvarteret" i telefonen visar vad som hänt sedan sist man tittade: vänskaper och ovänskaper,
   förälskelser och uppbrott, rykten, händelsekedjor, jobb, flyttar och allt annat som står i kvarterets logg.
   Överst en sammanfattning ("Sedan sist: 2 nya par, 3 nya ovänner …"), sedan det nya och därefter det äldre,
   dag för dag. Det går att filtrera, och det som rör familjen eller familjens vänner märks ut.
   Telefonknappen visar hur många nyheter som är olästa, och viktiga saker om familjens vänner kommer som notis. */
'use strict';

const NL_NEWS_CAT = {
  rel: { n: 'Relationer', e: '💞', k: ['van', 'bastis', 'ovan', 'fiende', 'isar', 'sams', 'karlek', 'svartsjuka'] },
  rykte: { n: 'Rykten', e: '🗣️', k: ['rykte', 'skuld'] },
  liv: { n: 'Livet', e: '🏡', k: ['varld', 'kedja', 'jobb'] }
};
// sammanfattning: hur varje sorts händelse räknas
const NL_SUM = { van: ['ny vänskap', 'nya vänskaper'], bastis: ['nya bästisar', 'nya bästisar'], ovan: ['ny ovänskap', 'nya ovänskaper'], fiende: ['nya fiender', 'nya fiender'], karlek: ['förälskelse', 'förälskelser'], rykte: ['rykte som går', 'rykten som går'], jobb: ['nytt jobb', 'nya jobb'], svartsjuka: ['svartsjukedrama', 'svartsjukedramer'] };
const nlNews = () => nl().log;
const nlSeen = () => nl().seen ?? 0;
const nlUnread = () => nlNews().filter(e => e.t > nlSeen()).length;
// rör nyheten familjen eller någon familjen känner väl?
function nlNewsRel(e) {
  const ids = e.ids || [], fam = hh(), hhIds = fam.map(s => s.id);
  if (ids.some(id => hhIds.includes(id))) return 'fam';
  if (ids.some(id => fam.some(s => (G.rels[relKey(s.id, id)] || {}).f >= 35))) return 'van';
  if (ids.some(id => fam.some(s => (G.rels[relKey(s.id, id)] || {}).met))) return 'kand';
  return '';
}
function nlDayLabel(t) {
  const d = dayOf(), x = dayOf(t);
  return x === d ? 'Idag' : x === d - 1 ? 'Igår' : `Dag ${x + 1} · ${WEEKDAYS[(x + 1) % 7] || ''}`.replace(/ · $/, '');
}
function nlNewsItem(e, isNew) {
  const rl = nlNewsRel(e), tag = rl === 'fam' ? '<b class="nltag fam">Familjen</b>' : rl === 'van' ? '<b class="nltag van">Er vän</b>' : '';
  return `<div class="nlnews ${isNew ? 'ny' : ''} ${rl}"><span class="nlnp" data-pid="${(e.ids || [])[0] ?? ''}">${e.e}</span><p>${esc(e.txt)} ${tag}</p><small>${clockStr(e.t)}</small></div>`;
}
function nlNewsSummary(list) {
  const c = {}; for (const e of list) c[e.k] = (c[e.k] || 0) + 1;
  const parts = Object.entries(NL_SUM).filter(([k]) => c[k]).map(([k, w]) => `${c[k]} ${c[k] === 1 ? w[0] : w[1]}`);
  const ihop = list.filter(e => /blivit ett par/.test(e.txt)).length, slut = list.filter(e => /gjorde slut|skilde sig|Gjorde slut|Skilde sig/i.test(e.txt)).length, flytt = list.filter(e => /flyttat/.test(e.txt)).length;
  if (ihop) parts.unshift(`${ihop} ${ihop === 1 ? 'nytt par' : 'nya par'}`); if (slut) parts.push(`${slut} uppbrott`); if (flytt) parts.push(`${flytt} flytt${flytt > 1 ? 'ar' : ''}`);
  return parts.join(' · ');
}
// vad det pratas om familjen just nu (rykten från steg 4)
function nlAboutUs() {
  const ids = hh().map(s => s.id);
  return nlRys().filter(R => ids.includes(R.a) && G.t - R.t < NL_RY_LIFE).map(R => { const H = Object.values(R.hord).filter(h => h.fran != null); return { R, n: H.filter(h => h.tror).length, all: H.length }; }).filter(x => x.all > 0).slice(0, 4);
}
function nlNewsModal(cat = 'alla', seen = nlSeen()) {
  // seen = när man tittade förra gången; behålls när man byter filter
  const all = nlNews(), list = all.filter(e => cat === 'alla' || (cat === 'fam' ? nlNewsRel(e) === 'fam' || nlNewsRel(e) === 'van' : NL_NEWS_CAT[cat].k.includes(e.k)));
  const fresh = list.filter(e => e.t > seen), old = list.filter(e => e.t <= seen).slice(0, 40);
  const since = seen ? Math.max(0, Math.round((G.t - seen) / 60)) : null;
  const byDay = arr => { let out = '', last = null; for (const e of arr) { const d = nlDayLabel(e.t); if (d !== last) { out += `<h5>${d}</h5>`; last = d; } out += nlNewsItem(e, e.t > seen); } return out; };
  const about = nlAboutUs();
  const chips = [['alla', '📰 Allt'], ...Object.entries(NL_NEWS_CAT).map(([k, c]) => [k, `${c.e} ${c.n}`]), ['fam', '🏠 Familjen och vänner']].map(([k, n]) => `<button data-nc="${k}" class="${k === cat ? 'on' : ''}">${n}</button>`).join('');
  modal(`<h2>📰 Kvarteret</h2><div class="chips tabs">${chips}</div>
    <div class="nlfeed">
    ${fresh.length ? `<div class="nlsum"><b>Sedan sist${since != null ? ` (för ${since >= 48 ? Math.round(since / 24) + ' dagar' : since + ' timmar'} sedan)` : ''}:</b> ${esc(nlNewsSummary(fresh)) || fresh.length + ' nyheter'}</div>` : `<div class="nlsum">Inget nytt sedan sist du tittade. 😌</div>`}
    ${about.length && (cat === 'alla' || cat === 'fam' || cat === 'rykte') ? `<div class="nlabout"><b>🗣️ Det pratas om er:</b>${about.map(x => `<p>"${esc(nlRyTxt(x.R, Math.max(0, ...Object.values(x.R.hord).map(h => h.ver || 0))))}" <small>${x.all} har hört det, ${x.n} tror på det</small></p>`).join('')}</div>` : ''}
    ${fresh.length ? `<h4>🔔 Nytt (${fresh.length})</h4>${byDay(fresh)}` : ''}
    ${old.length ? `<h4>Tidigare</h4>${byDay(old)}` : ''}
    ${!fresh.length && !old.length ? '<p class="sub">Här syns allt som händer i kvarteret.</p>' : ''}
    </div><div class="row end"><button id="nlback">‹ Telefonen</button><button id="ok" class="primary">Stäng</button></div>`);
  $$('.nlnews .nlnp').forEach(el => { const o = npcById(+el.dataset.pid) || simById(+el.dataset.pid); if (o) { el.textContent = ''; el.appendChild(portrait(o, 34)); el.title = o.name; } });
  $$('[data-nc]').forEach(b => b.onclick = () => nlNewsModal(b.dataset.nc, seen));
  $('#nlback').onclick = () => phoneMenu(); $('#ok').onclick = closeModal;
  nl().seen = G.t; nlBadge();
}
// telefonen: appen och antal olästa
{
  const _pm = phoneMenu;
  phoneMenu = function () {
    _pm.apply(this, arguments);
    const ph = $('.phone'); if (!ph) return; const n = nlUnread(), last = nlNews().find(e => e.t > nlSeen());
    ph.insertAdjacentHTML('afterbegin', `<button id="ph-news" class="${n ? 'nlhas' : ''}"><span>📰</span>Kvarteret${n ? ` <b class="nlcnt">${n > 99 ? '99+' : n}</b>` : ''}<small>${last ? esc(last.txt.length > 46 ? last.txt.slice(0, 44) + '…' : last.txt) : 'Inget nytt'}</small></button>`);
    $('#ph-news').onclick = () => nlNewsModal();
  };
}
function nlBadge() {
  const b = document.querySelector('#modes button[data-m="phone"]'); if (!b) return;
  const n = nlUnread(); let d = b.querySelector('.nlbadge');
  if (!n) { if (d) d.remove(); return; }
  if (!d) { d = document.createElement('b'); d.className = 'nlbadge'; b.appendChild(d); }
  d.textContent = n > 99 ? '99+' : n;
}
// notis när något viktigt händer någon familjen bryr sig om
{
  const _lg = nlLog;
  nlLog = function (e, txt, ids, k) {
    _lg.apply(this, arguments);
    try {
      const ev = { e, txt, ids, k }, rl = nlNewsRel(ev), big = ['karlek', 'fiende', 'svartsjuka', 'varld', 'kedja', 'bastis', 'rykte'].includes(k);
      if ((rl === 'fam' || (rl === 'van' && big)) && G.t - (nl().nt || -1e9) > 120 && !(typeof QUIET !== 'undefined' && QUIET)) { nl().nt = G.t; toast(`📰 ${txt}`, e); }
    } catch (er) { console.warn(er); }
  };
}
{
  const _mt = minuteTick;
  minuteTick = function () { _mt.apply(this, arguments); if (Math.floor(G.t) % 30 === 0) try { nlBadge(); } catch (e) { tyst(e); } };
}
