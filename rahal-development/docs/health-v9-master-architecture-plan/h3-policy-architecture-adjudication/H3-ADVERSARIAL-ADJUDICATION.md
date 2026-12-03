# H3 — Policy / architecture adversarial adjudication

## 1. Scope, authority and finding vocabulary

This is a documentary attack on selected policy, not a code-bug audit, implementation, native proof or H4 protection design.

Authority:
- **B:** `attached_assets/Pasted-You-are-continuing-RAHAL-Health-V9-TASK-H3-POLICY-ARCHI_1791292320023.txt`, sections AUTHORITATIVE INPUTS through FINAL RULE.
- **D:** `../h2-offline-owner-policy/H2-OFFLINE-OWNER-DECISION-RECORD.md`, unchanged core rules and Q01–Q16.
- **E:** `../h2-offline-owner-policy/H2-DEFERRED-ENGINEERING-QUESTIONS.md`, E01–E21.
- **R:** `../../health-v9-phase4c-source-closure/PHASE4C-REMAINING-RUNTIME-EVIDENCE.md:7–15`, R1–R7 and source-proof limitation.
- **G:** `../HEALTH-GATE-DEPENDENCY-MAP.md`, H3/H4/H5 and retained gate boundaries.

Only these four final finding classifications are used:
**POLICY-CONSISTENT**, **POLICY-CONTRADICTION**, **ENGINEERING-DEPENDENCY**, **POLICY-DECISION-REQUIRED**.

A contradiction requires two selected rules that cannot both remain true. Engineering absence, difficult implementation, unavailable native facts and malicious behavior that violates policy are not themselves contradictions. POLICY-CONSISTENT is a logical result, never implementation safety. POLICY-DECISION-REQUIRED identifies a bounded unresolved product choice; it does not reopen already selected H2 answers.

For each attack, “can remain deferred” distinguishes deferral during this review from permission to ship a dependent branch. All technical proof requires later separately authorized evidence. No scenario below is executed.

## 2. Complete attack analysis

### A01 — Offline last-known presentation versus authorization uncertainty
- **Attack ID:** A01
- **Policy being attacked:** Q01/Q08/Q15; no cache-created authority.
- **Preconditions:** Approved server-authored information exists; connectivity prevents a fresh access determination.
- **Threat scenario:** Displaying the old score is interpreted as proof that the viewer still has current access.
- **Expected invariant:** Informational display preserves origin/T and makes no current-server-authority claim.
- **Genuine policy contradiction:** No; permitted information and current authorization are different predicates.
- **Only engineering dependency:** No; the semantic distinction is already selected, while realization depends on engineering.
- **Requires new product policy:** No for the selected distinction; no new content scope is approved here.
- **Requires technical proof:** Yes, later labels, consumer behavior and availability enforcement.
- **Can remain deferred:** Proof may wait now, not beyond dependent implementation/qualification approval.
- **Required future evidence:** Approved information projection/UI contract and unknown-versus-current presentation cases.
- **Final classification:** POLICY-CONSISTENT

### A02 — Known denial versus connectivity ambiguity
- **Attack ID:** A02
- **Policy being attacked:** Q01/Q08/Q11.
- **Preconditions:** A denial has been observed; a subsequent request fails because connectivity is uncertain.
- **Threat scenario:** A generic offline fallback discards the known denial and exposes private content.
- **Expected invariant:** Connectivity uncertainty does not by itself undo known denial; actual reauthorization is distinct.
- **Genuine policy contradiction:** No; the forbidden fallback violates, rather than follows, selected policy.
- **Only engineering dependency:** Yes, retaining and interpreting access-state evidence.
- **Requires new product policy:** No; UNKNOWN is not permission and is not interchangeable with DENIED.
- **Requires technical proof:** Yes, error/state provenance and response ordering.
- **Can remain deferred:** During H3 only; a dependent availability branch cannot claim readiness without resolution.
- **Required future evidence:** Denial→network failure→reauthorization cases and account/resource isolation.
- **Final classification:** ENGINEERING-DEPENDENCY

### A03 — Observed versus unobserved remote transfer
- **Attack ID:** A03
- **Policy being attacked:** Q01/Q08/Q09.
- **Preconditions:** Ownership changes remotely while one device cannot communicate.
- **Threat scenario:** The policy is misread as promising instantaneous revocation on an uninformed offline device.
- **Expected invariant:** Observed transfer revokes old association; unobserved remote state remains unknown, not locally authorized.
- **Genuine policy contradiction:** No; Q09 explicitly refuses a false remote-observability claim.
- **Only engineering dependency:** No; the observation boundary itself is logically coherent.
- **Requires new product policy:** No for this boundary; guaranteed immediate global offline revocation is not selected.
- **Requires technical proof:** Yes for handling an actual observation, not proof of impossible universal offline detection.
- **Can remain deferred:** Detection/handling mechanics wait for later design; no universal-observability promise may be shipped.
- **Required future evidence:** Separate observed-transfer and disconnected-device cases with truthful availability.
- **Final classification:** POLICY-CONSISTENT

### A04 — A→B→A and retained bytes
- **Attack ID:** A04
- **Policy being attacked:** Q04/Q09/Q15; authoritative epochs.
- **Preconditions:** The same account reacquires a motorcycle whose first-ownership cache remains.
- **Threat scenario:** Same account/bike identifiers make old ownership content appear current again.
- **Expected invariant:** Reacquisition is a new epoch; retained bytes do not restore old authority.
- **Genuine policy contradiction:** No; durable storage permission never promised reusable authority.
- **Only engineering dependency:** Yes, epoch association and admission.
- **Requires new product policy:** No new epoch definition.
- **Requires technical proof:** Yes, authoritative epoch representation, legacy absence and old-response rejection.
- **Can remain deferred:** Now, but not for a branch claiming reacquisition safety.
- **Required future evidence:** A→B→A with equal scores/IDs, retained cache, delayed response and separate histories.
- **Final classification:** ENGINEERING-DEPENDENCY

