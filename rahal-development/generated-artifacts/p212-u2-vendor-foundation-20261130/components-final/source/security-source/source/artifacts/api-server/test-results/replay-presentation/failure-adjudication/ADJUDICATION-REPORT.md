# Health V9 — Replay × Presentation: failure adjudication only

## Result and scope

**Replay × Presentation is NOT PASS.**

The saved bounded run remains unchanged: 15 executed scenarios; **11 PASS,
4 FAIL, 0 BLOCKED, 0 ADJUDICATION_REQUIRED**; runner exit **1**, duration
**49.83 seconds**. “Executed” does not mean that the four failed paired
comparisons completed successfully.

This report adjudicates only **R2, L2, L3 and L4**, using the complete saved
control/query manifests, responses, receipts, calculation inputs, Health/history
payloads and production paths. No scenario, calculation, migration or validation
suite was rerun during adjudication. No code, harness, comparator, oracle,
fixture, schema, configuration, Main Version, deployment or GitHub change was made.
Only report/evidence files were added.

| Failure | Classification of the reported deviation | Confidence | Production change established as necessary? |
|---|---|---|---|
| R2 | **C — test oracle / correspondence mapping defect**: equal-time history rows compared by array position despite independent UUID tie-breaks | High | No |
| L2 | **B — valid presentation-independent generated-ID difference not covered by the approved comparator**: composite receipt ID embeds an already-mapped credential UUID | High | No |
| L3 | **C — test oracle / correspondence mapping defect**: returned-A epoch incorrectly paired with retired-B epoch | High | No |
| L4 | **B — valid presentation-independent generated-ID difference not covered by the approved comparator**: independently issued non-UUID public passport IDs | High | No |

These are classifications of the **four specific deviations**, not retroactive
PASS results. No classification A product failure or D execution/fixture failure
is established by these deviations. Further unequal fields are discussed below;
they must not be silently normalized.

## Evidence and applicable contract

Paths below are workspace-relative. Original evidence remains under
`artifacts/api-server/test-results/replay-presentation/`.

The appendix, **`EVIDENCE.json` in this report's directory**, contains complete
unmodified copies of all four original scenario records, including every
execution event and manifest—not just the assertion lines. It additionally
indexes paired stages, exact surrounding rows and R2 history checks.

| Source | SHA-256 | Complete manifests reviewed |
|---|---|---:|
| `R2.json` | `365f429fe6d9d4fdde599cdb90d1f033aa69865299b23b77b3ca16455938b1cd` | 22 |
| `L2.json` | `dfe6913e7796229f4413ac7faad58f092e598f45d0a293cfc702416fc9ae096e` | 16 |
| `L3.json` | `4c4c39966e68c2e11dfa4ba294094619c689738e0a2f46da4d29b95e18661322` | 28 |
| `L4.json` | `250afd100cb11acc30c33e01db49c417bbd155c18e578ccadf23051551183146` | 16 |

At every corresponding stage, recorded calculator inputs and full current Health
responses are exactly equal between legs, and every captured table has equal
row counts. Full history responses are also exactly equal throughout L2/L3/L4.
R2's full history responses differ in order; their complete snapshot payload
multisets are equal in each create/update/delete phase, including categories,
all fields and multiplicity. These read-only observations are not substitute
oracles or new scenario executions.

The authorized-execution brief, lines 152–159, requires identifiers/timestamps
to remain exact unless correspondence is explicitly defined, and generated
identifiers to be controlled or explicitly related. The tested comparator
implements bare UUID-v4 correspondence and explicit snapshot/category identity
joins; API history and other arrays remain positional:
`artifacts/api-server/src/test/replayPresentationComparison.ts:12–21,43–66`.

The presentation query in the run is:

```text
?locale=ar&formattingLocale=tr&timezone=Europe/Istanbul&displayUnit=mi&displayCurrency=TRY
```

None of those fields may change numeric Health coverage, receipt authority,
ownership, epochs, immutable identity or business intent. This is distinct from
permitted presentation formatting. The current code derives sync hashes from
the JSON body, not these query fields; transfer/registration requests described
below carry **no such query in either leg**.

## 1. R2 — history `evidenceCoverage`

### Exact values and surrounding records

Failure:
`$.phases[0].manifest.history.body.snapshots[0].evidenceCoverage`.

**Control: `0`. Query: `3`.** The error prints query-as-actual (“expected 3”)
against control-as-expected (“equal 0”).

Both public rows have:

