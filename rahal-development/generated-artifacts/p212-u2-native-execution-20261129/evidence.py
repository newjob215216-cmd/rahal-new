from pathlib import Path
import runpy,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
t["capture"].__globals__.update(OUT=out,DIRECTIVE="attached_assets/Pasted-OWNER-DIRECTIVE-CONTINUE-BUILDING-WITHOUT-STOPPING-Cont_1795980046217.txt")
t["capture"](sys.argv[1])
