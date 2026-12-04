"""Seal the actual source, preservation evidence and report, append-only."""
import importlib.util,json,sys,zipfile,re
from pathlib import Path
spec=importlib.util.spec_from_file_location("e",Path(__file__).with_name("evidence.py"))
e=importlib.util.module_from_spec(spec);spec.loader.exec_module(e)
ROOT,OUT,P=e.ROOT,e.OUT,e.P

def location(file,needle):
    text=(ROOT/P/file).read_text()
    assert needle in text,(file,needle)
    return P+file+":"+str(text[:text.index(needle)].count("\n")+1)

def stage(number,title,file,needle,fn,authority,owner,transition,cleanup,coverage,missing):
    return {"stage":number,"requirement":title,"source":location(file,needle),"function":fn,
            "inputAuthority":authority,"resourceOwner":owner,"stateTransition":transition,
            "cleanupPath":cleanup,"evidenceReceipt":"r4-tests.json + r4-tests.stdout (controlled declarations/mocks); directory-witness.json for stage 6; no new native receipt",
            "testCoverage":coverage,"acceptance":"Source audited; controlled fixture only; production/native NOT VERIFIED",
            "missingPrerequisite":missing}

def finish():
    before=json.loads((OUT/"before.json").read_text())
    state=e.base.state()
    assert state==before["git"],"Git identity, index, staged entries, flags and refs must remain unchanged"
    old=json.loads((OUT/"before-source.json").read_text())
    now=e.hashes(old)
    changed=sorted(n for n in old if now[n]!=old[n])
    assert changed==sorted(e.PATHS)
    assert sorted(e.git("diff","--name-only").decode().splitlines())==changed
    assert not e.git("ls-files","--others","--exclude-standard")
    history=json.loads((OUT/"historical-evidence.json").read_text())
    assert e.hashes(history)==history
    for name in ("r4-tests","types","directory-witness","ci-review-render","mirrors","manifest-create","manifest-verify","diff-check"):
        receipt=json.loads((OUT/(name+".json")).read_text())
        assert receipt["exitCode"]==0,name
        assert e.sha((OUT/(name+".stdout")).read_bytes())==receipt["stdoutSha256"]
        assert e.sha((OUT/(name+".stderr")).read_bytes())==receipt["stderrSha256"]
    assert json.loads((OUT/"ci-review.json").read_text())["exitCode"]==1
    tests=(OUT/"r4-tests.stdout").read_text()
    assert "# tests 67\n" in tests and "# pass 67\n" in tests and "# fail 0\n" in tests
    assert '"childAttempts":0,"sqliteImports":0,"nativeAttempts":0' in tests
    types=json.loads((OUT/"types.stdout").read_text())
    assert not types["diagnostics"]
    end=json.loads((OUT/"github-end.json").read_text())["rows"]
    assert end[0]["data"]["object"]["sha"]==e.REMOTE
    assert end[1]["data"]["object"]["sha"]=="f53eabb3c6a552b603d9d169a146281a765d2f86"
    assert end[2]["data"]["total_count"]==0
    rows=[
      stage(1,"Trusted Source Lease","storeOwnership.node.ts","function acquire(","acquire / fixtureState",
       "Private fixture binding plus native guarded_acquire; not an application-supplied boolean","Fixture Owner + independent Guardian",
       "Idle -> exclusive inspected fixture lease","Native lease release only after source/deletion/closure proofs",
       "Integrated Inspector successful release-last and uncertainty/error cases","Accepted production quiescence/continuity/writable handoff"),
      stage(2,"Original MAIN Identity","storeOwnership.node.ts","function readSourceIdentity(","readSourceIdentity / inspectBoundedCore",
       "Pinned fixture root and lease; original identities include MAIN/WAL/SHM","Fixture Owner holding source descriptors",
       "Path metadata -> exact regular-file descriptor identities","One close attempt per owned descriptor; uncertainty latches",
       "Integrated byte copier and source verification assertions","Independent actual-runtime identity witness for application source"),
      stage(3,"MAIN/WAL/SHM consistency","storeOwnership.node.ts","async function inspectBoundedCore(","inspectBoundedCore / readV2InspectionFileIdentities",
       "Source lease plus baseline identity, reject orphan SHM/rollback journal","Fixture Owner",
       "Baseline identities -> pinned originals and bounded hashes","Reverify all original identities/content before release",
       "Integrated Inspector/copy tests; original Native identity suite not run","Actual production quiescence across writes/checkpoints/replacement"),
      stage(4,"Authorized Backup or coherent capture","storeOwnership.node.ts","function captureBytes(","captureBytes / inspectV2OwnershipFixture / inspectBoundedCore",
       "Fixture lease, original pins, bounded copy chunk and reservation","Fixture Owner",
       "Coherent fixture MAIN/WAL capture; original SHM hashed, Scratch SHM separately allocated/reconstructed",
       "Close output then input; async backup awaited; aggregate cleanup failures",
       "Integrated backup wait/rejection and byte-copy failure cases","Application-authorized coherent source provider and actual runtime qualification"),
      stage(5,"Scratch creation","storeOwnership.node.ts","async function withOwnedStaging","withOwnedStaging -> lease.scratch.create / scratch_create30",
       "No-argument registered native Scratch creation capability","Guardian namespace; fixture Owner is consumer",
       "Registered creation -> private staging path","Only nativeCleanup.clean; no recursive/pathname fallback",
       "Integrated initial-stat failure and registered-cleanup tests","B03/provider authority and fully admitted production namespace"),
      stage(6,"Physical Scratch Identity","storeOwnership.node.ts","const created = lstatSync(dir","withOwnedStaging / readSourceIdentity",
       "Native-created path plus independent lstat; new directory check precedes callback","Guardian namespace",
       "Directory type -> mode 0700 -> callback; later exact dev/ino continuity",
       "Reject non-directory/replacement/uncertain closure without native deletion or cleanup receipt",
       "Three new staging acquisition regressions; independent old/current declaration witness",
       "Full production identity handoff, alias/race and native qualification evidence"),
      stage(7,"Guardian registration","guardianAnchorA413.node.ts","export function registerGuardianAnchor413(","registerGuardianAnchor413 / register_root30",
       "Pinned extension/native images and authenticated Guardian; fixture registry separate","Guardian",
       "Unused -> loading -> closed or sticky quarantine; native Scratch registry owns names",
       "Disable extension and close anchor; aggregate failures; retain/quarantine uncertainty",
       "Integrated one-shot anchor, thrown values, load/disable/close failure cases","Authenticated real production actor/loader/mapping chain; no mock authority"),
      stage(8,"Resource admission before physical effects","storeOwnership.node.ts","inspectionResourceRequirements(policy","inspectBoundedCore / inspectionResourceRequirements / r39_reserve",
       "Validated policy, measured source identities, actual Guardian ledger/provider (not a local counter)","Owner + Guardian resource issuer",
       "Logical envelope -> native reservations before copy; not whole-engine admission",
       "Failed reservation outputs close once; unknown/destructor-uncertain capacity stays charged",
       "Existing integrated reservation/copy/cleanup ordering; unchanged resource evidence retained",
       "Whole-engine maximum-live accounting, all allocation routes and authenticated B03 reservation/release"),
      stage(9,"SQLite profile application","privateConnectionA29.node.ts","export function openStoreConnection29(","openStoreConnection29 / workerTransformA29 / worker",
       "Application factory is unconditionally gated; fixture Worker requires sealed manifest/admission","Private Owner or fixture Worker, distinct",
       "Production refusal before file DB; fixture read-only MAIN/attach-zero defensive profile",
       "Statement/DB closure plus native quarantine/invalidation conditions",
       "Integrated Owner method-body mocks; original factory gate is not exercised through a bypass",
       "Complete trusted production handoff before actual file SQLite construction"),
      stage(10,"Effective profile readback","sqlite.node.ts","export function configureV2ScratchPragmas(","configureV2ScratchPragmas / applyV2ScratchLimits / Worker readback",
       "Actual private fixture DB and requested bounded profile","Fixture Worker",
       "Requested limits/PRAGMAs -> verified effective results","Finalize each statement; aggregate get/close errors; then DB closure",
       "Retained scratch-preparation receipts; method-body cleanup regressions; unchanged successful batch not repeated",
       "Readback under accepted current runtime and production connection chain"),
      stage(11,"Bounded inspection","inspectionSupervisorA24.node.ts","export async function runA24SupervisedFixture(","runA24SupervisedFixture / integratedWorkerSource29 / acquirePrivateRowWire28",
       "Sealed artifact/source manifest, lease FD, Guardian state and bounded frame protocol","Supervisor + Worker",
       "Readiness -> row stepping/framing -> bounded parent parsing",
       "Reap actor and verify closure; refuse malformed/incomplete evidence",
       "Integrated causal-envelope/control tests; accepted Reader/Supervisor/Process/readiness evidence preserved",
       "Actual actor/loader/mapping/COW closure and whole-engine resource admission"),
      stage(12,"Catalog comparison","sqlite.node.ts","export function compareV2PhysicalCatalog(","compareV2PhysicalCatalog / comparePreparedV2Catalog",
       "Only correctly shaped complete private observation; not arbitrary manifest data","Inspector",
       "Bounded observation -> structural/catalog comparison, not application opening authority",
       "No raw DB escape; refusal does not establish resource release",
       "Retained physical catalog/Reader receipts; no unchanged native run repeated",
       "Complete current physical Guard Catalog and trusted Inspector mandatory acceptance"),
      stage(13,"Worker and statement closure","inspectionCleanup.node.ts","export function withInspectionCleanup","withInspectionCleanup / withInspectionAsyncCleanup / a24CleanupProved",
       "Owned resources and independently proven child settlement (WeakSet in Supervisor)","Worker, Supervisor and Owner each own their handles",
       "Operation pending -> attempted close -> proved or uncertain",
       "One close attempt; preserve primary/secondary/falsy failures; no retry of consumed numeric FD",
       "67 integrated regressions include DB, backup, statement, IPC and uncertainty cases",
       "Real runtime/native actor settlement and inherited descriptor/DSO/mapping coverage"),
      stage(14,"Guardian Scratch deletion","scratchRegistryA30.node.h","static int cleanup30(","cleanup30 / scratch_clean30 / withOwnedStaging.cleanup",
       "Independent Guardian registry, exact identities, source/descriptor/resource checks","Guardian only",
       "Workers closed -> registered deletion -> independent absence check -> onCleaned",
       "No blanket recursive deletion; failed checks retain namespace/lease/resources",
       "Integrated refuses returned-but-not-deleted, changed directory and uncertain handles",
       "Actual physical deletion/destruction and release receipts under accepted runtime/provider"),
      stage(15,"Original rehash and immutability","storeOwnership.node.ts","checkOriginal=()=>","inspectBoundedCore.checkOriginal / verifyV2InspectionFileContinuity",
       "Original baseline, exact pins, bounded hash buffer and still-held verified lease","Fixture Owner",
       "Post-inspection identities/content must equal baseline before release",
       "Failure retains ownership; combine release/proof errors; close descriptors once",
       "Integrated successful release-last and failed cleanup/close/source paths",
       "Production source immutability including close/checkpoint effects and writable handoff"),
      stage(16,"Lease and resource release","storeOwnership.node.ts","closeFiles(sources);releaseStarted=true;","inspectBoundedCore / guarded_release / r39_destroyed",
       "Positive source, deletion, actor and descriptor proofs; R39 terminal hook remains authoritative","Owner for lease, Guardian/provider for resource obligations",
       "Only proven destruction -> terminal settlement; unknown is not free capacity",
       "Sticky close uncertainty, quarantine and explicit no-release paths",
       "Integrated cleanup ordering, no-release-on-uncertainty and repeated-close tests",
       "Authenticated external release/backup contracts and complete native terminal settlement"),
    ]
    e.write("r4-lifecycle-map.json",rows)
    e.write("after-source.json",now)
    e.write("preservation.json",{"gitBefore":before["git"],"gitAfter":state,
       "gitUnchanged":True,"status":e.git("status","--porcelain=v1").decode(),
       "stagedPaths":[],"untrackedEligiblePaths":[],"changedPaths":changed,
       "unchangedBaselineFiles":len(old)-len(changed),"historicalFilesUnchanged":len(history),
       "hashes":{n:{"before":old[n],"after":now[n]} for n in changed},
       "protectedAndOtherBaselineFilesUnchanged":True,"newCommit":None,"push":False,
       "U2":"OPEN","U3":"NOT_ACTIVATED","U4":"NOT_ACTIVATED",
       "applicationAdmission":"CLOSED","nativeMaterialization":"REFUSED",
       "capacityStatus":"NOT_RESERVED","accountingComplete":False})
    with (OUT/"complete.diff").open("xb") as f:f.write(e.git("diff","--binary"))
    # Pin local definitions to the authenticated remote commit/tree, not its
    # potentially stale tracking ref or workflow catalogue.
    paths=[f".github/workflows/rahal-{s}.yml" for s in
           ("fast","component","integration","regression","post-push","u2-qualification")]
    paths += ["scripts/ci/"+n for n in ("commands.json","evidence.py","triage.py","validate.mjs","test_tooling.py")]
    workflow={}
    for n in paths:
        local=(ROOT/n).read_bytes()
        remote=e.git("show",e.REMOTE+":"+n)
        workflow[n]={"localSHA256":e.sha(local),"observedDevelopmentGitBlobSHA256":e.sha(remote),
                     "byteEqual":local==remote}
        assert local==remote
    e.write("workflow-source-comparison.json",workflow)
    e.write("gate-literal-locations.json",{needle:[
       str(p.relative_to(ROOT))+":"+str(p.read_text().split(needle)[0].count("\n")+1)
       for p in (ROOT/P).iterdir() if p.is_file() and p.suffix in (".ts",".h",".c",".mjs")
       and needle in p.read_text()] for needle in (
           "V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED",
           "A29_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF","A22_MAXIMUM_LIVE_UNPROVED")})
    outgoing=json.loads((OUT/"outgoing.json").read_text())
    e.write("publication-decision.json",{
      "status":"BLOCKED_NOT_PUBLISHED","publishedSHA":None,
      "reviewedReadinessAlreadyCommitted":state["head"],"readinessCommitPaths":e.git("diff","--name-only","HEAD^","HEAD").decode().splitlines(),
      "outgoingCommits":len(outgoing["commits"]),"outgoingPaths":len(e.git("diff","--name-only",e.REMOTE+"..HEAD").decode().splitlines()),
      "behind":len(e.git("rev-list","HEAD.."+e.REMOTE).decode().splitlines()),"ahead":len(outgoing["commits"]),
      "fastForwardAncestry":outgoing["mergeBase"]==e.REMOTE,
      "condition4":"NOT VERIFIED for full outgoing history: journal-image assembly/recovery and R39 reserve/quarantine/terminal hooks extend beyond the four-file readiness review.",
      "affectedCommits":[c["sha"] for c in outgoing["commits"] if c["sha"].startswith(
          ("68832cb","68ca064","5398016","b3113bd"))],
      "classification":"Not a proven semantic violation or rejection of earlier Owner approvals. Prior increment provenance does not itself prove protected-semantic preservation across publication.",
      "supportedWritePath":"NOT EXERCISED: an earlier necessary publication condition was not proven; no Git operation was attempted as a capability probe.",
      "nextSafeOperation":"Read-only semantic/authority clearance of those exact outgoing journal/resource deltas. Only after all seven conditions hold, publish the reviewed existing descendant to the existing Development branch with an explicit normal fast-forward refspec; never Main.",
      "regressionRegistration":"Authenticated workflow lookup returned 404; do not guess a dispatch, modify Main or replace the architecture."})
    make_report(rows,types,outgoing,changed,now)

