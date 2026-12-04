NATIVE QUALIFICATION ONLY · CAMPAIGN STOPPED · NO ACTIVATION

# Environment and retained fixture integrity

| Item | Actual evidence |
|---|---|
| HEAD at entry | a7e15576713af4946a731f326e0ab6fb8472583f |
| Entry working tree | Clean |
| PostgreSQL | 16.10, x86_64 Linux, clang 19.1.7 |
| Node / pg / pg-pool / Drizzle | v22.22.0 / 8.22.0 / 3.14.0 / 0.45.2 |
| Isolation | read committed |
| Database / role | phase4n_qualification / qualification |
| Schema use | No application tables created or queried |
| Native listener | 127.0.0.1:45331 |
| SQL address projection | 127.0.0.1/32 from inet_server_addr()::text |
| Parent observer PID | 4054 |
| Fixture identity-check observer PID | 4082, from native server log; not an executor client |
| Private data directory | /tmp/phase4n10-N10-F1-GMbEfx/data |
| Unix socket directory | /tmp/n10-FckCDi |
| Native server start | 2026-10-07 12:48:49.572 UTC |
| Native server stopped | 2026-10-07 12:48:51.494 UTC |
| Final teardown record | 2026-10-07T12:48:52.066Z |

Native binaries were the retained PostgreSQL 16.10 installation. A fresh loopback port was reserved/released and the complete short Unix socket path checked before startup. No preexisting native PostgreSQL process was found by the preflight process inspection.

The child environment was a whitelist of private PATH/HOME/LANG and NODE_ENV=test. No application secrets were read. The child-local private relay URL would have been assigned only after prepareTransport; that boundary was never reached.

The retained static build helper emitted the production binding to the private temporary directory without changing its source. Importing/evaluating it was not reached.

## Identity failure

The native query in `.qualification/phase4n9/observer.cjs:9–12` selects `inet_server_addr()::text AS address`. The assertion at line 14 expects exactly `127.0.0.1`; PostgreSQL returned `127.0.0.1/32`. This is a retained fixture projection/comparison mismatch, not evidence that the cluster listened on a non-loopback address.

## Hash evidence

All ten fixture module hashes, the binding hash, executor/bootstrap hashes, compiled bundle hash and invocation hash are preserved in `evidence/N10-F1/manifest.json`.

* Observer source: `7adf1ad90d40abe574df5319ea39561203d6f37a39f61f56c42ddf2905d8731f`
* Retained production binding source: `18e0bb0378ae3e9173182e4f802715830fe9c5d5b809878eef6a0d0240b8f632`
* Compiled binding: `a46344d07f05f59cda8cc231d4d25dcf48cdd60edee73c9b9f31c84c0e36fc0d`

The protected inventory includes **5,547 paths**, including tracked source/tests/schema/migrations, prior fixtures/reports and installed pg/pg-pool/Drizzle files. The exit comparison recorded **zero changed protected paths**. Full inventory: `evidence/protected-entry-manifest.json`.
