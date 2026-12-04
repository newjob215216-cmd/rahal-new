# Original failures and provenance

1. construction-syntax: confirmed compiler diagnostic -Wmisleading-indentation
in the new release_proved block. Braces were corrected without suppressing
diagnostics. Original stdout/stderr/receipt retained. This intermediate syntax
attempt did not capture a complete source-input hash snapshot; it is NOT used
as current-input build evidence.
2. first focused model: selected157, passed155, failed2. Confirmed production
defect: MATERIALIZED and LOCAL_RELEASED checks were accidentally both imposed
in anonymous_settled, making the positive path impossible. Corrected by
placing the distinct guard in each actual lifecycle function. Assertions were
not weakened. Original failure and corresponding build/input hashes retained.
3. checks-attempt2:157/157 pure,10/10 static; then source review added canonical
generation seeding/non-aliasing, representable extent guard, exact SOURCE
mirror cleanup routing, and source-known cardinality. This is intermediate
success, NOT added to final totals.
4. checks-attempt3:158/158 pure,10/10 static;0 TS diagnostics;10 native units
compiled; frozen layouts equal. These are the final current-input results.

No crash/reopen, physical fsync/readback/recovery, SQLite file/anchor open,
Guardian/Owner/Worker entrypoint, provider/R2 or native acceptance was run.
Fixtures are test data, not authenticated provider or terminal authority.
Pure exact-image recovery tests do not demonstrate the currently normalized
production decoder handoff. That specific local source integration remains open.
