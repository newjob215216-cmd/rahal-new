# Regional Context Lifecycle + Authority Policy

## 1. Purpose

Resolve only operating-context lifecycle and authority so its positive and negative verification outcomes no longer require guessed policy. These are **design decisions, not implemented behavior**.

Sources: `docs/regional-context-separation-contract.md` (C), especially §§6, 17–19, 23; `docs/regional-context-verification-specification.md` (V), especially CTX01–04, AUTH01–03, OWN01–03 and RACE01–02. Repository baseline `a7f2b9f48875a00e1392c4b753737bc15ce8f30c` was clean. Repository code is not a source of new policy.

## 2. Scope

This gate decides creation, updates, correction, dispute, freshness, time attribution, epoch binding, projection, concurrency, idempotency, replay and visibility for operating-country/market assertions only. Country and market remain independent optional values, never inferred from one another.

Decisions deliberately grant no delegated operator, reviewer, administrator or provider authority. A role's name, external approval or possession of evidence is insufficient to create a permission. This gives the verification specification a definite denial outcome, not an unresolved “trusted reviewer” exception.

Only this document is added. Neither source document is edited. Retention duration and every other excluded policy remain undecided.

## 3. Context Assertion Definition

An accepted owner assertion means: **“The authenticated current owner claims this motorcycle is currently operating in the stated country/market.”** It is immediately usable as a current **claim**, not verified physical presence.

The assertion has an existing motorcycle subject, actor and ownership epoch; separate context revision; exact claimed country/market or explicit unknown; genuinely captured observation/effective time if supplied; server acceptance time; source attribution; and command identity. These are semantic requirements, not database columns or an API.

Acceptance requires an explicit present-tense attestation. Earlier effective time alone is not a current assertion. Country/market selection grants no permission, fitment, registration or legal/commercial eligibility.

The owner may attach supporting material they are authorized to submit. Such attachment records a reference and claimed origin only; this gate creates no upload/storage mechanism or source-verification process.

## 4. Context Lifecycle States

States are conceptual classifications, not enum/schema definitions:

| State | Exact meaning |
|---|---|
| ABSENT | No accepted assertion for this ownership epoch; not an assertion of unknown location |
| UNKNOWN | Owner explicitly states that current context is not known; one or both dimensions may be unknown |
| CLAIMED | Accepted present-tense owner assertion, eligible for current projection |
| SUPPORTED | Independently supported within an explicitly authorized verification scope; **not reachable under this gate**, because no such authority is granted |
| STALE | The owner explicitly withdraws currentness without declaring the past claim false; retained as historical, not an eligible current value |
| DISPUTED | The owner explicitly challenges the assertion's accuracy; original content preserved, no eligible current value from it |
| SUPERSEDED | A subsequent accepted assertion/correction/reconfirmation replaces a named previous assertion |

These are not one destructive state field. Immutable assertions and later attributed lifecycle decisions determine a projection. A superseded assertion retains its earlier dispute/freshness history. An old record never becomes ABSENT by relabeling it.

## 5. Creation Authority

Permission matrix applies only to this context domain. “Current owner” always means authenticated, currently authorized by existing server ownership/access authority at acceptance.

| Actor | Create | Update | Correct | Dispute | View |
|---|---|---|---|---|---|
| Current owner | Own current-epoch claim | Own current-epoch projection | Own current-epoch assertion | Own current-epoch assertion | Own current-epoch context and history |
| Former owner | No | No | No | No | No access granted by this policy, including former-epoch context after transfer |
| Delegated/“approved” operator | No | No | No | No | No |
| “Approved” reviewer | No | No | No | No | No |
| Administrator/support | No | No | No | No | No |
| Workshop/buyer/public viewer | No | No | No | No | No |
| External provider | No | No | No | No | No |
| Unauthenticated client | No | No | No | No | No |

