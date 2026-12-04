"""Render read-only recovery findings; never writes to any production registry."""
import json, re, hashlib, zipfile, subprocess
from collections import Counter
from pathlib import Path
import recover as r
p=r.packet
def copy(path,name):
 data=(r.ROOT/path).read_bytes();out=r.OUT/"recovered-inputs"/name;out.parent.mkdir(parents=True,exist_ok=True)
 with out.open("xb") as f:f.write(data)
 return {"path":path,"copy":"recovered-inputs/"+name,"sha256":r.sha(data),"bytes":len(data)}
sources=[]
def source(id,path,name,section,classification,date,conclusion):
 d=copy(path,name);d.update(id=id,section=section,classification=classification,date=date,conclusion=conclusion);sources.append(d);return d
odr=source("E-ODR","generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.pdf",
 "RAHAL_Owner_Decision_Register.pdf","§6 (P2.12 directions), §12 (limits)",
 "VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL","2026-11-09",
 "General approved directions, not exact Guard SQL approval; §12 disclaims source, SQL, qualification and execution authorization.")
source("E-ODR-TEXT","generated-artifacts/p212-readiness-audit-20261126/authority/RAHAL_Owner_Decision_Register.txt",
 "RAHAL_Owner_Decision_Register.txt","§6 and §12",
 "VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL","2026-11-09",
 "Verified byte-identical fresh pdftotext -layout extraction of E-ODR; no literal Guard-name or definition-hash approval.")
source("E-LOCK","generated-artifacts/p212-readiness-audit-20261126/authority/P2.12_LOCKSTEP_v1.0.pdf",
 "P2.12_LOCKSTEP_v1.0.pdf","§4 / R3, R4 and R5",
 "VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL","UNKNOWN",
 "Requires complete source-based Guard metadata/dispositions and physical acceptance; does not name or approve exact candidate SQL.")
source("E-LOCK-TEXT","generated-artifacts/p212-readiness-audit-20261126/authority/P2.12_LOCKSTEP_v1.0.txt",
 "P2.12_LOCKSTEP_v1.0.txt","§4 / R3, R4 and R5",
 "VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL","UNKNOWN",
 "Fresh extraction matches retained text. Lines 166–207 give Guard requirements; 210 onward defines bounded Inspector and acceptance obligations.")
source("E-A361","attached_assets/RAHAL_P2.12_A36.1_MASTER_SEQUENTIAL_EXECUTION_AND_CLOSURE_1795287781339.md",
 "A36.1.md","§§5.2,11.1",
 "VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL","UNKNOWN",
 "Explicitly describes A20 fallback as denial-only and proposal data as unenforced; requires individual reconciliation and approved semantics before installation, not approval by count.")
source("E-SB","attached_assets/0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md",
 "preceding-specification.md","Parts 1–3; SB:605, SB:1086, SB:2343",
 "SOURCE_REFERENCE_ONLY","Part 1: 2026-11-02 18:39:11; Part 2: 2026-11-02 18:54:42; Part 3: UNKNOWN",
 "Recovered historical proposal bytes only. Preamble explicitly distinguishes preceding Permit material from final Option B. No exact current Owner approval inferred.")
source("E-DESIGN","docs/p212-mutation-guard-design.md","mutation-guard-design.md",
 "§§0,1,3–7","SOURCE_REFERENCE_ONLY","UNKNOWN",
 "Design/proposal and citations to absent accepted-part/continuity documents; not original approvals and not proof of operational installation.")
source("E-G1-G10","artifacts/rahal/lib/rawEvidence/persistence/guardResponsibilities.node.ts",
 "guardResponsibilities.node.ts","G1_G10_RESPONSIBILITIES / HISTORICAL_GUARD_BODY_EVIDENCE",
 "SOURCE_REFERENCE_ONLY","UNKNOWN",
 "Current source responsibility/gap map and source-declared DROP dispositions, not authenticated A10/A20/A21 documents.")
source("E-NAMES","artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts",
 "operationalGuards.node.ts","OPERATIONAL_PROPOSAL_RECONCILIATION[17]",
 "CONFLICTING_EVIDENCE","UNKNOWN","Current source name permits_delete_guard; not an Owner naming decision.")
