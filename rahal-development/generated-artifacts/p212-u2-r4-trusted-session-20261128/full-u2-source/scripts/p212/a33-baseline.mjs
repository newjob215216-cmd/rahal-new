// Evidence only; never stages files or modifies retained receipts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {sourceIdentity} from './source-identity.mjs';
const out='generated-artifacts/p212-a33';
mkdirSync(out,{recursive:true});
const write=(name,data)=>writeFileSync(`${out}/${name}`,data,{flag:'wx'});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const prior=JSON.parse(readFileSync('generated-artifacts/p212-accelerated/final-focused-identity/isolated-tests-receipt.json','utf8')).sourceIdentity;
const current=sourceIdentity();
const path='artifacts/rahal/lib/rawEvidence/persistence/scratchCleanupA30.node.c';
const baseline='d42cc4a5a7a9ebad56f529a6970ff905770fb449';
write('cleanup-prior-checkpoint.diff',git('diff',baseline,'HEAD','--',path));
write('cleanup-head-to-working.diff',git('diff','HEAD','--',path));
const oldManifest=readFileSync('generated-artifacts/p212-accelerated/changed-files-sha256.csv','utf8').trim().split('\n').slice(1).map(line=>{
  const [status,path,baselineSHA,currentSHA]=line.split(',');
  return {status,path,baselineSHA,recordedSHA:currentSHA,actualSHA:hash(readFileSync(path)),matches:hash(readFileSync(path))===currentSHA};
});
const cleanupReceipt=JSON.parse(readFileSync('generated-artifacts/p212-accelerated/cleanup-1795237347184382785/receipt.json','utf8'));
write('baseline.json',JSON.stringify({
  branch:git('branch','--show-current').trim(),head:git('rev-parse','HEAD').trim(),
  suppliedHead:baseline,parent:git('rev-parse','HEAD^').trim(),
  suppliedIdentity:prior,initial165IdentityMatches:Object.entries(prior.files).every(([path,sha])=>hash(readFileSync(path))===sha),
  identityAtCapture:current,changedFileReconciliation:oldManifest,
  cleanup:{baselineSHA:hash(execFileSync('git',['show',`${baseline}:${path}`])),
    headSHA:hash(execFileSync('git',['show',`HEAD:${path}`])),workingSHA:hash(readFileSync(path)),receipt:cleanupReceipt},
  fixture:{path:'attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md',
    bytes:121465,sha256:hash(readFileSync('attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md'))},
},null,2)+'\n');
console.log('Captured baseline and complete cleanup diffs without altering old evidence.');
