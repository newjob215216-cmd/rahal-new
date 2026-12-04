"""Fresh Wave 2 receipts; reuse the existing v2 manifest, never Git writes."""
from pathlib import Path
import json
import sys
import hashlib
import datetime
OLD = Path("/home/runner/workspace/generated-artifacts/p212-u2-integrated-repair-20261126")
sys.path.insert(0, str(OLD))
import evidence as prior
prior.O = Path(__file__).resolve().parent
R, O = prior.R, prior.O
save, js, sha, git, run, identity = prior.save, prior.js, prior.sha, prior.git, prior.run, prior.identity

def capture(phase):
    js(phase+"-identity.json", identity())
    for name,args in [
        ("working.diff",["diff","--binary","--no-ext-diff","--no-textconv"]),
        ("staged.diff",["diff","--cached","--binary","--no-ext-diff","--no-textconv"]),
        ("refs.txt",["show-ref"]),("index-entries.bin",["ls-files","--stage","-z"]),
        ("index-flags.txt",["ls-files","-v"]),("untracked.bin",["ls-files","--others","--exclude-standard","-z"]),
        ("graph.txt",["log","--all","--reflog","--format=%H %P"]),
    ]: save(phase+"-"+name,git(*args))
    files=prior.manifest(phase)
    if phase=="before":
        for name in files:
            if name.startswith("artifacts/rahal/lib/rawEvidence/persistence/") and (R/name).is_file():
                save("before-images/"+name,(R/name).read_bytes())
        existing=json.loads((OLD/"SOURCE_HASHES.json").read_text())
        eleven={r["path"]:r["after_sha256"] for r in existing}
        assert len(eleven)==11 and all(sha((R/p).read_bytes())==h for p,h in eleven.items())
        js("preserved-eleven.json",eleven)
        archives=json.loads((OLD/"historical-packages.json").read_text())
        receipt=json.loads((OLD/"PACKAGE_RECEIPT.json").read_text())
        archives[receipt["path"]]=receipt["sha256"]
        assert all(sha((R/p).read_bytes())==h for p,h in archives.items())
        js("historical-packages.json",archives)
        mirrors={p.parent.name:{"canonical":sha(p.read_bytes()),
             "mirror":sha((R/".github/skills"/p.parent.name/"SKILL.md").read_bytes())}
             for p in sorted((R/".agents/skills").glob("*/SKILL.md"))}
        assert len(mirrors)==8 and all(v["canonical"]==v["mirror"] for v in mirrors.values())
        js("skill-mirrors.json",mirrors)
        authority=["replit.md","AGENTS.md",
            "attached_assets/Pasted--OWNER-DIRECTIVE-RAHAL-P2-12-U2-WAVE-2-Local-Metadata-A_1795667212384.txt",
            "generated-artifacts/p212-readiness-audit-20261126/authority/P2.12_LOCKSTEP_v1.0.txt",
            "generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.txt"]
        js("authority-bindings.json",{p:sha((R/p).read_bytes()) for p in authority})
    print(json.dumps({"phase":phase,"identity":identity(),"source_files":len(files)},indent=2))
if __name__=="__main__":capture(sys.argv[1])
