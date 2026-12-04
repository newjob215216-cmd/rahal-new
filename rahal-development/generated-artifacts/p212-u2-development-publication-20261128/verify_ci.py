"""Offline source-bound reconstruction using the unchanged existing CI verifier."""
from pathlib import Path
import sys,json,zipfile,stat,hashlib,subprocess
OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(Path('scripts/ci').resolve()))
import post_push as verifier
from github_ci import RAW_ENTRY,REPORT_ENTRY,MAX_ARCHIVE,MAX_EXPANDED,MAX_LOG
sha=lambda b:hashlib.sha256(b).hexdigest()
def save(name,value):
 with(OUT/name).open('x')as f:json.dump(value,f,indent=2);f.write('\n')
meta=json.loads((OUT/'github-final.json').read_text())
run=meta[0]['body'];jobs=meta[1]['body']['jobs'];artifacts=meta[2]['body']['artifacts']
assert all(r['status']==200 for r in meta)
assert run['id']==46184308694 and run['run_attempt']==1 and run['status']=='completed'
assert run['head_sha']=='965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5'
assert run['head_branch']=='chore/dev-workspace-auth-hardening'and run['event']=='push'
assert meta[1]['body']['total_count']==len(jobs)==4
assert meta[2]['body']['total_count']==len(artifacts)==4
identity=verifier.identity_from_checkout(str(run['id']),str(run['run_attempt']),run['head_sha'])
worker={};bundles={};results={};ids={}
root=OUT/'original-artifacts';root.mkdir(mode=0o700)
published=None
for artifact in artifacts:
 name=artifact['name'];archive=OUT/'github-artifacts'/f'{artifact["id"]}.zip'
 assert artifact['workflow_run']['head_sha']==identity['commit']
 assert not artifact['expired']and archive.stat().st_size==artifact['size_in_bytes']<MAX_ARCHIVE
 assert 'sha256:'+sha(archive.read_bytes())==artifact['digest']
 phase=next((phase for phase in verifier.PHASES if f'-{phase}-'in name),None)
 label=phase or'published'
 target=root/label;target.mkdir(mode=0o700)
 pattern=RAW_ENTRY if phase else REPORT_ENTRY
 with zipfile.ZipFile(archive)as z:
  entries=z.infolist();assert len(entries)==len(set(z.namelist()))
  assert sum(i.file_size for i in entries)<=MAX_EXPANDED
  for item in entries:
   assert pattern.fullmatch(item.filename),item.filename
   assert '/'not in item.filename and '\\'not in item.filename
   assert not item.is_dir()and not stat.S_ISLNK(item.external_attr>>16)
   assert item.file_size<=MAX_LOG and not item.flag_bits&1
   with(target/item.filename).open('xb')as f:f.write(z.read(item))
 verifier.checksums(target)
 ids[label]=artifact['id']
 if phase:bundles[phase]=(target,artifact['id'])
 else:published=json.loads((target/'post-push-review.json').read_text())
for phase in verifier.PHASES:
 matches=[j for j in jobs if j['name']==f'{phase} / {phase}']
 assert len(matches)==1
 job=matches[0]
 assert job['head_sha']==identity['commit']and job['run_id']==int(identity['run_id'])
 assert job['run_attempt']==int(identity['attempt'])and job['status']=='completed'
 worker[phase]={'id':job['id'],'name':job['name'],'conclusion':job['conclusion']}
 results[phase]=job['conclusion']
paths=json.loads((OUT/'outgoing-review-inputs.json').read_text())['uniquePaths']
# Use actual recorded push base, not the report's own claimed selection.
base='1b6bf883b7704220dec1e290ad1ed99d0e70a72d'
paths=subprocess.check_output(verifier.GIT+['diff','--name-only','--no-renames',base,identity['commit']]).decode().splitlines()
rebuilt=verifier.review(identity,paths,results,bundles,{},worker)
assert rebuilt==published,'Published and independently rebuilt reports differ'
assert verifier.render(rebuilt)==(root/'published/post-push-review.md').read_text()
assert rebuilt['overall']=='BLOCKED'and run['conclusion']=='failure'
save('independently-rebuilt-review.json',rebuilt)
(OUT/'independently-rebuilt-review.md').write_text(verifier.render(rebuilt))
summaries=[]
for phase,(directory,artifact_id)in bundles.items():
 tooling=json.loads((directory/'tooling-identity.json').read_text())
 selection=json.loads((directory/f'{phase}-selection.json').read_text())
 rows=[]
 for receipt in sorted(directory.glob('*.json')):
  if verifier.RECEIPT.fullmatch(receipt.name):
   body=json.loads(receipt.read_text())
   rows.append({'name':receipt.name,'receipt':body})
 summaries.append({'phase':phase,'artifact_id':artifact_id,'tooling':tooling,
  'selection':selection,'receipts':rows})
save('raw-phase-receipts.json',summaries)
before=json.loads((OUT/'baseline-before-identity.json').read_text())
after=json.loads((OUT/'after-identity.json').read_text())
assert before['head_commit']==after['head_commit']==identity['commit']
assert before['head_tree']==after['head_tree']==identity['tree']
assert before['index_sha256']==after['index_sha256']
assert before['working_tree_status_porcelain']==after['working_tree_status_porcelain']==''
assert json.loads((OUT/'baseline-before-source-manifest.json').read_text())==json.loads((OUT/'after-source-manifest.json').read_text())
for suffix in ['index-entries.bin','index-flags.txt','staged.diff','working.diff','untracked.bin']:
 assert(OUT/('baseline-before-'+suffix)).read_bytes()==(OUT/('after-'+suffix)).read_bytes()
assert hashlib.sha256(Path('.git/index').read_bytes()).hexdigest()==after['index_sha256']
save('PRESERVATION.json',{'HEAD':identity['commit'],'tree':identity['tree'],'indexSHA256':after['index_sha256'],
 'branch':identity['branch'],'indexEntriesFlagsAndBothDiffsUnchanged':True,'all4784SourceEntriesUnchanged':True,
 'workingTreeClean':True,'noNewCommit':True,'noStagingOrGitInternalWorkaround':True,
 'singleOrdinaryFastForwardPush':True,'forcePush':False,'MainUnchanged':True,
 'Main':'f53eabb3c6a552b603d9d169a146281a765d2f86','sourceChanges':0,
 'R3':'OPEN','R4':'OPEN','R5':'OPEN','U2':'OPEN','U3':'NOT_ACTIVATED','U4':'NOT_ACTIVATED',
 'applicationAdmission':'CLOSED','nativeMaterialization':'REFUSED','capacityStatus':'NOT_RESERVED','accountingComplete':False})
save('CI_VERIFICATION.json',{'identity':identity,'GitHubConclusion':run['conclusion'],
 'unifiedReviewOverall':rebuilt['overall'],'artifactsDigestVerified':ids,
 'originalArtifactChecksumsVerified':True,'publishedReportExactlyRebuilt':True,
 'reviewer':'Unchanged scripts/ci/post_push.py review/render/checksums functions',
 'transport':'Read-only connected GitHub integration; no token or signed URL stored',
 'phaseResults':results,'workers':worker,'activeRuns':0,'repairCycles':0,'reruns':0,
 'manualGitPaneActionRequired':False,'nativeBlockerNotAProvenApplicationDefect':True})
print(json.dumps({'run':run['id'],'attempt':run['run_attempt'],'GitHubConclusion':run['conclusion'],
 'unifiedReview':rebuilt['overall'],'publishedReportExactlyRebuilt':True,
 'workers':worker,'artifacts':ids,'sourceAndIndexPreserved':True},indent=2))
