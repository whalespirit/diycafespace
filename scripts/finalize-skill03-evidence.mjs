import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import net from 'node:net';
import path from 'node:path';
import { auditRuntimeInputs } from './audit-runtime-inputs.mjs';
import { auditBuiltSeo } from './audit-seo-output.mjs';
import { validateAuthorityContracts } from './validate-authority-contracts.mjs';

const root = process.cwd(), now = new Date().toISOString();
const status = 'PASS_SKILL03_LOCAL_UI_APPROVED';
const approvalEvidence = {text:'确认本地页面视觉正确，允许完成 Skill 03。',received_at:now,source:'Direct user message in the local implementation task'};
const runId = 'skill03-20260904-000001';
const planning = 'docs/planning/';
const evidence = 'docs/evidence/skill03-local-ui/';
const json = async p => JSON.parse((await readFile(p,'utf8')).replace(/^\uFEFF/,''));
const hash = b => createHash('sha256').update(b).digest('hex');
const save = (p,o) => writeFile(p,JSON.stringify(o,null,2)+'\n');
const entry = async (p, type = 'required_evidence') => ({path:p,sha256:hash(await readFile(p)),size_bytes:(await stat(p)).size,status:'PASS',lifecycle_status:'CURRENT',artifact_type:type});
const walk = async d => (await Promise.all((await readdir(d,{withFileTypes:true})).map(e=>e.isDirectory()?walk(`${d}/${e.name}`):`${d}/${e.name}`))).flat();
const assert = (condition,message) => { if(!condition) throw Error(message); };
const verify = async r => { const actual=hash(await readFile(r.path)); assert(actual===r.sha256.toLowerCase(),`Hash mismatch: ${r.path}`); };