### A05 — Observed deletion versus stale cache
- **Attack ID:** A05
- **Policy being attacked:** Q01/Q04/Q10/Q15.
- **Preconditions:** A deletion is observed while cached private Health remains.
- **Threat scenario:** “Last known” is used to continue private display after observed deletion.
- **Expected invariant:** Q10 withholding/eviction overrides ordinary stale display.
- **Genuine policy contradiction:** No; Q01 permission is not an exception to Q10.
- **Only engineering dependency:** Yes, invalidation and cleanup.
- **Requires new product policy:** No new legal retention rule.
- **Requires technical proof:** Yes, observed-state handling and late-write behavior.
- **Can remain deferred:** During review only for this selected lifecycle branch.
- **Required future evidence:** Delete while visible/offline, delayed fetch completion and cleanup failure.
- **Final classification:** ENGINEERING-DEPENDENCY

### A06 — Restore semantics
- **Attack ID:** A06
- **Policy being attacked:** Q10/Q12/Q13.
- **Preconditions:** A deleted resource is restored; an old local copy still exists.
- **Threat scenario:** Restored visibility is taken as automatic restoration of its old Health authorization.
- **Expected invariant:** Restore requires fresh admission; old cache cannot resurrect access.
- **Genuine policy contradiction:** No; resource restoration and current Health admission can remain distinct.
- **Only engineering dependency:** Yes, restore/access/state correspondence.
- **Requires new product policy:** No new restore authority or epoch definition inferred.
- **Requires technical proof:** Yes, actual restoration and authorization paths.
- **Can remain deferred:** Now, not before a restore-dependent implementation is accepted.
- **Required future evidence:** Soft delete/purge/restore distinctions, old data and fresh admission outcomes.
- **Final classification:** ENGINEERING-DEPENDENCY

### A07 — Device persistence versus authorization
- **Attack ID:** A07
- **Policy being attacked:** Q04/Q08.
- **Preconditions:** Server-authored information survives application restart.
- **Threat scenario:** Successful storage/hydration is treated as continuing permission.
- **Expected invariant:** Storage permission is not current authorization or canonical authority.
- **Genuine policy contradiction:** No; storing an informational copy and denying current access can coexist.
- **Only engineering dependency:** No; this is a selected semantic separation.
- **Requires new product policy:** No; later storage/lifecycle contract is still required.
- **Requires technical proof:** Yes for actual lifecycle and availability enforcement.
- **Can remain deferred:** Mechanics may wait; permission cannot be inferred in the meantime.
- **Required future evidence:** Cold-start admission, denial and original lineage/time preservation.
- **Final classification:** POLICY-CONSISTENT

### A08 — Device backup/restore and private-data leakage
- **Attack ID:** A08
- **Policy being attacked:** Q04/Q08/Q09/Q10.
- **Preconditions:** Platform backup or device restore preserves private bytes and potentially stale state.
- **Threat scenario:** Restored bytes erase knowledge of denial/epoch change, or a security guarantee is inferred from persistence approval.
- **Expected invariant:** Restored bytes confer no authority; selected lifecycle cannot be certified from unexamined backing-store behavior.
- **Genuine policy contradiction:** No; Q04 explicitly makes no device-security guarantee.
- **Only engineering dependency:** Yes for actual backup exposure and lifecycle behavior under selected scope.
- **Requires new product policy:** Not to determine platform facts. A proposed new backup/export utility or stronger confidentiality promise would need separate scope/policy review.
- **Requires technical proof:** Yes, platform storage, backup/restore and private-data exposure facts.
- **Can remain deferred:** New utility may remain excluded; required storage/privacy facts block the persistent branch.
- **Required future evidence:** Actual backup/restore behavior, restored lineage/access state and approved lifecycle compatibility.
- **Final classification:** ENGINEERING-DEPENDENCY

### A09 — Cache poisoning and forged envelopes
- **Attack ID:** A09
- **Policy being attacked:** Q04/Q07/Q08/Q13/Q14.
- **Preconditions:** Local bytes or metadata are malformed or tampered with.
- **Threat scenario:** A forged origin, epoch, disposition or “acknowledged” marker becomes a persistence/authorization certificate.
- **Expected invariant:** Local assertions cannot self-certify server provenance, canonical equivalence or access.
- **Genuine policy contradiction:** No; policy never promises that arbitrary local bytes are trustworthy.
- **Only engineering dependency:** Yes, threat model and envelope/provenance validation.
- **Requires new product policy:** No cryptographic/security guarantee is selected.
- **Requires technical proof:** Yes; shape validation alone is not authenticity proof.
- **Can remain deferred:** Now; not for a branch claiming trustworthy cached origin/availability.
- **Required future evidence:** Forged, malformed, legacy and mismatched data under actual device/security assumptions.
- **Final classification:** ENGINEERING-DEPENDENCY

### A10 — Stale response after fresh authorization
- **Attack ID:** A10
- **Policy being attacked:** Q07/Q08/Q12/Q15.
- **Preconditions:** Old and freshly authorized requests resolve in reverse order.
- **Threat scenario:** Older success or denial replaces the correct newer state.
- **Expected invariant:** Response ordering cannot manufacture authority or erase legitimate access-state evidence.
- **Genuine policy contradiction:** No; selected state meanings coexist.
- **Only engineering dependency:** Yes, scoped ordering and admission.
- **Requires new product policy:** No request-sequencing algorithm selected.
- **Requires technical proof:** Yes.
- **Can remain deferred:** Review only; affected client acceptance depends on proof.
- **Required future evidence:** Old-success/new-success and old-denial/new-admission schedules for each resource/account.
- **Final classification:** ENGINEERING-DEPENDENCY

