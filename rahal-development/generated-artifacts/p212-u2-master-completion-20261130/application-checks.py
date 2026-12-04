from pathlib import Path
import shutil,sys
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence,dependencies
root=Path.cwd();out=Path(__file__).resolve().parent
e=Evidence(out/"affected-application-final",shutil.which("node"))
e.env.pop("LD_PRELOAD",None)
inputs=[root/"pnpm-lock.yaml",root/"pnpm-workspace.yaml",root/"package.json",
 *root.glob("artifacts/*/package.json"),*root.glob("lib/*/package.json"),
 *root.glob("artifacts/api-server/src/**/*.ts"),
 *root.glob("lib/**/*.ts"),*root.glob("scripts/security/*.mjs")]
inputs=[p for p in inputs if p.is_file() and not {"node_modules","dist","build",".expo"}&set(p.parts)]
e.run("workspace-tool-identity",["node","-p","JSON.stringify({node:process.version,executable:process.execPath})"],inputs)
commands=[
 ("dependency-compatibility",["node","--test","scripts/security/dependency-compatibility.test.mjs"]),
 ("storage-and-request-regressions",["pnpm","--filter","@workspace/api-server","exec","vitest","run","--no-cache",
   "src/lib/storage/replitScannerWrite.test.ts","src/lib/untrustedValidation.test.ts"]),
 ("api-maintained-unit-tests",["pnpm","--filter","@workspace/api-server","test"]),
 ("api-application-types",["pnpm","--filter","@workspace/api-server","run","typecheck:application"]),
 ("api-maintained-test-types",["pnpm","--filter","@workspace/api-server","run","typecheck:tests"]),
 ("mobile-types",["pnpm","--filter","@workspace/rahal","run","typecheck"]),
 ("library-types",["pnpm","run","typecheck:libs"]),
 ("current-generated-source",["node","--input-type=module","-e",
   "import {verifyGenerated} from './scripts/verify-generated.mjs';await verifyGenerated(process.cwd());"]),
]
for name,command in commands:e.run(name,command,inputs,timeout=300,reuse=False)
sys.exit(e.finish("affected-application-checks",[]))
