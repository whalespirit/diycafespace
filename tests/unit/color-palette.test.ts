import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

describe('site accent palette', () => {
  it('uses the approved coffee gold instead of fluorescent chartreuse', async () => {
    const stylesheetPath = fileURLToPath(new URL('../../src/styles/global.css', import.meta.url));
    const stylesheet = await readFile(stylesheetPath, 'utf8');

    expect(stylesheet).toContain('--accent-coffee-gold: #D8B95A;');
    expect(stylesheet).not.toContain('#C7D63B');
    expect(stylesheet).not.toContain('acid-chartreuse');
  });
});
