# RAHAL Phase 15 — Advanced AI Experience

## Status

Phase 15 is implemented and validated. Phase 16 work was not started.
**Independent architecture and security review: PASS.** The reviewer found no
remaining Phase 15 release blockers after the final grounding, privacy,
authorization, retry, and direct-coverage fixes.

## Architecture changes

- Extended the existing Phase 6 grounded conversation service instead of
  introducing a second provider path.
- Added server-authoritative AI credit accounts, configurable operation costs,
  idempotent operations, and an append-only usage ledger.
- Added private media request receipts for image, document, sound, and voice
  contracts.
- Added deterministic mid-cycle plan reconciliation, cycle-boundary reserved
  operation refunds, atomic replay response/credit snapshots, upload-claim
  consumption and cleanup scheduling, bounded redacted motorcycle context, and
  English/Arabic/Turkish safety guidance.
- Context-only requests now invoke the provider when the question is
  owner-context relevant even when manufacturer retrieval is empty; opaque
  health selection is explicit, legacy fixture aliases stay server-side, and
  provider question/history payloads are sanitized.
- Added OpenAPI contracts and regenerated the canonical API client/Zod output.

## Credits and renewal

Free accounts receive 30 credits per authoritative 30-day cycle and a
one-time 10-credit welcome grant. Verified Plus entitlements receive 100
credits per cycle. Expired balances are discarded (no carry-over); renewal is
based on server time and the account's cycle rather than calendar months.

Reserve, commit, and refund are performed in PostgreSQL transactions while the
account row is locked. Request IDs are owner-scoped and bound to a request
hash. Duplicate requests return the recorded response, mismatched replay IDs
are rejected, balances cannot become negative, and every mutation has a ledger
receipt. Provider, retrieval, audit, and unsupported-capability failures refund
the reservation.

Default costs are configurable in `ai_credit_costs`: simple text 1,
manufacturer retrieval 2, image/dashboard image 3, document/sound/advanced
analysis 5, and voice transcription 1.

## AI behavior and privacy

Free-form chat remains scoped to the authenticated conversation owner and the
server-resolved motorcycle. Manufacturer retrieval keeps exact applicability
dimensions and citation filtering from Phase 6. Insufficient evidence remains
explicit, and the deterministic maintenance and health systems remain
read-only authorities. Dangerous-condition prompts receive stop-riding and
qualified-assistance guidance.

Media endpoints authorize the motorcycle, owner, locked-garage state, and
private object claim before creating a request. Unsupported image/document/
sound/voice providers return an explicit unavailable state and refund credits;
raw media is not copied into AI records. Voice requires an explicit microphone
permission flag and does not implement background recording.

## APIs

- `GET /api/ai/credits`
- `GET /api/ai/credits/costs`
- `POST /api/ai/conversations`
- `POST /api/ai/conversations/{id}/messages`
- `POST /api/ai/media/image`
- `POST /api/ai/media/document`
- `POST /api/ai/media/sound`
- `POST /api/ai/media/voice`

Existing owner-lock, storage, Passport, Sale, health, maintenance, and
manufacturer knowledge APIs are unchanged except for the Phase 15 contracts.

## Final validation

- API typecheck: **PASS** (`pnpm --filter @workspace/api-server run typecheck`)
- Database package typecheck: **PASS**
- Workspace typecheck: **PASS**
- API production build: **PASS**
- OpenAPI/codegen: **PASS** (canonical generated files updated)
- Migration validation: **PASS** (disposable PostgreSQL migration chain applied twice)
- Focused Phase 15 PostgreSQL tests: **PASS (17/17)**
- Phase 1–13 backend regression: **PASS (120/120)**
- Phase 14 backend regression: **PASS (8/8)**
- Complete Phase 1–15 backend regression: **PASS (145/145)**
- Focused Phase 15 mobile tests: **PASS (10/10)**
- Full mobile regression: **PASS (79/79)**
- Static Expo iOS export: **PASS**
- Static Expo Android export: **PASS**
- Independent architecture/security review: **PASS**
- `git diff --check`: **PASS**
- Live provider validation: **NOT RUN** (deterministic fixtures are required;
  no provider credentials/results are fabricated)

The focused suite now includes named PostgreSQL/API coverage for context-only
provider invocation and sanitization, opaque health selection/read-only
behavior, reserve/commit/refund ledger rows, configurable costs, renewal
boundary reconciliation, concurrent spend invariants, exhausted accounts,
multilingual safety guidance, unsupported manufacturer-claim replacement,
transfer-safe context/mileage privacy, media claim/hash/ownership precedence,
maintenance-receipt authorization, cleanup, expired Plus motorcycle locking,
cross-account multi-source isolation, and voice/document/image authorization.
The latest disposable PostgreSQL run passes all 17 focused tests and the
complete backend regression passes all 145 tests.
Provider context uses current mileage, per-array allowlists/bounds, deterministic
total serialized-size trimming, and a safe `AI_CONTEXT_TOO_LARGE` refusal when
authorized context cannot fit the hard limit.

## Known limitations and prerequisites

The current server provider abstraction does not guarantee multimodal or audio
capability. Those contracts intentionally report unavailable instead of
claiming an observation or diagnosis. A configured provider adapter and
disposable PostgreSQL environment are prerequisites for enabling media analysis
and completing integration validation.

## Completion

**Explicit Phase 15 completion statement:** Phase 15 is **COMPLETE**. The
implementation, migrations, generated contracts, backend and mobile regression
suites, static platform exports, and independent architecture/security review
all pass. Live provider behavior was not claimed or fabricated. Phase 16 was not
started.