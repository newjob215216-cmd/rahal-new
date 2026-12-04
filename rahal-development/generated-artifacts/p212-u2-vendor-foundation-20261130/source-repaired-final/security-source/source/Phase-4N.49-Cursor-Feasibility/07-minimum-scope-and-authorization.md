# 7. Minimum additional boundary

## Recommended smallest evidence path

Authorize a **bounded disposable native PostgreSQL cursor campaign**, implemented only in qualification infrastructure, after review of the binding and observer plan.

1. Reuse the repository's private local cluster/session-verification approach. Verify readiness and private identity before application loading. No shared development or production database.
2. Use existing schema/migrations unchanged in a fresh disposable database. No new columns, triggers, sequences, migrations or production instrumentation.
3. Supply a reviewed binding that genuinely reaches each of the five existing callbacks through the approved authentication/authorization/access composition. The old reduced adapter is not approved merely because it names all routes.
4. Use separate qualification owners/operation IDs and declared baseline rows. Execute the existing production callback code unchanged. Do not add cursor to inserts, change executor semantics or generate expected cursor numbers.
5. With a verified independent database client, capture before/after sync_changes rows using a lossless representation such as `cursor::text`, plus Y, receipt and relevant domain state. Preserve exact values and source/runtime/invocation provenance. Correlate by isolated actor/entity and actual row deltas; cursor is not itself an operation ID.
6. Capture actual mutation responses and, where needed, the existing sync-pull response. The five-POST whitelist does not currently admit pull: any fixture-only read-route extension needs review.
7. Independently compare captured values and associations. Expected cursor properties/relationships must not be computed by running the candidate or by assuming sequence offsets. Verify database text versus application numeric serialization without silently rounding.
8. Exercise applicable replay, duplicate, conflict and failure cells. Preserve all prior evidence; write a new campaign directory and record failures without unauthorized retry.

## Explicit authorization required

Permission must specifically cover private PostgreSQL startup/setup/teardown, applying existing migrations and disposable seeds, approved auth/route loading and HTTP execution, independent database reads, fixture-only observer/ingestion wiring, and the exact five-callback case matrix.

A trusted observation/ingestion path is required; the current native boundary cannot accept ordinary caller-supplied declarations as proof.

If allocated-but-rolled-back values are mandatory, additionally authorize a reviewed fixture-only same-session observation mechanism before termination, or establish that already available passive evidence actually contains those values. Neither the current insert acknowledgement nor the retained observer provides that capture. Such a mechanism must not alter production code, executor behavior, or assert unproved concurrency semantics. Its acceptability must be decided before implementation.

No production instrumentation, schema alteration or new external service is inherently needed for committed cursor observation. Additional fixture code and native execution are needed. Runtime prerequisites remain unverified.

No part of this proposed authorization was granted or exercised by this investigation.
