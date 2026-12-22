// Figurer och husdjur i ett ark: åldrar och poser, alla frisyrer, alla kläder, animationer och husdjur.
// Bild: tools/test/ut/figurer.png. Listar det som ger fel. Kör: node tools/test/figurer.js
const { starta } = require('./spel');
(async () => {
  const S = await starta({ vp: { width: 900, height: 600 } });
  const r = await S.p.evaluate(() => {
    const cw = 84, ch = 120, C = 24, cells = [], fel = [];
    const base = (stage, sex, o = {}) => { const d = newSimDraft(sex, stage); return { id: 1, name: 'T', stage, sex, look: { ...d.look, ...o }, dir: [0, 1], pose: 'stand', anim: null, x: 0, y: 0, ...d, stage, dir: [0, 1], pose: 'stand', anim: null, look: { ...d.look, ...o } }; };
    const rad = (titel, list) => cells.push({ titel }, ...list);
    rad('Åldrar fram', STAGE_ORDER.flatMap(st => ['m', 'f'].map(sx => ({ s: base(st, sx), n: st + ' ' + sx }))));
    rad('Åldrar bak', STAGE_ORDER.map(st => { const s = base(st, 'f'); s.dir = [0, -1]; return { s, n: st }; }));
    rad('Poser', [['stand', null], ['stand', 'walk'], ['run', null], ['sit', null], ['lie', 'sleep'], ['bath', null], ['swing', null]].map(([p, a]) => { const s = base('vuxen', 'm'); s.pose = p; s.anim = a; s.moving = p === 'walk' || p === 'run'; return { s, n: p }; }));
    rad('Gång (fram, bak, sida)', [[0, 1], [0, -1], [1, 0], [-1, 0]].flatMap(dir => [0, 1, 2, 3].map(k => { const s = base('vuxen', 'f'); s.anim = 'walk'; s.dir = dir; s.id = 1 + k * 1.06; return { s, n: dir.join(',') + ' #' + k }; })));
    const anims = ['talk', 'laugh', 'angry', 'hug', 'kiss', 'dance', 'eat', 'cook', 'read', 'game', 'guitar', 'piano', 'paint', 'sing', 'drum', 'lift', 'box', 'jump', 'shrug', 'cross', 'comfort', 'shower', 'scope', 'cue'];
    rad('Animationer', anims.map(a => { const s = base('ung', 'f'); s.anim = a; return { s, n: a }; }));
    rad('Frisyrer', HAIRS.map(([h]) => ({ s: base('vuxen', 'f', { hair: h }), n: h })));
    rad('Kläder', OUTFITS.map(([o]) => ({ s: base('vuxen', 'm', { outfit: o }), n: o })));
    rad('Barn kläder', OUTFITS.slice(0, 12).map(([o]) => ({ s: base('barn', 'f', { outfit: o }), n: o })));
    const pets = [];
    for (const k of Object.keys(PET_KINDS)) for (const st of PET_STAGE_ORDER) for (const a of [null, 'walk', 'sit', 'sleep']) pets.push({ p: { id: 3, kind: k, stage: st, col: 0, col2: 2, pat: 'flack', dir: [1, 0], anim: a, age: 0 }, n: k + ' ' + st + ' ' + (a || '') });
    rad('Husdjur', pets);
    // layout
    let i = 0; const pos = []; for (const e of cells) { if (e.titel) { if (i % C) i += C - i % C; pos.push([e, i]); i += C; continue; } pos.push([e, i]); i++; }
    const cv = document.createElement('canvas'); cv.width = C * cw; cv.height = Math.ceil(i / C) * ch; const c = cv.getContext('2d');
    c.fillStyle = '#e8e6ef'; c.fillRect(0, 0, cv.width, cv.height);
    for (const [e, k] of pos) {
      const X = (k % C) * cw, Y = Math.floor(k / C) * ch;
      if (e.titel) { c.fillStyle = '#333'; c.font = '700 16px sans-serif'; c.fillText(e.titel, X + 6, Y + 24); continue; }
      c.save();
      try { if (e.p) { if (typeof drawPet !== 'function') throw Error('drawPet saknas'); drawPet(c, e.p, X + cw / 2, Y + ch - 34, 1.4, false); } else { e.s.stage = e.s.stage; drawSim(c, e.s, X + cw / 2, Y + ch - 30, (STAGES[e.s.stage].s || 1) * 1.3); } }
      catch (er) { fel.push(e.n + ': ' + er.message); }
      c.restore(); c.fillStyle = '#444'; c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText(e.n.slice(0, 14), X + cw / 2, Y + ch - 6); c.textAlign = 'left';
    }
    return { url: cv.toDataURL(), fel };
  });
  require('fs').writeFileSync(require('path').join(__dirname, 'ut', 'figurer.png'), Buffer.from(r.url.split(',')[1], 'base64'));
  console.log(r.fel.length ? r.fel : 'alla ritas');
  if (r.fel.length) process.exitCode = 1;
  if (await S.klar()) process.exitCode = 1;
})();
