# Legacy payload and child rows

## Prepared legacy payload

New standalone validation covers required prepared ID/motorcycle/start, optional end, numeric strings, nonnegative bounded ride metrics, integer duration, client-key length, coordinate aliases/ranges, optional telemetry numbers, route cap and nondecreasing route timestamps.

Microsecond start/end ordering is checked independently of millisecond Date truncation for supported ISO fractional strings. Explicit null route rejects. Omitted route is allowed. Source currently permits null route points; the fixture preserves that counterexample rather than silently tightening the product contract. Unknown prepared top-level columns reject, while extra point telemetry remains allowed.

27 independently exercised cases include malformed numeric/coordinate/date/route/client-key inputs. This is a **prepared JSON boundary**, not the complete raw HTTP parser. Date instances, all instant syntaxes, DB numeric rounding, source semantic duplicate hashing, defaults and generated prepared-ID lifetime still require work.

## Child rows

Previous six-schema child admission and expense insertion/update/delete tests were reproduced unchanged. The current phase did not complete independent insert/update/delete/no-op physical bundles for schedule, maintenance, fuel, part and document.

Remaining child work:

- Complete schedule fields/defaults/null variants.
- Maintenance evidence authority and positive legacy branches; preserve immutable marker rejection.
- Fuel insert/update/delete and existing-row revision behavior.
- Part and document attachment consumption with MIME/expiry/race conditions.
- Absent-row delete/no-op and collision-induced rollback.
- Sync ride state-API exclusion, semantic duplicate, finalized mileage and Y branches.
- Integration of indirect garage writes and exact receipts with each child branch.

Parent existence is not treated as child proof. Prior expense checks remain subset evidence, not a universal child contract.
