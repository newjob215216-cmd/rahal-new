from pathlib import Path
import runpy,json,hashlib,shlex,subprocess
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
run("static-source-bindings",["node","--experimental-strip-types",str(OUT/"bindings.mjs")])
run("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","diff","--check"])
run("tooling-sqlite-identity",["node","-e",
 "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(':memory:');"+
 "console.log(JSON.stringify({node:process.version,...d.prepare('SELECT sqlite_version() AS sqlite,sqlite_source_id() AS sourceId').get(),"+
 "classification:'DEVELOPMENT_TOOLING_NOT_QUALIFIED'}));d.close();"])
run("native-symbols",["nm","-D",str(OUT/"lease-2.so")])
(OUT/"static-receipts.json").write_text(json.dumps(t["records"],indent=2))
digest=lambda n:hashlib.sha256(Path(n).read_bytes()).hexdigest()
deps={}
for n in ["guardian","reader","lease","effects"]:
 text=(OUT/(n+"-2.d")).read_text().replace("\\\n","").split(":",1)[1]
 deps[n]={f:{"sha256":digest(f),"bytes":Path(f).stat().st_size} for f in sorted(set(shlex.split(text)))}
(OUT/"native-current-inputs.json").write_text(json.dumps(deps,indent=2))
cc=Path(subprocess.check_output(["which","cc"],text=True).strip())
(OUT/"compiler-identity.json").write_text(json.dumps({"command":str(cc),
 "sha256":digest(cc),"version":subprocess.check_output(["cc","--version"],text=True),
 "libc":subprocess.check_output(["getconf","GNU_LIBC_VERSION"],text=True).strip(),
 "retainedCompileInput":"generated-artifacts/p212-u2-continuous-20261129/source-catalog-final.h",
 "notRegeneratedOrClaimedCurrentQualification":True},indent=2))
# Preserve actual observed current compiler result and redirected final TAP.
ts=json.loads((OUT/"typescript-3.json").read_text());assert not ts["diagnostics"]
assert all(digest(f)==h for f,h in ts["files"].items())
tap=(OUT/"resource-holder-js-3.stdout").read_text()
assert "# tests 15" in tap and "# pass 15" in tap and "# fail 0" in tap
(OUT/"verification.json").write_text(json.dumps({"typeScriptCommand":["node",str(OUT/"compile.mjs"),"-3"],
 "diagnostics":0,"typeScriptRawDiagnostics":"typescript-3.json",
 "observerCommand":["node","--test","--experimental-strip-types","scripts/p212/resource-holder-transitions.node.test.ts"],
 "observerStdout":"resource-holder-js-3.stdout","observerStderr":"resource-holder-js-3.stderr","observerCases":15,
 "physicalFileCases":4,"nativeAssertions":83,"nativeAndPhysicalReceipts":"receipts-2.json",
 "historicalAcceptedBatchesRerun":False,"nativeQualification":False,
 "sourceCompletionNotGateAcceptance":True},indent=2))
raise SystemExit(any(r["exit"] for r in t["records"]))
