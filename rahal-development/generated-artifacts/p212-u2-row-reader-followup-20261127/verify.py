"""Execute only the Owner-approved bounded checks, preserving each result."""
import json, subprocess, sys
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[1]
OLD=ROOT/"generated-artifacts/p212-u2-row-reader-cleanup-20261127"
oldrel=str(OLD.relative_to(ROOT));newrel=str(OUT.relative_to(ROOT))
def run(label,cmd,expected=0):
    r=subprocess.run([sys.executable,"-B",str(OUT/"evidence.py"),"run",label,*cmd],cwd=ROOT)
    receipt=json.loads((OUT/(label+".json")).read_text())
    if receipt["exitCode"]!=expected:
        raise SystemExit("STOP: retain and triage "+label+" before any retry")
def prior(name,label=None):
    cmd=json.loads((OLD/(name+".json")).read_text())["command"]
    cmd=[v.replace(oldrel,newrel) for v in cmd]
    run(label or name,cmd)
prior("source-bindings-final")
prior("focused-pure-tests")
prior("native-fixture-final-build")
run("native-fixture-tests",[newrel+"/lifecycle-final.elf"])
prior("reader-compile")
prior("combined-compile")
with (OUT/"typecheck.mjs").open("xb") as f:f.write((OLD/"typecheck.mjs").read_bytes())
prior("changed-types")
prior("diff-check")
run("scoped-manifest-create",["python3","-B","scripts/rahal_source_manifest.py","create",
 "--output",newrel+"/scoped-working-snapshot.json",
 "--scope","artifacts/rahal/lib/rawEvidence/persistence",
 "--scope","scripts/p212/allocation-inventory-a402.mjs",
 "--scope",".agents/skills","--scope",".github/skills"])
run("scoped-manifest-verify",["python3","-B","scripts/rahal_source_manifest.py","verify",
 "--manifest",newrel+"/scoped-working-snapshot.json"])
