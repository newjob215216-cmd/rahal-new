"""F01 final preservation, source crosswalk and downloadable evidence package."""
import json,re,sys,zipfile,hashlib
from pathlib import Path
from datetime import datetime,timezone
import evidence as e
O=e.OUT;R=e.ROOT;P=e.P
def load(n):return json.loads((O/n).read_text())
def canonical(x):return json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=True).encode()
def function(text,name):
 match=re.search(r"(?m)^static(?: inline)? [^\n]*\b"+re.escape(name)+r"\([^;]*?\)\s*\{",text)
 assert match,name
 # These audited functions contain no unbalanced braces in string literals.
 start=match.start();at=match.end()-1;depth=0
 for end in range(at,len(text)):
  if text[end]=="{":depth+=1
  elif text[end]=="}":
   depth-=1
   if not depth:return text[start:end+1]
 raise ValueError(name)
def finish():
 b=load("before.json");after=e.old.base.state();now=e.hashes(b["sourceHashes"])
 changes=sorted(n for n,h in now.items() if h!=b["sourceHashes"][n])
 assert changes==sorted(e.PATHS)
 assert after==b["git"]
 assert not e.git("diff","--cached") and not e.git("ls-files","--others","--exclude-standard")
 historic=load("historical-hashes.json")
 assert e.hashes(historic)==historic
 assert e.git("diff","--name-only").decode().splitlines()==changes
 skills=load("skills.json")
 assert all(e.sha((R/".agents/skills"/n).read_bytes())==v["sha256"]==
  e.sha((R/".github/skills"/n).read_bytes()) for n,v in skills.items())
 before=(O/"before-images"/e.PATHS[0]).read_text();current=(R/e.PATHS[0]).read_text()
 protected=["r403_metadata_valid","r403_provider_valid","r403_quarantine",
  "r403_record_for","r418_reference_commit","r403_namespace_commit",
  "r403_recover_base_raw","r418_reference_recover","r403_recover_readonly","r403_recovery_open"]
 preserved={}
 for name in protected:
  previous=function(before,name);present=function(current,name)
  assert previous==present
  preserved[name]={"byteIdentical":True,"sha256":e.sha(present.encode())}
 oldProvision=function(before,"r403_bootstrap_provision")
 newProvision=function(current,"r403_bootstrap_provision")
 start=oldProvision.index("  for(unsigned c=0;c<10;c++){")
 end=oldProvision.index("  /* Reserve all bytes in R39",start)
 expected=oldProvision[:start]+"  if(!r403_bootstrap_quantities(required,&b->metadata))return r403_quarantine(b);\n"+oldProvision[end:]
 assert expected==newProvision
 types=re.findall(r"typedef struct\s*\{.*?\}\s*\w+\s*;",before,re.S)
 assert types==re.findall(r"typedef struct\s*\{.*?\}\s*\w+\s*;",current,re.S)
 assert re.findall(r"enum\s*\{[^}]*\}",before)==re.findall(r"enum\s*\{[^}]*\}",current)
 oldTest=(O/"before-images"/e.PATHS[1]).read_text();newTest=(R/e.PATHS[1]).read_text()
 insertionStart=newTest.index("static unsigned f01_auth_calls;")
 insertionEnd=newTest.index("#ifndef RAHAL_PURE_MODEL_ENTRY",insertionStart)
 assert (newTest[:insertionStart]+newTest[insertionEnd:]).replace(" f01_quantity_contract();\n","")==oldTest
 assert (R/e.PATHS[2]).read_bytes().startswith((O/"before-images"/e.PATHS[2]).read_bytes())
 e.save("protected-source-comparison.json",{"unchangedFunctions":preserved,
  "A403TypedefsByteIdentical":True,"A403EnumsByteIdentical":True,
  "bootstrapProvisionOnlyExistingQuantityBlockReplaced":True,
  "allExistingCAssertionsRetained":True,"allExistingStaticAssertionsRetained":True,
  "other4760AuditedInputsByteIdentical":True})
 e.write("complete.diff",e.git("diff","--binary","--full-index"))
 e.write("ending-status.txt",e.git("status","--porcelain=v1"))
 e.save("after-source.json",now)
 inventory=[{"path":n,"beforeSHA256":b["sourceHashes"][n],"afterSHA256":now[n],
             "kind":"production" if n.endswith(".h") else "maintained regression"} for n in changes]
 e.save("changed-file-inventory.json",inventory)
 e.save("preservation.json",{"observedUTC":datetime.now(timezone.utc).isoformat(),
  "startingGit":b["git"],"endingGit":after,"gitIdentityAndIndexRefsUnchanged":True,
  "onlyThreeAuthorizedUnstagedPaths":changes,"untrackedSource":[],"stagedEmpty":True,
  "auditedInputsChecked":len(now),"unchangedOtherInputs":len(now)-len(changes),
  "historicalFilesChecked":len(historic),"historicalHashesAllEqual":True,
  "eightCanonicalMirrorsAllEqual":True,
  "remoteRefLimit":"No fresh GitHub or Git transport calls in F01; prior authenticated Development/Main observations are historical, not newly verified.",
  "qualification":"NOT RUN","publication":"BLOCKED"})
 # Canonical scoped Umbrella input (not an invented whole-project manifest).
 m=load("before-manifest.json")
 union={"files":m["files"],"missing_paths":m["missing_paths"],
  "excluded_paths":{n:v for n,v in m["excluded_paths"].items() if v!="outside explicit source scope"}}
 graph=sorted((O/"starting-parent-graph.txt").read_text().splitlines())
 u={"format":"rahal-umbrella-baseline-v1","repository":m["identity"]["repository_root"],
  "branch":b["git"]["branch"],"head":b["git"]["head"],"tree":b["git"]["tree"],
  "parent_commit_graph_sha256":e.sha(("\n".join(graph)+"\n").encode()),
  "staged_content_sha256":e.sha((O/"starting-index-entries.raw").read_bytes()),
  "working_diff_sha256":e.sha((O/"starting-working.diff").read_bytes()),
  "untracked_manifest_sha256":e.sha(canonical({})),
  "source_manifest_sha256":e.sha(canonical(union)),
  "references":{"owner_master_directive_sha256":load("authority.json")["sha256"],
                "prior_stabilization_package_sha256":b["auditSHA256"]}}
 e.save("umbrella-inputs.json",u);e.save("umbrella-fingerprint.json",{
  "sha256":e.sha(canonical(u)),"sourceScope":"257 scoped files plus supplemental full 4763-input audited comparison; not a whole-filesystem backup"})
 e.save("before-source-manifest-union.json",union)
 # Exact line-bound source/data-flow map, including independent prerequisites.
 steps=[
 ("inspectionGuardianA27.node.c","metadata_authority403","Native callback table binds the existing reserve/verify/consume/settle functions; no new installer."),
 ("inspectionGuardianA27.node.c","r403_bootstrap_provision(&bootstrap403","engine_admit39 calls bootstrap only after complete policy/root hold; real provider gate remains unavailable."),
 ("bootstrapJournalA403.node.h","R40ProviderQuantity required[10]={{0}}","Two base journals, two references and one Scratch directory; only three categories have bootstrap requirements."),
 ("localMetadataA422.node.h","static int r422_metadata_reserve(","Existing native allocator: epoch/namespace/root/source identity plus independent provider readiness."),
 ("localMetadataA422.node.h","static int r422_provider_ready(","RESERVED, verifier, complete R39 policy, unexpired shaped provider body and COW/replication requirements unchanged."),
 ("localMetadataA422.node.h","out[c]=*limit;","Pure validation retains every authenticated external ceiling; checked aggregate addition, no local hold."),
 ("localMetadataA422.node.h","for(unsigned i=0;i<5;i++){","Exactly five actual bootstrap R39 holds before all four journal O_CREAT/fallocate operations."),
 ("localMetadataA422.node.h","s->category=i==4?R39_SCRATCH:R39_CLEANUP_JOURNAL","Objects/IDs/one-inode-one-entry, rounded sizes, Registry subtraction and existing metadata charges unchanged."),
 ("localMetadataA422.node.h","static int r422_metadata_verify(","Exact receipt/Guardian/root/epoch/source/volume, held inode/extent identity and aggregate physical budget checks unchanged."),
 ("bootstrapJournalA403.node.h","if(!r403_bootstrap_quantities(required,&b->metadata))","Corrected consumer checks bootstrap minima and mandatory metadata; future ceilings are not misread as local reservations."),
 ("bootstrapJournalA403.node.h","authority->consume(&b->metadata,i,","Borrow already-held native object leases; no new issuer or widening of bootstrap holds."),
 ("bootstrapJournalA403.node.h","if(!r403_provider_valid(b))","Independent authenticated provider/expiry gate, all-category provider upper bounds, and per-FD physical checks remain mandatory."),
 ("localMetadataA422.node.h","static int r422_metadata_consume(","Only existing slot4 directory intent can permit Scratch mkdir; no category ceiling is a creation permit."),
 ("metadataLifecycleWave2.node.h","static int r422_plan(","Later objects need exact source/category/dimensions/namespace, real provider/physical metadata checks and per-object intent."),
 ("metadataLifecycleWave2.node.h","static int r422_reserve_hook(","Existing R39 commit validates and consumes that intent atomically; absent intent/capacity refuses without ledger mutation."),
 ("localStorageA40.node.h","int rc=r39_reserve(l->issuer,object,epoch,request,&id)","All typed local file categories reserve canonically, journal intent, then openat."),
 ("guardianSharedA420.node.h","r39_reserve(&engine39,generation","SHM retains its own dimensional plan, hold and durable intent before memfd."),
 ("markerLifecycleWave3.node.h","r39_reserve(&engine39","Source controls retain their own canonical hold and durable intent before physical effects."),
 ]
 flow=[]
 for file,needle,meaning in steps:
  lines=(R/P/file).read_text().splitlines()
  hits=[{"line":i,"text":s} for i,s in enumerate(lines,1) if needle in s]
  assert hits,(file,needle)
  flow.append({"path":P+file,"locations":hits,"meaning":meaning,
                "sourceSHA256":now[P+file]})
 e.save("call-and-data-flow.json",flow)
 receipts={p.name:json.loads(p.read_text())["exitCode"] for p in O.glob("*.receipt.json")}
 assert all(v==0 for n,v in receipts.items() if n!="focused-static-wiring.receipt.json")
 assert receipts["focused-static-wiring.receipt.json"]==1
 e.save("command-results.json",receipts)
 tools=json.loads((O/"tooling-runtime-identity.stdout").read_text())
 toolpaths=[tools["executable"],"generated-artifacts/p212-a34/sqlite-sdk/sqlite3.h",
 "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node/node_api.h",
 "node_modules/typescript/lib/tsc.js","node_modules/.pnpm/@types+node@22.20.4/node_modules/@types/node/package.json"]
 e.save("tool-input-observations.json",{"workspaceRuntime":tools,"files":[
  {"path":n,"resolved":str((R/n).resolve()),"sha256":e.sha((R/n).read_bytes())}
  for n in toolpaths],"observed":"Packaging time; retained Node 26 executable was not run. Headers only are not runtime qualification."})
 e.write("REPORT.md",report(b,after,inventory,flow,receipts).encode())
 # Deliver all safe scoped persistence source and canonical skill files.
 final=load("after-manifest.json")
 copied={}
 for n,entry in final["files"].items():
  if (R/n).is_file():
   data=(R/n).read_bytes();e.write("source/"+n,data);copied[n]=e.sha(data)
 e.save("source-inventory.json",copied)
 e.write("reproduction-inputs/scripts/p212/allocation-inventory-a402.mjs",(R/"scripts/p212/allocation-inventory-a402.mjs").read_bytes())
 e.write("reproduction-inputs/scripts/rahal_source_manifest.py",(R/"scripts/rahal_source_manifest.py").read_bytes())
 for name in ("ODR.pdf","ODR.txt","W2.txt","W3.txt","W4I.txt"):
  e.write("authority/"+name,(e.AUDIT/"authority"/name).read_bytes())
 for name in ("REPORT.md","findings-and-blockers.json","owner-register-provenance.json","authority-register.json"):
  e.write("prior-audit/"+name,(e.AUDIT/name).read_bytes())
 # Seal new before-images only; no historical or live source permissions change.
 for p in list((O/"before-images").rglob("*"))+[O/"before.json",O/"before-manifest.json"]:
  if p.is_file():p.chmod(0o400)
 print(json.dumps({"changed":inventory,"gitUnchanged":True,"sourceFilesDelivered":len(copied),
  "pureAssertions":780,"f01Assertions":209,"staticTests":19,"U2":"OPEN"},indent=2))
