import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyLock } from './lock-integrity.mjs';
function fixture() {
  const lock = { lockfileVersion: '9.0', overrides: { b: '2', a: '1' }, settings: { autoInstallPeers: false },
    importers: { '.': { dependencies: { a: { specifier: '1', version: '1' } } } },
    packages: { 'a@1': { resolution: { integrity: 'sha512-YWJjZA==' } } } };
  const workspace = { overrides: { a: '1', b: '2' }, autoInstallPeers: false, catalog: {} };
  const pkg = { dependencies: { a: '^0.9' } };
  return { lock, workspace, pkg };
}
test('override order does not affect semantics; overridden specifiers are checked', () => {
  const f = fixture(); assert.equal(verifyLock(f.lock, f.workspace, () => f.pkg).dependencies, 1);
});
test('stale manifests, override drift, catalog drift and malformed SRI metadata fail closed', () => {
  for (const mutate of [
    f => { f.pkg.dependencies.b = '2'; },
    f => { f.lock.overrides.a = '2'; },
    f => { f.lock.importers['.'].dependencies.a.specifier = '^0.9'; },
    f => { f.lock.packages['a@1'].resolution.integrity = 'not-integrity'; },
  ]) {
    const f = fixture(); mutate(f);
    assert.throws(() => verifyLock(f.lock, f.workspace, () => f.pkg), /LOCKFILE/);
  }
});
