from pathlib import Path
import runpy,json,hashlib,shlex,re,subprocess
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
run("final-typescript",["node",str(OUT/"compile.mjs"),"-complete"])
run("final-diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
run("final-elf-symbols",["nm","-D",str(OUT/"lease-shared-complete.so")])
(OUT/"final-static-receipts.json").write_text(json.dumps(t["records"],indent=2))
digest=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
deps={}
for name in ["guardian","reader","lease","lease-shared"]:
 f=OUT/(name+"-complete.d")
 files=shlex.split(f.read_text().replace("\\\n","").split(":",1)[1])
 deps[name]={p:{"sha256":digest(p),"size_bytes":Path(p).stat().st_size} for p in sorted(set(files))}
(OUT/"current-native-inputs.json").write_text(json.dumps(deps,indent=2))
p=Path("artifacts/rahal/lib/rawEvidence/persistence")
s=(p/"runtimeAllocationProof.node.ts").read_text().split("as const")[0]
bindings={f:{"expected":h,"actual":digest(p/f)} for f,h in re.findall(r"'([^']+)':'([a-f0-9]{64})'",s)}
assert bindings and all(v["expected"]==v["actual"] for v in bindings.values())
(OUT/"current-runtime-source-bindings.json").write_text(json.dumps(bindings,indent=2))
version=subprocess.check_output(["cc","--version"],text=True)
(OUT/"toolchain-identity.json").write_text(json.dumps({"cc":version,
 "ccPath":subprocess.check_output(["which","cc"],text=True).strip(),
 "libc":subprocess.check_output(["getconf","GNU_LIBC_VERSION"],text=True).strip(),
 "node":subprocess.check_output(["node","--version"],text=True).strip(),
 "frozenNodeRequired":"26.13.0","developmentSQLite":"3.53.3","frozenSQLiteRequired":"3.54.0",
 "notNativeQualification":True,"retainedSourceCatalogCompileInput":
 "generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h",
 "retainedCatalogNotRegeneratedOrClaimedCurrentQualification":True},indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
