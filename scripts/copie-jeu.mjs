// Copie figée du jeu : recopie depuis un dépôt Z-Survival local, à un commit donné, chaque fichier listé dans jeu-source.json (et ceux ajoutés par
// --ajouter), puis réécrit le manifeste (dépôt, commit, date, empreintes sha256). Aucun fichier de la copie ne se modifie à la main.
// Usage : node scripts/copie-jeu.mjs <chemin de Z-Survival> [commit, défaut : origin/dev] [--ajouter chemin1,chemin2]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const args = process.argv.slice(2);
const i = args.indexOf('--ajouter');
const ajouts = i >= 0 ? (args.splice(i, 2)[1] ?? '').split(',').filter(Boolean) : [];
const [depot, ref = 'origin/dev'] = args;
if (!depot) {
  console.error('Usage : node scripts/copie-jeu.mjs <chemin de Z-Survival> [commit] [--ajouter a,b]');
  process.exit(1);
}
const git = (...a) => execFileSync('git', ['-C', depot, ...a], { maxBuffer: 64 * 1024 * 1024 }); // Three.js dépasse le tampon par défaut (1 Mio)
const commit = git('rev-parse', ref).toString().trim();
const date = git('show', '-s', '--format=%cs', commit).toString().trim();
const manifeste = JSON.parse(readFileSync('jeu-source.json', 'utf8'));
const fichiers = {};
for (const f of [...new Set([...Object.keys(manifeste.fichiers), ...ajouts])].sort()) {
  const contenu = git('cat-file', 'blob', `${commit}:${f}`);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, contenu);
  fichiers[f] = createHash('sha256').update(contenu).digest('hex');
}
writeFileSync('jeu-source.json', `${JSON.stringify({ ...manifeste, commit, date, fichiers }, null, 1)}\n`);
console.log(`Copie du jeu : ${Object.keys(fichiers).length} fichiers, ${commit.slice(0, 7)} (${date}).`);
