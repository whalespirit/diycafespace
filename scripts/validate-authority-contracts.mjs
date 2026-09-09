import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const documents = [
  'effective-project-contract-v1.json',
  'structure-display-contract-v1.json',
  'hardcoded-business-authority-contract-v1.json',
];

async function exists(root, reference) {
  const normalized = reference.replaceAll('\\', '/');
  const staticPart = normalized.split(/[*{]/)[0].replace(/\/$/, '');
  return access(path.join(root, ...staticPart.split('/'))).then(() => true).catch(() => false);
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function collectStringReferences(value) {
  if (typeof value === 'string' && /^(?:src|docs|public|visual-sources)\//.test(value)) return [value];
  if (Array.isArray(value)) return value.flatMap(collectStringReferences);
  if (isObject(value)) return Object.values(value).flatMap(collectStringReferences);
  return [];
}

function hasExportMember(config, reference) {
  return reference.split('.').reduce((value, part) => value !== undefined && value !== null ? value[part] : undefined, config) !== undefined;
}

function astroParts(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return { frontmatter: match?.[1] ?? '', template: match?.[2] ?? source };
}

function importsNamed(source, symbol) {
  const sourceFile = ts.createSourceFile('surface.ts', source, ts.ScriptTarget.Latest, true);
  return sourceFile.statements.some((statement) => {
    if (!ts.isImportDeclaration(statement)) return false;
    const bindings = statement.importClause?.namedBindings;
    return Boolean(bindings && ts.isNamedImports(bindings)
      && bindings.elements.some((element) => element.name.text === symbol || element.propertyName?.text === symbol));
  });
}

function navHasHardcodedLink(template) {
  return [...template.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/gi)].some((match) => /\bhref\s*=\s*["']\//.test(match[1]));
}

export async function validateAuthorityContracts(root, contractDirectory = path.join(root, 'docs', 'planning'), options = {}) {
  const findings = [];
  const add = (document, code, detail) => findings.push({ document, code, detail });
  const loaded = {};
  for (const name of documents) {
    try {
      loaded[name] = JSON.parse(await readFile(path.join(contractDirectory, name), 'utf8'));
    } catch {
      add(name, 'invalid-json', 'Document must exist and parse as JSON.');
    }
  }
  const config = await import(pathToFileURL(path.join(root, 'src', 'config', 'site.ts')).href);
  const effective = loaded['effective-project-contract-v1.json'];
  if (!isObject(effective)) add('effective-project-contract-v1.json', 'missing-shape', 'Effective contract must be an object.');
  else {
    for (const key of ['schema_version', 'site_id', 'implementation_authority', 'origin', 'route_hierarchy', 'content_sources', 'visual_sources', 'excluded_features', 'maintenance_rules']) {
      if (!(key in effective)) add('effective-project-contract-v1.json', 'missing-field', key);
    }
    if (effective.origin !== config.siteConfig.origin) add('effective-project-contract-v1.json', 'origin-mismatch', 'Origin must equal siteConfig.origin.');
    for (const reference of [...collectStringReferences(effective.implementation_authority), ...collectStringReferences(effective.content_sources)]) {
      if (!await exists(root, reference)) add('effective-project-contract-v1.json', 'missing-reference', reference);
    }
  }

  const structure = loaded['structure-display-contract-v1.json'];
  const requiredSurfaces = ['Header brand and desktop navigation', 'Mobile navigation', 'Footer brand and links', 'Home', 'All and modules', 'Article', 'About and Contact', 'Legal', 'Canonical metadata and structured data', 'Robots and sitemap origin'];
  if (!isObject(structure)) add('structure-display-contract-v1.json', 'missing-shape', 'Structure contract must be an object.');
  else {
    if (structure.authority_source !== 'src/config/site.ts') add('structure-display-contract-v1.json', 'authority-source-mismatch', 'Authority source must be site.ts.');
    if (!Array.isArray(structure.traces)) add('structure-display-contract-v1.json', 'missing-traces', 'Traces must be an array.');
    else {
      for (const surface of requiredSurfaces) {
        const trace = structure.traces.find((candidate) => candidate?.surface === surface);
        if (!trace || !Array.isArray(trace.implementation) || trace.implementation.length === 0) add('structure-display-contract-v1.json', 'missing-trace', surface);
        else for (const reference of trace.implementation) if (!await exists(root, reference)) add('structure-display-contract-v1.json', 'missing-reference', reference);
        const expectedImplementation = {
          'Header brand and desktop navigation': 'src/components/SiteHeader.astro', 'Mobile navigation': 'src/components/SiteHeader.astro', 'Footer brand and links': 'src/components/SiteFooter.astro',
          Home: 'src/pages/index.astro', 'All and modules': 'src/layouts/ModuleLanding.astro', Article: 'src/layouts/ArticleLayout.astro', 'About and Contact': 'src/pages/about.astro',
          Legal: 'src/layouts/LegalLayout.astro', 'Canonical metadata and structured data': 'src/components/SeoHead.astro', 'Robots and sitemap origin': 'src/pages/robots.txt.ts',
        }[surface];
        if (trace && expectedImplementation && !trace.implementation?.includes(expectedImplementation)) add('structure-display-contract-v1.json', 'trace-implementation-mismatch', surface);
        for (const exported of trace?.authority_exports ?? []) {
          if (!hasExportMember(config, exported)) add('structure-display-contract-v1.json', exported.includes('.') ? 'missing-authority-member' : 'missing-authority-export', exported);
        }
        for (const reference of collectStringReferences(trace?.content_authority)) if (!await exists(root, reference)) add('structure-display-contract-v1.json', 'missing-content-authority', reference);
      }
    }
  }

  const hardcoded = loaded['hardcoded-business-authority-contract-v1.json'];
  if (!isObject(hardcoded)) add('hardcoded-business-authority-contract-v1.json', 'missing-shape', 'Hardcoded authority contract must be an object.');
  else {
    for (const key of ['schema_version', 'site_id', 'sole_business_authority', 'allowed_immutable_presentation_constants', 'content_projection_exceptions', 'forbidden_duplication', 'enforcement']) {
      if (!(key in hardcoded)) add('hardcoded-business-authority-contract-v1.json', 'missing-field', key);
    }
    if (hardcoded.sole_business_authority !== 'src/config/site.ts') add('hardcoded-business-authority-contract-v1.json', 'authority-source-mismatch', 'Sole authority must be site.ts.');
    if (!Array.isArray(hardcoded.content_projection_exceptions) || hardcoded.content_projection_exceptions.length === 0) add('hardcoded-business-authority-contract-v1.json', 'invalid-exceptions', 'Content projection exceptions must be explicit.');
    if (!Array.isArray(hardcoded.forbidden_duplication) || !hardcoded.forbidden_duplication.includes('site origin')) add('hardcoded-business-authority-contract-v1.json', 'invalid-forbidden-duplication', 'Forbidden duplication must cover site origin.');
  }

  const runtimeSurfaces = [
    'src/components/SiteHeader.astro', 'src/components/SiteFooter.astro', 'src/components/SeoHead.astro',
    'src/layouts/BaseLayout.astro', 'src/layouts/ArticleLayout.astro', 'src/layouts/LegalLayout.astro', 'src/layouts/ModuleLanding.astro',
    'src/pages/index.astro', 'src/pages/all.astro', 'src/pages/about.astro', 'src/pages/contact.astro',
    'src/pages/privacy-policy.astro', 'src/pages/terms.astro', 'src/pages/user-agreement.astro', 'src/pages/affiliate-disclosure.astro', 'src/pages/robots.txt.ts',
  ];
  const readSurface = async (surface) => options.surfaceOverrides?.[surface] ?? readFile(path.join(root, surface), 'utf8');
  for (const surface of runtimeSurfaces) {
    const source = await readSurface(surface);
    if (source.includes(config.siteConfig.origin)) add('hardcoded-business-authority-contract-v1.json', 'duplicate-origin', surface);
    if (source.includes(config.siteConfig.name)) add('hardcoded-business-authority-contract-v1.json', 'duplicate-business-name', surface);
  }
  const header = await readSurface('src/components/SiteHeader.astro');
  const footer = await readSurface('src/components/SiteFooter.astro');
  const legal = await readSurface('src/layouts/LegalLayout.astro');
  for (const [label, source, authority] of [['SiteHeader', header, 'primaryNavigation'], ['SiteFooter', footer, 'footerNavigation'], ['LegalLayout', legal, 'legalNavigation']]) {
    const { frontmatter, template } = astroParts(source);
    if (!importsNamed(frontmatter, authority) || !new RegExp(`\\b${authority}\\.map\\s*\\(`).test(template) || !/href\s*=\s*\{\s*item\.href\s*\}/.test(template)) add('hardcoded-business-authority-contract-v1.json', 'navigation-authority-not-consumed', label);
    if (navHasHardcodedLink(template)) add('hardcoded-business-authority-contract-v1.json', 'hardcoded-navigation-link', label);
  }
  for (const moduleSurface of ['src/layouts/ModuleLanding.astro', 'src/pages/all.astro', 'src/pages/recipes.astro', 'src/pages/spaces.astro', 'src/pages/equipment.astro', 'src/pages/lifestyle.astro']) {
    const source = await readSurface(moduleSurface);
    const { frontmatter, template } = astroParts(source);
    if (!importsNamed(frontmatter, 'modules') && !/\bmodules\./.test(`${frontmatter}\n${template}`)) add('hardcoded-business-authority-contract-v1.json', 'module-authority-not-consumed', moduleSurface);
  }

  return { blocking_findings: findings.length, findings };
}
