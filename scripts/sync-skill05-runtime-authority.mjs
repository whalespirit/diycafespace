import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { auditRuntimeInputs } from './audit-runtime-inputs.mjs';

const root = 'E:\\cafe lifestyle';
const preparedPath = path.join(root, 'content-prep', 'prepared-content', 'prepared-posts.json');
const sourceMapPath = path.join(root, 'docs', 'planning', 'source-to-final-slug-map-skill03-20260904-000001.json');
const runtimePath = path.join(root, 'docs', 'planning', 'runtime-input-manifest-v1.json');
const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').toUpperCase();
async function filesWithin(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesWithin(target));
    else if (entry.isFile() && !entry.name.startsWith('.')) files.push(target);
  }
  return files;
}
const prepared = JSON.parse(await fs.readFile(preparedPath, 'utf8'));
const sourceMap = JSON.parse(await fs.readFile(sourceMapPath, 'utf8'));

for (const post of prepared.articles) {
  const articlePath = path.join(root, 'src', 'content', 'articles', `${post.slug}.md`);
  const articleText = await fs.readFile(articlePath, 'utf8');
  const normalized = articleText
    .replace(`"featuredImage": "/${post.featured_image}"`, `"featuredImage": "${post.featured_image}"`)
    .replace(`"closingImage": "/${post.closing_image}"`, `"closingImage": "${post.closing_image}"`);
  await fs.writeFile(articlePath, normalized);
}

sourceMap.production_content_projection.source_root = 'article';
sourceMap.production_content_projection.source_policy = 'Finalized module trees under article/Recipes, article/Spaces, article/Equipment, and article/Lifestyle are the authoritative rewritten article and image sources. Skill 05 packages the exact approved Skill 04 projection and optimized prepared media.';
sourceMap.production_content_projection.publication_date_source = 'content-prep/time-generation-summary-v1.json';
sourceMap.production_content_projection.articles = [];

for (const post of prepared.articles) {
  const currentPath = post.source_trace.current_article_path;
  const parts = currentPath.replaceAll('\\', '/').split('/');
  const sourceFolder = parts.at(-2);
  const moduleFolder = parts.at(-3);
  const sourceDir = `article/${moduleFolder}/${sourceFolder}`;
  const finalArticle = `src/content/articles/${post.slug}.md`;
  const finalHero = `public/${post.featured_image}`;
  const finalProcess = `public/${post.closing_image}`;
  const sourceArticle = `${sourceDir}/article.md`;
  const sourceHero = `${sourceDir}/images/hero.png`;
  const sourceProcess = `${sourceDir}/images/process.png`;
  const read = (relative) => fs.readFile(path.join(root, ...relative.split('/')));
  sourceMap.production_content_projection.articles.push({
    slug: post.slug, module: post.category,
    manifest_order: JSON.parse(await fs.readFile(path.join(root, 'docs', 'site-blueprint', 'seo-geo-execution-manifest-v1.json'), 'utf8')).assignments.find((a) => a.slug === post.slug).order,
    published_at: post.published_at, updated_at: post.updated_at,
    source_article: sourceArticle, source_article_sha256: sha(await read(sourceArticle)),
    final_article: finalArticle, final_article_sha256: sha(await read(finalArticle)),
    source_hero: sourceHero, source_hero_sha256: sha(await read(sourceHero)),
    final_hero: finalHero, final_hero_sha256: sha(await read(finalHero)),
    source_process: sourceProcess, source_process_sha256: sha(await read(sourceProcess)),
    final_process: finalProcess, final_process_sha256: sha(await read(finalProcess)),
    media_transformation: 'Prepared-copy PNG to WebP optimization; source archive preserved.',
  });
}
await fs.writeFile(sourceMapPath, `${JSON.stringify(sourceMap, null, 2)}\n`);

const runtime = JSON.parse(await fs.readFile(runtimePath, 'utf8'));
const articleInputs = prepared.articles.map((post) => `src/content/articles/${post.slug}.md`).sort();
const imageInputs = prepared.articles.flatMap((post) => [`public/${post.featured_image}`, `public/${post.closing_image}`]).sort();
runtime.runtime_inputs.content = [
  ...articleInputs,
  'src/data/pages.ts',
  'src/data/legal/affiliate-disclosure.md',
  'src/data/legal/privacy-policy.md',
  'src/data/legal/terms.md',
  'src/data/legal/user-agreement.md',
];
runtime.runtime_inputs.public_assets = (await filesWithin(path.join(root, 'public')))
  .map((file) => path.relative(root, file).replaceAll('\\', '/'))
  .sort();
runtime.status = 'PENDING_FRESH_AUDIT';
runtime.validation = { generated_by: 'scripts/audit-runtime-inputs.mjs', blocking_findings: null, note: 'Runtime inputs expanded by Skill 05; fresh audit required.' };
await fs.writeFile(runtimePath, `${JSON.stringify(runtime, null, 2)}\n`);

const audit = await auditRuntimeInputs(root, runtimePath);
const findingsFor = (code) => audit.findings.filter((finding) => finding.code === code).map((finding) => finding.input);
runtime.status = audit.blocking_findings === 0 ? 'PASS' : 'FAIL';
runtime.validation = {
  generated_by: 'scripts/audit-runtime-inputs.mjs',
  blocking_findings: audit.blocking_findings,
  source_reads: audit.sourceReads.length,
  rendered_resource_audit: audit.renderedResourceAudit,
  missing_files: findingsFor('missing-file'),
  case_mismatches: findingsFor('case-mismatch'),
  absolute_local_paths: findingsFor('absolute-local-path'),
  forbidden_location_references: findingsFor('forbidden-location'),
  unresolved_dynamic_paths: findingsFor('unresolved-dynamic-path'),
  remote_runtime_assets: findingsFor('remote-runtime-asset'),
  rejected_source_signatures: findingsFor('rejected-source-signature'),
  note: audit.blocking_findings === 0
    ? 'Fresh runtime-input audit passed after Skill 05 expanded the formal article and media set.'
    : 'Fresh runtime-input audit found blocking findings.',
};
await fs.writeFile(runtimePath, `${JSON.stringify(runtime, null, 2)}\n`);

console.log(JSON.stringify({ sourceMappings: sourceMap.production_content_projection.articles.length, runtimeArticleInputs: articleInputs.length, runtimeImageInputs: imageInputs.length, publicAssetInputs: runtime.runtime_inputs.public_assets.length, runtimeAuditBlockingFindings: audit.blocking_findings }, null, 2));
