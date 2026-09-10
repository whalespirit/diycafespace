import { describe, expect, it } from 'vitest';
import { execFile as execFileCallback } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import {
  getArticlesByModule,
  getPublishedArticles,
  getRelatedArticles,
} from '../../src/lib/content';
import { validateArticle, type ArticleInput } from '../../src/lib/validate';

const execFile = promisify(execFileCallback);
const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));
const validatorScript = path.join(workspaceRoot, 'scripts', 'validate-data.mjs');

const validArticle: ArticleInput = {
  slug: 'small-kitchen-pour-over',
  module: 'recipes',
  title: 'A small-kitchen pour-over routine',
  excerpt: 'A practical coffee routine for a compact apartment kitchen.',
  featuredImage: 'assets/site/home-hero-v1.webp',
  closingImage: 'assets/site/home-hero-v1.webp',
  tags: ['coffee', 'small space'],
  faq: [{ question: 'What grinder works?', answer: 'Use the grinder you already have.' }],
  relatedPosts: ['countertop-coffee-station'],
  publishedAt: '2026-08-10T09:00:00-04:00',
  seoTitle: 'Small-kitchen pour-over routine',
  seoDescription: 'Make pour-over coffee in a compact apartment kitchen.',
  body: 'Start with a clean brewer and freshly ground coffee.',
};

const relatedArticle: ArticleInput = {
  ...validArticle,
  slug: 'countertop-coffee-station',
  module: 'spaces',
  title: 'A countertop coffee station',
  publishedAt: '2026-08-12T09:00:00-04:00',
  relatedPosts: [],
};

function issueCodes(input: ArticleInput, entries: readonly ArticleInput[] = [input]): string[] {
  return validateArticle(input, { entries, rootDirectory: path.join(workspaceRoot, 'public') }).map((issue) => issue.code);
}

