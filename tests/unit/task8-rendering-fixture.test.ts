import { execFile as execFileCallback } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from 'vitest';

const execFile = promisify(execFileCallback);
const fixtureRoot = path.resolve('tests/fixtures/task8-rendering');
const astroCli = path.resolve('node_modules/astro/astro.js');

test('renders the isolated malicious Markdown and optional article-state fixture safely and in order', async () => {
  const outputDirectory = await mkdtemp(path.join(tmpdir(), 'task8-rendering-fixture-'));

  try {
    await execFile(process.execPath, [astroCli, 'build', '--root', fixtureRoot, '--outDir', outputDirectory], {
      cwd: process.cwd(),
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    });
    const html = await readFile(path.join(outputDirectory, 'index.html'), 'utf8');
    const articleBody = html.match(/data-article-body>([\s\S]*?)<\/div><\/div> <figure/)?.[1];

    expect(articleBody).toBeDefined();
    expect(articleBody).not.toMatch(/<script|<iframe|onerror=|src=\"x\"/i);
    expect(articleBody).toContain('href="https://example.com/source"');
    expect(html).toContain('Updated August 2, 2026');
    expect(html).toContain('Can this render a FAQ?');
    expect(html).toContain('href="/articles/related-fixture/"');
    expect(html.indexOf('data-article-body')).toBeLessThan(html.indexOf('data-article-faq'));
    expect(html.indexOf('data-article-faq')).toBeLessThan(html.indexOf('data-article-related'));
  } finally {
    await Promise.all([
      rm(outputDirectory, { recursive: true, force: true }),
      rm(path.join(fixtureRoot, '.astro'), { recursive: true, force: true }),
      rm(path.join(fixtureRoot, 'node_modules'), { recursive: true, force: true }),
    ]);
  }
});
