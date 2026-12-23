# Extension VASL « VASL Tools compatibility »

L'extension **VASL Tools** (ASL Academy) pose dans la partie une carte de
scénario, des panneaux de notes et des compteurs qui lui sont propres. Un
VASSAL sans elle ne reconnaît pas ces traits : il les change en `mark;` et ne
garde de leur état que ce qui précède la première virgule. S'il réenregistre
la partie, la carte est perdue pour tous, même pour qui a VASL Tools : seuls
restent la roue des phases, la boussole, le vent, la météo…

`VASLweb-VASLTools.vmdx` règle les deux côtés :

| Votre VASL | Ce que fait l'extension |
|---|---|
| **sans** VASL Tools | les pièces de VASL Tools gardent toutes leurs données ; la carte de scénario et les notes sont affichées (en lecture seule) |
| **avec** VASL Tools | les parties déjà abîmées sont réparées à l'ouverture ; pour le reste, VASL Tools travaille seule |

VASLweb répare de la même façon à l'ouverture (`js/vt-reparation.js`), et son
export rend la carte à VASL.

## Installer

Copier `dist/VASLweb-VASLTools.vmdx` dans le dossier des extensions de VASL,
ou VASSAL → *Module Manager* → clic droit sur VASL → *Add extension…*, puis
relancer VASL. À côté de VASL Tools ou sans elle, dans n'importe quel ordre.
Pour protéger une partie, chaque joueur qui n'a pas VASL Tools l'installe.

## Ce qui revient d'une carte abîmée

- gardé dans le fichier : numéro et nom du scénario, début de la date ;
- retrouvé : la disposition et le nombre de rangées de tours (place des
  compteurs), les deux nations (roue des phases ; à défaut Allemands et
  Américains) ;
- **perdu** : joueurs, ELR, SAN, conditions de victoire, renforts, tours LV et
  de nuit. Le nombre exact de tours n'est connu qu'à deux près. À compléter
  par « Edit Table… » de la carte, dans VASL Tools.

Une sauvegarde d'avant le passage par le VASL sans extension a tout : mieux
vaut repartir d'elle si elle existe.

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/VASL/build/module/VaslToolsCompat.java` | Composant de l'extension : encodeur, réparation à l'ouverture |
| `src/VASL/build/module/vasltools/Reparation.java` | Règle de la réparation, sur les textes seuls (même règle que `js/vt-reparation.js`) |
| `src/VASL/build/module/vasltools/Garde.java` | Trait qui garde un trait de VASL Tools tel quel |
| `src/VASL/build/module/vasltools/Dessin*.java`, `Nations.java` | Dessin de la carte, des notes, du jeton LV |
| `test/ReparationTest.java` | Essais hors de VASL |
| `build.sh` | Compile, lance les essais, construit `dist/VASLweb-VASLTools.vmdx` |

`sh extension-vasltools/build.sh` (JDK 11 ou plus récent, `zip` ; télécharge
VASSAL 3.7.14 si `VENGINE` ne donne pas un `Vengine.jar`).

## Essayé

VASSAL 3.8.2, VASL 6.7.4, VASL Tools 0.9961, sous Linux : dispositions
verticale et horizontale, avec et sans VASL Tools, les deux ordres de
chargement, aller-retour par VASLweb. Sans VASL Tools, les pièces
réenregistrées sont identiques à celles d'origine.

Pas essayé : partie en ligne, relecture d'un `.vlog`, panneaux de notes et
dispositions compactes à l'écran, carte à trois joueurs (dont la place des
cases n'est qu'approchée).
