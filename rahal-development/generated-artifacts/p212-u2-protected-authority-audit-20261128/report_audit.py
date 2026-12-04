"""Evidence assembly only. Never imports or executes application/test code."""
import sys,json,re,hashlib,zipfile,io,subprocess
from pathlib import Path
from datetime import datetime,timezone
import audit as a
O=a.OUT;R=a.ROOT;P=a.P
original_raw=a.raw
def append_or_verify(n,b):
    if (O/n).exists():
        if (O/n).read_bytes()!=b:raise ValueError("Refusing to overwrite audit evidence: "+n)
    else:original_raw(n,b)
a.raw=append_or_verify
def load(n):return json.loads((O/n).read_text())
def text(n,s):a.raw(n,s.encode())
def digest(b):return hashlib.sha256(b).hexdigest()
def lines(n):return (R/n).read_text().splitlines()
def locate(n,needle):
    return [{"line":i,"text":s} for i,s in enumerate(lines(n),1) if needle in s]
AUTH=[
 ("ODR","generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.txt","§6 directions; §12 explicit limits","DIRECTION_ONLY"),
 ("W1A","attached_assets/Pasted-OWNER-DIRECTIVE-WORKSTREAM-RAHAL-P2-12-ACTIVE-UNIT-U2-S_1795656201142.txt","bounded maintained cleanup scope","IMPLEMENTATION_DIRECTIVE"),
 ("W1B","attached_assets/Pasted-OWNER-DIRECTIVE-PROJECT-RAHAL-ACTIVE-UNIT-P2-12-U2-SCHE_1795657291459.txt","bounded maintained cleanup scope","IMPLEMENTATION_DIRECTIVE"),
 ("W1C","attached_assets/Pasted-OWNER-DIRECTIVE-PROJECT-RAHAL-ACTIVE-UNIT-P2-12-U2-SCHE_1795658171029.txt","§§3–6 scalar lifecycle and protection","IMPLEMENTATION_DIRECTIVE"),
 ("INTEGRATED","attached_assets/Pasted--OWNER-DIRECTIVE-RAHAL-P2-12-U2-Integrated-Production-R_1795660561392.txt","§§4,5A–H,8","IMPLEMENTATION_DIRECTIVE"),
 ("W2","attached_assets/Pasted--OWNER-DIRECTIVE-RAHAL-P2-12-U2-WAVE-2-Local-Metadata-A_1795667212384.txt","§§2–7,9","IMPLEMENTATION_DIRECTIVE"),
 ("W3","attached_assets/Pasted-You-are-continuing-RAHAL-P2-12-U2-in-the-Owner-designat_1795696056736.txt","§2A–F; §§3–4","IMPLEMENTATION_DIRECTIVE"),
 ("W4","attached_assets/Pasted--RAHAL-P2-12-U2-Wave-4-Lifecycle-Controller-Producer-Tr_1795699089217.txt","§§2–6; approved in explicit chat response and reaffirmed by W4C/W4I","PROPOSAL_WITH_EXPLICIT_CHAT_APPROVAL"),
 ("W4C","attached_assets/Pasted-Continue-the-already-Owner-approved-Wave-4-implementati_1795720948285.txt","§§2–6","IMPLEMENTATION_DIRECTIVE"),
 ("W4I","attached_assets/Pasted-Continue-the-already-Owner-approved-Wave-4-source-work-_1795722322516.txt","§§2–7","IMPLEMENTATION_DIRECTIVE"),
 ("DRAFT","attached_assets/Pasted--RAHAL-P2-12-U2-Owner-Decision-Record-Terminal-Settleme_1795725614957.txt","Status / entire proposed packet","PROPOSED_NOT_APPROVED"),
 ("READER","attached_assets/Pasted-You-are-continuing-the-approved-RAHAL-P2-12-U2-engineer_1795782248327.txt","§§3–6","IMPLEMENTATION_DIRECTIVE"),
 ("READER2","attached_assets/Pasted-The-Project-Owner-explicitly-authorizes-continuation-fr_1795810363796.txt","§§1,3–4","IMPLEMENTATION_DIRECTIVE"),
 ("READER3","attached_assets/Pasted-Continue-the-existing-RAHAL-P2-12-U2-row-reader-follow-_1795811511265.txt","§§2–5","IMPLEMENTATION_DIRECTIVE"),
 ("GUARD","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-row-reader-exa_1795812474111.txt","bounded Guard Owner review tooling; not operational approval","IMPLEMENTATION_DIRECTIVE"),
 ("R4","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-read-only-sett_1795817308903.txt","preamble; §§3–7,10","IMPLEMENTATION_DIRECTIVE"),
 ("CATALOG","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-engineering-campaign-The-bo_1795818871939.txt","§§3 onward source payload accounting only","IMPLEMENTATION_DIRECTIVE"),
 ("SUPERVISOR","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-source-bound-resource-accou_1795821425221.txt","§§3 onward source payload accounting only","IMPLEMENTATION_DIRECTIVE"),
 ("PROCESS","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-resource-accounting-campaig_1795822760422.txt","Process/Worker source accounting; no admission","IMPLEMENTATION_DIRECTIVE"),
 ("READY","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-engineering-campaign-The-A2_1795825026049.txt","bounded readiness serialization and source accounting","IMPLEMENTATION_DIRECTIVE"),
 ("PUBLICATION","attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-engineering-campaign-The-Pr_1795827305028.txt","Development publication authorization, conditions 1–7","CONDITIONAL_PUBLICATION_NOT_AUDIT_WRITE_AUTHORITY"),
 ("CURRENT","attached_assets/Pasted-Continue-from-the-exact-delivered-baseline-Package-revi_1795829318400.txt","§§1–9","CURRENT_READ_ONLY"),
]
def collect():
    records=[]
    for ident,n,sections,status in AUTH:
        b=(R/n).read_bytes();dest=f"authority/{ident}{Path(n).suffix}"
        a.raw(dest,b)
        ls=b.decode().splitlines()
        needles=("R39","UNKNOWN","unknown","before","checkpoint","RECOVER","Repository Control",
                 "CORE_WRITER","COORDINATOR","RESOLVED_EXISTING","Outcome Reserve","Initial Permit",
                 "Recovery Reserve","Physical Emergency","E:","S:","W:","CORE_DISPATCH_PREVENTED",
                 "persist","provider","terminal","approved","Owner","Do not","do not",
                 "cleanup","Cleanup","reserve","Reserve","retire","Retire","atomic")
        records.append({"id":ident,"source":n,"copy":dest,"sha256":digest(b),"bytes":len(b),
          "sections":sections,"authorityStatus":status,"origin":"Owner-supplied upload; ODR recovered from uploaded handoff",
          "quoteLines":[{"line":i,"text":s} for i,s in enumerate(ls,1) if s.strip() and any(x in s for x in needles)]})
    a.write("authority-register.json",records)
    pdf=R/"generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.pdf"
    fresh=subprocess.run(["pdftotext","-layout",str(pdf),"-"],capture_output=True,check=True)
    expected=(R/AUTH[0][1]).read_bytes()
    assert fresh.stdout==expected
    a.raw("authority/ODR.pdf",pdf.read_bytes())
    binds=[]
    for n,entry in [
      ("attached_assets/RAHAL_P2.12_A40.8_SEND_TO_REPLIT_1795327592086.zip","RAHAL_P2.12_A40.8_HANDOFF/RAHAL_Owner_Decision_Register.pdf"),
      ("attached_assets/RAHAL_P2.12_A40.9_SEND_TO_REPLIT_1795329657531.zip","RAHAL_Owner_Decision_Register.pdf")]:
        with zipfile.ZipFile(R/n) as z:
            b=z.read(entry);assert b==pdf.read_bytes()
        binds.append({"archive":n,"archiveSHA256":digest((R/n).read_bytes()),"member":entry,
                      "memberSHA256":digest(b),"memberByteEqualToRecoveredPDF":True})
    a.write("owner-register-provenance.json",{"bindings":binds,"pdfSHA256":digest(pdf.read_bytes()),
      "freshPdftotextLayoutByteEqual":True,"textSHA256":digest(expected),
      "warning":"§12 disclaims implementation/SQL/Git/qualification authority; use scoped later directives separately."})
    # Exact source and complete mirror bytes; no execution or compilation.
    before=load("before.json")
    paths=load("path-inventory.json")
    extra=[P+n for n in ("model.ts","namespace.ts","repository.ts","recovery.ts","core.ts",
      "guardCatalog.node.ts","guardSpecification.node.ts","guardResponsibilities.node.ts",
      "operationalGuards.node.ts","journalCompatibilityA416.node.h","guardianReferenceA418.node.h",
      "storeLease.node.c","inspectionLimitsA33.node.ts","inspectionMemory.node.ts")]
    existing=[n for n in extra if (R/n).is_file()]
    a.write("requested-source-context.json",{"copied":existing,"notFound":[n for n in extra if n not in existing]})
    for n in sorted(set(paths+existing)):
        a.raw("current-source/"+n,(R/n).read_bytes())
    mirror={}
    left={str(p.relative_to(R/".agents/skills")):p for p in (R/".agents/skills").rglob("*") if p.is_file()}
    right={str(p.relative_to(R/".github/skills")):p for p in (R/".github/skills").rglob("*") if p.is_file()}
    assert left.keys()==right.keys()
    for n,p in left.items():
        b=p.read_bytes();assert b==right[n].read_bytes()
        mirror[n]={"sha256":digest(b),"byteEqual":True}
        a.raw("canonical-skills/"+n,b);a.raw("mirror-skills/"+n,right[n].read_bytes())
    a.write("complete-skill-tree-verification.json",mirror)
    # Bounded independent search: all loose governing text and all direct archive
    # membership inventories. Nested ZIP/PDF bodies explicitly remain unsearched.
    search={"scope":["all attached_assets loose txt/md","docs txt/md filenames",
                     "all attached_assets ZIP central directories"],
            "looseDocuments":[],"archives":[],"candidates":[],"exactOriginalsRecovered":[],
            "limits":["Does not assert global nonexistence.",
              "Nested archive bodies and arbitrary unnamed PDF scans are not exhaustively searched.",
              "Citations/proposals/agent reports are not original A10/A20/A21 directives."]}
    needles=re.compile(r"\bA(?:10|20|21)\b",re.I)
    for p in sorted((R/"attached_assets").iterdir()):
        if p.suffix.lower() in (".txt",".md"):
            b=p.read_bytes();t=b.decode("utf-8",errors="replace")
            hits=[{"line":i,"text":s} for i,s in enumerate(t.splitlines(),1) if needles.search(s)]
            search["looseDocuments"].append({"path":str(p.relative_to(R)),"sha256":digest(b),
              "bytes":len(b),"references":hits})
        elif p.suffix.lower()==".zip":
            with zipfile.ZipFile(p) as z:
                matches=[{"member":i.filename,"bytes":i.file_size} for i in z.infolist()
                         if needles.search(i.filename)]
                nested=[{"member":i.filename,"bytes":i.file_size} for i in z.infolist() if i.filename.lower().endswith(".zip")]
                search["archives"].append({"path":str(p.relative_to(R)),"entries":len(z.infolist()),
                                          "matchingNames":matches,"nestedArchivesNotRecursed":nested})
                search["candidates"] += [{"archive":str(p.relative_to(R)),**v} for v in matches]
    search["docsNameCandidates"]=[str(p.relative_to(R)) for p in (R/"docs").rglob("*")
                                  if p.is_file() and needles.search(p.name)]
    search["conclusion"]="Exact complete A10 §6, A20 §13, A21 §§4–10 not recovered; references are not reconstructed."
    a.write("missing-record-search.json",search)
    # Textual declaration equality, NOT a compile-time size/ABI qualification.
    tracked=a.git("ls-tree","-r","--name-only",a.REMOTE,"--",P).decode().splitlines()
    heads={n:(R/n).read_text() for n in tracked if (R/n).is_file() and n.endswith((".h",".c"))}
    oldHeads={n:a.git("show",a.REMOTE+":"+n).decode() for n in heads}
    structNames=["R39Ledger","R39Obligation","R39Policy","R39Limit","R40LocalObject",
      "R402NamespaceImage","R403NamespaceImage","R403LocalReceipt","R418ReferenceImage",
      "R418SessionRecord","R418ReferenceRecord","R418ObservationRecord","R420SharedObjectRecord",
      "R40ProviderBody"]
    decl=[]
    for name in structNames:
        matches=[]
        pat=r"typedef\s+struct\s*\{[^{}]*\}\s*"+re.escape(name)+r"\s*;"
        for n,t in heads.items():
            old=oldHeads[n]
            newMatch=re.search(pat,t,re.S);oldMatch=re.search(pat,old,re.S)
            if newMatch or oldMatch:
                oldText=oldMatch[0] if oldMatch else None;newText=newMatch[0] if newMatch else None
                matches.append({"path":n,"old":oldText,"current":newText,"byteEqual":oldText==newText})
        decl.append({"name":name,"matches":matches,"status":"DECLARATION_UNCHANGED" if matches and all(x["byteEqual"] for x in matches) else "NOT_ESTABLISHED_BY_EXTRACTOR"})
    a.write("persisted-declaration-comparison.json",{"range":a.REMOTE+".."+a.LIVE,
      "declarations":decl,"limits":"Textual equality only. Writer/reader behavior and receipt meanings separately reviewed; no ABI or sizeof test executed."})
    selected=("engine_clear39","r403_bootstrap_provision","r422_metadata_quantities",
      "r422_terminal_eligible","r424_predestroy_allowed","r424_final_allowed","r39_destroyed")
    captures={}
    for n in heads:
        for sym in selected:
            if sym+"(" in heads[n]:
                captures.setdefault(sym,[]).append({"path":n,"occurrences":locate(n,sym+"(")})
    a.write("semantic-source-locations.json",captures)
    refs=load("github-readonly-refs.json")
    assert refs["rows"][1]["data"]["object"]["sha"]==a.REMOTE
    a.write("ancestry.json",{"remoteDevelopment":a.REMOTE,"remoteMain":refs["rows"][2]["data"]["object"]["sha"],
      "historicalTip":a.TIP,"liveHEAD":a.LIVE,
      "historicalBehindAhead":a.git("rev-list","--left-right","--count",a.REMOTE+"..."+a.TIP).decode().strip(),
      "liveBehindAhead":a.git("rev-list","--left-right","--count",a.REMOTE+"..."+a.LIVE).decode().strip(),
      "mergeBase":a.git("merge-base",a.REMOTE,a.LIVE).decode().strip(),
      "upstreamRaw":a.git("for-each-ref","--format=%(upstream)", "refs/heads/"+before["git"]["branch"]).decode().strip(),
      "refspec":"HEAD:refs/heads/chore/dev-workspace-auth-hardening",
      "noFetchOrRefUpdate":True})
    # Only the original diff and historical CI evidence, never new CI execution.
    for n in ("github-start.json","github-end.json","github-reviewed-results.json",
              "github-artifact-verification.json","publication-decision.json","gate-literal-locations.json"):
        p=a.prior.OUT/n
        if p.exists():a.raw("historical-ci/"+n,p.read_bytes())
    a.write("operation-ledger.json",{
      "auditOperations":["git read-only per-parent diff/show/ls-tree/rev-list/merge-base/status/ref/index-byte reads",
        "SHA-256 and ZIP CRC/checksum verification","source text/authority text reads and bounded search",
        "pdftotext -layout to stdout; compared to recovered text","authenticated GitHub GET repository and two branch refs",
        "new ignored evidence files and final ZIP only"],
      "notRun":["tests","compilers","application startup","Guardian/Owner launch","SQLite opens",
        "qualification","Git writes","Git capability probes","Git fetch/pull","Actions dispatch",
        "provider/R2/database operations","configuration changes"],
      "rawEvidence":["baseline.stdout","baseline.stderr","production-hunks.txt","test-hunks.txt",
        "commits/","versions/","github-readonly-refs.json","collection.stdout","collection.stderr"],
      "assistiveReview":"Large diff navigation used an internal text-query helper. Its JSON is explicitly non-authoritative; raw source, exact approvals, and audit findings govern."})
    print(json.dumps({"authorityRecords":len(records),"skills":len(mirror),
      "looseTextsSearched":len(search["looseDocuments"]),"archiveDirectories":len(search["archives"]),
      "originalNameCandidates":search["candidates"],"declarations":[(x["name"],x["status"]) for x in decl]},indent=2))
if __name__=="__main__":{"collect":collect}[sys.argv[1]]()
