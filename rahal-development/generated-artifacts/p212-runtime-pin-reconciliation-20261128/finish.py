"""Assemble source-only evidence. No application, native build, or actor runs."""
from pathlib import Path
import ast,collections,csv,difflib,hashlib,json,subprocess,zipfile

ROOT=Path.cwd();OUT=Path(__file__).resolve().parent
def read(n):return json.loads((OUT/n).read_text())
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(n,v):
 with(OUT/n).open("x")as f:json.dump(v,f,indent=2);f.write("\n")
before=read("before-source-manifest.json")["files"]
after=read("final-source-manifest.json")["files"]
changed=sorted(p for p in before.keys()&after.keys()if before[p]!=after[p])
added=sorted(after.keys()-before.keys());removed=sorted(before.keys()-after.keys())
assert changed==read("authorized-active-changes.json")
assert added==sorted(["docs/authority/u2-runtime-fingerprint-reconciliation-20261128.md",
 "scripts/ci/test_runtime_pins.py","scripts/p212/runtime-pins.test.py"])
assert not removed
node="0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
support="39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
old=node[1:]+node[0];old_support=support[2:]+support[:2]
proof=[];inventory=[];diff=[]
for p in changed+added:
 current=(ROOT/p).read_bytes()
 saved=(OUT/"before-images"/p).read_bytes()if p in before else b""
 if p in changed:
  assert saved.replace(old.encode(),node.encode()).replace(old_support.encode(),support.encode())==current,p
  assert before[p]["mode"]==after[p]["mode"],p
  proof.append(dict(path=p,executableLiteralChanges=saved.count(old.encode()),
   supportLiteralChanges=saved.count(old_support.encode()),allOtherBytesIdentical=True))
 else:
  assert not any(line.rstrip()!=line for line in current.decode().splitlines()),p
 inventory.append(dict(path=p,status="MODIFIED"if p in before else"ADDED",
  before_sha256=before.get(p,{}).get("sha256"),after_sha256=after[p]["sha256"],
  before_bytes=before.get(p,{}).get("size_bytes"),after_bytes=len(current)))
 target=OUT/"source"/p;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(current)
 diff.extend(difflib.unified_diff(saved.decode().splitlines(keepends=True),current.decode().splitlines(keepends=True),
  fromfile="a/"+p if p in before else"/dev/null",tofile="b/"+p))
save("literal-only-change-proof.json",proof)
save("changed-file-inventory.json",inventory)
with(OUT/"changed-file-inventory.csv").open("x",newline="")as f:
 w=csv.DictWriter(f,fieldnames=list(inventory[0]));w.writeheader();w.writerows(inventory)
(OUT/"complete-source.diff").write_text("".join(diff))
save("new-file-before-images.json",{p:"ABSENT_AT_BASELINE"for p in added})
support_rows=read("support-reference-classification.json")
for r in support_rows:r["literalValues"]=[v for v in (support,old_support)if v in r["text"]]
save("support-reference-classification-complete.json",support_rows)
with(OUT/"support-reference-classification.md").open("x")as f:
 f.write("# All support fingerprint reference records\n\nA forensic tuple contains both values on one line. See JSON for every literal.\n\n|#|Before path:line|Classification|Action|\n|---:|---|---|---|\n")
 for i,r in enumerate(support_rows,1):f.write(f"|{i}|`{r['path']}:{r['line']}`|{r['category']}|{r['action']}|\n")
static=[]
for p in changed+added:
 if p.endswith(".py"):
  ast.parse((ROOT/p).read_text(),filename=p);static.append(dict(path=p,status="PARSED_ONLY_NOT_EXECUTED"))
save("python-static-parsing.json",static)
a=read("before-identity.json");b=read("final-identity.json")
for key in ("repository_root","branch","head_commit","head_tree","index_sha256","parent","remotes_redacted"):
 assert a[key]==b[key],key
byte_bindings={}
for name in ("refs.txt","graph.txt","index-entries.bin","index-flags.txt","staged.diff","skills.json"):
 assert(OUT/("before-"+name)).read_bytes()==(OUT/("final-"+name)).read_bytes(),name
 byte_bindings[name]=digest(OUT/("final-"+name))
assert not(OUT/"final-staged.diff").read_bytes()
previous=ROOT/"generated-artifacts/p212-native-runtime-readonly-20261128"
old_zip=previous/"RAHAL_NATIVE_RUNTIME_IDENTITY_READ_ONLY_REPORT_AND_EVIDENCE.zip"
assert digest(old_zip)=="17427c53a670ec7ee458c2ccc023a9bc18e8e066e1c25779c702cce36ee37ba7"
matches=[];mismatches=[];missing=[]
with zipfile.ZipFile(old_zip)as z:
 for info in z.infolist():
  if info.is_dir():continue
  path=previous/info.filename
  if not path.exists():missing.append(info.filename)
  elif hashlib.sha256(z.read(info)).hexdigest()==digest(path):matches.append(info.filename)
  else:mismatches.append(info.filename)
