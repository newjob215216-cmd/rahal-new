# Identity mapping — not established

| Required mapping | Actual state |
|---|---|
| Clerk User A → disposable application account | No Clerk subject or account exists from this phase |
| Application account → owner identity | Not seeded |
| Owner A → motorcycle/current ownership epoch | No motorcycle or ownership context created |
| Clerk User B → distinct control account/owner | Not created |
| Session → genuine Clerk auth state → route owner | Not executed |

The intended mapping remains the Phase 28 source-grounded contract: actual Clerk subject equals rahal_users.id; motorcycles.owner_id refers to that account; current motorcycle_ownerships row provides the actual ownership epoch where required. Clear epoch, session identity and ownership epoch must stay distinct.

No renamed Clerk subjects, fake req.auth, HMAC substitution, historical owner restoration or synthetic receipt authority was introduced.

Production app/middleware and all five callbacks remain unchanged and unexecuted. The existing fixture's middleware/HMAC/prefix defects remain open; this setup phase did not attempt to correct them.
