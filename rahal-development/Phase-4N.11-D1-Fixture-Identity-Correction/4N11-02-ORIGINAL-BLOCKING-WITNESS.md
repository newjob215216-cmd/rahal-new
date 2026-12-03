FIXTURE-ONLY CORRECTION · NO NATIVE EXECUTION · NO ACTIVATION

# Original N10-F1 blocking witness

Historical source: `Phase-4N.10-D1-Native-Qualification/evidence/N10-F1/child.stderr`.

```text
AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
+ actual - expected

+ '127.0.0.1/32'
- '127.0.0.1'
    at verifySession (.../.qualification/phase4n9/observer.cjs:14:10)
```

The retained query projected `inet_server_addr()::text`. The native server log recorded PostgreSQL listening on IPv4 127.0.0.1:45331. Both parent and child identity queries used the text cast. The child exited before prepareTransport returned, before binding import and before any transaction callback.

N10-F1 remains **BLOCKED by the prior fixture mismatch**. The historical child exit 1 and invocation exit 2 are not changed. No D1 safety violation or ambiguous COMMIT was demonstrated by that setup failure.

This correction does not overwrite the old query/hash in historical evidence, recalculate the old result or convert the failed attempt to PASS.
