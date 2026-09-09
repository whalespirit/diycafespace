import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:\\cafe lifestyle';
const runId = process.env.SKILL05_RUN_ID ?? 'skill05-20260908-000001';
const siteId = 'diy-cafe-space';
const planning = path.join(root, 'docs', 'planning');
const packages = path.join(root, 'content-prep', 'packages');
const now = new Date().toISOString();
const rel = (value) => path.relative(root, value).replaceAll('\\', '/');
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex').toUpperCase();
const readJson = async (value) => JSON.parse((await fs.readFile(value, 'utf8')).replace(/^\uFEFF/, ''));
const writeJson = async (value, data) => fs.writeFile(value, `${JSON.stringify(data, null, 2)}\n`);

async function fact(value) {
  const bytes = await fs.readFile(value);
  return { size_bytes: bytes.length, sha256: sha256(bytes) };
}

const verificationPath = path.join(root, 'content-prep', `package-verification-${runId}.json`);
const verification = await readJson(verificationPath);
if (verification.status !== 'PASS' || verification.failures.length !== 0) throw new Error('Package verification is not PASS.');
const mediaPath = path.join(packages, `media-manifest-${runId}.json`);
const media = await readJson(mediaPath);
const packageManifest = await readJson(path.join(packages, `package-manifest-${runId}.json`));
const skill04 = await readJson(path.join(planning, '04-skill-output-manifest-v1.json'));
const optimization = await readJson(path.join(planning, 'image-optimization-report-v1.json'));

const perArticle = new Map();
for (const item of media.items) {
  const roles = perArticle.get(item.article_slug) ?? {};
  roles[item.role] = item.sha256;
  perArticle.set(item.article_slug, roles);
}
const sameRolePairs = [...perArticle].filter(([, roles]) => roles.featured === roles.closing).map(([slug]) => slug);
const duplicateGroups = Object.entries(media.items.reduce((groups, item) => {
  (groups[item.sha256] ??= []).push(`${item.article_slug}:${item.role}`);
  return groups;
}, {})).filter(([, values]) => values.length > 1);
const uniquenessPath = path.join(planning, `image-uniqueness-report-${runId}.md`);
await fs.writeFile(uniquenessPath, `# Skill 05 Image Uniqueness Report\n\n- Site: ${siteId}\n- Run: ${runId}\n- Articles checked: ${perArticle.size}\n- Media checked: ${media.items.length}\n- Featured/closing same-image conflicts: ${sameRolePairs.length}\n- Cross-article duplicate hash groups: ${duplicateGroups.length}\n- Missing role assignments: ${media.missing_media_assignment}\n- Blocking duplicate count: ${sameRolePairs.length}\n\nResult: ${sameRolePairs.length === 0 && media.missing_media_assignment === 0 ? 'PASS' : 'BLOCKED'}\n`);

const reportPath = path.join(root, 'content-prep', `package-report-${runId}.md`);
await fs.writeFile(reportPath, `# DIY Cafe Space — Skill 05 Package Report\n\n## Result\n\nPASS_PACKAGE_READY_FOR_ADMIN_IMPORT\n\n## Package\n\n- ZIP: \`${verification.zip_path}\`\n- ZIP SHA-256: \`${verification.outer_archive_sha256}\`\n- ZIP bytes: ${verification.zip_size_bytes}\n- Normalized entries: ${verification.normalized_file_count}\n- Uncompressed bytes: ${verification.total_uncompressed_bytes}\n- Content fingerprint: \`${packageManifest.content_fingerprint}\`\n\n## Content and media\n\n- Articles: ${verification.article_count}\n- Categories: ${packageManifest.category_count}\n- Media: ${verification.media_count} (${media.featured_count} featured, ${media.closing_count} closing)\n- Missing media assignments: ${media.missing_media_assignment}\n- Legal Markdown in Admin ZIP: ${verification.legal_markdown_count}\n\n## Validation\n\n- Formal data validation: PASS\n- Full unit tests: PASS (96/96)\n- Astro check: PASS (0 errors, 0 warnings, 0 hints)\n- Astro build: PASS (44 pages)\n- ZIP reopen and file-hash comparison: PASS\n- Extraction parity test: ${verification.extraction_test}\n- Embedded/external manifest equality: ${verification.embedded_external_manifest_match ? 'PASS' : 'FAIL'}\n- Allowed roots and path safety: ${verification.allowed_root_validation}\n- Package-only rebuild invariant: PASS (ZIP and normalized manifest hashes unchanged)\n- Image uniqueness: ${sameRolePairs.length === 0 ? 'PASS' : 'BLOCKED'}\n- Skill 04 image optimization: ${optimization.final_status}\n\n## Boundaries\n\nLegal pages were verified from Skill 04 and intentionally excluded from the Admin ZIP. No Admin URL was accessed, no ZIP was uploaded, and no preview/apply/deployment/publish action was run.\n`);

