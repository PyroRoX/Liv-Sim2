# Musiken till Liv Sim 2

Låtarna är egna kompositioner för nylongitarr. Instrumenten är egna och räknas fram i kod (numpy, inga samplingar).

1. `python3 tools/musik/gitarr.py --kolla` kontrollerar taktlängder och letar meloditoner som skaver mot ackordet.
2. `python3 tools/musik/gitarr.py [namn ...]` renderar WAV till `tools/musik/ut/wav/` (ignoreras av git), ca 1,5 min för alla.
3. `node tools/ljud/bygg.js musik` gör MP3 (56 kbit/s, -18 LUFS) i `ljud/musik/` och skriver `js/musikdata.js`. Alla WAV-filer måste finnas.
4. Höj `LJ` i `sw.js`.

- `gitarr.py`: låtarna som data (ackord, plockmönster, melodi, stämmor per del).
- `synt.py`: instrumenten, rumsklangen och mixern, och de fyra första exemplen (regn, gitarr, moln, kaffe).
- `prov*.js(on)`: de äldsta proverna, gjorda med mojulo.
