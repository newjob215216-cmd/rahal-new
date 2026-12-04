"""Consolidate newly collected audit evidence without changing tracked source."""
import hashlib
import json
import pathlib
import subprocess
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/stabilization-reconciliation-20261125"
OLD = ROOT / "generated-artifacts/stabilization-historical-boundary-20261125"
HEALTH = ROOT / "generated-artifacts/health-concurrency-approved-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def git(*args):
    return subprocess.check_output(G + list(args))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("xb") as stream:
        stream.write(data if isinstance(data, bytes) else data.encode())


def record(name, data):
    save(name, json.dumps(data, indent=2) + "\n")


original = json.loads((OLD / "EXACT_DUPLICATE_CANDIDATES.json").read_text())
matrix = json.loads((OUT / "HISTORICAL_CANDIDATE_MATRIX.json").read_text())
by_path = {row["file"]: row for row in matrix}
original_by_path = {row["file"]: row for row in original}
no_longer_identical = sorted(set(original_by_path) - set(by_path))
assert no_longer_identical == [
    "docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase9.integration.test.ts"
]
for file in no_longer_identical:
    old = original_by_path[file]
    assert sha((ROOT / file).read_bytes()) == old["sha256"]
    current = old["byte_identical_current_source_candidates"][0]
    by_path[file] = {
        "file": file, "sha256": old["sha256"],
        "original_inventory": old,
        "qualification_chain": None,
        "current_counterpart": current,
        "current_counterpart_sha256": sha((ROOT / current).read_bytes()),
        "exact_file_bytes": False,
        "reason_no_longer_duplicate": "Approved Alternative A changed only maintained tests; frozen assertions intentionally retained",
        "current_and_historical_consumers": old["literal_or_module_references"],
        "computed_reference_disposition": "No absence proof; documentary/frozen evidence references retained",
        "replacement_equivalence": "NOT EQUIVALENT: maintained assertions were explicitly corrected while frozen assertions were preserved",
        "evidence_retention": "Retain frozen original path/hash and failed historical receipts",
        "retirement": "RETAIN: frozen evidence not superseded or authorized for deletion",
    }
assert len(by_path) == 279
record("ALL_ORIGINAL_279_DISPOSITIONS.json", [by_path[path] for path in sorted(by_path)])
save("ORIGINAL_DUPLICATE_CANDIDATES.json", (OLD / "EXACT_DUPLICATE_CANDIDATES.json").read_bytes())
bindings = json.loads((HEALTH / "input-source-manifest.json").read_text())
bound_files = []
for path, metadata in bindings["files"].items():
    assert metadata["kind"] == "file", path
    actual = sha((ROOT / path).read_bytes())
    bound_files.append({"path": path, "expected": metadata["sha256"],
                        "actual": actual, "unchanged": actual == metadata["sha256"]})
assert all(row["unchanged"] for row in bound_files)
record("PRIOR_CHECK_INPUT_BINDINGS.json", {
    "original_manifest": str((HEALTH / "input-source-manifest.json").relative_to(ROOT)),
    "count": len(bound_files), "files": bound_files,
    "interpretation": "Prior passing check inputs preserved; no tests/typechecks rerun and no claim of a new hosted run",
})
base = json.loads((OUT / "IDENTITIES.json").read_text())["remote_development"]
source_bindings = []
for path in git("diff", "--name-only", base, "HEAD").decode().splitlines():
    live = (ROOT / path).read_bytes()
    assert live == git("show", "HEAD:" + path)
    save("source/" + path, live)
    prior = subprocess.run(G + ["show", base + ":" + path], capture_output=True)
    if prior.returncode == 0:
        save("before-remote/" + path, prior.stdout)
    source_bindings.append({"path": path, "sha256": sha(live),
                            "exists_at_remote_base": prior.returncode == 0})
record("OUTGOING_CURRENT_SOURCE_HASHES.json", source_bindings)

protected_paths = [
    "artifacts/api-server/src/routes/map.ts",
    "artifacts/api-server/src/lib/mapProviders.ts",
    "artifacts/api-server/src/lib/mapProviders.test.ts",
    "artifacts/api-server/src/test/phase7.integration.test.ts",
    "artifacts/api-server/src/routes/maintenance.ts",
]
record("MAP_MAINTENANCE_PRESERVATION.json", [{
    "path": path, "sha256": sha((ROOT / path).read_bytes()),
    "unchanged_since_published_development": (ROOT / path).read_bytes() == git("show", base + ":" + path),
} for path in protected_paths])

