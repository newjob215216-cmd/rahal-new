"""Authorized local static/fixture checks only. No app/native actor launch."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import os
import runpy
import shutil
import subprocess
import sys
import tempfile
import time

ROOT = Path.cwd()
BASE = Path(__file__).resolve().parent
PRIOR = ROOT/"generated-artifacts/p212-u2-authorized-catalog-20261128"
OUT = BASE/sys.argv[1]
OUT.mkdir(exist_ok=False)
def put(name, data):
    path = OUT/name
    path.parent.mkdir(parents=True,exist_ok=True)
    with path.open("xb") as f:
        f.write(data)
def save(name, value):
    put(name,(json.dumps(value,indent=2)+"\n").encode())
sha = lambda b: hashlib.sha256(b).hexdigest()
env = {k:os.environ[k] for k in ["PATH","HOME","LANG","LC_ALL","TZ"] if k in os.environ}
env.update(NODE_ENV="test",CI="true")
NODE = ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
LIB = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
EXPECTED_NODE = "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
EXPECTED_LIB = "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
def command(name, argv, child_env=env):
    start = time.time()
    result = subprocess.run(argv,cwd=ROOT,env=child_env,capture_output=True)
    put(name+".stdout",result.stdout); put(name+".stderr",result.stderr)
    save(name+".receipt.json",{"command":argv,"cwd":str(ROOT),
        "utc":datetime.now(timezone.utc).isoformat(),"exit_code":result.returncode,
        "elapsed_seconds":time.time()-start,"stdoutSHA256":sha(result.stdout),
        "stderrSHA256":sha(result.stderr),"environment":"explicit nonsecret allowlist, no DB/provider credentials",
        "processKind":"fixture-only / not Native Qualification"})
    return result
def identities(label):
    result = []
    for name,path,expected in [("node",NODE,EXPECTED_NODE),("support",LIB,EXPECTED_LIB)]:
        digest = sha(path.read_bytes())
        check = command(label+"-"+name+"-sha256sum",["sha256sum",str(path)])
        assert check.returncode == 0 and check.stdout.decode().split()[0] == digest == expected
        assert path.resolve().is_file() and path.resolve().read_bytes()[:4] == b"\x7fELF"
        assert command(label+"-"+name+"-elf",["readelf","-h",str(path)]).returncode == 0
        s = path.resolve().stat()
        result.append({"path":str(path),"resolved":str(path.resolve()),"sha256":digest,
                       "bytes":s.st_size,"device":s.st_dev,"inode":s.st_ino,"twoIndependentHashesAgree":True})
    save(label+"-runtime-identities.json",result)
context = runpy.run_path(str(PRIOR/"evidence.py"))
git = context["git"]
test_path = "artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts"
bindings = {str(p.relative_to(ROOT)):sha(p.read_bytes())
    for prefix in ["artifacts/rahal/lib/rawEvidence","scripts/p212","docs/authority"]
    for p in sorted((ROOT/prefix).rglob("*")) if p.is_file()}
save("current-inputs.json",{"head":git("rev-parse","HEAD").decode().strip(),
    "tree":git("rev-parse","HEAD^{tree}").decode().strip(),"sourceSHA256":bindings})
tooling_node = shutil.which("node")
result = command("types",[tooling_node,str(PRIOR/"typecheck.mjs")])
assert result.returncode == 0, "No fixture execution after a failed typecheck"
result = command("diff-check",["git","--no-optional-locks","-c","core.fsmonitor=false","-c",
    "core.untrackedCache=false","-c","diff.autoRefreshIndex=false","diff","--check"])
assert result.returncode == 0
# Existing test calls remain byte-identical; the optional connection-observer
# hook is the changed shared fixture input requiring the six base regressions.
script = """const fs=require('node:fs'),ts=require('typescript');
const before=fs.readFileSync(process.argv[1],'utf8'),after=fs.readFileSync(process.argv[2],'utf8');
const cases=text=>ts.createSourceFile('fixture.ts',text,ts.ScriptTarget.Latest,true).statements
.filter(s=>ts.isExpressionStatement(s)&&ts.isCallExpression(s.expression)&&s.expression.expression.getText()==='test')
.map(s=>s.getText());
const a=cases(before),b=cases(after);if(a.length!==6||!a.every((s,i)=>s===b[i]))throw Error('OLD_CASE_CHANGED');
console.log(JSON.stringify({priorSixCaseCallsByteIdentical:true,currentTopLevelCases:b.length,newCases:b.length-6}));"""
result = command("preserved-six-test-bodies",[tooling_node,"-e",script,
    str(BASE/"before-images"/test_path),str(ROOT/test_path)])
assert result.returncode == 0
identities("before")
scoped_env = dict(env,LD_LIBRARY_PATH=str(LIB.parent))
probe = """const fs=require('node:fs'),crypto=require('node:crypto');
const paths=[...new Set(fs.readFileSync('/proc/self/maps','utf8').split('\\n')
.filter(s=>s.includes('libatomic.so')).map(s=>s.trim().split(/\\s+/).slice(5).join(' ')))];
if(process.versions.node!=='26.13.0'||paths.length!==1)throw Error('UNAPPROVED_RUNTIME_OR_SUPPORT');
console.log(JSON.stringify({version:process.version,execPath:fs.realpathSync(process.execPath),
loadedSupport:paths.map(path=>({path,resolved:fs.realpathSync(path),sha256:crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex')})),
exactMappingBackingIdentityClaimed:false,databaseCredentialKeysPresent:Object.keys(process.env).filter(k=>/DATABASE|SECRET|TOKEN|PASSWORD|API_KEY/i.test(k))}));"""
try:
    result = command("loaded-runtime-identity",[str(NODE),"-e",probe],scoped_env)
    assert result.returncode == 0
    data = json.loads(result.stdout)
    assert data["loadedSupport"][0]["resolved"] == str(LIB.resolve())
    assert data["loadedSupport"][0]["sha256"] == EXPECTED_LIB
    assert data["databaseCredentialKeysPresent"] == []
    root = Path(tempfile.mkdtemp(prefix="rahal-p212-r5-"))
    assert root.resolve() == root and root.stat().st_mode & 0o777 == 0o700
    child_env = dict(scoped_env,RAHAL_P212_TEST_ROOT=str(root))
    save("environment-policy.json",{"fixtureRoot":str(root),"permissions":"0700",
        "rootIsUnique":True,"databaseCredentialsPresent":False,"environmentAllowlist":list(child_env),
        "LD_LIBRARY_PATH":"command scoped only","nativeQualification":False})
    pattern = ["--test-name-pattern",sys.argv[2]] if len(sys.argv)>2 else []
    result = command("physical-catalog",[str(NODE),"--import","./scripts/p212/sqlite-isolation.mjs",
                                       "--test",*pattern,test_path],child_env)
    targets = root/"sqlite-targets.jsonl"
    entries = [json.loads(s) for s in targets.read_text().splitlines()] if targets.exists() else []
    assert all(row["path"].startswith(str(root)+"/") for row in entries)
    if targets.exists():
        put("sqlite-targets.jsonl",targets.read_bytes())
    remaining = sorted(str(p.relative_to(root)) for p in root.rglob("*"))
    save("fixture-root-results.json",{"root":str(root),"registeredTargets":len(entries),
        "remainingBeforeAuditRemoval":remaining,"allConstructorTargetsWithinRoot":True,
        "outsideFixtureDatabaseOpened":False})
    if remaining == ["sqlite-targets.jsonl"]:
        targets.unlink();root.rmdir()
    elif not remaining:
        root.rmdir()
    save("fixture-root-cleanup.json",{"root":str(root),"removed":not root.exists(),
        "unknownObjectsDeleted":False})
    print(result.stdout.decode(),end="")
    if result.stderr: print(result.stderr.decode(),file=sys.stderr)
    assert result.returncode == 0, "Retain first failure and classify before any scoped repair"
finally:
    identities("after")
