# RAHAL P2.12 U2 — Read-only historical Guard authority recovery

## Finding

**No current exact-definition Owner approval was recovered for any of the 76
candidates.** This means approval evidence is missing in the searched local
corpus; it does **not** prove that no such decision ever existed elsewhere.

The complete original A10 §6, A20 §13 and A21 §§4–10 governing documents were
**not recovered**. Their references in source, build reports, tests and later
directives are **SOURCE_REFERENCE_ONLY**, not substitutes for those documents.
Their original dates, complete wording and approval/supersession chains remain
**UNKNOWN / MISSING_SOURCE**.

The Permit DELETE naming dispute remains **CONFLICTING_EVIDENCE**. Neither name
can be selected on this evidence. If its original authority cannot be supplied,
one explicit Owner naming disposition is required. No name, test or SQL changed.

**R3 OPEN; operational Guard Oracle NOT ACCEPTED; U2 OPEN; U3/U4 inactive.**

## 1. Exact observed live identity and continuity

```
Workspace: /home/runner/workspace
Branch: chore/dev-workspace-auth-hardening
HEAD: f215ec5188258c34e93a05d71023b3861fdac8b5
Parent: f4524efe8f8f915af6b2d61e82954efb0ca9295e
Tree: c7f7c7f4439d4a0eed4c5563774b2e31951fe7f2
Index SHA-256:
b69e79f91993faa5624e5d8d06f7a6ee9833658b3c6b9bd05fb765543f2faa96
Index flags SHA-256:
597bf4e96d7800003fd7438fb9ebeb0f673c92ef73c07f9939fab97981a4a725
Staged binary diff: empty
Working diff: empty
Porcelain worktree status: empty
```

The entry Git identity was printed before source/content inspection. A subsequent
persisted baseline agrees with it. The three previously untracked review tools
are now committed in this direct descendant. The descendant adds exactly those
three paths relative to the reported parent; it was preserved, not recreated.
This audit created no commit and made no Git-state change.

All 4,760 prior source hashes matched. All 124 prior review-directory artifacts
were separately hash-bound for preservation, including the final and initial
packets, failures, triage, raw receipts and ZIP. All eight canonical skills were
read; each GitHub mirror matches byte-for-byte. No skill was unavailable or
modified. Selection: authority/baseline for provenance, gate-slicer for G1–G10,
independent-verification for actual source, CI/triage for preserved receipts,
native/dev-loop for LOCKSTEP and operation boundaries. No CI was run.

Exact local refs are in baseline.json and preservation.json. In particular:

```
refs/heads/chore/dev-workspace-auth-hardening
  f215ec5188258c34e93a05d71023b3861fdac8b5
refs/heads/main
  39183659a636ebbf50ef2870305c199a32eb3969
refs/remotes/origin/main (cached, NOT refreshed)
  f53eabb3c6a552b603d9d169a146281a765d2f86
```

No claim is made about current GitHub state or independent Replit UI identity.

## 2. Search coverage, methods and limitations

The search indexed **26,081 eligible direct text/ZIP inputs** and **257 ZIP
instances**, including nested copies. A supplemental search examined the two
previously over-bound 64,289,913-byte ZIP paths (identical content), bringing the
ZIP-instance inventory to **259**. It also inventoried the retained ten-entry
runtime tarball without extracting or executing it.

The searched scope included current repository source/docs, all retained
attachments, generated-artifacts, historical source/evidence bundles, copied
Owner decision packets, the preceding specification fixture and existing review
outputs. All 76 candidate names/hashes were search inputs. Both exact DELETE
names were searched separately; source-language boundary checks distinguish
`permits_delete_guard` from the longer `v2_permits_delete_guard`.

Nine explicit initial archive limits were closed: the large ZIP pair was
searched, and all seven depth-limited nested ZIPs were byte-hash matched to
copies already independently indexed/searched. resolved-search-limits.json
records every correspondence. No archive was extracted over the live workspace.
The initial depth/size limitations remain preserved as original evidence.

Ten PDF occurrences in directly inspected archives match the two retained
original PDFs byte-for-byte. Fresh `pdftotext -layout` extraction of each
matches the existing text byte-for-byte. Thus the text provenance was verified,
not assumed from an earlier report. PDF signatures or external author identity
were not independently authenticated; no such cryptographic claim is made.

Local Git history was searched read-only for A10/A20/A21/Guard-decision subjects
and authority-document object path names. No original matching authority
document path was found. This is not a content audit of every unreachable Git
blob, a reflog recovery, or evidence that material outside the indexed local
corpus does not exist.

