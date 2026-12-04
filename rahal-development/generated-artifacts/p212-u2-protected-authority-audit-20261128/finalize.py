"""Build the read-only review deliverables; no application or test execution."""
import json,re,sys,zipfile,hashlib,csv,io
from pathlib import Path
from datetime import datetime,timezone
import audit as a
O=a.OUT;R=a.ROOT;P=a.P
def load(n):return json.loads((O/n).read_text())
def save(n,x):a.write(n,x)
def text(n,x):a.raw(n,x.encode())
def sha(b):return hashlib.sha256(b).hexdigest()
ALLOWED={"COVERED_BY_EXISTING_OWNER_DECISION","IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE",
 "NEW_OWNER_APPROVAL_REQUIRED","CONFLICTS_WITH_EXISTING_DECISION","SOURCE_OR_APPROVAL_MISSING",
 "INSUFFICIENT_EVIDENCE"}
AUTHORITIES=load("authority-register.json")
BYID={x["id"]:x for x in AUTHORITIES}
GROUPS=[
 ("94a5517",["W1A","INTEGRATED"],"statement ownership/error preservation; no R39 or SQL authority grant"),
 ("38d9198",["W1A","INTEGRATED"],"Scratch PRAGMA/logical-statement cleanup; SQL and profile values retained"),
 ("999b304",["W1A"],"nested catalog rollback/connection cleanup; no transaction policy change"),
 ("743277d",["W1B"],"SELECT 1 smoke-statement cleanup before outer rollback and close"),
 ("b2ebd40",["W1C"],"scalar statement cleanup with original/secondary error identities"),
 ("b421092",["INTEGRATED"],"connected cleanup, async Backup lifetime, narrower read-only hint authorization and UNKNOWN resource terms"),
 ("68832cb",["W2","INTEGRATED"],"one R39 issuer; pre-effect dimensional metadata; canonical quarantine/terminal hooks"),
 ("68ca064",["W3","W2"],"exact accepted checkpoint, actual Guardian Source controls and inventory-only recovery"),
 ("5398016",["W4","W4C","W3"],"local retirement distinct from startup cleanliness; correlated read-only prelease; raw recovery handoff"),
 ("b3113bd",["W4C","W4I"],"charged refusal barrier, per-object canonical destructor, authenticated provider-release provenance"),
 ("ccf139b",["W4I"],"refusal barrier cannot enter ordinary cleanup or release/reuse"),
 ("2eaba46",["READER"],"one-shot Reader teardown on JS rejection, with sticky abort and exactly-once ownership consumption"),
 ("fdbd0aa",["READER2"],"separate evaluation/finalization results and revalidate state after reentrancy"),
 ("f4524ef",["READER3"],"exact primary/extended equivalence; do not conflate different extended codes"),
 ("f215ec5",["GUARD"],"offline Guard review only; no SQL installation or approval minted"),
 ("1d8931a",["R4"],"initial Scratch stat inside guarded cleanup; Guardian-only capability, no recursive fallback"),
 ("6327b89",["CATALOG"],"source-bound per-invocation Reader payload, not global or preventive admission"),
 ("0e6a41c",["SUPERVISOR"],"source-bound Supervisor payload, conditional fault paths separate and unknowns retained"),
 ("feb1920",["PROCESS"],"source-bound Process/Worker payload with cross-process/allocator maxima unknown"),
 ("3f0161f",["READY","PUBLICATION"],"bounded readiness serialization; exact historical projection distinguished from current source identity"),
]
def refs_for(c):
    return next((v for prefix,*v in GROUPS if c.startswith(prefix)))
def owner_refs(ids):
    out=[]
    for ident in ids:
        r=BYID[ident]
        # Exact full text is retained once; explicit line citations are also
        # in authority-register.json. Never replace that text with paraphrases.
        out.append({"id":ident,"source":r["source"],"sha256":r["sha256"],
          "section":r["sections"],"verbatimSupportingText":r["quoteLines"],
          "fullExactText":r["copy"],"status":r["authorityStatus"]})
    return out
def hunkview(h,side):
    prefix="-" if side=="old" else "+"
    return "\n".join(s[1:] for s in h["diff"].splitlines()[1:] if s.startswith(prefix))
