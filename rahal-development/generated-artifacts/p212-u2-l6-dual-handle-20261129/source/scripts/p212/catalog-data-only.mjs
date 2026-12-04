// Explicit test/data-export preload, never an application preload.
// Permits reading retained declarations without loading the tooling SQLite
// engine, opening a database or loading native objects.
import { registerHooks } from 'node:module';
const state = { sqliteImports: 0, nativeAttempts: 0 };
Object.defineProperty(globalThis, Symbol.for('rahal.p212.catalog.data-only'), { value: state });
process.dlopen = () => {
  state.nativeAttempts++;
  throw new Error('CATALOG_DATA_ONLY_NATIVE_LOAD_REFUSED');
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'node:sqlite' || specifier === 'sqlite') {
      state.sqliteImports++;
      return { url: 'rahal-catalog-data-only:sqlite', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'rahal-catalog-data-only:sqlite') {
      return { format: 'module', shortCircuit: true, source: `
        export class Database { constructor(){throw new Error('CATALOG_DATA_ONLY_SQLITE_OPEN_REFUSED');} }
        export class Statement { constructor(){throw new Error('CATALOG_DATA_ONLY_SQLITE_STATEMENT_REFUSED');} }
        export const DatabaseSync=Database, StatementSync=Statement;
      ` };
    }
    return nextLoad(url, context);
  },
});