```text
motorcycleId: rp-R2-bike
calculatedAt: 2026-10-03 18:00:08.609+00
calculationVersion: 9.0.0
overallScore: null
overallStatus: INSUFFICIENT_EVIDENCE
confidence: 0
warnings: []
negativeFactors: []
missingEvidence: [NO_MEANINGFUL_EVIDENCE]
```

Control position 0 is the **no-service baseline**: coverage 0, no positive
factors, all category coverages 0. Query position 0 is the **post-create service
snapshot**: coverage 3, positive factors `SERVICE_HISTORY_RECORDED` and
`EVIDENCE_COVERAGE_PRESENT`, `service_history` coverage 17/count 1/confidence 25
and `evidence_coverage` coverage 27/count 1/confidence 40. All other category
coverages are 0. The complete public DTOs, including all ten category records,
are preserved at `cases.R2.firstFailureDTOs` in the appendix.

Their actual private snapshot identities are:

| Semantic snapshot | Control ID | Query ID | Exact fingerprint | Coverage |
|---|---|---|---|---:|
| Baseline, no maintenance record | `f68d2fa0-8221-4418-af07-d7a501159cf6` | `c802b783-15d9-4196-9369-4fe4bd5a551e` | `8a0aba7b916963410cec3b5a9ce64836ea247bca7a555bce2e748205a12713b7` | 0 |
| After service creation | `e04aca93-2b4f-464c-af86-3642680e25f2` | `ce8e5c88-7d85-4249-96c2-8268bd220c08` | `ee228c084792cad7a4d86529d0a900d4ff75548153cabb9e7e17fdc41c93feef` | 3 |

Both have ownership epoch `acae5bd9-0f20-4de3-8d15-7acaad903d03`,
ownership start `2026-10-03T17:59:08.563Z`, and calculation time
`2026-10-03T18:00:08.609Z`.

They are **different semantic records at position 0**, not the same snapshot
with changed coverage. The proper baseline-to-baseline and create-to-create
fingerprints, values and complete public payloads match.

### Trace and source

Coverage is **authoritative calculated/persisted Health evidence coverage**,
not a presentation-derived number:

1. `maintenance_records` supplies service ID, completion mileage/date and
   verification; the adapter creates `service_history` evidence
   (`healthIntelligence.ts:115–120`). The actual service is
   `rp-R2-bike-service`, mileage 900, date `2026-09-01T12:00:00.000Z`,
   verification `owner_recorded`, provider `Owner`, notes `create`.
2. Verification maps to `OWNER_REPORTED` (`healthIntelligence.ts:24–29`);
   a synthetic system coverage evidence item is added when evidence exists
   (`:140`).
3. Category coverage uses provenance weight, recency/mileage decay and
   corroboration, capped at 90 (`healthEngine.ts:129–157`).
4. Overall coverage is the category-weighted mean with uncertainty penalty
   and rounding (`healthEngine.ts:169–171`). Here:
   `(17 × 8 + 27 × 5) / 100 = 2.71`, rounded to **3**; no-service coverage is 0.
5. Coverage is persisted as `health_snapshots.evidence_coverage`
   (`healthIntelligence.ts:197–198`), then returned numerically by `dto`
   (`:56–66`).
6. The history endpoint sorts **`calculated_at DESC, id DESC`**
   (`:333–339`). Public DTOs hide snapshot IDs/fingerprints.

The fixture holds one calculation time across the phases. Consequently both
create-phase snapshots tie on `calculated_at`; random UUID order decides which
DTO is position 0:

```text
control: f68d... > e04a... => [baseline 0, create 3]
query:   ce8e... > c802... => [create 3, baseline 0]
```

This exactly explains the observed assertion. Native `created_at` is not this
endpoint's tie-break.

All three phase fingerprint sets match. Complete phase-history payload
multisets match, without omitting any field or duplicate. Current Health
coverage matches as **create 3 / update 3 / delete 0**. Create/update/delete
receipt revisions are 1/2/3 with matching request hashes in both legs:

```text
create d21d2975d35eee842c77d06fa45b07c7df5b4e6ba5d40a5276754fc8d856a061
update e9d17a293704346c6227b605347bee085f0e45e0c794e4ac0e820c7c6a77cff1
delete 0d1170f60f5beecc7a7d454c0128d6a2c41e57d69eb534ab200542f8c86b6e1d
```

### Adjudication

**C, high confidence.** Coverage equality is required **for the corresponding
snapshot**, and is satisfied here. Locale, formatting locale, timezone, units
and currency cannot legally change it. An arbitrary position-based equality
between baseline and post-create snapshots is not evidence of a coverage defect.

