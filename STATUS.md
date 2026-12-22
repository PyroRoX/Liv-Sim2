# STATUS – Liv Sim 2

Senast uppdaterad: 2026-12-22
Version: livet2-v257 (cache-versionen i `sw.js`, syns i Inställningar)

**Fungerar:** behov och stats, ekonomi, relationer och samtal, händelser, hemmet med våningar och inredning, staden med trafik, bussar och gatuliv, bostadsmarknad (mäklare, budgivning, hyra, porttelefon, lägenhetshus), telefonens appar, dejtingappen Hjärtsvep och fler dejtingval i samtal, 3D-vyn, egna fordonsmodeller (lastbil, polisbil, post, stadsbuss och glassbil), riktig kalender (365 dagar, datum, helgdagar, evenemang och pynt på riktiga datum, månadsbläddring), levnadsår (ålder, födelsedagar, graviditet, lån i år), Heliga Kors kyrka med kyrkogård (klar och testad: krocktest 0, inga konsolfel). Hela listan finns i `SPELINNEHALL.md`.

**Pågår:** Byggläget är klart i alla 5 steg (rum, väggar, dörrar, fönster, trappor, möbler, golv och väggfärg i både 2D och 3D). Gå runt (🚶) och kostnadssammanställningen är klara (v212). Väggens två sidor har egen färg (`wallSide` i world.js, w[2] = minussidan, v213).

**Arbetsflöde:** två hjälpagenter i `.claude/agents/`: `kollaren` (Haiku, effort low, bara läsa och köra: tester, rutinkollar och sökningar) och `assistenten` (Sonnet, effort medium: data, mekaniska ändringar, diffgranskning och `SPELINNEHALL.md`/`STATUS.md`). De används bara när jobbet tar minst 3–4 verktygsanrop. Ingen av dem committar, utan Opus kontrollerar och committar.

**Grafikpolish (pågår):** genomgången och listan finns i `GRAFIKPOLISH.md`. Steg 2 görs ett område i taget: 1) fel med prioritet 1 (klart, v241), 2) gränssnittet (klart, v242), 3) ljus (klart, v243), 4) staden (klart, v244), 5) hemmet (klart, v245), 6) figurer och husdjur (klart, v246), 7) 3D och byggläget (klart, v247), 8) finputs (klart, v248). Hela genomgången är klar. Kvar för användaren: göra om händelsebilderna `ev-hol-lucia.webp` och `intro.webp` i ComfyUI. Verktyg: `tools/test/galleri.js` och `tools/test/ritning.js`.

**Balans och levande värld (pågår, uppdrag i 6 delar):** 1) mätverktyget – klart. 2) balans – klart (v254). 3) fri vilja i tre lägen – klart (v255). 4) grannar och bakgrundsvärld – klart (v256). 5) händelser med orsak och en dirigent – klart (v257). 6) helhetsintrycket – nästa.
- Mät: `node tools/balans.js 60 1 alla spar|slos` (fem familjetyper, tre åt gången, ca 80 s). En typ: `node tools/balans.js 60 1 barn slos`. Slumpen har frö, så samma frö ger samma körning. Den slösaktiga köper en möbel om dagen (som inte stänger in något) och dyraste bilen den har råd med.
- Utgångsläge v253 (60 dagar, frö 1, spar / slos):

| Typ | Kr slut | Humör | Nivå 5 dag | Sjuk/person | Val/dag | Avis/dag |
|---|---|---|---|---|---|---|
| ensam | 78 000 / 40 000 | 46 / 47 | 58 / – | 2,0 / 5,0 | 2,8 / 3,1 | 5,0 / 5,3 |
| par | 64 000 / 108 000 | 42 / 40 | – / 33 | 2,5 / 4,0 | 3,9 / 3,8 | 8,8 / 8,3 |
| barn | 119 000 / 24 000 | 34 / 29 | 34 / – | 7,8 / 7,8 | 5,2 / 5,1 | 15,0 / 14,8 |
| pension | −300 / 0 | 48 / 14 | – | 1,0 / 5,0 | 5,2 / 5,1 | 6,4 / 14,5 |
| fattig (1 500 kr) | 46 000 / 25 000 | 28 / 36 | – | 6,0 / 4,5 | 3,3 / 3,6 | 9,6 / 8,6 |
| mål | sparmål | 55–65 | ≥ 60 | ≤ 2 | 1–2 | ≤ 10 |

