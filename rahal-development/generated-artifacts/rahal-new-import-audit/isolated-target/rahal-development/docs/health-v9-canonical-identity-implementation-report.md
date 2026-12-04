# Health V9 — Canonical Identity Serializer Implementation

**PASS — CANONICAL IDENTITY SERIALIZER IMPLEMENTATION (H4 only).**

2026-10-03. Governing brief: `attached_assets/Pasted-Health-V9-Canonical-Identity-Serializer-Implementation-_1791014727854.txt`.

The preceding preimplementation metadata-container blocker is resolved by `health-v9-canonical-admitted-metadata-schema-adjudication.md`. This report now records isolated implementation, not activation. The representation, source timestamp and admitted metadata policies remain closed.

## 1. Exact files changed

Added under `artifacts/api-server/src/lib/`:

1. `canonicalHealthIdentity.ts` — isolated public seam, source-context checks, repeated metadata coherence, domain-separated digest.
2. `canonicalHealthIdentitySchema.ts` — closed input/proof schemas, explicit field adapters and exported inferred TypeScript input types.
3. `canonicalHealthIdentityEncoding.ts` — data-safety preflight, scalar encodings and canonical JSON byte emission.
4. `canonicalHealthIdentity.fixture.ts` — synthetic admitted fixture and test-only producer-attestation helper.
5. `canonicalHealthIdentity.test.ts` — 45 focused tests, static boundary assertions, golden digest and cross-runtime checks.
6. `canonicalHealthIdentity.cross-runtime.py` — independent reference encoder for Node-produced typed-by-schema wire material, including duplicate-key rejection.

Updated this report and `.agents/memory/health-snapshot-identity-policy.md` with the trusted-caller boundary.

No package, production caller, protected file, database, migration, lookup, concurrency, mobile or Passport change.

## 2. Module boundaries and caller contract

Public seam:

```text
canonicalHealthIdentity(material: AdmittedHealthIdentity,
                        proof: IdentityCaptureProof)
  → { wire, bytes: Buffer, digest: lowercase 64-hex }
```

Throws on failure. No fallback digest, reuse, write, lookup or legacy-equivalence operation exists.

The module does not import/call the Health calculator, maintenance calculator, database or authorization implementation. It consumes an already-admitted projection, never arbitrary raw metadata.

The separate, strict caller context is:

```text
{
  admission: "proven",
  lineage: "proven",
  authorization: "established",
  execution: "complete",
  sourceBoundary: "health-v9-path-specific-1",
  decoder: "pg-types@2.2.0/postgres-date@1.0.7:text",
  evidenceTimestampSources:
    ("decoded-date" | "json-string" | "absent")[]
}
```

The positional source list must match the complete evidence sequence and each recordedAt representation. Unknown/missing context is rejected. It is not hashed and is not a second identity format.

**Important limitation:** these literals declare trusted caller preconditions; they are not cryptographic proof and cannot establish actual admission, lineage, execution or authorization. The future server caller must establish those facts independently. No HTTP/client entry point is added. Do not accept a client-supplied assertion as proof. The test fixture helper labels synthetic inputs only; it is not a production admission adapter.

The encoder neither decides which anchors were consumed nor classifies raw metadata. It validates the supplied classified state and representation. Repeated appearances of one completion ID must carry identical admitted metadata; this is structural coherence, not recomputation.

## 3. Exact admitted input and envelope

All objects are closed: extra keys fail. Required keys are never synthesized. `?` below means optional **absent own member**, not explicit undefined; `nullable` permits actual null.

```text
{
  identityFormat: "health-v9-option-b-1",
  calculationVersion: "9.0.0",
  motorcycleId: string,
  ownership: { epoch: string, startedAt: finite native Date },
  utcTimeBucket: exact producer ISO-millisecond string, 900000-ms aligned,
  motorcycle: { currentMileage: exact DB decimal text },
  maintenance: Maintenance,
  safeEvidence: Evidence[],
  safeHistory: string[]
}
```

The canonical envelope has these same members. Field adapters convert native numeric/Date/DB-decimal material into the specified wire strings; they do not change Health inputs.

### Maintenance

| Member | Input type |
|---|---|
| status | Existing maintenance status enum |
| knowledgeStatus | MANUFACTURER_VERIFIED / MANUFACTURER_SUPPORTED / INSUFFICIENT_EVIDENCE / CONFLICTING_EVIDENCE |
| currentMileage | finite number |
| items | Item[] |
| nextMaintenance? | Item |
| breakIn | `{active:boolean, endpointMileage?:finite number, eventKey?:string}` |
| warningThresholds | finite number[] |
| history? | Completion[] |
| conflicts? | `{conflictId,factId,conflictingFactId,conflictType,status}` string-member objects[] |
| discrepancies? | `{ruleKey,factId,conflictingFactId,sourceId,conflictingSourceId,sourceVersionId,conflictingSourceVersionId,type}` string-member objects[] |

Status enum: NOT_APPLICABLE, UPCOMING, APPROACHING, DUE, OVERDUE, COMPLETED, INSUFFICIENT_EVIDENCE, CONFLICTING_EVIDENCE.