There is still a real **cross-leg ordered-response difference**, and the current
approved oracle rejects it. This report does not relax that oracle or declare
R2 PASS. A future approved harness approach must preserve ordered history and
all meaningful fields—for example by deterministically controlling snapshot
generation/tie order. If cross-installation tie ordering is instead desired as
a product guarantee, that is a separate contract decision, not a demonstrated
numeric-coverage fix. **No production change is established as necessary;
harness/fixture correspondence work would be required for closure.**

## 2. L2 — composite transfer receipt operation ID

### Exact values and surrounding row

At `$.state.sync_operations[2].operation_id`:

```text
control:
ownership-transfer:a461024f-3940-4416-834d-f1c824fb91ef:accept-L2-away

query:
ownership-transfer:3aeb99ae-65a9-4449-ba4e-c6a54da8217d:accept-L2-away
```

Both rows have owner `rp-L2-B`, status `applied`, and response:
`COMPLETED`, revision 2, motorcycle `rp-L2-bike`, Honda CB 2020, nickname null,
passport `RAHAL-MC-46E5643870E2C7951401650C43BFA00A`.
Their response credential IDs are respectively the embedded UUIDs above.

Other exact row fields:

| Field | Control | Query |
|---|---|---|
| `created_at` | `2026-10-03T17:59:22.943Z` | `2026-10-03T17:59:24.352Z` |
| `request_hash` | `e61c9c4cab932a3d5eca388342067d01841867fce99c260e85e72339b167e373` | `a4ce0ec40447cadff4a70a2afb82f0ac14599d2822930876be1f5464638a35bd` |

Complete rows are in `cases.L2.firstFailureSurroundingRows`.

### Semantic identity and production path

Both are the successful **A→B transfer confirmation for `rp-L2-bike`**,
recipient `rp-L2-B`, client operation `accept-L2-away`, revision 1→2.

`replayPresentationHarness.ts:158–163` calls actual credential issuance and
confirmation routes. Neither request carries Q in either leg. Issuance is
201 and confirmation 200, with valid corresponding credential IDs and identical
motorcycle identity/revision outcomes.

Credential issuance allocates `randomUUID()` (`routes/ownership.ts:263`).
Confirmation constructs the persisted receipt key as
`ownership-transfer:${credentialId}:${operationId}`, and hashes a body containing
credential ID plus credential hash (`ownership.ts:410–418`). It claims and saves
that receipt at `:464–465,530–531`.

The differing key is therefore **server-derived and persisted authoritative
receipt identity**, not a presentation string and not the queued business
operation ID.

### Existing correspondence and limits

Saved comparator evidence already explicitly binds:

```text
$.state.sync_operations[1].response.credentialId
a461024f-3940-4416-834d-f1c824fb91ef
  ↔ 3aeb99ae-65a9-4449-ba4e-c6a54da8217d
```

Thus these identifiers **do correspond through an already-recorded approved
bare-UUID mapping**. But the composite string is not a bare UUID, so
`replayPresentationComparison.ts:43–44,78` does not reuse that mapping inside it.
It instead requires literal string equality.

Importantly, the differing `request_hash` is **also real**: each fork creates
different credential inputs. It is not a locale effect and cannot be declared
equal merely because the operations occupy equivalent lifecycle roles.
The receipt hash preimage includes those credential inputs; no arbitrary
hash correspondence is approved.

The previous owner ends with Health/history 404 in both legs. Existing schedule
receipt replays succeed with and without Q, and the queued new operation is
rejected `NOT_FOUND`, 409, in both legs.

### Adjudication

**B, high confidence.** Locale/formatting/timezone/unit/currency cannot legally
affect this authority key. Exact replay equality **within a leg for the same
receipt** remains required and passed. Across independently generated transfer
credentials, the authorized generated-ID exception needs explicit composition
handling; the tested comparator does not supply it.

**No production change is required by this deviation. A separately approved
harness change is needed** to control generated credential inputs or explicitly
handle the proven derived receipt relationship, while retaining identity,
preimage/hash and replay checks. Fixing only the receipt string would not
establish closure because the next opaque hash difference remains.

## 3. L3 — returned-A epoch compared with retired-B epoch

### Exact values and surrounding rows

At `$.state.motorcycle_ownerships[1].owner_id`:

**Control: `rp-L3-A`. Query: `rp-L3-B`.**

