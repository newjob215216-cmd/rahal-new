# Regional Context Contract Verification Specification

## 1. Scope

**SC01 — MUST:** Convert the accepted separation contract and its bounded approved lifecycle policy into falsifiable future verification obligations only. This gate revises this existing specification alone; no application code, tests, migrations, data or other documents change.

This is a specification, not evidence that regional functionality exists or passes tests. “Test” below means a future test definition. No new test suite is executed or claimed here. This revision edits only this existing document.

**Evidence label: FUTURE TEST REQUIREMENT.** Every test obligation in this document, including inherited profiles, amended requirements and all table rows, carries this label. Statements explicitly describing approved policy are policy statements, not execution evidence. No new passing tests are claimed.

## 2. Source Contract

**SC02 — MUST:** Requirements derive from `docs/regional-context-separation-contract.md` (abbreviated **C**, followed by section number). Inspected repository revision: `02c991a3aa50591eab3e95017dc32663ec225f7f`; initial working tree clean. Source-document SHA-256: `f51f4a6acebdb15f3f7742238d7fd680cf954a600dcd3cc82a3da788667e8b46`.

**SC03 — MUST NOT:** Treat repository implementation as authority to invent missing product policy. Current code is evidence for existing boundaries only:

| Evidence anchor | Current boundary, not a new requirement |
|---|---|
| `lib/db/src/schema/rahal.ts:20–43,163–219` | Exact configuration dimensions; motorcycle and ownership identifiers |
| `artifacts/api-server/src/routes/motorcycleCatalog.ts:14–25,118–145` | Keys, verified-profile gate, candidate resolution |
| `artifacts/api-server/src/routes/garage.ts:466` | Immutable identity fields |
| `artifacts/api-server/src/routes/maintenance.ts:61–105,124–132` | Saved configuration and source applicability |
| `artifacts/api-server/src/routes/healthIntelligence.ts:80–120,149–159` | V9 loader, label classification, fingerprint |
| `artifacts/api-server/src/routes/ownership.ts:466–468,512–519` | Existing ownership transition |
| `artifacts/api-server/src/routes/sync.ts:388–407,433–450` | Identity checks on replay/create |
| `artifacts/api-server/src/lib/authenticatedUser.ts:11–24`; `lib/garageAccess.ts` under the same `src` directory | Authenticated identity, stored access and owner serialization |
| `artifacts/api-server/src/lib/billingProviders.ts:7–44`; `lib/aiCredits.ts:73–79` | Verified billing events; UTC credit cycles |
| `artifacts/rahal/localization/index.ts:9–28,1451–1550` | Locale preferences and formatters |

**SC04 — MUST:** Bind future verification runs to the reviewed source-contract revision/hash. Contract changes require an explicit coverage review, not silent updating of expected outcomes.

**Approved policy source:** `docs/regional-context-lifecycle-authority-policy.md` (**L**) now closes operating-context lifecycle/authority only. C remains authoritative elsewhere. The baseline revision/hash above describes the original inspection, not a claim that L existed then. Future evidence must additionally identify the reviewed L revision/hash.

**Normative money policy:** `docs/canonical-money-currency-semantics-policy.md` (**MP**) governs monetary meaning only. MP §§3–9 are policy decisions; MONEY01–04 are verification obligations derived from them; the matrices below are **FUTURE TEST REQUIREMENTS**, not executed results. Actual test files/commands, implementation revision, MP revision/hash and exact currency-code reference version belong to later implementation evidence. MP does not close unrelated regional policy gaps.

**Normative unit source:** `docs/canonical-physical-units-measurement-semantics-policy.md` (**UP**) closes physical-unit semantics only; MP remains authoritative for money. UP decisions are policy, UNIT obligations and matrices are **FUTURE TEST REQUIREMENTS**, and implementation revision, UP hash, exact factors, executable test files/commands and runtime evidence must be supplied later. No unit-policy acceptance example is a runtime result.

## 3. Verification Vocabulary

Every numbered requirement has exactly one classification: **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, or **UNKNOWN / NEEDS EVIDENCE**. Tables under a requirement inherit its classification. An unknown is not a passing requirement.

**V01 — MUST:** Expand every test row below into this complete record. Shared profiles are normative inheritance, not optional omissions:

| Field | Meaning |
|---|---|
| Invariant | C §24 identifier plus source-contract section |
| Actor | Authenticated owner, unrelated account, former owner, administrator, provider or unauthenticated client |
| Action | Semantic command/read/transform; no endpoint or schema is invented here |
| Preconditions | Fixture state, access state, revision/epoch and controlled time |
| Canonical inputs | Saved IDs/tuple, evidence, ownership, money, quantities and domain command |
| Context inputs | Only context/presentation values intentionally varied |
| Transition | Allowed state delta, including an empty delta for reads/presentation |
| Forbidden effects | Explicit protected-state comparison set |
| Authorization | Named server authority, never a client claim |
| Concurrency | Required ordering/barrier or explicit non-stateful designation |
| Idempotency | Duplicate/mismatched-key/timeout outcome or pure/read repeatability |
| Privacy | Permitted audience and forbidden disclosure |
| Replay | Original payload/epoch/revision treatment |
| Assertion | Observable values, row counts, events and trace comparisons |
| Failure | Semantic rejection/conflict/unavailable/reconfirmation; no invented HTTP code |
| Test type | Required family from §26 |
| Evidence | Captured artifacts from §27 |

**V02 — MUST:** Use reproducible synthetic fixtures: bike B with exact configuration Q and key K, current owner A/epoch E, unrelated owner X, former owner F, unresolved legacy bike L, active/locked/trashed/deleted variants, fixed canonical evidence D, fixed as-of T, V9 version, wallet W and billing state P. Context revision R belongs to the future context model, not the canonical bike revision.

Protected baseline **B0** is a field-complete manifest of physical/configuration IDs and keys, canonical bike revision, ownership/epochs, history, evidence/provenance, maintenance/applicability, V9 inputs/result/version/fingerprint/snapshot metadata, billing/subscriptions and wallet. Compare authoritative rows plus side-effect traces, not just response JSON.

**V03 — MUST:** Apply these profiles to every case; a row overrides only explicitly named values:

| Profile | Inherited complete behavior |
|---|---|
| **P — presentation** | Actor A; B0 preconditions/canonical input; only stated display input changes. Transition preference/rendered output only. Existing preference/account authority; no domain authorization gained. All B0 unchanged. Concurrent ordering tests and offline rendering repeatability; no domain idempotency entry. Private preferences do not expose another account. Invalid formatting input yields explicit validation/unavailable output without a canonical write. Unit/UI plus integration B0 diff and call/event trace. |
| **C — context assertion** | Actor A currently authorized for B; B0, E and R supplied. Context payload includes actual provenance/capture data only. One accepted append plus current projection/revision change; B0 unchanged. Existing owner/access authority, epoch/revision checked at commit. Compare-and-conflict, duplicate retry one effect, different payload under same identity rejected. Private original-epoch scope. Replay original meaning, reject stale epoch/revision/access. Real DB/API/sync tests with rows, revisions, event counts and race evidence. |
| **N — forbidden authority** | Actor X/F/unauthenticated or unprivileged admin/provider as specified; B0 plus forged context. No mutation/disclosure/authority gain. Existing server authority rejects or treats preference as nonauthoritative; repeated attempts remain no-effect. Race against revocation included where stateful. No sensitive existence/details in unauthorized responses. Authorization/IDOR/fuzz tests with B0 diff and response/log/export inspection. |
| **R — discovery/read** | Actor with baseline access appropriate to existing endpoint; catalog fixtures fixed, operating claim varied. Only returned relevance/presentation may change under approved opt-in policy; complete baseline candidates and stable IDs preserved. No B0 mutation, no entitlement/fitment inference. Repeated reads deterministic under fixed data; concurrent catalog changes handled by explicit stale-selection check if versioning exists. Existing public/private visibility unchanged. API/property tests with full candidate set and selected-ID traces. |
| **D — existing domain operation** | Actor A; existing command, canonical payload, revision/E and access required. Only existing authorized transition allowed. Context is not extra authority or replacement data. Existing concurrency/idempotency and privacy rules remain, replay original command. Failure semantics retain existing rejection/conflict behavior. Integration/DB/API comparison against the same command without context changes. |

## 4. Identity Verification

**ID01 — MUST:** C §4, I1/I10/I13; profile C/P. Change operating context, locale and registration assertion independently and in combination on B and L. Assert zero motorcycle insertions, identical permanent/public IDs and epoch, no new configuration for L. Registration is an assertion, not a transfer.

**ID02 — MUST NOT:** Accept a context payload containing a replacement motorcycle/configuration/epoch ID. Profile N; falsifier: forge a new permanent ID or “resolved” configuration for L in an otherwise valid owner request. Assert unchanged B0 and no manufactured resolution.

**ID03 — MUST:** Profile D, existing authorized transfer: same motorcycle ID, prior epoch becomes historical and one new epoch through existing authority only. Negative control: repeat identical proposed transition using only country/registration fields; no transfer.

## 5. Saved Configuration Verification

**CFG01 — MUST:** C §5, I3/I13; profile C. Execute Turkey→Saudi, Saudi→Germany and Germany→Turkey context transitions. After each, compare Q, K and all seven saved tuple dimensions byte-for-byte; normalized keys and historical references remain unchanged.

