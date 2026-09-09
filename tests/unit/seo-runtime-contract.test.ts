import { execFile as execFileCallback } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, expect, test } from 'vitest';
import { auditBuiltSeo } from '../../scripts/audit-seo-output.mjs';
import { auditRuntimeInputs } from '../../scripts/audit-runtime-inputs.mjs';
import { validateAuthorityContracts } from '../../scripts/validate-authority-contracts.mjs';

const execFile = promisify(execFileCallback);
const workspaceRoot = path.resolve('.');
const astroCli = path.join(workspaceRoot, 'node_modules', 'astro', 'astro.js');
const origin = 'https://diycafespace.com';
// Production builds have exceeded Vitest's 5s default on this Windows workspace.
// Allow build startup, generation and filesystem audits without hiding hangs.
const productionBuildTimeout = 90_000;
const ownedTempRoots = new Set<string>();
const fixedRoutes = [
  '/', '/all/', '/recipes/', '/spaces/', '/equipment/', '/lifestyle/',
  '/about/', '/contact/', '/privacy-policy/', '/terms/', '/user-agreement/', '/affiliate-disclosure/',
] as const;

function outputPathFor(route: string): string {
  return route === '/'
    ? 'index.html'
    : `${route.slice(1, -1)}/index.html`;
}

function jsonLd(html: string): unknown[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((match) => JSON.parse(match[1]));
}

function structuredFieldNames(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(structuredFieldNames);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, nested]) => [key, ...structuredFieldNames(nested)]);
}

async function filesWithin(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    return entry.isDirectory() ? filesWithin(entryPath) : [entryPath];
  }))).flat();
}

function sha256(value: Buffer): string {
  return createHash('sha256').update(value).digest('hex').toUpperCase();
}

async function allocateTask9TempRoot(prefix: string): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), prefix));
  ownedTempRoots.add(root);
  return root;
}

afterEach(async () => {
  const tempRoot = await realpath(tmpdir());
  const roots = [...ownedTempRoots];
  ownedTempRoots.clear();
  for (const root of roots) {
    const resolvedRoot = await realpath(root);
    if (path.dirname(resolvedRoot) !== tempRoot || !/^diy-cafe-space-task9-[A-Za-z0-9-]+$/.test(path.basename(resolvedRoot))) {
      throw new Error(`Refusing cleanup outside an allocated Task 9 temp root: ${root}`);
    }
    await rm(resolvedRoot, { recursive: true, force: true });
    await expect(lstat(root), `Task 9 temp residue after test: ${root}`).rejects.toMatchObject({ code: 'ENOENT' });
  }
});

