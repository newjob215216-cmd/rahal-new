from pathlib import Path
import subprocess,runpy,json,hashlib,urllib.parse,datetime,re
OUT=Path(__file__).resolve().parent;ROOT=Path.cwd()
G=runpy.run_path('scripts/rahal_source_manifest.py')['GIT']
def run(name,*args):
 p=subprocess.run(G+list(args),capture_output=True)
 (OUT/(name+'.stdout')).write_bytes(p.stdout);(OUT/(name+'.stderr')).write_bytes(p.stderr)
 (OUT/(name+'.receipt.json')).write_text(json.dumps({'command':G+list(args),'exitCode':p.returncode},indent=2))
 assert p.returncode==0,(name,p.returncode)
 return p.stdout
def save(name,obj):(OUT/name).write_text(json.dumps(obj,indent=2)+'\n')
head=run('head','rev-parse','HEAD').decode().strip()
branch=run('branch','branch','--show-current').decode().strip()
status=run('status','status','--porcelain=v1','-z')
run('staged','diff','--cached','--binary','--no-ext-diff','--no-textconv')
run('working','diff','--binary','--no-ext-diff','--no-textconv')
run('index','ls-files','--stage','-z');run('flags','ls-files','-v')
run('refs','for-each-ref','--format=%(refname) %(objectname) %(symref)')
run('graph','log','--all','--reflog','--format=%H %P')
run('upstream-config','config','--get-regexp',r'^branch\.chore/dev-workspace-auth-hardening\.')
url=subprocess.check_output(G+['remote','get-url','origin']).decode().strip()
u=urllib.parse.urlsplit(url)
# Preserve the configured Replit Git proxy; never replace it to evade guards.
assert u.scheme=='https'and u.hostname=='github.replit.internal'
assert u.path=='/newjob215216-cmd/rahal.git'
api=json.loads((OUT/'github-preflight.json').read_text())
assert all(row['status']==200 for row in api)
assert api[0]['body']['full_name']=='newjob215216-cmd/rahal'
assert api[0]['body']['permissions']['push']is True
safe=urllib.parse.urlunsplit((u.scheme,u.hostname,u.path,'',''))
push=subprocess.check_output(G+['remote','get-url','--push','origin']).decode().strip()
assert push==url,'Distinct push URL: stop for scope review'
save('origin.json',{'fetchURL':safe,'pushURL':safe,'credentialsRedacted':True})
remote=run('remote-before','ls-remote','--symref','origin','HEAD','refs/heads/*').decode()
refs={line.split()[1]:line.split()[0]for line in remote.splitlines()if not line.startswith('ref:')}
matched=[name for name,sha in refs.items()if sha=='1b6bf883b7704220dec1e290ad1ed99d0e70a72d']
assert len(matched)==1,matched
target=matched[0]
assert target=='refs/heads/chore/dev-workspace-auth-hardening'
assert head=='965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5'
assert branch=='chore/dev-workspace-auth-hardening'and not status
assert refs['refs/heads/main']=='f53eabb3c6a552b603d9d169a146281a765d2f86'
assert 'ref: refs/heads/main\tHEAD' in remote
base=refs[target]
run('fast-forward-proof','merge-base','--is-ancestor',base,head)
run('ahead-behind','rev-list','--left-right','--count',base+'...'+head)
commits=run('outgoing-commits','rev-list','--reverse',base+'..'+head).decode().splitlines()
assert len(commits)==29
approved=('artifacts/rahal/lib/rawEvidence/persistence/','scripts/p212/','docs/authority/')
allpaths=set();records=[];scan=[];suspicious=[];diffs=[]
secret=re.compile(rb'(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[A-Z0-9]{16}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:postgres(?:ql)?|https?)://[^/\s:@]+:[^@\s]+@)')
for i,c in enumerate(commits):
 parents=run(f'commit-{i:02d}-parents','show','-s','--format=%P',c).decode().strip().split()
 assert len(parents)==1,('Unexpected merge/root commit',c)
 paths=run(f'commit-{i:02d}-paths','diff-tree','--no-commit-id','-r','--no-renames','--name-only','-z',c).decode().strip('\0').split('\0')
 assert all(p.startswith(approved)for p in paths),(c,paths)
 allpaths.update(paths)
 diff=run(f'commit-{i:02d}-full','diff','--binary','--no-ext-diff','--no-textconv','--no-renames',parents[0],c)
 diffs.append(diff)
 for p in paths:
  if subprocess.run(G+['cat-file','-e',c+':'+p],capture_output=True).returncode:continue
  content=subprocess.check_output(G+['show',c+':'+p]);matches=list(secret.finditer(content))
  if matches:suspicious.append({'commit':c,'path':p,'matches':len(matches)})
  scan.append({'commit':c,'path':p,'bytes':len(content),'sha256':hashlib.sha256(content).hexdigest(),'credentialSignatureMatches':len(matches)})
 records.append({'commit':c,'parent':parents[0],'paths':paths,'diffBytes':len(diff),'diffSHA256':hashlib.sha256(diff).hexdigest()})
assert len(allpaths)==77,len(allpaths)
net=run('complete-net-diff','diff','--binary','--no-ext-diff','--no-textconv','--no-renames',base,head)
(OUT/'complete-per-commit.diff').write_bytes(b'\n'.join(diffs))
run('net-stat','diff','--stat',base,head);run('net-name-status','diff','--name-status','--no-renames',base,head)
save('outgoing-review-inputs.json',{'origin':safe,'remoteTarget':target,'remoteBase':base,'HEAD':head,
 'branch':branch,'outgoingCount':len(commits),'uniquePaths':sorted(allpaths),'commits':records,
 'netDiffBytes':len(net),'perCommitDiffBytes':sum(map(len,diffs)),'allPathsWithinApprovedRoots':True,
 'credentialSignatureFindings':suspicious,'note':'Signature scan supplements complete human/source review; it is not proof of absence of all secrets.'})
save('content-scan.json',scan)
save('before-identity.json',{'head':head,'tree':subprocess.check_output(G+['rev-parse','HEAD^{tree}']).decode().strip(),
 'branch':branch,'indexSHA256':hashlib.sha256((ROOT/'.git/index').read_bytes()).hexdigest(),
 'remoteRefs':refs,'capturedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()})
print(json.dumps({'HEAD':head,'branch':branch,'remote':safe,'target':target,'base':base,
 'outgoing':len(commits),'uniquePaths':len(allpaths),'netDiffBytes':len(net),
 'perCommitDiffBytes':sum(map(len,diffs)),'credentialSignatureFindings':suspicious},indent=2))
