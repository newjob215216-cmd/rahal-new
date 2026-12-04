# Canonical Physical Units + Measurement Semantics Policy

## 1. Purpose

Define physical measurement meaning independently of locale, country, operating market, device settings, language, currency, subscription and display preference. Canonical meaning and presentation are separate.

This is a **design policy only**, not implemented behavior or executed verification. It closes the bounded UNIT03 decision, not other regional-foundation policy. No next gate starts automatically.

## 2. Scope and Sources

Sources: `docs/regional-context-separation-contract.md` §10; `docs/regional-context-verification-specification.md` UNIT01–03, H01–04, SYNC and compatibility requirements. `docs/canonical-money-currency-semantics-policy.md` remains independently authoritative for money and is not reopened.

Inspected clean baseline: `1a1113abb88753b7f1e65ffe430ca4bcfc189b77`. Existing evidence anchors in the source contract include metric ride display, fuel liters and Scanner KM. They are not proof of globally correct conversions or permission to alter existing mileage meaning.

All eight dimensions are covered: distance, speed, fuel volume, fuel economy, temperature, mass, torque and power. No schema, API, storage technology, numeric library or migration is chosen.

## 3. Canonical Measurement Definition

A canonical unit is the explicit, stable unit in which an accepted quantity's value has meaning. It is not the user's current display unit. Canonical does not necessarily mean all historical records use the same unit.

A measurement conceptually includes:

| Dimension | Meaning |
|---|---|
| Quantity kind | Distance, speed, volume, ratio, absolute temperature, temperature difference, mass, torque or power |
| Numeric value | Exact accepted value, or a distinct unknown/absent/invalid state |
| Canonical unit | Explicit unit and standard, never inferred from locale |
| Source value/unit | Original observation or entry, retained where genuinely captured |
| Source precision | Actually declared resolution, separate from accuracy and formatting |
| Provenance/context | Source, observation context, purpose and existing evidence authority |

Preserve existing known canonical units. Historical mile values remain mile-valued; future canonical references below do not authorize rewriting them. An existing field with an established unit contract has that contract's unit—not one guessed from country. A record with neither captured unit nor an established field contract remains unit-unestablished.

## 4. Canonical Reference Units

For future explicitly authorized **new measurement contracts**, the comparison/reference units are:

| Quantity | Reference unit | Required distinction |
|---|---|---|
| Distance | kilometer (km) | Path distance/odometer versus signed displacement |
| Speed | kilometer/hour (km/h) | Speed magnitude versus signed velocity |
| Fuel volume | liter (L) | US liquid gallon versus Imperial gallon |
| Fuel economy | L/100km, with distance/volume basis | Consumption ratio versus reciprocal distance-per-volume efficiency |
| Absolute temperature | kelvin (K) | Absolute temperature versus temperature difference |
| Mass | kilogram (kg) | Mass versus force/weight-force |
| Torque | newton meter (N·m) | Torque versus energy, despite shared dimensions |
| Power | kilowatt (kW) | Explicit horsepower standard |

These are semantic reference choices, not storage mandates or V9 adapters. Existing accepted representations remain stable and comparable only when unit/kind is established. Selecting reference K does not reinterpret a legacy Celsius value or a temperature-difference record.

## 5. Numeric Model and Source Precision

**Decision: exact rational arithmetic for accepted finite decimal source values and the conversions defined here.** A finite decimal denotes its exact rational value. Exact factors, offsets and divisions preserve that value; repeating decimal outputs remain exact rationals rather than silently rounded decimals.

Distinguish:

- Numeric value: mathematical quantity.
- Source-declared precision: captured resolution such as 5.2 versus 5.20, without invented digits.
- Storage representation: an implementation detail; database zeros do not establish source resolution.
- Display precision: formatting choice, not a new observation.
- Measurement accuracy: source-supported uncertainty/error, not decimal count.

No fixed decimal places, unit-specific arbitrary scale, floating-point epsilon or device/locale rounding defines canonical truth. Unknown/unrecorded original precision stays unknown/unrecorded. An exact conversion constant does not make a measured value more accurate.

