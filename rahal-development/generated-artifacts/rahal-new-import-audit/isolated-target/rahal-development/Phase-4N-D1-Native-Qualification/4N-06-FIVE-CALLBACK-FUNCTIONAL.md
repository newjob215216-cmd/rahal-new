NATIVE QUALIFICATION · NO ACTIVATION

# Five actual callbacks: functional coverage and remaining gates

**Complete functional callbacks qualified: 0 of 5.**

Only actual sync mutate was invoked: two private HTTP requests, three real native receipt INSERT observations across one probe+final control and one fault probe. Its full domain success/replay/mismatch/authority/error matrix did not run. Neither setup failures nor source-only observations count as functional coverage.

All BLOCKED entries mean not executed after mandatory K-POOL-01 STOP.

## Sync mutate

Actual source `artifacts/api-server/src/routes/sync.ts:135–547`.

| Required behavior | Result |
|---|---|
| Actual NEW probe insertion and deliberate abort | PASS — bounded native control |
| Final O before independently NEW I | PASS — actual control order, report 04 timing |
| Fresh epoch check/error | PASS — 409 CLEAR_EPOCH_CONFLICT, actual state 0/request 1, final rollback |
| Owner-state initializer/lock/read | PASS — native control statements; resulting row rolled back |
| Probe rollback failure stops original caller | PASS — explicit fault model caller only; shared disposition FAIL |
| Committed matching replay; no replay epoch increment | BLOCKED |
| Different-hash mismatch | BLOCKED |
| Valid fresh domain/Y/stored-response/COMMIT success | BLOCKED |
| Full owner-state/clearEpoch/access/revision matrix | BLOCKED |
| Full original error/authority/denial precedence | BLOCKED |

Observed 409 does not mean a numerical/semantic epoch change was introduced; source is unchanged. A generic 503 under injected rollback failure is not native pool safety.

## Sync clear

Actual source `sync.ts:549–608`. Entire callback **BLOCKED**:

full exact-body hash; SQL NULL exclusion behavior; matching replay; mismatch; one fresh clearEpoch increment; no replay increment; bike/entity/privacy tombstones/Y; response/domain/receipt atomicity; rollback cut; final O/I ordering and original route errors. No empty-garage clear success was used to claim full destructive-clear coverage.

## Raw ride

Actual source `artifacts/api-server/src/routes/ride.ts:115–499`. Entire callback **BLOCKED**:

recordedAt validity/default stability; body hash; replay without new current motorcycle/session authority; independent claim; final O; P/S session locks; START/PATCH/STOP/SAVE/trash/restore transitions; 404/410/409/400 mappings; mileage; response/Y/domain/receipt atomicity. No startup/auth mock was used as ride behavior proof.

## Motorcycle create

Actual source `artifacts/api-server/src/routes/garage.ts:286–436`. Entire callback **BLOCKED**:

operationId D1 path; 200 committed replay/201 fresh create; no-operationId path; identity collisions; exact configuration; current capacity/access; generated ID and initial mileage/profile/service effects; receipt/Y/response atomicity. No private minimal-schema success could qualify these full-domain behaviors.

## Actual legacy ride create

Actual receipt callback `garage.ts:889–948`, with original earlier preflight/preparation `869–888`. Entire callback **BLOCKED**:

once-only generated legacy ID and normalized dates/body/hash; actual callback beyond preflight; replay; mismatch; createRideOnce domain identity; insertion-governed mileage; no-operationId path; current target/access/tombstone logic; original route error/status wrappers; receipt/Y/domain/response atomicity.

**NOT REQUIRED as a distinct legacy-ride field/path:** there is no separate recordedAt local or initial-service creation in this ride callback (`870,904–940`). This is source identification only, not an exemption for once-only actual startedAt/endedAt/prepared values, or motorcycle-create initialService. Those actual obligations remain BLOCKED.

## Value freeze

| Request-derived value | Result |
|---|---|
| Control sync operationId | PASS — native server parameters identical across control probe/final |
| Control sync operation hash | PASS — same actual hash logged on both INSERTs, report 02 |
| Complete hash body/private nested representation under mutation interval | BLOCKED — no mutation/inter-stage request-body fault run |
| Normalized IDs/generation across stages for all five | BLOCKED |
| Generated legacy ID | BLOCKED |
| Raw recordedAt / actual legacy prepared timestamps | BLOCKED |
| Live DB state remains live after released probe | BLOCKED as general matrix — control read actual final epoch only |

This does not turn input fixture construction or source structuredClone into native value-freeze proof for other callbacks.

## Error precedence and terminal outcomes

| Required case | Result |
|---|---|
| Ordinary final epoch error stops once | PASS, bounded control/no third transaction |
| Known rollback rejection stops without final/retry | PASS, explicit fault model |
| Existing match is replay; mismatch is mismatch | BLOCKED |
| Same/different-hash peer wins after probe rollback | BLOCKED |
| Final O failure before late match/mismatch | BLOCKED |
| Absorbing connection/COMMIT UNKNOWN and no fresh fallback | BLOCKED |
| Cross-invocation private Symbol isolation | BLOCKED |

**Five-callback functional qualification = BLOCKED / INCOMPLETE**, not SOURCE-CONFORMANT promoted to native PASS.