### A11 — Old response after ownership epoch change
- **Attack ID:** A11
- **Policy being attacked:** Q09/Q12/Q15.
- **Preconditions:** An old-epoch response arrives after transfer is observed.
- **Threat scenario:** Completion repopulates private old-context cache/UI.
- **Expected invariant:** Late old responses cannot restore old association or authority.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, request/resource/epoch correspondence.
- **Requires new product policy:** No.
- **Requires technical proof:** Yes, including pending storage writes.
- **Can remain deferred:** During review; not for epoch-safe availability claims.
- **Required future evidence:** Transfer barriers around request, response, hydration and queued persistence.
- **Final classification:** ENGINEERING-DEPENDENCY

### A12 — Old response after deletion
- **Attack ID:** A12
- **Policy being attacked:** Q10/Q15.
- **Preconditions:** Deletion is observed before an earlier response/storage write completes.
- **Threat scenario:** A response recreates deleted-resource association or private visibility.
- **Expected invariant:** Old cache cannot resurrect a resource; observed-deletion lifecycle still governs.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, invalidation/continuation correspondence.
- **Requires new product policy:** No.
- **Requires technical proof:** Yes.
- **Can remain deferred:** During review; not for deletion-safe implementation acceptance.
- **Required future evidence:** Delete/late-response/late-write/restore orderings with actual cleanup outcomes.
- **Final classification:** ENGINEERING-DEPENDENCY

### A13 — Reconnect ordering
- **Attack ID:** A13
- **Policy being attacked:** Q05/Q06/Q08/Q12/Q13.
- **Preconditions:** Identity restoration, factual sync and Health refresh can overlap.
- **Threat scenario:** Sync success or a stale session authorizes a current Health claim before actual access/epoch admission.
- **Expected invariant:** Fresh identity/access/epoch before current claims; independent server operation; no Health queue.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes for mechanics, distinct from A14's product trigger choice.
- **Requires new product policy:** No ordering algorithm is selected; the trigger choice is P1/A14.
- **Requires technical proof:** Yes, all actual initiators and accepted-input/operation correspondence.
- **Can remain deferred:** Now, not before dependent coordinator authorization.
- **Required future evidence:** Foreground/network/sync interleavings and resource-specific admission/outcomes.
- **Final classification:** ENGINEERING-DEPENDENCY

### A14 — Reconnect trigger ambiguity
- **Attack ID:** A14
- **Policy being attacked:** Q05/Q06/Q12.
- **Preconditions:** A future coordinator must choose when a new Health calculation starts.
- **Threat scenario:** “May perform” is interpreted as approval of automatic calculation on every reconnect or failed request.
- **Expected invariant:** No trigger silently selects product behavior, creates a Health queue or retries UNKNOWN.
- **Genuine policy contradiction:** No; Q12 expressly leaves the exact trigger unresolved.
- **Only engineering dependency:** No. Choosing permitted initiation/automatic behavior is product scope; realizing it is engineering.
- **Requires new product policy:** Yes, bounded **P1**: the exact allowed calculation trigger before implementing that branch. No answer is selected here.
- **Requires technical proof:** Yes after the trigger choice, especially failure causality and coordinator behavior.
- **Can remain deferred:** Yes for H3 closure; unresolved P1 blocks trigger-dependent H5 authorization, not H2's selected fresh-authorization boundary.
- **Required future evidence:** Explicit bounded owner trigger decision, then reviewed trigger→operation semantics and separately authorized behavior evidence.
- **Final classification:** POLICY-DECISION-REQUIRED

### A15 — No numeric TTL versus truthful stale information
- **Attack ID:** A15
- **Policy being attacked:** Q01/Q07/Q11/Q15.
- **Preconditions:** Cached information is old; no numeric Health TTL is selected.
- **Threat scenario:** No TTL is read as “never stale” or unlimited permission.
- **Expected invariant:** Original T and last-known classification remain truthful independently of a numeric age cutoff.
- **Genuine policy contradiction:** No; truthful age does not require a chosen TTL.
- **Only engineering dependency:** No for logical coherence; UI age representation still needs engineering.
- **Requires new product policy:** No numeric TTL is required by these selected rules.
- **Requires technical proof:** Yes for actual labels, clock handling and access-state precedence.
- **Can remain deferred:** Numeric TTL remains unselected; accurate presentation is still required for the branch.
- **Required future evidence:** Old information with unchanged T and no implied currentness/permission.
- **Final classification:** POLICY-CONSISTENT

### A16 — Information age versus access expiry
- **Attack ID:** A16
- **Policy being attacked:** Q08/Q11; exact T and delivery boundary.
- **Preconditions:** Access expires although a result was recently evaluated, or old information exists under renewed access.
- **Threat scenario:** Fresh age substitutes for permission, or original T is advanced to match renewed access.
- **Expected invariant:** Information time and access validity are independent; known expiry is not connectivity uncertainty.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, real clock/access/release correspondence.
- **Requires new product policy:** No grace, lease, clock margin or local-clock equivalence.
- **Requires technical proof:** Yes, R7 and selected client states.
- **Can remain deferred:** During review; runtime authority cannot be claimed without it.
- **Required future evidence:** Actual expiry/renewal at capture/finalization/ACK/release and separate device age behavior.
- **Final classification:** ENGINEERING-DEPENDENCY

