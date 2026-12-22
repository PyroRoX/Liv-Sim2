# STATUS – Liv Sim 2

Senast uppdaterad: 2026-12-22
Version: livet2-v276 (cache-versionen i `sw.js`, syns i Inställningar)

**Fungerar:** behov och stats, ekonomi, relationer och samtal, händelser, hemmet med våningar och inredning, staden med trafik, bussar och gatuliv, bostadsmarknad (mäklare, budgivning, hyra, porttelefon, lägenhetshus), telefonens appar, dejtingappen Hjärtsvep och fler dejtingval i samtal, 3D-vyn, egna fordonsmodeller (lastbil, polisbil, post, stadsbuss och glassbil), riktig kalender (365 dagar, datum, helgdagar, evenemang och pynt på riktiga datum, månadsbläddring), levnadsår (ålder, födelsedagar, graviditet, lån i år), Heliga Kors kyrka med kyrkogård (klar och testad: krocktest 0, inga konsolfel). Hela listan finns i `SPELINNEHALL.md`.

**Pågår:** Byggläget är klart i alla 5 steg (rum, väggar, dörrar, fönster, trappor, möbler, golv och väggfärg i både 2D och 3D). Gå runt (🚶) och kostnadssammanställningen är klara (v212). Väggens två sidor har egen färg (`wallSide` i world.js, w[2] = minussidan, v213).

**Arbetsflöde:** två hjälpagenter i `.claude/agents/`: `kollaren` (Haiku, effort low, bara läsa och köra: tester, rutinkollar och sökningar) och `assistenten` (Sonnet, effort medium: data, mekaniska ändringar, diffgranskning och `SPELINNEHALL.md`/`STATUS.md`). De används bara när jobbet tar minst 3–4 verktygsanrop. Ingen av dem committar, utan Opus kontrollerar och committar.

**Grafikpolish (pågår):** genomgången och listan finns i `GRAFIKPOLISH.md`. Steg 2 görs ett område i taget: 1) fel med prioritet 1 (klart, v241), 2) gränssnittet (klart, v242), 3) ljus (klart, v243), 4) staden (klart, v244), 5) hemmet (klart, v245), 6) figurer och husdjur (klart, v246), 7) 3D och byggläget (klart, v247), 8) finputs (klart, v248). Hela genomgången är klar. Kvar för användaren: göra om händelsebilderna `ev-hol-lucia.webp` och `intro.webp` i ComfyUI. Verktyg: `tools/test/galleri.js` och `tools/test/ritning.js`.

