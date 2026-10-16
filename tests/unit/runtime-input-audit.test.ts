import { execFile as execFileCallback } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, expect, test } from 'vitest';
import { auditRuntimeInputs } from '../../scripts/audit-runtime-inputs.mjs';

const execFile = promisify(execFileCallback);
const auditCli = path.resolve('scripts/audit-runtime-inputs.mjs');
const bindingFixtureRoots = new Set<string>();
const auditFixtureRoots = new Set<string>();
const expectedFixtureTempSnapshots: string[][] = [];
// These cases copy and build the full 44-page site. Keep the timeout above
// observed Windows filesystem + Astro build time while retaining a hard cap.
const productionRuntimeAuditTimeout = 90_000;

afterEach(async () => {
  const tempRoot = await realpath(tmpdir());
  const auditRoots = [...auditFixtureRoots];
  auditFixtureRoots.clear();
  for (const root of auditRoots) {
    const resolvedRoot = await realpath(root);
    if (path.dirname(resolvedRoot) !== tempRoot || !/^task9-runtime-input-[A-Za-z0-9]+$/.test(path.basename(resolvedRoot))) {
      throw new Error(`Refusing cleanup outside an allocated runtime-audit fixture root: ${root}`);
    }
    await rm(resolvedRoot, { recursive: true, force: true });
    await expect(lstat(root), `Runtime-audit fixture residue after test: ${root}`).rejects.toMatchObject({ code: 'ENOENT' });
  }
  for (const expectedRoots of expectedFixtureTempSnapshots.splice(0)) {
    expect(await runOwnedTempRoots('task9-runtime-input-'), 'Task 9 runtime-input fixture roots after cleanup').toEqual(expectedRoots);
  }

  const createdRoots = [...bindingFixtureRoots];
  bindingFixtureRoots.clear();
  for (const root of createdRoots) {
    // Only roots allocated by this test file are eligible. Check their actual
    // location before removing a junction or recursively deleting any files.
    const fixtureParent = await realpath(path.resolve('.superpowers'));
    const resolvedRoot = await realpath(root);
    if (path.dirname(resolvedRoot) !== fixtureParent
      || !/^task9-story-card-binding-[A-Za-z0-9]+$/.test(path.basename(resolvedRoot))
      || (await lstat(root)).isSymbolicLink()) {
      throw new Error(`Refusing cleanup outside the allocated fixture root: ${root}`);
    }
    const dependencyLink = path.join(resolvedRoot, 'node_modules');
    const linkStats = await lstat(dependencyLink).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return undefined;
      throw error;
    });
    if (linkStats) {
      if (!linkStats.isSymbolicLink()
        || await realpath(dependencyLink) !== await realpath(path.resolve('node_modules'))) {
        throw new Error(`Refusing cleanup of an unexpected dependency entry: ${dependencyLink}`);
      }
      // Unlink the junction itself, never recursively traverse its target.
      await unlink(dependencyLink);
    }
    await rm(resolvedRoot, { recursive: true, force: true });
    await expect(lstat(root), `Binding fixture residue after test: ${root}`).rejects.toMatchObject({ code: 'ENOENT' });
    expect((await lstat(path.resolve('node_modules/astro/astro.js'))).isFile()).toBe(true);
  }
});

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex').toUpperCase();
}

async function runOwnedTempRoots(prefix: string): Promise<string[]> {
  const tempRoot = await realpath(tmpdir());
  return (await readdir(tempRoot, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && entry.name.startsWith(prefix))
    .map((entry) => path.join(tempRoot, entry.name))
    .sort();
}

async function fixture(overrides: Record<string, unknown> = {}, pageSource = '<img src="/assets/logo.svg">\n'): Promise<{ root: string; manifestPath: string }> {
  const root = await mkdtemp(path.join(tmpdir(), 'task9-runtime-input-'));
  auditFixtureRoots.add(root);
  await mkdir(path.join(root, 'src'), { recursive: true });
  await mkdir(path.join(root, 'public', 'assets'), { recursive: true });
  await mkdir(path.join(root, 'imports'), { recursive: true });
  await writeFile(path.join(root, 'src', 'main.ts'), 'export const ready = true;\n');
  await writeFile(path.join(root, 'src', 'page.astro'), pageSource);
  await writeFile(path.join(root, 'public', 'assets', 'logo.svg'), '<svg/>\n');
  await writeFile(path.join(root, 'imports', 'leak.txt'), 'not runtime\n');
  await writeFile(path.join(root, 'public', 'assets', 'rejected.svg'), '<svg>rejected</svg>\n');
  const manifest = {
    schema_version: 'v1',
    runtime_inputs: {
      source: ['src/main.ts', 'src/page.astro'],
      public_assets: ['public/assets/logo.svg'],
    },
    integrity_references: [],
    rejection_rules: {
      forbidden_locations: ['imports/'],
    },
    rejected_source_signatures: [],
    ...overrides,
  };
  const manifestPath = path.join(root, 'manifest.json');
  await writeFile(manifestPath, JSON.stringify(manifest));
  return { root, manifestPath };
}

test('audits the clean runtime manifest with zero blocking findings', async () => {
  const input = await fixture();
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.blocking_findings).toBe(0);
  expect(result.findings).toEqual([]);
  expect(result.sourceReads).toContain('src/page.astro');
});

