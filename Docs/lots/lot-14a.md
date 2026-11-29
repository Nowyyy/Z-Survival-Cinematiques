# Lot 14a — Cinématique du niveau 1 : animatique (fait dans Z-Survival, branche `lot-14a`, puis déplacé dans Z-Survival-Cinematiques)

- **Base** : `origin/dev` `1d2ffcf` (fusion de `lot-9k`, seed 0.42) ; branche `lot-14a`.
  - Commits : A `2d65c8a` (relevé) ; B `f9a27c3` (animatique), `b8c227d` (correctif du site construit) ; retours 1 `f213fe8` ; retours 2 `0a89283` ; fusion de `dev` dans `lot-14a` (à la demande du propriétaire) ; C (ce bilan).
  - Fusions dans `dev`, à la demande du propriétaire : PR #201, #202, #203, #204.
  - Fiche : `Docs/ref/cinematique.md` (relevé, format, décisions P1 à P13, partie B, retours, mesure).
- **Décisions du propriétaire** (P1 à P13, fiche §8) :
  - P1 : avion intact à 35 unités par mètre sur le plateau de vol, épave exacte du jeu à 22 sur la carte.
  - P2 : camarade `epoque-C`, tenue boue.
  - P3 : verrière allongée.
  - P4 : flammes de la Jeep sur l'épave, puis fumée seule.
  - P5 : fenêtre F4.
  - P6, P7, P9 : premier « JOUER », mémoire dans `zs.save.v2`, pas de lancement automatique quand la sauvegarde est verrouillée, en essai ou sous `?test=1`. Consignés pour le lot 14d.
  - P8 : 80 s, ramenés à 76,5 s par les retours 1.
  - P10 : sons du jeu et du menu, marqués provisoires.
  - P11 : `zs-canal` ; page gardée sur `source` et `dev` au lot 13.
  - P12 : 400 appels et 60 000 triangles.
  - P13 : v0.10.

## Livré
| Pièce | Contenu |
|---|---|
| `js/core/cinematique/timeline.js` (pur) | Catalogue, timeline, évaluation t → état (déterministe), sons, plans, mouvement réduit (coupes franches), piste `epave`. |
| `js/core/cinematique/avion.js` (pur) | P-51 intact à partir de `modeleAvion('p51')`, sans le modifier : 234 triangles à l'extérieur, 318 avec le cockpit. |
| `data/cinematique/` | `index.json` (catalogue) et `niveau-1.json` (12 plans, 76,5 s). |
| `cinematique.html` (page technique, dormante) | Plateau de vol (plans 1 à 4) et vraie carte du jeu (plans 5 à 12) ; commandes, mesure, grain de film, sons après un geste, `window.__zsCine`. |

- **Rien ne change dans le jeu** : empreintes sha256 de `modeleAvion` et des fichiers du décor d'époque vérifiées ; ni `jeu.html` ni le menu ne mentionnent la cinématique.

## Retours et mesure
- **Retours 1** :
  - épave de la carte cachée jusqu'à l'impact (copies sans ses 576 triangles, aucun appel de plus) ;
  - sorties de l'épave au sol, sans vol ni traversée ;
  - saut par la fenêtre en ellipse ;
  - planches raccourcies ;
  - personnages enfoncés dans l'avion.
- **Retours 2** : deux planches par geste de réparation (propre à la cinématique).
- **Renvoyé au lot 14b** : visages 3D, animations nouvelles (bras, lutte, pose assise, s'extirper, enjamber, barricader).
- **Mesure du propriétaire** : Moyen 60 i/s stables ; Élevé 60 i/s, environ 35 i/s au dézoom final. **Décision : temps réel en jeu** (seuil de 30 i/s au Moyen).

## Vérifications
- **Tests** :
  - `tests/unit/cinematique.test.js` : catalogue et timeline, P1 à P12, déterminisme, mouvement réduit, avion, empreintes, dormance, empreinte `?v=` du build, épave, sorties au sol, planches ;
  - `tests/e2e/cinematique.spec.js`, essentiel : 12 plans sous les budgets, temps donné, commandes, épave retirée avant l'impact, axe sans violation, aucune requête externe ni écriture ;
  - textes, zone `cinematiques`, classement ;
- **Mesures de rendu** (Chromium sans carte graphique) : au pire 49 appels et 29 935 triangles en Élevé, 53 appels et 22 747 triangles en Moyen (plan 9).
- **CI** :
  - A et B verts ;
  - site construit : la page refusait son catalogue, corrigé (#202) ;
  - déploiement de `dev` : un échec de GitHub (« artifact metadata »), puis réussite par un lancement manuel demandé par le propriétaire.

## Suite
- **Points ouverts** :
  - le dézoom du plan 12 en Élevé (environ 35 i/s) à surveiller au lot 14d ;
  - la cinématique reste dormante jusqu'au lot 14d (déclenchement au premier « JOUER », menu Cinématiques) ;
  - le mode capture et la version YouTube au lot 14e.
- **Journal de Z-Survival** : aucune entrée. Les cinématiques sont déplacées dans `Nowyyy/Z-Survival-Cinematiques` (une entrée en v0.10 aurait fait afficher « V0.10 » par le menu du jeu). La page, les données, les tests, les jetons et les textes sont retirés de `dev` de Z-Survival.
- **Lignes à ajouter à `CLAUDE.md` de Z-Survival** : « Cinématiques : développées dans Nowyyy/Z-Survival-Cinematiques (copie figée du moteur) ; retour dans le jeu au lot 14d. »
- **Passages du seed à réécrire par le propriétaire** : aucun ne parle encore de cinématique. À ajouter, si le propriétaire le souhaite : le lot 14a (fait, v0.10, page technique) et les lots 14b à 14e.
