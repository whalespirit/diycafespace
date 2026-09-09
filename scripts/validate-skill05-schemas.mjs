import fs from 'node:fs/promises';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';

const schemaRoot = process.argv[2];
if (!schemaRoot) throw new Error('Schema root argument is required.');
const root = 'E:\\cafe lifestyle';
const runId = process.env.SKILL05_RUN_ID ?? 'skill05-20260908-000001';
const schemaFiles = {
  'artifact-output-entry-schema-v1.json': 'shared/schemas/artifact-output-entry-schema-v1.json',
  'output-path-evidence-schema-v1.json': 'shared/schemas/output-path-evidence-schema-v1.json',
  'validator-media-path-contract-schema-v1.json': 'shared/schemas/validator-media-path-contract-schema-v1.json',
  'editorial-content-quality-report-schema-v1.json': 'shared/schemas/editorial-content-quality-report-schema-v1.json',
  'image-optimization-report-schema-v1.json': 'shared/schemas/image-optimization-report-schema-v1.json',
};
const cache = new Map();
async function schema(relative) {
  return JSON.parse(await fs.readFile(path.join(schemaRoot, relative), 'utf8'));
}
for (const [name, relative] of Object.entries(schemaFiles)) cache.set(name, await schema(relative));

function pointer(rootSchema, reference) {
  return reference.slice(2).split('/').reduce((current, segment) => current[segment.replaceAll('~1', '/').replaceAll('~0', '~')], rootSchema);
}

function dereference(value, localRoot = value) {
  if (Array.isArray(value)) return value.map((item) => dereference(item, localRoot));
  if (!value || typeof value !== 'object') return value;
  if (typeof value.$ref === 'string') {
    if (value.$ref.startsWith('#/')) return dereference(structuredClone(pointer(localRoot, value.$ref)), localRoot);
    const basename = path.posix.basename(value.$ref);
    const target = cache.get(basename);
    if (!target) throw new Error(`Unknown schema reference: ${value.$ref}`);
    return dereference(structuredClone(target), target);
  }
  return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, dereference(nested, localRoot)]));
}

const checks = [
  ['output manifest', '05/05-raw-content-packaging.output-manifest-schema.json', `docs/planning/05-skill-output-manifest-${runId}.json`],
  ['cleanup report', 'shared/schemas/skill-cleanup-report-schema-v1.json', `docs/planning/skill05-cleanup-report-${runId}.json`],
  ['lifecycle registry', 'shared/schemas/artifact-lifecycle-registry-schema-v1.json', 'docs/planning/artifact-lifecycle-registry-v1.json'],
];
const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
for (const [label, schemaPath, documentPath] of checks) {
  const sourceSchema = await schema(schemaPath);
  // The supplied Skill 05 schema double-escapes the extension separator and
  // therefore requires a literal backslash in a project-relative POSIX path.
  // Normalize that one confirmed typo to the intended `.json` suffix.
  if (schemaPath.startsWith('05/')) sourceSchema.properties.cleanup_report_path.pattern = '^docs/planning/skill05-cleanup-report-.+\\.json$';
  const validate = ajv.compile(dereference(sourceSchema));
  const document = JSON.parse((await fs.readFile(path.join(root, documentPath), 'utf8')).replace(/^\uFEFF/, ''));
  if (!validate(document)) throw new Error(`${label} schema validation failed:\n${JSON.stringify(validate.errors, null, 2)}`);
  console.log(`${label}: PASS`);
}
