---
name: Passport sharing invariants
description: Durable security, consent, authority, representation, and client rules for public motorcycle Passports.
---

Passport is a live, read-only presentation over authoritative motorcycle,
history, ownership, document, and persisted Health data. It must not copy those
systems into a second source of truth or recalculate Health during reads.

**Why:** A separately editable Passport or read-triggered Health calculation
can diverge from the owner record and turn a public read into an unexpected
write.

**How to apply:** Compose bounded output from existing authoritative records.
Read only a current-ownership-epoch Health snapshot. Treat missing evidence as
absent, and verify public reads do not mutate source, Health, share, or audit
state.

Public sharing uses a dedicated opaque bearer secret stored only as a digest.
It is never a motorcycle identity or transfer credential, and each share is
bound to the current ownership epoch.

**Why:** Permanent identifiers are not revocable secrets, while ownership
transfer must immediately remove prior-owner access without changing motorcycle
identity.

**How to apply:** Return raw credentials once, redact them from logs and
persistent client state, enforce expiration/revocation/idempotency/concurrency,
and require the share row to join the current matching ownership epoch.

Section consent is complete, explicit, and independently enforced. Profiles may
populate visible controls but cannot silently enable data. `PRIVATE` is
preview-only.

**Why:** Broad profile labels and generic history composition otherwise leak
unselected notes, rides, fuel, incidents, expenses, documents, or attachments.

**How to apply:** Reject missing/incomplete consent, filter by exact selected
categories, deny public `PRIVATE` shares, and expose attachments only through an
already-safe public authorization mechanism.

Public JSON and HTML routes have fixed representations, independent of browser
headers and authentication middleware. Mobile account identity is checked
after every asynchronous credential boundary.

**Why:** Browser auth handshakes can redirect public API reads, and a late
one-time credential response can cross account boundaries.

**How to apply:** Bypass authentication only for exact read-only public paths,
force JSON or HTML consistently including errors/rate limits, omit public
credential query keys, and strip late credentials before state insertion or
return.

Canonical user-facing shares use a separate immutable public share identifier.
The public website route may show the permanent motorcycle identity, but must
also carry a live owner-consented public share locator before showing records;
the permanent identity alone is never public-data consent. Existing short paths
remain valid for compatibility, with HTML and a fixed `.json` sibling.
QR codes are generated locally from exactly the server-issued canonical URL.

**Why:** Putting the private Passport credential in links or QR payloads defeats
digest-only storage, while remote QR services disclose every shared URL to an
unrelated third party. A permanent motorcycle ID cannot express per-share,
revocable consent: multiple shares can have different visible sections.

**How to apply:** Keep motorcycle identity, transfer credentials, private
Passport credentials, and public share IDs distinct. Require a live share and
match its returned permanent identity before rendering a website page; bare
identity pages must not confirm the motorcycle exists. Preserve private
credential routes only for migration compatibility; never place them in public
HTML, QR payloads, logs, or durable client state.