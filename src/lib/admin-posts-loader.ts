import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Loader } from 'astro/loaders';

type AdminPost = {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  featured_image: string;
  closing_image: string;
  tags: string[];
  faq: Array<{ question: string; answer: string }>;
  related_posts: string[];
  published_at: string;
  updated_at?: string;
  seo_title: string;
  seo_description: string;
  body: string;
};

const withoutLeadingSlash = (value: string) => value.replace(/^\/+/, '');

export function adminPostsLoader(fileName: string): Loader {
  return {
    name: 'diy-cafe-space-admin-posts',
    async load({ config, generateDigest, parseData, renderMarkdown, store, watcher }) {
      const fileUrl = new URL(fileName, config.root);

      const sync = async () => {
        const posts = JSON.parse(await readFile(fileUrl, 'utf8')) as AdminPost[];
        store.clear();

        for (const post of posts) {
          const body = post.body;
          const data = await parseData({
            id: post.slug,
            filePath: fileURLToPath(fileUrl),
            data: {
              module: post.category,
              title: post.title,
              excerpt: post.excerpt,
              featuredImage: withoutLeadingSlash(post.featured_image),
              closingImage: withoutLeadingSlash(post.closing_image),
              tags: post.tags,
              faq: post.faq,
              relatedPosts: post.related_posts,
              publishedAt: post.published_at,
              updatedAt: post.updated_at,
              seoTitle: post.seo_title,
              seoDescription: post.seo_description,
            },
          });

          store.set({
            id: post.slug,
            data,
            body,
            digest: generateDigest(JSON.stringify(post)),
            rendered: await renderMarkdown(body),
          });
        }
      };

      await sync();
      watcher?.add(fileURLToPath(fileUrl));
      watcher?.on('change', async (changedPath) => {
        if (changedPath === fileURLToPath(fileUrl)) await sync();
      });
    },
  };
}
