"""Canonical NON-PRODUCTION P2.12 component entrypoints and final aggregation."""
import argparse,json,os,re,subprocess,sys
from pathlib import Path
from .engine import ROOT,P,Evidence,dependencies,source_binding,sha,save
from .bootstrap import pins
from .receipts import raw_record_errors

GROUPS=("source","guardian","reader","host-abi","types","node","sqlite","r39","storage",
        "ownership","mapping","provider","r5","sanitizers","threads","static")
S=ROOT/"scripts/p212"
NATIVE={
 "r39":[("local-core-boundary.test.c",False),("resource-callback-custody.test.c",False),
        ("local-terminal-boundary.test.c",False)],
 "storage":[("storage-authority-continuity.test.c",True),("local-category-root.test.c",True),
            ("storage-site-policy.test.c",False),("local-shm-retirement.test.c",False)],
 "ownership":[("guardian-holder-retainers.test.c",False),("recovered-holder-obligations.test.c",False),
              ("provider-descriptor-custody.test.c",False)],
 "provider":[("provider-file-journal.test.c",True),("cold-provider-integration.test.c",True)],
}
NODE={
 "node":["observer-pre-effect-budget.test.mjs","producer-resource-scopes.test.mjs","receipt-custody.test.mjs",
         "root-settlement.test.ts"],
 "mapping":["mapping-ownership-joins.test.mjs","native-loader-failure.test.mjs"],
}

def checked_paths(node,sdk,napi):
    expected=pins()
    for path,key in [(Path(node),"executable"),(Path(sdk)/"sqlite3.h","sqliteHeader"),
                     (Path(sdk)/"sqlite3ext.h","sqliteExtensionHeader")]:
        if not path.is_file() or sha(path)!=expected[key]:raise ValueError("PINNED_INPUT_UNAVAILABLE:"+str(path))
    if not (Path(napi)/"node_api.h").is_file():raise ValueError("PINNED_NODE_HEADERS_UNAVAILABLE")