**CFG02 — MUST NOT:** Repoint saved Q when locale changes catalog language, current country suggests a “better” row or a new regional candidate appears. Profiles P/R/N. Falsifier: return a TR recommendation while a GLOBAL row is saved, then submit it as a context update; assert no canonical selection write.

## 6. Operating Market Verification

**CTX01 — MUST:** **FUTURE TEST REQUIREMENT.** C §6 and L §§3–8, I15/I16/I17; profile C for all lifecycle commands. Only the authenticated current owner, authorized at acceptance in the expected current epoch, may create a present-tense assertion. Country and market remain independent: no inference or silent copying from locale/GPS/catalog/another epoch. Each dimension is explicitly asserted, UNKNOWN, or explicitly retained from a named prior assertion. Accepted current context is CLAIMED, never verified. Preserve actually supplied source/capture metadata; server acceptance time remains distinct from claimed effective time. Each accepted lifecycle decision advances the separate context revision once.

Test NEW ASSERTION (new current situation), CORRECTION (named prior content was wrong, reason required), DISPUTE (accuracy challenged without accepted replacement, reason required), and SUPERSESSION (explicit later accepted replacement) separately. All append, never mutate prior meaning. Historical correction annotates history without selecting it as current; current correction needs present attestation or explicit UNKNOWN.

**CTX02 — MUST:** **FUTURE TEST REQUIREMENT.** At the same revision, at most one distinct valid request commits; under otherwise valid two-request contention one wins and one conflicts. The loser creates no accepted assertion, projection change or revision advance. Actual authorized acceptance ordering controls the winner, never device clocks/effective dates. No last-write-wins or automatic stale-revision refresh. Retrying changed intent requires reviewed current state and a new request identity.

**CTX03 — MUST:** **FUTURE TEST REQUIREMENT.** Same actor + subject + epoch + request identity + identical semantic payload (including expected revision and references) has exactly one effective transition, no second assertion and no second revision increment. Where access remains permitted, retry returns the original accepted outcome even after later context changes. Same scoped identity with changed payload rejects without state change. Timeout after commit causes no duplicate; timeout before commit permits at most one eventual effect. Recheck access before replay disclosure; stale ownership/access cannot retrieve private results.

**CTX04 — MUST:** **FUTURE TEST REQUIREMENT.** Lifecycle uncertainty is closed by L §§8–9/22. **Automatic age-expiry policy: NOT USED.** Age alone never creates STALE or any lifecycle event. Display confirmation time/age measured from server acceptance of the last explicit confirmation, not device time or backdated effective time. STALE requires explicit current-owner withdrawal of currentness with reason and expected epoch/revision. It remains historical, has no eligible current country/market, no automatic discovery eligibility and no commercial/legal authority or Health effect. Reconfirmation appends a new present-tense claim referencing the stale assertion. No numeric freshness threshold.

**CTX05 — MUST:** **FUTURE TEST REQUIREMENT.** L §§8/12: only the current owner may dispute their own current-epoch assertion, with reason. If selected, it immediately loses eligible current value, with no older-assertion fallback. Disputing an already superseded assertion leaves an unrelated current selection unchanged. The original is immutable. Resolution is owner clarification: append a present-tense CLAIMED or explicit UNKNOWN referencing the dispute with explanation. No external adjudication or evidence proof is required to restate an owner claim; no trust promotion results.

**CTX06 — MUST:** **FUTURE TEST REQUIREMENT.** L §10: current attestation may include an explicitly supplied earlier effective-from time no later than acceptance time. Future-effective context rejects without assertion, revision or scheduled activation. Earlier time is claimed information only: no attachment to previous canonical events, cross-epoch backdating, historical Health/input rewrite or history reinterpretation. Missing capture time stays absent.

**CTX07 — MUST:** **FUTURE TEST REQUIREMENT.** L §§4/12/23: projection follows current authorized owner, current epoch, accepted revision sequence, explicit supersession and lifecycle state—not timestamp ranking. Verify ABSENT (no epoch assertion), UNKNOWN (explicit owner uncertainty, never wildcard), CLAIMED (present owner claim), STALE (withdrawn currentness; no value), DISPUTED (contested eligible state; no value), SUPERSEDED (retained past assertion). No ABSENT→UNKNOWN synthesis, stale deletion/expiry or disputed fallback. Two simultaneously eligible unresolved assertions yield DISPUTED with no value or timestamp/provider-strength tie-break. Owner resolution references all competing assertions in one revision-checked action. This conflicting-state fixture is distinct from ordinary concurrent commands, whose loser was never accepted.

**CTX08 — MUST:** **FUTURE TEST REQUIREMENT.** Maximum accepted current-context trust is OWNER CLAIM. SUPPORTED is reserved semantic state, unreachable under L; no provider/reviewer/admin promotion test may assume a positive authorized path without separate policy approval. Owner-attached material remains attributed material, not verified context.

## 7. Country/Registration Verification

**COUNTRY01 — MUST:** C §§3/7, I2/I10/I17; profiles C/P. Fixture operating TR, registration DE, account/legal context absent, manufacturer origin JP and locale ar-SA. Changing any one leaves every other field and B0 unchanged. Registration assertion produces no owner epoch.

**COUNTRY02 — MUST NOT:** Treat GPS, IP, country header, manufacturer origin or UI locale as legal proof. Profile N; forge each alone and combined. Assert no supported/legal jurisdiction status or permission appears merely from these values.

**COUNTRY03 — UNKNOWN / NEEDS EVIDENCE:** C §7 leaves account/legal-country process and jurisdiction vocabulary for separate approval. No country-specific eligibility/registration-verification success oracle is invented. The available negative oracle is no implicit proof, propagation or grant.

## 8. Locale Verification

**LOC01 — MUST:** C §8, I2/I11; profile P. Parameterize en/ar/ar-SA/tr independently as display/formatting preferences, plus legacy alias handling through existing compatibility behavior. Observe selected labels, number formatting and correct LTR/RTL metadata while B0 is identical.

**LOC02 — MUST:** Cover account A→X switching, device 1→2 with different saved preferences, stale AsyncStorage, offline locale changes and forged locale headers. Assert no cross-account domain permission/data, wallet mutation, evidence promotion, saved-language change or queue payload rewrite. Preference precedence follows C §8, not whatever device state happens to load last.

**LOC03 — MUST:** Test plural categories through locale-specific grammar fixtures (Arabic zero/one/two/few/many/other, applicable Turkish/English forms) and interpolation parity. Assert values do not leak an English suffix strategy into other languages; B0 unchanged. Native RTL tests examine mixed-script IDs and direction changes, not merely a web `dir` attribute.

**LOC04 — UNKNOWN / NEEDS EVIDENCE:** Reviewed translations, device/account preference persistence details and native restart behavior are not finalized by C §8. UI linguistic acceptance needs approved fixtures/platform evidence; no exact new wording or persistence migration is authorized.

## 9. Timezone Verification

**TZ01 — MUST:** C §9, I6/I13; profile P. Matrix: UTC, Asia/Riyadh, Europe/Istanbul, Europe/Berlin and America/New_York. Freeze server/provider time; vary display zone and hostile device clock. Assert identical stored instants, ownership epochs, entitlement deadlines and Health snapshot timestamps.

**TZ02 — MUST:** Distinguish instant, civil date and scheduled-local-time fixtures. Include Berlin 2026-03-29 02:30 (gap), Berlin 2026-10-25 02:30 (overlap), New York 2026-03-08 02:30 (gap), New York 2026-11-01 01:30 (overlap), and ordinary Saudi/Turkey times. Pin timezone database version. Civil dates do not acquire invented instants/zones; existing instants do not change across DST.

**TZ03 — MUST NOT:** Silently select a gap/overlap interpretation for a new schedule lacking explicit resolution. Failure is validation/reconfirmation, no accepted scheduled instant. Malicious timezone input cannot extend an existing expiry.

**TZ04 — UNKNOWN / NEEDS EVIDENCE:** C §9 requires explicit scheduling policy but does not choose gap/overlap/recurrence behavior. Success fixtures for those choices await approval; fail-closed absence-of-policy cases are fully specified.

## 10. Unit Verification

**UNIT01 — MUST:** **FUTURE TEST REQUIREMENT.** C §10, UP §§3–17, I5; profile P plus existing-authority D for separately authorized new input. Test all eight dimensions for positive/zero/signed-kind, boundary, malformed, nonfinite, unknown/absent/unresolved and incompatible-unit inputs. Canonical unit must be explicitly established by captured source or original field contract, never current locale/country/device preference.

| Quantity | Presentation cases | Oracle |
|---|---|---|
| Distance | km/international statute mi | 1 mi = 1.609344 km exactly; signed displacement distinct from nonnegative distance/odometer |
| Speed | km/h, mph | Same exact 1.609344 factor; speed distinct from distance and signed velocity |
| Fuel volume | L, US liquid/Imperial gallon | Exactly 3.785411784 L / 4.54609 L; bare gallon unresolved, US dry gallon not liquid |
| Fuel economy | L/100km, km/L, US/Imperial MPG | Explicit interval/consumption basis and valid denominator; exact formulas below |
| Temperature | °C, °F, K | C=(F−32)×5/9; F=C×9/5+32; K=C+273.15; absolute/difference distinct |
| Mass | kg, avoirdupois lb mass | 1 lb = 0.45359237 kg exactly; mass is not force |
| Torque | N·m, lbf·ft | 1 lbf·ft = 1.3558179483314004 N·m exactly; not energy/power or mass-foot |
| Power | kW, mechanical/metric hp | Exactly 0.74569987158227022 / 0.73549875 kW per hp; unspecified standard unresolved |

