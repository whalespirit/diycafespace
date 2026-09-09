import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const preparedPath = path.join(root, 'content-prep', 'prepared-content', 'prepared-posts.json');
const dataDir = path.join(root, 'src', 'data');
const prepared = JSON.parse(await readFile(preparedPath, 'utf8'));
const seedPosts = process.env.ADMIN_IMPORT_SEED !== 'empty';

if (prepared.site_id !== 'diy-cafe-space' || prepared.article_count !== 32 || prepared.articles.length !== 32) {
  throw new Error('Prepared content authority does not match diy-cafe-space/32 articles.');
}

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const writeJson = (name, value) => writeFile(path.join(dataDir, name), json(value), 'utf8');
const plainText = (value) => value.replace(/\*\*/g, '').replace(/__/g, '');

await mkdir(dataDir, { recursive: true });
await Promise.all([
  writeJson('site.json', {
    siteId: 'diy-cafe-space',
    name: 'DIY Cafe Space',
    origin: 'https://diycafespace.com',
    email: '',
    timezone: 'America/New_York',
    tagline: 'Better coffee for the space you have.',
    navigation: [
      { key: 'home', label: 'Home', href: '/' },
      { key: 'all', label: 'All', href: '/all/' },
      { key: 'recipes', label: 'Recipes', href: '/recipes/' },
      { key: 'spaces', label: 'Spaces', href: '/spaces/' },
      { key: 'equipment', label: 'Equipment', href: '/equipment/' },
      { key: 'lifestyle', label: 'Lifestyle', href: '/lifestyle/' },
      { key: 'about', label: 'About', href: '/about/' },
    ],
    legal: [
      { key: 'about', label: 'About', href: '/about/' },
      { key: 'privacy-policy', label: 'Privacy Policy', href: '/privacy-policy/' },
      { key: 'terms', label: 'Terms', href: '/terms/' },
      { key: 'user-agreement', label: 'User Agreement', href: '/user-agreement/' },
      { key: 'affiliate-disclosure', label: 'Affiliate Disclosure', href: '/affiliate-disclosure/' },
    ],
  }),
  writeJson('sections.json', [{
    key: 'all', slug: 'all', number: '01', title: 'All Stories', name: 'All Stories',
    description: 'Every DIY Cafe Space story across recipes, compact spaces, equipment, and everyday coffee routines.',
    accent: '#2f6882',
  }]),
  writeJson('categories.json', [
    { key: 'recipes', slug: 'recipes', section: 'all', title: 'Recipes', name: 'Recipes', description: 'Practical home coffee recipes for apartment kitchens.' },
    { key: 'spaces', slug: 'spaces', section: 'all', title: 'Spaces', name: 'Spaces', description: 'Compact, renter-friendly coffee spaces and storage.' },
    { key: 'equipment', slug: 'equipment', section: 'all', title: 'Equipment', name: 'Equipment', description: 'Right-sized coffee tools for limited space and budget.' },
    { key: 'lifestyle', slug: 'lifestyle', section: 'all', title: 'Lifestyle', name: 'Lifestyle', description: 'Thoughtful coffee routines for everyday apartment life.' },
  ]),
  writeJson('posts.json', seedPosts ? prepared.articles.map((article) => ({
    slug: article.slug,
    category: article.category,
    section: article.section,
    title: article.title,
    excerpt: plainText(article.excerpt),
    featured_image: `/${article.featured_image.replace(/^\/+/, '')}`,
    body_format: article.body_format,
    closing_image: `/${article.closing_image.replace(/^\/+/, '')}`,
    tags: article.tags,
    faq: article.faq,
    related_posts: article.related_posts,
    published_at: article.published_at,
    updated_at: article.updated_at,
    seo_title: article.seo_title,
    seo_description: plainText(article.seo_description),
    primary_keyword: article.primary_keyword,
    secondary_keywords: article.secondary_keywords,
    search_intent: article.search_intent,
    geo_answer_angle: article.geo_answer_angle,
    body: article.body,
  })) : []),
]);

console.log(`Admin data authority synchronized: 1 site, 1 section, 4 categories, ${seedPosts ? 32 : 0} posts.`);
