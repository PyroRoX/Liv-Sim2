# Musiken till Liv Sim 2

Låtarna är egna kompositioner, skrivna som noter i JavaScript och renderade med mojulo 3.3.0 (Apache-2.0, modellerade instrument utan samplingar).

1. `node tools/musik/prov.js` skriver recepten (`prov-*.json`).
2. `MOJULO_HOST=claude-code MOJULO_SURFACE=box npx -y mojulo@3.3.0 pack_audio create_beats --json @tools/musik/prov-akustisk.json`
3. `... pack_audio export_beats --json '{"ref":"livsim-prov-akustisk","tail":3}'` → `~/.mojulo/data/exports/livsim-prov-akustisk.wav`
   (kräver `libpipewire-0.3-0`, `apt-get install -y libpipewire-0.3-0`)
4. `ffmpeg -i in.wav -af "loudnorm=I=-18:TP=-1.5" -c:a libmp3lame -b:a 160k ut.mp3`

Undvik instrumentet `rhodes` i mojulo 3.3.0: det ger ett konstant band oavsett ackord.
