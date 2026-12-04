# Component lifecycle contract

Component instances are separate from legacy `parts`. Existing parts remain generic editable records; no migration infers that a legacy part is installed, removed, OEM, compatible, or assigned a profile.

## Identity, slots, and configuration

`component_types.type_key` is an extensible taxonomy. A motorcycle's `slot_key` is an explicit position key, not a type-wide singleton: `front`, `rear`, `front-left`, and `front-right` are distinct slots when the owner supplies them. `default` means only that no more specific slot was supplied; it does not authorize another occupant in that slot. The database enforces one `CURRENT` instance per motorcycle and slot. `STAGED` has no installation fact, while `REMOVED` preserves its install and removal facts.

Profile assignment is available only through a row for the motorcycle's **persisted exact** `configuration_id`, the component type, and slot. Engine, variant, market, and language are inherited from that referenced configuration. An `UNKNOWN` catalog dimension is a literal dimension, not a wildcard, and a missing assignment does not assert compatibility. Profile versions are immutable; an instance stores both the profile ID and version at selection. Profile baseline parameters are followed by bounded exact-configuration overrides, then by explicitly attributed instance overrides where the profile's override policy permits them. No wear formula is evaluated here.

OEM status uses `true` (OEM), `false` (aftermarket), or `null` (unknown); fitment is an explicit reported status with provenance and must not be inferred from model names or AI output. Omitted fitment provenance is `UNKNOWN`, not an owner claim; an explicitly supplied `OWNER_REPORTED` value attributes the owner's claim without verifying it. Evidence links require the same motorcycle and current owner. An AI extraction alone does not become verified evidence.

Assignment and instance overrides are stored as separate immutable-at-creation snapshots with separate reasons. A profile parameter's `maxOverrides` limits the total number of override entries contributed across both layers for a selected profile (including a repeated key at both layers); the strictest limit among overridden parameters applies. The effective value takes the instance entry when both layers name the same key, but the original assignment and instance entries remain reconstructable. Each layer must independently satisfy the profile's allowed keys, value constraints, and required reason. Profiles with no overrides do not require a reason. Existing instances created before this forward migration retain their original effective override under the instance field; their historical layer cannot safely be inferred.

## Commands and read compatibility

Authenticated owner commands are under `/api/motorcycles/:motorcycleId/components`. Mutations use dedicated staged-create, activate, remove, and replace operations, each with an idempotency operation ID and transactional audit/transition rows. Replacement removes the previous occupant and activates the successor in the same transaction. Lifecycle transitions are authoritative; History composes its component events directly from them, suppressing replacement-internal create/activate steps so one replacement appears once. Generic `parts`, maintenance records, and `/sync/mutate` retain their existing semantics. No component entity type is added to `/sync/pull`: older clients consume a fixed set of sync entity types and may not understand a new one. New clients should use the dedicated component reads and commands.

## Existing authority boundaries

### Configuration Truth Boundary foundation

“Other apps know the rider. RAHAL knows the motorcycle.”

The API exposes an additive, read-only `configurationTruth` projection. It is
computed from existing records, without a migration, new service, verifier
workflow, or changes to persisted lifecycle snapshots:

| Concept | Current semantics |
| --- | --- |
| `catalog_selected` | The motorcycle references its saved catalog configuration. The component catalog endpoint describes this selection, not installed equipment. Selection does not establish OEM authority, compatibility, or a physical-bike match. |
| `owner_claimed` | Legacy freeform identity or an owner-managed component record. For a component, a profile reference does not upgrade the instance claim. This classification does not change an omitted/`UNKNOWN` fitment provenance into `OWNER_REPORTED`, or attribute a transferred claim to its new owner. |
| `verified` | Reserved semantic concept requiring an independently authorized, scoped configuration attestation. No such configuration verifier workflow exists here. The current API therefore always reports `verification.status: unverified`, `authority: null`, and reason `NO_CONFIGURATION_VERIFIER_WORKFLOW`; it cannot emit `verified`. |
| `installed` | Separate lifecycle dimension: only `CURRENT` projects as installed; `STAGED` and `REMOVED` project as staged and removed. A motorcycle/catalog projection uses not_applicable. This is the recorded lifecycle, not independent physical inspection. |

