# Health V9 — final policy adjudication gate

**Read-only policy report.** The corrected candidate remains the accepted **review artifact**, not an approved implementation or blanket approval of its product semantics.

No application/candidate code, historical fixture, test, schema, migration, calculation, Main, workflow or qualification was changed. No compilation, test, SQL or migration was executed. No new implementation patch is prepared. Health and task #8 remain open.

Evidence labels:

- **Established:** a rule already recorded in the relevant closed policy document or a material current-code fact.
- **Recommendation:** an explicit proposed rule, not assumed product approval.
- **Blocked:** the choice or its relationship to an established rule has not been explicitly approved.

## 1. Same-exact-instant / 15-minute identity policy

### Established boundary

Option B is adopted. Identity uses admitted Health inputs and required motorcycle/version/ownership/access boundaries; generic revision does not independently create identity. The approved dimension list includes the existing 15-minute bucket and approved calculation/as-of semantics, not a newly approved full-as-of field: `docs/health-v9-snapshot-identity-policy.md`, §§1,3,5.

The representation adjudication explicitly says **“No new full-asOf identity dimension”**: `docs/health-v9-canonical-representation-adjudication.md`, §5. The later source policy likewise retains actual producer bucket/as-of semantics: `docs/health-v9-source-timestamp-fidelity-adjudication.md`, §13.5.

These facts do **not** adjudicate whether differing exact-time results are intentionally interchangeable. Existing reuse behavior and an old key are evidence of implementation, not sufficient approval of an approximation policy.

The candidate floors the exact request instant to 900,000 ms for identity but uses the exact instant for numerical evaluation:

- `corrected-review/b/artifacts/api-server/src/lib/healthLiveAdmission.ts`, `admitLiveFrame`, exact as-of check and `utcTimeBucket` construction.
- `corrected-review/b/artifacts/api-server/src/lib/healthRuntime.ts`, `healthScope` / `calculateOwnedHealth`.
- `corrected-review/b/artifacts/api-server/src/lib/healthPhaseActions.ts`, `current`, exact persisted `calculated_at` checks before reuse and after winning insertion.

All `corrected-review/` paths in this report are beneath `docs/health-v9-runtime-diff-review/`. They are document copies, not active source.

### Concrete differences between A, B and possible C

**Example 1 — a numerical boundary inside the bucket.**

Take a valid pure Health engine input with one `DOCUMENT_VERIFIED` evidence entry, health 80, no mileage decay, no conflicts/uncertainty, recorded at `2026-04-11T10:07:00.000Z`. Compare:

- T0 = `2026-10-06T10:06:59.999Z`: evidence age floors to 177 days.
- T1 = `2026-10-06T10:07:00.000Z`: evidence age floors to 178 days.
- Both belong to the `10:00:00Z` 15-minute bucket.

The frozen engine uses `max(0.25, 1 - ageDays/730)`, weight 1 for this provenance and single-source corroboration `2/3`. Category confidence is therefore:

- T0: `round((1 - 177/730) × (2/3) × 100)` = **51**.
- T1: `round((1 - 178/730) × (2/3) × 100)` = **50**.

This is a mathematical example from `artifacts/api-server/src/lib/healthEngine.ts:20–26,94–105,126–152`, **not an executed test or a claim that a particular loader fixture currently emits this exact example**. Category coverage rounds to 34 in both cases; insufficient-evidence status does not erase the differing confidence. Exact `calculatedAt` also differs.

- **A:** deliberately reuse the T0 snapshot for T1 because complete canonical bucket identity matches. That approves bounded time approximation, including this difference; return the original T0 timestamp, never relabel it T1.
- **B:** do not reuse T0 as an exact T1 evaluation. A stronger approved freshness/evaluation boundary is needed.
- **C, bucket-start evaluation:** evaluate both at `10:00:00Z`, explicitly treating the bucket start as authoritative. That would change the selected evaluation input/as-of semantics, despite leaving calculator code untouched. It is not an existing approved rule.

**Example 2 — no numerical change.** Requests at `10:01:00Z` and `10:14:00Z` with no intervening age, maintenance or input boundary can produce identical score/confidence/coverage while still having different evaluation timestamps. A reuses the original snapshot; the candidate's exact-instant version of B denies reuse even in this case. Equality of observed scores alone does not prove complete dependency equivalence.