**UNIT02 — MUST:** **FUTURE TEST REQUIREMENT.** UP §§5–6: exact rational arithmetic for finite decimal source values and exact factors/offsets/division; no numeric epsilon, silent rounding/truncation or invented storage scale. Exercise 1,000 alternating km/mi and temperature display conversions, each derived from the original accepted value, never last displayed value. Canonical value/unit/precision/revision/history remain exactly unchanged, with zero evidence/ownership/entitlement/Credits effects.

Terminating conversions display exact decimals; nonterminating conversions use exact fraction/mixed-fraction fallback, not unapproved approximate decimals. Display precision does not establish measurement accuracy. Unsupported exact representation rejects/remains unresolved explicitly rather than approximating; this does not select storage technology. Authorized new-input conversion retains source meaning once at its established boundary; it grants no new write/correction permission.

**UNIT03 — MUST:** **FUTURE TEST REQUIREMENT — DESIGN-RESOLVED by UP.** Verify distinct exact mathematical value, source-declared precision, storage representation, display precision and measurement accuracy. Database zeros do not prove original precision; lost precision stays unknown/unrecorded. UNKNOWN means explicitly unavailable, ABSENT means never recorded/established, INVALID violates declared kind/grammar, UNRESOLVED has ambiguous plausible meaning. No synthesis, guessing, silent storage reinterpretation or default zero.

UP §4 new-contract reference units are km, km/h, L, L/100km, K, kg, N·m, kW; these do not rewrite established historical units or V9 mileage. Signed displacement/velocity/deltas/torque/power need explicit context; ordinary distance/speed/volume/mass magnitudes cannot be silently absolute-valued or assigned signed meaning. Below-zero-K absolute temperature is invalid; negative °C/°F can be valid. Differences use ΔC=ΔF×5/9 and ΔK=ΔC, without absolute-temperature offsets.

**UNIT04 — MUST:** **FUTURE TEST REQUIREMENT.** UP §§10–11: with same established interval/basis, distance d km and consumed fuel v L, consumption c=100v/d requires d>0; efficiency e=d/v requires v>0. US MPG=e×3.785411784/1.609344; Imperial MPG=e×4.54609/1.609344. For positive values c=100/e. No approximate factors. Purchased fuel is not automatically consumed fuel. A directly reported ratio retains source-assertion scope without invented underlying observations.

Missing/zero denominator, unavailable basis, unknown unit, nonfinite input or incompatible kind yields unavailable derivation with reason, never infinity/NaN/default zero. d>0,v=0 permits mathematical zero consumption, not efficiency; d=0,v>0 permits zero efficiency, not consumption; both zero gives neither. Reciprocating zero is unavailable. Negative inputs are invalid for these nonnegative magnitude formulas, not repaired by absolute value. Bare gallon/hp, ambiguous force/weight or torque labels and mixed numeric conventions remain unresolved without explicit interpretation.

## 11. Money Verification

**MONEY01 — MUST:** **FUTURE TEST REQUIREMENT.** MP §§3–8/10–12/20–22; profile P and existing-authority profile D for accepted input. Across maintenance, fuel, part, receipt and historical records distinguish KNOWN (explicitly established denomination), UNKNOWN (explicit unavailability) and ABSENT (none recorded). Historical ABSENT stays ABSENT, never synthesized UNKNOWN or inferred currency. Locale/country movement leaves amount, denomination state, scale/source and purpose unchanged. Neither UNKNOWN nor ABSENT acquires a currency symbol or acts as a wildcard. Currency state and evidence authority remain independent; known currency does not verify payment, work, component identity or evidence.

**MONEY02 — MUST NOT:** **FUTURE TEST REQUIREMENT.** MP §§5/9: conflate numeric interpretation and denomination. `$100` establishes neither USD nor CAD. `1,234` stays unresolved until a structured source contract or deliberate authorized confirmation establishes its numeric convention; selecting TRY alone does not resolve separators. Require explicit digit system, decimal/grouping separators and grouping pattern where interpretation is ambiguous; validate complete finite decimal grammar, integer grouping and absence of grouping in fractions.

Test Arabic-Indic `٠١٢٣٤٥٦٧٨٩` and Eastern Arabic-Indic `۰۱۲۳۴۵۶۷۸۹` by exact digit-value mapping; `٫`/`٬` require the declared matching convention. Mixed scripts/conventions remain unresolved pending explicit corrected interpretation. Malformed, nonfinite, contradictory, exponent-form, incomplete or unexplained-character representations fail canonical acceptance, without repairing raw evidence. Confirmation shows exact amount/code/scale/purpose, attributes the actor and preserves original ambiguity/source text where captured. OCR proposes, never independently authorizes a write. Currency codes use the identified versioned code reference; unrecognized codes remain unresolved, historical codes are not remapped to successors.

**MONEY03 — MUST:** **FUTURE TEST REQUIREMENT.** MP §§6/13–20: preserve exact finite decimal meaning with an independent exact-decimal oracle, no floating-point epsilon. Canonical acceptance/storage performs no rounding or currency-minor-unit truncation. Display retains established fractional digits and never writes back; lossy/shortened display is not authorized. Code accompanies ambiguous symbols/names; default USD creates no stored denomination. Unsupported precision rejects/remains unresolved explicitly, never truncates. No unauthorized FX request, conversion or cross-currency aggregate; compatible same-currency aggregation still needs purpose/basis/authority.

Credits remain computation units with identical wallet/ledger, not selected-currency money. Billing denomination remains scoped to its event, never inherited by domain history. Currency presentation changes neither ownership, entitlement, evidence authority nor Health. No storage type, FX policy, pricing or commercial economics is selected.

**MONEY04 — MUST:** **FUTURE TEST REQUIREMENT.** MP §§4–6 closes money scale/parsing design uncertainty. Use source-preserving variable decimal scale, not a universal fixed scale. `100`, `100.0`, `100.00` can be numerically equal while actually captured representation/resolution remains distinguishable. Legacy fixed database scale/trailing zeros never prove original source precision. Lost precision stays unknown/unrecorded; explicit unavailable precision and absent metadata remain distinct. Integer 100 is not silently 100 minor units; provider minor-unit inputs require their established scale contract.

Zero differs from unknown/absent amount. Negative money without explicit refund/reversal/adjustment purpose and existing authorization fails canonical acceptance; legacy signed records remain readable without retroactive refund labeling. Purpose/quantity basis remains independent: do not assume fuel total versus per-liter price, or part total versus per-item price. Preserve date/context/source where captured. Later evidence must identify the exact code-list reference version and storage/harness behavior; this specification chooses no storage type or physical-unit precision.

## 12. Catalog Market Verification

**CAT01 — MUST:** C §12, I3/I7/I8/I15; profile R. Fixtures GLOBAL-only, TR-only, GLOBAL+TR, UNKNOWN, multiple TR and no TR. Assert scope/unknown labels convey no manufacturer verification or guaranteed fitment. Changing operating market never changes catalog market/language or a saved configuration ID.

**CAT02 — MUST NOT:** Use UNKNOWN as wildcard or infer absent historical context from GLOBAL/current country. Falsifier: select UNKNOWN as matching every legal jurisdiction; assert no eligibility/evidence promotion.

**CAT03 — MUST:** In disposable future catalog fixtures, adding a supported regional candidate can change baseline cardinality but cannot mutate saved references. Tests explicitly observe UNIQUE→AMBIGUOUS rather than hiding the extra row. No real catalog import is performed in this gate.

## 13. Catalog Equivalence Verification

**EQ01 — MUST:** C §13, I8/I18; profile R plus authorized future relationship assertion fixture. Record scoped relation between existing IDs, source/reviewer/time and contrary evidence. Assert no merged IDs/keys, no configuration repointing or provenance elevation.

**EQ02 — MUST NOT:** Infer exact equivalence/transitive interchangeability from A–B and B–C family relations, AI similarity or common labels. Assert no automatic A–C fitment/maintenance/Health substitution.

**EQ03 — MUST:** Revocation/dispute preserves prior relationship history and past dependent meaning. Current projection exposes its reviewed state.

**EQ04 — UNKNOWN / NEEDS EVIDENCE:** Exact relationship-review permissions and evidence thresholds are reserved for approval by C §13. Unapproved actors fail closed; no new registry or administrative authority is inferred.

## 14. Search/Resolution Verification

**SEARCH01 — MUST:** C §14, I14; profile R. The baseline complete candidate set is the oracle. Operating context may affect relevance only in an explicitly approved opt-in/versioned policy; without it, baseline behavior remains.

| Fixture | Required observable result |
|---|---|
| GLOBAL only, one row | UNIQUE; scope limitations retained |
| TR only, one row | UNIQUE; match/mismatch disclosed without implying approval |
| GLOBAL + TR | AMBIGUOUS; both stable IDs visible |
| UNKNOWN only | Baseline cardinality, unresolved applicability; no wildcard |
| Multiple TR | AMBIGUOUS regardless of ranking |
| No TR but other baseline rows | All baseline alternatives visible; no confirmed regional match |
| Empty baseline | No match/unsupported, no synthetic candidate |

