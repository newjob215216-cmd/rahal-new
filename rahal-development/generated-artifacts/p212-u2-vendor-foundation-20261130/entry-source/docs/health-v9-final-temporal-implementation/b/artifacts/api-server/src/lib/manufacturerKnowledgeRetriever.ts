import { sql } from "drizzle-orm";

export type ApplicabilityContext = {
  manufacturer: string;
  model: string;
  modelYear: number;
  engineSize: string;
  currentMileage: number;
  variant: string;
  market: string;
  language: string;
  /** Internal ownership scope; never emitted as public provenance. */
  motorcycleId?: string;
};
export type ManufacturerEvidenceApplicability = Omit<ApplicabilityContext, "currentMileage" | "motorcycleId">;

export type KnowledgeQuery = {
  question: string;
  context: ApplicabilityContext;
  maxFacts?: number;
  maxChunks?: number;
};

export type EvidenceKind = "fact" | "chunk";

export type EvidenceItem = {
  evidenceRef: string;
  kind: EvidenceKind;
  sourceId: string;
  sourceVersionId: string;
  factId?: string;
  /** The extracted chunk that originated a fact, when available. */
  sourceChunkId?: string;
  chunkId?: string;
  sourceTitle: string;
  sourceUrl?: string;
  documentUrl?: string;
  locator?: string;
  heading?: string;
  pageNumber?: number;
  publicationDate?: string;
  retrievedAt?: string;
  applicability: ManufacturerEvidenceApplicability;
  verificationState: string;
  /** Evidence layer is kept separate from verification state so owner/community
   * reports can never outrank manufacturer facts. */
  evidenceLayer?: string;
  evidenceLevel?: string;
  factType?: string;
  valueText?: string;
  valueNumeric?: string;
  valueJson?: unknown;
  unit?: string;
  sourceExcerpt?: string;
  text?: string;
  rank: number;
};

export type KnowledgeResult = {
  facts: EvidenceItem[];
  chunks: EvidenceItem[];
  evidence: EvidenceItem[];
  conflicts: Array<{ conflictId: string; factId: string; conflictingFactId: string; conflictType: string; status: string }>;
  normalizedIntent: string;
};

export const MAX_RETRIEVAL_CONFLICTS = 24;
export const MAX_RETRIEVAL_OPPOSING_FACTS = 48;
export const MAX_RETRIEVAL_EVIDENCE = 48;

export interface ManufacturerKnowledgeRetriever {
  retrieve(query: KnowledgeQuery): Promise<KnowledgeResult>;
}

type Queryable = { execute: (statement: unknown) => Promise<{ rows: any[] }> };

const verificationRank: Record<string, number> = {
  OFFICIAL_SOURCE: 5,
  MANUALLY_VERIFIED: 4,
  VERIFIED: 3,
  SYSTEM_EXTRACTED: 2,
  UNVERIFIED: 1,
};

const aliases: Array<[RegExp, string]> = [
  [/\b(engine|motor)\s+oil\b/gi, "oil"],
  [/\bmotor\s+oil\b/gi, "oil"],
  [/\bdrive\s+chain\b/gi, "chain"],
  [/\bspark\s+plug(s)?\b/gi, "spark plug"],
  [/\bbrake\s+fluid\b/gi, "brake fluid"],
  [/\bcoolant\b/gi, "coolant"],
];

export function normalizeRetrievalIntent(question: string): string {
  let normalized = question.trim().replace(/\s+/g, " ");
  for (const [pattern, replacement] of aliases) normalized = normalized.replace(pattern, replacement);
  return normalized.slice(0, 1000);
}

function dimension(value: unknown): string {
  return typeof value === "string" && value.trim() ? value.trim() : "UNKNOWN";
}

function safeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(safeValue);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .filter(([key]) => !/(storage.?key|object.?path|private.?path|secret|credential|password|prompt)/i.test(key))
    .map(([key, child]) => [key, safeValue(child)]));
}

