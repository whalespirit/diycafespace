import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

describe('lifestyle landing layout', () => {
  it('renders all lifestyle stories in one compact register without a featured card', async () => {
    const layoutPath = fileURLToPath(new URL('../../src/layouts/ModuleLanding.astro', import.meta.url));
    const storyGridPath = fileURLToPath(new URL('../../src/components/StoryGrid.astro', import.meta.url));
    const [layout, storyGrid] = await Promise.all([
      readFile(layoutPath, 'utf8'),
      readFile(storyGridPath, 'utf8'),
    ]);

    expect(layout).toContain('data-lifestyle-register');
    expect(layout).not.toContain('data-landing-marker="chronicle-feature"');
    expect(storyGrid).toContain("variant === 'lifestyle' ? []");
  });
});
