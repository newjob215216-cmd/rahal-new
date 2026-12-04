# RAHAL P2.12 — authority reconciliation and first bounded U2 implementation

## 1. Controlling authority and documentary availability

This package implements the Owner's **Authority Reconciliation and U2 Implementation Continuation** directive in the existing Owner-designated Replit Main Version workspace. Git branch identity is reported separately, not used to infer the Replit UI identity.

| Requirement | Actual authority | Permitted operation | Unresolved input and consequence |
|---|---|---|---|
| Ordering and acceptance | Preserved P2.12 LOCKSTEP v1.0; current directive §§1, 11 | Continue U2 source work only | No U3 activation or U4 execution |
| Accepted architecture | Preserved RAHAL Owner Decision Register; current directive §§4–9 | Connect current components without architecture changes | No invented Oracle, resource maxima or provider authority |
| Latest unit status | Current Owner directive §1 explicitly reports the 23 November handoff | Preserve U1 Owner-recorded CLOSED; U2 OPEN | Missing original pure-run receipt stays NOT VERIFIED; U1 is not reopened |
| First implementation | Current directive §§4(F), 6 and 10 | One coherent inspection-local cleanup package; pure/static checks | Does not establish trusted end-to-end inspection or actual native closure |
| Publication and operations | Current directive §§2, 8–11 | Read-only Git refs and local non-native validation | No commits, publication, runtime installation/execution, migrations or operations |

The directive names three additional continuity documents:

1. `RAHAL_P2_12_Accepted_Evidence_Continuity_Pack.md`.
2. `RAHAL_P2_12_Handoff_and_Execution_Plan.md` (23 November).
3. Historical B2.12 Unit 2 closure audit dated 18 November.

**Their actual bytes were not supplied with this message and were not located under the relevant documentation/evidence paths or uploaded ZIP member names. They were not read.** `continuity-document-search.json` records the targeted search and matches/candidates. This report does not misrepresent the directive's quotations as recovered documents.

The current directive itself expressly supplies the status reconciliation. The older 18 November snapshot is historical, not a new reopening of U1. The still-missing receipt verification gap remains in the ledger. No source work was premised on treating the Continuity Pack as qualification authority.

The existing November 26 audit and its hash-bound inventories are reused, not regenerated as a broad audit. Its retained LOCKSTEP and Owner Register files are referenced with exact hashes in `authority-references.json`. Historical receipts and that audit are unchanged.

## 2. Unit and admission state

| State | Result |
|---|---|
| U1 Owner-recorded | CLOSED |
| Independent original U1 receipt verification | NOT VERIFIED; not reopened |
| U2 | OPEN — only active implementation unit |
| U3 | NOT ACTIVATED |
| U4 | NOT ACTIVATED; no Native Qualification |
| Application admission | CLOSED |
| Native materialization | REFUSED |
| Capacity | NOT_RESERVED |
| Whole-engine accounting | Incomplete |

## 3. Chosen package and independence

**Inspection-local statement/connection cleanup error preservation in the existing bounded catalog reader and generated Worker.**

The concrete defect was exception replacement: `finally { statement.close(); }` replaced a primary read/validation failure if close also threw. The Worker database `finally` could replace the inner failure again. This lost the causal chain needed to distinguish read failure from uncertain cleanup.

The fix needs no SQLite call to validate its control-flow semantics, no operational guard SQL, resource maximum, provider receipt, native artifact or new architecture. It does not decide unsupported Owner Close semantics. It concerns only synchronously owned inspection-local statements and the Worker's connection.

Exact selected files/functions:

| File under `artifacts/rahal/lib/rawEvidence/persistence/` | Function / connection |
|---|---|
| `inspectionCleanup.node.ts` (new) | `withInspectionCleanup` |
| `inspectionCleanup.node.test.ts` (new) | Focused deterministic failures and source-generator regression |
| `catalogAcquireA28.node.ts` | Existing `scalar`, reached by `acquirePrivateRowBody28` |
| `inspectionProcessA24.node.ts` | Existing `scalar` and `worker` connection lifetime |
| `workerTransformA29.node.mjs` | `integratedWorkerSource29` exact retained-source anchor |

The real maintained source chain is:

`integratedWorkerSource29 → rowWorkerSource28 → inspectionProcessA24.node.ts`

and:

`generated Worker → acquirePrivateRowWire28 → acquirePrivateRowBody28 → scalar`

The standalone older `inspectionWorker.node.ts` was **not** substituted for the current generated Worker and was not changed. The A24-named file edited here is a maintained input read by the current production-source generator, not an archived frozen source file. Archived copies and original receipts remain untouched.

## 4. Implemented behavior

