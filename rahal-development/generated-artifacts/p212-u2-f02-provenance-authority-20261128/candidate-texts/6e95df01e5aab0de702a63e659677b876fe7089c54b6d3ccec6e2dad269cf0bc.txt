# P2.12 Invocation Settlement and Recovery — read-only draft comparison

## Conclusion

The draft is directionally compatible with the recovered high-level principles,
but **it is not an approved operational contract**. No demonstrated contradiction
with those recovered principles was established. Full consistency with the
missing original governing records cannot be established from the available
evidence.

Three distinctions require particular care:

1. The recovered register's explicit atomic E/S/W passage sits under
   **CORE_DISPATCH_PREVENTED**. It proves that recorded principle, not an exact
   general rule that every failure observation on every Invocation path must
   immediately commit S and W. The draft must not silently generalize that
   branch-specific context while D9A remains disabled.
2. **Invocation settlement and physical/provider terminal release are not
   automatically the same operation.** The draft needs an explicit applicability
   boundary for the release evidence required at each point.
3. The earlier document titled “Owner Decision Record — Terminal Settlement,
   Recovery Authority and U2 Closeout” is itself **PROPOSED — AWAITING OWNER
   REVIEW**. Its TSEJ v1, two-phase release and thirteen-state machine cannot be
   imported as approved decisions.

This comparison is not approval, implementation verification, test execution,
SQL review acceptance or Native Qualification. No draft wording was changed.

## Authority and provenance

The user selected **Read-only comparison**. That authorizes inspection and this
report only. It does not approve either proposal or authorize implementation.
The selected skills were owner-authority, baseline-and-git-integrity,
independent-verification and p212-u2-sqlite-native; none was unavailable.

| Input | Status and scope |
|---|---|
| D0 — Current uploaded draft | OWNER-REVIEW DRAFT / OPERATIONAL STATUS: NOT APPROVED; document date unspecified |
| D1 / D1T — Original register and verified extraction | Owner direction register, 9 November 2026; §6 principles and §12 limitations |
| D2 — Historical mutation-guard design | Explicitly a design deliverable; “Approval of this document is not inferred.” |
| D3 — Earlier terminal-settlement record, v1.0 | Explicitly PROPOSED — AWAITING OWNER REVIEW; date unspecified |
| D4 — Retained A40.18 decision packet | Provider authority and D9A/Sequence/Close boundaries; not an exact W/SQL approval |
| D5 — P2.12 LOCKSTEP v1.0 extraction | Existing U2/R3–R5 and sequential acceptance requirements |
| D6 — Previous authority-recovery directive | Recovery-only authority, no inferred Guard approval or activation |

Input originals, copies, exact SHA-256 values and byte lengths are in inputs.json.
The register PDF/text provenance was verified during the preceding recovery;
this comparison re-hashed those unchanged bytes rather than rerunning extraction.
No original A10 §6, A20 §13, A21 §§4–10 or missing accepted-Part-1 annex was
newly recovered by the draft. Earlier search results were reused, not rerun.

**Evidence discipline:** VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL below
means an existing direction was recovered, not that this entire new clause,
literal SQL, schema or operational behavior has been approved. SOURCE_REFERENCE_ONLY
means a retained design/proposal, not an authenticated missing original decision.

## 1. Persistent Evidence

**Draft:** E is the immutable historical failure observation; S is the immutable
settlement event; W is the accounting/settlement witness. They are durably linked;
retry must not leave effects detached from required settlement evidence.

- **Recovered direction:** D1T §6, lines 308–323, under CORE_DISPATCH_PREVENTED,
  names E=INVOCATION_FAILURE_OBSERVED, S=INVOCATION_SETTLED and W=Accounting and
  Settlement Witness. It calls for atomic linkage and no detached retry effects.
  Classification: **VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL**.
- **Historical design:** D2 §§3 and 5 describe immutable history, scoped W and
  independent settlement/ACK. Classification: **SOURCE_REFERENCE_ONLY** for
  those detailed design mechanisms.
