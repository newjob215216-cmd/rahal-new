# Canonical fidelity ledger

**Design only. Ledger coverage is explicit; producer fidelity is not closed.**

Authority: `attached_assets/Pasted-RAHAL-HEALTH-V9-FRESHNESS-DESIGN-GAP-CLOSURE-MAX-MODE-P_1791309470170.txt`. Preserve adopted Option B, not the current revision-containing fingerprint.

Source aliases, all repository-relative:

- H: `artifacts/api-server/src/routes/healthIntelligence.ts`.
- M: `artifacts/api-server/src/routes/maintenance.ts`.
- ME: `artifacts/api-server/src/lib/maintenanceEngine.ts`.
- S/I/E: `artifacts/api-server/src/lib/canonicalHealthIdentitySchema.ts`, `canonicalHealthIdentity.ts`, `canonicalHealthIdentityEncoding.ts`.
- G: `artifacts/api-server/src/lib/garageAccess.ts`.
- C: review-only `docs/health-v9-final-temporal-implementation/b/artifacts/api-server/src/`; **not active production**.

The previous source inventory `../FRESHNESS-DEFECT-ANALYSIS.md` sections 3–5 is incorporated for exact loader SQL, timestamp-policy boundaries and current/candidate distinctions. This ledger expands it rather than redefining settled identity.

## Classification and common representation rules

**IMMUTABLE DURING CALCULATION BY CONTRACT (I):** detached server T, version/format, scope and private copied C0, not mutable database rows.
**REQUIRES FINAL RECHECK (R):** source-derived admitted values.
**DERIVED / RECONSTRUCTIBLE (D):** deterministic material rebuilt from protected sources and the same T.
**NOT ACTUALLY CANONICAL (N):** excluded identity values or separate access/context guards.
**UNKNOWN / SOURCE GAP (U):** unresolved producer fidelity prevents admission.

All schema paths below are exhaustive by grouped field enumeration against S:34–92. Each row inherits the following encoding rules unless stated otherwise: optional undefined fields omitted, required missing values rejected, null retained only where the schema permits it, no new default in the serializer, ordered arrays retained without sorting/deduplication, object keys encoded in lexical order. Finite numbers use binary64 encoding; exact decimal mileage uses scale-3 integer coefficient, not Number rounding (E:44–77). Byte equality is required after approved projection; hash equality alone is not proof. These rules are not a claim that active H uses this serializer.

## Canonical field ledger

