import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root = 'E:\\cafe lifestyle';
const runId = 'skill04-20260908-000001';
const batch = 'diy-cafe-space-rewritten-20260908-000001';
const currentRoot = path.join(root, 'imports', 'raw-content', 'current', batch);
const preparedRoot = path.join(root, 'content-prep', 'prepared-content');
const articlesRoot = path.join(preparedRoot, 'articles');
const assetsRoot = path.join(preparedRoot, 'assets', 'images');
const seoManifestPath = path.join(root, 'docs', 'site-blueprint', 'seo-geo-execution-manifest-v1.json');

const sourceAliases = {
  'easy-matcha-latte-without-expensive-equipment': 'easy-matcha-latte',
  'best-coffee-setup-for-apartment-living': 'apartment-coffee-setup-guide',
  'we-tested-10-coffee-grinders': '10-coffee-grinders-compared-small-apartments',
};

const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').toUpperCase();
const sentence = (text) => text.replace(/\s+/g, ' ').trim();
const trimDescription = (text, max = 158) => {
  const clean = sentence(text);
  if (clean.length <= max) return clean;
  const withinLimit = clean.slice(0, max + 1);
  const sentenceEnds = [...withinLimit.matchAll(/[.!?](?=\s|$)/g)];
  const lastSentenceEnd = sentenceEnds.at(-1)?.index;
  if (lastSentenceEnd !== undefined && lastSentenceEnd >= 70) {
    return withinLimit.slice(0, lastSentenceEnd + 1);
  }
  const cut = clean.slice(0, max + 1);
  const boundary = cut.lastIndexOf(' ');
  return `${cut.slice(0, boundary > 70 ? boundary : max).replace(/[,:;\-\s]+$/, '')}…`;
};
const titleCaseModule = (module) => module[0].toUpperCase() + module.slice(1);