- **Unresolved:** exact event branches subject to mandatory E/S/W completeness;
  exact durable W representation; whether the draft is intentionally broader
  than the register's dispatch-prevented context. A reference to the accepted
  Part 1 in D2 is not the missing complete approval record.
- **Consequence:** preserve the recorded principle. Do not turn it into a new
  universal requirement that any failure E must instantly settle, or that an
  otherwise legal unresolved failure observation can never persist independently.
  The applicable governing branch must be established before deriving SQL.

## 2. Atomicity

**Draft:** one local database transaction establishes the applicable E/S/W
relationship and accounting; incomplete settlement cannot COMMIT; ambiguous
outcome remains UNKNOWN under the same identity; no implicit new Invocation.

- **Recovered direction:** atomic E/S/W linkage is supported by D1T §6.
- **Historical design:** D2 §§3 and 7 propose the exact D9A E→S adjacency,
  deferred completeness and one-transaction schedule. D2 §9 describes ambiguous
  COMMIT/rollback handling and preservation of original attempt identity.
  The detailed schedules are **SOURCE_REFERENCE_ONLY**, not new approvals.
- **Unresolved:** “the approved E/S/W relationship” must distinguish the approved
  principle from the still-unapproved relational representation in draft §7.
  The scope of “incomplete settlement” must be tied to a specific eligible
  settlement operation rather than silently applied to all failure observations.
- **Distributed boundary:** a local SQLite COMMIT cannot itself atomically
  COMMIT or roll back an external provider release. The future contract must
  distinguish local transaction outcome, provider outcome, receipt durability
  and reconciliation under their respective stable identities. Recording
  provider evidence inside one local transaction is not cross-system atomicity.
- **Consequence:** neither immediate adjacency nor deferred FK design is
  activated. Ambiguous local and provider outcomes cannot be collapsed into
  a definitive success or a new Invocation.

## 3. Accounting

**Draft:** four distinct categories; independently derived grants/consumption/
obligations/release; no double-counted Initial Holds; mutually exclusive paths
not summed; concurrent obligations protected; zero/terminal labels not proof.

- **Recovered direction:** D1T §6, lines 289–305, expressly separates Initial
  Permit Holds, Outcome Reserve, Recovery Reserve and Physical Emergency
  Capacity; prohibits double counting and adding mutually exclusive outcomes
  as simultaneous obligations; prohibits unproved quantities/release.
  Classification: **VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL**.
- **Historical design:** D2 §6 expands this into deterministic charge images,
  cumulative path maxima and protection of coexisting concurrent obligations.
  These detailed equations remain **SOURCE_REFERENCE_ONLY** where their exact
  governing original is not independently available.
- **Unresolved engineering inputs:** exact resource dimensions, derived costs,
  eligible discharge, residual obligations and funding/lifetime of W itself.
  No amount is supplied by this draft, and no missing cost may be read as zero.
- **Consequence:** no need to ask the Owner to repeat the four-way separation
  or no-double-counting direction. Exact formulas/admission/accounting behavior
  still need source/evidence; they are not established merely by restating B4.

## 4. Settlement

**Draft:** evidence establishes eligibility; eligible obligations discharge at
most once; settlement does not create ACK; unfinished work/retirement/provider
release cannot be reported as successful settlement.

- **Recovered alignment:** D2 §5 separates historical failure, settlement and
  ACK, and permits evidence-supported refinement of settled unknowns without
  a second original release. D2 §7 keeps published-but-unsettled obligations
  visible. Classification for these retained detailed rules:
  **SOURCE_REFERENCE_ONLY**, not a claim that D2 itself was approved.
- **Unresolved semantics:** what precisely does “successful settlement” mean?
  Invocation-level settlement, clean final terminal release, or both?
  Which obligations/evidence are applicable to each? Is the draft intended to
  forbid every settlement marker while any provider/physical obligation remains,
  or only prohibit discharging/claiming completion of that unverified obligation?
  The available high-level register does not resolve this exact distinction.
- **Potential interaction, not a proven contradiction:** a blanket “all provider
  release before any settlement” interpretation could exclude the design's
  settled-but-UNKNOWN refinement model. The design is not enough authority to
  choose the opposite interpretation either. Recover the accepted source first.
