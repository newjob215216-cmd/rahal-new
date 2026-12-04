import hashlib
import json
import pathlib
import re
import shutil
import subprocess
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/master-stabilization-20261125"
CI = ROOT / "generated-artifacts/ci/master-stabilization-20261125-current"
OLD = ROOT / "generated-artifacts/stabilization-reconciliation-20261125"
PRIOR = ROOT / "generated-artifacts/stabilization-historical-boundary-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def git(*args):
    return subprocess.check_output(G + list(args))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    p = OUT / name
    p.parent.mkdir(parents=True, exist_ok=True)
    encoded = data if isinstance(data, bytes) else data.encode()
    if p.exists():
        assert p.read_bytes() == encoded, f"Refuse to replace differing evidence: {name}"
        return
    with p.open("xb") as stream:
        stream.write(encoded)


def record(name, data):
    save(name, json.dumps(data, indent=2) + "\n")


baseline = json.loads((OUT / "baseline/UMBRELLA_BASELINE.json").read_text())
files = json.loads((OUT / "baseline/source-union.json").read_text())
differences = []
for path, expected in files.items():
    current = ROOT / path
    if expected["kind"] == "file":
        if not current.is_file() or sha(current.read_bytes()) != expected["sha256"]:
            differences.append(path)
    elif expected["kind"] == "symlink":
        if not current.is_symlink():
            differences.append(path)
assert not differences, differences
assert git("rev-parse", "HEAD").decode().strip() == baseline["inputs"]["head"]
assert git("rev-parse", "HEAD^{tree}").decode().strip() == baseline["inputs"]["tree"]
assert sha((ROOT / ".git/index").read_bytes()) == baseline["index_observed_sha256"]
assert git("ls-files", "--stage", "-z") == (OUT / "baseline/staged-entries").read_bytes()
assert git("status", "--porcelain=v1", "--untracked-files=all") == (OUT / "baseline/status.txt").read_bytes()
assert git("diff", "--cached", "--name-only") == b""
assert git("diff", "--name-only") == b""
refs = git("ls-remote", "origin", "refs/heads/main", "refs/heads/chore/dev-workspace-auth-hardening")
save("FINAL_REMOTE_REFS.txt", refs)
tips = {line.split()[1]: line.split()[0] for line in refs.decode().splitlines()}
head = baseline["inputs"]["head"]
assert tips["refs/heads/chore/dev-workspace-auth-hardening"] == head
assert tips["refs/heads/main"] == baseline["remote_tips"]["refs/heads/main"]
save("FINAL_LOCAL_REFS.txt", git("show-ref"))
save("FINAL_STATUS.txt", git("status", "--porcelain=v1", "--untracked-files=all"))
save("FINAL_DIFF_CHECK.log", subprocess.check_output(G + ["diff", "--check"]))
record("PRESERVATION.json", {
    "head": head, "tree": baseline["inputs"]["tree"], "eligible_source_files_compared": len(files),
    "source_changes": [], "index_bytes_unchanged": True, "staged_entries_unchanged": True,
    "working_tree_status_unchanged": True, "owner_untracked_preserved": ["SUPPORT_SUBMISSION.md"],
    "tracked_tree_clean": True, "entire_working_tree_clean": False,
    "local_refs": "Ordinary push updated the development remote-tracking ref; before/after refs retained",
    "remote_development": head, "remote_main": tips["refs/heads/main"],
    "commits_created": 0, "staging_attempts": 0, "ordinary_development_pushes": 1,
    "denied_operation_repeated": False, "support_contacted": False,
    "new_product_features": False, "new_skills": False, "isolated_tasks": False,
    "production_database_migrations_or_deployment": False,
    "native_qualification": "BLOCKED / NOT RUN", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
})
remote_commit = json.loads((OUT / "REMOTE_COMMIT_TREE.json").read_text())
record("PUBLICATION_RECEIPT.json", {
    "command": "git push origin HEAD:refs/heads/chore/dev-workspace-auth-hardening",
    "observed_exit": 0, "base": baseline["remote_tips"]["refs/heads/chore/dev-workspace-auth-hardening"],
    "tip": head, "remote_commit_tree": remote_commit, "main_unchanged": True,
    "commits": (OUT / "baseline/outgoing.txt").read_text().splitlines(),
    "pushed_paths": git("diff", "--name-only", baseline["remote_tips"]["refs/heads/chore/dev-workspace-auth-hardening"], head).decode().splitlines(),
    "source_diff_sha256": sha((OUT / "baseline/outgoing.diff").read_bytes()),
    "agent_stage_and_commit": "NOT VERIFIED; no new candidate required either operation",
    "handoff_note": "The existing read-only handoff correctly retains pushed_base_verified=false because it did not perform publication or create a repair ledger. This independent receipt records the observed authorized push, without editing that original receipt.",
})
if not (OUT / "hosted-evidence").exists():
    shutil.copytree(CI, OUT / "hosted-evidence")
