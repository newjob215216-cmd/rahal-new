"""Fresh append-only R4/CI evidence. No Git mutations or production actors."""
import importlib.util, json, sys, zipfile, re
from pathlib import Path
from datetime import datetime, timezone
ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("previous", ROOT/"generated-artifacts/p212-u2-readiness-evidence-20261128/evidence.py")
previous = importlib.util.module_from_spec(spec)
spec.loader.exec_module(previous)
base = previous.base
base.OUT = OUT
git, sha, hashes, write = base.git, base.sha, base.hashes, base.write
P = "artifacts/rahal/lib/rawEvidence/persistence/"
PATHS = [P+"storeOwnership.node.ts", P+"integratedInspectionLifecycle.node.test.ts"]
base.PATHS = PATHS
base.INPUTS = list(dict.fromkeys([*base.INPUTS, *PATHS]))
REMOTE = "1b6bf883b7704220dec1e290ad1ed99d0e70a72d"

def begin():
    old = json.loads((previous.OUT/"after-source.json").read_text())
    assert hashes(old) == old
    state = base.state()
    assert not state["staged"] and not git("status", "--porcelain=v1")
    assert state["head"] == "3f0161fe49dc011e92eda4d37b83626dc312f458"
    prior_zip = json.loads((previous.OUT/"delivery.json").read_text())
    zpath = ROOT/prior_zip["file"]
    assert zpath.stat().st_size == prior_zip["bytes"] and sha(zpath.read_bytes()) == prior_zip["sha256"]
    with zipfile.ZipFile(zpath) as z:
        assert z.testzip() is None
        assert all(sha(z.read(n)) == h for n,h in json.loads(z.read("SHA256SUMS.json")).items())
    write("before.json", {"observedAtUTC":datetime.now(timezone.utc).isoformat(),
          "git":state, "status":git("status","--porcelain=v1").decode(),
          "previousZIP":prior_zip, "previousSourceExactFiles":len(old)})
    write("before-source.json", old)
    history = json.loads((previous.OUT/"historical-evidence.json").read_text())
    history.update({str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in previous.OUT.rglob("*") if p.is_file()})
    write("historical-evidence.json", history)
    for n in PATHS:
        p = OUT/"before-images"/n
        p.parent.mkdir(parents=True, exist_ok=True)
        with p.open("xb") as f: f.write((ROOT/n).read_bytes())
    skills = {}
    for p in (ROOT/".agents/skills").glob("*/SKILL.md"):
        mirror = ROOT/".github/skills"/p.parent.name/"SKILL.md"
        assert p.read_bytes() == mirror.read_bytes()
        skills[p.parent.name] = {"sha256":sha(p.read_bytes()),"mirrorByteEqual":True}
    assert len(skills) == 8
    write("skills.json",skills)
    commits = git("rev-list","--reverse",REMOTE+"..HEAD").decode().splitlines()
    rows = []
    for c in commits:
        parent = git("rev-parse",c+"^").decode().strip()
        names = git("diff","--name-only",parent,c).decode().splitlines()
        rows.append({"sha":c,"parent":parent,"subject":git("show","-s","--format=%s",c).decode().strip(),
                     "numstat":git("diff","--numstat",parent,c).decode(),
                     "paths":names,"files":[{
                         "path":n,
                         "after":sha(git("show",c+":"+n)),
                         "current":old.get(n),
                     } for n in names]})
        p = OUT/"outgoing-commits"/(c+".diff")
        p.parent.mkdir(exist_ok=True)
        with p.open("xb") as f:f.write(git("show","--format=fuller","--binary",c))
    from urllib.parse import urlsplit, urlunsplit
    u = git("remote","get-url","origin").decode().strip()
    if "://" in u:
        s = urlsplit(u)
        u = urlunsplit((s.scheme,s.hostname or "",s.path,"",""))
    else:u = re.sub(r"[^/@]+@", "[REDACTED]@",u)
    write("outgoing.json",{"remote":u,"liveDevelopment":REMOTE,
          "head":state["head"],"aheadBehind":git("rev-list","--left-right","--count",REMOTE+"...HEAD").decode().strip(),
          "mergeBase":git("merge-base",REMOTE,"HEAD").decode().strip(),"commits":rows,
          "combinedStat":git("diff","--stat",REMOTE+"..HEAD").decode()})
    with (OUT/"outgoing.diff").open("xb") as f:f.write(git("diff","--binary",REMOTE+"..HEAD"))
    write("accepted-model.json",json.loads((previous.OUT/"model.stdout").read_text())["catalogReaderPayload"])
    print(json.dumps({"git":state,"commits":len(rows),"files":len(old),"priorZIP":prior_zip},indent=2))

