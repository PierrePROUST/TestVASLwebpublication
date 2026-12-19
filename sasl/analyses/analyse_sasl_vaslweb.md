# Analyse : intégrer Solitaire ASL (SASL) dans VASLweb

Source : les règles SASL (Chapitre S, Tables, Missions, Nationality Generation Table). Elles sont dans « SASL complet texte.pdf », avec un texte OCR à relire par endroits.
Répartition du travail : Claude analyse, Claude Code code. Aucun code n'est écrit avant validation par Pierre.

## 1. Ce que fait SASL (en bref)
- L'ENEMY est piloté par le système. Ses unités sont d'abord des « Suspect? » (S?) non révélés. Un S? est révélé (Activation, S5) par la LOS ou la proximité d'unités FRIENDLY, puis on le « génère » (S5.7) en le tirant sur la table de nationalité.
- L'Attitude (Hold / Advance, S3.2) dirige les S? : en Advance, ils avancent selon le hex grain, et la rosace de dé A4b fixe la direction.
- Les unités activées agissent selon des tables à priorité fixe : Actions A2a-b, Cibles A3b/A3c. Cela couvre ralliement (S7), tir (S8), mouvement (S9), déroute (S10), APh/CCPh (S11).
- Random Events (S2) : le DR de changement de vent sert aussi de jet de RE. La table A11 s'applique si le résultat atteint les « RE Numbers » de la mission.
- Missions (S12) : chacune a 10 sections (Briefing, Attitude, Tables, Mapboards & Activation, VPO, S? Placement/Entry, Sequence, Mission End…). Les cartes sont générées au hasard (S13 et tables A7/A8/A9). Il n'y a pas de nombre de tours fixe.
- Côté joueur : Command Control (S16) avec le CMD# et l'influence des chefs.

## 2. Architecture proposée (fichiers séparés, comme dans TestVASLweb)
- `sasl/tables/*.json` : toutes les tables saisies comme **données**, avec la page source pour chacune. On y trouve A1 Activation, A2 Actions, A3 Cibles, A4 rosaces, A6 nombres aléatoires, A7 Mission, A8/A9 Terrain, A11 RE et les tables de génération par nationalité. Ce sont des données, pas de la logique : la règle de Pierre (« ne rien dériver, ne rien inventer ») s'applique.
- `sasl/engine.js` : une machine à états par phase (RPh, PFPh, MPh, DFPh, AFPh, RtPh, APh, CCPh). Chaque procédure est une fonction pure (état, DR) → résultat + texte de log : `checkRE`, `activationCheck`, `generateSuspect`, `enemyAction`, `advanceSuspect`…
- `sasl/state` : l'état propre à SASL. Il contient les RE Numbers de chaque camp, l'Attitude, les S? (unité potentielle ou non activée), les CMD# et les VPO.
- `sasl/ui.js` : un panneau déplaçable (Pointer Events + `setPointerCapture`, le modèle canonique) qui affiche la procédure en cours, le jet de dés et le résultat de la table.

## 3. Deux niveaux d'automatisation
1. **Assistant (à faire d'abord)** : VASLweb fait les jets, consulte les tables et indique quoi faire (« S? en K5 : générer → 4-4-7 + LMG ; Action : Fire sur L6 »). Le joueur déplace lui-même les pions. Ce niveau dépend peu du moteur de LOS.
2. **Pilote** : l'ENEMY bouge et tire tout seul. Il faut pour cela la LOS complète (fumée, hillocks, dépressions, ponts : encore à faire), le hex grain, les coûts de mouvement (déjà en cours via le décompte MF/MP) et la création de pions depuis la base (`addPieceFromDB`, encore à faire).

## 4. Compatibilité .vsav / .vlog
- Les jets et les décisions de SASL vont dans le log sous forme de lignes de chat. VASSAL connaît déjà les messages de chat, donc le .vlog reste lisible dans VASL.
- Pour les marqueurs S?, il faut vérifier dans le buildFile de VASL 6.7.3 s'il existe des pions « Suspect » ou SASL (grep « Suspect », « SASL »). S'il n'y en a pas, rien ne doit être inventé dans le .vsav : il faudra une décision de Pierre (fichier séparé `*.sasl.json` à côté de la sauvegarde, ou marqueur « ? » standard + état SASL hors fichier).
- Pas de partie réseau SASL : le jeu est solitaire, donc pas de PeerJS.

## 5. Prérequis déjà prévus dans VASLweb
- Le sélecteur de boards / BoardSwapper → génération aléatoire des cartes de mission (S13).
- La reprise d'OB depuis un PDF / la base vasldb → génération des unités ennemies.
- La LOS avancée → Activation automatique (niveau 2).

## 6. Ordre de travail proposé
1. Saisir et relire les tables en JSON, en commençant par A1, A2, A6, A11 et la nationalité allemande. Relecture humaine obligatoire, car l'OCR du Chapitre S est approximatif.
2. Moteur de procédures + tests unitaires (DR fixés → résultat attendu d'après le livret).
3. Panneau assistant + log en chat.
4. Une mission jouable de bout en bout (Mission 1).
5. Puis seulement l'automatisation (niveau 2).

## Questions à trancher par Pierre
- Commencer par l'assistant (niveau 1) ?
- Où ranger l'état SASL : un fichier séparé, ou dans le .vsav si VASL a des pions prévus ?
- Quelle nationalité ennemie saisir en premier ?