else:
    for source in CI.rglob("*"):
        if source.is_file():
            assert source.read_bytes() == (OUT / "hosted-evidence" / source.relative_to(CI)).read_bytes()
for name in ["ALL_ORIGINAL_279_DISPOSITIONS.json", "HISTORICAL_DRIVER_42.json",
             "HISTORICAL_TS2578_DEPENDENCY.json", "OUTGOING_NAME_STATUS.txt", "OUTGOING_STAT.txt"]:
    save("prior-bound-evidence/" + name, (OLD / name).read_bytes())
for name in ["deletion-56-receipt.json", "deletion-56-raw.log", "mobile-and-tooling-receipts.json"]:
    save("prior-deletion-evidence/" + name, (PRIOR / "prior" / name).read_bytes())
deletion = json.loads((PRIOR / "ACCOUNT_DELETION_PRESERVATION.json").read_text())
for source in deletion["sources"]:
    assert sha((ROOT / source["path"]).read_bytes()) == source["sha256"]
record("ACCOUNT_DELETION_PRESERVATION.json", deletion)
for row in json.loads((OUT / "baseline/outgoing-bindings.json").read_text()):
    for path in row["paths"]:
        dest = OUT / "published-source" / path
        if not dest.exists():
            save("published-source/" + path, git("show", head + ":" + path))
        old = subprocess.run(G + ["show", baseline["remote_tips"]["refs/heads/chore/dev-workspace-auth-hardening"] + ":" + path],
                             capture_output=True)
        before = OUT / "before-published-source" / path
        if old.returncode == 0 and not before.exists():
            save("before-published-source/" + path, old.stdout)
report = json.loads((CI / "verified-report.json").read_text())
integration_count = sum(command.get("counts", {}).get("passed", 0) for command in
                        report["jobs"]["integration"]["commands"] if command.get("counts"))
assert integration_count == 361
log = re.sub(r"\x1b\[[0-?]*[ -/]*[@-~]", "", (CI / "integration/integration-01.log").read_text())
witnesses = [json.loads(line) for line in log.splitlines()
             if line.startswith('{"event":"HEALTH_CONTENTION_WITNESS"')]
