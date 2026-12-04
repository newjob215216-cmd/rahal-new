// One final source-bound targeted verification pass; never starts the app.
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {sourceIdentity} from './source-identity.mjs';
const out='generated-artifacts/p212-a33';
const source=sourceIdentity();
const results=[];
function run(name,command,env={PATH:process.env.PATH}){
  const result=spawnSync(command[0],command.slice(1),{env,encoding:'utf8',timeout:120000,maxBuffer:8388608});
  writeFileSync(`${out}/${name}.stdout`,result.stdout??'',{flag:'wx'});
  writeFileSync(`${out}/${name}.stderr`,result.stderr??'',{flag:'wx'});
  const row={name,command,exitCode:result.status,signal:result.signal,error:result.error?.message??null};
  results.push(row);console.log(JSON.stringify(row));
  return result;
}
const root=mkdtempSync('/tmp/rahal-p212-');
// Retain an exact selected-A20 receipt, not merely an inferred full-suite pass.
run('exact-a20',[process.execPath,'--import','./scripts/p212/sqlite-isolation.mjs','--experimental-strip-types',
  '--test','--test-name-pattern=a20: all three historical Permit editions have recoverable exact raw bytes and DROP decisions',
  'artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.test.ts'],
  {PATH:process.env.PATH,TMPDIR:root,TMP:root,TEMP:root,RAHAL_P212_TEST_ROOT:root,NODE_NO_WARNINGS:'1'});
run('final-49',[process.execPath,'scripts/p212/run-isolated-tests.mjs',`${out}/final-regression`]);
run('final-10',[process.execPath,'scripts/p212/run-isolated-tests.mjs',`${out}/final-proof`,
  'artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.test.ts']);
run('changed-typecheck',['pnpm','--filter','@workspace/rahal','exec','tsc','--ignoreConfig','--noEmit',
  '--incremental','false','--strict','--skipLibCheck','--target','es2022','--module','esnext',
  '--moduleResolution','bundler','--allowImportingTsExtensions','--types','node',
  'lib/rawEvidence/persistence/runtimeClosureA28.node.ts',
  'lib/rawEvidence/persistence/runtimeClosureA30.node.test.ts',
  'lib/rawEvidence/persistence/resourceProofA33.node.test.ts',
  'lib/rawEvidence/persistence/catalogAcquireA28.node.ts']);
run('diff-check',['git','diff','--check']);
const proof=run('resource-table',[process.execPath,'--experimental-strip-types','--input-type=module','-e',
  "import {resourceProof33} from './artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.ts';console.log(JSON.stringify(resourceProof33(),null,2));"]);
if(proof.status===0)writeFileSync(`${out}/resource-proof.json`,proof.stdout,{flag:'wx'});
const current=sourceIdentity();
if(current.sha256!==source.sha256)throw Error('A33_VERIFICATION_SOURCE_DRIFT');
writeFileSync(`${out}/final-checks.json`,JSON.stringify({sourceIdentity:source,runtime:{
  version:process.version,path:process.execPath,sha256:createHash('sha256').update(readFileSync(process.execPath)).digest('hex'),
  purpose:'FOCUSED_SOURCE_REGRESSION_NOT_APPROVED_OWNER'},commands:results},null,2)+'\n',{flag:'wx'});
process.exitCode=results.every(r=>r.exitCode===0)?0:1;
