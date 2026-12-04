from pathlib import Path
import json,hashlib,runpy
OUT=Path(__file__).resolve().parent
t=runpy.run_path("generated-artifacts/p212-u2-integrated-l1-l6-20261129/checks.py")
run=t["run"];run.__globals__["OUT"]=OUT
source=OUT/"before-images/artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c"
b=source.read_bytes()
line="close(source[m.index]);source[m.index]=fds[0];source_count++;source_mask|=1U<<m.index;"
assert b.count(line.encode())==1
program=r'''#include <stdio.h>
static unsigned attempts;
static int inert_close(int fd){(void)fd;attempts++;return -1;}
#define close inert_close
int main(void){
 int source[]={17},fds[]={18};struct {unsigned index;}m={0};
 unsigned source_count=0,source_mask=0;
EXACT_SOURCE_STATEMENT
 printf("{\"scope\":\"ACTUAL_BEFORE_STATEMENT_INERT_CLOSE\","
 "\"closeReturn\":-1,\"attempts\":%u,\"publishedDescriptor\":%d,"
 "\"sourceCount\":%u,\"sourceMask\":%u,\"actorOrSQLiteExecution\":false}\n",
 attempts,source[0],source_count,source_mask);
 return !(attempts==1&&source[0]==18&&source_count==1&&source_mask==1);
}
'''.replace("EXACT_SOURCE_STATEMENT",line)
path=OUT/"before-close-witness.c"
with path.open("x") as f:f.write(program)
receipt={"beforeSourceSHA256":hashlib.sha256(b).hexdigest(),"exactStatement":line,
 "statementSHA256":hashlib.sha256(line.encode()).hexdigest(),"changedStatementBytes":False,
 "JSHelperFailure":"before-close-counterexample.stderr; C unsigned literal is not JavaScript syntax",
 "classification":"Owned inert C replay of actual pre-edit statement, not original actor execution"}
with (OUT/"before-close-witness-provenance.json").open("x") as f:json.dump(receipt,f,indent=2)
r=run("compile-before-c-witness",["cc","-std=c11","-O2","-Wall","-Wextra","-Werror",str(path),"-o",str(OUT/"before-close-witness")])
if not r.returncode:r=run("before-c-witness",[str(OUT/"before-close-witness")])
raise SystemExit(r.returncode)
