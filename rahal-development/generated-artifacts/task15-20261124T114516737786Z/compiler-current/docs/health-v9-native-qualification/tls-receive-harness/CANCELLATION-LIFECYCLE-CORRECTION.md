# Focused cancellation and lifecycle correction

## Decision: NO-GO for requesting a native RDS qualification attempt

Protocol-error recovery and gate cleanup are corrected. Cancellation transport
is **contained, not qualified**: the harness refuses the unsupported path.
No new cancellation transport, driver change, TLS relaxation, target-disposal
fallback, candidate modification, native acquisition or H4 evidence was introduced.
Health OPEN; H5 NOT STARTED; owner decisions and H0–H20 unchanged.

## Exact cancellation behavior and security limit

The pinned installed `lib/db/node_modules/pg/lib/client.js:565–581`:

- If the query is active, connects a separate connection and sends CancelRequest
  on its connection event. `connection.js` serializes PID/secret key directly.
  That path does not request SSL, authenticate the certificate or verify the
  hostname, despite SSL options on the client.
- If the query is merely queued, removes it locally; that branch opens no socket.
- CancelRequest has no server acknowledgment. Even a delivered request does not
  prove that the active query was cancelled.

The fixture again observed the unmodified driver sending a matching CancelRequest
over **unencrypted loopback TCP**. The target query's simulated ErrorResponse /
ReadyForQuery returned on the real authenticated TLS query connection. This is
wire/parser evidence, NOT PostgreSQL or RDS cancellation evidence.

Unencrypted cancellation exposes the backend PID/key to traffic interception and
provides no authenticated cancellation endpoint. These keys are not logged or
included in artifacts. Main-connection TLS does not protect a different connection.

PostgreSQL explicitly permits SSLRequest before CancelRequest. Thus this is NOT a
claim that PostgreSQL/RDS inherently cannot support encrypted cancellation. The
pinned driver's method does not implement that handshake; proposed RDS behavior
has not been observed. A new transport, library change or security exception would
require a separate decision/authorization and is not invented here.

The qualification subclass now rejects its entire `cancel` API with
`HARNESS_CANCEL_TRANSPORT_UNQUALIFIED`, records the limitation, and disposes its
own helper gate/socket. It never calls the native method, opens a second connection,
touches a separately supplied target client, pretends cancellation succeeded or
substitutes target socket destruction. This deliberate policy also rejects local
queued-query cancellation; it is not a silent change to installed driver behavior.

## Protocol correction

PostgreSQL simple-query errors legitimately end with ErrorResponse then
ReadyForQuery, without CommandComplete. The gate now forwards those original bytes,
preserving the real driver's error/SQLSTATE. I/T/E is session state, never a
COMMIT/ROLLBACK acknowledgment.

- An explicit next manifest-reviewed query can follow intermediate error recovery.
  No query, rollback or retry is automatically dispatched.
- A completed, idle transcript can be released normally. T/E is not pool-reusable
  until the reviewed recovery transcript completes idle.
- Missing completion/error, duplicate ReadyForQuery, invalid status/length,
  CommandComplete after ErrorResponse and successful terminal replies with non-idle
  status fail closed under the supported reviewed simple-query contract.
- Errors do not satisfy DROP/DELAY's selected terminal target. No terminal result
  or successful completion is synthesized.

