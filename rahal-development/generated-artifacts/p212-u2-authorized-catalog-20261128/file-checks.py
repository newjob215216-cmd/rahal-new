"""One new isolated file-backed fixture batch under independently pinned Node."""
from pathlib import Path
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time
import runpy

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
E = runpy.run_path(str(OUT/"evidence.py"))
save, put = E["save"], E["put"]
NODE = ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
LIB = Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
EXPECTED_NODE = "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
EXPECTED_LIB = "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
sha = lambda b: hashlib.sha256(b).hexdigest()
env = {k: os.environ[k] for k in ["PATH", "HOME", "LANG", "LC_ALL", "TZ"] if k in os.environ}
env.update({"NODE_ENV":"test", "CI":"true", "LD_LIBRARY_PATH":str(LIB.parent)})

def command(label, argv, child_env=env):
    started = time.time()
    result = subprocess.run(argv,cwd=ROOT,env=child_env,capture_output=True)
    put("file-checks/"+label+".stdout",result.stdout)
    put("file-checks/"+label+".stderr",result.stderr)
    save("file-checks/"+label+".receipt.json",{"command":argv,"exit_code":result.returncode,
        "duration_seconds":time.time()-started,"stdout_sha256":sha(result.stdout),
        "stderr_sha256":sha(result.stderr),"environmentPolicy":"allowlisted nonsecret environment; command-scoped LD_LIBRARY_PATH; no DB credentials"})
    return result

def identities(label):
    records = []
    for path, expected in [(NODE,EXPECTED_NODE),(LIB,EXPECTED_LIB)]:
        actual = sha(path.read_bytes())
        result = command(label+"-"+path.name+"-sha256sum",["sha256sum",str(path)])
        assert result.returncode == 0 and result.stdout.decode().split()[0] == actual == expected
        assert path.resolve().is_file() and path.resolve().read_bytes()[:4] == b"\x7fELF"
        elf = command(label+"-"+path.name+"-elf",["readelf","-h",str(path)])
        assert elf.returncode == 0
        s = path.resolve().stat()
        records.append({"path":str(path),"resolved":str(path.resolve()),"sha256":actual,
                        "size":s.st_size,"dev":s.st_dev,"ino":s.st_ino,"twoToolHashMatch":True})
    save("file-checks/"+label+"-identities.json",records)

identities("before")
probe = """const fs=require('node:fs');const maps=fs.readFileSync('/proc/self/maps','utf8');
const paths=[...new Set(maps.split('\\n').filter(l=>l.includes('libatomic.so')).map(l=>l.trim().split(/\\s+/).slice(5).join(' ')))];
if(process.versions.node!=='26.13.0'||paths.length!==1)throw Error('APPROVED_RUNTIME_OR_SUPPORT_MAP_REQUIRED');
console.log(JSON.stringify({version:process.version,executable:fs.realpathSync(process.execPath),loadedSupport:paths.map(path=>({path,resolved:fs.realpathSync(path),sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(path)).digest('hex')})),mappingBackingIdentityClaimed:false}));
"""
probe_result = command("runtime-identity",[str(NODE),"-e",probe])
assert probe_result.returncode == 0, "Retain failed runtime preflight; do not run fixtures"
loaded = json.loads(probe_result.stdout)
assert loaded["loadedSupport"][0]["resolved"] == str(LIB.resolve())
assert loaded["loadedSupport"][0]["sha256"] == EXPECTED_LIB
fixture_root = Path(tempfile.mkdtemp(prefix="rahal-p212-catalog-"))
assert str(fixture_root).startswith("/tmp/rahal-p212-") and fixture_root.resolve() == fixture_root
child_env = dict(env,RAHAL_P212_TEST_ROOT=str(fixture_root))
test = "artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts"
sources = [test,"scripts/p212/sqlite-isolation.mjs","scripts/p212/sqlite-isolation.d.mts",
           "artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts",
           "artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts",
           "artifacts/rahal/lib/rawEvidence/persistence/catalogColumnAttributes.node.ts"]
save("file-checks/current-inputs.json",{p:sha((ROOT/p).read_bytes()) for p in sources})
result = command("physical-catalog",[str(NODE),"--import","./scripts/p212/sqlite-isolation.mjs",
                                   "--test",test],child_env)
targets = fixture_root/"sqlite-targets.jsonl"
if targets.exists():
    put("file-checks/sqlite-targets.jsonl",targets.read_bytes())
    rows = [json.loads(line) for line in targets.read_text().splitlines()]
    assert all(row["path"].startswith(str(fixture_root)+"/") for row in rows)
else:
    rows = []
remaining = sorted(str(p.relative_to(fixture_root)) for p in fixture_root.rglob("*"))
save("file-checks/fixture-preservation.json",{"temporaryRoot":str(fixture_root),
    "registeredTargets":len(rows),"remaining":remaining,"outsideFixtureDatabasesOpened":False,
    "nativeQualification":False,"productionInspectorAcceptance":False})
identities("after")
# Never remove uncertain children left by a failed fixture.
if remaining == ["sqlite-targets.jsonl"]:
    targets.unlink()
    fixture_root.rmdir()
elif not remaining:
    fixture_root.rmdir()
print(json.dumps({"exit_code":result.returncode,"registeredTargets":len(rows),"remaining":remaining}))
raise SystemExit(result.returncode)
