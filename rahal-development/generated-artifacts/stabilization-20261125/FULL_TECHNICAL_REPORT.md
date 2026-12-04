# RAHAL engineering stabilization — source and evidence delivery

## Status: PARTIAL REPAIR; PUBLICATION OF REPAIR BLOCKED

The reviewed 41-path account-deletion candidate is synchronized to development. Its complete matching hosted Post-Push Review is FAIL, not PASS. The eight-file compiler repair is locally validated but UNCOMMITTED and UNPUSHED: Replit refused staging at the Git index write boundary. No guard was bypassed. Task 16 is not complete.

## Exact identity

- Repository: newjob215216-cmd/rahal.
- Workspace branch: chore/dev-workspace-auth-hardening; direct Main Version workspace workflow preserved.
- Local HEAD and verified remote development: e36ae373a86c7c9bacd32a7eb0aba2ad1199db46.
- Committed tree: 737ac34a2e15ed6ac393aa8fda6d1c9cead3c19e.
- Protected GitHub Main: f53eabb3c6a552b603d9d169a146281a765d2f86, unchanged.
- Original development tip before authorized push: f2e92e38a4bea9300f36c29e0831b256c403b888.
- Existing published commits, chronological: e26ef921cfcdbb86d6efa51da3cb87361b586e0c and e36ae373a86c7c9bacd32a7eb0aba2ad1199db46. No commit was created in this execution.
- Sanitized origin: https://github.replit.internal/newjob215216-cmd/rahal.git.
- Exact reviewed prior ZIP match: 41 current source paths, SHA-256 ca7f1336455a6f2660a57b40e3d1bff3162ef483cd96ccbe3fdb7549a55d3d13. See candidate-review.json.
- Committed identity does not include the unpublished working-tree repair. CHANGED_FILE_INVENTORY.json binds every delivered source byte separately.

## Matching hosted review

Run 45511066125, attempt 1, push event, exact HEAD above. Complete report independently downloaded and verified, including original worker logs and checksums. All report evidence issues arrays empty. Handoff complete=true, remote_tip_verified=true, pushed_base_verified=true. See ci-ledger/round-0/handoff.

- Fast: FAIL (root typecheck); API 846 diagnostics. Other Fast commands pass: frozen install, lint, architecture, mirrors, CI configuration, 16 manifest-tool and 65 CI-tooling tests.
- Integration: 359 passing, 2 failing, 361 total. Details: API unit 50/50; core integration 165/167; phase14 13/13; phase15 27/27; phase16 19/19; phase17 43/43; phase18 7/7; knowledge 31/31; curated catalog 4/4.
- Component: explicitly NOT APPLICABLE for this push; frozen installation passed. Do not count this as storage/native tests passing.
- The remaining two integration failures are the protected Health concurrency assertions at phase9.integration.test.ts:354 and :555. Deletion regressions in Phase8 and Phase12 now pass.
- Lint baseline: 0 errors / 133 warnings, unchanged.
- Native qualification: Runtime Failure / BLOCKED / NOT RUN; U2 OPEN, U3/U4 inactive.

## Ranked findings and actual repair

1. Missing API-local PostgreSQL declarations: direct pg runtime imports lacked a package-local @types/pg dependency. Added exact already-locked 8.20.0 as an API devDependency and three-line lock importer. NO package versions, package records, snapshots, Expo peers or compiler settings changed. The failed initial pnpm add exposed an existing store-path mismatch; retry against the existing store failed for an uncached tarball and rewrote unrelated peers. That rejected diff is retained. All unrelated churn was removed, and final frozen installation succeeded with resolution skipped. No global package-manager configuration changed. Two now-stale @ts-expect-error directives were removed, not added.
2. Three TS7016 errors from two imported JavaScript entrypoints: added explicit typed companion declarations for build.mjs and scripts/runPostgresIdentity.mjs. No runtime JavaScript was modified or invoked through these declarations; mocked-runner tests pass.
3. One TS7030 in sourceEvidenceManifest.ts: made its existing implicit undefined return explicit. No manifest acceptance/validation semantics changed; 162 validator tests pass.
4. Three TS2683 in the replay hash observer: explicitly typed the existing Hash receiver; no hashing or observation behavior changed. Twelve unit tests pass. No new broad any, assertion suppression, skipLibCheck change or file exclusion was introduced.
5. Protected source graph and harness contracts remain unresolved: final API 757 diagnostics = 747 archived Health source diagnostics plus 10 current protected harness/import diagnostics. This is a net reduction of 89: 92 original errors removed, three more precise protected fixture errors exposed. See complete per-diagnostic inventories, not just a sampled CI signature.

