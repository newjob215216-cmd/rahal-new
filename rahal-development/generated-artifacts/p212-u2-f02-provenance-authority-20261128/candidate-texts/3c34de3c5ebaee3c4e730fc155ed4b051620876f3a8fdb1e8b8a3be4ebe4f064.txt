# R3 Complete Guard Catalog — source-linked Owner Review Packet

## Result and important finding

The requested review tooling, complete existing candidate inventory, validation
and human rendering are delivered. The final packet is byte-reproducible across
two independent CLI processes. It is a REVIEW_REQUIRED packet, not an approved
Guard specification, operational Oracle, physical catalog acceptance or R3 closure.

One existing naming disagreement is explicitly exposed:

| Evidence | Exact symbol/value |
|---|---|
| operationalGuards.node.ts | OPERATIONAL_PROPOSAL_RECONCILIATION[17]: `permits_delete_guard` |
| operationalGuards.node.test.ts | expectedNames[17]: `v2_permits_delete_guard` |

Both file hashes and symbols are included in sourceConflicts[0]. The proposal
record is CONFLICTING_EVIDENCE. Neither production source nor maintained oracle
was changed, and neither name was selected as Owner-approved. The existing
regression asserting the latter name remains failed and unresolved.

## 1. Authority and skill selection

The current explicit Owner directive is included as authority-current.txt, with
original path and digest in authority-provenance.json. It authorizes packet
construction, focused tests and static checks, not SQL enforcement or approval.

All eight canonical skills were read and matched byte-for-byte to their GitHub
mirrors: owner-authority / baseline-and-git-integrity for authority and source
continuity; gate-slicer for the connected consumer map; independent-verification
for exact evidence; ci-test-orchestration / test-failure-triage for bounded
checks and original failures; p212-u2-sqlite-native / rahal-dev-loop for native
and Git/LOCKSTEP boundaries. No required skill was unavailable or modified.

The historical Owner Decision Register text was inspected as general product
authority, not as a per-definition Guard SQL approval. The mutation-guard design
document expressly identifies itself as a proposal without inferred approval.
Maintained source references to A10 section 6, A20 section 13 and A21 are retained,
but references and source disposition strings are not silently authenticated as
current exact-definition approval. If applicable prior approval already exists,
the packet requests that evidence rather than demanding the same decision again.

| Requirement | Actual authority | Permitted operation | Missing input / consequence |
|---|---|---|---|
| Candidate review packet | Current directive sections 4–9 | Read existing source; add review generator/validator/tests | No authority to install SQL |
| G1–G10 and dispositions | Owner retains control, section 3 | Show source proposals and exact evidence gaps | No authenticated exact-definition approval invented |
| Negative/comparator checks | Section 10 | New packet tests, affected comparators, scoped types/manifest | Native/hosted qualification not authorized |
| Preservation | Sections 2, 9, 12 | Reconcile live descendant; preserve source/Git | No stage/commit/push/fetch/Main promotion |

## 2. Actual starting and ending identities

Reported HEAD was fdbd0aa29347743799cd35a64f2d7a1436de7869 with the exact
result-code correction unstaged. Actual entry was its direct descendant:

```
branch: chore/dev-workspace-auth-hardening
HEAD: f4524efe8f8f915af6b2d61e82954efb0ca9295e
parent: fdbd0aa29347743799cd35a64f2d7a1436de7869
tree: b394f3fc8c535e43b9538ca51408d1fae8cef537
index SHA-256:
f7005658c353a8fae6f9c310a223bd9d5c59397c99d46bc73aa7db3a05d7f38f
refs serialization SHA-256:
1680ef5dc723e98e7e965776b7ad7ff64a826b39279f2ea3e81aa1392dc62581
staged binary diff SHA-256 (empty):
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
index flags SHA-256:
c3e33e9312023da75a448e3ae866613e14ac01bf5c5a4fe530abbfd2e74b2e9e
```

