"""Offline evidence inspection only; exclusive writes within this new ignored directory."""
import collections
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import runpy
import subprocess
import sys
import tarfile
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

ROOT = Path.cwd()
OUT = Path(__file__).resolve().parent
PRIOR = ROOT / "generated-artifacts/p212-u2-f02-readonly-20261128"
F01 = ROOT / "generated-artifacts/p212-u2-f01-ceiling-correction-20261128"
TARGET = "b47a7d4fcd8fb4a3c8041f07ec7f08e23431b2e5"
PARENT = "36cd603c75dbfaad1b19e5d3d118af932c2d43db"
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
MAX = 64 * 1024 * 1024
ARCHIVE_MAX = 128 * 1024 * 1024
TEXT = {".txt", ".md", ".json", ".jsonl", ".yaml", ".yml", ".html", ".htm",
        ".log", ".stdout", ".stderr", ".rst", ".adoc", ".xml", ".csv", ".tsv"}
DOCUMENT = {".pdf", ".doc", ".docx", ".odt", ".rtf", ".pptx", ".xlsx"}
ARCHIVE = {".zip", ".gz", ".tar", ".tgz"}
SKIPDIR = {"node_modules", ".git", "__pycache__", ".cache", ".config",
           ".venv", ".pnpm", ".expo", "dist", "build"}
SENSITIVE = re.compile(r"(^\.env(?:\.|$)|(?:^|[._-])(?:secrets?|credentials?|private.?key|"
                       r"cookies?|session.?store)(?:[._-]|$)|\.(?:sqlite|sqlite3|db|pem|key|p12|pfx)$)", re.I)
QUERY = re.compile(r"genesis|\blineage\b|anti[- ]?rollback|"
    r"(?:both|markers?).{0,100}(?:absent|missing)|"
    r"(?:absent|missing).{0,100}(?:markers?|barrier)|accepted recovery|"
    r"initial[-_ ]state|initial[-_ ]authority|"
    r"owner.?decision.?register|repository.?control|\bRECOVER\b|"
    r"\bA(?:10|20|21)\b.{0,35}(?:§|section)", re.I)

def sha(b): return hashlib.sha256(b).hexdigest()
def digest(p):
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""): h.update(chunk)
    return h.hexdigest()
def write(n, b):
    p = OUT / n
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("xb") as f: f.write(b)
def save(n, d): write(n, (json.dumps(d, indent=2, ensure_ascii=False) + "\n").encode())
def git(*a):
    r = subprocess.run(GIT + list(a), capture_output=True, cwd=ROOT)
    if r.returncode: raise RuntimeError((a, r.returncode, r.stderr.decode(errors="replace")))
    return r.stdout
def state():
    return {"branch": git("branch", "--show-current").decode().strip(),
      "head": git("rev-parse", "HEAD").decode().strip(),
      "parent": git("rev-parse", "HEAD^").decode().strip(),
      "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
      "index": digest(ROOT / ".git/index"),
      "staged": git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv").decode(),
      "flags": sha(git("ls-files", "-v")),
      "refs": git("for-each-ref", "--format=%(refname) %(objectname) %(symref)").decode()}
def hashes(names): return {n: digest(ROOT/n) if (ROOT/n).is_file() else None for n in names}
def metadata():
    ps = [ROOT/".git/HEAD", ROOT/".git/index", ROOT/".git/packed-refs"]
    for d in [ROOT/".git/logs", ROOT/".git/refs"]:
        ps += [p for p in d.rglob("*") if p.is_file()]
    return {str(p.relative_to(ROOT)): digest(p) for p in ps if p.is_file()}
def safe(s):
    s = re.sub(r"(https?://)[^\s/@]+:[^\s/@]+@", r"\1[REDACTED]@", s)
    s = re.sub(r"(?i)(Bearer\s+)[A-Za-z0-9._-]+", r"\1[REDACTED]", s)
    s = re.sub(r"\b(?:github_pat_[A-Za-z0-9_]+|gh[pousr]_[A-Za-z0-9_]+)\b", "[REDACTED]", s)
    return s

