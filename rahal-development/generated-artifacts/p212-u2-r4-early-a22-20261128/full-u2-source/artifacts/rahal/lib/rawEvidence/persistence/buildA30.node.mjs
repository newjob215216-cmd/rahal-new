/* Reuse actual A29 build/integration; never overwrite A28/A29 artifacts. */
import {buildPersistence29} from './buildA29.node.mjs';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
await buildPersistence29('a30');
const p=dirname(fileURLToPath(import.meta.url)),out=join(p,'native-artifacts/a30/build');
const command=['-std=c11','-O2','-Wall','-Wextra','-Werror','-pthread',join(p,'runtimeExitA30.node.c'),'-o',join(out,'runtime-exit-fixture')];
execFileSync('cc',command,{stdio:'inherit'});
const cleanupCommand=['-std=c11','-O2','-Wall','-Wextra','-Werror',join(p,'scratchCleanupA30.node.c'),'-o',join(out,'scratch-cleanup-test')];
execFileSync('cc',cleanupCommand,{stdio:'inherit'});
const scopeCommands=[];
for(const [source,name] of [['runtimeScopeA30.node.c','runtime-scope-fixture'],['runtimeScopeUnknownA30.node.c','runtime-scope-unknown']]){
  const args=['-std=c11','-O2','-Wall','-Wextra','-Werror',join(p,source),'-o',join(out,name)];
  execFileSync('cc',args,{stdio:'inherit'});scopeCommands.push(['cc',...args]);
}
const m=JSON.parse(readFileSync(join(out,'manifest.json'),'utf8')),path=join(out,'runtime-exit-fixture');
m.commands.push(['cc',...command]);
m.commands.push(['cc',...cleanupCommand]);
m.commands.push(...scopeCommands);
m.artifacts.exitFixture={path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex'),bytes:statSync(path).size};
const cleanup=join(out,'scratch-cleanup-test');
m.artifacts.cleanupFixture={path:cleanup,sha256:createHash('sha256').update(readFileSync(cleanup)).digest('hex'),bytes:statSync(cleanup).size};
for(const name of ['runtime-scope-fixture','runtime-scope-unknown']){
  const path=join(out,name);m.artifacts[name]={path,sha256:createHash('sha256').update(readFileSync(path)).digest('hex'),bytes:statSync(path).size};
}
writeFileSync(join(out,'manifest.json'),JSON.stringify(m,null,2)+'\n');