save("prior-archive-preservation.json",dict(archive=str(old_zip.relative_to(ROOT)),
 sha256=digest(old_zip),immutableArchivePreserved=True,matchingLooseMembers=matches,
 differingLooseMembers=mismatches,missingLooseMembers=missing))
published=json.loads((ROOT/"generated-artifacts/p212-u2-development-publication-20261128/after-source-manifest.json").read_text())["files"]
assert published==before
preservation=dict(branch=b["branch"],head=b["head_commit"],parent=b["parent"],headTree=b["head_tree"],
 indexSHA256=b["index_sha256"],allGitIdentityFieldsUnchanged=True,byteBindings=byte_bindings,
 originalSourceEntries=len(before),currentSourceEntries=len(after),modifiedExisting=changed,added=added,removed=removed,
 unmodifiedOriginalEntries=len(before)-len(changed),allUnapprovedOriginalSourceEntriesUnchanged=True,
 inputBaselineEqualsPublished4784FileBaseline=True,
 onlyLiteralChangesInEveryExistingModifiedFile=True,
 archiveChecksumsSignedManifestsHistoricalReportsAndQuotedAuthorityNotRewritten=True,
 noQualificationRuntimeOrApplicationActorsLaunched=True,ordinaryTooling="Python pure checks; Node 22 TypeScript compiler API only",
 noStoreSQLiteLifecycleOrNativeQualification=True,noNativeBuild=True,noGitWritesOrRemoteOperations=True,
 noWorkflowRestartDeploymentOrProductionDataAccess=True,
 gates=dict(R3="OPEN",R4="OPEN",R5="OPEN",U2="OPEN",U3="NOT_ACTIVATED",U4="NOT_ACTIVATED",
  applicationAdmission="CLOSED",nativeMaterialization="REFUSED",capacityStatus="NOT_RESERVED",accountingComplete=False))
save("preservation.json",preservation)
types=read("typescript-diagnostics.json")
assert not any(types["after"][k]for k in("diagnostics","optionDiagnostics","globalDiagnostics"))
assert not types["changedJavaScriptParseDiagnostics"]
assert types["beforeAfterDiagnosticsIdentical"]
assert not read("final-javascript-parse.json")["parseDiagnostics"]
commands=[
 dict(command="python3 -B scripts/p212/runtime-pins.test.py -v",exit=0,distinctTests=12,log="pure-regressions.stderr"),
 dict(command="python3 -B -m unittest discover -s scripts/ci -p 'test_runtime_pins.py' -v",exit=0,distinctTests=12,
  note="Same 12 cases via newly added existing-discovery integration; not 24 distinct tests",log="discovery-regressions.stderr"),
 dict(command="python3 -B -m unittest discover -s scripts/ci -p 'test_runtime_pins.py' -v",exit=0,distinctTests=12,
  note="Final source after removing unintended indentation; same 12 distinct cases",log="final-regressions.stderr"),
 dict(command="node generated-artifacts/p212-runtime-pin-reconciliation-20261128/types.cjs",exit=0,
  affectedTypeScriptRoots=types["after"]["rootCount"],log="types.stdout",
  note="No emit; before-images virtual compiler host compared with current source; no target modules executed"),
 dict(command="git --no-optional-locks -c core.fsmonitor=false -c core.untrackedCache=false -c diff.autoRefreshIndex=false diff --check",exit=0,log="final-diff-check.stdout"),
 dict(command="Python ast.parse on all eight changed/new Python files",exit=0,log="python-static-parsing.json"),
]
for name in("pure-regressions.stderr","discovery-regressions.stderr","final-regressions.stderr"):
 text=(OUT/name).read_text();assert"Ran 12 tests"in text and text.rstrip().endswith("OK"),name
