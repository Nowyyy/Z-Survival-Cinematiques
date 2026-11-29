# Cinématique du niveau 1 (lot 14a) — relevé, format, décisions et animatique

> **Déplacée de Z-Survival** (29/11/2026, décision du propriétaire) : les cinématiques se développent dans ce dépôt, `Nowyyy/Z-Survival-Cinematiques`, avec une copie figée du moteur du jeu (`jeu-source.json`, commit `9835cab` de `dev`). Les chemins cités ci-dessous (`js/game/…`, `data/game/…`) sont ceux du jeu ; ceux de la copie sont identiques.
> - Les textes de la page sont dans `data/i18n/cinematique.json`, les jetons de couleur dans `css/cinematique-jetons.css`.
> - Les notes sur `tests/selection.json`, `scripts/build.mjs`, l'empreinte `?v=` et le journal concernent l'ancien emplacement dans Z-Survival.
> - Le retour dans le jeu (déclenchement au premier « JOUER », menu Cinématiques) est le lot 14d, qui se fera dans Z-Survival.
Branche `lot-14a`. Partie A : relevé (§1 à §7) ; décisions du propriétaire (§8) ; partie B : animatique (§9). Lot 14b (visages, animations, décor) : relevé et plan au §13, parties B à F aux §13.10 à §13.14, bilan dans `Docs/lots/lot-14b.md`. Base `origin/dev` `1d2ffcf` (fusion de `lot-9k`, seed 0.42). Le seed ne parle pas encore de cinématique. Toutes les valeurs proposées ici sont **provisoires**.
**Dormante** : aucune entrée dans `jeu.html`, le menu, la sauvegarde ni le décor. On ne l'atteint que par la page technique `cinematique.html` (partie B). Le déclenchement en jeu et le menu Cinématiques appartiennent au lot 14d, qui n'est pas planifié.

## 1. Ce qui se réutilise (chemins exacts)

### Échelles
- **Personnages** : 35 unités par mètre (1,75 m ≈ 61 unités ; `Docs/ref/armes.md` l.6). Les épaules sont à ±11,5 (`characters-v2.json`, `joints`). La tête est une sphère de 4,9 de demi-hauteur.
- **Armes** : 35 × 0,8 = 28 unités par mètre. Le Colt est à ×1,2.
- **P-51** : **22 unités par mètre** (`modeleAvion`, `decor-epoque.js` l.507), choisi pour tenir sous le plafond `PLAFONDS.avion` 63.
- **Conséquence** : l'épave est **1,59 fois plus petite** que les personnages. La verrière fait 14 unités de large (demi-largeur 0,32 m × 22) et ses montants sont à 13,2 au-dessus du fond. Un buste de 23 de large n'y entre pas. Voir le point ouvert P1.

### Personnages (lot 9g, `Docs/ref/personnages-epoque.md`)
- **Recettes** : `data/game/persos-epoque.json`.
- **Construction** : `js/core/persos-variants.js` (`buildEpochVariant` l.199, `resoudreEpoque` l.342), puis `js/game/character-v2.js` (`createV2Kit` l.148, `create(kind, i, {choice, outfit})` l.282). Le chargement à l'exécution passe par `js/game/persos-runtime.js` (`attach`, l.92-121, qui ajoute la lampe coudée au joueur).
- **Pilote = Survivant** : `epoque-A`, emplacement `joueur` (l.3951 du fichier de recettes). Fantassin, casque M1 gris, veste M41, guêtres, tenue `standard`.
- **Niveaux de détail** :

  | Niveau | Base | Triangles | Préréglages | Paramètre |
  |---|---|---|---|---|
  | Riche (`complet`) | variante `riche` | 2 228 | Élevé | `?perso=choix` |
  | Simple | variante `A` | 940 | Faible et Moyen | `?perso=A` |

  Chaque personnage coûte 3 appels, 4 avec la lueur de la lampe.
- **Camarade (troisième soldat, non jouable)** : recettes `joueur` inutilisées, constructibles sans toucher aux données.
  - `epoque-C` (l.4135, manches retroussées, casque penché, trousse) : **proposé**, car l'avant-bras du bandage est découvert.
  - Autres possibilités : `epoque-B` (Marine en HBT), `para-A`, `para-C`.
  - L'atelier construit déjà ces variantes (`js/atelier-personnages/epoque.js:92`).
  - Limite : c'est un squelette de genre « joueur », donc `PLAYER_ANIMS` seulement.
- **Zombies soldats** (camp adverse) :
  - Recettes `epoque-A` et `epoque-B` par type (marcheur, petit, voûté, grand), six tenues chacune.
  - Couleurs feldgrau et steingrau dérivées de jetons, casque M35.
  - Mélange par `melangeEpoque` (l.305).
