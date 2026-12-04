"""Package actual source and raw evidence; never restores source or writes Git."""
from pathlib import Path
import hashlib,json,subprocess,runpy,zipfile,re,shutil
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
M=runpy.run_path('scripts/rahal_source_manifest.py')
git=lambda *a:subprocess.check_output(M['GIT']+list(a))
sha=lambda b:hashlib.sha256(b).hexdigest()
def save(name,value):
 p=OUT/name;p.parent.mkdir(parents=True,exist_ok=True)
 p.write_text(json.dumps(value,indent=2)+'\n')
before=json.loads((OUT/'before-identity.json').read_text())
before_source=json.loads((OUT/'before-source-manifest.json').read_text())
after_source=json.loads((OUT/'after-source-manifest.json').read_text())
rows=json.loads((OUT/'CHANGED_FILES.json').read_text())
ending={'branch':git('branch','--show-current').decode().strip(),
 'head':git('rev-parse','HEAD').decode().strip(),'parent':git('rev-parse','HEAD^').decode().strip(),
 'tree':git('rev-parse','HEAD^{tree}').decode().strip(),'indexSHA256':sha(Path('.git/index').read_bytes()),
 'stagedDiffSHA256':sha(git('diff','--cached','--binary')),
 'status':git('status','--porcelain=v1','--untracked-files=all').decode()}
assert ending['head']==before['head_commit'] and ending['tree']==before['head_tree']
assert ending['branch']==before['branch'] and ending['indexSHA256']==before['index_sha256']
assert git('diff','--cached')==b''
assert git('for-each-ref','--format=%(refname) %(objectname) %(symref)')==(OUT/'before-refs.txt').read_bytes()
assert git('ls-files','-v')==(OUT/'before-index-flags.txt').read_bytes()
assert git('ls-files','--stage','-z')==(OUT/'before-index-entries.bin').read_bytes()
for name,record in after_source['files'].items():
 assert sha((ROOT/name).read_bytes())==record['sha256'],name
expected={r['path']for r in rows}
actual={p for p in set(before_source['files'])|set(after_source['files'])
 if before_source['files'].get(p)!=after_source['files'].get(p)}
assert actual==expected
for r in rows:
 if r['status']=='MODIFIED':
  assert sha((OUT/'before-images'/r['path']).read_bytes())==r['beforeSHA256']
 assert sha((OUT/'changed-source'/r['path']).read_bytes())==r['afterSHA256']
preserved=['scripts/p212/guard-test-trace.node.ts','scripts/p212/guard-test-trace.node.test.ts',
 'artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c',
 'artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts',
 'artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts',
 'artifacts/rahal/lib/rawEvidence/persistence/catalogColumnAttributes.node.ts',
 'scripts/post-merge.sh','replit.md']
save('PRESERVATION.json',{'ending':ending,'headTreeIndexRefsFlagsAndStagedUnchanged':True,
 'allUnchangedEligibleSourcePreserved':True,'sourceDeltaExactly11Paths':True,
 'preservedCriticalSources':{p:after_source['files'][p]['sha256']for p in preserved},
 'historicalReceipts':'No existing historical evidence was modified; fresh evidence directory only',
 'setupChanged':False,'protectedHealthAPIAppWorkflowChanges':[],
 'admissionChanged':False,'GateState':{'U1':'CLOSED','U2':'OPEN','U3':'NOT_ACTIVATED','U4':'NOT_ACTIVATED'}})
def location(file,symbol):
 text=(ROOT/file).read_text();at=text.find(symbol)
 assert at>=0,(file,symbol)
 return {'path':file,'symbol':symbol,'line':text[:at].count('\n')+1,'sha256':sha(text.encode())}
base='artifacts/rahal/lib/rawEvidence/persistence/'
residual=[]
def item(id,kind,file,symbol,status,missing,local,impact):
 residual.append({'id':id,'kind':kind,'source':location(file,symbol),'status':status,
  'preciseMissingInputOrEvidence':missing,'independentLocalWork':local,'remainingImpact':impact})
item('R3-DECISIONS','OWNER', 'docs/authority/guardDecisionRegister.node.ts','status: \'UNRESOLVED\'',
 'OPEN','Exact-definition decisions and operational Oracle; resolve permits_delete_guard versus v2_permits_delete_guard',
 'Retain applied trace and candidate evidence; no approvals or SQL activation','R3/U2 acceptance not established')