Being the current owner grants assertion rights, not verification authority. Existing lock/trash/deletion/access restrictions are not bypassed. No new historical-access right is inferred from authorship. Any already-established separate access obligation is outside this policy and cannot expose another epoch through this context interface.

## 6. Update Authority

Only the current authorized owner may submit a new current assertion against the expected context revision and epoch. A change of use, such as Turkey→Saudi, is a new assertion explicitly replacing the current assertion; it does not allege that the Turkey assertion was false.

An accepted update appends one assertion and its supersession relation, advances the context revision once, and updates only the separate context projection. It preserves motorcycle/configuration identity and canonical domain revisions.

Omitted dimension means “no new claim for that dimension” only if the command explicitly retains the prior named assertion's value; otherwise the assertion must explicitly provide a value or UNKNOWN. Silent copying from locale, GPS, catalog or a different epoch is forbidden. This semantic completeness requirement avoids implicit partial-update interpretation; it does not define wire syntax.

## 7. Correction Authority

A correction states that specified content of a named prior assertion was wrong. It appends corrected content, a supersedes reference and an owner-supplied reason. It never edits the original actor, time, country, meaning or evidence.

Only its author while still the current authorized owner in the same epoch may correct it. Correcting a historical assertion is a historical annotation and does not promote it to current context. Correcting the current assertion can replace current context only with an explicit present-tense attestation or explicit UNKNOWN.

A new assertion describes a new current situation; a correction addresses an error; a dispute challenges accuracy without supplying an accepted replacement. Verification must distinguish these three actions.

## 8. Dispute Authority

Only the current authorized owner may mark their own same-epoch assertion disputed. A reason is required; supporting evidence is optional because withdrawing one's own claim does not require proving a replacement.

Disputing the current assertion immediately removes its country/market value from eligible current context. Projection reports DISPUTED and references the contested history; it does not fall back to an older assertion. Disputing an already superseded record does not invalidate an unrelated current assertion.

Resolution is **owner clarification**, not adjudication of physical truth. The owner appends a new present-tense assertion or explicit UNKNOWN referencing the dispute, with a resolution explanation. No external evidence is required to create this new claim; it remains at owner-claim trust. The original dispute and assertion remain immutable.

No reviewer, admin or provider can open or resolve a formal dispute, override disagreement or promote a claim to verified. Their conflicting material may be attached by the owner as attributed material, but cannot itself determine projection. Neither volume of evidence nor majority agreement creates authority.

## 9. Staleness Policy

**Decision: no automatic age-based expiry; freshness metadata plus explicit owner withdrawal of currentness.**

Elapsed time alone never silently converts a claim into STALE. Show the last explicit owner confirmation time and age, with a clear “owner claim; not independently verified” meaning. There is no hidden numeric age threshold. The age is measured from server acceptance of the latest explicit confirmation, not from an editable device clock or backdated effective time.

STALE occurs only when the current authorized owner explicitly states that the selected assertion is no longer a reliable statement of present operation without alleging its original content was false. This requires expected revision/epoch and appends an attributed reason. An epoch ending makes the assertion ineligible under the new epoch; it does not falsely assert that its location became stale or incorrect.

STALE remains historical. Projection displays “previous owner claim is no longer confirmed current,” confirmation time and stale-declaration time; it has **no effective current location value**. Reconfirmation is required before it can again supply current context: append a new present-tense claim referencing the stale assertion.

Neither stale nor fresh owner claims establish commercial/legal eligibility. Stale context is excluded from automatic discovery relevance; it may be shown privately as historical context only. Whether a fresh claim ranks discovery remains the separately deferred discovery policy. No state ever affects Health.

**Reason:** Age does not prove movement. Explicit currentness withdrawal plus visible age avoids both invented expiry and presenting stale values as current truth. Indefinitely retained eligibility as a *claim* is not indefinite verified presence.

## 10. Effective Time vs Recorded Time

Server-recorded acceptance time is immutable. Observed/captured time is a separately attributed claim, never substituted for acceptance time.