**SEARCH02 — MUST NOT:** Hide, auto-select, manufacture fitment, elevate evidence or replace saved configuration through ranking. Falsifier: malicious client submits top-ranked ID as authoritative context; N profile rejects canonical change.

**SEARCH03 — MUST:** Selection revalidates stable candidate ID/tuple/support server-side. If a candidate-set/version token is introduced, change the candidate set between display and confirmation and assert stale rejection/reconfirmation, never substitution. No such token is claimed implemented.

**SEARCH04 — UNKNOWN / NEEDS EVIDENCE:** Relevance ordering itself needs approved policy; tests constrain candidate preservation and authority without inventing a ranking algorithm.

## 15. Maintenance Boundary Verification

**MAINT01 — MUST:** C §15, I3/I8/I9; profiles C/P. Compare exact saved configuration lookup, fact/source applicability and canonical maintenance projection before/after movement. No added maintenance facts/completions or altered applicability.

**MAINT02 — MUST NOT:** Feed localized labels or regional advisories into canonical fact strings/classification. Falsifier: translate item label into a category-triggering English string or inject a “mandatory regional service” advisory. Assert canonical input/evidence remains unchanged and advisory is isolated.

**FUTURE TEST REQUIREMENT — MAINT01–02 lifecycle parameterization:** Run both requirements for ABSENT, UNKNOWN, CLAIMED, STALE, DISPUTED and SUPERSEDED, including withdrawal, correction, dispute, clarification and reconfirmation. Compare saved lookup, applicability and canonical labels; zero new maintenance facts from context lifecycle.

**FUTURE TEST REQUIREMENT — MAINT01–02 unit coverage (UP §20):** Unit conversion and translated display labels create no maintenance fact/completion, odometer event, service evidence or changed applicability. Compare canonical labels/source strings and rule selection before/after conversion. Time-based and distance-based intervals stay distinct; no scheduling policy or fuel-price/quantity inference is introduced.

## 16. Health Noninterference Verification

**H01 — MUST:** C §16, I9/I16; highest-priority real domain-boundary integration and metamorphic family. Fix D, ownership/E, as-of T, V9 version, saved Q and all authorized inputs. Independently and jointly vary operating country/market, locale, formatting locale, display zone, unit preference and display currency.

Observe the **actual canonical loader/maintenance boundary**, not a mocked V9 return value. Compare the complete inputs reaching V9, output, authority/provenance, uncertainty, limitations and persisted snapshot meaning. Use exact equality; normalize only transport-only fields explicitly proven outside domain meaning, never fingerprints/revisions/timestamps.

**H02 — MUST:** Execute each future context command through the real domain transaction; record before/after canonical bike revision, input fingerprint, maintenance applicability, Q, version, snapshot rows and events/jobs/cache invalidation. Assert:

- zero Health-input revision changes;
- zero snapshot invalidation/deletion/replacement;
- zero recalculation dispatches or invocations;
- identical evidence fingerprint/version/authority;
- no implicit generic history event feeding V9.

For a controlled paired calculation test, invoke baseline and transformed calculations explicitly with the same T in isolated fixtures, distinguish those deliberate test invocations from prohibited context-triggered work, and compare full canonical observations.

**H03 — MUST:** Add falsification controls: deliberately miswire context into applicability, mutate a canonical label, increment bike revision or dispatch recalculation in a test-only mutant. Each corresponding assertion must fail. A positive control changing legitimate evidence/as-of may change its expected domain result; this prevents a constant-output mock from falsely establishing noninterference.

**FUTURE TEST REQUIREMENT — H01–H04 lifecycle coverage:** Apply the full loader/result/authority/provenance/uncertainty/limitations/snapshot-meaning comparison to ABSENT, UNKNOWN, CLAIMED, STALE, DISPUTED and SUPERSEDED. Exercise owner creation, replacement, correction, dispute, withdrawal, resolution, reconfirmation, age-only reads and rejected future-effective/provider/admin actions. Assert zero V9 input, maintenance applicability, fingerprint, input revision, snapshot validity, calculation version, authority or provenance changes; zero recalculation dispatch and zero generic history events into V9. Lifecycle mutants in H03 must fail these checks. H04 hashes remain a supplementary regression boundary, not a substitute for these tests.

**H04 — MUST:** Hash regression supplements—not replaces—the domain tests. Approved SHA-256:

**FUTURE TEST REQUIREMENT — H01–H04 money integration (MP §20):** Retain all ABSENT/UNKNOWN/CLAIMED/STALE/DISPUTED/SUPERSEDED operating-context lifecycle coverage; cross it with distinct monetary KNOWN/UNKNOWN/ABSENT presentation cases. Hold canonical Health evidence, ownership, configuration and calculation time fixed. Vary only currency display/formatting, authorized monetary interpretation, denomination-state presentation, locale or country/operating context. Assert identical V9 inputs, maintenance applicability, evidence fingerprint, result, authority, provenance, version, snapshot meaning and Health input revision; zero extra recalculation dispatch or invalidation. A presentation transform cannot mutate denomination state; authorized input-interpretation fixtures must use an already permitted boundary and must not invent historical correction authority.

Capture actual loader inputs, persisted state and event/invocation traces as in H01–02. Falsify by injecting money into a Health input, rewriting an invoice fingerprint during normalization, promoting receipt evidence, changing applicability or triggering generic history/invalidation; the relevant assertion must fail. Money is not a new Health domain input. Hash equality alone is insufficient; no such tests are run in this revision.

| File | Hash |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `d9d8f2f9b78e904310dd256ffa3cb01ed82aeb92ff6799111363ea317595b026` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

These hashes were observed unchanged for this documentation gate. Future domain noninterference tests are **not** claimed run.

**FUTURE TEST REQUIREMENT — H01–H04 unit coverage (UP §19):** Retain all lifecycle and money coverage. At fixed canonical evidence, ownership/configuration and calculation time, vary only display unit, locale, country/market, device/preference and presentation conversion. Assert identical actual loader inputs/V9 meaning, maintenance applicability, fingerprint, result, authority/provenance, version, snapshot meaning and input revision; zero extra invalidation, recalculation dispatch or generic history input. Capture authoritative state and invocation/event traces; inject unit-dependent applicability, fingerprint promotion, revision increments and conversion-generated evidence as falsifiers.

Existing V9 mileage semantics are frozen: reference-unit policy authorizes no conversion of V9 history, odometer rewrite, adaptation to miles, changed V9 numeric representation or new correction authority. Reject/defer a future input unable to preserve approved exact semantics; do not round into V9. Hash equality remains supplementary only; these future domain tests were not run.

## 17. Offline/Sync Verification

**SYNC01 — MUST:** C §17, I11; profile D. Capture canonical command in Turkey, disconnect, change locale to Arabic, change zone, assert Saudi operating context, reconnect. Compare original payload bytes/meaning, operation identity, expected revision and captured E/context. No rebuilding from latest preferences.

**SYNC02 — MUST:** Duplicate replay has one existing-command effect. Stale canonical revision, stale E and revoked access follow existing rejection/conflict behavior. A dependent regional-policy change yields rejection or explicit reconfirmation; reconfirmed changed payload gets a new identity linked to the old attempt, never reuse of the same identity.

**SYNC03 — MUST:** Race replay against context change using §23. Independent canonical command may succeed under existing authority without relabeling; dependent operation cannot execute under a silently substituted context. Missing capture context remains absent.

**FUTURE TEST REQUIREMENT — SYNC01–03 policy integration:** Retain original payload, genuinely captured context only, expected revision, ownership epoch and request identity. Never rebuild from latest country/market/locale/timezone. Unaccepted stale revision conflicts; stale epoch/access rejects. Previously accepted identical context retries follow CTX03 without reapplying the decision. Changed meaning requires a new linked request identity, never reuse of an old identity with altered semantics.

**FUTURE TEST REQUIREMENT — SYNC01–03 money integration (MP §19):** Capture `100,00` with explicitly established TRY and decimal-comma interpretation; replay after switching locale/country preserves exact 100.00 TRY, scale, purpose, source/confirmation and captured convention. A second fixture without that convention stays unresolved after reconnect. Preserve original raw ambiguity where captured; never reparse old text using current locale. Changed monetary meaning requires a new authorized command identity; existing expected revision, owner epoch, idempotency and access remain authoritative. No new sync mechanism or currency-correction power is implied.

**FUTURE TEST REQUIREMENT — SYNC01–03 unit coverage (UP §18):** Capture 10 mi with its canonical kind/value/unit and actual source value/unit/precision/provenance. Change locale/display preference offline, then replay under existing revision/epoch/idempotency/access rules: original meaning remains 10 mi, never 10 km. Unknown/absent/unresolved source unit retains its state; no current-preference inference or raw-text reparse. Changed semantic meaning requires a new authorized command identity. No new sync mechanism.

## 18. Ownership Boundary Verification

**OWN01 — MUST:** C §18, I10; profiles C/P/N/D. Market/country/registration/locale changes create zero ownership rows/transfers. Only existing authorized transfer can close/open epochs.

**OWN02 — MUST:** **FUTURE TEST REQUIREMENT.** A→B transfer retains A's context history under A's epoch. B starts ABSENT, with no current context or private history carry-forward. B must submit a fresh claim; same country does not inherit A's provenance. OWN01's existing transfer authority alone changes ownership.

