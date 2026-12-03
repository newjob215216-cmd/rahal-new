# Authorization and environment integrity

NATIVE COMMIT QUALIFICATION ONLY — NO ACTIVATION.

Authority: Phase 4N.17 brief. Only C1, C2 and C3 are covered. Historical ACK-DROP UNKNOWN is preserved. N10-RELEASE, F2 and PI cases were not executed.

The retained public `fixture.ack({marker, action})` is the prepared COMMIT-marker interface: it targets COMMIT and either releases or drops its completion suffix. Its existing name does not make these new executions a retry of historical ACK-DROP. Each has a fresh cluster, unique marker and immutable execution ID.

| Environment | C1 known | C2 unknown, including C3 disposition |
|---|---|---|
| Execution ID | N17-C1-KNOWN-COMMIT | N17-C2-UNKNOWN-COMMIT |
| Data directory | /tmp/phase4n17-COMMIT-f50m04/data | /tmp/phase4n17-COMMIT-NdYGMo/data |
| Loopback port | 35449 | 41487 |
| Parent observer | 7131 | 7193 |
| Original target PID | 7152 | 7214 |

Both environments: PostgreSQL 16.10; database phase4n_qualification; role qualification; isolation read committed. Native address/port/directory/role verification remained enabled. Child connectivity used a whitelisted environment and synthetic private relay URL only.

The retained fixture created its qualification_markers table only inside each disposable database. No application schema/migration changed. Node v22.22.0, pg 8.22.0, pg-pool 3.14.0, Drizzle 0.45.2; complete runtime and module hashes are in each manifest.

Entry HEAD: `f93ae518efc46a3ced1bf0f3cf8dc53aceeccc46`; entry tree clean. Protected inventory: 5,683 existing files. No existing file changed.

The new invocation only changes campaign IDs, temporary paths and the prerequisite adjudication check. No retained fixture, executor, binding, production source/test or dependency modification. No Apply to Main, push, deployment, activation or merge resolution.
