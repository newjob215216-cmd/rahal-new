# Proposed remedy attacks

No execution. Labels apply to the proposed mechanism under its stated conditions; OPEN takes precedence where a material proof obligation remains.

| # | Attack | Classification / reason |
|---|---|---|
| 1 | Mileage changes | DETECTED by complete protected C* comparison; exclusion proof conditional |
| 2 | Maintenance changes | OPEN until complete rows/insertion fence and implicit order proved |
| 3 | Evidence changes | OPEN for same protection obligation, including OCR |
| 4 | History changes | OPEN for correction anti-join/insertion protection |
| 5 | Applicability changes | OPEN until all catalog predicate locks/profile receipt accepted |
| 6 | Ownership changes | DETECTED by final exact epoch/access validation |
| 7 | Deletion | OPEN for complete purge/source/output lock dependency |
| 8 | A→B | DETECTED by access and epoch, no owner-only shortcut |
| 9 | A→B→A | DETECTED by epoch even if owner returns |
| 10 | Timestamp precision mismatch | DETECTED by origin validation/full bytes, never millisecond-only source comparison |
| 11 | Stale transaction snapshot | PREVENTED by new explicitly READ COMMITTED phase after protection; not proof of complete protection |
| 12 | Writer after C* | OPEN: retained protection argument depends on unresolved complete acquisition |
| 13 | FK/index acquisition | OPEN: NOWAIT row locks do not cover every implicit lock |
| 14 | Unique arbitration | OPEN: equality-first specified; index/lease dependency still requires proof |
| 15 | REINDEX | OPEN: qualified bounded conflict behavior required, no universal fence |
| 16 | Lock timeout | CONTROLLED FAILURE only with known cleanup; otherwise UNKNOWN |
| 17 | COMMIT ACK loss | UNKNOWN, even if later rollback responds |
| 18 | Rollback ACK loss | UNKNOWN unless prior definitive terminal already established |
| 19 | Late callback | CONTROLLED FAILURE via revoked capability; native lifetime qualification pending |
| 20 | LIVE_ONLY | DETECTED invalid freshness/access/time prevents branch; never stale fallback |
| 21 | UNKNOWN response | UNKNOWN, no health DTO/retry/success coercion |
| 22 | Old/incompatible issuer | OPEN for production-capable issuer exclusion; uncontrolled privileged SQL is OUTSIDE CONTRACT |

No PREVENTED/DETECTED designation asserts active implementation. The current route still lacks C* and owned terminal integration. No whole-system “closed by design” is awarded while rows 12–15 and issuer scope remain open.
