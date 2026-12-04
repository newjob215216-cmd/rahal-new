NATIVE REQUALIFICATION ONLY · CAMPAIGN STOPPED · NO ACTIVATION

# Environment and fixture identity

| Item | Observed value |
|---|---|
| PostgreSQL | 16.10, x86_64 Linux, clang 19.1.7 |
| Node / pg / pg-pool / Drizzle | v22.22.0 / 8.22.0 / 3.14.0 / 0.45.2 |
| Isolation | read committed |
| Database / role | phase4n_qualification / qualification |
| Native listener | 127.0.0.1:34973 |
| Data directory | /tmp/phase4n12-N10-F1-Jy5bVM/data |
| Socket directory | /tmp/n12-XxYvPI |
| Postmaster PID | 4868 |
| Parent observer PID | 4876 |
| Fixture observer PID | 4907 |
| Executor backend PID | 4909 |
| Client / lease | 1 / 1 |

Preflight found no native PostgreSQL process. An ephemeral loopback port was reserved/released and the complete Unix socket path length checked. The cluster was initialized fresh. Only the disposable database was created; no application schema or marker table was installed.

Child connectivity used a whitelisted private environment and a synthetic child-local DATABASE_URL for the verified relay. No workspace secrets were read. The retained production binding was built with the retained static helper and imported only after successful fixture identity verification.

**The identity correction worked natively:** case.json records the corrected query's address as exactly `127.0.0.1`, with all existing database/role/port/directory checks passed. The parent's diagnostic query still uses `inet_server_addr()::text` and records `127.0.0.1/32`. These are different representations of the same observed loopback listener, not inconsistent identities.

Full hashes are in `evidence/N12-N10-F1/manifest.json`:

* Corrected observer: `49b7ef5ac8f2f809d8363afc9da221b8fd70a47f475edeeba0cfde5a690f62e8`
* Retained binding: `18e0bb0378ae3e9173182e4f802715830fe9c5d5b809878eef6a0d0240b8f632`
* Executor: `76d25f8fc1b9b5a81a35e070c410f5e06f74ea58abb6d4fcc0a90f1748f85151`
* Compiled binding: `a46344d07f05f59cda8cc231d4d25dcf48cdd60edee73c9b9f31c84c0e36fc0d`

Native start: 2026-10-07 13:19:14.975 UTC. Native shutdown confirmed: 13:19:36.069 UTC. Teardown is not evidence of executor disposition.
