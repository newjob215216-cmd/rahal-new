from pathlib import Path
import sys
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence
root=Path.cwd(); out=Path(__file__).resolve().parent
node=root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
e=Evidence(out/sys.argv[1],node)
inputs=[root/"pnpm-lock.yaml",root/"pnpm-workspace.yaml",
        *root.glob("scripts/ci/*"),*root.glob("scripts/security/*"),*root.glob(".github/workflows/*.yml")]
inputs=[p for p in inputs if p.is_file()]
if sys.argv[1]=="tooling-initial":
    e.run("preserved-original-validator-negative-control",
          [node,out/"entry-source/scripts/ci/validate.mjs"],inputs,expected=1,reuse=False)
for name,command in [
    ("workflow-policy-tests",[node,"--test",root/"scripts/ci/p212-workflow.test.mjs"]),
    ("lock-policy-tests",[node,"--test",root/"scripts/security/lock-integrity.test.mjs"]),
    ("lock-consistency",[node,root/"scripts/security/lock-integrity.mjs"]),
    ("actual-workflow-validation",[node,root/"scripts/ci/validate.mjs"]),
    ("canonical-mirrors",[sys.executable,"-B","scripts/ci/sync_skills.py","--check"]),
]:
    e.run(name,command,inputs,reuse=False)
sys.exit(e.finish("vendor-tooling",[]))
