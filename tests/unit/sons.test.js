// Lot 14c : sons propres à la cinématique (data/cinematique/sons.json), rendus par le moteur de la copie (js/core/synth.js) ; sons longs de la
// timeline (duree, fondu) et sonsActifsA (pur). Recettes valides et déterministes, sous le plafond, boucles du moteur et de la musique.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LAYER_TYPES, MAX_DURATION, renderSound } from '../../js/core/synth.js';
import { nomsMouvements } from '../../js/core/cinematique/poses.js';
import { validerPoses } from '../../js/core/cinematique/visages.js';
import { sonsActifsA, sonsUtilises, validerTimeline } from '../../js/core/cinematique/timeline.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const recettes = lire('data/cinematique/sons.json');
const posesCine = validerPoses(lire('data/cinematique/poses.json'), lire('data/game/poses-v2.json').skeletons).valeur;
const brut = lire('data/cinematique/niveau-1.json');
const tl = validerTimeline(brut, { mouvements: nomsMouvements(posesCine) }).valeur;

describe('recettes de la cinématique (data/cinematique/sons.json)', () => {
  it('identifiants cine-*, distincts de ceux du jeu ; couches du moteur ; durée ≤ 10 s ; toutes provisoires', () => {
    const jeu = new Set(lire('data/game/sounds.json').sounds.map((s) => s.id));
    expect(recettes._provisoire).toMatch(/provisoires/);
    const ids = recettes.sounds.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const r of recettes.sounds) {
      expect(r.id).toMatch(/^cine-[a-z-]+$/);
      expect(jeu.has(r.id)).toBe(false);
      expect(r.duration).toBeLessThanOrEqual(MAX_DURATION);
      for (const l of r.layers) expect(LAYER_TYPES, `${r.id} ${l.type}`).toContain(l.type);
    }
    expect(ids).toEqual(expect.arrayContaining(['cine-moteur', 'cine-moteur-montee', 'cine-pique', 'cine-crash', 'cine-sifflement', 'cine-echo-tir', 'cine-lutte', 'cine-musique']));
  });

  it('rendu déterministe, non vide, sous le plafond (0,975), sans avertissement ; moteur et musique en boucle', () => {
    for (const r of recettes.sounds) {
      for (let v = 0; v < (r.variants ?? 1); v += 1) {
        const a = renderSound(r, v);
        expect(a.samples.length, r.id).toBeGreaterThan(0);
        expect(a.peak, r.id).toBeLessThan(0.97);
        expect(a.peak, r.id).toBeGreaterThan(0.1);
        expect(a.warnings ?? [], r.id).toEqual([]);
        if (v === 0) expect(renderSound(r, 0).samples).toEqual(a.samples);
      }
    }
    expect(recettes.sounds.filter((r) => r.loop).map((r) => r.id).sort()).toEqual(['cine-moteur', 'cine-musique']);
  });
});

describe('sons longs de la timeline', () => {
  it('chaque son « cine » de la timeline existe ; moteur des plans 1 à 4, piqué, crash et acouphène, échos des tirs, musique dès le plan 9', () => {
    const ids = new Set(recettes.sounds.map((r) => r.id));
    for (const s of sonsUtilises(tl)) if (s.source === 'cine') expect(ids.has(s.son), s.son).toBe(true);
    expect(sonsActifsA(tl, 3).map((s) => s.son)).toEqual(['cine-moteur']);
    expect(sonsActifsA(tl, 22).map((s) => s.son)).toEqual(['cine-pique']);
    expect(sonsActifsA(tl, 27).map((s) => s.son)).toEqual(['cine-sifflement']);
    expect(sonsActifsA(tl, 50).map((s) => s.son)).toEqual(['ambiance-feu', 'cine-musique']);
    expect(sonsActifsA(tl, 70).map((s) => s.son)).toEqual(['cine-musique']);
    expect(sonsActifsA(tl, 50).find((s) => s.son === 'cine-musique').decalage).toBeCloseTo(2, 9);
    expect(brut.plans[7].sons.filter((s) => s.son === 'cine-echo-tir').map((s) => s.t)).toEqual([3.15, 3.75, 4.35]);
  });

  it('pur : même t → mêmes sons ; aucun son long avant 0 ni après la fin ; durée et fondu validés', () => {
    expect(sonsActifsA(tl, 41.3)).toEqual(sonsActifsA(tl, 41.3));
    expect(sonsActifsA(tl, 0)).toEqual([]);
    expect(sonsActifsA(tl, tl.duree + 1)).toEqual([]);
    expect(sonsActifsA(tl, Number.NaN)).toEqual([]);
    const j = JSON.parse(JSON.stringify(brut));
    j.plans[0].sons[0].duree = -1;
    expect(validerTimeline(j, { mouvements: nomsMouvements(posesCine) }).ok).toBe(false);
  });
});
