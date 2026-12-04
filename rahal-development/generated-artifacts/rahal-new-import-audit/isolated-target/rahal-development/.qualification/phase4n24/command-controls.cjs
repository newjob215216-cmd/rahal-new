// QUALIFICATION ONLY. Arms existing frame control; sends/receives nothing.
const assert = require('node:assert/strict');
const { AckControl } = require('../phase4n9/ack-control.cjs');
const { commands } = require('./plan.cjs');
function prepareCommandControl(caseId, { pid, record }) {
  assert(Object.hasOwn(commands, caseId), 'only fixture-feasible residual families');
  assert.equal(typeof record, 'function');
  assert(Number.isInteger(pid) && pid > 0);
  assert.notEqual(caseId, 'commit-rollback-tag',
    'native mismatched command must come from an actual aborted transaction, never substituted frames');
  // Late completion is prepared for ROLLBACK, not a historical COMMIT rerun.
  const command = caseId === 'begin-ack-loss' ? 'BEGIN' : 'ROLLBACK';
  return new AckControl({ command, pid, record });
}
module.exports = { prepareCommandControl };
