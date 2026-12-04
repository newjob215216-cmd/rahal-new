import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign, verify } from 'node:crypto';
import { appendFileSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  decodeSettlement, encodeSettlement, signaturePayload, settlementHash,
  type SettlementRecord, SETTLEMENT_PHASES,
} from '../../artifacts/rahal/lib/rawEvidence/persistence/rootSettlementCodec.node.ts';
import {
  RootSettlementRecovery, type SettlementHead, type SettlementCarrier,
} from '../../artifacts/rahal/lib/rawEvidence/persistence/rootSettlementRecovery.node.ts';
import { FileSettlementFixture, FIXTURE_HEAD } from './fixtures/settlementCarrier.fixture.ts';
const H = 'a'.repeat(64);
function record(head: SettlementHead, phase = 0): SettlementRecord {
  return {
    format: 'RAHAL_R39_ROOT_SETTLEMENT_EVIDENCE', version: '1',
    phase: SETTLEMENT_PHASES[phase], operationId: 'fixture-operation',
    sequence: String(BigInt(head.sequence) + 1n), previousEvidenceHash: phase ? head.hash : 'GENESIS',
    scope: {
      systemId: 'rahal', environmentId: 'disposable', namespaceId: 'root-test',
      generation: '1', epoch: '1', rootReservationId: '11', rootObjectId: '12',
      rootDevice: '13', rootInode: '14', rootMountId: '15',
      parentDevice: '13', parentInode: '16', parentMountId: '15',
      sourcePlanHash: H, sourceManifestHash: H, runtimeHash: H, engineHash: H,
    },
    checkpoint: { kind: 'ACCEPTED', baseSequence: '1', baseHash: H,
      referenceSequence: '1', referenceHash: H, resourceSequence: '1' },
    head: { authorityId: head.authorityId, previousHeadHash: head.hash, expectedHeadHash: head.hash,
      fenceId: head.fenceId, fenceEpoch: head.fenceEpoch },
    carrier: { authorityId: 'fixture-independent', objectId: '21', reservationId: '22', reservationEvidenceHash: H },
    holders: phase ? { kind: 'VERIFIED', witnessId: 'fixture-witness', witnessHash: H,
      verifierId: 'fixture-verifier', verifierSourceHash: H, queryHash: H,
      admissionFenceId: head.fenceId, admissionFenceEpoch: head.fenceEpoch } : { kind: 'PENDING' },
    provider: { kind: phase >= 2 ? 'VERIFIED_RELEASE' : 'PENDING', providerId: 'fixture-provider',
      volumeId: 'fixture-volume', reservationId: '31', releaseOperationId: 'stable-release-op',
      reservationEvidenceHash: H, ...(phase >= 2 ? { releaseEvidenceId: 'fixture-release',
        releaseEvidenceHash: H, verificationEvidenceId: 'fixture-verification', verificationEvidenceHash: H } : {}) },
    authentication: { issuerId: 'fixture-issuer', keyId: 'ephemeral-ed25519',
      algorithmId: 'fixture-only-ed25519', signatureEvidenceId: 'fixture-signature' },
  };
}
function setup(t: TestContext) {
  const carrier = FileSettlementFixture.create();
  t.after(() => rmSync(carrier.directory, { recursive: true, force: true }));
  const keys = generateKeyPairSync('ed25519'), signatures = new Map<string, Buffer>();
  let authentic = true, preconditions = true, held = 0;
  const trust = {
    verifyHead: async () => authentic,
    verifySignature: async (r: SettlementRecord, payload: Uint8Array) => {
      const signature = signatures.get(settlementHash(encodeSettlement(r)));
      return !!signature && verify(null, payload, keys.publicKey, signature);
    },
    verifyPrerequisites: async () => preconditions,
  };
  const workspace = { async use<T>(_purpose: string, run: () => Promise<T>) {
    held++; try { return await run(); } finally { held--; }
  } };
  const controller = (c: SettlementCarrier = carrier) => new RootSettlementRecovery(c, trust, workspace);
  function signed(r: SettlementRecord) {
    const bytes = encodeSettlement(r);
    signatures.set(settlementHash(bytes), sign(null, signaturePayload(r), keys.privateKey));
    return bytes;
  }
  return { carrier, signed, controller, trust,
    unauthenticate() { authentic = false; }, refusePrerequisites() { preconditions = false; },
    held: () => held };
}
test('canonical codec rejects duplicate keys, unknown fields, truncation, numeric tokens and noncanonical data', () => {
  const r = record(FIXTURE_HEAD), bytes = encodeSettlement(r), text = Buffer.from(bytes).toString();
  assert.deepEqual(decodeSettlement(bytes), r);
  const corrupt = [
    text.replace('"version":"1"', '"version":"1","version":"1"'),
    text.replace('"version":"1"', '"version":1'),
    text.replace('"version":"1"', '"version":"2"'),
    text.replace('"epoch":"1"', '"epoch":"01"'),
    text.replace('"epoch":"1"', '"epoch":"18446744073709551616"'),
    text.replace('"runtimeHash":"' + H + '"', '"runtimeHash":"bad"'),
    text.replace('"operationId":"fixture-operation"', '"operationId":"https://credential@bad"'),
    text.replace('"operationId":"fixture-operation"', '"operationId":"\\u0066ixture-operation"'),
    text.replace('{', '{"unknown":true,'), text + ' ', text.slice(0, -1),
  ];
  for (const item of corrupt) assert.throws(() => decodeSettlement(Buffer.from(item)));
  assert.throws(() => decodeSettlement(new Uint8Array(65_537)));
  assert.throws(() => decodeSettlement(Uint8Array.from([0xef, 0xbb, 0xbf, ...bytes])));
});
test('four file-backed phases survive reopen, lost ACK and idempotent replay without release or refund', async t => {
  const s = setup(t);
  const originals = [];
  for (let phase = 0; phase < 4; phase++) {
    const head = await s.carrier.readHead(), bytes = s.signed(record(head, phase)); originals.push(bytes);
    s.carrier.loseNextAcknowledgment = true;
    const result = await s.controller().prepare(bytes, head);
    assert.equal(result.disposition, 'RECORDED_DEVELOPMENT_ONLY');
    const reopened = new FileSettlementFixture(s.carrier.directory);
    assert.deepEqual(await reopened.original(settlementHash(bytes)), bytes);
    assert.equal((await s.controller(reopened).prepare(bytes, head)).disposition, 'ALREADY_RECORDED');
  }
  const final = await s.carrier.readHead();
  const replay = await s.controller().reconcile('fixture-operation', 'SETTLED', record(FIXTURE_HEAD).scope, final);
  assert.equal(replay.disposition, 'VERIFIED_NONDESTRUCTIVE_REPLAY');
  assert.equal('terminalAuthorization' in replay && replay.terminalAuthorization, false);
  assert.equal(s.held(), 0);
  const path = join(s.carrier.directory, 'records'), before = readFileSync(path);
  await s.controller().reconcile('fixture-operation', 'INTENT', record(FIXTURE_HEAD).scope, FIXTURE_HEAD);
  assert.deepEqual(readFileSync(path), before);
});
test('signatures, actual prerequisite verification and authenticated Head fail closed before append', async t => {
  const s = setup(t), r = record(FIXTURE_HEAD);
  await assert.rejects(s.controller().prepare(encodeSettlement(r), FIXTURE_HEAD), /SIGNATURE/);
  const bytes = s.signed(r);
  s.refusePrerequisites();
  await assert.rejects(s.controller().prepare(bytes, FIXTURE_HEAD), /PREREQUISITES/);
  s.unauthenticate();
  await assert.rejects(s.controller().reconcile(r.operationId, 'INTENT', r.scope, FIXTURE_HEAD), /HEAD_AUTHENTICATION/);
  assert.equal((await s.carrier.readHead()).sequence, '0');
});
test('production interface cannot append even with synthetically accepted trust', async t => {
  const s = setup(t); let attempted = false;
  const c: SettlementCarrier = {
    mode: 'PRODUCTION_INTERFACE',
    readHead: () => s.carrier.readHead(), lookup: (...a) => s.carrier.lookup(...a),
    original: h => s.carrier.original(h),
    async append() { attempted = true; },
  };
  await assert.rejects(s.controller(c).prepare(s.signed(record(FIXTURE_HEAD)), FIXTURE_HEAD),
    /PRODUCTION_ACTIVATION_NOT_AUTHORIZED/);
  assert.equal(attempted, false);
});
test('phase skipping, duplicate conflict, wrong scope, stale head and provider operation mutation are quarantined', async t => {
  const s = setup(t), first = record(FIXTURE_HEAD), bytes = s.signed(first);
  await s.controller().prepare(bytes, FIXTURE_HEAD);
  const head = await s.carrier.readHead();
  const skipped = record(head, 2);
  await assert.rejects(s.controller().prepare(s.signed(skipped), head), /PREDECESSOR_MISSING/);
  const conflict = { ...first, checkpoint: { ...first.checkpoint, baseHash: 'b'.repeat(64) } };
  await assert.rejects(s.controller().prepare(s.signed(conflict), FIXTURE_HEAD), /DUPLICATE_CONFLICT/);
  const wrongScope = record(head, 1); wrongScope.scope = { ...wrongScope.scope, namespaceId: 'other' };
  await assert.rejects(s.controller().prepare(s.signed(wrongScope), head), /CROSS_SCOPE/);
  const wrongProvider = record(head, 1); wrongProvider.provider = { ...wrongProvider.provider, releaseOperationId: 'new-op' };
  await assert.rejects(s.controller().prepare(s.signed(wrongProvider), head), /PROVIDER_IDENTITY/);
  const stale = record(FIXTURE_HEAD, 1);
  await assert.rejects(s.controller().prepare(s.signed(stale), FIXTURE_HEAD), /STALE_HEAD/);
  await assert.rejects(s.controller().reconcile(first.operationId, 'INTENT', { ...first.scope, namespaceId: 'other' }, head), /CROSS_SCOPE/);
  await assert.rejects(s.controller().reconcile(first.operationId, 'INTENT', first.scope,
    { ...head, sequence: '2' }), /ROLLBACK/);
});
test('partial durable frame is retained and never interpreted as absent or rolled back', async t => {
  const s = setup(t), bytes = s.signed(record(FIXTURE_HEAD));
  await s.controller().prepare(bytes, FIXTURE_HEAD);
  const path = join(s.carrier.directory, 'records');
  appendFileSync(path, '{"incomplete":');
  const corrupted = readFileSync(path);
  await assert.rejects(s.controller().reconcile('fixture-operation', 'INTENT', record(FIXTURE_HEAD).scope, FIXTURE_HEAD),
    /TRUNCATED_QUARANTINE/);
  assert.deepEqual(readFileSync(path), corrupted);
});
test('fresh authenticated Head cannot roll back or replace a recorded fence', async t => {
  const s = setup(t), r = record(FIXTURE_HEAD), bytes = s.signed(r);
  await s.controller().prepare(bytes, FIXTURE_HEAD);
  const realHead = await s.carrier.readHead();
  const c: SettlementCarrier = {
    mode: 'DEVELOPMENT_ONLY', readHead: async () => ({ ...realHead, fenceEpoch: '2', fenceId: 'replacement' }),
    original: h => s.carrier.original(h), lookup: (...args) => s.carrier.lookup(...args),
    append: (...args) => s.carrier.append(...args),
  };
  await assert.rejects(s.controller(c).reconcile(r.operationId, 'INTENT', r.scope, FIXTURE_HEAD), /STALE_FENCE/);
});
test('replay retains the verified rollback floor across every later authenticated Head read', async t => {
  const s = setup(t); let intentHead: SettlementHead | undefined;
  for (let phase = 0; phase < 4; phase++) {
    const head = await s.carrier.readHead();
    await s.controller().prepare(s.signed(record(head, phase)), head);
    if (!phase) intentHead = await s.carrier.readHead();
  }
  const settled = await s.carrier.readHead(); let reads = 0;
  const regressing: SettlementCarrier = {
    mode: 'DEVELOPMENT_ONLY',
    async readHead() { return reads++ === 0 ? settled : intentHead!; },
    original: h => s.carrier.original(h), lookup: (...a) => s.carrier.lookup(...a),
    append: (...a) => s.carrier.append(...a),
  };
  await assert.rejects(s.controller(regressing).reconcile('fixture-operation', 'INTENT',
    record(FIXTURE_HEAD).scope, settled), /ROLLBACK/);
  assert.equal(reads, 2);
  reads = 0;
  await assert.rejects(s.controller(regressing).prepare(s.signed(record(FIXTURE_HEAD)), settled), /ROLLBACK/);
});
test('parallel CAS cannot append two different INTENT records or change original bytes', async t => {
  const s = setup(t), a = s.signed(record(FIXTURE_HEAD)), second = record(FIXTURE_HEAD);
  second.operationId = 'competing-operation';
  const b = s.signed(second);
  const results = await Promise.allSettled([
    s.controller().prepare(a, FIXTURE_HEAD), s.controller().prepare(b, FIXTURE_HEAD),
  ]);
  assert.equal(results.filter(x => x.status === 'fulfilled').length, 1);
  assert.equal((await s.carrier.readHead()).sequence, '1');
  const saved = readFileSync(join(s.carrier.directory, 'records'));
  assert.ok(saved.equals(Buffer.concat([a, Buffer.from('\n')])) || saved.equals(Buffer.concat([b, Buffer.from('\n')])));
});
test('carrier mutation and pre-commit crash never confirm a different original', async t => {
  const s = setup(t), bytes = s.signed(record(FIXTURE_HEAD));
  const bad: SettlementCarrier = {
    mode: 'DEVELOPMENT_ONLY', readHead: () => s.carrier.readHead(),
    original: h => s.carrier.original(h), lookup: (...a) => s.carrier.lookup(...a),
    async append(_head, submitted) { submitted[0] ^= 1; throw Error('pre-commit failure'); },
  };
  await assert.rejects(s.controller(bad).prepare(bytes, FIXTURE_HEAD), /APPEND_OUTCOME_UNKNOWN/);
  assert.equal((await s.carrier.readHead()).sequence, '0');
  assert.deepEqual(decodeSettlement(bytes), record(FIXTURE_HEAD));
});
test('a new operation ID cannot replace a durable Root intent after a lost response', async t => {
  const s = setup(t);
  await s.controller().prepare(s.signed(record(FIXTURE_HEAD)), FIXTURE_HEAD);
  const head = await s.carrier.readHead(), replacement = record(head);
  replacement.operationId = 'new-release-operation';
  await assert.rejects(s.controller().prepare(s.signed(replacement), head), /RECONCILE_ORIGINAL_OPERATION/);
  assert.deepEqual(await s.carrier.readHead(), head);
});
test('workspace refusal precedes codec, carrier access and transport effects', async t => {
  const s = setup(t); let effects = 0;
  const c: SettlementCarrier = {
    mode: 'PRODUCTION_INTERFACE',
    async readHead() { effects++; return FIXTURE_HEAD; },
    async lookup() { effects++; return null; }, async original() { effects++; return null; },
    async append() { effects++; },
  };
  const refused = new RootSettlementRecovery(c, s.trust, {
    async use() { throw Error('EXISTING_R39_SCOPE_REFUSED'); },
  });
  await assert.rejects(refused.prepare(new Uint8Array(65_537), FIXTURE_HEAD), /R39_SCOPE_REFUSED/);
  assert.equal(effects, 0);
});
