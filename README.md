# VASLweb

Carte VASL dans le navigateur : ouvrir, jouer et relire des parties
`.vsav` / `.vlog`. Application installable (PWA), servie par GitHub Pages :
ouvrir `VASLweb.html` (ou la racine du site), puis « Installer » /
« Ajouter à l'écran d'accueil ».

| Fichier | Rôle |
|---|---|
| `VASLweb.html` | L'application (une seule page) |
| `css/vaslweb.css` | Sa feuille de style |
| `pwa.js` | Manifeste, service worker, ouverture des `.vsav` / `.vlog` (inactif en `file://`) |
| `sw.js` | Service worker : application réseau d'abord, boards VASL gardés pour le hors-ligne |
| `manifest.webmanifest`, `icons/` | Installation |
| `index.html` | Renvoie vers `VASLweb.html` |
| `pdftovasl.html`, `pdftovasl.webmanifest`, `js/pdftovasl.js` | **pdftovasl** : le PDF d'un scénario devient un `.vsav` (voir plus bas) |

## Préparer une partie depuis le PDF d'un scénario

Dans le dialogue des boards (« Pick new boards… », ou « Nouvelle partie… »),
le bouton **« Depuis un PDF… »** lit la fiche scannée d'un scénario : la
grille des boards est pré-remplie (numéros, sens, overlays propres au
scénario), puis, après Ok, le panneau **« OB du scénario »** montre, camp par
camp, chaque pion reconnu et sa quantité, à glisser sur la carte comme depuis
la palette. Rien n'est posé tout seul ; un pion douteux n'est jamais nommé :
il garde ses candidats, ou reste illisible avec sa découpe.

Avant toute lecture, la fiche est mise à l'endroit : l'image du scan est
d'abord tournée comme la page du PDF l'affiche (`/Rotate` et matrice de la
page), puis l'OCR vérifie que le code du scénario (ASL 163, J36, A12, AP5…)
est en haut ; sinon la fiche est tournée d'un quart ou d'un demi-tour
jusqu'à l'y trouver (« API » se lit AP1 ; un code d'une seule lettre, qui
naît aussi d'un texte à l'envers mal lu, ne l'emporte pas sur un sens où les
mots se lisent). Le message sous la vignette dit ce qui a été fait.

**Toutes les pages du PDF** sont lues (40 au plus) : chacune est extraite
par l'arbre des pages du PDF (son propre JPEG, sa rotation), sinon rendue
par pdf.js. Chaque page est mise à l'endroit et son texte est lu ; elle
reçoit ensuite un ou plusieurs rôles (`js/ob-pages.js`) :

- **schéma des boards** : la page qui porte « BOARD CONFIGURATION » ;
- **texte** (date, SSR, entrées) : toutes les pages du scénario retenu ;
- **OB** : les pages qui portent au moins 3 cases de pions (l'OB d'une page
  de suite commence juste sous son titre).

Une page sans code de scénario lisible en haut suit le scénario de la page
précédente. Si le PDF est **ambigu** (plusieurs scénarios, schéma ou section
« SPECIAL RULES » sur plusieurs pages), la fenêtre **« Pages du PDF à
retenir »** montre chaque page, avec ce qui y a été reconnu. Le joueur
choisit alors la page du schéma, les pages du texte et celles de l'OB.
Le choix proposé est prérempli : le premier scénario, le premier schéma.
Pour ASL 300 (deux pages), la page 1 donne le schéma et l'OB allemand, la
page 2 les SSR et l'OB russe et bulgare, sans question au joueur.

**Étape 1 : orientation.** Avant toute lecture, les pages sont montrées en
grand dans ce sens : le joueur tourne chacune d'un quart ou d'un demi-tour si
besoin, puis « Valider » ; schéma, date, SSR et OB se lisent ensuite
dans ce sens. « Arrêter la lecture » laisse la grille à remplir à la main.
L'étape 2 est la fenêtre « Carte de la fiche à valider » ci-dessous.

