# Canonical Money + Currency Semantics Policy

## 1. Purpose

Define unambiguous monetary meaning independently of presentation, regional context and commercial policy. **A number without an authoritative currency is not a globally interpretable currency-specific monetary fact.**

This is a design policy, not implemented functionality or executed verification. Sources are `docs/regional-context-separation-contract.md` (C, §11), `docs/regional-context-verification-specification.md` (V, MONEY01–04 and associated boundaries) and `docs/regional-context-lifecycle-authority-policy.md` (L, claim-level context authority). L does not grant monetary verification authority.

## 2. Scope

Decide amount/currency meaning, source precision, parsing interpretation, unknown/absent handling, display and preservation boundaries only. No prices, taxes, payment processors, exchange rates or commercial economics are selected.

**Current implementation evidence**, inspected at clean revision `f7761299c1c94b2caa92a19c8f09645bb26aede3`:

- `lib/db/src/schema/rahal.ts:775,899–900,924`: maintenance cost, fuel price and part price are numeric fields with scale 2 and no companion currency.
- `artifacts/api-server/src/lib/receiptOcr.ts:11–28`, `parseReceiptOcr`: total/currency are bounded strings; currency is not a canonical-code/amount-interpretation contract.
- `artifacts/rahal/localization/index.ts:1550`: `formatCurrency` defaults to USD.

These are findings to preserve and test around, not authority to infer currency or permission to repair existing records. Only this policy document is added.

## 3. Canonical Money Definition

A complete money assertion consists conceptually of:

| Component | Meaning |
|---|---|
| Amount | Exact finite decimal value in major units, including sign |
| Currency | Explicitly established denomination, with known/unknown/absent state |
| Precision/scale | The resolution actually declared by the source/input; not assumed accuracy |
| Purpose/context | What the number represents: transaction total, unit price, refund, estimate, etc.; quantity basis where applicable |
| Source/provenance | Who asserted/extracted/verified what, using existing evidence authority, with source references where genuinely available |

An incomplete legacy record remains a record, not an invalidated history item. Complete denomination does not imply the expense occurred, was paid, belongs to this bike or is verified. “Authoritative currency” means explicitly established for this assertion, not inferred from presentation; it does not elevate the assertion's evidence authority.

## 4. Amount Semantics

- **Positive:** value above zero in the declared purpose; not automatically a paid expense.
- **Negative:** signed monetary value; permitted only with explicit refund/reversal/adjustment purpose and existing domain authorization. Never silently made positive or interpreted as a discount/payment. This policy creates no refund workflow.
- **Zero:** explicit zero amount; distinct from missing/unknown and not proof of free service.
- **Decimal/integer:** finite decimal values; an integer is not automatically minor units. `100` means 100 major units when denomination is explicit, never 1.00 by assumed scale.
- **Invalid:** malformed, nonfinite, unsupported notation or internally contradictory representation; rejected as canonical input, with original evidence preserved where already authorized.
- **Unknown amount:** explicit lack of amount knowledge; no zero/default substitution. Absent amount is no amount recorded, not an explicit unknown assertion.

No arithmetic sum across different currencies, unknown denominations or incompatible purposes. Negative legacy data remains readable even if its purpose is absent; it is not retroactively relabeled a refund.

## 5. Currency Semantics

Known denomination requires an explicit currency code (for example TRY/SAR/USD) or an explicit authorized interpretation confirmed as that code. A symbol is never sufficient. A code is validated against an identified, versioned ISO 4217 currency-code reference; historical codes retain historical identity rather than being remapped to a modern successor.

An unrecognized code remains unresolved source text, not a guessed replacement. Currency validation cannot establish payment authenticity. Explicit owner selection establishes an **owner-asserted denomination**, receipt text establishes a **source-asserted denomination**, and verified provider facts remain within their existing commercial scope.

Language, locale, operating/registration/account country, catalog market, GPS, device region and subscription are never currency sources. Selecting a display currency does not redenominate any record.

## 6. Precision and Scale

**Decision: source-preserving, variable decimal scale; no universal fixed monetary scale and no currency-minor-unit storage rounding.**

Scale is the declared number of fractional decimal places of a source/input value. It is part of representational provenance, not proof of measurement accuracy. `100`, `100.0` and `100.00` have equal numeric amount when denomination/purpose match, but their source resolution remains distinguishable when actually recorded.