Search tools did not execute source, import application modules, open SQLite,
run tests, contact providers or retrieve remote evidence. Dependencies, Git
internals, caches excluded by directory rules, symlinks and credential-named
files were not treated as authority. The broad index contains incidental
dependency/test-log matches; they are not Owner evidence.

### Recorded search artifacts

| File | Actual contents |
|---|---|
| searched-files.json | Exact paths, byte lengths and hashes for the 26,081 inputs |
| archive-inventory.json | 257 ZIP-instance identities, complete entry indexes and text-entry hashes |
| supplemental-archives.json | Large ZIP pair identities and all entries |
| runtime-tar-inventory.json | Runtime tar identity and ten member metadata records |
| resolved-search-limits.json | All nine initially limited archive cases, with hash-bound resolutions |
| pdf-provenance.json | Original archive → PDF correspondence for all ten occurrences |
| pdf-text-verification.json | Original PDF → fresh extraction → prior extraction identity |
| relevant-evidence-index.json | 184 unique relevant content inputs and their aliases/line matches |
| candidate-approval-matrix.json | All 76 candidates and exact per-candidate evidence trails |
| historical-permit-editions.json | Exact three historical ranges, bytes, hashes and authority limits |
| G1-G10-authority-and-gap-matrix.json | Responsibility-by-responsibility separation of missing inputs |
| authority-sources.json | Fourteen recovered relevant documents/source anchors, exact hashes and sections |

The first Python full-tree search timed out after 300 seconds and produced no
complete search index. That is recorded separately, not counted as absence
evidence. The fresh fixed-string search completed with exit 0 in 160 seconds.
The supplemental search and report construction also returned zero. These were
search/report operations, not application or database checks. No tests were
rerun. The earlier failed Guard naming receipt and collector triage are unchanged.

## 3. Recovered authority and what it actually establishes

### Original Owner Decision Register — 9 November 2026

PDF SHA-256:
`689ea4577b45bbba7cae6b0d3c1f8767bc05b59dd5326038bd8814234bfc39db`

Verified extracted text SHA-256:
`afac67fa481604c7957ce2411717e4d5f0aecdf3089faa81ba4abfa5bc398ad9`

**VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL** of exact Guard definitions.
The retained Owner-supplied register says it records approved directions. §6
establishes, among other principles:

- distinct CORE_WRITER Authority and COORDINATOR Permit origin;
- RECOVER plus explicit Repository Control, not timeout/PID/heartbeat authority;
- lineage/identity preservation on Copy/Restore/Clone;
- RESOLVED_EXISTING for duplicate initial Permit, without transferring existing
  content ownership or prematurely releasing reservations;
- separate Initial Holds, Outcome Reserve, Recovery Reserve and Physical
  Emergency Capacity, without double counting;
- atomic E/S/W accounting-and-settlement direction.

These directions are already recorded. **Do not ask the Owner to repeat them.**
They do not choose current literal Guard names, approve the 76 hashes, define
every successful SQL schedule, or authorize D9A activation.

Its §12 explicitly limits approval to direction/product principles and excludes
source/SQL/migrations, qualification, Git/Main integration and deployment absent
separate authority. The original Arabic text is preserved in recovered-inputs.
The bullet list above is a summary, not a newly supplied exact SQL approval.

### P2.12 LOCKSTEP v1.0 — document date UNKNOWN

PDF SHA-256:
`bb52054faaff4cb164ab2f7879ad415bc374973acbbd412a8688856191e25e0a`

Verified text SHA-256:
`247764aee08827f13203464a90261dcdca6e75b6c35c645dc657e83f197486cf`

**VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL** of any candidate SQL.
§4/R3 requires exact Guard metadata, definition hash, invariant and justified
retain/replace/drop; it does not supply those individual decisions. R4/R5
define bounded Inspector and physical acceptance obligations.

### Later Owner handoffs and architecture documents

- A36.1 §11.1 explicitly separates pre-enforcement U2, A20 denial-only fallback,
  operational proposals and actual U3 enforcement. It requires reconciliation
  against approved semantics before installation. It does not reproduce A20
  §13 or approve all fallback hashes by reference.
- A40.17 Decision 3 says the Oracle is unresolved and calls for exact candidate
  review. Its options packet expressly says nothing is selected automatically.