### A17 — Reconnect versus UNKNOWN terminal outcomes
- **Attack ID:** A17
- **Policy being attacked:** Q05/Q06/Q12; UNKNOWN never success.
- **Preconditions:** Connectivity returns after the previous Health operation's terminal outcome was unknown.
- **Threat scenario:** Reconnect treats UNKNOWN as rollback and automatically resubmits.
- **Expected invariant:** UNKNOWN remains unknown; no automatic Health retry, success or inferred rollback.
- **Genuine policy contradiction:** No; reconnect is not an instruction to replay.
- **Only engineering dependency:** Yes, outcome propagation and trigger isolation; P1 remains separate.
- **Requires new product policy:** No permission to recover by retry is inferred.
- **Requires technical proof:** Yes, server/client/background handling of ambiguity.
- **Can remain deferred:** During review; dependent reconnect behavior remains blocked.
- **Required future evidence:** Lost response/ACK with reconnect and every actual automatic initiator.
- **Final classification:** ENGINEERING-DEPENDENCY

### A18 — No Health queue versus user-triggered refresh utility
- **Attack ID:** A18
- **Policy being attacked:** Q05/Q06/Q16.
- **Preconditions:** A user requests Health while connectivity is unavailable, then later initiates an online operation.
- **Threat scenario:** Useful refresh is claimed to require retaining an offline calculation intent or replaying failed work.
- **Expected invariant:** New independently admitted operation can exist without a stored Health queue.
- **Genuine policy contradiction:** No; Q06 permits new operations and Q05 forbids queues, not all later requests.
- **Only engineering dependency:** No for coexistence; actual trigger behavior is P1 and later engineering.
- **Requires new product policy:** No queue exception; no exact refresh interaction selected here.
- **Requires technical proof:** Yes, no latent intent replay and proper new admission.
- **Can remain deferred:** UI/trigger specifics can wait; queue remains unauthorized.
- **Required future evidence:** Offline request and later separate allowed initiation, without queued retry semantics.
- **Final classification:** POLICY-CONSISTENT

### A19 — New server operation versus accidental retry
- **Attack ID:** A19
- **Policy being attacked:** Q05/Q06/Q12/Q13.
- **Preconditions:** A coordinator changes request ID or timestamp after an earlier attempt fails.
- **Threat scenario:** The same failed-operation replay is renamed “new independent operation.”
- **Expected invariant:** Newness requires permitted initiation and fresh independent server admission, not a new label/UUID. No automatic failed-operation replay.
- **Genuine policy contradiction:** No; this is a disguised policy violation.
- **Only engineering dependency:** Yes, operation causality/admission, with P1 controlling allowed triggers.
- **Requires new product policy:** Not to prohibit disguised retries; any permitted new initiation must separately obey P1. No retry exception.
- **Requires technical proof:** Yes; an independently selected exact T is not required to be numerically different if instants coincide, but same-T reuse still needs full equivalence/current access.
- **Can remain deferred:** During H3; must resolve before dependent authorization.
- **Required future evidence:** Trigger provenance, failure→request causality, independent capture/protection and same-/different-T controls.
- **Final classification:** ENGINEERING-DEPENDENCY

### A20 — New operation versus COMMIT UNKNOWN
- **Attack ID:** A20
- **Policy being attacked:** Q06/Q13; acknowledged persistence/history and UNKNOWN.
- **Preconditions:** A write might have committed, but its acknowledgment was lost; a later permitted operation is considered.
- **Threat scenario:** Later success proves the earlier attempt succeeded, or a new operation silently repairs/replays it.
- **Expected invariant:** No claim of original success without its required terminal evidence; later independent operation/history read has its own authority.
- **Genuine policy contradiction:** No; uncertainty about one attempt and authority of another are separate.
- **Only engineering dependency:** Yes, receipt/outcome/history/arbitration semantics.
- **Requires new product policy:** No automatic ambiguity retry or reconciliation feature authorized.
- **Requires technical proof:** Yes, R6 and legitimate independent persisted inspection where available.
- **Can remain deferred:** Now; no terminal-safety claim before proof.
- **Required future evidence:** ACK-loss outcome, separate read/new-operation lineage and immutable snapshots; no fabricated rollback/success.
- **Final classification:** ENGINEERING-DEPENDENCY

### A21 — Offline information versus C0/C*
- **Attack ID:** A21
- **Policy being attacked:** Q06/Q13.
- **Preconditions:** Cached/local information resembles server canonical inputs or output.
- **Threat scenario:** Similarity or equality is used to substitute for fresh capture/protected reconstruction.
- **Expected invariant:** C0/C* and full canonical equivalence are established server-side independently.
- **Genuine policy contradiction:** No; information availability does not require client admission authority.
- **Only engineering dependency:** Yes, full server protection is not yet proven.
- **Requires new product policy:** No cache/score certificate.
- **Requires technical proof:** Yes, R1–R7 plus sufficient source design, not merely selected policy.
- **Can remain deferred:** Review only; dependent current-operation claims remain blocked.
- **Required future evidence:** Transitive sources/readers/writers, native waits/terminal outcomes and actual admitted paths.
- **Final classification:** ENGINEERING-DEPENDENCY

### A22 — Deferred local mapping versus future local calculator
- **Attack ID:** A22
- **Policy being attacked:** Q02/Q03/Q14.
- **Preconditions:** Someone proposes a future local calculator needing local representations.
- **Threat scenario:** Hypothetical future need authorizes present identity disclosure or retroactively makes deferral contradictory.
- **Expected invariant:** No local calculator/class/Option B mapping now; separate future MAX review and later permissions.
- **Genuine policy contradiction:** No; no selected current feature requires that deferred calculator.
- **Only engineering dependency:** No; deliberate feature deferral is selected policy.
- **Requires new product policy:** Only if the future deferred feature is pursued, not for current informational storage.
- **Requires technical proof:** Yes for any future proposal; none is supplied here.
- **Can remain deferred:** Yes, the entire local-calculation branch may remain deferred.
- **Required future evidence:** Separately scoped feasibility/privacy/provenance/determinism/utility review before any later selection.
- **Final classification:** POLICY-CONSISTENT

