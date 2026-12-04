"""Package reproducibility, input bytes, authority provenance and raw summaries."""
import json,hashlib,subprocess
from pathlib import Path
OUT=Path(__file__).resolve().parent;ROOT=OUT.parents[1]
def sha(b):return hashlib.sha256(b).hexdigest()
def write(n,b):
 p=OUT/n;p.parent.mkdir(parents=True,exist_ok=True)
 if not isinstance(b,bytes):b=(json.dumps(b,indent=2)+"\n").encode()
 with p.open("xb") as f:f.write(b)
comparisons={}
for n in ("owner-review.json","owner-review.md","validation.json"):
 a=(OUT/"owner-review-final"/n).read_bytes();b=(OUT/"owner-review-reproduced"/n).read_bytes()
 assert a==b
 comparisons[n]={"sha256":sha(a),"bytes":len(a),"byteIdentical":True}
write("reproducibility.json",comparisons)
packet=json.loads((OUT/"owner-review-final/owner-review.json").read_text())
for p,h in packet["sourceHashes"].items():
 b=(ROOT/p).read_bytes();assert sha(b)==h
 write("inputs/"+p,b)
skills={}
for s in ("owner-authority","baseline-and-git-integrity","gate-slicer","independent-verification",
 "ci-test-orchestration","test-failure-triage","p212-u2-sqlite-native","rahal-dev-loop"):
 a=(ROOT/f".agents/skills/{s}/SKILL.md").read_bytes();b=(ROOT/f".github/skills/{s}/SKILL.md").read_bytes()
 assert a==b;skills[s]=sha(a)
write("skill-mirrors.json",skills)
old=ROOT/"generated-artifacts/p212-u2-row-reader-code-equivalence-20261127"
preserved={}
for line in (old/"SHA256SUMS").read_text().splitlines():
 h,p=line.split("  ",1);assert sha((old/p).read_bytes())==h;preserved[p]=h
write("prior-evidence-preservation.json",{"files":preserved,"verified":len(preserved)})
directive="attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-row-reader-exa_1795812474111.txt"
register="generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.txt"
write("authority-current.txt",(ROOT/directive).read_bytes())
write("authority-register.txt",(ROOT/register).read_bytes())
write("authority-provenance.json",{
 directive:{"sha256":sha((ROOT/directive).read_bytes()),"role":"Current explicit Owner scope; Oracle not accepted, packet only."},
 register:{"sha256":sha((ROOT/register).read_bytes()),"role":"Historical general product decisions, not a verified exact Guard SQL/disposition approval."},
 "unresolvedReferences":"A10 section 6 / A20 section 13 / A21 source references survive in maintained code; no independently authenticated per-definition approval is inferred from those references."})
write("commands-and-results.json",{p.name:json.loads(p.read_text()) for p in OUT.glob("*.json")
 if isinstance(json.loads(p.read_text()),dict) and "command" in json.loads(p.read_text())})
# git diff --check does not inspect new untracked files. Check their synthetic
# additions too, without staging, alternate indexes or modifying Git state.
checks={}
for p in ("scripts/p212/guard-owner-review.ts","scripts/p212/export-guard-owner-review.ts","scripts/p212/guard-owner-review.node.test.ts"):
 cmd=["git","--no-optional-locks","-c","core.fsmonitor=false","-c","core.untrackedCache=false","-c","diff.autoRefreshIndex=false",
      "diff","--no-index","--check","--","/dev/null",p]
 r=subprocess.run(cmd,cwd=ROOT,capture_output=True)
 assert r.returncode==0 and not r.stdout and not r.stderr
 checks[p]={"command":cmd,"exitCode":r.returncode,"stdout":r.stdout.decode(),"stderr":r.stderr.decode()}
write("new-file-whitespace-checks.json",checks)
print(json.dumps({"reproducedFiles":comparisons,"sourceInputs":len(packet["sourceHashes"]),
 "records":len(packet["records"]),"conflicts":packet["sourceConflicts"],"historicalEvidencePreserved":len(preserved)},indent=2))