Entry was clean. All 4,757 eligible baseline source hashes matched the previous
delivery, including the two row-reader files. The current directive explicitly
allows reconciliation rather than restoration. The descendant was preserved,
not recreated, reset or rewritten. All observed identities above remained
identical at ending. Local Git branch is not independent Replit UI identity proof.
Remote refs were not contacted or refreshed.

## 3. Exact source scope and hashes

No baseline source file was modified. Three NEW, untracked/unstaged source files:

| Path | Before | After SHA-256 |
|---|---|---|
| scripts/p212/guard-owner-review.ts | ABSENT | d1157df36edbce0de6a864b94fa37ad71c5f74bb0c2176514ce888e55c5e14ce |
| scripts/p212/export-guard-owner-review.ts | ABSENT | 4f1f85dbc94622f1f95c520972d46471034898aade143e61768f1436fc32609b |
| scripts/p212/guard-owner-review.node.test.ts | ABSENT | 1c97a8984af774faee4a14f0ba61987b47b69ac525012f03af6eb6a3998905e0 |

Full synthetic additions diff: complete.diff. Complete new source: source/.
Before-images for these paths are necessarily absent, as recorded explicitly.
All 4,757 prior eligible source files remain byte-identical, including:

```
catalogReaderA28.node.c
a32214695b64f95bdaf87a938e093e87b9073871bb33b82c25f2d391f5367273
rowReaderCleanup.node.test.c
2039db65b5788a7b78f5b9d767d9646137a1a1fada91c435832f84920c15bd28
```

The historical Stage-0 Guard anchors still match:
guardCatalog.node.ts:
47aa6238a910c52e541997b2a9ae68a95e101e7b8ef0d147af4d3c3a1cd73cf0
guardSpecification.node.ts:
799d11d3ef63d7756ada1a0f17a80c1a13e78097562ceda63e9f9ed837697f89

## 4. Complete source-linked candidate inventory

Final authoritative OUTPUTS FOR THIS DELIVERY are under owner-review-final/:

- owner-review.json — complete machine-readable inventory, source/definition
  hashes, exact SQL, fields/events, provenance, proposed dispositions, evidence
  gaps, individual decision requirements, source conflicts and historical editions.
- owner-review.md — complete human rendering, including every definition,
  each disposition's consequences, current evidence and required approval record.
- validation.json — exact packet integrity plus missing approvals and conflict.

Inventory:

| Family | Count | Current meaning |
|---|---:|---|
| GUARD_DRAFTS | 21 | Exact existing SQL drafts |
| V2_DESIGN_GUARD_SPECIFICATION.definitions | 27 | Fail-closed design denials |
| OPERATIONAL_PROPOSAL_RECONCILIATION | 28 | Source proposals, not approved enforcement |
| Historical Permit editions | 3 | Raw original Markdown editions, not newly normalized SQL |

There are 76 current candidate records, not 76 installed physical triggers.
Families have qualified identities so alternative same-name drafts are not
silently overwritten. Historical duplicate names retain distinct SB edition IDs.
All current records have exact definition hashes and source path/symbol/hash.
All three historical editions have verified raw-byte lengths and hashes, with
source identity and range. No missing SQL bodies were invented.

Current statuses: 75 MISSING_APPROVAL and one CONFLICTING_EVIDENCE. All 76 lack
independently authenticated current exact-definition approvals; source proposals
and recovered DROP dispositions remain historical evidence, not new grants.
The source naming conflict does not manufacture a 77th SQL definition.

Physical source context is recorded separately: nine tables, 46 explicit
indexes, eight autoindexes, 39 FK relationships and six deferred relationships.
These are source inventory counts, not a new observation of a live database.
U2 expected installed triggers remain empty. No installation was attempted.

## 5. Consumer graph, reuse and authority preservation

The existing graph is:

- guardCatalog imports guardResponsibilities, guardSpecification,
  operationalGuards, catalogStage, operationalMutationContract and retained
  sqlite/model declarations.
- sqlite references the design guard specification in expected catalog data.
  catalogStage routes stage comparisons through design/operational comparators.
