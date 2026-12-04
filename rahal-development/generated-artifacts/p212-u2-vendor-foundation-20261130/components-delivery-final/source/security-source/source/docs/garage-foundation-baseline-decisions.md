# Garage Foundation Baseline and Legacy Test Decisions

## Isolated parent baseline

The pre-task parent revision was `8f3e914f54e0fe3b289433235d2bf758c49026db`
(`chore: finalize development workspace auth diagnostics`), immediately before
the component-lifecycle task commit. It was checked out into the temporary
worktree `/tmp/phase1-parent-baseline`; the active worktree was not changed to
run the baseline.

The baseline test fixture provisions a uniquely named `phase1_test_*`
PostgreSQL database from `DATABASE_URL`, redirects migrations to that disposable
database, and drops it after the test. The configured application database is
used only as the source connection parameters; no migrations were run against
it. Dependencies were installed offline in the temporary worktree with:

```sh
cd /tmp/phase1-parent-baseline
pnpm install --offline --frozen-lockfile
```

The exact baseline test command was:

```sh
cd /tmp/phase1-parent-baseline
NODE_ENV=test pnpm --filter @workspace/api-server exec vitest run --no-cache --testTimeout=120000 --hookTimeout=120000 src/test/phase1-garage-foundation.integration.test.ts -t 'retains a plate from create through owner reads|enforces mileage values, trusted-source allowlists|rejects PDF claims when migrating an existing motorcycle image'
```

Result: exit code 1; one test file ran, with **3 failed and 16 skipped**. The
three selected tests failed on the parent revision:

1. Motorcycle response `currentMileage` was `"2468.000"`; the test expected
   `"2468.0"`.
2. Database `current_mileage` was `"0.000"`; the test expected `"0.0"`.
3. Rejected PDF migration returned HTTP 400 with
   `"Invalid motorcycle migration request."`; the test expected the error text
   to mention an image or claim.

These failures were present before the component-lifecycle task. Because the
parent already contains the original Phase 1 garage foundation, this baseline
does not establish whether they predate the original Phase 1 work.

## Numeric serialization contract

Keep the existing database and odometer authority behavior unchanged. The
`motorcycles.current_mileage` column is PostgreSQL `numeric(10, 3)`, and the
baseline API/database observation preserves all three fractional digits as a
string. Accordingly, the foundation test expects `"2468.000"` and `"0.000"`.
This corrects the stale test expectations; it does not round, normalize,
promote, or otherwise alter odometer values or correction authority.

## PDF migration error contract

Keep PDF rejection unchanged and keep migration exception details out of the
response. The migration route deliberately sanitizes invalid requests to the
stable HTTP 400 message `"Invalid motorcycle migration request."`; returning
specific exception text would bypass that privacy-safe error boundary. The PDF
test now asserts that public error contract and retains its database assertion
that the rejected migration did not install the image.