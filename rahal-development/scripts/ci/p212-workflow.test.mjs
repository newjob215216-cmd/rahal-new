import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { validateP212Workflow } from './p212_workflow.mjs';
const require = createRequire(import.meta.url);
const yamlDir = fs.readdirSync('node_modules/.pnpm').find(n => /^yaml@2\./.test(n));
const YAML = require(path.resolve('node_modules/.pnpm', yamlDir, 'node_modules/yaml'));
const doc = YAML.parse(fs.readFileSync('.github/workflows/rahal-p212-validation.yml', 'utf8'));
test('actual existing dedicated workflow passes without broadening Development trigger policy', () => {
  assert.equal(validateP212Workflow(doc).groups, 16);
});
test('unsafe trigger, action, permissions, credential, runtime, omission and evidence mutations are refused', () => {
  const changes = [
    d => { d.on.push.branches = ['main']; },
    d => { d.permissions.contents = 'write'; },
    d => { d.jobs.validation.steps[0].with['persist-credentials'] = true; },
    d => { d.jobs.validation.steps[0].uses = 'actions/checkout@main'; },
    d => { d.jobs.validation.steps[2].with['node-version'] = '22'; },
    d => { d.jobs.validation.strategy.matrix.group.pop(); },
    d => { d.jobs.validation.steps.at(-1).with.path += '**/*.so\n'; },
    d => { d.jobs.validation.env = { TOKEN: '${{ secrets.TEST }}' }; },
    d => { d.jobs.aggregate.permissions.contents = 'write'; },
    d => { d.jobs.aggregate.if = 'always()'; },
    d => { d.jobs.validation.steps[3].run = 'pnpm install'; },
  ];
  for (const mutate of changes) {
    const copy = structuredClone(doc); mutate(copy);
    assert.throws(() => validateP212Workflow(copy), /P212_WORKFLOW/);
  }
});