Les hexrangées en jeu viennent du schéma et de sa légende (« Only hexrows
A-P on board 8… », ou « Only hexrows A-P are playable » pour tous les
boards) : la légende fixe le sens des boards et leur recadrage, en
hexrangées entières. Les aplats rouges marquent d'ordinaire la partie hors
jeu ; quand le sens des numéros ne s'accorde avec la légende que si le
rouge est la partie jouable (ASL 137), ils sont lus ainsi.

**Numéro de board illisible ou mal lu.** Un numéro posé dans l'aplat rouge
(ASL 238 : petit « 3 » couché) est relu sur une image où l'aplat devient
blanc. S'il reste illisible, ou si le board lu manque à la liste VASL, la
case reste vide dans la grille ; la section 1 de la fenêtre « Carte de la
fiche » montre alors, case par case, la découpe du schéma, ce qui a été lu
et le board de la grille, avec les numéros proposés par l'OCR (même peu
sûrs), un champ (liste VASL) et « retourné » (pré-coché d'après la légende
« Only hexrows A-P are playable »). « Poser » / « Corriger » met le board
dans la grille, recadré d'après la fiche ; les bouts de carte hors carte,
les overlays du scénario et la miniature suivent.

**Place des boards.** Le schéma peut être lu dans le mauvais sens ou mal
rangé : ASL 301 dessine les demi-boards 16a et 18a couchés, l'un au-dessus
de l'autre, alors qu'ils sont debout dans VASL et vont côte à côte. La
section 1 de la fenêtre « Carte de la fiche » montre la **disposition** de
la grille en vignettes (`js/ob-disposition.js`), avec une colonne et une
rangée libres :

- cliquer un board, puis sa nouvelle place : un autre board, et les deux
  s'échangent ; une place libre « · », et il s'y déplace ;
- **↺ Pivoter** / **↻ Pivoter** tourne toute la disposition d'un quart de
  tour (ce qui est en haut passe à gauche / à droite) ; le sens de chaque
  board se règle ensuite avec « retourné » ;
- un avis propose le quart de tour quand les boards posés sont debout dans
  VASL (demi-boards) alors que les cases du schéma sont couchées.

Chaque board garde son sens, son recadrage et ses SSR ; les cases du
schéma suivent leur board, les bouts de carte hors carte sont refaits, et
un bord seulement nommé (« north edge ») suit le quart de tour.

**Bouts de carte hors carte.** Quand la fiche fait entrer des unités par un
bord de la carte, la grille reçoit de quoi les poser en attendant leur tour
(`js/ob-horscarte.js`) :

- **le bord d'entrée** se déduit des hexagones cités (« on/between 2K10 and
  2M10 », « 20X0—20Z0 ») : leur place sur la carte assemblée dit le bord,
  quel que soit le sens de la fiche. Un bord seulement nommé (« Enter on
  Turn 2 along the north edge ») suit le sens de la carte : nord en haut, ou
  à droite quand les boards sont dessinés debout. Les sorties ne comptent
  pas ;
- **bord de board** : une colonne ou une rangée de board vierge est ajoutée
  le long de ce bord, coins compris, sur 3 hexagones de profondeur. Elle
  est recadrée pour que la grille d'hexagones continue celle du board
  voisin (même parité de colonne, même décalage vertical) : à côté d'un
  board entier, 00 ; à côté d'un demi-board (12a, 12b… : 17 × 20 hexagones),
  **00a** ou **00b**, de la même taille ;
- **ligne de recadrage** (« Only hexrows A-P… ») : le recadrage des boards
  de ce bord est plutôt étendu de 3 hexagones, hors jeu (J36 : les
  renforts allemands du bord nord attendent sur les colonnes Q-S du 8 et
  O-Q du 20).

