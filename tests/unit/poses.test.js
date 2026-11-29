// Lot 14b (partie C) : poses et gestes de la cinématique (js/core/cinematique/poses.js, data/cinematique/poses.json), timeline étendue (geste,
// fondu, calques, visage, manche, fumée), traînée de fumée (fumee.js), bascule gros plan / normal (visages.js). Pureté et déterminisme.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { anglesCotes, erreursGestes, mainVers, nomsMouvements, poignet, poseActeur, poseGeste, resoudrePose } from '../../js/core/cinematique/poses.js';
import { choisirNiveaux, fractionTete, squeletteCine, validerPoses, validerVisages } from '../../js/core/cinematique/visages.js';
import { validerPersos, variantePerso } from '../../js/core/cinematique/persos.js';
import { acteurPlanA, etatA, validerTimeline } from '../../js/core/cinematique/timeline.js';
import { bouffees, pointAvion } from '../../js/core/cinematique/fumee.js';
import { resolveVariant, slotsWithEpoch } from '../../js/core/persos-variants.js';
import { jointsOf } from '../../js/core/character-parts.js';
import { rigOf } from '../../js/core/pose-v2.js';
import { echellesCorps, lireCorps, rigCorps, varianteCorps } from '../../js/core/gabarit.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const gele = (o) => {
  Object.freeze(o);
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) gele(v);
  return o;
};
const characters = lire('data/game/characters-v2.json');
const posesJeu = gele(lire('data/game/poses-v2.json'));
const posesCine = gele(validerPoses(lire('data/cinematique/poses.json'), posesJeu.skeletons).valeur);
const skeletons = squeletteCine(posesJeu.skeletons, posesCine);
const os = skeletons['cine-v2'].joints.map((j) => j.id);
const visages = validerVisages(lire('data/cinematique/visages.json'), os).valeur;
const slots = slotsWithEpoch(characters.slots, lire('data/game/persos-epoque.json'));
const persos = validerPersos(lire('data/cinematique/persos.json'), slots).valeur;
const corps = lireCorps(characters.corps);
const brut = gele(lire('data/cinematique/niveau-1.json'));
const lu = validerTimeline(brut, { mouvements: nomsMouvements(posesCine) });
const tl = lu.valeur;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Contexte d'un personnage de la cinématique, comme la page (kit.resolved : variante résolue au corps long).
function contexte(id, cibles = {}) {
  const x = variantePerso({ slots, persos, visages, id, niveau: 'gros-plan', variante: 'A' });
  const res = varianteCorps(resolveVariant(x.variante, { outfit: 0, wear: 0, wearTiers: characters.wearTiers }), corps);
  return { rig: rigCorps(rigOf(res, skeletons), corps), joints: jointsOf(res, skeletons), echelles: echellesCorps(corps), posesJeu, posesCine, zombie: x.variante.kind === 'zombie', cibles };
}