def artifacts():
    details=json.loads((OUT/"github-prior-run-details.json").read_text())
    runs={r["id"]:r for r in json.loads((OUT/"github-start.json").read_text())["rows"][-1]["data"]["workflow_runs"]}
    downloads={a["id"]:a for a in json.loads((OUT/"github-prior-downloads.json").read_text())}
    results=[]
    for run in details:
        r=runs[run["id"]]
        row={"id":r["id"],"attempt":r["run_attempt"],"sha":r["head_sha"],"branch":r["head_branch"],
             "workflow":r["path"],"conclusion":r["conclusion"],"appliesToCandidate":False,
             "jobs":[{"id":j["id"],"name":j["name"],"conclusion":j["conclusion"]} for j in run["data"][0]["data"]["jobs"]],
             "artifacts":[]}
        for a in run["data"][1]["data"]["artifacts"]:
            d=downloads[a["id"]]
            summary={"id":a["id"],"name":a["name"],**d}
            if d.get("integrity"):
                with zipfile.ZipFile(ROOT/d["file"]) as z:
                    assert z.testzip() is None
                    summary["crcVerified"]=True
                    if "SHA256SUMS" in z.namelist():
                        listed=[]
                        for line in z.read("SHA256SUMS").decode().splitlines():
                            h,n=line.split("  ",1)
                            assert sha(z.read(n))==h,(a["id"],n)
                            listed.append(n)
                        summary["manifestEntriesVerified"]=len(listed)
                    receipts=[]
                    for n in z.namelist():
                        if not re.fullmatch(r"(?:fast|component|integration|regression|install)-(?:blocked-)?\d+\.json",n):continue
                        v=json.loads(z.read(n))
                        log=n[:-5]+".log"
                        checked=None
                        if v.get("log_sha256") is not None:
                            assert log in z.namelist() and sha(z.read(log))==v["log_sha256"],(a["id"],n)
                            checked=True
                        receipts.append({"receipt":n,"command":v.get("command"),"status":v.get("status"),
                            "exit":v.get("exit_code"),"counts":v.get("counts"),"logDigestVerified":checked,
                            "reason":v.get("reason")})
                    summary["receipts"]=receipts
                    for n in ("summary.json","aggregate.json","review.json","post-push-review.json","triage-packet.json","failure-summary.json"):
                        if n in z.namelist():summary[n]=json.loads(z.read(n))
                    # Preserve exact aggregate/report names without assuming a schema.
                    summary["names"]=z.namelist()
            row["artifacts"].append(summary)
        row["missingArtifacts"]=[] if row["artifacts"] else ["No artifact returned by authenticated listing"]
        row["aggregator"]="See original post-push artifact" if "post-push" in r["path"] else "Not configured for historical standalone run"
        results.append(row)
    write("github-artifact-verification.json",results)
    print(json.dumps([{"id":r["id"],"conclusion":r["conclusion"],"artifacts":len(r["artifacts"]),
          "commands":[{"name":a["name"],"receipts":a.get("receipts"),"names":a.get("names") if "post-push" in a["name"] else None} for a in r["artifacts"]]} for r in results[:2]],indent=2))

if __name__=="__main__":{"begin":begin,"artifacts":artifacts,"run":base.run}[sys.argv[1]]()
