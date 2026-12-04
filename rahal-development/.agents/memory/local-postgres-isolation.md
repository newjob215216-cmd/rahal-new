---
name: Local PostgreSQL network isolation
description: Verify disposable integration tests can use loopback while external traffic is unreachable.
---

Use a fresh user and network namespace with `unshare --map-current-user --user --net --keep-caps` when available. Bring up only loopback inside that namespace, then launch the test and its disposable PostgreSQL there with a sanitized environment. Require a distinct network namespace, check active interfaces, and verify nonlocal IPv4 and IPv6 are unavailable before starting either subprocess.

**Why:** Mapping the runner to root prevents PostgreSQL from starting, while keeping the runner UID without its namespace capabilities prevented loopback setup. Some isolated kernels also reject IPv6 sockets outright; that is evidence of unavailability, not a failed IPv6 reachability test.

**How to apply:** Keep the database bound to `127.0.0.1`, accept only the registered local origin in test fetch guards, and keep the raw namespace and process-exit receipts. Stop if isolation cannot be established; a JavaScript fetch guard alone does not cover every transport.
