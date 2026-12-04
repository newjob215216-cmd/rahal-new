FIXTURE PREPARATION ONLY · NO NATIVE QUALIFICATION · NO ACTIVATION

# Independent accounting and observer fixture

Before the first pool checkout, attach passive public acquire/release/remove observers and errorMonitor. WeakMap identities distinguish client objects; each acquire gets a lease number and backend PID. Snapshots include total/idle/waiting counts and a public-event-derived ledger.

Ledger membership is intentionally conservative:

* LEASED means observed acquire.
* RELEASE_EVENT_NOT_HANDOFF_PROOF means the public release event occurred, not that idle enqueue/removal completed.
* REMOVED requires the public remove event.

No private pool membership arrays or private driver flags are accessed or mutated. Public counts corroborate the ledger; neither replaces independent backend observation.

The observer validates expected database, role, loopback address/port and private /tmp data directory before exposing mutating fixture capabilities. Its pg_stat_activity snapshot includes all other sessions in the private database; pg_locks targets the **old** PID. Old-backend absence is explicit. A healthy borrower records its own object identity/PID/query result independently.

Relay records frontend SQL, native response tags/status/errors, forwarded versus withheld frames and actual socket close. Per-PID statement and BEGIN/COMMIT/ROLLBACK counts plus callback counts expose repeated transaction/domain attempts. Journal sequence and monotonic time accompany events.

The composition API checks that the unchanged production pool uses exactly the verified private relay URL and has no prior clients. It does not alter pool options or read workspace secrets. The future launcher is responsible for loading the binding with an isolated whitelist environment, not inherited application credentials.

No HTTP status, zero rows, absent locks or release(true) argument alone can establish safe disposition. Before-release faults intentionally remain unresolved; independent observations must not be compressed into a false cleanup PASS.
