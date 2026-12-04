// Test-process preload only. Never imported by the application.
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { lstatSync, realpathSync, appendFileSync } from 'node:fs';
import { isAbsolute, relative, resolve, dirname, sep } from 'node:path';

const root = process.env.RAHAL_P212_TEST_ROOT;
if (!root || !isAbsolute(root) || realpathSync(root) !== root ||
    !lstatSync(root).isDirectory() || !root.startsWith('/tmp/rahal-p212-')) {
  throw new Error('P212_PRIVATE_TEMP_ROOT_REQUIRED');
}
if ('DATABASE_URL' in process.env || 'MIGRATION_DATABASE_URL' in process.env) {
  throw new Error('P212_DATABASE_ENVIRONMENT_NOT_REMOVED');
}
export function assertFixturePath(path) {
  if (path === ':memory:') return path;
  if (typeof path !== 'string' || !isAbsolute(path) || path.includes('\0') || path.includes(':')) {
    throw new Error('P212_FIXTURE_PATH_REFUSED');
  }
  const resolved = resolve(path), rel = relative(root, resolved);
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    throw new Error('P212_FIXTURE_OUTSIDE_TEMP_ROOT');
  }
  if (realpathSync(dirname(resolved)) !== dirname(resolved)) throw new Error('P212_FIXTURE_SYMLINK');
  try {
    const stat = lstatSync(resolved);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1) throw new Error('P212_FIXTURE_IDENTITY');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  // Record the authorization before the SQLite constructor can open anything.
  appendFileSync(resolve(root, 'sqlite-targets.jsonl'), JSON.stringify({pid:process.pid,path:resolved,insideRoot:true})+'\n');
  return resolved;
}
const sqlite = createRequire(import.meta.url)('node:sqlite');
for (const key of ['DatabaseSync', 'Database']) {
  const Native = sqlite[key];
  if (typeof Native !== 'function') continue; // Never emulate another runtime's API.
  sqlite[key] = class IsolatedDatabase extends Native {
    constructor(path, ...options) {
      super(assertFixturePath(path), ...options);
    }
    exec(sql) {
      // No ATTACH/VACUUM path may bypass the constructor boundary. Tests that
      // need these operations require a separately reviewed bound-path helper.
      if (/\bATTACH\b|\bVACUUM\b/i.test(sql)) throw new Error('P212_SQL_PATH_OPERATION_REFUSED');
      return super.exec(sql);
    }
    prepare(sql) {
      if (/\bATTACH\b|\bVACUUM\b/i.test(sql)) throw new Error('P212_SQL_PATH_OPERATION_REFUSED');
      return super.prepare(sql);
    }
  };
}
// Also guards named ESM imports used by the retained tests.
syncBuiltinESMExports();