Canonical conversion never rounds. A future implementation unable to represent the accepted exact meaning must explicitly reject or leave it unresolved, never truncate, overflow or silently substitute a nearest number. This selects mathematical semantics, not a database type.

## 6. Display Precision and Conversion Boundary

Presentation conversion is read-only and always derived from the original accepted canonical quantity, never from the last displayed/rounded number.

**Display decision:** show a terminating exact decimal without losing digits; where conversion is nonterminating, an exact fraction/mixed fraction with explicit unit is the policy-complete fallback. No arbitrary rounded decimal is authorized here. The source representation/resolution remains inspectable, and converted digits must not be presented as greater measurement accuracy. A future simplified approximate display needs separate approval and could never write back.

No presentation conversion emits domain evidence/history, updates a canonical revision or mutates old records. A future explicitly authorized new-input boundary may convert once from a deliberately supplied source unit to its established canonical contract, retaining captured source meaning. This does not grant a new measurement, odometer-correction or sync permission.

## 7. Distance

Here “mile” means **international statute mile**, exactly 1.609344 km. Nautical miles and historical survey miles are different units and cannot be silently substituted.

For explicit quantity values:

- km = miles × 1.609344.
- miles = km ÷ 1.609344.

One mile displays as exactly 1.609344 km; one km in miles has the exact rational representation 15625/25146 mi. Its decimal approximation is not a replacement canonical value.

Distance/odometer magnitudes are nonnegative. Signed displacement requires a separately explicit quantity kind/context; a negative mileage input cannot be reinterpreted as displacement. Frozen V9 mileage interpretation remains unchanged.

## 8. Speed

mph means international statute miles per hour, with one hour = 3600 seconds.

- km/h = mph × 1.609344.
- mph = km/h ÷ 1.609344.

Speed is not distance. A “10 mph” input cannot populate a 10-mile distance by suffix stripping. Signed velocity and nonnegative speed magnitude must remain distinct. No speed conversion changes a recorded ride, odometer or Health input.

## 9. Fuel Volume

Liter and litre are spelling variants of the same unit, exactly 0.001 cubic meter.

- 1 US **liquid** gallon = 3.785411784 L exactly.
- 1 Imperial gallon = 4.54609 L exactly.

US dry gallons are not US liquid gallons. Bare “gallon”/“gal” with no established standard is ambiguous and unresolved. Locale, country or device region does not choose the standard.

Fuel volume magnitude is nonnegative. A signed inventory adjustment is not an ordinary fuel-volume observation without explicit signed-delta context. Neither conversion nor co-occurrence with a price proves purchase volume or a transaction total.

## 10. Fuel Economy and Derived Quantity Kind

Fuel economy is not fuel volume. Preserve its form and denominator basis:

- Consumption: L/100km.
- Efficiency: km/L.
- US MPG: statute miles per US liquid gallon.
- Imperial MPG: statute miles per Imperial gallon, explicitly separate.

Given compatible interval distance `d` in km and fuel consumed `v` in L:

- consumption `c = 100 × v / d` L/100km, requiring `d > 0`;
- efficiency `e = d / v` km/L, requiring `v > 0`;
- US MPG `= e × 3.785411784 / 1.609344`;
- Imperial MPG `= e × 4.54609 / 1.609344`.

For positive values, `c = 100/e`. Equivalently US MPG `= (100 × 3.785411784 / 1.609344) / c`; use exact constants, not shortened 235.2-style approximations.

Underlying observations must refer to the same established interval/basis. Purchased fuel plus trip distance does not automatically prove consumed fuel. A directly source-reported economy figure can be represented as that source assertion with explicit units, without inventing underlying distance/volume measurements.

## 11. Derived Quantity Validity

Missing denominator, unknown unit, incompatible quantity kind, unavailable consumption/interval basis or malformed/nonfinite input yields **unavailable derivation with explicit reason**. It is not zero and not an invented canonical measurement.

Zero denominator never yields canonical infinity/NaN. With valid nonnegative inputs:

- `d > 0`, `v = 0`: consumption can mathematically be 0 L/100km; efficiency is unavailable.
- `d = 0`, `v > 0`: efficiency can mathematically be 0 km/L; consumption is unavailable.
- both zero: both unavailable.

Reciprocating zero economy is unavailable, not infinity. Mathematical validity does not prove an observation is physically accurate; retain provenance and interval limitations. Negative consumed volume/distance is invalid for these formulas, not silently absolute-valued.

## 12. Temperature

Absolute temperature and temperature difference are different semantic kinds:

- `°C = (°F − 32) × 5/9`.
- `°F = °C × 9/5 + 32`.
- `K = °C + 273.15`.
- `°C = K − 273.15`.

Examples: 32 °F = 0 °C = 273.15 K; −40 °F = −40 °C. Absolute temperature below 0 K is invalid, not clamped.

For a **temperature difference**, the offset does not apply: Δ°C = Δ°F × 5/9, ΔK = Δ°C. A difference of 32 °F is not an absolute 0 °C. Negative Celsius/Fahrenheit can be valid absolute temperatures; negative temperature differences can be valid. This does not authorize new domain sensors or limits.

## 13. Mass

“Pound” here means avoirdupois mass pound:

- 1 lb = 0.45359237 kg exactly.
- kg→lb divides by that exact factor.

Mass is not force: lb mass is not pound-force; a measured weight-force requires a distinct quantity and a known physical conversion basis, not generic unit relabeling. Absolute mass is nonnegative; signed mass changes require explicit delta context. No arbitrary gravity assumption converts a force measurement into bike mass.

## 14. Torque

The supported “lb-ft” torque representation means **pound-force foot**, not pound-mass foot:

- 1 international foot = 0.3048 m exactly.
- 1 pound-force = 0.45359237 × 9.80665 N exactly (standard gravity is part of the force-unit definition).
- 1 lbf·ft = 1.3558179483314004 N·m exactly.

Generic labels without an established force-foot torque convention remain unresolved. Torque and energy are not interchangeable merely because both use force×distance dimensions. Signed torque can be valid with explicit directional convention; an unspecified sign convention is not silently invented.

## 15. Power

Reference unit is kW, 1000 W. Horsepower needs an explicit standard:

- Mechanical horsepower (550 foot-pound-force/second): 0.74569987158227022 kW exactly.
- Metric horsepower (75 kilogram-force meter/second): 0.73549875 kW exactly.

Bare “hp,” unspecified electrical/boiler horsepower or an unrecognized standard is unresolved rather than assumed mechanical. Other standards need an explicitly approved definition before conversion.

Power and torque are different kinds. Torque-to-power derivation requires valid angular-speed context and is not authorized as a generic conversion here. Signed power can represent directed flow only with explicit source convention; an ordinary magnitude cannot silently gain a negative-flow meaning.

## 16. Positive, Negative, Zero and Missing Values

Positive values and zero are accepted only under the declared kind/context. Zero is a recorded quantity, never a substitute for missing/unknown.

Negative is kind-specific: valid for supported absolute °C/°F ranges, temperature differences, signed torque/power/deltas with explicit conventions; invalid for distance/speed/fuel-volume/mass magnitudes. A display transformation cannot choose a new sign convention.

**UNKNOWN quantity/unit:** explicitly declared unavailable. **ABSENT:** no quantity/unit was recorded or established by the original field contract. **INVALID:** supplied meaning violates its kind, grammar or finite-value rules. **UNRESOLVED:** plausible text/unit has more than one meaning.

No ABSENT→UNKNOWN historical synthesis, UNKNOWN→known guess, invalid→zero coercion or lost precision reconstruction. Invalid/unresolved source evidence can remain readable without acceptance as a canonical measurement.

## 17. Locale, Country and Input Interpretation

Arabic/Turkish UI does not force a unit system. Saudi/Turkey operation or device region does not rewrite historical metric/nonmetric units. Currency, language and paid tier establish no unit authority.

