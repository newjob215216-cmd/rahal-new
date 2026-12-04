---
name: Development App Storage binding
description: Avoid mixing a displayed bucket name with the provider bucket identifier
---

For development App Storage, distinguish the human-readable bucket name from the provider Bucket ID before configuring the private storage directory.

**Why:** A non-writing signing check using the displayed name was unauthorized, while the Bucket ID from this app's App Storage Settings was accepted. The bucket was not exposed as a configured environment variable automatically.

**How to apply:** Confirm the selected bucket in this workspace's App Storage Settings and validate its ID with a non-writing check. Configure only this app's development environment after that confirmation; never guess an ID or reuse an older workspace's storage path.