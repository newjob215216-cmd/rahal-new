"""Offline review of authenticated, digest-verified original CI evidence."""
import json,sys,zipfile,hashlib
from pathlib import Path
ROOT=Path.cwd()
OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/"scripts/ci"))
import post_push,triage
def summary(rows):
    return [{"id":r["id"],"sha":r["sha"],"jobs":r["jobsByConclusion"],
             "explicitTestTotals":r["explicitParsedTestTotalsAcrossReceipts"],
             "testCountUnknowns":r["testCountUnknowns"],
             "aggregate":r["aggregator"]["overall"] if isinstance(r.get("aggregator"),dict)
             else "NOT_CONFIGURED"} for r in rows]
if "--render-only" in sys.argv:
    print(json.dumps(summary(json.loads((OUT/"github-reviewed-results.json").read_text())),indent=2))
    raise SystemExit(0)
rows=json.loads((OUT/"github-artifact-verification.json").read_text())
for r in rows:
    totals={k:0 for k in ("passed","failed","skipped","todo","cancelled")}
    unknown=[]
    for a in r["artifacts"]:
        with zipfile.ZipFile(ROOT/a["file"]) as z:
            if "tooling-identity.json" in z.namelist():
                ident=json.loads(z.read("tooling-identity.json"))
                assert ident["head"]["value"]==r["sha"]
                a["sourceIdentityVerified"]=ident
            for c in a.get("receipts",[]):
                name=c["receipt"][:-5]+".log"
                counts=post_push.test_counts(z.read(name).decode(errors="replace")) if name in z.namelist() else None
                c["counts"]=counts
                if counts:
                    for k in totals:totals[k]+=counts.get(k,0)
                elif post_push.expected_test_counts(c.get("command") or []):
                    unknown.append({"artifact":a["id"],"receipt":c["receipt"],
                                    "reason":"Original explicit summary absent or ambiguous; not zero tests."})
            if "post-push-review.json" in z.namelist():
                aggregate=json.loads(z.read("post-push-review.json"))
                assert aggregate["identity"]["commit"]==r["sha"]
                r["aggregator"]=aggregate
    r["explicitParsedTestTotalsAcrossReceipts"]=totals
    r["testCountUnknowns"]=unknown
    r["jobsByConclusion"]={k:sum(j["conclusion"]==k for j in r["jobs"]) for k in
                          ("success","failure","cancelled","skipped")}
with (OUT/"github-reviewed-results.json").open("x") as f:json.dump(rows,f,indent=2)
# Fresh triage of the latest original blocked Component artifact. Extraction is
# bounded, regular-file-only, traversal-free; original ZIP and packet stay intact.
root=OUT/"latest-component-original"
root.mkdir()
with zipfile.ZipFile(OUT/"github-artifacts/15062385245.zip") as z:
    for info in z.infolist():
        if info.is_dir():continue
        assert Path(info.filename).name==info.filename and info.file_size<=10_000_000
        with (root/info.filename).open("xb") as f:f.write(z.read(info))
packet=triage.build_packet(root)
dest=OUT/"fresh-triage"
dest.mkdir()
triage.write_packet(dest,packet)
print(json.dumps(summary(rows),indent=2))