**Snyggare möbler (klart, v274):** uppdraget i tre steg. 1) byggklossar och material (`mobelform.js`): klart. 2) prov på sex möbler (`mobelny.js`: alla sängar, soffor, stolar och spisar samt byrån och krukväxten): klart och godkänt, sedan steg 3. 3) alla kategorier i tur och ordning: vardagsrum, sovrum, kök, badrum, dekor, hobby och barn, husdjur/garage/våningar, utomhus/natur/skyltar, företag/kyrka.
- Steg 3 klart, en kategori i taget i ordningen: vardagsrum (klart, `mobvardag.js`, v263), sovrum (klart, `mobsovrum.js`, v264), kök (klart, `mobkok.js`, v265), badrum (klart, `mobbad.js`, v266), dekor (klart, `mobdekor.js`, v267), hobby + barn (klart, `mobhobby.js`, v268), husdjur + garage + våningar (klart, `mobhus.js`, v269), trädgård + natur (klart, `mobute.js`, v270), stadsföremål + skyltar (klart, `mobstad.js`, v271), fasad + trapphus (klart, `mobfasad.js`, v272; klotter och fläckar är kvar som målning), företag (klart, `mobforetag.js`, v273), kyrka (klart, `mobkyrka.js`, v274). Kvar som förut med flit: mattor (`rug`), fläckar och sprickor (`wallstain`, `dampstain`, `crackedtile`, `mess`), klotter och fasadfläckar (målning) samt sten och stenblock (redan kulor).
- Test: `node tools/test/mobler.js [kategori|alla] [--bild]` ritar alla möbler i alla färger och vridningar i 2D och 3D i tre parallella delar. Fel: ritfel, tom bild, delar utanför rutorna (bara omgjorda, listan `OMGJORD`), ändrad sitt-/liggyta mot `tools/test/mobhojd.json`. Varningar: cirklar i djupordningen och platta bilder i 3D. `--bild` sparar `tools/test/ut/mobler-<kategori>.png`.
- Prestanda vardagsrummet (median av 9, svänger ±10 % mellan körningar): 2D −3 till +11 %, byggläget −1 till +20 %, 3D-bildrutan +10 %. Glans (Phong) bara på glas, annars Lambert: Phong kostade 3–4 ms per bild med 54 möbler.
- Prestanda sovrummet (median av 9): 2D −7 till +13 %, byggläget +3 till +18 %, 3D-bildrutan −8 till +9 %. Siffrorna svänger lika mycket mellan körningar med samma kod.
- Prestanda köket (median av 9): 2D −5 %, byggläget −9 %, 3D-bildrutan 0 %.
- Prestanda badrummet (median av 9): 2D −2 %, byggläget −10 %, 3D-bildrutan +10 % (duschen byggs nu bara om när den är på). Att bygga en badrumsmöbel i 3D tar ca 0,8 ms (förut 0,45), men det sker en gång.
- Prestanda dekoren (median av 7–9, golvur, väggklocka, palm, gardin, kristallampa, fotohylla, lavalampa, larm): 2D −13 till +7 %, byggläget +2 till +28 %, 3D-bildrutan +11 till +17 %, att bygga en möbel i 3D ca 0,65 ms (en gång). Mätningarna svänger mycket på den här maskinen. Delar som rör sig har `live: 1` (cachas inte), och klockornas visare, pendeln och lavan är egna små delar så att resten cachas.
- Prestanda hobby och barn (median av 7, dator2, flygel, trumset, hantlar, spjälsäng, gunghäst, biljard, symaskin): 2D −9 %, byggläget −9 %, 3D-bildrutan −4 %, att bygga en möbel 0,62 ms. Pallar och bänkar som står utanför rutan där man sätter sig finns i `UTANFOR_OK` i `tools/test/mobler.js`.
- Prestanda husdjur, garage och våningar (median av 7): 2D −19 %, byggläget −24 %, 3D-bildrutan −9 %, att bygga en möbel 0,55 ms.
- Prestanda trädgård och natur (median av 7): 2D +8 % (brus), byggläget +8 %, 3D-bildrutan −6 %. Nytt: `B.orb` är en cachad kula, och `OBJ[k].sz` lägger årstiden i cachenyckeln.
- Prestanda parker, torg och skyltar (median av 7): 2D 0 %, byggläget −3 %, 3D-bildrutan +13 % (brus, enskilt: klocktorn −12 %, gatlykta 0 %, stadsfontän −2 %). Stadsfontänens vatten rör sig bara i 2D.
- Prestanda fasad och trapphus (median av 7, med 4 rutor mellan föremålen): 2D −10 %, byggläget −7 %, 3D-bildrutan −12 %. `mobperf.js` ställer nu föremålen med lika stort mellanrum som det största föremålet, så inga överlappar.
- Prestanda företag (median av 7): 2D −16 %, byggläget −23 %, 3D-bildrutan −4 %.
- Prestanda kyrkan (median av 7): 2D +6 % (brus), byggläget −2 %, 3D-bildrutan −5 %.
- 3D: `mfMerge3` (mobelform.js) slår ihop en möbels delar per material när den byggs. `F3_ANIMIF` (fp3d.js) säger när en rörlig möbel faktiskt rör sig. 2D: `sortPrims` sveper i x-led (samma ordning som förut, kontrollerat).
- Nya ritfunktioner läggs i `mobelny.js` (eller en fil per kategori) med `Object.assign(DRAW, ...)`, och den gamla funktionen i `render.js`/`mobler.js` tas bort när kategorin är klar.
- Före och efter: `node tools/test/mobjamfor.js id,id [commit] [namn]` (`ROT=2` visar baksidan). Prestanda: `node tools/test/mobperf.js [id,id|alla] [commit] [omgångar]`. Provet: 2D −8 %, byggläget −7 %, 3D-bildrutan −12 % (gräns +10 %).
- Djupordningen i 2D: delar i samma möbel kan gå i cirkel (51 gamla möbler hade det). `cycleBreak` i `render.js` ritar först den del i cirkeln som täcker minst av det den borde ligga bakom. Detaljer på en sida (vred, handtag) ska ändå börja precis vid sidan.
- Sitt- och liggytor mäts med en stråle i 3D. De är oförändrade (säng 19/21, soffa 19/24, stol 16/18).

