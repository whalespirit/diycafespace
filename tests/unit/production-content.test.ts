import { describe, expect, it } from 'vitest';
import { readdir, readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { aboutPage, contactPage } from '../../src/data/pages';
import { validateArticle, type ArticleInput } from '../../src/lib/validate';

const workspaceRoot = fileURLToPath(new URL('../../', import.meta.url));
const articleDirectory = path.join(workspaceRoot, 'src', 'content', 'articles');
const sourceMapPath = path.join(workspaceRoot, 'docs', 'planning', 'source-to-final-slug-map-skill03-20260904-000001.json');
const manifestPath = path.join(workspaceRoot, 'docs', 'site-blueprint', 'seo-geo-execution-manifest-v1.json');
const timePolicyPath = path.join(workspaceRoot, 'docs', 'planning', 'content-time-policy-v1.json');

function sha256(source: string | Buffer): string {
  return createHash('sha256').update(source).digest('hex').toUpperCase();
}

const prohibitedResidue = [
  /\blaborator(?:y|ies)\b/i,
  /\bengineering (?:staff|team)\b/i,
  /\btest database\b/i,
  /\bindependently purchased\b/i,
  /\b(?:subscriber[- ]funded|print edition)\b/i,
  /\b(?:90[- ]day|300[- ]extraction)\b/i,
  /\btest bays?\b/i,
  /\bacoustic staff\b/i,
  /\b(?:rigorous|autonomous) testing\b/i,
  /\bDelaware\b/i,
  /\barbitration\b/i,
  /\bclass[- ]action\b/i,
  /\bGeneral Counsel\b/i,
  /\bfloor ?plans?\b/i,
  /\bprivacy guarantee(?:s|d)?\b/i,
  /\b\d{1,5}\s+[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*\s+(?:Street|St\.?|Avenue|Ave\.?|Road|Rd\.?|Boulevard|Blvd\.?)\b/i,
  /\b(?:writer notes?|source maps?|review reports?|schema instructions?|editorial prompts?|placeholder copy)\b/i,
  /\\["'{]/,
] as const;

async function loadProductionArticles(): Promise<Array<ArticleInput & { source: string; frontmatter: Record<string, unknown> }>> {
  const filenames = (await readdir(articleDirectory)).filter((filename) => /\.mdx?$/.test(filename));
  return Promise.all(filenames.map(async (filename) => {
    const source = await readFile(path.join(articleDirectory, filename), 'utf8');
    const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!match) throw new Error(`${filename} does not contain YAML frontmatter.`);
    const frontmatter = parseYaml(match[1]) as Record<string, unknown>;
    return {
      ...frontmatter,
      slug: path.basename(filename, path.extname(filename)),
      body: match[2],
      source: filename,
      frontmatter,
    } as ArticleInput & { source: string; frontmatter: Record<string, unknown> };
  }));
}

describe('production content projection', () => {
  it('contains the validated 32-article launch set across all modules with distinct local media and no prohibited residue', async () => {
    const articles = await loadProductionArticles();
    const entries: ArticleInput[] = articles.map(({ source: _source, frontmatter: _frontmatter, ...article }) => article);

    expect(articles.length).toBe(32);
    expect(new Set(articles.map(({ module }) => module))).toEqual(
      new Set(['recipes', 'spaces', 'equipment', 'lifestyle']),
    );

    for (const article of articles) {
      expect(validateArticle(article, { entries, rootDirectory: path.join(workspaceRoot, 'public') }), article.source).toEqual([]);
      expect(article.frontmatter, article.source).not.toHaveProperty('slug');
      expect(article.featuredImage, article.source).not.toBe(article.closingImage);
      for (const mediaPath of [article.featuredImage, article.closingImage]) {
        expect((await stat(path.join(workspaceRoot, 'public', mediaPath.replace(/^\//, '')))).isFile(), `${article.source}: ${mediaPath}`).toBe(true);
      }
      for (const pattern of prohibitedResidue) {
        expect(`${JSON.stringify(article)}\n${article.body}`, `${article.source}: ${pattern}`).not.toMatch(pattern);
      }
    }

    // Canonical legal documents are intentionally excluded: some reviewed legal terms
    // are required there. About and Contact remain inside this public-copy boundary.
    for (const page of [aboutPage, contactPage]) {
      for (const pattern of prohibitedResidue) {
        expect(JSON.stringify(page), `${page.title}: ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it('fulfills each selected query with a materially distinct article structure', async () => {
    const articles = await loadProductionArticles();
    const signatures = new Set<string>();

    for (const article of articles) {
      const headings = [...article.body.matchAll(/^## (.+)$/gm)].map((match) => match[1]);
      expect(headings.length, article.source).toBeGreaterThanOrEqual(3);
      // Guard against placeholder/stub bodies without rejecting the reviewed source set.
      // The shortest approved article is 472 words after Markdown projection.
      expect(article.body.trim().split(/\s+/).length, article.source).toBeGreaterThanOrEqual(450);
      signatures.add(headings.join('|'));
    }

    expect(signatures.size).toBe(articles.length);
  });

  it('matches every deployed article and image to the finalized projection manifest', async () => {
    const articles = await loadProductionArticles();
    const sourceMap = JSON.parse(await readFile(sourceMapPath, 'utf8')) as {
      production_content_projection: {
        source_root: string;
        articles: Array<Record<string, string | number>>;
      };
    };

    expect(sourceMap.production_content_projection.source_root).toBe('article');

    for (const article of articles) {
      const mapping = sourceMap.production_content_projection.articles.find(({ slug }) => slug === article.slug);
      const sourceDirectory = String(mapping?.source_article).replace(/\/article\.md$/, '');
      const sourceArticlePath = `${sourceDirectory}/article.md`;
      const finalArticlePath = `src/content/articles/${article.source}`;
      const finalArticleBytes = await readFile(path.join(workspaceRoot, finalArticlePath));
      expect(mapping?.source_article, article.source).toBe(sourceArticlePath);
      expect(mapping?.source_article_sha256, article.source).toMatch(/^[A-F0-9]{64}$/);
      expect(mapping?.final_article, article.source).toBe(finalArticlePath);
      expect(mapping?.final_article_sha256, article.source).toBe(sha256(finalArticleBytes));
      for (const [role, finalPath] of [
        ['hero', article.featuredImage],
        ['process', article.closingImage],
      ] as const) {
        const sourcePath = `${sourceDirectory}/images/${role}.png`;
        const localizedPath = `public/${String(finalPath).replace(/^\//, '')}`;
        const finalHash = sha256(await readFile(path.join(workspaceRoot, localizedPath)));
        expect(mapping?.[`source_${role}`], article.source).toBe(sourcePath);
        expect(mapping?.[`source_${role}_sha256`], article.source).toMatch(/^[A-F0-9]{64}$/);
        expect(mapping?.[`final_${role}`], article.source).toBe(localizedPath);
        expect(mapping?.[`final_${role}_sha256`], article.source).toBe(finalHash);
      }
    }
  });

  it('uses the approved New York publication window and preserves manifest article order', async () => {
    const articles = await loadProductionArticles();
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as {
      assignments: Array<{ order: number; slug: string }>;
    };
    const timePolicy = JSON.parse(await readFile(timePolicyPath, 'utf8')) as {
      timezone: string;
      schedule_window_start: string;
      schedule_window_end: string;
      max_posts_per_day: number;
      duplicate_timestamp_forbidden: boolean;
      initial_updated_equals_published: boolean;
    };
    const sourceMap = JSON.parse(await readFile(sourceMapPath, 'utf8')) as {
      production_content_projection: {
        articles: Array<{ slug: string; manifest_order: number; published_at: string; updated_at: string }>;
      };
    };
    const selectedSlugs = new Set(articles.map(({ slug }) => slug));
    const manifestSelection = manifest.assignments.filter(({ slug }) => selectedSlugs.has(slug));
    const ordered = manifestSelection.map(({ slug }) => articles.find((article) => article.slug === slug)!);
    const timestamps = ordered.map(({ publishedAt }) => publishedAt);
    const dayCounts = new Map<string, number>();

    expect(timePolicy.timezone).toBe('America/New_York');
    expect(timePolicy.schedule_window_start).toBe('2026-08-03');
    expect(timePolicy.schedule_window_end).toBe('2026-09-03');
    expect(timePolicy.duplicate_timestamp_forbidden).toBe(true);
    expect(timePolicy.initial_updated_equals_published).toBe(true);
    expect(ordered).toHaveLength(articles.length);
    expect(new Set(timestamps).size).toBe(articles.length);
    expect(timestamps).toEqual([...timestamps].sort());
    for (const article of ordered) {
      const assignment = manifestSelection.find(({ slug }) => slug === article.slug)!;
      const mapping = sourceMap.production_content_projection.articles.find(({ slug }) => slug === article.slug);
      expect(article.publishedAt, article.source).toMatch(/^2026-(?:08-(?:0[3-9]|[12]\d|3[01])|09-0[1-3])T\d{2}:\d{2}:\d{2}-04:00$/);
      expect(article.updatedAt, article.source).toBe(article.publishedAt);
      expect(mapping?.manifest_order, article.source).toBe(assignment.order);
      expect(mapping?.published_at, article.source).toBe(article.publishedAt);
      expect(mapping?.updated_at, article.source).toBe(article.updatedAt);
      const day = article.publishedAt.slice(0, 10);
      dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
    }
    expect(Math.max(...dayCounts.values())).toBeLessThanOrEqual(timePolicy.max_posts_per_day);
  });
});
