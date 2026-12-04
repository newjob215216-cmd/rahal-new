# Regional Context Separation Contract

## 1. Purpose

**PROPOSED FUTURE CONTRACT — not implemented.** Separate physical motorcycle identity, saved configuration, operating context, presentation preferences, jurisdictional context, manufacturer origin and catalog applicability. Turkey is the first beta market, not the architecture's boundary.

“Other apps know the rider. RAHAL knows the motorcycle.”

“Simple on the surface. Deep underneath.”

“AI explains. Core decides. Evidence proves. History remembers. Catalog defines. Algorithms calculate.”

Normative MUST/MUST NOT statements below are design requirements, not claims of existing enforcement. This document authorizes no implementation.

**CURRENT IMPLEMENTATION — inspection baseline:** clean revision `e63ff3e2d34d251c62b0b9e96ee9cd1804b4aebf`, checked with `git rev-parse HEAD` and `git status --short`. The preceding audit is `docs/global-first-foundation-audit.md`; current behavior citations below refer to actual implementation at this revision. No runtime/data changes, migrations, recalculation or provider calls are needed for this design. Prior audit test counts are not new test results.

## 2. Current Problem

**CURRENT IMPLEMENTATION:**

- `lib/db/src/schema/rahal.ts:20–43`, `motorcycleConfigurationsTable`, indexes manufacturer/model/year/engine/variant/market/language and a unique normalized key.
- `artifacts/api-server/src/routes/motorcycleCatalog.ts:14–22`, `configurationKey`, includes market/language. Its resolver at `:118–145` selects supported manufacturer/model/year candidates without independent operating-market context.
- `artifacts/api-server/src/routes/garage.ts:466`, immutable identity fields, prohibits changing market/configuration through profile editing.
- `lib/db/src/schema/rahal.ts:163–219`, motorcycles/ownerships, separates bike identity and ownership but does not supply the proposed operating-context lifecycle.
- `artifacts/api-server/src/routes/maintenance.ts:61–105`, `loadMaintenance`, resolves saved configuration and exact source applicability; `routes/healthIntelligence.ts:80–120` feeds that maintenance into V9.

**PROPOSED FUTURE CONTRACT:** A motorcycle's movement MUST NOT mutate the catalog tuple. Adding regional candidates MUST NOT silently substitute a saved configuration or hide ambiguity. The missing concept is a separate contextual assertion, not a replacement catalog or identity system.

## 3. Terminology

**PROPOSED FUTURE CONTRACT:**

| Term | Meaning; prohibited substitution |
|---|---|
| Physical motorcycle identity | Stable existing motorcycle ID/public RAHAL identity; never derived from country |
| Saved configuration | Existing exact catalog reference, or unresolved legacy state; not current residence |
| Operating country | A claim about where the motorcycle is being used; not proof of ownership or legal registration |
| Operating market | Product/service context for that use; not automatically a country, entitlement or catalog identity |
| Registration jurisdiction | Jurisdiction asserted by registration evidence, with scope/time/provenance; not owner identity |
| Account/legal country | Purpose-specific legal/commercial context; not automatically bike location |
| Manufacturer origin | Brand-origin metadata unless evidence explicitly establishes another meaning; not individual assembly location |
| Catalog market/language | Existing configuration/source-context dimensions; not rider location or display preference |
| Display locale | Language/variant and presentation conventions |
| Formatting locale | Explicit formatting preference, defaultable from display locale but not authoritative over stored values |
| Context assertion | Attributed, time-bounded statement; acceptance records a claim, not verification of the real world |
| Absent / unknown / disputed | Never recorded / explicitly declared unknown / competing claims; distinct states |

## 4. Identity Contract

**CURRENT IMPLEMENTATION:** `lib/db/src/schema/rahal.ts:163–219` defines existing motorcycle IDs, configuration references and ownership rows. `artifacts/api-server/src/routes/ownership.ts:466–468,512–519` ends an epoch and updates owner on the same bike.

**PROPOSED FUTURE CONTRACT:**