La miniature de la carte voile ces bouts de gris. Le bouton **« Hors
carte »** du dialogue des boards les retire, ou les remet d'après la grille
du moment (après avoir corrigé un board mal lu, par exemple).

La date et les SSR de la fiche règlent ensuite le terrain, comme le ferait
le joueur dans « Terrain SSR » puis « Add overlays » (le texte vient de la
couche texte du PDF, sinon d'un OCR de toute la page, lu pendant le
schéma) :

- **la date** (« NEAR ORSHA, RUSSIA, 12 July 1944 », « Late Spring 1945 »)
  pose le mois, qui règle seul, comme dans VASL, les vergers (hors saison
  de novembre à mars) et les céréales (en saison de juin à septembre,
  champs labourés en avril-mai, absentes d'octobre à mars) ;
- **les SSR**, règle par règle : neige au sol ou profonde, boue,
  bâtiments en bois ou en pierre, escaliers, rowhouses, routes (pavées,
  en terre, absentes, woods-roads, brush-roads), ponts (absents, gués),
  routes encaissées, ruisseaux et rivières (à sec, en crue, fordables),
  mares, rizières, murs et haies (haies, murs, bocage, cactus, terrain
  nu), collines (niveau maximum, absentes), falaises, vallées, PTO
  (jungle claire ou dense), DTO, OSC (vergers / shellholes / crags /
  oliviers / palmiers), transformations « All woods are brush », et
  vergers ou céréales nommés par une SSR — elle prime sur la date ;
- **les overlays** que placent les SSR (« Place overlays as follows: X6 on
  3Y6; OG2 on 22B2-B1 ») sont posés sur leur board ; un overlay mal lu ou
  à cheval sur deux boards est signalé, à poser avec Add overlays.

Rien de cela n'est appliqué d'office : la fenêtre **« Carte de la fiche : à
valider »** s'ouvre (et se rouvre par le bouton sous la vignette). Sa
première étape est une **miniature de la carte** : les boards de la grille à
leur place, image entière, retournés s'ils le sont, la partie hors jeu d'un
board recadré (Crop boards) voilée de rouge à 30 %, à comparer au schéma de
la fiche ; « Actualiser » la redessine après une correction de la grille, et
elle se redessine après « Valider » (SSR et overlays compris). Le mois
lu s'y corrige, chaque modification de terrain se décoche (la SSR d'où elle
vient s'affiche au survol), les overlays du scénario et ceux des SSR aussi ;
le nom, le board et les hexagones d'un overlay se corrigent, « + Overlay »
en ajoute un que la lecture a manqué. Les SSR « à vérifier à la main »
(pions Rubble, Blaze…) et le texte lu des SSR y sont rappelés. « Valider »
pose le tout sur la carte, « Ne rien appliquer » l'écarte ; Ok demande
confirmation si la carte attend encore. Ensuite, tout se corrige dans
Terrain SSR et Add overlays.

**Rubble Generation Check (SSR TotR4.3).** Une fiche qui renvoie aux SSR
de Twilight of the Reich (« See TotR SSR », ASL 300 : « Prior to setup,
make a Rubble Generation Check (SSR TotR4.3) for all multi-hex buildings
on board 71 ») le dit dans la carte de la fiche (section « SSR de
module »), au chat après Ok et en tête du panneau de l'OB. La lecture du
PDF ne lance aucun DR : elle renvoie au **bouton « Rubble Generation »**
ci-dessous, à utiliser sur la carte en place, avant la mise en place.

**Bouton « Rubble Generation » (pion Stone Rubble).** Le bouton de la barre
d'icônes qui porte le pion Stone Rubble (gpid 4134), sur le vert de l'Open
Ground pour qu'il se voie (PC et tactile, à côté de « Boards »), arme un
mode clic (`js/decombres-clic.js`) : chaque clic (ou appui) sur un
hexagone de bâtiment ajoute le **bâtiment entier**, tel que la carte LOS le
voit (hexagones reliés par le dessin du bâtiment sur leur côté commun),
à la fenêtre « Rubble Generation Check (TotR) », avec son matériau (bois
ou pierre), ses niveaux au-dessus du sol (toit exclu) et les jets qui
comptent :

- « Lancer les DR » : un DR par hexagone (+1 bois ; ≥ 9 décombres) avec
  les dés de l'application, un Flare sur l'hexagone, au chat et au log (en
  réseau, l'adversaire voit les mêmes jets) ; un hexagone à étages
  enchaîne le DR de chute (dé coloré +1 par niveau : 5-6 Debris dans les
  routes et vergers adjacents, ≥ 7 décombres du côté du dé blanc, 1 = nord
  puis sens horaire), en chaîne quand ils tombent dans un autre
  bâtiment ; le récit s'affiche et va au chat ;
- « Poser les pions » : **Stone Rubble** (gpid 4134), **Wood Rubble**
  (4133) ou **Debris** (15594), au fond de leur hexagone ; des décombres
  remplacent un Debris.

Le bandeau ✕ arrête les clics ; « 🏚 Cliquer » les reprend ; un bâtiment
déjà contrôlé n'est pas relancé.

**Étape 3 : OB du scénario.** Une fois l'OB lu, « Valider » termine : le
panneau se ferme, les pions posés restent sur la carte (confirmation s'il
en reste à poser).

La nation de chaque OB (et de chaque formation) se choisit dans une liste
classée par camp : **Axe** (German, Italian, Eritrean, Japanese, Finnish,
Axis Minor, Hungarian, Vichy French) et **Alliés** (American et ses
variantes, British, Russian, French, Free French, Chinese, Allied Minor,
Polish, Ethiopian, Partisan) ; le camp s'affiche à côté du nom. Free French
et Vichy French se lisent avec les pions French de VASL, mais gardent leur
nom et leur boîte VASL Tools ; ils sont aussi reconnus dans les titres de
formation (« (Vichy French) … ») et sur la piste des tours. Une nation des
données qui ne serait rangée dans aucun camp apparaît sous « Autres ».

Dans le panneau « OB du scénario », chaque ligne a son bouton : « Changer… »
pour un pion reconnu, « Autre… » pour un pion ambigu, « Palette… » pour un
pion illisible. La palette s'ouvre en mode choix et le pion cliqué remplace
celui lu, le compteur restant le même.

| Fichier | Rôle |
|---|---|
| `js/ob-image.js` | Traitements d'image du prototype Python (OpenCV), sans dépendance, au pixel près |
| `js/ob-pdf.js` | Pages du PDF (arbre des pages, flux d'objets ; JPEG de chaque page remis dans son sens, sinon rendu pdf.js), mise à l'endroit (code du scénario en haut) ; bibliothèques chargées à la demande |
| `js/ob-pages.js` | Rôle de chaque page (schéma, texte, OB), scénarios du PDF et ambiguïtés à soumettre au joueur |
| `js/ob-ocr.js` | Pool de workers tesseract.js (données eng tessdata_fast 4.1.0, comme le prototype) |
| `js/ob-lecture.js` | Lecture de l'OB : cases, cadres, nations, squads, leaders, SW, canons, véhicules, quantités |
| `js/ob-carte.js` | Schéma des boards : cases, numéros, sens, grille |
| `js/ob-disposition.js` | Place des boards les uns par rapport aux autres : échange, quart de tour, avis pour les demi-boards |
| `js/ob-ssr.js` | Date et SSR de la fiche : texte lu, règles de terrain et overlays reconnus, renvois aux SSR de module, portée du Rubble Generation Check (signalée, à faire avec le bouton) |
| `js/ob-decombres.js` | Rubble Generation Check (SSR TotR4.3) : bâtiments visés sur la carte LOS, DR, chutes de décombres, pions à poser |
| `js/decombres-clic.js` | Bouton « Rubble Generation » : Rubble Generation Check des bâtiments cliqués sur la carte, pions de décombres |
| `js/ob-panneau.js` | Le bouton du dialogue des boards et le panneau « OB du scénario » |
| `js/donnees/ob-reference.js` | Données de référence (produites par `outils/ob-donnees.py`) |
| `outils/ob-donnees.py`, `outils/ob/` | Générateur des données (scripts du prototype, National Capabilities Chart) |
| `outils/test-ob.html` | Page d'essai locale : ouvre des PDF, montre carte et verdicts, exporte en JSON |
| `outils/test-decombres.js` | Essais sous Node du Rubble Generation Check (ASL 300, exemple de la feuille TotR) |
| `outils/test-pages.js` | Essais sous Node des rôles des pages (ASL 300 sur deux pages, PDF à plusieurs scénarios, ambiguïtés) |
| `outils/test-disposition.js` | Essais sous Node de la disposition des boards (ASL 301 : 16a et 18a empilés sur la fiche, côte à côte dans VASL) |

Ces fichiers ne sont chargés qu'au premier clic sur « Depuis un PDF… »,
sauf `js/ob-decombres.js` et `js/decombres-clic.js`, chargés avec
l'application (bouton « Rubble Generation »).
Les PDF de scénario et les images de fiches sont sous droits (MMP) :
jamais dans ce dépôt, les essais se font en local.

## pdftovasl : du PDF d'un scénario au .vsav de VASL

`pdftovasl.html` est une seconde application installable (son propre
manifeste, `pdftovasl.webmanifest`), faite du même code que VASLweb plus un
parcours guidé (`js/pdftovasl.js`) :

1. **Choisir le PDF** de la fiche (bouton de l'accueil, 📄 de la barre, PDF
   déposé sur la page, ou « Ouvrir avec pdftovasl » une fois installée).
2. Une nouvelle partie part du modèle VASL et la lecture du PDF décrite
   ci-dessus s'enchaîne : orientation, pages, carte de la fiche (boards,
   date, SSR, overlays) à valider, puis Ok.
3. Le panneau « OB du scénario » montre l'OB lu ; une ligne douteuse se
   corrige comme dans VASLweb. **« Créer le .vsav »** met ce qui reste de
   l'OB **en piles hors carte**, une pile par ligne de l'OB, dans la marge
   de la carte VASL : l'Axe à droite des boards, les Alliés (et une nation
   sans camp) à gauche, en rangées de 5 depuis le haut des boards
   (`obHorsCarte.placesPiles`). Une ligne non reconnue n'y est pas (le
   joueur la prend dans la palette de VASL) ; il est prévenu avant.
