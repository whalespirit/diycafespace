import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: z.object({
    module: z.enum(['recipes', 'spaces', 'equipment', 'lifestyle']),
    title: z.string(),
    excerpt: z.string(),
    featuredImage: z.string(),
    closingImage: z.string(),
    tags: z.array(z.string()),
    faq: z.array(z.object({ question: z.string(), answer: z.string() })),
    relatedPosts: z.array(z.string()),
    publishedAt: z.string(),
    updatedAt: z.string().optional(),
    seoTitle: z.string(),
    seoDescription: z.string(),
  }),
});

export const collections = { articles };