source("E-NAME-TEST","artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.test.ts",
 "operationalGuards.node.test.ts","expectedNames[17], lines 15–29",
 "CONFLICTING_EVIDENCE","UNKNOWN","Maintained oracle expects v2_permits_delete_guard; not an Owner naming decision.")
source("E-CATALOG","artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts",
 "guardCatalog.node.ts","GUARD_DRAFTS and retained Permit reconciliation",
 "SOURCE_REFERENCE_ONLY","UNKNOWN","Exact source drafts/dispositions; references A10 §6 but does not reproduce its full directive.")
source("E-DENIAL","artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts",
 "guardSpecification.node.ts","V2_DESIGN_GUARD_SPECIFICATION",
 "SOURCE_REFERENCE_ONLY","UNKNOWN","A20 §13 citation and 27 denial-only definitions, not proof the complete governing A20 document is present.")
for glob,entry,id in [
 ("RAHAL_P2.12_A40.17_MASTER_HANDOFF_*.zip","A40.17_OWNER_DECISION_PACKET.md","E-A4017"),
 ("RAHAL_P2.12_A40.18_MASTER_HANDOFF_*.zip","A40.18_OWNER_DECISION_PACKET.md","E-A4018")]:
 archive=next((r.ROOT/"attached_assets").glob(glob))
 with zipfile.ZipFile(archive) as z:b=z.read(entry)
 out=r.OUT/"recovered-inputs"/entry
 with out.open("xb") as f:f.write(b)
 sources.append({"id":id,"path":str(archive.relative_to(r.ROOT))+"!"+entry,"copy":"recovered-inputs/"+entry,
 "sha256":r.sha(b),"archiveSha256":r.sha(archive.read_bytes()),"bytes":len(b),"date":"UNKNOWN",
 "section":"Decision 3 / D-ORACLE; D-D9A / Sequence / Close where present",
 "classification":"SOURCE_REFERENCE_ONLY" if id=="E-A4017" else "VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL",
 "conclusion":"Exact-definition approval recovery required; no automatic promotion or new operational approval. Other options or selected engineering mechanisms are not exact Guard SQL acceptance."})
directive=copy("attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-Guard-Owner-Re_1795813841049.txt","current-directive.txt")
prior=copy("generated-artifacts/p212-u2-guard-owner-review-20261127/owner-review-final/owner-review.json","prior-review-packet-UNCHANGED.json")
evidence=json.loads((r.OUT/"matching-evidence.json").read_text())
curated=[v for v in evidence if any(
 (s.startswith(("artifacts/rahal/","attached_assets/","docs/p212","generated-artifacts/p212","scripts/p212")) and not "/node_modules/" in s)
 for s in v["aliases"]) and (v["names"] or v["definitionHashMatches"] or any(
 re.search(r"(?<![\w-])A(?:10|20|21)(?![\w-])|Owner.Decision.Register|Guard Oracle",h["text"]) for h in v["hits"]))]
r.write("relevant-evidence-index.json",curated)
matrix=[]
for row in p["records"]:
 n=row["definition"]["name"];h=row["definitionHash"]
 hits=[v for v in curated if h in v["definitionHashMatches"] or n in v["names"] and any(re.search(
  r"(?<![A-Za-z0-9_])"+re.escape(n)+r"(?![A-Za-z0-9_])",x["text"]) for x in v["hits"])]
 matrix.append({"candidate":row["key"],"name":n,"definitionSha256":h,"definitionSource":row["source"],
 "sourceDisposition":row["proposedDisposition"],"sourceDispositionEvidence":row["dispositionEvidence"],
 "sourceDispositionClassification":"SOURCE_REFERENCE_ONLY",
 "classification":"CONFLICTING_EVIDENCE" if row["sourceConflictIds"] else "MISSING_APPROVAL",
 "verifiedExactOwnerApprovals":[],"historicalReferences":[{"sha256":v["sha256"],"locations":v["aliases"][:5],
 "classification":"SOURCE_REFERENCE_ONLY"} for v in hits],
 "invariantCoverage":row["requirements"],"conflicts":row["sourceConflictIds"],
 "governingOriginals":{"A10 §6":"MISSING_SOURCE","A20 §13":"MISSING_SOURCE","A21 §§4–10":"MISSING_SOURCE"},
 "existingDecisionOutsideSearchedCorpus":"UNKNOWN",
 "missingEvidence":"Applicable original Owner record binding exact identity + bytes/hash + disposition + invariant coverage + source identity + supersession/conflict resolution.",
 "minimumOwnerInput":"First recover any already-applicable approval; only if none can be evidenced, decide this exact definition/disposition or a source-bound replacement. This report does not request reapproval of established general principles."})
