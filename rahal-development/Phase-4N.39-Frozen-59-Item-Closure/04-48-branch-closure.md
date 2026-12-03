# 48-branch closure

The independently authored frozen branch table remains the source of IDs 01–48. Report 02 preserves each ID individually. It is not generated from validator data.

No full branch is newly closed. Only these supporting decisions were implemented:

| Related IDs | Exact decision exercised | Positive cases | Independent negative cases | Still required |
|---|---|---|---|---|
| 08 | Sync mileage on first finalized insertion or active-to-finalized update, strictly positive finite distance | Legacy-default insertion, ended active-status insertion, active-to-finalized update | Inverted decisions; zero/negative distance; finalized update; reverse transition; active first insert | Actual motorcycle/ride/Y/receipt rows and full guards |
| 10,43 | Ride semantic duplicate comparison | Numeric strings and one-decimal distance; Date versus matching ISO representation | Different rounded distance, null versus absent status, distinct offset strings, changed point telemetry | Route/parser/DB codecs and full duplicate response paths |
| 45 | Legacy duplicate cannot invoke mileage increment | Duplicate despite active-to-finalized input remains mileage-neutral | Claiming a duplicate should increment rejects | Domain/publication/Y/receipt integration |
| 16,20,32,41,48,59 | Canonical JSON and SHA-256 primitive | Literal nested canonical text and fixed known digest | Changed array order/context changes digest; non-JSON and hidden data reject | Callback-specific envelopes, namespaces and terminal wrappers |
| 29 | Raw ride excluded from legacy mileage helper | Source-specific helper supports only sync/legacy callers | raw-ride callback rejects | Full raw SAVE contract |

These tests establish neither transaction ordering nor runtime traversal. No branch table was generated from the validator. No missing branch was moved into a generic unsupported/native bucket.
