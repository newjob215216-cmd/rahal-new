import collections
import csv
import hashlib
import json
import pathlib
import subprocess
import urllib.parse

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/controlled-stabilization-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def git(*args):
    return subprocess.check_output(G + list(args))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, value):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(value if isinstance(value, bytes) else value.encode())


def dump(name, value):
    save(name, json.dumps(value, indent=2) + "\n")


def api(path):
    data = subprocess.check_output(["gh", "api", "--method", "GET",
                                   "repos/newjob215216-cmd/rahal" + path])
    return json.loads(data)


baseline = json.loads((OUT / "baseline/source-union.json").read_text())
current = json.loads((OUT / "candidate/source-union.json").read_text())
prior_dir = ROOT / "generated-artifacts/master-stabilization-20261125"
inventory = json.loads((prior_dir / "repository-intelligence/COMPLETE_INVENTORY.json").read_text())
old_rows = {r["file"]: r for r in inventory["rows"]}
rows = []
for file in sorted(set(old_rows) | set(current)):
    old = old_rows.get(file)
    metadata = current.get(file)
    if old and metadata is None:
        row = dict(old)
        row["currentReview"] = "Metadata-only excluded path; contents not inspected"
    elif old and old.get("metadata") == metadata:
        row = dict(old)
        row["currentReview"] = "Static evidence reused for byte-identical source; not runtime/coverage proof"
    else:
        row = {
            "file": file, "metadata": metadata,
            "classifications": ["NEEDS_INVESTIGATION"],
            "responsibility": old.get("responsibility") if old else "documentation",
            "currentReview": "Changed/new bytes; prior static analysis retained separately, not relabeled current",
            "historicalAnalysis": old,
            "safeDeletion": False,
        }
        if file.endswith("/b/artifacts/api-server/src/test/phase1Harness.ts"):
            row["classifications"] = ["ARCHIVED_REQUIRED", "VERIFIED_ACTIVE"]
            row["currentReview"] = "Exact approved annotation-only descendant; import targets unchanged; TS2578 resolved in separately bound compiler receipt"
    row["safeDeletion"] = False
    rows.append(row)
dump("repository-intelligence/CURRENT_INVENTORY.json", {
    "currentHead": git("rev-parse", "HEAD").decode().strip(),
    "workingSourceManifest": "candidate/source-union.json",
    "priorEvidenceCommit": inventory["sourceCommit"],
    "limitations": [
        "Source-bound static inventory, not exhaustive manual semantic or dynamic consumer review.",
        "Changed-source static edges are historical-only unless explicitly reverified.",
        "No import does not prove unused; no verified replacement/consumer migration authorizes deletion.",
    ],
    "rows": rows,
})
path = OUT / "repository-intelligence/CURRENT_INVENTORY.csv"
with path.open("x", newline="") as stream:
    writer = csv.writer(stream)
    writer.writerow(["file", "classifications", "current_review", "safe_deletion"])
    for row in rows:
        writer.writerow([row["file"], ";".join(row["classifications"]),
                         row["currentReview"], "false"])
names = {
    "artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.config.ts": (
        "Selects the closed native Health operation-driver fixture",
        "Historical typecheck roots and native Vitest driver import",
        "healthCurrentOperationDriver.config.ts"),
    "artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.test.ts": (
        "Observes fixed authenticated candidate operations under the parent evidence protocol",
        "Config include plus typecheck roots; extendedFixture dependency",
        "healthCurrentOperationWitness.test.ts"),
    "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts": (
        "Creates disposable PostgreSQL schema/fixtures for archived qualification",
        "extended-fixture imports catalogMotorcycle/createPhase1Database; original static inventory records 53 direct and 62 transitive consumers",
        "phase1PostgresFixture.ts"),
    "artifacts/api-server/src/test/phase1Harness.ts": (
        "Maintained disposable PostgreSQL fixture used by integration suites",
        "Original static inventory records 56 direct and 62 transitive consumers; exact source unchanged",
        "phase1PostgresFixture.ts"),
}
dispositions = []
for file, (role, consumer, proposed) in names.items():
    dispositions.append({
        "file": file, "responsibility": role, "consumerEvidence": consumer,
        "classification": "ARCHIVED_REQUIRED" if file.startswith("docs/") else "VERIFIED_ACTIVE",
        "manualOwnership": True, "replacement": "NOT PROVEN",
        "runtimeExecutionThisWave": "NOT RUN",
        "coverage": "Existing source-bound compiler/hosted evidence only; no fresh native/runtime proof",
        "dynamicOrExternalInvocation": "Not exhaustively established; retain",
        "proposedReadableName": proposed,
        "nameDisposition": "PROPOSAL ONLY; keep current paths to preserve driver and archive provenance",
        "deletion": "REFUSED: no equivalent accepted replacement and migrated-consumer evidence",
        "renameApplied": False,
    })
