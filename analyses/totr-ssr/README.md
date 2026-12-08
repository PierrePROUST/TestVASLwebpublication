# SSR de module (TotR) appelées par une fiche — analyse, sans code

Cas d'étude : **ASL 300 « Nor Will Deep Hell Receive Them »** (boards 70 et
71), qui renvoie aux **Twilight of the Reich (TotR) Scenario Special Rules**
(feuille « Revised June 2026 »).

> **Mis en œuvre** : `js/ob-decombres.js` (procédure), `js/ob-ssr.js`
> (lecture), fenêtre « Rubble Generation Check » de `js/ob-panneau.js`,
> essais `outils/test-decombres.js`. Le défaut du §2 (SSR 2 ignorée) est
> corrigé.

## 1. Comment la fiche appelle les SSR TotR

La fiche ne recopie pas les règles : elle y renvoie, de trois façons.

| Forme sur la fiche | Exemple (ASL 300) | Portée |
|---|---|---|
| Renvoi global | SSR 1 « **See TotR SSR.** » | Toute la feuille TotR s'applique (« all apply in scenarios in which they are invoked ») |
| Renvoi précis dans une SSR | SSR 2 « make a Rubble Generation Check (**SSR TotR4.3**) for all multi-hex buildings on board 71 » | Une procédure, avec sa cible donnée par la fiche |
| Renvoi dans l'OB | « German WFP Table (**SSR TotR3**; Purchase Point cost in RED) », pions « WFP Points » 11 / 13 | Achats d'armes et fortifications |

Le texte des règles TotR **n'est pas sur la fiche** : l'application ne peut
pas le lire dans le PDF du scénario. Il faut une **base de référence** des
SSR de module (TotR d'abord, d'autres ensuite : RB, KGP, FB…), comme
`js/donnees/ob-reference.js` l'est pour les pions — avec seulement les
paramètres utiles (seuils, DRM), pas le texte sous droits.

## 2. Ce que fait l'application aujourd'hui sur ce scénario

Essai de `obSsr.analyser` (js/ob-ssr.js) sur les SSR de la fiche :

| SSR | Lu | Commentaire |
|---|---|---|
| 1 | Mois = March ; Roads = All Dirt ; overlays O5 70F8-G9, X25 70F10-G10, Wd12 70J8-K8 | Correct. « See TotR SSR » est ignoré |
| 2 | **rien, et pas « à vérifier »** | Défaut : « rubble » et « buildings » en font une SSR de terrain, mais « setup » (`set ?up` de `RE_SANS_CARTE`) la classe « sans effet sur la carte ». Elle disparaît sans un mot |
| 3, 4 | rien | Normal (Fortified Building Locations, foxholes : pas l'image de la carte) |

Premier correctif, indépendant du reste : une SSR qui cite « rubble
generation » ou « SSR TotR » ne doit jamais tomber dans `RE_SANS_CARTE`.

## 3. Les SSR TotR, triées par ce qu'elles demandent à l'application

| SSR TotR | Objet | Effet pour « Depuis un PDF… » |
|---|---|---|
| 1.1 | Fortified Building Locations non échangeables contre tunnels ; Graveyard = Concealment Terrain ; Kindling NA | Rappel seulement |
| 1.2, 1.3 | Pas de Human Wave ; équipages de véhicules | Rappel seulement |
| 2.1 – 2.4 | Mise en place de jour : dissimulation en Entrenched/Concealment Terrain, HIP d'une squad-equivalent, SW et SMC hors carte | Rappel ; touche `js/dissimulation.js`, pas la carte |
| 3 | Achats WFP (table de la fiche, coûts, max 3 / 4 LMG / 1 SAN) | Concerne l'étape 3 (OB) : les pions « WFP Points » sont aujourd'hui non traités. Chantier séparé |
| 4.1, 4.2 | Rubble : règles B24 en vigueur ; Rubble Location = bâtiment pour Rout, Rally, Ambush, Street Fighting et VC | Rappel (règles de jeu) |
| **4.3** | **Rubble Generation Check** | **Seule SSR TotR qui change la carte avant la mise en place : c'est elle à ajouter** |

## 4. La règle TotR4.3, décomposée

**a. Contrôle de génération** — pour **chaque hexagone** du ou des bâtiments
visés, un DR :

- DR final = 2d6, **+1 si le bâtiment est en bois** ;
- **≤ 8 : rien** ; **≥ 9 : hexagone en décombres** (B24.1), du rez-de-chaussée
  vers le haut (une cave, s'il y en a, reste) ;
- jets affichés à côté de chaque bâtiment : « décombres sur DR ≥ 9 » (≥ 8
  en bois) et, s'il a des étages, le dr coloré de la chute (1 niveau :
  4-5 Debris, 6 Rubble ; 2 niveaux : 3-4 Debris, ≥ 5 Rubble).

**b. Chute de décombres** — dès qu'un hexagone **à étage(s)** passe en
décombres (par ce contrôle ou autrement, B24.12), un DR « Falling Rubble »
immédiat, dé coloré + dé blanc :

- dr coloré final = dé coloré **+1 par niveau non-Rooftop au-dessus du rez-de-chaussée** ;
- **≤ 4 : rien** ; **5-6 : Falling Debris** (B37.5) : un pion **Debris** dans
  **tous** les hexagones adjacents de route et de verger (Debris-WCB sur un
  hexagone Wide City Boulevard désigné par SSR) ;
- **≥ 7 : Falling Rubble** (B24.12) : le **dé blanc** donne la direction ;
  d'après l'exemple de la feuille (E7 → D6 sur un 6, D6 → D5 sur un 1) :
  1 = nord, puis sens horaire (2 NE, 3 SE, 4 S, 5 SO, 6 NO) ;
- le décombre tombé dans un **bâtiment** le met en décombres, ce qui relance
  un DR de chute pour cet hexagone s'il a des étages (**réaction en
  chaîne**) ; tombé sur un Debris, il le **remplace**.

