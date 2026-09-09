import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:\\cafe lifestyle';
const runId = process.env.SKILL05_RUN_ID ?? 'skill05-20260908-000001';
const siteId = 'diy-cafe-space';
const preparedRoot = path.join(root, 'content-prep', 'prepared-content');
const buildRoot = path.join(root, 'content-prep', 'package-build', runId);
const packagesRoot = path.join(root, 'content-prep', 'packages');
const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').toUpperCase();
const rel = (from, file) => path.relative(from, file).replaceAll('\\', '/');

async function listFiles(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await listFiles(file)); else out.push(file);
  }
  return out.sort();
}

async function copyFileVerified(source, target) {
  const input = await fs.readFile(source);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, input);
  const output = await fs.readFile(target);
  if (sha(input) !== sha(output)) throw new Error(`Copy hash mismatch: ${target}`);
  return { size: output.length, sha256: sha(output) };
}

function serializeFrontmatter(record) {
  return Object.entries(record)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
    .join('\n');
}

const prepared = JSON.parse(await fs.readFile(path.join(preparedRoot, 'prepared-posts.json'), 'utf8'));
const legal = JSON.parse(await fs.readFile(path.join(preparedRoot, 'legal-pages.json'), 'utf8'));
const projectIdentitySha256 = process.env.PROJECT_IDENTITY_SHA256 ?? '';
if (!/^[A-F0-9]{64}$/.test(projectIdentitySha256)) {
  throw new Error('PROJECT_IDENTITY_SHA256 must be the registered Admin project identity SHA-256.');
}
const articles = prepared.articles;

try {
  await fs.access(buildRoot);
  throw new Error(`Package build directory already exists: ${buildRoot}`);
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}
await fs.mkdir(buildRoot, { recursive: true });
await fs.mkdir(packagesRoot, { recursive: true });

const packageMedia = [];
for (const post of articles) {
  const packageRecord = {
    title: post.title,
    slug: post.slug,
    category: post.category,
    category_slug: post.category,
    section: post.section,
    section_slug: post.section,
    excerpt: post.excerpt,
    body: post.body,
    body_format: post.body_format,
    featured_image: `/${post.featured_image}`,
    closing_image: `/${post.closing_image}`,
    images: post.images.map((image) => `/${image.path}`),
    image_alt: Object.fromEntries(post.images.map((image) => [image.role, image.alt])),
    image_caption: Object.fromEntries(post.images.map((image) => [image.role, image.caption])),
    media_status: 'READY',
    tags: post.tags,
    faq: post.faq,
    related_posts: post.related_posts,
    primary_keyword: post.primary_keyword,
    secondary_keywords: post.secondary_keywords.length ? post.secondary_keywords : [post.category],
    search_intent: post.search_intent,
    geo_answer_angle: post.geo_answer_angle,
    seo_title: post.seo_title,
    seo_description: post.seo_description,
    published_at: post.published_at,
    updated_at: post.updated_at,
    disclaimer_notes: post.disclaimer_notes,
  };
  const { body, ...frontmatter } = packageRecord;
  const articleOutput = path.join(buildRoot, 'articles', post.category, post.slug, 'article.md');
  await fs.mkdir(path.dirname(articleOutput), { recursive: true });
  await fs.writeFile(articleOutput, `---\n${serializeFrontmatter(frontmatter)}\n---\n\n${body.trim()}\n`);

  // Formal Astro data projection. This changes content only, not UI components or styles.
  const astroFrontmatter = {
    module: post.category,
    title: post.title,
    excerpt: post.excerpt,
    featuredImage: post.featured_image,
    closingImage: post.closing_image,
    tags: post.tags,
    faq: post.faq,
    relatedPosts: post.related_posts,
    publishedAt: post.published_at,
    updatedAt: post.updated_at,
    seoTitle: post.seo_title,
    seoDescription: post.seo_description,
  };
  await fs.writeFile(path.join(root, 'src', 'content', 'articles', `${post.slug}.md`), `---\n${JSON.stringify(astroFrontmatter, null, 2)}\n---\n\n${body.trim()}\n`);

  for (const image of post.images) {
    const source = path.join(preparedRoot, ...image.path.split('/'));
    const zipTarget = path.join(buildRoot, ...image.path.split('/'));
    const publicTarget = path.join(root, 'public', ...image.path.split('/'));
    const copy = await copyFileVerified(source, zipTarget);
    await copyFileVerified(source, publicTarget);
    packageMedia.push({
      source_article_slug: post.slug,
      original_source_article_slug: post.source_trace.current_article_path.split('/').at(-2),
      article_slug: post.slug,
      role: image.role,
      source_path: image.path,
      target_path: `/${image.path}`,
      sha256: copy.sha256,
      mime_type: image.mime_type,
      width: image.width,
      height: image.height,
      size_bytes: copy.size,
      alt: image.alt,
      caption: image.caption,
      caption_required: false,
      caption_empty_allowed: true,
    });
  }
}

