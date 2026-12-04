"""Copy only old raw metadata/logs. Never alter original receipts or replay DBs."""
from pathlib import Path
import shutil,sys
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.run import GROUPS,aggregate
out=Path(__file__).resolve().parent
case=out/"aggregate-corruption-copy"
if sys.argv[1]=="prepare":
 case.mkdir(exist_ok=False)
 prior=Path("generated-artifacts/p212-u2-engineering-integration-20261130")
 for group in GROUPS:
  source=prior/("component-"+group+"-revision-final")
  target=case/group;target.mkdir()
  for p in source.iterdir():
   if p.suffix in {".json",".stdout",".stderr"}:shutil.copy2(p,target/p.name)
 p=next((case/"source").glob("*.stdout"))
 p.write_bytes(p.read_bytes()+b"\nINTENTIONAL CORRUPTION OF A COPY, NOT NEW TEST EVIDENCE\n")
print("aggregate exit",aggregate(case,out/sys.argv[-1]))
