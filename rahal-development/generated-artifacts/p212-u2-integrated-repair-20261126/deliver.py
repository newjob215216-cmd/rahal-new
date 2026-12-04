"""Consolidated, explicitly partial U2 source checkpoint and verified ZIP."""
from evidence import R, O, G, js, save, sha, git
from pathlib import Path
import csv
import difflib
import json
import re
import zipfile

P = "artifacts/rahal/lib/rawEvidence/persistence/"
before = json.loads((O / "before-source.json").read_text())
after = json.loads((O / "after-source.json").read_text())
changed = sorted(p for p in set(before) | set(after) if before.get(p) != after.get(p))
expected = [P + p for p in (
    "guardianAnchorA413.node.ts", "guardianGrantPolicyA417.node.h", "localStorageA40.node.h",
    "privateConnectionA29.node.ts", "sourcePolicyA40.node.h", "storeOwnership.node.ts",
    "guardianNamespaceLifetime.node.test.c", "guardianReadonlyGrant.node.test.c",
    "inspectionAsyncCleanup.node.ts", "inspectionFailure.node.ts", "integratedInspectionLifecycle.node.test.ts")]
assert changed == sorted(expected), changed
entry = json.loads((O / "before-identity.json").read_text())
ending = json.loads((O / "after-identity.json").read_text())
for key in ("branch", "head", "parent", "tree", "index_sha256", "staged_sha256"):
    assert entry[key] == ending[key], key
for name in ("refs.txt", "index-entries.bin", "index-flags.txt", "graph.txt", "staged.diff"):
    assert (O / ("before-" + name)).read_bytes() == (O / ("after-" + name)).read_bytes(), name
archives = json.loads((O / "historical-packages.json").read_text())
assert all(sha((R / p).read_bytes()) == h for p, h in archives.items())
mirrors = json.loads((O / "skill-mirrors.json").read_text())
assert len(mirrors) == 8 and all(v["canonical"] == v["mirror"] for v in mirrors.values())
old = R / "generated-artifacts/p212-u2-scalar-cleanup-20261126"
nine = json.loads((old / "previous-nine-source-bindings.json").read_text())
assert all(sha((R / p).read_bytes()) == h for p, h in nine.items())
scalar_test = P + "scalarCleanup.node.test.ts"
assert before[scalar_test] == after[scalar_test]
preservation = {
    "entry": entry, "ending": ending, "branch_HEAD_parent_tree_index_staged_graph_refs_preserved": True,
    "unchanged_baseline_source_files": len(before) - sum(p in before for p in changed),
    "baseline_source_count": len(before), "ending_source_count": len(after),
    "only_expected_source_changes": changed, "previous_nine": nine, "scalar_test_unchanged": True,
    "historical_packages": archives, "all_five_packages_byte_identical": True,
    "eight_canonical_skill_mirrors_match": True,
    "protected_scope": "All non-target baseline source paths byte/mode-identical; includes Health V9/V2, Task8, Phase1/2, APIs, mobile, schema, runtime pins and configuration.",
    "remote": "Single read-only ls-remote observation; no fetch, commit, stage, push or other Git write.",
}
js("preservation.json", preservation)
tracked = git("diff", "--binary", "--no-ext-diff", "--no-textconv").decode()
full = tracked
inventory = []
for name in changed:
    data = (R / name).read_bytes()
    assert sha(data) == after[name]["sha256"]
    original = O / "before-images" / name
    old_bytes = original.read_bytes() if original.exists() else b""
    save("changed-source/" + name, data)
    if name not in before:
        full += "diff --git a/" + name + " b/" + name + "\nnew file mode 100644\n"
        full += "".join(difflib.unified_diff([], data.decode().splitlines(True),
                                           fromfile="/dev/null", tofile="b/" + name))
    lines = list(difflib.ndiff(old_bytes.decode().splitlines(), data.decode().splitlines()))
    inventory.append({"path": name, "status": "M" if name in before else "A",
        "before_sha256": sha(old_bytes) if name in before else None, "after_sha256": sha(data),
        "insertions": sum(l.startswith("+ ") for l in lines),
        "deletions": sum(l.startswith("- ") for l in lines)})
