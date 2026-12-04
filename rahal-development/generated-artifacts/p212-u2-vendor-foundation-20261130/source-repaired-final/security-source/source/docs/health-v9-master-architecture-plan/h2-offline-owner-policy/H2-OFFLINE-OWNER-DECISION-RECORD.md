# H2 — Offline Health owner decision record

## Authority and interpretation

The owner selected Q01–Q16. This record is policy, not implementation approval, a feasibility finding or runtime evidence.

Sources:
- **B1:** `attached_assets/Pasted-You-are-working-on-RAHAL-Health-V9-TASK-H2-OFFLINE-HEAL_1791291590941.txt`. Lines 1–67 establish scope/core rules; lines 68–235 contain Q01–Q12; lines 237–239 begin Q13.
- **B2:** The owner's direct continuation in response to “Can you provide the rest of the H2 brief after ‘Q13 — SELECTED: A’?” supplies Q13–Q16, five deliverables, strict accounting and closeout. Its Q13 restatement is recorded once below.
- The earlier `../OFFLINE-HEALTH-OWNER-DECISION-PACKAGE.md` is the historical options package, not this decision record. Its statements that selections were unresolved describe that earlier stage and are not current H2 status. No earlier document is edited.

Selected-policy text below preserves the owner's wording. Explicit exclusions restate only that text or the unchanged core rules; they do not create additional policy. Downstream dependencies are documentary mappings to the **proposed** H packages in `../HEALTH-GATE-DEPENDENCY-MAP.md`, not permission to start them. Every question has **STATUS = SELECTED**, including selections that defer local calculation. A selected deferment is not an unanswered policy question and not approval of the deferred feature.

## Unchanged core rules — owner-established

1. Health is deterministic.
2. AI explains. AI does not create Health authority.
3. Cached/local information never becomes authority merely because it exists locally.
4. Truth is not premium.
5. Option B remains the approved Health identity model.
6. Generic motorcycle revision alone is not Health identity.
7. Exact server-authoritative evaluation instant T remains mandatory for server Health.
8. Different evaluation instants require independent calculation.
9. Same-T reuse requires full canonical equivalence and current authorization.
10. STORED and LIVE_ONLY remain the only approved successful current server dispositions.
11. LIVE_ONLY is not history.
12. Historical snapshots remain immutable.
13. Acknowledged server COMMIT is required before claiming persisted authority.
14. UNKNOWN is never success.
15. Client delivery time does not extend authorization.
16. Ownership epochs remain authoritative.
17. A→B→A is a new authority epoch.
18. Offline data must never silently become current server authority.

Frozen Health 9.0.0 semantics remain protected by the authoritative master base. This review changes neither calculation semantics nor source.

## Q01
- **ID:** Q01
- **Question:** What may Health show without internet?
- **Selected option:** A
- **Selected policy:**

  Health may show approved last-known informational Health data while offline.

  Requirements:
  - It must be clearly labelled as last-known/offline/informational according to the later UI contract.
  - The original evaluation time and provenance must remain intact.
  - It must never be relabelled as newly evaluated.
  - Known denial or known loss of access is different from connectivity uncertainty.
  - Offline presentation does not create authorization.
  - Old ownership epoch content must never appear as current ownership.

- **Explicit exclusions:** No newly evaluated label, offline-created authorization or old-epoch content presented as current ownership.
- **Downstream dependencies:** Q07/Q08/Q09/Q10/Q11/Q15/Q16; later H3 adjudication and H15/H16 availability, labels and lifecycle.
- **Status:** STATUS = SELECTED

## Q02
- **ID:** Q02
- **Question:** Is local Health calculation allowed?
- **Selected option:** C
- **Selected policy:**

  Do not authorize local Health calculation now.

  Local calculation is deferred pending a separate MAX feasibility, privacy, provenance, determinism, and utility review.

  Do not implement a local calculator.
  Do not infer permission from local-first architecture.
  Do not infer prohibition as a permanent product rule.

