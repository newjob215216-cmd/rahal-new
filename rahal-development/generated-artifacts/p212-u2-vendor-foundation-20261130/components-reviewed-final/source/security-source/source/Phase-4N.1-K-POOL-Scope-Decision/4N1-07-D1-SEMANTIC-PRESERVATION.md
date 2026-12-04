SCOPE DECISION · READ-ONLY · NO IMPLEMENTATION · NO QUALIFICATION

# D1 semantic preservation

## Fixed, not reopened

The retained contract is `Phase-4K.1-D1-Contract-Correction/4K1-01-K-POOL-01-CONTRACT.md`, with source review in `Phase-4M.1-D1-Source-Review/4M1-05-FINAL-TRANSACTION-AND-REPLAY.md` and `4M1-07-OUT-OF-SCOPE-AND-DOMAIN-PRESERVATION.md`. The new evidence contradicts shared-client disposition safety, not A1, C2/C3, the released-probe exception or the unchanged fresh-domain suffix.

| Fixed semantic | Future disposition boundary must preserve |
|---|---|
| A1 initial historical replay | Matching retained receipt from the original probe remains terminal. No subsequent O/current bike/session/epoch/ownership check is introduced. Original route-specific denial precedence remains. |
| Approved D1 exception | INSERT-confirmed NEW, domain-free probe fully rolls back before final. Accept loss of provisional priority, peer same/different-hash win and later statement-time observations. Never commit the placeholder. |
| Final O before I | One new transaction acquires existing O, then independently arbitrates unchanged I, then replays/mismatches or runs original fresh suffix. Final O may fail before discovery of late replay/mismatch, as approved. |
| C2/C3 | Clean account recreation follows actual new-user insertion/commit. Never restore old receipts, ownership, history, private data or Health authority. |
| UNKNOWN terminal | No late success/cleanup event restarts probe/final or retries domain work. Ambiguous COMMIT cannot be treated as no-op failure. |
| Request-local values | Preserve frozen body/hash/key/generated legacy ID/recordedAt and private abort identity. Do not regenerate between transactions. |
| Fresh-domain suffix | Same live facts, SQL predicates, ordering, writes, receipt-response update and atomic completion. No caching of fresh facts across probe release. |
| Keys and schema | No key/namespace/epoch change, generation field or new tombstone. |
| Health separation | No U/I coordination, calculator/fingerprint/history/snapshot changes or new Health authority. D4 separate, H5 unauthorized. |
| Optional/legacy paths | No-I optional path remains one transaction. Existing earlier committed legacy preflight is unchanged and receives no safety certification by inference. |
| Activation boundary | EX10 old-request/old-transaction admission fence and authoritative drain remain unwaived; this review does not implement them. |

## Five prospective integration points

Paths below are under `artifacts/api-server/src/routes/`.

| Callback | Transaction closure | Probe cut | Current route error/final boundary |
|---|---|---|---|
| Sync mutate | `sync.ts:153` | `:200` | `:531–532` |
| Sync clear | `sync.ts:558` | `:567` | `:604–605` |
| Raw ride | `ride.ts:143` | `:154` | `:487–488` |
| Motorcycle create | `garage.ts:302` | `:314` | `:432–433` |
| Actual legacy ride create | `garage.ts:890` | `:902` | `:946–947` |

Only the invocation's exact private abort can permit final, and only after the executor has completed clean rollback **and safe disposition**. A rollback/disposition failure must not escape as that private identity. Successful historical replay returns its original value; receipt conflict/validation errors keep existing mapping when safely terminated. No new public marker is proposed.

The five fresh-domain blocks were previously source-compared and recorded byte-identical in `4M1-07:13–26`. This phase verifies the whole three-route hashes are unchanged; it does not rerun those tests or claim new native atomicity evidence.

## Required future semantic checks

Later authorized review/qualification must verify:

* initial committed-hit replay skips final and O; final-match replay correctly retains O;
* same-key peer match/mismatch, owner acquisition failure, redaction/deletion observations and clean recreation;
* no committed probe placeholder and no domain/Y writes in NEW probe;
* final insertion evidence is independent of provisional NEW;
* failed BEGIN never invokes a callback and does not leak a lease;
* failed/unproven rollback cannot release a reusable client or permit final;
* planned Symbol survives only clean rollback/disposition; ordinary errors cannot imitate it;
* ambiguous COMMIT/disposition does not produce a duplicate fresh attempt;
* normal error/value/date/hash/legacy behavior and no-I branch remain intact;
* no new Health, subscription, AI, current-ownership or delivery-time authority.

These are preservation criteria, **not tests added or run**. PI-01–PI-10 remain BLOCKED.

## Unchanged status

D1 implementation = COMPLETE  
Source review = A  
K-POOL-01 = FAIL  
PI-01–PI-10 = BLOCKED  
D1 qualification = INCOMPLETE  
Activation = NOT AUTHORIZED  
Health = OPEN  
H5 = NOT AUTHORIZED
