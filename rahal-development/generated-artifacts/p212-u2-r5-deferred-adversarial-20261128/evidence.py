"""Fresh continuation evidence; existing manifests/receipts stay immutable."""
from pathlib import Path
import hashlib
import json
import runpy
import sys
import zipfile

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
PRIOR = ROOT/"generated-artifacts/p212-u2-authorized-catalog-20261128"
DIRECTIVE = "attached_assets/Pasted-Continue-from-the-delivered-authorized-catalog-incremen_1795874652106.txt"
sha = lambda b: hashlib.sha256(b).hexdigest()
old = runpy.run_path(str(PRIOR/"evidence.py"))
context = old["capture"].__globals__
assert old["save"].__globals__ is context and old["put"].__globals__ is context
context["OUT"], context["DIRECTIVE"] = OUT, DIRECTIVE
put, save, git = old["put"], old["save"], old["git"]
label = sys.argv[1]
identity, manifest = old["capture"](label)
if label == "before":
    bundle = PRIOR/"RAHAL_P2.12_U2_AUTHORIZED_CATALOG_SOURCE_AND_CHANGE_PACKAGE.zip"
    assert sha(bundle.read_bytes()) == "4ee26ce623a15cb98c529edd420ba5b086ad5542af7a59381224472231ff1431"
    with zipfile.ZipFile(bundle) as z:
        assert z.testzip() is None
        sums = json.loads(z.read("SHA256SUMS.json"))
        assert all(sha(z.read(name)) == digest for name,digest in sums.items())
    previous = json.loads((PRIOR/"changed-file-inventory.json").read_text())
    assert len(previous) == 13
    for row in previous:
        assert manifest["files"][row["path"]] == row["after"], row["path"]
    previous_source = json.loads((PRIOR/"after-source-manifest.json").read_text())
    drift = {n:{"previous":previous_source["files"].get(n),"entry":manifest["files"].get(n)}
             for n in set(previous_source["files"])|set(manifest["files"])
             if previous_source["files"].get(n) != manifest["files"].get(n)}
    save("previous-delivery-reconciliation.json",{"archiveSHA256":sha(bundle.read_bytes()),
        "CRCAndAll1345EntryHashesVerified":True,"preservedThirteenPaths":previous,
        "changesSinceDelivery":drift,"previousSourceManifestSHA256":sha((PRIOR/"after-source-manifest.json").read_bytes())})
    for path in ["github-observation.json","github-ending-refs.json","PRESERVATION.json",
                 "GUARD_DECISION_REGISTER.json","delivery.json","R3_R4_R5_AND_BLOCKER_MATRIX.json",
                 "history-attempt2/evidence-applicability.json"]:
        put("previous-evidence/"+path,(PRIOR/path).read_bytes())
    receipts = []
    for directory in ["checks-attempt1","checks-attempt2","checks-attempt3","checks-attempt4",
                      "checks-attempt5","file-checks"]:
        for path in sorted((PRIOR/directory).rglob("*")):
            if path.is_file():
                relative = path.relative_to(PRIOR)
                raw = path.read_bytes()
                put("previous-evidence/"+str(relative),raw)
                receipts.append({"path":str(path.relative_to(ROOT)),"sha256":sha(raw),"bytes":len(raw)})
    save("previous-evidence/source-and-receipt-bindings.json",receipts)
