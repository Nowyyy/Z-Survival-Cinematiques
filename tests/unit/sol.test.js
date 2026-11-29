// Lot 14b (partie D) : au sol, plans 5 à 8 — sortie de l'épave, camarade zombie aux membres cassés, lutte et coup de pied, Colt ramassé, tirs
// au sol, sang selon blood.js de la copie (js/core/cinematique/sang.js). Glissement des pieds ≤ 15 % (marche et reptation), pureté, déterminisme.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { erreursGestes, nomsMouvements, resoudrePose } from '../../js/core/cinematique/poses.js';
import { squeletteCine, validerPoses } from '../../js/core/cinematique/visages.js';
import { etatA, validerTimeline } from '../../js/core/cinematique/timeline.js';
import { etatSang, evenementsSang, mortSang } from '../../js/core/cinematique/sang.js';
import { LOCOMOTION } from '../../js/core/pose-v2.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const posesJeu = lire('data/game/poses-v2.json');
const posesCine = validerPoses(lire('data/cinematique/poses.json'), posesJeu.skeletons).valeur;
const os = squeletteCine(posesJeu.skeletons, posesCine)['cine-v2'].joints.map((j) => j.id);
const brut = lire('data/cinematique/niveau-1.json');
const tl = validerTimeline(brut, { mouvements: nomsMouvements(posesCine) }).valeur;
const cfg = lire('data/game/blood.json');
const acteur = (t, id) => etatA(tl, t).acteurs.find((a) => a.id === id);
const debut = (i) => tl.plans[i].debut;

describe('poses du sol (data/cinematique/poses.json)', () => {
  it('poses, gestes et objet tenu valides ; Colt tenu à la main droite', () => {
    expect(erreursGestes(posesCine, os)).toEqual([]);
    expect(posesCine.objets.colt.os).toBe('wristR');
    for (const g of ['extirpe', 'sortie-brisee', 'relevage-casse', 'saut-zombie', 'lutte-sol-zombie', 'lutte-sol-pilote', 'coup-pied', 'projete', 'ramasser', 'tir-sol']) expect(posesCine.gestes[g], g).toBeTruthy();
    // Membres cassés : coude en hyperextension (hors de la plage du jeu, signalé dans la fiche), jamais de démembrement (aucune échelle nulle).
    expect(resoudrePose(posesCine, 'quatre-pattes-casse').angles.elbowL[0]).toBeGreaterThan(0.05);
    expect(JSON.stringify(posesCine.poses)).not.toMatch(/"scales"/);
    expect(resoudrePose(posesCine, 'tend-main').mains.R.cible).toBe('colt');
    expect(resoudrePose(posesCine, 'dos-repousse').mains.L.cible).toBe('epauleG');
  });
});