1. Movement alone creates no motorcycle, permanent ID, ownership epoch or configuration identity.
2. Existing history, evidence references, maintenance and saved configuration remain attached to their existing identifiers.
3. A legacy/unresolved motorcycle remains the same motorcycle. Context can be absent or asserted independently; it MUST NOT manufacture an exact configuration.
4. Configuration correction, if ever needed, is a separate explicitly authorized domain process—not a side effect of context selection. This design grants no such correction authority.
5. Regional context MUST have its own concurrency/version boundary in future design; it MUST NOT masquerade as a canonical motorcycle revision change merely to reuse existing storage.

## 5. Saved Configuration Contract

**CURRENT IMPLEMENTATION:** schema `rahal.ts:20–43`; `configurationKey` in `routes/motorcycleCatalog.ts:14–22`; saved resolution in `routes/maintenance.ts:68–76`.

**PROPOSED FUTURE CONTRACT:** Preserve the saved configuration ID and existing normalized key byte-for-byte. Its market/language describe the selected/known configuration and source context, not “where the bike currently lives.”

No key rewrite, row merging, catalog deduplication, translation of stored identity strings or automatic repointing is permitted. Availability of a newer regional row is not evidence that the old selection was wrong. Missing configuration is not filled from operating country, locale, GPS or nearest catalog match.

## 6. Operating Market Contract

**CURRENT IMPLEMENTATION:** The proposed independent context is absent from the inspected motorcycle/user/ownership schema (`rahal.ts:46–60,163–219`). Existing catalog-request market is a different purpose (`:1764–1773`).

**PROPOSED FUTURE CONTRACT — conceptual object, not a schema/API proposal:**

| Element | Contract |
|---|---|
| Purpose | Optional context for region-sensitive discovery, presentation and separately governed service policy |
| Subject | Existing motorcycle ID, never a replacement identity |
| Values | Operating country and operating-market reference are separate optional values; no one-to-one mapping is assumed |
| Attribution | Actor, claimed source, acquisition method, server-recorded instant and existing ownership epoch for private attribution |
| Time | Optional genuinely captured observation/effective time, separate from server receipt time |
| Quality | Claimed/observed/independently supported/disputed, with evidence scope; never a blanket “verified motorcycle” flag |
| Revision | Separate context revision and idempotency identity; optimistic concurrency |
| History | Append-only context assertions/corrections and a current projection, separate from canonical motorcycle history/Health inputs |

An authenticated current owner may submit an owner claim, subject to existing server ownership/access checks. That authorizes recording the assertion, not trusting the country as legal truth. GPS/network/provider hints remain suggestions; no background inference silently replaces current context. An administrator needs a separately defined permission and reason; this design creates no new administrative power. Provider-backed evidence requires an authorized ingestion boundary and remains scoped to what it actually establishes.

Lifecycle: absent → accepted assertion → superseding assertion, explicit unknown, or disputed state. Corrections reference the superseded assertion; they do not rewrite its capture time or pretend it never existed. A late/backdated assertion does not win current state merely by claiming a later effective date. Conflicting concurrent updates return a conflict; no silent last-write-wins.

Current projection means the latest accepted assertion for the applicable ownership context, not guaranteed physical presence. Confidence can become stale without inventing a new country. Validity/source details must remain inspectable.

Movement updates only this separate context. It MUST NOT emit a generic damage/maintenance/evidence event consumed by V9, increment Health input revision, trigger recalculation or alter catalog facts. Future implementation must prove this noninterference.

On ownership transfer, retain prior context history under its original privacy scope; do not automatically expose it or treat it as a new-owner assertion. The new owner's current projection starts absent unless an explicitly approved, consented carry-forward policy exists. Such a policy is outside this design's implementation authority. Anonymous public viewers get no operating-context history by default.

## 7. Country Contract

**CURRENT IMPLEMENTATION:** `artifacts/api-server/src/lib/manufacturerMetadata.ts::manufacturerMetadata` provides brand-origin labels; workshop country is free-text (`rahal.ts:723`). Neither establishes operating or registration jurisdiction.

**PROPOSED FUTURE CONTRACT:**