### Item

- Required string IDs: ruleId, ruleKey, eventKey.
- Required item object: `{key:string,label:string}`.
- action: inspect/check/adjust/clean/lubricate/replace/tighten/drain/refill/test.
- serviceGroup?: string; status: existing maintenance enum.
- dueMileage?, remainingKm?, remainingDays?, warningThreshold?, timeWarningThresholdDays?: finite number.
- dueDate?: exact producer ISO-millisecond string.
- dueBasis?: mileage/time/mileage_or_time.
- nextBy: MILEAGE/TIME/EITHER.
- breakIn, oneTime, severeUseApplied: required booleans.
- supportedSevereUseConditions: string[].
- provenance: required `{factId,sourceId,sourceVersionId,verificationState}` strings, optional nullable sourceChunkId, required applicability.
- applicability: manufacturer/model/engineSize/variant/market/language strings and exact safe-integer modelYear.
- lastCompletion?: Completion.

### Completion

- id: required string.
- ruleId?, ruleKey?, eventKey?, verification?: nullable string.
- completedMileage: exact safe-integer number.
- completedAt: exact captured JSON timestamp string.
- calculationMetadata: required admitted schema in §4.
- occurrenceSummary?: object with required safe-integer legacyCount/numericCount/numericDistinct/malformedCount/duplicateCount and optional safe-integer numericMin/numericMax.

### Evidence

- id: string; sourceKey?: string.
- category: maintenance/engine_drivetrain/brakes/tires/chain_final_drive/fluids/electrical_battery/suspension/service_history/evidence_coverage.
- provenance: DOCUMENT_VERIFIED/WORKSHOP_VERIFIED/MANUFACTURER_BACKED_COMPLETION/SYSTEM_GENERATED/OWNER_REPORTED/UNKNOWN.
- health: safe-integer number.
- recordedAt?: finite native Date or exact captured JSON string, matched to the separate source-context entry.
- recordedMileage?: finite number.

No revision, root/full asOf, result scores/status, credentials, owner data, raw metadata, sourceTitle, performedWork, raw completion provenance/evidenceTier or resetPolicy enters this schema.

## 4. Exact metadata schema

Required on every admitted Completion, including history, item.lastCompletion and repeated nextMaintenance.lastCompletion:

```text
{
  interval: {
    dueMileage:
      {state:"absent"} | {state:"null"} | {state:"excluded"} |
      {state:"value",value:exact safe-integer number},
    dueDate:
      {state:"absent"} | {state:"null"} | {state:"excluded"} |
      {state:"value",value:exact admitted RFC3339 string}
  },
  lineage: {
    sourceId?:string,
    sourceVersionId?:string,
    sourceChunkId?:string|null,
    historyAnchor?:string|null
  }
}
```

Every required cell/container exists; no extra keys or wrong state/value combinations. No raw-root-shape or independent sub-schema version.

M encodes exactly:

```json
{"interval":{"dueDate":{"state":"absent"},"dueMileage":{"state":"absent"}},"lineage":{}}
```

N differs by `dueDate:{"state":"null"}`. V(s) uses `{"state":"value","value":s}`. Excluded uses `{"state":"excluded"}`. No state is inferred by the encoder.

Raw-root convergence tests use five upstream-case labels with the same independently supplied admitted fixture. They do not feed raw roots into this module or claim an implemented admission layer.

## 5. Byte contract and digest

- UTF-8 without BOM or trailing newline.
- Object keys sorted recursively by unsigned UTF-16 code units, shortest prefix first.
- Manual object-member emission avoids JavaScript's integer-index enumeration override.
- Arrays preserve exact order, length and duplicates.
- Strings retain scalar content; no normalization, trimming, case folding or locale behavior.
- JSON.stringify is used **only on prevalidated scalar strings**, not original objects. It supplies quote/backslash and short control escapes, lowercase remaining control escapes and literal valid Unicode/slash. Tests assert exact escape bytes and cross-runtime agreement.
- Unpaired surrogates fail.

Exact preimage:

```text
UTF-8("RAHAL") || 0x00 ||
UTF-8("HEALTH-SNAPSHOT-IDENTITY") || 0x00 ||
UTF-8("health-v9-option-b-1") || 0x00 ||
canonical envelope bytes
```

SHA-256 → lowercase 64-character hex, **no additional prefix**. No metadata-only digest, second production domain or alternate format is exposed. Changed format/calculation version is rejected by the public schema; tests separately show altered preimages yield different digests.

## 6. Numeric and timestamp adapters

Finite numeric leaves → `f64:` + 16 lowercase big-endian binary64 hex digits, including distinct ±0. Safe-integer proof is required for declared integer fields. No numeric-string coercion.

Exact DB mileage text → `milli-km:` + signed scale-3 integer coefficient using string decomposition and BigInt, not floating multiplication. Excess fractional precision/exponent/whitespace/nonstring inputs fail. Equivalent exact decimal spellings yield the same coefficient; DB numeric zero has no retained sign.