Un bâtiment de plain-pied (sans étage) n'a jamais de DR de chute.

## 5. Application à ASL 300

**Cible** : « all multi-hex buildings on board 71 ». Donc : chaque bâtiment
de **≥ 2 hexagones** du board 71 ; les bâtiments d'un seul hexagone et tout
le board 70 sont exclus.

**Moment** (fiche, VC et TotR3 réunis) :

1. boards, overlays (O5, X25, Wd12 sur le 70), terrain SSR (routes en terre, mars) ;
2. **Rubble Generation Check sur le board 71** (SSR 2, « prior to setup ») ;
3. l'Allié note en secret sa condition de victoire (VC : « after the Rubble
   Generation Check but prior to all setup ») ;
4. achats WFP (TotR3 : « prior to all setup but after all terrain alterations ») ;
5. mise en place allemande.

Le contrôle tombe donc **exactement à la fin de l'étape 2** de « Depuis un
PDF… » (carte de la fiche validée), avant l'étape 3 (OB).

**Points à trancher par le joueur** (l'application propose, ne décide pas) :

- *« multi-hex building »* : un bâtiment = hexagones de bâtiment reliés par
  le dessin du bâtiment qui traverse leur côté commun. Rowhouses (une
  rangée reste un seul bâtiment multi-hexagones), usines (Factory : oui),
  marketplace (pas un bâtiment) : la liste proposée doit pouvoir se corriger ;
- *bois ou pierre* : d'après le terrain du board (Wooden / Stone Building),
  après les SSR de construction éventuelles ;
- *hors jeu* : seules les hexrangées A-P sont jouables ; un bâtiment ou une
  chute hors de cette zone est sans intérêt — proposer de ne tirer que les
  hexagones jouables, signalé comme tel ;
- *qui lance* : la SSR ne le dit pas ; en partie réseau, **un seul** lancer,
  visible des deux joueurs dans le journal.

## 6. Comment l'ajouter à « Depuis un PDF… »

**Lecture (js/ob-ssr.js).**

- Reconnaître les renvois : « See TotR SSR » → module `TotR` actif pour
  toute la fiche ; « SSR TotR4.3 » → procédure précise. Afficher dans la
  carte de la fiche une ligne « SSR TotR en vigueur » avec le rappel du
  §3 (ce qui ne touche pas la carte).
- Nouvel effet, à côté des `opt` / `regle` / `overlay` :
  `{rubbleCheck: {module: 'TotR', portee, board, hexes}, ssr}` avec
  `portee` parmi « multi-hex buildings on board N » (ASL 300),
  « building 16aE5 » (exemple de la feuille), « all buildings on board N »,
  liste d'hexagones. Une portée non comprise reste un effet « à vérifier »
  avec son texte.

**Données (nouveau, à côté de js/donnees/).** Paramètres de TotR4.3 : seuil 9,
DRM +1 bois ; chute ≤ 4 / 5-6 / ≥ 7, +1 par niveau ; directions du dé blanc.
Une entrée par module : d'autres SSR de module (et d'autres versions de la
feuille, « Revised June 2026 ») s'ajoutent sans toucher au code.