def make_report(rows,types,outgoing,changed,now):
    before=json.loads((OUT/"before.json").read_text())
    preserved=json.loads((OUT/"preservation.json").read_text())
    runs=json.loads((OUT/"github-reviewed-results.json").read_text())
    skills=json.loads((OUT/"skills.json").read_text())
    text=["# RAHAL P2.12 U2 — R4 Trusted Scratch and Development CI",
      "",
      "## Result",
      "One bounded production-declaration correction implemented: refuse a non-directory staging object before invoking its copy/inspection callback. **Local controlled regression PASS; publication BLOCKED; hosted candidate NOT RUN; U2 OPEN.** No full R4, R5, B03 or whole-engine acceptance is claimed.",
      "",
      "## Exact source identity and reconciliation",
      "Starting and ending branch: `"+before["git"]["branch"]+"`.",
      "Starting and ending HEAD: `"+before["git"]["head"]+"`.",
      "Parent: `"+before["git"]["parent"]+"`; committed tree: `"+before["git"]["tree"]+"`.",
      "Index SHA-256: `"+before["git"]["index"]+"`; staged entries empty; flags/refs/index unchanged.",
      "Initial working tree clean. Ending working tree has exactly the two unstaged modified files below; it is deliberately **not clean**.",
      "The four readiness paths were already committed in HEAD, whose parent is the previously reported baseline. No duplicate commit was created. All 4,763 previous source hashes matched before editing. The preceding ZIP's size, SHA-256, CRC and internal checksums were independently verified:",
      "```json",json.dumps(before["previousZIP"],indent=2),"```",
      "After this change "+str(preserved["unchangedBaselineFiles"])+" source files and "+str(preserved["historicalFilesUnchanged"])+" historical evidence files remain byte-identical. Complete source maps: `before-source.json`, `after-source.json`. Original failed receipts remain unchanged.",
      "",
      "## Eight canonical mirrors",
      "| Skill | Canonical and mirror SHA-256 | Result |","|---|---|---|"]
    text += [f"| {n} | `{v['sha256']}` | Byte-identical |" for n,v in sorted(skills.items())]
    text += ["","## Actual correction and focused verification",
      "Changed production declaration: `storeOwnership.node.ts::withOwnedStaging`. The native creation capability is still required. The returned object must now pass `isDirectory()` **before** mode validation and before `use()`. This adds no issuer, permits no opening, and changes no persisted format.",
      "The three new maintained regressions cover a mode-0700 non-directory, concurrent handle uncertainty, and normal directory success. The independent before/current-declaration witness proves that old source reaches `COPY_CALLBACK`, while current source refuses first. Both retain the Guardian-only cleanup refusal; neither invokes native deletion for the wrong object.",
      "**67 tests passed, 0 failed, 0 skipped; scoped TypeScript "+types["compiler"]+": 0 diagnostics across "+str(len(types["inputs"]))+" source/declaration inputs.** The tooling executable is Node "+types["runtime"]["version"]+", SHA-256 `"+types["runtime"]["sha256"]+"`, not the approved qualification runtime.",
      "The runtime boundary recorded childAttempts=0, sqliteImports=0, nativeAttempts=0. Declaration tests use injected dependencies; Owner-body mocks can replace the pre-open dependency only inside their isolated VM. They do not prove production opening or native settlement.",
      "The CI command registry was read unchanged. It does not register this maintained R4 mock suite as a standard hosted component; its `native_inventory` is explicitly BLOCKED and requires Node 26. The local focused command uses the existing Node test runner and retained no-actor loader under the skills' focused-check authority, not a renamed native command. The untouched Fast/Component/Integration/Regression suites were not rerun locally.",
      "",
      "| New command receipt | Exit/result |","|---|---|"]
    for n in ("r4-tests","types","directory-witness","mirrors","manifest-create","manifest-verify","diff-check","ci-review","ci-review-render"):
        r=json.loads((OUT/(n+".json")).read_text())
        text += [f"| `{n}.json` | {r['exitCode']}"+(" — first offline console formatter failure, preserved/triaged" if n=="ci-review" else "")+" |"]
    text += ["","Exact argv, source hashes, stdout/stderr checksums and unabridged output accompany each receipt. `ci-review-triage.json` explains the offline formatter failure: standalone historical runs had a string aggregate field. Only the console summary was corrected and rendered again, with no redownload/test retry. The original failed receipt, completed verification and fresh blocker triage were preserved.",
      "Other exploratory lookups encountered a nonexistent `package.py` / `final-manifest.json` and an incorrect guessed `failures` field (actual field `findings`). The first report-location resolver also omitted the generic `<T>` in the existing withOwnedStaging signature; its assertion and raw stderr are preserved in `report-generation.stderr`. The anchor was corrected before any report sealing output existed. These were evidence-discovery/rendering mistakes, not application/test failures. No suite was rerun for them.",
      "",
      "## Full outgoing history and publication boundary",
      "Origin (credential-free): `"+outgoing["remote"]+"`.",
      "Authenticated live Development: `"+e.REMOTE+"`, tree `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39`.",
      "Authenticated live Main: `f53eabb3c6a552b603d9d169a146281a765d2f86`, tree `a121dd3bda97d5f737c86402aaf166d3a84080ed`.",
      "Both refs were read again at the end and unchanged. There are **20 outgoing commits, 0 behind, 51 outgoing paths**; the observed remote tip is the local merge base. Ancestry permits a fast-forward, but does not grant scope authority.",
      "All twenty commit identities, parent relationships, path lists, numstats and after/current file hashes are inventoried in `outgoing.json`; every complete per-commit diff is attached in `outgoing-commits/`. The complete combined 6,447-insertion/160-deletion diff is `outgoing.diff`. These are existing historical changes, separate from this turn's two-file patch.",
      "**Publication condition 4 is NOT VERIFIED for the complete outgoing history.** In particular, `68832c…` changes R39 reserve/quarantine/terminal hooks; `68ca064…`, `5398016…` and `b3113bd…` change bootstrap journal assembly/recovery and lifecycle wiring. The four-file readiness review alone cannot establish protected persisted-semantic/authority preservation for that entire earlier history. This is an explicit unproven review boundary, not a claim that earlier Owner approvals were invalid or that a semantic violation was found.",
      "Consequently no staging, commit, push, capability-probe write or dispatch was attempted. The supported write path remains NOT EXERCISED, not falsely reported unavailable. Minimum remaining publication evidence: exact protected-semantic/authority crosswalk for those outgoing journal/resource changes, then all seven publication conditions; never cherry-pick around the history or push Main.",
      "",
      "| Existing outgoing SHA | Subject | Paths |","|---|---|---|"]
    text += [f"| `{c['sha']}` | {c['subject']} | {len(c['paths'])} |" for c in outgoing["commits"]]
    text += ["","## Authenticated GitHub Actions audit",
      "All six local workflow definitions and all five requested CI tooling files are byte-identical to the authenticated Development commit's Git objects (`workflow-source-comparison.json`). Fast/Component/Integration are reusable/manual workflows. Only the unified Development orchestrator is push-triggered. Regression is schedule/manual, not called by that orchestrator. Qualification is manual-only and was not dispatched.",
      "The Actions catalogue lists four registered workflows. Exact Regression and U2 qualification workflow lookups return HTTP 404, despite their definitions in the Development source tree. No registration cause is inferred. A supported standard Regression registration/dispatch path remains unproven; no Main/configuration workaround is authorized.",
      "Twelve returned relevant historical runs, thirty original artifacts downloaded, **30/30 GitHub archive digests matched; all ZIP CRCs and 583 internal SHA256SUMS entries verified**. Supplied original log digests were independently checked. Original tooling identities and unified aggregate commits match their run SHAs. Artifact IDs/digests/individual checks and job/step conclusions are retained in the raw JSON and ZIPs.",
      "Passed/failed/skipped figures below are explicitly parsed test-summary totals across command receipts, not unique tests and not job status. They exclude not-run coverage and compiler-only failures. Install and command statuses are separately available. Historical standalone runs have no unified aggregate by design; no absent report is treated as PASS.",
      "",
      "| Run / attempt | Exact SHA | Workflow | Jobs success/failure/skipped/cancelled | Tests passed/failed/skipped | Aggregate | Applies to candidate |",
      "|---|---|---|---|---|---|---|"]
    for r in runs:
        j=r["jobsByConclusion"];c=r["explicitParsedTestTotalsAcrossReceipts"];a=r["aggregator"]
        agg=a["overall"] if isinstance(a,dict) else "NOT_CONFIGURED"
        text += [f"| {r['id']} / {r['attempt']} | `{r['sha']}` | {r['workflow']} | {j['success']}/{j['failure']}/{j['skipped']}/{j['cancelled']} | {c['passed']}/{c['failed']}/{c['skipped']} | {agg} | No |"]
    text += ["",
      "All returned runs are on `chore/dev-workspace-auth-hardening`. No listed run has a missing returned artifact; full expected-name and job/report checks for unified runs are in their original aggregate artifacts. No Regression run was returned; that coverage is NOT RUN, not a passed missing artifact.",
      "Latest run **45697699126/1**: Fast and Integration successful; all 54 selected storage tests passed. Component and post-push-review jobs failed because SQLite/native coverage was `BLOCKED_NOT_RUN`; the independently verified original aggregate is **BLOCKED**, not a production test failure or PASS. Fresh offline `triage.build_packet` classifies the specific receipt as Runtime Failure / BLOCKED; machine labels are retained, not promoted into a proven production defect. No unchanged historical job was retried or repaired.",
      "The authenticated exact-HEAD query returned **zero runs for `3f0161fe49dc011e92eda4d37b83626dc312f458`**. Its hosted Fast/Component/Integration/Regression aggregate is therefore **NOT RUN / NOT VERIFIED**. No workflow was executed or dispatched by this turn.",
      "",
      "## Fixture versus real production chain",
      "`inspectionActualA27.main` and `inspectionFocusedA24.main` use `withV2OwnershipFixture`; the former also calls `inspectRetainedScratch28`, which calls `inspectV2A24OwnershipFixture` -> `inspectBoundedCore`. The four names are real fixture paths, not alternate application openers. `inspectRetainedScratch28` explicitly returns applicationAdmission=CLOSED and requires capacity NOT_RESERVED/accounting false.",
      "`SqliteStore.constructor` validates policy and the exact Linux/x64 Node 26 image/exports, prepares Guardian registration, then invokes unconditional `requireV2OpeningPrerequisites`. If reached under its approved runtime, this throws `V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED`; the following application `openStoreConnection29` is not reached. Direct factory calls independently hit unconditional `throwBeforeOpening29` before file DB construction. Under the ordinary tooling runtime, the earlier REFERENCE_RUNTIME_MISMATCH is expected; none of those runtime paths was invoked here.",
      "Important distinction: registration can create a **registration-only `:memory:` anchor** before the Store handoff gate when genuine pinned/authenticated prerequisites are supplied. This is not an application database or proof that no SQLite constructor anywhere precedes the gate. No anchor was started here.",
      "The missing provider is the accepted production handoff binding trusted quiescence, original MAIN/WAL/SHM identity, coherent capture/reconstruction, physical catalog/profile evidence, all close/checkpoint effects and source immutability to continuous ownership before writable use. The fixture receipt and policy measurements do not provide that authority.",
      "The requested catalog/handoff markers and A22 refusal locations are recorded exactly in `gate-literal-locations.json`; none was edited. The literal `A29_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF` is absent from the inspected live persistence source tree, so its existence cannot be confirmed. The actual A29 factory still unconditionally throws `V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED` at `privateConnectionA29.node.ts:180`; that complete file is byte-identical to the baseline. This source-reference discrepancy is not permission to invent or remove a gate. Maximum-live remains unproved, no raw-boolean admission switch was added, no provider authority was invented.",
      "",
      "## Complete sixteen-stage R4 lifecycle map",
      "Every populated row includes location/function, input authority, resource owner, transition, cleanup, evidence, tests, acceptance and missing prerequisites. The corresponding machine-readable matrix is `r4-lifecycle-map.json`."]
    for r in rows:
        text += ["",f"### {r['stage']}. {r['requirement']}"]
        text += [f"- **{k}:** {r[k]}" for k in ("source","function","inputAuthority","resourceOwner","stateTransition","cleanupPath","evidenceReceipt","testCoverage","acceptance","missingPrerequisite")]
    text += ["","## Remaining blockers and exact next evidence",
      "| Boundary | Source | Status / minimum missing evidence |","|---|---|---|",
      "| Production R4 handoff | `sqlite.node.ts::requireV2OpeningPrerequisites`, `privateConnectionA29.node.ts::throwBeforeOpening29` | BLOCKED: complete accepted source lease/coherent capture/catalog/profile/closure/immutability/ownership handoff. No fixture substitution. |",
      "| Whole-engine RESOURCE-U2-R3 | `inspectionMemory.node.ts::requireA22MemoryAdmission`, `inspectionAdmissionA29.node.ts::requireWholeInspectionMaterialization29`, `resourceProofA34.node.ts` | OPEN: all live allocations/retention/unknown routes and native/actor boundary must be source-bound and qualified; four local payload models are not whole-engine completion. |",
      "| RESOURCE-U2-R5/B03 | `providerReservationA40.node.h`, `resourceAdmissionA39.node.h::r39_destroyed`, `scratchRegistryA30.node.h::cleanup30` | UNKNOWN external contract: authenticated reservation/release contract, trust provenance and physical destruction/release receipts; local allocations do not reserve external capacity. |",
      "| Physical Guard Catalog / LOCKSTEP-U2-R5 | `catalogAcquireA28.node.ts`, `catalogReaderA28.node.c`, `sqlite.node.ts::compareV2PhysicalCatalog` | NOT VERIFIED by this turn: complete mandatory integrated acceptance under the accepted current runtime; operational Guard Oracle/Owner-governed inputs may not be invented. |",
      "| Runtime/actor/mapping/COW | `inspectionProcessA24.node.ts`, `inspectionSupervisorA24.node.ts`, native Guardian/loader sources | Existing refusals retained. Exact backing identity, DSO/inherited-FD/actor/COW and maximum-live proof require separately permitted evidence; no unchanged UFFD probe or retained runtime execution. |",
      "| Development publication | Exact four journal/resource commits in `publication-decision.json` | NOT VERIFIED protected-semantic crosswalk; no push until every condition is proven. |",
      "| Hosted Regression | `rahal-regression.yml`; authenticated workflow lookup HTTP 404 | Supported registration/dispatch availability needed without Main or architecture changes. No dispatch guessed. |",
      "",
      "## Changed paths and hashes",
      "| Path | Before SHA-256 | After SHA-256 |","|---|---|---|"]
    text += [f"| `{n}` | `{preserved['hashes'][n]['before']}` | `{now[n]}` |" for n in changed]
    text += ["","## Exact current two-file diff","```diff",(OUT/"complete.diff").read_text().rstrip(),"```",
      "",
      "## Preservation and closure",
      "No Health V9/V2, Task #8, Phase 1/2, Guard SQL/schema/migration, A403/A402/A418 semantics, R39 issuer/terminal authority, A22 admission, B03 contract, runtime pin/compile option, D9A/E/S/W, workflow, skill or U3/U4 source was changed by this turn. Exact all-other-file hashes, historical hashes and Git state were checked, not inferred from status alone.",
      "No stage/commit/push/fetch/pull/reset/rebase/merge/cherry-pick/branch switch, Git internals edit, provider/R2/live database call, production service restart, deployment, migration or Main promotion. GitHub evidence GETs were the only authorized external reads.",
      "**U2 OPEN; U3/U4 NOT ACTIVATED; applicationAdmission CLOSED; nativeMaterialization REFUSED; capacity NOT_RESERVED; accounting.complete=false.**",
      "",
      "## Package contents",
      "Actual ending persistence source and relevant compiler/CI/skill inputs under `source/`; exact changed before-images; `complete.diff` for this turn; `outgoing.diff` and twenty per-commit patches separately; all source/historical hashes; raw local command receipts/stdout/stderr; original authenticated GitHub JSON and thirty artifact ZIPs; fresh triage; full lifecycle/blocker/publication matrices. The package checksum ledger is independently checked after ZIP creation. No binary qualification or production data is included."]
    with (OUT/"REPORT.md").open("x") as f:f.write("\n".join(text)+"\n")

