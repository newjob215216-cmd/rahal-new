"""Fault-injected source copies; maintained sources are never overwritten."""
import json, subprocess, sys
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[1]
src=(ROOT/"artifacts/rahal/lib/rawEvidence/persistence/catalogReaderA28.node.c").read_text()
base=json.loads((OUT/"native-fixture-final-build.json").read_text())["command"]
def run(label,cmd,expected):
    subprocess.run([sys.executable,"-B",str(OUT/"evidence.py"),"run",label,*cmd],cwd=ROOT)
    r=json.loads((OUT/(label+".json")).read_text())
    assert r["exitCode"]==expected,(label,r["exitCode"])
variants={
 "duplicate-evaluation-error":src.replace(
   "rc!=SQLITE_OK&&(!evaluationFailed||(rc&255)!=(evaluation&255))&&",
   "rc!=SQLITE_OK&&"),
 "missing-postcheck":src.replace(
   '  if(!aborting&&(!consistent(s)||s->failed||s->state!=4||s->stmt)){\n'
   '    fail(c,s,"A28_READER_NOT_COMPLETED");return;\n  }\n',""),
}
for name,code in variants.items():
    assert code!=src
    p=OUT/(name+".c")
    with p.open("x") as f:f.write(code)
    cmd=list(base)
    cmd[cmd.index("-o")+1]=str(OUT/(name+".elf"))
    cmd+=['-DROW_READER_SOURCE="'+str(p)+'"']
    cmd+=["-I","artifacts/rahal/lib/rawEvidence/persistence"]
    run(name+"-compile",cmd,0)
    run(name+"-negative",[str(OUT/(name+".elf"))],-6)
