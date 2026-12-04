# Health V9 — L2 Audit Correspondence Adjudication

## 1. Decision A

**A) Audit IDs have a valid semantic correspondence that the current model fails to represent; a narrowly scoped test-only correspondence extension is justified.**

This is the audit-correspondence decision, not a reopening of the closed allocation adjudication. Independent native UUID allocation does not prevent a typed relation between the three records emitted by corresponding, evidenced business events. Those UUIDs remain different physical record identities.

**No extension implemented. No controller/model/production changes. No live reruns.**

The current model is correctly conservative when a relation is absent, but incomplete for these evidenced events. Its ambiguity is not proof that audit UUID literal equality is a business requirement.

## 2. Evidence scope and completeness

Inspected the saved original L2 capture/proof, corrected positive capture/proof and both corrected allocation-fault capture/proof pairs. Each contains three unique audit rows per leg: 24 distinct physical records, supporting 12 proposed semantic pairs. Repeated observations of each physical row remain exactly immutable within that leg; they are not additional events or discarded records.

The final appendix enumerates every original row verbatim. EVIDENCE.json includes rows, events, receipts, ownership epoch anchors, candidate counts and complete integrity hashes.

Files/dataset labels identify evidence sources only. Matching does not use fixture names, actor suffixes, scenario labels, audit UUID values, timestamp equality, UUID order or row position. Actor and operation IDs are treated as their actual signed-HTTP/business values, not decoded fixture roles.

## 3. Fields, actors, status and references

The nine actual audit columns are: id, user_id, motorcycle_id, action, entity_type, entity_id, before, after, created_at. Source: lib/db/src/schema/rahal.ts:1545–1554 and lib/db/migrations/0000_baseline.sql:21–31.

| Event | Actor / owner / recipient | Entity and payload | Status | Causal anchor |
|---|---|---|---|---|
| TRANSFER_CREDENTIAL_CREATED | user_id is the authenticated issuing owner | entity_type=motorcycle_transfer_credential; entity_id is the returned credential UUID; before=null; after={status,expiresAt,rahalMotorcycleId} | No row status column; after.status=ACTIVE | Actual successful issuance, issuance operation/receipt, proved credential and motorcycle |
| OWNERSHIP_TRANSFER_COMPLETED | user_id is the issuing/old owner; before.ownerId is that owner; after.ownerId is the authenticated recipient | entity_type=motorcycle; entity_id=private motorcycle ID; before={ownerId,rahalMotorcycleId}; after={ownerId,rahalMotorcycleId,credentialId} | No row status column; parent confirmation response COMPLETED | Actual successful acceptance and predecessor→new-owner epoch transition |
| OWNERSHIP_ACCEPTED | user_id is the authenticated recipient/new owner | entity_type=motorcycle; entity_id=private motorcycle ID; before=null; after={rahalMotorcycleId,credentialId} | No row status column; parent confirmation response COMPLETED | Same acceptance/transition as completion; different action and actor |

There is **no audit operation_id, request_hash, body_hash, signature, revision, transaction ID or parent-audit ID column** in these records. Operation IDs come from captured requests and persisted receipts, not invented audit fields. before/after are actual JSON payloads, not original hash preimages.

Physical FKs: user_id→rahal_users.id; motorcycle_id→motorcycles.id (baseline SQL:192–193). entity_id is polymorphic and has no SQL FK here. after.credentialId and ownerId are logical parent/participant references, validated through their actual events and established typed relations. No audit-to-audit FK exists.

## 4. Source allocation versus semantic identity

recordAuditEvent inserts a fresh native randomUUID at syncPrimitives.ts:59–67, specifically line 64. Its ID is not derived from an operation, payload, actor or timestamp. created_at is database-generated defaultNow, not Health's frozen JavaScript calculation instant.

Production issuance emits exactly this supported audit type at ownership.ts:268–272. Confirmation emits completion and acceptance in its successful transaction at ownership.ts:532–541, following receipt persistence at line 531. The route returns a replayed receipt before re-emitting those writes (lines 418–419, 436–437).

Historical ownership.ts and syncPrimitives.ts are byte-identical to current sources at the original execution commit. Source-grounded interpretation therefore applies to the original capture, not just the new runs.

