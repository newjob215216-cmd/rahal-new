# Source findings and unfinished branch inventory

## Continuation 2 — executed compositions

The new loader executes the Garage-create transaction callback from `garage.ts:303–427`, actual identity, maintenance and sync-publication helpers, and the source response statement at `garage.ts:435`. Receipt replay and hash conflict execute inside that callback.

The profile composition executes the actual receipt-claim function (`sync.ts:69–102`), its replay branch (`190–199`), motorcycle update/audit/Y/publication/receipt sequence (`458–522`) and outer response statement (`534–538`). Its earlier validation/access/locking context is supplied explicitly, not claimed as executed.

Response projections execute the current configuration, odometer, measurement and Health-eligibility **presentation** helpers; no Health calculation runs. Module-local scopes are preserved during source evaluation. Garage capacity is an explicit captured prerequisite, not subscription/authority qualification.

Defaults and uniqueness projections bind to `rahal.ts`, including ownership (`203–217`), cursor (`274–283`), configuration profiles (`309–320`) and profile audits (`1015–1030`). Exact source hashes appear on every new trace.

Cursor allocation is delegated to the database. Publication calls omit cursor and do not return its allocated value. Neither the source statement nor the sandbox's insert acknowledgement establishes that value.

## Continuation source correction and execution

ID 55 is bound to **sync.ts:458–522**, not the standalone garage PATCH route cited in the earlier notes. The frozen callback is sync mutate; the garage PATCH route does not supply the required receipt composition.

Executed source:

- `motorcycleIdentity.ts:29–68`: source helper, default public-ID formatting, scripted crypto inputs, reservation/private-key collisions, ownership insert/conflict/absent-table and exhaustion.
- `sync.ts:458–522`: source motorcycle write → mileage/profile or per-field audit → Y → publication → receipt response, with a scripted transaction interface.
- `garage.ts:403–421` plus `maintenanceCommand.ts:87–134`: source initial-service branch and actual maintenance helper composed together. This is a service-tail observation, **not the full garage-create callback**.
- `rahal.ts:274–283`: cursor schema binding. Only sync-mutate publication has a new cursor-default fixture; the other four callbacks remain unimplemented.

The create-context cases use two valid configuration scopes and genuinely omitted versus supplied mileage. An earlier exploratory run used incomplete prevalidated contexts; it is preserved in `source-continuation-*` but superseded by `adjudicated-source-*`. No absent-configuration new-sync-create branch is claimed.

- IDs 50–51: artifacts/api-server/src/lib/motorcycleIdentity.ts, insert loop: generated public identity validation; reservation conflict; parent insert; optional ownership insert with separate UUID; ownership conflict ignored; private-key lookup after failed parent insert; bounded exhaustion. Existing private-key lookup and complete attempt ordering must remain distinct.
- ID 52: artifacts/api-server/src/routes/garage.ts:380–394: created-only initial mileage event, independently generated UUID, INITIAL_OWNER_REPORTED source, OWNER_REPORTED provenance, contextual hash, motorcycle-create-mileage namespace and conflict handling.
- ID 53: garage.ts:394–400: configuration-scoped knowledge profile insertion and conflict; UUID generated at the insert site. No owner belongs to the reusable profile.
- ID 54: garage.ts:401 onward: created-only optional first service; validation, mileage rounding/monotonicity, evidence and authoritative maintenance helper composition.
- ID 55: garage.ts:499–514: returning-row requirement, changed-field comparison using String(value ?? ""), one UUID per changed field, nullable before/after strings, reason truncation, returned revision and subsequent publication.
- ID 56: lib/db/src/schema/rahal.ts:274–283: cursor is a database-generated identity primary key, separate from entityId. No additional UUID should be invented.

This is not a complete branch inventory for all five callbacks. Completing that inventory and its executable links remains required, especially for IDs 55–56.