- **Explicit exclusions:** No local calculator now; neither local-first permission nor a permanent prohibition is inferred.
- **Downstream dependencies:** Q03/Q14 defer together; any future proposal needs the separate MAX review. H3 may assess the selected boundary, not authorize or implement that proposal.
- **Status:** STATUS = SELECTED

## Q03
- **ID:** Q03
- **Question:** If local calculation is permitted, is local output informational or canonical?
- **Selected option:** C
- **Selected policy:**

  Defer this decision together with Q02.

  No local calculated Health result class is currently authorized.
  No local result may be treated as canonical.
  No local score may become server history.

- **Explicit exclusions:** No currently authorized local calculated result class, local canonical result or local score entering server history.
- **Downstream dependencies:** Q02/Q06/Q14; separate future review before any local result-class design or implementation.
- **Status:** STATUS = SELECTED

## Q04
- **ID:** Q04
- **Question:** May offline Health outputs be persisted on the device?
- **Selected option:** A
- **Selected policy:**

  Approved informational/server-authored offline Health data may be persisted on-device within the later approved storage/lifecycle contract.

  Requirements:
  - Persistence is storage permission, not authorization.
  - Original lineage, time, version and classification must be preserved.
  - Device persistence must not create canonical Health authority.
  - Device storage security properties must not be invented now.
  - Retention and cleanup details must follow the selected policy and later technical review.

- **Explicit exclusions:** No storage-created authorization/canonical authority or invented device security properties.
- **Downstream dependencies:** Q01/Q07/Q08/Q09/Q10/Q11/Q15; later storage/lifecycle review, H15 implementation approval and H16 device evidence.
- **Status:** STATUS = SELECTED

## Q05
- **ID:** Q05
- **Question:** May offline Health outputs or calculation intents be queued?
- **Selected option:** C
- **Selected policy:**

  No Health-specific queue is authorized for this closure scope.

  Do not create:
  - Health outbox
  - automatic Health retry queue
  - offline calculation queue
  - failed-operation replay mechanism

  A generic sync mechanism must not be treated as a Health queue.

- **Explicit exclusions:** All four listed mechanisms and generic sync reclassified as a Health queue.
- **Downstream dependencies:** Q06/Q12/Q16; later H3 boundary review and H15/H16 reconnect/non-retry checks, without a Health queue.
- **Status:** STATUS = SELECTED

## Q06
- **ID:** Q06
- **Question:** May offline results ever become server snapshots?
- **Selected option:** A
- **Selected policy:**

  An offline result itself is never directly promoted into server Health history.

  When connectivity returns, the system may perform a new independent server-authoritative Health calculation using fresh server admission, authorization, exact T, canonical inputs and the approved C0/C* protection model.

  Requirements:
  - This is a new server operation.
  - It is not a relabelled local score.
  - It is not resumption of an UNKNOWN write.
  - A local score cannot certify canonical equivalence.
  - Only acknowledged eligible server persistence can create history.

- **Explicit exclusions:** Direct offline-result promotion, relabelled scores, UNKNOWN-write resumption and local-score certification.
- **Downstream dependencies:** Q05/Q12/Q13; later H3/H4 protection adjudication and separately authorized H6/H9/H12 server implementation/qualification.
- **Status:** STATUS = SELECTED

## Q07
- **ID:** Q07
- **Question:** How must offline content be labelled?
- **Selected option:** A
- **Selected policy:**

  Offline content must expose explicit result-origin/disposition and original evaluation-time semantics.

  The UI must distinguish:
  - server-authored stored information
  - offline/last-known availability
  - current server result
  - LIVE_ONLY current result
  - unknown/denied/unavailable states where applicable

  Do not use vague cosmetic labels that imply current authority.
  Do not treat "saved", cache presence, or stale=false as a persistence certificate.

- **Explicit exclusions:** Misleading cosmetic current-authority labels and “saved”/cache/stale=false as storage certification.
- **Downstream dependencies:** Q01/Q04/Q08/Q11/Q15; later API compatibility/UI state review, H15 implementation approval and H16 presentation evidence.
- **Status:** STATUS = SELECTED