assert len(witnesses) == 2 and all(x["sqlState"] == "55P03" for x in witnesses)
record("HOSTED_DOMAIN_WITNESSES.json", {
    "health": witnesses,
    "maintenance_queries": re.findall(r"Maintenance overview query count \{ queries: (\d+), status: (\d+) \}", log),
    "source": "hosted-evidence/integration/integration-01.log",
    "current_typecheck": "hosted-evidence/fast/fast-00.log",
    "generated_clients": "hosted-evidence/fast/fast-02.log",
})
technical = """# RAHAL master stabilization — phase report

## Overall disposition

**Development publication PASS. Matching hosted CI PASS. Full stabilization NOT VERIFIED.**
No new tracked source changes or commits were required for the now-passing
application checks. Existing approved repairs were published and verified.
Historical TS2578 remains **FAIL**, its protected correction is **BLOCKED**,
and native qualification is **BLOCKED / NOT RUN**.

## Authority / selected skills

Authority: `Pasted--RAHAL-MASTER-ENGINEERING-DIRECTIVE-Stabilization-Repos_1795629955534.txt`.
Selected/read canonical skills: owner-authority, baseline-and-git-integrity,
rahal-dev-loop, independent-verification, ci-test-orchestration and
test-failure-triage. Integration/data-query guidance was used for credential-free
provider metadata reads. No skills added or mirrored bodies edited.
Gate-slicer and native implementation guidance were not selected: no task
split, native source work or qualification was performed.

| Accepted requirement | Permitted operation | Unresolved boundary |
|---|---|---|
| Sections 3–4: adaptive baseline / supported Git | Inspect and ordinary development-only publication | Staging/committing still unverified; no denied write repeated |
| Sections 7–8: current repairs / Health protection | Publish exact reviewed source; verify matching hosted evidence | No production Health changes or native acceptance |
| Section 9: historical TS2578 | Trace dependencies and study scratch alternatives | Frozen edit requires a separate explicit Owner decision |
| Sections 5–6: repository intelligence | Complete inventory and evidence-limited retirement review | Semantic equivalence/deletion proof is not established by an import graph |
| Account deletion | Preserve existing lifecycle and byte-bound receipts | External provider/legal/backup evidence remains missing |

## PHASE 1 — baseline and supported Git diagnosis

Baseline **PASS**. Full automated Stage → Commit capability **NOT VERIFIED**.

- Existing Main Version workspace preserved; no new tasks, copies, branches or agents.
- HEAD before/after: `ca863a77b33cbdf04ba959b431bec1eac64391d3`.
- Parent: `eafb09b3af0de70f43a509ceca9e14ab2404568d`.
- Tree: `6d378c2b50cd0c4151630a30a854799862f279ac`.
- Branch: `chore/dev-workspace-auth-hardening`.
- Before remote development: `b4ede99290c0a30f80857e175eedcc9a9f6fa871`.
- Remote Main before/after: `f53eabb3c6a552b603d9d169a146281a765d2f86`.
- Actual sanitized origin: `https://github.replit.internal/newjob215216-cmd/rahal.git`.
- Umbrella snapshot binds graph, index/staged bytes, diffs, current source,
  remote refs, Owner directive, prior package hashes and before-images.
- 4,734 eligible source entries captured. A new pre-existing untracked
  `SUPPORT_SUBMISSION.md` was found and preserved, not staged or published.
  The tracked tree and index were clean; do not call the entire tree clean.

### Supported paths investigated

| Path | Evidence | Conclusion |
|---|---|---|
| Personal GitHub integration | Existing ready connector; repository GET200 reports push permission | Repository-access read PASS; does not establish local index-write permission |
| Configured Git proxy | Authenticated ls-remote and ordinary push both succeeded | Read and development push PASS, no credential exposure |
| Branch permission | Branch GET200: `protected=false`; rules endpoint403 | Push succeeded; complete rules metadata NOT VERIFIED |
| GitHub App/shared grant | Official docs distinguish interactive personal and workspace build access; installations metadata403 | App-installation details NOT VERIFIED; not a general auth failure |
| Native Git Pane | Documented UI, but no callable native-Pane stage/commit operation exposed here | Agent automation via that UI NOT VERIFIED; no manual staging requested |
| Repos/supported publication | Official docs support ordinary Git through the configured credential-isolating proxy | Used that supported path; no alternate remote-ref rewrite or reconstructed commits |

A prior local staging refusal did not establish that authenticated pushing was
also blocked. No rejected staging operation was retried, and no locks, alternate
index, Git internals or safeguards were manipulated. **Support was not contacted
or made a default requirement.** End-to-end automated new-candidate staging and
committing is not claimed from a successful push of existing commits.

## PHASE 2 — publish existing reviewed commits

**PASS.** One ordinary push, exit0:

`git push origin HEAD:refs/heads/chore/dev-workspace-auth-hardening`

Chronological outgoing commits, all rechecked against their actual reviewed ZIP bytes:

1. `e51498a0003fb4eb7605cd7b02c810fbd0a82d8e` — ten-file compiler repair.
2. `eafb09b3af0de70f43a509ceca9e14ab2404568d` — eight-file compiler-boundary/documentation repair.
3. `ca863a77b33cbdf04ba959b431bec1eac64391d3` — approved three-file Health correction.

No intermediate commit was missing or unexplained. Before push: 3 ahead,
0 behind, related history and fast-forward compatible. After push: development
equals local HEAD, zero outgoing commits. **Main unchanged.**
Combined published scope: **15 unique paths, +839/-10**. Exact path list, source
bytes, before-images, per-commit bindings and complete diff are included.
Remote commit API independently confirmed the exact tree and parent.
No new commit, application repair or hidden extra file was introduced.

## PHASE 3 — exact matching hosted evidence

**PASS for selected ordinary CI.**

- Repository: `newjob215216-cmd/rahal`.
- Workflow: `RAHAL Development CI`.
- Run **45672123621**, attempt **1**, completed, conclusion success.
- https://github.com/newjob215216-cmd/rahal/actions/runs/45672123621
- SHA/tree: exact current published identities above.
- Dependency lock SHA256: `c84bc59c5f26021ebdcecce9519ffb3dea75447baa45c6d54970596d12fc2c32`.
- Unified review independently reconstructed from original worker artifacts,
  receipts, logs, source manifests, run/attempt/job identities and remote refs.
  Reconstruction matched the published Summary/artifact exactly.
- Published review artifact ID: **15051100628**.
- Per-job source-file-set digest:
  `f84a5ddda8ccbb2b1282cece3e7a881f21291f84ef4320c5af514673dae5320c`.
- Raw source manifests, original counts and all worker artifacts are attached.

| Area | Exact result |
|---|---|
| Fast | PASS: workspace typecheck, lint, architecture/generated verification, mirrors, CI configuration, 16 manifest tests and 65 CI tooling tests |
| Component | NOT APPLICABLE: zero selected components; not a new maps/storage/etc component-test pass |
| Integration | PASS: 9 selected commands, 361 tests passed, 0 failed, 0 skipped, 0 todo |
| Evidence issues / failure fingerprints | None in the independently reconstructed review |
| Native | Runtime Failure / BLOCKED / NOT RUN |

The existing read-only handoff correctly records `pushed_base_verified=false`:
it did not itself issue the push or create an automatic-repair publication ledger.
That receipt was not edited. The separately captured before/after refs, command
log and `PUBLICATION_RECEIPT.json` establish the actual authorized push.
No automatic repair cycle was needed or claimed, and no Actions rerun/dispatch
was issued. The normal push event triggered this matching run.

### Current TypeScript, generated code and dependencies

Hosted current application: **132 roots / 0 diagnostics**.
Hosted current tests: **294 roots / 0 diagnostics**.
Actual local compiler: **TypeScript5.9.3**, not the unrelated TypeScript6 peer
snapshot strings appearing elsewhere in the lockfile.

Hosted architecture check regenerated clients/validators in scratch from the
authoritative `lib/api-spec/openapi.yaml`, then verified exact checked-in output.
No generated file was overwritten or contract mismatch concealed.

All three workers completed `pnpm install --frozen-lockfile --ignore-scripts`.
That proves the ordinary locked installation in those runners, not native build
or qualification reproducibility. No local reinstall, upgrade or lockfile edit.
The existing pg8.22.0 / @types/pg8.20.0 pairing supplies the typed Pool context;
Drizzle's locked peer binding includes both. They are runtime-vs-type peers,
not two interchangeable PostgreSQL implementations. No peer graph was changed.

## PHASE 4 — historical TS2578

Current historical compilation **FAIL**; production repair **BLOCKED**.

Exact dependency chain:

`currentOperationDriver.test.ts:4`
→ `docs/health-v9-native-qualification/extended-fixture.ts:5`
→ archived `phase1Harness.ts:13–14`.

The historical config retains archived schema / db-adapter aliases.
The extended fixture's computed migration paths select frozen0064 and0065
migrations; their hashes and reference chain are retained. No fixture,
migration, database connection or native qualification was executed.

Measured compiler context: Node22.23.5, TypeScript5.9.3, pg8.22.0,
@types/pg8.20.0. Resolution for the archived harness correctly reaches the
installed pg declaration. Therefore its frozen `@ts-expect-error` is unused.

Scratch results, all separate from historical evidence:

| Study | Outcome |
|---|---|
| Installed typed context | FAIL: same TS2578 at frozen line13 |
| Typed pg compatibility declaration | FAIL: same TS2578; valid import remains valid |
| Deliberately resolve only that import to untyped runtime JS | Zero diagnostics, **REJECTED**: withholding available types merely makes the stale annotation consume TS7016 |
| Proposed one-line annotation removal, virtual scratch source only | Zero prototype diagnostics; comment-free emitted JS byte-identical |

No rejected hook or scratch declaration was installed in production tooling.
The initial study helper encountered a Node package-exports error when resolving
`@types/pg/index.d.ts`; that original helper and failure log are preserved.
Only the scratch helper was corrected to locate the actual installed declaration
via its package metadata, then the study completed.

The initial local packager failed to select the two JSON witness lines because
Vitest prefixed them with ANSI color codes. The helper was corrected to strip
ANSI codes only in its in-memory analysis copy. The original downloaded logs
and hosted review remained unchanged; no tests were rerun.

**Smallest demonstrated technical edit, NOT APPLIED:**
remove exactly
`// @ts-expect-error pg has no package-local declaration in this fixture.`
from the archived harness. It changes a frozen file's source hash and therefore
requires the separate specific Owner decision reserved in Section8. No SQL,
runtime statement, locking rule, calculation or migration code would change.
The scratch prototype is not a passing current historical check or qualification.

Frozen source SHA256 remains
`d674ae486065b363aefa02b4e6b210611608d3394bfb8947df2282c93d2bf83a`.
No verified older compiler/declaration context was supplied that would preserve
the pragma's original rationale without discarding current type information.
Do not fabricate one. Retaining the frozen boundary leaves this check failed.

## PHASE 5 — repository intelligence / safe retirement

Complete path inventory **PASS**; exhaustive semantic retirement proof
**NOT VERIFIED**. No deletion or rename.

- **4,735 paths**: all **4,734 tracked paths**, plus the preserved untracked
  support document. Excluded/sensitive content is not opened; metadata-only
  exceptions are explicit.
- Roles include application source506, current tests465, historical tests197,
  native qualification tests28, fixtures186, generated client files589,
  scripts189, archived source204, skill/mirror files16, documentation584 and
  remaining configuration/evidence assets.
- Every row carries evidence-limited responsibility, actual parsed imports
  and exports/comments where applicable, direct and transitive static consumers,
  ownership context, package-script/CI references, qualification dependencies,
  runtime relevance, replacement and coverage candidates, and deletion status.
- **278** current exact duplicates, with **279** original candidate dispositions
  retained. The maintained Phase9 test is no longer equal to its frozen original,
  as explicitly approved. **42** duplicates remain historical-driver dependencies.
- Classifications explicitly distinguish VERIFIED_ACTIVE, VERIFIED_DUPLICATE,
  UNUSED_CANDIDATE, BROKEN, ARCHIVED_REQUIRED and NEEDS_INVESTIGATION.
  No VERIFIED_REPLACED or RENAME_CANDIDATE was invented to force a cleanup.
- 305 static UNUSED_CANDIDATE labels are **not unused-file verdicts**.
  3,727 NEEDS_INVESTIGATION records remain explicit. Transitive reachability
  includes type-only edges; aliases, computed paths and external invocations
  prevent a proof of runtime absence.
- All **safeDeletion=false**. No consumers were falsely declared migrated,
  no equivalent qualification replacement invented, and no frozen evidence removed.

The inventory is a complete machine-readable map, not a claim that thousands
of source files received exhaustive manual behavioral/equivalence review.
No stylistic naming changes or parallel architecture were introduced.

## PHASE 6 — Map Provider and maintenance

Existing repair verification **PASS** for the actual maintained hosted tests.
No new application source defect was established, so no speculative repair added.

- All authenticated provider call sites route through `providerFor(actor)`,
  which wraps the account-scoped fetch path. Config is metadata-only; anonymous
  public search deliberately calls `providerFor(null)` and strips account fields.
- Existing deterministic Phase13 fixtures install the local-only fetch guard
  before provider import, inject actor-aware providers, exercise forward/reverse
  geocoding, search, nearby and route paths, authorization and privacy bounds.
- Matching hosted `phase13.integration.test.ts`: **9 passed**.
  No opt-in live map-provider contract suite was launched.
- Maintained Phase7 asserts at most6 queries, exact result/provenance, no
  amplification across3→204 facts, and foreign-owner404 handling.
- Hosted raw observations: successful requests **6,6,6** queries; foreign-owner
  request **2** queries /404. No threshold increase or access-control weakening.

## PHASE 7 — Account Deletion

Preservation **PASS**; complete external erasure **BLOCKED**.

All17 prior deletion source hashes still match. Existing30-day pending recovery,
secure cancellation, identity checks, export, retry-safe cleanup, audit state,
motorcycle Passport/history and ownership boundaries preserved.

The matching hosted maintained deletion files passed **35 tests** (5+13+12+5).
This is not relabeled as a rerun of the older56-case dedicated qualification.
The previous **56/56 PostgreSQL** and **4/4 mobile** receipts remain separately
preserved and byte-bound; neither dedicated suite was locally repeated.

Missing provider-specific Clerk/storage erasure confirmation, billing/lawful
retention authority, backup expiry and restore-time replay evidence remain explicit.
No complete-erasure claim, invented contract or statutory period.

## PHASE 8 — U2

**BLOCKED / NOT RUN. U2 OPEN. U3/U4 NOT ACTIVATED.**
No native source/runtime changes, simulated qualification or gate closure.
No production database, migration, provider/R2 operation, deployment, API restart
or GitHub Main modification was performed in this operation.

## Preservation / remaining actions

- All4,734 eligible baseline source entries unchanged.
- HEAD/tree/index/staged entries unchanged; tracked working diff empty.
- Original untracked `SUPPORT_SUBMISSION.md` hash and bytes preserved.
- Local remote-tracking ref changed only through the successful ordinary push;
  exact before/after refs retained. No local history rewrite or new commit.
- Full stage/commit automation remains NOT VERIFIED, not presumed blocked
  authentication. No fake verification commit or manual per-file staging request.
- The one demonstrated historical correction is held for a specific protected-file
  decision. Keeping frozen bytes unchanged keeps historical TS2578 visible.
- Repository semantic retirement/equivalence review is not complete; no destructive
  operation is justified by the static candidate list.
- Account erasure obligations and native acceptance remain separately blocked.

**This is not full stabilization or U2 closure.**
"""
save("FULL_TECHNICAL_REPORT.md", technical)
save("PUBLICATION_DIFF_NAME_STATUS.txt", git("diff", "--name-status",
                                          baseline["remote_tips"]["refs/heads/chore/dev-workspace-auth-hardening"], head))
