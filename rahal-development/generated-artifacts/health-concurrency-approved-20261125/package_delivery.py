"""Package the approved correction without running suites or writing Git state."""
import datetime
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import zipfile

root = Path.cwd()
out = root / "generated-artifacts/health-concurrency-approved-20261125"
spec = importlib.util.spec_from_file_location("manifest", root / "scripts/rahal_source_manifest.py")
manifest = importlib.util.module_from_spec(spec)
spec.loader.exec_module(manifest)
sha = lambda data: hashlib.sha256(data).hexdigest()


def write_json(name, data):
    (out / name).write_text(json.dumps(data, indent=2) + "\n")


def command(name, args):
    result = subprocess.run(args, cwd=root, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    (out / name).write_bytes(result.stdout)
    return {"command": args, "exit": result.returncode, "log": name,
            "log_sha256": sha(result.stdout)}


paths = [
    "artifacts/api-server/src/test/phase9.integration.test.ts",
    "docs/engineering/HEALTH_CONCURRENCY_OWNER_DECISION_MEMO.md",
    "lib/api-spec/openapi.yaml",
]
before = json.loads((out / "before-source-manifest.json").read_text())
identity_before = json.loads((out / "IDENTITY.json").read_text())
identity_after = manifest.identity(root)
entries = {name: manifest.source_entry(root / name) for name in before["files"]}
changed = sorted(name for name, entry in entries.items() if entry != before["files"][name])
assert changed == paths, changed
assert identity_after["head_commit"] == identity_before["head_commit"]
assert identity_after["head_tree"] == identity_before["head_tree"]
assert identity_after["branch"] == identity_before["branch"]
assert manifest.git(root, "ls-files", "--stage", "-z") == (out / "before-index").read_bytes()
assert manifest.git(root, "diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv", "--") == (out / "before-staged.diff").read_bytes()
assert manifest.git(root, "show-ref") == (out / "before-refs").read_bytes()
actual_names = manifest.git(root, "diff", "--name-only", "-z").decode().strip("\0").split("\0")
assert sorted(actual_names) == paths, actual_names
assert not manifest.git(root, "ls-files", "--others", "--exclude-standard", "-z")

checks = [
    command("diff-check.log", manifest.GIT + ["diff", "--check"]),
    command("manifest-verification.log", ["python3", "-B", "scripts/rahal_source_manifest.py",
            "verify", "--manifest", str(out.relative_to(root) / "input-source-manifest.json")]),
]
assert all(check["exit"] == 0 for check in checks)
for name, args in {
    "COMPLETE.diff": ["diff", "--binary", "--no-ext-diff", "--no-textconv", "--"],
    "CHANGED_PATHS.txt": ["diff", "--name-status"],
    "DIFF_STAT.txt": ["diff", "--stat"],
    "final-index": ["ls-files", "--stage", "-z"],
    "final-staged.diff": ["diff", "--cached", "--binary"],
    "final-status.txt": ["status", "--short"],
}.items():
    (out / name).write_bytes(manifest.git(root, *args))

inventory = []
for name in paths:
    dest = out / "source" / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root / name, dest)
    inventory.append({"path": name, "status": "M",
                      "before_sha256": before["files"][name]["sha256"],
                      "after_sha256": entries[name]["sha256"],
                      "size_bytes": entries[name]["size_bytes"]})
write_json("CHANGED_FILE_INVENTORY.json", inventory)
write_json("AFTER_SOURCE_MANIFEST.json", entries)
write_json("FINAL_IDENTITY.json", identity_after)
write_json("DELIVERY_COMMAND_RECEIPTS.json", checks)

receipt = json.loads((out / "integration-receipt.json").read_text())
assert receipt["exit"] == 0 and receipt["postgres_stopped"]
witnesses = []
for line in (out / "focused-integration.log").read_text().splitlines():
    if line.startswith('{"event":"HEALTH_CONTENTION_WITNESS"'):
        witnesses.append(json.loads(line))