4. Le `.vsav` prend le **code et le nom du scénario** :
   « ASL 300 Nor Will Deep Hell Receive Them.vsav », « J36 Hill 621.vsav »
   (`obSsr.lireTitre` : les mots en capitales de l'en-tête de la fiche, sans
   le code, le lieu ni la date ; le nom du PDF sinon). Le nom reste
   modifiable avant l'enregistrement.
5. **Ouvrir le fichier** : VASSAL démarre avec VASL. Une page web ne peut pas
   lancer VASSAL elle-même : le fichier s'ouvre d'un clic depuis la barre
   des téléchargements quand `.vsav` est associé à VASSAL, sinon dans
   VASSAL par *File › Open Game…*.

pdftovasl ne fait **pas de Rubble Generation Check** (pas de bouton
« Rubble Generation ») : une fiche qui en demande un le rappelle, à faire
dans VASL avec l'extension `extension-vasl/` (lien de téléchargement dans
l'application). Pas non plus de boîte d'identification à la nouvelle
partie : personne ne joue dans pdftovasl.

Dans VASLweb, le même nom de fichier est proposé à l'export d'une partie
préparée d'après un PDF, et le panneau de l'OB a aussi un bouton
**« Poser en piles »**.

| Fichier | Rôle |
|---|---|
| `pdftovasl.html` | Les scripts de `VASLweb.html`, plus `js/pdftovasl.js` (`<html data-app="pdftovasl">`) |
| `pdftovasl.webmanifest` | Application à part (id, nom, ouverture des `.pdf`) |
| `js/pdftovasl.js` | Accueil, choix du PDF, fin (fichier enregistré, rappel du Rubble Generation Check) |
| `outils/test-pdftovasl.js` | Essais sous Node : titre et nom du `.vsav`, place des piles, scripts de la page |