References:
[Simple query / cancellation / SSL](https://www.postgresql.org/docs/17/protocol-flow.html),
[ReadyForQuery I/T/E](https://www.postgresql.org/docs/17/protocol-message-formats.html).

## Lifecycle correction

Gate destruction disposes its actual owned socket once and clears pending buffers,
callbacks and timers. Registry deletion is registered before TLS/client-connect.
Manual destruction, error, timeout, unsupported cancellation, raw/TLS socket close
and factory shutdown all use the same close cleanup.

Harness-owned raw-close, client-end, TLS data/end/close, drain and secureConnect
listeners are removed on close, including certificate failures. Required native
driver/error ownership is not swallowed. Factory shutdown is idempotent, waits for
gate close, and blocks new clients. Public pool shutdown marks native pool ending
before gate teardown and repeated close shares the same completion.

The external actor still owns leased-client errors and release. Full public-wrapper
acquisition/close races and Health ownership remain unqualified by these fixtures.

## Verification

Exact commands:

```sh
artifacts/api-server/node_modules/.bin/vitest run --no-cache --config docs/health-v9-native-qualification/tls-receive-harness/vitest.config.ts
artifacts/api-server/node_modules/.bin/vitest run --no-cache --config docs/health-v9-native-qualification/tls-receive-harness/tls.vitest.config.ts
node node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/bin/tsc -p docs/health-v9-native-qualification/tls-receive-harness/tsconfig.json
```

Final completed execution:

- Implementation suite: **40/40**, exit 0 (26 original + 14 added cases), 711 ms.
- TLS fixture suite: **15/15**, exit 0 (12 original + 3 added cases), 1.39 seconds.
- Focused TypeScript 5.9.3 check: **exit 0**, no emit.
- Two separate completed test scopes; not an executed combined/native campaign.
- Initial focused check found TS7006 on the new diagnostic helper's error-listener
  parameter; its explicit Error annotation corrected that fixture-only issue.
  No runtime test failures occurred. The unmodified diagnostic cancellation path
  emits the installed driver's activeQuery deprecation warning, recorded unchanged.

The original 26 implementation
cases remain, with the old cancel-method-identity assertion updated to the explicit
fail-closed policy. The original 12 TLS controls remain, with the cancellation case
now using a diagnostic-only unmodified driver helper and expecting preserved error
recovery/no stale gates instead of the old known defects.

Real TLS tests cover trusted CA/hostname, invalid certificates, ordinary PASS/
DROP/DELAY, fragmentation/coalescing, backpressure, deadline, disconnect, late-byte
rejection, reuse and disposal. New controls cover blocked cancellation without a
new connection/target disposal, explicit recovery after real parser error 57014,
failed-handshake listener cleanup and repeated factory shutdown of pending work.

All authentication, backend IDs/keys, C/E/Z replies, cancellation effects and
transaction states are SIMULATED by the non-database peer. Q payloads are observed
only, never executed as SQL. Neither suite is native Health/RDS qualification.
Fixture CA keys/certificates are ephemeral, confined to /tmp and deleted by teardown.

## Protected scope and changed files

Before/after hashes match for all **4,006 tracked files outside this authorized
directory**:

`d0189397cdeb439c953afc3f5ea95af3a6f79da2e0dbaac6bfcab0fd1321d239`

This includes the 350-file candidate, existing adapter/relay and production
configuration. Installed pg/pg-pool/pg-protocol baseline checks passed; baseline
manifest/verifier, observation intake and all test/compiler configs are unchanged.

Changed only these files in this directory:

- `gate.ts`
- `pool.ts`
- `implementation.test.ts`
- `tls-fixture.ts`
- `tls-fixture.test.ts`
- `README.md`
- `TLS-VALIDATION.md` (historical report cross-reference only)
- `CANCELLATION-LIFECYCLE-CORRECTION.md` (new report)

No AWS, RDS, existing database, SQL, migration, native qualification, workspace
secret, dependency, branch/commit/rebase/Main operation or H5 activation occurred.

## Remaining blockers

Do not request the current full RDS qualification campaign as ready. A separately
reviewed cancellation security/scope decision is required: the unsupported method
cannot become TLS-safe through this receive-gate correction. Nothing is silently
excluded from qualification and no alternate transport is approved.

Actual RDS certificate/authentication/transaction behavior, candidate/runner
identity and complete phase transcripts, independent collector permission/custody,
lease/error ownership and all existing native entry prerequisites remain separate.
