"""Bounded public reference/security review. No credentials or code adoption.
API result sets are explicitly samples, never a comprehensive security audit.
"""
import ast
import concurrent.futures
import hashlib
import json
import pathlib

ROOT=pathlib.Path(__file__).resolve().parents[2]
OUT=ROOT/"generated-artifacts/p212-a38"
old=ROOT/"scripts/p212/checkpoint-a37.py"
tree=ast.parse(old.read_text())
scope={"__file__":str(old)}
exec(compile(ast.Module(body=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.FunctionDef))],
    type_ignores=[]),str(old),"exec"),scope)
scope.update(ROOT=ROOT,OUT=OUT,sha=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest())
fetch,save=scope["fetch"],scope["save"]
prior=json.loads((ROOT/"generated-artifacts/p212-a37/final/repository-review-observations.json").read_text())
jobs=[]
for row in prior:
    repo=row["url"].removeprefix("https://github.com/");slug=repo.replace("/","__")
    for label,url in [
        ("releases",f"https://api.github.com/repos/{repo}/releases?per_page=3"),
        ("open-issues",f"https://api.github.com/repos/{repo}/issues?state=open&per_page=5"),
        ("closed-issues",f"https://api.github.com/repos/{repo}/issues?state=closed&per_page=5"),
        ("pulls",f"https://api.github.com/repos/{repo}/pulls?state=all&per_page=5"),
        ("advisories",f"https://api.github.com/repos/{repo}/security-advisories?per_page=5"),
    ]:jobs.append((slug+"-"+label+".json",url))
    for n,file in enumerate(row["filesReviewed"]):
        if file["retrieved"]:
            jobs.append((slug+"-pinned-"+str(n)+".raw",
                f"https://raw.githubusercontent.com/{repo}/{row['resolvedCommit']}/{file['file']}"))
for label,url in [
    ("node-release.html","https://nodejs.org/en/blog/release/v26.13.1"),
    ("node-security.html","https://nodejs.org/en/blog/vulnerability/november-2026-security-releases"),
    ("sqlite-limits.html","https://www.sqlite.org/c3ref/limit.html"),
    ("sqlite-hard-heap.html","https://www.sqlite.org/c3ref/hard_heap_limit64.html"),
]:jobs.append((label,url))
def retrieve(job):
    label,url=job
    data=fetch(label,url,maximum=524288)
    return label,data
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results=dict(pool.map(retrieve,jobs))
decisions=[]
for row in prior:
    repo=row["url"].removeprefix("https://github.com/");slug=repo.replace("/","__")
    pinned=[]
    for n,file in enumerate(row["filesReviewed"]):
        if not file["retrieved"]:continue
        data=results[slug+"-pinned-"+str(n)+".raw"]
        digest=hashlib.sha256(data).hexdigest() if data is not None else None
        pinned.append({"file":file["file"],"expectedA37":file["sha256"],"current":digest,
            "matched":digest==file["sha256"]})
    samples={}
    for kind in ["releases","open-issues","closed-issues","pulls","advisories"]:
        data=results[slug+"-"+kind+".json"]
        parsed=json.loads(data) if data else None
        samples[kind]={"available":data is not None,"sampleSize":len(parsed) if isinstance(parsed,list) else None,
            "records":[{k:v.get(k) for k in ["number","title","tag_name","published_at","state","html_url","ghsa_id"]}
                       for v in parsed if isinstance(v,dict)] if isinstance(parsed,list) else [],
            "exhaustive":False}
    decisions.append({**row,"pinnedFileReverification":pinned,"currentMetadataSamples":samples,
        "applicability":{"requirement":row["gap"],"assumedVersions":"exact pinned commit; current host capability receipts",
            "proves":"reference technique only; no RAHAL acceptance inferred",
            "doesNotProve":row["limitation"],
            "permittedExecution":"No upstream framework executed; no privileged or destructive suite adopted",
            "fixture":"RAHAL-owned wrappers use private bounded local fixtures only",
            "license":row["licenseObserved"],"sourceCommit":row["resolvedCommit"],
            "rawBinding":"research/requests/"+slug+"-*.json and corresponding raw payload hashes"},
        "adoptedCode":[],"reviewConclusion":"SAMPLED_REFERENCE_REVIEW_NOT_COMPATIBILITY_OR_SECURITY_CLEARANCE"})
save("research/a38-repository-review.json",decisions)
release=results.get("node-release.html") or b""
security=results.get("node-security.html") or b""
save("research/runtime-security-delta.json",{
    "qualificationNode":"26.13.0","qualificationSQLite":"3.54.0","unchanged":True,
    "candidateNode":"26.13.1","candidateSQLite":"3.54.1",
    "releasePageRetrieved":bool(release),"securityPageRetrieved":bool(security),
    "releaseStatesSecurity":b"security release" in release.lower(),
    "releaseMentionsSQLite3541":b"3.54.1" in release,
    "scope":"Official advisory review, not active exploitation or a project security scan",
    "risks":"HTTP2/TLS memory safety, denial of service and authentication defects; dependency updates. "
            "Isolated no-network SQLite qualification is not production security approval.",
    "productionActionRequired":"Separate Owner decision for runtime/SQLite upgrade and complete affected requalification",
    "productionChanged":False,"runtimeDownloadedOrUpdated":False})
print(json.dumps({"boundedPublicRequests":len(jobs),"retrieved":sum(v is not None for v in results.values()),
    "codeAdopted":False,"runtimeChanged":False}))
