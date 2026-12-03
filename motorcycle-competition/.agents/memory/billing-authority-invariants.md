---
name: Billing authority invariants
description: Durable access, reconciliation, and concurrency rules for RAHAL monetization.
---

Entitlements and garage access are granted only from server-verified provider records. Client purchase claims, local state, and UI controls never unlock capacity.

**Why:** Billing state affects authorization and must remain trustworthy under replay, expiry, account switching, and unconfigured providers.

**How to apply:** Keep provider adapters fail-closed; preserve globally unique transaction/event identities; accept only strictly newer provider ordering coordinates; bind subscriptions permanently to one account.

Permanent garage capacity and subscription capacity are distinct. The included slot and purchased slots produce permanent `OWNED` motorcycles; Plus can add `SUBSCRIPTION_ONLY` motorcycles up to the plan cap. Permanent capacity growth promotes deterministic subscription-only rows and never demotes owned rows.

**Why:** A subscription ending must not revoke motorcycles covered by permanent capacity, while a permanent purchase must survive subscription expiry.

**How to apply:** Derive capacity on the server and reconcile classification whenever verified billing state changes.

Expiry, refund, cancellation after paid-through time, and revocation lock subscription-only motorcycles without deleting motorcycles, history, documents, or public-artifact records. Every motorcycle-derived private or public read/write must fail closed while locked.

**Why:** Locking is an authorization change, not data deletion, and indirect routes such as storage, AI, shares, and sale pages can otherwise bypass it.

**How to apply:** Resolve current garage access for direct and derived motorcycle IDs. Repeat the assertion inside the same transaction as every mutation.

Native store account binding must be derived server-side from an application secret and the authenticated account, then supplied to StoreKit/Play and matched during verification. Notifications may advance only store lineages first associated by authenticated purchase sync.

**Why:** Store credentials prove a purchase exists, but do not by themselves prove which RAHAL account owns it; accepting unassociated notifications can attach purchases to the wrong account.

**How to apply:** Submit only opaque transaction evidence from clients, reject missing/mismatched store account tokens, and return retryable conflicts for notifications whose lineage is not associated yet.

Offline billing snapshots are account-scoped displays of the last server result, never sources of newly granted access. Clear in-memory query state on account changes and reconcile with the API after connectivity returns.

**Why:** A device can retain multiple account sessions and stale local state; global caches can leak plan or purchase claims across users.

**How to apply:** Namespace durable snapshots by authenticated account, verify the embedded account on read, and keep access enforcement server-authoritative.

Garage capacity, billing reconciliation, sync, and ownership transfer share deterministic owner-state locking. Acquire sorted owner locks before credential and motorcycle row locks, then re-read and revalidate all mutable records.

**Why:** Mixed lock order creates deadlocks and stale pre-checks create capacity or ownership races.

**How to apply:** Use non-locking reads only to discover routing identities; never trust them for mutation decisions after locks are acquired.