- **Consequence:** neither interpretation is selected. ACK remains separately
  evidenced in the draft; no fabricated observation, premature discharge or
  terminal-success claim is authorized.

## 5. Recovery

**Draft:** RECOVER plus Repository Control; no absence inferred from timeout/
PID/heartbeat/logical fencing; supported refinement preserves history,
ownership, quarantine and obligations; no fabricated linkage/receipt/ACK or
duplicate original release.

- **Recovered direction:** D1T §6 requires RECOVER and explicit Repository
  Control and rejects timeout/PID/heartbeat alone as authority.
  Classification: **VERIFIED_HISTORICAL_DECISION_NOT_CURRENT_APPROVAL**.
- **Historical design:** D2 §§5, 7 and 9 add logical-fence insufficiency,
  original-linkage preservation, no ACK fabrication, retained local-task charge
  and no second original settlement discharge. Those exact mechanism details
  are **SOURCE_REFERENCE_ONLY** until their governing records are recovered.
- **Unresolved engineering/provider inputs:** exact recovery subject and epochs,
  applicable exclusion/absence proof, local ambiguous-transaction identity,
  provider operation identity, evidence lookup and crash reconciliation.
- **Consequence:** do not ask the Owner to repeat the recovered recovery/control
  principle. Do not treat a current logical epoch, timeout or an unsigned
  release flag as proof of physical absence, release or original caller linkage.

## 6. Provider Evidence

**Draft:** UNKNOWN / NOT_RESERVED until authenticated contract/evidence;
identified resources/operations; replay protection; signed original receipt;
pinned trust provenance; dimensions; release acknowledgement; ambiguity recovery.

- **Recovered boundary:** D4 D-B03 requires real provider/tenant identity,
  reserve/release operations, receipt format, pinned verification key,
  idempotency/replay/expiry/recovery and physical dimension coverage. It refuses
  fake provider success and an automatic local-capacity substitute.
- **Not supplied:** actual provider contract/trust root, canonical signed
  request/receipt formats, finality/lookup behavior and verifiable release
  acknowledgement. Classification of those inputs: **MISSING_SOURCE /
  MISSING_APPROVAL / UNKNOWN**, as applicable; a checklist is not the contract.
- **Important exclusion:** D3 Decisions 1–3 and 6 propose TSEJ v1, two-phase
  release, immutable evidence retention and crash sequencing. D3's explicit
  PROPOSED status means none is adopted by referring to that document.
- **Consequence:** no provider contract, protocol, success receipt, reserve or
  release operation was created. The draft does not itself establish that
  the actual provider can satisfy its proposed requirements.

## 7. Witness Persistence

**Draft:** W binds Invocation/scope, E/S, resource accounting before/after,
one-time discharge, supporting terminal/provider evidence and authority.
Exact fields, canonical encoding, hashes and FKs remain subject to approval.

- **Recovered direction:** D1T §6 names W and requires atomic evidence linkage.
  It does not supply a literal schema or encoding.
- **Historical design:** D2 §3 proposes the exact Settlement event as W's key,
  scoped relationships, immutable content and narrowly deferred completeness.
  These are explicitly a Witness design choice, **SOURCE_REFERENCE_ONLY**.
- **Intentionally unapproved:** the draft itself correctly reserves the exact
  layout, encoding, hashes and FK structure. Classification:
  **MISSING_APPROVAL**, not an invitation for this review to invent them.
- **Unresolved interaction:** which facts must exist when immutable W is first
  persisted, which may become known in later recovery, and how later evidence
  is linked without rewriting historical facts? Where does W/evidence remain
  durable if the resource whose release it proves is itself retired? How are
  W's own physical allocation and lifetime admitted/accounted for?
- **Consequence:** no W table, journal, field, key, hash algorithm/domain,
  encoding, update rule or migration was selected. W is not automatically the
  separate terminal journal proposed in D3.

## 8. D9A Boundary

**Draft:** D9A stays disabled; immediate E→S and deferred E/S/W constraints in
historical design do not authorize activation; accepted source or explicit
Owner decision must govern.

