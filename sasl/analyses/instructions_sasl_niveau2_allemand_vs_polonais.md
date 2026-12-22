# Instructions Claude Code : SASL niveau 2 (pilote automatique), ENEMY allemand / FRIENDLY polonais

Hypothèse retenue : l'IA joue l'**ENEMY = Allemagne** et le joueur joue le **FRIENDLY = Allied Minor Pologne** (campagne de 1939). Si c'est l'inverse, on remplace les tables G* par les tables L* (Allied Minor, pages 11-12 du PDF « Nationality Generation Table ») ; le moteur reste le même.
Sources : « SASL complet texte.pdf » / « SASL complet OCR.pdf », et le dépôt vasl-developers/vasl (branche develop), vérifié le 13/12/2026.
Règle de Pierre : ne rien inventer. Tout ce qui existe dans VASL doit être repris de VASL.

---

## 1. Ce que VASL fournit déjà (vérifié dans les sources)

### 1.1 Pions Suspect (buildFile, onglet de pions « SASL » > « Nationality based Suspect Counters »)
- Pion allemand : `PieceSlot entryName="Suspect" gpid="15584"`, image `MS/SuspectGermany.svg`, prototype `SusNatMark`, propriété statique `PROP;SuspectNationality` = `Germany`.
- Les autres Suspect existent avec la même structure : SuspectAllied.svg, Axis, Russia, US, etc.
- Le panneau « Base SASL Counters » existe aussi (Letter Chit gpid 359, etc.). Claude Code doit lister ses PieceSlot depuis le buildFile et ne rien recréer à la main.
- À reprendre tels quels pour la sérialisation .vsav (même gpid, même type).

### 1.2 `VASL.build.module.SASLDice` (src/VASL/build/module/SASLDice.java, 150 lignes)
Boutons de dés écrits dans le chat ; le libellé du jet est le dernier argument de `CreateChatterDiceButton`.
- FRIENDLY : `CMD` (« FRIENDLY CMD DR »), `RE` (« FRIENDLY RE DR »).
- ENEMY DR (2 dés) : `ENEMY Other`, `ENEMY IFT`, `ENEMY TH`, `ENEMY TK`, `ENEMY MC`, `ENEMY TC`, `ENEMY Rally`, `ENEMY CC`, `ENEMY Action`, `ENEMY RE`.
- ENEMY dr (1 dé) : `ENEMY Other`, `ENEMY SA`, `ENEMY RS`, `ENEMY AC`.
→ **Chaque jet du pilote automatique passe par la fonction de dés existante de VASLweb, avec ces catégories exactes.** Le .vlog reste ainsi identique à celui que VASL produirait. Avant de coder, vérifier dans `ASLChatter.CreateChatterDiceButton` le format exact de la ligne de chat.

### 1.3 `VASL.build.module.map.SASLActivationChecker` (map/SASLActivationChecker.java, 997 lignes)
Déclaré dans le buildFile : `<VASL.build.module.map.SASLActivationChecker CheckActivationsKey="83,650" ClearFlaresKey="88,650"/>` (Ctrl+Alt+S / Ctrl+Alt+X).
- Il n'est actif que si l'extension SASL est chargée (`isSaslExtensionPresent()`). Le comportement exact est à lire dans le source.
- Nationalités FRIENDLY : lues sur les pions posés dans les régions `FrNat`, `AlNat1`, `AlNat2` (code à 2 lettres, ex. « po » ?). À vérifier dans ASLProperties.NATIONALITY.
- Nationalité ENEMY : propriété `SuspectNationality` du S?.
- Pour chaque paire S? / unité FRIENDLY en LOS, il prend la portée `LOSResult.getRange()`. La « RangeBracket » vient alors de `activationRangesInfantry[nat][range]` ou de `activationRangesVehicles[nat][range]` ; le S? reçoit `ActivationFlag=2` et `RangeBracket` (couche affichée sur le pion).
- Codes de RangeBracket : 0 aucun, 2 automatique (adjacent), 3 = DRM IFT ≤ 2, 4 = ≤ 1, 5 = ≤ 0, 6 = ≤ -1, 7 = ≤ -2, 8 = longue portée.
- Ligne **Germany** (index 6), portées 0 à 16 :
  - Infanterie : `2,2,3,4,4,5,5,6,6,7,7,7,7,8,8,8,8`
  - Véhicules : `2,2,3,4,4,0,0,…0`
- Ces deux tables sont à copier telles quelles en JS dans `sasl/vasl_activation_ranges.js`, sans les retranscrire depuis le livret. Elles concordent avec G1 (12/8/6/4/2 hexes).
→ **Port JS 1:1 de cette classe** : c'est la première brique du niveau 2.