Audit UUID is the physical allocation/primary-key identity. It must remain literally unequal where unequal and must remain exact within a leg. It is not the semantic identity of the transfer event across restored paired worlds. This conclusion is limited to these three fully evidenced producer types; it is not a universal audit-ID equivalence policy.

## 5. Causal correspondence and chains

Each leg has one successful issuance and one actual confirmation of its returned credential. Validate actual authenticated issuer, motorcycle/private and public identity, issuance operation and expiry intent; verify issuance HTTP 201, status ACTIVE, credential UUID and matching issuance receipt.

Then verify the exact credential confirmation path, authenticated recipient, actual acceptance operation, HTTP 200/COMPLETED, matching acceptance receipt, old-owner→recipient transition, prior epoch retirement and new current epoch. These facts are present in both original and corrected evidence and supported by existing credential, motorcycle and epoch relations.

The chain is:

Issuance event/receipt → issued credential → actual confirmation event/receipt → predecessor retirement + new owner epoch → completion and acceptance audit siblings.

Creation audit is a child of issuance; completion/acceptance audits are sibling children of one acceptance transaction. They are **not** a UUID-ordered audit-parent chain. Completion/acceptance have equal DB transaction timestamps within each leg. Their captured row order changes with independently generated IDs; row order cannot anchor their relationship.

Only after those parent facts are proven can a row's action + entity type + actual actor + typed motorcycle/entity reference identify one child record. Same action/actor alone would not prove identity in repeated transfers.

## 6. Forward and reverse uniqueness

For each of four saved pairs, each control audit row has exactly one query candidate satisfying its verified parent event, exact action/type/actor, motorcycle relation, typed entity reference and complete non-reference payload. The reverse search returns exactly one control row. The three control UUIDs and three query UUIDs are distinct; all query candidates are consumed once.

**12/12 proposed pairs have forward count=1 and reverse count=1. All 12 literal audit UUID comparisons are false.**

Repeated observations are recognized by the same local physical ID only to check immutable reuse, never to establish a cross-leg identity. Distinct rows with the same event/action/payload would remain distinct candidates and yield AMBIGUOUS; no semantic deduplication is permitted.

No hash was normalized or compared through aliases. No global UUID relation was created. The static candidate analysis does not call the model's binding methods and does not change its manifests.

## 7. Timestamp and payload treatment

All original created_at values remain intact and are listed in the appendix. Cross-leg created_at values differ. They are not identity keys, and are not normalized to a shared instant.

The captured per-leg chronology is consistent: issuance audit time is no later than confirmation audit time; completion/acceptance sibling times are equal. The successful request/transaction evidence establishes causality, not a cross-leg timestamp tie. This does not assert a general total ordering by timestamps for every possible clock adjustment or transaction.

Compare exact payload key sets, nullability and all ordinary values: owner/recipient, action, entity type, expiry, ACTIVE status and public motorcycle identity. For credential references only, require the prior proved typed credential relation and original per-leg membership; retain both original UUID values. A parent correspondence never excuses arbitrary payload changes.

The current walker already records generated created_at/updated_at values separately after matching (replayPresentationCorrespondenceComparison.ts:91–97). A future audit relation could use that existing explicit metadata policy after provenance/matching, not invent timestamp equality or rewrite values.

## 8. Current model gap and proof completeness

establishCorrespondence at replayPresentationCorrespondence.ts:278–287 creates motorcycle, command, credential, epoch, snapshot and category relations; it creates no audit relation. rowKey at replayPresentationCorrespondenceComparison.ts:5–14 falls back to the unmapped audit row ID. The table walker at lines 51–74 therefore finds zero counterpart candidates for independent native audit IDs.

Current saved results remain:

| Evidence | Audit ambiguity | Unmatched record observations | Hash result / completeness |
|---|---|---|---|
| Original L2 | 21 | 42 | Seven EXACT_MISMATCH + seven DERIVATION_UNPROVEN; incomplete |
| Corrected positive | 24 | 48 | Zero literal hash mismatches; AMBIGUOUS; incomplete |
| UUID negative | 24 | 48 | Eight EXACT_MISMATCH; incomplete |
| Entropy negative | 24 | 48 | Eight EXACT_MISMATCH; incomplete |

