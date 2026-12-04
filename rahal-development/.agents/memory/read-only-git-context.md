---
name: Read-only Git context
description: Preserve Git environments and distinguish supported authentication, staging and publication capabilities.
---

Keep native qualification's sanitized child environment separate from the ordinary workspace context used for read-only Git inspection.

**Why:** In this workspace, Git children in the sanitized qualification environment attempted an index lock despite optional-lock suppression. Direct read-only commands in the ordinary workspace context completed. The particular environment variable responsible was not established.

**How to apply:** Keep runtime/native checks sanitized. Run repository inspections in the known read-only workspace context with optional locks, filesystem monitoring and untracked-cache updates disabled for that command. Never override a Git write guard just to complete an audit. Preserve successful focused results across an interrupted bookkeeping step; bind retained executable checks to current source through byte-identical fresh builds rather than rerunning unchanged batches.

Treat read-only Git name/status output as candidate paths until contents are checked.

**Why:** Without refreshing the index, this workspace reported preserved source paths as modified even though their HEAD blob, index blob and working-file bytes were identical. Patch/stat output excluded those content-identical paths.

**How to apply:** Compare all three content identities before attributing changes to an implementation. Keep the raw Git candidate list separate from actual source changes. Do not refresh or rewrite the index merely to remove stat-only candidates when Git changes are prohibited.

Distinguish a denied local staging operation from GitHub authentication and
development-push capability. Do not infer that every Git operation is blocked.

**Why:** An ordinary, explicitly authorized push of already reviewed local
commits succeeded through the configured Replit Git proxy despite an earlier
Agent staging refusal. This did not establish that Agent staging or committing
had been restored.

**How to apply:** Check current repository access, branch state and supported
execution paths separately. Never repeat a denied operation or bypass its
guard merely because a different operation succeeds. Do not claim the full
stage/commit/push workflow works from push evidence alone.

Preserve the configured `github.replit.internal` origin rather than requiring
a direct `github.com` URL or replacing the proxy.

**Why:** The supported authenticated Git route uses the Replit proxy, while
the connected GitHub API independently exposes the actual repository and
branch identities. A direct-host assertion incorrectly refused that route.

**How to apply:** Match the exact repository and refs through both authorized
read interfaces. A configured upstream can lack a local remote-tracking ref;
verify the remote branch directly and use an expressly authorized exact
SHA-to-ref push instead of fetching or changing configuration just to repair
the local tracking view.

The Owner does not authorize contacting Replit Support as the default Git
resolution and does not want manual per-file staging during normal development.

**Why:** The Owner explicitly required investigation of supported personal,
workspace, native Git Pane and Repos integration paths first.

**How to apply:** Diagnose the supported paths without exposing credentials or
expanding permissions. If an execution surface is unavailable, report that
specific limitation and continue independent authorized engineering work.

Treat an explicitly authorized publication boundary separately from a newer
local descendant, including commits created between Owner messages.

**Why:** The Owner authorized one reviewed commit group while reserving a
separate CI candidate. The candidate was already committed by the time the
publication directive arrived; that did not expand the authorized push.

**How to apply:** Preserve the descendant and compare its bytes with the
reviewed candidate. Publish only the authorized ancestor using an explicit
fast-forward refspec. Bind hosted verification to that published tree and its
command registry, not the newer local registry. Do not weaken a checkout-bound
helper's HEAD guard or infer Agent-controlled staging from an existing commit.
