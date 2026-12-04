"""One explicit, authorized ordinary push; never retry or bypass a guard."""
from pathlib import Path
import subprocess,runpy,json,hashlib,datetime
OUT=Path(__file__).resolve().parent
G=runpy.run_path('scripts/rahal_source_manifest.py')['GIT']
g=lambda *a:subprocess.check_output(G+list(a))
head='965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5'
target='refs/heads/chore/dev-workspace-auth-hardening'
before=json.loads((OUT/'before-identity.json').read_text())
assert g('rev-parse','HEAD').decode().strip()==head==before['head']
assert g('branch','--show-current').decode().strip()=='chore/dev-workspace-auth-hardening'
assert not g('status','--porcelain')and not g('diff','--cached','--name-only')
assert hashlib.sha256(Path('.git/index').read_bytes()).hexdigest()==before['indexSHA256']
assert g('remote','get-url','origin').decode().strip()=='https://github.replit.internal/newjob215216-cmd/rahal.git'
hook=Path(g('rev-parse','--git-path','hooks/pre-push').decode().strip())
assert not hook.exists(),'Unexpected pre-push hook: stop before execution'
remote=g('ls-remote','--symref','origin','HEAD','refs/heads/*')
(OUT/'immediate-pre-push-refs.stdout').write_bytes(remote)
assert 'ref: refs/heads/main\tHEAD' in remote.decode()
refs={line.split()[1]:line.split()[0]for line in remote.decode().splitlines()if not line.startswith('ref:')}
assert refs==before['remoteRefs']
assert refs[target]=='1b6bf883b7704220dec1e290ad1ed99d0e70a72d'
assert refs['refs/heads/main']=='f53eabb3c6a552b603d9d169a146281a765d2f86'
assert subprocess.run(G+['merge-base','--is-ancestor',refs[target],head]).returncode==0
workflows=json.loads((OUT/'workflow-remote-identities.json').read_text())
assert len(workflows)==6 and all(r['status']==200 and r['matchesLocal']for r in workflows)
review=json.loads((OUT/'outgoing-review-inputs.json').read_text())
assert review['allPathsWithinApprovedRoots']and not review['credentialSignatureFindings']
assert review['outgoingCount']==29 and len(review['uniquePaths'])==77
command=['git','push','--porcelain','--no-follow-tags','origin',head+':'+target]
ledger={'authority':'attached_assets/Pasted-We-need-to-publish-the-already-reviewed-RAHAL-P2-12-U2-_1795895627005.txt',
 'authoritySHA256':hashlib.sha256(Path('attached_assets/Pasted-We-need-to-publish-the-already-reviewed-RAHAL-P2-12-U2-_1795895627005.txt').read_bytes()).hexdigest(),
 'HEAD':head,'target':target,'oldRemote':refs[target],'Main':refs['refs/heads/main'],
 'preflight':'PASSED','sourceRepairCycles':0,'commitCreated':False,'force':False,
 'pushAttempts':1,'command':command,'startedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
with(OUT/'publication-ledger.json').open('x')as f:json.dump(ledger,f,indent=2)
# Ordinary inherited environment and PATH preserve the platform Git Write Guard.
# No alternative executable, index, credential, Git configuration or API write.
p=subprocess.run(command,capture_output=True,timeout=240)
(OUT/'push.stdout').write_bytes(p.stdout);(OUT/'push.stderr').write_bytes(p.stderr)
receipt={**ledger,'exitCode':p.returncode,'stdoutSHA256':hashlib.sha256(p.stdout).hexdigest(),
 'stderrSHA256':hashlib.sha256(p.stderr).hexdigest(),'finishedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
 'stoppedAfterAttempt':True}
with(OUT/'push-result.json').open('x')as f:json.dump(receipt,f,indent=2)
print(json.dumps(receipt,indent=2));print(p.stdout.decode());print(p.stderr.decode())
raise SystemExit(p.returncode)
