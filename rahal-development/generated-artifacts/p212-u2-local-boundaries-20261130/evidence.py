from pathlib import Path
import runpy,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
t["capture"].__globals__.update(OUT=out,DIRECTIVE="attached_assets/Pasted-OWNER-MASTER-DIRECTIVE-COMPLETE-ALL-REMAINING-LOCAL-ENG_1795991531951.txt")
t["capture"](sys.argv[1])
