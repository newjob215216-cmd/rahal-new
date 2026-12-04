# Qualification-only TLS receive harness

Implementation artifact, **not installed**, not native qualification. Health OPEN;
H5 NOT STARTED. No AWS resource, DB access, migration, candidate change or activation
is authorized by this directory. Existing private-fixture adapter stays unchanged.

## Concrete seam and safety

The dedicated pool supplies a `pg.Client` subclass. Only each connection instance's
`attachListeners` is overridden; the subclass's `cancel` API explicitly fails closed
as described below. Its original parser attaches to a bounded Transform
fed by decrypted bytes from the original `TLSSocket`. `connection.stream`, writes,
SSL negotiation, authentication, actual query promises/results and error ownership
stay with the installed driver. There is no global patch or TLS impersonation.

An exact Ohio RDS DNS target, port, CA, credentials, connection timeout and byte/frame
bounds must be supplied explicitly by a later authorized runner. No URL SSL overrides,
environment-secret reads, application/DB bootstrap or auto-retry are provided. TLS uses
`rejectUnauthorized:true`, minimum TLS 1.2 and the original hostname. Before forwarding
any application protocol bytes, the actual socket must be authenticated and its peer
certificate must pass Node's hostname check.

`baseline.json` pins the current Node version and every JS/MJS/CJS/JSON file in
the resolved pg, pg-pool and pg-protocol distributions (excluding nested node_modules).
The verifier hashes actual package contents before loading the client/pool. This is
the reviewed transport baseline, **not a claim of complete application/dependency
artifact acceptance**. New Node or driver distributions require explicit review.

## Caller contract — no runnable DB command supplied

Create the pool only in a separate authorized runner. `forOperation(plan)` supplies
the `connect` seam consumed by the unchanged accepted phase executor. Each plan
allows one acquisition, not retry. Its explicit phase must correspond to that
executor invocation; full orchestration needs separately reviewed phase bindings.
The plan supplies exact SQL-text digests in order, a digest of that ordered list,
terminal command, operation ID, monotonic absolute deadline, delay, and eligibility
callback. SQL text/arguments, authentication bytes and cancellation keys are not
retained. Runtime mismatch or concurrent dispatch aborts. Backend PID comes from
the real driver's authenticated startup, not a diagnostic SQL query.

The caller must close/invalidate eligibility when the owned operation ends and
must not supply an always-true callback as a substitute for reviewed eligibility.
The harness's bounded deadline and actual socket destruction independently prevent
late delivery. No snapshot identity, Health terminal policy or authorization state
is established by the harness.

PASS forwards ordered frames. DROP withholds the selected complete terminal frame
and all following bytes, then destroys the actual socket. DELAY holds the current
transform callback so pipe backpressure reaches TLS; a bounded timer releases bytes
only while eligible. ReadyForQuery and subsequent frames cannot overtake the held
terminal frame. Socket closure/disposal/expiry discards held bytes and clears timers.
Buffer limits conservatively include pending transform, writable and readable bytes.
Overflow or incomplete framing is an explicit abort, not a weaker fallback.

COMMIT legitimately returning ROLLBACK is forwarded unchanged and records
TARGET_NOT_REACHED. It is not transformed into a fabricated UNKNOWN or marked a
successful COMMIT fault. Received ReadyForQuery is distinct from driver acknowledgment
acceptance. Harness receipts never infer candidate success from the raw frame.

Normal error/end paths are retained. No leased-client error listener is installed
to conceal missing candidate ownership; the external runner must report genuine
unhandled errors and unsuccessful command completion. Cancellation is not injected,
acknowledged or interpreted as successful by this harness. The installed driver is
untouched, but the qualification subclass's `cancel` API is explicitly blocked with
`HARNESS_CANCEL_TRANSPORT_UNQUALIFIED`: its out-of-band CancelRequest has no verified
TLS. The helper is disposed; the separately supplied target client is not cancelled
or disposed as a fallback. No replacement transport is implemented. See
`CANCELLATION-LIFECYCLE-CORRECTION.md` for the exact installed behavior and NO-GO.

