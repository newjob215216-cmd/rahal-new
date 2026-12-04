"""Static delivery evidence only. Does not load Node/SQLite or run tests."""
import ast
import base64
import hashlib
import html
import json
import pathlib
import subprocess
P = pathlib.Path(__file__).resolve().parent
ROOT = P.parents[4]
OUT = P / "native-artifacts/a28"
entry = json.loads((OUT / "entry.json").read_text())
assert entry["workingTree"] == ""
sha = lambda data: hashlib.sha256(data).hexdigest()
tracked = subprocess.check_output(["git", "diff", "--name-only"], cwd=ROOT, text=True).splitlines()
untracked = subprocess.check_output(["git", "ls-files", "--others", "--exclude-standard"], cwd=ROOT, text=True).splitlines()
changes = []
for name in sorted(set(tracked + untracked)):
    path = ROOT / name
    if not path.is_file():
        raise RuntimeError("A28_UNEXPECTED_DELETED_FILE:" + name)
    assert name.startswith(str(P.relative_to(ROOT)) + "/") or name == ".agents/memory/p212-design-boundaries.md"
    before = entry["files"].get(name)
    if before:
        before_sha = before["sha256"]
    elif name in tracked:
        before_sha = sha(subprocess.check_output(["git", "show", "HEAD:" + name], cwd=ROOT))
    else:
        before_sha = None
    changes.append({"file": name, "beforeSHA256": before_sha, "afterSHA256": sha(path.read_bytes()),
                    "bytesAfter": path.stat().st_size, "new": name in untracked})
protected = []
for line in (ROOT / "generated-artifacts/u2-a11-receipts/protected.sha256").read_text().splitlines():
    expected, name = line.split("  ", 1)
    actual = sha((ROOT / name).read_bytes())
    protected.append({"file": name, "beforeSHA256": expected, "afterSHA256": actual, "unchanged": actual == expected})
assert len(protected) == 4270 and all(row["unchanged"] for row in protected)
assert subprocess.check_output(["git", "branch", "--show-current"], cwd=ROOT, text=True).strip() == entry["branch"]
assert subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip() == entry["head"]
assert subprocess.check_output(["git", "rev-parse", "HEAD^{tree}"], cwd=ROOT, text=True).strip() == entry["tree"]
for name in ("inspectionRunA27.node.py", "qualificationRunA28.node.py", "deliveryA28.node.py"):
    ast.parse((P / name).read_text(), filename=name)
build = json.loads((OUT / "build/manifest.json").read_text())
types = json.loads((OUT / "typecheck-result.json").read_text())
assert types["diagnostics"] == 0 and types["strict"] and types["packageLocal"]
for artifact in build["artifacts"].values():
    assert sha(pathlib.Path(artifact["path"]).read_bytes()) == artifact["sha256"]
blockers = [
    "Runtime tracing is source/build verified only; actual multithread execution and adversarial races remain unqualified.",
    "SCM_RIGHTS user-memory payloads are supplemental, not kernel transfer proof. Exact clone3 arguments and full FD lineage reconstruction remain incomplete.",
    "Exec-time interpreter backing, load-bias/PT_LOAD association, immutable library/source-module loading and exact private relocations remain unresolved.",
    "The native row arena/SQLite limits do not prove whole-engine/native/JS maximum-live pre-materialization admission. The existing refusal remains.",
    "Final U3 physical guard catalog T/O and the explicit UPDATE versus operational AFTER projection mechanism remain unbound.",
    "Private trusted native Access/Writer/Recovery, original Core observation, SQLite-handle and resource-owner issuer bindings are absent. JS read snapshots and planner inputs are not credentials.",
    "Fourteen event plans remain typed UNSUPPORTED under the retained schedule-specific blockers. W and A/B-dependent paths remain excluded.",
    "Exact index/generated metadata, all transient buffers and native resource reservations are not fully accounted. No operation is enabled.",
    "The qualification package contains executable narrow checks, retained-driver integrations and explicit unexecuted coverage entries; missing drivers are not implemented tests.",
]
evidence = {
    "changedFiles": changes, "protectedFiles": protected, "protectedUnchanged": len(protected),
    "entryPersistenceFiles": len(entry["files"]),
    "SOURCE_COMPLETE": False, "BUILD_VERIFIED": True, "TEST_VERIFIED": False, "UNIT_CLOSED": False,
    "nativeBuild": build, "strictTypeScript": types, "behavioralTestsExecuted": 0,
    "gates": {"applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
              "capacityStatus": "NOT_RESERVED", "accounting.complete": False, "runtimeClosureComplete": False,
              "U2": "OPEN", "U3": "OPEN", "U4": "OPEN", "R3": "OPEN", "R4": "REFUSED", "R5": "OPEN"},
    "blockers": blockers, "healthTaskCompleted": False, "applicationDatabaseOpened": False,
    "gitMutation": False, "productionTriggersInstalled": False,
}
(OUT / "delivery-evidence.json").write_text(json.dumps(evidence, indent=2) + "\n")
embedded = base64.b64encode(json.dumps(evidence, indent=2).encode()).decode()
code_count = sum(row["file"].startswith(str(P.relative_to(ROOT))) for row in changes)
esc = html.escape
rows = "".join("<tr><td>" + esc(row["file"]) + "</td><td><code>" + (row["beforeSHA256"] or "NEW")
               + "</code></td><td><code>" + row["afterSHA256"] + "</code></td></tr>" for row in changes)
