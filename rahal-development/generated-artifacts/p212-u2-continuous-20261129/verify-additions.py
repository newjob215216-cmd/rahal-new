from pathlib import Path
import runpy,json
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
cc=["cc","-std=c11","-O2","-Wall","-Wextra","-Werror","-mtls-dialect=gnu",
 "-fPIC","-shared","-Wl,-z,defs","-I","generated-artifacts/p212-a34/sqlite-sdk",
 "-I","generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node",
 "scripts/p212/sqlite-backup-file-fixture.c","-o",str(OUT/"sqlite-file-fixture.so")]
b=run("build-sqlite-fixture",cc)
if not b.returncode:
 run("sqlite-files",["node","--experimental-sqlite","scripts/p212/sqlite-backup-file.test.mjs"])
run("current-source-model",["node","--experimental-strip-types","generated-artifacts/p212-u2-full-campaign-20261129/export.mjs",str(OUT/"model-current")])
with (OUT/"addition-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"]))
