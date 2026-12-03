# RAHAL Phase 6 Implementation Report

## Implemented

- Added `ManufacturerKnowledgeRetriever` and PostgreSQL lexical/hybrid
  implementation with applicability filtering before ranking, SQL candidate
  ordering aligned to final verification/lexical/version ranking (including
  decoy protection), exact two-sided conflict applicability, and originating
  fact `sourceChunkId` provenance.
- Added `AIProvider` and managed OpenAI adapter with immutable instructions in a
  system message plus a separate serialized JSON data user message, timeout,
  bounded context (including user-reference validation against only the bounded
  payload), opaque evidence reference validation, and no fake citations.
- Reworked motorcycle-scoped AI conversations to resolve ownership and the
  selected motorcycle server-side on every message.
- Added deterministic confidence and knowledge-status classification, conflict
  surfacing, server-validated user-context references, rate/concurrency
  protection, and safe structured errors. General-knowledge status is not
  supported; unsupported claims remain insufficient evidence.
- Added operator-only retrieval preview endpoint.
- Added additive migration `0006_handy_nomad` and schema for compact grounding
  audit receipts with 180-day retention metadata, nullable owner/motorcycle
  retention references, conversation `ON DELETE SET NULL`, audit shape/status
  checks, persisted assistant grounding metadata, ranked/selected
  manufacturer and user refs, deterministic limits/truncation metadata, and an
  assistant-to-audit FK.
- Extended OpenAPI and regenerated clients; added the Zod 3 compatibility
  repair for Orval's emitted Zod 4 helper calls.
- Added Phase 6 architecture documentation.
- Updated the Expo AI screen to use the generated API client and render
  deterministic status, confidence, evidence provenance, conflicts, loading,
  retry, clear, and insufficient-evidence states in English, Arabic RTL, and
  Turkish.

## Verification performed

- `pnpm --filter @workspace/db run db:generate` — passed; the committed
  migration/snapshot pair is current (`No schema changes, nothing to migrate`).
- `pnpm -w run typecheck` — passed across libraries, API server, Expo app,
  mockup sandbox, and scripts.
- OpenAPI code generation completed; the initial generated Zod 3 check exposed
  Orval helper incompatibilities, which were repaired and then passed through
  the library typecheck.
- `pnpm --filter @workspace/api-server run test:integration` — passed: 2 test
  files, 30 tests, including real PostgreSQL Phase 6 retrieval/provenance,
  applicability isolation, relevance/version ranking, source-chunk provenance,
  exact two-sided and wrong-context conflict fixtures, both-side conflict SQL
  filtering with invalid early graph rows, dense/shared conflict graph bundle
  limits, persisted metadata, audit receipts and conversation
  deletion behavior, latest-history selection, provider/retrieval timeout and
  malformed-output seams, oversized/empty/preview input validation,
  user-context reference filtering, cross-owner access, and migration
  constraint assertions. The disposable Phase 2 recovery test was added but
  could not run in this environment because `PHASE2_TEST_ADMIN_DATABASE_URL`
  was not available.
- `pnpm --filter @workspace/api-server run test` — passed: 2 files, 39 tests.
- `pnpm --filter @workspace/rahal run test:gps` — passed: 5 tests.
- `git diff --check` — passed.
- Independent architecture/security review — passed with no critical or high
  correctness or security findings and no Phase 7 leakage.
- Applied only `0006_handy_nomad.sql` to the development database in one
  explicit transaction. The Phase 5 knowledge table counts were unchanged
  before and after; no production database was accessed.
- Restarted the API and Expo workflows once. Both remained running; the API
  rebuilt and listened on port 8080 without application errors.
- Captured the Expo AI route at 402×874. The screen rendered the existing RAHAL
  design, selected-motorcycle context, prompt states, and sign-in gating with no
  browser runtime errors. Screenshot: `screenshots/phase6-ai-mobile.jpg`.

## Not run / unresolved

- Production was not accessed or migrated.
- A live managed-provider call was not made; provider success, malformed output,
  timeout, and failure behavior are covered through deterministic provider
  seams.
- The standalone disposable Phase 2 recovery command could not run because its
  required admin database URL was unavailable. The real PostgreSQL integration
  harness rebuilt and exercised the complete seven-migration chain.
- Audit expiry is represented by `retention_until`; deleting expired receipts
  remains an operator-owned retention operation, not a Phase 6 background
  feature.