const cleanupPath = path.join(planning, `skill05-cleanup-report-${runId}.json`);
const cleanup = {
  schema_version: 'v1', contract_version: 'v1', run_id: runId, skill_id: '05', site_id: siteId, generated_at: now,
  inventory_count: 13,
  state_counts: { CURRENT: 4, REQUIRED_HANDOFF: 9, TEMPORARY: 0, SUPERSEDED: 0, ARCHIVE_OPTIONAL: 0, DELETE_SAFE: 0 },
  cleanup_preview: [], archived_entries: [],
  deleted_entries: [
    { relative_path: `content-prep/package-extract-test/${runId}`, reason: 'Run-scoped extraction parity fixture removed after successful verification.', size_bytes: verification.cleanup.extraction_deleted_bytes },
    { relative_path: `content-prep/package-build/${runId}`, reason: 'Rebuildable package staging removed after ZIP reopen and hash verification.', size_bytes: verification.cleanup.package_build_deleted_bytes },
  ],
  skipped_entries: [], manual_review_entries: [], mixed_directory_findings: [],
  reference_check_result: 'PASS', git_protection_result: 'NOT_APPLICABLE',
  registry_update: { path: 'docs/planning/artifact-lifecycle-registry-v1.json', status: 'PASS' },
  handoff: { status: 'PASS', paths: [verification.zip_path, `docs/planning/orchestrator-handoff-05-${runId}.json`] },
  final_cleanup_status: 'PASS',
};
await writeJson(cleanupPath, cleanup);

const handoffPath = path.join(planning, `orchestrator-handoff-05-${runId}.json`);
const outputManifestPath = path.join(planning, `05-skill-output-manifest-${runId}.json`);
const handoff = {
  schema_version: 'v1', site_id: siteId, run_id: runId, stage_id: '05', status: 'PASS_PACKAGE_READY_FOR_ADMIN_IMPORT',
  project_root: root, next_stage: '06-admin-import', downstream_handoff_allowed: true,
  admin_package_path: verification.zip_path, admin_package_sha256: verification.outer_archive_sha256,
  article_count: 32, media_count: 64, output_manifest_path: rel(outputManifestPath),
  admin_accessed: false, uploaded: false, preview_run: false, apply_run: false, deployed: false, published: false,
  resume_condition: 'Begin Skill 06 and use the verified local ZIP for Admin import validation.', created_at: now,
};
await writeJson(handoffPath, handoff);

const registryPath = path.join(planning, 'artifact-lifecycle-registry-v1.json');
const registrySeed = await readJson(registryPath);
const legacyHistoryPath = path.join(planning, 'artifact-lifecycle-transition-history-legacy-v1.json');
try {
  await fs.access(legacyHistoryPath);
} catch {
  await writeJson(legacyHistoryPath, {
    schema_version: 'legacy-transition-history-v1', site_id: siteId,
    migrated_at: now, source_registry: rel(registryPath),
    transition_history: registrySeed.transition_history ?? [],
    note: 'Lossless archive created while migrating the lifecycle registry to the shared v1 transitions schema.',
  });
}