- A40.18 D-ORACLE requires exact SQL/hash/source/disposition and approval only
  where not already unambiguously accepted. Its D-D9A/Sequence/Close section
  preserves exact-decision boundaries. Neither section is a blanket approval
  of the 76 current records.
- The mutation-guard design and A22–A27 implementation reports are retained
  source/proposal/agent evidence, not original A10/A20/A21 Owner text.

Exact archive hashes, member hashes, current source hashes, copied original
bytes and source sections are supplied in the authority appendix and JSON.
Neither matching hashes nor a later document's citation establishes the missing
original approval chain.

## 4. A — Permit DELETE naming conflict

| Item | Evidence | Conclusion |
|---|---|---|
| Source proposal | operationalGuards.node.ts / OPERATIONAL_PROPOSAL_RECONCILIATION[17] | `permits_delete_guard` |
| Source SHA-256 | `254d30b1387f5d22adf45b645daa82da811a35d743600d9fccbe440a5b413309` | Exact current source bytes |
| Candidate definition SHA-256 | `c63affbceb03d64bf41c8696c4abd27e703919246b19aa93a2bd9d078f9376e4` | Exact existing candidate, not approved |
| Maintained name oracle | operationalGuards.node.test.ts / expectedNames[17], line 21 | `v2_permits_delete_guard` |
| Oracle source SHA-256 | `a644451940603077db97c365208dc798caef9f5e128f59d1722d43bfeaed87f1` | Exact existing assertion, not normative Owner approval |
| Original Owner name decision | No complete A21 §§4–10 or independent equivalent recovered | MISSING_SOURCE / MISSING_APPROVAL |

**CONFLICTING_EVIDENCE.** No authoritative document, section, dated exact text,
source hash and approval chain was recovered that selects one name. Date and
Owner chain for the actual name choice are UNKNOWN. Prefix consistency, number
of proposals and the existing test assertion do not settle it. No alternative
SQL/hash was synthesized for the test-only name.

**Smallest conditional decision:** if the original record cannot be supplied,
explicitly select the canonical Permit DELETE identity and bind its definition
and disposition to the hash above or to an exact approved replacement, explaining
the source/test conflict. Neither side should be changed on this audit alone.

## 5. B — Decisions for all 76 candidates

Every candidate has its own row in the appended human matrix and machine JSON:

- 21 SQL drafts: 3 source-proposed retain, 17 replace, 1 drop.
- 27 denial-only definitions: 27 source-proposed retain.
- 28 operational proposals: 26 source-proposed retain, 2 replace.
- **75 MISSING_APPROVAL; one CONFLICTING_EVIDENCE; zero
  VERIFIED_EXACT_OWNER_APPROVAL.**

Each row includes exact identity/hash, source/hash/symbol, source disposition,
invariants, historical source/hash occurrence locations, conflicts and the
missing approval tuple. The naming-conflict row also lacks exact approval;
its stronger classification preserves the contradiction.

The requirement is not merely a hash occurrence. No recovered Owner record
binds the complete tuple of exact identity, exact definition bytes/hash,
retain/replace/drop, invariant coverage, applicable source and relevant
supersession/conflict resolution. All original-source references and generated
approval-gap statements remain references, not authenticated approval.

“MISSING_APPROVAL” describes evidence available now, not proven nonexistence.
Do not request 76 duplicate approvals before recovering the original records.
If an existing applicable decision is supplied later, link it rather than
asking the Owner to repeat it. If none can be evidenced, the exact unapproved
hashes/dispositions needing review are the matrix, not a blank-page SQL request.

## 6. C — Three historical Permit editions

Fixture SHA-256:
`9d5bf9466dc4c408075203d7b03f83fe1ddd41b8499f30e6e38202007af75fd9`

| Edition | Exact name | Bytes | Exact UTF-8 range SHA-256 |
|---|---|---:|---|
| SB:605, lines 605–788 | permits_update_guard | 6,895 | `55479b1a6c97b6aec7c04244ffbf915bb2c42cdc3edbd6b4aa991e7798af1374` |
| SB:1086, lines 1086–1183 | permits_insert_guard | 3,533 | `0e3d6ca0753888e70b25d2542204a9020ccb820fb71f0d28574b87857c4b08f8` |
| SB:2343, lines 2343–2959 | permits_update_guard | 10,064 | `295ef01f90783ea312eb5823e4e5756249434f71edb75bed90866e2bdfb5b71b` |

Each range was re-hashed as its original bytes, including Markdown backticks
and LF, without SQL normalization. Part 1's label dates to 2 November 2026
18:39:11; Part 2 to 18:54:42. Part 3's date is UNKNOWN.