assert [w["requests"] for w in witnesses] == [5, 1]
assert all(w["sqlState"] == "55P03" for w in witnesses)
write_json("CONTENTION_WITNESSES.json", witnesses)
frozen = [name for name in entries if name.startswith("docs/health")]
preservation = {
    "baseline_head": identity_before["head_commit"], "head": identity_after["head_commit"],
    "parent": manifest.text(root, "rev-parse", "HEAD^"),
    "tree": identity_after["head_tree"], "branch": identity_after["branch"],
    "source_entries_compared": len(entries), "changed_paths": changed,
    "source_outside_approved_paths_unchanged": True,
    "frozen_health_paths_compared": len(frozen),
    "frozen_health_paths_unchanged": all(entries[n] == before["files"][n] for n in frozen),
    "semantic_staged_entries_unchanged": True, "staged_diff_unchanged_and_empty": True,
    "index_bytes_equal": identity_before["index_sha256"] == identity_after["index_sha256"],
    "local_refs_unchanged": True,
    "commits_created": 0, "pushes_attempted": 0, "actions_dispatched": 0,
    "remote_refs_refreshed": False,
    "supported_git_write_restoration": "NOT VERIFIED; existing support gate preserved",
    "support_ticket_submitted": False,
    "production_or_development_database_access": False,
    "r2_or_provider_calls": False, "deployments": False, "project_api_restart": False,
    "disposable_local_cluster_and_test_http_server": True,
    "committed_migrations_applied_only_to_new_isolated_test_database": True,
    "schema_or_migration_files_changed": False,
    "production_health_source_changed": False, "account_deletion_source_changed": False,
    "mobile_source_changed": False,
    "u2": "OPEN", "u3": "NOT ACTIVATED", "u4": "NOT ACTIVATED",
}
write_json("PRESERVATION.json", preservation)
write_json("CHECK_OBSERVATIONS.json", {
    "current_typecheck": {"command": ["pnpm", "--filter", "@workspace/api-server", "run", "typecheck"],
                          "observed_exit": 0, "application_roots": 132, "test_roots": 294,
                          "diagnostics": 0, "raw_log": "current-typecheck.log"},
    "generated_contract": {"command": 'node --input-type=module -e \'import {verifyGenerated} from "./scripts/verify-generated.mjs"; await verifyGenerated(process.cwd());\'',
                           "observed_exit": 0, "raw_log": "generated-contract-verification.log",
                           "checkout_generator_writes": False},
    "local_skill_mirrors": {"command": ["python3", "-B", "scripts/ci/sync_skills.py", "--check"],
                           "observed_exit": 0, "observed_stdout": "Canonical skill mirrors: 8 exact matches"},
    "focused_integration": {"observed_exit": 0, "passed": 2, "skipped": 15,
                            "raw_log": "focused-integration.log", "receipt": "integration-receipt.json"},
    "unchanged_checks_not_rerun": ["full application integration", "account deletion 56 PostgreSQL/4 mobile",
                                  "protected Health output 91", "historical qualification", "native qualification",
                                  "lint (unchanged lint-input paths)", "GitHub Actions"],
})
write_json("BLOCKER_MATRIX.json", [
    {"item": "Approved narrow Health correction", "state": "SOURCE_CHANGED / COMPILED / FOCUSED_INTEGRATION_TESTED",
     "evidence": ["COMPLETE.diff", "current-typecheck.log", "focused-integration.log"],
     "remaining": "No new matching hosted CI until supported development publication"},
    {"item": "Supported Agent Git publication", "state": "BLOCKED",
     "remaining": "Official supported Git write restoration unverified; prepared support case not submitted by this session"},
    {"item": "Frozen historical qualification", "state": "FAIL / NOT RUN",
     "remaining": "Prior explicit historical compilation retained TS2578; historical/native execution not repeated"},
    {"item": "Account deletion external erasure", "state": "BLOCKED",
     "remaining": "Provider confirmations/contracts, lawful retention authority/deadlines and backup lifecycle evidence remain missing"},
    {"item": "P2.12", "state": "U2 OPEN; U3/U4 NOT ACTIVATED",
     "remaining": "No native qualification or gate closure authorized by this correction"},
])

prior = root / "generated-artifacts/stabilization-historical-boundary-20261125"
for relative in ["historical-typecheck.log", "ACCOUNT_DELETION_PRESERVATION.json",
                 "prior/deletion-56-receipt.json", "prior/mobile-and-tooling-receipts.json",
                 "prior/git-write-refusal.txt"]:
    source = prior / relative
    if source.is_file():
        dest = out / "prior" / relative
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, dest)
support = root / "docs/engineering/GIT_WRITE_SUPPORT_CASE.md"
dest = out / "prior/GIT_WRITE_SUPPORT_CASE.md"
shutil.copyfile(support, dest)