| Field | Control row at index 1 | Query row at index 1 |
|---|---|---|
| `id` | `760c3431-1f8e-479b-ab7c-036cb0cf72c2` | `99a9ef28-b748-4d33-9ef3-f7d46bb6c27e` |
| `motorcycle_id` | `rp-L3-bike` | `rp-L3-bike` |
| `owner_id` | `rp-L3-A` | `rp-L3-B` |
| `status` | `CURRENT` | `HISTORICAL` |
| `started_at` | `2026-10-03T18:00:25.690Z` | `2026-10-03T18:00:25.690Z` |
| `ended_at` | null | `2026-10-03T18:00:25.690Z` |
| `created_at` | `2026-10-03T17:59:26.156Z` | `2026-10-03T17:59:27.643Z` |
| `updated_at` | `2026-10-03T17:59:26.156Z` | `2026-10-03T18:00:25.690Z` |

They are **not corresponding lifecycle records**.

### Complete A→B→A sequence

Let `T = 2026-10-03T18:00:25.690Z`. Both legs hold this transition time fixed.
Let `S = 2026-10-03T17:59:25.678Z`, the original ownership start.

| Epoch role | Control epoch | Query epoch | Final owner/status | Authoritative interval |
|---|---|---|---|---|
| Original A | `63758019-57ea-4fac-9385-84b0fb2101e4` | same | A / HISTORICAL | S→T |
| Transferred B | `c655f89a-dc56-45d2-8b9d-0d3877d67491` | `99a9ef28-b748-4d33-9ef3-f7d46bb6c27e` | B / HISTORICAL | T→T |
| Returned A, fresh epoch | `760c3431-1f8e-479b-ab7c-036cb0cf72c2` | `ce12f10b-80ef-4971-8072-5c9ed1602626` | A / CURRENT | T→null |

Stage evidence in both legs:

1. **Baseline:** `motorcycles.owner_id=rp-L3-A`, revision 1; original A epoch
   CURRENT; Health/history 200.
2. **A→B:** issuance 201 / confirmation 200; revision 2, motorcycle owner B;
   original A epoch retires at T, fresh B epoch starts at T. Previous owner A's
   Health/history are 404. Pending original-owner command rejects `NOT_FOUND`,
   409; prior receipt still replays exactly.
3. **B→A:** issuance 201 / confirmation 200; revision 3, owner A; B epoch retires
   at T, a **new A epoch**, not the original, starts at T. Health/history return
   200. The stale new command rejects `REVISION_CONFLICT`, 409; previous receipt
   still replays exactly.
4. **Final:** one CURRENT A epoch in each leg, motorcycle owner A, revision 3,
   passport `RAHAL-MC-3C9D414E35BF231CF63C9D0C1E2E00C4`.

The zero-duration B interval is caused by the fixed fixture clock; it occurs
identically in both legs, not as a lifecycle divergence.

### Source and incorrect correspondence

The real transfer path retires the previous epoch and inserts a fresh
`randomUUID()` epoch (`ownership.ts:466–469`), then updates motorcycle ownership
and records revision/transfer outcome (`:516–530`).

Manifest ownership rows are sorted **by `id`**
(`replayPresentationHarness.ts:118–120`). The comparator handles this array
positionally (`replayPresentationComparison.ts:64–66`), and binds an encountered
UUID before verifying the row's owner/status (`:43–44`).

The saved erroneous mapping is:

```text
$.state.motorcycle_ownerships[1].id
760c3431-1f8e-479b-ab7c-036cb0cf72c2  ↔ 99a9ef28-b748-4d33-9ef3-f7d46bb6c27e
```

It maps **control returned-A** to **query retired-B** purely because both sort
to index 1. The correct lifecycle-role relations are:

```text
original A: 63758019... ↔ 63758019...
transferred B: c655f89a... ↔ 99a9ef28...
returned A: 760c3431... ↔ ce12f10b...
```

### Important additional boundary

Ownership rows are generated but persisted **authoritative epoch/owner facts**;
no presentation dimension may alter owner or epoch. Equality is required between
the corresponding epochs, not arbitrary sorted positions.

The two new returned epochs also produce legitimately different persisted
Health fingerprints:

```text
control returned epoch:
5615e549bd1b198fe365a0f5ef366fab1e729a00e9523f2fa159577659497c68

query returned epoch:
c67609e2befeaf0f226b986f2c46a86c20351661d9d59cdf54a6ae36ac8186f1
```

`healthIntelligence.ts:149–159` includes the **literal ownership epoch** in
the fingerprint preimage. Correcting the ownership-row correspondence would
not make these opaque fingerprints equal. Full public Health/history and
recorded calculator inputs are nevertheless identical at corresponding stages.
Historical snapshots remain bound to their original epochs in each leg.

### Adjudication

**C, high confidence.** The specific owner mismatch is incorrect row
correspondence, not a real A→B→A divergence. The database and transition responses
show the same lifecycle and final active owner.

