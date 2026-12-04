/** Static validation of the existing dedicated non-production workflow.
 * No YAML execution, Actions trigger, credentials, Git writes or deployment. */
export const P212_GROUPS = ['source', 'guardian', 'reader', 'host-abi', 'types', 'node', 'sqlite',
  'r39', 'storage', 'ownership', 'mapping', 'provider', 'r5', 'sanitizers', 'threads', 'static'];
const prefix = 'ci/p212-u2-validation-';
const condition = "startsWith(github.ref, 'refs/heads/" + prefix + "')";
const actions = {
  'actions/checkout': '11d5960a326750d5838078e36cf38b85af677262',
  'actions/setup-node': '49933ea5288caeca8642d1e84afbd3f7d6820020',
  'pnpm/action-setup': 'b906affcce14559ad1aafd4ab0e942779e9f58b1',
  'actions/upload-artifact': 'ea165f8d65b6e75b540449e92b4886f43607fa02',
  'actions/download-artifact': 'd3f86a106a0bac45b974a628896c90dbdf5c8093',
};
function assert(ok, message) { if (!ok) throw Error('P212_WORKFLOW_' + message); }
function equal(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function inspectSteps(job) {
  assert(Array.isArray(job.steps) && job.steps.length > 0, 'STEPS');
  for (const step of job.steps) {
    assert(!step.env && !step.shell && !step['working-directory'], 'STEP_OVERRIDE');
    assert(!(step.run && step.uses), 'RUN_USES_CONFLICT');
    if (step.uses) {
      const [name, sha, ...extra] = step.uses.split('@');
      assert(!extra.length && actions[name] === sha, 'UNPINNED_ACTION');
      if (name === 'actions/checkout') assert(step.with?.['persist-credentials'] === false, 'CHECKOUT_CREDENTIALS');
      if (name === 'actions/setup-node') assert(String(step.with?.['node-version']) === '26.13.0', 'NODE_PIN');
      if (name === 'pnpm/action-setup') assert(step.with?.version === '10.26.1' &&
        step.with?.run_install === false, 'PNPM_PIN');
      if (name === 'actions/upload-artifact') assert(step.if === 'always()' &&
        step.with?.['retention-days'] === 7 && step.with?.['include-hidden-files'] === false &&
        step.with?.['if-no-files-found'] === 'error', 'UPLOAD');
    }
    assert(!JSON.stringify(step).includes('secrets.'), 'SECRET_REFERENCE');
  }
}
export function validateP212Workflow(doc) {
  assert(equal(Object.keys(doc.on).sort(), ['push', 'workflow_dispatch']) &&
    equal(doc.on.push, { branches: [prefix + '*'] }), 'NONPRODUCTION_TRIGGER');
  assert(equal(doc.permissions, { contents: 'read' }), 'PERMISSIONS');
  assert(equal(doc.concurrency, { group: 'p212-validation-${{ github.ref }}', 'cancel-in-progress': false }), 'CONCURRENCY');
  assert(equal(Object.keys(doc.jobs).sort(), ['aggregate', 'validation']), 'JOB_INVENTORY');
  const v = doc.jobs.validation, a = doc.jobs.aggregate;
  assert(v.if === condition && a.if === 'always() && ' + condition, 'BRANCH_FENCE');
  assert(v['runs-on'] === 'ubuntu-24.04' && v['timeout-minutes'] === 25 &&
    a['runs-on'] === 'ubuntu-24.04' && a['timeout-minutes'] === 5, 'RUNNER');
  assert(!v.permissions && !v.services && !v.env && !a.env && !a.services && !v.uses && !a.uses, 'CREDENTIAL_OR_SERVICE');
  assert(v.strategy?.['fail-fast'] === false && equal(v.strategy.matrix, { group: P212_GROUPS }), 'GROUPS');
  assert(a.needs === 'validation' && equal(a.permissions, { contents: 'read', actions: 'read' }), 'AGGREGATE');
  inspectSteps(v); inspectSteps(a);
  const runs = v.steps.filter(s => s.run).map(s => s.run.replace(/\s+/g, ' ').trim());
  assert(equal(runs, [
    'pnpm install --frozen-lockfile --ignore-scripts',
    'python3 -B -m scripts.p212.verification.bootstrap --out generated-artifacts/p212-sdk',
    "python3 -B -m scripts.p212.verification.run '${{ matrix.group }}' --out 'generated-artifacts/p212-validation/${{ matrix.group }}'",
  ]), 'VALIDATION_COMMANDS');
  assert(v.steps.length === 7 && v.steps[0].with?.['fetch-depth'] === 0, 'VALIDATION_STEPS');
  const aruns = a.steps.filter(s => s.run).map(s => s.run.replace(/\s+/g, ' ').trim());
  assert(equal(aruns, [
    'python3 -B -m scripts.p212.verification.run aggregate --inputs generated-artifacts/p212-hosted-evidence --out generated-artifacts/p212-hosted-evidence/aggregate.json',
  ]) && a.steps.length === 4, 'AGGREGATE_COMMAND');
  assert(a.steps[1].uses === 'actions/download-artifact@' + actions['actions/download-artifact'] &&
    equal(a.steps[1].with, {
      pattern: 'p212-*-${{ github.run_id }}-${{ github.run_attempt }}',
      path: 'generated-artifacts/p212-hosted-evidence',
    }), 'SAME_RUN_EVIDENCE_DOWNLOAD');
  const upload = v.steps.at(-1);
  assert(upload.uses === 'actions/upload-artifact@' + actions['actions/upload-artifact'] &&
    upload.with.path === [
      'generated-artifacts/p212-validation/${{ matrix.group }}/**/*.json',
      'generated-artifacts/p212-validation/${{ matrix.group }}/**/*.stdout',
      'generated-artifacts/p212-validation/${{ matrix.group }}/**/*.stderr',
      'generated-artifacts/p212-validation/${{ matrix.group }}/**/*.d',
      'generated-artifacts/p212-validation/${{ matrix.group }}/**/*.su',
      '',
    ].join('\n'), 'RAW_EVIDENCE_ALLOWLIST');
  return { groups: P212_GROUPS.length, source: 'CURRENT_YAML_NOT_HOSTED_EXECUTION' };
}
