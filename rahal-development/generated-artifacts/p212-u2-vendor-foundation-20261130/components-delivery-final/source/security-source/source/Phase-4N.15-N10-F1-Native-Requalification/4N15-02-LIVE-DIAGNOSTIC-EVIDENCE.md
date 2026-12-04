NATIVE F1 QUALIFICATION ONLY · NO ACTIVATION

# Live diagnostic configuration and feed

Evidence prefix throughout these reports: `evidence/N15-N10-F1/`.

The private server ran in the foreground with its actual stderr piped to the parent. The parent preserved native bytes to postgres.log and forwarded chunks by IPC to the child's PassThrough stream, supplied to the unchanged lock-witness adapter. This was a live feed, not a replay.

Before target execution, the child registered its feed and requested a probe. Parent observer 6175 issued an anonymous `RAISE LOG 'N15_LIVE_FEED_PROBE'`. The child's feed observed the actual native LOG line before proceeding. The raw native log, diagnostic.jsonl and feed-probe.json retain this verification.

Effective configuration was queried and recorded independently in diagnostic-configuration.json and rechecked by the fixture before arming:

| Setting | Actual |
|---|---|
| log_lock_waits | on |
| log_line_prefix | `N14:%p `, including trailing space |
| lc_messages | C |
| logging_collector | off |
| log_destination | stderr |
| deadlock_timeout | 1s |

The N14 prefix is the retained parser contract, not the current case identifier. The immutable current case ID remains N15-N10-F1.

The adapter persisted base64 chunks and complete raw lines with fsync, followed by its arm/readiness/validation records. Parent raw logging independently corroborates the same native sequence. Feed errors/end are signaled to the child and cannot create readiness.

Invocation failure-only limits were startup 30 seconds, feed probe 15 seconds and readiness 15 seconds. No limit expired. Despite the inherited invocation header's “no timeout” wording, these are explicit failure-only deadlines; none grants readiness or substitutes for a native witness.

No arbitrary sleep or polling was used. The default 1s diagnostic threshold remained a logging threshold, not a timer-based success condition.
