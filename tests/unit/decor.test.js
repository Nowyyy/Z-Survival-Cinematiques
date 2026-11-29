// Lot 14b (partie F) : décor de la cinématique (js/core/cinematique/decor.js) — campagne sous la brume, couchant qui s'éteint, voiles de brume
// verticaux, lueur du feu ; ombres figées du plan 12 ; jetons --cine-*. Pureté et déterminisme.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { COULEURS_CAMPAGNE, TUILE_CAMPAGNE, campagne, crepuscule, lueurFeu, voilesPlan } from '../../js/core/cinematique/decor.js';
import { nomsMouvements } from '../../js/core/cinematique/poses.js';
import { validerPoses } from '../../js/core/cinematique/visages.js';
import { etatA, validerTimeline } from '../../js/core/cinematique/timeline.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const posesCine = validerPoses(lire('data/cinematique/poses.json'), lire('data/game/poses-v2.json').skeletons).valeur;
const brut = lire('data/cinematique/niveau-1.json');
const tl = validerTimeline(brut, { mouvements: nomsMouvements(posesCine) }).valeur;
const jetons = readFileSync('css/cinematique-jetons.css', 'utf8');

describe('campagne sous la brume', () => {
  it('tuile déterministe, bords droits (les tuiles se raccordent), couleurs en jetons définis, budget tenu (≤ 700 triangles par tuile)', () => {
    const a = campagne(1942);
    expect(campagne(1942)).toEqual(a);
    expect(campagne(7)).not.toEqual(a);
    expect(a.cote).toBe(TUILE_CAMPAGNE);
    expect(a.triangles.length).toBeLessThanOrEqual(700);
    for (const t of a.triangles) {
      expect(COULEURS_CAMPAGNE).toContain(t.couleur);
      for (const p of t.p) for (const v of p) expect(Number.isFinite(v)).toBe(true);
    }
    for (const c of COULEURS_CAMPAGNE) expect(jetons).toContain(`${c}:`);
    // Les parcelles couvrent exactement la tuile (sommets du bord sur les bords).
    const sol = a.triangles.filter((t) => t.p.every((q) => q[1] === 0) && t.couleur !== '--cine-haie').flatMap((t) => t.p);
    expect(Math.min(...sol.map((q) => q[0]))).toBe(-TUILE_CAMPAGNE / 2);
    expect(Math.max(...sol.map((q) => q[2]))).toBe(TUILE_CAMPAGNE / 2);
  });
});

describe('ciel, voiles, feu, ombres', () => {
  it('couchant : 0 au début du plateau de vol, 1 à sa fin, monotone', () => {
    const fin = tl.plans[3].debut + tl.plans[3].duree;
    expect(crepuscule(0, 0, fin)).toBe(0);
    expect(crepuscule(fin, 0, fin)).toBe(1);
    let avant = -1;
    for (let t = 0; t <= fin; t += 1) {
      const k = crepuscule(t, 0, fin);
      expect(k).toBeGreaterThanOrEqual(avant);
      avant = k;
    }
    expect(crepuscule(Number.NaN, 0, fin)).toBe(0);
  });

  it('voiles : seulement aux plans 6 à 10 (caméras basses), au plus 16, déterministes, devant la caméra', () => {
    const avec = tl.plans.map((p, i) => voilesPlan(tl, i).length);
    expect(avec.map((n) => n > 0)).toEqual([false, false, false, false, false, true, true, true, true, true, false, false]);
    for (const [i] of tl.plans.entries()) {
      const v = voilesPlan(tl, i);
      expect(v.length).toBeLessThanOrEqual(16);
      expect(voilesPlan(tl, i)).toEqual(v);
      const cam = tl.plans[i].cameras[0];
      for (const w of v) {
        const d = Math.hypot(w.x - cam.position[0], w.y - cam.position[1]);
        expect(d).toBeGreaterThanOrEqual(tl.plans[i].voiles.distance[0] - 1e-6);
        expect(d).toBeLessThanOrEqual(tl.plans[i].voiles.distance[1] + 1e-6);
      }
    }
    const j = JSON.parse(JSON.stringify(brut));
    j.plans[5].voiles.nombre = 40;
    expect(validerTimeline(j, { mouvements: nomsMouvements(posesCine) }).ok).toBe(false);
  });

  it('lueur du feu : entre 0,75 et 1,25, lisse, même t → même lueur', () => {
    for (let t = 0; t < 10; t += 0.037) {
      const v = lueurFeu(t, 1942);
      expect(v).toBeGreaterThanOrEqual(0.75);
      expect(v).toBeLessThanOrEqual(1.25);
      expect(lueurFeu(t, 1942)).toBe(v);
      expect(Math.abs(lueurFeu(t + 0.01, 1942) - v)).toBeLessThan(0.1);
    }
  });

  it('plan 12 : ombres figées pendant la montée de la caméra (après 0,5 s) ; aucun autre plan', () => {
    const p12 = tl.plans[11];
    expect(etatA(tl, p12.debut + 0.2).plan.ombresFigees).toBe(false);
    expect(etatA(tl, p12.debut + 3).plan.ombresFigees).toBe(true);
    for (const p of tl.plans.slice(0, 11)) expect(etatA(tl, p.debut + p.duree / 2).plan.ombresFigees, p.id).toBe(false);
    // Extinction : flammes jusqu'au plan 9, puis réduites jusqu'à la fumée seule du jeu au plan 12 (P4).
    expect(etatA(tl, tl.plans[8].debut + 1).feu).toBe(1);
    expect(etatA(tl, p12.debut + 8).feu).toBe(0);
  });

  it('jetons : préfixe --cine- (Q9) ; plus aucun --game-ciel, --game-campagne ni --game-provisoire dans les fichiers des cinématiques', () => {
    const fichiers = [...readdirSync('js/cinematique-page').map((f) => `js/cinematique-page/${f}`), 'css/cinematique-jetons.css', 'css/cinematique.css'];
    for (const f of fichiers) expect(readFileSync(f, 'utf8'), f).not.toMatch(/--game-ciel|--game-campagne|--game-provisoire/);
    for (const j of ['--cine-ciel-haut', '--cine-ciel-horizon-tard', '--cine-soleil-disque', '--cine-nuage', '--cine-provisoire']) expect(jetons).toContain(`${j}:`);
  });
});
