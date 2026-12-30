# Ljudkällor

Alla ljudfiler i spelet och i ljudproven, med källa, upphovsperson och licens. Licensen är kontrollerad på varje fils egen sida (Freesound) eller i paketets licensfil (Kenney). Kodljud (WebAudio i `js/ljud.js`) är egna och har ingen fil.

## Ljudprov (`tools/ljudprov/`, inte i spelet)

### Musik (egna kompositioner)
| Fil | Källa | Upphov | Licens |
|---|---|---|---|
| musik-akustisk.mp3 | Egen komposition, noter i `tools/musik/prov.js`, renderad med mojulo 3.3.0 (Apache-2.0) | Liv Sim 2 | CC0 1.0 |
| musik-lofi.mp3 | Egen komposition, `tools/musik/prov.js`, mojulo 3.3.0 | Liv Sim 2 | CC0 1.0 |
| musik-folk.mp3 | Egen komposition, `tools/musik/prov.js`, mojulo 3.3.0 | Liv Sim 2 | CC0 1.0 |

### Effekter (Kenney, hämtade från OpenGameArt.org)
| Fil | Originalfil | Paket och källa | Upphov | Licens |
|---|---|---|---|---|
| sfx-klick.mp3 | click_002.ogg | Interface Sounds 1.0, https://opengameart.org/content/interface-sounds | Kenney (www.kenney.nl) | CC0 1.0 |
| sfx-oppna.mp3 | open_001.ogg | Interface Sounds 1.0 (som ovan) | Kenney | CC0 1.0 |
| sfx-stang.mp3 | close_001.ogg | Interface Sounds 1.0 | Kenney | CC0 1.0 |
| sfx-lyckat.mp3 | confirmation_001.ogg | Interface Sounds 1.0 | Kenney | CC0 1.0 |
| sfx-fel.mp3 | error_004.ogg | Interface Sounds 1.0 | Kenney | CC0 1.0 |
| sfx-niva.mp3 | confirmation_004.ogg | Interface Sounds 1.0 | Kenney | CC0 1.0 |
| sfx-klocka.mp3 | bong_001.ogg | Interface Sounds 1.0 | Kenney | CC0 1.0 |
| sfx-pengarin.mp3 | handleCoins.ogg | RPG Audio (50 RPG sound effects), https://opengameart.org/content/50-rpg-sound-effects | Kenney | CC0 1.0 |
| sfx-placera.mp3 | bookPlace1.ogg | RPG Audio (som ovan) | Kenney | CC0 1.0 |
| sfx-pengarut.mp3 | chip-lay-1.ogg | Casino Audio, https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips | Kenney | CC0 1.0 |

### Miljöljud (Freesound.org, förhandslyssningen i MP3, 40 s utklipp)
| Fil | Originalljud | Källa | Upphov | Licens |
|---|---|---|---|---|
| miljo-park.mp3 | AMBPark Hoglands park lively day ambience with birds, people, and traffic, Karlskrona, Sweden | https://freesound.org/people/vhio/sounds/795569/ | vhio | CC0 1.0 |
| miljo-kafe.mp3 | Cafe/Coffee shop | https://freesound.org/people/Ultra-Edward/sounds/823831/ | Ultra-Edward | CC0 1.0 |
| miljo-regn-ute.mp3 | Raining Outside | https://freesound.org/people/CarikaDarvall/sounds/764487/ | CarikaDarvall | CC0 1.0 |
| miljo-regn-inne.mp3 | Rain on window | https://freesound.org/people/cb9382/sounds/872403/ | cb9382 | CC0 1.0 |
| miljo-natt.mp3 | Night, crickets, insects, summer, distant voices, cottage, Ontario, 10.mp3 | https://freesound.org/people/TRP/sounds/576945/ | TRP | CC0 1.0 |

## I spelet (`ljud/`)