New explicit numeric input preserves its accepted finite decimal value and declared scale exactly. Currency minor-unit conventions do not cap source precision: a unit price with additional fractional places is not silently rounded. A provider amount explicitly declared as minor units requires that provider's established scale contract; never guess it from the digit count.

Legacy persisted values preserve exactly the value currently recorded. A database's fixed scale does not prove original source precision; original precision is **not recorded** unless evidenced. Explicitly unavailable precision is distinct from absent precision metadata. Do not reconstruct lost digits or append zeros as a claim about original accuracy.

**Rounding policy:** canonical acceptance/storage never rounds. Display of individual recorded values retains all established fractional digits; grouping/digit shapes can change. With unknown original precision, render the recorded value without claiming an original scale. No shortened/rounded display is authorized by this policy; a future summary requiring rounding needs separate approval and may never write back.

Thus no arbitrary two-decimal default, binary floating-point tolerance or currency-based truncation is permitted. Finite decimal arithmetic is the semantic oracle, independent of implementation storage type. Unsupported implementation precision must cause explicit rejection/unresolved handling, never truncation or infinity; no storage limit/type is prescribed here.

**Why:** transaction totals and per-unit prices can legitimately have different source resolutions. Preserving evidence avoids pretending a currency convention proves what a source recorded.

## 7. Unknown vs Absent Currency

| State | Meaning | Permitted display |
|---|---|---|
| KNOWN | Explicit denomination established for this assertion | Exact amount plus unambiguous currency code |
| UNKNOWN | Source/authorized actor explicitly says denomination is unavailable | Amount plus “currency unknown”; no currency symbol |
| ABSENT | No denomination was recorded | “Amount recorded; currency not established”; no currency symbol |

UNKNOWN and ABSENT remain distinct in domain meaning and serialization. Rendering both as unavailable for an aggregate does not authorize rewriting one into the other. Neither is a wildcard currency or an FX input. A missing code from failed OCR is absent/unresolved, not proof the receipt explicitly said unknown.

## 8. Historical Money

Historical `100` without currency remains exactly that recorded amount with ABSENT denomination. It never becomes TRY because the bike operates in Turkey, SAR because the owner is Saudi or USD because a formatter defaults there.

No automatic correction, inference, silent backfill or normalization of historical currency/precision. A future independently authorized correction process would need its own provenance/history policy; this gate grants none. A newly obtained receipt cannot silently overwrite the old record's monetary meaning.

Stored historical numeric value is preserved even if the original textual representation or precision is unrecoverable. Do not invent the source's decimal separators, minor-unit convention, exchange rate or original currency.

## 9. Receipt Money

Parsing is interpretation, not verification. Preserve source text separately wherever already authorized; never replace evidence with the normalized interpretation.

**Explicit interpretation rule:** before canonical acceptance, the numeric convention must be explicitly supplied by a trusted structured source contract or deliberately selected/confirmed for this input by an authorized actor. UI locale, country, OCR guessing and currency code alone do not select separators.

An accepted convention identifies digit system, decimal separator, grouping separator and grouping pattern. Numeric grammar requires complete finite decimal text, optional single leading sign, valid integer grouping under that declared pattern and no grouping in the fraction. Exponents, mixed decimal conventions, embedded unexplained characters and incomplete/duplicate separators are not accepted by this policy. Negative values additionally require §4 purpose.

Western three-digit grouping and an explicitly declared other pattern are not interchangeable. A pattern not explicitly established remains unresolved. OCR proposes interpretations; it does not independently authorize canonical writes.

| Input situation | Interpretation outcome |
|---|---|
| Explicit valid code + unambiguous digits + explicit purpose/authority | Canonical owner/source assertion eligible for existing authorized acceptance, not verified payment |
| Explicit code + separators with supplied matching convention | Exact decimal interpretation; eligible for existing authorized acceptance |
| Plausible text lacking code or numeric convention | Unresolved / needs explicit confirmation; no currency-specific canonical fact |
| `$100` | Numeric 100 may be legible; denomination unresolved, neither USD nor CAD assumed |
| `1,234` without convention | Unresolved; confirmation must distinguish 1234 from 1.234 |
| Arabic-Indic `٠١٢٣٤٥٦٧٨٩` or Eastern Arabic-Indic `۰۱۲۳۴۵۶۷۸۹` | Exact digit-value mapping under explicit input interpretation; never guessed numeric magnitude |
| Arabic decimal/grouping marks | `٫` decimal and `٬` grouping only under the declared matching convention; validate grouping |
| Mixed digit scripts/format conventions | Needs explicit corrected interpretation; no automatic canonical coercion |
| Malformed/nonfinite/contradictory text | Rejected as canonical input; raw evidence is not “repaired” by parsing |