### A23 — Stale display versus current UI state
- **Attack ID:** A23
- **Policy being attacked:** Q07/Q08/Q15.
- **Preconditions:** Cache hydration or failed refresh leaves a score visible.
- **Threat scenario:** A current-looking screen, “saved” text or stale=false claims new evaluation/persistence/access.
- **Expected invariant:** Origin, original T, availability and actual disposition remain distinct.
- **Genuine policy contradiction:** No; misleading presentation violates selected semantics.
- **Only engineering dependency:** Yes, actual UI/consumer state correspondence.
- **Requires new product policy:** No new successful server disposition.
- **Requires technical proof:** Yes, active consumer and legacy-marker handling.
- **Can remain deferred:** During review; not before selected presentation is accepted.
- **Required future evidence:** Hydration, failed refresh, denied/unknown states and truthful labels on real signed-in surfaces.
- **Final classification:** ENGINEERING-DEPENDENCY

### A24 — Motorcycle/event utility versus Health score authority
- **Attack ID:** A24
- **Policy being attacked:** Q06/Q13/Q16.
- **Preconditions:** Local maintenance/history/mileage/event utility stores pending facts or optimistic state.
- **Threat scenario:** Pending facts are treated as verified evidence or a new canonical Health score.
- **Expected invariant:** Utility remains separate; any authoritative factual command acceptance and later Health calculation are distinct server boundaries.
- **Genuine policy contradiction:** No; legitimate newly accepted facts can inform a later server calculation without promoting a local score.
- **Only engineering dependency:** Yes, real direct/indirect command and provenance separation.
- **Requires new product policy:** No generic last-write-wins, verification promotion or new local class.
- **Requires technical proof:** Yes, including user-confirmed indirect paths.
- **Can remain deferred:** During review; any dependent utility/Health integration remains unqualified.
- **Required future evidence:** Pending versus accepted/corrected/rejected facts, provenance tiers and separate fresh calculation/history.
- **Final classification:** ENGINEERING-DEPENDENCY

### A25 — Generic sync becomes a Health queue
- **Attack ID:** A25
- **Policy being attacked:** Q05/Q12/Q16.
- **Preconditions:** Generic sync can retry factual commands or invoke listeners after replay.
- **Threat scenario:** A generic record/listener implicitly stores/replays a Health calculation intent.
- **Expected invariant:** Renaming the queue or hiding it in generic sync does not authorize Health replay.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, complete actual initiator/command inventory.
- **Requires new product policy:** No queue exception; P1 governs any separately proposed fresh trigger.
- **Requires technical proof:** Yes.
- **Can remain deferred:** During review; no compliant-reconnect claim before evidence.
- **Required future evidence:** All generic/background/migration/replay paths and Health request causality.
- **Final classification:** ENGINEERING-DEPENDENCY

### A26 — Client sequencing versus server authorization
- **Attack ID:** A26
- **Policy being attacked:** Q08/Q12/Q13.
- **Preconditions:** A client marks a request latest or increments an account generation.
- **Threat scenario:** Ordering token is used as proof of current access, epoch or canonical freshness.
- **Expected invariant:** Local sequencing can govern presentation ordering but cannot grant server authority.
- **Genuine policy contradiction:** No; ordering and authorization are separate responsibilities.
- **Only engineering dependency:** Yes, actual admission/metadata correspondence.
- **Requires new product policy:** No new authorization model.
- **Requires technical proof:** Yes.
- **Can remain deferred:** Now; server/client authority claims remain blocked.
- **Required future evidence:** Latest-but-denied, old-epoch-latest and reverse-order cases with real server admission.
- **Final classification:** ENGINEERING-DEPENDENCY

### A27 — History/trend isolation
- **Attack ID:** A27
- **Policy being attacked:** Q07/Q08/Q09/Q10/Q15; immutable history.
- **Preconditions:** Latest result changes resource/account while an earlier history read completes.
- **Threat scenario:** Old private trend data remains visible or inherits latest-result currentness.
- **Expected invariant:** History has separate access, identity, original meaning and guarded presentation.
- **Genuine policy contradiction:** No; immutable history does not mean universally viewable history.
- **Only engineering dependency:** Yes, actual read/ACK and screen-state isolation.
- **Requires new product policy:** No new historical rights or retroactive mutation.
- **Requires technical proof:** Yes, complete history reader and active consumer paths.
- **Can remain deferred:** During review; history safety cannot be claimed.
- **Required future evidence:** Cross-account/resource continuations, deletion/transfer and independently authorized history reads.
- **Final classification:** ENGINEERING-DEPENDENCY

### A28 — LIVE_ONLY versus cached information
- **Attack ID:** A28
- **Policy being attacked:** Q04/Q07/Q15; LIVE_ONLY is not history.
- **Preconditions:** Information originated from a valid LIVE_ONLY result and a later approved storage contract considers retaining it.
- **Threat scenario:** Device persistence changes LIVE_ONLY into STORED or keeps it “current” indefinitely.
- **Expected invariant:** Storage does not change original disposition or create server history/current admission.
- **Genuine policy contradiction:** No; server persistence disposition and device informational storage are separate.
- **Only engineering dependency:** No for this separation; exact permitted cache classes remain part of later contract review.
- **Requires new product policy:** No third successful server disposition or blanket permission to cache every field/class inferred.
- **Requires technical proof:** Yes if that informational class is admitted by the later contract.
- **Can remain deferred:** Exact class handling may wait; no false STORED label is permissible.
- **Required future evidence:** Actual LIVE_ONLY lineage and no fabricated server history on hydration.
- **Final classification:** POLICY-CONSISTENT