**Prestanda (pågår, från v275):** uppdraget i sex steg: 1) mätverktyg (klart), 2) ritningen, 3) simuleringen, 4) sparfil och minne, 5) start och laddning, 6) kodkvalitet.
- Mät: `node tools/test/prestanda.js [--snabb]` (snabb: ca 20 s, full: ca 6 min med 3 omgångar, nytt spel och dag 300). Mobil 390×844, processorn bromsad 4×, samma slumpfrö, ingen automatisk upplösningssänkning. Mer: `--dygn` (simuleringens fart), `--avtryck N` (samma frö ska ge samma sparfil efter N dygn, jämför före och efter med `git stash push js/`), `--profil <scen>`, `--profilsim`, `--anrop <scen>` (canvasanrop per bild), `--spar <scen>`, `--jamfor före efter`, `--ny300` (bygger om `tools/test/ut/prestanda-dag300.json`).
- Utgångsläge v274 (broms 4×, median, ms): hem 100 (p95 133), fart 3 117, stan 100, stan natt + regn 117, inredning/bygg 2D/bygg 3D/telefon 67, förstaperson 400–650. render() 30–75 ms. Frysningar över 100 ms: 14–27 per 3 s i hem och stan. Ett spelddygn: 207 ms i ett nytt spel, 3 317 ms på dag 300. Sparfil dag 300: 1,5 MB (rels 936 kB, varav 6 000 av 9 400 par med personer som inte finns kvar), 103 NPC:er.
- v275: `partnersOf`, `sxContacts`, `sxThirds` och `anyRel` gick igenom alla relationer varje gång. Nu finns ett index person → relationer (`relKeysOf` i sim.js). Ett spelddygn på dag 300: 3 317 → 470 ms, nytt spel 207 → 155 ms. Samma frö ger samma sparfil (avtryck efter 40 dygn oförändrat).
- v276: möblernas färdiga delar sätter tillbaka transformen i stället för save/restore (11 ms mindre per bild i hemmet med broms), och stan lägger bara till fasta delar nära skärmen (rutnät i `cityVisible`, city.js) i stället för alla 17 900. Pixlarna är identiska: `node tools/test/bildlika.js spara|jamfor <namn>` (9 scener, spelslingan stoppad, låst klocka).
- Fynd till steg 2: en bild i hemmet gör ca 330 save/restore, 1 250 beginPath och 980 fill. `restore` är den tyngsta enskilda posten i profilen. `neighborPrims` (city.js) bygger om rörliga delar varje bild.
- v277 (steg 2 klart): sorteringen av delarna använder en hög i stället för att leta igenom listan (samma ordning, kontrollerat i 16 kameralägen, 20–35 % snabbare), `shade` har ett minne i två steg utan nyckelsträng (5× snabbare per anrop, ca 700–1 000 anrop per bild), stadens nyckel räknar inte fram hela husstilen varje bild (`surSeed`), och toppfältet (`hud`/`glasTop`) skriver bara om klockan, namnet och pengarna när texten ändrats (hud 2,2 → 1,3 ms). Pixlarna är identiska (bildlika).
- Prövat och borttaget: ett mellanlager för stilla delar med omritning bara kring rörliga (ritcache). Pixelrätt men bara 3–8 % snabbare, eftersom ca 40 delar per bild rör sig (figurer, gungande träd, trafikljus, möbler utan färdig bild) och omritningen runt dem kostar nästan lika mycket. Glasets backdrop-filter: ingen tydlig skillnad.
- v278 (steg 3): frysningen på fart 3 kom från att staden byggdes om helt (ca 350–470 ms utan broms) när Mäklaren lade upp en annons (`boAd` → `ownChanged`). Ombyggnaden tar nu ca 150 ms: krockkontrollen `worldCheck` (ca 20 ms) körs först när någon läser `VW.last` (krocktestet), `B.rbox`/`B.cushion` räknar hörnen först när delen ritas, gräsfärgen har ett eget minne per ruta (`grassColor`), och `mfCached` sätter transformen med sex tal (3–4× snabbare). Ikappkörningen efter att spelet varit stängt går i bitar om ca 40 ms med en förloppsruta (`runGameMinutesBit` i main.js): samma slutläge som förut (kontrollerat med samma frö), längsta uppehåll ca 80 ms i stället för ca 1 s per 3 spelddygn på dag 300. Timskiften: högst 15–50 ms utan broms på dag 300, dygnsskiftet 40–100 ms inklusive stadens ombyggnad.
- Kvar i steg 3: stadens ombyggnad (`bldAll` + `worldFix` ca 95 ms, `bldPrims` ca 45 ms) görs fortfarande i en bildruta. `worldFix` behöver skyltarna som hinder, så ombyggnaden vid en annons kan inte hoppas över utan att gårdssaker kan hamna annorlunda.
- Kontroll av samma frö: `--avtryck N --dumpa fil.json` före och efter (med `git stash push js/`) och jämför filerna. Själva avtrycket kan skilja mellan körningar som görs vid olika klockslag.
- Mätfakta: utan bromsen tar en bild i hemmet ca 21 ms huvudtråd, varav render ca 90 %. Den här testmaskinen ritar canvas i mjukvara och bildtiderna svänger ±30 % mellan körningar, så jämför hellre JS-tid per funktion (`--kor`-skript) eller `--ab <scen> --cpu --broms 1 --uttryck "…X…"` (växlar ett uttryck av/på i samma sida). På en telefon ritas canvas oftast av grafikkretsen, så verkliga bildtider behöver provas där.