## SASL : générer une mission (Solitaire ASL, étape 1)

Le bouton **S?** (le pion Suspect noir de VASL, gpid 362), à côté des dés,
ouvre le panneau SASL. Cette v1 se joue avec un FRIENDLY allemand contre un
ENEMY Allied Minor polonais, en 9/39 ou 10/39. Le joueur choisit la posture
(Offense, Defense, ou au hasard), puis clique « Générer la mission » :

1. **A7** (S12.2) donne la mission. Une Human Wave est relancée contre la
   Pologne, et la relance reste au journal.
2. **Paramètres de la mission** (12.32) : ENEMY et FRIENDLY SAN, ENEMY AC#,
   RE Numbers des deux camps, Boobytrap Level. Puis l'ELR (12.4). SAN et
   pièges vont dans la fiche « SAN et pièges » de VASL, chacun dans le camp
   (Axis / Allied) de sa nationalité ; le Boobytrap Level est une capacité
   de l'ENEMY.
3. **Boards** (S13) : un dr choisit la configuration de la mission (pour
   la Mission 2, 1-3 → A, 4-6 → B : convention de VASLweb, le livret ne
   chiffre pas ce dr). La sous-table A8 donne la colonne de terrain, A9 le
   board (relancé dans la même colonne s'il manque à VASL ou s'il est déjà
   en jeu, 13.22), puis un dr d'alignement par board (13.23 : numéro vers
   le nord sur dr ≤ 3, vers le sud sinon ; est/ouest en configuration B).
   « Poser les boards… » ouvre le dialogue des boards (BoardSwapper) avec
   les boards placés et retournés selon la configuration : en A, nord à
   gauche et FBE en bas ; en B, nord en haut et FBE à gauche. L'avis au chat
   nomme le bord FBE à l'écran. Sans partie ouverte, c'est une nouvelle
   partie. Le joueur vérifie, puis Ok.
