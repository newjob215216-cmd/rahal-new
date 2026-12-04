import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync, openSync, closeSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { proposedPolicy } from './sqlite.node.test.ts';
import { readV2InspectionFileIdentities, V2_CATALOG_SOURCE_FLOORS, type V2SqliteLimits } from './sqlite.node.ts';
import { inspectV2OwnershipFixture, startV2OwnershipFixtureWorker, withV2OwnershipFixture,
  type V2FixtureWorker } from './storeOwnership.node.ts';

const helper = process.env.RAHAL_V2_FIXTURE_LEASE_HELPER!;
const limits = {
  length: 262144, sqlLength: 65536, column: V2_CATALOG_SOURCE_FLOORS.column,
  exprDepth: 1000, compoundSelect: 500, vdbeOp: 250000000, functionArg: 1000,
  attach: 0, likePatternLength: 50000, variableNumber: 32766, triggerDepth: 1000,
} satisfies V2SqliteLimits;
const policy = { ...proposedPolicy, maxInspectionSnapshotBytes: 2 ** 20, maxInspectionScratchBytes: 2 ** 21,
  maxInspectionOutputBytes: 2 ** 20, inspectionScratchAllowanceBytes: 65536,
  inspectionBudgetMs: 5000, inspectionLeaseBudgetMs: 10000 };

function workers() {
  const children = new Set<V2FixtureWorker>();
  return {
    start(...args: Parameters<typeof startV2OwnershipFixtureWorker>) {
      const child = startV2OwnershipFixtureWorker(...args);
      children.add(child);
      child.once('close', () => children.delete(child));
      return { child, message: once(child, 'message').then(([msg]) => msg) };
    },
    async clean() {
      await Promise.all([...children].map(async child => {
        const closed = once(child, 'close');
        child.kill('SIGKILL');
        await closed;
      }));
    },
  };
}
async function command(child: V2FixtureWorker, value: string) {
  const reply = once(child, 'message');
  child.send(value);
  return (await reply)[0];
}
async function stop(child: V2FixtureWorker, kill = false) {
  const closed = once(child, 'close');
  if (kill) child.kill('SIGKILL');
  else assert.deepEqual(await command(child, 'close'), { closed: true });
  const [code, signal] = await closed;
  assert.deepEqual([code, signal], kill ? [null, 'SIGKILL'] : [0, null]);
}

test('u2-a16: real shared connection blocks exclusive; close, timeout and kernel death order', { timeout: 15000 }, async () => {
  await withV2OwnershipFixture(helper, async binding => {
    const w = workers();
    try {
      const seed = w.start({ mode: 'seed', binding, timeout: 0 });
      assert.equal((await seed.message).held, 'seed');
      await stop(seed.child);
      const a = w.start({ mode: 'shared', binding, timeout: 0 });
      assert.deepEqual(await a.message, { held: 'shared', version: 2 });
      assert.equal((await command(a.child, 'checkpoint')).checkpoint.busy, 0);
      const first = w.start({ mode: 'exclusive', binding, timeout: 30 });
      assert.match((await first.message).error, /LEASE_TIMEOUT/);
      const b = w.start({ mode: 'exclusive', binding, timeout: 4000 });
      let obtained = false;
      void b.message.then(() => { obtained = true; });
      await new Promise(resolve => setTimeout(resolve, 150));
      assert.equal(obtained, false);
      await stop(a.child);
      assert.equal((await b.message).held, 'exclusive');
      const blocked = w.start({ mode: 'shared', binding, timeout: 30 });
      assert.match((await blocked.message).error, /LEASE_TIMEOUT/);
      await stop(b.child, true);
      const afterDeath = w.start({ mode: 'shared', binding, timeout: 1000 });
      assert.equal((await afterDeath.message).held, 'shared');
      assert.match((await command(afterDeath.child, 'uncertain')).error, /FIXTURE_CLOSE_UNCERTAIN/);
      assert.match((await command(afterDeath.child, 'close')).error, /V2_OWNER_UNAVAILABLE/);
      // The failed close does not permit takeover of the existing OS lock.
      assert.match((await w.start({ mode: 'exclusive', binding, timeout: 30 }).message).error, /LEASE_TIMEOUT/);
      await stop(afterDeath.child, true);
      const final = w.start({ mode: 'exclusive', binding, timeout: 1000 });
      assert.equal((await final.message).held, 'exclusive');
      await stop(final.child);
    } finally { await w.clean(); }
  });
});