### A29 — STORED versus last-known cached data
- **Attack ID:** A29
- **Policy being attacked:** Q01/Q04/Q07/Q15; immutable snapshots and fresh access.
- **Preconditions:** Cached information originated from an acknowledged STORED result.
- **Threat scenario:** Historical persistence is interpreted as permission or an evaluation at today's requested T.
- **Expected invariant:** Original persistence meaning survives; current access/T must be independently established.
- **Genuine policy contradiction:** No; stored history and current result authority are different.
- **Only engineering dependency:** No for meaning; authentic provenance/admission still needs proof.
- **Requires new product policy:** No permanent access right.
- **Requires technical proof:** Yes, lineage, original T and history/current distinction.
- **Can remain deferred:** Mechanics may wait, never the no-relabel rule.
- **Required future evidence:** Old STORED cache under changed T/epoch/denial; no implicit canonical reuse.
- **Final classification:** POLICY-CONSISTENT

### A30 — Premium and AI alter Health truth
- **Attack ID:** A30
- **Policy being attacked:** Q08/Q13/Q16; deterministic truth, AI-read-only, truth not premium.
- **Preconditions:** Tier/entitlement or AI explanations/confirmed event suggestions interact with Health.
- **Threat scenario:** A tier changes the factual score or AI prose becomes verified evidence/authority.
- **Expected invariant:** Core truth is deterministic, not commercially or linguistically manufactured; actual access rules and accepted factual commands are separate.
- **Genuine policy contradiction:** No; no new access entitlement is granted by “truth is not premium.”
- **Only engineering dependency:** Yes, indirect paths and truth/access/provenance separation.
- **Requires new product policy:** No AI authority, premium truth or verification fabrication.
- **Requires technical proof:** Yes, including user-confirmed commands rather than only direct AI writes.
- **Can remain deferred:** During review; no isolation guarantee until evidenced.
- **Required future evidence:** Tier/explanation variation with unchanged admitted facts and separate accepted owner-recorded fact paths.
- **Final classification:** ENGINEERING-DEPENDENCY

### A31 — Canonical identity leakage to the client
- **Attack ID:** A31
- **Policy being attacked:** Q07/Q13/Q14.
- **Preconditions:** UI provenance metadata is needed; an engineer proposes sending full canonical material to simplify comparison.
- **Threat scenario:** Informational labels become a justification for hypothetical local equivalence or private identity disclosure.
- **Expected invariant:** Server C0/C* equivalence stays server authority; Q14's disclosure restriction remains.
- **Genuine policy contradiction:** No; truthful origin/time does not logically require complete canonical material.
- **Only engineering dependency:** Yes, exact permitted projection/contract review.
- **Requires new product policy:** No identity serializer or client equivalence authority selected.
- **Requires technical proof:** Yes, disclosure/consumer/API inspection under later authorization.
- **Can remain deferred:** During review; exact projection must be reviewed before implementation.
- **Required future evidence:** Justified field inventory, absence of unauthorized canonical leakage and independent server comparison.
- **Final classification:** ENGINEERING-DEPENDENCY

### A32 — Local time versus exact server T
- **Attack ID:** A32
- **Policy being attacked:** Q07/Q11/Q13.
- **Preconditions:** Device clock changes, drifts or is maliciously modified.
- **Threat scenario:** cachedAt/device-now replaces evaluation T or establishes access grace.
- **Expected invariant:** Original server T remains original; new current operation establishes its own server-authoritative T.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, faithful time projection and actual server clock/release evidence.
- **Requires new product policy:** No clock margin, local equivalence or changed exact-T policy.
- **Requires technical proof:** Yes, R7 plus device display semantics.
- **Can remain deferred:** Now; no time-authority claim before proof.
- **Required future evidence:** Clock shifts, invalid/missing time, unchanged original T and distinct-/same-T server controls.
- **Final classification:** ENGINEERING-DEPENDENCY

### A33 — Resource epoch representation
- **Attack ID:** A33
- **Policy being attacked:** Q08/Q09/Q12/Q14.
- **Preconditions:** Existing/cache/API representations may not carry sufficient epoch association.
- **Threat scenario:** Account generation, generic motorcycle revision or invented serialized identity stands in for ownership epoch.
- **Expected invariant:** Existing authoritative epoch definition remains; representation cannot create authority or couple generic revision to Health identity.
- **Genuine policy contradiction:** No; a missing representation is not conflicting policy.
- **Only engineering dependency:** Yes, representation/compatibility/source authority.
- **Requires new product policy:** No new epoch definition or identity serializer approved.
- **Requires technical proof:** Yes, sufficiency and legacy/multi-device correspondence.
- **Can remain deferred:** During H3; an affected implementation needs reviewed representation first.
- **Required future evidence:** Actual source/DTO/client association analysis and later epoch-change cases.
- **Final classification:** ENGINEERING-DEPENDENCY

### A34 — Unknown versus denied versus expired
- **Attack ID:** A34
- **Policy being attacked:** Q08/Q11/Q12.
- **Preconditions:** Transport errors, session changes and entitlement responses produce superficially similar failures.
- **Threat scenario:** All failures become “offline,” or local information age manufactures known denial/reauthorization.
- **Expected invariant:** Unknown, denied, unauthenticated, expired and reauthorized remain distinguishable; uncertainty grants no authority.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, actual response/error provenance and state mapping.
- **Requires new product policy:** No lease or arbitrary age→permission mapping.
- **Requires technical proof:** Yes.
- **Can remain deferred:** Review only; availability implementation remains blocked.
- **Required future evidence:** Actual domain/transport/error classes and corresponding private-content handling.
- **Final classification:** ENGINEERING-DEPENDENCY

