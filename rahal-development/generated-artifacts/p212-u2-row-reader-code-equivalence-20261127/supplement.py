"""Preservation checks and supporting records for this exact correction."""
import json,hashlib
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[1]
OLD=ROOT/"generated-artifacts/p212-u2-row-reader-followup-20261127"
def sha(b):return hashlib.sha256(b).hexdigest()
def write(n,b):
    if not isinstance(b,bytes):b=(json.dumps(b,indent=2)+"\n").encode()
    with (OUT/n).open("xb") as f:f.write(b)
verified={}
for line in (OLD/"SHA256SUMS").read_text().splitlines():
    digest,name=line.split("  ",1)
    assert sha((OLD/name).read_bytes())==digest,name
    verified[name]=digest
write("prior-evidence-preservation.json",{"verified":len(verified),"files":verified})
write("evidence-collector-prior.py",(OLD/"evidence.py").read_bytes())
name="Pasted-Continue-the-existing-RAHAL-P2-12-U2-row-reader-follow-_1795811511265.txt"
write(name,(ROOT/"attached_assets"/name).read_bytes())
write("commands-and-results.json",{p.name:json.loads(p.read_text()) for p in OUT.glob("*.json")
 if isinstance(json.loads(p.read_text()),dict) and "command" in json.loads(p.read_text())})
skills={}
for s in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification",
 "ci-test-orchestration","test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop"):
    a=(ROOT/f".agents/skills/{s}/SKILL.md").read_bytes()
    b=(ROOT/f".github/skills/{s}/SKILL.md").read_bytes()
    assert a==b
    skills[s]=sha(a)
write("skill-mirrors.json",skills)
write("toolchain-headers.json",{str(p.relative_to(ROOT)):sha(p.read_bytes()) for p in [
 ROOT/"generated-artifacts/p212-a34/sqlite-sdk/sqlite3.h",
 ROOT/"generated-artifacts/p212-a34/sqlite-sdk/sqlite3ext.h",
 ROOT/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node/node_api.h"]})
write("compiled-artifacts.json",{p.name:sha(p.read_bytes()) for p in OUT.iterdir() if p.suffix in (".so",".elf")})
print(json.dumps({"historicalFilesPreserved":len(verified),"skillMirrors":len(skills)}))