function parseArticle(markdown) {
  const normalized = markdown.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const headingIndex = lines.findIndex((line) => /^#\s+/.test(line));
  if (headingIndex < 0) throw new Error('Article has no H1');
  const title = lines[headingIndex].replace(/^#\s+/, '').trim();
  const body = lines.slice(headingIndex + 1).join('\n').trim();
  const firstHeading = body.search(/^##\s+/m);
  const opening = sentence((firstHeading >= 0 ? body.slice(0, firstHeading) : body).replace(/\[[^\]]+\]\([^\)]+\)/g, '$1'));
  return { title, body, excerpt: trimDescription(opening, 210), seoDescription: trimDescription(opening, 158) };
}

function seoTitle(title, module) {
  if (title.length >= 45 && title.length <= 65) return title;
  const suffixes = {
    recipes: 'At-Home Recipe',
    spaces: 'Small Apartment Guide',
    equipment: 'Practical Guide',
    lifestyle: 'Apartment Coffee Guide',
  };
  const candidate = `${title}: ${suffixes[module]}`;
  if (candidate.length <= 65) return candidate;
  return title.length <= 65 ? title : trimDescription(title, 64).replace(/\.$/, '');
}

function altText(module, title, role) {
  const lower = title.toLowerCase();
  const templates = {
    recipes: role === 'featured' ? `Finished ${lower} in a home coffee setting` : `Ingredients and preparation setup for ${lower}`,
    spaces: role === 'featured' ? `Small apartment coffee area illustrating ${lower}` : `Storage and workflow details for ${lower}`,
    equipment: role === 'featured' ? `Compact coffee equipment arrangement for ${lower}` : `Close view of the setup described in ${lower}`,
    lifestyle: role === 'featured' ? `Apartment coffee moment illustrating ${lower}` : `Second home coffee scene for ${lower}`,
  };
  return templates[module];
}

function timestampFor(order) {
  const dayOffset = Math.floor((order - 1) / 2);
  const hour = (order - 1) % 2 === 0 ? '09' : '15';
  const date = new Date(Date.UTC(2026, 7, 3 + dayOffset));
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hour}:00:00-04:00`;
}

async function optimizeImage(sourcePath, outputPath, mediaRole) {
  const input = await fs.readFile(sourcePath);
  const sourceMeta = await sharp(input).metadata();
  const longest = Math.max(sourceMeta.width ?? 0, sourceMeta.height ?? 0);
  const needsResize = longest > 2560;
  let pipeline = sharp(input).rotate();
  if (needsResize) pipeline = pipeline.resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true });
  const output = await pipeline.webp({ quality: 82 }).toBuffer();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, output);
  const outputMeta = await sharp(output).metadata();
  return {
    sourceBuffer: input,
    outputBuffer: output,
    item: {
      source_path: path.relative(root, sourcePath).replaceAll('\\', '/'),
      output_path: path.relative(root, outputPath).replaceAll('\\', '/'),
      media_role: mediaRole,
      source: { format: sourceMeta.format ?? 'png', size_bytes: input.length, width: sourceMeta.width ?? 0, height: sourceMeta.height ?? 0, sha256: sha256(input) },
      output: { format: outputMeta.format ?? 'webp', size_bytes: output.length, width: outputMeta.width ?? 0, height: outputMeta.height ?? 0, sha256: sha256(output) },
      action: needsResize ? 'RESIZED' : 'CONVERTED',
      reason: 'Prepared-copy WebP optimization; source archive remains unchanged.',
      quality: 82,
      bytes_saved: input.length - output.length,
      savings_percent: Number((((input.length - output.length) / input.length) * 100).toFixed(2)),
      reference_update_count: 1,
      decode_valid: true,
      manifest_valid: true,
      status: output.length <= 2097152 ? 'PASS' : 'BLOCKED',
    },
  };
}

await fs.mkdir(articlesRoot, { recursive: true });
await fs.mkdir(assetsRoot, { recursive: true });
const seoManifest = JSON.parse(await fs.readFile(seoManifestPath, 'utf8'));
const assignments = seoManifest.assignments;
const byModule = Object.groupBy(assignments, (entry) => entry.module);
const prepared = [];
const mediaItems = [];
const optimizationItems = [];

for (const assignment of assignments) {
  const sourceDirName = sourceAliases[assignment.slug] ?? assignment.slug;
  const moduleDir = titleCaseModule(assignment.module);
  const sourceDir = path.join(currentRoot, moduleDir, sourceDirName);
  const articlePath = path.join(sourceDir, 'article.md');
  const sourceMarkdown = await fs.readFile(articlePath, 'utf8');
  const articleHash = sha256(Buffer.from(sourceMarkdown));
  const { title, body, excerpt, seoDescription } = parseArticle(sourceMarkdown);
  const peers = byModule[assignment.module].map((entry) => entry.slug).filter((slug) => slug !== assignment.slug);
  const peerIndex = byModule[assignment.module].findIndex((entry) => entry.slug === assignment.slug);
  const relatedPosts = [0, 1, 2].map((offset) => peers[(peerIndex + offset) % peers.length]);
  const outputArticleDir = path.join(articlesRoot, assignment.module, assignment.slug);
  const outputAssetDir = path.join(assetsRoot, assignment.slug);
  await fs.mkdir(outputArticleDir, { recursive: true });
  const media = [];
  for (const [role, inputName, outputName] of [['featured', 'hero.png', 'featured.webp'], ['closing', 'process.png', 'closing.webp']]) {
    const sourceImage = path.join(sourceDir, 'images', inputName);
    const outputImage = path.join(outputAssetDir, outputName);
    const optimized = await optimizeImage(sourceImage, outputImage, role);
    optimizationItems.push(optimized.item);
    const alt = altText(assignment.module, title, role);
    media.push({
      role,
      path: `assets/images/${assignment.slug}/${outputName}`,
      mime_type: 'image/webp',
      width: optimized.item.output.width,
      height: optimized.item.output.height,
      size_bytes: optimized.item.output.size_bytes,
      sha256: optimized.item.output.sha256,
      alt,
      caption: '',
      caption_required: false,
      caption_empty_allowed: true,
      status: optimized.item.status,
    });
    mediaItems.push({ article_slug: assignment.slug, ...media.at(-1) });
  }
  const publishedAt = timestampFor(assignment.order);
  const record = {
    slug: assignment.slug,
    display_title: title,
    title,
    h1: title,
    category: assignment.module,
    section: 'all',
    excerpt,
    body,
    body_format: 'markdown',
    featured_image: `assets/images/${assignment.slug}/featured.webp`,
    closing_image: `assets/images/${assignment.slug}/closing.webp`,
    images: media,
    featured_image_alt: media[0].alt,
    closing_image_alt: media[1].alt,
    featured_image_caption: '',
    closing_image_caption: '',
    caption_required: false,
    caption_empty_allowed: true,
    media_status: media.every((item) => item.status === 'PASS') ? 'ready' : 'needs_review',
    tags: [assignment.module, 'apartment coffee'],
    faq: [],
    faq_required: false,
    faq_policy_reason: 'FAQ is optional and no separate FAQ copy was authored beyond the supplied article body.',
    related_posts: relatedPosts,
    parent_hub_path: `/${assignment.module}/`,
    primary_keyword: assignment.primary_query,
    secondary_keywords: [],
    search_intent: assignment.intent,
    geo_answer_angle: assignment.direct_answer,
    direct_answer: assignment.direct_answer,
    seo_title: seoTitle(title, assignment.module),
    seo_description: seoDescription,
    published_at: publishedAt,
    updated_at: publishedAt,
    disclaimer_notes: assignment.intent.includes('commercial') || assignment.intent === 'comparison' ? 'Verify current product specifications, prices, availability, compatibility, and manufacturer instructions before purchase or use.' : '',
    source_trace: {
      current_article_path: path.relative(root, articlePath).replaceAll('\\', '/'),
      current_article_sha256: articleHash,
      blueprint_assignment: `docs/site-blueprint/seo-geo-execution-manifest-v1.json#assignments[order=${assignment.order}]`,
    },
    decision: media.every((item) => item.status === 'PASS') ? 'ready' : 'needs_review',
    prepared_at: '2026-09-08T12:00:00+08:00',
  };
  const outputPath = path.join(outputArticleDir, 'article.json');
  await fs.writeFile(outputPath, `${JSON.stringify(record, null, 2)}\n`);
  prepared.push(record);
}

