"""Current R5 fixture authorization; no source restoration or Git writes."""
from pathlib import Path
import runpy,sys
OUT=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=OUT,
 DIRECTIVE="attached_assets/Pasted-Continue-from-the-existing-Main-source-checkpoint-Curre_1795894193211.txt")
tools["capture"](sys.argv[1])