item('R4-SEMANTIC','LOCAL',base+'catalogAllocationProof.node.ts','export function catalogAllocationProof',
 'SOURCE_INCREMENT_FOCUSED_TESTED','Global actor/invocation maxima, implicit graphs, finite allocator/runtime costs, preventive admission and verified physical release',
 'Disposition remaining allocation candidates; expand exact producer/lifetime/overlap proof','Payload facts cannot admit materialization')
item('R4-INVENTORY','LOCAL','scripts/p212/allocation-inventory-a402.mjs','export function inventory402',
 '1069_CANDIDATES_2_REVIEWED','1067 candidate semantic dispositions plus implicit/runtime/kernel allocation coverage',
 'Review exact source/caller/creator and reserve-before-effect/terminal edges for each active site','Inventory incomplete; no finite whole-engine bound')
item('R4-A22','LOCAL',base+'inspectionMemory.node.ts','export const A22_UNPROVED_TERMS',
 'CANONICAL_REFUSAL_PRESERVED','All six maximum-live terms, overlap and preventive hard-bound evidence',
 'Prove actual finite producer/actor/layout/retention costs without using payload estimates or cgroup ceilings as reservation',
 'A22 remains REFUSED; no production acquisition/admission')
item('R4-PRODUCTION','LOCAL',base+'privateConnectionA29.node.ts','function throwBeforeOpening29',
 'REFUSAL_PRESERVED','Complete trusted original/Scratch/actor/Guardian/Backup topology and cleanup plus admission prerequisites',
 'Complete source composition, exact descriptor identities, quiescence, Close Effects and terminal obligations',
 'Production Store opener must not be enabled')
item('R5-IDENTITY','LOCAL_DEFERRED_ACCEPTANCE',base+'physicalCatalogFile.node.test.ts','const original = physicalFixtureIdentity(source)',
 'CONNECTED_COMPILED_DB_EXECUTION_NOT_RUN','Execute actual file/WAL/Scratch catalog, incompatible/legacy, profile, limit, FK and callback-failure cases in approved fixture context',
 'New filesystem negatives passed; DB path and physical acceptance still require their own evidence',
 'R5 not accepted by these 10 tests')
item('METADATA','LOCAL',base+'metadataLifecycleWave2.node.h','metadata',
 'INHERITED_NOT_CLOSED','Complete real local metadata reserve-before-effect and verified terminal release across actual callers',
 'Audit production pool custody, slot/object identity, quarantine and cleanup edges','Local backing cannot become B03 provider capacity')
item('TEN-CATEGORIES','LOCAL',base+'storageSitesA403.node.h','r403_sites',
 'SOURCE_DECLARATIONS_NOT_ACCEPTANCE','Every real producer: role/source token, category, reservation, first effect, holder graph, cleanup and recovery evidence',
 'Finish/audit actual ten-category caller integration; retain refusal of unsupported producers','Category declarations alone do not close storage lifecycle')
item('B03','EXTERNAL_PROVIDER',base+'providerReservationA40.node.h','static inline int r40_provider_reserve',
 'UNKNOWN','Authenticated Replit/provider reserve/verify/release protocol, signed body, pinned verifier key/issuer/workspace/volume/lease binding',
 'Continue local pools and source engineering without fabricating external authority','Capacity NOT_RESERVED')
item('RUNTIME-MAPPING-COW','QUALIFICATION_AUTHORITY_PLATFORM',base+'catalogReaderA28.node.c','loadedImageA415.node.h',
 'NOT_QUALIFIED','Reconcile runtime authority and prove exact kernel backing identity/COW; file/path/hash equality alone insufficient',
 'Preserve mapping mismatch refusal and complete static actor/loader/DSO custody source coverage',
 'New combined DSO is compiled but unloaded; no native acceptance')
item('SETTLEMENT','OWNER_OPERATION_SPECIFIC',base+'lifecycleControllerWave4.node.h','terminal_authority424',
 'NO_NEW_DECISION_INFERRED','Any operation-specific persisted-settlement authority still required by governing Owner lifecycle decisions',
 'Complete independent lifecycle source/cleanup and retain unresolved obligations','No invented terminal settlement or reservation grant')
item('DEV-PUBLICATION','PLATFORM_GIT_WRITE_GUARD','scripts/ci/dev_feedback.py','def publication_plan',
 'BLOCKED_NOT_PUBLISHED','Supported Git write path; ordinary staging was blocked despite current Owner authority',
 'Continue source work; no override, alternate index or fabricated CI receipt','No new commit/push or same-SHA Actions evidence')
