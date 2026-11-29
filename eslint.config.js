import { readFileSync } from 'node:fs';
import js from '@eslint/js';
import globals from 'globals';

// La copie figée du jeu (jeu-source.json) n'est pas analysée : elle est vérifiée dans Z-Survival et jamais modifiée ici.
const copie = Object.keys(JSON.parse(readFileSync(new URL('./jeu-source.json', import.meta.url), 'utf8')).fichiers);

export default [
  { ignores: ['node_modules/', 'playwright-report/', 'test-results/', 'vendor/', ...copie] },
  js.configs.recommended,
  {
    files: ['js/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: globals.browser },
  },
  {
    files: ['js/core/**/*.js'],
    languageOptions: { globals: {} },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.mjs', '*.config.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
  },
];