- Operating country: optional attributed use-context claim.
- Registration jurisdiction: separately evidenced registration claim, potentially multiple historical jurisdictions, with observation and validity dates. Recording a registration change does not transfer ownership.
- Owner account/legal country: outside the immediate motorcycle-context foundation. Introduce only for an explicit legal/commercial purpose with independent evidence, authority and privacy requirements; do not collect it merely to choose language.
- Manufacturer-origin country: descriptive catalog metadata; not particular-bike assembly or residence.
- Catalog market: retain existing semantics and identifiers.
- UI locale: presentation preference.

Country and market identifiers need separately reviewed vocabulary/versioning; no new enum is defined or added here. Unrecognized or disputed values cannot establish jurisdictional eligibility. No default from locale, device location, IP or manufacturer flag.

## 8. Locale Contract

**CURRENT IMPLEMENTATION:** `artifacts/rahal/localization/index.ts:9–28,1451–1550` supports `en`, `ar`, `ar-SA`, `tr`, normalizes legacy `sa`, persists preference and sets RTL. Server `artifacts/api-server/src/lib/localization.ts::negotiateLocale` reduces supported language tags to base language for public rendering.

**PROPOSED FUTURE CONTRACT:** Preserve all four selectable locales and existing compatibility aliases; future locales are extensible without changing identities. Language, regional language variant, display locale and formatting locale are explicit presentation concepts.

Locale is NOT proof of residence, market authority, catalog identity or authorization. `ar-SA` does not assert Saudi operation; Turkish language does not assert Turkish registration.

Proposed preference precedence: explicit session choice, explicit account preference, device suggestion, documented application fallback. Persistence scope and cross-account behavior require explicit future tests; no preference migration is performed now. Formatting locale may differ explicitly from display language. RTL/LTR follows language/script presentation metadata, never country or permissions. Pluralization and error localization are later implementation work, not part of this document.

## 9. Timezone Contract

**CURRENT IMPLEMENTATION:** domain schema uses timezone-aware instants (`rahal.ts:203–219,770–792,949–962`); maintenance month arithmetic uses UTC (`lib/maintenanceEngine.ts:144–152`); credit cycle logic uses UTC (`lib/aiCredits.ts:73–79`). Consumer `formatDate`, `localization/index.ts:1477–1479`, can receive formatting options.

**PROPOSED FUTURE CONTRACT:**

| Temporal value | Meaning |
|---|---|
| Persisted instant | An absolute point in time; preserve historical value |
| Observed event instant | Claimed observation time with provenance, distinct from ingestion time |
| Civil date | Date without invented time/zone, e.g. a receipt's printed date |
| Local scheduled time | Civil time plus explicit IANA zone and recurrence/DST policy |
| Display timezone | Viewer preference for rendering instants; not a domain mutation |

New schedules must choose explicit gap/overlap behavior; ambiguous/nonexistent local times require resolution, not silent reinterpretation. Display timezone changes do not reschedule already accepted instants. A zone database version may be needed for reproducible future recurrence calculations; it is not invented for old records.

Preserve existing timestamp interpretation and Health timestamps. Unknown original timezone remains unknown. Access expiry uses existing server/provider authority, never device clock or timezone preference.

## 10. Unit Contract

**CURRENT IMPLEMENTATION:** metric presentation appears in `artifacts/rahal/app/ride-history/[id]/[rideId].tsx:362`; fuel stores liters (`rahal.ts:896–904`); Scanner displays KM (`app/(tabs)/ai.tsx:818`). No general unit-preference object exists in the current localization provider.

**PROPOSED FUTURE CONTRACT:** Represent new quantities with an explicit quantity kind, canonical value/unit, precision and provenance. Preserve existing canonical units and frozen V9 mileage interpretation.

- Distance: existing canonical distance → km/mi display.
- Speed: canonical speed → km/h or mph display.
- Fuel volume: canonical volume → liters/US gallons/imperial gallons.
- Fuel economy is a **derived ratio**, not a volume unit: L/100km, km/L and MPG require distance and fuel, a stated gallon standard, and an explicit unavailable result for missing/invalid denominators.
- Temperature, weight, torque and power require quantity-specific conversions; no generic suffix replacement.

Input conversion occurs once at an explicitly versioned boundary, before command acceptance. Preserve captured input unit where genuinely known; rendering/rounding never writes back into stored quantities. Repeated preference switches must not accumulate rounding drift. Unknown historical units must not be inferred from current country.

## 11. Money Contract

