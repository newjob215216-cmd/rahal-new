# Authorization and exact scope

Authority: the complete Phase 4N.14 attachment. This is disposable-fixture build only.

Modified existing files: `.qualification/phase4n9/observer.cjs`, `cases.cjs`, `fixture.cjs`. Added focused adapter `lock-witness.cjs` and native-free checks `lock-witness.self-check.cjs` in that same directory. The adapter is needed because the existing Promise gate cannot consume or persist native diagnostics; it is not a generic synchronization framework.

Eight reports are added here. No production source/tests, executor, transactionDisposition.ts, binding, application schema/migrations, dependencies or package configuration changed.

No PostgreSQL executable was run, no cluster started, no native/N10/PI case executed, and no historical attempt retried. Inspection of installed binary strings and its sample configuration was static file inspection only.

No Apply to Main, push, deployment, activation or pending-merge resolution occurred.

Entry HEAD: `af6620275b4794122d1e04a4ccfdfbd36a1896e7`. Entry tree was clean.
