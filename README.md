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
jusqu'à l'y trouver. Le message sous la vignette dit ce qui a été fait.

Les hexrangées en jeu viennent du schéma et de sa légende (« Only hexrows
A-P on board 8… », ou « Only hexrows A-P are playable » pour tous les
boards) : la légende fixe le sens des boards et leur recadrage, en
hexrangées entières. Les aplats rouges marquent d'ordinaire la partie hors
jeu ; quand le sens des numéros ne s'accorde avec la légende que si le
rouge est la partie jouable (ASL 137), ils sont lus ainsi.

| Fichier | Rôle |
|---|---|
| `js/ob-image.js` | Traitements d'image du prototype Python (OpenCV), sans dépendance, au pixel près |
| `js/ob-pdf.js` | Image de la fiche (JPEG du PDF remis dans le sens de la page, sinon rendu pdf.js), mise à l'endroit (code du scénario en haut) ; bibliothèques chargées à la demande |
| `js/ob-ocr.js` | Pool de workers tesseract.js (données eng tessdata_fast 4.1.0, comme le prototype) |
| `js/ob-lecture.js` | Lecture de l'OB : cases, cadres, nations, squads, leaders, SW, canons, véhicules, quantités |
| `js/ob-carte.js` | Schéma des boards : cases, numéros, sens, grille |
| `js/ob-panneau.js` | Le bouton du dialogue des boards et le panneau « OB du scénario » |
| `js/donnees/ob-reference.js` | Données de référence (produites par `outils/ob-donnees.py`) |
| `outils/ob-donnees.py`, `outils/ob/` | Générateur des données (scripts du prototype, National Capabilities Chart) |
| `outils/test-ob.html` | Page d'essai locale : ouvre des PDF, montre carte et verdicts, exporte en JSON |

Ces fichiers ne sont chargés qu'au premier clic sur « Depuis un PDF… ».
Les PDF de scénario et les images de fiches sont sous droits (MMP) :
jamais dans ce dépôt, les essais se font en local.