test('allows only an explicitly approved remote runtime asset', async () => {
  const approvedUrl = 'https://www.googletagmanager.com/gtag/js?id=G-YNW939YPMT';
  const input = await fixture({
    rejection_rules: {
      forbidden_locations: ['imports/'],
      allowed_remote_runtime_assets: [approvedUrl],
    },
  }, `<script src="${approvedUrl}"></script>\n<script src="https://cdn.example/runtime.js"></script>\n`);

  const result = await auditRuntimeInputs(input.root, input.manifestPath);

  expect(result.findings).not.toContainEqual(expect.objectContaining({ message: expect.stringContaining(approvedUrl) }));
  expect(result.findings).toContainEqual(expect.objectContaining({
    code: 'remote-runtime-asset',
    message: expect.stringContaining('https://cdn.example/runtime.js'),
  }));
});

test('removes its fresh rendered output after a successful production runtime audit', async () => {
  const before = await runOwnedTempRoots('task9-runtime-render-');
  const fixtureBefore = await runOwnedTempRoots('task9-runtime-input-');
  const result = await auditRuntimeInputs(path.resolve('.'), path.resolve('docs/planning/runtime-input-manifest-v1.json'));
  expect(result.blocking_findings).toBe(0);
  expect(await runOwnedTempRoots('task9-runtime-render-')).toEqual(before);
  const input = await fixture();
  expect((await auditRuntimeInputs(input.root, input.manifestPath)).blocking_findings).toBe(0);
  expectedFixtureTempSnapshots.push(fixtureBefore);
}, productionRuntimeAuditTimeout);

test('removes its fresh rendered output when the isolated production build fails', async () => {
  const before = await runOwnedTempRoots('task9-runtime-render-');
  const fixtureBefore = await runOwnedTempRoots('task9-runtime-input-');
  const input = await fixture({
    resolved_dynamic_references: [{ expression: 'article.featuredImage', content_source: 'src/page.astro' }],
  }, '<img src={`/${article.featuredImage}`}>');
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.blocking_findings).toBeGreaterThan(0);
  expect(await runOwnedTempRoots('task9-runtime-render-')).toEqual(before);
  expectedFixtureTempSnapshots.push(fixtureBefore);
}, productionRuntimeAuditTimeout);

test.each([
  ['missing-file', { runtime_inputs: { source: ['src/missing.ts'], public_assets: ['public/assets/logo.svg'] } }],
  ['case-mismatch', { runtime_inputs: { source: ['src/Main.ts'], public_assets: ['public/assets/logo.svg'] } }],
  ['absolute-local-path', { runtime_inputs: { source: ['C:/workspace/src/main.ts'], public_assets: ['public/assets/logo.svg'] } }],
  ['forbidden-location', { runtime_inputs: { source: ['imports/leak.txt'], public_assets: ['public/assets/logo.svg'] } }],
  ['unresolved-dynamic-path', { runtime_inputs: { source: ['src/${route}.ts'], public_assets: ['public/assets/logo.svg'] } }],
  ['remote-runtime-asset', { runtime_inputs: { source: ['https://cdn.example/runtime.js'], public_assets: ['public/assets/logo.svg'] } }],
  ['rejected-source-signature', { runtime_inputs: { source: ['src/main.ts'], public_assets: ['public/assets/rejected.svg'] }, rejected_source_signatures: [{ path: 'public/assets/rejected.svg', sha256: sha256('<svg>rejected</svg>\n') }] }],
] as const)('rejects the %s fixture through the executable audit', async (_name, overrides) => {
  const input = await fixture(overrides);
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.blocking_findings).toBeGreaterThan(0);
  expect(result.findings[0]?.code).toBe(_name);

  await expect(execFile(process.execPath, [auditCli, '--root', input.root, '--manifest', input.manifestPath])).rejects.toMatchObject({ code: 1 });
});