**Example 3 — the bucket boundary.** `10:14:59.999Z` and `10:15:00Z` have different approved buckets even if all numerical outputs match. Neither A nor B permits erasing that identity boundary merely because the result is equal.

### Recommendation and unresolved approval

**Recommend B:** an exact-time calculation must not be represented as a newly evaluated result at another instant when time-dependent outputs can differ.

Preserve Option B, frozen 9.0.0 and old snapshots. Do not silently add exact time to its fingerprint or switch evaluation to bucket start. A separate explicitly approved evaluation/reuse boundary is required before implementation; changing an encoded identity would additionally require an approved format/compatibility decision.

The candidate's “same exact millisecond or fail” rule is a conservative guard, **not evidence that this availability policy was already approved**. Because ordinary new requests almost always have different milliseconds, it can deny otherwise unchanged requests for the rest of the bucket. This consequence needs an explicit product decision. Do not call that denial a database outage.

**Blocked:** neither A's intentional approximation nor the candidate's strict B guard/availability consequence is explicitly approved by accepting a review artifact. A output-equivalence exception or bucket-start C would require its own precise approved dependency/as-of rule; neither is introduced here.

### Required later evidence

Independent expected outputs for the age boundary above; equivalent-output/different-instant control; maintenance date-state boundaries; exact same instant; bucket edge; request coalescing; racing identity winners; old snapshot timestamps; repeated fresh requests within a bucket; unchanged generic revision; complete canonical and separate saved-context guard. No output comparison may redefine canonical equivalence.

## 2. Entitlement expiry / authorization linearization

### Established boundary

Current access is enforced for an active motorcycle belonging to the caller; subscription-only access requires a granting status and `currentPeriodEndsAt > now`:

- `artifacts/api-server/src/lib/garageAccess.ts:46–52`, `plusCurrentlyGranting`.
- Same file, `assertGarageBikeAccessible` / `resolveAccessibleMotorcycle`, current owner/non-deletion/access checks.

The current helper checks access at invocation. It does not establish an approved “transaction begin”, “server commit”, “commit acknowledgement”, or “HTTP delivery” product linearization rule. No legal meaning is inferred from a billing status or database lock.

### Recommended precise contract: C*

**Recommend the same database authorization boundary for persistence and history, with a separate response-release expiry condition.**

1. Y0 capture approval is not authority to persist or reveal Y* output. Revalidate current owner/epoch/access at the protected Y* operation.
2. Authority for a durable calculation snapshot linearizes at the **actual server-side successful COMMIT** of the protected persistence transaction.
3. Authority for the completed protected history read linearizes at the **actual server-side successful COMMIT** of its protected read transaction. Its DTO describes that authorized read, not a claim that the principal owns the motorcycle forever.
4. A DTO may be released only after acknowledged successful COMMIT and a final check that its captured granting entitlement horizon has not expired. At the exact expiry boundary, deny release.
5. A known ownership/revocation change serialized **after** that server commit governs subsequent operations; it does not retroactively undo the completed authorized transaction. This proposed delivery rule does not promise cancellation of all earlier responses or downloaded data.
6. An unacknowledged COMMIT is not a successful response. Record uncertainty, withhold output and do not guess transaction outcome.

C* is a recommendation, **not an established product/legal contract**. It explicitly separates the durable/read linearization event from when the client observes acknowledgement.

### Exact event behavior under C*

- **Expiry during Y0 or detached calculation:** Y* access validation must deny when expired; no Y0 authorization carry-over.
- **Expiry during Y* DB work or immediately before commit:** withhold/persist nothing if the protected precommit validation detects expiry; report 423 only after established rollback. A precommit clock check is not by itself proof that the entitlement remained live at the actual server commit.
- **Expiry between server commit and acknowledgement:** output is withheld at the final expiry gate. A successfully committed snapshot remains committed and immutable; do not report rollback or delete it to make the response look atomic.
- **Entitlement or owner change after server commit:** under C*, affects future operations; no retroactive mutation or promised recall. Whether the product instead requires cancellation before response release is an explicit alternative decision.
- **Transport delivery delayed:** while awaiting database acknowledgement, apply the captured expiry cutoff and delivery deadline; unknown ACK outcome withholds output. After approved response-release completion, this rule does not claim control over network transit or prove validity at client receipt.
- **Renewal after the captured horizon:** do not extend authorization from an unobserved renewal. Deny conservatively; a later separately authorized request can resolve current entitlement afresh.

