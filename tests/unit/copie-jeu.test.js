// Copie figée du jeu (jeu-source.json) : chaque fichier listé existe et garde l'empreinte de sa copie depuis Z-Survival ; aucun fichier des dossiers du
// jeu n'est ajouté hors du manifeste, sauf les fichiers propres aux cinématiques. Une mise à jour passe par scripts/copie-jeu.mjs, jamais à la main.
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const manifeste = JSON.parse(readFileSync('jeu-source.json', 'utf8'));
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
const PROPRES = [/^js\/cinematique-page\//, /^js\/core\/cinematique\//, /^data\/cinematique\//, /^data\/i18n\/cinematique\.json$/, /^css\/cinematique(-jetons)?\.css$/];

describe('copie figée du jeu', () => {
  it('manifeste : dépôt, commit et date lisibles', () => {
    expect(manifeste.depot).toBe('Nowyyy/Z-Survival');
    expect(manifeste.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(manifeste.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Object.keys(manifeste.fichiers).length).toBeGreaterThan(100);
  });

  it('chaque fichier de la copie existe et n\'a pas été modifié (sha256 du manifeste)', () => {
    for (const [f, h] of Object.entries(manifeste.fichiers)) {
      expect(existsSync(f), f).toBe(true);
      expect(createHash('sha256').update(readFileSync(f)).digest('hex'), f).toBe(h);
    }
  });

  it('aucun fichier ajouté dans les dossiers du jeu hors du manifeste, sauf ceux des cinématiques', () => {
    const tous = ['js', 'data', 'css', 'fonts', 'vendor'].flatMap(walk);
    const hors = tous.filter((f) => !(f in manifeste.fichiers) && !PROPRES.some((r) => r.test(f)));
    expect(hors).toEqual([]);
  });
});
