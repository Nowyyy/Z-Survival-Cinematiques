# Lot 14b — Cinématique du niveau 1 : visages, animations et décor (dépôt Nowyyy/Z-Survival-Cinematiques, branche `lot-14b`)

- **Base** : `origin/main` `294181d` (lot 14a déplacé de Z-Survival) ; branche `lot-14b`.
- **Commits** : A `eed71e2` (relevé et plan), `c2768fb` (copie du sang, plan validé) ; B `655dc05` (planche des visages), `fe04759` (visages du menu retenus) ; C `939c5d5` (cockpit) ; D `72462a6` (au sol) ; E `4557911` (fuite et barricade) ; F (ce bilan).
- **Fiche** : `Docs/ref/cinematique.md` §13 (relevé, plan, Q1 à Q10 validés tels quels) et §13.10 à §13.14 (parties B à F).
- **Copie figée** : complétée à la demande du propriétaire par `js/core/blood.js`, `js/game/blood-fx.js` et `data/game/blood.json`, au même commit `9835cab` (109 fichiers) ; aucun fichier de la copie modifié (`copie-jeu.test.js`). Le script de copie avait un tampon trop petit pour Three.js (corrigé).

## Livré
| Partie | Contenu |
|---|---|
| A | Relevé du rig, des poses, des visages du menu, du feu et de la brume ; plan (§13) ; points Q1 à Q10. |
| B | Squelette étendu `cine-v2` (16 os : mâchoire, yeux humains et de zombie, paupières, sourcils, mains en 3 blocs) construit en mémoire ; poseur d'os ; visages A, B, C ; camarade zombie (recette epoque-C sur un squelette de genre zombie, bandage taché, peau pâle) ; planche `planche-visages.html`. **Choix du propriétaire : A, les visages du menu**, refaits d'après le dessin exact de `avatar.js`. |
| C | Poses et gestes en données (`data/cinematique/poses.json`, évaluation pure `poses.js`) ; timeline étendue (geste, fondu, calques, visage, manche, fumée) ; pilote assis aux commandes (mains au manche par cinématique inverse), camarade blessé ; tête qui tombe, spasme, yeux qui changent ; lutte, manche en avant, piqué avec fumée ; gros plan ou normal selon la taille de la tête. |
| D | Sortie de l'épave, camarade aux membres cassés, lutte au sol et coup de pied, vrai Colt ramassé (plus de changement de personnage), tirs au sol, sang selon `blood.js` (pur, même t → même sang), mort selon `deathFor`. |
| E | Silhouettes qui se redressent dans la brume, vraie course, saut par F4 (ellipse par défaut, variante `?saut=enjambe`), deux planches par geste, mains entre les planches, Colt gardé jusqu'à la fin. |
| F | Couchant qui s'éteint, soleil et nuages, campagne de bocage, voiles de brume verticaux, lumière du feu, extinction en deux feux, ombres figées au plan 12, jetons `--cine-*`, mesures, bilan. |

## Durées
- 76,5 s, inchangées (ellipse) ; 77,1 s avec `?saut=enjambe` (+0,6 s au plan 10). Plan 3 : redressement du camarade à 3,4 s au lieu de 3,8 s (yeux qui changent pendant qu'il relève la tête).

## Mesures (Chromium sans carte graphique, 667 × 375)
- Au pire : 52 appels et 30 911 triangles en Élevé, 57 appels et 26 419 triangles en Moyen (plan 9) ; plafonds 400 et 60 000.
- **À faire par le propriétaire** : images par seconde sur ses téléphones (Moyen visé à 60 i/s ; plan 12 en Élevé, ombres figées pendant la montée).

## Limites restantes (affichées plan par plan dans la page)
- Sons provisoires (lot 14c) : moteur, écho des tirs, éclair et fumée des tirs absents.
- Intérieur du cockpit, manche et manette en blocs gris.
- Poses posées à la main : un genou ou une main peut flotter ou entrer de quelques unités dans le sol ; planches tenues à hauteur fixe ; Colt rangé pendant la barricade sans geste.
- Cadrages refaits pour les personnages assis et la nouvelle mise en place au sol : à juger sur téléphone.
- Fin : version « premier lancement » seulement (VHS, « REC », manche 1, retour au menu : lot 14d dans Z-Survival).

## Vérifications
- `npm run lint`, `npm test` (Vitest : 69 tests, dont `visages`, `poses`, `sol`, `fuite`, `decor`, copie figée, pureté), `npm run test:e2e` (Playwright : page et planche, chaque plan sous les budgets, cockpit, sol, fuite, décor, variante du saut, `?sang=0`, mouvement réduit, axe sans violation, aucune requête externe ni écriture).
- Glissement des pieds ≤ 15 % vérifié pour toutes les marches, courses et reptations (écart réel inférieur à 1 %).

## Suite
- Lot 14c : sons de la cinématique (recettes propres en données, réverbération des tirs, musique).
- Lot 14d (dans Z-Survival) : déclenchement au premier « JOUER », menu Cinématiques, bascule vers le jeu (P6, P7, P9).
- Lot 14e : mode capture et version YouTube.
- Pull Request vers `main` à la demande du propriétaire.
