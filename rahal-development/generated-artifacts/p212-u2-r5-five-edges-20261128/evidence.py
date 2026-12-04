"""Fresh five-edge fixture evidence. Never restores source or writes Git."""
from pathlib import Path
import hashlib
import json
import runpy
import sys
import zipfile

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
PRIOR = ROOT/"generated-artifacts/p212-u2-r5-deferred-adversarial-20261128"
ORIGINAL = ROOT/"generated-artifacts/p212-u2-authorized-catalog-20261128"
DIRECTIVE = "attached_assets/Pasted-Continue-from-the-reviewed-R5-fixture-increment-Previou_1795876486259.txt"
sha = lambda b:hashlib.sha256(b).hexdigest()
base = runpy.run_path(str(ORIGINAL/"evidence.py"))
ctx = base["capture"].__globals__
ctx["OUT"],ctx["DIRECTIVE"] = OUT,DIRECTIVE
put,save,git = base["put"],base["save"],base["git"]
label = sys.argv[1]
identity,manifest = base["capture"](label)
if label == "before":
    bundle = PRIOR/"RAHAL_P2.12_U2_R5_DEFERRED_AND_ADVERSARIAL_SOURCE_AND_EVIDENCE.zip"
    assert sha(bundle.read_bytes()) == "645bab311d192b1e36a51f330cd4cf3b363173ecb256435c12ff79fc8ba4c6fb"
    with zipfile.ZipFile(bundle) as z:
        assert z.testzip() is None
        sums = json.loads(z.read("SHA256SUMS.json"))
        assert all(sha(z.read(n)) == digest for n,digest in sums.items())
    target = "artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts"
    assert manifest["files"][target]["sha256"] == "d6eb2ec9ee84fcf8230f5637a6ab3fc4f988f2ee68f42dc035bd25ef92312f7e"
    previous = json.loads((PRIOR/"after-source-manifest.json").read_text())
    drift = {n:{"previous":previous["files"].get(n),"live":manifest["files"].get(n)}
        for n in set(previous["files"])|set(manifest["files"])
        if previous["files"].get(n) != manifest["files"].get(n)}
    save("RECONCILIATION.json",{"priorArchiveSHA256":sha(bundle.read_bytes()),
        "verifiedChecksummedEntries":len(sums),"CRCVerified":True,"sourceDrift":drift,
        "previousReportedHEAD":"a738d82f978701e662e8c1b1c96028c90a051c8d",
        "liveHEAD":identity["head_commit"],"candidateTestSHA256":manifest["files"][target]["sha256"]})
    assert not drift, "Preserve a legitimate descendant; reconcile unexpected source overlap before editing"
    for name in ["PREVIOUS_THIRTEEN_PATHS.json","PER_CASE_RESULTS.json","SIX_DEFERRED_RELATIONSHIPS.json",
                 "CLEANUP_AND_SQLITE_WITNESSES.json","HOSTED_CI_AND_PUBLICATION.json","DELIVERY.json"]:
        put("previous-evidence/"+name,(PRIOR/name).read_bytes())
    bindings = []
    for directory in ["checks-attempt1","checks-attempt2"]:
        for path in sorted((PRIOR/directory).rglob("*")):
            if path.is_file():
                raw = path.read_bytes()
                put("previous-evidence/"+str(path.relative_to(PRIOR)),raw)
                bindings.append({"path":str(path.relative_to(ROOT)),"sha256":sha(raw)})
    save("previous-evidence/RECEIPT_BINDINGS.json",bindings)