- **Règles** : aucun insigne ni symbole (le grade se lit au couvre-chef et à l'équipement), motifs géométriques seulement, jamais de démembrement (`personnages-epoque.md` l.20-22).

### Visages et mains
- **Visage** : une sphère de tête, sans yeux, nez ni bouche, sans région de texture propre (bruit de peau seulement).
- **Yeux** : le jeton `--perso-yeux` existe (`css/tokens.css:226`), mais aucune pièce ne s'en sert. Une proposition est désactivée dans `data/game/blood.json` (`priority2` « yeux », `enabled: false` : 2 pièces, 48 triangles, 1 appel).
- **Mains** : une sphère et une boîte de doigts en moufle, sans doigts séparés.
- **Textures** : atlas de 128 px pour le genre joueur (une seule tuile de blessure : aucune tache de sang sur le corps) et de 256 px pour les zombies (4 tuiles).

### Poses (`js/core/pose-v2.js`, données `data/game/poses-v2.json`)
| Genre | Animations | Repère |
|---|---|---|
| Joueur | `repos`, `marche`, `tir`, `touche`, `terre`, `relevage`, `reparation` | l.44 |
| Zombie | `attente`, `marcheLente`, `marche`, `rampe`, `course`, `arracher`, `escalade`, `enjamber`, `attaque`, `touche`, `mortAvant`, `mortArriere`, `effondrement`, `escalier` | l.43 |

- Une animation inconnue du genre retombe sur `repos` (joueur) ou `attente` (zombie) (l.809).
- Glissement des pieds ≤ 15 % (`tests/unit/persos-animations.test.js`).
- Le geste de rechargement est dans `js/core/armes/geste.js`.

### Colt M1911
- **Données** : `data/armes/armes.json:8` (`m1911`, taille 1,2, variante a « Service, phosphaté ») et `data/game/armes-partie.json:8`.
- **Modèle** : `js/core/armes/modeles.js:31-55` (240 triangles, 1 appel).
- **En main** : `setArme` (`character-v2.js:549`) l'attache à l'os `chest`, avec la pose `deux-mains` de `data/armes/poses.json` (l.65). La pose `une-main` existe, mais le jeu ne s'en sert pas.
- **Au sol** : le jeu n'a pas d'arme posée au sol, mais `coucher()` (`js/core/armes/armes.js:240`) via `creerKitArmes(...).mesh('m1911', 'a', 'caisse')` (`js/armes/rendu.js:78`) donne un Colt couché, posé à y = 0 (déjà utilisé dans les caisses d'armes).

### Sang
- Logique : `js/core/blood.js` (`deathFor`, `burst`, `decalsAdd`, `corpsesAdd`). Rendu : `js/game/blood-fx.js` (`hit`, `kill`, `playerHit`).
- Réglages : `data/game/blood.json` (budget 3 appels, 1 200 triangles, 2 cadavres).
- `?sang=0|reduit|1` ; à `0`, `blood-fx` n'est jamais importé.

### Bâtiment, salle de départ et fenêtre retenue
- **Données** : `data/game/maps/rez-de-chaussee/` (`world.json`, `zones.json`, `etage.world.json`, `decor.json` générés par `npm run carte`). `data/game/world.json` est l'ancienne salle du lot 1b.
- **Salle de départ** : zone `depart` (« Salle de départ (grande salle et poche) », ouverte au départ), x 1490-3130, y 1840/1940-2560. Le joueur part de (2815, 2215).
- **Fenêtre retenue : `F4`** (mur nord de la salle de départ, centre 2430, 1940, ouverture 72, allège 16, linteau 44).
  - C'est la fenêtre de la salle de départ la plus proche de l'épave : 789 du centre de l'épave, environ 651 de son emprise.
  - Les autres fenêtres de la salle de départ sont plus loin : F8 899, F6 1 115, F5 1 566.
  - F2 (aile, 305) est plus proche, mais elle est dans une zone fermée au départ.
  - F4 regarde vers l'épave. Elle n'a pas de tache de lune (seules F3, F5, F6 et F8 en ont). Les zombies y arrivent par F4-a (2430, 1490) et F4-b (2430, 1290).
- **Planches** :
  - Logique : `js/core/windows.js` (4 planches, arrachage 2,2 s, réparation 1,8 s, `data/game/windows.json`).
  - Rendu : `js/game/windows-mesh.js` (positions par `js/core/plank-layout.js`, `plankPoses` l.119 ; un maillage par fenêtre, 4 planches, cadre, fond sombre, 4 témoins).
  - Une planche est présente ou absente, sans état intermédiaire visible. Pendant la réparation, le témoin se remplit par seizièmes.

### P-51 : données de `modeleAvion` et épave
- **`modeleAvion(variante)`** (`js/core/decor-epoque.js` l.505, exportée) renvoie `{ modele: { pieces }, echelle: 22 }`.
  - Chaque pièce est `{ id, mat, group, pts, faces }`, en repère avion : x vers l'avant, y vers le haut, z vers la droite, en unités.
  - Toute la géométrie est écrite dans la fonction. Les fichiers JSON ne donnent que les couleurs (`avion`, `acier`, `verre`, régions `etoile` et `olive` de l'atlas) et le placement.
- **Fonctions non exportées** : `modele`, `trianguler` (l.333-368, qui coupe tout sous y = 0 et retire les faces posées au sol), `coupeSol` et `uvFace`.
  - `objet('avion', 'p51', spec)` donne l'épave triangulée et posée, donc coupée au sol : inutilisable en vol.
- **Pièces du P-51** (260 triangles après coupe) :

  | Groupe | Pièces |
  |---|---|
  | fuselage | `fuselage-1` à `3`, `casserole`, `ecope` (en partie sous le sol), `verriere`, `numero` |
  | queue | `fuselage-4`, `stab-g`, `stab-d`, `derive`, `etoile-flanc` |
  | aile | `aile-d` (entière), `moignon-g` (1,3 m), `etoile-aile` |
  | debris | `aile-g` (arrachée, couchée à 52°, t = [−79,2 ; 0 ; −74,8]) |
  | pales | `pale-1a/b` à `pale-4a/b` (hélice tordue, 94 triangles) |

- **Données utiles** (écrites dans la fonction) :
  - Sections du fuselage : `[x, y bas, y haut, demi-largeur]` en mètres, `[[4.4,0.45,1.15,0.36],[3.2,0.2,1.45,0.46],[1.4,0.05,1.55,0.48],[-0.8,0.05,1.5,0.46],[-4.6,0.55,1.15,0.16]]` : ventre au sol, train rentré.
  - Verrière : `[-0.7, 1.0, 1.45, 2.0, 0.32]`. Aile : `[2.0, -0.4, 5.64, 1.0, 0.25]`.
  - Hélice : moyeu à [103,4 ; 17,6 ; 0], pales de 1,7 m, `[angle, plie, coude]` = `[[20,8,70],[110,30,55],[200,12,80],[290,40,40]]`.
  - Marquages : étoile sur l'aile droite et le flanc droit, numéro inventé « 42-7 » sur le flanc gauche.
- **Emplacement** (`data/game/maps/rez-de-chaussee/decor-epoque.json` l.6) : `avion` en (1690, 1665), **cap 165°** (0 = est, 90 = sud). Il remplace l'hélicoptère, dans l'angle du L (coin intérieur 1490, 1840).
  - Cratère rx 170 × ry 120, traînée 380 × 60, fumée oui. Variante `p51` (`data/game/decor-epoque-choix.json`).
  - La traînée part vers l'arrière (est-nord-est, cicatrices jusqu'à x ≈ 2180, y ≈ 1520-1600) : **l'avion a glissé vers l'ouest le long du nord de la grande salle, à environ 470 de F4**. Le piqué arrive donc de l'est-nord-est.
- **Rendu en jeu** (`js/game/world.js` l.872-966) :
  - L'avion est fusionné dans le maillage `decor-epoque` (1 appel partagé avec tout le décor d'époque, sans ombre portée).
  - Le cratère (196 triangles) et la traînée (120) passent dans le sol (`js/core/epaves.js` `craterTriangles` l.314, `trailTriangles` l.347).
  - Fumée sans flamme : `createFire` (`js/game/fire.js` l.63, `fumee-avion`, 64 particules, 1 appel), réglée par `feux.fumeeHelico` (0 / 0,5 / 1 selon le préréglage).
  - Le feu à flammes existe pour la Jeep : même module, deux foyers, source de lumière `--game-fire-edge`.
- **Collisions** : `avion-fuselage`, `-aile`, `-queue`, `-debris` (`decor.json`). Fuselage et queue arrêtent les tirs ; aile et débris les laissent passer.
- **Empreintes sha256** pour le test « inchangé » de la partie B :

  | Cible | sha256 |
  |---|---|
  | `js/core/decor-epoque.js` | `b86715109f500ea7b719bde4b0cf1bdd26f8ac6ed723b5c6fa58ceb5f0f57d75` |
  | `data/game/decor-epoque.json` | `32d818c55d6962f29e5160bf4c6308ff9be04ac3673847356410ddd3bfb11381` |
  | `data/game/decor-epoque-choix.json` | `4fff6ddfde7fb9d825c362fcb5e06fb5998e9ff21123a854ff197681fa4f22e6` |
  | `data/game/decor.json` | `c1a8eafe03fbc42b8e6b2ded3164dffb1ca41b716bcf6d65535f3fa5b9e3d440` |
  | `data/game/maps/rez-de-chaussee/decor.json` | `c26ad83d7bf70d7656124766d122b4946506188c7e0fe60fc6069e6ce173c1eb` |
  | `data/game/maps/rez-de-chaussee/decor-epoque.json` | `fa2ba10db18e7d96fe250759151f6d86a1c67bcf14a1f728e40f38eb94301671` |
  | `JSON.stringify(modeleAvion('p51'))` | `c6b71612a8acd862adfdf9920c2bccf231e743f6e9ff3abada62480656837caa` |

### Brume, lumières, lune
- **Brume** :
  - `js/core/fog.js` (masque pur), puis `js/game/mist.js` : plans horizontaux transparents à 14, 46 et 110 de hauteur, bruit qui dérive, 3 appels.
  - S'y ajoute `scene.fog` (`THREE.Fog`, `--game-fog` #3c4655, qui sert aussi de fond).
  - Réglages dans `world.js` l.1183-1211 et `render.json` `fog`.
  - **Limite** : ces plans sont faits pour la vue de dessus. Vus de côté (caméras basses des plans 6 à 10), ce sont des nappes plates. Pour ces plans, il faut donc `scene.fog` réglé par plan (et des voiles verticaux au lot 14b).
- **Lumières** :
  - `world.js` l.594-606 : `AmbientLight` `--game-ambient` 2,3 et une « lune » directionnelle `--game-sun` 3,5, venue de l'ouest-sud-ouest.
  - Ombres 1 024 ; lampes à huile (`lampes.json`, `js/game/lamps.js`, lumières dynamiques de `data/game/lumieres.json` en Élevé).
- **Pas de ciel** : ni dôme, ni lumière d'hémisphère, ni crépuscule (toujours la nuit).
- **Lune** : pas d'objet « lune » en 3D. Le menu dessine la sienne en CSS (`--menu-scene-lune`).

### Sons (`data/game/sounds.json`, 53 recettes ; `js/core/synth.js`, `synth2.js` en worker)
- **Disponibles** :
  - Tir : `tir` (Colt) et `douille`.
  - Voix des zombies : `zombie-gemissement` (et `-petit`, `-voute`, `-grand`), `zombie-grognement`, `zombie-plainte`, `zombie-souffle`, `zombie-attaque`, `zombie-blessure*`, `zombie-mort*`.
  - Joueur : `joueur-blesse`, `joueur-chute`, `joueur-mort`, `joueur-releve`, `joueur-coeur`.
  - Pas : `pas`, `pas-exterieur`, `pas-zombie*`, `zombie-rampe`.
  - Planches : `planche-posee` (réparation), `planche-arrachee`, `planche-craquement`, `zombie-escalade`.
  - Ambiances : `ambiance-feu`, `ambiance-vent`, `ambiance-lointains`, `ambiance-grincements`.
  - Impacts : `impact-*`. Annonce : `vague-annonce` (repère à 3,0 s).
- **Absents** : moteur d'avion, sifflement du piqué, crash, sifflement d'oreilles, musique de jeu.
  - Le menu a `ouv-explosion`, `ouv-souffle` (« coup et sifflement ») et `ouv-tapis` (« moteur et rouleaux ») dans `data/menu/sons.json`, ainsi que la musique séquencée `js/core/musique-menu.js`. Ce sont des candidats provisoires.
- **Lecture hors de `jeu.html`** (modèle `js/sons/main.js`) :
  1. Charger `sounds.json`, `audio.json`, `sound-materials.json` et `zombie-voice.json`.
  2. Créer le lecteur : `createAudio({ config, autoAmbience: false })` (`js/game/audio.js:17`).
  3. Calculer les tampons : `planSounds` et `renderSounds` (`js/game/sound-loader.js`), puis `audio.addSounds`.
  4. Déverrouiller au premier geste : `audio.unlock()` sur `pointerup`, `click`, `touchend` ou `keydown`.
  5. Jouer : `audio.preview(id, variante)`, ou `audio.handle({ events })` pour des sons placés.

### Effet VHS et grain de film
- **VHS** : `#vhs` (`jeu.html` l.102-106, `css/game.css` l.355-410), `js/core/vhs.js` (`vhsFrame`), `js/game/vhs-layer.js`, `data/game/vhs.json`. Coupé dans la cinématique jusqu'à la bascule vers le jeu (lot 14d).
- **Grain léger « film d'époque »** :
  - Même procédé que `.vhs-grain` : genre `grain` de `texgen.js` (l.759), converti une fois en PNG `data:`, couche répétée déplacée par `transform` au pas de 10 par seconde.
  - Ni lignes de balayage, ni bords colorés, ni « REC ».
  - Aucune des propriétés interdites (`filter`, `mix-blend-mode`, `backdrop-filter`, post-traitement 3D).
  - Couleurs : jetons existants `--game-vhs-grain-*`. Coupé ou figé en mouvement réduit.

### Préréglages graphiques
- Données : `data/game/graphics.json`. Résolution : `js/core/graphics.js` (`resolvePreset` l.222). Démarrage : `js/game/graphics-boot.js`. Fiche : `Docs/ref/options-graphiques.md`.
- Différences utiles à la cinématique :

  | Réglage | Faible | Moyen | Élevé |
  |---|---|---|---|
  | Résolution (plafond) | 1 | 1,5 | 2 |
  | Ombres | aucune | 512 | 1 024 |
  | Brume | `scene.fog` seule | voile sans nappes basses | complète |
  | Personnages | simples | simples | riches |
  | Cadavres | 0 | 1 | 2 |
  | Fumée de l'avion | aucune | 0,5 | 1 |

## 2. P-51 intact de la cinématique (plan, sans toucher `modeleAvion`)
- **Principe** : un module pur nouveau (`js/core/cinematique/avion.js`).
  - Il **appelle** `modeleAvion('p51')` et transforme une copie de `modele.pieces`, sans rien écrire dans `decor-epoque.js` ni dans les fichiers du décor.
  - Comme `trianguler` n'est pas exportée, le module la **reprend** sans la coupe au sol : faces `HEXA` en éventails, uv par la même règle que `uvFace`.
  - Un test compare les empreintes ci-dessus avant et après.
- **Repris tels quels** : `fuselage-1` à `4`, `casserole`, `ecope` (entière en vol), `verriere`, `aile-d`, `stab-g`, `stab-d`, `derive`, les deux étoiles, `numero`. Même matière et même atlas (`atlasEpoque`).
- **Retirés** : `moignon-g`, `aile-g` (débris) et les 8 `pale-*` tordues.
- **Ajoutés** :
  - **Aile gauche entière** : miroir en z des points de `aile-d` (identique à `ailePts(-1)`, branche des variantes intactes l.556). 12 triangles.
  - **Hélice droite**, dans un maillage à part qui tourne autour de l'axe x au moyeu [103,4 ; 17,6 ; 0] :
    - quatre pales droites (`plie` 0, `coude` 0, mêmes longueur et largeur), environ 48 triangles ;
    - un **disque de rotation** semi-transparent à haut régime (environ 24 triangles), pour éviter un effet stroboscopique de plus de 3 éclairs par seconde ;
    - coût : 1 à 2 appels.
  - **Siège arrière** (modification de terrain), derrière le siège du pilote, environ 36 triangles. Il demande une **verrière allongée vers l'arrière** (de x −0,7 à environ −1,6 m), propre à la cinématique : point P3.
  - **Intérieur du cockpit**, visible seulement dans les plans 2 à 4, environ 250 triangles en blocs : siège du pilote, tableau de bord, manche, cadre et montants de verrière, cloison.
- **Budget** :

  | Version | Triangles | Appels |
  |---|---|---|
  | Extérieure | ≤ 700 (budget du catalogue, `decor-epoque.js` l.861) | 1 ou 2, plus l'hélice |
  | Avec l'intérieur du cockpit | ≤ 1 500 | ≤ 4 |

  Estimation de l'extérieur : 260 − 12 − 10 + 12 − 94 + 48 + 24 + 36 + 12 (écope) ≈ 276.
- **Du P-51 intact à l'épave du jeu** :
  - L'échange se fait dans le noir du plan 5 (24-28 s), sans morphing.
  - Le module `avion.js` ne sert qu'au vol. À partir du plan 5, la scène pose **l'épave exacte du jeu** : `objet('avion', 'p51', spec)` avec la spec de `decor.json` (1690, 1665, cap 165), le cratère et la traînée de `epaves.js`, et la fumée `createFire` du jeu.
  - Angle du L, cap, aile arrachée, hélice tordue, cratère, traînée et fumée sont donc identiques par construction.
  - En jeu, l'épave **ne brûle pas** (fumée seule) : point P4.

## 3. Ce qui manque pour les lots 14b et 14c
- **Poses et animations** (14b ; dans l'animatique, pose existante la plus proche ou bloc gris « provisoire »). Pose la plus proche aujourd'hui :

  | Plans | Pose manquante | Pose la plus proche |
  |---|---|---|
  | 2 | assis aux commandes, mains au manche | `repos` posé sur le siège |
  | 2-3 | camarade assis, main sur le bandage | `repos` |
  | 3 | tête qui tombe, spasme | `repos` → `touche` |
  | 4 | lutte en cockpit | `touche` ou `attaque` |
  | 6 | s'extirper de l'épave | `relevage` à l'envers |
  | 6 | tomber dans l'herbe | `terre` |
  | 7 | sortie de l'épave aux membres cassés | `enjamber` (zombie) |
  | 7 | saut sur le joueur, lutte au sol, coup de pied | `attaque`, joueur `terre` |
  | 8 | ramper | `rampe` (zombie seulement) |
  | 8 | ramasser le Colt, se retourner, tirer au sol | `terre` + `tir` |
  | 9 | se redresser (silhouettes) | `effondrement` joué à l'envers |
  | 10 | courir (joueur) | `marche` accélérée |
  | 10 | sauter par la fenêtre (joueur) | `enjamber` existe pour les zombies seulement |
  | 11 | barricader de l'intérieur | `reparation` |
  | 11 | mains entre les planches | `arracher` (zombie), vu de l'intérieur |

  Le genre « joueur » ne joue que `PLAYER_ANIMS` : il faut des animations nouvelles, ou un rig du genre zombie pour le camarade.
- **Camarade zombie** :
  - Aucune recette n'habille un **squelette de zombie** en soldat américain.
  - 14b : recette propre à la cinématique (données à part, `data/cinematique/persos.json`, construite par `buildEpochVariant` sans toucher `persos-epoque.json`), avec les pièces américaines de `epoque-C`.
  - Peau pâle : jeton nouveau. Bandage taché : pièce nouvelle. Yeux qui changent : la proposition « yeux » de `blood.json` reprise pour ce seul personnage.
  - 14a : le même personnage de genre joueur reste sur les poses existantes.
- **Gros plans** (plans 2, 3, 6, 8, 11) :
  - Visages lisses, mains en moufle, atlas joueur de 128 px : flou de près.
  - Proposition : une variante « gros plan » par personnage, ≤ 3 000 triangles (yeux, nez, oreilles, doigts en 3 blocs, +≤ 800), atlas de 256 px, au plus 2 dans le plan.
- **Ciel et campagne** (plans 1 et 4) : dôme de ciel du crépuscule (dégradé par sommets, jetons nouveaux `--game-ciel-*`, environ 200 triangles, 1 appel) et campagne sous la brume (sol du jeu étendu, `scene.fog`, quelques arbres). Bloc gris en 14a.
- **Feu de l'épave** (plans 5 à 9) : `createFire` à flammes, comme la Jeep, puis extinction jusqu'à la fumée seule du jeu (P4).
- **Sons** (14c, recettes nouvelles dans des données à part, jamais dans `js/core/`) : moteur et hélice, montée du moteur, piqué, crash, sifflement d'oreilles, écho des tirs (réverbération de `synth.js`), lutte, musique.
  - En 14a, sons provisoires de `sounds.json` :

    | Moment | Son provisoire |
    |---|---|
    | Moteur | `ambiance-vent` |
    | Crash | `impact-metal` puis `planche-arrachee` |
    | Lutte | `joueur-blesse`, `zombie-attaque` |
    | Tirs | `tir` |
    | Silhouettes | `zombie-gemissement` |
    | Planches | `planche-posee`, `planche-craquement` |
    | Mains entre les planches | `zombie-grognement` |

    Les sons du menu (`ouv-*`) restent une option à valider (P10).

## 4. Chargement
- **Pilier 16** (seed l.24) : au lancement, seul le menu se charge ; le jeu (Three.js, données, sons) se charge à « JOUER ».
  - `jeu.html` porte l'importmap (l.44 : `"three": "./vendor/three/three.module.js"`) et deux scripts : `js/menu/demarrage.js` et `js/game/boot.js`.
  - En mode menu, rien de Three.js : seulement `intro.js`, `chargement.js` et `menu.js` en `import()` (`demarrage.js` l.224-276).
  - « JOUER » ajoute les `modulepreload` de Three.js puis fait `import('../game/main.js')` (`lancerJeu`, l.155-167). `main.js` lit 25 fichiers JSON (l.147).
- **La cinématique ne charge rien au démarrage du menu** :
  - En 14a, elle n'existe que dans `cinematique.html`.
  - En 14d, son module et ses données s'importent seulement quand elle doit jouer, après « JOUER ». `menu.spec.js` l.61-91 vérifie déjà que rien du jeu ne se charge avec le menu.
- **`cinematique.html`** (partie B), sur le modèle des ateliers à Three.js (`atelier-decor.html`) :
  - Balises : `noindex`, `color-scheme dark`, icône `data:,`, importmap locale, `css/tokens.css`, `base.css` et une feuille propre, un seul module `js/cinematique-page/main.js`, chemins relatifs.
  - Paramètres : par `pageSearch()` (`js/menu/adresse.js`). Sans balise `zs-canal`, la page est traitée comme la production et `?test=1` est refusé : elle porte donc `<meta name="zs-canal" content="source">` comme `jeu.html` (à confirmer au build, P11).
  - Libellés : clés `dev.cinematique.*` de `data/i18n/fr.json` (français seul).
- **Empreinte `?v=`** (lot 9f, `Docs/ref/cache.md`) :
  - Ajouter `ENTRIES.push('cinematique.html'); // lot 14a` dans `scripts/build.mjs` (l.7-19). `scripts/site/empreinte.mjs` marque alors toutes les adresses relatives de `_site/`.
  - Toute adresse lue ou importée s'écrit en littéral terminé par l'extension, sinon elle se déclare dans `DECLARATIONS` (`npm run build` échoue sinon).
- **Tests** :
  - Toute page `*.html` à la racine doit être couverte par une zone de `tests/selection.json` (`tests-selection.test.js` l.203-206) : zone `pages-techniques`.
  - Chaque fichier de test se classe dans `scripts/tests/classement.json`.
  - Un nouveau fichier de `js/core/` s'ajoute à la liste `allowed` de `tests/unit/lot1-regles.test.js` (l.47-90). `core-purity.test.js` parcourt déjà les sous-dossiers.

## 5. Format proposé (plusieurs cinématiques)
### Catalogue `data/cinematique/index.json`
```json
{
  "_provisoire": "lot 14a : format proposé",
  "schema": 1,
  "cinematiques": [
    { "id": "niveau-1", "titre": "game.cinematique.niveau-1", "fichier": "niveau-1.json", "ordre": 1,
      "deblocage": { "type": "toujours" }, "auPremierLancement": true }
  ]
}
```
- `titre` : clé i18n (`game.*`, en français seul, règle du dépôt), lue par le menu au lot 14d.
- `deblocage` : `toujours`, `monde` (n), `manche` (n), évalué par une fonction pure contre la progression. Rien n'est stocké pour le déblocage.
- `fichier` : nom simple, sans chemin, sous `data/cinematique/`.

### Timeline `data/cinematique/niveau-1.json`
```json
{
  "_provisoire": "lot 14a : durées et cadrages provisoires",
  "schema": 1, "id": "niveau-1", "graine": 1942, "unites": "jeu (personnages 35 par mètre)",
  "plans": [
    { "id": "p01-ciel", "nom": "dev.cinematique.plans.p01", "duree": 6,
      "decor": "ciel", "brume": { "pres": 900, "loin": 4200 }, "noir": [[0, 1], [1.5, 0]],
      "cameras": [
        { "t": 0, "position": [0, 0, 260], "cible": [400, 0, 240], "focale": 35 },
        { "t": 6, "position": [140, 0, 255], "cible": [520, 0, 235], "focale": 50, "interpolation": "douce" }
      ],
      "acteurs": [
        { "id": "avion", "modele": "avion-intact", "cles": [
          { "t": 0, "position": [300, 0, 240], "cap": 165, "tangage": 0, "roulis": 0 },
          { "t": 6, "position": [700, 40, 238], "cap": 165, "interpolation": "lineaire" } ] }
      ],
      "sons": [ { "t": 0, "son": "ambiance-vent", "variante": 0, "gain": 0.2, "provisoire": true } ] }
  ],
  "acteurs": {
    "pilote": { "modele": "perso", "variante": "epoque-A", "tenue": "standard" },
    "camarade": { "modele": "perso", "variante": "epoque-C", "tenue": "boue" },
    "avion": { "modele": "avion-intact" },
    "epave": { "modele": "avion-epave", "spec": "decor.epoque.avion" },
    "colt": { "modele": "arme", "arme": "m1911", "variante": "a", "pose": "coucher" },
    "fenetre": { "modele": "fenetre", "id": "F4" }
  }
}
```
- **Temps** : le temps de chaque plan est local (0 → `duree`). Le temps global est la somme des durées dans l'ordre du tableau, sans champ de début écrit (aucun chevauchement possible).
- **Coordonnées** : `[x, y, h]`, soit la logique 2D (x, y) du jeu plus une hauteur h. Le rendu pose `(x, h, y)`. Le cap est en degrés (0 = est, 90 = sud), comme `decor-epoque`.
- **Caméra** : `position`, `cible` et `focale` en mm, équivalent 24 × 36 (champ vertical = 2·atan(12 / focale), calculé dans `js/game/`).
  - `interpolation` : `coupe`, `lineaire` ou `douce` (smoothstep), entre deux clés.
  - `secousse` (amplitude, fréquence) facultative, nulle en mouvement réduit.
- **Acteurs** : clés `{ t, position, cap, pose, phase | vitesse }`. `pose` est un nom de `PLAYER_ANIMS` ou `ZOMBIE_ANIMS`, ou `provisoire:<libellé>` (bloc gris étiqueté). `visible` est facultatif.
- **Sons** : `{ t, son, variante, gain, pan?, provisoire }`, ids de `sounds.json`. Ils sont rendus dans la page, jamais dans `js/core/`, et seulement après le premier geste.
- **Autres pistes** : `noir` (fondu au noir, paires `[t, opacité]`), `grain` (intensité du grain de film).
- **Évaluation pure** (`js/core/cinematique/`, sans Three.js, DOM, horloge ni `Math.random`) :
  - `validerCatalogue(données)` et `validerTimeline(données)` renvoient `{ ok, erreurs, valeur }` sur une copie normalisée, sans exception.
  - `etatA(timeline, t, { reduit })` renvoie `{ plan: { index, id, nom, t, duree }, camera, acteurs[], noir, grain }`.
  - `sonsEntre(timeline, t0, t1)` renvoie les événements de ]t0, t1].
  - `planSuivant` et `planPrecedent`.
  - Le hasard décoratif (spasme, flammes) passe par `rng.js` avec la graine de la timeline et un pas fixe de 1/12 s.