test.each([
  ['remote-runtime-asset', '<img src="https://cdn.example/logo.svg">\n'],
  ['missing-file', '<img src="/assets/missing.svg">\n'],
] as const)('rejects a %s discovered in a production source reference', async (expectedCode, pageSource) => {
  const input = await fixture({}, pageSource);
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.findings).toContainEqual(expect.objectContaining({ code: expectedCode, input: 'src/page.astro' }));
  expect(result.sourceReads).toContain('src/page.astro');
});

test('rejects renamed deployed bytes whose hash matches any rejected signature', async () => {
  const rejectedBytes = '<svg>rejected</svg>\n';
  const input = await fixture({
    runtime_inputs: { source: ['src/main.ts', 'src/page.astro'], public_assets: ['public/assets/rejected.svg'] },
    rejected_source_signatures: [{ path: 'visual-sources/old.svg', sha256: sha256(rejectedBytes) }],
  });
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.findings).toContainEqual(expect.objectContaining({ code: 'rejected-source-signature', input: 'public/assets/rejected.svg' }));
});

test.each([
  ['remote-runtime-asset', '<script src="//cdn.example/runtime.js"></script>\n'],
  ['missing-file', '<link href="/media/missing.css" rel="stylesheet">\n'],
  ['remote-runtime-asset', '<img src={"https://cdn.example/logo.svg"}>\n'],
  ['remote-runtime-asset', '<link rel="stylesheet" href={"https://cdn.example/theme.css"}>\n'],
  ['unresolved-dynamic-path', '<source src={assetPath}>\n'],
] as const)('rejects the %s resource-reference bypass', async (expectedCode, pageSource) => {
  const input = await fixture({}, pageSource);
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.findings).toContainEqual(expect.objectContaining({ code: expectedCode, input: 'src/page.astro' }));
});

test('does not accept a declared expression without a fresh rendered-value audit', async () => {
  const input = await fixture({
    resolved_dynamic_references: [{ expression: 'article.featuredImage', content_source: 'src/page.astro' }],
  }, '<img src={`/${article.featuredImage}`}>');
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.blocking_findings).toBeGreaterThan(0);
  expect(result.resolvedDynamicReferences).toEqual([]);
});

test.each([
  ['remote-runtime-asset', 'https://cdn.example/story-card.png'],
  ['missing-file', '/media/missing-story-card.png'],
] as const)('rejects %s after replacing the actual StoryCard imageSource binding', async (expectedCode, imageUrl) => {
  // Keep the copied build root inside the workspace: esbuild resolves ancestor
  // package directories that the Windows sandbox cannot read above %TEMP%.
  await mkdir(path.resolve('.superpowers'), { recursive: true });
  const root = await mkdtemp(path.resolve('.superpowers', 'task9-story-card-binding-'));
  bindingFixtureRoots.add(root);
  for (const input of ['src', 'public', 'docs/planning', 'astro.config.mjs', 'package.json', 'tsconfig.json']) {
    await cp(path.resolve(input), path.join(root, input), { recursive: true });
  }
  await symlink(path.resolve('node_modules'), path.join(root, 'node_modules'), 'junction');
  const cardPath = path.join(root, 'src/components/StoryCard.astro');
  const original = await readFile(cardPath, 'utf8');
  const mutated = original.replace('const imageSource = `/${article.featuredImage}`;', `const imageSource = ${JSON.stringify(imageUrl)};`);
  expect(mutated).not.toBe(original);
  await writeFile(cardPath, mutated);
  const result = await auditRuntimeInputs(root, path.join(root, 'docs/planning/runtime-input-manifest-v1.json'));
  expect(result.findings).toContainEqual(expect.objectContaining({ code: expectedCode }));
  expect(result.blocking_findings).toBeGreaterThan(0);
  expect(result.resolvedDynamicReferences).toEqual([]);
}, productionRuntimeAuditTimeout);

test('rejects a dynamic expression whose declared structured source does not exist', async () => {
  const input = await fixture({
    resolved_dynamic_references: [{ expression: 'article.featuredImage', content_source: 'src/content/missing/*.md' }],
  }, '<img src={`/${article.featuredImage}`}>');
  const result = await auditRuntimeInputs(input.root, input.manifestPath);
  expect(result.findings).toContainEqual(expect.objectContaining({ code: 'unresolved-dynamic-path', input: 'src/content/missing/*.md' }));
});