- Successful work returns its exact value only after cleanup succeeds.
- A primary failure with successful cleanup is rethrown unchanged.
- Cleanup failure after successful work prevents return; it is not retried.
- Primary and cleanup failures are preserved, in order, in `AggregateError.errors`.
- False-valued thrown values, including `undefined`, are failures, never evidence of success.
- Database cleanup still executes after inner statement cleanup fails. Nested failures preserve the complete causal tree.
- Failed resource acquisition is not adopted or spuriously closed.
- The generated Worker keeps its exact read-only Scratch URI, authentication/registration chain, profile restrictions and missing-image refusal.
- No readiness or success frame is emitted after a read, validation, statement-close or database-close failure.
- The existing Worker transform's source-drift assertion remains exact; its expected anchor was updated rather than bypassed.
- No `.all()` call, resource maximum, operational guard, pin correction, writable original MAIN opener, lease release or provider capacity authority was introduced.

This does not prove native statement destruction, reclaim uncertain native objects, or authorize a failed Owner/Guardian lifecycle to continue. Physical acceptance and Inspector admission remain blocked.

## 5. Existing components reused

The fixed scalar reader, bounded binary row path, A28/A29 Worker source transformers, read-only Guardian Scratch URI, Worker close-before-readiness protocol and current immutable/retained source boundaries remain in place. No replacement Inspector, alternate SQLite engine, new service or skill pack was added.

## 6. Validation and separate completion states

| Check | Result and scope |
|---|---|
| New focused tests | 14 passed; 0 failed, cancelled or skipped |
| Current Worker source generation | Both a29/a30 generated as text during the focused test; exact guards and cleanup wiring asserted; never executed |
| Initial TypeScript check | Failed because the root `node_modules/@types` did not contain Node declarations; preserved without overwriting |
| Corrected scoped TypeScript check | Existing API package Node declaration context; baseline 0 diagnostics, current 0, including virtual generated Worker |
| `git diff --check` | Exit 0 |
| Fresh source manifests | Creation/verification results in the attached raw logs and preservation record |
| Source/publication | No commit or push; changes left unstaged for review |

The shell-selected Node 22.23.5 was used only to run pure tests and the TypeScript compiler/source transformer. It was not substituted as a Node 26.13.0 qualification runtime. The existing module-format warning in the test output was preserved; package configuration was not changed to remove it.

- **SOURCE COMPLETE:** this bounded cleanup error-preservation package only.
- **BUILD VERIFIED:** no production/native Worker artifact build claimed; scoped non-native TypeScript check is verified separately.
- **TEST VERIFIED:** the 14 new pure/static regressions only.
- **UNIT CLOSED:** no; U2 remains OPEN.

Tests not run: historical successful suites, full application/API typechecks, integrated U2 acceptance, Node 26 execution, SQLite opens/physical catalog qualification, crash/reopen, file concurrency, Guardian/Owner lifecycle, COW/SHM probes, U3 and U4 acceptance. These are outside this bounded directive or require the missing source/authority/runtime prerequisites.

`validation-receipts.json` and `type-context-correction-receipt.json` identify commands and exit codes. Raw stdout/stderr and both TypeScript receipts are included. No failing receipt was rewritten.

## 7. Preservation and exact identities

See `preservation.json`, fresh source manifests, before-images, `changed-file-inventory.json`, `complete-source.diff` and `SOURCE_HASHES.json`. The Git raw diff covers tracked files; the complete diff additionally includes both new files without staging them.

The pre-edit Umbrella Baseline includes the exact source manifest union, Git graph, refs, staged entries/flags, raw working/staged diffs, redacted origin and decision bindings. No historical archive was restored.

All unchanged source paths are compared by identity against the fresh baseline. In particular: Health V9/V2, Task #8, Phase 1/2, API, mobile callers, schemas/migrations, canonical identity/history, skills/mirrors, workflows, lockfile and runtime pins are untouched. The ignored agent-memory note was corrected to stop treating older pin instructions as current authority; it is not application source or a pin change and is excluded from the delivery.

No native launch, application restart, SQL, live database/R2/provider access, migration, deployment, Git write or Main promotion occurred.

## 8. Runtime/source-to-Owner crosswalk

`runtime-owner-crosswalk.json` contains exact current literals, file hashes, static filesystem identities, source locations and source-to-decision divergence. The requested executable digest is:

`0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b`

It matches the retained executable's bytes, not the rotated literal still present in `inspectionPins.node.ts` and `build-a422.py`. The support-library file and active support pin also differ as recorded. No pin was changed or artifact executed, downloaded, extracted, installed or loaded. No current SQLite identity is inferred from historical receipts.

The expected SQLite Source ID remains:

`2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3`

The current source Compile Options digest remains:

`152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139`

## 9. Remaining dependencies and decisions