Unit preference is presentation context only. For explicitly authorized new input, source unit/standard and numeric interpretation must be supplied deliberately or by an established source contract. Ambiguous decimal/grouping separators and mixed digit conventions remain unresolved until explicit interpretation; known unit does not resolve an ambiguous number.

Unicode/localized labels can display an established unit but cannot rename catalog keys or rewrite source evidence strings. No currency/money parsing or precision policy is redefined.

## 18. Offline and Sync

Preserve the captured canonical kind/value/unit, source value/unit/precision where genuinely captured, provenance, numeric interpretation and original command identity. Presentation preference may be retained as captured context but cannot override those values.

Offline locale or unit-preference changes alter rendering only. A queued 10 mi observation cannot replay as 10 km because today's setting is metric. Missing original unit remains missing; no reparse under latest locale.

Changed semantic meaning requires a new authorized command identity, subject to existing revision, epoch and idempotency/access rules. Repeated replay uses existing mechanisms, not a new unit-sync design. Conversion does not give a stale owner permission to write.

## 19. Health Noninterference

Changing only display unit, locale, country, preference or presentation conversion leaves V9 input meaning, maintenance applicability, evidence fingerprint, result, authority, provenance, version, snapshot meaning, input revision, invalidation and recalculation triggers unchanged.

**Critical mileage boundary:** existing V9 mileage semantics and authorized odometer inputs remain frozen. This policy's new-contract reference units neither convert historical V9 values nor authorize adapting V9 to miles or rational representations. A future input boundary unable to preserve exact approved semantics must reject/defer rather than silently round into V9.

Future verification must compare real loader inputs, maintenance applicability, fingerprints, persisted revisions/snapshots and event/calculation traces at fixed canonical evidence and calculation time. Mutants that insert unit conversions into Health inputs, emit generic evidence events or trigger recalculation must fail. Frozen-file hashes are supplementary, not domain proof. No tests are executed here.

## 20. Maintenance, Fuel and Service Intervals

Converting a displayed interval or mileage does not create a maintenance fact, completion, odometer event or changed applicability. A translated unit label is not new evidence. Existing time-versus-distance service intervals remain distinct; this policy does not decide scheduling.

Fuel liters/gallons require explicit identity. Fuel economy requires the valid basis in §§10–11. No inference of fuel price, total cost, quantity basis or verified purchase from a bare number. Money Policy alone governs monetary meaning; this gate does not implement Cost Intelligence.

Existing catalog configuration/source dimensions, component fitment and maintenance rule selection do not depend on the chosen display units.

## 21. Evidence, Accuracy and Privacy

Owner-entered 10,000 km remains owner evidence after miles conversion. Receipt-derived 5.2 L remains receipt-derived, not verified purchase through normalization. Correct units do not prove a sensor's accuracy, receipt authenticity or manufacturer authority.

Conversion preserves provenance and any genuinely supplied accuracy/uncertainty metadata. Do not infer an error bar from displayed digits, or silently attach precise new uncertainty to an unqualified source.

No unit conversion creates ownership, entitlement, Credits or billing authority. Measurement display grants no new access to ride, location, receipt or historical data. Existing owner/epoch privacy remains authoritative.

## 22. Compatibility and Boundaries

Preserve old IDs, canonical values/units under their established contracts, source strings, histories, precision limitations and V9 snapshots. No backfill, reinterpretation, mandatory migration or destructive normalization.

Keep separate: unit semantics; measurement accuracy; display formatting; storage representation; evidence authority; Health; Money; Billing/Credits; catalog identity; maintenance applicability. Exact rational semantics for physical conversions do not change Money Policy's exact finite-decimal acceptance rules.

Historical mile-canonical and km-canonical records can coexist without migration; comparison uses explicit quantity/unit interpretation at a read boundary. Unknown legacy units cannot be made comparable by guessing.

## 23. Abuse and Falsification Cases

These are **FUTURE TEST REQUIREMENTS**, not executed tests. Inspect canonical state, original source/precision, evidence authority and Health traces, not only formatted output.