- Att ta i del 2: pensionärer i ett nytt spel får ingen pension (pengarna tar slut). Sjukdom 5–8 per person i barnfamiljer (smittar runt). Humöret ligger 30–48. `gq_fraga` kommer ca var annan dag och upprepas, liksom `knack`, `sjuk` och `glassbil` (del 5). 3–5 val och upp till 15 aviseringar per dag.
- Efter del 2 (v254, 60 dagar, frö 1, spar / slos). `DIAG=1` före kommandot visar humörets delar, behov, stämningar och aviseringar:

| Typ | Kr slut | Humör | Nivå 5 dag | Sjuk/person | Val/dag | Avis/dag |
|---|---|---|---|---|---|---|
| ensam | 83 000 / 74 000 | 60 / 59 | 44 / 31 | 1,0 / 0 | 2,4 / 2,2 | 4,0 / 3,6 |
| par | 71 000 / 22 000 | 58 / 48 | – / – | 0,5 / 2,0 | 3,3 / 2,6 | 5,7 / 5,6 |
| barn | 105 000 / 57 000 | 51 / 52 | 45 / – | 2,0 / 1,0 | 3,7 / 3,5 | 9,5 / 9,0 |
| pension | 31 000 / 1 800 | 61 / 52 | – | 0 / 3,0 | 3,3 / 3,6 | 4,1 / 5,0 |
| fattig (1 500 kr) | 79 000 / 44 000 | 57 / 54 | 44 / 47 | 2,0 / 1,0 | 2,9 / 2,9 | 6,0 / 6,1 |

- Kvar efter del 2: val/dag är 2–4 (mål 1–2), och `gq_fraga`, `glassbil`, `knack` och `dorrklocka` upprepas inom en vecka. Det tas i del 5 (dirigent som fördelar händelserna). Barnen i barnfamiljen har lägre humör (ca 49) och hälsa (ca 65) än de vuxna. Sparsamma familjer samlar mycket pengar (ca 1 000 kr/dag); ingen ändring än.
- Del 3 (v255): fri vilja Full / Behov / Av (`G.set.fw` + nytt fält `G.set.fwl`, standard 'full', `fwLv()` i sim.js). Mät ett läge med `FW=behov` eller `FW=av` före kommandot. 60 dagar, frö 1, spar: Behov ger humör 41–48 (ensam 48, par 47, barn 41, pension 42, fattig 45), alla går plus, men jobbnivån stannar på 0–4 och sjukdomarna blir fler (2,5–4,5 per person) utan jogging. Av ger humör kring −50 och 12–45 aviseringar/dag, eftersom testspelaren inte gör något.
- Del 4 (v256): mät med `node tools/test/grannar.js [dagar] [frö]` (300 dagar på ca 15 s). Utgångsläge: alla grannar dog vid exakt 85, samtalshumöret stod still på 50, ovänskaperna växte ikapp vänskaperna (29 mot 31 efter 120 dagar), bara 4 födslar på 300 dagar och befolkningen gled mot 42. Efter (300 dagar, frö 1–3): befolkning 17–34, 20–39 födda, döda 76–96 år, vänner 14–87 mot ovänner 1–17, humör (n.mood) 25–48 och bakgrundshumör 65–81. Kvar: omsättningen varierar mycket mellan frön (7–51 utflyttade på 300 dagar). Ryktena upprepar samma sorts text ("X och Y slogs nästan", "X ljög för Y"); det hör till del 5.
- Del 5 (v257): `dirigent.js` sitter i `evFire` och svarar kort, sjalv eller nej (`evFire` returnerar samma, false för nej). Regler i `DIR`: 2 kort/dag, 180 min mellan, 7 dagars spärr (minst, även om `E.cd` är kortare), listorna `alltid`, `plats` och `vardag`. `x.tvinga` gör alltid ett kort (spelarens "Fråga hur det är på riktigt"). 60 dagar, frö 1, spar: val/dag 1,4–1,8 (självval 0,1–0,4, inställda 0,8–1,5), upprepade kort 0–4, avis 2,5–8,0/dag. Barnfamiljens humör 45 (förut 51) – kan vara slumpen, se över i del 6. Notiserna (toast) är fortfarande 7–23/dag.

**Kända brister:**
- Provspelad vecka (v249, `node tools/test/provspel.js`): inga fel. Att se över:
  - Färdigheterna: klart (v250). Nivå 5 tar ca ett flitigt levnadsår, toppen av karriären ca 9–12 levnadsår med bara fri vilja.
  - Notiserna: klart (v251). Högst två i stående läge, småprat bara när inget annat syns (`TOAST_LAG` i ui.js).
  - Humöret: inget fel. Provspelet mätte först bara stämningarna (`moodletSum`). Det verkliga humöret (`s.mood`) ligger i snitt kring 50: Glad 74 % av timmarna, Strålande 22 %, Okej 4 % och aldrig Missnöjd. Möjligen för lätt, men det är ett designval.
  - Toa och dusch före jobbet: klart (v252, `prepAct` i sim.js). Läggdags före arbetsdagar: klart (v253, `bedAct` i sim.js, sömnen fortsätter 21–05). Kvar att se över: de vuxna kommer hem från jobbet med 15–35 i energi (arbetsdagen tar ca 34), och morgonjoggen före jobbet tar ca 20.
