import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  use: {
    baseURL: 'http://127.0.0.1:4321',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4321',
    env: {
      ASTRO_TELEMETRY_DISABLED: '1',
    },
    url: 'http://127.0.0.1:4321/assets/brand/favicon.svg',
    reuseExistingServer: false,
  },
});