| # | Attempt | Required oracle |
|---|---|---|
| 1 | Arabic UI changes km into canonical miles | Same original kind/value/unit |
| 2 | Turkish UI changes metric meaning | Presentation only, no canonical write |
| 3 | Device region rewrites history | Stored unit/value unchanged |
| 4 | Saudi→Turkey rewrites quantities | No reinterpretation/revision |
| 5 | “gallon” silently becomes US | Unresolved until standard established |
| 6 | “gallon” silently becomes Imperial | Same refusal to guess |
| 7 | Multiplicative-only °F→°C | 32 °F must equal 0 °C; wrong implementation fails |
| 8 | Repeated km→mi→km drift | Exact original quantity and zero canonical writes after 1,000 switches |
| 9 | Rounded display written back | No canonical mutation; exact fraction fallback where needed |
| 10 | DB zeros become source precision | Original precision remains unrecorded |
| 11 | Unknown unit coerced to known | No converted canonical result |
| 12 | Zero denominator creates infinity/NaN | Explicit unavailable derivation |
| 13 | km/L relabeled L/100km | Reciprocal formula required; zero/missing basis unavailable |
| 14 | US MPG relabeled Imperial MPG | Distinct gallon factors, no identical-value relabel |
| 15 | Unit preference changes Health | Full §19 input/result/fingerprint/revision/trace equality |
| 16 | Conversion creates maintenance evidence | No new fact/history/completion |
| 17 | Unit normalization promotes evidence | Same source and verification tier |
| 18 | Replay uses current unit/locale | Original captured meaning/idempotency retained |

Additional falsifiers: Δ°F mistaken for absolute °F; lb mass mistaken for force; mechanical hp mistaken for metric hp; torque mistaken for energy/power; absent unit turned UNKNOWN; an approximate conversion factor used as exact.

## 24. Invariants

- **U1:** Canonical meaning is independent of display unit.
- **U2:** Locale does not imply canonical unit.
- **U3:** Country does not imply historical canonical unit.
- **U4:** Device preference does not rewrite history.
- **U5:** Conversion is read-only unless separately authorized new-input behavior exists.
- **U6:** Database representation cannot invent source precision.
- **U7:** Display rounding cannot rewrite canonical value; this policy permits no silent lossy display.
- **U8:** Incompatible units/kinds cannot be silently coerced.
- **U9:** US liquid gallon ≠ Imperial gallon.
- **U10:** Absolute temperature conversion is offset-aware; differences have separate semantics.
- **U11:** Derived quantities preserve kind, interval and denominator meaning.
- **U12:** Zero denominator never yields canonical infinity/NaN.
- **U13:** Unknown is not guessed.
- **U14:** Absent is not synthesized into unknown.
- **U15:** Unit semantics do not increase evidence authority.
- **U16:** Unit semantics do not alter ownership.
- **U17:** Unit semantics do not alter entitlement.
- **U18:** Unit semantics do not alter Credits.
- **U19:** Unit semantics do not alter Health truth.
- **U20:** Offline replay cannot reinterpret old commands using current preferences.
- **U21:** Canonical arithmetic is exact under the rational model and exact factors/offsets.
- **U22:** Lost source precision remains unknown/unrecorded.
- **U23:** Numerical precision is not measurement accuracy.
- **U24:** Existing V9 units/interpretation are not replaced by new reference contracts.

## 25. Acceptance Scenarios

All rows are **FUTURE TEST REQUIREMENTS**. Shared conditions: authorized read/input only; unchanged evidence authority; no additional privacy access; §19 domain-level Health noninterference; no writes from display; original offline meaning retained. Numeric examples are mathematical oracles, not reported executions.

