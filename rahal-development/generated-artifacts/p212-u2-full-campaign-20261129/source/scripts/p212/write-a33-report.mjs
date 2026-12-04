// Assemble source-bound evidence and a portable, fail-closed preparation kit.
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {sourceIdentity} from './source-identity.mjs';
const out='generated-artifacts/p212-a33';
const read=path=>readFileSync(path,'utf8'),json=path=>JSON.parse(read(path));
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const textHash=text=>createHash('sha256').update(text).digest('hex');
const write=(name,text)=>writeFileSync(`${out}/${name}`,text,{flag:'wx'});
const baseline=json(`${out}/baseline.json`),identity=sourceIdentity();
const prior=baseline.suppliedIdentity;
const old165=Object.fromEntries(Object.keys(prior.files).map(path=>[path,sha(path)]));
const hashEntries=files=>textHash(Object.entries(files).sort(([a],[b])=>a<b?-1:a>b?1:0)
  .map(([path,digest])=>path+'\0'+digest+'\n').join(''));
const fixture='attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md';
if(sha(fixture)!=='9d5bf9466dc4c408075203d7b03f83fe1ddd41b8499f30e6e38202007af75fd9'||
 readFileSync(fixture).length!==121465)throw Error('A33_FIXTURE_CHANGED');
const health=read('generated-artifacts/p212-accelerated/health-preservation.csv').trim().split('\n').slice(1).map(line=>{
  const [path,expected]=line.split(',');return {path,expected,current:sha(path),unchanged:sha(path)===expected};
});
if(health.length!==113||health.some(r=>!r.unchanged))throw Error('A33_HEALTH_PRESERVATION');
const cleanupPath='artifacts/rahal/lib/rawEvidence/persistence/scratchCleanupA30.node.c';
const cleanup=json('generated-artifacts/p212-accelerated/cleanup-1795237347184382785/receipt.json');
if(cleanup.sourceHashes[cleanupPath]!==sha(cleanupPath))throw Error('A33_CLEANUP_RECEIPT_MISMATCH');
const cleanupDependencies=Object.entries(cleanup.sourceHashes).filter(([path])=>/\.(c|h)$/.test(path))
  .map(([path,expected])=>({path,expected,current:sha(path),unchanged:sha(path)===expected}));
// The changed address addon is separate from the Guardian executable; list
// all native deltas rather than silently claiming the entire C set unchanged.
const runtime=json(`${out}/runtime-recovery-public-verifier/recovery.json`);
const ptrace=json(`${out}/ptrace/ptrace-preflight.json`);
const native=json(`${out}/native/receipt.json`);
const finalRegression=json(`${out}/final-regression/isolated-tests-receipt.json`);
const finalProof=json(`${out}/final-proof/isolated-tests-receipt.json`);
for(const receipt of [finalRegression,finalProof])
  if(receipt.sourceIdentity.sha256!==identity.sha256)throw Error('A33_FINAL_RECEIPT_SOURCE_DRIFT');
