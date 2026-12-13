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

## Choix provisoires (étape 1)
1. **Catégorie des jets de génération.** SASLDice n'a pas de catégorie « FRIENDLY Other ». Les jets sur une table ENEMY (ENEMY SAN, ENEMY AC#, ENEMY RE Numbers) passent en `ENEMY Other`. Tous les autres (A7, FRIENDLY SAN, FRIENDLY RE Numbers, Boobytrap, posture au hasard) passent en `Other`, la catégorie des boutons DR/dr ordinaires. À confirmer.
2. **Posture « Au hasard ».** Le livret laisse le choix au joueur. Le tirage « dr 1-3 Offense / 4-6 Defense » est une convention de VASLweb, hors règle, et le journal le dit.
3. **Dés imposés (mode test et rejeu).** Ils ne passent **jamais** par le DiceBot : un dé choisi ne doit pas ressembler à un vrai jet dans le .vlog. Au chat, ils s'écrivent `* SASL — dés imposés (mode test) : (cat DR) a,b`.
4. **Mission imposée (mode test).** On saute A7 pour essayer une mission transcrite (seule la Mission 2 l'est, et A7 ne la donne qu'à Offense, DR 5). Le journal porte « mission imposée : A7 non tiré ».
5. **Données en `.js`, pas en `.json`.** Les tables sont dans `js/donnees/sasl-tables.js` (objets au format JSON des instructions), comme les autres données du projet (`js/donnees/`). Un `fetch` de `.json` ne marche pas quand la page est ouverte en `file://`.
6. **Boobytrap Level, SAN : rien n'est reporté dans la fiche INFO de VASL** (SAN Axis / Allied, pièges). C'est faisable (FRIENDLY allemand = Axis, ENEMY polonais = Allied), mais à quel camp s'applique le Boobytrap Level ? À trancher avant de le faire.

## Lectures du livret à vérifier
- **A7** : transcrit depuis les instructions. À relire sur la page Tables, surtout les crochets [1-3]/[4-6] des lignes 6, 7, 8 et ≥ 11 (Offense) et de la ligne 7 (Defense).
- **Mission 2, ENEMY SAN** : la ligne « 2 → 7 » est rangée sous `le2`, puisque DR 2 est le minimum.
- **Mission 2, champ `partisan: true`** : sans effet en 1939, car 12.21 ne vaut que pour un FRIENDLY allemand en 1942-44. Le journal écrit « sans objet ».
- **ELR** : seules les deux valeurs données sont saisies (German 9/39-12/40 = 3 ; Allied Minor non italien = 3).
- **A9** : ligne 12 de la colonne City (`v23` ?), et exposants de chaque case (non saisis).
- **A8, A9, A9e, A6** : saisis dans `sasl-tables.js` mais pas encore utilisés (étapes 2 et 3).

## Manque pour finir la génération (étape 1 → 2)
- **EC, force du vent, météo** (12.3 : B25.5, B25.63, E3) : aucune table transcrite. Le résumé l'affiche dans « À saisir ».
- **Missions 1 et 3 à 21** : section « MISSION TABLES » non transcrite. Si A7 tire l'une d'elles, le journal écrit « mission non transcrite » et le résumé s'arrête à la mission, la posture et l'ELR.
- **A10a / A10b** (VPO) : non transcrites.
- **Missions sans sens en Pologne 1939** (Amphibious Assault, Beach Defense, Airlanding) : gardées telles quelles. Le livret ne les exclut pas.
