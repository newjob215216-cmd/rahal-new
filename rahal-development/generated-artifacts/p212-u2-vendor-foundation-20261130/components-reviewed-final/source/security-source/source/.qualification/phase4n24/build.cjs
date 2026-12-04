// Static bundle only. Never evaluates production, opens a port or connects.
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../..');
const req = createRequire(path.join(root, 'artifacts/api-server/package.json'));
function buildBinding() {
  return req('esbuild').buildSync({
    entryPoints: [path.join(__dirname, 'bind-production.ts')],
    bundle: true, platform: 'node', format: 'esm', write: false,
    nodePaths: [path.join(root, 'artifacts/api-server/node_modules')],
    external: ['pg-native'], logLevel: 'silent',
    banner: { js: `import {createRequire as fixtureRequire} from "node:module"; const require=fixtureRequire(${JSON.stringify(path.join(root, 'artifacts/api-server/package.json'))});` },
  });
}
if (require.main === module) {
  const result = buildBinding();
  console.log(`Static binding compilation only: ${result.outputFiles.length} in-memory output; NOT executed`);
}
module.exports = { buildBinding };
