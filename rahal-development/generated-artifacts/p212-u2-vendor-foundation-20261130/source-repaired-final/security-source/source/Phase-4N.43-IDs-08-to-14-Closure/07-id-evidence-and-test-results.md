# ID-by-ID evidence and test results

All **45 recorded commands exited 0**. Exact command arrays, runner footers, available count records and log paths are in [`evidence/runs.json`](evidence/runs.json). No final result is inferred from an interrupted runner.

## New commands

| Exact command | Result |
|---|---|
| `node .qualification/phase4n24/contracts43/run.cjs` | 314 checks / 403 assertions; all seven IDs CLOSED |
| `node .qualification/phase4n24/contracts43/gate-check.cjs` | 64 controls / 64 outer assertions / 24,145 nested attempts |
| `node .qualification/phase4n24/contracts43/isolation-check.cjs` | 11 checks / 11 assertions |

Per-ID checks/assertions: 08 **85/97**, 09 **29/41**, 10 **29/41**, 11 **65/77**, 12 **39/56**, 13 **31/43**, 14 **36/48**. Category counts are in Report 06; every executed cell is in the expanded matrix.

## Retained regressions

The established **77, 61, 58, 141, 966, 191, 134, 84 and 1,467** groups reproduced without editing retained code or evidence. Group totals 191/134/84 comprise their previously defined separate commands; they are not new single-command runs. The 1,467-check suite reports 1,594 assertions.

Phase 4N.41 separation **70/114** and authority **63/126** checks/assertions also passed. Phase 4N.42 full gate remains **3,701/4,057**, with field **2,963/2,991**, attachment **114/204**, late-failure **36/72**, authority **308/441**, separation **140/209**, gate controls **11 outer plus 4 nested assertions**, corruption controls **8 outer plus 16,224 nested assertions**, and isolation **12/12**.

Older runners exposing checks but not separate internal assertion counts are explicitly recorded as such. No instrumentation was added to invent assertion totals. Their retained completeness commands can correctly print BLOCKED for their older scope while their control suites exit successfully; those messages were not rewritten to claim new closure.

The exact final machine result is [`evidence/gate-result.json`](evidence/gate-result.json). Its seven missing/invalid/failed arrays are all empty.