`updated-u2-dependency-matrix.json` carries the existing audit's U2 rows forward, updates affected source bindings and adds only this package's measured progress. No Inspector, resource or catalog requirement is promoted to accepted.

Remaining Owner/specification inputs:

- Actual bytes of the three named continuity documents.
- Complete final per-guard names, table/event/timing/WHEN/body/invariant identity and approved definition hashes, with explicit retain/replace/drop dispositions for the 21 drafts and 28 historical proposals. The 27 deny-only definitions remain incomplete, not operational approval.
- Approved complete resource maxima and source-bound whole-engine allocation costs/lifetimes. The 1,022-row inventory is not treated as semantically complete. New cleanup-path closures and aggregate-error allocations have UNKNOWN admission costs, not zero; see `resource-allocation-delta.json`.
- Explicit handling of the current runtime source/Owner-decision divergence before any runtime use. This package has not silently edited the pins.

Remaining local implementation dependencies include trusted inspection lease/identity and source preservation, actual read-only original MAIN to authorized writable Scratch backup, full bounded catalog materialization, Owner admission, complete metadata/storage/resource and actor lifecycles. This package only fixes cleanup error provenance on connected source paths.

External B03 remains unresolved: authenticated provider reserve/verify/release interface and schema, trusted issuer/provenance, workspace/volume/filesystem binding, lease/recovery/release semantics and real capacity/COW evidence. No local counter or successful allocation is a substitute. No new account, credential or paid setup is requested.

The existing fail-closed operational Guard and physical catalog decisions are unchanged. D9A/D9B, Coordinator Sequence A/B, unsupported Owner Close, U3 enforcement and U4 qualification remain outside this package.

## 10. Exact next bounded implementation package

Reuse `withInspectionCleanup` in the existing `configureV2ScratchPragmas` and `measureV2ScratchCatalogLogical` statement lifetimes in `sqlite.node.ts`, with deterministic mocked getter/validation/close-failure tests. Preserve all current refusals, connection settings and limits. This extends the same cleanup provenance contract to the remaining legacy Scratch preparation path without opening SQLite or choosing authority/resource semantics.

This identifies the next package only; it has **not** been implemented here. No broad roadmap or later-unit activation is proposed.

## 11. Attached evidence

The source/change ZIP includes all five complete ending source files in their real paths; original before-images for the three modified paths; complete unified diff including new files; before/after hashes; pre-edit and ending source manifests; baseline graph/refs; validation and failed-check receipts; generated Worker text; authority availability and runtime crosswalks; updated U2/resource dependency records; protected-path preservation; and `SHA256SUMS`.

Detailed current hashes, counts and final Git identity are appended by the package collector below.

## 12. Exact ending identities and source hashes

- Branch: `chore/dev-workspace-auth-hardening`.
- HEAD: `1b6bf883b7704220dec1e290ad1ed99d0e70a72d`.
- Committed tree: `4a9d35b17a47ec077d67924e7cd82dd7e3a40e39`.
- GitHub Development still matches HEAD; GitHub Main remains `f53eabb3c6a552b603d9d169a146281a765d2f86`.
- Eligible baseline source files: 4735; ending source files: 4737.
- Three modified and two new source/test files; no staged changes. Working tree intentionally not clean.
- Ending source-manifest creations and verifications: all exit 0.

| Path | Status | Insertions | Deletions |
|---|---|---|---|
| `artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts` | M | 6 | 2 |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionProcessA24.node.ts` | M | 7 | 4 |
| `artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs` | M | 2 | 2 |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts` | A | 21 | 0 |
| `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts` | A | 130 | 0 |

### `artifacts/rahal/lib/rawEvidence/persistence/catalogAcquireA28.node.ts`

- Before: `e0a275ca7bffad604014bef70c1c8ca2d4623537e7faf9a35bd82e2e8da2e909`.
- After: `f39b52b24dec1e481acf72a4cedd55b165d5e7646777d896b95923d74636b8a4`.

### `artifacts/rahal/lib/rawEvidence/persistence/inspectionProcessA24.node.ts`

- Before: `00b3b4caf9dd8f152edc947a8938ec60ad2e6aae6d4eb8e64483e0e4a6440b94`.
- After: `09f143aae3775bd2cf0dd3111ea67d26bb9406b70adfcc6a89af0ec88ebfba95`.

### `artifacts/rahal/lib/rawEvidence/persistence/workerTransformA29.node.mjs`

- Before: `78a9dd5278b267ace4cc4878fcc79472b8ffb8c3449829638e405237304f5fbc`.
- After: `0d5baa2ecc2ec0add6ee1f942deb723f2922823b2623636ec76228503b020bc8`.

### `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.ts`

- Before: `ABSENT (new file)`.
- After: `985033bfbe4e00828c6a44e36726af3b5813935023c1b0c97c281697576ba83f`.