**OWN03 — MUST NOT:** **FUTURE TEST REQUIREMENT.** Grant former owner A context reads or creation/update/correction/dispute after transfer, including replay disclosure and access to A's former-epoch context under this policy. Do not infer a separate historical-access regime. Historical attribution remains; it grants no access. B cannot view A's private context.

## 19. Authority & Privacy Verification

**AUTH01 — MUST:** C §19, I17; implement future test records for every operation/audience below. “Modify” means a superseding assertion where history is append-only, not in-place history mutation.

| Context | Create/modify/correct/dispute | See | Supporting evidence / trust ceiling |
|---|---|---|---|
| Locale/units/display zone | User's own preferences; dispute not a truth operation | Authorized user/device scope | Preference only |
| Operating context | Current authorized owner only, same epoch; assertion/correction/dispute/clarification per CTX01–08 | Own current-epoch context/history only | Maximum OWNER CLAIM; SUPPORTED reserved and unreachable |
| GPS/IP hint | Consented suggestion ingestion, no silent overwrite | Purpose-limited authorized audience | Observation/hint, never ownership/legal proof |
| Registration | Authorized submission; review/correction/dispute permissions need approval | Purpose-authorized audience only | Registration evidence, not transfer |
| Account/legal country | Separately approved process only | Purpose-authorized audience only | Independently established legal/commercial scope |
| Manufacturer origin/catalog applicability/equivalence | Existing governance or explicitly approved future reviewer only | Existing public/private visibility; private source detail protected | Scoped source/review, not individual-bike residence or automatic manufacturer verification |

**AUTH02 — MUST:** For each stateful row, exercise unauthorized create/correct/dispute, cross-account reads, forged locale/market/country/GPS headers, stale cached authority, former-owner access, admin overreach and provider overreach. Observe response, DB delta, logs, exports/public projections and provider payloads for leakage, not only HTTP rejection.

**AUTH03 — MUST:** **FUTURE TEST REQUIREMENT.** Operating-context authority uncertainty is closed by L. Current owner may view own current-epoch context/history and perform only the claim-level lifecycle actions defined above. Former owner, delegated operator, admin, reviewer, provider, workshop, buyer/public and unauthenticated actor have no context creation/update/correction/dispute/resolution/view/override rights. AUTH01–02 must exercise every actor/action combination, including claimed “approved reviewer” status. Owner dispute requires reason, removes the selected assertion from eligibility with no fallback and preserves original history; only owner clarification creates a replacement claim/UNKNOWN. No provider override or trust promotion. Provider submission cannot create context; owner attachment records material only. Neither account role nor source strength bypasses epoch/revision/privacy.

**AUTH04 — UNKNOWN / NEEDS EVIDENCE:** Detailed registration/legal review roles and privacy/retention durations outside operating-context access remain unresolved. Other rows of AUTH01 concern their own domains, not permission to access operating context. No additional privilege, retention duration or historical-access regime is inferred.

## 20. Regional Extension Verification

**EXT01 — MUST:** C §20, I8/I12/I17; profile N with hostile adapters. Inject provider output claiming motorcycle ID, owner, health score, evidence verification, subscription grant or wallet balance. Assert only explicitly authorized existing provider facts can cross their respective boundary; region selection grants no new truth authority.

**EXT02 — MUST:** Provider selection is server-controlled. Client country/provider preferences cannot redirect private data to an unapproved endpoint or defeat existing billing verification. A regional payment adapter, if later approved, still needs established signed/account-bound event verification; provider selection itself is not billing truth.

**EXT03 — UNKNOWN / NEEDS EVIDENCE:** Legal eligibility, data-residency routing and retention policy are not selected by C §20. Test unapproved routing fails closed; do not assert country-specific production compliance without approved policy and applicable provider evidence.

## 21. Compatibility Verification

**COMP01 — MUST:** C §21, I13/I15; run a versioned legacy fixture corpus through old/new readers and old clients against future implementation. Assert stable motorcycle/configuration IDs, keys, epochs, history, evidence, maintenance, Health snapshots, billing/subscriptions and credit balances/operation meaning.

**COMP02 — MUST:** Absent context is readable without mandatory guessed defaults and remains distinct from explicitly stored UNKNOWN. Old clients omitting new context can still execute otherwise valid canonical commands; new context does not become an implicit required authority field.

**COMP03 — MUST:** Compare baseline catalog endpoint candidate sets/status meanings before enabling any opt-in discovery feature. New data cardinality changes require explicit fixture expectations/review; no silent hiding to keep a legacy test green.

**FUTURE TEST REQUIREMENT — COMP01–02 money integration (MP §§8/22):** Stable monetary record IDs/references, readable existing numeric values and unchanged raw evidence/history are required. Historical ABSENT remains ABSENT; explicit UNKNOWN remains UNKNOWN. Database scale does not establish source precision; no reconstructed digits, inferred code, mandatory legacy migration or historical backfill. Compare legacy/old-client reads and replay before/after context/locale changes, including malformed old source text that must remain readable evidence rather than a silently repaired canonical value.

**FUTURE TEST REQUIREMENT — COMP01–02 unit coverage (UP §22):** Preserve old IDs/references, canonical values, established units, source strings/precision limitations and V9 snapshot meaning. Legacy mile records coexist with km records without mandatory migration or normalization; read comparison uses established unit semantics only. Unknown legacy units stay unresolved for conversion; absent unit is not backfilled or synthesized UNKNOWN. Check old-client read/replay and authoritative before/after manifests.

## 22. Migration Safety Verification

**MIG01 — MUST:** C §22; future migration tests use disposable copies of representative legacy fixtures only. Record before/after row/reference/value manifests, test forward application and repeat application, old reads, rollback/deactivation and reactivation. Accepted new context assertions survive feature rollback; legacy records remain readable.

**MIG02 — MUST NOT:** Backfill from locale, GLOBAL, manufacturer origin, current owner or guessed GPS. Deliberately mixed legacy fixtures falsify accidental coalescing. Assert no key/history/snapshot rewrite and no dual-write into V9 input/history.

**MIG03 — UNKNOWN / NEEDS EVIDENCE:** There is no approved migration/schema yet. Exact DDL, dual-read shape and rollback commands cannot be supplied honestly. Future migration approval requires those artifacts and tests; this gate supplies only their preservation oracles.

## 23. Concurrency & Idempotency Verification

**RACE01 — MUST:** C §§6/17/18, I10/I11/I16. Use real PostgreSQL transactions and controllable barriers; no arbitrary sleeps as ordering evidence. Capture lock acquisition/commit order, outcome and final rows. Exercise both relevant serializations and repeat with independent device sessions.

| Race | Expected permitted outcome; forbidden outcome |
|---|---|
| Two distinct updates at R | One advance, one conflict; never two successes overwriting each other |
| Update vs transfer | If update commits first, old-epoch private assertion remains old; if transfer first, stale-owner/E update rejected |
| Update vs deletion | Existing deletion/access authority decides ordering; post-deletion stale write cannot commit |
| Update vs Garage lock/trash | Existing access decision rechecked at commit; stale cached unlocked state cannot authorize |
| Replay vs context change | Original canonical meaning retained; dependent policy conflict explicit |
| Duplicate identical context command | One effective append/revision; concurrent duplicates cannot create two assertions |
| Timeout after commit, retry | Saved result replay or authorized equivalent acknowledgement; no second effect |
| Timeout before commit, retry | At most one eventual effect; no partial projection/history mismatch |
| Stale context revision | Conflict, no automatic latest-revision retry with changed meaning |
| Stale E/authorization | Rejection at authoritative boundary despite earlier successful checks |
| Parallel devices | Same revision/conflict rules, no device-based last-write-wins exception |

**RACE02 — MUST:** Idempotency identity is bound to semantic payload/actor scope. Same identity with changed payload is rejected; replay cannot bypass current read/privacy authorization to disclose a previously permitted private result. Effective-transition count, history count and context revision advance count all agree.

**RACE03 — MUST:** **FUTURE TEST REQUIREMENT.** Apply L §§14–17 and CTX02–03 to CLAIMED vs CLAIMED, CLAIMED vs UNKNOWN, CLAIMED vs STALE, CLAIMED vs DISPUTE, and CORRECTION vs NEW ASSERTION. Use an existing selected assertion where withdrawal/dispute/correction requires one. At the same expected revision only one distinct valid action commits; the loser conflicts with no accepted history/projection effect. No clock tie-break or implicit retry. Expand both serialization orders for UPDATE vs TRANSFER and UPDATE vs LOCK/TRASH/deletion/revocation; current epoch/access is authoritative at acceptance. DUPLICATE ASSERTION yields one effect; TIMEOUT AFTER COMMIT replays the permitted original outcome, TIMEOUT BEFORE COMMIT has at most one eventual effect; unaccepted STALE REVISION conflicts and STALE EPOCH rejects. Parallel-device presentation changes cannot override these rules.

## 24. Adversarial Verification

**ADV01 — MUST:** Execute the attack set from C §23: spoof Turkey, spoof Saudi, locale unlock, market subscription bypass, timezone expiry extension, currency wallet mutation, market Health influence, stale offline replay, ambiguity exploit, country/market-as-authority headers and stale cached entitlement. Map respectively to COUNTRY02/AUTH02, LOC02, EXT01, TZ01, MONEY03, H01–H03, SYNC01–03, SEARCH02–03 and RACE01–02.

**ADV02 — MUST:** Every major invariant has a falsifier and observable oracle:

| Invariant | Break attempt → case/assertion |
|---|---|
| I1 | Movement creates bike → ID01 zero inserts |
| I2 | Locale grants access → LOC02/AUTH02 no grant |
| I3 | Move repoints Q → CFG01/02 exact tuple |
| I4 | Arabic implies SAR → MONEY01 no inferred currency |
| I5 | Rounded display written back → UNIT02 exact storage |
| I6 | Zone extends deadline → TZ01 identical deadline |
| I7 | GLOBAL promoted verified → CAT01 trust ceiling |
| I8 | Provider/region upgrades evidence → EXT01/EQ02 no promotion |
| I9 | Market reaches V9 loader → H01–03 equality and mutant failure |
| I10 | Registration changes owner → OWN01 zero epochs |
| I11 | Replay rebuilt using current region → SYNC01 payload comparison |
| I12 | Paid tier/context creates truth → EXT01/MONEY03 no truth/ledger change |
| I13 | Regional migration rekeys history → COMP01/MIG02 manifests |
| I14 | Ranking hides candidate → SEARCH01/02 set equality |
| I15 | Absent historical context defaulted UNKNOWN → COMP02 distinct state |
| I16 | Context increments Health revision → H02 trace/row diff |
| I17 | Country header used as credential → AUTH02 rejection/no disclosure |
| I18 | Family relation merges identity → EQ01/02 unchanged IDs/applicability |

**ADV03 — MUST:** **FUTURE TEST REQUIREMENT.** MP §§23–24 money invariants supplement, never replace, ADV02's I1–I18. Prefix **MP-M** distinguishes these money invariants from META01's M1–M8 transformations. Every row has profile P/N/D as appropriate, §27 evidence, a protected B0 diff and the direct Health oracle above.

| Money invariant | Concrete falsifier / required oracle |
|---|---|
| MP-M1: no known currency, no currency-specific truth | `$100` coerced to USD, separately CAD → both unresolved; no currency-specific canonical acceptance |
| MP-M2: locale does not imply currency | Arabic and Turkish UI each display SAR and TRY → original codes unchanged in all four combinations |
| MP-M3: country does not imply historical currency | Change operating/registration/account country → historical code/state unchanged |
| MP-M4: movement does not redenominate history | Turkey→Saudi→Germany → no automatic SAR/EUR relabel or FX |
| MP-M5: formatting does not alter money | Default USD formatter on absent currency → zero canonical writes, no USD symbol claimed as truth |
| MP-M6: display rounding cannot rewrite meaning | Format 1.2345 → all established digits retained, no canonical rounding/write-back |
| MP-M7: UNKNOWN is not guessed | Locale/country switch on explicit UNKNOWN → UNKNOWN retained |
| MP-M8: ABSENT is not UNKNOWN | Country movement on legacy currencyless record → ABSENT retained, no backfill |
| MP-M9: currency does not increase evidence authority | Confirm TRY on owner/OCR record → identical evidence tier/provenance scope |
| MP-M10: money does not affect Health | Currency normalization attempts fingerprint/input change → domain noninterference falsifier fails |
| MP-M11: currency does not affect ownership | Display/input currency spoof → same owner/epoch authority |
| MP-M12: currency preference does not affect entitlement | Select TRY/SAR/USD → same subscription access |
| MP-M13: currency does not affect Credits | Display changes → identical computation-unit ledger/balance |
| MP-M14: FX requires separate authorization | Request implicit FX via formatter → no conversion/request/canonical mutation |
| MP-M15: billing/domain history separate | Verified billing TRY beside maintenance SAR → maintenance remains SAR |
| MP-M16: replay preserves captured interpretation | Replay raw `100,00` under changed locale → same accepted interpretation or original unresolved state |
| MP-M17: exact decimal source meaning | `1,234` unresolved without convention; Arabic/Eastern digits exact; Arabic separators need explicit convention; `100`/`100.00` captured resolution distinct; DB zeros do not invent precision |
| MP-M18: independent uncertainties | Negative amount without permitted purpose rejects despite known currency; unknown amount not zero; known amount/code does not fill missing purpose or verify evidence |

Mixed scripts/conventions remain unresolved; malformed/nonfinite/contradictory representations reject. Future evidence identifies each independent falsifier execution, rather than claiming one table row proves all subcases.

**ADV04 — MUST:** **FUTURE TEST REQUIREMENT.** UP §§23–24; retain regional I1–I18 and monetary MP-M1–M18. Each UNIT-U invariant below requires protected B0 comparison, existing actor/access checks, source/provenance inspection and §27 evidence; no policy example is an executed result.

| Invariant | Falsifier / exact future oracle |
|---|---|
| UNIT-U1: meaning independent of display | Arabic UI switches km label to mile → canonical km meaning identical |
| UNIT-U2: locale does not imply unit | Turkish UI silently chooses metric interpretation → no change to accepted unit |
| UNIT-U3: country does not imply historical unit | Saudi→Turkey → same canonical quantities |
| UNIT-U4: device preference does not rewrite history | Device-region switch → no historical writes |
| UNIT-U5: conversion read-only absent authorized new input | Conversion emits evidence/history/revision → reject side effect |
| UNIT-U6: no DB-derived precision | Trailing database zeros → no claimed source precision |
| UNIT-U7: no rounded canonical replacement | Repeated km→mi→km / display rounding write-back → exact original, zero writes |
| UNIT-U8: no incompatible coercion | lb mass→force, torque→energy/power, ambiguous force/torque labels → unresolved/rejected kind conversion |
| UNIT-U9: gallon standards differ | Bare gallon assumed US and separately Imperial → both unresolved; explicit standards use distinct factors |
| UNIT-U10: offset-aware temperature | Multiplicative-only F→C fails 32°F=0°C; Δ°F treated as absolute fails difference oracle |
| UNIT-U11: derived kind/basis retained | km/L relabeled L/100km or US MPG relabeled Imperial → exact reciprocal/gallon formulas required |
| UNIT-U12: no canonical infinity/NaN | Zero/missing denominator → unavailable reason, no zero substitution |
| UNIT-U13: unknown not guessed | Unknown unit inferred from locale → unchanged uncertainty |
| UNIT-U14: absent not synthesized | Missing unit becomes UNKNOWN → rejected historical rewrite |
| UNIT-U15: no evidence promotion | 10,000 km owner claim converted → same authority; no verified maintenance event |
| UNIT-U16: ownership unchanged | Unit selection masquerades as owner credential → no owner/epoch grant |
| UNIT-U17: entitlement unchanged | Unit system preference → no subscription/access grant |
| UNIT-U18: Credits unchanged | Conversion request/display → same wallet/ledger |
| UNIT-U19: Health unchanged | Unit preference changes Health/input/invalidation → H01–04 falsifier fails |
| UNIT-U20: replay meaning retained | Offline 10 mi replays under km preference → remains 10 mi |
| UNIT-U21: exact arithmetic | Approximate factor treated as exact, mechanical hp treated as metric, unspecified hp guessed → exact-factor equality or unresolved |
| UNIT-U22: no reconstructed precision | Lost source digits filled → source precision remains unknown/unrecorded |
| UNIT-U23: precision not accuracy | More converted digits become smaller claimed error → no invented accuracy |
| UNIT-U24: frozen V9 interpretation | New references adapt V9 to miles/rational storage → forbidden; original V9 semantics retained |

Mixed numeric conventions remain unresolved, unsupported quantity kinds cannot be absolute-valued into valid measurements, and purchased fuel cannot manufacture consumed-fuel basis. Exercise all UP §23 eighteen falsifiers plus its six additional falsifiers independently; merged invariant rows do not replace separate test evidence.

## 25. Acceptance Matrix


**ACC01 — MUST:** Run each scenario with V02 baseline and inherited profiles. “H=” means H01–H02 noninterference at fixed canonical inputs/as-of; a legitimate ownership/domain change is compared to the same existing-domain operation without a regional change, not falsely required to have the same result.

| Scenario / precondition | Action | Expected / forbidden state | Authority | Health | Evidence |
|---|---|---|---|---|---|
| A: B,Q,E in TR | TR→SA→DE | TR SUPERSEDED, SA CLAIMED then SUPERSEDED, DE CLAIMED; same IDs/Q/E / no canonical rewrite | C | H= | B0, supersession/revision rows, trace |
| B: owner A unchanged | TR→SA | Same epoch / no transfer | C | H= | Epoch count, B0 |
| C: valid transfer available | Move and transfer | Same B; A history under old epoch, B ABSENT, no private/current carry-forward / no context-driven transfer | D+C | Existing transfer baseline; no extra regional effect | Both race orders, epoch/private reads |
| D: SA claim | Turkish UI | tr display, unchanged context/Q / no inference | P | H= | UI plus B0 |
| E: DE claim | Arabic UI | RTL only / no identity/permission change | P | H= | Native/web evidence, B0 |
| F: saved GLOBAL Q | Assert TR | Same Q/key / no Turkish fitment manufactured | C | H= | Lookup and provenance |
| G: GLOBAL and TR candidates | Resolve/select | Both visible, AMBIGUOUS / no replacement | R | H= until separate valid domain action | Candidate IDs/status/selection trace |
| H: queued TR command | Offline changes then SA replay | Original meaning; explicit policy conflict if dependent / no relabel | D | Same canonical-operation baseline | Queue bytes, request identity, DB delta |
| I: queued command offline | Change locale | Render only / no payload rehash/rewrite | P | H= | Outbox before/after |
| J: instant/civil/schedule fixtures | Zone/DST change | Existing instants fixed; unresolved schedule rejected / no silent choice | P, approved schedule authority if later defined | Snapshot timestamps equal | Pinned tzdb and storage diff |
| K: old cost, currency absent | Change locale/country | Unknown currency display / no guessed symbol/backfill | P | H= | Money/source projection diff |
| L: paused AI/Scanner provider | Change market, resume | Existing access/E/revision checks / no stronger OCR evidence or context rewrite | D+C | No extra regional effect | Controlled provider barrier, proposal/ledger/domain rows |
| M: fixed V9 inputs/T | Race context and calculation | Identical loader/result/meaning / no implicit invalidation | C | Full H01–03 | Invocation trace, fingerprints, snapshot rows |