- inspectionContractA25 consumes catalog-stage requirements.
- Existing tests cover catalog, design, operational and stage comparisons.
- Existing exporters export-a361/export-a37/export-a38/export-matrices-a34 and
  final-checks-a33 reference this design; guard-candidates-a422 uses pure
  AST-selected draft extraction; run-isolated-tests contains existing runner
  references. They were inspected/discovered, not changed or invoked wholesale.

Raw direct-caller discovery is consumer-discovery.stdout. The packet records
30 input files and 90 static relative-import edges, plus external imports.
Every recorded input's exact bytes are included under inputs/, including the
untracked generator/CLI, retained specification dependencies, historical fixture,
maintained name oracle and mutation design document. This is a static import
graph, not an invented complete dynamic runtime trace.

The new validator REUSES compareGuardDefinitions for exact field/SQL/hash
validation and compareV2ReviewedGuardSpecification for the existing unresolved
Oracle boundary. Existing hashes/specification records remain the source of
definitions. No parallel approved catalog, approval registry, SQL installer,
production import/caller, schema, trigger or enforcement behavior was added.
The new entrypoint is only the review export command.

## 6. Determinism and fail-closed validation

Packet binding includes exact HEAD, committed tree, relevant working-source
fingerprint, every relevant source hash, definition hashes, specification ID,
generator/CLI hashes and measured Node/TypeScript tool identities.
No timestamp or manual post-generation editing affects the packet.

The CLI writes exclusively to a new generated-artifacts subdirectory and rejects
symlink parents. Two fresh CLI processes generated byte-identical JSON, Markdown
and validation results; reproducibility.json records exact hashes and sizes:

```
owner-review.json: 1,030,609 bytes
35242b9ab9a24e1d92c938e658389c37f09a46b12aa1983c0170a7db6217541c
owner-review.md: 294,785 bytes
cbd33d218d35627d4e59d6190ef3cf76986106f3545c3515a091fdaf27120b9a
```

Exact commands and tool identities are in generate-final.json and
generate-reproduced.json. To reproduce against these recorded inputs:

```
node --experimental-strip-types scripts/p212/export-guard-owner-review.ts \
  generated-artifacts/<a-new-review-output-directory>
```

Use a fresh output path, the recorded working input bytes and commit identity.
This command does NOT install SQL. The packaged runs also used a task-local
constructor-refusal witness, with zero SQLite-open attempts in final generation
and packet tests. node:sqlite is imported transitively by existing data modules;
import warnings are not evidence of a database open.

Integrity-valid REVIEW_REQUIRED means the packet truthfully represents pending
decisions. It does not mean missing approval has passed. operationalApprovalReady
and operationallyAccepted remain false. Unknown/caller-supplied approvals cannot
create authority; malformed data, stale identity, altered fields or contradictory
evidence cannot produce an integrity-valid replacement packet.

The older packet/ directory is preserved FIRST-generation evidence from before
the discovered naming conflict was integrated. It is stale, not the final packet.
owner-review-reproduced/ is the independently generated final duplicate.
Do not manually edit any generated JSON or Markdown.

## 7. Checks, first failures and honest disposition

| Check | Actual result |
|---|---|
| New maintained packet suite, final inputs | 28 PASS; 0 failures/skips |
| Required negative cases | All 16 covered, with additional ambiguity/forgery/staleness checks |
| Existing focused regression invocation | 20 PASS, 1 unresolved name assertion, 3 constructor-guard refusals; aggregate exit 1 |
| Scoped TypeScript 5.9.3, final inputs | 0 current and baseline diagnostics |
| git diff --check | exit 0 |
| Additional untracked-file no-index whitespace diagnostics | None; ordinary difference exit 1 recorded separately |
| Fresh canonical manifest | 257 files, EXACT SCOPED MATCH |
| Native compilation/qualification | NOT RUN; no native source changed |
| Hosted CI | NOT RUN, not claimed for this local source |

