"""Current-workspace evidence; no native/application/runtime qualification."""
from pathlib import Path
import runpy,sys
OUT=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=OUT,
 DIRECTIVE="attached_assets/Pasted--RAHAL-P2-12-Resume-U2-Implementation-at-L1-This-is-a-c_1795900758470.txt")
tools["capture"](sys.argv[1])
