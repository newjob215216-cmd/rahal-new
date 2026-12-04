READ-ONLY ADVERSARIAL SOURCE REVIEW · NO PRODUCTION CHANGES · NO NATIVE QUALIFICATION · NO ACTIVATION

# Planned-abort identity and error precedence

## Receipt classification is not payload classification

* `sync.ts:69–101`: the atomic INSERT returns operation_id; returned rows alone establish NEW_INSERT_CONFIRMED. Otherwise the helper reads the prior hash and returns EXISTING_MATCH with its response. Probe sites `:190–200` and `:565–567` return an existing response before the Symbol cut.
* `ride.ts:145–154`: INSERT returning rows determines the new branch. No returned row means prior receipt lookup/hash check and return of prior response, before the Symbol.
* `garage.ts:305–314` and `:893–902`: `.returning()` row presence determines a new receipt. Existing response is wrapped for replay and returned before the Symbol.

Null, malformed or legacy response JSON cannot create the NEW discriminator or an insertion result. A malformed response can cause later presentation failure or unusual replay output, but cannot forge a Symbol, match a request-local Symbol identity or authorize final insertion. An absent prior row can fail a lookup rather than continue as NEW.

Each request constructs a fresh `Symbol("D1 planned probe rollback")`. A new Symbol with the same description, a string or an object with a similar shape is not equal. Database JSON cannot hold that lexical identity.

## No-domain-effect probe cut

At each receipt-bearing probe, `isProbe` skips final owner acquisition. Only validation/read/receipt work precedes the deliberate Symbol; the domain suffix follows it. That provisional receipt is deliberately rolled back. An ordinary callback error can also trigger rollback, but not the special final continuation.

Garage's optional no-receipt branch is separate: it executes once without that probe insertion/signal. It is not proof of receipt insertion and is not mislabeled a planned abort.

## Disposition gates identity

Executor stores callback rejection at `transactionDisposition.ts:133–135`. Full rollback/I and clean release must finish before exact identity is thrown at `:167`, outside the infrastructure catch.

Every failure during rollback, status observation, release or finalization instead throws a fresh infrastructure Error. The route identity guards are at sync `:531,:604`, ride `:487`, garage `:432,:946`; only the exact lexical Symbol leads to final. The executor has no knowledge of that private Symbol and cannot manufacture it from ordinary error text.

## Precedence table

| Events | Outcome delivered |
|---|---|
| callback error; clean rollback and release | exact callback error, no wrapping |
| callback error; rollback rejects or invalid proof | infrastructure Error; original callback identity withheld |
| callback error; fatal latch before rollback | no rollback SQL; infrastructure Error after destructive disposition |
| callback pending; fatal event | latch only until callback settles: F1, not an immediate terminal notification |
| callback success; COMMIT ambiguous | COMMIT_UNKNOWN; infrastructure Error; no recovery rollback |
| confirmed COMMIT; release throws | COMMIT_CONFIRMED + DISPOSITION_UNCONFIRMED; infrastructure Error |
| confirmed ROLLBACK; release throws | ROLLBACK_CONFIRMED + DISPOSITION_UNCONFIRMED; private Symbol withheld |
| destructive release throws | DISPOSITION_UNCONFIRMED; no retry/plain release |
| fatal event before accepted proof | no clean continuation; prior known outcome is not upgraded without proof |

The catch may replace the original transport/setup Error with fixed text, and finalization sets phase FINALIZING. That reduces diagnostic provenance but does not change a previously confirmed transaction outcome. It avoids leaking arbitrary SQL/request/error content.

Raw ride's outer handler (`ride.ts:495–498`) still defaults to HTTP 400 for a non-conflict infrastructure Error; other routes commonly use 503. This inconsistency is unchanged, not silently repaired, and does not launch a second domain attempt within these routes. External client retries are outside this source review's certified reach.
