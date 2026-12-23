#!/bin/bash
# Renderar recepten i tools/musik/ut/*.json med mojulo till WAV i tools/musik/ut/wav/ (ignoreras av git).
# Kräver Node 22 och libpipewire-0.3-0. Kör: bash tools/musik/rendera.sh [namn ...]
cd "$(dirname "$0")/ut" || exit 1; mkdir -p wav
export MOJULO_HOST=claude-code MOJULO_SURFACE=box
LISTA=${@:-$(ls *.json | grep -v meta.json | sed 's/\.json$//')}
for n in $LISTA; do
  ut=$(npx -y mojulo@3.3.0 pack_audio create_beats --json @"$PWD/$n.json" 2>&1)
  echo "$ut" | grep -q '"ok": true' || ut=$(npx -y mojulo@3.3.0 pack_audio update_beats --json "{\"ref\":\"livsim-$n\",\"manifest\":$(node -e "const r=require('./$n.json');console.log(JSON.stringify({kind:r.kind,title:r.title,...r.params}))"),\"note\":\"ny version\"}" 2>&1)
  echo "$ut" | grep -q '"ok": true' || { echo "$n: FEL"; echo "$ut" | tail -3; continue; }
  loop=$(node -e "console.log(require('./$n.json').params.loop?'true':'false')")
  if [ "$loop" = true ]; then arg='{"ref":"livsim-'$n'","loop":true}'; else arg='{"ref":"livsim-'$n'","tail":3}'; fi
  p=$(npx -y mojulo@3.3.0 pack_audio export_beats --json "$arg" 2>&1 | grep -oE '"path": *"[^"]+"' | sed 's/.*"\(\/[^"]*\)"/\1/')
  [ -f "$p" ] && cp "$p" "wav/$n.wav" && echo "$n: OK" || echo "$n: export FEL"
done
