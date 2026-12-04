# First focused execution — preserved harness mismatch

- Source: local HEAD ccf139bfaf2b49bb590a047a9e5c42e5422da3d8 plus
  the four working-tree paths hashed in focused-tests.json.
- Runner: local ordinary Node v22.23.5, NOT approved native qualification.
- Original command/exit/output hashes: focused-tests.json; raw stdout/stderr
  and focused-js/isolated-tests-receipt.json are retained unchanged.
- Observation: 82 tests, 81 passed, 1 failed, no skips.
- Failed assertion: scalarCleanup.node.test.ts:353 rejects any SQLite entry
  in process.moduleLoadList.
- Proven cause: scripts/p212/sqlite-isolation.mjs explicitly requires
  node:sqlite to install its database isolation wrapper. The chosen runner
  preloads that file in every child, contradicting the no-module-load test.
  This is a harness/configuration mismatch, not evidence of a row-reader leak.
- Classification: Configuration Failure / CONFIRMED (local test invocation).
- No production, test, workflow, historical receipt or runner repair is needed.
- Authorized next check: use the existing prior pure-test argv pattern
  `node --experimental-strip-types --test <three focused paths>`, without
  the SQLite preload. evidence.py retains its allowlisted environment.
  Prior final-wiring-tests.receipt.json records that exact runner pattern.
- This is a changed invocation after source-based diagnosis, not an unchanged
  automatic retry. No new Owner authority is needed for these authorized
  focused pure tests. Actual SQLite/Node26 runtime qualification stays blocked.