r.write("candidate-approval-matrix.json",matrix)
history=[]
for e in p["historicalEditions"]:
 lines=(r.ROOT/e["source"]["path"]).read_bytes().splitlines(keepends=True)
 raw=b"".join(lines[e["first"]-1:e["last"]])
 assert r.sha(raw)==e["definitionHash"] and len(raw)==e["bytes"]
 history.append({"edition":e["id"],"name":e["name"],"source":e["source"],"range":[e["first"],e["last"]],
 "bytes":len(raw),"definitionSha256":r.sha(raw),"classification":"MISSING_APPROVAL",
 "rawProposalEvidence":"E-SB","dropDispositionEvidence":"E-G1-G10 / E-CATALOG; original A10 §6 not recovered",
 "dropDispositionClassification":"SOURCE_REFERENCE_ONLY","verifiedExactOwnerApprovals":[],
 "conclusion":"Historical proposal and source-declared DROP, not independently recovered original Owner DROP or current exact SQL approval."})
r.write("historical-permit-editions.json",history)
general={
 "G1":["E-LOCK §4/R3","E-A361 §11.1","E-ODR §6 / Nested Invocation and Authority separation"],
 "G2":["E-LOCK §4/R3","E-ODR §6 / atomic E/S/W direction, not general exact SQL ordering"],
 "G3":["E-ODR §6 / distinct CORE_WRITER Authority versus COORDINATOR Permit origin","E-LOCK §4/R3"],
 "G4":["E-ODR §6 / Duplicate Permit: RESOLVED_EXISTING and no content-owner transfer"],
 "G5":["E-ODR §6 / RECOVER + Repository Control; timeout/PID/heartbeat alone not authority",
       "E-A4018 / D-D9A: keep activation unchanged pending exact evidence","current §4D: no D9A activation"],
 "G6":["E-LOCK §4/R3","E-A361 §11.1","E-SB historical proposals only"],
 "G7":["E-ODR §6 / Copy, Restore, Clone: preserve Lineage/incarnation/counters"],
 "G8":["E-A4018 / D-D9A / Sequence / Close","current §4D prohibits Sequence A/B or invented Close/Survivor semantics"],
 "G9":["E-ODR §6 / B4: separate Initial Holds, Outcome, Recovery, Physical Emergency; no double counting",
       "E-A4018 / D-B03: real provider contract required, no automatic local substitute"],
 "G10":["E-LOCK §4/R3 and R5","E-ODR §6 / Recovery and final evidence direction","current §4D: no invented Close semantics"]}
gaps=[]
anchors={
 "G1":["model.ts:1071 reduceInvocation","model.ts:728 journalChargeImage"],
 "G2":["repository.ts retained Journal handling","guardSpecification.node.ts:58–67 missing/deferred"],
 "G3":["namespace.ts:8,27 Authority/check","guardSpecification.node.ts:74 requireV2OperationalGuardSpecification"],
 "G4":["model.ts validatePermitFacts/reduceInvocation","repository.ts Prepare/Publish ownership paths"],
 "G5":["recovery.ts:19 verifyInvocationReplay","namespace.ts:115 checkBarrier"],
 "G6":["repository.ts:359 publish / :367 publishRecovered","guardResponsibilities G6"],
 "G7":["namespace.ts:56 allocateSession / :82 checkWriter","sqlite.node.ts identity/check domains"],
 "G8":["lifecycle.ts:65 close","guardSpecification.node.ts deferred topics"],
 "G9":["model.ts:728 journalChargeImage","repository.ts retained resource accounting"],
 "G10":["lifecycle.ts:100 finalizeSession","recovery.ts replay and barrier requirements"]}