FINDINGS=[
 {"id":"F01","classification":"SOURCE_OR_APPROVAL_MISSING",
  "title":"A422 category receipt changed meaning without a compatible bootstrap consumer",
  "commit":"68832cb72222b4409f599c2552f7c0b871048b31",
  "hunks":["68832cb72222:localMetadataA422.node.h:2"],
  "locations":[P+"localMetadataA422.node.h:r422_metadata_quantities",P+"bootstrapJournalA403.node.h:r403_bootstrap_provision"],
  "evidence":"Parent emits required bootstrap quantities only for CleanupJournal/Registry/Scratch; new out[c]=*limit emits external ceilings for all ten categories. Unchanged r403_bootstrap_provision rejects any nonzero q for the other seven categories. This is a direct static incompatibility when those external ceilings are nonzero. With zero ceilings future producers cannot use them.",
  "authority":"W2 §§2–6 permits connected native metadata implementation, not fabricated local reservation; W3 §2C and W4I §3 protect journal meaning. No exact record authorizing reinterpretation of R403LocalReceipt.categories from local bootstrap quantities to general external ceilings was recovered.",
  "impact":"All-ten-category integration and compatible receipt semantics are not established. This is not a demonstrated runtime release or evidence of provider authority.",
  "resolution":"Future bounded source correction must reconcile the existing receipt producer/consumer under the accepted contract. No correction was authorized or made in this audit.",
  "current":True},
 {"id":"F02","classification":"INSUFFICIENT_EVIDENCE",
  "title":"Absence of both markers is not bound to accepted genesis/recovery evidence",
  "commit":"ccf139bfaf2b49bb590a047a9e5c42e5422da3d8",
  "hunks":["b3113bd8c215:inspectionGuardianA27.node.c:3","b3113bd8c215:inspectionLeaseA27.node.c:1"],
  "locations":[P+"inspectionLeaseA27.node.c:marker_present",P+"inspectionGuardianA27.node.c:engine_clear39",P+"inspectionGuardianA27.node.c:engine_admit39"],
  "evidence":"marker_present returns clear on ENOENT for both names; engine_clear39 checks refusal, volatile bootstrap phase, legacy reservation files and in-memory holds, then returns 1. No accepted durable genesis/recovery proof is an argument to that predicate. The later policy/provider gates still refuse independently.",
  "authority":"W4I §4 explicitly prohibits startup when original marker and refusal barrier are both absent without accepted recovery evidence.",
  "impact":"That specific startup invariant is not proved by the outgoing changes. This is not a claim that the current UNKNOWN policy/provider gates allow an actual production launch.",
  "resolution":"Identify an existing accepted genesis/recovery binding or correct the connected source under a separately authorized slice; do not invent a genesis anchor from the unapproved settlement draft.",
  "current":True},
 {"id":"F03","classification":"SOURCE_OR_APPROVAL_MISSING",
  "title":"Original A10/A20/A21 Owner records were not recovered",
  "commit":None,"hunks":[],
  "locations":[P+"guardCatalog.node.ts",P+"guardSpecification.node.ts",P+"guardResponsibilities.node.ts"],
  "evidence":"114 loose uploaded texts and 14 uploaded ZIP central directories inspected; exact original names not found. Existing source citations and preceding proposals are not their complete original text. ODR §6 is directional; §12 requires separate implementation permission.",
  "authority":"Exact A10 §6, A20 §13 and A21 §§4–10, including source/disposition scope and originating approval provenance, remain unavailable in the searched corpus.",
  "impact":"No exact operational Guard SQL, drop/replace choice or name oracle is approved by this audit. Core Guard definition files did not change in the 20-commit range.",
  "resolution":"Recover the original records or an already existing exact source-bound decision; do not reconstruct them or ask the Owner to repeat a known explicit direction.",
  "current":True},
 {"id":"F04","classification":"INSUFFICIENT_EVIDENCE",
  "title":"First metadata checkpoint implementation used the wrong sequence",
  "commit":"68832cb72222b4409f599c2552f7c0b871048b31",
  "hunks":["68832cb72222:metadataLifecycleWave2.node.h:1"],
  "locations":[P+"metadataLifecycleWave2.node.h:r422_checkpoint/r422_retired/r422_anonymous_settled/r422_anonymous_retired"],
  "evidence":"The new file initially stored metadata_pool422.sequence, a bootstrap metadata-settlement sequence, after namespace/reference writes. Subsequent 68ca064 changes bind r423_accepted to the exact namespace/reference record, object and transition.",
  "authority":"W3 §2C explicitly identifies this sequencing defect and authorizes its correction; it is not approval of the original defective checkpoint.",
  "impact":"Historical intermediate preservation was not established at 68832cb; this particular source defect is corrected by the later reviewed commit. No history is removed or rewritten.",
  "resolution":"Retain both exact parent deltas and W3 correction provenance.",
  "current":False},
 {"id":"F05","classification":"NEW_OWNER_APPROVAL_REQUIRED",
  "title":"Post-provider-release durable settlement has no accepted representation",
  "commit":None,"hunks":[],
  "locations":[P+"bootstrapJournalA403.node.h:r403_provider_valid/r403_record_for",P+"localMetadataA422.node.h:r422_provider_ready",P+"lifecycleControllerWave4.node.h:r424_destroy_one/r424_final_allowed"],
  "evidence":"Authenticated provider RELEASED is required before terminal eligibility; existing journal/metadata writers require RESERVED. In-memory r39_destroyed is not a durable final record. Bootstrap/root/journal/refusal obligations cannot all be destroyed by the dynamic-object caller.",
  "authority":"W4I §3 explicitly says stop this part rather than bypass RESERVED checks or invent a post-release record format. DRAFT is PROPOSED. R4 preamble expressly does not approve TSEJ or two-phase provider release.",
  "impact":"No durable final settlement, release, reusable capacity, U2 closure, or later unit activation is justified.",
  "resolution":"Only an explicit source-bound accepted contract for that missing representation, plus real authenticated provider and independent terminal evidence, could resolve it. No new format is proposed or implemented here.",
  "current":True},
]
def build():
    hs=load("hunks.json");inv=load("commit-inventory.json")
    assist={}
    for n in ("metadata-and-journals","lifecycle-and-retirement","cleanup-reader-proofs"):
        assist.update({x["id"]:x for x in load("assistive-"+n+".json")["reviews"]})
    tests={x["id"]:x for x in load("assistive-test-source.json")["reviews"]}
    rows=[]
    for h in hs:
        ids,meaning=refs_for(h["commit"]);is_test=".test." in h["path"]
        status="IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE" if is_test else "COVERED_BY_EXISTING_OWNER_DECISION"
        notes=[]
        if h["id"] in FINDINGS[0]["hunks"]:
            status=FINDINGS[0]["classification"];notes.append("F01: incompatible category receipt producer/consumer; no exact reinterpretation approval recovered.")
        if h["id"] in FINDINGS[3]["hunks"]:
            status="INSUFFICIENT_EVIDENCE";notes.append("F04: intermediate wrong checkpoint; corrected in 68ca064, not retroactively approved.")
        old=hunkview(h,"old");new=hunkview(h,"new")
        domains=(["maintained test/controlled fixture only"] if is_test else assist[h["id"]]["domains"])
        if h["id"]=="68ca06450095:bootstrapJournalA403.node.h:1":
            domains=["volatile runtime workspace","lifecycle ordering"]
            notes.append("sourceControls/boundLocal are pointers in R403Bootstrap, NOT fields of serialized R403NamespaceImage.")
        if h["id"]=="68ca06450095:metadataLifecycleWave2.node.h:1":
            notes.append("Anonymous rounding changes from physicalBytes unchanged to sysconf page-size rounding; no fixed-page assumption is approved.")
        if Path(h["path"]).name=="sourcePolicyA40.node.h":
            domains=["executable resource inventory","UNKNOWN admission"]
            notes.append("These are executable R40_SITE-only terms, not documentation-only. Payload zero does not satisfy missing evidence.")
        if is_test:
            notes.append(tests[h["id"]]["behavior"])
            notes.append("Controlled/static test source only; no runtime result or Owner authority follows. Not executed in this task.")
        row={"id":h["id"],"commit":h["commit"],"parent":h["parent"],"path":h["path"],
          "parentLines":[h["parentStart"],h["parentStart"]+h["parentCount"]-1],
          "newLines":[h["newStart"],h["newStart"]+h["newCount"]-1],
          "previousBehaviorEvidence":old or "(No removed lines; unchanged parent context is in the exact hunk and parent image.)",
          "newBehaviorEvidence":new or "(Deletion/import/context-only change; complete hunk retained.)",
          "behaviorAssessment":meaning if not is_test else "Maintained evidence for "+meaning+"; does not grant production authority.",
          "affectedDomains":domains,"ownerReferences":ids,"ownerRegister":"ODR §6 relevant directions; §12 does NOT itself grant implementation permission",
          "supportingTextReferences":[{"id":i,"exactText":BYID[i]["copy"],"sections":BYID[i]["sections"],
                                      "quotedLines":"authority-register.json:"+i} for i in ids],
          "sourceEvidence":{"hunk":"hunks.json:"+h["id"],"fullParentDiff":"commits/"+h["commit"]+".diff",
            "beforeImage":None if h["parentFileSHA256"] is None else "versions/"+h["commit"]+"/parent/"+h["path"],
            "afterImage":"versions/"+h["commit"]+"/commit/"+h["path"],
            "beforeSHA256":h["parentFileSHA256"],"afterSHA256":h["newFileSHA256"]},
          "result":status,"limitations":notes}
        assert status in ALLOWED;rows.append(row)
    save("protected-semantic-crosswalk.json",rows)
    # Function-level coverage supplements each added native header's full hunk.
    symbols=[]
    for h in hs:
        if h["parentFileSHA256"] is not None or not h["path"].endswith(".h"):continue
        src=(O/("versions/"+h["commit"]+"/commit/"+h["path"])).read_text()
        pattern=r"(?m)^static\s+(?:inline\s+)?[A-Za-z_][A-Za-z0-9_ *]*?\s+([a-zA-Z_]\w*)\s*\("
        matches=list(re.finditer(pattern,src))
        for i,m in enumerate(matches):
            begin=src.count("\n",0,m.start())+1
            end=src.count("\n",0,matches[i+1].start()) if i+1<len(matches) else len(src.splitlines())
            status=next(x["result"] for x in rows if x["id"]==h["id"])
            symbols.append({"commit":h["commit"],"path":h["path"],"function":m[1],
              "lines":[begin,end],"parent":"absent before this commit","coveringHunk":h["id"],
              "result":status,"exactAfterImage":"versions/"+h["commit"]+"/commit/"+h["path"]})
    save("new-native-symbol-coverage.json",symbols)
    save("findings-and-blockers.json",FINDINGS)
    counts={c:sum(r["result"]==c for r in rows) for c in sorted(ALLOWED)}
    paths=load("path-inventory.json")
    pathrows=[]
    for n in paths:
        related=[r for r in rows if r["path"]==n]
        pathrows.append({"path":n,"commits":[c["sha"] for c in inv if any(f["path"]==n for f in c["files"])],
          "hunks":len(related),"results":sorted(set(r["result"] for r in related)),
          "currentSHA256":sha((R/n).read_bytes()),"reviewBoundary":"source only; no tests or runtime qualification"})
    save("path-review-accounting.json",pathrows)
    save("review-accounting.json",{"commits":len(inv),"distinctPaths":len(paths),"totalHunks":len(rows),
      "productionHunks":sum(".test." not in r["path"] for r in rows),
      "maintainedTestHunks":sum(".test." in r["path"] for r in rows),
      "supplementalNewNativeFunctionEntries":len(symbols),"classifications":counts,
      "allHunkIDsUnique":len({r["id"] for r in rows})==len(rows),
      "fourPriorityCommits":[c["sha"] for c in inv if c["sha"].startswith(("68832cb","68ca064","5398016","b3113bd"))]})
    # Complete primary text/quote records are separate to avoid huge repeated cells.
    md=["# Complete per-parent semantic / Owner-authority crosswalk",
        "All line ranges are relative to the named immediate parent and commit, not guessed live line numbers.",
        "Verbatim Owner text and selected exact line quotes: authority/ and authority-register.json.",
        "ODR §12 is an explicit implementation-authority limit. Covered means bounded source authority, never runtime or unit acceptance.",
        "| Hunk | File / new lines | Previous → new behavior | Domains | Exact Owner records | Result | Notes |",
        "|---|---|---|---|---|---|---|"]
    for row in rows:
        esc=lambda v:str(v).replace("|","\\|").replace("\n"," ")
        md.append("|"+"|".join(map(esc,[row["id"],row["path"]+":"+str(row["newLines"]),
          row["behaviorAssessment"]+"; exact removed/added statements in JSON and parent diff",
          ", ".join(row["affectedDomains"]),", ".join(row["ownerReferences"])+" (authority-register.json quotes)",
          row["result"]," ".join(row["limitations"])]))+"|")
    text("CROSSWALK.md","\n".join(md)+"\n")
    # Explicit approved directions, with unchanged source proof separated from
    # an unsupported assertion of full existing implementation acceptance.
    core=["model.ts","namespace.ts","repository.ts","recovery.ts","core.ts",
      "guardCatalog.node.ts","guardSpecification.node.ts","guardResponsibilities.node.ts","operationalGuards.node.ts"]
    unchanged=[]
    for name in core:
        n=P+name
        if (R/n).is_file():
            old=a.git("show",a.REMOTE+":"+n);now=(R/n).read_bytes()
            unchanged.append({"path":n,"remoteSHA256":sha(old),"liveSHA256":sha(now),"byteEqual":old==now})
    assert all(r["byteEqual"] for r in unchanged)
    save("unchanged-core-contracts.json",unchanged)
    dirs=[
      ("CORE_WRITER distinct from COORDINATOR","ODR §6 / CORE_DISPATCH_PREVENTED", "model.ts:validateInvocationEvent/reduceInvocation; immutable actor_category vs origin checks; core.ts unchanged", "IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE","No outgoing change conflates these roles; no certification of all historical operations."),
      ("RECOVER plus explicit Repository Control","ODR §6 / Recovery","namespace.ts:Authority is explicitly a controlled fixture; Namespaces.fence checks RECOVER; native --recover imports quarantined inventory or refuses", "INSUFFICIENT_EVIDENCE","Unchanged fixture access checks do not establish production Repository Control wiring. Native --recover flag and dead-PID checks are not a replacement."),
      ("No timeout/PID/heartbeat-only transfer","ODR §6 / Recovery","inspectionGuardianA27.node.c:--recover and release_proved; r403_recover_readonly; null terminal/provider authority", "COVERED_BY_EXISTING_OWNER_DECISION","Old process absence is only a necessary condition. New-format recovery returns 78, never reinstates live issuer/provider/ownership."),
      ("Duplicate Initial Permit RESOLVED_EXISTING, no transfer","ODR §6 / Duplicate Permit","model.ts:validatePermitFacts, validateRecordFacts, reduceInvocation; repository.ts unchanged","IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE","No outgoing Permit transition or canonical ownership SQL change. No B4 release approval inferred."),
      ("Four distinct B4 reserves","ODR §6 / B4 Resource Policy","model.ts/core.ts/repository.ts unchanged; sourcePolicyA40/resourceEnvelopeA40 changes are native source admission, not an approved B4 accounting schema","INSUFFICIENT_EVIDENCE","No conflation found in changed code; complete B4 four-bucket operational accounting is not proved by these deltas."),
      ("No double-counting / mutually exclusive outcomes","ODR §6 / B4 Resource Policy","resourceEnvelopeA40:r40_evaluate retains phase peak evaluation; r40_reserve_request adds phase cap checks; resourceCatalogProofA34 global maximum stays null","IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE","Per-invocation payload totals are not general Outcome Reserve totals. No numeric B4 approval is inferred."),
      ("E/S/W only in CORE_DISPATCH_PREVENTED","ODR §6 / CORE_DISPATCH_PREVENTED; R4 preamble","core.ts/model.ts/operationalGuards.node.ts unchanged; R423Checkpoint is volatile native checkpoint evidence, NOT an E/S/W Witness table","IMPLEMENTATION_ONLY_NO_AUTHORITY_CHANGE","No universal E/S/W, D9A activation, TSEJ or two-phase provider protocol added. Existing D9A refusal remains."),
      ("UNKNOWN is not free or released capacity","W2 §§3–7; W3 §2D–F; ODR §6 B4","r39_complete_policy; r40_evaluate; metadata recovery masks, QUARANTINED and retained R39 holds","COVERED_BY_EXISTING_OWNER_DECISION","Incomplete new resource terms remain R40_SITE-only; no global finite maximum. F01 limits compatible receipt proof."),
      ("No release from close/IPC/unlink/exit/local retirement alone","W3 §2D; W4/W4C; W4I §§3–4","r424_predestroy_allowed → r424_destroy_one → r422_terminal_eligible → r39_destroyed; separate final_all_destroyed check and refusal barrier","COVERED_BY_EXISTING_OWNER_DECISION","Callbacks remain unavailable in production; per-object checks are not a completed terminal contract. Refusal/root/bootstrap obligations remain charged."),
    ]
    save("approved-directions.json",[dict(zip(["direction","ownerReference","sourceEvidence","result","limitation"],v)) for v in dirs])
    publication=[
      (1,"The current local source has passed its required focused checks.","NOT VERIFIED FOR COMPLETE LIVE CANDIDATE","Prior R4/other receipts retained as historical source-bound evidence; no new tests run. No full candidate pass inferred."),
      (2,"Every outgoing commit from live Development to the local branch has been inspected.","INSPECTED","20 original commits / 51 paths / 236 hunks plus exact separate 36cd603 two-file descendant; current remote Dev verified read-only."),
      (3,"Every outgoing commit belongs to a previously authorized or reviewed RAHAL increment.","PARTIALLY ESTABLISHED","Scoped primary directives identified per commit; exact protected receipt/format implications and missing authority remain as F01–F03. Technical review is not approval."),
      (4,"Protected and unexplained changes are absent.","NOT VERIFIED / BLOCKED","F01 receipt-category semantics mismatch; F02 missing accepted absence/genesis/recovery binding; F03 original Guard records unavailable. No broad protected-semantic PASS."),
      (5,"The push is strictly fast-forward.","ANCESTRY ESTABLISHED; NO PUSH","Fresh remote Dev is ancestor of live HEAD; behind=0/ahead=21. Snapshot evidence is not a push result."),
      (6,"The destination is the existing Development branch only.","DESTINATION IDENTIFIED; NOT USED","newjob215216-cmd/rahal refs/heads/chore/dev-workspace-auth-hardening. Main untouched."),
      (7,"The normal supported Replit Git integration or Git Pane path is available.","NOT EXERCISED / NOT VERIFIED","No write capability probe; API read access does not prove supported Git write capability."),
    ]
    save("publication-conditions.json",[dict(zip(["condition","exactOwnerText","assessment","evidence"],v)) for v in publication])
    r4={"commit":a.LIVE,"parent":a.TIP,"paths":[P+"storeOwnership.node.ts",P+"integratedInspectionLifecycle.node.test.ts"],
      "status":"COVERED_BY_EXISTING_OWNER_DECISION","owner":"R4 §§4–7; current instruction §7",
      "exactDiff":"separate-r4.diff","patchByteEqualToReviewedDeliveredPatch":True,
      "productionEffect":"Only refuse created.isDirectory()==false before callback use. Existing closed(), dev/ino, 0700, Guardian no-argument clean, absence check and uncertainty behavior stay intact.",
      "isolation":"No R39, journal, Guardian, persisted-structure or application-opening authority path modified by this patch.",
      "tests":"Three controlled cases added in the reviewed delivery. No tests rerun now; do not infer real filesystem/SQLite/whole-engine qualification.",
      "baselineReconciliation":"Already committed at entry, not unstaged. Agent did not create/alter the commit or recreate an unstaged tree.",
      "limitations":"Not full R4 closure and not clearance of the preceding 20 commits."}
    save("separate-r4-assessment.json",r4)
    text("REPORT.md",report(inv,rows,counts,symbols,dirs,publication,r4))
    print(json.dumps({"hunksReviewed":len(rows),"paths":len(paths),"symbols":len(symbols),"classifications":counts,
      "publication":"BLOCKED_NOT_PUBLISHED","tests":"NOT RUN"},indent=2))
