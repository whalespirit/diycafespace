import { describe, expect, it } from 'vitest';
import config from '../../playwright.config';

describe('Playwright test server', () => {
  it('uses a portable Astro command with telemetry disabled and never reuses a stale server', () => {
    const webServer = config.webServer as {
      command: string;
      env?: Record<string, string | undefined>;
      reuseExistingServer?: boolean;
    };

    expect(webServer.command).toBe('npm run dev -- --host 127.0.0.1 --port 4321');
    expect(webServer.env?.ASTRO_TELEMETRY_DISABLED).toBe('1');
    expect(webServer.reuseExistingServer).toBe(false);
  });
});
