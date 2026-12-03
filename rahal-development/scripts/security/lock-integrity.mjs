/** Read-only consistency/SRI-syntax review, NOT an installed-tarball signature
 * claim. Frozen installation remains a separate package-manager operation. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const yamlDir = fs.readdirSync('node_modules/.pnpm').find(p => /^yaml@2\./.test(p));
const YAML = require(path.resolve('node_modules/.pnpm', yamlDir, 'node_modules/yaml'));
function parse(file) {
  const doc = YAML.parseDocument(fs.readFileSync(file, 'utf8'), { uniqueKeys: true });
  if (doc.errors.length) throw Error('LOCKFILE_YAML_INVALID');
  return doc.toJS();
}
export function verifyLock(lock, workspace, packageAt) {
  if (!['9', '9.0'].includes(String(lock.lockfileVersion)) ||
      Object.keys(lock.overrides).length !== Object.keys(workspace.overrides).length ||
      Object.entries(lock.overrides).some(([k,v]) => workspace.overrides[k] !== v) ||
      lock.settings.autoInstallPeers !== workspace.autoInstallPeers)
    throw Error('LOCKFILE_POLICY_MISMATCH');
  let dependencies = 0, integrityMetadata = 0;
  for (const [dir, importer] of Object.entries(lock.importers)) {
    const pkg = packageAt(dir);
    for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      const declared = pkg[group] ?? {}, recorded = importer[group] ?? {};
      if (JSON.stringify(Object.keys(declared).sort()) !== JSON.stringify(Object.keys(recorded).sort()))
        throw Error('LOCKFILE_IMPORTER_DEPENDENCY_SET');
      for (const [name, specifier] of Object.entries(declared)) {
        const expected = workspace.overrides[name] ?? specifier;
        if (recorded[name].specifier !== expected) throw Error('LOCKFILE_SPECIFIER_MISMATCH:' + dir + ':' + name);
        if (specifier === 'catalog:' && lock.catalogs.default[name]?.specifier !== workspace.catalog[name])
          throw Error('LOCKFILE_CATALOG_MISMATCH');
        dependencies++;
      }
    }
  }
  for (const pkg of Object.values(lock.packages)) {
    if (pkg.resolution?.integrity) {
      if (!/^sha(?:512|256|1)-[A-Za-z0-9+/]+={0,2}$/.test(pkg.resolution.integrity))
        throw Error('LOCKFILE_INVALID_SRI_METADATA');
      integrityMetadata++;
    }
  }
  return { importers: Object.keys(lock.importers).length, dependencies, integrityMetadata,
    scope: 'MANIFEST_LOCK_CONSISTENCY_AND_SRI_SYNTAX_NOT_TARBALL_AUTHENTICATION' };
}
if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  console.log(JSON.stringify(verifyLock(parse('pnpm-lock.yaml'), parse('pnpm-workspace.yaml'),
    dir => JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')))));
}