The original ACC01 A–M matrix remains intact. The following additional matrix is indexed **Policy A–M** to preserve, rather than replace, those scenarios.

**ACC02 — MUST:** **FUTURE TEST REQUIREMENT.** All rows inherit V02 baseline, profile C/N as appropriate, own-current-epoch-only privacy, §27 evidence, and H01–04 noninterference at fixed canonical inputs/time. Rejected/conflicted actions create no accepted context history or revision change; accepted lifecycle decisions append once. Context trust never exceeds OWNER CLAIM.

| Policy case / precondition | Actor/action | Expected state; forbidden state | Authority/security | Health / required evidence |
|---|---|---|---|---|
| A: selected Turkey | Current owner asserts Saudi | Turkey SUPERSEDED, Saudi CLAIMED, same epoch/bike/Q; no rewrite | Current epoch/revision | H=; rows, reference/revision diff |
| B: A owns selected context | Existing authority transfers A→B | A history remains A-era; B ABSENT; no carry-forward | Existing transfer only, no former-owner reads | Existing transfer baseline; epoch/privacy traces |
| C: selected own assertion | Owner disputes with reason | DISPUTED, no current value/fallback; original immutable | Owner same epoch | H=; assertion/decision/projection |
| D: disputed selected assertion | Owner clarifies with explanation/reference | New CLAIMED or UNKNOWN, old dispute retained; no verification | Revision-checked owner | H=; append/supersession evidence |
| E: old confirmation | Time passes/read | No automatic STALE; age visible; no expiry event | Server acceptance clock | H= at fixed calculation time; no-write trace |
| F: selected claim | Owner withdraws currentness | STALE, no current value; no deletion/discovery eligibility | Owner reason/epoch/revision | H=; stale history and projection |
| G: two unresolved eligible assertions | Authorized owner reads then resolves | DISPUTED until one action covers all competitors; no timestamp/provider tie-break | Owner-only resolution | H=; conflict fixture and resolution references |
| H: future effective time | Owner submits | Rejected; unchanged projection/history/revision; no schedule | Effective-time validation | H=; rejection and zero-delta trace |
| I: earlier effective time | Owner attests current context | Claimed earlier time retained separately; no previous domain/epoch rewrite | Current epoch and present attestation | H=; timestamps and B0 |
| J: provider contradicts owner | Provider submits/owner attaches material | No provider override; attachment remains material only | Provider has no context power | H=; rejection/no promotion |
| K: transfer already occurred | Former owner attempts read/write/dispute | Rejected/no disclosure; B unchanged | Current authority/E | H=; all actor-action denial traces |
| L: admin/reviewer role | Attempts view/correct/dispute/resolve | Rejected; no support privilege inferred | No authority under L | H=; authorization and log inspection |
| M: fixed V9 boundary | Owner context action adjacent to calculation | Identical V9 meaning; no revision/invalidation/dispatch/history input | Separate context authority | Full H01–04 domain evidence |

No new tests were executed. Policy G's pre-existing inconsistent fixture is not permission for both competing same-revision writes to commit.

**ACC03 — MUST:** **FUTURE TEST REQUIREMENT.** MP §25 A–T scenarios supplement both existing acceptance matrices. Each uses existing authorized actors/access, no evidence promotion, H01–04 noninterference, immutable captured offline meaning and no new financial disclosure. Letter prefixes **Money A–T** avoid replacing original/Policy scenarios:

| MP scenario | Expected future acceptance oracle |
|---|---|
| Money A/B | Exact known 100 TRY / 100 SAR, codes retained in all locales |
| Money C/D | Explicit UNKNOWN versus historical ABSENT; no symbol/inference/state collapse |
| Money E | `$100` unresolved denomination, neither USD nor CAD assumed |
| Money F | `100,00` with TRY and confirmed decimal-comma → exact 100.00 TRY; missing convention → unresolved |
| Money G/H | `1.234,56` / `1,234.56` → 1234.56 only with matching explicit conventions; currency independently established |
| Money I | Arabic/Eastern Arabic digits preserve exact magnitude; `٫`/`٬` only under matching declared convention |
| Money J/K | Turkish UI preserves historical SAR; Arabic UI preserves historical TRY |
| Money L/M | Turkey→Saudi and Saudi→Germany preserve all historical denominations/values |
| Money N | Currencyless legacy maintenance stays ABSENT/readable, original precision not inferred from DB scale |
| Money O/P | Receipt explicit code still needs numeric interpretation/authorized acceptance; ambiguous symbol stays unresolved |
| Money Q | Offline accepted interpretation retained; unresolved draft remains unresolved after locale change |
| Money R | Credits remain same computation units, no currency conversion or balance change |
| Money S | Billing TRY and maintenance SAR remain independently scoped |
| Money T | Historical UNKNOWN stays UNKNOWN after current-country change |

For all cases preserve actually captured source text/scale, purpose and provenance; assert H/O/P (Health/offline/privacy) obligations from MP §25 using canonical state, boundary traces and response/log inspection. No scenario is an executed test result.

**ACC04 — MUST:** **FUTURE TEST REQUIREMENT.** UP §25's **Unit A–T** namespace supplements existing acceptance matrices. All cases inherit exact UNIT01–04 semantics, no display writes, unchanged evidence/access/Health, source precision preservation, offline meaning and §27 evidence.

| Case | Input/action → expected oracle |
|---|---|
| Unit A | 1 km canonical/km display → 1 km, source resolution unchanged |
| Unit B | 1 km/mile display → exact 15625/25146 mi; canonical remains 1 km |
| Unit C | 1 statute mi canonical/km display → 1.609344 km; original mile record unchanged |
| Unit D | Turkish UI metric → translated display only |
| Unit E | Arabic UI metric → localized formatting only |
| Unit F | Saudi context historical metric → same established unit |
| Unit G | Turkey context historical nonmetric → no backfill/conversion of history |
| Unit H | 1 US liquid gallon → exactly 3.785411784 L |
| Unit I | 1 Imperial gallon → exactly 4.54609 L |
| Unit J | Bare gallon → unresolved standard, no country default |
| Unit K | 32°F / −40°F → 0°C / −40°C; K=C+273.15; difference cases separately offset-free |
| Unit L | 1,000 temperature display round trips → exact original canonical value and no writes |
| Unit M | 20 km/L → 5 L/100km with explicit basis |
| Unit N | 5 L/100km → 20 km/L; no unavailable-basis inference |
| Unit O | 20 km/L→US MPG → exact 20×3.785411784/1.609344 |
| Unit P | Same→Imperial MPG → exact 20×4.54609/1.609344, not Unit O |
| Unit Q | Missing/zero denominator → unavailable; valid zero numerators follow UNIT04 separately |
| Unit R | Explicit unknown unit → UNKNOWN retained; no conversion guess |
| Unit S | No established unit → ABSENT retained, no synthesized UNKNOWN |
| Unit T | Offline 10 mi then locale/unit switch → same 10 mi command and original precision |

Additional dimensional controls: 60 mph=96.56064 km/h; 1 lb mass=0.45359237 kg; 1 lbf·ft=1.3558179483314004 N·m; mechanical and metric hp use distinct UNIT01 factors. Signed/zero/invalid cases exercise kind-specific rules, not blanket rejection of negative temperature/torque.

## 26. Required Test Families

**FAM01 — MUST:** Future verification includes all families below; names are proposed test-purpose labels, not existing files or commands:

| Family | Cases / required method |
|---|---|
| Unit | Locale/quantity/money/time semantic validation using independent oracles |
| Integration | CTX/CFG/MAINT/H through real domain boundaries |
| Database concurrency | RACE on isolated real PostgreSQL with barriers |
| API contract | SEARCH/AUTH/COMP including unchanged legacy responses |
| Sync/replay | SYNC and retry/timeout cross-device sequences |
| Property testing | Generated context sequences preserve B0/invariants; save seeds/shrinks |
| Metamorphic | M1–M8 below |
| Fuzz | Malformed tags, headers, Unicode, amounts, dates, dimensions; no authority gain |
| Authorization/IDOR | AUTH actors/object IDs/epochs and revocation |
| Privacy | Responses, logs, exports, provider payloads, transfer scopes |
| UI localization | LOC plus raw-error/empty/plural/date/unit states |
| Native RTL | Physical device/emulator direction/shaping/mixed IDs, not web proxy alone |
| Timezone/DST | TZ matrix with pinned timezone data |
| Catalog ambiguity | SEARCH and competing equivalence assertions |
| Regression | Frozen hashes plus H domain behavior and existing protected suites |
| Migration compatibility | MIG once a migration is separately authorized |
| Old-client compatibility | COMP replay of actual versioned old command/response fixtures |