| Timestamp path | Implementation boundary |
|---|---|
| ownership.startedAt | finite native Date, encoded via native ISO milliseconds |
| direct service evidence | finite native Date with decoded-date source declaration, same scalar encoding |
| completion/history and evidence copied from it | captured JSON string retained exactly, finite representability/calendar validation; expanded ISO years supported |
| metadata dueDate | valid RFC3339 calendar/offset string, preserved exactly; representation/execution-ineligible values fail |
| item dueDate | exact existing finite Date.toISOString output, no repair |
| utcTimeBucket | exact existing Date.toISOString output and existing 900000-ms alignment |

Calendar validation rejects rollover. Leap-second strings cannot establish a finite current JS Date execution and are not repaired into eligibility. C/D validation does not apply G's four-digit RFC3339 year restriction; no new global year cap is used.

Source timestamps are not all converted to UTC. A/B submillisecond collapse is intentional at the approved decoded scalar boundary only; C/D/G fractional/offset spelling remains significant. SQL selections/IDs/order are supplied unchanged; the encoder never reconstructs them.

## 7. Fail-closed behavior and serialization limits

Preflight precedes schema property reads: reject proxies, unexpected prototypes, accessors/nonenumerable or symbol members, functions, undefined, BigInt, nonfinite numbers, array holes/extra properties, cycles and Date custom properties. Native Date access uses native methods, not custom toJSON.

Missing/extra schema fields, unknown cells/context/version/decoder, invalid representations, source-tag mismatches and conflicting repeated metadata throw. No null/zero/default/error digest is returned.

**Duplicate keys:** Node's interface accepts in-memory admitted objects, not JSON text. Such objects cannot contain duplicate own string keys; it cannot recover duplicates that an upstream parser already discarded. JSON text input is rejected. A future JSON ingestion boundary must reject duplicates before establishing admitted material. The Python fixture transport explicitly rejects duplicate keys using object_pairs_hook, with an executed negative check.

Optional absence remains omission only where declared. Explicit undefined is rejected, not silently omitted. Null survives only at nullable paths/cells. Empty arrays and ordered duplicates remain intact.

## 8. Verification and exact results

Executed final commands:

```text
pnpm --filter @workspace/api-server exec vitest run --no-cache src/lib/canonicalHealthIdentity.test.ts
pnpm --filter @workspace/api-server run typecheck
git diff --check
```

- Focused tests: **45 passed / 45**, 1 file passed, runner exit 0.
- API typecheck: **PASS**, exit 0. An initial typecheck caught five intentionally-invalid test mutations lacking casts; those fixture-only typing errors were corrected before the final successful run.
- Cross-runtime: **7 wire vectors** encoded by Node and Python with identical full UTF-8 hex and domain-separated SHA-256. Includes six full envelope vectors plus a key-order/control/Unicode vector. Python receives Node's already-ordered, losslessly scalar-adapted wire material, not DB state.
- Determinism: 100 repetitions compare complete bytes and digest.
- Static tests: no calculator/database/authorization implementation imports.
- Separate source scan: no production caller imports/references the new module.
- Protected-byte comparisons: all five equal HEAD.

Test inventory: recursive/integer-looking/non-BMP key ordering; array order/duplicates; all four cells and exact M structure; five admitted raw-root case labels; four lineage keys/null distinctions; f64/-0/subnormal and scale-3 mileage; seven timestamp paths; A/B submillisecond scalar collapse; C/D/G spelling distinctions; Unicode/escaping; 21 malformed-input variants; getter/proxy nonexecution; repeated-metadata contradiction; unknown proof/version denial; domain/preimage separation; independent Python bytes/digests and duplicate-key rejection.

Pinned base full-envelope golden:

```text
bytes: 4361
SHA-256:
4c4cd1e2008b55f15eebdaeb659300b7df66ea7e9a14ba0d0bbb98cb58a760ec
```

The fixture source plus explicit encoder contract determines the entire byte sequence; tests pin its digest and compare every byte against independent Python encoding. Other vectors are relational/cross-runtime checks, not all individually pinned digest constants.

## 9. Protected files and hashes

| File | SHA-256 |
|---|---|
| `artifacts/api-server/src/lib/healthEngine.ts` | `38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b` |
| `artifacts/api-server/src/lib/healthEngine.test.ts` | `ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2` |
| `artifacts/api-server/src/routes/healthIntelligence.ts` | `226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de` |
| `artifacts/rahal/context/HealthContext.tsx` | `0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab` |
| `artifacts/rahal/lib/healthPhase9.ts` | `1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1` |

## 10. Activation, remaining boundaries and stop

**Production activation: NO.** Existing JSON.stringify fingerprint, snapshot lookup/insert, unique constraint, winner selection, concurrency/access locks, immutable history, mobile and Passport remain unchanged.

No legacy bridge, migration, backfill or historical rewrite. A matching new digest is not an access token, historical proof or authorization to reuse a legacy row.

No remaining H4 implementation blocker. Production admission/capture integration, independent proof establishment, lookup/concurrency and all later gates remain outside this implementation. No production-readiness claim is made.

**PASS closes H4 only. Stop here; no H5–H8 or final Health closure.**