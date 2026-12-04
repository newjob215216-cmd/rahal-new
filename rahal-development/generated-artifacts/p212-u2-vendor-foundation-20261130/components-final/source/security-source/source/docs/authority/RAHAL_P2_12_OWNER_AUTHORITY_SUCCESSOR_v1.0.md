# RAHAL P2.12 Owner Authority Successor v1.0

Effective date: **2026-11-28**. Version: **1.0**.

Status: **New consolidated authority crosswalk and review packet incorporating
the supplied approved decisions; not an operational approval issuer.**
This is a new successor document, not a reconstruction of missing originals.
Historical documents, source bytes, hashes and receipts remain unchanged.

## Current authority and permitted operations

Later explicit design approval: [Root Settlement design addendum](ROOT_SETTLEMENT_DESIGN_ADDENDUM_v1.md)
records the Owner's approval of local version-one settlement construction and
vendor-independent ports. It grants no production activation, operational Guard
approval or physical/provider authority and does not alter historical decisions.

Current Owner authorization:
`attached_assets/Pasted-PROJECT-OWNER-AUTHORIZATION-The-Owner-has-explicitly-ap_1795872776175.txt`.
Its sections 4–6 authorize this successor, the consolidated Guard review
register, a supported Inspector increment and maintained physical-catalog
fixtures. Section 4 explicitly forbids modifying or activating operational
Guard SQL. Source presence, a hash, a proposed disposition and a passing fixture
never establish exact-definition approval.

The Owner explicitly states that the following decisions are approved:

1. **RAHAL — Formal Owner Decision: P2.12 Genesis, Recovery, Current Head and
   Legacy File Governance**.
2. **RAHAL — Owner Approval, Implementation Authorization & Continuity Direction**.

The Owner supplied their actual text during this implementation in
`attached_assets/0_RAHAL_Two_Approved_Decision_Documents_1795873226637.zip`.
Both Markdown documents were read completely. All four Markdown/DOCX payloads
were independently checked against the supplied checksum manifest. Source
identities:

* Formal Decision Markdown: `069953a55ac314a7f3d685958e52628a0bc7f27f9896609cb248a20370562d93`.
* Continuity Authorization Markdown: `c1b2a250e7a80f637f398a0acad50487b23f18be290028c3548d420573db2259`.

The Formal Decision's initial review-only restriction is superseded for the
explicitly scoped implementation by the subsequent Continuity Authorization
and the current execution directive. Neither approval chooses a trust vendor,
changes a persisted layout, installs Guard SQL or authorizes Production Genesis.

## Approved Genesis, Recovery, Current Head and admission decisions

