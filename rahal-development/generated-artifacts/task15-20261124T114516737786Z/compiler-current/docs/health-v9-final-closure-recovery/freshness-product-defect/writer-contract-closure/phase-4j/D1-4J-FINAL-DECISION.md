READ-ONLY DESIGN · NO IMPLEMENTATION · NO RUNTIME QUALIFICATION

# B — D1 REQUIRES MORE DESIGN

The strongest bounded candidate is **B**: preserve original claim/read on the probe's existing-result path; fully roll back a newly claimed probe with no domain action; begin final transaction, acquire O, claim the unchanged I key/hash, replay/mismatch or execute the unchanged domain suffix, persist response and commit atomically.

It is not approved. Its unavoidable release interval within this family permits a new winner and owner failure before late replay/mismatch. Savepoint C does not remove that interval; its normal nested return actually retains the reservation through RELEASE SAVEPOINT. Ordinary-read A changes pending-deletion observation behavior. Transfer-derived D does not preserve raw-route preconditions.

## Smallest remaining question

Can the narrowly defined provisional-winner/late-owner-error exception be accepted under A1, with the exact five-route choreography and no new current-ownership replay gate? Identifying the necessary delta in this family is not acceptance. No alternative source protocol has been shown to remove the delta without retaining the I→O inversion.

The next boundary is **that exact exception and its terminal/migration contract**, not another broad candidate survey or D4 work. It must also establish a viable no-overlap activation plan for the five old writer callbacks; mixed in-flight deployment remains unsafe to call cycle-free.

Do not implement probe rollback/reclaim, savepoint continuation, early SELECT replay, receipt-key changes, error normalization or deployment mechanisms yet.

## Conditional surgical boundary and later qualification

Only if approved: sync mutate/clear and their claim helper in `routes/sync.ts`; state callback in `routes/ride.ts`; motorcycle-create and actual legacy ride-create callbacks in `routes/garage.ts`. This D1 phase does not include bootstrap surgery or Health changes.

Later native qualification would cover actual constraints/isolation, I/FK lock release, rollback/commit failures and lost ACK, all fifteen concurrency/privacy attacks, response wrappers and error precedence, no duplicate mileage/initial-service effects, raw-prefix collisions and controlled old/new overlap. None was executed.

## Integrity

Entry: clean tree; HEAD `5ad875cb0688a8ee9e098aa70c019e3cdcd3051b`; 2,704 tracked files; 2,746 inventoried tracked/docs/project-memory files, including 51 prior protected reports. Full per-path SHA256 baseline captured before edits. No protected Health or source file was modified on entry.

Verified exit: exactly eight requested Phase 4J Markdown additions; inventory 2,746 → 2,754; all 2,746 baseline hashes unchanged, including the 51 protected prior reports and project memory. HEAD and tracked count 2,704 unchanged. Exact filenames, first-line banners, whitespace/newlines and final B decision checked; no unexpected changes/additions.

No source/test/schema/migration/prior-report/memory edits, SQL, runtime qualification, Health/population run, H5, Main/apply/push or manual commit. These integrity checks are documentary, not native qualification.

Health = OPEN

H5 = NOT AUTHORIZED

B — D1 REQUIRES MORE DESIGN
