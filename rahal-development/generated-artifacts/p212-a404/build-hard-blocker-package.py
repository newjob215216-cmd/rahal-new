"""Read-only source audit and deterministic hard-blocker delivery.
Not a build, implementation completion claim, acceptance run, or gate editor.
All outputs remain in ignored generated-artifacts. No private API is contacted.
"""
import csv
from datetime import datetime, timezone
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "generated-artifacts/p212-a404"
OUT = BASE / "hard-blocker-delivery"
OUT.mkdir(exist_ok=False)
ENV = {"PATH": os.environ["PATH"], "HOME": str(ROOT), "LANG": "C", "LC_ALL": "C",
       "GIT_OPTIONAL_LOCKS": "0", "GIT_PAGER": "cat", "PAGER": "cat", "TERM": "dumb"}
NODE = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
LIB = "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib"
A403 = ROOT / "generated-artifacts/p212-a403/source-delivery-1795314217978238360"
P = "artifacts/rahal/lib/rawEvidence/persistence/"
commands = []

def sha(file):
    s = hashlib.sha256()
    with Path(file).open("rb") as f:
        while block := f.read(1048576):
            s.update(block)
    return s.hexdigest()

def write(name, data):
    file = OUT / name
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(data if isinstance(data, str) else json.dumps(data, indent=2) + "\n")

def run(name, argv, env=ENV):
    start = datetime.now(timezone.utc).isoformat()
    p = subprocess.run(argv, cwd=ROOT, env=env, text=True, stdout=subprocess.PIPE,
                       stderr=subprocess.PIPE, timeout=180)
    commands.append({"name": name, "argv": argv, "startedUTC": start,
        "finishedUTC": datetime.now(timezone.utc).isoformat(), "exitCode": p.returncode,
        "stdout": p.stdout, "stderr": p.stderr})
    assert p.returncode == 0, (name, p.stderr)
    return p.stdout