for g in p["ownerDecisions"]:
 id=g["id"]
 gaps.append({"id":id,"invariant":g["invariant"],"classification":"SOURCE_REFERENCE_ONLY",
 "governingSourceClaim":g["evidence"],"recoveredDirectionEvidence":general[id],
 "missingOriginalAuthority":{"classification":"MISSING_SOURCE","references":["A10 §6","A20 §13","A21 §§4–10",
 "generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md"]},
 "missingExactDefinitionApproval":{"classification":"MISSING_APPROVAL","candidateKeys":[x["candidate"] for x in matrix if id in x["invariantCoverage"]]},
 "existingCoreSourceAnchors":anchors[id],"currentSourceDeclaredEngineeringGap":g["missing"],
 "engineeringGapScope":"Static retained catalog/transition requirement, not a claim that all native/Owner/Guardian source is absent.",
 "missingTestEvidence":"No new SQL/database/native acceptance run is authorized or performed. Packet tests/comparators do not establish successful SQL enforcement. Prior naming regression remains unchanged.",
 "providerRuntimeAuthority":"B03 authenticated provider reservation/release remains outside this recovery; no provider authority is inferred." if id=="G9" else
 "Runtime/actor/physical qualification remains separate and unverified by this static recovery; not a missing semantic Owner decision by default.",
 "contradictoryOrSupersededEvidence":"Historical Permit images/numbering and source-only DROP/supersession claims cannot override current boundaries; original superseding records are not fully recovered." if id in ("G4","G5","G8") else
 "No source-bound exact Owner conflict resolution recovered; candidate naming conflict separately recorded.",
 "doNotAskAgain":general[id],"nextEngineeringInput":g["loader"]})
r.write("G1-G10-authority-and-gap-matrix.json",gaps)
r.write("authority-sources.json",sources)
for file in ("model.ts","repository.ts","namespace.ts","lifecycle.ts","recovery.ts","sqlite.node.ts"):
 copy("artifacts/rahal/lib/rawEvidence/persistence/"+file,file)
audit={"executionAuthority":directive,"priorReviewPacket":prior,"exactApprovalCount":0,
 "candidateCount":len(matrix),"classifications":dict(Counter(x["classification"] for x in matrix)),
 "fullOriginalSources":{"A10 §6":"MISSING_SOURCE","A20 §13":"MISSING_SOURCE","A21 §§4–10":"MISSING_SOURCE"},
 "existenceOutsideSearch":"UNKNOWN","namingConflict":p["sourceConflicts"][0],
 "permitDeleteCandidateSha256":next(x["definitionSha256"] for x in matrix if x["conflicts"]),
 "u2":"OPEN","r3":"OPEN","operationalGuardOracleAccepted":False,"u3":"NOT_ACTIVATED","u4":"NOT_ACTIVATED"}
r.write("recovery-conclusions.json",audit)
human=["# Per-candidate approval evidence matrix — all 76 candidates","",
 "This report is not an approval registry. Exact Owner approval records recovered: **0**.",
 "No decision is inferred from similar SQL, source comments, test assertions, packet matching or general approved directions.",
 "A10 §6, A20 §13 and A21 §§4–10 are cited but their full original governing text remains MISSING_SOURCE.",
 "Missing evidence is not proof that a decision never existed outside the searched local corpus.",""]
for x in matrix:
 human += [f"## {x['candidate']}",f"- Classification: **{x['classification']}**",
 f"- Exact definition SHA-256: `{x['definitionSha256']}`",
 f"- Current source: `{x['definitionSource']['path']}` / `{x['definitionSource']['symbol']}`",
 f"- Current source SHA-256: `{x['definitionSource']['sha256']}`",
 f"- Proposed/source disposition: **{x['sourceDisposition']}**; classification **SOURCE_REFERENCE_ONLY**.",
 f"- Invariants: {', '.join(x['invariantCoverage'])}.",
 f"- Current exact Owner approval: **MISSING_APPROVAL**; authenticated bindings recovered: **none**.",
 f"- Full source-reference/definition-hash occurrence trail: candidate-approval-matrix.json ({len(x['historicalReferences'])} unique content inputs).",
 f"- Required: {x['missingEvidence']}",
 f"- Minimum next input: {x['minimumOwnerInput']}",""]
with (r.OUT/"CANDIDATE_MATRIX.md").open("x") as f:f.write("\n".join(human))
print(json.dumps({"candidates":len(matrix),"history":len(history),"Grows":len(gaps),"authoritySources":len(sources),
 "currentExactApprovals":0,"relevantUniqueInputs":len(curated),"classifications":audit["classifications"]},indent=2))