function publicEvidence(row: any, kind: EvidenceKind, rank: number): EvidenceItem {
  const applicability = {
    manufacturer: row.manufacturer,
    model: row.model,
    modelYear: Number(row.model_year),
    engineSize: dimension(row.engine_size),
    variant: dimension(row.variant),
    market: dimension(row.market),
    language: dimension(row.language),
  };
  const evidenceRef = `${kind}:${kind === "fact" ? row.fact_id : row.chunk_id}`;
  return {
    evidenceRef,
    kind,
    sourceId: row.source_id,
    sourceVersionId: row.source_version_id,
    ...(kind === "fact" ? { factId: row.fact_id } : { chunkId: row.chunk_id }),
    ...(kind === "fact" && row.source_chunk_id ? { sourceChunkId: row.source_chunk_id } : {}),
    sourceTitle: row.title,
    ...(row.url ? { sourceUrl: row.url } : {}),
    ...(row.document_url ? { documentUrl: row.document_url } : {}),
    ...(row.url || row.document_url || row.heading ? { locator: row.url ?? row.document_url ?? row.heading } : {}),
    ...(row.heading ? { heading: row.heading } : {}),
    ...(row.page_number == null ? {} : { pageNumber: Number(row.page_number) }),
    ...(row.publication_date ? { publicationDate: new Date(row.publication_date).toISOString() } : {}),
    ...(row.retrieved_at ? { retrievedAt: new Date(row.retrieved_at).toISOString() } : {}),
    applicability,
    verificationState: row.verification_state,
    ...(row.evidence_layer ? { evidenceLayer: row.evidence_layer } : {}),
    ...(row.evidence_level ? { evidenceLevel: row.evidence_level } : {}),
    ...(row.fact_type ? { factType: row.fact_type } : {}),
    ...(row.value_text ? { valueText: row.value_text } : {}),
    ...(row.value_numeric == null ? {} : { valueNumeric: String(row.value_numeric) }),
    ...(row.value_json == null ? {} : { valueJson: safeValue(row.value_json) }),
    ...(row.unit ? { unit: row.unit } : {}),
    ...(row.source_excerpt ? { sourceExcerpt: row.source_excerpt } : {}),
    ...(row.text ? { text: row.text } : {}),
    rank,
  };
}

/**
 * PostgreSQL lexical retrieval. Applicability is entirely in the WHERE clause,
 * before the lexical score is computed, so an otherwise relevant wrong-year or
 * wrong-market row can never enter the evidence pool.
 */
export class PostgresManufacturerKnowledgeRetriever implements ManufacturerKnowledgeRetriever {
  constructor(private readonly database: Queryable) {}

