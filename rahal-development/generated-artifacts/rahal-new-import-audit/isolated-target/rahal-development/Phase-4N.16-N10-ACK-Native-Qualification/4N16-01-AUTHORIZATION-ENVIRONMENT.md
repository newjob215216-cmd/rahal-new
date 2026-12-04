NATIVE ACK QUALIFICATION ONLY · NO ACTIVATION

# Authorization and environment integrity

Authority: complete Phase 4N.16 brief. Only the prepared ACK controls were invoked. The separately gated N10-COMMIT, N10-RELEASE, F2 and PI cases were not executed.

The retained public `fixture.ack` interface uses COMMIT as its target command and a private marker transaction as independent evidence. HOLD and RELEASE are successive stages of one invocation; DROP is a separate invocation. This does not claim that no SQL COMMIT occurred: one occurred in each ACK invocation. No separate COMMIT qualification case was run.

Exactly two fresh private environments were used:

| Item | HOLD/RELEASE | DROP |
|---|---|---|
| Immutable execution ID | N16-ACK-HOLD-RELEASE | N16-ACK-DROP |
| Data directory | /tmp/phase4n16-ACK-AgJbuS/data | /tmp/phase4n16-ACK-8f3OAz/data |
| Loopback port | 42431 | 46117 |
| Parent observer PID | 6622 | 6693 |
| Fixture observer PID | 6643 | 6718 |
| Initial target backend PID | 6644 | 6719 |

Both ran PostgreSQL 16.10, database phase4n_qualification, role qualification, read committed isolation. Node v22.22.0, pg 8.22.0, pg-pool 3.14.0, Drizzle 0.45.2. Full identity and hashes are in each manifest.json. Strict fixture address/role/database/port/directory verification remained enabled.

The fixture created its own qualification_markers table in each new disposable database. No application database/schema or migration was modified. Child connectivity used only synthetic private relay URLs and a whitelisted environment; no workspace secrets were read.

Entry HEAD: `6f53af079653b3ac3149edb8c1ce87058e578d69`; entry tree clean. Protected inventory: 5,647 existing paths. Both native-exit checks found zero changes.

The new invocation selects one explicit ACK action and refuses case-directory overwrite. DROP requires the saved prior HOLD/RELEASE PASS adjudication. No automatic campaign progression or retry was added. Historical invocation files and retained fixture sources are unchanged.