Confirmation must show exact amount, code, scale and purpose being accepted, attribute it to the confirming actor, and preserve original text/ambiguity where captured. Currency ambiguity and amount ambiguity are independently resolvable: selecting TRY does not resolve `1,234`. Confirmation does not upgrade receipt evidence or authorize historical edits.

## 10. Maintenance Cost

Cost means the amount asserted for the identified maintenance expense/purpose, not proof of completed work or payment. KNOWN currency makes that assertion currency-specific; UNKNOWN/ABSENT retain their explicit limitations.

Owner entry stays owner-recorded. Receipt-derived amount retains extraction/confirmation provenance. External evidence supports only what its existing authority establishes. Currency recognition never verifies maintenance, raises evidence tier or adds a service fact.

Current currencyless records remain unchanged. No receipt parser, calculation adapter or localized label may introduce new V9 evidence merely by interpreting money.

## 11. Fuel Price

Fuel money needs amount, denomination state, purpose and quantity basis where actually known: for example total purchase versus price per explicitly specified volume. Date/context and source remain separate attributes.

There is no universal fuel-price unit selected here. A recorded `price` without known total/unit basis stays basis-unestablished; do not derive a per-liter price merely because a liters field also exists. US/imperial gallons are not interchangeable; unit conversion policy is outside this gate.

An actual recorded transaction/owner claim is distinct from a future estimated market price. No estimated price fills history, verifies a receipt or becomes canonical cost through inference. Cost Intelligence is not authorized.

## 12. Part Price

Part money likewise distinguishes purchase total, per-item price and other explicitly recorded purposes/quantities. Missing basis remains missing.

Known denomination does not establish installed component identity, manufacturer authenticity, catalog membership, fitment or verified purchase. Part/configuration IDs and evidence authority are independent of monetary interpretation. No legacy part is promoted to a verified installed component by its price.

## 13. Display Formatting

Canonical money is unchanged by digit shapes, separators, grouping, placement or translated currency labels. For a confirmed TRY amount, `100 TRY`, `100,00 TL`, `₺100` and `TRY 100.00` can represent the same numeric value; standalone symbols do not prove denomination.

Under this policy, a currency code accompanies money wherever a symbol/name could be ambiguous. Source precision remains inspectable; decorative zero padding does not claim source precision and is not used to replace preserved source representation. Default display retains established digits per §6.

Unknown/absent currency displays no currency symbol and no formatter-default denomination. Changing a “display currency” preference cannot convert or relabel stored money: keep the record's currency, or explicitly report conversion unavailable. Formatting is read-only.

## 14. Locale Independence

Arabic UI does not imply SAR. Turkish UI does not imply TRY. English UI does not imply USD. Saudi Arabic does not imply Saudi currency.

Display locale controls presentation conventions only. Explicit input interpretation is captured for the input; it is not silently reselected from current locale on replay. A locale switch preserves amount, denomination state, precision, purpose and provenance.

## 15. Country Independence

Operating country, registration country, legal/account country and catalog market do not redenominate history. Turkey→Saudi→Germany leaves all historical money unchanged.

L's current-owner operating claim remains a context claim, not a monetary source. Even independently proven physical location would not establish which currency a transaction used.

## 16. Exchange Rate Boundary

Currency conversion is a separate explicitly authorized operation with its own policy and provenance. No conversion is implied by formatting, locale, country or billing currency.

No exchange provider/source/rate method, FX rounding rule, conversion date or commercial economics is selected. No historical conversion occurs automatically. Cross-currency totals remain unavailable, not silently converted; same-currency totals also require compatible purpose/basis and authority.

## 17. Credits Boundary

RAHAL Credits are account computation units, not SAR/TRY/USD or casually interchangeable money. UI currency neither sets their value nor changes their count. No FX conversion applies.

Existing wallet balances, ledger operations, expiry and access remain untouched. Currency selection cannot change subscription entitlements or purchased/free computation units. No cash equivalence or pricing is decided.

## 18. Billing Boundary

Keep separate: verified billing-event denomination, historical domain money, display preference and commercial product price.

