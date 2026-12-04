from pathlib import Path
import runpy,sys
out=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=out,DIRECTIVE="attached_assets/Pasted-You-are-continuing-as-the-lead-implementation-engineer-_1795962558648.txt")
tools["capture"](sys.argv[1])
