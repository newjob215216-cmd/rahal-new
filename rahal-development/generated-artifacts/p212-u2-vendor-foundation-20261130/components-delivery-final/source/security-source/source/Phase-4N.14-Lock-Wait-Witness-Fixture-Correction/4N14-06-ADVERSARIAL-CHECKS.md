# Adversarial fixture self-checks

`node .qualification/phase4n9/lock-witness.self-check.cjs` exercises the real adapter and observer with a controlled stream, query stub and manually triggered failure clock. No SQL is executed.

| Required case | Checked result |
|---|---|
| Matching diagnostic | Exactly one validation and one stubbed injection |
| Wrong PID | Zero validation/injection; deadline blocks |
| Wrong key | Zero validation/injection; deadline blocks |
| Wrong database | Wrong event ignored; wrong validation row blocks |
| Holder mismatch | One validation, zero injection |
| Blocker mismatch | One validation, zero injection |
| Duplicate events | One validation/injection only |
| Malformed diagnostic | BLOCKED, zero injection |
| Feed failure | BLOCKED, zero injection |
| Validation failure | BLOCKED, no second validation or injection |
| Deadline expiry | BLOCKED, zero injection |
| Local entered.open alone | No readiness, validation or injection |

Additional checks cover fragmented records, concurrent duplicate observer invocation, backend/transaction replacement, absent transaction, granted lock, wrong mode, wrong wait, wrong PID/subidentifier and feed failure immediately after a matching event.

Permitted validation commands:

```text
node --check <each .qualification/phase4n9/*.cjs>
node .qualification/phase4n9/self-check.cjs
node .qualification/phase4n9/lock-witness.self-check.cjs
node .qualification/phase4n9/build.cjs
git diff --check
```

All listed checks passed. Final syntax and changed self-check validation also passed after the last fixture edit. The static build produces in-memory output only; generated production code is not evaluated. Final integrity verified 5,608 existing paths, only the three authorized existing fixture changes, and exactly eight reports.

These checks test fixture logic, not actual PostgreSQL diagnostic delivery or D1 runtime safety.
