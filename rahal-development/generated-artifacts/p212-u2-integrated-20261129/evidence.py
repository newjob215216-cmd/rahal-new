"""Fresh source/Git capture; never restores or writes repository state."""
from pathlib import Path
import runpy,sys
OUT=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=OUT,DIRECTIVE="attached_assets/Pasted--RAHAL-P2-12-Integrated-L1-Completion-and-L2-L3-Impleme_1795938205589.txt")
tools["capture"](sys.argv[1])
