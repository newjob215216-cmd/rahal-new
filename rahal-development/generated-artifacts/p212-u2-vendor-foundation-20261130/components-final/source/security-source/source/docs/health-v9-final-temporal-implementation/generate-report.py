"""Package the isolated review delta. Never applies patches or executes SQL."""
import difflib
import hashlib
import html
import json
from pathlib import Path

root = Path.cwd()
out = root / "docs/health-v9-final-temporal-implementation"
candidate = out / "b"
accepted = root / "docs/health-v9-runtime-diff-review/corrected-review/b"
original_manifest = json.loads((accepted.parent / "manifest.json").read_text())
sha = lambda b: hashlib.sha256(b).hexdigest()
changes = []
patches = []
for file in sorted(candidate.rglob("*")):
    relative = file.relative_to(candidate)
    if "node_modules" in relative.parts or not file.is_file():
        continue
    base = accepted / relative
    origin = "corrected-review/b"
    if not base.is_file():
        base = root / relative
        origin = "protected source baseline"
    before = base.read_bytes() if base.is_file() else b""
    after = file.read_bytes()
    if before == after:
        continue
    if not base.is_file():
        origin = "new file"
    text = list(difflib.unified_diff(before.decode().splitlines(keepends=True),
        after.decode().splitlines(keepends=True),
        fromfile="a/" + str(relative) if base.is_file() else "/dev/null",
        tofile="b/" + str(relative)))
    patches.extend(text)
    changes.append({
        "file": str(relative), "baseline": origin,
        "beforeSha256": sha(before) if base.is_file() else None,
        "afterSha256": sha(after),
        "addedLines": sum(s.startswith("+") and not s.startswith("+++") for s in text),
        "removedLines": sum(s.startswith("-") and not s.startswith("---") for s in text),
    })

protected_changes = []
for name, digest in original_manifest["hashBefore"].items():
    file = root / name
    if not file.is_file() or sha(file.read_bytes()) != digest:
        protected_changes.append(name)
if protected_changes:
    raise RuntimeError("Protected source changed: " + repr(protected_changes))
calculator = "artifacts/api-server/src/lib/healthEngine.ts"
if sha((candidate / calculator).read_bytes()) != original_manifest["calculatorHash"]:
    raise RuntimeError("Calculator changed")
if any(c["file"].startswith("lib/db/migrations/") for c in changes):
    raise RuntimeError("Temporal delta contains a migration")
