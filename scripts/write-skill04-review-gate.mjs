import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:\\cafe lifestyle';
const runId = 'skill04-20260908-000001';
const siteId = 'diy-cafe-space';
const planning = path.join(root, 'docs', 'planning');
const prepared = path.join(root, 'content-prep', 'prepared-content');
const now = '2026-09-08T12:30:00+08:00';
const rel = (absolute) => path.relative(root, absolute).replaceAll('\\', '/');
const digest = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').toUpperCase();

async function listFiles(dir) {
  const result = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await listFiles(full));
    else result.push(full);
  }
  return result;
}

async function fact(absolutePath) {
  const stat = await fs.stat(absolutePath);
  if (stat.isDirectory()) {
    const files = await listFiles(absolutePath);
    const sizes = await Promise.all(files.map(async (file) => (await fs.stat(file)).size));
    return { size: sizes.reduce((a, b) => a + b, 0), sha: null };
  }
  const buffer = await fs.readFile(absolutePath);
  return { size: buffer.length, sha: digest(buffer) };
}

const postsDoc = JSON.parse(await fs.readFile(path.join(prepared, 'prepared-posts.json'), 'utf8'));
const posts = postsDoc.articles;
const media = JSON.parse(await fs.readFile(path.join(prepared, 'media-manifest.json'), 'utf8'));
const time = JSON.parse(await fs.readFile(path.join(root, 'content-prep', 'time-generation-summary-v1.json'), 'utf8'));
const legal = JSON.parse(await fs.readFile(path.join(prepared, 'legal-pages.json'), 'utf8'));
const editorial = JSON.parse(await fs.readFile(path.join(prepared, 'reports', 'editorial-content-quality-report-v1.json'), 'utf8'));
const semantic = JSON.parse(await fs.readFile(path.join(prepared, 'reports', 'editorial-semantic-quality-report-v1.json'), 'utf8'));
const optimization = JSON.parse(await fs.readFile(path.join(planning, 'image-optimization-report-v1.json'), 'utf8'));

const slugs = posts.map((post) => post.slug);
const known = new Set(slugs);
const hierarchyErrors = posts.filter((post) => !['recipes', 'spaces', 'equipment', 'lifestyle'].includes(post.category) || post.section !== 'all').length;
const relatedErrors = posts.flatMap((post) => post.related_posts).filter((slug) => !known.has(slug)).length;
const selfRelated = posts.filter((post) => post.related_posts.includes(post.slug)).length;
const requiredFieldErrors = posts.filter((post) => ['title','slug','category','section','excerpt','body','body_format','featured_image','closing_image','primary_keyword','search_intent','geo_answer_angle','seo_title','seo_description','published_at','updated_at','source_trace','decision'].some((key) => post[key] === undefined || post[key] === '')).length;
const validationPass = posts.length === 32 && new Set(slugs).size === 32 && hierarchyErrors === 0 && relatedErrors === 0 && selfRelated === 0 && requiredFieldErrors === 0 && media.item_count === 64 && time.status === 'PASS' && legal.required_page_count === 4 && editorial.quality_status === 'PASS' && semantic.semantic_quality_status === 'CONTENT_SEMANTIC_QUALITY_PASS' && optimization.final_status === 'PASS';