def pack():
    known=json.loads((OUT/"after-source.json").read_text())
    assert e.hashes(known)==known
    names={n for n in known if str(Path(n).parent)==P.rstrip("/") and Path(n).suffix in
           (".ts",".mjs",".py",".c",".h",".cc",".cpp",".cxx",".hpp",".json",".md",".sh")}
    types=json.loads((OUT/"types.stdout").read_text())
    names.update(n for n in types["inputs"] if n in known)
    names.update(n for n in known if n.startswith((".github/workflows/","scripts/ci/",".agents/skills/",".github/skills/")))
    names.update(n for n in known if n.startswith("scripts/p212/") and Path(n).suffix in (".ts",".mjs",".py"))
    names.update(n for n in ("package.json","pnpm-lock.yaml","replit.md",
      "artifacts/rahal/package.json","artifacts/api-server/package.json","scripts/rahal_source_manifest.py") if n in known)
    for n in sorted(names):
        data=(ROOT/n).read_bytes()
        assert e.sha(data)==known[n]
        p=OUT/"source"/n
        p.parent.mkdir(parents=True,exist_ok=True)
        with p.open("xb") as f:f.write(data)
    e.write("source-inventory.json",{n:known[n] for n in sorted(names)})
    for n in ("attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-engineering-campaign-The-Pr_1795827305028.txt",
       "generated-artifacts/p212-u2-supervisor-payload-20261127/no-actors.mjs",
       "generated-artifacts/p212-u2-scratch-preparation-cleanup-20261126/mock-only-loader.mjs"):
        p=OUT/"reproduction-inputs"/n;p.parent.mkdir(parents=True,exist_ok=True)
        with p.open("xb") as f:f.write((ROOT/n).read_bytes())
    files=sorted(p for p in OUT.rglob("*") if p.is_file())
    e.write("SHA256SUMS.json",{str(p.relative_to(OUT)):e.sha(p.read_bytes()) for p in files})
    files.append(OUT/"SHA256SUMS.json")
    zp=OUT/"RAHAL_P2.12_U2_R4_TRUSTED_SCRATCH_AND_CI_SOURCE_AND_CHANGE_PACKAGE.zip"
    with zipfile.ZipFile(zp,"x",zipfile.ZIP_DEFLATED) as z:
        for p in files:z.write(p,str(p.relative_to(OUT)))
    with zipfile.ZipFile(zp) as z:
        assert z.testzip() is None
        assert all(e.sha(z.read(n))==h for n,h in json.loads(z.read("SHA256SUMS.json")).items())
    assert e.base.state()==json.loads((OUT/"before.json").read_text())["git"]
    assert e.hashes(known)==known
    d={"file":str(zp.relative_to(ROOT)),"bytes":zp.stat().st_size,"sha256":e.sha(zp.read_bytes()),
       "sourceFiles":len(names),"checksumEntries":len(files)-1}
    e.write("delivery.json",d);print(json.dumps(d,indent=2))
if __name__=="__main__":{"finish":finish,"pack":pack}[sys.argv[1]]()