- **Mouvement réduit** : toute clé de caméra plus rapide qu'un seuil (`reduit.vitesseMax`, en données) devient une `coupe` vers la clé d'arrivée. Aucune secousse.
- **Durées** : la somme du découpage fait **80 s** (plan 12 de 70 à 80 s), contre « ≈ 75 s » dans le prompt. Les données gardent 80 s (P8).

## 6. Premier lancement et menu Cinématiques (pour le lot 14d, rien n'est écrit)
- **Enchaînement proposé** :
  - E0 introduction du studio, puis E7 phase « menu », puis E8 menu : inchangés, et la cinématique ne charge rien pendant ce temps (pilier 16).
  - Au **premier « JOUER »** (Histoire, monde 1), E7 phase « jeu » charge le jeu et, en parallèle, le module de la cinématique (`import()`), qui joue en plein écran avec le renderer du jeu.
  - Plan 12, version premier lancement : la caméra monte jusqu'à la caméra de jeu (`viewport.js`, `camera.js`). La fenêtre F4 de la cinématique laisse place à la vraie fenêtre à planches (même position, mêmes 4 planches), le VHS et le « REC » s'allument, puis la manche 1 démarre.
  - **Revue depuis le menu Cinématiques** : même lecteur, puis retour au menu par le chemin de « Revenir au menu principal » (`menuQuitter`, `demarrage.js` l.177-196), sans rechargement.
- **Entrée « Cinématiques »** : menu à trois barres (`js/menu/menu.js` l.381-382), groupe du haut, **après Crédits et avant Discord**.
  - Écran ajouté à `ECRANS` (et `ECRANS_PLEINS`) de `js/core/menu-etat.js`, module chargé par `import()` comme Crédits (l.660-698).
  - Tests à adapter : `menu.spec.js:136`, `personnage.spec.js:816`, `studio.spec.js:362-368`.
  - Autre possibilité : un bouton sur la carte du monde 1 de l'onglet Histoire.
- **Mémoire « cinématique vue »** :
  - **`zs.device.v1` est à écarter**. `save()` (`js/save/device-settings.js` l.122) réécrit exactement `{ v, graphics, custom, son? }` et **efface tout champ inconnu**, y compris depuis les archives `/v0.N/` du même domaine. C'est aussi une préférence de l'appareil, pas une progression.
  - **Recommandation : `zs.save.v2`**, champ facultatif `cinematiques: { vues: ["niveau-1"] }`, `v` inchangé (précédent : lot 8k, `Docs/ref/sauvegarde-v2.md` l.238-243).
    - Ajout à `CONNUES`, `defaultProgression`, `nettoyer` et `copier`.
    - Opération idempotente `cinematique-vue` (union bornée, comme `lues`).
    - Les versions plus anciennes de format v2 gardent le champ (`EXTRA_MAX`). Fusion entre onglets par `save-merge.js`. Inclus dans le code ZS2.
  - Les **cinématiques débloquées** se calculent depuis la progression (`deblocage` du catalogue), sans rien stocker.
  - Sauvegarde verrouillée (illisible ou future), mode essai ou `?test=1` sans `store=local` : rien n'est écrit. Proposition : la cinématique ne se joue pas d'elle-même si la sauvegarde est verrouillée (P9).

## 7. Version de rattachement : v0.10
- **Accepté et trié numériquement partout** :

  | Fichier | Règle |
  |---|---|
  | `scripts/versions/schema.mjs` l.10 | `ID_RE /^v(0\|[1-9]\d{0,2})\.(0\|[1-9]\d{0,2})$/` |
  | `schema.mjs` l.101-106 | `compareIds` numérique, testé avec `['v0.2','v0.9','v0.10','v1.0']` (`versions-schema.test.js` l.188-192) |
  | `scripts/site/site-info.mjs` l.20-21 et l.56-60 | `versionKey` numérique, testé jusqu'à v0.13 |
  | `scripts/site/noms.mjs` l.27 | ok |
  | `js/accueil/home.js` l.27-28 | suit l'ordre de `site-info.json` |
  | `js/core/menu-etat.js` l.72-73 | `versionMenu` → « V0.10 », testé |
  | `scripts/docs/bilans.mjs` l.20 | `/^v0\.[0-9]+$/` ; v1.x échouerait, sans objet ici |
  | `scripts/publication/controles.mjs` l.72-77 et l.294 | ok |

  **v0.10 passe après v0.9 et jamais avant v0.2.** Le nom `lot-14a` respecte `LOT_RE /^lot-\d+[a-z]?$/` et se trie après `lot-9k` (« lot-9z < lot-10a »).
- **À signaler** : des tests supposent que la seule version non publiée est v0.9. Une entrée `lot-14a` en `v0.10` les casse ; ils sont à adapter à la partie C, dans les tests seulement :
  - `tests/unit/data-changelog.test.js` : l.17 (`lots8` filtre `!== 'v0.9'`), l.127-128 (liste fermée des lots qui portent `version`), l.151 (évolutions exactes).
  - `tests/unit/publication.test.js` : l.824, 829, 1003, 1035.
  - `tests/e2e/publication.spec.js` : l.176-177 et 460.
  - L'ordre chronologique des `date` du journal (`data-changelog.test.js`) impose d'écrire l'entrée de `lot-14a` à sa vraie place quand la branche rejoint `dev` (lots 9l et suivants).