describe('poses et gestes (data/cinematique/poses.json)', () => {
  it('valides contre le squelette étendu et les animations de la copie ; entrées hostiles refusées', () => {
    expect(erreursGestes(posesCine, os)).toEqual([]);
    const p = JSON.parse(JSON.stringify(posesCine));
    p.poses.boucle = { depuis: 'boucle' };
    p.poses.x = { base: 'danse' };
    p.gestes.y = { duree: 1, cles: [{ t: 0, pose: 'inconnue' }] };
    p.poses.z = { base: 'neutre', mains: { R: { prise: 'poing' } } };
    const e = erreursGestes(p, os).join(' | ');
    for (const m of ['pose boucle', 'pose x', 'geste y', 'pose z']) expect(e).toContain(m);
    expect(erreursGestes(null, os)).toEqual([]);
  });

  it('héritage et miroir : le côté droit en miroir du gauche, sauf s\'il est donné ; mains héritées, retirées par null', () => {
    expect(anglesCotes({ shoulderL: [1, 2, 3] })).toEqual({ shoulderL: [1, 2, 3], shoulderR: [1, -2, -3] });
    expect(anglesCotes({ shoulderR: [9, 9, 9], shoulderL: [1, 2, 3] }).shoulderR).toEqual([9, 9, 9]);
    const c = resoudrePose(posesCine, 'assis-commandes');
    expect(c.offsets.pelvis).toEqual(posesCine.poses.assis.offsets.pelvis);
    expect(c.mains.R.cible).toBe('manche');
    expect(resoudrePose(posesCine, 'assis-affaisse').mains.R).toBe(null);
    expect(resoudrePose(posesCine, 'inconnue')).toBe(null);
    expect(nomsMouvements(posesCine)).toEqual(expect.arrayContaining(['tete-tombe', 'spasme', 'lutte-pilote', 'assis-commandes']));
  });

  it('mains : le poignet du pilote atteint sa cible au manche et à la manette ; celui du camarade va sur le bandage de son avant-bras', () => {
    const cibles = { manche: [0, 7, 14.2], gaz: [12.6, 8.75, -1.75] };
    const ctx = contexte('pilote', cibles);
    const { pose } = poseActeur(ctx, { geste: 'assis-commandes', depuis: 0, visage: {} });
    const spec = resoudrePose(posesCine, 'assis-commandes').mains;
    const avec = (p, d) => p.map((v, i) => v + d[i]);
    expect(dist(poignet(ctx, pose, 'R'), avec(cibles.manche, spec.R.decalage))).toBeLessThan(0.05);
    expect(dist(poignet(ctx, pose, 'L'), avec(cibles.gaz, spec.L.decalage))).toBeLessThan(0.05);
    expect(pose.angles.indexR).toEqual(expect.any(Array));
    const cam = contexte('camarade');
    const b = poseActeur(cam, { geste: 'assis-bandage', depuis: 0, visage: {} }).pose;
    expect(dist(poignet(cam, b, 'R'), poignet(cam, b, 'L'))).toBeLessThan(8);
    // Cible hors d'atteinte : bras tendu, sans erreur.
    const loin = mainVers(ctx, pose, 'R', [0, 0, 500]);
    expect(Number.isFinite(loin.angles.shoulderR[0])).toBe(true);
  });

  it('déterministe et pur : même temps, même pose ; bruit du spasme nul en mouvement réduit ; arguments gelés jamais modifiés', () => {
    const ctx = gele(contexte('camarade'));
    for (const x of [0, 0.13, 0.3, 0.59]) expect(poseGeste(ctx, 'spasme', x, { graine: 1942 })).toEqual(poseGeste(ctx, 'spasme', x, { graine: 1942 }));
    const vif = poseGeste(ctx, 'spasme', 0.4, { graine: 1942 });
    const calme = poseGeste(ctx, 'spasme', 0.4, { graine: 1942, reduit: true });
    expect(vif).not.toEqual(calme);
    expect(poseGeste(ctx, 'spasme', 0.4, { graine: 7, reduit: true })).toEqual(calme);
    // Geste en boucle : même pose une durée plus tard ; geste ponctuel : figé à la fin.
    const d = posesCine.gestes['lutte-camarade'].duree;
    const a1 = poseGeste({ ...ctx, cibles: {} }, 'lutte-camarade', 0.2, { reduit: true });
    const a2 = poseGeste({ ...ctx, cibles: {} }, 'lutte-camarade', 0.2 + d, { reduit: true });
    expect(a2.angles.spine[0]).toBeCloseTo(a1.angles.spine[0], 9);
    expect(poseGeste(ctx, 'tete-tombe', 5)).toEqual(poseGeste(ctx, 'tete-tombe', 99));
  });

  it('fondu : au début la pose précédente, à la fin la nouvelle ; calque additif ; visage : peau et yeux du camarade', () => {
    const ctx = contexte('camarade');
    const prec = { geste: 'assis-bandage', depuis: 0 };
    const nouv = { geste: 'assis-zombie', depuis: 0 };
    const debut = poseActeur(ctx, { ...nouv, precedent: prec, fondu: 0, visage: {} }).pose;
    const fin = poseActeur(ctx, { ...nouv, visage: {} }).pose;
    expect(debut.angles.spine[0]).toBeCloseTo(poseActeur(ctx, { ...prec, visage: {} }).pose.angles.spine[0], 6);
    expect(poseActeur(ctx, { ...nouv, precedent: prec, fondu: 1, visage: {} }).pose.angles.spine).toEqual(fin.angles.spine);
    const resp = poseActeur(ctx, { ...prec, calques: [{ geste: 'respiration-difficile', poids: 1, depuis: 0.56 }], visage: {} }, { reduit: true }).pose;
    expect(resp.angles.jaw[0]).toBeGreaterThan(0.05);
    const z = poseActeur(ctx, { ...prec, visage: { peau: 'zombie', yeux: 1, expression: 'zombie' } });
    expect(z.peau).toBe('zombie');
    expect(z.pose.scales).toMatchObject({ eyeL: 0, eyeZL: 1 });
  });
});

