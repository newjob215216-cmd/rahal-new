from pathlib import Path
import hashlib,json,subprocess,runpy,difflib
OUT=Path(__file__).resolve().parent;ROOT=Path.cwd()
M=runpy.run_path('scripts/rahal_source_manifest.py')
git=lambda *a:subprocess.check_output(M['GIT']+list(a))
sha=lambda b:hashlib.sha256(b).hexdigest()
before={p:v['sha256']for p,v in json.loads((OUT/'before-source-manifest.json').read_text())['files'].items()}
after={p:v['sha256']for p,v in json.loads((OUT/'after-source-manifest.json').read_text())['files'].items()}
initial=json.loads((OUT/'before-identity.json').read_text())
assert git('rev-parse','HEAD').decode().strip()==initial['head_commit']
assert git('diff','--cached')==b''
changed=[p for p in sorted(set(before)|set(after))if before.get(p)!=after.get(p)]
assert len(changed)==11 and all(p.startswith(('artifacts/rahal/lib/rawEvidence/persistence/','scripts/p212/'))for p in changed)
rows=[];diff=[]
for path in changed:
 new=(ROOT/path).read_bytes()
 assert sha(new)==after[path]
 old=git('show',initial['head_commit']+':'+path)if path in before else b''
 if path in before:
  assert sha(old)==before[path]
  target=OUT/'before-images'/path;target.parent.mkdir(parents=True,exist_ok=True)
  if target.exists():assert target.read_bytes()==old
  else:target.write_bytes(old)
 current=OUT/'changed-source'/path;current.parent.mkdir(parents=True,exist_ok=True);current.write_bytes(new)
 diff.extend(difflib.unified_diff(old.decode().splitlines(keepends=True),new.decode().splitlines(keepends=True),
  fromfile='a/'+path if path in before else '/dev/null',tofile='b/'+path))
 rows.append({'path':path,'status':'MODIFIED'if path in before else 'ADDED','beforeSHA256':before.get(path),
  'afterSHA256':after[path],'bytes':len(new)})
(OUT/'CHANGED_FILES.json').write_text(json.dumps(rows,indent=2)+'\n')
(OUT/'complete-source.diff').write_text(''.join(diff))
(OUT/'ABSENT_BEFORE.json').write_text(json.dumps([r['path']for r in rows if r['beforeSHA256']is None],indent=2))
history=json.loads((OUT/'outgoing-history-paths.json').read_text())
outside=[{'commit':r['commit'],'path':p}for r in history for p in r['paths']
 if not p.startswith(('artifacts/rahal/lib/rawEvidence/persistence/','scripts/p212/','docs/authority/'))]
assert not outside
receipt={'initialHEAD':initial['head_commit'],'stagedEmptyBefore':True,'changedPaths':rows,
 'wholeOutgoingCommits':len(history),'wholeOutgoingTouchedPaths':len({p for r in history for p in r['paths']}),
 'outsideOwnerU2SourceScope':outside,'protectedHealthWorkflowOrApplicationChanges':[],
 'review':'Manual source/caller/error-path review plus whole-history path/scope reconciliation; NOT gate acceptance',
 'sourceComplete':False,'U2':'OPEN','U3':'NOT_ACTIVATED','U4':'NOT_ACTIVATED',
 'tests':{'semanticAndComparator':23,'semanticMutations':3,'R5FilesystemAndWiring':10,'scanner':5,'totalDistinctFocused':41},
 'diffSHA256':sha((OUT/'complete-source.diff').read_bytes())}
(OUT/'PRE_PUBLICATION_REVIEW.json').write_text(json.dumps(receipt,indent=2))
print(json.dumps({'changed':len(rows),'modified':sum(r['status']=='MODIFIED'for r in rows),
 'added':sum(r['status']=='ADDED'for r in rows),'outgoingScope':len(history),'outside':outside},indent=2))
