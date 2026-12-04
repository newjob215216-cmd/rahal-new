"""Package inspected evidence, not unrelated full payload caches."""
import json
from pathlib import Path
import runpy
import zipfile

OUT=Path(__file__).resolve().parent
u=runpy.run_path(str(OUT/"inspect.py"))
sha=u["sha"];write=u["write"];save=u["save"]
p=json.loads((OUT/"preservation.json").read_text())
assert p["startingGit"]==p["endingGit"]
assert p["sourceInputsUnchanged"]==4763 and p["historicalInputsUnchanged"]==3179
assert p["gitMetadataUnchanged"] and p["reflogsUnchanged"]
report=(OUT/"REPORT.md").read_text()
before=json.loads((OUT/"before.json").read_text())
assert all(h in report for h in before["f01Hashes"].values())
assert all(v["sha256"] in report for v in json.loads((OUT/"skills.json").read_text()).values())
assert before["git"]["index"] in report and before["git"]["tree"] in report
assert sha((OUT/"authority/ODR.txt").read_bytes())==sha((OUT/"candidate-texts/689ea4577b45bbba7cae6b0d3c1f8767bc05b59dd5326038bd8814234bfc39db.txt").read_bytes())
save("PDF-text-comparison.json",{"ODRExtractedTextByteEqual":True,
    "ODRPDFSHA256":sha((OUT/"authority/ODR.pdf").read_bytes()),
    "ODRTextSHA256":sha((OUT/"authority/ODR.txt").read_bytes()),
    "LOCKSTEPPDFSHA256":sha((OUT/"authority/LOCKSTEP.pdf").read_bytes()),
    "LOCKSTEPTextSHA256":sha((OUT/"authority/LOCKSTEP.txt").read_bytes()),
    "purpose":"Byte and originating uploaded-member association only; no new cryptographic trust or Owner approval asserted"})
docs=json.loads((OUT/"content-records.json").read_text())
save("decoded-document-index.json",[{k:v[k] for k in
    ["sha256","firstPath","bytes","mode","lineCount","terms"]}|{"matchingLineCount":len(v["matches"])} for v in docs.values()])
logs=[
    ("corpus-search-completed.stdout","/tmp/replit-background-tasks/7e9da865-599b-466e-819e-097a9445bcbb.log"),
    ("supplemental-review-completed.stdout","/tmp/replit-background-tasks/6467b81a-562e-46a0-9ec2-a79fd41c999e.log")]
for name,path in logs:write(name,Path(path).read_bytes())
save("inspection-operation-record.json",{
    "commands":[
      {"operation":"inspect.py begin","outcome":"Completed; exact prior F02 baseline and package verified"},
      {"operation":"inspect.py scan first foreground attempt","outcome":"Stopped at shell 300-second limit; outputs preserved, not claimed complete"},
      {"operation":"inspect.py scan monitored local shell continuation","outcome":"Completed exit0; all discovered corpus products written"},
      {"operation":"review_inputs.py","outcome":"Completed exit0; exact-ID search, NUL, trace, signature names and selected source follow-ups"},
      {"operation":"inspect.py finish","outcome":"Completed; exact preservation assertions and receipts"},
      {"operation":"package_evidence.py","outcome":"Creates and verifies offline audit archive; not an application test"}
    ],
    "incidentalDisplayCorrections":[
      "An optional console-only candidate listing failed due to a missing re import; replaced by the existing collected term fields. No collection input/result changed.",
      "A nonmatching LOCKSTEP PDF text-cache filename was not present; the actual original PDF was read directly and full text delivered instead."
    ],
    "readOnlyGitInvocation":u["GIT"],
    "signatureVerification":"NOT RUN",
    "applicationTests":"NOT RUN","builds":"NOT RUN","applicationRuntime":"NOT RUN",
    "SQLite":"NOT OPENED","network":"NOT USED","gitWrites":"NONE",
    "writes":"Fresh ignored evidence directory only",
    "corpusExport":"All location/hash/mode records, scrubbed candidate excerpts, selected actual authority/source; unrelated full text payload caches withheld"})
excluded={"content-records.json","candidate-ranking.json"}
files=sorted(x for x in OUT.rglob("*") if x.is_file()
    and x.relative_to(OUT).parts[0]!="candidate-texts" and x.name not in excluded)
sums={str(x.relative_to(OUT)):sha(x.read_bytes()) for x in files}
save("SHA256SUMS.json",sums)
write("SHA256SUMS","".join(h+"  "+n+"\n" for n,h in sums.items()).encode())
name="RAHAL_P2.12_F01_PROVENANCE_AND_GENESIS_RECOVERY_AUTHORITY_AUDIT.zip"
with zipfile.ZipFile(OUT/name,"x",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for n in [*sums,"SHA256SUMS.json","SHA256SUMS"]:z.write(OUT/n,n)
with zipfile.ZipFile(OUT/name) as z:
    assert z.testzip() is None
    assert all(sha(z.read(n))==h for n,h in sums.items())
d={"file":str((OUT/name).relative_to(u["ROOT"])),"bytes":(OUT/name).stat().st_size,
    "sha256":sha((OUT/name).read_bytes()),"checksummedEntries":len(sums),
    "manifestSHA256":sha((OUT/"SHA256SUMS.json").read_bytes()),"archiveCRCAndManifestVerified":True,
    "provenance":"PROVENANCE_UNRECOVERABLE","acceptedPositiveBinding":"NOT_FOUND_WITHIN_STATED_SCOPE",
    "F02":"OPEN","U2":"OPEN","publication":"BLOCKED"}
save("delivery.json",d)
print(json.dumps(d,indent=2))