  async retrieve(query: KnowledgeQuery): Promise<KnowledgeResult> {
    const intent = normalizeRetrievalIntent(query.question);
    const pattern = `%${intent.toLocaleLowerCase()}%`;
    const stopWords = new Set(["what", "which", "does", "this", "that", "with", "from", "have", "where", "when", "your", "tell", "about"]);
    const terms = intent.toLocaleLowerCase().split(/[^a-z0-9]+/).filter((term) => term.length > 2 && !stopWords.has(term));
    const c = query.context;
    const factLimit = Math.max(1, Math.min(query.maxFacts ?? 12, 24));
    const chunkLimit = Math.max(1, Math.min(query.maxChunks ?? 12, 24));
    const applicability = sql`
      v.manufacturer = ${c.manufacturer}
      AND v.model = ${c.model}
      AND v.model_year = ${c.modelYear}
      AND coalesce(v.engine_size, 'UNKNOWN') = ${dimension(c.engineSize)}
      AND coalesce(v.variant, 'UNKNOWN') = ${dimension(c.variant)}
      AND coalesce(v.market, 'UNKNOWN') = ${dimension(c.market)}
      AND coalesce(v.language, 'UNKNOWN') = ${dimension(c.language)}
      AND s.motorcycle_id IS NULL
      AND s.status = 'ACTIVE'
      AND v.status = 'ACTIVE'
    `;
    const factText = sql`lower(concat_ws(' ', s.title, f.fact_type, f.value_text, f.source_excerpt))`;
    const chunkText = sql`lower(concat_ws(' ', s.title, c.heading, c.text))`;
    const lexical = sql.join([pattern, ...terms].map((term) => sql`${factText} LIKE ${`%${term}%`}`), sql` OR `);
    const chunkLexical = sql.join([pattern, ...terms].map((term) => sql`${chunkText} LIKE ${`%${term}%`}`), sql` OR `);
    const factTermScore = terms.length ? sql.join(terms.map((term) => sql`CASE WHEN ${factText} LIKE ${`%${term}%`} THEN 1 ELSE 0 END`), sql` + `) : sql`0`;
    const chunkTermScore = terms.length ? sql.join(terms.map((term) => sql`CASE WHEN ${chunkText} LIKE ${`%${term}%`} THEN 1 ELSE 0 END`), sql` + `) : sql`0`;
    const factScore = sql`(
      CASE WHEN ${factText} LIKE ${pattern} THEN 1000 ELSE 0 END
      + ${factTermScore}
    )`;
    const chunkScore = sql`(
      CASE WHEN ${chunkText} LIKE ${pattern} THEN 1000 ELSE 0 END
      + ${chunkTermScore}
    )`;
    const factsResult = await this.database.execute(sql`
      SELECT f.id AS fact_id, f.source_id, f.source_version_id, f.fact_type,
             f.value_text, f.value_numeric, f.value_json, f.unit, f.source_excerpt, f.source_chunk_id,
             f.verification_state, f.evidence_layer, f.evidence_level, f.created_at,
             v.title, v.url, v.document_url, v.manufacturer, v.model, v.model_year,
             v.engine_size, v.variant, v.market, v.language, v.publication_date,
             s.retrieved_at, v.version_number, v.effective_at, v.publication_date AS version_publication_date,
             ${factScore} AS lexical_score
      FROM manufacturer_facts f
      JOIN motorcycle_sources s ON s.id = f.source_id
      JOIN manufacturer_source_versions v ON v.id = f.source_version_id
      WHERE ${applicability}
        AND f.applicability->>'manufacturer' = ${c.manufacturer}
        AND f.applicability->>'model' = ${c.model}
        AND f.applicability->>'modelYear' = ${String(c.modelYear)}
        AND f.applicability->>'engineSize' = ${dimension(c.engineSize)}
        AND f.applicability->>'variant' = ${dimension(c.variant)}
        AND f.applicability->>'market' = ${dimension(c.market)}
        AND f.applicability->>'language' = ${dimension(c.language)}
        AND (${lexical})
      ORDER BY
        CASE f.verification_state
          WHEN 'OFFICIAL_SOURCE' THEN 5 WHEN 'MANUALLY_VERIFIED' THEN 4
          WHEN 'VERIFIED' THEN 3 WHEN 'SYSTEM_EXTRACTED' THEN 2 ELSE 1 END DESC,
        CASE f.evidence_level
          WHEN 'MANUFACTURER_PRIMARY' THEN 7 WHEN 'MANUFACTURER_SECONDARY' THEN 6
          WHEN 'DOCUMENTARY' THEN 5 WHEN 'WORKSHOP_VERIFIED' THEN 4
          WHEN 'DERIVED' THEN 2 WHEN 'GENERAL' THEN 1 ELSE 0 END DESC,
        lexical_score DESC,
        v.version_number DESC, date_trunc('day', coalesce(v.effective_at, v.publication_date, s.publication_date, s.retrieved_at)) DESC NULLS LAST,
        f.id ASC
      LIMIT ${factLimit}
    `);
    const chunkResult = await this.database.execute(sql`
      SELECT c.id AS chunk_id, v.id AS source_version_id, s.id AS source_id, c.text,
             c.heading, c.page_number, c.verification_state,
              v.title, v.url, v.document_url, v.manufacturer, v.model, v.model_year,
              v.engine_size, v.variant, v.market, v.language, v.publication_date,
             s.retrieved_at, v.version_number, v.effective_at, v.publication_date AS version_publication_date,
             ${chunkScore} AS lexical_score
      FROM manufacturer_extracted_chunks c
      JOIN manufacturer_source_versions v ON v.id = c.source_version_id
      JOIN motorcycle_sources s ON s.id = v.source_id
      WHERE ${applicability}
        AND (${chunkLexical})
      ORDER BY
        CASE v.verification_state
          WHEN 'OFFICIAL_SOURCE' THEN 5 WHEN 'MANUALLY_VERIFIED' THEN 4
          WHEN 'VERIFIED' THEN 3 WHEN 'SYSTEM_EXTRACTED' THEN 2 ELSE 1 END DESC,
        lexical_score DESC,
        v.version_number DESC, date_trunc('day', coalesce(v.effective_at, v.publication_date, s.publication_date, s.retrieved_at)) DESC NULLS LAST,
        c.chunk_index ASC, c.id ASC
      LIMIT ${chunkLimit}
    `);

    const rankRow = (row: any, kind: EvidenceKind) => {
      const verification = verificationRank[row.verification_state] ?? 1;
      const evidence = row.evidence_level === "MANUFACTURER_PRIMARY" ? 7 :
        row.evidence_level === "MANUFACTURER_SECONDARY" ? 6 :
        row.evidence_level === "DOCUMENTARY" ? 5 :
        row.evidence_level === "WORKSHOP_VERIFIED" ? 4 :
        row.evidence_level === "DERIVED" ? 2 : 1;
      const relevance = Number(row.lexical_score ?? 0);
      const version = Number(row.version_number ?? 0);
      const date = Date.parse(row.effective_at ?? row.version_publication_date ?? row.publication_date ?? row.retrieved_at ?? "") || 0;
      // Relevance is preserved across the fact/chunk merge; version recency is
      // a deterministic lower-order tie-breaker, never a replacement score.
      return verification * 1_000_000_000_000_000 + evidence * 1_000_000_000_000 + relevance * 1_000_000_000 + version * 1_000_000 + Math.floor(date / 86_400_000) + (kind === "fact" ? 100 : 0);
    };
    const facts = factsResult.rows.map((row) => publicEvidence(row, "fact", rankRow(row, "fact")));
    const chunks = chunkResult.rows.map((row) => publicEvidence(row, "chunk", rankRow(row, "chunk")));
    const selectedFacts = facts.map((fact) => fact.factId).filter((id): id is string => Boolean(id));
    const factIdList = sql.join(selectedFacts.map((id) => sql`${id}`), sql`, `);
    const conflictSideApplicability = (factAlias: string, sourceAlias: string, versionAlias: string) => sql`
      ${sql.raw(`${sourceAlias}.manufacturer`)} = ${c.manufacturer}
      AND ${sql.raw(`${sourceAlias}.model`)} = ${c.model}
      AND ${sql.raw(`${sourceAlias}.model_year`)} = ${c.modelYear}
      AND coalesce(${sql.raw(`${sourceAlias}.engine_size`)}, 'UNKNOWN') = ${dimension(c.engineSize)}
      AND coalesce(${sql.raw(`${sourceAlias}.variant`)}, 'UNKNOWN') = ${dimension(c.variant)}
      AND coalesce(${sql.raw(`${sourceAlias}.market`)}, 'UNKNOWN') = ${dimension(c.market)}
      AND coalesce(${sql.raw(`${sourceAlias}.language`)}, 'UNKNOWN') = ${dimension(c.language)}
      AND (${sql.raw(`${sourceAlias}.motorcycle_id`)} IS NULL OR ${sql.raw(`${sourceAlias}.motorcycle_id`)} = ${c.motorcycleId ?? ""})
      AND ${sql.raw(`${sourceAlias}.status`)} = 'ACTIVE'
      AND ${sql.raw(`${versionAlias}.status`)} = 'ACTIVE'
      AND ${sql.raw(`${factAlias}.applicability`)}->>'manufacturer' = ${c.manufacturer}
      AND ${sql.raw(`${factAlias}.applicability`)}->>'model' = ${c.model}
      AND ${sql.raw(`${factAlias}.applicability`)}->>'modelYear' = ${String(c.modelYear)}
      AND ${sql.raw(`${factAlias}.applicability`)}->>'engineSize' = ${dimension(c.engineSize)}
      AND ${sql.raw(`${factAlias}.applicability`)}->>'variant' = ${dimension(c.variant)}
      AND ${sql.raw(`${factAlias}.applicability`)}->>'market' = ${dimension(c.market)}
      AND ${sql.raw(`${factAlias}.applicability`)}->>'language' = ${dimension(c.language)}
    `;
    const conflictsResult = selectedFacts.length === 0 ? { rows: [] } : await this.database.execute(sql`
      SELECT fc.id AS conflict_id, fc.fact_id, fc.conflicting_fact_id, fc.conflict_type, fc.status
      FROM manufacturer_fact_conflicts fc
      JOIN manufacturer_facts f1 ON f1.id = fc.fact_id
      JOIN manufacturer_source_versions v1 ON v1.id = f1.source_version_id
      JOIN motorcycle_sources s1 ON s1.id = f1.source_id
      JOIN manufacturer_facts f2 ON f2.id = fc.conflicting_fact_id
      JOIN manufacturer_source_versions v2 ON v2.id = f2.source_version_id
      JOIN motorcycle_sources s2 ON s2.id = f2.source_id
      WHERE fc.status IN ('OPEN', 'ACKNOWLEDGED')
        AND (fc.fact_id IN (${factIdList}) OR fc.conflicting_fact_id IN (${factIdList}))
        AND ${conflictSideApplicability("f1", "s1", "v1")}
        AND ${conflictSideApplicability("f2", "s2", "v2")}
      ORDER BY fc.id ASC
      LIMIT ${MAX_RETRIEVAL_CONFLICTS}
    `);
    const conflictRows = conflictsResult.rows.map((row) => ({
      conflictId: row.conflict_id,
      factId: row.fact_id,
      conflictingFactId: row.conflicting_fact_id,
      conflictType: row.conflict_type,
      status: row.status,
    }));
    const conflictFactIds = [...new Set(conflictRows.flatMap((row) => [row.factId, row.conflictingFactId]))]
      .filter((id) => !selectedFacts.includes(id));
    if (conflictFactIds.length) {
      const conflictIdList = sql.join(conflictFactIds.map((id) => sql`${id}`), sql`, `);
      const opposing = await this.database.execute(sql`
        SELECT f.id AS fact_id, f.source_id, f.source_version_id, f.fact_type,
               f.value_text, f.value_numeric, f.value_json, f.unit, f.source_excerpt, f.source_chunk_id,
               f.verification_state, f.evidence_layer, f.evidence_level, f.created_at,
               s.title, s.url, s.document_url, s.manufacturer, s.model, s.model_year,
               s.engine_size, s.variant, s.market, s.language, s.publication_date,
               s.retrieved_at, v.version_number, v.effective_at, v.publication_date AS version_publication_date
        FROM manufacturer_facts f
        JOIN motorcycle_sources s ON s.id = f.source_id
        JOIN manufacturer_source_versions v ON v.id = f.source_version_id
        WHERE f.id IN (${conflictIdList})
          AND ${applicability}
          AND f.applicability->>'manufacturer' = ${c.manufacturer}
          AND f.applicability->>'model' = ${c.model}
          AND f.applicability->>'modelYear' = ${String(c.modelYear)}
          AND f.applicability->>'engineSize' = ${dimension(c.engineSize)}
          AND f.applicability->>'variant' = ${dimension(c.variant)}
          AND f.applicability->>'market' = ${dimension(c.market)}
          AND f.applicability->>'language' = ${dimension(c.language)}
          ORDER BY f.id ASC
          LIMIT ${MAX_RETRIEVAL_OPPOSING_FACTS}
      `);
      facts.push(...opposing.rows.map((row) => publicEvidence(row, "fact", rankRow(row, "fact"))));
    }
    const applicableFactIds = new Set(facts.map((fact) => fact.factId).filter((id): id is string => Boolean(id)));
    const conflicts = conflictRows.filter((row) => applicableFactIds.has(row.factId) && applicableFactIds.has(row.conflictingFactId));
    const rankedEvidence = [...facts, ...chunks]
      .sort((a, b) => b.rank - a.rank || a.evidenceRef.localeCompare(b.evidenceRef))
      .slice(0, MAX_RETRIEVAL_EVIDENCE)
      .map((item, index) => ({ ...item, rank: index + 1 }));
    const retainedFactIds = new Set(rankedEvidence.map((item) => item.factId).filter((id): id is string => Boolean(id)));
    const boundedConflicts = conflicts.slice(0, MAX_RETRIEVAL_CONFLICTS)
      .filter((conflict) => retainedFactIds.has(conflict.factId) && retainedFactIds.has(conflict.conflictingFactId));
    const retainedConflictIds = new Set(boundedConflicts.flatMap((conflict) => [conflict.factId, conflict.conflictingFactId]));
    const evidence = rankedEvidence;
    return {
      facts: facts.filter((item) => !item.factId || retainedFactIds.has(item.factId) || retainedConflictIds.has(item.factId)),
      chunks: chunks.filter((item) => !item.chunkId || evidence.some((entry) => entry.chunkId === item.chunkId)),
      evidence,
      conflicts: boundedConflicts,
      normalizedIntent: intent,
    };
  }
}
