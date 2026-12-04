// Manifest inspection and an exact binary --version only; no install/rebuild.
import { createRequire } from 'node:module';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root=resolve('.'),api=join(root,'artifacts/api-server/package.json');
const visited=new Map(),missing=[],optionalAbsent=[];
function locate(name,from){
  const r=createRequire(from);
  // A manifest dependency can share a builtin name (e.g. string_decoder).
  // Resolve physical packages, not Node's builtin-first runtime shortcut.
  for(const base of r.resolve.paths('__p212_package_probe__')??[]){
    const path=join(base,name,'package.json');
    if(existsSync(path))return realpathSync(path);
  }
  return null;
}
function visit(path){
  if(visited.has(path))return;
  const data=JSON.parse(readFileSync(path,'utf8'));
  visited.set(path,data);
  for(const name of Object.keys(data.dependencies??{})){
    const found=locate(name,path);
    if(found)visit(found);
    else if(name in (data.optionalDependencies??{}))optionalAbsent.push({from:data.name,name});
    else missing.push({from:data.name,name});
  }
}
visit(api);
for(const name of ['esbuild','esbuild-plugin-pino','pino-pretty','thread-stream']){
  const path=locate(name,api);if(!path)throw new Error('P212_REQUIRED_BUILD_PACKAGE_MISSING:'+name);visit(path);
}
const lifecycles=[...visited.entries()].flatMap(([path,data])=>{
  const commands=Object.fromEntries(['preinstall','install','postinstall'].filter(k=>data.scripts?.[k]).map(k=>[k,data.scripts[k]]));
  return Object.keys(commands).length?[{name:data.name,version:data.version,path,commands}]:[];
});
const binary=realpathSync('node_modules/.pnpm/@esbuild+linux-x64@0.27.3/node_modules/@esbuild/linux-x64/bin/esbuild');
const check=spawnSync(binary,['--version'],{env:{PATH:process.env.PATH},encoding:'utf8'});
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const result={scope:'API_RUNTIME_AND_EXPLICIT_API_BUILD_DEPENDENCIES',packagesInspected:visited.size,missing,optionalAbsent,lifecycles,
  exactNativeBuildAllowlist:[{package:'esbuild',version:'0.27.3',reviewedCommand:'node install.js',
    executed:false,reason:'Platform binary already present and independently verified'}],
  esbuild:{binary,sha256:sha(binary),exitCode:check.status,version:check.stdout.trim()},
  p212:{sqlite:'Node builtin, not an npm SQLite dependency; exact approved Node delivery absent',
    tracer:'C compiler/libc; no npm lifecycle',cleanup:'C compiler/libc; no npm lifecycle',
    napi:'Explicit cc build against recorded headers; no package install hook'},
  migrationsExecuted:false,lifecycleScriptsExecuted:false,postMergeScriptSHA256:sha('scripts/post-merge.sh'),
  lockfileSHA256:sha('pnpm-lock.yaml')};
console.log(JSON.stringify(result,null,2));
if(missing.length||check.status!==0||check.stdout.trim()!=='0.27.3')process.exitCode=1;
