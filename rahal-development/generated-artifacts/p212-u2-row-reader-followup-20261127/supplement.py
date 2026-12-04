"""Seal supporting records; no source or historical receipt changes."""
import hashlib,json
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[1]
OLD=ROOT/"generated-artifacts/p212-u2-row-reader-cleanup-20261127"
def sha(b):return hashlib.sha256(b).hexdigest()
def write(n,b):
    if not isinstance(b,bytes):b=(json.dumps(b,indent=2)+"\n").encode()
    with (OUT/n).open("xb") as f:f.write(b)
verified={}
for line in (OLD/"SHA256SUMS").read_text().splitlines():
    digest,name=line.split("  ",1)
    b=(OLD/name).read_bytes()
    assert sha(b)==digest,name
    verified[name]=digest
write("historical-evidence-preservation.json",dict(files=verified,verified=len(verified),
 priorArchiveSHA256=sha((OLD/"RAHAL_P2.12_U2_ROW_READER_CLEANUP_SOURCE_AND_CHANGE_PACKAGE.zip").read_bytes())))
for name in ("Pasted-Continue-the-existing-RAHAL-P2-12-U2-row-reader-cleanup_1795810080744.txt",
             "Pasted-The-Project-Owner-explicitly-authorizes-continuation-fr_1795810363796.txt"):
    write(name,(ROOT/"attached_assets"/name).read_bytes())
commands={}
for p in sorted(OUT.glob("*.json")):
    d=json.loads(p.read_text())
    if isinstance(d,dict) and "command" in d:
        commands[p.name]={k:d[k] for k in ("command","exitCode","stdoutSHA256","stderrSHA256")}
write("commands-and-results.json",commands)
skills={}
for s in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification",
          "ci-test-orchestration","test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop"):
    a=(ROOT/f".agents/skills/{s}/SKILL.md").read_bytes()
    b=(ROOT/f".github/skills/{s}/SKILL.md").read_bytes()
    assert a==b
    skills[s]=dict(canonicalSHA256=sha(a),mirrorSHA256=sha(b))
write("skill-mirrors.json",skills)
headers={}
for p in (ROOT/"generated-artifacts/p212-a34/sqlite-sdk/sqlite3.h",
 ROOT/"generated-artifacts/p212-a34/sqlite-sdk/sqlite3ext.h",
 ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node/node_api.h"):
    headers[str(p.relative_to(ROOT))]=sha(p.read_bytes())
write("toolchain-headers.json",headers)
write("compiled-artifacts.json",{str(p.relative_to(OUT)):sha(p.read_bytes())
 for p in sorted(OUT.iterdir()) if p.suffix in (".so",".elf")})
print(json.dumps(dict(historicalFilesPreserved=len(verified),skillMirrors=len(skills),commands=len(commands))))
