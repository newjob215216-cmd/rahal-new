from pathlib import Path
import sys,shutil
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence
root=Path.cwd();out=Path(__file__).resolve().parent
e=Evidence(out/"affected-application-correction",shutil.which("node"));e.env.pop("LD_PRELOAD",None)
inputs=[root/"pnpm-lock.yaml",root/"pnpm-workspace.yaml",
 *root.glob("artifacts/api-server/src/**/*.ts"),root/"scripts/security/dependency-compatibility.test.mjs"]
checks=[
 ("dependency-compatibility",["node","--test","scripts/security/dependency-compatibility.test.mjs"]),
 ("api-maintained-unit-tests",["pnpm","--filter","@workspace/api-server","test"]),
 ("request-validation-regressions",["pnpm","--filter","@workspace/api-server","exec","vitest","run","--no-cache","src/lib/untrustedValidation.test.ts"]),
 ("api-application-types",["pnpm","--filter","@workspace/api-server","run","typecheck:application"]),
 ("api-maintained-test-types",["pnpm","--filter","@workspace/api-server","run","typecheck:tests"]),
]
for name,command in checks:e.run(name,command,inputs,timeout=300,reuse=False)
sys.exit(e.finish("affected-application-correction",[]))