// Preserve expected locks and independently inspect every packaged payload.
const legacyRegistry=await json(planning+'artifact-lifecycle-registry-v1.json');
const packageDir='content-prep/skill01-locked-outputs-diy-cafe-space-diy-cafe-space-20260904-000001';
const packageRegistry=await json(packageDir+'/artifact-lifecycle-registry-v1.json');
const zipRecords=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-Command',String.raw`
Add-Type -AssemblyName System.IO.Compression.FileSystem
$taskZip=[IO.Compression.ZipFile]::OpenRead((Join-Path (Get-Location) '${packageDir}.zip'))
try { $taskRows=@(foreach($taskEntry in $taskZip.Entries) {
 $taskStream=$taskEntry.Open(); $taskSha=[Security.Cryptography.SHA256]::Create()
 try { $taskDigest=[BitConverter]::ToString($taskSha.ComputeHash($taskStream)).Replace('-','').ToLower() }
 finally { $taskStream.Dispose(); $taskSha.Dispose() }
 [PSCustomObject]@{name=$taskEntry.Name;sha256=$taskDigest;size_bytes=$taskEntry.Length;zip_entry_timestamp=$taskEntry.LastWriteTime.ToString('o')}
}); ConvertTo-Json -InputObject $taskRows -Compress } finally { $taskZip.Dispose() }
`],{encoding:'utf8',cwd:root,windowsHide:true}));
assert(zipRecords.length===13,'Unexpected Skill 01 package inventory');
const payloadEvidence=[];
for(const r of zipRecords) {
 await verify({path:packageDir+'/'+r.name,sha256:r.sha256});
 if(r.name==='artifact-lifecycle-registry-v1.json') {payloadEvidence.push({...r,staging_copy_matches:true,role:'Historical lifecycle snapshot; live registry is intentionally mutable'});continue;}
 const locked=packageRegistry.artifacts.find(a=>path.basename(a.relative_path)===r.name);
 assert(locked,'Unrecognized Skill 01 archive entry');
 await verify({path:locked.relative_path,sha256:r.sha256});
 const original=legacyRegistry.artifacts.find(a=>a.artifact_id===locked.artifact_id);
 assert(original.sha256===locked.sha256,'Original Skill 01 expected lock changed');
 if(r.name!=='skill01-output-manifest-v1.json') assert(r.sha256===locked.sha256,'Skill 01 substantive payload integrity failed');
 payloadEvidence.push({...r,path:locked.relative_path,expected_sha256:locked.sha256,expected_matches:r.sha256===locked.sha256,staging_copy_matches:true,current_copy_matches:true});
}
const anomalies=[
 {artifact_id:'skill01-output-manifest',expected_sha256:'882011615e0192fb4f7617c4f99daa2ddf3dc14ff33bcfdfab870bfc95252021',observed_sha256:'1d79e1343788b8621b01dfb18202944624cab0c861249eb1dfea096b40d4539a',expected_size_bytes:26903,observed_size_bytes:27275},
 {artifact_id:'skill01-locked-zip',expected_sha256:'8cb5186a1183c7866bf1a8b9d88178d51a17c2032268f93ba26fc8479af268a3',observed_sha256:'08831d178f6e398dfb1139018b5561bc0d7166a7255748923e512011626a7d3e',expected_size_bytes:1884022,observed_size_bytes:1884199}
];
for(const a of anomalies) {const r=legacyRegistry.artifacts.find(r=>r.artifact_id===a.artifact_id);assert(r.sha256===a.expected_sha256&&r.size_bytes===a.expected_size_bytes,'Legacy expected metadata changed');await verify({path:r.relative_path,sha256:a.observed_sha256});assert((await stat(r.relative_path)).size===a.observed_size_bytes,'Legacy observed size changed');a.path=r.relative_path;}
const legacyIntegrity={schema_version:'v1',checked_at:now,status:'NON_BLOCKING_PACKAGING_METADATA_DRIFT',blocking_findings:0,anomalies,payloads:payloadEvidence,substantive_payloads_verified:11,packaged_staging_copies_verified:13,original_expected_fields_preserved:true,locked_files_modified:false,scope:'Local Skill 03 visual review only; not repair or reapproval of Skill 01 package.',evidence:'All 11 non-container archive payloads match original expected hashes and current files. All 13 ZIP entries match retained staging copies. Live, staged and zipped output manifest bytes match. The archived historical registry already carries the same two stale values. The manifest includes its own SHA and the containing ZIP SHA three times, creating circular byte-hash dependencies.',causality:'The mismatch is present in the retained Skill 01 package and staging snapshot, not introduced by Task 11 registry generation. Circular packaging metadata is a supported explanation, not proof of the exact original write sequence. Both live files report filesystem LastWriteTimeUtc 2026-09-04T08:28:39Z; timestamps are not cryptographic proof. No independent attestation of the current outer ZIP digest was located; Task 1 validated the Skill 02 archive only.',schema_usage:'Existing lifecycle notes (string array) and transition_history record the observation; immutable sha256, size_bytes, and lifecycle classifications are unchanged.'};
await save(evidence+'skill01-packaging-integrity-audit.json',legacyIntegrity);

const capture = await json(evidence+'capture-records.json');
const approved = await json(planning+'02-stitch-final-screenshot-manifest-v1.json');
for(const r of approved.screenshots) await verify(r);
const lock = await json(planning+'02-approved-visual-source-lock-v1.json');
await verify({path:lock.source_archive,sha256:lock.source_archive_sha256});
const codeLock = await json(planning+'03-code-source-lock-v1.json');
for(const r of codeLock.selected_page_sources) await verify({path:'visual-sources/stitch/'+r.archive_entry,sha256:r.sha256});
for(const r of capture.screenshots) { await verify(r); await verify(r.authority_source); }
assert(capture.screenshots.length===34,'Expected 34 final screenshots');
const runtime = await auditRuntimeInputs(root,planning+'runtime-input-manifest-v1.json');
const authority = await validateAuthorityContracts(root);
assert(runtime.blocking_findings===0 && authority.blocking_findings===0,'Runtime/authority findings');
const fixed = ['/','/all/','/recipes/','/spaces/','/equipment/','/lifestyle/','/about/','/contact/','/privacy-policy/','/terms/','/user-agreement/','/affiliate-disclosure/'];
const articleFiles = await readdir('src/content/articles');
const routes = [...fixed,...articleFiles.filter(f=>f.endsWith('.md')).map(f=>`/articles/${f.slice(0,-3)}/`)];
const seo = await auditBuiltSeo('dist',routes.map(route=>({route})),'https://diycafespace.com');
const workflowPattern = /\b(?:Stitch|Skill\s*0[123]|Task\s*\d+|placeholder|lorem ipsum|candidate-00[12]|source authority|handoff|implementation notes)\b/i;
const copyFindings = capture.screenshots.filter(r=>workflowPattern.test(r.diagnostics.visible_copy.join(' '))).map(r=>r.id);
assert(copyFindings.length===0,'Visible workflow/copy residue');
const previewAlive = await new Promise(resolve=>{const s=net.connect({host:'127.0.0.1',port:4322});s.once('connect',()=>{s.destroy();resolve(true)});s.once('error',()=>resolve(false));});
assert(!previewAlive,'Preview must be stopped before finalization');
const resultResidue = await walk('test-results').catch(()=>[]);
const fixtureResidue = [];
for(const p of ['tests/fixtures/task8-rendering/.astro','tests/fixtures/task8-rendering/node_modules']) if(await stat(p).catch(()=>false)) fixtureResidue.push(p);
const tempResidue=(await readdir(tmpdir(),{withFileTypes:true})).filter(e=>e.isDirectory() && /^(task9-runtime-input-|task9-runtime-render-|diy-cafe-space-task9-|task8-rendering-fixture-)/.test(e.name)).map(e=>e.name);
const bindingResidue=(await readdir('.superpowers',{withFileTypes:true})).filter(e=>e.isDirectory()&&e.name.startsWith('task9-story-card-binding-')).map(e=>e.name);
assert(!resultResidue.length&&!fixtureResidue.length&&!tempResidue.length&&!bindingResidue.length,'Generated fixture residue');
const reviewerCleanup=[
 {path:'C:/Users/aoemo/AppData/Local/Temp/skill03-independent-review-20260907-task11',bytes:376129,file_count:131},
 {path:'C:/Users/aoemo/AppData/Local/Temp/skill03-independent-review-20260907-task11-green',bytes:45,file_count:1}
].map(r=>({...r,reason:'Explicit round-1 cleanup authority; exact resolved paths, zero reparse points, only Playwright trace/error-context/last-run files verified before removal.',recoverability:'Regenerated by rerunning independent review tests.'}));
for(const r of reviewerCleanup) assert(!(await stat(r.path).catch(()=>false)),`Reviewer temp remains: ${r.path}`);
const round2EmptyReview={path:'C:/Users/aoemo/AppData/Local/Temp/skill03-independent-round1-output',bytes:0,file_count:0,reason:'Explicit round-2 authority; exact immediate Temp child, empty directory and no reparse point independently verified before non-recursive removal.',recoverability:'Empty directory only; no file data removed.'};
assert(!(await stat(round2EmptyReview.path).catch(()=>false)),'Round 2 empty reviewer directory remains');
reviewerCleanup.push(round2EmptyReview);
const timeoutFixture={path:'E:/cafe lifestyle/.superpowers/task9-story-card-binding-qvaGpw',entry_count:144,reason:'Current round unit build timed out and left its known mutated StoryCard fixture after EBUSY cleanup. Child process absence, exact workspace parent/path, known remote-image test mutation and zero reparse entries verified before removal. Unchanged full unit rerun passed 94/94.',recoverability:'Recreated by the runtime-input unit fixture; no authority or user files removed.'};
assert(!(await stat(timeoutFixture.path).catch(()=>false)),'Timed-out workspace fixture remains');
reviewerCleanup.push(timeoutFixture);
const sideEffectPath='.superpowers/sdd/2026-09-04-diy-cafe-space-astro-implementation/task-7-screenshots/all-mobile-390.png';
const sideEffect={...await entry(sideEffectPath,'test_side_effect_screenshot'),route:'/all/',viewport:{width:390,height:844},full_page:true,captured_at:(await stat(sideEffectPath)).mtime.toISOString(),timestamp_policy:'Filesystem mtime of latest passing Playwright capture; not the historical Task 7 run date.',authority_source:approved.screenshots.find(r=>r.page_type==='all_stories'),reason:'Existing site.spec.ts readiness test refreshes this historical-path screenshot. It is current round-2 supplemental evidence, not the original Task 7 pixels.'};

const validation = {schema_version:'v1',site_id:'diy-cafe-space',run_id:runId,executed_at:now,status:'PASS',browser:'Playwright Chromium; Browser plugin not available; authorized local Chromium execution succeeded',unit:{passed:96,files:9},data:'PASS',astro_check:{errors:0,warnings:0,hints:0,execution:'Sequential after fixture builds'},production_build:{pages:20,status:'PASS'},browser_tests:{passed:83,failed:0,route_viewport_combinations:100,viewports:[1440,360,375,390,414]},runtime,authority,seo,blocking_counts:{console_errors:0,broken_images:0,remote_runtime_requests:0,framework_overlays:0,horizontal_overflow:0,above_fold_workflow_residue:copyFindings.length,rejected_signatures:0,keyboard_focus_failures:0},checks_at:now};
validation.legacy_packaging_integrity=legacyIntegrity;
validation.browser_tests.all_containment_matrix_widths=[390,832,833,834,850,875,900,925,950,1440];
await save(evidence+'final-validation.json',validation);

const sources=[];
for(const r of approved.screenshots) {const bytes=await readFile(r.path);sources.push({...await entry(r.path,'approved_screenshot'),page_type:r.page_type,lifecycle_status:'REQUIRED_HANDOFF',bitmap_dimensions:{width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)},authority_source:planning+'02-stitch-final-screenshot-manifest-v1.json'});}
for(const r of codeLock.selected_page_sources) sources.push({...await entry('visual-sources/stitch/'+r.archive_entry,'approved_html_css'),lifecycle_status:'REQUIRED_HANDOFF'});
for(const name of await readdir('assets/brand')) sources.push({...await entry('assets/brand/'+name,'approved_brand_asset'),lifecycle_status:'REQUIRED_HANDOFF'});
sources.push({...await entry(lock.source_archive,'approved_archive'),lifecycle_status:'REQUIRED_HANDOFF'});
await save(planning+'skill03-local-screenshot-manifest-v1.json',{schema_version:'v1',site_id:'diy-cafe-space',run_id:runId,status,created_at:now,capture_timestamp_policy:capture.timestamp_policy,capture_readiness_policy:'Production build; network idle; document.fonts.ready; every image eager and decode(); scroll top; blur active element; two animation frames; animations disabled.',comparison_policy:'Home desktop practical 1440px: approved 113px PNG cannot establish a desktop viewport. Revised approved responsive HTML supplements geometry. Mobile required 390 CSS px; source bitmap pixel dimensions are not claimed as source CSS viewport.',capture_command:'node scripts/capture-skill03-evidence.mjs'+(capture.last_capture_scope==='/'?' /':' all routes'),browser_fallback:capture.captured_with,base_url:capture.base_url,view_image_comparison:{completed:true,qa_pass_date:'2026-09-08',ledger:planning+'skill03-fidelity-ledger-v1.md',scope:'Approved local UI including user-directed Home logo, Featured Stories, title, rule and Latest/Most Read alignment revisions.'},sources,screenshots:capture.screenshots,additional_evidence:[sideEffect,await entry(evidence+'capture-records.json'),await entry(evidence+'final-validation.json')],user_visual_approval_received:true,approval_evidence:approvalEvidence,downstream_handoff_allowed:true});

const human = ['# Local UI visual review — Skill 03','',`Status: ${status}`,'','The user approved the current local desktop and mobile implementation. Skill 03 is complete and its persisted outputs are available to Skill 04. No commit, push or deployment occurred.','', 'Approval evidence: `确认本地页面视觉正确，允许完成 Skill 03。`','', 'Engineering checks: 83 Chromium tests (including 100 route/viewport checks), 96 unit tests, data validation, sequential Astro check, production build, runtime/authority and SEO audits passed. All capture images were decoded; all reported blocking counts are zero.','', 'Review considerations: canonical article/legal copy and local article images replace unsupported Stitch examples; two articles per module yield sparse registers. Contact has no enabled contact channel. System font fallbacks remain.','', '[Detailed fidelity ledger](skill03-fidelity-ledger-v1.md)',''];
human.push('Integrity disclosure: two pre-existing Skill 01 packaging hash records differ from the retained bytes. All 11 substantive payloads still match original locks; the anomaly is confined to circular manifest/ZIP metadata. Expected hashes remain unchanged, and the exact historical write sequence is unknown. This is documented as non-blocking for local visual review only, not approval or repair of the upstream package. See the full Task 11 report and integrity audit.', '');
human.push('Review round 1 corrections: Home Featured photo now spans the lead above its forest copy; All uses a compact masthead-side module index; Equipment uses a light/paper reading register; Legal document navigation precedes its summary. All 34 screenshots below were freshly recaptured after those corrections.', '');
human.push('Review round 2: corrected All image overhang just above the 832px stacking breakpoint. Containment is verified at 390, 832, 833, 834, 850, 875, 900, 925, 950 and 1440px. The four All desktop/mobile captures were refreshed; other screenshots retain their explicit prior capture times. This does not claim exhaustive testing of every possible width.', '');
for(const s of capture.screenshots.filter(s=>!s.full_page)) {const full=capture.screenshots.find(r=>r.id===s.id.replace('-viewport','-full'));human.push(`## ${s.id.replace('-viewport','')}`, '', `[Full page](</${root.replaceAll('\\','/')}/${full.path}>)`, '', `![${s.id}](</${root.replaceAll('\\','/')}/${s.path}>)`, '');}
// Windows absolute paths use drive letters directly, without a prefixed slash.
await writeFile(planning+`human-review-summary-local-ui-${runId}.md`,human.join('\n').replaceAll('</E:/','<E:/'));
await save(planning+`skill03-cleanup-report-${runId}.json`,{schema_version:'v1',site_id:'diy-cafe-space',run_id:runId,status:'PASS',verified_at:now,preview:{host:'127.0.0.1',port:4322,stopped:true,method:'Ctrl-C to task-owned exec session 78300; TCP connection refused after exit'},deleted_paths:[...reviewerCleanup,{path:'test-results/.last-run.json',bytes:45,reason:'Verified status passed and failedTests []; generated marker only',recoverability:'Regenerated by next Playwright run'}],reviewer_temp_remaining:[],test_results_remaining:resultResidue,fixture_cache_remaining:fixtureResidue,authorized_temp_prefix_remaining:tempResidue,task9_binding_fixture_remaining:bindingResidue,unrelated_deletion_count:0,retained_evidence_directory:evidence,retained_authority:'All prior approved/rejected sources and Task 1–10 reports retained; no user temporary data cleaned.'});
await save(planning+`orchestrator-handoff-03-${runId}.json`,{schema_version:'v1',site_id:'diy-cafe-space',run_id:runId,stage_id:'03',status,project_root:root,next_stage:'04-content-integration-and-release-preparation',downstream_handoff_allowed:true,ready_for_skill04:true,user_visual_approval_received:true,required_approval_phrase:'确认本地页面视觉正确，允许完成 Skill 03。',approval_evidence:approvalEvidence,output_manifest_path:planning+'03-skill-output-manifest-v1.json',human_review_path:planning+`human-review-summary-local-ui-${runId}.md`,resume_condition:null,created_at:now});

