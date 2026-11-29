import { defineConfig } from '@playwright/test';

// En CI, Chrome du runner ; en local, le Chromium préinstallé (jamais « playwright install »).
const channel = process.env.CI ? 'chrome' : undefined;

export default defineConfig({
  testDir: 'tests/e2e',
  // Rendu logiciel (CI sans carte graphique) : une image peut durer plusieurs secondes.
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', locale: 'fr-FR', channel },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
});