**CURRENT IMPLEMENTATION:** maintenance cost, fuel price and part price lack companion currency fields (`rahal.ts:775,899–900,924`). Consumer `formatCurrency` defaults USD (`localization/index.ts:1550`). OCR currency is bounded text (`artifacts/api-server/src/lib/receiptOcr.ts:11–28`).

**PROPOSED FUTURE CONTRACT:** New monetary representations need amount, explicit currency, scale/precision and source/purpose. Preserve exact decimal meaning; never silently parse locale-formatted text using another locale. An amount in two currencies is not the same monetary value.

Historical amount with unknown currency remains readable as “amount recorded; currency unknown,” with no currency symbol, conversion or cross-currency total. Absence of original currency is not retroactively written as an explicit historical assertion.

Display locale changes separators only when amount interpretation is known; it does not select currency. No pricing, exchange rates, exchange providers, wallet conversion or historical-money rewrite is proposed. Credits are governed by the existing credit ledger, not a selectable display currency.

## 12. Catalog Market Contract

**CURRENT IMPLEMENTATION:** exact market/language dimensions are persisted in `rahal.ts:20–43`. `lib/db/migrations/0037_expanded_motorcycle_catalog.sql:10–22` describes internally curated, representative, non-manufacturer-verified data.

**PROPOSED FUTURE CONTRACT:**

- Catalog market is the recorded scope of configuration/source information.
- Operating market is separate current-use context.
- `GLOBAL` is a catalog scope label whose actual applicability still depends on evidence. It NEVER means universally available, legally eligible, identically equipped or manufacturer-verified worldwide.
- `UNKNOWN` is an explicit unresolved catalog dimension, not a wildcard or universal coverage.
- Absent historical context is distinct from explicitly stored UNKNOWN.

Different regional catalog rows may describe related products without representing different physical motorcycles. Conversely, shared names or family membership do not establish interchangeable configuration. Existing IDs/keys retain their current interpretation.

## 13. Catalog Equivalence Contract

**CURRENT IMPLEMENTATION:** seven-dimensional identity and separate source/spec verification are defined in `rahal.ts:20–43,66–83,128–143`; `routes/motorcycleCatalog.ts:24–25` exposes knowledge profiles only when verified.

**PROPOSED FUTURE CONTRACT:** Future equivalence is an optional, separately versioned **relationship assertion** between existing configuration IDs, not a merged identity.

Minimum semantics: relationship type (such as same product family), precise scope, source references, issuer/verification authority, effective/recorded times, review state and contrary evidence. “Same family” never means identical equipment, homologation, maintenance schedule or manufacturer approval.

Relations are not transitively promoted into exact equivalence. An A–B family link and B–C link do not prove A–C interchangeability. Conflicting or revoked relationships remain historical; current projections expose dispute/revocation without rewriting dependent past records.

Neither AI similarity, a curator's grouping nor a provider match creates manufacturer verification. A reviewed relation can aid discovery only. It cannot repoint a saved configuration, merge keys or substitute Health applicability. No equivalence registry is implemented or finalized here.

## 14. Search/Resolution Contract

**CURRENT IMPLEMENTATION:** `routes/motorcycleCatalog.ts:118–145` gathers supported exact manufacturer/model/year candidates and returns uniqueness/ambiguity from that set. Market is not an independent operating-context filter.

**PROPOSED FUTURE CONTRACT:** Preserve existing resolver behavior and response meaning. Any future context-aware discovery is explicitly opt-in/versioned. It returns the complete baseline candidate set with explainable relevance annotations, stable IDs and an explicit indication that context is unverified when applicable.

Operating context MAY rank relevance; it MUST NOT eliminate valid alternatives, change authoritative candidate cardinality or silently bind a candidate. Candidate status is about discovery, not fitment/ownership/manufacturer approval. Saved bikes always resolve their saved ID, not today's ranked result.