baseline = json.loads((BASE / "baseline/receipt.json").read_text())
source = json.loads(run("final-source-identity", [str(NODE), "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
    {**ENV, "LD_LIBRARY_PATH": LIB}))
assert source == baseline["source"] and len(source["files"]) == 271
branch = run("branch", ["git", "--no-pager", "branch", "--show-current"]).strip()
head = run("head", ["git", "--no-pager", "rev-parse", "HEAD"]).strip()
parents = run("parent-chain", ["git", "--no-pager", "rev-list", "--parents", "HEAD"])
status = run("working-tree", ["git", "--no-pager", "status", "--porcelain=v1", "--untracked-files=all"])
assert head == baseline["head"] and branch == baseline["branch"] and status == baseline["status"] == ""
diff = run("a404-diff", ["git", "--no-pager", "diff", "--binary", "--full-index"])
assert not diff
preserved = {}
for kind in ["protected", "health", "historical", "a403"]:
    rows = json.loads((BASE / ("baseline/" + kind + "-preservation.json")).read_text())
    for row in rows:
        assert sha(ROOT / row["path"]) == row["expected"], row["path"]
    preserved[kind] = {"files": len(rows), "matching": len(rows)}
write("final-identity.json", {"branch": branch, "head": head, "parentChain": parents, "source": source,
    "workingTree": status, "applicationSourceChanged": False, "preservation": preserved})
write("current-A404.diff", diff)
write("current-changed-files.json", [])
write("retained-A403-cumulative.diff", (A403 / "full-unified.diff").read_text())
write("source-manifest.json", source)

evidence = [
    ("External reservation authority", "UNAVAILABLE", P+"inspectionGuardianA27.node.c",
     "static R40Provider provider40;",
     "No provider verifier, trust provenance, client or authenticated reserve/release is established in retained evidence.",
     "Provider must supply an approved authenticated contract, workspace/volume binding, trust anchor, actual lease and release mechanism."),
    ("Guest metadata authority", "UNAVAILABLE", P+"inspectionGuardianA27.node.c",
     "static const R403LocalAuthority metadata_authority403={0};",
     "Native reserve/verify callbacks are absent. File extents do not reserve metadata/inodes/entries.",
     "An authoritative native pre-reserved metadata pool/allocator contract with exact filesystem and lifetime semantics is required."),
    ("Pre-lease Source-control authority", "UNAVAILABLE", P+"inspectionLeaseA27.node.c",
     "static int (*prelease_verifier403)(const A27Message *,const A27Message *);",
     "A generic transport ACK cannot authorize the retained Source acquisition path.",
     "Implement the native authenticated Source-control mechanism against the approved local authority; no Owner boolean or fake signer."),
    ("Whole-profile resource proof", "OPEN", P+"sourcePolicyA40.node.h",
     ".inventoryComplete=0,.fixedEvidence=0",
     "25 terms / 8 phases; all 200 rows remain non-finite. 839 original / 855 live sites are not semantically completed.",
     "Source work remains: finite admitted allocation graph, allocator/kernel overhead, native preallocation and conservative overlap proof."),
    ("Useful production actor admission", "OPEN", P+"inspectionGuardianA27.node.c",
     "A403_ACTOR_SOURCE_ENVELOPE_UNPROVED",
     "The production entry refuses the incomplete source envelope. This is not useful workflow acceptance.",
     "Real Owner/Guardian/Worker/Tracer/Broker/Inspector lifecycle must be implemented and admitted only with genuine prerequisites."),
]
source_evidence = []
for title, state, file, needle, observation, required in evidence:
    lines = (ROOT / file).read_text().splitlines()
    line = next(i+1 for i, text in enumerate(lines) if needle in text)
    source_evidence.append({"item": title, "status": state, "path": file, "line": line,
        "sha256": source["files"][file], "exactSource": lines[line-1],
        "observation": observation, "required": required})
write("source-authority-evidence.json", source_evidence)

retained = [
    "generated-artifacts/p212-a40/final-source-checkpoint/provider-interface-evidence.json",
    "generated-artifacts/p212-a40/final-source-checkpoint/retained-cow-observation.json",
    "generated-artifacts/p212-a40/final-source-checkpoint/runtime-route-matrix.json",
    "generated-artifacts/p212-a38/final/report.json",
    "generated-artifacts/p212-a38/final/report.md",
    "generated-artifacts/p212-a38/final/requirements-to-evidence.json",
    "generated-artifacts/p212-a38/raw/kernel.stdout",
    "generated-artifacts/p212-a38/raw/mountinfo.stdout",
]
for file in retained:
    write("retained/" + file, (ROOT / file).read_text())
write("retained-evidence-binding.json", [{"path": p, "sha256": sha(ROOT/p),
    "status": "UNKNOWN", "observation": "Retained observation; not a new permission, kernel or acceptance probe."}
    for p in retained])
write("runtime-boundary.json", {
    "mapping": {"status": "UNKNOWN", "retainedFileDevice": "0:122", "retainedVMADevice": "0:114",
        "retainedBackingOpenErrno": "EPERM", "exactBackingIdentityProven": False,
        "inferenceProhibited": "No device normalization, inode/path/hash substitution or old-kernel diagnosis.",
        "reprobed": False},
    "memoryCOW": {"status": "UNKNOWN", "retainedEvent": "a40-node-self-mm-prepare",
        "retainedActor": 5653, "retainedUffdResult": -1, "retainedErrno": 1,
        "retainedSelfTarget": True, "permissionContextChangedByAgent": False, "reprobed": False},
    "cgroup": {"status": "UNKNOWN",
        "reason": "A cgroup ceiling is not predictive preallocation, metadata reservation or provider authority. No new subtree was created or changed."},
    "outerProvider": {"status": "UNAVAILABLE", "authenticatedReservationPresent": False,
        "authenticatedReleasePresent": False, "apiNonexistenceProven": False},
    "agentTicketSubmission": {"status": "UNAVAILABLE",
        "reason": "Current contacting-support capability is self-service only; no alternate tool or integration was used to bypass it."}})

alternatives = [
    ("Guest fallocate/statx/R39 ledger", "OPEN",
     "Necessary guest extent/accounting mechanisms; cannot authenticate external backing capacity, metadata reservation, disk COW or release."),
    ("cgroup ceilings", "OPEN",
     "Defense-in-depth, not exact preallocation or remote/local reservation. No source-derived whole-engine maximum was invented."),
    ("No-COW static exit candidate", "OPEN",
     "Not the approved useful Node/SQLite Owner/Inspector workflow. A globally denied workflow cannot close U2."),
    ("Module registerHooks/native source hashes", "OPEN",
     "Source provenance is not immutable preload, full DSO backing, Worker inheritance, OFD lineage or whole actor closure."),
    ("PAGEMAP_SCAN / unchanged UFFD retry", "OPEN",
     "PAGEMAP_SCAN alone is not COW proof; same-context UFFD retries are prohibited. No retry or policy change was performed."),
    ("Replit-local nested full-system guest", "UNKNOWN",
     "Retained preflight had no KVM/QEMU closure; do not claim universal impossibility. A guest would still not establish outer provider reservation/reclamation."),
    ("Public VFS / same-engine custom VFS / bounded Guardian file layer", "OPEN",
     "These remain permitted source design choices, not completed implementations. None independently creates the missing local/provider authority. No second engine/connection was introduced."),
    ("Signed local test receipt / local allocation as remote proof", "OPEN",
     "Prohibited substitute, not an implemented alternative. No receipt, signer, endpoint or successful reservation was fabricated."),
]
write("supported-alternatives-review.json", [
    {"alternative": a, "status": s, "disposition": d} for a,s,d in alternatives])

owner = ROOT / "attached_assets/RAHAL_P2.12_A40.4_MASTER_END_TO_END_CLOSURE_DIRECTIVE_1795315298676.md"
requirements = []
unit, section = None, None
section_sources = {
    "4.1": ["inspectionGuardianA27.node.c", "inspectionLeaseA27.node.c", "runtimeTraceA28.node.c"],
    "4.2": ["runtimeActorA40.node.c", "moduleBoundaryA40.node.mjs"],
    "4.3": ["runtimeActorA40.node.c", "restrictedProfileA402.node.h"],
    "4.4": ["sourcePolicyA40.node.h", "resourceEnvelopeA40.node.h"],
    "4.5": ["providerReservationA40.node.h", "storageSitesA403.node.h", "localStorageA40.node.h"],
    "4.6": ["bootstrapJournalA403.node.h", "inspectionGuardianA27.node.c", "inspectionLeaseA27.node.c"],
    "4.7": ["scratchRegistryA30.node.h"],
    "4.8": [],
}
for number, line in enumerate(owner.read_text().splitlines(), 1):
    if re.match(r"## 4\.", line): unit = "U2"
    elif re.match(r"## 5\.", line): unit = "U3"
    elif re.match(r"## 6\.", line): unit = "U4"
    elif re.match(r"## [789]\.", line): unit = None
    if not unit or not line.strip() or line == "---": continue
    heading = re.match(r"### ([456]\.\d+)", line)
    if heading: section = heading.group(1)
    refs = [P+p for p in section_sources.get(section, [])]
    assert all(p in source["files"] for p in refs)
    requirements.append({"id": "A404-L"+str(number), "unit": unit, "section": section,
        "requirement": line, "status": "OPEN" if unit=="U2" else "NOT ACTIVATED",
        "sourceReferences": [{"path": p, "sha256": source["files"][p]} for p in refs],
        "evidence": "source-authority-evidence.json; retained-evidence-binding.json; retained A403 archive",
        "finalAcceptanceExecuted": False,
        "limitation": "References identify the current boundary, not proof that this condition is implemented or accepted."})
write("requirement-source-evidence-crosswalk.json", requirements)
gates = {"U1": "UNIT CLOSED", "U2": "OPEN", "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
    "P2.12": "OPEN", "applicationAdmission": "CLOSED", "nativeMaterialization": "REFUSED",
    "capacityStatus": "NOT_RESERVED", "accounting.complete": False}
write("unit-status.json", gates)
write("acceptance-execution.json", [
    {"unit": u, "status": "OPEN" if u=="U2" else "NOT ACTIVATED", "executed": False,
     "reason": "Source/runtime/resource prerequisites incomplete." if u=="U2" else "Predecessor not UNIT CLOSED.",
     "acceptanceReceiptCreated": False} for u in ["U2","U3","U4"]])

write("support-request.md", f"""# Platform capability request — not submitted

Submission capability: UNAVAILABLE to this Agent. This document is ready for the Owner's
authenticated support form at https://replit.com/support (official docs:
https://docs.replit.com/help/overview and
https://docs.replit.com/legal-and-security-info/support-policy).
This is a capability/contract request, not a claim of a platform incident or outage.

## Observed context
- Workspace root: /home/runner/workspace.
- Source: {source['sha256']}; branch: {branch}; HEAD: {head}.
- Application writes, deployment, production startup and migrations are not authorized.
- Existing production source has no native metadata reserve/verify callbacks, no external provider
  verifier/client/trust configuration, and no authenticated pre-lease Source-control capability.
- Official storage-contract documentation lookup established no relevant supported endpoint.
  That does NOT prove a private API does not exist.
- Retained owned-process UFFD observation: actor 5653, result -1, errno 1 (EPERM);
  no same-context retry. Retained map_files backing open: EPERM.
- Retained exact-backing discrepancy: file device 0:122 versus VMA device 0:114 with the
  same inode. Neither equal pathname/hash nor a device-ID translation is being accepted as proof.
- Retained kernel description: Replit-Linux 6.18.64. This is historical evidence, not a fresh
  statement that all runtime/permission properties are unchanged.

## Required authoritative answers or supported facilities
1. Is there a supported authenticated per-workspace/volume reservation/query/renew/release
   contract for the actual remote block-backed workspace filesystem? Supply the official
   protocol/schema, authoritative workspace-to-volume binding, version and authentication flow.
   Do not send private credentials in chat; use the platform's approved provisioning mechanism.
2. How are bytes, filesystem metadata, inodes, directory entries, journal overlap, remote
   disk COW/snapshots/replication and retained/crash resources actually reserved before effects?
   Specify quota readback, denial semantics, lifetime and amplification guarantees.
3. Specify canonical signed receipt encoding, trusted public-key provenance/rotation,
   workspace/volume/reservation/lease/generation binding, freshness, replay prevention,
   renewal/idempotency, uncertain outcomes, exact release evidence and physical reclaim semantics.
4. What supported guest-side metadata/extent/inode/directory-entry reservation authority or
   preallocated pool can a private Guardian use? POSIX fallocate alone does not provide this contract.
5. What real native pre-lease Source-control authority is supported, so acquiring the retained
   Source lock/marker cannot cause unreserved effects?
6. Provide an authoritative exact backing-object relationship for pinned FD/statx/mount identity
   versus loaded VMAs, or a supported owned-process exact backing-handle mechanism.
   Do not equate equal inode/path/hash with exact backing identity.
7. Is there a supported Replit-local, Owner-authorized qualification context that supplies the
   required COW observation primitives without privilege escalation or security-policy bypass?
   Identify actual features and permissions; PAGEMAP_SCAN alone is not sufficient.
8. If a facility is unavailable, state that limitation authoritatively. Do not substitute
   a local receipt or claim that local allocation reserves the external block provider.

No ticket has been submitted; no endpoint, key, signature, reservation or release was fabricated.
No host-policy or security change is requested for the Agent to perform.
""")

write("hard-blocker-report.md", f"""# A40.4 hard-blocker report

## Outcome
U2: OPEN. U3/U4: NOT ACTIVATED. P2.12: OPEN.
There is no new SOURCE COMPLETE, FINAL ACCEPTANCE VERIFIED or UNIT CLOSED claim.
This is the directive's external-authority hard-blocker delivery, not another successful
source checkpoint. No new application/source implementation was performed in A40.4.
The remaining R3/R5/runtime source work is still OPEN; it has not been represented as finished,
semantically reviewed, or exclusively an infrastructure problem.

## Live reconciliation
Source: {source['sha256']} (271 files; exact reviewed A40.3 source).
Branch: {branch}. Current HEAD: {head}.
HEAD is a preserved descendant of f4c0a4e1398bc2d6eeda6feb9790aca4d3b4993e.
Working tree and index are clean; no source delta or untracked application file was introduced.
Protected: {preserved['protected']['matching']}; Health: {preserved['health']['matching']};
historical: {preserved['historical']['matching']}; A403 retained files: {preserved['a403']['matching']}.
Every corresponding retained hash matched.

## Why end-to-end closure cannot be produced under the supplied authority
1. The native local metadata allocator is not configured; the private reserve/verify callbacks
   are zero. The Source-control verifier is also unbound.
2. No supported authenticated external provider contract, trusted verifier/key provenance,
   real client, volume/lease binding or actual reservation/release receipt has been established.
   This is not a claim that no provider API exists.
3. The exact loaded backing identity is unresolved. The retained device discrepancy and denied
   backing open cannot be normalized away. The retained UFFD EPERM cannot be retried under the
   unchanged authorization context or replaced by PAGEMAP_SCAN as COW proof.

These prerequisites are necessary for the explicitly required positive journal/Scratch/Owner/
Inspector workflow, all ten storage categories and both authority domains. More local bookkeeping
or a fabricated authority adapter cannot satisfy them. A local VM or a custom SQLite VFS would not
create authenticated outer-provider capacity. A blanket denial/static exit is not useful U2 acceptance.

## Source conditions that ALSO remain unfinished
- All 200 R3 term/phase rows remain non-finite; all 839 original / 855 live site semantic and
  native-enforcement reviews remain incomplete. The source still has inventoryComplete=0 and
  fixedEvidence=0; no flag was changed.
- All ten R5 categories remain OPEN. The actual Worker/OTHER producers, general SQLite VFS,
  metadata/provider-backed positive provisioning, all-reference cleanup and release are incomplete.
- Full controlled Owner/Guardian/Worker/Tracer/Broker lifecycle, inherited OFD lineage,
  immutable preload/DSO graph and useful actor admission remain incomplete.
- No acceptance/closure claim has been made for the retained catalog matrices.

## Supported alternatives and platform route
See supported-alternatives-review.json for the independent proof domains and limitations of
fallocate, R39, cgroups, restricted actors, module hooks, COW observers, VFS choices and a local guest.
No new probe, package install, VM launch, policy/configuration change or prohibited fallback occurred.
The official support lookup identifies https://replit.com/support. Agent ticket submission is
UNAVAILABLE in the current capability; support-request.md is complete and NOT submitted.
The exact external action is to obtain the authoritative supported storage/local-metadata contract
and a permitted exact-mapping/COW qualification capability, not to waive accepted requirements.

## Checks and boundaries
This execution performed source/receipt/manifest/preservation reconciliation and a source-based
authority inspection. It did not repeat unchanged A403 builds, native tests or kernel probes.
No mandatory final acceptance was run: U2 source and runtime prerequisites are not complete.
U3/U4 acceptance was not run because their predecessors are not UNIT CLOSED.
No commit, push, history operation, reset, Main promotion, deployment, migration, API/workflow
restart, dependency/configuration/secret/environment change, live database/R2 access or write-path
activation occurred. Only ignored generated evidence files were created.

## Evidence
Complete unchanged current source, byte/hash manifest, clean A404 diff, retained cumulative A403
source diff, source/authority anchors, full requirement-line crosswalk, current and retained
preservation inventories, prior archive hashes, platform lookup results, support request, actual
programmatic command stdout/stderr/status/timestamps, and exact A403 archive are included.
The chat retains the earlier exploratory read commands; their missing wall-clock execution timestamps
are not invented here. Retained receipts are preserved byte-for-byte, including A402 EEXIST and
the failed A403 attempts. They are not relabelled as successful acceptance.
""")

packages = []
for directory in sorted((ROOT / "generated-artifacts").glob("p212-*")):
    if directory == BASE or not directory.is_dir(): continue
    for path in sorted(directory.rglob("*.zip")):
        packages.append({"path": str(path.relative_to(ROOT)), "bytes": path.stat().st_size, "sha256": sha(path)})
write("prior-package-hashes.json", packages)
for name in ["r3-25-by-8.csv", "r5-ten-category-production-call-map.csv", "runtime-mapping-matrix.csv",
             "retained-a40-catalog-object-matrix.csv", "retained-a40-catalog-foreign-key-matrix.csv",
             "original-839-dispositions.json", "coverage.json"]:
    file = A403 / name
    write("retained-A403/" + name, file.read_text())
write("commands.json", commands)
payload = {}
def add(archive_name, path):
    assert archive_name not in payload
    payload[archive_name] = Path(path)
for file, expected in source["files"].items():
    assert sha(ROOT/file) == expected
    add("current-source/" + file, ROOT/file)
for file in OUT.rglob("*"):
    if file.is_file(): add("report/" + str(file.relative_to(OUT)), file)
for file in (BASE/"baseline").rglob("*"):
    if file.is_file(): add("baseline/" + str(file.relative_to(BASE/"baseline")), file)
add("historical/A403-complete-source-and-evidence.zip", A403/"A403-complete-source-and-evidence.zip")
add("owner-directive/A404.md", owner)
add("owner-directive/cover.txt", ROOT/"attached_assets/Pasted-I-am-issuing-one-consolidated-Owner-directive-for-the-c_1795315290595.txt")
add("packaging/build-hard-blocker-package.py", Path(__file__))
manifest = {name: {"sha256": sha(file), "bytes": file.stat().st_size} for name,file in sorted(payload.items())}
manifest_bytes = (json.dumps(manifest, indent=2, sort_keys=True) + "\n").encode()
def build(destination):
    with zipfile.ZipFile(destination, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for name in sorted([*payload, "payload-manifest.json"]):
            entry = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, manifest_bytes if name=="payload-manifest.json" else payload[name].read_bytes(),
                       compresslevel=6)
archive = OUT/"A404-hard-blocker-source-and-evidence.zip"
build(archive)
second = io.BytesIO()
build(second)
assert hashlib.sha256(second.getvalue()).hexdigest() == sha(archive)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None and len(z.namelist()) == len(set(z.namelist()))
    for name, entry in manifest.items():
        data = z.read(name)
        assert hashlib.sha256(data).hexdigest() == entry["sha256"] and len(data) == entry["bytes"]
independent = run("archive-sha256sum", ["sha256sum", str(archive)]).split()[0]
assert independent == sha(archive)
run("archive-unzip-integrity", ["unzip", "-tqq", str(archive)])
write("packaging-verification.json", {"archive": str(archive.relative_to(ROOT)),
    "sha256": sha(archive), "sha256sum": independent, "bytes": archive.stat().st_size,
    "payloadsVerified": len(manifest), "deterministicRebuildMatched": True,
    "crcVerified": True, "unzipIntegrityExitCode": 0, "sourceSHA256": source["sha256"],
    "applicationSourceChanged": False, "acceptanceExecuted": False, "units": gates,
    "postArchiveCommands": commands[-2:]})
print(json.dumps({"archive": str(archive.relative_to(ROOT)), "sha256": sha(archive),
    "bytes": archive.stat().st_size, "sourceSHA256": source["sha256"], "units": gates,
    "sourceChanges": 0, "payloadsVerified": len(manifest), "deterministic": True}, indent=2))