def begin():
    prior = json.loads((PRIOR/"before.json").read_text())
    s = state()
    assert s == prior["git"], "Preserve and reconcile unexpected live Git state; do not recreate baseline"
    assert not git("status", "--porcelain=v1", "-uall")
    assert hashes(prior["sourceHashes"]) == prior["sourceHashes"]
    archive = PRIOR/"RAHAL_P2.12_U2_F02_READ_ONLY_STARTUP_RECOVERY_AUDIT.zip"
    assert digest(archive) == "ac4cd51f275346b394f25493a5e53710b26ad5149ec157f3df8f62ef846de70c"
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        sums = json.loads(z.read("SHA256SUMS.json"))
        assert all(sha(z.read(n)) == h for n,h in sums.items())
    hist = json.loads((PRIOR/"historical-hashes.json").read_text())
    hist.update({str(p.relative_to(ROOT)):digest(p) for p in PRIOR.rglob("*") if p.is_file()})
    assert hashes(hist) == hist
    save("historical-hashes.json", hist)
    save("before.json", {"utc":datetime.now(timezone.utc).isoformat(), "git":s,
        "status":git("status","--porcelain=v1","-uall").decode(),
        "untracked":git("ls-files","--others","--exclude-standard").decode(),
        "metadata":metadata(), "sourceHashes":prior["sourceHashes"],
        "f01Hashes":prior["f01Hashes"], "priorPackageSHA256":digest(archive)})
    patch = git("diff","--binary","--full-index","--no-ext-diff","--no-textconv",PARENT,TARGET,"--")
    assert sha(patch) == "65f1542bb640838c2c60489658548903bee42ec97477bbbbe99cb360d2ab889f"
    assert hashes(prior["f01Hashes"]) == prior["f01Hashes"]
    write("F01-complete-preserved.diff",patch)
    for n,args in {
      "refs.txt":("for-each-ref","--format=%(refname) %(objectname) %(symref)"),
      "index-entries.raw":("ls-files","--stage","-z"),
      "index-flags.raw":("ls-files","-v"),
      "staged.diff":("diff","--cached","--binary","--no-ext-diff","--no-textconv"),
      "unstaged.diff":("diff","--binary","--no-ext-diff","--no-textconv"),
      "status.txt":("status","--porcelain=v1","-uall"),
      "untracked.txt":("ls-files","--others","--exclude-standard"),
      "ledger-history.txt":("log","-8","--format=raw","refs/replit/agent-ledger"),
      "all-reachable-commits.txt":("log","--all","--reflog","--format=%H %T %P %aI %cI %s"),
    }.items(): write(n,git(*args))
    skills={}
    for p in sorted((ROOT/".agents/skills").glob("*/SKILL.md")):
        m=ROOT/".github/skills"/p.parent.name/"SKILL.md"
        assert p.read_bytes()==m.read_bytes()
        skills[p.parent.name]={"canonical":str(p.relative_to(ROOT)),"mirror":str(m.relative_to(ROOT)),
                              "sha256":digest(p),"identical":True}
    assert len(skills)==8
    save("skills.json",skills)
    write("authority/current-directive.txt",(ROOT/"attached_assets/Pasted-Continue-from-the-F02-audit-delivery-F02-audit-package-_1795848673882.txt").read_bytes())
    for n in ["ODR.pdf","ODR.txt","W2.txt","W3.txt","W4I.txt","DRAFT.txt"]:
        write("authority/"+n,(PRIOR/"authority"/n).read_bytes())
    objects={}
    for label,ref in [("target",TARGET),("parent",PARENT),("ledger","refs/replit/agent-ledger"),
                      ("previous-ledger","7b9e641a6b475ec91e0b431fde9e63e7d8fe9465")]:
        data=git("cat-file","commit",ref)
        write("git-objects/"+label+".commit",data)
        header=data.split(b"\n\n",1)[0]
        objects[label]={"sha":git("rev-parse",ref).decode().strip(),
            "rawObjectSHA256":sha(data),"signedHeaderPresent":bool(re.search(rb"(?m)^(?:gpgsig|gpgsig-sha256) ",header)),
            "rawHeader":header.decode(),"signatureVerification":"NOT INVOKED: no embedded signature header; no keyserver/network permitted"}
    save("commit-objects.json",objects)
    rows=[]
    for p in (ROOT/".git/logs").rglob("*"):
        if p.is_file():
            for i,line in enumerate(p.read_text(errors="replace").splitlines(),1):
                if TARGET in line or PARENT in line:
                    rows.append({"path":str(p.relative_to(ROOT)),"line":i,"text":safe(line)})
    save("reflog-transition-rows.json",rows)
    timeline={}
    for directory in [F01,PRIOR]:
        for n in ["before.json","preservation.json","delivery.json"]:
            p=directory/n
            if p.is_file():
                timeline[str(p.relative_to(ROOT))]={"sha256":digest(p),"body":json.loads(p.read_text())}
    save("retained-transition-evidence.json",timeline)
    print(json.dumps({"git":s,"sourceInputs":len(prior["sourceHashes"]),"historicalInputs":len(hist),
      "reflogRows":len(rows),"skills":len(skills)},indent=2))