dump("repository-intelligence/FOCUSED_CANDIDATE_DISPOSITIONS.json", dispositions)
dump("repository-intelligence/SUMMARY.json", {
    "paths": len(rows), "eligibleSourceEntries": len(current),
    "classifications": dict(collections.Counter(c for r in rows for c in r["classifications"])),
    "reviewedCandidates": len(dispositions), "safeDeletions": 0, "renames": 0,
    "historicalTs2578LabelRetiredForApprovedDescendantOnly": True,
})
urls = git("remote", "get-url", "--push", "--all", "origin").decode().splitlines()
safe_urls = []
for url in urls:
    parsed = urllib.parse.urlsplit(url)
    safe_urls.append(urllib.parse.urlunsplit((parsed.scheme, parsed.hostname or "",
                                           parsed.path, "", "")))
repo = api("")
development = api("/git/ref/heads/chore/dev-workspace-auth-hardening")["object"]["sha"]
main = api("/git/ref/heads/main")["object"]["sha"]
assert development == "ca863a77b33cbdf04ba959b431bec1eac64391d3"
assert main == "f53eabb3c6a552b603d9d169a146281a765d2f86"
save("final/remote-refs.txt", git("ls-remote", "origin", "refs/heads/main",
                                   "refs/heads/chore/dev-workspace-auth-hardening"))
dump("GIT_CAPABILITIES.json", {
    "repository": repo["full_name"], "originRedacted": safe_urls,
    "permissions": repo["permissions"], "development": development, "main": main,
    "ordinaryRead": "VERIFIED", "ordinaryPush": "Previously verified for reviewed commits",
    "ordinaryStage": "REFUSED exit 254 by workspace Git safeguard at .git/index.lock",
    "commit": "NOT ATTEMPTED: no approved staged candidate",
    "nativeGitPane": "Documented UI, no callable control exposed in this Agent session",
    "alternativeRemoteApiCommitOrRefRewrite": "NOT ATTEMPTED; not an ordinary local commit substitute",
    "overrideAlternateIndexOrMetadataEdits": "NOT USED",
    "newPush": "NOT ATTEMPTED; complete reviewed candidate remains uncommitted",
    "supportContacted": False,
})
source_paths = [
    "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts",
    "docs/engineering/HISTORICAL_HEALTH_COMPILATION.md",
    "docs/engineering/HISTORICAL_HEALTH_SOURCE_PROVENANCE.json",
    "SUPPORT_SUBMISSION.md",
    "scripts/ci/commands.json", "scripts/ci/test_tooling.py", "docs/engineering/POST_PUSH_REVIEW.md",
]
for file in source_paths:
    save("source/" + file, (ROOT / file).read_bytes())
    old = subprocess.run(G + ["show", development + ":" + file], capture_output=True)
    if old.returncode == 0:
        save("before-development/" + file, old.stdout)
save("COMPLETE_COMMITTED_OUTGOING.diff", git("diff", "--binary", "--no-ext-diff",
                                          "--no-textconv", development, "HEAD"))
save("COMPLETE_UNCOMMITTED.diff", git("diff", "--binary", "--no-ext-diff", "--no-textconv"))
save("OUTGOING_HISTORY.txt", git("log", "--reverse", "--format=%H %P %s",
                               "--numstat", development + "..HEAD"))
save("final/status.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
save("final/staged.diff", git("diff", "--cached", "--binary"))
assert not (OUT / "final/staged.diff").read_bytes()
identity = json.loads((OUT / "baseline/identity.json").read_text())
assert git("rev-parse", "HEAD").decode().strip() == identity["head"]
assert sha((ROOT / ".git/index").read_bytes()) == identity["index_sha256"]
assert sha(git("ls-files", "--stage", "-z")) == identity["staged_entries_sha256"]
changed = [p for p in sorted(current.keys() | baseline.keys()) if current.get(p) != baseline.get(p)]
for p, metadata in current.items():
    path = ROOT / p
    if metadata["kind"] == "file":
        assert sha(path.read_bytes()) == metadata["sha256"], p
dump("PRESERVATION.json", {
    "head": identity["head"], "tree": identity["tree"], "branch": identity["branch"],
    "headIndexAndStagedEntriesUnchanged": True, "changedPaths": changed,
    "allOtherEligibleSourceEntriesUnchanged": True,
    "trackedHistoricalReceiptsUnchanged": True, "mainUnchanged": main,
    "commitsOrPushesThisWave": 0, "nativeQualification": "NOT RUN",
    "applicationStartupRestartsMigrationsLiveDatabaseR2Calls": "NOT PERFORMED",
    "U2": "OPEN", "U3_U4": "NOT ACTIVATED",
})
print(json.dumps({"currentPaths": len(rows), "sourcePaths": len(current),
                  "development": development, "main": main,
                  "reviewedCandidates": len(dispositions), "changedPaths": changed}, indent=2))
