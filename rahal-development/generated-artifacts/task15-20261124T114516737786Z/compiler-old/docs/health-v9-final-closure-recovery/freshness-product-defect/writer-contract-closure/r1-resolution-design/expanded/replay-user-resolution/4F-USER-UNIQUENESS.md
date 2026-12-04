# 4F — User uniqueness boundary

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Source evidence

`lib/db/src/schema/rahal.ts:46–62` and migrations `0000_baseline.sql:181–187`, `0052_public_usernames.sql:1–17`: immutable identity PK, unique nonnull email, unique nullable usernameCanonical, paired username fields and nonnegative count. No deferred swap protocol.

`routes/account.ts:170–212`: authenticated valid handle → own U FOR UPDATE → same-name no-op → 14-day cooldown → window throttle → tuple UPDATE username/canonical/timestamps/count → commit. Unique failure (including wrapped cause) maps to USERNAME_TAKEN; other failures map to USERNAME_STORAGE_UNAVAILABLE. Availability endpoint at 144–162 is an ordinary optional SELECT, not a reservation or mandatory gate.

Bootstrap `account.ts:44–141` obtains normalized verified primary email from Clerk in production before the transaction, then U UPSERT email/profile → O INSERT. Body email is trusted only in test/development mock mode. Direct 23505 maps to ACCOUNT_IDENTITY_CONFLICT; wrapped storage errors can follow the generic 503 branch. Do not silently standardize these errors.

No combined username+email mutation endpoint was found. Bootstrap leaves username fields alone; username route leaves email alone. `lib/provisionAdmin.ts:10–40` locks existing U, upserts admin principal and audits; it neither creates U nor changes email/username. Development mock creates U/O only behind its development predicate. Authentication/provider lookup is not a database lock.

## R4 mechanics and thirteen cases

Unique checks examine transaction-visible index/tuple outcomes, not just final valid states. With eligible A owning a and B owning b, each can lock its own U, create its new tuple version targeting the other's occupied key, then wait for the other's in-progress version. This is a source-derived candidate native schedule under ordinary immediate uniqueness enforcement, not an observed deadlock.

| Case | Source-derived consequence |
|---|---|
| A username a→b | Can wait B transition before intended uniqueness denial |
| B username b→a | Reverse completes R4; swap need not be intended to succeed |
| Username/delete | Delete can wait U updater; updater can wait a unique key held by another deleting/updating U. Own-row pair alone has no username→O edge |
| Username/bootstrap | Serialize same U; different U share name only through username transitions, email only through bootstrap; bootstrap's O dependency remains relevant transitively |
| Two claims of same free username | One unique key arbitrates; simple two-writer same-free-key schedule is a one-way wait, not automatically a cycle |
| Username/transfer | Transfer's child U FK can wait exclusive U lock; username does not itself request O or E. Do not invent reverse edge |
| Email A→B | Bootstrap UPDATE can depend on B's email transition; provider-verified input required |
| Email B→A | Reverse email cycle structurally possible if verified profile values reach both app updates. Provider behavior is not proved locally; cannot declare impossible or observed |
| Email/delete | U UPSERT→O and delete O→U already R3; cross-account email unique dependencies add waits |
| Email/bootstrap | Same identity serializes on PK; different identities contend on email index, potentially exchange cycle |
| Both fields one request | Not applicable in inspected mutation routes; unknown new issuer must not be assumed safe |
| Identity/auth update | Verified external email is copied locally only by bootstrap; no app PK reassignment route found |
| Admin provision | Existing U exclusive lock → admin/audit; no later O request; missing U is explicit failure |

## Narrow options, before and after

Before: U(A)→unique(b)/transaction B, U(B)→unique(a)/transaction A. Same structure for email where input preconditions hold.

| Candidate | After / surviving edge | Reachability and semantic cost |
|---|---|---|
| Deterministically lock discovered account IDs | sorted U(A),U(B)→UPDATE/index | Resolves static two-row exchange if both obey and set complete. Discovery can race a third claimant; adding a discovered lower ID after holding higher violates order. Extending to bootstrap introduces U→O against existing O→UF. No existing complete participant protocol |
| Validate occupied target before UPDATE | own U→ordinary target SELECT→occupied rejection, else UPDATE/index | Cuts stable occupied swap; free/retiring target race remains at index. Rejects a name/email whose current holder would commit release before original unique check; changes availability/error timing |
| Separate committed uniqueness operation | reservation/release then later U profile | No existing independent namespace table; clearing a handle temporarily violates intended atomicity/availability, and may violate paired fields. Not source-compatible without new semantics/schema |
| Stable parent first | U→O/children | Introduces N1 versus existing O→UF. KEY SHARE cannot serialize exclusive unique-key changes; later upgrade is not a free solution |
| Keep uniqueness error mapping only | graph unchanged | Rejection after index arbitration does not prevent a cycle before rejection |
| Existing sorted-owner pattern | sorted O→U updates | Could serialize actors only if every U uniqueness writer joined a complete owner set; username currently touches no O, absent O would initialize. This is broader than current behavior and still has discovery/new-key races |

No candidate is approved. Deterministic ID order is a real pattern in transfer for **known owners**, not an existing username/email reservation protocol. Constraint safety (no duplicate committed key) does not imply deadlock freedom or preserved error precedence.

Error precedence is part of this rejection:

* Sorted participant locks inserted before current own-account checks can wait/fail before ACCOUNT_NOT_BOOTSTRAPPED, same-name no-op, cooldown or throttle. Acquiring additional IDs after own U instead does not establish deterministic global order.
* Prevalidation must at least remain after those username checks and after verified-email validation. Even there it changes occupied-key release semantics and can produce a deterministic uniqueness rejection where current UPDATE would wait and succeed.
* Separate uniqueness transactions add a failure boundary before the existing atomic profile/timestamp/count update. A successful reservation cannot stand in for a successful username mutation.
* Parent-first gates can replace existing uniqueness/profile outcomes with owner/FK failures. Unchanged rejection mapping alone leaves the original graph intact; changing 503 into intended 409 is also a semantic adjudication, not mere cycle elimination.

Next boundary is explicit rejection/availability semantics for keys occupied or transitioning at validation time, and complete participant discovery without retries/global locks. Email needs trusted-input reachability accounted for without provider assumptions. No unique index is removed; no authentication redesign is suggested.
