NATIVE F1 QUALIFICATION ONLY · NO ACTIVATION

# Authorization and environment integrity

Authority: complete Phase 4N.15 attachment. Only N10-F1 is authorized. This attempt has immutable identifier **N15-N10-F1**. No ACK, COMMIT, RELEASE, F2 or PI case ran.

Entry HEAD: `8a87fa67b6a18b3c244cd7e3e73bc0509c49dc73`; entry working tree clean. The protected-entry manifest covers **5,618 existing paths**. Native-exit comparison: zero changes.

| Environment fact | Observed value |
|---|---|
| PostgreSQL | 16.10, x86_64 Linux, clang 19.1.7 |
| Database / OID / role | phase4n_qualification / 16384 / qualification |
| Native address / port | 127.0.0.1 / 35611 |
| Data directory | /tmp/phase4n15-N10-F1-RpA0MS/data |
| Unix socket directory | /tmp/n15-rGUJgI |
| Postmaster | 6167 |
| Independent parent observer | 6175 |
| Fixture observer / holder | 6206 |
| Isolation | read committed |
| Node / pg / pg-pool / Drizzle | v22.22.0 / 8.22.0 / 3.14.0 / 0.45.2 |

A fresh private cluster/database was created. Preflight found no native PostgreSQL process; the launcher reserved/released a loopback port and checked the complete Unix-socket path length. Child environment was whitelisted; its DATABASE_URL referred only to the verified private relay. No workspace secrets were read.

The retained fixture, binding and executor were unchanged. The new recorded invocation provides the live stderr feed, an independent live-feed probe, a read-only holder snapshot, and passive pre-injection accounting persistence through exposed fixture capabilities. It does not replace the fixture's matching, validation or injection logic.

Executed once:

```text
node --check Phase-4N.15-N10-F1-Native-Requalification/evidence/invocation.cjs
node Phase-4N.15-N10-F1-Native-Requalification/evidence/invocation.cjs
```

Invocation and child exited 0. Syntax passed. No retry occurred. The private cluster was stopped after evidence collection.

No production source/tests, application schema/migrations, package configuration, installed dependencies, retained fixture/binding/executor or historical evidence changed. Private CREATE DATABASE and an anonymous logging-only DO probe did not modify application schema. No push, deployment, Apply to Main, activation or merge resolution occurred.
