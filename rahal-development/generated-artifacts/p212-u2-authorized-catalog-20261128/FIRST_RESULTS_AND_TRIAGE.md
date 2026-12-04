# First results and disposition

* checks-attempt1/focused: 17/18 passed. The new register/test incorrectly
  assumed the prefixed Permit DELETE spelling existed in live candidates.
  Source proved the live name is permits_delete_guard, not v2_permits_delete_guard.
  Corrected the review annotation/assertion, preserved the operational SQL and
  maintained oracle unchanged. Later the canonical view was connected directly
  to the existing generator so all source-bound RETAIN/REPLACE/DROP proposals
  and conflict evidence are reused, not replaced by a parallel review engine.
  Final current Guard-view tests: checks-attempt4, 2/2 passed.
* checks-attempt1/register-json: Evidence Failure / CONFIRMED. Export helper
  climbed one directory too far. Corrected only the fresh evidence helper;
  current JSON export succeeded. No source authority inferred from JSON output.
* history-collection first attempt: Evidence Failure / CONFIRMED. Collector
  assumed Wave2's union-manifest filename. Retained all partial outputs and the
  original StopIteration. New exclusive history-attempt2 unions each verified
  after-manifest pair and records both actual input hashes. Five archives and
  all their checksummed entries then verified.
* One redundant no-op documentation patch hunk did not match and changed no
  document bytes; its intended documentation adjustment was applied separately.
* Node tooling emitted MODULE_TYPELESS_PACKAGE_JSON warnings. No configuration
  was changed to suppress them. Approved Node26 fixture batch also emitted this
  warning and completed 6/6. No failing application/CI receipt was replaced.

No automatic CI repair cycle, workflow retry, native qualification or unchanged
historical application batch was run. Fresh evidence helper failures above are
not classified as application failures.
