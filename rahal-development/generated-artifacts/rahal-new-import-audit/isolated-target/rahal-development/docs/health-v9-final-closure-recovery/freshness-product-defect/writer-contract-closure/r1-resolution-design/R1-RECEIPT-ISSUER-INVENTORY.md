# Phase 4D — receipt issuer inventory

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Scope and evidence

Locations below are relative to `artifacts/api-server/src/` unless a workspace path is supplied. This inventory rechecks current source, rather than adopting H4's acquisition summaries as facts. Mounted routes are established by `routes/index.ts:32–62`; scheduled workers by `index.ts:32–99`; executable utilities by the API package scripts and their source guards. No executable was invoked.

Class A = required application writer; B = proven not to mutate V9 material in isolation, but potentially a graph dependency; C = unknown/unproven enabled writer, which would block completion; D = isolated test/development compatibility executable; E = migration/repair; F = external/provider; G = documentary. **A does not mean safe.** A mounted compatibility HTTP route is not D merely because its clients are legacy.

`I(u,k)` is the shared uniqueness resource of `sync_operations(owner_id,operation_id)`. Its schema is `lib/db/src/schema/rahal.ts:262–271`: user FK, owner/operation unique index, no motorcycle FK, no epoch in the key. The sync helper explicitly supports both physical generations with/without `operation_hash` (`routes/sync.ts:69–101`). That probe is a read, not an owner boundary. The shared `requestHash` helper uses recursive canonical JSON (`lib/syncPrimitives.ts:4–12`); ownership instead hashes its locally constructed receipt body with ordinary `JSON.stringify` (`routes/ownership.ts:39–58`). Preserve that distinction.

`O(u)` includes owner-state INSERT/unique/user-FK initialization followed by owner row FOR UPDATE. `lockSyncOwner` delegates to `lockGarageOwner` (`routes/garage.ts:82–84`; `lib/garageAccess.ts:178–181`). An owner lock taken in a prior transaction is not retained in the next one.

All route transaction locks below end at COMMIT/ROLLBACK. A matching replay returns through that transaction; a mismatch throws and rolls it back. Unless noted, authenticated identity supplies the owner; a caller cannot choose another owner's I key.

## Every shared-I claim family

