# Zones d'entrée et placement hors carte — analyse de trois scénarios

Ce document est une analyse : il ne contient pas de code. On y lit comment
deux sauvegardes VASL réelles préparent une zone hors carte pour les renforts,
puis on applique les mêmes techniques à un scénario sans sauvegarde. Les
images sont des simulations : elles assemblent les vrais boards VASL
(`bdFiles/bd00`, `bd02`, `bd08`, `bd20`, `bd68`, `bd79`) avec les
recadrages et les retournements indiqués.

| Scénario | Sources | Technique observée ou proposée |
|---|---|---|
| AP150 *Norwegian Edelweiss* | fiche + `.vsav` (mise en place de l'Axe) | board **00** ajouté sur 3 côtés |
| J227 *Another Frustrating Day* | fiche + `.vsav` (mise en place alliée) | board **00** au sud et à l'est, plus une bande de **79** pour boucher l'angle |
| J036 *The Bridge of Verdalsöra* | fiche seule | 2 propositions : **00** seul, ou **board recadré étendu** + 00 |

Légende commune des images :

- **gris hachuré** : board 00, hors carte ;
- **voile rouge** (30 %, comme la miniature « Carte de la fiche ») : partie
  hors jeu d'un board recadré qu'on a étendu ;
- **aplat de couleur** : hexagones d'entrée (ou de sortie) nommés par la fiche ;
- **même couleur, transparente** : hexagones de transit hors carte, où l'on
  pose les renforts en attendant leur entrée ;
- **bleu** : Allemands, **orange** : Britanniques, **vert** : autres Alliés,
  **violet** : sortie ;
- la **flèche N** donne le nord de la fiche dans la vue VASL.

---

## 1. Ce que disent les sauvegardes

### Format d'un board dans la sauvegarde

```
bd  col  rang  [r]NOM  [x  y  l  h]  VER  version  [OVR …] [SSR …]  [FH true]
```

- `col` et `rang` donnent la case de la grille des boards ;
- `r` signale un board retourné de 180° ;
- `x y l h` est le recadrage, en pixels de l'image **non retournée**
  (1800 × 645). `-1` veut dire « jusqu'au bord ». Le retournement
  s'applique après le recadrage ;
- `FH true` veut dire « Crop to nearest full hex row ».

VASSAL ajoute une marge de 400 px autour de la carte. La position des pions
le confirme : le 2A10 d'AP150 tombe à x = 400 + 197.

Le pas de la grille est de 56,25 px par colonne et 64,5 px par rangée. Les
colonnes paires (A, C…) ont leur rangée 1 à y = 32 ; les impaires ont une
demi-rangée 0 en haut.

### AP150 — le cadre de board 00

![Schéma de la fiche AP150](fiche_AP150_schema.png)

Grille de la sauvegarde (3 × 3) :

| | colonne 0 (sud de la fiche) | colonne 1 | colonne 2 (nord) |
|---|---|---|---|
| rang 0 (ouest) | `00 1603 258 197 387` | `r08 0 0 -1 387` | `00 0 0 141 387` |
| rang 1 | `00 1603 0 197 -1` | `02` | `00 0 0 141 -1` |
| rang 2 (est) | `00 1603 0 197 193` | `00 0 0 -1 193` | `00 0 0 141 193` |

![AP150, carte de la sauvegarde](AP150_sauvegarde.png)

Constats :

1. **Les boards sont couchés.** Sur la fiche, les boards 8 et 2 sont
   verticaux. Dans VASL, ils sont horizontaux, avec le nord de la fiche à
   droite. Les noms d'hexagones suffisent à trouver ce sens : GG est au nord
   (2GG4–2GG7 « north edge »), la rangée 10 à l'est (2K10 « east edge ») et
   le board 8 est retourné (8GG3 au sud).
2. **Une bande de 00 sur chaque bord qui a une entrée, et sur aucun autre.**
   - Au sud, deux groupes allemands entrent au T1 entre 2A9 et 8GG3. La bande
     est la droite du board 00, x = 1603 → 1800. Elle fait 197 px, soit
     3,5 colonnes : DD, EE, FF et la demi-colonne GG, qui complète la
     demi-colonne A du board voisin.
   - Au nord, Björkman (allié) entre au T1 entre 2GG4 et 2GG7. La bande est
     la gauche du 00 : 141 px, soit 2,5 colonnes (½A, B, C).
   - À l'est, des Allemands entrent au T1 entre 2K10 et 2M10, et au T2 entre
     2T10 et 2AA10. La bande est le haut du 00 : 193 px, soit 3 rangées.
   - À l'ouest, aucune entrée, donc aucune bande.
3. **Les coins sont bouchés** par des morceaux de 00 pris aux mêmes x et aux
   mêmes hauteurs que la rangée voisine. Le r08 est recadré à 387 px de haut,
   donc les coins du rang 0 font aussi 387 px. Le y = 258 du coin gauche est
   645 − 387 : on prend le bas du 00 pour que la grille continue sans
   décalage avec la bande du dessous.
4. **Où le joueur a posé les pions :**
   - Le groupe allemand de l'est est empilé dans la bande 00 du bas, juste en
     face de 2K10–2M10 (x 1159 à 1328, première rangée de 00).
   - Quatre marqueurs *Perimeter* encadrent les zones : 2J10 et 2N10 autour
     de K–M, puis 2T10 et 2AA10.
   - Le groupe du sud attend sur les hexagones de bord 8GG1 à 8GG3, à cheval
     sur la jointure, et non au fond de la bande.
   - Les renforts du T2 sont garés dans la marge, au-dessus de la carte
     (y ≈ 330 < 400).
   - Six piles ont un x négatif (−641 à −22). Elles semblent donc en dehors
     de la carte et de sa marge.
5. **Point à vérifier :** le board 8 est recadré à `y 0-387`, soit les
   rangées 0 à 6 seulement. Le schéma de la fiche le montre pourtant entier.
   C'est soit un choix du joueur, soit une erreur de la sauvegarde.

### J227 — bandes de 00 au sud et à l'est

![Schéma de la fiche J227](fiche_J227_schema.png)

Grille de la sauvegarde (2 colonnes × 3 rangs) :

| | colonne 0 | colonne 1 (est) |
|---|---|---|
| rang 0 | `79` (overlays O5, X18) | `79 0 0 84 -1` |
| rang 1 | `r68` | `00 0 0 84 -1` |
| rang 2 (sud) | `r00 0 516 -1 129` | `r00 0 516 84 129` |

![J227, carte de la sauvegarde](J227_sauvegarde.png)

Constats :

1. **La vue VASL est dans le sens de la fiche** (nord en haut, 68 retourné).
   Le rouge du schéma marque ici la partie *jouable* : « only hexes south of
   the river are playable ».
2. **Au sud**, les Britanniques entrent au T2 par un seul hex entre 68A1 et
   68K1. La bande est faite d'un 00 retourné, dont on garde le bas
   (y 516 → 645, soit 2 rangées) : sa rangée 10 vient contre la rangée 0 du
   r68.
3. **À l'est**, les Britanniques entrent au T3 par un seul hex entre 68A2 et
   68A10. La bande est la gauche du 00 : 84 px, soit **1,5 colonne**
   (½A + B). Elle n'offre qu'**un seul hex de transit** en profondeur.
4. **L'angle nord-est est bouché avec les colonnes A–B du board 79**, et non
   avec du 00. Cette bande hors carte montre donc de la rivière et des
   bâtiments, ce qui peut tromper. Le 00 est plus clair.
5. **Où le joueur a posé les pions :**
   - Les renforts du T2 attendent dans la bande sud, sur sa deuxième rangée.
   - Une pile est en face de 68K. Une autre est en face de **68M**, hors de
     l'intervalle A1–K1. C'est sans conséquence tant qu'elle attend, mais une
     zone colorée éviterait l'erreur.
   - Dans cette mise en place alliée, les Allemands sont garés *sur* la
     carte, sur la colonne de bord 68GG (x = 400), faute de zone d'attente à
     l'ouest.

---

## 2. J036 — deux propositions

![Schéma de la fiche J036](fiche_J036_schema.png)

### Lecture du schéma

- Les boards 8 (à l'ouest) et 20 (à l'est) sont verticaux et tête-bêche.
  Les numéros imprimés le montrent : le « 8 » est en bas, le « 20 » en haut.
  Le board 8 a donc A au sud et GG au nord ; le board 20 a A au nord et GG au
  sud.
- « Only hexrows A-P on board 8 and R-GG on board 20 are playable » : on
  garde la moitié **sud** des deux boards. **Le rouge est donc la partie
  jouable**, comme pour J227 et ASL 137.
- Dans VASL, on couche la carte, nord de la fiche à droite :
  - `08` recadré à A–P, sans retournement ;
  - `r20` recadré à R–GG, retourné ;
  - les deux recadrages font 871–872 px de large, et 8A tombe en face de
    20GG.

### Les quatre zones à prévoir

| Zone | Bord dans la fiche | Bord dans VASL | Nature du bord |
|---|---|---|---|
| Royal Engineers, T1, 20X0–20Z0 | est (rangée 0 du 20) | bas | bord de board → **00** |
| Allemands, T2, « north edge, east of the river » | nord | droite | **ligne de recadrage** (8P / 20R) |
| Sortie allemande, « south board edge east of the river » | sud | gauche | bord de board → **00** |
| Mise en place (ouest de la rivière / est, au sud de 8N9–20T0) | sur la carte | — | — |

Le bord nord du T2 n'est pas un bord de board : c'est la ligne de
recadrage. On peut donc soit y coller une bande de 00, soit **étendre le
recadrage**.

### Proposition 1 — recadrage exact + 00 sur trois côtés

```
rang 0 :  00 1603 0 197 -1  |  08 0 0 871 -1    (FH)  |  00 84 0 141 -1
rang 1 :  00 1603 0 197 -1  |  r20 928 0 -1 -1  (FH)  |  00 84 0 141 -1
rang 2 :  00 1603 0 197 193 |  00 0 0 872 193         |  00 84 0 141 193
```

À droite, la bande de 00 commence à **x = 84**, au bord gauche de la colonne
C, et non à 0. Après la colonne P (impaire), la grille attend une colonne
paire : C convient, alors que commencer par ½A décalerait la grille d'une
demi-colonne.

![J036, proposition 1](J036_proposition1.png)

### Proposition 2 — recadrage étendu au nord + 00 au sud et à l'est

```
rang 0 :  00 1603 0 197 -1  |  08 0 0 1040 -1     (A–S, jeu A–P)
rang 1 :  00 1603 0 197 -1  |  r20 759 0 -1 -1    (O–GG, jeu R–GG)
rang 2 :  00 1603 0 197 193 |  00 0 0 1041 193
```

On garde trois colonnes de plus de chaque board : Q, R, S du 8 et Q, P, O du
20. Elles sont voilées de rouge, hors jeu. Les renforts allemands y
attendent, sur le vrai terrain d'où ils arrivent. La grille est continue par
construction.

![J036, proposition 2](J036_proposition2.png)

**Recommandation :** la proposition 2 pour le bord nord, parce qu'une ligne
de recadrage s'étend naturellement, et du 00 pour les bords de board.

À vérifier : les limites « à l'est de la rivière » sont lues à l'œil sur
l'image du board 8. Le bord nord commence vers 8P9 ; la sortie couvre 8A8 à
8A10 et tout 20GG.

---

## 3. Règles qui se dégagent pour générer la zone hors carte

1. **Trouver le côté sans lire les points cardinaux.**
   - Les deux hexagones nommés (« on/between 2K10 and 2M10 », « 20X0—20Z0 »)
     sont toujours sur un bord.
   - On les place sur la carte assemblée ; le côté de la carte le plus proche
     est le côté d'entrée.
   - Les mots *north/south/east/west edge* servent de contrôle, et ce
     contrôle tient compte de l'orientation : dans AP150 et J036, le nord de
     la fiche est à droite dans VASL.
   - Sans hexagones nommés (« enter on Turn 2 along the north edge »), il
     faut le mot cardinal et le sens de la carte.
2. **Choisir la technique selon la nature du bord.**
   - **Bord de board** (colonnes A/GG, rangées 0/10) : on ajoute du **board
     00**.
   - **Ligne de recadrage** : on **étend le recadrage** de *k* colonnes ou
     rangées, et on voile de rouge la partie hors jeu. Ajouter du 00 reste
     possible (proposition 1).
3. **Profondeur.**
   - Les sauvegardes vont de 1,5 colonne (J227, est) à 3,5 colonnes (AP150,
     sud).
   - 2 à 3 hexagones de transit suffisent pour garer une pile par hexagone
     d'entrée et une seconde ligne.
   - Pour un « one hex » (J227), une seule ligne de transit suffit, mais elle
     doit être en face de tout l'intervalle.
4. **Dimensions en pixels.** Toutes les bornes observées respectent les
   règles suivantes :
   - **Bande à gauche** : `00 (1800 − l) 0 l -1` avec l = 56,25 × (k + ½).
     On garde la demi-colonne GG, qui complète le ½A du board voisin.
   - **Bande à droite** contre un bord de board : `00 0 0 l -1` (½A en
     premier).
   - **Bande à droite** contre une ligne de recadrage *FH* : on commence à
     la colonne de même parité que la suivante, à x = 56,25 × j − 28
     (x = 84 pour une colonne paire après P).
   - **Bande en bas** : `00 0 0 L h` avec h = 64,5 × k (193 ≈ 3 rangées).
   - **Bande en haut** : `00 0 (645 − h) L h`, ou un `r00` pris en bas
     (J227).
   - **Coins** : le x et la largeur de la bande verticale, avec le y et la
     hauteur de la rangée voisine. Tout multiple de 64,5 garde la grille
     alignée (258 et 387 dans AP150).
   - **Largeur L** de la bande horizontale : celle de la colonne des boards
     (872 ou 1041 dans J036), en commençant par une colonne de même parité
     que celle du board au-dessus.
5. **Affichage.**
   - Gris hachuré pour le 00, voile rouge pour la partie hors jeu d'un board
     étendu.
   - Hexagones d'entrée colorés par camp et par tour, avec une étiquette
     (« Allemands T2, 2T10–2AA10 ») ; hexagones de transit en transparence
     dans l'alignement.
   - Les marqueurs *Perimeter* d'AP150 font à la main ce que ces couleurs
     feraient d'office.
6. **Compatibilité.**
   - Le 00 est un vrai board VASL, et le recadrage étendu est un recadrage
     ordinaire : la sauvegarde reste lisible par VASL.
   - Un pion posé hors carte garde un nom d'hexagone du 00 (« 00 C3 ») ; il
     faudra l'afficher comme « hors carte ».
   - Les sorties (J036) profitent de la même bande pour garder les unités
     sorties visibles et compter les points de sortie.
7. **Bords sans entrée** : aucune bande (ouest d'AP150). La marge de 400 px
   de VASSAL suffit pour garer le reste (renforts du T2 d'AP150). Il faut
   éviter les positions négatives vues dans AP150, qui sont hors de toute
   zone affichée.

## Limites des simulations

- Les overlays (St3, X18, O5) et les SSR de terrain ne sont pas dessinés.
- Les mises en place sur la carte (« within 2 hexes of… ») sont seulement
  repérées par des cercles.
- Le sens des boards de J036 est déduit du schéma et des noms d'hexagones,
  et non d'une sauvegarde.
