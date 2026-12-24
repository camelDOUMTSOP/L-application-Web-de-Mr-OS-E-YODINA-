import { defineConfig, devices } from '@playwright/test';

/** Tests e2e : API réelle (wrangler dev + D1 locale), site public et admin servis après build. */
export default defineConfig({
  testDir: './e2e/tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
    locale: 'fr-FR',
    // Optionnel : navigateur Chromium déjà installé (ex. PW_CHROMIUM_PATH=/opt/pw-browsers/chromium/chrome).
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /(public|a11y|member)\.spec\.ts/ },
  ],
  webServer: [
    { command: 'node e2e/start-api.mjs', url: 'http://localhost:8787/api/health', reuseExistingServer: !process.env.CI, timeout: 120_000 },
    { command: 'npm run build -w @yodina/web && node e2e/serve-static.mjs apps/web/dist 4173', url: 'http://localhost:4173/fr/', reuseExistingServer: !process.env.CI, timeout: 240_000 },
    { command: 'npm run build -w @yodina/admin && node e2e/serve-static.mjs apps/admin/dist 4174 --spa', url: 'http://localhost:4174/', reuseExistingServer: !process.env.CI, timeout: 240_000 },
  ],
});