js("SOURCE_HASHES.json", inventory)
js("ABSENT_BEFORE.json", [p for p in changed if p not in before])
save("complete-source.diff", full.encode())
save("tracked.stat", git("diff", "--stat"))
save("tracked.name-status", git("diff", "--name-status"))
save("ancestor-continuity.txt", git("log", "--format=%H %P %s",
     "743277df2fc14b10c6c741dda5c1c74b702c1be9..HEAD") +
     git("diff", "--name-status", "743277df2fc14b10c6c741dda5c1c74b702c1be9", "HEAD"))
# Reconstructable relevant source, not a hash-only delivery.
for name in sorted(after):
    if name.startswith(("artifacts/rahal/lib/rawEvidence/", "scripts/p212/")) and \
       Path(name).suffix in (".ts", ".mjs", ".c", ".h", ".py", ".md"):
        save("full-source/" + name, (R / name).read_bytes())

def source(name, needle):
    text = (R / (P + name)).read_text()
    found = [n for n, line in enumerate(text.splitlines(), 1) if needle in line]
    return {"path": P + name, "sha256": sha(text.encode()),
            "line": found[0] if found else None, "needle": needle}

def row(id, requirement, file, needle, progress, blocker, party="Replit/local engineering", tested=False):
    return {"id": id, "requirement": requirement,
        "authority": "Latest Owner directive §§5–9 and P2.12 LOCKSTEP U2; authority-bindings.json",
        "prior_evidence": "Readiness audit and scalar/earlier cleanup archives (historical only)",
        "current_source": source(file, needle), "implementation_status": "PARTIAL / OPEN",
        "progress": progress, "test_status": "Changed-path mocks/pure policy only" if tested else "NOT VERIFIED / mandatory acceptance NOT RUN",
        "remaining_blocker": blocker, "responsible_party": party,
        "next_action": blocker, "blocks_U2_closure": True}