### `artifacts/rahal/lib/rawEvidence/persistence/inspectionCleanup.node.test.ts`

- Before: `ABSENT (new file)`.
- After: `dce2d0cb3b9fe89e2ada67735a1a30b1dcaef0b5822e02c3e3743af20b18af5f`.

## 13. Exact runtime crosswalk values

### Requested executable

```json
{
  "item": "Requested executable",
  "value": "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b",
  "authority": "attached_assets/Pasted--RAHAL-P2-12-AUTHORITY-RECONCILIATION-AND-U2-IMPLEMENTA_1795652489226.txt \u00a78",
  "executed": false
}
```

### Retained executable

```json
{
  "item": "Retained executable",
  "path": "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node",
  "resolved_path": "/home/runner/workspace/generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node",
  "sha256": "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b",
  "bytes": 150319296,
  "executed": false
}
```

### Active inspection executable pin

```json
{
  "item": "Active inspection executable pin",
  "value": "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0",
  "source": {
    "path": "artifacts/rahal/lib/rawEvidence/persistence/inspectionPins.node.ts",
    "line": 6,
    "sha256": "23f86be1525f2e9a9332d65969e1f9e81c164176284f0e8554b92c2dce08acd7",
    "needle": "executable:"
  }
}
```

### build-a422.py executable pin

```json
{
  "item": "build-a422.py executable pin",
  "value": "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0",
  "source": {
    "path": "scripts/p212/build-a422.py",
    "line": 26,
    "sha256": "8e5a32acecc8199d8fdb950224f56c6d4ab8a2e70678eef37772df8d24bdc072",
    "needle": "NODE_PIN ="
  }
}
```

### Retained support library

```json
{
  "item": "Retained support library",
  "path": "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1",
  "resolved_path": "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1.2.0",
  "sha256": "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621",
  "loaded": false
}
```

### Active support pins

```json
{
  "item": "Active support pins",
  "inspection_pin": "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139",
  "build_pin": "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139",
  "source": {
    "path": "artifacts/rahal/lib/rawEvidence/persistence/inspectionPins.node.ts",
    "line": 7,
    "sha256": "23f86be1525f2e9a9332d65969e1f9e81c164176284f0e8554b92c2dce08acd7",
    "needle": "support:"
  },
  "historical_canonical_decision": {
    "path": "scripts/p212/owner-canonical-support-correction.md",
    "line": 9,
    "sha256": "e2d2217d759115ad2e9dcf8b02de91f57caa1f5b0c93240afcc6259656a92feb",
    "needle": "Canonical SHA"
  }
}
```

### Shell-selected Node (tooling only)

```json
{
  "item": "Shell-selected Node (tooling only)",
  "shell_wrapper": "/nix/store/x2ry6sjklw1f6xyacpvjabayb3fab1hk-nodejs-22.23.5-wrapped/bin/node",
  "actual_tooling_execution": {
    "path": "/nix/store/anjmzx10vyy8vsxjp6xvqpxvahklsaa1-nodejs-slim-22.23.5/bin/node",
    "version": "v22.23.5"
  },
  "qualification": "NOT APPLICABLE"
}
```

### CI runtime declarations

```json
{
  "item": "CI runtime declarations",
  "value": [
    {
      "path": ".github/workflows/rahal-u2-qualification.yml",
      "line": 27,
      "declaration": "node-version: 22.23.5"
    }
  ],
  "current_CI_executed": false,
  "qualification": "Not an approved Node 26 qualification execution"
}
```

### Stable native-artifacts location

```json
{
  "item": "Stable native-artifacts location",
  "path": "artifacts/rahal/lib/rawEvidence/persistence/native-artifacts",
  "existing_members": [
    "artifacts/rahal/lib/rawEvidence/persistence/native-artifacts/.gitignore"
  ],
  "approved_runtime_availability": "NOT ESTABLISHED at this stable source location; retained generated runtime is separately identified"
}
```

### Expected SQLite Source ID

```json
{
  "item": "Expected SQLite Source ID",
  "value": "2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3",
  "current_loaded_identity": "NOT VERIFIED; no runtime loaded"
}
```

### Current source Compile Options digest

```json
{
  "item": "Current source Compile Options digest",
  "value": "152c89a47848df7dab9621b7a710ab1ae84319aac5fb1060ccc53b07b60ed139",
  "source": {
    "path": "artifacts/rahal/lib/rawEvidence/persistence/inspectionPins.node.ts",
    "line": 18,
    "sha256": "23f86be1525f2e9a9332d65969e1f9e81c164176284f0e8554b92c2dce08acd7",
    "needle": "compileOptions:"
  },
  "current_loaded_identity": "NOT VERIFIED; no runtime loaded"
}
```

