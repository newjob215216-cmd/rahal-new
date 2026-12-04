from pathlib import Path
import sys,shutil
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence
root=Path.cwd();e=Evidence(Path(__file__).resolve().parent/"control-center-build-final",shutil.which("node"));e.env.pop("LD_PRELOAD",None)
inputs=[root/"pnpm-lock.yaml",root/"pnpm-workspace.yaml",
 *[p for p in root.glob("artifacts/rahal-control-center/**/*") if p.is_file() and not {"node_modules","dist"}&set(p.parts)]]
e.run("configured-control-center-build",["env","PORT=5173","BASE_PATH=/","pnpm","--filter","@workspace/rahal-control-center","run","build"],inputs,reuse=False,timeout=300)
sys.exit(e.finish("configured-control-center-build",[]))
