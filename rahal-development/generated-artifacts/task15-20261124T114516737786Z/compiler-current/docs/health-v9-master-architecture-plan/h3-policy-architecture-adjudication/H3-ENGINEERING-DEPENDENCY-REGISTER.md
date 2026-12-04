# H3 — Engineering dependency register

## 1. Scope and types

All E rows have final classification **ENGINEERING-DEPENDENCY**. None is solved here. Types distinguish **design**, **runtime proof**, **installed-state**, **provider**, **device**, **API/client**, and **authorization** dependencies; a row may have multiple types.

Sources: `../h2-offline-owner-policy/H2-DEFERRED-ENGINEERING-QUESTIONS.md` E01–E21; `../../health-v9-phase4c-source-closure/PHASE4C-REMAINING-RUNTIME-EVIDENCE.md:7–15` R1–R7; H3 brief KNOWN OPEN ENGINEERING BOUNDARIES; attack IDs refer to the companion adjudication.

“Blocks” means the dependent later design/authorization/qualification cannot claim readiness without disposition. It does not authorize collecting native/device/deployment facts now. Source-level sufficiency proof and actual installed/runtime facts are complementary; neither finite schedules nor a policy choice proves all interleavings.

## 2. Unresolved technical register

| ID | Dependency type | Exact unresolved obligation | Attacks / prior topics | Required future evidence, not a proposed solution | Blocks |
|---|---|---|---|---|---|
| E01 | design; runtime proof | Complete consistent C0 and protected C*, canonical membership/equivalence, source selection, applicability, phantoms and separate current access/epoch/T guards | A19–A21/A26; H2 E08 | Sufficient accepted source protection argument plus legitimate actual-path evidence; no cache substitution | Current server-operation realization |
| E02 | design; runtime proof | Transitive ordinary writers and side-effecting readers, including indirect accepted factual commands and history | A20/A24/A27/A30/A39; H2 E11 | Complete dependency/issuer paths and both parties' outcomes under authorized schedules | Writer/reader safety; separate G22/G23 |
| E03 | installed-state | Actual FK/index/trigger/key states, readiness/validity/immediacy/deferrability and schema identity | A21/A33; R1; H2 E12 | Authorized read-only installed facts, not ORM/migration assumptions | Schema-dependent design acceptance |
| E04 | installed-state; design | Eligible missing owner-state population and provenance; semantic validity of any admission precondition | A21; R2 | Legitimate population/provenance receipts; no sample promoted to universal invariant | Missing-state admission assumptions |
| E05 | runtime proof; design | Missing/duplicate/existing owner-state insert conflict order, unique/FK interaction, rollback and writer victim | A21/A39; R3 | Actual barrier/resource/subphase/SQLSTATE and both outcomes, both directions and controls | Ordinary writer/state-establishment safety |
| E06 | installed-state; provider; authorization | Actual compatible issuer roster, cutover/storage identity and external/old replicas/jobs | A21/A25/A35/A39; R4; H2 E13/E19 | Legitimate running source/process/job/provider identity and exclusivity facts | Cutover and eligible execution environment |
| E07 | runtime proof; provider | Implicit FK/index/unique/output acquisition and REINDEX behavior with bounded safe failure and no partial output | A20/A21; R5 | Real accepted-operation schedules, effective bounds, terminal ACK and ordinary-writer outcomes separately from maintenance outcomes | Native protection, G23 and affected G22 |
| E08 | provider; runtime proof | Lease acquisition, late callbacks, cancellation/disposal and actual COMMIT/ROLLBACK ACK loss | A17/A19/A20/A36; R6; H2 E09/E10 | Accepted provider/driver receipts; independent persisted inspection where legitimate; UNKNOWN retained when unprovable | Terminal/current/history authority claims |
| E09 | provider; runtime proof; authorization | Effective expiry, actual clock, collection/finalization/ACK/release and delivery constraints | A16/A32/A34; R7; H2 E20 | Actual access/time/epoch/outcome receipts; no arbitrary margin, grace or frozen C0 permission | Temporal/current HTTP authority |
| E10 | device; design | Actual storage security, backing store, backup/restore exposure and platform threat boundaries | A07–A09/A36/A38; H2 E01 | Real platform/security facts and compatibility with approved privacy/lifecycle scope; no encryption or erasure assumed | Persistent informational branch |
| E11 | design; API/client | Exact approved cache/projection envelope, original provenance/T/version/disposition and legacy absence handling | A01/A07/A09/A23/A28/A29/A31; H2 E02 | Reviewed sufficiency/disclosure/legacy contract; no fabricated lineage/receipt or private canonical mapper | Cache admission and truthful UI |
| E12 | design; API/client; authorization | Resource epoch association, same account/bike reacquisition and separation from generic revision/account generation | A04/A11/A26/A33/A37/A39; H2 E05 | Actual server-source/contract/client association sufficiency and change scenarios | Epoch-safe availability; not a new epoch definition |
| E13 | API/client; design | Server/generated/client compatibility, actual origin/disposition/error projection and active/legacy consumers | A09/A23/A28/A29/A31/A33/A34; H2 E17 | Exact existing-contract inventory and reviewed change necessity; separately approved changes if needed | API/cache/UI implementation scope |
| E14 | design; API/client; runtime proof | Response ordering and history/result continuations, including old denial after actual new admission | A02/A10–A12/A26/A27; H2 E04 | Full request/resource/principal/epoch correspondence and actual reverse-arrival outcomes | Client-state correctness |
| E15 | design; device; authorization | Observed invalidation, late writes, cleanup failures and restoration without false eviction completion | A03–A06/A11/A12/A40; H2 E03/E16 | Approved lifecycle/failure contract and actual removal/visibility/late-write outcomes; withholding is not proof of removal | Transfer/deletion/denial lifecycle |
| E16 | design; API/client; authorization | Reconnect mechanics realizing a separately selected trigger while separating generic sync, access and new Health operations | A13/A14/A17–A19/A25/A35; H2 E06 | P1 decision, then exact initiation/admission/terminal correspondence and later actual behavior | Trigger-dependent coordinator approval |
| E17 | design; API/client | Exact UI state meanings and presentation of unknown/denied/expired/reauthorized, original age, origin, disposition and stale content | A01/A02/A15/A16/A23/A28/A29/A34; H2 E07 | Approved UI/content contract and actual active-consumer evidence | Truthful informational availability |
| E18 | design; API/client; authorization | Separate history-read authority and trend/result identity/availability, without retroactive context or false currentness | A20/A27–A29; H2 E18 | Complete acknowledged read path and isolated signed-in history/continuation behavior | History safety and UI |
| E19 | device; runtime proof | Cold/warm start, process death, suspension, remount, account switching and native/web lifecycle | A08/A36/A37; H2 E14 | Actual device/platform/navigation/storage evidence tied to accepted revision | Native privacy/durability claims |
| E20 | device; design; runtime proof | Background initiators, scheduling and implicit calculation/retry paths | A17/A25/A35/A36; H2 E15 | Complete actual initiator inventory and authorized platform behavior; P1 if new automatic behavior is proposed | No hidden Health queue/retry claim |
| E21 | device; authorization; runtime proof | Multi-device observation divergence, backup transfer and cross-epoch isolation | A03/A08/A38/A39 | Actual per-device/server correspondence without global offline revocation or last-write-wins assumptions | Multi-device/privacy claims |
| E22 | design; authorization; API/client | Local motorcycle/event utility and indirect AI/user-confirmed paths retain factual command/provenance boundaries | A24/A25/A30/A39 | Real accepted/rejected/corrected factual inputs, evidence tiers and separate current Health admission | Utility/Health and AI/premium isolation |
| E23 | authorization; installed-state; provider | Legitimate real environment, deployment/provider/driver/toolchain/source/schema identity and execution scope | All runtime claims; H2 E19 | Authorized identity acquisition and separately approved exact campaigns/fixtures/cleanup/evidence plan | All legitimate runtime qualification |
| E24 | authorization; design | Exact later implementation scope/baseline; AP01/G22 eligibility, separate G23 scope, ordinary gates/oracle/population prerequisites | A21; retained G map | Recovered mandatory gate authority and separately reviewed/approved scope; no scope substitution or implicit escalation | H5 readiness and later execution; not H3 documentary closure |
| E25 | design; device; authorization | Future local-calculation feasibility/privacy/provenance/determinism/utility, output class and local mapping | A22; H2 E21; Q02/Q03/Q14 | Separate MAX proposal review only if later authorized; no exposure/calculator/serializer now | Entire deferred local branch only |