test('u2-a16: stable lock inode rejects duplicate creation, symlink and replacement', { timeout: 10000 }, async () => {
  await withV2OwnershipFixture(helper, async binding => {
    const w = workers();
    const lock = join(binding.root, 'v2-store.lock');
    const old = lock + '.old';
    try {
      assert.throws(() => w.start({ mode: 'exclusive', binding: { ...binding }, timeout: 0 }), /BOOTSTRAP_REQUIRED/);
      assert.throws(() => openSync(lock, 'wx', 0o600), { code: 'EEXIST' });
      const a = w.start({ mode: 'exclusive', binding, timeout: 0 });
      assert.equal((await a.message).held, 'exclusive');
      renameSync(lock, old);
      symlinkSync(old, lock);
      assert.match((await w.start({ mode: 'shared', binding, timeout: 0 }).message).error, /LEASE_IDENTITY/);
      rmSync(lock);
      closeSync(openSync(lock, 'wx', 0o600));
      assert.match((await w.start({ mode: 'exclusive', binding, timeout: 0 }).message).error, /LEASE_IDENTITY/);
      assert.match((await command(a.child, 'close')).error, /LEASE_IDENTITY/);
      rmSync(lock);
      renameSync(old, lock);
      assert.match((await w.start({ mode: 'exclusive', binding, timeout: 30 }).message).error, /LEASE_TIMEOUT/);
      await stop(a.child, true);
      const b = w.start({ mode: 'exclusive', binding, timeout: 0 });
      assert.equal((await b.message).held, 'exclusive');
      await stop(b.child);
    } finally { await w.clean(); }
  });
});

test('u2-a16: exclusive capture preserves crash WAL, backs up Scratch and runs isolated preflight', { timeout: 20000 }, async t => {
  await withV2OwnershipFixture(helper, async binding => {
    const w = workers();
    try {
      const seeded = w.start({ mode: 'seed', binding, timeout: 0 });
      assert.equal((await seeded.message).held, 'seed');
      await stop(seeded.child, true);
      const main = join(binding.root, 'catalog.sqlite');
      const before = readV2InspectionFileIdentities(main);
      assert.ok(before.wal && before.wal.bytes > 0n && before.shm && before.shm.bytes > 0n);
      const receipt = await inspectV2OwnershipFixture(binding, policy, limits);
      t.diagnostic(JSON.stringify(receipt));
      assert.deepEqual(readV2InspectionFileIdentities(main), before);
      assert.ok(receipt.envelope.logicalFileBytes > Number(before.main.bytes));
      assert.equal(receipt.preflight.nativeMaterialization, 'REFUSED');
      assert.equal(receipt.preflight.schemaLimitExposed, false);
      assert.equal(receipt.preflight.arrayScalarSmoke, true);
      assert.deepEqual(receipt.preflight.limitReadbacks, limits);
      assert.equal(receipt.scratchCleaned, true);
      assert.equal(receipt.preserved, true);
      await assert.rejects(inspectV2OwnershipFixture(binding, { ...policy, maxInspectionSnapshotBytes: 1 }, limits),
        /INSPECTION_SNAPSHOT_LIMIT/);
      await assert.rejects(inspectV2OwnershipFixture(binding, policy, { ...limits, attach: 11 }),
        /V2_INSPECTOR_REFUSED/);
      assert.deepEqual(readV2InspectionFileIdentities(main), before);
      writeFileSync(main + '-journal', 'not authorized', { mode: 0o600 });
      await assert.rejects(inspectV2OwnershipFixture(binding, policy, limits), /ROLLBACK_JOURNAL_PRESENT/);
      assert.ok(existsSync(main + '-journal'));
      rmSync(main + '-journal');
      const final = w.start({ mode: 'exclusive', binding, timeout: 0 });
      assert.equal((await final.message).held, 'exclusive');
      await stop(final.child);
    } finally { await w.clean(); }
  });
});