Original has seven compared stages; new runs also compare the untouched returned final manifest, yielding eight. This explains repeated ambiguity counts without inventing additional physical audit events.

Semantic audit correspondence is established by this read-only analysis. Literal audit UUID equality remains false. Native generated-ID differences remain observed. Causal/parent membership is separately checked. **Whole existing proof completeness remains false.** No saved proof receives a new binding or completion flag.

## 9. Exact proposed future boundary — NOT IMPLEMENTED

An evidence-first, typed extension could later be limited to the three supported ownership-route audit producer types:

1. At establishCorrespondence, after successful credential and epoch proofs, derive unique issuance/acceptance anchors from actual event intent, receipt ownership/operation, credential/motorcycle relations and valid lifecycle transition. Never derive roles from fixture labels or UUID order.
2. Collect every original audit observation; verify same-local-ID payload immutability. Do not drop unknown audits or collapse different physical IDs.
3. For each supported action, require exact actor/entity type, typed motorcycle membership, expected before/after keys and complete per-leg producer payload membership. Cross-check all non-reference payload values literally.
4. Require unique forward and reverse candidates within the same paired parent-event scope. Missing, extra, duplicate, conflicting, unsupported or unanchored records retain their explicit obligations; no nth-row fallback.
5. Bind only a paired-transfer audit namespace with original control/query IDs, original literal inequality, full parent evidence, uniqueness and reverse uniqueness. Record id as a supported native-generated field, not a global UUID alias.
6. In the table walker, use only this proven audit namespace for state.audit.id. For credential-creation entity_id, allow the credential namespace **only** under its verified action/type/parent. Completion/acceptance entity_id remains the motorcycle reference. Existing after.credentialId checks must remain typed and evidence-backed.
7. Preserve original timestamps as generated metadata after matching; preserve every row, all payload comparisons, strict receipt hash equality, history order and other contracts. No response sorting or capture transformation.

Potential later test-only modules: replayPresentationCorrespondence.ts (parent-anchored audit proof), replayPresentationCorrespondenceComparison.ts (audit identity/reference dispatch), replayPresentationProof.ts (explicit audit-generated-ID provenance record), plus separately authorized focused tests. Controller and production modules are not part of that boundary.

Before implementation approval, future tests should cover duplicate audit candidates, reverse collisions, missing/extra rows, wrong actor/owner/recipient/motorcycle/credential/action, changed payload/status/expiry, unproved parent, and repeated transfers. Those tests and the extension were **not** implemented or run here.

## 10. Read-only validation and integrity

**12/12 static assertion groups completed PASS; exit 0.** The investigator ran through Node stdin only; no new source/test script was installed. It checked actual saved rows/events/receipts/lifecycle, immutable reuse, forward/reverse uniqueness, literal inequality, producer/schema/historical source evidence, existing model obligations and file integrity.

**Files changed = NONE** for existing files, controller, model, production, tests, migrations and prior evidence. Only new report/evidence outputs were added in l2-audit-adjudication. All **734 existing source/assets** and **250 existing saved evidence files** are SHA-256-identical before/after, including original L2, corrected L2, closed R2 and the aggregate. Full pairs are in EVIDENCE.json; output hashes are in DELIVERY-HASHES.json.

No live run, full suite, L3/L4, Main Version/GitHub, allocation control change, model extension, hash normalization, observation omission or saved-result promotion occurred. The earlier focused runner remains **16 executed / 13 PASS / 3 FAIL, exit 1**.

## 11. Final global gate

**Audit adjudication: A. Proposed extension: NOT IMPLEMENTED.**

**Replay × Presentation remains NOT PASS: original 15 executed / 11 PASS / 4 FAIL.** Original L2/R2 remain FAIL in the untouched aggregate. Old historical preimage validation remains DERIVATION_UNPROVEN; new-run own-preimage evidence does not validate the old digests.

Stopped after this read-only adjudication. A future extension requires separate authorization.

## Appendix A. Exact original audit rows and relations

### original

Capture: artifacts/api-server/test-results/replay-presentation/L2.json

SHA-256: dfe6913e7796229f4413ac7faad58f092e598f45d0a293cfc702416fc9ae096e

