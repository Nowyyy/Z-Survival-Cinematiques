import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Lot 14b (partie B) : planche des visages (planche-visages.html). ?test=1 : window.__zsPlanche (état, réglages, transition à un temps donné).
// Chaque réglage s'affiche sans erreur, sous les budgets (400 appels, 60 000 triangles ; gros plan ≤ 3 000 triangles par personnage) ; transition
// des yeux jouable ; mouvement réduit (rotation coupée, coupe franche) ; aucune requête externe ; aucune écriture ; axe sans violation.
const BRUIT = /GL Driver Message|willReadFrequently|GPU stall/;
test.use({ viewport: { width: 667, height: 375 } });

async function ouvrir(page, baseURL, suivi, adresse = '/planche-visages.html?test=1') {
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
  await page.waitForFunction(() => window.__zsPlanche?.getState?.().pret === true || window.__zsPlanche?.getState?.().erreur, null, { timeout: 90_000 });
}

test('planche des visages : s\'ouvre, chaque réglage sous les budgets, transition des yeux jouable, aucune requête externe ni écriture', async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi);
  const depart = await page.evaluate(() => window.__zsPlanche.getState());
  expect(depart.erreur).toBe(null);
  expect(depart.reduit).toBe(false);
  expect(depart.reglages.rotation).toBe(true);
  expect(['A', 'B', 'C']).toContain(depart.choix);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('#planche-retenu')).toContainText(depart.choix);
  const regler = (r) => page.evaluate((x) => window.__zsPlanche.regler(x), r);
  for (const perso of ['pilote', 'camarade', 'camarade-zombie']) {
    for (const vue of ['visage', 'mains', 'pied']) {
      const s = await regler({ perso, vue, affichage: 'visages', niveau: 'gros-plan' });
      expect(s.persos.map((p) => p.variante), `${perso} ${vue}`).toEqual(['A', 'B', 'C']);
      for (const p of s.persos) expect(p.triangles, p.cle).toBeLessThanOrEqual(3000);
      expect(s.render.calls, `${perso} ${vue}`).toBeGreaterThan(0);
      expect(s.render.calls).toBeLessThanOrEqual(400);
      expect(s.render.triangles).toBeLessThanOrEqual(60_000);
    }
  }
  for (const niveau of ['riche', 'simple']) {
    const s = await regler({ affichage: 'persos', niveau, eclairage: 'nuit' });
    expect(s.persos.map((p) => p.role)).toEqual(['pilote', 'camarade', 'camarade-zombie']);
    expect(s.render.triangles).toBeLessThanOrEqual(60_000);
  }
  // Camarade zombie : peau pâle (tenue « zombie »), yeux de zombie.
  const z = await regler({ affichage: 'un', perso: 'camarade-zombie', niveau: 'gros-plan', visage: 'B' });
  expect(z.persos[0]).toMatchObject({ peau: 'zombie', tenue: 1, yeux: 1, echelles: { eyeL: 0, eyeZL: 1, zombie: 1 } });
  // Transition des yeux du camarade humain : paupières closes, puis peau pâle au spasme, yeux qui changent, état final.
  await regler({ perso: 'camarade', affichage: 'un', visage: 'A' });
  expect((await page.evaluate(() => window.__zsPlanche.getState())).persos[0]).toMatchObject({ peau: 'humain', tenue: 0, yeux: 0, echelles: { eyeL: 1, eyeZL: 0 } });
  const clos = await page.evaluate(() => window.__zsPlanche.transitionA(0.8));
  expect(clos.persos[0]).toMatchObject({ peau: 'humain', paupieres: 1 });
  const milieu = await page.evaluate(() => window.__zsPlanche.transitionA(1.3));
  expect(milieu.persos[0]).toMatchObject({ peau: 'zombie', tenue: 1 });
  expect(milieu.persos[0].yeux).toBeGreaterThan(0);
  expect(milieu.persos[0].yeux).toBeLessThan(1);
  const fin = await page.evaluate(() => window.__zsPlanche.transitionA(2.2));
  expect(fin.persos[0]).toMatchObject({ peau: 'zombie', yeux: 1, echelles: { eyeL: 0, eyeZL: 1 } });
  // Commandes de la page : bouton de la transition, curseur des yeux, rotation.
  await page.click('#ctl-transition');
  expect((await page.evaluate(() => window.__zsPlanche.getState())).transition).not.toBe(null);
  await page.locator('#ctl-yeux').fill('0');
  expect((await page.evaluate(() => window.__zsPlanche.getState())).persos[0]).toMatchObject({ peau: 'humain', yeux: 0 });
  await page.click('#ctl-rotation');
  await expect(page.locator('#ctl-rotation')).toHaveAttribute('aria-pressed', 'false');
  await page.selectOption('#ctl-visage', 'C');
  expect((await page.evaluate(() => window.__zsPlanche.getState())).persos[0].variante).toBe('C');
  await expect(page.locator('#mesure-persos li')).toHaveCount(1);
  expect(await page.evaluate(() => window.__ecritures)).toBe(0);
  expect(suivi.externes).toEqual([]);
  expect(suivi.problemes).toEqual([]);
});

test('planche des visages : mouvement réduit (rotation coupée, coupe franche des yeux) et ?sang=0', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi, '/planche-visages.html?test=1&sang=0');
  const s = await page.evaluate(() => window.__zsPlanche.regler({ perso: 'camarade', affichage: 'un' }));
  expect(s).toMatchObject({ reduit: true, sang: false, reglages: { rotation: false } });
  await expect(page.locator('#ctl-rotation')).toBeDisabled();
  await expect(page.locator('#planche-reduit')).toBeVisible();
  const a = s.persos[0].angle;
  await page.waitForTimeout(400);
  expect((await page.evaluate(() => window.__zsPlanche.getState())).persos[0].angle).toBe(a);
  expect((await page.evaluate(() => window.__zsPlanche.transitionA(0.9))).persos[0]).toMatchObject({ peau: 'humain', yeux: 0, paupieres: 0 });
  expect((await page.evaluate(() => window.__zsPlanche.transitionA(1))).persos[0]).toMatchObject({ peau: 'zombie', yeux: 1 });
  expect(suivi.problemes).toEqual([]);
});

test('planche des visages : axe sans violation', async ({ page, baseURL }) => {
  test.setTimeout(120_000);
  const suivi = { externes: [], problemes: [] };
  await ouvrir(page, baseURL, suivi);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.evaluate(() => window.__zsPlanche.regler({ affichage: 'persos', vue: 'buste' }));
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(suivi.problemes).toEqual([]);
});