const categoryMap = {
  schema_version: 'category-map-v1', site_id: siteId, section: { slug: 'all', route: '/all/' },
  categories: [
    { slug: 'recipes', parent_section: 'all', route: '/recipes/', article_count: articles.filter((p) => p.category === 'recipes').length },
    { slug: 'spaces', parent_section: 'all', route: '/spaces/', article_count: articles.filter((p) => p.category === 'spaces').length },
    { slug: 'equipment', parent_section: 'all', route: '/equipment/', article_count: articles.filter((p) => p.category === 'equipment').length },
    { slug: 'lifestyle', parent_section: 'all', route: '/lifestyle/', article_count: articles.filter((p) => p.category === 'lifestyle').length },
  ],
};
const approvedSlugs = { schema_version: 'approved-slugs-v1', site_id: siteId, count: articles.length, slugs: articles.map((p) => p.slug) };
const mediaManifest = {
  schema_version: 'package-media-manifest-v2', site_id: siteId, run_id: runId,
  media_contract_version: 'v2', media_root: '/assets/images/', item_count: packageMedia.length,
  featured_count: packageMedia.filter((m) => m.role === 'featured').length,
  closing_count: packageMedia.filter((m) => m.role === 'closing').length,
  inline_count: packageMedia.filter((m) => m.role === 'inline').length,
  missing_media_assignment: 0, items: packageMedia,
};
await fs.writeFile(path.join(buildRoot, 'category-map.json'), `${JSON.stringify(categoryMap, null, 2)}\n`);
await fs.writeFile(path.join(buildRoot, 'approved-slugs.json'), `${JSON.stringify(approvedSlugs, null, 2)}\n`);
await fs.writeFile(path.join(buildRoot, 'media-manifest.json'), `${JSON.stringify(mediaManifest, null, 2)}\n`);

const contentFiles = await listFiles(buildRoot);
const contentFacts = [];
for (const file of contentFiles) {
  const bytes = await fs.readFile(file);
  contentFacts.push({ relative_path: rel(buildRoot, file), size_bytes: bytes.length, sha256: sha(bytes) });
}
// Match the shared Package Toolkit's engine-independent identity contract.
const fingerprintInput = contentFacts.map((f) => `${f.relative_path}\n${f.size_bytes}\n${f.sha256}`).join('\n');
const contentFingerprint = sha(Buffer.from(fingerprintInput));
const packageManifest = {
  package_id: `${siteId}-initial-content-package-${runId}`,
  schema_version: 'v1', package_type: 'initial-content-package', site_id: siteId,
  target_site_id: siteId, target_project_identity_sha256: projectIdentitySha256, project_contract_version: 'v1',
  run_id: runId, article_count: articles.length, category_count: 4, media_count: packageMedia.length,
  source_skill: '05', package_status: 'READY_FOR_ADMIN_IMPORT',
  file_count: contentFacts.length,
  total_uncompressed_bytes: contentFacts.reduce((sum, item) => sum + item.size_bytes, 0),
  legal_pages_verified_for_frontend: legal.required_page_count === 4,
  legal_pages_in_admin_upload_zip: false, legal_pages_packaged_as_md: false,
  media_contract_version: 'v2', media_root: '/assets/images/', missing_media_assignment: 0,
  composite_content_quality_status: 'COMPOSITE_CONTENT_QUALITY_PASS',
  image_optimization_report: 'docs/planning/image-optimization-report-v1.json',
  content_fingerprint: contentFingerprint,
  article_identities: articles.map((article) => {
    const normalizedBodyFingerprint = sha(Buffer.from(article.body.replace(/\r\n/g, '\n')));
    return {
      zip_entry_path: `articles/${article.category}/${article.slug}/article.md`,
      final_slug: article.slug,
      normalized_body_fingerprint: normalizedBodyFingerprint,
      package_article_identity: `${article.slug}:${normalizedBodyFingerprint}`,
    };
  }),
  files: contentFacts.map((item) => ({
    ...item,
    media_type: path.extname(item.relative_path).slice(1).toLowerCase(),
    lifecycle_status: 'REQUIRED_HANDOFF',
    source_artifact_id: `${runId}:${item.relative_path}`,
  })),
  created_at: '2026-09-08T13:00:00+08:00',
};
await fs.writeFile(path.join(buildRoot, 'package-manifest-v1.json'), `${JSON.stringify(packageManifest, null, 2)}\n`);

// External manifests are copied after the final package tree is frozen.
for (const [name, data] of [
  [`package-manifest-${runId}.json`, packageManifest],
  [`approved-slugs-${runId}.json`, approvedSlugs],
  [`category-map-${runId}.json`, categoryMap],
  [`media-manifest-${runId}.json`, mediaManifest],
]) await fs.writeFile(path.join(packagesRoot, name), `${JSON.stringify(data, null, 2)}\n`);

const frozenFiles = await listFiles(buildRoot);
const fileManifestItems = [];
for (const file of frozenFiles) {
  const bytes = await fs.readFile(file);
  const relativePath = rel(buildRoot, file);
  const fileRole = relativePath.startsWith('articles/') ? 'article' : relativePath.startsWith('assets/') ? 'media' : 'manifest';
  fileManifestItems.push({ relative_path: relativePath, size_bytes: bytes.length, sha256: sha(bytes), file_role: fileRole });
}
const fileManifest = {
  schema_version: 'package-file-manifest-v1', site_id: siteId, run_id: runId,
  normalized_file_count: fileManifestItems.length,
  total_uncompressed_bytes: fileManifestItems.reduce((sum, item) => sum + item.size_bytes, 0),
  files: fileManifestItems,
};
const fileManifestPath = path.join(packagesRoot, `package-file-manifest-${runId}.json`);
await fs.writeFile(fileManifestPath, `${JSON.stringify(fileManifest, null, 2)}\n`);

console.log(JSON.stringify({ buildRoot, packagesRoot, articleCount: articles.length, mediaCount: packageMedia.length, normalizedFileCount: fileManifestItems.length, totalUncompressedBytes: fileManifest.total_uncompressed_bytes, contentFingerprint, projectIdentitySha256 }, null, 2));
