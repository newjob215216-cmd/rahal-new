# 3. Current boundary and path classification

Each path has exactly one classification. A path's classification does not imply that it proves all of ID 56.

| Evidence path | Classification | What it can establish |
|---|---|---|
| Read schema, callback source and retained reports | CURRENTLY FEASIBLE — existing authorized fixture boundary | Definitions, publication intent and evidence limitations; not allocation |
| Current source-executed sandbox plus its in-memory row ledger | NOT FEASIBLE UNDER CURRENT BOUNDARY | No PostgreSQL exists in this boundary to issue an observable cursor |
| Additional sandbox tracing/case coverage without a real database | FIXTURE-ONLY EXTENSION FEASIBLE | More non-cursor composition evidence only; cannot satisfy actual allocation |
| Read retained native artifacts already on disk | CURRENTLY FEASIBLE — existing authorized fixture boundary | Only facts actually preserved and attributable in those files |
| Run existing disposable PostgreSQL scaffolding with an approved route binding and independent observer | NATIVE QUALIFICATION REQUIRED | Potential actual allocation/persistence evidence; execution requires new authorization |
| Add reviewed fixture-only same-session observation for pre-rollback allocated rows | NATIVE QUALIFICATION REQUIRED | Potential transient allocation evidence, not achievable by post-commit reads alone |
| Change production inserts to return cursor | PRODUCTION CHANGE REQUIRED | Excluded and unnecessary for committed-row observation |
| Substitute a newly hosted external database campaign | EXTERNAL INFRASTRUCTURE REQUIRED | An unnecessary alternative, not the recommended minimum |

No complete actual-cursor path qualifies as a non-native fixture-only extension. “Disposable,” “local,” and “fixture-only code changes” do not make a PostgreSQL execution non-native.

`native-boundary.cjs:6–24` distinguishes expected, synthetic, observed and retained native evidence and returns BLOCKED/UNPROVEN because no trusted ingestion source is wired. A caller-supplied provenance label cannot repair that boundary.
