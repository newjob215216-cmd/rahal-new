"""Continue unexecuted focused checks; no successful build is repeated."""
from pathlib import Path
import json
BASE=Path(__file__).resolve().parent
source=(BASE/"run.py").read_text()
prefix=source[:source.index("bindings=")].replace('OUT=BASE/"checks-attempt1"','OUT=BASE/"checks-attempt3"')
exec(compile(prefix,str(BASE/"run.py"),"exec"),globals())
first=BASE/"checks-attempt1"
assert all(sha((ROOT/name).read_bytes())==digest for name,digest in
 json.loads((first/"current-inputs.json").read_text()).items())
assert json.loads((BASE/"checks-attempt2/guardian-build.receipt.json").read_text())["exit_code"]==0
flags=["-std=c11","-O2","-Wall","-Wextra","-Werror"]
save("resume.json",{"priorGuardianBuildReused":True,"allPriorSourceInputsByteIdentical":True,
 "attempt2AssemblyError":"NameError: flags was not in resumed runner prefix",
 "classification":"Evidence Failure / CONFIRMED","sourceOrTestDefect":False,
 "repair":"Restore original compile flags in new continuation; rerun no completed check"})
tail=source[source.index('require("protocol-build"'):].replace('str(OUT/"lease.node")','str(first/"lease.node")')
exec(compile(tail,str(BASE/"run.py"),"exec"),globals())
