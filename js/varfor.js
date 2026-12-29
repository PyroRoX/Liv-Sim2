/* Liv_Sim 2 – "Varför?": förklarar humöret i fliken Humör. Vad som styr känslan just nu, vad som drar ner och lyfter humöret
   (samma siffror som calcMood använder), vem det gällde och vad som hjälper, med knappar som lägger handlingen i kön.
   Stämningar från samtal får m.vem = den andra personens namn. */
'use strict';

const VF_BEHOV = { hunger: ['är hungrig', 'mätt'], energi: ['är trött', 'utvilad'], hygien: ['känner sig smutsig', 'ren'], blasa: ['behöver gå på toa', 'inte nödig'], noje: ['har tråkigt', 'har roligt'], socialt: ['känner sig ensam', 'har sällskap'], komfort: ['är obekväm', 'bekväm'] };
// råd för det som drar ner: [stämningar, råd, knapp]. Knapparna finns i vfKnapp. Första träffen gäller.
const VF_RAD = [
  [/^stromlos$/, 'Betala räkningarna så kommer strömmen tillbaka.', 'rak'],
  [/^(varslad)$/, 'Ett nytt jobb hjälper familjens ekonomi.', 'jobb'],
  [/^(skuld_|lan_|kfm_|kronofogd)/, 'Se över räkningar och lån i Banken.', 'rak'],
  [/^(smutsigt|smutsigt_p)$/, 'Städa hemma, eller boka städaren i telefonen.'],
  [/^stokigt$/, 'Finare möbler och lite dekor gör rummet trevligare.'],
  [/^(sjuk_|forkyld|krasslig|akut_skada|stukad|gips|tandvark|brannsar)/, 'Vila, och ring vården om det inte går över.'],
  [/^(brak|grannbrak|lan_grall)$/, 'En ursäkt kan göra er sams igen.'],
  [/^(sorg|sorg_granne|djur_sorg|dumpad|sx_snallt_slut|sx_obesvarad|sx_saknad|nostalgisk)$/, 'Det tar tid. Sällskap och trevliga stunder lättar så länge.'],
  [/^semesterlangtan$/, 'En resa skulle göra gott.'],
  [/^(usel_mat)$/, 'Lagar någon som är bättre på matlagning blir det godare.'],
  [/^(svimmade)$/, 'Sänggång i tid, innan energin tar slut, hindrar att det händer igen.'],
  [/^(missade_jobb|ertappad)$/, 'Kom i tid nästa gång, så glöms det snart.']
];
const VF = { oppen: false };

{ // samtal: kom ihåg vem stämningen handlade om
  const _am = addMood, SOC = /^(sx_|brak$|avvisad$|dumpad$|kyss$|forlskad$|bra_samtal$|harlig_kram$|skrattade$|gnistor$|high_five$|tjurig$)/;
  addMood = function (s, k) {
    const r = _am.apply(this, arguments);
    if (s && s.moodlets && SOC.test(k)) {
      const m = s.moodlets.find(x => x.k === k); if (!m) return r;
      const o = s.cur && s.cur.k === 'social' ? simById(s.cur.target) : G.sims.find(x => x !== s && x.cur && x.cur.k === 'social' && x.cur.target === s.id);
      if (o && o.name) m.vem = o.name; else delete m.vem;
    }
    return r;
  };
}

// allt som påverkar humöret, med samma vikter som calcMood: { behov: [{k, v}], st: [{m, v}], ovr: [{n, e, v}] }
function vfDelar(s) {
  const behov = NEEDS.map(([k]) => ({ k, v: needMood(s, k) * .7 }));
  const st = [];
  for (const [neg, W, sl] of [[false, MOOD_POS_W, .1], [true, MOOD_NEG_W, .2]]) {
    s.moodlets.filter(m => MOODLETS[m.k] && (MOODLETS[m.k].v < 0) === neg).sort((a, b) => Math.abs(MOODLETS[b.k].v) - Math.abs(MOODLETS[a.k].v))
      .forEach((m, i) => st.push({ m, v: MOODLETS[m.k].v * (W[i] ?? sl) }));
  }
  const ovr = [{ n: 'Vanlig dag', v: 12 }];
  if (hasTrait(s, 'glad')) ovr.push({ n: 'Gladlynt till sättet', v: 8 });
  if (hasRew(s, 'r_sol')) ovr.push({ n: 'Belöningen ' + (REWARDS.find(r => r.id === 'r_sol') || { n: 'Sol' }).n, v: 10 });
  return { behov, st, ovr };
}
const vfTal = v => { const r = Math.round(v); return (r > 0 ? '+' : r < 0 ? '−' : '') + Math.abs(r); };
const vfStNamn = m => MOODLETS[m.k].n.replace(/!$/, '') + (m.vem ? ` (${m.vem})` : '');