Actual issuance operation: transfer-L2-away; issuer: rp-L2-A; acceptance operation: accept-L2-away; recipient: rp-L2-B.

Control credential: a461024f-3940-4416-834d-f1c824fb91ef; query credential: 3aeb99ae-65a9-4449-ba4e-c6a54da8217d.

Issuance receipt control/query: transfer-credential:rp-L2-bike:transfer-L2-away / transfer-credential:rp-L2-bike:transfer-L2-away.

Acceptance receipt control/query: ownership-transfer:a461024f-3940-4416-834d-f1c824fb91ef:accept-L2-away / ownership-transfer:3aeb99ae-65a9-4449-ba4e-c6a54da8217d:accept-L2-away.

New epoch control/query: d85239dd-ccf3-46d9-ab9e-61a1966ec28d / 50bc25a8-fe72-4a16-9e5a-60a37b72fc2f.

| Action | Control audit UUID | Query audit UUID | Forward / reverse | Literal equality |
|---|---|---|---|---|
| TRANSFER_CREDENTIAL_CREATED | b42d2b4e-421f-4ff8-ac94-3656f83a508f | c78dd504-f5a0-4f92-ba55-837776b0760a | 1 / 1 | false |
| OWNERSHIP_ACCEPTED | 4dce0069-b5e2-4611-8fbe-0dcfd8ce971d | fb74a0d1-abdd-41cd-91f8-6a326a82e09c | 1 / 1 | false |
| OWNERSHIP_TRANSFER_COMPLETED | 995a1b43-3d0d-4b97-957e-935ed5bb3361 | 92597ce5-7e96-4b2c-b6d2-584a8617bd53 | 1 / 1 | false |

**Control — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "b42d2b4e-421f-4ff8-ac94-3656f83a508f",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "a461024f-3940-4416-834d-f1c824fb91ef",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-03T18:30:22.690Z",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "created_at": "2026-10-03T17:59:22.929Z"
  },
  {
    "id": "4dce0069-b5e2-4611-8fbe-0dcfd8ce971d",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "a461024f-3940-4416-834d-f1c824fb91ef",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "created_at": "2026-10-03T17:59:22.943Z"
  },
  {
    "id": "995a1b43-3d0d-4b97-957e-935ed5bb3361",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "a461024f-3940-4416-834d-f1c824fb91ef",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "created_at": "2026-10-03T17:59:22.943Z"
  }
]
```

**Query — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "c78dd504-f5a0-4f92-ba55-837776b0760a",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "3aeb99ae-65a9-4449-ba4e-c6a54da8217d",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-03T18:30:22.690Z",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "created_at": "2026-10-03T17:59:24.335Z"
  },
  {
    "id": "92597ce5-7e96-4b2c-b6d2-584a8617bd53",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "3aeb99ae-65a9-4449-ba4e-c6a54da8217d",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "created_at": "2026-10-03T17:59:24.352Z"
  },
  {
    "id": "fb74a0d1-abdd-41cd-91f8-6a326a82e09c",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "3aeb99ae-65a9-4449-ba4e-c6a54da8217d",
      "rahalMotorcycleId": "RAHAL-MC-46E5643870E2C7951401650C43BFA00A"
    },
    "created_at": "2026-10-03T17:59:24.352Z"
  }
]
```

### corrected

Capture: artifacts/api-server/test-results/replay-presentation/l2-allocation-focused/positive.capture.json

SHA-256: 172ef0bd7bb68cf49e61da7507cdbe5f82918621d8deefc06d2768bf75bbdca8

Actual issuance operation: transfer-L2-away; issuer: rp-L2-A; acceptance operation: accept-L2-away; recipient: rp-L2-B.

Control credential: f88917e3-4b66-43e3-a3a6-953e5b973393; query credential: f88917e3-4b66-43e3-a3a6-953e5b973393.

Issuance receipt control/query: transfer-credential:rp-L2-bike:transfer-L2-away / transfer-credential:rp-L2-bike:transfer-L2-away.

Acceptance receipt control/query: ownership-transfer:f88917e3-4b66-43e3-a3a6-953e5b973393:accept-L2-away / ownership-transfer:f88917e3-4b66-43e3-a3a6-953e5b973393:accept-L2-away.