def report(inv,rows,counts,symbols,dirs,pub,r4):
    b=load("before.json");g=b["git"];anc=load("ancestry.json")
    s=["# RAHAL P2.12 U2 — Read-only protected-semantic and Owner-authority audit",
      "",
      "**Development publication: BLOCKED. U2: OPEN. U3/U4: NOT ACTIVATED.**",
      "No source/test edits, tests, builds, actor launches, SQLite opens, Git writes, qualification or Actions dispatch occurred.",
      "All generated files are new ignored audit evidence. This is not a source implementation delivery.",
      "",
      "## 1. Reconciled live baseline",
      f"- Branch: `{g['branch']}`",
      f"- HEAD: `{g['head']}`",
      f"- Parent: `{g['parent']}`",
      f"- Tree: `{g['tree']}`",
      f"- Index SHA-256: `{g['index']}`",
      "- Entry working tree clean; staged diff empty. Ending preservation evidence is in preservation.json.",
      f"- Fresh authenticated GitHub GET: Development `{anc['remoteDevelopment']}`; Main `{anc['remoteMain']}`.",
      "- Repository: `newjob215216-cmd/rahal`; default branch `main`.",
      "- No configured upstream on the current local branch; do not confuse origin/main or gitsafe-backup with Development.",
      "- Original requested history: 20 commits through `3f0161f…`, 0 behind/20 ahead.",
      "- Actual newer descendant: `36cd603…`, 0 behind/21 ahead. Its exact two-file patch equals the preceding reviewed uncommitted R4 diff byte for byte.",
      "- The actual clean descendant was preserved. It would have been incorrect to reset or recreate the requested historical unstaged state. Commit creator is not inferred.",
      "- Prior delivered ZIP SHA-256 `908f45720f75e25409b2c7f3562e91fcf96308a7a2fbe707c018eb31aec6add4`, 7,688,834 bytes, CRC and all internal entries verified.",
      "",
      "## 2. Authority rules and provenance",
      "All eight canonical skills were read. The complete .agents/skills and .github/skills file sets contain the same eight SKILL.md files with identical bytes; copies and exact digests are included.",
      "The actual Owner Decision Register PDF was bound independently to the uploaded A40.8 and A40.9 archive members. Its SHA-256 is `689ea4577b45bbba7cae6b0d3c1f8767bc05b59dd5326038bd8814234bfc39db`.",
      "Fresh `pdftotext -layout` output is byte-identical to the retained text (`afac67fa481604c7957ce2411717e4d5f0aecdf3089faa81ba4abfa5bc398ad9`).",
      "ODR §6 records approved directions, not automatic implementation permission. §12 explicitly excludes source/SQL/qualification/Git/deployment authorization; separate scoped Owner directives are required.",
      "22 exact primary/reference records, their origin/status, SHA-256, sections and verbatim line quotes are in authority-register.json and authority/. Comments, source labels, reports, fixture assertions and earlier technical acceptance were not promoted into approval.",
      "Wave 4's original proposal is supported by the explicit visible Owner answer **Approve Wave 4 implementation**, question reference `inv_10XW4OpT8FNZ4leWTJ8CHhHHjNtjTeaPKx:call_HjtCZnJhxixLelcQkqEY8qgc`, and subsequent explicit W4C/W4I continuation directives.",
      "The terminal-settlement packet is explicitly **PROPOSED — AWAITING OWNER REVIEW**. The later R4 directive expressly does not approve universal E/S/W, Witness schema, D9A activation, TSEJ or a two-phase provider protocol. None is treated as approved.",
      "",
      "## 3. Material findings and exact boundaries"]
    for f in FINDINGS:
        s += [f"### {f['id']} — {f['title']}",f"Result: **{f['classification']}**; "+("current unresolved boundary" if f["current"] else "historical defect, later corrected"),
          f"- Exact source: "+", ".join("`"+x+"`" for x in f["locations"]),
          "- Evidence: "+f["evidence"],"- Owner scope: "+f["authority"],
          "- Impact: "+f["impact"],"- Required resolution: "+f["resolution"],""]
    s += ["F01 is a proven static producer/consumer mismatch, not a runtime exploit claim. F02 is an unproved required binding, not proof that existing UNKNOWN gates allow launch. Neither finding authorizes a repair in this read-only task.",
      "",
      "## 4. Complete history accounting",
      f"Inspected every exact immediate-parent patch: **20 commits, 51 distinct paths, {len(rows)} hunks** (179 production/tooling; 57 maintained tests), plus {len(symbols)} function-level entries for newly added native headers.",
      "All parent and commit versions, exact hashes and full-index patches are included. The separate R4 descendant is not silently included in the 20-commit count.",
      "| # | Commit | Subject | Paths | Hunks | Scoped Owner records |",
      "|---|---|---|---:|---:|---|"]
    for i,c in enumerate(inv,1):
        ids,meaning=refs_for(c["sha"])
        s.append(f"| {i} | `{c['sha']}` | {c['subject']} | {len(c['files'])} | {sum(len(f['hunks']) for f in c['files'])} | {', '.join(ids)} |")
    s += ["","### All 51 affected paths",
      "| Path | Commit count | Hunk count | Results |","|---|---:|---:|---|"]
    for p in load("path-review-accounting.json"):
        s.append("| `"+p["path"]+"` | "+str(len(p["commits"]))+" | "+str(p["hunks"])+" | "+", ".join(p["results"])+" |")
    s += ["","## 5. Protected-semantic source conclusions",
      "### R39",
      "68832cb adds one Guardian-private lifecycle binding outside the serialized ledger. r39_reserve completes existing owner/policy/slot/overflow checks, calls the metadata hook, then commits the obligation/counters; no new failure return occurs after that hook before commit. Quarantine retains charges and notifies the derivative metadata slot. r39_destroyed validates all counters before terminal validation and only then decrements them. A hook is not a new byte issuer.",
      "Dynamic metadata is indexed by the existing R39 slot plus the five bootstrap slots. The metadata reserve hook rejects conflicting live entries and validates object, epoch, namespace/generation, canonical category request and independent dimensions. UNKNOWN/QUARANTINED does not become reusable capacity. The intermediate checkpoint error at 68832cb is preserved as F04 rather than retroactively accepted.",
      "### A422",
      "New metadata dimensions and state are volatile derivative evidence, not a separate serialized ledger. Recovery keeps unmatched dimensions unknown and slots quarantined; no live issuer or FD is restored. Local retirement is distinct from actual destruction. Terminal eligibility requires exact LOCAL_RELEASED checkpoint, dimensions, identity, authenticated provider-release provenance and an independent native terminal callback. The category-receipt change is specifically NOT cleared (F01).",
      "### A403/A402/A418",
      "Persisted-declaration-comparison.json verifies 13 actual serialized declarations byte-for-byte against Development, including nested R39 ledger/obligation/policy, R40LocalObject, namespace images, local receipt, reference records and provider body. The exploratory nonexistent name R39Limit was reported NOT ESTABLISHED, not counted as verified. No compiler/ABI/sizeof qualification is claimed.",
      "Declaration equality alone is not semantic preservation. Record assembly now overlays exact Source-control RecoveryMetadata objects in the existing array, moving from two to three retained slots. Scratch binding copies exact mirrors and rejects collisions. The source-control parent is independently pinned Source, never relabeled Scratch. These are real record-population and lifecycle changes reviewed against W3/W4, not waved through because fields look frozen.",
      "Namespace commit captures the requested transition before RPC normalization; durable base/reference writes precede publishing a volatile R423Checkpoint. It binds context, object bytes, reservation, epoch, namespace/generation, requested/actual phase and both exact hashes. SHM derives its checkpoint from the exact accepted reference record, not a bootstrap sequence or ACK.",
      "Raw base/reference recovery now verifies a matching pair before the observer, then normalizes inventory to quarantine. Missing legacy sideband remains explicit unknown; malformed/partial/conflicting/torn pairs refuse rather than falling back to older FREE. Raw hashes identify historical bytes, not a newly hashed normalized image. The observer clears prior accepted knowledge on failure. Existing reference descriptors are retained rather than overwritten by another open.",
      "This is source-level preservation evidence for those bounded mechanisms, not approval of a universal Witness schema or production recovery authority. F01/F02/F03/F05 prevent an unconditional complete-history preservation claim.",
      "### Wave 3/4, provider and unlock",
      "Legacy bare-path marker writing is disabled. Actual Guardian reserve and durable intent precede marker/baseline/refusal creation. Source controls retain exact typed objects and their own canonical holds. The prelease ACK only permits read-only acquisition of an already-existing lock; it does not grant Source writes or capacity. Subsequent handoff validates kernel credentials, actor start identity, root tuple and path before actual Guardian creation.",
      "release_proved separates startup clear from local retirement; uncertain close is consumed once and never retried as successful cleanup. The refusal object is independently charged and durable before the original marker retires. ccf139b prohibits ordinary cleanup, terminal release and slot61 reuse of that barrier. The absence/genesis invariant remains unproved (F02).",
      "The provider change retains only volatile provenance of the EXISTING authenticated r40_provider_release boundary. It does not invent a new external protocol, verifier, key, canonical provider bytes or two-phase release. A naked RELEASED assignment cannot satisfy r424_provider_released.",
      "Dynamic canonical destruction requires pre-destruction eligibility, authenticated release, all-reference proof and a second metadata terminal check. Root, bootstrap, journals, refusal and any uncertain obligation remain separate. Final unlock requires every nonempty canonical obligation DESTROYED, not just local retirement. Production terminal callbacks/provider verifier remain unavailable; no synthetic production install was found in the outgoing patches.",
      "Post-release durable settlement is still absent (F05). The refusal object remains deliberately unreleasable; this is preservation of an unresolved gate, not lifecycle completion.",
      "",
      "## 6. Explicit approved-direction checks",
      "Each result is restricted to source/delta evidence; unchanged code does not prove all historical implementations were accepted.",
      "| Direction | Exact Owner section | Source evidence | Result | Limitation |",
      "|---|---|---|---|---|"]
    for direction,owner,evidence,result,lim in dirs:
        s.append("| "+" | ".join(x.replace("|","\\|") for x in (direction,owner,evidence,result,lim))+" |")
    s += ["","## 7. Missing original authority",
      "A10 §6, A20 §13 and A21 §§4–10 were not recovered as complete original source records. The search manifest covers all 114 loose uploaded txt/md files, the 14 uploaded ZIP central directories and governing docs filenames. No exact original-name candidate was found. Nested archive bodies and arbitrary unnamed PDF scans were not exhaustively searched; global nonexistence is not claimed.",
      "Current Guard drafts/citations, the preceding proposed specification bundle, older source reviews and the directional ODR are not substituted for those records. Guard definitions and the core model/namespace/repository/recovery files remain byte-identical to Development; missing documents are not called proof of a newly introduced SQL violation.",
      "",
      "## 8. Separate reviewed R4 two-file patch",
      f"- Actual entry commit `{r4['commit']}`, parent `{r4['parent']}`; exactly two paths, 32 insertions/3 deletions.",
      "- "+r4["productionEffect"],"- "+r4["isolation"],
      "- Result: **"+r4["status"]+"** within bounded R4 scope; not a result for the preceding history.",
      "- The exact patch equals the prior delivered diff and is preserved in separate-r4.diff. It was already committed at entry; no uncommitted state was recreated.",
      "- Historical mocked regression/compiler receipts were not rerun or promoted into real Native/SQLite/whole-engine evidence.",
      "",
      "## 9. Seven publication requirements",
      "Exact condition wording comes from PUBLICATION / Development publication authorization; current CURRENT directive independently prohibits publishing now.",
      "| # | Exact Owner condition | Assessment | Evidence |","|---|---|---|---|"]
    for n,condition,state,evidence in pub:s.append(f"| {n} | {condition} | **{state}** | {evidence} |")
    s += ["",
      "**No publication. No cherry-pick/history rewrite/Main workaround.** Fresh read-only remote ancestry is 0 behind / 21 ahead; no commit or push was performed.",
      "Regression remains **NOT RUN**: the prior authenticated workflow lookup returned HTTP 404. Its original raw CI evidence is retained separately. No dispatch route was guessed, no workflow architecture changed, and no historical run was applied to a newer candidate.",
      "",
      "## 10. Commands, preservation and evidence",
      "Raw exact per-parent Git outputs are in commits/, versions/, production-hunks.txt and test-hunks.txt. Git invocation disables optional locks, fsmonitor, untracked-cache writes and diff index refresh. Authenticated GitHub requests were GET only: repository metadata and the existing Development/Main refs. No Git transport or local remote-tracking ref update occurred.",
      "The audit collector's first run stopped on an incorrectly transcribed uploaded filename. collection.stderr preserves that failure. The filename was corrected only in the new ignored audit collector; collection2.stdout/stderr record the successful read-only collection. No application check failed or was retried.",
      "preservation.json records ending equality of branch, HEAD, tree, parent, refs, index/staged flags, all 4,763 prior source/input hashes and all retained historical-evidence hashes. Source/test diff introduced by this audit: empty.",
      "Tests/builds/qualification/application/provider/database operations: **NOT RUN**. No new receipt claims they ran.",
      "Large-diff text-query navigation outputs are included as explicitly assistive and non-authoritative. Final classifications use actual source, exact parent deltas and primary Owner records; assistive guesses (for example volatile bootstrap pointers being persisted fields) are not adopted.",
      "SHA256SUMS and SHA256SUMS.json bind every package entry other than the checksum ledgers themselves. The ZIP is CRC-checked and every entry digest independently rechecked after creation; external ZIP size/hash are in delivery.json.",
      "",
      "## Final state",
      "Read-only crosswalk delivered. Development publication BLOCKED. U2 OPEN. U3/U4 inactive. No unsupported PASS/CLOSED claim."]
    return "\n".join(s)+"\n"