---

## 2. Tables transcrites (lues sur l'image, à relire une fois par Pierre)

### G1 Activation Check (5.1), ENEMY allemand
Un S? allemand fait un jet d'Activation si :
- A) une Infanterie FRIENDLY est en LOS à 12 hexes ou moins avec un DRM IFT final ≤ -2 ;
- B) même chose à 8 hexes ou moins avec un DRM ≤ -1 ;
- C) à 6 hexes ou moins avec un DRM ≤ 0 ;
- D) une Infanterie ou un véhicule non blindé est à 4 hexes ou moins avec un DRM ≤ 1 ;
- E) une Infanterie, un véhicule non blindé ou un AFV CE est à 2 hexes ou moins avec un DRM ≤ 2 ;
- F) une unité FRIENDLY quelconque est ADJACENTE.

### A1 ENEMY Activation Table (5.6) : Final DR → éléments activés
```json
{"le1":["AFV1","S2"],"2":["AFV1"],"3":["S","S","L","F6","SW"],"4":["S","L","F6","SW"],"5":["S","L","SW"],"6":["S"],"7":[],"8":["HS3"],"9":["S"],"10":["S","S","L"],"11":["S","HS3"],"12":["HS3","Gun5"],"13":["SPG4"],"14":["S","F6","Gun5"],
 "drm":["-1 si le S? était en Advance Attitude","±y selon MSR"],
 "notes":{"1":"SPG {x6a} sur dr suivant ≤2 [EXC: pas de table SPG]; 5.61 si Location interdite","2":"Squad activé comme Rider (D6.2) si possible","3":"Squad si la nationalité ne peut pas Deploy","4":"Gun {x5} si pas de table SPG","5":"5.761 si bâtiment; 5.61 si Location interdite","6":"SMOKE si MPh d'un S? en Advance (5.74), sinon NE"}}
```
Légende : S = squad (table G2), L = leader (G3), SW = arme de soutien (G4), HS = demi-squad, F = fortification (A5), Gun = G5/G5a, AFV = G6.

### G2 Squad (5.72)
`≤3: 4-6-8 | 4: 6-5-8* | 5: 5-4-8 | 6-8: 4-6-7 | 9-10: 4-4-7 | ≥11: 4-3-6`. DRM : -1 si date 1939 à 8/43 ; +1 si 1945. (* voir 12.22)