report = f"""# RAHAL — approved Health concurrency correction

## Outcome and authority

The Owner explicitly approved the narrow correction in this conversation.
Implemented documentation and the two maintained tests, with local helpers;
production locking, calculations, retry policy and authoritative history did
not change. The accepted disposition is recorded in the updated decision memo.
The original delivered proposal and failure receipts were not rewritten.

| Requirement | Authority | Result |
|---|---|---|
| Existing 503 documentation | Approved narrow Health decision | Recalculation OpenAPI response now names HEALTH_UNAVAILABLE and fail-fast contention; does not claim every 503 is a lock conflict. |
| Two current contention tests | Same decision, specifically named current Phase 9 cases | Replaced unconditional all-200 assumptions with real held-lock witnesses and preserved postconditions. |
| No protected runtime redesign | Same decision; master stabilization directive | No production Health source changed; no wait/retry/serialization added. |
| Preserve source and Git boundaries | Owner master directive | Preserved latest live descendant, all other tracked source, staged entries and refs. |

## Exact source identity and changes

- Branch: `{identity_after["branch"]}`
- HEAD: `{identity_after["head_commit"]}`
- Parent: `{preservation["parent"]}`
- Tree: `{identity_after["head_tree"]}`
- Sanitized configured origin: `https://github.replit.internal/newjob215216-cmd/rahal.git`
- Existing prior delivery was already committed at this newer HEAD before this
  work began. Its clean source was preserved, not restored from an archive.
- Current work remains uncommitted and unstaged. No commit/push was attempted.

```text
{(out / "CHANGED_PATHS.txt").read_text().rstrip()}
```

```text
{(out / "DIFF_STAT.txt").read_text().rstrip()}
```

The ZIP includes actual current source for every changed path, exact
before-images, full unified diff, before/after hashes and source manifests.
The first unscoped baseline snapshot safely refused its aggregate size;
two disjoint in-budget snapshots and their union capture the full eligible
baseline. A pre-edit fingerprint assembly key-name error was corrected using
the manifest's actual head_commit/head_tree keys; it did not change source.

## Actual contention evidence

The tests run real HTTP handlers and real PostgreSQL transactions. The lock
spy is pass-through: it invokes the unchanged production function and records
its actual settled promises; no query, result, lock or response is substituted.

1. Hold the existing owner's row through one checked-out PostgreSQL session.
2. Issue five concurrent POST recalculations in the first case. The observed
   burst shared one production lock failure: actual SQLSTATE **55P03**.
   All five returned the exact 503 / HEALTH_UNAVAILABLE body.
3. In the context/rate case, one controlled explicit request also witnessed
   actual **55P03** and the exact response. One request intentionally gives a
   deterministic rate-slot count rather than assuming six requests coalesce.
4. Both cases compare snapshots, categories, ownership rows, owner state,
   motorcycle history, maintenance and manufacturer facts while the lock is
   held and after release. No abandoned contender transactions remained.
5. Fresh requests succeed after release. The first case requires exactly one
   snapshot, all ten unique categories, the current epoch and calculation
   version, identical public replay DTOs and no private snapshot ID. Snapshot
   and category updates must fail their immutable guards; cross-owner access
   remains 404 and unauthenticated access 401, without changing stored state.
6. The context/rate case requires four successful POSTs after the one failed
   attempt, then 429 with positive Retry-After, normal GET success, identical
   persisted state and unchanged history/view isolation.

This proves the controlled scenarios, not that every generic 503 is contention
or that the original uncontrolled CI symptom is a production race.

## Validation — fresh and source-bound

| Check | Actual outcome |
|---|---|
| Current application TypeScript | PASS: 132 roots, zero diagnostics |
| Current test TypeScript | PASS: 294 roots, zero diagnostics |
| Two changed Phase 9 cases | PASS: 2/2; remaining 15 tests intentionally skipped |
| Generated client/validator verification | PASS; generator ran only in scratch and checkout output was identical |
| Eight canonical local mirrors | PASS; eight exact matches, source unchanged |
| Current input source manifest | EXACT MATCH: 606 scoped input files |
| git diff --check | PASS |
| Full application/CI suites | NOT RUN; no Actions dispatch/rerun |
| Frozen historical/native qualification | NOT RUN this wave; prior historical compilation FAIL retained, not suppressed |
| Account deletion / protected output suites | Unchanged previous results retained; not rerun |
| Lint | Previous zero errors/133 warnings retained for unchanged lint inputs; no new lint claim |

Exact integration command:

```text
{" ".join(receipt["command"])}
```

Execution used Node {receipt["toolchain"]["node"]}, pnpm
{receipt["toolchain"]["pnpm"]}, {receipt["toolchain"]["postgres"]}.
The new network namespace differed from the host namespace; only loopback was
up. Nonlocal IPv4 returned ENETUNREACH and IPv6 was unavailable (EAFNOSUPPORT).
The child environment was allowlisted; live secrets/database credentials were
not inherited. The cluster bound only loopback, used a new fixture database,
and was stopped after tests.

The existing fixture applies the committed migration chain to its newly
created disposable database and starts a private test HTTP server. This is
not a migration of any development/production database or a project API
service restart. No live DB, provider, R2, deployment or native runtime used.

## Preservation and previous evidence

Compared {len(entries)} eligible source entries against the pre-edit baseline:
only the three approved paths changed. All {len(frozen)} frozen docs/health
paths, production Health code, Task #8, Phase 1/2, Account Deletion, mobile,
schema/migration source, dependency lockfile, workflows, canonical skills
and generated API output remained byte/mode-identical. Private agent memory
is excluded by the source-manifest policy and only indexes the accepted
Owner scope; it is not application source.

Index bytes, semantic staged entries, empty staged diff, HEAD/tree, branch
and local refs were unchanged. No Git state was rewritten. No remote refs
were refreshed during this focused repair and no GitHub operation was made.
This report does not infer current remote synchronization from local state.

Original hosted run 45628924359 remains the last previously verified receipt:
359 integration tests passed and these two old assertions failed on its older
source. That historical result has not been replaced with a fabricated green
run. Publication/matching hosted evidence remains blocked until supported Git
write access is restored. The exact support case was previously prepared;
no support ticket has been submitted by this session.

The existing deletion implementation still has its prior 56 PostgreSQL and
four mobile results, not a new full-erasure claim. External processor
confirmation, lawful-retention decisions/deadlines and verified backup
expiry/restoration evidence remain separately blocked.

## Remaining status

The approved correction is SOURCE_CHANGED, COMPILED and
FOCUSED_INTEGRATION_TESTED. It is **not newly hosted-CI-verified**.

Historical source retirement is unchanged: no archived source deleted and no
accepted qualification dependency removed. The historical TS2578 remains an
honest separate failure. The Git restoration/publishing and external retention
gaps are not solved by this test correction.

**U2 OPEN; U3/U4 NOT ACTIVATED. GitHub Main and production were untouched by
this session.** No unsupported PASS, qualification or completion claim.
"""
(out / "TECHNICAL_REPORT.md").write_text(report)