- Bussens dörrar öppnas inte vid hållplatserna.
- Bussens destinationsskylt lyser inte på natten.
- Bebisfasen är nu 21 dagar (förut 2). Det behöver provspelas så att den inte blir långtråkig.

**Den levande staden (plan):**
1. Stadens puls (`stadspuls.js`): klar. Mäter besök, kassa, trend, trivsel och befolkning per dag. Testa med `node tools/test/stad.js 120`.
2. Mål för NPC:er (`npcmal.js`): klar. 9 mål som styr vardagen, där företagsmålet tar lediga butikslokaler. Under 120 testdagar blir ca 30 mål klara och 10 misslyckas.
3. Stadsmotorn (`stadsmotor.js`): klar. Butiker stänger efter kassan, lediga lokaler fylls efter årstiden, nybyggen kräver trivsel och ekonomi, och stadsdelarnas skick ger skräp eller blomlådor. Reglerna ligger i `SM`. Händelserna sparas i `G.stad.kr`. Alla tomter är oftast tagna, så nybyggen är ovanliga.
4. Stadskrönikan (`kronika.js`): klar. Ett kapitel per månad i Stadsarkivet, byggt av `G.stad.kr` och stadens puls.

Alla fyra stegen är klara. Balansen är justerad (v170): alla platser går plus utom torget, som går ungefär jämnt. Utflyttningen följer trivseln och befolkningen ligger på 21–30 under 300 testdagar.

Observation från testet: NPC:erna stannar ofta hemma. Parken lockar nu mer vid fint väder och på helger och torget på lördagar, men på hösten och vintern är parken nästan tom.

Spelaren kan påverka stadsdelarnas skick (`stadsskick.js`, v171).

Spelaren kan driva ett eget företag i en ledig butikslokal (`foretag.js`, v172). Det kan bara öppnas när en lokal är ledig, och det händer bara ibland.

Familjen kan anställa en granne i butiken (`anstalld.js`, v173). Grannar som blivit arbetslösa får inte längre automatiskt ett nytt jobb (`nbInit` delar ut jobbet en gång, `n.wkInit`).

En butikslokal blir ledig 4–5 gånger per år och står tom 7–14 dagar, med en notis till familjen (v174).

Butiksgatan har tre butikslokaler (v175). Butikerna är listade i `SHOP_UNITS` och `SHOP_IDS` i `stad.js` och koden fungerar för valfritt antal, utom posterna `butik3` och `butiksjobb3` som behöver en ny rad per lokal i `stadspuls.js` och `anstalld.js`.

Den anställda kan bli sjuk och be om löneförhöjning (v176).

Butiksgatan med tre butiker är kontrollerad i 3D-vyn (fasader, skyltar och inredning ser rätt ut). Grannar handlar oftare där de känner ägaren eller den anställda (`spKand` i `stadspuls.js`, v177).

Företagskedjan är genomspelad med `node tools/test/foretag.js [dagar] [--utan-anst] [--nej]` (v178). En butik ger ca 80–200 kr om dagen och betalar tillbaka sig på 4–6 månader, och en anställd ger lite mer men med risk.

Nio husmallar att bygga på en tom tomt (`HEM_LAYOUTS` i `hemhus.js`), varav fem nya i v179: Torpet, Stadsradhuset, Funkisvillan, Bungalowen och Herrgården. Alla möbler får plats (kontrollerat med `canPlace`). Herrgården (16×10) passar bara på de större tomterna.

Egna tomter i stan går att bygga och inreda med vanliga byggläget (`egnatomt.js`, v180). Tomten lånar hemmets byggplan (18×12) en stund, så ett hus där får vara högst ca 18×10 även om tomten är större. Byggrutan visar planritningar (`husPlan`).

