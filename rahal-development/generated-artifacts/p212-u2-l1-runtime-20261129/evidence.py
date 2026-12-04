"""Read-only source/Git capture for the authorized L1 continuation."""
from pathlib import Path
import runpy
import sys

OUT = Path(__file__).resolve().parent
tools = runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(
    OUT=OUT,
    DIRECTIVE="attached_assets/Pasted-Continue-the-existing-RAHAL-P2-12-U2-implementation-und_1795937113594.txt",
)
tools["capture"](sys.argv[1])
