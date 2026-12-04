import hashlib
import json
import pathlib

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/controlled-stabilization-20261125"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def copy(source, destination):
    data = (ROOT / source).read_bytes()
    output = OUT / destination
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open("xb") as stream:
        stream.write(data)
    return sha(data)


archives = [
    ("generated-artifacts/historical-provenance-20261125/RAHAL_HISTORICAL_SOURCE_PROVENANCE_AND_EVIDENCE.zip",
     "15a3f92342964fe8bf9bffc8248359c39e2a6481ca3dfebb5cd87fe6f1d64be3"),
    ("generated-artifacts/master-stabilization-20261125/RAHAL_MASTER_STABILIZATION_SOURCE_AND_EVIDENCE.zip",
     "bddb5d4bf4c68c84983a9588acbb780b675f815356ca7335695c71b2f43fb8ad"),
]
bindings = {}
for source, expected in archives:
    actual = copy(source, "prior-bound-evidence/" + pathlib.Path(source).name)
    assert actual == expected
    bindings[source] = actual
for name in ["historical-typecheck.log", "historical-typecheck.exit", "SOURCE_VERIFICATION.json",
             "EXACT_APPROVED_SOURCE.diff", "PRESERVATION.json"]:
    copy("generated-artifacts/historical-provenance-20261125/" + name,
         "reused-historical-evidence/" + name)
prior = ROOT / "generated-artifacts/master-stabilization-20261125"
for name in ["handoff-receipt.json", "verified-report.json"]:
    copy(str((prior / "hosted-evidence" / name).relative_to(ROOT)),
         "reused-hosted-evidence/" + name)
for path in (prior / "prior-bound-evidence").iterdir():
    if path.is_file():
        copy(str(path.relative_to(ROOT)), "prior-bound-evidence/" + path.name)
for path in (prior / "prior-deletion-evidence").rglob("*"):
    if path.is_file():
        copy(str(path.relative_to(ROOT)),
             "prior-deletion-evidence/" + str(path.relative_to(prior / "prior-deletion-evidence")))
copy("attached_assets/Pasted--RAHAL-MASTER-ENGINEERING-STABILIZATION-Controlled-Repa_1795637955357.txt",
     "OWNER_DIRECTIVE.txt")
(OUT / "REUSED_ARCHIVE_BINDINGS.json").write_text(json.dumps(bindings, indent=2) + "\n")
print(json.dumps(bindings, indent=2))
