# First check evidence — retained before any retry

Authority: current Owner directive sections 9–11 permits maintained serializer
and binding tests, scoped diagnostics, and in-scope repairs after triage.
No CI run or external workflow was involved. This is not permission to widen
the source scope, launch actors or repair unrelated diagnostics.

Bound original inputs and exact commands: `tests.json`, `types.json`.
Unmodified first raw outputs: `tests.{stdout,stderr}`, `types.{stdout,stderr}`.
Source baseline: `before.json`, HEAD feb19205c0510dbdbfd3cbad26a7a1f0d47148d2,
tree 181d37f90fc85e5fc78b8fcf425b53d89f7e84e1.
Measured compiler 5.9.3, Node v22.23.5, executable SHA-256
ca9d9938774ef6c79f7343700964f77a0d4ff5e3108f0ba279d35b0b9a644d84.

## Maintained binding assertion

- Observed: 118/119 passed; only `Catalog payload binds unchanged current input
  inspectionProcessA24.node.ts` failed. All 28 new serializer cases passed.
- Cause: the test directly hashed the current Process text and expected
  historical 09f143..., despite the explicitly authorized import and local alias
  changing the current identity to efe102.... The exact projection and full
  accepted-model equality tests independently passed.
- Classification: **Test Defect / CONFIRMED**, obsolete byte-identity assumption.
  Not a serializer failure, race, environment failure or qualification result.
- Repair: assert the historical digest of the verified two-line projection AND
  the distinct, pinned current file digest. Keep stale-source refusal intact.

## Scoped diagnostics

- Observed: eleven TS18046 diagnostics, all in the maintained test, accessing
  `p` returned by its new `readinessProof` helper; zero production diagnostics.
- Cause: TypeScript infers the wrapper's compatible extended return as the
  legacy structural type; an `in` check therefore gives an unknown property.
- Classification: **Test Defect / CONFIRMED**, new helper type integration.
- Repair: expose the actual inferred readiness metadata type from a typed
  implementation helper and use that type in the maintained helper after its
  runtime presence assertion. No any/ts-ignore/diagnostic suppression.

## Disposition

No hypothesis of flaky execution or runtime failure. Both commands recorded
childAttempts=0, sqliteImports=0, nativeAttempts=0. No external evidence missing
for these narrow fixes. Only the reviewed assertions/type integration change;
serializer algorithm, Process import/alias, wire limit and prior accepted
models do not change. A new input-bound check is authorized by section 11.