| Decision | Classification | Approved direction and implementation boundary |
|---|---|---|
| A — Authority separation | OWNER-APPROVED | Separate Owner governance, cryptographic trust root, Genesis issuer, Recovery issuer and executor. Genesis/Recovery scopes must be separated even with a shared root. Agent/Git/SQLite/local files cannot issue their own authority. Vendor/algorithm selection remains engineering design, not an Owner-selected implementation. |
| B — Independent evidence and Current Head | OWNER-APPROVED architectural requirement | Independent append-only evidence, authoritative fresh Current Head, monotonic generation/sequence and atomic/CAS transition; protect authority history against rollback. Evaluate an existing approved control plane first. The former Registry/Arbiter prohibition is not blanket permission to add one: a new component requires the bounded design and implementation-scope review specified in Decision B. No such component is added here. |
| C — Lifecycle | OWNER-APPROVED state model | UNKNOWN/QUARANTINED; GENESIS_PENDING; GENESIS_IN_PROGRESS; GENESIS_RECONCILIATION_REQUIRED; ACTIVE; RECOVERY_REQUIRED; RECOVERY_AUTHORIZED; RECOVERY_IN_PROGRESS; RECOVERY_RECONCILIATION_REQUIRED. Authorization, execution and final outcome are distinct. `GENESIS_AUTHORIZED` and `RECOVERY_AUTHORIZED` do not prove completion. |
| C — Restore/Clone | OWNER-APPROVED separation; detailed policy ENGINEERING DESIGN | Restore and Clone are separate operation kinds with lineage/identity conditions. The Owner's preferred restore/logical-identity and clone/new-namespace directions must still be checked against historical identity decisions before adopting their detailed contract. An inspection clone is nonauthoritative; no motorcycle identity changes or reservation/writes are inferred. No clone mechanism is implemented here. |
| D — Evidence envelope | OWNER-APPROVED | Versioned canonical envelope with operation-dependent issuer, system/namespace/environment/source/DB/storage/generation/checkpoint/journal/scope bindings. No meaningless parent/checkpoint is imposed on a genuine first Genesis. Separate logical identity, physical storage identity and provider IDs. A file hash is not authority. No A403/A402/A418 or other persisted-layout change without separate review. |
| E — Anti-rollback | OWNER-APPROVED requirement | Monotonic generation/sequence, previous Head binding, fresh current verification, atomic concurrent transition, anti-replay and refusal of stale evidence, even with valid signatures. Timestamp alone is insufficient. Mechanism remains bounded engineering design. |
| F — Checkpoints and existing waves | OWNER-APPROVED | Bind the accepted checkpoint to the last actual journal transition and unresolved prior obligations. Reuse Waves 1–4; no new journal or layout reinterpretation. Operation-scoped reconciliation is appropriate for operation-local uncertainty; untrusted Current Head/system identity still blocks Reservation Admission. UNKNOWN is never zero or empty success. |
| G — Layered admission | OWNER-APPROVED | Distinct read-only inspection, Genesis/Recovery execution, Reservation Admission and Operational Writes. Genesis/Recovery grant no general operational permission. Initial bounded bootstrap authority/effects must be specified before any source Bootstrap Mode; R3 incompleteness does not permit Production Genesis. Independent product functions are not disabled. |
| Continuity — external ambiguity | OWNER-APPROVED | Use explicit safe reconciliation/idempotency across SQLite and external services. Do not assume a distributed atomic transaction. Preserve separate F02/U2/U4 acceptance scopes. |

No `ACTIVE` result, trusted issuer, storage service, Current Head or production
record is issued by this successor. Provider contracts and trust provenance
remain **OPEN EXTERNAL DEPENDENCY**; concrete canonical encoding, storage and
issuer verification remain **ENGINEERING DESIGN** within the approved scope.

## Approved legacy-file governance

Formal Decision Part 2 approves bounded recovery followed by recorded
Retire/Supersede/Replace when provenance cannot be established, a later approved
decision conflicts, consumers are absent, a copy is redundant or recovery is
disproportionate. It does not authorize erasing history or protected data.
Do not repeat the completed A10/A20/A21 corpus search without new evidence.

Record original path/purpose/hash where known, search scope, former authority
classification, reason, superseding decision, successor identity/version/date
and hash. `MISSING_SOURCE`, `PROVENANCE_UNRECOVERABLE`, `UNVERIFIED`,
`SUPERSEDED`, `RETIRED` and `QUARANTINED` are distinct. An unknown historical
receipt/journal/checkpoint is preserved, not replaced with invented equivalent
history. Removing source/config requires consumer proof across static/dynamic
imports, exports, builds/tests/workflows/runtime/generated/persisted-format
dependencies and a connected tested replacement. No files are retired or
deleted in this increment.

## Preserved established directions

