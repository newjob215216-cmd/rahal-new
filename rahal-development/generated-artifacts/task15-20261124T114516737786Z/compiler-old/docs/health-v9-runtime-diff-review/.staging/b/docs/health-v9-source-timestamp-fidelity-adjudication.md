# Health V9 — Source Timestamp Fidelity and Admitted Identity Boundary

**SOURCE TIMESTAMP FIDELITY AND ADMITTED IDENTITY BOUNDARY ADJUDICATION: PASS**

## 1. Scope

2026-10-03. Governing brief: `attached_assets/Pasted-We-are-continuing-the-RAHAL-Health-V9-closure-sequence-_1791013567722.txt`.

This policy resolves only the remaining source-boundary question in `docs/health-v9-canonical-representation-adjudication.md`. It does not reopen any listed closed decision or activate a format.

Select **Option C — path-specific boundaries**: the already-decoded application value is authoritative for the two direct timestamp-query scalar paths; exact captured strings remain authoritative for JSON-origin paths; derived millisecond values remain authoritative for derived paths.

This is a normative admission-boundary decision, not a claim that every original database timestamp is millisecond-valued. It does not change current execution or authorize new code.

## 2. Affected timestamp paths

Aliases: **A** = `artifacts/api-server/src/routes/healthIntelligence.ts`; **L** = `artifacts/api-server/src/routes/maintenance.ts`; **M** = `artifacts/api-server/src/lib/maintenanceEngine.ts`; **V** = `artifacts/api-server/src/lib/healthEngine.ts`; **DB** = `lib/db/src/schema/rahal.ts`.

| Path | Physical source/type → application/adapter → V9 → selected identity boundary |
|---|---|
| A ownership.startedAt | `motorcycle_ownerships.started_at`, timestamptz (DB:208), direct query A:84–89 → pg Date → fingerprint ownership member, not a calculator argument → **finite decoded Date millisecond value** |
| B direct-service safeEvidence[].recordedAt | `maintenance_records.completed_at`, timestamptz (DB:770), ordered direct query A:115–120 → pg Date → evidence.recordedAt → V9 recency → **finite decoded Date millisecond value** |
| C history/lastCompletion.completedAt | Same completion column → L:180–200 `jsonb_build_object` anchor → JSON string → M history selection/reset and maintenance projection → **exact captured JSON timestamp string** |
| D completion-derived safeEvidence[].recordedAt | C's selected lastCompletion.completedAt → A:111–113 copies string → V9 recency → **same exact captured string**, not re-decoded for identity |
| E item.dueDate | Rule/anchor/completion inputs → M:144–154,328–340 calendar Date arithmetic → M:362 toISOString → maintenance state and identity → **exact existing derived ISO output of finite millisecond Date** |
| F utcTimeBucket | Server asOf Date → A:143 floor(epoch ms / 900000) × 900000 → A:159 ISO string → identity boundary, not replacement calculator asOf → **existing derived millisecond bucket** |
| G metadata.interval.dueDate | JSONB `calculation_metadata` (DB:788); writer L:403 copies item date → raw JSON string/null/absence → M:320–340 and derived evidence → **raw admitted string, or distinct known missing state, under closed Policy C** |

Other time-bearing fields are accounted for rather than silently appended:

- metadata.currentDate is H audit context, not an independent identity timestamp.
- metadata.completionDate is a D writer copy only where that relationship is proven; keep source history, not a precision-recovery substitute for the completion column.
- Exact asOf/maintenance.asOf remain actual calculation/display time and excluded as an independent identity member under the existing bucket policy.
- Snapshot calculatedAt/createdAt and saved ownership_started_at are historical output/context, not alternate original-source authorities.
- History-event created_at and completion timestamps used in SQL ordering are upstream selection dependencies. Their effects remain in captured selected IDs/types/order, not new raw timestamp fields.
- Rule anchorDate affects derived scheduling but is not independently appended to the selected envelope. Its existing validation is unchanged.

## 3. Current source/decoder boundaries

`lib/db/src/index.ts:1–14` creates a pg pool and Drizzle adapter without a custom timestamp parser. Installed text decoding uses `pg-types@2.2.0` and `postgres-date@1.0.7`.

The inspected `postgres-date/index.js` multiplies parsed fractional seconds by 1000, passes the value to Date construction, handles explicit offsets, and returns numeric ±Infinity for PostgreSQL infinity literals. Date construction discards fractional milliseconds. This is not a source-preserving timestamp object.