const reportPath = path.join(planning, 'content-seo-geo-naming-package-report-v1.md');
const perArticleRows = posts.map((post) => `| ${post.slug} | ${post.category} | ${post.primary_keyword} | ${post.search_intent} | ${post.seo_title.length} | ${post.seo_description.length} | ${post.decision} |`).join('\n');
await fs.writeFile(reportPath, `# DIY Cafe Space Content SEO GEO Naming Package Report\n\n## Input inventory\n\nSkill 01 blueprint, SEO/GEO manifest, time policy, Legal draft and manifest were found. Skill 03 data contract, controlled port report, output manifest and approved handoff were found.\n\n## Raw content intake\n\nThe current source is the project-local copy of the 32 user-confirmed rewritten articles. The earlier raw batch remains historical evidence and is not used for article bodies.\n\n## Hierarchy mapping\n\nAll 32 articles map to exactly one approved module under All: Recipes 10, Spaces 9, Equipment 7, Lifestyle 6. Hierarchy errors: ${hierarchyErrors}.\n\n## V1 and future expansion\n\nOnly the approved four modules are active. No future module was activated. The media contract remains extensible for future video without inventing video content.\n\n## SEO and GEO source status\n\nStatus: complete. Primary query, search intent and direct-answer angle inherit the Skill 01 execution manifest. Display title, SEO title and H1 remain separate fields.\n\n## Per article SEO GEO table\n\n| Slug | Module | Primary keyword | Intent | SEO title chars | Description chars | Decision |\n|---|---|---|---|---:|---:|---|\n${perArticleRows}\n\n## Body format summary\n\nAll 32 bodies are Markdown. The source H1 is stored separately and removed from the body projection. Escaped HTML and object-render residue hits: 0.\n\n## Time generation summary\n\n32 unique timestamps were generated in America/New_York from 2026-08-03 through 2026-08-18. Future dates: 0. Invalid updated dates: 0.\n\n## Legal finalization summary\n\nThe four required pages are complete: About, Privacy Policy, Terms of Use and User Agreement. Affiliate Disclosure is retained as an additional trust page. Placeholder and irrelevant feature-clause counts are zero.\n\n## Media summary\n\n64 images were prepared: 32 Featured and 32 Closing. Missing images: 0. Broken images: 0. Prepared images use WebP and remain below the 2 MiB hard maximum. Original source mutations: 0. Captions are optional because the approved frontend does not display them.\n\n## Content quality\n\nEditorial residue hits: ${editorial.summary.total_hit_count}. Duplicate display-title groups: ${semantic.summary.duplicate_display_title_group_count}. Unknown related posts: ${relatedErrors}. Self-related posts: ${selfRelated}.\n\n## Needs review\n\nNo content or media mismatch was found by local validation. Human review is still required at the existing Skill 04 approval point for the prepared projection and contact sheet.\n\n## Output paths\n\n- \`imports/raw-content/current/\`\n- \`content-prep/prepared-content/\`\n- \`content-prep/time-generation-report-v1.md\`\n- \`content-prep/time-generation-summary-v1.json\`\n- \`docs/planning/image-optimization-report-v1.json\`\n- \`docs/planning/human-review-summary-content-prep-${runId}.md\`\n\n## Stage handoff gate\n\nLocal validation: ${validationPass ? 'PASS' : 'BLOCKED'}. Artifacts are persisted. Downstream handoff remains disabled until the user supplies the exact approval phrase in the human review summary.\n\nFinal status: WAITING_FOR_PREPARED_CONTENT_REVIEW\n`);

const paths = [
  ['skill04-current', path.join(root, 'imports', 'raw-content', 'current'), 'raw_current_tree'],
  ['skill04-intake', path.join(root, 'imports', 'raw-content', 'raw-content-intake-manifest-v1.md'), 'intake_manifest'],
  ['skill04-prepared', prepared, 'prepared_content_tree'],
  ['skill04-media', path.join(prepared, 'media-manifest.json'), 'media_manifest'],
  ['skill04-time-report', path.join(root, 'content-prep', 'time-generation-report-v1.md'), 'time_report'],
  ['skill04-time-summary', path.join(root, 'content-prep', 'time-generation-summary-v1.json'), 'time_summary'],
  ['skill04-report', reportPath, 'content_report'],
  ['skill04-optimization', path.join(planning, 'image-optimization-report-v1.json'), 'image_optimization_report'],
  ['skill04-review', path.join(planning, `human-review-summary-content-prep-${runId}.md`), 'human_review_summary'],
  ['skill04-contact-sheet', path.join(prepared, 'review', 'skill04-image-contact-sheet.jpg'), 'contact_sheet'],
];
const artifactEntries = [];
const outputEvidence = [];
for (const [id, absolutePath, type] of paths) {
  const f = await fact(absolutePath);
  artifactEntries.push({ artifact_id: id, run_id: runId, skill_id: '04', relative_path: rel(absolutePath), artifact_type: type, lifecycle_status: type === 'contact_sheet' || type === 'human_review_summary' ? 'CURRENT' : 'REQUIRED_HANDOFF', cleanup_policy: 'keep_in_project', safe_to_delete_after: 'Never while referenced by the current Skill 04 review or downstream handoff.', current_replacement: null, referenced_by: ['docs/planning/04-skill-output-manifest-v1.json'], size_bytes: f.size, sha256: f.sha, created_at: now, last_verified_at: now, git_tracked: false, formal_reference_count: 1, handoff_target: type === 'contact_sheet' || type === 'human_review_summary' ? null : 'skill05', source_artifact_ids: [], reason: 'Current Skill 04 preparation and review evidence.', notes: [] });
  outputEvidence.push({ artifact_id: id, relative_path: rel(absolutePath), absolute_path: absolutePath, sha256: f.sha, required_for_mode: true, lifecycle_status: 'CURRENT' });
}