**Hexagones visés.** Après « Valider » (boards et overlays posés, car un
overlay peut créer ou effacer un bâtiment), les données LOS de la carte
(js/los-moteur.js : `isBuilding`, hauteur, Wooden/Stone, Rooftop exclu)
donnent pour chaque hexagone : bâtiment ou non, matériau, nombre de niveaux
au-dessus du sol. Regrouper les hexagones voisins dont le côté commun est
traversé par le bâtiment donne les bâtiments ; garder ceux de ≥ 2 hexagones
du board 71.

**Nouvelle section de la fenêtre « Carte de la fiche à valider »** :
« 6. Rubble Generation Check (SSR 2 → TotR4.3) ».

1. Liste des bâtiments proposés (hexagones, bois/pierre, niveaux),
   surlignés sur la miniature ; chaque bâtiment se décoche, un hexagone
   s'ajoute à la main.
2. Bouton « Lancer les DR » : un DR par hexagone avec les dés de
   l'application (js/des-utilisateurs.js, catégorie « Rubble »), écrit dans
   le journal comme tout DR — en réseau, l'autre joueur voit les mêmes
   résultats. Variante « Saisir les résultats » pour des dés lancés ailleurs.
3. Chaînage automatique des DR de chute (dé coloré, dé blanc), y compris
   la réaction en chaîne ; chaque étape est montrée comme dans l'exemple de
   la feuille (« E7 : 9 → décombres ; chute 5+2 = 7 → vers D6 (blanc 6) »).
4. Résultat : pions proposés (§7) — Stone Rubble 4134 ou Wood Rubble 4133 selon le bâtiment,
   Debris 15594 (Debris-WCB si une SSR désigne des boulevards) — posés après
   confirmation, comme les overlays, puis la miniature se redessine. Le
   moteur LOS et les coûts de mouvement (js/mf.js, ETO:Rubble, ETO:Debris)
   tiennent déjà compte de ces pions.
5. Rappel affiché ensuite : « l'Allié note maintenant sa condition de
   victoire en secret », puis achats WFP.

**Ce qui reste hors de ce chantier** : achats WFP (TotR3) dans le panneau
OB ; rappels de mise en place TotR2 dans la dissimulation ; règles de jeu
TotR1 et 4.2 (simple rappel).

## 7. Pions VASL à poser

Relevés dans une partie de référence (`Nouvelle_partie_20261208-1109.vsav`,
VASL 6.7.5-beta2) où le joueur les a posés à la main :

| Résultat | Pion VASL | gpid | État à poser |
|---|---|---|---|
| Hexagone de **bâtiment en pierre** en décombres | « Stone Rubble » | **4134** | couche « Type » = 1 (image `RubbleStone`) |
| Hexagone de **bâtiment en bois** en décombres | « Wood Rubble » | **4133** | couche « Type » = 2 (image `RubbleWood`) |
| Falling Debris (route, verger adjacents) | « Debris » | **15594** | couche Debris = 1 (`Debris.png`) ; marqueur de niveau = 3 (« Lv 0 », `pOGL0`) |

Les deux décombres sont le **même pion VASL** (une couche « Type » à deux
images) rangé deux fois dans la palette ; le matériau vient du **bâtiment
d'origine** de l'hexagone (B24.1). Pour une chute de décombres dans un
hexagone qui n'est pas un bâtiment, le matériau suit celui du bâtiment
d'où ils tombent (confirmé). Tous trois portent les traits
`Overlay`, `DBCounterType` et `immob` des pions de terrain : ils se posent
comme les pions de l'OB du scénario (`_obSlot(gpid)` de js/ob-panneau.js
retrouve déjà un pion de la palette par son gpid), au centre de
l'hexagone, sous les unités.

Un Debris tombé est **remplacé** par un Rubble si des décombres tombent
ensuite dans le même hexagone (exemple de la feuille, D5).

## 8. Décisions confirmées, points ouverts

Confirmé :

- **dé blanc** : 1 = nord **de la carte affichée**, puis sens horaire
  (2 NE, 3 SE, 4 S, 5 SO, 6 NO), board retourné compris ;
- **décombres tombés hors d'un bâtiment** : matériau du bâtiment d'où ils
  tombent (Stone Rubble ou Wood Rubble) ;
- **boulevards (WCB)** : un Debris normal est posé (pas de pion Debris-WCB).

Encore ouvert :

- le repérage des bâtiments sur le vrai board 71 (données LOS de VASL) et
  la pose des pions : à éprouver dans l'application, sur ASL 300 ;
- une chute de décombres vers un hexagone hors jeu ou hors carte : sans
  effet (hors de la carte LOS).