async function runDataValidator(
  options: {
    article?: unknown;
    articleRoot?: unknown;
    configSite?: Buffer | string | null;
    contentConfig?: Buffer | string | null;
    media?: 'file' | 'missing' | 'directory';
    mediaRoot?: 'workspace' | 'public';
    markdown?: string;
    articleFilename?: string;
  } = {},
): Promise<{ code: number; output: string }> {
  const fixtureRoot = await mkdtemp(path.join(tmpdir(), 'diy-cafe-space-validator-'));
  const article = options.article ?? validArticle;

  try {
    await mkdir(path.join(fixtureRoot, 'src', 'content', 'articles'), { recursive: true });
    await mkdir(path.join(fixtureRoot, 'src', 'config'), { recursive: true });
    if (options.markdown !== undefined) {
      const articlePath = path.join(
        fixtureRoot,
        'src',
        'content',
        'articles',
        options.articleFilename ?? 'canonical-article.md',
      );
      await mkdir(path.dirname(articlePath), { recursive: true });
      await writeFile(articlePath, options.markdown);
    } else {
      await writeFile(
        path.join(fixtureRoot, 'src', 'content', 'articles', 'articles.json'),
        JSON.stringify(options.articleRoot ?? [article]),
      );
    }

    if (options.configSite !== null) {
      await writeFile(path.join(fixtureRoot, 'src', 'config', 'site.ts'), options.configSite ?? "export const modules = [{ slug: 'recipes' }];");
    }
    if (options.contentConfig !== null) {
      await writeFile(path.join(fixtureRoot, 'src', 'content.config.ts'), options.contentConfig ?? 'export {};');
    }

    const mediaRoot = options.mediaRoot === 'public' ? path.join(fixtureRoot, 'public') : fixtureRoot;
    if (options.media === 'file' || options.media === undefined) {
      await mkdir(path.join(mediaRoot, 'assets', 'site'), { recursive: true });
      await writeFile(path.join(mediaRoot, 'assets', 'site', 'home-hero-v1.webp'), 'fixture');
    }
    if (options.media === 'directory') {
      await mkdir(path.join(mediaRoot, 'assets', 'site', 'home-hero-v1.webp'), { recursive: true });
    }

    try {
      const result = await execFile(process.execPath, [validatorScript], {
        cwd: workspaceRoot,
        env: { ...process.env, VALIDATE_DATA_ROOT: fixtureRoot },
      });
      return { code: 0, output: `${result.stdout}${result.stderr}` };
    } catch (error) {
      const failed = error as { code?: number; stdout?: string; stderr?: string };
      return { code: failed.code ?? 1, output: `${failed.stdout ?? ''}${failed.stderr ?? ''}` };
    }
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
}

describe('article validation contract', () => {
  it('reports a duplicate slug among entries', () => {
    expect(issueCodes(validArticle, [validArticle, { ...validArticle }])).toContain('duplicate-slug');
  });

  it('reports a module outside the site authority', () => {
    expect(issueCodes({ ...validArticle, module: 'news' as ArticleInput['module'] })).toContain('invalid-module');
  });

  it('reports a missing required title with a stable field and message', () => {
    const issue = validateArticle({ ...validArticle, title: '' }, { entries: [validArticle] }).find(
      ({ code }) => code === 'required-field',
    );

    expect(issue).toMatchObject({
      code: 'required-field',
      field: 'title',
      message: 'Article title is required.',
    });
  });

  it.each([
    ['missing', ''],
    ['remote', 'https://example.com/coffee.png'],
    ['unix absolute', '/assets/site/home-hero-v1.png'],
    ['windows absolute', 'C:\\images\\coffee.png'],
    ['escaping', '../outside.png'],
  ])('reports %s media paths', (_label, featuredImage) => {
    expect(issueCodes({ ...validArticle, featuredImage })).toContain('invalid-media-path');
  });

  it.each([
    ['nonexistent file', 'assets/site/not-present.png', 'missing-media-file'],
    ['directory', 'assets/site', 'invalid-media-file'],
  ])('reports a %s media target', (_label, featuredImage, expectedCode) => {
    expect(issueCodes({ ...validArticle, featuredImage })).toContain(expectedCode);
  });

  it('reports unparseable published and updated dates', () => {
    const codes = issueCodes({ ...validArticle, publishedAt: 'not-a-date', updatedAt: 'also-not-a-date' });

    expect(codes).toEqual(expect.arrayContaining(['invalid-published-date', 'invalid-updated-date']));
  });

  it('allows an initial updated date equal to publication and rejects an earlier update', () => {
    expect(issueCodes({ ...validArticle, updatedAt: validArticle.publishedAt }))
      .not.toContain('updated-not-later-than-published');
    expect(issueCodes({ ...validArticle, updatedAt: '2026-08-09T09:00:00-04:00' }))
      .toContain('updated-not-later-than-published');
  });

  it.each([
    'test bays',
    'acoustic staff',
    'rigorous testing',
    'autonomous testing',
    'incorporated in Delaware',
    'binding arbitration',
    'class-action waiver',
    'General Counsel',
    '123 Market Street',
    'exclusive floorplans',
    'privacy guarantee',
    'laboratory',
    'engineering team',
    'test database',
    'independently purchased',
    'subscriber-funded',
    'print edition',
    '90-day protocol',
    '300-extraction protocol',
  ])('reports prohibited public-copy residue: %s', (residue) => {
    expect(issueCodes({ ...validArticle, body: `Unsupported claim: ${residue}.` }))
      .toContain('prohibited-content-residue');
  });

  it('reports unresolved related article slugs', () => {
    expect(issueCodes({ ...validArticle, relatedPosts: ['missing-article'] })).toContain('unresolved-related-slug');
  });

  it('reports a non-array related post field with its stable code', () => {
    expect(issueCodes({ ...validArticle, relatedPosts: 'countertop-coffee-station' } as unknown as ArticleInput))
      .toContain('invalid-related-posts');
  });

  it('reports a body that is not a string', () => {
    expect(
      issueCodes({ ...validArticle, body: { blocks: [] } } as unknown as ArticleInput),
    ).toContain('invalid-body-type');
  });

  it('reports tags whose entries are not strings', () => {
    expect(issueCodes({ ...validArticle, tags: [42] } as unknown as ArticleInput)).toContain('invalid-tag');
  });

  it('reports FAQ entries that are not objects', () => {
    expect(issueCodes({ ...validArticle, faq: [null] } as unknown as ArticleInput)).toContain('invalid-faq');
  });

  it.each([
    ['question', { question: '', answer: 'Answer' }, 'invalid-faq-question'],
    ['answer', { question: 'Question', answer: '' }, 'invalid-faq-answer'],
  ])('reports FAQ entries with a malformed %s', (_field, faq, expectedCode) => {
    expect(issueCodes({ ...validArticle, faq: [faq] } as unknown as ArticleInput)).toContain(expectedCode);
  });

  it('returns no issues for a complete valid article', () => {
    expect(validateArticle(validArticle, {
      entries: [validArticle, relatedArticle],
      rootDirectory: path.join(workspaceRoot, 'public'),
    })).toEqual([]);
  });
});

describe('executable data validator', () => {
  it('fails when the production article directory is missing', async () => {
    const fixtureRoot = await mkdtemp(path.join(tmpdir(), 'diy-cafe-space-validator-missing-'));
    try {
      await mkdir(path.join(fixtureRoot, 'src', 'config'), { recursive: true });
      await writeFile(path.join(fixtureRoot, 'src', 'config', 'site.ts'), "export const modules = [{ slug: 'recipes' }];");
      await writeFile(path.join(fixtureRoot, 'src', 'content.config.ts'), 'export {};');
      try {
        await execFile(process.execPath, [validatorScript], {
          cwd: workspaceRoot,
          env: { ...process.env, VALIDATE_DATA_ROOT: fixtureRoot },
        });
        throw new Error('Validator unexpectedly passed.');
      } catch (error) {
        const failed = error as { code?: number; stdout?: string; stderr?: string };
        expect(failed.code).toBe(1);
        expect(`${failed.stdout ?? ''}${failed.stderr ?? ''}`).toContain('missing-article-directory');
      }
    } finally {
      await rm(fixtureRoot, { recursive: true, force: true });
    }
  });

  it('fails missing and malformed required configuration inputs', async () => {
    const missing = await runDataValidator({ configSite: null });
    const bom = await runDataValidator({ contentConfig: Buffer.from([0xef, 0xbb, 0xbf, 0x65]) });
    const invalidUtf8 = await runDataValidator({ configSite: Buffer.from([0xc3, 0x28]) });

    expect(missing).toMatchObject({ code: 1 });
    expect(missing.output).toContain('missing-required-input');
    expect(bom).toMatchObject({ code: 1 });
    expect(bom.output).toContain('utf8-bom');
    expect(invalidUtf8).toMatchObject({ code: 1 });
    expect(invalidUtf8.output).toContain('invalid-utf8');
  });

  it('fails JSON inputs without an array root', async () => {
    const result = await runDataValidator({ articleRoot: validArticle });

    expect(result).toMatchObject({ code: 1 });
    expect(result.output).toContain('invalid-json-root');
  });

  it('uses shared structural codes for nested fields and related-post arrays', async () => {
    const result = await runDataValidator({
      article: {
        ...validArticle,
        tags: [42],
        faq: [null, { question: '', answer: '' }],
        relatedPosts: 'countertop-coffee-station',
      },
    });

    expect(result).toMatchObject({ code: 1 });
    expect(result.output).toContain('invalid-tag');
    expect(result.output).toContain('invalid-faq');
    expect(result.output).toContain('invalid-faq-question');
    expect(result.output).toContain('invalid-faq-answer');
    expect(result.output).toContain('invalid-related-posts');
  });

  it.each(['missing', 'directory'] as const)('rejects a %s media target', async (media) => {
    const result = await runDataValidator({ media, article: { ...validArticle, relatedPosts: [] } });

    expect(result).toMatchObject({ code: 1 });
    expect(result.output).toContain(media === 'missing' ? 'missing-media-file' : 'invalid-media-file');
  });

  it('prints exactly the pass output for a valid fixture', async () => {
    const result = await runDataValidator({ article: { ...validArticle, relatedPosts: [] } });

    expect(result).toEqual({ code: 0, output: 'Data validation PASS\n' });
  });

  it('derives the canonical slug from a top-level Markdown filename', async () => {
    const result = await runDataValidator({
      markdown: `---
module: recipes
title: Canonical article
excerpt: A fixture for filename-derived identity.
featuredImage: assets/site/home-hero-v1.webp
closingImage: assets/site/home-hero-v1.webp
tags: []
faq: []
relatedPosts: []
publishedAt: 2026-08-03T09:00:00-04:00
updatedAt: 2026-08-03T09:00:00-04:00
seoTitle: Canonical article
seoDescription: A fixture for filename-derived identity.
---

Fixture body.
`,
      articleFilename: 'canonical-article.md',
    });

    expect(result).toEqual({ code: 0, output: 'Data validation PASS\n' });
  });

  it('rejects redundant frontmatter slugs and nested article paths', async () => {
    const frontmatterSlug = await runDataValidator({
      markdown: `---
slug: redundant-slug
module: recipes
title: Redundant slug
excerpt: A fixture with redundant identity.
featuredImage: assets/site/home-hero-v1.webp
closingImage: assets/site/home-hero-v1.webp
tags: []
faq: []
relatedPosts: []
publishedAt: 2026-08-03T09:00:00-04:00
updatedAt: 2026-08-03T09:00:00-04:00
seoTitle: Redundant slug
seoDescription: A fixture with redundant identity.
---

Fixture body.
`,
      articleFilename: 'canonical-article.md',
    });
    const nestedPath = await runDataValidator({
      markdown: `---
module: recipes
title: Nested article
excerpt: A fixture outside the top-level route contract.
featuredImage: assets/site/home-hero-v1.webp
closingImage: assets/site/home-hero-v1.webp
tags: []
faq: []
relatedPosts: []
publishedAt: 2026-08-03T09:00:00-04:00
updatedAt: 2026-08-03T09:00:00-04:00
seoTitle: Nested article
seoDescription: A fixture outside the top-level route contract.
---

Fixture body.
`,
      articleFilename: path.join('nested', 'canonical-article.md'),
    });

    expect(frontmatterSlug).toMatchObject({ code: 1 });
    expect(frontmatterSlug.output).toContain('redundant-frontmatter-slug');
    expect(nestedPath).toMatchObject({ code: 1 });
    expect(nestedPath.output).toContain('noncanonical-article-path');
  });

  it('resolves production media paths from the public directory', async () => {
    const result = await runDataValidator({ article: { ...validArticle, relatedPosts: [] }, mediaRoot: 'public' });

    expect(result).toEqual({ code: 0, output: 'Data validation PASS\n' });
  });
});

describe('article content helpers', () => {
  const entries = [
    { ...validArticle, updatedAt: '2026-08-11T09:00:00-04:00' },
    relatedArticle,
    { ...validArticle, slug: 'latest-recipe', publishedAt: '2026-08-20T09:00:00-04:00', relatedPosts: [] },
  ];

  it('sorts published articles newest first, filters by module, and resolves related entries', () => {
    expect(getPublishedArticles(entries).map(({ slug }) => slug)).toEqual([
      'latest-recipe',
      'countertop-coffee-station',
      'small-kitchen-pour-over',
    ]);
    expect(getArticlesByModule(entries, 'recipes').map(({ slug }) => slug)).toEqual([
      'latest-recipe',
      'small-kitchen-pour-over',
    ]);
    expect(getRelatedArticles(validArticle, entries).map(({ slug }) => slug)).toEqual([
      'countertop-coffee-station',
    ]);
  });
});