def execute(group,out,node,sdk,napi,cache=None):
    checked_paths(node,sdk,napi)
    e=Evidence(out,node,cache);blocked=[]
    binding=source_binding(e.out)
    definition=Path(__file__)
    common=[*sorted(definition.parent.glob("*.py")),ROOT/"pnpm-lock.yaml",
            ROOT/"pnpm-workspace.yaml",P/"inspectionPins.node.ts",
            P/"sourcePolicyA40.node.h",binding]
    def native(files,flags=()):
        for name,directory in files:
            suffix=("-threadsan" if "-fsanitize=thread" in flags else
                    "-asan-ubsan" if "-fsanitize=address,undefined" in flags else "-pthread" if flags else "")
            source=S/name;binary=e.compile(name.replace(".test.c","")+suffix,source,sdk,napi,binding,flags=flags)
            if binary:e.run(name,[binary,*([e.out] if directory else [])],
                            [*common,*dependencies([source]),binary],timeout=180,reuse=False)
    def node_tests(names):
        files=[S/name for name in names]
        # These model/receipt suites read source dynamically; conservatively
        # include the actual persistence inputs, not a guessed partial import graph.
        dynamic=[p for p in P.iterdir() if p.suffix in {".ts",".c",".h"}]
        e.run("node-tests",[node,"--experimental-strip-types","--test",*files],
              [*common,*dependencies(files),*dynamic],timeout=240,
              reuse=group not in ("sqlite","r5","storage","node"))
    if group=="source":
        e.run("diff-integrity",["git","--no-optional-locks","-c","core.fsmonitor=false",
              "-c","core.untrackedCache=false","diff","--check",
              *(["HEAD^","HEAD"] if os.environ.get("GITHUB_ACTIONS")=="true" else [])],common)
        e.run("verification-engine-regressions",[sys.executable,"-B","-m","unittest",
              "scripts.p212.verification.test_engine"],[*common,*Path(__file__).parent.glob("*.py")],timeout=180)
        e.run("workflow-and-lock-policy-regressions",[node,"--test",ROOT/"scripts/ci/p212-workflow.test.mjs",
              ROOT/"scripts/security/lock-integrity.test.mjs"],
              [*common,*ROOT.glob("scripts/ci/*.mjs"),*ROOT.glob("scripts/security/*.mjs"),
               *ROOT.glob(".github/workflows/*.yml")],reuse=False)
        e.run("current-ci-static-validation",[node,ROOT/"scripts/ci/validate.mjs"],
              [*common,*ROOT.glob("scripts/ci/*.mjs"),*ROOT.glob(".github/workflows/*.yml")],reuse=False)
        e.run("lockfile-metadata-integrity",[node,ROOT/"scripts/security/lock-integrity.mjs"],
              [*common,*ROOT.glob("artifacts/*/package.json"),*ROOT.glob("lib/*/package.json"),
               ROOT/"package.json",ROOT/"scripts/package.json",ROOT/"scripts/security/lock-integrity.mjs"],reuse=False)
        e.run("dependency-audit",["pnpm","audit","--json"],common,timeout=180,reuse=False)
        snapshot=Path(__file__).with_name("source_snapshot.py")
        e.run("credential-excluding-source-snapshot",[sys.executable,"-B",snapshot,e.out/"security-source"],
              [*common,snapshot,ROOT/"scripts/rahal_source_manifest.py"],timeout=180,reuse=False)
        if (e.out/"security-source/source").is_dir():
            security=[*ROOT.glob("scripts/security/*")]
            e.run("source-secret-scan",[node,ROOT/"scripts/security/secret-preflight.mjs",
                  "--artifact",e.out/"security-source/source","--report",e.out/"secret-scan.json"],
                  [*common,*security,*ROOT.glob("artifacts/*/package.json"),e.out/"security-source/inventory.json"],
                  timeout=240,reuse=False)
    elif group in ("guardian","reader"):
        e.compile(group,P/("inspectionGuardianA27.node.c" if group=="guardian" else "catalogCombinedA28.node.c"),
                  sdk,napi,binding,shared=group=="reader")
    elif group=="host-abi":
        e.compile("native-host",P/"connectionHostA29.node.c",sdk,napi,binding,shared=True)
        obj=e.compile("supplier-abi",S/"supplier-contract-link.test.cpp",sdk,napi,binding,flags=("-c",))
        if obj:
            result=e.run("unmangled-strong-abi",["nm","-g","--defined-only",obj],[*common,obj])
            if result["disposition"] in ("PASSED","REUSED_IDENTICAL_INPUTS"):
                raw=e.out/f"{e.sequence:03}-unmangled-strong-abi.stdout"
                checker=Path(__file__).with_name("symbols.py")
                e.run("assert-strong-c-supplier-symbols",[sys.executable,"-B",checker,raw],
                      [*common,checker,raw,obj])
    elif group=="types":
        files=[p for p in (ROOT/"artifacts/rahal/lib").rglob("*.ts")]
        files+=[p for p in (ROOT/"artifacts/rahal/node_modules/@types").rglob("*.ts")]
        files+=[ROOT/"node_modules/typescript/lib/typescript.js",ROOT/"pnpm-lock.yaml"]
        script=Path(__file__).with_name("typecheck.mjs")
        scan=e.run("typescript-dependencies",[node,script,"--dependencies"],
              [*common,*files,script],timeout=180,reuse=False)
        if scan["disposition"]=="PASSED":
            actual=json.loads((e.out/"typescript-dependencies.json").read_text())["files"]
            e.run("strict-typescript",[node,script],[*common,*map(Path,actual),script],timeout=180)
        app=[*common,*ROOT.glob("artifacts/api-server/src/**/*.ts"),*ROOT.glob("lib/db/src/**/*.ts"),
             ROOT/"artifacts/api-server/scripts/typecheck.mjs",ROOT/"artifacts/api-server/tsconfig.json",
             ROOT/"lib/db/tsconfig.json",ROOT/"tsconfig.base.json"]
        e.run("application-port-types",["pnpm","--filter","@workspace/api-server","run","typecheck:application"],
              app,timeout=180,reuse=False)
        e.run("application-port-conformance",["pnpm","--filter","@workspace/api-server","exec","vitest","run",
              "--no-cache","src/lib/infrastructure/ports.test.ts","src/lib/storage/replitVersionedDelete.test.ts"],
              app,timeout=180,reuse=False)
    elif group in NODE:node_tests(NODE[group])
    elif group in ("sqlite","r5"):
        extension=e.compile("supported-sqlite",S/"supported-sqlite-lifecycle.fixture.c",
                            sdk,napi,binding,shared=True)
        if extension:
            root=S/"supported-lifecycle.test.mjs"
            e.run("file-backed-lifecycle",[node,"--experimental-strip-types","--test",
                  "--test-name-pattern="+("file-backed|retained|SQLite|Backup|backup|interrupted|BUSY|terminal" if group=="sqlite"
                                         else "catalog|snapshot|WAL|copy"),root],
                  [*common,*dependencies([root]),extension],timeout=180,
                  extra_env={"RAHAL_SUPPORTED_LIFECYCLE_EXTENSION":str(extension)},reuse=False)
        if group=="r5":
            root=S/"storage-catalog-recovery.node.test.ts"
            e.run("retained-schema-recovery",[node,"--experimental-strip-types","--test",root],
                  [*common,*dependencies([root]),S/"storage-crash-worker.mjs",*P.glob("*.ts")],timeout=240,
                  reuse=False)
    elif group in NATIVE:native(NATIVE[group])
    elif group=="sanitizers":
        native([("resource-callback-custody.test.c",False),("local-core-boundary.test.c",False)],
               ("-O1","-g","-fno-omit-frame-pointer","-fsanitize=address,undefined"))
    elif group=="threads":
        native([("native-contract-concurrency.test.c",False)],("-pthread",))
        native([("native-contract-concurrency.test.c",False)],("-pthread","-fsanitize=thread"))
    elif group=="static":
        e.run("python-static",[sys.executable,"-B","-c",
              "import ast,pathlib,sys;[ast.parse(p.read_text(),filename=str(p)) for p in pathlib.Path(sys.argv[1]).glob('*.py')]",
              Path(__file__).parent],
              [*common,*Path(__file__).parent.glob("*.py")])
        e.compile("native-static-analyzer",P/"connectionHostA29.node.c",
                  sdk,napi,binding,flags=("-fanalyzer","-c"))
    if group=="source":
        e.run("populated-source-model",[node,"--experimental-strip-types",Path(__file__).with_name("model.mjs")],
              [*common,*P.glob("*.ts"),*P.glob("*.h"),*P.glob("*.c"),Path(__file__).with_name("model.mjs")])
    return e.finish(group,blocked)

