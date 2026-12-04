"""Derive current-input verification drivers; retained originals are immutable."""
from pathlib import Path
import hashlib,json
out=Path(__file__).resolve().parent
prior=Path("generated-artifacts/p212-u2-local-boundaries-20261130")
rows=[]
for name in ["compile.mjs","populated.mjs"]:
 source=(prior/name).read_text()
 current=source.replace("currentNativeDependencies:10","currentNativeDependencies:12")
 with (out/name).open("x") as f:f.write(current)
 rows.append({"retained":str(prior/name),"retainedSHA256":hashlib.sha256(source.encode()).hexdigest(),
  "derived":str(out/name),"sha256":hashlib.sha256(current.encode()).hexdigest(),
  "change":"printed current dependency count only" if current!=source else "unchanged driver, new current inputs/output location"})
with (out/"verification-driver-provenance.json").open("x") as f:json.dump(rows,f,indent=2)