**No production change is demonstrated as necessary. Harness work would be
required** for semantic epoch correspondence and controlled generation where
literal authority identifiers enter fingerprints or transfer hashes. Neither
historical epochs nor fingerprints should be rewritten, dropped or assigned
arbitrary aliases. Fixing just the row ordering would not close L3.

## 4. L4 — independently issued public motorcycle identity

### Exact values and surrounding record

At `$.state.sync_changes[2].payload.rahalMotorcycleId`:

```text
control: RAHAL-MC-C2B01A5F3F65FD5D2266905D68C9030D
query:   RAHAL-MC-55F5930BF2DF3780B9566B041EDD09EB
```

Both complete sync rows have:

```text
cursor: "3"
owner_id: rp-L4-A
entity_type: motorcycle
entity_id: rp-L4-bike-subscription
operation: upsert
revision: 1
```

Both payloads identify the same **semantic fixture slot**: private ID
`rp-L4-bike-subscription`, owner A, Honda CB 2020, configuration
`test-catalog-honda-cb-2020`, identityType CATALOG, currentMileage `"1000.000"`,
garageAccessType SUBSCRIPTION_ONLY, revision 1, status ready.
Variant/market/language/engineSize are UNKNOWN; optional VIN/color/image/name/
description/plate/delete/purge fields are null.

Payload `createdAt`/`updatedAt` and row `created_at` are
`2026-10-03T17:59:29.480Z` in control versus
`2026-10-03T17:59:31.030Z` in query. The full payloads and all fields are preserved
at `cases.L4.firstFailureSurroundingRows`.

The same public identity in each leg is also present in its actual motorcycle
creation response and persisted secondary motorcycle row in
`after-entitlement-expiry`. It is not invented by the sync payload.

### Exact production path and lifecycle evidence

L4 creates a Plus entitlement and the **secondary motorcycle inside each
independent control/query leg**, after the common checkpoint
(`replayPresentation.integration.test.ts:131–146`). Both registrations use
`POST /motorcycles` without Q and return 201.

`routes/garage.ts:356–370` calls `insertMotorcycleWithIdentity`.
`lib/motorcycleIdentity.ts:4–9` defines the non-UUID public identity pattern and
generates `RAHAL-MC-${randomBytes(16).toString("hex").toUpperCase()}`.
The helper reserves and persists the generated identity (`:40–54`).
Garage records the created row in sync (`garage.ts:420`), and
`syncPrimitives.ts:39–55` persists that same payload in sync entity/change rows.

These are **independent allocations**, not a changed passport on one existing
motorcycle. Both are valid-format, server-generated, persisted authoritative,
immutable public identities. The primary motorcycle's public ID remains the
same in both legs:
`RAHAL-MC-FBC9206F3F44C3B9EF627C5218777BF3`.

In both legs, the secondary bike's entitlement expires; its Health/history
requests return 423, previous schedule receipt replays with and without Q, and
the new pending operation rejects `GARAGE_MOTORCYCLE_LOCKED`, 423. Final primary
Health/history are exactly equal.

### Existing rule and adjudication

Locale/formatting/timezone/unit/currency cannot legally alter this immutable
identity. Within each allocated entity, payload/response/row identity must
remain exact and consistent, and the saved evidence shows that consistency.

The tested bare-UUID rule **does not cover `RAHAL-MC-<32 hex>`**, and no passport
correspondence is established before this failure. The same private fixture key
and creation role establish a semantic relationship for adjudication; they do
not retroactively authorize treating two public identities as literally equal.

**B, high confidence. No production change is required by this deviation.**
Future closure would require separately approved deterministic identity
allocation or explicit semantic passport correspondence, retaining per-entity
immutability, reservation/identity checks, all payload fields and counts.
Simply ignoring `rahalMotorcycleId` would weaken the oracle and is not allowed.

## Uncovered scope and final gate

- No failed scenario is promoted to PASS. The raw 11/4/0/0 result remains intact.
- Each paired comparator stopped at its first assertion failure. Fields after
  that point did not complete the approved paired assertions.
- L2 includes different credential-bound request hashes; L3 additionally
  includes different epoch-bound Health fingerprints. These are real recorded
  differences with explainable generated inputs, not approved hash aliases.
- R2 history ordering remains unequal under the tested ordered-response oracle,
  even though all corresponding Health payloads and fingerprints match.
- This adjudication does not certify a new comparator, deterministic fixture,
  lifecycle generator or altered tie-break policy. None was implemented.
- No repair, further scenario execution or other Health work was performed.
  The private test cluster was already stopped; port 55439 returned no response.
  All 13 validated harness source hashes still match.

**Adjudication complete. Replay × Presentation remains NOT PASS. Stop here.**