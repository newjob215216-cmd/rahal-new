from pathlib import Path
import runpy,sys
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
t["capture"].__globals__.update(OUT=out,DIRECTIVE="attached_assets/Pasted-OWNER-MASTER-ENGINEERING-EXECUTION-ORDER-PROJECT-RAHAL-_1796003079302.txt")
t["capture"](sys.argv[1])
