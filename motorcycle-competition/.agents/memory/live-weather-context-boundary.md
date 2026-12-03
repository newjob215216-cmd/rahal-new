---
name: Live weather context boundary
description: Privacy and idempotency rules for request-scoped live weather in AI chat.
---

Resolve or use coordinates only after the request wins idempotency and credit
reservation. Provider-visible context may contain the user-facing place label
and bounded weather facts, but visible messages and durable chat history must
never contain raw coordinates.

**Why:** Fetching before replay validation discloses location upstream for
requests that should have been rejected, and persisting coordinates creates
unnecessary location history. Label-only manual places still need server-side
geocoding before a forecast can be fetched.

**How to apply:** For route and weather intents, validate the structured place,
reserve first, geocode label-only places request-scoped, fetch bounded live
facts, and keep failure explicit instead of inventing conditions.