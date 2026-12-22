# SASL : doutes et choix à confirmer par Pierre

Ces points viennent de l'étape de livraison 1 (bouton, panneau, journal, A7, Mission 2).
Règle suivie : ne rien inventer. Chaque point ci-dessous a reçu une solution provisoire, qui est dite.

## Réponses de Pierre du 21/12/2026 — appliquées (générateur 14)

**Cette section l'emporte sur tout ce qui suit.** Les sections plus bas sont gardées comme historique : une question « à trancher » qui a sa réponse ici est réglée.

### Ce qui a changé
1. **Ordre de la génération** : météo → EC → boards → Factory → cours d'eau et ponts → VPO → OB → bateaux → S? → vent → Fog.
2. **Météo et EC** : Mud donne EC Mud sans jet ; Snow Chart (E3.7) et Extreme Winter ; niveau et densité du Fog tirés avec le vent. E3.311 : le dr 1 donne +1 (relu dans le texte de E3.311).
3. **S? 4.1e** : un S? à chaque niveau (sans toit ni égout), au plus un par Location ; Location OG derrière un mur ou une haie vue du FBE ; 4.12, 4.13 et 4.14 appliqués ; NOTE 4.1e (un chit de 2 S? ou moins est retiré, avec un autre chit et un autre dr, avant le test des 15).
4. **Boards bâtis (4.12)** : les boards « c » et « v » de A9 seulement.
5. **4.1c** : au sol seulement pour un autre bâtiment ; 4.1d garde les étages. Un Lumberyard compte.
6. **Eau (13.4)** : profondeur, force et sens du courant tirés.
7. **Ponts** : A9d toujours lancé, même pour un pont détruit ; longueur en hexes d'eau (`SASL_PONTS_RIVIERE`), pont du board 40 = 2 hexes, drm 0 ; 14.12 donne le pont comme premier VPO, avec ses Locations et ses S?.
8. **Factory (13.26)** : listée au résumé et au journal.
9. **Road Network** aussi pour les Missions 8 et 13 ; le nombre de tours n'est donné que pour les Missions 5 et 15.
10. **Bateaux (13.61)**.
11. **Achat** : Assault Engineers (avec FT et DC), Sappers, Commandos, MOL ; 5-4-8 et 5-3-7 masqués, case « Tous les squads » ; Leader Exchange en case cochée d'avance.
12. **Égalités** (Missions 17, 18) : Random dr. **4.21** : relance pour 3.11 et 3.323.
13. **Mission 12** : Attitude Advance, Action DR sur A2b.
14. **Pions de terrain** : bouton « Poser les pions de terrain » (voir plus bas).

### Pions de terrain posés
| Cas | Pion VASL |
|---|---|
| Pont d'un hex détruit, hors de l'eau | Rubble 202, pierre ou bois selon A9d |
| Pont d'un hex détruit, dans l'eau | Dstr Bridge 158 |
| Pont de rivière que VASL ne dessine pas | un par hex : 154 pierre, 156 bois, 157 Vehicular Pontoon, 155 Foot |
| Pont One-lane | One Lane 103 |
| Courant | Current 292, un par board de rivière |
| Vent | Wind Dir 285, au-dessus du coin haut gauche de la carte |