### Candidate fit and limitation

`healthPhaseActions.ts`, `authorize` / `checkDelivery`, captures the subscription horizon; `healthPhaseExecutor.ts`, PRECOMMIT/COMMIT/post-ACK, gates output and preserves **COMMITTED** metadata for known post-commit expiry.

**Partial fit only.** The candidate does not reread ownership/revocation after server commit. Therefore it cannot be described as implementing B's stronger requirement that *all* authorization facts remain valid through acknowledgement. Row locks end at server commit, not delayed acknowledgement.

The candidate also lacks authoritative evidence that its application-clock precommit check brackets actual server commit against entitlement expiry. C* requires a qualified temporal bound/check or a separately approved conservative expiry margin; none may be invented here.

**Blocked:** the product has not explicitly selected C*, A, or the stronger continuous-until-ack alternative. If the latter is selected, an actual authorization-delivery protocol must be specified; “check the old expiry timestamp again” does not prove continued ownership or revocation status.

### Required later evidence

Expiry before capture, between phases, during read/category work, just before server commit, during delayed ACK and at release; clock uncertainty/drift; commit-before-expiry/ACK-after-expiry; renewal/revocation/transfer on both sides of server commit; no subscription restriction imposed on permanently owned bikes; rollback-unknown versus committed-but-withheld output.

## 3. Session / timestamp policy

### Established source policy and candidate contradiction

`docs/health-v9-source-timestamp-fidelity-adjudication.md`, §§10,11,13,16, selects **path-specific C**:

- Ownership start and direct-service evidence timestamps: the actual finite **decoded application Date milliseconds** from the known existing decoder.
- JSON completion timestamps and evidence copied from them: exact captured JSON source strings.
- Consumed metadata due dates: the closed raw-string/admission policy.
- Derived dates and time bucket: actual producer-defined millisecond outputs.
- Unknown decoder/boundary/additional loss denies canonicalization; no coercion or historical bridge.

Its §10 explicitly rejects querying extra raw precision to redefine the direct scalar identities. The candidate instead overrides OIDs 1184/1114 to raw strings and creates a `health-v9-raw-query-text-1` boundary:

- `healthPhaseExecutor.ts`, `run` parser override.
- `healthLiveAdmission.ts`, ownership/service timestamp cells and raw-query proof.
- `canonicalHealthIdentitySchema.ts`, `validPostgresQueryTimestamp` and source cells.
- `canonicalHealthIdentity.ts`, raw-query boundary checks.

This is a **material policy difference**, not just more accurate logging. Two raw direct timestamps within one decoded millisecond become distinct under the candidate where the established direct scalar policy permits scalar equality. Full canonical equality still independently requires all other fields/order/selection/access boundaries.

**No later explicit policy supersession was established.** Acceptance as the current review artifact does not, by itself, supersede the recorded path-specific policy. This report preserves that policy unless the user explicitly replaces it.

### Recommended session contract

For a future implementation, **recommend transaction-local `TimeZone = UTC` and `DateStyle = ISO, MDY`**, observed and verified at every protected collector phase after setting and before capture. No global setting change.

Reject canonical collection if either actual setting differs, changes during capture, cannot be observed, or the producer/driver configuration is unsupported. Fail closed; do not rewrite a captured value to hide the mismatch.

**This exact session profile is a recommendation requiring approval**, not inferred from the old timestamp policy. Changing session rendering can alter JSON source lexemes and therefore current canonical material; old historical captures must remain untouched.

The candidate pins those local settings but verifies only DateStyle, accepting any `ISO, MDY/DMY/YMD`. It does not independently observe TimeZone. That is not the strict two-setting verification recommended here.

### Exact representation contract

**Under the existing path-specific C policy:**

