"""Read-only source capture; writes fresh coordinator evidence only."""
import hashlib
import json
import runpy
import sys
import zipfile
from pathlib import Path

OUT = Path(__file__).resolve().parent
DIRECTIVE = "attached_assets/RAHAL_P2_12_U2_PARALLEL_EXECUTION_DISPATCH_2026-11-28_1795883558283.md"
tools = runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=OUT, DIRECTIVE=DIRECTIVE)
identity, manifest = tools["capture"](sys.argv[1])
if sys.argv[1] == "before":
    sha = lambda data: hashlib.sha256(data).hexdigest()
    packages = [
        ("R4_A22", "generated-artifacts/p212-u2-r4-early-a22-20261128/RAHAL_P2.12_U2_R4_EARLY_A22_ORDERING_SOURCE_AND_EVIDENCE.zip", "b377b641d2baeaec59fd34b448af75380f1a863275adc90d4838c1304e881a75"),
        ("R3", "generated-artifacts/p212-u2-guard-owner-review-20261127/RAHAL_P2.12_U2_GUARD_OWNER_REVIEW_SOURCE_AND_EVIDENCE.zip", "5e02e7b093042d2f692169769f1d6795810b82cb38a35122cf26919642482292"),
        ("R5", "generated-artifacts/p212-u2-r5-five-edges-20261128/RAHAL_P2.12_U2_R5_FIVE_DEFERRED_EDGES_SOURCE_AND_EVIDENCE.zip", "ae2c8d99a7d99699cc637f98f8070143447770ec2b68b33b8f7bc6e1010e46c2"),
    ]
    results = []
    for label, name, expected in packages:
        path = Path(name)
        actual = sha(path.read_bytes())
        assert actual == expected, (label, actual)
        with zipfile.ZipFile(path) as archive:
            assert archive.testzip() is None
            sums = json.loads(archive.read("SHA256SUMS.json"))
            assert all(sha(archive.read(member)) == digest for member, digest in sums.items())
            results.append({"package": label, "path": name, "sha256": actual,
                            "members": len(archive.namelist()), "verifiedMemberHashes": len(sums)})
    prior = json.loads(Path("generated-artifacts/p212-u2-r4-early-a22-20261128/after-source-manifest.json").read_text())
    changed = [name for name in sorted(set(prior["files"]) | set(manifest["files"]))
               if prior["files"].get(name) != manifest["files"].get(name)]
    previous_head = "41720ed98c741922091dd8bc765d536597bd3ad6"
    ancestors = tools["git"]("rev-list", "HEAD").decode().splitlines()
    tools["save"]("RECONCILIATION.json", {
        "liveHead": identity["head_commit"], "packageHead": previous_head,
        "packageHeadIsAncestor": previous_head in ancestors,
        "sourceDifferencesFromLatestDelivery": changed,
        "eligibleSourceFiles": len(manifest["files"]), "packages": results,
        "remoteObservation": "NOT_RUN", "archiveRestore": "NOT_PERFORMED"})
