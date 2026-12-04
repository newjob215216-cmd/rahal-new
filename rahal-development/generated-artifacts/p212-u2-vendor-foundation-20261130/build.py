from pathlib import Path
import sys
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence
root=Path.cwd();out=Path(__file__).resolve().parent
node=root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
scan_only=len(sys.argv)>1 and sys.argv[1]=="scan-only"
label=sys.argv[1] if len(sys.argv)>1 else "application-build-final"
e=Evidence(out/("application-scan-final" if scan_only else label),node)
if not scan_only:
 e.run("actual-api-build",["pnpm","--filter","@workspace/api-server","build"],
       [*root.glob("artifacts/api-server/src/**/*.ts"),*root.glob("artifacts/api-server/*.m*"),
        *root.glob("lib/db/src/**/*.ts"),root/"pnpm-lock.yaml"],reuse=False,timeout=240)
if scan_only or e.records[-1]["disposition"]=="PASSED":
 e.run("current-server-artifact-secret-scan",[node,"scripts/security/secret-preflight.mjs",
    "--artifact","artifacts/api-server/dist","--report",str(out/(label+"-server-secret-scan.json"))],
    [p for p in [*root.glob("artifacts/api-server/dist/**/*"),*root.glob("scripts/security/*")] if p.is_file()],
    reuse=False,timeout=240)
sys.exit(e.finish("application-build",[]))