describe('timeline au sol (plans 5 à 8)', () => {
  it('plan 6 : le pilote s\'extirpe par le côté de l\'aile arrachée, tombe dans l\'herbe, sonné, puis rampe loin du feu', () => {
    expect(acteur(debut(5) + 0.5, 'pilote')).toMatchObject({ geste: 'sort-rebord' });
    expect(acteur(debut(5) + 0.5, 'pilote').position[2]).toBe(22);
    expect(acteur(debut(5) + 2, 'pilote').geste).toBe('extirpe');
    expect(acteur(debut(5) + 3.5, 'pilote')).toMatchObject({ pose: 'terre', calques: [{ geste: 'sonne' }] });
    expect(acteur(debut(5) + 5, 'pilote').pose).toBe('rampe');
    expect(etatA(tl, debut(5) + 3).feu).toBe(1);
  });

  it('plan 7 : le camarade sort aux membres cassés, se relève, boite, saute sur le pilote ; lutte au sol ; coup de pied, il est projeté', () => {
    const d = debut(6);
    expect(acteur(d + 0.5, 'camarade').visible).toBe(false);
    expect(acteur(d + 1.5, 'camarade')).toMatchObject({ visible: true, geste: 'sortie-brisee' });
    expect(acteur(d + 3.5, 'camarade').geste).toBe('relevage-casse');
    expect(acteur(d + 4.3, 'camarade')).toMatchObject({ pose: 'marcheLente', calques: [{ geste: 'membres-casses' }] });
    expect(acteur(d + 4.7, 'camarade').geste).toBe('saut-zombie');
    expect(acteur(d + 5.5, 'camarade').geste).toBe('lutte-sol-zombie');
    expect(acteur(d + 5.5, 'pilote').geste).toBe('lutte-sol-pilote');
    expect(acteur(d + 6.3, 'pilote').geste).toBe('coup-pied');
    expect(acteur(d + 6.6, 'camarade').geste).toBe('projete');
  });

  it('plan 8 : le pilote rampe jusqu\'au Colt couché, le ramasse (plus de changement de personnage), tire trois fois assis ; le zombie tombe', () => {
    const d = debut(7);
    expect(acteur(d + 1, 'pilote').pose).toBe('rampe');
    expect(acteur(d + 2.3, 'pilote').geste).toBe('ramasser');
    expect(acteur(d + 2.5, 'pilote').objet).toBe(null);
    expect(acteur(d + 2.5, 'colt').visible).toBe(true);
    expect(acteur(d + 2.6, 'pilote').objet).toBe('colt');
    expect(acteur(d + 2.6, 'colt').visible).toBe(false);
    expect(tl.plans[7].acteurs['pilote-arme']).toBeUndefined();
    expect(brut.plans[7].acteurs.pilote.filter((k) => k.geste === 'tir-sol').map((k) => k.t)).toEqual([3.1, 3.7, 4.3]);
    // Mort du zombie : celle que donne blood.js (deathFor : il tombe à l'opposé du tireur).
    const mortEvt = evenementsSang(tl).find((e) => e.type === 'mort');
    expect(acteur(d + 5, 'camarade').pose).toBe(mortSang(tl, mortEvt, cfg));
    expect(acteur(debut(8) + 1, 'camarade')).toMatchObject({ pose: mortSang(tl, mortEvt, cfg), phase: 1 });
  });

  it('glissement des pieds ≤ 15 % : la vitesse au sol de chaque marche et reptation suit la foulée de la copie', () => {
    const strides = posesJeu.strides;
    let n = 0;
    for (const i of [5, 6, 7]) {
      const plan = tl.plans[i];
      for (const [id, cles] of Object.entries(plan.acteurs)) {
        if (!tl.acteurs[id].cine) continue;
        for (const [k, c] of cles.entries()) {
          if (!(LOCOMOTION.includes(c.pose) || c.pose === 'rampe') || !Number.isFinite(c.vitesse)) continue;
          // Segment : de la clé du mouvement à la clé de position suivante.
          const fin = cles.slice(k + 1).find((x) => x.position);
          const a = acteur(plan.debut + c.t + 1e-6, id).position;
          const b = fin.position;
          const v = Math.hypot(b[0] - a[0], b[1] - a[1]) / (fin.t - c.t);
          const foulee = strides[c.pose === 'rampe' ? 'rampe' : c.pose];
          expect(Math.abs(v / (c.vitesse * foulee) - 1), `${plan.id} ${id} ${c.t}`).toBeLessThanOrEqual(0.15);
          n += 1;
        }
      }
    }
    expect(n).toBeGreaterThanOrEqual(4);
  });
});

describe('sang selon blood.js (js/core/cinematique/sang.js)', () => {
  const t0 = debut(7);
  it('trois événements au plan 8 (deux tirs, une mort) ; rien avant le premier ; même t → même sang', () => {
    const e = evenementsSang(tl);
    expect(e.map((x) => x.type)).toEqual(['touche', 'touche', 'mort']);
    expect(etatSang(tl, t0 + 3, cfg, '1')).toEqual({ particules: [], taches: [] });
    const a = etatSang(tl, t0 + 4.5, cfg, '1');
    expect(a.particules.length).toBeGreaterThan(0);
    expect(a.taches.length).toBeGreaterThan(0);
    expect(etatSang(tl, t0 + 4.5, cfg, '1')).toEqual(a);
  });

  it('niveaux de ?sang= : 0 aucun sang, réduit moins de particules ; les taches restent au plan suivant puis s\'effacent', () => {
    expect(etatSang(tl, t0 + 4.5, cfg, '0')).toEqual({ particules: [], taches: [] });
    expect(etatSang(tl, t0 + 4.5, cfg, 'reduit').particules.length).toBeLessThan(etatSang(tl, t0 + 4.5, cfg, '1').particules.length);
    expect(etatSang(tl, debut(8) + 2, cfg, '1').taches.length).toBeGreaterThan(0);
    expect(etatSang(tl, t0 + 4.35 + cfg.levels['1'].decalLife + 1, cfg, '1').taches).toEqual([]);
    const fondu = etatSang(tl, t0 + 4.35 + cfg.levels['1'].decalLife - 1, cfg, '1').taches.find((d) => d.size > 10);
    expect(fondu.alpha).toBeGreaterThan(0);
    expect(fondu.alpha).toBeLessThan(1);
  });
});
