"""Read-only integrity check and derived design assets. No product/test execution."""
import hashlib
import html
import json
import re
from pathlib import Path

root=Path.cwd()
out=root/"docs/health-v9-native-qualification"
candidate=root/"docs/health-v9-final-temporal-implementation/b"
accepted=root/"docs/health-v9-runtime-diff-review/corrected-review/b"
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
baseline=json.loads((accepted.parent/"manifest.json").read_text())["hashBefore"]
original=json.loads((root/"docs/health-v9-final-temporal-implementation/manifest.json").read_text())
approved=json.loads((out/"occurrence-correction-manifest.json").read_text())
stop=json.loads((out/"extended-stop-manifest.json").read_text())
expected={e["file"]:e["afterSha256"] for e in original["changedFiles"]}
expected.update({e["file"]:e["afterSha256"] for e in approved["candidateCorrections"]})
assert all((root/p).is_file() and sha(root/p)==h for p,h in baseline.items())
assert all(sha(candidate/p)==h for p,h in expected.items())
assert all(sha(candidate/p)==(sha(accepted/p) if (accepted/p).is_file() else h)
           for p,h in baseline.items() if (candidate/p).is_file() and p not in expected)
assert all(sha(root/e["file"])==e["sha256"] for e in stop["qualificationSources"])
assert all(sha(out/(e["name"]+".log"))==e["rawLogSha256"] and
           sha(out/(e["name"]+".json"))==e["jsonSha256"] for e in stop["attempts"])

def inline(s):
    s=html.escape(s)
    s=re.sub(r"`([^`]+)`",r"<code>\1</code>",s)
    return re.sub(r"\*\*([^*]+)\*\*",r"<strong>\1</strong>",s)

lines=(out/"LEASED-CLIENT-RECOVERY-DESIGN.md").read_text().splitlines()
parts=[]
i=0
while i<len(lines):
    line=lines[i]
    if not line.strip():
        i+=1
        continue
    if line.startswith("#"):
        n=len(line)-len(line.lstrip("#"))
        parts.append(f"<h{n}>{inline(line[n:].strip())}</h{n}>")
        i+=1
    elif line.startswith("|"):
        rows=[]
        while i<len(lines) and lines[i].startswith("|"):
            cells=[c.strip() for c in lines[i].strip("|").split("|")]
            if not all(re.fullmatch(r":?-+:?",c) for c in cells):
                rows.append(cells)
            i+=1
        parts.append('<div class="table"><table>')
        for rowno,row in enumerate(rows):
            tag="th" if rowno==0 else "td"
            parts.append("<tr>"+"".join(f"<{tag}>{inline(c)}</{tag}>" for c in row)+"</tr>")
        parts.append("</table></div>")
    elif line.startswith("    "):
        block=[]
        while i<len(lines) and lines[i].startswith("    "):
            block.append(lines[i][4:])
            i+=1
        parts.append("<pre>"+html.escape("\n".join(block))+"</pre>")
    else:
        paragraph=[]
        while i<len(lines) and lines[i].strip() and not lines[i].startswith(("#","|","    ")):
            paragraph.append(lines[i])
            i+=1
        parts.append("<p>"+inline(" ".join(paragraph))+"</p>")

document="""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
<title>Health V9 leased-client recovery — review-only design</title>
<style>body{margin:0;background:#f3f5f7;color:#17212b;font:15px/1.65 system-ui,sans-serif}
main{max-width:1080px;margin:30px auto;padding:36px;background:#fff;border-top:6px solid #31566d}
h1{font-size:28px;line-height:1.3;margin-top:0}h2{font-size:21px;margin-top:36px;border-bottom:1px solid #ddd}
h3{font-size:17px}p{margin:14px 0}code{background:#eef2f5;padding:1px 4px;font-size:13px;overflow-wrap:anywhere}
pre{padding:18px;background:#eef2f5;overflow:auto}.table{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px}
th,td{border:1px solid #dbe0e4;padding:10px;text-align:left;vertical-align:top}th{background:#eef2f5}
@media(max-width:700px){main{margin:0;padding:20px}h1{font-size:24px}}</style><main>"""
document+="".join(parts)+"</main></html>\n"
output=out/"LEASED-CLIENT-RECOVERY-DESIGN.html"
output.write_text(document)
manifest={
    "classification":"REVIEW-ONLY DESIGN — NOT IMPLEMENTED / HEALTH OPEN",
    "protectedFileCount":len(baseline),"modifiedProtectedFiles":[],
    "candidateLedgerVerifiedFiles":len(expected),"candidateChanges":[],
    "inheritedCandidateChanges":[],"qualificationSourcesUnchanged":True,
    "retainedFailedReceiptsUnchanged":True,
    "calculatorSha256":sha(candidate/"artifacts/api-server/src/lib/healthEngine.ts"),
    "testCommandsExecuted":False,"sqlExecuted":False,"migrationsExecuted":False,
    "workflowRestarted":False,"appliedToMain":False,"providerQualified":False,
    "implementationAuthorized":False,"healthClosed":False,"taskComplete":False,
    "separateOpenBoundary":"shared-pool idle error ownership must be separately reviewed",
    "assets":[{"file":str(p.relative_to(root)),"sha256":sha(p)} for p in
              [out/"LEASED-CLIENT-RECOVERY-DESIGN.md",output,Path(__file__)]],
}
(out/"leased-client-design-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
print(json.dumps({k:v for k,v in manifest.items() if k!="assets"},indent=2))