import { defineCollection, z } from 'astro:content';
import { modules, type ModuleSlug } from './config/site';
import { adminPostsLoader } from './lib/admin-posts-loader';

const moduleSlugs = modules.map(({ slug }) => slug) as [ModuleSlug, ...ModuleSlug[]];

const articles = defineCollection({
  loader: adminPostsLoader('./src/data/posts.json'),
  schema: z.object({
    module: z.enum(moduleSlugs),
    title: z.string().min(1),
    excerpt: z.string().min(1),
    featuredImage: z.string().min(1),
    closingImage: z.string().min(1),
    tags: z.array(z.string()),
    faq: z.array(z.object({ question: z.string(), answer: z.string() })),
    relatedPosts: z.array(z.string()),
    publishedAt: z.string().min(1),
    updatedAt: z.string().min(1).optional(),
    seoTitle: z.string().min(1),
    seoDescription: z.string().min(1),
  }),
});

export const collections = { articles };
