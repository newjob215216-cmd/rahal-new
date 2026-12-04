# Historical source retirement investigation

## Scope and binding

Inspected baseline: commit `e51498a0003fb4eb7605cd7b02c810fbd0a82d8e`.
The machine-readable inventory covers **1,875 tracked paths**: all tracked
`docs/`, `test-results/` and evidence/archive/historical path components.
It includes 993 documentation-tree paths, of which 914 are under `docs/health*`;
459 Health documentation-tree paths have source-code extensions.
The previously quoted 787 is not assumed to be the size of this corpus.

Uploaded attachments, dependencies, ignored generated artifacts, private memory
and secrets are not source-retirement candidates and are outside this inventory.
New investigation documents are current working source, not frozen baseline
artifacts. The baseline path list is complete for the stated tracked corpus;
dynamic dependency resolution is not claimed complete.

The delivered inventory JSON/CSV contains every path, byte length, SHA-256,
retention classification, exact references, relative-module reachability and
byte-identical current-source candidates. The reference graph records 4,826
resolved static edges and 45,871 literal path references repository-wide.
Its 1,118 unresolved/computed/context-dependent reference records are explicit,
not silently treated as absent dependencies.

## Owner taxonomy and confidence

| Category | Finding |
|---|---|
| A — Current runtime source | Referencing current application/development-tool source is listed separately from historical copies; this is not proof every referencing tool is an application runtime dependency. |
| B — Current test source | Current test consumers are listed separately; ordinary checks retain all current test roots. |
| C — Historical qualification source | 102 retained source paths are classified by historical-driver reachability or the existing qualification harness role. |
| D — Historical evidence | 1,773 retained documentary/snapshot/receipt paths form the conservative provenance inventory. This includes current documentary reference context; the static classification does not certify immutability or legal retention for every document. |
| E — Completely superseded duplicate | No file met the complete accepted coverage, dependency and evidence-replacement proof. 279 exact-byte duplicate source candidates are recorded, not falsely certified as superseded. |
| F — Truly obsolete | No file was certified obsolete merely because static imports were absent. |

The 32 nonhistorical referencing files include source, configuration and
documentary consumers. A literal mention is not an execution proof. These
retention classifications are an investigation, not a blanket declaration that
every historical copy must remain permanently in the active tree.

## Concrete dependencies preventing blind retirement

1. `artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.test.ts:4`
   imports `docs/health-v9-native-qualification/extended-fixture.ts`.
2. That fixture imports the frozen `b/.../src/test/phase1Harness.ts` at line 5,
   the archived Health executor/runtime/admission modules at lines 31–33,
   and the archived application at line 38.
3. It reads archived migration paths through a computed URL at line 26.
   Static absence of a literal migration filename is not absence of dependency.
4. The qualification Vitest config binds the archived schema and qualification
   DB adapter. The typed compiler boundary preserves that schema, rather than
   substituting the current DB implementation.
5. The static driver trace reaches 79 files inside the final-temporal archived
   snapshot. Replacing the snapshot wholesale with current source would change
   the qualification subject, not just clean up an unused copy.

All **279 exact-byte duplicate candidates** have path/module references.
**42** are also reached by the current historical-driver trace. An identical
individual file can still belong to a different accepted implementation
snapshot and dependency context. Accepted current test coverage and evidence
replacement were not established for the remaining candidates.

## Retirement/consolidation dispositions

| Original | Current candidate | Coverage/dependency finding | Disposition |
|---|---|---|---|
| `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/aiCapabilities.test.ts` | `artifacts/api-server/src/lib/aiCapabilities.test.ts` | Exact bytes; retained provenance references; accepted qualification/evidence replacement not established | Retain; candidate recorded |
| `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/lib/aiCapabilities.ts` | `artifacts/api-server/src/lib/aiCapabilities.ts` | Exact bytes; context/consumers must remain bound to their respective implementation | Retain; candidate recorded |
| `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness.ts` | Current fixture differs | Direct historical qualification import; removing it to silence TS2578 breaks the qualification dependency | Retain frozen file |
| Remaining exact-byte candidates | Full list in delivered JSON | Each includes current candidate paths, source hashes and references; no accepted complete retirement proof | Retain pending specific disposition |
| Historical receipts, hashes and review copies | No accepted replacement | Reproducibility/provenance dependencies remain | Retain evidence |

**Applied deletions: none. Applied source consolidations: none.**
The exact applied retirement diff is empty, not an omitted proposed deletion.
No archive was rewritten or silently replaced. No unproved “obsolete” list is
presented as authorized removal.

## Completed separation from ordinary compilation

Unnecessary historical compilation has been removed from the ordinary
application/test command, not from qualification verification:

- Application: 132 roots, zero diagnostics.
- Current tests: 294 roots, zero diagnostics.
- Historical qualification: separate explicit command, two driver roots plus
  their dependencies; TS2578 remains visible in the frozen fixture.
- Combined checking remains available and fails if any selected boundary fails.
- All 428 configured roots are assigned exactly once. No strictness reduction,
  broad `any`, output filter, blanket exclusion or new `skipLibCheck` setting
  was introduced. The inherited pre-existing compiler options remain unchanged.
- Current programs refuse transitive `docs/` imports, so a future accidental
  historical dependency cannot silently re-enter ordinary checks.

No accepted qualification dependency was broken: every frozen Health and
qualification path retains its before-image bytes, and the explicit historical compiler still
reaches and reports the same frozen error. Historical/native execution and
combined U2 acceptance are **NOT RUN**, not PASS.