def report(b,after,inventory,flow,receipts):
 s=["# RAHAL P2.12 U2 — F01 bounded source correction",
  "",
  "**F01: SOURCE CORRECTED / PURE-STATIC REGRESSIONS PASSED. Not native/provider acceptance.**",
  "**U2 OPEN; U3/U4 INACTIVE; Development publication BLOCKED. All changes unstaged.**",
  "",
  "## Authority and baseline",
  "| Requirement | Exact Owner authority | Permitted action | Remaining dependency / consequence |",
  "|---|---|---|---|",
  "| Retain external ceilings separately from local holds | Current directive §§2–4 | Correct only the existing consumer and directly required maintained tests | No new record meaning, capacity or provider authority |",
  "| Direct checks only | Current directive §§5,7 | Pure/static regressions; compile-only; affected TS diagnostics | No actor/SQLite/provider/Node26/U2 acceptance |",
  "| Preserve other findings and Git | Current directive §§1,6,8 | Read-only baseline and complete change evidence | F02/F03/F05 and all seven publication conditions remain unresolved |",
  "",
  f"Audited package SHA-256 verified: `{b['auditSHA256']}`.",
  "All eight canonical skills read; complete mirror sets are byte-identical before and after. No skill is missing.",
  "",
  "| Identity | Start | End |","|---|---|---|"]
 for key in ("branch","head","parent","tree","index","flags"):
  s.append(f"| {key} | `{b['git'][key]}` | `{after[key]}` |")
 s += ["",
  "Start: clean tree, empty staged diff. End: exactly the three authorized unstaged modifications, no untracked source, staged diff still empty. All local refs byte-identical. No Git write occurred.",
  "The previously audited R4 descendant remains committed at HEAD; it was not recreated as unstaged work. Source identity was not restored from an archive.",
  "GitHub Development `1b6bf883b7704220dec1e290ad1ed99d0e70a72d` and GitHub Main `f53eabb3c6a552b603d9d169a146281a765d2f86` are the prior audit's authenticated observations. No fresh remote call or push occurred in F01; no claim of new remote synchronization is made.",
  "Scoped canonical manifest: 257 files. Supplemental audited-input comparison: all 4,763 files; exactly three changed, all other 4,760 unchanged. Historical evidence remained byte-identical. See preservation.json and scoped Umbrella inputs/fingerprint.",
  "",
  "## Exact previous and corrected behavior",
  "Previously, r422_metadata_quantities retained every category's authenticated external ceilings, while r403_bootstrap_provision rejected any nonzero ceiling outside CleanupJournal/Registry/Scratch. Legitimate future capacity was therefore misread as a bootstrap reservation claim.",
  "The correction extracts only the existing quantity predicate into private static-inline r403_bootstrap_quantities and calls it at the same consumer location. It preserves byte/inode/entry minima and both required metadata checks, and removes only the inappropriate future-category-zero restriction. No external ceiling is clipped, discarded or zeroed.",
  "The extraction is connected production code, not a helper-only replacement: the actual r403_bootstrap_provision invokes it and retains the same quarantine branch. It supplies a pure test seam so the real predicate can be tested without physical provisioning. It is not sufficient authority to open anything.",
  "A422, R39, provider protocol/authentication, five-slot allocator, object identities, bootstrap quantities, independent physical verification, Source/namespace identity, release predicates and journal representation were not changed. R403LocalReceipt already carries those external ceilings under the explicit current directive's §3A–C interpretation; no new persisted meaning/layout is introduced.",
  "",
  "## Changed paths and exact SHA-256",
  "| Path | Before | After |","|---|---|---|"]
 for r in inventory:s.append(f"| `{r['path']}` | `{r['beforeSHA256']}` | `{r['afterSHA256']}` |")
 s += ["",
  "Full production and test diff: complete.diff. Exact before-images: before-images/. Complete current scoped persistence source and eight mirrored skills: source/.",
  "",
  "## Complete call and data-flow map",
  "| Exact source | Current lines | Data / authority meaning |","|---|---|---|"]
 for r in flow:s.append("| `"+r["path"]+"` | "+", ".join(str(x["line"]) for x in r["locations"])+" | "+r["meaning"]+" |")
 s += ["",
  "### Why no local bootstrap widening occurred",
  "localMetadataA422.node.h is byte-identical to the audited baseline. Its first loop acquires exactly five existing canonical holds: two A403 journals, two A418 reference journals, and one child Scratch. Each retains one inode/entry. Journal block rounding, CleanupJournal/Registry subtraction and every existing metadata/Scratch amount are unchanged. The subsequent four-file creation loop is unchanged. The correction does not claim those existing amounts equal all external ceilings, nor change how the existing allocator charges them.",
  "The A403 required vector starts at zero. Only CleanupJournal, Registry and Scratch assignments remain; all seven future required categories stay zero. Validating a receipt does not call r39_reserve or change any ledger byte. Actual later file/SHM/Source producers must still pass their independent canonical hold, metadata and first-effect gates. A ceiling is never a permit.",
  "",
  "## Focused verification by evidence level",
  "| Evidence level | Command / raw receipt | Result | Claim boundary |",
  "|---|---|---|---|",
  "| PURE C UNIT MODEL | focused-model-build / focused-model-tests | **780/780 assertions passed**: F01 209, other metadata/R39 159, lifecycle 412 | Maintained fixture model, not actor/provider/kernel qualification |",
  "| STATIC SOURCE WIRING | final-static-wiring | **19/19 tests passed** | Actual source ordering/shape; not execution of physical producers |",
  "| COMPILE ONLY | guardian-compile-only | GCC 16.2.0, -std=c11 -O2 -Wall -Wextra -Werror; exit 0 | Guardian object only, never executed |",
  "| TEST COMPILATION | focused-model-build | Same warnings-as-errors; exit 0 | Executable is only the maintained pure model, Guardian main renamed/not invoked |",
  "| SCOPED TYPES | scoped-types | TypeScript noEmit strict, ES2022/ESNext/Bundler with Node22 declarations; exit 0 | Only changed maintained TS test, not API/application suite |",
  "| SOURCE MANIFESTS | before-manifest-verify / after-manifest-verify | Exact scoped matches, exit 0 | Bytes and identity only; not qualification |",
  "| DIFF HYGIENE | diff-check | exit 0 | No whitespace errors |",
  "| NATIVE / PROVIDER ACCEPTANCE | NOT RUN | No claim | No SQLite, actor, real provider/R2 or retained Node26 invocation |",
  "",
  "Workspace Node tooling was v22.23.5. Retained Node26 headers were used only as compile input, not as a runtime. No application/Guardian executable was launched; the pure C harness runs calculations and intentionally invalid/test-only authority fixtures. Mocked terminal/release callbacks are never evidence of real provider acceptance.",
  "",
  "## Required ten regressions",
  "| # | Requirement | Actual evidence |","|---|---|---|",
  "| 1 | All-ten-category ceilings retained | Pure A422 output memcmp against every external category; actual A403 predicate accepts it without mutation |",
  "| 2 | Future ceilings do not create bootstrap holds | Entire ledger memcmp before/after quantity validation; actual predicate has no issuer/effect calls |",
  "| 3 | Existing bootstrap objects/dimensions preserved | Unchanged allocator SHA; strict actual-source zero-vector/three-category assignments, journal size formula and five-hold-before-four-effects ordering |",
  "| 4 | Ceiling alone cannot allocate later | All ten real R39 reserve attempts without metadata intent refuse atomically in the model |",
  "| 5 | Later producers need own hold before effects | All ten model categories issue one exact 68-unit object hold only after intent; actual file/temp, SHM and Source-control reserve→intent→effect source assertions retained |",
  "| 6 | Insufficient ceilings refuse | Every nonzero bootstrap-required byte/inode/entry dimension tested one below the requirement in A422 and the actual A403 predicate |",
  "| 7 | Missing bootstrap metadata refuses | CleanupJournal and Scratch metadata independently zeroed: both pure predicates reject |",
  "| 8 | Overflow/malformed inputs refuse | Each category UINT64_MAX byte+metadata overflow, null inputs, malformed provider string and existing dimension-overflow assertions |",
  "| 9 | Authentication/expiry preserved | Real pure provider-reserve function rejects a counted rejecting verifier, missing verifier, expired body and malformed shape; production authentication/readiness/physical functions byte-identical |",
  "| 10 | Quarantine/failure preserved | All ten holds remain charged after quarantine and cannot be destroyed; actual A403 failure still calls the byte-identical quarantine function; relevant lifecycle regressions pass |",
  "",
  "These are mixed pure/static proofs of the bounded correction. They do not certify every physical producer's complete implementation, whole-engine admission, or real bootstrap/native/provider acceptance.",
  "",
  "## Initial failures preserved and classified",
  "1. **Evidence Failure / CONFIRMED:** initial evidence wrapper attempted to save its receipt over before-manifest.json. Exclusive creation refused. The manifest/stdout/stderr remain untouched; original subprocess exit code is explicitly unrecorded. Wrapper receipts now use .receipt.json. Maintained verification of the existing manifest returned exit 0. No manifest recreation or application repair was performed.",
  "2. **Test Defect / CONFIRMED:** first static run passed 18 and failed the new assignment-list assertion, because it counted the required[10] array declaration as a category write. The new assertion was corrected to scan after the declaration and still compare the complete assignment list exactly. No production code was changed for this retry. Final affected suite passed 19/19. Both raw runs and full source-input hashes are included.",
  "The Node MODULE_TYPELESS_PACKAGE_JSON warning is retained; no prohibited package/config change was made to suppress it.",
  "",
  "## Remaining blockers and unit status",
  "- **F02 remains unresolved:** marker_present/engine_clear39 and startup/recovery semantics unchanged. Accepted absence/recovery evidence binding is still required.",
  "- **F03 remains unresolved:** complete A10/A20/A21 original records are not reconstructed. Operational Guard Oracle remains unaccepted; LOCKSTEP-U2-R3 and whole-engine resource work remain OPEN.",
  "- **F05 remains unresolved:** no TSEJ, two-phase provider protocol, new record meaning or bypass of RESERVED was introduced. Durable post-release settlement and real provider/terminal authority remain unproved.",
  "- **F04 preserved:** historical checkpoint correction/provenance and Git history unchanged.",
  "- **R4 is not closed. U2 is OPEN. U3/U4 are inactive.** Admission CLOSED; native materialization REFUSED; capacity NOT_RESERVED; accounting incomplete.",
  "- **Development publication BLOCKED.** No staging/commit/push/Actions, no production database/migration/deployment/API restart, no Main promotion, and no remote write.",
  "",
  "## Reproduction and package verification",
  "Every actual command, exit code, full source binding and raw stdout/stderr is retained in *.receipt.json / *.stdout / *.stderr. compile receipts identify the exact final generated source-bindings.h path; its inventory/header are included. No compiled production actor was executed.",
  "Rebuild the static inventory with the included maintained allocation-inventory script and a fresh ignored output directory, then use the recorded compiler arguments against that new header. Absolute paths in receipts identify the original local execution context, not portable runtime authority.",
  "SHA256SUMS and SHA256SUMS.json bind package contents except themselves. ZIP CRC and every manifest entry are independently checked after creation; delivery.json reports the ZIP's external SHA-256 and exact byte size.",
  ""]
 return "\n".join(s)
