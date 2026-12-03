---
name: Clerk Expo OAuth origins
description: Safe origin policy and verification boundaries for Clerk SSO in an Expo app that also ships on web.
---

Web SSO callbacks may use only the exact Expo browser origin injected for the active preview or the canonical production origin. Providers using browser SSO on native rely on the application scheme.

Replit-managed Clerk Development Google uses Clerk's hosted Expo SSO flow without custom Google client IDs or a manually supplied callback. Keep this an explicit environment choice, not an opportunistic fallback from failed native authentication; do not change production's native path without separate evidence.

**Why:** The installed native Google hook requires client IDs that Replit-managed Clerk Development does not expose, while the managed Development Google provider is enabled. The creator confirmed on the installed Android build that SDK-owned hosted Google login activates Clerk, persists across leaving/returning, and opens the authenticated account screen. Earlier manual callback attempts should not override this physical success.

**How to apply:** In managed Development, call the installed Clerk Expo SSO hook without an override and retain explicit session activation/bootstrap. Keep web/iOS and production behavior separate. Do not rework Google auth absent a new reproducible physical-device defect; the one-off diagnostic UI and probes were temporary and should not be reintroduced.

**Why:** An API hostname does not necessarily equal Expo’s browser-preview hostname, and permissive Replit suffix checks can accept unrelated or stale hosts. Also, the provider-facing Google `redirect_uri` may legitimately point at Clerk’s shared gateway; verify the application return URL separately.

**How to apply:** Inject the exact web origin into Expo builds, compare origins rather than hostname suffixes alone, use a fixed production fallback, and preserve the platform boundary when changing OAuth or testing provider URLs.

The installed Clerk Expo browser-SSO hook owns its browser launch and only returns
a browser-session result after the hook settles. A thrown SSO call cannot by
itself prove whether the provider never opened or opened and failed internally.

**Why:** The hook performs Clerk setup, browser launch, callback reload, and
account transfer inside one call. Classifying every thrown exception as a
provider-launch failure would hide the real failure stage.

**How to apply:** Distinguish only observable phases: no returned browser
result, returned non-success result, callback without a session, session
activation, and subsequent app bootstrap. Mark thrown in-hook failures
indeterminate unless a future supported SDK API exposes the browser boundary;
never log raw callback URLs, provider errors, codes, or session values. Safe
URL-shape diagnostics must use fixed allowlists for scheme, host and callback
path, redacting arbitrary components as well as query, fragment and userinfo.
Gate them on explicit Development/preview app environments, not `__DEV__`:
physical preview APKs can use release JS while targeting managed Development.
Production and unspecified environments must not emit URL-shape diagnostics.

The stable Clerk Expo SSO hook and its experimental counterpart do not return
the same shape: the stable hook supplies a session activator to the caller,
while the experimental future-resource hook finalizes internally.

**Why:** Reading the experimental implementation while auditing a stable
import can falsely suggest that an existing Google login can never activate.

**How to apply:** Follow the actual app import through the installed package's
export surface to the specific hook implementation and types before inferring
a broken session handoff or changing provider APIs. Do not infer the active
contract from wildcard searches spanning stable and experimental source/maps;
verify the exact resolved export and protect that distinction with a test.

Generic Clerk native deployment guidance describes a package-derived callback,
but the installed stable Expo SSO hook falls back to Expo's `sso-callback`
path when the caller omits a redirect override.

**Why:** Removing a custom override on the assumption that the generic
package-derived callback will take over can silently select a different,
unallowlisted Expo URI. Android must also register whichever scheme is used.

**How to apply:** Compare the documentation with the installed hook before
changing redirects; verify the generated standalone callback, matching
Android intent filter, and the corresponding Clerk Mobile SSO allowlist.