from pathlib import Path
import json,hashlib,subprocess,runpy,zipfile,shutil
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
G=runpy.run_path('scripts/rahal_source_manifest.py')['GIT']
git=lambda *a:subprocess.check_output(G+list(a))
sha=lambda b:hashlib.sha256(b).hexdigest()
def save(name,value):
 with(OUT/name).open('x')as f:json.dump(value,f,indent=2);f.write('\n')
head='965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5'
base='1b6bf883b7704220dec1e290ad1ed99d0e70a72d'
main='f53eabb3c6a552b603d9d169a146281a765d2f86'
proof=json.loads((OUT/'github-final-verification.json').read_text())
assert all(p['status']==200 for p in proof)
refs={row['ref']:row['object']['sha']for row in proof[0]['body']}
assert refs['refs/heads/main']==main
assert refs['refs/heads/chore/dev-workspace-auth-hardening']==head
assert proof[1]['body']['total_count']==len(proof[1]['body']['workflow_runs'])==1
run=proof[1]['body']['workflow_runs'][0]
assert run['id']==46184308694 and run['run_attempt']==1
assert run['head_sha']==head and run['status']=='completed'and run['conclusion']=='failure'
assert proof[2]['body']['sha']==head
assert git('rev-parse','HEAD').decode().strip()==head
assert git('rev-parse','HEAD^{tree}').decode().strip()==proof[2]['body']['tree']['sha']
assert git('status','--porcelain')==b''
assert json.loads((OUT/'CI_VERIFICATION.json').read_text())['publishedReportExactlyRebuilt']
preservation=json.loads((OUT/'PRESERVATION.json').read_text())
assert sha(Path('.git/index').read_bytes())==preservation['indexSHA256']
manifest=json.loads((OUT/'after-source-manifest.json').read_text())
for path,record in manifest['files'].items():
 assert record['kind']=='file'and sha((ROOT/path).read_bytes())==record['sha256'],path
review=json.loads((OUT/'outgoing-review-inputs.json').read_text())
sources=[]
for path in review['uniquePaths']:
 current=git('show',head+':'+path)
 assert(ROOT/path).read_bytes()==current
 target=OUT/'published-source'/path;target.parent.mkdir(parents=True,exist_ok=True)
 target.write_bytes(current)
 p=subprocess.run(G+['cat-file','-e',base+':'+path],capture_output=True)
 old=None
 if p.returncode==0:
  previous=git('show',base+':'+path);old=sha(previous)
  target=OUT/'before-images-outgoing-base'/path
  target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(previous)
 sources.append({'path':path,'atDevelopmentBaseSHA256':old,'atPushedHEADSHA256':sha(current),
  'absentAtBase':old is None,'currentBytes':len(current)})
assert len(sources)==77
save('PUBLISHED_SOURCE_INDEX.json',sources)
# Include unchanged verifier/workflow source for reproducible offline review.
tools=git('ls-files','-z','scripts/ci','.github/workflows','.github/actions').decode().split('\0')
tool_index={}
for path in filter(None,tools):
 p=ROOT/path
 if p.suffix not in ['.py','.json','.md','.mjs','.yml','.yaml']:continue
 data=p.read_bytes();target=OUT/'unchanged-ci-verifier-source'/path
 target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data);tool_index[path]=sha(data)
save('UNCHANGED_CI_VERIFIER_INDEX.json',tool_index)
(OUT/'README.md').write_text(
 '# Development publication and exact-commit CI evidence\n\n'
 'Read REPORT.md first. Development push succeeded; GitHub Main remained unchanged.\n'
 'RAHAL Development CI run 46184308694 attempt 1 completed with GitHub failure and verified aggregate BLOCKED.\n'
 'Fast PASS; Component BLOCKED/NOT RUN; Integration NOT APPLICABLE; post-push-review nonzero for BLOCKED.\n'
 'The original four GitHub artifacts and complete attempt/job logs are included. All artifact digests matched GitHub.\n'
 'The existing CI verifier independently rebuilt the published JSON/Markdown exactly from original evidence.\n'
 'Complete outgoing per-commit/net diffs, all 77 actual source files, base before-images/addition records and hashes are included.\n'
 'No application implementation, staging, new commit, force, Main write, deployment, repair, dispatch or rerun occurred.\n'
 'No manual Git Pane action remains. Native prerequisites require separate scope/input resolution.\n'
 'R3/R4/R5/U2 OPEN. U3/U4 inactive. Publication is not acceptance.\n')
archive=OUT/'RAHAL_P2.12_U2_DEVELOPMENT_PUBLICATION_AND_CI_EVIDENCE.zip'
excluded={archive.name,'DELIVERY.json','SHA256SUMS.json','package.stdout','package.stderr'}
files=sorted(p for p in OUT.rglob('*')if p.is_file()and not p.is_symlink()and p.name not in excluded)
checks={str(p.relative_to(OUT)):sha(p.read_bytes())for p in files}
save('SHA256SUMS.json',checks);files.append(OUT/'SHA256SUMS.json')
with zipfile.ZipFile(archive,'x',zipfile.ZIP_DEFLATED,compresslevel=6)as z:
 for p in files:z.write(p,p.relative_to(OUT))
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None
 assert len(z.namelist())==len(set(z.namelist()))==len(files)
 for name,digest in checks.items():assert sha(z.read(name))==digest,name
 for row in sources:assert sha(z.read('published-source/'+row['path']))==row['atPushedHEADSHA256']
receipt={'filePath':str(archive.relative_to(ROOT)),'bytes':archive.stat().st_size,'SHA256':sha(archive.read_bytes()),
 'entries':len(files),'archiveAndAllEntryHashesVerified':True,'pushedSHA':head,'branch':'chore/dev-workspace-auth-hardening',
 'MainUnchanged':main,'runID':46184308694,'attempt':1,'GitHubConclusion':'failure','unifiedReview':'BLOCKED',
 'rawArtifacts':4,'originalArtifactDigestsVerified':True,'publishedReviewExactlyRebuilt':True,
 'sourceChanges':0,'newCommits':0,'pushAttempts':1,'reruns':0,'U2':'OPEN','U3U4':'NOT_ACTIVATED'}
save('DELIVERY.json',receipt);print(json.dumps(receipt,indent=2))