The fixture calls this material preceding specification/proposals; Part 3
describes replacement of an earlier UPDATE proposal. The current source
declares all three DROP and cites A10 §6, but that original Owner directive was
not recovered. Thus:

- raw historical proposal bytes: present and hash-verified;
- source-declared DROP dispositions: **SOURCE_REFERENCE_ONLY**;
- original exact Owner approval or original Owner DROP decision:
  **MISSING_APPROVAL**, with cited governing source **MISSING_SOURCE**;
- current applicability/supersession chain: **UNKNOWN** where the missing
  accepted Part 1/A10 records would be necessary.

No historical Markdown became a new SQL approval. No Permit DELETE naming
decision can be inferred from these INSERT/UPDATE editions.

## 7. D — G1–G10: separate authority, engineering, tests and runtime

The complete appended responsibility matrix distinguishes, for every G:

1. recovered general directions versus missing original A10/A20/A21 and loader
   contract source;
2. missing exact-definition/disposition approval;
3. current static implementation anchors and source-declared successful SQL
   transition gaps;
4. missing SQL/physical acceptance evidence, not a request to rerun tests now;
5. runtime/provider dependencies, which are not automatically Owner semantic
   questions;
6. historical contradiction/supersession claims that remain unproven.

`generated-artifacts/RAHAL_P2_12_V2_SCHEMA_AND_AUTHORITATIVE_LOADER_CONTRACT.md`
is cited by source but is absent at that path; its full standalone governing
document was not recovered by this search. Several accepted-Part-1/DDL/continuity
attachments referenced by the design are likewise not present under their cited
names. References are retained; their missing complete contents are not invented.

Current source does contain a logical reducer, accounting image routines,
ownership/replay checks and substantial native integration. This audit does
not label all that work missing. The retained Guard specification still marks
successful SQL transition calculus incomplete, denies operational approval and
throws at requireV2OperationalGuardSpecification. Row-reader/tooling success
does not fill those semantic or physical acceptance gaps.

D9A direction is not D9A activation. No Sequence A/B, restoration, Close or
Survivor semantics were selected. The earlier Permit survivor-number proposal
cannot silently become the current numbering decision.

## 8. Exact remaining inputs and minimum Owner involvement

### Evidence recovery inputs — not repeat decisions

1. Full original **A10 §6**, **A20 §13**, **A21 §§4–10**, including the originating
   Owner message/document and any exact-definition annex, approval/supersession
   statement and source hashes.
2. Any separate existing exact Guard-name/SQL/disposition records and the
   accepted Option B/authoritative-loader/continuity records cited by source.
3. Any original approval/DROP records for the three historical Permit hashes.

No additional Owner approval is requested for already-recorded authority
separation, duplicate-Permit non-ownership, B4 partition/no-double-counting,
recovery control or LOCKSTEP. Missing engineering/test work is not converted
into a request for new product decisions.

### Decisions genuinely conditional on missing originals

- Resolve the one precise Permit DELETE name/source-test conflict if its
  original governing name decision cannot be recovered.
- For definitions still unapproved after recovery, decide the source-bound
  retain/replace/drop outcome and approved successful semantics for the exact
  matrix hashes, with explicit replacement/coverage where needed. Existing
  accepted decisions must be reused; no blanket approval is proposed.
- Any later unresolved Sequence/Close/Survivor/restoration choice must identify
  the actual conflicting source clauses. This audit does not select or request
  activation of them.

Authenticated provider reservation/release and native/actor/physical proof are
separate engineering/external dependencies. They cannot supply an SQL approval,
and an Owner SQL decision cannot fabricate them.

## 9. Preservation and operation boundaries

Final preservation evidence is in preservation.json. No source file, skill,
workflow, prior packet, SQL draft, Guard name, approval registry, schema,
migration, runtime pin or prior evidence was edited. Only fresh ignored audit
reports, their read-only search helpers, copied input evidence and the delivery
archive were created.

No application/Guardian/Owner launch, SQLite open, database test, native
qualification, runtime substitution, provider/database/R2/network call,
GitHub Actions dispatch, staging, commit, push, fetch, ref rewrite, Main
promotion, migration, deployment or API restart occurred.

Health V9/V2, Task #8, Phase 1/2 and all existing source boundaries are preserved.
The unrelated account-deletion task was not changed or marked complete.

**This delivery recovers evidence; it grants no operational authority.
R3/U2 remain OPEN. U3/U4 remain inactive.**