`provenance.kind` distinguishes catalog references, legacy owner records, and
component records; `recordedValue` preserves the existing component provenance
label verbatim (including UNKNOWN or historical verification-like labels).
These labels are not verifier credentials. `catalogAuthority: not_established`
explicitly avoids declaring the current imported/curated catalog OEM-authoritative.
`CONFIRMED` fitment, an OEM checkbox, source text, profile selection, a linked
document, or a verified service record cannot authenticate the whole motorcycle
configuration. Existing maintenance evidence semantics remain separate and unchanged.
AI and commercial relationships confer no verification authority.

The projection is returned on garage create/list/detail/profile-patch/trash reads,
component list/detail/commands (including idempotent replays and both replacement
instances), the component catalog envelope, and non-delete motorcycle sync
responses/pull payloads. Legacy fields remain unchanged. It is computed at the
response boundary: audit records, operation receipts, persisted sync payloads,
Health inputs and snapshots do not acquire this field. Clients must not echo this
read-only object in commands; unrelated historical response shapes stay intact.

Authenticated garage create/profile/legacy-part commands, dedicated
component commands, and motorcycle/part sync mutations reject supplied truth/authority fields
with HTTP 403 `CONFIGURATION_TRUTH_FORBIDDEN`, rather than silently dropping them.
The existing component workshop/manufacturer fitment rejection retains
`COMPONENT_VERIFICATION_FORBIDDEN`. Nested `component`, `initialService`, and
sync `data` are checked before writes or receipt replay. Owner maintenance writes
retain their existing validation and immutable-record error precedence; this
guard does not intercept maintenance or mileage commands. Owner fitment reports, document
provenance, source/notes text, and permitted profile parameters remain usable;
they confer no authority. No configuration approval endpoint or privileged
caller bypass has been introduced.

The new projection contains no actor IDs, evidence IDs, or source/override free
text. Existing ownership/epoch authorization and transfer redaction still apply;
transferring the motorcycle neither verifies nor reattributes its claims.

This is **not D01 closure** and implements none of Health V2. The proposed
`health-v2-d01-catalog-authority-specification-v2-1.md` is a proposal, not shipped
authority semantics. The original D01 decision text was unavailable for this
implementation; a differently labelled readiness document is not a substitute.
Remaining D01 scope includes accepted source/scope policy, OEM claim evidence,
independent reviewer/approver authorization and decisions, physical-bike match,
conflict/revocation/effectivity handling, immutable authority versions and replay,
and explicit approval of downstream authority-dependent consumers. This
foundation intentionally does not implement these workflows; it preserves the
existing saved-configuration applicability boundary described below.

Component mileage is a reported installation/removal fact, bounded by the motorcycle's authoritative current mileage. It never updates `motorcycles.current_mileage`, and pending corrections or observations are not promoted to odometer authority. A future explicit same-bike mileage-event reference can strengthen provenance without creating a second authority.

The existing maintenance loader in `artifacts/api-server/src/routes/maintenance.ts` derives applicability from the motorcycle's persisted `configuration_id` and the referenced catalog row, including manufacturer, model, model year, engine, variant, market, and language. Missing configuration references fail explicitly with `CONFIGURATION_UNRESOLVED` or `CONFIGURATION_UNAVAILABLE`; loose legacy fields do not substitute for the saved configuration. Request variant/market/language values still undergo the existing completeness check, and completion passes body applicability through the request wrapper, but neither overrides the saved calculation context: reads and completion both calculate with `loaded.context`. Component profile lookup likewise uses the persisted exact configuration ID. This foundation leaves those calculation flows unchanged. Saved-configuration applicability authority is not OEM authentication or independent verification of the physical motorcycle.

Garage clear retains recoverable component facts but detaches private evidence links. Ownership transfer preserves nonprivate lifecycle transitions while redacting prior-owner actor, operation identity, evidence, and unstructured details; the current owner reads the surviving timeline. Permanent deletion and account erasure purge motorcycle-scoped components and transitions, not reusable catalog profiles.