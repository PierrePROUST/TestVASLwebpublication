#!/bin/sh
# Construit l'extension VASL « Rubble Generation » :
#   sh build.sh            → dist/VASLweb-RubbleGeneration.vmdx
# Compile src/ contre des stubs de l'API VASSAL/VASL (stubs/, jamais
# empaquetés : les vraies classes viennent de VASSAL et du module VASL),
# lance les essais (test/), puis zippe le .vmdx (buildFile.xml,
# extensiondata, moduledata, src/ et les classes, comme SASLDice.vmdx).
set -e
cd "$(dirname "$0")"
B=build
rm -rf "$B" && mkdir -p "$B/stubs" "$B/classes" "$B/test" "$B/vmdx" dist
javac -nowarn --release 11 -encoding UTF-8 -d "$B/stubs" $(find stubs -name '*.java')
javac --release 11 -encoding UTF-8 -cp "$B/stubs" -d "$B/classes" $(find src -name '*.java')
javac --release 11 -encoding UTF-8 -cp "$B/classes" -d "$B/test" test/*.java
java -Dfile.encoding=UTF-8 -cp "$B/classes:$B/test" RubbleCheckTest
cp ressources/buildFile.xml ressources/extensiondata ressources/moduledata "$B/vmdx/"
cp -r src "$B/vmdx/src"
cp -r "$B/classes/VASL" "$B/vmdx/VASL"
rm -f dist/VASLweb-RubbleGeneration.vmdx
(cd "$B/vmdx" && zip -qr -X ../../dist/VASLweb-RubbleGeneration.vmdx buildFile.xml extensiondata moduledata src VASL)
echo "dist/VASLweb-RubbleGeneration.vmdx"