<!-- spelet:start -->
### Effekter och miljöljud (`ljud/fx/`, `ljud/miljo/`)
| Fil | Original | Källa | Upphov | Licens |
|---|---|---|---|---|
| klick.mp3 | click_002.ogg | Kenney, Interface Sounds 1.0, https://opengameart.org/content/interface-sounds | Kenney (www.kenney.nl) | CC0 1.0 |
| oppna.mp3 | open_001.ogg | Kenney, Interface Sounds 1.0, https://opengameart.org/content/interface-sounds | Kenney (www.kenney.nl) | CC0 1.0 |
| stang.mp3 | close_001.ogg | Kenney, Interface Sounds 1.0, https://opengameart.org/content/interface-sounds | Kenney (www.kenney.nl) | CC0 1.0 |
| pengar-in.mp3 | handleCoins.ogg, handleCoins2.ogg | Kenney, RPG Audio, https://opengameart.org/content/50-rpg-sound-effects | Kenney (www.kenney.nl) | CC0 1.0 |
| pengar-ut.mp3 | chip-lay-1.ogg, chip-lay-2.ogg, chip-lay-3.ogg | Kenney, Casino Audio, https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips | Kenney (www.kenney.nl) | CC0 1.0 |
| dorr-oppna.mp3 | doorOpen_1.ogg, doorOpen_2.ogg | Kenney, RPG Audio, https://opengameart.org/content/50-rpg-sound-effects | Kenney (www.kenney.nl) | CC0 1.0 |
| dorr-stang.mp3 | doorClose_1.ogg, doorClose_2.ogg, doorClose_3.ogg, doorClose_4.ogg | Kenney, RPG Audio, https://opengameart.org/content/50-rpg-sound-effects | Kenney (www.kenney.nl) | CC0 1.0 |
| bok.mp3 | bookFlip1.ogg, bookFlip2.ogg, bookFlip3.ogg | Kenney, RPG Audio, https://opengameart.org/content/50-rpg-sound-effects | Kenney (www.kenney.nl) | CC0 1.0 |
| klader.mp3 | cloth1.ogg, cloth2.ogg, cloth3.ogg, cloth4.ogg | Kenney, RPG Audio, https://opengameart.org/content/50-rpg-sound-effects | Kenney (www.kenney.nl) | CC0 1.0 |
| steg-tra.mp3 | Footsteps on Wood Floor.wav | https://freesound.org/people/mrh4hn/sounds/426620/ | mrh4hn | CC0 1.0 |
| steg-matta.mp3 | Footsteps on carpet | https://freesound.org/people/izzylikesnoise/sounds/761118/ | izzylikesnoise | CC0 1.0 |
| steg-kakel.mp3 | Footsteps, Tile, Male Sneakers, Slow Pace.wav | https://freesound.org/people/SpliceSound/sounds/170506/ | SpliceSound | CC0 1.0 |
| steg-gras.mp3 | Hiking Boot Footsteps on Grass | https://freesound.org/people/Fission9/sounds/521587/ | Fission9 | CC0 1.0 |
| steg-sno.mp3 | Footsteps_Mountain_Boots_Snow_Walk_Mono.wav | https://freesound.org/people/Nox_Sound/sounds/613849/ | Nox_Sound | CC0 1.0 |
| hund.mp3 | Small Dog Barking | https://freesound.org/people/Jofae/sounds/361544/ | Jofae | CC0 1.0 |
| katt.mp3 | cat meow | https://freesound.org/people/tuberatanka/sounds/110011/ | tuberatanka | CC0 1.0 |
| katt2.mp3 | Small Cat Meow | https://freesound.org/people/PolterKaist/sounds/795848/ | PolterKaist | CC0 1.0 |
| toalett.mp3 | TOILET_FLUSH.WAV | https://freesound.org/people/dansotak/sounds/137403/ | dansotak | CC0 1.0 |
| bil.mp3 | TRANSPORTATION CAR PASS BY 01.wav | https://freesound.org/people/sengjinn/sounds/176215/ | sengjinn | CC0 1.0 |
| buss-dorr.mp3 | Bus door opening 1 8 | https://freesound.org/people/drrumi/sounds/837922/ | drrumi | CC0 1.0 |
| matlagning.mp3 | Egg frying in pan | https://freesound.org/people/Squidems/sounds/709951/ | Squidems | CC0 1.0 |
| dusch.mp3 | Running shower | https://freesound.org/people/Froey_/sounds/644518/ | Froey_ | CC0 1.0 |
| tangentbord.mp3 | Typing on a keyboard | https://freesound.org/people/SamsterBirdies/sounds/489424/ | SamsterBirdies | CC0 1.0 |
| disk.mp3 | Sink faucet dishes | https://freesound.org/people/itinerantmonk108/sounds/874244/ | itinerantmonk108 | CC0 1.0 |
| park.mp3 | AMBPark Hoglands park lively day ambience with birds, people, and traffic, Karlskrona, Sweden | https://freesound.org/people/vhio/sounds/795569/ | vhio | CC0 1.0 |
| kafe.mp3 | Cafe/Coffee shop | https://freesound.org/people/Ultra-Edward/sounds/823831/ | Ultra-Edward | CC0 1.0 |
| regn-inne.mp3 | Rain on window | https://freesound.org/people/cb9382/sounds/872403/ | cb9382 | CC0 1.0 |
| natt.mp3 | Night, crickets, insects, summer, distant voices, cottage, Ontario, 10.mp3 | https://freesound.org/people/TRP/sounds/576945/ | TRP | CC0 1.0 |

### Musik (`ljud/musik/`)
| Fil | Källa | Upphov | Licens |
|---|---|---|---|
| bebis.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| begravning.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| brollop.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| dag.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| examen.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| fest.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| inredning.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| jul.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| kvall.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| midsommar.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| morgon.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| natt.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| sorg.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
| stan.mp3 | Egen komposition, noter i `tools/musik/gitarr.py`, egna syntinstrument i `tools/musik/synt.py` (inga samplingar) | Liv Sim 2 | CC0 1.0 |
<!-- spelet:slut -->
