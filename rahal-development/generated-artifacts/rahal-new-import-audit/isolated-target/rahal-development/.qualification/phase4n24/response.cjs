const assert = require('node:assert/strict');
// Existing jsonb response contract accepts JSON, including arrays and null.
function serializeResponse(actor) {
  const value = Object.hasOwn(actor, 'response') ? actor.response : {};
  const json = JSON.stringify(value);
  assert(typeof json === 'string', 'response must be JSON');
  assert.deepEqual(JSON.parse(json), value, 'response must survive JSON unchanged');
  return json;
}
module.exports = { serializeResponse };
