import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { compareBoundedV2, encodeA23SyntheticBaseline } from './boundedComparator.node.ts';
import { BoundedV2PhysicalObservation } from './boundedObservation.node.ts';
import { V2_COLUMNS } from './sqlite.node.ts';

const observation = (bytes: Buffer) => BoundedV2PhysicalObservation.fromFixture(bytes,
  createHash('sha256').update(bytes).digest('hex'), 262144);
test('bounded catalog: shared column attributes preserve the exact positive baseline', () => {
  const fixture = encodeA23SyntheticBaseline();
  const result = compareBoundedV2(observation(fixture.bytes), 'U2_PRE_ENFORCEMENT');
  assert.equal(result.status, 'BASELINE_MATCH');
  assert.equal(result.differenceBitsHex, '0000'.repeat(86));
  assert.equal(result.operationallyAccepted, false);
});
test('bounded catalog: an explicitly NOT NULL generated marker is rejected at its own projection', () => {
  const fixture = encodeA23SyntheticBaseline(), bytes = fixture.bytes;
  const projection = 2 + Object.keys(V2_COLUMNS).indexOf('invocation_evidence') * 3;
  const cid = V2_COLUMNS.invocation_evidence.indexOf('purged_discovery_marker');
  assert.ok(projection >= 2 && cid >= 0);
  let at = 32, changed = false;
  for (let p = 0; p < 86; p++) {
    const width = bytes.readUInt16BE(at + 4), rows = bytes.readUInt32BE(at + 8);
    at += 12;
    for (let row = 0; row < rows; row++) for (let col = 0; col < width; col++) {
      const length = bytes.readUInt32BE(at + 1);
      if (p === projection && row === cid && col === 3) {
        assert.equal(bytes[at], 1); assert.equal(bytes.readBigInt64BE(at + 5), 0n);
        bytes.writeBigInt64BE(1n, at + 5); changed = true;
      }
      at += 5 + length;
    }
  }
  assert.ok(changed); assert.equal(at, bytes.length);
  const result = compareBoundedV2(observation(bytes), 'U2_PRE_ENFORCEMENT');
  assert.equal(result.status, 'INCOMPATIBLE');
  assert.equal(result.differenceBitsHex,
    '0000'.repeat(projection) + '0008' + '0000'.repeat(85 - projection));
  assert.equal(result.operationallyAccepted, false);
});