## Q08
- **ID:** Q08
- **Question:** What happens when authorization is uncertain?
- **Selected option:** A
- **Selected policy:**

  Known denial must withhold current/private Health content.

  Connectivity uncertainty may allow only owner-approved informational content.

  Requirements:
  - Distinguish unknown from denied, unauthenticated, expired and reauthorized.
  - Never convert cache presence into current authorization.
  - Never introduce a permission lease.
  - Never treat session persistence or account generation as proof of current ownership/entitlement.

- **Explicit exclusions:** Private/current content on known denial, cache-created authorization, permission leases and session/generation as ownership or entitlement proof.
- **Downstream dependencies:** Q01/Q07/Q09/Q10/Q11/Q12/Q15; later H3 authority review and H15/H16 denial/unknown/account-resource handling.
- **Status:** STATUS = SELECTED

## Q09
- **ID:** Q09
- **Question:** How does transfer invalidate local Health?
- **Selected option:** A
- **Selected policy:**

  When transfer is observed, local Health availability/association for the old ownership context is revoked and private Health is evicted according to the approved lifecycle.

  Requirements:
  - A→B→A receives a new ownership epoch.
  - Old epoch data cannot represent current Health.
  - Late old responses cannot restore old authority.
  - Offline inability to observe remote transfer is not falsely solved by local mechanisms.

- **Explicit exclusions:** Old-epoch current Health, late-response restoration of old authority and invented offline remote-transfer detection.
- **Downstream dependencies:** Q01/Q04/Q08/Q12/Q15; later epoch/invalidation/ordering design, H15 approval and H16 observed-transfer/reacquisition evidence.
- **Status:** STATUS = SELECTED

## Q10
- **ID:** Q10
- **Question:** How does deletion invalidate local Health?
- **Selected option:** A
- **Selected policy:**

  When deletion is observed, private Health resource bytes are withheld/evicted according to the approved lifecycle.

  Requirements:
  - Deletion never grants access.
  - Restore requires fresh admission.
  - Old cache state cannot resurrect the resource.
  - Soft delete, permanent purge, restore and network uncertainty remain distinct technical states.

- **Explicit exclusions:** Deletion-created access, restoration without fresh admission and cache resurrection.
- **Downstream dependencies:** Q01/Q04/Q08/Q12/Q15; later deletion/cleanup state design, H15 approval and H16 delete/restore evidence.
- **Status:** STATUS = SELECTED

## Q11
- **ID:** Q11
- **Question:** How does expiry behave offline?
- **Selected option:** A
- **Selected policy:**

  Separate information age from authorization.

  Do NOT introduce a numeric Health TTL at this stage.

  Do NOT invent:
  - entitlement grace periods
  - permission leases
  - legal retention periods
  - local clock equivalence guarantees

  Known authorization failure remains authoritative.
  Unknown authorization remains unknown.
  Original Health evaluation T does not change because local time advances.

- **Explicit exclusions:** Numeric Health TTL now and all four invented guarantees/periods listed above; no changed original T from device time.
- **Downstream dependencies:** Q01/Q07/Q08/Q12/Q15; later truthful age/access UI and server clock/release evidence, without a lease or TTL decision.
- **Status:** STATUS = SELECTED

## Q12
- **ID:** Q12
- **Question:** How does reconnect reauthorize?
- **Selected option:** C
- **Selected policy:**

  Reconnect must preserve the fresh-authorization boundary before any current-authority claim.

  The exact automatic calculation trigger remains constrained by the selected policy.

  Requirements:
  - re-establish identity/access/epoch first
  - do not treat generic sync replay as Health authorization
  - do not automatically retry UNKNOWN Health writes
  - do not silently promote local results
  - fresh server Health, when performed, is a new authoritative operation

- **Explicit exclusions:** Generic replay as authorization, automatic UNKNOWN-write retry and silent local-result promotion.
- **Downstream dependencies:** Q05/Q06/Q08/Q09/Q10/Q11/Q13; later trigger/coordinator adjudication and H15/H16 separately authorized work.
- **Status:** STATUS = SELECTED

