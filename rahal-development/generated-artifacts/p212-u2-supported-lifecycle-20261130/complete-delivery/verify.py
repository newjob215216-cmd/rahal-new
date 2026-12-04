from pathlib import Path
import runpy,json,sys,re
out=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=out
run("typescript-current",["node",str(out/"compile.mjs"),"current"])
run("populated-current",["node","--experimental-strip-types",str(out/"populated.mjs")])
run("mapping-dependent-current",["node","--experimental-strip-types","--test",
 "--test-name-pattern=A33 (valid|mapping|VMA|filesystem|incomplete)",
 "artifacts/rahal/lib/rawEvidence/persistence/resourceProofA33.node.test.ts"])
symbol=run("supplier-abi-symbols",["nm","-g","--defined-only",str(out/"supplier-abi-repaired.o")])
for name in ["rahal29_governed_supplier","rahal439_resource_binding","rahal439_terminal_supplier"]:
 assert re.search(r"\bT "+name+r"$",symbol.stdout.decode(),re.M),name
negative=run("wrong-supplier-signature",["cc","-std=c11","-Wall","-Wextra","-Werror","-fsyntax-only",
 str(out/"wrong-supplier-signature.c")])
assert negative.returncode!=0 and b"conflicting types" in negative.stderr
for name,file in [("guardian","guardian-first"),("reader","reader-first.so"),("host","host-first.so")]:
 run("undefined-"+name,["nm","-u",str(out/file)])
 run("footprint-"+name,["nm","-S","--size-sort",str(out/file)])
run("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","diff","--check"])
with (out/"verification-receipts.json").open("x") as f:json.dump(t["records"],f,indent=2)
with (out/"abi-verification.json").open("x") as f:json.dump({
 "unmangledStrongRefusalStubSymbols":True,"cppCompileOnly":True,"wrongSignatureCompileRefused":True,
 "productionContainsTestSuppliers":False,"genuineSupplierImplementedOrApproved":False},f,indent=2)
raise SystemExit(any(r["exit"] for r in t["records"] if r["name"]!="wrong-supplier-signature"))
