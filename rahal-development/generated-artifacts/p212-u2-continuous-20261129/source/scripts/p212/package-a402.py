"""Append-only A40.2 checkpoint. Complete canonical source + changed files +
diff + populated matrices + final receipts; no Git mutation or service action."""
import csv
import hashlib
import io
import json
import os
import pathlib
import subprocess
import zipfile
ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = ROOT / "generated-artifacts/p212-a402"
QUALIFICATION = BASE / "qualification-complete"
OUT = BASE / "final-source-delivery"
OUT.mkdir(parents=True, exist_ok=False)
ENV = {"PATH": os.environ["PATH"], "HOME": "/tmp", "GIT_OPTIONAL_LOCKS": "0"}
def sha(p):
    return hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
def write(name, value):
    (OUT/name).write_text(json.dumps(value, indent=2)+"\n")
def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, env=ENV, text=True)
def table(name, rows):
    with (OUT/name).open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
baseline = json.loads((BASE/"baseline/receipt.json").read_text())
receipt = json.loads((QUALIFICATION/"receipt.json").read_text())
source = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
    "import{sourceIdentity}from'./scripts/p212/source-identity.mjs';console.log(JSON.stringify(sourceIdentity()))"],
    cwd=ROOT, env=ENV, text=True))
assert receipt["allCommandsSucceeded"] and receipt["sourceStable"]
postcheck_delta = sorted(p for p in set(source["files"])|set(receipt["source"]["files"])
    if source["files"].get(p)!=receipt["source"]["files"].get(p))
# A packaging-only correction cannot invalidate unchanged native/TS checks.
# Preserve the original qualification root and disclose the exact delta;
# never relabel the original build as having tested a different whole tree.
assert postcheck_delta in ([], ["scripts/p212/package-a402.py"]), postcheck_delta
assert git("rev-parse", "HEAD").strip() == baseline["head"]
assert git("branch", "--show-current").strip() == baseline["branch"]
assert not git("diff", "--cached", "--name-status")
preservation = {}
for kind in ["protected", "health", "historical"]:
    rows = json.loads((BASE/("baseline/"+kind+"-preservation.json")).read_text())
    for row in rows:
        assert sha(ROOT/row["path"]) == row["expected"], (kind,row["path"])
    preservation[kind] = {"count": len(rows), "allExact": True}
    write(kind+"-preservation.json", rows)
write("preservation.json", preservation)
write("source-manifest.json", source)
changed = []
for line in git("diff", "--name-status", "--no-renames").splitlines():
    status, file = line.split("\t");changed.append({"status": status, "path": file})
for file in git("ls-files", "--others", "--exclude-standard").splitlines():
    changed.append({"status": "A", "path": file})
