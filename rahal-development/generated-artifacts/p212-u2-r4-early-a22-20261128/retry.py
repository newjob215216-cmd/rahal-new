"""Preserve/classify first test failure; change only its invalid term oracle."""
from pathlib import Path
import hashlib,json,os
OUT=Path(__file__).resolve().parent
checks=OUT/"checks"
sha=lambda b:hashlib.sha256(b).hexdigest()
first=(checks/"focused.stdout").read_text()+(checks/"focused.stderr").read_text()
assert "cache_size is only a suggestion" in first
assert json.loads((checks/"focused.receipt.json").read_text())["exitCode"]==1
triage={"classification":"Test Defect","disposition":"CONFIRMED",
 "observed":"Four cases failed in canonicalRefusal's split-on-semicolon structured-term assertion; ten passed",
 "cause":"A22_UNPROVED_TERMS[2] contains an internal semicolon. Joining then splitting is not a lossless inverse",
 "exactMessageAssertion":"Passed before the failing structured comparison",
 "repair":"Keep exact original message equality and compare canonical structured terms directly",
 "canonicalPolicyOrProductionChangeForRepair":False,"newSourceAffected":"productionInspectionSession.node.test.ts",
 "originalFocusedStdoutSHA256":sha((checks/"focused.stdout").read_bytes()),
 "originalFocusedStderrSHA256":sha((checks/"focused.stderr").read_bytes()),
 "retryScope":"same affected maintained test file and directly affected TypeScript checks only"}
with(OUT/"FIRST_FAILURE_TRIAGE.json").open("x")as f:json.dump(triage,f,indent=2);f.write("\n")
# The failed runner retained its empty private root. No recursive removal and
# no unknown objects; this is test-directory housekeeping, never lease release.
root=Path(json.loads((checks/"environment-policy.json").read_text())["privateRoot"])
assert str(root).startswith("/tmp/rahal-p212-r4-a22-")
assert root.resolve()==root and root.is_dir()and root.stat().st_uid==os.geteuid()
assert root.stat().st_mode&0o777==0o700
remaining=sorted(str(p.relative_to(root))for p in root.rglob("*"))
assert not remaining,"Refuse to remove unknown fixture objects"
root.rmdir()
with(OUT/"FIRST_ATTEMPT_CLEANUP.json").open("x")as f:json.dump({
 "root":str(root),"remaining":remaining,"removed":not root.exists(),"SQLiteConnectionAuditPresent":False,
 "productionLeaseExists":False,"canonicalCapacityReleased":False},f,indent=2);f.write("\n")
source=(OUT/"run.py").read_text()
source=source.replace('CHECKS=OUT/"checks"','CHECKS=OUT/"checks-after-test-oracle-fix"')
exec(compile(source,str(OUT/"run.py"),"exec"),globals())