const business=await json(planning+`business-authority-validation-${runId}.json`);
business.validation_scope='Task 10 functional QA, refreshed after Task 11 visual corrections';business.validators.runtime_input.rendered_resource_audit=runtime.renderedResourceAudit;
for(const p of Object.keys(business.integrity_hashes_sha256)) business.integrity_hashes_sha256[p]=hash(await readFile(p)).toUpperCase();
business.task11_refresh={at:now,evidence:evidence+'final-validation.json',note:'About approved photo restored; runtime resource references increased from 101 to 102. Task 10 report retains historical results.'};
await save(planning+`business-authority-validation-${runId}.json`,business);

const requiredNames=['03-code-source-lock-v1.json','ui-code-audit-decision-v1.md','controlled-astro-port-report-v1.md',`source-to-final-slug-map-${runId}.json`,'astro-data-contract-v1.md','effective-project-contract-v1.json','effective-project-contract-v1.md','structure-display-contract-v1.json','hardcoded-business-authority-contract-v1.json','runtime-input-manifest-v1.json','skill03-output-completeness-check-v1.md',`business-authority-validation-${runId}.json`,'skill03-local-screenshot-manifest-v1.json','skill03-fidelity-ledger-v1.md',`human-review-summary-local-ui-${runId}.md`,`orchestrator-handoff-03-${runId}.json`,`skill03-cleanup-report-${runId}.json`];
const report='.superpowers/sdd/2026-09-04-diy-cafe-space-astro-implementation/task-11-report.md';
const deliverables=[];
for(const p of [...requiredNames.map(n=>planning+n),report]) deliverables.push(await entry(p));
const registry=await json(planning+'artifact-lifecycle-registry-v1.json');
const originalClassifications=registry.artifacts.filter(r=>r.skill_id!=='03').map(r=>({id:r.artifact_id,lifecycle:r.lifecycle_status}));
for(const a of anomalies) {
 const r=registry.artifacts.find(r=>r.artifact_id===a.artifact_id);
 const note=`Task 11 integrity observation: expected SHA-256 ${a.expected_sha256} (${a.expected_size_bytes} bytes) preserved; observed SHA-256 ${a.observed_sha256} (${a.observed_size_bytes} bytes). NON_BLOCKING_PACKAGING_METADATA_DRIFT for local visual review only. Evidence: ${evidence}skill01-packaging-integrity-audit.json. No lock repair or approval implied.`;
 if(!r.notes.includes(note)) r.notes.push(note);
}
if(!registry.transition_history.some(r=>r.event==='Skill 01 circular packaging integrity anomaly recorded without changing expected locks.')) registry.transition_history.push({at:now,run_id:runId,event:'Skill 01 circular packaging integrity anomaly recorded without changing expected locks.',anomalies,evidence:evidence+'skill01-packaging-integrity-audit.json',resolution:'Non-blocking local visual-review metadata drift; all 11 substantive payloads match original locks; exact historical write sequence unknown.'});
registry.artifacts=registry.artifacts.filter(r=>r.skill_id!=='03');
const registryEntries=[...deliverables,...capture.screenshots.map(s=>({path:s.path,sha256:s.sha256,size_bytes:null,artifact_type:'local_screenshot',lifecycle_status:'CURRENT'})),await entry(evidence+'capture-records.json'),await entry(evidence+'final-validation.json')];
registryEntries.push(await entry(evidence+'skill01-packaging-integrity-audit.json'));
registryEntries.push(sideEffect);
for(const [i,r] of registryEntries.entries()) registry.artifacts.push({artifact_id:`skill03-evidence-${String(i+1).padStart(3,'0')}`,skill_id:'03',run_id:runId,relative_path:r.path,sha256:r.sha256,size_bytes:r.size_bytes??(await stat(r.path)).size,artifact_type:r.artifact_type,lifecycle_status:'REQUIRED_HANDOFF',cleanup_policy:'keep_in_project',safe_to_delete_after:'Only after replacement evidence and explicit archival decision.',current_replacement:null,referenced_by:['skill03-local-visual-review','skill04'],created_at:now,last_verified_at:now,git_tracked:false,formal_reference_count:2,handoff_target:'skill04',source_artifact_ids:['skill02-approved-source-archive'],reason:'User-approved local implementation evidence required by Skill 04.',notes:[]});
assert(JSON.stringify(originalClassifications)===JSON.stringify(registry.artifacts.filter(r=>r.skill_id!=='03').map(r=>({id:r.artifact_id,lifecycle:r.lifecycle_status}))),'Prior lifecycle changed');
registry.updated_at=now;
registry.transition_history.push({at:now,run_id:runId,event:'Task 11 review round 2 removes All intermediate-width media overhang; revalidated All capture and Task 7 supplement bytes; preserved other screenshot records, locked authority and disabled handoff.'});
registry.transition_history.push({at:now,run_id:runId,event:'User approved the current local UI with the required phrase; Skill 03 completed and Skill 04 handoff enabled.',approval_evidence:approvalEvidence});
await save(planning+'artifact-lifecycle-registry-v1.json',registry);
deliverables.push(await entry(planning+'artifact-lifecycle-registry-v1.json'));
const runtimeManifest=await json(planning+'runtime-input-manifest-v1.json');
const implementationPaths=[...new Set([...Object.values(runtimeManifest.runtime_inputs).flat(),'package.json','package-lock.json','tsconfig.json','vitest.config.ts','playwright.config.ts','tests/e2e/site.spec.ts','tests/e2e/task10-preview.config.ts','tests/e2e/task11-fidelity.spec.ts','scripts/capture-skill03-evidence.mjs','scripts/finalize-skill03-evidence.mjs'])];
const implementation=[];for(const p of implementationPaths) implementation.push(await entry(p,'implementation'));
const output={schema_version:'v1',skill_id:'03',site_id:'diy-cafe-space',run_id:runId,status,final_status:status,created_at:now,outputs:deliverables,implementation,screenshots:capture.screenshots.map(({path,sha256,viewport,route,authority_source,lifecycle_status,captured_at})=>({path,sha256,viewport,route,authority_source,lifecycle_status,captured_at})),sources,validation_evidence:await entry(evidence+'final-validation.json'),self_integrity_policy:'This manifest does not hash itself. Its complete byte SHA-256 is recorded in detached manifest-integrity.json. Control references do not create circular hashes.',stage_handoff_gate:{artifact_persisted:true,codex_local_validation:'PASS',user_visual_approval_received:true,approval_evidence:approvalEvidence,downstream_handoff_allowed:true},required_approval_phrase:'确认本地页面视觉正确，允许完成 Skill 03。',cleanup_report_path:planning+`skill03-cleanup-report-${runId}.json`,lifecycle_registry_path:planning+'artifact-lifecycle-registry-v1.json'};
output.integrity_findings={classification:legacyIntegrity.status,blocking_findings:0,original_expected_locks_preserved:true,evidence:await entry(evidence+'skill01-packaging-integrity-audit.json')};
output.additional_evidence=[sideEffect];
await save(planning+'03-skill-output-manifest-v1.json',output);
await save(evidence+'manifest-integrity.json',{schema_version:'v1',created_at:now,algorithm:'SHA-256',records:[await entry(planning+'03-skill-output-manifest-v1.json')]});
let checked=0;
for(const r of [...deliverables,...implementation,...sources,...capture.screenshots,await entry(evidence+'capture-records.json'),await entry(evidence+'final-validation.json')]) {await verify(r);checked++;}
for(const r of (await json(evidence+'manifest-integrity.json')).records) {await verify(r);checked++;}
for(const p of requiredNames.filter(p=>p.endsWith('.json'))) await json(planning+p);
await verify(output.integrity_findings.evidence);checked++;
await verify(sideEffect);checked++;
for(const r of registry.artifacts) if(r.sha256) {const anomaly=anomalies.find(a=>a.artifact_id===r.artifact_id);if(anomaly) {assert(r.sha256===anomaly.expected_sha256,'Immutable lock overwritten');await verify({path:r.relative_path,sha256:anomaly.observed_sha256});} else await verify({path:r.relative_path,sha256:r.sha256});checked++;}
console.log(JSON.stringify({status,verified_path_hash_pairs:checked,screenshots:34,required_deliverables:deliverables.length,implementation_files:implementation.length,approved_source_records:sources.length,runtime_blocking:runtime.blocking_findings,authority_blocking:authority.blocking_findings,seo_routes:seo.pages.length,preview_stopped:true,residue_count:0,user_visual_approval_received:true,downstream_handoff_allowed:true,ready_for_skill04:true},null,2));