assert all(r["path"].startswith(("artifacts/rahal/lib/rawEvidence/persistence/", "scripts/p212/")) for r in changed)
write("changed-files.json", changed)
diff = git("diff", "--full-index", "--binary", "--no-ext-diff")
for row in changed:
    if row["status"] == "A":
        p = subprocess.run(["git", "diff", "--no-index", "--full-index", "--binary", "--", "/dev/null", row["path"]],
            cwd=ROOT, env=ENV, text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        assert p.returncode == 1 and not p.stderr
        diff += p.stdout
(OUT/"full-unified.diff").write_text(diff)
(OUT/"tracked-diff-stat.txt").write_text(git("diff", "--stat"))
(OUT/"exact-name-status.txt").write_text("".join(r["status"]+"\t"+r["path"]+"\n" for r in changed))
inventory = json.loads((QUALIFICATION/"inventory/inventory.json").read_text())
assert inventory["sourceSHA256"] == receipt["source"]["sha256"] and not inventory["inventoryComplete"]
write("allocation-inventory.json", {**inventory,"finalDeliverySourceSHA256":source["sha256"],
    "postQualificationDelta":postcheck_delta,"runtimeSourceBindingsUnchanged":True})
terms = [json.loads(l) for l in (QUALIFICATION/"native-regression.log").read_text().splitlines()
    if l.startswith('{"event":"a402-term-binding"')]
assert len(terms) == 25
phases = ["bootstrap", "load", "copy", "inspect", "transfer", "compare", "recover", "terminate"]
r3 = []
for t in terms:
    assert source["files"][t["source"]] == t["sourceSHA256"]
    for phase in phases:
        known_payload = {"CatalogArena":262144,"ExternalBuffers":262144,
            "GuardianLedger39":t["payloadHint"],"GuardianJournal39":t["payloadHint"]}.get(t["term"],"UNKNOWN")
        r3.append({"term": t["term"], "phase": phase, "source": t["source"],
            "sourceSHA256": t["sourceSHA256"], "payloadHintNotWholeBound": t["payloadHint"] or "UNKNOWN",
            "maximumPayloadBytes": known_payload, "maximumMetadataBytes": "UNKNOWN", "maximumInstances": "UNKNOWN",
            "actorMultiplicity": "UNKNOWN", "maximumRetainers": "UNKNOWN", "firstLive": "UNPROVED",
            "lastLive": "UNPROVED", "releaseAuthority": "UNPROVED", "evidenceBits": t["evidenceBits"],
            "nativeIssuer": "R39 ONLY", "enforcement": "SOURCE_ENVELOPE_REFUSES", "finite": False,
            "wholeEngineMaximum": "UNKNOWN", "sourceIdentity": source["sha256"]})
table("r3-allocation-and-phase-matrix.csv", r3)
extra = [
    ("NativeSourceArena","runtimeActorA40.node.c","source_bytes40",1048576,"fixed BSS byte array"),
    ("NativeSourcePins","runtimeActorA40.node.c","source_pins40",None,"256 native pin records; compiled symbol size"),
    ("NativeRootCapability","runtimeActorA40.node.c","root402",None,"one native root; compiled symbol size"),
    ("NamespaceCommitImage","namespaceJournalA402.node.h","r402_namespace_commit",None,"one complete ledger/object image on native stack"),
    ("NamespaceRecoveryImages","namespaceJournalA402.node.h","r402_namespace_recover",None,"two retained images plus output; stack/overlap unproved"),
    ("NativeOperationMetadata","namespaceOperationA402.node.h","R402Operation",80,"C static assertion fixes wire record, not TLS actor multiplicity"),
    ("CopyOperationTLS","inspectionLeaseA27.node.c","created_operation402",80,"one TLS record per unproved actor/thread"),
    ("ObserverAdapter","runtimeTraceA28.node.c","drain_streams40",2,"fixed C/R command buffer; total lifetime/stream allocations unproved"),
    ("BootstrapPins","runtimeBootstrapA40.node.h","r40_child_table",None,"five retained sources, temporary duplicated FDs and parent receipt"),
]
symbols={}
for line in (QUALIFICATION/"native-symbol-layout.log").read_text().splitlines():
    fields=line.split()
    if len(fields)>=8 and fields[3]=="OBJECT" and fields[7] in ("source_bytes40","source_pins40","root402"):
        symbols[fields[7]]=int(fields[2],16 if fields[2].startswith("0x") else 10)
additional=[]
for name,file,function,payload,derivation in extra:
    p="artifacts/rahal/lib/rawEvidence/persistence/"+file
    for phase in phases:
        additional.append({"term":name,"phase":phase,"source":p,"sourceSHA256":source["files"][p],
            "function":function,"knownPayloadOnly":symbols.get(function,payload) if symbols.get(function,payload) is not None else "UNKNOWN",
            "derivation":derivation,"metadataBytes":"UNKNOWN","maximumInstances":"UNKNOWN",
            "actorMultiplicity":"UNKNOWN","firstLive":"UNPROVED","lastLive":"UNPROVED",
            "releaseAuthority":"UNPROVED","baselineOrCharged":"FIXED_BASELINE_NOT_RESERVED",
            "wholeEngineMaximum":"UNKNOWN","sourceIdentity":source["sha256"]})
table("r3-additional-discovered-sites.csv",additional)
table("allocation-sites.csv", [{k:s.get(k) for k in
    ["site","file","sha256","line","function","creator","allocator","candidateTerm","term","reviewed","reason"]}
    for s in inventory["sites"]])
categories = ["MAIN", "WAL", "SHM", "ROLLBACK", "TEMPORARY", "SCRATCH", "REGISTRY",
    "CLEANUP_JOURNAL", "RECOVERY", "EVIDENCE"]
# Category order is taken from the canonical native enum, not this display
# list; assert it below so a future enum edit cannot silently mislabel data.
policy = (ROOT/"artifacts/rahal/lib/rawEvidence/persistence/scratchReservationA39.node.h").read_text()
import re
enum = re.search(r"enum\s*\{([^}]*R39_MAIN[^}]*)\}", policy)
assert enum, "NATIVE_CATEGORY_ENUM_MISSING"
native_categories = re.findall(r"R39_([A-Z_]+)", enum.group(1))
assert len(native_categories) == 10, native_categories
r5 = []
for index, category in enumerate(native_categories):
    r5.append({"category": category, "nativeIndex": index, "sourceToken": hex(0x4134300000000000+index+1),
        "maximumDataBytes": 4194304 if category=="SHM" else "PINNED_SOURCE_SIZE_REQUIRED" if category in ("MAIN","WAL") else "UNKNOWN",
        "metadataBytes": "UNKNOWN", "inodes": "UNKNOWN", "directoryEntries": "UNKNOWN",
        "maximumObjects": 1 if category in ("MAIN","WAL","SHM") else "UNKNOWN",
        "providerCOWMultiplier": "UNKNOWN", "providerSnapshots": "UNKNOWN", "providerReplication": "UNKNOWN",
        "nativeCreatePath": "A402_NATIVE_CREATE -> engine_native_create402 -> r40_local_create",
        "actualOwnerCallsites": "REGISTERED_COPIER_ONLY" if category in ("MAIN","WAL","SHM") else "NOT_ADMITTED",
        "journal": "PREPROVISIONED_PAIR_REQUIRED; NO AUTHORITY SUPPLIED",
        "localMetadataReservation": "UNKNOWN", "outerProviderReservation": "UNKNOWN",
        "cleanup": "NATIVE_RELEASE_CALLED; UNKNOWN_REFERENCES_QUARANTINE",
        "recovery": "NAMESPACE_REPLAY_HELPER_ONLY; PRODUCTION_HANDOFF_OPEN",
        "releaseAuthority": "ALL_REFERENCES + LOCAL_EXTENT + AUTHENTICATED_PROVIDER_RELEASE UNPROVED",
        "result": "OPEN; MATERIALIZATION REFUSED", "sourceIdentity": source["sha256"]})
table("r5-ten-category-matrix.csv", r5)
mapping = [
    ("Actual root launch", "Runner now requires clean: input; old unqualified entry refused; native C/R observer adapter", "PARTIAL"),
    ("FD whitelist", "stdin /dev/null, distinct bounded pipes, sealed ELF, Unix seqpacket; parent verifies exact 96-byte credentials receipt", "TARGETED REGRESSION ONLY"),
    ("Owner/Broker/Worker", "Unobservable fork/clone refused before syscall; Owner pre-fork refusal; no admitted worker; lifecycle migration not qualified", "OPEN"),
    ("Executable fd80", "Removed sealed Node fd80 injection and path-exec normalization; unapproved exec refused before kernel", "SOURCE INTEGRATED"),
    ("Interpreter and DSOs", "Dynamic/writable ELF refused before initial exec in restricted profile; complete dynamic loader graph not admitted", "OPEN"),
    ("Kernel mapping", "PROCMAP_QUERY joins inode/device candidates; mount/OFD link absent; disagreement never waived", "OPEN"),
    ("COW", "No repeated UFFD probe; private writable mappings, fork/clone, remap and write-enabling protection refused", "RESTRICTED; NOT OBSERVED"),
    ("Root capability", "Native owned root FD and unforgeable External; numeric FD reuse and forged root regression rejected", "TARGETED REGRESSION ONLY"),
    ("Manifest and hooks", "Public hooks remain source-byte layer; caller manifest/native-image authority and tamper resistance unproved", "OPEN"),
]
table("runtime-mapping-matrix.csv", [{"item":a,"evidence":b,"result":c,"sourceIdentity":source["sha256"]} for a,b,c in mapping])
prior = ROOT/"generated-artifacts/p212-a40/final-source-checkpoint"
catalog = list(prior.glob("*catalog*"))
for p in catalog:
    if p.is_file() and p.suffix in (".csv",".json"):
        (OUT/("retained-a40-"+p.name)).write_bytes(p.read_bytes())
write("catalog-retention-binding.json", {"source": "A40 archive", "notRerun": True,
    "reason": "Catalog implementation unchanged; full acceptance remains deferred",
    "files": {str(p.relative_to(ROOT)):sha(p) for p in catalog if p.is_file()},
    "catalogSourceHashes": {p:h for p,h in source["files"].items() if "catalog" in p.lower()}})
request = """# Platform engineering contract request — prepared, NOT submitted

This workspace has no ticket-submission capability. No support ticket has been
filed and no platform engineer response is implied. Documentation search found
no relevant public signed guest-filesystem reserve/release contract; absence
from search does not prove that such an interface does not exist.

Please supply the supported Replit platform contract, if available, for:
1. Guest volume/namespace and tenant identity; authenticated reserve, query,
renew, recover and release operations; documented endpoint/SDK and version.
2. Per-reservation native object identity, epoch, nonce, generation, exact byte,
inode, directory-entry and filesystem journal metadata quantities.
3. Physical backing coverage: thin allocation, remote COW, disk forks/snapshots,
replication, failure recovery and retained/quarantined allocations.
4. Issuer identity, approved trust root/key rotation, receipt schema/signature,
expiry/revocation and request/response freshness; never a locally minted key.
5. Idempotency, partial failures, durable sequencing, read-only reconciliation,
capacity retention after actor loss and authenticated final release receipts.
6. Delegated memory/cgroup hierarchy, kernel accounting, immutable image/VMA
and all-task reference evidence available to a customer-owned supervisor.

No endpoint or credentials were guessed, no private service was contacted, and
no vendor was substituted. Required state remains OUTER_PROVIDER_RESERVATION =
UNKNOWN, capacityStatus = NOT_RESERVED and applicationAdmission = CLOSED.
"""
(OUT/"platform-contract-request.md").write_text(request)
write("gates.json", receipt["gates"])
write("source-build-binding.json", {"sourceSHA256":source["sha256"],"receipt":str((QUALIFICATION/"receipt.json").relative_to(ROOT)),
    "receiptSHA256":sha(QUALIFICATION/"receipt.json"),
    "qualificationSourceSHA256":receipt["source"]["sha256"],"postQualificationDelta":postcheck_delta,
    "runtimeAndNativeInputsUnchanged":True,"allProductsSourceBound":True,
    "mandatoryAcceptance":"NOT_RUN_SOURCE_INCOMPLETE","fullA402Completion":False})
write("remaining-blockers.json", [
    "No supported authenticated provider reserve/release contract, verifier key or receipts supplied.",
    "Whole-engine finite R3 policy, exhaustive allocator/actor interception, bootstrap fixed baseline and metadata remain unproved.",
    "Only two allocation sites reviewed; other scanner sites and implicit/library/kernel allocation surfaces remain unreviewed.",
    "Canonical root conversion integrated, but complete Owner/Broker/Guardian/Worker lifecycle and cold handoff remain unqualified.",
    "Dynamic Node/loader/interpreter/DSO identity and private relocations unproved; restricted profile therefore refuses those images.",
    "Native root pin closes FD reuse only; immutable manifest/preload/native-image authority and tamper resistance remain unproved.",
    "Ten-category API dispatch exists, but actual callsites beyond retained copier, inode/metadata/journal provisioning and recovery wiring remain incomplete.",
    "All-reference cleanup and authenticated provider release absent; charges remain HELD/QUARANTINED."
])
report = f"""# A40.2 source checkpoint — implementation advanced; NOT full A40.2 completion

- Baseline: exact A40 source e70ccfbfec131eea0fab8d8020ec5b5468fe5e7b2f88e84c3d173688652cfffc.
- Branch/HEAD preserved: {baseline['branch']} / {baseline['head']}.
- Final source: {source['sha256']} ({len(source['files'])} files).
- Qualification source: {receipt['source']['sha256']}. Post-check delta: {postcheck_delta}.
  Only the packaging script changed; all runtime/native/TS/test inputs remained exact. No build was relabeled.
- Changed source files: {len(changed)}. Full contents and unified diff included.
- All {len(receipt['commands'])} affected-source checks succeeded. No unchanged A39/A40 batch or UFFD retry.
- {len(inventory['sites'])} discovered allocation callsites; {sum(s['reviewed'] for s in inventory['sites'])} fixed-reviewed matches.
- 25 actual compiler-bound production term hashes, 200 term/phase rows; no fabricated finite bound.
- Local journal has before-create intent, identity/range/sync transitions, quarantine-only torn recovery,
  retained-charge local release, and explicit refusal of unauthenticated provider/final release.
- Production Owner create RPC now asks Guardian for an already reserved/materialized FD; the native category,
  source token, epoch, reservation and generation accompany allocation/copy operations. Old preflight remains refused.
- Complete local metadata/inode authority, journal provisioning, root creation migration and the remaining seven
  production category paths are NOT complete. No new production materialization was admitted.
- Native root-capability and actual hook-read regression used only isolated fixture files. It did not establish
  a trusted manifest, native DSO mapping, Worker coverage or loader tamper resistance.
- Kernel query results are retained in native-regression.log. Candidate metadata is not a mount/OFD proof.

## Checks and preservation

Affected Guardian, Tracer, Lease and native source-reader builds; new read-only exit image and targeted
native regressions; new frozen-Node root capability/hook regression; changed-storage TypeScript; syntax
checks and git diff --check. Mandatory integrated acceptance was NOT run because the production source
is incomplete. Full API typecheck, API restart, live database/R2 access, migrations, deployment and Git
history/ref operations were NOT performed. No environment/configuration/dependency file changed.

Protected files: {preservation['protected']['count']} exact; Health pins: {preservation['health']['count']} exact;
historical evidence: {preservation['historical']['count']} exact. Existing running services were not touched.

## Gates

U1=CLOSED; U2=OPEN; U3/U4=NOT_ACTIVATED. applicationAdmission=CLOSED;
nativeMaterialization=REFUSED; capacityStatus=NOT_RESERVED; accounting.complete=false.

This is a truthful partial implementation checkpoint, not a PASS or a claim of exhausted independent work.
Platform contract request is prepared but not submitted; direct ticket submission is unavailable.
"""
(OUT/"report.md").write_text(report)
archive = OUT/"A402-complete-source-and-evidence.zip"
paths = set()
for folder in [BASE/"baseline",BASE/"build",BASE/"qualification",BASE/"qualification-final",QUALIFICATION,
    BASE/"research",BASE/"final-source-checkpoint",OUT]:
    if folder.exists():
        paths.update(p for p in folder.rglob("*") if p.is_file() and p!=archive)
paths.update(ROOT/p for p in source["files"])
paths.update(ROOT/r["path"] for r in changed)
prior_archive = prior/"A40-complete-source-and-evidence.zip"
assert sha(prior_archive)==baseline["priorArchiveSHA256"]
paths.add(prior_archive)
manifest = {str(p.relative_to(ROOT)):{"bytes":p.stat().st_size,"sha256":sha(p)} for p in sorted(paths)}
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(paths):z.write(p,str(p.relative_to(ROOT)))
    z.writestr("A402-payload-manifest.json",json.dumps(manifest,indent=2)+"\n")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None and len(z.namelist())==len(manifest)+1
    for name,row in manifest.items():
        data=z.read(name);assert len(data)==row["bytes"] and hashlib.sha256(data).hexdigest()==row["sha256"]
archive_receipt={"path":str(archive.relative_to(ROOT)),"bytes":archive.stat().st_size,"sha256":sha(archive),
    "entries":len(manifest)+1,"payloadsVerified":len(manifest),"sourceSHA256":source["sha256"]}
write("archive-receipt.json",archive_receipt)
print(json.dumps({"archive":archive_receipt,"changedFiles":changed,"preservation":preservation},indent=2))
