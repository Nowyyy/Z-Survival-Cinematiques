# Z-Survival — Cinématiques

Cinématiques du jeu [Z-Survival](https://github.com/Nowyyy/Z-Survival), développées à part : pour l'instant, la **cinématique d'ouverture du niveau 1** (76,5 s, 12 plans), jouée en temps réel avec le moteur du jeu (Three.js 0.186.1). Lot 14b : visages du menu, poses et gestes propres (cockpit, sol, fuite, barricade), camarade zombie, sang selon `blood.js`, ciel, campagne, brume et feu. Lot 14c : sons propres (moteur, piqué, crash, acouphène, échos, lutte, musique). Encore **provisoire** : tous les sons (à écouter), intérieur du cockpit en blocs gris.

## Lancer
- `npm ci` : installe les outils (lint, tests ; aucune dépendance d'exécution).
- `npm run serve`, puis <http://localhost:4173/cinematique.html>.
- Planche des visages (lot 14b) : <http://localhost:4173/planche-visages.html> (pilote, camarade humain et zombie, visages A, B, C, mains, transition des yeux ; `?sang=0` : sans sang). Visage retenu : `data/cinematique/visages-choix.json`.
- Paramètres :
  - `?gfx=faible|moyen|eleve` : préréglage graphique ;
  - `?t=45` : départ à 45 s ;
  - `?test=1` : accès de test `window.__zsCine` ;
  - `?sang=0|reduit|1` : niveau du sang (`blood.js`) ;
  - `?saut=enjambe` : enjambement complet de la fenêtre F4 (sinon l'ellipse du montage) ;
  - `?version=youtube` : fin de la version vidéo (titre) ;
  - `?capture=1&fps=30` : mode capture (`window.__zsCapture`).
- Capture vidéo (lot 14e) : `node scripts/capture.mjs --version youtube --fps 30 --taille 1920x1080`, puis la commande ffmpeg affichée.

## Tests
- `npm run lint` · `npm test` (Vitest) · `npm run test:e2e` (Playwright).
- En local : Chromium préinstallé, jamais `playwright install`. En CI : Chrome du runner.

## Organisation
| Quoi | Où |
|---|---|
| Copie figée du jeu | Les fichiers listés dans `jeu-source.json`, pris au commit indiqué de Z-Survival. **Jamais modifiés ici.** |
| Mettre à jour la copie | `node scripts/copie-jeu.mjs <chemin de Z-Survival> [commit]` (option `--ajouter a,b` pour de nouveaux fichiers). |
| Pages | `cinematique.html`, `planche-visages.html`, `css/cinematique.css`, `js/cinematique-page/` |
| Logique pure | `js/core/cinematique/` (timeline, P-51 intact, visages, personnages, poses et gestes, fumée) |
| Données | `data/cinematique/` (sons propres `sons.json`, catalogue `index.json`, timeline `niveau-1.json`, squelette étendu et prises `poses.json`, visages `visages.json`, personnages `persos.json`, choix `visages-choix.json`) |
| Textes | `data/i18n/cinematique.json` |
| Jetons de couleur | `css/cinematique-jetons.css` |
| Fiche de référence | `Docs/ref/cinematique.md` (relevé, format, décisions, retours, mesure) |
| Bilans | `Docs/lots/lot-14a.md`, `Docs/lots/lot-14b.md`, `Docs/lots/lot-14c.md`, `Docs/lots/lot-14e.md` |

## Publication
Le dépôt est privé : GitHub Pages y demande un abonnement, donc le workflow `pages.yml` est sauté. Une fois le dépôt public :
1. Settings → Pages → Source « GitHub Actions » ;
2. push de `main` ou lancement manuel du workflow « Pages ».

L'adresse sera alors `https://nowyyy.github.io/Z-Survival-Cinematiques/`.
