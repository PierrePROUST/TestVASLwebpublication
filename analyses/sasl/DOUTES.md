# SASL : doutes et choix à confirmer par Pierre

Ces points viennent de l'étape de livraison 1 (bouton, panneau, journal, A7, Mission 2).
Règle suivie : ne rien inventer. Chaque point ci-dessous a reçu une solution provisoire, qui est dite.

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
7. **Données en `.js`, pas en `.json`.** Les tables sont dans `js/donnees/sasl-tables.js` (objets au format JSON des instructions), comme les autres données du projet (`js/donnees/`). Un `fetch` de `.json` ne marche pas quand la page est ouverte en `file://`.
8. **Roster : affichage seulement.** Le panneau montre le roster rempli d'après la mission : Attitude, AC#, RE# des deux camps, S? de nationalité dans la case ENEMY. Rien n'est encore écrit dans le .vsav (pions sur la carte « SASL Campaign Roster »). Il faut d'abord vérifier, dans VASL avec l'extension chargée, qu'un .vsav écrit par VASLweb y place bien ces pions. La case FRIENDLY (un pion allemand) est laissée au joueur : le choix du pion vient avec l'OB (étape 6).

## Étape 2 : boards (A8, A9, 13.2) — questions ouvertes
Ce qui est fait : la sous-table A8 de la mission (A8a pour la Mission 2) donne la colonne ; A9 donne le board, avec un dr quand la case se partage ([1-3]/[4-6], [1-4]/[5-6]) ; 13.22 relance ; un dr d'alignement 13.23 par board. Les boards tirés vont dans le dialogue des boards de VASLweb (BoardSwapper), pré-rempli comme « Depuis un PDF… », et le joueur valide par Ok. Les 12 × 5 cases de A9 donnent toutes un board qui existe dans VASL (essai).

À trancher ou à transcrire :
1. **Mission 2, configurations A et B.** Quel dr choisit A ou B ? Où va chaque board dans chaque configuration (côte à côte ouest-est, l'un au-dessus de l'autre…) ? Tant que ce n'est pas transcrit (`mapboards.configDr`, `mapboards.grilles`), le journal écrit « tirage non transcrit » et les boards sont posés en rangée, dans l'ordre du tirage.
2. **13.23, sens des boards dans VASL.** Dans VASL, le numéro d'un board est imprimé sur le **petit côté ouest** (vu sur l'image de bd40, à l'endroit). Un numéro « vers le nord » ne se lit donc que si le livret pose les boards dans le sens nord-sud, ou si le nord de la mission n'est pas le haut de la carte VASL. Pour faire le lien avec le « flip » de VASL (180°) et la rotation de la vue, il me faut :
   - le texte de 13.23 ;
   - ce qui se passe sur un dr > 3 (le journal écrit pour l'instant « pas d'alignement imposé ») ;
   - où est le nord de la mission par rapport au FBE.
   En attendant, aucun board n'est retourné d'office : l'avis donne l'alignement tiré de chaque board.
3. **13.22, relance.** Quand le board manque à VASL ou est déjà en jeu, je relance **le DR de A9, dans la même colonne**, sans refaire A8. À confirmer.
4. **A9, ligne 1.** Un DR ne descend pas sous 2 : la ligne 1 de A9 suppose un drm. Lequel, et dans quel cas ? Aucun n'est appliqué pour l'instant.
5. **Ponts et cours d'eau (13.4-13.6, A9a-d)** : pas encore faits.
6. **Ordre des jets.** La configuration est tirée avant les boards. Chaque board suit l'ordre A8, A9 (puis sous-dr), puis alignement. À confirmer contre l'ordre du livret.

## Lectures du livret à vérifier
- **Mission 2, ENEMY SAN** : la ligne « 2 → 7 » est rangée sous `le2`, puisque DR 2 est le minimum.
- **Mission 2, champ `partisan: true`** : sans effet en 1939, car 12.21 ne vaut que pour un FRIENDLY allemand en 1942-44. Le journal écrit « sans objet ».
- **ELR** : seules les deux valeurs données sont saisies (German 9/39-12/40 = 3 ; Allied Minor non italien = 3).
- **A8, A9, A9e, A6** : saisis dans `sasl-tables.js` mais pas encore utilisés (étapes 2 et 3).

## Manque pour finir la génération (étape 1 → 2)
- **EC, force du vent, météo** (12.3 : B25.5, B25.63, E3) : aucune table transcrite. Le résumé l'affiche dans « À saisir ».
- **Missions 1 et 3 à 21** : section « MISSION TABLES » non transcrite. Si A7 tire l'une d'elles, le journal écrit « mission non transcrite » et le résumé s'arrête à la mission, la posture et l'ELR.
- **A10a / A10b** (VPO) : non transcrites.
- **Missions sans sens en Pologne 1939** (Amphibious Assault, Beach Defense, Airlanding) : gardées telles quelles. Le livret ne les exclut pas.
