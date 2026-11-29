# Lot 14c — Sons de la cinématique (branche `lot-14c`, partie de `lot-14b`)

- **Base** : `lot-14b` `5fe252b` (fait à la suite du lot 14b, à la demande du propriétaire : « fais tous les prochains lots »).
- **Commits** : A (relevé et plan, fiche §14.1-14.2) ; B (sons et bilan, fiche §14.3).
- **Copie figée** : inchangée ; les recettes sont des données propres (`data/cinematique/sons.json`) rendues par `js/core/synth.js` de la copie.

## Livré
- 8 sons propres : moteur (boucle), montée du moteur, piqué, crash, acouphène, échos des tirs, lutte, musique (boucle) ; tous provisoires.
- Sons longs dans la timeline (`duree`, `fondu`), repris à leur place à la lecture ou après un déplacement de la tête de lecture (`sonsActifsA`, pur).
- Les sons provisoires du lot 14a (vent pour le moteur, sons du menu pour le crash) sont remplacés.

## Vérifications
- `npm run lint`, `npm test` (Vitest, dont `sons.test.js`), `npm run test:e2e` (Playwright : aucun son avant le geste, moteur repris après « Lecture »).

## À faire par le propriétaire
- Écouter (recettes écrites sans écoute) : timbres, niveaux, place de la musique ; dire ce qui doit changer.

## Suite
- Lot 14d (dans Z-Survival) : déclenchement au premier « JOUER », menu Cinématiques, bascule vers le jeu.
- Lot 14e : mode capture et version YouTube (ce dépôt).
