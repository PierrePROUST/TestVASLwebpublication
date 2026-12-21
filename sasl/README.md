# SASL dans VASLweb — un ajout indépendant

SASL (Solitaire ASL) est un **ajout** de VASLweb : tout son code est dans
ce dossier `sasl/`, avec ses propres données, styles, essais, documents de
travail et extensions VASL. VASLweb (`js/`, `css/`) ne le nomme pas et
marche sans lui : retirer le bloc SASL de `VASLweb.html` retire SASL.
`pdftovasl.html` ne le charge pas.

## Ce qui relie SASL à VASLweb

Dans un seul sens : SASL se sert de VASLweb, jamais l'inverse.

- **Chargement** : un bloc commenté à la fin de `VASLweb.html` (et la
  feuille `sasl/css/sasl.css` dans l'en-tête), dans l'ordre de
  `sasl/fichiers.js`. `sw.js` lit `sasl/fichiers.js` pour garder ces
  fichiers hors ligne. Un essai vérifie que les deux listes sont les mêmes.
- **Déclaration** : `sasl/js/sasl.js` appelle `enregistrerAjout()`
  (`js/interface.js`) avec :
  - son action `sasl` ;
  - sa place dans la barre des dés et dans la colonne tactile ;
  - son extension VASL : **SASL Campaign Roster** (`.vmdx`), lue par
    `js/extensions.js`.
- **Fonctions de VASLweb dont il se sert** :
  - dés : `lancerDR`, `lancerdr` ;
  - chat : `chatLog`, `rapport` ;
  - boards : dialogue des boards (`_bp…`), éditeur Terrain SSR (`_teEditeur`,
    `_teAppliquerAuBoard`), `_losBoards` ;
  - pions : `chargerModulesOb` (`ob-reference.js`, `ob-horscarte.js`),
    `slotPalette`, `developperDefinition`, `poserTraits`, `executerTouche`,
    `_empriseBoards`, `nouvellePartie` ;
  - données : `TERRAIN_CHART_B` (`js/donnees/terrain-chart-b.js`, essais), `LosMap.range`
    (`js/los-moteur.js`), `_hexParNomLOS`, `centreHexLOS`, `carteLOS`,
    `BOARDS_VASL` (`js/donnees/boards-vasl.js`), `DYO_INFANTERIE`
    (`js/donnees/dyo-infanterie.js` : BPV des MMC, SW Allotment H1.83,
    équivalence H1.74, Chapter H) ; le générateur
    `sasl/outils/sasl-terrain.js` lit le terrain par le moteur LOS de
    VASLweb (`js/los-moteur.js`).

  Si l'une de ces fonctions change dans VASLweb, il faut adapter SASL.
- **Essais** : `node sasl/outils/test-sasl.js`. On y vérifie aussi que le
  cœur (`js/`, `css/`) ne nomme pas SASL hors des commentaires, et que
  `pdftovasl.html` ne le charge pas.

## Générer une mission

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
   partie. Le joueur vérifie, puis Ok. Les Factories (13.26) sont listées.
4. **Cours d'eau et ponts** (13.4-13.6) : les hexes viennent des données
   LOS de VASL (`sasl/donnees/sasl-terrain.js`, écrit par
   `sasl/outils/sasl-terrain.js`).
   - Chaque pont d'un hex reçoit un dr A9c, puis un dr A9d (son type,
     même détruit : il dit si les décombres sont de pierre ou de bois).
   - Un board de rivière (7, 8, 40) reçoit un dr A9a, puis un dr A9b par
     pont. La longueur se compte en hexes d'eau (`SASL_PONTS_RIVIERE`).
   - Sur le board 40, les ponts des rangées I et Q sont les overlays de VASL,
     cochés dans Terrain SSR par « Poser les boards… ».
   - La profondeur, puis la force et le sens du courant d'une rivière, sont
     tirés (13.4). Les bateaux (13.61) sont au résumé.
   - « Poser les pions de terrain » pose sur les boards les pions VASL :
     décombres (202) ou Dstr Bridge (158) d'un pont détruit, ponts de
     rivière sans overlay (154 à 157), One Lane (103), Current (292), et
     Wind Dir (285) au-dessus de la carte.
