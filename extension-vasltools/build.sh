#!/bin/sh
# Construit l'extension VASL « VASL Tools compatibility » :
#   VENGINE=/chemin/VASSAL/lib/Vengine.jar sh build.sh
#   → dist/VASLweb-VASLTools.vmdx
# Sans VENGINE, VASSAL 3.7.14 est téléchargé dans build/ (GitHub).
# Compile contre le vrai Vengine.jar, lance les essais, zippe le .vmdx.
set -e
cd "$(dirname "$0")"
B=build
if [ -z "$VENGINE" ]; then
  VENGINE=$B/VASSAL-3.7.14/lib/Vengine.jar
  if [ ! -f "$VENGINE" ]; then
    mkdir -p "$B"
    curl -fsSL https://github.com/vassalengine/vassal/releases/download/3.7.14/VASSAL-3.7.14-linux.tar.bz2 | tar xj -C "$B"
  fi
fi
LIB=$(dirname "$VENGINE")
rm -rf "$B/classes" "$B/test" "$B/vmdx" && mkdir -p "$B/classes" "$B/test" "$B/vmdx" dist
javac -nowarn --release 11 -encoding UTF-8 -cp "$VENGINE:$LIB/*" -d "$B/classes" $(find src -name '*.java')
javac --release 11 -encoding UTF-8 -cp "$B/classes" -d "$B/test" test/*.java
java -cp "$B/classes:$B/test:$VENGINE:$LIB/*" ReparationTest
cp ressources/* "$B/vmdx/"
cp -r src "$B/vmdx/src"
cp -r "$B/classes/VASL" "$B/vmdx/VASL"
rm -f dist/VASLweb-VASLTools.vmdx
(cd "$B/vmdx" && zip -qr -X ../../dist/VASLweb-VASLTools.vmdx buildFile.xml extensiondata moduledata src VASL)
echo "dist/VASLweb-VASLTools.vmdx"