### A35 — Background execution
- **Attack ID:** A35
- **Policy being attacked:** Q05/Q08/Q12/Q16.
- **Preconditions:** OS scheduling, sync or app effects can run without a visible screen.
- **Threat scenario:** Background work becomes an unapproved retry/calculation initiator or writes obsolete private state.
- **Expected invariant:** Background execution provides no exception to queue, trigger, access or epoch rules.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes for actual scheduler behavior; allowed new triggers depend on P1.
- **Requires new product policy:** Not for enforcing existing restrictions; a proposed automatic calculation trigger depends separately on P1. No background exception is selected.
- **Requires technical proof:** Yes, actual platform execution and initiator inventory.
- **Can remain deferred:** During review; unselected trigger branches remain unimplemented.
- **Required future evidence:** Suspend/resume/background/reconnect/UNKNOWN cases tied to real platform identity.
- **Final classification:** ENGINEERING-DEPENDENCY

### A36 — Process death
- **Attack ID:** A36
- **Policy being attacked:** Q04/Q08/Q09/Q10/Q12.
- **Preconditions:** Process dies during persistence, cleanup, invalidation or a request with unknown outcome.
- **Threat scenario:** Restart restores revoked association, upgrades incomplete provenance or replays ambiguous work.
- **Expected invariant:** Restart does not create authority, certify cleanup or make UNKNOWN success.
- **Genuine policy contradiction:** No; no atomic device-storage guarantee was selected.
- **Only engineering dependency:** Yes, actual durability/lifecycle/state recovery.
- **Requires new product policy:** No retry or storage guarantee invented.
- **Requires technical proof:** Yes.
- **Can remain deferred:** Now, not before persistent lifecycle acceptance.
- **Required future evidence:** Interrupted writes/removals, cold hydration and unknown-operation continuity without replay.
- **Final classification:** ENGINEERING-DEPENDENCY

### A37 — Logout and account switching
- **Attack ID:** A37
- **Policy being attacked:** Q04/Q08/Q09/Q15.
- **Preconditions:** Logout or A→B→A account switching overlaps requests and storage work.
- **Threat scenario:** Account generation is treated as resource epoch, or old private data flashes in another account.
- **Expected invariant:** Principal association and resource ownership are distinct; no local state grants current access.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, actual private-state isolation/cleanup.
- **Requires new product policy:** No new access model; exact lifecycle remains a later contract.
- **Requires technical proof:** Yes, including account reacquisition without assuming ownership reacquisition.
- **Can remain deferred:** During review; privacy claims require later proof.
- **Required future evidence:** Logout/account switches with delayed result/history/cleanup and separately varied ownership epochs.
- **Final classification:** ENGINEERING-DEPENDENCY

### A38 — Multi-device access
- **Attack ID:** A38
- **Policy being attacked:** Q01/Q04/Q08/Q09/Q10/Q12.
- **Preconditions:** Devices disagree about connectivity, denial, transfer/deletion observation and cached age.
- **Threat scenario:** One device's state is treated as universal current knowledge or client conflict resolution becomes authority.
- **Expected invariant:** Each informational view is non-authoritative; server current admission is independent; no remote-observability or generic last-write-wins guarantee.
- **Genuine policy contradiction:** No; policy does not require globally synchronous offline knowledge.
- **Only engineering dependency:** Yes, actual per-device isolation and server admission.
- **Requires new product policy:** No new cross-device sync/availability promise authorized.
- **Requires technical proof:** Yes.
- **Can remain deferred:** During review; multi-device claims remain unqualified.
- **Required future evidence:** Divergent device observations, restore/backup, new epochs and concurrent server operations.
- **Final classification:** ENGINEERING-DEPENDENCY

### A39 — Cross-epoch replay
- **Attack ID:** A39
- **Policy being attacked:** Q05/Q09/Q12/Q13/Q16.
- **Preconditions:** Old ownership has pending generic facts, saved responses or stale request metadata.
- **Threat scenario:** Reacquisition or sync reuses them as current Health authorization/evidence without their real admission path.
- **Expected invariant:** No Health replay queue or cross-epoch authority; factual command acceptance remains separate and authoritative.
- **Genuine policy contradiction:** No.
- **Only engineering dependency:** Yes, full replay/command/resource/epoch boundaries.
- **Requires new product policy:** No generic conflict-resolution rule or old-epoch exception.
- **Requires technical proof:** Yes, direct and indirect writers/readers.
- **Can remain deferred:** Review only for dependent command/Health acceptance.
- **Required future evidence:** Old-epoch commands/results against actual current admission, including A→B→A and separate legitimate facts.
- **Final classification:** ENGINEERING-DEPENDENCY

### A40 — Cleanup failure and late writes
- **Attack ID:** A40
- **Policy being attacked:** Q04/Q08/Q09/Q10.
- **Preconditions:** Observed denial/transfer/deletion overlaps a failing removal and a late storage write.
- **Threat scenario:** Failed cleanup is reported as completed eviction, or later bytes restore forbidden visibility.
- **Expected invariant:** Withholding is not proof of byte eviction; failed eviction stays an unresolved lifecycle failure, never renewed authority.
- **Genuine policy contradiction:** No; storage permission and event-driven eviction can coexist; guaranteed physical erasure under every failure was not selected.
- **Only engineering dependency:** Yes, actual failure semantics and approved lifecycle feasibility.
- **Requires new product policy:** No secure-erasure, backup-erasure or legal-retention promise invented. A stronger future promise needs separate review.
- **Requires technical proof:** Yes, actual cleanup outcomes and late-write isolation.
- **Can remain deferred:** During H3; unresolved failure cannot be called compliant completed eviction or implementation readiness.
- **Required future evidence:** Removal rejection, crash, pending writes, repeated observation and truthful private-availability/cleanup accounting.
- **Final classification:** ENGINEERING-DEPENDENCY

