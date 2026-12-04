from pathlib import Path
import runpy,sys
out=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=out,DIRECTIVE="attached_assets/Pasted-OWNER-DIRECTIVE-KEEP-BUILDING-Continue-RAHAL-developmen_1795974096217.txt")
tools["capture"](sys.argv[1])