**Balans och levande värld (klart, v253–v258):** sex delar: 1) mätverktyget, 2) balans, 3) fri vilja i tre lägen, 4) grannar och bakgrundsvärld, 5) dirigent för händelserna (`dirigent.js`), 6) helhetsintrycket.
- Mät familjen: `node tools/balans.js 60 1 alla spar|slos` (ca 90 s). `DIAG=1` visar humörets delar, behov, stämningar, notiser och aviseringar. `FW=behov|av` mäter ett annat fri vilja-läge. Mät grannarna: `node tools/test/grannar.js [dagar] [frö]`.
- Slutläge v258 (60 dagar, frö 1, spar / slos):

| Typ | Kr slut | Humör | Nivå 5 dag | Sjuk/person | Val/dag | Avis/dag | Notiser/dag |
|---|---|---|---|---|---|---|---|
| ensam | 58 000 / 41 000 | 58 / 56 | – / 59 | 1,0 / 0 | 1,4 / 1,6 | 3,1 / 3,1 | 7 / 8 |
| par | 93 000 / 131 000 | 53 / 50 | – / – | 2,0 / 1,5 | 1,6 / 1,8 | 4,3 / 4,9 | 13 / 16 |
| barn | 82 000 / 31 000 | 56 / 56 | – / – | 1,5 / 1,0 | 1,9 / 1,8 | 5,5 / 6,3 | 17 / 18 |
| pension | 21 000 / 4 500 | 64 / 53 | – | 0 / 1,5 | 1,6 / 1,9 | 2,3 / 3,0 | 10 / 12 |
| fattig (1 500 kr) | 42 000 / 17 000 | 56 / 48 | – / – | 2,0 / 2,0 | 1,6 / 1,6 | 5,0 / 5,4 | 12 / 13 |
| mål | sparmål | 55–65 | ≥ 60 | ≤ 2 | 1–2 | ≤ 10 | – |

- Kvar att se över: humöret med slösstil i par och fattig (48–50) beror delvis på testspelaren. Den fattiga familjen med slösstil somnar på golvet ca 35 gånger på 60 dagar, för att testspelarens möbler stänger in sängen. Med sparstil händer det aldrig, och en riktig spelare får varningen 🚧. Sparsamma familjer går plus ca 1 000 kr/dag. I stället för att sänka det kostar de stora köpen mer (`PRIS` i `data.js`, v260), så ett eget hus tar några månader. Ryktestexterna är omgjorda (v259). Detaljerna från delarna finns i ändringsloggen i `SPELINNEHALL.md`.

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

**Nästa:** provspela i riktiga spelet hur balansen känns (särskilt 1–2 valkort per dag och befordringarna), eller gå vidare till något nytt område.
