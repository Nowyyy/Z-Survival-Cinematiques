# Lot 14d — Retour de la cinématique dans le jeu (plan seulement, branche `lot-14d`, partie de `lot-14e`)

- **Base** : `lot-14e` `bd4468a`.
- **Commit** : A (plan d'intégration, sans aucun changement dans Z-Survival).
- **Copie figée** : inchangée.

## Pourquoi rien n'est poussé dans Z-Survival
- **La V0.9 n'est pas publiée.** Le lot 9m reste à écrire (seed l. 258). Sur `dev`, l'entrée d'un lot en v0.10 dans `data/changelog.json` fait afficher « V0.10 » par le menu, sur `dev` puis sur la Recette. C'est pour cela que le lot 9l a retiré le lot 14a de `dev` et que les cinématiques ont été déplacées ici (fiche §12).
- **Le seed n'a pas de ligne « lot 14 »** ni de prompt du lot 14d. Il manque la version cible, la base et les arrêts que fixe chaque prompt de Z-Survival.
- **Règle de Z-Survival** : « Une seule partie par session, puis arrêt. »
- **La copie figée a vieilli.** Entre `9835cab` (copie) et `a30acaf` (`dev`), 5 fichiers copiés ont changé : `css/tokens.css`, `data/game/blood.json`, `js/core/armes/geometrie.js`, `js/core/synth.js` et `js/game/palette.js`. Avant l'intégration, il faut une nouvelle copie (`node scripts/copie-jeu.mjs`, à la demande du propriétaire) et une nouvelle vérification de la cinématique.

## Conditions de départ
1. La V0.9 est publiée (lot 9m) et `dev` prépare la V0.10.
2. Le propriétaire écrit le prompt du lot 14d dans Z-Survival : version `v0.10`, base `dev`, arrêts.
3. La copie figée de ce dépôt est mise à jour au commit de départ, et les tests et la lecture sont verts dans les trois préréglages.

## Points d'entrée relevés dans Z-Survival (`dev` `a30acaf`)
| Besoin | Fichier | Endroit |
|---|---|---|
| Premier « JOUER » | `js/menu/demarrage.js` | `lancerJeu()` l. 154-165 : `import('../game/main.js')` puis `demarrerPartie()` |
| Retour au menu | `js/menu/demarrage.js` | `menuQuitter()` l. 175-193 (sans rechargement, filet par rechargement) |
| Entrée « Cinématiques » | `js/menu/menu.js` | groupe du haut l. 368-382 : après `btCredits`, avant `discordPlace` |
| Écran du menu | `js/core/menu-etat.js` | `ECRANS` l. 85 et `ECRANS_PLEINS` l. 88 ; module par `import()` comme Crédits |
| Mémoire « vue » | `js/core/progression.js` | `CONNUES` l. 37, `defaultProgression` l. 50, `nettoyer` l. 138, `copier` l. 316 ; `save-merge.js` ; code ZS2 |
| Pages publiées | `scripts/build.mjs` | `ENTRIES` : rien à ajouter si le lecteur vit dans `js/` et `data/` |

## Parties proposées pour le prompt du lot 14d (une par session)
- **A — Relevé** dans Z-Survival : vérifier les points ci-dessus et lister les tests à adapter, puis arrêt.
  - Tests connus : `menu.spec.js:136`, `personnage.spec.js:816`, `studio.spec.js:362-368`, `menu.spec.js` l. 61-91 (rien du jeu au menu), journal et publication (fiche §7).
- **B — Import du code propre aux cinématiques**, sans la page technique :
  - `js/core/cinematique/` reste à la même place ;
  - `js/cinematique-page/` devient le lecteur du jeu (`js/game/cinematique/`), sur le renderer du jeu ;
  - aussi `data/cinematique/`, les clés `game.cinematique.*` dans `data/i18n/fr.json` et les jetons `--cine-*` dans `css/tokens.css` ;
  - tests dans une zone `cinematiques` de `tests/selection.json` ;
  - ligne de `CLAUDE.md` : « Cinématiques : développées dans Nowyyy/Z-Survival-Cinematiques (copie figée du moteur) ; retour dans le jeu au lot 14d. »
- **C — Sauvegarde** : champ facultatif `cinematiques: { vues: [] }` dans `zs.save.v2`, avec `v` inchangé.
  - Opération idempotente `cinematique-vue` (union bornée, comme `lues`), fusion entre onglets, code ZS2.
  - Rien n'est écrit si la sauvegarde est verrouillée, en mode essai ou sous `?test=1` sans `store=local` (P7, P9).
- **D — Premier lancement** : au premier « JOUER » (Histoire, monde 1), la cinématique est importée en parallèle du jeu.
  - Elle ne se lance d'elle-même que si elle n'est pas déjà vue et que la sauvegarde est sûre (P6, P9).
  - Plan 12 « premier lancement » : la caméra monte jusqu'à celle du jeu, F4 laisse place à la vraie fenêtre, puis VHS, « REC » et manche 1.
- **E — Menu Cinématiques** : écran plein, liste des cinématiques débloquées (catalogue, `deblocage`) et même lecteur.
  - Retour par le chemin de `menuQuitter`, sans rechargement.
- **F — Mesures et bilan** :
  - plan 12 en Élevé (environ 35 i/s, fiche §11) ;
  - Lighthouse `jeu.html` (45 / 95 / 95), budgets, entrée `lot-14d` (v0.10) du journal et bloc de `noms-versions-et-lots.txt`.

## Questions pour le propriétaire (à trancher dans le prompt)
1. **Passer la cinématique** au premier lancement : bouton visible dès le début, ou après 2 s ? Elle compte alors comme « vue ».
2. **Version YouTube et mode capture** : ils restent dans ce dépôt (proposé) ou entrent aussi dans le jeu ?
3. **Ce dépôt après 14d** : gelé, ou gardé pour les cinématiques suivantes avec une copie du jeu remise à jour à chaque lot ?
4. **Sons provisoires** (`cine-*`, P10) : gardés tels quels en V0.10 ?