A verified provider purchase may establish its own currency/amount under its existing verification contract. It never supplies currency for maintenance, fuel, parts or old receipts. Nor can owner-entered domain money establish a paid subscription.

Current billing verification, account binding, product identifiers, credit grants and commercial behavior are unchanged. This policy selects no storefront pricing, tax logic, provider or subscription economics.

## 19. Offline/Sync Boundary

An offline accepted monetary interpretation preserves exact amount, code/state, declared scale, purpose, source/confirmation and captured numeric convention. `100,00` with explicit TRY **and** confirmed decimal-comma interpretation remains 100.00 TRY after any locale/country change.

Without that interpretation, a draft remains unresolved. Reconnection cannot canonicalize it using the latest locale. Raw text is not re-parsed under today's preferences to rebuild an old command.

Existing expected revision, ownership epoch, request identity and authorization remain authoritative. Same semantic request retries have existing one-effect behavior; changed interpretation requires a new authorized command identity, not reuse of an earlier identity with different meaning. This policy creates no new sync endpoint or correction authority.

## 20. Evidence and Provenance

Money meaning and evidence authority are orthogonal. Conceptual examples—**not new evidence enums**:

- Owner-recorded: explicit amount/code, still an owner assertion.
- Receipt-derived: extracted/confirmed amount/code, still bounded by receipt authenticity and current evidence tier.
- Verified provider event: verified commercial evidence only within the provider/account/product/event scope.

Record only genuinely captured metadata; no inferred issuer, currency source or confirmation actor. Known currency is not stronger evidence than unknown currency about whether work occurred. Money normalization must not rewrite evidence strings, invoice fingerprints, provenance or category labels.

**Health boundary:** with canonical evidence and calculation time fixed, display currency changes leave V9 inputs, maintenance applicability, evidence fingerprint, result, authority, provenance, version and snapshot meaning identical. No input revision, invalidation, recalculation dispatch or generic history input arises from monetary presentation. These require future domain-level verification, not hash checks alone. Ownership and entitlement authority likewise remain unchanged.

## 21. Privacy

Interpreting currency creates no permission to expose spending, receipt contents, provider financial context or personal history. Existing owner/epoch/access/privacy checks remain authoritative.

No new disclosure through public profiles, Passport, exports, workshop views, AI/Scanner prompts or providers. Parsing diagnostics must not become uncontrolled receipt/financial-data logs. No new retention duration or financial sharing right is selected.

## 22. Compatibility

Preserve existing IDs, references, monetary numbers, receipt text, histories, evidence tiers and interpretation limitations. Legacy numeric money remains “amount recorded; currency not established,” never an inferred denomination.

ABSENT stays absent; UNKNOWN stays explicit unknown. Existing fixed database scale remains existing representation, not proof of original precision. No historical rewrite, backfill, new mandatory legacy field or migration occurs.

New policy is a future acceptance/presentation contract, not a claim existing formatters/parsers already comply. Existing clients/data remain readable; later implementation needs compatibility verification without silently mutating old values.

## 23. Abuse / Ambiguity Attacks

Future falsification cases, **not executed tests**:

| Attack | Required rejecting/preserving oracle |
|---|---|
| 1. Arabic→Turkish changes SAR to TRY | Exact original code/value retained; only formatting changes |
| 2. Operating country rewrites money | No canonical amount/code/source delta |
| 3. `$100` becomes USD | Unresolved denomination until explicit confirmation |
| 4. `$100` becomes CAD | Same rejection of implicit denomination |
| 5. `1,234` silently becomes 1.234/1234 | Requires captured explicit convention/interpretation |
| 6. Arabic digits change magnitude | Digit-by-digit exact decimal oracle; no dropped separator/digit |
| 7. Symbol becomes currency authority | Symbol alone never establishes code |
| 8. Device locale fills absent history | ABSENT preserved; no write |
| 9. Default USD becomes stored currency | Formatter has no canonical-write authority |
| 10. Rounded display writes back | Stored exact value/scale unchanged; no accepted rounding |
| 11. Unauthorized FX | No conversion/rate request/ledger effect |
| 12. Credits follow display currency | Wallet/ledger identical |
| 13. Billing currency contaminates maintenance | Domain record retains own denomination/state |
| 14. Offline reparse after locale change | Same command interpretation/identity; ambiguity stays unresolved |
| 15. Country backfills legacy currency | No backfill; legacy record byte/value meaning preserved |