def scan():
    items=[]; contents={}; archives={}; texts={}; failures=[]; excluded=[]; totals=collections.Counter()
    def text_extract(data,suffix):
        if suffix==".pdf":
            r=subprocess.run(["pdftotext","-layout","-","-"],input=data,capture_output=True,timeout=60)
            if r.returncode: raise ValueError("pdftotext exit "+str(r.returncode)+": "+safe(r.stderr.decode(errors="replace")[:500]))
            t=r.stdout.decode(errors="replace")
            if not t.strip():raise ValueError("PDF_NO_EXTRACTABLE_TEXT; no OCR or image interpretation performed")
            return t,"PDF_TEXT_EXTRACTED"
        if suffix==".doc":
            r=subprocess.run(["antiword","-"],input=data,capture_output=True,timeout=60)
            if r.returncode:raise ValueError("antiword exit "+str(r.returncode))
            return r.stdout.decode(errors="replace"),"DOC_TEXT_EXTRACTED"
        if suffix in {".docx",".odt",".pptx",".xlsx"}:
            with zipfile.ZipFile(io.BytesIO(data)) as z:
                ns=[n for n in z.namelist() if (n.startswith(("word/","ppt/slides/","xl/")) and n.endswith(".xml")) or n=="content.xml"]
                ts=[]
                for n in ns:
                    info=z.getinfo(n)
                    if info.file_size>MAX:raise ValueError("XML_DOCUMENT_MEMBER_OVERSIZE")
                    ts.append("\n"+n+"\n"+" ".join(ET.fromstring(z.read(n)).itertext()))
                return "\n".join(ts),"OFFICE_XML_TEXT_EXTRACTED"
        if suffix==".rtf":
            raise ValueError("RTF_DECODER_UNAVAILABLE; not silently treated as plain text")
        if b"\x00" in data[:8192]:raise ValueError("NUL_IN_EXPECTED_TEXT")
        return data.decode("utf-8-sig",errors="replace"),"TEXT_SCANNED"
    def consume(data,name,depth=0):
        suffix=Path(name.split("!/" )[-1]).suffix.lower()
        h=sha(data); row={"path":name,"bytes":len(data),"sha256":h,"depth":depth};items.append(row)
        if suffix in ARCHIVE:
            if depth>=12:row["mode"]="DEPTH_LIMIT";failures.append(row.copy());return
            if h in archives:
                row["mode"]="ARCHIVE_DUPLICATE_CONTENT";row["sameContentAs"]=archives[h];return
            archives[h]=name;row["mode"]="ARCHIVE_ENUMERATED";totals["uniqueArchives"]+=1
            print("ARCHIVE",totals["uniqueArchives"],name,flush=True)
            try:
                if suffix==".zip":
                    with zipfile.ZipFile(io.BytesIO(data)) as z:
                        infos=z.infolist();row["members"]=len(infos)
                        if len(infos)>200000:raise ValueError("ARCHIVE_ENTRY_COUNT_LIMIT")
                        for info in infos:
                            if info.is_dir():continue
                            child=info.filename
                            if Path(child).suffix.lower() not in TEXT|DOCUMENT|ARCHIVE:
                                totals["archiveNonDocumentMembersExcluded"]+=1;continue
                            if SENSITIVE.search(Path(child).name):
                                excluded.append({"path":name+"!/"+child,"mode":"SENSITIVE_FILENAME_NOT_OPENED"});continue
                            limit=ARCHIVE_MAX if Path(child).suffix.lower() in ARCHIVE else MAX
                            if info.file_size>limit:
                                failures.append({"path":name+"!/"+child,"bytes":info.file_size,"mode":"MEMBER_SIZE_LIMIT"});continue
                            try:consume(z.read(info),name+"!/"+child,depth+1)
                            except Exception as e:failures.append({"path":name+"!/"+child,"error":safe(str(e))})
                elif suffix in {".tar",".tgz"} or name.lower().endswith(".tar.gz"):
                    with tarfile.open(fileobj=io.BytesIO(data),mode="r:*") as t:
                        for info in t:
                            if not info.isfile():continue
                            child=info.name
                            if Path(child).suffix.lower() not in TEXT|DOCUMENT|ARCHIVE:
                                totals["archiveNonDocumentMembersExcluded"]+=1;continue
                            if SENSITIVE.search(Path(child).name):
                                excluded.append({"path":name+"!/"+child,"mode":"SENSITIVE_FILENAME_NOT_OPENED"});continue
                            limit=ARCHIVE_MAX if Path(child).suffix.lower() in ARCHIVE else MAX
                            if info.size>limit:
                                failures.append({"path":name+"!/"+child,"bytes":info.size,"mode":"MEMBER_SIZE_LIMIT"});continue
                            f=t.extractfile(info)
                            if f:consume(f.read(limit+1),name+"!/"+child,depth+1)
                else:
                    with gzip.GzipFile(fileobj=io.BytesIO(data)) as g:child=g.read(MAX+1)
                    if len(child)>MAX:raise ValueError("GZIP_EXPANSION_LIMIT")
                    consume(child,name+"!/"+Path(name).stem,depth+1)
            except Exception as e:
                row["error"]=safe(str(e));failures.append(row.copy())
            return
        if h in contents:
            row["mode"]="DUPLICATE_CONTENT_SCANNED";row["sameContentAs"]=contents[h]["firstPath"]
            return
        try:
            text,mode=text_extract(data,suffix)
            hits=[{"line":i,"text":safe(line[:3000])} for i,line in enumerate(text.splitlines(),1) if QUERY.search(line)]
            c={"firstPath":name,"bytes":len(data),"sha256":h,"mode":mode,
                "lineCount":len(text.splitlines()),"matches":hits,"approval":"NOT_ESTABLISHED_BY_SEARCH",
                "terms":{k:len(re.findall(v,text,re.I)) for k,v in {
                    "genesis":r"\bgenesis\b","lineage":r"\blineage\b","recovery":r"\brecover(?:y)?\b",
                    "antiRollback":r"anti[- ]?rollback","proposal":r"propos(?:ed|al)|awaiting owner",
                    "issuer":r"\bissuer\b","bothAbsent":r"both.{0,100}(?:absent|missing)",
                    "initialAuthority":r"initial[- ](?:state|authority)","signature":r"signed|signature|authenticated"}.items()}}
            contents[h]=c;row["mode"]=mode
            totals["uniqueDocumentsScanned"]+=1
            if hits:
                texts[h]=text
                dest=OUT/"candidate-texts"/(h+".txt")
                body=safe(text).encode()
                if dest.exists():
                    assert dest.read_bytes()==body, "Preserve earlier evidence; differing extraction requires reconciliation"
                else:write("candidate-texts/"+h+".txt",body)
            if totals["uniqueDocumentsScanned"] % 250 == 0:
                print("DOCUMENTS",totals["uniqueDocumentsScanned"],name,flush=True)
        except Exception as e:
            row["mode"]="DOCUMENT_NOT_DECODED";row["error"]=safe(str(e));failures.append(row.copy())
    for d,ds,fs in os.walk(ROOT):
        base=Path(d)
        ds[:]=[n for n in ds if n not in SKIPDIR and not (base/n).is_symlink()
               and base/n!=OUT and not (base==ROOT and n==".local")]
        for n in sorted(fs):
            p=base/n
            if p.is_symlink():
                excluded.append({"path":str(p.relative_to(ROOT)),"mode":"SYMLINK_NOT_FOLLOWED"});continue
            suffix=p.suffix.lower()
            if suffix not in TEXT|DOCUMENT|ARCHIVE:continue
            if SENSITIVE.search(n):
                excluded.append({"path":str(p.relative_to(ROOT)),"mode":"SENSITIVE_FILENAME_NOT_OPENED"});continue
            limit=ARCHIVE_MAX if suffix in ARCHIVE else MAX
            if p.stat().st_size>limit:
                failures.append({"path":str(p.relative_to(ROOT)),"bytes":p.stat().st_size,"mode":"FILE_SIZE_LIMIT"});continue
            try:consume(p.read_bytes(),str(p.relative_to(ROOT)))
            except Exception as e:failures.append({"path":str(p.relative_to(ROOT)),"error":safe(str(e))})
    # Task plan records are local project records, not dependency tooling or approval.
    for p in sorted((ROOT/".local/tasks").glob("*.md")):
        consume(p.read_bytes(),str(p.relative_to(ROOT)))
    # Inspect retained referenced/reflog-reachable documentation blobs offline.
    raw=git("rev-list","--objects","--all","--reflog")
    write("git-reachable-object-names.txt",raw)
    selected=[]
    for line in raw.decode(errors="replace").splitlines():
        fields=line.split(" ",1)
        if len(fields)!=2:continue
        oid,name=fields
        if Path(name).suffix.lower() not in TEXT|DOCUMENT:continue
        if not re.search(r"(owner|authority|decision|genesis|lineage|recover|frozen|specification|p2.?12)",name,re.I):continue
        if SENSITIVE.search(Path(name).name):continue
        selected.append((oid,name))
    for oid,name in selected:
        size=int(git("cat-file","-s",oid))
        if size>MAX:
            failures.append({"path":"git:"+oid+":"+name,"bytes":size,"mode":"GIT_BLOB_SIZE_LIMIT"});continue
        consume(git("cat-file","blob",oid),"git:"+oid+":"+name)
    # Preserve original-to-duplicate location aliases; archive contents are
    # parsed once per SHA256, never restored or extracted over the workspace.
    save("corpus-items.json",items)
    save("content-records.json",contents)
    save("archive-aliases.json",archives)
    save("coverage-failures.json",failures)
    save("excluded-inputs.json",excluded)
    save("coverage.json",{"utc":datetime.now(timezone.utc).isoformat(),"counts":dict(totals),
        "itemOccurrences":len(items),"candidateDocuments":len(texts),"documentFailures":len(failures),
        "explicitlyExcludedInputs":len(excluded),"retainedGitDocBlobsSelected":len(selected),
        "scope":"Entire workspace walk excluding tooling/dependencies/cache/private inputs; .local/tasks separately; relevant locally reachable Git documentation blobs",
        "documentExtensions":sorted(TEXT|DOCUMENT),"archiveExtensions":sorted(ARCHIVE),
        "deduplication":"Full SHA256 of input bytes, with every encountered location recorded; identical archives recursively parsed only once",
        "limits":{"documentBytes":MAX,"archiveBytes":ARCHIVE_MAX,"nestedDepth":12,"zipMembers":200000},
        "excludedDirectories":sorted(SKIPDIR|{".local (except tasks)","current audit output"}),
        "notClaimed":"No global absence; no inaccessible platform audit service, remote records, OCR, signatures/keyservers, encrypted archives or live storage opened"})
    ranked=sorted([c for c in contents.values() if c["matches"]],
        key=lambda c:(c["terms"]["genesis"]>0,c["terms"]["bothAbsent"]>0,c["terms"]["lineage"]>0,c["terms"]["antiRollback"]>0,c["terms"]["genesis"]),reverse=True)
    save("candidate-ranking.json",[{k:c[k] for k in ["firstPath","sha256","terms","lineCount"]} for c in ranked])
    print(json.dumps(json.loads((OUT/"coverage.json").read_text()),indent=2))
    print("Top candidate paths:")
    for c in ranked[:35]:print(c["sha256"],c["terms"],c["firstPath"])