4. **Cours d'eau et ponts** (13.4-13.6) : les hexes viennent des données
   LOS de VASL (`js/donnees/sasl-terrain.js`, écrit par
   `outils/sasl-terrain.js`).
   - Chaque pont d'un hex reçoit un dr A9c, puis, s'il est intact, un dr
     A9d.
   - Un board de rivière (7, 8, 40) reçoit un dr A9a, puis un dr A9b par
     pont.
   - Sur le board 40, les ponts I1-I4 et Q1-Q4 sont les overlays de VASL,
     cochés dans Terrain SSR par « Poser les boards… ».
   - La profondeur et le courant restent à saisir.
5. **OB FRIENDLY** : au choix dans le panneau.
   - **Achat de 130 BPV (S15.1)**, par défaut : une grille des MMC
     allemandes avec leur BPV (National Capabilities Chart), le total en
     direct et les limites H1.11 / H1.212. À la génération, on calcule
     les Équivalent squads (H1.74) et les SW (H1.83) ; les leaders (H1.8)
     restent à saisir.
   - **Compagnie de S18.5** (en 9/39 : German Infantry Company), dont les
     leaders sont tirés sur 17.81/18.3.
   « Poser les boards… » ajoute une bande hors carte le long du FBE.
   « Poser l'OB » y pose les pions VASL, une pile par type de pion.