patch = "".join(patches)
(out / "temporal-implementation.patch").write_text(patch)
manifest = {
    "classification": "IMPLEMENTATION",
    "candidate": str(candidate.relative_to(root)),
    "deltaBaseline": "corrected-review/b where present; otherwise protected source baseline",
    "changedFiles": changes,
    "patchSha256": sha(patch.encode()),
    "calculatorSha256": original_manifest["calculatorHash"],
    "protectedFileCount": len(original_manifest["hashBefore"]),
    "modifiedProtectedFiles": protected_changes,
    "qualification": "NOT PERFORMED",
    "migrationApplied": False, "identityFormatActivatedInApp": False,
    "appliedToMain": False, "nativeDatabaseTestsExecuted": False,
    "populationTestsExecuted": False,
    "executedFocusedTests": {
        "runner": "vitest 3.2.7",
        "testFiles": 4, "tests": 37, "failed": 0, "exitCode": 0,
        "scope": "8 DTO/timestamp/math, 19 mock protocol, 6 mock actions, 4 cache",
        "nativeQualification": False,
    },
    "typecheck": {
        "exitCode": 0, "scope": "selected backend dependency graph, generated client and cache helper",
        "configuration": "tsconfig.verify.json",
        "postgresDeclarations": "installed lib/db @types/pg mapped for isolated compiler only",
        "fullAppBuild": False, "fullMobilePackageTypecheck": False,
    },
}
(out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")

semantics = {
    "artifacts/api-server/src/lib/healthPhaseActions.ts":
        "Validates the complete eligible winner before selecting STORED at equal T or independently calculated LIVE_ONLY at unequal T; no LIVE_ONLY inserts or updates. Checks configured UTC/ISO MDY collector profile.",
    "artifacts/api-server/src/lib/healthPhaseExecutor.ts":
        "Attests installed pg-types/postgres-date versions and parser identity; direct timestamp OIDs decode to finite Date. Compares cloned direct values by milliseconds, retains JSON strings, restores timestamp parsers and validates collector profile. Type-only query overload/undefined-return corrections.",
    "artifacts/api-server/src/lib/healthLiveAdmission.ts":
        "Projects actual Date scalars on direct paths and exact strings on JSON-origin paths; supplies path-specific proof without introducing any fingerprint dimension. Adds nullable-safe private-map guard.",
    "artifacts/api-server/src/lib/canonicalHealthIdentity.ts":
        "Enforces decoded-Date direct ownership/evidence/completion roles and string-origin roles; removes active raw-direct role admission. Hash domain, digest algorithm and canonical encoding are unchanged.",
    "artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts":
        "Admits direct Date / captured JSON string representations and path-specific proof only. Raw-direct capture is not in captureProofSchema. No full T is added to canonical material.",
    "artifacts/api-server/src/lib/healthEvaluationDto.ts":
        "New bounded independent-result mapper validates exact T, version and complete categories, emits LIVE_ONLY without snapshot identifiers, and preserves stored-response category ordering. Required metadata helper.",
    "artifacts/api-server/src/routes/healthIntelligence.ts":
        "Removes whole-operation promise sharing and unused rate reservation machinery. Tags persisted DTOs STORED, preserves required metadata on all current projections, marks direct service Date origin and records known completion on late response failure.",
    "lib/api-spec/openapi.yaml":
        "Adds five authoritative Health path references to the supplemental scoped contract.",
    "lib/api-spec/health-temporal.yaml":
        "New authoritative current/history schema: STORED|LIVE_ONLY, exact calculatedAt, version 9.0.0, complete 10 categories; history permits STORED only.",
    "lib/api-client-react/src/index.ts":
        "Explicit exports select the new generated Health functions, hooks and types without removing unrelated accumulated definitions.",
    "lib/api-client-react/src/generated/health-temporal.ts":
        "Orval-generated supplemental endpoints/hooks using the existing mutator; Health query hooks default to retry:false. No handwritten generated endpoints.",
    "lib/api-client-react/src/generated/health-temporal.schemas.ts":
        "Orval-generated enum, required time/version metadata and stored-only history types.",
    "artifacts/rahal/lib/healthPhase9.ts":
        "Rejects invalid current contracts and live-only historical entries before cache acceptance; preserves exact returned time/kind. Older markerless cache remains stale and uncertified.",
    "artifacts/rahal/context/HealthContext.tsx":
        "Validates current responses and persisted-only history after identity checks, before local cache/return. Does not insert live results into history.",
}
for c in changes:
    if c["file"] not in semantics:
        semantics[c["file"]] = (
            "Focused test/configuration additions or updated expectations; not a native database qualification."
            if "test" in c["file"].lower() or "vitest" in c["file"].lower()
            else "See literal delta; isolated candidate only.")

report = """# IMPLEMENTATION

## Scope and status

The approved temporal changes are implemented only in
`docs/health-v9-final-temporal-implementation/b`.
This is a review candidate, not an installed application or a Health closure.
Main is untouched. No native database qualification or population testing was begun.

The literal patch is a delta against the accepted corrected review's b tree;
files absent there use the protected application source as their baseline.
It is **not an application-to-Main patch**. Do not apply it to Main or activate
any inherited staged migration/identity format.

## Exact temporal behavior

- Existing `healthRuntime.ts` already owns one server-pinned T per operation;
  it is unchanged relative to the corrected review. The route no longer shares
  its whole-operation promise with a different request.
- Maintenance and the frozen detached calculator continue to receive that same T.
- Y* reauthorizes, recaptures protected input, compares full canonical bytes and
  separate configuration/context guards, arbitrates identity, and validates all
  10 distinct categories of any winner.
- An absent key retains the existing complete-snapshot insertion path.
- An eligible equal-instant winner returns STORED at its original exact T.
- An eligible different-instant winner returns the independent result at the
  operation's T as LIVE_ONLY. It does not copy/relabel the winner's numerical
  values, update the winner, or insert a snapshot/category/history row.
- Incomplete/invalid winners, failed admission/context/access, bounded conflicts
  and terminal uncertainty are failures, not alternate LIVE_ONLY paths.
- Successful results are released only after acknowledged completion. Unknown
  COMMIT remains an error; known COMMITTED is not relabelled if delivery is
  withheld. Late current-response exceptions also retain acknowledgedOutcome
  in server logging and do not attempt a second response on a closed response.

## Result and history contract

All successful current, recalculation, categories and explanation projections
include `resultKind`, `calculatedAt`, and `calculationVersion`.
The version remains 9.0.0. Snapshot/database IDs and fingerprints remain private.
LIVE_ONLY is a current evaluation, not a stored snapshot.

History still selects database snapshots only, with original timestamps/values,
and its DTO is always STORED. Passport uses the persisted DTO and never receives
a fabricated live-only historical row. History does not attach absent original
configuration metadata from current/request context.

The client validates the marker/time/version and motorcycle identity before
accepting current responses, and refuses live-only history. Existing offline
presentation retains last-known stale cache, not a newly acknowledged result.
Markerless cache is never inferred STORED or LIVE_ONLY. The existing recalculate
return label `saved` is unchanged and denotes existing client completion/cache
behavior; it must not be used as a new server-history persistence certificate.

## Timestamp correction and unchanged identity

Direct ownership and direct service/completion paths use attested finite decoded
Date semantics from pg-types 2.2.0 / postgres-date 1.0.7. Direct scalar comparison
uses decoded milliseconds. JSON-origin and synthetic completion paths retain
their original string values and independently proven source roles.

Raw-direct source cells/proof cannot pass current canonical admission. Dormant
raw-shape helper definitions do not belong to captureProofSchema or material
admission and are not a legacy bridge. The owned collector verifies the UTC and
ISO MDY profile it already sets; no global timezone/parser policy is installed.

The frozen calculator is byte-identical. Canonical domain/encoding, input
membership, version, bucket formula (900000 ms) and uniqueness/storage shape are
unchanged. Full exact T is not added to the Option B fingerprint. Restoring the
approved decoded-Date source interpretation corrects the previously rejected
raw-direct candidate, not historical identity.

## Quota and retry behavior

Explicit recalculation keeps its owner/motorcycle key and five-operation,
60-second allowance. Each admitted independent explicit operation consumes its
existing unit synchronously before asynchronous work. Removing coalescing also
removes its sharing exemption; this consequence is explicit, not a new quota.
No calculation retry or failed-attempt snapshot fallback is introduced.
Generated Health query hooks default to retry:false; the existing direct fetch
transport does not retry. Explicit caller query options can still override
framework defaults and must not be used to circumvent the approved contract.

## Exact file delta

| File | Added / removed lines | Semantic change |
|---|---:|---|
"""
for c in changes:
    report += f"| `{c['file']}` | +{c['addedLines']} / -{c['removedLines']} | {semantics[c['file']]} |\n"
report += """
`healthRuntime.ts`, `canonicalHealthIdentityEncoding.ts`, the calculator,
storage/unique-key schema and migrations have no temporal delta.
Unchanged supporting files copied into b are workspace compilation dependencies,
not new semantic edits. `manifest.json` lists exact file hashes and baselines.

## Generated-client refinement

The approved plan named the old generated api.schemas.ts/endpoint files.
Instead of global clean regeneration, this candidate adds health-temporal.yaml
and generated health-temporal.ts / health-temporal.schemas.ts, with explicit
public exports. Unrelated accumulated endpoints/types are preserved. The old
generated files and existing global Orval config remain unchanged.

Regeneration commands:

    lib/api-spec/node_modules/.bin/orval --config docs/health-v9-final-temporal-implementation/generate-health-client.mjs
    node docs/health-v9-final-temporal-implementation/generate-exports.mjs

The scoped config is non-cleaning. Do not use the existing global clean generator
for this review candidate; rollout/build-process review is still required.
No generated types or endpoints were hand-edited.

## Checks actually executed

One completed focused Vitest command executed 37 tests in four files:
8 DTO/math/timestamp cases; 19 controlled transaction-protocol fixtures;
6 controlled action branches; 4 client-cache cases. It exited 0 with no failed
tests. Mocked SQL calls are not PostgreSQL SQL execution or native qualification.

The age witness independently computes confidence 51 at T0 and 50 at T1 within
one bucket. The controlled action branch returns the independent live 50 with
no writes and unchanged mocked stored rows. This does not prove a real native
51/50 race or actual database immutability.

The scoped compiler command exited 0:

    node node_modules/typescript/bin/tsc -p docs/health-v9-final-temporal-implementation/tsconfig.verify.json --pretty false

It checks the selected backend dependency graph, generated public client and
cache helper, not the full application/mobile build. Its explicit declaration
mapping addresses installed pg ESM export/type-resolution incompatibility;
DOM libraries and the existing Pino type augmentation are included for this
mixed focused scope. The mapping is compiler-only, not runtime qualification.
HealthContext was not full-mobile-typechecked or rendered behind authentication.
The generated output was inspected for retry:false defaults.

The executed Vitest command was:

    artifacts/api-server/node_modules/.bin/vitest run --config docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/healthTemporal.vitest.config.ts

The disposable native integration test was updated for stored/live/history and
decoded-source expectations but was NOT executed. No live SQL, migrations,
production calls, application startup or population simulations were performed.

## Deviations and limitations

1. Supplemental authoritative/generated Health files replace the planned global
   regeneration of the old generated files; public Health exports are explicit.
2. healthRuntime.ts required no semantic edit: independent pinned scope was
   already present once route promise sharing was removed.
3. Existing candidate strict-type gaps were fixed without changing numerical
   behavior: undefined SQL-state return, nullable-safe private map lookup and
   type-only query overload disambiguation.
4. Phase-order deviation: 37 non-database tests and the scoped typecheck were
   executed during implementation rather than leaving all execution to the
   separately authorized testing phase. They are disclosed as implementation
   checks only; no native/population work was started.
5. The supplemental generator uses an Orval option supported by the installed
   version but currently deprecated. A later generator-version upgrade requires
   its configuration review, not silent global regeneration.

## Protected baseline and remaining gate

All 1,775 protected application files match the corrected-review baseline.
The calculator SHA256 is:

    38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b

No migration file is in the temporal delta. Inherited staged migrations remain
unmodified/unexecuted; no new identity format is activated in the running app.

Still pending separate review/authorization: full server/client rollout and
generation-process compatibility, full mobile compilation and signed-in UI,
real-provider direct-Date/JSON source fidelity, native protected freshness,
arbitration and competing-writer safety, concurrent independent instants,
real persisted-history/replacement integrity, subscription horizon behavior,
late/lost COMMIT acknowledgement and cleanup qualification, and the planned
native 51/50 witness. Population testing has not begun.

This deliverable is IMPLEMENTATION. It does not establish Health closure,
native protection qualification, migration permission or Main application.
"""
(out / "IMPLEMENTATION.md").write_text(report)
rows = "".join(
    f"<tr><td><code>{html.escape(c['file'])}</code></td>"
    f"<td>+{c['addedLines']} / −{c['removedLines']}</td>"
    f"<td>{html.escape(semantics[c['file']])}</td></tr>" for c in changes)
# Self-contained review document, with no network assets or external scripts.
page = f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Health V9 — IMPLEMENTATION</title><style>
body{{font:16px/1.6 system-ui,sans-serif;color:#172437;background:#f2f4f7;margin:0}}
main{{max-width:1200px;margin:36px auto;background:white;padding:32px;border-radius:12px}}
h1{{font-size:34px;margin-top:0}}h2{{font-size:22px}}code,pre{{font-family:ui-monospace,monospace}}
pre{{white-space:pre-wrap;overflow-wrap:anywhere;background:#f6f8fa;padding:20px;font-size:13px}}
table{{border-collapse:collapse;width:100%;font-size:13px}}td,th{{padding:12px;text-align:left;vertical-align:top;border:1px solid #d9e1e8}}
td:first-child{{width:40%;overflow-wrap:anywhere}}.note{{padding:16px;background:#fff4d9;border-left:4px solid #a87711}}
@media(max-width:700px){{main{{margin:0;padding:18px}}table{{display:block;overflow-x:auto}}}}
</style><main><h1>IMPLEMENTATION</h1><p class="note">Isolated review candidate.
Not applied to Main. No migrations or identity-format activation. Native qualification
and population testing have not begun. Health is not closed.</p>
<p><strong>{len(changes)} changed/new source, contract and test files.</strong>
37 focused non-database tests completed; scoped compiler exited 0.
1,775 protected files unchanged.</p><h2>Exact file delta</h2>
<table><thead><tr><th>File</th><th>Lines</th><th>Semantic change</th></tr></thead>
<tbody>{rows}</tbody></table><h2>Complete implementation report</h2>
<pre>{html.escape(report)}</pre></main></html>"""
(out / "IMPLEMENTATION.html").write_text(page)
(out / "changed-files.txt").write_text("\n".join(c["file"] for c in changes) + "\n")
print(json.dumps({
    "files": len(changes), "addedLines": sum(c["addedLines"] for c in changes),
    "removedLines": sum(c["removedLines"] for c in changes),
    "protectedUnchanged": len(original_manifest["hashBefore"]),
    "patchSha256": manifest["patchSha256"],
    "report": str((out / "IMPLEMENTATION.html").relative_to(root)),
}, indent=2))