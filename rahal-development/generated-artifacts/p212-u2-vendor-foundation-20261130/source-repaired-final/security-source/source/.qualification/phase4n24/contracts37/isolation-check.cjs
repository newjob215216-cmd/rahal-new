const assert=require('node:assert/strict'),path=require('node:path');
const allowed=new Set(['contracts37/isolation-check.cjs','contracts37/generated.cjs','contracts37/catalog.cjs',
  'contracts37/legacy-payload.cjs','contracts37/privacy.cjs','contracts37/motorcycle-delete.cjs','contracts37/profile.cjs',
  'contracts37/clear.cjs','contracts37/initial-service.cjs','contracts37/garage.cjs','contracts37/saved-trash.cjs',
  'contracts37/coverage.cjs','contracts36/garage-classification.cjs','contracts36/saved-trash.cjs','rows/core.cjs','proof-boundary.cjs']);
for(const name of ['generated','catalog','legacy-payload','privacy','motorcycle-delete','profile','clear','initial-service','garage','saved-trash','coverage'])require(`./${name}.cjs`);
const admitted=p=>allowed.has(path.relative(path.dirname(__dirname),p));
for(const p of Object.keys(require.cache))assert(admitted(p),`MODULE_LEAK:${p}`);
for(const p of ['artifacts/api-server/src/routes/sync.ts','lib/db/src/index.ts','node_modules/pg/index.js','/tmp/unrelated.cjs'])assert.equal(admitted(path.resolve(p)),false);
console.log('COMPLETE: 5 isolation controls; exact fixture allowlist, zero application/native modules');
