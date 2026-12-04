/* A403 accounting of every retained explicit site, NOT automatic approval.
 * The scanner does not close implicit/library/kernel allocation graphs.
 * A disposition with missing semantic/enforcement evidence remains rejected. */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventory402,bindingHeader402} from './allocation-inventory-a402.mjs';
const prior='generated-artifacts/p212-a402/qualification-complete/inventory/inventory.json';
const guardian='artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c';
const profile='artifacts/rahal/lib/rawEvidence/persistence/restrictedProfileA402.node.h';
const phases=['bootstrap','load','copy','inspect','transfer','compare','recover','terminate'];
const csv=rows=>{
  const keys=Object.keys(rows[0]);
  const cell=v=>JSON.stringify(v===null?'UNKNOWN':String(v??''));
  return keys.map(cell).join(',')+'\n'+rows.map(r=>keys.map(k=>cell(r[k])).join(',')).join('\n')+'\n';
};
export function inventory403(){
  const live=inventory402(),old=JSON.parse(fs.readFileSync(prior,'utf8'));
  if(old.sites.length!==839)throw Error('A403_ORIGINAL_839_BINDING_CHANGED');
  const byId=new Map(live.sites.map(s=>[s.site,s]));
  const disposition=s=>{
    const now=byId.get(s.site),fileSHA=live.files[s.file]??null;
    return {site:s.site,file:s.file,function:s.function,creator:s.creator,allocator:s.allocator,
      originalFileSHA256:s.sha256,liveFileSHA256:fileSHA,currentSitePresent:!!now,
      sourceState:now?'LIVE_EXPLICIT_SITE':'REPLACED_OR_REMOVED_REQUIRES_RECONCILIATION',
      candidateTerm:now?.candidateTerm??null,
      disposition:'UNSUPPORTED_WITHOUT_SOURCE_BOUND_PREALLOCATION',
      selectedEngineAdmission:'REFUSED',
      selectedGuardianEntry:`${guardian}:main (source envelope before source/lock/cgroup/fork effects)`,
      selectedGuardianSHA256:live.files[guardian],
      syscallBoundary:`${profile}:r402_route (unknown syscalls refused before effects)`,
      syscallBoundarySHA256:live.files[profile],
      priorPayloadReview:!!s.reviewed,
      nativeBeforeAllocationProof:'NOT_ESTABLISHED_FOR_THIS_SITE',
      implicitAndLibraryCosts:'UNKNOWN',
      directAndLegacyReachability:'UNPROVED_NOT_ASSUMED_UNREACHABLE',
      acceptedResourceDisposition:false,
      requiredWork:now?'Derive finite payload/metadata/actors/overlap; bind native preallocation or prove unreachable':
        'Reconcile replaced site with current implementation; no obsolete approval carries forward'};
  };
  const original=old.sites.map(disposition),current=live.sites.map(disposition);
  const matrix=live.bindings.flatMap(t=>phases.map(phase=>({
    term:t.id,phase,source:t.path,function:t.function,sourceSHA256:t.sha256,
    payloadMaximum:'UNKNOWN_UNLESS_COMPILED_PAYLOAD_HINT_IS_REPORTED_SEPARATELY',
    metadataMaximum:'UNKNOWN',instances:'UNKNOWN',actors:'UNKNOWN',retainers:'UNKNOWN',
    overlap:'UNKNOWN',wholeEngineMaximum:'UNKNOWN',
    route:'REFUSED_AT_GUARDIAN_ENTRY_AND_UNREVIEWED_SYSCALL_DISPATCH',
    guardSourceSHA256:live.files[guardian],finite:false,accountingComplete:false,
  })));
  if(matrix.length!==200||new Set(original.map(s=>s.site)).size!==839)
    throw Error('A403_INVENTORY_COVERAGE_ERROR');
  return {live,original,current,matrix,summary:{
    originalSites:839,originalRowsAccounted:original.length,liveSites:current.length,
    originalSitesStillPresent:original.filter(s=>s.currentSitePresent).length,
    acceptedResourceDispositions:0,semanticReviewComplete:false,inventoryComplete:false,
    sourceComplete:false,admittedProductionProfiles:0,
    note:'All rows have explicit rejection/work dispositions; this is NOT 839 accepted finite proofs or whole-engine semantic closure.',
    limitations:live.limitations,
  }};
}
export function writeInventory403(out){
  if(!out.startsWith('generated-artifacts/p212-a403/'))throw Error('A403_ISOLATED_OUTPUT_REQUIRED');
  fs.mkdirSync(out);const r=inventory403();
  const write=(n,v)=>fs.writeFileSync(path.join(out,n),typeof v==='string'?v:JSON.stringify(v,null,2)+'\n',{flag:'wx'});
  write('inventory.json',r.live);write('source-bindings.h',bindingHeader402(r.live));
  write('original-839-dispositions.json',r.original);write('original-839-dispositions.csv',csv(r.original));
  write('live-site-dispositions.csv',csv(r.current));write('r3-25-by-8.csv',csv(r.matrix));
  write('coverage.json',r.summary);return r;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const r=writeInventory403(process.argv[2]??'');
  console.log(JSON.stringify({sourceSHA256:r.live.sourceSHA256,...r.summary}));
}