| Candidate situation | Required future behavior |
|---|---|
| GLOBAL only | Preserve baseline UNIQUE if one candidate; label scope limitations, no worldwide verification |
| Regional only | Preserve baseline cardinality; disclose stated regional scope and whether it matches asserted context; mismatch is not automatic exclusion |
| GLOBAL + matching regional | AMBIGUOUS; expose both, explain relevance; explicit selection required |
| UNKNOWN | Retain visible unresolved scope; do not treat as wildcard; one candidate may be UNIQUE while applicability remains unknown |
| Multiple regional candidates | AMBIGUOUS regardless of ranking; no locale-based tie-break to canonical selection |
| No matching regional candidate | Return baseline alternatives with “no confirmed regional match”; never synthesize a regional row or silently fall back as verified |
| No baseline candidate | Unsupported/no match, not an inferred configuration |

A selection command must revalidate candidate ID, exact tuple and supported status server-side. Future candidate-set/version tokens may prevent confirmation against changed results; a mismatch requires review, not substitution. New regional imports can change cardinality and therefore require an explicitly reviewed catalog-release compatibility plan. This design does not claim adding data can be invisible to existing search.

## 15. Maintenance Boundary

**CURRENT IMPLEMENTATION:** `routes/maintenance.ts:61–105,124–132`, `loadMaintenance`, uses saved configuration and exact source/fact applicability. This feeds `calculateMaintenance` in `routes/healthIntelligence.ts:92–99`.

**PROPOSED FUTURE CONTRACT:** Saved configuration remains the canonical reference. Operating movement cannot overwrite it, relabel catalog applicability or create maintenance facts.

Any future genuinely regional legal/service advisory must be separately attributed and displayed outside the canonical V9 pipeline. A travel suggestion is not a completed service, measured condition or evidence fact. Connecting new advisory information to a future calculation requires its own approved domain/version gate; this contract does not do so.

Canonical evidence keys/strings remain unchanged. Localized labels are output projections only, never replacements for source text or calculation inputs.

## 16. Health Boundary

**CURRENT IMPLEMENTATION:** `routes/healthIntelligence.ts:80–120` loads maintenance and classifies item key/label/service group; `:149–159` fingerprints evidence/version and UTC bucket. `:56–65` conditionally includes context rather than inventing it for all historical DTOs.

Frozen SHA-256 values verified at the baseline:

| Exact file | Approved/observed hash |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

**PROPOSED FUTURE CONTRACT:** Regional context has no edge into V9 inputs, source applicability, classification, fingerprint, version, timestamp or snapshot interpretation. No regional branch or paid/locale/currency multiplier is permitted.

Noninterference means: with canonical evidence, ownership and calculation time held constant, changing only operating context/presentation leaves V9 inputs/results unchanged. It does **not** deny normal changes from elapsed time or legitimate new independent evidence. Movement itself is not that evidence.

No context-change invalidation may trigger Health recalculation, repoint configuration or modify a domain revision that V9 interprets as changed evidence. All presentation happens after canonical calculation/classification. Old snapshots remain exactly their recorded results with originally captured context only.

## 17. Offline/Sync Contract

**CURRENT IMPLEMENTATION:** `artifacts/rahal/lib/historySync.ts:120–179` serializes saved data; server `routes/sync.ts:388–407,433–450` checks immutable identity/configuration. `lib/history-sync/src/index.ts:171–242` carries operation identity and outbox behavior.

**PROPOSED FUTURE CONTRACT:** Queue canonical payload, command type/version, expected domain revision, idempotency identity and ownership epoch wherever the command already requires it. Store capture context only if actually captured, with its separate context revision/provenance.

Locale/timezone changes affect rendering of the queue, not payload reconstruction or request hash. Operating-context changes are their own commands with separate revision/idempotency.

On replay:

1. Authenticate and recheck current owner/epoch/access using existing authorities.
2. Validate canonical payload and existing concurrency requirements.
3. If a command genuinely depends on regional policy, re-evaluate that policy server-side and reject or request explicit reconfirmation when changed. Never execute by relabeling the old command.
4. A reconfirmed changed command receives a new identity linked to the prior attempt; do not reuse an idempotency key for different meaning.
5. An independent canonical command is not altered merely because operating context changed.

No absent capture country/zone is filled from today's settings. Context assertions from a prior owner epoch cannot become current-owner context on replay.

## 18. Ownership Boundary

**CURRENT IMPLEMENTATION:** `routes/ownership.ts:466–468,512–519` is the existing epoch/owner transition authority.

