// Lot 14b (partie E) : fuite et barricade, plans 9 à 12 — silhouettes qui se redressent dans la brume, vraie course, saut par la fenêtre F4
// (ellipse du montage ou enjambement complet : variante « saut-enjambe »), deux planches par geste, mains entre les planches ; Colt gardé.
// Glissement des pieds ≤ 15 % pour toutes les marches et courses de ces plans.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { nomsMouvements, resoudrePose } from '../../js/core/cinematique/poses.js';
import { validerPoses } from '../../js/core/cinematique/visages.js';
import { etatA, validerTimeline } from '../../js/core/cinematique/timeline.js';
import { LOCOMOTION } from '../../js/core/pose-v2.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const posesJeu = lire('data/game/poses-v2.json');
const posesCine = validerPoses(lire('data/cinematique/poses.json'), posesJeu.skeletons).valeur;
const brut = lire('data/cinematique/niveau-1.json');
const mouvements = nomsMouvements(posesCine);
const tl = validerTimeline(brut, { mouvements }).valeur;
const tlE = validerTimeline(brut, { mouvements, variante: 'saut-enjambe' }).valeur;
const acteur = (l, t, id) => etatA(l, t).acteurs.find((a) => a.id === id);
const debut = (l, i) => l.plans[i].debut;
const MUR_F4 = 1940; // y du mur nord de la salle de départ (fenêtre F4, Docs/ref/cinematique.md §1)

describe('variantes de la timeline (saut par F4)', () => {
  it('ellipse par défaut (76,5 s) ; variante « saut-enjambe » (+0,6 s au plan 10) ; variante inconnue refusée', () => {
    expect(tl).toMatchObject({ duree: 76.5, variante: null });
    expect(tl.variantes).toEqual(expect.arrayContaining(['saut-enjambe', 'youtube']));
    expect(tlE).toMatchObject({ duree: 77.1, variante: 'saut-enjambe' });
    expect(tlE.plans[9].duree).toBe(6.6);
    expect(tlE.plans.map((p) => p.id)).toEqual(tl.plans.map((p) => p.id));
    expect(validerTimeline(brut, { mouvements, variante: 'secret' }).ok).toBe(false);
    const j = JSON.parse(JSON.stringify(brut));
    j.variantes.x = { 'p99-rien': { id: 'p99-rien' } };
    expect(validerTimeline(j, { mouvements }).ok).toBe(false);
  });
});

describe('plans 9 à 12', () => {
  it('plan 9 : chaque silhouette est couchée, se redresse (1,6 s), puis avance à une allure du jeu', () => {
    const d = debut(tl, 8);
    for (const [id, cles] of Object.entries(brut.plans[8].acteurs)) {
      if (!id.startsWith('silhouette-')) continue;
      const marche = cles.find((k) => LOCOMOTION.includes(k.pose));
      expect(acteur(tl, d + 0.1, id).geste, id).toBe('z-couche');
      expect(acteur(tl, d + marche.t - 0.8, id).geste, id).toBe('se-redresser');
      expect(acteur(tl, d + marche.t + 0.5, id).pose, id).toBe(marche.pose);
    }
    expect(acteur(tl, d + 1, 'pilote').objet).toBe('colt');
  });

  it('plan 10 : vraie course (course de la copie, bras humains) ; ellipse : réception à l\'intérieur ; variante : enjambement complet à travers F4', () => {
    const d = debut(tl, 9);
    expect(acteur(tl, d + 1, 'pilote')).toMatchObject({ pose: 'course', calques: [{ geste: 'bras-course' }], objet: 'colt' });
    const recep = acteur(tl, d + 4.3, 'pilote');
    expect(recep.pose).toBe('enjamber');
    expect(recep.phase).toBeGreaterThan(0.6);
    expect(recep.position[1]).toBeGreaterThan(MUR_F4);
    const dE = debut(tlE, 9);
    const avant = acteur(tlE, dE + 4.05, 'pilote');
    const apres = acteur(tlE, dE + 5.1, 'pilote');
    expect(avant.pose).toBe('enjamber');
    expect(avant.position[1]).toBeLessThan(MUR_F4);
    expect(apres.position[1]).toBeGreaterThan(MUR_F4);
    expect(apres.phase).toBeGreaterThan(avant.phase);
  });

  it('plan 11 : deux planches par geste (ramassées, levées, plaquées) puis clouées ; les planches tenues disparaissent quand elles sont posées ; mains du zombie entre les planches', () => {
    const d = debut(tl, 10);
    expect(acteur(tl, d + 0.4, 'pilote')).toMatchObject({ geste: 'pose-planches', objet: 'planches' });
    expect(etatA(tl, d + 0.4).fenetre.planches).toBe(0);
    expect(acteur(tl, d + 1.2, 'pilote')).toMatchObject({ pose: 'reparation', objet: null });
    expect(etatA(tl, d + 1.2).fenetre.planches).toBe(2);
    expect(acteur(tl, d + 2.2, 'pilote')).toMatchObject({ geste: 'pose-planches', objet: 'planches' });
    expect(etatA(tl, d + 3).fenetre.planches).toBe(4);
    expect(posesCine.objets.planches).toMatchObject({ os: 'chest', planches: 2 });
    expect(resoudrePose(posesCine, 'planches-bas').mains.L).toMatchObject({ os: 'chest' });
    const z = acteur(tl, d + 4, 'zombie-fenetre');
    expect(z.pose).toBe('arracher');
    expect(MUR_F4 - z.position[1]).toBeLessThan(16);
  });

  it('plan 12 : il finit de clouer puis recule de la fenêtre (marche à reculons), Colt repris', () => {
    const d = debut(tl, 11);
    expect(acteur(tl, d + 1, 'pilote').pose).toBe('reparation');
    const r = acteur(tl, d + 3, 'pilote');
    expect(r).toMatchObject({ pose: 'marche', objet: 'colt' });
    expect(acteur(tl, d + 3.5, 'pilote').phase).toBeLessThan(r.phase);
  });

  it('glissement des pieds ≤ 15 % : chaque marche et course des plans 9 à 12 (les deux variantes) suit la foulée de la copie', () => {
    const s = posesJeu.strides;
    let n = 0;
    for (const l of [tl, tlE]) {
      for (const i of [8, 9, 10, 11]) {
        const plan = l.plans[i];
        for (const [id, cles] of Object.entries(plan.acteurs)) {
          const def = l.acteurs[id];
          for (const [k, c] of cles.entries()) {
            if (!LOCOMOTION.includes(c.pose) || !Number.isFinite(c.vitesse)) continue;
            const fin = cles.slice(k + 1).find((x) => x.position);
            if (!fin) continue;
            const a = acteur(l, plan.debut + c.t + 1e-6, id).position;
            const v = Math.hypot(fin.position[0] - a[0], fin.position[1] - a[1]) / (fin.t - c.t);
            const foulee = c.pose === 'course' ? s.course : c.pose === 'marche' && def.modele === 'perso' ? s.joueur : s[c.pose];
            expect(Math.abs(v / (Math.abs(c.vitesse) * foulee) - 1), `${plan.id} ${id} ${c.t}`).toBeLessThanOrEqual(0.15);
            n += 1;
          }
        }
      }
    }
    expect(n).toBeGreaterThanOrEqual(20);
  });
});