- **Now:** allowed with explicit present-tense attestation.
- **Earlier known time:** allowed as claimed effective-from information, provided it is not later than acceptance time. Missing original time remains absent. Earlier effective time has no power over earlier canonical events, ownership, evidence or Health.
- **Future effective time:** rejected without assertion, revision advance or scheduled activation. Scheduling is not implemented or decided here.

A historical-only observation may accompany a correction of existing history; it cannot create current context without present attestation. Backdating does not move the assertion into a previous ownership epoch. Reconfirmation updates the confirmation record by append, not by editing an old date.

## 11. Ownership Epoch Binding

Every accepted owner action binds to the existing current epoch at acceptance. An expected epoch mismatch rejects the action even if authentication is valid.

On transfer A→B, A's assertions remain attributed to A's epoch and retain their original meaning. B's current projection begins ABSENT. No current value, confirmation or private history carries forward. B must make a new assertion.

A's historical Turkey claim can never automatically become B's claim. B may independently claim Turkey under B's epoch; that is a new assertion, not a copy that inherits A's provenance. No carry-forward consent exception is authorized.

## 12. Current Projection Rules

Selection is a revision-governed decision, **not timestamp ranking**:

1. Check current authorized owner and current ownership epoch.
2. Restrict to accepted lifecycle transitions in that epoch.
3. Follow the single accepted context-revision sequence and explicit supersession links.
4. A valid latest selection of CLAIMED or explicit UNKNOWN is current; support hints do not alter it.
5. A dispute/stale declaration on the selected assertion yields DISPUTED/STALE with no eligible country/market. No fallback.
6. Historical annotations not replacing the selected assertion leave current selection unchanged.
7. With no accepted epoch assertion, return ABSENT.

Two simultaneously eligible, non-superseded assertions are not resolved by recorded/effective time or provider strength. The projection becomes DISPUTED, returns no eligible current value and exposes the conflict only to the authorized owner. Owner resolution must reference **all** competing assertions and supersede them in one revision-checked decision. This is a fail-closed interpretation of conflicting state, not a new human/provider adjudication permission.

## 13. Historical Record Rules

Assertion content, provenance, epoch and times are immutable. Correction, dispute, stale declaration, resolution and supersession are appended decisions with actor, reason, references and acceptance order. This history is separate from canonical motorcycle history and Health evidence.

Later projection never changes what an earlier accepted command meant. Backdated context cannot attach itself to events that lacked captured context. ABSENT historical context stays absent; UNKNOWN is not manufactured retrospectively.

“Append-only” defines semantic correction, not unlimited storage retention. This gate selects no retention duration and grants no permission to defeat existing legal deletion duties.

## 14. Conflict Rules

Distinguish:

- **Revision conflict:** attempted command was not accepted; no context assertion or projection change from the loser.
- **Content dispute:** accepted lifecycle annotation challenging an existing assertion.
- **Multiple-current inconsistency:** projection is DISPUTED until explicit owner clarification covers all competing assertions.
- **External disagreement:** attributed material only, not an accepted assertion or formal dispute.

Rejected attempts may be recorded in appropriately limited operational/security audit, but never represented as accepted context history. Provider disagreement cannot silently veto the owner, and owner clarification cannot falsely upgrade a provider's evidence.

## 15. Concurrent Update Rules

Turkey and Saudi requests at the same revision: at most one distinct request commits. Winner advances revision once; loser receives an explicit conflict with no accepted assertion/history/projection side effect.

No automatic last-write-wins retry. The user must review current state and intentionally submit a new request identity against the new revision. Ordering follows actual authorized acceptance, not device clocks.

Update versus transfer: update first remains private to old epoch; transfer first rejects old-epoch update. Update versus lock/trash/deletion/revocation uses existing access authority at acceptance; no cached permission bypass.

These rules cover creation, replacement, unknown, correction, dispute, stale declaration and resolution/reconfirmation. All use the separate context revision, never a V9 input revision.

