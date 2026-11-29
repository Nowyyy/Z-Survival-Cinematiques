import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Lot 14a : page technique des cinématiques (cinematique.html, animatique du niveau 1). ?test=1 : window.__zsCine (état, aller à un temps donné).
// Les 12 plans s'affichent sans erreur, sous les budgets (400 appels, 60 000 triangles) ; aucune requête externe ; aucune écriture ; axe sans violation.
const BRUIT = /GL Driver Message|willReadFrequently|GPU stall/;
// Téléphone en paysage (667 × 375) : la taille des tests du jeu (rendu logiciel plus rapide) et celle visée par la page.
test.use({ viewport: { width: 667, height: 375 } });

async function ouvrir(page, baseURL, suivi, adresse = '/cinematique.html?test=1') {
  page.on('request', (r) => !r.url().startsWith(baseURL) && !r.url().startsWith('data:') && !r.url().startsWith('blob:') && suivi.externes.push(r.url()));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !BRUIT.test(m.text()) && suivi.problemes.push(m.text()));
  page.on('pageerror', (e) => suivi.problemes.push(e.message));
  page.on('response', (r) => r.status() >= 400 && suivi.problemes.push(`${r.status()} ${r.url()}`));
  await page.addInitScript(() => {
    window.__ecritures = 0;
    for (const m of ['setItem', 'removeItem', 'clear']) {
      const natif = Storage.prototype[m];
      Storage.prototype[m] = function ecrire(...args) {
        window.__ecritures += 1;
        return natif.apply(this, args);
      };
    }
  });
  await page.goto(adresse);
  await expect(page.locator('#app')).toBeVisible();
  await page.waitForFunction(() => window.__zsCine?.getState?.().pret === true || window.__zsCine?.getState?.().erreur, null, { timeout: 90_000 });
}

test('cinématique du niveau 1 : la page s\'ouvre, ?test=1 va à un temps donné, les 12 plans s\'affichent sans erreur sous les budgets', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi);
  const depart = await page.evaluate(() => window.__zsCine.getState());
  expect(depart.erreur).toBe(null);
  expect(depart.pret).toBe(true);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  expect(depart.duree).toBe(76.5);
  expect(depart.plans).toHaveLength(12);
  expect(depart.lecture).toBe(false);
  for (const [i, p] of depart.plans.entries()) {
    const s = await page.evaluate((x) => window.__zsCine.aller(x), p.debut + p.duree / 2);
    expect(s.plan.index, p.id).toBe(i);
    expect(s.plan.id).toBe(p.id);
    expect(s.render.calls, p.id).toBeGreaterThan(0);
    expect(s.render.calls, p.id).toBeLessThanOrEqual(400);
    expect(s.render.triangles, p.id).toBeLessThanOrEqual(60_000);
    await expect(page.locator('#cine-plan')).toContainText(`Plan ${i + 1}/12`);
  }
  // Retours 1 : l'épave de la carte (avion, cratère, traînée) est retirée du rendu avant l'impact du plan 5, remise ensuite.
  const avant = await page.evaluate(() => window.__zsCine.aller(24.5));
  expect(avant.epave.visible).toBe(false);
  expect(avant.epave.maillages).toBeGreaterThanOrEqual(2);
  expect(avant.epave.triangles).toBeGreaterThan(400);
  expect((await page.evaluate(() => window.__zsCine.aller(27))).epave.visible).toBe(true);
  // Aller à un temps donné : même état qu'une seconde fois (déterministe), plan et horloge suivent.
  const a = await page.evaluate(() => window.__zsCine.aller(45.2));
  const b = await page.evaluate(() => window.__zsCine.aller(45.2));
  expect(b.camera).toEqual(a.camera);
  expect(b.acteurs).toEqual(a.acteurs);
  expect(a.plan.id).toBe('p08-colt');
  await expect(page.locator('#cine-horloge')).toHaveText('45,2 / 76,5 s');
  expect(a.render.max.calls).toBeLessThanOrEqual(400);
  expect(a.render.max.triangles).toBeLessThanOrEqual(60_000);
  // Commandes : plan suivant et précédent.
  await page.click('#ctl-suivant');
  expect((await page.evaluate(() => window.__zsCine.getState())).plan.id).toBe('p09-silhouettes');
  await page.click('#ctl-precedent');
  expect((await page.evaluate(() => window.__zsCine.getState())).t).toBe(42);
  // Aucun son sans geste ; rien d'écrit dans le stockage ; aucune requête externe ; aucune erreur.
  expect((await page.evaluate(() => window.__zsCine.getState())).sons.journal.filter((e) => e.joue)).toEqual([]);
  expect(await page.evaluate(() => window.__ecritures)).toBe(0);
  expect(suivi.externes).toEqual([]);
  expect(suivi.problemes).toEqual([]);
});