6. **S?** (4.1e, Mission 2), pour chaque board :
   - un dr A6d donne le nombre de Letter Chits ;
   - les chits sont tirés sans remise, de A à GG comme le pion Letter Chit
     de VASL ; au journal, un chit se note par sa lettre et se rejoue ;
   - par chit, un dr + 2 donne la coordonnée, donc le « placement hex » ;
   - un dr A6f donne le rayon.
   Les S? eux-mêmes (un par Location de Concealment Terrain éligible dans
   le rayon, 4.11-4.14, au moins 15) restent à placer à la main.
7. **Résumé** dans le panneau.

Chaque jet passe par les dés de VASLweb, avec les catégories de `SASLDice`
de VASL. Chaque décision est écrite au chat (`* SASL #n …`), donc au
`.vlog`. Le **journal des jets** s'exporte en texte ou en CSV. « Rejouer
avec ces dés… » relit un journal exporté, refait la mission et dit si le
journal obtenu est identique (test de non-régression) ; un journal
écrit par une version antérieure du générateur (`generateur=N` en tête)
est annoncé comme tel. Le **mode test**
permet d'imposer les dés et la mission ; les dés imposés sont écrits au chat
comme tels, jamais comme un jet du DiceBot. Il n'y a pas de génération
pendant une partie à distance.

Le panneau a aussi les boutons de **dés SASL** de VASL (FRIENDLY CMD et
RE en vert ; ENEMY DR, IFT, TH, TK, MC, TC, Rally, CC, dr, SA, RS, AC, Action,
RE en gris), et montre le **Campaign Game Roster** de l'extension VASL
« SASL Campaign Roster » rempli d'après la mission : Attitude ENEMY, AC#,
RE# des deux camps, S? de nationalité dans la case ENEMY (affichage
seulement). VASLweb lit cette extension (`js/extensions.js`) : sa carte
« SASL Campaign Roster » est celle sans laquelle VASL ne fait pas ses
contrôles d'activation, et ses tables forment l'onglet « SASL Charts » de
la QRDC. L'ancienne extension SASLDice n'est pas lue : VASL l'a intégrée.

Seule la Mission 2 (Pockets) est transcrite ; une autre mission s'arrête à
son nom, avec « à saisir ». Sa disposition des boards (configurations A et
B) reste à transcrire : en attendant, les boards sont posés en rangée. VPO,
S? et OB sont les étapes suivantes. Les documents de travail, les doutes et les choix à confirmer
sont dans `analyses/sasl/` (`DOUTES.md`).

| Fichier | Rôle |
|---|---|
| `js/donnees/sasl-tables.js` | Tables A6, A7, A8, A9, A9e, ELR et Mission 2, saisies comme données |
| `js/sasl-moteur.js` | Génération (fonctions pures), export, relecture d'un journal, dés imposés |
| `js/sasl.js` | Bouton, panneau, dés de VASLweb, chat |
| `outils/test-sasl.js` | Essais sous Node à dés imposés (`node outils/test-sasl.js`) |
| `js/donnees/dyo-infanterie.js` | BPV des MMC (National Capabilities Chart), SW Allotment H1.83, équivalence H1.74 |
| `js/donnees/sasl-ob.js` | OB SASL du Chapitre S : compagnies 18.5, leaders 17.81/18.3, remplacements |
| `js/donnees/sasl-terrain.js` | Cours d'eau et ponts d'un hex des boards de A9, lus dans les données LOS de VASL (généré) |
| `outils/sasl-terrain.js` | Génère `js/donnees/sasl-terrain.js` (Playwright, VASLweb servi en local) |
| `outils/sasl-roster-regions.txt` | Régions de la carte « SASL Campaign Roster » (extension 4.1), pour les essais |

## Extension VASL « Rubble Generation »

Le bouton « Rubble Generation » existe aussi pour VASL lui-même : une
extension `.vmdx` (`extension-vasl/`, voir son README) ajoute le même
contrôle à la barre d'outils de la carte de VASL. On y trouve aussi les
pistes pour faire de même avec « Depuis un PDF ».
