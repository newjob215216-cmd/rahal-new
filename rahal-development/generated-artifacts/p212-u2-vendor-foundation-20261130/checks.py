from pathlib import Path
import sys, shutil
sys.path.insert(0, str(Path.cwd()))
from scripts.p212.verification.engine import Evidence, dependencies
root=Path.cwd(); out=Path(__file__).resolve().parent
node=root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
e=Evidence(out/sys.argv[1], node)
common=[root/"pnpm-lock.yaml",root/"pnpm-workspace.yaml"]
test=root/"scripts/p212/root-settlement.test.ts"
e.run("root-settlement", [str(node),"--experimental-strip-types","--test",str(test)],
      [*common,*dependencies([test])], reuse=False, timeout=90)
app=[*common,*root.glob("artifacts/api-server/src/**/*.ts"),*root.glob("lib/db/src/**/*.ts")]
e.run("portable-infrastructure",["pnpm","--filter","@workspace/api-server","exec","vitest","run","--no-cache",
 "src/lib/infrastructure/ports.test.ts","src/lib/storage/r2Adapter.test.ts","src/lib/storage/replitScannerWrite.test.ts",
 "src/lib/storage/replitVersionedDelete.test.ts"],
 app,reuse=False,timeout=180)
e.run("api-application-types",["pnpm","--filter","@workspace/api-server","run","typecheck:application"],app,reuse=False,timeout=180)
e.run("api-maintained-test-types",["pnpm","--filter","@workspace/api-server","run","typecheck:tests"],app,reuse=False,timeout=180)
e.run("mobile-types",["pnpm","--filter","@workspace/rahal","exec","tsc","--noEmit","--incremental","false"],
 [*common,*root.glob("artifacts/rahal/**/*.ts")],reuse=False,timeout=180)
sys.exit(e.finish("vendor-foundation-focused",[]))