- Direct ownership/service timestamps admit the actual finite decoded Date scalar; no raw PostgreSQL textual grammar is newly authoritative on those paths. Source precision/order may still affect selection and other captured fields; scalar equality is not original-instant equality.
- JSON source timestamp strings retain the exact admitted producer spelling. Do not run them through Date and replace their identity with ISO milliseconds.
- Metadata due-date strings retain documented admitted date-time spellings/precision, with genuine null/absence distinct. Invalid/unsupported consumed values deny canonicalization rather than being converted or erased.
- Decoded/derived finite Date values use the selected scalar/producer rule; invalid/nonfinite/unknown representations deny proof, not epoch substitution.

**If the user instead explicitly approves the candidate's raw-direct boundary**, its present raw query grammar is precisely:

`YYYY-MM-DD HH:MM:SS[.fraction](+|-)HH[:MM[:SS]]`

with exactly four year digits, year 0001–9999, valid Gregorian date, hour 00–23, minute/second 00–59, optional fraction of 1–6 digits, offset hour 00–23 and offset minute/second 00–59, and a finite application parse. No BC, expanded year, infinity, leap second, named zone, `T` separator or silent repair.

This describes `canonicalHealthIdentitySchema.ts`, `validPostgresQueryTimestamp`; it is **not an approved grammar change**. With the strict proposed UTC session profile, actual raw query offsets would additionally have to represent UTC, not an arbitrary permitted offset. The candidate does not enforce that relationship.

The candidate's JSON source validator separately permits a four-digit or signed six-digit year, `T/t`, `Z/z` or colonized `±HH:MM`, optional arbitrary-length fraction, valid calendar/time components and finite parse. Its consumed due-date path uses the narrower documented four-digit admission boundary. Do not generalize the raw query grammar to JSON or rewrite historical fixtures to fit it.

### Equal parsed instants

- Existing direct decoded scalar policy: equal finite decoded milliseconds can equal **at that scalar**. Other envelope differences remain material.
- Existing JSON/metadata exact-string paths: equal parsed instants do **not** establish equal identity lexemes. Offset/fraction spellings remain distinct when admitted.
- Proposed raw-direct policy: exact raw spelling would likewise be identity material. This change is not approved merely because parsing yields the same Date.

Unsupported producer/decoder/session state denies canonical persistence and reuse; preserve readable historical records subject to access. No Date-to-text relabeling, guessed timezone, loss-repair or inferred legacy equivalence.

### Required later evidence

Known decoder/version per path; same decoded millisecond/different source microseconds; full-precision SQL selection/order; scalar millisecond crossing; JSON same-instant/different-offset/fraction spelling; genuine synthetic sentinel; actual two-setting observations; wrong UTC/DateStyle; named/BC/expanded/nonfinite/leap-second/range cases; unchanged historical fixtures and no cross-boundary coercion.

## 4. Lineage / unresolved source policy

### Established rule

Preserve original history without granting unproved authority. Quarantine dependency-locally: a proven independent unknown sibling need not contaminate known current inputs, but opacity at a consumed dependency cannot be discarded to manufacture independence.

Sources: `docs/health-v9-reset-policy-no-proof-policy-adjudication.md`; `docs/health-v9-calculation-metadata-opaque-shape-adjudication.md`; `docs/health-v9-due-date-admissibility-policy-adjudication.md`, §§10–12; `docs/health-v9-canonical-representation-adjudication.md`, §§4,7.

### Selected rule: reject the unproved canonical claim; quarantine historical uncertainty