save('RESIDUAL_MATRIX.json',residual)
source=(ROOT/base/'storageSitesA403.node.h').read_text()
pattern=r'\{(R39_[A-Z_]+),(R403_SCOPE_[A-Z_]+),(\d+),([01]),UINT64_C\((0x[0-9a-f]+)\),\s*([^,]+),"([^"]+)","([^"]+)"\}'
categories=['MAIN','WAL','SHM','SQLiteTemp','WorkerFiles','Scratch','Registry','CleanupJournal','RecoveryMetadata','Other']
found=re.findall(pattern,source);assert len(found)==10
category_rows=[]
for n,(enum,scope,operations,owner,token,leaf,path,symbol)in enumerate(found):
 text=(ROOT/path).read_text()
 category_rows.append({'category':n,'canonicalName':categories[n],'enum':enum,'scope':scope,
  'operationsMask':int(operations),'ownerRequest':bool(int(owner)),'sourceToken':token,'leafExpression':leaf.strip(),
  'declaredProducer':{'path':path,'symbol':symbol,'sha256':sha(text.encode()),
   'line':1 if symbol=='<module>'else text[:text.find(symbol)].count('\n')+1},
  'declaration':location(base+'storageSitesA403.node.h',enum+','),'state':'NOT_ACCEPTED_IN_THIS_CHECKPOINT',
  'remainingEvidence':'Actual caller, canonical path/category validation before effects, reservation/copy/recovery/cleanup/terminal holder evidence',
  'providerReservation':'UNKNOWN','newRuntimeAcceptance':'NOT_RUN'})
save('TEN_CATEGORY_MATRIX.json',category_rows)
save('STATUS.json',{'SOURCE_COMPLETE':False,'BUILD_VERIFIED':{'scope':'Changed/dependent TS noEmit and current-input combined C shared image with warnings as errors','result':True},
 'TEST_VERIFIED':{'scope':'41 distinct source/filesystem/scanner tests only','result':True},
 'NATIVE_RUNTIME_VERIFIED':False,'QUALIFIED':False,'UNIT_CLOSED':False,'U1':'CLOSED','U2':'OPEN',
 'U3':'NOT_ACTIVATED','U4':'NOT_ACTIVATED','applicationAdmission':'CLOSED','nativeMaterialization':'REFUSED',
 'capacityStatus':'NOT_RESERVED','accountingComplete':False,'newHostedCI':'NOT_RUN_PLATFORM_GIT_WRITE_GUARD'})
save('FIRST_FAILURE_TRIAGE.json',[
 {'attempt':'checks-attempt1','classification':'NEW_SOURCE_PROOF_DEFECT','originalResult':'13 passed, 6 failed',
  'cause':'Cleanup ordering searched first file-wide withInspectionCleanup, selecting scalar instead of acquisition',
  'solution':'Scope search to acquirePrivateRowBody28; preserve exact source hashes and cleanup edge'},
 {'attempt':'checks-attempt2','classification':'NEW_PROJECTION_DEFECT','originalResult':'20 passed, 2 failed',
  'cause':'Historical projection import literal omitted actual spaces','solution':'Exact literal plus required full historical hash'},
 {'attempt':'allocation-inventory.json','classification':'SCANNER_SOURCE_ATTRIBUTION_DEFECT',
  'cause':'Anonymous cleanup callback replaced lexical creator identity','solution':'Nearest named lexical producer with distinct offsets/ordinals and exact hashes'},
 {'attempt':'prepare-review','classification':'EVIDENCE_GENERATOR_DEFECT','originalResult':'AssertionError before source export',
  'cause':'Manifest file records treated as hash strings','solution':'Read sha256 field; no manifest/source waiver'},
 {'attempt':'package-attempt1','classification':'EVIDENCE_GENERATOR_DEFECT','originalResult':'Reference byte comparison AssertionError',
  'cause':'show-ref output compared to for-each-ref output with different formats',
  'solution':'Use exact original for-each-ref command; refs themselves did not move'},
 {'attempt':'ordinary git add','classification':'PLATFORM_GIT_WRITE_GUARD','exitCode':254,
  'resolution':'Stopped. HEAD/index/staged/refs remained unchanged; no override'}])
(OUT/'prepare-review-attempt1.tool.txt').write_text(
 'Transcribed from the original tool response, not represented as captured process stderr:\n'
 'prepare-review.py, line 17: assert sha(new)==after[path]\nAssertionError\n')
