import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export function sourceIdentity() {
  const root=fileURLToPath(new URL('../../',import.meta.url)),files=[];
  function walk(dir){
    for(const entry of readdirSync(dir,{withFileTypes:true})){
      if(['native-artifacts','node_modules'].includes(entry.name)||entry.isSymbolicLink())continue;
      const path=join(dir,entry.name);
      if(entry.isDirectory())walk(path);
      else if(/\.(?:ts|mjs|c|h|py)$/.test(entry.name))files.push(path);
    }
  }
  walk(join(root,'artifacts/rahal/lib/rawEvidence'));
  walk(join(root,'scripts/p212'));
  for(const name of ['package.json','pnpm-lock.yaml','pnpm-workspace.yaml','artifacts/rahal/package.json',
    'artifacts/api-server/package.json','scripts/post-merge.sh','scripts/post-merge.test.mjs'])files.push(join(root,name));
  const hashes=Object.fromEntries(files.sort().map(path=>[relative(root,path),
    createHash('sha256').update(readFileSync(path)).digest('hex')]));
  const hash=createHash('sha256');
  for(const [path,sha256]of Object.entries(hashes))hash.update(path+'\0'+sha256+'\n');
  return {algorithm:'SHA256(sorted relative path + NUL + file SHA256 + LF)',sha256:hash.digest('hex'),files:hashes};
}
