import { createHash } from 'node:crypto';
import { execFile as execFileCallback } from 'node:child_process';
import { mkdtemp, readdir, readFile, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parse } from 'parse5';

const execFile = promisify(execFileCallback);

function sha256(value) {
  return createHash('sha256').update(value).digest('hex').toUpperCase();
}

function isAbsoluteLocalPath(value) {
  return path.isAbsolute(value) || /^(?:[A-Za-z]:[\\/]|\\\\)/.test(value);
}

function isUnresolvedDynamicPath(value) {
  return /\$\{|\{\{/.test(value);
}

async function resolveCaseInsensitive(root, relativePath) {
  let current = root;
  for (const segment of relativePath.split('/')) {
    const entries = await readdir(current, { withFileTypes: true }).catch(() => []);
    const found = entries.find((entry) => entry.name.toLocaleLowerCase('en-US') === segment.toLocaleLowerCase('en-US'));
    if (!found) return undefined;
    current = path.join(current, found.name);
  }
  return current;
}

function flattenInputs(runtimeInputs) {
  return Object.values(runtimeInputs ?? {}).flatMap((entries) => Array.isArray(entries) ? entries : []);
}

function patternMatchesInput(pattern, input) {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*');
  return new RegExp(`^${escaped}$`).test(input);
}

async function declaredDynamicExpressions(root, declarations, inputs, add) {
  const expressions = new Set();
  for (const declaration of declarations ?? []) {
    const expression = declaration?.expression;
    const contentSource = declaration?.content_source;
    if (typeof expression !== 'string' || !expression || typeof contentSource !== 'string' || !contentSource) {
      add('unresolved-dynamic-path', String(contentSource ?? expression), 'Dynamic resource declarations require an expression and a structured content source.');
      continue;
    }
    const normalized = contentSource.replaceAll('\\', '/');
    const sourcePrefix = normalized.split(/[?*[{]/)[0].replace(/\/$/, '') || '.';
    const exists = await stat(path.join(root, ...sourcePrefix.split('/'))).then(() => true).catch(() => false);
    const isDeclared = inputs.some((input) => typeof input === 'string' && patternMatchesInput(normalized, input.replaceAll('\\', '/')));
    if (!exists || !isDeclared) {
      add('unresolved-dynamic-path', contentSource, 'Dynamic resource declarations must resolve to declared structured source content.');
      continue;
    }
    expressions.add(expression);
  }
  return expressions;
}

function sourceReferences(source, extension) {
  const references = [];
  const add = (value) => references.push({ type: 'literal', value: value.trim() });
  const addDynamic = (expression) => references.push({ type: 'dynamic', expression: expression.trim() });
  if (extension === '.css') {
    for (const match of source.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g)) add(match[1]);
  } else if (extension === '.md' || extension === '.mdx') {
    for (const match of source.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+[^)]*)?\)/g)) add(match[1]);
    for (const match of source.matchAll(/^(?:featuredImage|closingImage):\s*["']?([^\s"']+)["']?\s*$/gm)) add(match[1]);
  } else {
    for (const match of source.matchAll(/<(?:img|source|script|audio|video|iframe)\b[^>]*?\s(?:src|poster)=['"]([^'"]+)['"]/gi)) add(match[1]);
    for (const tag of source.matchAll(/<link\b([^>]*)>/gi)) {
      if (/\brel=['"](?:stylesheet|icon)['"]/i.test(tag[1])) {
        const href = tag[1].match(/\bhref=['"]([^'"]+)['"]/i)?.[1];
        if (href) add(href);
        const literalExpression = tag[1].match(/\bhref=\{\s*["']([^"']+)["']\s*\}/i)?.[1];
        if (literalExpression) add(literalExpression);
        const templateExpression = tag[1].match(/\bhref=\{`([^`]*)`\}/i)?.[1];
        if (templateExpression !== undefined) {
          const interpolation = templateExpression.match(/^\/\$\{([^}]+)\}$/)?.[1];
          if (interpolation) addDynamic(interpolation);
          else addDynamic(templateExpression);
        }
        const dynamicExpression = tag[1].match(/\bhref=\{([^}`'\"][^}]*)\}/i)?.[1];
        if (dynamicExpression) addDynamic(dynamicExpression);
      }
    }
    for (const match of source.matchAll(/<(?:img|source|script|audio|video|iframe)\b[^>]*?\s(?:src|poster)=\{\s*["']([^"']+)["']\s*\}/gi)) add(match[1]);
    for (const match of source.matchAll(/<(?:img|source|script|audio|video|iframe)\b[^>]*?\s(?:src|poster)=\{`([^`]*)`\}/gi)) {
      const interpolation = match[1].match(/^\/\$\{([^}]+)\}$/)?.[1];
      if (interpolation) addDynamic(interpolation);
      else addDynamic(match[1]);
    }
    for (const match of source.matchAll(/<(?:img|source|script|audio|video|iframe)\b[^>]*?\s(?:src|poster)=\{([^}`'\"][^}]*)\}/gi)) addDynamic(match[1]);
  }
  return references;
}

async function auditSourceReference(root, sourcePath, reference, forbiddenLocations, allowedRemoteRuntimeAssets, resolvedDynamicReferences, add, resolvedDynamic) {
  if (reference.type === 'dynamic') {
    if (resolvedDynamicReferences.has(reference.expression)) resolvedDynamic.push({ input: sourcePath, expression: reference.expression });
    else add('unresolved-dynamic-path', sourcePath, `Source resource expression ${reference.expression} is not declared as resolvable.`);
    return;
  }
  const { value } = reference;
  if (/^(?:https?:)?\/\//i.test(value)) {
    if (!allowedRemoteRuntimeAssets.has(value)) {
      add('remote-runtime-asset', sourcePath, `Source references remote runtime asset ${value}.`);
    }
    return;
  }
  const normalized = value.replaceAll('\\', '/');
  if (/^(?:[A-Za-z]:[\\/]|\\\\)/.test(value)) {
    add('absolute-local-path', sourcePath, `Source references absolute local path ${value}.`);
    return;
  }
  if (isUnresolvedDynamicPath(value)) {
    add('unresolved-dynamic-path', sourcePath, `Source references unresolved dynamic path ${value}.`);
    return;
  }
  if (forbiddenLocations.some((location) => normalized.startsWith(location))) {
    add('forbidden-location', sourcePath, `Source references forbidden location ${reference}.`);
    return;
  }
  const publicPath = normalized.startsWith('/')
    ? `public${normalized}`
    : normalized.startsWith('assets/')
      ? `public/${normalized}`
      : null;
  if (!publicPath) return;
  const exact = await resolveCaseInsensitive(root, publicPath);
  if (!exact || !await stat(exact).then((entry) => entry.isFile()).catch(() => false)) {
    add('missing-file', sourcePath, `Source resource ${value} does not resolve to a deployed public file.`);
    return;
  }
  const actual = path.relative(root, exact).replaceAll('\\', '/');
  if (actual !== publicPath) add('case-mismatch', sourcePath, `Source resource casing does not match ${value}.`);
}

// Dynamic declarations identify candidates for rendering; they never prove a
// variable's value. Build into a new directory on every audit so neither names
// nor previously generated HTML can authorize the current binding.
async function auditFreshRenderedResources(root, allowedRemoteRuntimeAssets, add) {
  const outputDirectory = await mkdtemp(path.join(tmpdir(), 'task9-runtime-render-'));
  try {
    try {
      await execFile(process.execPath, [path.join(root, 'node_modules/astro/astro.js'), 'build', '--root', root, '--outDir', outputDirectory], {
        cwd: root,
        env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' },
        timeout: 30_000,
        maxBuffer: 4 * 1024 * 1024,
      });
    } catch (error) {
      add('unresolved-dynamic-path', root, `Fresh resource build failed: ${error.message}`);
      return { html_files: 0, resource_references: 0 };
    }
    let htmlFiles = 0;
    let resourceReferences = 0;
    const auditUrl = async (value, file) => {
    resourceReferences += 1;
    value = value.trim();
    if (/^(?:https?:)?\/\//i.test(value)) {
      if (!allowedRemoteRuntimeAssets.has(value)) {
        add('remote-runtime-asset', file, `Rendered resource references ${value}.`);
      }
      return;
    }
    if (/^(?:[A-Za-z]:[\\/]|\\\\)/.test(value)) {
      add('absolute-local-path', file, `Rendered resource references ${value}.`);
      return;
    }
    if (!value || /^[a-z][a-z\d+.-]*:/i.test(value) || isUnresolvedDynamicPath(value)) {
      add('unresolved-dynamic-path', file, `Rendered resource cannot be resolved locally: ${value}.`);
      return;
    }
    if (value.startsWith('#')) return;
    let resourcePath;
    try {
      const base = `https://runtime.invalid/${file}`;
      resourcePath = decodeURIComponent(new URL(value, base).pathname).slice(1);
    } catch {
      add('unresolved-dynamic-path', file, `Rendered resource has an invalid URL: ${value}.`);
      return;
    }
    const target = path.resolve(outputDirectory, resourcePath);
    if (!target.startsWith(`${path.resolve(outputDirectory)}${path.sep}`)) {
      add('forbidden-location', file, `Rendered resource escapes build output: ${value}.`);
      return;
    }
    const actual = await resolveCaseInsensitive(outputDirectory, resourcePath);
    if (!actual || !await stat(actual).then((entry) => entry.isFile()).catch(() => false)) {
      add('missing-file', file, `Rendered resource does not resolve to a deployed file: ${value}.`);
    } else if (path.relative(outputDirectory, actual).replaceAll('\\', '/') !== resourcePath) {
      add('case-mismatch', file, `Rendered resource casing does not match ${value}.`);
    }
    };
    const cssUrls = (css) => [
    ...[...css.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/gi)].map((match) => match[1]),
    ...[...css.matchAll(/@import\s+['"]([^'"]+)['"]/gi)].map((match) => match[1]),
    ];
    const scan = async (directory) => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) { await scan(entryPath); continue; }
      if (!/\.(?:html|css)$/.test(entry.name)) continue;
      const file = path.relative(outputDirectory, entryPath).replaceAll('\\', '/');
      const source = await readFile(entryPath, 'utf8');
      const urls = [];
      if (entry.name.endsWith('.css')) urls.push(...cssUrls(source));
      else {
        htmlFiles += 1;
        const visit = (node) => {
          const attrs = Object.fromEntries((node.attrs ?? []).map(({ name, value }) => [name, value]));
          if (['img', 'source', 'script', 'audio', 'video', 'iframe', 'input', 'embed', 'track'].includes(node.nodeName)) {
            for (const name of ['src', 'poster']) if (attrs[name] !== undefined) urls.push(attrs[name]);
            if (attrs.srcset) urls.push(...attrs.srcset.split(',').map((candidate) => candidate.trim().split(/\s+/)[0]));
          }
          if (node.nodeName === 'link' && /(?:^|\s)(?:stylesheet|icon|apple-touch-icon|preload|modulepreload)(?:\s|$)/i.test(attrs.rel ?? '') && attrs.href !== undefined) urls.push(attrs.href);
          if (node.nodeName === 'object' && attrs.data !== undefined) urls.push(attrs.data);
          if (['image', 'use', 'base'].includes(node.nodeName) && attrs.href !== undefined) urls.push(attrs.href);
          if (attrs.style) urls.push(...cssUrls(attrs.style));
          if (node.nodeName === 'style') urls.push(...cssUrls((node.childNodes ?? []).map((child) => child.value ?? '').join('')));
          for (const child of node.childNodes ?? []) visit(child);
          if (node.content) visit(node.content);
        };
        visit(parse(source));
      }
      for (const url of urls) await auditUrl(url, file);
    }
    };
    await scan(outputDirectory);
    if (htmlFiles === 0) add('unresolved-dynamic-path', root, 'Fresh resource build produced no HTML to validate.');
    return { html_files: htmlFiles, resource_references: resourceReferences };
  } finally {
    const tempRoot = await realpath(tmpdir());
    const resolvedOutput = await realpath(outputDirectory);
    if (path.dirname(resolvedOutput) !== tempRoot || !/^task9-runtime-render-[A-Za-z0-9]+$/.test(path.basename(resolvedOutput))) {
      throw new Error(`Refusing cleanup outside the run-owned runtime audit output: ${outputDirectory}`);
    }
    await rm(resolvedOutput, { recursive: true, force: true });
  }
}