The 28 new tests cover missing/extra Guard; table/timing/event/WHEN/body/hash
changes; duplicates and case ambiguity; missing disposition/evidence; missing,
unsupported and conflicting approval; source mismatch; stale commit/tree/
working input; attempts to promote matching draft SQL; historical integrity;
malformed/accessor data; reproducibility; and the existing name conflict.
Positive tests use existing source data without claiming approved SQL.

First failures were preserved and triaged BEFORE any retry/correction:

1. Initial new-tool TS2345: source map decision inferred as string. Fixed only
   the new construction boundary by validating retain/replace/drop. No compiler
   options or retained source changed. types-first logs retained; corrected and
   final checks are fresh receipts.
2. Existing test selector included three SQL tests; the task-local constructor
   guard refused them before any DB open. That same invocation exposed the
   independent maintained-name conflict. No existing assertion or source was
   repaired, no guard was removed, and that batch was not rerun to obtain green.
   Its twenty passing comparator regressions remain valid against unchanged
   maintained comparator inputs. The naming conflict was added to NEW packet
   data and tests, and those changed new tests were then run.
3. Optional auxiliary evidence aggregation made incorrect assumptions about
   no-index difference status, then attempted to parse its own empty output.
   See both triage/disposition documents. These are not source/test failures.
   Original helper scripts and failed intermediate artifact were preserved;
   individual receipts/raw logs remain authoritative. No further aggregation
   retries were made. Raw subprocess output was not captured for the first
   optional assertion; that evidence limitation is explicitly documented.

No failed aggregate is labelled PASS. No maintained assertion, test budget,
manifest rule or tool safeguard was weakened.

## 8. Exact unresolved Owner review and R3/R4/R5 dependencies

The full record-by-record decisions are in the final Markdown/JSON. In summary:

1. Resolve permits_delete_guard versus v2_permits_delete_guard using governing
   exact-name evidence or explicit Owner disposition. Neither definition/test
   was changed by this work.
2. Supply any existing applicable per-definition retain/replace/drop approvals
   with exact source/definition bindings and supersession evidence. Where no
   applicable record exists, decide the exact candidate or replacement and its
   invariant coverage. A historical proposal cannot supply that approval.
3. G1–G10 review retains all current responsibility/source gaps, including
   independently typed event validation, atomic projection/initial admission,
   private SQL authority, ownership/restoration, first publication, counter/Cut
   semantics, resource effects and finalization proof. The packet does not
   decide Owner-governed alternatives or call missing implementation an approval.
4. R3 remains incomplete pending the governing reviewed Guard Oracle and
   physical catalog acceptance evidence. Exact source comparison cannot close it.
5. R4 Safe Scratch Inspector bounded resource/admission and whole-actor/runtime
   coverage remain separate; accepted row-reader corrections are preserved, not
   relabelled as full R4 acceptance.
6. R5 physical catalog/Inspector acceptance and mandatory approved native
   qualification remain deferred. Runtime-pin identity conflicts, real mapping/
   COW capability evidence and authenticated B03 provider reservation/release
   authority remain unresolved as applicable; this packet establishes none.

## 9. Final preservation

All 4,757 prior eligible baseline source files are unchanged. Three new files
remain untracked/unstaged. No skills, CI workflows, JavaScript row-reader code,
Worker transforms, public APIs, SQL enforcement, triggers, schemas, migrations,
runtime pins, B03/provider code, Health V9/V2, Task 8, Phase 1/2, mobile or API
behavior changed. Historical checksummed row-reader evidence was verified and
not overwritten. Source manifests exclude secrets, databases, dependencies and
generated artifacts by their existing policy; this is not a whole-filesystem
or atomic runtime snapshot.

No stage, commit, push, fetch, merge, ref rewrite, Actions dispatch, deployment,
migration, API restart, live DB/provider/R2 access or Main promotion occurred.
No U3/U4 implementation was started.

**R3 NOT CLOSED. Operational Guard Oracle NOT ACCEPTED.
U2 OPEN; U3/U4 inactive. No operational acceptance gate changed.**
