"""Fresh evidence only: do not restore source or write Git."""
import runpy,sys
from pathlib import Path
t=runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
t["capture"].__globals__.update(
 OUT=Path(__file__).resolve().parent,
 DIRECTIVE="attached_assets/Pasted-OWNER-MASTER-EXECUTION-DIRECTIVE-PROJECT-RAHAL-P2-12-OB_1796008076761.txt")
t["capture"](sys.argv[1])
