# Final writer contract — fixed inputs

**READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION**

## Authority and result boundary

The owner's latest decision fixes **A1 + B1 + C2/C3**. These are not undecided alternatives. Earlier options packages remain historical documents; this package does not edit them.

Product approval, source-level feasibility and native qualification are three different gates. A product decision can accept an outcome without proving a new lock order, removing a native wait cycle or authorizing implementation.

## Binding product contract

| Boundary | Approved meaning | Not authorized |
|---|---|---|
| A1 replay | Historical committed-receipt delivery at the route's existing observation point, preserving its earlier checks and denial order unless a final design explicitly identifies a required change | Universal current-ownership replay gate; generic safety gate; receipt namespace/hash/epoch-key rewrite; automatic domain re-execution |
| B1 uniqueness | Database uniqueness remains authoritative after existing authentication, verification, username no-op/cooldown/window rules | Occupied-target prevalidation as a new rejection authority; global participant manager; assumed acyclicity; automatic retries |
| C2/C3 lifecycle | Actual successful new-U insertion, made durable by commit, admits a clean account after deletion. Conflict with existing U is continuation, not new generation | Restoring deleted history, ownership, receipts, private data, username claims or Health authority; fallback recreation of a lost existing branch; a persisted generation/tombstone field |
| Health separation | No Health U, I, username/email, proposal, credit, workshop or outbox coordination resources | Reusing older U-based Health gates despite the latest restriction; turning Health into an application-wide coordinator |

No current source is changed. V9 calculation, Option B canonical identity, C0→C* freshness, immutable history, transfer privacy, ownership epochs, trusted authentication and UNKNOWN terminal semantics remain binding.

## Source basis

All code citations are relative to `artifacts/api-server/src/` unless otherwise qualified.

* `routes/sync.ts:69–102,135–198,533–579`: atomic I claim, separate response read, route-specific authority and epoch rules.
* `routes/ride.ts:114–168,475–476,566–604`: raw I, target/session order, response persistence and cross-owner response redaction.
* `routes/garage.ts:295–315,421–423,856–927`: both production-capable compatibility/create callbacks; legacy preflight ends before actual I→O transaction.
* `routes/account.ts:44–141,178–214,511–592`: verified-email bootstrap, username checks, retained-ownership deletion denial and I/O/U cleanup.
* `routes/maintenance.ts:348–418`, `components.ts:143–157,223–239`, `ownership.ts:29–63,415–543`: current authorization before some replay paths, sorted transfer owners.
* `lib/db/src/schema/rahal.ts:46–62,262–271,302–307`: U identity/email/username uniqueness, I owner/op uniqueness and U FK, O U FK. I has no O/current-epoch FK.

The mounted writer/helper/worker search was repeated for this phase; the complete relevant roster is in 4H-WRITER-GRAPH.md. Source-only schedules assume ordinary READ COMMITTED statement visibility and declared immediate constraints, not an attestation of deployed database settings.

## Fixed-policy consequences

1. Do not ask the owner to choose A/B/C again merely because design is difficult.
2. Native uniqueness can still block or fail under B1. Record the real residual graph instead of renaming B1 an acyclicity proof.
3. Post-delete clean creation is now **permitted**, not an unresolved product-policy question. Enforcement against historical restoration is still required.
4. No automatic retry is inferred from idempotency or UNKNOWN outcomes.
5. Historical replay does not confer present motorcycle authority. Existing current-authority gates stay where the source puts them.
6. A new U under the same external ID is not a technical generation namespace. Old local queued commands must still meet the current command checks; bootstrap itself restores nothing.

## Explicit prior-design incompatibility

`writer-contract-closure/HEALTH-CANONICAL-LOCK-ORDER.md`, steps 1, 6 and 7, proposed U KEY SHARE NOWAIT, U relation preclaim and U FOR UPDATE NOWAIT. Steps 8–9 rely on that U fence for new owner motorcycles and billing rows. Those explicit acquisitions are incompatible with the latest no-U Health rule.

This is an older **proposal**, not a claim that production already implements it. The old document remains unchanged, but its U-based proof cannot be carried forward as an approved final design. Removing those rows from a diagram would also remove part of its insertion/authorization proof.

Nonlocking user lookup is not itself forbidden coordination. Ordinary implicit FK behavior must still be accounted for; it cannot be used to conceal an intentional U coordination dependency.
