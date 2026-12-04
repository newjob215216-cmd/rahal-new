from pathlib import Path
import json,hashlib,re,subprocess,csv,collections
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
NODE="0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
OLD=NODE[1:]+NODE[0]
SUPPORT="39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
OLD_SUPPORT=SUPPORT[2:]+SUPPORT[:2]
P="artifacts/rahal/lib/rawEvidence/persistence/"
def save(n,v):
 with(OUT/n).open('x')as f:json.dump(v,f,indent=2);f.write('\n')
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
refs=json.loads(Path('generated-artifacts/p212-native-runtime-readonly-20261128/fingerprint-references.json').read_text())
assert len(refs)==70
forensic={"scripts/p212/package-a421.py","scripts/p212/package-a422.py","scripts/p212/build-a418.py"}
def classify(path,line,text):
 if path.startswith(P):
  if path.endswith(".md"):return "Historical evidence or receipt","Preserved measured build report"
  if path.endswith(".test.ts")or any(x in path for x in ("focusedA","FocusedA","MappingA","runtimeScopeA","scratchCleanupA","SourceA")):
   return "Regression test expectation","Maintained fixture/test runtime precondition; no execution authorized"
  if Path(path).name.startswith(("buildA","inspectionBuild")):
   return "Active build or packaging input","Strict build manifest identity check"
  return "Active production/runtime enforcement","Current actor/loader/Store identity boundary"
 if path=="scripts/ci/commands.json":return "Active CI inventory","Native inventory only; no native CI executor enabled"
 if path=="scripts/p212/README-a33.md":
  return ("Quoted authority instruction","Quoted superseded A33 identity")if OLD in text else("Documentation or explanatory record","Corrected identity explanation")
 if path=="scripts/p212/owner-canonical-support-correction.md":
  return "Quoted authority instruction","Preserved Owner correction or superseded literal"
 if path in forensic:
  if path.endswith("build-a418.py")and "directiveSHA256"not in text:
   return "Active build or packaging input","Already-canonical artifact verification; historical directive field remains unchanged"
  if path.endswith("package-a422.py"):
   return "Historical evidence or receipt","Forensic assertion of the original A422 pin-only transformation, not a current runtime pin"
  return "Quoted authority instruction","Historical directive/conflict quoted in an earlier wave report generator"
 if path.endswith(".test.py"):return "Regression test expectation","Pure recovery-policy expected identity"
 if Path(path).name.startswith(("build","check","deliver","external-build")):
  return "Active build or packaging input","Already-canonical tooling artifact precondition"
 return "Active production/runtime enforcement","Existing runner/probe precondition, not permission to execute"
active={"Active production/runtime enforcement","Active build or packaging input","Active CI inventory","Regression test expectation"}
rows=[];changed=set();guarded=collections.Counter();bindings={}
for i,r in enumerate(refs,1):
 path=r["path"];line=(ROOT/path).read_text().splitlines()[r["line"]-1]
 assert line==r["text"],(i,path)
 category,reason=classify(path,r["line"],line);values=[v for v in (NODE,OLD)if v in line]
 action="CORRECT_EXECUTABLE_LITERAL"if category in active and OLD in line else"KEEP_ALREADY_CANONICAL"if category in active else"PRESERVE_UNCHANGED"
 if action.startswith("CORRECT"):changed.add(path)
 if category in active:guarded[path]+=1
 rows.append(dict(reference=i,**r,literalValues=values,category=category,reason=reason,action=action))
 path_before=OUT/"before-images"/path
 if not path_before.exists():
  path_before.parent.mkdir(parents=True,exist_ok=True);path_before.write_bytes((ROOT/path).read_bytes())
 bindings[path]=sha(ROOT/path)
save("70-reference-classification.json",rows)
with(OUT/"70-reference-classification.csv").open("x",newline="")as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
with(OUT/"70-reference-classification.md").open("x")as f:
 f.write("# All 70 prior reference records\n\nOne record contains both executable values; both are retained in `literalValues`.\n\n| # | Before path:line | Classification | Action | Reason |\n|---:|---|---|---|---|\n")
 for r in rows:f.write(f"|{r['reference']}|`{r['path']}:{r['line']}`|{r['category']}|{r['action']}|{r['reason']}|\n")
g=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false"]
support_output=subprocess.check_output(g+["grep","-n","-E",SUPPORT+"|"+OLD_SUPPORT,"HEAD","--","artifacts","scripts","docs/authority"]).decode()
support_rows=[];support_counts=collections.Counter()
for line in support_output.splitlines():
 _,path,number,text=line.split(":",3);category,reason=classify(path,int(number),text)
 action="CORRECT_SUPPORT_LITERAL"if category in active and OLD_SUPPORT in text else"KEEP_ALREADY_CANONICAL"if category in active else"PRESERVE_UNCHANGED"
 if action.startswith("CORRECT"):changed.add(path)
 if category in active:support_counts[path]+=1
 support_rows.append(dict(path=path,line=int(number),text=text,category=category,action=action,reason=reason))
 pb=OUT/"before-images"/path
 if not pb.exists():pb.parent.mkdir(parents=True,exist_ok=True);pb.write_bytes((ROOT/path).read_bytes())
 bindings[path]=sha(ROOT/path)
save("support-reference-classification.json",support_rows)
save("reference-input-hashes.json",bindings)
save("authorized-active-changes.json",sorted(changed))
save("guard-counts.json",{p:{"node":guarded[p],"support":support_counts[p]}for p in sorted(set(guarded)|set(support_counts))})
save("historical-source-exceptions.json",{p:sha(ROOT/p)for p in sorted(forensic)})
print(json.dumps({"referenceRecords":len(rows),"literalOccurrences":sum(len(r["literalValues"])for r in rows),
 "categories":dict(collections.Counter(r["category"]for r in rows)),
 "actions":dict(collections.Counter(r["action"]for r in rows)),
 "supportRecords":len(support_rows),"supportActions":dict(collections.Counter(r["action"]for r in support_rows)),
 "changedActivePaths":len(changed),"guardedSourcePaths":len(set(guarded)|set(support_counts))},indent=2))
