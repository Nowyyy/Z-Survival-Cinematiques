// Lot 14e : version YouTube (variante « youtube » de la timeline, carton de titre) et mélange pur du mode capture (js/core/cinematique/mixage.js).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { PLAFOND, mixer, wav } from '../../js/core/cinematique/mixage.js';
import { nomsMouvements } from '../../js/core/cinematique/poses.js';
import { validerPoses } from '../../js/core/cinematique/visages.js';
import { etatA, sonsEntre, validerTimeline } from '../../js/core/cinematique/timeline.js';

const lire = (f) => JSON.parse(readFileSync(f, 'utf8'));
const posesCine = validerPoses(lire('data/cinematique/poses.json'), lire('data/game/poses-v2.json').skeletons).valeur;
const brut = lire('data/cinematique/niveau-1.json');
const mouvements = nomsMouvements(posesCine);
const yt = validerTimeline(brut, { mouvements, variante: 'youtube' }).valeur;
const fr = lire('data/i18n/cinematique.json');

describe('version YouTube', () => {
  it('variante « youtube » : fin de 8 s (74,5 s en tout), fondu au noir puis titre « Z-SURVIVAL » (texte i18n) ; pas d\'annonce de vague du jeu', () => {
    expect(yt).toMatchObject({ variante: 'youtube', duree: 74.5 });
    const fin = yt.plans[11];
    expect(fin.duree).toBe(8);
    expect(etatA(yt, fin.debut + 2).titre.opacite).toBe(0);
    const e = etatA(yt, yt.duree);
    expect(e.noir).toBe(1);
    expect(e.titre).toEqual({ cle: 'game.cinematique.titre-fin', opacite: 1 });
    expect(fr[e.titre.cle]).toBe('Z-SURVIVAL');
    expect(sonsEntre(yt, -1, yt.duree).some((s) => s.son === 'vague-annonce')).toBe(false);
    // Version d'origine : pas de titre.
    const tl = validerTimeline(brut, { mouvements }).valeur;
    expect(etatA(tl, tl.duree).titre).toBe(null);
  });
});

describe('mélange du mode capture', () => {
  const sr = 1000;
  const bip = { samples: Float32Array.from({ length: 100 }, (_, i) => (i % 2 ? 0.5 : -0.5)), sampleRate: sr, boucle: false };
  const boucle = { samples: new Float32Array(10).fill(0.2), sampleRate: sr, boucle: true };
  it('place chaque son à son temps avec son gain ; son long : boucle jusqu\'à sa durée, fondu de fin ; même entrée → même mélange', () => {
    const m = mixer({ evenements: [{ t: 0.1, gain: 1, son: 'a' }, { t: 0.5, gain: 0.5, son: 'b', duree: 0.3, fondu: 0.1 }], echantillons: (e) => (e.son === 'a' ? bip : boucle), duree: 1, sampleRate: sr });
    expect(m.samples.length).toBe(1000);
    expect(m.places).toBe(2);
    expect(m.samples[99]).toBe(0);
    expect(Math.abs(m.samples[100])).toBeCloseTo(0.5, 6);
    expect(m.samples[550]).toBeCloseTo(0.1, 6); // boucle de 10 échantillons répétée, gain 0,5
    expect(m.samples[790]).toBeLessThan(0.1); // fondu de fin
    expect(m.samples[810]).toBe(0);
    expect(mixer({ evenements: [{ t: 0.1, gain: 1, son: 'a' }], echantillons: () => bip, duree: 1, sampleRate: sr }).samples).toEqual(mixer({ evenements: [{ t: 0.1, gain: 1, son: 'a' }], echantillons: () => bip, duree: 1, sampleRate: sr }).samples);
  });

  it('pic ramené sous le plafond ; rééchantillonnage ; entrées hostiles sans erreur ; WAV mono 16 bits', () => {
    const fort = { samples: new Float32Array(50).fill(0.9), sampleRate: sr, boucle: false };
    const m = mixer({ evenements: [{ t: 0, gain: 1 }, { t: 0, gain: 1 }], echantillons: () => fort, duree: 0.1, sampleRate: sr });
    expect(m.peak).toBe(PLAFOND);
    const r = mixer({ evenements: [{ t: 0, gain: 1 }], echantillons: () => ({ ...bip, sampleRate: 2000 }), duree: 1, sampleRate: sr });
    expect(r.samples.slice(50).every((v) => v === 0)).toBe(true);
    expect(mixer({ evenements: [null, { t: Number.NaN }], echantillons: () => null, duree: 0.01 }).places).toBe(0);
    const w = wav(Float32Array.from([0, 0.5, -0.5]), 44100);
    expect(String.fromCharCode(...w.slice(0, 4))).toBe('RIFF');
    expect(w.length).toBe(44 + 6);
    expect(new DataView(w.buffer).getUint32(24, true)).toBe(44100);
  });
});