## Complete compiler disposition

The original 846 diagnostics were categorized without changing protected source: 747 in historical docs/health-v9-final-temporal-implementation/b source imported transitively by the current Health oracle; 16 missing pg declarations; 69 related contextual/fixture diagnostics; 3 JavaScript entrypoint declarations; 4 cross-package rootDir/import diagnostics; 3 hash receiver diagnostics; 1 manifest return; 3 other protected harness errors.

After repair, all 747 historical errors remain. The ten current errors are:
- health-local-lab/boundary/r2-population.test.ts:16 — Error.code undeclared.
- health-local-lab/contracts.test.ts:181 — special ?owner-local-independent module specifier lacks a declaration.
- health-local-lab/contracts.test.ts:228 and fixture.ts:23 — non-public PoolClient.processID property not in driver declarations.
- health-local-lab/durable-one-shot/offline-noninterference.test.ts:3 — mobile rideOutbox outside API rootDir.
- health-local-lab/r1-installed/checker.ts:1 — .ts import extension under current compilation settings.
- healthCacheHydration.test.ts:3 — mobile healthPhase9 outside API rootDir.
- healthProtectedOutput.test.ts:555 — fixture object lacks declared ownership_started_at.
- healthV9Oracle/currentOperationDriver.config.ts:1 and currentOperationDriver.test.ts:4 — historical qualification config/fixture outside application rootDir; transitive fixture imports archived app source.

Precise protected dependency: authority to revise the Health qualification harness/compiler boundary and typed fixture contracts without altering frozen source/oracles. No blanket excludes or relaxed compiler options proposed as a repair. Archived source must remain historical evidence, not be silently edited to typecheck against today's application dependencies.

## Health concurrency disposition

Original exact-commit logs show concurrent recalculation requests returning 503 at the query in src/lib/healthPublicationOwner.ts:25–29 (FOR UPDATE NOWAIT on sync_owner_state). Both failing assertions expect all concurrent requests to return 200. The source comment explicitly specifies conflict rejection without insertion, reconciliation or retry. healthIntelligence.ts:331 maps caught failures to HEALTH_UNAVAILABLE/503.

This establishes a protected locking/API-expectation conflict. It does NOT establish the exact database SQLSTATE: the underlying cause is redacted in original logs. No speculative race root cause, flaky label, changed timeout, serialized test, retry loop or Health behavior change is claimed. Missing Owner input: authoritative disposition of the concurrent success expectation against the accepted no-wait/no-retry owner-lock contract. Preserve both until that decision. No protected Health source or tests changed.

## Local verification of repair inputs

- API compiler: exit 2, 757 remaining protected/historical diagnostics (before 846). All remaining diagnostics are inventoried; NOT PASS.
- Focused pure/mocked tests: 315 passed across four suites (162 validator, 43 identity runner, 98 configuration, 12 hash observer).
- Additional replay integration harness: one suite setup failure, four tests NOT RUN, because the sanitized environment intentionally supplied no DATABASE_URL/private fixed-port replay cluster. Do not count as passing. Its historical focused-summary bytes match HEAD; no historical receipt content changed. No live database was contacted. Original failure log retained; no unchanged retry.
- Current-input deletion PostgreSQL recheck: 56/56, six suites, including Phase8 and Phase12. New private network namespace, only loopback up, external IPv4 ENETUNREACH, IPv6 unavailable, synthetic disposable URL. PostgreSQL stopped. See repair-deletion/receipt.json and raw logs. Disposable fixture migrations ONLY; no development/production DB migration.
- Mobile deletion contract: 4/4.
- Generated contracts: exact scratch regeneration matches authoritative OpenAPI; no live generated paths rewritten.
- Lint: exit 0, same 133 warnings / 0 errors.
- Mirrors: pass. Manifest tooling: 16/16. Current source manifest verification: pass. git diff --check: pass.
- Frozen filtered installation: pass; full final lock diff only adds existing @types/pg importer. No runtime dependency upgrade.

