"""Lossless historical/current site reconciliation, never an admission issuer.

1007 is a historical UNION matrix size; 975 is a current-discovery count.
Preserve each site's source-hash variants and provenance. UNKNOWN never means
zero, reviewed, accepted, retired safely, or released. No application imports.
"""
import csv
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(sys.argv[1]).resolve()
assert OUT.parent == ROOT / "generated-artifacts/p212-a421"
rows = {}
summaries = []


def retain(source, provenance):
    key = source["site"]
    entry = rows.setdefault(key, dict(site=key, canonical=False, occurrences=[]))
    entry["canonical"] |= str(source.get("canonical", "")).lower() == "true"
    entry["occurrences"].append(dict(provenance=provenance, record=source))


for path in (
    ROOT / "attached_assets/RAHAL_P2.12_A40.19_SOURCE_AND_CHANGE_PACKAGE_1795395051350.zip",
    ROOT / "generated-artifacts/p212-a420/continuation-1795396869778965904/RAHAL_P2.12_A40.20_SOURCE_AND_CHANGE_PACKAGE.zip",
):
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        provenance = dict(archive=str(path.relative_to(ROOT)),
                          archiveSHA256=hashlib.sha256(path.read_bytes()).hexdigest())
        for suffix in ("resource-site-matrix.csv", "current-allocation-inventory.json"):
            matches = [n for n in archive.namelist() if n.endswith("/" + suffix)]
            assert len(matches) == 1
            member = matches[0]
            data = archive.read(member)
            origin = dict(provenance, member=member,
                          memberSHA256=hashlib.sha256(data).hexdigest())
            records = (list(csv.DictReader(io.StringIO(data.decode())))
                       if suffix.endswith(".csv") else json.loads(data)["sites"])
            summaries.append(dict(origin, count=len(records),
                                  meaning="UNION_MATRIX" if suffix.endswith(".csv")
                                  else "CURRENT_DISCOVERY_AT_HISTORICAL_SOURCE"))
            for record in records:
                retain(record, origin)
current = json.loads((OUT / "current-allocation-inventory.json").read_text())
for record in current["sites"]:
    retain(record, dict(current=True, sourceSetSHA256=current["sourceSHA256"]))
live = {record["site"]: record for record in current["sites"]}
for key, row in rows.items():
    row["current"] = key in live
    row["currentSourceSHA256"] = live[key]["sha256"] if key in live else None
    row["sourceVariants"] = sorted(set(filter(None, (
        x["record"].get("sourceSHA256") or x["record"].get("sha256")
        for x in row["occurrences"]))))
    row["semanticStatus"] = "UNKNOWN_NOT_ADMITTED"
    row["missingCostIsZero"] = False
    row["safeDestructionOrRetirementProven"] = False
report = dict(historicalInputs=summaries, currentDiscoveryCount=len(live),
              preservedUnionCount=len(rows), canonicalSites=sum(r["canonical"] for r in rows.values()),
              historicalNotCurrent=sum(k not in live for k in rows),
              currentSourceSHA256=current["sourceSHA256"],
              sourceBoundRegistryComplete=False, accountingComplete=False,
              qualification=False, sites=[rows[k] for k in sorted(rows)])
(OUT / "resource-reconciliation.json").write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps({k: v for k, v in report.items() if k != "sites"}))
