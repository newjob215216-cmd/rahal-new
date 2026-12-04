// Negative control only: read preserved bytes, never replace a live source.
import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const source=resolve('artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts');
const before=new URL('./before-images/artifacts/rahal/lib/rawEvidence/persistence/storeOwnership.node.ts',import.meta.url);
const read=fs.readFileSync;
fs.readFileSync=function(path,...args){
  const name=path instanceof URL?fileURLToPath(path):typeof path==='string'?resolve(path):null;
  return read.call(fs,name===source?before:path,...args);
};
syncBuiltinESMExports();
