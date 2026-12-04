# Exact frozen requirements

The following text is transcribed from the unmodified inventory, lines 33–49. The inventory remains authoritative.

| ID | Frozen branch | Exact remaining closure requirement | Retained anchor |
|---|---|---|---|
| 15 | History entity rejection | Carry the retained arbitrary-history rejection into the complete callback guard/error matrix; require no committed writes, not a history-shaped substitute. | R04 History entity, retained rejection. |
| 16 | Hash/replay/rollback | Derive request hash, exact historical receipt/result wrappers and error/rollback outcomes. Preserve route-specific guard order; do not add current-owner replay gates or epoch receipt keys. | R03 callback-wide guards; R04 Hash/replay/rollback. |
| 17 | SQL NULL/subscription selection | Integrate independently qualified owner/deletion/SQL-NULL/subscription and payload-bike exclusion selection into a full clear manifest; no universal deletion assumption. | R04 selection; retained selector projection. |
| 18 | Overlapping bike/entity publications | Preserve independently tested two-loop intermediate states, earlier entity revision/change payload and bike payload behavior; complete persisted-row/generated-field representation and whole-callback integration. Do not deduplicate writes or count. | R03 Fresh overlapping loops; R04 overlap. |
| 19 | Privacy/unlink/epoch/receipt | Full independent privacy status/time/baseline matrix with selected evidence unlink, epoch increment and exact count/result/receipt coupling; distinguish SQL and application clocks. | R03 clear projection; R04 full privacy literal matrix missing. |
| 20 | Replay/rollback | Complete receipt-only historical replay, contextual hash/error wrappers and no-committed-effects rollback branch. No current-owner replay authority gate. | R04 Replay/rollback; R03 callback guards. |
| 21 | No-row tombstone | Closed bike-scoped tombstone Y/change/acknowledgement manifest without inserting an official Ride row. | R03 No-row/session/SAVE; R04 No-row tombstone. |

R03/R04 refer to `Phase-4N.37-Physical-Effect-Manifest-and-Branch-Completion/`. The later execution brief adds field/type, identity, cross-dimension, shared-reference, negative-completeness, and module-isolation requirements. Those additions do not authorize native claims or changes to existing callback semantics.
