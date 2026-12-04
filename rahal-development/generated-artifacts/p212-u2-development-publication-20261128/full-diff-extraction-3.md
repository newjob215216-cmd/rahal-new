This publication-scope audit covers the provided diffs for RAHAL P2.12 U2.

### 1. Distinct Paths and Exact Change Purposes
*   **`scripts/p212/catalog-data-only.mjs`**: [L1-L35] New file; provides a test-only preload script to intercept/refuse native SQLite loads and SQLite engine initialization during data-only catalog processing.
*   **`scripts/p212/sqlite-isolation.d.mts`**: [L36-L43] New file; defines a test-only isolation boundary for fixture paths.
*   **`artifacts/rahal/lib/rawEvidence/persistence/physicalCatalogFile.node.test.ts`**: [L45-L276, L380-L407] Modified test utility; adds `witnessedFixture` for observing DB connection lifecycle/statements, adds `admissionPair` (seed data), and adds R5-extension tests for deferred FK constraints.
*   **`artifacts/rahal/lib/rawEvidence/persistence/inspectionGuardianA27.node.c`**: [L654-L686] Adds `R4_PREFLIGHT_PHASE` correlation control; guards production inspection entry points.
*   **`artifacts/rahal/lib/rawEvidence/persistence/inspectionLeaseA27.node.c`**: [L687-L881] Adds native inspection entry points (`productionAcquireR4`, `verify`, `root`, `preflight`) and production lease retention logic.
*   **`artifacts/rahal/lib/rawEvidence/persistence/pinnedImageA415.node.ts`**: [L883-L911] Exports `inheritedProductionLease415` to access the R4 production lease API.
*   **`artifacts/rahal/lib/rawEvidence/persistence/privateConnectionA29.node.ts`**: [L912-L929, L1202-L1225] Added `prepareProductionStoreInspection29` to gate production inspection sessions.
*   **`artifacts/rahal/lib/rawEvidence/persistence/productionInspectionProtocol.node.h`**: [L930-L951] New file; defines preflight message protocol for R4/R5 production inspection.
*   **`artifacts/rahal/lib/rawEvidence/persistence/productionInspectionProtocol.node.test.c`**: [L952-L979] New file; test-only correlation shape verification.
*   **`artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.test.ts`**: [L980-L1226, L1236-L1365] New file; boundary tests for R4 inspection session lifecycle and admission refusal.
*   **`artifacts/rahal/lib/rawEvidence/persistence/productionInspectionSession.node.ts`**: [L1119-L1201, L1366-L1394] New file; session manager for production-only store inspection.
*   **`scripts/p212/guard-test-trace.node.test.ts` / `.ts`**: [L1395-L1735] New tracing utilities to anchor and inventory existing guard definitions for R3/U2 review.
*   **`artifacts/rahal/lib/rawEvidence/persistence/catalogAllocationProof.node.ts`**: [L1852-L2034] New file; performs static source-text scanning to proof-model memory allocation sites.
*   **`artifacts/rahal/lib/rawEvidence/persistence/physicalFixtureIdentity.node.ts`**: [L2149-L2205] New file; enforces stable byte-identity of owned physical fixture files in tests.

### 2. Credentials, Guards, and Operational Side Effects
*   **Embedded Credentials/Secrets**: None found.
*   **Protected Health/Sensitive Edits**: The changes introduce `R4_PREFLIGHT_PHASE` and native-level inspection controls [L671-L682, L856-L864].
*   **Guard/Security Bypasses**:
    *   `productionInspectionSession.node.ts` requires `requireWholeInspectionMaterialization29` (A22 admission) before session initialization [L1376-L1378].
    *   The `productionAcquireR4` implementation explicitly checks PID/UID/GID of the caller via `SO_PEERCRED` to enforce that inspection is restricted to the supervisor process [L730-L735, L811].
    *   No bypasses of admission or mapping-device guards are identified; the changes explicitly introduce refusal paths for unauthorized or "forged" handles [L740, L790, L809, L840, L1068, L1070].
*   **Fabricated Authority**: Tests use "witness" patterns (`witnessedFixture`) that are non-operational, fixture-only artifacts. These explicitly state `operationallyAccepted: false` [L160, L288].

### 3. Deletions Requiring Explanation
*   **`physicalCatalogFile.node.test.ts`**: Several `observeConnection` calls were refactored to align with `withInspectionCleanup` scopes [L2051-L2071].
*   **`inspectionLeaseA27.node.c`**: Removed an inline socket check (`bootstrap_socket` lookup) [L747-L753] in favor of the new `private_supervisor27` helper [L727-L737] for consistent security check implementation across the production entry points.