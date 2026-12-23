'use strict';
// ============================================================================================
// De nya figurernas kläder: överkroppens form per klädsats, bysten, magen och ytterkläderna.
// Detaljerna (kragar, knappar, tryck, badkläder, halsduk, halsband) är de vanliga från stil.js:
// de ritas på den gamla kroppens mått och läggs på den nya överkroppen (figGammalKropp).
// ============================================================================================
// överkroppens form: top (tröja), lang (klänning, längd = fållen), oppen (öppen jacka över en ljus
// tröja), bar (bar överkropp), bad (baddräkt). los = vida plagg, ned = fållen (andel av kroppen).
const FIG_PLAGG = {
  tshirt: {}, polo: {}, tryck: {}, linne: {}, randig: {}, skjorta: {}, flanell: {}, kavaj: {}, kostym: {}, smoking: {}, fluga: {}, vast: {},
  hoodie: { los: 1 }, stickad: { los: 1 }, dunjacka: { los: 2 }, pyjamas: { los: 1 }, onesie: { los: 1 }, overall: {}, overall_tr: {}, trana: {}, yogaset: {}, cykeltroja: {},
  klanning: { typ: 'lang', ned: .68 }, blommig: { typ: 'lang', ned: .68 }, paljett: { typ: 'lang', ned: .62 }, nattlinne: { typ: 'lang', ned: .84 }, morgonrock: { typ: 'lang', ned: .78, los: 1 },
  festklanning: { typ: 'lang', ned: .97 }, kjol: { kjol: 1 },
  jacka: { typ: 'oppen' }, jeansjacka: { typ: 'oppen' }, cardigan: { typ: 'oppen', los: 1 },
  naken: { typ: 'bar' }, bikini: { typ: 'bar' }, badbyxor: { typ: 'bar' }, surfshorts: { typ: 'bar' },
  baddrakt: { typ: 'bad' }, tankini: { typ: 'bad' }
};
const FIG_UNDER = '#f3ede0';
// klädernas färger och delar för en person
function figPaToa(s) { return !!(s && (s._toa || s.pose === 'sit' && s.cur && s.cur.it === 'toa')); }   // _toa: 3D-texturen (ritas stående)
function figKlader(s, L, kon, skin) {
  const OF = L.outfit || 'tshirt', P = FIG_PLAGG[OF] || {}, cloth = L._cloth || CLOTHC[L.oc % CLOTHC.length], pants = L._pants || CLOTHC[(L.pc ?? 8) % CLOTHC.length];
  const shorts = !!L.shorts || SHORTS_OF.has(OF), shortsC = OF === 'badbyxor' || OF === 'surfshorts' ? cloth : pants;
  const typ = P.typ || 'top', coat = !!L.coat, coatC = CLOTHC[(L.cc ?? 5) % CLOTHC.length];
  const oppen = typ === 'oppen' || coat, jackC = coat ? coatC : cloth;
  const sleeve = oppen ? 'long' : NO_SLEEVE.has(OF) ? 'none' : SHORT_SLEEVE.has(OF) ? 'short' : 'long';
  const benBar = SKIN_LEGS.has(OF) || shorts, ben = CLOTH_LEGS.has(OF) ? cloth : pants;
  const top = typ === 'bar' ? skin : typ === 'oppen' ? FIG_UNDER : cloth;
  // på toaletten: byxorna (eller shortsen) nere vid knäna, tröjan hänger ned över knät (inte kjolar och klänningar)
  const nere = figPaToa(s) && typ !== 'lang' && !P.kjol && (!SKIN_LEGS.has(OF) || shorts) ? (shorts ? shortsC : ben) : null;
  return {
    OF, P, typ, cloth, pants, top, oppen, jackC, coat, ben, benBar, shorts, shortsC, sko: shoeOf(OF, cloth, skin), nere,
    arm: sleeve, armC: oppen ? jackC : SLEEVE_COL[OF] || cloth, armVid: P.los === 2 ? 1.25 : P.los || oppen ? 1.08 : 1,
    mudd: coat ? fDk(coatC, .18) : CUFFS[OF] ? (OF === 'smoking' || OF === 'kostym' || OF === 'vast' ? '#fff' : OF === 'skjorta' || OF === 'fluga' ? fLt(cloth, .3) : fDk(cloth, .15)) : null,
    rand: OF === 'overall_tr' ? 'rgba(255,255,255,.85)' : null,
    kjolC: typ === 'lang' ? cloth : P.kjol ? pants : null,
    hofC: nere ? (oppen ? jackC : top === skin ? cloth : top) : CLOTH_LEGS.has(OF) ? cloth : shorts ? shortsC : P.kjol ? pants : typ === 'bar' && OF !== 'naken' ? cloth : benBar ? skin : pants
  };
}
// den gamla kroppens mått (stil.js och drawSim) → den nya överkroppen
function figGammalKropp(X, f) {
  const { c, M, F, L } = X, Y = q => M.Yt + q * M.Bk, bodyW = { smal: 14, mellan: 17, rund: 22 }[L.body] || 17;
  c.save(); c.translate(0, Y(.07)); c.scale(M.brost * F.br * 1.84 / bodyW, (Y(.425) - Y(.07)) / 22); c.translate(0, 37); f(bodyW, -37, -18); c.restore();
}
// överkroppen med hals, höftpartiet, kläderna och detaljerna (i kroppens ram)
function figKroppen(X) {
  const { c, s, L, M, F, K, back, sit, lwF, enkel, t, skin } = X, OF = K.OF, Y = q => M.Yt + q * M.Bk;
  X.iKropp(() => {
    const ax = M.ax * F.w, mid = M.mid * F.mid, hof = M.hof * F.hof, br = M.brost * F.br, hal = M.hal, los = K.P.los === 2 ? 3 : K.P.los ? 1.5 : 0, sk = enkel ? null : f => f;
    // halsen
    // (3D-kroppens textur, _part 'torso': bara nedre delen, 3D har en egen rund hals och resten blev en platt skiva framför hakan)
    const hb = M.hals, hy = s._part === 'torso' ? Y(.035) : Y(-.05); figForm(c, figKurva([[-hb, hy, 1], [hb, hy, 1], [hb + .4, Y(.05)], [hb + 5, Y(.1), 1], [-hb - 5, Y(.1), 1], [-hb - .4, Y(.05)]]), skin, s._part === 'torso' ? 0 : lwF, sk && (() => figYta(c, figKurva([[-hb - 2, hy - .02 * M.Bk], [hb + 2, hy - .02 * M.Bk], [hb + 5, Y(.08)], [0, Y(.045)], [-hb, Y(.02)]]), fDk(skin, .28))));
    // höftpartiet: byxornas eller badkläderna överdel, höften till grenen
    if (K.typ !== 'lang') {
      const gr = sit ? .47 : .53, pc = K.hofC;
      figForm(c, figKurva([[-hof - .4, Y(.36), 1], [hof + .4, Y(.36), 1], [hof + .8, Y(.44)], [hof - 1, Y(gr - .01), 1], [1.4, Y(gr), 1], [0, Y(gr - .025), 1], [-1.4, Y(gr), 1], [-hof + 1, Y(gr - .01), 1], [-hof - .8, Y(.44)]]), pc, lwF, sk && (() => figYta(c, figKurva([[hof * .45, Y(.3)], [hof + 4, Y(.3)], [hof + 4, Y(.56)], [hof * .6, Y(.56)]]), fDk(pc, .24))));
      if (K.P.kjol) figForm(c, figKurva([[-hof - .6, Y(.4), 1], [hof + .6, Y(.4), 1], [hof + 5, Y(sit ? .5 : .62), 1], [0, Y(sit ? .51 : .63)], [-hof - 5, Y(sit ? .5 : .62), 1]]), K.pants, lwF, sk && (() => figYta(c, figKurva([[hof * .4, Y(.38)], [hof + 8, Y(.38)], [hof + 8, Y(.7)], [hof * .6, Y(.7)]]), fDk(K.pants, .22))));
    }
    // själva plagget
    let P;
    const dip = back ? .03 : M.urr;
    if (K.typ === 'lang') {
      const ned = sit ? Math.min(K.P.ned, .5) : K.P.ned, ut = K.P.ned > .9 ? 9 : 7, h = [[hal, Y(.05), 1], [ax - 4, Y(.085)], [ax - 2.6, Y(.13)], [br - .4 + los, Y(.2)], [mid + 2.2 + los, Y(.255)], [mid + los, Y(.305), 1], [hof + 1.5 + los, Y(.42)], [hof + (sit ? 4 : ut) + los, Y(ned), 1]];
      P = figKurva([[0, Y(dip + .02), 1], ...h, [0, Y(ned + .015)], ...[...h].reverse().map(([x, y, q]) => [-x, y, q])]);
    } else {
      const ned = K.typ === 'bad' ? (sit ? .47 : .52) : .425 + (los ? .015 : 0), h = [[hal, Y(.05), 1], [ax - 4, Y(.085)], [ax - 2.6, Y(.13)], [(X.kon === 'm' ? Math.min(br, ax - 1.6) : br - .4) + los, Y(.22)], [mid + los * 1.4, Y(.31)], [hof + los, Y(ned), 1]];
      P = figKurva([[0, Y(K.typ === 'bad' ? dip + .02 : dip), 1], ...h, ...[...h].reverse().map(([x, y, q]) => [-x, y, q])]);
    }
    const col = K.top;
    figForm(c, P, col, lwF, () => {
      if (!enkel) figYta(c, figKurva([[9, Y(0)], [40, Y(0)], [40, Y(.99)], [8, Y(.99)], [6, Y(.36)], [11, Y(.2)]]), fDk(col, .21));
      if (K.typ === 'lang') { figYta(c, new Path2D(`M-40 ${Y(.295)}h80v3.6h-80z`), fDk(col, .42)); if (!enkel) for (const [xx, f] of [[-10, .68], [-2, .67], [8, .68]]) figLinje(c, figKurva([[xx * .5, Y(.33)], [xx * .8, Y(.5)], [xx * 1.3, Y(f)]], false), fDk(col, .38), 1); }
      if (OF === 'randig') { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2.6; c.beginPath(); for (let f = .12; f < .44; f += .045) { c.moveTo(-40, Y(f)); c.quadraticCurveTo(0, Y(f) + 3, 40, Y(f)); } c.stroke(); }
      if (OF === 'blommig') { for (let i = 0; i < 22; i++) { const x = ((i * 37) % 44) - 22, y = Y(.1 + ((i * 23) % 60) / 100); c.fillStyle = ['#fff', '#f6d04d', '#ff7eb6'][i % 3]; c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); } }
      if (OF === 'dunjacka') { c.strokeStyle = fDk(col, .3); c.lineWidth = 1; c.beginPath(); for (let f = .14; f < .44; f += .07) { c.moveTo(-40, Y(f)); c.quadraticCurveTo(0, Y(f) + 2, 40, Y(f)); } c.stroke(); }
      if (X.kon === 'k' && !back && FIG_VUXEN.has(s.stage) && K.typ !== 'bar') figByst(c, s, L, col, Y, OF);
      if (X.kon === 'k' && !back && FIG_VUXEN.has(s.stage) && OF === 'bikini') figByst(c, s, L, skin, Y, OF);
      if (!back && K.typ !== 'bar') { c.beginPath(); c.moveTo(-hal, Y(.05)); c.quadraticCurveTo(0, Y(M.urr * 2 - .046), hal, Y(.05)); figLinje(c, null, fLt(col, .25), 1.8); }
    });
    // gravid: magen framåt
    const gv = figGravid(s);
    if (gv > 0 && !back) { const P2 = new Path2D(); P2.ellipse(3, Y(.31), 12 + gv * 6, 10 + gv * 6, 0, 0, 7); figForm(c, P2, col, lwF, () => figYta(c, figKurva([[6, Y(.2)], [30, Y(.2)], [30, Y(.45)], [6, Y(.45)]]), fDk(col, .18))); }
    // detaljerna från de vanliga kläderna
    if (!enkel || K.typ === 'bar' || OF === 'naken') figGammalKropp(X, (bodyW, bTop, hipY) => {
      const bH = hipY - bTop + 3;
      figGammalDetalj(c, L, OF, K.cloth, K.pants, skin, bodyW, bTop, bH, hipY, back, X.S);
      outfitDeco(c, L.coat ? { ...L, coat: 0 } : L, OF, K.cloth, K.pants, skin, bodyW, bTop, bH, hipY, sit, back, X.S, t);
      // flickor och kvinnor har alltid en bikiniöverdel till badbyxor och surfshorts
      if ((OF === 'badbyxor' || OF === 'surfshorts') && s.g === 'k') figBikiniTop(c, K.cloth, bodyW, bTop, back, X.S);
    });
    // öppen jacka eller kappa: två framstycken (bakifrån en hel rygg)
    if (K.oppen) {
      const j = K.jackC, ned = K.coat ? .56 : .455, l2 = los + (K.coat ? 1 : 0), jr = enkel ? null : () => figYta(c, figKurva([[15, Y(0)], [40, Y(0)], [40, Y(.8)], [13, Y(.8)], [11.5, Y(.34)], [16, Y(.2)]]), fDk(j, .22));
      if (back) { const h = [[7, Y(.03), 1], [ax - 4, Y(.078)], [ax - 2.4, Y(.13)], [br + 2.6 + l2, Y(.22)], [mid + 3.6 + l2, Y(.31)], [hof + 3 + l2, Y(ned), 1]]; figForm(c, figKurva([...h, ...[...h].reverse().map(([x, y, q]) => [-x, y, q])]), j, lwF, jr); }
      else for (const sd of [-1, 1]) {
        figForm(c, figKurva([[sd * 7, Y(.035), 1], [sd * (ax - 4), Y(.078)], [sd * (ax - 2.4), Y(.13)], [sd * (br + 2.6 + l2), Y(.22)], [sd * (mid + 3.6 + l2), Y(.31)], [sd * (hof + 3 + l2), Y(ned), 1], [sd * 8.2, Y(ned + .008), 1], [sd * 7, Y(.3)], [sd * 8, Y(.17)]]), j, lwF, sd > 0 ? jr : null);
        if (!enkel) {
          figForm(c, new Path2D(`M${sd * 6} ${Y(.022)}L${sd * 12.5} ${Y(.066)}L${sd * 10} ${Y(.12)}L${sd * 6.4} ${Y(.085)}Z`), fLt(j, .12), lwF * .85);
          const q = new Path2D(); q.roundRect(sd > 0 ? 10 : -17, Y(.19), 7, 8, 1); figForm(c, q, sd > 0 ? fDk(j, .12) : fLt(j, .1), lwF * .7);
          if (K.coat) { c.fillStyle = '#2b1d16'; for (const f of [.24, .32, .4]) { c.beginPath(); c.arc(sd * 10.5, Y(f), 1.3, 0, 7); c.fill(); } }
        }
      }
    }
    // halsduk, halsband och ångan i duschen
    if (L.scarf || L.jewel === 'halsband' || L.jewel === 'bada' || OF === 'naken') figGammalKropp(X, (bodyW, bTop, hipY) => {
      if (OF === 'naken') steamVeil(c, bodyW, bTop, hipY, t, sit || X.pose === 'bath');
      if (L.scarf) scarfDraw(c, L, bodyW, bTop, back, X.S);
      necklaceDraw(c, L, bTop, back);
    });
  });
}
const FIG_VUXEN = new Set(['ung', 'vuxen', 'aldre']);
// bysten (vuxna kvinnor, framifrån): skugga under och en ljus linje ovanför, i klädernas färg
function figByst(c, s, L, f, Y, OF) {
  const liten = /hoodie|cardigan|jacka|dunjacka|morgonrock/.test(OF) || L.coat, st = ({ smal: .86, mellan: 1, rund: 1.16 }[L.body] || 1) * (.94 + ((s.id || 0) * 7.31 % 1) * .12) * (liten ? .8 : 1);
  for (const sd of [-1, 1]) {
    const x = sd * 6.9 * st + .8, y = Y(.205), b = 6.6 * st, P = new Path2D();
    P.moveTo(x - b, y - 1); P.quadraticCurveTo(x - b * .7, y + 6.6 * st, x + .4, y + 7 * st); P.quadraticCurveTo(x + b * .85, y + 6.4 * st, x + b, y - 1.5); P.quadraticCurveTo(x + b * .7, y + 3.6 * st, x, y + 3.9 * st); P.quadraticCurveTo(x - b * .7, y + 3.6 * st, x - b, y - 1); P.closePath();
    figYta(c, P, fDk(f, .34));
    c.beginPath(); c.moveTo(x - 3.4 * st, y - 4.6 * st); c.quadraticCurveTo(x - 1, y - 6.6 * st, x + 1.8 * st, y - 6 * st); figLinje(c, null, fLt(f, .3), 1.3, .7);
  }
}
// bikiniöverdelen (samma som till bikinin), i den gamla kroppens mått
function figBikiniTop(c, cloth, bodyW, bTop, back, S) {
  c.fillStyle = cloth; c.strokeStyle = OUT; c.lineWidth = 1.6 / S;
  if (back) { c.fillRect(-bodyW / 2 + .5, bTop + 5, bodyW - 1, 2.2); return; }
  for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 3.4, bTop + 6, 3.1, 2.6, 0, 0, 7); c.fill(); c.stroke(); }
  c.beginPath(); c.moveTo(-4, bTop + 3.6); c.lineTo(-5.5, bTop); c.moveTo(4, bTop + 3.6); c.lineTo(5.5, bTop); c.strokeStyle = cloth; c.lineWidth = 1; c.stroke();
}
// detaljerna som de gamla figurerna ritade direkt i drawSim (den gamla kroppens mått)
function figGammalDetalj(c, L, OF, cloth, pants, skin, bodyW, bTop, bH, hipY, back, S) {
  const lw = 1.6 / S, OUTs = () => { c.strokeStyle = OUT; c.lineWidth = lw; c.stroke(); };
  if (OF === 'stickad') { c.save(); c.beginPath(); c.roundRect(-bodyW / 2 - 4, bTop, bodyW + 8, bH, 6); c.clip(); c.strokeStyle = shade(cloth, -.18); c.lineWidth = 1; c.beginPath(); for (let xx = -bodyW / 2 - 1; xx < bodyW / 2 + 4; xx += 3.2) for (let yy = bTop + 5; yy < hipY + 2; yy += 3) { c.moveTo(xx - 1, yy); c.lineTo(xx, yy + 1.5); c.lineTo(xx + 1, yy); } c.stroke(); c.fillStyle = shade(cloth, -.12); c.fillRect(-bodyW, hipY - 1, bodyW * 2, 4); c.restore(); }
  if (back) return;
  if (OF === 'linne') { c.fillStyle = skin; c.beginPath(); c.moveTo(-bodyW / 2 + 3.5, bTop - .5); c.quadraticCurveTo(0, bTop + 7, bodyW / 2 - 3.5, bTop - .5); c.closePath(); c.fill(); OUTs(); }
  if (OF === 'stickad') { c.beginPath(); c.ellipse(0, bTop + 1, 5, 2.6, 0, 0, Math.PI); c.strokeStyle = shade(cloth, -.25); c.lineWidth = 2; c.stroke(); }
  if (OF === 'skjorta') { c.fillStyle = shade(cloth, .35); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, bTop + 4); c.lineTo(sd * 5.5, bTop - .5); c.lineTo(sd * 2.5, bTop + 5.5); c.closePath(); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); } c.fillStyle = shade(cloth, -.35); for (let yy = bTop + 8; yy < hipY; yy += 4) { c.beginPath(); c.arc(0, yy, .9, 0, 7); c.fill(); } }
  if (OF === 'kavaj') { c.beginPath(); c.moveTo(-3, bTop); c.lineTo(0, bTop + 9); c.lineTo(3, bTop); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.moveTo(0, bTop + 9); c.lineTo(0, hipY); c.strokeStyle = shade(cloth, -.3); c.lineWidth = 1; c.stroke(); c.fillStyle = '#e2553f'; c.fillRect(-1, bTop + 2, 2, 7); }
  if (OF === 'hoodie') { c.beginPath(); c.roundRect(-5, hipY - 7, 10, 5, 2); c.fillStyle = shade(cloth, -.12); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(-2, bTop + 1); c.lineTo(-2, bTop + 7); c.moveTo(2, bTop + 1); c.lineTo(2, bTop + 7); c.stroke(); }
  if (OF === 'overall') { c.fillStyle = shade(cloth, .25); c.fillRect(-bodyW / 2 + 2, bTop + 1, bodyW - 4, 6); c.fillStyle = '#f6d04d'; c.beginPath(); c.arc(-4, bTop + 8, 1.5, 0, 7); c.arc(4, bTop + 8, 1.5, 0, 7); c.fill(); }
  if (OF === 'tshirt') { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, bTop + 8, 3, 0, 7); c.fill(); }
}