doc = f"""<!doctype html><meta charset="utf-8"><title>A28 source-build delivery</title>
<style>body{{font:16px/1.55 system-ui;max-width:1200px;margin:40px auto;padding:0 24px;color:#17202c}}
h1,h2{{line-height:1.2}}table{{border-collapse:collapse;width:100%;font-size:12px}}td,th{{border:1px solid #ccd3db;padding:8px;text-align:left;overflow-wrap:anywhere}}code{{font-size:11px;word-break:break-all}}.status{{background:#eff3f7;padding:16px}}</style>
<h1>A28 source-build delivery</h1>
<p><a download="A28-delivery-evidence.json" href="data:application/json;base64,{embedded}">Download complete evidence and all before/after hashes</a></p>
<p class="status"><b>Substantial source increment, not source complete.</b><br>
Native builds and scoped strict TypeScript: verified. Behavioral tests: not executed.
U2/U3/U4 and R3/R4/R5: not closed.</p>
<h2>1. Exact changed sources</h2><p>{code_count} persistence files plus one administrative memory correction.
The correction records the Owner's explicit streaming authorization; no application code outside persistence changed.</p>
<h2>2. Runtime observer</h2><p>x86-64 native SEIZE-before-exec supervisor; kernel clone/fork/exec/exit tracking; GET_SYSCALL_INFO;
all-task stops around file-backed mappings; correct leader pidfd and same-table check for nonleader calls;
kernel duplicate, metadata and digest; isolated syscall completion; before/after VMA snapshots;
separate descriptor/VMA identities; ELF/build-ID/PT_LOAD/PT_INTERP and auxv observations.
Exact approved Node bytes are copied to a sealed inherited FD and matching exec calls are normalized to execveat.
Native FD lifecycle records and bounded supplemental SCM_RIGHTS decoding were added.
Uncovered interpreter, lineage and immutable-backing relationships remain unresolved. io_uring is disabled.</p>
<h2>3. U2 and Scratch</h2><p>Same-engine native row stepper with fixed 64 KiB row and 32 KiB cell limits,
262144-byte total wire ceiling, 86 exact projections, native storage/UTF-8/count checks and incremental hashing.
No full-catalog .all() call. A separate generated sealed Worker invokes the new reader through the unchanged A24 copier,
ownership and Guardian path. Explicit U2, fallback, U3-specification and U3-enforced phase types retain all 28 proposals.
This is not proof of whole-engine maximum-live admission; structural materialization still refuses.</p>
<h2>4. U3</h2><p>Connection-specific native state and one-use transitions; no SQL or JavaScript grant issuer.
Bindings include transaction, namespace, event, Invocation, Writer epoch, plan/resource digests and a one-use grant.
Commit/rollback/ambiguity/close expiration and deny-by-default SQL authorization are implemented.
Actual repository read-port loaders check scoped Writer/epochs, Ride, bounded full Journal/head, Permits and Records.
They return planning evidence, not native credentials.
The ordinary-failure compiler derives exact logical images and SQL statement/predicate/binding plans, but is not executable.
Fourteen retained event schedules have explicit pre-write unsupported plans.
Canonical accounting and missing-dimension/conservation checks never authorize release or default missing effects to zero.</p>
<h2>5. Prepared U4 package</h2><p>Prepared Node cases cover runtime/SQLite identity, phase isolation, unsupported plans,
memory refusal, missing accounting and absent native issuer. The runner also prepares current traced-Owner validation
and retained contention/checkpoint/death/source-refusal integrations.
Other required coverage is named with exact missing-driver reasons and remains unexecuted.
The runner reports selected/passed/failed/skipped/unexecuted totals for that run only. It does not count historical receipts.
The comprehensive suite was not run.</p>
<h2>6. Native builds</h2><p>Four A28 C targets plus two A27 helper rebuild commands passed under
-std=c11 -O2 -Wall -Wextra -Werror. The separate Worker bundle is {build["artifacts"]["worker"]["bytes"]} bytes.
No retained A24 copier, Node or SQLite source/binary was modified.
Build artifacts and generated receipts remain ignored.</p>
<h2>7. TypeScript and static checks</h2><p>Package-local TypeScript {esc(types["compiler"])}:
{len(types["sourceFiles"])} scoped entries, strict/noEmit, zero diagnostics, including the generated Worker and A27 driver.
Python AST and JavaScript syntax checks passed. This is not a whole-project typecheck or behavioral qualification.
A protected pre-existing Repository diagnostic encountered through the initial import graph was not edited;
the private host read port is expressed structurally, without turning it into authority.</p>
<h2>8. Exact blockers</h2><ul>{''.join("<li>"+esc(b)+"</li>" for b in blockers)}</ul>
<h2>9. Before/after hashes</h2><p>All 4,270 protected paths match the retained protected manifest.
Branch, HEAD and tree identity remain unchanged. No Git mutation, deployment, application database open
or production trigger installation occurred. Full protected-path before/after hashes are in delivery-evidence.json.</p>
<table><tr><th>File</th><th>Before SHA-256</th><th>After SHA-256</th></tr>{rows}</table>
<h2>10. Remaining engineering</h2><ol>
<li>Complete runtime lineage and immutable/interpreter/source loading relationships, then qualify the actual multithread run.</li>
<li>Prove whole-engine/JS/native maximum-live bounds without changing the retained refusal.</li>
<li>Bind the trusted native host, final guard/projection mechanism, exact resource ownership and supported relational plans.</li>
<li>Implement the missing adversarial qualification drivers and run one integrated acceptance batch only after source completion.</li></ol>
<p><b>SOURCE COMPLETE: no. BUILD VERIFIED: yes, scoped as above. TEST VERIFIED: no. UNIT CLOSED: no.</b></p>
"""
(OUT / "delivery.html").write_text(doc)
print(json.dumps({"persistenceChanged": code_count, "protectedUnchanged": len(protected),
                  "behavioralTestsExecuted": 0, "sourceComplete": False, "delivery": str(OUT / "delivery.html")}))