5. **OB FRIENDLY** : au choix dans le panneau.
   - **Achat de 130 BPV (S15.1)**, par défaut : une grille des MMC
     allemandes avec leur BPV (National Capabilities Chart), le total en
     direct et les limites H1.11 / H1.212. Options : Assault Engineers,
     Sappers, Commandos (H1.22-.24), MOL (H1.26), Leader Exchange (coché
     d'avance). Les 5-4-8 et 5-3-7 sont masqués ; « Tous les squads » les
     montre. À la génération, on calcule
     les Équivalent squads (H1.74), les SW (H1.83), les leaders
     (H1.8 : Équivalent squads ÷ LG 4, reste → un 7-0 ; qualité H1.81 ;
     un Leader Exchange DR H1.82, facultatif) et le US# (A1.6 : squad 3, HS 2,
     leader 1).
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
   Puis les S? :
   - un S? par Location de Concealment Terrain dans le rayon de chaque
     placement hex, à chaque niveau (sans toit ni égout), au plus un par
     Location ;
   - une Location OG derrière un mur ou une haie, vue du FBE, compte aussi ;
   - 4.12 (boards bâtis), 4.13 (boards « w ») et 4.14 (Crest) s'appliquent ;
   - NOTE 4.1e : un chit qui donne 2 S? ou moins est retiré ; un autre chit
     et un autre dr le remplacent, avant le test des 15 ;
   - le Concealment Terrain est le terrain écrit en rouge dans le Terrain
     Chart du Chapter B (`js/donnees/terrain-chart-b.js`, choix de Pierre).
     Le Grain ne compte qu'en saison (B25.5 : juin à septembre), le verger
     en toute saison ;
     Le terrain de chaque hex vient des données LOS de VASL ;
   - la portée est celle de VASL (`LosMap.range`). Elle se mesure sur la
     carte entière, boards placés et retournés selon la mission ;
   - rien à 3 hexes ou moins d'un hex hors carte entier le long du FBE
     (4.11) ;
   - moins de 15 S? : tout le placement est refait (A6d, chits, dr). Le
     journal garde chaque essai.

   « Poser les S? » pose les pions Suspect de VASL (gpid 362) dans leurs
   hexes, sur les boards posés.

   **VPO** (S14), à la pose des boards, pour les missions qui les tirent
   (1, 3, 9, 12, 14, 16, 17, 20) :
   - un dr sur la table A6 de la mission donne le nombre de VPO du board ;
   - un pont de rivière intact de plusieurs hexes est d'office le premier
     VPO (14.12) ;
   - un dr par VPO sur **A10a** (colonne du board). Il est relancé s'il est
     déjà tiré (14.2), ou si une de ses Locations est à 3 hexes ou moins
     d'un hex hors carte entier le long du FBE (14.11). Pour « X/Y » (board
     de rivière), l'hex le plus près de l'EBE est gardé (14.13) ;
   - les Locations du VPO : tout le bâtiment, étages compris (14.32), les
     deux hexes d'un VPO jumeau (14.31), un sommet de colline et ses hexes
     adjacents du même niveau (14.33).

   Mission 6 : le VPO est la Fortress de la moitié en jeu.

   **S? 4.1a à 4.1d** (Missions 1, 3, 4, 6, 7, 16, 20 ; 17 et 18 ci-dessous) :
   - (a) un S? dans chaque Location de bâtiment (étages compris, sans toit
     ni cave), de décombres et de lumberyard ;
   - (b) un dr pair/impair par board. Un S? dans chaque Location de bois
     ou de broussailles de cette parité, si elle est dans un groupe d'au
     moins trois Locations reliées. Elle est aussi prise si son dessin
     passe l'EBE et que des boards peuvent y être activés ;
   - (c) un S? dans chaque Location de VPO, et un dans chaque Location de
     Concealment Terrain adjacente (au sol seulement pour un autre
     bâtiment). (d) : la même chose à 2 hexes ou moins, étages compris ;
   - au plus 2 S? par Location (1 hors VPO dans la Mission 20). Jamais à
     3 hexes ou moins du FBE (4.11), et seulement dans la moitié en jeu
     (Mission 6) ;
   - 4.12 : sur un board « c » ou « v » de A9,
     un dr A9e par hex de bâtiment ou de décombres (drm −1 sur un board
     « v »). Pour un VPO, le dr est relancé jusqu'à ce qu'il donne au moins
     un S?. La Mission 7 utilise A9e partout ;
   - 4.13 : sur un board « w », un dr par Location de bois ; le S? n'est
     posé que sur un dr impair.

   **Missions 17 et 18, board de rivière** : seulement sur la rive EBE
   (les hexes hors rivière reliés, sans passer la rivière, au bord du board
   tourné vers l'est). Les Locations de 4.1a et 4.1b (avec 4.11-4.13), au
   plus 15, un S? chacune, gardées par priorité :
   - LOS sur un hex de rivière (moteur LOS de VASL, calculé d'avance) ;
   - puis le TEM le plus fort (pierre +3, bois/décombres +2, bois +1) ;
   - puis la plus proche de la rivière ;
   - à égalité, un Random dr.

   Mission 17, board sans rivière : 4.1d, avec un rayon tiré une fois sur
   {A6a}. Mission 18 : la réserve hors carte (MSR 2) va dans « À saisir ».

   **Road Network (13.231), Missions 5, 8, 13 et 15** : le ou les plus courts
   chemins d'hexes de route du FBE à l'EBE (les branches de même longueur
   comptent toutes). Les routes de chaque board sont relevées dans VASL
   (côtés d'hex traversés par une route ou un pont, sorties au bord du
   board, hexes à 3 côtés de route ou plus = « Intersections »).
   - À la pose de chaque board : s'il n'y a pas de Road Network jusqu'au
     nouvel EBE, l'alignement est inversé ; s'il n'y en a toujours pas, le
     board est écarté et un autre est tiré (A8 et A9).
   - Mission 15 : sans pont du Road Network sur un des deux boards les plus
     près de l'EBE, le board le plus à l'est est retiré, puis l'autre, en
     alternant, jusqu'à ce qu'il y en ait un.
   - 13.2311 : un pont d'un hex du Road Network est intact sans A9c ; sur
     un board de rivière, le pont de plusieurs hexes existe d'office dans
     une rangée de A9a qui porte le Road Network (A9a seulement si
     plusieurs rangées conviennent), puis A9b. Avec A9 −1, les boards de
     rivière ne sortent pas dans ces deux missions.
   - Le résumé donne la longueur et, pour les Missions 5 et 15, le nombre
     minimum de tours (÷ 5, FRU).

   **Mission 5** : un rayon {A6f} par Intersection du Road Network ; un S?
   dans chaque Location de bâtiment (4.12) ou de bois (4.13) à portée, un
   seul par Location, jamais à 3 hexes ou moins du FBE ; un S? dans
   l'Intersection elle-même si elle est Concealment Terrain.

   **Mission 15** : S? noirs dans chaque Location de Concealment Terrain
   adjacente au Road Network, dans chaque hex du Road Network à l'ouest
   d'un pont du Road Network jusqu'au bord du board, et 4.1e sur les trois
   boards (sans minimum) ; S? gris dans un hex du Road Network sur deux, de
   6 hexes du FBE à 6 hexes de l'EBE. Les S? gris sont posés avec le pion
   S? de base et listés dans « À saisir » (pas de pion gris connu).

   **Missions 9 à 13, réserve hors carte (4.2)** : à la génération, la
   taille de la réserve = US# de l'OB FRIENDLY de départ × facteur de la
   mission (9, 12, 13 : × 1 ; 10 : × 1½ FRD ; 11 : × ½ FRU). Compagnie
   S18.5 : son US# à plein effectif (55 en 9/39) ; achat S15.1 : le US#
   calculé par A1.6 (il peut encore être corrigé dans le panneau). En jeu, au début de
   chaque RPh ENEMY, le bouton **Entrée des S? (RPh ENEMY)** du cadre
   « Réserve de S? hors carte » :
   - tire le nombre de S? (DR + drm de la mission : 9, + 3 au tour 1 ;
     10 et 12, + 4 ; 13, + 1), au plus ce qui reste en réserve ;
   - le bord : l'EBE ; Mission 12, un bord au hasard pour tout le tour
     (dr 1 nord, 2 est, 3 sud, 4 ouest, 5-6 relancé), le quatrième bord
     devient le FBE quand les S? sont entrés par les trois autres ;
   - chaque S? : un Letter Chit, remis dans la tasse, sur un grand côté
     (4.21 ; Mission 13 : rangées à 6 rangées ou moins de celle du pont) ;
     un DR sur la largeur des boards (4.22 : dé coloré → board, dé blanc
     + 2 → numéro). Une entrée interdite (3.11, 3.323) est relancée ;
   - pose les pions Suspect juste hors carte, face à leur hex, et écrit
     les jets au journal. Le journal exporté garde le US# saisi et les
     entrées : « Rejouer » les refait.

   À faire à la main (« À saisir ») : le niveau des S? en étage (le pion
   est posé dans l'hex) et le Crest des S? en dépression (4.14).
7. **Météo, EC, vent** (tables de l'eASLRB, `js/donnees/asl-tables.js`) :
   - la météo E3 (DR, colonne de la saison du mois), puis l'EC B25.5 (dr +
     drm du mois), sont tirées en premier, avant les boards ;
   - Fog/Mist : dr E3.3 et EC Moist d'office ; Mud : EC Mud d'office ;
     Snow : Snow Chart (E3.7) et Extreme Winter ;
   - un EC Snow ou Mud sans la météo correspondante n'active pas ses règles
     (seul le DRM EC) ;
   - à la fin : force du vent B25.63 (dr), direction B25.64 (dr), puis
     niveau et densité du Fog.
8. **Résumé** dans le panneau.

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

Les 21 missions sont transcrites (Missions p.1 à p.21, relues sur les
images des pages). Pour chacune, le générateur tire :
- les paramètres (SAN, AC#, RE#, Boobytrap) ;
- les boards, selon la mission : sous-table de A8 imposée, tirée ou par
  board, colonne de A9 imposée, board de rivière, DRM de A8/A9, board
  ouest sur une autre table, boards « w » exclus ;
- les ponts : celui de la MSR de la Mission 13, ou aucun pont (Missions
  17 et 18).
Il donne aussi la moitié en jeu et la Fortress de la Mission 6, et la
disposition à l'écran.
Quand la mission laisse la sous-table de A8 au choix du joueur (Mission
11), le panneau la demande pour chaque board (« Boards au choix du
joueur ») ; le choix est écrit en tête du journal et sert au rejeu.

Les S? sont placés pour les méthodes 4.1a à 4.1e et pour les Missions 5,
15, 17 et 18 ; la réserve hors carte des Missions 9 à 13 entre par le
bouton « Entrée des S? ». Les autres méthodes (réserves des Missions 18,
19 et 21, Human Wave, colonne) vont dans « À saisir », avec le texte de
la mission. Les VPO tirés sur A10a et leurs Locations sont
dans le résumé. VP, MSR et fin y sont montrés comme du texte. Les conventions où le livret ne
chiffre pas un dr sont dans `DOUTES.md`. Les documents de travail, les
doutes et les choix à confirmer sont dans `sasl/analyses/` (`DOUTES.md`).

| Fichier | Rôle |
|---|---|
| `sasl/donnees/sasl-tables.js` | Tables A6, A7, A8, A9, A9e, A10a, A10b, ELR et les 21 missions, saisies comme données |
| `sasl/js/sasl-moteur.js` | Génération (fonctions pures), export, relecture d'un journal, dés imposés |
| `sasl/js/sasl.js` | Bouton, panneau, dés de VASLweb, chat |
| `sasl/outils/test-sasl.js` | Essais sous Node à dés imposés (`node sasl/outils/test-sasl.js`, avec ceux de l'indépendance de l'ajout) |
| `sasl/donnees/sasl-ob.js` | OB SASL du Chapitre S : compagnies 18.5, leaders 17.81/18.3, remplacements |
| `sasl/donnees/sasl-terrain.js` | Boards de A9, lus dans les données LOS de VASL (généré) : cours d'eau, ponts d'un hex, grille, hexes de Concealment Terrain ; bâtiments et leurs étages, décombres, lumberyards, bois reliés, niveaux, dépressions (S4.1a-d, S14) ; rivière et LOS sur la rivière des boards 7, 8, 40 (Missions 17, 18) |
| `sasl/outils/sasl-terrain.js` | Génère `sasl/donnees/sasl-terrain.js` (Playwright, VASLweb servi en local) |
| `sasl/fichiers.js` | Liste des fichiers de l'ajout (VASLweb.html, sw.js) |
| `sasl/css/sasl.css` | Styles du panneau |
| `sasl/outils/sasl-roster-regions.txt` | Régions de la carte « SASL Campaign Roster » (extension 4.1), pour les essais |
