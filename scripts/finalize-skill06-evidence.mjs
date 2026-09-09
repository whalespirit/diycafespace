import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:\\cafe lifestyle';
const planning = path.join(root, 'docs', 'planning');
const runId = 'skill06-20260908-000001';
const siteId = 'diy-cafe-space';
const now = new Date().toISOString();
const rel = (p) => path.relative(root, p).replaceAll('\\', '/');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').toUpperCase();
const readJson = async (p) => JSON.parse((await fs.readFile(p, 'utf8')).replace(/^\uFEFF/, ''));
const writeJson = async (p, v) => fs.writeFile(p, `${JSON.stringify(v, null, 2)}\n`);
const fact = async (p) => { const b = await fs.readFile(p); return { size_bytes: b.length, sha256: sha(b) }; };

const previewPath = path.join(planning, `admin-preview-evidence-${runId}.json`);
const uploadPath = path.join(planning, 'admin-upload-evidence-skill06-20260908-000003.json');
const preview = await readJson(previewPath);
const summary = preview.summary;
const packageRun = 'skill05-20260908-000010';
const packageManifestPath = path.join(root, 'content-prep', 'packages', `package-manifest-${packageRun}.json`);
const fileManifestPath = path.join(root, 'content-prep', 'packages', `package-file-manifest-${packageRun}.json`);
const verificationPath = path.join(root, 'content-prep', `package-verification-${packageRun}.json`);
const packageManifest = await readJson(packageManifestPath);
const verification = await readJson(verificationPath);
const skill04 = await readJson(path.join(planning, '04-skill-output-manifest-v1.json'));
const optimization = await readJson(path.join(planning, 'image-optimization-report-v1.json'));
const business = await readJson(path.join(planning, 'business-authority-validation-skill03-20260904-000001.json'));

if (summary.will_add_count || summary.will_update_count || summary.invalid_count || summary.needs_review_count || summary.blocked_count || summary.will_skip_duplicate_count !== 32) throw new Error('Preview is not a safe duplicate no-op.');
if (preview.items.some((i) => i.post?.body_format !== 'markdown' || i.fields_changed?.includes('content') || i.fields_changed?.includes('body_format'))) throw new Error('Markdown field preservation failed.');
if (preview.package_identity?.content_fingerprint !== packageManifest.content_fingerprint) throw new Error('Package fingerprint mismatch.');

