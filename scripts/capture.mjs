// Lot 14e — Capture de la cinématique image par image (outil de développement, Docs/ref/cinematique.md §15) : ouvre la page en mode capture
// (?capture=1) dans le Chromium de Playwright, rend chaque image au pas fixe, enregistre les PNG et le son mélangé (WAV), puis affiche la commande
// ffmpeg qui assemble la vidéo (ffmpeg n'est pas une dépendance du dépôt). Le serveur statique du dépôt est lancé s'il ne répond pas.
// Usage : node scripts/capture.mjs [--version youtube|cinema] [--fps 30] [--taille 1920x1080] [--gfx eleve] [--de 0] [--a 999999] [--sortie captures/nom]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const opt = (nom, defaut) => {
  const i = args.indexOf(`--${nom}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : defaut;
};
const version = opt('version', 'youtube');
const fps = Number(opt('fps', '30'));
const [largeur, hauteur] = opt('taille', '1920x1080').split('x').map(Number);
const gfx = opt('gfx', 'eleve');
const sortie = opt('sortie', join('captures', `${version}-${fps}`));
const PORT = Number(process.env.PORT) || 4173;
const base = `http://localhost:${PORT}`;

const repond = () => fetch(`${base}/cinematique.html`).then((r) => r.ok).catch(() => false);
let serveur = null;
if (!(await repond())) {
  serveur = spawn(process.execPath, ['scripts/serve.mjs'], { stdio: 'ignore' });
  for (let k = 0; k < 50 && !(await repond()); k += 1) await new Promise((r) => setTimeout(r, 100));
}
mkdirSync(sortie, { recursive: true });
const navigateur = await chromium.launch();
try {
  const page = await navigateur.newPage({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: 1 });
  const adresse = `${base}/cinematique.html?capture=1&fps=${fps}&gfx=${gfx}${version === 'youtube' ? '&version=youtube' : ''}`;
  await page.goto(adresse);
  await page.waitForFunction(() => window.__zsCapture, null, { timeout: 180_000 });
  const total = await page.evaluate(() => window.__zsCapture.images);
  const de = Math.max(0, Number(opt('de', '0')));
  const a = Math.min(total - 1, Number(opt('a', String(total - 1))));
  for (let i = de; i <= a; i += 1) {
    await page.evaluate((n) => window.__zsCapture.aller(n), i);
    await page.screenshot({ path: join(sortie, `img-${String(i).padStart(5, '0')}.png`) });
    if (i % fps === 0) process.stdout.write(`\r${i}/${total - 1} images`);
  }
  const son = await page.evaluate(() => window.__zsCapture.audio());
  writeFileSync(join(sortie, 'son.wav'), Buffer.from(son.wav, 'base64'));
  process.stdout.write(`\nImages ${de} à ${a} et son (${son.secondes.toFixed(1)} s) dans ${sortie}.\n`);
  process.stdout.write(`Vidéo : ffmpeg -framerate ${fps} -start_number ${de} -i ${join(sortie, 'img-%05d.png')} -i ${join(sortie, 'son.wav')} -c:v libx264 -pix_fmt yuv420p -crf 18 -c:a aac -b:a 192k -shortest ${join(sortie, `cinematique-${version}.mp4`)}\n`);
} finally {
  await navigateur.close();
  serveur?.kill();
}