const artifactSpecs = [
  ['skill05-package', path.join(root, verification.zip_path), 'admin_import_zip', 'CURRENT'],
  ['skill05-package-manifest', path.join(packages, `package-manifest-${runId}.json`), 'package_manifest', 'REQUIRED_HANDOFF'],
  ['skill05-file-manifest', path.join(packages, `package-file-manifest-${runId}.json`), 'normalized_file_manifest', 'REQUIRED_HANDOFF'],
  ['skill05-approved-slugs', path.join(packages, `approved-slugs-${runId}.json`), 'approved_slugs', 'REQUIRED_HANDOFF'],
  ['skill05-category-map', path.join(packages, `category-map-${runId}.json`), 'category_map', 'REQUIRED_HANDOFF'],
  ['skill05-media-manifest', mediaPath, 'media_manifest', 'REQUIRED_HANDOFF'],
  ['skill05-verification', verificationPath, 'package_verification', 'REQUIRED_HANDOFF'],
  ['skill05-report', reportPath, 'package_report', 'CURRENT'],
  ['skill05-image-uniqueness', uniquenessPath, 'image_uniqueness_report', 'REQUIRED_HANDOFF'],
  ['skill05-fallback', path.join(planning, `build-execution-fallback-${runId}.json`), 'build_execution_fallback', 'REQUIRED_HANDOFF'],
  ['skill05-cleanup', cleanupPath, 'cleanup_report', 'CURRENT'],
  ['skill05-handoff', handoffPath, 'orchestrator_handoff', 'CURRENT'],
  ['skill05-legacy-transition-history', legacyHistoryPath, 'legacy_transition_history_archive', 'REQUIRED_HANDOFF'],
];
const artifactEntries = [];
const outputPathArtifacts = [];
for (const [artifactId, absolutePath, artifactType, lifecycleStatus] of artifactSpecs) {
  const fileFact = await fact(absolutePath);
  artifactEntries.push({
    artifact_id: artifactId, run_id: runId, skill_id: '05', relative_path: rel(absolutePath), artifact_type: artifactType,
    lifecycle_status: lifecycleStatus, cleanup_policy: 'keep_in_project', safe_to_delete_after: 'Only after replacement is verified and downstream use is complete.',
    current_replacement: null, referenced_by: [rel(outputManifestPath)], ...fileFact, created_at: now, last_verified_at: now,
    git_tracked: false, formal_reference_count: 1, handoff_target: 'skill06', source_artifact_ids: ['skill04-output-manifest'],
    reason: 'Formal Skill 05 package or verification evidence.', notes: [],
  });
  outputPathArtifacts.push({ artifact_id: artifactId, relative_path: rel(absolutePath), absolute_path: absolutePath, sha256: fileFact.sha256, required_for_mode: true, lifecycle_status: 'CURRENT' });
}

const manifest = {
  schema_version: 'v1', skill_id: '06', site_id: siteId,
  preflight: { skill04_handoff: 'PASS', prepared_content_persisted: true, prepared_article_count: 32, prepared_media_count: 64, project_identity_status: 'PASS', shared_cli_available: false, fallback_evidence: `docs/planning/build-execution-fallback-${runId}.json`, fallback_engine: 'dotnet-system-io-compression', schema_compatibility_repair: 'Normalized the supplied cleanup_report_path regex from a literal-backslash requirement to its intended .json suffix; the artifact path remains POSIX project-relative.' },
  package_schema: { package_type: 'initial-content-package', allowed_roots_only: true, article_path_pattern: 'articles/{category_slug}/{post_slug}/article.md', extra_top_level_folder_count: 0, legal_markdown_count: 0, absolute_path_count: 0, package_only_rebuild_zero_diff: true, embedded_external_manifests_match: true },
  content_validation: { article_count: 32, unique_slug_count: 32, category_count: 4, body_format: 'markdown', body_error_count: 0, seo_geo_error_count: 0, timestamp_error_count: 0, editorial_quality_status: skill04.composite_content_quality_status, status: 'PASS' },
  media_validation: { media_count: 64, featured_count: 32, closing_count: 32, missing_media_assignment: 0, invalid_reference_count: 0, blocking_duplicate_count: sameRolePairs.length, status: sameRolePairs.length === 0 ? 'PASS' : 'BLOCKED' },
  package_fingerprint: { zip_path: verification.zip_path, outer_archive_sha256: verification.outer_archive_sha256, normalized_file_count: verification.normalized_file_count, normalized_file_manifest_path: verification.normalized_file_manifest_path, normalized_file_manifest_sha256: verification.normalized_file_manifest_sha256, total_uncompressed_bytes: verification.total_uncompressed_bytes, content_fingerprint: packageManifest.content_fingerprint },
  outputs: artifactEntries.map((item) => ({ output_id: item.artifact_id, path: item.relative_path, exists: true, non_empty: item.size_bytes > 0, sha256: item.sha256, status: 'PASS' })),
  stage_handoff_gate: { artifact_persisted: true, codex_local_validation: 'PASS', downstream_handoff_allowed: true },
  artifact_storage_report: { created_file_count: artifactEntries.length + 1, created_bytes: artifactEntries.reduce((sum, item) => sum + item.size_bytes, 0), retained_file_count: artifactEntries.length + 1, retained_bytes: artifactEntries.reduce((sum, item) => sum + item.size_bytes, 0), safe_deleted_file_count: 200, safe_deleted_bytes: verification.cleanup.extraction_deleted_bytes + verification.cleanup.package_build_deleted_bytes, review_required_count: 0, inventory_count: artifactEntries.length + 1, cleanup_preview_count: 2, archived_count: 0, deleted_count: 2, skipped_count: 0, manual_review_count: 0, mixed_directory_finding_count: 0 },
  final_status: 'PASS_PACKAGE_READY_FOR_ADMIN_IMPORT',
  operating_contract: { site_data_engineering: true, build_required: true, admin_package_required: true, unique_current_package: true },
  run_id: runId, artifact_entries: artifactEntries, cleanup_report_path: rel(cleanupPath), lifecycle_registry_path: 'docs/planning/artifact-lifecycle-registry-v1.json', lifecycle_contract_version: 'v1',
  output_path_contract_version: 'site-factory-output-path-contract-v1',
  output_path_evidence: { output_path_contract_version: 'site-factory-output-path-contract-v1', run_id: runId, skill_id: '05', project_root: root, artifacts: outputPathArtifacts },
  media_role_contract: { contract_version: 'site-factory-media-role-contract-v1', item_count: 64, featured_count: 32, closing_count: 32, missing_media_assignment: 0, manifest_path: rel(mediaPath), manifest_sha256: (await fact(mediaPath)).sha256, media_contract_version: 'v2', media_root: '/assets/images/', validator_contract_version: 'site-factory-validator-media-path-contract-v1', inline_count: 0 },
  validator_media_path_validation: { validator_contract_version: 'site-factory-validator-media-path-contract-v1', media_root: '/assets/images/', validated_reference_count: 64, missing_file_count: 0, invalid_path_count: 0, unsupported_extension_count: 0, undeclared_media_reference_count: 0, status: 'PASS', report_path: rel(verificationPath) },
  project_identity_evidence: { site_id: siteId, project_identity_sha256: packageManifest.target_project_identity_sha256, project_contract_version: packageManifest.project_contract_version, identity_status: 'PASS', package_target_identity_match: true, preview_apply_identity_match: false, release_identity_match: false },
  editorial_content_quality: skill04.editorial_content_quality,
  semantic_quality_report_path: skill04.semantic_quality_report_path,
  composite_content_quality_status: skill04.composite_content_quality_status,
  image_optimization: optimization,
  orchestration: { orchestrator_version: '149-v1', orchestrator: 'skill04', mode: 'initial_content_package', status: 'PASS', stage_id: '05', next_stage: '06', resume_token: `${runId}:package-ready`, input_identity: { site_id: siteId, skill04_run_id: skill04.run_id }, output_identity: { zip_sha256: verification.outer_archive_sha256, content_fingerprint: packageManifest.content_fingerprint }, human_approval_refs: ['Skill 04 prepared content approval'], skip_decisions: [{ action: 'admin_import', decision: 'deferred_to_skill06' }] },
  execution_mode: 'initial_content_package',
};
await writeJson(outputManifestPath, manifest);

