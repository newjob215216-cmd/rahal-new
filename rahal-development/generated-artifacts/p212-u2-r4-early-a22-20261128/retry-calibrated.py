"""Retain the coverage-observer failure and require a calibrated real counter."""
from pathlib import Path
import hashlib,json,os
OUT=Path(__file__).resolve().parent
failed=OUT/"checks-after-test-oracle-fix"
sha=lambda raw:hashlib.sha256(raw).hexdigest()
assert json.loads((failed/"focused.receipt.json").read_text())["exitCode"]==1
assert "ACTUAL_INHERITED_IMAGE_MODULE_COVERAGE_REQUIRED" in(failed/"focused.stdout").read_text()
with(OUT/"SECOND_FAILURE_TRIAGE.json").open("x")as f:
 json.dump({"classification":"Test Defect","disposition":"CONFIRMED",
 "observed":"13 cases passed; the test unconditionally required a wholly uncalled module in a precise coverage result",
 "provenBoundary":"Missing module coverage is insufficient evidence of resolver calls or zero calls",
 "hypothesis":"V8 omits wholly uncalled scripts; test must calibrate its observer",
 "repair":"Add one actual negative resolver witness AFTER early refusals and require exact count=1; any early resolution increments it",
 "canonicalCheckMocked":False,"productionSourceChangedForRepair":False,
 "stdoutSHA256":sha((failed/"focused.stdout").read_bytes()),
 "remainingTestScope":"affected test file plus directly affected TypeScript only"},f,indent=2);f.write("\n")
root=Path(json.loads((failed/"environment-policy.json").read_text())["privateRoot"])
assert str(root).startswith("/tmp/rahal-p212-r4-a22-")
assert root.resolve()==root and root.is_dir()and root.stat().st_uid==os.geteuid()
assert root.stat().st_mode&0o777==0o700
remaining=sorted(str(p.relative_to(root))for p in root.rglob("*"))
assert not remaining
root.rmdir()
with(OUT/"SECOND_ATTEMPT_CLEANUP.json").open("x")as f:
 json.dump({"root":str(root),"remaining":remaining,"removed":not root.exists(),
 "SQLiteConnectionAuditPresent":False,"canonicalCapacityReleased":False},f,indent=2);f.write("\n")
source=(OUT/"run.py").read_text().replace('CHECKS=OUT/"checks"','CHECKS=OUT/"checks-calibrated"')
exec(compile(source,str(OUT/"run.py"),"exec"),globals())