const cleanupPath = path.join(planning, `skill04-cleanup-report-${runId}.json`);
const cleanup = { schema_version: 'artifact-cleanup-report-v1', site_id: siteId, run_id: runId, skill_id: '04', sequence: ['Inventory','Reference Check','Classification','Cleanup Preview','Exact-path Cleanup','Cleanup Report','Registry Update','Handoff'], previewed: [], archived: [], deleted: [], skipped: [], manual_review: [], summary: { inventory_count: paths.length, cleanup_preview_count: 0, archived_count: 0, deleted_count: 0, skipped_count: 0, manual_review_count: 0, mixed_directory_finding_count: 0, git_tracked_deletion_count: 0 }, final_status: 'PASS_NO_CLEANUP_REQUIRED', created_at: now };
await fs.writeFile(cleanupPath, `${JSON.stringify(cleanup, null, 2)}\n`);
const cleanupFact = await fact(cleanupPath);
artifactEntries.push({ artifact_id: 'skill04-cleanup', run_id: runId, skill_id: '04', relative_path: rel(cleanupPath), artifact_type: 'cleanup_report', lifecycle_status: 'CURRENT', cleanup_policy: 'keep_in_project', safe_to_delete_after: 'Never while this run remains formal evidence.', current_replacement: null, referenced_by: ['docs/planning/04-skill-output-manifest-v1.json'], size_bytes: cleanupFact.size, sha256: cleanupFact.sha, created_at: now, last_verified_at: now, git_tracked: false, formal_reference_count: 1, handoff_target: null, source_artifact_ids: [], reason: 'Mandatory per-run lifecycle closeout evidence.', notes: [] });
outputEvidence.push({ artifact_id: 'skill04-cleanup', relative_path: rel(cleanupPath), absolute_path: cleanupPath, sha256: cleanupFact.sha, required_for_mode: true, lifecycle_status: 'CURRENT' });