def preserve():
    b=load("before.json");now=a.base.state()
    sourceNow=a.prior.hashes(b["sourceHashes"])
    history=load("historical-hashes.json")
    historicNow=a.prior.hashes(history)
    checks={"gitIdentityIndexFlagsRefsEqual":now==b["git"],
      "workingTreeClean":not a.git("status","--porcelain=v1"),
      "stagedEmpty":not now["staged"],
      "all4763SourceHashesEqual":sourceNow==b["sourceHashes"],
      "allHistoricalEvidenceHashesEqual":historicNow==history,
      "noSourceAuditDiff":not a.git("diff","--",*b["sourceHashes"].keys())}
    save("preservation.json",{"observedAtUTC":datetime.now(timezone.utc).isoformat(),
      "checks":checks,"endingGit":now,"sourceFilesChecked":len(sourceNow),
      "historicalEvidenceFilesChecked":len(history),
      "statusPorcelain":a.git("status","--porcelain=v1").decode(),
      "sourceDiscrepancies":[n for n,h in sourceNow.items() if h!=b["sourceHashes"][n]],
      "historicalDiscrepancies":[n for n,h in historicNow.items() if h!=history[n]]})
    if not all(checks.values()):raise RuntimeError("Preservation discrepancy; do not claim preserved")
    print(json.dumps(checks,indent=2))