export async function auditRuntimeInputs(root, manifestPath) {
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const findings = [];
  const add = (code, input, message) => findings.push({ code, input, message });
  const forbiddenLocations = manifest.rejection_rules?.forbidden_locations ?? [];
  const allowedRemoteRuntimeAssets = new Set(
    (manifest.rejection_rules?.allowed_remote_runtime_assets ?? [])
      .filter((value) => typeof value === 'string' && /^https:\/\//i.test(value)),
  );
  const inputs = flattenInputs(manifest.runtime_inputs);
  const sourceReads = [];
  const resolvedDynamicReferences = await declaredDynamicExpressions(root, manifest.resolved_dynamic_references, inputs, add);
  const resolvedDynamic = [];

  for (const input of inputs) {
    if (typeof input !== 'string') {
      add('invalid-runtime-input', String(input), 'Runtime inputs must be strings.');
      continue;
    }
    const normalized = input.replaceAll('\\', '/');
    if (/^https?:\/\//i.test(normalized)) {
      add('remote-runtime-asset', input, 'Runtime inputs must not use remote URLs.');
      continue;
    }
    if (isAbsoluteLocalPath(input)) {
      add('absolute-local-path', input, 'Runtime inputs must be project-relative paths.');
      continue;
    }
    if (isUnresolvedDynamicPath(input)) {
      add('unresolved-dynamic-path', input, 'Runtime inputs must not use unresolved template paths.');
      continue;
    }
    if (forbiddenLocations.some((location) => normalized.startsWith(location))) {
      add('forbidden-location', input, 'Runtime inputs must not reference a forbidden source location.');
      continue;
    }
    const caseInsensitiveMatch = await resolveCaseInsensitive(root, normalized);
    if (caseInsensitiveMatch && await stat(caseInsensitiveMatch).then((entry) => entry.isFile()).catch(() => false)) {
      const actual = path.relative(root, caseInsensitiveMatch).replaceAll('\\', '/');
      if (actual === normalized) continue;
      add('case-mismatch', input, 'Runtime input casing must exactly match the filesystem.');
    } else {
      add('missing-file', input, 'Runtime input does not resolve to a regular file.');
    }
  }

  for (const reference of manifest.integrity_references ?? []) {
    const referencePath = reference?.path;
    if (typeof referencePath !== 'string' || isAbsoluteLocalPath(referencePath)) {
      add('invalid-integrity-reference', String(referencePath), 'Integrity references must use project-relative paths.');
      continue;
    }
    const bytes = await readFile(path.join(root, ...referencePath.split('/'))).catch(() => undefined);
    if (!bytes) add('integrity-reference-missing', referencePath, 'Integrity reference does not exist.');
    else if (sha256(bytes) !== reference.sha256) add('integrity-reference-hash-mismatch', referencePath, 'Integrity reference hash does not match.');
  }

  for (const signature of manifest.rejected_source_signatures ?? []) {
    if (!signature || typeof signature.sha256 !== 'string') continue;
    for (const input of manifest.runtime_inputs?.public_assets ?? []) {
      if (typeof input !== 'string') continue;
      const bytes = await readFile(path.join(root, ...input.replaceAll('\\', '/').split('/'))).catch(() => undefined);
      if (bytes && sha256(bytes) === signature.sha256) {
        add('rejected-source-signature', input, 'Deployed public bytes match a rejected or superseded source signature.');
      }
    }
  }

  for (const input of inputs) {
    if (typeof input !== 'string' || !/\.(?:astro|ts|css|md|mdx)$/i.test(input)) continue;
    const normalized = input.replaceAll('\\', '/');
    const source = await readFile(path.join(root, ...normalized.split('/')), 'utf8').catch(() => undefined);
    if (source === undefined) continue;
    sourceReads.push(normalized);
    const extension = path.extname(normalized).toLowerCase();
    for (const reference of sourceReferences(source, extension)) {
      await auditSourceReference(root, normalized, reference, forbiddenLocations, allowedRemoteRuntimeAssets, resolvedDynamicReferences, add, resolvedDynamic);
    }
  }

  const renderedResourceAudit = resolvedDynamic.length > 0 ? await auditFreshRenderedResources(root, allowedRemoteRuntimeAssets, add) : undefined;
  return {
    blocking_findings: findings.length, findings, sourceReads,
    resolvedDynamicReferences: findings.length === 0 ? resolvedDynamic : [],
    renderedResourceAudit,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2);
  const valueAfter = (flag) => args[args.indexOf(flag) + 1];
  const root = valueAfter('--root') ?? process.cwd();
  const manifest = valueAfter('--manifest') ?? path.join(root, 'docs', 'planning', 'runtime-input-manifest-v1.json');
  const result = await auditRuntimeInputs(root, manifest);
  if (result.blocking_findings === 0) {
    console.log('Runtime input audit PASS');
  } else {
    for (const finding of result.findings) console.error(`${finding.code} ${finding.input}: ${finding.message}`);
    process.exitCode = 1;
  }
}