New epoch control/query: 87671ef5-cab4-4814-9759-84e458516a77 / c341df74-1a43-47e0-9747-b22261f758e4.

| Action | Control audit UUID | Query audit UUID | Forward / reverse | Literal equality |
|---|---|---|---|---|
| TRANSFER_CREDENTIAL_CREATED | 044ec007-836b-463a-bb28-244cb7effa3b | 4766f464-3b58-4e18-8e2b-2c93d56f6ae8 | 1 / 1 | false |
| OWNERSHIP_ACCEPTED | 19ddf869-61e3-4792-89cd-937ddaa528d7 | fafd7e6f-2da8-4013-a5bc-51071c430897 | 1 / 1 | false |
| OWNERSHIP_TRANSFER_COMPLETED | c10d57ce-5f07-4a62-971c-c5f674096ff9 | e78005a4-f653-43a9-bc48-1c48322e135b | 1 / 1 | false |

**Control — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "044ec007-836b-463a-bb28-244cb7effa3b",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "f88917e3-4b66-43e3-a3a6-953e5b973393",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-04T01:57:28.340Z",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "created_at": "2026-10-04T01:26:28.661Z"
  },
  {
    "id": "19ddf869-61e3-4792-89cd-937ddaa528d7",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "f88917e3-4b66-43e3-a3a6-953e5b973393",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "created_at": "2026-10-04T01:26:28.683Z"
  },
  {
    "id": "c10d57ce-5f07-4a62-971c-c5f674096ff9",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "f88917e3-4b66-43e3-a3a6-953e5b973393",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "created_at": "2026-10-04T01:26:28.683Z"
  }
]
```

**Query — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "4766f464-3b58-4e18-8e2b-2c93d56f6ae8",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "f88917e3-4b66-43e3-a3a6-953e5b973393",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-04T01:57:28.340Z",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "created_at": "2026-10-04T01:26:30.541Z"
  },
  {
    "id": "e78005a4-f653-43a9-bc48-1c48322e135b",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "f88917e3-4b66-43e3-a3a6-953e5b973393",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "created_at": "2026-10-04T01:26:30.560Z"
  },
  {
    "id": "fafd7e6f-2da8-4013-a5bc-51071c430897",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "f88917e3-4b66-43e3-a3a6-953e5b973393",
      "rahalMotorcycleId": "RAHAL-MC-C704815A94D487CF3CFABDD2EBE12563"
    },
    "created_at": "2026-10-04T01:26:30.560Z"
  }
]
```

### uuid-fault

Capture: artifacts/api-server/test-results/replay-presentation/l2-allocation-focused/query-uuid.capture.json

SHA-256: 47c59efcf90c3a1355548bbd99ed865bcf6fdaa7cb9b0a3fafa360fbdaaa09ac

Actual issuance operation: transfer-L2-away; issuer: rp-L2-A; acceptance operation: accept-L2-away; recipient: rp-L2-B.

Control credential: 2f0a0eaa-6c59-43a8-9d5e-5c45d394e8a1; query credential: bed03c56-9fb6-42ce-a573-f2be7ee67c3a.

Issuance receipt control/query: transfer-credential:rp-L2-bike:transfer-L2-away / transfer-credential:rp-L2-bike:transfer-L2-away.

Acceptance receipt control/query: ownership-transfer:2f0a0eaa-6c59-43a8-9d5e-5c45d394e8a1:accept-L2-away / ownership-transfer:bed03c56-9fb6-42ce-a573-f2be7ee67c3a:accept-L2-away.

New epoch control/query: d762833e-1d14-47a5-b3a7-8e59547b0951 / 63ddfaf2-9419-476e-9c83-8fbf27e89914.

| Action | Control audit UUID | Query audit UUID | Forward / reverse | Literal equality |
|---|---|---|---|---|
| TRANSFER_CREDENTIAL_CREATED | d1240cd7-7b67-490a-b50f-bf2118bcd68c | fb61c5e9-e945-4f08-99e8-c0096d3f87f1 | 1 / 1 | false |
| OWNERSHIP_TRANSFER_COMPLETED | 3f2079e3-6604-4efd-a304-170f38df4de9 | ea5b09b8-2c3e-43d6-8135-465d85326c86 | 1 / 1 | false |
| OWNERSHIP_ACCEPTED | 5f472f40-8d15-4c1d-a9f8-074ed15fc432 | ff5abb4e-18dc-4316-a0ab-455303873d53 | 1 / 1 | false |

