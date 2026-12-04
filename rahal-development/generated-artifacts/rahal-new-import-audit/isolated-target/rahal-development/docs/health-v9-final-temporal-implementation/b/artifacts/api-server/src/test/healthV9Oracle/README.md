# Health V9 oracle qualification only

## Remediation status: incomplete — not ready for adversarial review

The remediation additions are test-only and do not authorize population execution.
See CLOSURE.md for the latest closure status; REMEDIATION.md is the earlier baseline.
K01–K12 are unchanged. See REMEDIATION.md for exact coverage and remaining gaps.
The adapter-boundary test now executes the real Health adapter as the system under
test with mocked upstream admission/maintenance and a calculator capture trap.
This is NOT a production dependency of the numerical reference or fixture values.
The capture trap aborts before persistence; no actual database is connected.

No production comparison, population instantiation or campaign entry point.
No SQL client, network client or package changes. The one explicit application
import is confined to the adapter observation test, never expected-value modules.

## Run only this qualification

From `artifacts/api-server`:

```sh
pnpm exec tsc -p src/test/healthV9Oracle/tsconfig.json
NODE_ENV=test pnpm exec vitest run --no-cache src/test/healthV9Oracle
```

The test runner is the existing declared Vitest. TypeScript is the existing
workspace development compiler. No dependency installation is needed.

## Architecture

- `SPECIFICATION.md` / `contract.ts`: frozen rules and independently transcribed values.
- `vectors.ts`: exact K01–K12 input and expected-output fixtures, with manual derivations.
- `numerical.ts`: separate reference arithmetic; imports only the local contract.
- `assertions.ts`: literal structural equality, no repair/tolerance/normalization.
- `state.ts`: declarative actors, epochs, evidence grants and ordinary-operation permissions.
- `persistence.ts`: expected identities, lineage, relationship and immutable-row checks.
- `generator.ts`: random-access deterministic draws and zero-population manifests.
- `accounting.ts`: complete-case reconciliation and non-overridable failure classification.
- `importAudit.ts`: closed local import graph, including re-exports, type edges,
  unused modules and transitive dependencies. Dynamic loading, escapes, symlinks,
  missing modules and production dependencies fail.
- Three test files: anchors, mathematical boundaries, symbolic state/persistence,
  accounting, generator and deliberate negative controls.

## Import trust boundary

The computational oracle's transitive closure contains only local specification
and reference modules. Assertions use Node assert; the generator uses Node crypto.
The audit tool additionally trusts Node fs/path and the installed TypeScript parser.
Only test drivers may import Vitest and Node URL. The audit scans all local source
files, not just an entry-point's immediate imports; a contaminated bridge fails.
The scanner is a dependency safeguard, not a general malicious-JavaScript sandbox.
It does not claim that Vitest or TypeScript are zero-dependency packages; they are
explicit development-tool trust roots, not numerical-oracle dependencies.

## Determinism pin

Seed: `RAHAL-HV9-POPULATION-ATTACK-2026-10-04-v1`.

Algorithm: `sha256-label-counter-be64-first-u32be-rejection/1`.
Encode seed + NUL + ASCII label + NUL as UTF-8, followed by unsigned 64-bit
big-endian ordinal and attempt counters. Hash with SHA-256; read the first four
bytes as unsigned big-endian. Reject values at or above
floor(2^32/bound)×bound; otherwise return value modulo bound.
Attempts start at zero, increasing to 65,535; exhaustion is explicit failure.
Labels match `[a-z][a-z0-9_.:-]*`; ordinals are nonnegative safe integers.
Draw order is explicit `(label,ordinal)`, never ambient mutable PRNG state.

Manifest format is `health-v9-oracle-manifest/1`. Its property order is
format/seed/algorithm/encoding/populationSize/cases; case property order is
id/dimension/ordinal, cases sorted by ASCII ID. UTF-8 compact JSON, no newline.
Duplicate IDs are rejected. **populationSize is fixed to zero.**
There is no routine that constructs motorcycles.

Draw anchors were independently calculated using Python standard-library hashlib,
UTF-8, int.to_bytes(8,"big") and int.from_bytes(hash[:4],"big"), not the generator.
For label `qualification`, bound 997, ordinals 0/1/2 are 890/666/911.
The K01/K02 manifest digest is
`0581c79ba775ddb18c34a94baa38cb5014fd4cd8597e4e08e036f9fd46dca06a`.

Accounting phases are PLANNED (manifest), STARTED (observation), and terminal
PASSED/FAILED/SKIPPED/BLOCKED/INFRASTRUCTURE_FAILED. Infrastructure evidence takes
precedence over a passing label, followed by mismatch, skip and blocking state.
An incomplete or zero-assertion case cannot pass. Missing/extra/duplicate results
fail reconciliation; skipped/blocked/infrastructure-failed cases prevent qualification.
This cannot detect an external runner maliciously withholding all failure evidence;
a future runner must collect observations directly rather than trust a claimed status.

## Scope of qualification

Passing these tests qualifies the declared oracle infrastructure and twelve
anchors within SPECIFICATION.md's domain. It does not certify live HTTP/SQL
behavior, all IEEE-754 boundary cases, factual evidence authority, future canonical
fingerprints, or population coverage. It is not P4 PASS.
The known motorcycle.revision finding is neither recalculated nor changed.