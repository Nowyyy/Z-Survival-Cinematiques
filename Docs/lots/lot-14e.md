# Lot 14e — Mode capture et version YouTube (branche `lot-14e`, partie de `lot-14c`)

- **Base** : `lot-14c` `fb77acf` (fait à la suite, à la demande du propriétaire).
- **Commits** : A (relevé et plan, fiche §15.1-15.2) ; B (capture, version YouTube et bilan, fiche §15.3).
- **Copie figée** : inchangée.

## Livré
- Variante `youtube` (74,5 s) : fin pour la vidéo (recul, fondu au noir, titre « Z-SURVIVAL »).
- Mode capture `?capture=1` : images rendues au pas fixe sur demande, son complet mélangé hors temps réel (pur), commandes masquées.
- `scripts/capture.mjs` : images PNG et WAV, commande ffmpeg affichée.

## Vérifications
- `npm run lint`, `npm test` (dont `capture.test.js`), `npm run test:e2e` (mode capture et version YouTube).
- Capture complète essayée ici (854 × 480, Moyen) et assemblée en MP4 par ffmpeg.

## À faire par le propriétaire
- Regarder la vidéo d'essai ; choisir la durée et la fin de la version YouTube ; lancer la capture en 1080p sur sa machine.
