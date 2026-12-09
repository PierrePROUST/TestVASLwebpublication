# Extension VASL « Rubble Generation »

Le bouton **« Rubble Generation »** de VASLweb (`js/decombres-clic.js`,
`js/ob-decombres.js`), porté en Java dans une extension VASL (`.vmdx`),
sur le modèle de l'extension SASLDice : une classe `VASL.build.module.*`
déclarée dans le `buildFile.xml` de l'extension, avec ses `.class` et ses
sources dans l'archive.

## Installer

1. Prendre `dist/VASLweb-RubbleGeneration.vmdx`, ou le reconstruire
   (voir « Construire » plus bas).
2. Le copier dans le dossier des extensions de VASL, ou VASSAL →
   *Module Manager* → clic droit sur VASL → *Add extension…*.
3. Ouvrir une partie : un bouton (pion de décombres gris sur le vert de
   l'Open Ground) apparaît dans la barre d'outils de la carte principale.

## Utiliser

Le bouton ouvre la fenêtre **« Rubble Generation Check (TotR) »** et
active les clics sur la carte :

- **clic sur un hexagone de bâtiment** : le bâtiment entier est ajouté,
  tel que la carte LOS de VASL le voit (hexagones reliés par le dessin du
  bâtiment sur leur côté commun), avec son matériau (bois ou pierre), ses
  niveaux au-dessus du sol (toit exclu) et les jets qui comptent. Il est
  entouré en orange sur la carte ;
- **champ « Hexagones ou board »** : `71E5 71E6` ajoute ces hexagones comme
  un seul bâtiment (même ceux que la carte LOS ne voit pas comme un
  bâtiment) ; `71` ajoute tous les bâtiments du board 71, ceux d'un seul
  hexagone décochés (« all multi-hex buildings on board 71 », ASL 300) ;
- **« Lancer les DR »** : un DR par hexagone (+1 bois ; ≥ 9 : décombres).
  Un hexagone à étages enchaîne le DR de chute (dé coloré +1 par niveau :
  5-6 Debris dans les routes et vergers adjacents, ≥ 7 décombres du côté
  du dé blanc, 1 = nord puis sens horaire), en chaîne quand ils tombent
  dans un autre bâtiment. Chaque DR va au chat au format des DR de VASL
  (le chat montre les dés, l'adversaire les voit), suivi de la ligne du
  récit ; l'hexagone testé est entouré de rouge ;
- **« Poser les pions »** : Stone Rubble (gpid 4134), Wood Rubble (4133) ou
  Debris (15594), clonés de la palette du module, au fond de la pile de
  leur hexagone ; des décombres remplacent un Debris. Une seule commande,
  envoyée à l'adversaire et au log.

« Arrêter les clics » rend la souris à la carte ; Échap ou « Fermer »
ferme la fenêtre. Un bâtiment déjà contrôlé n'est jamais relancé, et un
hexagone qui porte déjà des décombres n'a pas de DR.

Les textes sont en français si VASSAL tourne en français, en anglais
sinon (le récit va au chat, que l'adversaire lit aussi).

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/VASL/build/module/RubbleGeneration.java` | Composant de l'extension : le bouton de la barre d'outils |
| `src/VASL/build/module/rubble/RubbleCheck.java` | Règle (portage de `js/ob-decombres.js`) : bâtiments, DR, chutes, pions ; fonctions pures |
| `src/VASL/build/module/rubble/Carte.java` | Ce dont la règle a besoin de la carte (interface) |
| `src/VASL/build/module/rubble/CarteVASL.java` | La carte LOS de VASL (`ASLMap.getVASLMap()`) derrière cette interface |
| `src/VASL/build/module/rubble/RubbleFenetre.java` | Fenêtre, mode clic, dés au chat, surlignage sur la carte |
| `src/VASL/build/module/rubble/Pions.java` | Décombres déjà posés, pose des nouveaux pions |
| `src/VASL/build/module/rubble/Textes.java` | Français / anglais |
| `test/RubbleCheckTest.java` | Essais hors VASL (ceux de `outils/test-decombres.js` : exemple de la feuille TotR) |
| `stubs/` | API VASSAL / VASL réduite à ce qu'utilise l'extension, pour compiler sans les jars ; jamais empaquetée |
| `ressources/` | `buildFile.xml`, `extensiondata`, `moduledata` de l'extension |
| `build.sh` | Compile, lance les essais, construit `dist/VASLweb-RubbleGeneration.vmdx` |

## Construire

```sh
sh extension-vasl/build.sh
```

Il faut un JDK 11 ou plus récent et `zip`. Les classes sont compilées en
Java 11 contre les stubs ; à l'exécution, ce sont les vraies classes de
VASSAL et de VASL qui servent. Les signatures des stubs ont été relevées
sur les sources de VASSAL (master) et de VASL (develop, 6.7.5). Pour
compiler contre les vrais jars, mettre `Vengine.jar` et le jar de VASL au
classpath à la place de `build/stubs`.

**Pas encore essayée dans VASSAL** : à vérifier en partie réelle, avant de
la diffuser : nom des boards (« 71 »), boards retournés et recadrés, pose
au fond de la pile, affichage des DR au chat.

## Et « Depuis un PDF » ?

La lecture d'une fiche de scénario par VASLweb (`js/ob-*.js`, environ
500 Ko de JavaScript) repose sur pdf.js (pages du PDF), tesseract.js (OCR
en WebAssembly) et des traitements d'image au pixel près. Les mêmes
briques n'existent pas telles quelles dans une extension VASL. Trois voies :

1. **Tout porter en Java** : PDFBox pour les pages, Tesseract (Tess4J)
   pour l'OCR. Tesseract est une bibliothèque native, à fournir pour
   Windows, macOS et Linux avec ses données `eng`. Plusieurs dizaines de
   Mo dans l'extension, et des réglages d'OCR différents de ceux de
   VASLweb : il faudrait tout revalider (ASL 137, 238, 300, 301, J36…).
2. **Faire tourner le JavaScript dans Java** (GraalJS, Nashorn) : non, la
   lecture a besoin d'un canvas et de WebAssembly.
3. **Passerelle (recommandée)** : VASLweb lit le PDF comme aujourd'hui (le
   joueur valide orientation, carte, SSR et OB) puis **exporte la fiche en
   JSON** : grille des boards (numéros, sens, recadrage), overlays, mois et
   SSR de terrain, OB par camp (gpid et quantités), portée du Rubble
   Generation Check. L'extension ajoute un bouton « Fiche VASLweb… » qui
   lit ce JSON et l'applique dans VASL : boards par l'`ASLBoardPicker`,
   SSR de terrain et overlays sur les `ASLBoard`, panneau « OB du
   scénario » qui clone les pions depuis les cases de palette (même
   mécanique que `Pions.java`), et Rubble Generation Check pré-rempli
   (`RubbleCheck.batiments(carte, portee)` prend déjà une portée lue sur une
   fiche : hexagones nommés, boards, « multi-hex » seulement).

La voie 3 garde la lecture déjà mise au point et essayée, et ne met en Java
que l'application dans VASL. `outils/test-ob.html` exporte déjà en JSON ce
qu'il lit ; le format d'échange reste à fixer.