# Explicit allowlist prevents packaging local PostgreSQL data or private inputs.
top_files = [p for p in out.iterdir() if p.is_file()
             and p.suffix not in {".zip"} and p.name not in {"PACKAGE_RECEIPT.json", "SHA256SUMS"}]
members = sorted(top_files + [p for directory in ["source", "before-images", "prior"]
                             for p in (out / directory).rglob("*") if p.is_file()])
(out / "SHA256SUMS").write_text("".join(
    f"{sha(p.read_bytes())}  {p.relative_to(out).as_posix()}\n" for p in members))
members.append(out / "SHA256SUMS")
archive = out / "RAHAL_HEALTH_CONCURRENCY_CORRECTION_SOURCE_AND_EVIDENCE.zip"
assert not archive.exists()
with zipfile.ZipFile(archive, "x", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for path in members:
        z.write(path, path.relative_to(out).as_posix())
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    count = len(z.namelist())
package = {"path": str(archive.relative_to(root)), "size_bytes": archive.stat().st_size,
           "sha256": sha(archive.read_bytes()), "members": count,
           "archive_integrity": "PASS", "created_at_utc": datetime.datetime.now(datetime.timezone.utc).isoformat()}
write_json("PACKAGE_RECEIPT.json", package)
print(json.dumps(package, indent=2))
print("Preserved:", len(entries) - len(changed), "unchanged eligible source paths;",
      len(frozen), "unchanged frozen Health paths; staged/index/refs unchanged.")
