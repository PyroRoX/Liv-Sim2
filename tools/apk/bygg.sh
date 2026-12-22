#!/usr/bin/env bash
# Bygger Android-appen: apk/LivSim2.apk (laddas ner från https://pyrorox.github.io/Liv-Sim2/apk/LivSim2.apk).
# Spelets filer (SHELL i sw.js) följer med i appen, och appen kan sedan uppdatera spelet från GitHub (Inställningar).
# Kör från repots rot: bash tools/apk/bygg.sh
# Kräver java/javac och python3 med Pillow. Androids byggverktyg laddas ner första gången (ca 120 MB) till $SDK.
# Nyckeln (tools/apk/liv-sim2.keystore) committas inte. Spara den: en app signerad med en annan nyckel går inte
# att installera över den gamla utan att avinstallera (och då försvinner sparningen i appen).
set -euo pipefail
ROT="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$ROT"
SDK="${SDK:-$HOME/.cache/livsim2-android}"
BT="$SDK/android-15"; PLAT="$SDK/android-35-ext15"; JAR="$PLAT/android.jar"
if [ ! -x "$BT/aapt2" ] || [ ! -f "$JAR" ]; then
  echo "Hämtar Androids byggverktyg till $SDK …"; mkdir -p "$SDK"
  for f in build-tools_r35_linux.zip platform-35-ext15_r01.zip; do curl -sSfL -o "$SDK/$f" "https://dl.google.com/android/repository/$f"; (cd "$SDK" && unzip -q -o "$f" && rm "$f"); done
fi
KS="${KEYSTORE:-$ROT/tools/apk/liv-sim2.keystore}"; KP="${KEYSTORE_PASS:-livsim2-app}"
if [ ! -f "$KS" ]; then
  echo "Skapar en ny nyckel i $KS (spara den!)"
  keytool -genkeypair -keystore "$KS" -storepass "$KP" -keypass "$KP" -alias livsim2 -keyalg RSA -keysize 2048 -validity 20000 -dname "CN=Liv Sim 2" 2>&1 | grep -v "Picked up" || true
fi

VER=v$(sed -n "s/.*const C='livet2-v\([0-9]*\)'.*/\1/p" sw.js | head -1); NUM=${VER#v}
UT="$(mktemp -d)"; trap 'rm -rf "$UT"' EXIT
echo "Bygger appen med spelet $VER …"

# 1. spelets filer (samma lista som service workern)
mkdir -p "$UT/assets/spel"
node -e "const s=require('fs').readFileSync('sw.js','utf8');for(const f of eval(s.match(/const SHELL=(\[[^\]]*\])/)[1]))if(f!=='./')console.log(f)" | while read -r f; do
  mkdir -p "$UT/assets/spel/$(dirname "$f")"; cp "$f" "$UT/assets/spel/$f"
done
echo "livet2-$VER" > "$UT/assets/spel/version.txt"

# 2. resurserna (startskärm, notisikon, stil) och ikoner i alla storlekar
mkdir -p "$UT/res" && cp -r tools/apk/res/. "$UT/res/"
python3 - "$UT/res" <<'PY'
import sys, os
from PIL import Image
im = Image.open('icon-512.png').convert('RGBA')
for d, s in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    p = os.path.join(sys.argv[1], 'mipmap-' + d); os.makedirs(p, exist_ok=True)
    im.resize((s, s), Image.LANCZOS).save(os.path.join(p, 'ic_launcher.png'))
PY

# 3. resurser och manifest
"$BT/aapt2" compile --dir "$UT/res" -o "$UT/res.zip"
"$BT/aapt2" link -I "$JAR" --manifest tools/apk/AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$NUM" --version-name "$NUM" -A "$UT/assets" --java "$UT/gen" -o "$UT/base.apk" "$UT/res.zip"

# 4. Java → dex
mkdir -p "$UT/cls" "$UT/dex"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR:$BT/core-lambda-stubs.jar" -d "$UT/cls" $(find tools/apk/src "$UT/gen" -name '*.java') 2>&1 | grep -v "Picked up\|warning: \[options\]\|^Note:\|^1 warning" || true
[ -f "$UT/cls/io/github/pyrorox/livsim2/MainActivity.class" ] || { echo "Java-koden gick inte att kompilera"; exit 1; }
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$UT/dex" $(find "$UT/cls" -name '*.class') 2>&1 | grep -v "Picked up" || true
(cd "$UT/dex" && zip -q -j "$UT/base.apk" classes.dex)

# 5. justera och signera
mkdir -p apk
"$BT/zipalign" -f -p 4 "$UT/base.apk" "$UT/aligned.apk"
"$BT/apksigner" sign --ks "$KS" --ks-pass "pass:$KP" --key-pass "pass:$KP" --out apk/LivSim2.apk "$UT/aligned.apk" 2>&1 | grep -v "Picked up" || true
rm -f apk/LivSim2.apk.idsig
# 6. apk/version.json: appen letar efter en ny APK här (AppUppdatering.java)
python3 - "$NUM" <<'PY'
import sys, json, hashlib, os
b = open('apk/LivSim2.apk', 'rb').read()
json.dump({'kod': int(sys.argv[1]), 'namn': sys.argv[1], 'storlek': len(b), 'sha256': hashlib.sha256(b).hexdigest()}, open('apk/version.json', 'w'))
PY
"$BT/apksigner" verify apk/LivSim2.apk >/dev/null 2>&1 && echo "Klar: apk/LivSim2.apk ($(du -h apk/LivSim2.apk | cut -f1), spelet $VER)"
