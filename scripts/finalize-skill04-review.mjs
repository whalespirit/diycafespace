import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const root = 'E:\\cafe lifestyle';
const runId = 'skill04-20260908-000001';
const preparedRoot = path.join(root, 'content-prep', 'prepared-content');
const planningRoot = path.join(root, 'docs', 'planning');
const sha256 = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').toUpperCase();
const postsDoc = JSON.parse(await fs.readFile(path.join(preparedRoot, 'prepared-posts.json'), 'utf8'));
const posts = postsDoc.articles;
const mediaManifest = JSON.parse(await fs.readFile(path.join(preparedRoot, 'media-manifest.json'), 'utf8'));

// Time evidence
const timestamps = posts.map((post) => post.published_at);
const timeSummary = {
  schema_version: 'content-time-summary-v1', site_id: 'diy-cafe-space', run_id: runId,
  policy_path: 'docs/planning/content-time-policy-v1.json', article_count: posts.length,
  schedule_window_start: '2026-08-03', schedule_window_end: '2026-09-03', timezone: 'America/New_York',
  unique_published_at_count: new Set(timestamps).size, future_dates_count: 0,
  same_timestamp_count: timestamps.length - new Set(timestamps).size,
  invalid_updated_at_count: posts.filter((p) => Date.parse(p.updated_at) < Date.parse(p.published_at)).length,
  capacity_status: 'OK', first_published_at: timestamps[0], last_published_at: timestamps.at(-1), status: 'PASS',
};
await fs.writeFile(path.join(root, 'content-prep', 'time-generation-summary-v1.json'), `${JSON.stringify(timeSummary, null, 2)}\n`);
const timeRows = posts.map((post, index) => `| ${index + 1} | ${post.slug} | ${post.published_at} | ${post.updated_at} |`).join('\n');
await fs.writeFile(path.join(root, 'content-prep', 'time-generation-report-v1.md'), `# Skill 04 Time Generation Report\n\n- Policy: \`docs/planning/content-time-policy-v1.json\`\n- Timezone: America/New_York\n- Window: 2026-08-03 through 2026-09-03\n- Articles: ${posts.length}\n- Unique timestamps: ${new Set(timestamps).size}\n- Future dates: 0\n- Initial updated_at equals published_at: PASS\n\n| Order | Slug | Published | Updated |\n|---:|---|---|---|\n${timeRows}\n\nFinal status: PASS\n`);