## 3. Answers to the 20 critical questions

| # | Question focus | Classification | Adjudication |
|---|---|---|---|
| 1 | Q01 display without authorization | POLICY-CONSISTENT | Yes at the policy level: original informational content can be displayed without asserting a new server grant. A01; actual consumers remain unqualified. |
| 2 | Q08 UNKNOWN versus DENIED without lease | POLICY-CONSISTENT | Yes: uncertainty is absence of current knowledge, not a temporary grant. Denial and actual reauthorization remain separate; A02/A34 require mechanics. |
| 3 | Observed invalidation without universal observation | POLICY-CONSISTENT | Yes: Q09/Q10 are observation-conditioned and deny remote-detection fiction; A03/A05. |
| 4 | Persistence hidden privacy promise | ENGINEERING-DEPENDENCY | Q04 grants storage within a later lifecycle, not encryption/erasure/backup safety. A08/A40 and actual security facts must constrain acceptance. |
| 5 | No TTL and truthful stale display | POLICY-CONSISTENT | Original T and informational classification suffice for coherence without a selected cutoff or access lease; A15. |
| 6 | Missing reconnect trigger policy | POLICY-DECISION-REQUIRED | P1/A14 remains bounded deferred product policy. Q12's fresh-authorization rule is selected; exact initiation behavior is not. |
| 7 | No queue with new server operation | POLICY-CONSISTENT | A later permitted independent request need not be queued; no failure-induced replay inferred; A18/A19. |
| 8 | New operation distinct from UNKNOWN retry | ENGINEERING-DEPENDENCY | Semantically distinct, but ID/T renaming alone proves nothing. Initiation/admission/outcome correspondence needs proof; A19/A20. |
| 9 | C0/C* without client canonical exposure | POLICY-CONSISTENT | Server-only admission/equivalence does not logically require client canonical material; A21/A31. Not a proven concrete projection. |
| 10 | Q14 deferral with local representation needs | POLICY-CONSISTENT | Informational cache representation is not a local calculator/Option B mapper. A future need re-enters separate review; A22. |
| 11 | Utility separate from Health authority | ENGINEERING-DEPENDENCY | Logical separation exists; pending facts, confirmed AI paths and accepted server commands need actual provenance/authority evidence; A24/A30/A39. |
| 12 | Native facts silently assumed | ENGINEERING-DEPENDENCY | No selection establishes R1–R7. Treating them as true would be an unsupported implementation claim, not owner policy. |
| 13 | Device detects remote changes | POLICY-CONSISTENT | No such selected assumption; unknown remote changes stay unknown; A03/A38. |
| 14 | New schema or identity field forced | ENGINEERING-DEPENDENCY | Adequate association/provenance is required, but necessity of any particular new field/schema is not proven. No serializer/schema choice here; A33. |
| 15 | Frozen calculator change forced | POLICY-CONSISTENT | No rule changes formula/weights/inputs' calculation semantics. Added information/access/lifecycle boundaries are outside frozen calculation; server protection remains engineering work. |
| 16 | History semantics changed | POLICY-CONSISTENT | Original snapshots remain immutable; cache/utility creates no history. Fresh eligible acknowledged server persistence creates new history, not a retrofit; A20/A27–A29. |
| 17 | New API successful disposition required | POLICY-CONSISTENT | No: STORED/LIVE_ONLY remain sufficient successful current server classes. Availability/denial/unknown are not a third successful disposition; exact transport is unresolved. |
| 18 | New epoch definition required | POLICY-CONSISTENT | No: authoritative ownership epochs and A→B→A remain unchanged. Representation and observation are dependencies, not new definitions. |
| 19 | New exact-T policy required | POLICY-CONSISTENT | No: preserve original T; independently establish server T for new operations; same-T full equivalence/current access remains. Device time is not authority. |
| 20 | Authority contract weakened | POLICY-CONSISTENT | No selected rule requires weakening it. Every alleged cache/queue/score/epoch/UNKNOWN shortcut is rejected or blocked by selected rules and outstanding proof. |

## 4. Final adjudication and consequences

**NO POLICY CONTRADICTIONS FOUND.** All 40 requested attacks are addressed: eight POLICY-CONSISTENT, thirty-one ENGINEERING-DEPENDENCY, one POLICY-DECISION-REQUIRED (A14/P1). These are policy-review classifications, not implementation results.

The selected rules remain internally coherent. The companion authority boundary gives a logical non-promotion argument, not an implementation proof. Engineering feasibility remains conditional on sufficient design and legitimate evidence, including R1–R7; no unconditional realizability/safety claim is made.

**Deferred policy:** P1 exact reconnect calculation initiation remains unresolved and blocks its dependent authorization. This identifies a product choice inside Q12's explicitly reserved scope, not a contradiction or reopening of H2. H2's prior classification as an engineering dependency is refined here: choosing behavior is product policy; realizing it is engineering. Q02/Q03/Q14 deliberately defer a separate future local-calculation proposal; they are SELECTED, not unanswered.

**Protected invariants:** frozen deterministic 9.0.0; AI-read-only truth independent of premium; Option B without generic-revision-only identity; exact T and same-T equivalence/current access; authoritative epochs; original immutable history; acknowledged terminal authority; STORED/LIVE_ONLY; UNKNOWN never success; no delivery-time authorization extension.

**Architecture consequences:** maintain informational projection separate from server admission, actual history, disposition, access state, resource association, request ordering and factual-command authority. These are separation obligations, not a new state machine, serializer, schema, protection mechanism, queue, local calculator or permission lease.

H3 closes as this scoped adversarial policy/architecture review only. No H4/H5/H6 work begins. No selected branch is declared implementation-ready. Health remains OPEN; implementation/execution remain NOT AUTHORIZED.