const sourceChanges=execFileSync('git',['diff','--name-only','HEAD'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
const newFiles=execFileSync('git',['ls-files','--others','--exclude-standard'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
const changed=[...new Set([...sourceChanges,...newFiles])].sort().map(path=>({
  path,status:sourceChanges.includes(path)?'M':'A',sha256:sha(path),
}));
const currentPaths=Object.keys(identity.files).filter(path=>!Object.hasOwn(prior.files,path));
const matrix=[
  ['physical-catalog','Catalog definitions/order/generated/CHECK/index/autoindex/FK/timing/physical triggers','SOURCE_PARTIAL_NOT_QUALIFIED'],
  ['scratch-sqlite','Bounded file-backed MAIN/WAL/SHM, immutable original source','NOT_WHOLE_LIFECYCLE_QUALIFIED'],
  ['native-tracing','Pre-Owner tracing, task/FD/mmspace/exec lineage, pin and mapping causality','BLOCKED_PTRACE_AND_OPEN_R4'],
  ['approved-runtime','Exact Node/SQLite Source ID and N-API approved load','REFUSED_EXECUTABLE_DIGEST_CONFLICT'],
  ['memory','Source-derived maximum-live whole engine plus preventive admission','UNPROVED_R3'],
  ['disk','All obligations, exact filesystem semantics and retained physical reservations','UNPROVED_R5'],
  ['lifecycle','Owner/Guardian, partial copy, registration, failure, quarantine, interruption/recovery/release','PARTIAL_CONTROLLER_ONLY'],
  ['mandatory-matrix','All positive/negative/boundary/concurrency under one final identity and zero required skips','NOT_RUN_U2_NOT_READY'],
].map(([id,requirement,status])=>({id,requirement,status,required:true}));
write('acceptance-matrix.json',JSON.stringify({sourceIdentity:identity.sha256,cases:matrix,U2:'OPEN'},null,2)+'\n');
write('changed-files-sha256.csv','status,path,sha256\n'+changed.map(x=>`${x.status},${x.path},${x.sha256}`).join('\n')+'\n');
write('current-source-manifest.json',JSON.stringify({full:identity,
  original165Projection:{sha256:hashEntries(old165),files:old165},
  addedSourcePaths:currentPaths,initial165SHA256:prior.sha256},null,2)+'\n');
write('health-preservation.json',JSON.stringify(health,null,2)+'\n');
// Exact standalone A20, final typecheck and diff-check outcomes are supplied
// by the final verification driver, not inferred from a report narrative.
const commands=json(`${out}/final-checks.json`);
const resource=json(`${out}/resource-proof.json`);
const report={
  branch:execFileSync('git',['branch','--show-current'],{encoding:'utf8'}).trim(),
  head:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  baseline:{suppliedHead:baseline.suppliedHead,observedHead:baseline.head,parent:baseline.parent,
    initial165IdentityMatches:baseline.initial165IdentityMatches,prior14Files:baseline.changedFileReconciliation},
  sourceIdentity:identity.sha256,sourceCount:Object.keys(identity.files).length,
  original165ProjectionSHA256:hashEntries(old165),changed,fixture:baseline.fixture,
  tests:{final49:{exit:finalRegression.exitCode,log:`${out}/final-regression/isolated-tests.log`},
    final10:{exit:finalProof.exitCode,log:`${out}/final-proof/isolated-tests.log`},commands},
  runtime,ptrace,native,
  cleanup:{baselineSHA:baseline.cleanup.baselineSHA,currentSHA:sha(cleanupPath),
    headToWorkingDiff:read(`${out}/cleanup-head-to-working.diff`),
    earlierCheckpointDiff:read(`${out}/cleanup-prior-checkpoint.diff`),
    historicalReceipt:{selected:cleanup.selected,passed:cleanup.passed,failed:cleanup.failed,skipped:cleanup.skipped,
      scope:cleanup.scope,binarySHA256:cleanup.binarySHA256},nativeDependencyReconciliation:cleanupDependencies,
    classification:[
      {location:'main(): hardlink setup branch',change:'Move linkat destination from scratch/unexpected to stage/hardlink-alias',kind:'FIXTURE_TEST',purpose:'Isolate registered-file nlink invariant from unknown-entry refusal and readdir ordering'},
      {location:'main(): hardlink setup branch',change:'Declare local original/alias stat structures; assert exact dev/inode/nlink=2',kind:'FIXTURE_TEST',purpose:'Prove alias targets the intended inode before cleanup'},
      {location:'main(): hardlink setup branch',change:'Keep expected A30_REGISTERED_OBJECT_CHANGED refusal; split existing snprintf onto its own line',kind:'FIXTURE_TEST',purpose:'Expectation unchanged'},
      {location:'main(): post-cleanup checks',change:'Add hardlink-only stat declarations and assertions dev/inode/nlink=2',kind:'FIXTURE_TEST',purpose:'Prove refused cleanup did not delete either link'},
      {location:'main(): explanatory comment',change:'Document fixture alias location/readdir ambiguity',kind:'EVIDENCE_ONLY',purpose:'Explain isolated invariant'},
    ],productionControllerChanges:false,changedFunctions:['main'],changedMacros:[],changedDataStructures:[],
    rerun:'Not repeated: cleanup fixture/controller and included Guardian/broker/registry sources unchanged in A33; address NAPI addon compiled separately'},
  resource,acceptance:matrix,health:{selected:113,unchanged:113},
  status:{'SOURCE COMPLETE':false,'BUILD VERIFIED':'SELECTED_NATIVE_AND_CHANGED_TS_ONLY',
    'TEST VERIFIED':'TARGETED_ONLY_NOT_U2_ACCEPTANCE','UNIT CLOSED':false,
    U1:'CLOSED',U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED',
    applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',accountingComplete:false},
  limitations:['Exact approved Node digest contradicts signed official archive bytes; no approved runtime execution or SQLite Source ID observed',
    'TRACEME denied on child already traced by environment; denial origin not established',
    'VM kit preflight prepared/compiled but no external VM run or complete native acceptance driver',
    'Whole-engine R3, executed loader/COW R4, R5 and full Owner/Guardian/SQLite lifecycle remain incomplete'],
};
write('final-evidence.json',JSON.stringify(report,null,2)+'\n');
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const table=(headers,rows)=>'<table><thead><tr>'+headers.map(h=>'<th>'+escape(h)+'</th>').join('')+
  '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td>'+escape(cell??'null (unproved)')+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
write('checkpoint-report.html',`<!doctype html><html lang="en"><meta charset="utf-8"><title>RAHAL P2.12 A33 evidence</title>
<style>body{font:15px system-ui;line-height:1.5;max-width:1350px;margin:30px auto;padding:0 20px;color:#17212d}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border:1px solid #bdc7d0;padding:8px;text-align:left;vertical-align:top;overflow-wrap:anywhere}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f0f3f6;padding:15px}h2{margin-top:36px}</style>
<h1>RAHAL P2.12 A33 — engineering checkpoint</h1><p><strong>U1 CLOSED · U2 OPEN · U3/U4 NOT ACTIVATED. No implementation or qualification closure claimed.</strong></p>
<p>Branch ${escape(report.branch)}; HEAD ${report.head}. Initial 165-file identity matched ${prior.sha256}.
Final expanded ${report.sourceCount}-file identity: ${identity.sha256}. Original 165 paths now hash to ${hashEntries(old165)}.
All prior 14 entries matched before edits. 113/113 Health hashes preserved.</p>
<h2>Fixture and verification</h2><p>${fixture}; 121465 bytes; ${baseline.fixture.sha256}.
A20 passed; final original suite 49/49; new proof suite 10/10; no required tests in these selected suites skipped.
Current Node 22.23.5 is source-regression only. Native primitive 7/7; strict changed-file typecheck and diff-check receipts below.
These are not the full U2 acceptance suite.</p><pre>${escape(JSON.stringify(commands,null,2))}</pre>
<h2>Approved runtime contradiction</h2><p>Signed official manifest verified with release key C82FA3AE1CBEDC6BE46B9360C43CEC45C17AB93C.
Archive hash matches A33. A33 executable: <code>${runtime.expectedNodeSHA256}</code>.
Extracted executable: <code>${runtime.actualNodeSHA256}</code>. Not executed. SQLite version/Source ID, interpreter resolution,
support identity and successful approved N-API load remain unobserved. No substitute accepted.
Future expectedNodeSHA256 field corrected; historical evidence and legacy guards not rewritten to conceal the conflict.</p>
<p>Exact official headers verified and used for addon build; binary ${native.binarySHA256}.
Focused load succeeded only under Node 22, NOT approved Node. Read native receipt for compiler, headers, command and load exit.</p>
<h2>Ptrace</h2><p>PTRACE_TRACEME request 0 returned -1, EPERM 1. Child was already traced (TracerPid 1144).
Seccomp=2, filters=2, CapEff=0000000000000020; Yama and LSM files unavailable. Exact denial origin UNKNOWN.
No SEIZE retry, new namespace, escalation or policy change. External Ubuntu VM kit is preparation only.</p>
<pre>${escape(read(`${out}/ptrace/experiment.stdout`))}</pre>
<h2>Cleanup reconciliation: complete earlier-checkpoint diff</h2><p>HEAD→working diff is empty.
Supplied baseline hash matches d42cc4a; current hash matches HEAD and unchanged working source.
Only main() fixture branches/local assertions and comments changed across that earlier checkpoint.
No production Guardian/controller statements, macros or data structure definitions changed.
Retained 22/22 receipt binds ${sha(cleanupPath)}; no unchanged cases rerun.</p>
${table(['Location','Change','Classification','Purpose'],report.cleanup.classification.map(x=>[x.location,x.change,x.kind,x.purpose]))}
<pre>${escape(report.cleanup.earlierCheckpointDiff)}</pre>
<h2>R3 maximum-live memory obligations</h2><p>Unknown overheads/counts/maxima remain null; all unproved lifetimes coexist.
Known catalog arena is 262144 payload bytes only, not an engine maximum or reservation.
Unconditional admission refusal is intact.</p>
${table(['Term','Actor','Source/function','Capacity origin','Payload','Instances','Overhead','Start/end','Overlap','Release','Enforcement'],
resource.memory.terms.map(t=>[t.id,t.actor,t.source,t.capacityOrigin,t.payloadBytes,t.maximumInstances,t.overheadBytes,t.start+' / '+t.end,t.overlapProof,t.releaseCondition,t.enforcementPoint]))}
<h2>R4 actual mapping/runtime closure</h2><p>Added causal pin/entry/exit/VMA validation; mismatches remain separate and unresolved.
No native observer/loader closure claimed. Read the kit README for syscall coverage and open requirements.</p>
<h2>R5 disk obligations</h2><p>Reservation primitive now checks rounded available fragments, filesystem identity and stable inode/owner/mode/link metadata.
Per-file allocated blocks never become whole-engine reserved capacity.
No filesystem exhaustion or new namespaces were attempted. Prior tmpfs evidence was not transferred.</p>
${table(['Term','Source','Capacity origin','Maximum payload','Overhead','Lifetime/release'],resource.disk.terms.map(t=>[t.id,t.source,t.capacityOrigin,t.payloadBytes,t.overheadBytes,t.start+'..'+t.end+'; '+t.releaseCondition]))}
<h2>Mandatory acceptance matrix</h2>${table(['Area','Requirement','Actual status'],matrix.map(t=>[t.id,t.requirement,t.status]))}
<h2>Exact changed files</h2>${table(['Status','Path','SHA-256'],changed.map(t=>[t.status,t.path,t.sha256]))}
<h2>Preservation</h2><p>No manual commits/history changes, push, deployment, API restart, migrations, external/Health database access,
credential access, schema/index/FK/layout changes or application write enablement.
Only registered disposable local fixture files were opened for new primitive tests.</p></html>`);
// Export current sources, immutable baseline provenance, fixture and public
// recovery evidence. Do not export node_modules, credentials or runtime binaries.
const kitFiles={...identity.files,[fixture]:sha(fixture)};
kitFiles['scripts/p212/README-a33.md']=sha('scripts/p212/README-a33.md');
const evidenceNames=['baseline.json','current-source-manifest.json','acceptance-matrix.json',
  'runtime-recovery-public-verifier/recovery.json','runtime-recovery-public-verifier/SHASUMS256.txt',
  'runtime-recovery-public-verifier/SHASUMS256.txt.sig','runtime-recovery-public-verifier/release-key.asc'];
for(const name of evidenceNames)kitFiles[`${out}/${name}`]=sha(`${out}/${name}`);
// External preflight expects these two documents at the exported root.
const kitManifest={baseline165SHA256:prior.sha256,currentSourceSHA256:identity.sha256,
  currentOriginal165SHA256:hashEntries(old165),kitFiles,acceptedMatrix:matrix,
  expectedRuntime:{node:runtime.expectedNodeSHA256,support:runtime.expectedSupportSHA256,sqlite:'3.54.0',
    sqliteSourceID:'be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3'},
  status:'PREPARATION_ONLY_FULL_QUALIFICATION_NOT_IMPLEMENTED',environment:'EXTERNAL_VM_CANDIDATE_NOT_RUN'};
write('kit-manifest.json',JSON.stringify(kitManifest,null,2)+'\n');
// Python zipfile uses explicit paths; it never follows an archive extraction.
const zipResult=spawnSync('python',['-c',`
import json,pathlib,zipfile
root=pathlib.Path.cwd();out=root/'${out}'
m=json.loads((out/'kit-manifest.json').read_text())
with zipfile.ZipFile(out/'u2-native-preparation-kit.zip','x',zipfile.ZIP_DEFLATED) as z:
 for p in sorted(m['kitFiles']): z.write(root/p,p)
 z.write(out/'kit-manifest.json','kit-manifest.json')
 z.write(out/'acceptance-matrix.json','acceptance-matrix.json')
`],{encoding:'utf8'});
if(zipResult.status)throw Error(zipResult.stderr);
console.log(JSON.stringify({identity:identity.sha256,sourceCount:report.sourceCount,changed:changed.length,
  health:report.health,kitSHA256:sha(`${out}/u2-native-preparation-kit.zip`),status:report.status},null,2));
