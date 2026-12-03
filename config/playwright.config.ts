import { defineConfig, devices } from '@playwright/test';

/**
 * playwright.config.ts — Configuração oficial de testes End-to-End para o QAleph Global.
 * Executa cenários automatizados contra os containers Docker locais ou ambiente de homologação.
 */
export default defineConfig({
  testDir: '../tests/e2e',
  outputDir: '../reports/playwright/artifacts',
  timeout: 30 * 1000,
  expect: {
    timeout: 5000,
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ['html', { outputFolder: '../reports/playwright/html', open: 'never' }],
    ['junit', { outputFile: '../reports/playwright/results.xml' }],
    ['json', { outputFile: '../reports/playwright/results.json' }],
  ],

  use: {
    // Endereço base da aplicação (Nginx proxy reverso na porta 80 ou variável de ambiente)
    baseURL: process.env.BASE_URL || 'http://localhost:80',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    ignoreHTTPSErrors: true,
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
