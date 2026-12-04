from pathlib import Path
import sys,shutil
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence
root=Path.cwd();out=Path(__file__).resolve().parent
e=Evidence(out/"affected-web-builds",shutil.which("node"));e.env.pop("LD_PRELOAD",None)
inputs=[root/"pnpm-lock.yaml",root/"pnpm-workspace.yaml",
 *[p for p in root.glob("artifacts/rahal/**/*.ts*") if not {"node_modules",".expo","dist"}&set(p.parts)],
 *[p for p in root.glob("artifacts/rahal-control-center/**/*") if p.is_file() and not {"node_modules","dist"}&set(p.parts)]]
e.run("control-center-build",["pnpm","--filter","@workspace/rahal-control-center","run","build"],inputs,timeout=300,reuse=False)
e.run("expo-location-build",["pnpm","--filter","expo-location","run","build"],inputs,timeout=300,reuse=False)
e.run("offline-expo-web-export",["env","EXPO_OFFLINE=1","EXPO_NO_TELEMETRY=1","pnpm","--filter","@workspace/rahal",
 "exec","expo","export","--platform","web","--output-dir",str(e.out/"web-export")],inputs,timeout=300,reuse=False)
sys.exit(e.finish("affected-web-builds",[]))
