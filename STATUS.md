# STATUS – Liv Sim 2

Senast uppdaterad: 2026-12-13
Version: livet2-v164 (cache-versionen i `sw.js`, syns i Inställningar)

**Fungerar:** behov och stats, ekonomi, relationer och samtal, händelser, hemmet med våningar och inredning, staden med trafik, bussar och gatuliv, bostadsmarknad (mäklare, budgivning, hyra, porttelefon, lägenhetshus), telefonens appar, dejtingappen Hjärtsvep och fler dejtingval i samtal, 3D-vyn, egna fordonsmodeller (lastbil, polisbil, post, stadsbuss och glassbil), riktig kalender (365 dagar, datum, helgdagar, evenemang och pynt på riktiga datum, månadsbläddring), levnadsår (ålder, födelsedagar, graviditet, lån i år), Heliga Kors kyrka med kyrkogård (klar och testad: krocktest 0, inga konsolfel). Hela listan finns i `SPELINNEHALL.md`.

**Pågår:** inget.

**Arbetsflöde:** agenten `hjalpreda` (`.claude/agents/hjalpreda.md`) kör på Sonnet och tar enklare jobb: söka i filer, generera data, köra testerna, granska diffar, mekaniska ändringar och uppdatera `SPELINNEHALL.md`/`STATUS.md`. Den laddas när en session startar och committar inte själv, utan Opus kontrollerar och committar. Den är provad och fungerar.

**Kända brister:**
- Bussens dörrar öppnas inte vid hållplatserna.
- Bussens destinationsskylt lyser inte på natten.
- Inkassots dröjsmålsränta, delbetalning och snabblån räknas fortfarande per 28 dagar eller per kalendervecka, inte per levnadsår.
- Bebisfasen är nu 21 dagar (förut 2). Det behöver provspelas så att den inte blir långtråkig.

**Nästa:** bestäms av användaren.
