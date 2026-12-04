# Adversarial, independence and isolation checks

The continuation executes field deletion/substitution, fabricated effects/responses, generated identity substitution, capture corruption, missing prelude, false finalizer receipt, cross-session/epoch composition, fresh replay effects, catalog mismatch, foreign owner, invalid state, premature restore, and late-failure cases.

Two mandatory adversarial contracts:

1. `ride/attack/SAVE-Y` fabricates Y and publication effects on SAVE; validation must reject them.
2. `create/attack/false-exhaustion-success` reports successful creation after five exhausted attempts; validation must reject it. Reserved/public-collision, inserted, existing-private return and exhausted outcomes are distinct.

Create publication rejects a fabricated clearEpoch of 2: the source call uses the default 0. Historical raw-ride receipt replay is owner/operation keyed and has no epoch key or current-bike dependency.

Oracle objects are not implementation outputs. Changing source inputs invalidates unchanged expectations; alias rejection remains active. Captured generated values remain synthetic, not native observations.

Final completeness controls: **44 outer assertions passed**, including required-cell deletion and substitution with a smaller legacy boundary. Full inventory is restored and CLOSED afterward.

Final isolation: **8 top-level assertions passed**, with a separate nested 3868-assertion execution. Static local import graph matches loaded modules; network/database/process imports are rejected; no runtime hooks are installed.

Source binding: **10 read-only assertions passed**. Protected-source and historical-evidence hashes are checked separately. No UI changes, workflow restart or screenshot is applicable.
