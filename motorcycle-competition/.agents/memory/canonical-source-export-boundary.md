---
name: Canonical source export boundary
description: The agreed migration boundary for RAHAL's first private source repository
---

Preserve the existing pnpm monorepo layout as the canonical source, but prepare its first private remote from a separately reviewed clean staging copy. Do not push the existing full Git history unless the creator separately approves a history migration after a deeper privacy and credential review. Do not connect a broad GitHub integration merely to prepare the export.

**Why:** The creator accepted a source audit that found an exposed Maps key in historical commits, plus historical attachments, screenshots, agent metadata, and generated bundles. Current-source cleanup does not erase historical blobs. The creator explicitly chose a clean first commit unless history migration is later approved.

**How to apply:** Keep source, migrations, and intentionally checked-in generated contracts together in the monorepo; exclude old task material and build output. A blanket build-directory exclusion can remove a checked-in config plugin needed before other output can be regenerated, so retain such build-time inputs while regenerating ordinary compiled output during clean verification. Review the exact staged snapshot before any repository creation or push. Treat external key restriction/rotation and historical privacy review as separate actions, not as consequences of removing a value from current config.