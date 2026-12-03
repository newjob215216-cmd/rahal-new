---
name: Development credit fixture boundary
description: Safety rules for credit balances that intentionally exceed normal Free and Plus caps during local testing.
---

Development-only credit fixtures may exceed normal plan caps only for the fixed mock identity, under the existing non-deployment development gate. The database constraints must encode the same fixed-identity exception as the service layer, while retaining normal allowance and cap limits for every other account. Provision the elevated balance once and let subsequent spending reduce it; never top it up on every authenticated request.

**Why:** A service-only override failed at insertion because PostgreSQL correctly enforced the normal caps. A request-time top-up would also have made the test balance effectively infinite instead of providing the requested finite refill.

**How to apply:** When changing development test credits, update the gate, persistent account constraints, and append-only ledger behavior together. Verify the fixed mock account live and rerun normal-account exhaustion, renewal, concurrency, and ledger tests.