# Instructions Claude Code : bouton SASL et génération automatique d'une mission (v1)

**v1 : le joueur (FRIENDLY) joue l'Allemand, l'ENEMY est polonais (Allied Minor), en septembre 1939.**
(Cela remplace l'hypothèse inverse de `instructions_sasl_niveau2_allemand_vs_polonais.md`. Pour ce sens, il faut les tables **L1-L9 Allied Minor**, colonne Poland, pages 11-12 du PDF Nationality, à la place des G*. Le moteur reste le même.)
Sources : « SASL complet OCR.pdf » (règles S4, S12, S13, S15 ; tables A6, A7, A8, A9, A9e, A10) et dépôt vasl-developers/vasl (develop), vérifié le 13/12/2026.
Règle de Pierre : ne rien inventer. Chaque valeur vient du livret ou de VASL ; en cas de doute, on l'écrit dans `DOUTES.md`.

---

## 1. Bouton SASL
- Icône : image VASL du pion Suspect noir de base, **`MS/SuspB.svg`** (PieceSlot `Suspect`, gpid **362**, panneau « SASL » > « Basic » du buildFile). Chargement selon la règle du projet pour les marqueurs SVG MS : `data-svg` → fetch JS + patch des polices → Blob.
- Emplacement : barre d'outils, à côté du bouton Dés existant. Un clic ouvre le panneau SASL (fenêtre déplaçable : Pointer Events + `setPointerCapture` sur la barre de titre).
- Contenu du panneau v1 :
  1. Paramètres : FRIENDLY = German (fixe en v1), ENEMY = Allied Minor / Poland (fixe), date = **9/39** (modifiable : 9/39 ou 10/39), posture « FRIENDLY on Offense » ou « on Defense » (choix du joueur, ou tirage au sort si le joueur clique « Au hasard »).
  2. Bouton **« Générer la mission »**, qui lance la séquence §3 en entier.
  3. Bouton **« Journal des jets »** (§5).
  4. Bouton « Recommencer » : efface la carte générée et le journal.
- La génération se fait **en local uniquement**, pas pendant une partie réseau (même règle que le BoardSwapper).

## 2. Pions VASL utilisés (vérifiés dans le buildFile)
| Usage | PieceSlot | gpid | Image |
|---|---|---|---|
| S? posé en début de mission (S4.1 : « black-background S? marker ») | Suspect | 362 | MS/SuspB.svg |
| S? à nationalité (le SASLActivationChecker lit `SuspectNationality`) | Suspect | 15580 | MS/SuspectAllied.svg (`SuspectNationality` = « Allied Minors ») |
| VPO | VPO | 360 / 361 | à lire dans le buildFile |
| Letter Chit | Letter Chit | 359 | tables/lcA…lcGG (emb2 « Draw ») |

Choix entre 362 et 15580 : le livret (S4.1) demande le marqueur noir. Le SASLActivationChecker, lui, retombe sur `enemyNationality` (pions de la région `AlNat`/`FrNat`) quand le pion n'a pas de `SuspectNationality`. **En v1 on pose donc le 362**, et on note la nationalité ENEMY dans l'état SASL. Pierre doit vérifier que cela convient avec un .vsav ouvert dans VASL.

## 3. Séquence de génération (dans l'ordre des règles)
Chaque étape tire ses dés avec la fonction de dés VASLweb, en reprenant les catégories du `SASLDice` VASL (ici `FRIENDLY …`/`ENEMY Other` ; pour un dé simple, `dr`), et écrit une ligne dans le journal (§5).

**Étape 1 : choix de la mission (S12.2, table A7)**
DR sur la colonne choisie.
- *FRIENDLY on Offense* : `≤3` Bunker Busting (4) ; `4` Bridgehead (18) ; `5` Pockets (2) ; `6` dr 1-3 Take the Highway (5) / dr 4-6 Cautious Advance (1) ; `7` dr 1-3 Pursuit (15) / dr 4-6 The Fortress (6) ; `8` dr 1-3 Recon (3) / dr 4-6 Patrol (8) ; `9` Block Party (7) ; `10` River Assault (17) ; `≥11` dr 1-3 Amphibious Assault (20) / dr 4-6 Airlanding (16).
- *FRIENDLY on Defense* : `≤3` Human Wave* (14) ; `4` Beach Defense (21) ; `5` Escape (19) ; `6` The Bridge (13) ; `7` dr 1-3 Bridgehead (18) / dr 4-6 Patrol (8) ; `8` Enemy Offensive (9) ; `9` Hold the Line (10) ; `10` Tank Attack (11) ; `≥11` Besieged (12).
- \* Human Wave : relancer si l'ENEMY n'est ni russe, ni chinois, ni japonais → **toujours relancer contre la Pologne**.
- « Partisan possible » (12.21) : seulement si FRIENDLY allemand **et** 1942-44 → sans objet en 1939, aucun jet.
- Le dr entre crochets `[1-3]/[4-6]` est un jet séparé, journalisé.

**Étape 2 : paramètres de la mission (12.3, 12.4, tables de mission 12.32)**
Pour chaque mission, les jets sont ceux de sa section « MISSION TABLES » :
- ENEMY SAN (DR), FRIENDLY SAN (DR), ENEMY AC# (dr), ENEMY RE Numbers (dr), FRIENDLY RE Numbers (dr), Boobytrap Level (dr).
- EC, force du vent, météo (12.3 : B25.5, B25.63, E3).
- ELR (12.4, Chapter H) : German 9/39-12/40 = **3** ; Allied Minor non italien = **3**. Ce sont des lectures de table, sans dé.
- Prevailing Attitude : lue dans la mission.

**Étape 3 : cartes (S13, tables A8 et A9)**
Pour chaque board demandé par la section « MAPBOARD SELECTION & ACTIVATION » de la mission :
1. Configuration : quand la mission en propose plusieurs (ex. Mission 2 : A ou B), un dr au hasard.
2. DR sur la sous-table A8 indiquée par la mission → colonne de terrain :
   - **A8a Standard** : `2` City, `3-5` Village, `6-7` Farmland, `8-9` Rural, `≥10` Hills.
   - **A8b Urban** : `≤5` City, `≥6` Village.
   - **A8c Country** : `≤6` Farmland, `7-9` Rural, `≥10` Hills.
   - **A8d Country** : `≤5` Village, `6-8` Rural, `≥9` Farmland.
   - **A8e Country** : `≤4` Village, `5-7` Farmland, `8-9` Rural, `≥10` Hills.
3. DR sur A9, dans la colonne obtenue → numéro de board (préfixe c = City, v = Village, w = Woods ; seul le numéro sert à charger le board VASL) :

| DR | City | Village | Farmland | Rural | Hills |
|---|---|---|---|---|---|
| 1 | c1 | v46 | 19 | 43 | 50 |
| 2 | c22 | v24 | v48 | 37 | 9 |
| 3 | c1 | v10 [1-4] / v46 [5-6] | 17 | 18 | w47 |
| 4 | c45 | v12 | 43 | 14 | 50 |
| 5 | c20 | v48 | 6 | 13 | 18 |
| 6 | c23 [1-3] / c49 [4-6] | 17 | 4 [1-3] / 44 [4-6] | w32 | 11 |
| 7 | c22 | v3 | 16 | 19 | 2 |
| 8 | c21 | v42 | 33 | w5 | v15 |
| 9 | c51 | v12 | 11 | w34 | w39 |
| 10 | c20 | v41 | 13 | 17 | 9 |
| 11 | c45 | v15 | 35 | 38 | w36 |
| 12 | v23 | v8 | 7 | 40 | v8 |

   Notes de A9 : ¹ voir 4.12 ; ² si la mission est en Russie, tous les bâtiments sont en bois et toutes les routes non pavées (sans objet ici) ; ³ voir 13.6 et 14.12 ; \* voir 13.7-.71 pour le terrain PTO (sans objet).
   ⚠ À vérifier sur le livret : la ligne 12 de la colonne City (v23 ?) et les exposants exacts de chaque case.
4. 13.22 : relancer si le board est absent de VASL ou déjà en jeu (règle 13.3 sur les doublons).
5. 13.23 Alignement : un dr ; si ≤ 3, le numéro du board est placé vers le nord, sauf exception de la mission (ex. Mission 2, configuration B : vers l'est).
6. Pose des boards avec le **sélecteur de boards / BoardSwapper** déjà prévu (`instructions_board_picker.md`). Il ne faut pas de code de chargement en double.
7. Ponts et cours d'eau (13.4-13.6, A9a-d) : seulement si le board tiré en contient ; chaque dr est journalisé.

**Étape 4 : VPO (S14, A6, A10a/b)**
Selon la mission, par exemple : nombre via A6h, emplacement via A10a, valeur via A10b en fin de mission. Pose des marqueurs VPO (gpid 360/361) sur la face du contrôleur. Transcrire **A10a/A10b** depuis la page Tables (même méthode : image + `DOUTES.md`).

**Étape 5 : placement des S? (S4.1a-e et la section « S? PLACEMENT/ENTRY » de la mission)**
Règles générales : au plus 2 S? par Location ; **4.11 : jamais à 3 hexes ou moins d'un hex hors-carte entier le long du FBE** ; 4.12 boards bâtis (table A9e, au dr) ; 4.13 board Woods (bois seulement sur un dr d'origine impair) ; 4.14 Dépression en statut Crest.
- (a) un S? dans chaque Location de bâtiment, décombres ou lumberyard ;
- (b) un S? dans chaque Location de bois ou broussailles de coordonnée paire ou impaire (un seul dr au départ), qui fait partie d'un groupe d'au moins 3 Locations connectées (ou est reliée à l'EBE si des boards peuvent s'y ajouter) ;
- (c) un S? dans chaque Location de VPO, plus chaque Location de Concealment Terrain ADJACENTE ;
- (d) même chose que (c), mais jusqu'à 2 hexes autour du VPO ;
- (e) par board : dr sur A6d → nombre de Letter Chits ; tirage des chits sans remise (lettres A à GG) ; pour chaque chit, dr+2 → numéro de coordonnée → « placement hex » ; dr sur A6f → rayon ; un S? par Location éligible de Concealment Terrain dans ce rayon (une Location OG compte si une ligne de tir théorique depuis le FBE traverse un mur ou une haie, 4.1e) ; si deux S? tombent sur le même chit, on refait le tirage (NOTE 4.1e).
- A6 (dr → nombre) : `a ≤1:4, 2-3:3, ≥4:2 | b ≤3:3, 4-5:2, ≥6:1 | c ≤2:3, 3-4:2, ≥5:1 | d ≤1:3, 2-3:2, ≥4:1 | e ≤3:2, ≥4:1 | f ≤1:3, 2-5:2, ≥6:1 | g ≤2:2, ≥3:1 | h ≤2:0, 3-5:1, ≥6:2`
- A9e (Built-Up Map S? Placement, Final dr) : `0` Ground + 1st Level ; `1` Ground ; `2` 1st Level ; `3` aucun ; `4` chaque niveau [sauf toit et égout] ; `5` 2nd Level ; `6` Ground + 2nd Level. drm : -1 sur un board « v ».
- Les tests de terrain (type de Location, bâtiment, bois connectés, niveaux, distance au FBE, Concealment Terrain) **utilisent les données de terrain déjà chargées par VASLweb pour la LOS**. Si une information manque (par exemple OG + mur ou haie), ne pas deviner : placer « à confirmer » et le signaler dans le journal.
- Exemple Mission 2 (Pockets) : S? posés selon 4.1e, **au moins 15** ; sinon on recommence tout le placement.

**Étape 6 : OB allemand du joueur (S15.1)**
- **130 BPY** (sauf autre valeur dans la MSR), pour acheter **uniquement des MMC d'infanterie** allemandes, selon la méthode DYO du Chapitre H : règles H1.2-.26, H1.28, H1.74-.83 (SMC et SW attribués selon l'Equivalency, H1.8-.83). Ces achats se font **après** les paramètres de la mission et **avant** les unités données par la MSR et la pose des S?. Dans le code, l'étape 6 passe donc avant l'étape 5 ; l'ordre de ce document suit les numéros de règles.
- Véhicules et canons : seulement par MSR ou Random Event FRIENDLY.
- UI : panneau d'achat avec la liste des MMC allemandes disponibles en 9/39 et leur BPV. **Les BPV ne sont pas dans le livret SASL** : les prendre dans le Chapter H (tables d'infanterie par nationalité). Si la page n'est pas dans le projet, Pierre fournit les valeurs. On ne les invente pas.
- Bouton « Achat automatique » (option) : il répartit les points selon une règle simple (le plus de squads de 1st Line possible, puis SMC/SW selon H1.8). Il est marqué « proposition » et le joueur peut le modifier.
- Pose : selon la section « SEQUENCE » de la mission (hors carte avec entrée par le FBE, ou sur le board le plus à l'ouest, etc.). Les pions sont créés via `addPieceFromDB`, avec les gpid VASL des unités allemandes.

**Étape 7 : résumé de mission**
Un encart (Note Panel / Scenario Card, comme dans « Depuis un PDF… ») reprend : numéro et nom de la mission, date, Attitude, SAN, AC#, RE Numbers, Boobytrap, ELR, EC/météo, boards et alignement, règle de fin (12.7), barème de VP, MSR. Ce résumé est l'équivalent de la « Campaign Game Roster » du livret (page Tables 5), réduit à une mission.

## 4. Données à saisir (JSON)
- `sasl/tables/A6.json`, `A7.json`, `A8.json`, `A9.json`, `A9e.json`, `A10a.json`, `A10b.json` : ci-dessus, sauf A10, à transcrire.
- `sasl/missions/NN.json` : une mission par fichier, transcrite depuis l'image des pages du PDF Missions (l'OCR des tableaux de mission n'est pas fiable). Format :
```json
{"id":2,"name":"Pockets","partisan":true,
 "attitude":"Hold",
 "tables":{"enemySAN":{"die":"DR","rows":[["le2",7],["3-4",6],["5-8",5],["ge9",4]]},
           "friendlySAN":{"die":"DR","rows":[["2",4],["3-5",3],["ge6",2]]},
           "enemyAC":{"die":"dr","rows":[["le4",3],["ge5",4]]},
           "enemyRE":{"die":"dr","rows":[["1","5/6"],["2","4/5"],["3-4","3/4"],["ge5","2/3"]]},
           "friendlyRE":{"die":"dr","rows":[["1","5/6"],["2-3","4/5"],["ge4","3/4"]]},
           "boobytrap":{"die":"dr","rows":[["1","A"],["2-3","B"],["4","C"],["ge5",null]]}},
 "mapboards":{"table":"A8a","configurations":["A","B"],"initialCount":2,"activationDuringPlay":false,
              "exc":"config B: numéro vers l'est sur dr<=3"},
 "vpo":null,
 "suspects":{"method":"4.1e","minimum":15,"onFail":"redo_all"},
 "sequence":{"suspectsFirst":true,"friendly":"offboard, entrée par le FBE à partir du tour 1","firstMover":"FRIENDLY"},
 "end":{"minTurns":"ceil(S?_initiaux/3)","check":"dr<=2 à la fin de chaque Player Turn à partir de ce tour"},
 "vp":["Casualty VP pour chaque camp","ENEMY : 2 VP par S? encore sur la carte en fin de mission","ENEMY : Casualty VP de chaque unité ou Gun ENEMY sur la carte (Gun possédé, véhicule non choqué et armé)"],
 "msr":["Un RE ENEMY peut survenir même sans unité ENEMY activée"],
 "source":"Missions p.2"}
```
- Mission 2 est l'exemple de référence (transcrite depuis l'image). La ligne ENEMY SAN « 2 → 7 » a été rangée sous `le2`, puisque DR 2 est le minimum. Les autres missions suivent le même format, et chaque doute va dans `DOUTES.md`.