1. **Required source/version/chunk lineage cannot be established:** reject affected canonical persistence and reuse. Retain original values and deny a legacy-equivalence bridge. A known absent optional locator is not automatically a broken required dependency.
2. **Completion anchor exists but lineage is partial:** its existence is not completeness proof. Preserve the actual anchor and recorded provenance; deny the claim when an identity-relevant dependency is unproved. Do not replace it with no-anchor, current source, latest completion or UNKNOWN.
3. **JSON anchor is structurally valid but lineage missing:** valid JSON proves structure, not causal authority. Deny if the missing lineage is required. If independent proof establishes that no such source dependency exists for that legitimate evidence class, use that established absence and existing provenance; do not require manufacturer verification for every owner-recorded entry.
4. **Synthetic no-anchor:** admit only when the actual producer and selection/count evidence establish that exact approved no-anchor outcome. The sentinel is a derived outcome, not a record of completed service or proof that all history is absent. An unresolved/opaque real anchor may not be converted into this branch.
5. **Historical row readable but canonically ineligible:** allow only the existing access-controlled stored-result/legacy presentation that is already authorized under product access rules. Label it as that historical result; no fresh canonical reuse, inferred context, replacement source or recalculation from today's inputs.
6. **Independent opaque sibling:** retain/quarantine it while independently proven current canonical inputs may remain eligible. Require dependency-local proof; no blanket discard of a container.

This rule maintains the recorded quarantine/admission policy rather than introducing a new physical Health judgment. It does not turn an eligibility failure into insufficient evidence, verified evidence, or a new score.

### Candidate fit

`healthPhaseExecutor.ts`, `protectedFrameReceipt`, checks selected fact parents and explicit original pointers/history anchors. `healthLiveAdmission.ts`, metadata projection/canonical admission, preserves required states and denies malformed inputs. `healthPhaseActions.ts`, `history`, presents stored historical rows under current access.

**Partial fit.** A locator missing from today's selected facts or a bounded returned history window is not proof that the original lineage is nonexistent or invalid. The candidate denies in that case but does not resolve historical original pointers outside those selections. Do not “fix” this by substituting current applicable facts. A future original-lineage resolver/proof, or explicit ineligibility handling, is required.

Likewise, resolving an ID against an array does not establish every causal/semantic dependency; the complete source/branch/lineage proof must remain separate from JSON validity.

### Required later evidence

Historical inactive source/version with valid original lineage; wrong source parent; nullable/absent optional locators; partial/unresolved required locator; valid JSON with missing required proof; owner-recorded evidence without manufacturer lineage; genuine no-anchor versus hidden/opaque anchor; predecessors outside selection windows; quarantine of independent siblings; inaccessible prior-owner/deleted evidence; stored history without canonical promotion.

## 5. Availability / failure policy

### Established non-negotiable boundaries

Preserve existing domain HTTP mappings and current access/immutability. Do not add automatic retries, failed-attempt snapshot fallback or stale persistence. The policy requires Health to yield rather than make an existing writer a deadlock victim; an eventual Health timeout is not proof of that property. See the standing Health concurrency rules in `.agents/memory/health-snapshot-identity-policy.md` and `.agents/memory/maintenance-fence-contract.md`.

The current candidate endpoint mappings are in `routes/healthIntelligence.ts`, current/history catches and explicit recalculation limiter. The phase outcome model is in `healthPhaseExecutor.ts`, `Outcome`, catch/rollback/COMMIT acknowledgement handling.

### Exact proposed classification

- **Established product/domain rejection:** preserve normal response, e.g. invalid context 400, unavailable saved configuration 409, missing/foreign target 404 without leakage, actual entitlement denial 423, existing explicit quota 429. If the attempt required rollback, preserve domain mapping only when safe terminal outcome is established; unknown transport does not become a fictional ordinary rejection.
- **Controlled lock/arbitration conflict:** bounded Health failure; no output, retry, stale fallback or claim that the backend is down. The existing 503 `HEALTH_UNAVAILABLE` envelope can be retained, with a distinct internal controlled-conflict reason and observed SQLSTATE/outcome. Shared HTTP status does not merge the internal classifications.
- **Canonical policy/admission/instant ineligibility:** eligibility/availability withholding, not physical evidence or proof of an infrastructure outage. Keep the existing controlled failure envelope until a different product response is explicitly approved. No new 409/422 policy is invented here.
- **Provider/database failure:** bounded 503 infrastructure response, with observed operation/SQLSTATE and established terminal state; withhold result.
- **Unknown commit outcome:** 503 response and internal **UNKNOWN**. COMMIT sent without reliable acknowledgement may have committed or not; do not say rollback, retry, delete, recalculate/reuse a fallback or disclose the DTO.
- **Transport failure before an operation was started:** **NOT_STARTED** only when that fact is established. If BEGIN/query/terminal execution is uncertain, retain the appropriate unknown state. Disposal request is not acknowledged rollback.
- **Known committed transaction, response expiry/failure afterward:** retain **COMMITTED**, withhold DTO. Known expiry can preserve 423; transport/provider response failure can be 503. Do not change durable facts to match the HTTP response.
- **Disconnected client after an already established response-release decision:** no automatic resend or new transaction. Record known database outcome independently of receipt by the client; lack of client receipt alone does not make an acknowledged DB commit UNKNOWN.