def finish():
    b=json.loads((OUT/"before.json").read_text())
    assert state()==b["git"]
    assert git("status","--porcelain=v1","-uall").decode()==b["status"]
    assert git("ls-files","--others","--exclude-standard").decode()==b["untracked"]
    assert metadata()==b["metadata"]
    assert hashes(b["sourceHashes"])==b["sourceHashes"]
    hist=json.loads((OUT/"historical-hashes.json").read_text())
    assert hashes(hist)==hist
    assert hashes(b["f01Hashes"])==b["f01Hashes"]
    for skill in json.loads((OUT/"skills.json").read_text()).values():
        assert digest(ROOT/skill["canonical"])==digest(ROOT/skill["mirror"])==skill["sha256"]
    assert sha(git("diff","--binary","--full-index","--no-ext-diff","--no-textconv",PARENT,TARGET,"--"))=="65f1542bb640838c2c60489658548903bee42ec97477bbbbe99cb360d2ab889f"
    save("preservation.json",{"utc":datetime.now(timezone.utc).isoformat(),"startingGit":b["git"],"endingGit":state(),
        "sourceInputsUnchanged":len(b["sourceHashes"]),"historicalInputsUnchanged":len(hist),
        "gitMetadataUnchanged":True,"reflogsUnchanged":True,"stagedEmpty":True,"unstagedEmpty":True,
        "untrackedPaths":b["untracked"],"F01Hashes":hashes(b["f01Hashes"]),
        "F01DiffSHA256":sha((OUT/"F01-complete-preserved.diff").read_bytes()),
        "sourceWrites":"NONE","gitWrites":"NONE","tests":"NOT RUN","builds":"NOT RUN",
        "applicationRuntime":"NOT RUN","SQLite":"NOT OPENED","network":"NOT USED",
        "provider":"NOT CALLED","qualification":"NOT RUN",
        "F01":"SOURCE_CORRECTED_NOT_QUALIFIED","F02":"OPEN","R3":"OPEN","R4":"OPEN",
        "U2":"OPEN","U3":"INACTIVE","U4":"INACTIVE","publication":"BLOCKED"})
    print("Entry/exit Git, index, refs, reflogs, all source and historical evidence unchanged.")

if __name__=="__main__": {"begin":begin,"scan":scan,"finish":finish}[sys.argv[1]]()