| Source / route or function; class and capability | Key origin and normalization; maintenance-key equality | Transaction, first acquisition, O position, later resources | Cross-owner / transfer / replay and invocation |
|---|---|---|---|
| `sync.ts:135–198,209–515` POST `/sync/mutate`; A, mounted serving route | Caller raw nonempty string ≤256, no trim or reserved-prefix filter; **can equal** maintenance's complete key | Tx at 152: denial/authority checks and nonlocking reads → I INSERT → replay → O init/FOR UPDATE → clearEpoch check → dispatch P/M/ride/evidence/sync. I unique and U FK; children have P/source/record uniqueness/FKs | One authenticated owner; transfer can change target access. Existing matching receipt returns before epoch/target validation; hash/authority exceptions retained. Direct route, no development guard |
| `sync.ts:533–579` POST `/sync/clear`; A, mounted | Same raw ≤256 key; **can equal** maintenance's key. Hash is the whole request body, not just operationId | Tx at 540: I → replay → O → P tombstones/private cleanup/sync rows → I response → O epoch increment. No supplied clearEpoch validation | One owner, clears only selected owned rows; participates in transfer contention. Direct, serving capable; receipt survives clear and matching replay does not increment epoch |
| `ride.ts:117–164,438–476` POST ride state command; A, mounted | Caller raw nonempty ≤256; **can equal** maintenance's key; hash of original body | Tx at 140: I → replay → discovery SELECT → existing P FOR UPDATE → session FOR UPDATE → command/ride/mileage → I response. **No O in this current transaction** | One owner checked against session/bike; old matching receipt returns before current target check. Direct serving route. SAVE's ride uniqueness and P mileage are separate from I |
| `maintenance.ts:304,348–418` completion; A, mounted | Trim then slice to 128; `maintenance-complete:<bike>:<op>`. This is the comparison key itself | O → access reconciliation → optional workshop/QR locks → P FOR UPDATE → mileage/catalog validation → I → M/audit/sync → I response. M event, completion and evidence uniqueness; P/workshop FKs | Owner/target authorization and state checks precede receipt replay. Direct route. No cross-owner I claim or transfer execution |
| `garage.ts:295–315,421–423` POST motorcycle create; A, mounted | Optional caller nonempty string, not trimmed in this branch; `motorcycle-create:<op>`; **cannot equal** maintenance prefix | Tx at 299: optional I → replay → O at 313 → capacity/billing/classification → configuration/identity/P/E/mileage/asset → I response | Direct serving route, not test-only. Without operationId there is no I; supplied motorcycle ID still permits retry. New owner population/P configuration FKs and permanent identity uniqueness apply |
| `garage.ts:605–650` photo attach; A through owner/access mutations | Caller string; `photo-attach:<op>`; different fixed prefix | Tx at 611: O → owner bike read → I → upload claim/asset/P mutation → response. Asset owner-operation uniqueness and claim/P FKs | Direct, single owner; claim and current target validation remain part of operation. No transfer execution; transfer can retire access |
| `garage.ts:666–697` photo remove; A through access/P effects | Caller string; `photo-remove:<op>`; different prefix | Tx at 669: O → bike read → I → asset/P changes → I response | Direct serving route, owner scoped; replay reads existing response; no cross-owner claim |
| **`garage.ts:856–927` POST `/motorcycles/:motorcycleId/rides`**; **A, mounted legacy compatibility route** | Optional raw caller operationId ≤256; `ride-create:<op>`; different prefix, but raw sync/ride **can equal this full key** for short values | `ownedMotorcycle` preflight is a **separate committed tx** (`garage.ts:45–65`). Actual tx at 874: optional I at 878 → replay → O at 888 → accessible bike → tombstone check → ride INSERT → optional P mileage UPDATE → I response/sync | Direct serving route; no NODE_ENV/test guard. I replay and ride clientRequestId dedup are distinct. H4's aggregate garage O-first description does **not** cover this branch |
| `history.ts:306–372` createManualEvent, create/correction routes; A | Trim, nonempty ≤128; `history-event:<bike>:<op>`; different prefix | Tx at 334: O → access → P FOR UPDATE → attachments/validation → I → correction H lock if applicable → H INSERT/audit/sync → I response | Direct serving routes; one target owner. Dedicated history required; generic sync explicitly rejects history-event at `sync.ts:213`. H operation uniqueness, self-correction/P/user FKs |
| `components.ts:223–239,452–617` component create/activate/remove/replace; A through access helper | Validated bounded/trimmed operationId, regex at 34; `component:<bike>:<op>`; different prefix | Each tx uses `lockOwnedBike`: O → access → P/E (`components.ts:143–157`) → I → instance/transition/evidence/profile resources → I response. Component transition IDs are separately derived owner-prefixed values, not additional shared-I claims | Direct mounted routes, one owner/current epoch. Transfer changes assignments and redacts lifecycle private data. Four commands share one receipt family, hashes distinguish commands |
| `ownership.ts:239–272` transfer credential creation; A | Caller nonempty operationId; `transfer-credential:<bike>:<op>`; different prefix | O → I → replay → existing credential rows FOR UPDATE → P FOR UPDATE/access → new credential → I response/audit | Issuing owner; creates transfer capability. Direct serving route; replay precedes new target validation |
| `ownership.ts:332–353` transfer revoke; A | Caller nonempty; `transfer-revoke:<credential>:<op>`; different prefix | O → I → replay → credential FOR UPDATE → P FOR UPDATE/access → credential update → response | Issuing owner, transfer-related. Direct serving route |
| `ownership.ts:415–543` transfer confirmation; A | Caller nonempty; `ownership-transfer:<credential>:<op>` under **recipient**; different prefix | Nonlocking receipt read → immutable credential routing read → **sorted all required O** → credential → replay reread → P/access/capacity/E → I claim at 464 → epoch/private/component/P/sync changes → I response | Cross-owner by design. Recipient I only; both owners locked first. Prior response read is not a receipt reservation; completion is atomic |
| `manufacturerKnowledge.ts:133–143`, callers below; A/B branch-specific, mounted privileged routes | Caller operationId **trimmed**; `knowledge:<op>`; different prefix. Cross-route hash uses `idempotencyContext(req)` | I → replay → catalog/profile/source/version/chunk/fact/conflict resources → I response/audit. **No O acquisition**. I U FK and catalog FK/unique resources; source creation may reference any exactly matching existing P | Operator authorization, not a test guard. Direct privileged serving endpoints. No transfer or clear call, but account deletion can delete the operator's I rows |

