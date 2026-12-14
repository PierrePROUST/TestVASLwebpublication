# Achat d'infanterie DYO — H1.2 à H1.29 (extrait eASLRB v3.15) + BPV des MMC

## Source des BPV
Les BPV des squads/HS/crews sont dans le **A./G. National Capabilities Chart** (fin du chapitre A, page PDF 109 de l'eASLRB ; colonnes CREW (BPV), CLASS, SQUAD, BPV, HS, BPV). Ils sont aussi imprimés au verso des pions en carton (A1.4), mais **pas dans VASL** (le verso VASL est une image commune par moral brisé, ex. `ge/ges8b.svg`, sans BPV).
Valeurs allemandes recoupées avec les exemples H1.26 / H1.7 (8-3-8 = 16, 4-6-8 = 13, 4-6-7 = 10, 4-3-6 = 5).

### Allemands (Heer)
| Classe | Squad | BPV | HS | BPV |
|---|---|---|---|---|
| E (AE) | 8-3-8 | 17 | 3-3-8 | 6 |
| E | 8-3-8 | 16 | 3-3-8 | 6 |
| E | 4-6-8 | 13 | 2-4-8 | 5 |
| E | 5-4-8 | 13 | 2-3-8 | 5 |
| 1 | 4-6-7 | 10 | 2-4-7 | 4 |
| 2 | 5-3-7 | 9 | 2-3-7 | 3 |
| 2 | 4-4-7 | 7 | 2-3-7 | 3 |
| C | 4-3-6 | 5 | 2-3-6 | 2 |

Crews : 2-2-8 (BPV 8), 1-2-7 (BPV 7).

### Allemands SS (classe « (E) », moral brisé 9)
8-3-8 AE 18 ; 8-3-8 17 ; 6-5-8 15 ; 5-4-8 14 ; 4-6-8 14 ; 4-4-7 8. HS : 3-3-8 7 ; 3-4-8 7 ; 2-3-8 6 ; 2-4-8 6 ; 2-3-7 4.

### Polonais
E 4-5-8 13 (HS 2-4-8 6) ; 1 4-5-7 9 (HS 2-3-7 4). Crew 2-2-8 (8). Conscrits et équipages de véhicules = MMC Allied Minor standard.

### Russes
E AE 6-2-8 13 ; E 6-2-8 12 ; E 4-5-8 11 ; 1 4-4-7 7 ; 1 5-2-7 7 ; C 4-2-6 4 (+ une ligne « (2) 6-2-8 / 13 » à vérifier sur le tableau). HS : 3-2-8 5 ; 2-4-8 5 ; 2-3-7 3 ; 2-2-7 3 ; 2-2-6 1. Crew 2-2-8 (6), 1-2-7 (5).

### Autres (extraction texte du PDF à vérifier sur le tableau)
- Américains : 7-4-7 AE 15 ; 7-4-7 14 ; 6-6-7 14 ; 6-6-6 11 ; 5-4-6 7 ; 5-3-6 6 ; Early (P.A.) 4-4-7 7, 3-3-6 4.
- U.S.M.C. : 7-6-8 17 ; 6-6-8 16 ; 5-5-8 13 (14 version Stealthy †) ; 4-5-8 12.
- Britanniques : 6-4-8 AE 15 ; 6-4-8 14 ; 4-5-8 13 ; 4-5-7 10 ; 4-4-7 7 ; 4-3-6 5.
- Français : 4-5-8 12 ; 4-5-7 8 ; 4-3-7 6.
- Italiens : 4-4-7 8 ; 3-4-7 6 ; 3-4-6 5 ; 3-3-6 3.
- Finlandais : 8-3-8 17 ; 6-4-8 15 ; 5-4-8 14 ; 4-4-7 10 ; 5-3-8 (G) 13 ; 4-3-7 (C) 6.

## Calcul du coût (MPV) — H1.211 / H1.26
MPV ea = BPV × multiplicateurs (dans l'ordre, FRU) + suppléments additifs
- Multiplicateurs : Assault Engineer ×2 (H1.22, élite seulement), Sapper ×1,5 FRU (H1.23, toute classe, pas HS/crew), Commando ×1,5 FRU (H1.24, élite seulement).
- Additifs : portée max PF/PFk inhérente (+1 à +3, C13.3 ; Allemands PF 10/43+), MOL +1 par MMC (H1.25, tout le camp), Skis +2 par MMC élite (H1.202), Camouflage hiver +1 par MMC (H1.203), Parachutes 5/8" +2 par MMC élite (H1.204).
- **Toutes les multiplications avant les additions** (H1.26).
- MPV ligne = MPV ea × nombre.

Exemples : 8-3-8 AE-Sapper = 16×2×1,5 = 48 ; AE-Sapper-Commando + MOL = 16×2×1,5×1,5 + 1 = 73 ; 4-6-8 Sapper + PF = 13×1,5 (FRU 20) + 2 = 22.

## Règles d'achat
- H1.1 ordre : Infanterie → artillerie → véhicules → OBA → fortifications → 2e achat d'infanterie (H1.7).
- H1.11 : max 26 pions par type de squad (ID A-Z).
- H1.2 : squads et crews en nombre libre ; classes mélangeables ; Heroes et leaders **non achetables** (leaders via H1.8 : squads équivalents ÷ LG de A25, reste → un 7-0).
- H1.21 : Roster en 3 sous-sections Élite / Ligne (ligne, green, autres) / Conscrit.
- H1.212 : crews achetées = seulement pour servir des SW ; max 1 HS par type ; crews/HS ne comptent pas en équivalence.
- H1.27 Partisans : pas AE/Sapper ; Commando/MOL possibles ; ELR annoncé 2.
- H1.28 ELR : table par nationalité/date (ex. Allemand 9/44 = 3, Russe = 4). Axis Minors = Allemand − 2 ; Allied Minors non italiens = 3 ; Free French = britannique.
- H1.29 SAN : 2 de base, +10 points par +1 (doublé de nuit).
- H1.7 2e achat : si MPV ≥ 1er achat, au moins la moitié des squads entrent en renfort (DR ≤ n° de tour).
- H1.71-.73 Bonus d'infanterie (camp à ELR annoncé le plus bas) : bonus # = ½ × ⌈MPV infanterie total / 50⌉ × différence d'ELR (table H1.71 ; MPV 0 → 0) ; type ≤ BPV du type le plus nombreux (sinon type supérieur, bonus ÷ 2) ; fraction = HS.
- H1.74 Équivalence : élite ×4/3 (FRD), conscrit ×2/3 (FRU), ligne ×1.
