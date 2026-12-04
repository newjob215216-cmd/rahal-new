"""Only the scoped, Owner-authorized local checks."""
import sys,json,subprocess
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[1]
OLD=ROOT/"generated-artifacts/p212-u2-row-reader-followup-20261127"
oldrel=str(OLD.relative_to(ROOT));newrel=str(OUT.relative_to(ROOT))
def run(label,cmd,expected=0):
    subprocess.run([sys.executable,"-B",str(OUT/"evidence.py"),"run",label,*cmd],cwd=ROOT)
    r=json.loads((OUT/(label+".json")).read_text())
    if r["exitCode"]!=expected:raise SystemExit("STOP: preserve and triage "+label+" before retry")
def prior(label):
    cmd=json.loads((OLD/(label+".json")).read_text())["command"]
    run(label,[v.replace(oldrel,newrel) for v in cmd])
prior("source-bindings-final")
prior("native-fixture-final-build")
run("native-fixture-tests",[newrel+"/lifecycle-final.elf"])
prior("focused-pure-tests")
prior("reader-compile")
prior("combined-compile")
with (OUT/"typecheck.mjs").open("xb") as f:f.write((OLD/"typecheck.mjs").read_bytes())
prior("changed-types")
prior("diff-check")
prior("scoped-manifest-create")
prior("scoped-manifest-verify")

# Negative control restores only the overly broad equality in an ignored copy.
source=(ROOT/"artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c").read_text()
original="int sameEvaluationError=rc==evaluation||rc==(evaluation&255)||evaluation==(rc&255);"
assert source.count(original)==1
mutant=source.replace(original,"int sameEvaluationError=(rc&255)==(evaluation&255);")
p=OUT/"broad-primary-mutant.c"
with p.open("x") as f:f.write(mutant)
cmd=json.loads((OUT/"native-fixture-final-build.json").read_text())["command"]
cmd[cmd.index("-o")+1]=str(OUT/"broad-primary-mutant.elf")
cmd+=['-DROW_READER_SOURCE="'+str(p)+'"','-I','artifacts/rahal/lib/rawEvidence/persistence']
run("broad-primary-mutant-compile",cmd)
run("broad-primary-mutant-negative",[str(OUT/"broad-primary-mutant.elf")],-6)