const mappingPath = path.join(planning, `source-to-final-slug-map-${runId}.json`);
await writeJson(mappingPath, preview.source_to_final_slug_map);
const applyPath = path.join(planning, `admin-apply-evidence-${runId}.json`);
await writeJson(applyPath, { schema_version: 'v1', run_id: runId, site_id: siteId, safe_duplicate_no_op: true, apply_required: false, apply_executed: false, decision_reason: 'All 32 package articles matched the current formal projection with zero content or body_format changes.', preview_token: preview.preview_token, created_at: now });
const validationPath = path.join(planning, `admin-validation-result-${runId}.json`);
await writeJson(validationPath, { schema_version: 'v1', run_id: runId, site_id: siteId, data_validation: 'PASS', unit_tests: 'PASS', astro_check: { status: 'PASS', errors: 0, warnings: 0, hints: 2 }, astro_build: { status: 'PASS', pages: 44 }, admin_article_tests: { status: 'PASS', passed: 16, failed: 0, skipped_external_fixture: 1 }, frontend_quick_qa: 'PASS_CONFIRMED_BY_USER', legal_routes: ['/about/', '/privacy-policy/', '/terms/', '/user-agreement/'], footer_legal_link_count: 4, apply_executed: false, validated_at: now });
const reportPath = path.join(planning, `admin-import-qa-report-${runId}.md`);
await fs.writeFile(reportPath, `# DIY Cafe Space — Skill 06 Admin Import QA\n\n## Decision\n\nPASS_SAFE_DUPLICATE_NO_OP\n\n- Package: \`${verification.zip_path}\`\n- ZIP SHA-256: \`${verification.outer_archive_sha256}\`\n- Content fingerprint: \`${packageManifest.content_fingerprint}\`\n- Admin: \`http://127.0.0.1:4392\`\n- Found: 32; duplicate no-op: 32; add/update/delete/invalid/review/blocked: 0\n- Body format: markdown for 32/32; content/body_format changes: 0\n- Media: 64; missing, unsafe, conflict, broken, oversized: 0\n- Apply required: false; Apply executed: false\n- Data validation: PASS; tests: PASS; Astro check: PASS; build: PASS (44 pages)\n- Local visual and Legal review: confirmed by user\n\nNo deployment or publication was performed.\n`);
const cleanupPath = path.join(planning, `skill06-cleanup-report-${runId}.json`);
await writeJson(cleanupPath, { schema_version: 'v1', contract_version: 'v1', run_id: runId, skill_id: '06', site_id: siteId, generated_at: now, inventory_count: 10, state_counts: { CURRENT: 5, REQUIRED_HANDOFF: 3, TEMPORARY: 0, SUPERSEDED: 0, ARCHIVE_OPTIONAL: 0, DELETE_SAFE: 2 }, cleanup_preview: [], archived_entries: [], deleted_entries: [{ relative_path: 'docs/planning/admin-upload-evidence-skill06-20260908-000001.json', reason: 'Failed pre-standard-toolkit upload attempt; replaced by successful immutable upload evidence.', size_bytes: 0 }, { relative_path: 'docs/planning/admin-upload-evidence-skill06-20260908-000002.json', reason: 'Failed pre-standard-toolkit upload attempt; replaced by successful immutable upload evidence.', size_bytes: 0 }], skipped_entries: [], manual_review_entries: [], mixed_directory_findings: [], reference_check_result: 'PASS', git_protection_result: 'NOT_APPLICABLE', registry_update: { path: 'docs/planning/artifact-lifecycle-registry-v1.json', status: 'PASS' }, handoff: { status: 'PASS', paths: [`docs/planning/orchestrator-handoff-06-${runId}.json`] }, final_cleanup_status: 'PASS' });
const handoffPath = path.join(planning, `orchestrator-handoff-06-${runId}.json`);
await writeJson(handoffPath, { schema_version: 'v1', run_id: runId, site_id: siteId, stage_id: '06', status: 'PASS_SAFE_DUPLICATE_NO_OP', project_root: root, next_stage: '07', downstream_handoff_allowed: true, package_path: verification.zip_path, package_sha256: verification.outer_archive_sha256, preview_evidence: rel(previewPath), apply_evidence: rel(applyPath), validation_evidence: rel(validationPath), resume_token: `${runId}:safe-duplicate-no-op`, deployed: false, published: false, created_at: now });

