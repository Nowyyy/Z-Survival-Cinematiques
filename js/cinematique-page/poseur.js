// Lot 14b (partie B) — Poseur d'os des personnages de la cinématique (Docs/ref/cinematique.md §13.1, Q1) : applique une pose { angles, offsets,
// scales } aux os d'un personnage du kit v2 (js/game/character-v2.js de la copie, jamais modifié), exactement comme setAngles et show de ce
// fichier (rotation absente : nulle ; position : repos + décalage ; échelle : celle de la pose × échelles du corps long), sans passer par
// setAnim. Les os viennent de perso.body.skeleton.bones (nommés par l'identifiant d'articulation), os du squelette étendu compris.
import { echellesCorps } from '../core/gabarit.js';

export function creerPoseur(perso, corps) {
  const bones = perso.body.skeleton.bones;
  const repos = bones.map((b) => [b.position.x, b.position.y, b.position.z]);
  const echelles = echellesCorps(corps);
  return {
    os: bones,
    poser(pose) {
      const angles = pose?.angles ?? {};
      const offsets = pose?.offsets ?? {};
      const scales = pose?.scales ?? {};
      for (let i = 0; i < bones.length; i += 1) {
        const b = bones[i];
        const a = angles[b.name];
        if (a) b.rotation.set(a[0], a[1], a[2]);
        else b.rotation.set(0, 0, 0);
        const o = offsets[b.name];
        const r = repos[i];
        b.position.set(r[0] + (o ? o[0] : 0), r[1] + (o ? o[1] : 0), r[2] + (o ? o[2] : 0));
        b.scale.setScalar((Number.isFinite(scales[b.name]) ? scales[b.name] : 1) * (echelles[b.name] ?? 1));
      }
    },
  };
}
