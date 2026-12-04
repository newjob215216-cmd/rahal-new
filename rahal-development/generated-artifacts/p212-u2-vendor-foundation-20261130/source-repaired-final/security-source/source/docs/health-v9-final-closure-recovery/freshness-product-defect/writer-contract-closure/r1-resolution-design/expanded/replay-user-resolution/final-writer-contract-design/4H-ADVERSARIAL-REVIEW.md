# Final-contract adversarial schedules

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

The purpose is to test design claims against source schedules, not to run or review an implementation. Fixed A1/B1/C2/C3 remain binding.

| Schedule | Disposition |
|---|---|
| Raw claim text equals maintenance receipt; raw waits O while maintenance waits I | Current R1 remains; hash mismatch does not eliminate wait. Conditional fresh-owner cut only |
| New raw O-first versus old legacy/motorcycle create I-first | R2a/R2b remains in partial/mixed rollout; both garage callbacks in boundary |
| Legacy preflight finishes before transfer/delete | Preflight cannot protect actual transaction; preserve recheck and original earlier replay gates |
| Probe misses pending I | Absence is not authority to execute; final atomic claim mandatory |
| Old claim probe owns new I then requests O | Reintroduces R1/R2; reject retaining that reservation across O |
| Probe releases new I, peer commits different body, O then unavailable | D1 source feasibility unresolved; do not call late mismatch order equivalent |
| Delete removes I uncommitted, ordinary probe returns old row | Not old claim-arbitration behavior. A1 is not permission for any historical snapshot shortcut |
| Redactor modifies I across owners | Preserve existing cross-owner response update; no new owner filter or old-response restoration |
| Same body replay after complete deletion | No I/U; parent failure, not automatic bootstrap |
| Bootstrap inserts after deletion committed | **Permitted C2/C3** if actual new insertion commits cleanly; not a remaining product ambiguity |
| Existing-branch bootstrap loses U before O/profile update | Failure/rollback, no fallback creation; D2 explicit |
| Duplicate bootstrap | One committed insertion boundary; losing/conflict branch is continuation, no invented generation |
| Bootstrap with retained ownership deletion | Deletion guard still denies; no lifecycle exception |
| Reciprocal username transitions | Native R4-UN retained under B1; no acyclicity claim or retry |
| Reciprocal verified-email transitions | Native R4-UE conditional on trusted local inputs; no provider-safety assumption |
| Same-name no-op during cooldown | Must return existing no-op before cooldown denial exactly as source; no prevalidation replacing it |
| U-exclusive-first replacement | N1 against O→UF; rejected, even if all receipt hashes differ |
| U KEY SHARE held while awaiting O | Can block deletion's U DELETE while deletion owns O; not a universal safe parent lease |
| Transfer A→B→A with old A I | Historical receipt may replay at permitted original point, never new domain acceptance; keys unchanged |
| Recreated same external ID with old local queue | C2/C3 is not stale-queue permission. Current checks and no restoration remain; do not infer a persisted generation |
| Health imports H4 “unchanged” | Explicit U gates violate latest rule. Existing H4 text is preserved historically, not silently endorsed |
| Health simply removes U gates from H4 | Missing owner-population/billing insertion proof; no canonical/access stability claim |
| Native runtime campaign now | Not authorized; design cannot label any source-only schedule runtime success |
| Unknown transport commit | UNKNOWN remains UNKNOWN; no automatic re-execution |

## Result by gate

**Product contract:** fixed; no further A/B/C adjudication requested.

**Source design:** conditional R1/R2/R3 cuts identified, but D1 and no-U Health compatibility are not complete. B1 native residuals remain visible rather than being “fixed” with prohibited coordination.

**Native qualification:** later gate. No SQL, server, database, provider or test execution occurred.

The source is sufficient to identify the bounded gaps; BLOCKED for missing evidence is not the appropriate conclusion.
