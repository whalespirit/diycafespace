import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));

async function readJson(relativePath: string) {
  return JSON.parse(await readFile(path.join(root, relativePath), 'utf8'));
}

describe('Site Factory Admin data authority', () => {
  it('provides the registered site, section, and four module categories', async () => {
    const site = await readJson('src/data/site.json');
    const sections = await readJson('src/data/sections.json');
    const categories = await readJson('src/data/categories.json');

    expect(site.siteId).toBe('diy-cafe-space');
    expect(sections).toEqual(expect.arrayContaining([expect.objectContaining({ slug: 'all' })]));
    expect(categories.map(({ slug }: { slug: string }) => slug)).toEqual([
      'recipes',
      'spaces',
      'equipment',
      'lifestyle',
    ]);
    expect(categories.every(({ section }: { section: string }) => section === 'all')).toBe(true);
  });

  it('makes the 32 Admin posts the Astro collection source without changing public fields', async () => {
    const posts = await readJson('src/data/posts.json');
    const slugs = posts.map(({ slug }: { slug: string }) => slug);
    const contentConfig = await readFile(path.join(root, 'src/content.config.ts'), 'utf8');

    expect(posts).toHaveLength(32);
    expect(new Set(slugs).size).toBe(32);
    expect(posts.every((post: Record<string, unknown>) => post.section === 'all')).toBe(true);
    expect(posts.every((post: Record<string, unknown>) => typeof post.body === 'string')).toBe(true);
    expect(posts.every((post: Record<string, unknown>) => post.body_format === 'markdown')).toBe(true);
    expect(posts.every((post: Record<string, string>) => !post.excerpt.includes('**'))).toBe(true);
    expect(posts.every((post: Record<string, string>) => !post.seo_description.includes('**'))).toBe(true);
    expect(contentConfig).toContain("adminPostsLoader('./src/data/posts.json')");
  });

  it('renders the Admin Markdown body through Astro on article routes', async () => {
    const articlePage = await readFile(path.join(root, 'src/pages/articles/[slug].astro'), 'utf8');
    expect(articlePage).toContain("import { getCollection, render } from 'astro:content'");
    expect(articlePage).toContain('const { Content } = await render(entry);');
    expect(articlePage).toContain('<Content />');
  });
});
