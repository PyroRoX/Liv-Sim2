/* Liv_Sim 2 – graviditet. Nio månader är 0,75 levnadsår, alltså ca 5 speldagar (alder.js).
   G.stork = { p: [förälder, förälder], at: födseln (G.t), mor: id eller null, body: mammans kroppsform före }.
   Magen syns genom att kroppsformen blir rund under graviditeten. Två föräldrar av samma kön får barnet via adoption. */
'use strict';

const PREG_DAYS = 5;
function startPregnancy(a, b) {
  const mor = [a, b].find(x => x.g === 'k') || null;
  G.stork = { p: [a.id, b.id], at: G.t + PREG_DAYS * 1440, mor: mor ? mor.id : null, d0: dayOf() };
  if (mor) { toast(`${mor.name} är gravid! Bebisen väntas om ungefär ${PREG_DAYS} dagar.`, '🤰', mor); logEv(`${a.name} och ${b.name} väntar barn.`); }
  else { toast(`${a.name} och ${b.name} har fått klartecken för adoption. Bebisen kommer om ungefär ${PREG_DAYS} dagar.`, '🐣'); logEv(`${a.name} och ${b.name} ska adoptera.`); }
  sfx('wish');
}
// en gång per dag: magen växer, BVC-besök och sista dagen
function pregNewDay() {
  const S = G.stork; if (!S || S.d0 == null) return;
  const mor = S.mor && simById(S.mor), d = dayOf() - S.d0;
  if (mor && d >= 2 && S.body == null) { S.body = mor.look.body; mor.look.body = 'rund'; }
  if (d === 2) { for (const s of S.p.map(simById).filter(Boolean)) addMood(s, 'glad'); toast(mor ? `Besök på BVC: ${mor.name} och bebisen mår bra. Hjärtat slår som det ska!` : 'Adoptionsbyrån hörde av sig: allt går enligt planen.', '🩺', mor || undefined); }
  if (d === PREG_DAYS - 1) toast(mor ? `${mor.name} kan föda vilken stund som helst nu.` : 'I morgon kommer bebisen hem!', '🍼', mor || undefined);
}
// efter födseln får mamman tillbaka sin kroppsform
function pregEnd(S) { const mor = S && S.mor && simById(S.mor); if (mor && S.body != null) mor.look.body = S.body; }
