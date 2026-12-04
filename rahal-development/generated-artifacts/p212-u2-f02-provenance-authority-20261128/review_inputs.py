"""Complete the offline inspection; source/package consumers are never launched."""
import collections
import functools
import gzip
import io
import json
from pathlib import Path
import re
import runpy
import subprocess
import tarfile
import zipfile

OUT=Path(__file__).resolve().parent
u=runpy.run_path(str(OUT/"inspect.py"))
ROOT=u["ROOT"]; sha=u["sha"]; save=u["save"]; write=u["write"]; git=u["git"]; safe=u["safe"]
items=json.loads((OUT/"corpus-items.json").read_text())
records=json.loads((OUT/"content-records.json").read_text())
failures=json.loads((OUT/"coverage-failures.json").read_text())
aliases=collections.defaultdict(list)
for row in items:aliases[row["sha256"]].append(row["path"])

def preferred(h):
    return min(aliases[h],key=lambda p:(p.startswith("git:"),p.count("!/"),len(p)))

@functools.lru_cache(maxsize=4)
def container(path):
    data=read(path)
    return data

def read(path):
    if path.startswith("git:"):
        return git("cat-file","blob",path.split(":",2)[1])
    if "!/" not in path:return (ROOT/path).read_bytes()
    parent,member=path.rsplit("!/",1)
    data=container(parent)
    if parent.lower().endswith(".zip"):
        with zipfile.ZipFile(io.BytesIO(data)) as z:return z.read(member)
    if parent.lower().endswith((".tar",".tar.gz",".tgz")):
        with tarfile.open(fileobj=io.BytesIO(data),mode="r:*") as t:
            f=t.extractfile(member)
            if f:return f.read()
    if parent.lower().endswith(".gz"):return gzip.decompress(data)
    raise ValueError("Unsupported inspected container "+parent)

def scrub(s):
    s=safe(s)
    # Deliver relevant evidence, never incidental credential-bearing log lines.
    if re.search(r'''(?i)(?:\b(?:[A-Z0-9_]*(?:SECRET|PASSWORD|API_KEY|DATABASE_URL)|access_token|refresh_token|authorization|set-cookie|cookie)\b["']?\s*[:=])''',s):
        return "[REDACTED: potential credential assignment; input hash/location retained]"
    s=re.sub(r"([a-z][a-z0-9+.-]*://)[^/\s]+:[^/\s]+@",r"\1[REDACTED]@",s,flags=re.I)
    return s

approved={}
for name in ["ODR.pdf","ODR.txt","W2.txt","W3.txt","W4I.txt"]:
    approved[sha((OUT/"authority"/name).read_bytes())]=name
draft=sha((OUT/"authority/DRAFT.txt").read_bytes())
current=sha((OUT/"authority/current-directive.txt").read_bytes())
lockstep="bb52054faaff4cb164ab2f7879ad415bc374973acbbd412a8688856191e25e0a"
fixture="9d5bf9466dc4c408075203d7b03f83fe1ddd41b8499f30e6e38202007af75fd9"
register=[]
for h,c in records.items():
    if not c["matches"]:continue
    if h in approved:status="ACCEPTED_GOVERNING_REQUIREMENT_NOT_POSITIVE_GENESIS_BINDING"
    elif h==draft:status="EXPLICIT_UNAPPROVED_PROPOSAL"
    elif h==current:status="CURRENT_OWNER_READ_ONLY_DIRECTIVE_NOT_MECHANISM_APPROVAL"
    elif h==fixture:status="HISTORICAL_SQL_FIXTURE_NOT_STARTUP_AUTHORIZATION"
    else:status="NO_SPECIFIC_GENESIS_RECOVERY_APPROVAL_ESTABLISHED"
    register.append({"sha256":h,"originalOrPreferredLocation":preferred(h),
        "allObservedLocations":aliases[h],"classification":status,
        "positiveSevenBindingAuthorityFound":False,"terms":c["terms"],
        "matchingLines":[{"line":m["line"],"text":scrub(m["text"])} for m in c["matches"]],
        "note":"Text hits and internally signed-looking fixture payloads are not promoted to Owner approval or authenticated current authority."})
save("candidate-register.json",register)
rows=["# All textual search candidates\n\nEvery hit-bearing unique document is listed; repeated locations are in candidate-register.json. "
      "A missing approval is not automatically a draft: its specific applicability is simply not established. "
      "Only explicitly verified governing requirements receive the accepted label, and none grants the missing positive startup binding.\n\n"
      "| SHA-256 | Preferred original/local source | Classification |\n|---|---|---|\n"]