**Control — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "d1240cd7-7b67-490a-b50f-bf2118bcd68c",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "2f0a0eaa-6c59-43a8-9d5e-5c45d394e8a1",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-04T01:57:32.171Z",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "created_at": "2026-10-04T01:26:32.463Z"
  },
  {
    "id": "3f2079e3-6604-4efd-a304-170f38df4de9",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "2f0a0eaa-6c59-43a8-9d5e-5c45d394e8a1",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "created_at": "2026-10-04T01:26:32.479Z"
  },
  {
    "id": "5f472f40-8d15-4c1d-a9f8-074ed15fc432",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "2f0a0eaa-6c59-43a8-9d5e-5c45d394e8a1",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "created_at": "2026-10-04T01:26:32.479Z"
  }
]
```

**Query — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "fb61c5e9-e945-4f08-99e8-c0096d3f87f1",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "bed03c56-9fb6-42ce-a573-f2be7ee67c3a",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-04T01:57:32.171Z",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "created_at": "2026-10-04T01:26:33.923Z"
  },
  {
    "id": "ea5b09b8-2c3e-43d6-8135-465d85326c86",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "bed03c56-9fb6-42ce-a573-f2be7ee67c3a",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "created_at": "2026-10-04T01:26:33.941Z"
  },
  {
    "id": "ff5abb4e-18dc-4316-a0ab-455303873d53",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "bed03c56-9fb6-42ce-a573-f2be7ee67c3a",
      "rahalMotorcycleId": "RAHAL-MC-C3CD18B8D1EEB79502894D393A107B86"
    },
    "created_at": "2026-10-04T01:26:33.941Z"
  }
]
```

### entropy-fault

Capture: artifacts/api-server/test-results/replay-presentation/l2-allocation-focused/query-entropy.capture.json

SHA-256: d7fafe888e9dcd6c5b9c637c18217f1acd4dd23f274ea475fe4724de91d25358

Actual issuance operation: transfer-L2-away; issuer: rp-L2-A; acceptance operation: accept-L2-away; recipient: rp-L2-B.

Control credential: 82b69b60-cfba-4814-81d9-4d5adfd09b67; query credential: 82b69b60-cfba-4814-81d9-4d5adfd09b67.

Issuance receipt control/query: transfer-credential:rp-L2-bike:transfer-L2-away / transfer-credential:rp-L2-bike:transfer-L2-away.

Acceptance receipt control/query: ownership-transfer:82b69b60-cfba-4814-81d9-4d5adfd09b67:accept-L2-away / ownership-transfer:82b69b60-cfba-4814-81d9-4d5adfd09b67:accept-L2-away.

New epoch control/query: def20408-4f95-4ee2-bef5-cdb4e7cb1320 / 80a1e282-9817-45b9-b244-ece268df46fb.

| Action | Control audit UUID | Query audit UUID | Forward / reverse | Literal equality |
|---|---|---|---|---|
| TRANSFER_CREDENTIAL_CREATED | 78699dbb-2f03-4814-a939-8f55e000c9c1 | bd79f089-7161-4093-b40f-ab008bf1fd0c | 1 / 1 | false |
| OWNERSHIP_TRANSFER_COMPLETED | aba20599-28e0-48f1-98e3-5d85755cdca3 | d58e8e55-7bdc-401b-917e-148609650d60 | 1 / 1 | false |
| OWNERSHIP_ACCEPTED | f4699d3d-d9df-44ee-b32c-dea8d626cd47 | 8b121a45-496b-4f7e-96e7-d4375e046733 | 1 / 1 | false |

