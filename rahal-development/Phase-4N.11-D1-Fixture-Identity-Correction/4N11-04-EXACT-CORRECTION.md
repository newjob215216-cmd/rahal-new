FIXTURE-ONLY CORRECTION · NO NATIVE EXECUTION · NO ACTIVATION

# Exact correction

Only `.qualification/phase4n9/observer.cjs:10` changes:

```diff
-    current_user AS role, inet_server_addr()::text AS address, inet_server_port() AS port,
+    current_user AS role, host(inet_server_addr()) AS address, inet_server_port() AS port,
```

The exact comparison remains:

```js
assert.equal(identity.address, '127.0.0.1');
```

No changes to observer query execution, control flow, expected identity, connection lifecycle, database/role/port/directory assertions, native transaction behavior, F1 witness, relay/ACK/COMMIT controls, release listener, accounting or teardown.

Observer SHA256:

* Before: `7adf1ad90d40abe574df5319ea39561203d6f37a39f61f56c42ddf2905d8731f`
* After: `49b7ef5ac8f2f809d8363afc9da221b8fd70a47f475edeeba0cfde5a690f62e8`

The previous N10 evidence correctly retains the **before** hash. No historical artifact was updated to match the new source.