**PROPOSED FUTURE CONTRACT:**

Market change ≠ owner change. Country change ≠ owner change. Locale change ≠ owner change. Registration change ≠ owner change.

Movement with no transfer preserves the epoch. Movement with transfer uses only the existing transfer mechanism, including its access/revision/privacy rules. No country-based auto-transfer, registration-name shortcut or inferred owner is permitted. Prior context history remains attributed to its actual actor/epoch; transfer must not rewrite it.

## 19. Authority & Privacy Contract

**CURRENT IMPLEMENTATION:** `lib/authenticatedUser.ts:11–24` resolves authenticated identity; `lib/garageAccess.ts` checks stored ownership/access under owner locks; `lib/billingProviders.ts:7–44` separates verified purchase facts from client requests.

**PROPOSED FUTURE CONTRACT:**

| Context | Recording authority / trust ceiling |
|---|---|
| Display locale, units, display zone | User preference; no entitlement or truth authority |
| Operating context | Authorized owner assertion; remains a claim unless independently supported within scope |
| Inferred GPS/network country | Optional suggestion with consent; not ownership or legal proof |
| Registration | Authorized submission plus separately scoped evidence review; not a transfer instruction |
| Catalog applicability/equivalence | Existing catalog/source governance plus explicitly approved future relationship review |
| Account/legal jurisdiction | Future purpose-specific legal/commercial process; not a client setting |
| Access and purchases | Existing authenticated ownership/epoch and verified billing/server policy |

Reject Accept-Language as identity, locale as market proof, GPS as ownership, market selection as permission, country headers as authorization and cached regional flags as server authority.

Minimize context precision and collection: a country-level assertion does not justify storing route/GPS history. Default private, purpose-limited access; no automatic Passport/public-share exposure, cross-owner disclosure, cross-market pooling or provider export. Context history is not an exception to deletion/retention law: future retention must preserve required audit integrity without inventing indefinite personal-location retention.

Provider/legal region routing needs explicit approved policy and cannot be changed by arbitrary client fields. Cross-market administration requires independently authorized scope; knowing a country is not permission to inspect its users.

## 20. Regional Extension Boundary

**PROPOSED FUTURE CONTRACT:**

| Layer | Responsibility and exclusion |
|---|---|
| Core truth | Stable IDs, owner epochs, evidence, history; excludes mutable market preference |
| Catalog applicability | Exact saved configuration and scoped evidence; excludes inferred current location |
| Market context | Attributed current-use assertions and separate history; excludes ownership/entitlements |
| Presentation | Locale, direction, units, money/date formatting; excludes stored-value mutation |
| Commercial policy | Explicit regional offers/eligibility subject to verified evidence; excludes truth creation |
| Legal policy | Purpose-specific jurisdictional requirements; excludes locale-as-proof |
| Provider selection | Server-selected adapter satisfying reviewed requirements; excludes provider-created truth |
| Privacy/data residency | Approved storage/processing/transfer/retention rules; excludes client-triggered data relocation |

**CURRENT IMPLEMENTATION anchors:** payment adapter `lib/billingProviders.ts:4–44`; maps `lib/mapProviders.ts:17–42,84–125`; storage `lib/storage/types.ts:1–24`; catalog sources `rahal.ts:66–83`. These are partial seams, not an implemented regional policy system.

Turkey, Saudi Arabia or any later market uses these same boundaries. No regional code or provider integration is created.

## 21. Compatibility Contract

**PROPOSED FUTURE CONTRACT — mandatory preservation matrix:**

| Existing surface | Required compatibility |
|---|---|
| Motorcycle IDs/public IDs | Unchanged; no country-derived replacement |
| Configuration IDs/normalized keys | Unchanged; no merge/rekey/repoint |
| History/ownership epochs | Existing interpretation retained; no movement-derived epoch |
| Evidence/maintenance records | No enrichment from guessed current context or stronger provenance |
| V9 snapshots | No rewriting, recalculation, version change or present-context reinterpretation |
| Billing/subscriptions/wallet | Existing behavior/value preserved; context grants no capacity, credit or paid truth |
| Catalog search | Existing endpoint semantics retained; context-aware discovery must be explicit/versioned |
| Legacy/unresolved records | Still readable; missing original context remains absent |
| Old clients | Continue using existing contracts; new context is optional and cannot break canonical command acceptance solely by being absent |

