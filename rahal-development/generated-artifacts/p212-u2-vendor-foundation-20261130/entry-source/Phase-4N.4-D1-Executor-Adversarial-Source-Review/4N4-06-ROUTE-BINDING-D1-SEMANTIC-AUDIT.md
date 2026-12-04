READ-ONLY ADVERSARIAL SOURCE REVIEW · NO PRODUCTION CHANGES · NO NATIVE QUALIFICATION · NO ACTIVATION

# Route binding, scope and D1 semantics

## Independently established exact diff

Compared actual files with `git show HEAD:<path>`, applying only the authorized callee substitution to the baseline and requiring complete-text equality:

| File under artifacts/api-server/src/routes | Sites | Count |
|---|---|---|
| sync.ts | 153, 558 | 2 |
| ride.ts | 143 | 1 |
| garage.ts | 302, 890 | 2 |

The independent check passed. Bootstrap comparison also passed for exactly two inserted lines: factory import and bound export. Search found no additional production consumer of `runD1Transaction`.

HEAD is the pre-implementation reference; the review-entry working tree already contained these changes. They were not introduced by this review. Review preservation is checked separately against the actual entry bytes, including the untracked executor.

## Semantic assessment

Callback bodies, operation IDs, prepared values/hashes, Symbols, catches and final calls are byte-identical. Existing committed matching replay returns before a fresh-domain suffix; final owner acquisition remains before final receipt insertion/observation. The clean rollback deliberately gives up provisional priority; another claimant may win. No current-ownership authorization is added to historical replay.

The C2/C3 insertion-defined clean recreation logic, B1 database uniqueness, statement-time late receipt observations and fresh final decisions are untouched. This is preservation of the existing implementations, not new native proof of uniqueness, replay races or lifecycle behavior.

The five sites cannot silently reach their old wrapper: their local closure's callee has changed. Other `db.transaction` sites remain intentionally unchanged, including earlier legacy preflight and unrelated producers. Old deployed callbacks remain possible until the separately required authoritative drain; no runtime activation occurred.

## Facade and nesting

`transactionDisposition.ts:102–108` gives callbacks exactly five top-level bound methods, not the database object, `$client`, transaction, rollback, release or checkout. Factory construction imports no shared index and does not nest Pool-backed `db.transaction`.

This is only a trusted-callsite boundary. It does not revoke retained Drizzle builders, prohibit arbitrary SQL passed to execute, or stop callback code separately importing the global DB. No new nested wrapper or detached query is visible in the five changed invocation sites; an exhaustive guarantee against arbitrary callback code is not established.

Installed Drizzle select builder retains `session` (`pg-core/query-builders/select.js:82,96`); session retains the raw client (`node-postgres/session.js:153–167`); prepared execution dispatches to it (`:100–113`). Therefore top-level method restriction must not be described as full transitive capability isolation.

## Scope purity

No schema/migration, package/lockfile, pg/pool/ORM, pool construction/options, unrelated producer, Health, U/I coordination, ownership authorization, delivery authorization or global recovery change is part of the implementation diff. The source review changes none of those files either.

Only directly relevant installed DB definitions were inspected outside the five production files to establish acknowledgement, facade and disposition behavior. This was dependency inspection, not expanded production editing or certification of other consumers.