| Canonical path(s) | Tables/columns, joins and producer | Transformation/default/null/omission/order/conflict behavior | Class |
|---|---|---|---|
| identityFormat, calculationVersion | Server literals, S:70–71/I:6–8 | `health-v9-option-b-1`, `9.0.0`; no client/default/version substitution | I |
| motorcycleId | `motorcycles.id`, M:63–66, authorized owner/nondeleted filter | Exact ID; missing bike denies capture, no placeholder | R |
| ownership.epoch, ownership.startedAt | `motorcycle_ownerships.id,started_at`, H:85–91, motorcycle/owner/CURRENT predicate | Exact epoch and approved path-specific start representation; missing row denies. No Date truncation of raw-query precision. Active S:72 decoded-Date seam and candidate receipt remain a producer gap | R/U |
| utcTimeBucket | Server T, H:143/S:73 | `floor(T/900000)*900000` ISO; exact T remains bound separately. Bucket equality cannot retime stored result | I/D |
| motorcycle.currentMileage | `motorcycles.current_mileage`, M:64, numeric(10,3) schema | Exact scale-3 text to milli-km; no generic revision; null/invalid rejected | R |
| maintenance.currentMileage | Same mileage, H:94 | Number conversion used by unchanged ME; fractional/negative/noninteger triggers ME's insufficient base, not a new rounding rule (ME:217) | D |
| maintenance.status, knowledgeStatus | Facts/conflicts/context/history, ME:204–374 | Base insufficient; explicit conflict before precedence; independent-source disagreement; aggregate item statuses; verified knowledge if selected item provenance supports it. No scores substitute for these fields | D |
| maintenance.items[].ruleId, ruleKey | `manufacturer_facts.id,value_json.ruleKey`; joins `motorcycle_sources` by source_id and versions by source_version_id, M:77–107 | Valid parsed applicable rules only; invalid facts ignored by frozen ME. Source-local latest version, tie smallest fact ID; independent source disagreement fails conflict, not cross-source version override (ME:218–267) | R/D |
| items[].eventKey | Rule + maintenance occurrence summary/prior event key | ME:355–357 next occurrence; one-time prior may retain event key; malformed/gapped/duplicate occurrence produces insufficient item, not invented completion | D |
| items[].item.key,label, action, serviceGroup | Selected `manufacturer_facts.value_json` parsed rule | Item/action required; serviceGroup omitted if absent; category text mapping still uses label/key/group. No new label normalization | R/D |
| items[].dueMileage, dueDate | Rule interval/severe override, prior completed mileage/time or prior `calculation_metadata.interval.dueMileage/dueDate`, ME:315–345 | Completion vs theoretical interval reset; absent interval omits respective due field. Missing required theoretical anchor yields insufficient. Derived dates use producer ISO; source date spelling remains separate | D |
| items[].remainingKm, remainingDays | Due values minus current mileage / days to fixed T, ME:346–347 | Omitted when corresponding due source absent; finite calculator semantics unchanged | D |
| items[].status, warningThreshold, timeWarningThresholdDays | Remaining values and thresholds, ME:348–364 | Due if selected basis reaches zero; overdue when relevant remaining negative; one-time prior completed; approaching thresholds; optional thresholds omitted when none | D |
| items[].dueBasis, nextBy | `value_json.interval.semantics` or interval dimension default, ME:350,358–359 | mileage/time/mileage_or_time defaults from dimensions; EITHER when appropriate; dueBasis absent on some insufficient branches, no serializer fill | D |
| items[].breakIn, oneTime, severeUseApplied, supportedSevereUseConditions | Rule `interval.breakIn/oneTime`, `severeUseAdjustment.conditions`, parsed request severe conditions | Boolean flags, empty supported conditions default; severe interval overrides only under frozen selection. Request detached once, no mutation between phases | D |
| items[].provenance.factId, sourceId, sourceVersionId, sourceChunkId, verificationState | `manufacturer_facts.id,source_id,source_version_id,source_chunk_id,verification_state`, M:102–107 / ME provenance helper | Retain lineage; sourceChunkId nullable/optional; unknown lineage cannot be erased. Source title is excluded identity text | R |
| items[].provenance.applicability.manufacturer, model, modelYear, engineSize, variant, market, language | `manufacturer_facts.applicability`; selection against saved configuration and source tuple M:72–99 | Exact applicability; year numeric encoding; source-side missing dimensions coalesced to UNKNOWN in query; fact JSON keys must match. No request locale substitution | R |
| items[].lastCompletion and maintenance.history[]: id, ruleId, ruleKey, eventKey | `maintenance_records.id,maintenance_rule_id,maintenance_rule_key,maintenance_event_key`, M:144–203 | Per-rule aggregate anchors, not latest-500 display list; rule identifiers nullable/optional. No history default to fabricated actual record; synthetic malformed summary is separately tagged producer outcome | R/D |
| completion.completedMileage, completedAt, verification | `completed_mileage,completed_at,verification`, numeric/legacy JSON anchor construction M:172–203 | Mileage Number; anchor JSON timestamp source spelling; verification optional/nullable. Synthetic missing anchor uses explicit epoch ISO/mileage 0 in loader, not verified service. ME filters invalid date/mileage history for item selection | R/D |
| completion.calculationMetadata.interval.dueMileage, dueDate | `maintenance_records.calculation_metadata.interval` | Admitted absent/null/excluded/value cells. Safe integer mileage and approved source-date grammar; invalid consumed value denies admission; unconsumed opaque content requires dependency proof, not blanket deletion (S:34–41; C liveAdmission:25–51) | R/U |
| completion.calculationMetadata.lineage.sourceId, sourceVersionId, sourceChunkId, historyAnchor | Same JSON metadata root | Retained original lineage strings, nullable only where admitted; no derived-later provenance substitution | R |
| completion.occurrenceSummary.legacyCount, numericCount, numericDistinct, numericMin, numericMax, malformedCount, duplicateCount | All records matching selected rule key, M CTE:144–203 | SQL counts/min/max/difference; optional min/max when absent; malformed/gapped/duplicate summary retained. Complete all-record population required beyond display cap | R/D |
| maintenance.nextMaintenance | ME ordered items, first item, ME:371–374 | Same entire item/lastCompletion/provenance schema, not a second independent projection; omitted if absent | D |
| maintenance.breakIn.active, endpointMileage, eventKey | First break-in item before presentation ordering; ME:369–374 | active false base; endpoint/event optional; no nonexistent break-in evidence invented | D |
| maintenance.warningThresholds[] | ME:1,205–206 default [500,250,125,50] | Positive integers descending; no client Health override in H | I/D |
| maintenance.conflicts[].conflictId,factId,conflictingFactId,conflictType,status | `manufacturer_fact_conflicts` IDs/type/status, M:108–134, joins both facts/sources/versions | OPEN/ACKNOWLEDGED and exact applicability, ordered conflict ID, limit 24; absent array when empty in ME base. Conflicts checked before source precedence | R |
| maintenance.discrepancies[].ruleKey,factId,conflictingFactId,sourceId,conflictingSourceId,sourceVersionId,conflictingSourceVersionId,type | ME:236–262 selected independent rules/fact lineage | Derived first detected semantic disagreement, constant type; optional array, not a database conflict record | D |
| safeEvidence[].id, sourceKey,category,provenance,health | H:103–120,140: schedule rule key, completion rule key, direct maintenance record ID, coverage constant | Schedule 20/45/65/90/78 by status; component completion 85; service 80; coverage 60. Provenance mapping H:24–29; unknown maps UNKNOWN. Insufficient/conflicting schedule items omitted. No authority from OCR tier alone | R/D |
| safeEvidence[].recordedAt,recordedMileage | Completion anchor fields or direct service `maintenance_records.completed_at,completed_mileage`, H:113,115–120 | Schedule/coverage omit both; direct service Number mileage; path-specific timestamp identity. Direct raw-query vs decoded-Date producer remains U | R/U |
| safeHistory[] | `motorcycle_history_events.event_type`, H:125–131 | Non-tombstoned and no same-bike correction row; created_at/ID descending, top 200. Keep ordered strings; no deduplication; corrections outside returned set can affect membership | R |

