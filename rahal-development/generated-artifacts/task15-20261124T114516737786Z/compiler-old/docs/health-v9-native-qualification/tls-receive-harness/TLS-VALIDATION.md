# Bounded TLS/lifecycle validation

Historical pre-correction observations. The error-state and registry findings
below were subsequently corrected within the harness; current behavior, rerun
results and the remaining cancellation-transport NO-GO are recorded in
`CANCELLATION-LIFECYCLE-CORRECTION.md`.

## Decision

**NOT READY for a separately authorized RDS qualification attempt.**
Loopback TLS and receive-gate controls passed, but cancellation exposed
unresolved transport and terminal-error/disposal behavior. No harness repair,
candidate change, RDS acquisition, H4 evidence or H5 activation was performed.

## Exact completed commands

```sh
artifacts/api-server/node_modules/.bin/vitest run --no-cache --config docs/health-v9-native-qualification/tls-receive-harness/tls.vitest.config.ts
artifacts/api-server/node_modules/.bin/vitest run --no-cache --config docs/health-v9-native-qualification/tls-receive-harness/vitest.config.ts
node node_modules/.pnpm/typescript@5.9.3/node_modules/typescript/bin/tsc -p docs/health-v9-native-qualification/tls-receive-harness/tsconfig.json
```

- TLS fixture: **12/12**, completed runner, exit 0. The final run took 1.31 seconds.
- Original implementation suite: **26/26**, separate completed runner, exit 0.
- Expanded isolated TypeScript 5.9.3 check: exit 0, no emit.
- These are TWO executed test scopes, not an executed combined 38-test campaign.
- Initial expanded type check failed with TS2322 on a TLS fixture data-chunk union.
  A Buffer guard corrected only the new fixture. No existing harness source changed.
- The cancellation case emits the installed driver's `Client.activeQuery`
  deprecation warning; that is recorded, not hidden or treated as qualification.

The fixture generated an ephemeral CA and signed test certificates using OpenSSL
3.0.13. Keys were confined to a temporary directory and removed by completed
teardown. No key, credential or cancellation secret is included in this report.

## What was actually observed

| Control | Observation | Boundary |
|---|---|---|
| Valid TLS | Real TLS handshake, authorized chain, matching hostname/SNI, gate TLS_VERIFIED | Fixture CA, not RDS CA |
| Untrusted chain / wrong SAN | Real connection rejection before protocol startup/query delivery | Two invalid-certificate controls; no revocation/expiry campaign |
| PASS | Actual pinned driver parsed the peer's C/Z responses; coalesced and fragmented peer writes preserved delivery | Protocol responses simulated; no SQL execution |
| DROP | Real driver wait rejected; terminal/Z were withheld, no successful Result delivered; destroyed lease removed | Peer sending COMMIT is NOT a database commit |
| Eligible DELAY | Real monotonic hold preceded normal parsed response | Only fixture eligibility/clock context |
| Revoked DELAY | Held bytes discarded; real pending driver query rejected | No Health authorization or expired DTO executed |
| Deadline | Silent peer caused bounded socket destruction and query rejection | Operation deadline, not every acquisition/handshake timeout |
| Unexpected disconnect | Real socket/client failure and destroyed-pool-client removal | Disconnect exercised, not every OS socket-error class |
| Backpressure | Actual TLS socket paused while holding a large notice/reply stream; bounded gate queues; writer backpressure observed | Controlled synthetic protocol load |
| Pool reuse / cleanup | Healthy physical client reused, destroyed leases removed, normal peer sockets/gate listeners cleaned | Fixture pool routing, not full public pool-wrapper wiring |
| ROLLBACK response to COMMIT | Actual driver returned ROLLBACK; gate marked target unreached, did not manufacture a COMMIT fault | Simulated response, not transactional rollback proof |

The peer is a net/TLS server implementing only the controlled startup, terminal,
notice, error and cancellation messages. It is NOT PostgreSQL. Frontend Q frames
are observed but never executed as SQL. No persistence, locking, MVCC or commit
durability is implemented or inferred.

All TCP connections were routed on OWN socket instances to `127.0.0.1` and an
ephemeral fixture port. A fictional RDS-shaped logical hostname was retained
solely to exercise the unchanged hostname guard and TLS verification. It was
never resolved/contacted. No global routing/prototype change or production
configuration modification was made.

Fixture-owned client/pool error listeners explicitly recorded failures. They do
not establish that the accepted Health candidate owns its native leased errors.

## Cancellation findings — not a qualified success

The last TLS test passes by asserting these counterexamples, NOT by asserting
that cancellation is safe:

1. **Unencrypted CancelRequest.** The installed driver's separate cancellation
   connection sent a real, matching backend-key CancelRequest before TLS. The
   peer observed `encrypted:false`. `lib/db/node_modules/pg/lib/client.js:565–578`
   connects and sends cancellation on its connection event; TLS settings on
   the main query connection do not establish this connection's verification.
   No real database cancellation occurred.
2. **ErrorResponse/ReadyForQuery causes a gate abort.** The peer simulated
   cancellation with ErrorResponse SQLSTATE 57014 followed by ReadyForQuery,
   without CommandComplete. The actual query rejected with 57014, and the gate
   separately recorded ABORT / "Invalid terminal ReadyForQuery".
   `gate.ts:201–203` requires a preceding terminal C frame. This legitimate
   protocol-error shape therefore is not transparently preserved.
3. **Out-of-band helper tracking survives destruction.** After explicitly
   destroying the cancellation helper's socket and gate and observing no peer
   sockets, its gate remained in the factory's active set. It never completed
   TLS/client-connect paths that install the normal cleanup hooks
   (`pool.ts:33–46,63–74`). This is retained registry state, not evidence of an
   open socket or a leaked RDS session.

No correction to `gate.ts`, `pool.ts`, driver files or candidate was authorized
or applied. These findings require a separately approved narrow correction or
explicit cancellation-scope decision before claiming RDS-readiness.

## Protected files and scope

The before/after aggregate for all **4,015 pre-existing tracked files** matched:

`193358b1fb4eda2bf7f53e1a56a56b1de371a27223f1941616dda9e741b51a98`

This includes the candidate, adapter, relay, configurations and all nine original
harness files. Each original harness file also retained its individual hash.
Pinned installed core-driver tree verification passed in both test scopes.

Only four new files were created in this directory:

- `tls-fixture.ts`
- `tls-fixture.test.ts`
- `tls.vitest.config.ts`
- `TLS-VALIDATION.md`

No persistent workspace changes outside this scope were made. Temporary fixture
certificates were deleted; no branch, commit, rebase or Main operation was issued.

## Remaining execution limits

The actual `createQualificationPool.forOperation/close` wrapper is not exercised
end-to-end over loopback: the fixture uses the SAME harness client factory and
real pg-pool with fixture-only per-socket routing. There is intentionally no
production-target relaxation or global DNS hook. Its public wrapper's remaining
acquisition/close races must not be claimed qualified by these controls.

Actual RDS certificates, authentication, backend transaction outcomes, complete
phase transcripts, Health result semantics, observer permissions/custody and
native maintenance/expiry/population scenarios remain unestablished.

**Next authorization:** resolve the narrowly evidenced cancellation/error-response/
tracking contract in the separate harness, then rerun affected isolated controls.
RDS provisioning/native execution remains a separate authorization subject to
all existing entry prerequisites. Health OPEN; H5 NOT STARTED; H0–H20 and existing
owner decisions unchanged.
