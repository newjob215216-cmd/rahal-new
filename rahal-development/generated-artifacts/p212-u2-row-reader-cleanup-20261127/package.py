"""Generate the requested report/archive from immutable task evidence."""
import hashlib
import json
from pathlib import Path
import zipfile

OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[1]
sha = lambda b: hashlib.sha256(b).hexdigest()
changes = json.loads((OUT / "changed-files.json").read_text())
baseline = json.loads((OUT / "baseline.json").read_text())
ending = json.loads((OUT / "ending.json").read_text())
before = json.loads((OUT / "before-source.json").read_text())
after = {p: sha((ROOT / p).read_bytes()) for p in before}
assert set(p for p in before if before[p]["sha256"] != after[p]) == set(list(changes)[:2])
for p, v in changes.items():
    assert sha((ROOT / p).read_bytes()) == v["after"]
    after[p] = v["after"]
with (OUT / "after-source.json").open("x") as f:
    json.dump(after, f, indent=2)
fingerprint = sha("".join(p + "\0" + after[p] + "\n" for p in sorted(after)).encode())
headers = {}
for base in [ROOT / "generated-artifacts/p212-a34/sqlite-sdk",
             ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"]:
    for p in base.rglob("*.h"):
        headers[str(p.relative_to(ROOT))] = sha(p.read_bytes())
with (OUT / "toolchain-header-hashes.json").open("x") as f:
    json.dump(headers, f, indent=2)
binary_hashes = {p.name: sha(p.read_bytes()) for p in OUT.iterdir()
                 if p.suffix in (".so", ".elf")}
with (OUT / "compiled-artifacts.json").open("x") as f:
    json.dump(binary_hashes, f, indent=2)

report = """# Bounded R4 row-reader failure cleanup

## Disposition and authority

SOURCE_CHANGED / FOCUSED_TESTED / COMPILED. Not an observed runtime leak fix,
native SQLite runtime qualification, R4 closure or U2 closure.

The active bounded Owner directive is
attached_assets/Pasted-You-are-continuing-the-approved-RAHAL-P2-12-U2-engineer_1795782248327.txt.
All eight canonical skills were reread and their mirrors compared byte-exact.
The Owner Decision Register and direct-Main protocol were consulted.

| Authority | Permitted operation | Unresolved boundary |
|---|---|---|
| Current bounded Owner directive | Four-path source correction, focused tests, scoped types and native compilation | No Git writes, publication, actors, production or qualification |
| Existing cleanup convention | Preserve primary errors and aggregate cleanup errors | Not a release/admission authority |
| Existing runtime directives | Preserve pins | Conflicting runtime pin authority remains BLOCKED |
| P2.12 LOCKSTEP | U1 inherited CLOSED; U2 OPEN | U3/U4 NOT ACTIVATED |

## A. Entry and ending identity

The required starting branch, HEAD, parent, tree, index and clean status matched
exactly before implementation. All 4,755 Wave4 manifest paths matched.
The ending committed identities, index bytes, index flags, staged diff and refs
match entry. The intentional ending worktree is dirty with two modified
production files and two added test files, nothing staged. Full records follow.

## E. Actual call graph and original failure path

integratedWorkerSource29 -> rowWorkerSource28 -> maintained inspectionProcessA24
Worker -> acquirePrivateRowWire28 -> acquirePrivateRowBody28 -> private same-engine
catalog UDFs. The transforms and actual Worker source remain unchanged.

The actual Worker loads/configures its private Reader, starts its read transaction
and calls the row stream. scalar() prepares each calling statement, executes
get() and closes it through withInspectionCleanup. The native Reader separately
owns s->stmt: next() prepares each fixed parameter-free projection (there are no
caller SQL parameters to bind), returns a projection header and then steps/copies
rows. The JS calling statement and native retained projection statement are
different resources. Closing the former did not finalize the latter.

Originally, JS failure after begin/partial next, invalid frame/receipt, arena or
hash work, sink decoding or comparison escaped without a private native abort.
Only native fail()/EOF or eventual UDF destruction finalized s->stmt. No runtime
leak was observed. The normal EOF and initial inventory paths also ignored a
finalize return code.

## E/F. Correction and state transitions

- The existing withInspectionCleanup now encloses begin through final JS result
  validation/construction. It is armed before begin: get or statement.close may
  fail after native work. Pre-profile failure has no acquired projection.
- A single private DIRECTONLY a28_catalog_cleanup(integer) UDF is registered on
  the existing private Reader connection, using the same Reader ownership.
  It has no public TypeScript export, connection, host or resource authority.
  Arity is also correct in both partial-installation unregistration paths.
- Normal mode 0 requires validated native completion, consistent private state
  and no retained projection. It leaves state 4 usable for the existing private
  shared-object observation. Repeated normal cleanup does not re-finalize.
- Abort mode 1 irreversibly poisons further begin/next/finish and consumes only
  the Reader's retained statement. Repeated abort does not re-finalize.
- A single finalize_statement28 detaches the pointer BEFORE sqlite3_finalize,
  tracks active finalization and retains the first finalization error.
  Native fail, EOF, cleanup and destroy reuse this function.
- EOF finalization error is now terminal, not a successful next projection/EOF.
  Initial inventory finalization failure also prevents successful begin.
- finish after abort, premature finish, invalid cleanup and finalization errors
  cannot publish new chunks or completed receipts.
- Destroy consumes only its refcount, refuses repeated underflow/reentry and
  clears the private arena only at its final retained registration destructor.
- The owning Worker still closes its transaction/connection outside the capture
  cleanup. A failure escapes before ready/output publication. No lease, VFS,
  R39 reservation, provider capacity or persisted record is released here.

State summary:

| Event | Native projection ownership | Completion/output |
|---|---|---|
| prepare in next | Reader owns statement | No completed result |
| partial chunk | Reader retains statement | Bounded chunk only |
| successful projection EOF | Pointer consumed once, finalize checked | Next projection only on success |
| native/JS rejection | Abort attempted; pointer consumed by native cleanup | Original failure, never a JS result |
| finalization error | Sticky failure; pointer never reused | No new completed receipt |
| valid finish + JS validation | No retained projection, state 4 | Result returned only after successful cleanup |
| repeated cleanup/destroy | No second finalize | No resumed capture |

The shared helper preserves non-Error values, including false/null/0/undefined.
If cleanup also throws, AggregateError.errors retains [primary, secondary].
With no primary, the cleanup failure is thrown unchanged. A cleanup invocation
that itself cannot execute is not proof of physical teardown; errors propagate
and closure/release must remain unconfirmed. No successful physical-release
claim is made, including for fatal/OOM/connection errors not exercised here.

## G/H. Checks and preserved failures

| Check | Result |
|---|---|
| New maintained-JS lifecycle tests | 20 PASS |
| Directly affected cleanup/scalar regressions | 62 PASS |
| Combined pure-test run | 82 PASS, 0 FAIL, 0 skipped |
| Actual maintained C callbacks, stub SQLite API | 16 cases PASS; zero SQLite opens |
| Deliberately missing JS cleanup | Expected unsafe ownership detected by assertions |
| Deliberately omitted native cleanup | Expected assertion failure, process exit -6; raw log retained |
| Reader and combined extension compilation | PASS with -Wall -Wextra -Werror |
| Native fixture and negative-control compilation | PASS with warnings as errors |
| Relevant strict TypeScript 5.9.3 diagnostics | 0 current and 0 baseline diagnostics |
| git diff --check | PASS |
| Canonical scoped source snapshot | 254 files; verification EXACT MATCH |

The C fixture includes the full maintained catalogReaderA28.node.c, not a
reimplementation of fail/next/finish/cleanup/destroy. It invokes these actual
callbacks through a controlled SQLite API table. Profile, statement and result
dependencies are fixtures; no SQLite engine is linked/opened. It exercises
partial capture; native step failure; abort; valid/premature/repeated finish;
repeated destroy/abort; finalization errors with and without an earlier error;
reentrant cleanup/destroy; and the inventory finalize-error refusal.

The JS suite extracts exact maintained declarations using the existing TS AST/
VM pattern. It executes actual scalar/body/wire/cleanup control flow. Wire data
and structural comparison dependencies are controlled, not physical catalog
observations. It covers chunk/receipt/sink/comparison rejection, get/statement
close failures, false-valued primary reasons, simultaneous cleanup failure,
cleanup-only failure, and teardown before simulated connection close.

First execution: 81/82, one failure caused by using the isolation preload on a
test asserting SQLite had never been imported. The preload explicitly requires
node:sqlite. TRIAGE-01 records the proven mismatch before switching to the
existing pure runner argv. No assertion was weakened. The first preload's
SQLite target log was absent: no database opens were recorded.

Unscoped canonical manifest creation refused its documented aggregate budget
(exit 3). An improperly ungated verify then refused the missing snapshot
(exit 3). Both failures are preserved. TRIAGE-02 records the cause before using
a fresh bounded scope; no tool, limit or exclusion policy was changed.

Ordinary tooling was Node v22.23.5, TypeScript 5.9.3 and GCC 16.2.0. Node22 is
NOT evidence for the approved Node26 executable. Exact command arrays, source
bindings, executable hashes, raw stdout/stderr and exit codes are appended and
included individually. The two compiled extensions were NOT loaded.

## I. Preservation

Only the two production paths and two test additions below changed. All other
4,753 baseline source paths match original SHA-256. Both Worker transforms and
inspectionCleanup are unchanged. Skills/mirrors, protected Health V9/V2,
Task8, Phase1/2, migrations/schema, mobile/API, runtime pins, provider contracts,
A403/A402/A418 persisted formats, RESERVED predicates, G1-G10 operational
acceptance, R39 and production configuration remain unchanged.

No branch/ref rewrite, staging, commit, push, fetch, merge, workflow dispatch,
deployment, migration, app/API restart, Guardian/Owner/Worker launch, live
database/provider/R2 call or Main promotion occurred.

## J. Limits / NOT VERIFIED

Actual same-engine SQLite registration/execution/destructor behavior, actual
connection close under SQLite/OS faults, the full authenticated Worker/Guardian
chain, real leak measurements, Node26 loading/ABI and native qualification
remain NOT VERIFIED. Approved-runtime execution remains BLOCKED on pin
reconciliation. No fatal/OOM shutdown or concurrent SQLite teardown behavior is
claimed from the controlled tests. Hosted Actions applicability to this
unpublished local worktree is NOT VERIFIED.

U2 stays OPEN, U3/U4 NOT ACTIVATED; application admission CLOSED, native
materialization REFUSED, capacity NOT_RESERVED and accounting incomplete.

## B/C. Exact source inventory and hashes

"""
for p, v in changes.items():
    report += f"\n### {p}\n\nBefore: `{v['before'] or 'ABSENT (new file)'}`\n\nAfter: `{v['after']}`\n"
report += "\n## Entry identity\n```json\n" + json.dumps(baseline, indent=2) + "\n```\n"
report += "\n## Ending identity\n```json\n" + json.dumps(ending, indent=2) + "\n```\n"
report += f"\nEnding 4,757-path content fingerprint: `{fingerprint}`.\n"
report += "\n## Exact recorded commands and exit codes\n"
for p in sorted(OUT.glob("*.json")):
    v = json.loads(p.read_text())
    if isinstance(v, dict) and "command" in v:
        report += f"\n### {p.name}\n```json\n" + json.dumps(
            {"command": v["command"], "exitCode": v["exitCode"]}, indent=2) + "\n```\n"
report += "\n## D. Exact complete diff\n\nSee complete.diff, including both new test files.\n"
with (OUT / "TECHNICAL_REPORT.md").open("x") as f:
    f.write(report)
files = sorted(p for p in OUT.rglob("*") if p.is_file() and
               p.suffix != ".zip" and p.name not in ("SHA256SUMS", "delivery.json"))
with (OUT / "SHA256SUMS").open("x") as f:
    for p in files:
        f.write(sha(p.read_bytes()) + "  " + str(p.relative_to(OUT)) + "\n")
files.append(OUT / "SHA256SUMS")
archive = OUT / "RAHAL_P2.12_U2_ROW_READER_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(archive, "x", compression=zipfile.ZIP_DEFLATED) as z:
    for p in files:
        z.write(p, str(p.relative_to(OUT)))
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for line in z.read("SHA256SUMS").decode().splitlines():
        h, name = line.split("  ", 1)
        assert sha(z.read(name)) == h
delivery = {"archive": str(archive.relative_to(ROOT)), "bytes": archive.stat().st_size,
            "sha256": sha(archive.read_bytes()), "verifiedEntries": len(files),
            "sourceFiles": len(changes), "workingSourceFingerprint": fingerprint}
with (OUT / "delivery.json").open("x") as f:
    json.dump(delivery, f, indent=2)
print(json.dumps(delivery, indent=2))
