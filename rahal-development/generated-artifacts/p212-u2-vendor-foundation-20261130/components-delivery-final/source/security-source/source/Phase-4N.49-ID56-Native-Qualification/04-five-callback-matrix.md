# 04 — Literal five-callback disposition matrix

This is a **blocked coverage matrix**, not a native results matrix. No native evidence rows exist. “NOT RUN” and “NOT OBSERVED” are literal absence markers, not synthetic values or failed database observations.

| CALLBACK | RUN ID | INPUT | TRANSACTION RESULT | SYNC_CHANGES ROW | PERSISTED CURSOR | WIRE CURSOR | CURSOR SOURCE | REPLAY RESULT | FAILURE RESULT | INDEPENDENT OBSERVER RESULT | STATUS |
|---|---|---|---|---|---|---|---|---|---|---|---|
| sync mutate | NONE | NOT SUBMITTED | NOT RUN | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT RUN | NOT RUN | NOT ATTACHED | BLOCKED — UNAPPROVED ROUTE BOUNDARY |
| sync clear | NONE | NOT SUBMITTED | NOT RUN | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT RUN | NOT RUN | NOT ATTACHED | BLOCKED — UNAPPROVED ROUTE BOUNDARY |
| raw ride | NONE | NOT SUBMITTED | NOT RUN | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT RUN | NOT RUN | NOT ATTACHED | BLOCKED — UNAPPROVED ROUTE BOUNDARY |
| motorcycle create | NONE | NOT SUBMITTED | NOT RUN | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT RUN | NOT RUN | NOT ATTACHED | BLOCKED — UNAPPROVED ROUTE BOUNDARY |
| legacy ride create | NONE | NOT SUBMITTED | NOT RUN | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT OBSERVED | NOT RUN | NOT RUN | NOT ATTACHED | BLOCKED — UNAPPROVED ROUTE BOUNDARY |

Each blocked disposition is supported by Report 02's binding inspection. None is represented as actual cursor evidence. Providing populated native fields without execution would violate the brief.