- **Contrôle de publication** : `evolutions` (`controles.mjs` l.226-234) applique `noms-versions-et-lots.txt` avant de compter. Avec un bloc `[lot-14a]` en `afficher: non`, le lot n'apparaît pas sur l'accueil et ne fait pas échouer le contrôle de la V0.9. Sans ce bloc, il le ferait (« 1 lot(s) d'une version non publiée »).

## 8. Décisions du propriétaire (validation de la partie A)
| Point | Décision |
|---|---|
| P1 — Échelle | Plans 1 à 4 : avion intact à 35 unités par mètre (×1,59), plateau de vol sans repère à l'échelle du jeu. Plans 5 à 12 : épave exacte du jeu à 22 ; sortie du cockpit et sortie du camarade cadrées serré pour masquer l'écart. |
| P2 — Camarade | `epoque-C` en tenue `boue`. En 14a : squelette de joueur et poses existantes ; recette zombie à part en 14b. |
| P3 — Verrière | Allongée de −0,7 à −1,6 m, propre à la cinématique, dans `js/core/cinematique/avion.js`. |
| P4 — Feu | Flammes de la Jeep (`createFire` à flammes) pendant les plans 5 à 9, réduites à la fumée seule du jeu au plan 12. |
| P5 — Fenêtre | F4, validée. |
| P6 — Premier lancement | Premier « JOUER » (Histoire, monde 1), après le menu (pilier 16). **Consigné pour le lot 14d ; rien n'est codé.** |
| P7 — Mémoire | `zs.save.v2` (`cinematiques.vues`), jamais `zs.device.v1`. **Consigné pour le lot 14d ; rien n'est écrit dans la sauvegarde.** |
| P8 — Durée | 80 s, découpage gardé tel quel. La version YouTube pourra être raccourcie au lot 14e. |
| P9 — Lancement automatique | Avec une sauvegarde verrouillée, en mode essai ou sous `?test=1` sans `store=local`, la cinématique ne se joue pas d'elle-même. **Consigné pour le lot 14d.** |
| P10 — Sons provisoires | `sounds.json`, plus les sons du menu `ouv-explosion` et `ouv-souffle` pour le crash. Tous marqués provisoires. |
| P11 — Canal | `cinematique.html` porte `zs-canal` comme `jeu.html` (voir la note ci-dessous). |
| P12 — Budgets | ≤ 400 appels et ≤ 60 000 triangles dans la vue : c'est le plafond du jeu depuis le lot 9j, le 45 000 de `CLAUDE.md` est l'ancien. Plan 9 : au plus 8 zombies riches en Élevé, 10 simples en Moyen. |
| P13 — Version | v0.10. Tests du journal et de publication adaptés à la partie C, dans les tests seulement ; bloc `[lot-14a]` avec `afficher: non`. |

**Note P11 (canal et lot 13).**
- `cinematique.html` porte `<meta name="zs-canal" content="source">`. L'assembleur ne réécrit que `jeu.html` (`ecrireCanalFichier`, `scripts/assemble.mjs` l.275, 286, 317) : sous `/dev/`, la page reste donc sur le canal `source`.
- Ses paramètres (`?cine=`, `?t=`, `?gfx=`, `?test=1`) sont lus par `pageSearch()` (`js/menu/adresse.js`).
- **Au lot 13**, elle sera retirée de la production comme les outils de débogage, mais **gardée sur les canaux `source` et `dev`** pour le mode capture du lot 14e. C'est pourquoi ses tests ont leur propre zone (`cinematiques` dans `tests/selection.json`) et non la zone `pages-techniques` « à retirer au lot 13 ».

## 9. Partie B — animatique (réalisée)
### Fichiers
| Fichier | Rôle |
|---|---|
| `js/core/cinematique/timeline.js` | Pur. `validerCatalogue`, `validerTimeline`, `estDebloquee`, `etatA` (t → état), `sonsEntre`, `sonsUtilises`, `planIndexA`, `planSuivant`, `planPrecedent`, `debutPlan`, `dureeTotale`. |
| `js/core/cinematique/avion.js` | Pur. `avionIntact({ echelle, cockpit })` à partir de `modeleAvion('p51')`, sans le modifier. |
| `data/cinematique/index.json` | Catalogue. |
| `data/cinematique/niveau-1.json` | Timeline des 12 plans, 80 s, toutes les valeurs provisoires. |
| `cinematique.html`, `css/cinematique.css` | Page technique, `noindex`, chemins relatifs. |
| `js/cinematique-page/main.js` | Chargement, boucle, commandes, mesure, grain de film, accès de test. |
| `js/cinematique-page/carte.js` | Vrai monde du jeu, construit comme par `js/game/main.js` et `game.js`, plus le feu de l'épave. |
| `js/cinematique-page/vol.js` | Plateau de vol : ciel du crépuscule, campagne qui défile, lumières basses. |
| `js/cinematique-page/acteurs.js` | Personnages du kit v2, P-51 intact, Colt couché, blocs gris. |
| `js/cinematique-page/sons.js` | Lecteur de sons propre à la page. |

Autres fichiers touchés :
- textes : clés `dev.cinematique.*` et `game.cinematique.niveau-1` (français seul) ;
- jetons `--game-ciel-*`, `--game-campagne` et `--game-provisoire` dans `css/tokens.css` ;
- `ENTRIES.push('cinematique.html')` dans `scripts/build.mjs` ;
- test e2e ajouté aux essentiels de `playwright.config.js` ;
- zone `cinematiques` dans `tests/selection.json` et classement dans `scripts/tests/classement.json`.

**Rien ne change dans le jeu.** `jeu.html`, le menu, la sauvegarde, `modeleAvion` et le décor sont intacts : les empreintes sha256 sont vérifiées par `tests/unit/cinematique.test.js`, et un test vérifie que ni `jeu.html`, ni `js/menu/`, ni `js/game/`, ni `js/save/` ne mentionnent la cinématique.

### Format réalisé (écarts avec le §5)
- **Catalogue** : `fichier` vaut toujours `<id>.json` (imposé par la validation). La page charge `data/cinematique/${id}.json` : cette forme littérale reçoit l'empreinte `?v=` du site construit.
- **Timeline**, en plus du §5 :
  - `figurants` : maximum de figurants par préréglage (`faible`, `moyen`, `eleve`) ; un acteur porte `figurant: rang`.
  - `brume` : réglage par défaut ; chaque plan a sa `brume` `{ pres, loin, nappes }` (`nappes: false` = seulement `scene.fog`, pour les caméras basses).
  - `fenetre` : `{ id: 'F4', planches: 4 }` par défaut ; dans un plan, des clés `{ t, planches, reparation }`.
  - `feu` et `noir` : courbes `[t, valeur]`.
  - `grain` : intensité du grain de film.
  - `defilement` : vitesse du sol du plateau de vol, en unités par seconde.
  - `provisoire` : clés i18n des pièces provisoires du plan, affichées en haut à gauche.
- **Acteurs** :
  - `attache: { parent, place }` : personnage ou bloc posé dans l'avion intact, à la place `pilote` ou `arriere`. Sa position devient un décalage dans le repère de l'avion.
  - Champs propres à chaque modèle : `tenue`, `lampe` (lampe coudée du Survivant), `pistolet` (pistolet d'origine du kit), `cockpit`.
  - Clés partielles : une valeur absente reprend la dernière valeur connue.
  - Phase en cycles : une `vitesse` la fait avancer sans saut ; sans vitesse, elle est interpolée d'une clé à l'autre.
- **Mouvement réduit** : un mouvement de caméra plus rapide que `reduit.vitesseMax` (400 unités/s) ou `reduit.angleMax` (60°/s) devient une coupe franche vers la clé d'arrivée. Aucune secousse. Grain figé. Hélice immobile (le disque reste).

### Page
- **Commandes** : choix de la cinématique, plan précédent et suivant, lecture et pause, barre de temps, vitesse (0,25, 0,5, 0,75, 1), préréglage (Faible, Moyen, Élevé : la page se recharge au même temps), plein écran (et verrouillage en paysage s'il est permis), masquer les commandes.
- **Affichage** : numéro et nom du plan, liste des pièces provisoires, panneau de mesure (i/s, appels, triangles, préréglage), message en portrait sur téléphone.
- **Clavier** (`event.code`) : Espace, flèches gauche et droite, F.
- **Sons** : seuls ceux de la timeline sont calculés, dès le chargement (échantillons seulement, comme l'écran de préparation du jeu ; les sons du menu en premier). Le contexte audio naît au premier geste et rien n'est joué avant. Les sons s'arrêtent à la pause et au déplacement de la tête de lecture. Les recettes de l'atelier calculées d'habitude à la demande (`preload` 0 : vent, feu, lointains, cœur) sont calculées ici en une variante.
- **Accès de test** (`?test=1`) : `window.__zsCine` avec `getState()`, `aller(t)`, `plan(i)` et `lecture(on)`.

### Mesures (Chromium sans carte graphique, 667 × 375)
| Préréglage | Plan | Appels | Triangles |
|---|---|---|---|
| Élevé | 1 à 4 (plateau de vol) | 9 à 12 | ≈ 5 300 |
| Élevé | 5 à 12 | 30 à 49 | 13 100 à 18 400 |
| Élevé | 9 (8 silhouettes riches) | 49 | 29 935 |
| Moyen | 9 (10 silhouettes simples) | 53 | 22 747 |

Toutes ces valeurs sont loin des plafonds (400 appels et 60 000 triangles). Les images par seconde de cette machine ne disent rien des téléphones : la mesure du propriétaire vient à la partie C. Avion intact : 234 triangles à l'extérieur, 318 avec le cockpit.

### Limites connues de l'animatique
- Personnages debout, enfoncés dans le fuselage (aucune pose assise) : tête à 1,95 m, sous le haut de la verrière.
- Le camarade zombie est un soldat de genre joueur.
- La course est une marche accélérée ; le saut par la fenêtre est un glissement ; ramasser le Colt est un changement de personnage (pilote sans arme, puis pilote au pistolet d'origine du kit).
- Pas de fumée en piqué ; campagne sans relief.
- Au plan 5, l'épave du jeu est déjà sur la carte : le cadrage regarde l'avion arriver et laisse l'épave hors champ, puis le noir couvre l'impact.
- Fin : version « premier lancement » seulement (la caméra monte jusqu'à la vue du jeu). VHS, « REC », manche 1 et retour au menu : lot 14d.
- Ces points sont listés plan par plan dans la page.

## 10. Retours 1 du propriétaire (après la fusion dans `dev`)
| Retour | Suite |
|---|---|
| Visages absents (comme les avatars du menu, `js/menu/avatar.js`) | **Lot 14b** : modèles nouveaux. |
| Plus d'animations (bras, corps) | **Lot 14b** : animations nouvelles, interdites en 14a. |
| Personnages qui dépassent de l'avion | Fait : racine plus basse (tête à 1,8 m, seules la tête et le haut des épaules dépassent du rebord), verrière moins transparente (0,45). Vraie pose assise : lot 14b. |
| On voit l'avion de la carte au crash ; celui de la cinématique rentre dedans | Fait : piste `epave` de la timeline (plan 5 : cachée jusqu'à l'impact, à 1,55 s, dans le noir). |
| Le pilote « vole » pour sortir de l'avion | Fait : il sort par le côté de l'épave (côté de l'aile arrachée, au sud), au sol, à terre, cadré serré. |
| Le camarade traverse l'avion | Fait : il sort par le même côté, au sol, se relève (`relevage`), avance puis saute sur le pilote. |
| Il manque l'animation du saut par la fenêtre | Fait : ellipse au montage (coupe de l'élan dehors à la réception dedans). Animation pour enjamber : lot 14b. |
| Construction des fenêtres trop longue | Fait : plan 11 de 9 à 5,5 s ; seules les deux dernières planches sont montrées, puis les mains. **Durée totale : 76,5 s** (au lieu de 80 s ; P8 révisé par ce retour). |
| « Trop simpliste, manque de construction » | En partie : montage (coupes, cadrages serrés, ellipses). Le fond (gestes, visages, poses) relève du lot 14b. |

**Retours 2 (29/11).** Planches : au plan 11, la fenêtre repart de zéro et chaque geste de réparation pose **deux planches** (0 → 2 → 4). C'est propre à la cinématique ; dans le jeu, une réparation pose toujours une planche.

**Épave cachée avant l'impact (retours 1).**
- L'épave du jeu est fusionnée avec tout le décor de 1942 (maillage `decor-epoque`) et avec le sol (cratère, traînée). On ne peut donc pas la masquer seule.
- `carte.js` recalcule ses triangles exacts avec les fonctions pures qui les ont produits : `objetsDeSection` et `specCratere` de `decor-epoque.js`, `craterTriangles` et `trailTriangles` de `epaves.js`. Ils sont reconnus par leur centre, au demi-unité près.
- Chaque maillage qui en contient reçoit une copie sans eux, échangée selon la piste `epave`. Mesure : 2 maillages, 576 triangles retirés (avion 260, cratère 196, traînée 120). La fumée `feu-fumee-avion` est cachée en même temps.
- Mêmes matières, donc aucun appel de dessin en plus. Rien n'est modifié dans le jeu.
- L'état est exposé par `__zsCine.getState().epave` et vérifié par le test e2e.

**Site construit.** Correctif fusionné dans `dev` par Nowyyy/Z-Survival#202. La validation du catalogue comparait le fichier à la forme `${c.id}.json`, que l'empreinte `?v=` réécrivait. La comparaison passe maintenant par une expression régulière, et un test passe `js/core/cinematique/` dans la réécriture du build.

## 11. Mesure sur les téléphones du propriétaire et décision (partie C)
| Préréglage | Images par seconde (panneau de mesure, lecture) |
|---|---|
| Moyen | 60 stables, du début à la fin |
| Élevé | 60, puis environ 35 pendant la montée finale de la caméra (plan 12 : vue large de la carte, ombres 1 024, lumières dynamiques des lampes) |

**Décision : la cinématique se joue en temps réel dans le jeu.** Le seuil proposé (30 i/s stables au préréglage Moyen) est dépassé partout. La version vidéo n'est pas nécessaire en jeu ; le mode capture du lot 14e reste prévu pour le teaser YouTube.

À suivre au lot 14d : en Élevé, la vue large du plan 12 descend à environ 35 i/s. Elle reste au-dessus du seuil ; si besoin, alléger ce seul plan (lumières des lampes ou ombres pendant la montée).

## 12. Déplacement dans un dépôt à part (29/11)
- **Pourquoi** : l'entrée du journal de Z-Survival en v0.10 aurait fait afficher « V0.10 » par le menu (version = plus haute version du journal), sur `dev` puis sur la Recette. Le propriétaire a choisi de développer les cinématiques à part.
- **Copie figée** : 114 fichiers du jeu (ceux que la page charge, relevés en la jouant dans les trois préréglages, plus la fermeture de leurs imports), pris au commit `9835cab` de `dev`. Les empreintes sont dans `jeu-source.json` et vérifiées par `tests/unit/copie-jeu.test.js`. Mise à jour : `node scripts/copie-jeu.mjs <chemin de Z-Survival> [commit]`.
- **Propre à la cinématique** : `cinematique.html`, `css/cinematique.css`, `css/cinematique-jetons.css`, `js/cinematique-page/`, `js/core/cinematique/`, `data/cinematique/`, `data/i18n/cinematique.json`.
- **Dans Z-Survival** : la page, les données, `js/core/cinematique/`, les tests, les jetons et les textes sont retirés de `dev`. Il reste un renvoi dans `Docs/ref/cinematique.md`. Aucune entrée du journal en v0.10.

## 13. Lot 14b — relevé et plan (partie A, lecture seule)
Branche `lot-14b`, partie de `origin/main` `294181d`. Aucun code dans cette partie : relevé de la copie figée (`jeu-source.json`, commit `9835cab`) et des avatars du menu de Z-Survival (`js/menu/avatar.js` et `css/menu.css` au même commit, lus sans rien copier). Toutes les valeurs proposées sont **provisoires**, à valider par le propriétaire (points Q1 à Q10, §13.9).

### 13.1 Rig des personnages
**Un seul squelette pour les deux genres** : `skeletons.v2` de `data/game/poses-v2.json`, 19 articulations, Euler `YXZ` (comme les `Bone` de Three.js).

| Articulation | Parent | Décalage de repos | Limites `range` (radians) |
|---|---|---|---|
| `pelvis` (racine) | — | [0, 27, 0] | x, z ±1,7 ; y ±1,8 |
| `spine` | pelvis | [0, 4, 0] | x −0,5 à 1,6 ; y ±1,8 ; z ±0,5 |
| `chest` | spine | [0, 9, 0] | x −0,5 à 1 ; y ±0,9 ; z ±0,5 |
| `neck` | chest | [0, 10, 0] | x −0,95 à 0,9 ; y ±0,9 ; z ±0,5 |
| `head` | neck | [0, 1,5, 0] | x −0,7 à 0,9 ; y ±0,9 ; z ±0,5 |
| `shoulderL` / `R` | chest | [±11,5, 8, 0] (corps long : ±9) | x −3,1 à 1,3 ; y ±1 ; z ±1,4 |
| `elbowL` / `R` | shoulder | [0, −10, 0] | x −2,5 à 0,05 ; y ±1 ; z ±0,3 |
| `wristL` / `R` | elbow | [0, −9, 0] | x, y ±1 ; z ±0,6 |
| `hipL` / `R` | pelvis | [±5,5, 0, 0] | x −2 à 1 ; y, z ±0,7 |
| `kneeL` / `R` | hip | [0, −12, 0] | x −0,05 à 2,5 ; y, z ±0,2 |
| `ankleL` / `R` | knee | [0, −11,5, 0] | x ±1,15 ; y, z ±0,4 |
| `prop` | chest | [−1,5, −4, 13] | pistolet d'origine du kit |
| `tool` | wristR | [0, −2, 0] | marteau de la réparation |

- **Conventions** (`pose-v2.js` l.1-3) : x positif = jambe ou bras vers l'arrière, colonne et tête vers l'avant, genou plié ; coude x négatif = avant-bras plié vers l'avant ; z positif = bras gauche écarté. Le côté droit reçoit y et z au signe inverse (`sideSetA`).
- **Limites** : les `range` sont des données de contrôle. `pose-v2.js` ne les applique pas à l'exécution (seuls la cheville de `legTo` et le squelette v1 sont bornés). Les poses de la cinématique les respecteront, sauf les membres cassés du camarade (§13.5), signalés comme tels.
- **Genre joueur et genre zombie** : même squelette et mêmes os. Différences :
  - `kind` choisit la liste d'animations (`PLAYER_ANIMS` ou `ZOMBIE_ANIMS`, l.40-41) ; une animation inconnue du genre retombe sur `repos` ou `attente` ;
  - la `posture` du zombie (marcheur riche : `neck` [0,12, 0, 0,14]) s'ajoute au tronc et à la tête ;
  - l'atlas : 128 px en une tuile pour le joueur, 256 px en 2 × 2 tuiles (paliers de blessure) pour un zombie ;
  - le joueur a le pistolet (`prop`) et le marteau (`tool`) ; le corps long (`corps` de `characters-v2.json` : épaules ±9, bras ×1,2) vaut pour les deux.
- **Comment `character-v2.js` applique une pose** (`create`, l.282 ; `show`, l.337) :
  1. `setAnim(anim, phase, extra, temps)` calcule `poseAtInto` (tampons propres au personnage) ;
  2. fondu de 0,15 s (`durations.blend`) depuis la pose précédente quand l'animation change, sauf vers une mort ; touché additif de 0,25 s ;
  3. `setAngles(pose)` : pour chaque os, rotation = angle de la pose (absent : 0), position = décalage de repos + `offsets[os]` ;
  4. échelle de chaque os = `pose.scales[os]` × échelles du corps long (épaules ×1,2, poignets ÷1,2) ; `prop` à 0 quand une arme est tenue ; la reptation garde l'écart d'épaules d'avant.
  - Os rigides : chaque sommet suit un seul os (poids 1), une géométrie par matière, plus un proxy d'ombre.
- **Mécanisme proposé pour des poses propres** (rien n'est modifié dans la copie) :
  - le kit ne publie pas `setAngles`, mais les os sont accessibles : `perso.body.skeleton.bones` (os nommés par l'identifiant d'articulation) ;
  - nouveau module de page `js/cinematique-page/poseur.js` : `poserOs(perso, pose)` refait exactement les étapes 3 et 4 ci-dessus (positions de repos lues une fois après `create`), sans passer par `setAnim` ;
  - la pose vient d'une fonction pure de `js/core/cinematique/poses.js` (§13.2), qui peut appeler les fonctions exportées de la copie : `poseAt`, `blendPoses`, `addPose`, `armIK`, `groundLift`, `rigOf`, `cycleSeconds`, `VAULT`, `HOLD`, `KICK`, et `fkPose` de `character-parts.js` ;
  - **le genre n'enferme plus** : `poseAt(rig, anim, …)` prend le rig en argument. Avec `{ ...rig, kind: 'zombie' }`, le pilote peut jouer `rampe`, `course` ou `enjamber` du genre zombie (mêmes os), puis recevoir des corrections de la cinématique (bras humains par exemple).
- **Ce qui manque** :
  - **doigts** : une boîte « moufle » (`fingersL/R`, 12 triangles) fixée au poignet, sans os ;
  - **mâchoire, yeux, paupières, sourcils** : ni os ni pièces. La tête est une sphère (120 triangles en riche) ; oreilles retirées dans les recettes d'époque (`earL` dans `base.retire`).
  - `jointsOf` (`character-parts.js` l.369) ne garde que les articulations du squelette : une variante ne peut pas en ajouter, et `mergeParts` (l.529) **ignore sans bruit** une pièce dont l'os est inconnu.
  - **Proposition (Q1)** : un squelette étendu `cine-v2`, construit **en mémoire** par la cinématique : copie de `skeletons.v2` plus des articulations ajoutées à la fin (parent avant enfant), passé à `createV2Kit` dans l'option `poses` (`{ ...poses, skeletons: { ...poses.skeletons, 'cine-v2': … } }`). Les variantes de la cinématique portent `skeleton: 'cine-v2'`. Les animations de la copie ignorent ces os (rotation nulle).

    | Os ajouté | Parent | Rôle |
    |---|---|---|
    | `jaw` | head | bouche (ouverture, morsure), menton |
    | `eyes` | head | yeux humains (échelle 1 → 0 à la transition) |
    | `eyesZ` | head | yeux de zombie (échelle 0 → 1) |
    | `lidL`, `lidR` | head | paupières (clignement, yeux clos) |
    | `browL`, `browR` | head | sourcils (douleur, effort) |
    | `thumbL/R`, `indexL/R`, `digitsL/R` | wrist | mains en 3 blocs (§13.3) |

    13 os de plus (32 en tout) : les os passent par la texture d'os de Three.js 0.186, sans limite d'uniformes. Coût : aucun appel de plus.

### 13.2 Format des poses et des clés d'animation
**Fichier proposé (Q2) : `data/cinematique/poses.json`**, lu par `js/core/cinematique/poses.js` (pur : `validerPoses`, `poseCine`, `melanger`, `ajouter`).
```json
{
  "_provisoire": "lot 14b : poses et gestes provisoires",
  "schema": 1,
  "squelette": { "base": "v2", "id": "cine-v2", "ajouts": [ { "id": "jaw", "parent": "head", "offset": [0, 2.2, 3.4] } ] },
  "groupes": { "haut": ["spine", "chest", "neck", "head", "shoulderL", "elbowL", "wristL", "shoulderR", "elbowR", "wristR"], "visage": ["jaw", "eyes", "eyesZ", "lidL", "lidR", "browL", "browR"] },
  "prises": { "poing": { "thumb": [-0.6, 0, 0.3], "index": [-1.4, 0, 0], "digits": [-1.5, 0, 0] } },
  "poses": {
    "assis-commandes": {
      "base": { "anim": "repos", "phase": 0 },
      "angles": { "hipL": [-1.5, 0, 0.1], "kneeL": [1.6, 0, 0], "spine": [0.12, 0, 0] },
      "offsets": { "pelvis": [0, -14, 2] },
      "mains": { "R": { "cible": "manche", "prise": "poing" }, "L": { "cible": "gaz", "prise": "poing" } },
      "visage": { "yeux": 0, "bouche": 0.1 }
    }
  },
  "gestes": {
    "tete-tombe": { "duree": 1.2, "boucle": false, "cles": [ { "t": 0, "pose": "assis-bandage" }, { "t": 0.65, "pose": "assis-affaisse", "courbe": "douce" }, { "t": 1, "pose": "assis-affaisse" } ] },
    "respiration-difficile": { "additif": true, "duree": 1.6, "boucle": true, "masque": "haut", "cles": [ { "t": 0, "angles": {} }, { "t": 0.4, "angles": { "chest": [-0.06, 0, 0], "jaw": [0.15, 0, 0] } } ], "bruit": { "amplitude": 0.25 } }
  }
}
```
- **Pose** : une base (animation de la copie à une phase, ou repos neutre), puis des angles absolus par os, des décalages, des échelles (yeux) et des mains :
  - `mains` : cible nommée dans le repère de l'acteur, d'un autre acteur (épaules du pilote) ou d'un objet (manche, Colt, planche), atteinte par `armIK` de la copie, plus une `prise` (angles des 3 blocs de doigts) ;
  - `sol: true` pose le point le plus bas au sol (`groundLift` de la copie) ;
  - `masque` limite une pose ou un geste à un groupe d'os.
- **Geste** : clés `{ t (0 à 1), pose | angles, courbe }`, `duree` en secondes, `boucle`, `additif` (ajouté par `addPose`), `bruit` (hasard décoratif par `rng.js`, graine de la timeline, pas fixe de 1/12 s : spasme, respiration irrégulière). Courbes : `douce` (cosinus, comme `keyedTo`), `lineaire`, `coupe`.
- **Mélange de deux poses** : interpolation de chaque composante d'Euler (`blendPoses` de la copie : une articulation absente vaut zéro). Les poses sont écrites sans saut de ±π entre deux clés (vérifié par un test). Échelles : seuil à 0,5, sauf `eyes` et `eyesZ`, interpolées (transition des yeux).
- **Raccord avec la timeline** (`niveau-1.json`, `etatA` reste pur) :
  - une clé d'acteur prend `geste` (nom de `poses.json`) à la place de `pose` ; `pose` garde les animations de la copie ; `phase` et `vitesse` gardent leur sens ;
  - `fondu` (secondes, 0,15 par défaut comme le jeu) : sur `[t1, t1 + fondu]` après une clé qui change de geste, l'état de l'acteur porte `precedent: { geste | pose, phase }` et `k` ; la page mélange les deux poses. Tout se calcule depuis les clés : **même t, même pose**, sans mémoire de l'image précédente ;
  - `calques` : gestes additifs pondérés (`[{ "geste": "respiration-difficile", "poids": 1 }]`) ;
  - `visage` : `{ "yeux": 0 à 1 (humain → zombie), "bouche": 0 à 1, "paupieres": 0 à 1, "expression": "douleur" }` ; `regard` : acteur ou point visé par la tête et les yeux ;
  - `validerTimeline` reçoit les poses validées et refuse un geste inconnu.
- **Mouvement réduit** : les gestes restent (ce ne sont pas des mouvements de caméra), mais le `bruit` des spasmes est nul, la transition des yeux devient une coupe franche et aucune secousse de caméra n'est jouée.
- **Glissement des pieds ≤ 15 %** : marches et courses par `poseAt` de la copie (pied d'appui par cinématique inverse), `vitesse` de la clé = vitesse au sol ÷ foulée (`strides`, à l'échelle du personnage). Test Vitest : position du pied d'appui par `fkPose`, sur chaque segment de marche ou de course des plans, comme `persos-animations.test.js` du jeu. La reptation, qui n'est pas dans `LOCOMOTION`, est mesurée aux genoux et aux mains.

### 13.3 Visages et mains
**Référence : avatars du menu** (`js/menu/avatar.js`, portraits SVG 64 × 64 ; jetons de `css/menu.css` l.4731-4750).
- Tête en ellipse de 11,5 × 13 px.
- **Survivant** : deux points sombres (`--perso-sombre`, rayon 1,6) à ±4,5 px du centre et 2 px sous le milieu, bouche en trait courbe sombre ; casque M1 à jugulaire.
- **Zombie** : tête penchée de 7°, orbites sombres (3,4 × 2,6), yeux luisants (`--perso-yeux`, rayon 1,6), bouche ouverte en dents de scie, sang au menton.
- Ni nez, ni sourcils, ni oreilles.

**Passage en 3D** : la tête du jeu (sphère 4,5 × 4,9 × 4,7, centre [0 ; 4,5 ; 0,2] de l'os `head`) correspond à 0,39 unité par pixel de l'avatar. Les yeux sont donc à ±1,75, environ 0,8 sous le centre, de rayon 0,6. Pièces du kit (`box`, `sphere`, `wedge`, `capsule`) sur les os de §13.1, couleurs par sommet (jetons), aucune texture nouvelle.

| Variante | Contenu | Triangles en plus |
|---|---|---|
| **A, proche des avatars** | yeux = deux sphères aplaties sombres ; bouche = deux boîtes fines (trait courbe) sur `jaw` ; sourcils en boîte ; nez en coin (`wedge`) discret ; oreilles. Zombie : orbites sombres, yeux luisants, bouche ouverte, menton taché. | ≈ 250 |
| **B, plus détaillée** | globes clairs, iris et pupille ; paupières ; sourcils ; nez et narines ; lèvres sur `jaw` ; menton et pommettes ; oreilles. Zombie : globes jaunis, iris éteints, lèvres retroussées. | ≈ 640 |
| **C, relief sculpté (proposition de l'agent)** | pas de petits points colorés : une arcade en coin au-dessus d'orbites en creux, nez, pommettes et mâchoire en blocs, bouche en fente sur `jaw`. Le visage se lit par l'ombre et la lumière. Zombie : orbites plus profondes, joues creusées, lueur au fond des orbites. | ≈ 400 |

- **Pourquoi C** : la cinématique se joue en lumière basse (crépuscule, cockpit, nuit et lampe) et sur un téléphone ; de petits points de couleur disparaissent à 20 px de haut, alors que des volumes francs gardent une ombre lisible. C reste dans l'esprit du jeu (blocs et coins), et le passage au zombie ne demande que de creuser.
- **Mains en 3 blocs** (gros plan) : pouce (`thumb`), index (`index`), trois autres doigts réunis (`digits`), remplaçant la moufle ; prises nommées (`ouverte`, `poing`, `manche`, `pistolet` index tendu, `planche` à plat, `griffe` du zombie). Environ +60 triangles par main.
- **Variante « gros plan » par personnage** :
  - base : la variante riche d'époque (`epoque-A` + lampe : 2 228 triangles ; `epoque-C` : 2 164), oreilles remises, visage retenu, mains en 3 blocs ; **≤ 3 000 triangles** avec les mains (A ≈ 2 600, B ≈ 2 990, C ≈ 2 750, sur la base du pilote à lampe) ;
  - **atlas de 256 px** : texture construite par la page avec les fonctions de la copie (`createPersoTexture(persoSpec({ size: 256, tiles: 1, … }))`). La disposition des régions est relative à la taille (`persoRegionRect`), donc les uv de la géométrie restent justes ; la page pose sa propre matière Lambert sur `perso.body` (256 Kio par personnage) ;
  - **au plus 2 personnages en gros plan à la fois** (les deux plus grands à l'écran).
- **Variante « normale »** : celle du jeu (riche en Élevé, simple en Faible et Moyen), plus un visage minimal (deux yeux et la bouche, ≈ 40 triangles), pour que le visage ne surgisse pas d'un coup au passage en gros plan.
- **Bascule automatique (Q4)** : fonction pure `niveauxVisage(etat, options)`.
  - Mesure : hauteur de la tête projetée, en part de la hauteur de l'écran (`2 × 4,9 × échelle / (2 d tan(champ / 2))`, champ tiré de la focale).
  - Gros plan au-dessus de **5 %** (environ 19 px sur 375).
  - Pour rester déterministe sans scintiller, la décision vaut pour tout un segment de caméra (entre deux clés) : maximum de la mesure sur 8 points du segment. Le niveau ne change donc qu'à une clé ou à une coupe.
  - Une clé d'acteur peut imposer `visage: "gros-plan" | "normal"`.
  - Le personnage existe en deux exemplaires (gros plan et normal), posés à l'identique ; seul l'un est visible.
- **Fichier de choix** (partie B) : `data/cinematique/visages-choix.json` `{ "visage": "A" | "B" | "C" }`, lu par une fonction pure ; absent ou invalide : A.

### 13.4 Camarade zombie
**Recette propre** dans `data/cinematique/persos.json`, construite sans toucher `persos-epoque.json` :
```json
{
  "_provisoire": "lot 14b : camarade zombie provisoire",
  "schema": 1,
  "pieces": {
    "bandage-avant-bras": { "parts": [
      { "id": "bandage", "joint": "elbowL", "kind": "capsule", "dims": { "r": 2.35, "h": 5, "caps": 1, "radial": 8 }, "offset": [0, -5, 0], "palette": "bandage" },
      { "id": "bandageNoeud", "joint": "elbowL", "kind": "box", "dims": { "w": 1.6, "h": 1.2, "d": 1 }, "offset": [1.9, -6, 0.8], "palette": "bandage" },
      { "id": "bandageTache", "joint": "elbowL", "kind": "box", "dims": { "w": 2.4, "h": 2.2, "d": 0.4 }, "offset": [0, -5.6, 2.3], "palette": "tache" }
    ] }
  },
  "persos": {
    "camarade": {
      "depuis": { "slot": "joueur", "recette": "epoque-C", "tenue": "boue" },
      "emplacement": "marcheur", "genre": "zombie", "squelette": "cine-v2",
      "posture": "marcheur", "pieces": ["bandage-avant-bras"],
      "palette": { "bandage": "--cine-bandage", "tache": "--sang-sec" },
      "tenues": [ { "id": "humain", "palette": {} }, { "id": "zombie", "palette": { "peau": "--cine-peau-camarade" } } ]
    }
  }
}
```
- **Construction** :
  1. `buildEpochVariant` de la copie sur l'emplacement `joueur` et la recette `epoque-C` (pièces américaines : casque M1 de travers, ceinturon, bretelles, gourde, trousse ; avant-bras gauche découvert) ;
  2. la page change `kind: 'zombie'`, prend la posture, le style et les contacts du marcheur riche, `skeleton: 'cine-v2'`, et ajoute le visage, les mains et le bandage ;
  3. la variante est ajoutée, **en mémoire**, aux variantes de l'emplacement `marcheur` d'une copie de `characters-v2.json` donnée à `createV2Kit` ;
  4. `create('zombie', indice du marcheur, { choice: 'camarade', outfit })` donne un zombie à l'atlas de 256 px en 2 × 2 tuiles, avec les 4 paliers de blessure (`setWound`) pour les plans 7 et 8. En gros plan, la page pose sa matière à 256 px en une tuile (corps propre) ; si une blessure doit se voir en gros plan, un atlas de 512 px en 2 × 2 tuiles (1 Mio) est l'option, à mesurer.
- **Un seul personnage des plans 2 à 8** (Q5) : le camarade humain des plans 2 et 3 et le zombie sont le même objet (même géométrie, aucun saut). Ses poses viennent de la cinématique, donc le genre ne limite rien.
- **Peau pâle** : jeton nouveau `--cine-peau-camarade` (gris jaunâtre pâle, entre `--perso-peau-joueur` et `--perso-peau-cendre`, dans `css/cinematique-jetons.css`). La tenue `humain` passe à `zombie` par `setOutfit` **au spasme** du plan 3 (tête baissée, une image) ; les deux géométries sont prêtes au chargement.
- **Bandage taché** : pièce nouvelle (≈ 50 triangles), jeton `--cine-bandage` (blanc cassé sali) ; tache en `--sang-sec` (copie de `css/tokens.css`). Avec `?sang=0` (`levelOf` de `blood.js`), la tache prend `--cine-bandage-sale` (brun).
- **Yeux humain → zombie** (plan 3, après le spasme) : `visage.yeux` de 0 à 1 en 0,6 s.
  - Les yeux humains (os `eyes`) rétrécissent pendant que les yeux luisants (os `eyesZ`) grandissent ; paupières mi-closes puis ouvertes.
  - Les yeux luisants sont des pièces de matière `glow` du kit (`MeshBasicMaterial`, propre à la variante) : la page lui donne la couleur `--perso-yeux`. Coût : +1 appel pour ce seul personnage (c'est la proposition « yeux » de `blood.json`).
  - En mouvement réduit : coupe franche de 0 à 1.

### 13.5 Animations à faire, par plan
Durées en secondes ; « os » : groupes principaux. Départ → arrivée.

**Partie C — cockpit (plans 2 à 4, 18 s)**

| Plan | Nom | Durée | Os | Départ → arrivée |
|---|---|---|---|---|
| 2 | `assis-commandes` (pose) | tenue | bassin, jambes, tronc, bras (mains par cinématique inverse) | repos → assis ; main droite au manche, gauche à la manette des gaz |
| 2 | `pilotage` (calque, boucle 3 s) | boucle | poignet et coude droits, tête | petites corrections du manche, regard qui balaie |
| 2 | `assis-bandage` (pose) | tenue | jambes, tronc voûté, bras droit sur le bandage, bras gauche sur la cuisse, sourcils | repos → assis blessé |
| 2-3 | `respiration-difficile` (calque, boucle 1,6 s, irrégulière) | boucle | poitrine, colonne, cou, épaules, mâchoire | — |
| 3 | `tete-tombe` | 1,2 | cou, tête, colonne, bras droit qui glisse du bandage | assis blessé → affaissé |
| 3 | silence | 1,2 | aucun (respiration à 0, paupières closes) | affaissé |
| 3 | `spasme` | 0,5 | colonne, poitrine, cou, tête, épaules, doigts crispés | affaissé → affaissé crispé ; peau pâle à cette image |
| 3 | `yeux-zombie` (visage) | 0,6 | `eyes`, `eyesZ`, paupières, mâchoire | humain → zombie |
| 4 | `bond-cockpit` | 0,6 | tout le corps, bassin vers l'avant | affaissé → agrippé au pilote (mains sur ses épaules) |
| 4 | `lutte-cockpit` (camarade) | 2 | tronc, tête vers le cou du pilote, mâchoire ouverte, bras | agrippé → morsure tentée |
| 4 | `lutte-cockpit` (pilote) | 2 | torsion du tronc, bras (repousse la tête), tête | assis aux commandes → repousse |
| 4 | `manche-avant` | 0,4 | bras droit du pilote, manche du cockpit | manche neutre → poussé en avant (vers 2,8 s, clé de tangage existante) |
| 4 | vue extérieure | — | avion (clés de tangage existantes) | piqué, traînée de fumée (§13.6) |

Le manche devient un maillage à part dans `js/core/cinematique/avion.js` (code propre, +1 appel dans les plans 2 à 4). Durées : inchangées, sauf **+0,5 s possible au plan 3** si le silence le demande.

**Partie D — au sol (plans 5 à 8)**

| Plan | Nom | Durée | Os | Départ → arrivée |
|---|---|---|---|---|
| 6 | `s-extirper` (pilote) | 3 | tout le corps ; mains sur le rebord de l'épave (cinématique inverse) | dans le cockpit, côté de l'aile arrachée → buste dehors, jambe qui passe |
| 6 | `chute-herbe` | 0,8 | tout le corps | sur le rebord → `terre` |
| 6 | `sonne` (calque) | 3,2 | tête, poitrine | `terre` + respiration |
| 7 | `sortie-brisee` (camarade) | 2,2 | tout le corps ; coude gauche en hyperextension (+0,6 rad, hors `range`), genou tordu (y ±0,35), cheville retournée | dans l'épave → au sol, à quatre pattes |
| 7 | `relevage-casse` | 1 | tout le corps, à-coups (clés en `coupe` et bruit) | à quatre pattes → debout de travers |
| 7 | `marche-boiteuse` | 0,6 | `marche` de la copie, jambe gauche raide | debout → élan |
| 7 | `saut-sur-pilote` | 0,5 | tout le corps, décalage du bassin | élan → couché sur le pilote |
| 7 | `lutte-sol` (les deux) | 1,7 | bras (le pilote tient le zombie aux épaules), mâchoire, tête | corps à corps |
| 7 | `coup-pied` (pilote) | 0,5 | hanche et genou droits (flexion puis extension), bassin | tenu → zombie repoussé (`terre`) |
| 8 | `rampe` (pilote, animation zombie de la copie) | 2,4 | tout le corps | `terre` → main près du Colt |
| 8 | `ramasser` | 0,5 | bras droit (cinématique inverse vers le Colt), prise `pistolet` | main ouverte → Colt en main |
| 8 | `retournement` | 0,6 | bassin (y et z), tronc, jambes | ventre → dos, à demi relevé sur le coude gauche |
| 8 | `tir-sol` ×3 | 3 × 0,3 | bras tendus, recul additif (`KICK` de la copie) | visée → visée |
| 8 | mort du zombie | 1,2 | `mortAvant` ou `mortArriere` choisie par `deathFor` de `blood.js` | touché → au sol (sang selon `blood.js`) |

- **Colt** : le Colt couché (`coucher()`, déjà sur la carte) est **rattaché à l'os `wristR`** par la page au ramassage, avec un repère de prise en données. Plus de changement de personnage : `pilote-arme` disparaît de la timeline.
- Durées : plan 8 serré (≈ 6,1 s pour 6 s) : **+0,5 s probable**.

**Partie E — fuite et barricade (plans 9 à 12)**

| Plan | Nom | Durée | Os | Départ → arrivée |
|---|---|---|---|---|
| 9 | `se-redresser` (silhouettes) | 1,5 à 2 | tout le corps, retard du haut sur le bas (tête en dernier) | à genoux, couché → debout ; puis `marcheLente`, `marche` de la copie (allures du jeu) |
| 9 | `recul-vise` (pilote) | 2 | `marche` à reculons, bras tendus (Colt) | repos → recul |
| 10 | `course` (pilote) | 1,9 | `course` de la copie (genre zombie) + bras humains pompés (épaules ±0,9, coudes −1,4) | marche → course |
| 10 | `enjambement` | 1,2 | `enjamber` de la copie (`VAULT`, appui 16) | élan dehors → réception accroupie dedans |
| 11 | `poser-planches` ×2 | 2 × 2,2 | bras (deux planches tenues), tronc ; puis `reparation` de la copie (2 à 3 coups) | ramassées au sol → plaquées sur le cadre → clouées (0 → 2 → 4) |
| 11 | `mains-entre-planches` (zombie dehors) | 1,1 | `arracher` de la copie, mains placées dans les jours de `plankPoses` | — |
| 12 | `recul-final` (pilote) | 2 | jambes, tronc | réparation → repos, recul de la fenêtre |

- **Saut par F4 (Q8)** : deux versions à comparer, par `?saut=ellipse|enjambe` :
  - ellipse du montage gardée (coupe de l'élan dehors à la réception dedans, `enjamber` de 0,55 à 1) ;
  - enjambement complet filmé de l'intérieur (+0,6 s au plan 10).
- **Planches tenues** : deux boîtes propres à la cinématique (1 appel), cachées quand la fenêtre du jeu montre ses planches.
- Durées : plan 11 + 0,5 s possible.

**Bilan des durées** : au plus +2,1 s (plans 3, 8, 10, 11), soit **78,6 s** au maximum, dans la fourchette de 75 à 80 s. Chaque changement sera signalé à sa partie.

### 13.6 Feu, fumée, ciel, campagne et brume : état réel
- **Feu de l'épave (P4)**, déjà en place depuis le lot 14a (`js/cinematique-page/carte.js`) :
  - `createFire` à flammes, deux foyers (moteur en 1686, 1666 ; cockpit en 1600, 1688), 64 flammes, 64 fumées, lueur au sol : 3 appels ;
  - courbe `feu` : plan 5, 0 puis 1 à l'impact (1,55 s) ; plans 6 à 9 : 1 ; plan 10 : 1 → 0,6 ; plan 11 : 0,6 → 0,3 ; plan 12 : 0,3 → 0 à 6 s ;
  - page : `setOptions({ particles: max(0,1, feu), glow: feu > 0,3 })`, flammes cachées sous 0,01 ;
  - **la fumée seule du jeu** (`feu-fumee-avion`, 64 particules, 1 appel, `feux.fumeeHelico` 0 / 0,5 / 1) paraît avec l'épave à l'impact et reste seule à la fin. En Faible, elle vaut 0 : aucune fumée au plan 12, comme dans le jeu.
  - **Ce qui manque** :
    - l'extinction ne fait que réduire le nombre de particules : les flammes gardent leur taille (`scale` fixé à la création). Proposition : un second feu plus petit (`scale` 0,6), en fondu enchaîné pendant les plans 10 et 11, un seul visible à la fois (3 appels au plus) ;
    - aucune lumière du feu sur les acteurs (`fire.js` n'en ajoute pas). Proposition (Q7) : une `PointLight` `--game-fire-edge` qui vacille par `rng.js`, en Moyen et Élevé, présente du début à la fin de la carte (nombre de lumières fixe : aucune recompilation), intensité suivant `feu`. À mesurer sur téléphone.
- **Fumée en piqué** (plan 4, vue extérieure) : aucune. Proposition : traînée propre à la cinématique, `js/core/cinematique/fumee.js` (pur : bouffées émises au capot dans le repère de l'avion, laissées derrière selon le `defilement` du plateau, `rng.js`, pas de 1/12 s), points dessinés comme `fire.js`, 48 bouffées, `--game-smoke`, 1 appel. En mouvement réduit, bouffées immobiles.
- **Ciel du crépuscule** (plans 1 à 4) :
  - existe : dôme de `vol.js` (sphère de 24 × 12, 528 triangles, 1 appel), dégradé par sommets entre trois jetons, lumière basse `--game-ciel-soleil`, `scene.fog` à la couleur de l'horizon ;
  - manque : disque et halo du soleil bas (2 quads, 1 appel), bandes de nuages basses (quads à transparence par sommet, 1 appel), assombrissement du plan 1 au plan 4 (couleurs interpolées selon t, pur) ;
  - jetons : passage de `--game-ciel-*` à **`--cine-ciel-*`** (Q9), avec `--game-campagne` → `--cine-campagne` et `--game-provisoire` → `--cine-provisoire`. Un nom en `--game-` dans `cinematique-jetons.css` pourrait un jour rencontrer un jeton du jeu.
- **Campagne** :
  - existe : plan de 60 000 de côté, texture d'herbe du jeu teintée `--game-campagne`, qui défile par décalage de texture ; ni relief, ni haie, motif répété visible ;
  - proposition : module pur `js/core/cinematique/campagne.js` (graine 1942) :
    - une tuile de 6 000 de côté : parcelles en couleurs de sommets (jetons `--cine-champ-1` à `4`), haies basses le long des parcelles, bosquets, une ferme ;
    - fusionnée en 3 × 3 tuiles (sol et volumes : 2 appels, ≤ 13 500 triangles), décalée modulo la tuile ;
    - plus une nappe de brume basse propre à la cinématique (1 appel).
- **Brume de la carte** :
  - plans 6 à 10 : `nappes: false` (seul `scene.fog`, proche 200 à 300, loin 1 400 à 2 000) ; les nappes du jeu (14, 46 et 110 de haut) sont faites pour la vue de dessus ;
  - manque : **voiles verticaux** pour les caméras basses. Proposition : module pur `js/core/cinematique/voiles.js` (positions et tailles par `rng.js` et données de plan `voiles: { nombre, distance: [min, max], hauteur }`) ; quads tournés vers la caméra autour de l'axe vertical, shader propre (bruit qui dérive comme `mist.js`, bords et pied adoucis, `--game-fog`, transparent, sans écriture de profondeur) ; tous fusionnés : 1 appel, ≤ 16 quads ; bruit immobile en mouvement réduit. Au plan 9, les voiles passent entre la caméra et les silhouettes.
  - Ce sont des maillages transparents de la scène : ni `filter`, ni post-traitement.

### 13.7 Copie figée : besoins et arrêts
- **Sang (partie D)** : `js/core/blood.js`, `js/game/blood-fx.js` et `data/game/blood.json` **ne sont pas dans la copie** (`jeu-source.json`). « Sang selon `blood.js` » les demande au moins pour `deathFor`, `burst`, `decalsAdd`, `settings` et `levelOf`. Leurs imports (`rng.js`, `vec.js`, `three`) sont déjà copiés.
  - **Fait (Q6, à la demande du propriétaire)** : `node scripts/copie-jeu.mjs <chemin de Z-Survival> 9835cab --ajouter js/core/blood.js,js/game/blood-fx.js,data/game/blood.json`, au **même commit** : les 106 autres fichiers sont inchangés, la copie compte 109 fichiers. Le script levait `ENOBUFS` sur `vendor/three/three.core.js` (sortie de plus de 1 Mio de `execFileSync`) : son tampon passe à 64 Mio.
- Tout le reste se fait par appel des fonctions exportées de la copie (§13.1), sans la modifier : `createV2Kit`, `buildEpochVariant`, `slotsWithEpoch`, `createPersoTexture`, `persoSpec`, `poseAt` et voisines, `createFire`, kit des armes (`coucher()`).
- `js/menu/avatar.js` reste une référence de style : rien n'en est copié ni importé.

### 13.8 Mesures et limites (partie A)
- Aucun changement de rendu dans cette partie : les mesures restent celles du lot 14a (§9 et §11). Au pire 49 appels et 29 935 triangles en Élevé, 53 appels et 22 747 triangles en Moyen (plan 9) ; 60 i/s au Moyen sur les téléphones du propriétaire.
- **Coût prévu au pire** (plan 7 ou 8, Élevé) : 2 gros plans (≈ 3 000 triangles, 4 appels chacun avec la lueur des yeux) à la place de 2 personnages riches, les voiles (1 appel), le second feu (3 appels), les planches tenues (1 appel) : environ 60 appels et 32 000 triangles, loin des plafonds (400 et 60 000).
- La liste des limites plan par plan affichée dans la page est inchangée (aucun code dans cette partie). Elle sera mise à jour à chaque partie suivante.

### 13.9 Points validés par le propriétaire
**Plan validé tel quel (29/11)** : Q1 à Q10 retenus comme proposés ; la copie du sang (Q6) est faite (§13.7).

| Point | Proposition |
|---|---|
| Q1 — Os nouveaux | Squelette étendu `cine-v2` en mémoire (13 os : mâchoire, yeux, paupières, sourcils, 3 blocs de doigts par main) et poseur propre `poserOs`, sans `setAnim`. |
| Q2 — Format | `data/cinematique/poses.json` (poses, gestes, prises) ; clés `geste`, `fondu`, `calques`, `visage`, `regard` dans la timeline. |
| Q3 — Visages | Planche de la partie B : A (avatars), B (détaillée), C (relief sculpté). |
| Q4 — Gros plan | Seuil de 5 % de la hauteur de l'écran, décision par segment de caméra, au plus 2 ; visage minimal au niveau normal. |
| Q5 — Camarade | Un seul personnage de genre zombie des plans 2 à 8 ; peau pâle au spasme ; yeux en fondu de 0,6 s (coupe en mouvement réduit). |
| Q6 — Copie | Ajout de `blood.js`, `blood-fx.js` et `blood.json` au commit `9835cab`, à demander avant la partie D. |
| Q7 — Lumière du feu | Une `PointLight` vacillante en Moyen et Élevé, sous réserve de la mesure sur téléphone. |
| Q8 — Saut F4 | Deux versions comparées à la partie E (`?saut=ellipse` ou `?saut=enjambe`). |
| Q9 — Jetons | `--game-ciel-*`, `--game-campagne` et `--game-provisoire` renommés en `--cine-*` (partie F, ou B si le propriétaire préfère). |
| Q10 — Durées | Au plus +2,1 s (plans 3, 8, 10, 11), soit 78,6 s ; chaque changement signalé. |

### 13.10 Partie B — planche des visages et du camarade zombie (réalisée)
Page technique **`planche-visages.html`** (`noindex`, chemins relatifs, mêmes règles que `cinematique.html`), liée depuis `index.html` et publiée avec le site.

| Fichier | Rôle |
|---|---|
| `js/core/cinematique/visages.js` | Pur. `lireChoixVisage`, `squeletteCine`, `validerPoses`, `validerVisages`, `piecesVisage`, `appliquerSang`, `varianteVisage`, `trianglesVariante`, `prise`, `poseNommee`, `poseVisage`, `etatTransition`, `fusionnerPoses`. |
| `js/core/cinematique/persos.js` | Pur. `validerPersos`, `variantePerso` (pilote et camarade, gros plan, normal riche ou simple), `ajouterVariantes`, `indiceTenue`. |
| `data/cinematique/poses.json` | Squelette étendu `cine-v2`, groupes d'os, prises des mains, expressions, pose `planche-mains`, transition des yeux. |
| `data/cinematique/visages.json` | Pièces des visages A, B, C, visage minimal du niveau normal, pièces communes du gros plan (oreilles, paupières, mains en 3 blocs), palette (jetons ou couleurs dérivées de jetons). |
| `data/cinematique/persos.json` | Pilote (epoque-A, standard, lampe) et camarade (epoque-C sur un squelette de genre zombie, bandage, tenues `humain` et `zombie`). |
| `data/cinematique/visages-choix.json` | Visage retenu (`A` pour l'instant) ; absent ou invalide : A. |
| `js/cinematique-page/poseur.js` | `creerPoseur(perso, corps)` : refait `setAngles` et les échelles du corps long sur les os du kit (squelette étendu compris), sans `setAnim`. |
| `js/cinematique-page/planche.js` | La planche. |

- **Jetons nouveaux** (`css/cinematique-jetons.css`) : `--cine-peau-camarade`, `--cine-bandage`, `--cine-bandage-sale`. Les autres couleurs sont des jetons de la copie ou des couleurs dérivées de deux jetons (`paletteColor` de la copie).
- **Écart avec le plan (§13.1)** : 16 os ajoutés au lieu de 13 (35 en tout). Les yeux ont un os par œil (`eyeL`, `eyeR`, `eyeZL`, `eyeZR`), sinon la mise à l'échelle rapprochait les deux yeux pendant la transition ; un os `zombie` porte la bouche ouverte, les joues creuses et la tache du menton du camarade (échelle 0 → 1 avec les yeux). Les pièces sur la tête sans côté (oreilles) sont écrites des deux côtés : `expandParts` ne fait le miroir que pour un os en `L`.
- **Paupières** : plaque qui tourne autour du centre de l'œil (0 : ouverte, rangée sous l'arcade ; 1,3 rad : close), présentes au gros plan seulement.
- **Planche** :
  - réglages : personnage (pilote, camarade humain, camarade zombie), visage (A, B, C ; le retenu est marqué), affichage (un seul, les trois visages, les trois personnages), vue (visage, buste, mains, en pied), niveau (gros plan, normal riche, normal simple), éclairage (cockpit au crépuscule, nuit de la carte), prise des mains (ouvertes, poings, manche, pistolet, à plat, griffe) ;
  - rotation (coupée en mouvement réduit, angle au curseur), transition des yeux jouable (paupières qui se ferment, peau pâle au spasme, yeux qui changent, paupières mi-closes ; coupe franche en mouvement réduit) et curseur des yeux ;
  - mesure : images par seconde, appels, triangles de la vue et de chaque personnage ; `?sang=0` (`levelOf` de `blood.js`) retire la tache du menton et passe celle du bandage en boue ;
  - accès de test `?test=1` : `window.__zsPlanche` (`getState`, `regler`, `transitionA`).
- **Mesures** (Chromium sans carte graphique, 667 × 375) :

  | Vue | Appels | Triangles de la vue | Triangles par personnage |
  |---|---|---|---|
  | Un gros plan | 3 | 2 536 à 2 940 | pilote A 2 476, B 2 696, C 2 488 ; camarade A 2 628, B 2 880, C 2 568 |
  | Trois gros plans (B, le plus lourd) | 9 | 8 636 | 2 696, 2 880, 2 880 |
  | Trois personnages, normal riche | 9 | 6 940 | 2 240, 2 260, 2 260 |
  | Trois personnages, normal simple | 9 | 3 076 | 952, 972, 972 |

  Chaque personnage coûte 3 appels : le corps, la lueur (lampe du pilote, yeux du camarade) et le proxy d'ombre. Tout est sous le budget du gros plan (3 000 triangles) et loin des plafonds de la vue. Les images par seconde de cette machine ne disent rien des téléphones.
- **Limites de la planche** :
  - chaque variante a son propre atlas dans le kit (la planche en charge une dizaine, 3,9 Mo en tout) ; la cinématique n'en chargera que deux par personnage (le visage retenu au gros plan, le normal) ;
  - le camarade humain est déjà un personnage de genre zombie : sa pose humaine (`repos`) est calculée avec un rig de genre joueur, ses bras restent ceux de la pose du pistolet du jeu ;
  - pas de bascule automatique gros plan / normal sur la planche (elle viendra avec les plans, partie C).
- **Tests** : `tests/unit/visages.test.js` (données valides, refus des entrées hostiles, fichier de choix, budgets, pilote et camarade, sang, pureté et déterminisme, prises, visage, transition, fusion) ; `tests/e2e/planche.spec.js` (chaque réglage sans erreur sous les budgets, transition, commandes, mouvement réduit, `?sang=0`, axe sans violation, aucune requête externe ni écriture). Copie figée inchangée (`copie-jeu.test.js`).
- **Limites affichées dans la page de la cinématique** : visage, yeux, bandage et camarade zombie renvoient à la planche et à leur partie d'intégration (C, D).
- **Arrêt** : le propriétaire choisit A, B ou C (`visages-choix.json`, ou en le disant) ; une Pull Request vers `main` permet de tester la planche sur téléphone.
- **Choix du propriétaire (29/11) : les visages du menu.** La variante A est refaite d'après le dessin exact de `js/menu/avatar.js` (commit `9835cab` de Z-Survival), reporté sur la tête du jeu (0,39 unité par pixel en largeur, 0,377 en hauteur, centre de la tête du portrait en (32, 28)) :
  - humain : deux points sombres (`--perso-sombre`, cx ±4,5, cy 30, rayon 1,6) et une bouche en sourire (de 28,5 à 35,5, creux à 37) ; **ni nez ni sourcils**, comme le menu ;
  - zombie : orbites sombres (cx 27 et 37, cy 29, 3,4 × 2,6 ; os `eyeZL` et `eyeZR` déplacés à ces centres), yeux luisants (`--perso-yeux`, rayon 1,6), bouche ouverte en dents de scie (de 26 à 37), coulure de sang au menton (`--sang-frais`, retirée à `?sang=0`) ; la tête penchée vient de la posture du marcheur ;
  - paupières cachées quand elles sont ouvertes (les avatars n'en ont pas) ; le zombie garde les yeux grands ouverts (`paupieresZombie` : 0) ;
  - visage minimal du niveau normal aligné sur le même dessin (points, sourire ; yeux luisants et bouche ouverte du zombie).
  - Triangles en gros plan : pilote 2 444, camarade 2 688 (≤ 3 000). `visages-choix.json` vaut `A` ; B et C restent sur la planche pour comparaison.

### 13.11 Partie C — cockpit, plans 2 à 4 (réalisée)
| Fichier | Rôle |
|---|---|
| `js/core/cinematique/poses.js` | Pur. Poses nommées (héritage `depuis`, miroir gauche → droite, mains par cinématique inverse : `mainVers`, `poignet`), gestes (`poseGeste` : clés, boucle, additif, bruit par `rng.js`, nul en mouvement réduit), `poseActeur` (mouvement, fondu, calques, mains remises sur leurs cibles, visage, peau), `erreursGestes`, `nomsMouvements`, `mainsActives`. |
| `js/core/cinematique/fumee.js` | Pur. `bouffees(tl, plan, t)` : traînée de fumée d'un avion (naissance à cadence fixe au point d'émission, puis l'air recule à la vitesse du plateau), `pointAvion`. |
| `js/core/cinematique/timeline.js` | Clés d'acteur `geste`, `fondu`, `calques`, `visage` ; `manche` de l'avion ; champ de plan `fumee` ; acteurs `cine` (pilote, camarade) et `visage` par défaut ; `acteurPlanA`. Même t → même état (mouvement en cours, précédent et fondu calculés depuis les clés). Mouvement réduit : yeux et paupières en coupe franche. |
| `js/core/cinematique/visages.js` | `fractionTete` (part de la hauteur de l'image occupée par une tête) et `choisirNiveaux` (seuil 5 %, au plus 2 gros plans). |
| `js/core/cinematique/avion.js` | Places sur l'assise des sièges (racine à 0,2 m du dossier) ; manche à part (pied, pivot vers l'avant, `poigneeManche`) ; manette des gaz (bloc gris). |
| `data/cinematique/poses.json` | Poses `assis`, `assis-commandes`, `assis-bandage`, `assis-affaisse`, `affaisse-crispe`, `assis-zombie`, `bond`, `agrippe`, `agrippe-mord`, `repousse`, `repousse-fort`, `pousse` ; gestes `pilotage` et `respiration-difficile` (calques), `tete-tombe`, `spasme`, `redresse-zombie`, `bond-cockpit`, `lutte-camarade`, `lutte-pilote`, `pousse-manche`. |
| `js/cinematique-page/persos-cine.js` | Chargement et validation des données, usine de personnages (kits de la copie, variantes, atlas du gros plan, yeux de zombie, peau), partagée par la planche et la cinématique. |
| `js/cinematique-page/acteurs.js` | Pilote et camarade de la cinématique dans **tous les plans** (deux exemplaires chacun : gros plan et normal), niveau décidé par segment de caméra, cibles des mains (manche, manette, épaules du pilote), manche de l'avion ; zombies du jeu inchangés. |
| `js/cinematique-page/vol.js` | Traînée de fumée (points, `--game-smoke`, 1 appel). |

- **Plans 1 et 2** : pilote assis aux commandes, main droite au manche, main gauche à la manette (cinématique inverse, écart mesuré : moins de 0,01 unité), calque de pilotage (regard et poignet) ; camarade assis, main droite sur le bandage de son avant-bras gauche, respiration difficile (calque irrégulier), expression de douleur, paupières lourdes.
- **Plan 3** : tête qui tombe (1 s), silence (paupières closes, plus de respiration), spasme à 3,2 s (bruit, doigts crispés, peau pâle à cet instant, secousse de caméra coupée en mouvement réduit), redressement et yeux qui changent de 3,4 à 4 s (coupe franche en mouvement réduit).
  - **Changement de cadrage** : de face (0 à 1 s), de profil au-dessus du rebord pendant la chute et le spasme (1 à 3,4 s), de face pour le regard du zombie (3,4 à 5 s). Les cadrages d'origine visaient des personnages debout.
- **Plan 4** : le camarade bondit du siège arrière (0,6 s) et agrippe les épaules du pilote, puis lutte en essayant de mordre ; le pilote se retourne et le repousse de la main gauche, la droite au manche ; à 2,6 s il est poussé en avant et le manche part à 24° (2,8 à 3 s) ; vue extérieure : piqué avec la traînée de fumée (dès 2,9 s, 30 bouffées par seconde, 2,1 s de vie).
- **Visages** : visage retenu (A, celui du menu) dans tous les plans ; gros plan ou normal par segment de caméra (8 instants entre deux clés : le niveau ne change qu'à une clé ou à une coupe). Le camarade du sol (plans 5 à 12) est le zombie : peau pâle, yeux luisants.
- **Retiré** : le bloc gris du bandage (acteur `bandage`), remplacé par la pièce du camarade. Les poses du sol (plans 5 à 12) restent celles de la copie, appliquées par le poseur (partie D et E).
- **Durées** : inchangées (76,5 s).
- **Mesures** (Chromium sans carte graphique, 667 × 375 ; maximum de 6 instants par plan) :

  | Plan | Élevé : appels / triangles | Moyen : appels / triangles |
  |---|---|---|
  | 1 | 14 / 5 508 | 14 / 2 932 |
  | 2 | 10 / 6 024 | 10 / 6 024 |
  | 3 | 10 / 6 024 | 10 / 6 024 |
  | 4 | 15 / 6 140 | 15 / 6 140 |
  | 5 à 8 | 30 à 45 / 13 121 à 18 111 | 24 à 39 / 14 765 à 19 895 |
  | 9 | 50 / 30 723 | 54 / 26 111 |
  | 10 à 12 | 39 à 44 / 17 571 à 18 625 | 31 à 36 / 17 903 à 19 781 |

  Les gros plans coûtent autant au Moyen qu'en Élevé (même atlas, même modèle) : le plafond reste loin (400 appels, 60 000 triangles). Le plus lourd reste le plan 9.
- **Limites affichées dans la page** : plans 2 à 4 : intérieur du cockpit, manche et manette en blocs gris ; son du moteur provisoire. Plans au sol : le camarade a la recette zombie et le visage du menu, mais encore les poses du joueur (partie D).
- **Limites connues** :
  - les cadrages des plans 3 et 4 sont refaits pour des personnages assis, à revoir sur téléphone ;
  - la main droite du pilote s'écarte un peu du manche quand il se retourne (bras tendu : environ 1,5 unité, 4 cm) ;
  - pas de lumière du feu ni de cockpit éclairé : lumières du plateau de vol inchangées ;
  - glissement des pieds sans objet dans ces plans (personnages assis).
- **Tests** : `tests/unit/poses.test.js` (données, héritage et miroir, mains au manche et au bandage, déterminisme et bruit nul en mouvement réduit, fondu, calques, visage, timeline des plans 2 à 4, mouvement réduit des yeux, fumée, bascule de niveau) ; `tests/e2e/cinematique.spec.js` (niveaux des visages, main au manche, peau du camarade, manche, fumée, budgets, déterminisme).

### 13.12 Partie D — au sol, plans 5 à 8 (réalisée)
| Fichier | Rôle |
|---|---|
| `js/core/cinematique/sang.js` | Pur. Sang selon `js/core/blood.js` de la copie : événements de la timeline (`evenementsSang`), gerbes (`burst`), particules au pas fixe de 1/30 s (`stepParticles`), gouttes et flaques (`impactDecals`, `decalsAdd`), effacement (`decalAlpha`), mort à l'opposé du tireur (`mortSang` = `deathFor`). Même t → même sang (tout se recalcule depuis les événements). |
| `js/cinematique-page/sang.js` | Rendu : particules (1 appel) et taches au sol (atlas `decalAtlas`, forme et opacité par instance, 1 appel), procédé de `blood-fx.js` sans son état. Niveau `?sang=0|reduit|1` (`levelOf`). |
| `js/core/cinematique/timeline.js` | Clé `objet` (Colt tenu), champ de plan `sang` (`{ t, type: touche | mort, acteur, tireur }`), `cine` aussi pour un zombie ; animations des deux genres de la copie pour un personnage de la cinématique. |
| `js/core/cinematique/poses.js` | Genre de l'animation de la copie selon le personnage ; objets tenus (`objets` de `poses.json`) validés ; marteau de la réparation caché par défaut (il paraissait dans les poses nouvelles, cockpit compris). |
| `js/cinematique-page/acteurs.js` | Camarade zombie de la cinématique au sol ; ordre des personnages selon leurs cibles (celui dont les mains vont aux épaules de l'autre est posé après lui) ; cible du Colt couché ; Colt du kit des armes (pose « main ») accroché à l'os de la main droite. |
| `data/cinematique/poses.json` | Poses et gestes du sol (ci-dessous), objet `colt` (main droite). |

- **Plan 6** : le pilote, penché hors du cockpit par le côté de l'aile arrachée (rebord à 22 unités : l'épave est à 22 par mètre, P1), s'extirpe (1,8 s : penché, mains vers l'herbe, chute), tombe dans l'herbe, reste sonné (calque de respiration et de tête), puis rampe loin du feu (animation `rampe` de la copie, genre zombie). Flammes de l'épave (P4) inchangées.
- **Plan 7** : le camarade sort de l'épave par le même rebord, aux membres cassés (coude gauche en hyperextension de 0,55 à 0,9 rad, hors de la plage `range` du jeu ; genou et cheville tordus ; tête cassée sur le côté ; jamais de démembrement), tombe à quatre pattes, se relève par à-coups (clés en coupe et bruit), boite vers le pilote (`marcheLente` de la copie et calque des membres cassés), saute sur lui ; lutte au sol (le zombie couché sur lui essaie de mordre, le pilote sur le dos le repousse aux épaules par cinématique inverse) ; coup de pied du pilote, le zombie est projeté sur le dos.
- **Plan 8** : le pilote rampe jusqu'au **vrai Colt couché** (`coucher()` de la copie), tend la main (cinématique inverse vers le Colt), le ramasse : le Colt couché disparaît, celui de la main paraît (**plus de changement de personnage** : `pilote-arme` n'est plus dans ce plan) ; coupe ; assis par terre, appuyé sur la main gauche, il tire trois fois (3,1, 3,7 et 4,3 s : recul du poignet et du buste) ; le zombie se relève du dos, boite vers lui, est touché deux fois (`touche`) puis tombe en arrière (`mortArriere`, celle que donne `deathFor`) ; sang selon `blood.js`. Aux plans 9 et 10, le camarade reste mort où il est tombé ; les taches restent puis s'effacent (durée de `blood.json`).
- **Glissement des pieds ≤ 15 %** : vitesse au sol de chaque marche (`marcheLente`) et reptation (`rampe`) calculée pour la foulée de la copie (`strides`) ; vérifié par `tests/unit/sol.test.js` (écart réel : moins de 1 %).
- **Cadrages refaits** (plans 6 à 8) pour la nouvelle mise en place : plan 6 plus large ; plan 7 pris de l'est (le pilote ne masque plus le zombie) ; plan 8, après la coupe, de côté (le pilote à gauche, le zombie à droite).
- **Durées** : inchangées (76,5 s).
- **Mesures** (Chromium sans carte graphique, 667 × 375 ; maximum de 6 instants par plan) :

  | Plan | Élevé : appels / triangles | Moyen : appels / triangles |
  |---|---|---|
  | 5 | 38 / 13 121 | 32 / 14 765 |
  | 6 | 31 / 15 165 | 25 / 16 949 |
  | 7 | 39 / 17 911 | 33 / 19 695 |
  | 8 | 40 / 17 905 | 34 / 19 689 |
  | 9 (le plus lourd) | 51 / 30 783 | 55 / 26 171 |

  Le sang ajoute au plus 2 appels et 2 × (particules + taches) triangles.
- **Limites affichées dans la page** : plan 8 : éclair et fumée des tirs absents (provisoire). Les limites « s'extirper », « membres cassés », « lutte », « coup de pied », « ramper », « ramasser », « tir au sol » et « camarade zombie » sont retirées.
- **Limites connues** :
  - les poses sont posées à la main (blocs), sans contact exact au sol : un genou ou une main peut flotter ou entrer de quelques unités dans l'herbe ;
  - le Colt est petit à l'écran (taille du jeu) et l'éclair des tirs manque ;
  - le retournement du pilote (ventre → assis) est caché par la coupe du plan 8 ;
  - aux plans 9 à 12, le pilote reste `pilote-arme` (pistolet du kit) : à remplacer par le Colt en main à la partie E.
- **Tests** : `tests/unit/sol.test.js` (poses et objet tenu, gestes des plans 6 à 8, Colt sans changement de personnage, mort selon `deathFor`, glissement des pieds, sang : événements, déterminisme, niveaux, taches qui restent puis s'effacent) ; `tests/e2e/cinematique.spec.js` (Colt en main, sang affiché puis gardé au plan 9, aucun sang à `?sang=0`, budgets).

### 13.13 Partie E — fuite et barricade, plans 9 à 12 (réalisée)
| Fichier | Rôle |
|---|---|
| `js/core/cinematique/timeline.js` | **Variantes** de la timeline (`variantes: { nom: { idDePlan: plan } }`, option `variante` de `validerTimeline`) ; objet tenu `planches`. |
| `js/cinematique-page/main.js` | `?saut=enjambe` : variante `saut-enjambe` ; sinon l'ellipse du montage. État de test : `variante`. |
| `js/cinematique-page/acteurs.js` | Gestes de la cinématique aussi pour les personnages du jeu (silhouettes : poseur et contexte créés au premier geste) ; objets tenus génériques (Colt, deux planches au jeton `--game-plank`). |
| `data/cinematique/poses.json` | Poses `z-couche`, `z-genou`, `z-penche`, `z-debout`, `planches-bas`, `planches-haut`, `planches-plaque` ; gestes `se-redresser`, `bras-course` (calque), `pose-planches` ; objet `planches` (os `chest`, mains sur leurs bouts par cinématique inverse). |

- **Colt gardé** : `pilote-arme` (pistolet du kit) disparaît de la timeline ; le pilote garde le Colt ramassé au plan 8 (clé `objet`), le pose pendant la barricade (plan 11) et le reprend au plan 12.
- **Plan 9** : chaque silhouette, couchée dans la brume (fin de `mortAvant`), se redresse en 1,6 s (à genoux, buste penché, tête en dernier ; bruit léger) puis avance à une allure du jeu (`marcheLente` ou `marche`, vitesses inchangées depuis le lot 14a).
- **Plan 10** : vraie course (`course` de la copie, foulée de 78 ; calque de bras humains pliés), caméra qui suit le coureur (deux clés de plus).
  - **Ellipse (par défaut)** : coupe de l'élan dehors à la réception dedans : fin du geste `enjamber` de la copie (phase 0,6 → 1, appui de 16), puis le pilote se retourne vers la fenêtre.
  - **Variante `saut-enjambe`** (`?saut=enjambe`, +0,6 s : 77,1 s) : il court jusqu'au pied de F4 et l'enjambe en entier (`enjamber` de 0 à 1 en 1,2 s, à travers le mur), filmé de l'intérieur après une coupe à 3,65 s. À comparer, puis à choisir (Q8).
- **Plan 11** : deux planches par geste (retours 2) : il les ramasse (penché), les lève, les plaque sur F4 (`pose-planches`, 0,85 s), elles paraissent sur la fenêtre et quittent ses mains, puis il les cloue (`reparation` de la copie, marteau visible, témoin de réparation) ; deux fois (0 → 2 → 4). Le zombie de la fenêtre n'avance qu'en paraissant (2,6 s), puis arrache, les bras passés entre les planches.
- **Plan 12** : il finit de clouer, recule de la fenêtre à reculons (`marche` du joueur, phase qui décroît) et reprend le Colt ; montée de la caméra inchangée (partie F).
- **Glissement des pieds ≤ 15 %** : toutes les marches et courses des plans 9 à 12, dans les deux variantes (silhouettes, pilote, zombie de la fenêtre), vérifiées par `tests/unit/fuite.test.js` ; le zombie de la fenêtre, qui avançait déjà caché, est corrigé.
- **Durées** : inchangées (76,5 s) ; 77,1 s dans la variante `saut-enjambe`.
- **Mesures** (Chromium sans carte graphique, 667 × 375 ; maximum de 6 instants par plan) :

  | Plan | Élevé : appels / triangles | Moyen : appels / triangles |
  |---|---|---|
  | 9 | 51 / 30 879 | 56 / 26 387 |
  | 10 | 37 / 18 273 | 35 / 20 057 |
  | 11 | 40 / 17 607 | 32 / 17 939 |
  | 12 | 45 / 18 841 | 35 / 19 169 |
- **Limites affichées dans la page** : plan 9 : écho des tirs absent (son, lot 14c) ; plan 11 : deux planches par geste (propre à la cinématique) ; plan 12 : fin selon le contexte (lot 14d). Les limites « se redresser », « course », « saut » et « mains entre les planches » sont retirées.
- **Limites connues** :
  - les planches tenues sont portées devant la poitrine, à hauteur fixe (pas levées au-dessus des épaules) ;
  - l'ouverture de F4 est basse (de 16 à 44 unités) : les mains du zombie passent près du linteau ;
  - le Colt est rangé pendant la barricade sans geste pour le ranger ni le reprendre.
- **Tests** : `tests/unit/fuite.test.js` (variantes, silhouettes, course, ellipse et enjambement, planches, zombie de la fenêtre, recul, glissement des pieds) ; `tests/e2e/cinematique.spec.js` (Colt gardé, planches tenues puis posées, silhouettes, variante `?saut=enjambe`, budgets).

### 13.14 Partie F — décor, finitions et bilan (réalisée)
| Fichier | Rôle |
|---|---|
| `js/core/cinematique/decor.js` | Pur. `campagne` (tuile de bocage : parcelles, haies, bosquets arrondis, couleurs en jetons), `crepuscule` (avancée du couchant), `voilesPlan` (voiles de brume d'un plan), `lueurFeu` (vacillement de la lumière du feu). |
| `js/cinematique-page/vol.js` | Couchant qui s'éteint du plan 1 au plan 4 (dôme et brume), soleil bas et bandes de nuages (1 appel), campagne en 3 × 3 tuiles qui défile (1 appel). |
| `js/cinematique-page/carte.js` | Voiles de brume verticaux (1 appel, bruit qui dérive selon t, immobile en mouvement réduit) ; lumière du feu (Moyen et Élevé) ; second feu plus petit pour l'extinction (fondu enchaîné, plans 10 et 11). |
| `js/cinematique-page/main.js` | Ombres figées (`shadowMap.autoUpdate` coupé) pendant la montée de la caméra du plan 12. |
| `js/core/cinematique/timeline.js` | Champs de plan `voiles` et `ombresFigees`. |
| `css/cinematique-jetons.css` | Jetons renommés en `--cine-*` (Q9) ; jetons nouveaux du couchant, du soleil, des nuages, des parcelles et des haies. |

- **Ciel du crépuscule** (plans 1 à 4) : dôme et brume passent de `--cine-ciel-haut`/`--cine-ciel-horizon` à leurs teintes « tard » ; soleil bas (disque et halo, derrière la caméra, d'où vient la lumière) ; bandes de nuages tout autour de l'horizon.
- **Campagne** : bocage (parcelles de 4 teintes, haies, bosquets) sous la brume ; la limite « campagne sans relief » est retirée.
- **Voiles de brume verticaux** : plans 6 à 10 (8 à 12 voiles, de 150 à 900 unités de la caméra) ; au plan 9 ils passent entre la caméra et les silhouettes.
- **Feu** : lumière orangée sur les personnages pendant que l'épave brûle (Moyen et Élevé), extinction en deux feux jusqu'à la fumée seule du jeu au plan 12 (P4).
- **Plan 12 en Élevé** : ombres figées dès 0,5 s (la passe d'ombre n'est plus refaite pendant la montée) ; les lumières des lampes restent (les retirer recompilerait les matières). Mesure à refaire sur les téléphones du propriétaire.
- **Mesures finales** (Chromium sans carte graphique, 667 × 375 ; maximum de 6 instants par plan) :

  | Plan | Élevé : appels / triangles | Moyen : appels / triangles |
  |---|---|---|
  | 1 à 4 | 13 à 18 / 11 576 à 12 208 | 13 à 18 / 9 000 à 12 208 |
  | 5 à 8 | 32 à 41 / 13 121 à 17 943 | 26 à 35 / 14 765 à 19 727 |
  | 9 | 52 / 30 911 | 57 / 26 419 |
  | 10 à 12 | 39 à 42 / 17 607 à 18 361 | 32 à 38 / 17 881 à 20 089 |

  Plafonds : 400 appels, 60 000 triangles. Les images par seconde de cette machine ne disent rien des téléphones : la mesure du propriétaire reste à faire (Moyen visé à 60 i/s).
- **Tests** : `tests/unit/decor.test.js` ; `tests/e2e/cinematique.spec.js` (couchant, campagne, voiles, lumière du feu, petit feu, ombres figées).

## 14. Lot 14c — sons de la cinématique (relevé et plan)
Branche `lot-14c`, partie de `lot-14b` (`5fe252b`) : les sons s'appuient sur les gestes et les plans du lot 14b. Lot fait à la suite du 14b à la demande du propriétaire (« fais tous les prochains lots »), sans arrêt de validation entre les parties ; tout reste **provisoire**.

### 14.1 Relevé
- **Moteur de synthèse de la copie** (`js/core/synth.js`, pur) : recettes en couches `osc` (sinus, triangle, scie, carré ; hauteur balayée, vibrato, modulation d'amplitude), `noise` (blanc, rose, brun ; filtres biquad balayés), `ring` (partiels résonants), `voice` (formants) ; post-traitement : saturation, réverbération de Schroeder (`post.reverb`), pic et niveau cibles, bouclage par fondu enchaîné ; 10 s au plus par recette ; mêmes entrées → mêmes échantillons. Rendu par tranches : `planSounds` et `renderSounds` (`js/game/sound-loader.js`).
- **Lecteur de la page** (`js/cinematique-page/sons.js`, lot 14a) : sons du jeu (`data/game/sounds.json`) et du menu (`data/menu/sons.json`), calculés au chargement, joués après le premier geste, arrêtés net à la pause et au déplacement de la tête de lecture ; événements ponctuels seulement (un son long n'est pas repris si l'on se place au milieu).
- **Manquants** (§3) : moteur et hélice, montée du moteur, piqué, crash, sifflement d'oreilles, écho des tirs, lutte, musique.

### 14.2 Plan
- **Recettes nouvelles en données** : `data/cinematique/sons.json` (format des recettes de `sounds.json`, identifiants `cine-*`), rendues par le moteur de la copie ; rien dans `js/core/`.
- **Timeline** : source `cine` ; champs `duree` (son long, en boucle si la recette boucle) et `fondu` (fin adoucie) ; `sonsActifsA(tl, t)` (pur) donne les sons longs en cours à un temps donné et leur décalage, pour les reprendre après un déplacement de la tête de lecture ou une reprise de la lecture.
- **Sons** : `cine-moteur` (boucle : bourdon de V12, battement de l'hélice), `cine-moteur-montee`, `cine-pique` (sifflement qui monte, souffle), `cine-crash` (choc, métal, grondement, réverbération), `cine-sifflement` (acouphène après le crash, monde étouffé), `cine-echo-tir` (échos du tir sur le bâtiment, réverbération longue), `cine-lutte` (frottements et souffles, 3 variantes), `cine-musique` (boucle sombre de 10 s, à partir du plan 9).
- Les sons du menu du crash (P10) sont remplacés par `cine-crash` ; le vent provisoire du moteur est remplacé par `cine-moteur`.
- **Tests** : recettes valides et déterministes (pic sous le plafond, durée ≤ 10 s, boucles), chaque son `cine` de la timeline existe, `sonsActifsA` pur, aucun son avant le premier geste (e2e).

### 14.3 Partie B — sons de la cinématique (réalisée)
- **Fichiers** : `data/cinematique/sons.json` (8 recettes `cine-*`) ; `js/core/cinematique/timeline.js` (source `cine`, `duree`, `fondu`, `sonsActifsA`) ; `js/cinematique-page/sons.js` (recettes propres rendues en premier, boucle, décalage, fin en fondu) ; `js/cinematique-page/main.js` (sons longs repris à la lecture et après un déplacement de la tête de lecture en lecture).
- **Placement** :

  | Moment | Son |
  |---|---|
  | Plans 1 à 4 (jusqu'à la coupe extérieure, 20,5 s) | `cine-moteur` (boucle) |
  | Plan 4 | `cine-lutte` ×3, `cine-moteur-montee` (manche en avant), `cine-pique` (3,5 s) |
  | Plan 5 | `cine-crash` (remplace les sons du menu, P10), `cine-sifflement` (6 s, déborde sur le plan 6) |
  | Plans 6 à 9 | `ambiance-feu` du jeu en une seule boucle de 27 s |
  | Plan 7 | `cine-lutte` ×3 (lutte au sol) |
  | Plan 8 | `cine-echo-tir` après chaque tir |
  | Plans 9 à 12 | `cine-musique` (boucle sombre, 28,5 s, fondu de 3 s) |

  Les autres sons (voix des zombies, pas, planches, tirs, cœur, annonce) restent ceux du jeu.
- **Limites affichées** : « son du moteur : vent » et « écho des tirs absent » retirées ; une limite générale au plan 1 : sons de la cinématique et du jeu, provisoires.
- **Calcul** : environ 0,6 s de plus au chargement (8 recettes, mesure sur cette machine).
- **Tests** : `tests/unit/sons.test.js` (recettes valides, déterministes, sous le plafond, boucles ; placement ; `sonsActifsA` pur) ; e2e : aucun son avant le geste, moteur repris à sa place après « Lecture ».
- **Limites connues** : recettes écrites sans écoute (aucun haut-parleur ici) : timbres et niveaux à juger par le propriétaire ; la musique est une boucle de 10 s (accord tenu), pas une composition.

## 15. Lot 14e — mode capture et version YouTube (relevé et plan)
Branche `lot-14e`, partie de `lot-14c` (`fb77acf`). Fait à la suite, à la demande du propriétaire ; tout reste **provisoire**.

### 15.1 Relevé
- La page joue en temps réel (horloge de la page) : le grain, le feu (`createFire.update(dt)`), la brume du jeu avancent avec le temps réel ; une capture image par image doit leur donner un pas fixe.
- Les sons sont calculés dans la page (échantillons) puis joués par Web Audio : pour une vidéo, il faut le mélange complet hors temps réel.
- P8 : « la version YouTube pourra être raccourcie au lot 14e ». La fin actuelle (plan 12) est celle du premier lancement : la caméra monte jusqu'à la vue du jeu, qui n'a pas de sens hors du jeu.

### 15.2 Plan
- **Variante `youtube`** de la timeline (mécanisme des variantes du lot 14b-E) : plan 12 remplacé par une fin pour la vidéo (la caméra recule de la fenêtre, fondu au noir, carton de titre « Z-SURVIVAL » en texte de `data/i18n/cinematique.json`), 8 s au lieu de 10. Champ de plan `titre` (clé i18n, courbe d'opacité), pur.
- **Mode capture** (`?capture=1`) : commandes masquées, taille de rendu fixée (`?largeur=1920&hauteur=1080`), aucune avance par l'horloge ; accès `window.__zsCapture` : `image(i)` rend l'image i au temps i / fps (pas fixe pour le feu et le grain) et renvoie un PNG, `audio()` renvoie le mélange complet en WAV.
- **Mélange pur** : `js/core/cinematique/mixage.js` (événements de la timeline, échantillons, gain, boucle et durée, fondu de fin) → échantillons ; même entrée → même mélange.
- **Script** : `scripts/capture.mjs` (Playwright, outil de développement) : écrit les images et le WAV dans un dossier, puis affiche la commande ffmpeg pour assembler la vidéo (ffmpeg n'est pas une dépendance).
- **Tests** : mélange pur ; variante `youtube` valide ; e2e : mode capture (image PNG, WAV, commandes masquées, déterminisme d'une image).

### 15.3 Partie B — mode capture et version YouTube (réalisée)
- **Fichiers** : `js/core/cinematique/mixage.js` (pur : `mixer`, `wav`) ; `js/core/cinematique/timeline.js` (champ de plan `titre`, état `titre`) ; variante `youtube` dans `data/cinematique/niveau-1.json` ; `cinematique.html` et `css/cinematique.css` (carton de titre, mode capture) ; `js/cinematique-page/main.js` (`?capture=1`, `?fps=`, `?version=youtube`, `window.__zsCapture`) ; `js/cinematique-page/sons.js` (`mixage`) ; `scripts/capture.mjs`.
- **Version YouTube** (`?version=youtube`) : plan 12 remplacé (8 s) : la caméra recule de la fenêtre barricadée, fondu au noir à 4,5-6 s, titre « Z-SURVIVAL » de 5,6 à 6,4 s ; 74,5 s en tout ; sans l'annonce de vague du jeu. Le titre est du texte (i18n), sans logo ni insigne.
- **Mode capture** (`?capture=1&fps=30`) : commandes, mesure et messages masqués ; l'image ne bouge que sur demande (`__zsCapture.aller(i)`, temps i / fps, pas fixe pour le feu, la brume et le grain quand les images se suivent) ; `__zsCapture.audio()` rend le mélange complet (WAV mono 16 bits, 44 100 Hz).
- **Script** : `node scripts/capture.mjs --version youtube --fps 30 --taille 1920x1080 --gfx eleve` écrit `captures/youtube-30/img-00000.png…` et `son.wav` (dossier ignoré par Git), puis affiche la commande ffmpeg ; options `--de` et `--a` pour une partie seulement.
- **Essai** : capture complète en 854 × 480 au préréglage Moyen et vidéo assemblée par ffmpeg dans cet environnement (envoyée au propriétaire).
- **Tests** : `tests/unit/capture.test.js` (variante YouTube, titre, mélange pur, WAV) ; e2e : mode capture (commandes masquées, images, titre, son complet).
- **Limites** : la capture rend en logiciel ici (lente) ; sur une machine avec carte graphique, compter quelques minutes en 1080p. Le feu et la brume ne sont exacts qu'en capture continue (une image isolée après un saut n'a pas leur historique).