### À confirmer
1. **Board 33, exemple imprimé** : le programme donne 12 S?, et la réponse en attendait 11 (14 au lieu de 13 en septembre). Le S? en plus est en **Q8** : un mur sépare Q7 et Q8, sur le dessin et dans les données de VASL, et Q8 est OG dans le rayon. La règle écrite est gardée. Faut-il exclure Q8, et par quel critère ? U9, aussi un hex de route, est dans la liste attendue.
2. **Hex de route** : il compte comme OG pour la Location derrière un mur ou une haie.
3. **Rayon** : quand la NOTE 4.1e fait changer de chit, le rayon A6f est gardé.
4. **45C9** : au sol seulement (le dessin a un point entouré de noir, pas un carré blanc d'escalier).
5. **« Au moins la moitié de la surface »** : mesuré sur les pixels de VASL ; le tramé du Grain est compté comme plein.
6. **Current** : un seul pion par board, dans l'hex de rivière sans pont le plus près de la colonne Q ; il pointe à gauche ou à droite.
7. **Options d'achat** : Assault Engineers et Commandos pour l'élite seulement ; pas d'option proposée pour un HS ; MOL pour tous les MMC ou aucun.
8. **Rubble en Depression** : le pion de VASL n'a pas ce niveau. Il est posé au niveau Ground, et le journal dit « niveau Depression ».

### Laissé tel quel
- Mission 3 (page mal scannée, reportée) ; réserves des Missions 18, 19 et 21 ; Human Wave de la Mission 14.
- 4.1b : le bois se lit au centre de l'hex. Mission 15, note 41 (route est-ouest, côté EBE de la partie hors Road Network) : à la main.
- 3.323 : les interdictions que le programme ne sait pas vérifier restent un rappel.
- **Roster dans le .vsav** : attend un essai dans VASL (S? 15580 en case Enemy, pion allemand dans FrNat, S? noirs 362 sur la carte, extension chargée, puis Ctrl+Alt+S avec une unité à portée).

## Vérifié dans VASL (dépôt vasl-developers/vasl, branche develop, 13/12/2026)
- `Suspect`, gpid **362** : `MS/SuspB.svg` (couche Color : Black, Yellow, Grey, Blue, Green, Brown, Magenta, Red), prototype `SusMark`. Il sert d'icône au bouton SASL.
- `Suspect`, gpid **15580** : `MS/SuspectAllied.svg`, `SuspectNationality` = « Allied Minors ». Gpid **15584** : `MS/SuspectGermany.svg`, « Germany ».
- `VPO`, gpid **360** et **361** : `MS/VPOaxis.svg` / `MS/VPOally.svg`, couches « Axis + » / « Allied + », sous HIP.
- `Letter Chit`, gpid **359** : couche `Draw`, images `tables/lcA`…
- `SASLDice` : la catégorie est le **dernier** argument de `CreateChatterDiceButton`. Les jets FRIENDLY s'écrivent donc `CMD` et `RE`, et non « FRIENDLY CMD » ; les ENEMY s'écrivent `ENEMY Other`, `ENEMY IFT`, `ENEMY AC`, `ENEMY Action`, etc.
- Format d'une ligne de dé au chat (ASLDiceBot / ASLChatter) : `*** (<cat> DR) a,b ***   <joueur> …`. VASLweb l'écrit déjà ainsi (`lancerDR` / `lancerdr`).

## Extensions VASL fournies par Pierre (13/12/2026)
- **SASL Campaign Roster 4.1** (Gordon Molek, janvier 2026) : identique à celle du dépôt d'extensions de VASLweb (`PierrePROUST/vasl`, branche VASLweb). VASLweb la lit désormais (`js/extensions.js`). Elle apporte :
  - la carte **« SASL Campaign Roster »**. Son board « Campaign Settings » porte la piste AC# (régions `igAC2`…`igAC5`), la piste RE# (`igRe2-3T`…`igRe6-7T` en haut pour le FRIENDLY, `…B` en bas pour l'ENEMY), le marqueur ENEMY Attitude (Hold/Advance), les marqueurs A1 DRM, A5, A11 et X9 cdrm, et les cases de nationalité `FrNat`, `AlNat1`, `AlNat2`, `Enemy`. Le second board s'appelle « Retained and Elminated » (sic) ;
  - l'onglet **« SASL Charts »** des tables QRDC (Activation, A2 à A4, A5, A6, A11, CMD#, CC) en images.
- **`SASLActivationChecker` de VASL n'agit que si cette carte existe** (`isSaslExtensionPresent` cherche une carte nommée « SASL Campaign Roster »). Il lit les nationalités sur les pions posés **exactement à l'origine** des régions `FrNat`, `AlNat1`, `AlNat2` (propriété Nationality) et `Enemy` (propriété `SuspectNationality`). Cela répond à la question « régions FrNat/AlNat : où ? » du document niveau 2 : elles sont sur le roster, pas sur les boards.
- **SASLDice 1.1** (juin 2023) : **obsolète**. L'aide du Roster dit que VASL 6.7.2 beta 2 et suivants l'intègrent (`VASL.build.module.SASLDice`, case « Show SASL dice » dans les préférences du chat) et qu'il faut retirer l'ancienne extension. VASLweb ne la lit donc pas. Ses catégories (`EP`, `AC`, `E RE`, `F RE`, `CMD`) restent lisibles dans un vieux .vlog, puisque le chat décode toute catégorie. Le panneau SASL a les **16 boutons de dés SASL de VASL**, avec les catégories actuelles.
- **S? noir (362) ou S? à nationalité (15580) ?** Le Roster tranche, avec sa méthode 1 : les S? de la carte restent **noirs (362, S4.1)**, et un S? « Allied Minors » (15580) est posé dans la case `Enemy` du roster. C'est ce que montre le roster rempli par VASLweb.

- **Les images de « SASL Charts »** (A2, A3a-d, A4a-c, A5, A6, A11, Activation, CMD#, CC) sont une seconde source pour relire nos transcriptions. Exemple : l'image A2 concorde avec la transcription A2a/A2b du document niveau 2 (Panic : Elite ≥ 10, 1st Line ≥ 6, 2nd Line/Partisan ≥ 4, Conscript/Green ≥ 2, ce qui revient à « tous les doubles »).

## Points tranchés par Pierre (13/12/2026)
1. **Catégorie des jets de génération.** SASLDice n'a, côté FRIENDLY, que CMD et RE : un jet de génération qui n'est pas ENEMY va en `Other`. Vont en `ENEMY Other` : ENEMY SAN, ENEMY AC# (et non `ENEMY AC`, qui est l'Activation Check d'un S? en cours de partie), ENEMY RE Numbers **et Boobytrap Level**. Vont en `Other` : A7, FRIENDLY SAN, FRIENDLY RE Numbers et la posture au hasard.
2. **Posture « Au hasard ».** Gardée. La règle 12.2 laisse le joueur choisir la colonne de A7, ou même la mission. Le tirage dr 1-3 Offense / 4-6 Defense est une convention de VASLweb (catégorie `Other`), et le journal le dit.
3. **Boobytrap Level : capacité du camp ENEMY.** Le Chapitre S ne le dit pas. Mais les RE « Boobytrap! » (RE #12 et l'entrée « dr 2-5 ») frappent toujours une unité FRIENDLY dans un bâtiment, et en ASLRB (B28.9) ce sont les TC de l'autre camp qui déclenchent l'attaque. Après la génération, VASLweb remplit la fiche INFO de VASL (SetInfo, au log et au réseau) : SAN de chaque camp, et pièges du camp de l'ENEMY (« ? » pour l'autre). Le camp VASL (Axis / Allied) **se déduit de la nationalité** (`SASL_CAMPS_VASL`), jamais du rôle FRIENDLY/ENEMY. En v1 : Axis = SAN allemand ; Allied = SAN polonais et pièges.
4. **Relectures du livret.** A7 est identique au scan, crochets et renvoi Human Wave compris. A9 City 12 = `v23`. Les exposants de A9 sont saisis (`SASL_TABLES.A9.exposants`, `renvois`) ; « ¹⁻³ » (Hills 12, v8) est gardé tel qu'imprimé.

## Autres choix
5. **Dés imposés (mode test et rejeu).** Ils ne passent **jamais** par le DiceBot : un dé choisi ne doit pas ressembler à un vrai jet dans le .vlog. Au chat, ils s'écrivent `* SASL — dés imposés (mode test) : (cat DR) a,b`.
6. **Mission imposée (mode test).** On saute A7 pour essayer une mission transcrite (seule la Mission 2 l'est, et A7 ne la donne qu'à Offense, DR 5). Le journal porte « mission imposée : A7 non tiré ».
7. **Données en `.js`, pas en `.json`.** Les tables sont dans `sasl/donnees/sasl-tables.js` (objets au format JSON des instructions), comme les autres données du projet (`js/donnees/`). Un `fetch` de `.json` ne marche pas quand la page est ouverte en `file://`.
8. **Roster : affichage seulement.** Le panneau montre le roster rempli d'après la mission : Attitude, AC#, RE# des deux camps, S? de nationalité dans la case ENEMY. Rien n'est encore écrit dans le .vsav (pions sur la carte « SASL Campaign Roster »). Il faut d'abord vérifier, dans VASL avec l'extension chargée, qu'un .vsav écrit par VASLweb y place bien ces pions. La case FRIENDLY (un pion allemand) est laissée au joueur : le choix du pion vient avec l'OB (étape 6).

## Étape 2 : boards (A8, A9, 13.2) — tranché par Pierre
Ce qui est fait : la sous-table A8 de la mission (A8a pour la Mission 2) donne la colonne ; A9 donne le board, avec un dr quand la case se partage ([1-3]/[4-6], [1-4]/[5-6]) ; 13.22 relance ; un dr d'alignement 13.23 par board. Les boards tirés vont dans le dialogue des boards de VASLweb (BoardSwapper), placés et orientés selon la configuration ; le joueur valide par Ok. Les 12 × 5 cases de A9 donnent toutes un board qui existe dans VASL (essai).

1. **Mission 2, configurations.** Texte : « First, make a Random dr to determine one of the two Mapboard Configurations… [EXC to 13.23: if Configuration B, board number placed to the east on a dr ≤ 3.] Two mapboards by separate DR each {A8a}. No additional mapboards may be activated during play. »
   - A : deux boards debout (grand côté nord-sud), côte à côte d'ouest en est. B : deux boards couchés (grand côté est-ouest), l'un au nord de l'autre.
   - **Le dr de configuration n'est pas chiffré dans le livret.** Convention de VASLweb, proposée par Pierre : 1-3 → A, 4-6 → B. Le journal l'écrit (« convention VASLweb … (le livret ne le dit pas) »).
   - Ordre des boards = ordre du tirage : en A, le 1er va à l'ouest (côté FBE) ; en B, le 1er va au nord.
2. **13.23.** « Make a random dr to determine each mapboard's alignment. On a dr of ≤ 3 the board number is placed towards the north. » Sur dr > 3, l'alignement opposé (sud ; en configuration B : est sur dr ≤ 3, ouest sinon). Le FBE est toujours le bord ouest, l'EBE le bord est.
   - Dans VASL (numéro imprimé sur le petit côté gauche du board non retourné) :
     - Config A : nord = gauche de l'écran, FBE = bas. Boards empilés, celui de l'ouest en bas. dr ≤ 3 → sens normal ; dr > 3 → retourné (180°).
     - Config B : nord = haut, FBE = gauche. Boards empilés, celui du nord en haut. dr ≤ 3 (est) → retourné ; dr > 3 (ouest) → sens normal.
   - L'avis au chat nomme le bord FBE à l'écran.
3. **13.22 / 13.3** : on relance le DR de A9 dans la même colonne, sans refaire A8 (« reroll for a different board using the same {A9} Terrain Column »). Confirmé.
4. **A9, ligne 1** : pas de drm. La ligne reste dans les données, aucun drm n'est inventé.
5. **Ponts et cours d'eau** : A9a-d transcrites dans `sasl-tables.js` (pas encore utilisées, étape suivante) :
   - 13.4 : profondeur et courant selon B20.4 et B21.121-.122 ; direction du courant au hasard.
   - 13.5 (pont d'un hex) : A9c (dr ≤ 4 intact, ≥ 5 détruit, décombres au niveau Depression), puis A9d (≤ 2 Two-lane stone, 3 One-lane stone, 4 Two-lane wooden, ≥ 5 One-lane wooden ; drm −1 board v, −2 board c). 13.2311 : un pont du Road Network est intact d'office.
   - 13.6 (boards de rivière 7, 8, 40) : A9a (1 I/Y/AA* et Q, 2 I/Y/AA*, 3 I, 4 Q, ≥ 5 pas de pont ; * I sur 40, Y sur 8, AA sur 7), puis A9b (≤ 1 Two-lane stone, 2 Two-lane wooden, 3 One-lane stone, 4 One-lane wooden, 5 Vehicular Pontoon, 6 Foot bridge ; drm −1 par trois hex de longueur, FRD).
   - 14.12 : un pont de plusieurs hex intact devient le premier VPO du board (pas en Mission 2, qui n'a pas de VPO).
6. **Rejeu** : le journal exporté porte `generateur=N` en tête (2 depuis le dr de configuration ; sans ce champ, 1). Un journal plus ancien est annoncé « journal d'une version antérieure » au lieu d'une liste de différences.

Encore à voir : une mission dont le tirage de configuration n'est pas transcrit laisse « à saisir » et pose les boards en rangée, non retournés, avec un avis.

## Étape 3 : cours d'eau et ponts (13.4-13.6) — questions ouvertes
Ce qui est fait :
- **Source des hexes : VASL.** Pour les 44 boards que A9 peut tirer, les hexes de cours d'eau (terrain de dépression « … Stream ») et les ponts d'un hex (terrain BRIDGE) sont lus dans le LOSData de chaque board, par le moteur LOS de VASLweb (portage de celui de VASL). `sasl/outils/sasl-terrain.js` écrit `sasl/donnees/sasl-terrain.js`. Exemple : bd40, cours d'eau C6…F9, pont d'un hex en C6.
- **13.4** : chaque board avec un cours d'eau, et chaque board de rivière, a une ligne au journal et une entrée « à saisir » (profondeur et courant).
- **13.5** : un dr A9c par pont d'un hex, puis, s'il est intact, un dr A9d (drm −1 board v, −2 board c, d'après le numéro de A9).
- **13.6** : sur un board de rivière (7, 8, 40), un dr A9a, puis un dr A9b par pont.
  - Board 40 : VASL a les overlays « Add I1-I4 Bridge » et « Add Q1-Q4 Bridge » (SSRControls du board). « Poser les boards » les coche dans Terrain SSR.
  - VASL écrit alors aussi la règle de base « ETO terrain » (SwampToMarsh), comme quand on valide Terrain SSR dans VASL.
- **14.12** : noté « sans objet » en Mission 2 (pas de VPO).
- Le générateur passe à la version 3 (nouveaux jets).

À trancher :
1. **13.2311, Road Network.** Je n'ai pas la définition du Road Network. Je lance donc A9c pour **chaque** pont d'un hex. Le journal et « À saisir » rappellent qu'un pont du Road Network est intact d'office. Quelle est la définition, pour que le programme le décide ?
2. **A9d après un pont détruit.** Je ne lance A9d que si le pont est intact (le type d'un pont détruit ne sert pas). À confirmer.
3. **Ponts au-dessus d'un ravin.** VASL code 13 ponts d'un hex au-dessus d'un Gully (par exemple bd12 E9 et CC7, bd49 F4). Je les traite comme les autres (13.5). À confirmer.
4. **Longueur d'un pont de rivière (drm de A9b).** L'overlay de VASL couvre I1-I4, soit 4 hexes → drm −1. Mais seuls I2 et I3 sont de l'eau ; avec 2 hexes, le drm serait 0. Qu'est-ce que le livret appelle la longueur ? J'ai pris celle de l'overlay.
5. **Boards 7 et 8.** VASL n'a aucun overlay de pont pour ces boards (SSRControls : seulement « Hexrow 1/10 side is water », des SSO de scénario et, pour le 7, « River is Level 0 » et les îles). Un pont tiré sur 7 ou 8 :
   - est lancé sur A9b **sans** drm de longueur ;
   - est annoncé « à poser à la main ».
   VASL a des pions de pont (Bridge 154, Foot 155, Heavy 156, Pontoon 157, Dstr Bridge 158) : faut-il les poser, et lesquels pour chaque type de A9b ?
6. **A9a, lignes 2 et 3.** La ligne 3 donne « I » sans astérisque. Je l'ai lue telle quelle : la rangée I aussi sur les boards 7 et 8. Sur le board 40, les lignes 2 et 3 donnent alors le même pont. À vérifier sur le livret.
7. **13.4, direction du courant « au hasard ».** Le livret ne dit pas comment la tirer (quel dé, quelles directions). Le programme ne fait aucun jet : c'est à saisir. Les textes de B20.4 et B21.121-.122 ne sont pas transcrits non plus.
8. **Pont d'un hex détruit dans VASL.** Le résultat est annoncé au chat (« décombres au niveau Depression »). Rien n'est posé sur la carte : faut-il un pion Dstr Bridge (158 ou 189) ?
9. **Ordre des jets.** Ils suivent l'ordre des boards. Pour chaque board : 13.4, puis 13.5 (ponts dans l'ordre des colonnes), puis 13.6. Tout cela vient après les alignements de tous les boards. À confirmer contre l'ordre du livret.

## Étape 4 : achat de l'OB allemand (S15.1) — tables à ajouter
Ce que dit le document de consignes : 130 BPY (sauf MSR), seulement des MMC d'infanterie allemandes, méthode DYO du Chapter H (H1.2-.26, H1.28, H1.74-.83 ; SMC et SW par l'Equivalency, H1.8-.83). L'achat se fait après les paramètres de la mission, avant les unités de la MSR et la pose des S?. La MSR de la Mission 2 ne change pas les 130 BPY.

Déjà dans le projet, repris de VASL :
- Les pions allemands et leurs gpid (squads, HS, leaders, SW) dans `js/donnees/ob-reference.js`, avec les noms VASL (ex. 5-4-8 Esq gpid 6325, leaders geLDR 2429-2431).
- Les squads allemands du National Capabilities Chart (eASLRB), sans dates de disponibilité.

Absent de VASL (vérifié dans le buildFile : les panneaux « DYO » ne sont que des marqueurs de véhicules), donc à fournir par Pierre :
1. **Chapter H, infanterie allemande** : la liste des MMC (squads et HS : Elite, 1st Line, 2nd Line, Conscript…), avec leur **BPV** et leur **disponibilité en 9/39 et 10/39**.
2. **H1.2-.26 et H1.28** : les règles d'achat de l'infanterie (ce qu'on achète, limites, arrondis, ce que fait le reste des BPY).
3. **H1.74-.83 et H1.8-.83 (Equivalency)** : les tables qui donnent les leaders et les SW selon les MMC achetées (dés, catégories de dés, lignes).
4. **ELR et SAN de la mission** : rien à ajouter, déjà tirés (12.32, 12.4).
5. **Pose (SEQUENCE)** : Mission 2 = hors carte, entrée par le FBE à partir du tour 1. Il faudra savoir si l'OB est posé sur la carte (zone hors carte près du FBE) ou seulement listé au panneau.

Apport de `js/donnees/asl-tables.js` (eASLRB v3.15, annexe 7, ajouté sur la branche) :
- **H1.82** (p. 710) : leader selon le DR, colonne Standard pour les Allemands (2 → 10-3 … 9 → 8-0, 10-11 → aucun, 12 → 6+1*). C'est la table de qualité des leaders du DYO. Il manque encore la règle qui dit **combien** de leaders on tire (Equivalency, H1.8-.81).
- **H1.43** (p. 711) : un DRM par nationalité et par année (German 1939 : +2 ; Allied Minor 1939 : +3). Je ne sais pas à quel jet il s'applique (nombre de SW ? qualité ?). À préciser.
- **ELR Chart** (p. 711) : German 9/39-12/40 = 3, Allied Minor = 3. Concorde avec `SASL_TABLES.ELR`.
- **A18.2** (Leader Creation) : sert en partie (création de leader au combat), pas à l'achat.
- Toujours absents : les **BPV** et la **disponibilité** de l'infanterie allemande (listing du Chapter H), H1.2-.26, H1.28, et le **nombre** de leaders et de SW (H1.8-.81, H1.83).

Le même fichier contient aussi **B25.5 (EC et drm du mois), B25.63 (vent) et E3 (météo tempérée)**, qui manquaient à 12.3. Ils peuvent remplacer l'entrée « EC, force du vent et météo à saisir ». Deux réserves :
- E3 porte une marque « verifier » (ordre des cases reconstitué, surtout DR 2 et 4) ;
- il me faut le texte de 12.3 qui dit comment les tirer (DR + drm du mois pour l'EC ? un dr pour le vent ?).

Proposition de format, sur le modèle de `sasl-tables.js` : `CHAPTER_H.German.infantry = [{unite, classe, bpv, de: 'mm/aa', a: 'mm/aa'}]` et `CHAPTER_H.equivalency = {…}`, avec la page source de chaque table. Aucune valeur ne sera saisie avant d'avoir le texte.

## Étape 4 : OB FRIENDLY — fait, sur décision de Pierre
Pierre a choisi la **compagnie S18.5** (`sasl/donnees/sasl-ob.js`) comme OB FRIENDLY, au lieu de l'achat de 130 BPV de S15.1, dont les BPV du Chapter H ne sont pas saisis. Le journal le dit à chaque mission. Pierre a aussi choisi la **pose en piles hors carte le long du FBE**.
- **Compagnie** : celle de la nationalité FRIENDLY dont la période contient la date. En 9/39 : GERMAN INFANTRY COMPANY (1939-01…1943-08).
- **Leaders** : un dr par leader sur la Company Leader Type (17.81, 18.3), avec le drm de la nationalité à la date (German 1939-1942 : −1). Pas de relance (voir le point tranché ci-dessous).
- **Pions** : pris dans `ob-reference.js`, c'est-à-dire dans le buildFile de VASL. Exemples : 4-6-7 → gpid 2363 image ge467S ; 2-4-7 → ge247H ; 1-2-7 → ge127C ; LMG 2461, MMG 2462, HMG 2463, ATR 2468. Le « 50mm MTR » de S18.5 devient le MTR de 50 mm de VASL (« 50* MTR », gpid 2465).
- **Pose** :
  - « Poser les boards… » ajoute une bande de board vierge 00 (3 hexagones) le long du FBE, par le module hors carte de « Depuis un PDF… ». La mission doit dire `sequence.entree: 'FBE'`, ce qui est le cas de la Mission 2.
  - « Poser l'OB » met ensuite une pile par type de pion dans cette bande : en bas en configuration A, à gauche en B. Sans la bande, les piles vont dans la marge.
- Le générateur passe à la version 4.

À vérifier :
1. **Majority Squad Type (17.81)** : le 4-6-7 compte comme un squad de 1st Line allemand (aucun drm) — **confirmé par Pierre** (`_PREMIERE_LIGNE` dans le moteur).
2. ~~« Relancer si le leader n'est pas dans le stock de pions »~~ — **tranché par Pierre : à ignorer**. Cette relance sert quand le joueur n'a pas assez de pions physiques ; dans VASL, on ne relance jamais. Un leader que VASL n'aurait pas est signalé à la pose (« pions VASL introuvables »).
3. **Pions sur la carte** — **tranché par Pierre** : toutes les SW vont dans une seule pile à part, posée après les piles d'unités. Les leaders gardent une pile par type.
4. **15.1 — fait** avec `docs/regles_achat_infanterie_DYO_H1.md` (BPV des MMC, H1.2-.29, venu de main). Les données sont dans `js/donnees/dyo-infanterie.js`.
   - Le panneau propose l'**achat de 130 BPV** (par défaut) ou la **compagnie S18.5**.
   - Le coût est BPV × nombre. Les limites sont vérifiées : au plus 26 par type (H1.11), au plus 1 HS par type (H1.212), au plus 130 BPV.
   - Les **Équivalent squads** suivent H1.74 : élite × 4/3 FRD, conscrit × 2/3 FRU, HS non comptés.
   - Les **SW** suivent H1.83 (German SW Allotment, ligne 1939-42) : une SW par tranche complète, arrondie vers le bas comme dans l'exemple de H1.83.
   - L'achat est écrit en tête du journal (`ob=achat:…`) : le rejeu refait le même OB. Aucun dé n'est lancé pour l'achat.

## Étape 4 : achat S15.1 — à trancher
1. **Leaders (H1.8-.82)** — réglé par le Chapter H de l'eASLRB : LG allemand 4 (exemple de H1.8) ; Équivalent squads ÷ 4 leaders, un reste → un 7-0. Ce qui reste à trancher :
   - **Répartition (H1.81)** : la règle laisse le choix au joueur, tant que chaque qualité est moins nombreuse que la précédente. Le moteur prend le plus de qualités possible et met le surplus sur les qualités basses (c'est ce que donne l'exemple de H1.81 : 10 → 4 × 8-0, 3 × 8-1, 2 × 9-1, 1 × 9-2). Puis un 8-0 est échangé contre la qualité suivante absente. Avec 1 seul leader, cela donne un 8-1 et plus aucun 8-0.
   - **Leader Exchange DR (H1.82)** : la règle dit « may ». Le moteur le lance toujours. Sur un 12, s'il n'y a pas de 8-0, c'est le leader le plus faible qui devient un 6+1 (la règle laisse ce choix au joueur).
   - **US# (A1.6)** : squad 3, HS 2, leader 1 ; les SW n'en ont pas. Il est calculé, et il peut encore être corrigé dans le panneau.
2. **Disponibilité à la date** : la table des BPV n'a pas de dates. Le panneau propose donc tous les squads allemands de la table (8-3-8, 4-6-8, 5-4-8, 4-6-7, 5-3-7, 4-4-7, 4-3-6), même en 9/39. Lesquels sont permis en 1939 ?
3. **Assault Engineer** (8-3-8 AE, BPV 17, × 2 en H1.22) : non proposé, puisque S15.1 parle de MMC d'infanterie. À confirmer.
4. **Crews (H1.212)** : non proposées (elles ne servent qu'à servir des SW).
5. **SW « # In Game »** (18 LMG…) : ignoré, comme pour la relance des leaders (limite de pions physiques).

## Lectures du livret à vérifier
- **Mission 2, ENEMY SAN** : la ligne « 2 → 7 » est rangée sous `le2`, puisque DR 2 est le minimum.
- **Mission 2, champ `partisan: true`** : sans effet en 1939, car 12.21 ne vaut que pour un FRIENDLY allemand en 1942-44. Le journal écrit « sans objet ».
- **ELR** : seules les deux valeurs données sont saisies (German 9/39-12/40 = 3 ; Allied Minor non italien = 3).
- **A9e** : saisie dans `sasl-tables.js`, pas encore utilisée. A6d et A6f servent depuis l'étape 5 (S? 4.1e).

## Manque pour finir la génération (étape 1 → 2)
- **EC, force du vent, météo** : faits avec les tables de l'eASLRB (voir « Étape météo » plus bas). **S12.3** (ce que SASL ajoute) reste à fournir.
- **Missions 1 et 3 à 21** : section « MISSION TABLES » non transcrite. Si A7 tire l'une d'elles, le journal écrit « mission non transcrite » et le résumé s'arrête à la mission, la posture et l'ELR.
- **A10a / A10b** (VPO) : non transcrites.
- **Missions sans sens en Pologne 1939** (Amphibious Assault, Beach Defense, Airlanding) : gardées telles quelles. Le livret ne les exclut pas.

## Étape 5 : S? (4.1e, Mission 2)
Ce qui est fait : par board, A6d → nombre de chits ; tirage des chits ; dr + 2 → placement hex ; A6f → rayon. Puis un S? par Location de Concealment Terrain dans le rayon (au plus 2 par Location), sauf à 3 hexes ou moins d'un hex hors carte entier le long du FBE (4.11). Moins de 15 S? : tout le placement est refait. « Poser les S? » met les pions Suspect (gpid 362) sur la carte.

**Tranché par Pierre (20/12/2026)** : le Concealment Terrain est le terrain écrit **en rouge** dans le Terrain Chart (`js/donnees/terrain-chart-b.js`, transcrit de sa capture). La correspondance avec les terrains de VASL est dans `SASL_CONCEALMENT` (`sasl/donnees/sasl-tables.js`).

À confirmer :
1. **Correspondance VASL → chart** — **tranché par Pierre (20/12/2026)** :
   - Pine Woods (B13.8) compte comme Woods ; Mudflats est exclu (seul « Marsh » est en rouge) ; Dense Orchard (FB) et Lumberyard, absents du chart, sont exclus ;
   - le **verger** compte en toute saison ;
   - le **Grain** n'est du Concealment Terrain qu'**en saison** : mois marqué « G » dans le terrain de saison de B25.5 (Scenario Aid Card, `ASL_TABLES.B25_5.saison` : juin à septembre). Il compte donc en 9/39, pas en 10/39. Le journal dit « Grain en saison » ou « hors saison ».
   Les terrains rouges qui sont des pions (Pillbox, Rail Cars, Wrecked Rail Cars, PFZ Vineyard) ne sont pas sur les boards.
2. **Terrain d'un hex** : seul compte le terrain du centre de l'hex (données LOS de VASL), et seule la **Location au sol** : les étages d'un bâtiment ne reçoivent pas de S?.
3. **Rayon** : il se mesure sur toute la carte, d'un board à l'autre (portée de VASL). Les demi-hexes de deux boards voisins forment une seule Location.
4. **4.11** : « hex hors carte entier » est lu comme la rangée (ou la colonne) d'hexes juste au-delà du bord des boards qui touchent le FBE (au-delà des demi-hexes). Exemple : FBE au bas du board 40 → rien en rangée 8, 9, 10.
5. **Tout refaire** : on refait A6d, les chits et les dr de tous les boards. Au-delà de 100 essais sous 15 S?, la génération s'arrête avec une erreur. Cette borne est un garde-fou de VASLweb, pas une règle.
6. **Non appliqués** (signalés dans « À saisir ») : 4.12 (A9e sur les boards bâtis), 4.13 (board boisé), 4.14 (Crest), la Location OG comptée si une ligne depuis le FBE traverse un mur ou une haie, et la NOTE 4.1e (deux S? sur le même chit).
7. **Réserve de chits** : la réserve A-GG est remise à neuf pour chaque board.
8. **Catégorie de dés** : les jets S? sont en « Other ».
9. **Pions** : le S? posé est le Suspect de base (gpid 362), sans nationalité ; c'est le S? de nationalité de la case ENEMY du Roster qui la donne.

## Étape météo : E3, B25.5, B25.63-.64 — fait d'après la fiche de Pierre (20/12/2026), en attendant S12.3
Tables : `js/donnees/asl-tables.js` (déjà au dépôt). Je n'ai pas créé les fichiers JSON proposés (`sasl/tables/*.json`) : ces tables y étaient déjà, et le projet garde ses données en `.js` (point 7). Ajouts et corrections :
- E3, DR 2, déc.-fév. → « Clear & Gusty » (texte de E3, et non « Gusty » de l'annexe 7) ;
- E3.3 (Mist sur dr 1-5, Fog sur 6 ; EC Moist d'office) ;
- B25.64 (direction du vent).

Ordre de la génération :
1. météo (DR, catégorie Other) puis EC (dr + drm du mois), après les boards et les cours d'eau, avant l'OB et les S? ;
2. force du vent (dr) puis direction (dr) si Mild Breeze ou Heavy Winds, à la fin, après les S?.

À trancher avec S12.3 :
1. **Place de la météo** : « avant la pose et les achats ». Je l'ai mise après le tirage des boards (qui n'est ni une pose ni un achat). Faut-il la tirer avant les boards ?
2. **« La météo l'emporte »** : appliqué ainsi : un EC Snow sans météo Snow, ou un EC Mud sans météo Mud (ou Mud & Overcast), n'active pas ces règles ; seul le DRM EC s'applique. La fiche ne parle que de Clear. Et l'inverse : une météo Mud avec un EC Dry ou Very Dry, faut-il un EC Mud ? Rien n'est forcé aujourd'hui.
3. **Fog** : niveau (E3.31) et densité (E3.311) sont dans `asl-tables.js`, mais la fiche ne dit pas de les tirer. Signalé « à saisir ».
4. **Snow** : la DYO Snow Chart (E3.7) n'est pas tirée (impossible en 9/39 et 10/39 : Snow* vaut Overcast hors mars et novembre). Signalé « à saisir ».
5. **Direction du vent** : le journal donne le numéro du dr (direction B.8). Le pion Wind Direction n'est pas posé par VASLweb : « à saisir ».
6. **Changement de vent (B25.65)** et rafales (Gusty, E3.4) : ils se jouent à chaque RPh, avec le DR des Random Events. Ce n'est pas de la génération. À faire avec les Random Events.
7. **H186** (Finlande, Leningrad-Murmansk) et F11 (Afrique du Nord) : sans objet pour la Pologne 1939. Non extraits.

## Les 21 missions — transcrites le 20/12/2026 depuis « 03_SASL_Missions.pdf »
Chaque mission est relue sur l'image de sa page (Missions p.1 à p.21), comme la Mission 2. Le PDF est un scan sans texte. Les tables (SAN, AC#, RE#, Boobytrap), l'Attitude, les boards, les VPO, les S?, la séquence, la fin, les VP et les MSR sont dans `sasl/donnees/sasl-tables.js`. Les VP, MSR, VPO, S? et la fin sont du texte, montré dans le résumé. Le moteur tire les paramètres et les boards de toutes les missions. Il ne place les S? que pour la méthode 4.1e (Mission 2). Les autres méthodes sont données « à saisir », avec le texte de la mission.

Choix de lecture à confirmer :
1. **Table imprimée une seule fois pour les deux camps** : « RE Numbers » (Missions 1, 3, 6, 8, 9, 10, 14, 19) et « Enemy/Friendly SAN » (Mission 8). VASLweb fait **un jet par camp** sur la même table (marquée `commun`). Faut-il plutôt un seul jet, qui donne la même valeur aux deux camps ?
2. **Configurations A/B** (Missions 4, 16, 20, 21) : même convention que pour la Mission 2, dr 1-3 → A, 4-6 → B. Le livret ne chiffre pas ce dr.
3. **Mission 8, « A8* »** : la sous-table de A8 est « déterminée par Random dr ». Le livret ne dit pas quel dr donne quelle table. Convention de VASLweb : dr 1 A8a, 2 A8b, 3 A8c, 4 A8d, 5 A8e, et 6 relancé. Elle est dite au journal.
4. **Missions 13, 17, 18 : board de rivière** « 7, 8 ou 40 » tiré par un Random dr. Convention : dr 1-2 → 7, 3-4 → 8, 5-6 → 40.
5. **Missions 20 et 21, « (a −1 DRM applies) »** après « a separate DR for each {A8e} » : lu comme un DRM −1 au DR de **A8e**. Ce pourrait être le DR de A9, comme dans les autres missions ; à confirmer.
6. **Mission 18** : « a −1 DRM applies to the subsequent {A9} DR » est appliqué aux deux boards de l'est.
7. **Mission 12** : l'Attitude est imprimée « Advance {A2b} » ({A2b} est la table Hold) : gardée Advance. Ordre des boards d'ouest en est : Farmland, Village (centre), Farmland. Le nord du schéma est « ? » (le FBE se fixe en jeu, MSR 6). VASLweb met le nord à gauche comme ailleurs.
8. **Mission 11** : la sous-table (A8c, A8d ou A8e) est au choix du joueur pour chaque board. Choisie dans le panneau (« Boards au choix du joueur », A8c par défaut), écrite en tête du journal (`choixA8=`) et rejouée — fait le 21/12/2026.
9. **Mission 3** : le bas de la page est mal scanné (une bande décalée). La fin de « Mapboard Activation » et les MSR 1-3 sont lus au mieux. À relire sur le papier.
10. **Disposition à l'écran** : une mission à une seule configuration (boards debout côte à côte sur le schéma) a le nord à gauche et le FBE en bas, comme la configuration A de la Mission 2. La Mission 7 (un board couché) a le nord en haut et le FBE à gauche.
11. **Mission 6** : la Fortress dépend de la moitié en jeu (dr ≤ 3 nord, ≥ 4 sud). Le journal donne les deux hexes du board de l'est. Le joueur prend celui de la moitié en jeu (« à saisir »).
12. **Mission 13** : le pont de la MSR 2 remplace A9a/A9b sur le board de rivière. Il est Two-lane stone. Sur le board 40, les rangées I et Q ont un overlay VASL. Les rangées AA et Y (boards 7 et 8) se posent à la main. Missions 17 et 18 : S13.6 NA, aucun pont, rivière Deep d'office.
13. **Mission 16** : un board « w » est relancé comme un board absent de VASL (même journal).
14. Le **générateur passe à la version 8**. Un journal de la Mission 2 se rejoue à l'identique. Un journal d'une autre mission, écrit par une version antérieure, n'a pas les mêmes jets.
15. **Boobytrap Level** : seules les Missions 2, 4 et 7 en ont une table. Sans table, VASLweb compte « aucun piège ». Faut-il plutôt tirer sur la table d'une autre mission ?

## VPO (S14) et S? 4.1a-d — faits le 21/12/2026 (Chapitre S et tables « ASL Solitaire Table » p. 8)

A10a et A10b sont transcrites depuis la page 8 des tables. Les Locations sont lues dans les données LOS de VASL (`sasl/outils/sasl-terrain.js`). Ces choix sont à confirmer :

1. **Location de bâtiment** : le sol et chaque étage de VASL, sans le toit ni la cave. VASL ne fait pas d'étage pour un « Wooden Building » ou un « Stone Building » sans niveau.
2. **Même bâtiment** : deux hexes de bâtiment voisins dont le côté commun est dessiné en bâtiment. Pour un VPO (14.32), un mur de rowhouse ne sépare pas. Pour 4.12, chaque hex de rowhouse est un bâtiment à part.
3. **4.12, « ≥ 19 rubble-Locations/buildings »** : compté en bâtiments, plus les hexes de décombres. Sont alors bâtis les boards 1, 3, 8, 10, 12, 20 à 24, 41, 42, 45, 46, 48, 49 et 51 (le board 10 avec 26, le 42 avec 19). Faut-il plutôt compter les hexes, ou ne compter que les boards « c » et « v » ?
4. **4.12, A9e** : un dr par hex de bâtiment ou de décombres, valable pour tous les cas (a, c, d). Pour un VPO, le dr est relancé jusqu'à ce qu'il donne au moins un S? (même si le hex avait déjà reçu « aucun » en 4.1a).
5. **4.13** : appliqué aux bois, bois de pins et bois clair (pas aux broussailles). Il vaut pour les cas b, c et d, sauf pour une Location de VPO (« regardless of terrain »).
6. **4.1b, « connected »** : le dessin du bois ou des broussailles passe le côté d'hex. C'est lu sur les pixels de VASL au milieu du côté et de part et d'autre, en ignorant murs et haies. Les groupes se comptent sur toute la carte (un demi-hex partagé entre deux boards compte une fois).
7. **4.1b, EBE** : une Location dont le dessin passe le bord EBE de la carte est prise même sans groupe de trois, si la mission peut activer des boards (`activationDuringPlay`).
8. **4.1c-d** : le Concealment Terrain est le même que pour 4.1e (en rouge dans le chart B ; le Grain seulement en saison). Pour un bâtiment, il comprend tous ses étages. La portée part de chaque hex du VPO. 4.11 vaut aussi pour les Locations du VPO.
9. **14.33, colline** : un VPO hors bâtiment, de niveau de base supérieur à 0, s'étend aux hexes adjacents de même niveau, hors bâtiments. Cela donne l'exemple du board 2 (O5 → N5, O5, P5).
10. **14.31, « X-Y »** : les deux hexes nommés seulement (L5-L7 : L5 et L7), plus leurs bâtiments.
11. **14.12, pont de plusieurs hexes** : il est compté comme le premier VPO. Ses Locations et les S? autour sont à faire à la main.
12. **Mission 3** : VPO et S? sur le board 2 seulement (le board 1, tiré sur A8a, est le board FRIENDLY).
13. **Mission 6** : la Fortress est celle de la moitié en jeu (nord de la mission à gauche de l'écran : colonnes A-P ou R-GG selon le sens du board ; Q exclue). Les S? ne vont que dans cette moitié, sur les deux boards.
14. **Mission 7** (« S? placés avec la table A9e ») : 4.1a avec A9e pour chaque bâtiment, que le board compte 19 bâtiments ou non.
15. **Mission 12** : la relance d'un VPO hors de la zone de pose FRIENDLY n'est pas vérifiée (« à saisir »).
16. **Mission 16** : pas de FBE (MSR), donc ni 4.11 ni 14.11.
17. **Mission 20** : le FBE de 4.11 est celui de la disposition (bord ouest), pas le bord extérieur des overlays d'océan (« à saisir »).
18. **VPO avant l'OB** : les VPO sont tirés à la pose des boards (14.1), juste après les cours d'eau et les ponts, avant la météo. Les S? viennent après l'OB, comme pour 4.1e.
19. Le **générateur passe à la version 9**. Un journal d'une mission avec VPO, écrit par une version antérieure, n'a plus les mêmes jets.

## Missions 17 et 18 : S? du board de rivière — faits le 21/12/2026

1. **Rivière** : sur les boards 7, 8 et 40, c'est le plus grand groupe d'hexes « Water » voisins. Les étangs ne comptent pas (board 40 : G10, O4, O10, W10, X9).
2. **Rive EBE** : les hexes hors rivière reliés, sans passer la rivière, au bord du board de rivière tourné vers l'est (vers les autres boards). Une île n'en fait pas partie.
3. **« LOS sur un hex de rivière »** : la LOS de VASL (sans pions), de la Location (étages compris) au centre d'un hex de rivière, sur le board de rivière seul.
4. **TEM** (Direct Fire, chart B) : bâtiment de pierre +3 ; bâtiment de bois, décombres, lumberyard +2 ; bois +1 ; broussailles 0. Un étage a le TEM de son bâtiment.
5. **« Le plus près de la rivière »** : la portée jusqu'au plus proche hex de rivière.
6. **Égalité** à la 15e place après les trois critères : départagée par l'ordre des hexes (colonne, rangée, niveau), et signalée dans « À saisir ». Faut-il plutôt un dr, ou le choix du joueur ?
7. **4.12 et 4.13** s'appliquent sur la rive EBE (les boards 8 et 40 sont bâtis, cf. 4.12 plus haut : A9e avant la priorité).
8. **Au plus 15** : un S? par Location (pas deux, même quand une Location relève de 4.1a et de 4.1b).
9. **Mission 17, board sans rivière** : 4.1d avec le rayon {A6a} (un dr pour tous les VPO), autour des VPO de ce board seulement. Les VPO du board de rivière (A10a) ne donnent pas de S? de plus.
10. **Mission 18** : la réserve hors carte (MSR 2) reste à la main (« À saisir »), comme les autres réserves.
11. Le **générateur passe à la version 10**.

## Missions 5 et 15 : Road Network (13.231) et S? — faits le 21/12/2026

1. **Côté de route** : un côté d'hex est « traversé » si, autour du point moyen de la route sur ce côté, il y a de la route des deux côtés à 7 et 9 pixels (données de terrain de VASL). Une route qui longe un côté ou en touche un sommet n'en a que d'un côté. Vérifié sur le board 4 ; les autres boards sont relevés de la même façon, sans contrôle visuel un par un.
2. **Petits côtés du board** (A5/A6, GG5/GG6) : la route qui sort entre deux demi-hexes compte pour les deux, mais pour un seul côté de route de l'hex voisin (pas de faux carrefour en B5 ou FF5).
3. **Longueur** : nombre d'hexes du plus court chemin, sortie FBE et sortie EBE comprises ; un demi-hex partagé par deux boards compte une fois.
4. **13.231, « reverse alignment »** : si aucun Road Network ne va jusqu'à l'EBE des boards déjà posés, l'alignement est inversé ; sinon le board est écarté et **tout** le tirage du board est refait (A8 puis A9). Faut-il seulement relancer A9 ?
5. **Mission 15, « reroll, starting with the board closest to the EBE »** : on retire le board le plus à l'est, puis l'autre des deux, en alternant, jusqu'à un pont du Road Network (au plus 100 essais). Faut-il plutôt relancer le board le plus à l'est jusqu'à réussir ?
6. **Pont du Road Network** : un pont d'un hex (VASL) sur le Road Network, ou un pont de rivière dans une rangée de A9a (I, Q, et Y pour le board 8, AA pour le board 7). Sans overlay VASL (boards 7 et 8), le pont de rivière va de la rive au-dessus du premier hex de rivière de la rangée à la rive au-dessous du dernier : longueur estimée, pont à poser à la main.
7. **13.2311, A9a** : si plusieurs rangées portent un Road Network de même longueur, A9a choisit (relancé si aucune ne convient ; si A9a en donne deux, les deux ponts existent). Les autres ponts de rivière ne sont pas tirés.
8. **Mission 5, « building/woods »** : bâtiments (toutes les Locations, avec 4.12) et bois (Woods, bois de pins, Light Woods ; pas les broussailles), avec 4.11 et 4.13. Un dr A6f par Intersection.
9. **Mission 5, Intersection en Concealment Terrain** : un S? dedans, quel que soit le rayon, mais 4.11 s'applique encore.
10. **Mission 15, Concealment Terrain « adjacent »** : à 1 hex ou moins d'un hex du Road Network ; bâtiments avec toutes leurs Locations (4.12), bois avec 4.13, 4.11 appliqué.
11. **Mission 15, « road hex west of the bridge »** : les hexes du Road Network en amont du pont (vers le FBE), sur le board du pont seulement (« jusqu'au bord du board ou la fin de la route », MSR 3). Si plusieurs ponts, pour chacun. Le cas « route surtout est-ouest hors Road Network » n'est pas automatisé : rappel dans « À saisir ».
12. **Mission 15, S? gris** : hexes du Road Network à 6 hexes ou plus du FBE et de l'EBE ; un sur deux selon la distance au FBE le long du Road Network (les branches de même longueur en reçoivent aussi). Ni 4.11 ni plafond par Location ; un hex peut avoir un S? noir et un gris.
13. **Mission 15, 4.1e** : sans minimum de 15 ni « tout refaire » ; au plus 2 S? par Location avec les autres S? noirs.
14. Le **générateur passe à la version 11**.

## Missions 9 à 13 : réserve hors carte de S? (4.2) — faite le 21/12/2026

1. **US# de l'OB** : compagnie S18.5, le US# à plein effectif du tableau (`us`, 55 pour la compagnie allemande de 1939). Achat S15.1 : US# par A1.6 (squad 3, HS 2, SMC 1 ; leaders de H1.8-.82), corrigeable dans le panneau. Ces valeurs confirment les totaux de S18.5 (55, 42, 50). Les unités des MSR (Guns, OBA) et les renforts ne sont jamais dans l'OB de départ généré : les exclusions des Missions 10, 11 et 12 n'ont rien à retirer.
2. **Arrondis** : Mission 10, 1½ × US# arrondi au-dessous (FRD) ; Mission 11, ½ × US# arrondi au-dessus (FRU), comme imprimé.
3. **Nombre qui entre** : le DR final (avec le drm de la mission), au plus ce qui reste en réserve. Un DR plus grand que la réserve fait entrer toute la réserve.
4. **4.21** : le Letter Chit donne la rangée du board qui longe le bord d'entrée ; le S? est posé juste hors carte, face à l'hex du bord de cette rangée (rangée 1, ou 0 pour une colonne impaire, ou 10). Le chit est remis dans la tasse avant le suivant : deux S? peuvent entrer face au même hex. Ni l'Overstacking (3.11) ni les Locations interdites (3.323) ne sont vérifiés : au joueur de tirer un autre chit.
5. **4.22** : dé coloré = premier dé du DR (DiceBot de VASL : le dé de couleur) ; les boards de la largeur reçoivent des parts égales du dé, d'ouest en est (deux boards : 1-3, 4-6 ; trois : 1-2, 3-4, 5-6). Le dé blanc + 2 donne le numéro en colonne A ou GG.
6. **Mission 12, bord au hasard** : le livret ne chiffre pas le dr ; convention VASLweb : 1 nord, 2 est, 3 sud, 4 ouest, 5-6 relancé ; une fois le FBE fixé, il est relancé aussi. Le FBE fixé est seulement annoncé (« À saisir ») : la carte n'est pas retournée pour qu'il devienne le bord ouest, et un FBE fixé plus tôt par un RE n'est pas géré.
7. **Mission 13** : les Letter Chits gardés sont ceux des rangées du board est à 6 rangées ou moins de celle du pont, mesurées sur la carte (un board est retourné garde les mêmes rangées en face du pont).
8. **Tour** : le joueur donne le numéro du tour (le suivant par défaut) ; la règle « au moins un S? en réserve » est appliquée. Mission 18 (réserve à partir du tour 3) et Missions 19 et 21 (deux bords, Watercraft) ne sont pas faites ici.
9. Le **générateur passe à la version 12**.

## Leaders de l'achat et US# (générateur 13)
Voir « Étape 4 : achat S15.1 », point 1. Le **générateur passe à la version 13** : un journal d'achat de la version 12 n'a pas le Leader Exchange DR et se rejoue avec l'avis « version antérieure ».