def package():
 preservation=load("preservation.json")
 assert preservation["gitIdentityAndIndexRefsUnchanged"]
 assert e.old.base.state()==preservation["endingGit"]
 assert e.hashes(load("after-source.json"))==load("after-source.json")
 assert e.hashes(load("historical-hashes.json"))==load("historical-hashes.json")
 target=O/"RAHAL_P2.12_U2_F01_CEILING_CORRECTION_SOURCE_AND_EVIDENCE.zip"
 files={str(p.relative_to(O)):p.read_bytes() for p in O.rglob("*") if p.is_file() and p!=target
        and p.name not in ("delivery.json","SHA256SUMS","SHA256SUMS.json","package.stdout","package.stderr")
        and "__pycache__" not in p.parts}
 sums={n:e.sha(v) for n,v in sorted(files.items())}
 e.save("SHA256SUMS.json",sums);e.write("SHA256SUMS","".join(h+"  "+n+"\n" for n,h in sums.items()).encode())
 with zipfile.ZipFile(target,"x",zipfile.ZIP_DEFLATED,compresslevel=7) as z:
  for n,v in files.items():z.writestr(n,v)
  for n in ("SHA256SUMS","SHA256SUMS.json"):z.writestr(n,(O/n).read_bytes())
 with zipfile.ZipFile(target) as z:
  assert z.testzip() is None and all(e.sha(z.read(n))==h for n,h in sums.items())
  assert set(z.namelist())==set(sums)|{"SHA256SUMS","SHA256SUMS.json"}
 d={"file":str(target.relative_to(R)),"bytes":target.stat().st_size,"sha256":e.sha(target.read_bytes()),
    "checksumEntries":len(sums),"crcAndEveryEntryDigestVerified":True}
 e.save("delivery.json",d);print(json.dumps(d,indent=2))
if __name__=="__main__":{"finish":finish,"package":package}[sys.argv[1]]()