### Exact knowledge callers, not a single assumed branch

| Mounted operation | Claim/caller evidence | Subsequent write / classification |
|---|---|---|
| POST `/knowledge/profiles` | 262–286, claim 276 | Configuration INSERT when absent, profile INSERT; A through canonical configuration |
| PATCH `/knowledge/profiles/:profileId/status` | 292–343, claim 299 | Profile FOR UPDATE/status/readiness; B in isolation to V9, retained I/catalog dependency |
| POST profile/source association | 345–380, claim 352 | Profile/source link uniqueness/FKs; B in isolation to V9 |
| POST `/knowledge/sources` | 465–484, claim 473 | Source INSERT, optional motorcycle FK; A |
| POST source versions | 490–531, claim 499 | Source FOR UPDATE → version INSERT/version number uniqueness; A |
| PATCH source/status and source aliases; version/status and version aliases | 537–551, `changeStatus` 600–619, claim 607 | Source **or** version FOR UPDATE/update; A |
| PATCH source or version verification | 553–559, `reviewVerification` 561–593, claim 569 | Target FOR UPDATE/verification update; A |
| POST version chunks / facts | 625–631, `addChild` 633–722, claim 639 | Chunk or fact INSERT/source/version FKs; fact branch A; chunk-only B dependency |
| POST `/knowledge/conflicts` | 724–746, claim 731 | Conflict INSERT/fact/version/source FKs; A |
| PATCH `/knowledge/conflicts/:conflictId` | 769–786, claim 777 | Conflict FOR UPDATE/update; A |

Fixed prefixes prove only that these constructed keys do not equal `maintenance-complete:…`; they **do not** isolate them from the two raw-key families. Do not change namespaces, trim raw keys or change hashes to eliminate contention.

## Receipt readers, editors, deleters and other idempotency resources

| Source / actor | Real resource and scope; first acquisition / boundary | Classification and relation to I |
|---|---|---|
| `ride.ts:554–604` saved-ride retention | Per-candidate tx; ride FOR UPDATE → sync entities/changes → SELECT matching responses across owners → **UPDATE existing I response rows** → ride DELETE | B to V9 numerical inputs in isolation, graph dependency of A writers. No new I claim/O. Can affect old-owner receipts through ride ID predicates |
| `account.ts:511–592`; `lib/privateHistory.ts:258–270` deletion plan | Tx O → eligibility check → dependent cleanup → **DELETE all owner's I** → sync/O/billing/P/user deletion | A; direct serving account route; guard rejects accounts with any retained ownership history. Not an unconditional “all accounts can purge” edge |
| `admin.ts:292` activity view | SELECT max I timestamp, statement read only | B, no receipt lock/reservation |
| `garage.ts:518–593` mileage event/correction commands | O → P/validation → owner-operation lookup/INSERT in mileage event/correction tables | A through access/odometer effects; distinct physical uniqueness, not I, even for identical text. Proposal is not official mileage correction authority |
| `garage.ts:386–388,639`; `account.ts:305,339`; `components.ts:254–332` | Mileage/asset/transition operation IDs, FK and table-local uniqueness | A/B according to actual access/source effects; not shared I. Legacy import delegates its own transaction, not a receipt namespace exemption |
| `passport.ts:318–375` share create; edits/revoke 407–448 | Trim ≤128 caller ID, uniqueness `(created_by,motorcycle_id,operation_id)` in shares; O/access → P/E → share INSERT/replay | A through access helper, direct serving. Not I; management remains current owner/epoch scoped |
| `saleListing.ts:91–118,196–212,257–277,309–327` create/update/privacy/state | Trim ≤128; separate listing-operation `(owner_id,operation_id)` uniqueness and create key; O/access → P or listing/E join FOR UPDATE → operation lookup/write | A through access, direct serving. Operation type/hash/revision not shared I. Transfer archives listing but does not rewrite its key |
| `aiCredits.ts:295–337,340–403`; AI/AI media/OCR routes | Caller requestId or fallback UUID; unique `(user_id,request_id)`, generated operation UUID, credit account/ledger FKs. O precedes reservation and credit operations | A when access helper mutates P; pure credit bookkeeping B dependency. OCR confirmed proposal is A via M. Not shared I, not AI calculation authority |
| `aiReceipt.ts:102–167,205–251` proposal phases | Upload/request hash, proposal status and linked credit operation; separate setup/provider/finalization txs | Confirm O → proposal → access → P → M; A. Pure finalization/failed bookkeeping B. Not an I issuer |
| `billing.ts:59–182,296–300,344–346` purchases/notifications | Provider transaction/event IDs, purchase and event uniqueness, payload hash/order; O before application of verified events | A (access/billing), cross-account association denied at 85–88. Provider verification external F; application DML is not F. Not shared I |
| `storage.ts:23–29,44–74,131–156` claims/complete/cleanup | UUID/unique object path, status/generation receipt; O on route txs, sorted owners in cleanup tx; outbox lease claim ends before callback | Access route A; pure object cleanup B dependency. No I claim or deletion |
| `lib/privateObjectCleanup.ts:78–106`; `lib/aiMediaCleanup.ts:7–35` | Outbox lease-token dedup or media request cleanup status, not operation I. Claim statement completes before provider callback/O cleanup | B dependencies; do not invent one retained job→O transaction |
| `healthIntelligence.ts:173–223` and H4 design | Snapshot semantic identity/category uniqueness, not operation I | A output issuer; current body and proposed protected body are separate. Health must not acquire I |