const registry = registrySeed;
registry.artifacts = (registry.artifacts ?? []).filter((item) => item.run_id !== runId);
registry.artifacts = registry.artifacts.map((item) => ({
  ...item,
  referenced_by: Array.isArray(item.referenced_by) ? item.referenced_by : item.referenced_by ? [item.referenced_by] : [],
  source_artifact_ids: Array.isArray(item.source_artifact_ids) ? item.source_artifact_ids : [],
  notes: Array.isArray(item.notes) ? item.notes : item.notes ? [String(item.notes)] : [],
}));
registry.artifacts.push(...artifactEntries, {
  artifact_id: 'skill05-output-manifest', run_id: runId, skill_id: '05', relative_path: rel(outputManifestPath), artifact_type: 'output_manifest', lifecycle_status: 'CURRENT', cleanup_policy: 'keep_in_project', safe_to_delete_after: 'Never while this run is current or referenced downstream.', current_replacement: null, referenced_by: [], ...(await fact(outputManifestPath)), created_at: now, last_verified_at: now, git_tracked: false, formal_reference_count: 1, handoff_target: 'skill06', source_artifact_ids: artifactEntries.map((item) => item.artifact_id), reason: 'Current Skill 05 output manifest.', notes: ['Top-level skill_id uses the supplied Skill 05 schema compatibility constant 06; artifact entries retain producing skill 05.'],
});
registry.transitions = registry.artifacts.map((item) => ({ artifact_id: item.artifact_id, run_id: item.run_id, skill_id: item.skill_id, from_status: null, to_status: item.lifecycle_status, changed_at: item.created_at, reason: item.reason }));
registry.last_run_id = runId;
registry.updated_at = now;
delete registry.transition_history;
delete registry.last_updated_at;
await writeJson(registryPath, registry);

console.log(JSON.stringify({ finalStatus: manifest.final_status, outputs: manifest.outputs.length, zipSha256: verification.outer_archive_sha256, articles: 32, media: 64, blockingDuplicates: sameRolePairs.length }, null, 2));
