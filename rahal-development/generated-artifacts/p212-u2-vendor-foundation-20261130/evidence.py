"""Fresh immutable evidence; no Git writes or historical source restoration."""
import runpy
import sys
from pathlib import Path

root = Path.cwd()
out = Path(__file__).resolve().parent
tools = runpy.run_path("generated-artifacts/p212-u2-authorized-catalog-20261128/evidence.py")
tools["capture"].__globals__.update(
    OUT=out,
    DIRECTIVE="attached_assets/Pasted-OWNER-MASTER-ENGINEERING-DIRECTIVE-PROJECT-RAHAL-PROGRA_1796063787791.txt",
)
_, manifest = tools["capture"](sys.argv[1])
if sys.argv[1] == "before":
    for name, entry in manifest["files"].items():
        destination = out / "entry-source" / name
        if entry["kind"] == "file":
            destination.parent.mkdir(parents=True, exist_ok=True)
            with destination.open("xb") as handle:
                handle.write((root / name).read_bytes())
