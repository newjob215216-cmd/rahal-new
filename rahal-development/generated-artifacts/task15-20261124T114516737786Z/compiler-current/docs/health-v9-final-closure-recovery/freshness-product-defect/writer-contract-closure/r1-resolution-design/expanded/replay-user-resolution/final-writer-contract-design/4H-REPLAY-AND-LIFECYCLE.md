# Replay and lifecycle engineering contract

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## A1 — exact existing replay event

For claim-based routes, distinguish:

1. **Claim arbitration:** INSERT/ON CONFLICT resolves competing receipt transactions.
2. **Receipt observation:** the later ordinary SELECT returns committed hash/response.
3. **Route replay checks and wrapper:** the route applies its established replay-only checks and returns.
4. **Delivery:** transport may complete after other transactions; delivery adds no authority.

The historical response decision is tied to step 2 after step 1 and the route's required checks. It is **not** a single indivisible database operation covering authorization, claim, response and HTTP delivery. `sync.ts:69–102` even maps an absent row between arbitration and read to hash mismatch. Other callers have their own failure/wrapper behavior.

Transfer confirmation is a separate source-established protocol: ordinary early read, discovery, sorted complete owner set, credential lock and reread, then target/epoch/current gates and final claim (`ownership.ts:415–464`). Do not replace this with the raw-route protocol.

Status applied and `{}` at initial insertion do not prove completed replay. Commit makes the completed response externally visible; SELECT absence cannot distinguish no claimant from a pending INSERT.

### Route-preserving contract

| Route | Must remain before replay | Fresh-only continuation |
|---|---|---|
| Sync mutate, 135–198 | Auth/envelope exceptions; existing immutable/evidence/authority checks; replay-only evidence checks after matched receipt | O acquisition then clearEpoch equality and original live validation/domain action |
| Sync clear, 533–579 | Auth/op validation and exact whole-body hash | O; original selection including SQL NULL behavior; tombstones/privacy/Y; one epoch increment. No invented caller-epoch equality |
| Ride, 114–168 | Auth/authority/envelope/recordedAt; original-body hash | Target P before existing session; original state/R/mileage effects |
| Motorcycle create, garage 295–423 | Existing auth/input/identity envelope and optional receipt | Capacity/configuration/identity/P/E; no-op-ID branch remains no-I |
| Legacy ride, garage 856–927 | Existing separate committed O/access preflight and payload checks | Actual command transaction rechecks O/target, clientRequestId and mileage. Preflight is not a retained owner lock |
| Maintenance, 348–418 | O/access/W/QR/P/state token/mileage/catalog checks | M/Y/audit only after new claim; current target guards cannot move after replay |
| History/components/photos | Existing O/access/target/epoch and route-specific validation | Original append/correction/resource effects; not new generic early replay |

IDs, normalization, namespaces and request hashes remain exact. Raw IDs up to 256 can equal entire short prefixed keys; hash mismatch is after uniqueness arbitration, not a way to prevent pending waits.

### Five-path owner-first candidate, not final approval

Fresh sync mutate, clear, ride state, motorcycle create and actual legacy ride callback would all need O before retaining a fresh I reservation to cut R1/R2. Changing only three routes leaves both garage inversions.

| Candidate | A1 result | Graph consequence |
|---|---|---|
| Plain visible-I probe, miss O→I | Not equivalent under deletion, pending INSERT or late commit; sees a different observation point | Cuts fresh prefix only; semantic gap remains |
| Locked visible-I probe, terminal hit | Adds replay contention; pending INSERT still invisible | No I→O on hit, but missing branch still needs proof |
| Old claim probe; existing hit uses exact old read; newly claimed probe fully rolled back before final O→I | Closest existing-hit compatibility; no durable placeholder or domain action in probe | Releases inversion only if no probe I/FK lock survives; opens release/reclaim interval |
| Keep probe I while taking O | Preserves reservation continuity | Recreates R1/R2, rejected |
| Literal O before all replay | Adds owner initialization/waits/failure before historically earlier replay | Cannot be called A1-compatible merely because domain payload is unchanged |

Neither probe rollback nor savepoint wording is an implementation selected here. A planned second claim must not become an automatic retry of failed/unknown work.

### Required-change register D1 — exact remaining replay gap