support = """# Supported Agent Git workflow — exact Owner submission

Status: NOT SUBMITTED. This session has no ticket-submission capability.
No denied staging command was repeated and no permission was bypassed.

## Submission steps

1. Sign in to the affected Replit account and open this existing RAHAL workspace.
2. Select the `?` icon in the top-right corner and use the support/Get Help entry.
   Official support entry: https://replit.com/support .
3. Use subject: `Authorized ordinary Agent Git staging rejected with exit 254; no index lock exists`.
4. Paste the complete unchanged case from `SUPPORT_CASE_UNCHANGED.md` in this package,
   then append the current-state update below.
5. Attach `ORIGINAL_GIT_WRITE_REFUSAL.txt`, `IDENTITIES.json`, and
   `OUTGOING_COMMIT_VERIFICATION.json`. Do not attach tokens, secrets or environment dumps.
6. Request a supported Agent Stage → Review → Commit → ordinary development Push
   workflow. Do not request a safeguard override or manual per-file staging workaround.
   Retain any submission confirmation/ticket identifier supplied by Support.

## Current-state update to append

The case's original ten-file source snapshot remains historical evidence.
Current branch: chore/dev-workspace-auth-hardening.
Current HEAD: ca863a77b33cbdf04ba959b431bec1eac64391d3.
Current tree: 6d378c2b50cd0c4151630a30a854799862f279ac.
Current parent: eafb09b3af0de70f43a509ceca9e14ab2404568d.
Actual sanitized origin: https://github.replit.internal/newjob215216-cmd/rahal.git .
Public repository: https://github.com/newjob215216-cmd/rahal .
Live remote development: b4ede99290c0a30f80857e175eedcc9a9f6fa871.
Live remote Main: f53eabb3c6a552b603d9d169a146281a765d2f86.
Exactly three outgoing commits; clean working tree and empty index.
No index.lock exists. Agent did not recreate the commits or retry rejected writes.
Their existence does not prove supported Agent write access was restored.
Never push Main, rewrite history, delete locks, use an alternate index or bypass the guard.

## Official guidance checked this inspection

Replit status returned no active incidents. This does not establish workspace
Git permissions or a cause for the staging refusal.
Official docs advise the top-right `?` entry for support, checking the Git
provider connection and repository permissions, and diagnosing rather than
bypassing a permission denial. No configuration was changed.

- https://docs.replit.com/features/workspace-tools/git-interface
- https://docs.replit.com/build/code/manage-repository-access
- https://docs.replit.com/help/troubleshooting/overview
- https://status.replit.com
"""
save("SUPPORT_SUBMISSION.md", support)
report = """# RAHAL engineering stabilization — consolidated reconciliation

## Result

Read-only reconciliation and historical-source investigation completed.
No application/source/configuration changes, deletions, Git writes, Actions
dispatches, migrations, deployment, service restart or live database/R2 calls.
Only ignored new audit/evidence files were created.
**Publication remains BLOCKED; full stabilization is not claimed.**

## Authority and routing

Active authority: `Pasted-RAHAL-PROJECT-OWNER-DIRECTIVE-PROGRAM-ENGINEERING-STABI_1795627174222.txt`.
Owner-authority, baseline/Git integrity, development-loop and independent-verification
guidance applied; integration and official support guidance consulted.
No skills installed, no task copies/branches/agents created.

| Requirement | Permitted operation | Missing input / consequence |
|---|---|---|
| Live baseline / outgoing repairs | Local read-only Git, direct authenticated remote refs, archive byte comparison | None for this audit |
| Supported Git recovery | Prepare exact case and official submission steps | Agent ticket submission unavailable; Owner submission needed |
| Development publication | Ordinary fast-forward only after supported access confirmed | Restoration not established; no push or hosted verification |
| Historical retirement | Inspect references, equivalence and retention; remove only proven obsolete | No candidate proved fully replaced; frozen dependencies retained |
| Health Alternative A | Preserve approved maintained-test/doc correction | Matching hosted evidence waits on supported publication |
| Deletion, Map, maintenance | Preserve and bind previous evidence | No unchanged test reruns; external deletion obligations unresolved |

## Live identities and outgoing history

- Branch: `chore/dev-workspace-auth-hardening`.
- Local HEAD: `ca863a77b33cbdf04ba959b431bec1eac64391d3`.
- Parent: `eafb09b3af0de70f43a509ceca9e14ab2404568d`.
- Tree: `6d378c2b50cd0c4151630a30a854799862f279ac`.
- Actual sanitized origin: `https://github.replit.internal/newjob215216-cmd/rahal.git`.
- GitHub repository: `newjob215216-cmd/rahal`.
- Remote default/Main: `f53eabb3c6a552b603d9d169a146281a765d2f86`.
- Remote development: `b4ede99290c0a30f80857e175eedcc9a9f6fa871`.
- Development comparison: behind 0, ahead 3; merge base equals remote development tip.
  Related, fast-forward compatible. Compatibility is not permission-restoration evidence.
- Main comparison: behind 0, ahead 58; merge base equals Main tip. Main was not changed.
- Direct remote reads before and after matched exactly; no fetch/ref update.

| Chronological commit | Subject | Changed paths / insertion-deletion count |
|---|---|---|
| `e51498a0003fb4eb7605cd7b02c810fbd0a82d8e` | Implement health check qualification scripts and documentation | 10 paths, +277/-3; 4 modified, 6 added |
| `eafb09b3af0de70f43a509ceca9e14ab2404568d` | Update typechecking scripts and add engineering documentation | 8 paths, +437/-32; 5 modified, 3 added |
| `ca863a77b33cbdf04ba959b431bec1eac64391d3` | Update integration tests and documentation for concurrency handling | 3 modified paths, +159/-9 |

All changed blobs of all three commits match their previously supplied source
ZIPs exactly. No unexplained intermediate commit exists in this outgoing chain.
Other Replit/backup refs in the complete graph are not additional outgoing commits
on this branch. Commit authoring mechanism was not observed; not attributed to Agent.

Combined outgoing scope: **15 unique paths, +839/-10**. Complete exact path list
and per-commit path lists are attached, together with all source bytes, remote
before-images, full binary-capable diff and hashes. **Actual pushed paths: none.**

## Historical dependency and retirement result

The current tracked-input static graph was freshly regenerated, without importing
or executing archived application/qualification code. Every original candidate
has its own record in `ALL_ORIGINAL_279_DISPOSITIONS.json`.

- Original candidates: **279**; currently byte-identical: **278**.
- The one no-longer-identical candidate is frozen
  `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase9.integration.test.ts`.
  Its own original hash is unchanged. Its maintained counterpart changed under
  approved Alternative A, so it is no longer an exact duplicate. This is not drift
  to repair in frozen source.
- **42** candidates remain reached by the current historical driver; their full
  per-path chains, incoming consumers, outgoing dependencies and reference records
  are in `HISTORICAL_DRIVER_42.json`.
- All 278 current pairs were byte-rechecked. The per-candidate matrix lists
  historical and current static consumers, literal/directory references,
  context-dependent expressions and relative dependency target comparisons.
- **717** resolved dependency-edge comparisons were examined; **172** did not
  establish both mapped current target resolution and identical target bytes.
  These are unresolved/context or content mismatches, not 172 proven behavior bugs.
- There are **177** candidate-local unresolved/context-dependent reference records;
  the fresh whole-repository graph contains **1,119** such records. Counts are
  source-analysis records, not failures or proof of runtime use.
- Even identical relative dependencies do not prove alias/schema/runtime/qualification
  equivalence. No accepted replacement qualification/evidence-retention contract was found.
- Not-driver-reachable does not mean dead: evidence manifests and computed,
  externally selected or manually invoked qualification paths remain relevant.
- **Retired files: 0.** No safe-obsolete claim or blanket frozen-directory removal.
  Further retirement needs a resolved consumer migration and accepted equivalent
  qualification/evidence replacement; frozen source modification also requires
  the explicit approval reserved by the directive.

### Exact historical TS2578 dependency

`currentOperationDriver.test.ts:4` imports
`docs/health-v9-native-qualification/extended-fixture.ts:5`, which imports
the archived `.../src/test/phase1Harness.ts`. Line 13 in that fixture contains the
now-unused `@ts-expect-error` on its `pg` import under the current installed type context.
This is a real historical compilation dependency, not an unused current-source root.

The native config preserves archived schema and db-adapter aliases. The fixture
also constructs migration URLs at lines 25–26 for archived migrations
`0064_health_identity_format_additive.sql` and `0065_health_identity_format_cutover.sql`.
Their exact source hashes are recorded. No migration or fixture was executed.
Replacing the fixture with current source would change the historical dependency
context, not merely remove a duplicate. **TS2578 remains unsuppressed and visible.**

## Existing verification and preservation

Prior results below are retained results, **not new executions**. All 606 files
in the approved Health correction's check-input manifest still match exactly.

| Area | Bound evidence / result |
|---|---|
| Current TypeScript | Application 132 roots / 0 diagnostics; current tests 294 roots / 0 diagnostics |
| Historical TypeScript | 2 root drivers; FAIL: one TS2578 at archived `phase1Harness.ts:13` |
| Typecheck boundary tooling | Prior 16/16 passed; not rerun |
| Health controlled contention | Prior 2/2 passed; real SQLSTATE 55P03 witnesses, exact 503 body, rollback, no abandoned transactions, unchanged publication, immutability/access/recovery |
| Original Health failures | Preserved; never relabeled as corrected-commit results |
| Account deletion | Prior PostgreSQL 56/56 and mobile 4/4; 17 bound source hashes unchanged; suites not rerun |
| Map Provider injection | Source and provider tests unchanged from published development; hosted revalidation pending |
| Maintenance limit | Maintained `phase7.integration.test.ts:369` still asserts <=6 queries; route/test hashes unchanged from published development; hosted revalidation pending |
| Canonical skills | All eight canonical files and mirrors unchanged within bound manifest; previous exact-mirror verification preserved |
| Native qualification | BLOCKED / NOT RUN; no new qualification or runtime launch |
| Current Git diff check | Exit 0; no working diff |

No hosted run was triggered, and no corrected-SHA hosted result is claimed.
Last previously reviewed hosted run remains **45628924359**, source
`b4ede99290c0a30f80857e175eedcc9a9f6fa871`, attempt 1; it is old-source
evidence only, not verification of current HEAD. No after-publication run ID
exists from this operation because publication was not performed.

## Blockers and safest continuation

1. **Supported Agent Git write access not established.** Prior exit254 staging
   refusal retained; no real stale lock exists. Did not retry, bypass, create
   alternate indexes, edit Git internals or claim callable native Git Pane controls.
   Exact supported submission case and steps are in `SUPPORT_SUBMISSION.md`.
   Replit status reported no active incident; that does not establish Git write
   health. Support has **not** been notified through this session.
2. **Hosted corrected-commit validation pending.** After supported access is
   restored, recheck direct remote refs, outgoing scope and source identity,
   ordinary fast-forward push only this development branch, verify remote
   commit/tree, then inspect the exact matching CI run through completion.
   No redundant commit, no Main push, no manual per-file staging requirement.
3. **Historical qualification/compiler boundary remains open.** One frozen
   TS2578 and unresolved replacement/evidence equivalence; no suppression,
   deletion or frozen edit authorized as a shortcut.
4. **External deletion erasure evidence remains missing:** Clerk, actual storage,
   billing, lawful custody/retention and backup expiry/restore replay.
   Preserved 30-day recovery is not a complete-erasure claim.
5. **Native qualification/acceptance remains outstanding.**

**U2 OPEN. U3/U4 NOT ACTIVATED.** No full-stabilization or unit-closure claim.

## Evidence commands

- Read-only Git invocations use `--no-optional-locks`,
  `-c core.fsmonitor=false`, `-c core.untrackedCache=false`,
  `-c diff.autoRefreshIndex=false`.
- `rev-parse`, `branch --show-current`, `status --porcelain=v1`,
  `ls-files --stage -z`, `show-ref`, `log --all --reflog`,
  `ls-remote --symref origin HEAD refs/heads/main refs/heads/chore/dev-workspace-auth-hardening`,
  `rev-list --reverse`, `rev-list --left-right --count`, `merge-base`,
  `diff-tree`, `show`, `diff --binary`, `diff --check`: completed read-only.
- `python3 -B generated-artifacts/stabilization-reconciliation-20261125/audit.py`:
  passed commit/blob, remote-identity and preservation assertions.
- Fresh generated static scanner: completed. It reads tracked source and parses
  import/reference expressions; it does not launch application, tests or qualification.
- `complete_report.py`: per-original-candidate disposition, prior-input binding,
  source packaging and preservation checks only.

No application suites, old successful test batches, historical compilation,
database connections, provider calls or Actions dispatches were repeated.
"""
save("CONSOLIDATED_REPORT.md", report)
before = json.loads((OUT / "BEFORE.json").read_text())
assert git("rev-parse", "HEAD").decode().strip() == before["head"]
assert sha((ROOT / ".git/index").read_bytes()) == before["index_sha256"]
assert git("status", "--porcelain=v1", "--untracked-files=all") == b""
assert sha(git("show-ref")) == before["local_refs_sha256"]
save("FINAL_STATUS.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
zip_path = OUT / "RAHAL_STABILIZATION_RECONCILIATION_SOURCE_AND_EVIDENCE.zip"
with zipfile.ZipFile(zip_path, "x", compression=zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(OUT.rglob("*")):
        if file.is_file() and file != zip_path:
            archive.write(file, file.relative_to(OUT))
with zipfile.ZipFile(zip_path) as archive:
    assert archive.testzip() is None
    members = len(archive.namelist())
record("PACKAGE_RECEIPT.json", {"file": zip_path.name, "bytes": zip_path.stat().st_size,
                               "sha256": sha(zip_path.read_bytes()), "members": members})
print((OUT / "PACKAGE_RECEIPT.json").read_text())