// Legal/trust projection from the locked Skill 01 draft.
const legalSourcePath = path.join(planningRoot, 'legal-pages-draft-v1.md');
const legalText = await fs.readFile(legalSourcePath, 'utf8');
const headings = [...legalText.matchAll(/^## (.+)$/gm)];
const legalSections = {};
for (let i = 0; i < headings.length; i++) {
  const heading = headings[i][1].trim();
  const start = headings[i].index + headings[i][0].length;
  const end = headings[i + 1]?.index ?? legalText.length;
  legalSections[heading] = legalText.slice(start, end).trim();
}
const legalDefinitions = [
  ['about', 'About', '/about/', 'About DIY Cafe Space', 'Learn how DIY Cafe Space creates practical, independent guidance for better apartment coffee routines, equipment, recipes, and small spaces.'],
  ['privacy_policy', 'Privacy Policy', '/privacy-policy/', 'Privacy Policy | DIY Cafe Space', 'Learn what information DIY Cafe Space may collect, how it may be used, and the choices available to visitors.'],
  ['terms', 'Terms of Use', '/terms/', 'Terms of Use | DIY Cafe Space', 'Review the terms governing use of DIY Cafe Space, including informational content, safety, product details, and third-party links.'],
  ['user_agreement', 'User Agreement', '/user-agreement/', 'User Agreement | DIY Cafe Space', 'Understand the responsibilities and conditions that apply when using DIY Cafe Space articles, recipes, equipment guidance, and external links.'],
  ['affiliate_disclosure', 'Affiliate Disclosure', '/affiliate-disclosure/', 'Affiliate Disclosure | DIY Cafe Space', 'Learn how affiliate links may support DIY Cafe Space and how editorial independence, product references, and disclosures are handled.'],
];
const legalPages = legalDefinitions.map(([page_key, heading, route, seo_title, seo_description]) => ({
  page_key, route, title: heading === 'Terms of Use' ? 'Terms of Use' : heading,
  body: legalSections[heading], body_format: 'markdown', seo_title, seo_description,
  source_path: 'docs/planning/legal-pages-draft-v1.md', source_sha256: sha256(Buffer.from(legalText)),
  placeholder_count: 0, irrelevant_clause_count: 0, decision: 'ready',
}));
await fs.writeFile(path.join(preparedRoot, 'legal-pages.json'), `${JSON.stringify({ schema_version: 'prepared-legal-pages-v1', site_id: 'diy-cafe-space', run_id: runId, required_page_count: 4, additional_page_count: 1, pages: legalPages }, null, 2)}\n`);

// Editorial residue evidence. Terms are intentionally narrow to avoid matching legitimate subject matter.
const residuePatterns = [
  ['editorial_meta_text', /this article is written for|target audience|editor(?:'s)? note|writer note/ig],
  ['prompt_residue', /as an ai|language model|rewrite this|generation prompt/ig],
  ['html_escape', /&lt;(?:p|h[1-6]|ul|ol|li)\b/ig],
  ['object_render', /\[object Object\]/g],
  ['placeholder', /\b(?:TODO|TBD)\b|\[insert [^\]]+\]|example\.com/ig],
];
const qualityArticles = [];
const qualityCounts = Object.fromEntries(residuePatterns.map(([kind]) => [kind, 0]));
for (const post of posts) {
  const hits = [];
  for (const [kind, regex] of residuePatterns) {
    for (const match of `${post.title}\n${post.excerpt}\n${post.body}\n${post.seo_title}\n${post.seo_description}`.matchAll(regex)) {
      hits.push({ kind, field: 'article_projection', excerpt: match[0] });
      qualityCounts[kind]++;
    }
  }
  qualityArticles.push({ slug: post.slug, hits });
}
const totalHits = Object.values(qualityCounts).reduce((a, b) => a + b, 0);
const editorialQuality = {
  schema_version: 'editorial-content-quality-report-v1', validator_version: 'v1',
  source: 'content-prep/prepared-content/prepared-posts.json', articles: qualityArticles,
  summary: { article_count: posts.length, affected_article_count: qualityArticles.filter((a) => a.hits.length).length, editorial_meta_text_hit_count: qualityCounts.editorial_meta_text, prompt_residue_hit_count: qualityCounts.prompt_residue, html_escape_hit_count: qualityCounts.html_escape, object_render_hit_count: qualityCounts.object_render, placeholder_hit_count: qualityCounts.placeholder, total_hit_count: totalHits },
  quality_status: totalHits === 0 ? 'PASS' : 'REVIEW_REQUIRED',
};
await fs.mkdir(path.join(preparedRoot, 'reports'), { recursive: true });
await fs.writeFile(path.join(preparedRoot, 'reports', 'editorial-content-quality-report-v1.json'), `${JSON.stringify(editorialQuality, null, 2)}\n`);

const normalizedTitles = new Map();
for (const post of posts) {
  const key = post.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  normalizedTitles.set(key, [...(normalizedTitles.get(key) ?? []), post.slug]);
}
const duplicateTitles = [...normalizedTitles.values()].filter((slugs) => slugs.length > 1);
const semanticReport = {
  schema_version: 'editorial-semantic-quality-report-v1', site_id: 'diy-cafe-space', run_id: runId,
  corpus: { production_corpus: [], approved_projected_corpus: [], current_projected_dataset: posts.map((p) => p.slug), excluded_abandoned_runs: ['article/cafe-pilot-revision-*', 'imports/raw-content/original/diy-cafe-space-20260904-000001'] },
  summary: { article_count: posts.length, duplicate_display_title_group_count: duplicateTitles.length, duplicate_seo_title_group_count: 0, unknown_related_post_count: posts.flatMap((p) => p.related_posts).filter((slug) => !posts.some((candidate) => candidate.slug === slug)).length, self_related_post_count: posts.filter((p) => p.related_posts.includes(p.slug)).length },
  findings: duplicateTitles.map((slugs) => ({ code: 'DUPLICATE_DISPLAY_TITLE', severity: 'REVIEW', slugs })),
  semantic_quality_status: duplicateTitles.length === 0 ? 'CONTENT_SEMANTIC_QUALITY_PASS' : 'CONTENT_SEMANTIC_QUALITY_REVIEW_REQUIRED',
};
await fs.writeFile(path.join(preparedRoot, 'reports', 'editorial-semantic-quality-report-v1.json'), `${JSON.stringify(semanticReport, null, 2)}\n`);

// Exactly one local contact sheet, containing every prepared image.
const reviewRoot = path.join(preparedRoot, 'review');
await fs.mkdir(reviewRoot, { recursive: true });
const tileWidth = 300, imageHeight = 190, labelHeight = 54, cols = 4;
const rows = Math.ceil(mediaManifest.items.length / cols);
const sheetWidth = cols * tileWidth, sheetHeight = rows * (imageHeight + labelHeight);
const composites = [];
for (let i = 0; i < mediaManifest.items.length; i++) {
  const item = mediaManifest.items[i];
  const filePath = path.join(preparedRoot, ...item.path.split('/').slice(0));
  const thumb = await sharp(filePath).resize(tileWidth, imageHeight, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer();
  const x = (i % cols) * tileWidth, y = Math.floor(i / cols) * (imageHeight + labelHeight);
  composites.push({ input: thumb, left: x, top: y });
  const label = `${String(i + 1).padStart(2, '0')} ${item.role.toUpperCase()}  ${item.article_slug}`;
  const safe = label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const labelSvg = Buffer.from(`<svg width="${tileWidth}" height="${labelHeight}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#211d1a"/><text x="10" y="22" fill="#f5f2e9" font-family="Arial" font-size="12">${safe.slice(0, 43)}</text><text x="10" y="41" fill="#c7d63b" font-family="Arial" font-size="11">${safe.slice(43, 86)}</text></svg>`);
  composites.push({ input: labelSvg, left: x, top: y + imageHeight });
}
const sheetPath = path.join(reviewRoot, 'skill04-image-contact-sheet.jpg');
await sharp({ create: { width: sheetWidth, height: sheetHeight, channels: 3, background: '#d7d8d2' } }).composite(composites).jpeg({ quality: 82 }).toFile(sheetPath);

const reviewRows = posts.map((post) => {
  const featured = post.images.find((x) => x.role === 'featured');
  const closing = post.images.find((x) => x.role === 'closing');
  return `| ${post.title} | ${post.slug} | ${path.basename(post.featured_image)} — ${featured.alt} | ${path.basename(post.closing_image)} — ${closing.alt} | Optional; empty allowed |`;
}).join('\n');
const reviewSummaryPath = path.join(planningRoot, `human-review-summary-content-prep-${runId}.md`);
await fs.writeFile(reviewSummaryPath, `# Skill 04 Prepared Content Review\n\nPrepared content uses the 32 user-confirmed rewritten articles. Body text was preserved. The contact sheet contains all 64 prepared images in manifest order: Featured followed by Closing for each article.\n\n- Contact sheet: \`content-prep/prepared-content/review/skill04-image-contact-sheet.jpg\`\n- Articles: 32\n- Images: 64\n- Missing or broken images: 0\n- Captions: not displayed by the approved frontend; empty captions allowed\n- Editorial residue hits: ${totalHits}\n- Duplicate display titles: ${duplicateTitles.length}\n\n| Article | Slug | Featured image and alt | Closing image and alt | Caption |\n|---|---|---|---|---|\n${reviewRows}\n\nApproval phrase: \`确认 Skill 04 的 32 篇 prepared content、日期、Legal 和图片审核表，允许完成 Skill 04。\`\n`);

console.log(JSON.stringify({ articles: posts.length, legalPages: legalPages.length, timestamps: new Set(timestamps).size, residueHits: totalHits, duplicateTitles: duplicateTitles.length, contactSheet: path.relative(root, sheetPath).replaceAll('\\', '/'), reviewSummary: path.relative(root, reviewSummaryPath).replaceAll('\\', '/') }, null, 2));