## Map, maintenance, deletion and privacy preservation

Static review confirms all five map operation sites use providerFor, which honors injected providers only in undeployed test runtime. Authenticated production retains account-scoped fetch; anonymous production retains its normal provider. The matching hosted core integration run passes all Phase13 map scenarios with the registered local fetch allowlist; no map repair was needed.

Matching hosted maintenance observations are 6/6/6 queries and two for denied access; the assertion remains <=6. Access/results assertions unchanged. No budget increase.

Deletion recovery remains 30 days. Bike identity, Passport, history, lawful ownership evidence and retention policy unchanged. Missing provider contracts, legal retention inputs, processor confirmations and backup-expiry evidence remain specific irreversible-erasure blockers. No final DELETED / complete-erasure claim. The new typing repair modifies no deletion production source, schema, migration, Health or native source.

## Publication boundary and preservation

Authorized staging was attempted once and blocked with exit 254 at .git/index.lock. STOPPED without the suggested override, alternate index, direct object/ref writes or another route. No repair commit or repair push exists; no matching repair CI can be claimed. Maximum-three policy has not been exhausted: zero completed repair publication cycles. No further repair/retest cycle is justified merely to repeat the unchanged protected Health failure fingerprints.

Eight visible working-tree changes remain, six modified and two new. The stage is empty. All 4,723 mode/blob/stage/path records match the starting index byte for byte, although the physical index-file checksum differs; no byte-identical index-file claim. All baseline manifest source bytes outside the eight expected repair paths match. Ignored internal memory was updated with the package-manager preservation lesson and is not part of the publication candidate.

GitHub Main and production untouched. No deployment, API restart, live DB/R2/provider request, acceptance run, runtime substitution, history rewrite, branch switch or Main promotion. Only authorized development publication and GitHub evidence retrieval used authenticated network access, plus package-registry installation for the missing declaration package.

## Required next actions / remaining blockers

1. Replit Git-pane commit of the exact reviewed eight-file repair is required to clear the workspace write barrier. Do not create a second candidate commit or bypass the guard. Then verify its parent, exact staged scope, outgoing history, remote refs and exact commit before development-only synchronization and matching CI retrieval.
2. Owner disposition of protected Health harness/compiler scope and concurrent response contract is required for the remaining 757 compiler errors / 2 hosted integration failures. No weakening authorized.
3. Account deletion final erasure still needs documented compliance/provider/backup authority; technical recovery and regression tests passing do not supply those records.
4. Native remains separately BLOCKED / NOT RUN; no gate closure.

## Delivered contents

source/: all 48 cumulative changed source paths at current live bytes (41 previously published candidate paths plus eight local repair paths, one overlapping).
COMPLETE_REPAIR.diff: complete local eight-file diff including the two untracked declarations.
COMPLETE_CUMULATIVE.diff: full difference from pre-publication development, including current untracked source.
before-images-development/ and before-images-repair/: original existing-file bytes; absence of newly added files recorded in inventory.
CHANGED_FILE_INVENTORY.json, all diagnostic inventories, source manifests, preservation results, current-input logs, failed attempts, and complete hosted raw CI handoff under ci-ledger/.

Relevant canonical guidance used: owner-authority; baseline-and-git-integrity; rahal-dev-loop; ci-test-orchestration; test-failure-triage; independent-verification; gate-slicer; p212-u2-sqlite-native (protection only). No additional skill pack, isolated task copy or agent was installed or spawned.
