# Authority × field coverage

The gate keeps separate namespaces for physical/request type validity, authority relationships, identifiers, branch semantics, lifecycle semantics and dimension separation. A type test cannot discharge an authority cell.

For each ID, owner, epoch, identity and verification authority contexts separately execute:

| Suffix | Disposition being tested |
|---|---|
| trusted | Canonical trusted context and source-permitted command |
| lower | Client data cannot establish trusted ownership |
| equal | Agreement does not create an additional authority |
| conflict | Conflicting lower fields are ignored where outside the allowlist; forbidden verification claims deny |
| missing | Missing selected parent cannot be replaced by client declarations |
| override | Lower data cannot reassign trusted context |
| malformed-trusted | Malformed trusted fixture context rejects |
| malformed-lower | Source-specific ignore versus forbidden-authority denial |
| owner | Conflicting selected owner denies |
| epoch | Stale command epoch denies |
| identity | Conflicting motorcycle identity denies |

Exact examples: `01/authority/owner/conflict`, `02/authority/verification/override`, `06/authority/epoch/malformed-trusted`, `07/authority/identity/identity`. All 308 keys are expanded in the coverage evidence.

The model does not make an owner a verifier. The “trusted” scenario is the existing valid server/selection context, not permission to author forbidden verified evidence.

Server-only maintenance metadata is separately tested through each physical/request/update field cell. Client values outside the writable allowlist do not overwrite the retained fields. Whole-body request hashing still changes when additional client fields change.

The retained suite additionally reproduces immutable maintenance markers, forbidden evidence labels and preclaim guard ordering. Source anchors: `routes/sync.ts:151–275`, `lib/evidenceAuthority.ts:63–88` and the retained qualification authority vocabulary. No new authority ranking or last-write-wins rule was introduced.

**Named authority suite:** 308 checks / 441 assertions. This proves EXPECTED relationships, not authentication or native provenance.