Schedule: a fresh probe relinquishes I; another caller commits that key; a deletion or writer wins O; the first caller then waits/fails O before discovering the now-available replay or mismatch. In the old continuous I reservation, that second claimant could not have won at that point.

Any selected released-probe design must explicitly accept and bound:

* different winner opportunity between probe and final claim;
* owner/FK failure preceding a late replay/mismatch;
* an additional response observation opportunity around redaction/deletion;
* fresh-only validators not accidentally becoming current-authorization replay gates.

The owner permits **explicitly documented required changes**, so D1 is not an invitation to reopen A1. However, this package does not establish a complete, necessary and sufficient D1 exception with a proven graph/atomicity boundary. It therefore does not label the probe design implementation-ready or quietly accept a general change to error precedence.

### Deletion, privacy and duplicates

During uncommitted I DELETE, an ordinary snapshot can see old I while original claim arbitration waits. After complete account deletion commits, U/I/O are absent; no replay or automatic bootstrap. During response redaction, preserve the source's actual claim/read behavior, not an invented “always latest at delivery” guarantee. A delivered response cannot be revoked.

A→B→A can encounter an old A receipt. B using the same text has a different owner-scoped I. Neither means fresh domain acceptance. All final fresh domain effects and response persistence must remain atomic. No separately committed placeholder, double mileage increment or restored private payload is permitted.

## C2/C3 — lifecycle contract now resolved at product level

The successful U insertion is the account-boundary event **only if its transaction commits**. A rolled-back insert creates no new account. The verified principal stays the same external identity; no persisted generation field is introduced.

The localized L candidate remains the smallest identified R3 boundary: actual insertion outcome distinguishes new U from existing U without updating the existing U before requesting O. New U and O must commit atomically. Existing branch acquires O before the original profile update. This is a design description, not SQL or implementation approval.

| Situation | Required outcome |
|---|---|
| New U insertion wins, including after deletion waits | May create clean U/O at commit under C2/C3; no restored prior state |
| Existing U/no O | Initialize O only while parent remains valid; continuation, not a new lifetime |
| Existing U/O | Preserve O/clearEpoch and username state; profile continuation |
| Existing-branch parent disappears before O/profile update | Fail and roll back; no fallback insertion, success with empty profile, no-op acknowledgment or retry |
| Initial insertion waits deletion, deletion rolls back | Existing conflict is continuation; no new account asserted |
| Initial insertion waits deletion, deletion commits | Actual insert winner may create clean account; this permitted outcome is no longer a policy blocker |
| Two bootstraps | PK/insertion winner defines new account; other is continuation only if it succeeds against existing state |
| Retained ownership | Existing deletion guard still denies; transfer does not erase history to allow deletion |
| Unknown commit | Remains UNKNOWN; not permission to rerun or restore |

Clean creation sets only source-defined new-user/profile/default O state. It does not reclaim username, restore billing/credits/receipts/private objects/motorcycles/epochs/Health authority, or reinterpret old snapshots. New O default epoch zero is not evidence that old queued commands are current.

### Required-change register D2 — explicit lost-parent failure

An existing-branch zero-row profile result must be failure, not the source controller's optional-profile success fallback. The narrow externally compatible target is the existing ACCOUNT_STORAGE_UNAVAILABLE failure class for storage/parent disappearance, preserving trusted-email validation and current unique-error mapping. The exact branch/error plumbing is later implementation work. No new auto-recreation or response class is selected.

C2/C3 removes the earlier blanket prohibition on a genuinely new post-delete insertion. It does **not** remove R3 by itself; L's ordering must still be implemented and qualified separately if approved.

## B1 — no new uniqueness coordinator

Keep `account.ts:178–214` own-U lock, same-name no-op, cooldown/window order, database UPDATE and existing uniqueness/storage error mapping. Keep bootstrap's verified production email handling and distinct direct/wrapped error paths (`44–141`). Availability remains advisory. No occupied-target prevalidation, participant discovery, global U lock or retry is added.

R4 username transitions remain source-derived native wait candidates; email has the corresponding conditional graph when trusted values reach local updates. Accepting B1 does not establish their absence. Native qualification must later characterize waiting/failure/error mapping without treating a concurrency failure as automatic retry permission.
