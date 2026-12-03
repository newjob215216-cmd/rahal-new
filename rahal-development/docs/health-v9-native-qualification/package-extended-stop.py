"""Generate new stop evidence; never updates historical manifests or product code."""
import collections
import hashlib
import html
import json
from pathlib import Path

root=Path.cwd()
out=root/"docs/health-v9-native-qualification"
candidate=root/"docs/health-v9-final-temporal-implementation/b"
accepted=root/"docs/health-v9-runtime-diff-review/corrected-review/b"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
baseline=json.loads((root/"docs/health-v9-runtime-diff-review/corrected-review/manifest.json").read_text())["hashBefore"]
changed=[p for p,h in baseline.items() if not (root/p).is_file() or sha(root/p)!=h]
original=json.loads((root/"docs/health-v9-final-temporal-implementation/manifest.json").read_text())
approved=json.loads((out/"occurrence-correction-manifest.json").read_text())
expected={entry["file"]:entry["afterSha256"] for entry in original["changedFiles"]}
expected.update({entry["file"]:entry["afterSha256"] for entry in approved["candidateCorrections"]})
candidate_changes=[p for p,h in expected.items() if sha(candidate/p)!=h]
inherited_changes=[p for p,h in baseline.items() if (candidate/p).is_file()
                   and p not in expected and sha(candidate/p)!=(sha(accepted/p) if (accepted/p).is_file() else h)]
assert not changed,changed
assert not candidate_changes,candidate_changes
assert not inherited_changes,inherited_changes
attempts=[]
for name in ["extended-attempt-1","extended-attempt-2","extended-tail-attempt-3",
             "extended-tail-attempt-4","extended-tail-attempt-5"]:
    j=json.loads((out/(name+".json")).read_text())
    statuses=collections.Counter(a["status"] for t in j["testResults"] for a in t["assertionResults"])
    attempts.append({"name":name,"commandExit":1,"success":j["success"],
                     "assertionStatuses":dict(statuses),"jsonSha256":sha(out/(name+".json")),
                     "rawLogSha256":sha(out/(name+".log"))})
manifest={
    "classification":"TEST / PRIVATE NATIVE QUALIFICATION — STOPPED ON UNHANDLED LEASED-CLIENT ERROR",
    "protectedFileCount":len(baseline),"modifiedProtectedFiles":changed,
    "candidateLedgerVerifiedFiles":len(expected),"candidateLedgerChanges":candidate_changes,
    "inheritedCandidateChanges":inherited_changes,
    "calculatorSha256":sha(candidate/"artifacts/api-server/src/lib/healthEngine.ts"),
    "newProductCodeChanges":False,"appliedToMain":False,"productionActivated":False,
    "populationTestsExecuted":False,"healthClosed":False,"taskComplete":False,
    "stopBlocker":"Native current COMMIT ACK loss emits unhandled leased pg client error",
    "separateTimingOracleIssue":"3000 ms whole request assertion is not 5000 ms per-phase policy",
    "attempts":attempts,"nativeInsertConflictRaceCovered":False,
    "unrunNativeFaultCases":["DELAY COMMIT ACK","DROP ROLLBACK ACK","late client acquisition"],
    "qualificationSources":[{"file":str(p.relative_to(root)),"sha256":sha(p)}
      for p in [out/"extended-fixture.ts",out/"extended-native.test.ts",out/"terminal-relay.ts",
                out/"native.vitest.config.ts"]],
}
(out/"extended-stop-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
text=(out/"EXTENDED-NATIVE-STOP.md").read_text()
# Self-contained readable document; no network assets or client code.
parts=[]
for line in text.splitlines():
    if line.startswith("# "):parts.append("<h1>"+html.escape(line[2:])+"</h1>")
    elif line.startswith("## "):parts.append("<h2>"+html.escape(line[3:])+"</h2>")
    else:parts.append(html.escape(line)+"\n")
body="".join(parts)
(out/"EXTENDED-NATIVE-STOP.html").write_text("""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Health private native qualification — stop report</title>
<style>body{margin:0;background:#f4f5f7;color:#17202b;font:15px/1.65 system-ui,sans-serif}
main{max-width:1040px;margin:32px auto;padding:38px;background:white;border-top:6px solid #a72f32;
box-shadow:0 3px 22px #17202b14;white-space:pre-wrap;overflow-wrap:anywhere}
h1{font-size:27px;line-height:1.3;white-space:normal;margin:0 0 18px}
h2{font-size:20px;margin:32px 0 12px;white-space:normal;border-bottom:1px solid #ddd;padding-bottom:9px}
@media(max-width:700px){main{margin:0;padding:20px;font-size:13px}}</style><main>"""
+body+"</main></html>\n")
print(json.dumps({"protected":len(baseline),"protectedChanges":changed,
                  "candidateChanges":candidate_changes,"inheritedChanges":inherited_changes,
                  "attempts":[(a["name"],a["assertionStatuses"]) for a in attempts]},indent=2))