**Control — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "78699dbb-2f03-4814-a939-8f55e000c9c1",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "82b69b60-cfba-4814-81d9-4d5adfd09b67",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-04T01:57:35.316Z",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "created_at": "2026-10-04T01:26:35.573Z"
  },
  {
    "id": "aba20599-28e0-48f1-98e3-5d85755cdca3",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "82b69b60-cfba-4814-81d9-4d5adfd09b67",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "created_at": "2026-10-04T01:26:35.587Z"
  },
  {
    "id": "f4699d3d-d9df-44ee-b32c-dea8d626cd47",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "82b69b60-cfba-4814-81d9-4d5adfd09b67",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "created_at": "2026-10-04T01:26:35.587Z"
  }
]
```

**Query — all three original rows, unchanged; 21 recorded repeated row observations**

```json
[
  {
    "id": "bd79f089-7161-4093-b40f-ab008bf1fd0c",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "TRANSFER_CREDENTIAL_CREATED",
    "entity_type": "motorcycle_transfer_credential",
    "entity_id": "82b69b60-cfba-4814-81d9-4d5adfd09b67",
    "before": null,
    "after": {
      "status": "ACTIVE",
      "expiresAt": "2026-10-04T01:57:35.316Z",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "created_at": "2026-10-04T01:26:37.038Z"
  },
  {
    "id": "8b121a45-496b-4f7e-96e7-d4375e046733",
    "user_id": "rp-L2-B",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_ACCEPTED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": null,
    "after": {
      "credentialId": "82b69b60-cfba-4814-81d9-4d5adfd09b67",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "created_at": "2026-10-04T01:26:37.053Z"
  },
  {
    "id": "d58e8e55-7bdc-401b-917e-148609650d60",
    "user_id": "rp-L2-A",
    "motorcycle_id": "rp-L2-bike",
    "action": "OWNERSHIP_TRANSFER_COMPLETED",
    "entity_type": "motorcycle",
    "entity_id": "rp-L2-bike",
    "before": {
      "ownerId": "rp-L2-A",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "after": {
      "ownerId": "rp-L2-B",
      "credentialId": "82b69b60-cfba-4814-81d9-4d5adfd09b67",
      "rahalMotorcycleId": "RAHAL-MC-BEA9BEC26A39B0BF0C3E2F01C0770F50"
    },
    "created_at": "2026-10-04T01:26:37.053Z"
  }
]
```

## Appendix B. Selected unchanged SHA-256

| Existing file | Before = after SHA-256 |
|---|---|
| artifacts/api-server/src/lib/syncPrimitives.ts | ca534838211bb273efefea513a8442784ca5920df5a538aedadb16192e833d96 |
| artifacts/api-server/src/routes/ownership.ts | 1675f09c0ac61a26e7f7d56805c1e85abf0529b6f805fe3480a231e01564012c |
| artifacts/api-server/src/test/replayPresentationL2Allocation.ts | 29cfececec7a6191cb16c6d82446be5585a64faee1b25071eb1f42d0bb220fd9 |
| artifacts/api-server/src/test/replayPresentationHarness.ts | e4344802eebb0cb1efb8df945d6ed6d95dbf5c4eaf577cb633f79fa782705629 |
| artifacts/api-server/src/test/replayPresentationCorrespondence.ts | 7a1cc1821189531fb72d701bdb2140179a30af4d1952e676bc042018fe35b3dc |
| artifacts/api-server/src/test/replayPresentationCorrespondenceComparison.ts | 8179540d4d0e908ac154e0a9a04a608045bb13a6139f8f43a8f2e9747192f356 |
| artifacts/api-server/src/test/replayPresentationProof.ts | d029dae5dfbb9379830a5a613e2eff55a31d29eaa8946add793d00089a3a3e3f |
| artifacts/api-server/test-results/replay-presentation/L2.json | dfe6913e7796229f4413ac7faad58f092e598f45d0a293cfc702416fc9ae096e |
| artifacts/api-server/test-results/replay-presentation/l2-allocation-focused/runner.json | c1369d14045711a8c7dbcc0b28f1d967b2eda7176b195a12b3ebc600ccf93a74 |
| artifacts/api-server/test-results/replay-presentation/summary.json | 92935fb2cb6911e7d8c64e2029f97eda6ecf92beb3966a3169d59f73ca4f8a7a |
| artifacts/api-server/test-results/replay-presentation/r2-allocation-focused/runner.json | baa2ca4dfbb9ce1179bfbb12ec2833581f49d804aec7a18722c7f0ef17a73aeb |
