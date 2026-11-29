// Logique pure des cinématiques (js/core/cinematique/) : ni Three.js, ni DOM, ni horloge, ni hasard du navigateur, ni réseau, ni stockage
// (règle du jeu : js/core/ ne dépend que de ses paramètres).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

describe('pureté de js/core/cinematique/', () => {
  const fichiers = readdirSync('js/core/cinematique').filter((f) => f.endsWith('.js')).map((f) => `js/core/cinematique/${f}`);
  it('aucun Math.random, Date.now, performance, document, window, fetch, localStorage ni import de three', () => {
    expect(fichiers.length).toBeGreaterThan(0);
    for (const f of fichiers) {
      const texte = readFileSync(f, 'utf8');
      expect(texte, f).not.toMatch(/Math\.random|Date\.now|\bperformance\.|\bdocument\b|(?<![\w.'-])window\s*[.[(]|\bfetch\(|localStorage|from 'three'/);
    }
  });
});
