# Read-only preflight — 2026-10-03

Base: 87a6944cdff9bfb529a03a816475f4e319f08b9f; worktree clean before test-only additions.

Verified before scenario execution:
- Q names remain locale, formattingLocale, timezone, displayUnit, displayCurrency.
- sync.ts:135–151 derives bodyHash from requestHash(body).
- syncPrimitives.ts:5–12 independently canonicalizes and hashes JSON body.
- sync.ts:69–101 claims/reads sync_operations by owner_id and operation_id.
- The sole req.query use in sync.ts is pull cursor, not mutate.
- maintenance.ts:59–95 and healthIntelligence.ts applicability handling use
  variant/market/language/severeUseConditions, not Q. Saved configuration is
  authoritative; this is not a claim that arbitrary request context is accepted.
- Query projection assumptions remain satisfied; no 26-combination expansion.

Test environment: a newly initialized local PostgreSQL cluster, loopback port
55439, with a generated phase1_test database. No inherited database target,
workspace setting changes, customer records or object-storage requests.

Only named R1–R4, L1–L5, P1–P6 are selected. Blocked client startup paths must
remain BLOCKED, not be replaced with hand-written locale/bootstrap behavior.