def package():
    assert all(load("preservation.json")["checks"].values())
    target=O/"RAHAL_P2.12_U2_PROTECTED_SEMANTIC_OWNER_AUTHORITY_AUDIT.zip"
    files={str(p.relative_to(O)):p.read_bytes() for p in O.rglob("*")
           if p.is_file() and p!=target and p.name not in ("delivery.json","SHA256SUMS","SHA256SUMS.json","package.stdout","package.stderr")
           and "__pycache__" not in p.parts}
    sums={n:sha(v) for n,v in sorted(files.items())}
    text("SHA256SUMS","".join(h+"  "+n+"\n" for n,h in sums.items()))
    save("SHA256SUMS.json",sums)
    with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=7) as z:
        for n,v in files.items():z.writestr(n,v)
        z.writestr("SHA256SUMS",(O/"SHA256SUMS").read_bytes())
        z.writestr("SHA256SUMS.json",(O/"SHA256SUMS.json").read_bytes())
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        assert all(sha(z.read(n))==h for n,h in sums.items())
        assert set(z.namelist())==set(sums)|{"SHA256SUMS","SHA256SUMS.json"}
    d={"file":str(target.relative_to(R)),"bytes":target.stat().st_size,
       "sha256":sha(target.read_bytes()),"checksumEntries":len(sums),
       "crcVerified":True,"everyEntryDigestVerified":True}
    save("delivery.json",d);print(json.dumps(d,indent=2))
if __name__=="__main__":{"build":build,"preserve":preserve,"package":package}[sys.argv[1]]()
