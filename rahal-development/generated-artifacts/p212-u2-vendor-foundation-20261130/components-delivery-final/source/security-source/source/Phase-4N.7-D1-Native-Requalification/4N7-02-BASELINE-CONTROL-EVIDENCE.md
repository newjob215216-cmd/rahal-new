NATIVE QUALIFICATION ONLY · NO PRODUCTION CHANGES · NO ACTIVATION

# Baseline and control evidence

**Case A: PASS**, for the ordinary executor transaction and next borrower actually run.

Actual corrected `runD1Transaction` executed once with one callback. Wire evidence:

```text
backend 2692 / client identity 1 / lease 1
BEGIN → CommandComplete BEGIN → ReadyForQuery T
SELECT 7 AS ordinary_control → returned 7
COMMIT → CommandComplete COMMIT → ReadyForQuery I
public release: destructive=false, duplicate=false
```

Next checkout reused client 1/backend 2692, lease 2. `SELECT 42 AS next_borrower_probe` returned 42 with ReadyForQuery I. After return, pool total=1, idle=1, waiting=0. No extra callback or duplicate release.

This is a successful native transaction through the new executor; it is not a successful full-domain mutation or all five callbacks.

At initial observation, receipt count=0 and owner-state count=0. After controls, both remained zero. Independent observer saw backend 2692 idle with xact_start=null and backend_xid=null.

Evidence: `native.json` top-level before/after and `events[].independentControl`, plus control-mode protocol events. The completed child/runner exits, rather than isolated assertion output, establish the run's completion.
