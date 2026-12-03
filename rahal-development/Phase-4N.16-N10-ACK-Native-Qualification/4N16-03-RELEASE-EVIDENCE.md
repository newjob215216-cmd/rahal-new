NATIVE ACK QUALIFICATION ONLY · NO ACTIVATION

# ACK-RELEASE evidence

**N16-ACK-RELEASE: PASS for the prepared one-shot delivery.**

The retained control releases its saved C and Z frames, in order, to the same client/backend connection. No substituted ACK or second command is used.

Observed sequence in N16-ACK-HOLD-RELEASE:

* 59: held completion snapshot.
* 60: ack-forwarded-not-client-confirmed.
* 61: normal release of transaction lease 1.
* 62: executor RETURNED / COMMAND_CONFIRMED.
* 63: healthy subsequent checkout, same client/backend, new lease 2.
* 64–73: SELECT 42 probe succeeds.
* 74: normal release of probe lease 2.
* 75: final ACK-case evidence.

Forwarding alone is not treated as observation; subsequent executor success establishes client completion. Marker visibility and parent observation corroborate the successful native outcome.

Exactly one COMMIT, one command-target selection, one ACK-forward action and one executor-terminal transition were observed. The two release events belong to distinct leases, not duplicate ACK-driven transaction completion.

The retained control enforces HELD→DELIVERING→DELIVERED and clears its buffer. This run did not inject a deliberately duplicated native packet. The qualified claim is one-shot prepared delivery with no duplicate transition in the observed trace, not a general adversarial protocol replay guarantee.

Retry count: zero. HOLD/RELEASE was independently adjudicated before the DROP environment was started.