test('cockpit (lot 14b-C) : visages du menu, gros plan selon la taille de la tête, mains au manche, peau pâle au spasme, manche en avant, fumée', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi);
  const aller = (x) => page.evaluate((t) => window.__zsCine.aller(t), x);
  // Plan 1 : l'avion de loin, visages au niveau normal ; plan 2 : gros plans (au plus deux), main droite du pilote au manche.
  const p1 = await aller(3);
  expect(p1.cine.visage).toBe('A');
  expect(p1.cine.niveaux).toEqual({ 'pilote-vol': 'normal', 'camarade-vol': 'normal' });
  const p2 = await aller(8);
  expect(Object.values(p2.cine.niveaux).filter((n) => n === 'gros-plan').length).toBeLessThanOrEqual(2);
  expect(p2.cine.niveaux['camarade-vol']).toBe('gros-plan');
  expect(p2.cine.mainManche).toBeLessThan(0.5);
  expect(p2.cine.peau['camarade-vol']).toBe('humain');
  // Plan 3 : peau humaine avant le spasme, pâle après ; plan 4 : manche poussé, fumée du piqué.
  expect((await aller(14.5)).cine.peau['camarade-vol']).toBe('humain');
  expect((await aller(16.5)).cine.peau['camarade-vol']).toBe('zombie');
  const p4 = await aller(21.5);
  expect(p4.cine.manche).toBe(24);
  expect(p4.cine.fumee).toBeGreaterThan(10);
  expect(p4.cine.mainManche).toBeLessThan(3);
  // Au sol : le camarade est zombie (peau pâle), visages intégrés.
  const p8 = await aller(45);
  expect(p8.cine.peau.camarade).toBe('zombie');
  for (const s of [p1, p2, p4, p8]) {
    expect(s.render.calls).toBeLessThanOrEqual(400);
    expect(s.render.triangles).toBeLessThanOrEqual(60_000);
  }
  // Déterministe : même temps, mêmes têtes.
  expect((await aller(16.5)).cine.tetes).toEqual((await aller(16.5)).cine.tetes);
  expect(suivi.externes).toEqual([]);
  expect(suivi.problemes).toEqual([]);
});

test('au sol (lot 14b-D) : Colt ramassé à la main, sang selon blood.js (taches et gouttes), aucun sang à ?sang=0', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi);
  const aller = (x) => page.evaluate((t) => window.__zsCine.aller(t), x);
  const avant = await aller(42 + 2.4);
  expect(avant.cine.objets.pilote).toBe(null);
  expect(avant.acteurs).toContain('colt');
  const arme = await aller(42 + 3.0);
  expect(arme.cine.objets.pilote).toBe('colt');
  expect(arme.acteurs).not.toContain('colt');
  expect(arme.acteurs).not.toContain('pilote-arme');
  expect(arme.cine.sang).toEqual({ particules: 0, taches: 0 });
  const tir = await aller(42 + 4.6);
  expect(tir.cine.sang.particules).toBeGreaterThan(0);
  expect(tir.cine.sang.taches).toBeGreaterThan(0);
  expect((await aller(42 + 4.6)).cine.sang).toEqual(tir.cine.sang);
  // Plan 9 : les taches restent ; plans 6 et 7 : personnages de la cinématique sous les budgets.
  expect((await aller(50)).cine.sang.taches).toBeGreaterThan(0);
  for (const x of [29, 31, 37.5, 40, 41.6]) {
    const s = await aller(x);
    expect(s.render.calls, String(x)).toBeLessThanOrEqual(400);
    expect(s.render.triangles, String(x)).toBeLessThanOrEqual(60_000);
  }
  expect(suivi.externes).toEqual([]);
  expect(suivi.problemes).toEqual([]);
  const sans = { externes: [], problemes: [] };
  const p2 = await page.context().newPage();
  await ouvrir(p2, baseURL, sans, '/cinematique.html?test=1&sang=0&t=46.6');
  expect((await p2.evaluate(() => window.__zsCine.getState())).cine.sang).toEqual({ particules: 0, taches: 0 });
  expect(sans.problemes).toEqual([]);
});

test('fuite et barricade (lot 14b-E) : Colt gardé, planches tenues puis posées, silhouettes ; variante « saut-enjambe » (?saut=enjambe)', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi);
  const aller = (x) => page.evaluate((t) => window.__zsCine.aller(t), x);
  const p9 = await aller(50.5);
  expect(p9.variante).toBe(null);
  expect(p9.cine.objets.pilote).toBe('colt');
  expect(p9.acteurs.filter((id) => id.startsWith('silhouette-')).length).toBeGreaterThan(0);
  expect((await aller(58)).cine.objets.pilote).toBe('colt');
  const p11 = await aller(61 + 0.4);
  expect(p11.cine.objets.pilote).toBe('planches');
  expect(p11.fenetre.planches).toBe(0);
  const pose = await aller(61 + 1.2);
  expect(pose.cine.objets.pilote).toBe(null);
  expect(pose.fenetre.planches).toBe(2);
  for (const x of [50.5, 58, 61.4, 64.6, 70]) {
    const st = await aller(x);
    expect(st.render.calls, String(x)).toBeLessThanOrEqual(400);
    expect(st.render.triangles, String(x)).toBeLessThanOrEqual(60_000);
  }
  expect(suivi.problemes).toEqual([]);
  const autre = { externes: [], problemes: [] };
  const p2 = await page.context().newPage();
  await ouvrir(p2, baseURL, autre, '/cinematique.html?test=1&saut=enjambe&t=59.6');
  const e = await p2.evaluate(() => window.__zsCine.getState());
  expect(e).toMatchObject({ variante: 'saut-enjambe', duree: 77.1 });
  expect(e.plan.id).toBe('p10-fenetre');
  await expect(p2.locator('#cine-horloge')).toContainText('77,1');
  expect(autre.problemes).toEqual([]);
  expect(suivi.externes).toEqual([]);
});

