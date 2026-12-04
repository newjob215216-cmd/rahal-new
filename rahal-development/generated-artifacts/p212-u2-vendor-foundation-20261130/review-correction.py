from pathlib import Path
import sys
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence
root=Path.cwd();out=Path(__file__).resolve().parent
node=root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
e=Evidence(out/"review-correction-focused",node)
inputs=[*root.glob("artifacts/rahal/lib/rawEvidence/persistence/*.ts"),
 *root.glob("scripts/p212/*.ts"),*root.glob("scripts/p212/fixtures/*.ts")]
for name,command in [
 ("settlement-strict-types",[node,"scripts/p212/verification/typecheck.mjs"]),
 ("settlement-regressions",[node,"--experimental-strip-types","--test","scripts/p212/root-settlement.test.ts"]),
 ("maintained-api-test-types",["pnpm","--filter","@workspace/api-server","run","typecheck:tests"]),
]:
 e.run(name,command,inputs,reuse=False,timeout=240)
sys.exit(e.finish("review-corrections",[]))
