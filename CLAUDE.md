# z-survival-cinematiques

Cinématiques du jeu Z-Survival (dépôt `Nowyyy/Z-Survival`), développées à part avec une **copie figée** du moteur du jeu.
Français seul, mobile d'abord, sans dépendance d'exécution. Avant de modifier la page, lis `Docs/ref/cinematique.md`.

## Commandes
- `npm ci` · `npm run lint` · `npm test` (Vitest) · `npm run test:e2e` (Playwright)
- `npm run serve` : <http://localhost:4173/cinematique.html>
- Playwright : Chromium préinstallé, jamais `playwright install`.

## Copie figée du jeu
- Les fichiers listés dans `jeu-source.json` viennent de Z-Survival : **jamais modifiés ici**. Leurs empreintes sont vérifiées par `tests/unit/copie-jeu.test.js`.
- Mise à jour seulement à la demande du propriétaire : `node scripts/copie-jeu.mjs <chemin de Z-Survival> [commit] [--ajouter a,b]`.
- Un besoin dans un fichier du jeu (`modeleAvion`, poses, personnages…) se règle dans Z-Survival, puis par une nouvelle copie ; sinon par du code propre aux cinématiques.

## Fichiers propres aux cinématiques
`cinematique.html`, `planche-visages.html`, `index.html`, `css/cinematique.css`, `css/cinematique-jetons.css`, `js/cinematique-page/`, `js/core/cinematique/`, `data/cinematique/`, `data/i18n/cinematique.json`, `tests/`, `scripts/`, `Docs/`.

## Règles
- **Logique pure** : `js/core/cinematique/` sans Three.js, DOM, horloge, réseau, stockage ni Math.random ; le temps en paramètre, le hasard par `rng.js`. Même t → même état.
- **Textes** : dans `data/i18n/cinematique.json`, jamais en dur. **Couleurs** : jetons de `css/cinematique-jetons.css` (ou ceux de la copie de `css/tokens.css`), jamais en dur.
- **Accessibilité** : cibles de 44 px, contraste 4,5:1, focus visible, `prefers-reduced-motion` (coupes franches, aucune secousse), axe sans violation.
- **Effet de film** : ni `filter`, ni `mix-blend-mode`, ni `backdrop-filter`, ni post-traitement 3D ; pas de VHS ni de « REC » avant la bascule vers le jeu.
- **Sons** : aucun son avant le premier geste ; recettes de la copie de `data/game/sounds.json` et du menu, marquées provisoires.
- **Contenu** : aucun symbole ni insigne (étoile américaine et numéro inventé permis) ; sang selon `blood.js`, jamais de démembrement ; tout contenu provisoire est marqué comme tel.
- **Budgets** : 400 appels et 60 000 triangles dans la vue ; personnages du jeu (riche 2 600 triangles).
- **Page** : `noindex`, chemins relatifs, aucune ressource externe ; entrées par `event.code`.
- **Retour dans le jeu** : le lot 14d (déclenchement au premier « JOUER », menu Cinématiques) se fait dans Z-Survival. Décisions consignées dans la fiche (§8, §11).

## Git
- Une branche par lot (`lot-14b`…), un commit par partie : « Lot N-X — titre ».
- Pull Request vers `main`, fusion seulement à la demande du propriétaire.
- Jamais de force-push.
