"""Resume evidence validation only; do not overwrite the initial failed receipt."""
import hashlib
import json
import zipfile
from pathlib import Path

OUT = Path(__file__).resolve().parent
sha = lambda b: hashlib.sha256(b).hexdigest()
def save(name, obj):
    with (OUT / name).open("x") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")

save("FIRST_FAILURE_TRIAGE.json", {
    "classification": "Evidence Failure", "disposition": "CONFIRMED",
    "scope": "Coordinator archive-format assumption; no product or test failure",
    "cause": "R3 archive supplies SHA256SUMS only; coordinator assumed SHA256SUMS.json",
    "originalStderr": "before.stderr", "sourceEdits": False,
    "correction": "Read each existing manifest format without changing either archive; reuse completed baseline capture"})
packages = [
    ("R4_A22", "generated-artifacts/p212-u2-r4-early-a22-20261128/RAHAL_P2.12_U2_R4_EARLY_A22_ORDERING_SOURCE_AND_EVIDENCE.zip", "b377b641d2baeaec59fd34b448af75380f1a863275adc90d4838c1304e881a75"),
    ("R3", "generated-artifacts/p212-u2-guard-owner-review-20261127/RAHAL_P2.12_U2_GUARD_OWNER_REVIEW_SOURCE_AND_EVIDENCE.zip", "5e02e7b093042d2f692169769f1d6795810b82cb38a35122cf26919642482292"),
    ("R5", "generated-artifacts/p212-u2-r5-five-edges-20261128/RAHAL_P2.12_U2_R5_FIVE_DEFERRED_EDGES_SOURCE_AND_EVIDENCE.zip", "ae2c8d99a7d99699cc637f98f8070143447770ec2b68b33b8f7bc6e1010e46c2"),
]
results = []
for label, name, expected in packages:
    path = Path(name)
    actual = sha(path.read_bytes())
    assert actual == expected
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        if "SHA256SUMS.json" in z.namelist():
            sums = json.loads(z.read("SHA256SUMS.json"))
        else:
            sums = {}
            for line in z.read("SHA256SUMS").decode().splitlines():
                digest, member = line.split("  ", 1)
                sums[member] = digest
        assert all(sha(z.read(n)) == h for n, h in sums.items())
        results.append({"package": label, "path": name, "sha256": actual,
                        "members": len(z.namelist()), "verifiedMemberHashes": len(sums)})
prior = json.loads(Path("generated-artifacts/p212-u2-r4-early-a22-20261128/after-source-manifest.json").read_text())
live = json.loads((OUT / "before-source-manifest.json").read_text())
identity = json.loads((OUT / "before-identity.json").read_text())
changes = [n for n in sorted(set(prior["files"]) | set(live["files"]))
           if prior["files"].get(n) != live["files"].get(n)]
save("RECONCILIATION.json", {
    "liveHead": identity["head_commit"], "liveParent": identity["parent"],
    "packageHead": "41720ed98c741922091dd8bc765d536597bd3ad6",
    "directParentMatchesPackageHead": identity["parent"] == "41720ed98c741922091dd8bc765d536597bd3ad6",
    "eligibleSourceFiles": len(live["files"]), "sourceDrift": changes,
    "packages": results, "archiveRestore": "NOT_PERFORMED",
    "remoteObservation": "NOT_RUN"})
print((OUT / "RECONCILIATION.json").read_text())
