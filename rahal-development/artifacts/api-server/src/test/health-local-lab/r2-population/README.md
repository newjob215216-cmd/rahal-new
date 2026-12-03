# R2 — isolated population-integrity qualification

This is a test-only receipt interpreter and synthetic native campaign, not a
production population endpoint, authorization authority, repair or live census.
It reuses the existing private Replit PostgreSQL launcher, migrations, target
guard, access-decision function, O/access/epoch helpers and transaction executor.
It does not install the local publication-authority prototype or run R1/R3–R7.

Focused invocation (requires the already installed native package):

```sh
node artifacts/api-server/src/test/health-local-lab/preflight.mjs \
  --bin /nix/store/75j5gfpk6889ziq91cx86pvkicq18khs-postgresql-17.11/bin \
  --r2-population
```

The launcher removes ambient database credentials, creates a fresh owned 0700
directory/cluster, disables TCP, verifies native identity, applies the existing
68-migration recipe, and removes only that cluster after closing its clients.
The test verifies identity again before seeding. Never substitute an application
database, external RDS URL or production target.

The fixed synthetic scope has 13 roots, seven otherwise eligible independently
of O, one missing O, and six acknowledged protected-read admission probes.
All roots lack Health output and maintenance rows. Twelve lack observed
historical ownership provenance; that remains UNKNOWN, not proof of no history.
The thirteenth preserves three distinct A→B→A epochs.

Only these synthetic owners with no purchased slots/subscriptions are in scope;
the receipt interpreter's zero-slot/no-subscription observations are not a
general-purpose billing or population loader. Admission is checked using the
actual production helpers/executor, not full HTTP calculation/publication.

Native constraints reject duplicate CURRENT epochs/O/configuration and dangling
configuration references without disabling enforcement. Separately labelled
in-memory extraction attacks retain duplicates/malformed input that the installed
schema disallows. These do not claim corrupt rows existed in the database.
Incomplete, overlapping or duplicate extraction never certifies full totals.
Only observed subtotals remain available; unavailable totals stay null.

PASS is limited to this synthetic native population-integrity scope. It does not
establish real-production population/provenance, R4 issuer coverage, H5 permission,
overall H4 protection, or Health V9 closure.
