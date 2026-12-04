PLAN / SCOPE FREEZE · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# Frozen D1 semantic contract

Only the transaction callee changes at these existing local closures:

| Producer | Entry binding | Private abort / final catch |
|---|---|---|
| Sync mutate | `routes/sync.ts:153` | `:200`, `:531–532` |
| Sync clear | `routes/sync.ts:558` | `:567`, `:604–605` |
| Raw ride | `routes/ride.ts:143` | `:154`, `:487–488` |
| Motorcycle create | `routes/garage.ts:302` | `:314`, `:432–433` |
| Actual legacy ride create | `routes/garage.ts:890` | `:902`, `:946–947` |

All paths above are beneath `artifacts/api-server/src/`. Callback bodies, prepared values, current catches and fresh-domain suffixes remain unchanged.

## Invariants that implementation may not reopen

1. Initial matching committed receipt is terminal historical replay. No later O, current-bike/session/ownership/epoch gate or final execution.
2. Only insertion-confirmed NEW provisional receipt reaches the deliberate full-rollback path; no domain/Y effects or committed placeholder in that probe.
3. Clean full rollback ends provisional priority. A peer may win with same or different hash.
4. Final is a separately begun transaction: existing O first, then independent unchanged I arbitration, then retained replay/mismatch or original fresh suffix.
5. Final O can fail before discovering late replay/mismatch. That approved exception is not “repaired” by a new gate or reorder.
6. C2/C3 clean recreation follows successful new-user insertion/commit; no old receipts, ownership, history or Health authority is restored.
7. Receipt observation/redaction/deletion remains statement-time, not delivery-time authorization.
8. UNKNOWN is terminal. Cleanup, socket end or late acknowledgement cannot resume the request, retry or create a fresh attempt.
9. Frozen hashes/keys/body/generated legacy ID/recordedAt remain request-local; fresh domain facts remain live in the original suffix.
10. No-I branch retains its single transaction. Earlier legacy preflight and other transaction producers remain outside adoption.
11. EX10 exact admission fence, no-old-reentry and authoritative old-request/transaction drain remain mandatory before activation.
12. No Health/U/I coordination, snapshot/history reinterpretation, generation/tombstone, operation-key change, subscription or AI change.

## Result and error identity

The executor does not know what a private probe Symbol means. It rethrows the **same value** only after full clean rollback and completed clean disposition. That preserves the route's exact identity check. A failed/ambiguous BEGIN, rollback, commit or disposition produces a distinct terminal infrastructure Error, never that value.

A normal callback rejection with proven rollback and clean release retains existing business-error fields and presentation. Terminal infrastructure errors must not copy `conflict`, status, SQL payloads or business codes from the callback cause. No new wire protocol or retry hint.

Existing route presentation is intentionally not normalized: sync and garage have storage-error branches; raw ride's catch at `ride.ts:496–500` defaults to 400 absent its existing conflict/code fields. “UNKNOWN” here is internal transaction certainty, **not a claim that every route returns 503 or a new UNKNOWN JSON status**. Altering those mappings would exceed this freeze.

If commit is acknowledged but release fails, keep internal knowledge “commit confirmed / disposition unconfirmed”; do not claim the business operation rolled back. Do not return success or attempt it again automatically. This preserves terminal behavior while accurately separating outcome evidence.

## Verification boundary

Prior A source review describes current D1 source, not the unbuilt executor. Future qualification must test the unchanged five callbacks and native disposition together; a mock executor or passing utility test cannot establish D1 qualification. PI-01–PI-10 remain BLOCKED.
