"""Narrow runtime-pin source correction; no runtime/build/actor execution."""
from pathlib import Path
import runpy,sys
OUT=Path(__file__).resolve().parent
tools=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=OUT,
 DIRECTIVE="attached_assets/Pasted-OWNER-DECISION-AND-IMPLEMENTATION-AUTHORIZATION-I-expli_1795899344441.txt")
tools["capture"](sys.argv[1])
