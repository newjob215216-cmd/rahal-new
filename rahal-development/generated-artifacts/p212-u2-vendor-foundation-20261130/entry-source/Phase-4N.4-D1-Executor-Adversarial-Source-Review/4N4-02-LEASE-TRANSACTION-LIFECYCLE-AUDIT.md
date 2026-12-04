READ-ONLY ADVERSARIAL SOURCE REVIEW · NO PRODUCTION CHANGES · NO NATIVE QUALIFICATION · NO ACTIVATION

# Lease and transaction lifecycle audit

`E` denotes `lib/db/src/transactionDisposition.ts`; `B` denotes `lib/db/src/index.ts`.

## Ownership and construction

`B:15` constructs the existing pool; `B:50` installs the existing idle listener; `B:58–59` builds the unchanged global DB and binds the executor to that same pool/schema. `E:43–49` creates no pool or global registry and does not import B.

`E:93–98` places acquisition and setup in the guarded try. Once `pool.connect()` resolves, state changes to OWNED_UNPROVEN and the error listener is attached before status capability validation, adapter setup or BEGIN. There is no awaited application operation between receiving the client and installing the listener. The promise-checkout interval before the executor's continuation is governed by pg-pool, not a newly claimed application observer.

Missing public capability, synchronous adapter failure, rejected BEGIN and unexpected acknowledgement all reach the same guarded destructive path. No acquired client is forgotten merely because BEGIN has not yet succeeded.

## Actual lifecycle

| Event | Outcome / disposition / continuation |
|---|---|
| connect rejects | TERMINATION_UNPROVEN / NO_LEASE; infrastructure rejection, no release |
| acquired; setup incomplete | TERMINATION_UNPROVEN / OWNED_UNPROVEN |
| BEGIN in flight | TERMINATION_UNPROVEN / OWNED_PENDING; callback absent |
| BEGIN/T accepted | ACTIVE / OWNED_ACTIVE; callback admitted, with F2 admission-check omission |
| callback resolves | callbackOutcome RETURNED; proceed to COMMIT only if current fatal check passes |
| callback rejects | callbackOutcome REJECTED plus exact error stored; proceed to full rollback only if current fatal check passes |
| COMMIT pending | COMMIT_UNKNOWN / OWNED_PENDING |
| ROLLBACK pending | TERMINATION_UNPROVEN / OWNED_PENDING |
| terminal tag/I accepted | COMMIT_CONFIRMED or ROLLBACK_CONFIRMED / CLEAN_OWNED |
| clean release returns | same known outcome / RELEASED_CLEAN; fatal recheck, then SETTLED |
| pre-release infrastructure failure | same known outcome / UNSAFE_OWNED; one destructive release |
| destructive release returns | same known outcome / REMOVAL_REQUESTED; terminal Error |
| release/finalization throws | same known outcome / DISPOSITION_UNCONFIRMED; terminal Error |
| operation never settles | retained lease; no completion or release; F1 distinguishes known fatal event from silence |

Code: `E:50–58,109–168`. ACTIVE is a previously admitted transaction state, not proof of eventual cleanup. A fatal callback path can carry ACTIVE in the infrastructure error; it must not be interpreted as a current live backend status.

## Events, synchronous failures and async failures

The observer (`E:63`) cannot throw by its own body or issue SQL. The fatal flag is monotonic. Setup/capability/query/status errors are caught; all explicit awaits are observed. Callback rejection is caught separately, avoiding confusion with rollback failure.

F1: no independent terminal notification wakes an outstanding callback await. F2: the post-BEGIN continuation lacks the frozen admission recheck. Neither is fixed by a successful compiler run.

Once the callback has settled, `E:137` prevents a fatal latch from triggering COMMIT/ROLLBACK. At `E:117,122,150,152`, additional checks prevent clean continuation in the guarded paths. A late error never clears the flag or restores private-abort authority.

## Accountable is not necessarily disposed

The source assigns an explicit state to every observed exit. That is not a proof that every acquired client has already been physically disposed: pending work retains ownership, and release exceptions explicitly leave disposition unconfirmed. The contract permits representing these failures; qualification may not accept them as cleanup success.

No timer, recovery SQL, reconnect, replay, pool shutdown or detached query race was added.