## 16. Idempotency Rules

Same actor/subject/epoch/request identity with identical semantic payload, including expected revision and referenced assertions: at most one effective append/decision and revision advancement. Authorized retries return the original accepted outcome, even if current context revision has since advanced; they do not reapply the old decision.

Same scoped identity with changed payload: reject without effect. No reassignment of idempotency identity to a different owner/epoch or motorcycle.

Timeout after commit cannot duplicate the assertion; timeout before commit permits one eventual acceptance. Current access is still checked before disclosing an old result. After transfer/revocation, deny private replay access rather than leaking old content. No new idempotency storage duration is chosen.

## 17. Replay Rules

Replay preserves original payload, capture data, expected revision, epoch and command identity. Do not rebuild from current country, locale or time.

Previously accepted identical commands obey §16. An unaccepted stale-revision command conflicts. An unaccepted stale-epoch/unauthorized command is rejected. Changing a command after review requires a new identity linked to the earlier attempt.

Independent offline domain commands retain existing semantics. Context changes do not relabel them, infer historical context or alter their canonical revisions.

## 18. Privacy Boundary

Current authorized owner may view only their current-epoch operating context and its lifecycle history. This policy grants no context view to buyer, public viewer, workshop, provider, admin or former owner. A person who is both buyer and current owner receives only the current-owner scope.

No automatic inclusion in Passport, sales views, QR, export, provider payload or new-owner history. Operational authorization/conflict auditing must not copy country history into broadly accessible logs.

Country-level context never authorizes collection, retention or disclosure of precise GPS/routes. No residence, registration or legal-country inference. Retention duration is outside this gate.

## 19. Former Owner Boundary

Transfer revokes A's current-context writes and this policy's context reads, including replay disclosure. A's historic attribution remains intact but creates no ongoing access right. B receives no access to A's private context.

No former-owner correction/dispute capability is introduced. Independent existing legal/historical-access processes remain outside this context policy and cannot serve as an undocumented API privilege.

## 20. Administrative Boundary

Administrators have **no context view, correction, dispute, resolution or override power under this policy**. “Approved reviewer,” support role or platform administration does not imply domain adjudication.

Denied administrative attempts may generate minimal actor/action/subject/reason/outcome security audit without context payload disclosure. There are no permitted admin modifications requiring a hidden override reason. Adding such a power requires a separately approved authority policy, not an implementation convenience.

## 21. Provider Boundary

Providers cannot submit accepted current context, modify, dispute, override or read context. Provider assertions received without an authorized boundary are rejected, not queued as owner context.

An owner may reference lawfully obtained provider material as supporting/challenging information. Its attribution describes only what the material claims or observes; it cannot strengthen the owner claim's trust level or establish the provider's identity/verification without a separate approved process.

No automatic ingestion, new provider integration or provider-granted support tier is authorized. Owner/provider disagreement leaves the selected owner claim unchanged unless the owner explicitly disputes, withdraws currentness or replaces it.

## 22. Confidence / Trust Ceiling

Maximum accepted current-context trust under this gate is **owner claim**. Observed hints remain hints; attached source material remains attributed material. SUPPORTED is a distinguishable reserved semantic state with no authorized transition in this policy.

No actor, combined hints or paid tier can promote context into ownership proof, registration proof, manufacturer verification, maintenance fact, billing authority or Health evidence.

For **every lifecycle state**, context cannot change V9 inputs, maintenance applicability, fingerprint, input revision, snapshot validity, calculation invocation/version, authority or provenance. No context event becomes a generic domain event consumed by Health. Same canonical inputs and calculation time yield identical V9 behavior.

## 23. Unknown / Absent / Disputed Semantics

ABSENT: no assertion in the current epoch. UNKNOWN: deliberate accepted uncertainty; never a wildcard. CLAIMED: current owner statement only. SUPPORTED: reserved, unreachable here. STALE: explicit withdrawal of currentness, not automatic elapsed-age truth. DISPUTED: contested assertion/conflicting eligible state, no effective current value. SUPERSEDED: retained past assertion replaced by an explicit accepted relation.