- **Recovered alignment:** D2 §3 contains those proposals; D4 D-D9A/Sequence/
  Close preserves the decision boundary. The current draft itself unequivocally
  states **D9A remains disabled**.
- **Unresolved:** original governing exact semantics and their approval chain
  have not been supplied by D0. General approved CORE_DISPATCH_PREVENTED direction
  does not alone approve the design's immediate event number or FK schedule.
- **Consequence:** no D9A activation or reinterpretation. Recovering a semantic
  decision would still not itself authorize source changes, tests or deployment.
  This comparison selects no Sequence A/B, Close or Survivor policy.

## 9. Acceptance

**Draft:** future proof of atomicity, committed-prefix completeness, once-only
discharge/replay, UNKNOWN, authority, immutable W, file-backed SQLite and exact
source/runtime/physical identity; pure tests/compilation do not close U2/native.

- **Recovered alignment:** D2 §10 proposes relevant reference-backend failure/
  accounting/recovery checks; §§10–11 disclaim physical qualification. D5 §4
  requires the broader source-bound catalog/Inspector/physical acceptance.
- **Unresolved:** exact approved W/transition/provider contract and applicable
  source-bound acceptance cases. No checklist item is actual execution evidence.
- **Review implications, not authorized test work:** eventual cases must
  distinguish local rollback from ambiguous COMMIT, provider release from
  locally durable receipt, duplicate replay from a second discharge, failed
  settlement from independently recorded failure, and original ACK from
  recovery knowledge. Physical/runtime qualification cannot be replaced with
  pure or in-memory results.
- **Consequence:** §9 is a future acceptance outline, not the complete replacement
  for LOCKSTEP. No tests, SQLite opens, startup, native builds or qualification
  were run in this comparison.

## Minimal open items — not duplicate decisions

First seek existing source-bound answers; missing local evidence is not proof
that a decision never existed.

1. **Applicability:** which currently supported branches require atomic E/S/W
   completeness while D9A stays disabled? Does this draft restate that boundary
   or deliberately propose expanding it?
2. **Meaning of settlement:** distinguish Invocation settlement and retained
   obligations from complete physical/provider terminal release, including the
   treatment of settled-but-UNKNOWN states.
3. **Exact W contract:** recover or approve its literal representation, bindings,
   immutability, evidence timing and canonical interpretation. This comparison
   does not choose the historical design's adjacency/FKs.
4. **External protocol:** obtain the actual authenticated provider contract and
   define its reconciliation with local durability. Do not automatically select
   the earlier proposal's two-phase release, TSEJ or state machine.

These are precise unresolved contract/evidence items, not a request to repeat
the recovered atomicity principle, B4 separation, authority separation or
RECOVER/Repository Control direction. Provider capabilities cannot be supplied
by an Owner wording decision.

### Optional clarification targets — not edits or approvals

- In §2, clarify that “approved E/S/W relationship” means only the already
  established principle until the exact applicable representation is approved.
- In §§4–7, define the settlement/terminal-release boundary and the timing of
  evidence required in immutable W.
- State that this draft does not adopt the earlier proposed terminal journal,
  two-phase protocol or state machine by reference.

No replacement wording, source change or approval record was applied.

## Preservation and current gate state

```
Branch: chore/dev-workspace-auth-hardening
HEAD: f215ec5188258c34e93a05d71023b3861fdac8b5
Parent: f4524efe8f8f915af6b2d61e82954efb0ca9295e
Tree: c7f7c7f4439d4a0eed4c5563774b2e31951fe7f2
Index SHA-256:
b69e79f91993faa5624e5d8d06f7a6ee9833658b3c6b9bd05fb765543f2faa96
```

Final before/after evidence is in preservation.json. Only fresh ignored report
artifacts and exact evidence copies were created. No original draft, source,
schema, workflow, skill, previous report, packet or approval registry changed.
No test, application launch, SQLite open, provider/network/database/R2 access,
Git write, Main promotion, deployment, migration or API restart was performed.

The draft does not resolve Permit DELETE naming or approve the 76 Guard
definitions. **R3/U2 remain OPEN; Guard Oracle NOT ACCEPTED; D9A disabled;
U3/U4 inactive.** No unrelated account-deletion work was performed or completed.