describe('timeline du niveau 1 : plans 2 à 4 (lot 14b-C)', () => {
  const acteur = (t, id, o) => etatA(tl, t, o).acteurs.find((a) => a.id === id);
  it('valide avec les gestes de poses.json ; geste inconnu, geste et pose ensemble, manche hors d\'un avion, fumée invalide : refusés', () => {
    expect(lu.ok, lu.erreurs.join(' ; ')).toBe(true);
    const casser = (f) => {
      const j = JSON.parse(JSON.stringify(brut));
      f(j);
      return validerTimeline(j, { mouvements: nomsMouvements(posesCine) }).ok;
    };
    expect(casser((j) => { j.plans[1].acteurs['pilote-vol'][0].geste = 'danse'; })).toBe(false);
    expect(casser((j) => { j.plans[1].acteurs['pilote-vol'][0].pose = 'repos'; })).toBe(false);
    expect(casser((j) => { j.plans[1].acteurs['pilote-vol'][0].manche = 10; })).toBe(false);
    expect(casser((j) => { j.plans[3].fumee.cadence = 0; })).toBe(false);
    expect(casser((j) => { j.plans[2].acteurs['camarade-vol'][0].visage.peau = 'vert'; })).toBe(false);
    expect(casser((j) => { j.acteurs['camarade-vol'].cine = 'chien'; })).toBe(false);
  });

  it('pilote assis aux commandes (calque de pilotage) ; camarade assis, main sur le bandage, respiration difficile', () => {
    const p = acteur(8, 'pilote-vol');
    expect(p).toMatchObject({ geste: 'assis-commandes', calques: [{ geste: 'pilotage', poids: 1, depuis: 2 }] });
    const c = acteur(8, 'camarade-vol');
    expect(c).toMatchObject({ geste: 'assis-bandage', visage: { peau: 'humain', yeux: 0, expression: 'douleur' } });
    expect(c.calques[0].geste).toBe('respiration-difficile');
  });

  it('plan 3 : tête qui tombe, silence (paupières closes, sans respiration), spasme et peau pâle, yeux qui changent ; mouvement réduit : coupe franche', () => {
    const d = tl.plans[2].debut;
    expect(acteur(d + 1.1, 'camarade-vol')).toMatchObject({ geste: 'tete-tombe', precedent: { geste: 'assis-bandage' } });
    const silence = acteur(d + 2.8, 'camarade-vol');
    expect(silence).toMatchObject({ calques: [], visage: { paupieres: 1, peau: 'humain' } });
    expect(acteur(d + 3.25, 'camarade-vol')).toMatchObject({ geste: 'spasme', visage: { peau: 'zombie', yeux: 0 } });
    const milieu = acteur(d + 3.7, 'camarade-vol').visage.yeux;
    expect(milieu).toBeGreaterThan(0);
    expect(milieu).toBeLessThan(1);
    expect(acteur(d + 3.7, 'camarade-vol', { reduit: true }).visage.yeux).toBe(1);
    expect(acteur(d + 4.5, 'camarade-vol').visage).toMatchObject({ yeux: 1, paupieres: 0, expression: 'zombie' });
  });

  it('plan 4 : le camarade bondit puis lutte, le pilote lutte puis pousse le manche ; fumée en piqué', () => {
    const d = tl.plans[3].debut;
    expect(acteur(d + 0.3, 'camarade-vol').geste).toBe('bond-cockpit');
    expect(acteur(d + 1.5, 'camarade-vol').geste).toBe('lutte-camarade');
    expect(acteur(d + 1.5, 'pilote-vol').geste).toBe('lutte-pilote');
    expect(acteur(d + 2.8, 'pilote-vol').geste).toBe('pousse-manche');
    expect(acteur(d + 2, 'avion-vol').manche).toBe(0);
    expect(acteur(d + 3.2, 'avion-vol').manche).toBe(24);
    expect(bouffees(tl, 3, 2.8)).toEqual([]);
    const f = bouffees(tl, 3, 5);
    expect(f.length).toBeGreaterThan(20);
    expect(f.length).toBeLessThanOrEqual(64);
    expect(bouffees(tl, 3, 5)).toEqual(f);
    // Une bouffée reste dans l'air : elle recule derrière l'avion avec le temps.
    const avion = acteurPlanA(tl, 3, 'avion-vol', 5);
    expect(Math.min(...f.map((b) => b.x))).toBeLessThan(avion.position[0] - 1000);
    expect(pointAvion({ cap: 0, tangage: 0, roulis: 0 }, [1, 2, 3])).toEqual([1, 2, 3]);
  });

  it('durées inchangées (76,5 s) ; personnages de la cinématique : pilote et camarade', () => {
    expect(tl.duree).toBe(76.5);
    for (const id of ['pilote-vol', 'pilote']) expect(tl.acteurs[id].cine).toBe('pilote');
    expect(tl.acteurs['pilote-arme']).toBeUndefined(); // lot 14b-E : le pilote garde le Colt ramassé jusqu'à la fin
    for (const id of ['camarade-vol', 'camarade']) expect(tl.acteurs[id].cine).toBe('camarade');
    expect(tl.acteurs.bandage).toBeUndefined();
  });
});

describe('bascule gros plan / normal', () => {
  it('part de l\'image occupée par la tête : plus grande de près et en longue focale ; au plus deux gros plans au-dessus du seuil', () => {
    const cam = { position: [0, 0, 0], cible: [100, 0, 0], focale: 35 };
    const pres = fractionTete(cam, [30, 0, 0]);
    expect(pres).toBeCloseTo((4.9 * 35) / (30 * 12), 6);
    expect(fractionTete(cam, [300, 0, 0])).toBeLessThan(pres);
    expect(fractionTete({ ...cam, focale: 70 }, [30, 0, 0])).toBeCloseTo(pres * 2, 6);
    expect(fractionTete(cam, [-30, 0, 0])).toBe(0);
    expect(choisirNiveaux({ a: 0.2, b: 0.1, c: 0.3, d: 0.01 })).toEqual({ c: 'gros-plan', a: 'gros-plan', b: 'normal', d: 'normal' });
    expect(choisirNiveaux({ a: 0.04 })).toEqual({ a: 'normal' });
  });
});