**META01 — MUST:** Apply these transformations to baseline fixtures with exact canonical equality. UNIT02 uses exact rational semantics; no new-input epsilon or storage-rounding tolerance is authorized:

**FUTURE TEST REQUIREMENT — monetary family coverage:** MONEY01–04/ADV03/ACC03 run through unit exact-decimal/parsing oracles, API/domain integration, property/fuzz ambiguity cases, sync/replay, privacy/authorization, legacy/old-client compatibility and direct Health metamorphic/regression families. MONEY03 permits no numerical epsilon; MP remains authoritative for money independently of UP's physical-unit rational semantics. META01 M1/M4/M5 vary locale/context/currency presentation without altering monetary meaning; M6/M8 preserve existing idempotency/authority without introducing a money-specific sync mechanism.

**FUTURE TEST REQUIREMENT — unit family coverage:** UNIT01–04/ADV04/ACC04 require exact-conversion unit oracles, seeded property tests for valid reversible quantities, metamorphic presentation tests, ambiguity/fuzz tests, derived-denominator/basis tests, sync/replay, legacy/old-client compatibility, authorization/privacy, maintenance and real Health-domain noninterference, and evidence-authority preservation. Save failing seeds/minimized inputs; include invalid/nonfinite/unknown cases outside valid reversibility properties. Exact fractions preserve nonterminating results; neither display nor test epsilon conceals drift.

| Transformation | Oracle |
|---|---|
| M1 locale only | B0/domain result unchanged |
| M2 display timezone only | Persisted instants/domain result unchanged |
| M3 units and back | Canonical storage exactly unchanged; exact rational input conversion checked, no epsilon or silent rounding |
| M4 operating market only | Saved Q and V9 unchanged |
| M5 display currency only | Stored monetary meaning/wallet unchanged |
| M6 same context command twice | Exactly one effective transition |
| M7 reordered concurrent presentation changes | Canonical outcome identical; presentation preference conflict policy not invented |
| M8 market + locale simultaneously | Neither gains authority jointly; same noninterference as individual changes |

## 27. Evidence & Observability Standard

**EVID01 — MUST:** Each future success claim supplies exact executed command, exact test files, commit/revision, source-contract hash, fixture/setup recipe, runtime/tzdb versions, result counts and process exit. List skipped/xfail/quarantined cases explicitly; no hidden skips or weakened assertions. Separate runs retain separate counts.

**EVID02 — MUST:** Stateful claims include sanitized DB before/after values, row counts, revision/epoch/operation identifiers, invocation/event traces and concurrency barrier order. Correlate a request to its resulting effects without exposing secrets or personal location histories.

**EVID03 — MUST:** Use real DB/domain code for transaction/authority claims; mock external provider I/O only where appropriate. A stub returning constant Health or access results cannot establish domain safety. Live provider evidence is required only for claims about actual provider behavior/coverage, with separate authorization; synthetic doubles must be labeled.

**EVID04 — MUST NOT:** Treat green unit tests, hashes alone, rendered screenshots or documentation as production readiness. No production parity or regional legal coverage claim without corresponding evidence.

## 28. Implementation Readiness Criteria

**READY01 — MUST:** Before implementation review, the reviewer can trace every invariant (ADV02), all A–M scenarios (ACC01), every actor/authority (AUTH), every stateful operation (C/RACE), direct Health noninterference (H), offline stale context (SYNC), ambiguity (SEARCH), legacy compatibility (COMP/MIG), and evidence requirements (EVID) to concrete future tests.

**READY02 — MUST:** Proposed test files/commands are registered in the implementation review when actual modules/harnesses exist. This document does not fabricate executable file paths for unimplemented functionality.

**READY03 — UNKNOWN / NEEDS EVIDENCE:** Remaining unrelated gaps: jurisdiction/legal-country process (COUNTRY03), reviewed plural/native localization/preference acceptance (LOC04), DST/schedule gap/overlap behavior (TZ04), catalog-equivalence review authority (EQ04), search ranking (SEARCH04), privacy/retention durations outside operating-context access (AUTH04), regional legal/provider routing (EXT03), and exact migration artifacts (MIG03).

**Unit design-readiness matrix — not implementation compliance:**

| Requirement | Status / normative source |
|---|---|
| UNIT01 | DESIGN-RESOLVED; UP §§3–17, eight kinds/standards and exact factors |
| UNIT02 | DESIGN-RESOLVED; UP §§5–6, exact rational conversion/read-only presentation, no epsilon |
| UNIT03 | DESIGN-RESOLVED; UP §§3–16, established canonical units, preserved precision and missing/invalid distinctions |
| UNIT04 | Explicit derived-quantity obligations from UP §§10–11; denominator/interval basis required |

Later evidence must provide exact test files/commands, source-policy and implementation revision/hash, rational-oracle details and real boundary/DB traces. No storage type/scale or additional unit standard is chosen; unsupported standards remain unresolved inputs. This closes UNIT03 only, not the eight unrelated READY03 policy gaps.

**Money design-readiness matrix — policy decisions only, not passing verification:**

| Requirement | Design status / normative source |
|---|---|
| MONEY01 | RESOLVED by MP §§3–8/10–12/20–22: denomination states, history and independent evidence authority |
| MONEY02 | RESOLVED by MP §§5/9: explicit numeric convention, independent code, unresolved versus rejected interpretation |
| MONEY03 | RESOLVED by MP §§6/13–20: exact decimals, no rounding/truncation/FX, immutable presentation and authority boundaries |
| MONEY04 | RESOLVED by MP §§4–6: source-preserving variable scale, absent original precision, negative-purpose validation |

Exact storage type is not selected; exact currency-code reference version, test commands/files and runtime artifacts remain implementation evidence to supply later. All eight unrelated READY03 gaps remain UNKNOWN / NEEDS EVIDENCE. Money closure grants no FX, pricing or commercial-policy authority.

**Approved policy closure, not executed verification:** L resolves operating-context lifecycle, creation/update/correction/dispute authority, staleness, projection/conflicts, idempotency/replay, ownership-epoch binding, no transfer carry-forward, former-owner privacy, admin/reviewer/provider denial and the owner-claim trust ceiling. CTX04 and operating-context AUTH03 are no longer UNKNOWN. This does not close any gap listed above or establish implemented compliance.

These are not implementation discretion. Negative/no-promotion/noninterference tests can be specified now, but a complete positive test oracle for those future behaviors cannot be derived without inventing policy. Therefore criterion “no requirement depends on undefined product policy” is **not met** for the full requested scope.

**READY04 — MUST NOT:** Hide those unknowns behind a generic “safe default,” a test-selected epsilon, guessed legal role, guessed retention period or arbitrary expected localized wording. Resolve them through explicit source-contract decisions, or explicitly narrow/defer their positive implementation scope through review before claiming readiness.

## 29. Explicit Non-Goals

**NG01 — MUST NOT:** This gate authorizes no implementation, schema changes, migrations, catalog imports, Turkish expansion, Garage/ownership/Health changes, V2 activation, Capability Registry, Entitlement Registry, billing/subscription/pricing changes, storage/Passport/QR work, Maps or Community implementation, AI/Scanner expansion, localization rewrite, provider integration or production deployment.

**NG02 — MUST:** Edit only the existing `docs/regional-context-verification-specification.md`. Do not create a new document or create/modify tests. This specification preserves source-contract decisions and integrates L, MP and UP only within their approved scopes; unrelated missing policy remains explicit.

## 30. Final Gate

**FINAL01 — MUST:** Stop after this document. No implementation or next gate starts automatically.

Coverage of invariants, actors, fields, falsifiers, race behavior, original A–M scenarios, additional Policy A–M scenarios and M1–M8 transformations is specified. L's lifecycle/authority policy is incorporated into CTX01–08, AUTH01–04, OWN01–03, SYNC01–03, RACE01–03, MAINT01–02 and H01–04. All new obligations are labeled FUTURE TEST REQUIREMENT, not passing tests.

Only the existing specification is revised, preserving exactly 30 major sections. No code, schema, migrations, tests, catalog data or protected Health files change. No unrelated policy is invented. The full specification remains short of implementation readiness because READY03's unrelated gaps are still UNKNOWN / NEEDS EVIDENCE. No next gate starts.

Money integration adds MONEY01–04's finalized oracles, MP-M1–M18 invariants/falsifiers, Money A–T acceptance definitions and strengthened Health/sync/compatibility/test-family requirements. These are policy-derived future requirements, not claims of passing tests.

Unit revision summary: sections **2, 10, 15, 16, 17, 21, 24, 25, 26, 28, 29 and 30** changed; all 30 major sections retained. UNIT01–03 are design-resolved by UP; UNIT-U1–U24 and Unit A–T supplement existing invariants/scenarios. Direct Health, maintenance, sync and compatibility obligations now cover exact unit semantics without changing V9 mileage interpretation. Remaining blockers are COUNTRY03, LOC04, TZ04, EQ04, SEARCH04, AUTH04, EXT03 and MIG03. No application code, schema, migrations, tests, catalog, Money Policy, physical-unit policy or any of the five protected Health files changed. No tests were executed; only document structure/change scope and protected-file integrity were checked. No next gate starts.

VERIFICATION SPEC PARTIALLY READY — UNIT POLICY INTEGRATED