Valid simple-query ErrorResponse followed by ReadyForQuery(I/T/E) is forwarded
unchanged. Session status is not a terminal outcome. Only a fully dispatched, idle
transcript permits healthy reuse; T/E requires an explicit next reviewed recovery
query or destruction. No query or ROLLBACK is automatically generated.

Gate destruction owns idempotent actual-socket disposal. Registry cleanup is
installed before TLS/connect; close removes harness transport/client-end listeners,
including secureConnect listeners when authentication fails. Factory shutdown is
idempotent, disposes all gates, and refuses new clients. Repeated public pool close
shares the same completion promise; leased clients still require the external
owner's release/error handling. Native wrapper acquisition/lease races are not
qualified by loopback factory controls.

## Independent observation

`observation.ts` is **passive receipt intake**, not a collector implementation.
It has no SQL/DB client, writer, repair, initialization or Health retry interface.
Before/after receipts require the separately approved collector identity/connection,
same target and operation, fresh observation transactions, complete exact row digests,
root/category linkage and increasing observation times. Inputs are copied/frozen.

The independent collector must separately demonstrate read-only effective privileges,
complete visibility, no elevated fallback, authorized exact row-digest encoding and
complete category denominators. Receipt declarations are not permission or custody
proof. Counts/unchanged rows/backend disappearance do not alone prove rollback.
Persisted state and raw server completion must be reconciled with operation-specific
before-state, actor outcomes, full category evidence, and the observation window.
No automatic retry may manufacture a successful-looking after-state.

## Verification and remaining authorization

The isolated Vitest configuration includes ONLY `implementation.test.ts`. Those tests
use in-memory streams, protocol frames, inert client/pool construction and passive
receipts. They connect no sockets, execute no SQL, use no workspace secrets, and
import no Health/DB application bootstrap. They are implementation tests only.
The parser integration uses explicit synthetic peer-certificate/authorization
state, not a real TLS handshake. It exercises the actual pinned protocol parser
and client error behavior without claiming a verified certificate chain.

Example database-free check:

    artifacts/api-server/node_modules/.bin/vitest run --no-cache --config docs/health-v9-native-qualification/tls-receive-harness/vitest.config.ts

Before native execution: pin the assembled candidate/runner identity; review real phase
transcripts, clocks, eligibility and bounds; approve collector privileges/custody and
exact persisted-state reconciliation; then obtain separate environment/acquisition/
controlled-fault authorization under existing H0–H20 dependencies. This is a local
post-decryption receive fault, not evidence of AWS network packet loss or crash durability.

Live certificate success/mismatch, TLS fragmentation, cancellation, actual pool reuse,
leased errors, genuine driver/Health result delivery and independent RDS outcomes have
NOT been qualified by implementation tests. No provisioning or H5 recommendation is
implied. A later test-execution authorization must explicitly distinguish database-free
integration controls from any native environment access.

## Original implementation verification (historical)

- Vitest 3.2.7: one completed runner, **26/26 implementation tests passed**, exit 0.
- TypeScript 5.9.3: this directory's isolated `tsconfig.json`, no emit, exit 0.
- Node v22.22.0; actual pinned core package source hashes verified by the tests.
- All 4,006 pre-existing tracked files: identical before/after aggregate SHA256
  `d0189397cdeb439c953afc3f5ea95af3a6f79da2e0dbaac6bfcab0fd1321d239`.
  This includes all 350 files in the temporal candidate b tree and the existing
  private adapter/terminal relay; none of those are outside the tracked baseline.
- Only the nine new files in this directory were edited. No branch, commit, rebase,
  Main, dependency, application configuration or workspace secret was changed.

These results qualify the implementation fixtures only. Independent observation
intake authenticates no collector identity or privileges; those remain external
evidence requirements. Native cancellation and real TLS/error/disposal ordering
remain unresolved runtime risks, not completed qualification.

Latest isolated correction results and remaining limitations are recorded in
`CANCELLATION-LIFECYCLE-CORRECTION.md`. Historical counts above are not current totals.