**CURRENT IMPLEMENTATION anchors:** schema and resolver cited in sections 2–5; sync guards in section 17; Health fingerprint in section 16; billing verification `lib/billingProviders.ts:7–44`. This compatibility matrix is a future implementation obligation, not a claim that new fields/endpoints already exist.

## 22. Migration Principles

**PROPOSED FUTURE CONTRACT — no migration authorized:**

1. Additive first, behind explicitly reviewed activation; no mandatory guessed values for existing rows.
2. No backfill from UI locale, GLOBAL, manufacturer origin, current owner or device geography.
3. Explicit unknown remains unknown; never-recorded context remains absent.
4. No destructive rewrite or reinterpretation of configuration markets, IDs, historical truth or snapshots.
5. Legacy reads remain supported. Dual-read, where necessary, must distinguish absent new context from old catalog scope; do not alias one into the other.
6. New writers need versioned contracts, conflict/idempotency handling and feature rollback before activation.
7. Rollback disables new projections/writes while preserving accepted context assertions for authorized recovery; it must not erase them or reverse canonical history. Old clients continue without interpreting new context.
8. Backward/forward compatibility, search ambiguity, privacy and V9 noninterference need explicit tests and staged release criteria. No dual-writing into Health or canonical history to simulate context compatibility.

No database/schema/API shape is chosen or applied by these principles.

## 23. Abuse/Attack Model

**PROPOSED FUTURE CONTRACT — required rejection/constraint, not newly implemented protection:**

| Attack | Authority that rejects or constrains it |
|---|---|
| Spoof Turkey | Owner may record only a claim; legal/commercial eligibility requires its independent server policy/evidence |
| Spoof Saudi Arabia | Same rule; no country-specific trust exception |
| Switch locale to unlock capability | Existing server access/entitlement authority ignores presentation preference |
| Change market to bypass subscription | Existing verified billing/garage checks; market assertion grants no capacity or credit |
| Change timezone/device clock to extend expiry | Existing server/provider instant authority; display zone excluded |
| Change currency to alter wallet | Existing credit ledger; currency presentation cannot mutate balances or transactions |
| Change market to influence Health | No context-to-V9 dependency; saved configuration and canonical evidence loader remain authoritative |
| Replay offline operation after context change | Original canonical payload/idempotency; current owner/epoch/revision checks; dependent-policy conflict requires explicit reconfirmation |
| Exploit candidate ambiguity | Server validates selected ID/tuple/current candidate state; never selects via hidden locale/market heuristic |
| Send market/country headers as authority | Authentication/ownership checks ignore them; reject attempts to assign protected fields |
| Keep stale cached regional entitlement | Server recomputes applicable policy/access; client cache is display-only |
| Admin/provider overwrites owner assertion | Scoped explicit authority and append-only attributed correction; no ambient privilege or silent overwrite |
| Backdate context to change past meaning | Separate observed/recorded time and monotonic acceptance revision; historical commands/snapshots unchanged |
| Transfer to expose former owner's location | Context history private to original scope; no automatic transfer/public inclusion |
| Use “equivalent” catalog row to gain stronger evidence | Relationship scope/verification ceiling; no configuration substitution or provenance promotion |

The existing authority anchors are `authenticatedUser.ts`, `garageAccess.ts`, `billingProviders.ts`, `routes/sync.ts`, `routes/ownership.ts` and the V9 loader cited above. Future regional policy and context lifecycle controls remain design obligations.

## 24. Invariants

**PROPOSED FUTURE CONTRACT:**