for r in register:
    rows.append("| `"+r["sha256"]+"` | `"+r["originalOrPreferredLocation"].replace("|","\\|")+"` | "+r["classification"]+" |\n")
write("ALL_CANDIDATES.md","".join(rows).encode())

# Search all scanned unique document bodies for exact target/parent/ledger IDs,
# not just the semantic candidates. Prefer loose byte-identical aliases.
needles=[u["TARGET"],u["PARENT"],"fa07f44e177e62869a8115a092ff2fe7e5660a6c",
         "7b9e641a6b475ec91e0b431fde9e63e7d8fe9465"]
provenance=[]; provenance_errors=[]
for h,c in records.items():
    path=preferred(h)
    try:
        if c["mode"]=="PDF_TEXT_EXTRACTED":
            r=subprocess.run(["pdftotext","-layout","-","-"],input=read(path),capture_output=True,timeout=60)
            if r.returncode:raise ValueError("PDF re-extraction refused")
            text=r.stdout.decode(errors="replace")
        elif c["mode"]!="TEXT_SCANNED":
            raise ValueError("Additional document decoder needed for exact-SHA search")
        else:text=read(path).decode("utf-8-sig",errors="replace")
        found=[]
        for n in needles:
            at=text.find(n)
            if at>=0:found.append({"object":n,"firstOccurrenceLine":text.count("\n",0,at)+1,
                "context":scrub(text[max(0,at-150):at+len(n)+220])})
        if found:provenance.append({"sha256":h,"source":path,"matches":found,
            "classification":"OBSERVED_REFERENCE_NOT_AUTHENTICATED_ACTOR_OR_AUTHORIZATION"})
    except Exception as e:provenance_errors.append({"path":path,"error":str(e)})
save("exact-object-reference-search.json",{"uniqueDocumentsExamined":len(records),
    "matches":provenance,"errors":provenance_errors,
    "interpretation":"Exact ID occurrences in retained receipts/report metadata do not attest write actor or permission."})

# Resolve NUL-delimited filename inventories without changing their original bytes.
nul={}
for r in failures:
    if r.get("error")!="NUL_IN_EXPECTED_TEXT":continue
    h=r["sha256"]
    if h in nul:continue
    data=read(preferred(h));assert sha(data)==h
    text=data.replace(b"\x00",b"\n").decode(errors="replace")
    hits=[{"entry":i,"text":scrub(line)} for i,line in enumerate(text.splitlines(),1) if u["QUERY"].search(line)]
    nul[h]={"path":preferred(h),"bytes":len(data),"sha256":h,
        "mode":"NUL_SEPARATORS_READ_AS_ENTRIES","matchingEntries":hits,
        "classification":"PATH_OR_INDEX_INVENTORY_NOT_AUTHORITY_BODY"}
save("nul-inventory-followup.json",nul)

# Fully stream the two oversized historical traces without opening any database.
streams=[]
q=re.compile(rb"genesis|\blineage\b|anti[- ]?rollback|initial[-_ ](?:state|authority)|accepted recovery|repository.?control|owner.?decision.?register|both.{0,100}(?:absent|missing)",re.I)
import hashlib
for r in failures:
    if r.get("error")!="GZIP_EXPANSION_LIMIT":continue
    path=r["path"];h=hashlib.sha256();n=0;tail=b"";hits=[];count=0
    with gzip.open(ROOT/path,"rb") as f:
        while True:
            chunk=f.read(1024*1024)
            if not chunk:break
            h.update(chunk);data=tail+chunk
            for m in q.finditer(data):
                if m.end()<=len(tail):continue
                count+=1
                if len(hits)<20:hits.append({"expandedByteOffset":n-len(tail)+m.start(),
                    "context":scrub(data[max(0,m.start()-80):m.end()+160].decode(errors="replace"))})
            n+=len(chunk);tail=data[-512:]
    streams.append({"path":path,"compressedSHA256":u["digest"](ROOT/path),"expandedSHA256":h.hexdigest(),
        "expandedBytes":n,"scan":"COMPLETE_STREAM_ASCII_AUTHORITY_TERMS_WITH_512_BYTE_OVERLAP",
        "totalMatches":count,"first20Contexts":hits,
        "limit":"Not a semantic JSON parse or translation of non-ASCII authority statements"})