Partial unknown is possible because country and market are independent: claiming a country does not fill an unknown market. Unknown cannot be used for regional eligibility or “match everything.” No-current-value responses preserve whether the cause was absence, explicit unknown, stale or dispute.

## 24. Acceptance Scenarios

Shared mandatory assertions for **every row**:

- **Privacy P:** only current authorized owner's epoch is visible; no automatic external/next-owner disclosure.
- **Health H:** full §22 noninterference, not merely unchanged hashes.
- **Concurrency C:** expected epoch/revision at acceptance; one effective decision; identical duplicate replay once, changed-payload identity reuse rejected; denial/conflict has zero context effects.
- **History A:** accepted assertions/decisions append only; rejected requests do not become accepted history.

Each row inherits P/H/C/A unless its explicit outcome narrows it. Actor, precondition, action, allowed/forbidden result, projection, history and authority are specified below.

| # | Actor, precondition and action | Allowed result / current projection | Forbidden result; history/privacy/authority detail |
|---|---|---|---|
| 1 | A current owner; ABSENT; submits Turkey | CLAIMED Turkey, revision advances | No verification or identity creation; owner claim appended |
| 2 | A; current Turkey; submits Saudi referencing Turkey | CLAIMED Saudi; Turkey superseded | No rewrite of Turkey; same epoch/configuration |
| 3 | A; identical Turkey command twice | One assertion and original outcome on authorized replay | No second revision/row, even after later context change |
| 4 | A; Turkey accepted at next revision; stale Saudi request | Conflict; Turkey stays selected | No rejected Saudi assertion in accepted history |
| 5 | A devices 1/2; same revision; Turkey/Saudi concurrently | One success; one conflict | No silent overwrite; loser requires reviewed new command |
| 6 | A; own current Turkey; disputes it with reason | DISPUTED, no effective current country | Original assertion retained; no fallback |
| 7 | “Approved reviewer”; tries to dispute A's claim | Denied; projection unchanged | No reviewer power, context read or accepted dispute granted |
| 8 | Provider directly submits supporting material | Denied as context submission; unchanged projection | No provider ingestion/right created; owner attachment separately remains unverified material |
| 9 | A says Turkey; provider material says Saudi | Turkey remains owner claim | No override/promotion; owner may explicitly initiate dispute; material alone changes nothing |
| 10 | Existing authority transfers A→B with Turkey selected | A history retains epoch; B projection ABSENT | No carried current value or context disclosure |
| 11 | B immediately opens bike after transfer | Sees own ABSENT state | No A country/history; B needs new assertion |
| 12 | A after transfer tries current-context creation | Denied; B state unchanged | No stale-epoch writes or old-result disclosure |
| 13 | A claims current Turkey effective one month earlier | Accept with present attestation; recorded now, claimed effective earlier | No retroactive canonical event/epoch rewrite; absent attestation rejects current assertion |
| 14 | A submits future effective date | Reject; projection/history/revision unchanged | No scheduled activation or context assertion |
| 15 | A explicitly withdraws currentness of selected Turkey | STALE, no eligible current country | No automatic country replacement; reason appended |
| 16 | Stale assertion exists; time passes/read occurs | Retained stale history and freshness metadata | No expiry deletion, legal/discovery eligibility or Health effect; age alone creates no event |
| 17 | A submits explicit UNKNOWN | UNKNOWN current projection; previous selected claim superseded | No wildcard, inferred catalog market or missing-history backfill |
| 18 | Epoch has no accepted assertion | ABSENT | No synthetic UNKNOWN assertion, revision or guessed context |
| 19 | Authorized read finds two unresolved eligible assertions | DISPUTED, no current location | No timestamp/provider tie-break; owner clarification references all competing assertions |
| 20 | A updates context immediately before fixed-input V9 calculation | Context-only change; identical V9 inputs/result/meaning | No input revision/invalidation/recalculation dispatch from update; explicit calculation remains independent |

