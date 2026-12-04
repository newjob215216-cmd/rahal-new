// Static fixture build only: never import/evaluate the produced application code.
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '../..');
const req = createRequire(path.join(root, 'artifacts/api-server/package.json'));
function buildBinding() {
  return req('esbuild').buildSync({
    entryPoints: [path.join(__dirname, 'bind-production.ts')],
    bundle: true, platform: 'node', format: 'esm', write: false,
    // Preserve the API package's installed dependency resolution for the fixture.
    nodePaths: [path.join(root, 'artifacts/api-server/node_modules')],
    external: ['pg-native'], logLevel: 'silent',
    banner: { js: `import {createRequire as fixtureRequire} from "node:module"; const require=fixtureRequire(${JSON.stringify(path.join(root, 'artifacts/api-server/package.json'))});` },
  });
}
if (require.main === module) {
  const result = buildBinding();
  console.log(`Fixture static binding build PASS (${result.outputFiles.length} in-memory output); code NOT executed.`);
}
module.exports = { buildBinding };