// en mening om vad som styr känslan, i samma ordning som calcMood väljer den
function vfMening(s) {
  const E = (EMO[s.emo] || EMO.neutral)[0].toLowerCase(), D = vfDelar(s);
  let lk = null; for (const [k] of NEEDS) if (lk == null || s.needs[k] < s.needs[lk]) lk = k;
  if (s.needs[lk] < 15) return `${s.name} ${VF_BEHOV[lk][0]}. Det tar över allt annat just nu.`;
  let b = null; for (const m of s.moodlets) if (MOODLETS[m.k] && (!b || Math.abs(MOODLETS[m.k].v) > Math.abs(MOODLETS[b.k].v))) b = m;
  if (b && Math.abs(MOODLETS[b.k].v) >= 8) return `Det som märks mest: ${vfStNamn(b)}.`;
  if (s.mood <= 25 && s.needs.noje < 35 && s.emo === 'uttrakad') return `${s.name} har tråkigt.`;
  const lag = D.behov.filter(x => x.v < -1).sort((a, c) => a.v - c.v).slice(0, 2).map(x => VF_BEHOV[x.k][0]);
  if (lag.length) return `${s.name} ${lag.join(' och ')}.`;
  return s.mood > 25 ? `${s.name} mår bra och har det mesta hen behöver.` : `Inget särskilt påverkar ${s.name} just nu, så humöret är ${E === 'okej' ? 'okej' : E}.`;
}

// bästa handlingen för ett behov, eller null om inget går just nu
function vfHandling(s, k) {
  if (!present(s) || asleep(s) || s.stage === 'bebis') return null;
  if (k === 'socialt') {
    const L = G.sims.filter(t => t !== s && present(t) && t.stage !== 'bebis' && ['hh', 'guest'].includes(t.role) && !asleep(t)).sort((a, b) => rel(s, b).f - rel(s, a).f);
    for (const t of L) { const r = rel(s, t), D = SOCIAL.find(x => x.id === (r.met ? 'prata' : 'halsa')); if (D && D.req(r, s, t)) return A.social(t, D.id); }
    return null;
  }
  if (k === 'hunger') { const f = G.food.find(x => !x.spoiled && x.n > 0); if (f) return A.serving(f); }
  let best = null, sc = 0;
  for (const o of G.objs) {
    const D = OBJ[o.t]; if (!D || !D.it || o.hidden || o.broken) continue;
    for (const id of D.it) {
      const I = IT[id], ef = I && I.eff && I.eff[k]; if (!I || !I.auto || !(ef > 0) || !itAllowed(s, id, o)) continue;
      if (id === 'sova' && ((isAdult(s) && D.kid) || (!isNight() && s.needs.energi > 30))) continue;
      if (I.cost && G.money < I.cost) continue;
      if (D.use && chooseSlot(s, o) == null) continue;
      if (D.use && !withLv(objLv(o), () => objReach(reachCached(), o))) continue;
      const [cx, cy] = objCenter(o), d = Math.hypot(cx - s.x, cy - s.y) + Math.abs(objLv(o) - (s.lv | 0)) * 6;
      const v = Math.min(100 - s.needs[k], ef * (I.until ? 100 : I.dur || 60)) / (1 + d / 20);
      if (v > sc) { sc = v; best = [o, id]; }
    }
  }
  return best ? A.use(...best) : null;
}
const VF_KNAPP = { rak: 'Banken', jobb: 'Hitta jobb' };