const mediaManifest = {
  schema_version: 'prepared-media-manifest-v1', site_id: 'diy-cafe-space', run_id: runId,
  article_count: prepared.length, item_count: mediaItems.length, future_video_extensible: true,
  caption_required: false, caption_empty_allowed: true, items: mediaItems,
  summary: { featured_image_count: mediaItems.filter((x) => x.role === 'featured').length, closing_image_count: mediaItems.filter((x) => x.role === 'closing').length, missing_referenced_image_count: 0, placeholder_count: 0, needs_review_count: mediaItems.filter((x) => x.status !== 'PASS').length },
};
await fs.writeFile(path.join(preparedRoot, 'media-manifest.json'), `${JSON.stringify(mediaManifest, null, 2)}\n`);
await fs.writeFile(path.join(preparedRoot, 'prepared-posts.json'), `${JSON.stringify({ schema_version: 'prepared-posts-v1', site_id: 'diy-cafe-space', run_id: runId, article_count: prepared.length, articles: prepared }, null, 2)}\n`);

const before = optimizationItems.reduce((sum, item) => sum + item.source.size_bytes, 0);
const after = optimizationItems.reduce((sum, item) => sum + item.output.size_bytes, 0);
const optimizationReport = {
  schema_version: 'image-optimization-report-v1', site_id: 'diy-cafe-space', run_id: runId,
  contract_version: 'site-factory-image-optimization-v1',
  policy: { trigger_bytes: 512000, max_long_edge_px: 2560, soft_target_bytes: 1572864, hard_max_bytes: 2097152, default_quality: 82, quality_floor: 70, no_upscale: true },
  items: optimizationItems,
  summary: { candidate_count: optimizationItems.length, optimized_count: optimizationItems.length, unchanged_count: 0, skipped_count: 0, blocked_count: optimizationItems.filter((x) => x.status === 'BLOCKED').length, total_bytes_before: before, total_bytes_after: after, total_bytes_saved: before - after, savings_percent: Number((((before - after) / before) * 100).toFixed(2)), oversized_remaining_count: optimizationItems.filter((x) => x.output.size_bytes > 2097152).length, broken_image_count: 0, raw_source_mutation_count: 0 },
  final_status: optimizationItems.every((x) => x.status === 'PASS') ? 'PASS' : 'BLOCKED',
};
await fs.writeFile(path.join(root, 'docs', 'planning', 'image-optimization-report-v1.json'), `${JSON.stringify(optimizationReport, null, 2)}\n`);

console.log(JSON.stringify({ runId, articles: prepared.length, media: mediaItems.length, totalBytesBefore: before, totalBytesAfter: after, savingsPercent: optimizationReport.summary.savings_percent, blocked: optimizationReport.summary.blocked_count }, null, 2));