### G3 Leader (5.73), colonnes Infantry / Armor
`≤1: 10-3 / 10-2 | 2: 10-2 / 9-2 | 3: 9-2 / 9-1 | 4: 9-1 / 8-1 | 5-6: 8-1 / — | 7-8: 8-0 / — | 9: 7-0 / — | 10-11: — / — | ≥12: 6+1 / Inexp. Crew`.
DRM cumulatifs : -1 si date 1941 à 8/43 ; +1 si 1945 ; +1 si ENEMY Partisan ; -1 si une MMC accompagnante est Elite* ; +1 si toutes sont Conscript* (* non applicable au DR d'Armor Leader).

### G4 SW (5.75), colonne 1939-42 (utilisée en 1939)
`2 LMG | 3 ATR | 4 LMG | 5 ATR | 6 LMG | 7 — | 8 MMG | 9 LtMtr | 10 HMG | 11 LtMtr | 12 —`
(1943 : LMG, ATR, LtMtr, ATR, MMG, LMG, —, HMG, LMG, PSK*, LtMtr ; 1944-45 : LMG, PSK, —, LMG, HMG, LMG, PSK, MMG, MMG, LtMtr, —)

### G5 Standard Gun (5.76), colonnes 1939-41 Inside / Outside
`2: 37L AT / 37L AT | 3: 37L AT / 105 ART | 4: 37L AT¹ / 150* INF [1-2], 75* INF [3-6] | 5: 37L AT³ / 37L AT³ | 6: 37L AT / 75* INF | 7: 37L AT / 37L AT | 8: 75* INF / 37L AT | 9: 75* INF / 88L AA [1-4], 37L(8) AA [5-6] | 10: 75* INF⁴ / 81* MTR | 11: 150* INF⁵ / 20L(6) AA [1-4], 20L(4) AA [5-6] | 12: 37L AT⁶ / 20L(20) AA [1-4]⁷, 105* MTR [5-6]`
Notes : ¹ 28LL AT si 6-12/41 ; ³ 50L AT si 1941 ; ⁴ 76L AT si 7-12/41 ; ⁵ 37L AT si Location bâtiment ; ⁶ 75 AT si 9-12/41 ; ⁷ 88L AA si 1939-40.

### G5a AT Gun, colonne 1939-5/41
`2-4: 88L AA | 5-9: 37L AT | 10-12: 37L AT¹` (¹ 50L AT si 1941).

### G6 Standard AFV (5.71), colonne 1939
`2: Pz IIIF | 3: PSW 231/6R | 4: Pz IVA [1-3], Pz IIID [4-6] | 5: Pz IVC [1-3], Pz 35t [4-6] | 6: Pz IIA | 7: Pz IB | 8: PSW 222 [1-4], Kfz 4 [5-6] | 9: Pz 38(t)A | 10: PSW 222 [1-4], Kfz 4 [5-6] | 11: PSW 231/8R [1-3], PSW 221 [4-6] | 12: SdKfz 10/4 [1-4], PSW 231/6R [5-6]`
⚠ Les lignes 9 et 10 sont abîmées sur le scan (page 9). Pierre doit les vérifier sur l'original.

### G6b Recon Vehicle, colonne 1939-40
`2: PSW 231/8R | 3: Pz IIA | 4: Pz IB | 5: PSW 231/6R | 6: PSW 231/8R | 7: PSW 222 | 8: PSW 221 | 9: Kfz 13 | 10: PSW 222 | 11: SPW 251/10¹ | 12: PSW 221` (¹ Kfz 13 si 1939)

### G7 Transport (1939-45)
`2: SPW 251/1³ | 3: SPW 251/1¹·³ | 4: Captured² | 5: Buessing-NAG | 6-7: Opel Blitz | 8: SdKfz 7 | 9: SdKfz 11 | ≥10: Wagon` (¹ Opel Blitz si 1939-41 ; ² reroll sur la table x7 adverse ; ³ un SPW 251/10 par six 251/1).

### G7a Escort Vehicle, colonne 1939-41
`2: Pz 35t | 3: Pz IB | 4: Pz IB | 5: PSW 221 | 6: PSW 222 | 7: Kfz 4 | 8: Kfz 13¹ | 9: Kfz 1 (-/-/3) | 10: SdKfz 10/4 | 11: ? | 12: SdKfz 6/2` (ligne 11 illisible, à vérifier)

### A2 ENEMY Action Tables (6.2)
- **A2a Advance** : Doubles → Panic¹ ; 2-7 → Move² ; 8-10 → Fire³ ; 11 → Entrench⁵
- **A2b Hold** : Doubles → Panic¹ ; 2-4 → Move² ; 5-9 → Fire⁴ ; 10-11 → Entrench⁶

Notes :
1. Panique sur un double : Elite si DR ≥ 10, 1st Line si DR ≥ 6, 2nd Line/Partisan si DR ≥ 4, Conscript/Green sur tous les doubles (6.21-.213).
2. Un véhicule armé Immobile tire s'il a une cible, sinon rien.
3. Move si pas de cible (6.23).
4. Sans cible : un véhicule armé non Immobile bouge ; une MMC d'infanterie tente de s'Entrench si elle est dans une Location éligible et pas déjà retranchée ; sinon rien.
5. Un véhicule armé non Immobile bouge ; une MMC avec cible tire si déjà retranchée, bouge si la Location ne permet pas de s'Entrench ou s'il n'y a pas de cible.
6. Un véhicule armé non Immobile tire ; une MMC avec cible tire si déjà retranchée ou si la Location ne permet pas de s'Entrench ; elle bouge s'il n'y a pas de cible.

### A6 Random Number Tables (dr → nombre)
`a: ≤1→4, 2-3→3, ≥4→2 | b: ≤3→3, 4-5→2, ≥6→1 | c: ≤2→3, 3-4→2, ≥5→1 | d: ≤1→3, 2-3→2, ≥4→1 | e: ≤3→2, ≥4→1 | f: ≤1→3, 2-5→2, ≥6→1 | g: ≤2→2, ≥3→1 | h: ≤2→0, 3-5→1, ≥6→2`

---

## 3. Tables « de priorité » (A3a, A3b-f, A4a-c, A11, G9) : méthode
Ce sont des listes ordonnées de critères. Exemple, A3a DR 6 : « tout le FP sur la cible au TEM le plus faible à portée (longue) du FP inhérent ; puis la plus proche ; puis la Location avec le plus de Known Targets ; plus de SMC ; plus d'armes ; plus de cibles en Good Order ».
**Ne pas les coder en if/else.** Il faut un vocabulaire fermé de critères et un tri lexicographique :
```js
// sasl/tables/A3a.json, une entrée par DR
{"6": {"fp":"all", "filter":["inLongRangeInherentFP"],
       "order":["leastTEM","closest","mostKnownTargetsInLocation","mostTargetSMC","mostWeapons","mostGoodOrderTargets"]}}
```
- Chaque critère est une fonction pure `(firer, target, state) → nombre`, implémentée une seule fois dans `sasl/criteria.js` (leastTEM, closest, mostTargets, mostSW, inVPO, known, concealed…).
- Un critère manquant fait échouer le test ; on ne l'approxime jamais.
- Claude Code transcrit A3a-f, A4a-c, A11 et G9 depuis le PDF texte. Il vérifie ensuite **chaque ligne** contre l'image de la page (OCR : pages 4 du PDF Tables et 10 du PDF Nationality) et note les doutes dans un fichier `DOUTES.md` pour Pierre.

---

## 4. Moteur : boucle d'un tour (niveau 2)
Fichiers : `sasl/engine.js`, `sasl/criteria.js`, `sasl/tables/*.json`, `sasl/vasl_activation_ranges.js`, `sasl/panel.js`.
1. **Début de tour** : DR de vent = DR de RE (S2.2). Si le DR est **égal à l'un des deux RE Numbers** du camp, et si au moins une unité ENEMY a déjà été activée, jet sur G9 (ENEMY) ou sur la table FRIENDLY.
2. **Pendant chaque phase FRIENDLY** : à chaque mouvement d'un pion, `activationCheck()` (port de SASLActivationChecker + conditions G1 avec le DRM IFT final calculé par le moteur LOS/IFT existant). Si les conditions sont remplies : dr `ENEMY AC`, puis `ENEMY Other` DR sur A1, puis G2, G3, G4… On remplace le S? par les pions générés (`addPieceFromDB` avec les gpid VASL), et on applique le tir obligatoire (S5.3) ou le tir défensif (S5.5).
3. **Phases ENEMY** : pour chaque unité activée, l'ordre de détermination (S6.1) donne les actions automatiques (S6.3), puis un DR `ENEMY Action` sur A2a/A2b. Ensuite :
   - Fire → choix de la cible via A3, puis `ENEMY IFT` ;
   - Move → A4a/b (infanterie) ou A4c (véhicule) avec le décompte MF/MP existant ;
   - Entrench → règle B27.11.
4. **S? en Advance** : 6 MF le long du hex grain vers le bord opposé (S3.321) ; APh sur la rosace A4b (dr).
5. **RPh, Rout, APh, CCPh** : S7, S10, S11, avec les catégories de dés `ENEMY Rally` / `ENEMY CC`.
6. **Fin de mission** : S12.7 et conditions de la mission.

Toutes les décisions sont écrites dans le chat avec la référence de règle, par exemple « S? K5 → A1 DR 4 : S, L, SW → 4-6-7, 8-1, LMG ».
Le panneau permet de passer en pas à pas (« Suivant ») : c'est indispensable pour déboguer et pour la vidéo.

## 5. Dépendances VASLweb (bloquantes pour le niveau 2)
- LOS complète, avec portée et DRM IFT final entre deux Locations (fumée, dépressions, hillocks encore manquants : documenter les cas non gérés plutôt que de deviner).
- `addPieceFromDB` / `removePieceFromDB` avec les gpid VASL (Suspect 15584, pions allemands et polonais).
- Le décompte MF/MP existant, pour les mouvements ENEMY.
- Les régions `FrNat` / `AlNat1` / `AlNat2` de la carte VASL pour les nationalités, à vérifier dans le board/extension SASL.

## 6. Ordre de livraison
1. Port de `SASLActivationChecker` + flare sur les S? concernés (sans génération). Test : poser un S? allemand et un squad polonais à 5 hexes → RangeBracket 4.
2. Génération A1 + G2/G3/G4 au remplacement d'un S?, avec les dés `ENEMY AC` / `ENEMY Other` dans le chat.
3. A2 + A3a (tir infanterie) → une unité allemande tire seule.
4. A4a/b (mouvement infanterie) + S? Advance (rosace A4b).
5. RE (G9 + table FRIENDLY polonaise L9) + Rally / Rout / CC.
6. Mission 1 jouable de bout en bout en 1939.
Pour chaque étape : `node --check` et des tests à DR forcés, avec le résultat attendu tiré des tables ci-dessus.

## Points à confirmer par Pierre
- Sens des camps (IA allemande, joueur polonais) : confirmé ?
- G6 lignes 9-10 et G7a ligne 11 : à relire sur le livret.
- Code nationalité VASL de la Pologne (« po » ?) et présence d'une extension SASL (`isSaslExtensionPresent`) : à vérifier dans le source avant l'étape 1.