test('décor (lot 14b-F) : couchant qui s\'éteint, campagne, voiles de brume, lumière du feu, petit feu de l\'extinction, ombres figées au plan 12', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi, '/cinematique.html?test=1&gfx=eleve');
  const aller = (x) => page.evaluate((t) => window.__zsCine.aller(t), x);
  const p1 = await aller(1);
  expect(p1.decor.crepuscule).toBeLessThan(0.1);
  expect(p1.decor.bocage).toBeGreaterThan(1000);
  expect((await aller(23)).decor.crepuscule).toBeGreaterThan(0.9);
  const p7 = await aller(38.6);
  expect(p7.decor.voiles).toBeGreaterThan(0);
  expect(p7.decor.lumiereFeu).toBeGreaterThan(1);
  expect((await aller(62)).decor.petitFeu).toBe(true);
  expect((await aller(66.7)).decor.ombresFigees).toBe(false);
  const fin = await aller(71);
  expect(fin.decor.ombresFigees).toBe(true);
  expect(fin.decor.voiles).toBe(0);
  expect(fin.render.calls).toBeLessThanOrEqual(400);
  expect(suivi.externes).toEqual([]);
  expect(suivi.problemes).toEqual([]);
});

test('sons (lot 14c) : rien avant le geste ; après « Lecture », le moteur (son long de la cinématique) reprend à sa place', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi, '/cinematique.html?test=1&gfx=faible&t=3');
  await page.waitForFunction(() => window.__zsCine.getState().sons.pret === true, null, { timeout: 60_000 });
  expect((await page.evaluate(() => window.__zsCine.getState())).sons.journal).toEqual([]);
  await page.click('#ctl-lecture');
  await page.waitForTimeout(600);
  const j = (await page.evaluate(() => window.__zsCine.getState())).sons.journal;
  expect(j.find((e) => e.son === 'cine-moteur')).toMatchObject({ joue: true });
  await page.click('#ctl-lecture');
  expect(suivi.problemes).toEqual([]);
});

test('mode capture et version YouTube (lot 14e) : commandes masquées, images au pas fixe, titre de fin, son complet en WAV', async ({ page, baseURL }) => {
  test.setTimeout(180_000);
  const suivi = { externes: [], problemes: [] };
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !BRUIT.test(m.text()) && suivi.problemes.push(m.text()));
  page.on('pageerror', (e) => suivi.problemes.push(e.message));
  page.on('request', (r) => !r.url().startsWith(baseURL) && !r.url().startsWith('data:') && !r.url().startsWith('blob:') && suivi.externes.push(r.url()));
  await page.goto('/cinematique.html?capture=1&version=youtube&gfx=faible&fps=30');
  await page.waitForFunction(() => window.__zsCapture, null, { timeout: 90_000 });
  const c = await page.evaluate(() => ({ fps: window.__zsCapture.fps, duree: window.__zsCapture.duree, images: window.__zsCapture.images, variante: window.__zsCapture.variante }));
  expect(c).toEqual({ fps: 30, duree: 74.5, images: Math.floor(74.5 * 30) + 1, variante: 'youtube' });
  await expect(page.locator('#cine-barre')).toBeHidden();
  await expect(page.locator('#cine-mesure')).toBeHidden();
  expect(await page.evaluate(() => window.__zsCapture.aller(30 * 20))).toMatchObject({ plan: 'p04-lutte' });
  const fin = await page.evaluate((n) => window.__zsCapture.aller(n), c.images - 1);
  expect(fin.plan).toBe('p12-fin');
  await expect(page.locator('#cine-titre-fin')).toHaveText('Z-SURVIVAL');
  const son = await page.evaluate(() => window.__zsCapture.audio());
  expect(son.wav.startsWith('UklGR')).toBe(true);
  expect(son.secondes).toBeCloseTo(74.5, 1);
  expect(son.places).toBeGreaterThan(30);
  expect(son.pic).toBeGreaterThan(0.1);
  expect(suivi.externes).toEqual([]);
  expect(suivi.problemes).toEqual([]);
});

test('cinématique : axe sans violation (commandes visibles, puis masquées)', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi, '/cinematique.html?test=1&gfx=faible&t=30');
  expect((await page.evaluate(() => window.__zsCine.getState())).preset).toBe('faible');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.click('#ctl-masquer');
  await expect(page.locator('#ctl-masquer')).toHaveAttribute('aria-pressed', 'true');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(suivi.problemes).toEqual([]);
});
