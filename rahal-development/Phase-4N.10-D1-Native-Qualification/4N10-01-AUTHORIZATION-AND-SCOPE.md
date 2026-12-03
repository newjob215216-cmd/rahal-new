NATIVE QUALIFICATION ONLY · CAMPAIGN STOPPED · NO ACTIVATION

# Campaign authorization and scope

Authority: the complete Phase 4N.10 execution brief in `attached_assets/Pasted-PHASE-4N-10-D1-NATIVE-QUALIFICATION-EXECUTION-MODE-QUAL_1791377101654.txt`.

Authorized sequence: N10-F1, explicitly blocked/unexecuted N10-F2, N10-ACK, N10-COMMIT, N10-RELEASE, and independent accounting throughout. Any failed witness, evidence inconsistency or unresolved required safety result stops progression. No failed case may be retried.

**Campaign stopped during the first fixture preparation attempt.** N10-F1 is BLOCKED at the retained private-session identity assertion, before its native case body or production binding was entered. No later case ran.

The recorded invocation at `evidence/invocation.cjs` creates a fresh disposable instance, invokes the unchanged fixture's exposed prepareTransport/attach/f1 interfaces, preserves artifacts and tears down. It contains no replacement fault model, patched binding, changed fixture or retry loop. It is retained as executable invocation evidence in this phase's evidence area, not as a new product implementation or a modified retained runner.

Native execution command:

```text
node Phase-4N.10-D1-Native-Qualification/evidence/invocation.cjs
```

The preceding node syntax check passed. The invocation exited **2**, not success. The child exited **1**, with the retained identity assertion in stderr. The failure was not repaired or rerun.

No application schema/migration was applied. The only setup DDL was creation of the fresh disposable database. No production tests, PI cases, dependency installation, package changes, push, deployment, Apply to Main, activation or merge resolution occurred.

Exactly eight reports are provided. Raw evidence in the `evidence/` subdirectory is not a ninth narrative report.
