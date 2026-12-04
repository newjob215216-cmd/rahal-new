"""Static report/input consistency and unchanged-state proof, not unit acceptance."""
import json,hashlib,zipfile
from pathlib import Path
import recover as r
rows=json.loads((r.OUT/"candidate-approval-matrix.json").read_text())
gs=json.loads((r.OUT/"G1-G10-authority-and-gap-matrix.json").read_text())
sources=json.loads((r.OUT/"authority-sources.json").read_text())
assert len(rows)==76 and len({x["candidate"] for x in rows})==76
assert {x["id"] for x in gs}=={f"G{i}" for i in range(1,11)}
assert all(not x["verifiedExactOwnerApprovals"] for x in rows)
allowed={"VERIFIED_EXACT_OWNER_APPROVAL","VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL",
 "SOURCE_REFERENCE_ONLY","MISSING_SOURCE","MISSING_APPROVAL","CONFLICTING_EVIDENCE","SUPERSEDED","UNKNOWN"}
assert all(x["classification"] in allowed for x in rows+gs+sources)
for x in rows:assert r.sha((r.ROOT/x["definitionSource"]["path"]).read_bytes())==x["definitionSource"]["sha256"]
for x in sources:assert r.sha((r.OUT/x["copy"]).read_bytes())==x["sha256"]
rawHash=[{"key":v["key"],"recorded":v["definitionHash"],
          "exactPacketSqlSha256":r.sha(v["definition"]["sql"].encode())}
         for v in r.packet["records"]]
assert all(x["recorded"]==x["exactPacketSqlSha256"] for x in rawHash)
r.write("static-report-consistency.json",{"uniqueCandidates":len(rows),"Grows":len(gs),
 "exactDefinitionHashChecks":rawHash,"copiedRelevantSources":len(sources),
 "approvalRecordsCreated":0,"databaseOrTestExecution":False})
r.finish()
# The broad match payload includes irrelevant cache/test-log snippets. Ship the
# scoped evidence index instead; preserve the original broad index locally.
exclusions={"matching-evidence.json"}
items=sorted(p for p in r.OUT.rglob("*") if p.is_file() and p.name not in exclusions)
checks={str(p.relative_to(r.OUT)):r.sha(p.read_bytes()) for p in items}
r.write("SHA256SUMS.json",checks)
items.append(r.OUT/"SHA256SUMS.json")
name="RAHAL_P2.12_U2_GUARD_AUTHORITY_RECOVERY_REPORT.zip";dest=r.OUT/name
with zipfile.ZipFile(dest,"x",zipfile.ZIP_DEFLATED) as z:
 for p in items:z.write(p,str(p.relative_to(r.OUT)))
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None
 for n,h in checks.items():assert r.sha(z.read(n))==h
delivery={"file":str(dest.relative_to(r.ROOT)),"bytes":dest.stat().st_size,
 "sha256":r.sha(dest.read_bytes()),"entries":len(items),
 "excludedPayloads":[{"path":"matching-evidence.json","reason":"Irrelevant cache/test-log snippets; complete scoped index included.",
 "sha256":r.sha((r.OUT/"matching-evidence.json").read_bytes())}]}
r.write("delivery.json",delivery)
print(json.dumps(delivery,indent=2))
