"""Owner-authorized ordinary validation-branch Git, without guard bypasses."""
import subprocess,json,hashlib,re,sys
from pathlib import Path
OUT=Path(__file__).resolve().parent
BASE="800bdf2ab19e999efe856a10ee74ce811f865d87"
BRANCH="ci/p212-u2-validation-800bdf2a-20261130"
P="artifacts/rahal/lib/rawEvidence/persistence/"
allowed={P+x for x in ["catalogAllocationProof.node.ts","connectionHostA29.node.c",
 "nativeResourceBoundary.node.h","resourceCatalogProofA34.node.ts","runtimeAllocationProof.node.ts"]}
allowed|={"scripts/p212/"+x for x in ["guardian-holder-retainers.test.c","local-category-root.test.c",
 "local-core-boundary.test.c","mapping-ownership-joins.test.mjs","producer-resource-scopes.test.mjs",
 "resource-callback-custody.test.c","storage-catalog-recovery.node.test.ts","supported-lifecycle.test.mjs",
 "recovered-holder-obligations.test.c","storage-crash-worker.mjs","native-contract-concurrency.test.c"]}
allowed|={"scripts/p212/verification/"+x for x in [
 "__init__.py","engine.py","bootstrap.py","model.mjs","run.py","test_engine.py","typecheck.mjs"]}
allowed|={".github/workflows/rahal-p212-validation.yml","docs/engineering/P212_VERIFICATION.md"}
records=[]
def git(*args,write=False):
 cmd=["git",*args] if write else ["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false",*args]
 r=subprocess.run(cmd,capture_output=True)
 # Do not export credentials even when a native Git error prints a URL.
 redact=lambda b:re.sub(rb"(https?://)[^/@\s]+(?::[^/@\s]*)?@",rb"\1[REDACTED]@",b)
 label=f"git-{len(records)+1:02}"
 for suffix,data in [("stdout",r.stdout),("stderr",r.stderr)]:
  with (OUT/(label+"."+suffix)).open("xb") as f:f.write(redact(data))
 records.append({"command":cmd,"exit":r.returncode,"write":write,"raw":label})
 with (OUT/(label+".json")).open("x") as f:json.dump(records[-1],f,indent=2)
 if r.returncode:raise RuntimeError("NATIVE_GIT_BOUNDARY:"+label+":"+str(r.returncode))
 return r.stdout.decode().strip()
try:
 assert git("rev-parse","HEAD")==BASE
 assert not git("diff","--cached","--name-only")
 changed=set(git("diff","--name-only").splitlines())|set(git("ls-files","--others","--exclude-standard").splitlines())
 assert changed==allowed,{"unexpected":sorted(changed-allowed),"missing":sorted(allowed-changed)}
 git("diff","--check")
 workflows=[]
 for p in sorted(Path(".github/workflows").glob("*")):
  text=p.read_text();match=re.search(r"(?ms)^on:\n(.*?)(?=^[A-Za-z]|\Z)",text)
  workflows.append({"path":str(p),"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),
   "triggers":match.group(1) if match else "INLINE_OR_MISSING_REQUIRES_REVIEW"})
 assert all(not re.search(r"(?i)\b(deploy|publish|release)\b",p.read_text()) for p in
            [Path(".github/workflows/rahal-p212-validation.yml")])
 proof={"scope":sorted(allowed),"base":BASE,"validationBranch":BRANCH,"workflows":workflows,
 "review":"Only new push trigger ci/p212-u2-validation-* matches. Existing push is development-only; others are manual/reusable/scheduled. No deployment jobs introduced.",
 "outgoingDevelopmentCounts":git("rev-list","--left-right","--count","965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5...HEAD"),
 "outgoingHistory":git("log","--format=fuller","965c5c3d323e53bf4c3f5e74ef2c9e568ad49ef5..HEAD"),
 "defaultBranchSHA":"f53eabb3c6a552b603d9d169a146281a765d2f86"}
 with (OUT/"publication-scope-and-trigger-proof.json").open("x") as f:json.dump(proof,f,indent=2)
 if sys.argv[1:]!=["publish"]:raise SystemExit("AUDIT_ONLY")
 git("switch","-c",BRANCH,write=True)
 git("add","--",*sorted(allowed),write=True)
 assert set(git("diff","--cached","--name-only").splitlines())==allowed
 git("diff","--cached","--check")
 git("diff","--cached","--binary")
 git("commit","-m","fix(p212): preserve native custody and add source-bound validation",write=True)
 commit=git("rev-parse","HEAD");assert git("rev-parse","HEAD^")==BASE
 assert set(git("diff-tree","--no-commit-id","--name-only","-r",commit).splitlines())==allowed
 assert not git("status","--porcelain")
 git("push","origin","HEAD:refs/heads/"+BRANCH,write=True)
 with (OUT/"publication-result.json").open("x") as f:json.dump({"status":"PUSH_SUCCEEDED","sha":commit,"parent":BASE,"branch":BRANCH},f,indent=2)
except Exception as error:
 with (OUT/"publication-boundary.json").open("x") as f:json.dump({"status":"BLOCKED","error":str(error),
  "records":records,"bypassAttempted":False,"MainPushAttempted":False},f,indent=2)
 print(str(error));raise SystemExit(3)