rows = [
 row("A", "Metadata reserve/verify/consume/settle/release across every producer",
     "localMetadataA422.node.h", "static R422MetadataPool",
     "Bootstrap issuer preserved. Live namespace reinitialization now refuses without erasing references.",
     "Extend bootstrap-only five-slot pool to all producers and independently prove owner-death recovery and terminal release."),
 row("B", "Whole-engine semantic resource admission",
     "sourcePolicyA40.node.h", "production_terms40",
     "Recomputed 1047 discovery records and 37 terms (35 at entry); two new lifetimes are explicitly unproved, not free.",
     "Finish semantic site review, Node/V8/SQLite/loader/kernel overhead and enforce all reachable pre-allocation limits."),
 row("D", "Complete trusted actor/loader/descriptor/mapping chain",
     "inspectionGuardianA27.node.c", "engine_admit39",
     "Existing native parent/session custody preserved; compiled actual Guardian from current source.",
     "Connect all secondary actor roles to actual producers and complete PT_INTERP/transitive DSO and retained-reference proofs."),
 row("E", "Trusted Safe Scratch Inspector production controller",
     "storeOwnership.node.ts", "inspectV2OwnershipFixture",
     "Fixed missing Scratch-capability argument; retained caller now reaches awaited backup with mock-proven cleanup ordering.",
     "Fixture binding is not production one-use admission; connect actual trusted production controller to Guardian-launched Worker.", tested=True),
 row("BACKUP", "READONLY original MAIN to distinct authorized Scratch same-engine Backup",
     "storeOwnership.node.ts", "await backup(stageDb",
     "Asynchronous staging-source lifetime and nested error preservation corrected. Read-only native size-hint grants now denied.",
     "Implement actual original-source read-only native handle and separately authorized destination; current staging backup is NOT that path.", tested=True),
 row("OWNER", "Actual Owner opener trusted predecessor",
     "privateConnectionA29.node.ts", "openStoreConnection29",
     "Actual factory setup/read/close failure lifecycles repaired; ATTACH=0 and before-open refusal retained.",
     "Complete trusted inspection, catalog/resource/namespace/profile proof before consuming one-use admission.", tested=True),
 row("F-CATALOG", "Complete physical catalog observation/comparison",
     "sqlite.node.ts", "export const V2_COLUMNS",
     "Statically recomputed 9 tables,46 indexes,8 autoindexes,39 FKs,6 deferred; no DDL/schema changes.",
     "Mandatory physical same-engine positive/negative acceptance and bounded trusted materialization not yet proven."),
 row("F-GUARDS", "Operational G1–G10 Guard Catalog",
     "operationalGuards.node.ts", "operationallyAccepted: false",
     "Denial-only definitions and historical proposals preserved; no U3 trigger installed.",
     "Approve complete successful-operation semantics, exact SQL/hash and retain/replace/drop dispositions; hashes are not approval.",
     "Owner"),
 row("G-RUNTIME", "Exact approved executable/support/SQLite identity",
     "inspectionPins.node.ts", "executable:",
     "Two-tool file hashes and ELF headers recorded without execution; current literal 0adde matches retained executable, active A422 pin differs.",
     "Resolve active pin/Owner source conflict explicitly; verify actual SQLite/full Source ID/compile provenance only under reconciled approved runtime.",
     "Owner / execution environment"),
 row("G-MAPPING", "Exact backing object and COW authority",
     "runtimeClosureA28.node.ts", "MappingEvidence33",
     "Device mismatch refusal preserved; no denied UFFD operation repeated.",
     "Supply exact admissible backing identity/COW evidence through supported kernel/platform capabilities.",
     "External platform / local engineering"),
 row("H", "Failure/recovery/cleanup preserves causes and outstanding charges",
     "storeOwnership.node.ts", "inspectBoundedCore",
     "Awaited close, nested copy/FD cleanup, remote graph diagnostics and uncertainty retention are connected; 47 mock cases passed.",
     "Complete native all-holder death/fsync/rename/unlink/torn-journal recovery and terminal release; mocks are not those proofs.", tested=True),
 row("PROVIDER", "Authenticated provider reservation/release",
     "inspectionGuardianA27.node.c", "static R40Provider provider40",
     "No receipts fabricated; documented search did not establish required provider contract.",
     "Supply authenticated workspace/volume-bound reserve/verify/release API, signed receipt schema, trust provenance, metadata/COW and recovery guarantees.",
     "External platform"),
]
category_sources = [
 ("MAIN","inspectionLeaseA27.node.c","create_preflight40"),
 ("WAL","inspectionLeaseA27.node.c","create_preflight40"),
 ("SHM","guardianSharedA420.node.h","r420_shared_create"),
 ("SQLiteTemp","sqliteFilePolicyA420.node.h","r420_temp_kind"),
 ("WorkerFiles","runtimeReceiptA29.node.ts",""),
 ("Scratch","inspectionGuardianA27.node.c","engine_scratch403"),
 ("Registry","scratchRegistryA30.node.h","registry_save30"),
 ("CleanupJournal","bootstrapJournalA403.node.h","r403_bootstrap_provision"),
 ("RecoveryMetadata","inspectionBrokerA27.node.h","a27_marker"),
 ("Other","runtimeReceiptA29.node.ts",""),
]
for category, file, needle in category_sources:
    rows.append(row("C-"+category,category+" complete storage lifecycle",file,needle,
        "Canonical category/source tokens and existing native paths preserved; no aggregate release or full-category completion claim.",
        "Complete actual producer, pre-effect bytes/inodes/entries/metadata plan, copy/growth/cleanup, recovery and independently verified terminal references."))