## Q13
- **ID:** Q13
- **Question:** How does C0/C* interact with offline work?
- **Selected option:** A
- **Selected policy:**

  Offline informational state remains outside canonical Health admission.

  Any new current server Health operation must independently establish:
  - fresh authorization
  - exact server-authoritative T
  - C0
  - protected C*
  - canonical equivalence
  - complete finalization
  - acknowledged terminal outcome

  Offline data does not substitute for C0 or C*.

- **Explicit exclusions:** Offline state as canonical admission and offline data replacing C0/C*.
- **Downstream dependencies:** Q06/Q12/Q14; later H3/H4 protection review, H5 authorization and H9–H12 actual-path/terminal evidence. R1–R7 remain unresolved.
- **Status:** STATUS = SELECTED

## Q14
- **ID:** Q14
- **Question:** How does Option B interact with local calculation?
- **Selected option:** C
- **Selected policy:**

  No local calculation / Option B mapping is authorized now.

  Do not expose canonical Health identity material to the client merely to enable hypothetical local equivalence.

  Any future local-calculation proposal requires a separate MAX feasibility/design review.

- **Explicit exclusions:** Current local calculation/Option B mapping authorization and canonical identity exposure merely for hypothetical equivalence.
- **Downstream dependencies:** Q02/Q03/Q06/Q13; separate future MAX review. No serializer, identity disclosure or local mapping implementation is authorized.
- **Status:** STATUS = SELECTED

## Q15
- **ID:** Q15
- **Question:** How may stale results be displayed?
- **Selected option:** A
- **Selected policy:**

  Owner-approved last-known data may remain visible with truthful original time and state information.

  Requirements:
  - Never represent it as newly calculated.
  - Never represent it as current server authority.
  - Known denied/different-epoch state overrides ordinary stale presentation.
  - Trends/history require their own guarded state and must not inherit false currentness.

- **Explicit exclusions:** Newly calculated/current-authority stale labels, stale presentation overriding denial/epoch mismatch and false currentness inherited by history/trends.
- **Downstream dependencies:** Q01/Q07/Q08/Q09/Q10/Q11/Q16; later H15/H16 per-resource presentation and separate history-state handling.
- **Status:** STATUS = SELECTED

## Q16
- **ID:** Q16
- **Question:** How can Health remain useful offline without current-authority claims?
- **Selected option:** A
- **Selected policy:**

  Health should remain useful through clearly labelled last-known informational Health data and approved local motorcycle/event utility without creating a locally canonical Health score.

  Requirements:
  - no local canonical score
  - no Health-specific calculation queue
  - no score promotion
  - no fabricated verification
  - no cross-epoch authority
  - no bypass of server authorization
  - no generic last-write-wins conflict policy

- **Explicit exclusions:** All seven listed mechanisms/claims. Approved motorcycle/event utility is not a new Health calculated-result class.
- **Downstream dependencies:** Q01/Q02/Q03/Q05/Q06/Q07/Q08/Q09/Q10/Q12/Q15; later H3 utility/authority adjudication and separately authorized client/device work.
- **Status:** STATUS = SELECTED

## Selection ledger

| ID | Selected option | Status |
|---|---|---|
| Q01 | A | SELECTED |
| Q02 | C | SELECTED |
| Q03 | C | SELECTED |
| Q04 | A | SELECTED |
| Q05 | C | SELECTED |
| Q06 | A | SELECTED |
| Q07 | A | SELECTED |
| Q08 | A | SELECTED |
| Q09 | A | SELECTED |
| Q10 | A | SELECTED |
| Q11 | A | SELECTED |
| Q12 | C | SELECTED |
| Q13 | A | SELECTED |
| Q14 | C | SELECTED |
| Q15 | A | SELECTED |
| Q16 | A | SELECTED |

Policy selections do not resolve Phase 4C R1–R7 or prove SQL locking, provider behavior, device security, COMMIT ACK semantics or native correctness. H3 is the next task, not an audit executed in this record.
