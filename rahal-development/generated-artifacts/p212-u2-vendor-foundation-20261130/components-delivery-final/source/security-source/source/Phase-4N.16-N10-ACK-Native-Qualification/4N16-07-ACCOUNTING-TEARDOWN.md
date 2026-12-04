NATIVE ACK QUALIFICATION ONLY · NO ACTIVATION

# Independent accounting and teardown

HOLD/RELEASE has 75 journal events. DROP has 114. Both include exact protocol/control ordering, client/lease events, executor results and healthy-borrower observations.

Independent fixture observers sampled native state while the completion was held. Separate parent observers queried backend state, old-PID locks and the private marker before allowing child teardown.

Final HOLD/RELEASE:

* Backend 6644 remains idle with no active transaction.
* Marker independently visible.
* Pool total 1, idle 1, waiting 0.
* Release events belong to lease 1 transaction and lease 2 probe.

Final DROP:

* Backend 6719 absent; no old locks.
* Replacement 6720 idle with xact_start null and successful SELECT 42.
* Original ledger membership REMOVED.
* Pool total 1, idle 1, waiting 0.
* Marker independently visible despite caller COMMIT_UNKNOWN.

Both children and invocations exited 0; child stderr is empty and no uncaught-exception artifact was produced. Both pg_ctl shutdowns succeeded, native logs confirm shutdown, and postmaster.pid files are absent. Shutdown is not used as proof of transaction completion or safe removal: observations were captured first.

Evidence lives under the two immutable execution directories. Each has manifest, full case capture, independent parent observation, native log, child exits and teardown integrity. HOLD/RELEASE adjudication was written before DROP; its evidence hashes were verified afterward. DROP adjudication preserves UNKNOWN separately from the raw candidate-result label.

captured-evidence-hashes.json preserves all captured evidence hashes. No failed/ambiguous evidence was removed or overwritten.

Protected inventory: 5,647 existing paths, zero changed. All historical evidence and retained production/fixture/dependency files remain unchanged. Only this phase's reports and disposable invocation/evidence were added.