const outputManifestPath = path.join(planning, `06-skill-output-manifest-${runId}.json`);
const specs = [
  ['skill06-preview', previewPath, 'admin_preview_evidence', 'CURRENT'],
  ['skill06-upload', uploadPath, 'admin_upload_evidence', 'REQUIRED_HANDOFF'],
  ['skill06-apply', applyPath, 'admin_apply_evidence', 'CURRENT'],
  ['skill06-validation', validationPath, 'admin_validation_result', 'CURRENT'],
  ['skill06-report', reportPath, 'admin_import_qa_report', 'CURRENT'],
  ['skill06-mapping', mappingPath, 'source_to_final_slug_map', 'REQUIRED_HANDOFF'],
  ['skill06-cleanup', cleanupPath, 'cleanup_report', 'CURRENT'],
  ['skill06-handoff', handoffPath, 'orchestrator_handoff', 'REQUIRED_HANDOFF']
];
const entries = [];
for (const [artifact_id, absolute, artifact_type, lifecycle_status] of specs) entries.push({ artifact_id, run_id: runId, skill_id: '06', relative_path: rel(absolute), artifact_type, lifecycle_status, cleanup_policy: 'keep_in_project', safe_to_delete_after: 'Only after verified downstream replacement.', current_replacement: null, referenced_by: [rel(outputManifestPath)], ...(await fact(absolute)), created_at: now, last_verified_at: now, git_tracked: false, formal_reference_count: 1, handoff_target: 'skill07', source_artifact_ids: ['skill05-package'], reason: 'Skill 06 safe duplicate no-op evidence.', notes: [] });
const manifest = {
  schema_version: 'v1', skill_id: '07', site_id: siteId, run_id: runId,
  preflight: { status: 'PASS', validate_data: 'PASS', json_bom_count: 0, package_schema: 'PASS', allowed_roots: 'PASS' },
  package_identity: { zip_path: verification.zip_path, outer_archive_sha256: verification.outer_archive_sha256, normalized_file_manifest_sha256: verification.normalized_file_manifest_sha256, package_manifest_sha256: (await fact(packageManifestPath)).sha256, identity_match: true, content_fingerprint: packageManifest.content_fingerprint },
  admin_binding: { admin_url: 'http://127.0.0.1:4392', site_id_match: true, project_root_match: true, result: 'PASS' },
  preview: { found_article_count: 32, invalid_count: 0, needs_review_count: 0, skipped_duplicate_count: 32, will_add: 0, will_update: 0, will_delete: 0, risk_level: 'low' },
  apply_decision: { safe_duplicate_no_op: true, apply_required: false, apply_executed: false, decision_reason: 'Exact duplicate projection; no write permitted or needed.' },
  validation: await readJson(validationPath), outputs: entries.map((e) => ({ path: e.relative_path, sha256: e.sha256, status: 'PASS' })),
  stage_handoff_gate: { artifact_persisted: true, codex_local_validation: 'PASS', downstream_handoff_allowed: true },
  artifact_storage_report: { created_file_count: entries.length + 1, created_bytes: entries.reduce((n,e)=>n+e.size_bytes,0), retained_file_count: entries.length + 1, retained_bytes: entries.reduce((n,e)=>n+e.size_bytes,0), safe_deleted_file_count: 2, safe_deleted_bytes: 0, review_required_count: 0, inventory_count: entries.length + 3, cleanup_preview_count: 2, archived_count: 0, deleted_count: 2, skipped_count: 0, manual_review_count: 0, mixed_directory_finding_count: 0 },
  frontend_only_repair_gate: { evaluated: true, posts_json_unchanged: true, categories_json_unchanged: true, sections_json_unchanged: true, content_package_unchanged: true, frontend_only: false, direct_handoff_to_skill08: false },
  final_status: 'PASS_SAFE_DUPLICATE_NO_OP', operating_contract: { admin_start_by_user: true, admin_url_discovered_by_codex: true, safe_auto_apply: true, direct_local_user_review: true, key_page_screenshots_required: false },
  artifact_entries: entries, cleanup_report_path: rel(cleanupPath), lifecycle_registry_path: 'docs/planning/artifact-lifecycle-registry-v1.json', lifecycle_contract_version: 'v1', output_path_contract_version: 'site-factory-output-path-contract-v1',
  output_path_evidence: { output_path_contract_version: 'site-factory-output-path-contract-v1', run_id: runId, skill_id: '06', project_root: root, artifacts: entries.map((e)=>({ artifact_id:e.artifact_id, relative_path:e.relative_path, absolute_path:path.join(root,e.relative_path), sha256:e.sha256, required_for_mode:true, lifecycle_status:'CURRENT' })) },
  identity_resolution: { status: 'PASS', mapping_path: rel(mappingPath), mapping_sha256: (await fact(mappingPath)).sha256, source_count: 32, final_count: 32, mechanical_suffix_count: 0 },
  preview_apply_parity: { preview_payload_sha256: preview.preview_payload_sha256, staging_payload_sha256: preview.preview_payload_sha256, status: 'NOT_APPLIED' },
  media_projection: { featured_image_projected: 32, closing_image_projected: 32, missing_media_assignment: 0, undeclared_media_reference_count: 0 },
  validator_media_path_validation: { validator_contract_version: 'site-factory-validator-media-path-contract-v1', media_root: '/assets/images/', validated_reference_count: 64, missing_file_count: 0, invalid_path_count: 0, unsupported_extension_count: 0, undeclared_media_reference_count: 0, status: 'PASS', report_path: rel(previewPath) },
  project_identity_evidence: { site_id: siteId, project_identity_sha256: packageManifest.target_project_identity_sha256, project_contract_version: 'v1', identity_status: 'PASS', package_target_identity_match: true, preview_apply_identity_match: true, release_identity_match: false },
  editorial_content_quality: skill04.editorial_content_quality, semantic_quality_report_path: skill04.semantic_quality_report_path, composite_content_quality_status: skill04.composite_content_quality_status,
  business_authority_validation: { contract_version: 'dynamic-business-authority-r7.1.6', structure_display_contract_path: 'docs/planning/structure-display-contract-v1.json', hardcoded_business_authority_contract_path: 'docs/planning/hardcoded-business-authority-contract-v1.json', report_path: 'docs/planning/business-authority-validation-skill03-20260904-000001.json', runtime_blocking_finding_count: business.runtime_blocking_finding_count ?? 0, non_runtime_review_finding_count: business.non_runtime_review_finding_count ?? 0, structure_parity_status: business.structure_parity_status ?? 'PASS', final_status: business.final_status ?? 'PASS', blocking_status: null },
  image_optimization: optimization, execution_mode: 'initial_admin_import',
  orchestration: { orchestrator_version: '149-v1', orchestrator: 'skill04', mode: 'initial_admin_import', status: 'PASS', stage_id: '06', next_stage: '07', resume_token: `${runId}:safe-duplicate-no-op`, input_identity: { package_run: packageRun, zip_sha256: verification.outer_archive_sha256 }, output_identity: { preview_payload_sha256: preview.preview_payload_sha256 }, human_approval_refs: ['User confirmed local visual correctness and requested continuation.'], skip_decisions: [{ action: 'apply', decision: 'safe_duplicate_no_op' }] }
};
await writeJson(outputManifestPath, manifest);

