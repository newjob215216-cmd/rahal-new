/** Review tooling only. Imports existing design data; never installs or executes SQL.
 * No approval ledger is created here. The existing reviewed-specification gate
 * remains authoritative and unresolved. Source equality is not Owner approval. */
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, relative, dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import {
  GUARD_DRAFTS, RECONCILED_GUARD_DRAFTS, HISTORICAL_PERMIT_GUARD_DISPOSITIONS,
  compareGuardDefinitions, compareV2ReviewedGuardSpecification, type GuardDefinition,
} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts';
import { V2_DESIGN_GUARD_SPECIFICATION } from '../../artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts';
import { G1_G10_RESPONSIBILITIES, HISTORICAL_GUARD_BODY_EVIDENCE } from '../../artifacts/rahal/lib/rawEvidence/persistence/guardResponsibilities.node.ts';
import { OPERATIONAL_PROPOSAL_RECONCILIATION } from '../../artifacts/rahal/lib/rawEvidence/persistence/operationalGuards.node.ts';
import { V2_TABLE_SQL, V2_INDEXES, V2_AUTOINDEXES, V2_FOREIGN_KEYS } from '../../artifacts/rahal/lib/rawEvidence/persistence/sqlite.node.ts';

const prefix = 'artifacts/rahal/lib/rawEvidence/persistence/';
const tool = 'scripts/p212/guard-owner-review.ts';
const cli = 'scripts/p212/export-guard-owner-review.ts';
const proposalTest = prefix + 'operationalGuards.node.test.ts';
const ts: typeof import('typescript') = createRequire(import.meta.url)('typescript');
const tooling = { node: process.version, nodeExecutableSHA256: createHash('sha256').update(readFileSync(process.execPath)).digest('hex'),
  typescript: ts.version, typescriptSHA256: createHash('sha256').update(readFileSync(createRequire(import.meta.url).resolve('typescript'))).digest('hex') };
const lexical = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
export const REVIEW_STATUSES = [
  'APPROVED_RETAIN', 'APPROVED_REPLACE', 'APPROVED_DROP', 'CANDIDATE_REQUIRES_OWNER_REVIEW',
  'MISSING_SOURCE', 'MISSING_APPROVAL', 'CONFLICTING_EVIDENCE', 'UNKNOWN',
] as const;
type Disposition = 'retain' | 'replace' | 'drop';
type Approval = { reference: string; disposition: Disposition; definitionHash: string };
export type GuardReviewRecord = {
  key: string; family: string; definition: GuardDefinition; events: string[];
  requirements: readonly string[]; definitionHash: string;
  source: { path: string; symbol: string; sha256: string };
  historicalDisposition: unknown; proposedDisposition: Disposition;
  dispositionEvidence: { path: string; symbol: string; sha256: string };
  currentOwnerEvidence: Approval[]; missingEvidence: string[];
  sourceConflictIds: string[];
  acceptanceStatus: typeof REVIEW_STATUSES[number];
  installed: false; operationallyAccepted: false;
  consequences: Record<Disposition, string>; requiredApprovalRecord: string;
};
export const hashReviewBytes = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');

/** Ordinary data only, like the existing comparators. Reject accessors without
 * invoking them. Hostile Proxy traps are outside this ABI. Bound recursion. */
