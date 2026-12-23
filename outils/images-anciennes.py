#!/usr/bin/env python3
"""Images de pions retirées ou renommées par VASL -> js/donnees/images-anciennes.js

    git clone --filter=blob:none --no-checkout https://github.com/vasl-developers/vasl
    python3 outils/images-anciennes.py <clone de vasl>

Pour chaque image de dist/images présente dans une version publiée (tag) et
absente aujourd'hui de develop ou de la dernière stable, sous toute
extension, garde le dernier tag qui l'a. À relancer après une version de VASL.
"""
import collections, json, os, re, subprocess, sys

def git(*a):
    return subprocess.run(['git', '-C', sys.argv[1], '-c', 'core.quotepath=off', *a],
                          capture_output=True, text=True, check=True).stdout

def cle(t):                      # bêtas avant leur version définitive
    m = re.fullmatch(r'v(\d+)\.(\d+)\.(\d+)(?:-beta(\d+))?', t)
    return m and (int(m[1]), int(m[2]), int(m[3]), int(m[4]) if m[4] else 999)

def images(ref):
    return [x[len('dist/images/'):] for x in git('ls-tree', '-r', '--name-only', ref, 'dist/images').split('\n') if x]

base = lambda x: re.sub(r'\.(svg|gif|png)$', '', x, flags=re.I)

tags = sorted((t for t in git('tag').split() if cle(t)), key=cle)
stable = [t for t in tags if 'beta' not in t][-1]
# Il faut l'image dans les deux bases que VASLweb peut lire.
actuelles = {base(x) for x in images('origin/develop')} & {base(x) for x in images(stable)}
dernier = {}
for t in tags:
    for x in images(t):
        dernier[x] = t
par_tag = collections.defaultdict(list)
for x, t in dernier.items():
    # Ce que l'une des deux bases a encore se trouve par le repli ordinaire.
    if base(x) not in actuelles and t not in (tags[-1], stable):
        par_tag[t].append(x)
sortie = os.path.join(os.path.dirname(__file__), '..', 'js', 'donnees', 'images-anciennes.js')
with open(sortie, 'w', encoding='utf-8') as f:
    f.write('// Images de pions que VASL a retirées ou renommées, et la dernière version\n'
            '// (tag du dépôt) qui les a : un log joué avec un VASL ancien les nomme encore.\n'
            f'// Produit par outils/images-anciennes.py (develop et {stable}) : ne pas modifier.\n'
            'const IMAGES_ANCIENNES = {\n')
    for t in sorted(par_tag, key=cle):
        f.write(f'  {json.dumps(t)}: [\n')
        for x in sorted(par_tag[t]):
            f.write(f'    {json.dumps(x, ensure_ascii=False)},\n')
        f.write('  ],\n')
    f.write('};\n')
print(sum(map(len, par_tag.values())), 'images,', len(par_tag), 'versions ; stable', stable)