record("PHASE_STATUS.json", {
    "baseline": "PASS", "automated_stage_commit": "NOT VERIFIED",
    "development_push": "PASS", "matching_hosted_ci": "PASS",
    "historical_typecheck": "FAIL", "historical_protected_repair": "BLOCKED",
    "path_inventory": "PASS", "semantic_retirement_proof": "NOT VERIFIED",
    "maps_and_maintenance_maintained_hosted_tests": "PASS",
    "account_deletion_preservation": "PASS", "complete_external_erasure": "BLOCKED",
    "native_qualification": "NOT RUN", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
})
zip_path = OUT / "RAHAL_MASTER_STABILIZATION_SOURCE_AND_EVIDENCE.zip"
package_files = [p for p in OUT.rglob("*") if p.is_file() and p != zip_path and
                 "untracked-before-images" not in p.parts]
save("SHA256SUMS", "".join(f"{sha(p.read_bytes())}  {p.relative_to(OUT)}\n" for p in sorted(package_files)))
with zipfile.ZipFile(zip_path, "x", zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(package_files + [OUT / "SHA256SUMS"]):
        archive.write(file, file.relative_to(OUT))
with zipfile.ZipFile(zip_path) as archive:
    assert archive.testzip() is None
    members = len(archive.namelist())
record("PACKAGE_RECEIPT.json", {"file": zip_path.name, "bytes": zip_path.stat().st_size,
                               "sha256": sha(zip_path.read_bytes()), "members": members,
                               "exclusions": ["Unreviewed Owner untracked-file before-image; preserved locally with hash in baseline"]})
print((OUT / "PACKAGE_RECEIPT.json").read_text())
