from pathlib import Path
import sys
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence,dependencies
root=Path.cwd();out=Path(__file__).resolve().parent
node=root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
e=Evidence(out/"supplemental-final",node)
tests=[
 ("complete-ci-tooling",[sys.executable,"-B","-m","unittest","discover","-s","scripts/ci","-p","test_*.py"],
    list(root.glob("scripts/ci/*"))),
 ("manifest-regressions",[sys.executable,"-B","-m","unittest","discover","-s","scripts/tests","-p","test_rahal_source_manifest.py"],
    [root/"scripts/rahal_source_manifest.py",root/"scripts/tests/test_rahal_source_manifest.py"]),
 ("api-unit-tests",["pnpm","--filter","@workspace/api-server","test"],list(root.glob("artifacts/api-server/src/**/*.ts"))),
 ("actual-storage-regressions",["pnpm","--filter","@workspace/api-server","exec","vitest","run","--no-cache",
   "src/lib/storage/r2Adapter.test.ts","src/lib/storage/r2ScannerTransport.test.ts",
   "src/lib/storage/replitScannerWrite.test.ts","src/lib/storage/replitVersionedDelete.test.ts"],
   list(root.glob("artifacts/api-server/src/**/*.ts"))),
 ("api-maintained-test-types",["pnpm","--filter","@workspace/api-server","run","typecheck:tests"],
    [*root.glob("artifacts/api-server/src/**/*.ts"),*root.glob("lib/db/src/**/*.ts")]),
]
for name,command,inputs in tests:
    e.run(name,command,[p for p in inputs if p.is_file()]+[root/"pnpm-lock.yaml"],reuse=False,timeout=240)
sys.exit(e.finish("supplemental-engineering",[]))
