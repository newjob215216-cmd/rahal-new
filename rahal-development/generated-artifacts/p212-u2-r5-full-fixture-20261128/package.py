"""Deliver actual R5 raw results and the existing eleven-file source candidate."""
from pathlib import Path
import json,hashlib,subprocess,runpy,zipfile,shutil
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
RESULTS=OUT/'analysis-attempt2'
sha=lambda b:hashlib.sha256(b).hexdigest()
def save(name,obj):
 with(OUT/name).open('x')as f:json.dump(obj,f,indent=2);f.write('\n')
M=runpy.run_path('scripts/rahal_source_manifest.py')
git=lambda *a:subprocess.check_output(M['GIT']+list(a))
entry=json.loads((OUT/'before-identity.json').read_text())
assert git('rev-parse','HEAD').decode().strip()==entry['head_commit']
assert git('status','--porcelain')==b''
assert sha(Path('.git/index').read_bytes())==entry['index_sha256']
assert git('for-each-ref','--format=%(refname) %(objectname) %(symref)')==(OUT/'before-refs.txt').read_bytes()
assert git('ls-files','--stage','-z')==(OUT/'before-index-entries.bin').read_bytes()
assert git('ls-files','-v')==(OUT/'before-index-flags.txt').read_bytes()
manifest=json.loads((OUT/'after-source-manifest.json').read_text())
for p,record in manifest['files'].items():
 assert record['kind']=='file'and sha((ROOT/p).read_bytes())==record['sha256'],p
publication=json.loads((RESULTS/'GIT_PANE_PUBLICATION_LIST.json').read_text())
prior=ROOT/'generated-artifacts/p212-u2-main-continuation-20261128'
def copy(path,target):
 target.parent.mkdir(parents=True,exist_ok=True)
 assert not target.exists()
 shutil.copyfile(path,target)
for row in publication['paths']:
 source=ROOT/row['path'];assert sha(source.read_bytes())==row['afterSHA256']
 copy(source,OUT/'reviewed-candidate/changed-source'/row['path'])
 if row['beforeSHA256']:
  old=prior/'before-images'/row['path'];assert sha(old.read_bytes())==row['beforeSHA256']
  copy(old,OUT/'reviewed-candidate/before-images'/row['path'])
save('reviewed-candidate-absent-before.json',[r['path']for r in publication['paths']if not r['beforeSHA256']])
copy(prior/'complete-source.diff',OUT/'reviewed-candidate/complete-source.diff')
copy(ROOT/'scripts/p212/sqlite-isolation.mjs',OUT/'tooling/sqlite-isolation.mjs')
copy(prior/'check.mjs',OUT/'tooling/changed-types-check.mjs')
source_files=[]
for base in ['artifacts/rahal/lib/rawEvidence/persistence','scripts/p212','docs/authority']:
 for p in sorted((ROOT/base).rglob('*')):
  if p.is_file()and not p.is_symlink()and 'native-artifacts'not in p.parts and p.suffix in ['.ts','.mts','.mjs','.c','.h','.py','.md','.json']:
   copy(p,OUT/'full-u2-source'/p.relative_to(ROOT));source_files.append(p)
save('FULL_SOURCE_INDEX.json',{str(p.relative_to(ROOT)):sha(p.read_bytes())for p in source_files})
save('DELIVERY_STATE.json',{'tests':30,'passed':30,'failed':0,'skipped':0,'suiteRuns':1,
 'sourceChanges':0,'existingCandidatePaths':11,'existingCandidateCommit':entry['head_commit'],
 'sourcePreserved':True,'publicationTarget':'chore/dev-workspace-auth-hardening','GitWritesAttempted':False,
 'pushPerformed':False,'hostedCIRun':False,'R3':'OPEN','R4':'OPEN','R5':'OPEN','U2':'OPEN',
 'U3':'NOT_ACTIVATED','U4':'NOT_ACTIVATED','applicationAdmission':'CLOSED','nativeMaterialization':'REFUSED',
 'capacityStatus':'NOT_RESERVED','accountingComplete':False})
(OUT/'README.md').write_text(
 '# R5 full fixture results and exact source publication evidence\n\n'
 'Start with REPORT.md. The whole approved test file passed once: 30/30, no skips.\n'
 'analysis-attempt2 contains the verified SQL, transaction, observer, metadata and preservation matrices.\n'
 'attempt1 contains the actual full suite and preflight command receipts, raw stdout/stderr and independent JSONL.\n'
 'The first failed evidence parser and its raw error are retained separately. No test rerun/source repair was needed.\n'
 'The exact eleven source paths are ALREADY COMMITTED at 965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5.\n'
 'Do not stage/recreate that commit. No Git writes or push occurred in this run.\n'
 'reviewed-candidate includes current actual files, before-images/additions and the existing complete diff.\n'
 'full-u2-source includes complete current relevant source; its hash index is included.\n'
 'R3/R4/R5/U2 remain OPEN; U3/U4 inactive. Disposable fixture success is not production acceptance.\n')
archive=OUT/'RAHAL_P2.12_U2_R5_FULL_FIXTURE_AND_PUBLICATION_EVIDENCE.zip'
files=sorted(p for p in OUT.rglob('*')if p.is_file()and not p.is_symlink()and p!=archive and p.name not in ['SHA256SUMS.json','DELIVERY.json'])
index={str(p.relative_to(OUT)):sha(p.read_bytes())for p in files}
save('SHA256SUMS.json',index);files.append(OUT/'SHA256SUMS.json')
with zipfile.ZipFile(archive,'x',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for p in files:z.write(p,p.relative_to(OUT))
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None
 assert len(z.namelist())==len(set(z.namelist()))==len(files)
 for name,digest in index.items():assert sha(z.read(name))==digest,name
 for row in publication['paths']:assert sha(z.read('reviewed-candidate/changed-source/'+row['path']))==row['afterSHA256']
receipt={'filePath':str(archive.relative_to(ROOT)),'bytes':archive.stat().st_size,
 'sha256':sha(archive.read_bytes()),'entries':len(files),'allArchiveChecksumsVerified':True,
 'tests':30,'passed':30,'sourceChanges':0,'candidateCommit':entry['head_commit'],
 'priorElevenPathsPreserved':True,'publicationPerformed':False,'U2':'OPEN'}
save('DELIVERY.json',receipt);print(json.dumps(receipt,indent=2))