def aggregate(inputs,out):
    """Missing jobs, malformed receipts, skipped checks and blocked jobs are NOT green."""
    rows=[];malformed=[];summaries=[]
    for path in Path(inputs).rglob("summary.json"):
        try:
            data=json.loads(path.read_text())
            if not isinstance(data,dict):raise ValueError("SUMMARY_NOT_OBJECT")
            summaries.append((path,data))
        except (OSError,ValueError) as error:
            malformed.append({"path":str(path),"error":type(error).__name__})
    expected={k:os.environ[k] for k in ("GITHUB_SHA","GITHUB_RUN_ID","GITHUB_RUN_ATTEMPT")
                      if k in os.environ}
    for group in GROUPS:
        matches=[(p,d) for p,d in summaries if d.get("group")==group]
        rows.append({"group":group,"disposition":"MISSING" if not matches else
                     matches[-1][1].get("disposition","MALFORMED"),
                     "receipts":[{"path":str(p),"sha256":sha(p),"contents":d} for p,d in matches]})
        for receipt in rows[-1]["receipts"]:
            data=receipt["contents"]
            if expected and any(data.get("hostedIdentity",{}).get(k)!=v for k,v in expected.items()):
                rows[-1]["disposition"]="WRONG_HOSTED_SOURCE_OR_RUN"
            errors=raw_record_errors(Path(receipt["path"]).parent,data)
            if errors:
                receipt["evidenceErrors"]=errors
                rows[-1]["disposition"]="RAW_EVIDENCE_FAILURE"
    passed=not malformed and all(r["disposition"]=="PASSED" and len(r["receipts"])==1 for r in rows)
    save(Path(out),{"groups":rows,"malformedSummaries":malformed,
                    "aggregatorInputs":{str(p):sha(p) for p in sorted(Path(__file__).parent.glob("*.py"))},
                    "engineeringChecksComplete":passed,"U2":"OPEN",
                    "formalAcceptance":"NOT_ESTABLISHED","qualification":False})
    return 0 if passed else 1

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("group",choices=(*GROUPS,"aggregate"))
    parser.add_argument("--out",required=True)
    parser.add_argument("--node",default=os.environ.get("RAHAL_P212_NODE","generated-artifacts/p212-sdk/runtime/node"))
    parser.add_argument("--sdk",default=os.environ.get("RAHAL_P212_SDK","generated-artifacts/p212-sdk/sqlite"))
    parser.add_argument("--napi",default=os.environ.get("RAHAL_P212_NAPI","generated-artifacts/p212-sdk/include/node"))
    parser.add_argument("--cache");parser.add_argument("--inputs")
    args=parser.parse_args()
    if args.group=="aggregate":return aggregate(args.inputs,args.out)
    try:return execute(args.group,args.out,Path(args.node).resolve(),Path(args.sdk).resolve(),
                       Path(args.napi).resolve(),args.cache)
    except Exception as error:
        out=Path(args.out).resolve()
        if out.is_relative_to(ROOT/"generated-artifacts"):
            out.mkdir(parents=True,exist_ok=True)
            save(out/("driver-failure-"+str(__import__("time").time_ns())+".json"),
                 {"group":args.group,"disposition":"BLOCKED_OR_DRIVER_FAILURE",
                  "type":type(error).__name__,"message":str(error),"qualification":False})
        raise

if __name__=="__main__":raise SystemExit(main())
