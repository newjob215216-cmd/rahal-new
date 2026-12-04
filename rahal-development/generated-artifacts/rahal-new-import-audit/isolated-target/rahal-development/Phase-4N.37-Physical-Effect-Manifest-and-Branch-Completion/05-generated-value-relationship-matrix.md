# Generated-value relationships

| Value | Established relationship | New validation | Remaining limitation |
|---|---|---|---|
| Private motorcycle ID | Caller-supplied or server UUID, stable within operation | Expected UUID-kind ledger | Create-time capture and retry integration missing |
| Public motorcycle ID | RAHAL-MC plus 32 uppercase hex digits, reservation relationship | Structural ledger; retained reservation contract | Full attempt/outcome manifest missing |
| Ownership UUID | Separate server-generated row identity | Distinct ownership-id kind | Full ownership write/conflict integration missing |
| Mileage event UUID | Separate event identity | mileage-id kind | Contextual hash and operation integration missing |
| Knowledge profile UUID | Separate from motorcycle/ownership | profile-id kind | Configuration conflict branch integration missing |
| Maintenance UUID | Initial-service maintenance row identity | Coupled service issuance/use check | Full create transaction integration missing |
| Profile audit UUID | One ID for each actually changed field | Operation-bound audit capture | Full profile/Y/receipt bundle missing |
| Change row identity | Database-generated change key, not entity key | Positive safe-integer change-id kind | Selected publication manifests omit actual generated sequence key |
| Timestamps | SQL transaction and application captures can differ | Separate delete/clear/publication inputs | Full clock-origin/capture validation missing |
| Classification | Derived from ordered owner garage and permanent capacity | Retained deterministic model through branch wrapper | Full entitlement/subscription source baselines not integrated |
| Receipt identity | Route namespace and owner/op, not arbitrary generated UUID | Explicit selected manifest receipt slots | Optional/replay/body-hash matrix missing |

The ledger is explicitly EXPECTED and cannot accept observed:true or caller origin. It rejects missing captures, wrong values/kinds/operations and fresh same-kind identity reuse. It does **not** authenticate the ledger or prove a server generator ran. Such a claim would cross the blocked native boundary.

Generated UUID values need not equal one another. Equal clock values are permitted. No exact random output is imposed universally.
