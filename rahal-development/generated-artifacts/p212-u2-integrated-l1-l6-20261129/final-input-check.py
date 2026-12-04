"""Explicit source paths; no string replacement of input selectors."""
from pathlib import Path
import runpy,json
OUT=Path(__file__).resolve().parent;t=runpy.run_path(str(OUT/"checks.py"));run=t["run"]
files=["scripts/p212/integrated-construction.test.mjs","scripts/p212/integrated-runtime-boundaries.test.mjs"]
assert all(Path(n).is_file() for n in files)
run("final-explicit-js",["node","--experimental-strip-types","--test",*files])
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-I","generated-artifacts/p212-a34/sqlite-sdk","-I",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 '-DRAHAL_SOURCE_BINDING_HEADER="'+str(OUT/"source-catalog-stable.h")+'"']
file="scripts/p212/integrated-storage-metadata.test.c";assert Path(file).is_file()
r=run("final-explicit-native-build",cc+["-ffunction-sections","-fdata-sections",file,
 "-Wl,--gc-sections","-o",str(OUT/"final-explicit-native")])
if not r.returncode:run("final-explicit-native",[str(OUT/"final-explicit-native")])
run("export-complete-current",["node","--experimental-strip-types",str(OUT/"export.mjs")])
with (OUT/"final-explicit-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
