/* Liv_Sim 2 – kalendern: 365 dagar om året, svenska årstider, helgdagar och dagsljus.
   Speldag 0 är 1 juni år 1. Skottår finns inte. Veckodagen följer weekday() i sim.js. */
'use strict';

const CAL_START = 151;                                    // 1 juni = dag 151 (0-räknat) i året
const MONTHS = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];
const MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MSTART = MDAYS.reduce((a, n, i) => (a.push(i ? a[i - 1] + MDAYS[i - 1] : 0), a), []);
const SEASON_OF_MONTH = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3];   // index i SEASONS: mars–maj vår, juni–aug sommar, sep–nov höst, dec–feb vinter

// datum för en speldag: { y (år, från 1), doy (0–364), m (0–11), d (1–31) }
function calDate(day) {
  const n = day + CAL_START, y = Math.floor(n / 365) + 1, doy = ((n % 365) + 365) % 365;
  let m = 11; while (m > 0 && MSTART[m] > doy) m--;
  return { y, doy, m, d: doy - MSTART[m] + 1 };
}
const calDay = (y, m, d) => (y - 1) * 365 + MSTART[m] + d - 1 - CAL_START;   // speldag för ett datum
const dateOf = (t = G.t) => calDate(dayOf(t));
const dateStr = (t = G.t, year) => { const D = dateOf(t); return D.d + ' ' + MONTHS[D.m] + (year ? ' år ' + D.y : ''); };
const seasonIdx = (t = G.t) => SEASON_OF_MONTH[dateOf(t).m];
const seasonStarts = (t = G.t) => { const D = dateOf(t); return D.d === 1 && SEASON_OF_MONTH[D.m] !== SEASON_OF_MONTH[(D.m + 11) % 12]; };

// rörliga helgdagar: midsommarafton är fredagen 19–25 juni, påskdagen räknas fram (år 1 = 2027)
function midsommarDay(y) { for (let d = 19; d <= 25; d++) { const g = calDay(y, 5, d); if (weekday(g * 1440) === 5) return g; } return calDay(y, 5, 19); }
function easterDay(y) {
  const Y = 2026 + y, a = Y % 19, b = Math.floor(Y / 100), c = Y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return calDay(y, mo - 1, da);
}
function holidayKey(day) {
  const D = calDate(day);
  if (day === midsommarDay(D.y)) return 'midsommar';
  return String(D.m + 1).padStart(2, '0') + '-' + String(D.d).padStart(2, '0');
}

// dagsljus ungefär som i Mellansverige: dagens längd 6–18,5 timmar, ljusa sommarnätter
function daylight(t = G.t) {
  const doy = dateOf(t).doy, len = 12.25 + 6.25 * Math.sin(2 * Math.PI * (doy - 79) / 365), noon = 12.5;
  return { rise: noon - len / 2, set: noon + len / 2, len };
}

// säsongsperioder för pynt och evenemang (speldag in)
const calMD = day => { const D = calDate(day); return (D.m + 1) * 100 + D.d; };           // t.ex. 1224 för 24 dec
const isJultid = day => { const md = calMD(day); return md >= 1127 || md <= 113; };      // första advent ungefär t.o.m. tjugondag Knut
const isPumptid = day => { const md = calMD(day); return md >= 1020 && md <= 1105; };    // halloween och allhelgona
const isPasktid = day => { const e = easterDay(calDate(day).y); return day >= e - 14 && day <= e + 1; };
