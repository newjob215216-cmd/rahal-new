"""Resume only the interrupted build; reuse successful unchanged checks."""
from pathlib import Path
import hashlib,json,re
BASE=Path(__file__).resolve().parent
source=(BASE/"run.py").read_text()
prefix=source[:source.index("bindings=")].replace('OUT=BASE/"checks-attempt1"','OUT=BASE/"checks-attempt2"')
exec(compile(prefix,str(BASE/"run.py"),"exec"),globals())
first=BASE/"checks-attempt1"
old=json.loads((first/"current-inputs.json").read_text())
assert all(sha((ROOT/name).read_bytes())==digest for name,digest in old.items())
for name in ["types","compiler","lease-build","source-bindings"]:
 assert json.loads((first/(name+".receipt.json")).read_text())["exit_code"]==0
sdk=ROOT/"generated-artifacts/p212-a34/sqlite-sdk"
header=(sdk/"sqlite3.h").read_text()
assert re.search(r'#define SQLITE_VERSION\s+"3.54.0"',header)
assert '2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3' in header
save("sqlite-sdk.json",{"header":str(sdk/"sqlite3.h"),"sha256":sha((sdk/"sqlite3.h").read_bytes()),
 "version":"3.54.0","sourceId":"2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3",
 "runtimeSQLiteOpened":False,"historicalSDKReceipt":json.loads((sdk/"receipt.json").read_text())})
save("reused-checks.json",{"priorChecks":["types","compiler","lease-build","source-bindings"],
 "allPriorSourceInputsByteIdentical":True,"failureClassification":"Dependency Failure / CONFIRMED",
 "cause":"Missing explicit include path for retained exact SQLite SDK; not a C source defect",
 "repair":"Command-scoped -I to verified retained SQLite3.54.0 header; no installation/configuration/source change"})
require("guardian-build",["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-I",str(sdk),
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(first/"source-bindings.h")+'"',
 str(SOURCE/"inspectionGuardianA27.node.c"),"-o",str(OUT/"guardian-not-executed")])
# Resume the unexecuted tail verbatim. Use the already-built lease artifact.
tail=source[source.index('require("protocol-build"'):]
tail=tail.replace('str(OUT/"lease.node")','str(first/"lease.node")')
save("resume-source.json",{"originalRunnerSHA256":sha(source.encode()),
 "tailSHA256":sha(tail.encode()),"tailOnlyChange":"Reference already-built source-identical lease from attempt1"})
exec(compile(tail,str(BASE/"run.py"),"exec"),globals())
