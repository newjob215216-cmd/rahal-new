// Static source-data export only. catalog-data-only preload refuses DB/native use.
import { V2_FOREIGN_KEYS } from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';
console.log(JSON.stringify(V2_FOREIGN_KEYS.filter(f => f.timing === 'DEFERRABLE INITIALLY DEFERRED'), null, 2));