Additional positive closure cases: A reconfirms STALE by a new present claim (old stale decision retained); A resolves DISPUTED through a referenced new claim/UNKNOWN with explanation (not verified adjudication); A corrects a historical wrong claim (current selection unchanged); attaching claimed provider support cannot reach SUPPORTED. All use P/H/C/A.

## 25. Verification Changes Required

**Required verification changes — proposals only; do not edit V in this gate.**

| Exact V requirement | Now-testable outcome to add in a later authorized revision |
|---|---|
| CTX01 | All permitted owner transitions, historical correction versus current replacement, immutable reason/reference attribution |
| CTX02–03 | Explicit revision sequence, no timestamp selection, one-effect retries and denial after epoch/access loss |
| CTX04 | Remove lifecycle/staleness/adjudication uncertainty: no age expiry; owner-declared STALE; owner-only clarification; no supported promotion |
| V03 profile C | Apply one revision/epoch/idempotency policy to every lifecycle action, not only location replacement |
| COUNTRY01–02 | Context remains owner claim, not registration/legal-country authority; no new legal-country process |
| SEARCH01 | Stale/disputed/unknown/absent supply no current relevance value; fresh ranking policy remains unresolved |
| H01–04, MAINT01–02 | Parameterize every state/transition, including age-only read and dispute resolution; assert zero canonical revision/fingerprint/invalidation effects |
| SYNC01–03 | Accepted duplicate versus unaccepted stale command; immutable payload; future effective-time rejection |
| OWN01–03 | No carry-forward; B ABSENT; no former-owner context privilege; same bike and existing transfer authority |
| AUTH01–03 | Fill actor/action/view matrix with explicit denies; close operating-context adjudication and carry-forward decisions only |
| RACE01–02 | Test all lifecycle commands versus each other, transfer/access loss/deletion and identical/different-payload retries |
| ADV02 I1/I3/I8–I11/I13/I15–I17 | Attack each newly fixed transition/visibility/trust rule |
| ACC01 A–C/H/L/M | Apply epoch reset, denial matrix and noninterference through movement/transfer/replay/provider races |
| COMP01–02 | ABSENT distinct from UNKNOWN/STALE/DISPUTED, unchanged legacy histories |
| READY03 | Mark only CTX04 and operating-context portions of AUTH03 resolved; do not mark the entire specification ready |

Outside this gate: retention durations, legal-country policy, DST/scheduling, units precision, money scale/parsing, search ranking, catalog-equivalence review, translation/native preference decisions, provider routing/regional legal policy and migration artifacts. Provider support promotion and delegated/admin/reviewer powers are **not ambiguous permissions**: they are explicitly unavailable here; adding them later requires new authorization.

## 26. Explicit Non-Goals

No schema, implementation, API endpoints, migrations, tests or test edits; no catalog changes/Turkey data, Garage or ownership implementation, Health/V2 changes, Capability/Entitlement Registry, billing/subscription/pricing, units/money, DST/scheduling, catalog equivalence, retention duration, legal-country policy, regional providers or production deployment.

Protected files remain unchanged: `healthEngine.ts`, `healthIntelligence.ts`, `HealthContext.tsx`, `healthPhase9.ts` and `healthEngine.test.ts`. No V9 inputs/formulas/snapshots/hashes/authority semantics change. No source contract or verification document is edited.

## 27. Final Decision

Operating-context lifecycle and authority are now explicit: current-owner claims only; append-only decisions; freshness without invented age expiry; explicit withdrawal/dispute; owner clarification without verification; no delegated/admin/provider authority; no transfer carry-forward; revision-based conflict handling and one-effect idempotency.

This closes the corresponding policy uncertainty, not implementation or the full regional verification specification. The next verification revision is not started automatically.

POLICY READY FOR VERIFICATION REVISION