export function canonicalReview(value: unknown): string {
  let budget = 100000;
  const active = new Set<object>();
  function visit(v: unknown, depth: number): unknown {
    if (--budget < 0 || depth > 40) throw Error('REVIEW_DATA_BOUND');
    if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
    if (typeof v === 'number' && Number.isSafeInteger(v)) return v;
    if (!v || typeof v !== 'object' || active.has(v)) throw Error('REVIEW_DATA_SHAPE');
    const array = Array.isArray(v);
    if (!(array ? Object.getPrototypeOf(v) === Array.prototype :
      [Object.prototype, null].includes(Object.getPrototypeOf(v)))) throw Error('REVIEW_DATA_PROTOTYPE');
    const keys = Reflect.ownKeys(v);
    if (keys.some(k => typeof k !== 'string')) throw Error('REVIEW_DATA_SYMBOL');
    active.add(v);
    let result: unknown;
    if (array) {
      if (keys.length !== v.length + 1) throw Error('REVIEW_ARRAY_SHAPE');
      result = Array.from({ length: v.length }, (_, i) => {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !('value' in d) || !d.enumerable) throw Error('REVIEW_ARRAY_DESCRIPTOR');
        return visit(d.value, depth + 1);
      });
    } else {
      const out: Record<string, unknown> = Object.create(null);
      for (const key of (keys as string[]).sort()) {
        const d = Object.getOwnPropertyDescriptor(v, key)!;
        if (!('value' in d) || !d.enumerable) throw Error('REVIEW_DATA_DESCRIPTOR');
        out[key] = visit(d.value, depth + 1);
      }
      result = out;
    }
    active.delete(v);
    return result;
  }
  return JSON.stringify(visit(value, 0));
}
function git(root: string, ...args: string[]) {
  return execFileSync('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false',
    '-c', 'core.untrackedCache=false', '-c', 'diff.autoRefreshIndex=false', ...args],
  { cwd: root, encoding: 'utf8' }).trim();
}
/** Record the static relative-import closure, not a guessed list of SQL inputs. */
function sourceBindings(root: string) {
  const sources: Record<string, string> = {};
  const edges: { from: string; to: string }[] = [], external = new Set<string>();
  const pending = [tool, cli, proposalTest, 'docs/p212-mutation-guard-design.md'];
  while (pending.length) {
    const path = pending.pop()!;
    if (Object.hasOwn(sources, path)) continue;
    if (path.startsWith('../') || path.startsWith('/')) throw Error('REVIEW_SOURCE_ESCAPE');
    const text = readFileSync(join(root, path), 'utf8');
    sources[path] = hashReviewBytes(text);
    if (!path.endsWith('.ts')) continue;
    const parsed = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    for (const s of parsed.statements) {
      const spec = ts.isImportDeclaration(s) || ts.isExportDeclaration(s) ? s.moduleSpecifier : undefined;
      if (!spec || !ts.isStringLiteral(spec)) continue;
      if (spec.text.startsWith('.')) {
        const target = relative(root, resolve(root, dirname(path), spec.text)).replaceAll('\\', '/');
        edges.push({ from: path, to: target }); pending.push(target);
      } else external.add(spec.text);
    }
  }
  return { sources: Object.fromEntries(Object.entries(sources).sort(([a], [b]) => lexical(a, b))),
    edges: edges.sort((a, b) => lexical(`${a.from}:${a.to}`, `${b.from}:${b.to}`)),
    externalImports: [...external].sort() };
}
const consequences = {
  retain: 'Requires explicit approval of these exact bytes and invariant coverage; does not authorize installation or successful writes.',
  replace: 'Requires a source-linked exact replacement, preserved original, coverage/authority review and explicit approval before any later activation.',
  drop: 'Requires explicit removal approval and documented alternative coverage or accepted gap; never silently removes a production guard.',
};
export function generateGuardOwnerReview(root = process.cwd()) {
  root = resolve(root);
  const graph = sourceBindings(root);
  const source = (path: string, symbol: string) => {
    const sha256 = graph.sources[path];
    if (!sha256) throw Error(`REVIEW_UNBOUND_SOURCE:${path}`);
    return { path, symbol, sha256 };
  };
  const records: GuardReviewRecord[] = [];
  function add(family: string, definition: GuardDefinition, path: string, symbol: string,
    requirements: readonly string[], proposedDisposition: string, historicalDisposition: unknown,
    evidencePath = path, evidenceSymbol = symbol) {
    if (proposedDisposition !== 'retain' && proposedDisposition !== 'replace' && proposedDisposition !== 'drop')
      throw Error('REVIEW_SOURCE_DISPOSITION');
    records.push({
      key: `${family}:${definition.name}`, family, definition, events: [definition.event],
      requirements, definitionHash: definition.sha256, source: source(path, symbol),
      proposedDisposition, historicalDisposition,
      dispositionEvidence: source(evidencePath, evidenceSymbol), currentOwnerEvidence: [],
      acceptanceStatus: 'MISSING_APPROVAL', installed: false, operationallyAccepted: false, sourceConflictIds: [],
      missingEvidence: [
        'No independently verified current Owner record approves this exact candidate definition and disposition.',
        'Provide an existing applicable approval record if already approved; otherwise Owner must decide retain/replace/drop for this exact identity.',
        ...G1_G10_RESPONSIBILITIES.filter(g => requirements.includes(g.id)).map(g => `${g.id}: ${g.missing}`),
      ], consequences,
      requiredApprovalRecord: `${family}:${definition.name}; exact definition SHA-256 ${definition.sha256}; bound source identity; retain/replace/drop; rationale, coverage and supersession/conflict resolution. No operational acceptance implied.`,
    });
  }
  for (const g of GUARD_DRAFTS) {
    const r = RECONCILED_GUARD_DRAFTS.find(r => r.draft.name === g.name)!;
    add('SQL_DRAFT', g, prefix + 'guardCatalog.node.ts', 'GUARD_DRAFTS', [g.requirement],
      r.decision, { decision: r.decision, reason: r.reason, acceptedForOperationalUse: false },
      prefix + 'guardCatalog.node.ts', 'RECONCILED_GUARD_DRAFTS');
  }
  const adapted = (g: { name: string; table: string; event: 'INSERT' | 'UPDATE' | 'DELETE';
    timing: 'BEFORE' | 'AFTER'; when: null; body: string; sql: string; sha256: string;
    invariants: readonly string[]; sources: readonly string[]; disposition: string }, family: string): GuardDefinition => ({
      name: g.name, table: g.table, timing: g.timing, event: g.event, when: g.when,
      body: g.body, sql: g.sql, sha256: g.sha256, requirement: g.invariants[0] as GuardDefinition['requirement'],
      invariant: G1_G10_RESPONSIBILITIES.filter(r => g.invariants.includes(r.id)).map(r => `${r.id}: ${r.invariant}`).join(' '),
      source: g.sources.join('; '), disposition: g.disposition as 'retain' | 'replace',
      mutationSurface: `${g.table} ${g.event}`, sqlReason: family,
      cooperation: 'Source proposal only; existing Owner/Guardian and reviewed-specification refusal gates remain controlling.',
    });
  for (const g of V2_DESIGN_GUARD_SPECIFICATION.definitions) add('FALLBACK_DENIAL',
    adapted(g, 'Existing fail-closed-only design'), prefix + 'guardSpecification.node.ts',
    'V2_DESIGN_GUARD_SPECIFICATION.definitions', g.invariants, g.disposition,
    { decision: g.disposition, purpose: g.purpose, operationalTransition: false });
  for (const g of OPERATIONAL_PROPOSAL_RECONCILIATION) add('OPERATIONAL_PROPOSAL',
    adapted(g, g.coverage), prefix + 'operationalGuards.node.ts',
    'OPERATIONAL_PROPOSAL_RECONCILIATION', g.invariants, g.disposition as Disposition,
    { decision: g.disposition, reason: g.reason, acceptedFinalDefinition: g.acceptedFinalDefinition,
      olderPermitDisposition: HISTORICAL_PERMIT_GUARD_DISPOSITIONS.filter(h => h.name === g.name) });
  // Read the existing maintained name oracle, without executing it or treating
  // it as Owner authority. Surface disagreement; never silently repair either.
  const testText = readFileSync(join(root, proposalTest), 'utf8');
  const testAst = ts.createSourceFile(proposalTest, testText, ts.ScriptTarget.Latest, true);
  let nameOracle: string[] | undefined;
  for (const statement of testAst.statements) if (ts.isVariableStatement(statement))
    for (const d of statement.declarationList.declarations)
      if (ts.isIdentifier(d.name) && d.name.text === 'expectedNames' && d.initializer) {
        let initializer = d.initializer;
        while (ts.isAsExpression(initializer)) initializer = initializer.expression;
        if (!ts.isArrayLiteralExpression(initializer) ||
          initializer.elements.some(e => !ts.isStringLiteral(e))) throw Error('REVIEW_NAME_ORACLE_SHAPE');
        nameOracle = initializer.elements.map(e => (e as import('typescript').StringLiteral).text);
      }
  if (!nameOracle) throw Error('REVIEW_NAME_ORACLE_MISSING');
  const sourceConflicts: { id: string; expectedName: string | null; sourceName: string | null;
    expectedEvidence: ReturnType<typeof source>; implementationEvidence: ReturnType<typeof source>;
    requiredResolution: string }[] = [];
  for (let i = 0; i < Math.max(nameOracle.length, OPERATIONAL_PROPOSAL_RECONCILIATION.length); i++) {
    const actual = OPERATIONAL_PROPOSAL_RECONCILIATION[i]?.name ?? null;
    const expected = nameOracle[i] ?? null;
    if (actual === expected) continue;
    const conflict = { id: `PROPOSAL_NAME_ORACLE:${i}`, expectedName: expected, sourceName: actual,
      expectedEvidence: source(proposalTest, `expectedNames[${i}]`),
      implementationEvidence: source(prefix + 'operationalGuards.node.ts', `OPERATIONAL_PROPOSAL_RECONCILIATION[${i}]`),
      requiredResolution: 'Provide governing exact-name evidence or an explicit Owner disposition resolving the maintained oracle versus proposal-source name. Do not install either candidate or silently edit either side.' };
    sourceConflicts.push(conflict);
    const record = records.find(r => r.key === `OPERATIONAL_PROPOSAL:${actual}`);
    if (record) {
      record.acceptanceStatus = 'CONFLICTING_EVIDENCE';
      record.sourceConflictIds.push(conflict.id);
      record.missingEvidence.push(`Source naming conflict: ${actual} versus maintained oracle ${expected}. ${conflict.requiredResolution}`);
    }
  }
  records.sort((a, b) => lexical(a.key, b.key));
  // Historical raw Markdown is preserved verbatim; do not present backtick
  // editions as newly normalized executable SQL or collapse same-name editions.
  const history = HISTORICAL_GUARD_BODY_EVIDENCE;
  const fixture = join(root, history.source);
  const fixtureBytes = existsSync(fixture) ? readFileSync(fixture) : null;
  const historicalEditions = history.editions.map(e => {
    const raw = fixtureBytes ? fixtureBytes.toString('utf8').split('\n').slice(e.first - 1, e.last).join('\n') + '\n' : null;
    const verified = raw !== null && hashReviewBytes(raw) === e.sha256 &&
      Buffer.byteLength(raw) === e.bytes && hashReviewBytes(fixtureBytes!) === history.sourceSha256;
    return { ...e, rawDefinition: raw, encoding: history.encoding,
      source: { path: history.source, symbol: e.id, sha256: fixtureBytes ? hashReviewBytes(fixtureBytes) : null },
      definitionHash: e.sha256, acceptanceStatus: verified ? 'MISSING_APPROVAL' : 'MISSING_SOURCE',
      currentOwnerEvidence: [], sourceVerified: verified,
      authority: 'Historical source DROP disposition retained, not independently authenticated current Owner approval.' };
  });
  const sources = { ...graph.sources };
  if (fixtureBytes) sources[history.source] = hashReviewBytes(fixtureBytes);
  const identity = { head: git(root, 'rev-parse', 'HEAD'), tree: git(root, 'rev-parse', 'HEAD^{tree}'),
    relevantWorkingSourceSHA256: hashReviewBytes(canonicalReview(sources)) };
  return {
    format: 'RAHAL_GUARD_OWNER_REVIEW_V1', identity, sourceHashes: sources, graph,
    generator: { path: tool, sha256: graph.sources[tool], cliPath: cli, cliSHA256: graph.sources[cli],
      ...tooling },
    specification: { id: V2_DESIGN_GUARD_SPECIFICATION.id, status: 'UNRESOLVED',
      reviewedComparator: compareV2ReviewedGuardSpecification(null) },
    physicalContext: { tables: Object.keys(V2_TABLE_SQL), explicitIndexes: V2_INDEXES.map(i => i.name),
      autoindexes: V2_AUTOINDEXES.map(i => i.name), foreignKeys: V2_FOREIGN_KEYS,
      counts: { tables: Object.keys(V2_TABLE_SQL).length, explicitIndexes: V2_INDEXES.length,
        autoindexes: V2_AUTOINDEXES.length, foreignKeys: V2_FOREIGN_KEYS.length,
        deferredRelationships: V2_FOREIGN_KEYS.filter(f => f.timing === 'DEFERRABLE INITIALLY DEFERRED').length },
      installedU2Triggers: [], meaning: 'Source inventory, not observed live physical catalog or approved final trigger set.' },
    records, historicalEditions, sourceConflicts, ownerDecisions: G1_G10_RESPONSIBILITIES,
    operationallyAccepted: false, operationalApprovalReady: false, u2: 'OPEN', u3: 'INACTIVE', u4: 'INACTIVE',
  } as const;
}
export type GuardOwnerPacket = ReturnType<typeof generateGuardOwnerReview>;
export function validateGuardOwnerReview(observed: unknown, root = process.cwd()) {
  const issues: string[] = [], defects: string[] = [];
  let data: GuardOwnerPacket;
  try { data = JSON.parse(canonicalReview(observed)); }
  catch { return { integrityValid: false, status: 'INVALID', issues: ['MALFORMED_PACKET'],
    operationalApprovalReady: false, operationallyAccepted: false }; }
  const expected = generateGuardOwnerReview(root);
  if (!data || !Array.isArray(data.records)) return { integrityValid: false, status: 'INVALID',
    issues: ['MISSING_GUARD_INVENTORY'], operationalApprovalReady: false, operationallyAccepted: false };
  if (canonicalReview(data.identity ?? null) !== canonicalReview(expected.identity)) defects.push('STALE_SOURCE_IDENTITY');
  if (canonicalReview(data.sourceHashes ?? null) !== canonicalReview(expected.sourceHashes)) defects.push('SOURCE_HASH_MISMATCH');
  const seen = new Set<string>(), names = new Set<string>();
  for (const r of data.records) {
    if (!r || typeof r.key !== 'string' || !r.definition) { defects.push('MALFORMED_GUARD'); continue; }
    const nameKey = `${r.family}:${r.definition.name}`.toLowerCase();
    if (seen.has(r.key) || names.has(nameKey)) defects.push(`DUPLICATE_OR_AMBIGUOUS_GUARD:${r.key}`);
    seen.add(r.key); names.add(nameKey);
    const original = expected.records.find(e => e.key === r.key);
    if (!original) { defects.push(`EXTRA_GUARD:${r.key}`); continue; }
    const comparison = compareGuardDefinitions([original.definition], [r.definition]);
    if (comparison.status !== 'EXACT') defects.push(`GUARD_DEFINITION:${r.key}`, ...comparison.differences);
    if (!Array.isArray(r.events) || canonicalReview(r.events) !== canonicalReview(original.events)) defects.push(`EVENT_SET:${r.key}`);
    if (r.definitionHash !== original.definitionHash) defects.push(`DEFINITION_HASH:${r.key}`);
    if (canonicalReview(r.source ?? null) !== canonicalReview(original.source)) defects.push(`SOURCE_HASH:${r.key}`);
    if (!['retain', 'replace', 'drop'].includes(r.proposedDisposition)) defects.push(`MISSING_DISPOSITION:${r.key}`);
    if (canonicalReview(r.dispositionEvidence ?? null) !== canonicalReview(original.dispositionEvidence)) defects.push(`DISPOSITION_WITHOUT_EVIDENCE:${r.key}`);
    if (r.proposedDisposition !== original.proposedDisposition) defects.push(`DISPOSITION_MISMATCH:${r.key}`);
    const approvals = r.currentOwnerEvidence;
    if (!Array.isArray(approvals) || !approvals.length) issues.push(`MISSING_APPROVAL:${r.key}`);
    else {
      // No current per-definition approval has been authenticated in the
      // governing sources. Caller-supplied records cannot create authority.
      defects.push(`UNSUPPORTED_APPROVAL_EVIDENCE:${r.key}`);
      if (new Set(approvals.map(a => canonicalReview(a))).size > 1) defects.push(`CONFLICTING_EVIDENCE:${r.key}`);
    }
  }
  for (const r of expected.records) if (!seen.has(r.key)) defects.push(`MISSING_GUARD:${r.key}`);
  for (const e of expected.historicalEditions) if (!e.sourceVerified) issues.push(`MISSING_SOURCE:${e.id}`);
  for (const c of expected.sourceConflicts) issues.push(`CONFLICTING_SOURCE_EVIDENCE:${c.id}`);
  // Bind every other field, including provenance, flags, proposals, raw history,
  // unknown fields and generation identity, to this source-built reference.
  if (canonicalReview(data) !== canonicalReview(expected)) defects.push('PACKET_CONTENT_MISMATCH');
  return { integrityValid: defects.length === 0, status: defects.length ? 'INVALID' : 'REVIEW_REQUIRED',
    issues: [...defects, ...issues], operationalApprovalReady: false, operationallyAccepted: false };
}
export function renderGuardOwnerReview(packet: GuardOwnerPacket): string {
  const lines = ['# Guard Owner Review Packet', '', '**Review only. U2 OPEN; operational Oracle NOT ACCEPTED.**',
    '', `HEAD: ${packet.identity.head}`, `Committed tree: ${packet.identity.tree}`,
    `Working input binding: ${packet.identity.relevantWorkingSourceSHA256}`, '',
    `Source counts: ${JSON.stringify(packet.physicalContext.counts)}`,
    `Current candidates: ${packet.records.length}; historical editions: ${packet.historicalEditions.length}.`,
    'No candidate or historical disposition below is current operational approval.', '',
    '## Existing source conflicts', '',
    ...packet.sourceConflicts.flatMap(c => [`### ${c.id}`,
      `Proposal: ${c.sourceName}; maintained name oracle: ${c.expectedName}.`,
      `Implementation: ${c.implementationEvidence.path} :: ${c.implementationEvidence.symbol} :: ${c.implementationEvidence.sha256}`,
      `Oracle: ${c.expectedEvidence.path} :: ${c.expectedEvidence.symbol} :: ${c.expectedEvidence.sha256}`,
      c.requiredResolution, '']),
    '## G1–G10 decisions / missing implementation evidence', '',
    ...packet.ownerDecisions.flatMap(g => [`### ${g.id}`, g.invariant, `Missing: ${g.missing}`, `Sources: ${g.evidence.join('; ')}`, '']),
    '## Candidate-by-candidate decisions', ''];
  for (const r of packet.records) lines.push(`### ${r.key}`, '',
    `Status: ${r.acceptanceStatus}. Proposed disposition: ${r.proposedDisposition} (source proposal only).`,
    `Target: ${r.definition.table}; timing: ${r.definition.timing}; events: ${r.events.join(', ')}; WHEN: ${r.definition.when ?? 'none'}.`,
    `Definition SHA-256: ${r.definitionHash}`,
    `Source: ${r.source.path} :: ${r.source.symbol} :: ${r.source.sha256}`,
    `Disposition source: ${r.dispositionEvidence.path} :: ${r.dispositionEvidence.symbol}`,
    `Invariant: ${r.definition.invariant}`, `Historical evidence: ${canonicalReview(r.historicalDisposition)}`,
    'Current authenticated per-definition Owner evidence: NONE VERIFIED.',
    '', '```sql', r.definition.sql, '```', '',
    ...r.missingEvidence.map(m => `- ${m}`),
    ...Object.entries(r.consequences).map(([d, c]) => `- ${d}: ${c}`),
    `Required record: ${r.requiredApprovalRecord}`, '');
  lines.push('## Historical editions — raw original bytes, not current SQL grants', '');
  for (const e of packet.historicalEditions) lines.push(`### ${e.id} — ${e.name}`,
    `Status: ${e.acceptanceStatus}; source verified: ${e.sourceVerified}; historical disposition: ${e.disposition}.`,
    `Definition SHA-256: ${e.definitionHash}`, `Source: ${e.source.path}:${e.first}-${e.last}`,
    e.reason, e.authority, '````text', e.rawDefinition ?? 'MISSING SOURCE', '````', '');
  return lines.join('\n') + '\n';
}
