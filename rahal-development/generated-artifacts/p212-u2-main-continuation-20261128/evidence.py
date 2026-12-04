"""Fresh Main continuation receipts; never restores source or writes Git."""
import runpy
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent
DIRECTIVE = "attached_assets/Pasted-OWNER-DIRECTIVE-EFFECTIVE-IMMEDIATELY-The-Owner-has-can_1795892263371.txt"
tools = runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(OUT=OUT, DIRECTIVE=DIRECTIVE)
identity, manifest = tools["capture"](sys.argv[1])
if sys.argv[1] == "before":
    for path in ["scripts/p212/guard-test-trace.node.ts",
                 "scripts/p212/guard-test-trace.node.test.ts"]:
        tools["put"]("before-images/" + path, Path(path).read_bytes())
    tools["put"]("before-ignored-p212.bin", tools["git"](
        "ls-files", "--others", "--ignored", "--exclude-standard", "-z", "--",
        "scripts/p212", "artifacts/rahal/lib/rawEvidence/persistence"))