## 3. Bounded product decision, kept separate from engineering facts

| ID | Classification | Reserved question | Why this is not a technical fact or contradiction | Deferral and release boundary |
|---|---|---|---|---|
| P1 | POLICY-DECISION-REQUIRED | Precisely which permitted initiation, including any automatic reconnect behavior, may start a new independent server Health calculation? | Q12 explicitly leaves the trigger constrained/unresolved. Choosing when the product initiates is policy; implementing the choice is E16. “May perform” is not a blanket automatic trigger and no failed-operation retry is allowed. | Can remain deferred for H3 closure. Must be explicitly resolved before H5 authorizes a trigger-dependent branch. No choice is selected here and H2 is not reopened. |

Q02/Q03/Q14 are **selected deferrals**, not P1-like unanswered current questions. Any future local proposal needs its own review and subsequent decisions. Determining encryption, SQL behavior, clock/ACK bounds or installed facts is never delegated to the owner as a policy vote.

The exact later storage/UI contracts still need approval within selected scope. If proposed content, backup utility or guarantees expand beyond that scope, obtain a separately scoped product decision; this is not permission to invent one or a finding that a stronger promise is currently selected.

## 4. Carry-forward and non-release

R1–R7 all remain unresolved. G11 and G49 remain CLOSED within retained scopes. G22 and G23 remain OPEN and separate. AP01 remains BLOCKED. Population remains NOT STARTED. H3 closes no native or engineering gate.

All H2 minimum technical topics are carried forward: storage security E10; envelope E11; invalidation E15; ordering E14; epoch E12; coordinator E16; UI E17; C0/C* E01; lease/ACK E08; writers/readers E02/E05/E07; schema E03; issuer/cutover E06; native lifecycle E19; background E20; cleanup E15; generated compatibility E13; history E18; deployment/provider E06/E23. Additional actual expiry E09 and deferred local feasibility E25 are retained.

Next proposed task is H4 — protection design and native-fact readiness, with P1 carried as a branch-specific pre-H5 blocker. H4 is not begun or authorized by this register; legitimate fact acquisition also needs its own scope. H5/H6, implementation, qualification and device campaigns remain unauthorized.