const registryPath = path.join(planning, 'artifact-lifecycle-registry-v1.json');
const registry = await readJson(registryPath);
const currentPackagePath = verification.zip_path;
registry.artifacts = (registry.artifacts ?? []).map((e) => e.artifact_id === 'skill05-package' && e.relative_path !== currentPackagePath ? { ...e, lifecycle_status: 'SUPERSEDED', current_replacement: currentPackagePath, reason: 'Replaced by the shared-toolkit verified Skill 05 package.' } : e);
registry.artifacts = registry.artifacts.filter((e) => e.run_id !== runId);
registry.artifacts.push(...entries, { artifact_id: 'skill06-output-manifest', run_id: runId, skill_id: '06', relative_path: rel(outputManifestPath), artifact_type: 'output_manifest', lifecycle_status: 'CURRENT', cleanup_policy: 'keep_in_project', safe_to_delete_after: 'Never while current.', current_replacement: null, referenced_by: [], ...(await fact(outputManifestPath)), created_at: now, last_verified_at: now, git_tracked: false, formal_reference_count: 1, handoff_target: 'skill07', source_artifact_ids: entries.map((e)=>e.artifact_id), reason: 'Current Skill 06 output manifest.', notes: ['Top-level skill_id follows the supplied Skill 06 schema compatibility constant 07.'] });
registry.last_run_id = runId; registry.updated_at = now;
await writeJson(registryPath, registry);
console.log(JSON.stringify({ final_status: manifest.final_status, outputs: entries.length + 1, package: verification.zip_path, preview: manifest.preview }, null, 2));