SQLSTATE 55P03/40P01/40001/57014 is an observed failure code, not a terminal outcome. 25P02 is observed aborted-transaction state, not rollback acknowledgement. If rollback delivery is uncertain, internal outcome remains UNKNOWN even when the initiating failure was a controlled conflict.

### Candidate fit and approval boundary

The candidate distinguishes SQLSTATE, operations and terminal states, preserves established domain errors, and withholds uncertain output. HTTP 503 is presently generic; distinct internal eligibility/controlled-conflict/provider classifications and their operational presentation still need an explicitly approved mapping. No new quota/retry policy is part of this adjudication.

There is no inference of legal or billing consequences from these HTTP outcomes. The exact transport/provider bounds and no-writer-victim property require native evidence.

### Required later evidence

Normal domain rejection with acknowledged rollback; same rejection with lost rollback ACK; controlled lock conflict versus outage; initiating SQLSTATE versus terminal outcome; COMMIT happened/ACK lost and COMMIT never happened; response withheld after known commit; delivery loss after established commit; no automatic retry/fallback/quota drift; real competing writer remains unaffected.

## 6. Final decision table

| Contract | Final rule | Existing approved policy affected? | Runtime evidence required |
|---|---|---|---|
| Same instant / 15-minute bucket | **BLOCKED. Recommend B:** no pretending an older exact-time evaluation is a fresh one. Do not change Option B or full-as-of membership. Strict exact-instant denial/availability, or any alternative, needs explicit approval. | Bucket, frozen calculation and no new full-asOf field remain established. A approximation or a stronger reuse/identity boundary is not silently adopted. | Independent intra-bucket age/maintenance boundaries; same/different instant; concurrent winner; repeated-request availability; compatibility. |
| Authorization / expiry | **BLOCKED. Recommend C*:** actual protected server commit linearization, acknowledgement before DTO release, additional known-expiry cutoff at release; later changes govern later operations. | Current ownership/access enforcement preserved. No approved begin/commit/ACK/delivery product point was established. Continuous-until-ACK is a different unapproved protocol. | Server commit vs ACK vs expiry/clock bound; ownership/revocation/renewal races; committed-but-withheld vs unknown. |
| Session / timestamps | **BLOCKED for candidate/session profile. Maintain existing path-specific C.** Recommend strict observed UTC + ISO, MDY. Raw-direct identity requires explicit supersession; none assumed. | Candidate raw ownership/service identity conflicts with the recorded decoded-scalar rule. Raw JSON/metadata lexical identity stays established; fixtures/history untouched. | Both actual settings, trusted decoder/source roles, microseconds/scalars/lexemes/order/ranges, no coercion or history bridge. |
| Lineage / unresolved source | **Established rule retained:** reject unproved required canonical claims; dependency-local quarantine; legitimate proven absence/no-anchor distinct; allow only already-authorized stored historical presentation. | No blanket UNKNOWN, current-source substitution or manufacturer authority added. Original lineage/absence distinctions and closed admission rules preserved. | Original inactive/out-of-window pointers, partial required vs optional absent, genuine sentinel, opaque consumed dependency, access/legacy controls. |
| Availability / failure | **Core denials/outcomes retained; detailed classification recommended, not newly approved.** Preserve normal domains, bounded conflicts, infrastructure 503 and truthful UNKNOWN/COMMITTED. No retries/fallback. | Existing 400/409/404/423/429 retained. New category-to-response policy must not be inferred from a shared 503 status. | Exact domain/SQLSTATE/terminal/transport cases; native no-writer-victim evidence; no retries or fallback. |

