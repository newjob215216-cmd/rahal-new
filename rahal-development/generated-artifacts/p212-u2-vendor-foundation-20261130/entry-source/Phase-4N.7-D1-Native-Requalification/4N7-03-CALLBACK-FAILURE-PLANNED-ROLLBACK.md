NATIVE QUALIFICATION ONLY · NO PRODUCTION CHANGES · NO ACTIVATION

# Callback failure and planned rollback

## B — ordinary callback rejection: PASS

The callback ran once, selected 8 and threw a private fixture Symbol. The outer catch observed exact identity equality. Backend 2692 acknowledged one BEGIN/T and one full ROLLBACK/I. Lease 3 released normally once. Lease 4 reused that backend and returned 42 with idle status.

No callback replay, extra rollback or duplicate release was observed.

## C — actual sync probe/final path: PASS for the specified narrow scenario

The fixture invoked the unchanged real `/sync/mutate` route with a new synthetic operation ID and an intentionally conflicting clear epoch.

Native sequence on backend 2692:

1. Probe BEGIN/T.
2. Native INSERT RETURNING DataRow, CommandComplete `INSERT 0 1`, ReadyForQuery T.
3. Full ROLLBACK with ROLLBACK/I acknowledgement.
4. Lease 5 normal release.
5. Independently acquired final lease 6 and new BEGIN/T.
6. Owner-state insertion and `SELECT ... FOR UPDATE` establish O before the final receipt insertion I.
7. Second independent receipt INSERT RETURNING reports `INSERT 0 1`.
8. Expected epoch conflict triggers final full ROLLBACK/I and normal release.

The route returns HTTP 409 / CLEAR_EPOCH_CONFLICT / clearEpoch 0. The final conflict is intentional, not a failed control. Independent observer counts are zero for both receipts and owner states.

The probe performs no domain suffix; native statements show only receipt work before its rollback. The final reaches O-before-I and then the existing epoch guard, not a domain write. This qualifies that exact probe/final ordering, not successful domain commit.

The route's actual Symbol is not intercepted. Its availability after safe rollback/disposition is evidenced by the real route's strict-identity catch reaching final only after lease 5 release. It is not inferred from an empty/null response or HTTP status alone. NEW is backed by native returning rows.

Evidence: `events[].independentControl`, control-mode frontend/protocol events, and public lease observations. A1 replay, peer contention and C2/C3 recreation are not certified by this fresh-operation control.
