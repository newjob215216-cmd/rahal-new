const assert=require('node:assert/strict'),path=require('node:path');
const allowed=new Set(['contracts36/isolation-check.cjs','contracts36/saved-trash.cjs',
  'contracts36/sync-child.cjs','contracts36/dimensions.cjs','contracts36/clear-selection.cjs',
  'contracts36/identity-reservation.cjs','contracts36/legacy-relations.cjs','contracts36/garage-classification.cjs',
  'contracts36/required-effects.cjs','rows/core.cjs','proof-boundary.cjs']);
require('./saved-trash.cjs');require('./sync-child.cjs');require('./clear-selection.cjs');require('./identity-reservation.cjs');
require('./legacy-relations.cjs');
require('./garage-classification.cjs');
require('./required-effects.cjs');
function admitted(p){return allowed.has(path.relative(path.dirname(__dirname),p));}
for(const key of Object.keys(require.cache))assert(admitted(key),`NON_FIXTURE_MODULE:${key}`);
for(const key of ['/tmp/fake.cjs',path.resolve('artifacts/api-server/src/routes/sync.ts'),
  path.resolve('lib/db/src/index.ts'),path.resolve('node_modules/pg/index.js')])assert.equal(admitted(key),false);
console.log('COMPLETE: 1 module-graph assertion and 4 rejected-module assertions; no application/native module loaded');