function vfHtml(s) {
  const E = EMO[s.emo] || EMO.neutral, D = vfDelar(s);
  const ner = [], upp = [];
  for (const x of D.behov.filter(x => x.v <= -1.5)) {
    const N = NEEDS.find(n => n[0] === x.k), h = vfHandling(s, x.k), finns = h && ![s.cur, ...s.q].some(a => a && a.k === h.k && a.it === h.it);
    ner.push({ v: x.v, n: `${N[2]} ${VF_BEHOV[x.k][0].replace(/^(är|har) /, '').replace(/^./, c => c.toUpperCase())}`, sm: `${N[1]} ${Math.round(s.needs[x.k])} av 100`, kn: finns ? [`b:${x.k}`, h.n.replace(/ \(.*\)$/, h.k === 'social' ? ' med ' + (simById(h.target) || {}).name : '')] : null, tx: x.k === 'socialt' && !h && present(s) ? 'Bjud hem någon eller gå ut en stund.' : '' });
  }
  for (const { m, v } of D.st) {
    const M = MOODLETS[m.k], h = (m.until - G.t) / 60, tid = h > 1000 ? '' : h < 1 ? 'mindre än 1 h kvar' : h > 47 ? Math.round(h / 24) + ' dagar kvar' : Math.round(h) + ' h kvar';
    const R = v < 0 ? VF_RAD.find(r => r[0].test(m.k)) : null;
    const kn = R && R[2] && !(R[2] === 'jobb' && (s.job || !isAdult(s))) ? [`r:${R[2]}`, VF_KNAPP[R[2]]] : null;
    (v < 0 ? ner : upp).push({ v, n: esc(M.n) + (m.vem ? ` <small>· ${esc(m.vem)}</small>` : ''), sm: tid, tx: R ? R[1] : '', kn });
  }
  const bra = D.behov.filter(x => x.v > .5), bs = bra.reduce((a, x) => a + x.v, 0);
  if (bs >= 1) upp.push({ v: bs, n: 'Behoven är fyllda', sm: bra.sort((a, b) => b.v - a.v).slice(0, 3).map(x => VF_BEHOV[x.k][1]).join(', ') });
  ner.sort((a, b) => a.v - b.v); upp.sort((a, b) => b.v - a.v);
  const rad = x => `<div class="ml ${x.v < 0 ? 'neg' : 'pos'}"><b>${vfTal(x.v)}</b><div><span>${x.n}</span>${x.sm ? `<small>${esc(x.sm)}</small>` : ''}${x.tx ? `<p>${esc(x.tx)}</p>` : ''}</div>${x.kn ? `<button data-vf="${x.kn[0]}">${esc(x.kn[1])}</button>` : ''}</div>`;
  const sum = L => L.reduce((a, x) => a + x.v, 0), bN = sum(D.behov), sN = sum(D.st);
  return `<div class="vf"><p><b>${E[1]} ${E[0]}</b> · humör ${vfTal(s.mood)}<br>${esc(vfMening(s))}</p>
    ${ner.length ? `<h5>Drar ner</h5><div class="mlist">${ner.map(rad).join('')}</div>` : ''}
    ${upp.length ? `<h5>Lyfter</h5><div class="mlist">${upp.map(rad).join('')}</div>` : ''}
    <button class="ghost vfm" data-vf="mer">${VF.oppen ? 'Dölj uträkningen' : 'Så räknas humöret'}</button>
    ${VF.oppen ? `<p class="sub">Behoven ${vfTal(bN)} · stämningar ${vfTal(sN)} · ${D.ovr.map(o => esc(o.n.toLowerCase()) + ' ' + vfTal(o.v)).join(' · ')} = ${vfTal(s.mood)}. Humöret går från −100 till +100. Har man flera stämningar samtidigt räknas den starkaste fullt och de andra lite mindre.</p>` : ''}</div>`;
}
function vfTryck(s, v) {
  if (v === 'mer') { VF.oppen = !VF.oppen; panel(true); return; }
  if (v === 'r:rak') { lanModal('rak'); return; }
  if (v === 'r:jobb') { openJobPicker(s); return; }
  const h = vfHandling(s, v.slice(2)); if (h) { queue(s, h); sfx('click'); } else toast('Det går inte just nu.', '⏳');
  panel(true);
}
{ // tryck på känslan i karaktärspanelen: öppna fliken Humör (är den redan öppen fälls panelen ihop som vanligt)
  const pe = document.getElementById('pemo');
  if (pe) { pe.title = 'Varför?'; pe.addEventListener('click', e => {
    const s = selSim(); if (!s || s.stage === 'bebis' || (UI.panel && UI.tab === 'humor')) return;
    e.stopPropagation(); UI.tab = 'humor'; UI.panel = true; $('#panel').classList.add('open'); panel(true); sfx('click');
  }); }
}