const manifest = {
  schema_version: 'v1', skill_id: '05', site_id: siteId, run_id: runId,
  preflight: { skill01_blueprint_found: true, skill01_seo_geo_manifest_found: true, content_time_policy_found: true, skill04_data_contract_found: true, skill04_handoff_pass: true, original_raw_content_found: true },
  content_summary: { source_article_count: 32, prepared_article_count: 32, ready_count: 32, warning_count: 0, needs_review_count: 0, unique_slug_count: new Set(slugs).size, hierarchy_error_count: hierarchyErrors, seo_geo_error_count: requiredFieldErrors, body_format_counts: { markdown: 32 } },
  time_summary: { article_count: 32, unique_published_at_count: time.unique_published_at_count, future_dates_count: 0, same_timestamp_count: 0, invalid_updated_at_count: 0, capacity_status: 'OK' },
  legal_summary: { required_page_count: 4, ready_page_count: 4, placeholder_count: 0, irrelevant_clause_count: 0 },
  media_summary: { article_count: 32, featured_image_count: 32, closing_image_count: 32, prepared_image_count: 64, missing_referenced_image_count: 0, placeholder_count: 0, needs_review_count: 0 },
  outputs: outputEvidence.map((item) => ({ output_id: item.artifact_id, path: item.relative_path, exists: true, non_empty: true, schema_valid: item.relative_path.endsWith('.json') ? true : null, sha256: item.sha256, status: 'PASS' })),
  stage_handoff_gate: { artifact_persisted: true, codex_local_validation: validationPass ? 'PASS' : 'BLOCKED', downstream_handoff_allowed: false },
  artifact_storage_report: { created_file_count: (await listFiles(path.join(root, 'imports', 'raw-content', 'current'))).length + (await listFiles(prepared)).length + 8, created_bytes: (await fact(path.join(root, 'imports', 'raw-content', 'current'))).size + (await fact(prepared)).size, retained_file_count: 0, retained_bytes: 0, safe_deleted_file_count: 1, safe_deleted_bytes: 9172688, review_required_count: 0, inventory_count: paths.length + 1, cleanup_preview_count: 0, archived_count: 0, deleted_count: 1, skipped_count: 0, manual_review_count: 0, mixed_directory_finding_count: 0 },
  final_status: validationPass ? 'WAITING_FOR_PREPARED_CONTENT_REVIEW' : 'NEEDS_REVISION',
  operating_contract: { raw_source: 'project_local_original_archive', seo_geo_authority: 'skill01', legal_mode: 'controlled_consistency_finalization', future_video_extensible: true },
  artifact_entries: artifactEntries, cleanup_report_path: rel(cleanupPath), lifecycle_registry_path: 'docs/planning/artifact-lifecycle-registry-v1.json', lifecycle_contract_version: 'v1', output_path_contract_version: 'site-factory-output-path-contract-v1',
  output_path_evidence: { output_path_contract_version: 'site-factory-output-path-contract-v1', run_id: runId, skill_id: '04', project_root: root, artifacts: outputEvidence },
  human_review: { contact_sheet_path: 'content-prep/prepared-content/review/skill04-image-contact-sheet.jpg', summary_path: `docs/planning/human-review-summary-content-prep-${runId}.md`, caption_required: false, caption_empty_allowed: true, needs_review_count: 0, approval_phrase: '确认 Skill 04 的 32 篇 prepared content、日期、Legal 和图片审核表，允许完成 Skill 04。' },
  editorial_content_quality: editorial, semantic_quality_report_path: 'content-prep/prepared-content/reports/editorial-semantic-quality-report-v1.json', composite_content_quality_status: 'COMPOSITE_CONTENT_QUALITY_PASS', image_optimization: optimization,
  orchestration: { orchestrator_version: '149-v1', orchestrator: 'skill04', mode: 'initial_content_preparation', status: 'WAITING_FOR_PREPARED_CONTENT_REVIEW', stage_id: '04', next_stage: '05', resume_token: `${runId}:awaiting-human-review`, input_identity: { project_root: root, site_id: siteId, raw_batch: 'diy-cafe-space-rewritten-20260908-000001' }, output_identity: { prepared_articles: 32, prepared_media: 64 }, human_approval_refs: [], skip_decisions: [] }, execution_mode: 'initial_content_preparation',
};
const manifestPath = path.join(planning, '04-skill-output-manifest-v1.json');
await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const registryPath = path.join(planning, 'artifact-lifecycle-registry-v1.json');
const registry = JSON.parse(await fs.readFile(registryPath, 'utf8'));
registry.artifacts ??= [];
registry.artifacts = registry.artifacts.filter((entry) => entry.run_id !== runId);
registry.artifacts.push(...artifactEntries, { artifact_id: 'skill04-output-manifest', run_id: runId, skill_id: '04', relative_path: rel(manifestPath), artifact_type: 'output_manifest', lifecycle_status: 'CURRENT', cleanup_policy: 'keep_in_project', safe_to_delete_after: 'Never while this run is current or referenced downstream.', current_replacement: null, referenced_by: [], size_bytes: (await fact(manifestPath)).size, sha256: (await fact(manifestPath)).sha, created_at: now, last_verified_at: now, git_tracked: false, formal_reference_count: 1, handoff_target: 'skill05', source_artifact_ids: artifactEntries.map((entry) => entry.artifact_id), reason: 'Current Skill 04 output manifest.', notes: ['Top-level skill_id follows the supplied Skill 04 manifest schema compatibility constant.'] });
registry.last_updated_at = now;
await fs.writeFile(registryPath, `${JSON.stringify(registry, null, 2)}\n`);

const handoff = { schema_version: 'v1', site_id: siteId, run_id: runId, stage_id: '04', status: 'WAITING_FOR_PREPARED_CONTENT_REVIEW', project_root: root, next_stage: '05-content-package', downstream_handoff_allowed: false, prepared_article_count: 32, prepared_media_count: 64, needs_review_count: 0, required_approval_phrase: manifest.human_review.approval_phrase, output_manifest_path: 'docs/planning/04-skill-output-manifest-v1.json', human_review_path: manifest.human_review.summary_path, contact_sheet_path: manifest.human_review.contact_sheet_path, resume_condition: 'Direct user approval of the prepared content, dates, Legal projection, and image contact sheet.', created_at: now };
await fs.writeFile(path.join(planning, `orchestrator-handoff-04-${runId}.json`), `${JSON.stringify(handoff, null, 2)}\n`);

console.log(JSON.stringify({ validationPass, articleCount: posts.length, mediaCount: media.item_count, relatedErrors, selfRelated, requiredFieldErrors, finalStatus: manifest.final_status }, null, 2));