L:135–143's general history query uses direct decoding, but the Health path supplies **calculationHistory** from L:145–204, including JSONB anchors. The same DB column therefore has different application representations along different paths. General read-model history must not replace the selected calculation-history source by assumption.

SQL-produced JSON text reflects PostgreSQL's rendering of the stored instant, not necessarily the user's original submitted timestamp spelling. PostgreSQL timestamptz stores an instant; it does not retain the originally stated timezone. JSONB containing a literal timestamp string can retain that literal spelling. These are different preservation guarantees.

Reference for storage/range/timezone facts: [PostgreSQL current Date/Time Types documentation](https://www.postgresql.org/docs/current/datatype-datetime.html), table 8.9 and timezone input/output discussion, consulted in this gate.

## 4. Health semantic relevance

| Path | Submillisecond effect on arguments/state/selection/access/history | What V9 observes / identity intent |
|---|---|---|
| Ownership start | Not a V9 or maintenance argument. Different stored instants can distinguish ownership history. Current final access checks A:183–195 use owner/access and epoch ID, not submillisecond startedAt comparison | No direct V9 observation; selected policy retains the captured epoch and decoded start, not an added independent raw-precision dimension |
| Direct service timestamp | With the same selected rows/order, submillisecond values collapsing to one Date do not change this argument. SQL sorts/limits **before decoding**, so source precision can change selected rows or order | V9 sees decoded Date; identity retains full ordered evidence including IDs and all other fields, so selection effects are not erased |
| JSON completion/history timestamp | Fractional text changes complete input/material even when new Date produces the same milliseconds. SQL anchor ranking can also change selected completion; M:267–274 compares parsed millisecond dates | V9 date arithmetic ignores excess fraction, but raw captured source string remains identity material independently of result equality |
| Completion-derived evidence timestamp | Copies JSON string, so arguments can differ textually; selected completion identity/provenance can differ | Same distinction as JSON history; no global millisecond collapse |
| Derived item date | Computation uses millisecond Date; submillisecond anchor spellings may not alter the derived date, but can alter separately retained source material or selection | No invented extra precision; derived ISO result stays exact |
| Bucket | Explicit millisecond floor boundary; source submillisecond clock value is not present in asOf Date | Preserve existing bucket, not reconstructed high-precision clock |
| Metadata dueDate | Raw fractions/offsets can distinguish admitted source representations; Date arithmetic may discard fraction, but complete dependency identity need not | Preserve admitted string exactly; invalid/unsupported values cannot be admitted from a successful/insufficient result |

Thus neither “all DB bits matter” nor “only numeric score matters” is adopted. The design preserves the admitted material at each existing boundary, including provenance, scope and ordering beyond calculator output.

## 5. Candidate source boundaries

**Candidate A — original database fidelity:** capture the exact stored instant including microseconds for direct timestamptz paths. A future query could expose exact text or a typed integer-microsecond value; it cannot recover original timezone spelling because timestamptz never retained it. Current direct queries do not expose that precision to the application. Original DB values may remain available, but old snapshots alone do not establish them. This would add source precision to identity without changing the calculator, and requires a source-capture/format contract.

**Candidate B — frozen decoded value:** use the exact finite Date value already received at A/B. Milliseconds are intentional identity precision at those scalar paths, not a claim about storage precision. Decoder/version and source-path provenance must be known. Existing ordered selection still occurs at database precision. Out-of-range/invalid/special decoder results are ineligible, not normalized.

These candidates do not require one boundary for JSON text and derived values. The path-specific alternative is evaluated in §12 before selection in §13.

## 6. Precision analysis

Read-only installed-decoder probe, no database connection or writes:

| Source supplied to timestamptz text decoder | Observed application result |
|---|---|
| `2020-01-01 00:00:00.123456+00` | `2020-01-01T00:00:00.123Z` |
| `2020-01-01 00:00:00.123999+00` | Same Date millisecond |
| `2020-01-01 03:00:00.123456+03` | Same Date millisecond |
| `1969-12-31 23:59:59.999999+00` | `1969-12-31T23:59:59.999Z`, epoch −1 ms |

Truncation of the fractional millisecond component is deterministic for the inspected parser/runtime. It must not be loosely described as “truncate epoch toward zero”: the negative-epoch witness demonstrates that those descriptions differ.

Two distinct stored instants can become one representable application time. Option B at selected paths explicitly defines that scalar equivalence; it does not prove their original timestamps equal. Arbitrary other parser conversions, date-only fallback parsing or a decoder upgrade are not automatically approved by this decision.

Seconds/milliseconds survive the ordinary finite decoding path. PostgreSQL timestamps preserve up to microseconds; JSONB strings can preserve additional fractional digits, including nanosecond spellings, even though Date does not. The selected string boundary retains all admitted digits/spelling. No absent original digits are invented and no fraction is padded to claim original precision.

## 7. Range analysis

Relevant storage: PostgreSQL timestamptz, with documented finite range **4713 BC through 294276 AD**, microsecond resolution, plus special ±infinity. The project schema has no narrower timestamp precision/range declaration on the affected columns. This is a storage fact, not an application admission rule.

JavaScript Date's finite epoch-millisecond domain is **−8,640,000,000,000,000 through +8,640,000,000,000,000**, inclusive, corresponding to `-271821-04-20T00:00:00.000Z` through `+275760-09-13T00:00:00.000Z`.

Observed decoder results:

| Source | Result |
|---|---|
| `275760-09-13 00:00:00+00` | finite maximum Date |
| `275760-09-13 00:00:00.001+00` | Invalid Date |
| `294276-12-31 00:00:00+00` | Invalid Date |
| `4713-01-01 00:00:00+00 BC` | finite `-004712-01-01T00:00:00.000Z` |
| `infinity` / `-infinity` | numbers ±Infinity, not Date objects |

**Selected range rule:** A/B require a finite Date from the known decoder of the actual timestamptz source. Invalid Date, numeric infinity, null/unexpected type or execution failure denies future canonicalization, even where frozen V9 tolerates the value or JSON converts it to null.

For A/B, the admission range is that of the **decoded finite Date**, not a newly imposed original-source range. A submillisecond source at a decoded boundary can map to that finite boundary; this is covered by the explicit decoded-value policy, not a claim that the source was exactly on the boundary. No wrapping, manual clamping or second conversion is authorized.

For JSON-origin strings, retain admitted source text, including precision outside Date's resolution, but require complete current input/execution proof. Rejected dueDate representations remain rejected under Policy C. For derived dates/bucket, require their actual finite Date-derived output. No universal Gregorian year cap or database-wide date rule is introduced.

## 8. Historical data treatment

| Historical category | What is recoverable / what is not |
|---|---|
| Literal JSON timestamp strings | Stored spelling/fraction/offset remains available if unchanged; does not prove the original producer or admissibility |
| PostgreSQL timestamptz | Stored instant/microseconds can be extracted while the authoritative row exists; original input offset/spelling is not retained by this type |
| Date already decoded and persisted elsewhere | At most the persisted millisecond value is established unless separate evidence exists; snapshot ownership_started_at copied from Date cannot recover discarded digits |
| Original precision no longer recoverable | Never reconstruct digits from another row, latest state, matching score or assumed writer precision |

No production row inventory was queried. Probes use synthetic parser inputs. The report does not claim any malformed, ancient or out-of-range value occurs in deployed records.

Loss of original precision is not itself disqualifying for an A/B **current** identity once the chosen decoded boundary and complete current capture are proven. It still prevents claims about original timestamps and may prevent legacy equivalence. For a required JSON-string boundary, having only a Date surrogate does not satisfy the boundary.

## 9. Legacy/canonical consequences

| Candidate | Future canonical identity | Legacy equivalence / missing original |
|---|---|---|
| Original precision | Requires trusted original stored instant at every such path; missing precision denies proof | A legacy digest of decoded Date cannot alone prove added original precision; history remains quarantined |
| Decoded scalar | May use proven finite decoded value without recovering discarded digits; still requires selected IDs/order and every other identity/access dimension | Same millisecond alone is not a bridge. Original-time equality remains unproved; discarded digits are outside only the explicitly selected scalar boundary |
| Selected path-specific policy | Uses decoded A/B, exact-string C/D/G and derived E/F as specified | No implicit cross-path coercion or cross-format equivalence; original history remains preserved |

Canonical equality is equality of the full admitted envelope. Two A/B sources collapsing to the same millisecond can be equal **at that scalar** by this explicit policy, but differences in epoch, evidence ID/order, JSON counterparts, provenance or other admitted fields still distinguish the full identity.

No latest-row/result/score fallback; no broad-fingerprint proof; no synthetic bridge. Legacy reuse requires separately approved evidence of original inputs, original source boundaries/versions, ordered selection, the complete canonical mapping and current access. This policy supplies no such historical proof.

## 10. Future source capture authority

Authoritative future capture is the **server-side typed capture at each existing boundary**, not an independent client decode:

- A/B: capture the actual finite Date millisecond value after the known existing pg decoder, along with its trusted source path/boundary version. Do not query extra raw precision to alter these scalar identities.
- C/D: capture the exact server-produced/selected JSON timestamp string, before any Date conversion for identity purposes.
- G: capture exact persisted metadata string or its distinct absent/null state through the approved admission policy.
- E/F: capture actual derived output, not a reimplementation in another runtime.

Boundary/version proof is a capture precondition; it need not become an invented new identity dimension or API field in this gate. It must prevent an unknown changed parser from silently claiming the same identity format.

Alternatives considered: PostgreSQL text extraction exposes stored precision but its rendering depends on output settings; explicit SQL formatting needs exact range/precision rules; custom/raw type parsing changes the decode path; dual raw/decoded representation would introduce an additional dimension/proof obligation. None is necessary for the selected A/B scalar boundary, and none is implemented.

The original text emitted by SQL JSON construction is authoritative only as captured producer material, not as the original user's offset spelling. Independent runtimes encode the supplied material; they do not reinterpret DB output settings.

## 11. Failure-safe rules

1. Loss before capture at A/B that is exactly the approved known decoding boundary is intentional scalar projection; no original-time equality may be asserted.
2. Unknown decoder, unknown source boundary/version or unproved additional loss denies canonicalization/reuse. Do not silently relabel a Date as source text.
3. Required C/D/G string unavailable, truncated or replaced by a Date surrogate → deny. Recover only from an authoritative matching source capture, never fabricate.
4. Nonfinite/out-of-range decoded Date or incomplete execution → deny canonicalization. No epoch/default, wrapping, rounding repair or stale result.
5. Same decoded A/B millisecond permits only scalar equality; preserve database selection/order and every other input. Never use it as proof of same original instant.
6. Different representations on different paths remain path-specific. Do not force the direct service timestamp and JSON completion timestamp into one normalized value.
7. Unknown legacy proof → quarantine; no latest snapshot/result fallback.
8. These are future identity-proof rules, not changes to frozen Health calculation, exceptions, insufficient-evidence behavior, current persistence or authorization.

## 12. Policy options

| Option | Semantic effect / frozen V9 compatibility | Historical / implementation implications | Range / legacy / failure implications |
|---|---|---|---|
| A — original DB precision authoritative on direct paths | Adds original instant precision to identity while calculator could stay unchanged | Requires new lossless capture; stored rows may retain precision but decoded historical copies cannot supply it | Must specify raw DB-range representation; missing original denies; legacy millisecond hash alone insufficient |
| B — decoded application value authoritative everywhere | Mirrors direct paths, but applying it to JSON paths would discard source distinctions already retained under closed representation rules | Would need JSON-to-Date identity conversion and historical precision collapse | Limited to finite application values; cross-path normalization conflicts with resolved raw-string policy |
| C — path-specific existing admitted boundary | Decoded scalar for A/B, preserved strings for C/D/G, existing derived milliseconds for E/F; no calculator change | Uses actual capture representations and preserves source distinction where already present; requires provenance/version-aware capture | Finite Date rule only on Date paths; string paths retain precision; no automatic legacy bridge; unknown boundaries deny |

No option is ranked. **Select C** because it follows the actual distinct consumption/capture paths without either adding unconsumed raw precision to direct-query scalars or removing already-retained string precision. It defines the previously unapproved direct scalar boundary explicitly, not by appeal to equal scores.

## 13. Selected policy or blockers

**PROPOSED AMENDMENT — REVIEW ONLY, not activated**

This corrects the direct-query premise in the historical sections above. The
observed Drizzle raw-query producer emits timestamp strings, not the default-pg
decoded Dates assumed there. Prior decoder experiments remain historical
evidence; they do not prove the actual production-query boundary.

1. Ownership.startedAt captures the exact query-returned string in a tagged
   postgres-query-text cell for motorcycle_ownerships.started_at.
2. Direct-service evidence captures the exact string for
   maintenance_records.completed_at. Preserve SQL-selected identities/order.
3. Current raw-query completion/history and completion-derived evidence use
   that same column-specific tag. Genuine JSON producer strings remain their
   original admitted JSON strings, not inferred from Date.parse success.
4. No source value is converted, trimmed, padded, timezone-normalized, truncated
   or rewritten. Database rendering is not the original rider's offset spelling.
5. Numerical V9 parsing remains unchanged. Equal parsed milliseconds do not
   establish identity equivalence. Derived ISO milliseconds/bucket stay unchanged.
6. Candidate eligibility supports only actual known ISO timestamptz output:
   years 0001–9999, valid calendar/time/offset fields, at most six fraction digits,
   and finite Node Date parsing without altering the captured string. Infinity,
   BC/expanded years, unsupported DateStyle/offset forms or unknown provenance
   deny canonical proof; no repair or alternative decoder fallback.
7. The new raw-query source contract explicitly binds the installed
   drizzle-orm 0.45.2 / pg 8.22.0 producer, known ISO rendering and exact path.
   Caller proof additionally covers every completion ID and ordered evidence
   timestamp source. Proof literals declare preconditions; they do not establish
   them. A future trusted loader must verify them before constructing cells.
8. Existing decoded-Date fixtures retain their actual finite decoded boundary;
   their old wire bytes are not relabeled as live-query proof. The two source
   kinds remain distinguishable. The reserved identity format is not activated.
9. Metadata dueDate admission/quarantine and derived output contracts remain
   unchanged. Preserve all original metadata/lineage and raw historical roots.
10. No legacy-to-canonical bridge, historical rewrite, numerical scoring change,
    automatic retry or persistence fallback is authorized by this amendment.

The tagged shape, exceptional eligibility and producer contract require separate
review/authorization and cross-runtime qualification before implementation.

## 14. Implementation boundary

Created `docs/health-v9-source-timestamp-fidelity-adjudication.md`; updated the existing policy-memory pointer. No prior report is rewritten.

No pg parser, SQL/query, Date handling, V9, maintenance, schema, migration/backfill, fingerprint/serializer, snapshot, historical row or bridge change. No identityFormat activation and no final Health closure.

Focused evidence: source inspection; installed decoder probe for ten synthetic timestamptz texts; Date min/max probe; inspection of installed parser source; official current PostgreSQL date/time documentation. No DB connection/write, persisted fixture or new test file.

No tests or typecheck run for documentation-only changes. Documentation checks verify exactly 16 sections, whitespace and protected bytes. Protected SHA-256:

| File | SHA-256 |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

## 15. Future verification requirements

- A/B: two microsecond instants in one decoded millisecond; millisecond crossing; offset aliases; negative epoch; same scalar with changed evidence IDs/order/epoch must not collapse the entire envelope.
- C/D/G: same Date result but distinct raw micro/nano fractions, fractional spelling or offset strings must retain the already-approved distinction; null/absence stay distinct; rejected dueDate values remain ineligible.
- SQL selection: microsecond differences changing order, bounded service membership or selected completion anchor must remain visible in captured identity material, even when individual Date values coincide.
- E/F: calendar-derived outputs, existing bucket edges and actual asOf arguments remain unchanged.
- Range: Date boundary, first nonrepresentable decoded value, PostgreSQL larger years/BC, ±infinity/unexpected types, and sources just beyond a boundary whose fraction decodes onto it. Assert policy at the decoded scalar boundary, never original-time equality.
- Provenance: unknown parser/version, loss of required raw string and historical Date-only surrogate deny proof; no newest-row/result substitution.
- Compatibility: compare complete V9 inputs/results, maintenance state, errors and current snapshot behavior before/after future identity capture. Source policy must not change calculations.
- Cross-runtime: encode the same typed server capture, including source strings and exact decoded milliseconds; do not independently decode original DB timestamps in Python.
- History/legacy: raw rows and old snapshots remain unchanged; equal milliseconds alone never authorize a bridge.

These are future requirements, not tests implemented or executed now.

## 16. Final gate decision

**SOURCE TIMESTAMP FIDELITY AND ADMITTED IDENTITY BOUNDARY ADJUDICATION: PASS**

Selected Option C with the explicit per-path boundaries in §13. Precision, range, capture authority, collapse semantics, historical loss and legacy denial are resolved for the scoped paths. No material blocker remains in this gate.

All five protected files remain unchanged. No production behavior changed. No canonical serializer, format activation, bridge or final Health closure follows. Stop after this gate.