(OUT/'package-attempt1.tool.txt').write_text(
 'Transcribed from original tool response, not represented as captured process stderr:\n'
 'package.py, line 23: assert git(show-ref)==before-refs\nAssertionError\n'
 'The before-refs command was for-each-ref with explicit refname/objectname/symref format.\n')
(OUT/'git-write-guard.tool.txt').write_text(
 'Transcribed from the original tool response; outer command exit code 254:\n'
 'Modifying the workspace `.git` directory requires increased scrutiny. '
 'Some commands can seriously interact with Replit Git setup and degrade the user experience. '
 'Reported boundary: /home/runner/workspace/.git/index.lock\n'
 'The suggested override was NOT applied. No stage, commit or push succeeded.\n')
(OUT/'outgoing-history-source.diff').write_bytes(git('diff','--binary','--no-ext-diff',
 '1b6bf883b7704220dec1e290ad1ed99d0e70a72d','HEAD'))
(OUT/'ending-working.diff').write_bytes(git('diff','--binary','--no-ext-diff'))
# Actual complete relevant source, not just changed snippets.
source_paths=[]
for prefix in ['artifacts/rahal/lib/rawEvidence/persistence','scripts/p212','docs/authority']:
 for p in sorted((ROOT/prefix).rglob('*')):
  if p.is_file()and not p.is_symlink()and 'native-artifacts'not in p.parts and p.suffix in ['.ts','.mts','.mjs','.c','.h','.py','.json','.md']:
   source_paths.append(p)
for name in ['replit.md','docs/engineering/README.md','docs/engineering/GATE_EVIDENCE_TEMPLATE.md','docs/engineering/POST_PUSH_REVIEW.md']:
 source_paths.append(ROOT/name)
for root in ['.agents/skills','.github/skills']:
 source_paths.extend((ROOT/root).glob('*/SKILL.md'))
for p in source_paths:
 target=OUT/'full-u2-source'/p.relative_to(ROOT);target.parent.mkdir(parents=True,exist_ok=True)
 if target.exists():assert target.read_bytes()==p.read_bytes()
 else:shutil.copyfile(p,target)
save('FULL_SOURCE_INDEX.json',{str(p.relative_to(ROOT)):sha(p.read_bytes())for p in sorted(source_paths)})
(OUT/'README.md').write_text(
 '# Actual Main U2 source/change/evidence package\n\n'
 'Read REPORT.md, STATUS.json and RESIDUAL_MATRIX.json first. U2 OPEN; U3/U4 inactive.\n'
 'complete-source.diff contains all 11 changed/new source paths. CHANGED_FILES.json gives before/after hashes.\n'
 'before-images and ABSENT_BEFORE.json preserve the entry versions. full-u2-source contains current relevant source.\n'
 'Raw first/final command logs, current native compile/header/artifact, manifests, remote refs and Git guard evidence are included.\n'
 'No GitHub synchronization, production admission, complete accounting, native qualification or unit acceptance is claimed.\n')
# Verify manifest and ZIP contents independently; exclude archive itself and its
# external receipt to avoid circular hash claims.
archive=OUT/'RAHAL_P2.12_U2_MAIN_CONTINUATION_SOURCE_AND_EVIDENCE.zip'
files=sorted(p for p in OUT.rglob('*')if p.is_file()and not p.is_symlink()and p!=archive
 and p.name not in ['SHA256SUMS.json','DELIVERY.json'])
hashes={str(p.relative_to(OUT)):sha(p.read_bytes())for p in files}
save('SHA256SUMS.json',hashes)
files.append(OUT/'SHA256SUMS.json')
with zipfile.ZipFile(archive,'x',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for p in files:z.write(p,p.relative_to(OUT))
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None
 assert len(z.namelist())==len(set(z.namelist()))==len(files)
 for name,digest in hashes.items():assert sha(z.read(name))==digest,name
 for row in rows:assert sha(z.read('changed-source/'+row['path']))==row['afterSHA256']
delivery={'archive':str(archive.relative_to(ROOT)),'bytes':archive.stat().st_size,
 'sha256':sha(archive.read_bytes()),'entries':len(files),'allEntriesVerified':True,
 'changedProductionAndToolingFiles':len(rows),'fullRelevantSourceFiles':len(source_paths),
 'sourceFilesBefore':len(before_source['files']),'sourceFilesAfter':len(after_source['files']),
 'endingHEAD':ending['head'],'endingIndexSHA256':ending['indexSHA256'],
 'UNIT_CLOSED':False,'U2':'OPEN'}
save('DELIVERY.json',delivery);print(json.dumps(delivery,indent=2))
