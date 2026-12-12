# STATUS – Liv Sim 2

Senast uppdaterad: 2026-12-12
Version: livet2-v159 (cache-versionen i `sw.js`, syns i Inställningar)

**Fungerar:** behov och stats, ekonomi, relationer och samtal, händelser, hemmet med våningar och inredning, staden med trafik, bussar och gatuliv, bostadsmarknad (mäklare, budgivning, hyra, porttelefon, lägenhetshus), telefonens appar, 3D-vyn, egna fordonsmodeller (lastbil, polisbil, post, stadsbuss och glassbil). Hela listan finns i `SPELINNEHALL.md`.

**Pågår:** inget.

**Arbetsflöde:** agenten `hjalpreda` (`.claude/agents/hjalpreda.md`) kör på Sonnet och tar enklare jobb: söka i filer, generera data, köra testerna, granska diffar, mekaniska ändringar och uppdatera `SPELINNEHALL.md`/`STATUS.md`. Den laddas när en session startar och committar inte själv, utan Opus kontrollerar och committar. Den är inte provad än.

**Kända brister:**
- Bussens dörrar öppnas inte vid hållplatserna.
- Bussens destinationsskylt lyser inte på natten.

**Nästa:** bestäms av användaren.
