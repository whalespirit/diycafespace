import { execFile as execFileCallback } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { expect, test } from 'vitest';

const execFile = promisify(execFileCallback);
const workspaceRoot = path.resolve('.');
const astroCli = path.join(workspaceRoot, 'node_modules', 'astro', 'astro.js');
const measurementId = 'G-YNW939YPMT';

test('includes the configured Google Analytics tag once on every page', async () => {
  const outputDirectory = await mkdtemp(path.join(tmpdir(), 'diy-cafe-space-ga-'));

  try {
    await execFile(process.execPath, [astroCli, 'build', '--root', workspaceRoot, '--outDir', outputDirectory], {
      cwd: workspaceRoot,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
    });

    const articleSlug = (await readdir(path.join(outputDirectory, 'articles'), { withFileTypes: true }))
      .find((entry) => entry.isDirectory())?.name;
    expect(articleSlug).toBeTruthy();

    const pages = [
      path.join(outputDirectory, 'index.html'),
      path.join(outputDirectory, 'about', 'index.html'),
      path.join(outputDirectory, 'articles', articleSlug!, 'index.html'),
    ];

    for (const page of pages) {
      const html = await readFile(page, 'utf8');
      expect(html.match(new RegExp(`googletagmanager\\.com/gtag/js\\?id=${measurementId}`, 'g'))).toHaveLength(1);
      expect(html.match(new RegExp(`gtag\\('config', '${measurementId}'\\)`, 'g'))).toHaveLength(1);
    }
  } finally {
    await rm(outputDirectory, { recursive: true, force: true });
  }
}, 90_000);