## Selection, deduplication and noncanonical guards

M limits catalog facts to 200, version descending/fact ID ascending. Both fact applicability and active source/version context must match saved configuration. ME independently validates rules; source-local latest version/tie selection and independent-source conflict comparison occur before item ordering. ME:117–135 orders by status, warning band, basis, distance/time, ruleKey/eventKey. Completion selection uses timestamp/ID tie-breaks and occurrence integrity. Preserve these orders in C0/C*; sorting canonical arrays anew is not allowed.

H's canonical safe-evidence projection is pre-calculator evidence. Calculator sourceKey deduplication is numerical behavior, **not permission to deduplicate canonical arrays**. Direct services use latest 500 ordered completed_at/ID; completion evidence and service evidence have distinct source keys. DAMAGE/INCIDENT warnings and uncertainty are reconstructible from safeHistory. No document presence implies physical condition.

| Separate value | Classification / rule |
|---|---|
| Generic motorcycle revision, photo/nickname/private captions, source title | N; no independent Option B authority |
| Full raw maintenance metadata, performedWork and excluded audit annotations | N as independent identity; retain history, enforce consumed-anchor/lineage proof |
| Current owner/deleted state, garage classification, subscriptions/entitlements, other owner bikes | N as numerical identity, **mandatory final access recheck** through G:35–129; current wall-clock expiry separate from fixed T |
| configuration_id and saved tuple, severe request context | N as additional invented root identity members; explicit detached scope/admission guards plus canonical derived applicability. Do not bypass checking when no facts exist |
| Full numerical evidence flags, warnings, uncertaintyEvents | D from frozen H rules; retain original detached numerical input, do not reconstruct it from safeEvidence alone |
| Component instances/wear profiles, raw document names/paths, AI prose | N for present frozen H; indirect factual mutation is covered separately |

## C0/C* conclusion

Active H:174 captures no immutable admitted C0. It calculates and returns result plus legacy fingerprint. C* can in principle repeat the same source set at fixed T, but only after complete protection and admissible producer proof.

**Concrete U:** C executor `protectedFrameReceipt` (around lines 100–115) requires `completion.completedAt` and original direct-query timestamps to be Dates, while the adopted raw-query timestamp boundary requires preserving proven captured strings. C liveAdmission:118–126 still declares decoded-date proof. Active S:72,89 is also a nonactivating older decoded-Date seam. This is an integration contradiction, not grounds to reopen approved timestamp policy. An explicit matching producer/receipt/serializer plan is still needed. Therefore enumeration is complete at schema-field level but end-to-end canonical fidelity is **not proved complete**.

```text
Health V9 = OPEN
Freshness defect = OPEN
Population = STOPPED
Catalog = NOT STARTED
Final adversarial = NOT STARTED
H5 = NOT STARTED
Provider selection = NOT FINAL
Provisioning = NOT AUTHORIZED
DESIGN INSUFFICIENT — MORE DESIGN REQUIRED
```
