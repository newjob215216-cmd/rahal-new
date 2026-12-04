// Task-local witness only: refuse every SQLite constructor invocation.
// Does not modify the repository's runners, tooling or application modules.
const sqlite = require('node:sqlite');
let attempted = 0;
class RefusedDatabase {
  constructor() { attempted++; throw Error('GUARD_REVIEW_SQLITE_OPEN_FORBIDDEN'); }
}
sqlite.DatabaseSync = RefusedDatabase;
sqlite.Database = RefusedDatabase;
require('node:module').syncBuiltinESMExports();
process.on('exit', () => {
  console.log('GUARD_REVIEW_SQLITE_OPEN_ATTEMPTS=' + attempted);
  if (attempted) process.exitCode = 1;
});