## 5. Journal de contrôle des jets (demandé par Pierre)
Toute la génération produit une liste ordonnée, affichée dans le panneau, **exportable** (CSV et texte) et écrite dans le chat du .vlog :
```
#  | Étape                  | Règle | Table      | Dé  | Dés bruts | drm | Final | Résultat                       | Effet
1  | Choix mission (Off.)   | 12.2  | A7 Off.    | DR  | 3+4       | 0   | 7     | 1-3 Pursuit / 4-6 Fortress     | → jet suivant
2  | Choix mission (sous-dr)| 12.2  | A7 [1-3]   | dr  | 5         | 0   | 5     | The Fortress (6)               | Mission 6
3  | ENEMY SAN              | 12.32 | Mission 6  | DR  | 2+2       | 0   | 4     | SAN 6                          |
…
17 | Board 1 colonne        | 13.21 | A8a        | DR  | 4+5       | 0   | 9     | Rural                          |
18 | Board 1 numéro         | 13.22 | A9 Rural   | DR  | 6+6       | 0   | 12    | 40                             | board 40 posé
19 | Board 1 alignement     | 13.23 | —          | dr  | 2         | 0   | 2     | numéro vers le nord            |
…
40 | S? chit                | 4.1e  | A6d        | dr  | 3         | 0   | 3     | 2 Letter Chits                 | Q, S
41 | S? coordonnée (Q)      | 4.1e  | dr+2       | dr  | 4         | +2  | 6     | placement hex Q6               |
42 | S? rayon (Q6)          | 4.1e  | A6f        | dr  | 1         | 0   | 1     | rayon 3                        | 5 S? posés : …
```
- Chaque ligne garde : dés bruts, drm et leur origine, valeur finale, ligne de table appliquée et effet sur la carte (hexes où des pions ont été posés).
- Chaque relance est **gardée** dans le journal, avec sa raison (« relance : Human Wave impossible contre la Pologne », « relance : board absent de VASL », « refait : moins de 15 S? »).
- Un bouton « Rejouer avec ces dés » relit un journal exporté et reconstruit la même mission. Cela sert de test de non-régression : même journal → même carte, mêmes S?, même OB.
- Mode test : on peut forcer chaque jet (saisie manuelle des dés) pour vérifier une table ligne par ligne.

## 6. Ordre de livraison
1. Bouton + panneau + journal (avec export/rejeu) + A7 + paramètres de la Mission 2 → afficher le résumé seul.
2. A8/A9 + pose des boards via le BoardSwapper + alignement.
3. Placement des S? 4.1a-e sur une carte réelle (commencer par 4.1e, celui de la Mission 2) → comparer à la main avec le journal.
4. Panneau d'achat de l'OB allemand (BPV du Chapter H) + pose selon SEQUENCE.
5. Transcription des 21 missions, puis A10a/b et VPO.
6. Ensuite seulement : activation et pilotage de l'ENEMY polonais (tables L*, voir le document niveau 2).
À chaque étape : `node --check`, puis un test de rejeu d'un journal fixé.

## Points ouverts pour Pierre
- BPV de l'infanterie allemande en 1939 (Chapter H) : disponibles dans le projet, ou fournis par Pierre ?
- S? initial : gpid 362 (noir, livret) ou 15580 (Allied Minors, détecté par le SASLActivationChecker) ? Proposition : 362.
- Missions sans sens historique en Pologne 1939 (Amphibious Assault, Beach Defense, Airlanding) : les garder telles quelles (le livret ne les exclut pas) ou relancer ?