Also falsify malformed grouping, mixed scripts, changed payload under old operation identity, negative amount without refund/adjustment purpose, and false source precision inferred from database zeros.

## 24. Invariants

- **M1.** Amount without known currency is not globally interpretable as a currency-specific fact.
- **M2.** Locale does not imply currency.
- **M3.** Country does not imply historical currency.
- **M4.** Operating-market movement does not redenominate history.
- **M5.** Formatting does not alter canonical money.
- **M6.** Display rounding does not rewrite stored meaning; this policy authorizes no lossy display.
- **M7.** Unknown currency is not guessed currency.
- **M8.** Absent currency is not retroactively UNKNOWN or guessed currency.
- **M9.** Currency does not increase evidence authority.
- **M10.** Currency presentation/interpretation creates no Health input or change.
- **M11.** Currency does not affect ownership authority.
- **M12.** Currency preference does not affect subscription entitlement.
- **M13.** Currency does not affect RAHAL Credits.
- **M14.** Exchange conversion is a separate explicitly authorized operation.
- **M15.** Billing currency and domain-history currency remain separate.
- **M16.** Offline replay cannot reinterpret money using current locale/country.
- **M17.** Finite decimal source meaning is preserved exactly; floating-point approximation is not authority.
- **M18.** Amount, denomination, purpose and evidence uncertainty remain independently representable.

## 25. Acceptance Scenarios

All rows are future acceptance expectations, not passing tests. Shared **H/O/P** obligations apply to every row: **H** = full domain-level Health noninterference in §20; **O** = preserve original accepted interpretation or unresolved status offline, with existing revision/epoch/idempotency authority; **P** = no new financial/receipt disclosure. Evidence authority is never promoted by parsing or known currency.

| Scenario | Canonical meaning | Display / forbidden transformation | Evidence authority | H/O/P |
|---|---|---|---|---|
| A. 100 known TRY | Exact 100 major TRY units; purpose/source retained | TRY explicitly visible; no SAR/USD relabel | Existing source tier | H/O/P |
| B. 100 known SAR | Exact 100 major SAR units | SAR retained across locales | Existing source tier | H/O/P |
| C. 100 unknown currency | Recorded 100, explicitly UNKNOWN denomination | “Currency unknown”; no symbol/conversion | Original assertion | H/O/P |
| D. 100 absent currency | Recorded 100; no denomination captured | “Currency not established”; no synthesized UNKNOWN | Original record | H/O/P |
| E. `$100` | Amount legible; denomination unresolved | Show source/ambiguity; neither USD nor CAD silently | Unverified source/owner interpretation | H/O/P |
| F. `100,00`, explicit TRY | With confirmed decimal-comma convention: 100.00 TRY, scale 2; otherwise unresolved numeric interpretation | Format exact accepted value; TRY alone cannot select separators | Owner/source confirmation, no promotion | H/O/P |
| G. `1.234,56` | With declared dot-group/comma-decimal convention: 1234.56; otherwise unresolved; currency separately required | No locale-only acceptance or guessed code | Original plus attributed confirmation | H/O/P |
| H. `1,234.56` | With declared comma-group/dot-decimal convention: 1234.56; otherwise unresolved; currency separately required | No reinterpretation as another magnitude | Original plus attributed confirmation | H/O/P |
| I. `١٬٢٣٤٫٥٦` | Declared Arabic digit/separator interpretation: 1234.56; denomination independent | Exact mapping; no mixed-script coercion | Source/confirmation tier unchanged | H/O/P |
| J. Turkish UI, historical SAR | Same SAR amount/state/precision | Turkish formatting with SAR code, not TRY | Historical tier | H/O/P |
| K. Arabic UI, historical TRY | Same TRY amount/state/precision | Arabic formatting with TRY code, not SAR | Historical tier | H/O/P |
| L. Turkey→Saudi | All prior money unchanged | No redenomination or automatic FX | Historical tier | H/O/P |
| M. Saudi→Germany | All prior money unchanged | No EUR inference | Historical tier | H/O/P |
| N. Legacy maintenance without code | Same amount, ABSENT currency, original precision possibly absent | Readable limitation; default USD forbidden | Existing maintenance evidence | H/O/P |
| O. Receipt explicit code | Source-asserted code; canonical amount only after numeric interpretation and authorized acceptance | Retain code and full accepted precision | Receipt-derived, not verified payment by parsing | H/O/P |
| P. Receipt ambiguous symbol | Denomination unresolved until explicit confirmation | No symbol-only currency identity | Raw receipt tier retained | H/O/P |
| Q. Offline capture then locale change | Captured explicit interpretation stays fixed; unresolved remains unresolved | No latest-locale reparse | Captured source/actor unchanged | H/O/P |
| R. Credits, different currency views | Same computation units and ledger | No conversion, money symbol substitution or balance change | Existing credit authority | H/O/P |
| S. Billing TRY, maintenance SAR | Two independently scoped values | Maintain distinct codes; no cross-record contamination | Provider event versus maintenance tier | H/O/P |
| T. Historical UNKNOWN after country change | Same explicit UNKNOWN | Still unknown, not inferred present-country currency | Historical tier | H/O/P |