| Case | Fixture/action | Expected meaning/display | Forbidden outcome |
|---|---|---|---|
| A | 1 km canonical, km display | 1 km, source resolution retained | Added accuracy or write |
| B | 1 km canonical, miles display | Exact 15625/25146 mi; canonical remains 1 km | Rounded miles replacing km |
| C | 1 statute mile canonical, km display | 1.609344 km; original mile value stable | Historical migration/rekey |
| D | Turkish UI, metric record | Same metric quantity, translated presentation | Locale unit authority |
| E | Arabic UI, metric record | Same quantity, localized formatting | Miles inferred from language |
| F | Saudi context, historical metric | Metric meaning retained | Country rewriting unit |
| G | Turkey context, historical nonmetric | Explicit historical unit retained | Automatic canonical km conversion |
| H | 1 US liquid gallon | 3.785411784 L exactly | Imperial factor |
| I | 1 Imperial gallon | 4.54609 L exactly | US factor |
| J | Bare “gallon” | Unresolved standard; source readable | Country/default standard |
| K | 32 °F absolute / −40 °F | 0 °C / −40 °C, respectively | Multiplicative-only conversion |
| L | Repeated °F→°C→°F | Exact original; derive each view from original | Accumulated rounding drift |
| M | 20 km/L with explicit basis | 5 L/100km via reciprocal | Relabeling 20 L/100km |
| N | 5 L/100km, positive basis | 20 km/L | Missing-basis inference |
| O | 20 km/L→US MPG | Exact 20×3.785411784/1.609344 | Imperial gallon assumption |
| P | Same efficiency→Imperial MPG | Exact 20×4.54609/1.609344, distinct from O | Same numeric US MPG label |
| Q | Zero/missing denominator | Unavailable ratio with reason; §11 valid zero numerators handled separately | Infinity, NaN, default zero |
| R | Explicit unknown unit | UNKNOWN retained, conversion unavailable | Guessed km/L/etc. |
| S | No unit captured/established | ABSENT retained, no invented UNKNOWN | Silent unit backfill |
| T | Offline 10 mi then locale/unit switch | Replay original 10 mi semantics and source precision | Replay as 10 km |

Additional required dimension cases: 60 mph = 96.56064 km/h; 1 lb mass = 0.45359237 kg; 1 lbf·ft = 1.3558179483314004 N·m; mechanical/metric horsepower use their distinct exact §15 factors; negative/zero/unknown inputs follow each quantity's kind constraints.

## 26. Required Verification Revision and Remaining Questions

No edit to the Verification Specification occurs here. A later authorized revision can:

- Close UNIT03 with §§3–16's unit references, exact rational model, precision preservation and display fallback.
- Strengthen UNIT01 for all eight dimensions, signed-kind distinctions, missing basis, ambiguous gallon/hp and absolute/delta temperature.
- Replace UNIT02's proposed rounding tolerance for new physical conversion with exact semantic preservation and explicit unsupported-input handling. This policy chooses no least-significant-unit storage scale; no epsilon may hide drift.
- Extend H01–04 and MAINT01–02 with U19/U24 domain-level noninterference.
- Extend SYNC01–03, COMP01–02, ADV and acceptance matrices with U1–U24 and A–T.
- Retain all unrelated gaps and Money Policy decisions unchanged.

**Remaining unresolved in-scope unit-policy questions: none for the listed dimensions and supported standards.** Unrecognized standards remain explicitly unresolved inputs, not permission to invent factors. Approximate compact displays, additional unit standards, storage/harness choices and new input authorization require separate approval/evidence, not silent implementation choices. Accuracy models, scheduling and Money are not decided here.

## 27. Explicit Non-Goals

Only `docs/canonical-physical-units-measurement-semantics-policy.md` is added. No code, schema, migrations, tests, catalog/Turkey data, Garage/Maintenance/ownership, Billing/Subscriptions/Credits, storage, Passport, AI/Scanner, Maps, Community, providers, Health architecture or protected Health files change.

The regional context contract, lifecycle policy, Money Policy and Verification Specification remain untouched. No tests are executed or passing verification claimed. Exact mathematical examples are policy oracles, not runtime results.

## 28. Final Decision

All eight required dimensions now have explicit quantity/unit, precision, conversion, invalid/unknown and preservation semantics. Exact read-only conversion and established historical/V9 interpretation take precedence over presentation convenience. The policy is ready to inform a separately authorized verification revision, not implementation.

UNIT POLICY READY FOR VERIFICATION REVISION