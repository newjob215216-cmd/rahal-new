---
name: Isolated beta infrastructure
description: Why the RAHAL beta deployment must be independent of the existing production environment
---

The RAHAL beta environment belongs in its own Railway project and PostgreSQL service, with an independent migration ledger and a distinct Clerk test application. Do not repurpose the existing Replit production API, production database, or production Clerk tenant for beta.

**Why:** The user explicitly requires beta to be independently resettable and migratable without exposing production users or data. The existing Replit-managed Clerk setup provides development and production instances, not a third verified beta tenant. A fresh Railway project named RAHAL Beta was created with a dedicated beta environment and PostgreSQL service, but a beta API deployment and a separate Clerk application were not yet established at the time of this decision.

**How to apply:** Inspect the live Railway project and its service inventory before further provisioning; use the isolated database only. Obtain a deployable source and dedicated beta Clerk test configuration before connecting or migrating the beta API. Verify the migration ledger and native sign-in against beta itself; never infer readiness from the database service alone.