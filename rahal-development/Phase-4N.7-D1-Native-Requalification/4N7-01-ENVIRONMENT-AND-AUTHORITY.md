NATIVE QUALIFICATION ONLY · NO PRODUCTION CHANGES · NO ACTIVATION

# Environment and qualification authority

Authority: complete Phase 4N.7 brief, `attached_assets/Pasted-MODE-QUALIFICATION-THINKING-MAX-PHASE-HEALTH-V9-PHASE-4_1791374842911.txt`. Source re-review was PASS. Native qualification only was authorized; merge resolution, production changes and activation were prohibited.

**Environment validation: PASS.** One disposable campaign completed:

| Item | Actual observation |
|---|---|
| PostgreSQL | 16.10, x86_64 Linux, clang 19.1.7 |
| pg / pg-pool / Drizzle | 8.22.0 / 3.14.0 / 0.45.2 |
| Isolation | read committed |
| Database / schema | phase4n_qualification / public |
| Fixture role | qualification, synthetic local role |
| Native address / port | 127.0.0.1:45431 |
| Wire relay | 127.0.0.1:36503 |
| Independent observer PID | 2667 |
| Private data directory | /tmp/phase4n7-jZoKkD/data |
| Unix socket directory | /tmp/n4n-hH25Ze |
| Server start | 2026-10-07 12:10:43.779 UTC |
| Server shutdown | 2026-10-07 12:10:48.802 UTC |

The retained qualification fixture creates synthetic user, receipt and owner-state tables inside this private cluster; it does not apply or alter production schema/migrations. UNIQUE(owner_id,operation_id), foreign keys and owner-state primary key were queried from the native catalog. This is a minimal gate fixture, not the full five-callback domain.

The child environment is a whitelist containing private fixture connectivity and the existing public test-auth fixture value. No application credentials, production DB or deployment was used. Pool construction/options remain the actual shared bootstrap; default max is 10.

## Runner and instrumentation

Command: `node .qualification/phase4n7/runner.cjs`. Syntax check preceded the single campaign. No failed case was retried.

The new isolated runner adapts `.qualification/phase4n/runner.cjs` in memory, preserving its relay's exact outgoing-ROLLBACK substitution. It bundles the actual production sync router/shared DB/schema/executor unchanged. No vendor/client query/release method patch is used.

Public pool acquire/release/remove observers record WeakMap client identity and lease numbers. Node `errorMonitor` observes errors without consuming them or replacing the actual executor error handler. No test-only ordinary client-error handler hides a process failure.

One native termination case uses a genuine PostgreSQL NOTICE inside a command before pg_sleep, then observer `pg_terminate_backend`. The sleep is pending test work, not a new request timeout. No operation retry or executor timeout was introduced.

## Completion and artifacts

Child exit 0; runner exit 0; pg_ctl confirmed server stopped; postmaster.pid absent. Stderr contains only the existing punycode deprecation warning, not an unhandled client error.

Raw evidence retained under `.qualification/phase4n7/evidence/`:

* `native.json`: `41a82e595f1292fa8ad48558c2c2ef4fdd77e1bbc703155449a255d543cd6803`
* `postgres.log`: `e9f4d88bc32ca2eee3438a2e008fb714eb3b8411be5ed494ef8119ca9f73d99b`
* `runner.log`: `9d616520009adc6655cc74705909d79a53d991211d560a002f61cf88bdb99295`

Runner SHA256: `0e37c066fcaae7be8dc475b0dd374ec502a6ea25b54f28bdb5025b7797ee907c`. Retained original runner unchanged: `1af0da520c0d8e0d2a5a6aff58336bfd626dd2d16233ace405b7025df5972efc`.

These raw qualification artifacts and runner are not additional narrative reports.
