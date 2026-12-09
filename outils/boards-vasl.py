#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════
# LISTE DES BOARDS VASL — js/donnees/boards-vasl.js
# À relancer à la main quand VASL ajoute des boards. Lit
# boards/v5boardVersions.xml du dépôt VASL (branche develop) et garde le
# nom de chaque board (sans le préfixe « bd ») : la lecture du schéma
# d'une fiche (js/ob-carte.js) y vérifie les numéros lus (« 16a », « 18a »,
# « 10z »…), y compris hors ligne et dans outils/test-ob.html.
#
# Usage :
#   GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 -b develop \
#       https://github.com/vasl-developers/vasl.git vasl
#   python3 -I outils/boards-vasl.py vasl
# ═══════════════════════════════════════════════════════════════
import sys, os, json, subprocess
import xml.etree.ElementTree as ET

ICI = os.path.dirname(os.path.abspath(__file__))
SORTIE = os.path.join(os.path.dirname(ICI), 'js', 'donnees', 'boards-vasl.js')

def main(vasl):
    racine = ET.parse(os.path.join(vasl, 'boards', 'v5boardVersions.xml')).getroot()
    noms = []
    for e in racine.iter('boarddata'):
        n = (e.get('name') or '').strip()
        if n and n not in noms:
            noms.append(n)
    try:
        rev = subprocess.run(['git', '-C', vasl, 'rev-parse', '--short=8', 'HEAD'],
                             capture_output=True, text=True).stdout.strip()
    except OSError:
        rev = ''
    with open(SORTIE, 'w', encoding='utf-8', newline='\n') as f:
        f.write("// Noms des boards VASL (boards/v5boardVersions.xml, sans « bd ») — fichier\n")
        f.write("// produit par outils/boards-vasl.py ; ne pas modifier à la main.\n")
        f.write(f"// VASL develop {rev or '?'} ; {len(noms)} boards.\n")
        f.write('const BOARDS_VASL = ' + json.dumps(noms, ensure_ascii=False) + ';\n')
        f.write("if(typeof module === 'object' && module.exports) module.exports = BOARDS_VASL;\n")
    print(f'{SORTIE} : {len(noms)} boards')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit('usage : boards-vasl.py <clone du dépôt vasl>')
    main(sys.argv[1])