- **I1.** Motorcycle identity is independent of current operating market.
- **I2.** Locale is independent of identity and authority.
- **I3.** Operating market cannot overwrite saved configuration.
- **I4.** Currency cannot be inferred from locale.
- **I5.** Display units cannot rewrite canonical quantities.
- **I6.** Timezone cannot become entitlement authority.
- **I7.** Catalog GLOBAL does not mean universal manufacturer verification.
- **I8.** Regional context cannot create stronger evidence.
- **I9.** Regional context cannot change Health truth.
- **I10.** Ownership changes only through existing ownership authority.
- **I11.** Offline context changes cannot rewrite historical command meaning.
- **I12.** Tier/payment cannot create truth.
- **I13.** Existing IDs and historical rows remain stable.
- **I14.** Ambiguity is surfaced, not silently resolved by guessing.
- **I15.** Absent context is not a historical UNKNOWN assertion.
- **I16.** Context updates have separate concurrency/history and no implicit canonical revision or Health invalidation effect.
- **I17.** Country assertions are neither legal proof nor authorization.
- **I18.** Equivalence relationships never merge identity or silently transfer applicability.

## 25. Acceptance Scenarios

**PROPOSED FUTURE CONTRACT — expected outcomes; not executed tests:**

| Scenario | Expected behavior / observable invariant |
|---|---|
| A. Turkey → Saudi → Germany | Same bike/public ID/configuration; separate attributed context assertions; no V9/input/history rewrite (I1/I3/I9/I13) |
| B. Turkey → Saudi, same owner | Same ownership epoch; optional new context claim only (I10/I16) |
| C. Turkey → Saudi with transfer | Existing authorized transfer creates epoch; same motorcycle; context alone cannot transfer or expose prior owner's private context (I1/I10/I17) |
| D. Turkish UI in Saudi | Turkish display and independently asserted Saudi operation coexist; no catalog language rewrite (I2/I3) |
| E. Arabic UI in Germany | RTL presentation, independent German context; neither proves residence or permission (I2/I17) |
| F. GLOBAL saved row in Turkey | Same saved row/key; operating claim does not prove Turkish fitment or universal verification (I3/I7) |
| G. Turkish candidate plus GLOBAL | Expose both, AMBIGUOUS; no hidden replacement, rank only with explanation (I14/I18) |
| H. Offline command captured in Turkey, sent in Saudi | Original canonical payload/captured context preserved; current owner/access checked; dependent policy conflict requires reconfirmation, not relabeling (I11/I17) |
| I. Locale changes offline | Queue meaning, request hash and idempotency unchanged; only rendering changes (I2/I11) |
| J. Zone changes around DST | Historical instants untouched; new ambiguous scheduled civil time requires explicit zone/gap/overlap decision; expiry remains server-time based (I6/I13) |
| K. Historical cost, unavailable currency | Show recorded amount with unknown currency, no symbol or guessed conversion; no record backfill (I4/I15) |
| L. Market changes during AI/Scanner request | Existing ownership/epoch/revision/access checks still decide. Market claim alone cannot strengthen OCR evidence or alter pending canonical result. Separate legal provider restriction, if ever introduced, may fail closed—not rewrite extracted truth (I8/I12/I16) |
| M. Market change near Health calculation | With canonical inputs/as-of fixed, identical V9 input/result; no context event ingestion, catalog repointing, revision invalidation or snapshot reinterpretation (I3/I9/I16) |

Future verification must also exercise concurrent context updates, transfer/replay races, unknown vs absent context, disputed equivalence and old-client compatibility. These are acceptance criteria for a separately authorized implementation, not implementation delivered here.

## 26. Explicit Non-Goals

This gate does NOT authorize schema changes, migrations, catalog imports, Turkish catalog work, new market enums, normalized-key changes, identity renaming, catalog deduplication, localization rewrites, Garage work, ownership work, Health work, Capability Registry, Entitlement Registry, billing changes, subscription changes, pricing, exchange providers, storage work/quotas, Passport changes, AI feature expansion, Scanner feature expansion, provider integrations or production changes.

Only `docs/regional-context-separation-contract.md` may be added. No runtime/catalog count is re-established by this design, no old data is silently converted, and no external policy is claimed operational.

## 27. Next Gate

**Recommendation — one bounded topic, no automatic start:** Regional Context Contract Verification Specification, design-only: map this document's invariants to testable command/projection/privacy/noninterference criteria, including separate context revision and ownership-transfer handling, before requesting any schema or implementation approval.

The contract is complete as a design proposal: current implementation is cited separately; authority, lifecycle, history, search ambiguity, offline replay, attack handling and all A–M scenarios are defined without changing existing truth. Review must approve or revise these obligations before implementation.

DESIGN READY FOR REVIEW