Additional precision oracles: 100 and 100.00 have equal numeric value but separately retained declared resolution; a source unit price 1.2345 remains exact even for a currency usually displayed with two minor-unit digits; absent original precision on a stored 100.00 is not relabeled source scale 2.

## 26. Verification Changes Required

Do **not** edit V in this gate. A later authorized revision can use these exact decisions:

| V requirement | Resolved future oracle / remaining boundary |
|---|---|
| MONEY01 | KNOWN/UNKNOWN/ABSENT and precision-provenance distinction across receipt/maintenance/fuel/part histories |
| MONEY02 | Explicit numeric convention plus denomination independently required; exact digit mapping; ambiguous→unresolved/confirmation; malformed→rejected |
| MONEY03 | Exact decimal comparison, no canonical rounding, no lossy display or unauthorized FX, wallet invariant |
| MONEY04 | Money scale/parsing policy closed: source-preserving variable decimal scale, no currency-minor-unit truncation, absent source precision preserved; no storage type chosen |
| LOC01–02, META01 M1/M5 | Locale only changes presentation, not code/value/precision or queued interpretation |
| UNIT01–03, META01 M3 | Money is not a physical-unit conversion; fuel-price basis must be explicit; physical-unit precision remains OPEN |
| SYNC01–03 | Capture code/state, explicit numeric interpretation/scale and purpose; no current-locale reparse; changed meaning gets new identity |
| H01–04, MAINT01–02 | Direct loader/fingerprint/result/authority/version/snapshot tests for every currency state/display transformation; no monetary-normalization history input |
| COMP01–02, MIG02 | Preserve legacy currency absence, stored exact amount, source-precision uncertainty; no backfill |
| ADV01–02 | Execute all §23 attacks with canonical-state, ledger and privacy oracles |
| ACC01 K, EVID01–04 | Unknown/absent historical currency acceptance and exact independent decimal test evidence |
| READY03 | Remove MONEY04's money scale/parsing uncertainty only; retain unrelated gaps |

Still open/outside scope: jurisdiction/legal-country policy, DST/scheduling, physical-unit precision, catalog-equivalence review, search ranking, native localization acceptance, retention durations, regional legal/provider routing and exact migration artifacts. FX/pricing/tax/commercial policy remains unapproved, not implied by this closure.

Precision, parsing and display outcomes are testable semantic rules now. Exact future storage/harness design and code-list reference version must be documented in implementation evidence; they cannot change these policy outcomes. No tests were created/run and no production-readiness claim is made.

## 27. Explicit Non-Goals

No schema/migrations, implementation, billing changes, subscriptions or pricing, FX providers/rates/methods, storefront offers, tax logic, credits implementation, storage, catalog/Turkey data, Garage/ownership changes, Health/V2 work, Cost Intelligence, AI/Scanner, Passport, provider integrations, Capability/Entitlement Registry or production deployment.

Only `docs/canonical-money-currency-semantics-policy.md` is added. All three source documents, application code, existing tests and protected Health files remain unchanged. Historical data is not inspected for repair or rewritten.

## 28. Final Decision

Money semantics are explicit: exact source-preserving decimal meaning, independently established denomination, distinct absent/unknown states, captured numeric interpretation, read-only presentation and no automatic FX or historical repair. Currency establishes denomination, not evidence strength, ownership, subscription entitlement or Health truth.

This policy closes only money scale/parsing/meaning uncertainty for a later authorized verification revision. No next gate starts automatically.

MONEY POLICY READY FOR VERIFICATION REVISION