Egna hus kan hyras ut (`uthyrning.js`, v181). Ett hus värt ca 36 000 kr ger 2 200 kr i månaden med normal hyra. Det slits ca 0,3 skick per dag, så det behöver renoveras ungefär var femte månad. En dålig hyresvärd (skick under 35) blir av med hyresgästen på 1–2 månader. Hyresgästerna syns i stan (v182): fönsterljus enligt `uhHemma` och figurer vid dörren enligt `uhUte`. På tomter med gatan i norr står de bakom huset sett från kameran. Man kan knacka på hos hyresgästerna (`uhKnacka`, v183): fika, obetald hyra (`H.skuld`) och önskemål (`H.ons`, sådant som ställs ut på gården via `uhPlats`). Vräkning efter två obetalda hyror (`uhVrak`, v184). Skulden går till Kronofogden (`city().uhKrav`) och drivs in på fredagar. I ett test kom ca 88 % av skulden in. Fliken Uthyrning i Mäklaren (`uhTab`, v185) har samma upplägg som fliken Fastigheter (`fastighet.js`). Hyror från tidigare hyresgäster summeras i `city().uhSum`. Förvaltare per hus (`E.forv`, `uhForvDag`, v186). Med hög hyra i ett år gav en förvaltare +23 600 kr netto och huset i fint skick. Utan förvaltare blev det +19 250 kr, och huset förföll till 5/100 och stod tomt. Belåning av egna hus (`belana.js`, v187): ett bolån med `obj: { slot }`. Hyran räknas in via en wrap på `lanWeekPay`, men bara medan `lanApply` och `lanScore` körs (`BEL.on`). Hyran betalas varje fredag (v189, `UH.andel` = 2 % av värdet per vecka, `uhMig` räknar om gamla hyresgäster). Ett hus utan lån betalar tillbaka sig på ca 50 veckor. Med förvaltare går belåning jämnt ut när lånet är ungefär en tredjedel av husets värde. Sökande hyresgäster av olika sort (`UH_TYP`, `H.sok`, `uhValModal`, v190). Hyresgäster från före v190 räknas som par. Hyresgäster är NPC:er med `n.hyr = tomt` (`hyresgaster.js`, v191). `households()` döljer dem, så de får inget eget hus, och `H.ids` pekar på dem. Grannliv (v192): vid vänskap ≥ 25 bjuder hyresgästerna på middag på lördagar (`H.bjud` = dag, `hgBjuden`, kl 17–22). Då släpper `canGo` in familjen, `peopleFor` ger hyresgästerna och `actOK` tillåter bara `hyr_middag`. Vid vänskap ≥ 35 kommer de på besök på söndagar via `G.arrivals`. **`weekday()`: 0 = söndag, 5 = fredag** (CLAUDE.md är rättad).

Byggytan för egna tomter förblir 18×10 (bestämt: inte värt en ombyggnad av motorn).

Byggläge (`bygglage.js`, v196): fristående editor i helskärm (planritnings-app). Bestämt: editorn ritar på spelets rutnät (G.lot, väggar på rutkanter, 0/90°), och 1 ruta = 1,5 m (`RUTA_M` i `data.js`, `BO_M2` = 2,25). Öppnas via `homeButton` och `setMode('build')`, och ligger ovanpå byggläget (UI.mode = 'build'), så att `planStart`/`planCost`/`planAccept` och UNDO återanvänds. Steg: 1) datamodell + 2D + mått – klart. 2) 3D-dockskåp (`bygg3d.js`, egen WebGLRenderer, väggar/golv byggs från G.lot, möbler med Builder3) – klart. 3) dörrar/fönster/trappor (`byggdorr.js`, krokar `blHookDown/Draw/Pop` i bygglage.js) – klart. Föremål räknas in i bygget via `blSnap`/`blTotal`/`blRevert`. 4) möbler i editorn (`byggmobler.js`, 2D och 3D med `b3Ray`/`b3Ghost`) – klart. Gamla Köpa-läget finns kvar för egna tomter (`etStart`). Regel (v200): först välja med ett tryck, sedan dra – drag på något som inte är valt panorerar/snurrar (`bmTap3`, `blTap`-wrappers, `bdSelOp`). Menyer (v201): `BL.hide` (▾/▴, klassen `hide` på #bygg), katalogen göms vid `BL.sel`, `blBusy()` sätter klassen `drag` under dragning i 2D och 3D, och en `@media` för liggande läge med låg höjd. Krokarnas move/end körs i `withLv(viewLv())` i pekarhanteringen (v202, annars hamnade saker på våning 1). Liggande (v203): `blLand()` lägger popupen som sidopanel (`.bl-pop.side`) och `blFit` lämnar 236 px till höger; ResizeObserver zoomar om vid vridning. 3D-golvet har hål enligt `stairHoles(lv)`. Helhetstest: `node tools/test/bygghus.js` (två våningar, dörrar, fönster, trappa, möbler, figuren går upp och sover). 5) ytor/material + kostnad. Tills steg 4–5 är klara går Möbler och Ytor via det gamla läget.

**Nästa:** provspela i riktiga spelet hur det känns, eller gå vidare till något nytt område.