test('publishes canonical metadata, structured data, sitemap, robots, and authority contracts from a production build', async () => {
  const outputDirectory = await allocateTask9TempRoot('diy-cafe-space-task9-');
  await execFile(process.execPath, [astroCli, 'build', '--root', workspaceRoot, '--outDir', outputDirectory], {
    cwd: workspaceRoot,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });

  const articleDirectory = path.join(outputDirectory, 'articles');
  const articleSlugs = (await readdir(articleDirectory, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  const routes = [...fixedRoutes, ...articleSlugs.map((slug) => `/articles/${slug}/`)];
  const descriptions = new Set<string>();
  const routeFiles = routes.map((route) => ({ route, file: outputPathFor(route) }));
  const seoAudit = await auditBuiltSeo(outputDirectory, routeFiles, origin);
  expect(seoAudit.pages).toHaveLength(routes.length);
  expect(new Set(seoAudit.pages.map((page) => page.canonical))).toHaveLength(routes.length);
  expect(seoAudit.sitemapLocations).toHaveLength(routes.length);

  for (const route of routes) {
    const html = await readFile(path.join(outputDirectory, outputPathFor(route)), 'utf8');
    const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];

    expect(description?.trim(), route).toBeTruthy();
    expect(descriptions.has(description!), route).toBe(false);
    descriptions.add(description!);

    const structuredData = jsonLd(html);
    expect(structuredData.some((entry) => (entry as { '@type'?: string })['@type'] === 'WebSite'), route).toBe(true);
    if (route.startsWith('/articles/')) {
      const article = structuredData.find((entry) => (entry as { '@type'?: string })['@type'] === 'Article') as Record<string, unknown> | undefined;
      expect(article, route).toBeDefined();
      expect(article?.mainEntityOfPage, route).toEqual(`${origin}${route}`);
      expect(article?.url, route).toEqual(`${origin}${route}`);
      expect(article?.datePublished, route).toMatch(/^2026-/);
      expect(article?.datePublished, route).toMatch(/-04:00$/);
      expect(article?.dateModified, route).toMatch(/-04:00$/);
    }
    expect(structuredFieldNames(structuredData).join(' '), route).not.toMatch(/rating|review|author|address|laborator|test/i);
  }

  expect(descriptions).toHaveLength(routes.length);
  const robots = await readFile(path.join(outputDirectory, 'robots.txt'), 'utf8').catch(() => '');
  expect(robots).toContain('User-agent: *');
  expect(robots).toContain('Allow: /');
  expect(robots).toContain(`Sitemap: ${origin}/sitemap-index.xml`);

  const sitemapIndex = await readFile(path.join(outputDirectory, 'sitemap-index.xml'), 'utf8');
  expect(sitemapIndex).toContain(`${origin}/sitemap-0.xml`);

  const documents: Record<string, unknown> = {};
  for (const documentName of [
    'effective-project-contract-v1.json',
    'runtime-input-manifest-v1.json',
    'structure-display-contract-v1.json',
    'hardcoded-business-authority-contract-v1.json',
  ]) {
    const document = JSON.parse(await readFile(path.join(workspaceRoot, 'docs', 'planning', documentName), 'utf8')) as { status?: string };
    expect(document.status, documentName).toBe('PASS');
    documents[documentName] = document;
  }

  const runtimeManifest = documents['runtime-input-manifest-v1.json'] as {
    runtime_inputs: Record<string, string[]>;
    integrity_references: Array<{ path: string; sha256: string }>;
    validation: { blocking_findings: number; [key: string]: unknown };
  };
  const declaredInputs = Object.values(runtimeManifest.runtime_inputs)
    .flat()
    .sort();
  const actualInputs = [
    'astro.config.mjs',
    ...(await filesWithin(path.join(workspaceRoot, 'src')))
      .filter((file) => !path.basename(file).startsWith('.'))
      .map((file) => path.relative(workspaceRoot, file).replaceAll('\\', '/')),
    ...(await filesWithin(path.join(workspaceRoot, 'public')))
      .filter((file) => !path.basename(file).startsWith('.'))
      .map((file) => path.relative(workspaceRoot, file).replaceAll('\\', '/')),
  ].sort();
  expect(declaredInputs).toEqual(actualInputs);
  for (const input of declaredInputs) {
    expect(path.isAbsolute(input), input).toBe(false);
    expect(await stat(path.join(workspaceRoot, input)), input).toBeDefined();
  }
  for (const reference of runtimeManifest.integrity_references) {
    expect(sha256(await readFile(path.join(workspaceRoot, reference.path))), reference.path).toBe(reference.sha256);
  }
  const runtimeAudit = await auditRuntimeInputs(workspaceRoot, path.join(workspaceRoot, 'docs', 'planning', 'runtime-input-manifest-v1.json'));
  expect(runtimeAudit.blocking_findings).toBe(0);
  expect(runtimeAudit.renderedResourceAudit?.html_files).toBe(routes.length);
  expect(runtimeAudit.renderedResourceAudit?.resource_references).toBeGreaterThan(0);
  expect(runtimeAudit.resolvedDynamicReferences).toHaveLength(6);
  expect(new Set(runtimeAudit.sourceReads)).toEqual(new Set(declaredInputs.filter((input) => /\.(?:astro|ts|css|md|mdx)$/i.test(input))));
  expect(runtimeManifest.validation.source_reads).toBe(runtimeAudit.sourceReads.length);
  expect(runtimeManifest.validation.rendered_resource_audit).toEqual(runtimeAudit.renderedResourceAudit);
  expect(runtimeManifest.validation.blocking_findings).toBe(runtimeAudit.blocking_findings);
  expect(runtimeManifest.validation.missing_files).toEqual([]);
  expect(runtimeManifest.validation.case_mismatches).toEqual([]);
  expect(runtimeManifest.validation.absolute_local_paths).toEqual([]);
  expect(runtimeManifest.validation.forbidden_location_references).toEqual([]);
  expect(runtimeManifest.validation.unresolved_dynamic_paths).toEqual([]);
  expect(runtimeManifest.validation.remote_runtime_assets).toEqual([]);
  expect(runtimeManifest.validation.rejected_source_signatures).toEqual([]);

  const authorityValidation = await validateAuthorityContracts(workspaceRoot);
  expect(authorityValidation.blocking_findings).toBe(0);
}, productionBuildTimeout);

test('rejects a built page with a duplicate or incorrect canonical tag', async () => {
  const outputDirectory = await allocateTask9TempRoot('diy-cafe-space-task9-canonical-');
  await execFile(process.execPath, [astroCli, 'build', '--root', workspaceRoot, '--outDir', outputDirectory], {
    cwd: workspaceRoot,
    env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
  });
  const indexPath = path.join(outputDirectory, 'index.html');
  const original = await readFile(indexPath, 'utf8');
  const mutated = original.replace('</head>', '<link data-probe="duplicate" href="https://wrong.example/" rel="canonical"> </head>');
  const fixtureDirectory = await allocateTask9TempRoot('diy-cafe-space-task9-canonical-fixture-');
  await writeFile(path.join(fixtureDirectory, 'index.html'), mutated);

  await writeFile(path.join(fixtureDirectory, 'sitemap.xml'), '<urlset><url><loc>https://diycafespace.com/</loc></url></urlset>');
  await expect(auditBuiltSeo(fixtureDirectory, [{ route: '/', file: 'index.html' }], origin, 'sitemap.xml')).rejects.toThrow('canonical');
}, productionBuildTimeout);

test('rejects a sitemap that includes a foreign-origin URL', async () => {
  const fixtureDirectory = await allocateTask9TempRoot('diy-cafe-space-task9-sitemap-fixture-');
  await writeFile(path.join(fixtureDirectory, 'index.html'), '<!doctype html><head><link href="https://diycafespace.com/" rel="canonical"></head>');
  await writeFile(path.join(fixtureDirectory, 'sitemap.xml'), '<urlset><url><loc>https://diycafespace.com/</loc></url><url><loc>https://foreign.example/</loc></url></urlset>');
  await expect(auditBuiltSeo(fixtureDirectory, [{ route: '/', file: 'index.html' }], origin, 'sitemap.xml')).rejects.toThrow('sitemap');
});

test('rejects an expected route list that omits contact while dist contains it', async () => {
  const fixtureDirectory = await allocateTask9TempRoot('diy-cafe-space-task9-route-omission-');
  await mkdir(path.join(fixtureDirectory, 'contact'), { recursive: true });
  await writeFile(path.join(fixtureDirectory, 'index.html'), '<head><link href="https://diycafespace.com/" rel="canonical"></head>');
  await writeFile(path.join(fixtureDirectory, 'contact', 'index.html'), '<head><link rel="canonical" href="https://diycafespace.com/contact/"></head>');
  await writeFile(path.join(fixtureDirectory, 'sitemap.xml'), '<urlset><url><loc>https://diycafespace.com/</loc></url><url><loc>https://diycafespace.com/contact/</loc></url></urlset>');
  await expect(auditBuiltSeo(fixtureDirectory, [{ route: '/', file: 'index.html' }], origin, 'sitemap.xml')).rejects.toThrow('route inventory');
});

test('rejects a status-only authority-contract mutation', async () => {
  const fixtureDirectory = await allocateTask9TempRoot('diy-cafe-space-task9-contract-');
  for (const name of ['effective-project-contract-v1.json', 'structure-display-contract-v1.json', 'hardcoded-business-authority-contract-v1.json']) {
    await writeFile(path.join(fixtureDirectory, name), await readFile(path.join(workspaceRoot, 'docs', 'planning', name)));
  }
  await writeFile(path.join(fixtureDirectory, 'hardcoded-business-authority-contract-v1.json'), JSON.stringify({ status: 'PASS' }));

  const result = await validateAuthorityContracts(workspaceRoot, fixtureDirectory);
  expect(result.blocking_findings).toBeGreaterThan(0);
  expect(result.findings.some((finding) => finding.document === 'hardcoded-business-authority-contract-v1.json')).toBe(true);
});

test('rejects a runtime surface that bypasses the configured business name', async () => {
  const result = await validateAuthorityContracts(workspaceRoot, undefined, {
    surfaceOverrides: { 'src/pages/about.astro': '<p>DIY Cafe Space</p>' },
  });
  expect(result.blocking_findings).toBeGreaterThan(0);
  expect(result.findings).toContainEqual(expect.objectContaining({ code: 'duplicate-business-name', detail: 'src/pages/about.astro' }));
});

test('rejects literal authority-contract reviewer mutations', async () => {
  const fixtureDirectory = await allocateTask9TempRoot('diy-cafe-space-task9-contract-mutations-');
  const effective = JSON.parse(await readFile(path.join(workspaceRoot, 'docs', 'planning', 'effective-project-contract-v1.json'), 'utf8'));
  const structure = JSON.parse(await readFile(path.join(workspaceRoot, 'docs', 'planning', 'structure-display-contract-v1.json'), 'utf8'));
  const hardcoded = JSON.parse(await readFile(path.join(workspaceRoot, 'docs', 'planning', 'hardcoded-business-authority-contract-v1.json'), 'utf8'));
  structure.traces = structure.traces.map((trace: Record<string, unknown>) => ({ ...trace, implementation: ['src/config/site.ts'] }));
  structure.traces[0].authority_exports = ['siteConfig.NONEXISTENT'];
  structure.traces.find((trace: { surface: string }) => trace.surface === 'Article').content_authority = 'src/content/missing.md';
  await writeFile(path.join(fixtureDirectory, 'effective-project-contract-v1.json'), JSON.stringify(effective));
  await writeFile(path.join(fixtureDirectory, 'structure-display-contract-v1.json'), JSON.stringify(structure));
  await writeFile(path.join(fixtureDirectory, 'hardcoded-business-authority-contract-v1.json'), JSON.stringify(hardcoded));

  const result = await validateAuthorityContracts(workspaceRoot, fixtureDirectory, {
    surfaceOverrides: {
      'src/components/SiteHeader.astro': "---\nimport { primaryNavigation } from '../config/site';\n---\n<nav><a href=\"/all/\">All</a></nav>",
    },
  });
  expect(result.blocking_findings).toBeGreaterThan(0);
  expect(result.findings.map((finding) => finding.code)).toEqual(expect.arrayContaining([
    'trace-implementation-mismatch', 'missing-authority-member', 'missing-content-authority', 'hardcoded-navigation-link',
  ]));
});