| Requirement | Authority | Permitted operation / unresolved consequence |
|---|---|---|
| U1 → U2 → U3 → U4 | Canonical LOCKSTEP; current authorization §§1,7,10–11 | U2 remains OPEN; no U3/U4 activation or implied closure |
| Explicit RECOVER with Repository Control | Owner Decision Register §6 | Preserve recovery restriction; PID, timeout and heartbeat are not authority |
| No startup on two absent markers without accepted independent evidence | Approved Wave 4 continuation §4 | Preserve refusal; no fabricated Production Genesis/Recovery record |
| Preserve lineage, generation, identity and accepted checkpoint; no counter rollback | Approved Wave 4 continuation §§3–4; Formal Decision B–F; current authorization §7 | Preserve barriers; the independent authority mechanism is not self-issued |
| Separate fixture inspection, Store opening, trusted lease, original/Scratch identity, Guardian cleanup and admission | Current authorization §5; canonical LOCKSTEP R4 | No fixture result becomes production acceptance |
| Exact physical definitions, counts, profile and original-file preservation | Current authorization §6; canonical LOCKSTEP R5 | File-backed fixture work permitted, subject to verified approved runtime |
| Exact Guard SQL/disposition approval required | Current authorization §4; canonical LOCKSTEP R3 | Register is review data only; no SQL activation |
| Provider reservation requires authenticated external authority | Current authorization §§7–8 | Local allocation is not capacity; admission remains CLOSED |
| Preserve current descendant and protected areas | Current authorization §§1,10; `replit.md` | No restore, reset, rewrite, deployment, migration or Main publication |

Retained original evidence identities:

* Owner Decision Register PDF:
  `689ea4577b45bbba7cae6b0d3c1f8767bc05b59dd5326038bd8814234bfc39db`.
* Canonical LOCKSTEP PDF:
  `bb52054faaff4cb164ab2f7879ad415bc374973acbbd412a8688856191e25e0a`.
* Approved Wave 4 source-work continuation:
  `ec298102fac32e01b9a6983b7b9ed84820643a9ec0fe0476a94a00a44a3cb72f`.

These are preserved historical inputs, not current runtime receipts. The new
approved decisions supplement them without inventing missing historical text.

## Missing original historical sources

| Original | Status | Boundary |
|---|---|---|
| A10 §6 | MISSING_SOURCE | Historical citations/Permit SQL evidence remain; no claim to recover the complete approved section |
| A20 §13 | MISSING_SOURCE | Existing fallback source and references preserved; not a substitute for the original approval |
| A21 §§4–10 | MISSING_SOURCE | Operational proposals remain proposals; no accepted positive transition oracle inferred |

## Consolidated Guard review

`guardDecisionRegister.node.ts` is the machine-readable canonical view of the
existing `scripts/p212/guard-owner-review.ts` generator, not a replacement
review engine or a parallel disposition authority. Its JSON
serialization, actual source hashes and all 76 candidate rows are included in
the delivery package. Each row includes stable ID, exact name, table,
timing/event coverage, WHEN, body/full SQL, exact UTF-8 definition hash,
invariant, current source selector, historical references, existing exact
approval reference, review proposal, evidence, approval status and conflict.

The actual live inventory remains **21 SQL drafts + 27 fallback denials + 28
operational proposals = 76**. These are distinct candidate families, not 76
accepted or installed Guards. Existing per-row RETAIN/REPLACE/DROP dispositions
and their exact source evidence are preserved as review proposals only.
No DROP is approved and no file or Guard is removed by this register. It changes
no production SQL definition, installer or operational authority.

`permits_delete_guard` versus `v2_permits_delete_guard` remains explicitly
**UNRESOLVED**. A naming similarity, source comment or related INSERT/UPDATE
decision cannot settle that conflict.

## Implementation, evidence and admission remain separate

The delivered column-comparator correction distinguishes column constraints
from generated-expression predicates. It changes no DDL or Guard definition.
The maintained file-backed harness is fixture-only, with owned temporary
files, WAL/checkpoint copying, profile readback, actual-row comparison and
source immutability/cleanup assertions. It is not a trusted production lease
or a provider reservation. Do not execute it under Node 22 or claim physical
acceptance without independently verified approved executable/support pins.

`V2_CATALOG_AND_TRUSTED_SCRATCH_HANDOFF_UNRESOLVED` remains in place.
Application admission stays CLOSED, native materialization REFUSED, capacity
NOT_RESERVED and accounting incomplete. No success or approval is supplied
by this document itself.