rows.append(row("ACCEPTANCE","Complete mandatory current-source U2 acceptance","storeOwnership.node.ts",
    "inspectV2OwnershipFixture","Not run: current source and required admission/Oracle/runtime prerequisites are incomplete.",
    "Finish independent local implementation, obtain required authority, then execute final U2 acceptance once against a stable source identity."))
js("u2-completion-matrix.json", rows)
with (O / "u2-completion-matrix.csv").open("x", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows({**r, "current_source": json.dumps(r["current_source"])} for r in rows)
js("final-gates.json", {"SOURCE_COMPLETE": False, "BUILD_VERIFIED": "CHANGED TARGETS ONLY",
    "TEST_VERIFIED": "FOCUSED REGRESSIONS ONLY", "U2_UNIT_CLOSED": False,
    "U1": "OWNER-RECORDED CLOSED", "U1_original_receipt": "NOT VERIFIED",
    "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
    "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
    "capacityStatus": "NOT_RESERVED", "accounting": {"complete": False},
    "all_independent_local_work_finished": False})
js("failure-disposition.json", [
    {"receipt":"new-focused-tests","classification":"Production Defect",
     "cause":"New class parameter property type-checked but could not load under strip-only mode.",
     "repair":"Separate declared field and constructor assignment; no runtime/toolchain substitution."},
    {"receipt":"new-focused-tests-attempt2","classification":"Test Defect",
     "cause":"Injected fixture binding omitted root; test failed before reaching changed path.",
     "repair":"Supply inert mock root; no production condition weakened."},
    {"receipt":"new-focused-tests-attempt3","classification":"Production Defect",
     "cause":"Actual maintained Inspector omitted the already-required native Scratch cleanup capability.",
     "repair":"Pass lease.scratch to existing withOwnedStaging; preserve all identity and cleanup checks."},
    {"receipt":"new-focused-tests-attempt4","classification":"Verified focused mock results",
     "result":"43 passed before subsequent new IPC/supervisor changes; historical within this wave, not final source acceptance."},
    {"receipt":"current-source-reconciliation / corrected / complete","classification":"Evidence harness defects",
     "cause":"Generated harness import path and unsupported literal spread/Object.freeze AST cases.",
     "repair":"Correct source-only parser and bind spread fields to actual model declarations. Preserve earlier outputs exactly."},
    {"receipt":"final-new-focused-tests","classification":"Verified focused mock results",
     "result":"47 selected/passed,0 failed/skipped/cancelled; full unit/native acceptance NOT RUN."},
])
packet = """# Required Owner and provider inputs — not submitted

## Provider B03
Needed: authenticated workspace/volume/filesystem identity; reserve/verify/release
operations; canonical signed receipt and verifier/trust-root provisioning;
bytes, metadata, inode and directory-entry limits; lease/expiry, snapshots,
replication, COW/reclaim, interruption and restore guarantees. Current local
interfaces cannot manufacture these assurances. Provide a supported interface
and its authoritative contract, not a locally signed sample.
Source: inspectionGuardianA27.node.c::provider40, providerReservationA40.node.h,
localMetadataA422.node.h. All source hashes are in the full-source manifest.
An official documentation search found no relevant contract; that search is
not proof that the capability does not exist. This request was NOT submitted.
Local engineering remains independently open and is NOT excused by B03.

## Guard Oracle
Needed: explicit accepted definitions and retain/replace/drop decisions for the
complete operational G1–G10 contract, including successful-operation semantics.
The retained packet contains 21 exact drafts and 28 historical dispositions;
the 27 denial-only definitions are not operational approval.
Recommendation: review exact per-invariant SQL plus successful and refusal
cases; approve by definition/source binding only once semantics are settled.
Accepting drafts blindly would incorrectly authorize behavior; dropping them
requires proof of replacement enforcement; revising them requires exact new
definitions. Minimum evidence: Owner decision binding exact SQL, invariants,
dispositions and allowed transitions. No trigger installed in U2.

## Runtime identities
Current directive/LOCKSTEP executable: 0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b
Active A422 executable: adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0
Retained executable matches the first, not the second.
Retained canonical support: 39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621
Active A422 support: ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139
Minimum input: one explicit executable/support identity table reconciling active
declarations and previous Owner corrections. Recommendation: reconcile against
independently measured original retained bytes and signed provenance; do not
rotate pins just to match available files. No artifact executed or loaded.

## Other Owner-governed semantics
D9A/D9B, Sequence A/B, provisional reservation and Close alternatives remain
outside any invented interpretation. Do not activate U3 to settle them.
The exact relevant source is operationalMutationContract.node.ts and the
preserved Owner/LOCKSTEP texts. Decisions need exact allowed transitions and
evidence obligations; implementation of unrelated U2 mechanisms can continue.
"""
save("OWNER_AND_PROVIDER_INPUT_PACKET.md", packet.encode())
# Preserve actual prior detailed packets, clearly historical rather than approval.
for name in ("R3-guard-candidate-packet.json", "metadata-authority-matrix.csv",
             "ten-category-lifecycle-matrix.csv", "VFS-SHM-lifecycle-matrix.csv", "actor-runtime-matrix.csv"):
    old_path = R / "generated-artifacts/p212-a422/continuation-1795437101365848337" / name
    if old_path.is_file():
        save("historical-reference/" + name, old_path.read_bytes())

report = f"""# U2 integrated repair checkpoint — implementation delivered, campaign incomplete

## Gate result
**SOURCE COMPLETE: NO. BUILD VERIFIED: changed targets only.
TEST VERIFIED: focused regressions only. U2 UNIT CLOSED: NO.**
U1 stays Owner-recorded CLOSED; its original independent receipt remains NOT
VERIFIED. U2 OPEN; U3/U4 NOT ACTIVATED. Admission CLOSED, materialization
REFUSED, capacity NOT_RESERVED, accounting.complete=false.
This checkpoint is not the requested complete end-to-end U2 result. Independent
local implementation remains; it is not all blocked by the provider.

## Entry and continuity
Workspace: `{R}`; Main Version is Owner-designated, not inferred from Git.
Branch `{entry['branch']}`. Entry/ending HEAD `{entry['head']}`; parent
`{entry['parent']}`; committed tree `{entry['tree']}`.
The prior two unstaged scalar changes are present byte-exactly in the existing
descendant commit; entry was clean. No commit was created in this campaign.
Index `{entry['index_sha256']}` and staged entries
`{entry['staged_sha256']}` are unchanged. Ending has six modified and five new
unstaged source paths; no staged changes. Full identity/status/graph/local refs
and binary working/staged diffs accompany the package.
Remote refs were read once without fetch. See remote-refs.stdout for exact
GitHub development/Main identities. No remote preservation claim is inferred
from local status, and no synchronization/publication occurred.

## Production changes and real caller connections
1. **Retained Inspector wiring defect**: inspectV2OwnershipFixture now passes
   its existing lease.scratch capability into withOwnedStaging. Previously it
   unconditionally refused with A30_NATIVE_SCRATCH_CLEANUP_REQUIRED before the
   backup body. No new path/credential or weaker identity check was introduced.
2. **Async backup lifetime**: withInspectionAsyncCleanup is called by the actual
   retained Inspector and bounded-copy controller. It awaits backup completion
   before close; falsy primary errors and secondary close failures survive.
   A failed close leaves uncertainty sticky and forbids Scratch/lease release.
   This is still a staging-source fixture route, NOT the complete production
   READONLY-original-to-authorized-Scratch dual-handle Backup.
3. **Copy/descriptor cleanup**: captureBytes preserves read/write/hash/close
   failures, closes only owned FDs, and covers output acquisition followed by
   hash-construction failure. inspectBoundedCore drains both FD groups without
   hiding prior failure, consuming each numeric FD once; no uncertain retry.
4. **Worker/supervisor causal evidence**: source-bound IPC now carries bounded
   error graphs, shared/cyclic cause references, false-valued throws and explicit
   incomplete evidence. Legacy summaries come only from bounded data. Parent
   supervision retains local and remote errors; aggregates are not accepted as
   clean authorization denials. Diagnostics confer no close/reap/release proof.
5. **Registration anchor**: actual registerGuardianAnchor413 preserves every
   load/disable/close failure, including throw undefined/null/false; it cannot
   accidentally report successful registration after such a failure.
6. **Actual Owner factory**: native-create failure closes the acquired wrapper;
   authorizer/limit setup attempts both close and quarantine, preserving errors;
   reads preserve get/close failures. Sticky close failures retain their causes
   and never retry uncertain DB/native closure. The before-open guard and
   ATTACH=0 are unchanged. The factory was not opened against any database.
7. **Guardian native storage boundary**: read-only size-hint growth tickets
   are refused before physical dispatch. Reinitializing a live R40Local cannot
   erase root FD, objects, namespace or charges; overflow validation precedes
   generation consumption. No provider/metadata release is inferred.
8. **R3 registry**: two new connected allocation lifetimes are explicitly
   unproved terms. Current discovery: 1,047 records and 37 terms, not the stale
   1,022/25 historical figures. Entry already had 35 terms. Only one existing
   fixed allowlist match is recognized; this is NOT complete semantic review.
   Unknown allocator/runtime/IPC costs remain unknown, never zero.
9. The fixed SELECT changes() adversary check now preserves use/close errors
   as a subordinate correction, not the campaign's sole deliverable.

No schema/SQL, operational triggers, runtime pins, configuration, API/mobile,
Health V9/V2, Task8 or protected Phase1/2 source was changed. No dependencies
were added. The old synchronous cleanup helper and all previous nine cleanup
files plus scalar regression source are byte-identical.

## Verification on identified inputs
* New final TypeScript mock suite: **47 selected,47 passed,0 failed,0 skipped,
  0 cancelled**. It extracts actual maintained declarations with injected
  DB/lease/actor/FS mocks. It never imports the full SQLite production module.
* Pure C read-only grant policy: **11 selected/passed**; its dependencies did
  not change afterward. No SQLite linkage, filesystem IO or actor launch.
* Pure C namespace lifetime: **3 selected/passed**. It includes actual Guardian
  definitions with its main renamed; it never calls the Guardian entrypoint.
* Scoped TypeScript final baseline/current diagnostics: **0 / 0**.
* Actual affected production target: inspectionGuardianA27.node.c compiled
  and linked with current generated source bindings, -Wall -Wextra -Werror.
  This target was NOT executed. Header closure proves no other production
  root in the selected native root set depends on these changed headers.
* Compile-only before/current layouts: base67968,sha-offset+1=67897,
  object240,reference62096,legacy-reference32912; identical in both.
* Final git diff --check and both final source manifests: passed.
* Current source catalog statically recomputed: 9 tables,46 explicit indexes,
  8 autoindexes,39 foreign keys,6 deferred. No physical engine acceptance run.
* Tooling is Node22.23.5/TypeScript5.9.3 plus the measured C compiler, not an
  approved Node26 qualification substitution. Actual runtime paths/compiler
  version/commands, source bindings, stdout/stderr and exit codes are retained.

Earlier failures were NOT erased. The first loader failure exposed unsupported
strip-only syntax; the next found a missing mock root; the following exposed
the actual missing Scratch capability. Separate source-only reconciliation
harness failures and corrections are retained. The 43-case intermediate pass
is historical to that intermediate source; it is NOT added to the final47.
Previous 14/17/25/35/48 cleanup suites were not rerun or summed as a fresh run.
See failure-disposition.json for exact classifications and raw receipts.

## Preservation
Source inventory: {len(before)} entry → {len(after)} ending; exactly 11 source
paths changed. All other {preservation['unchanged_baseline_source_files']} baseline
paths match bytes and modes. All five historical source ZIPs retain their
original hashes. All eight canonical skill/mirror pairs match.
Original scalar/helper/catalog cleanup declarations not intentionally touched
remain preserved; changed enclosing module hashes are freshly rebound.
No stage/commit/push/reset/merge/fetch, service restart, configuration change,
migration/deployment, live DB/R2/provider call, SQLite open, retained runtime
execution, Guardian/Owner launch, UFFD retry, U3/U4 implementation or acceptance.
The only external reads were Git ls-remote and the official documentation search.

## Remaining local work — not excused by external blockers
The complete metadata reserve→release lifecycle, full semantic allocation
registry, all ten storage-category producer/recovery/release paths, temporary
alias/pool completion, actual trusted Inspector controller, original-source
dual-role Backup, Owner predecessor admission, secondary actors/loaders, SHM
terminal graph and mandatory physical/native acceptance remain incomplete.
Exact current source locations, hashes, impact, responsible party and next
actions are in current-blockers.json and u2-completion-matrix.json/csv.
No claim is made that independent local engineering is exhausted.

## Owner/external/runtime inputs
The operational Guard Oracle, authenticated provider reserve/release/trust
provenance, exact admissible backing/COW proof and the pin reconciliation are
distinct open inputs. Current requested executable matches retained 0adde...
bytes, but active declarations select adde...b0; retained support is39ee...
while active A422 selects ee6...139. Two independent file digests and ELF
headers were obtained WITHOUT executing/loading either artifact. Actual SQLite
version/Source ID, native load and loaded support identity were NOT requalified.
OWNER_AND_PROVIDER_INPUT_PACKET.md contains precise missing inputs and
consequences. No support request was submitted and no provider receipt created.

## Contents
full-source/ contains actual relevant source, changed-source/ contains every
changed full file, before-images/ contains reconstructable original source,
ABSENT_BEFORE.json identifies additions, complete-source.diff includes new
files, SOURCE_HASHES.json records exact per-file deltas, and SHA256SUMS binds
the package. Historical references retain their original status; current
matrices never upgrade them to PASS. Preservation.json and the raw command
receipts are the evidence, not this narrative alone.
"""
save("REPORT.md", report.encode())
# Bind final checks to complete current file bytes and tool input files.
js("final-verification-inputs.json", {
    "source_inventory": after,
    "binding_header_sha256": sha((O / "source-bindings.h").read_bytes()),
    "compiler_context": "final-scoped-types.json",
    "checks": {p.name: json.loads(p.read_text()) for p in sorted(O.glob("*.receipt.json"))},
    "mandatory_U2_acceptance": "NOT RUN: SOURCE NOT COMPLETE",
})
# SHA256SUMS excludes itself and the enclosing ZIP/receipt, avoiding self-hashes.
members = sorted(p for p in O.rglob("*") if p.is_file() and p.suffix != ".zip"
                 and p.name not in ("SHA256SUMS", "PACKAGE_RECEIPT.json"))
save("SHA256SUMS", "".join(sha(p.read_bytes()) + "  " + str(p.relative_to(O)) + "\n"
                         for p in members).encode())
target = O / "RAHAL_P2.12_U2_INTEGRATED_REPAIR_SOURCE_AND_CHANGE_PACKAGE.zip"
with zipfile.ZipFile(target, "x", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
    for p in members + [O / "SHA256SUMS"]:
        z.write(p, str(p.relative_to(O)))
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    for line in z.read("SHA256SUMS").decode().splitlines():
        digest, name = line.split("  ", 1)
        assert sha(z.read(name)) == digest, name
receipt = {"path": str(target.relative_to(R)), "bytes": target.stat().st_size,
           "sha256": sha(target.read_bytes()), "zip_crc_verified": True,
           "every_internal_sha256_verified": True, "changed_paths": changed,
           "U2": "OPEN", "source_complete": False}
js("PACKAGE_RECEIPT.json", receipt)
print(json.dumps(receipt, indent=2))
