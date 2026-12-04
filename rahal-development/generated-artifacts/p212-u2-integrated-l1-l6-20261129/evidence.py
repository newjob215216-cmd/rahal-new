"""Read-only continuation capture; preserve the live descendant."""
from pathlib import Path
import runpy,sys
out=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=out,DIRECTIVE="attached_assets/Pasted--RAHAL-P2-12-Integrated-L1-L6-Production-Construction-W_1795951946862.txt")
tools["capture"](sys.argv[1])
