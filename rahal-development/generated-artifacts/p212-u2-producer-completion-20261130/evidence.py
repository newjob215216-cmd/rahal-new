from pathlib import Path
import runpy,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
t["capture"].__globals__.update(OUT=out,DIRECTIVE="attached_assets/Pasted-OWNER-DIRECTIVE-COMPLETE-ALL-REMAINING-LOCAL-IMPLEMENTA_1795988907628.txt")
t["capture"](sys.argv[1])
