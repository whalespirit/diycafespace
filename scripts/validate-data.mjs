import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { validateArticle } from '../src/lib/validate.ts';

const workspaceRoot = path.resolve(process.env.VALIDATE_DATA_ROOT ?? process.cwd());
const articleDirectory = path.join(workspaceRoot, 'src', 'content', 'articles');
const requiredConfigInputs = ['src/config/site.ts', 'src/content.config.ts'];

function issue(code, field, message) {
  return { code, field, message };
}

function decodeUtf8(buffer, label, issues) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))) {
    issues.push(issue('utf8-bom', label, 'Input must be UTF-8 without a BOM.'));
    return undefined;
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    issues.push(issue('invalid-utf8', label, 'Input must be valid UTF-8.'));
    return undefined;
  }
}

async function readRequiredInputs(issues) {
  const sources = new Map();
  for (const relativePath of requiredConfigInputs) {
    try {
      const source = decodeUtf8(await readFile(path.join(workspaceRoot, relativePath)), relativePath, issues);
      if (source !== undefined) sources.set(relativePath, source);
    } catch (error) {
      if (error && typeof error === 'object' && error.code === 'ENOENT') {
        issues.push(issue('missing-required-input', relativePath, 'Required configuration input does not exist.'));
      } else {
        throw error;
      }
    }
  }
  return sources;
}

async function filesWithin(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      return entry.isDirectory() ? filesWithin(entryPath) : [entryPath];
    }),
  );
  return nested.flat();
}

function parseMarkdownArticle(source, filename, issues) {
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!frontmatter) {
    issues.push(issue('missing-frontmatter', filename, 'Markdown article must begin with YAML frontmatter.'));
    return [];
  }
  try {
    const data = parseYaml(frontmatter[1]);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      issues.push(issue('invalid-frontmatter', filename, 'Markdown frontmatter must be an object.'));
      return [];
    }
    const normalizedFilename = filename.replaceAll('\\', '/');
    const articlePrefix = 'src/content/articles/';
    const relativeArticlePath = normalizedFilename.startsWith(articlePrefix)
      ? normalizedFilename.slice(articlePrefix.length)
      : normalizedFilename;
    if (relativeArticlePath.includes('/')) {
      issues.push(issue('noncanonical-article-path', filename, 'Markdown articles must be top-level files for the /articles/[slug]/ route.'));
    }
    const derivedSlug = path.basename(relativeArticlePath, path.extname(relativeArticlePath));
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(derivedSlug)) {
      issues.push(issue('invalid-article-slug', filename, 'Article filenames must use lowercase kebab-case slugs.'));
    }
    if (Object.hasOwn(data, 'slug')) {
      issues.push(issue('redundant-frontmatter-slug', filename, 'Markdown frontmatter must not duplicate the filename-derived slug.'));
    }
    return [{ ...data, slug: derivedSlug, body: frontmatter[2] }];
  } catch {
    issues.push(issue('invalid-frontmatter', filename, 'Markdown frontmatter must be valid YAML.'));
    return [];
  }
}

function parseJsonArticles(source, filename, issues) {
  try {
    const data = JSON.parse(source);
    if (!Array.isArray(data)) {
      issues.push(issue('invalid-json-root', filename, 'Article JSON files must use an array root.'));
      return [];
    }
    return data;
  } catch {
    issues.push(issue('invalid-json', filename, 'Article JSON must be valid JSON.'));
    return [];
  }
}

async function loadModuleAuthority(configInputs, issues) {
  if (!configInputs.has('src/config/site.ts')) return undefined;
  try {
    const config = await import(pathToFileURL(path.join(workspaceRoot, 'src', 'config', 'site.ts')).href);
    if (Array.isArray(config.modules) && config.modules.every((module) => module && typeof module.slug === 'string')) {
      return config.modules;
    }
    issues.push(issue('invalid-module-authority', 'src/config/site.ts', 'Site module authority must export module slugs.'));
  } catch {
    issues.push(issue('invalid-module-authority', 'src/config/site.ts', 'Site module authority could not be loaded.'));
  }
  return undefined;
}

async function main() {
  const issues = [];
  const configInputs = await readRequiredInputs(issues);
  const moduleAuthority = await loadModuleAuthority(configInputs, issues);
  let files = [];

  try {
    if (!(await stat(articleDirectory)).isDirectory()) {
      issues.push(issue('missing-article-directory', 'src/content/articles', 'Production article directory must exist.'));
    } else {
      files = await filesWithin(articleDirectory);
    }
  } catch (error) {
    if (error && typeof error === 'object' && error.code === 'ENOENT') {
      issues.push(issue('missing-article-directory', 'src/content/articles', 'Production article directory must exist.'));
    } else {
      throw error;
    }
  }

  const articles = [];
  for (const file of files) {
    const relativeFile = path.relative(workspaceRoot, file).replaceAll('\\', '/');
    if (path.basename(file).startsWith('.')) continue;
    if (!(await stat(file)).isFile()) continue;
    const source = decodeUtf8(await readFile(file), relativeFile, issues);
    if (source === undefined) continue;

    const extension = path.extname(file).toLowerCase();
    const entries = extension === '.json'
      ? parseJsonArticles(source, relativeFile, issues)
      : extension === '.md' || extension === '.mdx'
        ? parseMarkdownArticle(source, relativeFile, issues)
        : [];
    if (!['.json', '.md', '.mdx'].includes(extension)) {
      issues.push(issue('unsupported-article-file', relativeFile, 'Article inputs must be Markdown, MDX, or JSON files.'));
    }
    for (const entry of entries) articles.push({ entry, source: relativeFile });
  }

  const entries = articles.map(({ entry }) => entry);
  let mediaRoot = workspaceRoot;
  try {
    if ((await stat(path.join(workspaceRoot, 'public'))).isDirectory()) {
      mediaRoot = path.join(workspaceRoot, 'public');
    }
  } catch (error) {
    if (!(error && typeof error === 'object' && error.code === 'ENOENT')) throw error;
  }
  for (const { entry, source } of articles) {
    for (const validationIssue of validateArticle(entry, {
      entries,
      moduleAuthority,
      rootDirectory: mediaRoot,
    })) {
      issues.push({ ...validationIssue, field: `${source}.${validationIssue.field}` });
    }
  }

  if (issues.length === 0) {
    console.log('Data validation PASS');
    return;
  }
  for (const validationIssue of issues) {
    console.error(`${validationIssue.code} ${validationIssue.field}: ${validationIssue.message}`);
  }
  process.exitCode = 1;
}

await main();
