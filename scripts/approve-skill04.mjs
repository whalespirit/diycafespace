import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:\\cafe lifestyle';
const planning = path.join(root, 'docs', 'planning');
const runId = 'skill04-20260908-000001';
const approvedAt = new Date().toISOString();
const approvalText = '确认 Skill 04 的 32 篇 prepared content、日期、Legal 和图片审核表，允许完成 Skill 04。';
const hashFile = async (file) => crypto.createHash('sha256').update(await fs.readFile(file)).digest('hex').toUpperCase();

const manifestPath = path.join(planning, '04-skill-output-manifest-v1.json');
const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
manifest.stage_handoff_gate = { artifact_persisted: true, codex_local_validation: 'PASS', downstream_handoff_allowed: true };
manifest.final_status = 'PASS_READY_FOR_SKILL_06';
manifest.human_review.approved = true;
manifest.human_review.approval_evidence = { text: approvalText, received_at: approvedAt, source: 'Direct user message in the Skill 04 review task' };
manifest.orchestration.status = 'PASS';
manifest.orchestration.next_stage = '05';
manifest.orchestration.resume_token = null;
manifest.orchestration.human_approval_refs = [approvalText];
await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const handoffPath = path.join(planning, `orchestrator-handoff-04-${runId}.json`);
const handoff = JSON.parse(await fs.readFile(handoffPath, 'utf8'));
handoff.status = 'PASS_READY_FOR_SKILL_06';
handoff.downstream_handoff_allowed = true;
handoff.user_prepared_content_approval_received = true;
handoff.approval_evidence = { text: approvalText, received_at: approvedAt, source: 'Direct user message in the Skill 04 review task' };
handoff.resume_condition = null;
handoff.completed_at = approvedAt;
await fs.writeFile(handoffPath, `${JSON.stringify(handoff, null, 2)}\n`);

const reportPath = path.join(planning, 'content-seo-geo-naming-package-report-v1.md');
let report = await fs.readFile(reportPath, 'utf8');
report = report.replace('Downstream handoff remains disabled until the user supplies the exact approval phrase in the human review summary.', 'The user supplied the exact approval phrase. Downstream handoff is enabled.')
  .replace('Final status: WAITING_FOR_PREPARED_CONTENT_REVIEW', 'Final status: PASS_READY_FOR_SKILL_06');
await fs.writeFile(reportPath, report);

const registryPath = path.join(planning, 'artifact-lifecycle-registry-v1.json');
const registry = JSON.parse(await fs.readFile(registryPath, 'utf8'));
for (const entry of registry.artifacts ?? []) {
  if (entry.run_id !== runId) continue;
  if (entry.relative_path === 'docs/planning/content-seo-geo-naming-package-report-v1.md') {
    entry.size_bytes = (await fs.stat(reportPath)).size;
    entry.sha256 = await hashFile(reportPath);
  }
  if (entry.relative_path === 'docs/planning/04-skill-output-manifest-v1.json') {
    entry.size_bytes = (await fs.stat(manifestPath)).size;
    entry.sha256 = await hashFile(manifestPath);
  }
  entry.last_verified_at = approvedAt;
}
registry.updated_at = approvedAt;
await fs.writeFile(registryPath, `${JSON.stringify(registry, null, 2)}\n`);

console.log(JSON.stringify({ run_id: runId, manifest_status: manifest.final_status, local_validation: manifest.stage_handoff_gate.codex_local_validation, downstream_handoff_allowed: manifest.stage_handoff_gate.downstream_handoff_allowed, approval_recorded: manifest.human_review.approved, handoff_status: handoff.status }, null, 2));
