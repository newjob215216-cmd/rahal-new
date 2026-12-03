# Phase 6 Intelligence / Verified RAG Architecture

Phase 6 keeps Phase 5's manufacturer provenance graph as the only source of
manufacturer evidence. `PostgresManufacturerKnowledgeRetriever` is a
provider-agnostic `ManufacturerKnowledgeRetriever` implementation: it applies
all seven applicability dimensions in PostgreSQL before lexical ranking, then
retrieves facts and explanatory chunks with deterministic verification,
version-recency, relevance, and identifier tie-breakers. Candidate SQL ordering
matches the final comparator before each bounded candidate limit, so highly
relevant multi-term rows cannot be displaced by lexical decoys. Lexical and
version rank components are preserved through the fact/chunk merge. Fact
evidence also retains its originating `sourceChunkId`; `chunkId` is reserved
for chunk evidence. A future semantic
index can implement the same interface without changing generation.
Conflict SQL joins and applicability-filters both fact/source/version sides
before its deterministic limit, so invalid early graph rows cannot consume the
cap. Opposing-fact expansion and final evidence/conflict results have
deterministic hard limits. The message route builds one referentially consistent
bundle (primary evidence first, then whole conflict pairs) and uses that bundle
for provider input, selected confidence/status, response, persistence, and
audit refs; conflict pairs are dropped whole when the serialized payload would
exceed the context budget.

The AI route resolves the selected motorcycle from the authenticated owner's
row on every request. Conversation snapshots may carry an explicit
market/language/variant triple; a partial triple is rejected and omitted
dimensions match only `UNKNOWN`. Manufacturer evidence and user maintenance
context are separate fields in the serialized payload. User records carry server-issued opaque
context references and only provider-selected references that belong to the
authenticated motorcycle and bounded context sent to the provider can affect
status. Immutable instructions are sent in the system message; all dynamic
untrusted data is sent separately as a strict serialized JSON user payload with
explicit schema fields. Locale is
not treated as language: unless the stored market/language/variant triple is
complete, all three dimensions remain `UNKNOWN`.

`AIProvider` exposes grounded generation independently of OpenAI. The current
adapter uses the managed `gpt-5.6-terra` integration, has a timeout, returns
only answer text and opaque manufacturer/user-context references, and cannot
create evidence or status values. General knowledge is intentionally
unsupported; without validated manufacturer evidence the result is
`INSUFFICIENT_EVIDENCE`.
The backend validates every returned reference against the retrieval set and
calculates `confidence` and `knowledgeStatus` deterministically. Conflicts are
returned rather than silently resolved; a conflict is included only when both
fact sides pass exact applicability and are in the applicable retrieval pool.
With no applicable evidence, the
endpoint returns an explicit insufficient-evidence response without a
manufacturer citation.

Normal responses expose source title, locator, page/section, applicability,
market, language, dates, verification, and opaque evidence references. Storage
keys, private paths, credentials, prompts, and full private conversation
transcripts are never exposed by the normal response. The operator-only
`POST /api/ai/retrieval-preview` endpoint is limited by
`RAHAL_KNOWLEDGE_OPERATOR_IDS`; it is intended for retrieval diagnostics, not
client use. It has the same per-principal safety limiter and 1–4000 question
validation as grounded generation.

Per-user rate and concurrency limits are in-memory safety controls. A request
always releases its concurrency slot in `finally`, including provider,
retrieval, timeout, and persistence failures. Question, history, evidence, and
context sizes are bounded before generation.

Migration `0006_handy_nomad` adds persisted assistant grounding metadata and
`ai_grounding_audits`. An audit records complete ranked manufacturer refs,
selected manufacturer/user refs, normalized intent, deterministic limits and
truncation metadata, provider/model, correlation ID, result metadata,
confidence/status, and timestamps. The assistant points to its audit through a
nullable FK. It does not store secrets, prompts, or conversation text. Receipts
are intended for 180-day operational retention; an operator retention job can
delete rows whose `retention_until` has elapsed without touching Phase 5
evidence.