## Input hash and provenance appendix

### D0

- Original path: attached_assets/Pasted-STATUS-OWNER-REVIEW-DRAFT-OPERATIONAL-STATUS-NOT-APPROV_1795815992452.txt
- Status / role: Current draft; NOT APPROVED; date unspecified
- Exact SHA-256: `3f50a5db3f327e34a9c056d57845c4d37c7c37a27ec28ba3d8bbb51a9096059c`
- Byte length: 4255
- Unchanged input copy in ZIP: inputs/D0.txt

### D1

- Original path: generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/RAHAL_Owner_Decision_Register.pdf
- Status / role: Owner direction register, 9 November 2026; §6 and §12
- Exact SHA-256: `689ea4577b45bbba7cae6b0d3c1f8767bc05b59dd5326038bd8814234bfc39db`
- Byte length: 159758
- Unchanged input copy in ZIP: inputs/D1.pdf

### D1T

- Original path: generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/RAHAL_Owner_Decision_Register.txt
- Status / role: Previously verified byte-identical PDF text extraction; §6 and §12
- Exact SHA-256: `afac67fa481604c7957ce2411717e4d5f0aecdf3089faa81ba4abfa5bc398ad9`
- Byte length: 36381
- Unchanged input copy in ZIP: inputs/D1T.txt

### D2

- Original path: docs/p212-mutation-guard-design.md
- Status / role: Design deliverable; approval not inferred; §§3,5,6,7,9–11
- Exact SHA-256: `1a42c18d189014a2dad28d3265b1aea11eba7ff73bcd1b00d0e4c984fdf20bb0`
- Byte length: 40139
- Unchanged input copy in ZIP: inputs/D2.md

### D3

- Original path: attached_assets/Pasted--RAHAL-P2-12-U2-Owner-Decision-Record-Terminal-Settleme_1795725614957.txt
- Status / role: Version 1.0; PROPOSED — AWAITING OWNER REVIEW; date unspecified
- Exact SHA-256: `50d11932eb77400c752ada3ffd8a7df3d169dc0794cd81aeca13f883258b2c15`
- Byte length: 17165
- Unchanged input copy in ZIP: inputs/D3.txt

### D4

- Original path: generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/A40.18_OWNER_DECISION_PACKET.md
- Status / role: Retained handoff; D-B03, D-ORACLE and D-D9A/Sequence/Close
- Exact SHA-256: `3a6e20c75760065c195418d2d05b3ccb0ea91a19a4c4f1e0c27ee287a6bb8408`
- Byte length: 3026
- Unchanged input copy in ZIP: inputs/D4.md

### D5

- Original path: generated-artifacts/p212-u2-guard-authority-recovery-20261127/recovered-inputs/P2.12_LOCKSTEP_v1.0.txt
- Status / role: Retained verified text; §4 / U2 R3–R5; not a new acceptance result
- Exact SHA-256: `247764aee08827f13203464a90261dcdca6e75b6c35c645dc657e83f197486cf`
- Byte length: 34591
- Unchanged input copy in ZIP: inputs/D5.txt

### D6

- Original path: attached_assets/Pasted-Continue-the-RAHAL-P2-12-U2-campaign-The-Guard-Owner-Re_1795813841049.txt
- Status / role: Prior recovery authority and prohibitions; original A10/A20/A21 still not supplied
- Exact SHA-256: `2901ffcd23fd913d37b8bd7b30f018e1753942703a9ba2f8cf061bf337415443`
- Byte length: 4913
- Unchanged input copy in ZIP: inputs/D6.txt


## Additional narrow adoption check

A text search of retained attachments, P2.12 design documents and prior U2 report Markdown for TSEJ, Terminal Settlement, two-phase provider, ACTIVE_HELD, FINAL_UNLOCKED and the proposal hash found no separate later adoption of that proposal. The two later Stage-0/row-reader continuation directives were also checked for decision/adoption wording. This is a bounded documentary check, not proof that no approval exists outside the examined material. No earlier recommendation was promoted into approval.