**Approval needed:** intra-bucket semantics/availability; authorization/read/response point; exact session profile and whether to supersede path-specific C; detailed operational failure classification. Tests cannot approve those product rules.

## 7. Implementation impact — identification only

No candidate edit or new patch accompanies this report.

1. **Time recommendation B**
   - Affected candidate: `lib/healthPhaseActions.ts`, `current` persisted/winner instant checks; `lib/healthRuntime.ts`, exact scope/evaluation; `lib/healthLiveAdmission.ts`, bucket/current guard; `routes/healthIntelligence.ts`, in-flight reuse and failure presentation.
   - Already present: strict same-millisecond guard and controlled denial.
   - Potential diff change after approval: if strict denial is approved, semantic code may remain but HTTP/availability/test contract must align. Any different reuse/evaluation boundary requires an explicitly approved design; changing encoded identity also affects canonical schema/encoder/schema/migrations/compatibility. No such change is chosen or prepared here.

2. **Authorization recommendation C***
   - Affected: `lib/healthPhaseActions.ts`, `authorize` / `checkDelivery` / `history` / `current`; `lib/healthPhaseExecutor.ts`, precommit/ACK/outcome logic; route domain catches.
   - Already present: protected current access and expiry checks before/after ACK.
   - Required later change: qualify or implement the approved actual-commit temporal guarantee, clock uncertainty handling and approved release point. If stronger continuous-until-ACK status/ownership is chosen instead, the current candidate is insufficient; specification of that authority protocol precedes a diff.

3. **Existing timestamp C plus recommended session profile**
   - Affected: `lib/healthPhaseExecutor.ts`, parser/settings/collector receipt; `lib/healthPhaseActions.ts`, `collect`; `lib/healthLiveAdmission.ts`, source cells/proof; `lib/canonicalHealthIdentitySchema.ts`; `lib/canonicalHealthIdentity.ts`; source-sensitive tests.
   - Already present: local UTC/ISO settings and producer-specific cells, but raw-direct A/B identity instead of established decoded scalars.
   - Required later change if existing C remains authoritative: align ownership/direct-service capture with the approved decoded scalar boundary; retain exact JSON/metadata source strings and actual selection/order proof. Verify both exact settings rather than accepting any ISO ordering. If raw-direct is explicitly approved instead, specify supersession/format compatibility/ranges first. Do not rewrite fixture/history values to mask the policy conflict.

4. **Lineage rule**
   - Affected: `lib/healthPhaseExecutor.ts`, `protectedFrameReceipt`; `lib/healthLiveAdmission.ts`, metadata admission; `routes/maintenance.ts`, provenance collection; `lib/healthPhaseActions.ts`, stored history/access.
   - Already present: strict parent/pointer checks and historical presentation.
   - Required later change where necessary: original dependency-local lineage proof rather than treating the selected current-fact or bounded-history array as the complete historical universe. Preserve ineligibility if original proof cannot be obtained; no source repair/UNKNOWN/authority promotion.

5. **Failure classification**
   - Affected: `lib/healthPhaseExecutor.ts`, error/outcome metadata; `lib/healthPhaseActions.ts`, named admission/instant/arbitration reasons; `routes/healthIntelligence.ts`; `middlewares/healthIngress.ts` for consistent failure presentation.
   - Already present: bounded waits, existing domain mappings, acknowledged outcomes/UNKNOWN and generic 503.
   - Required later change after approval: distinct operational classifications and any approved response detail, without retries/new quotas/fallback. Existing domain classes must remain intact. No provider guarantee is asserted from wrapper timeouts.

`healthEngine.ts`, historical rows/fixtures and approved old fingerprints are not modification targets for these policy recommendations. Any approved capture/identity compatibility change must be separately reviewed; this report does not authorize it.

## 8. Final status

The corrected artifact remains accepted for review. The present gate cannot supply a truthful all-contracts-approved result: intra-bucket semantics, authorization timing, exact session profile/source-boundary supersession and detailed failure classification still require explicit approval. A real conflict with the recorded timestamp policy must be resolved, not hidden by the artifact's acceptance.

No implementation, compile/test/SQL/migration/qualification authorization follows from this report. Health and task #8 are not complete.

**POLICY BLOCKED / NOT ADJUDICATED**