assert len(static)==8
save("command-receipts.json",commands)
rows=read("70-reference-classification.json")
report=f"""# U2 maintained-source runtime pin reconciliation

## Result and limits

Completed the Owner-authorized source-only correction. No gate is claimed closed.
All 70 prior executable-reference records were individually classified. One
record contains two distinct digest literals: **70 records / 71 literal occurrences**.
The support inventory contains **{len(support_rows)} records / {sum(len(r['literalValues'])for r in support_rows)} literal occurrences**.

**24 existing files changed, exclusively by 26 executable and 10 support
literal corrections. Three files added:** the Owner decision record, pure
regression guard and its existing-tooling-discovery adapter. No comparison,
operator, import, SQL, lock, resource, loader, mapping or COW logic was changed.
`literal-only-change-proof.json` proves every other byte of all 24 files identical.

## Exact identities and baseline

* Node v26.13.0 Linux x64 SHA-256: `{node}`.
* GCC 12.2 support SHA-256: `{support}`.
* Exact support path: `/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1`.
* SQLite 3.54.0 Source ID: `2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`.
* Branch: `{b['branch']}`.
* HEAD: `{b['head_commit']}`; parent: `{b['parent']}`.
* HEAD tree: `{b['head_tree']}`.
* Index SHA-256, unchanged: `{b['index_sha256']}`.
* Before source manifest SHA-256: `{digest(OUT/'before-source-manifest.json')}`.
* Final source manifest SHA-256: `{digest(OUT/'final-source-manifest.json')}`.
* Baseline contains 4,784 entries and exactly equals the prior Development
  publication source baseline. After: 4,787 entries; 4,760 originals unchanged.
* HEAD tree is still the committed baseline, **not** a claim the working tree
  is clean. The 24 edits and three additions are uncommitted and unstaged.

## Full reference classification

`70-reference-classification.md/.csv/.json` contains every original path,
line, text, category, reason and disposition. Categories:

"""
for name,count in collections.Counter(r["category"]for r in rows).items():report+=f"* {name}: {count} records.\n"
report+="""
Actions: 26 executable-literal corrections, 29 already-canonical active records
retained, 15 historical/quoted/explanatory records preserved. Support: ten
corrections, 28 canonical active records retained, ten historical/quoted records
preserved. The complete support table and JSON retain both values in its
two-literal forensic tuple.

In particular, `package-a422.py` compares an old before-image with the original
A422 transformation **in memory**. Its `oldPin`/`newPin` are historical forensic
assertions, not current executable approvals or a live-file rewrite. They are
preserved. `package-a421.py` quotes the former authority conflict.
`build-a418.py` retains its A421-specific `directiveSHA256` report field while
its two actual artifact checks were already canonical. README A33's historical
quotation and the earlier Owner correction record are also preserved.

## Focused verification

* Twelve new pure regression cases passed; all 53 maintained consumer files
  are covered, including already-canonical tooling.
* The same twelve cases also passed through the newly connected **existing**
  `scripts/ci` unittest discovery entry point. This is 12 distinct cases, not
  24. No workflow, Actions definition or dispatcher was changed or invoked.
* Negative controls alter source strings **only in memory**: rotated, unrelated,
  archive-instead-of-executable, empty and invalid fingerprints; removed Store
  and Guardian checks; inverted tracer comparison; new unreviewed consumers;
  edited historical exemptions. No target module is imported or executed.
* TypeScript syntactic/semantic diagnostics passed for all twelve affected
  TypeScript roots. Compiler options/global diagnostics were empty. The same
  compiler context on virtual before-images also had zero diagnostics.
  This is not a whole-application typecheck or native compilation.
* Three affected JavaScript build-source files parsed without diagnostics.
  The single build file with an indentation-only follow-up was parsed again
  against final bytes; unchanged TypeScript roots were not rechecked.
* Eight changed/new Python source files parsed without execution.
* `git diff --check` passed. Added-file whitespace was separately checked.
* Complete unified diff, exact before-images, after-source files, and per-file
  before/after SHA-256 values accompany this report.

The first packaging preservation check correctly rejected two unintended
indentation spaces in `inspectionBuildA24.node.mjs`. They were removed.
This was a **packaging/source-preservation failure**, not a native test or
qualification result. Its exact script, raw failure and intermediate
`after-*` snapshots are retained; **`final-*` snapshots bind delivery**.
The final pure discovery run passed all twelve cases again. There remain only
12 distinct test cases, not 36. No earlier successful application batch ran.

The ordinary Node 22 process used **only** the TypeScript compiler API. The
approved U2 Node executable was **not launched**. No Store, Guardian, Owner,
Worker, production actor, native build, SQLite lifecycle or qualification was
run. Existing workflows were not started, stopped or restarted. No hosted CI,
remote operation, commit, push, merge, deployment or production data access ran.

## Preservation

All existing changes are limited to the 36 authorized literal corrections.
All 4,760 other original source entries, original quoted decisions, historical
reports, approvals, signed manifests, archive checksums, scripts, Health V9/V2,
Task #8 and admission logic remain byte/mode identical within the captured
4,784-entry baseline. Two C sources changed only their executable literal;
neither was compiled. Mapping fixture source changed only its runtime identity
assertion; no mapping rule changed.

The previous read-only report ZIP retains SHA-256
`17427c53a670ec7ee458c2ccc023a9bc18e8e066e1c25779c702cce36ee37ba7`.
`prior-archive-preservation.json` separately compares archived members with
the retained loose evidence. Historical artifacts were read, not regenerated.
No historical receipt is overwritten or reclassified as a new qualification.

Refs, full recorded commit graph, index bytes/entries/flags, staged diff and all
eight canonical skill mirrors match their before-images. The staged diff is
empty. No Git-internal workaround, alternate index or branch change was used.

## Remaining native build and CI prerequisites

| Item | Exact source/evidence boundary | Remaining requirement |
|---|---|---|
| Native CI executor | `scripts/ci/run.py:203-207` | Unconditional native component refusal remains intact. Pin agreement does not provide an executor or acceptance wiring. |
| Current-input native artifacts | `inspectionGuardianA27.node.c`, `runtimeTraceA28.node.c`, build/loader manifests and `inspectionPins.node.ts` artifact fields | No native artifacts were rebuilt. A separately authorized current-input build must regenerate and verify all affected artifact/source bindings; old receipts are not new-source evidence. Artifact digest fields were not guessed. |
| Legacy builder reporting | `scripts/p212/build-a422.py:116-120` | The pre-existing unconditional `APPROVED_ARTIFACTS_NOT_FOUND_IN_RETAINED_APPROVED_LOCATIONS` receipt label remains unchanged under this literal-only correction. It must be reviewed before a future current-input build; it is not a new verified observation. No receipt was emitted here. |
| Approved CI build inputs | `scripts/ci/commands.json` native inventory and approved retained artifact provenance | Same approved Node/support/SQLite identities are now declared. Authenticated distribution, complete native SDK/toolchain/DSO inputs and authorized CI wiring still require evidence. |
| Actual loaded runtime/support | Prior retained runtime evidence; exact support backing-object boundary | No new ELF/DSO load, support backing identity, N-API, ABI or SQLite version qualification occurred. Command-scoped support use remains required; no global setting was changed. |
| Independent acceptance gates | A22, provider reservation, mapping/device identity, COW/kernel, operational Guard authority | Unchanged; no missing evidence or approval is inferred from source checks. |

These are explicit residual dependencies, not new implementation authority or
proposals to run tests/builds. Original failed receipts and CI classifications
remain historical evidence; the earlier native CI refusal was policy refusal,
not an executed native identity failure.

## Gate state and stop

**R3/R4/R5/U2 OPEN. U3/U4 NOT ACTIVATED. Admission CLOSED.
Native materialization REFUSED. Capacity NOT_RESERVED. Accounting incomplete.**

Stopped at the source reconciliation package as directed. Nothing was published.

## Exact changed-file inventory

| Path | State | Before SHA-256 | After SHA-256 |
|---|---|---|---|
"""
for r in inventory:report+=f"|`{r['path']}`|{r['status']}|`{r['before_sha256'] or 'ABSENT'}`|`{r['after_sha256']}`|\n"
(OUT/"REPORT.md").write_text(report)
(OUT/"README.md").write_text("""# Runtime pin source reconciliation evidence

Start with REPORT.md. This is source-only evidence, not qualification.

* complete-source.diff: full unified diff, including all new files.
* source/: complete content of all 27 changed/added files.
* before-images/: original bytes (additional preserved context included).
* changed-file-inventory.csv/json: exact before/after source SHA-256.
* 70-reference-classification.md/csv/json: every prior executable reference.
* support-reference-classification.md and *-complete.json: all support references.
* literal-only-change-proof.json: every existing-file edit is a pin literal only.
* command-receipts.json, raw *.stdout/*.stderr, typescript-diagnostics.json:
  focused verification, not application/native execution.
* before/final manifests, identities, Git/index snapshots and preservation.json:
  baseline identity and protected-path comparisons.
* intermediate-attempt1/after-* and failed-attempts/: rejected indentation
  delta and packaging failure, preserved separately from final delivery.
* prior-archive-preservation.json: immutable prior evidence verification.

No Git history or remote state was changed; no native build or qualification ran.
""")
print(json.dumps(dict(changed=len(changed),added=len(added),unchanged=len(before)-len(changed),
 executableCorrections=sum(r["executableLiteralChanges"]for r in proof),
 supportCorrections=sum(r["supportLiteralChanges"]for r in proof),
 staticPythonFiles=len(static),priorArchiveLooseMatches=len(matches),
 priorArchiveLooseMismatches=mismatches,priorArchiveLooseMissing=missing),indent=2))
