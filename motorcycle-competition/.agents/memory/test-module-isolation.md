---
name: Test module isolation
description: Avoid resetting the API module graph in database integration tests when only environment-sensitive policy needs re-evaluation.
---

Keep environment-sensitive policy in lightweight modules that read configuration at call time, and import those modules directly in tests.

**Why:** Resetting the module graph after the API app and database package are loaded can create superseded PostgreSQL pools. Assertions may pass while fixture teardown fails because old pools still hold connections.

**How to apply:** When a test changes environment variables for CORS or similar pure policy, avoid resetting the full module cache. Extract or use a database-free policy module whose functions evaluate the current environment on each call.