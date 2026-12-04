# Executed boundary and oracle independence

## Continuation 2 — row ledgers and independent expectations

The new actor has a schema-informed, in-memory row ledger. Actual source query calls act on that ledger; separate vector constructors provide expected rows, generated-value call sequences, responses and wire projections. Expectations never call the candidate or production identity/hash helper.

Ownership insertion, conflict and no-op are distinct. The conflict case uses a generated UUID colliding with a valid ownership row for another existing motorcycle; it does not seed an orphan ownership row. Configuration conflict retains the existing profile UUID and data; another configuration receives its own profile.

Garage cases compose parent creation, mileage, profile creation, optional maintenance, publication, receipt and source response. They include duplicate-parent preservation, absent maintenance, receipt-free creation, contextual conflict, replay, collision/exhaustion and late failure. Profile cases cover all five editable fields, multi-field changes, unchanged/null-empty values, reason handling, defaults, differing row/Y revisions, legacy receipt schema, replay and late receipt-update failure.

Ledger state after failure is a **speculative statement-state projection**, not committed or rolled-back database state. Every trace keeps `committedEffects: NOT ESTABLISHED` and `nativeProofVerified: false`. Publication rows explicitly leave cursor unresolved. The ledger is not a general PostgreSQL emulator.

## New source-executed fixtures

`source-identity.cjs`, `source-profile.cjs` and `source-maintenance.cjs` read and transpile bounded current source into VM contexts. Scripted query outcomes and generator inputs replace external IO. They do not import application runtime modules, contact a database, patch runtime hooks or establish native issuance.

Separate literal/retained-oracle factories construct expectations. Candidate execution is never used to obtain an expected UUID, public ID, hash or row. Traces preserve source inputs, independent expectations and observed calls/results. Every leaf of the expected observation also receives a deletion attack.

Observation limits matter: statement values are not a complete persisted-row/default ledger; scripted INSERT outcomes do not independently establish database conflict effects. UUID observations are source calls using scripted providers. Cursor values are explicitly scripted database defaults, **not actual native PostgreSQL allocation**. These limits prevent closure.

The new profile cases do execute update → audit → Y → publication → receipt in the same source invocation. Physical audit defaults, complete field/state coverage and outer response/replay integration still need completion.

New harness: .qualification/phase4n24/contracts49/.

IDs 50–51 reuse retained independent parent vectors and assertion cases from contracts46. IDs 52–54 reuse retained independent sequence and state cases from contracts47. The candidate parent/sequence execution is compared against those separately constructed expectations. No candidate return is used to construct an expectation.

The new harness does not complete generated-capture instrumentation. It records concrete inputs, expectations and accept/reject assertions when run with --trace. This is partial retained-coverage evidence, not full requirement-to-source-to-observed-effect tracing.

Persisted fields, response fields, epoch/Y relationships and late-failure projections present in those vectors are compared in full. Their scope is bounded by the retained cases. Attempted effects never establish transaction commitment. No native issuance, rollback or database sequence allocation is established.