## Serving and nonserving issuer boundary

The source scan for shared-I INSERT/UPDATE/DELETE across API source and workspace libraries found claim code in the **eight files** sync, ride, maintenance, garage, history, components, ownership and manufacturerKnowledge. Account is an additional deleter; ride contains the response editor. Dynamic table dispatch in sync is limited by `childDefinitions` (`sync.ts:199–213`), not an arbitrary caller-provided receipt table.

Additional required current actors were checked: account bootstrap/import/delete, garage state/resource/purge paths, billing, admin/catalog, vPIC importer, Health, history, AI/OCR/media, passport, sale, storage, credit recovery and all six scheduled worker families. Their non-I graph is in R1-BEFORE-AFTER-GRAPH.md.

| Other candidate | Source proof / classification |
|---|---|
| Account bootstrap | `account.ts:96–117`: **A owner-state initializer**, U upsert before O INSERT. Previously aggregate H4 roster omitted this prefix. Relevant even with zero motorcycles |
| Executable vPIC importer | `lib/vpicCatalogImporter.ts:136–169,195–284`, package `import:vpic`: A canonical configuration writer; no I. Development NODE_ENV in a script command is not a serving-database exclusion |
| Simulator registration | Actual `src/scripts/registerSimulatorMotorcycle.ts:14–24,44–56,92–142`: deployed-runtime rejection before test auth; HTTP delegation for mutations. D executable, delegated live routes A; no independent direct shared-I issuer |
| Voice live E2E utility | `scripts/voiceTranscriptionE2E.ts`, requestId at 62: D qualification HTTP client delegating AI media/credits; not a new receipt SQL issuer |
| Development mock bootstrap | `lib/developmentMockAuth.ts:25–40`: deployed-runtime-excluded mock U/O initialization; D for that bootstrap, delegated application routes retain A classification. Do not extend this exemption to all NODE_ENV=development processes |
| Catalog quality / admin provision utilities | API package named commands and `lib/catalogQuality.ts`, `lib/provisionAdmin.ts`: respectively catalog checking and admin-principal provisioning; not I issuers. Separate read/repair operations; no evidence of an enabled additional I issuer |
| `lib/db/src/phase2.ts:351` and migrations | Fixture/restore/migration I operations; E, not mounted concurrent HTTP import |
| Tests, generated test-result investigation scripts | Isolated D; no source route/index registration. If independently enabled against serving data, qualification must stop and classify their actual mutations |
| Prior documentary implementation proposals | G; not production modules merely because they contain SQL text |
| Arbitrary SQL, REINDEX, DBA, provider maintenance | F/outside application guarantee; not permission to ignore a mounted utility |

**No specific additional unknown enabled issuer was found in the inspected source entry points. This is not deployed-build/issuer attestation.** If an additional enabled canonical/output/receipt issuer is discovered or the serving build cannot be matched to this source boundary, classify C and return BLOCKED; do not manufacture a provider exemption. Decision here is B on concrete known residual cycles, not on an invented unknown.