save("oversized-trace-followup.json",streams)

# Detached/signature filename discovery in every decoded unique container.
signatures=[]
for h in json.loads((OUT/"archive-aliases.json").read_text()):
    path=preferred(h)
    if not path.lower().endswith((".zip",".tar",".tar.gz",".tgz")):continue
    try:
        data=read(path)
        if path.lower().endswith(".zip"):
            with zipfile.ZipFile(io.BytesIO(data)) as z:names=z.namelist()
        else:
            with tarfile.open(fileobj=io.BytesIO(data),mode="r:*") as t:names=t.getnames()
        found=[n for n in names if re.search(r"\.(?:sig|asc|jws|p7s)$",n,re.I)]
        if found:signatures.append({"archive":path,"sha256":h,"matchingMemberNames":found,
            "status":"NAME_ONLY_NOT_TRUSTED_OR_VERIFIED"})
    except Exception as e:
        signatures.append({"archive":path,"sha256":h,"error":str(e)})
save("detached-signature-name-discovery.json",signatures)

# Complete current connected source inputs and exact numbered excerpts.
base="artifacts/rahal/lib/rawEvidence/persistence/"
ranges={"inspectionLeaseA27.node.c":[(134,170)],
    "inspectionGuardianA27.node.c":[(182,231),(411,428),(643,695),(794,854)],
    "bootstrapJournalA403.node.h":[(303,356),(457,552),(567,627)],
    "localMetadataA422.node.h":[(138,249)],
    "recoveryHandoffWave4.node.h":[(1,69)],
    "sourcePolicyA40.node.h":[(74,91)],
    "resourceEnvelopeA40.node.h":[(44,65)]}
excerpt=[]
for n,rs in ranges.items():
    data=(ROOT/base/n).read_bytes();write("source/"+base+n,data)
    ls=data.decode().splitlines()
    for a,b in rs:
        excerpt.append("\n===== "+base+n+":"+str(a)+"-"+str(b)+" =====\n")
        excerpt.extend(f"{i}: {ls[i-1]}\n" for i in range(a,min(b,len(ls))+1))
write("current-production-excerpts.txt","".join(excerpt).encode())
checkpoint=[]
for p in (ROOT/".git/logs").rglob("*"):
    if p.is_file():
        for i,line in enumerate(p.read_text(errors="replace").splitlines(),1):
            if needles[2] in line or needles[3] in line:
                checkpoint.append({"path":str(p.relative_to(ROOT)),"line":i,"text":safe(line)})
save("checkpoint-ref-reflog-rows.json",checkpoint)
for label in ["target","parent","ledger","previous-ledger"]:
    path=OUT/"git-objects"/(label+".commit")
    if path.is_file():assert sha(path.read_bytes())==json.loads((OUT/"commit-objects.json").read_text())[label]["rawObjectSHA256"]
pdf=ROOT/"generated-artifacts/p212-readiness-audit-20261126/authority/P2.12_LOCKSTEP_v1.0.pdf"
assert u["digest"](pdf)==lockstep
write("authority/LOCKSTEP.pdf",pdf.read_bytes())
r=subprocess.run(["pdftotext","-layout",str(pdf),"-"],capture_output=True,timeout=60)
assert r.returncode==0
write("authority/LOCKSTEP.txt",r.stdout)
save("followup-summary.json",{"NULInventoryOccurrences":sum(r.get("error")=="NUL_IN_EXPECTED_TEXT" for r in failures),
    "NULUniqueBodiesRead":len(nul),"oversizedTracesFullyStreamed":len(streams),
    "remainingUnreadEmptyArchive":"rahal-probe-only-linux-x64 (2).tar.gz: zero bytes, not a usable authority body",
    "exactCommitReferenceSearchErrors":provenance_errors,
    "candidateRecords":len(register),"allCandidatesHavePositiveBinding":False,
    "positiveAcceptedGenesisRecoveryBindingFound":False,
    "detachedSignatureNameFindings":len(signatures),
    "network":"NOT USED","signatureVerification":"NOT INVOKED; no trusted Genesis/Recovery verification root supplied",
    "fullCandidateTextCache":"Not included in delivery: unrelated payloads are unnecessary. All input hashes/locations, scrubbed matching excerpts and selected original authority records are delivered."})
print(json.dumps(json.loads((OUT/"followup-summary.json").read_text()),indent=2))
