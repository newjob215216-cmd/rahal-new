IMPLEMENTATION CORRECTION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# State-machine preservation

The correction adds notification/settlement observation inside the existing lease guard; it does not create another owner.

| Condition | Preserved behavior |
|---|---|
| Acquisition rejection | No acquired client and no release |
| Acquired/setup/BEGIN failure | Guarded destructive disposition |
| Expected BEGIN/T | New live recheck, then one callback |
| Callback success | One COMMIT, exact COMMIT/I proof required |
| Callback failure | Exact rejection stored; at most one full rollback if live |
| COMMIT ambiguity | UNKNOWN, terminal, no recovery rollback or retry |
| Fatal during pending work | Notification marks unsafe; settlement still observed before disposition |
| Terminal proof and clean release | Original value/error available only after live recheck |
| Unproven termination | One destructive release |
| Release exception | DISPOSITION_UNCONFIRMED, no second release |
| Silent pending work | Retain lease without timeout |

Callback outcome, known transaction outcome and disposition remain separate. A confirmed COMMIT followed by release failure is not rewritten as rollback. The fatal notification is not transaction outcome proof.

The original release-attempted latch still precedes the public release call. The new finally only clears the notifier; it cannot cause an unconditional or second release. Pool-owned listeners remain untouched.

The five bound query methods and same-client Drizzle adapter remain unchanged. The frozen trusted-callback/no-escaped-builder precondition remains a precondition, not newly enforced capability isolation.
