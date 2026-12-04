# 4G — Username and email contract options

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

**No policy selected.** B1–B3 are owner choices with different guarantees, not equivalent ways to obtain the same behavior.

## Existing source

`artifacts/api-server/src/routes/account.ts:170–214`: own U row lock, same-name no-op, cooldown/window checks, then username UPDATE. A uniqueness violation maps to USERNAME_TAKEN; unexpected storage failures map to USERNAME_STORAGE_UNAVAILABLE. The availability endpoint at 144–162 is an ordinary advisory read.

Bootstrap at 44–141 verifies production email through the existing identity provider before U UPSERT/O insertion. Username is not changed by bootstrap. Bootstrap's direct unique-error mapping differs from its generic/wrapped storage-error path. `lib/db/src/schema/rahal.ts:46–62` declares global email and canonical-username uniqueness. Provider behavior does not prove the database transition graph safe.

## Offered contracts

* **B1 — Database uniqueness authoritative:** preserve attempted UPDATE and database arbitration after existing validation/cooldown. Occupied or transitioning keys can cause waits, uniqueness rejection or native failure. This preserves the present broad authority boundary, not guaranteed immediate 409 or deadlock freedom.
* **B2 — Application prevalidation authoritative for occupied keys:** after existing authentication, input and cooldown/no-op gates, an observed occupied target is rejected. This rejection is final for that request even if the holder subsequently releases the key. Observed-free is not a reservation; database uniqueness remains the final invariant. Owner approval must include this release-race cost and residual native conflicts.
* **B3 — Deterministic participant locking:** only a conditional policy, not a proven available solution. A complete participant set must be discoverable and remain valid without global locking, retries or changed identity. If it cannot, this option is infeasible under current scope; it must not silently fall back to B1/B2.

No B4 is offered: source contains sorted locking for known transfer owners, not a complete uniqueness participant protocol.

## Sixteen required cases

| Case | B1 | B2 | B3 |
|---|---|---|---|
| A username→B name | Attempt after checks; occupied/index transition decides | Reject if B observed holding it | Requires complete A/B/other claimant set |
| B username→A name | Reciprocal transition can complete R4 dependency cycle | Stable occupied swap rejected; changing snapshots still require DB arbitration | Static sorted pair insufficient proof for moving participants |
| Two accounts, same free target | Unique index decides winner | Both may see free; DB still decides | New claimant discovery is unresolved |
| Username vs deletion | Can wait for deleting holder and then obtain released key | Can reject pre-delete occupied version instead | Deleted/disappearing participant must be covered without retries |
| Username vs bootstrap | Same U serializes; different-account dependencies remain | Existing own-U checks retained; no bootstrap authority change | Must not introduce parent→owner reversal |
| Username vs transfer | Username does not confer motorcycle access; parent FK waits remain | Same | Adding owner coordination is not automatically safe |
| A email→B email | Trusted profile required; database decides collision | Reject observed occupied email after verification | Full participant proof also needed for email |
| B email→A email | Reciprocal database schedule possible if trusted inputs reach source | Stable occupied exchange rejected; no claim all cycles removed | Conditional, not proved by provider uniqueness |
| Email vs deletion | May acquire released key after wait | May reject key that deletion would release | Parent disappearance and discovery unresolved |
| Email vs bootstrap | PK and global email arbitration remain | Existing/new user paths must apply same declared occupied-key rule | New accounts complicate complete set |
| Verification timing | Existing provider verification before local mutation | Same, never body substitution in production | Same; external lookup is not database lock |
| Error mapping | Preserve source 409/503 distinctions, including wrappers | Explicit occupied rejection changes timing; free-race/native errors still possible | Lock/discovery failure could precede original errors; requires separate approval |
| Cooldown | Existing 14-day/window ordering | Must precede target rejection, preserving own-name no-op | Must explicitly preserve logical precedence despite added contention |
| Availability endpoint | Advisory only | Still advisory; command's own observation is authoritative only for rejection | Cannot advertise reservation until proven protocol exists |
| Privacy | Generic conflict, no other account details | Must not reveal target owner or verified email; timing still observable | Participant identities remain server-private |
| Authentication | Unchanged trusted principal and email boundary | Unchanged | Unchanged; no cross-account impersonation or PK change |

## Tradeoffs and effects

| Option | Advantages / semantic cost | Concurrency / availability cost | Surgical scope, schema and Health |
|---|---|---|---|
| B1 | Closest existing behavior; DB invariant authoritative. Native failure remains possible, not guaranteed domain rejection | Existing reciprocal waits remain; does not satisfy an acyclic-graph claim | Smallest source boundary, no schema requirement; no Health changes; future qualification required |
| B2 | Clear occupied-key rejection; accepts losing a key that would soon become free | Reduces stable occupied-transition attempts, not all races; more rejections and possibly extra observations | Potentially localized account boundary; no schema inherently required; exact error/cooldown contract must be approved |
| B3 | Could order a proven finite participant set | Added waiting/discovery failure; incomplete set invalidates promise; may reverse O/UF order | Surgical feasibility unproved. No schema required by definition, but source offers no complete proof; schema/global-lock extensions are not approved |

None changes receipts, idempotent command execution, ownership epochs or transfer privacy. Username/email are account identity/profile constraints, not evidence of motorcycle authority. The Health writer contract remains separate; do not solve uniqueness by adding Health locks. B1 can be a valid owner product preference while leaving graph closure unresolved.

Future affected boundaries only: account username mutation/availability and verified-email bootstrap, with their U/FK interactions. No implementation is proposed.
