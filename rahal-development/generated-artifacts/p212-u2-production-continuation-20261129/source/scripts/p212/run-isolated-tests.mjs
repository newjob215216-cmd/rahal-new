// No package-manager hooks, external databases, credentials, or API startup.
import { mkdtempSync, realpathSync, writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { sourceIdentity } from './source-identity.mjs';

const workspace=fileURLToPath(new URL('../../',import.meta.url));
const root=mkdtempSync('/tmp/rahal-p212-');
const out=resolve(process.argv[2]??join(workspace,'generated-artifacts/p212-accelerated'));
if(!out.startsWith(join(workspace,'generated-artifacts/')))throw new Error('P212_RECEIPT_DESTINATION');
if(existsSync(join(out,'isolated-tests-receipt.json'))||existsSync(join(out,'isolated-tests.log')))
  throw new Error('P212_PRIOR_EVIDENCE_MUST_NOT_BE_OVERWRITTEN');
mkdirSync(out,{recursive:true});
const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
const selected=process.argv.slice(3);
const files=selected.length?selected:[
  'scripts/p212/sqlite-isolation.test.mjs',
  prefix+'runtimeClosureA30.node.test.ts',
  prefix+'inspectionAdmissionA30.node.test.ts',
  prefix+'catalogStage.node.test.ts',
  prefix+'guardSpecification.node.test.ts',
];
for(const file of files)if(!/^(scripts\/p212\/|artifacts\/rahal\/lib\/rawEvidence\/persistence\/).+\.(?:test\.mjs|node\.test\.ts)$/.test(file))
  throw new Error('P212_TEST_ALLOWLIST');
const preload=fileURLToPath(new URL('./sqlite-isolation.mjs',import.meta.url));
// Deliberate allowlist: never copy the caller's credential-bearing environment.
const env={PATH:process.env.PATH,TMPDIR:root,TMP:root,TEMP:root,
  RAHAL_P212_TEST_ROOT:realpathSync(root),NODE_NO_WARNINGS:'1'};
const args=['--import',preload,'--experimental-strip-types','--test',...files];
const result=spawnSync(process.execPath,args,{cwd:workspace,env,encoding:'utf8',timeout:120000,maxBuffer:8388608});
writeFileSync(join(out,'isolated-tests.log'),result.stdout+(result.stderr??''));
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const receipt={command:[process.execPath,...args],exitCode:result.status,signal:result.signal,
  error:result.error?.message??null,runtime:{path:process.execPath,version:process.version,sha256:sha(process.execPath)},
  testRoot:root,environment:'ALLOWLIST_ONLY_NO_DATABASE_URL_OR_MIGRATION_DATABASE_URL',
  sourceHashes:Object.fromEntries([...files,'scripts/p212/sqlite-isolation.mjs'].map(path=>[path,sha(join(workspace,path))])),
  sourceIdentity:sourceIdentity(),approvedOwnerRuntime:false,
  scope:'FOCUSED_REGRESSION_NOT_U2_ACCEPTANCE',U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED'};
writeFileSync(join(out,'isolated-tests-receipt.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(result.stdout,result.stderr??'');console.log('Receipt:',join(out,'isolated-tests-receipt.json'));
process.exitCode=result.status??1;
