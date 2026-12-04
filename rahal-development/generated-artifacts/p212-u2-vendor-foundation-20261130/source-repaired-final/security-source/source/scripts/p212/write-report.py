"""Assemble evidence already produced; do not run qualifications or change gates."""
import csv
import hashlib
import html
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-accelerated"


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def main():
    focused = json.loads((OUT / "final-focused-identity/isolated-tests-receipt.json").read_text())
    log = (OUT / "final-focused-identity/isolated-tests.log").read_text()
    counts = {key: int(re.search(r"^# " + key + r" (\d+)$", log, re.M).group(1))
              for key in ("tests", "pass", "fail", "skipped")}
    cleanup_path = sorted(OUT.glob("cleanup-*/receipt.json"))[-1]
    cleanup = json.loads(cleanup_path.read_text())
    native_path = sorted(OUT.glob("native-*/receipt.json"))[-1]
    native = json.loads(native_path.read_text())
    reserve_path = OUT / "native-1795236957142846979/receipt.json"
    reserve = json.loads(reserve_path.read_text())
    recovery = json.loads((OUT / "specification-recovery-final.json").read_text())
    dependency = json.loads((OUT / "native-dependency-review-final.json").read_text())
    changed = git("diff", "--name-only").splitlines()
    added = git("ls-files", "--others", "--exclude-standard").splitlines()
    rows = []
    for path in changed + added:
        previous = subprocess.run(["git", "show", "HEAD:" + path], cwd=ROOT, capture_output=True)
        rows.append({"status": "M" if path in changed else "A", "path": path,
                     "baseline_sha256": hashlib.sha256(previous.stdout).hexdigest() if previous.returncode == 0 else "",
                     "current_sha256": sha(ROOT / path)})
    with (OUT / "changed-files-sha256.csv").open("w") as stream:
        writer = csv.DictWriter(stream, fieldnames=["status", "path", "baseline_sha256", "current_sha256"])
        writer.writeheader()
        writer.writerows(rows)
    health = []
    with (ROOT / "generated-artifacts/main-engineering-baseline/health-source-preservation.csv").open() as stream:
        for row in csv.DictReader(stream):
            current = sha(ROOT / row["path"])
            health.append({"path": row["path"], "baseline_sha256": row["merged_sha256"],
                           "current_sha256": current, "unchanged": current == row["merged_sha256"]})
    with (OUT / "health-preservation.csv").open("w") as stream:
        writer = csv.DictWriter(stream, fieldnames=["path", "baseline_sha256", "current_sha256", "unchanged"])
        writer.writeheader()
        writer.writerows(health)
    # Validate this report against the final command's source identity. This
    # includes all raw-evidence source and the qualification harness itself.
    identity = focused["sourceIdentity"]
    mismatches = [path for path, digest in identity["files"].items() if sha(ROOT / path) != digest]
    assert not mismatches, "source changed after the final regression receipt"
    assert all(row["unchanged"] for row in health), "protected Health changed"
    assert git("rev-parse", "HEAD") == "d42cc4a5a7a9ebad56f529a6970ff905770fb449"
    bindings = []
    # Reuse only dependency-relevant receipts, never claim one final U2 pass.
    for label, receipt in [("cleanup", cleanup), ("native-build", native)]:
        differences = [path for path, digest in receipt["sourceHashes"].items()
                       if path.endswith((".c", ".h")) and sha(ROOT / path) != digest]
        bindings.append({"receipt": label, "currentNativeSourceMatches": not differences, "differences": differences})
    reserve_source = "artifacts/rahal/lib/rawEvidence/persistence/inspectionAddressSpace.node.c"
    bindings.append({"receipt": "private-tmpfs-reservation",
                     "currentComponentSourceMatches": sha(ROOT / reserve_source) == reserve["sourceHashes"][reserve_source],
                     "runtimeMatches": focused["runtime"]["sha256"] == reserve["runtime"]["sha256"],
                     "scope": "Reservation primitive only, not whole R5 or approved Owner runtime"})
    result = {"HEAD": git("rev-parse", "HEAD"), "branch": git("branch", "--show-current"),
              "sourceIdentity": identity, "focusedTests": counts,
              "cleanup": {k: cleanup[k] for k in ("selected", "passed", "failed", "skipped", "scope")},
              "healthUnchanged": len(health), "receiptBindings": bindings,
              "SOURCE_COMPLETE": False, "BUILD_VERIFIED": "SELECTED_NATIVE_COMPONENTS_ONLY",
              "TEST_VERIFIED": "PARTIAL_ONE_KNOWN_FOCUSED_FAILURE",
              "UNIT_CLOSED": False, "U1": "CLOSED", "U2": "OPEN", "U3": "NOT_ACTIVATED", "U4": "NOT_ACTIVATED",
              "missingFixture": recovery, "nativeDependencyReview": dependency,
              "finalNativeArtifacts": native["artifacts"],
              "commands": [
                  {"command": "node scripts/p212/run-isolated-tests.mjs generated-artifacts/p212-accelerated/final-focused-identity", "exit": focused["exitCode"]},
                  {"command": "python scripts/p212/run-native.py", "exit": 1, "note": "PTRACE_SEIZE refusal; real ENOSPC passed"},
                  {"command": "python scripts/p212/run-native.py --build-only", "exit": 0},
                  {"command": "python scripts/p212/run-cleanup.py " + str(native_path.parent.relative_to(ROOT)), "exit": 0},
                  {"command": "node scripts/p212/check-native-dependencies.mjs", "exit": 0},
              ]}
    (OUT / "final-evidence.json").write_text(json.dumps(result, indent=2) + "\n")
    table = "".join("<tr><td>" + html.escape(r["status"]) + "</td><td><code>" +
                    html.escape(r["path"]) + "</code></td><td><code>" + r["current_sha256"] +
                    "</code></td></tr>" for r in rows)
    report = f"""<!doctype html><html lang="en"><meta charset="utf-8">
<title>RAHAL P2.12 implementation and qualification checkpoint</title>
<style>body{{font:16px system-ui;color:#17212d;max-width:1200px;margin:32px auto;padding:0 20px}}
td,th{{border:1px solid #c7cdd5;padding:9px;text-align:left;vertical-align:top}}table{{border-collapse:collapse;width:100%}}
code{{overflow-wrap:anywhere;font-size:12px}}.warning{{background:#fff2da;border-left:4px solid #a96300;padding:16px}}
li{{margin:8px 0}}</style>
<h1>P2.12 implementation and qualification checkpoint</h1>
<p class="warning"><b>NOT U2 ACCEPTANCE.</b> SOURCE COMPLETE: no. BUILD VERIFIED: selected native components only.
TEST VERIFIED: partial. UNIT CLOSED: no. U1 CLOSED; U2 OPEN; U3/U4 NOT ACTIVATED.</p>
<h2>Baseline reconciliation</h2>
<p>Current branch <code>{result["branch"]}</code>; HEAD <code>{result["HEAD"]}</code>.
This is one retained checkpoint after supplied HEAD 0d93d9c4be1400d977019520e1db2c4ff46d63be.
That checkpoint contains exactly the four previously authorized setup/collector changes. They were preserved.
No commit, push, reset, merge, rebase, migration, deployment or API restart was performed.</p>
<h2>Implementation and defect classification</h2><ol>
<li><b>Collector production-source defect:</b> scope snapshots could survive topology changes, overlapping-scope resume,
scope-ID replay, duplicate member evidence and a boolean all-stopped bypass. Eight added regression cases failed before
the correction (13 passed/8 failed). The collector now retires captured snapshots on topology changes, invalidates every
overlapping scope on resume, checks monotonic scope IDs, rejects duplicate/mismatched members and requires actual scoped
evidence. Strict numeric identities and terminal-event ordering are checked. The collector suite now has 26 synthetic
tests. These tests are NOT native tracer receipts.</li>
<li><b>Guard-inventory test-harness defect:</b> the old chained event mutation converted a DELETE definition back into the
original DELETE, then expected rejection. The repair changes the event token directly and asserts each mutation differs
from its original. No production guard, schema, expected catalog or operational semantics changed.</li>
<li><b>Native cleanup test-harness defect:</b> its hardlink alias inside Scratch also introduced an unknown entry.
Unspecified readdir order could select A30_UNREGISTERED_ENTRY before the expected hardlink refusal.
The alias now remains inside the disposable fixture but outside Scratch, isolating single-link enforcement.
Before/after inode/device/link-count assertions were added. Production cleanup/registry code was not changed.</li>
<li><b>Isolation and evidence harness:</b> constructors fail closed outside a unique /tmp/rahal-p212-* root; URI, traversal,
symlink and hardlink targets are refused. ATTACH/VACUUM path operations are denied by this harness.
Child environments use an explicit allowlist, without DATABASE_URL or MIGRATION_DATABASE_URL.
Native fixture/quarantine evidence is retained, not recursively deleted.</li></ol>
<h2>Tests and builds (separate source-bound receipts)</h2><ul>
<li>Final isolated Node regression: {counts["tests"]} tests, {counts["pass"]} passed,
{counts["fail"]} failed, {counts["skipped"]} skipped; command exit {focused["exitCode"]}.
Only failure: missing original historical specification fixture. No assertions were weakened.</li>
<li>Final changed-file strict TypeScript check: passed. Earlier typecheck errors and failing runs remain in evidence.</li>
<li>Actual C builds with -std=c11 -O2 -Wall -Wextra -Werror: tracer, unknown-lineage fixture, scope fixture,
exit fixture, cleanup fixture and reservation N-API addon all built; pthread/shared flags applied where required.</li>
<li>Native cleanup controller: {cleanup["passed"]}/{cleanup["selected"]} selected cases passed; 0 skipped.
Coverage: MAIN-only/WAL/SHM registered object sets, unknown entries, links, replacement/missing objects,
root/parent replacement, live worker/open descriptor, enumeration changes, unlink interruption, controller loss
and explicit recovery. Sidecar sets here are controller fixture objects, not full real-SQLite WAL/SHM lifecycle proof.</li>
<li>Reservation primitive: real ENOSPC in a private 1 MiB tmpfs, not the project filesystem. Existing posix_fallocate
primitive and allocated-block checks were exercised. New writes failed; writes into the reserved 262144-byte extent
succeeded after exhaustion. Scope: actual primitive only, not whole R5 or durable storage qualification.</li>
<li>Native unknown-lineage case FAILED before reaching its intended condition: PTRACE_SEIZE was refused.
A separate own-child probe in a user namespace returned errno=1 (EPERM). This is not a passed unknown-lineage test.</li>
<li>API build/setup tests: prior evidence retained; source and package configuration unchanged, not rerun.
API runtime was not started or checked.</li></ul>
<h2>Exact fixture recovery</h2>
<p>Required original SHA-256 <code>{recovery["expectedSHA256"]}</code>.
Searched {recovery["searched"]["workspaceCandidates"]} workspace text candidates,
{recovery["searched"]["gitBlobs"]} Git blobs including unreachable objects, and retained tar/ZIP candidates.
No exact match. One zero-byte archive was unreadable. No source was reconstructed or substituted.
The directly dependent test is “a20: all three historical Permit editions have recoverable exact raw bytes and DROP decisions”
in guardSpecification.node.test.ts, through HISTORICAL_GUARD_BODY_EVIDENCE. Exact provenance/semantic equivalence of a
replacement cannot be established without the original. This remains a failure, not a skip.</p>
<h2>Native dependency lifecycle safety</h2>
<p>{dependency["packagesInspected"]} API runtime/explicit build dependency manifests inspected; no unresolved required packages.
The only lifecycle command found in this dependency closure is esbuild 0.27.3 postinstall <code>node install.js</code>.
Its installed platform binary independently returned 0.27.3, SHA-256
<code>{dependency["esbuild"]["sha256"]}</code>. No install/rebuild was necessary or run.
No arbitrary lifecycle scripts were enabled. Builtin SQLite needs the approved Node delivery, not an npm SQLite install.
Tracing/cleanup use explicit C builds; N-API uses explicit headers. Missing approved runtime, support and SQLite source/header
delivery remains a separate blocker. Safe post-merge setup was left unchanged.</p>
<h2>R3 maximum-live obligation table — incomplete, refusal retained</h2>
<p>Conservative form: <code>maximumLive = max over phases(sum of every simultaneously live actor allocation and shared
artifact obligation)</code>. Without proved exclusivity, assume coexistence. Unknown terms remain null, never zero.
RLIMIT_AS/cgroup containment is not preventive capacity reservation. No numeric whole-engine maximum or reservation
credential is claimed.</p>
<table><tr><th>Terms</th><th>Actual source</th><th>Outstanding proof</th></tr>
<tr><td>Owner, Guardian, tracer, all traced tasks, Worker, broker/recovery and termination state</td>
<td>inspectionRunA27.node.py; inspectionGuardianA27.node.c; runtimeTraceA28.node.c</td>
<td>Actor startup/loader/stack/native/cleanup simultaneous maxima and preventive reservation; startup before limits remains relevant.</td></tr>
<tr><td>Node/V8 heap, allocator metadata, external Buffers/ArrayBuffers and transfer/serialization</td>
<td>inspectionMemory.node.ts; inspectionAdmissionA29.node.ts; inspectionAddressSpace.node.c</td>
<td>Exact approved runtime unavailable; complete heap/native/external coexistence and enforceable reservation unproved.</td></tr>
<tr><td>SQLite parser/VDBE/pager/native allocator, page cache, mappings, MAIN/WAL/SHM</td>
<td>catalogAcquireA28.node.ts; inspectionWorker.node.ts; storeOwnership.node.ts</td>
<td>Parser allocation before row-limit rejection; cache_size is not a hard bound; approved SQLite runtime/source absent.</td></tr>
<tr><td>Row/cell decoding, projection/comparator/copy buffers, registry and receipts</td>
<td>boundedObservation.node.ts; boundedComparator.node.ts; runtimeClosureA28.node.ts; scratchRegistryA30.node.h</td>
<td>Known logical/typed payload bounds do not prove container/allocator/lifetime overhead. Collector read buffer=65536 bytes;
comparator typed payload=712 bytes; these are component payloads, not a whole-engine grant.</td></tr></table>
<p>The actual unconditional requireA22MemoryAdmission/requireWholeInspectionMaterialization29 refusal remains intact.
No replacement model or caller-supplied completion flag was introduced.</p>
<h2>R5 disk obligation — incomplete</h2>
<p><code>requiredDisk = MAIN + WAL + SHM + SQLiteTemp + WorkerFiles + Scratch + Registry + CleanupJournal +
RecoveryMetadata + OtherBoundedArtifacts</code>, with simultaneous lifetimes retained through proved release.
Existing policy arithmetic and posix_fallocate/fstat primitives remain unchanged. Complete maxima and filesystem-specific
reservation semantics across all artifacts, partial-copy stages and interrupted Owner recovery remain unproved.
The tmpfs experiment establishes only its tested reservation/write behavior, not all supported filesystem guarantees.</p>
<h2>Mandatory acceptance status</h2>
<p>No consolidated U2 acceptance was attempted or claimed. Exact physical catalog/timing/CHECK qualification under the
approved runtime, whole Scratch Inspector/Owner/Guardian lifecycle, native lineage/exec/descriptor proof, immutable
executed backing/private-COW/loader relocation closure, whole-engine memory admission, full disk attribution/reservation,
copy-failure/quarantine/recovery and complete source immutability qualification remain open as applicable.
U3 authority/mutation and U4 qualification were not begun. No production triggers or application write admission were added.</p>
<h2>Protected source and identity</h2>
<p>{len(health)} Health-named source/test files match the prior preservation manifest byte-for-byte.
Database schema, migration files/configuration, API/Health routes, package manifests, lockfile and post-merge setup are unchanged.
Final regression source-set identity: <code>{identity["sha256"]}</code>
({len(identity["files"])} files; algorithm recorded in final-evidence.json).</p>
<h2>Exact changes this assignment</h2><table><tr><th>Status</th><th>Path</th><th>SHA-256</th></tr>{table}</table>
<h2>Next required unblock</h2><p>Supply the exact original specification fixture and retained approved runtime/source/support
delivery, and run native tracing on an environment where the required owned-child ptrace operation is permitted.
Then qualify the real tracer/collector boundary and complete R3/R4/R5 proofs before any U2 closure.
The 22 controller cases, synthetic regressions and tmpfs primitive result must not be combined into a full U2 pass.</p>
</html>"""
    (OUT / "checkpoint-report.html").write_text(report)
    print(json.dumps({"report": str((OUT / "checkpoint-report.html").relative_to(ROOT)),
                      "sourceSetSHA256": identity["sha256"], "changedFiles": len(rows),
                      "focused": counts, "cleanup": result["cleanup"], "healthUnchanged": len(health)}, indent=2))


if __name__ == "__main__":
    main()
